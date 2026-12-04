/**
 * 威学100 查词模块 — 拍照多图采集、拍照取词浮窗（图3/5/7）与拍照翻译覆盖（图6）交互引擎 (前端/查词/脚本/拍照识别交互.js)
 */
(function (global) {
  'use strict';

  const photoState = {
    sourceMode: 'sample',     // sample | webcam | upload
    activeSampleId: 'sample_notebook',
    targetMode: 'word',       // word | translate
    sourceLang: 'en',
    targetLang: 'zh',
    camRotation: 0,
    webcamStream: null,
    appendMode: false,        // 是否从结果页点击 "+ 拍多页" 进入追加模式

    // 多张已拍照片队列: [{ id, dataUrl, isSample, sampleId, analyzed, analyzing, error, analysis }]
    pages: [],
    activePageIdx: 0,
    selectedWordIdx: -1,
    activePopoverWord: '',
    activeBilingualBlock: null,
    sessionId: '',
    resultReturnView: 'home',
    historyDateFilter: 'all',
    cameraDraftSnapshot: null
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
    if (photoState.webcamStream) {
      try { photoState.webcamStream.getTracks().forEach((t) => t.stop()); } catch (e) {}
      photoState.webcamStream = null;
    }
    const video = $('dict-cam-video');
    if (video) {
      video.srcObject = null;
      video.style.display = 'none';
    }
    const btnCam = $('btn-cam-src-webcam');
    if (btnCam) btnCam.classList.remove('active');
  }

  function syncCameraModeButtons() {
    document.querySelectorAll('[data-cam-target-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.camTargetMode === photoState.targetMode);
    });
  }

  function syncSourceButtons() {
    const btnSample = $('btn-cam-src-sample');
    const btnWebcam = $('btn-cam-src-webcam');
    const btnUpload = $('btn-cam-src-upload');
    const switcher = $('cam-sample-switcher');
    if (btnSample) btnSample.classList.toggle('active', photoState.sourceMode === 'sample');
    if (btnWebcam) btnWebcam.classList.toggle('active', photoState.sourceMode === 'webcam');
    if (btnUpload) btnUpload.classList.toggle('active', photoState.sourceMode === 'upload');
    if (switcher) switcher.style.display = photoState.sourceMode === 'sample' ? 'flex' : 'none';
  }

  function loadSamplePreview(sampleId) {
    stopWebcam();
    photoState.sourceMode = 'sample';
    photoState.activeSampleId = sampleId || 'sample_notebook';
    photoState.camRotation = 0;

    const sample = global.DictPhotoSamples.getSample(photoState.activeSampleId);
    const img = $('dict-cam-preview-img');
    if (img && sample) {
      img.style.display = 'block';
      img.style.transform = 'rotate(0deg)';
      img.src = sample.dataUrl;
    }

    document.querySelectorAll('#cam-sample-switcher [data-sample-id]').forEach((ch) => {
      ch.classList.toggle('active', ch.dataset.sampleId === photoState.activeSampleId);
    });
    syncSourceButtons();
  }

  async function toggleWebcam() {
    if (photoState.sourceMode === 'webcam' && photoState.webcamStream) {
      loadSamplePreview(photoState.activeSampleId);
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast('当前环境不支持真机摄像头，可使用「相册选多张」或「示范样张」', 2400);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1600 }, height: { ideal: 1200 } },
        audio: false
      });
      photoState.webcamStream = stream;
      photoState.sourceMode = 'webcam';
      photoState.camRotation = 0;

      const video = $('dict-cam-video');
      const img = $('dict-cam-preview-img');
      if (img) img.style.display = 'none';
      if (video) {
        video.srcObject = stream;
        video.style.display = 'block';
        video.style.transform = 'rotate(0deg)';
      }
      syncSourceButtons();
      toast('摄像头已开启，可连续点击快门拍多张照片', 2200);
    } catch (e) {
      toast('未能打开摄像头（未检测到设备或未授权），可使用「相册选多张」', 2400);
    }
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
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate((deg * Math.PI) / 180);
    const drawW = swap ? h : w;
    const drawH = swap ? w : h;
    ctx.drawImage(sourceEl, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
    return c.toDataURL('image/jpeg', 0.9);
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

  function triggerShutterFlash() {
    const el = $('cam-shutter-flash');
    if (!el) return;
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
  }

  function renderCameraQueue() {
    const stack = $('dict-cam-captured-stack');
    const thumbBox = $('btn-dict-preview-captured');
    const thumbImg = $('dict-cam-thumb-img');
    const thumbBadge = $('dict-cam-thumb-badge');
    const goLabel = $('dict-cam-go-label');
    if (!stack || !thumbBox || !thumbImg || !thumbBadge) return;

    const total = photoState.pages.length;
    if (!total) {
      stack.classList.remove('visible');
      thumbBox.classList.remove('has-multi');
      thumbImg.removeAttribute('src');
      thumbBadge.textContent = '0';
      closeCapturedPagesModal();
      return;
    }

    const latest = photoState.pages[total - 1];
    thumbImg.src = latest.dataUrl;
    thumbBadge.textContent = String(total);
    thumbBox.classList.toggle('has-multi', total > 1);
    if (goLabel) goLabel.textContent = '开始识别';
    stack.classList.add('visible');

    const modal = $('dict-captured-modal');
    if (modal && modal.classList.contains('open')) {
      renderCapturedPagesGrid();
    }
  }

  function renderCapturedPagesGrid() {
    const grid = $('dict-captured-pages-grid');
    const countBadge = $('dict-captured-modal-count');
    if (!grid) return;

    const total = photoState.pages.length;
    if (countBadge) countBadge.textContent = `共 ${total} 张`;
    grid.innerHTML = '';

    photoState.pages.forEach((page, idx) => {
      const card = document.createElement('div');
      card.className = 'captured-photo-card';
      card.dataset.idx = String(idx);

      const badge = document.createElement('span');
      badge.className = 'captured-photo-index';
      badge.textContent = `第 ${idx + 1} 页`;

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'captured-photo-del';
      delBtn.title = '删除这一页';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        photoState.pages.splice(idx, 1);
        if (photoState.activePageIdx >= photoState.pages.length) {
          photoState.activePageIdx = Math.max(0, photoState.pages.length - 1);
        }
        renderCameraQueue();
        if (photoState.pages.length) renderCapturedPagesGrid();
        toast('已移除该张照片', 1200);
      });

      const imgWrap = document.createElement('div');
      imgWrap.className = 'captured-photo-img-wrap';
      const img = document.createElement('img');
      img.className = 'captured-photo-img';
      img.src = page.dataUrl || '';
      img.alt = `第 ${idx + 1} 页照片`;
      img.draggable = false;
      imgWrap.appendChild(img);

      const metaBar = document.createElement('div');
      metaBar.className = 'captured-photo-meta';
      metaBar.textContent = page.title || `第 ${idx + 1} 张照片`;

      card.appendChild(badge);
      card.appendChild(delBtn);
      card.appendChild(imgWrap);
      card.appendChild(metaBar);
      grid.appendChild(card);
    });
  }

  function openCapturedPagesModal() {
    if (!photoState.pages.length) {
      toast('请先拍照或选择照片', 1600);
      return;
    }
    renderCapturedPagesGrid();
    const modal = $('dict-captured-modal');
    if (modal) modal.classList.add('open');
  }

  function closeCapturedPagesModal() {
    const modal = $('dict-captured-modal');
    if (modal) modal.classList.remove('open');
  }

  function createSamplePageRecord(sampleId) {
    const sample = global.DictPhotoSamples.getSample(sampleId);
    return {
      id: `pg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      dataUrl: sample.dataUrl,
      isSample: true,
      sampleId: sample.id,
      title: sample.title,
      subtitle: sample.subtitle || '',
      analyzed: true,
      analyzing: false,
      error: '',
      analysis: {
        detectedLang: sample.sourceLang,
        sourceLang: sample.sourceLang,
        targetLang: sample.targetLang,
        blocks: sample.blocks,
        words: sample.words,
        fullOriginal: sample.fullOriginal,
        fullTranslated: sample.fullTranslated
      }
    };
  }

  function handleShutterClick() {
    triggerShutterFlash();

    if (photoState.sourceMode === 'webcam' && photoState.webcamStream) {
      const video = $('dict-cam-video');
      const dataUrl = captureRotatedDataUrl(
        video,
        video.videoWidth || 1280,
        video.videoHeight || 960,
        photoState.camRotation
      );
      photoState.pages.push({
        id: `pg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        dataUrl,
        title: '实拍照片',
        isSample: false,
        analyzed: false,
        analyzing: false,
        error: '',
        analysis: null
      });
      renderCameraQueue();
      toast(`已拍摄第 ${photoState.pages.length} 张，可继续连拍或点击「开始识别」`, 1800);
      return;
    }

    if (photoState.sourceMode === 'upload') {
      const img = $('dict-cam-preview-img');
      if (img && img.src && photoState.camRotation) {
        const rotated = captureRotatedDataUrl(img, img.naturalWidth || 1200, img.naturalHeight || 900, photoState.camRotation);
        photoState.pages.push({
          id: `pg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          dataUrl: rotated,
          isSample: false,
          analyzed: false,
          analyzing: false,
          error: '',
          analysis: null
        });
        photoState.camRotation = 0;
        img.style.transform = 'rotate(0deg)';
        renderCameraQueue();
        toast(`已添加旋转后的第 ${photoState.pages.length} 张照片`, 1600);
      } else if (photoState.pages.length) {
        openResultView(photoState.pages.length - 1);
      } else {
        toast('请先通过「相册选多张」选择照片', 1800);
      }
      return;
    }

    // 示范样张模式：支持连拍多张不同样张体验多页切换！
    const pageRec = createSamplePageRecord(photoState.activeSampleId);
    photoState.pages.push(pageRec);
    renderCameraQueue();

    // 自动轮换到下一个样张预览，方便用户连续拍 2~3 张不同页面！
    const sampleOrder = ['sample_notebook', 'sample_article_1', 'sample_article_2'];
    const curIdx = sampleOrder.indexOf(photoState.activeSampleId);
    const nextSample = sampleOrder[(curIdx + 1) % sampleOrder.length];
    toast(`已拍摄第 ${photoState.pages.length} 张（${pageRec.title}），可继续拍下一页或点「开始识别」`, 2100);
    setTimeout(() => {
      if (photoState.sourceMode === 'sample') {
        loadSamplePreview(nextSample);
      }
    }, 320);
  }

  async function handleUploadFiles(fileList) {
    const files = Array.from(fileList || []).filter(Boolean);
    if (!files.length) return;

    const added = [];
    for (const f of files) {
      const url = await normalizeImageFile(f);
      if (url) {
        const cleanName = String(f.name || '').replace(/\.[^.]+$/, '').trim();
        added.push({
          id: `pg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          dataUrl: url,
          title: cleanName || '相册照片',
          isSample: false,
          analyzed: false,
          analyzing: false,
          error: '',
          analysis: null
        });
      }
    }

    if (!added.length) {
      toast('请选择有效的 JPG / PNG 图片文件', 2000);
      return;
    }

    stopWebcam();
    photoState.sourceMode = 'upload';
    photoState.camRotation = 0;
    photoState.pages.push(...added);

    const img = $('dict-cam-preview-img');
    if (img) {
      img.style.display = 'block';
      img.style.transform = 'rotate(0deg)';
      img.src = added[added.length - 1].dataUrl;
    }
    syncSourceButtons();
    renderCameraQueue();
    toast(`已添加 ${added.length} 张照片（共 ${photoState.pages.length} 张），可继续添加或点击「开始识别」`, 2200);
  }

  /* ==================== 拍照结果页（取词 & 翻译 & 多页切换） ==================== */

  function closeWordPopover() {
    photoState.selectedWordIdx = -1;
    photoState.activePopoverWord = '';
    const pop = $('photo-word-popover');
    if (pop) pop.classList.remove('open');
    document.querySelectorAll('#photo-overlay-layer .photo-word-box.selected').forEach((el) => {
      el.classList.remove('selected');
    });
  }

  function closeBilingualSheet() {
    photoState.activeBilingualBlock = null;
    const sheet = $('photo-bilingual-sheet');
    if (sheet) sheet.classList.remove('open');
  }

  function syncResultRailUi() {
    const btnWord = $('btn-rail-word');
    const btnTrans = $('btn-rail-translate');
    if (btnWord) btnWord.classList.toggle('active', photoState.targetMode === 'word');
    if (btnTrans) btnTrans.classList.toggle('active', photoState.targetMode === 'translate');
  }

  function renderResultPageStrip() {
    const strip = $('photo-pages-strip');
    const prevBtn = $('btn-photo-prev');
    const nextBtn = $('btn-photo-next');
    const total = photoState.pages.length;

    if (prevBtn) prevBtn.disabled = photoState.activePageIdx <= 0;
    if (nextBtn) nextBtn.disabled = photoState.activePageIdx >= total - 1;
    if (!strip) return;

    strip.innerHTML = photoState.pages
      .map(
        (p, idx) => `
      <div class="photo-page-thumb ${idx === photoState.activePageIdx ? 'active' : ''}" data-res-page="${idx}">
        <img src="${p.dataUrl}" alt="第${idx + 1}页" />
        <span class="photo-page-idx">${idx + 1}</span>
        ${total > 1 ? `<button type="button" class="photo-page-del" data-res-del="${idx}" title="删除此页">✕</button>` : ''}
      </div>`
      )
      .join('');

    strip.querySelectorAll('[data-res-page]').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.resPage);
        if (!Number.isNaN(idx) && idx !== photoState.activePageIdx) {
          switchResultPage(idx);
        }
      });
    });

    strip.querySelectorAll('[data-res-del]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.resDel);
        if (Number.isNaN(idx) || photoState.pages.length <= 1) return;
        photoState.pages.splice(idx, 1);
        const nextIdx = Math.min(photoState.activePageIdx, photoState.pages.length - 1);
        switchResultPage(nextIdx);
        toast('已删除该页照片', 1400);
      });
    });
  }

  async function ensurePageAnalyzed(page) {
    if (!page || page.analyzed) return true;
    if (page.analyzing) return false;

    page.analyzing = true;
    const scanOverlay = $('photo-scan-overlay');
    const scanLabel = $('photo-scan-label');
    const scanSub = $('photo-scan-sub');
    if (scanOverlay) scanOverlay.classList.add('active');
    if (scanLabel) scanLabel.textContent = `正在识别第 ${photoState.activePageIdx + 1} 页文字与翻译...`;
    if (scanSub) {
      scanSub.textContent = photoState.targetMode === 'translate'
        ? '正在逐段识别原文排版并生成双语译文'
        : '正在框选单词边界、加载音标释义与双语译文';
    }

    const res = await global.DictService.analyzePhoto(page.dataUrl, {
      sourceLang: photoState.sourceLang,
      targetLang: photoState.targetLang
    });

    if (res && res.ok) {
      const analysisObj = {
        detectedLang: res.detectedLang || photoState.sourceLang,
        sourceLang: photoState.sourceLang,
        targetLang: photoState.targetLang,
        blocks: Array.isArray(res.blocks) ? res.blocks : [],
        lines: Array.isArray(res.lines) ? res.lines : [],
        words: Array.isArray(res.words) ? res.words : [],
        fullOriginal: res.fullOriginal || '',
        fullTranslated: res.fullTranslated || ''
      };

      if (!page.isSample && global.DictPhotoPixelSnap && analysisObj.words.length > 0) {
        try {
          await global.DictPhotoPixelSnap.refineAnalysisWithImagePixels(page.dataUrl, analysisObj);
        } catch (e) {}
      }

      page.analyzing = false;
      if (scanOverlay) scanOverlay.classList.remove('active');
      page.analyzed = true;
      page.error = '';
      page.analysis = analysisObj;

      if (!page.analysis.blocks.length && !page.analysis.words.length) {
        toast('未在照片中检测到清晰文字，可调整光线重拍', 2400);
      } else if (photoState.targetMode === 'translate' && !page.analysis.blocks.length && page.analysis.words.length) {
        toast('已识别图片中的英文词汇，可切换右侧「取词」查看点词释义', 2400);
      }
      return true;
    }

    page.analyzing = false;
    if (scanOverlay) scanOverlay.classList.remove('active');

    page.error = (res && res.error) || '识别失败';
    if (res && res.offline) {
      toast('本地 AI 视觉识别服务未启动，请双击「双击启动平板首页.bat」启用实拍识别，或使用示范样张体验', 3400);
    } else {
      toast(page.error, 2400);
    }
    return false;
  }

  function renderOverlayForActivePage() {
    const layer = $('photo-overlay-layer');
    const frameBox = $('photo-frame-box');
    const page = photoState.pages[photoState.activePageIdx];
    if (!layer || !frameBox) return;

    closeWordPopover();
    closeBilingualSheet();
    layer.innerHTML = '';

    if (!page || !page.analyzed || !page.analysis) return;

    const frameW = frameBox.clientWidth || 1200;
    const frameH = frameBox.clientHeight || 810;

    if (photoState.targetMode === 'word') {
      const words = page.analysis.words || [];
      words.forEach((w, idx) => {
        if (!w || !w.box) return;
        const boxEl = document.createElement('div');
        boxEl.className = 'photo-word-box';
        boxEl.dataset.wordIdx = String(idx);
        boxEl.style.left = `${(w.box.x * 100).toFixed(3)}%`;
        boxEl.style.top = `${(w.box.y * 100).toFixed(3)}%`;
        boxEl.style.width = `${(w.box.w * 100).toFixed(3)}%`;
        boxEl.style.height = `${(w.box.h * 100).toFixed(3)}%`;
        boxEl.title = w.cleanWord || w.text;
        boxEl.addEventListener('click', (e) => {
          e.stopPropagation();
          openWordPopover(idx, w, boxEl);
        });
        layer.appendChild(boxEl);
      });
      return;
    }

    // 翻译覆盖模式（参考图6）
    const blocks = page.analysis.blocks || [];
    blocks.forEach((blk) => {
      if (!blk || !blk.box || !blk.translated) return;
      const el = document.createElement('div');
      el.className = 'photo-trans-block' + (blk.isTitle ? ' is-title' : '');
      el.style.left = `${(blk.box.x * 100).toFixed(3)}%`;
      el.style.top = `${(blk.box.y * 100).toFixed(3)}%`;
      el.style.width = `${(blk.box.w * 100).toFixed(3)}%`;
      el.style.minHeight = `${(blk.box.h * 100).toFixed(3)}%`;

      // 自适应字号：确保译文在原位区域内自然清晰排布
      const pxW = Math.max(80, blk.box.w * frameW - 18);
      const pxH = Math.max(26, blk.box.h * frameH - 10);
      const len = Math.max(1, blk.translated.length);
      let fontSize;
      if (blk.isTitle) {
        fontSize = Math.max(20, Math.min(44, Math.floor(pxH * 0.72)));
      } else {
        const areaPerChar = (pxW * pxH) / (len * 1.48);
        fontSize = Math.max(14, Math.min(28, Math.floor(Math.sqrt(areaPerChar))));
      }
      el.style.fontSize = `${fontSize}px`;
      el.textContent = blk.translated;

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        openBilingualSheet(blk);
      });
      layer.appendChild(el);
    });
  }

  async function openWordPopover(idx, wordItem, boxEl) {
    closeBilingualSheet();
    document.querySelectorAll('#photo-overlay-layer .photo-word-box.selected').forEach((el) => {
      el.classList.remove('selected');
    });
    if (boxEl) boxEl.classList.add('selected');

    const pop = $('photo-word-popover');
    const arrow = $('popover-arrow');
    const frameBox = $('photo-frame-box');
    if (!pop || !frameBox) return;

    const cleanWord = wordItem.cleanWord || wordItem.text;
    photoState.selectedWordIdx = idx;
    photoState.activePopoverWord = cleanWord;

    $('popover-word-title').textContent = cleanWord;
    $('popover-phonetics').innerHTML = '<span style="color:#94a3b8;font-size:18px;">加载音标中...</span>';
    $('popover-defs').textContent = '正在获取释义...';

    // 计算精确定位（优先浮于词框上方，靠顶则自动翻到词框下方）
    const fw = frameBox.clientWidth || 1200;
    const fh = frameBox.clientHeight || 810;
    const popW = 500;
    const estPopH = 268;
    const wordCenterX = (wordItem.box.x + wordItem.box.w / 2) * fw;
    const wordTopY = wordItem.box.y * fh;
    const wordBottomY = (wordItem.box.y + wordItem.box.h) * fh;

    const placeAbove = wordTopY >= estPopH + 18;
    let leftPx = wordCenterX - popW / 2;
    leftPx = Math.max(12, Math.min(fw - popW - 12, leftPx));

    pop.classList.remove('pos-above', 'pos-below');
    pop.classList.add(placeAbove ? 'pos-above' : 'pos-below');
    pop.style.left = `${Math.round(leftPx)}px`;

    if (placeAbove) {
      pop.style.top = 'auto';
      pop.style.bottom = `${Math.round(fh - wordTopY + 14)}px`;
    } else {
      pop.style.bottom = 'auto';
      pop.style.top = `${Math.round(wordBottomY + 14)}px`;
    }

    if (arrow) {
      const arrowLeft = Math.max(28, Math.min(popW - 28, wordCenterX - leftPx));
      arrow.style.left = `${Math.round(arrowLeft)}px`;
      arrow.style.marginLeft = '-8px';
    }

    pop.classList.add('open');

    const brief = await global.DictService.lookupBrief(cleanWord, wordItem);
    if (photoState.activePopoverWord !== cleanWord) return;

    const uk = (brief && brief.ukPhonetic) || wordItem.uk || '';
    const us = (brief && brief.usPhonetic) || wordItem.us || '';
    const speakerSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>`;

    const ipaHtml = [];
    if (uk || !us) {
      ipaHtml.push(`
        <button type="button" class="popover-ipa-btn" data-pop-speak="uk">
          <span class="popover-ipa-speaker">${speakerSvg}</span>
          <span>英 ${escapeHtml(uk || '发音')}</span>
        </button>`);
    }
    if (us || !uk) {
      ipaHtml.push(`
        <button type="button" class="popover-ipa-btn" data-pop-speak="us">
          <span class="popover-ipa-speaker">${speakerSvg}</span>
          <span>美 ${escapeHtml(us || '发音')}</span>
        </button>`);
    }
    $('popover-phonetics').innerHTML = ipaHtml.join('');

    $('popover-phonetics').querySelectorAll('[data-pop-speak]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        global.DictService.speak(cleanWord, btn.dataset.popSpeak === 'us' ? 'us' : 'uk');
      });
    });

    const defs = brief && Array.isArray(brief.definitions) && brief.definitions.length
      ? brief.definitions.map((d) => `<div>${escapeHtml(d.pos ? d.pos + ' ' : '')}${escapeHtml(d.meaning || '')}</div>`).join('')
      : escapeHtml((brief && brief.brief) || '点击下方查看详细释义');
    $('popover-defs').innerHTML = defs;
  }

  function openBilingualSheet(blk) {
    closeWordPopover();
    photoState.activeBilingualBlock = blk;
    $('bilingual-orig-text').textContent = blk.original || '';
    $('bilingual-trans-text').textContent = blk.translated || '';
    $('photo-bilingual-sheet').classList.add('open');
  }

  function fitPhotoFrameToStage() {
    const stage = document.querySelector('.photo-stage-area');
    const frameBox = $('photo-frame-box');
    const img = $('photo-result-img');
    if (!stage || !frameBox || !img) return;
    const natW = img.naturalWidth || 0;
    const natH = img.naturalHeight || 0;
    if (!natW || !natH) return;
    const stageW = stage.clientWidth || 1728;
    const stageH = stage.clientHeight || 1056;
    const scale = Math.min(stageW / natW, stageH / natH);
    frameBox.style.width = `${Math.max(1, Math.round(natW * scale))}px`;
    frameBox.style.height = `${Math.max(1, Math.round(natH * scale))}px`;
  }

  async function switchResultPage(idx) {
    if (!photoState.pages.length) return;
    photoState.activePageIdx = Math.max(0, Math.min(photoState.pages.length - 1, idx));
    closeWordPopover();
    closeBilingualSheet();
    renderResultPageStrip();
    syncResultRailUi();

    const page = photoState.pages[photoState.activePageIdx];
    const img = $('photo-result-img');
    const frameBox = $('photo-frame-box');
    const scanOverlay = $('photo-scan-overlay');
    if (scanOverlay) scanOverlay.classList.remove('active');

    await new Promise((resolve) => {
      if (!img) return resolve();
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      img.onload = finish;
      img.onerror = finish;
      if (img.src === page.dataUrl && img.complete && img.naturalWidth > 0) {
        finish();
        return;
      }
      if (frameBox) {
        frameBox.style.width = '';
        frameBox.style.height = '';
      }
      img.src = page.dataUrl;
    });

    fitPhotoFrameToStage();

    const ok = await ensurePageAnalyzed(page);
    if (ok && photoState.pages[photoState.activePageIdx] === page) {
      fitPhotoFrameToStage();
      renderOverlayForActivePage();
      if (photoState.resultReturnView !== 'photo-history') {
        saveCurrentPhotoSessionToHistory();
      }
    }
  }

  async function saveCurrentPhotoSessionToHistory() {
    if (!global.DictPhotoHistoryStore || !photoState.pages.length) return;
    if (!photoState.sessionId) {
      photoState.sessionId = `dict_photo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    }

    const pages = photoState.pages;
    const pageCount = pages.length;
    const first = pages[0];
    const baseTitle = (first.sampleId && first.sampleId !== 'sample_notebook' && first.subtitle)
      ? first.subtitle
      : (first.title || (photoState.targetMode === 'translate' ? '拍照全文翻译' : '拍照取词查词'));
    const title = pageCount > 1 ? `${baseTitle} 等 ${pageCount} 页` : baseTitle;

    let totalWords = 0;
    let totalBlocks = 0;
    pages.forEach((p) => {
      if (p && p.analysis) {
        totalWords += Array.isArray(p.analysis.words) ? p.analysis.words.length : 0;
        totalBlocks += Array.isArray(p.analysis.blocks) ? p.analysis.blocks.length : 0;
      }
    });

    const detailMeta = photoState.targetMode === 'translate'
      ? (totalBlocks ? `共 ${pageCount} 页 · ${totalBlocks} 段全文译文` : `共 ${pageCount} 页 · 拍照翻译`)
      : (totalWords ? `共 ${pageCount} 页 · 识别 ${totalWords} 个词汇` : `共 ${pageCount} 页 · 拍照取词`);

    const allSamples = pages.every((p) => p && p.isSample && p.sampleId);
    const payload = {
      id: photoState.sessionId,
      targetMode: photoState.targetMode === 'translate' ? 'translate' : 'word',
      title,
      detailMeta,
      pageCount
    };

    if (allSamples) {
      payload.sampleIds = pages.map((p) => p.sampleId);
    } else {
      payload.thumbDataUrl = await global.DictPhotoHistoryStore.makeThumbDataUrl(first.dataUrl, 240);
      payload.pages = pages.map((p) => ({
        id: p.id,
        dataUrl: p.dataUrl,
        isSample: Boolean(p.isSample),
        sampleId: p.sampleId || '',
        title: p.title || '',
        analyzed: Boolean(p.analyzed),
        analysis: p.analysis || null
      }));
    }

    global.DictPhotoHistoryStore.saveHistoryItem(payload);
  }

  function resolveHistoryThumb(item) {
    if (!item) return '';
    if (item.thumbDataUrl) return item.thumbDataUrl;
    const sid = Array.isArray(item.sampleIds) && item.sampleIds[0];
    if (sid && global.DictPhotoSamples) {
      return global.DictPhotoSamples.getSample(sid).dataUrl;
    }
    if (Array.isArray(item.pages) && item.pages[0] && item.pages[0].dataUrl) {
      return item.pages[0].dataUrl;
    }
    return global.DictPhotoSamples ? global.DictPhotoSamples.getSample('sample_notebook').dataUrl : '';
  }

  function openHistoryRecord(item) {
    if (!item) return;
    let restoredPages = [];
    if (Array.isArray(item.sampleIds) && item.sampleIds.length) {
      restoredPages = item.sampleIds.map((sid) => createSamplePageRecord(sid));
    } else if (Array.isArray(item.pages) && item.pages.length) {
      restoredPages = item.pages.map((p) => (
        p && p.isSample && p.sampleId
          ? createSamplePageRecord(p.sampleId)
          : {
              id: (p && p.id) || `pg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              dataUrl: (p && p.dataUrl) || '',
              title: (p && p.title) || item.title || '历史照片',
              isSample: false,
              analyzed: Boolean(p && p.analyzed && p.analysis),
              analyzing: false,
              error: '',
              analysis: (p && p.analysis) || null
            }
      )).filter((p) => p.dataUrl);
    } else if (item.thumbDataUrl) {
      restoredPages = [{
        id: `pg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        dataUrl: item.thumbDataUrl,
        title: item.title || '历史照片',
        isSample: false,
        analyzed: false,
        analyzing: false,
        error: '',
        analysis: null
      }];
    }

    if (!restoredPages.length) {
      toast('该历史记录的原图数据已清理', 1800);
      return;
    }

    photoState.pages = restoredPages;
    photoState.activePageIdx = 0;
    photoState.targetMode = item.targetMode === 'translate' ? 'translate' : 'word';
    photoState.sessionId = item.id || '';
    openResultView(0, { saveHistory: false, returnView: 'photo-history' });
  }

  function renderPhotoHistoryGroups() {
    if (!global.DictPhotoHistoryStore) return;
    const allItems = global.DictPhotoHistoryStore.loadHistory();
    const filterTabs = [
      { key: 'all', label: '全部' },
      { key: 'today', label: '今天' },
      { key: 'yesterday', label: '昨天' },
      { key: 'week', label: '近7天' },
      { key: 'earlier', label: '更早' }
    ];

    const counts = { all: allItems.length, today: 0, yesterday: 0, week: 0, earlier: 0 };
    allItems.forEach((it) => {
      const k = it.dateKey || 'today';
      if (counts[k] !== undefined) counts[k] += 1;
    });

    const filterBar = $('photo-history-date-filters');
    if (filterBar) {
      filterBar.innerHTML = filterTabs.map((tab) => `
        <button type="button" class="photo-history-filter-chip ${photoState.historyDateFilter === tab.key ? 'active' : ''}" data-photo-date-filter="${tab.key}">
          <span>${tab.label}</span>
          <span class="photo-history-filter-count">${counts[tab.key] || 0}</span>
        </button>
      `).join('');
      filterBar.querySelectorAll('.photo-history-filter-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          photoState.historyDateFilter = btn.dataset.photoDateFilter || 'all';
          renderPhotoHistoryGroups();
        });
      });
    }

    const filtered = photoState.historyDateFilter === 'all'
      ? allItems
      : allItems.filter((it) => (it.dateKey || 'today') === photoState.historyDateFilter);

    const container = $('dict-photo-history-groups');
    if (!container) return;

    if (!filtered.length) {
      container.innerHTML = '<div class="photo-history-empty-card">该日期分类下暂无拍照查词或翻译记录</div>';
      return;
    }

    const groupOrder = ['今天', '昨天', '近7天', '更早'];
    const groupMap = new Map();
    groupOrder.forEach((g) => groupMap.set(g, []));
    filtered.forEach((it, idx) => {
      const g = it.dateGroup || '今天';
      if (!groupMap.has(g)) groupMap.set(g, []);
      groupMap.get(g).push({ item: it, idx });
    });

    let html = '';
    groupMap.forEach((entries, groupTitle) => {
      if (!entries.length) return;
      const firstDate = entries[0].item.date || '';
      const subDate = (groupTitle === '今天' || groupTitle === '昨天') && firstDate
        ? `<span class="photo-history-date-sub">${escapeHtml(firstDate)}</span>`
        : '';
      html += `
        <div class="photo-history-date-section">
          <div class="photo-history-date-header">
            <span class="photo-history-date-title">${escapeHtml(groupTitle)}</span>
            ${subDate}
          </div>
          <div class="photo-history-grid">
            ${entries.map(({ item: it, idx }) => {
              const thumb = resolveHistoryThumb(it);
              const isTrans = it.targetMode === 'translate';
              return `
                <div class="photo-history-card" data-photo-hidx="${idx}">
                  <img class="photo-history-card-thumb" src="${thumb}" alt="${escapeHtml(it.title || '拍照记录')}" />
                  <div class="photo-history-card-info">
                    <span class="photo-history-mode-tag ${isTrans ? 'translate' : ''}">${isTrans ? '拍照翻译' : '拍照查词'}</span>
                    <div class="photo-history-card-title">${escapeHtml(it.title || '拍照记录')}</div>
                    <div class="photo-history-card-meta">${escapeHtml(it.detailMeta || `共 ${it.pageCount || 1} 页`)}</div>
                    <div class="photo-history-card-date-row">
                      <span class="photo-history-card-date-pill">${escapeHtml(it.date || '')}</span>
                      <span>${escapeHtml(it.time || '')}</span>
                    </div>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>`;
    });

    container.innerHTML = html;
    container.querySelectorAll('.photo-history-card').forEach((card) => {
      card.addEventListener('click', () => {
        const item = filtered[Number(card.dataset.photoHidx)];
        openHistoryRecord(item);
      });
    });
  }

  function openPhotoHistoryView(opts = {}) {
    stopWebcam();
    if (!opts.keepSnapshot) {
      photoState.cameraDraftSnapshot = {
        pages: photoState.pages.slice(),
        activePageIdx: photoState.activePageIdx,
        sessionId: photoState.sessionId,
        targetMode: photoState.targetMode
      };
    }
    photoState.historyDateFilter = 'all';
    renderPhotoHistoryGroups();
    global.DictApp.showView('photo-history');
  }

  function restoreCameraFromHistory() {
    if (photoState.cameraDraftSnapshot) {
      const snap = photoState.cameraDraftSnapshot;
      photoState.pages = snap.pages || [];
      photoState.activePageIdx = snap.activePageIdx || 0;
      photoState.sessionId = snap.sessionId || '';
      photoState.targetMode = snap.targetMode || 'word';
      photoState.resultReturnView = 'home';
      photoState.cameraDraftSnapshot = null;
      syncCameraModeButtons();
      renderCameraQueue();
    }
    global.DictApp.showView('camera');
  }

  function openResultView(startIdx, opts = {}) {
    if (!photoState.pages.length) {
      toast('请先拍照或选择照片', 1600);
      return;
    }
    stopWebcam();
    photoState.appendMode = false;
    photoState.resultReturnView = opts.returnView || 'home';
    if (opts.saveHistory !== false) {
      saveCurrentPhotoSessionToHistory();
    }
    syncResultRailUi();
    global.DictApp.showView('photo-result');
    switchResultPage(typeof startIdx === 'number' ? startIdx : 0);
  }

  function openCamera(opts = {}) {
    const appendMode = Boolean(opts.appendMode);
    photoState.appendMode = appendMode;
    if (opts.targetMode === 'word' || opts.targetMode === 'translate') {
      photoState.targetMode = opts.targetMode;
    }
    if (!appendMode) {
      photoState.pages = [];
      photoState.activePageIdx = 0;
      photoState.sessionId = `dict_photo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      photoState.resultReturnView = 'home';
      photoState.activeSampleId = photoState.targetMode === 'translate' ? 'sample_article_1' : 'sample_notebook';
    }
    syncCameraModeButtons();
    loadSamplePreview(photoState.activeSampleId);
    renderCameraQueue();
    global.DictApp.showView('camera');
  }

  function init() {
    // 相机顶部控制
    $('btn-cam-back').addEventListener('click', () => {
      stopWebcam();
      if (photoState.appendMode && photoState.pages.length > 0) {
        openResultView(photoState.activePageIdx);
      } else {
        global.DictApp.showView('home');
      }
    });

    const btnCamHistory = $('btn-cam-photo-history');
    if (btnCamHistory) {
      btnCamHistory.addEventListener('click', openPhotoHistoryView);
    }

    const btnHistBack = $('btn-photo-history-back');
    if (btnHistBack) {
      btnHistBack.addEventListener('click', restoreCameraFromHistory);
    }

    document.querySelectorAll('[data-cam-target-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        photoState.targetMode = btn.dataset.camTargetMode === 'translate' ? 'translate' : 'word';
        syncCameraModeButtons();
        if (photoState.sourceMode === 'sample' && !photoState.pages.length) {
          loadSamplePreview(photoState.targetMode === 'translate' ? 'sample_article_1' : 'sample_notebook');
        }
      });
    });

    document.querySelectorAll('#cam-sample-switcher [data-sample-id]').forEach((btn) => {
      btn.addEventListener('click', () => loadSamplePreview(btn.dataset.sampleId));
    });

    $('btn-cam-src-sample').addEventListener('click', () => loadSamplePreview(photoState.activeSampleId));
    $('btn-cam-src-webcam').addEventListener('click', toggleWebcam);
    $('btn-cam-src-upload').addEventListener('click', () => {
      const inp = $('dict-photo-upload-input');
      inp.value = '';
      inp.click();
    });
    $('dict-photo-upload-input').addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length) handleUploadFiles(e.target.files);
    });

    $('btn-cam-shutter').addEventListener('click', handleShutterClick);
    $('btn-cam-start-recognize').addEventListener('click', () => {
      if (!photoState.pages.length) handleShutterClick();
      if (photoState.pages.length) openResultView(photoState.appendMode ? photoState.pages.length - 1 : 0);
    });

    // 已拍缩略图栈 & 多页预览弹窗
    const previewBtn = $('btn-dict-preview-captured');
    if (previewBtn) previewBtn.addEventListener('click', openCapturedPagesModal);
    const modal = $('dict-captured-modal');
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeCapturedPagesModal();
      });
    }
    const modalClose = $('btn-dict-captured-close');
    if (modalClose) modalClose.addEventListener('click', closeCapturedPagesModal);
    const modalContinue = $('btn-dict-captured-continue');
    if (modalContinue) modalContinue.addEventListener('click', closeCapturedPagesModal);
    const modalGo = $('btn-dict-captured-go');
    if (modalGo) {
      modalGo.addEventListener('click', () => {
        closeCapturedPagesModal();
        if (photoState.pages.length) openResultView(photoState.appendMode ? photoState.pages.length - 1 : 0);
      });
    }

    // 结果页控制
    $('btn-photo-res-back').addEventListener('click', () => {
      global.DictService.stopSpeak();
      closeWordPopover();
      closeBilingualSheet();
      if (photoState.resultReturnView === 'photo-history') {
        openPhotoHistoryView({ keepSnapshot: true });
      } else {
        global.DictApp.showView('home');
      }
    });

    $('btn-rail-word').addEventListener('click', () => {
      photoState.targetMode = 'word';
      syncResultRailUi();
      renderOverlayForActivePage();
      if (photoState.resultReturnView !== 'photo-history') {
        saveCurrentPhotoSessionToHistory();
      }
    });

    $('btn-rail-translate').addEventListener('click', () => {
      photoState.targetMode = 'translate';
      syncResultRailUi();
      renderOverlayForActivePage();
      if (photoState.resultReturnView !== 'photo-history') {
        saveCurrentPhotoSessionToHistory();
      }
    });

    // 多页切换与「+ 拍多页」
    $('btn-photo-prev').addEventListener('click', () => {
      if (photoState.activePageIdx > 0) switchResultPage(photoState.activePageIdx - 1);
    });
    $('btn-photo-next').addEventListener('click', () => {
      if (photoState.activePageIdx < photoState.pages.length - 1) switchResultPage(photoState.activePageIdx + 1);
    });
    $('btn-photo-add-more').addEventListener('click', () => {
      openCamera({ targetMode: photoState.targetMode, appendMode: true });
      toast('可继续拍照或从相册追加更多页面', 2000);
    });

    // 取词浮窗与双语浮卡交互
    $('btn-popover-close').addEventListener('click', closeWordPopover);
    $('btn-popover-detail').addEventListener('click', () => {
      if (!photoState.activePopoverWord) return;
      global.DictApp.openWordFromPhoto(photoState.activePopoverWord);
    });

    $('photo-stage-area').addEventListener('click', () => {
      closeWordPopover();
      closeBilingualSheet();
    });
    $('photo-word-popover').addEventListener('click', (e) => e.stopPropagation());

    $('btn-bi-close').addEventListener('click', closeBilingualSheet);
    $('btn-bi-speak-en').addEventListener('click', () => {
      if (photoState.activeBilingualBlock && photoState.activeBilingualBlock.original) {
        global.DictService.speak(photoState.activeBilingualBlock.original, 'us');
      }
    });
    $('btn-bi-speak-zh').addEventListener('click', () => {
      if (photoState.activeBilingualBlock && photoState.activeBilingualBlock.translated) {
        global.DictService.speak(photoState.activeBilingualBlock.translated, 'zh');
      }
    });
    $('btn-bi-copy').addEventListener('click', () => {
      const txt = photoState.activeBilingualBlock && photoState.activeBilingualBlock.translated;
      if (txt && navigator.clipboard) {
        navigator.clipboard.writeText(txt).then(() => toast('已复制该段译文', 1400));
      }
    });
  }

  global.DictPhotoUi = {
    init,
    openCamera,
    openResultView,
    stopWebcam,
    getState: () => photoState
  };
})(window);
