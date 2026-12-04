/**
 * 视图 1（首页风格 DSE 精读大厅 #view-hub）& 视图 2（真题与专题语篇库 #view-library）
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;

  const BACK_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';
  const ARROW_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';

  screen.insertAdjacentHTML('beforeend', `
<!-- ==================== 1. DSE 阅读精读大厅 (#view-hub) ==================== -->
<section id="view-hub" class="rd-view active">
  <div class="rd-topbar">
    <div class="rd-topbar-left">
      <button type="button" class="rd-btn-back" id="btn-back-english" title="返回英语页面" aria-label="返回英语页面">
        ${BACK_SVG}
      </button>
      <div>
        <div style="display:flex;align-items:center;gap:12px;">
          <span class="rd-page-title">HKDSE 阅读精读 · 语篇工坊</span>
          <span class="rd-badge-pill">Paper 1 · Reading 20%</span>
          <span class="rd-badge-pill purple">Part A / B1 / B2 全覆盖</span>
        </div>
        <div class="rd-page-sub">语篇拆解 · 长难句剥洋葱 · 考点证据溯源 · 防盲抄改写 · AI 苏格拉底伴读</div>
      </div>
    </div>
    <div class="rd-topbar-right">
      <div class="rd-ai-status" id="hub-ai-status"><span class="dot"></span>检测 AI 精读导师...</div>
      <button type="button" class="rd-pill-btn soft-amber" id="btn-open-vocab-top">📖 语境词库 <span id="hub-vocab-count">0</span></button>
      <button type="button" class="rd-pill-btn soft-blue" id="btn-open-report-top">📊 六维雷达 & B1/B2 选卷</button>
      <button type="button" class="rd-pill-btn purple" id="btn-open-ai-gen-top">✨ AI 定制精读</button>
    </div>
  </div>

  <div class="hub-grid">
    <!-- 左侧主区：Hero 横幅 + 四大首页同款玻璃矩阵 -->
    <div class="hub-left-col">
      <div class="glass-shell hub-hero-shell">
        <div class="hub-hero-inner">
          <div>
            <div class="hub-hero-kicker">⚡ 五步科学精读闭环 · 90秒掠读 → 全真刷题 → X-Ray精解 → 读以致写 → 能力归因</div>
            <div class="hub-hero-title">把每一篇 DSE 长文 <span>拆透骨架、锁定证据、读以致写</span></div>
            <div class="hub-hero-desc">
              全真模拟 HKEAA 行号试卷与 4 色荧光笔标注，独创“长难句剥洋葱解剖台”、证据句双向脉冲定位、AI 防盲抄阅卷官与同义改写对镜。
            </div>
            <div class="hub-hero-actions">
              <button type="button" class="rd-pill-btn primary" id="btn-quick-parta">📖 开始 Part A 必考精读</button>
              <button type="button" class="rd-pill-btn purple" id="btn-quick-partb2">🚀 冲刺 Part B2 5** 长文</button>
              <button type="button" class="rd-pill-btn" id="btn-open-strategy">🧭 考场抢分锦囊</button>
            </div>
          </div>
          <div class="hub-hero-stats">
            <div class="hub-stat-tile">
              <div class="hub-stat-val" id="stat-passages-done">0/10</div>
              <div class="hub-stat-lbl">精读篇目</div>
            </div>
            <div class="hub-stat-tile">
              <div class="hub-stat-val purple" id="stat-clauses-cracked">0</div>
              <div class="hub-stat-lbl">拆解长难句</div>
            </div>
            <div class="hub-stat-tile">
              <div class="hub-stat-val mint" id="stat-est-level">Lv 4</div>
              <div class="hub-stat-lbl">Paper 1 预估</div>
            </div>
          </div>
        </div>
      </div>

      <div class="hub-mode-grid">
        <!-- 入口 1：真题五步精读工坊 -->
        <div class="hub-mode-card theme-blue" id="card-mode-library">
          <div class="hub-mode-inner">
            <div class="hub-mode-top">
              <div>
                <span class="hub-mode-badge">Part A / B1 / B2 · 10 篇精注</span>
                <div class="hub-mode-title">真题五步精读工坊</div>
                <div class="hub-mode-desc">香港热点、双观点论坛与 B2 深度评论 · 行号试卷 · 4 色荧光笔 · 点词查词 · AI 苏格拉底伴读</div>
              </div>
              <div class="hub-mode-icon">
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
              </div>
            </div>
            <div class="hub-mode-foot">
              <div class="hub-mode-chips">
                <span class="hub-mini-chip">证据双向定位</span>
                <span class="hub-mini-chip">指代溯源</span>
                <span class="hub-mini-chip">AI 防盲抄批改</span>
              </div>
              <span class="hub-go-circle">${ARROW_SVG}</span>
            </div>
          </div>
        </div>

        <!-- 入口 2：长难句剥洋葱解剖实验室 -->
        <div class="hub-mode-card theme-purple" id="card-mode-syntax">
          <div class="hub-mode-inner">
            <div class="hub-mode-top">
              <div>
                <span class="hub-mode-badge">独家创新 · 专治 B2 噩梦长句</span>
                <div class="hub-mode-title">长难句剥洋葱实验室</div>
                <div class="hub-mode-desc">4 级互动剥离插入语与多重从句，瞬间露出 SVO 主干骨架 · 支持粘贴任意英文长句由 AI 现场拆解</div>
              </div>
              <div class="hub-mode-icon">
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
              </div>
            </div>
            <div class="hub-mode-foot">
              <div class="hub-mode-chips">
                <span class="hub-mini-chip">4层剥离动画</span>
                <span class="hub-mini-chip">AI 自由拆句</span>
                <span class="hub-mini-chip">5** 作文仿写</span>
              </div>
              <span class="hub-go-circle">${ARROW_SVG}</span>
            </div>
          </div>
        </div>

        <!-- 入口 3：五大 Paper 1 专项特训营 -->
        <div class="hub-mode-card theme-amber" id="card-mode-drills">
          <div class="hub-mode-inner">
            <div class="hub-mode-top">
              <div>
                <span class="hub-mode-badge">碎片 3 分钟 · 题型靶向提分</span>
                <div class="hub-mode-title">五大阅读专项特训营</div>
                <div class="hub-mode-desc">T/F/NG 扫雷局 · Cloze 词性变形炉 · 同义改写连连看 · 语境猜词侦探 · 语气与反讽识别舱</div>
              </div>
              <div class="hub-mode-icon">
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#ea580c" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
              </div>
            </div>
            <div class="hub-mode-foot">
              <div class="hub-mode-chips">
                <span class="hub-mini-chip">F vs NG 排雷</span>
                <span class="hub-mini-chip">词性变形</span>
                <span class="hub-mini-chip">精准态度词</span>
              </div>
              <span class="hub-go-circle">${ARROW_SVG}</span>
            </div>
          </div>
        </div>

        <!-- 入口 4：语境词库 & 同义替换闪卡 -->
        <div class="hub-mode-card theme-mint" id="card-mode-vocab">
          <div class="hub-mode-inner">
            <div class="hub-mode-top">
              <div>
                <span class="hub-mode-badge">语境记忆 · 同义替换词群</span>
                <div class="hub-mode-title">语境词库 & 翻转闪卡</div>
                <div class="hub-mode-desc">自动归档阅读中点击收藏的生词 + 预置 B2 冲星核心词群 · 原句复现 · 一键英/美音朗读与闪卡抽测</div>
              </div>
              <div class="hub-mode-icon">
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
              </div>
            </div>
            <div class="hub-mode-foot">
              <div class="hub-mode-chips">
                <span class="hub-mini-chip">DSE 同义替换</span>
                <span class="hub-mini-chip">词根解码</span>
                <span class="hub-mini-chip">SRS 翻转测</span>
              </div>
              <span class="hub-go-circle">${ARROW_SVG}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 右侧栏：AI 今日精读计划与精选推荐（首页「学习计划」同款玻璃质感） -->
    <div class="hub-right-col">
      <div class="glass-shell hub-side-shell">
        <div class="hub-side-inner">
          <div class="hub-side-head">
            <div class="hub-side-title">今日精读计划</div>
            <button type="button" class="rd-pill-btn soft-blue" style="height:38px;padding:0 15px;font-size:15px;" id="btn-hub-all-lib">全部 10+ 篇</button>
          </div>

          <div class="hub-prescription-box">
            <div class="hub-pres-head">
              <span>🤖 AI 精读导师今日建议</span>
              <span id="hub-weak-badge" style="font-size:13px;padding:2px 10px;border-radius:999px;background:#ffffff;color:#2563eb;">冲刺 Lv 5</span>
            </div>
            <div class="hub-pres-text" id="hub-pres-text">
              建议先花 90 秒完成 1 篇 Part A 骨架掠读，再开启「X-Ray 透视」攻克 1 篇 Part B2 反讽与长难句评论！
            </div>
          </div>

          <div class="hub-rec-list" id="hub-rec-list"></div>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- ==================== 2. 真题与专题语篇资源库 (#view-library) ==================== -->
<section id="view-library" class="rd-view">
  <div class="rd-topbar">
    <div class="rd-topbar-left">
      <button type="button" class="rd-btn-back" id="btn-lib-back" title="返回精读大厅">${BACK_SVG}</button>
      <div>
        <div class="rd-page-title">HKDSE Paper 1 精读语篇库</div>
        <div class="rd-page-sub">严选香港本土文化、校园科技、环保城建、神经科学与文学思辨 · 支持 Part A / B1 / B2 与 AI 现场命题</div>
      </div>
    </div>
    <div class="rd-topbar-right">
      <button type="button" class="rd-pill-btn purple" id="btn-lib-ai-gen">✨ AI 现场命制精读课</button>
    </div>
  </div>

  <div class="lib-filter-bar">
    <div class="lib-filter-group" id="lib-part-filters">
      <button type="button" class="lib-chip active" data-part="all">全部篇目</button>
      <button type="button" class="lib-chip" data-part="Part A">Part A 必考精读</button>
      <button type="button" class="lib-chip" data-part="Part B1">Part B1 浅阶冲四</button>
      <button type="button" class="lib-chip" data-part="Part B2">Part B2 冲星 5**</button>
      <button type="button" class="lib-chip" data-part="custom">✨ AI 我的定制</button>
    </div>
    <div class="lib-filter-group">
      <div id="lib-cat-filters" style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" class="lib-chip active" data-cat="全部">全部主题</button>
        <button type="button" class="lib-chip" data-cat="文化保育">文化保育</button>
        <button type="button" class="lib-chip" data-cat="香港社会">香港社会</button>
        <button type="button" class="lib-chip" data-cat="校园成长">校园成长</button>
        <button type="button" class="lib-chip" data-cat="环保城建">环保城建</button>
        <button type="button" class="lib-chip" data-cat="科技哲学">科技哲学</button>
        <button type="button" class="lib-chip" data-cat="科学前沿">科学前沿</button>
      </div>
      <input type="text" class="lib-search" id="lib-search-input" placeholder="搜索标题、题型、话题...">
    </div>
  </div>

  <div class="lib-grid" id="lib-cards-grid"></div>
</section>
  `);
})();
