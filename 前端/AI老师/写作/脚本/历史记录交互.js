/**
 * 作文批改记录历史页控制器：日期筛选、分组列表渲染与回看跳转
 */
(function (global) {
  'use strict';

  const C = global._EssayCtx;
  const { state, $, escHtml, showView } = C;

  function renderHistoryGroups() {
    const allItems = global.EssayEngine.loadHistory();
    const filterTabs = [
      { key: 'all', label: '全部' },
      { key: 'today', label: '今天' },
      { key: 'yesterday', label: '昨天' },
      { key: 'week', label: '近7天' },
      { key: 'earlier', label: '更早' }
    ];

    const counts = { all: allItems.length, today: 0, yesterday: 0, week: 0, earlier: 0 };
    allItems.forEach(it => {
      const k = it.dateKey || 'today';
      if (counts[k] !== undefined) counts[k] += 1;
    });

    const filterBar = $('history-date-filters');
    if (filterBar) {
      filterBar.innerHTML = filterTabs.map(tab => `
        <button type="button" class="history-filter-chip ${state.historyDateFilter === tab.key ? 'active' : ''}" data-date-filter="${tab.key}">
          <span>${tab.label}</span>
          <span class="history-filter-count">${counts[tab.key] || 0}</span>
        </button>
      `).join('');
      filterBar.querySelectorAll('.history-filter-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          state.historyDateFilter = btn.dataset.dateFilter || 'all';
          renderHistoryGroups();
        });
      });
    }

    const filtered = state.historyDateFilter === 'all'
      ? allItems
      : allItems.filter(it => (it.dateKey || 'today') === state.historyDateFilter);

    const container = $('essay-history-groups');
    if (!container) return;

    if (!filtered.length) {
      container.innerHTML = `<div class="history-empty-card">该日期分类下暂无作文批改记录</div>`;
      return;
    }

    const zhThumb = global.EssayEngine.generateSampleChineseEssay().pageDataUrl;
    const enThumb = global.EssayEngine.generateSampleEnglishEssay().pageDataUrl;

    const groupOrder = ['今天', '昨天', '近7天', '更早'];
    const groupMap = new Map();
    groupOrder.forEach(g => groupMap.set(g, []));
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
        ? `<span class="history-date-sub">${escHtml(firstDate)}</span>`
        : '';
      html += `
        <div class="history-date-section">
          <div class="history-date-header">
            <span class="history-date-title">${escHtml(groupTitle)}</span>
            ${subDate}
            <span class="history-date-count">${entries.length} 篇</span>
          </div>
          <div class="history-grid">
            ${entries.map(({ item: it, idx }) => {
              const thumb = (it.essayData && it.essayData.pageDataUrl) || (it.subject === 'english' ? enThumb : zhThumb);
              const unit = it.subject === 'english' ? '词' : '字';
              return `
                <div class="history-card" data-hidx="${idx}">
                  <img class="history-card-thumb" src="${thumb}" alt="${escHtml(it.title)}" />
                  <div class="history-card-info">
                    <span class="history-subj-tag ${it.subject === 'english' ? 'en' : ''}">${it.subject === 'english' ? '英语作文' : '语文作文'}</span>
                    <div class="history-card-title">${escHtml(it.title)}</div>
                    <div class="history-card-meta">${escHtml(it.gradeLabel || '')} · ${it.wordCount || 0}${unit} · 综合评级 ${escHtml(it.scoreGrade || 'B')}</div>
                    <div class="history-card-date-row">
                      <span class="history-card-date-pill">${escHtml(it.date || '')}</span>
                      <span>${escHtml(it.time || '')}</span>
                    </div>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>`;
    });

    container.innerHTML = html;
    container.querySelectorAll('.history-card').forEach(card => {
      card.addEventListener('click', () => {
        const item = filtered[Number(card.dataset.hidx)];
        if (!item) return;
        const targetEssay = item.essayData || (item.subject === 'english'
          ? global.EssayEngine.generateSampleEnglishEssay(item.gradeLabel)
          : global.EssayEngine.generateSampleChineseEssay(item.gradeLabel));
        global.EssayResultUi.openEssayResult(targetEssay, { saveHistory: false });
      });
    });
  }

  function openHistoryView() {
    state.historyDateFilter = 'all';
    renderHistoryGroups();
    showView('history');
  }

  function init() {
    $('btn-history-back').addEventListener('click', () => showView('camera'));
  }

  global.EssayHistoryUi = {
    openHistoryView,
    init
  };
})(window);
