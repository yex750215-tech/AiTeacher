/**
 * AI 作文助手 - 作文示例预览弹窗
 */
(function () {
  'use strict';
  const container = document.getElementById('viewport-container');
  if (!container) return;
  container.insertAdjacentHTML('beforeend', `
<div id="sample-preview-modal" role="dialog" aria-modal="true" aria-labelledby="sample-modal-title">
  <div class="sample-modal-card">
    <button type="button" class="sample-modal-close" id="btn-sample-modal-close" title="关闭示例">✕</button>
    <div class="sample-modal-title-row">
      <span class="sample-modal-line"></span>
      <span class="sample-modal-title" id="sample-modal-title">中文作文批改</span>
      <span class="sample-modal-line right"></span>
    </div>
    <div class="sample-modal-sub" id="sample-modal-sub">请拍摄清晰、完整作文，支持多页</div>
    <div class="sample-modal-frame">
      <img id="sample-modal-img" alt="作文示例" />
      <span class="sample-corner tl"></span>
      <span class="sample-corner tr"></span>
      <span class="sample-corner bl"></span>
      <span class="sample-corner br"></span>
      <div class="sample-modal-pager" id="sample-modal-pager">
        <button type="button" class="sample-modal-page-btn" id="btn-modal-prev-page" title="上一页">‹</button>
        <span id="sample-modal-page-indicator">第 1 / 2 页</span>
        <button type="button" class="sample-modal-page-btn" id="btn-modal-next-page" title="下一页">›</button>
      </div>
    </div>
  </div>
  <button type="button" class="sample-try-btn" id="btn-sample-try-now">体验一下</button>
</div>
  `);
})();
