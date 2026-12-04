/**
 * 弹窗控制器：作文示例预览弹窗与润色思路底部抽屉弹窗
 */
(function (global) {
  'use strict';

  const C = global._EssayCtx;
  const { state, $, getSampleForCurrentSubject } = C;

  function openSampleModal() {
    const sample = getSampleForCurrentSubject();
    state.sampleTemplate = sample;
    const isEn = state.subject === 'english';
    $('sample-modal-title').textContent = isEn ? '英文作文批改' : '中文作文批改';
    $('sample-modal-sub').textContent = isEn
      ? '请拍摄清晰、完整英文作文，支持多页'
      : '请拍摄清晰、完整作文，支持多页';
    $('sample-modal-img').src = sample.pageDataUrl;
    $('sample-modal-img').alt = isEn ? '英文作文示例' : '中文作文示例';
    $('sample-preview-modal').classList.add('open');
  }

  function closeSampleModal() {
    const modal = $('sample-preview-modal');
    if (modal) modal.classList.remove('open');
  }

  function openPolishDrawer(highlight) {
    if (!highlight) return;
    state.activeHighlightId = highlight.id;
    $('polish-drawer-point').textContent = `✦ ${highlight.title}`;
    $('polish-drawer-reason').textContent = highlight.reason || '';
    $('polish-drawer-backdrop').classList.add('open');
    global.EssayPolishUi.renderPolishPage();
  }

  function closePolishDrawer() {
    $('polish-drawer-backdrop').classList.remove('open');
    global.EssayPolishUi.renderPolishPage();
  }

  function init() {
    $('btn-sample-modal-close').addEventListener('click', closeSampleModal);
    $('sample-preview-modal').addEventListener('click', (e) => {
      if (e.target === $('sample-preview-modal')) closeSampleModal();
    });
    $('btn-sample-try-now').addEventListener('click', () => {
      closeSampleModal();
      global.EssayCameraUi.loadSubjectDemo(state.subject);
      global.EssayCameraUi.runSampleGrading(state.sampleTemplate);
    });

    $('btn-close-polish-drawer').addEventListener('click', closePolishDrawer);
    $('polish-drawer-backdrop').addEventListener('click', (e) => {
      if (e.target === $('polish-drawer-backdrop')) closePolishDrawer();
    });
  }

  global.EssayModalsUi = {
    openSampleModal,
    closeSampleModal,
    openPolishDrawer,
    closePolishDrawer,
    init
  };
})(window);
