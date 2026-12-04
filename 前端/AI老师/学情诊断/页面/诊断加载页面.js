/**
 * 学情诊断 - AI 深度诊断加载页面 (页面/诊断加载页面.js)
 */
(function (global) {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
      <!-- ==================== 视图 2：AI 深度诊断加载页 ==================== -->
      <section id="view-loading" class="diag-view">
        <img id="loading-bg-img" alt="" />
        <div class="scan-laser"></div>
        <div class="loading-card">
          <div class="loading-spinner"></div>
          <div style="font-size:30px;font-weight:700;margin-bottom:10px;color:#2c2d2f;" id="loading-title-text">威学AI 正在识图分析中...</div>
          <div style="font-size:20px;color:#68758a;" id="loading-sub-text">正在识别学科、核验作答对错并剖析错因与采分点</div>
          <div class="loading-stream-box" id="loading-stream-box"></div>
        </div>
      </section>

    `);
  }
})(window);
