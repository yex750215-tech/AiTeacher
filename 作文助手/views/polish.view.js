(function () {
  'use strict';
  const container = document.getElementById('viewport-container');
  if (!container) return;
  container.insertAdjacentHTML('beforeend', `
<!-- ==================== 视图 4：润色后全文页面 ==================== -->
<section id="view-polish" class="essay-view">
  <header class="page-topbar">
    <button type="button" class="topbar-back-btn" id="btn-polish-back" title="返回作文批改">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="15 18 9 12 15 6"></polyline>
      </svg>
    </button>
    <div class="topbar-center-title">润色后全文</div>
    <div class="polish-style-pills" id="polish-style-pills">
      <button type="button" class="polish-style-chip active" data-style="生动形象">生动形象</button>
      <button type="button" class="polish-style-chip" data-style="文采优美">文采优美</button>
      <button type="button" class="polish-style-chip" data-style="考场升格">考场升格</button>
    </div>
  </header>

  <main class="polish-main-wrap">
    <div class="polish-paper-card" id="polish-paper-card">
      <div class="polish-title-row">
        <div class="polish-essay-title" id="polish-essay-title">我的小狗</div>
        <button type="button" class="polish-speak-btn" id="btn-polish-speak" title="朗读润色后全文">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
          </svg>
        </button>
      </div>
      <div class="polish-word-count" id="polish-word-count">154字</div>
      <div id="polish-grid-mount" style="width:100%;display:flex;justify-content:center;"></div>
      <div class="ai-disclaimer-divider" style="margin-top:42px;">内容由AI生成，仅供参考</div>
    </div>
  </main>
</section>
  `);
})();
