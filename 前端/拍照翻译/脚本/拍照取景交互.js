/**
 * 威学100 拍照翻译模块 — 拍照取景、数据源切换、连拍多页拖动排序与快速取词引擎 (前端/拍照翻译/脚本/拍照取景交互.js)
 */
(function (global) {
  'use strict';

  let ctx = null;
  let dragState = null;

  const quickState = {
    reticleX: 0.5,    // 相对取景器宽度的比例 0..1
    reticleY: 0.44,   // 相对取景器高度的比例 0..1
    locked: false,
    lockedWord: '',
    lockedBrief: null,
    holdTimer: null,
    isPressing: false,
    reticleDragging: false,
    panDragging: false
  };

  const MODE_META = {
    translate: {
      hint: '外文随拍随译，对照学习更便捷',
      goLabel: '开始翻译',
      rightHint: '支持单拍直译与多页连拍'
    },
    vision: {
      hint: 'AI识别图片，智能高效总结',
      goLabel: '开始识图',
      rightHint: '支持智能识图 / 总结 / 图表 / 写作 / 学词'
    },
    word: {
      hint: '拍下整页内容，点选任意单词查释义',
      goLabel: '开始取词',
      rightHint: '拍后自动框选全页英文单词'
    },
    quick: {
      hint: '',
      goLabel: '开始取词',
      rightHint: '拖动准星对准单词，长按下方按钮取词'
    }
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(s) {
    return global.TabletCore ? global.TabletCore.escapeHtml(s) : String(s || '');
  }

  function toast(msg, ms) {
    if (typeof global.showToast === 'function') global.showToast(msg, ms || 1800);
  }

  function stopWebcam() {
    if (!ctx) return;
    const { state } = ctx;
    if (state.webcamStream) {
      try { state.webcamStream.getTracks().forEach((t) => t.stop()); } catch (e) {}
      state.webcamStream = null;
    }
    const video = $('pt-cam-video');
    if (video) {
      video.srcObject = null;
      video.style.display = 'none';
    }
    const btnCam = $('btn-cam-src-webcam');
    if (btnCam) btnCam.classList.remove('active');
  }

  function triggerShutterFlash() {
    const el = $('pt-shutter-flash');
    if (!el) return;
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
  }

  function captureRotatedDataUrl(sourceEl, srcW, srcH, deg) {
    const swap = deg === 90 || deg === 270;
    const rawW = swap ? srcH : srcW;
    const rawH = swap ? srcW : srcH;
    const maxSide = 1600;
    const scale = Math.min(1, maxSide / Math.max(1, rawW, rawH));
    const w = Math.max(320, Math.round(rawW * scale));
    const h = Math.max(240, Math.round(rawH * scale));

    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate((deg * Math.PI) / 180);
    const drawW = swap ? h : w;
    const drawH = swap ? w : h;
    g.drawImage(sourceEl, -drawW / 2, -drawH / 2, drawW, drawH);
    g.restore();
    return c.toDataURL('image/jpeg', 0.91);
  }

  function normalizeImageFile(file) {
    return new Promise((resolve) => {
      if (!file || (file.type && !file.type.startsWith('image/'))) return resolve(null);
      const reader = new FileReader();
      reader.onload = () => {
        const raw = String(reader.result || '');
        if (!raw) return resolve(null);
        const img = new Image();
        img.onload = () => {
          resolve(captureRotatedDataUrl(img, img.naturalWidth || 1200, img.naturalHeight || 900, 0));
        };
        img.onerror = () => resolve(null);
        img.src = raw;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }

  function createSamplePageRecord(sampleId) {
    const sample = global.PhotoTranslateSamples.getSample(sampleId);
    return {
      id: `pt_pg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      dataUrl: sample.dataUrl,
      isSample: true,
      sampleId: sample.id,
      title: sample.subtitle || sample.title,
      shortLabel: sample.shortLabel || sample.title,
      analyzed: true,
      analyzing: false,
      error: '',
      analysis: {
        detectedLang: sample.sourceLang,
        sourceLang: sample.sourceLang,
        targetLang: sample.targetLang,
        blocks: sample.blocks.map((b) => ({ ...b, box: { ...b.box } })),
        lines: (sample.lines || []).map((l) => ({ ...l, box: { ...l.box } })),
        words: (sample.words || []).map((w) => ({ ...w, box: { ...w.box } })),
        fullOriginal: sample.fullOriginal,
        fullTranslated: sample.fullTranslated
      },
      visionCache: sample.visionData ? JSON.parse(JSON.stringify(sample.visionData)) : {}
    };
  }

  /* ==================== 取景 UI 状态同步 ==================== */

  function syncLangLabels() {
    if (!ctx) return;
    const { state } = ctx;
    const srcLabel = global.PhotoTranslateApi.getLangLabel(state.sourceLang);
    const tgtLabel = global.PhotoTranslateApi.getLangLabel(state.targetLang);

    if ($('pt-cam-src-label')) $('pt-cam-src-label').textContent = srcLabel;
    if ($('pt-cam-tgt-label')) $('pt-cam-tgt-label').textContent = tgtLabel;
    if ($('pt-res-src-label')) $('pt-res-src-label').textContent = srcLabel;
    if ($('pt-res-tgt-label')) $('pt-res-tgt-label').textContent = tgtLabel;

    const dirText = state.sourceLang === 'zh' ? '中译英' : '英译中';
    if ($('btn-cam-dir-single')) $('btn-cam-dir-single').textContent = dirText;
    if ($('btn-word-dir-toggle')) $('btn-word-dir-toggle').textContent = dirText;
  }

  function syncCameraModeUi() {
    if (!ctx) return;
    const { state } = ctx;
    const mode = state.cameraMode || 'translate';
    const meta = MODE_META[mode] || MODE_META.translate;

    document.querySelectorAll('[data-cam-mode]').forEach((btn) => {
      const active = btn.dataset.camMode === mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    // 顶部语言胶囊形态切换
    const langPair = $('pt-cam-lang-pair');
    const dirSingle = $('btn-cam-dir-single');
    const visionTitle = $('pt-cam-vision-title');
    if (langPair) langPair.style.display = mode === 'translate' ? 'inline-flex' : 'none';
    if (dirSingle) dirSingle.style.display = (mode === 'word' || mode === 'quick') ? 'inline-block' : 'none';
    if (visionTitle) visionTitle.style.display = mode === 'vision' ? 'inline-block' : 'none';

    // 居中提示语与蓝色取景框
    const hintEl = $('pt-cam-center-hint');
    if (hintEl) {
      hintEl.textContent = meta.hint;
      hintEl.style.display = meta.hint ? 'block' : 'none';
    }
    const quadSvg = $('pt-cam-quad-svg');
    if (quadSvg) quadSvg.style.opacity = mode === 'quick' ? '0' : '1';

    // 快速取词准星层 vs 普通快门
    const quickLayer = $('pt-quick-layer');
    const shutterBtn = $('btn-cam-shutter');
    const quickHoldBtn = $('btn-quick-hold');
    const batchBtn = $('btn-cam-batch-toggle');
    if (quickLayer) {
      quickLayer.classList.toggle('visible', mode === 'quick');
      quickLayer.setAttribute('aria-hidden', mode === 'quick' ? 'false' : 'true');
    }
    if (shutterBtn) shutterBtn.style.display = mode === 'quick' ? 'none' : 'flex';
    if (quickHoldBtn) quickHoldBtn.style.display = mode === 'quick' ? 'inline-flex' : 'none';
    if (batchBtn) {
      batchBtn.style.display = mode === 'quick' ? 'none' : 'inline-flex';
      batchBtn.classList.toggle('active', Boolean(state.batchMode));
      batchBtn.textContent = state.batchMode ? '连拍中' : '连拍多页';
    }

    const goLabel = $('pt-cam-go-label');
    if (goLabel) goLabel.textContent = meta.goLabel;
    const rightHint = $('pt-dock-right-hint');
    if (rightHint) rightHint.textContent = state.batchMode && mode !== 'quick'
      ? '连拍已开启：拍完点击右侧蓝色按钮识别'
      : meta.rightHint;

    const previewImg = $('pt-cam-preview-img');
    if (previewImg) {
      previewImg.classList.toggle('pan-enabled', mode === 'quick');
    }

    if (mode === 'quick') {
      unlockQuickWord(false);
      // 若当前是中文样张且切到快速取词，自动切回英文长文方便立即体验
      if (state.sourceMode === 'sample' && state.activeSampleId === 'sample_zh_essay') {
        loadSamplePreview('sample_slow_living');
      }
      positionQuickReticle();
    } else {
      unlockQuickWord(false);
    }

    syncLangLabels();
    renderBatchStack();
  }

  function syncSourceButtons() {
    if (!ctx) return;
    const { state } = ctx;
    const btnSample = $('btn-cam-src-sample');
    const btnWebcam = $('btn-cam-src-webcam');
    const sampleChips = $('pt-cam-sample-chips');
    if (btnSample) btnSample.classList.toggle('active', state.sourceMode === 'sample');
    if (btnWebcam) btnWebcam.classList.toggle('active', state.sourceMode === 'webcam');
    if (sampleChips) sampleChips.style.display = state.sourceMode === 'sample' ? 'flex' : 'none';
  }

  function loadSamplePreview(sampleId) {
    if (!ctx) return;
    const { state } = ctx;
    stopWebcam();
    state.sourceMode = 'sample';
    state.activeSampleId = sampleId || 'sample_slow_living';
    state.camRotation = 0;

    const sample = global.PhotoTranslateSamples.getSample(state.activeSampleId);
    const img = $('pt-cam-preview-img');
    if (img && sample) {
      img.style.display = 'block';
      img.style.transform = 'rotate(0deg)';
      img.src = sample.dataUrl;
    }

    // 根据样张语种自动匹配翻译方向（中文短文自动中译英，其余英译中）
    if (sample) {
      state.sourceLang = sample.sourceLang || 'en';
      state.targetLang = sample.targetLang || 'zh';
      syncLangLabels();
    }

    document.querySelectorAll('#pt-cam-sample-chips [data-sample-id]').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.sampleId === state.activeSampleId);
    });
    syncSourceButtons();
    if (state.cameraMode === 'quick') {
      unlockQuickWord(false);
    }
  }

  async function toggleWebcam() {
    if (!ctx) return;
    const { state } = ctx;
    if (state.sourceMode === 'webcam' && state.webcamStream) {
      loadSamplePreview(state.activeSampleId);
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast('当前环境不支持真机摄像头，可使用「相册导入」或「示范样张」', 2400);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1600 }, height: { ideal: 1200 } },
        audio: false
      });
      state.webcamStream = stream;
      state.sourceMode = 'webcam';
      state.camRotation = 0;

      const video = $('pt-cam-video');
      const img = $('pt-cam-preview-img');
      if (img) img.style.display = 'none';
      if (video) {
        video.srcObject = stream;
        video.style.display = 'block';
        video.style.transform = 'rotate(0deg)';
      }
      syncSourceButtons();
      toast('真机摄像头已开启，对准文本点击快门即可识别', 2100);
    } catch (e) {
      toast('未能打开摄像头（未检测到设备或未授权），请使用「相册导入」或「示范样张」', 2500);
    }
  }

  function rotateCameraView() {
    if (!ctx) return;
    const { state } = ctx;
    state.camRotation = (state.camRotation + 90) % 360;
    const target = state.sourceMode === 'webcam' ? $('pt-cam-video') : $('pt-cam-preview-img');
    if (target) {
      target.style.transform = `rotate(${state.camRotation}deg)`;
    }
    toast(`已旋转画面至 ${state.camRotation}°`, 1200);
  }

  /* ==================== 连拍多页栈 & 写作同款拖动排序管理弹窗 ==================== */

  function renderBatchStack() {
    if (!ctx) return;
    const { state } = ctx;
    const stack = $('pt-cam-captured-stack');
    const thumbBox = $('btn-cam-preview-stack');
    const thumbImg = $('pt-cam-stack-thumb');
    const countEl = $('pt-cam-stack-count');
    if (!stack || !thumbBox || !thumbImg || !countEl) return;

    const total = state.pendingBatchPages.length;
    if (!total || state.cameraMode === 'quick') {
      stack.classList.remove('visible');
      thumbBox.classList.remove('has-multi');
      thumbImg.removeAttribute('src');
      countEl.textContent = '0';
      if (!total) closeCapturedModal();
      return;
    }

    const latest = state.pendingBatchPages[total - 1];
    thumbImg.src = latest.dataUrl || '';
    countEl.textContent = String(total);
    thumbBox.classList.toggle('has-multi', total > 1);
    stack.classList.add('visible');

    const modal = $('pt-captured-modal');
    if (modal && modal.classList.contains('open')) {
      renderCapturedPagesGrid();
    }
  }

  function renderCapturedPagesGrid(placeholderIdx = -1) {
    if (!ctx) return;
    const { state } = ctx;
    const grid = $('pt-captured-pages-grid');
    const countBadge = $('pt-captured-modal-count');
    if (!grid) return;

    const pages = state.pendingBatchPages;
    if (countBadge) countBadge.textContent = `共 ${pages.length} 张`;
    grid.innerHTML = '';

    pages.forEach((page, idx) => {
      const card = document.createElement('div');
      card.className = 'captured-photo-card' + (idx === placeholderIdx ? ' is-drag-placeholder' : '');
      card.dataset.idx = String(idx);

      const badge = document.createElement('span');
      badge.className = 'captured-photo-index';
      badge.textContent = `第 ${idx + 1} 页`;

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'captured-photo-del';
      delBtn.title = '删除这一页';
      delBtn.textContent = '✕';
      delBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        pages.splice(idx, 1);
        renderBatchStack();
        if (pages.length) renderCapturedPagesGrid();
        toast('已移除该页照片', 1200);
      });

      const imgWrap = document.createElement('div');
      imgWrap.className = 'captured-photo-img-wrap';
      const img = document.createElement('img');
      img.className = 'captured-photo-img';
      img.src = page.dataUrl || '';
      img.alt = `第 ${idx + 1} 页`;
      img.draggable = false;
      imgWrap.appendChild(img);

      const dragBar = document.createElement('div');
      dragBar.className = 'captured-photo-drag-bar';
      dragBar.textContent = pages.length > 1 ? '⋮⋮ 拖动调整顺序' : (page.title || `第 ${idx + 1} 张照片`);

      card.appendChild(badge);
      card.appendChild(delBtn);
      card.appendChild(imgWrap);
      card.appendChild(dragBar);
      card.addEventListener('pointerdown', (e) => startBatchCardDrag(e, idx, card));
      grid.appendChild(card);
    });
  }

  function startBatchCardDrag(e, initialIdx, sourceCard) {
    if (!ctx) return;
    const { state } = ctx;
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target && e.target.closest('.captured-photo-del')) return;
    if (state.pendingBatchPages.length <= 1) return;

    const modal = $('pt-captured-modal');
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

      const grid = $('pt-captured-pages-grid');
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
        const [moved] = state.pendingBatchPages.splice(dragState.fromIdx, 1);
        state.pendingBatchPages.splice(targetIdx, 0, moved);
        dragState.fromIdx = targetIdx;
        renderCapturedPagesGrid(dragState.fromIdx);
        renderBatchStack();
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
        renderCapturedPagesGrid();
        renderBatchStack();
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
  }

  function openCapturedModal() {
    if (!ctx || !ctx.state.pendingBatchPages.length) {
      toast('请先拍照或导入照片', 1500);
      return;
    }
    renderCapturedPagesGrid();
    const modal = $('pt-captured-modal');
    if (modal) modal.classList.add('open');
  }

  function closeCapturedModal() {
    const modal = $('pt-captured-modal');
    if (modal) modal.classList.remove('open');
    if (dragState && dragState.ghostEl && dragState.ghostEl.parentNode) {
      dragState.ghostEl.parentNode.removeChild(dragState.ghostEl);
    }
    dragState = null;
  }

  /* ==================== 快门采集 & 相册多图导入 ==================== */

  function captureCurrentFrameAsPage() {
    const { state } = ctx;
    if (state.sourceMode === 'webcam' && state.webcamStream) {
      const video = $('pt-cam-video');
      const dataUrl = captureRotatedDataUrl(
        video,
        video.videoWidth || 1280,
        video.videoHeight || 960,
        state.camRotation
      );
      return {
        id: `pt_pg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        dataUrl,
        title: '实拍照片',
        isSample: false,
        analyzed: false,
        analyzing: false,
        error: '',
        analysis: null,
        visionCache: {}
      };
    }

    if (state.sourceMode === 'upload') {
      const img = $('pt-cam-preview-img');
      if (img && img.src) {
        const dataUrl = state.camRotation
          ? captureRotatedDataUrl(img, img.naturalWidth || 1200, img.naturalHeight || 900, state.camRotation)
          : img.src;
        return {
          id: `pt_pg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          dataUrl,
          title: state.lastUploadedTitle || '相册照片',
          isSample: false,
          analyzed: false,
          analyzing: false,
          error: '',
          analysis: null,
          visionCache: {}
        };
      }
    }

    // 示范样张
    if (state.camRotation === 0) {
      return createSamplePageRecord(state.activeSampleId);
    }
    const img = $('pt-cam-preview-img');
    const rotated = captureRotatedDataUrl(img, img.naturalWidth || 1600, img.naturalHeight || 1120, state.camRotation);
    return {
      id: `pt_pg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      dataUrl: rotated,
      title: '旋转照片',
      isSample: false,
      analyzed: false,
      analyzing: false,
      error: '',
      analysis: null,
      visionCache: {}
    };
  }

  function handleShutterClick() {
    if (!ctx) return;
    const { state } = ctx;
    if (state.cameraMode === 'quick') return;

    triggerShutterFlash();
    const pageRec = captureCurrentFrameAsPage();
    if (!pageRec) return;

    // 连拍多页模式或结果页追加模式：入队列并弹出写作风格缩略图栈
    if (state.batchMode || state.appendMode) {
      state.pendingBatchPages.push(pageRec);
      renderBatchStack();

      if (state.sourceMode === 'sample') {
        const order = ['sample_slow_living', 'sample_deep_focus', 'sample_chart_study', 'sample_zh_essay'];
        const curIdx = order.indexOf(state.activeSampleId);
        const nextId = order[(curIdx + 1) % order.length];
        toast(`已拍摄第 ${state.pendingBatchPages.length} 页，可继续连拍或点击右侧蓝色按钮识别`, 2000);
        setTimeout(() => {
          if (state.sourceMode === 'sample' && state.currentView === 'camera') {
            loadSamplePreview(nextId);
          }
        }, 300);
      } else {
        toast(`已拍摄第 ${state.pendingBatchPages.length} 页，点击缩略图可拖动排序或删除`, 1900);
      }
      return;
    }

    // 单拍直出模式：直接进入扫描加载并展示对应模式结果（参考图 593 → 592 / 587 → 580 / 586）
    ctx.startRecognitionWithPages([pageRec], state.cameraMode);
  }

  async function handleAlbumFiles(fileList) {
    if (!ctx) return;
    const { state } = ctx;
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return;

    const added = [];
    for (const f of files) {
      const url = await normalizeImageFile(f);
      if (url) {
        const cleanName = String(f.name || '').replace(/\.[^.]+$/, '').trim() || '相册照片';
        added.push({
          id: `pt_pg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          dataUrl: url,
          title: cleanName,
          isSample: false,
          analyzed: false,
          analyzing: false,
          error: '',
          analysis: null,
          visionCache: {}
        });
      }
    }

    if (!added.length) {
      toast('请选择有效的 JPG / PNG 图片文件', 2000);
      return;
    }

    stopWebcam();
    state.sourceMode = 'upload';
    state.camRotation = 0;
    state.lastUploadedTitle = added[added.length - 1].title;
    const img = $('pt-cam-preview-img');
    if (img) {
      img.style.display = 'block';
      img.style.transform = 'rotate(0deg)';
      img.src = added[added.length - 1].dataUrl;
    }
    syncSourceButtons();

    // 快速取词模式下导入相册图片：直接留在取景器供准星取词
    if (state.cameraMode === 'quick') {
      state.quickUploadedPage = added[0];
      unlockQuickWord(false);
      toast('已载入图片，拖动准星对准单词并长按「长按取词」', 2200);
      return;
    }

    // 单张导入且未开启连拍：直接开始识别
    if (added.length === 1 && !state.batchMode && !state.appendMode && state.pendingBatchPages.length === 0) {
      ctx.startRecognitionWithPages(added, state.cameraMode);
      return;
    }

    // 多图导入或连拍模式：进入多页队列并展开右侧缩略图栈
    state.pendingBatchPages.push(...added);
    renderBatchStack();
    toast(`已导入 ${added.length} 张照片（共 ${state.pendingBatchPages.length} 张），点击缩略图可排序或点蓝色按钮识别`, 2400);
  }

  function submitPendingBatch() {
    if (!ctx) return;
    const { state } = ctx;
    closeCapturedModal();
    if (!state.pendingBatchPages.length) {
      handleShutterClick();
      return;
    }
    const queue = state.pendingBatchPages.slice();
    state.pendingBatchPages = [];
    renderBatchStack();

    if (state.appendMode && state.pages.length > 0) {
      const startIdx = state.pages.length;
      state.pages.push(...queue);
      state.appendMode = false;
      ctx.openResultForCurrentPages(state.activeResultMode || state.cameraMode, startIdx);
      return;
    }

    ctx.startRecognitionWithPages(queue, state.cameraMode);
  }

  /* ==================== 快速取词（参考图 584 → 583）核心引擎 ==================== */

  function positionQuickReticle() {
    const anchor = $('pt-quick-reticle-anchor');
    if (!anchor) return;
    anchor.style.left = `${(quickState.reticleX * 100).toFixed(2)}%`;
    anchor.style.top = `${(quickState.reticleY * 100).toFixed(2)}%`;

    // 若准星靠近底部，则将释义卡自动翻转到准星上方，防止遮挡
    const pop = $('pt-quick-popover');
    if (pop) {
      const placeAbove = quickState.reticleY > 0.62;
      pop.classList.toggle('pos-above', placeAbove);
      pop.classList.toggle('pos-below', !placeAbove);
      if (placeAbove) {
        pop.style.top = 'auto';
        pop.style.bottom = 'calc(100% + 14px)';
      } else {
        pop.style.bottom = 'auto';
        pop.style.top = 'calc(100% + 14px)';
      }
    }
  }

  /**
   * 将取景器中的准星归一化位置 (rx, ry) 映射为 object-fit:cover 图片上的真实归一化坐标 (ix, iy)
   */
  function mapReticleToImageNorm(rx, ry) {
    const vpEl = $('pt-cam-viewport');
    const img = $('pt-cam-preview-img');
    if (!vpEl || !img || !img.naturalWidth || !img.naturalHeight) {
      return { ix: rx, iy: ry };
    }
    const vw = vpEl.clientWidth || 2000;
    const vh = vpEl.clientHeight || 974;
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    const scale = Math.max(vw / nw, vh / nh);
    const drawnW = nw * scale;
    const drawnH = nh * scale;
    // 与 CSS object-position: center 16% 保持完全一致
    const offsetX = (vw - drawnW) * 0.5;
    const offsetY = (vh - drawnH) * 0.16;

    const px = rx * vw;
    const py = ry * vh;
    const ix = (px - offsetX) / drawnW;
    const iy = (py - offsetY) / drawnH;
    return {
      ix: Math.max(0, Math.min(1, ix)),
      iy: Math.max(0, Math.min(1, iy))
    };
  }

  function findWordUnderReticleInSample() {
    const { state } = ctx;
    const sample = global.PhotoTranslateSamples.getSample(state.activeSampleId);
    if (!sample || !Array.isArray(sample.words) || !sample.words.length) return null;

    const { ix, iy } = mapReticleToImageNorm(quickState.reticleX, quickState.reticleY);
    let best = null;
    let bestDist = Infinity;

    for (const w of sample.words) {
      if (!w || !w.box || !w.cleanWord) continue;
      const b = w.box;
      // 直接命中框内优先级最高
      const inside = ix >= b.x - 0.008 && ix <= b.x + b.w + 0.008 && iy >= b.y - 0.012 && iy <= b.y + b.h + 0.012;
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      const dist = inside ? Math.hypot(ix - cx, iy - cy) * 0.15 : Math.hypot(ix - cx, (iy - cy) * 1.45);
      if (dist < bestDist) {
        bestDist = dist;
        best = w;
      }
    }
    return best;
  }

  function captureQuickReticleCropDataUrl() {
    const { state } = ctx;
    const vpEl = $('pt-cam-viewport');
    const srcEl = state.sourceMode === 'webcam' ? $('pt-cam-video') : $('pt-cam-preview-img');
    if (!vpEl || !srcEl) return '';
    const nw = state.sourceMode === 'webcam' ? (srcEl.videoWidth || 1280) : (srcEl.naturalWidth || 1200);
    const nh = state.sourceMode === 'webcam' ? (srcEl.videoHeight || 960) : (srcEl.naturalHeight || 900);
    const { ix, iy } = mapReticleToImageNorm(quickState.reticleX, quickState.reticleY);

    const cropW = Math.round(nw * 0.28);
    const cropH = Math.round(nh * 0.18);
    const sx = Math.max(0, Math.min(nw - cropW, Math.round(ix * nw - cropW / 2)));
    const sy = Math.max(0, Math.min(nh - cropH, Math.round(iy * nh - cropH / 2)));

    const c = document.createElement('canvas');
    c.width = Math.max(240, cropW);
    c.height = Math.max(120, cropH);
    const g = c.getContext('2d');
    g.drawImage(srcEl, sx, sy, cropW, cropH, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.92);
  }

  function unlockQuickWord(showHint) {
    clearTimeout(quickState.holdTimer);
    quickState.holdTimer = null;
    quickState.locked = false;
    quickState.lockedWord = '';
    quickState.lockedBrief = null;
    quickState.isPressing = false;

    const tip = $('pt-quick-status-tip');
    const box = $('pt-quick-reticle-box');
    const live = $('pt-quick-live-preview');
    const pop = $('pt-quick-popover');
    const btn = $('btn-quick-hold');
    if (tip) tip.textContent = '长按按键取词';
    if (box) box.classList.remove('scanning', 'locked');
    if (live) {
      live.classList.remove('visible');
      live.textContent = '';
    }
    if (pop) pop.classList.remove('open');
    if (btn) btn.classList.remove('pressing');
    if (showHint) toast('已解锁，可继续对准其他单词长按取词', 1300);
  }

  async function lockQuickWordResult() {
    if (!ctx) return;
    const { state } = ctx;
    const tip = $('pt-quick-status-tip');
    const box = $('pt-quick-reticle-box');
    const live = $('pt-quick-live-preview');
    const pop = $('pt-quick-popover');

    let targetWord = null;
    if (state.sourceMode === 'sample') {
      targetWord = findWordUnderReticleInSample();
    } else {
      // 真机摄像头或相册导入：裁剪准星局部区域调用接口识别
      if (tip) tip.textContent = '正在识别准星单词...';
      const cropUrl = captureQuickReticleCropDataUrl();
      if (cropUrl) {
        const res = await global.PhotoTranslateApi.analyzePhoto(cropUrl, {
          sourceLang: state.sourceLang,
          targetLang: state.targetLang
        });
        if (res && res.ok && Array.isArray(res.words) && res.words.length) {
          // 取最靠近裁剪中心的词
          let nearest = res.words[0];
          let minD = Infinity;
          res.words.forEach((w) => {
            if (!w || !w.box) return;
            const d = Math.hypot((w.box.x + w.box.w / 2) - 0.5, (w.box.y + w.box.h / 2) - 0.5);
            if (d < minD) { minD = d; nearest = w; }
          });
          targetWord = nearest;
        }
      }
    }

    if (!targetWord || !(targetWord.cleanWord || targetWord.text)) {
      unlockQuickWord(false);
      toast('未在准星内检测到英文单词，请拖动准星对准单词重试', 2000);
      return;
    }

    const cleanWord = targetWord.cleanWord || targetWord.text;
    quickState.locked = true;
    quickState.lockedWord = cleanWord;

    if (tip) tip.textContent = '结果已锁定';
    if (box) {
      box.classList.remove('scanning');
      box.classList.add('locked');
    }
    if (live) live.classList.remove('visible');

    $('pt-quick-pop-word').textContent = cleanWord;
    $('pt-quick-pop-phonetics').innerHTML = '<span style="color:#94a3b8;font-size:18px;">加载音标中...</span>';
    $('pt-quick-pop-defs').textContent = '正在查询释义...';
    positionQuickReticle();
    if (pop) pop.classList.add('open');

    const brief = await global.PhotoTranslateApi.lookupWordBrief(cleanWord, targetWord);
    if (!quickState.locked || quickState.lockedWord !== cleanWord) return;
    quickState.lockedBrief = brief;

    const uk = (brief && brief.ukPhonetic) || targetWord.uk || '';
    const us = (brief && brief.usPhonetic) || targetWord.us || '';
    const speakerSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>`;

    const ipaParts = [];
    if (uk || !us) {
      ipaParts.push(`
        <button type="button" class="pt-popover-ipa-btn" data-quick-speak="uk">
          <span class="pt-popover-ipa-speaker">${speakerSvg}</span>
          <span>英 ${escapeHtml(uk || '发音')}</span>
        </button>`);
    }
    if (us || !uk) {
      ipaParts.push(`
        <button type="button" class="pt-popover-ipa-btn" data-quick-speak="us">
          <span class="pt-popover-ipa-speaker">${speakerSvg}</span>
          <span>美 ${escapeHtml(us || '发音')}</span>
        </button>`);
    }
    $('pt-quick-pop-phonetics').innerHTML = ipaParts.join('');
    $('pt-quick-pop-phonetics').querySelectorAll('[data-quick-speak]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        global.PhotoTranslateApi.speak(cleanWord, btn.dataset.quickSpeak === 'us' ? 'us' : 'uk');
      });
    });

    const defsHtml = brief && Array.isArray(brief.definitions) && brief.definitions.length
      ? brief.definitions.map((d) => `<div>${escapeHtml(d.pos ? d.pos + ' ' : '')}${escapeHtml(d.meaning || '')}</div>`).join('')
      : escapeHtml((brief && brief.brief) || '点击下方查看详细释义');
    $('pt-quick-pop-defs').innerHTML = defsHtml;
  }

  function bindQuickReticleEvents() {
    const vpEl = $('pt-cam-viewport');
    const box = $('pt-quick-reticle-box');
    const holdBtn = $('btn-quick-hold');

    const moveReticleToClientPoint = (clientX, clientY) => {
      if (!vpEl) return;
      const rect = vpEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const rx = (clientX - rect.left) / rect.width;
      const ry = (clientY - rect.top) / rect.height;
      quickState.reticleX = Math.max(0.14, Math.min(0.86, rx));
      quickState.reticleY = Math.max(0.18, Math.min(0.82, ry));
      positionQuickReticle();

      if (ctx.state.sourceMode === 'sample') {
        const hit = findWordUnderReticleInSample();
        const live = $('pt-quick-live-preview');
        if (live && hit && hit.cleanWord) {
          live.textContent = `已对准：${hit.cleanWord}`;
          live.classList.add('visible');
        }
      }
    };

    // 拖动准星框对准屏幕任意单词
    if (box) {
      box.addEventListener('pointerdown', (e) => {
        if (ctx.state.cameraMode !== 'quick') return;
        e.stopPropagation();
        if (quickState.locked) unlockQuickWord(false);
        quickState.reticleDragging = true;

        const onMove = (ev) => {
          if (!quickState.reticleDragging) return;
          moveReticleToClientPoint(ev.clientX, ev.clientY);
        };
        const onUp = () => {
          quickState.reticleDragging = false;
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      });
    }

    // 在快速取词模式下，点击取景器任意文字位置也可快速移动准星（或解锁当前卡片）
    if (vpEl) {
      vpEl.addEventListener('click', (e) => {
        if (ctx.state.cameraMode !== 'quick') return;
        if (e.target.closest('button, .pt-cam-topbar, .cam-bottom-left-wrap, .pt-word-popover, .pt-quick-reticle-box')) return;
        if (quickState.locked) {
          unlockQuickWord(false);
        }
        moveReticleToClientPoint(e.clientX, e.clientY);
      });
    }

    // 长按「长按取词」按钮扫描并锁定（同时兼容轻按即时锁定，方便鼠标体验）
    if (holdBtn) {
      const startHold = (e) => {
        e.preventDefault();
        if (quickState.locked) {
          unlockQuickWord(false);
        }
        quickState.isPressing = true;
        holdBtn.classList.add('pressing');
        const rBox = $('pt-quick-reticle-box');
        const tip = $('pt-quick-status-tip');
        if (rBox) rBox.classList.add('scanning');
        if (tip) tip.textContent = '正在扫描瞄准词...';

        if (ctx.state.sourceMode === 'sample') {
          const hit = findWordUnderReticleInSample();
          const live = $('pt-quick-live-preview');
          if (live && hit && hit.cleanWord) {
            live.textContent = `识别中：${hit.cleanWord}`;
            live.classList.add('visible');
          }
        }

        clearTimeout(quickState.holdTimer);
        quickState.holdTimer = setTimeout(() => {
          if (quickState.isPressing) {
            quickState.isPressing = false;
            holdBtn.classList.remove('pressing');
            lockQuickWordResult();
          }
        }, 280);
      };

      const endHold = () => {
        if (!quickState.isPressing) return;
        quickState.isPressing = false;
        holdBtn.classList.remove('pressing');
        clearTimeout(quickState.holdTimer);
        quickState.holdTimer = null;
        // 松手立即锁定（兼顾短按与长按手感）
        lockQuickWordResult();
      };

      holdBtn.addEventListener('pointerdown', startHold);
      window.addEventListener('pointerup', endHold);
      window.addEventListener('pointercancel', endHold);
    }

    $('btn-quick-pop-close').addEventListener('click', (e) => {
      e.stopPropagation();
      unlockQuickWord(false);
    });

    $('btn-quick-pop-detail').addEventListener('click', (e) => {
      e.stopPropagation();
      if (quickState.lockedWord) {
        ctx.jumpToWordDetail(quickState.lockedWord);
      }
    });
  }

  /* ==================== 初始化绑定 ==================== */

  function init(appCtx) {
    ctx = appCtx;

    // 1. 返回查词首页（若从结果页追加拍多页进入，则返回结果页）
    $('btn-cam-back').addEventListener('click', () => {
      stopWebcam();
      global.PhotoTranslateApi.stopSpeak();
      if (ctx.state.appendMode && ctx.state.pages.length > 0) {
        ctx.state.appendMode = false;
        ctx.state.pendingBatchPages = [];
        renderBatchStack();
        ctx.showView(ctx.state.activeResultMode === 'word' ? 'word-result' : (ctx.state.activeResultMode === 'vision' ? 'vision-result' : 'translate-result'));
        return;
      }
      global.navigateToPage('../查词/index.html');
    });

    // 2. 顶部语言选择与一键互换
    $('btn-cam-src-lang').addEventListener('click', () => ctx.openLanguageModal('source'));
    $('btn-cam-tgt-lang').addEventListener('click', () => ctx.openLanguageModal('target'));
    $('btn-cam-swap-lang').addEventListener('click', () => ctx.swapLanguages(false));
    $('btn-cam-dir-single').addEventListener('click', () => ctx.swapLanguages(false));

    // 3. 右上角：连拍多页开关 & 历史记录
    $('btn-cam-batch-toggle').addEventListener('click', () => {
      ctx.state.batchMode = !ctx.state.batchMode;
      if (!ctx.state.batchMode && ctx.state.pendingBatchPages.length === 0) {
        renderBatchStack();
      }
      syncCameraModeUi();
      toast(ctx.state.batchMode ? '已开启连拍多页模式，可连续拍多张再统一识别' : '已切回单拍直译模式', 1700);
    });

    $('btn-cam-history').addEventListener('click', () => {
      stopWebcam();
      global.PTHistoryUi.open();
    });

    // 4. 底部 4 大功能模式切换（拍照翻译 / 拍照识图 / 拍照取词 / 快速取词，无文件扫描）
    document.querySelectorAll('[data-cam-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.camMode;
        if (!nextMode) return;
        ctx.state.cameraMode = nextMode;
        syncCameraModeUi();
      });
    });

    // 5. 左下角：示范样张 chips + 示范样张 / 真机摄像头 / 旋转画面
    document.querySelectorAll('#pt-cam-sample-chips [data-sample-id]').forEach((chip) => {
      chip.addEventListener('click', () => loadSamplePreview(chip.dataset.sampleId));
    });
    $('btn-cam-src-sample').addEventListener('click', () => loadSamplePreview(ctx.state.activeSampleId));
    $('btn-cam-src-webcam').addEventListener('click', toggleWebcam);
    $('btn-cam-rotate').addEventListener('click', rotateCameraView);

    // 6. 底部左侧相册导入 + 居中快门
    $('btn-cam-album').addEventListener('click', () => {
      const inp = $('pt-upload-input');
      if (!inp) return;
      inp.value = '';
      inp.click();
    });
    $('pt-upload-input').addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length) {
        handleAlbumFiles(e.target.files);
      }
    });
    $('btn-cam-shutter').addEventListener('click', handleShutterClick);

    // 7. 连拍栈与写作风格多页管理弹窗
    $('btn-cam-preview-stack').addEventListener('click', openCapturedModal);
    $('btn-cam-go-batch').addEventListener('click', submitPendingBatch);
    $('btn-captured-modal-close').addEventListener('click', closeCapturedModal);
    $('btn-captured-continue').addEventListener('click', closeCapturedModal);
    $('btn-captured-go').addEventListener('click', submitPendingBatch);
    $('pt-captured-modal').addEventListener('click', (e) => {
      if (e.target === $('pt-captured-modal')) closeCapturedModal();
    });

    // 8. 快速取词交互绑定
    bindQuickReticleEvents();

    // 默认载入《The Beauty of Slow Living》英文长文样张
    loadSamplePreview(ctx.state.activeSampleId || 'sample_slow_living');
    syncCameraModeUi();
  }

  global.PTCameraUi = {
    init,
    stopWebcam,
    syncLangLabels,
    syncCameraModeUi,
    loadSamplePreview,
    createSamplePageRecord,
    renderBatchStack,
    unlockQuickWord
  };
})(window);
