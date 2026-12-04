/**
 * AI 口语 - 每日随口练对话报告列表页面 (前端/AI老师/口语/页面/日常对话/对话报告列表页面.js)
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<section id="view-daily-history" class="spk-view">
  <div class="dh-clean-topbar">
    <div class="dh-top-left">
      <button type="button" class="btn-back-circle" id="btn-back-from-history" aria-label="返回" title="返回上一页">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>
      </button>
      <span class="dh-clean-title">对话报告</span>
    </div>
    <div class="dh-top-right">
      <div class="dh-list-meta">
        <span id="dh-list-count">共 0 份报告</span>
      </div>
      <div class="dh-sort-group" id="dh-sort-group">
        <button type="button" class="dh-sort-btn active" data-dh-sort="newest">最新时间</button>
        <button type="button" class="dh-sort-btn" data-dh-sort="score">综合高分</button>
      </div>
    </div>
  </div>

  <div class="dh-workspace">
    <div class="dh-records-pane">
      <div id="history-list-body"></div>
    </div>
  </div>
</section>
  `);
})();
