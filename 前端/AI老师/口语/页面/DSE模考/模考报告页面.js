/**
 * AI 口语 - 全真 DSE 模考评分报告页面 (前端/AI老师/口语/页面/DSE模考/模考报告页面.js)
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<section id="view-mock-report" class="spk-view">
  <div class="topbar">
    <div class="topbar-left">
      <button type="button" class="btn-back-circle" id="btn-back-from-mock-report" aria-label="返回"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
      <span class="page-title">HKDSE Paper 4 官方模考成绩单</span>
    </div>
    <button type="button" class="cta-grad-btn" id="btn-mr-return" style="padding:12px 32px;font-size:18px;">返回模考大厅</button>
  </div>
  <div id="mock-report-body" class="dse-rpt-scroll"></div>
</section>
  `);
})();
