/**
 * AI 口语 - 沉浸式四阶段模考考场页面 (前端/AI老师/口语/页面/DSE模考/模考考场页面.js)
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<section id="view-mock-exam" class="spk-view">
  <div class="topbar" style="margin-bottom:18px;">
    <div class="topbar-left">
      <button type="button" class="btn-back-circle" id="btn-exit-mock-exam" data-nav="mock-lobby" aria-label="退出模考"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
      <div class="dse-exam-steps">
        <span class="dse-step-tag active" data-mock-step="0">① 备考笔记</span>
        <span class="dse-step-tag" data-mock-step="1">② Part A 讨论</span>
        <span class="dse-step-tag" data-mock-step="2">③ Part B 短讲</span>
        <span class="dse-step-tag" data-mock-step="3">④ 官方成绩</span>
      </div>
    </div>
    <div style="display:flex;align-items:center;gap:14px;">
      <span id="mock-live-clock" class="dse-exam-clock">10:00</span>
      <button type="button" id="btn-mock-top-next" class="dse-btn-primary">下一步</button>
    </div>
  </div>

  <!-- 阶段 1：备试室 (Reading Stimulus + Note Card) -->
  <div id="mock-stage-prep" class="dse-prep-grid">
    <div class="dse-wb-shell">
      <div class="dse-paper-sheet">
        <div id="mp-paper-code" class="dse-paper-sheet-meta"></div>
        <div id="mp-paper-title" class="dse-paper-sheet-title" style="font-size:23px;"></div>
        <div id="mp-paper-body" class="dse-paper-sheet-body" style="font-size:17px;"></div>
        <div id="mp-paper-task" style="font-size:16.5px;font-weight:700;color:#1e2430;"></div>
        <div id="mp-paper-bullets" style="display:flex;flex-direction:column;gap:8px;font-size:16px;color:#1e293b;background:#f5f9ff;padding:15px 18px;border-radius:16px;border:1px solid #e4efff;"></div>
      </div>
    </div>
    <div class="dse-wb-shell">
      <div class="dse-pa-chat-desk" style="padding:24px 26px;">
        <div style="font-size:22px;font-weight:700;color:#1e2430;">关键词笔记卡</div>
        <textarea id="mp-note-input" class="dse-note-pad" style="flex:1;font-size:17px;line-height:1.65;" placeholder="例如：&#10;• Bullet 1: time pressure / uneven tutoring -> AI helpful&#10;• Bullet 2: transparent guidelines > strict ban&#10;• Collocations: strike a practical balance / feasible pilot scheme..."></textarea>
        <button type="button" id="btn-mp-enter-pa" class="cta-grad-btn" style="width:100%;height:58px;font-size:20px;padding:0 24px;border-radius:999px;">我已备考完毕，进入 Part A 考场</button>
      </div>
    </div>
  </div>

  <!-- 阶段 2：Part A 四人小组正式考场（考官静默评分） -->
  <div id="mock-stage-parta" class="dse-pa-grid" style="display:none;">
    <div class="dse-wb-shell">
      <div class="dse-paper-sheet">
        <div style="display:flex;align-items:center;gap:12px;padding:12px 16px;border-radius:18px;background:linear-gradient(135deg,#fff8eb 0%,#ffecc9 100%);border:1px solid #fae0b2;">
          <img src="资源/头像/考官山姆.jpg" alt="考官Sam" style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid #fff;" />
          <div style="font-size:16px;color:#5b421f;"><strong>主考官 Sam</strong><br/>Part A 静默观察打分中（全程不干预）</div>
        </div>
        <div style="font-size:17px;font-weight:700;color:#1e2430;margin-top:2px;">讨论议纲覆盖进度</div>
        <div id="mpa-bullets-ref" style="display:flex;flex-direction:column;gap:8px;"></div>
        <div style="font-size:17px;font-weight:700;color:#1e2430;margin-top:4px;">我的备考关键词笔记</div>
        <div id="mpa-note-preview" style="flex:1;background:#f6f9ff;border:1px solid #e4efff;border-radius:16px;padding:14px 16px;font-size:16.5px;line-height:1.6;white-space:pre-wrap;overflow-y:auto;color:#334155;"></div>
      </div>
    </div>

    <div class="dse-wb-shell">
      <div class="dse-pa-chat-desk">
        <div id="mpa-seats-strip" class="dse-seats-bar"></div>
        <div id="mpa-chat-stream" class="dse-chat-stream"></div>
        <div id="mpa-input-controls" class="dc-bottom-dock">
          <div id="mpa-interim-pill" class="dc-interim-pill">
            <span style="width:8px;height:8px;border-radius:50%;background:#3b82f6;"></span>
            <span id="mpa-interim-text"></span>
          </div>

          <div id="mpa-action-row" class="dc-action-row" style="gap:16px;">
            <button type="button" id="btn-mpa-start-mic" class="dc-idle-mic-btn" title="点击开始说话" aria-label="点击开始说话">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="8.5" y="2.5" width="7" height="11.5" rx="3.5" fill="currentColor" />
                <path d="M5.5 10.5v1a6.5 6.5 0 0 0 13 0v-1" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
                <path d="M12 18v3.2M8.8 21.2h6.4" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
              </svg>
            </button>

            <button type="button" id="btn-mpa-pass-turn" class="dse-pass-turn-btn" style="display:none;" title="暂不插话，听下一位同学继续讨论">先听同伴继续</button>

            <div id="mpa-voice-trio" class="dc-voice-trio">
              <button type="button" id="btn-mpa-cancel-voice" class="dc-voice-cancel-btn">取消</button>
              <button type="button" id="btn-mpa-mic-orb" class="dc-voice-mic-orb listening" title="点击暂停或继续收音" aria-label="语音收音控制">
                <span class="dc-wave-bars" aria-hidden="true">
                  <span></span><span></span><span></span><span></span><span></span>
                </span>
              </button>
              <button type="button" id="btn-mpa-voice-send" class="dc-voice-send-btn">发送</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- 阶段 3：Part B 1 分钟零备考个人短讲 -->
  <!-- 阶段 3：Part B 1 分钟个人即席短讲（独立防偷看模式） -->
  <div id="mock-stage-partb" class="dse-mpb-stage dse-mpb-arena" style="display:none;">
    <div class="dse-wb-shell dse-mpb-arena-shell">
      <div class="dse-mpb-card">
        <div class="dse-mpb-examiner-bar">
          <div class="dse-mpb-examiner-left">
            <img class="dse-mpb-sam-av" src="资源/头像/考官山姆.jpg" alt="Sam" />
            <div style="min-width:0;text-align:left;">
              <div class="dse-mpb-sam-title">主考官 Sam · Part B 一对一即时提问</div>
              <div class="dse-mpb-sam-sub">结合你方才 Part A 表现动态定档出题，备试室笔记卡已按考规收起</div>
            </div>
          </div>
        </div>

        <div class="dse-mpb-prompt-zone">
          <div class="dse-mpb-question-wrap">
            <div id="mpb-question-text" class="dse-mpb-question-text"></div>
          </div>

          <div class="dse-mpb-meta-row">
            <div id="mpb-follow-notice" class="dse-mpb-notice-pill" style="display:none;"></div>
            <button type="button" id="btn-mpb-replay" class="dse-btn-secondary dse-mpb-replay-btn" title="重听提问（考官将判定未听懂并换出更简单题目）">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M11 5.2L6.6 8.8H3.8a1.3 1.3 0 0 0-1.3 1.3v3.8a1.3 1.3 0 0 0 1.3 1.3h2.8L11 18.8a.9.9 0 0 0 1.5-.7V5.9a.9.9 0 0 0-1.5-.7z" fill="currentColor"/>
                <path d="M15.8 8.7a4.8 4.8 0 0 1 0 6.6" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
                <path d="M18.6 6a8.6 8.6 0 0 1 0 12" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
              </svg>
              <span>重听考官原音</span>
            </button>
          </div>
        </div>

        <div class="dse-mpb-dock">
          <div id="mpb-input-controls" class="dc-bottom-dock" style="width:100%;max-width:960px;">
            <div id="mpb-interim-pill" class="dc-interim-pill">
              <span style="width:8px;height:8px;border-radius:50%;background:#3b82f6;"></span>
              <span id="mpb-interim-text"></span>
            </div>

            <div id="mpb-action-row" class="dc-action-row">
              <button type="button" id="btn-mpb-start-mic" class="dc-idle-mic-btn" title="开启 60 秒倒计时并收音" aria-label="开启 60 秒倒计时并收音">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="8.5" y="2.5" width="7" height="11.5" rx="3.5" fill="currentColor" />
                  <path d="M5.5 10.5v1a6.5 6.5 0 0 0 13 0v-1" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
                  <path d="M12 18v3.2M8.8 21.2h6.4" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
                </svg>
              </button>

              <div id="mpb-voice-trio" class="dc-voice-trio">
                <button type="button" id="btn-mpb-cancel-voice" class="dc-voice-cancel-btn">取消</button>
                <button type="button" id="btn-mpb-mic-orb" class="dc-voice-mic-orb listening" title="点击暂停或继续收音" aria-label="语音收音控制">
                  <span class="dc-wave-bars" aria-hidden="true">
                    <span></span><span></span><span></span><span></span><span></span>
                  </span>
                </button>
                <button type="button" id="btn-mpb-voice-send" class="dc-voice-send-btn">交卷评分</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- 阶段 4：评核加载界面 -->
  <div id="mock-stage-grading" class="dse-mpb-stage" style="display:none;">
    <div class="dse-wb-shell" style="padding:16px;">
      <div style="background:rgba(255,255,255,.97);border-radius:26px;padding:48px 68px;text-align:center;">
        <div style="font-size:26px;font-weight:700;color:#1d3458;">考官 Sam 正在按 HKDSE Paper 4 官方四维标准评分 (/28)...</div>
        <div style="font-size:17px;color:#526075;margin-top:10px;">正在综合复盘 Part A 小组互动表现与 Part B 个人短讲表达升格</div>
      </div>
    </div>
  </div>
</section>
  `);
})();
