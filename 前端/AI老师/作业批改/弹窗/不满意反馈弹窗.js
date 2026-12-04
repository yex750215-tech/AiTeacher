/**
 * 作业批改 - 不满意原因选择弹窗 (AI老师/作业批改/弹窗/不满意反馈弹窗.js)
 */
(function (global) {
  'use strict';
  const H = (global.__HwCtx = global.__HwCtx || {});
  const DISLIKE_REASONS = [
    '批改结果有误',
    '题目或作答识别错误',
    '答案解析有错误',
    '解析不够详细 / 看不懂',
    '题目不是原题 / 框选不准',
    '解题方法不适合'
  ];

  const vp = document.getElementById('viewport-container');
  if (vp && !document.getElementById('dislike-reason-modal')) {
    vp.insertAdjacentHTML('beforeend', `
      <!-- ==================== 弹窗：不满意原因选择 ==================== -->
      <div class="hw-modal-backdrop" id="dislike-reason-modal">
        <div class="dislike-modal-card" role="dialog" aria-modal="true" aria-labelledby="dislike-modal-title">
          <div class="dislike-modal-head">
            <div class="dislike-modal-title" id="dislike-modal-title">请选择不满意的原因</div>
            <button type="button" class="dislike-modal-close" id="btn-dislike-close" title="关闭">✕</button>
          </div>
          <div class="dislike-reason-grid" id="dislike-reason-grid">
            ${DISLIKE_REASONS.map(reason => `
              <button type="button" class="dislike-reason-chip" data-reason="${H.escapeHtml(reason)}">
                <span class="dislike-reason-check" aria-hidden="true">✓</span>
                <span>${H.escapeHtml(reason)}</span>
              </button>
            `).join('')}
          </div>
          <textarea
            id="dislike-extra-input"
            class="dislike-extra-input"
            rows="2"
            maxlength="120"
            placeholder="补充说明具体问题，帮助我们更快改进（选填）"
          ></textarea>
          <div class="dislike-modal-btns">
            <button type="button" class="adjust-btn-cancel" id="btn-dislike-cancel">取消</button>
            <button type="button" class="adjust-btn-confirm" id="btn-dislike-submit">提交反馈</button>
          </div>
        </div>
      </div>
    `);
  }

  let selectedReasons = new Set();

  function syncDislikeModalUi() {
    const grid = H.$('dislike-reason-grid');
    if (grid) {
      grid.querySelectorAll('.dislike-reason-chip').forEach((chip) => {
        const reason = chip.dataset.reason || '';
        chip.classList.toggle('selected', selectedReasons.has(reason));
      });
    }
    const submitBtn = H.$('btn-dislike-submit');
    const noteInput = H.$('dislike-extra-input');
    const hasContent = selectedReasons.size > 0 || Boolean(noteInput && noteInput.value.trim());
    if (submitBtn) {
      submitBtn.classList.toggle('is-muted', !hasContent);
    }
  }

  function openDislikeReasonModal() {
    const q = H.getActiveQuestion();
    if (!q) return;
    selectedReasons = new Set(Array.isArray(q.dislikeReasons) ? q.dislikeReasons : []);
    const noteInput = H.$('dislike-extra-input');
    if (noteInput) noteInput.value = q.dislikeNote || '';
    syncDislikeModalUi();
    const modal = H.$('dislike-reason-modal');
    if (modal) modal.classList.add('open');
  }

  function closeDislikeReasonModal() {
    const modal = H.$('dislike-reason-modal');
    if (modal) modal.classList.remove('open');
  }

  function toggleDislikeReason(reason) {
    if (!reason) return;
    if (selectedReasons.has(reason)) {
      selectedReasons.delete(reason);
    } else {
      selectedReasons.add(reason);
    }
    syncDislikeModalUi();
  }

  function submitDislikeReason() {
    const q = H.getActiveQuestion();
    if (!q) return;
    const noteInput = H.$('dislike-extra-input');
    const note = noteInput ? noteInput.value.trim() : '';
    const reasons = Array.from(selectedReasons);
    if (!reasons.length && !note) {
      H.showToast('请至少选择一项不满意的原因', 1600);
      return;
    }
    q.satisfactionVote = 'dislike';
    q.dislikeReasons = reasons;
    q.dislikeNote = note;
    closeDislikeReasonModal();
    if (typeof H.renderSatisfactionBar === 'function') H.renderSatisfactionBar(q);
    if (typeof H.reportSatisfactionFeedback === 'function') H.reportSatisfactionFeedback(q);
    const summary = reasons.length ? reasons.slice(0, 2).join('、') : '补充建议';
    H.showToast(`已收到你的反馈（${summary}），我们会尽快优化`, 2200);
  }

  H.openDislikeReasonModal = openDislikeReasonModal;
  H.closeDislikeReasonModal = closeDislikeReasonModal;
  H.toggleDislikeReason = toggleDislikeReason;
  H.syncDislikeModalUi = syncDislikeModalUi;
  H.submitDislikeReason = submitDislikeReason;
})(window);
