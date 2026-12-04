(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<!-- ==================== 3.9 全真模考 · 选择模考题目 (#view-mock-topics) ==================== -->
<section id="view-mock-topics" class="spk-view">
  <div class="topbar">
    <div class="topbar-left">
      <button type="button" class="btn-back-circle" data-nav="home" aria-label="返回"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
      <span class="page-title">选择模考题目</span>
    </div>
    <div style="display:flex;align-items:center;gap:12px;">
      <button type="button" id="btn-mock-history" class="pill-outline-btn">
        <span class="home-mine-icon-badge" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><rect x="4" y="3" width="16" height="18" rx="4" fill="#3563D8"/><path d="M8 9H16M8 13H16M8 17H12" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>
        </span>
        模考记录
      </button>
      <button type="button" id="btn-mock-random-enter" class="dse-btn-primary">随机模考</button>
    </div>
  </div>

  <div class="topics-filter-bar">
    <div class="topics-filter-group">
      <button type="button" class="tag-chip-btn active" data-mock-cat="全部">全部话题</button>
      <button type="button" class="tag-chip-btn" data-mock-cat="校园成长">校园成长</button>
      <button type="button" class="tag-chip-btn" data-mock-cat="职场经济">职场经济</button>
      <button type="button" class="tag-chip-btn" data-mock-cat="科技媒介">科技媒介</button>
      <button type="button" class="tag-chip-btn" data-mock-cat="生活饮食">生活饮食</button>
      <button type="button" class="tag-chip-btn" data-mock-cat="文化旅游">文化旅游</button>
      <button type="button" class="tag-chip-btn" data-mock-cat="社会环保">社会环保</button>
    </div>
    <div class="topics-filter-right">
      <div class="topics-filter-group">
        <button type="button" class="tag-chip-btn active" data-mock-year="全部">全部年份</button>
        <button type="button" class="tag-chip-btn" data-mock-year="2025">2025</button>
        <button type="button" class="tag-chip-btn" data-mock-year="2024">2024</button>
        <button type="button" class="tag-chip-btn" data-mock-year="2023">2023</button>
        <button type="button" class="tag-chip-btn" data-mock-year="2019-2016">19–16</button>
        <button type="button" class="tag-chip-btn" data-mock-year="2015-2012">15–12</button>
      </div>
    </div>
  </div>

  <div id="mock-topics-grid" class="dse-papers-grid"></div>
</section>

<!-- ==================== 4. 全真四阶段 DSE 模考大厅 (#view-mock-lobby) ==================== -->
<section id="view-mock-lobby" class="spk-view">
  <div class="topbar">
    <div class="topbar-left">
      <button type="button" class="btn-back-circle" data-nav="mock-topics" aria-label="返回"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
      <span class="page-title">全真 DSE 模考</span>
    </div>
    <div></div>
  </div>

  <div class="mock-lobby-grid">
    <!-- 居中模考配置控制台 -->
    <div class="mock-config-shell">
      <div class="mock-left-panel">
        <div class="sam-profile-card">
          <img class="sam-av" src="assets/avatars/examiner_sam.jpg" alt="考官Sam" />
          <div style="min-width:0;">
            <div style="font-size:24px;font-weight:700;color:#2c2d2f;">HKEAA 认证主考官 Sam</div>
          </div>
        </div>

        <div class="mock-cfg-group">
          <div class="mock-cfg-head">
            <span>01 · 考场计时节奏</span>
          </div>
          <div class="dse-seg-grid">
            <button type="button" class="dse-opt-pill active" data-mock-pacing="standard">
              <span>标准实战</span>
              <span class="opt-sub-txt">2' + 4' + 1'</span>
            </button>
            <button type="button" class="dse-opt-pill" data-mock-pacing="authentic">
              <span>1:1 真考场</span>
              <span class="opt-sub-txt">10' + 8' + 1'</span>
            </button>
          </div>
        </div>

        <div class="mock-cfg-group">
          <div class="mock-cfg-head">
            <span>02 · 同组 AI 考生风格</span>
          </div>
          <div class="dse-seg-grid three">
            <button type="button" class="dse-opt-pill active" data-mock-style="balanced">
              <span>均衡友好</span>
              <span class="opt-sub-txt">轮流协作</span>
            </button>
            <button type="button" class="dse-opt-pill" data-mock-style="domineering">
              <span>抢话压迫</span>
              <span class="opt-sub-txt">高压抗干扰</span>
            </button>
            <button type="button" class="dse-opt-pill" data-mock-style="top">
              <span>冲星尖子</span>
              <span class="opt-sub-txt">5** 高手过招</span>
            </button>
          </div>
        </div>

        <div style="margin-top:6px;">
          <button type="button" id="btn-start-mock-exam" class="cta-grad-btn" style="width:100%;height:68px;padding:0 28px;font-size:22px;border-radius:999px;">
            领取考卷，进入备试室开考 →
          </button>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- ==================== 4.5 全真 DSE 模考记录页 (#view-mock-history) ==================== -->
<section id="view-mock-history" class="spk-view">
  <div class="topbar">
    <div class="topbar-left">
      <button type="button" class="btn-back-circle" id="btn-back-from-mock-history" data-nav="mock-topics" aria-label="返回"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
      <span class="page-title">全真模考记录</span>
    </div>
    <div style="display:flex;align-items:center;gap:12px;flex-shrink:0;">
      <div class="dh-mode-switch" id="mock-hist-filters">
        <button type="button" class="dh-filter-pill active" data-mock-hist-filter="all">全部记录</button>
        <button type="button" class="dh-filter-pill" data-mock-hist-filter="star">Level 5+</button>
        <button type="button" class="dh-filter-pill" data-mock-hist-filter="authentic">1:1 真考场</button>
      </div>
    </div>
  </div>

  <div id="mock-hist-kpi-grid" class="mock-hist-kpi-grid"></div>

  <div class="dh-records-pane">
    <div class="dh-list-toolbar">
      <div class="dh-list-meta">
        <span id="mock-hist-count" style="font-size:22px;font-weight:700;color:#1e293b;">共 0 场模考成绩</span>
        <span class="dh-list-hint" style="font-size:18px;">点击卡片查看完整 HKEAA 28 分制官方成绩单与逐句升档建议</span>
      </div>
    </div>
    <div id="mock-hist-list-body" class="dh-dse-list-grid"></div>
  </div>
</section>

<!-- ==================== 5. 沉浸式四阶段模考考场 (#view-mock-exam) ==================== -->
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
      <span id="mock-live-clock" class="dse-exam-clock">02:00</span>
      <button type="button" id="btn-mock-top-next" class="dse-btn-primary">下一步 →</button>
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
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <div style="font-size:22px;font-weight:700;color:#1e2430;">备试室关键词笔记卡</div>
          <button type="button" id="btn-mp-ai-hint" class="dse-btn-secondary" style="height:38px;font-size:14.5px;padding:0 16px;">✨ AI 提炼关键词</button>
        </div>
        <div style="font-size:14.5px;color:#526075;background:#f5f9ff;padding:11px 16px;border-radius:14px;border:1px solid #e4efff;line-height:1.5;">
          记下 4 条讨论要点关键词与高分搭配（可带入 Part A；进入 Part B 后将自动收起）。
        </div>
        <textarea id="mp-note-input" class="dse-note-pad" style="flex:1;font-size:17px;line-height:1.65;" placeholder="例如：&#10;• Bullet 1: time pressure / uneven tutoring -> AI helpful&#10;• Bullet 2: transparent guidelines > strict ban&#10;• Collocations: strike a practical balance / feasible pilot scheme..."></textarea>
        <button type="button" id="btn-mp-enter-pa" class="cta-grad-btn" style="width:100%;height:58px;font-size:20px;padding:0 24px;border-radius:999px;">我已备考完毕，进入 Part A 考场 →</button>
      </div>
    </div>
  </div>

  <!-- 阶段 2：Part A 四人小组正式考场（考官静默评分） -->
  <div id="mock-stage-parta" class="dse-pa-grid" style="display:none;">
    <div class="dse-wb-shell">
      <div class="dse-paper-sheet">
        <div style="display:flex;align-items:center;gap:12px;padding:12px 16px;border-radius:18px;background:linear-gradient(135deg,#fff8eb 0%,#ffecc9 100%);border:1px solid #fae0b2;">
          <img src="assets/avatars/examiner_sam.jpg" alt="考官Sam" style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid #fff;" />
          <div style="font-size:14.5px;color:#5b421f;"><strong>主考官 Sam</strong><br/>Part A 静默观察打分中（全程不干预）</div>
        </div>
        <div style="font-size:16px;font-weight:700;color:#1e2430;margin-top:2px;">讨论议纲覆盖进度</div>
        <div id="mpa-bullets-ref" style="display:flex;flex-direction:column;gap:8px;"></div>
        <div style="font-size:15.5px;font-weight:700;color:#1e2430;margin-top:4px;">我的备考关键词笔记</div>
        <div id="mpa-note-preview" style="flex:1;background:#f6f9ff;border:1px solid #e4efff;border-radius:16px;padding:14px 16px;font-size:15.5px;line-height:1.6;white-space:pre-wrap;overflow-y:auto;color:#334155;"></div>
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

          <div id="mpa-action-row" class="dc-action-row">
            <button type="button" id="btn-mpa-start-mic" class="dc-idle-mic-btn" title="点击开始说话" aria-label="点击开始说话">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="8.5" y="2.5" width="7" height="11.5" rx="3.5" fill="currentColor" />
                <path d="M5.5 10.5v1a6.5 6.5 0 0 0 13 0v-1" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
                <path d="M12 18v3.2M8.8 21.2h6.4" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
              </svg>
            </button>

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
  <div id="mock-stage-partb" class="dse-mpb-stage" style="display:none;">
    <div style="display:flex;align-items:center;gap:14px;background:rgba(255,255,255,.94);padding:10px 22px;border-radius:999px;border:1.5px solid #fff;box-shadow:0 8px 22px rgba(72,104,168,.10);">
      <img src="assets/avatars/examiner_sam.jpg" alt="Sam" style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid #fff;" />
      <span style="font-size:17.5px;font-weight:700;color:#1e2430;">主考官 Sam 结合 Part A 讨论面向 Candidate A (你) 即席提问 · 已收起笔记卡</span>
    </div>

    <div class="dse-wb-shell" style="width:100%;max-width:1160px;">
      <div class="dse-mpb-card">
        <div style="font-size:14.5px;font-weight:700;color:#6d28d9;margin-bottom:12px;">PART B · INDIVIDUAL RESPONSE (1 MINUTE)</div>
        <div id="mpb-assess-bar" class="dse-pb-assess-bar" style="display:none;">
          <span id="mpb-assess-badge" class="dse-pb-assess-badge"></span>
          <span id="mpb-assess-reason" class="dse-pb-assess-reason"></span>
        </div>
        <div id="mpb-question-text" style="font-size:28px;font-weight:700;color:#1e2430;line-height:1.45;"></div>
        <div id="mpb-follow-notice" style="margin-top:14px;font-size:16px;color:#526075;font-weight:500;"></div>
        <div style="margin-top:18px;">
          <button type="button" id="btn-mpb-replay" class="dse-btn-secondary">🔊 重听考官原音</button>
        </div>
      </div>
    </div>

    <div id="mpb-input-controls" class="dc-bottom-dock" style="width:100%;max-width:980px;">
      <div id="mpb-interim-pill" class="dc-interim-pill">
        <span style="width:8px;height:8px;border-radius:50%;background:#3b82f6;"></span>
        <span id="mpb-interim-text"></span>
      </div>

      <div id="mpb-action-row" class="dc-action-row">
        <button type="button" id="btn-mpb-start-mic" class="dc-idle-mic-btn" title="点击开始说话" aria-label="点击开始说话">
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

<!-- ==================== 6. 全真 DSE 模考评分报告页 (#view-mock-report) ==================== -->
<section id="view-mock-report" class="spk-view">
  <div class="topbar">
    <div class="topbar-left">
      <button type="button" class="btn-back-circle" id="btn-back-from-mock-report" aria-label="返回"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
      <span class="page-title">HKDSE Paper 4 官方模考成绩单</span>
    </div>
    <button type="button" class="cta-grad-btn" id="btn-mr-return" style="padding:12px 32px;font-size:18px;">返回模考大厅</button>
  </div>
  <div id="mock-report-body" class="dse-rpt-scroll"></div>
</section>
  `);
})();
