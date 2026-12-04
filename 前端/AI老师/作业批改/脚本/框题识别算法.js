/**
 * 作业批改 - 画布题目框选检测与本地 OCR 识别算法 (前端/AI老师/作业批改/脚本/框题识别算法.js)
 */
(function (global) {
  'use strict';
  const H = (global.__HwCtx = global.__HwCtx || {});

  function renderDetectedQuestionBoxes(boxes) {
    const svg = H.$('doc-quad-svg');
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
          <text class="q-detect-tag-text" x="${tagX + 11}" y="${tagY + 17}">${H.escapeHtml(tagText)}</text>
        </g>`;
    }).join('');
  }

  function groupLinesIntoQuestions(rawLines, opts = {}) {
    const lines = (Array.isArray(rawLines) ? rawLines : [])
      .filter((l) => l && l.x2 > l.x1 && l.y2 > l.y1)
      .sort((a, b) => (a.y1 - b.y1) || (a.x1 - b.x1));
    if (!lines.length) return [];

    const heights = lines.map((l) => l.y2 - l.y1).sort((a, b) => a - b);
    const medianH = Math.max(0.012, heights[Math.floor(heights.length * 0.5)] || 0.04);
    const isCleanDoc = Boolean(opts.isCleanDocument);
    const aspect = Number(opts.aspect) || 1;

    // 1. 宽横幅单题截图（如从 PDF/屏幕裁出的一道完整大题，含多行题干及 (a)(b)(c) 小问）：
    //    若纵向无巨大留白断点，则整块合并为 1 个精准完整题框，绝不拆碎成单行！
    if (isCleanDoc && aspect >= 1.65 && lines.length >= 2) {
      let maxGap = 0;
      for (let i = 1; i < lines.length; i++) {
        const g = lines[i].y1 - lines[i - 1].y2;
        if (g > maxGap) maxGap = g;
      }
      if (maxGap <= Math.max(medianH * 4.2, 0.28)) {
        const x1 = Math.min(...lines.map((l) => l.x1));
        const y1 = Math.min(...lines.map((l) => l.y1));
        const x2 = Math.max(...lines.map((l) => l.x2));
        const y2 = Math.max(...lines.map((l) => l.y2));
        const padX = 0.014;
        const padY = Math.max(0.018, medianH * 0.32);
        const rx = Math.max(0.008, x1 - padX);
        const ry = Math.max(0.008, y1 - padY);
        const rx2 = Math.min(0.992, x2 + padX);
        const ry2 = Math.min(0.992, y2 + padY);
        return [{ x: rx, y: ry, w: rx2 - rx, h: ry2 - ry }];
      }
    }

    // 2. 通用多行题干与 (a)(b)(c) / (1)(2)(3) 子问聚类合并：
    //    保留互相独立的短口算式（如 8+9=16 / 3+5=8 / 4+7=12），同时合并长文本换行的题干及紧随其后的对齐子问
    const clusters = [];
    for (const line of lines) {
      const lw = line.x2 - line.x1;
      const cur = clusters.length ? clusters[clusters.length - 1] : null;
      if (!cur) {
        clusters.push({
          x1: line.x1,
          y1: line.y1,
          x2: line.x2,
          y2: line.y2,
          firstX1: line.x1,
          maxLineW: lw,
          lastLineW: lw,
          lineCount: 1
        });
        continue;
      }

      const vGap = line.y1 - cur.y2;
      const gapRatio = vGap / medianH;
      const leftAligned = Math.abs(line.x1 - cur.firstX1) <= 0.065 || Math.abs(line.x1 - cur.x1) <= 0.065;
      const indentedChild = line.x1 >= cur.x1 - 0.035 && line.x1 <= cur.x1 + 0.14;
      const horizOverlap = Math.min(cur.x2, line.x2) - Math.max(cur.x1, line.x1) > 0;
      const isBothShortEquations = cur.lineCount === 1 && cur.maxLineW < 0.44 && lw < 0.44;
      const isProseCluster = cur.maxLineW >= 0.46 || cur.lineCount >= 2 || lw >= 0.48;

      const shouldMerge =
        // 同行左右碎片或极近换行（排除两个独立短口算式）
        (vGap <= medianH * 0.25 && horizOverlap) ||
        (!isBothShortEquations && gapRatio <= 1.25 && (leftAligned || indentedChild || horizOverlap)) ||
        // 长题干自动换行接续短行（例如首行题干换行到 “點 O，錐高 VO = 12 cm。”）
        (cur.lastLineW >= 0.46 && gapRatio <= 1.95 && (leftAligned || indentedChild)) ||
        // 长题干 + 对齐子问 (a)(b)(c) 归并为同一道大题
        (isProseCluster && gapRatio <= 3.1 && vGap <= 0.18 && (leftAligned || indentedChild));

      if (shouldMerge) {
        cur.x1 = Math.min(cur.x1, line.x1);
        cur.y1 = Math.min(cur.y1, line.y1);
        cur.x2 = Math.max(cur.x2, line.x2);
        cur.y2 = Math.max(cur.y2, line.y2);
        cur.maxLineW = Math.max(cur.maxLineW, lw);
        cur.lastLineW = lw;
        cur.lineCount += 1;
      } else {
        clusters.push({
          x1: line.x1,
          y1: line.y1,
          x2: line.x2,
          y2: line.y2,
          firstX1: line.x1,
          maxLineW: lw,
          lastLineW: lw,
          lineCount: 1
        });
      }
    }

    const padX = 0.014;
    const padY = Math.max(0.014, medianH * 0.28);
    return clusters.map((c) => {
      const rx = Math.max(0.008, c.x1 - padX);
      const ry = Math.max(0.008, c.y1 - padY);
      const rx2 = Math.min(0.992, c.x2 + padX);
      const ry2 = Math.min(0.992, c.y2 + padY);
      return { x: rx, y: ry, w: rx2 - rx, h: ry2 - ry };
    });
  }

  function detectQuestionBoxesFromCanvas(sourceCanvas) {
    if (!sourceCanvas || !sourceCanvas.width || !sourceCanvas.height) return [];
    const srcW = sourceCanvas.width;
    const srcH = sourceCanvas.height;
    const aspect = srcW / Math.max(1, srcH);

    // 保持真实长宽比的自适应采样网格（避免宽横幅题目截图被压扁或字迹模糊丢失）
    let gw;
    let gh;
    if (aspect >= 1.6) {
      gw = Math.min(640, Math.max(360, srcW));
      gh = Math.max(120, Math.min(400, Math.round(gw / aspect)));
    } else if (aspect <= 0.75) {
      gh = Math.min(560, Math.max(320, srcH));
      gw = Math.max(180, Math.min(420, Math.round(gh * aspect)));
    } else {
      gw = 400;
      gh = Math.max(180, Math.min(400, Math.round(gw / aspect)));
    }

    if (!H.state.detectCanvas) {
      H.state.detectCanvas = document.createElement('canvas');
    }
    const dc = H.state.detectCanvas;
    if (dc.width !== gw || dc.height !== gh) {
      dc.width = gw;
      dc.height = gh;
    }
    const dctx = dc.getContext('2d', { willReadFrequently: true });
    if (!dctx) return [];
    dctx.drawImage(sourceCanvas, 0, 0, gw, gh);
    const data = dctx.getImageData(0, 0, gw, gh).data;

    const n = gw * gh;
    const lumArr = new Uint8Array(n);
    const satArr = new Uint8Array(n);
    const isSkin = new Uint8Array(n);
    let brightNeutralCount = 0;
    let brightLumSum = 0;

    for (let i = 0; i < n; i++) {
      const idx = i * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const l = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      lumArr[i] = l;
      satArr[i] = sat;
      const skin = (r - b > 20 && r > g && l > 65 && l < 225);
      if (skin) isSkin[i] = 1;
      if (l >= 205 && sat <= 28 && !skin) {
        brightNeutralCount++;
        brightLumSum += l;
      }
    }

    const isCleanDocument = (brightNeutralCount / Math.max(1, n)) >= 0.68;
    const bgLum = brightNeutralCount > 0 ? (brightLumSum / brightNeutralCount) : 245;
    const isPaper = new Uint8Array(n);
    const isInk = new Uint8Array(n);

    if (isCleanDocument) {
      const inkThresh = Math.min(212, Math.max(150, Math.round(bgLum - 26)));
      for (let i = 0; i < n; i++) {
        if (lumArr[i] > inkThresh && satArr[i] <= 36) isPaper[i] = 1;
        else if (lumArr[i] <= inkThresh && satArr[i] <= 80) isInk[i] = 1;
      }
    } else {
      for (let i = 0; i < n; i++) {
        if (lumArr[i] >= 162 && satArr[i] <= 36 && !isSkin[i]) isPaper[i] = 1;
        else if (lumArr[i] <= 165 && satArr[i] <= 52 && !isSkin[i]) isInk[i] = 1;
      }
    }

    const docInk = new Uint8Array(n);
    const rowInkCount = new Int32Array(gh);

    if (isCleanDocument) {
      for (let y = 0; y < gh; y++) {
        let cnt = 0;
        for (let x = 0; x < gw; x++) {
          const p = y * gw + x;
          if (!isInk[p]) continue;
          docInk[p] = 1;
          cnt++;
        }
        rowInkCount[y] = cnt;
      }
    } else {
      const tileSz = Math.max(12, Math.min(20, Math.round(Math.min(gw, gh) / 12)));
      const cols = Math.max(1, Math.ceil(gw / tileSz));
      const rows = Math.max(1, Math.ceil(gh / tileSz));
      const validPaperTile = Array.from({ length: rows }, () => new Array(cols).fill(false));
      for (let ry = 0; ry < rows; ry++) {
        for (let cx = 0; cx < cols; cx++) {
          let paperC = 0;
          let inkC = 0;
          let skinC = 0;
          let satS = 0;
          let tot = 0;
          const yEnd = Math.min(gh, (ry + 1) * tileSz);
          const xEnd = Math.min(gw, (cx + 1) * tileSz);
          for (let y = ry * tileSz; y < yEnd; y++) {
            for (let x = cx * tileSz; x < xEnd; x++) {
              const p = y * gw + x;
              paperC += isPaper[p];
              inkC += isInk[p];
              skinC += isSkin[p];
              satS += satArr[p];
              tot++;
            }
          }
          if (tot > 0 && paperC / tot >= 0.24 && (paperC + inkC) / tot >= 0.68 && inkC / tot <= 0.68 && skinC / tot < 0.15 && satS / tot < 32) {
            validPaperTile[ry][cx] = true;
          }
        }
      }

      for (let y = 0; y < gh; y++) {
        const ry = Math.min(rows - 1, Math.floor(y / tileSz));
        let cnt = 0;
        for (let x = 0; x < gw; x++) {
          const p = y * gw + x;
          if (!isInk[p]) continue;
          const cx = Math.min(cols - 1, Math.floor(x / tileSz));
          if (!validPaperTile[ry][cx]) continue;
          let nearPaper = 0;
          for (let k = -6; k <= 6; k += 3) {
            const nx = Math.max(0, Math.min(gw - 1, x + k));
            if (isPaper[y * gw + nx]) nearPaper++;
          }
          if (!nearPaper) {
            const ny1 = Math.max(0, y - 4);
            const ny2 = Math.min(gh - 1, y + 4);
            if (isPaper[ny1 * gw + x] || isPaper[ny2 * gw + x]) nearPaper++;
          }
          if (nearPaper >= 1) {
            docInk[p] = 1;
            cnt++;
          }
        }
        rowInkCount[y] = cnt;
      }
    }

    const bands = [];
    const maxRowGap = Math.max(2, Math.round(gh * 0.012));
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
        if (gap > maxRowGap) {
          bands.push({ y1: bStart, y2: y - gap });
          inBand = false;
          gap = 0;
        }
      }
    }
    if (inBand) bands.push({ y1: bStart, y2: gh - 1 - gap });

    const rawLines = [];
    const maxHGap = Math.round(gw * (isCleanDocument ? 0.24 : 0.18));
    for (const b of bands) {
      const bh = b.y2 - b.y1 + 1;
      if (bh < 2 || bh > gh * 0.85) continue;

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
        if (sw < Math.max(10, Math.round(gw * 0.03)) || sw > gw * 0.995) continue;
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
            if (x > seg.x1 && (docInk[p - 1] !== docInk[p])) boxTrans++;
          }
        }
        const inkR = boxInk / boxArea;
        const paperR = boxPaper / boxArea;
        const skinR = boxSkin / boxArea;
        // 排除满屏细分割线（极扁且实心）
        if (bh <= 3 && sw > gw * 0.85 && inkR > 0.60) continue;
        const validLine = isCleanDocument
          ? (inkR >= 0.012 && inkR <= 0.85 && boxTrans >= 4)
          : (paperR >= 0.22 && (paperR + inkR) >= 0.65 && skinR < 0.14 && inkR >= 0.015 && inkR <= 0.72 && boxTrans >= 5);
        if (validLine) {
          rawLines.push({
            x1: seg.x1 / gw,
            y1: b.y1 / gh,
            x2: (seg.x2 + 1) / gw,
            y2: (b.y2 + 1) / gh
          });
        }
      }
    }

    const grouped = groupLinesIntoQuestions(rawLines, { isCleanDocument, aspect });
    return grouped.slice(0, 12).map((b, i) => ({
      ...b,
      label: `题目 ${i + 1}`
    }));
  }

  function getOcrGlyphTemplates() {
    if (H.cachedOcrTemplates) return H.cachedOcrTemplates;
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
    H.cachedOcrTemplates = templates;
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
    let brightLumSum = 0;
    let brightLumCnt = 0;
    let lumSum = 0;
    for (let i = 0; i < sw * sh; i++) {
      const idx = i * 4;
      const r = d[idx];
      const g = d[idx + 1];
      const b = d[idx + 2];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      const s = Math.max(r, g, b) - Math.min(r, g, b);
      lum[i] = l;
      sat[i] = s;
      lumSum += l;
      if (l >= 175 && s <= 40) {
        brightLumSum += l;
        brightLumCnt++;
      }
    }
    const bgLum = brightLumCnt >= sw * sh * 0.25 ? (brightLumSum / brightLumCnt) : (lumSum / (sw * sh));
    const thresh = Math.max(95, Math.min(192, bgLum - 42));
    const isGlyphInk = (x, y) => lum[y * sw + x] < thresh && sat[y * sw + x] < 65;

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
      if (aspect > 0.65 && gb.h < medianH * 0.92 && gb.h >= 4) {
        const yBandStart = Math.max(gb.y1 + 1, Math.floor(gb.y1 + gb.h * 0.28));
        const yBandEnd = Math.min(gb.y2 - 1, Math.ceil(gb.y2 - gb.h * 0.28));
        let foundEq = false;
        for (let testY = yBandStart; testY <= yBandEnd; testY++) {
          let midInk = 0, topInk = 0, botInk = 0;
          for (let x = gb.x1; x <= gb.x2; x++) {
            if (isGlyphInk(x, testY)) midInk++;
            for (let y = gb.y1; y < testY; y++) if (isGlyphInk(x, y)) topInk++;
            for (let y = testY + 1; y <= gb.y2; y++) if (isGlyphInk(x, y)) botInk++;
          }
          if (midInk <= 1 && topInk >= 2 && botInk >= 2) {
            foundEq = true;
            break;
          }
        }
        if (foundEq) {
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

  function isValidNormBox(b) {
    return Boolean(b && Number.isFinite(b.x) && Number.isFinite(b.y) && Number.isFinite(b.w) && Number.isFinite(b.h) && b.w > 0.04 && b.h > 0.03);
  }

  function fuseVisionQuestionsWithCv(cvBoxes, visionQuestions) {
    const vList = Array.isArray(visionQuestions) ? visionQuestions.slice(0, 12) : [];
    const cList = (Array.isArray(cvBoxes) ? cvBoxes : []).filter(isValidNormBox).slice(0, 12);

    const pickVisionLabel = (vq, idx) => (
      (vq && vq.label && String(vq.label).trim())
      || (vq && vq.studentAnswer && String(vq.studentAnswer).trim())
      || `题目 ${idx + 1}`
    );

    // 1. 若 AI 视觉识别确认整张图仅 1 道完整大题，优先用全部 CV 像素包络联合框与 Vision 框校验对齐
    if (vList.length === 1) {
      const vq = vList[0];
      const vb = isValidNormBox(vq && vq.box) ? vq.box : null;
      if (cList.length >= 1) {
        const ux1 = Math.min(...cList.map((b) => b.x));
        const uy1 = Math.min(...cList.map((b) => b.y));
        const ux2 = Math.max(...cList.map((b) => b.x + b.w));
        const uy2 = Math.max(...cList.map((b) => b.y + b.h));
        const unionBox = { x: ux1, y: uy1, w: ux2 - ux1, h: uy2 - uy1 };
        const unionCoversVision = !vb || (unionBox.w >= vb.w * 0.72 && unionBox.h >= vb.h * 0.65);
        const chosen = unionCoversVision ? unionBox : vb;
        return [{
          ...vq,
          box: { x: chosen.x, y: chosen.y, w: chosen.w, h: chosen.h },
          label: pickVisionLabel(vq, 0)
        }];
      }
      return [{
        ...vq,
        box: vb || { x: 0.04, y: 0.08, w: 0.92, h: 0.84 },
        label: pickVisionLabel(vq, 0)
      }];
    }

    // 2. 多题场景：仅当 CV 框与 Vision 框在位置、宽高尺寸均高度一致时才采用 CV 精修坐标，避免残缺小框覆盖整题框
    if (cList.length === vList.length && cList.length > 0) {
      const sortedCv = cList.slice().sort((a, b) => a.y - b.y);
      const sortedVision = vList.slice().sort((a, b) => ((a.box && a.box.y) || 0) - ((b.box && b.box.y) || 0));
      const aligned = sortedCv.every((cb, i) => {
        const vb = sortedVision[i].box;
        if (!isValidNormBox(vb)) return true;
        const topOk = Math.abs(cb.y - vb.y) <= 0.12;
        const botOk = Math.abs((cb.y + cb.h) - (vb.y + vb.h)) <= 0.15;
        const wRatio = Math.min(cb.w, vb.w) / Math.max(cb.w, vb.w);
        const hRatio = Math.min(cb.h, vb.h) / Math.max(cb.h, vb.h);
        return topOk && botOk && wRatio >= 0.65 && hRatio >= 0.60;
      });
      if (aligned) {
        return sortedVision.map((vq, i) => ({
          ...vq,
          box: { x: sortedCv[i].x, y: sortedCv[i].y, w: sortedCv[i].w, h: sortedCv[i].h },
          label: pickVisionLabel(vq, i)
        }));
      }
    }

    return vList.map((vq, i) => ({
      ...vq,
      box: isValidNormBox(vq && vq.box) ? vq.box : { x: 0.08, y: Math.min(0.85, 0.12 + i * 0.15), w: 0.84, h: 0.14 },
      label: pickVisionLabel(vq, i)
    }));
  }


  Object.assign(H, {
    renderDetectedQuestionBoxes,
    groupLinesIntoQuestions,
    detectQuestionBoxesFromCanvas,
    getOcrGlyphTemplates,
    recognizeEquationInCanvasBox,
    recognizeQuestionsFromCanvas,
    mapBoxesToUploadedContain,
    fuseVisionQuestionsWithCv
  });
})(window);
