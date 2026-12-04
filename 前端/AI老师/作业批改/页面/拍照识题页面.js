/**
 * 作业批改 - 拍照识题页面 (页面/拍照识题页面.js)
 */
(function (global) {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (vp) {
    const isDirect1v1 = new URLSearchParams(window.location.search).get('view') === '1v1';
    vp.insertAdjacentHTML('beforeend', `
      <!-- ==================== 视图 1：拍照识题 ==================== -->
      <section id="view-camera" class="hw-view${isDirect1v1 ? '' : ' active'}">
        <div class="camera-stage" id="camera-stage">
          <img id="camera-preview-img" alt="作业拍摄取景预览" />
          <canvas id="live-camera-canvas" width="1280" height="768"></canvas>
          <video id="live-camera-video" autoplay playsinline muted disablepictureinpicture disableremoteplayback></video>
          <svg id="doc-quad-svg" viewBox="0 0 2000 1200" preserveAspectRatio="none"></svg>
        </div>

        <div id="shutter-flash"></div>

        <div class="camera-topbar">
          <button type="button" class="cam-back-btn" id="btn-cam-back" title="返回 AI 老师">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>
          <div class="cam-top-actions">
            <button type="button" class="cam-history-btn" id="btn-hw-sample">示例</button>
            <button type="button" class="cam-history-btn" id="btn-open-history">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="8" y1="13" x2="16" y2="13"></line>
                <line x1="8" y1="17" x2="13" y2="17"></line>
              </svg>
              批改记录
            </button>
          </div>
        </div>

        <div class="cam-source-bar">
          <button type="button" class="cam-chip active" data-sample="sample_arithmetic">小学计算题示例</button>
          <button type="button" class="cam-chip" data-sample="sample_trig">高中三角函数示例</button>
          <button type="button" class="cam-chip" id="btn-toggle-webcam">真机摄像头</button>
          <button type="button" class="cam-chip" id="btn-upload-homework">上传作业</button>
          <input type="file" id="homework-upload-input" accept="image/*" hidden />
        </div>

        <div class="cam-right-controls">
          <button type="button" class="cam-shutter-btn" id="btn-cam-shutter" title="拍照批改">
            <div class="cam-shutter-inner">
              <svg width="62" height="62" viewBox="0 0 64 64" fill="none">
                <path fill="#FFFFFF" d="M22.5 13C24 10.6 25.8 9.5 28.5 9.5H35.5C38.2 9.5 40 10.6 41.5 13L44 17H51C55.4 17 59 20.6 59 25V46C59 50.4 55.4 54 51 54H13C8.6 54 5 50.4 5 46V25C5 20.6 8.6 17 13 17H20L22.5 13Z"/>
                <circle cx="32" cy="35" r="10.5" fill="#2478FF"/>
                <circle cx="32" cy="35" r="5.5" fill="#FFFFFF"/>
                <circle cx="48.5" cy="24.5" r="2.4" fill="#2478FF" opacity="0.85"/>
              </svg>
            </div>
          </button>
        </div>
      </section>

    `);
  }
})(window);
