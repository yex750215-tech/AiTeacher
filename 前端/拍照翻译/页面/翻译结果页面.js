/**
 * 威学100 拍照翻译模块 — 视图3：拍照翻译结果页（参考图 592 原图覆写译文 + 588 上下分屏双语对照）
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;

  vp.insertAdjacentHTML('beforeend', `
  <!-- ==================== 视图 3：拍照翻译主结果页 ==================== -->
  <section id="view-translate-result" class="pt-view">
    <header class="pt-res-topbar">
      <button type="button" class="pt-res-icon-btn" id="btn-trans-back" title="返回">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <line x1="19" y1="12" x2="5" y2="12"></line>
          <polyline points="12 19 5 12 12 5"></polyline>
        </svg>
      </button>

      <!-- 顶部居中语言互换选择器 -->
      <div class="pt-lang-capsule pt-res-lang-capsule">
        <div class="pt-lang-pair">
          <button type="button" class="pt-lang-btn" id="btn-res-src-lang">
            <span id="pt-res-src-label">英文</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 10l5 5 5-5z"/></svg>
          </button>
          <button type="button" class="pt-lang-swap-btn" id="btn-res-swap-lang" title="互换语言并重新翻译">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="17 2 21 6 17 10"></polyline>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <polyline points="7 22 3 18 7 14"></polyline>
              <line x1="21" y1="18" x2="3" y2="18"></line>
            </svg>
          </button>
          <button type="button" class="pt-lang-btn" id="btn-res-tgt-lang">
            <span id="pt-res-tgt-label">中文</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 10l5 5 5-5z"/></svg>
          </button>
        </div>
      </div>

      <!-- 顶部右侧双图标：原图对比 + 上下分屏对照（参考图 592 / 588） -->
      <div class="pt-res-top-right">
        <button type="button" class="pt-res-icon-btn" id="btn-trans-orig-toggle" title="点击切换原图 / 译图对比">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 8V5a1 1 0 0 1 1-1h3"></path>
            <path d="M20 8V5a1 1 0 0 0-1-1h-3"></path>
            <path d="M4 16v3a1 1 0 0 0 1 1h3"></path>
            <path d="M20 16v3a1 1 0 0 1-1 1h-3"></path>
            <rect x="8.5" y="8.5" width="7" height="7" rx="1.5"></rect>
          </svg>
        </button>
        <button type="button" class="pt-res-icon-btn" id="btn-trans-split-toggle" title="切换上下分屏双语对照">
          <svg class="icon-split-off" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="4" y="4" width="16" height="6.5" rx="1.8"></rect>
            <rect x="4" y="13.5" width="16" height="6.5" rx="1.8"></rect>
          </svg>
          <svg class="icon-split-on" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:none;">
            <rect x="4" y="4" width="16" height="6.5" rx="1.8"></rect>
            <path d="M4 15.5a1.8 1.8 0 0 1 1.8-1.8H12"></path>
            <path d="M4 15.5v2.7A1.8 1.8 0 0 0 5.8 20H12"></path>
            <polyline points="14.5 17 16.5 19 20.5 15"></polyline>
          </svg>
        </button>
      </div>
    </header>

    <!-- 模式 A：单图原位覆写译文舞台（参考图 592） -->
    <div class="pt-trans-single-stage" id="pt-trans-single-stage">
      <div class="pt-photo-frame" id="pt-trans-frame">
        <img id="pt-trans-img" alt="翻译照片" draggable="false" />
        <div class="pt-trans-overlay-layer" id="pt-trans-overlay-layer"></div>
      </div>
      <div class="pt-orig-compare-badge" id="pt-orig-compare-badge">正在查看原图 · 点击右上角切回译文</div>
    </div>

    <!-- 模式 B：上下分屏双语对照舞台（参考图 588） -->
    <div class="pt-trans-split-stage" id="pt-trans-split-stage" style="display:none;">
      <div class="pt-split-pane">
        <div class="pt-split-frame" id="pt-split-top-frame">
          <img id="pt-split-orig-img" alt="原文照片" draggable="false" />
          <div class="pt-split-box-layer" id="pt-split-orig-layer"></div>
        </div>
      </div>
      <div class="pt-split-divider"></div>
      <div class="pt-split-pane">
        <div class="pt-split-frame" id="pt-split-bot-frame">
          <img id="pt-split-trans-img" alt="译文照片" draggable="false" />
          <div class="pt-split-trans-layer" id="pt-split-trans-layer"></div>
          <div class="pt-split-box-layer" id="pt-split-trans-box-layer"></div>
        </div>
      </div>
    </div>

    <!-- 多页切换浮条（仅当多页连拍 / 多图导入时显示） -->
    <div class="pt-multipage-bar" id="pt-trans-multipage-bar" style="display:none;">
      <button type="button" class="pt-mp-arrow" id="btn-trans-prev-page" title="上一页">‹</button>
      <div class="pt-mp-thumbs" id="pt-trans-mp-thumbs"></div>
      <button type="button" class="pt-mp-arrow" id="btn-trans-next-page" title="下一页">›</button>
      <button type="button" class="pt-mp-add-btn" id="btn-trans-add-more">+ 拍多页</button>
    </div>

    <!-- 底部操作台（1:1 复刻参考图 592：保存 / 取词 / AI识图 + 重拍 / 段落对照 / 文字提取） -->
    <footer class="pt-trans-dock" id="pt-trans-dock">
      <div class="pt-trans-quick-row">
        <button type="button" class="pt-trans-mini-btn" id="btn-trans-save">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          <span>保存</span>
        </button>

        <button type="button" class="pt-trans-mini-btn" id="btn-trans-to-word">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="4"></rect>
            <line x1="12" y1="8" x2="12" y2="16"></line>
            <line x1="8" y1="12" x2="16" y2="12"></line>
          </svg>
          <span>取词</span>
        </button>

        <button type="button" class="pt-trans-mini-btn" id="btn-trans-to-vision">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="4"></rect>
            <circle cx="8.5" cy="8.5" r="1.4" fill="currentColor" stroke="none"></circle>
            <path d="M21 15l-4.5-4.5L7 20"></path>
          </svg>
          <span>AI识图</span>
        </button>
      </div>

      <div class="pt-trans-primary-row">
        <button type="button" class="pt-retake-circle" id="btn-trans-retake" title="重新拍照">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12a9 9 0 1 1-2.64-6.36"></path>
            <polyline points="21 3 21 9 15 9"></polyline>
          </svg>
        </button>

        <button type="button" class="pt-dock-pill-btn dark" id="btn-trans-open-para">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="4" width="18" height="16" rx="2.5"></rect>
            <line x1="12" y1="4" x2="12" y2="20"></line>
            <line x1="6.5" y1="9" x2="9.5" y2="9"></line>
            <line x1="6.5" y1="13" x2="9.5" y2="13"></line>
            <line x1="14.5" y1="9" x2="17.5" y2="9"></line>
            <line x1="14.5" y1="13" x2="17.5" y2="13"></line>
          </svg>
          <span>段落对照</span>
        </button>

        <button type="button" class="pt-dock-pill-btn light" id="btn-trans-open-extract">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 7V4h3"></path>
            <path d="M20 7V4h-3"></path>
            <path d="M4 17v3h3"></path>
            <path d="M20 17v3h-3"></path>
            <path d="M8.5 9h7"></path>
            <path d="M12 9v7"></path>
          </svg>
          <span>文字提取</span>
        </button>
      </div>
    </footer>
  </section>
  `);
})();
