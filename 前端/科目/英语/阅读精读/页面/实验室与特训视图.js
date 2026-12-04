/**
 * 视图 4（长难句剥洋葱解剖实验室 #view-syntax）
 * 视图 5（五大 Paper 1 阅读特训营 #view-drills）
 * 视图 6（语境词库 & SRS 翻转闪卡 #view-vocab）
 * 视图 7（六维阅读能力雷达 & B1/B2 选卷报告 #view-report）
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;

  const BACK_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';

  screen.insertAdjacentHTML('beforeend', `
<!-- ==================== 4. 长难句剥洋葱解剖实验室 (#view-syntax) ==================== -->
<section id="view-syntax" class="rd-view">
  <div class="rd-topbar">
    <div class="rd-topbar-left">
      <button type="button" class="rd-btn-back" id="btn-syntax-back" title="返回精读大厅">${BACK_SVG}</button>
      <div>
        <div style="display:flex;align-items:center;gap:12px;">
          <span class="rd-page-title">🧅 长难句“剥洋葱”解剖实验室</span>
          <span class="rd-badge-pill purple">专治 B2 40+ 词复杂句</span>
        </div>
        <div class="rd-page-sub">逐层剥除插入语、分词与多重从句，一眼看穿 SVO 主干骨架，并一键迁移到 Paper 2 5** 作文</div>
      </div>
    </div>
    <div class="rd-topbar-right">
      <button type="button" class="rd-pill-btn purple" id="btn-open-custom-syntax">✨ 粘贴任意长句让 AI 现场解剖</button>
    </div>
  </div>

  <div class="syntax-grid">
    <!-- 左栏：10 句 HKDSE 经典高难句列表 -->
    <div class="syntax-list-panel">
      <div class="studio-panel-head">
        <div class="studio-panel-title">📚 HKDSE 经典高难句库（10 句）</div>
      </div>
      <div class="syntax-list-scroll" id="syntax-list-scroll"></div>
    </div>

    <!-- 右栏：交互式洋葱剥离主舞台 -->
    <div class="syntax-stage-panel">
      <div class="studio-panel-head">
        <div class="studio-panel-title" id="syntax-stage-title">交互式逐层拆解台</div>
        <div style="display:flex;gap:8px;">
          <button type="button" class="mini-act-btn" id="btn-syntax-speak">🔊 朗读原句</button>
          <button type="button" class="mini-act-btn" id="btn-syntax-ai-deep">🤖 AI 深度加讲</button>
        </div>
      </div>
      <div class="onion-stage-body" id="onion-stage-body"></div>
    </div>
  </div>
</section>

<!-- ==================== 5. 五大阅读专项特训营 (#view-drills) ==================== -->
<section id="view-drills" class="rd-view">
  <div class="rd-topbar">
    <div class="rd-topbar-left">
      <button type="button" class="rd-btn-back" id="btn-drills-back" title="返回精读大厅">${BACK_SVG}</button>
      <div>
        <div style="display:flex;align-items:center;gap:12px;">
          <span class="rd-page-title">⚡ 五大 HKDSE 阅读专项特训营</span>
          <span class="rd-badge-pill amber">碎片 3 分钟 · 精准扫雷</span>
        </div>
        <div class="rd-page-sub">直击 Paper 1 最高频五大失分雷区：T/F/NG 混淆、Cloze 词性变形、同义改写、语境猜词与作者反讽态度</div>
      </div>
    </div>
    <div class="rd-topbar-right">
      <div class="rd-badge-pill mint" id="drill-score-badge">本次答对：0 题</div>
    </div>
  </div>

  <div class="drill-tabs-bar" id="drill-tabs-bar">
    <button type="button" class="drill-tab-card active" data-drill="tfng">
      <div class="drill-tab-title">💣 T/F/NG 扫雷局</div>
      <div class="drill-tab-sub">专治 False 与 Not Given 混淆</div>
    </button>
    <button type="button" class="drill-tab-card" data-drill="cloze">
      <div class="drill-tab-title">🧪 Cloze 词性变形炉</div>
      <div class="drill-tab-sub">锁定词性 / 三单 / 名词变形</div>
    </button>
    <button type="button" class="drill-tab-card" data-drill="paraphrase">
      <div class="drill-tab-title">🔄 同义改写连连看</div>
      <div class="drill-tab-sub">原文表达 ⇄ 考题改写闪电配对</div>
    </button>
    <button type="button" class="drill-tab-card" data-drill="context">
      <div class="drill-tab-title">🕵️ 语境猜词侦探</div>
      <div class="drill-tab-sub">借反义与标点盲猜 B2 陌生词</div>
    </button>
    <button type="button" class="drill-tab-card" data-drill="tone">
      <div class="drill-tab-title">🎭 态度与反讽识别舱</div>
      <div class="drill-tab-sub">告别 good/bad，掌握精准态度词</div>
    </button>
  </div>

  <div class="glass-shell drill-stage-shell">
    <div class="drill-stage-inner" id="drill-stage-body"></div>
  </div>
</section>

<!-- ==================== 6. 语境词库 & SRS 翻转闪卡 (#view-vocab) ==================== -->
<section id="view-vocab" class="rd-view">
  <div class="rd-topbar">
    <div class="rd-topbar-left">
      <button type="button" class="rd-btn-back" id="btn-vocab-back" title="返回精读大厅">${BACK_SVG}</button>
      <div>
        <div style="display:flex;align-items:center;gap:12px;">
          <span class="rd-page-title">📖 语境词库 & 同义替换闪卡</span>
          <span class="rd-badge-pill mint" id="vocab-total-badge">共 20+ 个高频词</span>
        </div>
        <div class="rd-page-sub">结合真题原句、词根解码与 DSE 高频同义替换词群记忆，拒绝孤立背词</div>
      </div>
    </div>
    <div class="rd-topbar-right">
      <div class="lib-filter-group" id="vocab-filter-group">
        <button type="button" class="lib-chip active" data-vf="all">全部词汇</button>
        <button type="button" class="lib-chip" data-vf="collected">⭐ 阅读收藏</button>
        <button type="button" class="lib-chip" data-vf="unmastered">待巩固</button>
        <button type="button" class="lib-chip" data-vf="mastered">✓ 已掌握</button>
      </div>
    </div>
  </div>

  <div class="vocab-layout">
    <div class="studio-panel">
      <div class="studio-panel-head">
        <div class="studio-panel-title">🗂️ 语境词群列表（点击喇叭发音 · 可标记掌握）</div>
        <input type="text" class="lib-search" id="vocab-search-input" style="height:36px;width:210px;font-size:15px;" placeholder="搜索单词或中文...">
      </div>
      <div class="studio-panel-body">
        <div class="vocab-grid" id="vocab-cards-grid"></div>
      </div>
    </div>

    <div class="studio-panel">
      <div class="studio-panel-head">
        <div class="studio-panel-title">🃏 SRS 语境闪卡自测</div>
        <span style="font-size:14.5px;font-weight:700;color:#7c3aed;" id="flashcard-counter">1 / 20</span>
      </div>
      <div class="studio-panel-body" style="display:flex;flex-direction:column;gap:16px;">
        <div class="flashcard-stage" id="flashcard-stage"></div>
        <div style="display:flex;gap:10px;justify-content:space-between;">
          <button type="button" class="rd-pill-btn" id="btn-fc-prev" style="flex:1;">← 上一张</button>
          <button type="button" class="rd-pill-btn mint" id="btn-fc-know" style="flex:1.2;">✓ 记住了</button>
          <button type="button" class="rd-pill-btn primary" id="btn-fc-next" style="flex:1;">下一张 →</button>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- ==================== 7. 六维阅读能力雷达 & B1/B2 选卷报告 (#view-report) ==================== -->
<section id="view-report" class="rd-view">
  <div class="rd-topbar">
    <div class="rd-topbar-left">
      <button type="button" class="rd-btn-back" id="btn-report-back" title="返回精读大厅">${BACK_SVG}</button>
      <div>
        <div style="display:flex;align-items:center;gap:12px;">
          <span class="rd-page-title">📊 六维阅读能力雷达 & Part B1/B2 选卷决策</span>
          <span class="rd-badge-pill" id="report-level-pill">当前预估 Level 4</span>
        </div>
        <div class="rd-page-sub">基于你在精读工坊与五大特训营的真实数据，动态诊断强弱项并智能评估选考 Part B1 或冲刺 B2</div>
      </div>
    </div>
    <div class="rd-topbar-right">
      <button type="button" class="rd-pill-btn purple" id="btn-ai-prescription">✨ 生成 AI 7 天冲星处方</button>
    </div>
  </div>

  <div class="report-grid">
    <!-- 左栏：SVG 六维雷达 + B1/B2 选卷温度计 -->
    <div class="studio-panel">
      <div class="studio-panel-head">
        <div class="studio-panel-title">🕸️ HKDSE Paper 1 六维能力画像</div>
      </div>
      <div class="studio-panel-body" style="display:flex;flex-direction:column;gap:18px;align-items:center;">
        <div id="radar-svg-wrap" style="width:100%;display:flex;justify-content:center;"></div>
        <div class="b1b2-meter" style="width:100%;" id="b1b2-meter-box"></div>
      </div>
    </div>

    <!-- 右栏：AI 7 天冲星处方 + 错题溯源复盘 -->
    <div class="studio-panel">
      <div class="studio-panel-head">
        <div class="studio-panel-title">🩺 AI 提分处方 & 错题归因档案</div>
      </div>
      <div class="studio-panel-body" id="report-detail-body" style="display:flex;flex-direction:column;gap:18px;"></div>
    </div>
  </div>
</section>
  `);
})();
