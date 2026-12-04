/**
 * 视图 3：五步沉浸式精读工坊 (#view-studio)
 * 顶部五步闭环 + X-Ray 多层透视 & 4色荧光笔工具条 + 左侧真题行号试卷阅读器 + 右侧全题型答题/脉络改写/AI苏格拉底伴读/批注本 + 底部护眼与朗读坞
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;

  const BACK_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';

  screen.insertAdjacentHTML('beforeend', `
<!-- ==================== 3. 五步精读工坊 (#view-studio) ==================== -->
<section id="view-studio" class="rd-view">
  <div class="rd-topbar" style="margin-bottom:12px;">
    <div class="rd-topbar-left">
      <button type="button" class="rd-btn-back" id="btn-studio-back" title="返回语篇库">${BACK_SVG}</button>
      <div style="min-width:0;">
        <div style="display:flex;align-items:center;gap:10px;">
          <span class="rd-page-title" id="studio-title" style="font-size:26px;">香港旧霓虹灯的数字化重生</span>
          <span class="rd-badge-pill" id="studio-part-pill">Part A · Lv 3-4</span>
        </div>
        <div class="rd-page-sub" id="studio-sub-en" style="font-size:15px;">Neon Ghosts: Digitising Hong Kong's Fading Skyline</div>
      </div>
    </div>

    <!-- 五步科学精读导航 -->
    <div class="studio-steps-bar" id="studio-steps-bar">
      <button type="button" class="studio-step-tab active" data-step="skim"><span class="studio-step-num">1</span>极速掠读</button>
      <button type="button" class="studio-step-tab" data-step="exam"><span class="studio-step-num">2</span>实战刷题</button>
      <button type="button" class="studio-step-tab" data-step="xray"><span class="studio-step-num">3</span>X-Ray精解</button>
      <button type="button" class="studio-step-tab" data-step="transfer"><span class="studio-step-num">4</span>读以致写</button>
      <button type="button" class="studio-step-tab" data-step="review"><span class="studio-step-num">5</span>复盘归因</button>
    </div>

    <div class="rd-topbar-right">
      <button type="button" class="exam-clock-pill" id="btn-exam-clock" title="点击开始或暂停考场倒计时">⏱ <span id="studio-clock-text">15:00</span></button>
    </div>
  </div>

  <!-- 多层 X-Ray 透视开关 & 4 色荧光笔工具栏 -->
  <div class="studio-ribbon">
    <div class="ribbon-group">
      <span class="ribbon-label">🔬 透视层</span>
      <button type="button" class="xray-chip" id="toggle-syntax" title="高亮并展开长难句主干拆解">🧩 长难句主干</button>
      <button type="button" class="xray-chip" id="toggle-ref" title="标记代词并点击追踪上游先行词">🔗 指代溯源</button>
      <button type="button" class="xray-chip" id="toggle-evidence" title="在原文中直接标出考题答案依据句">🎯 考点证据</button>
      <button type="button" class="xray-chip" id="toggle-tone" title="标出作者态度词、转折词与修辞表达">🔥 态度热力</button>
      <button type="button" class="xray-chip" id="toggle-bilingual" title="切换逐段中英双语对照">🀄 逐段双语</button>
    </div>

    <div class="ribbon-group">
      <span class="ribbon-label">🖍️ 荧光笔</span>
      <div class="hl-bar" id="hl-color-bar">
        <button type="button" class="hl-dot-btn none active" data-hl="none" title="普通查词模式（点单词查释义）">👆</button>
        <button type="button" class="hl-dot-btn yellow" data-hl="yellow" title="重点黄：点击句子涂色"></button>
        <button type="button" class="hl-dot-btn green" data-hl="green" title="证据绿：点击句子涂色"></button>
        <button type="button" class="hl-dot-btn pink" data-hl="pink" title="疑问红：点击句子涂色"></button>
        <button type="button" class="hl-dot-btn purple" data-hl="purple" title="佳句紫：点击句子涂色"></button>
      </div>
      <button type="button" class="xray-chip" id="btn-read-full" title="调用微软英音神经语音朗读全篇或暂停">🔊 伴读朗读</button>
      <button type="button" class="xray-chip" id="btn-focus-mode" title="全屏沉浸阅读模式">⛶ 专注全屏</button>
    </div>
  </div>

  <!-- 主工作区双栏 -->
  <div class="studio-body" id="studio-body-grid">
    <!-- 左栏：真题行号试卷阅读器 -->
    <div class="studio-panel">
      <div class="studio-panel-head">
        <div class="studio-panel-title" id="studio-left-title">📄 HKDSE Paper 1 真题语篇（点词即查 · 点段可批注）</div>
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="font-size:14px;color:#64748b;font-weight:600;" id="studio-wordcount-meta">约 350 词 · 5 段</span>
          <button type="button" class="mini-act-btn" id="btn-clear-hl">清除荧光笔</button>
        </div>
      </div>
      <div class="studio-panel-body reader-surface font-md" id="studio-reader-body"></div>
    </div>

    <!-- 右栏：DSE 考题 / 语篇脉络与改写镜 / AI 苏格拉底伴读 / 我的批注 -->
    <div class="studio-panel studio-right-panel">
      <div class="studio-panel-head">
        <div class="right-tabs" id="studio-right-tabs">
          <button type="button" class="right-tab-btn active" data-rtab="questions">📝 DSE 实战题</button>
          <button type="button" class="right-tab-btn" data-rtab="map">🗺️ 脉络 & 改写</button>
          <button type="button" class="right-tab-btn" data-rtab="ai">🤖 AI 伴读</button>
          <button type="button" class="right-tab-btn" data-rtab="notes">📌 批注</button>
        </div>
        <div id="studio-right-meta" style="font-size:14.5px;font-weight:800;color:#2563eb;">未提交</div>
      </div>
      <div class="studio-panel-body" id="studio-right-body"></div>
    </div>
  </div>

  <!-- 底部护眼排版、朗读语速与步骤推进控制坞 -->
  <div class="studio-dock">
    <div style="display:flex;align-items:center;gap:14px;">
      <div class="dock-seg" id="paper-theme-seg" title="护眼纸色切换">
        <button type="button" class="active" data-paper="white">净白</button>
        <button type="button" data-paper="warm">护眼暖纸</button>
        <button type="button" data-paper="sage">豆沙绿</button>
      </div>
      <div class="dock-seg" id="font-size-seg" title="阅读字号调节">
        <button type="button" data-font="sm">A-</button>
        <button type="button" class="active" data-font="md">A</button>
        <button type="button" data-font="lg">A+</button>
      </div>
      <div class="dock-seg" id="tts-accent-seg" title="朗读口音选择">
        <button type="button" class="active" data-accent="en-GB-SoniaNeural">🇬🇧 英音</button>
        <button type="button" data-accent="en-HK-YanNeural">🇭🇰 港音</button>
        <button type="button" data-accent="en-US-JennyNeural">🇺🇸 美音</button>
      </div>
    </div>

    <div style="font-size:14.5px;color:#64748b;font-weight:600;" id="studio-tip-line">
      💡 提示：点击正文任意英文单词可弹出语境释义卡；在「实战刷题」提交后可解锁双向证据高亮！
    </div>

    <div style="display:flex;align-items:center;gap:10px;">
      <button type="button" class="rd-pill-btn soft-purple" id="btn-ask-ai-quick" style="height:42px;font-size:15.5px;">🤖 问 AI 导师</button>
      <button type="button" class="rd-pill-btn primary" id="btn-studio-next-step" style="height:42px;font-size:15.5px;">下一步：实战刷题 →</button>
    </div>
  </div>
</section>
  `);
})();
