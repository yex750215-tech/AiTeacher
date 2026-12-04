/**
 * 视图 1（大厅总览 #view-hub）& 视图 2（真题与专题资源库 #view-library）
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;

  const BACK_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';
  const ARROW_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';

  screen.insertAdjacentHTML('beforeend', `
<!-- ==================== 1. DSE 精听大厅 (#view-hub) ==================== -->
<section id="view-hub" class="lst-view active">
  <div class="lst-topbar">
    <div class="lst-topbar-left">
      <button type="button" class="lst-btn-back" id="btn-back-english" title="返回英语页面" aria-label="返回英语页面">
        ${BACK_SVG}
      </button>
      <div>
        <div style="display:flex;align-items:center;gap:12px;">
          <span class="lst-page-title">HKDSE 综合聆听 · 精听工坊</span>
          <span class="lst-breadcrumb-pill">Paper 3 · 占分 30%</span>
        </div>
        <div class="lst-page-sub">信息撷取 · 抗干扰推证 · 双源整合 · 多口音精听闭环</div>
      </div>
    </div>
  </div>

  <div class="hub-mode-grid">
        <!-- 入口1：Part A 必考五步精听 -->
        <div class="hub-mode-card theme-blue" id="card-mode-parta">
          <div class="hub-mode-inner">
            <div class="hub-mode-top">
              <div>
                <span class="hub-mode-badge">Part A · Tasks 1–4 必考</span>
                <div class="hub-mode-title">真题五步精听工坊</div>
                <div class="hub-mode-desc">8 套历年热点主题 · 动态声波 A-B 循环 · 考点 X-Ray 透视 · 逐句听写与影子跟读</div>
              </div>
              <div class="hub-mode-icon">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>
              </div>
            </div>
            <div class="hub-mode-foot">
              <div class="hub-mode-chips">
                <span class="hub-mini-chip">盲听答题</span>
                <span class="hub-mini-chip">音变解码</span>
                <span class="hub-mini-chip">AI 听不懂诊所</span>
              </div>
              <span class="hub-go-circle">${ARROW_SVG}</span>
            </div>
          </div>
        </div>

        <!-- 入口2：Part B1 / B2 双源联动 -->
        <div class="hub-mode-card theme-amber" id="card-mode-partb">
          <div class="hub-mode-inner">
            <div class="hub-mode-top">
              <div>
                <span class="hub-mode-badge">Part B1 / B2 · 占分 60%</span>
                <div class="hub-mode-title">双源整合实战室</div>
                <div class="hub-mode-desc">Audio 速记表 × 多页签 Data File 同屏联动 · 荧光笔标注 · 冲突纠偏与 HKEAA AI 批改</div>
              </div>
              <div class="hub-mode-icon">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#ea580c" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>
              </div>
            </div>
            <div class="hub-mode-foot">
              <div class="hub-mode-chips">
                <span class="hub-mini-chip">速记符号条</span>
                <span class="hub-mini-chip">冲突消解</span>
                <span class="hub-mini-chip">防盲抄评分</span>
              </div>
              <span class="hub-go-circle">${ARROW_SVG}</span>
            </div>
          </div>
        </div>

        <!-- 入口3：五大 DSE 专项微课特训营 -->
        <div class="hub-mode-card theme-purple" id="card-mode-drills">
          <div class="hub-mode-inner">
            <div class="hub-mode-top">
              <div>
                <span class="hub-mode-badge">碎片 3 分钟 · 靶向提分</span>
                <div class="hub-mode-title">五大听力特训营</div>
                <div class="hub-mode-desc">数字拼写闪电战 · 干扰陷阱拆弹局 · 语流音变实验室 · 四口音对比舱 · 速记密码本</div>
              </div>
              <div class="hub-mode-icon">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
              </div>
            </div>
            <div class="hub-mode-foot">
              <div class="hub-mode-chips">
                <span class="hub-mini-chip">14/40 辨音</span>
                <span class="hub-mini-chip">HK/UK/AU/US</span>
                <span class="hub-mini-chip">速记实战</span>
              </div>
              <span class="hub-go-circle">${ARROW_SVG}</span>
            </div>
          </div>
        </div>

        <!-- 入口4：耳盲词库与 AI 定制 -->
        <div class="hub-mode-card theme-mint" id="card-mode-vocab">
          <div class="hub-mode-inner">
            <div class="hub-mode-top">
              <div>
                <span class="hub-mode-badge">听音辨词 · SRS 抗遗忘</span>
                <div class="hub-mode-title">耳盲词库 & 听辨闪卡</div>
                <div class="hub-mode-desc">自动收录听写失分词与 6 大 DSE 高频易混声学词汇 · 盲听拼写抽测 · 六维耳力雷达</div>
              </div>
              <div class="hub-mode-icon">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
              </div>
            </div>
            <div class="hub-mode-foot">
              <div class="hub-mode-chips">
                <span class="hub-mini-chip">近音易混对比</span>
                <span class="hub-mini-chip">一键发音</span>
                <span class="hub-mini-chip">听辨测试</span>
              </div>
              <span class="hub-go-circle">${ARROW_SVG}</span>
            </div>
          </div>
        </div>
  </div>
</section>

<!-- ==================== 2. 真题与专题资源库 (#view-library) ==================== -->
<section id="view-library" class="lst-view">
  <div class="lst-topbar">
    <div class="lst-topbar-left">
      <button type="button" class="lst-btn-back" id="btn-lib-back" title="返回精听大厅">${BACK_SVG}</button>
      <div>
        <div class="lst-page-title">HKDSE Paper 3 精听资源库</div>
        <div class="lst-page-sub">覆盖历年高频考题主题 · 支持 Part A / Part B1 / Part B2 与 AI 专属定制套题</div>
      </div>
    </div>
    <div class="lst-topbar-right">
      <button type="button" class="lst-pill-btn purple" id="btn-lib-ai-gen">✨ AI 现场出题</button>
    </div>
  </div>

  <div class="lib-filter-bar">
    <div class="lib-filter-group" id="lib-part-filters">
      <button type="button" class="lib-chip active" data-part="all">全部套题</button>
      <button type="button" class="lib-chip" data-part="Part A">Part A 必考精听</button>
      <button type="button" class="lib-chip" data-part="Part B1">Part B1 浅阶双源</button>
      <button type="button" class="lib-chip" data-part="Part B2">Part B2 冲星双源</button>
      <button type="button" class="lib-chip" data-part="custom">✨ AI 我的定制</button>
    </div>
    <div class="lib-filter-group">
      <div id="lib-cat-filters" style="display:flex;gap:6px;">
        <button type="button" class="lib-chip active" data-cat="全部">全部主题</button>
        <button type="button" class="lib-chip" data-cat="校园生活">校园</button>
        <button type="button" class="lib-chip" data-cat="香港社会">香港社会</button>
        <button type="button" class="lib-chip" data-cat="科技创新">科技</button>
        <button type="button" class="lib-chip" data-cat="环保文化">环保文化</button>
        <button type="button" class="lib-chip" data-cat="职场活动">职场</button>
      </div>
      <input type="text" class="lib-search" id="lib-search-input" placeholder="搜索话题、题型、口音...">
    </div>
  </div>

  <div class="lib-grid" id="lib-cards-grid"></div>
</section>
  `);
})();
