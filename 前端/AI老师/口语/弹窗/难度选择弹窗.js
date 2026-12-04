/**
 * AI 口语 - 日常对话难度选择弹窗 (前端/AI老师/口语/弹窗/难度选择弹窗.js)
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<div id="modal-daily-difficulty" class="spk-modal-mask">
  <div class="diff-modal-box">
    <div style="text-align:center;font-size:28px;font-weight:700;color:#1e293b;">选择难度</div>
    <div id="diff-cards-row" class="diff-cards-row"></div>
    <div class="diff-footer">
      <button type="button" id="btn-diff-cancel" class="diff-btn-cancel">取消</button>
      <button type="button" id="btn-diff-save" class="diff-btn-save">保存</button>
    </div>
  </div>
</div>
  `);
})();
