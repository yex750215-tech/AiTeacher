/**
 * AI 口语模块主入口：首页三卡导航与子模块初始化
 */
(function (global) {
  'use strict';
  const H = global._SpkCtx;
  const { state, $, updateScale, showView, syncDseStandardUi } = H;

  function bindHomeAndGlobalEvents() {
    document.querySelectorAll('[data-nav]').forEach(btn => {
      btn.addEventListener('click', () => showView(btn.dataset.nav));
    });

    $('btn-exit-module').addEventListener('click', () => {
      const fromTutor = new URLSearchParams(window.location.search).get('from') === 'tutor';
      window.location.href = fromTutor ? '../一对一辅导/index.html' : '../index.html';
    });

    const bindCardEntry = (id, targetView) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener('click', () => showView(targetView));
      el.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          showView(targetView);
        }
      });
    };
    bindCardEntry('card-enter-topics', 'topics');
    bindCardEntry('card-enter-mock', 'mock-topics');
    bindCardEntry('card-enter-daily', 'daily-lobby');

    if (global.DseUi && typeof global.DseUi.init === 'function') global.DseUi.init();
    if (global.DailyChatUi && typeof global.DailyChatUi.init === 'function') global.DailyChatUi.init();
    if (global.DailyHistoryUi && typeof global.DailyHistoryUi.init === 'function') global.DailyHistoryUi.init();
  }

  window.addEventListener('DOMContentLoaded', () => {
    updateScale();
    const params = new URLSearchParams(window.location.search);
    const urlGrade = params.get('grade');
    const stored = global.StudyProfile ? global.StudyProfile.getUserProfile() : null;
    const rawGrade = urlGrade || (stored && stored.grade) || '中六';
    state.activeGrade = (global.StudyProfile && typeof global.StudyProfile.normalizeGradeForSystem === 'function')
      ? global.StudyProfile.normalizeGradeForSystem(stored && stored.examSystem, rawGrade)
      : rawGrade;

    bindHomeAndGlobalEvents();
    syncDseStandardUi();
    showView('home');
  });
})(window);
