/**
 * 威学100 单词本模块 — 视图 3：添加单词本（全屏铺满 3 列词库网格 + 新建单词本）(前端/单词本/页面/添加单词本视图.js)
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;

  vp.insertAdjacentHTML(
    'beforeend',
    `
  <section id="view-vocab-add" class="vocab-view">
    <header class="vocab-topbar">
      <button type="button" class="vocab-back-btn" id="btn-vocab-add-back" title="返回">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
      </button>
      <div class="vocab-topbar-title">添加单词本</div>
      <div class="vocab-topbar-right">
        <button type="button" class="vocab-create-pill-btn" id="btn-vocab-create-new">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          <span>新建单词本</span>
        </button>
      </div>
    </header>

    <div class="vocab-add-shell">
      <div class="vocab-add-head-row">
        <div class="vocab-rec-title-group">
          <h2 class="vocab-rec-heading">推荐词库</h2>
          <span class="vocab-rec-total-badge" id="vocab-rec-total-badge">精选官方词书</span>
        </div>

        <div class="vocab-rec-search-box">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input type="text" id="vocab-rec-search-input" class="vocab-rec-search-input" placeholder="搜索词书名称" />
        </div>
      </div>

      <div class="vocab-rec-tabs" id="vocab-rec-tabs"></div>

      <div class="vocab-rec-list-scroll" id="vocab-rec-list-scroll">
        <div class="vocab-rec-grid" id="vocab-rec-list"></div>
        <div class="vocab-load-more-wrap" id="vocab-rec-load-more-wrap" style="display: none;">
          <button type="button" class="vocab-load-more-btn" id="btn-vocab-rec-load-more">加载更多词书</button>
        </div>
      </div>
    </div>
  </section>
  `
  );
})();
