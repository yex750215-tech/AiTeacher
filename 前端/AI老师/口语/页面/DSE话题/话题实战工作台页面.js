/**
 * AI 口语 - HKDSE 双模实战工作台页面 (前端/AI老师/口语/页面/DSE话题/话题实战工作台页面.js)
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<section id="view-topic-chat" class="spk-view">
  <div class="topbar">
    <div class="topbar-left">
      <button type="button" class="btn-back-circle" data-nav="topics" aria-label="返回"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
      <span id="tc-paper-title" class="page-title" style="font-size:34px;">HKDSE Paper 4</span>
      <span id="tc-mode-badge" class="dse-mode-badge blue">Part A</span>
    </div>
    <div style="display:flex;align-items:center;gap:12px;">
      <button type="button" id="btn-pa-finish-eval" class="dse-btn-primary">结束练习</button>
    </div>
  </div>

  <!-- A. Part A 四人小组互动专项工作台 -->
  <div id="tc-stage-parta" class="dse-pa-grid">
    <div class="dse-wb-shell">
      <div class="dse-paper-sheet">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-shrink:0;">
          <div class="dse-sub-tabs">
            <button type="button" class="dse-sub-tab active" data-pa-left-tab="paper">考卷资料</button>
            <button type="button" class="dse-sub-tab" data-pa-left-tab="notes">笔记与 AI 备考</button>
          </div>
          <button type="button" id="btn-pa-ai-hint" class="dse-btn-secondary" style="display:none;height:44px;font-size:17.5px;padding:0 18px;">✨ AI 破题</button>
        </div>

        <div id="pa-tab-paper" style="display:flex;flex-direction:column;gap:12px;min-height:0;flex:1;">
          <div id="pa-stimulus-title" class="dse-paper-sheet-title"></div>
          <div id="pa-stimulus-body" class="dse-paper-sheet-body"></div>
          <div id="pa-task-prompt" style="font-size:20px;font-weight:700;color:#1e2430;line-height:1.42;"></div>
          <div id="pa-bullets-list" class="dse-bullets-wrap"></div>
        </div>

        <div id="pa-tab-notes" style="display:none;flex-direction:column;gap:14px;min-height:0;flex:1;">
          <textarea id="pa-prep-textarea" class="dse-note-pad" style="flex:0.42;" placeholder="只记关键词、例子与加分搭配，切忌整句照读（点击下方 AI 搭配芯片可一键填入笔记）..."></textarea>
          <div id="pa-prep-guide-box" class="dse-prep-guide-box" style="flex:0.58;overflow-y:auto;"></div>
        </div>
      </div>
    </div>

    <div class="dse-wb-shell">
      <div class="dse-pa-chat-desk">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-shrink:0;flex-wrap:wrap;">
          <div class="dse-sub-tabs" id="pa-style-pills">
            <button type="button" class="dse-sub-tab active" data-pa-style="balanced">均衡组</button>
            <button type="button" class="dse-sub-tab" data-pa-style="domineering">抢话组</button>
            <button type="button" class="dse-sub-tab" data-pa-style="top">冲星组</button>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <span id="pa-progress-pill" class="dse-pa-progress-pill" style="display:none;"></span>
            <button type="button" id="btn-pa-toggle-coach" class="dse-coach-toggle active" title="开启或关闭 AI 接话提示与中文大意">💡 接话提示</button>
          </div>
        </div>

        <div id="pa-seats-bar" class="dse-seats-bar"></div>
        <div id="pa-chat-stream" class="dse-chat-stream"></div>
        <div id="pa-coach-bar" class="dse-pa-coach-bar" style="display:none;"></div>

        <div id="pa-input-controls" class="dc-bottom-dock">
          <div id="pa-interim-pill" class="dc-interim-pill">
            <span style="width:8px;height:8px;border-radius:50%;background:#3b82f6;"></span>
            <span id="pa-interim-text"></span>
          </div>

          <div id="pa-action-row" class="dc-action-row" style="gap:16px;">
            <button type="button" id="btn-pa-start-mic" class="dc-idle-mic-btn" title="点击开始说话" aria-label="点击开始说话">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="8.5" y="2.5" width="7" height="11.5" rx="3.5" fill="currentColor" />
                <path d="M5.5 10.5v1a6.5 6.5 0 0 0 13 0v-1" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
                <path d="M12 18v3.2M8.8 21.2h6.4" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
              </svg>
            </button>

            <button type="button" id="btn-pa-pass-turn" class="dse-pass-turn-btn" style="display:none;" title="暂不插话，听下一位同学继续讨论">先听同伴继续</button>

            <div id="pa-voice-trio" class="dc-voice-trio">
              <button type="button" id="btn-pa-cancel-voice" class="dc-voice-cancel-btn">取消</button>
              <button type="button" id="btn-pa-mic-orb" class="dc-voice-mic-orb listening" title="点击暂停或继续收音" aria-label="语音收音控制">
                <span class="dc-wave-bars" aria-hidden="true">
                  <span></span><span></span><span></span><span></span><span></span>
                </span>
              </button>
              <button type="button" id="btn-pa-voice-send" class="dc-voice-send-btn">发送</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- B. Part B 1 分钟个人短讲精准突破台 -->
  <div id="tc-stage-partb" class="dse-pb-stage" style="display:none;">
    <div class="dse-wb-shell">
      <div class="dse-pb-left">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
          <div id="pb-q-switcher" style="display:flex;gap:8px;flex-wrap:wrap;flex:1;"></div>
          <button type="button" id="btn-pb-replay-q" class="dse-spk-circle-btn" title="重听考官提问" aria-label="重听考官提问">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M11 5.2L6.6 8.8H3.8a1.3 1.3 0 0 0-1.3 1.3v3.8a1.3 1.3 0 0 0 1.3 1.3h2.8L11 18.8a.9.9 0 0 0 1.5-.7V5.9a.9.9 0 0 0-1.5-.7z" fill="currentColor"/>
              <path d="M15.8 8.7a4.8 4.8 0 0 1 0 6.6" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
              <path d="M18.6 6a8.6 8.6 0 0 1 0 12" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
        <div id="pb-assess-banner" class="dse-pb-assess-bar left" style="display:none;">
          <span id="pb-assess-badge" class="dse-pb-assess-badge"></span>
          <span id="pb-assess-reason" class="dse-pb-assess-reason"></span>
        </div>
        <div style="background:#f6f9ff;border-radius:20px;padding:24px 26px;border:1px solid #e4efff;">
          <div id="pb-question-en" style="font-size:22px;font-weight:600;color:#1e2430;line-height:1.45;"></div>
          <div id="pb-question-zh" style="font-size:20px;color:#526075;margin-top:12px;line-height:1.5;"></div>
        </div>
      </div>
    </div>

    <div class="dse-wb-shell">
      <div class="dse-pb-right">
        <div id="pb-result-pane" class="dse-pb-stream"></div>

        <div class="dse-pb-clock-box">
          <div id="pb-clock-display" class="dse-clock-num">01:00</div>
          <div style="flex:1;">
            <div id="pb-zone-label" style="font-size:19.5px;font-weight:700;color:#1e293b;">准备开口（真实 Part B 无笔记准备时间）</div>
            <div class="dse-pb-track"><div id="pb-progress-fill" class="dse-pb-fill"></div></div>
          </div>
        </div>

        <div id="pb-input-controls" class="dc-bottom-dock">
          <div id="pb-interim-pill" class="dc-interim-pill">
            <span style="width:8px;height:8px;border-radius:50%;background:#3b82f6;"></span>
            <span id="pb-interim-text"></span>
          </div>

          <div id="pb-action-row" class="dc-action-row">
            <button type="button" id="btn-pb-start-mic" class="dc-idle-mic-btn" title="开启 60 秒倒计时并收音" aria-label="开启 60 秒倒计时并收音">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="8.5" y="2.5" width="7" height="11.5" rx="3.5" fill="currentColor" />
                <path d="M5.5 10.5v1a6.5 6.5 0 0 0 13 0v-1" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
                <path d="M12 18v3.2M8.8 21.2h6.4" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
              </svg>
            </button>

            <div id="pb-voice-trio" class="dc-voice-trio">
              <button type="button" id="btn-pb-cancel-voice" class="dc-voice-cancel-btn">取消</button>
              <button type="button" id="btn-pb-mic-orb" class="dc-voice-mic-orb listening" title="点击暂停或继续收音" aria-label="语音收音控制">
                <span class="dc-wave-bars" aria-hidden="true">
                  <span></span><span></span><span></span><span></span><span></span>
                </span>
              </button>
              <button type="button" id="btn-pb-voice-send" class="dc-voice-send-btn">发送</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
  `);
})();
