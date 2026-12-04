(function () {
  'use strict';

  const IS_FILE_PROTOCOL = window.location.protocol === 'file:';
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;

  const state = {
    currentView: 'camera',
    resultReturnView: 'camera',
    currentSampleId: 'sample_arithmetic',
    modalSampleId: 'sample_arithmetic',
    sample: null,
    currentQuestionId: null,
    camRotation: 0,
    webcamStream: null,
    webcamActive: false,
    webcamRafId: null,
    webcamDetectTimer: null,
    detectedQuestionBoxes: [],
    detectHitStreak: 0,
    detectMissStreak: 0,
    detectCanvas: null,
    uploadedAiPromise: null,
    uploadedAiSampleId: null,
    kpExpanded: false,
    isMuted: false,
    companionActive: false,
    companionListening: false,
    companionListenMode: 'circle',
    companionRetryTimer: null,
    companionManualSubmitting: false,
    companionSpeechBuffer: '',
    pendingCircleRegion: null,
    lastCircleRegion: null,
    handRaiseBoardOpen: false,
    hrSessionToken: 0,
    hrCurrentPrompt: '',
    voiceDockOpen: false,
    voiceDockText: '',
    circleMode: false,
    chatMap: {},
    v1State: 'explaining',
    v1ExtraAppended: false,
    v1IntroTimer: null,
    v1StepTimers: [],
    v1IdleTimer: null,
    v1RetryTimer: null,
    v1IdleDeadline: 0,
    v1InitPromise: null,
    v1SessionToken: 0,
    v1LecturePlayId: 0,
    v1QuestionCrop: '',
    v1LastLectureText: '',
    v1SpeechBuffer: '',
    videoTimer: null,
    videoPlaying: false,
    videoProgress: 18,
    activeRec: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ==================== 响应式平板缩放 ==================== */
  function updateScale() {
    const tablet = $('tablet-device');
    if (!tablet) return;
    const scale = Math.min((window.innerWidth - 48) / 2064, (window.innerHeight - 48) / 1264);
    tablet.style.transform = `scale(${scale > 0 ? scale : 1})`;
  }

  /* ==================== 居中暗色提示条 ==================== */
  let toastTimer = null;
  function showToast(text, duration = 2200) {
    const el = $('dark-center-toast');
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), duration);
  }

  function hideToast() {
    clearTimeout(toastTimer);
    const el = $('dark-center-toast');
    if (el) el.classList.remove('show');
  }

  /* ==================== 全局微软晓晓 Neural 语音包与课堂提示音 ==================== */
  function stopSpeak() {
    if (window.TeacherVoice) {
      window.TeacherVoice.stop();
      return;
    }
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch (e) {}
  }

  function playWarmClassroomChime() {
    if (state.isMuted) return;
    if (window.TeacherVoice) {
      window.TeacherVoice.playChime();
    }
  }

  function speakText(text, options) {
    const opts = options || {};
    if (state.isMuted || !text) {
      if (typeof opts.onEnd === 'function') setTimeout(opts.onEnd, opts.mutedDelay || 1400);
      return;
    }
    if (window.TeacherVoice) {
      window.TeacherVoice.speak(text, opts);
      return;
    }
    if (typeof opts.onEnd === 'function') setTimeout(opts.onEnd, opts.mutedDelay || 1400);
  }

  /* ==================== 视图切换 ==================== */
  function showView(viewKey) {
    state.currentView = viewKey;
    const views = ['camera', 'loading', 'history', 'result', '1v1-intro', '1v1-class'];
    views.forEach(k => {
      const node = $('view-' + k);
      if (node) node.classList.toggle('active', k === viewKey);
    });
    if (viewKey !== 'result') {
      closeFeedbackDropdown();
    }
    if (viewKey !== '1v1-intro' && state.v1IntroTimer) {
      clearTimeout(state.v1IntroTimer);
      state.v1IntroTimer = null;
    }
    if (viewKey !== '1v1-class') {
      clearV1ListenTimers();
    }
  }

  /* ==================== 1. 拍题视图逻辑（题目检测框与防画中画实时取景） ==================== */
  function renderDetectedQuestionBoxes(boxes) {
    const svg = $('doc-quad-svg');
    if (!svg) return;
    const list = Array.isArray(boxes) ? boxes.slice(0, 12) : [];
    if (!list.length) {
      svg.innerHTML = '';
      return;
    }
    svg.innerHTML = list.map((b, idx) => {
      const bx = Math.max(8, Math.min(1920, Math.round(b.x * 2000)));
      const by = Math.max(8, Math.min(1140, Math.round(b.y * 1200)));
      const bw = Math.max(70, Math.min(2000 - bx - 8, Math.round(b.w * 2000)));
      const bh = Math.max(40, Math.min(1200 - by - 8, Math.round(b.h * 1200)));
      const c = Math.min(22, Math.round(Math.min(bw, bh) * 0.28));
      const tagText = b.label || `题目 ${idx + 1}`;
      const tagW = Math.max(70, tagText.length * 16 + 22);
      const tagY = by >= 28 ? by - 14 : by + 6;
      const tagX = bx;
      return `
        <g>
          <rect class="q-detect-rect" x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="10" />
          <path class="q-detect-corner" d="M ${bx} ${by + c} L ${bx} ${by} L ${bx + c} ${by} M ${bx + bw - c} ${by} L ${bx + bw} ${by} L ${bx + bw} ${by + c} M ${bx} ${by + bh - c} L ${bx} ${by + bh} L ${bx + c} ${by + bh} M ${bx + bw - c} ${by + bh} L ${bx + bw} ${by + bh} L ${bx + bw} ${by + bh - c}" />
          <rect class="q-detect-tag-bg" x="${tagX}" y="${tagY}" width="${tagW}" height="24" rx="7" />
          <text class="q-detect-tag-text" x="${tagX + 11}" y="${tagY + 17}">${escapeHtml(tagText)}</text>
        </g>`;
    }).join('');
  }

  function detectQuestionBoxesFromCanvas(sourceCanvas) {
    if (!sourceCanvas || !sourceCanvas.width || !sourceCanvas.height) return [];
    const gw = 320;
    const gh = 192;
    if (!state.detectCanvas) {
      const dc = document.createElement('canvas');
      dc.width = gw;
      dc.height = gh;
      state.detectCanvas = dc;
    }
    const dctx = state.detectCanvas.getContext('2d', { willReadFrequently: true });
    if (!dctx) return [];
    dctx.drawImage(sourceCanvas, 0, 0, gw, gh);
    const data = dctx.getImageData(0, 0, gw, gh).data;

    const n = gw * gh;
    const isPaper = new Uint8Array(n);
    const isInk = new Uint8Array(n);
    const isSkin = new Uint8Array(n);
    const satArr = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const idx = i * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      satArr[i] = sat;
      const skin = (r - b > 20 && r > g && l > 65 && l < 225);
      if (skin) isSkin[i] = 1;
      if (l >= 162 && sat <= 36 && !skin) isPaper[i] = 1;
      else if (l <= 150 && sat <= 46 && !skin) isInk[i] = 1;
    }

    const cw = 16;
    const ch = 16;
    const cols = gw / cw; // 20
    const rows = gh / ch; // 12
    const validPaperTile = Array.from({ length: rows }, () => new Array(cols).fill(false));
    for (let ry = 0; ry < rows; ry++) {
      for (let cx = 0; cx < cols; cx++) {
        let paperC = 0;
        let inkC = 0;
        let skinC = 0;
        let satS = 0;
        for (let dy = 0; dy < ch; dy++) {
          for (let dx = 0; dx < cw; dx++) {
            const p = (ry * ch + dy) * gw + (cx * cw + dx);
            paperC += isPaper[p];
            inkC += isInk[p];
            skinC += isSkin[p];
            satS += satArr[p];
          }
        }
        const tot = cw * ch;
        if (paperC / tot >= 0.45 && inkC / tot <= 0.36 && skinC / tot < 0.15 && satS / tot < 30) {
          validPaperTile[ry][cx] = true;
        }
      }
    }

    const docInk = new Uint8Array(n);
    const rowInkCount = new Int32Array(gh);
    for (let y = 0; y < gh; y++) {
      const ry = Math.min(rows - 1, Math.floor(y / ch));
      let cnt = 0;
      for (let x = 0; x < gw; x++) {
        const p = y * gw + x;
        if (!isInk[p]) continue;
        const cx = Math.min(cols - 1, Math.floor(x / cw));
        if (!validPaperTile[ry][cx]) continue;
        let nearPaper = 0;
        for (let k = -4; k <= 4; k += 2) {
          const nx = Math.max(0, Math.min(gw - 1, x + k));
          if (isPaper[y * gw + nx]) nearPaper++;
        }
        if (nearPaper >= 1) {
          docInk[p] = 1;
          cnt++;
        }
      }
      rowInkCount[y] = cnt;
    }

    const bands = [];
    let inBand = false;
    let bStart = 0;
    let gap = 0;
    for (let y = 0; y < gh; y++) {
      if (rowInkCount[y] >= 2) {
        if (!inBand) {
          inBand = true;
          bStart = y;
        }
        gap = 0;
      } else if (inBand) {
        gap++;
        if (gap > 2) {
          bands.push({ y1: bStart, y2: y - gap });
          inBand = false;
          gap = 0;
        }
      }
    }
    if (inBand) bands.push({ y1: bStart, y2: gh - 1 - gap });

    const results = [];
    const maxHGap = Math.round(gw * 0.16);
    for (const b of bands) {
      const bh = b.y2 - b.y1 + 1;
      if (bh < 2 || bh > gh * 0.72) continue;

      const colActive = new Uint8Array(gw);
      for (let x = 0; x < gw; x++) {
        for (let y = b.y1; y <= b.y2; y++) {
          if (docInk[y * gw + x]) {
            colActive[x] = 1;
            break;
          }
        }
      }

      let segStart = -1;
      let hGap = 0;
      const xSegments = [];
      for (let x = 0; x < gw; x++) {
        if (colActive[x]) {
          if (segStart < 0) segStart = x;
          hGap = 0;
        } else if (segStart >= 0) {
          hGap++;
          if (hGap > maxHGap) {
            xSegments.push({ x1: segStart, x2: x - hGap });
            segStart = -1;
            hGap = 0;
          }
        }
      }
      if (segStart >= 0) xSegments.push({ x1: segStart, x2: gw - 1 - hGap });

      for (const seg of xSegments) {
        const sw = seg.x2 - seg.x1 + 1;
        if (sw < 12 || sw > gw * 0.90) continue;
        let boxInk = 0;
        let boxPaper = 0;
        let boxSkin = 0;
        let boxTrans = 0;
        const boxArea = sw * bh;
        for (let y = b.y1; y <= b.y2; y++) {
          for (let x = seg.x1; x <= seg.x2; x++) {
            const p = y * gw + x;
            boxInk += docInk[p];
            boxPaper += isPaper[p];
            boxSkin += isSkin[p];
            if (x > seg.x1 && ((isPaper[p - 1] && docInk[p]) || (docInk[p - 1] && isPaper[p]))) boxTrans++;
          }
        }
        const inkR = boxInk / boxArea;
        const paperR = boxPaper / boxArea;
        const skinR = boxSkin / boxArea;
        if (paperR >= 0.48 && skinR < 0.12 && inkR >= 0.02 && inkR <= 0.42 && boxTrans >= 6) {
          const padX = Math.max(5, Math.round(gw * 0.018));
          const padY = Math.max(3, Math.round(gh * 0.015));
          const rx = Math.max(0.01, (seg.x1 - padX) / gw);
          const ry = Math.max(0.01, (b.y1 - padY) / gh);
          const rx2 = Math.min(0.99, (seg.x2 + 1 + padX) / gw);
          const ry2 = Math.min(0.99, (b.y2 + 1 + padY) / gh);
          results.push({ x: rx, y: ry, w: rx2 - rx, h: ry2 - ry });
        }
      }
    }

    return results.slice(0, 12).map((b, i) => ({
      ...b,
      label: `题目 ${i + 1}`
    }));
  }

  let cachedOcrTemplates = null;
  function getOcrGlyphTemplates() {
    if (cachedOcrTemplates) return cachedOcrTemplates;
    const chars = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '×', '÷', '='];
    const fonts = [
      '500 48px "Segoe UI", sans-serif',
      '500 48px "Microsoft YaHei", sans-serif',
      '400 48px "Arial", sans-serif',
      '500 48px "Calibri", sans-serif',
      'italic 600 48px "KaiTi", "Segoe Print", cursive'
    ];
    const sz = 24;
    const templates = [];
    const c = document.createElement('canvas');
    c.width = 80;
    c.height = 80;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return [];

    for (const ch of chars) {
      for (const f of fonts) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 80, 80);
        ctx.fillStyle = '#000000';
        ctx.font = f;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.fillText(ch, 40, 40);
        const d = ctx.getImageData(0, 0, 80, 80).data;
        let x1 = 80, y1 = 80, x2 = -1, y2 = -1;
        for (let y = 0; y < 80; y++) {
          for (let x = 0; x < 80; x++) {
            if (d[(y * 80 + x) * 4] < 170) {
              if (x < x1) x1 = x;
              if (x > x2) x2 = x;
              if (y < y1) y1 = y;
              if (y > y2) y2 = y;
            }
          }
        }
        if (x2 < x1) continue;
        const bw = x2 - x1 + 1;
        const bh = y2 - y1 + 1;
        const norm = document.createElement('canvas');
        norm.width = sz;
        norm.height = sz;
        const nctx = norm.getContext('2d', { willReadFrequently: true });
        nctx.fillStyle = '#ffffff';
        nctx.fillRect(0, 0, sz, sz);
        const sc = Math.min(20 / bw, 20 / bh);
        const dw = bw * sc;
        const dh = bh * sc;
        nctx.drawImage(c, x1, y1, bw, bh, (sz - dw) / 2, (sz - dh) / 2, dw, dh);
        const nd = nctx.getImageData(0, 0, sz, sz).data;
        const vec = new Float32Array(sz * sz);
        let normSq = 0;
        for (let i = 0; i < sz * sz; i++) {
          const v = (255 - nd[i * 4]) / 255;
          vec[i] = v;
          normSq += v * v;
        }
        templates.push({ ch, aspect: bw / Math.max(1, bh), vec, norm: Math.sqrt(normSq) || 1 });
      }
    }
    cachedOcrTemplates = templates;
    return templates;
  }

  function recognizeEquationInCanvasBox(sourceCanvas, box) {
    if (!sourceCanvas || !box) return '';
    const templates = getOcrGlyphTemplates();
    if (!templates.length) return '';

    const sx = Math.max(0, Math.floor(box.x * sourceCanvas.width));
    const sy = Math.max(0, Math.floor(box.y * sourceCanvas.height));
    const sw = Math.max(12, Math.min(sourceCanvas.width - sx, Math.ceil(box.w * sourceCanvas.width)));
    const sh = Math.max(12, Math.min(sourceCanvas.height - sy, Math.ceil(box.h * sourceCanvas.height)));

    const rowC = document.createElement('canvas');
    rowC.width = sw;
    rowC.height = sh;
    const rctx = rowC.getContext('2d', { willReadFrequently: true });
    if (!rctx) return '';
    rctx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
    const d = rctx.getImageData(0, 0, sw, sh).data;

    const lum = new Float32Array(sw * sh);
    const sat = new Float32Array(sw * sh);
    let lumSum = 0;
    for (let i = 0; i < sw * sh; i++) {
      const idx = i * 4;
      const r = d[idx];
      const g = d[idx + 1];
      const b = d[idx + 2];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      lum[i] = l;
      sat[i] = Math.max(r, g, b) - Math.min(r, g, b);
      lumSum += l;
    }
    const thresh = Math.min(185, (lumSum / (sw * sh)) - 35);
    const isGlyphInk = (x, y) => lum[y * sw + x] < thresh && sat[y * sw + x] < 55;

    const colInk = new Int32Array(sw);
    for (let x = 0; x < sw; x++) {
      let cnt = 0;
      for (let y = 0; y < sh; y++) if (isGlyphInk(x, y)) cnt++;
      colInk[x] = cnt;
    }

    const glyphs = [];
    let gx = -1;
    for (let x = 0; x < sw; x++) {
      if (colInk[x] > 0) {
        if (gx < 0) gx = x;
      } else if (gx >= 0) {
        glyphs.push({ x1: gx, x2: x - 1 });
        gx = -1;
      }
    }
    if (gx >= 0) glyphs.push({ x1: gx, x2: sw - 1 });

    const gBoxes = [];
    for (const g of glyphs) {
      let y1 = sh;
      let y2 = -1;
      let inkCount = 0;
      for (let y = 0; y < sh; y++) {
        for (let x = g.x1; x <= g.x2; x++) {
          if (isGlyphInk(x, y)) {
            inkCount++;
            if (y < y1) y1 = y;
            if (y > y2) y2 = y;
          }
        }
      }
      if (y2 >= y1) {
        gBoxes.push({ x1: g.x1, x2: g.x2, y1, y2, w: g.x2 - g.x1 + 1, h: y2 - y1 + 1, inkCount });
      }
    }

    const heights = gBoxes.map(b => b.h).sort((a, b) => a - b);
    const medianH = heights.length ? heights[Math.floor(heights.length * 0.65)] : sh * 0.5;
    // 过滤孤立 1~2px 噪点
    const cleanBoxes = gBoxes.filter(gb => gb.inkCount >= 4 || (gb.w >= 4 && gb.h >= 2));

    let outStr = '';
    const sz = 24;
    const gCanvas = document.createElement('canvas');
    gCanvas.width = sz;
    gCanvas.height = sz;
    const gctx = gCanvas.getContext('2d', { willReadFrequently: true });

    for (const gb of cleanBoxes) {
      const aspect = gb.w / Math.max(1, gb.h);
      if (aspect > 0.7 && gb.h < medianH * 0.85 && gb.h >= 5) {
        const midY = Math.floor((gb.y1 + gb.y2) / 2);
        let midInk = 0, topInk = 0, botInk = 0;
        for (let x = gb.x1; x <= gb.x2; x++) {
          if (isGlyphInk(x, midY)) midInk++;
          for (let y = gb.y1; y < midY; y++) if (isGlyphInk(x, y)) topInk++;
          for (let y = midY + 1; y <= gb.y2; y++) if (isGlyphInk(x, y)) botInk++;
        }
        if (midInk <= 1 && topInk >= 2 && botInk >= 2) {
          outStr += ' = ';
          continue;
        }
      }

      if (gb.h < medianH * 0.30 && aspect > 1.35) {
        outStr += ' - ';
        continue;
      }

      gctx.fillStyle = '#ffffff';
      gctx.fillRect(0, 0, sz, sz);
      const sc = Math.min(20 / gb.w, 20 / gb.h);
      const dw = gb.w * sc;
      const dh = gb.h * sc;
      gctx.drawImage(rowC, gb.x1, gb.y1, gb.w, gb.h, (sz - dw) / 2, (sz - dh) / 2, dw, dh);
      const gd = gctx.getImageData(0, 0, sz, sz).data;
      const vec = new Float32Array(sz * sz);
      let nSq = 0;
      for (let i = 0; i < sz * sz; i++) {
        const v = Math.max(0, (235 - gd[i * 4]) / 235);
        vec[i] = v;
        nSq += v * v;
      }
      const vNorm = Math.sqrt(nSq) || 1;
      let bestCh = '';
      let bestScore = 0.25;
      for (const t of templates) {
        const aDiff = Math.abs(Math.log(Math.max(0.15, aspect) / Math.max(0.15, t.aspect)));
        if (aDiff > 0.75) continue;
        let dot = 0;
        for (let i = 0; i < vec.length; i++) dot += vec[i] * t.vec[i];
        const cos = dot / (vNorm * t.norm) - aDiff * 0.16;
        if (cos > bestScore) {
          bestScore = cos;
          bestCh = t.ch;
        }
      }
      if (!bestCh) continue;
      if (bestCh === '+' || bestCh === '-' || bestCh === '×' || bestCh === '÷' || bestCh === '=') {
        outStr += ' ' + bestCh + ' ';
      } else {
        outStr += bestCh;
      }
    }
    return outStr.replace(/\s+/g, ' ').trim();
  }

  function recognizeQuestionsFromCanvas(sourceCanvas, boxes) {
    return (Array.isArray(boxes) ? boxes : []).map((b, i) => ({
      box: b,
      ocrText: recognizeEquationInCanvasBox(sourceCanvas, b),
      label: b.label || `题目 ${i + 1}`
    }));
  }

  function mapBoxesToUploadedContain(nw, nh, boxes) {
    const cScale = Math.min(2000 / nw, 1200 / nh);
    const drawW = nw * cScale;
    const drawH = nh * cScale;
    const offX = (2000 - drawW) / 2;
    const offY = (1200 - drawH) / 2;
    return (Array.isArray(boxes) ? boxes : []).map((b, i) => {
      const box = b.box || b;
      return {
        x: (offX + box.x * drawW) / 2000,
        y: (offY + box.y * drawH) / 1200,
        w: (box.w * drawW) / 2000,
        h: (box.h * drawH) / 1200,
        label: b.label || `题目 ${i + 1}`
      };
    });
  }

  function fuseVisionQuestionsWithCv(cvBoxes, visionQuestions) {
    const vList = Array.isArray(visionQuestions) ? visionQuestions.slice(0, 12) : [];
    const cList = Array.isArray(cvBoxes) ? cvBoxes.slice(0, 12) : [];
    if (cList.length === vList.length && cList.length > 0) {
      const sortedCv = cList.slice().sort((a, b) => a.y - b.y);
      const sortedVision = vList.slice().sort((a, b) => ((a.box && a.box.y) || 0) - ((b.box && b.box.y) || 0));
      const aligned = sortedCv.every((cb, i) => {
        const vb = sortedVision[i].box;
        if (!vb) return true;
        return Math.abs(cb.y - vb.y) <= 0.16;
      });
      if (aligned) {
        return sortedVision.map((vq, i) => ({
          ...vq,
          box: { x: sortedCv[i].x, y: sortedCv[i].y, w: sortedCv[i].w, h: sortedCv[i].h },
          label: `题目 ${i + 1}`
        }));
      }
    }
    return vList.map((vq, i) => ({
      ...vq,
      box: vq.box || { x: 0.16, y: Math.min(0.85, 0.12 + i * 0.15), w: 0.65, h: 0.10 },
      label: `题目 ${i + 1}`
    }));
  }

  function clearSourceBarActive() {
    document.querySelectorAll('.cam-chip').forEach(btn => btn.classList.remove('active'));
  }

  function loadCameraSample(sampleId) {
    state.currentSampleId = sampleId;
    state.uploadedAiPromise = null;
    state.uploadedAiSampleId = null;
    stopWebcam();
    state.camRotation = 0;
    const previewImg = $('camera-preview-img');
    if (previewImg) {
      previewImg.style.transform = '';
      previewImg.style.display = 'block';
      previewImg.classList.remove('is-uploaded');
    }

    state.sample = sampleId === 'sample_trig'
      ? window.HomeworkEngine.generateSampleTrig()
      : window.HomeworkEngine.generateSampleArithmetic();

    if (previewImg) previewImg.src = state.sample.cameraDataUrl;
    renderDetectedQuestionBoxes(state.sample.cameraQuestionBoxes || []);

    clearSourceBarActive();
    document.querySelectorAll('.cam-chip[data-sample]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.sample === sampleId);
    });
  }

  function renderHomeworkSampleModal() {
    const imgEl = $('hw-sample-modal-img');
    if (imgEl && window.HomeworkEngine && typeof window.HomeworkEngine.generateBeautifulSampleSheet === 'function') {
      imgEl.src = window.HomeworkEngine.generateBeautifulSampleSheet();
      imgEl.alt = '标准整页作业拍照示例';
    }
  }

  function openHomeworkSampleModal() {
    state.modalSampleId = state.currentSampleId || 'sample_arithmetic';
    renderHomeworkSampleModal();
    const modal = $('hw-sample-preview-modal');
    if (modal) modal.classList.add('open');
  }

  function closeHomeworkSampleModal() {
    const modal = $('hw-sample-preview-modal');
    if (modal) modal.classList.remove('open');
  }

  function handleUploadedHomeworkFile(file) {
    if (!file) return;
    if (file.type && !file.type.startsWith('image/')) {
      showToast('请选择图片格式的作业文件（JPG / PNG）');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      if (!rawUrl) {
        showToast('图片读取失败，请重试');
        return;
      }
      const img = new Image();
      img.onload = () => {
        const iw = img.naturalWidth || img.width || 1200;
        const ih = img.naturalHeight || img.height || 900;
        const scale = Math.min(1, 1600 / Math.max(iw, ih));
        const nw = Math.max(200, Math.round(iw * scale));
        const nh = Math.max(200, Math.round(ih * scale));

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
        state.camRotation = 0;
        const customSample = window.HomeworkEngine.buildCustomPhotoSample(cleanPageUrl, cleanPageUrl, recognizedItems);
        customSample.cameraQuestionBoxes = cameraViewBoxes;
        customSample._detectedPageBoxes = detectedInImage;
        customSample._uploadWidth = nw;
        customSample._uploadHeight = nh;
        customSample._visionResolved = false;
        state.sample = customSample;
        state.currentSampleId = customSample.sampleId;

        const previewImg = $('camera-preview-img');
        if (previewImg) {
          previewImg.style.transform = '';
          previewImg.style.display = 'block';
          previewImg.classList.add('is-uploaded');
          previewImg.src = cleanPageUrl;
        }
        renderDetectedQuestionBoxes(cameraViewBoxes);

        clearSourceBarActive();
        const uploadBtn = $('btn-upload-homework');
        if (uploadBtn) uploadBtn.classList.add('active');

        const targetSampleId = customSample.sampleId;
        state.uploadedAiSampleId = targetSampleId;
        state.uploadedAiPromise = null;

        if (window.AiBridge && typeof window.AiBridge.recognizeHomework === 'function') {
          showToast(
            cameraViewBoxes.length
              ? `已框选 ${cameraViewBoxes.length} 处题目，正在调用 AI 核验识别全部题目...`
              : '正在调用 AI 视觉检测作业中的全部题目...',
            2600
          );
          state.uploadedAiPromise = (async () => {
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
                && state.sample && state.sample.sampleId === targetSampleId) {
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
                state.sample = upgraded;

                if (state.currentView === 'camera' && !state.webcamActive) {
                  renderDetectedQuestionBoxes(upgraded.cameraQuestionBoxes);
                  showToast(`AI 已精准识别 ${upgraded.questions.length} 道题目，点击右侧快门查看批改结果`, 2400);
                }
                return upgraded;
              }
            } catch (e) {}
            return null;
          })();
        } else {
          showToast(
            cameraViewBoxes.length
              ? `已上传作业并检测到 ${cameraViewBoxes.length} 处题目，点击右侧快门开始批改`
              : '已上传作业图片，点击右侧快门开始批改',
            2400
          );
        }
      };
      img.onerror = () => showToast('无法解析该图片文件，请换一张图片重试');
      img.src = rawUrl;
    };
    reader.onerror = () => showToast('读取图片失败，请重试');
    reader.readAsDataURL(file);
  }

  function startWebcamLoop() {
    const video = $('live-camera-video');
    const canvas = $('live-camera-canvas');
    if (!video || !canvas) return;
    const ctx = canvas.getContext('2d');

    const drawFrame = () => {
      if (!state.webcamActive) return;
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
      state.webcamRafId = requestAnimationFrame(drawFrame);
    };
    state.webcamRafId = requestAnimationFrame(drawFrame);

    clearInterval(state.webcamDetectTimer);
    state.webcamDetectTimer = setInterval(() => {
      if (!state.webcamActive || !video || video.videoWidth <= 0) return;
      const found = detectQuestionBoxesFromCanvas(canvas);
      if (found.length > 0) {
        state.detectMissStreak = 0;
        state.detectHitStreak++;
        if (state.detectHitStreak >= 2) {
          if (state.detectedQuestionBoxes.length === found.length) {
            state.detectedQuestionBoxes = found.map((b, idx) => {
              const prev = state.detectedQuestionBoxes[idx];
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
            state.detectedQuestionBoxes = found;
          }
          renderDetectedQuestionBoxes(state.detectedQuestionBoxes);
        }
      } else {
        state.detectHitStreak = 0;
        state.detectMissStreak++;
        if (state.detectMissStreak >= 2 && state.detectedQuestionBoxes.length > 0) {
          state.detectedQuestionBoxes = [];
          renderDetectedQuestionBoxes([]);
        }
      }
    }, 180);
  }

  async function toggleWebcam() {
    const video = $('live-camera-video');
    const canvas = $('live-camera-canvas');
    const previewImg = $('camera-preview-img');
    const btn = $('btn-toggle-webcam');
    if (state.webcamActive) {
      loadCameraSample(state.currentSampleId || 'sample_arithmetic');
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('当前环境不支持摄像头，可使用样本或本地传图');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      state.uploadedAiPromise = null;
      state.uploadedAiSampleId = null;
      state.webcamStream = stream;
      state.webcamActive = true;
      state.detectedQuestionBoxes = [];
      state.detectHitStreak = 0;
      state.detectMissStreak = 0;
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
      showToast('真机摄像头已开启，请对准作业题目后点击快门');
    } catch (err) {
      showToast('未能获取摄像头权限，请使用示例或上传图片');
    }
  }

  function stopWebcam() {
    state.webcamActive = false;
    if (state.webcamRafId) {
      cancelAnimationFrame(state.webcamRafId);
      state.webcamRafId = null;
    }
    if (state.webcamDetectTimer) {
      clearInterval(state.webcamDetectTimer);
      state.webcamDetectTimer = null;
    }
    state.detectedQuestionBoxes = [];
    state.detectHitStreak = 0;
    state.detectMissStreak = 0;
    const canvas = $('live-camera-canvas');
    const previewImg = $('camera-preview-img');
    const video = $('live-camera-video');
    if (canvas) canvas.style.display = 'none';
    if (previewImg) previewImg.style.display = 'block';
    if (video) video.srcObject = null;
    if (state.webcamStream) {
      state.webcamStream.getTracks().forEach(t => t.stop());
      state.webcamStream = null;
    }
    const btn = $('btn-toggle-webcam');
    if (btn) btn.classList.remove('active');
  }

  async function triggerShutterAndGrade() {
    const flash = $('shutter-flash');
    if (flash) {
      flash.classList.remove('flash');
      void flash.offsetWidth;
      flash.classList.add('flash');
    }

    // 若真机摄像头开启，截取与取景框完全一致的画布帧并识别题目与答案
    if (state.webcamActive) {
      const canvas = $('live-camera-canvas');
      if (canvas && canvas.width > 0) {
        const finalDetected = state.detectedQuestionBoxes.length
          ? state.detectedQuestionBoxes.slice()
          : detectQuestionBoxesFromCanvas(canvas);
        const recognizedItems = recognizeQuestionsFromCanvas(canvas, finalDetected);
        const captured = canvas.toDataURL('image/jpeg', 0.92);
        state.sample = window.HomeworkEngine.buildCustomPhotoSample(captured, captured, recognizedItems);
        state.sample._detectedPageBoxes = finalDetected;
        state.currentSampleId = state.sample.sampleId;
        stopWebcam();
      }
    }

    if (!state.sample) loadCameraSample('sample_arithmetic');
    const toast = $('dark-center-toast');
    if (toast) toast.classList.remove('show');
    const targetSampleId = state.sample.sampleId;
    $('loading-bg-img').src = state.sample.cameraDataUrl;
    $('loading-sub-status').textContent = '正在自动定位题目区域与作答结果...';
    showView('loading');

    const minDelay = new Promise(resolve => setTimeout(resolve, 1080));
    const statusTid = setTimeout(() => {
      if (state.currentView === 'loading' && state.sample && state.sample.sampleId === targetSampleId) {
        $('loading-sub-status').textContent = `已定位 ${state.sample.questions.length} 道题目，正在批改解析...`;
      }
    }, 520);

    // 若本地 AI 视觉桥接在线且为实拍/上传图片，优先等待或调用多模态视觉识别全部题目与解答
    if (String(targetSampleId).startsWith('custom_') && !(state.sample && state.sample._visionResolved)) {
      if (state.uploadedAiPromise && state.uploadedAiSampleId === targetSampleId) {
        $('loading-sub-status').textContent = '正在等待 AI 视觉完成逐题识别与批改...';
        try { await state.uploadedAiPromise; } catch (e) {}
      } else if (window.AiBridge
        && typeof window.AiBridge.checkHealth === 'function'
        && typeof window.AiBridge.recognizeHomework === 'function') {
        try {
          const health = await window.AiBridge.checkHealth();
          if (health && health.online && state.currentView === 'loading' && state.sample && state.sample.sampleId === targetSampleId) {
            $('loading-sub-status').textContent = '正在调用 AI 视觉逐题识别与核算...';
            const visionRes = await window.AiBridge.recognizeHomework({
              imageDataUrl: state.sample.pageDataUrl,
              boxesHint: state.sample._detectedPageBoxes || state.sample.questions.map(q => q.box)
            });
            if (visionRes && visionRes.ok && Array.isArray(visionRes.questions) && visionRes.questions.length
              && state.sample && state.sample.sampleId === targetSampleId) {
              const fused = fuseVisionQuestionsWithCv(state.sample._detectedPageBoxes, visionRes.questions);
              state.sample = window.HomeworkEngine.buildCustomPhotoSample(
                state.sample.pageDataUrl,
                state.sample.cameraDataUrl,
                fused,
                visionRes.title
              );
              state.sample.sampleId = targetSampleId;
              state.sample._visionResolved = true;
            }
          }
        } catch (e) {}
      }
    }

    await minDelay;
    clearTimeout(statusTid);
    if (state.currentView !== 'loading') return;
    enterResultView({ returnView: 'camera' });
  }

  /* ==================== 2. 批改结果主界面逻辑 ==================== */
  function fitResultPaperWrap() {
    const wrap = $('paper-canvas-wrap');
    const img = $('result-page-img');
    const stage = $('left-paper-stage');
    if (!wrap || !img || !stage || !img.naturalWidth || !img.naturalHeight) return;
    const availW = stage.clientWidth - 64;
    const availH = stage.clientHeight - 24;
    if (availW <= 0 || availH <= 0) return;
    const scale = Math.min(availW / img.naturalWidth, availH / img.naturalHeight);
    wrap.style.width = Math.round(img.naturalWidth * scale) + 'px';
    wrap.style.height = Math.round(img.naturalHeight * scale) + 'px';
    img.style.width = '100%';
    img.style.height = '100%';
  }

  function resetResultTransientState() {
    state.companionActive = false;
    state.handRaiseBoardOpen = false;
    state.hrSessionToken++;
    state.hrCurrentPrompt = '';
    state.lastCircleRegion = null;
    state.circleMode = false;
    state.voiceDockOpen = false;
    state.chatMap = {};
    const vr = $('view-result');
    if (vr) vr.classList.remove('companion-mode');
    $('handraise-chalkboard').classList.remove('open');
    const cropThumb = $('hr-circle-crop');
    if (cropThumb) {
      cropThumb.classList.remove('visible');
      cropThumb.removeAttribute('src');
    }
    $('btn-reopen-board').style.display = 'none';
    $('btn-hand-raise').classList.remove('active');
    $('btn-circle-ask').classList.remove('active');
    $('circle-ask-canvas').classList.remove('active');
    $('circle-guide-banner').classList.remove('active');
    state.companionSpeechBuffer = '';
    closeVoiceDock();
  }

  function enterResultView(options) {
    const opts = typeof options === 'object' && options ? options : { preserveChat: Boolean(options) };
    if (!opts.preserveChat) resetResultTransientState();
    state.resultReturnView = opts.returnView || 'camera';
    const qs = state.sample.questions;
    const firstWrong = qs.find(q => !q.isCorrect) || qs[0];
    state.currentQuestionId = firstWrong ? firstWrong.id : null;

    // 写入历史记录（从批改记录点击查看时不重复写入）
    if (!opts.skipHistorySave) {
      const now = new Date();
      const hhmm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      const correctCnt = qs.filter(q => q.isCorrect).length;
      window.HomeworkEngine.saveHistoryItem({
        id: 'hist_' + state.sample.sampleId + '_' + now.getTime(),
        dateGroup: '今天',
        time: hhmm,
        subject: '数',
        title: state.sample.title,
        total: qs.length,
        correct: correctCnt,
        wrong: qs.length - correctCnt,
        sampleId: state.sample.sampleId
      });
    }

    const resImg = $('result-page-img');
    resImg.onload = fitResultPaperWrap;
    resImg.src = state.sample.pageDataUrl;
    renderPaperOverlays();
    renderSummaryPill();
    renderQuestionDetail();
    showView('result');
    fitResultPaperWrap();
  }

  function getActiveQuestion() {
    if (!state.sample || !state.sample.questions.length) return null;
    return state.sample.questions.find(q => q.id === state.currentQuestionId) || state.sample.questions[0];
  }

  function renderSummaryPill() {
    const qs = state.sample.questions;
    const correctCnt = qs.filter(q => q.isCorrect).length;
    const wrongCnt = qs.length - correctCnt;
    $('grading-summary-pill').innerHTML = `
      <span style="display:inline-flex;align-items:center;gap:10px;font-weight:700;color:#111827;">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
          <polyline points="22 4 12 14.01 9 11.01"></polyline>
        </svg>
        <span>批改完成！</span>
      </span>
      <span style="color:#334155;">作答 <b style="color:#2563eb;">${qs.length}</b> 道题，正确 <b style="color:#16a34a;">${correctCnt}</b> 道题，错误(半对) <b style="color:#ef4444;">${wrongCnt}</b> 道题</span>
    `;
  }

  function renderPaperOverlays() {
    const boxLayer = $('question-overlays');
    boxLayer.innerHTML = '';
    const qs = state.sample.questions;

    qs.forEach(q => {
      const div = document.createElement('div');
      const isActive = q.id === state.currentQuestionId;
      div.className = `q-hotspot ${isActive ? 'active' : ''} ${q.isCorrect ? 'correct' : 'wrong'}`;
      div.style.left = (q.box.x * 100) + '%';
      div.style.top = (q.box.y * 100) + '%';
      div.style.width = (q.box.w * 100) + '%';
      div.style.height = (q.box.h * 100) + '%';

      if (!q.isCorrect) {
        div.innerHTML = `
          <svg class="q-red-oval-svg" viewBox="0 0 200 70" preserveAspectRatio="none">
            <ellipse cx="100" cy="35" rx="96" ry="31" fill="none" stroke="#ff3b3f" stroke-width="3.2" stroke-dasharray="${isActive ? '0' : '6 3'}" transform="rotate(-1.2 100 35)"/>
          </svg>
          <div class="q-status-tag ${isActive ? 'explaining' : 'view-analysis'}">
            ${isActive ? '<span class="eq-bars"><span></span><span></span><span></span></span>讲解中' : '看解析'}
          </div>
        `;
      } else {
        div.innerHTML = `
          <div class="q-check-badge">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <path d="M5 17L12.5 24L27 8" stroke="#16a34a" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          ${isActive ? '<div class="q-status-tag explaining"><span class="eq-bars"><span></span><span></span><span></span></span>讲解中</div>' : ''}
        `;
      }

      div.addEventListener('click', () => {
        if (state.circleMode) return;
        selectQuestion(q.id);
      });
      boxLayer.appendChild(div);
    });
  }

  function selectQuestion(qId) {
    state.currentQuestionId = qId;
    renderPaperOverlays();
    renderQuestionDetail();
    if (state.handRaiseBoardOpen) renderHandRaiseBoard();
  }

  function renderQuestionDetail() {
    const q = getActiveQuestion();
    if (!q) return;

    // 1. 状态徽章 & 错题本按钮
    const statusPill = $('q-status-pill');
    const sadFaceSvg = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10.5" fill="#FBBF24"/><circle cx="9" cy="10" r="1.4" fill="#78350F"/><circle cx="15" cy="10" r="1.4" fill="#78350F"/><path d="M8.5 16C9.5 14.4 14.5 14.4 15.5 16" stroke="#78350F" stroke-width="1.8" stroke-linecap="round"/></svg>`;
    const smileFaceSvg = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10.5" fill="#4ADE80"/><circle cx="9" cy="10" r="1.4" fill="#14532D"/><circle cx="15" cy="10" r="1.4" fill="#14532D"/><path d="M8.5 14.5C9.5 16.2 14.5 16.2 15.5 14.5" stroke="#14532D" stroke-width="1.8" stroke-linecap="round"/></svg>`;
    statusPill.innerHTML = `${q.isCorrect ? smileFaceSvg : sadFaceSvg}<span>${q.isCorrect ? '答对了' : '答错了'}</span>`;
    statusPill.className = 'status-pill-text ' + (q.isCorrect ? 'correct' : 'wrong');

    const wbBtn = $('btn-wrongbook-toggle');
    if (q.isCorrect) {
      wbBtn.style.display = 'none';
    } else {
      wbBtn.style.display = 'inline-flex';
      wbBtn.classList.toggle('muted-added', Boolean(q.inWrongBook));
      $('wrongbook-label').textContent = q.inWrongBook ? '已加入错题本' : '+ 加入错题本';
    }

    // 2. 作答、解析、参考答案
    $('recog-answer-box').textContent = q.studentAnswer || q.label;
    $('analysis-body').innerHTML = q.analysisHtml || '';
    $('ref-answer-box').textContent = q.correctAnswer || '';

    // 4. 相似题视频讲解卡片
    const vidWrap = $('video-section-wrap');
    if (q.videoDuration) {
      vidWrap.style.display = 'block';
      $('video-duration-tag').textContent = q.videoDuration;
      $('video-thumb-text').textContent = q.videoQuestionText || q.label;
      $('video-board-question').textContent = q.videoQuestionText || q.label;
    } else {
      vidWrap.style.display = 'none';
    }

    // 5. 猜你可能想问（由 AI 按具体题目实时生成）
    const chipsBox = $('suggest-chips-box');
    const renderSuggestChips = (list) => {
      chipsBox.innerHTML = (Array.isArray(list) ? list : []).slice(0, 2).map(txt => `
        <button type="button" class="suggest-chip-btn" data-query="${escapeHtml(txt)}">${escapeHtml(txt)}</button>
      `).join('');
      chipsBox.querySelectorAll('.suggest-chip-btn').forEach(btn => {
        btn.addEventListener('click', () => sendQuestionToChat(btn.dataset.query));
      });
    };

    if (q._aiSuggested && Array.isArray(q.suggestedQuestions) && q.suggestedQuestions.length) {
      renderSuggestChips(q.suggestedQuestions);
    } else {
      chipsBox.innerHTML = '<span style="font-size:17px;color:#94a3b8;padding:6px 2px;">AI老师正在生成针对这道题的提问提示...</span>';
      if (window.HomeworkEngine && typeof window.HomeworkEngine.generateSuggestedQuestions === 'function') {
        window.HomeworkEngine.generateSuggestedQuestions(q).then((list) => {
          const active = getActiveQuestion();
          if (!active || active.id !== q.id) return;
          renderSuggestChips(list);
        });
      }
    }

    // 6. 对话历史（默认不展示预置气泡以免遮挡初始清爽布局，用户点击提问后即刻展开）
    if (!state.chatMap[q.id]) {
      state.chatMap[q.id] = [];
    }
    renderChatThread();
  }

  function renderChatThread() {
    const q = getActiveQuestion();
    if (!q) return;
    const sec = $('teacher-chat-section');
    const thread = $('chat-thread');
    const msgs = state.chatMap[q.id] || [];
    if (!msgs.length) {
      if (sec) sec.style.display = 'none';
      thread.innerHTML = '';
      return;
    }
    if (sec) sec.style.display = 'block';

    const thumbUpSvg = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z"/><path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>`;
    const thumbDownSvg = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3H10z"/><path d="M17 2h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"/></svg>`;
    const speakSvg = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;

    thread.innerHTML = msgs.map(m => `
      <div class="chat-msg-student">
        <div class="student-bubble">
          ${m.thumbUrl ? `<img class="student-crop-thumb" src="${m.thumbUrl}" alt="圈选题区"/>` : ''}
          <div>${escapeHtml(m.user)}</div>
        </div>
      </div>
      ${m.reply ? `
      <div class="chat-msg-teacher">
        <div class="teacher-bubble" data-stream-mid="${m.id}">${escapeHtml(m.reply)}</div>
        <div class="teacher-bubble-actions">
          <button type="button" class="tb-act-btn ${m.vote === 'up' ? 'active' : ''}" data-act="up" data-mid="${m.id}" title="有帮助">${thumbUpSvg}</button>
          <button type="button" class="tb-act-btn ${m.vote === 'down' ? 'active' : ''}" data-act="down" data-mid="${m.id}" title="再想想">${thumbDownSvg}</button>
          <button type="button" class="tb-act-btn" data-act="speak" data-mid="${m.id}" title="朗读">${speakSvg}</button>
        </div>
      </div>` : `
      <div class="chat-msg-teacher">
        <div class="teacher-bubble" data-stream-mid="${m.id}" style="color:#64748b;">${escapeHtml(m.thinkingText || 'AI老师正在深度思考中...')}</div>
      </div>`}
    `).join('');

    thread.querySelectorAll('.tb-act-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const mid = btn.dataset.mid;
        const act = btn.dataset.act;
        const target = msgs.find(x => x.id === mid);
        if (!target) return;
        if (act === 'speak') {
          speakText(target.reply);
        } else {
          target.vote = target.vote === act ? null : act;
          renderChatThread();
          if (act === 'up') showToast('感谢认可，我会继续加油讲解！', 1400);
        }
      });
    });
  }

  async function sendQuestionToChat(userText, circledRegion) {
    const q = getActiveQuestion();
    const txt = (userText || '').trim();
    if (!q || !txt) return;

    if (!state.chatMap[q.id]) state.chatMap[q.id] = [];
    const msgId = 'msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    const historySnapshot = state.chatMap[q.id].slice(-6);
    const item = {
      id: msgId,
      user: txt,
      thumbUrl: circledRegion && circledRegion.cropDataUrl ? circledRegion.cropDataUrl : '',
      reply: '',
      thinkingText: 'AI老师正在认真查看题目并深度思考中...',
      vote: null
    };
    state.chatMap[q.id].push(item);
    renderChatThread();

    const scroller = $('right-scroll-body');
    const scrollBottom = () => {
      if (scroller) scroller.scrollTop = scroller.scrollHeight;
    };
    setTimeout(scrollBottom, 40);

    const updateLiveBubble = (text, isStreamToken) => {
      const bubble = document.querySelector(`[data-stream-mid="${msgId}"]`);
      if (!bubble) return;
      bubble.style.color = isStreamToken ? '#1e293b' : '#64748b';
      bubble.textContent = text;
      scrollBottom();
    };

    let effectiveRegion = circledRegion || null;
    if (!effectiveRegion && state.sample && state.sample.pageDataUrl && q.box) {
      try {
        const cropUrl = await window.HomeworkEngine.cropImageRegion(state.sample.pageDataUrl, q.box);
        if (cropUrl) {
          effectiveRegion = { isQuestionCrop: true, hintLabel: q.label, cropDataUrl: cropUrl };
        }
      } catch (e) {}
    }

    const reply = await window.HomeworkEngine.generateTutorReply({
      question: q,
      userText: txt,
      circledRegion: effectiveRegion,
      history: historySnapshot,
      conversationKey: `hw_chat_${q.id}`,
      onThinking: (statusText) => {
        item.thinkingText = statusText || 'AI老师正在深度思考中...';
        updateLiveBubble(item.thinkingText, false);
      },
      onToken: (_delta, fullText) => {
        if (fullText) {
          item.reply = fullText;
          updateLiveBubble(fullText, true);
        }
      }
    });

    item.reply = reply;
    renderChatThread();
    setTimeout(scrollBottom, 40);
    // 本页对话回复不自动播报语音，仅在点击回复气泡左下角小喇叭图标时朗读
  }

  /* ==================== 反馈下拉与修改批改结果弹窗 ==================== */
  function closeFeedbackDropdown() {
    $('feedback-dropdown').classList.remove('open');
  }

  function openAdjustModal() {
    const q = getActiveQuestion();
    if (!q) return;
    const nextIsCorrect = !q.isCorrect;
    const tile = $('adjust-target-tile');
    tile.innerHTML = nextIsCorrect
      ? `<span style="width:52px;height:52px;border-radius:50%;background:#16a34a;color:#fff;display:flex;align-items:center;justify-content:center;font-size:30px;">✓</span><span>正确</span>`
      : `<span style="width:52px;height:52px;border-radius:50%;background:#ef4444;color:#fff;display:flex;align-items:center;justify-content:center;font-size:28px;">✕</span><span>错误</span>`;
    $('adjust-result-modal').classList.add('open');
  }

  function confirmAdjustResult() {
    const q = getActiveQuestion();
    if (!q) return;
    q.isCorrect = !q.isCorrect;
    q.inWrongBook = !q.isCorrect;
    $('adjust-result-modal').classList.remove('open');
    renderPaperOverlays();
    renderSummaryPill();
    renderQuestionDetail();
    showToast('批改结果已更新并通知家长', 2200);
  }

  /* ==================== 向老师提问语音条 (图1白色拱顶样式) ==================== */
  let savedAvatarBottomBeforeVoice = null;

  function openVoiceDock() {
    state.voiceDockOpen = true;
    state.voiceDockText = '';
    $('bottom-default-actions').style.display = 'none';
    $('right-bottom-bar').classList.add('voice-open');
    $('bottom-voice-dock').classList.add('active');

    // 保持圆圈头像露在拱形语音条上方，参考图1位置
    const av = $('companion-teacher-avatar');
    if (av && !state.companionActive) {
      const cs = window.getComputedStyle ? window.getComputedStyle(av) : null;
      const curBottom = parseFloat(av.style.bottom) || (cs ? parseFloat(cs.bottom) : 118) || 118;
      if (curBottom < 194) {
        savedAvatarBottomBeforeVoice = curBottom;
        av.style.bottom = '194px';
      } else {
        savedAvatarBottomBeforeVoice = null;
      }
    }

    if (window.AiBridge || (SpeechRec && !IS_FILE_PROTOCOL)) {
      startOrToggleSpeechRec(null, $('btn-voice-mic'), (msg) => {
        if (msg && msg.indexOf('未听清') !== -1) showToast(msg, 1800);
      }, {
        onInterimResult: (partial) => {
          state.voiceDockText = partial;
        },
        onFinalResult: (finalText) => {
          state.voiceDockText = finalText;
          if (state.voiceDockOpen && finalText) {
            setTimeout(() => {
              if (!state.voiceDockOpen) return;
              closeVoiceDock();
              sendQuestionToChat(finalText);
            }, 180);
          }
        }
      });
    }
  }

  function closeVoiceDock() {
    state.voiceDockOpen = false;
    state.voiceDockText = '';
    stopVoiceRec(false);
    $('bottom-voice-dock').classList.remove('active');
    $('right-bottom-bar').classList.remove('voice-open');
    $('bottom-default-actions').style.display = 'flex';

    const av = $('companion-teacher-avatar');
    if (av && savedAvatarBottomBeforeVoice !== null) {
      av.style.bottom = savedAvatarBottomBeforeVoice + 'px';
      savedAvatarBottomBeforeVoice = null;
    }
  }

  async function startOrToggleSpeechRec(targetInputEl, waveBtnEl, onStatus, extraOpts) {
    const opts = extraOpts || {};
    if (state.activeRec) {
      await stopVoiceRec(true);
      return;
    }

    if (window.AiBridge && typeof window.AiBridge.createRecorder === 'function') {
      const rec = window.AiBridge.createRecorder({
        continuous: false,
        silenceMs: 1650,
        maxDurationMs: 15000,
        onStateChange: (st, label) => {
          if (waveBtnEl) {
            waveBtnEl.classList.toggle('paused', st !== 'listening' && st !== 'starting');
          }
          if (onStatus && label) onStatus(label);
        },
        onInterim: (partial) => {
          if (targetInputEl) targetInputEl.value = partial;
          if (typeof opts.onInterimResult === 'function') opts.onInterimResult(partial);
          if (onStatus) onStatus('正在听你说...');
        },
        onResult: (finalText) => {
          state.activeRec = null;
          if (waveBtnEl) waveBtnEl.classList.add('paused');
          if (targetInputEl) targetInputEl.value = finalText;
          if (onStatus) onStatus('已收音识别：' + finalText.slice(0, 14));
          if (typeof opts.onFinalResult === 'function') {
            opts.onFinalResult(finalText);
          }
        },
        onError: (code, msg) => {
          state.activeRec = null;
          if (waveBtnEl) waveBtnEl.classList.add('paused');
          if (code === 'permission-denied' || code === 'unsupported') {
            showToast(msg, 2200);
          } else if (onStatus && msg) {
            onStatus(msg);
          }
        }
      });
      state.activeRec = rec;
      const started = await rec.start();
      if (!started && state.activeRec === rec) {
        state.activeRec = null;
      }
      return;
    }

    if (!SpeechRec || IS_FILE_PROTOCOL) {
      showToast('请通过【双击启动平板首页.bat】打开，即可启用真实麦克风收音', 2200);
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = 'zh-CN';
      rec.interimResults = true;
      rec.onresult = (ev) => {
        let text = '';
        for (let i = 0; i < ev.results.length; i++) {
          text += ev.results[i][0].transcript;
        }
        if (targetInputEl) targetInputEl.value = text;
        if (typeof opts.onInterimResult === 'function') opts.onInterimResult(text);
        const lastRes = ev.results[ev.results.length - 1];
        if (lastRes && lastRes.isFinal && typeof opts.onFinalResult === 'function') {
          opts.onFinalResult(text.trim());
        }
      };
      rec.onerror = () => {
        stopVoiceRec(false);
        if (onStatus) onStatus('语音识别不可用，请直接键盘输入');
      };
      rec.onend = () => {
        state.activeRec = null;
        if (waveBtnEl) waveBtnEl.classList.add('paused');
      };
      state.activeRec = rec;
      if (waveBtnEl) waveBtnEl.classList.remove('paused');
      rec.start();
    } catch (e) {
      showToast('语音识别启动失败，请直接输入文字');
    }
  }

  async function stopVoiceRec(commit) {
    if (state.activeRec) {
      const rec = state.activeRec;
      state.activeRec = null;
      try {
        if (typeof rec.stop === 'function') {
          await rec.stop({ commit: Boolean(commit) });
        }
      } catch (e) {}
    }
  }

  /* ==================== 举手浮层 & 黑板动态手绘标注引擎 ==================== */
  const VALID_CHALK_STYLES = new Set([
    'squiggle', 'doubleSquiggle', 'circle', 'box', 'double',
    'highlight', 'cloud', 'bracket', 'dots', 'strike', 'check', 'dash', 'star'
  ]);

  function stripChalkMarkup(raw) {
    return String(raw || '').replace(/\{\{[a-zA-Z]+:([^}]+)\}\}/g, '$1');
  }

  function renderInlineArrowHtml() {
    return '<span class="chalk-plain-arrow" aria-hidden="true">→</span>';
  }

  function formatPlainChalkSegment(text) {
    return escapeHtml(text)
      .replace(/\s*(?:→|⇒|->|=>)\s*/g, () => renderInlineArrowHtml())
      .replace(/[✓✔]/g, '<span class="chalk-inline-check">✓</span>');
  }

  function wrapChalkAnnotation(innerText, style = 'squiggle', pending = false) {
    const safeText = escapeHtml(innerText);
    const drawnCls = pending ? '' : ' chalk-drawn';
    const dataAttr = pending ? 'pending' : 'drawn';

    if (style === 'circle') {
      return `
        <span class="chalk-annot-wrap chalk-oval-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-oval-svg" viewBox="0 0 180 56" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M22 10 C 66 2, 148 3, 172 20 C 184 32, 160 49, 95 51 C 32 52, 6 40, 10 23 C 13 13, 38 7, 66 7" fill="none" stroke="#facc15" stroke-width="3.2" stroke-linecap="round"/>
            <path class="chalk-annot-path" pathLength="460" d="M16 32 C 18 44, 52 52, 108 49" fill="none" stroke="rgba(250,204,21,0.52)" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </span>`;
    }
    if (style === 'box') {
      return `
        <span class="chalk-annot-wrap chalk-box-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-box-svg" viewBox="0 0 160 48" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M12 4 L148 4 Q156 4 156 12 L156 36 Q156 44 148 44 L12 44 Q4 44 4 36 L4 12 Q4 4 12 4 Z" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>`;
    }
    if (style === 'cloud') {
      return `
        <span class="chalk-annot-wrap chalk-cloud-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-cloud-svg" viewBox="0 0 180 58" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M24 14 Q45 3 68 10 Q92 2 115 10 Q140 3 160 14 Q177 25 168 39 Q164 52 142 50 Q118 56 92 49 Q66 56 42 49 Q20 53 13 38 Q4 24 24 14 Z" fill="none" stroke="#fbbf24" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>`;
    }
    if (style === 'bracket') {
      return `
        <span class="chalk-annot-wrap chalk-bracket-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-bracket-svg" viewBox="0 0 140 16" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M3 2 Q3 8 15 8 L58 8 Q68 8 70 14 Q72 8 82 8 L125 8 Q137 8 137 2" fill="none" stroke="#4ade80" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>`;
    }
    if (style === 'highlight') {
      return `
        <span class="chalk-annot-wrap chalk-highlight-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-highlight-svg" viewBox="0 0 140 12" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M3 8 Q 70 6, 132 7 L 138 3" fill="none" stroke="#fde047" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>`;
    }
    if (style === 'dots') {
      const units = Array.from(String(innerText || '')).map((ch, idx) => {
        if (/\s/.test(ch)) return escapeHtml(ch);
        const delayMs = Math.min(480, idx * 45);
        return `<span class="chalk-dot-unit">${escapeHtml(ch)}<i class="chalk-dot-pip" style="transition-delay:${delayMs}ms"></i></span>`;
      }).join('');
      return `
        <span class="chalk-annot-wrap chalk-dots-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${units}</span>
        </span>`;
    }
    if (style === 'strike') {
      return `
        <span class="chalk-annot-wrap chalk-strike-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-strike-svg" viewBox="0 0 140 38" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M4 28 Q 70 17, 134 10 M8 11 Q 70 20, 130 29" fill="none" stroke="#fb7185" stroke-width="2.8" stroke-linecap="round"/>
          </svg>
          <span class="chalk-strike-badge" aria-hidden="true">✕</span>
        </span>`;
    }
    if (style === 'check') {
      const cleanLabel = String(innerText || '').replace(/\s*[✓✔]\s*$/g, '').trim() || safeText;
      return `
        <span class="chalk-annot-wrap chalk-check-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${escapeHtml(cleanLabel)}</span>
          <svg class="chalk-check-icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10" fill="rgba(34, 197, 94, 0.2)" stroke="#4ade80" stroke-width="1.8" class="chalk-annot-path" pathLength="460"/>
            <path d="M6.5 12.5 L10.2 16.2 L17.8 8.2" fill="none" stroke="#4ade80" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" class="chalk-annot-path" pathLength="460"/>
          </svg>
        </span>`;
    }
    if (style === 'dash') {
      return `
        <span class="chalk-annot-wrap chalk-dash-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-dash-svg" viewBox="0 0 140 12" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M2 7 L18 7 M26 7 L42 7 M50 7 L66 7 M74 7 L90 7 M98 7 L114 7 M122 7 L135 7 M129 3 L137 7 L129 11" fill="none" stroke="#7dd3fc" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>`;
    }
    if (style === 'star') {
      return `
        <span class="chalk-annot-wrap chalk-star-wrap${drawnCls}" data-annot="${dataAttr}">
          <svg class="chalk-star-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2.5 L14.9 8.6 L21.6 9.5 L16.7 14.2 L17.9 20.8 L12 17.6 L6.1 20.8 L7.3 14.2 L2.4 9.5 L9.1 8.6 Z" fill="rgba(250,204,21,0.28)" stroke="#facc15" stroke-width="1.8" stroke-linejoin="round"/>
          </svg>
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-star-line-svg" viewBox="0 0 120 8" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M2 5 Q 60 2, 118 5" fill="none" stroke="#c084fc" stroke-width="2.5" stroke-linecap="round"/>
          </svg>
        </span>`;
    }
    if (style === 'double') {
      return `
        <span class="chalk-annot-wrap chalk-double-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-double-svg" viewBox="0 0 140 13" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M2 4 Q 70 2, 138 4 M4 10 Q 70 8, 136 10" fill="none" stroke="#fb7185" stroke-width="2.7" stroke-linecap="round"/>
          </svg>
        </span>`;
    }
    if (style === 'doubleSquiggle') {
      return `
        <span class="chalk-annot-wrap chalk-doubleSquiggle-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-doubleSquiggle-svg" viewBox="0 0 120 15" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M2 5 Q 12 1, 22 5 T 42 5 T 62 5 T 82 5 T 102 5 T 118 5" fill="none" stroke="#fb923c" stroke-width="2.4" stroke-linecap="round"/>
            <path class="chalk-annot-path" pathLength="460" d="M4 11 Q 14 7, 24 11 T 44 11 T 64 11 T 84 11 T 104 11 T 118 11" fill="none" stroke="#fb7185" stroke-width="2.2" stroke-linecap="round"/>
          </svg>
        </span>`;
    }
    return `
      <span class="chalk-annot-wrap chalk-squiggle-wrap${drawnCls}" data-annot="${dataAttr}">
        <span class="chalk-annot-text">${safeText}</span>
        <svg class="chalk-squiggle-svg" viewBox="0 0 120 12" preserveAspectRatio="none">
          <path class="chalk-annot-path" pathLength="460" d="M2 7 Q 12 2, 22 7 T 42 7 T 62 7 T 82 7 T 102 7 T 118 7" fill="none" stroke="#facc15" stroke-width="3" stroke-linecap="round"/>
        </svg>
      </span>`;
  }

  function buildSquiggleHtml(highlightText, pending = false) {
    return wrapChalkAnnotation(highlightText, 'squiggle', pending);
  }

  function scanMultiChalkMarks(raw, step, stepIndex = 0) {
    const spans = [];
    const maxMarks = 1;
    const occupied = (s, e) => spans.some(it => !(e <= it.start || s >= it.end));
    const pushSpan = (target, style, sHint = -1) => {
      if (!target || spans.length >= maxMarks) return false;
      const clean = String(target).trim();
      if (clean.length < 1 || clean.length > 22) return false;
      const start = sHint >= 0 ? sHint : raw.indexOf(clean);
      if (start === -1) return false;
      const end = start + clean.length;
      if (occupied(start, end)) return false;
      const validStyle = VALID_CHALK_STYLES.has(style) ? style : 'highlight';
      spans.push({ start, end, text: clean, style: validStyle });
      return true;
    };

    if (Array.isArray(step.marks)) {
      step.marks.slice(0, 1).forEach((m) => {
        if (m && m.target) {
          pushSpan(m.target, m.style || 'highlight');
        }
      });
    }

    if (spans.length === 0 && step.markText && raw.indexOf(step.markText) !== -1) {
      const s = step.markStyle || (stepIndex % 2 === 0 ? 'circle' : 'highlight');
      pushSpan(step.markText, s);
    }

    if (spans.length >= maxMarks || !step.allowAutoFocus) {
      return spans.sort((a, b) => a.start - b.start);
    }

    // 1. 语义匹配四大专属手绘标注（珊瑚红双下划线 / 天蓝方框 / 黄色波浪线 / 黄色椭圆圈选）
    const avoid = step && step.avoidStyles instanceof Set ? step.avoidStyles : new Set();
    const candidates = [];

    const errKw = /(?:少加了?\s*\d+|多加了?\s*\d+|漏算[了]?|千万别漏[加算]?|不能直接减|别忘了?[^，。？！\s]{1,8}|缺[少漏]?了?\s*[A-Za-z\u4e00-\u9fa5]{1,6}|容易[写错忘混][^，。？！]{1,6}|原?错答[:：]?\s*[^\s，。？！]{2,12})/.exec(raw);
    if (errKw || step.type === 'bulletWarn') {
      const target = errKw ? errKw[0] : (raw.match(/[^\s，。？！：:]{2,12}/) || [])[0];
      if (target) candidates.push({ style: 'double', text: target, idx: errKw ? errKw.index : raw.indexOf(target), prio: step.type === 'bulletWarn' ? 4 : 3 });
    }

    const eqRegex = /(?:^|[^\+\-×÷/(?])\s*((?:(?:sin|cos|tan|cot|sec|csc)\s*[A-Za-z0-9°θ]+|[a-zA-Z]\([^)]{1,12}\)|[A-Za-z0-9π√?（）()]+(?:\s*[+\-×÷/]\s*[A-Za-z0-9π√?（）()]+)+)\s*=\s*[^，。！？,\s]{1,12})/g;
    const eqMatch = eqRegex.exec(raw);
    if (eqMatch && eqMatch[1]) {
      const eqCand = eqMatch[1].trim();
      const eqIdx = raw.indexOf(eqCand, eqMatch.index);
      const nearError = /(?:错误|错答|错在|写成|少加|多加|漏加|误算)/.test(raw.slice(Math.max(0, eqIdx - 8), eqIdx + eqCand.length + 10));
      candidates.push({ style: nearError ? 'double' : 'box', text: eqCand, idx: eqIdx, prio: 2 });
    }

    const methodKw = /(?:凑十法|破十法|平十法|借十法|进位加法|退位减法|整体换元法?|主系表结构|一般现在时|相同数位对齐|乘法分配律|加法交换律|减法互逆|单数\s*be\s*动词|be\s*动词|巧算思路)/i.exec(raw);
    if (methodKw) {
      candidates.push({ style: 'squiggle', text: methodKw[0], idx: methodKw.index, prio: 2 });
    }

    const circleKw = /(?:大数\s*\d+|小数\s*\d+|数字\s*\d+|个位上的?\s*\d+|十位上的?\s*\d+|主语\s*[A-Za-z“"']{1,10}|“[Aa]\s*cat”|“This”|“These”)/.exec(raw);
    if (circleKw) {
      candidates.push({ style: 'circle', text: circleKw[0], idx: circleKw.index, prio: 1 });
    }

    if (candidates.length) {
      candidates.sort((a, b) => {
        const aAvoid = avoid.has(a.style) ? 1 : 0;
        const bAvoid = avoid.has(b.style) ? 1 : 0;
        if (aAvoid !== bAvoid) return aAvoid - bAvoid;
        return b.prio - a.prio;
      });
      const chosen = candidates[0];
      pushSpan(chosen.text, chosen.style, chosen.idx);
      return spans.sort((a, b) => a.start - b.start);
    }

    return spans.sort((a, b) => a.start - b.start);
  }

  function formatAnnotatedChalkText(step, stepIndex = 0, pending = true) {
    const raw = String((typeof step === 'string' ? step : step && step.text) || '');
    if (!raw) return '';

    const tokenRe = /\{\{([a-zA-Z]+):([^}]+)\}\}/g;
    if (tokenRe.test(raw)) {
      tokenRe.lastIndex = 0;
      let out = '';
      let lastIdx = 0;
      let usedTokens = 0;
      let m;
      while ((m = tokenRe.exec(raw)) !== null) {
        if (m.index > lastIdx) {
          out += formatPlainChalkSegment(raw.slice(lastIdx, m.index));
        }
        const style = VALID_CHALK_STYLES.has(m[1]) ? m[1] : 'highlight';
        if (usedTokens < 1 && !(typeof step === 'object' && step.skipInlineMarks) && m[2].trim().length <= 16) {
          out += wrapChalkAnnotation(m[2], style, pending);
          usedTokens += 1;
        } else {
          out += formatPlainChalkSegment(m[2]);
        }
        lastIdx = tokenRe.lastIndex;
      }
      if (lastIdx < raw.length) {
        out += formatPlainChalkSegment(raw.slice(lastIdx));
      }
      return out;
    }

    if (typeof step === 'object' && step && step.skipInlineMarks) {
      return formatPlainChalkSegment(raw);
    }

    const spans = scanMultiChalkMarks(raw, typeof step === 'object' ? step : {}, stepIndex);
    if (!spans.length) return formatPlainChalkSegment(raw);

    let out = '';
    let cursor = 0;
    for (const sp of spans) {
      if (sp.start > cursor) {
        out += formatPlainChalkSegment(raw.slice(cursor, sp.start));
      }
      out += wrapChalkAnnotation(sp.text, sp.style, pending);
      cursor = sp.end;
    }
    if (cursor < raw.length) {
      out += formatPlainChalkSegment(raw.slice(cursor));
    }
    return out;
  }

  function triggerChalkAnnotationsInEl(el) {
    if (!el) return;
    const targets = [];
    if (el.matches && el.matches('[data-annot="pending"]')) {
      targets.push(el);
    }
    el.querySelectorAll('[data-annot="pending"]').forEach(node => {
      if (node !== el) targets.push(node);
    });
    targets.forEach((w, idx) => {
      w.setAttribute('data-annot', 'drawn');
      const tid = setTimeout(() => {
        w.classList.add('chalk-drawn');
      }, idx * 140);
      state.v1StepTimers.push(tid);
    });
  }

  function setSingleSubtitleSentence(text) {
    const box = $('v1-subtitle-box');
    if (!box) return;
    const clean = String(text || '').trim();
    if (!clean) {
      box.textContent = '';
      box.classList.add('is-hidden');
      box.classList.remove('sub-pop');
      return;
    }
    box.classList.remove('is-hidden');
    box.textContent = clean;
    box.classList.remove('sub-pop');
    void box.offsetWidth;
    box.classList.add('sub-pop');
  }

  function splitSpeechToSingleSentences(text) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const primary = clean
      .split(/(?<=[。！？；!?])\s*/)
      .map(s => s.trim())
      .filter(Boolean);

    const result = [];
    for (const seg of primary) {
      if (seg.length <= 48) {
        result.push(seg);
        continue;
      }
      // 长句按逗号/冒号自然断成单句字幕，保持完整表达同时避免生硬剁碎
      const parts = seg.split(/(?<=[，,：:])\s*/).filter(Boolean);
      let buf = '';
      for (const p of parts) {
        if (!buf) {
          buf = p;
        } else if ((buf + p).length <= 44) {
          buf += p;
        } else {
          result.push(buf);
          buf = p;
        }
      }
      if (buf) result.push(buf);
    }
    return result.length ? result : [clean];
  }

  function buildCleanPresetSmallBoardSteps(q) {
    if (!q || !q.handRaiseBoard) return [];
    const hr = q.handRaiseBoard;
    const out = [];
    const bullets = Array.isArray(hr.bullets) ? hr.bullets : [];
    const midIdx = bullets.length >= 2 ? 1 : 0;
    bullets.forEach((b, idx) => {
      const prefix = String(b.text || '');
      const hi = String(b.highlight || '').trim();
      const useMark = idx === midIdx && hi.length <= 14;
      const st = VALID_CHALK_STYLES.has(b.markStyle) ? b.markStyle : 'highlight';
      out.push({
        type: 'bullet',
        text: useMark ? `${prefix}{{${st}:${hi}}}` : `${prefix}${hi}`,
        skipInlineMarks: !useMark
      });
    });
    if (hr.promptQuestion) {
      out.push({ type: 'question', text: hr.promptQuestion });
    }
    return out;
  }

  function writeStepsToSmallChalkboard(q, rawSteps, opts = {}) {
    const bulletsEl = $('hr-board-bullets');
    if (!bulletsEl) return;
    if (opts.reset) bulletsEl.innerHTML = '';

    const normalized = (Array.isArray(rawSteps) ? rawSteps : [])
      .filter(s => s && s.type !== 'decompose' && s.type !== 'flowDiagram')
      .map(s => Object.assign({}, s));
    const isOpeningBoard = !bulletsEl.querySelector('.chalk-bullet, .chalk-bullet-warn, .chalk-bullet-check');
    const finalSteps = enrichChalkSteps(q || {}, normalized, {
      isInitial: isOpeningBoard,
      compact: true,
      existingDom: bulletsEl
    });

    const baseIdx = bulletsEl.querySelectorAll('.chalk-line').length;
    finalSteps.forEach((step, idx) => {
      bulletsEl.insertAdjacentHTML('beforeend', renderChalkStepHtml(step, baseIdx + idx, { pendingAnnot: true }));
    });
    triggerChalkAnnotationsInEl(bulletsEl);
    bulletsEl.scrollTop = bulletsEl.scrollHeight;

    const qStep = finalSteps.slice().reverse().find(s => s && s.type === 'question' && s.text);
    const nextPrompt = String(opts.followUpQuestion || (qStep && stripChalkMarkup(qStep.text)) || '').trim();
    if (nextPrompt) {
      state.hrCurrentPrompt = nextPrompt;
    }

    const promptEl = $('hr-prompt-question');
    if (promptEl) {
      if (qStep || !nextPrompt) {
        promptEl.textContent = '';
        promptEl.style.display = 'none';
      } else {
        promptEl.textContent = nextPrompt;
        promptEl.style.display = 'block';
      }
    }
  }

  async function openSmallChalkboardWithAI({ source = 'handraise', question, userQuery = '', circledRegion = null } = {}) {
    const q = question || getActiveQuestion();
    if (!q) return;
    const token = ++state.hrSessionToken;
    state.hrCurrentPrompt = '';

    const isCircle = source === 'circle_ask';
    $('hr-board-title').textContent = isCircle
      ? `圈问伴学小黑板${circledRegion && circledRegion.hintLabel ? ' · ' + circledRegion.hintLabel : ''}`
      : ((q.handRaiseBoard && q.handRaiseBoard.title) || `${q.label || '当前题目'} · 伴学小黑板`);

    const cropThumb = $('hr-circle-crop');
    if (cropThumb) {
      if (isCircle && circledRegion && circledRegion.cropDataUrl) {
        cropThumb.src = circledRegion.cropDataUrl;
        cropThumb.classList.add('visible');
      } else {
        cropThumb.classList.remove('visible');
        cropThumb.removeAttribute('src');
      }
    }

    const bulletsEl = $('hr-board-bullets');
    if (bulletsEl) bulletsEl.innerHTML = '';

    stopCompanionListening();
    stopSpeak();

    const seedSteps = isCircle
      ? [{ type: 'kv', label: '圈选提问：', value: userQuery || `请问 ${q.label || '这里'} 怎么理解？` }]
      : [{ type: 'kv', label: '题目：', value: q.label || q.studentAnswer || '当前题目' }];
    writeStepsToSmallChalkboard(q, seedSteps, { reset: true });

    if (bulletsEl) {
      bulletsEl.insertAdjacentHTML('beforeend', `<div class="chalk-line" id="hr-inline-thinking" style="font-size:21px;line-height:34px;color:#cbd5e1;">${isCircle ? 'AI老师正在查看你圈出的部分并在小黑板板书...' : 'AI老师正在伴学小黑板为你板书思路...'}</div>`);
      bulletsEl.scrollTop = bulletsEl.scrollHeight;
    }

    let effectiveRegion = circledRegion || null;
    if (!effectiveRegion && state.sample && state.sample.pageDataUrl && q.box) {
      try {
        const cropUrl = await window.HomeworkEngine.cropImageRegion(state.sample.pageDataUrl, q.box);
        if (cropUrl) {
          effectiveRegion = { isQuestionCrop: true, hintLabel: q.label, cropDataUrl: cropUrl };
        }
      } catch (e) {}
    }

    if (token !== state.hrSessionToken || !state.handRaiseBoardOpen) return;

    const res = await window.HomeworkEngine.generateHomeworkStepFeedback({
      mode: isCircle ? 'circle_ask' : 'handraise_open',
      question: q,
      studentReply: userQuery || '',
      circledRegion: effectiveRegion,
      conversationKey: `hw_smallboard_${q.id}`
    });

    if (token !== state.hrSessionToken || !state.handRaiseBoardOpen) return;
    const thinkingEl = $('hr-inline-thinking');
    if (thinkingEl) thinkingEl.remove();

    const stepsToWrite = (res && Array.isArray(res.chalkSteps) && res.chalkSteps.length)
      ? res.chalkSteps
      : buildCleanPresetSmallBoardSteps(q);
    writeStepsToSmallChalkboard(q, stepsToWrite, {
      reset: false,
      followUpQuestion: res && res.followUpQuestion
    });

    const speechReply = (res && res.speechReply) || (q.handRaiseBoard && (q.handRaiseBoard.title + '，' + q.handRaiseBoard.promptQuestion)) || '我们顺着小黑板上的步骤一起来看一看吧！';
    speakText(speechReply, {
      mutedDelay: 900,
      onEnd: () => {
        if (token !== state.hrSessionToken || !state.handRaiseBoardOpen || !state.companionActive) return;
        startCompanionListening({ mode: 'smallboard' });
      }
    });
  }

  function renderHandRaiseBoard() {
    openSmallChalkboardWithAI({ source: 'handraise', question: getActiveQuestion() });
  }

  /* ==================== 伴学模式 (点击头像进入伴学；点击圈问→画圈→圈完后才出现收音中) ==================== */
  function hidePendingCircleHighlight() {
    state.pendingCircleRegion = null;
    const boxEl = $('pending-circle-box');
    if (boxEl) boxEl.classList.remove('visible');
  }

  function showPendingCircleHighlight(normBox) {
    const boxEl = $('pending-circle-box');
    if (!boxEl || !normBox) return;
    boxEl.style.left = (normBox.x * 100) + '%';
    boxEl.style.top = (normBox.y * 100) + '%';
    boxEl.style.width = (normBox.w * 100) + '%';
    boxEl.style.height = (normBox.h * 100) + '%';
    boxEl.classList.add('visible');
  }

  function clearCompanionTimers() {
    if (state.companionRetryTimer) {
      clearTimeout(state.companionRetryTimer);
      state.companionRetryTimer = null;
    }
  }

  function hasValidCompanionVoice(txt) {
    const cleaned = String(txt || '').replace(/[\[\(（【][^\]\)）】]{1,20}[\]\)）】]/g, '').trim();
    return /[\u4e00-\u9fa5A-Za-z0-9]/.test(cleaned);
  }

  function stopCompanionListening() {
    clearCompanionTimers();
    state.companionListening = false;
    state.companionManualSubmitting = false;
    state.companionSpeechBuffer = '';
    const vr = $('view-result');
    if (vr) vr.classList.remove('companion-listening');
    const lbl = $('comp-listen-label');
    if (lbl) lbl.textContent = '收音中，点击可提交';
    stopVoiceRec(false);
    hidePendingCircleHighlight();
  }

  function scheduleCompanionRearm(delayMs = 350) {
    clearCompanionTimers();
    state.companionRetryTimer = setTimeout(() => {
      if (state.companionListening && !state.companionManualSubmitting) {
        startCompanionBackgroundRec();
      }
    }, delayMs);
  }

  async function startCompanionBackgroundRec() {
    clearCompanionTimers();
    state.companionSpeechBuffer = '';
    const lbl = $('comp-listen-label');
    if (lbl) lbl.textContent = '收音中，点击可提交';
    await stopVoiceRec(false);
    if (!state.companionListening) return;

    if (window.AiBridge && typeof window.AiBridge.createRecorder === 'function') {
      const rec = window.AiBridge.createRecorder({
        continuous: false,
        waitForVoice: true,
        minVoicedFrames: 2,
        silenceMs: 1650,
        maxWaitMs: 120000,
        maxSpeechMs: 26000,
        onInterim: (txt) => {
          const clean = String(txt || '').trim();
          if (hasValidCompanionVoice(clean)) {
            state.companionSpeechBuffer = clean;
          }
        },
        onResult: (finalTxt) => {
          if (state.activeRec === rec) state.activeRec = null;
          if (!state.companionListening || state.companionManualSubmitting) return;
          const clean = String(finalTxt || state.companionSpeechBuffer || '').trim();
          if (!hasValidCompanionVoice(clean)) {
            scheduleCompanionRearm(320);
            return;
          }
          if (state.companionListenMode === 'smallboard') {
            stopCompanionListening();
            submitHandRaiseAnswer(clean);
          } else {
            commitCompanionCircleQuestion(clean);
          }
        },
        onIdleTimeout: () => {
          if (state.activeRec === rec) state.activeRec = null;
          if (state.companionListening && !state.companionManualSubmitting) {
            scheduleCompanionRearm(400);
          }
        },
        onError: (code) => {
          if (state.activeRec === rec) state.activeRec = null;
          if (!state.companionListening || state.companionManualSubmitting) return;
          if (code === 'permission-denied' || code === 'unsupported') return;
          scheduleCompanionRearm(500);
        }
      });
      state.activeRec = rec;
      await rec.start();
      return;
    }

    if (!SpeechRec || IS_FILE_PROTOCOL) return;
    try {
      const rec = new SpeechRec();
      rec.lang = 'zh-CN';
      rec.interimResults = true;
      rec.continuous = false;
      rec.onresult = (ev) => {
        if (!state.companionListening) return;
        let txt = '';
        for (let i = 0; i < ev.results.length; i++) {
          txt += ev.results[i][0].transcript;
        }
        const clean = txt.trim();
        if (hasValidCompanionVoice(clean)) state.companionSpeechBuffer = clean;
        const lastRes = ev.results[ev.results.length - 1];
        if (lastRes && lastRes.isFinal && hasValidCompanionVoice(clean) && !state.companionManualSubmitting) {
          if (state.companionListenMode === 'smallboard') {
            stopCompanionListening();
            submitHandRaiseAnswer(clean);
          } else {
            commitCompanionCircleQuestion(clean);
          }
        }
      };
      rec.onerror = () => { state.activeRec = null; };
      rec.onend = () => { state.activeRec = null; };
      state.activeRec = rec;
      rec.start();
    } catch (e) {}
  }

  function startCompanionListening(opts = {}) {
    if (!state.companionActive) enterCompanionMode();
    hideToast();
    state.companionListenMode = opts.mode || (state.handRaiseBoardOpen ? 'smallboard' : 'circle');
    state.companionListening = true;
    state.companionManualSubmitting = false;
    $('view-result').classList.add('companion-listening');
    startCompanionBackgroundRec();
  }

  function enterCompanionMode() {
    if (state.companionActive) return;
    state.companionActive = true;
    state.companionListening = false;
    $('view-result').classList.add('companion-mode');
  }

  function exitCompanionMode() {
    state.companionActive = false;
    state.handRaiseBoardOpen = false;
    state.hrSessionToken++;
    state.hrCurrentPrompt = '';
    state.lastCircleRegion = null;
    stopCompanionListening();
    stopSpeak();
    $('view-result').classList.remove('companion-mode');
    $('handraise-chalkboard').classList.remove('open');
    const cropThumb = $('hr-circle-crop');
    if (cropThumb) {
      cropThumb.classList.remove('visible');
      cropThumb.removeAttribute('src');
    }
    $('btn-reopen-board').style.display = 'none';
    $('btn-hand-raise').classList.remove('active');
    $('btn-circle-ask').classList.remove('active');
    if (state.circleMode) toggleCircleMode(true);
  }

  function commitCompanionCircleQuestion(voiceQuery) {
    const q = getActiveQuestion();
    const pendingCircle = state.pendingCircleRegion;
    const hintLabel = (pendingCircle && pendingCircle.hintLabel) || (q && q.label) || '这一步';
    const fallbackText = pendingCircle
      ? `老师，我圈出来的这部分（${hintLabel}）不太明白，可以讲一下吗？`
      : (q && q.id === 'q1'
          ? '老师这道题怎么做?'
          : `老师，${hintLabel}的解题步骤可以再讲一遍吗？`);
    const cleanVoice = String(voiceQuery || '').trim();
    const query = !hasValidCompanionVoice(cleanVoice) ? fallbackText : cleanVoice;

    stopCompanionListening();
    $('btn-circle-ask').classList.remove('active');
    if (!state.companionActive) enterCompanionMode();
    state.lastCircleRegion = pendingCircle || null;
    state.handRaiseBoardOpen = true;
    $('btn-hand-raise').classList.add('active');
    $('handraise-chalkboard').classList.add('open');
    $('btn-reopen-board').style.display = 'none';

    openSmallChalkboardWithAI({
      source: 'circle_ask',
      question: q,
      userQuery: query,
      circledRegion: pendingCircle || null
    });
  }

  async function submitCompanionBottomVoice() {
    if (!state.companionListening) return;
    state.companionManualSubmitting = true;
    $('comp-listen-label').textContent = '正在发送提问...';
    await stopVoiceRec(true);
    const captured = (state.companionSpeechBuffer || '').trim();
    if (state.companionListenMode === 'smallboard') {
      const val = hasValidCompanionVoice(captured) ? captured : '请老师再提示一步';
      stopCompanionListening();
      submitHandRaiseAnswer(val);
    } else {
      commitCompanionCircleQuestion(captured);
    }
  }

  function toggleHandRaiseMode(forceOff) {
    if (forceOff) {
      exitCompanionMode();
      return;
    }
    if (!state.companionActive) enterCompanionMode();
    const nextBoard = !state.handRaiseBoardOpen;
    state.handRaiseBoardOpen = nextBoard;
    $('btn-hand-raise').classList.toggle('active', nextBoard);
    $('handraise-chalkboard').classList.toggle('open', nextBoard);
    $('btn-reopen-board').style.display = 'none';

    if (nextBoard) {
      stopCompanionListening();
      state.lastCircleRegion = null;
      if (state.circleMode) toggleCircleMode(true);
      openSmallChalkboardWithAI({ source: 'handraise', question: getActiveQuestion() });
    } else {
      state.hrSessionToken++;
      stopCompanionListening();
      stopSpeak();
    }
  }

  async function submitHandRaiseAnswer(text) {
    const q = getActiveQuestion();
    if (!q) return;
    const val = String(text || '').trim();
    if (!val) return;
    const token = ++state.hrSessionToken;

    stopCompanionListening();
    stopSpeak();

    const oldThinking = $('hr-inline-thinking');
    if (oldThinking) oldThinking.remove();

    writeStepsToSmallChalkboard(q, [{ type: 'kv', label: '你的回答：', value: val }], { reset: false });

    const bulletsEl = $('hr-board-bullets');
    if (bulletsEl) {
      bulletsEl.insertAdjacentHTML('beforeend', '<div class="chalk-line" id="hr-inline-thinking" style="font-size:21px;line-height:34px;color:#cbd5e1;">AI老师正在点评并在小黑板继续板书...</div>');
      bulletsEl.scrollTop = bulletsEl.scrollHeight;
    }

    const res = await window.HomeworkEngine.generateHomeworkStepFeedback({
      mode: 'handraise',
      question: q,
      studentReply: val,
      circledRegion: state.lastCircleRegion || null,
      currentPrompt: state.hrCurrentPrompt,
      conversationKey: `hw_smallboard_${q.id}`
    });
    if (token !== state.hrSessionToken || !state.handRaiseBoardOpen) return;

    const thinkingEl = $('hr-inline-thinking');
    if (thinkingEl) thinkingEl.remove();

    const reply = (res && res.speechReply) || (q.handRaiseBoard && q.handRaiseBoard.followUpReply) || '思路非常棒！顺着小黑板这一步我们继续往下看。';
    const stepsToWrite = (res && Array.isArray(res.chalkSteps) && res.chalkSteps.length)
      ? res.chalkSteps
      : [
          { type: 'bullet', text: reply },
          { type: 'question', text: (res && res.followUpQuestion) || '顺着这一步，你能算出下一步的结果吗？' }
        ];
    writeStepsToSmallChalkboard(q, stepsToWrite, {
      reset: false,
      followUpQuestion: res && res.followUpQuestion
    });
    speakText(reply, {
      mutedDelay: 900,
      onEnd: () => {
        if (token !== state.hrSessionToken || !state.handRaiseBoardOpen || !state.companionActive) return;
        startCompanionListening({ mode: 'smallboard' });
      }
    });
  }

  /* ==================== 圈问功能 (点击圈问→画圈→圈完后出现收音中→自动打开小黑板板书) ==================== */
  function toggleCircleMode(forceOff, opts = {}) {
    const next = forceOff ? false : !state.circleMode;
    state.circleMode = next;
    if (next && !state.companionActive) enterCompanionMode();
    $('btn-circle-ask').classList.toggle('active', next || Boolean(opts.keepPending));
    $('circle-ask-canvas').classList.toggle('active', next);
    $('circle-guide-banner').classList.toggle('active', next);
    if (next) {
      stopCompanionListening();
      if (state.handRaiseBoardOpen) {
        state.handRaiseBoardOpen = false;
        $('handraise-chalkboard').classList.remove('open');
        $('btn-hand-raise').classList.remove('active');
      }
      resizeCircleCanvas();
      showToast('请在左侧题目区域画一个圈，圈完即可语音提问', 2200);
    } else if (!opts.keepPending) {
      stopCompanionListening();
    }
  }

  function resizeCircleCanvas() {
    const wrap = $('paper-canvas-wrap');
    const canvas = $('circle-ask-canvas');
    if (!wrap || !canvas) return;
    const rect = wrap.getBoundingClientRect();
    canvas.width = Math.max(100, Math.round(rect.width));
    canvas.height = Math.max(100, Math.round(rect.height));
  }

  function setupCircleCanvasDrawing() {
    const canvas = $('circle-ask-canvas');
    const ctx = canvas.getContext('2d');
    let drawing = false;
    let points = [];

    function getCanvasPt(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * canvas.width,
        y: ((e.clientY - rect.top) / rect.height) * canvas.height
      };
    }

    canvas.addEventListener('pointerdown', (e) => {
      if (!state.circleMode) return;
      drawing = true;
      points = [getCanvasPt(e)];
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!drawing || !state.circleMode) return;
      const pt = getCanvasPt(e);
      points.push(pt);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.beginPath();
      points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(56, 189, 248, 0.7)';
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.restore();
    });

    async function finishStroke() {
      if (!drawing) return;
      drawing = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (points.length < 4) return;

      let minX = canvas.width, minY = canvas.height, maxX = 0, maxY = 0;
      points.forEach(p => {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      });

      const normBox = {
        x: Math.max(0, minX / canvas.width - 0.02),
        y: Math.max(0, minY / canvas.height - 0.02),
        w: Math.max(0.14, Math.min(1, (maxX - minX) / canvas.width + 0.04)),
        h: Math.max(0.06, Math.min(1, (maxY - minY) / canvas.height + 0.04))
      };

      const cx = normBox.x + normBox.w / 2;
      const cy = normBox.y + normBox.h / 2;

      // 匹配离画圈中心最近的题目
      let matched = getActiveQuestion();
      let bestDist = Infinity;
      (state.sample.questions || []).forEach(q => {
        const qx = q.box.x + q.box.w / 2;
        const qy = q.box.y + q.box.h / 2;
        const d = Math.hypot(cx - qx, cy - qy);
        if (d < bestDist) {
          bestDist = d;
          matched = q;
        }
      });

      toggleCircleMode(true, { keepPending: true });
      if (matched && matched.id !== state.currentQuestionId) {
        selectQuestion(matched.id);
      }
      const cropDataUrl = await window.HomeworkEngine.cropImageRegion(state.sample.pageDataUrl, normBox);
      state.pendingCircleRegion = {
        hintLabel: matched ? matched.label : '框选区域',
        normBox,
        cropDataUrl
      };
      showPendingCircleHighlight(normBox);
      startCompanionListening();
    }

    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);
  }

  /* ==================== 3. 1V1 深度讲解课堂逻辑 ==================== */
  const V1_IDLE_WAIT_MS = 120000;

  function hasValidStudentVoice(text) {
    const cleaned = String(text || '').replace(/[\[\(（【][^\]\)）】]{1,20}[\]\)）】]/g, '').trim();
    return /[\u4e00-\u9fa5A-Za-z0-9]/.test(cleaned);
  }

  function clearV1ListenTimers() {
    if (state.v1IdleTimer) {
      clearTimeout(state.v1IdleTimer);
      state.v1IdleTimer = null;
    }
    if (state.v1RetryTimer) {
      clearTimeout(state.v1RetryTimer);
      state.v1RetryTimer = null;
    }
    state.v1IdleDeadline = 0;
  }

  function clearV1Timers() {
    state.v1LecturePlayId++;
    if (state.v1IntroTimer) {
      clearTimeout(state.v1IntroTimer);
      state.v1IntroTimer = null;
    }
    clearV1ListenTimers();
    state.v1StepTimers.forEach(t => clearTimeout(t));
    state.v1StepTimers = [];
  }

  function stripHeadingBrackets(raw) {
    return String(raw || '').replace(/^[【\[]\s*|\s*[】\]]$/g, '').trim() || String(raw || '');
  }

  function renderDecomposeDiagramHtml(step, pending = true) {
    const dataAttr = pending ? 'pending' : 'drawn';
    const drawnCls = pending ? '' : ' chalk-drawn';
    const aNum = (step.branchA && step.branchA.num) || '10';
    const aTag = (step.branchA && step.branchA.tag) || '保留部分';
    const aStyle = (step.branchA && step.branchA.style) || 'box';
    const bNum = (step.branchB && step.branchB.num) || '8';
    const bTag = (step.branchB && step.branchB.tag) || '先算部分';
    const bStyle = (step.branchB && step.branchB.style) || 'circle';
    const reveal = step.revealResult !== false;
    const resText = step.resultText || '?';

    return `
      <div class="chalk-line chalk-diagram-card${drawnCls}" data-annot="${dataAttr}">
        <div class="chalk-diagram-head">
          <span class="chalk-diagram-badge">${escapeHtml(step.badge || '✎ 拆数连线图解')}</span>
          ${step.subBadge ? `<span class="chalk-diagram-sub">${escapeHtml(step.subBadge)}</span>` : ''}
        </div>
        <div class="chalk-bond-layout">
          <div class="chalk-bond-graph" style="align-items:center;">
            <span class="chalk-bond-node src">${escapeHtml(step.splitSource || step.exprLeft || '')}</span>
            <svg class="chalk-bond-svg-wrap" viewBox="0 0 240 56" style="width:240px;height:56px;">
              <path class="chalk-annot-path" pathLength="460" d="M120 4 Q 84 22, 46 50 M42 40 L45 51 L56 47" fill="none" stroke="#38bdf8" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
              <path class="chalk-annot-path" pathLength="460" d="M120 4 Q 156 22, 194 50 M184 47 L195 51 L198 40" fill="none" stroke="#facc15" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <div class="chalk-bond-children" style="width:240px;justify-content:space-between;gap:12px;">
              <div class="chalk-bond-leaf">
                <span class="chalk-bond-node peer" style="height:34px;min-width:44px;font-size:21px;">${escapeHtml(aNum)}</span>
                <span class="chalk-bond-leaf-tag">${escapeHtml(aTag)}</span>
              </div>
              <div class="chalk-bond-leaf">
                <span class="chalk-bond-node peer" style="height:34px;min-width:44px;font-size:21px;border-color:rgba(250,204,21,0.75);color:#fde047;">${escapeHtml(bNum)}</span>
                <span class="chalk-bond-leaf-tag">${escapeHtml(bTag)}</span>
              </div>
            </div>
          </div>

          <svg width="54" height="44" viewBox="0 0 54 44" style="flex-shrink:0;">
            <path class="chalk-annot-path" pathLength="460" d="M4 30 Q 26 8, 48 22 M40 16 L49 22 L42 29" fill="none" stroke="#4ade80" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>

          <div class="chalk-bond-bridge">
            <div class="chalk-bond-eq-row" style="font-size:26px;line-height:36px;">
              <span class="chalk-bond-node peer" style="height:36px;font-size:23px;">${escapeHtml(step.exprLeft || '')}</span>
              <span>${escapeHtml(step.op || '')}</span>
              <span class="chalk-bond-node peer" style="height:36px;font-size:23px;">${escapeHtml(step.exprRight || '')}</span>
              <span>=</span>
              <span class="chalk-bond-node ${reveal ? 'ans' : 'unk'}" style="height:36px;font-size:23px;">${escapeHtml(resText)}${reveal ? ' ✓' : ''}</span>
            </div>
            ${step.combineText ? `<div class="chalk-bond-step-row"><span>① 先算：</span><span style="color:#fde68a;font-weight:700;">${escapeHtml(step.combineText)}</span></div>` : ''}
            ${step.finalText ? `<div class="chalk-bond-step-row"><span>② 再算：</span>${reveal ? wrapChalkAnnotation(step.finalText, 'highlight', pending) : `<span style="color:#e2e8f0;font-weight:600;">${escapeHtml(step.finalText)}</span>`}</div>` : ''}
          </div>
        </div>
      </div>`;
  }

  function renderFlowDiagramHtml(step, pending = true) {
    const dataAttr = pending ? 'pending' : 'drawn';
    const drawnCls = pending ? '' : ' chalk-drawn';
    const nodes = Array.isArray(step.nodes) ? step.nodes : [];
    const flowHtml = nodes.map((nd, idx) => {
      const nodeEl = `
        <div class="chalk-bond-leaf" style="align-items:flex-start;">
          ${nd.title ? `<span class="chalk-bond-leaf-tag" style="color:#93c5fd;">${escapeHtml(nd.title)}</span>` : ''}
          ${wrapChalkAnnotation(nd.expr || nd.text || '', nd.style || (idx === nodes.length - 1 ? 'cloud' : (idx % 2 === 0 ? 'box' : 'circle')), pending)}
        </div>`;
      if (idx === nodes.length - 1) return nodeEl;
      return nodeEl + `
        <div class="chalk-flow-arrow">
          ${nd.arrowLabel ? `<span>${escapeHtml(nd.arrowLabel)}</span>` : ''}
          <svg width="64" height="22" viewBox="0 0 64 22">
            <path class="chalk-annot-path" pathLength="460" d="M2 11 Q 32 7, 58 11 M50 5 L59 11 L50 17" fill="none" stroke="#fde047" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>`;
    }).join('');

    return `
      <div class="chalk-line chalk-diagram-card${drawnCls}" data-annot="${dataAttr}">
        <div class="chalk-diagram-head">
          <span class="chalk-diagram-badge">${escapeHtml(step.badge || '✎ 思路推导路径图')}</span>
          ${step.subBadge ? `<span class="chalk-diagram-sub">${escapeHtml(step.subBadge)}</span>` : ''}
        </div>
        <div class="chalk-flow-row">${flowHtml}</div>
      </div>`;
  }

  function renderChalkStepHtml(step, stepIndex = 0, options = {}) {
    const pending = options.pendingAnnot !== false;
    const dataAttr = pending ? 'pending' : 'drawn';
    const drawnCls = pending ? '' : ' chalk-drawn';

    if (step.type === 'kv') {
      const valText = String(step.value || '').trim();
      const allowUnderline = Boolean(step.underline) && valText.length <= 18 && !/[，。？！；]/.test(valText);
      const valHtml = allowUnderline
        ? wrapChalkAnnotation(step.value, step.markStyle || 'highlight', pending)
        : formatPlainChalkSegment(step.value);
      const badgeHtml = step.badge
        ? `<span class="chalk-kv-badge">${escapeHtml(step.badge)}</span>`
        : '';
      return `
        <div class="chalk-line chalk-kv-row">
          <span class="chalk-kv-label">${escapeHtml(step.label)}</span>
          ${valHtml}
          ${badgeHtml}
        </div>`;
    }

    if (step.type === 'heading') {
      const underlineSvg = step.showUnderline === true
        ? `<svg class="chalk-heading-line-svg" viewBox="0 0 240 10" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M2 6 Q 120 4, 238 6" fill="none" stroke="rgba(56,189,248,0.65)" stroke-width="2" stroke-linecap="round"/>
          </svg>`
        : '';
      return `
        <div class="chalk-line chalk-heading${drawnCls}" data-annot="${dataAttr}">
          <div class="chalk-heading-inner">${escapeHtml(stripHeadingBrackets(step.text))}</div>
          ${underlineSvg}
        </div>`;
    }

    if (step.type === 'compare') {
      const rightStyled = step.revealRight
        ? `<span style="color:#86efac;font-weight:700;">${escapeHtml(step.rightLabel || '')} ✓</span>`
        : `<span style="color:#fef08a;font-weight:700;">${escapeHtml(step.rightLabel || '按步骤核对')}</span>`;
      return `
        <div class="chalk-line chalk-compare-card">
          <div class="chalk-compare-side">
            <span class="chalk-mini-label wrong">错答</span>
            <span style="color:#fda4af;text-decoration:line-through;">${escapeHtml(step.wrongLabel || '')}</span>
            ${step.reasonTag ? `<span class="chalk-reason-chip">${escapeHtml(step.reasonTag)}</span>` : ''}
          </div>
          <span class="chalk-plain-arrow" aria-hidden="true">→</span>
          <div class="chalk-compare-side">
            <span class="chalk-mini-label ${step.revealRight ? 'right' : 'hint'}">${step.revealRight ? '正解' : '目标'}</span>
            ${rightStyled}
          </div>
        </div>`;
    }

    if (step.type === 'decompose') {
      return renderDecomposeDiagramHtml(step, pending);
    }

    if (step.type === 'flowDiagram') {
      return renderFlowDiagramHtml(step, pending);
    }

    if (step.type === 'callout') {
      const toneCls = step.tone === 'mint' ? ' mint' : (step.tone === 'rose' ? ' rose' : '');
      return `
        <div class="chalk-line chalk-callout-card${toneCls}">
          ${step.badge ? `<span class="chalk-callout-badge">${escapeHtml(step.badge)}</span>` : ''}
          <div>${formatAnnotatedChalkText(step, stepIndex, pending)}</div>
        </div>`;
    }

    if (step.type === 'bullet' || step.type === 'step') {
      const asideHtml = step.aside
        ? ` <span class="chalk-aside-note">↖ ${escapeHtml(step.aside)}</span>`
        : '';
      return `
        <div class="chalk-line chalk-bullet">
          <span class="chalk-plain-dot" aria-hidden="true">•</span>
          <div class="chalk-step-body">
            <span>${formatAnnotatedChalkText(step, stepIndex, pending)}</span>${asideHtml}
          </div>
        </div>`;
    }

    if (step.type === 'bulletWarn') {
      const asideHtml = step.aside
        ? ` <span class="chalk-aside-note" style="border-color:rgba(251,113,133,0.48);color:#fecdd3;">! ${escapeHtml(step.aside)}</span>`
        : '';
      return `
        <div class="chalk-line chalk-bullet-warn">
          <span class="chalk-plain-dot warn" aria-hidden="true">•</span>
          <div class="chalk-step-body">
            <span>${formatAnnotatedChalkText(step, stepIndex, pending)}</span>${asideHtml}
          </div>
        </div>`;
    }

    if (step.type === 'bulletCheck') {
      const asideHtml = step.aside
        ? ` <span class="chalk-aside-note" style="border-color:rgba(74,222,128,0.45);color:#bbf7d0;">✓ ${escapeHtml(step.aside)}</span>`
        : '';
      return `
        <div class="chalk-line chalk-bullet-check">
          <span class="chalk-plain-dot check" aria-hidden="true">•</span>
          <div class="chalk-step-body">
            <span>${formatAnnotatedChalkText(step, stepIndex, pending)}</span>${asideHtml}
          </div>
        </div>`;
    }

    if (step.type === 'bulletCircle') {
      return `
        <div class="chalk-line chalk-bullet">
          <span class="chalk-plain-dot" aria-hidden="true">•</span>
          <div class="chalk-step-body">
            <span>
              ${formatPlainChalkSegment(step.prefix)}
              ${wrapChalkAnnotation(step.circle, step.markStyle || 'circle', pending)}
            </span>
          </div>
        </div>`;
    }

    if (step.type === 'tag') {
      return `<div class="chalk-line chalk-plain-tag">${escapeHtml(step.text)}</div>`;
    }

    if (step.type === 'question') {
      const qHtml = formatAnnotatedChalkText(step, stepIndex, pending);
      return `
        <div class="chalk-line chalk-question-row">
          <span class="chalk-q-mark" aria-hidden="true">?</span>
          <span class="chalk-q-text">${qHtml}</span>
        </div>`;
    }

    return `<div class="chalk-line">${formatAnnotatedChalkText(step, stepIndex, pending)}</div>`;
  }

  function inferChalkAside(text, arith) {
    const t = String(text || '');
    if (/(分成|拆成|分解|拆出)/.test(t)) return '先把数拆清晰';
    if (/凑成?\s*10|凑十/.test(t)) return '大数凑十省力';
    if (/破十|不够减/.test(t)) return '向十位借来 10';
    if (/个位/.test(t) && arith && arith.op === '-') return '先算个位减法';
    if (/个位/.test(t) && arith && arith.op === '+') return '个位相加对齐';
    if (/十位不变/.test(t)) return '十位直接落下来';
    if (/整体换元|代换/.test(t)) return '新角 θ 确定范围';
    return '';
  }

  function stepListRevealsAnswer(steps, arith, question) {
    if (!arith && (!question || !question.correctAnswer)) return true;
    const expectedStr = arith ? String(arith.expected) : '';
    const rightAns = (question && question.correctAnswer) || '';
    return steps.some(s => {
      if (!s || s.type === 'compare' || s.type === 'kv') return false;
      const body = stripChalkMarkup(`${s.text || ''} ${s.circle || ''} ${s.value || ''}`);
      if (rightAns && body.indexOf(rightAns) !== -1) return true;
      if (expectedStr && new RegExp(`=\\s*${expectedStr.replace('.', '\\.')}(?:\\s|$|[✓✔，。！])`).test(body)) {
        return true;
      }
      return false;
    });
  }

  function isConciseWrongAnswer(rawText, question) {
    const clean = String(rawText || '').trim();
    if (!clean || clean.length > 24 || /[，。？！；]/.test(clean)) return false;
    if (question && clean === String(question.label || '').trim() && !/\d+\s*[+\-×÷=]\s*\d+/.test(clean)) {
      return false;
    }
    return true;
  }

  function enrichChalkSteps(question, rawSteps, options = {}) {
    const isInitial = options.isInitial !== false;
    const isCompact = Boolean(options.compact);
    const existingDom = options.existingDom || null;
    const steps = Array.isArray(rawSteps)
      ? rawSteps
          .map(s => Object.assign({}, s))
          .filter(s => s && (s.type !== 'compare' || isConciseWrongAnswer(s.wrongLabel, question)))
      : [];
    const cbSteps = (question && question.chalkboard && Array.isArray(question.chalkboard.initialSteps))
      ? question.chalkboard.initialSteps
      : [];

    const arith = (window.HomeworkEngine && typeof window.HomeworkEngine.evaluateArithmeticExpression === 'function')
      ? window.HomeworkEngine.evaluateArithmeticExpression((question && (question.studentAnswer || question.correctAnswer || question.label)) || '')
      : null;

    const revealsAnswer = isInitial
      ? stepListRevealsAnswer(steps, arith, question)
      : true;

    const domHasCompare = Boolean(existingDom && existingDom.querySelector('.chalk-compare-card'));
    const domHasDiagram = Boolean(existingDom && existingDom.querySelector('.chalk-diagram-card'));
    const domHasCallout = Boolean(existingDom && existingDom.querySelector('.chalk-callout-card'));
    const existingAsideCount = existingDom ? existingDom.querySelectorAll('.chalk-aside-note').length : 0;

    if (isInitial && !isCompact) {
      const stepsHaveCompare = steps.some(s => s.type === 'compare');
      const stepsHaveDiagram = steps.some(s => s.type === 'decompose' || s.type === 'flowDiagram');
      const stepsHaveCallout = steps.some(s => s.type === 'callout');

      // 1. 仅当存在明确且简短的错答表达式时才补充错答对比条
      if (question && !question.isCorrect && !domHasCompare && !stepsHaveCompare) {
        const presetCompare = cbSteps.find(s => s.type === 'compare');
        if (presetCompare && isConciseWrongAnswer(presetCompare.wrongLabel, question)) {
          steps.unshift(Object.assign({}, presetCompare, {
            revealRight: revealsAnswer,
            rightLabel: revealsAnswer ? (question.correctAnswer || presetCompare.rightLabel) : presetCompare.rightLabel
          }));
        } else if (arith && arith.hasStudentVal && isConciseWrongAnswer(question.studentAnswer || arith.studentAnswer, question)) {
          steps.unshift({
            type: 'compare',
            wrongLabel: question.studentAnswer || arith.studentAnswer,
            reasonTag: arith.diffHint || '待订正',
            rightLabel: revealsAnswer ? arith.correctAnswer : `${arith.a} ${arith.op} ${arith.b} = ?`,
            revealRight: revealsAnswer
          });
        }
      }

      // 2. 图解与口诀便签不在已有卡片上方盲目叠加，按需保留主图解或单张便签即可
      if (!domHasDiagram && !stepsHaveDiagram && !domHasCallout && !stepsHaveCallout && !steps.some(s => s.type === 'compare')) {
        const presetDiag = cbSteps.find(s => s.type === 'decompose' || s.type === 'flowDiagram');
        let diagToInsert = null;
        if (presetDiag) {
          diagToInsert = Object.assign({}, presetDiag);
          if (!revealsAnswer && diagToInsert.type === 'decompose') {
            diagToInsert.resultText = '?';
            diagToInsert.revealResult = false;
          }
        } else if (arith && arith.decomposeSpec) {
          diagToInsert = Object.assign({}, arith.decomposeSpec);
          if (!revealsAnswer) {
            diagToInsert.resultText = '?';
            diagToInsert.finalText = diagToInsert.finalText ? diagToInsert.finalText.replace(/=\s*\d+(?:\.\d+)?$/, '= ?') : '';
            diagToInsert.revealResult = false;
          }
        }
        if (diagToInsert) {
          const headingIdx = steps.findIndex(s => s.type === 'heading');
          if (headingIdx >= 0) steps.splice(headingIdx + 1, 0, diagToInsert);
          else steps.unshift(diagToInsert);
        }
      }

      const hasAnyVisualCard = steps.some(s => s.type === 'decompose' || s.type === 'flowDiagram' || s.type === 'compare' || s.type === 'callout');
      if (!domHasCallout && !hasAnyVisualCard) {
        const presetCallout = cbSteps.find(s => s.type === 'callout');
        if (presetCallout) {
          const qIdx = steps.findIndex(s => s.type === 'question' || s.type === 'tag');
          if (qIdx >= 0) steps.splice(qIdx, 0, Object.assign({}, presetCallout));
          else steps.push(Object.assign({}, presetCallout));
        }
      }
    }

    // 统一整块黑板的“当用则用、精准点睛”原则：全板累积内联重点标注上限为 4 处，单轮开场最多 2 处、追问最多 1 处（单行至多 1 处）
    const existingInlineCount = existingDom
      ? existingDom.querySelectorAll('.chalk-bullet .chalk-annot-wrap, .chalk-bullet-warn .chalk-annot-wrap, .chalk-bullet-check .chalk-annot-wrap, .chalk-callout-card .chalk-annot-wrap, .chalk-question-row .chalk-annot-wrap').length
      : 0;
    const existingMarkedTexts = new Set(
      Array.from((existingDom && existingDom.querySelectorAll('.chalk-annot-wrap .chalk-annot-text')) || [])
        .map(el => String(el.textContent || '').trim())
        .filter(Boolean)
    );
    const usedStyles = new Set();
    if (existingDom) {
      if (existingDom.querySelector('.chalk-squiggle-wrap')) usedStyles.add('squiggle');
      if (existingDom.querySelector('.chalk-oval-wrap')) usedStyles.add('circle');
      if (existingDom.querySelector('.chalk-box-wrap')) usedStyles.add('box');
      if (existingDom.querySelector('.chalk-double-wrap')) usedStyles.add('double');
    }

    const remainingGlobalInline = Math.max(0, 4 - existingInlineCount);
    const maxAsides = 0;
    const maxInlineAnnotSteps = Math.min(remainingGlobalInline, isInitial ? 2 : 1);
    let asideUsed = existingAsideCount;
    let inlineUsed = 0;
    let stepCounter = 0;

    return steps.map((s, stepIdx) => {
      const copy = Object.assign({}, s);
      if (copy.type === 'heading') {
        copy.showUnderline = copy.showUnderline === true;
        return copy;
      }

      if (copy.type === 'bullet' || copy.type === 'step') {
        if (!copy.stepNum) {
          stepCounter++;
          copy.stepNum = stepCounter;
        }
        if (copy.aside) {
          if (asideUsed >= maxAsides) copy.aside = '';
          else asideUsed += 1;
        }
        const cleanText = stripChalkMarkup(copy.text || '');
        if (arith && revealsAnswer && cleanText.indexOf(`= ${arith.expected}`) !== -1 && /合起来|结果|十位不变|再算/.test(cleanText)) {
          copy.type = 'bulletCheck';
        }
      } else if (copy.aside) {
        if (asideUsed >= maxAsides) copy.aside = '';
        else asideUsed += 1;
      }

      if (copy.type === 'bullet' || copy.type === 'step' || copy.type === 'bulletWarn' || copy.type === 'bulletCheck' || copy.type === 'callout' || copy.type === 'question') {
        const inlineMatch = /\{\{([a-zA-Z]+):([^}]+)\}\}/.exec(copy.text || '');
        const explicitStyle = inlineMatch ? inlineMatch[1] : (copy.markStyle || (Array.isArray(copy.marks) && copy.marks[0] && copy.marks[0].style) || '');
        const explicitTarget = (inlineMatch && inlineMatch[2]) || copy.markText || (Array.isArray(copy.marks) && copy.marks[0] && copy.marks[0].target) || '';
        const hasExplicit = Boolean(explicitTarget) && String(explicitTarget).trim().length <= 16;
        const alreadyMarkedSame = Boolean(explicitTarget && existingMarkedTexts.has(String(explicitTarget).trim()));

        if (inlineUsed < maxInlineAnnotSteps && !alreadyMarkedSame) {
          if (hasExplicit) {
            existingMarkedTexts.add(String(explicitTarget).trim());
            if (explicitStyle) usedStyles.add(explicitStyle);
            inlineUsed += 1;
          } else if (copy.type !== 'question') {
            const plain = stripChalkMarkup(copy.text || '');
            const avoidSnapshot = new Set(usedStyles);
            const semanticSpans = scanMultiChalkMarks(plain, {
              type: copy.type,
              allowAutoFocus: true,
              avoidStyles: avoidSnapshot
            }, stepIdx);
            const picked = semanticSpans.find(sp => !existingMarkedTexts.has(sp.text));
            if (picked) {
              copy.marks = [{ target: picked.text, style: picked.style }];
              existingMarkedTexts.add(picked.text);
              usedStyles.add(picked.style);
              inlineUsed += 1;
            } else {
              copy.skipInlineMarks = true;
            }
          } else {
            copy.skipInlineMarks = true;
          }
        } else {
          copy.skipInlineMarks = true;
        }
      }
      return copy;
    });
  }

  function setV1TutorState(nextState) {
    state.v1State = nextState;
    if (nextState !== 'listening') {
      clearV1ListenTimers();
    }
    const pill = $('v1-state-pill');
    const cloud = $('v1-think-cloud');
    const speechBubble = $('v1-speech-bubble');
    const dome = $('v1-voice-dome');
    const listenLabel = $('v1-listen-status-text');

    if (cloud) cloud.classList.toggle('visible', nextState === 'thinking');
    if (speechBubble) speechBubble.style.display = nextState === 'explaining' ? 'flex' : 'none';

    if (nextState === 'listening') {
      if (pill) {
        pill.textContent = '老师在听...';
        pill.className = 'v1-state-pill listening';
      }
      if (dome) dome.classList.add('is-listening');
      if (listenLabel) {
        listenLabel.textContent = '收音中';
      }
    } else if (nextState === 'thinking') {
      if (pill) {
        pill.textContent = '老师思考中...';
        pill.className = 'v1-state-pill thinking';
      }
      if (dome) dome.classList.remove('is-listening');
      if (listenLabel) listenLabel.textContent = '老师准备中...';
    } else {
      if (pill) {
        pill.textContent = '1对1 深度精讲中';
        pill.className = 'v1-state-pill explaining';
      }
      if (dome) dome.classList.remove('is-listening');
      if (listenLabel) listenLabel.textContent = '点击随时提问';
    }
  }

  function triggerV1IdleContinue(token) {
    if (state.v1SessionToken !== token || state.currentView !== '1v1-class' || state.v1State !== 'listening') return;
    if (state.activeRec && typeof state.activeRec.isSpeaking === 'function' && state.activeRec.isSpeaking()) {
      state.v1IdleTimer = setTimeout(() => triggerV1IdleContinue(token), 2500);
      return;
    }
    const q = getActiveQuestion();
    if (!q) return;
    runV1AiEvaluation({
      mode: 'v1_idle_continue',
      question: q,
      studentReply: '',
      thinkingSubtitle: ''
    });
  }

  function scheduleV1IdleTimer(token) {
    clearV1ListenTimers();
    state.v1IdleDeadline = Date.now() + V1_IDLE_WAIT_MS;
    state.v1IdleTimer = setTimeout(() => triggerV1IdleContinue(token), V1_IDLE_WAIT_MS);
  }

  function scheduleV1VoiceRearm(token) {
    if (state.v1RetryTimer) clearTimeout(state.v1RetryTimer);
    state.v1RetryTimer = setTimeout(() => {
      state.v1RetryTimer = null;
      if (state.v1SessionToken !== token || state.currentView !== '1v1-class' || state.v1State !== 'listening') return;
      startV1VoiceRec({ preserveIdleTimer: true, suppressPermissionToast: true });
    }, 260);
  }

  async function startV1VoiceRec(opts = {}) {
    if (state.v1RetryTimer) {
      clearTimeout(state.v1RetryTimer);
      state.v1RetryTimer = null;
    }
    await stopVoiceRec(false);
    if (state.currentView !== '1v1-class' || state.v1State !== 'listening') return;
    const token = state.v1SessionToken;
    if (!opts.preserveIdleTimer || !state.v1IdleDeadline) {
      scheduleV1IdleTimer(token);
    }
    state.v1SpeechBuffer = '';
    const listenLabel = $('v1-listen-status-text');
    if (listenLabel) listenLabel.textContent = '收音中';
    const remainingWaitMs = Math.max(1500, (state.v1IdleDeadline || (Date.now() + V1_IDLE_WAIT_MS)) - Date.now());

    if (window.AiBridge && typeof window.AiBridge.createRecorder === 'function') {
      const rec = window.AiBridge.createRecorder({
        continuous: false,
        waitForVoice: true,
        minVoicedFrames: 2,
        silenceMs: 1650,
        maxWaitMs: remainingWaitMs,
        maxSpeechMs: 22000,
        onInterim: (partial) => {
          if (state.v1SessionToken !== token || state.v1State !== 'listening') return;
          const clean = String(partial || '').trim();
          if (hasValidStudentVoice(clean)) {
            state.v1SpeechBuffer = clean;
          }
          if (listenLabel) listenLabel.textContent = '收音中';
        },
        onResult: (finalText) => {
          if (state.activeRec === rec) state.activeRec = null;
          if (state.v1SessionToken !== token || state.currentView !== '1v1-class' || state.v1State !== 'listening') return;
          const txt = String(finalText || state.v1SpeechBuffer || '').trim();
          if (hasValidStudentVoice(txt)) {
            submitV1StudentAnswer(txt);
          } else {
            if (listenLabel) listenLabel.textContent = '收音中';
            scheduleV1VoiceRearm(token);
          }
        },
        onIdleTimeout: () => {
          if (state.activeRec === rec) state.activeRec = null;
          triggerV1IdleContinue(token);
        },
        onError: (code, msg) => {
          if (state.activeRec === rec) state.activeRec = null;
          if (state.v1SessionToken !== token || state.currentView !== '1v1-class' || state.v1State !== 'listening') return;
          if (listenLabel) listenLabel.textContent = '收音中';
          if (code === 'permission-denied' || code === 'unsupported') {
            if (!opts.suppressPermissionToast && msg) showToast(msg, 2200);
            return;
          }
          scheduleV1VoiceRearm(token);
        }
      });
      state.activeRec = rec;
      const started = await rec.start();
      if (!started && state.activeRec === rec) {
        state.activeRec = null;
      }
      return;
    }

    if (!SpeechRec || IS_FILE_PROTOCOL) return;
    try {
      const rec = new SpeechRec();
      rec.lang = 'zh-CN';
      rec.interimResults = true;
      rec.continuous = true;
      rec.onresult = (ev) => {
        if (state.v1SessionToken !== token || state.v1State !== 'listening') return;
        let text = '';
        for (let i = 0; i < ev.results.length; i++) {
          text += ev.results[i][0].transcript;
        }
        const clean = text.trim();
        if (hasValidStudentVoice(clean)) {
          state.v1SpeechBuffer = clean;
        }
        if (listenLabel) listenLabel.textContent = '收音中';
        const lastRes = ev.results[ev.results.length - 1];
        if (lastRes && lastRes.isFinal && hasValidStudentVoice(clean)) {
          submitV1StudentAnswer(clean);
        }
      };
      rec.onerror = () => {
        if (state.activeRec === rec) state.activeRec = null;
        if (state.v1SessionToken === token && state.currentView === '1v1-class' && state.v1State === 'listening') {
          scheduleV1VoiceRearm(token);
        }
      };
      rec.onend = () => {
        if (state.activeRec === rec) state.activeRec = null;
        if (state.v1SessionToken === token && state.currentView === '1v1-class' && state.v1State === 'listening') {
          scheduleV1VoiceRearm(token);
        }
      };
      state.activeRec = rec;
      rec.start();
    } catch (e) {}
  }

  function enterV1ListeningMode(opts = {}) {
    if (state.currentView !== '1v1-class') return;
    state.v1SpeechBuffer = '';
    setV1TutorState('listening');
    const token = state.v1SessionToken;
    if (!opts.preserveIdleTimer || !state.v1IdleDeadline || state.v1IdleDeadline <= Date.now()) {
      scheduleV1IdleTimer(token);
    }
    startV1VoiceRec({ preserveIdleTimer: true, ...opts });
  }

  async function handleV1VoiceDomeClick() {
    if (state.v1State === 'thinking') return;
    if (state.v1State !== 'listening') {
      state.v1LecturePlayId++;
      stopSpeak();
      enterV1ListeningMode();
      return;
    }
    if (hasValidStudentVoice(state.v1SpeechBuffer)) {
      const cached = state.v1SpeechBuffer.trim();
      await stopVoiceRec(true);
      if (state.v1State === 'listening') {
        submitV1StudentAnswer(cached);
      }
      return;
    }
    if (state.activeRec) {
      await stopVoiceRec(true);
      if (state.v1State === 'listening') {
        const after = state.v1SpeechBuffer.trim();
        if (hasValidStudentVoice(after)) {
          submitV1StudentAnswer(after);
        } else {
          startV1VoiceRec({ preserveIdleTimer: true });
        }
      }
      return;
    }
    if (window.AiBridge && typeof window.AiBridge.createRecorder === 'function') {
      startV1VoiceRec({ preserveIdleTimer: true });
    } else if (!SpeechRec || IS_FILE_PROTOCOL) {
      showToast('请通过【双击启动平板首页.bat】打开，即可启用真实麦克风收音', 2200);
    } else {
      startV1VoiceRec({ preserveIdleTimer: true });
    }
  }

  async function enter1V1Explain() {
    const q = getActiveQuestion();
    if (!q) return;
    stopSpeak();
    stopVoiceRec(false);
    state.v1ExtraAppended = false;
    state.v1QuestionCrop = '';
    state.v1SpeechBuffer = '';
    clearV1Timers();
    const token = ++state.v1SessionToken;

    // 预裁剪原题小条放入黑板“题目”栏，并同时带题目截图后台请求 DeepSeek Harness 1对1名师板书
    const cropImg = $('chalk-question-crop');
    cropImg.src = '';
    state.v1InitPromise = (async () => {
      let cropUrl = '';
      try {
        cropUrl = await window.HomeworkEngine.cropImageRegion(state.sample.pageDataUrl, q.box);
      } catch (e) {}
      if (state.v1SessionToken === token && cropUrl) {
        cropImg.src = cropUrl;
        state.v1QuestionCrop = cropUrl;
      }
      if (!window.HomeworkEngine || typeof window.HomeworkEngine.generateHomeworkStepFeedback !== 'function') {
        return null;
      }
      return window.HomeworkEngine.generateHomeworkStepFeedback({
        mode: 'explain',
        question: q,
        circledRegion: cropUrl ? { isQuestionCrop: true, hintLabel: q.label, cropDataUrl: cropUrl } : null,
        conversationKey: `hw_v1_${q.id}`
      });
    })();

    showView('1v1-intro');
    playWarmClassroomChime();

    // 播放温柔甜美的开场白，引导孩子集中注意力后自然切入黑板精讲课堂
    const welcomeSpeech = '同学你好呀！请先集中注意力，跟着老师一起打开黑板，我们来把这道题彻底弄懂吧！';
    state.v1IntroTimer = setTimeout(() => {
      if (state.currentView === '1v1-intro') startV1Classroom();
    }, state.isMuted ? 1600 : 5400);

    setTimeout(() => {
      if (state.currentView !== '1v1-intro') return;
      speakText(welcomeSpeech, {
        rate: 0.98,
        pitch: 1.1,
        mutedDelay: 1500,
        onEnd: () => {
          if (state.currentView === '1v1-intro') {
            setTimeout(() => {
              if (state.currentView === '1v1-intro') startV1Classroom();
            }, 350);
          }
        }
      });
    }, 260);
  }

  function playSynchronizedChalkLecture({ headerEls = [], pendingSteps = [], speechText = '', token }) {
    const playId = ++state.v1LecturePlayId;
    state.v1StepTimers.forEach(t => clearTimeout(t));
    state.v1StepTimers = [];
    stopSpeak();

    const fullText = String(speechText || '').trim();
    state.v1LastLectureText = fullText;
    const sentences = splitSpeechToSingleSentences(fullText);
    const list = $('chalk-steps-list');
    const surface = $('main-chalkboard-surface');

    // 将待写黑板步骤分配到对应句子节拍上，实现“讲一句、写一步、画标注”
    const stepSchedule = new Map();
    const hasHeader = Array.isArray(headerEls) && headerEls.length > 0;
    const totalBeats = Math.max(1, sentences.length);
    const startOffset = hasHeader && totalBeats > 1 ? 1 : 0;

    pendingSteps.forEach((step, idx) => {
      const span = Math.max(1, totalBeats - startOffset);
      const beat = pendingSteps.length === 1
        ? startOffset
        : Math.min(totalBeats - 1, startOffset + Math.floor((idx * span) / pendingSteps.length));
      if (!stepSchedule.has(beat)) stepSchedule.set(beat, []);
      stepSchedule.get(beat).push({ step, idx });
    });

    if (!sentences.length) {
      headerEls.forEach(el => triggerChalkAnnotationsInEl(el));
      pendingSteps.forEach((s, i) => {
        if (!list) return;
        list.insertAdjacentHTML('beforeend', renderChalkStepHtml(s, i, { pendingAnnot: true }));
        triggerChalkAnnotationsInEl(list.lastElementChild);
      });
      const fallbackTid = setTimeout(() => {
        if (state.v1LecturePlayId !== playId || state.v1SessionToken !== token || state.currentView !== '1v1-class') return;
        enterV1ListeningMode();
      }, 900);
      state.v1StepTimers.push(fallbackTid);
      return;
    }

    const flushHeaderBeat = () => {
      headerEls.forEach((el, idx) => {
        const tid = setTimeout(() => {
          if (state.v1LecturePlayId !== playId || state.v1SessionToken !== token) return;
          triggerChalkAnnotationsInEl(el);
        }, 200 + idx * 420);
        state.v1StepTimers.push(tid);
      });
    };

    let nextRenderIdx = 0;
    const appendUpTo = (targetIdx) => {
      const cap = Math.min(pendingSteps.length - 1, targetIdx);
      while (nextRenderIdx <= cap) {
        const idxToDraw = nextRenderIdx++;
        const step = pendingSteps[idxToDraw];
        if (!step || !list) continue;
        list.insertAdjacentHTML('beforeend', renderChalkStepHtml(step, idxToDraw, { pendingAnnot: true }));
        const addedEl = list.lastElementChild;
        if (surface) surface.scrollTop = surface.scrollHeight;
        const drawTid = setTimeout(() => {
          if (state.v1LecturePlayId !== playId || state.v1SessionToken !== token) return;
          triggerChalkAnnotationsInEl(addedEl);
        }, 200);
        state.v1StepTimers.push(drawTid);
      }
    };

    const flushStepsForBeat = (beatIdx) => {
      const batch = stepSchedule.get(beatIdx) || [];
      if (!batch.length) return;
      batch.forEach((entry, offsetIdx) => {
        const tid = setTimeout(() => {
          if (state.v1LecturePlayId !== playId || state.v1SessionToken !== token || !list) return;
          appendUpTo(entry.idx);
        }, offsetIdx * 240);
        state.v1StepTimers.push(tid);
      });
    };

    const runSentence = (idx) => {
      if (state.v1LecturePlayId !== playId || state.v1SessionToken !== token || state.currentView !== '1v1-class') {
        return;
      }
      if (idx >= sentences.length) {
        appendUpTo(pendingSteps.length - 1);
        const listenTid = setTimeout(() => {
          if (state.v1LecturePlayId !== playId || state.v1SessionToken !== token || state.currentView !== '1v1-class') return;
          enterV1ListeningMode();
        }, 260);
        state.v1StepTimers.push(listenTid);
        return;
      }

      const curSentence = sentences[idx];
      setSingleSubtitleSentence(curSentence);

      if (idx === 0 && hasHeader) {
        flushHeaderBeat();
      }
      flushStepsForBeat(idx);

      // 后台预热下一句语音，保证句间无缝衔接
      if (idx + 1 < sentences.length && window.TeacherVoice && typeof window.TeacherVoice.preload === 'function') {
        window.TeacherVoice.preload(sentences[idx + 1]);
      }

      speakText(curSentence, {
        mutedDelay: Math.min(2800, Math.max(1450, curSentence.length * 145)),
        onEnd: () => {
          if (state.v1LecturePlayId !== playId || state.v1SessionToken !== token) return;
          const gapTid = setTimeout(() => runSentence(idx + 1), 160);
          state.v1StepTimers.push(gapTid);
        }
      });
    };

    runSentence(0);
  }

  async function startV1Classroom() {
    if (state.v1IntroTimer) {
      clearTimeout(state.v1IntroTimer);
      state.v1IntroTimer = null;
    }
    showView('1v1-class');
    const q = getActiveQuestion();
    if (!q) return;
    const token = state.v1SessionToken;
    const cb = q.chalkboard || {};

    stopVoiceRec(false);
    state.v1SpeechBuffer = '';

    const list = $('chalk-steps-list');
    list.innerHTML = '';

    const headerSteps = (cb.initialSteps || []).filter(s => s.type === 'kv').slice(0, 2);
    const headerEls = [];
    headerSteps.forEach((step, idx) => {
      list.insertAdjacentHTML('beforeend', renderChalkStepHtml(step, idx, { pendingAnnot: true }));
      if (list.lastElementChild) headerEls.push(list.lastElementChild);
    });

    setV1TutorState('thinking');
    setSingleSubtitleSentence('AI老师正在查看题目并准备板书...');

    let aiRes = null;
    if (state.v1InitPromise) {
      try {
        aiRes = await state.v1InitPromise;
      } catch (e) {}
    }

    if (state.v1SessionToken !== token || state.currentView !== '1v1-class') return;

    setV1TutorState('explaining');
    const existingKvLabels = new Set(headerSteps.map(s => s.label));
    const baseSteps = (aiRes && Array.isArray(aiRes.chalkSteps) && aiRes.chalkSteps.length)
      ? aiRes.chalkSteps.filter(s => !(s.type === 'kv' && existingKvLabels.has(s.label)))
      : (cb.initialSteps || []).filter(s => s.type !== 'kv');

    const prepared = composeSocraticTutorTurn({
      speech: (aiRes && aiRes.speechReply) || cb.voiceIntro || '我们一起来看看这道题，你先观察一下题目的已知条件，第一步觉得该怎么入手呀？',
      steps: baseSteps,
      followUp: aiRes && aiRes.followUpQuestion,
      fallbackQuestion: '看完提示后，这一步你觉得应该怎么算呢？'
    });

    const dynamicSteps = enrichChalkSteps(q, prepared.steps, {
      isInitial: true,
      existingDom: list
    });

    playSynchronizedChalkLecture({
      headerEls,
      pendingSteps: dynamicSteps,
      speechText: prepared.speech,
      token
    });
  }

  function composeSocraticTutorTurn({ speech, steps, followUp, fallbackQuestion }) {
    let finalSpeech = String(speech || '').trim();
    const qText = String(followUp || '').trim();
    const outSteps = Array.isArray(steps) ? steps.slice() : [];
    const hasQuestionStep = outSteps.some(s => s && s.type === 'question');

    if (qText) {
      if (!/[？?]$/.test(finalSpeech) && finalSpeech.indexOf(qText) === -1) {
        finalSpeech = finalSpeech ? (finalSpeech.replace(/[。！!，,\s]+$/, '') + '，' + qText) : qText;
      }
      if (!hasQuestionStep) {
        outSteps.push({ type: 'question', text: qText });
      }
    } else if (!/[？?]$/.test(finalSpeech)) {
      const existingQ = outSteps.find(s => s && s.type === 'question' && s.text);
      const ask = existingQ ? stripChalkMarkup(existingQ.text).trim() : String(fallbackQuestion || '').trim();
      if (ask) {
        finalSpeech = finalSpeech ? (finalSpeech.replace(/[。！!，,\s]+$/, '') + '，' + ask) : ask;
        if (!hasQuestionStep) outSteps.push({ type: 'question', text: ask });
      }
    }
    return { speech: finalSpeech, steps: outSteps };
  }

  async function runV1AiEvaluation({ mode, question, studentReply, thinkingSubtitle }) {
    if (!question) return;
    const token = state.v1SessionToken;
    state.v1LecturePlayId++;
    stopSpeak();
    stopVoiceRec(false);
    setV1TutorState('thinking');
    setSingleSubtitleSentence(thinkingSubtitle !== undefined ? thinkingSubtitle : '');

    const res = await window.HomeworkEngine.generateHomeworkStepFeedback({
      mode,
      question,
      studentReply: studentReply || '',
      circledRegion: state.v1QuestionCrop ? { isQuestionCrop: true, hintLabel: question.label, cropDataUrl: state.v1QuestionCrop } : null,
      conversationKey: `hw_v1_${question.id}`
    });

    if (state.v1SessionToken !== token || state.currentView !== '1v1-class') return;
    setV1TutorState('explaining');
    const baseSteps = (res && Array.isArray(res.chalkSteps) && res.chalkSteps.length)
      ? res.chalkSteps
      : [{ type: 'bullet', text: (res && res.speechReply) || question.confusedReply || '我们顺着关键步骤再来推一步' }];

    const prepared = composeSocraticTutorTurn({
      speech: (res && res.speechReply) || question.confusedReply || '我们顺着这一步慢慢想，你觉得接下来该怎么算呢？',
      steps: baseSteps,
      followUp: res && res.followUpQuestion,
      fallbackQuestion: '听完这一步引导，你能接着往下算出来吗？'
    });

    const list = $('chalk-steps-list');
    const steps = enrichChalkSteps(question, prepared.steps, {
      isInitial: false,
      existingDom: list
    });

    playSynchronizedChalkLecture({
      headerEls: [],
      pendingSteps: steps,
      speechText: prepared.speech,
      token
    });
  }

  async function submitV1StudentAnswer(answerText) {
    const q = getActiveQuestion();
    const txt = (answerText || state.v1SpeechBuffer || '').trim();
    state.v1SpeechBuffer = '';
    if (!q || !txt) return;
    if (!hasValidStudentVoice(txt)) {
      if (state.currentView === '1v1-class' && state.v1State === 'listening') {
        enterV1ListeningMode({ preserveIdleTimer: true });
      }
      return;
    }

    await runV1AiEvaluation({
      mode: 'v1_answer',
      question: q,
      studentReply: txt,
      thinkingSubtitle: ''
    });
  }

  /* ==================== 历史批改记录整页 & 视频播放器弹窗 ==================== */
  const thumbCache = {};
  function getHistoryThumbUrl(sampleId) {
    const key = sampleId === 'sample_trig' ? 'sample_trig' : 'sample_arithmetic';
    if (!thumbCache[key]) {
      const s = key === 'sample_trig'
        ? window.HomeworkEngine.generateSampleTrig()
        : window.HomeworkEngine.generateSampleArithmetic();
      thumbCache[key] = s.pageDataUrl;
    }
    return thumbCache[key];
  }

  function openHistoryView() {
    const items = window.HomeworkEngine.loadHistory();
    const groups = new Map();
    items.forEach(item => {
      const g = item.dateGroup || '今天';
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(item);
    });

    const body = $('history-page-body');
    let html = '';
    groups.forEach((list, groupTitle) => {
      html += `<div class="history-group-title">${escapeHtml(groupTitle)}</div><div class="history-card-grid">`;
      html += list.map(item => `
        <div class="history-record-item" data-sample="${escapeHtml(item.sampleId || 'sample_arithmetic')}">
          <div class="history-record-card">
            <img class="history-record-thumb" src="${getHistoryThumbUrl(item.sampleId)}" alt="${escapeHtml(item.title)}" />
            <span class="history-subject-badge">${escapeHtml(item.subject || '数')}</span>
          </div>
          <div class="history-record-time">${escapeHtml(item.time)}</div>
        </div>
      `).join('');
      html += '</div>';
    });
    body.innerHTML = html;

    body.querySelectorAll('.history-record-item').forEach(el => {
      el.addEventListener('click', () => {
        const sid = el.dataset.sample === 'sample_trig' ? 'sample_trig' : 'sample_arithmetic';
        loadCameraSample(sid);
        enterResultView({ skipHistorySave: true, returnView: 'history' });
      });
    });

    showView('history');
  }

  function updateVideoUi() {
    const pct = state.videoProgress;
    $('video-progress-slider').value = pct;
    const totalSec = 290;
    const curSec = Math.round((pct / 100) * totalSec);
    const fmt = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    $('video-time-label').textContent = `${fmt(curSec)} / 04:50`;
    const subEl = $('video-board-subtitle');
    if (pct < 33) {
      subEl.textContent = '【第1步】先把函数解析式化成标准型，找准 ω 和初始相位 φ 的区间位置。';
    } else if (pct < 66) {
      subEl.textContent = '【第2步】画正弦图像草图，找出在区间 (π/8, π/4) 内单调递减时的半周期限制条件。';
    } else {
      subEl.textContent = '【第3步】代入区间端点检验 k 的整数取值，确定唯一正解 ω = 2。';
    }
  }

  function startVideoPlayback() {
    clearInterval(state.videoTimer);
    state.videoPlaying = true;
    $('btn-video-play-toggle').textContent = '❚❚ 暂停';
    state.videoTimer = setInterval(() => {
      state.videoProgress = state.videoProgress >= 100 ? 0 : state.videoProgress + 2;
      updateVideoUi();
    }, 500);
  }

  function stopVideoPlayback() {
    state.videoPlaying = false;
    clearInterval(state.videoTimer);
    $('btn-video-play-toggle').textContent = '▶ 播放';
  }

  /* ==================== 返回 AI 老师首页 ==================== */
  function navigateBackHome() {
    stopSpeak();
    stopWebcam();
    const vp = $('viewport-container');
    if (vp) vp.classList.add('page-leaving');
    setTimeout(() => {
      const fromTutor = new URLSearchParams(window.location.search).get('from') === 'tutor';
      window.location.href = fromTutor ? '../一对一辅导/index.html' : '../AI老师/index.html';
    }, 160);
  }

  /* ==================== 悬浮头像自由拖动 & 始终自动吸右 ==================== */
  function makeRightEdgeDraggableAvatar(avatarEl, { defaultRight = 20, minBottom = 108, maxBottom = 1060, onClick }) {
    if (!avatarEl) return;
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let startRight = defaultRight;
    let startBottom = parseFloat(avatarEl.style.bottom) || minBottom;
    let suppressClick = false;

    function getScale() {
      const vp = $('viewport-container');
      if (!vp) return { sx: 1, sy: 1 };
      const rect = vp.getBoundingClientRect();
      return {
        sx: rect.width ? rect.width / 2000 : 1,
        sy: rect.height ? rect.height / 1200 : 1
      };
    }

    avatarEl.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      const cs = window.getComputedStyle ? window.getComputedStyle(avatarEl) : null;
      startRight = parseFloat(avatarEl.style.right) || (cs ? parseFloat(cs.right) : 0) || defaultRight;
      startBottom = parseFloat(avatarEl.style.bottom) || (cs ? parseFloat(cs.bottom) : 0) || minBottom;
      if (avatarEl.setPointerCapture) {
        try { avatarEl.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
      if (!moved && dist > 6) {
        moved = true;
        avatarEl.classList.add('dragging');
        avatarEl.style.transition = 'none';
      }
      if (!moved) return;

      const { sx, sy } = getScale();
      const dx = (e.clientX - startX) / sx;
      const dy = (e.clientY - startY) / sy;
      const nextRight = Math.max(8, Math.min(1910, startRight - dx));
      const nextBottom = Math.max(minBottom, Math.min(maxBottom, startBottom - dy));
      avatarEl.style.right = Math.round(nextRight) + 'px';
      avatarEl.style.bottom = Math.round(nextBottom) + 'px';
    });

    function finishDrag() {
      if (!dragging) return;
      dragging = false;
      if (moved) {
        suppressClick = true;
        avatarEl.classList.remove('dragging');
        avatarEl.style.transition = '';
        void avatarEl.offsetWidth;
        // 松手后始终自动吸附到右侧边缘，同时保留当前拖拽后的纵坐标
        avatarEl.style.right = defaultRight + 'px';
        setTimeout(() => { suppressClick = false; }, 60);
      }
    }

    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    avatarEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (suppressClick) return;
      if (typeof onClick === 'function') onClick(e);
    });
  }

  /* ==================== 事件绑定与初始化 ==================== */
  function bindEvents() {
    window.addEventListener('resize', () => {
      updateScale();
      if (state.currentView === 'result') fitResultPaperWrap();
      if (state.circleMode) resizeCircleCanvas();
    });

    // 拍题区与批改记录页
    $('btn-cam-back').addEventListener('click', navigateBackHome);
    if ($('btn-hw-sample')) {
      $('btn-hw-sample').addEventListener('click', openHomeworkSampleModal);
    }
    if ($('btn-hw-sample-close')) {
      $('btn-hw-sample-close').addEventListener('click', closeHomeworkSampleModal);
    }
    if ($('hw-sample-preview-modal')) {
      $('hw-sample-preview-modal').addEventListener('click', (e) => {
        if (e.target === $('hw-sample-preview-modal')) closeHomeworkSampleModal();
      });
    }
    if ($('btn-hw-sample-try')) {
      $('btn-hw-sample-try').addEventListener('click', () => {
        const sid = state.modalSampleId || 'sample_arithmetic';
        closeHomeworkSampleModal();
        loadCameraSample(sid);
        triggerShutterAndGrade();
      });
    }
    $('btn-open-history').addEventListener('click', openHistoryView);
    $('btn-history-back').addEventListener('click', () => showView('camera'));
    makeRightEdgeDraggableAvatar($('history-teacher-avatar'), {
      defaultRight: 24,
      minBottom: 90,
      maxBottom: 1060,
      onClick: () => showToast('点击任意一条批改记录即可查看原题解答与精讲', 1800)
    });
    $('btn-cam-shutter').addEventListener('click', triggerShutterAndGrade);
    $('btn-toggle-webcam').addEventListener('click', toggleWebcam);
    const uploadBtn = $('btn-upload-homework');
    const uploadInput = $('homework-upload-input');
    if (uploadBtn && uploadInput) {
      uploadBtn.addEventListener('click', () => {
        uploadInput.value = '';
        uploadInput.click();
      });
      uploadInput.addEventListener('change', (e) => {
        const file = e.target && e.target.files && e.target.files[0];
        if (file) handleUploadedHomeworkFile(file);
      });
    }
    document.querySelectorAll('.cam-chip[data-sample]').forEach(btn => {
      btn.addEventListener('click', () => loadCameraSample(btn.dataset.sample));
    });

    // 结果页头部与工具
    $('btn-result-back').addEventListener('click', () => {
      exitCompanionMode();
      if (state.resultReturnView === 'history') {
        openHistoryView();
      } else {
        showView('camera');
      }
    });
    $('btn-retake').addEventListener('click', () => {
      exitCompanionMode();
      showView('camera');
    });
    $('companion-exit-pill').addEventListener('click', exitCompanionMode);

    // 错题本 & 反馈菜单
    $('btn-wrongbook-toggle').addEventListener('click', () => {
      const q = getActiveQuestion();
      if (!q) return;
      q.inWrongBook = !q.inWrongBook;
      renderQuestionDetail();
      showToast(q.inWrongBook ? '已加入错题本，便于期末复习巩固' : '已移出错题本', 1600);
    });

    $('btn-feedback-menu').addEventListener('click', (e) => {
      e.stopPropagation();
      $('feedback-dropdown').classList.toggle('open');
    });
    document.addEventListener('click', closeFeedbackDropdown);
    $('feedback-dropdown').addEventListener('click', (e) => e.stopPropagation());
    document.querySelectorAll('.feedback-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const fb = btn.dataset.fb;
        closeFeedbackDropdown();
        if (fb === 'adjust') {
          openAdjustModal();
        } else {
          showToast('感谢您的反馈！我们会认真核查并优化，让学习体验更准确', 2500);
        }
      });
    });

    $('btn-adjust-cancel').addEventListener('click', () => $('adjust-result-modal').classList.remove('open'));
    $('btn-adjust-confirm').addEventListener('click', confirmAdjustResult);

    // 回到顶部与静音
    const scrollBody = $('right-scroll-body');
    scrollBody.addEventListener('scroll', () => {
      $('btn-scroll-top').classList.toggle('visible', scrollBody.scrollTop > 180);
    });
    $('btn-scroll-top').addEventListener('click', () => {
      scrollBody.scrollTo({ top: 0, behavior: 'smooth' });
    });

    const toggleMute = () => {
      state.isMuted = !state.isMuted;
      if (state.isMuted) stopSpeak();
      $('btn-chat-mute').style.opacity = state.isMuted ? '0.45' : '1';
      $('btn-v1-mute').style.opacity = state.isMuted ? '0.45' : '1';
      showToast(state.isMuted ? '已静音 AI 老师语音朗读' : '已开启 AI 老师语音朗读', 1400);
    };
    $('btn-chat-mute').addEventListener('click', toggleMute);
    $('btn-v1-mute').addEventListener('click', toggleMute);

    // 底部向老师提问纯语音条 (取消 / 声波收音 / 发送)
    $('btn-open-voice-ask').addEventListener('click', openVoiceDock);
    $('btn-voice-cancel').addEventListener('click', closeVoiceDock);
    $('btn-voice-mic').addEventListener('click', () => {
      startOrToggleSpeechRec(null, $('btn-voice-mic'), (msg) => {
        if (msg && msg.indexOf('未听清') !== -1) showToast(msg, 1800);
      }, {
        onInterimResult: (partial) => { state.voiceDockText = partial; },
        onFinalResult: (finalText) => {
          state.voiceDockText = finalText;
          if (state.voiceDockOpen && finalText) {
            setTimeout(() => {
              if (!state.voiceDockOpen) return;
              closeVoiceDock();
              sendQuestionToChat(finalText);
            }, 180);
          }
        }
      });
    });
    const submitVoiceQuestion = async () => {
      const q = getActiveQuestion();
      if (!state.voiceDockText.trim() && state.activeRec) {
        showToast('正在识别刚才说的话...', 1200);
        await stopVoiceRec(true);
      }
      const raw = (state.voiceDockText || '').trim();
      const val = raw || (q && q.id === 'q1' ? '老师这道题怎么做?' : `老师，${(q && q.label) || '这道题'}可以帮我讲讲思路吗？`);
      closeVoiceDock();
      sendQuestionToChat(val);
    };
    $('btn-voice-send').addEventListener('click', submitVoiceQuestion);

    // 圆圈头像支持自由拖动并始终吸右，轻点则进入伴学（同时底部开启“收音中，点击可提交”）
    makeRightEdgeDraggableAvatar($('companion-teacher-avatar'), {
      defaultRight: 20,
      minBottom: 108,
      maxBottom: 1040,
      onClick: enterCompanionMode
    });
    $('companion-teacher-standing').addEventListener('click', (e) => {
      e.stopPropagation();
      exitCompanionMode();
    });
    $('btn-comp-bottom-submit').addEventListener('click', (e) => {
      e.stopPropagation();
      submitCompanionBottomVoice();
    });

    // 举手 & 圈问
    $('btn-hand-raise').addEventListener('click', (e) => {
      e.stopPropagation();
      toggleHandRaiseMode();
    });
    $('btn-collapse-board').addEventListener('click', () => {
      state.handRaiseBoardOpen = false;
      state.hrSessionToken++;
      stopCompanionListening();
      stopSpeak();
      $('handraise-chalkboard').classList.remove('open');
      $('btn-reopen-board').style.display = 'inline-flex';
    });
    $('btn-reopen-board').addEventListener('click', () => {
      state.handRaiseBoardOpen = true;
      $('btn-reopen-board').style.display = 'none';
      $('handraise-chalkboard').classList.add('open');
    });

    $('btn-circle-ask').addEventListener('click', (e) => {
      e.stopPropagation();
      toggleCircleMode();
    });
    $('btn-cancel-circle').addEventListener('click', () => toggleCircleMode(true));

    // 1对1 深度讲解课堂（过渡页全屏点击可立即进入课堂）
    $('btn-enter-1v1').addEventListener('click', enter1V1Explain);
    $('view-1v1-intro').addEventListener('click', () => startV1Classroom());
    const exitV1 = () => {
      state.v1SessionToken++;
      state.v1InitPromise = null;
      state.v1SpeechBuffer = '';
      clearV1Timers();
      stopSpeak();
      stopVoiceRec(false);
      showView('result');
    };
    $('btn-v1-exit').addEventListener('click', exitV1);

    $('v1-voice-dome').addEventListener('click', handleV1VoiceDomeClick);
    $('v1-speech-bubble').addEventListener('click', () => {
      stopVoiceRec(false);
      setV1TutorState('explaining');
      const replayText = state.v1LastLectureText || $('v1-subtitle-box').textContent;
      playSynchronizedChalkLecture({
        headerEls: [],
        pendingSteps: [],
        speechText: replayText,
        token: state.v1SessionToken
      });
    });

    // 视频弹窗
    $('btn-open-video').addEventListener('click', () => {
      $('video-preview-modal').classList.add('open');
      updateVideoUi();
      startVideoPlayback();
    });
    $('btn-close-video').addEventListener('click', () => {
      stopVideoPlayback();
      $('video-preview-modal').classList.remove('open');
    });
    $('btn-video-play-toggle').addEventListener('click', () => {
      if (state.videoPlaying) stopVideoPlayback();
      else startVideoPlayback();
    });
    $('video-progress-slider').addEventListener('input', (e) => {
      state.videoProgress = Number(e.target.value);
      updateVideoUi();
    });
  }

  window.addEventListener('DOMContentLoaded', async () => {
    if (IS_FILE_PROTOCOL && window.AiBridge && typeof window.AiBridge.checkHealth === 'function') {
      try {
        const h = await window.AiBridge.checkHealth(true);
        if (h && h.online) {
          window.location.replace('http://localhost:8766/' + encodeURI('作业批改') + '/index.html' + (window.location.search || ''));
          return;
        }
      } catch (e) {}
    }
    // 预热语音列表，确保进入 1对1 过渡页时立即选用最甜美自然的中文女声
    try {
      if ('speechSynthesis' in window && window.speechSynthesis.getVoices) {
        window.speechSynthesis.getVoices();
      }
    } catch (e) {}
    updateScale();
    loadCameraSample('sample_arithmetic');
    setupCircleCanvasDrawing();
    bindEvents();
  });
})();
