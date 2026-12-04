/**
 * AI 口语 - HKDSE Paper 4 专项突破库页面 (前端/AI老师/口语/页面/DSE话题/话题库页面.js)
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<section id="view-topics" class="spk-view">
  <div class="topbar">
    <div class="topbar-left">
      <button type="button" class="btn-back-circle" data-nav="home" aria-label="返回"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
      <span class="page-title">DSE 话题练习</span>
    </div>
    <div style="display:flex;align-items:center;gap:12px;">
      <div class="dse-mode-switch">
        <button type="button" class="dse-tab-btn active" data-dse-tab="papers">仿真试卷</button>
        <button type="button" class="dse-tab-btn" data-dse-tab="partb_types">Part B 题型</button>
      </div>
      <button type="button" id="btn-topics-notes" class="pill-outline-btn">
        <span class="home-mine-icon-badge" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><rect x="4" y="3" width="16" height="18" rx="4" fill="#3563D8"/><path d="M8 9H16M8 13H16M8 17H12" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>
        </span>
        评分记录
      </button>
    </div>
  </div>

  <div id="topics-filter-controls" class="topics-filter-bar">
    <div class="topics-filter-group">
      <button type="button" class="tag-chip-btn active" data-dse-cat="全部">全部话题</button>
      <button type="button" class="tag-chip-btn" data-dse-cat="校园成长">校园成长</button>
      <button type="button" class="tag-chip-btn" data-dse-cat="职场经济">职场经济</button>
      <button type="button" class="tag-chip-btn" data-dse-cat="科技媒介">科技媒介</button>
      <button type="button" class="tag-chip-btn" data-dse-cat="生活饮食">生活饮食</button>
      <button type="button" class="tag-chip-btn" data-dse-cat="文化旅游">文化旅游</button>
      <button type="button" class="tag-chip-btn" data-dse-cat="社会环保">社会环保</button>
    </div>

    <div class="topics-filter-right">
      <div class="topics-filter-group">
        <button type="button" class="tag-chip-btn active" data-dse-diff="全部">全部难度</button>
        <button type="button" class="tag-chip-btn" data-dse-diff="基础巩固">基础巩固</button>
        <button type="button" class="tag-chip-btn" data-dse-diff="进阶冲星">进阶冲星</button>
        <button type="button" class="tag-chip-btn" data-dse-diff="5**挑战">5**挑战</button>
      </div>
    </div>
  </div>

  <div id="partb-filter-controls" class="topics-filter-bar partb-filter-bar" style="display:none;">
    <div class="topics-filter-group" id="partb-type-chips">
      <button type="button" class="tag-chip-btn active" data-pb-type="all">全部题型</button>
      <button type="button" class="tag-chip-btn" data-pb-type="opinion">立场观点型</button>
      <button type="button" class="tag-chip-btn" data-pb-type="preference">二选一偏好型</button>
      <button type="button" class="tag-chip-btn" data-pb-type="suggestion">建议对策型</button>
      <button type="button" class="tag-chip-btn" data-pb-type="pros_cons">利弊权衡型</button>
      <button type="button" class="tag-chip-btn" data-pb-type="causal">因果分析型</button>
      <button type="button" class="tag-chip-btn" data-pb-type="prediction">预测推演型</button>
      <button type="button" class="tag-chip-btn" data-pb-type="policy">政策决策型</button>
      <button type="button" class="tag-chip-btn" data-pb-type="experience">个人经历型</button>
    </div>
    <div class="topics-filter-right">
      <span id="partb-drill-count" class="partb-count-badge">共 316 道练习</span>
    </div>
  </div>

  <div class="topics-main-stage">
    <div id="dse-papers-pane" class="dse-papers-grid"></div>
    <div id="dse-pbtypes-pane" class="dse-pbtypes-grid" style="display:none;"></div>
  </div>
</section>
  `);
})();
