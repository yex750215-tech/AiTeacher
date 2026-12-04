/**
 * 作业批改 - 调整批改结果弹窗 (AI老师/作业批改/弹窗/调整批改结果弹窗.js)
 */
(function (global) {
  'use strict';
  const H = (global.__HwCtx = global.__HwCtx || {});
  const vp = document.getElementById('viewport-container');
  if (vp) vp.insertAdjacentHTML('beforeend', `
      <!-- ==================== 弹窗：调整批改结果 ==================== -->
      <div class="hw-modal-backdrop" id="adjust-result-modal">
        <div class="adjust-modal-card">
          <div class="adjust-title">调整批改结果为</div>
          <div class="adjust-tile" id="adjust-target-tile"></div>
          <div class="adjust-btns">
            <button type="button" class="adjust-btn-cancel" id="btn-adjust-cancel">暂不调整</button>
            <button type="button" class="adjust-btn-confirm" id="btn-adjust-confirm">调整并通知家长</button>
          </div>
        </div>
      </div>

  `);

  /* ==================== 反馈下拉与修改批改结果弹窗 ==================== */
  function closeFeedbackDropdown() {
    H.$('feedback-dropdown').classList.remove('open');
  }

  function openAdjustModal() {
    const q = H.getActiveQuestion();
    if (!q) return;
    const nextIsCorrect = !q.isCorrect;
    const tile = H.$('adjust-target-tile');
    tile.innerHTML = nextIsCorrect
      ? `<span style="width:52px;height:52px;border-radius:50%;background:#16a34a;color:#fff;display:flex;align-items:center;justify-content:center;font-size:30px;">✓</span><span>正确</span>`
      : `<span style="width:52px;height:52px;border-radius:50%;background:#ef4444;color:#fff;display:flex;align-items:center;justify-content:center;font-size:28px;">✕</span><span>错误</span>`;
    H.$('adjust-result-modal').classList.add('open');
  }

  function confirmAdjustResult() {
    const q = H.getActiveQuestion();
    if (!q) return;
    q.isCorrect = !q.isCorrect;
    q.inWrongBook = !q.isCorrect;
    if (H.state.currentHistoryItemId && typeof H.syncCurrentHistoryRecord === 'function') {
      H.syncCurrentHistoryRecord(H.state.currentHistoryItemId);
    }
    H.$('adjust-result-modal').classList.remove('open');
    H.renderPaperOverlays();
    H.renderSummaryPill();
    H.renderQuestionDetail();
    H.showToast('批改结果已更新并通知家长', 2200);
  }


  H.closeFeedbackDropdown = closeFeedbackDropdown;
  H.openAdjustModal = openAdjustModal;
  H.confirmAdjustResult = confirmAdjustResult;
})(window);
