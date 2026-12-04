/**
 * 威学100 查词模块 — 前端 Canvas 像素墨迹框精对齐引擎 (前端/查词/数据/像素框精对齐.js)
 * 在展示拍照取词框之前，基于实际图像灰度像素与行内字距空隙（及手写连笔墨迹聚类），
 * 对 AI Vision / Windows OCR 返回的词框做亚单词级像素贴合修正，避免切字、漂移或漏框。
 */
(function (global) {
  'use strict';

  function clamp01(v, fallback) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback || 0;
    return Math.max(0, Math.min(1, n));
  }

  function estimateCharWeight(ch) {
    if (ch === ' ') return 0.34;
    if (/[ilIjt1.,;:'’`|!¡]/.test(ch)) return 0.34;
    if (/[fr()\[\]{}\-—/\\]/.test(ch)) return 0.48;
    if (/[sczvxykJ]/.test(ch)) return 0.68;
    if (/[mw]/.test(ch)) return 1.12;
    if (/[MW@]/.test(ch)) return 1.28;
    if (/[A-Z]/.test(ch)) return 0.96;
    if (/[\u4e00-\u9fff]/.test(ch)) return 1.38;
    return 0.78;
  }

  function textVisualWeight(str) {
    let sum = 0;
    for (const ch of String(str || '')) sum += estimateCharWeight(ch);
    return Math.max(0.35, sum);
  }

  function loadImageElement(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  /**
   * 计算区域内的局部自适应背景亮度与高对比度墨迹掩码（消除纸张明暗/书脊折痕渐变，并抑制实线/虚线横格）
   */
  function buildRoiInkMask(lum, cw, ch, rx0, ry0, rx1, ry1) {
    const rw = rx1 - rx0 + 1;
    const rh = ry1 - ry0 + 1;
    if (rw < 4 || rh < 4) return null;

    // 1. 快速判断局部极性（白底黑字 vs 暗底亮字）
    const globalHist = new Uint32Array(64);
    let globalSamples = 0;
    const stepX = rw > 360 ? 2 : 1;
    const stepY = rh > 360 ? 2 : 1;
    for (let y = ry0; y <= ry1; y += stepY) {
      const rowOff = y * cw;
      for (let x = rx0; x <= rx1; x += stepX) {
        globalHist[lum[rowOff + x] >> 2]++;
        globalSamples++;
      }
    }
    if (!globalSamples) return null;

    const histQuantile = (hist, total, q) => {
      const target = total * q;
      let acc = 0;
      for (let b = 0; b < 64; b++) {
        acc += hist[b];
        if (acc >= target) return b * 4 + 2;
      }
      return 252;
    };

    const gMed = histQuantile(globalHist, globalSamples, 0.5);
    const gP2 = histQuantile(globalHist, globalSamples, 0.02);
    const gP98 = histQuantile(globalHist, globalSamples, 0.98);
    const preferLightOnDark = gMed < 92 && (gP98 - gMed) > (gMed - gP2) * 1.35;

    // 2. 分块计算局部纸面背景亮度（自适应跟踪光照阴影、书脊折痕与纸页边界）
    const cell = 28;
    const gxCount = Math.max(1, Math.ceil(rw / cell));
    const gyCount = Math.max(1, Math.ceil(rh / cell));
    const cellBg = new Float32Array(gxCount * gyCount);
    const cellHist = new Uint32Array(64);

    for (let gy = 0; gy < gyCount; gy++) {
      const cy0 = gy * cell;
      const cy1 = Math.min(rh, cy0 + cell);
      for (let gx = 0; gx < gxCount; gx++) {
        const cx0 = gx * cell;
        const cx1 = Math.min(rw, cx0 + cell);
        cellHist.fill(0);
        let cnt = 0;
        for (let y = cy0; y < cy1; y++) {
          const rowOff = (ry0 + y) * cw + rx0;
          for (let x = cx0; x < cx1; x++) {
            cellHist[lum[rowOff + x] >> 2]++;
            cnt++;
          }
        }
        cellBg[gy * gxCount + gx] = cnt ? histQuantile(cellHist, cnt, preferLightOnDark ? 0.16 : 0.84) : gMed;
      }
    }

    // 计算每个像素相对于局部背景的高频对比度 diff
    const diffArr = new Uint8Array(rw * rh);
    const diffHist = new Uint32Array(64);
    for (let y = 0; y < rh; y++) {
      const fy = (y + 0.5) / cell - 0.5;
      const gy0 = Math.max(0, Math.min(gyCount - 1, Math.floor(fy)));
      const gy1 = Math.max(0, Math.min(gyCount - 1, gy0 + 1));
      const wy = Math.max(0, Math.min(1, fy - gy0));
      const srcOff = (ry0 + y) * cw + rx0;
      const dstOff = y * rw;

      for (let x = 0; x < rw; x++) {
        const fx = (x + 0.5) / cell - 0.5;
        const gx0 = Math.max(0, Math.min(gxCount - 1, Math.floor(fx)));
        const gx1 = Math.max(0, Math.min(gxCount - 1, gx0 + 1));
        const wx = Math.max(0, Math.min(1, fx - gx0));

        const b00 = cellBg[gy0 * gxCount + gx0];
        const b10 = cellBg[gy0 * gxCount + gx1];
        const b01 = cellBg[gy1 * gxCount + gx0];
        const b11 = cellBg[gy1 * gxCount + gx1];
        const bMin = Math.min(b00, b10, b01, b11);
        const bMax = Math.max(b00, b10, b01, b11);
        const v = lum[srcOff + x];

        let localBg;
        if (bMax - bMin > 46) {
          // 跨书脊折痕或暗色桌边阶跃边界时，取最接近像素的局部区域背景，避免涂抹出伪边界
          const candidates = [b00, b10, b01, b11];
          localBg = b00;
          let bestD = Math.abs(v - b00);
          for (let k = 1; k < 4; k++) {
            const d = Math.abs(v - candidates[k]);
            if (d < bestD) { bestD = d; localBg = candidates[k]; }
          }
        } else {
          const top = b00 * (1 - wx) + b10 * wx;
          const bot = b01 * (1 - wx) + b11 * wx;
          localBg = top * (1 - wy) + bot * wy;
        }

        const rawDiff = preferLightOnDark ? (v - localBg) : (localBg - v);
        const dClamped = rawDiff > 0 ? Math.min(255, rawDiff | 0) : 0;
        diffArr[dstOff + x] = dClamped;
        if (dClamped >= 10) diffHist[dClamped >> 2]++;
      }
    }

    // 3. 按高分位强墨迹反差确立自适应二值化阈值（兼容稀疏手写笔画，并自然剔除浅色笔记本横线）
    const totalPx = rw * rh;
    const minStrongCount = Math.max(4, Math.floor(totalPx * 0.0005));
    let accInk = 0;
    let strongDiff = 0;
    for (let b = 63; b >= 3; b--) {
      accInk += diffHist[b];
      if (accInk >= minStrongCount) {
        strongDiff = b * 4 + 2;
        break;
      }
    }
    if (strongDiff < 24) return null;

    const delta = Math.max(18, Math.min(68, Math.round(strongDiff * 0.38)));
    const mask = new Uint8Array(totalPx);
    const closedRowCounts = new Uint16Array(rh);

    for (let y = 0; y < rh; y++) {
      const off = y * rw;
      let lastInkX = -99;
      let closedCnt = 0;
      for (let x = 0; x < rw; x++) {
        if (diffArr[off + x] >= delta) {
          mask[off + x] = 1;
          // 水平桥接 <=5px 空隙以识别虚线/点阵格线
          if (x - lastInkX <= 5) closedCnt += (x - lastInkX);
          else closedCnt++;
          lastInkX = x;
        }
      }
      closedRowCounts[y] = Math.min(rw, closedCnt);
    }

    // 4. 抑制笔记本/四线三格的实线与虚线横向格线（闭运算行占空比 > 46% 且线高较细）
    const maxLineThick = Math.max(3, Math.round(ch * 0.0045));
    const isRuleRow = new Uint8Array(rh);
    let r = 0;
    while (r < rh) {
      if (closedRowCounts[r] > rw * 0.46) {
        let rEnd = r;
        while (rEnd + 1 < rh && closedRowCounts[rEnd + 1] > rw * 0.4) rEnd++;
        if (rEnd - r + 1 <= maxLineThick) {
          for (let k = r; k <= rEnd; k++) isRuleRow[k] = 1;
        }
        r = rEnd + 1;
      } else {
        r++;
      }
    }

    for (let y = 0; y < rh; y++) {
      if (!isRuleRow[y]) continue;
      const off = y * rw;
      for (let x = 0; x < rw; x++) {
        if (!mask[off + x]) continue;
        let hasStrokeNeighbor = false;
        for (let dy = -2; dy <= 2 && !hasStrokeNeighbor; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= rh || isRuleRow[ny]) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            if (nx >= 0 && nx < rw && mask[ny * rw + nx]) {
              hasStrokeNeighbor = true;
              break;
            }
          }
        }
        if (!hasStrokeNeighbor) mask[off + x] = 0;
      }
    }

    return { mask, rw, rh, rx0, ry0 };
  }

  function extractRunsFromCols(colInk, startX, endX) {
    const runs = [];
    let inRun = false;
    let rStart = 0;
    let mass = 0;
    for (let x = startX; x <= endX; x++) {
      if (colInk[x] > 0) {
        if (!inRun) {
          inRun = true;
          rStart = x;
          mass = colInk[x];
        } else {
          mass += colInk[x];
        }
      } else if (inRun) {
        runs.push({ x0: rStart, x1: x - 1, mass });
        inRun = false;
      }
    }
    if (inRun) runs.push({ x0: rStart, x1: endX, mass });
    return runs;
  }

  /**
   * 精对齐同一行上的所有单词框
   */
  function refineLineWords(lum, cw, ch, lineBox, lineWords, minTopPx, maxBotPx) {
    if (!lineBox || !lineWords || !lineWords.length) return;
    lineWords.sort((a, b) => a.box.x - b.box.x);

    const lineH = Math.max(10, lineBox.h * ch);
    const rx0 = Math.max(0, Math.floor((lineBox.x - 0.015) * cw));
    const rx1 = Math.min(cw - 1, Math.ceil((lineBox.x + lineBox.w + 0.015) * cw));
    const ry0 = Math.max(minTopPx, Math.floor((lineBox.y - lineBox.h * 0.42) * ch));
    const ry1 = Math.min(maxBotPx, Math.ceil((lineBox.y + lineBox.h * 1.42) * ch));

    const roi = buildRoiInkMask(lum, cw, ch, rx0, ry0, rx1, ry1);
    if (!roi) return;

    const { mask, rw, rh } = roi;
    const rowInk = new Uint16Array(rh);
    for (let y = 0; y < rh; y++) {
      let c = 0;
      const off = y * rw;
      for (let x = 0; x < rw; x++) c += mask[off + x];
      rowInk[y] = c;
    }

    // 围绕 lineBox 垂直中心提取行主体墨迹上下界（跳过行间空白）
    const targetCy = Math.max(0, Math.min(rh - 1, Math.round((lineBox.y + lineBox.h / 2) * ch - ry0)));
    let seedY = targetCy;
    let bestRowMass = -1;
    const searchHalf = Math.max(4, Math.round(lineH * 0.45));
    for (let y = Math.max(0, targetCy - searchHalf); y <= Math.min(rh - 1, targetCy + searchHalf); y++) {
      if (rowInk[y] > bestRowMass) {
        bestRowMass = rowInk[y];
        seedY = y;
      }
    }
    if (bestRowMass < 2) return;

    const rowThresh = Math.max(2, Math.floor(bestRowMass * 0.025));
    const maxVGap = Math.max(2, Math.round(lineH * 0.14));
    let y0 = seedY;
    let gap = 0;
    for (let y = seedY - 1; y >= 0; y--) {
      if (rowInk[y] >= rowThresh) {
        y0 = y;
        gap = 0;
      } else {
        gap++;
        if (gap > maxVGap) break;
      }
    }
    let y1 = seedY;
    gap = 0;
    for (let y = seedY + 1; y < rh; y++) {
      if (rowInk[y] >= rowThresh) {
        y1 = y;
        gap = 0;
      } else {
        gap++;
        if (gap > maxVGap) break;
      }
    }
    if (y1 - y0 < 4) return;

    // 统计 [y0..y1] 内每列墨迹像素数
    const colInk = new Uint16Array(rw);
    for (let x = 0; x < rw; x++) {
      let c = 0;
      for (let y = y0; y <= y1; y++) c += mask[y * rw + x];
      colInk[x] = c;
    }

    let runs = extractRunsFromCols(colInk, 0, rw - 1);
    if (!runs.length) return;

    // 剔除行首/行尾远离预设边界的极细边框噪点（如外框竖线）
    const expLeftLocal = Math.max(0, Math.round(lineBox.x * cw - rx0));
    const expRightLocal = Math.min(rw - 1, Math.round((lineBox.x + lineBox.w) * cw - rx0));
    const noiseGap = Math.max(6, lineH * 0.75);
    while (runs.length > 1) {
      const first = runs[0];
      const gapNext = runs[1].x0 - first.x1;
      if (first.x1 < expLeftLocal - 3 && (first.x1 - first.x0 + 1) <= 3 && gapNext > noiseGap) {
        runs.shift();
      } else {
        break;
      }
    }
    while (runs.length > 1) {
      const last = runs[runs.length - 1];
      const prev = runs[runs.length - 2];
      const gapPrev = last.x0 - prev.x1;
      if (last.x0 > expRightLocal + 3 && (last.x1 - last.x0 + 1) <= 3 && gapPrev > noiseGap) {
        runs.pop();
      } else {
        break;
      }
    }

    const N = lineWords.length;

    // 若粘连导致连通域少于词数，反复在最宽连通域的墨迹波谷处劈开直至达到至少 N 段
    if (runs.length < N) {
      let guard = 0;
      while (runs.length < N && guard < 12) {
        guard++;
        let widestIdx = -1;
        let widestW = 0;
        runs.forEach((run, idx) => {
          const w = run.x1 - run.x0 + 1;
          if (w > widestW && w >= 8) {
            widestW = w;
            widestIdx = idx;
          }
        });
        if (widestIdx < 0) break;
        const targetRun = runs[widestIdx];
        const margin = Math.max(2, Math.floor(widestW * 0.15));
        let minC = Infinity;
        let minIdx = -1;
        for (let x = targetRun.x0 + margin; x <= targetRun.x1 - margin; x++) {
          if (colInk[x] < minC) {
            minC = colInk[x];
            minIdx = x;
          }
        }
        if (minIdx <= targetRun.x0 + 1 || minIdx >= targetRun.x1 - 1) break;
        runs.splice(
          widestIdx,
          1,
          { x0: targetRun.x0, x1: minIdx - 1, mass: targetRun.mass * 0.5 },
          { x0: minIdx + 1, x1: targetRun.x1, mass: targetRun.mass * 0.5 }
        );
      }
    }

    const R = runs.length;
    if (R < N) {
      // 依然不足（极模糊场景）仅贴合行垂直上下界
      const absY0 = Math.max(0, ry0 + y0 - 2) / ch;
      const absH = Math.min(1 - absY0, (y1 - y0 + 5) / ch);
      lineWords.forEach((w) => {
        w.box.y = Number(absY0.toFixed(5));
        w.box.h = Number(absH.toFixed(5));
      });
      return;
    }

    // 根据行内最大 N-1 个间隙估测空格像素阈值
    const gaps = [];
    for (let r = 1; r < R; r++) {
      gaps.push(Math.max(0, runs[r].x0 - runs[r - 1].x1));
    }
    gaps.sort((a, b) => b - a);
    const nthGap = gaps[Math.min(gaps.length - 1, Math.max(0, N - 2))] || Math.max(3, lineH * 0.22);
    const estSpacePx = Math.max(2.5, Math.min(lineH * 0.72, nthGap));
    const spaceThresh = Math.max(2, estSpacePx * 0.52);

    const wWeights = lineWords.map((w) => textVisualWeight(w.text || w.cleanWord || 'word'));
    const spaceWeight = estimateCharWeight(' ');
    const totalWithSp = wWeights.reduce((s, v) => s + v, 0) + Math.max(0, N - 1) * spaceWeight;
    const prefixWithSp = new Float64Array(N + 1);
    for (let i = 0; i < N; i++) {
      prefixWithSp[i + 1] = prefixWithSp[i] + wWeights[i] + (i < N - 1 ? spaceWeight : 0);
    }

    const lineInkStart = runs[0].x0;
    const lineInkEnd = runs[R - 1].x1;
    const lineInkW = Math.max(8, lineInkEnd - lineInkStart);

    // 预计算每个 run 区间内的最大内部间隙
    const INF = 1e9;
    const dp = Array.from({ length: N + 1 }, () => new Float64Array(R + 1).fill(INF));
    const back = Array.from({ length: N + 1 }, () => new Int16Array(R + 1).fill(-1));
    dp[0][0] = 0;

    for (let i = 1; i <= N; i++) {
      const expStart = lineInkStart + lineInkW * (prefixWithSp[i - 1] / totalWithSp);
      const expEnd = lineInkStart + lineInkW * ((prefixWithSp[i - 1] + wWeights[i - 1]) / totalWithSp);
      const expW = Math.max(3, expEnd - expStart);
      const wordRaw = String(lineWords[i - 1].text || lineWords[i - 1].cleanWord || '');
      const allowsInternalGap = /[-—/]/.test(wordRaw);

      const ocrMatched = Boolean(lineWords[i - 1].ocrMatched);
      const ocrX0 = lineWords[i - 1].box.x * cw - rx0;
      const ocrX1 = (lineWords[i - 1].box.x + lineWords[i - 1].box.w) * cw - rx0;

      for (let r = i; r <= R - (N - i); r++) {
        let best = INF;
        let bestPrev = -1;
        let maxGapInside = 0;
        const minP = Math.max(i - 1, r - 28);

        for (let p = r - 1; p >= minP; p--) {
          if (p < r - 1) {
            const gIn = runs[p + 1].x0 - runs[p].x1;
            if (gIn > maxGapInside) maxGapInside = gIn;
            if (maxGapInside > spaceThresh * 2.6 && !allowsInternalGap && best < INF * 0.5) break;
          }
          if (dp[i - 1][p] >= INF * 0.5) continue;

          const gx0 = runs[p].x0;
          const gx1 = runs[r - 1].x1;
          const gw = Math.max(1, gx1 - gx0 + 1);

          const posErr = Math.abs(gx0 - expStart) / Math.max(8, lineH);
          const endErr = Math.abs(gx1 - expEnd) / Math.max(8, lineH);
          const widthErr = Math.abs(gw - expW) / Math.max(4, expW);

          // 左边界间隙惩罚（严禁在词内部小字距处切分！）
          let leftGapPenalty = 0;
          if (p > 0) {
            const leftGap = runs[p].x0 - runs[p - 1].x1;
            if (leftGap < spaceThresh) {
              leftGapPenalty = 4.8 * (1 - leftGap / Math.max(1, spaceThresh));
            } else {
              leftGapPenalty = -0.35;
            }
          }

          // 内部包含大空格惩罚（避免把两个空格分隔的词包进同一个框）
          let internalGapPenalty = 0;
          if (maxGapInside > spaceThresh * 1.15 && !allowsInternalGap) {
            internalGapPenalty = 5.2 * (maxGapInside / Math.max(1, spaceThresh));
          }

          // 若后端 OCR 已精确锁定此词，施加锚点引导（但允许去掉边框杂点或补回漏切首尾字母）
          const anchorPenalty = ocrMatched
            ? ((Math.abs(gx0 - ocrX0) + Math.abs(gx1 - ocrX1)) / Math.max(10, lineH)) * 0.85
            : 0;

          const stepCost =
            dp[i - 1][p] +
            posErr * 1.2 +
            endErr * 1.2 +
            widthErr * 1.9 +
            leftGapPenalty +
            internalGapPenalty +
            anchorPenalty;

          if (stepCost < best) {
            best = stepCost;
            bestPrev = p;
          }
        }
        dp[i][r] = best;
        back[i][r] = bestPrev;
      }
    }

    if (dp[N][R] >= INF * 0.5) return;

    const groups = new Array(N);
    let cur = R;
    for (let i = N; i >= 1; i--) {
      const prev = back[i][cur];
      groups[i - 1] = [prev, cur];
      cur = prev;
    }

    const maxPadX = Math.max(2, Math.min(4.5, lineH * 0.095));
    const padY = Math.max(2, Math.min(4, lineH * 0.09));
    const absY0 = Math.max(0, (ry0 + y0 - padY) / ch);
    const absH = Math.min(1 - absY0, (y1 - y0 + 1 + padY * 2) / ch);

    for (let i = 0; i < N; i++) {
      const [p, q] = groups[i];
      if (p < 0 || q <= p) continue;
      const gx0 = runs[p].x0;
      const gx1 = runs[q - 1].x1;
      const leftGap = p > 0 ? Math.max(0, gx0 - runs[p - 1].x1 - 1) : maxPadX * 2;
      const rightGap = q < R ? Math.max(0, runs[q].x0 - gx1 - 1) : maxPadX * 2;
      const padLeft = Math.min(maxPadX, Math.max(0.5, leftGap * 0.42));
      const padRight = Math.min(maxPadX, Math.max(0.5, rightGap * 0.42));
      const absX = Math.max(0, (rx0 + gx0 - padLeft) / cw);
      const absW = Math.min(1 - absX, (gx1 - gx0 + 1 + padLeft + padRight) / cw);
      lineWords[i].box = {
        x: Number(absX.toFixed(5)),
        y: Number(absY0.toFixed(5)),
        w: Number(absW.toFixed(5)),
        h: Number(absH.toFixed(5))
      };
    }
  }

  /**
   * 精对齐独立单词框（如手写本上的单独词汇，处理横格线并吸附周围墨迹集群）
   */
  function refineStandaloneWord(lum, cw, ch, word, allWords) {
    if (!word || !word.box || word.ocrMatched) return;
    const b = word.box;

    const padXNorm = Math.max(0.06, b.w * 0.65);
    const padYNorm = Math.max(0.04, b.h * 0.72);
    let minXNorm = Math.max(0, b.x - padXNorm);
    let maxXNorm = Math.min(1, b.x + b.w + padXNorm);
    let minYNorm = Math.max(0, b.y - padYNorm);
    let maxYNorm = Math.min(1, b.y + b.h + padYNorm);

    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;

    // 防止搜索区域越界侵入邻近词汇中心（严格区分同行左右邻居与同列上下邻居）
    allWords.forEach((other) => {
      if (!other || other === word || !other.box) return;
      const ob = other.box;
      const ocx = ob.x + ob.w / 2;
      const ocy = ob.y + ob.h / 2;
      const rawYOv = Math.min(b.y + b.h, ob.y + ob.h) - Math.max(b.y, ob.y);
      const rawXOv = Math.min(b.x + b.w, ob.x + ob.w) - Math.max(b.x, ob.x);
      const sameRow = rawYOv > Math.min(b.h, ob.h) * 0.42 && Math.abs(ocy - cy) <= Math.max(b.h, ob.h) * 0.55;
      const sameCol = rawXOv > 0 || Math.min(maxXNorm, ob.x + ob.w) > Math.max(minXNorm, ob.x);
      if (sameRow && Math.abs(ocx - cx) > 0.01) {
        const midX = (cx + ocx) / 2;
        if (ocx < cx) minXNorm = Math.max(minXNorm, midX);
        else maxXNorm = Math.min(maxXNorm, midX);
      }
      if (!sameRow && sameCol && Math.abs(ocy - cy) > 0.01) {
        const midY = (cy + ocy) / 2;
        if (ocy < cy) minYNorm = Math.max(minYNorm, midY);
        else maxYNorm = Math.min(maxYNorm, midY);
      }
    });

    const rx0 = Math.max(0, Math.floor(minXNorm * cw));
    const rx1 = Math.min(cw - 1, Math.ceil(maxXNorm * cw));
    const ry0 = Math.max(0, Math.floor(minYNorm * ch));
    const ry1 = Math.min(ch - 1, Math.ceil(maxYNorm * ch));
    const roi = buildRoiInkMask(lum, cw, ch, rx0, ry0, rx1, ry1);
    if (!roi) return;

    const { mask, rw, rh } = roi;
    const rowInk = new Uint16Array(rh);
    for (let y = 0; y < rh; y++) {
      let c = 0;
      const off = y * rw;
      for (let x = 0; x < rw; x++) c += mask[off + x];
      rowInk[y] = c;
    }

    const targetY = Math.max(0, Math.min(rh - 1, Math.round(cy * ch - ry0)));
    let seedY = targetY;
    let bestRowScore = -1;
    for (let y = 0; y < rh; y++) {
      if (rowInk[y] < 3) continue;
      const distPenalty = 1 + Math.abs(y - targetY) / Math.max(12, rh * 0.45);
      const score = rowInk[y] / distPenalty;
      if (score > bestRowScore) {
        bestRowScore = score;
        seedY = y;
      }
    }
    if (bestRowScore <= 0) return;

    const maxVGap = Math.max(4, Math.round(ch * 0.009));
    let wy0 = seedY;
    let gap = 0;
    for (let y = seedY - 1; y >= 0; y--) {
      if (rowInk[y] >= 2) { wy0 = y; gap = 0; } else { gap++; if (gap > maxVGap) break; }
    }
    let wy1 = seedY;
    gap = 0;
    for (let y = seedY + 1; y < rh; y++) {
      if (rowInk[y] >= 2) { wy1 = y; gap = 0; } else { gap++; if (gap > maxVGap) break; }
    }
    if (wy1 - wy0 < 6) return;

    const colInk = new Uint16Array(rw);
    for (let x = 0; x < rw; x++) {
      let c = 0;
      for (let y = wy0; y <= wy1; y++) c += mask[y * rw + x];
      colInk[x] = c;
    }
    const runs = extractRunsFromCols(colInk, 0, rw - 1);
    if (!runs.length) return;

    // 合并属于同一词的相邻字母笔画（手写间距最大允许 ~0.42 倍词高）
    const mergeGap = Math.max(8, Math.round((wy1 - wy0) * 0.42));
    const clusters = [];
    runs.forEach((run) => {
      const last = clusters[clusters.length - 1];
      if (last && run.x0 - last.x1 <= mergeGap) {
        last.x1 = run.x1;
        last.mass += run.mass;
      } else {
        clusters.push({ ...run });
      }
    });

    const targetX = Math.max(0, Math.min(rw - 1, Math.round(cx * cw - rx0)));
    let bestCluster = null;
    let bestClusterScore = -1;
    clusters.forEach((cl) => {
      const clCenter = (cl.x0 + cl.x1) / 2;
      const dist = Math.abs(clCenter - targetX);
      const score = cl.mass / (1 + dist / Math.max(20, rw * 0.35));
      if (score > bestClusterScore) {
        bestClusterScore = score;
        bestCluster = cl;
      }
    });
    if (!bestCluster || bestCluster.x1 - bestCluster.x0 < 8) return;

    // 在最终水平集群范围内再精确收缩上下界
    let tightY0 = wy1;
    let tightY1 = wy0;
    for (let y = wy0; y <= wy1; y++) {
      const off = y * rw;
      let hasInk = false;
      for (let x = bestCluster.x0; x <= bestCluster.x1; x++) {
        if (mask[off + x]) { hasInk = true; break; }
      }
      if (hasInk) {
        if (y < tightY0) tightY0 = y;
        if (y > tightY1) tightY1 = y;
      }
    }
    if (tightY1 <= tightY0) return;

    const padPxX = Math.max(4, Math.round((tightY1 - tightY0) * 0.14));
    const padPxY = Math.max(3, Math.round((tightY1 - tightY0) * 0.1));
    const finalX = Math.max(0, (rx0 + bestCluster.x0 - padPxX) / cw);
    const finalY = Math.max(0, (ry0 + tightY0 - padPxY) / ch);
    const finalW = Math.min(1 - finalX, (bestCluster.x1 - bestCluster.x0 + 1 + padPxX * 2) / cw);
    const finalH = Math.min(1 - finalY, (tightY1 - tightY0 + 1 + padPxY * 2) / ch);

    if (finalW >= 0.012 && finalH >= 0.012) {
      word.box = {
        x: Number(clamp01(finalX, b.x).toFixed(5)),
        y: Number(clamp01(finalY, b.y).toFixed(5)),
        w: Number(clamp01(finalW, b.w).toFixed(5)),
        h: Number(clamp01(finalH, b.h).toFixed(5))
      };
    }
  }

  /**
   * 入口：基于图像实际墨迹对识别出的词框做精对齐
   */
  async function refineAnalysisWithImagePixels(dataUrl, analysis) {
    if (!dataUrl || !analysis || !Array.isArray(analysis.words) || !analysis.words.length) {
      return analysis;
    }

    const img = await loadImageElement(dataUrl);
    if (!img || !img.naturalWidth || !img.naturalHeight) return analysis;

    const natW = img.naturalWidth;
    const natH = img.naturalHeight;
    const scale = Math.min(1, 1600 / Math.max(natW, natH));
    const cw = Math.max(120, Math.round(natW * scale));
    const ch = Math.max(120, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return analysis;
    ctx.drawImage(img, 0, 0, cw, ch);

    const rgba = ctx.getImageData(0, 0, cw, ch).data;
    const lum = new Uint8Array(cw * ch);
    for (let i = 0, p = 0; i < lum.length; i++, p += 4) {
      lum[i] = (rgba[p] * 77 + rgba[p + 1] * 150 + rgba[p + 2] * 29) >> 8;
    }

    const lines = Array.isArray(analysis.lines) ? analysis.lines : [];
    const lineGroups = new Map();
    const standaloneWords = [];

    analysis.words.forEach((w) => {
      if (!w || !w.box) return;
      if (typeof w.lineIndex === 'number' && lines[w.lineIndex]) {
        if (!lineGroups.has(w.lineIndex)) lineGroups.set(w.lineIndex, []);
        lineGroups.get(w.lineIndex).push(w);
      } else {
        standaloneWords.push(w);
      }
    });

    // 若返回词没有 lineIndex，但同一水平线上聚集 >= 3 个词，也自动聚合成虚拟行进行行内空隙对齐
    if (lineGroups.size === 0 && standaloneWords.length >= 4) {
      const sorted = standaloneWords.slice().sort((a, b) => a.box.y - b.box.y);
      const virtualRows = [];
      sorted.forEach((w) => {
        const cy = w.box.y + w.box.h / 2;
        const hit = virtualRows.find((vr) => Math.abs(cy - vr.cy) <= Math.max(w.box.h, vr.h) * 0.55);
        if (hit) {
          hit.words.push(w);
          hit.cy = hit.words.reduce((s, it) => s + it.box.y + it.box.h / 2, 0) / hit.words.length;
        } else {
          virtualRows.push({ cy, h: w.box.h, words: [w] });
        }
      });

      const realStandalones = [];
      const rowEntries = [];
      virtualRows.forEach((vr) => {
        if (vr.words.length >= 3) {
          let minX = 1, minY = 1, maxX = 0, maxY = 0;
          vr.words.forEach((w) => {
            if (w.box.x < minX) minX = w.box.x;
            if (w.box.y < minY) minY = w.box.y;
            if (w.box.x + w.box.w > maxX) maxX = w.box.x + w.box.w;
            if (w.box.y + w.box.h > maxY) maxY = w.box.y + w.box.h;
          });
          rowEntries.push({
            box: { x: minX, y: minY, w: Math.max(0.02, maxX - minX), h: Math.max(0.012, maxY - minY) },
            words: vr.words
          });
        } else {
          realStandalones.push(...vr.words);
        }
      });

      rowEntries.sort((a, b) => a.box.y - b.box.y);
      rowEntries.forEach((entry, idx) => {
        const prev = rowEntries[idx - 1];
        const next = rowEntries[idx + 1];
        const minTop = prev ? Math.floor(((prev.box.y + prev.box.h + entry.box.y) / 2) * ch) : 0;
        const maxBot = next ? Math.ceil(((entry.box.y + entry.box.h + next.box.y) / 2) * ch) : ch - 1;
        refineLineWords(lum, cw, ch, entry.box, entry.words, minTop, maxBot);
      });
      realStandalones.forEach((w) => refineStandaloneWord(lum, cw, ch, w, analysis.words));
      return analysis;
    }

    // 处理带行信息的行群组
    const sortedLineIndices = Array.from(lineGroups.keys()).sort((a, b) => lines[a].box.y - lines[b].box.y);
    sortedLineIndices.forEach((lineIdx, pos) => {
      const lbox = lines[lineIdx].box;
      const prevL = pos > 0 ? lines[sortedLineIndices[pos - 1]].box : null;
      const nextL = pos + 1 < sortedLineIndices.length ? lines[sortedLineIndices[pos + 1]].box : null;
      const minTop = prevL ? Math.floor(((prevL.y + prevL.h + lbox.y) / 2) * ch) : 0;
      const maxBot = nextL ? Math.ceil(((lbox.y + lbox.h + nextL.y) / 2) * ch) : ch - 1;
      refineLineWords(lum, cw, ch, lbox, lineGroups.get(lineIdx), minTop, maxBot);
    });

    standaloneWords.forEach((w) => refineStandaloneWord(lum, cw, ch, w, analysis.words));
    return analysis;
  }

  global.DictPhotoPixelSnap = {
    refineAnalysisWithImagePixels
  };
})(window);
