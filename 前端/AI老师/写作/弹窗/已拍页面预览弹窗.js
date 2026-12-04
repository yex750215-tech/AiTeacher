/**
 * AI 作文助手 - 已拍/上传多页管理弹窗
 */
(function () {
  'use strict';
  const container = document.getElementById('viewport-container');
  if (!container) return;
  container.insertAdjacentHTML('beforeend', `
<div id="captured-pages-modal" role="dialog" aria-modal="true" aria-labelledby="captured-modal-title">
  <div class="captured-modal-card">
    <div class="captured-modal-head">
      <div class="captured-modal-title-group">
        <span class="captured-modal-title" id="captured-modal-title">已选作文照片</span>
        <span class="captured-modal-count" id="captured-modal-count">共 1 张</span>
      </div>
      <button type="button" class="captured-modal-close" id="btn-captured-modal-close" title="关闭">✕</button>
    </div>
    <div class="captured-pages-grid" id="captured-pages-grid"></div>
    <div class="captured-modal-footer">
      <button type="button" class="captured-btn-secondary" id="btn-captured-continue">继续添加</button>
      <button type="button" class="captured-btn-primary" id="btn-captured-go-grade">去批改</button>
    </div>
  </div>
</div>
  `);
})();
