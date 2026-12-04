/**
 * 作文助手模块主入口：初始化各页面与弹窗控制器，并同步 URL 参数与学段设置
 */
(function (global) {
  'use strict';

  const C = global._EssayCtx;
  const { state } = C;

  document.addEventListener('DOMContentLoaded', () => {
    if (global.EssayCameraUi) global.EssayCameraUi.init();
    if (global.EssayResultAnnotations) global.EssayResultAnnotations.init();
    if (global.EssayResultUi) global.EssayResultUi.init();
    if (global.EssayPolishUi) global.EssayPolishUi.init();
    if (global.EssayHistoryUi) global.EssayHistoryUi.init();
    if (global.EssayModalsUi) global.EssayModalsUi.init();

    const params = new URLSearchParams(global.location.search);
    const urlSubject = params.get('subject');
    const urlGrade = params.get('grade');
    const storedProfile = global.StudyProfile ? global.StudyProfile.getUserProfile() : null;
    const rawGrade = urlGrade || (storedProfile && storedProfile.grade) || '中六';
    state.activeGrade = (global.StudyProfile && typeof global.StudyProfile.normalizeGradeForSystem === 'function')
      ? global.StudyProfile.normalizeGradeForSystem(storedProfile && storedProfile.examSystem, rawGrade)
      : rawGrade;

    global.EssayCameraUi.loadSubjectDemo(urlSubject === 'english' ? 'english' : 'chinese');
  });
})(window);
