/**
 * AI 口语 - 实时同声传译页面 (前端/AI老师/口语/页面/日常对话/同声传译页面.js)
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<section id="view-daily-interpret" class="spk-view daily-sky-bg">
  <div class="daily-topbar">
    <button type="button" class="btn-back-circle" id="btn-exit-interp" aria-label="返回"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
    <span class="daily-topbar-title">同声传译</span>
    <div></div>
  </div>

  <div class="aria-stage-grid">
    <div class="aria-left-col">
      <div style="position:relative;display:flex;align-items:center;justify-content:center;">
        <div class="daily-orbit-ring-inner" style="width:340px;height:340px;"></div>
        <div class="aria-float aria-orb-slot" id="interp-aria-avatar" style="width:240px;height:240px;position:relative;z-index:2;"></div>
      </div>
      <div class="aria-status-pill">
        <span class="aria-status-dot" style="background:#22c55e;"></span>
        <span id="interp-status-text">AI 伙伴正在聆听</span>
      </div>
    </div>

    <div class="interp-card">
      <div style="display:flex;align-items:center;gap:18px;">
        <select id="interp-src-lang" class="interp-lang-select"></select>
        <button type="button" id="btn-swap-langs" style="border:none;background:transparent;font-size:26px;cursor:pointer;color:#64748b;">⇄</button>
        <select id="interp-dst-lang" class="interp-lang-select"></select>
      </div>

      <div style="display:flex;flex-direction:column;align-items:center;gap:12px;margin:18px 0;">
        <button type="button" id="btn-interp-toggle" class="interp-record-btn active" title="开启或结束同声传译">
          <span id="interp-btn-icon" style="display:inline-block;width:28px;height:28px;border-radius:6px;background:#fff;"></span>
        </button>
        <div id="interp-btn-label" style="font-size:24px;font-weight:700;color:#1e293b;">点击结束同声传译</div>
      </div>

      <div id="interp-feed" style="flex:1;width:100%;overflow-y:auto;text-align:center;display:flex;flex-direction:column;gap:18px;padding:10px 20px;"></div>

      <div style="display:flex;flex-direction:column;align-items:center;gap:12px;width:100%;padding-top:12px;">
        <div class="voice-text-bar" style="width:740px;">
          <input id="interp-text-input" class="voice-text-input" type="text" placeholder="说话即自动翻译，也可直接输入一句体验同声传译..." />
          <button type="button" id="btn-interp-send" class="voice-send-pill">即时翻译</button>
        </div>
        <div style="font-size:20px;color:#64748b;display:flex;align-items:center;gap:8px;">
          <span style="width:9px;height:9px;border-radius:50%;background:#10b981;display:inline-block;"></span>
          <span id="interp-foot-status">正在实时翻译</span>
        </div>
      </div>
    </div>
  </div>
</section>
  `);
})();
