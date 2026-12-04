/**
 * 学情诊断 - 拍作业/试卷取景页面 (页面/拍照取景页面.js)
 */
(function (global) {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
      <!-- ==================== 视图 1：拍作业/试卷取景页 ==================== -->
      <section id="view-camera" class="diag-view active">
        <div class="camera-stage">
          <img id="camera-preview-img" alt="学情诊断拍摄预览" />
          <video id="live-camera-video" autoplay playsinline muted></video>
          <canvas id="live-camera-canvas" style="display:none;"></canvas>
          <svg id="cam-quad-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
            <polygon id="cam-quad-poly" points="25,4 76,4 71,86 29,84" fill="none" stroke="#3b82f6" stroke-width="0.45" vector-effect="non-scaling-stroke" />
          </svg>
        </div>

        <div class="cam-topbar">
          <div class="cam-top-left">
            <button type="button" class="cam-back-btn" id="btn-cam-back" title="返回 AI 老师">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
            <div class="cam-badge-pill" id="cam-profile-badge">AI 全科学情诊断 · 香港DSE 中六</div>
          </div>
          <div class="cam-top-actions">
            <button type="button" class="cam-top-pill" id="btn-cam-subject-hint" title="点击切换预设学科（默认拍照后AI自动识别）">学科：自动识别</button>
            <button type="button" class="cam-top-pill" id="btn-open-sample">示例</button>
            <button type="button" class="cam-top-pill" id="btn-open-history">诊断记录</button>
          </div>
        </div>

        <div class="cam-bottom-left" style="flex-wrap:wrap;max-width:1460px;">
          <button type="button" class="cam-mode-chip active" data-demo="sample_weak">数学(薄弱3页)</button>
          <button type="button" class="cam-mode-chip" data-demo="sample_mastered">数学(全掌握)</button>
          <button type="button" class="cam-mode-chip" data-demo="sample_english">英语(语法阅读)</button>
          <button type="button" class="cam-mode-chip" data-demo="sample_physics">物理(力学实验)</button>
          <button type="button" class="cam-mode-chip" data-demo="sample_history">历史(材料解析)</button>
          <button type="button" class="cam-mode-chip" id="btn-toggle-webcam">真机摄像头</button>
          <button type="button" class="cam-mode-chip" id="btn-upload-pages">上传作业/试卷</button>
          <input type="file" id="diag-upload-input" accept="image/*" multiple hidden />
        </div>

        <div class="cam-right-rail">
          <div class="cam-captured-stack" id="cam-captured-stack">
            <div class="cam-thumb-box">
              <img class="cam-thumb-img" id="cam-captured-thumb" alt="已拍摄页" />
              <span class="cam-thumb-badge" id="cam-captured-count">1</span>
            </div>
            <div class="cam-go-wrap">
              <button type="button" class="cam-go-btn" id="btn-go-diagnose" title="开始 AI 学情诊断">
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </button>
              <span class="cam-go-label">去诊断</span>
            </div>
          </div>

          <button type="button" class="cam-rotate-btn" id="btn-cam-rotate" title="旋转画面">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="23 4 23 10 17 10"></polyline>
              <polyline points="1 20 1 14 7 14"></polyline>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
            </svg>
          </button>

          <button type="button" class="cam-shutter-btn" id="btn-cam-shutter" title="拍照定格">
            <svg width="52" height="52" viewBox="0 0 24 24" fill="currentColor">
              <path d="M9.4 4L7.7 6H4C2.9 6 2 6.9 2 8V19C2 20.1 2.9 21 4 21H20C21.1 21 22 20.1 22 19V8C22 6.9 21.1 6 20 6H16.3L14.6 4H9.4ZM12 17.5C9.5 17.5 7.5 15.5 7.5 13C7.5 10.5 9.5 8.5 12 8.5C14.5 8.5 16.5 10.5 16.5 13C16.5 15.5 14.5 17.5 12 17.5ZM12 15.3C13.27 15.3 14.3 14.27 14.3 13C14.3 11.73 13.27 10.7 12 10.7C10.73 10.7 9.7 11.73 9.7 13C9.7 14.27 10.73 15.3 12 15.3Z"/>
            </svg>
          </button>
        </div>
      </section>

    `);
  }
})(window);
