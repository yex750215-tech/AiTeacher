/**
 * AI 口语 - 每日随口练大厅页面 (前端/AI老师/口语/页面/日常对话/随口练大厅页面.js)
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<section id="view-daily-lobby" class="spk-view daily-sky-bg">
  <div class="daily-topbar">
    <button type="button" class="btn-back-circle" data-nav="home" aria-label="返回"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
    <span class="daily-topbar-title">每日随口练</span>
    <div style="display:flex;align-items:center;gap:12px;">
      <button type="button" id="btn-daily-history" class="daily-top-pill" title="查看对话记录与语音分析">
        <span class="home-mine-icon-badge" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><rect x="4" y="3" width="16" height="18" rx="4" fill="#3563D8"/><path d="M8 9H16M8 13H16M8 17H12" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg></span>
        <span>对话记录</span>
      </button>
      <button type="button" id="btn-daily-difficulty" class="daily-top-pill" title="切换口语练习难度">
        <span id="daily-diff-pill-text">初级</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 10l5 5 5-5z"/></svg>
      </button>
    </div>
  </div>

  <div class="daily-hero-stage">
    <div class="daily-orb-wrap">
      <div class="daily-orbit-ring-outer"></div>
      <div class="daily-orbit-ring-inner"></div>
      <div class="aria-float aria-orb-slot" id="lobby-aria-avatar" style="width:248px;height:248px;position:relative;z-index:2;"></div>
    </div>

    <div class="daily-greet-col">
      <div class="daily-greet-en">"Hi! I am your AI speaking partner. Let's practice English together!"</div>
      <div class="daily-greet-zh">你好，我是你的 AI 口语伙伴。让我们一起练习英语吧！</div>
      <button type="button" id="btn-wake-aria" class="daily-start-cta">立即开始对话</button>
    </div>
  </div>

  <div id="daily-quick-row" class="daily-quick-row"></div>
</section>
  `);
})();
