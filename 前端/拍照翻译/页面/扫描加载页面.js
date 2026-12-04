/**
 * 威学100 拍照翻译模块 — 视图2：AI 扫描识别加载页（复用中英文写作拍照扫描过渡样式）
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;

  vp.insertAdjacentHTML('beforeend', `
  <!-- ==================== 视图 2：AI 激光扫描加载过渡页 ==================== -->
  <section id="view-loading" class="pt-view">
    <img id="pt-loading-bg-img" class="loading-bg-img" alt="正在扫描识别" />
    <div class="scan-laser"></div>

    <div class="pt-loading-topbar">
      <button type="button" class="cam-back-btn" id="btn-loading-cancel" title="取消并返回拍照">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <line x1="19" y1="12" x2="5" y2="12"></line>
          <polyline points="12 19 5 12 12 5"></polyline>
        </svg>
      </button>
    </div>

    <div class="loading-card">
      <div class="loading-spinner"></div>
      <div class="pt-loading-title" id="pt-loading-title">AI 视觉正在精准识别文字与排版...</div>
      <div class="pt-loading-sub" id="pt-loading-sub">正在对齐段落位置并生成自然流畅的双语译文</div>
    </div>
  </section>
  `);
})();
