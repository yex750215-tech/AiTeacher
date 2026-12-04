/**
 * 学情诊断 - 诊断记录页面 (页面/诊断记录页面.js)
 */
(function (global) {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
      <!-- ==================== 视图 6：诊断记录页 (#view-history) ==================== -->
      <section id="view-history" class="diag-view">

        <header class="hp-page-topbar">
          <div class="hp-top-left">
            <button type="button" class="hp-circle-back" id="btn-history-back" title="返回拍作业">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
            <div class="hp-title-wrap">
              <h1 class="hp-page-title">诊断记录</h1>
              <img class="hp-title-smile" src="../../公共/资源/导航微笑下划线.svg" alt="" />
              <span class="hp-meta-pill" id="history-total-badge">共 7 份档案</span>
            </div>
          </div>

          <div class="hp-top-actions">
            <div class="history-filter-tabs" id="history-filter-tabs">
              <button type="button" class="hist-filter-pill active" data-hfilter="all">全部</button>
              <button type="button" class="hist-filter-pill" data-hfilter="unfinished">未完成</button>
              <button type="button" class="hist-filter-pill" data-hfilter="mastered">已掌握</button>
              <button type="button" class="hist-filter-pill" data-hfilter="数">数学</button>
              <button type="button" class="hist-filter-pill" data-hfilter="语">语文</button>
              <button type="button" class="hist-filter-pill" data-hfilter="英">英语</button>
              <button type="button" class="hist-filter-pill" data-hfilter="物">物理</button>
              <button type="button" class="hist-filter-pill" data-hfilter="史">历史</button>
            </div>
            <button type="button" class="hp-pill-btn accent" id="fab-history-ai">✨ AI 学情趋势</button>
          </div>
        </header>

        <div class="history-bento-wrap">
          <div class="bento-glass-shell history-bento-shell">
            <div class="history-scroll">
              <div id="history-groups-mount"></div>
            </div>
          </div>
        </div>
      </section>

    `);
  }
})(window);
