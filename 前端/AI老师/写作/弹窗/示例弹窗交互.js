/**
 * 弹窗控制器：作文示例预览弹窗与润色思路底部抽屉弹窗
 */
(function (global) {
  'use strict';

  const C = global._EssayCtx;
  const { state, $, getSampleForCurrentSubject } = C;

  let modalPageIdx = 0;

  function syncModalPageImage() {
    const sample = state.sampleTemplate;
    if (!sample) return;
    const pages = Array.isArray(sample.pages) && sample.pages.length ? sample.pages : null;
    const pager = $('sample-modal-pager');
    if (pages && pages.length > 1) {
      modalPageIdx = Math.max(0, Math.min(pages.length - 1, modalPageIdx));
      $('sample-modal-img').src = pages[modalPageIdx].pageDataUrl || sample.pageDataUrl;
      if (pager) pager.classList.add('visible');
      if ($('sample-modal-page-indicator')) {
        $('sample-modal-page-indicator').textContent = `第 ${modalPageIdx + 1} / ${pages.length} 页`;
      }
      if ($('btn-modal-prev-page')) $('btn-modal-prev-page').disabled = modalPageIdx <= 0;
      if ($('btn-modal-next-page')) $('btn-modal-next-page').disabled = modalPageIdx >= pages.length - 1;
    } else {
      modalPageIdx = 0;
      $('sample-modal-img').src = sample.pageDataUrl;
      if (pager) pager.classList.remove('visible');
    }
  }

  function syncModalSampleContent() {
    const sample = getSampleForCurrentSubject();
    state.sampleTemplate = sample;
    modalPageIdx = 0;
    const isEn = state.subject === 'english';
    $('sample-modal-title').textContent = isEn ? '英文作文批改' : '中文作文批改';
    $('sample-modal-sub').textContent = isEn
      ? '请拍摄清晰、完整英文作文，支持多页'
      : '请拍摄清晰、完整作文，支持多页';
    $('sample-modal-img').alt = isEn ? '英文作文示例' : '中文作文示例';
    syncModalPageImage();
  }

  function openSampleModal() {
    syncModalSampleContent();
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

    document.querySelectorAll('.sample-modal-grade-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const g = btn.dataset.modalGrade;
        if (!g) return;
        state.activeGrade = g;
        if (global.StudyProfile) global.StudyProfile.saveUserProfile({ grade: g });
        if (global.EssayCameraUi && typeof global.EssayCameraUi.loadSubjectDemo === 'function') {
          global.EssayCameraUi.loadSubjectDemo(state.subject);
        }
        syncModalSampleContent();
      });
    });

    if ($('btn-modal-prev-page')) {
      $('btn-modal-prev-page').addEventListener('click', () => {
        modalPageIdx -= 1;
        syncModalPageImage();
      });
    }
    if ($('btn-modal-next-page')) {
      $('btn-modal-next-page').addEventListener('click', () => {
        modalPageIdx += 1;
        syncModalPageImage();
      });
    }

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
