/**
 * AI 口语 - 选择对话情景页面 (前端/AI老师/口语/页面/日常对话/情景选择页面.js)
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<section id="view-daily-topics" class="spk-view daily-sky-bg">
  <div class="daily-topbar">
    <button type="button" class="btn-back-circle" data-nav="daily-lobby" aria-label="返回"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
    <span class="daily-topbar-title">选择对话情景</span>
    <div></div>
  </div>

  <div id="scene-cats-bar" class="scene-cats-bar"></div>
  <div class="scenes-scroll-wrap">
    <div id="daily-scenes-grid" class="scenes-grid-3"></div>
  </div>
</section>
  `);
})();
