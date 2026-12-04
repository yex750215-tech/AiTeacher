/**
 * AI 作文助手 - 润色思路底部抽屉弹窗
 */
(function () {
  'use strict';
  const container = document.getElementById('viewport-container');
  if (!container) return;
  container.insertAdjacentHTML('beforeend', `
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
  `);
})();
