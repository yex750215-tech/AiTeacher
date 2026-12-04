/**
 * AI 口语 - 全真 DSE 模考记录页面 (前端/AI老师/口语/页面/DSE模考/模考记录页面.js)
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<section id="view-mock-history" class="spk-view">
  <div class="topbar">
    <div class="topbar-left">
      <button type="button" class="btn-back-circle" id="btn-back-from-mock-history" data-nav="mock-topics" aria-label="返回"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
      <span class="page-title">全真模考记录</span>
    </div>
    <div style="display:flex;align-items:center;gap:12px;flex-shrink:0;">
      <div class="dh-mode-switch" id="mock-hist-filters">
        <button type="button" class="dh-filter-pill active" data-mock-hist-filter="all">全部记录</button>
        <button type="button" class="dh-filter-pill" data-mock-hist-filter="star">Level 5+</button>
        <button type="button" class="dh-filter-pill" data-mock-hist-filter="authentic">1:1 真考场</button>
      </div>
    </div>
  </div>

  <div id="mock-hist-kpi-grid" class="mock-hist-kpi-grid"></div>

  <div class="dh-records-pane">
    <div class="dh-list-toolbar">
      <div class="dh-list-meta">
        <span id="mock-hist-count" style="font-size:22px;font-weight:700;color:#1e293b;">共 0 场模考成绩</span>
      </div>
    </div>
    <div id="mock-hist-list-body" class="dh-dse-list-grid"></div>
  </div>
</section>
  `);
})();
