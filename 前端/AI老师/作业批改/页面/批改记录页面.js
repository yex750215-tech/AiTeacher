/**
 * 作业批改 - 历史批改记录页面 (页面/批改记录页面.js)
 */
(function (global) {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
      <!-- ==================== 视图 6：批改记录整页 (批改记录.png) ==================== -->
      <section id="view-history" class="hw-view">
        <header class="result-topbar">
          <button type="button" class="res-back-btn" id="btn-history-back" title="返回拍照">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>
          <div class="result-top-title">批改记录</div>
          <div style="width:52px;"></div>
        </header>

        <div class="history-page-body" id="history-page-body"></div>

        <div class="history-floating-avatar" id="history-teacher-avatar" title="AI伴学老师">
          <img src="../../公共/资源/AI超级老师立绘.png" alt="AI老师" />
        </div>
      </section>

    `);
  }
})(window);
