/**
 * 每日随口练历史报告列表与事件绑定 (前端/AI老师/口语/脚本/日常/日常历史列表交互.js)
 */
(function (global) {
  'use strict';
  const H = global._SpkCtx;
  const { E, state, $, esc, SPEAKER_ICON_SVG, buildAriaSvg, speakText, showView } = H;

  const _NS = (H._dailyHist = H._dailyHist || {});

  const getReportMetrics = (...a) => _NS.getReportMetrics(...a);
  const renderReportDetailTabBody = (...a) => _NS.renderReportDetailTabBody(...a);
  const stopDailyReplaySync = (...a) => _NS.stopDailyReplaySync(...a);
  const openReportDetailView = (...a) => _NS.openReportDetailView(...a);

  function buildScoreRingSvg(score, isInterp) {
    const r = 29;
    const c = 2 * Math.PI * r;
    const numScore = Number.isFinite(Number(score)) ? Number(score) : 0;
    const pct = isInterp ? 1 : (numScore <= 0 ? 0 : Math.max(0.06, Math.min(1, numScore / 100)));
    const dashOffset = (c * (1 - pct)).toFixed(1);
    const stroke = isInterp ? '#0284c7' : '#2563eb';
    const track = '#e6eefc';
    const bgFill = 'rgba(239, 246, 255, 0.56)';
    return `
      <svg width="72" height="72" viewBox="0 0 72 72" style="position:absolute;inset:0;" aria-hidden="true">
        <circle cx="36" cy="36" r="${r}" fill="${bgFill}" stroke="${track}" stroke-width="5.8" />
        <circle cx="36" cy="36" r="${r}" fill="none" stroke="${stroke}" stroke-width="5.8"
          stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${dashOffset}"
          transform="rotate(-90 36 36)" />
      </svg>`;
  }

  function renderHistoryList() {
    const all = E.loadDailyHistory().filter(item => item && item.type !== 'teach' && item.type !== 'interpret');

    if (state.historyFilter !== 'all' && state.historyFilter !== 'scene' && state.historyFilter !== 'free') {
      state.historyFilter = 'all';
    }
    if (state.historySort === 'issues') {
      state.historySort = 'newest';
    }
    document.querySelectorAll('[data-dh-filter]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.dhFilter === state.historyFilter);
    });
    document.querySelectorAll('[data-dh-sort]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.dhSort === state.historySort);
    });

    const enriched = all.map((item, idx) => ({ item, idx, m: getReportMetrics(item) }));
    const filtered = state.historyFilter === 'all'
      ? enriched
      : enriched.filter(x => x.m.modeKey === state.historyFilter);

    if (state.historySort === 'score') {
      filtered.sort((a, b) => b.m.score - a.m.score || a.idx - b.idx);
    }

    if ($('dh-list-count')) {
      $('dh-list-count').textContent = state.historyFilter === 'all'
        ? `共 ${filtered.length} 份报告`
        : `筛选结果 · ${filtered.length} / ${all.length} 份`;
    }

    const body = $('history-list-body');
    if (!body) return;
    if (!filtered.length) {
      state.selectedHistoryId = null;
      const isFilteredEmpty = all.length > 0 && state.historyFilter !== 'all';
      body.innerHTML = `
        <div class="dr-empty-list">
          <div>${buildAriaSvg(80, 'idle')}</div>
          <div style="font-size:21px;font-weight:700;color:#0f172a;">${isFilteredEmpty ? '当前分类下暂无报告记录' : '暂无对话报告记录'}</div>
          <div>${isFilteredEmpty ? '可以切换其他口语分类，或进入「每日随口练」完成一轮对应模式对话' : '进入「每日随口练」完成一轮口语互动，系统会自动生成报告哦~'}</div>
          ${isFilteredEmpty ? '<button type="button" class="dh-new-btn" id="btn-dh-reset-filter" style="margin-top:6px;">查看全部报告</button>' : ''}
        </div>`;
      const resetBtn = $('btn-dh-reset-filter');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          state.historyFilter = 'all';
          renderHistoryList();
        });
      }
      return;
    }

    body.innerHTML = filtered.map(({ item, m }) => {
      const isInterp = m.modeKey === 'interpret';
      const vocabText = m.totalWords > 0
        ? (m.totalWords === m.wordsUsed ? `英文 ${m.wordsUsed} 词` : `总词 ${m.totalWords} · 不重复 ${m.wordsUsed}`)
        : '未含英文词';
      const diffCls = /高级|LV3/i.test(m.difficultyLabel)
        ? 'diff-adv'
        : (/中级|LV2/i.test(m.difficultyLabel) ? 'diff-mid' : 'diff-basic');
      const scoreTone = m.score >= 90 ? 'tone-high' : (m.score >= 83 ? 'tone-mid' : 'tone-warm');
      return `
        <div class="dr-hist-card ${scoreTone}" data-hist-id="${esc(item.id)}" role="button" tabindex="0">
          <div class="dr-card-top">
            <div class="dr-card-badges">
              <span class="dr-diff-pill ${diffCls}">${esc(m.difficultyLabel)}</span>
            </div>
            <div class="dr-card-time">${esc(item.time || '今天 09:19')}</div>
          </div>
          <div class="dr-card-hero">
            <div class="dr-score-ring-box">
              ${buildScoreRingSvg(m.score, isInterp)}
              <div class="dr-score-ring-val">
                <span class="dr-score-ring-num">${isInterp ? '互译' : esc(m.score)}</span>
              </div>
            </div>
            <div class="dr-card-main">
              <div class="dr-card-title">${esc(m.title)}</div>
            </div>
          </div>
          <div class="dr-card-foot">
            <div class="dr-card-chips">
              <span class="dr-stat-chip"><span>${esc(m.durationLabel)}</span></span>
              <span class="dr-stat-chip"><span>${esc(m.turnsCount)} 轮</span></span>
              <span class="dr-stat-chip"><span>${esc(vocabText)}</span></span>
            </div>
          </div>
        </div>`;
    }).join('');

    body.querySelectorAll('[data-hist-id]').forEach(card => {
      card.addEventListener('click', () => {
        const target = all.find(x => x.id === card.dataset.histId);
        if (target) openReportDetailView(target);
      });
    });
  }


  function bindDailyHistoryEvents() {
    // History & Report Detail
    if ($('btn-daily-history')) {
      $('btn-daily-history').addEventListener('click', () => {
        state.historyReturnView = 'daily-lobby';
        showView('daily-history');
      });
    }
    $('btn-back-from-history').addEventListener('click', () => showView(state.historyReturnView || 'daily-lobby'));
    $('btn-back-from-report-detail').addEventListener('click', () => {
      stopDailyReplaySync();
      showView('daily-history');
    });
    if ($('btn-dh-new-chat')) {
      $('btn-dh-new-chat').addEventListener('click', () => showView('daily-lobby'));
    }
    document.querySelectorAll('[data-dh-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.historyFilter = btn.dataset.dhFilter || 'all';
        renderHistoryList();
      });
    });
    document.querySelectorAll('[data-dh-sort]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.historySort = btn.dataset.dhSort || 'newest';
        renderHistoryList();
      });
    });
    document.querySelectorAll('[data-drtab]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.reportDetailTab = btn.dataset.drtab || 'pron';
        renderReportDetailTabBody();
      });
    });
  }

  global.DailyHistoryUi = {
    init: bindDailyHistoryEvents,
    renderHistoryList,
    openReportDetailView
  };

  Object.assign(_NS, { buildScoreRingSvg, renderHistoryList, bindDailyHistoryEvents });
})(window);
