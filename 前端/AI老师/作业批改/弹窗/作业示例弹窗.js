/**
 * 作业批改 - 拍题示例预览弹窗 (AI老师/作业批改/弹窗/作业示例弹窗.js)
 */
(function (global) {
  'use strict';
  const H = (global.__HwCtx = global.__HwCtx || {});
  const vp = document.getElementById('viewport-container');
  if (vp) vp.insertAdjacentHTML('beforeend', `
      <!-- 作业示例预览弹窗（对齐首页风格） -->
      <div id="hw-sample-preview-modal" role="dialog" aria-modal="true" aria-labelledby="hw-sample-modal-title">
        <div class="hw-sample-shell">
          <div class="hw-sample-modal-card">
            <button type="button" class="hw-sample-modal-close" id="btn-hw-sample-close" title="关闭示例">✕</button>
            <div class="hw-sample-title-row">
              <span class="hw-sample-line"></span>
              <span class="hw-sample-title" id="hw-sample-modal-title">作业批改</span>
              <span class="hw-sample-line right"></span>
            </div>
            <div class="hw-sample-sub">请拍摄清晰、完整作业，支持整页多题批改</div>
            <div>
              <div class="hw-sample-frame">
                <img id="hw-sample-modal-img" alt="作业示例" />
                <span class="hw-sample-corner tl"></span>
                <span class="hw-sample-corner tr"></span>
                <span class="hw-sample-corner bl"></span>
                <span class="hw-sample-corner br"></span>
              </div>
            </div>
          </div>
        </div>
        <button type="button" class="hw-sample-try-btn" id="btn-hw-sample-try">体验一下</button>
      </div>

  `);

  function renderHomeworkSampleModal() {
    const imgEl = H.$('hw-sample-modal-img');
    if (imgEl && window.HomeworkEngine && typeof window.HomeworkEngine.generateBeautifulSampleSheet === 'function') {
      imgEl.src = window.HomeworkEngine.generateBeautifulSampleSheet();
      imgEl.alt = '标准整页作业拍照示例';
    }
  }

  function openHomeworkSampleModal() {
    H.state.modalSampleId = H.state.currentSampleId || 'sample_arithmetic';
    renderHomeworkSampleModal();
    const modal = H.$('hw-sample-preview-modal');
    if (modal) modal.classList.add('open');
  }

  function closeHomeworkSampleModal() {
    const modal = H.$('hw-sample-preview-modal');
    if (modal) modal.classList.remove('open');
  }


  H.renderHomeworkSampleModal = renderHomeworkSampleModal;
  H.openHomeworkSampleModal = openHomeworkSampleModal;
  H.closeHomeworkSampleModal = closeHomeworkSampleModal;
})(window);
