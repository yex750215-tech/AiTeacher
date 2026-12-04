/**
 * 视图 4：HKDSE Part B1 / B2 双源联动实战室 (#view-partb)
 * 左侧：多角色工作会议录音轴 + 结构化 Note-Taking Sheet + DSE 速记符号条
 * 右侧：多页签仿真 Data File（支持荧光笔点击划线）+ 冲突核对 + 综合任务作答与 HKEAA AI 批改
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;

  const BACK_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';

  screen.insertAdjacentHTML('beforeend', `
<!-- ==================== 4. Part B 双源实战室 (#view-partb) ==================== -->
<section id="view-partb" class="lst-view">
  <div class="lst-topbar">
    <div class="lst-topbar-left">
      <button type="button" class="lst-btn-back" id="btn-partb-back" title="返回精听大厅">${BACK_SVG}</button>
      <div>
        <div style="display:flex;align-items:center;gap:10px;">
          <span class="lst-page-title" id="pb-title" style="font-size:28px;">社区剧场《幽灵邻居》公关危机与复演方案</span>
          <span class="lst-breadcrumb-pill" id="pb-tier-pill">Part B2 · 冲星 5*-5**</span>
        </div>
        <div class="lst-page-sub" id="pb-role-line" style="font-size:15.5px;">角色：Assistant Producer · 文体：Formal Report</div>
      </div>
    </div>
    <div class="lst-topbar-right">
      <select class="dock-pill-select" id="pb-set-switcher" style="height:46px;"></select>
      <button type="button" class="lst-pill-btn soft-amber" id="btn-pb-5min-prep">⏱ 5分钟审题提示</button>
      <button type="button" class="lst-pill-btn primary" id="btn-pb-play-all">▶ 播放会议录音</button>
      <button type="button" class="lst-pill-btn" id="btn-pb-stop-audio">⏹ 停止</button>
    </div>
  </div>

  <div class="partb-grid">
    <!-- 左栏：录音进度轴 + 结构化 Note-Taking Sheet -->
    <div class="studio-panel">
      <div class="studio-panel-head">
        <div class="right-tabs" id="pb-left-tabs">
          <button type="button" class="right-tab-btn active" data-pbl="notes">✍️ Note-Taking 速记表</button>
          <button type="button" class="right-tab-btn" data-pbl="transcript">📜 会议录音逐句精听</button>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <select class="dock-pill-select" id="pb-speed-select" style="height:36px;font-size:14px;">
            <option value="0.85">0.85x</option>
            <option value="1" selected>1.0x</option>
            <option value="1.15">1.15x</option>
          </select>
          <button type="button" class="dock-toggle-pill" id="btn-pb-fm" style="height:36px;font-size:13.5px;">📻 FM底噪</button>
        </div>
      </div>
      <div class="studio-panel-body" id="pb-left-body"></div>
    </div>

    <!-- 右栏：仿真 Data File 文件夹 + 冲突雷达 + 综合任务作答与 AI 批改 -->
    <div class="studio-panel">
      <div class="studio-panel-head">
        <div class="right-tabs" id="pb-right-tabs">
          <button type="button" class="right-tab-btn active" data-pbr="datafile">📁 Data File 资料册</button>
          <button type="button" class="right-tab-btn" data-pbr="conflicts">⚡ 录音×文件冲突核对</button>
          <button type="button" class="right-tab-btn" data-pbr="task">📝 综合任务 & AI 批改</button>
        </div>
        <span style="font-size:14.5px;font-weight:700;color:#c25e0a;" id="pb-highlight-tip">💡 点击资料行可荧光笔高亮</span>
      </div>
      <div class="studio-panel-body" id="pb-right-body"></div>
    </div>
  </div>
</section>
  `);
})();
