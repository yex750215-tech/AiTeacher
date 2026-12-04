/**
 * AI 口语 - DSE 专项评分记录页面 (前端/AI老师/口语/页面/DSE话题/话题评分记录页面.js)
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<section id="view-dse-history" class="spk-view">
  <div class="topbar">
    <div class="topbar-left">
      <button type="button" class="btn-back-circle" id="btn-back-from-dse-history" data-nav="topics" aria-label="返回"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
      <span class="page-title">DSE 评分记录</span>
    </div>
    <div style="display:flex;align-items:center;gap:12px;flex-shrink:0;">
      <div class="dh-mode-switch" id="dse-hist-filters">
        <button type="button" class="dh-filter-pill active" data-dse-hist-mode="all">全部</button>
        <button type="button" class="dh-filter-pill" data-dse-hist-mode="Part A">Part A</button>
        <button type="button" class="dh-filter-pill" data-dse-hist-mode="Part B">Part B</button>
      </div>
    </div>
  </div>

  <div class="dh-records-pane">
    <div id="dse-hist-list-body" class="dh-dse-list-grid"></div>
  </div>
</section>
  `);
})();
