/**
 * 学情诊断 - 拍照取景、上传与深度诊断加载控制 (AI老师/学情诊断/脚本/拍照与加载交互.js)
 */
(function (global) {
  'use strict';
  const H = (global.__DiagCtx = global.__DiagCtx || {});

  function stopWebcam() {
    if (H.state.webcamStream) {
      H.state.webcamStream.getTracks().forEach(t => t.stop());
      H.state.webcamStream = null;
    }
    const video = H.$('live-camera-video');
    if (video) {
      video.srcObject = null;
      video.style.display = 'none';
    }
    const btn = H.$('btn-toggle-webcam');
    if (btn) btn.classList.remove('active');
  }

  function syncCapturedStack() {
    const stack = H.$('cam-captured-stack');
    const thumb = H.$('cam-captured-thumb');
    const badge = H.$('cam-captured-count');
    if (!stack || !thumb || !badge) return;
    if (H.state.capturedPages.length > 0) {
      const latest = H.state.capturedPages[H.state.capturedPages.length - 1];
      thumb.src = latest.pageDataUrl || latest.cameraDataUrl;
      badge.textContent = String(H.state.capturedPages.length);
      stack.classList.add('visible');
    } else {
      stack.classList.remove('visible');
      thumb.src = '';
    }
  }

  function loadCameraDemo(demoKey, keepCaptured = false) {
    H.state.demoKey = demoKey || 'sample_weak';
    H.state.camMode = 'demo';
    H.state.camRotation = 0;
    if (!keepCaptured) H.state.capturedPages = [];
    stopWebcam();

    document.querySelectorAll('.cam-mode-chip').forEach(ch => {
      ch.classList.toggle('active', ch.dataset.demo === H.state.demoKey);
    });

    const assetMap = {
      sample_mastered: 'mastered_tree',
      sample_dse_math: 'dse_math',
      sample_english: 'english_p1',
      sample_physics: 'physics_p1',
      sample_history: 'history_p1'
    };
    const assetKey = assetMap[H.state.demoKey] || 'weak_p1';
    const asset = global.DiagnosisEngine.getSampleSheetAsset(assetKey);
    const img = H.$('camera-preview-img');
    if (img) {
      img.style.display = 'block';
      img.style.transform = 'rotate(0deg)';
      img.src = asset.cameraDataUrl;
    }
    syncCapturedStack();
  }

  async function toggleWebcam() {
    if (H.state.webcamStream) {
      loadCameraDemo(H.state.demoKey);
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      H.showToast('当前环境不支持真机摄像头，请使用「上传作业」或「示例」', 2200);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false
      });
      H.state.webcamStream = stream;
      H.state.camMode = 'webcam';
      H.state.capturedPages = [];
      const video = H.$('live-camera-video');
      video.srcObject = stream;
      video.style.display = 'block';
      H.$('camera-preview-img').style.display = 'none';
      document.querySelectorAll('.cam-mode-chip').forEach(ch => ch.classList.remove('active'));
      H.$('btn-toggle-webcam').classList.add('active');
      syncCapturedStack();
      H.showToast('真机摄像头已开启，可连续拍摄多页作业后点击「去诊断」', 2000);
    } catch (e) {
      H.showToast('未能获取摄像头权限，请点击「上传作业」或「示例」体验', 2200);
    }
  }

  function handleUploadedFiles(fileList) {
    const files = Array.from(fileList || []).filter(f => !f.type || f.type.startsWith('image/'));
    if (!files.length) {
      H.showToast('请选择 JPG / PNG 格式的作业照片');
      return;
    }
    stopWebcam();
    H.state.camMode = 'upload';
    H.state.camRotation = 0;
    document.querySelectorAll('.cam-mode-chip').forEach(ch => ch.classList.remove('active'));
    H.$('btn-upload-pages').classList.add('active');

    let loaded = 0;
    files.slice(0, 6).forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        const url = String(reader.result || '');
        if (!url) return;
        const img = new Image();
        img.onload = () => {
          const maxSide = 1400;
          const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
          const cw = Math.max(200, Math.round((img.naturalWidth || 800) * scale));
          const ch = Math.max(200, Math.round((img.naturalHeight || 1000) * scale));
          const c = document.createElement('canvas');
          c.width = cw;
          c.height = ch;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, cw, ch);
          ctx.drawImage(img, 0, 0, cw, ch);
          const normUrl = c.toDataURL('image/jpeg', 0.9);
          H.state.capturedPages.push({ pageDataUrl: normUrl, cameraDataUrl: normUrl, isRealPhoto: true });
          loaded += 1;
          if (loaded === Math.min(files.length, 6)) {
            const preview = H.$('camera-preview-img');
            preview.style.display = 'block';
            preview.style.transform = 'rotate(0deg)';
            preview.src = normUrl;
            syncCapturedStack();
            H.showToast(`已导入 ${H.state.capturedPages.length} 页作业，点击右侧蓝色箭头「去诊断」`, 2200);
          }
        };
        img.src = url;
      };
      reader.readAsDataURL(file);
    });
  }

  function handleCameraShutter() {
    if (H.state.camMode === 'webcam' && H.state.webcamStream) {
      const video = H.$('live-camera-video');
      const c = H.$('live-camera-canvas');
      c.width = video.videoWidth || 1280;
      c.height = video.videoHeight || 960;
      const ctx = c.getContext('2d');
      ctx.drawImage(video, 0, 0, c.width, c.height);
      const url = c.toDataURL('image/jpeg', 0.9);
      H.state.capturedPages.push({ pageDataUrl: url, cameraDataUrl: url, isRealPhoto: true });
      syncCapturedStack();
      H.showToast(`已拍摄第 ${H.state.capturedPages.length} 页，可继续拍摄或点击「去诊断」`, 1800);
      return;
    }

    if (H.state.camMode === 'upload' && H.state.capturedPages.length) {
      H.showToast('已就绪，请点击右侧蓝色箭头「去诊断」启动 AI 深度诊断', 1800);
      return;
    }

    const keysMap = {
      sample_weak: ['weak_p1', 'weak_p2', 'weak_p3'],
      sample_mastered: ['mastered_tree'],
      sample_dse_math: ['dse_math'],
      sample_english: ['english_p1'],
      sample_physics: ['physics_p1'],
      sample_history: ['history_p1']
    };
    const keys = keysMap[H.state.demoKey] || ['weak_p1'];
    const nextAsset = global.DiagnosisEngine.getSampleSheetAsset(keys[H.state.capturedPages.length % keys.length]);
    H.state.capturedPages.push({
      pageDataUrl: nextAsset.pageDataUrl,
      cameraDataUrl: nextAsset.cameraDataUrl,
      isRealPhoto: false
    });
    syncCapturedStack();
    H.showToast(`已定格第 ${H.state.capturedPages.length} 页作业，点击「去诊断」生成报告`, 1600);
  }


  async function startDiagnosisRun(forceDemoKey) {
    const useDemo = Boolean(forceDemoKey);
    const demoKey = forceDemoKey || H.state.demoKey;
    const isReal = !useDemo && H.state.capturedPages.some(p => p.isRealPhoto);
    const pages = isReal ? H.state.capturedPages.slice() : [];

    const bgUrl = (pages[0] && pages[0].cameraDataUrl)
      || (H.state.capturedPages[0] && H.state.capturedPages[0].cameraDataUrl)
      || H.$('camera-preview-img').src;
    H.$('loading-bg-img').src = bgUrl || '';
    H.$('loading-title-text').textContent = isReal
      ? '威学AI 正在识读原稿并逐题批改...'
      : '正在载入学情诊断示例报告...';
    H.$('loading-sub-text').textContent = isReal
      ? `已提交 ${pages.length} 页原稿，正在识别学科、核验作答对错并剖析错因与采分点`
      : '正在根据示例题面数据实时计算错因归因与学科能力维度';
    const streamBox = H.$('loading-stream-box');
    if (streamBox) {
      streamBox.textContent = '';
      streamBox.classList.remove('visible');
    }
    H.showView('loading');

    const minDelay = new Promise(resolve => setTimeout(resolve, isReal ? 650 : 820));
    const [result] = await Promise.all([
      global.DiagnosisEngine.analyzeHomeworkForDiagnosis({
        pages,
        isRealPhoto: isReal,
        demoKey,
        subjectHint: H.state.subjectHint || '自动识别',
        onProgress: (prog) => {
          if (!prog || H.state.currentView !== 'loading') return;
          if (prog.message && H.$('loading-sub-text')) {
            const sec = prog.elapsedMs > 0 ? ` (${(prog.elapsedMs / 1000).toFixed(1)}s)` : '';
            H.$('loading-sub-text').textContent = prog.message + sec;
          }
          if (prog.thoughtText && streamBox) {
            streamBox.textContent = prog.thoughtText;
            streamBox.classList.add('visible');
            streamBox.scrollTop = streamBox.scrollHeight;
          }
        }
      }),
      minDelay
    ]);

    if (streamBox) streamBox.classList.remove('visible');

    if (H.state.currentView !== 'loading') return;
    if (result && result.report) {
      if (isReal && !result.fromAi) {
        H.showToast('本地 AI 服务未在线，已结合原稿为你生成离线诊断报告', 2400);
      }
      H.openReportView(result.report, { returnView: 'camera' });
    } else {
      H.showView('camera');
      H.showToast('诊断失败，请重试');
    }
  }


  H.stopWebcam = stopWebcam;
  H.syncCapturedStack = syncCapturedStack;
  H.loadCameraDemo = loadCameraDemo;
  H.toggleWebcam = toggleWebcam;
  H.handleUploadedFiles = handleUploadedFiles;
  H.handleCameraShutter = handleCameraShutter;
  H.startDiagnosisRun = startDiagnosisRun;
})(window);
