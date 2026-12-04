(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<!-- ==================== 7. 每日随口练大厅 (#view-daily-lobby) ==================== -->
<section id="view-daily-lobby" class="spk-view daily-sky-bg">
  <div class="daily-topbar">
    <button type="button" class="btn-back-circle" data-nav="home" aria-label="返回"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
    <span class="daily-topbar-title">每日随口练</span>
    <div style="display:flex;align-items:center;gap:12px;">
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

<!-- ==================== 8. 选择对话情景页 (#view-daily-topics) ==================== -->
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

<!-- ==================== 9. AI 口语互动对话页 (#view-daily-chat) ==================== -->
<section id="view-daily-chat" class="spk-view daily-sky-bg">
  <div class="daily-topbar">
    <div style="display:flex;align-items:center;gap:16px;">
      <button type="button" class="btn-back-circle" id="btn-back-from-chat" aria-label="返回"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
      <span id="dc-title" class="page-title" style="font-size:30px;">每日随口练</span>
      <span id="dc-diff-badge" style="padding:6px 16px;border-radius:999px;background:rgba(255,255,255,.92);color:#2563eb;font-size:17px;font-weight:700;box-shadow:0 4px 12px rgba(72,104,168,.08);">初级</span>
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

<!-- ==================== 10. 同声传译页面 (#view-daily-interpret) ==================== -->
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

<!-- ==================== 11. 每日随口练 · 我的对话报告列表 (#view-daily-history) ==================== -->
<section id="view-daily-history" class="spk-view daily-sky-bg">
  <div class="dh-clean-topbar">
    <div class="dh-top-left">
      <button type="button" class="btn-back-circle" id="btn-back-from-history" aria-label="返回" title="返回上一页">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>
      </button>
      <span class="dh-clean-title">我的对话报告</span>
      <span class="dh-year-pill">近 1 年学习档案</span>
    </div>
    <div class="dh-top-right">
      <div class="dh-mode-switch" id="dh-mode-filters">
        <button type="button" class="dh-filter-pill active" data-dh-filter="all">全部报告</button>
        <button type="button" class="dh-filter-pill" data-dh-filter="scene">情景演练</button>
        <button type="button" class="dh-filter-pill" data-dh-filter="free">自由对话</button>
        <button type="button" class="dh-filter-pill" data-dh-filter="teach">教学引导</button>
        <button type="button" class="dh-filter-pill" data-dh-filter="interpret">同声传译</button>
      </div>
      <button type="button" class="dh-new-btn" id="btn-dh-new-chat">
        <span>+</span>
        <span>开启口语练习</span>
      </button>
    </div>
  </div>

  <div class="dh-workspace">
    <aside class="dh-insights-col" id="dh-insights-col"></aside>
    <div class="dh-records-pane">
      <div class="dh-list-toolbar">
        <div class="dh-list-meta">
          <span id="dh-list-count">共 0 份报告</span>
          <span class="dh-list-hint">点击卡片查看逐句回放与 AI 精批解析</span>
        </div>
        <div class="dh-sort-group" id="dh-sort-group">
          <button type="button" class="dh-sort-btn active" data-dh-sort="newest">最新时间</button>
          <button type="button" class="dh-sort-btn" data-dh-sort="score">综合高分</button>
          <button type="button" class="dh-sort-btn" data-dh-sort="issues">待复盘优先</button>
        </div>
      </div>
      <div id="history-list-body"></div>
    </div>
  </div>
</section>

<!-- ==================== 12. 每日随口练 · 对话报告详情 (#view-daily-report-detail) ==================== -->
<section id="view-daily-report-detail" class="spk-view daily-sky-bg">
  <div class="dr-detail-topbar">
    <button type="button" class="btn-back-circle" id="btn-back-from-report-detail" aria-label="返回报告列表" title="返回我的对话报告">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>
    </button>
    <div class="dr-head-aria" id="dr-head-aria"></div>
    <div class="dr-detail-banner" id="dr-head-banner">
      你此次练习对话用时 <strong class="dr-hl-blue">11</strong> 秒，开口 <strong class="dr-hl-red">1</strong> 次，说出了 <strong class="dr-hl-red">4</strong> 个不同的单词
    </div>
  </div>

  <div class="dr-split-sheet">
    <div class="dr-chat-replay" id="dr-chat-replay"></div>

    <div class="dr-inspector-pane">
      <div class="dr-tabs-bar" role="tablist" aria-label="报告优化维度">
        <button type="button" class="dr-tab-btn active" id="dr-tab-pron" data-drtab="pron">发音优化</button>
        <button type="button" class="dr-tab-btn" id="dr-tab-grammar" data-drtab="grammar">语法优化</button>
      </div>
      <div class="dr-tab-body" id="dr-tab-body"></div>
    </div>
  </div>
</section>
  `);
})();
