/**
 * 威学100 拍照翻译模块 — 视图4：拍照取词全屏结果页（1:1 复刻参考图 586 / 589 / 585）
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;

  vp.insertAdjacentHTML('beforeend', `
  <!-- ==================== 视图 4：拍照取词全屏结果页 ==================== -->
  <section id="view-word-result" class="pt-view">
    <header class="pt-res-topbar">
      <button type="button" class="pt-res-icon-btn" id="btn-word-back" title="返回">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <line x1="19" y1="12" x2="5" y2="12"></line>
          <polyline points="12 19 5 12 12 5"></polyline>
        </svg>
      </button>

      <button type="button" class="pt-word-dir-title" id="btn-word-dir-toggle" title="点击切换翻译方向">英译中</button>

      <div class="pt-res-top-right">
        <button type="button" class="cam-top-pill pt-mini-switch-pill" id="btn-word-to-translate" title="切到整页翻译">译文覆盖</button>
        <button type="button" class="cam-top-pill pt-mini-switch-pill" id="btn-word-to-vision" title="切到AI识图">AI识图</button>
      </div>
    </header>

    <div class="pt-word-stage" id="pt-word-stage">
      <div class="pt-photo-frame" id="pt-word-frame">
        <img id="pt-word-img" alt="拍照取词画面" draggable="false" />
        <div class="pt-word-overlay-layer" id="pt-word-overlay-layer"></div>

        <!-- 深色取词释义悬浮卡片（参考图 585） -->
        <div class="pt-word-popover" id="pt-word-popover">
          <div class="pt-popover-arrow" id="pt-word-pop-arrow"></div>
          <div class="pt-popover-head">
            <span class="pt-popover-word" id="pt-word-pop-title">about</span>
            <div class="pt-popover-head-actions">
              <button type="button" class="pt-popover-collect-btn" id="btn-word-pop-collect" title="加入单词本">★ 收藏</button>
              <button type="button" class="pt-popover-close" id="btn-word-pop-close" title="关闭">✕</button>
            </div>
          </div>
          <div class="pt-popover-phonetics" id="pt-word-pop-phonetics"></div>
          <div class="pt-popover-defs" id="pt-word-pop-defs"></div>
          <button type="button" class="pt-popover-detail-btn" id="btn-word-pop-detail">查看详细释义 ›</button>
        </div>
      </div>
    </div>

    <!-- 底部居中圆形关闭按钮（参考图 586 / 589 / 585）+ 多页快捷导航 -->
    <footer class="pt-word-footer">
      <div class="pt-word-page-nav" id="pt-word-page-nav" style="display:none;">
        <button type="button" class="pt-mp-arrow" id="btn-word-prev-page">‹</button>
        <span class="pt-word-page-indicator" id="pt-word-page-indicator">1 / 1</span>
        <button type="button" class="pt-mp-arrow" id="btn-word-next-page">›</button>
      </div>

      <button type="button" class="pt-word-close-circle" id="btn-word-close" title="关闭并返回">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </footer>
  </section>
  `);
})();
