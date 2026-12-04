/**
 * 威学100 单词本模块 — 新建 / 重命名单词本输入弹窗 (前端/单词本/弹窗/单词本命名弹窗.js)
 */
(function (global) {
  'use strict';

  let initialized = false;
  let onSubmitCallback = null;

  function $(id) {
    return document.getElementById(id);
  }

  function toast(msg, ms) {
    if (typeof global.showToast === 'function') global.showToast(msg, ms || 1500);
  }

  function ensureDom() {
    if ($('vocab-name-modal')) return;
    const vp = $('viewport-container');
    if (!vp) return;

    vp.insertAdjacentHTML(
      'beforeend',
      `
      <div id="vocab-name-modal" class="vocab-dialog-mask">
        <div class="vocab-dialog-card">
          <h3 class="vocab-dialog-title" id="vocab-name-modal-title">新建单词本</h3>
          <input type="text" id="vocab-name-modal-input" class="vocab-dialog-input" maxlength="30" placeholder="请输入单词本名称" />
          <div class="vocab-dialog-actions">
            <button type="button" class="vocab-dialog-btn cancel" id="btn-vocab-name-cancel">取消</button>
            <button type="button" class="vocab-dialog-btn confirm" id="btn-vocab-name-confirm">确定</button>
          </div>
        </div>
      </div>
    `
    );
  }

  function submit() {
    const inp = $('vocab-name-modal-input');
    const val = String((inp && inp.value) || '').trim();
    if (!val) {
      toast('请输入单词本名称', 1400);
      if (inp) inp.focus();
      return;
    }
    const cb = onSubmitCallback;
    close();
    if (cb) cb(val);
  }

  function init() {
    if (initialized) return;
    ensureDom();
    initialized = true;

    const mask = $('vocab-name-modal');
    if (mask) {
      mask.addEventListener('click', (e) => {
        if (e.target === mask) close();
      });
    }

    const cancelBtn = $('btn-vocab-name-cancel');
    if (cancelBtn) cancelBtn.addEventListener('click', close);

    const okBtn = $('btn-vocab-name-confirm');
    if (okBtn) okBtn.addEventListener('click', submit);

    const inp = $('vocab-name-modal-input');
    if (inp) {
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          submit();
        } else if (e.key === 'Escape') {
          close();
        }
      });
    }
  }

  function open({ title = '新建单词本', initialValue = '', placeholder = '请输入单词本名称', confirmText = '确定', onSubmit } = {}) {
    init();
    onSubmitCallback = typeof onSubmit === 'function' ? onSubmit : null;

    const titleEl = $('vocab-name-modal-title');
    const inp = $('vocab-name-modal-input');
    const okBtn = $('btn-vocab-name-confirm');

    if (titleEl) titleEl.textContent = title;
    if (okBtn) okBtn.textContent = confirmText;
    if (inp) {
      inp.placeholder = placeholder;
      inp.value = initialValue || '';
    }

    const mask = $('vocab-name-modal');
    if (mask) mask.classList.add('open');

    setTimeout(() => {
      if (inp) {
        inp.focus();
        inp.select();
      }
    }, 60);
  }

  function close() {
    const mask = $('vocab-name-modal');
    if (mask) mask.classList.remove('open');
  }

  global.VocabNameModal = { init, open, close };
})(window);
