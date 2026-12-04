/**
 * 视图 3：五步精听工坊 (#view-studio)
 * 顶部五步闭环 + 动态 Canvas 声波与考点针 + 左侧精听/听写/影子跟读主台 + 右侧 DSE 考题/速记/AI诊所 + 底部全能声学台
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;

  const BACK_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';

  screen.insertAdjacentHTML('beforeend', `
<!-- ==================== 3. 五步精听工坊 (#view-studio) ==================== -->
<section id="view-studio" class="lst-view">
  <div class="lst-topbar">
    <div class="lst-topbar-left">
      <button type="button" class="lst-btn-back" id="btn-studio-back" title="返回资源库">${BACK_SVG}</button>
      <div style="min-width:0;">
        <div style="display:flex;align-items:center;gap:10px;">
          <span class="lst-page-title" id="studio-title" style="font-size:28px;">校园绿色创新节报名与改期筹备</span>
          <span class="lst-breadcrumb-pill" id="studio-level-pill">Part A · Lv 3-4</span>
        </div>
        <div class="lst-page-sub" id="studio-sub-en" style="font-size:15.5px;">Green Innovation Fair Registration & Schedule Update</div>
      </div>
    </div>

    <!-- 五步科学精听闭环 -->
    <div class="studio-steps-bar" id="studio-steps-bar">
      <button type="button" class="studio-step-tab active" data-step="blind"><span class="studio-step-num">1</span>盲听摸底</button>
      <button type="button" class="studio-step-tab" data-step="intensive"><span class="studio-step-num">2</span>逐句精听</button>
      <button type="button" class="studio-step-tab" data-step="dictation"><span class="studio-step-num">3</span>核心听写</button>
      <button type="button" class="studio-step-tab" data-step="shadowing"><span class="studio-step-num">4</span>影子跟读</button>
      <button type="button" class="studio-step-tab" data-step="review"><span class="studio-step-num">5</span>复盘归因</button>
    </div>

    <div class="lst-topbar-right">
      <button type="button" class="lst-pill-btn soft-amber" id="btn-studio-chime" style="height:44px;font-size:15.5px;">🔔 考场提示音</button>
    </div>
  </div>

  <!-- 动态声波与考点锚点时间轴 -->
  <div class="studio-wave-card">
    <div class="wave-meta-col">
      <div class="wave-speaker-pill">
        <span class="wave-speaker-dot" id="wave-speaker-dot"></span>
        <span id="wave-speaker-name">Ms. Clarke · 英音 UK</span>
      </div>
      <div class="wave-line-progress" id="wave-line-progress">第 1 / 7 句 · 点击波形跳转或设 A-B</div>
    </div>
    <div class="wave-canvas-wrap" id="wave-canvas-wrap" title="点击波形切换句子；开启 A-B 循环可锁定复读区间">
      <canvas id="studio-wave-canvas" width="1280" height="76"></canvas>
    </div>
    <div class="wave-legend">
      <div class="wave-legend-row">
        <span><i class="legend-dot trap"></i>干扰陷阱</span>
        <span><i class="legend-dot ans"></i>答案锚点</span>
        <span><i class="legend-dot ph"></i>连读音变</span>
      </div>
      <div class="wave-legend-row" style="font-size:13px;color:#64748b;" id="wave-ab-hint">
        快捷键：Space 播放 · [ / ] 切句 · R 重播
      </div>
    </div>
  </div>

  <!-- 主工作区双栏 -->
  <div class="studio-body">
    <!-- 左栏：根据当前步骤动态呈现 盲听/逐句精听/听写/影子跟读/复盘 -->
    <div class="studio-panel">
      <div class="studio-panel-head">
        <div class="studio-panel-title" id="studio-left-title">🎧 盲听摸底与音频流</div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;" id="studio-left-tools">
          <div class="ctrl-seg" id="subtitle-mode-seg">
            <button type="button" class="active" data-sub="blind">盲听模糊</button>
            <button type="button" data-sub="mask">关键词挖空</button>
            <button type="button" data-sub="en">英文原文</button>
            <button type="button" data-sub="bi">双语对照</button>
          </div>
          <button type="button" class="xray-toggle-btn" id="btn-xray-toggle">🔬 X-Ray 透视</button>
          <button type="button" class="xray-toggle-btn" id="btn-chunk-toggle">✂️ 意群切分</button>
        </div>
      </div>
      <div class="studio-panel-body" id="studio-left-body"></div>
    </div>

    <!-- 右栏：DSE 真实题卡 / 速记草稿板 / AI 听不懂诊所 -->
    <div class="studio-panel">
      <div class="studio-panel-head">
        <div class="right-tabs" id="studio-right-tabs">
          <button type="button" class="right-tab-btn active" data-rtab="questions">📝 DSE 实战题</button>
          <button type="button" class="right-tab-btn" data-rtab="notes">✍️ 速记本</button>
          <button type="button" class="right-tab-btn" data-rtab="clinic">🩺 AI 诊所</button>
        </div>
        <div id="studio-right-meta" style="font-size:15px;font-weight:700;color:#2563eb;">待提交作答</div>
      </div>
      <div class="studio-panel-body" id="studio-right-body"></div>
    </div>
  </div>

  <!-- 底部全能声学控制台 -->
  <div class="acoustic-dock">
    <div class="dock-transport">
      <button type="button" class="dock-circle-btn" id="btn-prev-line" title="上一句 [">⏮</button>
      <button type="button" class="dock-play-btn" id="btn-play-toggle" title="播放 / 暂停 (Space)">
        <svg id="icon-play-state" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><polygon points="7 4 20 12 7 20 7 4"/></svg>
      </button>
      <button type="button" class="dock-circle-btn" id="btn-next-line" title="下一句 ]">⏭</button>
      <button type="button" class="dock-circle-btn" id="btn-replay-line" title="重播本句 (R)">↺</button>
      <button type="button" class="dock-circle-btn" id="btn-loop-line" title="单句无限循环 (L)">1↻</button>
    </div>

    <div class="dock-controls-mid">
      <button type="button" class="dock-toggle-pill" id="btn-ab-loop" title="点击两次锁定 A-B 复读区间">🔁 A-B 区间: 关</button>

      <select class="dock-pill-select" id="select-speed" title="倍速调节">
        <option value="0.7">0.70x 精听慢速</option>
        <option value="0.85">0.85x 清晰拆解</option>
        <option value="1" selected>1.00x 标准考场</option>
        <option value="1.15">1.15x 进阶提速</option>
        <option value="1.3">1.30x 5** 极速</option>
      </select>

      <select class="dock-pill-select" id="select-accent" title="一键切换全篇口音">
        <option value="mixed" selected>🌏 考场原版混音</option>
        <option value="uk">🇬🇧 全篇纯正英音</option>
        <option value="hk">🇭🇰 全篇港式英语</option>
        <option value="au">🇦🇺 全篇悉尼澳音</option>
        <option value="us">🇺🇸 全篇标准美音</option>
      </select>

      <button type="button" class="dock-toggle-pill" id="btn-fm-noise" title="模拟 HKDSE 考场红白收音机 FM 底噪与频响">📻 考场收音机音效: 关</button>
    </div>

    <div>
      <button type="button" class="lst-pill-btn warm" id="btn-studio-next-step" style="height:44px;padding:0 20px;font-size:16px;">下一步：逐句精听 →</button>
    </div>
  </div>
</section>
  `);
})();
