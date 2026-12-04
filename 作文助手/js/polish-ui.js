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
    const hlList = Array.isArray(highlights) ? highlights : [];
    const activeHl = hlList.find(h => h.id === activeHighlightId) || null;
    const text = String(polishedText || '').trim();

    let bodyHtml = '';
    if (activeHl && activeHl.end > activeHl.start) {
      const a = activeHl.start;
      const b = Math.min(text.length, activeHl.end);
      bodyHtml =
        escHtml(text.slice(0, a)) +
        `<span class="en-highlight-span active">${escHtml(text.slice(a, b))}</span>` +
        escHtml(text.slice(b));
    } else {
      bodyHtml = escHtml(text);
    }

    const chips = hlList.map(hl =>
      `<button type="button" class="polish-point-chip ${hl.id === activeHighlightId ? 'active' : ''}" data-hl-id="${hl.id}" style="margin-top:12px;">✦ ${escHtml(hl.title)}</button>`
    ).join('');

    return `
      <div class="english-ruled-paper">
        <div>${bodyHtml.replace(/\n+/g, '<br/>')}</div>
        <div>${chips}</div>
      </div>`;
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
  }

  async function openPolishView(styleName, forceAi = false) {
    const essay = state.essay;
    if (!essay) return;
    state.polishStyle = styleName || state.polishStyle || '生动形象';

    document.querySelectorAll('.polish-style-chip').forEach(ch => {
      ch.classList.toggle('active', ch.dataset.style === state.polishStyle);
    });

    if (forceAi || !essay.polishResult) {
      showToast(`AI 老师正在按「${state.polishStyle}」文风润色全文...`, 3500);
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
    renderPolishPage();
    showView('polish');
  }

  function init() {
    $('btn-polish-back').addEventListener('click', () => {
      stopSpeak();
      $('polish-drawer-backdrop').classList.remove('open');
      showView('result');
    });
    $('btn-polish-speak').addEventListener('click', () => {
      if (!state.polishData) return;
      speakText(`${state.polishData.title || ''}。${state.polishData.polishedText || ''}`, 'polish');
    });
    document.querySelectorAll('.polish-style-chip').forEach(ch => {
      ch.addEventListener('click', () => openPolishView(ch.dataset.style, true));
    });
  }

  global.EssayPolishUi = {
    openPolishView,
    renderPolishPage,
    init
  };
})(window);
