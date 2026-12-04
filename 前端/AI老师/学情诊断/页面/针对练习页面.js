/**
 * 学情诊断 - 针对练/加练作答与草稿纸页面 (页面/针对练习页面.js)
 */
(function (global) {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
      <!-- ==================== 视图 4：针对练/加练作答页 + 左侧草稿纸 ==================== -->
      <section id="view-practice" class="diag-view">

        <header class="hp-page-topbar">
          <div class="hp-top-left">
            <button type="button" class="hp-circle-back" id="btn-practice-back" title="返回诊断报告">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
            <div class="prac-tabs-row" id="practice-q-tabs"></div>
          </div>
          <div class="hp-top-actions">
            <button type="button" class="hp-pill-btn" id="fab-practice-ai">💡 AI 解题提示</button>
            <button type="button" class="hp-pill-btn" id="btn-practice-ai-regen" style="display:none;">✨ AI 再练一组</button>
            <button type="button" class="hp-pill-btn primary" id="btn-practice-action">下一题</button>
          </div>
        </header>

        <div class="practice-bento-wrap">
          <div class="bento-glass-shell practice-split-shell">
            <div class="practice-split-card">
              <div class="practice-left-pane">
                <div class="prac-type-badge" id="practice-type-badge">选择题</div>
                <div class="prac-stem-row">
                  <button type="button" class="btn-prac-speak" id="btn-practice-speak" title="语音读题">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="8 5 19 12 8 19 8 5"></polygon></svg>
                  </button>
                  <div class="prac-stem-text" id="practice-stem-text"></div>
                </div>
                <div id="practice-result-feedback" style="display:none;"></div>

              </div>

              <div class="practice-right-pane">
                <div class="prac-right-top">
                  <span class="prac-kp-hint" id="practice-kp-badge">🎯 针对巩固</span>
                  <button type="button" class="btn-draft-toggle" id="btn-toggle-draft">草稿 ✎</button>
                </div>
                <div class="prac-options-list" id="practice-options-list"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

    `);
  }
})(window);

