(function () {
  'use strict';
  const container = document.getElementById('viewport-container');
  if (!container) return;
  container.insertAdjacentHTML('beforeend', `
<!-- ==================== 视图 2：AI 识别与批改加载页 ==================== -->
<section id="view-loading" class="essay-view">
  <img id="loading-bg-img" class="loading-bg-img" alt="" />
  <div class="scan-laser"></div>
  <div class="loading-card">
    <div class="loading-spinner"></div>
    <div style="font-size:30px;font-weight:700;margin-bottom:10px;" id="loading-title-text">AI 名师正在全文识字与精批...</div>
    <div style="font-size:20px;color:#cbd5e1;" id="loading-sub-text">正在评估主题立意、结构严谨度、词句规范与错别字订正</div>
  </div>
</section>
  `);
})();
