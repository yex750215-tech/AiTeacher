/**
 * 威学100 拍照翻译模块 — 独立弹窗1：源语言 / 目标语言选择弹窗 (前端/拍照翻译/弹窗/语言选择弹窗.js)
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;

  vp.insertAdjacentHTML('beforeend', `
  <div id="pt-lang-modal" class="pt-modal-mask" role="dialog" aria-modal="true" aria-labelledby="pt-lang-modal-title">
    <div class="pt-lang-modal-card">
      <div class="pt-modal-head">
        <span class="pt-modal-title" id="pt-lang-modal-title">选择翻译语言</span>
        <button type="button" class="pt-modal-close" id="btn-lang-modal-close" title="关闭">✕</button>
      </div>
      <div class="pt-lang-modal-hint" id="pt-lang-modal-hint">点击下方语言立即切换</div>
      <div class="pt-lang-options-grid" id="pt-lang-options-grid"></div>
    </div>
  </div>
  `);
})();
