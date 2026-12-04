/**
 * AI 口语 - 全真四阶段 DSE 模考大厅页面 (前端/AI老师/口语/页面/DSE模考/模考大厅页面.js)
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<section id="view-mock-lobby" class="spk-view">
  <div class="topbar">
    <div class="topbar-left">
      <button type="button" class="btn-back-circle" data-nav="mock-topics" aria-label="返回"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
      <span class="page-title">全真 DSE 模考</span>
    </div>
    <div></div>
  </div>

  <div class="mock-lobby-stage">
    <div class="mock-lobby-panel">
      <div class="sam-profile-card">
        <div class="sam-profile-main">
          <img class="sam-av" src="资源/头像/考官山姆.jpg" alt="考官Sam" />
          <div style="min-width:0;flex:1;">
            <div class="sam-title-row">
              <span class="sam-name">HKEAA 认证主考官 Sam</span>
              <span class="sam-role-pill">全真考官控场</span>
            </div>
            <div class="sam-desc">主导 Part A 规则宣读与限时统筹，并依据你个人表现即时追问 Part B 考题</div>
          </div>
        </div>
      </div>

      <div class="mock-cfg-group">
        <div class="mock-cfg-head">
          <span>01 · 考场计时节奏</span>
          <span class="mock-cfg-sub">灵活切换快速演练或 1:1 真实考场限时</span>
        </div>
        <div class="dse-seg-grid">
          <button type="button" class="dse-opt-pill active" data-mock-pacing="authentic">
            <span>1:1 真考场</span>
            <span class="opt-sub-txt">10' 备考 + 8' 小组 + 1' 短讲</span>
          </button>
          <button type="button" class="dse-opt-pill" data-mock-pacing="standard">
            <span>标准实战</span>
            <span class="opt-sub-txt">2' 备考 + 6' 小组 + 1' 短讲</span>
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

      <div class="mock-launch-bar">
        <button type="button" id="btn-start-mock-exam" class="cta-grad-btn mock-launch-btn">
          领取考卷，进入备试室开考
        </button>
      </div>
    </div>
  </div>
</section>
  `);
})();
