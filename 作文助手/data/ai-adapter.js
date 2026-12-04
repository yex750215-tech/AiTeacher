/**
 * AI 作文批改结果标准化与 AI 润色适配器
 */
(function (global) {
  'use strict';

  const Engine = global.EssayEngine = global.EssayEngine || {};

  /**
   * 规范化校验 AI 批改返回的任意 JSON 结构，补充缺省坐标或雷达维
   */
  function normalizeAnalyzedEssay({ rawAi, pageDataUrl, cameraDataUrl, subject, gradeLevel }) {
    const { getActiveWritingContext, countEssayWords, buildDseFullReviewExtras } = Engine;
    const subj = subject === 'english' ? 'english' : 'chinese';
    const fullText = String((rawAi && rawAi.fullText) || '').trim();
    const title = String((rawAi && rawAi.title) || (subj === 'english' ? 'My Composition' : '我的作文')).trim();
    const wordCount = Number(rawAi && rawAi.wordCount) || countEssayWords(fullText, subj) || 120;

    const { grade, std } = getActiveWritingContext(subj, gradeLevel);
    const defaultRadarNames = std.radarDims && std.radarDims.length === 5
      ? std.radarDims
      : (subj === 'english'
          ? ['Content 内容', 'Tone 语域', 'Language 语法', 'Organization', 'Lexis 词汇']
          : ['立意深邃', '内容饱满', '章法浑成', '辞章文采', '字词零误']);

    const rawRadar = Array.isArray(rawAi && rawAi.radar) ? rawAi.radar : [];
    const radar = defaultRadarNames.map((fallbackName, idx) => {
      const it = rawRadar[idx] || {};
      const score = Math.max(40, Math.min(98, Number(it.score) || (76 - idx * 4)));
      const radarGrade = String(it.grade || (score >= 86 ? 'A' : score >= 75 ? 'B' : 'C'));
      return {
        name: String(it.name || fallbackName),
        grade: radarGrade,
        score,
        warn: typeof it.warn === 'boolean' ? it.warn : score < 62
      };
    });

    const clamp01 = (v, min, max) => Math.max(min, Math.min(max, Number(v) || 0));
    const typos = Array.isArray(rawAi && rawAi.typos)
      ? rawAi.typos.filter(t => t && (t.wrong || t.fix)).slice(0, 12).map((t, i) => {
          const b = t.box || {};
          return {
            id: `typo_${i + 1}`,
            wrong: String(t.wrong || ''),
            fix: String(t.fix || ''),
            reason: String(t.reason || '建议修正用字与规范表达'),
            box: {
              x: clamp01(b.x !== undefined ? b.x : (0.2 + (i % 3) * 0.24), 0.06, 0.86),
              y: clamp01(b.y !== undefined ? b.y : (0.2 + Math.floor(i / 3) * 0.14), 0.08, 0.86),
              w: clamp01(b.w || 0.08, 0.04, 0.24),
              h: clamp01(b.h || 0.05, 0.035, 0.14)
            }
          };
        })
      : [];

    const rawSentences = Array.isArray(rawAi && rawAi.sentences) ? rawAi.sentences : [];
    const sentences = (rawSentences.length ? rawSentences : [
      {
        id: 1,
        type: 'improve',
        original: fullText ? fullText.slice(0, 42) : '第 1 关键句段',
        lineRect: { x: 0.1, y: 0.18, w: 0.78, h: 0.07 },
        tag: '优化词语、增加细节描写',
        suggestion: '可以尝试用更贴切的动词与感官比喻替代平白用词，让画面感更突出。',
        polished: '试着加入动作与神态描写，令句意更鲜活生动。'
      }
    ]).slice(0, 8).map((s, idx) => {
      const r = s.lineRect || { x: 0.09, y: Math.min(0.76, 0.16 + idx * 0.13), w: 0.8, h: 0.065 };
      const rect = {
        x: clamp01(r.x, 0.04, 0.8),
        y: clamp01(r.y, 0.08, 0.86),
        w: clamp01(r.w || 0.78, 0.15, 0.88),
        h: clamp01(r.h || 0.06, 0.035, 0.18)
      };
      const isGood = s.type === 'good';
      return {
        id: idx + 1,
        type: isGood ? 'good' : 'improve',
        original: String(s.original || `第 ${idx + 1} 句`),
        badgePos: { x: Math.max(0.05, rect.x), y: Math.max(0.05, rect.y - 0.018) },
        underlines: [{ x: rect.x, y: rect.y + rect.h, w: rect.w, color: isGood ? '#22d3ee' : '#f59e0b', style: isGood ? 'wavy' : 'solid' }],
        lineRects: [rect],
        tag: String(s.tag || (isGood ? '好词好句点评' : '优化词语、增加细节描写')),
        suggestion: String(s.suggestion || '建议适当补充具体细节并校验用词精准度。'),
        polished: String(s.polished || s.original || '')
      };
    });

    const highlights = Array.isArray(rawAi && rawAi.highlights) && rawAi.highlights.length
      ? rawAi.highlights
      : [{ title: '立意真实自然', detail: '围绕核心主题展开叙事，生活气息鲜明，表达真诚流畅。' }];
    const suggestions = Array.isArray(rawAi && rawAi.suggestions) && rawAi.suggestions.length
      ? rawAi.suggestions
      : [{ title: '打磨细节与用词', detail: '适当替换平淡词句，补充人物动作与心理刻画，可使文章更具感染力。' }];

    const customExtras = buildDseFullReviewExtras({
      subject: subj,
      tier: std.tier,
      grade,
      typos,
      sentences,
      radar,
      isCustom: true
    });

    return {
      sampleId: 'custom_essay_' + Date.now(),
      subject: subj,
      title,
      gradeLabel: String((rawAi && rawAi.gradeLabel) || grade || (subj === 'english' ? 'DSE英语写作' : 'DSE中文写作')),
      dseStandard: std,
      wordCount,
      cameraDataUrl: cameraDataUrl || pageDataUrl,
      pageDataUrl,
      fullText: fullText || sentences.map(s => s.original).join(' '),
      radar,
      typos,
      sentences,
      overallReview: String((rawAi && rawAi.overallReview) || 'AI 已完成全文识别与多维度批改，整体结构清晰、表达真挚；建议重点打磨标注句段的用词细节。'),
      levelBadge: String((rawAi && rawAi.levelBadge) || customExtras.levelBadge),
      stageModules: Array.isArray(rawAi && rawAi.stageModules) && rawAi.stageModules.length ? rawAi.stageModules : customExtras.stageModules,
      highlights,
      suggestions,
      polishResult: null
    };
  }

  async function analyzeUploadedEssay({ imageDataUrl, essayText, subject, gradeLevel }) {
    const { getActiveWritingContext } = Engine;
    const { grade, std } = getActiveWritingContext(subject, gradeLevel);
    if (global.AiBridge && typeof global.AiBridge.analyzeEssay === 'function') {
      const res = await global.AiBridge.analyzeEssay({
        imageDataUrl,
        essayText,
        subject,
        gradeLevel: grade,
        rubricSummary: std.summaryLine,
        criteriaBullets: std.criteriaBullets,
        radarDims: std.radarDims,
        scaleLabel: std.scaleLabel
      });
      if (res && res.ok) {
        return {
          ok: true,
          essay: normalizeAnalyzedEssay({
            rawAi: res,
            pageDataUrl: imageDataUrl,
            cameraDataUrl: imageDataUrl,
            subject,
            gradeLevel: grade
          })
        };
      }
    }
    return {
      ok: false,
      essay: normalizeAnalyzedEssay({
        rawAi: null,
        pageDataUrl: imageDataUrl,
        cameraDataUrl: imageDataUrl,
        subject,
        gradeLevel: grade
      })
    };
  }

  /**
   * 将 AI 返回的润色重点片段（highlights[].snippet）确定性映射到正文起止字符下标
   */
  function alignHighlightsToText(polishedText, rawHighlights) {
    const full = String(polishedText || '');
    const list = Array.isArray(rawHighlights) ? rawHighlights : [];
    const mapped = [];

    list.forEach((item, idx) => {
      if (!item || !item.title) return;
      const snippet = String(item.snippet || '').trim();
      let start = snippet ? full.indexOf(snippet) : -1;
      let end = start >= 0 ? start + snippet.length : -1;

      if (start < 0 && snippet.length >= 12) {
        const anchorHead = snippet.slice(0, 8);
        const anchorTail = snippet.slice(-8);
        const s0 = full.indexOf(anchorHead);
        const s1 = s0 >= 0 ? full.indexOf(anchorTail, s0 + anchorHead.length) : -1;
        if (s0 >= 0 && s1 >= s0) {
          start = s0;
          end = s1 + anchorTail.length;
        } else if (s0 >= 0) {
          start = s0;
          end = Math.min(full.length, s0 + snippet.length);
        }
      }

      if (start < 0) {
        start = 0;
        end = Math.min(full.length, Math.max(24, Math.floor(full.length / Math.max(1, list.length))));
      }

      mapped.push({
        id: Number(item.id) || (idx + 1),
        title: String(item.title),
        snippet: full.slice(start, end),
        reason: String(item.reason || '优化词汇与句式节奏，提升画面感与感染力。'),
        start,
        end
      });
    });

    return mapped;
  }

  async function polishEssayWithAi({ essay, style = '生动形象', forceAi = false }) {
    if (!essay) return null;
    if (!forceAi && essay.polishResult && essay.polishResult.polishedText) {
      return {
        ok: true,
        ...essay.polishResult,
        highlights: alignHighlightsToText(essay.polishResult.polishedText, essay.polishResult.highlights)
      };
    }

    if (global.AiBridge && typeof global.AiBridge.polishEssay === 'function') {
      const res = await global.AiBridge.polishEssay({
        title: essay.title,
        essayText: essay.fullText || (essay.sentences || []).map(s => s.original).join(''),
        subject: essay.subject,
        gradeLevel: essay.gradeLabel,
        style
      });
      if (res && res.ok && res.polishedText) {
        const cleanText = String(res.polishedText).trim();
        const highlights = alignHighlightsToText(cleanText, res.highlights);
        return {
          ok: true,
          title: String(res.title || essay.title),
          polishedText: cleanText,
          highlights: highlights.length
            ? highlights
            : alignHighlightsToText(cleanText, [{
                id: 1,
                title: `润色点1：${style}表达升格`,
                snippet: cleanText,
                reason: '全面修正错别字与语病，通过细腻动词、比喻修辞及连贯衔接提升整体文采与表现力。'
              }])
        };
      }
    }

    // 离线智能兜底：合并各句润色版
    const merged = (essay.sentences || []).map(s => s.polished || s.original).join(essay.subject === 'english' ? ' ' : '');
    const text = merged || essay.fullText || '';
    return {
      ok: false,
      title: essay.title,
      polishedText: text,
      highlights: alignHighlightsToText(text, [{
        id: 1,
        title: '润色点1：词句优化与细节升级',
        snippet: text,
        reason: '结合分句点评意见修正用词并加入细节刻画，使全文读起来更顺畅生动。'
      }])
    };
  }

  Object.assign(Engine, {
    analyzeUploadedEssay,
    polishEssayWithAi,
    alignHighlightsToText
  });
})(window);
