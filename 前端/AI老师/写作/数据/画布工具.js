/**
 * 仿手写作文稿纸公共 Canvas 绘制工具与像素级标注坐标对齐器
 */
(function (global) {
  'use strict';

  const Engine = global.EssayEngine = global.EssayEngine || {};

  function drawHandwritingLine(ctx, text, x, y, font, color = '#2a303a') {
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.9;
    ctx.fillText(text, x, y);
    ctx.globalAlpha = 0.2;
    ctx.fillText(text, x + 0.6, y + 0.5);
    ctx.restore();
  }

  function drawCuteDogDoodle(ctx, cx, cy) {
    ctx.save();
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.72)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 28, 34, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx - 28, cy - 42, 10, 18, 0.35, 0, Math.PI * 2);
    ctx.ellipse(cx + 28, cy - 42, 10, 18, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(51, 65, 85, 0.8)';
    ctx.beginPath();
    ctx.arc(cx - 12, cy - 31, 4.2, 0, Math.PI * 2);
    ctx.arc(cx + 12, cy - 31, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy - 20, 6, 0.1, Math.PI - 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(cx - 22, cy + 2, 44, 48, 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - 28, cy + 16, 8, 0, Math.PI * 2);
    ctx.arc(cx + 28, cy + 16, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function wrapParagraphToLines(ctx, paraText, maxW, isEn, indentFirst = true) {
    const clean = String(paraText || '').trim();
    if (!clean) return [];
    const lines = [];

    if (isEn) {
      const tokens = clean.split(/\s+/);
      let cur = indentFirst ? '    ' : '';
      for (let i = 0; i < tokens.length; i++) {
        const tok = tokens[i];
        const test = cur.trim() ? `${cur} ${tok}` : `${cur}${tok}`;
        if (ctx.measureText(test).width > maxW && cur.trim()) {
          lines.push(cur);
          cur = tok;
        } else {
          cur = test;
        }
      }
      if (cur.trim()) lines.push(cur);
    } else {
      let cur = indentFirst ? '　　' : '';
      for (let i = 0; i < clean.length; i++) {
        const ch = clean[i];
        const test = cur + ch;
        // 避让行首标点
        if (ctx.measureText(test).width > maxW && cur.trim() && !/[，。！？、；：”’》）]/.test(ch)) {
          lines.push(cur);
          cur = ch;
        } else {
          cur = test;
        }
      }
      if (cur.trim()) lines.push(cur);
    }
    return lines;
  }

  /**
   * 生成高清稿纸扫描页 (1000x1280，支持长作文自动分页) 与 16:10 平板取景合成图 (2000x1200, 零裁切)，
   * 并根据实际排版像素精确反算多页 typos[].box / pageIdx 与 sentences[].lineRects / underlines / pageIdx。
   */
  function renderRuledEssayPaper({
    subject = 'english',
    title = '',
    paragraphs = [],
    typos = [],
    sentences = [],
    showDogDoodle = false,
    indentFirst = true
  }) {
    const isEn = subject === 'english';
    const pw = 1000;
    const ph = 1280;

    const totalChars = paragraphs.join(' ').length;
    let fontSize = isEn ? 32 : 38;
    let lineStep = isEn ? 76 : 86;
    if (totalChars > 600) {
      fontSize = isEn ? 28 : 33;
      lineStep = isEn ? 62 : 70;
    } else if (totalChars > 360) {
      fontSize = isEn ? 30 : 35;
      lineStep = isEn ? 68 : 76;
    } else if (totalChars > 200) {
      fontSize = isEn ? 32 : 37;
      lineStep = isEn ? 76 : 84;
    } else {
      fontSize = isEn ? 34 : 40;
      lineStep = isEn ? 86 : 94;
    }

    const hwFont = isEn
      ? `italic 500 ${fontSize}px "Segoe Print", "Comic Sans MS", "Bradley Hand", cursive`
      : `500 ${fontSize}px "KaiTi", "STKaiti", "FangSong", serif`;
    const titleFont = isEn
      ? `700 ${Math.min(42, fontSize + 8)}px "Segoe Print", "Comic Sans MS", cursive`
      : `600 ${Math.min(46, fontSize + 8)}px "KaiTi", "STKaiti", serif`;

    const leftX = 76;
    const rightPad = 70;
    const maxW = pw - leftX - rightPad;

    const measureCanvas = document.createElement('canvas');
    measureCanvas.width = pw;
    measureCanvas.height = ph;
    const mctx = measureCanvas.getContext('2d');
    mctx.font = hwFont;

    const visualLines = [];
    paragraphs.forEach((p, pIdx) => {
      const wrapped = wrapParagraphToLines(mctx, p, maxW, isEn, indentFirst);
      wrapped.forEach((text, lIdx) => {
        visualLines.push({ text, pIdx, lIdx });
      });
    });

    const bottomLimit = ph - 82;
    const firstTopStart = 166;
    const nextTopStart = 114;
    const firstCap = Math.max(4, Math.floor((bottomLimit - firstTopStart) / lineStep) + 1);
    const nextCap = Math.max(5, Math.floor((bottomLimit - nextTopStart) / lineStep) + 1);

    // 将行分配到各页
    const pagesLines = [];
    let cursor = 0;
    while (cursor < visualLines.length || pagesLines.length === 0) {
      const pIdx = pagesLines.length;
      const cap = pIdx === 0 ? firstCap : nextCap;
      pagesLines.push(visualLines.slice(cursor, cursor + cap));
      cursor += cap;
      if (cursor >= visualLines.length) break;
    }
    const totalPages = pagesLines.length;

    const charPositions = [];
    let flatStr = '';
    const pageMetaList = [];
    const renderedPages = [];

    const cw = 2000;
    const ch = 1200;
    const drawH = 1040;
    const drawW = Math.round(drawH * (pw / ph));
    const drawX = Math.round((cw - drawW) / 2);
    const drawY = 114;
    const qL = ((drawX / cw) * 100).toFixed(1);
    const qR = (((drawX + drawW) / cw) * 100).toFixed(1);
    const qT = ((drawY / ch) * 100).toFixed(1);
    const qB = (((drawY + drawH) / ch) * 100).toFixed(1);
    const quadPoints = `${qL},${qT} ${qR},${qT} ${qR},${qB} ${qL},${qB}`;

    pagesLines.forEach((pLines, pageIdx) => {
      const pCanvas = document.createElement('canvas');
      pCanvas.width = pw;
      pCanvas.height = ph;
      const pctx = pCanvas.getContext('2d');
      const topStart = pageIdx === 0 ? firstTopStart : nextTopStart;

      // 纸张底色与边缘阴影
      const paperGrad = pctx.createLinearGradient(0, 0, pw, ph);
      if (isEn) {
        paperGrad.addColorStop(0, '#f6f8fc');
        paperGrad.addColorStop(0.5, '#fbfcfe');
        paperGrad.addColorStop(1, '#eaeff7');
      } else {
        paperGrad.addColorStop(0, '#f4f2ec');
        paperGrad.addColorStop(0.45, '#faf8f3');
        paperGrad.addColorStop(1, '#eae6dc');
      }
      pctx.fillStyle = paperGrad;
      pctx.fillRect(0, 0, pw, ph);

      const shade = pctx.createLinearGradient(0, 0, 56, 0);
      shade.addColorStop(0, 'rgba(60, 56, 48, 0.14)');
      shade.addColorStop(1, 'rgba(60, 56, 48, 0)');
      pctx.fillStyle = shade;
      pctx.fillRect(0, 0, 56, ph);

      if (isEn) {
        pctx.strokeStyle = 'rgba(239, 68, 68, 0.22)';
        pctx.lineWidth = 1.5;
        pctx.beginPath();
        pctx.moveTo(60, 44);
        pctx.lineTo(60, ph - 44);
        pctx.stroke();
      }

      // 横线
      const ruleOffset = Math.round(fontSize * 0.62);
      const totalRuled = Math.max(pLines.length + 1, Math.floor((bottomLimit - topStart) / lineStep));
      pctx.strokeStyle = isEn ? 'rgba(100, 116, 139, 0.32)' : 'rgba(136, 144, 156, 0.36)';
      pctx.lineWidth = 1.4;
      for (let i = 0; i <= totalRuled; i++) {
        const ly = topStart + i * lineStep + ruleOffset;
        if (ly > ph - 44) break;
        pctx.beginPath();
        pctx.moveTo(46, ly);
        pctx.lineTo(pw - 42, ly);
        pctx.stroke();
      }

      if (pageIdx === 0) {
        pctx.save();
        pctx.font = titleFont;
        const titleW = pctx.measureText(title).width;
        const titleX = Math.max(leftX, (pw - titleW) / 2);
        pctx.restore();
        drawHandwritingLine(pctx, title, titleX, 92, titleFont, '#1e293b');
      } else {
        const contLabel = isEn ? `${title} (Page ${pageIdx + 1})` : `${title}（续第 ${pageIdx + 1} 页）`;
        const contFont = isEn
          ? '500 21px "Segoe Print", "Comic Sans MS", sans-serif'
          : '500 22px "KaiTi", "STKaiti", serif';
        drawHandwritingLine(pctx, contLabel, leftX, 58, contFont, 'rgba(100, 116, 139, 0.78)');
      }

      pctx.font = hwFont;
      const lineMeta = pLines.map((ln, lIdx) => {
        const yMid = topStart + lIdx * lineStep;
        drawHandwritingLine(pctx, ln.text, leftX, yMid, hwFont, '#222834');
        return {
          pageIdx,
          lIdx,
          text: ln.text,
          x: leftX,
          yMid,
          top: yMid - fontSize * 0.56,
          height: fontSize * 1.15
        };
      });
      pageMetaList.push(lineMeta);

      if (showDogDoodle && pageIdx === totalPages - 1) {
        drawCuteDogDoodle(pctx, 845, 1085);
      }

      if (totalPages > 1) {
        pctx.save();
        pctx.font = '600 20px "PingFang SC", "Microsoft YaHei", sans-serif';
        pctx.fillStyle = 'rgba(100, 116, 139, 0.72)';
        pctx.textAlign = 'right';
        pctx.fillText(`第 ${pageIdx + 1} / ${totalPages} 页`, pw - 48, ph - 28);
        pctx.restore();
      }

      lineMeta.forEach((lm, lIdx) => {
        for (let c = 0; c < lm.text.length; c++) {
          charPositions.push({ pageIdx, lIdx, col: c });
          flatStr += lm.text[c];
        }
        const isLastGlobalLine = pageIdx === totalPages - 1 && lIdx === lineMeta.length - 1;
        if (!isLastGlobalLine && isEn) {
          charPositions.push({ pageIdx, lIdx, col: lm.text.length, isBreak: true });
          flatStr += ' ';
        }
      });

      // 合成 2000x1200 全屏取景图
      const cCanvas = document.createElement('canvas');
      cCanvas.width = cw;
      cCanvas.height = ch;
      const cctx = cCanvas.getContext('2d');

      const deskGrad = cctx.createLinearGradient(0, 0, cw, ch);
      deskGrad.addColorStop(0, '#c8c2b6');
      deskGrad.addColorStop(0.5, '#d6d0c4');
      deskGrad.addColorStop(1, '#b5ae9f');
      cctx.fillStyle = deskGrad;
      cctx.fillRect(0, 0, cw, ch);

      cctx.fillStyle = '#181a20';
      cctx.fillRect(0, 0, 480, 900);

      // 若有多页，底层略微绘制叠放纸张边缘效果
      if (totalPages > 1) {
        cctx.save();
        cctx.fillStyle = '#e2e8f0';
        cctx.fillRect(drawX + 12, drawY + 10, drawW, drawH);
        cctx.restore();
      }

      cctx.save();
      cctx.shadowColor = 'rgba(0,0,0,0.34)';
      cctx.shadowBlur = 32;
      cctx.shadowOffsetX = 8;
      cctx.shadowOffsetY = 14;
      cctx.drawImage(pCanvas, drawX, drawY, drawW, drawH);
      cctx.restore();

      renderedPages.push({
        pageIdx,
        pageDataUrl: pCanvas.toDataURL('image/jpeg', 0.92),
        cameraDataUrl: cCanvas.toDataURL('image/jpeg', 0.9),
        quadPoints
      });
    });

    const measureSlice = (pageIdx, lIdx, colStart, colEnd) => {
      const lm = pageMetaList[pageIdx][lIdx];
      mctx.font = hwFont;
      const prefixW = mctx.measureText(lm.text.slice(0, colStart)).width;
      const sliceW = Math.max(24, mctx.measureText(lm.text.slice(colStart, colEnd)).width);
      return {
        pageIdx,
        x: (lm.x + prefixW) / pw,
        y: lm.top / ph,
        w: Math.min(0.88, sliceW / pw),
        h: lm.height / ph
      };
    };

    const findSpanRects = (needle, occurrence = 0) => {
      const target = String(needle || '').trim();
      if (!target) return [];
      const cleanNeedle = target.replace(/\s+/g, isEn ? ' ' : '');
      if (!cleanNeedle) return [];

      let cleanStr = '';
      const cleanToPosIdx = [];
      let prevSpace = false;
      for (let i = 0; i < flatStr.length; i++) {
        const ch = flatStr[i];
        const isSp = /\s/.test(ch);
        if (isSp) {
          if (isEn && !prevSpace && cleanStr.length > 0) {
            cleanStr += ' ';
            cleanToPosIdx.push(i);
          }
          prevSpace = true;
        } else {
          cleanStr += ch;
          cleanToPosIdx.push(i);
          prevSpace = false;
        }
      }

      let from = 0;
      let hitCleanIdx = -1;
      for (let occ = 0; occ <= occurrence; occ++) {
        hitCleanIdx = cleanStr.indexOf(cleanNeedle, from);
        if (hitCleanIdx < 0) break;
        from = hitCleanIdx + Math.max(1, cleanNeedle.length);
      }

      if (hitCleanIdx < 0) return [];
      const hitStart = cleanToPosIdx[hitCleanIdx];
      const hitEnd = cleanToPosIdx[Math.min(cleanToPosIdx.length - 1, hitCleanIdx + cleanNeedle.length - 1)];

      const byLine = new Map();
      for (let p = hitStart; p <= hitEnd; p++) {
        const info = charPositions[p];
        if (!info || info.isBreak) continue;
        const mapKey = `${info.pageIdx}_${info.lIdx}`;
        if (!byLine.has(mapKey)) {
          byLine.set(mapKey, { pageIdx: info.pageIdx, lIdx: info.lIdx, start: info.col, end: info.col + 1 });
        } else {
          const cur = byLine.get(mapKey);
          cur.end = Math.max(cur.end, info.col + 1);
        }
      }

      const rects = [];
      byLine.forEach((span) => {
        rects.push(measureSlice(span.pageIdx, span.lIdx, span.start, span.end));
      });
      return rects;
    };

    const alignedTypos = (typos || []).map((t, idx) => {
      const rects = findSpanRects(t.matchText || t.wrong, t.occurrence || 0);
      const fallback = {
        pageIdx: 0,
        x: 0.16 + (idx % 3) * 0.24,
        y: Math.min(0.76, 0.2 + Math.floor(idx / 3) * 0.14),
        w: 0.09,
        h: 0.042
      };
      const r = rects[0] || fallback;
      return {
        ...t,
        pageIdx: r.pageIdx || 0,
        box: {
          x: Math.max(0.04, r.x - 0.005),
          y: Math.max(0.05, r.y - 0.004),
          w: Math.min(0.28, r.w + 0.01),
          h: Math.min(0.09, r.h + 0.008)
        }
      };
    });

    const alignedSentences = (sentences || []).map((s, idx) => {
      const rects = findSpanRects(s.matchText || s.original, s.occurrence || 0);
      const lineRects = rects.length
        ? rects
        : [{ pageIdx: 0, x: 0.08, y: Math.min(0.78, 0.18 + idx * 0.14), w: 0.80, h: 0.045 }];
      const isGood = s.type === 'good';
      const first = lineRects[0];
      return {
        ...s,
        pageIdx: first.pageIdx || 0,
        badgePos: {
          pageIdx: first.pageIdx || 0,
          x: Math.max(0.032, first.x - 0.034),
          y: Math.max(0.04, first.y - 0.014)
        },
        underlines: lineRects.map(r => ({
          pageIdx: r.pageIdx || 0,
          x: r.x,
          y: r.y + r.h,
          w: r.w,
          color: isGood ? '#22d3ee' : '#f59e0b',
          style: isGood ? 'wavy' : 'solid'
        })),
        lineRects
      };
    });

    return {
      pageDataUrl: renderedPages[0].pageDataUrl,
      cameraDataUrl: renderedPages[0].cameraDataUrl,
      quadPoints: renderedPages[0].quadPoints,
      pages: renderedPages,
      typos: alignedTypos,
      sentences: alignedSentences
    };
  }

  Engine._canvas = {
    drawHandwritingLine,
    drawCuteDogDoodle,
    renderRuledEssayPaper
  };
})(window);
