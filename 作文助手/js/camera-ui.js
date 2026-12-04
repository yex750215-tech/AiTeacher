/**
 * 拍作文模块：学科切换、真机摄像头、上传照片、旋转拍照与 AI 识字加载过渡
 */
(function (global) {
  'use strict';

  const C = global._EssayCtx;
  const {
    state, $, getActiveGrade, getSampleForCurrentSubject,
    cycleDseGrade, showToast, hideToast, stopSpeak, showView
  } = C;

  function syncCapturedStackUi() {
    const stack = $('cam-captured-stack');
    const thumb = $('cam-captured-thumb');
    const badge = $('cam-captured-count');
    if (!stack || !thumb || !badge) return;

    if (state.capturedPages.length > 0) {
      const latest = state.capturedPages[state.capturedPages.length - 1];
      thumb.src = latest.pageDataUrl || latest.cameraDataUrl || '';
      badge.textContent = String(state.capturedPages.length);
      stack.classList.add('visible');
    } else {
      stack.classList.remove('visible');
      thumb.src = '';
    }
  }

  function stopWebcam() {
    if (state.webcamStream) {
      try { state.webcamStream.getTracks().forEach(t => t.stop()); } catch (e) {}
      state.webcamStream = null;
    }
    const video = $('live-camera-video');
    if (video) {
      video.srcObject = null;
      video.style.display = 'none';
    }
    const btn = $('btn-toggle-webcam');
    if (btn) btn.classList.remove('active');
  }

  function loadSubjectDemo(subject, keepCaptured = false) {
    state.subject = subject === 'english' ? 'english' : 'chinese';
    state.camMode = 'sample';
    state.camRotation = 0;
    state.uploadedDataUrl = '';
    state.pendingAnalysisPromise = null;
    if (!keepCaptured) state.capturedPages = [];
    stopWebcam();

    document.querySelectorAll('.cam-subj-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.subject === state.subject);
    });
    document.querySelectorAll('.cam-mode-chip').forEach(c => {
      c.classList.toggle('active', c.dataset.camMode === 'sample');
    });

    const { grade } = global.EssayEngine.getActiveWritingContext(state.subject, state.activeGrade);
    state.activeGrade = grade;
    if ($('btn-cam-dse-grade')) {
      $('btn-cam-dse-grade').textContent = `标准：${grade}`;
    }

    const sample = getSampleForCurrentSubject();
    state.sampleTemplate = sample;

    const previewImg = $('camera-preview-img');
    previewImg.style.display = 'block';
    previewImg.style.transform = 'rotate(0deg)';
    previewImg.src = sample.cameraDataUrl;

    const poly = $('cam-quad-poly');
    if (poly) {
      poly.setAttribute('points', sample.quadPoints || '22,4 78,4 74,88 26,88');
    }
    syncCapturedStackUi();
  }

  function rotateCameraView() {
    state.camRotation = (state.camRotation + 90) % 360;
    const previewImg = $('camera-preview-img');
    if (previewImg) {
      previewImg.style.transform = `rotate(${state.camRotation}deg)`;
    }
  }

  async function toggleWebcam() {
    if (state.webcamStream) {
      stopWebcam();
      loadSubjectDemo(state.subject);
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('当前环境不支持真机摄像头，可使用「上传作文」或「示例」', 2200);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1600 }, height: { ideal: 1200 } },
        audio: false
      });
      state.webcamStream = stream;
      state.camMode = 'webcam';
      state.uploadedDataUrl = '';
      state.capturedPages = [];
      syncCapturedStackUi();

      const video = $('live-camera-video');
      video.srcObject = stream;
      video.style.display = 'block';
      $('camera-preview-img').style.display = 'none';
      $('cam-quad-poly').setAttribute('points', '16,6 84,6 84,92 16,92');

      document.querySelectorAll('.cam-mode-chip').forEach(c => c.classList.remove('active'));
      $('btn-toggle-webcam').classList.add('active');
      showToast('真机摄像头已开启，请对准作文本点击下方拍照按钮', 2200);
    } catch (err) {
      showToast('未检测到可用摄像头或权限未开启，请用「上传作文」', 2200);
    }
  }

  function captureRotatedDataUrl(sourceEl, srcW, srcH, rotationDeg) {
    const swap = rotationDeg === 90 || rotationDeg === 270;
    const w = Math.min(1600, Math.max(400, swap ? srcH : srcW));
    const h = Math.round(w * ((swap ? srcW : srcH) / Math.max(1, (swap ? srcH : srcW))));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate((rotationDeg * Math.PI) / 180);
    const drawW = swap ? h : w;
    const drawH = swap ? w : h;
    ctx.drawImage(sourceEl, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
    return c.toDataURL('image/jpeg', 0.92);
  }

  function handleCameraShutter() {
    if (state.camMode === 'webcam' && state.webcamStream) {
      const video = $('live-camera-video');
      const vw = video.videoWidth || 1280;
      const vh = video.videoHeight || 960;
      const dataUrl = captureRotatedDataUrl(video, vw, vh, state.camRotation);
      state.capturedPages.push({ cameraDataUrl: dataUrl, pageDataUrl: dataUrl, isRealPhoto: true });
      state.pendingAnalysisPromise = global.EssayEngine.analyzeUploadedEssay({
        imageDataUrl: dataUrl,
        subject: state.subject,
        gradeLevel: getActiveGrade()
      });
      syncCapturedStackUi();
      showToast('已拍摄作文页面，可点击右上蓝色箭头「去批改」', 1800);
      return;
    }

    if (state.camMode === 'upload' && state.uploadedDataUrl) {
      const imgEl = $('camera-preview-img');
      const dataUrl = state.camRotation
        ? captureRotatedDataUrl(imgEl, imgEl.naturalWidth || 1000, imgEl.naturalHeight || 1280, state.camRotation)
        : state.uploadedDataUrl;
      state.capturedPages = [{ cameraDataUrl: dataUrl, pageDataUrl: dataUrl, isRealPhoto: true }];
      syncCapturedStackUi();
      showToast('已定格作文图片，点击「去批改」开始 AI 全文精批', 1800);
      return;
    }

    const sample = state.sampleTemplate || getSampleForCurrentSubject();
    state.sampleTemplate = sample;
    state.capturedPages.push({
      cameraDataUrl: sample.cameraDataUrl,
      pageDataUrl: sample.pageDataUrl,
      isRealPhoto: false
    });
    syncCapturedStackUi();
  }

  function handleUploadedEssayFile(file) {
    if (!file) return;
    if (file.type && !file.type.startsWith('image/')) {
      showToast('请选择 JPG / PNG 格式的作文照片', 2000);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      if (!rawUrl) return;
      const img = new Image();
      img.onload = () => {
        stopWebcam();
        state.camMode = 'upload';
        state.camRotation = 0;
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
        const normUrl = c.toDataURL('image/jpeg', 0.92);

        state.uploadedDataUrl = normUrl;
        const previewImg = $('camera-preview-img');
        previewImg.style.display = 'block';
        previewImg.style.transform = 'rotate(0deg)';
        previewImg.src = normUrl;
        $('cam-quad-poly').setAttribute('points', '10,6 90,6 90,94 10,94');

        document.querySelectorAll('.cam-mode-chip').forEach(chEl => chEl.classList.remove('active'));
        $('btn-upload-essay').classList.add('active');

        state.capturedPages = [{ cameraDataUrl: normUrl, pageDataUrl: normUrl, isRealPhoto: true }];
        syncCapturedStackUi();

        state.pendingAnalysisPromise = global.EssayEngine.analyzeUploadedEssay({
          imageDataUrl: normUrl,
          subject: state.subject,
          gradeLevel: getActiveGrade()
        });
        showToast('已上传作文，AI 正在预识读，点击「去批改」查看详细结果', 2200);
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  }

  function runSampleGrading(sampleObj) {
    const sample = sampleObj || state.sampleTemplate || getSampleForCurrentSubject();
    state.sampleTemplate = sample;
    $('loading-bg-img').src = sample.cameraDataUrl;
    $('loading-title-text').textContent = 'AI 名师正在全文识字与精批...';
    $('loading-sub-text').textContent = state.subject === 'english'
      ? '正在评估语法词汇、段落连贯度、拼写纠错与地道润色'
      : '正在分析中心思想、段落结构、错字订正与优美句式';
    showView('loading');
    setTimeout(() => {
      global.EssayResultUi.openEssayResult(sample, { saveHistory: true });
    }, 650);
  }

  async function startEssayGrading() {
    hideToast();
    const latest = state.capturedPages[state.capturedPages.length - 1];
    const isReal = Boolean(latest && latest.isRealPhoto) || state.camMode === 'upload' || state.camMode === 'webcam';

    if (!isReal) {
      runSampleGrading();
      return;
    }

    const pageUrl = (latest && latest.pageDataUrl) || state.uploadedDataUrl;
    if (!pageUrl) {
      showToast('请先拍照或上传作文照片', 1800);
      return;
    }

    $('loading-bg-img').src = pageUrl;
    $('loading-title-text').textContent = 'AI 视觉正在逐行识读作文字迹...';
    $('loading-sub-text').textContent = '正在评估五维得分、标注错别字并生成逐句润色建议';
    showView('loading');

    try {
      const activeGrade = getActiveGrade();
      const promise = state.pendingAnalysisPromise || global.EssayEngine.analyzeUploadedEssay({
        imageDataUrl: pageUrl,
        subject: state.subject,
        gradeLevel: activeGrade
      });
      state.pendingAnalysisPromise = null;
      const result = await promise;
      if (state.currentView !== 'loading') return;
      if (result && result.essay) {
        if (!result.ok) {
          showToast('AI 服务繁忙，已为你生成基础批改框架', 2200);
        }
        global.EssayResultUi.openEssayResult(result.essay, { saveHistory: true });
      }
    } catch (e) {
      showView('camera');
      showToast('作文识别超时，请重试', 2200);
    }
  }

  function init() {
    $('btn-cam-back').addEventListener('click', () => {
      stopSpeak();
      stopWebcam();
      const vp = $('viewport-container');
      if (vp) vp.classList.add('page-leaving');
      setTimeout(() => {
        const fromTutor = new URLSearchParams(global.location.search).get('from') === 'tutor';
        global.location.href = fromTutor ? '../一对一辅导/index.html' : '../AI老师/index.html';
      }, 160);
    });

    document.querySelectorAll('.cam-subj-btn').forEach(btn => {
      btn.addEventListener('click', () => loadSubjectDemo(btn.dataset.subject));
    });

    $('btn-load-sample').addEventListener('click', () => global.EssayModalsUi.openSampleModal());
    $('btn-open-history').addEventListener('click', () => global.EssayHistoryUi.openHistoryView());

    document.querySelector('.cam-mode-chip[data-cam-mode="sample"]').addEventListener('click', () => {
      loadSubjectDemo(state.subject);
    });
    $('btn-toggle-webcam').addEventListener('click', toggleWebcam);
    $('btn-upload-essay').addEventListener('click', () => {
      const inp = $('essay-upload-input');
      inp.value = '';
      inp.click();
    });
    $('essay-upload-input').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleUploadedEssayFile(file);
    });

    $('btn-cam-rotate').addEventListener('click', rotateCameraView);
    $('btn-cam-shutter').addEventListener('click', handleCameraShutter);
    $('btn-go-grade').addEventListener('click', startEssayGrading);
    $('btn-preview-captured').addEventListener('click', () => {
      const last = state.capturedPages[state.capturedPages.length - 1];
      if (last) showToast(`已拍摄第 ${state.capturedPages.length} 页作文，点击下方蓝色箭头「去批改」`, 1800);
    });

    if ($('btn-cam-dse-grade')) {
      $('btn-cam-dse-grade').addEventListener('click', () => {
        const next = cycleDseGrade(state.activeGrade);
        loadSubjectDemo(state.subject);
        showToast(`已切换年级标准：${next}`, 1800);
      });
    }
  }

  global.EssayCameraUi = {
    loadSubjectDemo,
    runSampleGrading,
    init
  };
})(window);
