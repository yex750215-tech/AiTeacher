/**
 * DSE 口语量化指标分析、语法纠错与防注水校验 (前端/AI老师/口语/脚本/DSE/评分/客观指标与语法检测.js)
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

  /* ==================== 9. 精准文本分析与 Band 0–7 评分发动机 (AI + 动态离线引擎) ==================== */
  const DSE_LEXICON_BANK = [
    'balance', 'feasible', 'practical', 'pragmatic', 'sustainable', 'incentive', 'counter-productive',
    'drawback', 'outweigh', 'nevertheless', 'furthermore', 'consequently', 'perspective', 'consensus',
    'compromise', 'awareness', 'stigmatise', 'stigma', 'initiative', 'long-term', 'well-being',
    'curriculum', 'deadline', 'supervision', 'authentic', 'meaningful', 'empower', 'burden',
    'regardless', 'granted', 'admittedly', 'significant', 'beneficial', 'essential', 'priority',
    'alleviate', 'burnout', 'resilient', 'indispensable', 'prohibition', 'distractions',
    'accountability', 'autonomy', 'self-discipline', 'overwhelmed', 'hectic', 'pilot scheme',
    'strike a balance', 'in the long run', 'on the other hand', 'far healthier', 'inevitably'
  ];

  const DISCOURSE_MARKERS = [
    'however', 'although', 'though', 'moreover', 'besides', 'therefore', 'thus', 'firstly', 'secondly',
    'for example', 'for instance', 'such as', 'on the other hand', 'in conclusion', 'all in all',
    'personally', 'in my view', 'as a result', 'meanwhile', 'building on', 'i agree', 'fair point',
    'ultimately', 'overall', 'on top of that', 'at the same time', 'instead of', 'rather than'
  ];

  const STOP_TOPIC_WORDS = new Set([
    'about', 'should', 'would', 'could', 'think', 'agree', 'disagree', 'students', 'school', 'schools',
    'people', 'young', 'hong', 'kong', 'more', 'most', 'your', 'with', 'that', 'this', 'from', 'they',
    'their', 'what', 'why', 'how', 'when', 'which', 'pros', 'cons', 'whether', 'other', 'else',
    'anything', 'important', 'discuss', 'group', 'points', 'ideas', 'prepare', 'session', 'using',
    'insights', 'corpus', 'above', 'regarding', 'practical', 'suggestions'
  ]);

  const PLACEHOLDER_UTTERANCE_RE = /^\((?:Candidate|无|No\b|Silent)[^)]*\)\.?$/i;

  function sanitizeCandidateUtterances(utterances) {
    return (Array.isArray(utterances) ? utterances : [])
      .map(u => String(u || '').trim())
      .filter(u => {
        if (!u || PLACEHOLDER_UTTERANCE_RE.test(u)) return false;
        const enWords = u.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) || [];
        return enWords.length > 0;
      });
  }

  function detectSpokenGrammarIssues(text) {
    const joined = String(text || '').trim();
    if (!joined) return [];
    const rules = [
      {
        code: 'although_but',
        re: /\b(although|though|even though)\b[^.!?]{2,80}\bbut\b/i,
        label: '「although / though ... but」连词冗余'
      },
      {
        code: 'because_so',
        re: /\bbecause\b[^.!?]{2,80}\bso\b/i,
        label: '「because ... so」因果连词重复'
      },
      {
        code: 'there_have',
        re: /\bthere\s+(have|has)\b/i,
        label: '误用「there have/has」（应改为 there is/are）'
      },
      {
        code: 'sv_agree',
        re: /\b(students|teenagers|people|parents|teachers|friends|children|phones|rules|schools|apps|they|we)\s+(is|was|has|does|makes|helps|brings|gives)\b|\b(everyone|everybody|nobody|someone|he|she|it|this|that)\s+(are|were|have|do)\b|\bI\s+(is|are|has|does)\b/i,
        label: '主谓单复数不一致'
      },
      {
        code: 'double_comp',
        re: /\b(more|most)\s+(better|worse|easier|harder|bigger|cheaper|faster|more|best|worst)\b/i,
        label: '比较级/最高级重复修饰'
      },
      {
        code: 'very_verb',
        re: /\bvery\s+(like|love|agree|hope|enjoy|want|need|support|welcome|can)\b/i,
        label: '误用「very + 实义动词/情态动词」（宜用 really / strongly）'
      },
      {
        code: 'modal_to',
        re: /\b(can|could|should|must|will|would|may|might)\s+to\s+[a-z]+\b/i,
        label: '情态动词后误加「to」'
      },
      {
        code: 'missing_be',
        re: /\b(i|they|we|students|teenagers|people|it|this|that)\s+very\s+(happy|tired|busy|stressed|important|good|bad|hard|easy|difficult|helpful|useful|nervous|relaxed)\b/i,
        label: '形容词前遗漏系动词 be（如 I am very... / it is very...）'
      },
      {
        code: 'collocation',
        re: /\b(discuss about|despite of|depend with|suggest\s+(?:him|her|them|us|me|students)\s+to|(?:make|let)\s+(?:him|her|them|us|me|students)\s+to\s+[a-z]+|play\s+the\s+(?:basketball|football|badminton|tennis|volleyball)|go\s+to\s+home|in\s+weekend|at\s+morning)\b/i,
        label: '动词/介词固定搭配错误'
      },
      {
        code: 'prep_bare_v',
        re: /\b(?:good\s+for|important\s+for|without|by)\s+(learn|relax|study|help|solve|save|make|improve|use)\b/i,
        label: '介词后误用动词原形（应使用 V-ing）'
      },
      {
        code: 'many_uncountable',
        re: /\bmany\s+(homework|stress|pressure|advice|information|money|news|music|equipment|feedback)\b/i,
        label: '不可数名词前误用「many」（宜用 much / a lot of）'
      }
    ];
    const found = [];
    for (const r of rules) {
      const m = joined.match(r.re);
      if (m) {
        found.push({
          code: r.code,
          label: r.label,
          snippet: String(m[0] || '').trim().slice(0, 64)
        });
      }
    }
    const words = joined.toLowerCase().match(/[a-z'-]+/g) || [];
    if (words.length > 0 && words.length <= 6 && !/\b(is|are|am|was|were|have|has|had|do|does|did|can|could|will|would|should|think|agree|believe|feel|like|need|want|help|bring|make|support|improve|prefer|relax|study)\b/i.test(joined)) {
      found.push({
        code: 'fragment',
        label: '缺少谓语动词的零碎短语',
        snippet: joined.slice(0, 64)
      });
    }
    return found;
  }

  function extractRealAudioStats(audioClips = []) {
    const clips = (Array.isArray(audioClips) ? audioClips : []).filter(c => c && Number(c.durationMs) > 0);
    if (!clips.length) return null;
    const durationMs = clips.reduce((acc, c) => acc + Number(c.durationMs || 0), 0);
    const pauseCount = clips.reduce((acc, c) => acc + Number(c.pauseCount || 0), 0);
    const totalPauseMs = clips.reduce((acc, c) => acc + Number(c.totalPauseMs || 0), 0);
    return { durationMs, durationSec: Math.max(1, Math.round(durationMs / 1000)), pauseCount, totalPauseMs };
  }

  function clampHkeaaBand(rawScore, limitedProduction = false, zeroOutput = false, severeFragment = false) {
    if (zeroOutput) return 0;
    const rounded = Math.round(Number(rawScore) || 0);
    let bounded = Math.max(1, Math.min(7, rounded));
    if (severeFragment) return 1;
    // 严格遵守 DSE口语评分标准.pdf：Band 2 硬性天花板 "PRODUCTION MAY BE TOO LIMITED TO ALLOW ACCURATE AWARDING OF HIGHER MARKS."
    return limitedProduction ? Math.min(2, bounded) : bounded;
  }

  function analyzeCandidateTextMetrics(utterances, coveredCountOrOpts = 0, legacyDurationSec = 0) {
    const opts = (coveredCountOrOpts && typeof coveredCountOrOpts === 'object')
      ? coveredCountOrOpts
      : { coveredCount: Number(coveredCountOrOpts || 0), durationSec: Number(legacyDurationSec || 0) };

    const mode = String(opts.mode || 'Part A');
    const isPartB = /part\s*b/i.test(mode);
    const isMock = /mock/i.test(mode);
    const paper = opts.paper || null;
    const question = opts.question || null;
    const coveredCount = Number(opts.coveredCount || 0);
    const audioStats = extractRealAudioStats(opts.audioClips);
    const durationSec = Number(opts.durationSec || (audioStats && audioStats.durationSec) || 0);
    const followUpAsked = Boolean(opts.followUpAsked);

    const cleanUtts = sanitizeCandidateUtterances(utterances);
    const turnCount = opts.turnCount != null ? Number(opts.turnCount) : cleanUtts.length;
    const joined = cleanUtts.join(' ');
    const low = joined.toLowerCase();
    const rawWords = low.match(/[a-z]+(?:['’-][a-z]+)*/g) || [];
    const fillerRe = /^(um+|uh+|er+|erm+|ah+|hmm+)$/i;
    const fillersFound = rawWords.filter(w => fillerRe.test(w));
    const fillerCount = fillersFound.length;

    // 去除纯口头犹豫词和紧邻口吃重复词后统计有效英文词数
    const substantiveWords = [];
    const stuttersFound = [];
    for (let i = 0; i < rawWords.length; i++) {
      const w = rawWords[i];
      if (fillerRe.test(w)) continue;
      if (substantiveWords.length && substantiveWords[substantiveWords.length - 1] === w && w.length <= 12) {
        stuttersFound.push(`${w} ${w}`);
        continue;
      }
      substantiveWords.push(w);
    }
    const wordCount = substantiveWords.length;
    const uniqueWords = new Set(substantiveWords).size;
    const lexRatio = wordCount ? Number((uniqueWords / wordCount).toFixed(2)) : 0;

    const sentences = joined
      .split(/(?<=[.!?])\s+/)
      .map(s => s.trim())
      .filter(s => (s.match(/[A-Za-z'-]+/g) || []).length >= 3);
    const utteranceClauses = cleanUtts.filter(u => (u.match(/[A-Za-z'-]+/g) || []).length >= 4);
    const effectiveSentences = Math.max(sentences.length, utteranceClauses.length);
    const avgWordsPerClause = effectiveSentences ? (wordCount / effectiveSentences) : wordCount;
    const avgWordsPerTurn = turnCount ? Math.round(wordCount / turnCount) : 0;

    const matchedLexicon = [];
    DSE_LEXICON_BANK.forEach(w => { if (low.includes(w) && !matchedLexicon.includes(w)) matchedLexicon.push(w); });
    const lexHits = matchedLexicon.length;

    const matchedMarkers = [];
    DISCOURSE_MARKERS.forEach(m => { if (low.includes(m) && !matchedMarkers.includes(m)) matchedMarkers.push(m); });
    const markerHits = matchedMarkers.length;

    const grammarErrors = detectSpokenGrammarIssues(joined);

    // 复杂句型实证检测
    const complexPatterns = [];
    if (/\b(although|even though|whereas|despite|granted that|while\s+[a-z]+\s+[a-z]+|nonetheless|nevertheless)\b/i.test(joined)) {
      complexPatterns.push('让步/对比从句');
    }
    if (/\b(students|teenagers|people|friends|schools|policies|habits|activities|measures|rules|teachers|parents|those|anyone)\s+(who|which|that)\s+[a-z]+/i.test(joined)) {
      complexPatterns.push('定语从句');
    }
    if (/\bif\b[^.!?]{3,60}\b(would|could|might|will)\b/i.test(joined)) {
      complexPatterns.push('条件从句');
    }
    if (/\bnot only\b[^.!?]{2,60}\bbut\b/i.test(joined)) {
      complexPatterns.push('递进并列/倒装句型');
    }
    if (/(?:^|[.!?]\s+|,\s+)(taking|using|having|joining|setting|banning|locking|building|adopting|balancing|participating|requiring|guiding|spending|keeping)\s+[a-z]+/i.test(joined)) {
      complexPatterns.push('动名词主语结构');
    }
    if (/\b(rather than|instead of|outweighs?|far (?:more|better|healthier)|as well as)\b/i.test(joined)) {
      complexPatterns.push('比较/权衡表达');
    }
    const complexSyntaxCount = complexPatterns.length;

    // 切题核心关键词命中 + 个人实际覆盖的 Part A 议纲数
    const refText = [
      paper && paper.titleEn,
      paper && paper.stimulusTitle,
      paper && paper.stimulusBody,
      ...((paper && paper.partABullets) || []),
      question && question.en
    ].filter(Boolean).join(' ').toLowerCase();
    const refTerms = Array.from(new Set((refText.match(/[a-z]{4,}/g) || []).filter(w => !STOP_TOPIC_WORDS.has(w))));
    const stemSet = new Set(substantiveWords.map(w => w.replace(/(s|es|ed|ing)$/, '')));
    const matchedTopicTerms = [];
    refTerms.forEach(t => {
      const stem = t.replace(/(s|es|ed|ing)$/, '');
      if ((low.includes(t) || stemSet.has(stem)) && !matchedTopicTerms.includes(t)) {
        matchedTopicTerms.push(t);
      }
    });
    const topicTermHits = matchedTopicTerms.length;

    let personalBulletsCovered = 0;
    if (paper && Array.isArray(paper.partABullets) && wordCount > 0) {
      paper.partABullets.forEach(b => {
        const bTerms = Array.from(new Set((String(b || '').toLowerCase().match(/[a-z]{4,}/g) || []).filter(w => !STOP_TOPIC_WORDS.has(w))));
        if (!bTerms.length) return;
        const hit = bTerms.some(t => low.includes(t) || stemSet.has(t.replace(/(s|es|ed|ing)$/, '')));
        if (hit) personalBulletsCovered += 1;
      });
    }

    // 沟通与结构特征
    const invitedPeers = ['Bosco', 'Chloe', 'Jason'].filter(name => new RegExp(`\\b${name}\\b`, 'i').test(joined));
    const hasEcho = /\b(building on|i agree|agree with|disagree with|fair point|good point|echo|like (?:bosco|chloe|jason)|as (?:bosco|chloe|jason)|taking .* (?:point|concern|view))\b/i.test(joined);
    const hasInvite = /\b(what do you think|how about|what is your (?:view|take|opinion)|do you agree|do you think|your view|your take|haven'?t heard)\b/i.test(joined) || (invitedPeers.length > 0 && /\?/.test(joined));
    const hasSummaryMove = /\b(to sum up|shall we|move on to|all in all|pull .* together|reach a consensus|summarize|in conclusion)\b/i.test(joined);
    const peerMatchCount = (joined.match(/\b(bosco|chloe|jason|building on|agree with|disagree with|fair point|good point|what do you think|how about|echo|your view|your take)\b/gi) || []).length;
    const peerInteractions = peerMatchCount;

    const hasStance = /\b(believe|think|prefer|view|agree|disagree|depends|certainly|absolutely|personally|practical|better|essential|should|must|if i were|while|in my opinion|favor|support|oppose)\b/i.test(joined);
    const hasReason = /\b(because|since|as a result|therefore|thus|so that|helps?|allows?|prevents?|leads? to|due to|reasons?)\b/i.test(joined);
    const hasExample = /\b(for example|for instance|such as|like|in my school|hong kong|form \d|peer|campus|club|class|weekend|homework|exam|teacher|parent|locker|timetable|library)\b/i.test(joined);
    const hasConcession = /\b(however|although|though|granted|admittedly|while|whereas|nonetheless|nevertheless|on the other hand|despite|rather than|instead of|but)\b/i.test(joined);
    const hasClosing = /\b(all in all|ultimately|therefore|in short|in conclusion|overall|to sum up|in the long run)\b/i.test(joined);

    // 真实录音语速与停顿
    const wpm = (audioStats && audioStats.durationMs >= 8000)
      ? Math.round(wordCount / (audioStats.durationMs / 60000))
      : 0;

    // 严格按 HKEAA 官方规则判定零输出 / 极碎片段(Band 1上限) / 产出受限(Band 2上限)
    const zeroOutput = wordCount === 0;
    const severeFragment = !zeroOutput && (wordCount < 10 || (wordCount < 13 && effectiveSentences <= 1 && !hasReason));
    const paWordsOpt = opts.paWordCount != null ? Number(opts.paWordCount) : null;
    const pbWordsOpt = opts.pbWordCount != null ? Number(opts.pbWordCount) : null;
    const paTurnsOpt = opts.paTurnCount != null ? Number(opts.paTurnCount) : null;

    let limitedProduction = false;
    if (!zeroOutput && !severeFragment) {
      if (isMock) {
        limitedProduction = wordCount < 42
          || (paTurnsOpt === 0 && (pbWordsOpt != null ? pbWordsOpt < 25 : wordCount < 25))
          || (pbWordsOpt === 0 && (paWordsOpt != null ? paWordsOpt < 30 : wordCount < 30));
      } else if (isPartB) {
        limitedProduction = wordCount < 25 || (effectiveSentences < 2 && wordCount < 32);
      } else {
        limitedProduction = wordCount < 28 || (turnCount <= 1 && wordCount < 34);
      }
    }

    let pronRaw = 0;
    let commRaw = 0;
    let vocabRaw = 0;
    let ideasRaw = 0;

    if (!zeroOutput) {
      // 1. 发音与表达（Pronunciation & delivery）：严格结合持续有效产出、句段连贯度、真实犹豫/重复与声学停顿
      let baseFluency = 2.2;
      if (isMock) {
        baseFluency = wordCount >= 185 ? 5.3 : (wordCount >= 130 ? 4.6 : (wordCount >= 82 ? 3.9 : (wordCount >= 48 ? 3.1 : 2.3)));
      } else if (isPartB) {
        baseFluency = wordCount >= 95 ? 5.2 : (wordCount >= 68 ? 4.5 : (wordCount >= 45 ? 3.8 : (wordCount >= 28 ? 3.0 : 2.2)));
      } else {
        baseFluency = wordCount >= 135 ? 5.2 : (wordCount >= 90 ? 4.5 : (wordCount >= 55 ? 3.8 : (wordCount >= 32 ? 3.0 : 2.2)));
      }
      const fluencyBoost = (avgWordsPerClause >= 14 && complexSyntaxCount >= 3 && fillerCount === 0 && stuttersFound.length === 0 && wordCount >= (isPartB ? 90 : (isMock ? 170 : 120)))
        ? 1.1
        : ((avgWordsPerClause >= 11 && complexSyntaxCount >= 2 && fillerCount === 0 && wordCount >= (isPartB ? 65 : 85)) ? 0.6 : 0);
      const hesitationPenalty = Math.min(1.5, (fillerCount + stuttersFound.length) * 0.45)
        + (avgWordsPerClause < 7 && wordCount >= 12 ? 0.5 : 0)
        + (audioStats && audioStats.pauseCount >= 5 ? 1.0 : (audioStats && audioStats.pauseCount >= 3 ? 0.55 : 0))
        + (wpm > 0 && wpm < 72 ? 0.6 : 0)
        + (isPartB && durationSec > 0 && durationSec < 24 ? 0.5 : 0);
      pronRaw = baseFluency + fluencyBoost - hesitationPenalty;

      // 2. 沟通策略（Communication strategies）
      if (isPartB) {
        commRaw = 2.2
          + (hasStance ? 0.8 : -0.3)
          + (durationSec >= 40 && durationSec <= 58 ? 0.9 : (durationSec >= 30 && durationSec <= 62 ? 0.45 : (durationSec > 0 && durationSec < 22 ? -0.7 : 0)))
          + (markerHits >= 3 ? 0.85 : (markerHits >= 2 ? 0.55 : (markerHits >= 1 ? 0.25 : 0)))
          + (hasClosing ? 0.65 : 0)
          + (wordCount >= 80 && hasConcession ? 0.6 : (wordCount >= 55 ? 0.25 : 0))
          - (followUpAsked && wordCount < 35 ? 0.7 : 0);
      } else {
        const effectiveTurns = isMock && paTurnsOpt != null ? paTurnsOpt : turnCount;
        commRaw = 2.1
          + (effectiveTurns >= 4 ? 1.0 : (effectiveTurns >= 3 ? 0.7 : (effectiveTurns >= 2 ? 0.3 : -0.5)))
          + (hasEcho ? 0.7 : 0)
          + Math.min(1.0, peerInteractions * 0.28)
          + (hasInvite ? 0.85 : 0)
          + (hasSummaryMove ? 0.6 : 0)
          + (invitedPeers.length >= 2 ? 0.55 : (invitedPeers.length === 1 ? 0.25 : 0));
      }

      // 3. 词汇与句型（Vocabulary & language patterns）：严扣语法错，无复杂句/高阶词不虚高
      const uniqueBonus = uniqueWords >= 85 ? 1.0 : (uniqueWords >= 58 ? 0.65 : (uniqueWords >= 36 ? 0.35 : 0));
      const grammarPenalty = Math.min(2.6, grammarErrors.length * 0.7);
      vocabRaw = 2.4
        + uniqueBonus
        + Math.min(1.5, lexHits * 0.35)
        + Math.min(1.6, complexSyntaxCount * 0.45)
        - grammarPenalty;

      // 4. 观点与组织（Ideas & organization）：严格基于个人切题度、理由、例证、让步与个人推进
      const relevanceAdj = topicTermHits >= 5 ? 0.85 : (topicTermHits >= 3 ? 0.6 : (topicTermHits >= 1 ? 0.25 : -1.1));
      const depthBonus = (isMock
        ? (wordCount >= 160 ? 0.6 : (wordCount >= 100 ? 0.3 : 0))
        : (isPartB
          ? (wordCount >= 85 ? 0.7 : (wordCount >= 55 ? 0.35 : 0))
          : (wordCount >= 105 ? 0.55 : (wordCount >= 65 ? 0.25 : 0))));
      ideasRaw = 2.0
        + relevanceAdj
        + (hasReason ? 0.6 : 0)
        + (hasExample ? 0.8 : 0)
        + (hasConcession ? 0.85 : 0)
        + (hasClosing ? 0.3 : 0)
        + Math.min(0.75, markerHits * 0.22)
        + (!isPartB ? Math.min(0.75, personalBulletsCovered * 0.25) : 0)
        + depthBonus;
    }

    // 计算严格客观分档上限（同时用于离线引擎与联机 AI 防虚高护栏）
    const ceilings = {
      pronunciation: zeroOutput ? 0 : (severeFragment ? 1 : (limitedProduction ? 2 : 7)),
      communication: zeroOutput ? 0 : (severeFragment ? 1 : (limitedProduction ? 2 : 7)),
      vocabulary: zeroOutput ? 0 : (severeFragment ? 1 : (limitedProduction ? 2 : 7)),
      ideas: zeroOutput ? 0 : (severeFragment ? 1 : (limitedProduction ? 2 : 7))
    };

    if (!zeroOutput && !severeFragment && !limitedProduction) {
      // 声学/词量/流畅度上限
      if (wordCount < (isPartB ? 45 : (isMock ? 75 : 55))) ceilings.pronunciation = Math.min(ceilings.pronunciation, 4);
      if (fillerCount >= 3 || stuttersFound.length >= 2 || (audioStats && audioStats.pauseCount >= 5)) {
        ceilings.pronunciation = Math.min(ceilings.pronunciation, 4);
      }
      if (wordCount < (isPartB ? 75 : (isMock ? 135 : 100))) ceilings.pronunciation = Math.min(ceilings.pronunciation, 5);

      // 沟通策略上限
      if (!isPartB) {
        const effectiveTurns = isMock && paTurnsOpt != null ? paTurnsOpt : turnCount;
        if (effectiveTurns === 0) ceilings.communication = Math.min(ceilings.communication, 2);
        else if (effectiveTurns < 2 || peerInteractions === 0) ceilings.communication = Math.min(ceilings.communication, 3);
        else if (!hasEcho && !hasInvite) ceilings.communication = Math.min(ceilings.communication, 4);
        else if (!hasInvite && !hasSummaryMove) ceilings.communication = Math.min(ceilings.communication, 5);
      } else {
        if ((durationSec > 0 && durationSec < 25) || wordCount < 40) ceilings.communication = Math.min(ceilings.communication, 3);
        else if (!hasStance && !hasClosing) ceilings.communication = Math.min(ceilings.communication, 4);
        else if (!hasClosing || wordCount < 65) ceilings.communication = Math.min(ceilings.communication, 5);
      }

      // 词汇与句型上限
      if (grammarErrors.length >= 3) ceilings.vocabulary = Math.min(ceilings.vocabulary, 3);
      else if (grammarErrors.length >= 2) ceilings.vocabulary = Math.min(ceilings.vocabulary, 4);
      else if (grammarErrors.length >= 1) ceilings.vocabulary = Math.min(ceilings.vocabulary, 5);
      if (lexHits === 0 && complexSyntaxCount === 0) ceilings.vocabulary = Math.min(ceilings.vocabulary, 3);
      else if (lexHits < 2 && complexSyntaxCount < 2) ceilings.vocabulary = Math.min(ceilings.vocabulary, 4);
      else if (lexHits < 2 || complexSyntaxCount < 2) ceilings.vocabulary = Math.min(ceilings.vocabulary, 5);

      // 观点与组织上限
      if (refTerms.length > 0 && topicTermHits === 0) ceilings.ideas = Math.min(ceilings.ideas, 2);
      else if (!hasReason && !hasExample) ceilings.ideas = Math.min(ceilings.ideas, 3);
      else if (!hasExample && !hasConcession) ceilings.ideas = Math.min(ceilings.ideas, 4);
      else if (!hasExample || !hasConcession) ceilings.ideas = Math.min(ceilings.ideas, 5);

      // 全真模考缺失半场硬性上限
      if (isMock) {
        if (paTurnsOpt === 0) {
          ceilings.pronunciation = Math.min(ceilings.pronunciation, 3);
          ceilings.communication = Math.min(ceilings.communication, 2);
          ceilings.vocabulary = Math.min(ceilings.vocabulary, 3);
          ceilings.ideas = Math.min(ceilings.ideas, 3);
        } else if (pbWordsOpt === 0) {
          ceilings.pronunciation = Math.min(ceilings.pronunciation, 4);
          ceilings.communication = Math.min(ceilings.communication, 4);
          ceilings.vocabulary = Math.min(ceilings.vocabulary, 4);
          ceilings.ideas = Math.min(ceilings.ideas, 3);
        }
      }
    }

    const pronScore = Math.min(ceilings.pronunciation, clampHkeaaBand(pronRaw, limitedProduction, zeroOutput, severeFragment));
    const commScore = Math.min(ceilings.communication, clampHkeaaBand(commRaw, limitedProduction, zeroOutput, severeFragment));
    const vocabScore = Math.min(ceilings.vocabulary, clampHkeaaBand(vocabRaw, limitedProduction, zeroOutput, severeFragment));
    const ideasScore = Math.min(ceilings.ideas, clampHkeaaBand(ideasRaw, limitedProduction, zeroOutput, severeFragment));
    const total28 = pronScore + commScore + vocabScore + ideasScore;

    return {
      wordCount,
      rawWordCount: rawWords.length,
      uniqueWords,
      lexRatio,
      turnCount,
      avgWordsPerTurn,
      sentenceCount: sentences.length,
      effectiveSentences,
      avgWordsPerClause: Number(avgWordsPerClause.toFixed(1)),
      sentences,
      cleanUtterances: cleanUtts,
      fillerCount,
      fillersFound,
      stutterCount: stuttersFound.length,
      stuttersFound,
      grammarErrors,
      lexHits,
      matchedLexicon,
      complexSyntaxCount,
      complexPatterns,
      markerHits,
      matchedMarkers,
      topicTermHits,
      matchedTopicTerms,
      personalBulletsCovered,
      peerInteractions,
      invitedPeers,
      hasEcho,
      hasInvite,
      hasSummaryMove,
      hasStance,
      hasReason,
      hasExample,
      hasConcession,
      hasClosing,
      audioStats,
      wpm,
      zeroOutput,
      severeFragment,
      limitedProduction,
      ceilings,
      pronScore,
      commScore,
      vocabScore,
      ideasScore,
      total28,
      dseLevel: scoreTotalToDseLevel(total28)
    };
  }

  function applyObjectiveScoreCeilings(aiScore, offlineScore, ceiling, m) {
    const base = clampHkeaaBand(aiScore != null ? aiScore : offlineScore, m.limitedProduction, m.zeroOutput, m.severeFragment);
    if (m.zeroOutput) return 0;
    const boundedByCeiling = Math.min(ceiling, base);
    // 防止大模型在低/中分段虚高 2 档以上，同时保留模型 +/-1 档的语义裁量空间
    const antiInflationCap = Math.min(7, offlineScore + 1);
    return Math.max(1, Math.min(boundedByCeiling, antiInflationCap));
  }

  function filterAuthenticUpgrades(rawUpgrades, realUtterances) {
    const cleanUtts = sanitizeCandidateUtterances(realUtterances);
    if (!cleanUtts.length || !Array.isArray(rawUpgrades) || !rawUpgrades.length) return [];
    const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    const normFull = norm(cleanUtts.join(' '));
    const fullWordSet = new Set(normFull.split(' ').filter(w => w.length >= 2));

    const kept = [];
    for (const u of rawUpgrades) {
      if (!u || !u.original || !u.upgraded) continue;
      const origNorm = norm(u.original);
      if (!origNorm) continue;
      const origWords = origNorm.split(' ').filter(w => w.length >= 2);
      if (!origWords.length) continue;
      const exactMatch = normFull.includes(origNorm);
      const overlap = origWords.filter(w => fullWordSet.has(w)).length / origWords.length;
      if (exactMatch || overlap >= 0.65) {
        kept.push(u);
      }
    }
    return kept.slice(0, 3);
  }

  function formatOfficialBandComment(domainKey, bandScore, customHint) {
    const b = Math.max(0, Math.min(7, Math.round(Number(bandScore) || 0)));
    const spec = HKEAA_OFFICIAL_BANDS[b] || HKEAA_OFFICIAL_BANDS[0];
    const limitNote = (b === 2) ? '【触发 Band 2 产出上限规则：产出过于有限，难以评定更高分档】' : '';
    return `Band ${b}${limitNote ? ' ' + limitNote : ''}：${customHint}（官方准则：${spec[domainKey]}）`;
  }

  function pickAiDomain(src, score) {
    const out = { score, comment: (src && src.comment) || '' };
    if (src && src.highlight) out.highlight = String(src.highlight);
    if (src && src.advice) out.advice = String(src.advice);
    return out;
  }

  function extractSentenceUpgrades(sentences, paperTitle, opts = {}) {
    const realSents = sanitizeCandidateUtterances(sentences);
    if (!realSents.length) return [];
    if (D && typeof D.enrichUpgradesList === 'function') {
      const m = opts.scores || {};
      const mode = opts.mode || 'Part A';
      const hasScores = m && m.pronScore != null;
      const rep = {
        mode,
        paperId: opts.paper && opts.paper.id,
        questionEn: (opts.question && opts.question.en) || (mode === 'Part B' ? paperTitle : ''),
        dseLevel: m.dseLevel || (opts.dseLevel || 'Level 3'),
        total28: m.total28 != null ? m.total28 : 12,
        domains: hasScores
          ? {
              pronunciation: { score: m.pronScore },
              communication: { score: m.commScore },
              vocabulary: { score: m.vocabScore },
              ideas: { score: m.ideasScore }
            }
          : undefined,
        upgrades: []
      };
      const calibrated = D.enrichUpgradesList(rep, {
        utterances: realSents,
        paper: opts.paper || (paperTitle ? { titleEn: paperTitle } : null)
      });
      if (Array.isArray(calibrated)) return calibrated;
    }
    return [];
  }


  Object.assign(_NS, { DSE_LEXICON_BANK, DISCOURSE_MARKERS, STOP_TOPIC_WORDS, PLACEHOLDER_UTTERANCE_RE, sanitizeCandidateUtterances, detectSpokenGrammarIssues, extractRealAudioStats, clampHkeaaBand, analyzeCandidateTextMetrics, applyObjectiveScoreCeilings, filterAuthenticUpgrades, formatOfficialBandComment, pickAiDomain, extractSentenceUpgrades });
})(window);
