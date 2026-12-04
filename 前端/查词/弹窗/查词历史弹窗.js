/**
 * 威学100 查词模块 — 查词与翻译历史弹窗组件 (前端/查词/弹窗/查词历史弹窗.js)
 */
(function (global) {
  'use strict';

  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
    <div id="history-modal" class="history-modal-mask" aria-hidden="true">
      <div class="history-modal-card" role="dialog" aria-modal="true" aria-labelledby="history-modal-title">
        <div class="history-header">
          <div class="history-title" id="history-modal-title">查词</div>
          <div class="history-header-actions">
            <button type="button" class="history-clear-btn" id="btn-history-clear" title="清空历史记录">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                <path d="M10 11v6"></path>
                <path d="M14 11v6"></path>
              </svg>
              <span>清空</span>
            </button>
            <button type="button" class="history-close-btn" id="btn-history-close" title="关闭">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>
        <div class="history-modal-body">
          <div id="home-history-list" class="history-list"></div>
        </div>
      </div>
    </div>

    <div id="history-clear-confirm-modal" class="history-confirm-mask" aria-hidden="true">
      <div class="history-confirm-card" role="alertdialog" aria-modal="true" aria-labelledby="history-confirm-title">
        <div class="history-confirm-icon" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
            <path d="M10 11v6"></path>
            <path d="M14 11v6"></path>
          </svg>
        </div>
        <h4 class="history-confirm-title" id="history-confirm-title">清空查词历史</h4>
        <p class="history-confirm-desc" id="history-confirm-desc">确定要清空全部查词记录吗？清空后将无法恢复。</p>
        <div class="history-confirm-actions">
          <button type="button" class="history-confirm-btn cancel" id="btn-history-clear-cancel">取消</button>
          <button type="button" class="history-confirm-btn danger" id="btn-history-clear-confirm">确认清空</button>
        </div>
      </div>
    </div>
    `);
  }

  let onSelectCallback = null;

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return global.TabletCore ? global.TabletCore.escapeHtml(str) : String(str || '');
  }

  function toast(msg, ms) {
    if (typeof global.showToast === 'function') global.showToast(msg, ms || 1400);
  }

  function render() {
    const container = $('home-history-list');
    if (!container || !global.DictService) return;
    const list = global.DictService.loadHistory();
    if (!list.length) {
      container.innerHTML = '<div class="history-empty">暂无查询历史，输入单词、语音说话或拍照即可开始查词</div>';
      return;
    }

    container.innerHTML = list
      .map(
        (item, idx) => `
      <div class="history-row" data-hist-idx="${idx}">
        <span class="history-query">${escapeHtml(item.query)}</span>
        <span class="history-brief">${escapeHtml(item.brief || '')}</span>
      </div>`
      )
      .join('');

    container.querySelectorAll('.history-row').forEach((row) => {
      row.addEventListener('click', () => {
        const idx = Number(row.dataset.histIdx);
        const item = list[idx];
        close();
        if (item && item.query && typeof onSelectCallback === 'function') {
          onSelectCallback(item.query);
        }
      });
    });
  }

  function openClearConfirm() {
    const list = global.DictService ? global.DictService.loadHistory() : [];
    if (!list.length) {
      toast('当前暂无可清空的查询历史', 1300);
      return;
    }
    const desc = $('history-confirm-desc');
    if (desc) {
      desc.textContent = `确定要清空全部 ${list.length} 条查词记录吗？清空后将无法恢复。`;
    }
    const confirmMask = $('history-clear-confirm-modal');
    if (confirmMask) {
      confirmMask.classList.add('open');
      confirmMask.setAttribute('aria-hidden', 'false');
    }
  }

  function closeClearConfirm() {
    const confirmMask = $('history-clear-confirm-modal');
    if (confirmMask) {
      confirmMask.classList.remove('open');
      confirmMask.setAttribute('aria-hidden', 'true');
    }
  }

  function open() {
    render();
    const mask = $('history-modal');
    if (mask) {
      mask.classList.add('open');
      mask.setAttribute('aria-hidden', 'false');
    }
  }

  function close() {
    closeClearConfirm();
    const mask = $('history-modal');
    if (mask) {
      mask.classList.remove('open');
      mask.setAttribute('aria-hidden', 'true');
    }
  }

  function init(opts = {}) {
    onSelectCallback = typeof opts.onSelect === 'function' ? opts.onSelect : null;

    const btnClear = $('btn-history-clear');
    if (btnClear) {
      btnClear.addEventListener('click', openClearConfirm);
    }

    const btnCancelClear = $('btn-history-clear-cancel');
    if (btnCancelClear) {
      btnCancelClear.addEventListener('click', closeClearConfirm);
    }

    const btnConfirmClear = $('btn-history-clear-confirm');
    if (btnConfirmClear) {
      btnConfirmClear.addEventListener('click', () => {
        if (global.DictService) global.DictService.clearHistory();
        closeClearConfirm();
        render();
        toast('已清空查询历史', 1400);
      });
    }

    const confirmMask = $('history-clear-confirm-modal');
    if (confirmMask) {
      confirmMask.addEventListener('click', (e) => {
        if (e.target === confirmMask) closeClearConfirm();
      });
    }

    const btnClose = $('btn-history-close');
    if (btnClose) btnClose.addEventListener('click', close);

    const mask = $('history-modal');
    if (mask) {
      mask.addEventListener('click', (e) => {
        if (e.target === mask) close();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (confirmMask && confirmMask.classList.contains('open')) {
        closeClearConfirm();
        return;
      }
      if (mask && mask.classList.contains('open')) {
        close();
      }
    });
  }

  global.DictHistoryModal = {
    open,
    close,
    render,
    init
  };
})(window);
