/**
 * 威学100 单词本模块 — 视图 4：词书词表详情页（1:1 极简大字词表 + 悬浮隐藏释义）(前端/单词本/页面/词书详情视图.js)
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;

  vp.insertAdjacentHTML(
    'beforeend',
    `
  <section id="view-vocab-book" class="vocab-view">
    <header class="vocab-topbar">
      <button type="button" class="vocab-back-btn" id="btn-vocab-book-back" title="返回">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
      </button>
      <div class="vocab-topbar-right">
        <button type="button" class="vocab-book-toolbar-pill" id="btn-vocab-book-shelf-toggle" style="display: none;" title="添加或移除词书">
          <span id="vocab-book-shelf-toggle-label">添加词书</span>
        </button>
      </div>
    </header>

    <div class="vocab-book-words-scroll" id="vocab-book-words-scroll">
      <div class="vocab-book-content-col">
        <div class="vocab-book-title-row">
          <h1 class="vocab-book-meta-name" id="vocab-book-meta-name">我的单词本</h1>
          <span class="vocab-book-total-text" id="vocab-book-meta-count">0词</span>
        </div>

        <div id="vocab-book-words-list"></div>
        <div class="vocab-load-more-wrap" id="vocab-book-load-more-wrap" style="display: none;">
          <button type="button" class="vocab-load-more-btn" id="btn-vocab-book-load-more">加载更多单词</button>
        </div>
      </div>
    </div>

    <button type="button" class="vocab-floating-mask-btn" id="btn-vocab-book-mask" title="遮挡中文释义自测">
      <span class="vocab-floating-mask-icon" id="vocab-book-mask-icon">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
          <line x1="1" y1="1" x2="23" y2="23"></line>
        </svg>
      </span>
      <span id="vocab-book-mask-label">隐藏释义</span>
    </button>
  </section>
  `
  );
})();
