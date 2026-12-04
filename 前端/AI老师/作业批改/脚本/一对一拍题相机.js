/**
 * 作业批改 - 1V1 讲题目拍照取景、相册选图与框选裁切控制器
 * (前端/AI老师/作业批改/脚本/一对一拍题相机.js)
 */
(function (global) {
  'use strict';
  const H = (global.__HwCtx = global.__HwCtx || {});

  const camState = {
    sessionId: 0,
    stage: 'live', // 'live' | 'confirm'
    sourceKind: 'live', // 'live' | 'sample' | 'album'
    stream: null,
    rafId: null,
    videoDevices: [],
    deviceIndex: 0,
    sampleIndex: -1,
    activeSampleMeta: null,
    sourceCanvas: null,
    cropBox: { x: 0.16, y: 0.2, w: 0.64, h: 0.54 },
    dragAction: null,
    eventsBound: false
  };

  function setStatusPill(text) {
    const pill = H.$('v1-cam-status-pill');
    if (pill) pill.textContent = text;
  }

  function setCameraStage(stage) {
    camState.stage = stage === 'confirm' ? 'confirm' : 'live';
    const view = H.$('view-1v1-camera');
    if (view) view.setAttribute('data-stage', camState.stage);
  }

  function stopV1CameraStream() {
    if (camState.rafId) {
      cancelAnimationFrame(camState.rafId);
      camState.rafId = null;
    }
    if (camState.stream) {
      try {
        camState.stream.getTracks().forEach((t) => t.stop());
      } catch (e) {}
      camState.stream = null;
    }
    const video = H.$('v1-cam-live-video');
    if (video) video.srcObject = null;
    const canvas = H.$('v1-cam-live-canvas');
    if (canvas) canvas.classList.remove('is-visible');
  }

  function setLivePreviewVisibility({ showCanvas = false, showSample = false, showFallback = false, showGuide = true } = {}) {
    const canvas = H.$('v1-cam-live-canvas');
    const sampleImg = H.$('v1-cam-sample-img');
    const fallback = H.$('v1-cam-fallback');
    const guide = H.$('v1-cam-guide-layer');
    const useLiveBtn = H.$('btn-v1-cam-use-live');
    const sampleBtn = H.$('btn-v1-cam-sample');

    if (canvas) canvas.classList.toggle('is-visible', Boolean(showCanvas));
    if (sampleImg) sampleImg.classList.toggle('is-visible', Boolean(showSample));
    if (fallback) fallback.style.display = showFallback ? 'flex' : 'none';
    if (guide) guide.style.display = showGuide ? 'block' : 'none';
    if (useLiveBtn) useLiveBtn.style.display = showSample ? 'inline-flex' : 'none';
    if (sampleBtn) sampleBtn.classList.toggle('active', Boolean(showSample));
  }

  function startLiveCanvasLoop(sessionId) {
    const video = H.$('v1-cam-live-video');
    const canvas = H.$('v1-cam-live-canvas');
    if (!video || !canvas) return;
    const ctx = canvas.getContext('2d');

    const draw = () => {
      if (camState.sessionId !== sessionId || camState.stage !== 'live' || !camState.stream) {
        return;
      }
      if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0 && ctx) {
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        const cw = canvas.width;
        const ch = canvas.height;
        const scale = Math.max(cw / vw, ch / vh);
        const dw = vw * scale;
        const dh = vh * scale;
        ctx.drawImage(video, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
      }
      camState.rafId = requestAnimationFrame(draw);
    };
    camState.rafId = requestAnimationFrame(draw);
  }

  async function refreshVideoDeviceList() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      camState.videoDevices = devices.filter((d) => d.kind === 'videoinput');
      const flipBtn = H.$('btn-v1-cam-flip');
      if (flipBtn) {
        flipBtn.style.display = camState.videoDevices.length > 1 ? 'inline-flex' : 'none';
      }
    } catch (e) {}
  }

  function showCameraFallback(reasonTitle, reasonDesc) {
    stopV1CameraStream();
    camState.activeSampleMeta = null;
    const titleEl = H.$('v1-cam-fallback-title');
    const descEl = H.$('v1-cam-fallback-desc');
    if (titleEl && reasonTitle) titleEl.textContent = reasonTitle;
    if (descEl && reasonDesc) descEl.textContent = reasonDesc;
    setStatusPill('拍照讲题 · 可选相册或示例题');
    setLivePreviewVisibility({
      showCanvas: false,
      showSample: false,
      showFallback: true,
      showGuide: false
    });
  }

  async function startV1CameraStream(preferredDeviceId) {
    const mySession = ++camState.sessionId;
    camState.sourceKind = 'live';
    camState.activeSampleMeta = null;
    stopV1CameraStream();
    setCameraStage('live');
    setStatusPill('拍照讲题 · 正在开启摄像头...');
    setLivePreviewVisibility({
      showCanvas: false,
      showSample: false,
      showFallback: false,
      showGuide: true
    });

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showCameraFallback(
        '当前环境不支持直接调取摄像头',
        '请使用本地服务或支持摄像头的浏览器打开，也可直接从相册选图或用示例题体验'
      );
      return false;
    }

    const primaryConstraints = {
      video: preferredDeviceId
        ? { deviceId: { exact: preferredDeviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } }
        : { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false
    };

    let stream = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia(primaryConstraints);
    } catch (firstErr) {
      if (!preferredDeviceId) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } catch (secondErr) {
          if (camState.sessionId !== mySession || H.state.currentView !== '1v1-camera') return false;
          const denied = secondErr && (secondErr.name === 'NotAllowedError' || secondErr.name === 'PermissionDeniedError');
          showCameraFallback(
            denied ? '摄像头权限未开启' : '未检测到可用摄像头',
            denied
              ? '请在浏览器地址栏允许访问摄像头后点击「重新开启摄像头」，或直接从相册选图'
              : '未检测到外接或内置摄像头，你可以从相册选择题目照片，或用示例题体验'
          );
          return false;
        }
      } else {
        if (camState.sessionId !== mySession || H.state.currentView !== '1v1-camera') return false;
        showCameraFallback('摄像头切换失败', '请尝试重新开启摄像头，或从相册上传题目图片');
        return false;
      }
    }

    if (camState.sessionId !== mySession || H.state.currentView !== '1v1-camera' || camState.stage !== 'live') {
      try { stream.getTracks().forEach((t) => t.stop()); } catch (e) {}
      return false;
    }

    camState.stream = stream;
    const video = H.$('v1-cam-live-video');
    if (video) {
      video.disablePictureInPicture = true;
      video.srcObject = stream;
      try { await video.play(); } catch (e) {}
    }

    if (camState.sessionId !== mySession || H.state.currentView !== '1v1-camera' || camState.stage !== 'live') {
      stopV1CameraStream();
      return false;
    }

    setStatusPill('拍照讲题 · 将题目放入框内');
    setLivePreviewVisibility({
      showCanvas: true,
      showSample: false,
      showFallback: false,
      showGuide: true
    });
    startLiveCanvasLoop(mySession);
    refreshVideoDeviceList();
    return true;
  }

  function createSingleQuestionDemoScene(idx) {
    const demos = [
      {
        title: '8 + 9 = 16',
        questionType: '口算计算题 · 20以内进位加法',
        studentAnswer: '8 + 9 = 16',
        correctAnswer: '8 + 9 = 17',
        analysis: '用凑十法：把 8 拆成 1 和 7，先算 9 + 1 = 10，再算 10 + 7 = 17。',
        renderPaper(ctx, px, py, pw, ph) {
          ctx.fillStyle = '#475569';
          ctx.font = '600 28px "Microsoft YaHei", sans-serif';
          ctx.fillText('一、口算练习（请订正错题）', px + 72, py + 90);
          ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(px + 68, py + 114);
          ctx.lineTo(px + pw - 68, py + 114);
          ctx.stroke();

          ctx.fillStyle = '#0f172a';
          ctx.font = '600 66px "Segoe UI", "Microsoft YaHei", sans-serif';
          ctx.fillText('8 + 9 = ', px + 140, py + 286);

          ctx.fillStyle = '#1e293b';
          ctx.font = 'italic 600 68px "KaiTi", "Segoe Print", cursive';
          ctx.fillText('16', px + 402, py + 286);
        }
      },
      {
        title: '解一元一次方程：2x + 5 = 17',
        questionType: '代数方程 · 一元一次方程求解',
        studentAnswer: '',
        correctAnswer: 'x = 6',
        analysis: '先移项把常数项 5 移到等号右边变为减 5，得到 2x = 12，再两边同时除以 2，得出 x = 6。',
        renderPaper(ctx, px, py, pw, ph) {
          ctx.fillStyle = '#475569';
          ctx.font = '600 28px "Microsoft YaHei", sans-serif';
          ctx.fillText('初中代数 · 随堂巩固题', px + 72, py + 90);
          ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(px + 68, py + 114);
          ctx.lineTo(px + pw - 68, py + 114);
          ctx.stroke();

          ctx.fillStyle = '#0f172a';
          ctx.font = '600 44px "Microsoft YaHei", sans-serif';
          ctx.fillText('解方程：', px + 110, py + 225);
          ctx.font = '600 62px "Segoe UI", "Microsoft YaHei", sans-serif';
          ctx.fillText('2x + 5 = 17', px + 295, py + 230);

          ctx.fillStyle = '#64748b';
          ctx.font = '500 32px "Microsoft YaHei", sans-serif';
          ctx.fillText('解：', px + 110, py + 335);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
          ctx.setLineDash([8, 8]);
          ctx.beginPath();
          ctx.moveTo(px + 185, py + 340);
          ctx.lineTo(px + pw - 120, py + 340);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    ];

    const item = demos[idx % demos.length];
    const cw = 1600;
    const ch = 960;
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext('2d');

    const desk = ctx.createLinearGradient(0, 0, cw, ch);
    desk.addColorStop(0, '#cfc4b2');
    desk.addColorStop(1, '#b6aa97');
    ctx.fillStyle = desk;
    ctx.fillRect(0, 0, cw, ch);

    const px = 290;
    const py = 195;
    const pw = 980;
    const ph = 510;
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.32)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#fcfbf8';
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 18);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(186, 210, 238, 0.55)';
    ctx.lineWidth = 1.5;
    for (let y = py + 155; y < py + ph - 36; y += 54) {
      ctx.beginPath();
      ctx.moveTo(px + 54, y);
      ctx.lineTo(px + pw - 54, y);
      ctx.stroke();
    }

    item.renderPaper(ctx, px, py, pw, ph);

    return {
      canvas: c,
      dataUrl: c.toDataURL('image/jpeg', 0.92),
      meta: {
        questionText: item.title,
        questionType: item.questionType,
        studentAnswer: item.studentAnswer,
        correctAnswer: item.correctAnswer,
        analysis: item.analysis
      }
    };
  }

  function loadDemoIntoViewfinder(keepCurrent = false) {
    camState.sessionId += 1;
    stopV1CameraStream();
    camState.sourceKind = 'sample';
    if (!keepCurrent || camState.sampleIndex < 0) {
      camState.sampleIndex = (camState.sampleIndex + 1) % 2;
    }
    const scene = createSingleQuestionDemoScene(camState.sampleIndex);
    camState.activeSampleMeta = scene.meta;
    camState.sourceCanvas = scene.canvas;

    const sampleImg = H.$('v1-cam-sample-img');
    if (sampleImg) sampleImg.src = scene.dataUrl;

    setCameraStage('live');
    setStatusPill('拍照讲题 · 示例题目取景');
    setLivePreviewVisibility({
      showCanvas: false,
      showSample: true,
      showFallback: false,
      showGuide: true
    });
    H.showToast('已模拟对准示例题目，点击右侧「拍照」体验框选讲题', 1800);
  }

  function fitCropFrameSize() {
    const wrap = H.$('v1-cam-crop-wrap');
    const frame = H.$('v1-cam-crop-frame');
    const src = camState.sourceCanvas;
    if (!wrap || !frame || !src || !src.width || !src.height) return;

    const availW = wrap.clientWidth || 1700;
    const availH = wrap.clientHeight || 860;
    const ratio = src.width / src.height;
    let dispW = availW;
    let dispH = dispW / ratio;
    if (dispH > availH) {
      dispH = availH;
      dispW = dispH * ratio;
    }
    frame.style.width = Math.max(160, Math.round(dispW)) + 'px';
    frame.style.height = Math.max(120, Math.round(dispH)) + 'px';
  }

  function syncCropBoxDom() {
    const boxEl = H.$('v1-crop-box');
    if (!boxEl) return;
    const b = camState.cropBox;
    boxEl.style.left = (b.x * 100).toFixed(2) + '%';
    boxEl.style.top = (b.y * 100).toFixed(2) + '%';
    boxEl.style.width = (b.w * 100).toFixed(2) + '%';
    boxEl.style.height = (b.h * 100).toFixed(2) + '%';
  }

  function enterConfirmCropStage(canvas, initialBox) {
    camState.sourceCanvas = canvas;
    camState.cropBox = Object.assign({ x: 0.14, y: 0.2, w: 0.72, h: 0.54 }, initialBox || {});

    const capturedImg = H.$('v1-cam-captured-img');
    if (capturedImg) {
      capturedImg.src = canvas.toDataURL('image/jpeg', 0.92);
    }

    setCameraStage('confirm');
    setStatusPill('拍照讲题 · 框选需要讲解的题目');
    const retakeBtn = H.$('btn-v1-cam-retake');
    if (retakeBtn) {
      retakeBtn.textContent = camState.sourceKind === 'album' ? '重新选图' : '重拍';
    }
    requestAnimationFrame(() => {
      fitCropFrameSize();
      syncCropBoxDom();
    });
  }

  function triggerV1Shutter() {
    if (camState.stage !== 'live') return;

    let capturedCanvas = null;
    if (camState.sourceKind === 'live' && camState.stream) {
      const liveCanvas = H.$('v1-cam-live-canvas');
      if (!liveCanvas || !liveCanvas.width) return;
      capturedCanvas = document.createElement('canvas');
      capturedCanvas.width = liveCanvas.width;
      capturedCanvas.height = liveCanvas.height;
      const ctx = capturedCanvas.getContext('2d');
      if (ctx) ctx.drawImage(liveCanvas, 0, 0);
      camState.activeSampleMeta = null;
    } else if (camState.sourceKind === 'sample' && camState.sourceCanvas) {
      capturedCanvas = document.createElement('canvas');
      capturedCanvas.width = camState.sourceCanvas.width;
      capturedCanvas.height = camState.sourceCanvas.height;
      const ctx = capturedCanvas.getContext('2d');
      if (ctx) ctx.drawImage(camState.sourceCanvas, 0, 0);
    } else {
      H.showToast('请先开启摄像头、从相册选图或点左下角「示例题目」', 2000);
      return;
    }

    const flash = H.$('v1-cam-flash');
    if (flash) {
      flash.classList.remove('flash');
      void flash.offsetWidth;
      flash.classList.add('flash');
    }

    stopV1CameraStream();
    enterConfirmCropStage(capturedCanvas, { x: 0.16, y: 0.2, w: 0.64, h: 0.54 });
  }

  function handleV1AlbumFile(file) {
    if (!file) return;
    if (file.type && !file.type.startsWith('image/')) {
      H.showToast('请选择图片文件（JPG / PNG）', 1800);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      if (!rawUrl) {
        H.showToast('图片读取失败，请重试', 1800);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const iw = img.naturalWidth || img.width || 1200;
        const ih = img.naturalHeight || img.height || 900;
        const scale = Math.min(1, 1600 / Math.max(iw, ih));
        const nw = Math.max(200, Math.round(iw * scale));
        const nh = Math.max(200, Math.round(ih * scale));
        const c = document.createElement('canvas');
        c.width = nw;
        c.height = nh;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, nw, nh);
          ctx.drawImage(img, 0, 0, nw, nh);
        }
        camState.sessionId += 1;
        camState.sourceKind = 'album';
        camState.activeSampleMeta = null;
        stopV1CameraStream();
        if (H.state.currentView !== '1v1-camera') {
          H.showView('1v1-camera');
        }
        const defaultBox = (nw / nh > 1.9)
          ? { x: 0.04, y: 0.08, w: 0.92, h: 0.84 }
          : { x: 0.1, y: 0.2, w: 0.8, h: 0.56 };
        enterConfirmCropStage(c, defaultBox);
      };
      img.onerror = () => H.showToast('无法解析该图片文件，请换一张重试', 1800);
      img.src = rawUrl;
    };
    reader.onerror = () => H.showToast('图片读取失败，请重试', 1800);
    reader.readAsDataURL(file);
  }

  function rotateCaptured90() {
    const src = camState.sourceCanvas;
    if (!src) return;
    const rotated = document.createElement('canvas');
    rotated.width = src.height;
    rotated.height = src.width;
    const ctx = rotated.getContext('2d');
    if (ctx) {
      ctx.translate(rotated.width / 2, rotated.height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(src, -src.width / 2, -src.height / 2);
    }
    const b = camState.cropBox;
    const nextBox = {
      x: Math.max(0, Math.min(0.92, 1 - (b.y + b.h))),
      y: Math.max(0, Math.min(0.92, b.x)),
      w: Math.max(0.08, b.h),
      h: Math.max(0.08, b.w)
    };
    camState.sourceCanvas = rotated;
    camState.cropBox = nextBox;
    const capturedImg = H.$('v1-cam-captured-img');
    if (capturedImg) capturedImg.src = rotated.toDataURL('image/jpeg', 0.92);
    requestAnimationFrame(() => {
      fitCropFrameSize();
      syncCropBoxDom();
    });
  }

  function extractLocalCropMeta(cropCanvas) {
    if (camState.activeSampleMeta && camState.sourceKind === 'sample') {
      return Object.assign({}, camState.activeSampleMeta);
    }
    if (typeof H.recognizeEquationInCanvasBox === 'function' && window.HomeworkEngine && typeof window.HomeworkEngine.evaluateArithmeticExpression === 'function') {
      try {
        const ocrText = H.recognizeEquationInCanvasBox(cropCanvas, { x: 0.02, y: 0.05, w: 0.96, h: 0.9 });
        const arith = ocrText ? window.HomeworkEngine.evaluateArithmeticExpression(ocrText) : null;
        if (arith) {
          return {
            questionText: ocrText,
            questionType: arith.questionType || '',
            studentAnswer: arith.hasStudentVal ? arith.studentAnswer : '',
            correctAnswer: arith.correctAnswer || '',
            analysis: arith.explanation || ''
          };
        }
      } catch (e) {}
    }
    return {};
  }

  function confirmV1CroppedQuestion() {
    const src = camState.sourceCanvas;
    if (!src) return;
    const b = camState.cropBox;
    const sx = Math.max(0, Math.floor(b.x * src.width));
    const sy = Math.max(0, Math.floor(b.y * src.height));
    const sw = Math.max(40, Math.min(src.width - sx, Math.round(b.w * src.width)));
    const sh = Math.max(40, Math.min(src.height - sy, Math.round(b.h * src.height)));

    const outCanvas = document.createElement('canvas');
    const maxOut = 1280;
    const scale = Math.min(1, maxOut / Math.max(sw, sh));
    outCanvas.width = Math.max(40, Math.round(sw * scale));
    outCanvas.height = Math.max(40, Math.round(sh * scale));
    const octx = outCanvas.getContext('2d');
    if (octx) {
      octx.fillStyle = '#ffffff';
      octx.fillRect(0, 0, outCanvas.width, outCanvas.height);
      octx.drawImage(src, sx, sy, sw, sh, 0, 0, outCanvas.width, outCanvas.height);
    }

    const croppedUrl = outCanvas.toDataURL('image/jpeg', 0.92);
    const meta = extractLocalCropMeta(outCanvas);
    stopV1CameraStream();
    H.showView('1v1-class');
    if (typeof H.startV1FreeQuestionFromImage === 'function') {
      H.startV1FreeQuestionFromImage(croppedUrl, meta);
    }
  }

  function bindCropInteraction() {
    const boxEl = H.$('v1-crop-box');
    const frameEl = H.$('v1-cam-crop-frame');
    if (!boxEl || !frameEl) return;

    boxEl.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      const rect = frameEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      e.preventDefault();
      e.stopPropagation();
      const handleEl = e.target && e.target.closest ? e.target.closest('[data-handle]') : null;
      const mode = handleEl ? handleEl.dataset.handle : 'move';
      camState.dragAction = {
        mode,
        startX: e.clientX,
        startY: e.clientY,
        rect,
        startBox: Object.assign({}, camState.cropBox)
      };
      if (boxEl.setPointerCapture) {
        try { boxEl.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });

    window.addEventListener('pointermove', (e) => {
      const act = camState.dragAction;
      if (!act) return;
      const dx = (e.clientX - act.startX) / act.rect.width;
      const dy = (e.clientY - act.startY) / act.rect.height;
      const s = act.startBox;
      const minW = 0.1;
      const minH = 0.08;
      let { x, y, w, h } = s;

      if (act.mode === 'move') {
        x = Math.max(0, Math.min(1 - w, s.x + dx));
        y = Math.max(0, Math.min(1 - h, s.y + dy));
      } else {
        let left = s.x;
        let top = s.y;
        let right = s.x + s.w;
        let bottom = s.y + s.h;
        if (act.mode.includes('w')) {
          left = Math.max(0, Math.min(right - minW, s.x + dx));
        }
        if (act.mode.includes('e')) {
          right = Math.min(1, Math.max(left + minW, s.x + s.w + dx));
        }
        if (act.mode.includes('n')) {
          top = Math.max(0, Math.min(bottom - minH, s.y + dy));
        }
        if (act.mode.includes('s')) {
          bottom = Math.min(1, Math.max(top + minH, s.y + s.h + dy));
        }
        x = left;
        y = top;
        w = right - left;
        h = bottom - top;
      }

      camState.cropBox = { x, y, w, h };
      syncCropBoxDom();
    });

    const stopDrag = () => {
      camState.dragAction = null;
    };
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);
  }

  function bindV1CameraEvents() {
    if (camState.eventsBound) return;
    camState.eventsBound = true;

    const backBtn = H.$('btn-v1-cam-back');
    if (backBtn) {
      backBtn.addEventListener('click', () => closeV1CameraCapture());
    }
    const flipBtn = H.$('btn-v1-cam-flip');
    if (flipBtn) {
      flipBtn.addEventListener('click', () => {
        if (camState.videoDevices.length < 2) return;
        camState.deviceIndex = (camState.deviceIndex + 1) % camState.videoDevices.length;
        const dev = camState.videoDevices[camState.deviceIndex];
        startV1CameraStream(dev && dev.deviceId);
      });
    }
    const shutterBtn = H.$('btn-v1-cam-shutter');
    if (shutterBtn) {
      shutterBtn.addEventListener('click', () => triggerV1Shutter());
    }
    const triggerAlbumPick = () => {
      const input = H.$('v1-qa-file-input');
      if (!input) return;
      input.value = '';
      input.click();
    };
    if (H.$('btn-v1-cam-album')) {
      H.$('btn-v1-cam-album').addEventListener('click', triggerAlbumPick);
    }
    if (H.$('btn-v1-cam-fallback-album')) {
      H.$('btn-v1-cam-fallback-album').addEventListener('click', triggerAlbumPick);
    }
    if (H.$('btn-v1-cam-sample')) {
      H.$('btn-v1-cam-sample').addEventListener('click', () => loadDemoIntoViewfinder());
    }
    if (H.$('btn-v1-cam-fallback-sample')) {
      H.$('btn-v1-cam-fallback-sample').addEventListener('click', () => loadDemoIntoViewfinder());
    }
    if (H.$('btn-v1-cam-use-live')) {
      H.$('btn-v1-cam-use-live').addEventListener('click', () => startV1CameraStream());
    }
    if (H.$('btn-v1-cam-retry')) {
      H.$('btn-v1-cam-retry').addEventListener('click', () => startV1CameraStream());
    }
    if (H.$('btn-v1-cam-retake')) {
      H.$('btn-v1-cam-retake').addEventListener('click', () => {
        if (camState.sourceKind === 'sample') {
          loadDemoIntoViewfinder(true);
        } else if (camState.sourceKind === 'album') {
          const targetInput = H.$('v1-qa-file-input');
          if (targetInput) {
            targetInput.value = '';
            targetInput.click();
          } else {
            startV1CameraStream();
          }
        } else {
          startV1CameraStream();
        }
      });
    }
    if (H.$('btn-v1-cam-rotate')) {
      H.$('btn-v1-cam-rotate').addEventListener('click', () => rotateCaptured90());
    }
    if (H.$('btn-v1-cam-full')) {
      H.$('btn-v1-cam-full').addEventListener('click', () => {
        camState.cropBox = { x: 0.02, y: 0.02, w: 0.96, h: 0.96 };
        syncCropBoxDom();
      });
    }
    if (H.$('btn-v1-cam-confirm')) {
      H.$('btn-v1-cam-confirm').addEventListener('click', () => confirmV1CroppedQuestion());
    }
    window.addEventListener('resize', () => {
      if (H.state.currentView === '1v1-camera' && camState.stage === 'confirm') {
        fitCropFrameSize();
      }
    });
    bindCropInteraction();
  }

  function openV1CameraCapture() {
    bindV1CameraEvents();
    H.stopSpeak();
    H.stopVoiceRec(false);
    if (typeof H.hideV1QuizCard === 'function') H.hideV1QuizCard();
    H.showView('1v1-camera');
    startV1CameraStream();
  }

  function closeV1CameraCapture() {
    camState.sessionId += 1;
    stopV1CameraStream();
    H.showView('1v1-class');
  }

  H.bindV1CameraEvents = bindV1CameraEvents;
  H.openV1CameraCapture = openV1CameraCapture;
  H.closeV1CameraCapture = closeV1CameraCapture;
  H.stopV1CameraStream = stopV1CameraStream;
  H.handleV1AlbumFile = handleV1AlbumFile;
})(window);
