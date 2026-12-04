/**
 * 威学100 单词本模块 — 主路由控制器 (前端/单词本/脚本/单词本主控.js)
 * 负责视图切换、弹窗装配、URL 参数恢复与跨页返回在线查词
 */
(function (global) {
  'use strict';

  const navState = {
    currentView: 'vocab-all',
    addReturnView: 'vocab-all'
  };

  function $(id) {
    return document.getElementById(id);
  }

  function showView(viewName) {
    navState.currentView = viewName;
    if (global.VocabBookStore) global.VocabBookStore.stopAudio();
    const vp = $('viewport-container');
    if (vp) {
      vp.scrollTop = 0;
      vp.scrollLeft = 0;
    }
    document.querySelectorAll('.vocab-view').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });
  }

  function refreshShelfViews() {
    if (global.VocabShelfRenderer) {
      global.VocabShelfRenderer.renderAllGrid();
    }
    if (global.VocabBookWordsView) {
      global.VocabBookWordsView.refreshHeaderIfCustom();
    }
  }

  function openAll() {
    if (global.VocabShelfRenderer) global.VocabShelfRenderer.setEditing(false);
    showView('vocab-all');
  }

  function openAdd(returnView) {
    navState.addReturnView = returnView || 'vocab-all';
    showView('vocab-add');
    if (global.VocabRecommendView) global.VocabRecommendView.onEnter();
  }

  function openBook(bookOrId, returnView) {
    if (!global.VocabBookStore || !global.VocabBookWordsView) return;
    let book = typeof bookOrId === 'string' ? global.VocabBookStore.getBookById(bookOrId) : bookOrId;
    if (!book && typeof bookOrId === 'string') {
      book = global.VocabBookStore.loadPreviewBook(bookOrId);
    }
    if (!book) {
      openAll();
      return;
    }
    showView('vocab-book');
    global.VocabBookWordsView.open(book, returnView || 'vocab-all');
  }

  function restoreFromUrlParams() {
    try {
      const params = new URLSearchParams(global.location.search || '');
      const view = params.get('view') || '';
      const bookId = params.get('bookId') || '';
      const bookReturn = params.get('bookReturn') || 'vocab-all';

      if (view === 'vocab-book' && bookId) {
        openBook(bookId, bookReturn);
        return true;
      }
      if (view === 'vocab-all') {
        openAll();
        return true;
      }
      if (view === 'vocab-add') {
        openAdd(params.get('from') || 'vocab-all');
        return true;
      }
    } catch (e) {}
    return false;
  }

  const SORT_LABELS = {
    custom: '自定义排序',
    alpha: '字母排序',
    'time-asc': '时间正序',
    'time-desc': '时间倒序'
  };

  let initialized = false;

  function init() {
    if (initialized) return;
    initialized = true;
    if (global.TabletCore) global.TabletCore.updateScale();
    if (global.VocabSortModal) global.VocabSortModal.init();
    if (global.VocabNameModal) global.VocabNameModal.init();
    if (global.VocabDeleteModal) global.VocabDeleteModal.init();
    if (global.VocabCollectModal) global.VocabCollectModal.init();
    if (global.VocabRecommendView) global.VocabRecommendView.init();
    if (global.VocabBookWordsView) global.VocabBookWordsView.init();

    // 1. 全部单词本顶栏返回（回到在线查词）与排序/编辑
    const btnAllBack = $('btn-vocab-all-back');
    if (btnAllBack) {
      btnAllBack.addEventListener('click', () => {
        if (global.VocabBookStore) global.VocabBookStore.stopAudio();
        if (global.VocabShelfRenderer) global.VocabShelfRenderer.setEditing(false);
        global.navigateToPage('../查词/index.html');
      });
    }

    const btnAllSort = $('btn-vocab-all-sort');
    if (btnAllSort) {
      btnAllSort.addEventListener('click', () => {
        if (!global.VocabBookStore || !global.VocabSortModal) return;
        const curMode = global.VocabBookStore.getSortMode();
        global.VocabSortModal.open(curMode, (nextMode) => {
          global.VocabBookStore.setSortMode(nextMode);
          refreshShelfViews();
          if (typeof global.showToast === 'function') {
            global.showToast(`已按「${SORT_LABELS[nextMode] || '自定义排序'}」排列`, 1400);
          }
        });
      });
    }

    const btnAllEdit = $('btn-vocab-all-edit');
    if (btnAllEdit) {
      btnAllEdit.addEventListener('click', () => {
        if (global.VocabShelfRenderer) global.VocabShelfRenderer.toggleEditing();
      });
    }

    // 2. 添加单词本返回
    const btnAddBack = $('btn-vocab-add-back');
    if (btnAddBack) {
      btnAddBack.addEventListener('click', () => {
        openAll();
      });
    }

    // 3. 词书详情页返回
    const btnBookBack = $('btn-vocab-book-back');
    if (btnBookBack) {
      btnBookBack.addEventListener('click', () => {
        const ret = global.VocabBookWordsView ? global.VocabBookWordsView.getReturnView() : 'vocab-all';
        if (ret === 'vocab-add') {
          openAdd('vocab-all');
        } else {
          openAll();
        }
      });
    }

    // 根据 URL 参数或默认直接进入全部单词本页
    if (!restoreFromUrlParams()) {
      openAll();
    }
  }

  global.VocabBookApp = {
    showView,
    openAll,
    openAdd,
    openBook,
    refreshShelfViews
  };

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  window.addEventListener('pageshow', (e) => {
    if (e && e.persisted) {
      refreshShelfViews();
    }
  });
})(window);
