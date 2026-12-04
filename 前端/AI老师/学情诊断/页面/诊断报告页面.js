/**
 * 学情诊断 - 学情诊断报告页面 (页面/诊断报告页面.js)
 */
(function (global) {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
      <!-- ==================== 视图 3：学情诊断报告页 (1:1 还原设计图1) ==================== -->
      <section id="view-report" class="diag-view">

        <header class="report-topbar">
          <button type="button" class="report-back-btn" id="btn-report-back" title="返回">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>
          <h1 class="report-center-title">学情诊断</h1>
          <button type="button" class="report-detail-btn" id="btn-view-hw-detail">查看作业详情</button>
        </header>

        <div class="report-scroll-wrap">
          <!-- 顶部 Hero：AI 老师 + 气泡 + 宝蓝双联票据卡 -->
          <div class="report-hero-row">
            <div class="hero-teacher-stage">
              <div class="hero-teacher-clip">
                <img class="hero-teacher-img" src="../../公共/资源/AI超级老师立绘.png" alt="AI诊断老师" />
              </div>
              <div class="hero-speech-bubble" id="report-speech-bubble">继续加油！</div>
            </div>

            <div class="hero-ticket-card">
              <span class="ticket-notch-top"></span>
              <span class="ticket-notch-bottom"></span>
              <span class="ticket-seam-line"></span>

              <div class="ticket-left-panel">
                <div class="dash-greeting" id="report-hero-greeting">威小小同学，可以先学习一下薄弱知识点，巩固一下基础哦</div>
                <div class="dash-kpi-bar">
                  <div class="dash-kpi-cell">
                    <div class="dash-kpi-lbl">知识点</div>
                    <div class="dash-kpi-val" id="kpi-total">1</div>
                  </div>
                  <div class="dash-kpi-cell">
                    <div class="dash-kpi-lbl"><span class="dot-green"></span>已掌握</div>
                    <div class="dash-kpi-val" id="kpi-mastered">1</div>
                  </div>
                  <div class="dash-kpi-cell">
                    <div class="dash-kpi-lbl"><span class="dot-red"></span>未掌握</div>
                    <div class="dash-kpi-val" id="kpi-weak">0</div>
                  </div>
                </div>
              </div>

              <div class="ticket-right-panel">
                <div id="report-gauge-mount"></div>
                <div class="dash-beat-text" id="report-beat-text">当前知识点掌握程度超过了 <span class="beat-hl">38%</span> 的同学</div>
                <div class="dash-time-text" id="report-time-text">诊断时间：2026-11-11 15:16</div>
              </div>
            </div>
          </div>

          <!-- DeepSeek R1 深度思考完成条 -->
          <div class="thinking-pill-bar" id="thinking-pill-bar">
            <button type="button" class="thinking-pill-head" id="btn-thinking-toggle">
              <div class="thinking-head-left">
                <div class="thinking-av-pair">
                  <img class="thinking-av-teacher" src="../../公共/资源/AI超级老师立绘.png" alt="" />
                  <span class="thinking-av-ds" aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <path d="M19.5 11.2c-.8-1.4-2.4-2-3.6-1.4-.5-2-2.2-3.8-4.9-4.3-2.6-.5-5.3.4-7.1 2.2C2 9.6 1.8 12.6 3.4 15c1.8 2.6 5.2 4 8.6 3.5 3.6-.5 6.4-2.8 7.5-5.5.3-.6.3-1.2 0-1.8z" fill="#3b82f6"/>
                      <circle cx="8.5" cy="11.2" r="1.1" fill="#ffffff"/>
                    </svg>
                  </span>
                </div>
                <span class="thinking-title-text" id="thinking-engine-title">威学AI 实景分析完成</span>
              </div>
              <div class="thinking-head-right">
                <span class="thinking-source-pill" id="report-source-pill">实景分析</span>
                <span class="thinking-subj-pill" id="report-subject-badge">数学 · 3页</span>
                <span class="thinking-chevron-btn">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </span>
              </div>
            </button>
            <div class="thinking-trace-collapse" id="thinking-trace-body"></div>
          </div>

          <!-- 01 诊断结果 -->
          <div class="report-section-card">
            <div class="sec-badge-row">
              <span class="sec-num-badge">01</span>
              <span class="sec-head-title">诊断结果</span>
            </div>
            <div class="sec-sub-row">
              <div class="sec-sub-text" id="res01-sub">从本次诊断结果来看，你目前的知识点已经全部掌握了，真棒！</div>
              <button type="button" class="btn-add-hw" id="btn-add-homework" style="display:none;">加入作业</button>
            </div>
            <div class="kp-table-panel">
              <div class="kp-table-head">
                <div>知识点</div>
                <div>掌握程度</div>
                <div>诊断结果</div>
              </div>
              <div id="kp-table-body"></div>
            </div>
          </div>

          <!-- 02 错因与采分点剖析 -->
          <div class="report-section-card" id="sec03-card">
            <div class="sec-badge-row">
              <span class="sec-num-badge">02</span>
              <span class="sec-head-title" id="sec03-title">错因与采分点剖析</span>
            </div>
            <div class="sec-sub-row">
              <div class="sec-sub-text" id="sec03-sub">基于你拍照提交的手写解题过程与作答关键词深度拆解</div>
            </div>
            <div class="kp-table-panel" style="padding:24px 28px;">
              <div class="err-breakdown-grid" id="report-error-grid"></div>
              <div class="findings-list" id="report-findings-list"></div>
            </div>
          </div>

          <!-- 03 题型表现与学科能力 -->
          <div class="report-section-card" id="sec04-card">
            <div class="sec-badge-row">
              <span class="sec-num-badge">03</span>
              <span class="sec-head-title">题型表现与学科能力</span>
            </div>
            <div class="sec-sub-row">
              <div class="sec-sub-text" id="sec04-sub">结合本次作答题型结构与本学科核心能力维度的综合评估</div>
            </div>
            <div class="kp-table-panel" style="padding:24px 28px;">
              <div class="sec04-split-grid">
                <div class="sec04-subbox">
                  <div class="sec04-subhead">
                    <span>题型得分率分布</span>
                    <span style="font-size:15px;color:#64748b;font-weight:500;" id="sec04-paper-stats"></span>
                  </div>
                  <div class="stat-bar-list" id="report-type-stats"></div>
                </div>
                <div class="sec04-subbox">
                  <div class="sec04-subhead">
                    <span id="sec04-dim-heading">学科五维能力评估</span>
                    <span style="font-size:15px;color:#64748b;font-weight:500;">随学科动态适配</span>
                  </div>
                  <div class="stat-bar-list" id="report-dim-bars"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <button type="button" class="report-float-teacher" id="btn-report-ai-review" title="AI 老师 1对1 学情复盘">
          <img src="../../公共/资源/AI超级老师立绘.png" alt="AI老师" />
        </button>
      </section>

    `);
  }
})(window);
