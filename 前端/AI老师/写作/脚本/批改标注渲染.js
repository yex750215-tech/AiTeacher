/**
 * 批改结果左侧稿纸标注层：坐标对齐、下划线/波浪线 SVG、句标圆点与错别字红圈浮层
 */
(function (global) {
  'use strict';

  const C = global._EssayCtx;
  const { state, $, escHtml } = C;

  /**
   * 将每页标注图层精确对齐到 object-fit: contain 后照片的实际渲染矩形
   */
  function syncEssayOverlayBounds() {
    const wrap = $('essay-canvas-wrap');
    if (!wrap) return;
    wrap.querySelectorAll('.essay-page-item').forEach(pageEl => {
      const img = pageEl.querySelector('.essay-page-img');
      const layer = pageEl.querySelector('.essay-overlay-layer');
      if (!img || !layer) return;

      const cw = pageEl.clientWidth;
      const ch = pageEl.clientHeight;
      const nw = img.naturalWidth || 1000;
      const nh = img.naturalHeight || 1280;
      if (!cw || !ch || !nw || !nh) return;

      const scale = Math.min(cw / nw, ch / nh);
      const dw = nw * scale;
      const dh = nh * scale;
      const ox = (cw - dw) / 2;
      const oy = (ch - dh) / 2;

      layer.style.left = ox + 'px';
      layer.style.top = oy + 'px';
      layer.style.width = dw + 'px';
      layer.style.height = dh + 'px';
    });
  }

  function showTypoPopover(typo) {
    const pop = $('typo-detail-popover');
    if (!pop || !typo) return;
    pop.innerHTML = `
      <div class="typo-pop-fix-row">
        <span class="typo-pop-badge">订正</span>
        <span class="typo-pop-fix-text">${escHtml(typo.fix || '修正')}</span>
      </div>
      <div class="typo-pop-meta">
        <div class="typo-pop-wrong-row"><span class="typo-pop-sub-label">原写</span><span class="typo-pop-wrong-text">${escHtml(typo.wrong || '处')}</span></div>
        <div class="typo-pop-reason">${escHtml(typo.reason || '注意规范书写')}</div>
      </div>
    `;
    pop.classList.add('visible');
    clearTimeout(pop._tid);
    pop._tid = setTimeout(() => pop.classList.remove('visible'), 4200);
  }

  function renderEssayPageAnnotations(layer, essay, pageIdx) {
    if (!layer || !essay) return;
    layer.innerHTML = '';

    const isSentTab = state.activeTab === 'sentence';
    const activeSent = (essay.sentences || [])[state.activeSentenceIdx];

    // 1. 分句高亮背景带（仅在分句点评时对当前页的选中句子铺暖底 highlight）
    if (isSentTab && activeSent && Array.isArray(activeSent.lineRects)) {
      activeSent.lineRects.forEach(r => {
        if ((Number(r.pageIdx) || 0) !== pageIdx) return;
        const div = document.createElement('div');
        div.className = 'essay-line-highlight';
        div.style.left = (r.x * 100) + '%';
        div.style.top = (r.y * 100) + '%';
        div.style.width = (r.w * 100) + '%';
        div.style.height = (r.h * 100) + '%';
        layer.appendChild(div);
      });
    }

    // 2. 下划线与波浪线层（SVG 0..1000 归一化绘制，仅渲染属于该页的线条）
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'essay-underline-svg');
    svg.setAttribute('viewBox', '0 0 1000 1000');
    svg.setAttribute('preserveAspectRatio', 'none');

    (essay.sentences || []).forEach(s => {
      (s.underlines || []).forEach(u => {
        if ((Number(u.pageIdx) || 0) !== pageIdx) return;
        const x1 = u.x * 1000;
        const x2 = (u.x + u.w) * 1000;
        const y = u.y * 1000;
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        let d = `M ${x1} ${y} L ${x2} ${y}`;
        if (u.style === 'wavy') {
          const step = 16;
          d = `M ${x1} ${y}`;
          for (let px = x1; px < x2; px += step) {
            const nx = Math.min(x2, px + step / 2);
            const nnx = Math.min(x2, px + step);
            d += ` Q ${(px + nx) / 2} ${y - 4}, ${nx} ${y} Q ${(nx + nnx) / 2} ${y + 4}, ${nnx} ${y}`;
          }
        }
        path.setAttribute('d', d);
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', u.color || '#f59e0b');
        path.setAttribute('stroke-width', u.style === 'wavy' ? '2.6' : '2.4');
        path.setAttribute('stroke-linecap', 'round');
        path.setAttribute('vector-effect', 'non-scaling-stroke');
        svg.appendChild(path);
      });
    });
    layer.appendChild(svg);

    // 3. 句子黑/橙圆标 1 / 2 / 3（仅渲染属于该页的句标）
    (essay.sentences || []).forEach((s, idx) => {
      if (!s.badgePos) return;
      const badgePage = s.badgePos.pageIdx !== undefined ? Number(s.badgePos.pageIdx) : (Number(s.pageIdx) || 0);
      if (badgePage !== pageIdx) return;
      const badge = document.createElement('div');
      badge.className = 'essay-sent-badge' + (isSentTab && idx === state.activeSentenceIdx ? ' active' : '');
      badge.textContent = String(s.id || idx + 1);
      badge.style.left = (s.badgePos.x * 100) + '%';
      badge.style.top = (s.badgePos.y * 100) + '%';
      badge.addEventListener('click', (e) => {
        e.stopPropagation();
        state.activeTab = 'sentence';
        state.activeSentenceIdx = idx;
        global.EssayResultUi.renderRightEssayPanel();
        renderLeftEssayAnnotations();
      });
      layer.appendChild(badge);
    });

    // 4. 红圈错别字/拼音标注与上方手写体红字订正（仅渲染属于该页的标注）
    (essay.typos || []).forEach(t => {
      if (!t.box) return;
      if ((Number(t.pageIdx) || 0) !== pageIdx) return;
      const hit = document.createElement('div');
      hit.className = 'essay-typo-hit';
      hit.style.left = (t.box.x * 100) + '%';
      hit.style.top = (t.box.y * 100) + '%';
      hit.style.width = (t.box.w * 100) + '%';
      hit.style.height = (t.box.h * 100) + '%';
      const cx = t.box.x + (t.box.w || 0) / 2;
      const alignCls = cx > 0.68 ? ' align-right' : (cx < 0.32 ? ' align-left' : '');
      hit.innerHTML = `
        <span class="essay-typo-fix-label${alignCls}">${escHtml(t.fix || '')}</span>
        <svg class="essay-typo-oval" viewBox="0 0 100 70" preserveAspectRatio="none">
          <ellipse cx="50" cy="35" rx="46" ry="30" fill="none" stroke="#ef4444" stroke-width="4" transform="rotate(-3 50 35)"/>
        </svg>
      `;
      hit.addEventListener('click', (e) => {
        e.stopPropagation();
        showTypoPopover(t);
      });
      layer.appendChild(hit);
    });
  }

  function renderLeftEssayAnnotations() {
    const wrap = $('essay-canvas-wrap');
    const essay = state.essay;
    if (!wrap || !essay) return;
    wrap.querySelectorAll('.essay-page-item').forEach(pageEl => {
      const pageIdx = Number(pageEl.dataset.pageIdx) || 0;
      const layer = pageEl.querySelector('.essay-overlay-layer');
      renderEssayPageAnnotations(layer, essay, pageIdx);
    });
  }

  function init() {
    global.addEventListener('resize', syncEssayOverlayBounds);
    $('essay-canvas-wrap').addEventListener('click', () => {
      const pop = $('typo-detail-popover');
      if (pop) pop.classList.remove('visible');
    });
  }

  global.EssayResultAnnotations = {
    syncEssayOverlayBounds,
    showTypoPopover,
    renderLeftEssayAnnotations,
    init
  };
})(window);
