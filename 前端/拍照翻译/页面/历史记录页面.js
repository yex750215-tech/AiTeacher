/**
 * 威学100 拍照翻译模块 — 视图6：拍照翻译历史记录页（融合中英文写作批改记录视觉与日期筛选）
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;

  vp.insertAdjacentHTML('beforeend', `
  <!-- ==================== 视图 6：拍照翻译历史记录页 ==================== -->
  <section id="view-history" class="pt-view">
    <header class="pt-history-topbar">
      <button type="button" class="pt-history-back-btn" id="btn-history-back" title="返回拍照">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
      </button>
      <div class="pt-history-title">拍照翻译记录</div>
      <div class="pt-history-topbar-right"></div>
    </header>

    <div class="pt-history-filter-bar" id="pt-history-date-filters"></div>

    <div class="pt-history-grid-body">
      <div id="pt-history-groups"></div>
    </div>
  </section>
  `);
})();
