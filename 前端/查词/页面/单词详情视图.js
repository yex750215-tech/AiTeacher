/**
 * 威学100 查词模块 — 单词详情页（图4风格）与文本翻译结果页模板 (前端/查词/页面/单词详情视图.js)
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;

  vp.insertAdjacentHTML('beforeend', `
  <!-- ==================== 视图 2：单词详细释义页（1:1 还原参考图1） ==================== -->
  <section id="view-word" class="dict-view">
    <header class="dict-topbar word-topbar-flat">
      <button type="button" class="dict-back-btn" id="btn-word-back" title="返回">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
      </button>
    </header>

    <div class="word-scroll-body" id="word-scroll-body">
      <div class="word-content-col">
        <!-- 顶部连续查询输入框 -->
        <div class="detail-search-wrap">
          <div class="detail-search-bar">
            <input type="text" id="word-search-input" class="detail-search-input" placeholder="输入单词查询" />
            <button type="button" class="detail-clear-circle" id="btn-word-input-clear" title="清空">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
          <div id="word-suggestions" class="home-suggestions"></div>
        </div>

        <!-- 动态渲染单词详情主体 -->
        <div id="word-detail-container"></div>
      </div>
    </div>

    <button type="button" class="word-collect-floating-btn" id="btn-word-collect" title="收藏到单词本" style="display: none;">
      <span class="word-collect-star-icon" id="word-collect-star-icon" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
        </svg>
      </span>
      <span id="word-collect-topbar-label">收藏</span>
    </button>
  </section>

  <!-- ==================== 视图 3：文本翻译结果页 ==================== -->
  <section id="view-translate" class="dict-view">
    <header class="dict-topbar with-border">
      <button type="button" class="dict-back-btn" id="btn-trans-back" title="返回">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
      </button>

      <div class="dict-topbar-center">
        <button type="button" class="dict-lang-pill" id="btn-trans-lang-swap" title="互换源语言与目标语言">
          <span id="trans-src-label">英文</span>
          <span class="dict-lang-swap-icon">⇄</span>
          <span id="trans-tgt-label">中文</span>
        </button>
      </div>

      <div style="width: 56px;"></div>
    </header>

    <div class="trans-scroll-body">
      <div class="trans-main-col">
        <div class="trans-split-grid">
          <!-- 原文卡片 -->
          <div class="trans-card">
            <div class="trans-card-head">
              <span class="trans-lang-tag" id="trans-source-card-lang">原文（英文）</span>
              <div class="trans-card-tools">
                <button type="button" class="trans-tool-pill" id="btn-trans-speak-src">🔊 朗读</button>
                <button type="button" class="trans-tool-pill" id="btn-trans-voice">🎤 语音</button>
                <button type="button" class="trans-tool-pill" id="btn-trans-camera">📷 拍照</button>
                <button type="button" class="trans-tool-pill" id="btn-trans-clear">清空</button>
              </div>
            </div>
            <textarea id="trans-source-input" class="trans-source-textarea" placeholder="输入要翻译的英文或中文内容..."></textarea>
            <div class="trans-source-footer">
              <button type="button" class="primary-submit-btn" id="btn-trans-run">立即翻译</button>
            </div>
          </div>

          <!-- 译文卡片 -->
          <div class="trans-card target-card">
            <div class="trans-card-head">
              <span class="trans-lang-tag" id="trans-target-card-lang">译文（中文）</span>
              <div class="trans-card-tools">
                <button type="button" class="trans-tool-pill" id="btn-trans-speak-tgt">🔊 朗读译文</button>
                <button type="button" class="trans-tool-pill" id="btn-trans-copy">复制译文</button>
              </div>
            </div>
            <div id="trans-target-output" class="trans-target-output"></div>
          </div>
        </div>

        <!-- 相关英文词 / 候选词卡片（点词直达单词详情页） -->
        <div id="trans-words-section" class="trans-words-card" style="display: none;">
          <h3 class="word-section-title">
            <span class="word-section-title-bar"></span>
            <span id="trans-words-title">相关词典释义（点击查看详情）</span>
          </h3>
          <div id="trans-words-grid" class="trans-words-grid"></div>
        </div>
      </div>
    </div>
  </section>
  `);
})();
