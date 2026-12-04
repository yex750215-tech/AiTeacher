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
    const thumbBox = $('btn-preview-captured');
    const thumb = $('cam-captured-thumb');
    const badge = $('cam-captured-count');
    if (!stack || !thumb || !badge) return;

    if (state.capturedPages.length > 0) {
      const latest = state.capturedPages[state.capturedPages.length - 1];
      thumb.src = latest.pageDataUrl || latest.cameraDataUrl || '';
      badge.textContent = String(state.capturedPages.length);
      stack.classList.add('visible');
      if (thumbBox) thumbBox.classList.toggle('has-multi', state.capturedPages.length > 1);
    } else {
      stack.classList.remove('visible');
      if (thumbBox) thumbBox.classList.remove('has-multi');
      thumb.src = '';
    }
    const modalCount = $('captured-modal-count');
    if (modalCount) {
      modalCount.textContent = `共 ${state.capturedPages.length} 张`;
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
    state.activeCameraPageIdx = 0;
    state.uploadedDataUrl = '';
    state.pendingAnalysisPromise = null;
    state.pendingAnalysisImageUrl = '';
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
      poly.setAttribute('points', sample.quadPoints || '29.5,9.3 70.5,9.3 70.5,96.8 29.5,96.8');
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

  function buildPendingAnalysisKey(pageUrls, subject, grade, essayPrompt) {
    return `${subject}::${grade}::${String(essayPrompt || '').trim()}::${(pageUrls || []).map(u => `${String(u || '').length}:${String(u || '').slice(0, 48)}:${String(u || '').slice(-24)}`).join('|')}`;
  }

  function invalidatePendingAnalysis() {
    state.pendingAnalysisPromise = null;
    state.pendingAnalysisImageUrl = '';
  }

  function syncPromptBarUi(toggleOpen) {
    const bar = $('cam-prompt-bar');
    const btn = $('btn-essay-prompt');
    const inp = $('essay-prompt-input');
    if (typeof toggleOpen === 'boolean' && bar) {
      bar.classList.toggle('open', toggleOpen);
      bar.setAttribute('aria-hidden', toggleOpen ? 'false' : 'true');
      if (toggleOpen && inp) {
        inp.value = state.essayPrompt || '';
        setTimeout(() => inp.focus(), 30);
      }
    }
    const hasPrompt = Boolean(String(state.essayPrompt || '').trim());
    if (btn) {
      btn.textContent = hasPrompt ? '已填题目' : '补充题目';
      btn.classList.toggle('active', hasPrompt || Boolean(bar && bar.classList.contains('open')));
    }
  }

  function handleCameraShutter() {
    if (state.camMode === 'webcam' && state.webcamStream) {
      const video = $('live-camera-video');
      const vw = video.videoWidth || 1280;
      const vh = video.videoHeight || 960;
      const dataUrl = captureRotatedDataUrl(video, vw, vh, state.camRotation);
      state.capturedPages.push({ cameraDataUrl: dataUrl, pageDataUrl: dataUrl, isRealPhoto: true });
      invalidatePendingAnalysis();
      if (state.capturedPages.length === 1) {
        const urls = state.capturedPages.map(p => p.pageDataUrl);
        const activeGrade = getActiveGrade();
        state.pendingAnalysisImageUrl = buildPendingAnalysisKey(urls, state.subject, activeGrade, state.essayPrompt);
        state.pendingAnalysisPromise = global.EssayEngine.analyzeUploadedEssay({
          imageDataUrl: urls[0],
          imageDataUrls: urls,
          essayPrompt: state.essayPrompt,
          subject: state.subject,
          gradeLevel: activeGrade
        });
      }
      syncCapturedStackUi();
      showToast(`已拍摄第 ${state.capturedPages.length} 页，可点击缩略图排序/删除或继续拍摄`, 1800);
      return;
    }

    if (state.camMode === 'upload' && state.uploadedDataUrl) {
      const imgEl = $('camera-preview-img');
      const dataUrl = state.camRotation
        ? captureRotatedDataUrl(imgEl, imgEl.naturalWidth || 1000, imgEl.naturalHeight || 1280, state.camRotation)
        : state.uploadedDataUrl;
      if (state.camRotation || state.capturedPages.length === 0) {
        state.capturedPages.push({ cameraDataUrl: dataUrl, pageDataUrl: dataUrl, isRealPhoto: true });
        invalidatePendingAnalysis();
        syncCapturedStackUi();
        showToast(`已添加第 ${state.capturedPages.length} 张作文照片`, 1800);
      } else {
        showToast(`已选 ${state.capturedPages.length} 张照片，点击「上传作文」可继续添页或点击缩略图管理`, 2000);
      }
      return;
    }

    const sample = state.sampleTemplate || getSampleForCurrentSubject();
    state.sampleTemplate = sample;
    const pages = Array.isArray(sample.pages) && sample.pages.length ? sample.pages : null;
    const activeIdx = pages ? Math.max(0, Math.min(pages.length - 1, state.activeCameraPageIdx || 0)) : 0;
    const activePage = pages ? pages[activeIdx] : sample;
    state.capturedPages.push({
      cameraDataUrl: activePage.cameraDataUrl || sample.cameraDataUrl,
      pageDataUrl: activePage.pageDataUrl || sample.pageDataUrl,
      origPageIdx: activeIdx,
      isRealPhoto: false
    });
    syncCapturedStackUi();
    showToast(`已拍摄第 ${state.capturedPages.length} 页，点击缩略图可拖动排序或删除`, 1800);
  }

  function normalizeImageFileToDataUrl(file) {
    return new Promise((resolve) => {
      if (!file || (file.type && !file.type.startsWith('image/'))) {
        resolve(null);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const rawUrl = String(reader.result || '');
        if (!rawUrl) { resolve(null); return; }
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
          resolve(c.toDataURL('image/jpeg', 0.92));
        };
        img.onerror = () => resolve(null);
        img.src = rawUrl;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }

  async function handleUploadedEssayFiles(fileList) {
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return;
    const invalid = files.some(f => f.type && !f.type.startsWith('image/'));
    if (invalid && files.every(f => f.type && !f.type.startsWith('image/'))) {
      showToast('请选择 JPG / PNG 格式的作文照片', 2000);
      return;
    }

    const urls = [];
    for (const file of files) {
      const url = await normalizeImageFileToDataUrl(file);
      if (url) urls.push(url);
    }
    if (!urls.length) {
      showToast('未能读取有效图片，请重试', 1800);
      return;
    }

    stopWebcam();
    state.camMode = 'upload';
    state.camRotation = 0;

    // 若之前仅拍摄了示例页，则切换为实拍/上传照片列表；若已有实拍/上传照片，则追加多页
    const keptReal = state.capturedPages.filter(p => p && p.isRealPhoto);
    urls.forEach(normUrl => {
      keptReal.push({ cameraDataUrl: normUrl, pageDataUrl: normUrl, isRealPhoto: true });
    });
    state.capturedPages = keptReal;

    const latestUrl = urls[urls.length - 1];
    state.uploadedDataUrl = latestUrl;
    const previewImg = $('camera-preview-img');
    previewImg.style.display = 'block';
    previewImg.style.transform = 'rotate(0deg)';
    previewImg.src = latestUrl;
    $('cam-quad-poly').setAttribute('points', '10,6 90,6 90,94 10,94');

    document.querySelectorAll('.cam-mode-chip').forEach(chEl => chEl.classList.remove('active'));
    $('btn-upload-essay').classList.add('active');
    syncCapturedStackUi();

    const pageUrls = state.capturedPages.map(p => p.pageDataUrl);
    const activeGrade = getActiveGrade();
    const nextKey = buildPendingAnalysisKey(pageUrls, state.subject, activeGrade, state.essayPrompt);
    if (state.pendingAnalysisImageUrl !== nextKey) {
      state.pendingAnalysisImageUrl = nextKey;
      state.pendingAnalysisPromise = global.EssayEngine.analyzeUploadedEssay({
        imageDataUrl: pageUrls[0],
        imageDataUrls: pageUrls,
        essayPrompt: state.essayPrompt,
        subject: state.subject,
        gradeLevel: activeGrade
      });
    }
    showToast(`已添加 ${urls.length} 张作文照片（共 ${state.capturedPages.length} 张），点击缩略图可调整顺序或删除`, 2400);
  }

  let dragState = null;

  function renderCapturedPagesGrid(placeholderIdx = -1) {
    const grid = $('captured-pages-grid');
    if (!grid) return;
    grid.innerHTML = '';

    state.capturedPages.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'captured-photo-card' + (idx === placeholderIdx ? ' is-drag-placeholder' : '');
      card.dataset.idx = String(idx);

      const badge = document.createElement('span');
      badge.className = 'captured-photo-index';
      badge.textContent = `第 ${idx + 1} 页`;

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'captured-photo-del';
      delBtn.title = '删除此页';
      delBtn.textContent = '✕';
      delBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.capturedPages.splice(idx, 1);
        invalidatePendingAnalysis();
        syncCapturedStackUi();
        if (state.capturedPages.length === 0) {
          closeCapturedPagesModal();
          showToast('已清空已选作文照片', 1600);
          return;
        }
        renderCapturedPagesGrid();
        showToast('已删除该页照片', 1200);
      });

      const imgWrap = document.createElement('div');
      imgWrap.className = 'captured-photo-img-wrap';
      const img = document.createElement('img');
      img.className = 'captured-photo-img';
      img.src = item.pageDataUrl || item.cameraDataUrl || '';
      img.alt = `第 ${idx + 1} 页作文`;
      img.draggable = false;
      imgWrap.appendChild(img);

      const dragBar = document.createElement('div');
      dragBar.className = 'captured-photo-drag-bar';
      dragBar.textContent = '⋮⋮ 拖动调整顺序';

      card.appendChild(badge);
      card.appendChild(delBtn);
      card.appendChild(imgWrap);
      card.appendChild(dragBar);

      card.addEventListener('pointerdown', (e) => startCardDrag(e, idx, card));
      grid.appendChild(card);
    });
  }

  function startCardDrag(e, initialIdx, sourceCard) {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target && e.target.closest('.captured-photo-del')) return;
    if (state.capturedPages.length <= 1) return;

    const modal = $('captured-pages-modal');
    const vp = $('viewport-container');
    if (!modal || !vp) return;

    const vpRect = vp.getBoundingClientRect();
    const sx = vpRect.width ? vpRect.width / 2000 : 1;
    const sy = vpRect.height ? vpRect.height / 1200 : 1;
    const rect = sourceCard.getBoundingClientRect();

    dragState = {
      fromIdx: initialIdx,
      startX: e.clientX,
      startY: e.clientY,
      offsetX: (e.clientX - rect.left) / sx,
      offsetY: (e.clientY - rect.top) / sy,
      width: rect.width / sx,
      height: rect.height / sy,
      sx,
      sy,
      vpRect,
      active: false,
      ghostEl: null
    };

    const onMove = (ev) => {
      if (!dragState) return;
      const dist = Math.hypot(ev.clientX - dragState.startX, ev.clientY - dragState.startY);
      if (!dragState.active && dist > 6) {
        dragState.active = true;
        const ghost = sourceCard.cloneNode(true);
        ghost.classList.add('captured-drag-ghost');
        ghost.style.width = dragState.width + 'px';
        ghost.style.height = dragState.height + 'px';
        modal.appendChild(ghost);
        dragState.ghostEl = ghost;
        renderCapturedPagesGrid(dragState.fromIdx);
      }
      if (!dragState.active || !dragState.ghostEl) return;

      const gx = (ev.clientX - dragState.vpRect.left) / dragState.sx - dragState.offsetX;
      const gy = (ev.clientY - dragState.vpRect.top) / dragState.sy - dragState.offsetY;
      dragState.ghostEl.style.left = gx + 'px';
      dragState.ghostEl.style.top = gy + 'px';

      const grid = $('captured-pages-grid');
      if (!grid) return;
      const cards = Array.from(grid.querySelectorAll('.captured-photo-card'));
      let targetIdx = dragState.fromIdx;
      for (const c of cards) {
        const cr = c.getBoundingClientRect();
        if (ev.clientX >= cr.left && ev.clientX <= cr.right && ev.clientY >= cr.top && ev.clientY <= cr.bottom) {
          targetIdx = Number(c.dataset.idx);
          break;
        }
      }
      if (!Number.isNaN(targetIdx) && targetIdx !== dragState.fromIdx) {
        const [moved] = state.capturedPages.splice(dragState.fromIdx, 1);
        state.capturedPages.splice(targetIdx, 0, moved);
        dragState.fromIdx = targetIdx;
        renderCapturedPagesGrid(dragState.fromIdx);
        syncCapturedStackUi();
      }
    };

    const onEnd = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      if (dragState && dragState.ghostEl && dragState.ghostEl.parentNode) {
        dragState.ghostEl.parentNode.removeChild(dragState.ghostEl);
      }
      const didDrag = dragState && dragState.active;
      dragState = null;
      if (didDrag) {
        invalidatePendingAnalysis();
        renderCapturedPagesGrid();
        syncCapturedStackUi();
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
  }

  function openCapturedPagesModal() {
    if (!state.capturedPages.length) {
      showToast('请先拍照或上传作文照片', 1600);
      return;
    }
    syncCapturedStackUi();
    renderCapturedPagesGrid();
    const modal = $('captured-pages-modal');
    if (modal) modal.classList.add('open');
  }

  function closeCapturedPagesModal() {
    const modal = $('captured-pages-modal');
    if (modal) modal.classList.remove('open');
    if (dragState && dragState.ghostEl && dragState.ghostEl.parentNode) {
      dragState.ghostEl.parentNode.removeChild(dragState.ghostEl);
    }
    dragState = null;
  }

  function buildSampleFromCapturedPages(baseSample) {
    if (!baseSample || !state.capturedPages.length) return baseSample;
    const origToNewIdx = new Map();
    const pages = state.capturedPages.map((cp, newIdx) => {
      const origIdx = cp.origPageIdx !== undefined ? Number(cp.origPageIdx) : newIdx;
      if (!origToNewIdx.has(origIdx)) origToNewIdx.set(origIdx, newIdx);
      return {
        pageIdx: newIdx,
        cameraDataUrl: cp.cameraDataUrl,
        pageDataUrl: cp.pageDataUrl
      };
    });

    const remapPage = (pIdx) => {
      const n = Number(pIdx) || 0;
      return origToNewIdx.has(n) ? origToNewIdx.get(n) : -1;
    };

    const sentences = (baseSample.sentences || []).map(s => {
      const mappedPage = remapPage(s.pageIdx);
      if (mappedPage < 0) return null;
      const badgePage = s.badgePos && s.badgePos.pageIdx !== undefined ? remapPage(s.badgePos.pageIdx) : mappedPage;
      return {
        ...s,
        pageIdx: mappedPage,
        badgePos: s.badgePos ? { ...s.badgePos, pageIdx: badgePage >= 0 ? badgePage : mappedPage } : s.badgePos,
        underlines: (s.underlines || []).map(u => ({ ...u, pageIdx: remapPage(u.pageIdx) })).filter(u => u.pageIdx >= 0),
        lineRects: (s.lineRects || []).map(r => ({ ...r, pageIdx: remapPage(r.pageIdx) })).filter(r => r.pageIdx >= 0)
      };
    }).filter(Boolean);

    const typos = (baseSample.typos || []).map(t => {
      const mappedPage = remapPage(t.pageIdx);
      if (mappedPage < 0) return null;
      return { ...t, pageIdx: mappedPage };
    }).filter(Boolean);

    return {
      ...baseSample,
      cameraDataUrl: pages[0].cameraDataUrl,
      pageDataUrl: pages[0].pageDataUrl,
      pages,
      sentences,
      typos
    };
  }

  function runSampleGrading(sampleObj) {
    const baseSample = sampleObj || state.sampleTemplate || getSampleForCurrentSubject();
    state.sampleTemplate = baseSample;
    const gradedSample = !sampleObj && state.capturedPages.length
      ? buildSampleFromCapturedPages(baseSample)
      : baseSample;
    $('loading-bg-img').src = gradedSample.cameraDataUrl;
    $('loading-title-text').textContent = 'AI 名师正在全文识字与精批...';
    $('loading-sub-text').textContent = state.subject === 'english'
      ? '正在评估语法词汇、段落连贯度、拼写纠错与地道润色'
      : '正在分析中心思想、段落结构、错字订正与优美句式';
    showView('loading');
    setTimeout(() => {
      global.EssayResultUi.openEssayResult(gradedSample, { saveHistory: true });
    }, 650);
  }

  async function startEssayGrading() {
    hideToast();
    closeCapturedPagesModal();
    const orderedPages = state.capturedPages.slice();
    const first = orderedPages[0];
    const isReal = orderedPages.some(p => p && p.isRealPhoto) || state.camMode === 'upload' || state.camMode === 'webcam';

    if (!isReal) {
      runSampleGrading();
      return;
    }

    const pageUrl = (first && first.pageDataUrl) || state.uploadedDataUrl;
    if (!pageUrl) {
      showToast('请先拍照或上传作文照片', 1800);
      return;
    }

    const realPages = orderedPages.length
      ? orderedPages
      : [{ cameraDataUrl: pageUrl, pageDataUrl: pageUrl, isRealPhoto: true }];

    $('loading-bg-img').src = pageUrl;
    $('loading-title-text').textContent = 'AI 视觉正在逐行识读作文字迹...';
    $('loading-sub-text').textContent = '正在评估五维得分、标注错别字并生成逐句润色建议';
    showView('loading');

    try {
      const activeGrade = getActiveGrade();
      const realUrls = realPages.map(p => p.pageDataUrl);
      const reqKey = buildPendingAnalysisKey(realUrls, state.subject, activeGrade, state.essayPrompt);
      const canReusePending = state.pendingAnalysisPromise && state.pendingAnalysisImageUrl === reqKey;
      const promise = canReusePending
        ? state.pendingAnalysisPromise
        : global.EssayEngine.analyzeUploadedEssay({
            imageDataUrl: realUrls[0],
            imageDataUrls: realUrls,
            essayPrompt: state.essayPrompt,
            subject: state.subject,
            gradeLevel: activeGrade
          });
      invalidatePendingAnalysis();
      const result = await promise;
      if (state.currentView !== 'loading') return;
      if (result && result.ok && result.essay) {
        result.essay.pages = realPages.map((p, idx) => ({
          pageIdx: idx,
          cameraDataUrl: p.cameraDataUrl || p.pageDataUrl,
          pageDataUrl: p.pageDataUrl || p.cameraDataUrl
        }));
        result.essay.pageDataUrl = result.essay.pages[0].pageDataUrl;
        result.essay.cameraDataUrl = result.essay.pages[0].cameraDataUrl;
        global.EssayResultUi.openEssayResult(result.essay, { saveHistory: true });
      } else {
        showView('camera');
        showToast((result && result.error) || 'AI 批改服务暂不可用或未能识别清晰文字，请重试', 3000);
      }
    } catch (e) {
      showView('camera');
      showToast('作文识别超时，请重试', 2400);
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
        global.location.href = fromTutor ? '../一对一辅导/index.html' : '../index.html';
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
      if (e.target.files && e.target.files.length) handleUploadedEssayFiles(e.target.files);
    });

    $('btn-cam-rotate').addEventListener('click', rotateCameraView);
    $('btn-cam-shutter').addEventListener('click', handleCameraShutter);
    $('btn-go-grade').addEventListener('click', startEssayGrading);
    $('btn-preview-captured').addEventListener('click', openCapturedPagesModal);

    if ($('btn-captured-modal-close')) {
      $('btn-captured-modal-close').addEventListener('click', closeCapturedPagesModal);
    }
    if ($('btn-captured-continue')) {
      $('btn-captured-continue').addEventListener('click', closeCapturedPagesModal);
    }
    if ($('btn-captured-go-grade')) {
      $('btn-captured-go-grade').addEventListener('click', startEssayGrading);
    }
    if ($('captured-pages-modal')) {
      $('captured-pages-modal').addEventListener('click', (e) => {
        if (e.target === $('captured-pages-modal')) closeCapturedPagesModal();
      });
    }

    if ($('btn-cam-dse-grade')) {
      $('btn-cam-dse-grade').addEventListener('click', () => {
        const next = cycleDseGrade(state.activeGrade);
        loadSubjectDemo(state.subject);
        showToast(`已切换年级标准：${next}`, 1800);
      });
    }

    if ($('btn-essay-prompt')) {
      $('btn-essay-prompt').addEventListener('click', () => {
        const bar = $('cam-prompt-bar');
        const isOpen = Boolean(bar && bar.classList.contains('open'));
        syncPromptBarUi(!isOpen);
      });
    }
    if ($('essay-prompt-input')) {
      $('essay-prompt-input').addEventListener('input', (e) => {
        state.essayPrompt = String(e.target.value || '').trim();
        invalidatePendingAnalysis();
        syncPromptBarUi();
      });
      $('essay-prompt-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          syncPromptBarUi(false);
          if (state.essayPrompt) showToast('已记录作文题目，将据此严核审题立意', 1800);
        }
      });
    }
    if ($('btn-prompt-clear')) {
      $('btn-prompt-clear').addEventListener('click', () => {
        state.essayPrompt = '';
        if ($('essay-prompt-input')) $('essay-prompt-input').value = '';
        invalidatePendingAnalysis();
        syncPromptBarUi(false);
        showToast('已清空题目，将自动识别审题', 1500);
      });
    }
    if ($('btn-prompt-done')) {
      $('btn-prompt-done').addEventListener('click', () => {
        if ($('essay-prompt-input')) state.essayPrompt = String($('essay-prompt-input').value || '').trim();
        invalidatePendingAnalysis();
        syncPromptBarUi(false);
        if (state.essayPrompt) showToast('已记录作文题目，将据此严核审题立意', 1800);
      });
    }
  }

  global.EssayCameraUi = {
    loadSubjectDemo,
    runSampleGrading,
    init
  };
})(window);
