/**
 * DSE 备考思路与 Part B 动态定档/降阶追问引擎 (前端/AI老师/口语/脚本/DSE/评分/考场动态出题与降阶.js)
 */
(function (global) {
  'use strict';
  const D = global.DseEngine;
  const HKEAA_OFFICIAL_BANDS = D.HKEAA_OFFICIAL_BANDS;
  const HKEAA_RUBRIC_PROMPT_SUMMARY = D.HKEAA_RUBRIC_PROMPT_SUMMARY;
  const DSE_PAPERS = D.DSE_PAPERS;
  const DSE_PAST_PAPERS = D.DSE_PAST_PAPERS;
  const scoreTotalToDseLevel = (...a) => D.scoreTotalToDseLevel(...a);
  const getGradeContext = (...a) => D.getGradeContext(...a);
  const callDseAi = (...a) => D.callDseAi(...a);
  const saveMockHistoryItem = (...a) => D.saveMockHistoryItem(...a);
  const extractCleanEnglishText = (...a) => D.extractCleanEnglishText(...a);
  const enrichReportDiagnostics = (...a) => D.enrichReportDiagnostics(...a);

  const _NS = (D._scoring = D._scoring || {});

  const analyzeCandidateTextMetrics = (...a) => _NS.analyzeCandidateTextMetrics(...a);
  const evaluatePartADrill = (...a) => _NS.evaluatePartADrill(...a);
  const evaluatePartBResponse = (...a) => _NS.evaluatePartBResponse(...a);
  const evaluateFullMock = (...a) => _NS.evaluateFullMock(...a);

  /* ==================== 11. AI 实时备考思路 + Part B 考场动态联动追问 ==================== */
  async function generatePrepGuidance(paper, prepNotes = '') {
    if (!paper) return { ok: false };
    const aiRes = await callDseAi({
      action: 'prep_hint',
      payload: { paper, prepNotes },
      convKey: 'dse_prep_' + paper.id,
      parseFn: d => d && Array.isArray(d.angles) && d.angles.length,
      timeoutMs: 26000
    });
    if (aiRes.ok) {
      return {
        ok: true,
        aiLive: true,
        angles: aiRes.angles || [],
        collocations: aiRes.collocations || [],
        cautionTip: aiRes.cautionTip || '',
        suggestedNoteBullets: Array.isArray(aiRes.suggestedNoteBullets) ? aiRes.suggestedNoteBullets : []
      };
    }
    const g = paper.prepGuide || {};
    return {
      ok: true,
      aiLive: false,
      angles: g.angles || ['先界定当前校情痛点', '分析方案可行性与资源成本', '结合多方受众达成折中共识'],
      collocations: g.collocations || ['strike a balance (取得平衡)', 'feasible in the long run (长期可行)'],
      cautionTip: g.cautionTip || '建议只记短语关键词，讨论时主动呼应组员观点。',
      suggestedNoteBullets: [
        `Angle: ${(g.angles && g.angles[0]) || 'pros vs practical constraints'}`,
        `Phrase: ${((g.collocations && g.collocations[0]) || 'strike a practical balance').split('(')[0].trim()}`,
        'Closing: trial scheme -> review student feedback'
      ]
    };
  }

  function scorePartBQuestionComplexity(q) {
    const en = String((q && q.en) || '').trim();
    const low = en.toLowerCase();
    const words = (low.match(/[a-z'-]+/g) || []).length;
    let score = words * 0.25;
    if (/^(do you like|do you enjoy|have you ever|what .* do you|do you use)/i.test(low)) score -= 2.8;
    if (/^(is .* popular|would you like|do people in hong kong|where would you)/i.test(low)) score -= 0.8;
    if (/(compare|more: .* or|prefer .* or|advantages|disadvantages|pros and cons|why do you think|how can|should schools|affect)/i.test(low)) score += 2.2;
    if (/(government|society|spoil|disruption|future|in the long run|necessary|allowed to|authority|influence|invest|ethics|privacy)/i.test(low)) score += 3.6;
    const typeBoost = {
      experience: 0.4,
      opinion: 1.0,
      preference: 1.8,
      suggestion: 2.3,
      pros_cons: 2.6,
      causal: 2.8,
      prediction: 3.1,
      policy: 3.4
    };
    score += (typeBoost[q && q.typeId] || 1.2);
    return score;
  }

  function assessCandidatePartALevel({ paper, turnHistory = [], coveredBullets = [], prepNotes = '' } = {}) {
    const candidateTurns = (turnHistory || []).filter(t => t && t.role === 'candidate');
    const validEnglishTexts = candidateTurns
      .map(t => extractCleanEnglishText(t.text))
      .filter(Boolean);
    const joinedEn = validEnglishTexts.join(' ');
    const m = analyzeCandidateTextMetrics(validEnglishTexts, (coveredBullets || []).length, candidateTurns.length * 25);

    const complexMatches = joinedEn.match(/\b(although|even though|whereas|despite|granted that|nonetheless|nevertheless|furthermore|consequently|on the one hand|on the other hand|if i were|strike a balance|from .* perspective|in the long run|counter-productive|sustainable|feasibility|accountability|overwhelmed)\b/gi) || [];
    const complexHits = complexMatches.length;
    const meaningfulTurns = validEnglishTexts.filter(t => (t.match(/[a-z'-]+/gi) || []).length >= 5).length;
    const avgWordsPerTurn = meaningfulTurns ? (m.wordCount / meaningfulTurns) : 0;

    const qs = (paper && Array.isArray(paper.partBQuestions) && paper.partBQuestions.length)
      ? paper.partBQuestions
      : ((DSE_PAST_PAPERS[0] && DSE_PAST_PAPERS[0].partBQuestions) || []);
    const isFullLadder = qs.length >= 6;

    let estimatedBand = 1;
    let tier = 'foundation';
    let tierLabel = 'Tier 1 · 基础直答档 (Band 1–2)';
    let rationaleZh = '';

    if (m.wordCount === 0) {
      estimatedBand = 1;
      tier = 'foundation';
      tierLabel = 'Tier 1 · 基础直答档 (Band 1–2)';
      rationaleZh = 'Part A 暂未检测到有效英文发言，考官优先匹配日常具体偏好型基础题，帮你稳住开口得分。';
    } else if (m.limitedProduction || m.wordCount < 22) {
      estimatedBand = 2;
      tier = 'foundation';
      tierLabel = 'Tier 1 · 基础直答档 (Band 1–2)';
      rationaleZh = `Part A 有效英文产出仅 ${m.wordCount} 词（触发产出受限判断），考官先出贴近生活经历的基础问答题${isFullLadder ? '（Q1–Q2 难度）' : ''}。`;
    } else {
      // 综合流利篇幅、句子成熟度、高阶词汇、复杂让步句式与互动策略量化评定 Band 3–7
      const wordScore = m.wordCount >= 100 ? 5.3 : (m.wordCount >= 75 ? 4.7 : (m.wordCount >= 45 ? 3.9 : 2.9));
      const depthBonus = (avgWordsPerTurn >= 25 ? 0.7 : (avgWordsPerTurn >= 18 ? 0.4 : 0))
        + Math.min(0.9, m.lexHits * 0.3)
        + Math.min(0.9, complexHits * 0.4)
        + Math.min(0.7, m.peerInteractions * 0.25)
        + (m.markerHits >= 2 ? 0.3 : 0)
        + (coveredBullets.length >= 3 ? 0.25 : 0);
      let rawBand = Math.max(3, Math.min(7, Math.round(wordScore + depthBonus)));
      if (m.wordCount < 45) rawBand = Math.min(4, rawBand);
      else if (m.wordCount < 70 || meaningfulTurns < 2) rawBand = Math.min(5, rawBand);
      else if (m.wordCount < 85 || complexHits < 2) rawBand = Math.min(6, rawBand);
      estimatedBand = rawBand;

      if (estimatedBand === 3) {
        tier = 'developing';
        tierLabel = 'Tier 2 · 原因展开档 (Band 3)';
        rationaleZh = `Part A 完成 ${meaningfulTurns} 轮共 ${m.wordCount} 词基础表达，考官匹配中等偏易的日常原因与校园经验题${isFullLadder ? '（Q3–Q4 难度）' : ''}。`;
      } else if (estimatedBand === 4) {
        tier = 'competent';
        tierLabel = 'Tier 3 · 对比论证档 (Band 4)';
        rationaleZh = `Part A 输出 ${m.wordCount} 词且论点较清晰，考官匹配需对比利弊或偏好权衡的中阶论证题${isFullLadder ? '（Q5 难度）' : ''}。`;
      } else if (estimatedBand === 5) {
        tier = 'competent';
        tierLabel = 'Tier 3 · 进阶权衡档 (Band 5)';
        rationaleZh = `Part A 互动 ${m.peerInteractions} 次、有效词汇丰富（${m.wordCount} 词），考官匹配需双边权衡的进阶提问${isFullLadder ? '（Q6 难度）' : ''}。`;
      } else if (estimatedBand === 6) {
        tier = 'advanced';
        tierLabel = 'Tier 4 · 高阶思辨档 (Band 6 / 5*)';
        rationaleZh = `Part A 表现流利精准（${m.wordCount} 词 · 互动 ${m.peerInteractions} 次 · 高阶句式 ${complexHits} 处），考官升级至抽象批判评价题${isFullLadder ? '（Q7 难度）' : ''}。`;
      } else {
        tier = 'advanced';
        tierLabel = 'Tier 4 · 5** 顶尖决策档 (Band 7)';
        rationaleZh = `Part A 展现顶尖思辨与控场实力（${m.wordCount} 词 · ${complexHits} 处高阶让步/复句），考官直接启用最高难度社会政策思辨题${isFullLadder ? '（Q8 难度）' : ''}。`;
      }
    }

    const levelLabels = {
      1: 'Level 1 · 基础',
      2: 'Level 2 · 基础',
      3: 'Level 3 · 中低',
      4: 'Level 4 · 中等',
      5: 'Level 5 · 中上',
      6: 'Level 5* · 高阶',
      7: 'Level 5** · 顶尖'
    };

    let rankedIndices = [];
    let targetIndices = [];
    if (qs.length >= 6) {
      rankedIndices = qs.map((_, i) => i);
      const bandToIdx = {
        1: [0],
        2: [1],
        3: [2, 3],
        4: [4],
        5: [5],
        6: [6],
        7: [7]
      };
      targetIndices = (bandToIdx[estimatedBand] || [2, 3]).filter(i => i < qs.length);
    } else if (qs.length > 0) {
      rankedIndices = qs
        .map((q, idx) => ({ idx, c: scorePartBQuestionComplexity(q) }))
        .sort((a, b) => a.c - b.c)
        .map(x => x.idx);
      if (estimatedBand <= 2) targetIndices = [rankedIndices[0]];
      else if (estimatedBand <= 4) targetIndices = [rankedIndices[Math.min(1, rankedIndices.length - 1)]];
      else targetIndices = [rankedIndices[rankedIndices.length - 1]];
    }

    // 在匹配的难度档内，优先挑选与考生 Part A 讨论主题关键词重合度最高的一题
    const candTokens = new Set((joinedEn.toLowerCase().match(/[a-z]{4,}/g) || []));
    let recommendedIdx = targetIndices.length ? targetIndices[0] : 0;
    let bestOverlap = -1;
    targetIndices.forEach(idx => {
      const q = qs[idx];
      if (!q) return;
      const qWords = (String(q.en || '').toLowerCase().match(/[a-z]{4,}/g) || []);
      const overlap = qWords.reduce((acc, w) => acc + (candTokens.has(w) ? 1 : 0), 0);
      if (overlap > bestOverlap) {
        bestOverlap = overlap;
        recommendedIdx = idx;
      }
    });

    return {
      estimatedBand,
      estimatedDseLevel: levelLabels[estimatedBand] || 'Level 3',
      tier,
      tierLabel,
      rationaleZh,
      targetIndices,
      recommendedIdx,
      questionTotal: qs.length,
      metrics: {
        wordCount: m.wordCount,
        turnCount: meaningfulTurns,
        lexHits: m.lexHits,
        complexHits,
        peerInteractions: m.peerInteractions,
        bulletsCovered: (coveredBullets || []).length
      }
    };
  }

  async function generateDynamicPartBQuestion({ paper, turnHistory = [], coveredBullets = [], prepNotes = '' }) {
    const fallbackPool = (paper && paper.partBQuestions && paper.partBQuestions.length)
      ? paper.partBQuestions
      : ((DSE_PAPERS[0] && DSE_PAPERS[0].partBQuestions) || (DSE_PAST_PAPERS[0] && DSE_PAST_PAPERS[0].partBQuestions) || []);

    const assessment = assessCandidatePartALevel({ paper, turnHistory, coveredBullets, prepNotes });
    const recIdx = Math.max(0, Math.min(fallbackPool.length - 1, assessment.recommendedIdx || 0));
    const matchedQ = fallbackPool[recIdx] || fallbackPool[0];
    const tierCandidates = (assessment.targetIndices || [recIdx])
      .map(idx => ({ idx: idx + 1, question: fallbackPool[idx] }))
      .filter(x => x.question);

    const buildOfflineLead = (q) => {
      if (assessment.estimatedBand <= 2) {
        return 'Thank you, that is the end of Part A. Let’s start Part B with a direct question for you:';
      }
      if (assessment.estimatedBand <= 4) {
        return 'Thank you, that is the end of Part A. Moving on to Part B, I would like to ask you:';
      }
      return 'Thank you for that thoughtful group discussion. Building on what you explored in Part A, here is your Part B question:';
    };

    const decorateQuestion = (qObj, isAi = false, aiNote = '') => ({
      ...qObj,
      difficultyTier: assessment.tier,
      difficultyLabel: assessment.tierLabel,
      assessedBand: assessment.estimatedBand,
      assessedLevel: assessment.estimatedDseLevel,
      questionRankIdx: recIdx,
      questionTotal: fallbackPool.length,
      questionRankLabel: fallbackPool.length >= 6 && !isAi ? `Q${recIdx + 1}/${fallbackPool.length} · 水平匹配` : assessment.tierLabel,
      assessmentNote: aiNote || assessment.rationaleZh
    });

    if (!paper) {
      return {
        ok: true,
        aiLive: false,
        assessment,
        question: decorateQuestion({ ...matchedQ, examinerLead: buildOfflineLead(matchedQ) }, false)
      };
    }

    const tierListText = tierCandidates.map(c => `- [Q${c.idx}/${fallbackPool.length}] ${c.question.en}`).join('\n');
    const histLines = turnHistory.slice(-10).map(t => `${t.speakerLabel}: ${t.text}`).join('\n');

    const prompt = [
      `[CHALKBOARD_EVAL] 你是 HKEAA HKDSE Paper 4 主考官 Sam。Part A 小组讨论刚刚结束，你已完成对考生 Candidate A 的水平评估，现在必须【根据评估后的真实水平动态匹配 Part B 出题难度】（严禁无视水平固定出题！）。`,
      `考卷主题：${paper.titleEn || ''}`,
      `考生 Part A 水平评估结果：预估 Band ${assessment.estimatedBand}/7（${assessment.estimatedDseLevel}），匹配档位：${assessment.tierLabel}。`,
      `评估依据：${assessment.rationaleZh}`,
      tierListText ? `本卷官方真题库中对应【${assessment.tierLabel}】的参考阶梯题：\n${tierListText}` : '',
      histLines ? `刚才 Part A 讨论实录：\n${histLines}` : '（考生在 Part A 发言很少）',
      '出题准则：',
      '- 若为 Tier 1 (Band 1–2)：必须出具体、简短、贴近日常个人喜好的直答题（如 Do you like... / Have you ever...），避免抽象政策术语。',
      '- 若为 Tier 2 (Band 3)：出校园/青少年日常现象与原因阐述题。',
      '- 若为 Tier 3 (Band 4–5)：出二选一对比、利弊权衡或校情对策建议题，并结合考生 Part A 提及角度。',
      '- 若为 Tier 4 (Band 6–7)：出高阶批判评价、社会影响或政策决策思辨题，要求深度让步论证。',
      '严格仅输出单个合法 JSON 对象（无 Markdown 反引号）：',
      '{"typeId":"opinion|preference|suggestions|pros_cons|causal|prediction|policy|experience","typeLabel":"如 立场观点型","examinerLead":"Thank you, that is the end of Part A. ...","en":"Natural HKEAA Part B question calibrated strictly to the assessed tier?","zh":"准确中文对照","assessmentNote":"1句向考生说明为何按其Part A水平匹配本题难度","sampleOutline":"3步短讲结构提示","sampleScript":"95-word Band 7 (Level 5**) sample spoken response."}'
    ].filter(Boolean).join('\n');

    const aiRes = await callDseAi({
      action: 'part_b_question',
      payload: {
        paper,
        turnHistory: turnHistory.slice(-10),
        coveredBullets,
        prepNotes,
        partAAssessment: assessment,
        tierCandidates: tierCandidates.map(c => ({ rank: c.idx, en: c.question.en, typeId: c.question.typeId, typeLabel: c.question.typeLabel }))
      },
      fallbackPrompt: prompt,
      convKey: 'dse_pbq_' + paper.id + '_b' + assessment.estimatedBand,
      parseFn: d => d && d.en,
      timeoutMs: 26000
    });
    if (aiRes.ok && aiRes.en) {
      return {
        ok: true,
        aiLive: true,
        assessment,
        question: decorateQuestion({
          id: 'ai_pb_' + Date.now(),
          typeId: aiRes.typeId || (matchedQ && matchedQ.typeId) || 'opinion',
          typeLabel: aiRes.typeLabel || (matchedQ && matchedQ.typeLabel) || '考官按水平追问',
          examinerLead: aiRes.examinerLead || buildOfflineLead(matchedQ),
          en: aiRes.en,
          zh: aiRes.zh || '请结合刚才小组讨论与个人视角作 1 分钟个人短讲回应。',
          sampleOutline: aiRes.sampleOutline || '表明立场 -> 补充香港实际例证 -> 一句话收束',
          sampleScript: aiRes.sampleScript || (matchedQ && matchedQ.sampleScript) || ''
        }, true, aiRes.assessmentNote || assessment.rationaleZh)
      };
    }

    return {
      ok: true,
      aiLive: false,
      assessment,
      question: decorateQuestion({
        ...matchedQ,
        examinerLead: buildOfflineLead(matchedQ)
      }, false)
    };
  }

  function resolveBandTierMeta(band) {
    const b = Math.max(1, Math.min(7, Math.round(Number(band) || 1)));
    const levelLabels = {
      1: 'Level 1 · 基础',
      2: 'Level 2 · 基础',
      3: 'Level 3 · 中低',
      4: 'Level 4 · 中等',
      5: 'Level 5 · 中上',
      6: 'Level 5* · 高阶',
      7: 'Level 5** · 顶尖'
    };
    const tierMeta = {
      1: { tier: 'foundation', tierLabel: 'Tier 1 · 基础直答档 (Band 1–2)' },
      2: { tier: 'foundation', tierLabel: 'Tier 1 · 基础直答档 (Band 1–2)' },
      3: { tier: 'developing', tierLabel: 'Tier 2 · 原因展开档 (Band 3)' },
      4: { tier: 'competent', tierLabel: 'Tier 3 · 对比论证档 (Band 4)' },
      5: { tier: 'competent', tierLabel: 'Tier 3 · 进阶权衡档 (Band 5)' },
      6: { tier: 'advanced', tierLabel: 'Tier 4 · 高阶思辨档 (Band 6 / 5*)' },
      7: { tier: 'advanced', tierLabel: 'Tier 4 · 5** 顶尖决策档 (Band 7)' }
    };
    return {
      band: b,
      levelLabel: levelLabels[b] || 'Level 1 · 基础',
      tier: tierMeta[b].tier,
      tierLabel: tierMeta[b].tierLabel
    };
  }

  function buildUltraSimplePartBFallback(paper, currentQuestion, askedSet, replayCount = 1) {
    const contextStr = `${(paper && paper.titleEn) || ''} ${(currentQuestion && currentQuestion.en) || ''}`.toLowerCase();
    const cat = (paper && paper.category) || '';
    const keywordBanks = [
      {
        re: /\b(smartphone|phone|mobile|laptop|computer|pc|tablet|app|internet|online|digital|social media|screen)\b/,
        items: [
          { en: 'Do you like using a mobile phone every day?', zh: '你喜欢每天使用手机吗？', typeId: 'opinion' },
          { en: 'What do you usually do on your phone?', zh: '你平时用手机做什么最多？', typeId: 'experience' },
          { en: 'Do you prefer texting or calling your friends?', zh: '你更喜欢给朋友发信息还是打电话？', typeId: 'preference' }
        ]
      },
      {
        re: /\b(sport|fenc|olympic|exercise|basketball|run|swim|gym|athlete|fitness)\b/,
        items: [
          { en: 'Do you like playing sports at school?', zh: '你喜欢在学校做运动吗？', typeId: 'opinion' },
          { en: 'What sport do you enjoy most?', zh: '你最喜欢哪一项运动？', typeId: 'preference' },
          { en: 'Do you often exercise with your friends?', zh: '你经常和朋友一起运动吗？', typeId: 'experience' }
        ]
      },
      {
        re: /\b(photo|camera|travel|trip|holiday|tour|visit|shenzhen|hotel|museum)\b/,
        items: [
          { en: 'Do you like taking photos with your friends?', zh: '你喜欢和朋友一起拍照吗？', typeId: 'opinion' },
          { en: 'Where do you like to go at weekends?', zh: '你周末喜欢去哪里玩？', typeId: 'preference' },
          { en: 'Do you enjoy travelling with your family?', zh: '你喜欢和家人一起去旅行吗？', typeId: 'opinion' }
        ]
      },
      {
        re: /\b(food|eat|meat|vegetable|restaurant|diet|cook|meal|coffee|breakfast)\b/,
        items: [
          { en: 'What kind of food do you like best?', zh: '你最喜欢吃什么食物？', typeId: 'preference' },
          { en: 'Do you often eat dinner with your family?', zh: '你经常和家人一起吃晚饭吗？', typeId: 'experience' },
          { en: 'Do you prefer eating at home or eating out?', zh: '你更喜欢在家吃还是外出就餐？', typeId: 'preference' }
        ]
      },
      {
        re: /\b(money|save|pocket|shop|buy|price|cost|spend|work|job|career)\b/,
        items: [
          { en: 'Do you like saving your pocket money?', zh: '你喜欢把零用钱存起来吗？', typeId: 'opinion' },
          { en: 'What do you usually buy for yourself?', zh: '你平时常给自己买什么东西？', typeId: 'experience' },
          { en: 'What job would you like to do one day?', zh: '你将来想从事什么工作？', typeId: 'preference' }
        ]
      },
      {
        re: /\b(drive|car|bus|mtr|traffic|transport|bicycle|walk)\b/,
        items: [
          { en: 'How do you usually go to school?', zh: '你平时通常怎样上学？', typeId: 'experience' },
          { en: 'Do you prefer taking the bus or the MTR?', zh: '你更喜欢乘巴士还是搭港铁？', typeId: 'preference' },
          { en: 'Would you like to learn to drive one day?', zh: '你以后想学开车吗？', typeId: 'opinion' }
        ]
      },
      {
        re: /\b(school|study|homework|exam|teacher|class|group|friend|read|book|music)\b/,
        items: [
          { en: 'What subject do you like best at school?', zh: '你在学校最喜欢哪一科？', typeId: 'preference' },
          { en: 'Do you enjoy doing homework with friends?', zh: '你喜欢和朋友一起做功课吗？', typeId: 'opinion' },
          { en: 'What do you usually do after school?', zh: '你放学后通常做什么？', typeId: 'experience' }
        ]
      }
    ];
    const categoryBanks = {
      '科技媒介': [
        { en: 'Do you like using a mobile phone every day?', zh: '你喜欢每天使用手机吗？', typeId: 'opinion' },
        { en: 'What app do you use most often?', zh: '你最常用哪一个手机应用？', typeId: 'experience' },
        { en: 'Do you prefer watching videos or reading online?', zh: '你更喜欢在网上看视频还是阅读？', typeId: 'preference' }
      ],
      '校园成长': [
        { en: 'What do you usually do after school?', zh: '你放学后通常做什么？', typeId: 'experience' },
        { en: 'Do you like joining school club activities?', zh: '你喜欢参加学校社团活动吗？', typeId: 'opinion' },
        { en: 'Do you prefer studying alone or with friends?', zh: '你更喜欢独自学习还是和朋友一起学习？', typeId: 'preference' }
      ],
      '生活饮食': [
        { en: 'What kind of food do you like best?', zh: '你最喜欢吃什么食物？', typeId: 'preference' },
        { en: 'What do you like doing at weekends?', zh: '你周末喜欢做什么？', typeId: 'experience' },
        { en: 'Do you prefer staying at home or going out?', zh: '你更喜欢待在家里还是出门逛逛？', typeId: 'preference' }
      ],
      '职场经济': [
        { en: 'Do you like saving your pocket money?', zh: '你喜欢储蓄零用钱吗？', typeId: 'opinion' },
        { en: 'What do you usually spend pocket money on?', zh: '你的零用钱通常花在什么地方？', typeId: 'experience' },
        { en: 'What job would you like to try in the future?', zh: '你将来想尝试什么工作？', typeId: 'preference' }
      ],
      '文化旅游': [
        { en: 'Do you enjoy travelling with your family?', zh: '你喜欢和家人一起旅行吗？', typeId: 'opinion' },
        { en: 'Where do you like to visit during holidays?', zh: '假期里你喜欢去哪里游玩？', typeId: 'preference' },
        { en: 'Do you like taking photos when you go out?', zh: '出门游玩时你喜欢拍照吗？', typeId: 'opinion' }
      ],
      '社会环保': [
        { en: 'Do you often help others in daily life?', zh: '你在日常生活中常帮助别人吗？', typeId: 'opinion' },
        { en: 'What small thing do you do to protect nature?', zh: '你平时会做什么小事来保护环境？', typeId: 'experience' },
        { en: 'Do you enjoy joining community volunteer work?', zh: '你喜欢参加社区义工活动吗？', typeId: 'opinion' }
      ]
    };
    const universalBank = [
      { en: 'What do you like doing in your free time?', zh: '你空闲时间喜欢做什么？', typeId: 'preference' },
      { en: 'Do you enjoy spending weekends with friends?', zh: '你喜欢周末和朋友一起度过吗？', typeId: 'opinion' },
      { en: 'What is your favourite part of daily life?', zh: '日常生活中你最喜欢哪一部分？', typeId: 'experience' }
    ];

    const candidates = [];
    keywordBanks.forEach(b => { if (b.re.test(contextStr)) candidates.push(...b.items); });
    if (categoryBanks[cat]) candidates.push(...categoryBanks[cat]);
    candidates.push(...universalBank);

    const chosen = candidates.find(item => !askedSet.has(item.en.trim().toLowerCase()))
      || universalBank[(replayCount - 1) % universalBank.length];

    return {
      id: `pb_simple_${Date.now()}`,
      typeId: chosen.typeId || 'opinion',
      typeLabel: chosen.typeId === 'preference' ? '二选一偏好型' : (chosen.typeId === 'experience' ? '个人经历型' : '立场观点型'),
      en: chosen.en,
      zh: chosen.zh,
      sampleOutline: ['直接用一句话回答“喜欢/经常/偏好”', '补充一个日常具体例子或原因', '简单收尾'],
      sampleScript: (currentQuestion && currentQuestion.sampleScript) || ''
    };
  }

  async function generateSimplerPartBQuestion({ paper, currentQuestion, assessment, askedQuestions = [], replayCount = 1 }) {
    const fallbackPool = (paper && paper.partBQuestions && paper.partBQuestions.length)
      ? paper.partBQuestions
      : ((DSE_PAPERS[0] && DSE_PAPERS[0].partBQuestions) || (DSE_PAST_PAPERS[0] && DSE_PAST_PAPERS[0].partBQuestions) || []);

    const isFullLadder = fallbackPool.length >= 6;
    const orderedPool = isFullLadder
      ? fallbackPool.map((q, idx) => ({ q, idx, complexity: idx }))
      : fallbackPool.map((q, idx) => ({ q, idx, complexity: scorePartBQuestionComplexity(q) })).sort((a, b) => a.complexity - b.complexity);

    const askedSet = new Set(
      (Array.isArray(askedQuestions) ? askedQuestions : [])
        .concat(currentQuestion && currentQuestion.en ? [currentQuestion.en] : [])
        .map(x => String(x || '').trim().toLowerCase())
        .filter(Boolean)
    );

    const prevBand = Math.max(1, Math.min(7, Number((currentQuestion && currentQuestion.assessedBand) || (assessment && assessment.estimatedBand) || 3)));
    let curPos = -1;
    if (currentQuestion) {
      if (Number.isInteger(currentQuestion.questionRankIdx)) {
        curPos = orderedPool.findIndex(item => item.idx === currentQuestion.questionRankIdx);
      }
      if (curPos === -1 && currentQuestion.id) {
        curPos = orderedPool.findIndex(item => item.q && item.q.id === currentQuestion.id);
      }
      if (curPos === -1 && currentQuestion.en) {
        const lowCur = String(currentQuestion.en).trim().toLowerCase();
        curPos = orderedPool.findIndex(item => item.q && String(item.q.en || '').trim().toLowerCase() === lowCur);
      }
    }
    if (curPos === -1 && orderedPool.length) {
      curPos = Math.max(0, Math.min(orderedPool.length - 1, Math.round(((prevBand - 1) / 6) * (orderedPool.length - 1))));
    }

    const nextBand = prevBand >= 6 ? prevBand - 2 : (prevBand >= 3 ? Math.max(1, prevBand - 2) : 1);
    const lowerPool = curPos > 0
      ? orderedPool.slice(0, curPos).filter(item => item.q && !askedSet.has(String(item.q.en || '').trim().toLowerCase()))
      : [];

    let pickedItem = null;
    if (lowerPool.length) {
      const targetPos = Math.max(0, curPos - 2);
      pickedItem = lowerPool.reduce((best, item) => {
        const bestPos = orderedPool.indexOf(best);
        const itemPos = orderedPool.indexOf(item);
        return Math.abs(itemPos - targetPos) < Math.abs(bestPos - targetPos) ? item : best;
      }, lowerPool[lowerPool.length - 1]);
    }

    const pickedBand = pickedItem
      ? Math.max(1, Math.min(prevBand - 1 || 1, Math.round(1 + (orderedPool.indexOf(pickedItem) / Math.max(1, orderedPool.length - 1)) * 6)))
      : 1;
    const effectiveBand = pickedItem ? pickedBand : nextBand;
    const meta = resolveBandTierMeta(effectiveBand);
    const downgradeLead = replayCount <= 1
      ? 'No problem. Let me ask you a simpler question instead:'
      : 'That is completely fine. Let me put this in an even easier way for you:';

    const buildDecorated = (qObj, isAi = false, rankIdx = 0) => ({
      ...qObj,
      difficultyTier: meta.tier,
      difficultyLabel: meta.tierLabel,
      assessedBand: meta.band,
      assessedLevel: meta.levelLabel,
      questionRankIdx: rankIdx,
      questionTotal: fallbackPool.length,
      questionRankLabel: isFullLadder && !isAi && pickedItem
        ? `Q${rankIdx + 1}/${fallbackPool.length} · 已降阶`
        : `Band ${meta.band} · 已降阶简化`,
      isDowngradedByReplay: true,
      replayCount,
      assessmentNote: `考生请求重听原题，考官判定需降低提问难度（由 Band ${prevBand} 降至 Band ${meta.band}）`
    });

    const fallbackQ = pickedItem
      ? { ...pickedItem.q, examinerLead: downgradeLead }
      : { ...buildUltraSimplePartBFallback(paper, currentQuestion, askedSet, replayCount), examinerLead: downgradeLead };
    const fallbackRankIdx = pickedItem ? pickedItem.idx : 0;

    if (paper) {
      const prompt = [
        `[CHALKBOARD_EVAL] 你是 HKEAA HKDSE Paper 4 主考官 Sam。`,
        `考卷主题：${paper.titleEn || ''}`,
        `刚才向考生提问（当前难度 Band ${prevBand}）："${(currentQuestion && currentQuestion.en) || ''}"`,
        `考生点击了「重听」，按真实考场规则，主考官判定考生未听懂该题，现在必须【立即换出一道明显更简单的问题】帮助考生开口！`,
        `目标难度：Band ${meta.band}/7（${meta.levelLabel}），必须使用高频日常简单词汇与简短直接句式（例如 Do you like... / What do you usually... / Do you prefer A or B...，严禁复杂长从句或抽象政策词汇）。`,
        `禁止重复以下已出过的问题：\n${Array.from(askedSet).map(x => `- ${x}`).join('\n')}`,
        pickedItem ? `官方题库同主题低阶参考题：[Q${pickedItem.idx + 1}] ${pickedItem.q.en}` : '',
        '严格仅输出单个合法 JSON 对象（无 Markdown 反引号）：',
        '{"typeId":"opinion|preference|experience","typeLabel":"立场观点型|二选一偏好型|个人经历型","examinerLead":"No problem. Let me ask you a simpler question instead:","en":"Short simple everyday English question?","zh":"准确中文对照","sampleOutline":"3步简明提示","sampleScript":"Simple Band 3-5 spoken sample response."}'
      ].filter(Boolean).join('\n');

      const aiRes = await callDseAi({
        action: 'part_b_simpler_question',
        payload: {
          paper,
          currentQuestion,
          previousBand: prevBand,
          targetBand: meta.band,
          askedQuestions: Array.from(askedSet),
          simplerCandidate: pickedItem ? { rank: pickedItem.idx + 1, en: pickedItem.q.en, typeId: pickedItem.q.typeId } : null
        },
        fallbackPrompt: prompt,
        convKey: `dse_pbsimp_${paper.id}_r${replayCount}_${Date.now()}`,
        parseFn: d => d && d.en && !askedSet.has(String(d.en).trim().toLowerCase()),
        timeoutMs: 18000
      });

      if (aiRes.ok && aiRes.en && !askedSet.has(String(aiRes.en).trim().toLowerCase())) {
        const aiWordLen = (String(aiRes.en).match(/[a-z'-]+/gi) || []).length;
        // 若 AI 返回仍偏长复杂且目标已降到 Band 1，则回退到本地极简日常问句确保明显更简单
        if (meta.band > 1 || aiWordLen <= 13) {
          return {
            ok: true,
            aiLive: true,
            previousBand: prevBand,
            targetBand: meta.band,
            question: buildDecorated({
              id: 'ai_pb_simple_' + Date.now(),
              typeId: aiRes.typeId || fallbackQ.typeId || 'opinion',
              typeLabel: aiRes.typeLabel || fallbackQ.typeLabel || '立场观点型',
              examinerLead: aiRes.examinerLead || downgradeLead,
              en: aiRes.en,
              zh: aiRes.zh || fallbackQ.zh || '请用简单日常英语直接回答。',
              sampleOutline: aiRes.sampleOutline || fallbackQ.sampleOutline || '直接表态 -> 补充生活小例子',
              sampleScript: aiRes.sampleScript || fallbackQ.sampleScript || ''
            }, true, fallbackRankIdx)
          };
        }
      }
    }

    return {
      ok: true,
      aiLive: false,
      previousBand: prevBand,
      targetBand: meta.band,
      question: buildDecorated(fallbackQ, false, fallbackRankIdx)
    };
  }

  async function generatePartBFollowUp({ question, transcript = '' }) {
    const aiRes = await callDseAi({
      action: 'part_b_followup',
      payload: { question, studentTurn: transcript },
      convKey: 'dse_pbfu_' + Date.now(),
      parseFn: d => d && d.followUpEn,
      timeoutMs: 22000
    });
    if (aiRes.ok && aiRes.followUpEn) {
      return {
        ok: true,
        aiLive: true,
        followUpEn: aiRes.followUpEn,
        followUpZh: aiRes.followUpZh || '考官根据你刚才的内容进一步追问，请再展开理由或实例！'
      };
    }
    return {
      ok: true,
      aiLive: false,
      followUpEn: 'Could you explain your main reason a little further with a concrete school or daily-life example?',
      followUpZh: '你的回答偏简短，考官追问：请补充一个具体理由或香港学生日常事例！'
    };
  }

  Object.assign(D, {
    assessCandidatePartALevel,
    scorePartBQuestionComplexity,
    generatePrepGuidance,
    generateDynamicPartBQuestion,
    generateSimplerPartBQuestion,
    generatePartBFollowUp,
    evaluatePartADrill,
    evaluatePartBResponse,
    evaluateFullMock
  });

  Object.assign(_NS, { generatePrepGuidance, scorePartBQuestionComplexity, assessCandidatePartALevel, generateDynamicPartBQuestion, resolveBandTierMeta, buildUltraSimplePartBFallback, generateSimplerPartBQuestion, generatePartBFollowUp });
})(window);
