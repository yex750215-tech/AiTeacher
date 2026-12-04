/**
 * 威学100 拍照翻译模块 — 视图5：拍照识图多维度AI解析页（1:1 复刻参考图 580 / 581 / 579 / 578）
 * 支持顶部图片区展开/收起切换 + 5 大功能 Tab：智能识图 / 文本总结 / 图表解读 / 看图写作 / 拍照学单词
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;

  vp.insertAdjacentHTML('beforeend', `
  <!-- ==================== 视图 5：拍照识图（AI多维度解析页） ==================== -->
  <section id="view-vision-result" class="pt-view">
    <!-- 顶部深灰可伸缩原图预览区（默认紧凑如 581，展开如 580） -->
    <div class="pt-vision-header" id="pt-vision-header">
      <button type="button" class="pt-vision-back-btn" id="btn-vision-back" title="返回">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="19" y1="12" x2="5" y2="12"></line>
          <polyline points="12 19 5 12 12 5"></polyline>
        </svg>
      </button>

      <div class="pt-vision-header-actions">
        <button type="button" class="pt-vision-switch-pill" id="btn-vision-to-translate">切到拍照翻译</button>
        <button type="button" class="pt-vision-switch-pill" id="btn-vision-to-word">切到拍照取词</button>
      </div>

      <button type="button" class="pt-vision-thumb-card" id="btn-vision-thumb-toggle" title="点击展开或收起原图预览">
        <img id="pt-vision-img" alt="识图原图" draggable="false" />
      </button>

      <button type="button" class="pt-vision-drag-handle" id="btn-vision-drag-handle" title="点击展开或收起原图">
        <span></span>
      </button>
    </div>

    <!-- 下半部分浅紫白柔和渐变内容面板 -->
    <div class="pt-vision-sheet">
      <nav class="pt-vision-tabs" id="pt-vision-tabs" role="tablist" aria-label="AI识图功能切换">
        <button type="button" class="pt-vision-tab active" data-vision-tab="smart" role="tab" aria-selected="true">
          <span>智能识图</span>
          <svg class="pt-vision-tab-arc" width="22" height="14" viewBox="0 0 22 14" fill="none" aria-hidden="true">
            <path d="M4 11C10 11 16 8 19 2" stroke="#7c6cf8" stroke-width="4" stroke-linecap="round"/>
          </svg>
        </button>
        <button type="button" class="pt-vision-tab" data-vision-tab="summary" role="tab" aria-selected="false">
          <span>文本总结</span>
          <svg class="pt-vision-tab-arc" width="22" height="14" viewBox="0 0 22 14" fill="none" aria-hidden="true">
            <path d="M4 11C10 11 16 8 19 2" stroke="#7c6cf8" stroke-width="4" stroke-linecap="round"/>
          </svg>
        </button>
        <button type="button" class="pt-vision-tab" data-vision-tab="chart" role="tab" aria-selected="false">
          <span>图表解读</span>
          <svg class="pt-vision-tab-arc" width="22" height="14" viewBox="0 0 22 14" fill="none" aria-hidden="true">
            <path d="M4 11C10 11 16 8 19 2" stroke="#7c6cf8" stroke-width="4" stroke-linecap="round"/>
          </svg>
        </button>
        <button type="button" class="pt-vision-tab" data-vision-tab="writing" role="tab" aria-selected="false">
          <span>看图写作</span>
          <svg class="pt-vision-tab-arc" width="22" height="14" viewBox="0 0 22 14" fill="none" aria-hidden="true">
            <path d="M4 11C10 11 16 8 19 2" stroke="#7c6cf8" stroke-width="4" stroke-linecap="round"/>
          </svg>
        </button>
        <button type="button" class="pt-vision-tab" data-vision-tab="vocab" role="tab" aria-selected="false">
          <span>拍照学单词</span>
          <svg class="pt-vision-tab-arc" width="22" height="14" viewBox="0 0 22 14" fill="none" aria-hidden="true">
            <path d="M4 11C10 11 16 8 19 2" stroke="#7c6cf8" stroke-width="4" stroke-linecap="round"/>
          </svg>
        </button>
      </nav>

      <div class="pt-vision-scroll-area">
        <div class="pt-vision-card">
          <div class="pt-vision-card-tools">
            <button type="button" class="pt-vision-tool-pill" id="btn-vision-speak" title="语音朗读当前解析">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
              </svg>
              <span>朗读</span>
            </button>
            <button type="button" class="pt-vision-tool-pill" id="btn-vision-copy" title="复制当前解析内容">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
              </svg>
              <span>复制</span>
            </button>
          </div>

          <div class="pt-vision-body" id="pt-vision-body"></div>
        </div>
      </div>
    </div>
  </section>
  `);
})();
