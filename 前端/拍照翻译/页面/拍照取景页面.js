/**
 * 威学100 拍照翻译模块 — 视图1：拍照取景页模板 (前端/拍照翻译/页面/拍照取景页面.js)
 * 融合参考图 4 大模式（拍照翻译 / 拍照识图 / 拍照取词 / 快速取词，不含文件扫描）
 * 与中英文写作拍照交互及样式（磨砂胶囊、示范样张/真机摄像头、旋转画面、连拍多页栈）。
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;

  vp.insertAdjacentHTML('beforeend', `
  <!-- ==================== 视图 1：拍照取景主视图 ==================== -->
  <section id="view-camera" class="pt-view active">
    <div class="pt-cam-viewport" id="pt-cam-viewport">
      <div class="pt-cam-media-wrap" id="pt-cam-media-wrap">
        <img id="pt-cam-preview-img" alt="拍照取景画面" draggable="false" />
        <video id="pt-cam-video" autoplay playsinline muted></video>
      </div>

      <!-- 融合写作拍照：蓝色取景参考框 -->
      <svg id="pt-cam-quad-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polygon id="pt-cam-quad-poly" points="14,7 86,7 86,93 14,93"></polygon>
      </svg>

      <!-- 快门闪光层 -->
      <div class="pt-shutter-flash" id="pt-shutter-flash"></div>

      <!-- 居中功能提示语 -->
      <div class="pt-cam-center-hint" id="pt-cam-center-hint">外文随拍随译，对照学习更便捷</div>

      <!-- 快速取词：瞄准准星框 + 锁定释义浮窗（参考图 584 / 583） -->
      <div class="pt-quick-layer" id="pt-quick-layer" aria-hidden="true">
        <div class="pt-quick-reticle-anchor" id="pt-quick-reticle-anchor">
          <div class="pt-quick-status-tip" id="pt-quick-status-tip">长按按键取词</div>
          <div class="pt-quick-reticle-box" id="pt-quick-reticle-box" title="可拖动准星或画面对准任意单词">
            <span class="pt-quick-crosshair" id="pt-quick-crosshair">+</span>
            <span class="pt-quick-lock-icon" id="pt-quick-lock-icon" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
              </svg>
            </span>
          </div>
          <div class="pt-quick-live-preview" id="pt-quick-live-preview"></div>

          <!-- 锁定后弹出的深色取词浮窗 -->
          <div class="pt-word-popover pt-quick-popover pos-below" id="pt-quick-popover">
            <div class="pt-popover-arrow"></div>
            <div class="pt-popover-head">
              <span class="pt-popover-word" id="pt-quick-pop-word">our</span>
              <button type="button" class="pt-popover-close" id="btn-quick-pop-close" title="解锁">✕</button>
            </div>
            <div class="pt-popover-phonetics" id="pt-quick-pop-phonetics"></div>
            <div class="pt-popover-defs" id="pt-quick-pop-defs"></div>
            <button type="button" class="pt-popover-detail-btn" id="btn-quick-pop-detail">查看详细释义 ›</button>
          </div>
        </div>
      </div>

      <!-- 顶部磨砂顶栏（融合写作样式 + 参考图语言切换与历史按钮） -->
      <header class="pt-cam-topbar">
        <button type="button" class="cam-back-btn" id="btn-cam-back" title="返回查词首页">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
        </button>

        <!-- 顶部居中语言胶囊 -->
        <div class="pt-lang-capsule" id="pt-cam-lang-capsule">
          <div class="pt-lang-pair" id="pt-cam-lang-pair">
            <button type="button" class="pt-lang-btn" id="btn-cam-src-lang">
              <span id="pt-cam-src-label">英文</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 10l5 5 5-5z"/></svg>
            </button>
            <button type="button" class="pt-lang-swap-btn" id="btn-cam-swap-lang" title="互换语言方向">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="17 2 21 6 17 10"></polyline>
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <polyline points="7 22 3 18 7 14"></polyline>
                <line x1="21" y1="18" x2="3" y2="18"></line>
              </svg>
            </button>
            <button type="button" class="pt-lang-btn" id="btn-cam-tgt-lang">
              <span id="pt-cam-tgt-label">中文</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 10l5 5 5-5z"/></svg>
            </button>
          </div>
          <button type="button" class="pt-lang-single-pill" id="btn-cam-dir-single" style="display:none;">英译中</button>
          <span class="pt-lang-vision-title" id="pt-cam-vision-title" style="display:none;">AI 智能识图</span>
        </div>

        <!-- 顶部右侧磨砂胶囊：连拍多页开关 + 历史记录 -->
        <div class="cam-top-actions">
          <button type="button" class="cam-top-pill" id="btn-cam-batch-toggle" title="开启后可连续拍多页再统一识别">连拍多页</button>
          <button type="button" class="cam-top-pill" id="btn-cam-history" title="查看拍照翻译历史记录">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="9"></circle>
              <polyline points="12 7 12 12 15.5 14"></polyline>
            </svg>
            <span>历史记录</span>
          </button>
        </div>
      </header>

      <!-- 左下角：融合写作的示范样张选择 + 数据源切换 + 旋转画面 -->
      <div class="cam-bottom-left-wrap" id="pt-cam-source-wrap">
        <div class="cam-sample-actions" id="pt-cam-sample-chips">
          <button type="button" class="cam-sample-chip active" data-sample-id="sample_slow_living">英文长文</button>
          <button type="button" class="cam-sample-chip" data-sample-id="sample_deep_focus">英文阅读2</button>
          <button type="button" class="cam-sample-chip" data-sample-id="sample_chart_study">数据图表</button>
          <button type="button" class="cam-sample-chip" data-sample-id="sample_zh_essay">中文短文</button>
        </div>
        <div class="cam-bottom-left" aria-label="取景来源与画面调整">
          <button type="button" class="cam-mode-chip active" id="btn-cam-src-sample">示范样张</button>
          <button type="button" class="cam-mode-chip" id="btn-cam-src-webcam">真机摄像头</button>
          <button type="button" class="cam-mode-chip" id="btn-cam-rotate" title="顺时针旋转90°">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="23 4 23 10 17 10"></polyline>
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
            </svg>
            <span>旋转</span>
          </button>
        </div>
      </div>

      <!-- 右侧竖排：融合写作的连拍缩略图叠层 + 去识别按钮（仅连拍或多图导入时展示） -->
      <div class="pt-cam-right-stack">
        <div class="cam-captured-stack" id="pt-cam-captured-stack" aria-live="polite">
          <button type="button" class="cam-thumb-box" id="btn-cam-preview-stack" title="点击查看、排序或删除已拍照片">
            <img class="cam-thumb-img" id="pt-cam-stack-thumb" src="" alt="已拍照片缩略图" />
            <span class="cam-thumb-badge" id="pt-cam-stack-count">1</span>
          </button>
          <div class="cam-go-btn-wrap">
            <button type="button" class="cam-go-btn" id="btn-cam-go-batch" title="开始识别">
              <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
                <line x1="5" y1="12" x2="19" y2="12"></line>
                <polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            </button>
            <span class="cam-go-label" id="pt-cam-go-label">开始翻译</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部黑色模式切换与快门操作台（1:1 复刻参考图，无文件扫描） -->
    <footer class="pt-cam-dock">
      <div class="pt-mode-tabs" role="tablist" aria-label="拍照功能模式">
        <button type="button" class="pt-mode-tab active" data-cam-mode="translate" role="tab" aria-selected="true">拍照翻译</button>
        <button type="button" class="pt-mode-tab" data-cam-mode="vision" role="tab" aria-selected="false">拍照识图</button>
        <button type="button" class="pt-mode-tab" data-cam-mode="word" role="tab" aria-selected="false">拍照取词</button>
        <button type="button" class="pt-mode-tab" data-cam-mode="quick" role="tab" aria-selected="false">快速取词</button>
      </div>

      <div class="pt-dock-controls">
        <div class="pt-dock-left">
          <button type="button" class="pt-album-btn" id="btn-cam-album" title="从相册导入单张或多张照片">
            <span class="pt-album-icon">
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="4"></rect>
                <circle cx="8.5" cy="8.5" r="1.6" fill="currentColor" stroke="none"></circle>
                <path d="M21 15l-5-5L5 21"></path>
              </svg>
            </span>
            <span class="pt-album-label">相册导入</span>
          </button>
          <input type="file" id="pt-upload-input" accept="image/*" multiple hidden />
        </div>

        <div class="pt-dock-center">
          <button type="button" class="pt-shutter-btn" id="btn-cam-shutter" title="点击拍照识别">
            <span class="pt-shutter-inner"></span>
          </button>
          <button type="button" class="pt-quick-hold-btn" id="btn-quick-hold" style="display:none;">长按取词</button>
        </div>

        <div class="pt-dock-right">
          <span class="pt-dock-mode-hint" id="pt-dock-right-hint">支持单拍直译与多页连拍</span>
        </div>
      </div>
    </footer>
  </section>
  `);
})();
