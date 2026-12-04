/**
 * AI 口语 - 全真模考选题页面 (前端/AI老师/口语/页面/DSE模考/模考选题页面.js)
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<section id="view-mock-topics" class="spk-view">
  <div class="topbar">
    <div class="topbar-left">
      <button type="button" class="btn-back-circle" data-nav="home" aria-label="返回"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
      <span class="page-title">选择模考题目</span>
    </div>
    <div style="display:flex;align-items:center;gap:12px;">
      <button type="button" id="btn-mock-history" class="pill-outline-btn">
        <span class="home-mine-icon-badge" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><rect x="4" y="3" width="16" height="18" rx="4" fill="#3563D8"/><path d="M8 9H16M8 13H16M8 17H12" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>
        </span>
        模考记录
      </button>
      <button type="button" id="btn-mock-random-enter" class="dse-btn-primary">随机模考</button>
    </div>
  </div>

  <div class="topics-filter-bar">
    <div class="topics-filter-group">
      <button type="button" class="tag-chip-btn active" data-mock-cat="全部">全部话题</button>
      <button type="button" class="tag-chip-btn" data-mock-cat="校园成长">校园成长</button>
      <button type="button" class="tag-chip-btn" data-mock-cat="职场经济">职场经济</button>
      <button type="button" class="tag-chip-btn" data-mock-cat="科技媒介">科技媒介</button>
      <button type="button" class="tag-chip-btn" data-mock-cat="生活饮食">生活饮食</button>
      <button type="button" class="tag-chip-btn" data-mock-cat="文化旅游">文化旅游</button>
      <button type="button" class="tag-chip-btn" data-mock-cat="社会环保">社会环保</button>
    </div>
    <div class="topics-filter-right">
      <div class="topics-filter-group">
        <button type="button" class="tag-chip-btn active" data-mock-year="全部">全部年份</button>
        <button type="button" class="tag-chip-btn" data-mock-year="2025">2025</button>
        <button type="button" class="tag-chip-btn" data-mock-year="2024">2024</button>
        <button type="button" class="tag-chip-btn" data-mock-year="2023">2023</button>
        <button type="button" class="tag-chip-btn" data-mock-year="2019-2016">19–16</button>
        <button type="button" class="tag-chip-btn" data-mock-year="2015-2012">15–12</button>
      </div>
    </div>
  </div>

  <div id="mock-topics-grid" class="dse-papers-grid"></div>
</section>
  `);
})();
