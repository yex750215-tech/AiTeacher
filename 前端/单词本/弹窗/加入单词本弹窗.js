/**
 * 威学100 单词本模块 — 加入单词本底部弹窗 (前端/单词本/弹窗/加入单词本弹窗.js)
 * 供「单词本词表页」与「在线查词单词详情页」共同复用
 */
(function (global) {
  'use strict';

  const BOOK_A_STAR_SVG = `
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M13 3H6.5C5.4 3 4.5 3.9 4.5 5V19C4.5 20.1 5.4 21 6.5 21H17.5C18.6 21 19.5 20.1 19.5 19V11.5"></path>
      <path d="M9.2 16.2L11.8 9.2L14.4 16.2"></path>
      <path d="M10.1 14H13.5"></path>
      <path d="M18.5 3.2L19.1 5.1L21 5.7L19.1 6.3L18.5 8.2L17.9 6.3L16 5.7L17.9 5.1L18.5 3.2Z" fill="currentColor" stroke="none"></path>
    </svg>`;

  const BOOK_PLUS_SVG = `
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M14 3H6.5C5.4 3 4.5 3.9 4.5 5V19C4.5 20.1 5.4 21 6.5 21H13"></path>
      <path d="M19.5 12.5V5C19.5 3.9 18.6 3 17.5 3H14"></path>
      <line x1="9" y1="8.5" x2="14.5" y2="8.5"></line>
      <line x1="9" y1="12.5" x2="12.5" y2="12.5"></line>
      <line x1="17.5" y1="14.5" x2="17.5" y2="20.5"></line>
      <line x1="14.5" y1="17.5" x2="20.5" y2="17.5"></line>
    </svg>`;

  const CHECK_SVG = `
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>`;

  let initialized = false;
  let currentWord = null;
  let onChangeCallback = null;

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return global.TabletCore ? global.TabletCore.escapeHtml(str) : String(str || '');
  }

  function toast(msg, ms) {
    if (typeof global.showToast === 'function') global.showToast(msg, ms || 1500);
  }

  function ensureDom() {
    if ($('vocab-collect-sheet')) return;
    const vp = $('viewport-container');
    if (!vp) return;

    vp.insertAdjacentHTML(
      'beforeend',
      `
      <div id="vocab-collect-sheet" class="vocab-sheet-mask">
        <div class="vocab-sheet-panel vocab-collect-panel">
          <div class="vocab-sheet-handle"></div>
          <div class="vocab-collect-heading">单词本</div>
          <div class="vocab-collect-list" id="vocab-collect-list"></div>
          <div class="vocab-collect-divider"></div>
          <button type="button" class="vocab-collect-create-btn" id="btn-vocab-collect-create">
            ${BOOK_PLUS_SVG}
            <span>新建单词本</span>
          </button>
        </div>
      </div>
    `
    );
  }

  function renderList() {
    const listEl = $('vocab-collect-list');
    if (!listEl || !global.VocabBookStore) return;

    const books = global.VocabBookStore.getCustomBooks();
    const spelling = currentWord ? String(currentWord.word || '').trim() : '';

    if (!books.length) {
      listEl.innerHTML =
        '<div style="padding:18px 10px;color:#9ca3af;font-size:20px;">暂无自定义单词本，请点击下方新建</div>';
      return;
    }

    listEl.innerHTML = books
      .map((book) => {
        const saved = spelling ? global.VocabBookStore.isWordInBook(book.id, spelling) : false;
        return `
        <button type="button" class="vocab-collect-row" data-collect-book="${escapeHtml(book.id)}">
          <span class="vocab-collect-row-left">
            ${BOOK_A_STAR_SVG}
            <span class="vocab-collect-row-name">${escapeHtml(book.name)}</span>
          </span>
          ${saved ? `<span class="vocab-collect-row-status">${CHECK_SVG}<span>已加入</span></span>` : ''}
        </button>`;
      })
      .join('');

    listEl.querySelectorAll('[data-collect-book]').forEach((row) => {
      row.addEventListener('click', () => {
        const bookId = row.dataset.collectBook;
        if (!bookId || !currentWord || !global.VocabBookStore) return;
        const spellingNow = String(currentWord.word || '').trim();
        const already = global.VocabBookStore.isWordInBook(bookId, spellingNow);
        const book = global.VocabBookStore.getBookById(bookId);

        if (already) {
          global.VocabBookStore.removeWordFromBook(bookId, spellingNow);
          toast(`已从「${book ? book.name : '单词本'}」移出`, 1400);
          renderList();
          if (onChangeCallback) onChangeCallback();
        } else {
          global.VocabBookStore.addWordToBook(bookId, currentWord);
          toast(`已加入「${book ? book.name : '单词本'}」`, 1400);
          close();
          if (onChangeCallback) onChangeCallback();
        }
      });
    });
  }

  function init() {
    if (initialized) return;
    ensureDom();
    initialized = true;

    const mask = $('vocab-collect-sheet');
    if (mask) {
      mask.addEventListener('click', (e) => {
        if (e.target === mask) close();
      });
    }

    const createBtn = $('btn-vocab-collect-create');
    if (createBtn) {
      createBtn.addEventListener('click', () => {
        const wordNow = currentWord;
        const onChanged = onChangeCallback;
        close();

        if (!global.VocabNameModal) return;
        global.VocabNameModal.open({
          title: '新建单词本',
          placeholder: '输入新单词本名称',
          confirmText: '创建并加入',
          onSubmit: (name) => {
            if (!global.VocabBookStore) return;
            const res = global.VocabBookStore.createCustomBook(name);
            if (!res.ok) {
              toast(res.error || '创建失败', 1500);
              return;
            }
            if (wordNow && wordNow.word) {
              global.VocabBookStore.addWordToBook(res.book.id, wordNow);
              toast(`已新建「${res.book.name}」并加入单词`, 1600);
            } else {
              toast(`已新建单词本「${res.book.name}」`, 1500);
            }
            if (onChanged) onChanged();
            if (global.VocabBookApp && typeof global.VocabBookApp.refreshShelfViews === 'function') {
              global.VocabBookApp.refreshShelfViews();
            }
          }
        });
      });
    }
  }

  function open(wordPayload, opts = {}) {
    init();
    if (!wordPayload || !wordPayload.word) {
      toast('当前没有可收藏的单词', 1500);
      return;
    }
    currentWord = wordPayload;
    onChangeCallback = typeof opts.onChange === 'function' ? opts.onChange : null;
    renderList();
    const mask = $('vocab-collect-sheet');
    if (mask) mask.classList.add('open');
  }

  function close() {
    const mask = $('vocab-collect-sheet');
    if (mask) mask.classList.remove('open');
  }

  global.VocabCollectModal = { init, open, close };
})(window);
