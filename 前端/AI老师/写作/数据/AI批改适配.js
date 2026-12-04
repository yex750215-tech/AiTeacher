/**
 * AI 作文批改结果标准化与 AI 润色适配器
 */
(function (global) {
  'use strict';

  const Engine = global.EssayEngine = global.EssayEngine || {};

  function extractRawRubricScoresAndNotes(rawAi) {
    const rawScores = {};
    const rawBands = {};
    const rawNotes = {};
    if (!rawAi) return { rawScores, rawBands, rawNotes };

    const keyAlias = {
      content: 'content',
      '内容': 'content',
      language: 'language',
      '语言': 'language',
      expression: 'expression',
      '表达': 'expression',
      organisation: 'organisation',
      organization: 'organisation',
      structure: 'structure',
      '结构': 'structure',
      '组织': 'structure',
      '篇章组织': 'structure',
      features: 'features',
      '文体': 'features',
      mechanics: 'mechanics',
      '标字': 'mechanics',
      '标点字体': 'mechanics',
      '书写': 'mechanics',
      typos: 'typos',
      '错别字': 'typos'
    };

    const src = rawAi.rubricScores;
    if (src && typeof src === 'object' && !Array.isArray(src)) {
      Object.keys(src).forEach(k => {
        const rawKey = String(k).toLowerCase().trim();
        const key = keyAlias[rawKey] || rawKey;
        const v = src[k];
        if (v !== null && typeof v === 'object') {
          if (v.band) rawBands[key] = String(v.band).trim();
          if (v.score !== undefined && v.score !== null && v.score !== '') rawScores[key] = Number(v.score);
          if (v.note) rawNotes[key] = String(v.note);
        } else if (v !== undefined && v !== null && v !== '') {
          rawScores[key] = Number(v);
        }
      });
    }

    if (Array.isArray(rawAi.rubricBreakdown)) {
      rawAi.rubricBreakdown.forEach(item => {
        if (!item) return;
        const label = String(item.key || item.dim || '').toLowerCase();
        let normKey = '';
        if (label.includes('content') || label.includes('内容')) normKey = 'content';
        else if (label.includes('expression') || label.includes('表达')) normKey = 'expression';
        else if (label.includes('language') || label.includes('语言')) normKey = 'language';
        else if (label.includes('struct') || label.includes('结构')) normKey = 'structure';
        else if (label.includes('organ') || label.includes('组织')) normKey = 'organisation';
        else if (label.includes('feature') || label.includes('文体')) normKey = 'features';
        else if (label.includes('错别字') || label.includes('typo')) normKey = 'typos';
        else if (label.includes('mechanic') || label.includes('标字') || label.includes('标点') || label.includes('书写') || label.includes('拼写')) normKey = 'mechanics';
        if (normKey) {
          if (item.band && !rawBands[normKey]) rawBands[normKey] = String(item.band).trim();
          if (item.score !== undefined && rawScores[normKey] === undefined) rawScores[normKey] = Number(item.score);
          if (item.note && !rawNotes[normKey]) rawNotes[normKey] = String(item.note);
        }
      });
    }
    return { rawScores, rawBands, rawNotes };
  }

  function normalizeTextForGrounding(str, isEn) {
    let s = String(str || '')
      .replace(/[“”"'‘’`]/g, '')
      .replace(/[，,。\.！!？?；;：:、（）()【】\[\]—\-～~]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (isEn) s = s.toLowerCase();
    return s;
  }

  /**
   * 严格校验 AI 输出的引用句/错词/原句是否确实出自学生实际作答（fullText），严防胡编乱造
   */
  function isTextGroundedInEssay(snippet, fullText, subject) {
    const rawSnip = String(snippet || '').trim();
    const rawFull = String(fullText || '').trim();
    if (!rawSnip || !rawFull) return false;
    const isEn = subject === 'english';

    // 1. 直接子串精确匹配
    if (rawFull.includes(rawSnip)) return true;

    const normFull = normalizeTextForGrounding(rawFull, isEn);
    const compactFull = normFull.replace(/\s+/g, '');

    // 2. 拆分省略号片段（如 "A……B" 或 "A...B"）逐段核验
    const parts = rawSnip
      .split(/……|\.\.\./)
      .map(p => normalizeTextForGrounding(p, isEn))
      .filter(p => p.length >= (isEn ? 2 : 1));
    if (!parts.length) return false;

    const allPartsDirect = parts.every(p => {
      const compactP = p.replace(/\s+/g, '');
      return normFull.includes(p) || (compactP.length >= 2 && compactFull.includes(compactP));
    });
    if (allPartsDirect) return true;

    // 3. 长句容错（允许极少量标点/OCR 单字差异，但要求至少 75% 实词或双字片重合）
    const normSnip = normalizeTextForGrounding(rawSnip.replace(/……|\.\.\./g, ' '), isEn);
    if (isEn) {
      const snipTokens = normSnip.split(/\s+/).filter(w => w.length >= 2);
      if (snipTokens.length < 4) return false;
      const fullSet = new Set(normFull.split(/\s+/).filter(Boolean));
      const matched = snipTokens.filter(w => fullSet.has(w)).length;
      return (matched / snipTokens.length) >= 0.78;
    } else {
      const compactSnip = normSnip.replace(/\s+/g, '');
      if (compactSnip.length < 8) return false;
      let hit = 0;
      const total = compactSnip.length - 1;
      for (let i = 0; i < total; i++) {
        if (compactFull.includes(compactSnip.slice(i, i + 2))) hit += 1;
      }
      return total > 0 && (hit / total) >= 0.75;
    }
  }

  /**
   * 规范化校验 AI 批改返回的任意 JSON 结构：
   * 严格按学生实际作答校验每个模块，剔除胡编乱造内容，确定性执行考场评分封顶
   */
  function normalizeAnalyzedEssay({ rawAi, pageDataUrl, imageDataUrls, cameraDataUrl, subject, gradeLevel, fallbackEssayText, essayPrompt = '', hasHandwritingImage }) {
    const {
      getActiveWritingContext,
      countEssayWords,
      evaluateEnglishEssayRubric,
      evaluateChineseEssayRubric,
      buildStructuredOverallSections,
      buildDseFullReviewExtras
    } = Engine;
    const subj = subject === 'english' ? 'english' : 'chinese';
    const isEn = subj === 'english';
    const pageCount = Math.max(1, Array.isArray(imageDataUrls) && imageDataUrls.length ? imageDataUrls.length : 1);
    const hasImg = hasHandwritingImage !== undefined
      ? Boolean(hasHandwritingImage)
      : Boolean(pageDataUrl || (Array.isArray(imageDataUrls) && imageDataUrls.length));
    const cleanPrompt = String(essayPrompt || '').trim();
    const promptAudit = String((rawAi && rawAi.promptAudit) || '').trim();
    const fullText = String((rawAi && rawAi.fullText) || fallbackEssayText || '').trim();
    const isExplicitBlank = Boolean(rawAi && rawAi.isBlank) || fullText.length === 0;
    const title = String((rawAi && rawAi.title) || (isExplicitBlank ? (isEn ? 'Untitled Composition' : '未命名作文') : (isEn ? 'Student Composition' : '学生作文'))).trim();
    const wordCount = fullText ? countEssayWords(fullText, subj) : 0;
    const paragraphCount = fullText ? fullText.split(/\n+/).map(p => p.trim()).filter(Boolean).length : 0;

    const { grade, std } = getActiveWritingContext(subj, gradeLevel);

    const clamp01 = (v, min, max) => Math.max(min, Math.min(max, Number(v) || 0));
    const clampPageIdx = (v) => Math.max(0, Math.min(pageCount - 1, Math.floor(Number(v) || 0)));

    // 1. 严格校验 typos：必须真实存在于学生 fullText 中，且 wrong !== fix，严禁编造错处
    const seenTypoKey = new Set();
    const typos = !isExplicitBlank && Array.isArray(rawAi && rawAi.typos)
      ? rawAi.typos
          .filter(t => {
            if (!t) return false;
            const wrong = String(t.wrong || '').trim();
            const fix = String(t.fix || '').trim();
            if (!wrong || !fix || wrong === fix) return false;
            if (fullText && !isTextGroundedInEssay(wrong, fullText, subj)) return false;
            const pIdx = clampPageIdx(t.pageIdx);
            const dedup = `${pIdx}::${wrong}::${fix}`;
            if (seenTypoKey.has(dedup)) return false;
            seenTypoKey.add(dedup);
            return true;
          })
          .slice(0, 14)
          .map((t, i) => {
            const b = t.box || {};
            const pIdx = clampPageIdx(t.pageIdx);
            const item = {
              id: `typo_${i + 1}`,
              pageIdx: pIdx,
              wrong: String(t.wrong || '').trim(),
              fix: String(t.fix || '').trim(),
              reason: String(t.reason || '按考场规范订正用字或语法错误').trim(),
              box: {
                x: clamp01(b.x !== undefined ? b.x : (0.18 + (i % 3) * 0.24), 0.06, 0.86),
                y: clamp01(b.y !== undefined ? b.y : (0.18 + Math.floor(i / 3) * 0.14), 0.08, 0.86),
                w: clamp01(b.w || 0.08, 0.04, 0.24),
                h: clamp01(b.h || 0.05, 0.035, 0.14)
              }
            };
            if (t.category) item.category = String(t.category).trim().toLowerCase();
            if (t.severity) item.severity = String(t.severity).trim().toLowerCase();
            return item;
          })
      : [];

    // 2. 严格校验 sentences：每条原句必须真实出自学生 fullText，严禁编造虚假分句
    const rawSentences = !isExplicitBlank && Array.isArray(rawAi && rawAi.sentences) ? rawAi.sentences : [];
    const seenSentOrig = new Set();
    const sentences = rawSentences
      .filter(s => {
        if (!s) return false;
        const orig = String(s.original || '').trim();
        if (!orig) return false;
        if (fullText && !isTextGroundedInEssay(orig, fullText, subj)) return false;
        if (seenSentOrig.has(orig)) return false;
        seenSentOrig.add(orig);
        return true;
      })
      .slice(0, 12)
      .map((s, idx) => {
        const orig = String(s.original || '').trim();
        const pIdx = clampPageIdx(s.pageIdx);
        const r = s.lineRect || { x: 0.09, y: Math.min(0.78, 0.14 + (idx % 6) * 0.12), w: 0.8, h: 0.065 };
        const rect = {
          pageIdx: pIdx,
          x: clamp01(r.x, 0.04, 0.8),
          y: clamp01(r.y, 0.08, 0.86),
          w: clamp01(r.w || 0.78, 0.15, 0.88),
          h: clamp01(r.h || 0.06, 0.035, 0.18)
        };
        const containsTypo = typos.some(t => t.wrong && orig.includes(t.wrong));
        const isGood = s.type === 'good' && !containsTypo;
        return {
          id: idx + 1,
          pageIdx: pIdx,
          type: isGood ? 'good' : 'improve',
          original: orig,
          badgePos: { pageIdx: pIdx, x: Math.max(0.05, rect.x), y: Math.max(0.05, rect.y - 0.018) },
          underlines: [{ pageIdx: pIdx, x: rect.x, y: rect.y + rect.h, w: rect.w, color: isGood ? '#22d3ee' : '#f59e0b', style: isGood ? 'wavy' : 'solid' }],
          lineRects: [rect],
          tag: String(s.tag || (isGood ? '表达亮点点评' : '原句纠偏与优化')).trim(),
          suggestion: String(s.suggestion || '').trim(),
          polished: String(s.polished || orig).trim()
        };
      });

    // 3. 严格按考场评分标准与确定性封顶计算得分（严防评分偏高）
    let rubricEval = null;
    let radar = null;
    const rawRadarList = Array.isArray(rawAi && rawAi.radar) ? rawAi.radar : [];
    const { rawScores, rawBands, rawNotes } = extractRawRubricScoresAndNotes(rawAi);
    if (isEn && typeof evaluateEnglishEssayRubric === 'function') {
      rubricEval = evaluateEnglishEssayRubric({
        grade,
        fullText,
        title,
        detectedGenre: String((rawAi && rawAi.detectedGenre) || ''),
        wordCount,
        sentenceCount: sentences.length,
        rawScores,
        rawNotes,
        typos,
        isOffTopic: Boolean(rawAi && rawAi.isOffTopic),
        isBlank: isExplicitBlank,
        isCopyOnly: Boolean(rawAi && rawAi.isCopyOnly),
        missingFormat: Boolean(rawAi && rawAi.missingFormat),
        hasChinglish: Boolean(rawAi && rawAi.hasChinglish),
        hasRegisterMismatch: Boolean(rawAi && rawAi.hasRegisterMismatch),
        hasFormulaicLinkers: Boolean(rawAi && rawAi.hasFormulaicLinkers),
        hasPromptLifting: Boolean(rawAi && rawAi.hasPromptLifting),
        hasHandwritingImage: hasImg,
        typoCount: typos.length
      });
      radar = rubricEval.radar;
    } else if (!isEn && typeof evaluateChineseEssayRubric === 'function') {
      rubricEval = evaluateChineseEssayRubric({
        grade,
        fullText,
        title,
        detectedGenre: String((rawAi && rawAi.detectedGenre) || ''),
        wordCount,
        sentenceCount: sentences.length,
        rawScores,
        rawBands,
        rawNotes,
        radar: rawRadarList,
        isOffTopic: Boolean(rawAi && rawAi.isOffTopic),
        isBlank: isExplicitBlank,
        isCopyOnly: Boolean(rawAi && rawAi.isCopyOnly),
        missingFormat: Boolean(rawAi && rawAi.missingFormat),
        hasNameViolation: Boolean(rawAi && rawAi.hasNameViolation),
        hasRedundancy: Boolean(rawAi && rawAi.hasRedundancy),
        hasCantoneseColloquial: Boolean(rawAi && rawAi.hasCantoneseColloquial),
        hasSloganEnding: Boolean(rawAi && rawAi.hasSloganEnding),
        hasOutOfBounds: Boolean(rawAi && rawAi.hasOutOfBounds),
        hasHandwritingImage: hasImg,
        typoCount: typos.length
      });
      radar = rubricEval.radar;
    } else {
      radar = (std.radarDims || ['内容', '表达', '结构', '标点字体', '错别字']).map(name => ({
        name,
        grade: 'D',
        score: 0,
        warn: true
      }));
    }

    const isInvalidContent = Boolean(rubricEval && (rubricEval.isBlankU || rubricEval.isOffTopic || rubricEval.isCopyOnly));
    const oneStrength = isInvalidContent ? '' : String((rawAi && rawAi.oneStrength) || '').trim();
    const nextStepGoal = String((rawAi && rawAi.nextStepGoal) || '').trim();

    // 4. 严格校验 highlights：引用句必须真实存在于学生原文；空白/离题/抄题/确无亮点时返回 []，严禁硬夸或伪造
    const highlights = !isInvalidContent && Array.isArray(rawAi && rawAi.highlights)
      ? rawAi.highlights
          .filter(h => {
            if (!h) return false;
            const titleStr = String(h.title || '').trim();
            const detailStr = String(h.detail || '').trim();
            const quoteStr = String(h.quote || '').trim();
            if (!titleStr && !detailStr) return false;
            if (quoteStr && fullText && !isTextGroundedInEssay(quoteStr, fullText, subj)) return false;
            return true;
          })
          .slice(0, 5)
          .map(h => ({
            dimTag: String(h.dimTag || '原文亮点').trim(),
            quote: String(h.quote || '').trim(),
            title: String(h.title || '原文亮点').trim(),
            detail: String(h.detail || '').trim()
          }))
      : [];

    // 5. 严格校验 structureAnalysis：空白卷由确定性模块诚实报告；触发封顶/离题时同步第一张卡预警
    let structureAnalysisItems = !isExplicitBlank && Array.isArray(rawAi && rawAi.structureAnalysis) && rawAi.structureAnalysis.length
      ? rawAi.structureAnalysis
          .filter(it => it && (it.title || it.detail))
          .slice(0, 4)
          .map(it => ({
            tag: String(it.tag || '篇章剖析').trim(),
            title: String(it.title || '结构分析').trim(),
            status: String(it.status || '').trim(),
            warn: Boolean(it.warn),
            detail: String(it.detail || '').trim()
          }))
      : null;
    if (structureAnalysisItems && structureAnalysisItems.length) {
      const firstCard = structureAnalysisItems[0];
      if (cleanPrompt && promptAudit && !firstCard.detail.includes(promptAudit)) {
        firstCard.detail = `【审题核查】${promptAudit} ${firstCard.detail}`.trim();
      }
      if (rubricEval && (rubricEval.isOffTopic || rubricEval.isCopyOnly || (rubricEval.cappingAlerts && rubricEval.cappingAlerts.length))) {
        firstCard.warn = true;
        if (rubricEval.isCopyOnly) firstCard.status = '仅抄题目';
        else if (rubricEval.isOffTopic) firstCard.status = '离题封顶';
        const capStr = rubricEval.cappingAlerts.join('；');
        if (capStr && !firstCard.detail.includes(capStr)) {
          firstCard.detail = `${firstCard.detail}${firstCard.detail ? ' ' : ''}【考场规则】${capStr}。`;
        }
      }
    }

    // 6. 严格校验 expressionUpgrades：每条 original 必须真实出自学生原文，严禁编造示例原句
    const seenUpOrig = new Set();
    const expressionUpgrades = !isExplicitBlank && Array.isArray(rawAi && rawAi.expressionUpgrades)
      ? rawAi.expressionUpgrades
          .filter(it => {
            if (!it) return false;
            const orig = String(it.original || '').trim();
            const up = String(it.upgraded || '').trim();
            if (!orig || !up || orig === up) return false;
            if (fullText && !isTextGroundedInEssay(orig, fullText, subj)) return false;
            if (seenUpOrig.has(orig)) return false;
            seenUpOrig.add(orig);
            return true;
          })
          .slice(0, 4)
          .map(it => ({
            tag: String(it.tag || '原句表达升格').trim(),
            original: String(it.original || '').trim(),
            upgraded: String(it.upgraded || '').trim(),
            tip: String(it.tip || '').trim()
          }))
      : null;

    const customExtras = buildDseFullReviewExtras({
      subject: subj,
      tier: std.tier,
      grade,
      wordCount,
      paragraphCount,
      typos,
      sentences,
      radar,
      rubricEval,
      oneStrength,
      nextStepGoal,
      essayPrompt: cleanPrompt,
      promptAudit,
      structureAnalysisItems,
      expressionUpgrades: expressionUpgrades && expressionUpgrades.length ? expressionUpgrades : null,
      isCustom: true
    });

    // 7. 严格校验 suggestions：仅使用 AI 针对本篇的建议，缺失时仅依据真实封顶/错处/缺陷/薄弱维度生成（绝不编造模板）
    const aiDefects = Array.isArray(rawAi && rawAi.defects)
      ? rawAi.defects.map(d => String(d || '').trim()).filter(Boolean)
      : [];
    const buildFactualFallbackSuggestions = () => {
      const list = [];
      if (rubricEval && rubricEval.cappingAlerts && rubricEval.cappingAlerts.length) {
        list.push({
          priority: '优先修正',
          title: '优先解除考场封顶扣分项',
          detail: rubricEval.cappingAlerts.join('；') + '。'
        });
      }
      if (typos.length) {
        list.push({
          priority: list.length ? '重点订正' : '优先修正',
          title: isEn ? `逐一订正实检 ${typos.length} 处语法与拼写扣分点` : `逐一订正实检 ${typos.length} 处错别字与用词错误`,
          detail: `本次作答实检错处：${typos.slice(0, 5).map(t => `${t.wrong} → ${t.fix}`).join('；')}。建议先对照原稿订正，再复读核查同类错误。`
        });
      }
      if (aiDefects.length && list.length < 3) {
        list.push({
          priority: list.length ? '短板修正' : '优先修正',
          title: '针对本次作答主要失分短板修订',
          detail: aiDefects.slice(0, 3).join('；') + '。'
        });
      }
      if (nextStepGoal) {
        list.push({
          priority: list.length ? '提分目标' : '优先修正',
          title: '下一步核心提分方向',
          detail: nextStepGoal
        });
      } else if (rubricEval && rubricEval.dimensions && rubricEval.dimensions.length && !rubricEval.isBlankU) {
        const weakest = rubricEval.dimensions.slice().sort((a, b) => (a.score / Math.max(1, a.max)) - (b.score / Math.max(1, b.max)))[0];
        if (weakest) {
          list.push({
            priority: list.length ? '拓展提升' : '优先修正',
            title: `重点补强「${weakest.name.split(' ')[0]}」（当前 ${weakest.score}/${weakest.max}）`,
            detail: weakest.note || `对照【${rubricEval.spec.gradeKey}】评分档位，针对该维度短板修订原文。`
          });
        }
      }
      return list;
    };

    const suggestions = !isExplicitBlank && Array.isArray(rawAi && rawAi.suggestions) && rawAi.suggestions.length
      ? rawAi.suggestions
          .filter(s => s && (s.title || s.detail))
          .slice(0, 5)
          .map((s, idx) => ({
            priority: String(s.priority || (idx === 0 ? '优先修正' : '拓展提升')).trim(),
            title: String(s.title || '针对性提分建议').trim(),
            detail: String(s.detail || '').trim()
          }))
      : buildFactualFallbackSuggestions();

    // 8. 4 段式名师总评：第 1 段定档综述 100% 与真实字/词数、页数、得分、等级、封顶同步，杜绝 AI 算错或夸大
    const structuredDefaultSections = typeof buildStructuredOverallSections === 'function'
      ? buildStructuredOverallSections({
          subject: subj,
          grade,
          std,
          rubricEval,
          wordCount,
          pageCount,
          typos,
          radar,
          oneStrength,
          nextStepGoal,
          overallReview: String((rawAi && rawAi.overallReview) || '')
        })
      : [];

    let rawSections = structuredDefaultSections;
    if (!isInvalidContent && Array.isArray(rawAi && rawAi.overallSections) && rawAi.overallSections.length >= 2) {
      const mappedAi = rawAi.overallSections
        .map((sec, idx) => {
          if (idx === 0 && structuredDefaultSections[0]) {
            return structuredDefaultSections[0];
          }
          return {
            tag: String((sec && sec.tag) || ['定档综述', '亮点剖析', '失分诊断', '升格路径'][idx] || '点评').trim(),
            tone: String((sec && sec.tone) || ['blue', 'green', 'amber', 'indigo'][idx % 4]).trim(),
            text: String((sec && sec.text) || '').trim()
          };
        })
        .filter(s => s.text);
      if (mappedAi.length >= 2) rawSections = mappedAi;
    }

    const resolvedOverallReview = rawSections.length
      ? rawSections.map(s => `${s.tag}：${s.text}`).join('\n')
      : String((rawAi && rawAi.overallReview) || '').trim();

    // 9. 考场积累：仅保留 AI 针对本篇生成的有效积累，严禁塞入与原文无关的固定通用词表
    const accumulations = !isExplicitBlank && Array.isArray(rawAi && rawAi.accumulations) && rawAi.accumulations.length
      ? rawAi.accumulations
          .map(a => ({
            expr: String((a && a.expr) || '').trim(),
            note: String((a && a.note) || '').trim()
          }))
          .filter(a => a.expr)
          .slice(0, 5)
      : [];

    const radarAvg = radar.length
      ? Math.round(radar.reduce((acc, r) => acc + (Number.isFinite(Number(r.score)) ? Number(r.score) : 0), 0) / radar.length)
      : 0;

    return {
      sampleId: 'custom_essay_' + Date.now(),
      subject: subj,
      title,
      essayPrompt: cleanPrompt,
      gradeLabel: grade,
      dseStandard: std,
      rubricEval,
      scoreSummary: rubricEval ? rubricEval.scoreSummary : `${radarAvg}/100 分`,
      wordCount,
      cameraDataUrl: cameraDataUrl || pageDataUrl,
      pageDataUrl,
      fullText,
      radar,
      typos,
      sentences,
      overallReview: resolvedOverallReview,
      overallSections: rawSections,
      levelBadge: rubricEval ? rubricEval.levelBadge : customExtras.levelBadge,
      stageModules: customExtras.stageModules,
      highlights,
      suggestions,
      accumulations,
      polishResult: null
    };
  }

  async function analyzeUploadedEssay({ imageDataUrl, imageDataUrls, essayText, essayPrompt = '', subject, gradeLevel }) {
    const {
      getActiveWritingContext,
      buildEnglishRubricPromptBlock,
      buildChineseRubricPromptBlock,
      buildRubricScoreSchemaHint
    } = Engine;
    const { grade, std } = getActiveWritingContext(subject, gradeLevel);
    const urls = Array.isArray(imageDataUrls) && imageDataUrls.length
      ? imageDataUrls.filter(Boolean).slice(0, 4)
      : (imageDataUrl ? [imageDataUrl] : []);
    const primaryUrl = imageDataUrl || urls[0] || '';
    const cleanPrompt = String(essayPrompt || '').trim();
    const rubricPrompt = subject === 'english' && typeof buildEnglishRubricPromptBlock === 'function'
      ? buildEnglishRubricPromptBlock(grade, cleanPrompt)
      : (subject === 'chinese' && typeof buildChineseRubricPromptBlock === 'function'
          ? buildChineseRubricPromptBlock(grade, cleanPrompt)
          : '');
    const rubricScoreSchemaHint = typeof buildRubricScoreSchemaHint === 'function'
      ? buildRubricScoreSchemaHint(subject, grade)
      : '';
    if (global.AiBridge && typeof global.AiBridge.analyzeEssay === 'function') {
      const res = await global.AiBridge.analyzeEssay({
        imageDataUrl: primaryUrl,
        imageDataUrls: urls,
        essayText,
        essayPrompt: cleanPrompt,
        subject,
        gradeLevel: grade,
        rubricSummary: std.summaryLine,
        criteriaBullets: std.criteriaBullets,
        radarDims: std.radarDims,
        scaleLabel: std.scaleLabel,
        rubricPrompt,
        rubricScoreSchemaHint
      });
      if (res && res.ok) {
        const hasRecognizedText = Boolean(String(res.fullText || essayText || '').trim());
        if (!hasRecognizedText && !res.isBlank) {
          return {
            ok: false,
            error: '未能从照片中清晰识别出作文文字，请对焦重拍更清晰的照片后再试',
            essay: null
          };
        }
        return {
          ok: true,
          essay: normalizeAnalyzedEssay({
            rawAi: res,
            pageDataUrl: primaryUrl,
            imageDataUrls: urls,
            cameraDataUrl: primaryUrl,
            subject,
            gradeLevel: grade,
            fallbackEssayText: essayText,
            essayPrompt: cleanPrompt,
            hasHandwritingImage: urls.length > 0
          })
        };
      }
    }
    return {
      ok: false,
      error: 'AI 批改服务暂不可用或请求超时，无法完成真实识字与评核，请稍后重试',
      essay: null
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

  async function polishEssayWithAi({ essay, style = '考场升格', forceAi = false }) {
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

    // 离线智能兜底：合并各句润色版并提取至多 3 处分句润色点
    const sents = Array.isArray(essay.sentences) ? essay.sentences : [];
    const sep = essay.subject === 'english' ? ' ' : '';
    const merged = sents.map(s => s.polished || s.original).filter(Boolean).join(sep);
    const text = merged || essay.fullText || '';
    const fallbackHls = sents.slice(0, 3).map((s, idx) => {
      const snip = String(s.polished || s.original || '').trim();
      return {
        id: idx + 1,
        title: `润色点${idx + 1}：${s.tag || '词句优化与表达升格'}`,
        snippet: snip || text,
        reason: String(s.suggestion || '结合分句点评意见修正用词并加入细节刻画，使全文读起来更顺畅生动。')
      };
    });
    return {
      ok: false,
      title: essay.title,
      polishedText: text,
      highlights: alignHighlightsToText(text, fallbackHls.length ? fallbackHls : [{
        id: 1,
        title: '润色点1：考场升格表达优化',
        snippet: text,
        reason: '结合分句点评意见修正用词并加入细节刻画，使全文读起来更顺畅生动。'
      }])
    };
  }

  Object.assign(Engine, {
    isTextGroundedInEssay,
    normalizeAnalyzedEssay,
    analyzeUploadedEssay,
    polishEssayWithAi,
    alignHighlightsToText
  });
})(window);
