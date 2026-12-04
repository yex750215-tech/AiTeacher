/**
 * 威学100 单词本模块 — 删除单词本二次确认弹窗 (前端/单词本/弹窗/删除单词本弹窗.js)
 */
(function (global) {
  'use strict';

  let initialized = false;
  let onConfirmCallback = null;

  function $(id) {
    return document.getElementById(id);
  }

  function ensureDom() {
    if ($('vocab-delete-modal')) return;
    const vp = $('viewport-container');
    if (!vp) return;

    vp.insertAdjacentHTML(
      'beforeend',
      `
      <div id="vocab-delete-modal" class="vocab-dialog-mask">
        <div class="vocab-dialog-card">
          <h3 class="vocab-dialog-title">删除单词本</h3>
          <p class="vocab-dialog-desc" id="vocab-delete-modal-desc">确定删除该单词本吗？删除后将从书架中移除。</p>
          <div class="vocab-dialog-actions">
            <button type="button" class="vocab-dialog-btn cancel" id="btn-vocab-delete-cancel">取消</button>
            <button type="button" class="vocab-dialog-btn danger" id="btn-vocab-delete-confirm">确认删除</button>
          </div>
        </div>
      </div>
    `
    );
  }

  function init() {
    if (initialized) return;
    ensureDom();
    initialized = true;

    const mask = $('vocab-delete-modal');
    if (mask) {
      mask.addEventListener('click', (e) => {
        if (e.target === mask) close();
      });
    }

    const cancelBtn = $('btn-vocab-delete-cancel');
    if (cancelBtn) cancelBtn.addEventListener('click', close);

    const confirmBtn = $('btn-vocab-delete-confirm');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        const cb = onConfirmCallback;
        close();
        if (cb) cb();
      });
    }
  }

  function open(bookName, onConfirm) {
    init();
    onConfirmCallback = typeof onConfirm === 'function' ? onConfirm : null;
    const desc = $('vocab-delete-modal-desc');
    if (desc) {
      desc.textContent = `确定删除单词本「${bookName}」吗？删除后将从书架中移除。`;
    }
    const mask = $('vocab-delete-modal');
    if (mask) mask.classList.add('open');
  }

  function close() {
    const mask = $('vocab-delete-modal');
    if (mask) mask.classList.remove('open');
  }

  global.VocabDeleteModal = { init, open, close };
})(window);
