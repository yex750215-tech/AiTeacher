/**
 * 作业批改 - 相似题视频讲解播放器弹窗 (AI老师/作业批改/弹窗/视频讲解弹窗.js)
 */
(function (global) {
  'use strict';
  const H = (global.__HwCtx = global.__HwCtx || {});
  const vp = document.getElementById('viewport-container');
  if (vp) vp.insertAdjacentHTML('beforeend', `
      <!-- ==================== 弹窗：相似题视频讲解播放器 ==================== -->
      <div class="hw-modal-backdrop" id="video-preview-modal">
        <div class="video-modal-card">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
            <div style="font-size:24px;font-weight:600;">相似题视频讲解 · 名师母题精讲</div>
            <button type="button" id="btn-close-video" style="width:40px;height:40px;border-radius:50%;border:none;background:rgba(255,255,255,0.14);color:#fff;font-size:20px;cursor:pointer;">✕</button>
          </div>
          <div style="height:360px;border-radius:18px;background:radial-gradient(circle at 30% 30%,#234736,#142c21);padding:28px;display:flex;flex-direction:column;justify-content:space-between;border:6px solid #a87144;">
            <div id="video-board-question" style="font-size:22px;color:#e2e8f0;line-height:34px;"></div>
            <div id="video-board-subtitle" style="padding:14px 18px;border-radius:12px;background:rgba(0,0,0,0.45);color:#fde68a;font-size:22px;line-height:32px;">
              【第1步】先确定目标区间上的复合角范围 θ = ωx + φ...
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:16px;margin-top:18px;">
            <button type="button" id="btn-video-play-toggle" style="height:44px;padding:0 20px;border-radius:22px;border:none;background:#3b82f6;color:#fff;font-size:18px;font-weight:600;cursor:pointer;">❚❚ 暂停</button>
            <input type="range" id="video-progress-slider" min="0" max="100" value="18" style="flex:1;accent-color:#3b82f6;cursor:pointer;" />
            <span id="video-time-label" style="font-size:18px;color:#cbd5e1;">00:52 / 04:50</span>
          </div>
        </div>
      </div>

  `);

  function updateVideoUi() {
    const pct = H.state.videoProgress;
    H.$('video-progress-slider').value = pct;
    const totalSec = 290;
    const curSec = Math.round((pct / 100) * totalSec);
    const fmt = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    H.$('video-time-label').textContent = `${fmt(curSec)} / 04:50`;
    const subEl = H.$('video-board-subtitle');
    if (pct < 33) {
      subEl.textContent = '【第1步】先把函数解析式化成标准型，找准 ω 和初始相位 φ 的区间位置。';
    } else if (pct < 66) {
      subEl.textContent = '【第2步】画正弦图像草图，找出在区间 (π/8, π/4) 内单调递减时的半周期限制条件。';
    } else {
      subEl.textContent = '【第3步】代入区间端点检验 k 的整数取值，确定唯一正解 ω = 2。';
    }
  }

  function startVideoPlayback() {
    clearInterval(H.state.videoTimer);
    H.state.videoPlaying = true;
    H.$('btn-video-play-toggle').textContent = '❚❚ 暂停';
    H.state.videoTimer = setInterval(() => {
      H.state.videoProgress = H.state.videoProgress >= 100 ? 0 : H.state.videoProgress + 2;
      updateVideoUi();
    }, 500);
  }

  function stopVideoPlayback() {
    H.state.videoPlaying = false;
    clearInterval(H.state.videoTimer);
    H.$('btn-video-play-toggle').textContent = '▶ 播放';
  }


  H.updateVideoUi = updateVideoUi;
  H.startVideoPlayback = startVideoPlayback;
  H.stopVideoPlayback = stopVideoPlayback;
})(window);
