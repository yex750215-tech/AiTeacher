(function () {
  'use strict';
  const container = document.getElementById('viewport-container');
  if (!container) return;
  container.insertAdjacentHTML('beforeend', `
<!-- ==================== 视图 5：作文批改记录历史页 ==================== -->
<section id="view-history" class="essay-view">
  <header class="page-topbar">
    <button type="button" class="topbar-back-btn" id="btn-history-back" title="返回拍作文">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="15 18 9 12 15 6"></polyline>
      </svg>
    </button>
    <div class="topbar-center-title">作文批改记录</div>
    <div class="topbar-right-tools"></div>
  </header>

  <div class="history-filter-bar" id="history-date-filters"></div>

  <div class="history-grid-body">
    <div id="essay-history-groups"></div>
  </div>
</section>
  `);
})();
