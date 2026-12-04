'use strict';

/**
 * 威学100 查词模块 — 拍照多模态文字与 Windows WinRT OCR 坐标融合对齐器 (后端/服务/拍照文字对齐.js)
 * 将 AI Vision 识别的高准确率文本/译文与 Windows Native OCR 的精确像素边框融合，
 * 修正大模型坐标漂移，并保留行级与词级锚点供前端 Canvas 像素精对齐。
 */

function clamp01(v, fallback = 0) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

function normalizeBox(b) {
  if (!b || typeof b !== 'object') return null;
  const x = clamp01(b.x, 0);
  const y = clamp01(b.y, 0);
  const w = Math.max(0.004, Math.min(1 - x, clamp01(b.w, 0.06)));
  const h = Math.max(0.008, Math.min(1 - y, clamp01(b.h, 0.03)));
  return {
    x: Number(x.toFixed(5)),
    y: Number(y.toFixed(5)),
    w: Number(w.toFixed(5)),
    h: Number(h.toFixed(5))
  };
}

function unionBoxes(boxes) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  boxes.forEach((b) => {
    if (!b) return;
    if (b.x < minX) minX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.x + b.w > maxX) maxX = b.x + b.w;
    if (b.y + b.h > maxY) maxY = b.y + b.h;
  });
  if (!Number.isFinite(minX)) return null;
  return normalizeBox({ x: minX, y: minY, w: maxX - minX, h: maxY - minY });
}

function estimateCharWeight(ch) {
  if (ch === ' ') return 0.34;
  if (/[ilIjt1.,;:'’`|!¡]/.test(ch)) return 0.33;
  if (/[fr()\[\]{}\-—/\\]/.test(ch)) return 0.46;
  if (/[sczvxykJ]/.test(ch)) return 0.67;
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

function normAlnum(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, '');
}

function diceSimilarity(a, b) {
  const s1 = normAlnum(a);
  const s2 = normAlnum(b);
  if (!s1 || !s2) return 0;
  if (s1 === s2) return 1;
  if (s1.includes(s2) || s2.includes(s1)) {
    return (2 * Math.min(s1.length, s2.length)) / (s1.length + s2.length);
  }
  const bigrams = new Map();
  for (let i = 0; i < s1.length - 1; i++) {
    const bg = s1.slice(i, i + 2);
    bigrams.set(bg, (bigrams.get(bg) || 0) + 1);
  }
  let matches = 0;
  for (let i = 0; i < s2.length - 1; i++) {
    const bg = s2.slice(i, i + 2);
    const cnt = bigrams.get(bg) || 0;
    if (cnt > 0) {
      bigrams.set(bg, cnt - 1);
      matches++;
    }
  }
  return (s1.length + s2.length - 2) > 0
    ? (2 * matches) / (s1.length + s2.length - 2)
    : 0;
}

function verticalOverlapRatio(a, b) {
  if (!a || !b) return 0;
  const top = Math.max(a.y, b.y);
  const bot = Math.min(a.y + a.h, b.y + b.h);
  if (bot <= top) return 0;
  return (bot - top) / Math.max(0.004, Math.min(a.h, b.h));
}

function horizontalOverlapRatio(a, b) {
  if (!a || !b) return 0;
  const left = Math.max(a.x, b.x);
  const right = Math.min(a.x + a.w, b.x + b.w);
  if (right <= left) return 0;
  return (right - left) / Math.max(0.004, Math.min(a.w, b.w));
}

function splitChunkIntoWords(chunkText) {
  const out = [];
  const tokenRegex = /[A-Za-z]+(?:['’-][A-Za-z]+)*/g;
  let m;
  while ((m = tokenRegex.exec(chunkText)) !== null) {
    out.push({
      word: m[0],
      startIdx: m.index,
      endIdx: m.index + m[0].length
    });
  }
  return out;
}

function tokenizeLineToChunks(rawText) {
  const chunks = [];
  const raw = String(rawText || '').trim();
  if (!raw) return chunks;
  // 按空白分段，并切分 em-dash 或斜杠连接的独立词
  const parts = raw.split(/\s+/).filter(Boolean);
  parts.forEach((part) => {
    const subParts = part.split(/(?<=[A-Za-z])(?=[—/])|(?<=[—/])(?=[A-Za-z])/).filter(Boolean);
    subParts.forEach((sp) => {
      chunks.push({
        raw: sp,
        weight: textVisualWeight(sp),
        words: splitChunkIntoWords(sp)
      });
    });
  });
  return chunks;
}

function emitWordsFromChunkAndBox(chunk, chunkBox, ocrMatched, hintMap, lineIndex, out) {
  if (!chunk || !chunkBox || !chunk.words.length) return;
  const totalW = textVisualWeight(chunk.raw);
  chunk.words.forEach((wInfo) => {
    const prefix = chunk.raw.slice(0, wInfo.startIdx);
    const startRatio = prefix ? textVisualWeight(prefix) / totalW : 0;
    const wordRatio = textVisualWeight(wInfo.word) / totalW;
    const wx = clamp01(chunkBox.x + chunkBox.w * startRatio, chunkBox.x);
    const ww = Math.max(0.005, Math.min(1 - wx, chunkBox.w * wordRatio));
    const hint = hintMap.get(wInfo.word.toLowerCase());
    out.push({
      text: wInfo.word,
      cleanWord: wInfo.word,
      box: {
        x: Number(wx.toFixed(5)),
        y: chunkBox.y,
        w: Number(ww.toFixed(5)),
        h: chunkBox.h
      },
      lineIndex,
      ocrMatched: Boolean(ocrMatched),
      uk: (hint && hint.uk) || '',
      us: (hint && hint.us) || '',
      brief: (hint && hint.brief) || ''
    });
  });
}

function sliceLineByProportionalWeights(rawText, lbox, hintMap, lineIndex, out) {
  const chunks = tokenizeLineToChunks(rawText);
  if (!chunks.length) return;
  const spaceW = estimateCharWeight(' ');
  const totalW = chunks.reduce((s, c) => s + c.weight, 0) + Math.max(0, chunks.length - 1) * spaceW;
  let curWeight = 0;
  chunks.forEach((ch, idx) => {
    const cx = clamp01(lbox.x + (lbox.w * curWeight) / totalW, lbox.x);
    const cw = Math.max(0.005, Math.min(1 - cx, (lbox.w * ch.weight) / totalW));
    const cbox = { x: cx, y: lbox.y, w: cw, h: lbox.h };
    emitWordsFromChunkAndBox(ch, cbox, false, hintMap, lineIndex, out);
    curWeight += ch.weight + (idx < chunks.length - 1 ? spaceW : 0);
  });
}

/**
 * 将 AI 行内词块对齐到该行 Windows OCR 单词/子词框
 * 统一双向动态规划：同时支持 N:1 合并拆分字（如 m|a|ny）、1:N 拆分粘连词（如 equalsbeing）、跳过 OCR 噪点与补全漏字
 */
function alignLineChunksWithOcrWords(rawText, lbox, ocrWords, hintMap, lineIndex, out) {
  const chunks = tokenizeLineToChunks(rawText);
  if (!chunks.length) return;
  if (!Array.isArray(ocrWords) || !ocrWords.length) {
    sliceLineByProportionalWeights(rawText, lbox, hintMap, lineIndex, out);
    return;
  }

  const N = chunks.length;
  const M = ocrWords.length;
  const spaceW = estimateCharWeight(' ');
  const totalChunkW = chunks.reduce((s, c) => s + c.weight, 0);
  const totalLineWWithSpaces = totalChunkW + Math.max(0, N - 1) * spaceW;
  const totalOcrBoxW = ocrWords.reduce((s, w) => s + Math.max(0.003, w.box.w), 0);
  const lineSpanX0 = Math.min(lbox.x, ocrWords[0].box.x);
  const lineSpanX1 = Math.max(lbox.x + lbox.w, ocrWords[M - 1].box.x + ocrWords[M - 1].box.w);
  const lineSpanW = Math.max(0.02, lineSpanX1 - lineSpanX0);

  if (totalChunkW <= 0 || totalOcrBoxW <= 0) {
    sliceLineByProportionalWeights(rawText, lbox, hintMap, lineIndex, out);
    return;
  }

  const prefixChunkW = new Float64Array(N + 1);
  const prefixChunkWithSp = new Float64Array(N + 1);
  for (let i = 0; i < N; i++) {
    prefixChunkW[i + 1] = prefixChunkW[i] + chunks[i].weight;
    prefixChunkWithSp[i + 1] = prefixChunkWithSp[i] + chunks[i].weight + (i < N - 1 ? spaceW : 0);
  }

  const INF = 1e9;
  const dp = Array.from({ length: N + 1 }, () => new Float64Array(M + 1).fill(INF));
  const back = Array.from({ length: N + 1 }, () => new Array(M + 1).fill(null));
  dp[0][0] = 0;

  for (let i = 0; i <= N; i++) {
    for (let j = 0; j <= M; j++) {
      const curCost = dp[i][j];
      if (curCost >= INF * 0.5) continue;

      const expStartRatio = prefixChunkWithSp[i] / Math.max(0.1, totalLineWWithSpaces);

      // 1. 合并模式：1 个 AI 词块 -> k (1..6) 个连续 OCR 框
      if (i < N) {
        const targetInkRatio = chunks[i].weight / totalChunkW;
        let ocrTxt = '';
        for (let k = 1; k <= 6 && j + k <= M; k++) {
          ocrTxt += ocrWords[j + k - 1].text;
          const spanX0 = ocrWords[j].box.x;
          const spanX1 = ocrWords[j + k - 1].box.x + ocrWords[j + k - 1].box.w;
          const spanInkW = Math.max(0.003, spanX1 - spanX0);
          const spanRatio = spanInkW / totalOcrBoxW;
          const actualStartRatio = (spanX0 - lineSpanX0) / lineSpanW;

          const widthErr = Math.abs(spanRatio - targetInkRatio) / Math.max(0.025, targetInkRatio);
          const posErr = Math.abs(actualStartRatio - expStartRatio);
          const sim = diceSimilarity(chunks[i].raw, ocrTxt);
          const stepCost = curCost + widthErr * 2.2 + posErr * 3.8 + (1 - sim) * 2.8 + (k > 1 ? 0.14 * (k - 1) : 0);

          if (stepCost < dp[i + 1][j + k]) {
            dp[i + 1][j + k] = stepCost;
            back[i + 1][j + k] = { pi: i, pj: j, op: 'merge', k };
          }
        }
      }

      // 2. 拆分模式：m (2..5) 个 AI 词块 -> 1 个粘连 OCR 框
      if (j < M && i + 2 <= N) {
        const ocrW = Math.max(0.003, ocrWords[j].box.w);
        const ocrInkRatio = ocrW / totalOcrBoxW;
        const actualStartRatio = (ocrWords[j].box.x - lineSpanX0) / lineSpanW;
        const posErr = Math.abs(actualStartRatio - expStartRatio);
        let mergedRaw = chunks[i].raw;

        for (let m = 2; m <= 5 && i + m <= N; m++) {
          mergedRaw += chunks[i + m - 1].raw;
          const spanChunkW = prefixChunkW[i + m] - prefixChunkW[i];
          const spanRatio = spanChunkW / totalChunkW;
          const widthErr = Math.abs(spanRatio - ocrInkRatio) / Math.max(0.03, ocrInkRatio);
          const sim = diceSimilarity(mergedRaw, ocrWords[j].text);
          const stepCost = curCost + widthErr * 2.2 + posErr * 3.8 + (1 - sim) * 2.8 + 0.35;

          if (stepCost < dp[i + m][j + 1]) {
            dp[i + m][j + 1] = stepCost;
            back[i + m][j + 1] = { pi: i, pj: j, op: 'split', m };
          }
        }
      }

      // 3. 跳过 OCR 噪点框（如孤立 | / 《 / 边框竖线）
      if (j < M) {
        const hasAlnum = Boolean(normAlnum(ocrWords[j].text));
        const skipPenalty = hasAlnum ? 3.8 : 1.3;
        if (curCost + skipPenalty < dp[i][j + 1]) {
          dp[i][j + 1] = curCost + skipPenalty;
          back[i][j + 1] = { pi: i, pj: j, op: 'skipOcr' };
        }
      }

      // 4. AI 词块未命中 OCR（如极小或偏淡词），留待邻域插值 + 前端像素吸附
      if (i < N) {
        const missPenalty = 3.2;
        if (curCost + missPenalty < dp[i + 1][j]) {
          dp[i + 1][j] = curCost + missPenalty;
          back[i + 1][j] = { pi: i, pj: j, op: 'missChunk' };
        }
      }
    }
  }

  if (dp[N][M] >= INF * 0.5) {
    sliceLineByProportionalWeights(rawText, lbox, hintMap, lineIndex, out);
    return;
  }

  // 回溯生成每个 chunk 的对齐框
  const chunkBoxes = new Array(N).fill(null);
  const chunkMatched = new Array(N).fill(false);
  let ci = N;
  let cj = M;
  while (ci > 0 || cj > 0) {
    const step = back[ci][cj];
    if (!step) break;
    if (step.op === 'merge') {
      const boxes = [];
      for (let t = step.pj; t < cj; t++) boxes.push(ocrWords[t].box);
      const ubox = unionBoxes(boxes);
      if (ubox) {
        chunkBoxes[step.pi] = { x: ubox.x, y: lbox.y, w: ubox.w, h: lbox.h };
        chunkMatched[step.pi] = true;
      }
    } else if (step.op === 'split') {
      const box = ocrWords[step.pj].box;
      let subTot = 0;
      for (let t = step.pi; t < ci; t++) {
        subTot += chunks[t].weight + (t < ci - 1 ? spaceW : 0);
      }
      let curW = 0;
      for (let t = step.pi; t < ci; t++) {
        const cx = clamp01(box.x + (box.w * curW) / Math.max(0.1, subTot), box.x);
        const cw = Math.max(0.005, Math.min(1 - cx, (box.w * chunks[t].weight) / Math.max(0.1, subTot)));
        chunkBoxes[t] = { x: cx, y: lbox.y, w: cw, h: lbox.h };
        chunkMatched[t] = false;
        curW += chunks[t].weight + (t < ci - 1 ? spaceW : 0);
      }
    }
    ci = step.pi;
    cj = step.pj;
  }

  // 对未命中的单个 AI 词块，根据左右已对齐邻居边界线性插值（禁止越界覆盖已匹配词）
  for (let i = 0; i < N; i++) {
    if (chunkBoxes[i]) continue;
    let prevIdx = i - 1;
    while (prevIdx >= 0 && !chunkBoxes[prevIdx]) prevIdx--;
    let nextIdx = i + 1;
    while (nextIdx < N && !chunkBoxes[nextIdx]) nextIdx++;

    const leftBound = prevIdx >= 0 ? (chunkBoxes[prevIdx].x + chunkBoxes[prevIdx].w) : lbox.x;
    const rightBound = nextIdx < N ? chunkBoxes[nextIdx].x : (lbox.x + lbox.w);
    const spanW = Math.max(0.006, rightBound - leftBound);
    const startIdx = prevIdx + 1;
    const endIdx = nextIdx - 1;

    let subTot = 0;
    for (let t = startIdx; t <= endIdx; t++) {
      subTot += chunks[t].weight + (t < endIdx ? spaceW : 0);
    }
    let curW = 0;
    for (let t = startIdx; t <= endIdx; t++) {
      const cx = clamp01(leftBound + (spanW * curW) / Math.max(0.1, subTot), leftBound);
      const cw = Math.max(0.005, Math.min(1 - cx, (spanW * chunks[t].weight) / Math.max(0.1, subTot)));
      chunkBoxes[t] = { x: cx, y: lbox.y, w: cw, h: lbox.h };
      chunkMatched[t] = false;
      curW += chunks[t].weight + (t < endIdx ? spaceW : 0);
    }
  }

  for (let i = 0; i < N; i++) {
    if (chunkBoxes[i]) {
      emitWordsFromChunkAndBox(chunks[i], chunkBoxes[i], chunkMatched[i], hintMap, lineIndex, out);
    }
  }
}

/**
 * 在文本中按目标比例最接近的空格处将合并行拆分为多行
 */
function splitTextAcrossLines(text, ocrLines) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const k = ocrLines.length;
  if (k <= 1 || words.length < k) return [String(text || '').trim()];

  const totalOcrW = ocrLines.reduce((s, ol) => s + Math.max(0.01, ol.box.w), 0);
  const totalTxtW = words.reduce((s, w) => s + w.length + 1, 0);
  const segments = [];
  let start = 0;
  let accRatio = 0;

  for (let i = 0; i < k - 1; i++) {
    accRatio += ocrLines[i].box.w / totalOcrW;
    const targetChars = accRatio * totalTxtW;
    let bestEnd = start + 1;
    let bestDiff = Infinity;
    let charAcc = 0;
    for (let j = 0; j < words.length; j++) {
      charAcc += words[j].length + 1;
      if (j + 1 > start && words.length - (j + 1) >= k - 1 - i) {
        const diff = Math.abs(charAcc - targetChars);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestEnd = j + 1;
        }
      }
    }
    segments.push(words.slice(start, bestEnd).join(' '));
    start = bestEnd;
  }
  segments.push(words.slice(start).join(' '));
  return segments;
}

/**
 * 融合 AI Vision 结果与 Windows Native OCR 结果
 */
function fuseOcrAndAiAnalysis(aiData, ocrData) {
  const hintMap = new Map();
  if (Array.isArray(aiData.wordHints)) {
    aiData.wordHints.forEach((h) => {
      if (!h || !h.word) return;
      const key = String(h.word).toLowerCase().replace(/^[^a-z]+|[^a-z]+$/gi, '');
      if (key) hintMap.set(key, h);
    });
  }

  const blocks = Array.isArray(aiData.blocks)
    ? aiData.blocks
        .map((b, idx) => {
          const box = normalizeBox(b && b.box);
          if (!box || (!b.original && !b.translated)) return null;
          return {
            id: b.id || idx + 1,
            original: String(b.original || '').trim(),
            translated: String(b.translated || '').trim(),
            box,
            isTitle: Boolean(b.isTitle)
          };
        })
        .filter(Boolean)
    : [];

  const ocrLines = (ocrData && ocrData.ok && Array.isArray(ocrData.lines))
    ? ocrData.lines
        .map((ln) => {
          const box = normalizeBox(ln && ln.box);
          if (!box || !ln.text) return null;
          const words = Array.isArray(ln.words)
            ? ln.words
                .map((w) => {
                  const wb = normalizeBox(w && w.box);
                  return wb && w.text ? { text: String(w.text), box: wb } : null;
                })
                .filter(Boolean)
            : [];
          return { text: String(ln.text).trim(), box, words };
        })
        .filter(Boolean)
    : [];

  const aiLinesRaw = Array.isArray(aiData.lines)
    ? aiData.lines
        .map((ln) => {
          const box = normalizeBox(ln && ln.box);
          const text = String((ln && ln.text) || '').trim();
          return box && text ? { text, box } : null;
        })
        .filter(Boolean)
    : [];

  const directWordsRaw = Array.isArray(aiData.words)
    ? aiData.words
        .map((item) => {
          if (!item || !item.text) return null;
          const box = normalizeBox(item.box);
          if (!box) return null;
          const raw = String(item.text).trim();
          const clean = raw.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
          if (!clean) return null;
          const hint = hintMap.get(clean.toLowerCase());
          return {
            text: raw,
            cleanWord: clean,
            box,
            ocrMatched: false,
            uk: item.uk || (hint && hint.uk) || '',
            us: item.us || (hint && hint.us) || '',
            brief: item.brief || (hint && hint.brief) || ''
          };
        })
        .filter(Boolean)
    : [];

  // 如果 AI 没有给出 lines，但有 blocks 和 ocrLines，尝试用 blocks 内的 ocrLines 恢复行列表
  let refinedLines = [];
  if (aiLinesRaw.length > 0) {
    const usedOcrIdx = new Set();
    aiLinesRaw.forEach((aiLine) => {
      // 检查是否有多个 OCR 行落在一个被合并的 AI line.box 内
      const overlappingOcr = [];
      ocrLines.forEach((ol, idx) => {
        if (usedOcrIdx.has(idx)) return;
        const cy = ol.box.y + ol.box.h / 2;
        const inY = cy >= aiLine.box.y - aiLine.box.h * 0.35 && cy <= aiLine.box.y + aiLine.box.h * 1.35;
        const hOv = horizontalOverlapRatio(aiLine.box, ol.box);
        if (inY && hOv > 0.25) {
          overlappingOcr.push({ idx, ol });
        }
      });

      // 如果有 2+ 个垂直分离的 OCR 行且合并文本匹配 AI 行文本，拆分成多条视觉行
      if (overlappingOcr.length >= 2) {
        const distinctRows = [];
        overlappingOcr
          .sort((a, b) => a.ol.box.y - b.ol.box.y)
          .forEach((entry) => {
            const last = distinctRows[distinctRows.length - 1];
            if (!last || verticalOverlapRatio(last.ol.box, entry.ol.box) < 0.35) {
              distinctRows.push(entry);
            }
          });
        if (distinctRows.length >= 2) {
          const combinedOcrText = distinctRows.map((d) => d.ol.text).join(' ');
          if (diceSimilarity(aiLine.text, combinedOcrText) >= 0.42) {
            const splitTexts = splitTextAcrossLines(aiLine.text, distinctRows.map((d) => d.ol));
            distinctRows.forEach((d, sIdx) => {
              usedOcrIdx.add(d.idx);
              refinedLines.push({
                text: splitTexts[sIdx] || d.ol.text,
                box: d.ol.box,
                ocrWords: d.ol.words,
                ocrSnapped: true
              });
            });
            return;
          }
        }
      }

      // 单行最优 OCR 匹配（容忍大模型约 ±12% 坐标漂移，同时结合文本相似度精确锁定）
      let bestIdx = -1;
      let bestScore = -1;
      ocrLines.forEach((ol, idx) => {
        if (usedOcrIdx.has(idx)) return;
        const sim = diceSimilarity(aiLine.text, ol.text);
        const aiCy = aiLine.box.y + aiLine.box.h / 2;
        const olCy = ol.box.y + ol.box.h / 2;
        const dy = Math.abs(aiCy - olCy);
        const hOv = horizontalOverlapRatio(aiLine.box, ol.box);
        const maxDy = sim >= 0.45 ? 0.14 : Math.max(0.08, aiLine.box.h * 2.5);
        if (dy > maxDy) return;
        if (sim < 0.30 && (verticalOverlapRatio(aiLine.box, ol.box) < 0.42 || hOv < 0.35)) return;
        const score = sim * 3.4 + (1 - Math.min(1, dy / maxDy)) * 1.4 + hOv * 0.8;
        if (score > bestScore) {
          bestScore = score;
          bestIdx = idx;
        }
      });

      if (bestIdx >= 0) {
        usedOcrIdx.add(bestIdx);
        const matched = ocrLines[bestIdx];
        refinedLines.push({
          text: aiLine.text,
          box: matched.box,
          ocrWords: matched.words,
          ocrSnapped: true
        });
      } else {
        refinedLines.push({
          text: aiLine.text,
          box: aiLine.box,
          ocrWords: [],
          ocrSnapped: false
        });
      }
    });

    // 若 OCR 检测到明确包含英文词但 AI 遗漏的视觉行，补入结果防止漏框
    ocrLines.forEach((ol, idx) => {
      if (usedOcrIdx.has(idx)) return;
      const enWords = String(ol.text || '').match(/[A-Za-z]{2,}/g);
      if (enWords && enWords.length >= 2) {
        refinedLines.push({
          text: ol.text,
          box: ol.box,
          ocrWords: ol.words,
          ocrSnapped: true
        });
      }
    });
    refinedLines.sort((a, b) => a.box.y - b.box.y);
  } else if (directWordsRaw.length === 0 && blocks.length > 0 && ocrLines.length > 0) {
    // 若 AI 未输出 lines 而只输出 blocks，结合空间位置与文本包含关系从 OCR 行还原行列表
    const usedOcrIdx = new Set();
    blocks.forEach((blk) => {
      const blkNorm = normAlnum(blk.original);
      const matched = [];
      ocrLines.forEach((ol, idx) => {
        if (usedOcrIdx.has(idx)) return;
        const cy = ol.box.y + ol.box.h / 2;
        const cx = ol.box.x + ol.box.w / 2;
        const geoMatch = (
          cy >= blk.box.y - 0.05 &&
          cy <= blk.box.y + blk.box.h + 0.05 &&
          cx >= blk.box.x - 0.06 &&
          cx <= blk.box.x + blk.box.w + 0.06
        );
        const olNorm = normAlnum(ol.text);
        const textMatch = Boolean(blkNorm && olNorm.length >= 8 && blkNorm.includes(olNorm.slice(0, Math.min(18, olNorm.length))));
        if (geoMatch || textMatch) {
          matched.push({ idx, ol });
        }
      });
      matched.sort((a, b) => a.ol.box.y - b.ol.box.y);
      if (matched.length > 0) {
        matched.forEach((m) => usedOcrIdx.add(m.idx));
        const splitTexts = splitTextAcrossLines(blk.original, matched.map((m) => m.ol));
        matched.forEach((m, idx) => {
          refinedLines.push({
            text: splitTexts[idx] || m.ol.text,
            box: m.ol.box,
            ocrWords: m.ol.words,
            ocrSnapped: true
          });
        });
      }
    });
    ocrLines.forEach((ol, idx) => {
      if (usedOcrIdx.has(idx)) return;
      const enWords = String(ol.text || '').match(/[A-Za-z]{2,}/g);
      if (enWords && enWords.length >= 1) {
        refinedLines.push({
          text: ol.text,
          box: ol.box,
          ocrWords: ol.words,
          ocrSnapped: true
        });
      }
    });
    refinedLines.sort((a, b) => a.box.y - b.box.y);
  }

  // 根据融合后的 lines 生成 words（若是少量独立单词模式则优先保留 directWordsRaw）
  const outWords = [];
  const snapDirectWordWithOcr = (dw) => {
    let bestBox = null;
    let bestScore = -1;
    ocrLines.forEach((ol) => {
      (ol.words || []).forEach((ow) => {
        const sim = diceSimilarity(dw.cleanWord, ow.text);
        if (sim < 0.55) return;
        const dist = Math.hypot(
          dw.box.x + dw.box.w / 2 - (ow.box.x + ow.box.w / 2),
          dw.box.y + dw.box.h / 2 - (ow.box.y + ow.box.h / 2)
        );
        if (dist < 0.14) {
          const score = sim * 2 - dist * 4;
          if (score > bestScore) {
            bestScore = score;
            bestBox = ow.box;
          }
        }
      });
    });
    return bestBox ? { ...dw, box: bestBox, ocrMatched: true } : dw;
  };

  if (directWordsRaw.length > 0 && directWordsRaw.length <= 24 && aiLinesRaw.length === 0 && ocrLines.length <= 4) {
    // 少数独立手写/卡片词：若恰好命中 OCR 词则纠偏，否则留给前端 Canvas 像素吸附
    directWordsRaw.forEach((dw) => outWords.push(snapDirectWordWithOcr(dw)));
  } else if (refinedLines.length > 0) {
    refinedLines.forEach((ln, lineIdx) => {
      alignLineChunksWithOcrWords(ln.text, ln.box, ln.ocrWords, hintMap, lineIdx, outWords);
    });
  } else if (directWordsRaw.length > 0) {
    directWordsRaw.forEach((dw) => outWords.push(snapDirectWordWithOcr(dw)));
  }

  // 用对齐后的行微调 blocks.box，让翻译覆盖块贴合段落正文
  if (blocks.length > 0 && refinedLines.length > 0) {
    blocks.forEach((blk) => {
      const blkWordsNorm = normAlnum(blk.original);
      const memberBoxes = [];
      refinedLines.forEach((ln) => {
        const cy = ln.box.y + ln.box.h / 2;
        const inRange = cy >= blk.box.y - 0.05 && cy <= blk.box.y + blk.box.h + 0.05
          && horizontalOverlapRatio(blk.box, ln.box) > 0.18;
        const lnNorm = normAlnum(ln.text);
        const textIncluded = blkWordsNorm && lnNorm && lnNorm.length >= 6 && blkWordsNorm.includes(lnNorm.slice(0, Math.min(24, lnNorm.length)));
        if ((inRange && (textIncluded || diceSimilarity(blk.original, ln.text) > 0.18 || blk.box.h > 0.03)) || textIncluded) {
          memberBoxes.push(ln.box);
        }
      });
      if (memberBoxes.length > 0) {
        const u = unionBoxes(memberBoxes);
        if (u) {
          blk.box = normalizeBox({
            x: Math.max(0, u.x - 0.004),
            y: Math.max(0, u.y - 0.003),
            w: Math.min(1, u.w + 0.008),
            h: Math.min(1, u.h + 0.006)
          });
        }
      }
    });
  }

  return {
    blocks,
    lines: refinedLines.map((ln) => ({
      text: ln.text,
      box: ln.box,
      ocrWords: (ln.ocrWords || []).map((w) => ({ text: w.text, box: w.box }))
    })),
    words: outWords.slice(0, 360),
    ocrTextAngle: (ocrData && ocrData.ok && Number.isFinite(ocrData.textAngle)) ? ocrData.textAngle : 0
  };
}

module.exports = {
  clamp01,
  normalizeBox,
  estimateCharWeight,
  textVisualWeight,
  fuseOcrAndAiAnalysis
};
