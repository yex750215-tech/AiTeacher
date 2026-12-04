/**
 * 威学100 拍照翻译模块 — 历史记录日期筛选与还原交互 (前端/拍照翻译/脚本/历史记录交互.js)
 * 对齐中英文写作批改记录页的日期分组、卡片布局与点选还原体验
 */
(function (global) {
  'use strict';

  let ctx = null;
  let activeDateFilter = 'all';

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(s) {
    return global.TabletCore ? global.TabletCore.escapeHtml(s) : String(s || '');
  }

  function toast(msg, ms) {
    if (typeof global.showToast === 'function') global.showToast(msg, ms || 1600);
  }

  function resolveThumb(item) {
    if (!item) return '';
    if (item.thumbDataUrl) return item.thumbDataUrl;
    const sid = Array.isArray(item.sampleIds) && item.sampleIds[0];
    if (sid && global.PhotoTranslateSamples) {
      return global.PhotoTranslateSamples.getSample(sid).dataUrl;
    }
    if (Array.isArray(item.pages) && item.pages[0] && item.pages[0].dataUrl) {
      return item.pages[0].dataUrl;
    }
    return global.PhotoTranslateSamples
      ? global.PhotoTranslateSamples.getSample('sample_slow_living').dataUrl
      : '';
  }

  function modeTagInfo(mode) {
    if (mode === 'vision') return { cls: 'vision', text: 'AI识图' };
    if (mode === 'word') return { cls: 'word', text: '拍照取词' };
    return { cls: '', text: '拍照翻译' };
  }

  function restoreHistoryRecord(item) {
    if (!item || !ctx) return;
    let restoredPages = [];
    if (Array.isArray(item.sampleIds) && item.sampleIds.length) {
      restoredPages = item.sampleIds.map((sid) => global.PTCameraUi.createSamplePageRecord(sid));
    } else if (Array.isArray(item.pages) && item.pages.length) {
      restoredPages = item.pages
        .map((p) => (
          p && p.isSample && p.sampleId
            ? global.PTCameraUi.createSamplePageRecord(p.sampleId)
            : {
                id: (p && p.id) || `pt_pg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                dataUrl: (p && p.dataUrl) || '',
                title: (p && p.title) || item.title || '历史照片',
                isSample: false,
                analyzed: Boolean(p && p.analyzed && p.analysis),
                analyzing: false,
                error: '',
                analysis: (p && p.analysis) || null,
                visionCache: (p && p.visionCache) || {}
              }
        ))
        .filter((p) => p.dataUrl);
    } else if (item.thumbDataUrl) {
      restoredPages = [{
        id: `pt_pg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        dataUrl: item.thumbDataUrl,
        title: item.title || '历史照片',
        isSample: false,
        analyzed: false,
        analyzing: false,
        error: '',
        analysis: null,
        visionCache: {}
      }];
    }

    if (!restoredPages.length) {
      toast('该历史记录的原图数据已清理', 1800);
      return;
    }

    ctx.state.pages = restoredPages;
    ctx.state.activePageIdx = 0;
    ctx.state.sessionId = item.id || '';
    ctx.state.sourceLang = item.sourceLang || 'en';
    ctx.state.targetLang = item.targetLang || 'zh';
    ctx.state.resultReturnView = 'history';
    ctx.state.subReturnView = '';
    global.PTCameraUi.syncLangLabels();

    const targetMode = item.mode === 'vision' ? 'vision' : (item.mode === 'word' ? 'word' : 'translate');
    ctx.openResultForCurrentPages(targetMode, 0, { saveHistory: false });
  }

  function renderGroups() {
    if (!global.PhotoTranslateHistoryStore) return;
    const allItems = global.PhotoTranslateHistoryStore.loadHistory();

    const filterTabs = [
      { key: 'all', label: '全部' },
      { key: 'today', label: '今天' },
      { key: 'yesterday', label: '昨天' },
      { key: 'week', label: '近7天' },
      { key: 'earlier', label: '更早' }
    ];

    const counts = { all: allItems.length, today: 0, yesterday: 0, week: 0, earlier: 0 };
    allItems.forEach((it) => {
      const k = it.dateKey || 'today';
      if (counts[k] !== undefined) counts[k] += 1;
    });

    const filterBar = $('pt-history-date-filters');
    if (filterBar) {
      filterBar.innerHTML = filterTabs
        .map((tab) => `
          <button type="button" class="pt-history-filter-chip ${activeDateFilter === tab.key ? 'active' : ''}" data-pt-date-filter="${tab.key}">
            <span>${tab.label}</span>
            <span class="pt-history-filter-count">${counts[tab.key] || 0}</span>
          </button>`)
        .join('');

      filterBar.querySelectorAll('[data-pt-date-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeDateFilter = btn.dataset.ptDateFilter || 'all';
          renderGroups();
        });
      });
    }

    const filtered = activeDateFilter === 'all'
      ? allItems
      : allItems.filter((it) => (it.dateKey || 'today') === activeDateFilter);

    const container = $('pt-history-groups');
    if (!container) return;

    if (!filtered.length) {
      container.innerHTML = '<div class="pt-history-empty-card">该日期分类下暂无拍照翻译或识图记录</div>';
      return;
    }

    const groupOrder = ['今天', '昨天', '近7天', '更早'];
    const groupMap = new Map();
    groupOrder.forEach((g) => groupMap.set(g, []));
    filtered.forEach((it, idx) => {
      const g = it.dateGroup || '今天';
      if (!groupMap.has(g)) groupMap.set(g, []);
      groupMap.get(g).push({ item: it, idx });
    });

    let html = '';
    groupMap.forEach((entries, groupTitle) => {
      if (!entries.length) return;
      const firstDate = entries[0].item.date || '';
      const subDate = (groupTitle === '今天' || groupTitle === '昨天') && firstDate
        ? `<span class="pt-history-date-sub">${escapeHtml(firstDate)}</span>`
        : '';

      html += `
        <div class="pt-history-date-section">
          <div class="pt-history-date-header">
            <span class="pt-history-date-title">${escapeHtml(groupTitle)}</span>
            ${subDate}
          </div>
          <div class="pt-history-grid">
            ${entries.map(({ item: it, idx }) => {
              const thumb = resolveThumb(it);
              const tag = modeTagInfo(it.mode);
              return `
                <div class="pt-history-card" data-pt-hidx="${idx}">
                  <button type="button" class="pt-history-del-btn" data-pt-hdel="${escapeHtml(it.id)}" title="删除记录">✕</button>
                  <img class="pt-history-card-thumb" src="${thumb}" alt="${escapeHtml(it.title || '拍照记录')}" />
                  <div class="pt-history-card-info">
                    <span class="pt-history-mode-tag ${tag.cls}">${tag.text}</span>
                    <div class="pt-history-card-title">${escapeHtml(it.title || '拍照记录')}</div>
                    <div class="pt-history-card-meta">${escapeHtml(it.detailMeta || `共 ${it.pageCount || 1} 页`)}</div>
                    <div class="pt-history-card-date-row">
                      <span class="pt-history-card-date-pill">${escapeHtml(it.date || '')}</span>
                      <span>${escapeHtml(it.time || '')}</span>
                    </div>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>`;
    });

    container.innerHTML = html;

    container.querySelectorAll('.pt-history-card').forEach((card) => {
      card.addEventListener('click', () => {
        const item = filtered[Number(card.dataset.ptHidx)];
        restoreHistoryRecord(item);
      });
    });

    container.querySelectorAll('[data-pt-hdel]').forEach((delBtn) => {
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = delBtn.dataset.ptHdel;
        if (!id) return;
        global.PhotoTranslateHistoryStore.deleteHistoryItem(id);
        renderGroups();
        toast('已删除该条历史记录', 1200);
      });
    });
  }

  function open() {
    if (!ctx) return;
    activeDateFilter = 'all';
    renderGroups();
    ctx.showView('history');
  }

  function init(appCtx) {
    ctx = appCtx;
    $('btn-history-back').addEventListener('click', () => {
      ctx.showView('camera');
    });
  }

  global.PTHistoryUi = {
    init,
    open,
    renderGroups
  };
})(window);
