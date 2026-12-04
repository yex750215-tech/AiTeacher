/**
 * DSE 四阶段全真模考 28 分合评引擎 (前端/AI老师/口语/脚本/DSE/评分/全真模考评分引擎.js)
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

  const sanitizeCandidateUtterances = (...a) => _NS.sanitizeCandidateUtterances(...a);
  const analyzeCandidateTextMetrics = (...a) => _NS.analyzeCandidateTextMetrics(...a);
  const applyObjectiveScoreCeilings = (...a) => _NS.applyObjectiveScoreCeilings(...a);
  const filterAuthenticUpgrades = (...a) => _NS.filterAuthenticUpgrades(...a);
  const formatOfficialBandComment = (...a) => _NS.formatOfficialBandComment(...a);
  const pickAiDomain = (...a) => _NS.pickAiDomain(...a);
  const extractSentenceUpgrades = (...a) => _NS.extractSentenceUpgrades(...a);

  /* ==================== 10. 全真四阶段 DSE 模考总评引擎 (Part A + Part B 合评 /28) ==================== */
  async function evaluateFullMock({ paper, groupStyle = 'balanced', pacingLabel = '1:1 真实考场计时', prepNotes = '', partALog = [], coveredBullets = [], activeBullets = [], partBQuestion, partBTranscript = '', partBDurationSec = 45, partBFollowUpAsked = false, partBAudioClips = [] }) {
    const ctx = getGradeContext();
    const paCandidateTurns = partALog.filter(t => t.role === 'candidate');
    const paClips = paCandidateTurns.map(t => t.audioMeta).filter(Boolean);
    const allAudioClips = [...paClips, ...(partBAudioClips || [])].filter(Boolean);
    const paText = partALog.map(t => `${t.speakerLabel}: ${t.text}`).join('\n');

    const paTexts = sanitizeCandidateUtterances(paCandidateTurns.map(t => t.text));
    const paJoined = paTexts.join(' ');
    const pbCleanArr = sanitizeCandidateUtterances([partBTranscript]);
    const pbClean = pbCleanArr.join(' ');

    const paM = analyzeCandidateTextMetrics(paTexts, {
      mode: 'Part A',
      paper,
      coveredCount: coveredBullets.length,
      turnCount: paTexts.length,
      audioClips: paClips
    });
    const pbM = analyzeCandidateTextMetrics(pbCleanArr, {
      mode: 'Part B',
      paper,
      question: partBQuestion,
      durationSec: partBDurationSec,
      followUpAsked: partBFollowUpAsked,
      audioClips: partBAudioClips
    });
    // 严格只合并清洗后的真实英文发言，绝不把 "(Candidate remained brief during Part B.)" 占位符计入评分！
    const allTexts = [...paTexts, ...pbCleanArr];
    const m = analyzeCandidateTextMetrics(allTexts, {
      mode: 'Full Mock',
      paper,
      question: partBQuestion,
      coveredCount: coveredBullets.length,
      durationSec: partBDurationSec,
      turnCount: paTexts.length,
      paTurnCount: paTexts.length,
      paWordCount: paM.wordCount,
      pbWordCount: pbM.wordCount,
      followUpAsked: partBFollowUpAsked,
      audioClips: allAudioClips
    });

    const paperBullets = Array.isArray(paper && paper.partABullets) ? paper.partABullets : [];
    const coveredSet = new Set(Array.isArray(coveredBullets) ? coveredBullets : []);
    const coveredBulletTexts = paperBullets.filter((_, idx) => coveredSet.has(idx));
    const missedBulletTexts = paperBullets.filter((_, idx) => !coveredSet.has(idx));
    const invitedPeers = ['Bosco', 'Chloe', 'Jason'].filter(name => new RegExp(`\\b${name}\\b`, 'i').test(paJoined));
    const paSampleQuote = paTexts.slice().sort((a, b) => b.length - a.length)[0] || '';
    const groupCoveredUnion = Array.from(new Set([...(coveredBullets || []), ...(activeBullets || [])]));
    const partAStatsObj = {
      turns: paTexts.length,
      wordCount: paM.wordCount,
      avgWordsPerTurn: paTexts.length ? Math.round(paM.wordCount / paTexts.length) : 0,
      peerLinks: paM.peerInteractions,
      invitedPeers,
      lexHits: paM.lexHits,
      markerHits: paM.markerHits,
      bulletsCovered: paTexts.length > 0 ? coveredBullets.length : 0,
      groupBulletsCovered: groupCoveredUnion.length,
      personalBulletsCovered: paM.personalBulletsCovered,
      bulletsTotal: paperBullets.length,
      coveredBulletTexts: paTexts.length > 0 ? coveredBulletTexts : [],
      missedBulletTexts: paTexts.length > 0 ? missedBulletTexts : paperBullets.slice(),
      prepNotesUsed: Boolean(String(prepNotes || '').trim()),
      sampleQuote: paSampleQuote.slice(0, 110)
    };
    const partBStatsObj = {
      questionEn: partBQuestion.en,
      questionType: partBQuestion.typeLabel,
      questionTypeId: partBQuestion.typeId,
      durationSec: partBDurationSec,
      transcript: pbClean,
      wordCount: pbM.wordCount,
      sentenceCount: pbM.sentenceCount,
      lexHits: pbM.lexHits,
      markerHits: pbM.markerHits,
      assessedBand: partBQuestion.assessedBand || null,
      replayDowngraded: Boolean(partBQuestion.isDowngradedByReplay),
      replayCount: Number(partBQuestion.replayCount || 0),
      followUpAsked: Boolean(partBFollowUpAsked || partBQuestion.followUpAsked)
    };

    // 全场 0 有效英文发言直接严格判 Band 0 (Unclassified)，禁止交由模型虚构或按占位符给 Band 2！
    if (m.zeroOutput) {
      const introScript = (D && typeof D.buildCalibratedPartBScript === 'function')
        ? D.buildCalibratedPartBScript({ mode: 'Part B', dseLevel: 'Unclassified', total28: 0, domains: { pronunciation: { score: 0 }, communication: { score: 0 }, vocabulary: { score: 0 }, ideas: { score: 0 } }, autoTags: { noSpeech: true } }, paper, partBQuestion)
        : '';
      const zeroReport = enrichReportDiagnostics({
        ok: true,
        aiLive: false,
        gradeLevel: ctx.grade,
        paperId: paper.id,
        paperCode: paper.code,
        paperTitle: paper.titleZh,
        paperTitleEn: paper.titleEn,
        groupStyle,
        pacingLabel,
        dseLevel: 'Unclassified',
        total28: 0,
        partAStats: partAStatsObj,
        partBStats: partBStatsObj,
        domains: {
          pronunciation: { score: 0, comment: formatOfficialBandComment('pronunciation', 0, '全场（Part A + Part B）未检测到有效英文语音输出（0 词）。') },
          communication: { score: 0, comment: formatOfficialBandComment('communication', 0, 'Part A 发言 0 轮且 Part B 无有效口语作答，未体现沟通与互动策略。') },
          vocabulary: { score: 0, comment: formatOfficialBandComment('vocabulary', 0, '全场未检测到可辨识英文词汇或句式产出。') },
          ideas: { score: 0, comment: formatOfficialBandComment('ideas', 0, '全场未产出个人观点内容（Part A 个人 0 轮、Part B 0 词）。') }
        },
        partAReview: '',
        partBReview: '',
        overallSummary: '本场全真模考未检测到你的有效英文口语输出（Part A 0 轮 / Part B 0 词），严格依据 HKEAA Paper 4 官方标准评定为 Band 0（Unclassified，0/28）。建议先浏览下方 Band 2–3 入门开场与短讲示范，再重新开考。',
        strengths: [],
        improvements: [
          'Part A 听到同组开场后先用 1–2 句简短英文顺势表态（如 “I agree with Bosco because…”）打破静默',
          'Part B 听到考官提问后 5 秒内先说出个人立场与 1 个日常原因，彻底消除 0 词空白'
        ],
        upgrades: [],
        partBSampleScript: introScript
      }, {
        mode: 'Full Mock',
        paper,
        question: partBQuestion,
        utterances: [],
        paUtterances: [],
        pbUtterance: '',
        coveredCount: 0,
        peerInteractions: 0,
        audioClips: allAudioClips
      });
      return saveMockHistoryItem(zeroReport);
    }

    const prompt = [
      `[CHALKBOARD_EVAL] 请以香港考评局 (HKEAA) HKDSE Paper 4 严格资深考官身份，严格按官方《DSE口语评分标准》0–7 整数等级制对以下全真模拟考试（小组设定：${groupStyle}）实事求是作四维总评（满分 28 -> HKDSE Level 1–5**，严禁虚高打分）。`,
      HKEAA_RUBRIC_PROMPT_SUMMARY,
      `考试卷目：${paper.code || ''} ${paper.titleEn}\n考生备考笔记：${prepNotes || '未填'}\nPart A 考生本人发言：${paTexts.length} 轮 / ${paM.wordCount} 词（全组已覆盖议纲 ${coveredBullets.length}/${paperBullets.length}；切勿把 AI 队友发言算作考生功劳！）`,
      `Part A 四人互动实录：\n${paText || '(无 Part A 记录)'}`,
      `Part B 个人短讲提问（${partBQuestion.typeLabel}）：${partBQuestion.en}\n考生 Part B 真实作答（用时 ${partBDurationSec}s / ${pbM.wordCount} 词）：${pbClean || '(未作答，0 词)'}`,
      '【严格实证铁律】1) 四个维度分数必须是 0 到 7 的整数，切忌偏高或默认给 5 分；若 Part A 或 Part B 有一半未作答，必须严格降档！2) 所有点评、partAReview、partBReview 必须严格基于 Candidate A 真实作答文本与统计数据，严禁编造未说过的词句或未测得的语音表现；3) upgrades 中的 original 必须逐字摘自 Candidate A 真实发言（不足 3 句只给对应条数，绝不虚构原句！），升级档位匹配真实评核 +1 至 +2 档；仅返回单个合法 JSON 对象（无 Markdown 反引号）：',
      '{"dseLevel":"Level 3","total28":12,"pronunciation":{"score":3,"comment":"严格基于全场真实产出与流畅度点评","highlight":"1句真实观察（低分如实写现状）","advice":"1句发音节奏建议"},"communication":{"score":3,"comment":"严格基于Part A真实轮次互动与Part B控时点评","highlight":"1句真实观察","advice":"1句互动控场建议"},"vocabulary":{"score":3,"comment":"严格基于真实词汇、句式与语法错误(若有)点评","highlight":"1句真实观察","advice":"1句词汇句型升档建议"},"ideas":{"score":3,"comment":"严格基于Part A/B真实观点、例证与切题度点评","highlight":"1句真实观察","advice":"1句论证深化建议"},"partAReview":"3句严格基于Candidate A真实发言轮次、词数、呼应队友与议纲的Part A复盘","partBReview":"3句严格基于Candidate A真实产出词数、用时与结构的Part B复盘","overallSummary":"70字客观总评定位","strengths":["真实优势"],"improvements":["可执行提分点1","可执行提分点2"],"upgrades":[{"original":"逐字摘自Candidate A的真实原句","upgraded":"匹配下一至两档的升档表达","targetBand":4,"targetLabel":"Band 4 升级","note":"提分解析"}],"partBSampleScript":"1段匹配考生下一至两档水平的个人短讲阶梯示范"}'
    ].join('\n');

    const aiRes = await callDseAi({
      action: 'evaluate_mock',
      payload: {
        paper,
        groupStyle,
        prepNotes,
        turnHistory: partALog,
        coveredBullets,
        partBQuestion,
        partBTranscript: pbClean,
        partBDurationSec
      },
      fallbackPrompt: prompt,
      convKey: 'dse_eval_mock_' + Date.now(),
      parseFn: d => d && d.dseLevel && d.pronunciation,
      timeoutMs: 40000
    });

    if (aiRes.ok) {
      const pS = applyObjectiveScoreCeilings(aiRes.pronunciation && aiRes.pronunciation.score, m.pronScore, m.ceilings.pronunciation, m);
      const cS = applyObjectiveScoreCeilings(aiRes.communication && aiRes.communication.score, m.commScore, m.ceilings.communication, m);
      const vS = applyObjectiveScoreCeilings(aiRes.vocabulary && aiRes.vocabulary.score, m.vocabScore, m.ceilings.vocabulary, m);
      const iS = applyObjectiveScoreCeilings(aiRes.ideas && aiRes.ideas.score, m.ideasScore, m.ceilings.ideas, m);
      const tot = pS + cS + vS + iS;
      const aiDseLevel = scoreTotalToDseLevel(tot);
      const aiScoresObj = { pronScore: pS, commScore: cS, vocabScore: vS, ideasScore: iS, total28: tot, dseLevel: aiDseLevel };
      const authenticAiUpgrades = filterAuthenticUpgrades(aiRes.upgrades, allTexts);
      const hasCalibratedAi = authenticAiUpgrades.length > 0 && authenticAiUpgrades.some(u => u && Number(u.targetBand) >= 2);
      const report = enrichReportDiagnostics({
        ok: true,
        aiLive: true,
        targetCalibrated: hasCalibratedAi,
        gradeLevel: ctx.grade,
        paperId: paper.id,
        paperCode: paper.code,
        paperTitle: paper.titleZh,
        paperTitleEn: paper.titleEn,
        groupStyle,
        pacingLabel,
        dseLevel: aiDseLevel,
        total28: tot,
        partAStats: partAStatsObj,
        partBStats: partBStatsObj,
        domains: {
          pronunciation: pickAiDomain(aiRes.pronunciation, pS),
          communication: pickAiDomain(aiRes.communication, cS),
          vocabulary: pickAiDomain(aiRes.vocabulary, vS),
          ideas: pickAiDomain(aiRes.ideas, iS)
        },
        partAReview: aiRes.partAReview,
        partBReview: aiRes.partBReview,
        overallSummary: (m.limitedProduction ? '【产出受限触发 Band 2 上限规则】' : (m.severeFragment ? '【输出过碎触发 Band 1 上限】' : '')) + (aiRes.overallSummary || ''),
        strengths: aiRes.strengths || [],
        improvements: aiRes.improvements || [],
        upgrades: authenticAiUpgrades.length
          ? authenticAiUpgrades
          : extractSentenceUpgrades(m.sentences.length ? m.sentences : allTexts, paper.titleEn, { scores: aiScoresObj, paper, question: partBQuestion, mode: 'Full Mock' }),
        partBSampleScript: aiRes.partBSampleScript || partBQuestion.sampleScript || ''
      }, {
        mode: 'Full Mock',
        paper,
        question: partBQuestion,
        utterances: allTexts,
        paUtterances: paTexts,
        pbUtterance: pbClean,
        coveredCount: partAStatsObj.bulletsCovered,
        peerInteractions: m.peerInteractions,
        audioClips: allAudioClips
      });
      return saveMockHistoryItem(report);
    }

    // 离线严格 HKEAA 综合评核报告
    const missingHalfNote = paTexts.length === 0
      ? '（注意：Part A 个人发言 0 轮，仅凭 Part B 单项作答无法评定高分档）'
      : (pbM.wordCount === 0 ? '（注意：Part B 个人短讲 0 词未作答，整体总评相应下调）' : '');

    const report = enrichReportDiagnostics({
      ok: true,
      aiLive: false,
      gradeLevel: ctx.grade,
      paperId: paper.id,
      paperCode: paper.code,
      paperTitle: paper.titleZh,
      paperTitleEn: paper.titleEn,
      groupStyle,
      pacingLabel,
      dseLevel: m.dseLevel,
      total28: m.total28,
      partAStats: partAStatsObj,
      partBStats: partBStatsObj,
      domains: {
        pronunciation: {
          score: m.pronScore,
          comment: formatOfficialBandComment('pronunciation', m.pronScore,
            `全场有效英文产出约 ${m.wordCount} 词（Part A ${paM.wordCount} 词 + Part B ${pbM.wordCount} 词）${m.fillerCount ? `，含 ${m.fillerCount} 处犹豫词` : ''}${m.audioStats ? `，录音共 ${m.audioStats.durationSec} 秒含 ${m.audioStats.pauseCount} 处停顿` : ''}。`)
        },
        communication: {
          score: m.commScore,
          comment: formatOfficialBandComment('communication', m.commScore,
            paTexts.length === 0
              ? `Part A 个人发言 0 轮（未与队友互动），Part B 耗时 ${partBDurationSec} 秒输出 ${pbM.wordCount} 词。`
              : `Part A 完成 ${paTexts.length} 轮发言、主动呼应/邀人 ${paM.peerInteractions} 次${invitedPeers.length ? `（提及 ${invitedPeers.join('、')}）` : ''}，Part B 输出 ${pbM.wordCount} 词（${partBDurationSec} 秒）。`)
        },
        vocabulary: {
          score: m.vocabScore,
          comment: formatOfficialBandComment('vocabulary', m.vocabScore,
            `全场共使用 ${m.uniqueWords} 个不同英文词，命中 ${m.lexHits} 组进阶词汇与 ${m.complexSyntaxCount} 种复合句型${m.grammarErrors.length ? `，检出 ${m.grammarErrors.length} 处语法问题（如：${m.grammarErrors[0].label}）` : '，未检出明显基础语法错'}。`)
        },
        ideas: {
          score: m.ideasScore,
          comment: formatOfficialBandComment('ideas', m.ideasScore,
            `命中题干关键词 ${m.topicTermHits} 处，Part A 个人触及 ${paM.personalBulletsCovered}/${paperBullets.length} 项议纲、Part B 输出 ${pbM.wordCount} 词，${m.hasExample ? '含具体场景例证' : '缺少具体例证'}${m.hasConcession ? '且有让步对比' : '且缺少反面权衡'}。`)
        }
      },
      partAReview: '',
      partBReview: '',
      overallSummary: m.severeFragment
        ? `严格依据 HKEAA《DSE口语评分标准》：全场有效英文仅 ${m.wordCount} 词且过于零碎，评定为 ${m.dseLevel}（${m.total28}/28）。`
        : (m.limitedProduction
          ? `严格依据 HKEAA《DSE口语评分标准》：全场有效英文仅 ${m.wordCount} 词，触发 Band 2 语言产出上限规则（总分 ${m.total28}/28 -> ${m.dseLevel}）。${missingHalfNote}`
          : `严格依据 HKEAA Paper 4 官方 0–7 整数标准：本场总分 ${m.total28}/28，预估等级 ${m.dseLevel}。${missingHalfNote}`),
      strengths: [
        ...(paTexts.length >= 2 ? [`Part A 完成 ${paTexts.length} 轮英文小组发言（约 ${paM.wordCount} 词）`] : []),
        ...(pbM.wordCount >= 35 ? [`Part B 围绕考官问题完成约 ${pbM.wordCount} 词独立陈述`] : []),
        ...(m.markerHits >= 2 ? [`实际运用了 ${m.matchedMarkers.slice(0, 3).join(' / ')} 等逻辑衔接词`] : [])
      ],
      improvements: [
        ...(paTexts.length < 2 ? ['Part A 需至少主动发言 2–3 轮并承接/点名队友，避免单轮或静默拉低 Communication 分档'] : []),
        ...(pbM.wordCount < 45 ? ['Part B 需在 40–55 秒内展开「立场 + 原因 + 具体例证 + 收束」，将产出稳步拉至 60 词以上'] : []),
        ...(m.grammarErrors.length ? [`优先修正本场检出的语法问题：${m.grammarErrors.slice(0, 2).map(e => e.label).join('、')}`] : [])
      ],
      upgrades: extractSentenceUpgrades(m.sentences.length ? m.sentences : allTexts, paper.titleEn, { scores: m, paper, question: partBQuestion, mode: 'Full Mock' }),
      partBSampleScript: partBQuestion.sampleScript || ''
    }, {
      mode: 'Full Mock',
      paper,
      question: partBQuestion,
      utterances: allTexts,
      paUtterances: paTexts,
      pbUtterance: pbClean,
      coveredCount: partAStatsObj.bulletsCovered,
      peerInteractions: m.peerInteractions,
      audioClips: allAudioClips
    });
    return saveMockHistoryItem(report);
  }


  Object.assign(_NS, { evaluateFullMock });
})(window);
