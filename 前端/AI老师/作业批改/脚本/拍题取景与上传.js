/**
 * 作业批改 - 摄像头取景、示例加载、图片上传与拍照批改 (前端/AI老师/作业批改/脚本/拍题取景与上传.js)
 */
(function (global) {
  'use strict';
  const H = (global.__HwCtx = global.__HwCtx || {});
  const renderDetectedQuestionBoxes = (...a) => H.renderDetectedQuestionBoxes(...a);
  const detectQuestionBoxesFromCanvas = (...a) => H.detectQuestionBoxesFromCanvas(...a);
  const recognizeQuestionsFromCanvas = (...a) => H.recognizeQuestionsFromCanvas(...a);
  const mapBoxesToUploadedContain = (...a) => H.mapBoxesToUploadedContain(...a);
  const fuseVisionQuestionsWithCv = (...a) => H.fuseVisionQuestionsWithCv(...a);

  function clearSourceBarActive() {
    document.querySelectorAll('.cam-chip').forEach(btn => btn.classList.remove('active'));
  }

  function loadCameraSample(sampleId) {
    H.state.currentSampleId = sampleId;
    H.state.uploadedAiPromise = null;
    H.state.uploadedAiSampleId = null;
    stopWebcam();
    H.state.camRotation = 0;
    const previewImg = H.$('camera-preview-img');
    if (previewImg) {
      previewImg.style.transform = '';
      previewImg.style.display = 'block';
      previewImg.classList.remove('is-uploaded');
    }

    H.state.sample = sampleId === 'sample_trig'
      ? window.HomeworkEngine.generateSampleTrig()
      : window.HomeworkEngine.generateSampleArithmetic();

    if (previewImg) previewImg.src = H.state.sample.cameraDataUrl;
    renderDetectedQuestionBoxes(H.state.sample.cameraQuestionBoxes || []);

    clearSourceBarActive();
    document.querySelectorAll('.cam-chip[data-sample]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.sample === sampleId);
    });
  }


  function handleUploadedHomeworkFile(file) {
    if (!file) return;
    if (file.type && !file.type.startsWith('image/')) {
      H.showToast('请选择图片格式的作业文件（JPG / PNG）');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      if (!rawUrl) {
        H.showToast('图片读取失败，请重试');
        return;
      }
      const img = new Image();
      img.onload = () => {
        const iw = img.naturalWidth || img.width || 1200;
        const ih = img.naturalHeight || img.height || 900;
        const scale = Math.min(1, 1600 / Math.max(iw, ih));
        const nw = Math.max(80, Math.round(iw * scale));
        const nh = Math.max(80, Math.round(ih * scale));

        const normCanvas = document.createElement('canvas');
        normCanvas.width = nw;
        normCanvas.height = nh;
        const nctx = normCanvas.getContext('2d');
        if (nctx) {
          nctx.fillStyle = '#ffffff';
          nctx.fillRect(0, 0, nw, nh);
          nctx.drawImage(img, 0, 0, nw, nh);
        }
        const cleanPageUrl = normCanvas.toDataURL('image/jpeg', 0.92);

        const detectedInImage = detectQuestionBoxesFromCanvas(normCanvas);
        const recognizedItems = recognizeQuestionsFromCanvas(normCanvas, detectedInImage);
        const cameraViewBoxes = mapBoxesToUploadedContain(nw, nh, detectedInImage);

        stopWebcam();
        H.state.camRotation = 0;
        const customSample = window.HomeworkEngine.buildCustomPhotoSample(cleanPageUrl, cleanPageUrl, recognizedItems);
        customSample.cameraQuestionBoxes = cameraViewBoxes;
        customSample._detectedPageBoxes = detectedInImage;
        customSample._uploadWidth = nw;
        customSample._uploadHeight = nh;
        customSample._visionResolved = false;
        H.state.sample = customSample;
        H.state.currentSampleId = customSample.sampleId;

        const previewImg = H.$('camera-preview-img');
        if (previewImg) {
          previewImg.style.transform = '';
          previewImg.style.display = 'block';
          previewImg.classList.add('is-uploaded');
          previewImg.src = cleanPageUrl;
        }
        renderDetectedQuestionBoxes(cameraViewBoxes);

        clearSourceBarActive();
        const uploadBtn = H.$('btn-upload-homework');
        if (uploadBtn) uploadBtn.classList.add('active');

        const targetSampleId = customSample.sampleId;
        H.state.uploadedAiSampleId = targetSampleId;
        H.state.uploadedAiPromise = null;

        if (window.AiBridge && typeof window.AiBridge.recognizeHomework === 'function') {
          H.showToast(
            cameraViewBoxes.length
              ? `已框选 ${cameraViewBoxes.length} 处题目，正在调用 AI 核验识别全部题目...`
              : '正在调用 AI 视觉检测作业中的全部题目...',
            2600
          );
          H.state.uploadedAiPromise = (async () => {
            try {
              const health = typeof window.AiBridge.checkHealth === 'function'
                ? await window.AiBridge.checkHealth()
                : { online: true };
              if (!health || !health.online) return null;
              const visionRes = await window.AiBridge.recognizeHomework({
                imageDataUrl: cleanPageUrl,
                boxesHint: detectedInImage
              });
              if (visionRes && visionRes.ok && Array.isArray(visionRes.questions) && visionRes.questions.length
                && H.state.sample && H.state.sample.sampleId === targetSampleId) {
                const fused = fuseVisionQuestionsWithCv(detectedInImage, visionRes.questions);
                const upgraded = window.HomeworkEngine.buildCustomPhotoSample(
                  cleanPageUrl,
                  cleanPageUrl,
                  fused,
                  visionRes.title
                );
                upgraded.sampleId = targetSampleId;
                upgraded._detectedPageBoxes = fused.map(it => it.box);
                upgraded._uploadWidth = nw;
                upgraded._uploadHeight = nh;
                upgraded._visionResolved = true;
                upgraded.cameraQuestionBoxes = mapBoxesToUploadedContain(nw, nh, upgraded._detectedPageBoxes);
                H.state.sample = upgraded;

                if (H.state.currentView === 'camera' && !H.state.webcamActive) {
                  renderDetectedQuestionBoxes(upgraded.cameraQuestionBoxes);
                  const msg = visionRes.ocrFallback && visionRes.authRequired
                    ? `AI 登录态已失效，已启用本地 OCR 精准识别 ${upgraded.questions.length} 道题目`
                    : `AI 已精准识别 ${upgraded.questions.length} 道题目，点击右侧快门查看批改结果`;
                  H.showToast(msg, 2600);
                }
                return upgraded;
              }
            } catch (e) {}
            return null;
          })();
        } else {
          H.showToast(
            cameraViewBoxes.length
              ? `已上传作业并检测到 ${cameraViewBoxes.length} 处题目，点击右侧快门开始批改`
              : '已上传作业图片，点击右侧快门开始批改',
            2400
          );
        }
      };
      img.onerror = () => H.showToast('无法解析该图片文件，请换一张图片重试');
      img.src = rawUrl;
    };
    reader.onerror = () => H.showToast('读取图片失败，请重试');
    reader.readAsDataURL(file);
  }

  function startWebcamLoop() {
    const video = H.$('live-camera-video');
    const canvas = H.$('live-camera-canvas');
    if (!video || !canvas) return;
    const ctx = canvas.getContext('2d');

    const drawFrame = () => {
      if (!H.state.webcamActive) return;
      if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0 && ctx) {
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        const cw = canvas.width;
        const ch = canvas.height;
        const scale = Math.max(cw / vw, ch / vh);
        const dw = vw * scale;
        const dh = vh * scale;
        const dx = (cw - dw) / 2;
        const dy = (ch - dh) / 2;
        ctx.drawImage(video, dx, dy, dw, dh);
      }
      H.state.webcamRafId = requestAnimationFrame(drawFrame);
    };
    H.state.webcamRafId = requestAnimationFrame(drawFrame);

    clearInterval(H.state.webcamDetectTimer);
    H.state.webcamDetectTimer = setInterval(() => {
      if (!H.state.webcamActive || !video || video.videoWidth <= 0) return;
      const found = detectQuestionBoxesFromCanvas(canvas);
      if (found.length > 0) {
        H.state.detectMissStreak = 0;
        H.state.detectHitStreak++;
        if (H.state.detectHitStreak >= 2) {
          if (H.state.detectedQuestionBoxes.length === found.length) {
            H.state.detectedQuestionBoxes = found.map((b, idx) => {
              const prev = H.state.detectedQuestionBoxes[idx];
              const k = 0.45;
              return {
                x: prev.x + (b.x - prev.x) * k,
                y: prev.y + (b.y - prev.y) * k,
                w: prev.w + (b.w - prev.w) * k,
                h: prev.h + (b.h - prev.h) * k,
                label: b.label
              };
            });
          } else {
            H.state.detectedQuestionBoxes = found;
          }
          renderDetectedQuestionBoxes(H.state.detectedQuestionBoxes);
        }
      } else {
        H.state.detectHitStreak = 0;
        H.state.detectMissStreak++;
        if (H.state.detectMissStreak >= 2 && H.state.detectedQuestionBoxes.length > 0) {
          H.state.detectedQuestionBoxes = [];
          renderDetectedQuestionBoxes([]);
        }
      }
    }, 180);
  }

  async function toggleWebcam() {
    const video = H.$('live-camera-video');
    const canvas = H.$('live-camera-canvas');
    const previewImg = H.$('camera-preview-img');
    const btn = H.$('btn-toggle-webcam');
    if (H.state.webcamActive) {
      loadCameraSample(H.state.currentSampleId || 'sample_arithmetic');
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      H.showToast('当前环境不支持摄像头，可使用样本或本地传图');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      H.state.uploadedAiPromise = null;
      H.state.uploadedAiSampleId = null;
      H.state.webcamStream = stream;
      H.state.webcamActive = true;
      H.state.detectedQuestionBoxes = [];
      H.state.detectHitStreak = 0;
      H.state.detectMissStreak = 0;
      renderDetectedQuestionBoxes([]);

      video.disablePictureInPicture = true;
      video.srcObject = stream;
      try { await video.play(); } catch (e) {}

      if (previewImg) {
        previewImg.style.display = 'none';
        previewImg.classList.remove('is-uploaded');
      }
      if (canvas) canvas.style.display = 'block';
      clearSourceBarActive();
      if (btn) btn.classList.add('active');
      startWebcamLoop();
      H.showToast('真机摄像头已开启，请对准作业题目后点击快门');
    } catch (err) {
      H.showToast('未能获取摄像头权限，请使用示例或上传图片');
    }
  }

  function stopWebcam() {
    H.state.webcamActive = false;
    if (H.state.webcamRafId) {
      cancelAnimationFrame(H.state.webcamRafId);
      H.state.webcamRafId = null;
    }
    if (H.state.webcamDetectTimer) {
      clearInterval(H.state.webcamDetectTimer);
      H.state.webcamDetectTimer = null;
    }
    H.state.detectedQuestionBoxes = [];
    H.state.detectHitStreak = 0;
    H.state.detectMissStreak = 0;
    const canvas = H.$('live-camera-canvas');
    const previewImg = H.$('camera-preview-img');
    const video = H.$('live-camera-video');
    if (canvas) canvas.style.display = 'none';
    if (previewImg) previewImg.style.display = 'block';
    if (video) video.srcObject = null;
    if (H.state.webcamStream) {
      H.state.webcamStream.getTracks().forEach(t => t.stop());
      H.state.webcamStream = null;
    }
    const btn = H.$('btn-toggle-webcam');
    if (btn) btn.classList.remove('active');
  }

  async function triggerShutterAndGrade() {
    const flash = H.$('shutter-flash');
    if (flash) {
      flash.classList.remove('flash');
      void flash.offsetWidth;
      flash.classList.add('flash');
    }

    // 若真机摄像头开启，截取与取景框完全一致的画布帧并识别题目与答案
    if (H.state.webcamActive) {
      const canvas = H.$('live-camera-canvas');
      if (canvas && canvas.width > 0) {
        const finalDetected = H.state.detectedQuestionBoxes.length
          ? H.state.detectedQuestionBoxes.slice()
          : detectQuestionBoxesFromCanvas(canvas);
        const recognizedItems = recognizeQuestionsFromCanvas(canvas, finalDetected);
        const captured = canvas.toDataURL('image/jpeg', 0.92);
        H.state.sample = window.HomeworkEngine.buildCustomPhotoSample(captured, captured, recognizedItems);
        H.state.sample._detectedPageBoxes = finalDetected;
        H.state.currentSampleId = H.state.sample.sampleId;
        stopWebcam();
      }
    }

    if (!H.state.sample) loadCameraSample('sample_arithmetic');
    const toast = H.$('dark-center-toast');
    if (toast) toast.classList.remove('show');
    const targetSampleId = H.state.sample.sampleId;
    H.$('loading-bg-img').src = H.state.sample.cameraDataUrl;
    H.$('loading-sub-status').textContent = '正在自动定位题目区域与作答结果...';
    H.showView('loading');

    const minDelay = new Promise(resolve => setTimeout(resolve, 1080));
    const statusTid = setTimeout(() => {
      if (H.state.currentView === 'loading' && H.state.sample && H.state.sample.sampleId === targetSampleId) {
        H.$('loading-sub-status').textContent = `已定位 ${H.state.sample.questions.length} 道题目，正在批改解析...`;
      }
    }, 520);

    // 若本地 AI 视觉桥接在线且为实拍/上传图片，优先等待或调用多模态视觉识别全部题目与解答
    if (String(targetSampleId).startsWith('custom_') && !(H.state.sample && H.state.sample._visionResolved)) {
      if (H.state.uploadedAiPromise && H.state.uploadedAiSampleId === targetSampleId) {
        H.$('loading-sub-status').textContent = '正在等待 AI 视觉完成逐题识别与批改...';
        try { await H.state.uploadedAiPromise; } catch (e) {}
      } else if (window.AiBridge
        && typeof window.AiBridge.checkHealth === 'function'
        && typeof window.AiBridge.recognizeHomework === 'function') {
        try {
          const health = await window.AiBridge.checkHealth();
          if (health && health.online && H.state.currentView === 'loading' && H.state.sample && H.state.sample.sampleId === targetSampleId) {
            H.$('loading-sub-status').textContent = '正在调用 AI 视觉逐题识别与核算...';
            const visionRes = await window.AiBridge.recognizeHomework({
              imageDataUrl: H.state.sample.pageDataUrl,
              boxesHint: H.state.sample._detectedPageBoxes || H.state.sample.questions.map(q => q.box)
            });
            if (visionRes && visionRes.ok && Array.isArray(visionRes.questions) && visionRes.questions.length
              && H.state.sample && H.state.sample.sampleId === targetSampleId) {
              const fused = fuseVisionQuestionsWithCv(H.state.sample._detectedPageBoxes, visionRes.questions);
              H.state.sample = window.HomeworkEngine.buildCustomPhotoSample(
                H.state.sample.pageDataUrl,
                H.state.sample.cameraDataUrl,
                fused,
                visionRes.title
              );
              H.state.sample.sampleId = targetSampleId;
              H.state.sample._visionResolved = true;
            }
          }
        } catch (e) {}
      }
    }

    await minDelay;
    clearTimeout(statusTid);
    if (H.state.currentView !== 'loading') return;
    if (H.state.cameraReturnView === '1v1-class' && typeof H.enter1V1Explain === 'function') {
      H.state.cameraReturnView = 'home';
      if (H.$('btn-cam-back')) H.$('btn-cam-back').title = '返回 AI 老师';
      const qs = (H.state.sample && Array.isArray(H.state.sample.questions)) ? H.state.sample.questions : [];
      const wrongQs = qs.filter(q => q && !q.isCorrect);
      const queue = wrongQs.length ? wrongQs : qs;
      const targetQ = queue[0];
      if (targetQ) {
        H.state.currentQuestionId = targetQ.id;
        if (typeof H.syncCurrentHistoryRecord === 'function') {
          H.state.currentHistoryItemId = '';
          H.syncCurrentHistoryRecord();
        }
      }
      H.enter1V1Explain({
        skipIntro: false,
        showNewQaBtn: true,
        questionQueue: queue,
        returnView: H.state.v1DirectEntry ? 'home' : 'result'
      });
      return;
    }
    H.enterResultView({ returnView: 'camera' });
  }


  H.clearSourceBarActive = clearSourceBarActive;
  H.loadCameraSample = loadCameraSample;
  H.handleUploadedHomeworkFile = handleUploadedHomeworkFile;
  H.startWebcamLoop = startWebcamLoop;
  H.toggleWebcam = toggleWebcam;
  H.stopWebcam = stopWebcam;
  H.triggerShutterAndGrade = triggerShutterAndGrade;
})(window);
