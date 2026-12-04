/**
 * 威学100 单词本模块 — 书架卡片渲染、编辑态交互与拖拽自定义排序 (前端/单词本/脚本/书架卡片渲染.js)
 */
(function (global) {
  'use strict';

  const CLOSE_X_SVG = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round">
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>`;

  const PLUS_CIRCLE_SVG = `
    <svg width="50" height="50" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
      <circle cx="24" cy="24" r="19"></circle>
      <line x1="24" y1="15" x2="24" y2="33"></line>
      <line x1="15" y1="24" x2="33" y2="24"></line>
    </svg>`;

  let isEditing = false;
  let dragBookId = '';

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return global.TabletCore ? global.TabletCore.escapeHtml(str) : String(str || '');
  }

  function toast(msg, ms) {
    if (typeof global.showToast === 'function') global.showToast(msg, ms || 1500);
  }

  function buildBookCardHtml(book, opts = {}) {
    const isCustom = book.kind === 'custom';
    const isRenamedOfficial = !isCustom && book.originalName && book.name !== book.originalName;
    const countText = `${Number(book.wordsCount || 0)} 词`;
    const draggableAttr = opts.draggable ? 'draggable="true"' : '';

    const coverContent = isCustom
      ? `
        <div class="vocab-custom-decor">
          <span class="vocab-custom-ring-tl"></span>
          <span class="vocab-custom-ring-br"></span>
          <span class="vocab-custom-dot"></span>
        </div>
        <div class="vocab-custom-title">${escapeHtml(book.name)}</div>
      `
      : `
        <img class="vocab-book-cover-img" src="${escapeHtml(book.coverUrl)}" alt="${escapeHtml(book.name)}" loading="lazy" draggable="false" />
        <div class="vocab-book-cover-scrim"></div>
        ${isRenamedOfficial ? `<div class="vocab-renamed-pill">${escapeHtml(book.name)}</div>` : ''}
      `;

    const deleteBtnHtml =
      opts.showEditControls && !book.isDefault
        ? `<button type="button" class="vocab-book-delete-btn" data-book-delete="${escapeHtml(book.id)}" title="删除单词本" draggable="false">${CLOSE_X_SVG}</button>`
        : '';

    const editBarHtml = opts.showEditControls
      ? `
        <div class="vocab-book-edit-bar">
          <button type="button" class="vocab-edit-action-btn" data-book-rename="${escapeHtml(book.id)}" draggable="false">重命名</button>
          <span class="vocab-edit-bar-sep"></span>
          <button type="button" class="vocab-edit-action-btn" data-book-default="${escapeHtml(book.id)}" draggable="false">设为默认</button>
        </div>`
      : '';

    return `
      <div class="vocab-book-card-wrap" data-book-wrap="${escapeHtml(book.id)}">
        ${deleteBtnHtml}
        <div class="vocab-book-card ${isCustom ? 'is-custom' : ''}" data-open-book="${escapeHtml(book.id)}" ${draggableAttr}>
          ${book.isDefault ? '<div class="vocab-default-ribbon">默认</div>' : ''}
          ${coverContent}
          <div class="vocab-book-count">${escapeHtml(countText)}</div>
          ${editBarHtml}
        </div>
      </div>`;
  }

  function syncEditUiState() {
    const view = $('view-vocab-all');
    const editBtn = $('btn-vocab-all-edit');
    if (view) view.classList.toggle('is-editing', isEditing);
    if (editBtn) editBtn.textContent = isEditing ? '完成' : '编辑';
  }

  function setEditing(flag) {
    isEditing = Boolean(flag);
    renderAllGrid();
  }

  function toggleEditing() {
    setEditing(!isEditing);
  }

  function bindDragReorderEvents(grid) {
    const wraps = Array.from(grid.querySelectorAll('.vocab-book-card-wrap'));
    wraps.forEach((wrap) => {
      const card = wrap.querySelector('.vocab-book-card');
      if (!card) return;

      // 点击底部编辑按钮时临时关闭卡片拖拽，防止鼠标微移吞掉 click 事件
      wrap.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('pointerdown', () => {
          card.draggable = false;
        });
        btn.addEventListener('mousedown', () => {
          card.draggable = false;
        });
      });
      const restoreDraggable = () => {
        if (isEditing) card.draggable = true;
      };
      wrap.addEventListener('pointerup', restoreDraggable);
      wrap.addEventListener('mouseup', restoreDraggable);

      card.addEventListener('dragstart', (e) => {
        if (!isEditing || (e.target && e.target.closest && e.target.closest('button'))) {
          e.preventDefault();
          return;
        }
        dragBookId = wrap.dataset.bookWrap || '';
        wrap.classList.add('dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', dragBookId);
        }
      });

      wrap.addEventListener('dragover', (e) => {
        if (!isEditing || !dragBookId) return;
        e.preventDefault();
        if (wrap.dataset.bookWrap !== dragBookId) wrap.classList.add('drag-over');
      });

      wrap.addEventListener('dragleave', () => {
        wrap.classList.remove('drag-over');
      });

      wrap.addEventListener('drop', (e) => {
        e.preventDefault();
        wrap.classList.remove('drag-over');
        if (!isEditing || !dragBookId) return;
        const targetId = wrap.dataset.bookWrap || '';
        if (!targetId || targetId === dragBookId) return;

        const books = global.VocabBookStore.getBooksSorted();
        const ids = books.map((b) => b.id);
        const fromIdx = ids.indexOf(dragBookId);
        const toIdx = ids.indexOf(targetId);
        if (fromIdx < 0 || toIdx < 0) return;

        ids.splice(fromIdx, 1);
        ids.splice(toIdx, 0, dragBookId);
        global.VocabBookStore.reorderBooks(ids);
        dragBookId = '';
        renderAllGrid();
        toast('已更新自定义排序', 1200);
      });

      card.addEventListener('dragend', () => {
        dragBookId = '';
        grid.querySelectorAll('.vocab-book-card-wrap').forEach((w) => {
          w.classList.remove('dragging', 'drag-over');
        });
      });
    });
  }

  function renderAllGrid() {
    const grid = $('vocab-all-grid');
    if (!grid || !global.VocabBookStore) return;
    syncEditUiState();

    const books = global.VocabBookStore.getBooksSorted();
    const newCardHtml = `
      <button type="button" class="vocab-new-grid-card" id="btn-vocab-all-new-card">
        ${PLUS_CIRCLE_SVG}
        <span>新建单词本</span>
      </button>`;

    const cardsHtml = books
      .map((b) => buildBookCardHtml(b, { showEditControls: true, draggable: isEditing }))
      .join('');

    grid.innerHTML = newCardHtml + cardsHtml;

    const newBtn = $('btn-vocab-all-new-card');
    if (newBtn) {
      newBtn.addEventListener('click', () => {
        if (global.VocabBookApp) global.VocabBookApp.openAdd('vocab-all');
      });
    }

    grid.querySelectorAll('[data-open-book]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (isEditing || e.target.closest('button')) return;
        if (global.VocabBookApp) global.VocabBookApp.openBook(card.dataset.openBook, 'vocab-all');
      });
    });

    grid.querySelectorAll('[data-book-delete]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const bookId = btn.dataset.bookDelete;
        const book = global.VocabBookStore.getBookById(bookId);
        if (!book || !global.VocabDeleteModal) return;

        global.VocabDeleteModal.open(book.name, () => {
          const res = global.VocabBookStore.deleteBook(bookId);
          if (!res.ok) {
            toast(res.error || '删除失败', 1500);
            return;
          }
          toast(`已删除「${book.name}」`, 1400);
          renderAllGrid();
          if (global.VocabRecommendView) global.VocabRecommendView.syncAddButtons();
        });
      });
    });

    grid.querySelectorAll('[data-book-rename]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const bookId = btn.dataset.bookRename;
        const book = global.VocabBookStore.getBookById(bookId);
        if (!book || !global.VocabNameModal) return;

        global.VocabNameModal.open({
          title: '重命名单词本',
          initialValue: book.name,
          placeholder: '请输入新的单词本名称',
          confirmText: '保存',
          onSubmit: (newName) => {
            const res = global.VocabBookStore.renameBook(bookId, newName);
            if (!res.ok) {
              toast(res.error || '重命名失败', 1500);
              return;
            }
            toast(`已重命名为「${res.book.name}」`, 1400);
            renderAllGrid();
          }
        });
      });
    });

    grid.querySelectorAll('[data-book-default]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const bookId = btn.dataset.bookDefault;
        const book = global.VocabBookStore.getBookById(bookId);
        if (!book) return;
        if (book.isDefault) {
          toast(`「${book.name}」已是默认单词本`, 1300);
          return;
        }
        const res = global.VocabBookStore.setDefaultBook(bookId);
        if (res.ok) {
          toast(`已将「${book.name}」设为默认单词本`, 1400);
          renderAllGrid();
        }
      });
    });

    if (isEditing) {
      bindDragReorderEvents(grid);
    }
  }

  global.VocabShelfRenderer = {
    renderAllGrid,
    setEditing,
    toggleEditing
  };
})(window);
