/**
 * 视图 5（五大微课特训营 #view-drills）
 * 视图 6（耳盲词库与听辨闪卡 #view-vocab）
 * 视图 7（精听六维能力雷达与历史档案 #view-report）
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;

  const BACK_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';

  screen.insertAdjacentHTML('beforeend', `
<!-- ==================== 5. 五大微课特训营 (#view-drills) ==================== -->
<section id="view-drills" class="lst-view">
  <div class="lst-topbar">
    <div class="lst-topbar-left">
      <button type="button" class="lst-btn-back" id="btn-drills-back" title="返回精听大厅">${BACK_SVG}</button>
      <div>
        <div class="lst-page-title">HKDSE 听力五大微课特训营</div>
        <div class="lst-page-sub">3 分钟单点突破 · 专治易混数字拼写、反转陷阱、语流音变、四国口音与速记</div>
      </div>
    </div>
    <div class="lst-topbar-right">
      <span class="lst-breadcrumb-pill" id="drills-streak-pill">🔥 今日特训得分：0 分</span>
    </div>
  </div>

  <div class="drills-nav-row" id="drills-nav-row">
    <div class="drill-nav-card active" data-drill="blitz">
      <div style="font-size:24px;">⚡</div>
      <div class="drill-nav-title">数字·拼写闪电战</div>
      <div class="drill-nav-sub">14/40 · 日期 · 人名逐字拼写</div>
    </div>
    <div class="drill-nav-card" data-drill="traps">
      <div style="font-size:24px;">💣</div>
      <div class="drill-nav-title">干扰陷阱拆弹局</div>
      <div class="drill-nav-sub">改口反转 · 让步否定 · 反讽</div>
    </div>
    <div class="drill-nav-card" data-drill="phonetics">
      <div style="font-size:24px;">🔊</div>
      <div class="drill-nav-title">语流音变解码室</div>
      <div class="drill-nav-sub">连读 · 弱读 · 失爆慢常速对照</div>
    </div>
    <div class="drill-nav-card" data-drill="accents">
      <div style="font-size:24px;">🌏</div>
      <div class="drill-nav-title">四国口音适应舱</div>
      <div class="drill-nav-sub">HK / UK / AU / US 同句轮播</div>
    </div>
    <div class="drill-nav-card" data-drill="shorthand">
      <div style="font-size:24px;">✍️</div>
      <div class="drill-nav-title">速记密码实战场</div>
      <div class="drill-nav-sub">20大高频符号 + 限时速记检核</div>
    </div>
  </div>

  <div class="glass-shell drill-stage-shell">
    <div class="drill-stage-inner" id="drill-stage-body"></div>
  </div>
</section>

<!-- ==================== 6. 耳盲词库与听辨闪卡 (#view-vocab) ==================== -->
<section id="view-vocab" class="lst-view">
  <div class="lst-topbar">
    <div class="lst-topbar-left">
      <button type="button" class="lst-btn-back" id="btn-vocab-back" title="返回精听大厅">${BACK_SVG}</button>
      <div>
        <div class="lst-page-title">DSE 耳盲词库 & 听辨闪卡</div>
        <div class="lst-page-sub">收录听写错词与 6 大 DSE 高频易混声学词，先听音辨义再攻克近音陷阱</div>
      </div>
    </div>
    <div class="lst-topbar-right">
      <button type="button" class="lst-pill-btn mint" id="btn-start-vocab-quiz">🎧 启动听音辨词抽测</button>
    </div>
  </div>

  <div class="lib-filter-bar">
    <div class="lib-filter-group" id="vocab-scene-filters">
      <button type="button" class="lib-chip active" data-scene="all">全部词库</button>
      <button type="button" class="lib-chip" data-scene="blind">⭐ 我的耳盲本</button>
      <button type="button" class="lib-chip" data-scene="活动表单">活动表单</button>
      <button type="button" class="lib-chip" data-scene="香港保育">香港保育</button>
      <button type="button" class="lib-chip" data-scene="校园科技">校园科技</button>
      <button type="button" class="lib-chip" data-scene="环保气候">环保气候</button>
      <button type="button" class="lib-chip" data-scene="职场双源">职场双源</button>
      <button type="button" class="lib-chip" data-scene="态度推证">态度推证</button>
    </div>
    <input type="text" class="lib-search" id="vocab-search-input" placeholder="搜索英文、中文或近音词...">
  </div>

  <div id="vocab-quiz-banner" style="display:none;margin-bottom:16px;"></div>
  <div class="vocab-grid" id="vocab-cards-grid"></div>
</section>

<!-- ==================== 7. 六维耳力雷达与精听档案 (#view-report) ==================== -->
<section id="view-report" class="lst-view">
  <div class="lst-topbar">
    <div class="lst-topbar-left">
      <button type="button" class="lst-btn-back" id="btn-report-back" title="返回精听大厅">${BACK_SVG}</button>
      <div>
        <div class="lst-page-title">HKDSE 聆听六维能力基因雷达</div>
        <div class="lst-page-sub">基于真实精听、听写、拆弹与 Part B 表现动态计算 · 自动生成 AI 提分处方</div>
      </div>
    </div>
    <div class="lst-topbar-right">
      <button type="button" class="lst-pill-btn purple" id="btn-gen-ai-prescription">🤖 生成 AI 7天冲星处方</button>
    </div>
  </div>

  <div class="report-grid">
    <div class="report-card">
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <div style="font-size:22px;font-weight:700;">六维耳力基因图谱</div>
        <span class="lst-breadcrumb-pill" id="rpt-est-badge">当前定位：Level 4</span>
      </div>
      <div class="radar-svg-wrap" id="rpt-radar-svg"></div>
      <div id="rpt-dim-bars" style="display:flex;flex-direction:column;gap:10px;"></div>
    </div>

    <div class="report-card" style="overflow-y:auto;">
      <div style="font-size:22px;font-weight:700;">AI 靶向备考处方 & 精听成长档案</div>
      <div id="rpt-prescription-area"></div>
      <div style="font-size:19px;font-weight:700;margin-top:6px;">最近精听记录</div>
      <div id="rpt-history-list" style="display:flex;flex-direction:column;gap:10px;"></div>
    </div>
  </div>
</section>
  `);
})();
