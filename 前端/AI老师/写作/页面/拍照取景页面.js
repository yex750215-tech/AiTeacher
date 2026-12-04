(function () {
  'use strict';
  const container = document.getElementById('viewport-container');
  if (!container) return;
  container.insertAdjacentHTML('beforeend', `
<!-- ==================== 视图 1：拍作文 ==================== -->
<section id="view-camera" class="essay-view active">
  <div class="camera-stage">
    <img id="camera-preview-img" alt="作文拍摄取景" />
    <video id="live-camera-video" autoplay playsinline muted></video>

    <svg id="cam-quad-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
      <polygon id="cam-quad-poly" points="26,2 73,2 67,70 32,68" fill="none" stroke="#3b82f6" stroke-width="0.45" vector-effect="non-scaling-stroke" />
    </svg>
  </div>

  <div class="cam-topbar">
    <button type="button" class="cam-back-btn" id="btn-cam-back" title="返回 AI 老师">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="15 18 9 12 15 6"></polyline>
      </svg>
    </button>

    <div class="cam-top-actions">
      <button type="button" class="cam-top-pill" id="btn-essay-prompt" title="可选：补充本次作文题目或写作要求">补充题目</button>
      <button type="button" class="cam-top-pill" id="btn-cam-dse-grade" title="点击切换 DSE 批改年级标准">标准：中六</button>
      <button type="button" class="cam-top-pill" id="btn-load-sample">示例</button>
      <button type="button" class="cam-top-pill" id="btn-open-history">批改记录</button>
    </div>
  </div>

  <div class="cam-subject-switch" id="cam-subject-switch">
    <button type="button" class="cam-subj-btn active" data-subject="chinese">语文作文</button>
    <button type="button" class="cam-subj-btn" data-subject="english">英语作文</button>
  </div>

  <div class="cam-prompt-bar" id="cam-prompt-bar" aria-hidden="true">
    <input type="text" class="cam-prompt-input" id="essay-prompt-input" maxlength="160" placeholder="可选：输入本次作文题目或写作要求（留空则自动识别）" />
    <button type="button" class="cam-prompt-btn ghost" id="btn-prompt-clear">清空</button>
    <button type="button" class="cam-prompt-btn primary" id="btn-prompt-done">确定</button>
  </div>

  <div class="cam-bottom-left">
    <button type="button" class="cam-mode-chip active" data-cam-mode="sample">示范稿纸</button>
    <button type="button" class="cam-mode-chip" id="btn-toggle-webcam">真机摄像头</button>
    <button type="button" class="cam-mode-chip" id="btn-upload-essay">上传作文</button>
    <input type="file" id="essay-upload-input" accept="image/*" multiple hidden />
  </div>

  <div class="cam-right-rail">
    <div class="cam-captured-stack" id="cam-captured-stack">
      <div class="cam-thumb-box" id="btn-preview-captured" title="已拍作文缩略图">
        <img class="cam-thumb-img" id="cam-captured-thumb" alt="已拍摄页面" />
        <span class="cam-thumb-badge" id="cam-captured-count">1</span>
      </div>

      <div class="cam-go-btn-wrap">
        <button type="button" class="cam-go-btn" id="btn-go-grade" title="去批改">
          <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
            <line x1="5" y1="12" x2="19" y2="12"></line>
            <polyline points="12 5 19 12 12 19"></polyline>
          </svg>
        </button>
        <span class="cam-go-label">去批改</span>
      </div>
    </div>

    <button type="button" class="cam-rotate-btn" id="btn-cam-rotate" title="旋转画面">
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="23 4 23 10 17 10"></polyline>
        <polyline points="1 20 1 14 7 14"></polyline>
        <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
      </svg>
    </button>

    <button type="button" class="cam-shutter-btn" id="btn-cam-shutter" title="拍照">
      <svg width="56" height="56" viewBox="0 0 24 24" fill="currentColor">
        <path d="M9.4 4L7.7 6H4C2.9 6 2 6.9 2 8V19C2 20.1 2.9 21 4 21H20C21.1 21 22 20.1 22 19V8C22 6.9 21.1 6 20 6H16.3L14.6 4H9.4ZM12 17.5C9.5 17.5 7.5 15.5 7.5 13C7.5 10.5 9.5 8.5 12 8.5C14.5 8.5 16.5 10.5 16.5 13C16.5 15.5 14.5 17.5 12 17.5ZM12 15.3C13.27 15.3 14.3 14.27 14.3 13C14.3 11.73 13.27 10.7 12 10.7C10.73 10.7 9.7 11.73 9.7 13C9.7 14.27 10.73 15.3 12 15.3Z"/>
      </svg>
    </button>
  </div>
</section>
  `);
})();
