/**
 * 威学100 拍照翻译模块 — 独立弹窗2：已拍多页管理弹窗（融合中英文写作拍照多页拖动排序与删除弹窗）
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;

  vp.insertAdjacentHTML('beforeend', `
  <div id="pt-captured-modal" class="pt-modal-mask" role="dialog" aria-modal="true" aria-labelledby="pt-captured-modal-title">
    <div class="captured-modal-card">
      <div class="captured-modal-head">
        <div class="captured-modal-title-group">
          <span class="captured-modal-title" id="pt-captured-modal-title">已选翻译照片</span>
          <span class="captured-modal-count" id="pt-captured-modal-count">共 1 张</span>
        </div>
        <button type="button" class="captured-modal-close" id="btn-captured-modal-close" title="关闭">✕</button>
      </div>
      <div class="captured-pages-grid" id="pt-captured-pages-grid"></div>
      <div class="captured-modal-footer">
        <button type="button" class="captured-btn-secondary" id="btn-captured-continue">继续添加</button>
        <button type="button" class="captured-btn-primary" id="btn-captured-go">开始识别</button>
      </div>
    </div>
  </div>
  `);
})();
