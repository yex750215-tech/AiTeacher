/**
 * 威学100 单词本模块 — 排序方式底部弹窗 (前端/单词本/弹窗/排序方式弹窗.js)
 * 选项：自定义排序 / 字母排序 / 时间正序 / 时间倒序 / 取消
 */
(function (global) {
  'use strict';

  const SORT_OPTIONS = [
    { id: 'custom', label: '自定义排序' },
    { id: 'alpha', label: '字母排序' },
    { id: 'time-asc', label: '时间正序' },
    { id: 'time-desc', label: '时间倒序' }
  ];

  let initialized = false;
  let onSelectCallback = null;

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return global.TabletCore ? global.TabletCore.escapeHtml(str) : String(str || '');
  }

  function ensureDom() {
    if ($('vocab-sort-sheet')) return;
    const vp = $('viewport-container');
    if (!vp) return;

    vp.insertAdjacentHTML(
      'beforeend',
      `
      <div id="vocab-sort-sheet" class="vocab-sheet-mask">
        <div class="vocab-sheet-panel">
          <div id="vocab-sort-options"></div>
          <div class="vocab-sort-divider"></div>
          <button type="button" class="vocab-sort-cancel" id="btn-vocab-sort-cancel">取消</button>
        </div>
      </div>
    `
    );
  }

  function init() {
    if (initialized) return;
    ensureDom();
    initialized = true;

    const mask = $('vocab-sort-sheet');
    if (mask) {
      mask.addEventListener('click', (e) => {
        if (e.target === mask) close();
      });
    }

    const cancelBtn = $('btn-vocab-sort-cancel');
    if (cancelBtn) cancelBtn.addEventListener('click', close);
  }

  function open(currentMode, onSelect) {
    init();
    onSelectCallback = typeof onSelect === 'function' ? onSelect : null;

    const container = $('vocab-sort-options');
    if (container) {
      container.innerHTML = SORT_OPTIONS.map(
        (opt) => `
        <button type="button" class="vocab-sort-option ${opt.id === currentMode ? 'active' : ''}" data-sort-mode="${opt.id}">
          ${escapeHtml(opt.label)}
        </button>`
      ).join('');

      container.querySelectorAll('[data-sort-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = btn.dataset.sortMode;
          close();
          if (onSelectCallback) onSelectCallback(mode);
        });
      });
    }

    const mask = $('vocab-sort-sheet');
    if (mask) mask.classList.add('open');
  }

  function close() {
    const mask = $('vocab-sort-sheet');
    if (mask) mask.classList.remove('open');
  }

  global.VocabSortModal = { init, open, close };
})(window);
