(function () {
  'use strict';
  const container = document.getElementById('viewport-container');
  if (!container) return;
  container.insertAdjacentHTML('beforeend', `
<!-- ==================== 弹窗：润色思路底部抽屉 ==================== -->
<div id="polish-drawer-backdrop">
  <div class="polish-drawer-sheet" id="polish-drawer-sheet">
    <div class="polish-drawer-head">
      <div class="polish-drawer-title">润色思路</div>
      <button type="button" class="polish-drawer-close" id="btn-close-polish-drawer" title="关闭">✕</button>
    </div>
    <div class="polish-drawer-card">
      <div class="polish-drawer-point" id="polish-drawer-point">✦ 润色点1：突出动物外形特征</div>
      <div class="polish-drawer-reason" id="polish-drawer-reason"></div>
    </div>
  </div>
</div>

<!-- ==================== 弹窗：作文示例预览 ==================== -->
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
    </div>
  </div>
  <button type="button" class="sample-try-btn" id="btn-sample-try-now">体验一下</button>
</div>

<!-- ==================== 全局居中暗色提示浮条 ==================== -->
<div id="dark-center-toast"></div>
  `);
})();
