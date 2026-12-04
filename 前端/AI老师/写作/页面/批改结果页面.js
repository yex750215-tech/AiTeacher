(function () {
  'use strict';
  const container = document.getElementById('viewport-container');
  if (!container) return;
  container.insertAdjacentHTML('beforeend', `
<!-- ==================== 视图 3：中文/英文作文批改页 ==================== -->
<section id="view-result" class="essay-view">
  <header class="page-topbar">
    <button type="button" class="topbar-back-btn" id="btn-result-back" title="返回拍作文">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="15 18 9 12 15 6"></polyline>
      </svg>
    </button>
    <div class="topbar-center-title" id="result-topbar-title">中文作文批改</div>
    <div class="topbar-right-tools"></div>
  </header>

  <main class="result-workspace">
    <!-- 左侧稿纸与红笔批改标注（多页支持上下滑动翻页） -->
    <div class="left-essay-card" id="left-essay-card">
      <div class="essay-canvas-wrap" id="essay-canvas-wrap"></div>
      <div id="typo-detail-popover"></div>
    </div>

    <!-- 右侧点评白卡 -->
    <div class="right-essay-card">
      <div class="essay-tab-bar">
        <button type="button" class="essay-tab-btn active" id="tab-full-review" data-tab="full">全文点评</button>
        <button type="button" class="essay-tab-btn" id="tab-sent-review" data-tab="sentence">分句点评</button>
      </div>

      <div class="essay-right-scroll" id="essay-right-scroll">
        <!-- Tab 1: 全文点评 -->
        <div id="panel-full-review">
          <div class="radar-inner-card">
            <div class="radar-head-row">
              <div class="score-hero-row" id="essay-score-hero"></div>
              <button type="button" class="radar-meta-pill" id="btn-grade-meta" title="点击切换 DSE 学段批改标准">中六 | 120字</button>
            </div>
            <div class="radar-svg-wrap" id="essay-radar-mount"></div>
            <div class="radar-dim-grid" id="essay-dim-pills"></div>
          </div>

          <div class="overall-review-card">
            <div class="ai-bg-watermark">AI</div>
            <div class="overall-head-row">
              <span class="overall-title">名师总评</span>
              <button type="button" class="btn-listen-pill icon-only" id="btn-review-listen" title="收听名师总评" aria-label="收听名师总评">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
                </svg>
              </button>
            </div>
            <div class="review-body-text" id="essay-overall-text"></div>
            <div id="essay-typo-head" class="typo-strip-head" style="display:none;"></div>
            <div id="essay-typo-strip" class="typo-chip-strip"></div>
          </div>

          <div class="review-section-card highlights-tone" id="essay-highlights-container"></div>
          <div id="essay-stage-modules"></div>
          <div class="review-section-card" id="essay-suggestions-container"></div>
        </div>

        <!-- Tab 2: 分句点评 -->
        <div id="panel-sent-review" style="display:none;">
          <div class="sent-pills-row" id="sent-pills-row"></div>
          <div class="sent-detail-card" id="sent-detail-card"></div>
          <div class="ai-disclaimer-divider">点评内容由AI生成，仅供参考</div>
        </div>
      </div>

      <div class="right-bottom-cta">
        <button type="button" class="btn-full-polish" id="btn-full-polish">全文润色</button>
      </div>
    </div>
  </main>
</section>
  `);
})();
