/**
 * 润色后全文页面控制器：AI 润色调度、24格中文稿纸渲染、英文横线纸渲染与文风切换
 */
(function (global) {
  'use strict';

  const C = global._EssayCtx;
  const { state, $, escHtml, showToast, hideToast, stopSpeak, speakText, showView } = C;

  function renderChineseGridMarkup(polishedText, highlights, activeHighlightId) {
    const COLS = 24;
    const text = String(polishedText || '').trim();
    const hlList = Array.isArray(highlights) ? highlights : [];
    const activeHl = hlList.find(h => h.id === activeHighlightId) || null;
    const paragraphs = text.split(/\n+/).map(p => p.trim()).filter(Boolean);

    let absCursor = 0;
    const rowsHtml = [];

    paragraphs.forEach((para, pIdx) => {
      const cells = [
        { ch: '', hl: false },
        { ch: '', hl: false }
      ];
      const paraStart = text.indexOf(para, absCursor);
      const basePos = paraStart >= 0 ? paraStart : absCursor;
      absCursor = basePos + para.length;

      for (let i = 0; i < para.length; i++) {
        const gIdx = basePos + i;
        const inActive = Boolean(activeHl && gIdx >= activeHl.start && gIdx < activeHl.end);
        cells.push({ ch: para[i], hl: inActive });

        hlList.forEach(hl => {
          if (hl.end - 1 === gIdx || (pIdx === paragraphs.length - 1 && i === para.length - 1 && hl.end >= text.length && !hl._emitted)) {
            hl._emitted = true;
            const spanCount = Math.min(24, Math.max(6, Math.ceil((hl.title.length + 2) * 0.56)));
            cells.push({ badge: hl, span: spanCount });
          }
        });
      }

      let rowSlots = [];
      let usedCols = 0;
      const flushRow = () => {
        while (usedCols < COLS) {
          rowSlots.push('<div class="zuowen-cell"></div>');
          usedCols++;
        }
        rowsHtml.push(`<div class="zuowen-row">${rowSlots.join('')}</div>`);
        rowSlots = [];
        usedCols = 0;
      };

      cells.forEach(item => {
        if (item.badge) {
          const sp = item.span;
          if (usedCols + sp > COLS) flushRow();
          const hl = item.badge;
          const actCls = hl.id === activeHighlightId ? ' active' : '';
          rowSlots.push(`
            <div class="zuowen-badge-cell" style="grid-column: span ${sp};">
              <button type="button" class="polish-point-chip${actCls}" data-hl-id="${hl.id}">✦ ${escHtml(hl.title)}</button>
            </div>`);
          usedCols += sp;
          if (usedCols >= COLS) flushRow();
          return;
        }
        rowSlots.push(`<div class="zuowen-cell${item.hl ? ' highlighted' : ''}">${escHtml(item.ch)}</div>`);
        usedCols++;
        if (usedCols >= COLS) flushRow();
      });
      if (usedCols > 0) flushRow();
    });

    hlList.forEach(hl => { delete hl._emitted; });
    return `<div class="zuowen-grid">${rowsHtml.join('')}</div>`;
  }

  function renderEnglishRuledMarkup(polishedText, highlights, activeHighlightId) {
    const hlList = Array.isArray(highlights)
      ? highlights.slice().sort((a, b) => (a.end || 0) - (b.end || 0))
      : [];
    const activeHl = hlList.find(h => h.id === activeHighlightId) || null;
    const text = String(polishedText || '').trim();

    // 在正文对应高亮句末尾内联插入 ✦ 润色点标签（与中文格子纸体验一致）
    const endMap = new Map();
    const tailOverflow = [];
    hlList.forEach(hl => {
      const e = Number(hl.end);
      if (Number.isFinite(e) && e > 0 && e <= text.length) {
        if (!endMap.has(e)) endMap.set(e, []);
        endMap.get(e).push(hl);
      } else {
        tailOverflow.push(hl);
      }
    });

    const breakpoints = new Set([0, text.length]);
    if (activeHl && activeHl.end > activeHl.start) {
      breakpoints.add(Math.max(0, activeHl.start));
      breakpoints.add(Math.min(text.length, activeHl.end));
    }
    endMap.forEach((_list, pos) => breakpoints.add(pos));
    const pts = Array.from(breakpoints).sort((a, b) => a - b);

    let bodyHtml = '';
    for (let i = 0; i < pts.length; i++) {
      const pos = pts[i];
      if (i > 0) {
        const seg = escHtml(text.slice(pts[i - 1], pos)).replace(/\n+/g, '<br/>');
        const inActive = Boolean(activeHl && pts[i - 1] >= activeHl.start && pos <= activeHl.end);
        bodyHtml += inActive ? `<span class="en-highlight-span active">${seg}</span>` : seg;
      }
      if (endMap.has(pos)) {
        endMap.get(pos).forEach(hl => {
          bodyHtml += `<button type="button" class="polish-point-chip inline-chip ${hl.id === activeHighlightId ? 'active' : ''}" data-hl-id="${hl.id}">✦ ${escHtml(hl.title)}</button>`;
        });
      }
    }

    const overflowHtml = tailOverflow.length
      ? `<div class="polish-chip-footer">${tailOverflow.map(hl =>
          `<button type="button" class="polish-point-chip inline-chip ${hl.id === activeHighlightId ? 'active' : ''}" data-hl-id="${hl.id}">✦ ${escHtml(hl.title)}</button>`
        ).join('')}</div>`
      : '';

    return `
      <div class="english-ruled-paper">
        <div class="english-ruled-lines">
          <div class="english-ruled-bg" aria-hidden="true"></div>
          <div class="english-ruled-text">${bodyHtml}</div>
        </div>
        ${overflowHtml}
      </div>`;
  }

  function syncEnglishRuledLines() {
    const wrap = document.querySelector('#polish-grid-mount .english-ruled-lines');
    if (!wrap) return;
    const bg = wrap.querySelector('.english-ruled-bg');
    const textEl = wrap.querySelector('.english-ruled-text');
    if (!bg || !textEl || !wrap.offsetHeight) return;

    const wrapRect = wrap.getBoundingClientRect();
    const scale = wrap.offsetHeight ? wrapRect.height / wrap.offsetHeight : 1;
    const walker = document.createTreeWalker(textEl, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.parentElement || node.parentElement.closest('.polish-point-chip')) {
          return NodeFilter.FILTER_REJECT;
        }
        return node.textContent && node.textContent.trim().length > 0
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_SKIP;
      }
    });

    const lineBottoms = [];
    let textNode;
    while ((textNode = walker.nextNode())) {
      const range = document.createRange();
      range.selectNodeContents(textNode);
      const rects = range.getClientRects();
      for (let i = 0; i < rects.length; i++) {
        const r = rects[i];
        if (!r.width || !r.height) continue;
        const bottom = (r.bottom - wrapRect.top) / scale;
        const existing = lineBottoms.find(b => Math.abs(b - bottom) < 16);
        if (existing === undefined) {
          lineBottoms.push(bottom);
        }
      }
    }

    lineBottoms.sort((a, b) => a - b);
    bg.innerHTML = lineBottoms
      .map(b => `<div class="english-rule-line" style="top:${(b + 1.5).toFixed(1)}px;"></div>`)
      .join('');
  }

  function renderPolishPage() {
    const essay = state.essay;
    const pd = state.polishData;
    if (!essay || !pd) return;

    const unit = essay.subject === 'english' ? '词' : '字';
    const wc = global.EssayEngine.countEssayWords(pd.polishedText, essay.subject);
    $('polish-essay-title').textContent = pd.title || essay.title || '我的作文';
    $('polish-word-count').textContent = `${wc}${unit}`;

    const isDrawerOpen = $('polish-drawer-backdrop').classList.contains('open');
    const highlightActiveId = isDrawerOpen ? state.activeHighlightId : null;

    const mount = $('polish-grid-mount');
    mount.innerHTML = essay.subject === 'english'
      ? renderEnglishRuledMarkup(pd.polishedText, pd.highlights, highlightActiveId)
      : renderChineseGridMarkup(pd.polishedText, pd.highlights, highlightActiveId);

    mount.querySelectorAll('.polish-point-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        const hlId = Number(btn.dataset.hlId);
        const hl = (pd.highlights || []).find(h => h.id === hlId) || (pd.highlights || [])[0];
        if (!hl) return;
        global.EssayModalsUi.openPolishDrawer(hl);
      });
    });

    if (essay.subject === 'english') {
      requestAnimationFrame(syncEnglishRuledLines);
    }
  }

  async function openPolishView(styleName, forceAi = false) {
    const essay = state.essay;
    if (!essay) return;
    state.polishStyle = styleName || state.polishStyle || '考场升格';

    if (forceAi || !essay.polishResult) {
      showToast(`AI 老师正在按「${state.polishStyle}」标准润色全文...`, 3500);
      const polished = await global.EssayEngine.polishEssayWithAi({
        essay,
        style: state.polishStyle,
        forceAi
      });
      hideToast();
      if (polished && polished.polishedText) {
        essay.polishResult = polished;
      }
    } else if (essay.polishResult && Array.isArray(essay.polishResult.highlights)) {
      essay.polishResult.highlights = global.EssayEngine.alignHighlightsToText(
        essay.polishResult.polishedText,
        essay.polishResult.highlights
      );
    }

    state.polishData = essay.polishResult;
    showView('polish');
    renderPolishPage();
  }

  function init() {
    global.addEventListener('resize', () => {
      if (state.currentView === 'polish') syncEnglishRuledLines();
    });
    $('btn-polish-back').addEventListener('click', () => {
      stopSpeak();
      $('polish-drawer-backdrop').classList.remove('open');
      showView('result');
    });
    $('btn-polish-speak').addEventListener('click', () => {
      if (!state.polishData) return;
      speakText(`${state.polishData.title || ''}。${state.polishData.polishedText || ''}`, 'polish');
    });
  }

  global.EssayPolishUi = {
    openPolishView,
    renderPolishPage,
    init
  };
})(window);
