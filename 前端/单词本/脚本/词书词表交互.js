/**
 * 威学100 单词本模块 — 词书单词列表详情页交互逻辑 (前端/单词本/脚本/词书词表交互.js)
 */
(function (global) {
  'use strict';

  const SPEAKER_WAVE_SVG = `
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
      <path d="M5 9.5a3.8 3.8 0 0 1 0 5"></path>
      <path d="M9.5 6.8a7.8 7.8 0 0 1 0 10.4"></path>
      <path d="M14 4.2a12 12 0 0 1 0 15.6"></path>
    </svg>`;

  const EYE_OFF_SVG = `
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
      <line x1="1" y1="1" x2="23" y2="23"></line>
    </svg>`;

  const EYE_ON_SVG = `
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    </svg>`;

  const TRASH_SVG = `
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="3 6 5 6 21 6"></polyline>
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
      <path d="M10 11v6"></path>
      <path d="M14 11v6"></path>
    </svg>`;

  const bookState = {
    currentBook: null,
    returnView: 'vocab-all',
    accent: 'us',
    maskMeanings: false,
    searchKeyword: '',
    page: 1,
    lastPage: 1,
    total: 0,
    words: [],
    loading: false,
    reqSeq: 0,
    searchTimer: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return global.TabletCore ? global.TabletCore.escapeHtml(str) : String(str || '');
  }

  function toast(msg, ms) {
    if (typeof global.showToast === 'function') global.showToast(msg, ms || 1500);
  }

  function renderHeader() {
    const book = bookState.currentBook;
    if (!book) return;
    const isCustom = book.kind === 'custom';
    const liveBook = isCustom && global.VocabBookStore ? global.VocabBookStore.getBookById(book.id) || book : book;
    bookState.currentBook = liveBook;

    const metaName = $('vocab-book-meta-name');
    const metaCount = $('vocab-book-meta-count');

    if (metaName) metaName.textContent = liveBook.name;

    const totalNum = isCustom ? (liveBook.words || []).length : bookState.total || liveBook.wordsCount || 0;
    if (metaCount) metaCount.textContent = `${totalNum}词`;

    const maskBtn = $('btn-vocab-book-mask');
    const maskLabel = $('vocab-book-mask-label');
    const maskIcon = $('vocab-book-mask-icon');
    if (maskBtn) maskBtn.classList.toggle('active', bookState.maskMeanings);
    if (maskLabel) maskLabel.textContent = bookState.maskMeanings ? '显示释义' : '隐藏释义';
    if (maskIcon) maskIcon.innerHTML = bookState.maskMeanings ? EYE_ON_SVG : EYE_OFF_SVG;

    const shelfBtn = $('btn-vocab-book-shelf-toggle');
    const shelfLabel = $('vocab-book-shelf-toggle-label');
    if (shelfBtn && shelfLabel && global.VocabBookStore) {
      if (!isCustom && liveBook.apiBookId && bookState.returnView === 'vocab-add') {
        const added = global.VocabBookStore.isOfficialBookAdded(liveBook.apiBookId);
        shelfBtn.style.display = 'inline-flex';
        shelfBtn.classList.toggle('active', added);
        shelfLabel.textContent = added ? '移出词书' : '添加词书';
      } else {
        shelfBtn.style.display = 'none';
      }
    }
  }

  function navigateToWordDetail(item) {
    if (!item || !item.word) return;
    if (global.VocabBookStore) {
      global.VocabBookStore.stopAudio();
      if (bookState.currentBook && !global.VocabBookStore.getBookById(bookState.currentBook.id)) {
        global.VocabBookStore.savePreviewBook(bookState.currentBook);
      }
    }
    const qs = new URLSearchParams({
      word: item.word,
      from: 'vocab',
      bookId: bookState.currentBook ? bookState.currentBook.id : '',
      bookReturn: bookState.returnView || 'vocab-all'
    });
    if (item.wordId) qs.set('wordId', String(item.wordId));
    global.navigateToPage(`../查词/index.html?${qs.toString()}`);
  }

  function renderWordsList() {
    const listEl = $('vocab-book-words-list');
    const moreWrap = $('vocab-book-load-more-wrap');
    const moreBtn = $('btn-vocab-book-load-more');
    const book = bookState.currentBook;
    if (!listEl || !book || !global.VocabBookStore) return;

    const isCustom = book.kind === 'custom';
    const items = bookState.words;

    if (!items.length) {
      if (bookState.loading) {
        listEl.innerHTML = `
          <div class="vocab-loading-box">
            <div class="vocab-spinner"></div>
            <span>正在加载单词列表...</span>
          </div>`;
      } else if (bookState.searchKeyword) {
        listEl.innerHTML = `
          <div class="vocab-empty-box">
            <div class="vocab-empty-text">未在当前词书中找到匹配 “${escapeHtml(bookState.searchKeyword)}” 的单词</div>
          </div>`;
      } else if (isCustom) {
        listEl.innerHTML = `
          <div class="vocab-empty-box">
            <div class="vocab-empty-text">当前单词本暂无单词，查词时可将生词收藏到这里</div>
            <button type="button" class="vocab-empty-cta" id="btn-vocab-go-lookup">去查词添加</button>
          </div>`;
        const goBtn = $('btn-vocab-go-lookup');
        if (goBtn) {
          goBtn.addEventListener('click', () => global.navigateToPage('../查词/index.html'));
        }
      } else {
        listEl.innerHTML = `
          <div class="vocab-empty-box">
            <div class="vocab-empty-text">暂无单词数据</div>
          </div>`;
      }
      if (moreWrap) moreWrap.style.display = 'none';
      return;
    }

    listEl.innerHTML = items
      .map((w, idx) => {
        const meaningText = Array.isArray(w.definitions) && w.definitions.length
          ? w.definitions.map((d) => `${d.pos || ''}${d.meaning || ''}`).join('；')
          : (w.brief || '').replace(/([a-zA-Z]+\.)\s+/g, '$1');

        const actionHtml = isCustom
          ? `
          <div class="vocab-word-actions">
            <button type="button" class="vocab-word-icon-btn danger" data-word-remove="${idx}" title="从本词书移出">${TRASH_SVG}</button>
          </div>`
          : '';

        return `
        <div class="vocab-word-row" data-word-idx="${idx}">
          <div class="vocab-word-left">
            <button type="button" class="vocab-word-speak-btn" data-word-speak="${idx}" title="点击发音">${SPEAKER_WAVE_SVG}</button>
            <div class="vocab-word-main">
              <div class="vocab-word-spelling">${escapeHtml(w.word)}</div>
              <div class="vocab-word-meaning ${bookState.maskMeanings ? 'masked' : ''}" data-word-meaning="${idx}">${escapeHtml(meaningText || '点击查看详细释义')}</div>
            </div>
          </div>
          ${actionHtml}
        </div>`;
      })
      .join('');

    listEl.querySelectorAll('[data-word-speak]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = items[Number(btn.dataset.wordSpeak)];
        if (!item) return;
        const audioUrl = bookState.accent === 'uk' ? (item.audioUk || item.audioUs) : (item.audioUs || item.audioUk);
        listEl.querySelectorAll('.vocab-word-speak-btn.playing').forEach((b) => b.classList.remove('playing'));
        global.VocabBookStore.playWordAudio(audioUrl, item.word, bookState.accent, {
          onStart: () => btn.classList.add('playing'),
          onEnd: () => btn.classList.remove('playing')
        });
      });
    });

    listEl.querySelectorAll('[data-word-meaning]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (bookState.maskMeanings && el.classList.contains('masked')) {
          e.stopPropagation();
          el.classList.remove('masked');
        }
      });
    });

    listEl.querySelectorAll('[data-word-remove]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = items[Number(btn.dataset.wordRemove)];
        if (!item || !bookState.currentBook) return;
        global.VocabBookStore.removeWordFromBook(bookState.currentBook.id, item.word);
        toast(`已移出「${item.word}」`, 1300);
        if (global.VocabBookApp) global.VocabBookApp.refreshShelfViews();
        loadWords({ reset: true });
      });
    });

    listEl.querySelectorAll('[data-word-idx]').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        const item = items[Number(row.dataset.wordIdx)];
        if (item) navigateToWordDetail(item);
      });
    });

    const hasMore = !isCustom && bookState.page < bookState.lastPage;
    if (moreWrap) moreWrap.style.display = hasMore ? 'flex' : 'none';
    if (moreBtn) {
      moreBtn.disabled = bookState.loading;
      moreBtn.textContent = bookState.loading ? '正在加载...' : '加载更多单词';
    }
  }

  async function loadWords({ reset = false } = {}) {
    const book = bookState.currentBook;
    if (!book || !global.VocabBookStore) return;

    if (book.kind === 'custom') {
      const liveBook = global.VocabBookStore.getBookById(book.id) || book;
      bookState.currentBook = liveBook;
      const kw = bookState.searchKeyword.trim().toLowerCase();
      const allWords = Array.isArray(liveBook.words) ? liveBook.words : [];
      bookState.words = kw
        ? allWords.filter((w) => String(w.word || '').toLowerCase().includes(kw) || String(w.brief || '').toLowerCase().includes(kw))
        : allWords.slice();
      bookState.total = allWords.length;
      bookState.page = 1;
      bookState.lastPage = 1;
      bookState.loading = false;
      renderHeader();
      renderWordsList();
      return;
    }

    if (!reset && (bookState.loading || bookState.page >= bookState.lastPage)) return;
    const seq = ++bookState.reqSeq;
    const nextPage = reset ? 1 : bookState.page + 1;

    if (reset) {
      bookState.words = [];
      bookState.page = 1;
      bookState.lastPage = 1;
      const scroller = $('vocab-book-words-scroll');
      if (scroller) scroller.scrollTop = 0;
    }

    bookState.loading = true;
    renderWordsList();

    const res = await global.VocabBookStore.fetchBookWords({
      bookId: book.apiBookId,
      page: nextPage,
      pageSize: 30,
      keyword: bookState.searchKeyword
    });

    if (seq !== bookState.reqSeq) return;
    bookState.loading = false;

    if (res && res.ok && Array.isArray(res.items)) {
      bookState.page = res.currentPage || nextPage;
      bookState.lastPage = res.lastPage || 1;
      if (!bookState.searchKeyword) {
        bookState.total = res.total || book.wordsCount || res.items.length;
      }
      bookState.words = reset ? res.items.slice() : bookState.words.concat(res.items);
      renderHeader();
      renderWordsList();
    } else {
      const listEl = $('vocab-book-words-list');
      if (reset && listEl) {
        listEl.innerHTML = `
          <div class="vocab-empty-box">
            <div class="vocab-empty-text">${escapeHtml((res && res.error) || '加载单词列表失败，请重试')}</div>
            <button type="button" class="vocab-empty-cta" id="btn-vocab-book-retry">重新加载</button>
          </div>`;
        const retry = $('btn-vocab-book-retry');
        if (retry) retry.addEventListener('click', () => loadWords({ reset: true }));
      } else {
        renderWordsList();
        toast((res && res.error) || '加载更多失败', 1600);
      }
    }
  }

  function open(book, returnView) {
    bookState.currentBook = book;
    bookState.returnView = returnView || 'vocab-all';
    bookState.searchKeyword = '';
    bookState.maskMeanings = false;
    bookState.total = Number(book.wordsCount || 0);

    renderHeader();
    loadWords({ reset: true });
  }

  function getReturnView() {
    return bookState.returnView || 'vocab-all';
  }

  function refreshHeaderIfCustom() {
    if (bookState.currentBook && bookState.currentBook.kind === 'custom') {
      renderHeader();
    }
  }

  function init() {
    const shelfBtn = $('btn-vocab-book-shelf-toggle');
    if (shelfBtn) {
      shelfBtn.addEventListener('click', () => {
        const book = bookState.currentBook;
        if (!book || book.kind === 'custom' || !book.apiBookId || !global.VocabBookStore) return;
        const apiId = Number(book.apiBookId);
        const added = global.VocabBookStore.isOfficialBookAdded(apiId);
        if (added) {
          const officialId = `official_${apiId}`;
          const existing = global.VocabBookStore.getBookById(officialId);
          if (existing && existing.isDefault) {
            toast('默认单词本不可移除，请先将其他单词本设为默认', 1800);
            return;
          }
          const delRes = global.VocabBookStore.deleteBook(officialId);
          if (delRes.ok) {
            toast(`已移除「${book.name}」`, 1500);
            if (global.VocabBookApp) global.VocabBookApp.refreshShelfViews();
            if (global.VocabRecommendView) global.VocabRecommendView.syncAddButtons();
            renderHeader();
          } else {
            toast((delRes && delRes.error) || '移除失败', 1500);
          }
        } else {
          const res = global.VocabBookStore.addOfficialBook({
            id: apiId,
            name: book.name,
            coverUrl: book.coverUrl,
            description: book.description,
            wordsCount: bookState.total || book.wordsCount || 0
          });
          if (res.ok) {
            toast(`已添加「${book.name}」到单词本`, 1500);
            if (global.VocabBookApp) global.VocabBookApp.refreshShelfViews();
            if (global.VocabRecommendView) global.VocabRecommendView.syncAddButtons();
            renderHeader();
          } else {
            toast((res && res.error) || '添加失败', 1500);
          }
        }
      });
    }

    const maskBtn = $('btn-vocab-book-mask');
    if (maskBtn) {
      maskBtn.addEventListener('click', () => {
        bookState.maskMeanings = !bookState.maskMeanings;
        renderHeader();
        renderWordsList();
      });
    }

    const moreBtn = $('btn-vocab-book-load-more');
    if (moreBtn) {
      moreBtn.addEventListener('click', () => loadWords({ reset: false }));
    }

    const scroller = $('vocab-book-words-scroll');
    if (scroller) {
      scroller.addEventListener('scroll', () => {
        if (!bookState.currentBook || bookState.currentBook.kind === 'custom') return;
        if (bookState.loading || bookState.page >= bookState.lastPage) return;
        const remain = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
        if (remain < 260) loadWords({ reset: false });
      });
    }
  }

  global.VocabBookWordsView = {
    init,
    open,
    getReturnView,
    refreshHeaderIfCustom
  };
})(window);
