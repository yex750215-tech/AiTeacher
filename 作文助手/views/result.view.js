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
    <!-- 左侧稿纸与红笔批改标注 -->
    <div class="left-essay-card">
      <div class="essay-canvas-wrap" id="essay-canvas-wrap">
        <img id="result-essay-img" alt="作文扫描页" />
        <div id="essay-overlay-layer"></div>
        <div id="typo-detail-popover"></div>
      </div>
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
          <div class="smart-grade-outer">
            <div class="smart-grade-title">智能批改模式</div>
            <div class="radar-inner-card">
              <div class="radar-head-row">
                <span class="radar-card-title">评分</span>
                <button type="button" class="radar-meta-pill" id="btn-grade-meta" title="点击切换 DSE 学段批改标准">中六 | 120字</button>
              </div>
              <div class="radar-svg-wrap" id="essay-radar-mount"></div>
              <div id="dse-writing-standard-box" class="dse-std-box"></div>
            </div>
          </div>

          <div class="overall-review-card">
            <div class="ai-bg-watermark">AI</div>
            <div class="overall-head-row">
              <span class="overall-title">总评</span>
              <button type="button" class="btn-listen-pill" id="btn-review-listen">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="12" cy="12" r="10" fill="currentColor" opacity="0.18"></circle>
                  <polygon points="10 8 16 12 10 16 10 8"></polygon>
                </svg>
                <span id="review-listen-label">收听</span>
              </button>
              <span class="essay-level-badge" id="essay-level-badge" style="display:none;"></span>
            </div>
            <div class="review-body-text" id="essay-overall-text"></div>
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
