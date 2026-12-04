/**
 * 威学100 单词本模块 — 添加单词本与推荐词库交互逻辑 (前端/单词本/脚本/推荐词库交互.js)
 */
(function (global) {
  'use strict';

  const recState = {
    tagsLoaded: false,
    totalBooksCount: 0,
    tags: [],
    activeTagId: 0,
    keyword: '',
    searchTimer: null,
    page: 1,
    lastPage: 1,
    loading: false,
    items: [],
    reqSeq: 0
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

  function renderTabs() {
    const tabsEl = $('vocab-rec-tabs');
    if (!tabsEl) return;

    const allTab = { id: 0, name: '全部', bookCount: recState.totalBooksCount };
    const list = [allTab].concat(recState.tags);

    tabsEl.innerHTML = list
      .map((t) => {
        const countStr = t.bookCount > 0 ? `(${t.bookCount})` : '';
        const activeCls = Number(t.id) === Number(recState.activeTagId) ? 'active' : '';
        return `<button type="button" class="vocab-rec-tab ${activeCls}" data-rec-tag="${t.id}">${escapeHtml(t.name)}${countStr}</button>`;
      })
      .join('');

    tabsEl.querySelectorAll('[data-rec-tag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextId = Number(btn.dataset.recTag || 0);
        if (nextId === recState.activeTagId && recState.items.length) return;
        recState.activeTagId = nextId;
        renderTabs();
        loadBooks({ reset: true });
      });
    });
  }

  function syncAddButtons() {
    const listEl = $('vocab-rec-list');
    if (!listEl || !global.VocabBookStore) return;
    listEl.querySelectorAll('[data-rec-add-id]').forEach((btn) => {
      const id = Number(btn.dataset.recAddId || 0);
      const added = global.VocabBookStore.isOfficialBookAdded(id);
      btn.classList.toggle('added', added);
      btn.textContent = added ? '已添加' : '添加';
    });
  }

  function renderList() {
    const listEl = $('vocab-rec-list');
    const moreWrap = $('vocab-rec-load-more-wrap');
    const moreBtn = $('btn-vocab-rec-load-more');
    if (!listEl || !global.VocabBookStore) return;

    if (!recState.items.length) {
      if (recState.loading) {
        listEl.innerHTML = `
          <div class="vocab-loading-box">
            <div class="vocab-spinner"></div>
            <span>正在加载推荐词库...</span>
          </div>`;
      } else {
        listEl.innerHTML = `
          <div class="vocab-empty-box">
            <div class="vocab-empty-text">当前分类暂无推荐词书</div>
          </div>`;
      }
      if (moreWrap) moreWrap.style.display = 'none';
      return;
    }

    listEl.innerHTML = recState.items
      .map((book) => {
        const added = global.VocabBookStore.isOfficialBookAdded(book.id);
        return `
        <div class="vocab-rec-item" data-rec-row="${book.id}">
          <div class="vocab-rec-cover" data-rec-preview="${book.id}">
            <img src="${escapeHtml(book.coverUrl)}" alt="${escapeHtml(book.name)}" loading="lazy" draggable="false" />
          </div>
          <div class="vocab-rec-info">
            <div>
              <div class="vocab-rec-title" data-rec-preview="${book.id}">${escapeHtml(book.name)}</div>
              <div class="vocab-rec-desc">${escapeHtml(book.description || '')}</div>
            </div>
            <div class="vocab-rec-bottom">
              <span class="vocab-rec-count">${Number(book.wordsCount || 0)}词</span>
              <button type="button" class="vocab-rec-add-btn ${added ? 'added' : ''}" data-rec-add-id="${book.id}">
                ${added ? '已添加' : '添加'}
              </button>
            </div>
          </div>
        </div>`;
      })
      .join('');

    listEl.querySelectorAll('[data-rec-add-id]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const apiId = Number(btn.dataset.recAddId || 0);
        if (!apiId) return;
        const found = recState.items.find((b) => Number(b.id) === apiId);
        if (!found) return;

        if (global.VocabBookStore.isOfficialBookAdded(apiId)) {
          const officialId = `official_${apiId}`;
          const existing = global.VocabBookStore.getBookById(officialId);
          if (existing && existing.isDefault) {
            toast('默认单词本不可移除，请先将其他单词本设为默认', 1800);
            return;
          }
          const delRes = global.VocabBookStore.deleteBook(officialId);
          if (delRes.ok) {
            btn.classList.remove('added');
            btn.textContent = '添加';
            if (global.VocabBookApp) global.VocabBookApp.refreshShelfViews();
            toast(`已移除「${found.name}」`, 1500);
          } else {
            toast((delRes && delRes.error) || '移除失败', 1500);
          }
          return;
        }

        const res = global.VocabBookStore.addOfficialBook(found);
        if (res.ok) {
          btn.classList.add('added');
          btn.textContent = '已添加';
          if (global.VocabBookApp) global.VocabBookApp.refreshShelfViews();
          toast(`已添加「${found.name}」到单词本`, 1500);
        } else {
          toast((res && res.error) || '添加失败', 1500);
        }
      });
    });

    listEl.querySelectorAll('[data-rec-preview]').forEach((el) => {
      el.addEventListener('click', () => {
        const apiId = Number(el.dataset.recPreview || 0);
        const found = recState.items.find((b) => Number(b.id) === apiId);
        if (!found || !global.VocabBookApp) return;

        global.VocabBookApp.openBook(
          {
            id: `official_${found.id}`,
            kind: 'official',
            apiBookId: found.id,
            name: found.name,
            originalName: found.name,
            coverUrl: found.coverUrl,
            description: found.description,
            wordsCount: found.wordsCount,
            isDefault: false
          },
          'vocab-add'
        );
      });
    });

    const hasMore = recState.page < recState.lastPage;
    if (moreWrap) moreWrap.style.display = hasMore ? 'flex' : 'none';
    if (moreBtn) {
      moreBtn.disabled = recState.loading;
      moreBtn.textContent = recState.loading ? '正在加载...' : '加载更多词书';
    }
  }

  async function loadBooks({ reset = false } = {}) {
    if (!global.VocabBookStore) return;
    if (!reset && (recState.loading || recState.page >= recState.lastPage)) return;

    const seq = ++recState.reqSeq;
    const nextPage = reset ? 1 : recState.page + 1;
    if (reset) {
      recState.items = [];
      recState.page = 1;
      recState.lastPage = 1;
      const scroller = $('vocab-rec-list-scroll');
      if (scroller) scroller.scrollTop = 0;
    }

    recState.loading = true;
    renderList();

    const res = await global.VocabBookStore.fetchBooks({
      page: nextPage,
      pageSize: 21,
      tagId: recState.activeTagId,
      keyword: recState.keyword
    });

    if (seq !== recState.reqSeq) return;
    recState.loading = false;

    if (res && res.ok && Array.isArray(res.items)) {
      recState.page = res.currentPage || nextPage;
      recState.lastPage = res.lastPage || 1;
      if (recState.activeTagId === 0 && !recState.keyword && res.total && !recState.totalBooksCount) {
        recState.totalBooksCount = res.total;
        renderTabs();
      }
      const badge = $('vocab-rec-total-badge');
      if (badge) {
        badge.textContent = recState.keyword
          ? `找到 ${res.total || res.items.length} 本`
          : `共 ${res.total || recState.totalBooksCount || res.items.length} 本词书`;
      }
      recState.items = reset ? res.items.slice() : recState.items.concat(res.items);
      renderList();
    } else {
      const listEl = $('vocab-rec-list');
      if (reset && listEl) {
        listEl.innerHTML = `
          <div class="vocab-empty-box">
            <div class="vocab-empty-text">${escapeHtml((res && res.error) || '加载推荐词库失败，请稍后重试')}</div>
            <button type="button" class="vocab-empty-cta" id="btn-vocab-rec-retry">重新加载</button>
          </div>`;
        const retry = $('btn-vocab-rec-retry');
        if (retry) retry.addEventListener('click', () => loadBooks({ reset: true }));
      } else {
        renderList();
        toast((res && res.error) || '加载更多失败', 1600);
      }
    }
  }

  async function ensureTagsLoaded() {
    if (recState.tagsLoaded || !global.VocabBookStore) {
      renderTabs();
      return;
    }
    renderTabs();
    const res = await global.VocabBookStore.fetchTags();
    if (res && res.ok) {
      recState.tagsLoaded = true;
      recState.totalBooksCount = Number(res.totalBooks || 0);
      recState.tags = Array.isArray(res.tags) ? res.tags : [];
      renderTabs();
    }
  }

  function onEnter() {
    ensureTagsLoaded();
    if (!recState.items.length) {
      loadBooks({ reset: true });
    } else {
      syncAddButtons();
    }
  }

  function init() {
    const createBtn = $('btn-vocab-create-new');
    if (createBtn) {
      createBtn.addEventListener('click', () => {
        if (!global.VocabNameModal || !global.VocabBookStore) return;
        global.VocabNameModal.open({
          title: '新建单词本',
          placeholder: '输入单词本名称，如 7月核心词',
          confirmText: '创建',
          onSubmit: (name) => {
            const res = global.VocabBookStore.createCustomBook(name);
            if (!res.ok) {
              toast(res.error || '创建失败', 1500);
              return;
            }
            if (global.VocabBookApp) global.VocabBookApp.refreshShelfViews();
            toast(`已新建单词本「${res.book.name}」`, 1500);
          }
        });
      });
    }

    const searchInp = $('vocab-rec-search-input');
    if (searchInp) {
      searchInp.addEventListener('input', () => {
        clearTimeout(recState.searchTimer);
        recState.keyword = searchInp.value.trim();
        recState.searchTimer = setTimeout(() => {
          loadBooks({ reset: true });
        }, 240);
      });
    }

    const moreBtn = $('btn-vocab-rec-load-more');
    if (moreBtn) {
      moreBtn.addEventListener('click', () => loadBooks({ reset: false }));
    }

    const scroller = $('vocab-rec-list-scroll');
    if (scroller) {
      scroller.addEventListener('scroll', () => {
        if (recState.loading || recState.page >= recState.lastPage) return;
        const remain = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
        if (remain < 240) loadBooks({ reset: false });
      });
    }
  }

  global.VocabRecommendView = {
    init,
    onEnter,
    syncAddButtons
  };
})(window);
