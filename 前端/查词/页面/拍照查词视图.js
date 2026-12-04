/**
 * 威学100 查词模块 — 拍照多图采集页 & 全屏拍照查词/拍照翻译结果页模板 (前端/查词/页面/拍照查词视图.js)
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;

  vp.insertAdjacentHTML('beforeend', `
  <!-- ==================== 视图 4：拍照取景与多图采集 ==================== -->
  <section id="view-camera" class="dict-view">
    <div class="camera-stage">
      <img id="dict-cam-preview-img" alt="拍照取景画面" />
      <video id="dict-cam-video" autoplay playsinline muted></video>
      <svg id="cam-quad-svg" viewBox="0 0 2000 1200" preserveAspectRatio="none">
        <polygon id="cam-quad-poly" points=""></polygon>
      </svg>
      <div class="cam-shutter-flash" id="cam-shutter-flash"></div>
    </div>

    <div class="cam-topbar">
      <button type="button" class="dict-back-btn" id="btn-cam-back" title="返回">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
      </button>

      <div class="cam-top-actions">
        <button type="button" class="cam-top-pill" id="btn-cam-photo-history" title="查看拍照查词与翻译历史记录">历史记录</button>
      </div>
    </div>

    <div class="cam-subject-switch" role="tablist" aria-label="拍照模式切换">
      <button type="button" class="cam-subj-btn active" data-cam-target-mode="word">拍照查词</button>
      <button type="button" class="cam-subj-btn" data-cam-target-mode="translate">拍照翻译</button>
    </div>

    <!-- 左下角：示范样张选择 + 数据源切换（样张 / 真机摄像头 / 相册多图上传） -->
    <div class="cam-bottom-left-wrap">
      <div class="cam-sample-actions" id="cam-sample-switcher">
        <button type="button" class="cam-top-pill active" data-sample-id="sample_notebook">手写单词本</button>
        <button type="button" class="cam-top-pill" data-sample-id="sample_article_1">英文文章1</button>
        <button type="button" class="cam-top-pill" data-sample-id="sample_article_2">英文文章2</button>
      </div>
      <div class="cam-bottom-left" aria-label="拍照方式切换">
        <button type="button" class="cam-mode-chip active" id="btn-cam-src-sample">示范样张</button>
        <button type="button" class="cam-mode-chip" id="btn-cam-src-webcam">真机摄像头</button>
        <button type="button" class="cam-mode-chip" id="btn-cam-src-upload">相册选多张</button>
        <input type="file" id="dict-photo-upload-input" accept="image/*" multiple hidden />
      </div>
    </div>

    <!-- 右侧操作栏：已拍缩略图叠层 + 去识别 + 快门 -->
    <div class="cam-right-rail">
      <div class="cam-captured-stack" id="dict-cam-captured-stack" aria-live="polite">
        <button type="button" class="cam-thumb-box" id="btn-dict-preview-captured" title="点击查看或管理已选照片">
          <img class="cam-thumb-img" id="dict-cam-thumb-img" src="" alt="已拍照片缩略图" />
          <span class="cam-thumb-badge" id="dict-cam-thumb-badge">1</span>
        </button>
        <div class="cam-go-btn-wrap">
          <button type="button" class="cam-go-btn" id="btn-cam-start-recognize" title="开始识别">
            <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
          <span class="cam-go-label" id="dict-cam-go-label">开始识别</span>
        </div>
      </div>

      <button type="button" class="cam-shutter-btn" id="btn-cam-shutter" title="拍照（可连续拍多张）">
        <svg width="44" height="44" viewBox="0 0 24 24" fill="currentColor">
          <path d="M9 3L7.17 5H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2h-3.17L15 3H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z" />
          <circle cx="12" cy="13" r="3" />
        </svg>
      </button>
    </div>
  </section>

  <!-- 已拍/已选多页管理弹窗 -->
  <div id="dict-captured-modal" role="dialog" aria-modal="true" aria-labelledby="dict-captured-modal-title">
    <div class="captured-modal-card">
      <div class="captured-modal-head">
        <div class="captured-modal-title-group">
          <span class="captured-modal-title" id="dict-captured-modal-title">已选照片</span>
          <span class="captured-modal-count" id="dict-captured-modal-count">共 1 张</span>
        </div>
        <button type="button" class="captured-modal-close" id="btn-dict-captured-close" title="关闭">✕</button>
      </div>
      <div class="captured-pages-grid" id="dict-captured-pages-grid"></div>
      <div class="captured-modal-footer">
        <button type="button" class="captured-btn-secondary" id="btn-dict-captured-continue">继续添加</button>
        <button type="button" class="captured-btn-primary" id="btn-dict-captured-go">开始识别</button>
      </div>
    </div>
  </div>

  <!-- ==================== 视图 5：拍照查词 / 拍照翻译全屏结果页（图3/5/6/7） ==================== -->
  <section id="view-photo-result" class="dict-view">
    <div class="photo-res-topbar">
      <button type="button" class="dict-back-btn" id="btn-photo-res-back" title="返回">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
      </button>
    </div>

    <!-- 右侧模式切换栏（参考图6右上角：翻译 / 取词 / 原文 / 复制） -->
    <div class="photo-mode-rail">
      <button type="button" class="photo-rail-btn active" id="btn-rail-word" data-photo-mode="word">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 7V4h3"></path>
          <path d="M20 7V4h-3"></path>
          <path d="M4 17v3h3"></path>
          <path d="M20 17v3h-3"></path>
          <path d="M9 16l3-8 3 8"></path>
          <line x1="10" y1="13.5" x2="14" y2="13.5"></line>
        </svg>
        <span>取词</span>
      </button>

      <button type="button" class="photo-rail-btn" id="btn-rail-translate" data-photo-mode="translate">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 8l6 6"></path>
          <path d="M4 14l6-6 2-3"></path>
          <path d="M2 5h12"></path>
          <path d="M7 2h1"></path>
          <path d="M22 22l-5-10-5 10"></path>
          <path d="M14 18h6"></path>
        </svg>
        <span>翻译</span>
      </button>
    </div>

    <!-- 中央照片舞台 -->
    <div class="photo-stage-area" id="photo-stage-area">
      <div class="photo-frame-box" id="photo-frame-box">
        <img id="photo-result-img" alt="已拍摄照片" />
        <div class="photo-overlay-layer" id="photo-overlay-layer"></div>

        <!-- 深色取词释义浮窗（图3 & 图7） -->
        <div class="photo-word-popover" id="photo-word-popover">
          <div class="popover-arrow" id="popover-arrow"></div>
          <div class="popover-head">
            <span class="popover-word" id="popover-word-title">banana</span>
            <button type="button" class="popover-close" id="btn-popover-close">✕</button>
          </div>
          <div class="popover-phonetics" id="popover-phonetics"></div>
          <div class="popover-defs" id="popover-defs"></div>
          <button type="button" class="popover-detail-btn" id="btn-popover-detail">查看详细释义 ›</button>
        </div>

        <!-- 扫描识别加载层（对齐中文写作批改加载卡片样式） -->
        <div class="photo-scan-overlay" id="photo-scan-overlay">
          <div class="photo-scan-line"></div>
          <div class="photo-scan-card">
            <div class="photo-scan-spinner"></div>
            <div class="photo-scan-title" id="photo-scan-label">正在识别照片中的文字与翻译...</div>
            <div class="photo-scan-sub" id="photo-scan-sub">正在框选单词边界、加载音标释义与双语译文</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 双语段落对照浮卡（翻译模式点击任意段弹出） -->
    <div class="photo-bilingual-sheet" id="photo-bilingual-sheet">
      <div class="bilingual-head">
        <span style="font-size: 18px; color: #7dd3fc; font-weight: 700;">段落双语对照</span>
        <div class="bilingual-actions">
          <button type="button" class="bilingual-mini-btn" id="btn-bi-speak-en">🔊 读原文</button>
          <button type="button" class="bilingual-mini-btn" id="btn-bi-speak-zh">🔊 读译文</button>
          <button type="button" class="bilingual-mini-btn" id="btn-bi-copy">复制译文</button>
          <button type="button" class="bilingual-mini-btn" id="btn-bi-close">✕</button>
        </div>
      </div>
      <div class="bilingual-orig" id="bilingual-orig-text"></div>
      <div class="bilingual-trans" id="bilingual-trans-text"></div>
    </div>

    <!-- 底部多页照片导航栏 +「+ 拍多页」按钮 -->
    <div class="photo-bottom-dock">
      <button type="button" class="photo-nav-arrow" id="btn-photo-prev" title="上一张">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
      </button>

      <div class="photo-pages-strip" id="photo-pages-strip"></div>

      <button type="button" class="photo-nav-arrow" id="btn-photo-next" title="下一张">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </button>

      <button type="button" class="photo-add-more-btn" id="btn-photo-add-more" title="继续拍摄或添加更多照片">
        <span>+ 拍多页</span>
      </button>
    </div>
  </section>

  <!-- ==================== 视图 6：拍照历史记录页（对齐中文/英文作文批改记录布局与样式） ==================== -->
  <section id="view-photo-history" class="dict-view">
    <header class="photo-history-topbar">
      <button type="button" class="dict-back-btn" id="btn-photo-history-back" title="返回拍照">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
      </button>
      <div class="photo-history-topbar-title">拍照查词与翻译记录</div>
      <div class="photo-history-topbar-right"></div>
    </header>

    <div class="photo-history-filter-bar" id="photo-history-date-filters"></div>

    <div class="photo-history-grid-body">
      <div id="dict-photo-history-groups"></div>
    </div>
  </section>
  `);
})();
