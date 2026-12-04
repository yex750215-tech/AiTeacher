/**
 * AI 口语 - AI 口语互动对话页面 (前端/AI老师/口语/页面/日常对话/互动对话页面.js)
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<section id="view-daily-chat" class="spk-view daily-sky-bg">
  <div class="daily-topbar">
    <div style="display:flex;align-items:center;gap:16px;">
      <button type="button" class="btn-back-circle" id="btn-back-from-chat" aria-label="返回"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
      <span id="dc-title" class="page-title" style="font-size:30px;">每日随口练</span>
      <span id="dc-diff-badge" style="padding:6px 16px;border-radius:999px;background:rgba(255,255,255,.92);color:#2563eb;font-size:17px;font-weight:700;box-shadow:0 1px 4px rgba(72,104,168,.04);">初级</span>
    </div>
  </div>

  <div class="aria-stage-grid">
    <div class="aria-left-col">
      <div style="position:relative;display:flex;align-items:center;justify-content:center;">
        <div class="daily-orbit-ring-inner" style="width:340px;height:340px;"></div>
        <div class="aria-float aria-orb-slot" id="chat-aria-avatar" style="width:240px;height:240px;position:relative;z-index:2;"></div>
      </div>
    </div>

    <div id="dc-chat-stage" style="display:flex;flex-direction:column;min-height:0;padding:8px 0 4px;">
      <div id="dc-messages" class="aria-chat-stream"></div>

      <div class="dc-bottom-dock">
        <div id="dc-interim-pill" class="dc-interim-pill">
          <span style="width:8px;height:8px;border-radius:50%;background:#3b82f6;"></span>
          <span id="dc-interim-text"></span>
        </div>

        <div id="dc-action-row" class="dc-action-row">
          <button type="button" id="btn-dc-start-mic" class="dc-idle-mic-btn" title="点击开始说话" aria-label="点击开始说话">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="8.5" y="2.5" width="7" height="11.5" rx="3.5" fill="currentColor" />
              <path d="M5.5 10.5v1a6.5 6.5 0 0 0 13 0v-1" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
              <path d="M12 18v3.2M8.8 21.2h6.4" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
            </svg>
          </button>

          <div id="dc-voice-trio" class="dc-voice-trio">
            <button type="button" id="btn-dc-cancel-voice" class="dc-voice-cancel-btn">取消</button>
            <button type="button" id="btn-dc-mic-orb" class="dc-voice-mic-orb listening" title="点击暂停或继续收音" aria-label="语音收音控制">
              <span class="dc-wave-bars" aria-hidden="true">
                <span></span><span></span><span></span><span></span><span></span>
              </span>
            </button>
            <button type="button" id="btn-dc-voice-send" class="dc-voice-send-btn">发送</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
  `);
})();
