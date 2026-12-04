/**
 * AI 口语 - DSE 专项评分报告详情页面 (前端/AI老师/口语/页面/DSE话题/话题评分报告页面.js)
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<section id="view-dse-report" class="spk-view">
  <div class="topbar">
    <div class="topbar-left">
      <button type="button" class="btn-back-circle" id="btn-back-from-dse-report" aria-label="返回"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
      <span class="page-title">DSE 专项评核报告</span>
      <span id="drp-time-badge" class="dh-dse-subchip"></span>
    </div>
    <div id="drp-top-actions" style="display:flex;align-items:center;gap:12px;flex-shrink:0;"></div>
  </div>
  <div id="dse-report-body" class="dse-rpt-scroll"></div>
</section>
  `);
})();
