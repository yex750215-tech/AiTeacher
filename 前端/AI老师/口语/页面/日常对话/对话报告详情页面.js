/**
 * AI 口语 - 每日随口练对话报告详情页面 (前端/AI老师/口语/页面/日常对话/对话报告详情页面.js)
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<section id="view-daily-report-detail" class="spk-view">
  <div class="dr-detail-topbar">
    <div class="dr-detail-top-left">
      <button type="button" class="btn-back-circle" id="btn-back-from-report-detail" aria-label="返回报告列表" title="返回对话报告">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>
      </button>
      <div class="dr-detail-banner" id="dr-head-banner">
        你此次练习对话用时 <strong class="dr-hl-blue">11</strong> 秒，开口 <strong class="dr-hl-red">1</strong> 次，说出了 <strong class="dr-hl-red">4</strong> 个不同的单词
      </div>
    </div>
  </div>

  <div class="dr-split-sheet">
    <div class="dr-chat-replay" id="dr-chat-replay"></div>

    <div class="dr-inspector-pane">
      <div class="dr-tabs-bar" role="tablist" aria-label="报告优化维度">
        <button type="button" class="dr-tab-btn active" id="dr-tab-pron" data-drtab="pron">发音优化</button>
        <button type="button" class="dr-tab-btn" id="dr-tab-grammar" data-drtab="grammar">语法优化</button>
      </div>
      <div class="dr-tab-body" id="dr-tab-body"></div>
    </div>
  </div>
</section>
  `);
})();
