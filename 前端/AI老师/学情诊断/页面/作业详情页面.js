/**
 * 学情诊断 - 查看作业详情页面 (页面/作业详情页面.js)
 */
(function (global) {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
      <!-- ==================== 视图 5：查看作业详情页 (#view-detail) ==================== -->
      <section id="view-detail" class="diag-view">

        <header class="hp-page-topbar">
          <div class="hp-top-left">
            <button type="button" class="hp-circle-back" id="btn-detail-back" title="返回诊断报告">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
            <div class="hp-title-wrap">
              <h1 class="hp-page-title">作业批改</h1>
              <img class="hp-title-smile" src="../../公共/资源/导航微笑下划线.svg" alt="" />
              <span class="hp-meta-pill">原稿诊断逐题精讲</span>
            </div>
          </div>
          <div class="hp-top-actions">
            <button type="button" class="hp-pill-btn accent" id="fab-detail-ai">✨ AI 问答小助手</button>
          </div>
        </header>

        <div class="detail-workspace">
          <div class="bento-glass-shell detail-left-shell">
            <aside class="detail-left-rail">
              <div class="detail-pages-count" id="detail-pages-count">已批改3页</div>
              <div id="detail-pages-rail"></div>
            </aside>
          </div>

          <div class="bento-glass-shell detail-center-shell">
            <main class="detail-center-pane">
              <div class="detail-paper-stage">
                <div class="detail-paper-wrap">
                  <img id="detail-paper-img" alt="作业原稿" />
                  <div id="detail-boxes-layer"></div>
                </div>
                <div class="detail-speaking-pill" id="detail-speaking-pill">||| 讲解中</div>
              </div>
              <div class="detail-summary-bar" id="detail-summary-pill"></div>
            </main>
          </div>

          <div class="bento-glass-shell detail-right-shell">
            <section class="detail-right-pane">
              <div class="detail-right-scroll">
                <div class="detail-right-head">
                  <div class="detail-head-left">
                    <img class="detail-head-avatar" src="../../公共/资源/AI超级老师立绘.png" alt="AI" />
                    <span class="detail-status-pill wrong" id="detail-status-pill">😟 答错了</span>
                  </div>
                  <button type="button" class="btn-detail-wb" id="btn-detail-wrongbook">已加入错题本</button>
                </div>
                <div class="detail-search-hint">为你搜索到以下结果：</div>
                <div class="detail-method-tabs" id="detail-method-tabs"></div>

                <div class="detail-sec-lbl">题目</div>
                <div class="detail-q-card" id="detail-question-box"></div>

                <div class="detail-sec-lbl">答案解析</div>
                <div id="detail-analysis-box"></div>
              </div>
              <div class="detail-right-footer">
                <button type="button" class="btn-detail-ask" id="btn-detail-ask">🎤 向老师提问</button>
                <button type="button" class="btn-detail-tutor" id="btn-detail-tutor">🖥 1对1深度讲解</button>
              </div>
            </section>
          </div>
        </div>
      </section>

    `);
  }
})(window);
