/**
 * 威学100 单词本模块 — 视图 1：全部单词本（6 列网格 + 排序 / 编辑）(前端/单词本/页面/全部单词本视图.js)
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;

  vp.insertAdjacentHTML(
    'beforeend',
    `
  <section id="view-vocab-all" class="vocab-view active">
    <header class="vocab-topbar">
      <button type="button" class="vocab-back-btn" id="btn-vocab-all-back" title="返回在线查词">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
      </button>
      <div class="vocab-topbar-title">全部单词本</div>
      <div class="vocab-topbar-right"></div>
    </header>

    <div class="vocab-all-subbar">
      <button type="button" class="vocab-subbar-btn" id="btn-vocab-all-sort">排序</button>
      <span class="vocab-subbar-sep"></span>
      <button type="button" class="vocab-subbar-btn" id="btn-vocab-all-edit">编辑</button>
    </div>

    <div class="vocab-all-scroll">
      <div class="vocab-all-grid" id="vocab-all-grid"></div>
    </div>
  </section>
  `
  );
})();
