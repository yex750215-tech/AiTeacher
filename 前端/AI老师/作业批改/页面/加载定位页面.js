/**
 * 作业批改 - 加载与框题定位页面 (页面/加载定位页面.js)
 */
(function (global) {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
      <!-- ==================== 视图 2：加载与框题定位 ==================== -->
      <section id="view-loading" class="hw-view">
        <img id="loading-bg-img" class="loading-bg-img" alt="" />
        <div class="scan-laser"></div>
        <div class="loading-card">
          <div class="spinner-ring"></div>
          <div class="loading-card-text">正在加载...</div>
          <div class="loading-sub-text" id="loading-sub-status">正在自动定位题目与手写笔迹</div>
        </div>
      </section>

    `);
  }
})(window);
