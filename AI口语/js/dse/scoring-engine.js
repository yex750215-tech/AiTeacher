/**
 * HKDSE Paper 4 官方 0–7 四维评分引擎（Part A / Part B / 全真模考）与自适应追问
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

  /* ==================== 9. 精准文本分析与 Band 0–7 评分发动机 (AI + 动态离线引擎) ==================== */
  const DSE_LEXICON_BANK = [
    'balance', 'feasible', 'practical', 'pragmatic', 'sustainable', 'incentive', 'counter-productive',
    'drawback', 'outweigh', 'nevertheless', 'furthermore', 'consequently', 'perspective', 'consensus',
    'compromise', 'awareness', 'stigmatise', 'stigma', 'initiative', 'long-term', 'well-being',
    'curriculum', 'deadline', 'supervision', 'authentic', 'meaningful', 'empower', 'burden',
    'regardless', 'granted', 'admittedly', 'significant', 'beneficial', 'essential', 'priority'
  ];

  const DISCOURSE_MARKERS = [
    'however', 'although', 'though', 'moreover', 'besides', 'therefore', 'thus', 'firstly', 'secondly',
    'for example', 'for instance', 'such as', 'on the other hand', 'in conclusion', 'all in all',
    'personally', 'in my view', 'as a result', 'meanwhile', 'building on', 'i agree', 'fair point'
  ];

  function clampHkeaaBand(rawScore, limitedProduction = false, zeroOutput = false) {
    if (zeroOutput) return 0;
    const rounded = Math.round(Number(rawScore) || 0);
    const bounded = Math.max(1, Math.min(7, rounded));
    // 严格遵守 DSE口语评分标准.pdf：Band 2 硬性天花板 "PRODUCTION MAY BE TOO LIMITED TO ALLOW ACCURATE AWARDING OF HIGHER MARKS."
    return limitedProduction ? Math.min(2, bounded) : bounded;
  }

  function analyzeCandidateTextMetrics(utterances, coveredCount = 0, durationSec = 40) {
    const joined = utterances.map(u => String(u || '').trim()).filter(Boolean).join(' ');
    const words = (joined.toLowerCase().match(/[a-z'-]+/g) || []);
    const wordCount = words.length;
    const uniqueWords = new Set(words).size;
    const sentences = joined.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 3);
    const low = joined.toLowerCase();

    let lexHits = 0;
    DSE_LEXICON_BANK.forEach(w => { if (low.includes(w)) lexHits += 1; });
    let markerHits = 0;
    DISCOURSE_MARKERS.forEach(m => { if (low.includes(m)) markerHits += 1; });

    const peerInteractions = (joined.match(/\b(bosco|chloe|jason|building on|agree|disagree|point|what do you think|how about|echo)\b/gi) || []).length;

    // 严格按 HKEAA 官方 0–7 整数等级制与 Band 2 产出受限上限规则评定
    const zeroOutput = wordCount === 0;
    const limitedProduction = !zeroOutput && (wordCount < 20 || sentences.length < 2);

    let pronRaw = 0;
    let commRaw = 0;
    let vocabRaw = 0;
    let ideasRaw = 0;

    if (!zeroOutput) {
      const baseFluency = wordCount >= 120 ? 6.2 : (wordCount >= 75 ? 5.2 : (wordCount >= 40 ? 4.2 : (wordCount >= 20 ? 3.1 : 1.7)));
      const paceBonus = durationSec >= 35 ? 0.5 : (durationSec < 15 && wordCount < 25 ? -0.4 : 0);
      pronRaw = baseFluency + paceBonus + (sentences.length >= 4 ? 0.4 : 0);

      const commBase = wordCount >= 80 ? 5.0 : (wordCount >= 38 ? 4.0 : (wordCount >= 20 ? 3.0 : 1.6));
      commRaw = commBase + Math.min(1.6, peerInteractions * 0.55) + (markerHits >= 2 ? 0.4 : 0);

      const lexRatio = wordCount ? (uniqueWords / wordCount) : 0;
      const vocabBase = wordCount >= 85 ? 4.9 : (wordCount >= 42 ? 4.0 : (wordCount >= 20 ? 3.0 : 1.6));
      vocabRaw = vocabBase + Math.min(1.5, lexHits * 0.4) + (lexRatio > 0.62 && wordCount >= 35 ? 0.5 : 0);

      const ideasBase = wordCount >= 90 ? 5.1 : (wordCount >= 44 ? 4.1 : (wordCount >= 20 ? 3.0 : 1.6));
      ideasRaw = ideasBase + Math.min(1.1, markerHits * 0.35) + Math.min(1.0, coveredCount * 0.3);
    }

    const pronScore = clampHkeaaBand(pronRaw, limitedProduction, zeroOutput);
    const commScore = clampHkeaaBand(commRaw, limitedProduction, zeroOutput);
    const vocabScore = clampHkeaaBand(vocabRaw, limitedProduction, zeroOutput);
    const ideasScore = clampHkeaaBand(ideasRaw, limitedProduction, zeroOutput);
    const total28 = pronScore + commScore + vocabScore + ideasScore;

    return {
      wordCount,
      uniqueWords,
      sentenceCount: sentences.length,
      sentences,
      lexHits,
      markerHits,
      peerInteractions,
      zeroOutput,
      limitedProduction,
      pronScore,
      commScore,
      vocabScore,
      ideasScore,
      total28,
      dseLevel: scoreTotalToDseLevel(total28)
    };
  }

  function formatOfficialBandComment(domainKey, bandScore, customHint) {
    const b = Math.max(0, Math.min(7, Math.round(Number(bandScore) || 0)));
    const spec = HKEAA_OFFICIAL_BANDS[b] || HKEAA_OFFICIAL_BANDS[0];
    const limitNote = (b === 2) ? '【触发 Band 2 产出上限规则：产出过于有限，难以评定更高分档】' : '';
    return `Band ${b}${limitNote ? ' ' + limitNote : ''}：${customHint}（官方准则：${spec[domainKey]}）`;
  }

  function extractSentenceUpgrades(sentences, paperTitle) {
    const sampleSrc = (sentences && sentences[0]) ? sentences[0] : 'I think this idea is good for students.';
    const secondSrc = (sentences && sentences[1]) ? sentences[1] : 'It is convenient but sometimes students are busy.';
    return [
      {
        original: sampleSrc,
        upgraded: 'From a practical campus perspective, adopting this balanced proposal genuinely benefits students while guarding against unintended burnout.',
        note: '用 “From a practical campus perspective” 切题定调，并以动名词结构替代平铺的 “I think... is good”，显著拉高 Vocabulary 与 Ideas 档次。'
      },
      {
        original: secondSrc,
        upgraded: 'Granted that tight DSE schedules make daily habits demanding, a phased pilot scheme nonetheless offers a far more feasible path forward.',
        note: '使用 HKEAA 极爱加分的 “Granted that..., ... nonetheless ...” 让步句式展示正反权衡思辨，稳触 Band 6–7（5**）。'
      }
    ];
  }

  async function evaluatePartADrill({ paper, turnHistory = [], prepNotes = '', coveredBullets = [], audioClips = [] }) {
    const studentTurns = turnHistory.filter(t => t.role === 'candidate');
    const resolvedClips = (audioClips && audioClips.length)
      ? audioClips
      : studentTurns.map(t => t.audioMeta).filter(Boolean);
    const transcriptSummary = turnHistory.map(t => `${t.speakerLabel}: ${t.text}`).join('\n');

    const prompt = [
      `[CHALKBOARD_EVAL] 请以香港考评局 (HKEAA) HKDSE Paper 4 资深考官身份，严格按官方《DSE口语评分标准》0–7 整数等级制评核以下【Part A 小组互动】完整记录（考生为即将参加 HKDSE 公开考试的应考学生，统一按真实 DSE 官方标准打分，不因其他体系或年级放宽或加减分）。`,
      HKEAA_RUBRIC_PROMPT_SUMMARY,
      `试卷题目：${paper.titleEn}\n提纲要求：${(paper.partABullets || []).join('；')}\n已推进议纲编号：${coveredBullets.map(i => i + 1).join(',') || '较少'}`,
      `完整互动记录：\n${transcriptSummary || '(考生发言极少)'}`,
      '必须逐字引用考生实际英文句子给出改写，严禁空泛夸赞；四个维度分数必须是 0 到 7 的整数；仅返回单个合法 JSON 对象（无 Markdown 反引号）：',
      '{"dseLevel":"Level 5","total28":20,"pronunciation":{"score":5,"comment":"先写Band X及官方依据，再给具体中文点评"},"communication":{"score":5,"comment":"结合发起/维持/回应/点名/套语策略评价"},"vocabulary":{"score":5,"comment":"结合词汇广度/准确度/自我修正与重述评价"},"ideas":{"score":5,"comment":"结合观点展开细节/关联性/延展力评价"},"overallSummary":"70字以内精炼总评（指出真实得分瓶颈与冲星抓手）","upgrades":[{"original":"考生原句","upgraded":"Band 7 升级表达","note":"中文提分原因"}],"modelTurn":"1段符合该考卷语境的 5** 示范同伴接话回应（50词左右）"}'
    ].join('\n');

    const aiRes = await callDseAi({
      action: 'evaluate_part_a',
      payload: { paper, turnHistory, prepNotes, coveredBullets },
      fallbackPrompt: prompt,
      convKey: 'dse_eval_pa_' + Date.now(),
      parseFn: d => d && d.dseLevel && d.pronunciation,
      timeoutMs: 36000
    });
    const stTexts = studentTurns.map(t => t.text);
    const m = analyzeCandidateTextMetrics(stTexts, coveredBullets.length, studentTurns.length * 25);

    if (aiRes.ok) {
      const pS = clampHkeaaBand(aiRes.pronunciation && aiRes.pronunciation.score != null ? aiRes.pronunciation.score : m.pronScore, m.limitedProduction, m.zeroOutput);
      const cS = clampHkeaaBand(aiRes.communication && aiRes.communication.score != null ? aiRes.communication.score : m.commScore, m.limitedProduction, m.zeroOutput);
      const vS = clampHkeaaBand(aiRes.vocabulary && aiRes.vocabulary.score != null ? aiRes.vocabulary.score : m.vocabScore, m.limitedProduction, m.zeroOutput);
      const iS = clampHkeaaBand(aiRes.ideas && aiRes.ideas.score != null ? aiRes.ideas.score : m.ideasScore, m.limitedProduction, m.zeroOutput);
      const tot = pS + cS + vS + iS;
      return enrichReportDiagnostics({
        ok: true,
        aiLive: true,
        mode: 'Part A',
        paperId: paper.id,
        paperTitle: paper.titleZh,
        dseLevel: scoreTotalToDseLevel(tot),
        total28: tot,
        metrics: {
          turnCount: studentTurns.length,
          wordCount: m.wordCount,
          peerInteractions: m.peerInteractions,
          bulletsCovered: coveredBullets.length,
          bulletsTotal: (paper.partABullets || []).length
        },
        domains: {
          pronunciation: { score: pS, comment: aiRes.pronunciation.comment },
          communication: { score: cS, comment: aiRes.communication.comment },
          vocabulary: { score: vS, comment: aiRes.vocabulary.comment },
          ideas: { score: iS, comment: aiRes.ideas.comment }
        },
        overallSummary: (m.limitedProduction ? '【产出受限触发 Band 2 上限规则】' : '') + (aiRes.overallSummary || ''),
        upgrades: Array.isArray(aiRes.upgrades) ? aiRes.upgrades : extractSentenceUpgrades(m.sentences, paper.titleEn),
        modelTurn: aiRes.modelTurn || ''
      }, {
        mode: 'Part A',
        paper,
        utterances: stTexts,
        coveredCount: coveredBullets.length,
        peerInteractions: m.peerInteractions,
        audioClips: resolvedClips
      });
    }

    // 离线严格量化评估
    return enrichReportDiagnostics({
      ok: true,
      aiLive: false,
      mode: 'Part A',
      paperId: paper.id,
      paperTitle: paper.titleZh,
      dseLevel: m.dseLevel,
      total28: m.total28,
      metrics: {
        turnCount: studentTurns.length,
        wordCount: m.wordCount,
        peerInteractions: m.peerInteractions,
        bulletsCovered: coveredBullets.length,
        bulletsTotal: (paper.partABullets || []).length
      },
      domains: {
        pronunciation: {
          score: m.pronScore,
          comment: formatOfficialBandComment('pronunciation', m.pronScore,
            m.zeroOutput ? '未检测到可识别英文发言。'
              : (m.wordCount >= 65
                ? `共完成 ${studentTurns.length} 轮约 ${m.wordCount} 词有效表达，句段较为连贯自然。`
                : `共输出 ${m.wordCount} 词、偏简短零碎，建议每轮稳定输出 3–4 句以展现声量投射与自然语调。`))
        },
        communication: {
          score: m.commScore,
          comment: formatOfficialBandComment('communication', m.commScore,
            m.peerInteractions >= 2
              ? `互动敏感度良好（主动承接/点名队友 ${m.peerInteractions} 次），能有效维系小组对话。`
              : '较少直接呼应队友名字或上一句细节；需多用“Building on Chloe’s point...”等策略主动推进对话。')
        },
        vocabulary: {
          score: m.vocabScore,
          comment: formatOfficialBandComment('vocabulary', m.vocabScore,
            m.lexHits >= 2
              ? `运用了 ${m.lexHits} 组切题高阶表达与多句式衔接；可继续练即兴重述(rephrase)能力。`
              : '用词偏基础常见词汇且较依赖题干，建议植入让步从句并拓展精确搭配。')
        },
        ideas: {
          score: m.ideasScore,
          comment: formatOfficialBandComment('ideas', m.ideasScore,
            `已推进讨论提纲 ${coveredBullets.length}/${(paper.partABullets || []).length} 个议点，运用 ${m.markerHits} 处逻辑衔接词。`)
        }
      },
      overallSummary: m.limitedProduction
        ? `依据 HKEAA Paper 4 标准：有效英文仅 ${m.wordCount} 词，触发 Band 2 产出受限上限规则（最高 2/7），预估 ${m.dseLevel}（${m.total28}/28）。请至少完整输出 2–3 句并衔接队友再提交。`
        : `依据 HKEAA Paper 4 官方四维标准（总分 ${m.total28}/28 -> ${m.dseLevel}）：完成 ${studentTurns.length} 轮互动、覆盖 ${coveredBullets.length} 项议程；强化互动策略与细节延展可冲刺更高 Band。`,
      upgrades: extractSentenceUpgrades(m.sentences, paper.titleEn),
      modelTurn: `Taking Bosco’s concern onboard, I still feel a small pilot scheme strikes the smartest balance. Rather than enforcing a rigid rule overnight, we could gather feedback from two classes after four weeks—Jason, how do you see students reacting to that kind of trial?`
    }, {
      mode: 'Part A',
      paper,
      utterances: stTexts,
      coveredCount: coveredBullets.length,
      peerInteractions: m.peerInteractions,
      audioClips: resolvedClips
    });
  }

  async function evaluatePartBResponse({ paper, question, transcript, durationSec = 45, followUpAsked = false, audioClips = [] }) {
    const clean = String(transcript || '').trim();
    const prompt = [
      `[CHALKBOARD_EVAL] 请以香港考评局 (HKEAA) HKDSE Paper 4 考官身份，严格按官方《DSE口语评分标准》0–7 整数等级制及【1分钟个人短讲结构】批改以下 Part B 作答（考生为即将参加 HKDSE 公开考试的应考学生，统一按真实 DSE 官方标准评核）。`,
      HKEAA_RUBRIC_PROMPT_SUMMARY,
      `题型：${question.typeLabel || '综合问答题'}\n考官提问：${question.en}\n作答用时：${durationSec} 秒\n考生实录：${clean}`,
      '四个维度分数必须是 0 到 7 的整数；仅返回单个合法 JSON 对象（无 Markdown 反引号）：',
      '{"dseLevel":"Level 5","total28":20,"pronunciation":{"score":5,"comment":"对标Band X发音流畅与声量评价"},"communication":{"score":5,"comment":"对标Band X控时与策略评价"},"vocabulary":{"score":5,"comment":"对标Band X词汇与句型评价"},"ideas":{"score":5,"comment":"对标Band X切题展开与细节评价"},"structureXray":{"opening":"0-10s 破题定调情况","body":"10-45s 展开与例子扎实度","closing":"45-60s 收尾完整性"},"overallSummary":"70字精炼总评","upgrades":[{"original":"原句","upgraded":"5** 升档改写","note":"中文解析"}]}'
    ].join('\n');

    const aiRes = await callDseAi({
      action: 'evaluate_part_b',
      payload: { paper, question, studentTurn: clean, durationSec },
      fallbackPrompt: prompt,
      convKey: 'dse_eval_pb_' + Date.now(),
      parseFn: d => d && d.dseLevel && d.pronunciation,
      timeoutMs: 34000
    });
    const m = analyzeCandidateTextMetrics([clean], 2, durationSec);
    const fuExpanded = !followUpAsked || m.wordCount >= 28;

    if (aiRes.ok) {
      const pS = clampHkeaaBand(aiRes.pronunciation && aiRes.pronunciation.score != null ? aiRes.pronunciation.score : m.pronScore, m.limitedProduction, m.zeroOutput);
      const cS = clampHkeaaBand(aiRes.communication && aiRes.communication.score != null ? aiRes.communication.score : m.commScore, m.limitedProduction, m.zeroOutput);
      const vS = clampHkeaaBand(aiRes.vocabulary && aiRes.vocabulary.score != null ? aiRes.vocabulary.score : m.vocabScore, m.limitedProduction, m.zeroOutput);
      const iS = clampHkeaaBand(aiRes.ideas && aiRes.ideas.score != null ? aiRes.ideas.score : m.ideasScore, m.limitedProduction, m.zeroOutput);
      const tot = pS + cS + vS + iS;
      return enrichReportDiagnostics({
        ok: true,
        aiLive: true,
        mode: 'Part B',
        paperId: paper ? paper.id : 'custom_pb',
        paperTitle: question.en,
        questionType: question.typeLabel,
        durationSec,
        transcript: clean,
        dseLevel: scoreTotalToDseLevel(tot),
        total28: tot,
        wordCount: m.wordCount,
        domains: {
          pronunciation: { score: pS, comment: aiRes.pronunciation.comment },
          communication: { score: cS, comment: aiRes.communication.comment },
          vocabulary: { score: vS, comment: aiRes.vocabulary.comment },
          ideas: { score: iS, comment: aiRes.ideas.comment }
        },
        structureXray: aiRes.structureXray || {
          opening: '开头立论方向基本清晰。',
          body: '中段论据可进一步补足香港日常或校园具体事例。',
          closing: '收尾较为自然。'
        },
        overallSummary: (m.limitedProduction ? '【产出受限触发 Band 2 上限规则】' : '') + (aiRes.overallSummary || ''),
        upgrades: Array.isArray(aiRes.upgrades) ? aiRes.upgrades : extractSentenceUpgrades(m.sentences, question.en),
        sampleScript: question.sampleScript || ''
      }, {
        mode: 'Part B',
        paper,
        question,
        utterances: [clean],
        coveredCount: 2,
        peerInteractions: 0,
        followUpAsked,
        followUpExpanded: fuExpanded,
        audioClips
      });
    }

    const durAssess = durationSec >= 40 && durationSec <= 62
      ? `用时 ${durationSec} 秒（约 ${m.wordCount} 词），落在 DSE 个人短讲 40–55 秒理想区间。`
      : (durationSec < 25 ? `用时仅 ${durationSec} 秒（约 ${m.wordCount} 词），过短易触发考官追问或 Band 2 上限。` : `用时 ${durationSec} 秒（共 ${m.wordCount} 词），展开篇幅较充足。`);

    const hasOpeningStance = /\b(believe|think|prefer|view|agree|disagree|depends|certainly|absolutely|if i were)\b/i.test(clean);
    const hasConcession = /\b(however|although|granted|admittedly|while|even though|on the other hand|despite)\b/i.test(clean);
    const hasExample = /\b(for example|for instance|such as|like|in my school|hong kong|form \d)\b/i.test(clean);
    const hasClosing = m.sentenceCount >= 3 || /\b(all in all|ultimately|therefore|in short|overall|so)\b/i.test(clean);

    return enrichReportDiagnostics({
      ok: true,
      aiLive: false,
      mode: 'Part B',
      paperId: paper ? paper.id : 'custom_pb',
      paperTitle: question.en,
      questionType: question.typeLabel,
      durationSec,
      transcript: clean,
      dseLevel: m.dseLevel,
      total28: m.total28,
      wordCount: m.wordCount,
      domains: {
        pronunciation: {
          score: m.pronScore,
          comment: formatOfficialBandComment('pronunciation', m.pronScore, durAssess)
        },
        communication: {
          score: m.commScore,
          comment: formatOfficialBandComment('communication', m.commScore,
            hasOpeningStance
              ? '零备考条件下能迅速定调开口、衔接自然。'
              : '开篇态度偏迟疑或策略单一，建议首句直接亮明观点。')
        },
        vocabulary: {
          score: m.vocabScore,
          comment: formatOfficialBandComment('vocabulary', m.vocabScore,
            m.lexHits >= 2
              ? `使用 ${m.lexHits} 处精准议论表达与复杂句型结构。`
              : '以常见基础词汇与短句为主，缺少重述或高阶搭配。')
        },
        ideas: {
          score: m.ideasScore,
          comment: formatOfficialBandComment('ideas', m.ideasScore,
            (hasExample ? '举出具体生活/校园事例支撑论点' : '缺少贴近生活或校园的细节例证') + (hasConcession ? '，且具备让步思辨延展。' : '，并需补充反面顾虑与自然收束。'))
        }
      },
      structureXray: {
        opening: hasOpeningStance ? '✓ 破题干脆：前 10 秒已能切入主题并给出明确倾向。' : '△ 需提速：首句建议直接回应核心是非/选择，忌绕圈子或背客套开场。',
        body: (hasExample && hasConcession) ? '✓ 展开丰满：兼顾了正面实例与反面让步权衡。' : '△ 建议补强：优先用“原因 + 港校/日常生活实例 + Granted that 让步对比”撑厚中段 35 秒。',
        closing: hasClosing ? '✓ 自然收束：结尾句有明确概括意识。' : '△ 收尾偏突兀：最后 8 秒记得用 Ultimately / All in all 收束核心结论。'
      },
      overallSummary: m.limitedProduction
        ? `严格对标 HKEAA 标准：仅 ${m.wordCount} 词，触发 Band 2 上限规则（总分 ${m.total28}/28 -> ${m.dseLevel}）。请展开至至少 40 词与 3 句以上以客观评定 Band 3–7。`
        : `严格对标 HKDSE Paper 4 官方 0–7 量表（总分 ${m.total28}/28 -> ${m.dseLevel}）：${durAssess}${hasConcession ? '已具让步对比视野，' : '建议补入具体实例与让步对照，'}对照下方示范朗读精进最有效。`,
      upgrades: extractSentenceUpgrades(m.sentences, question.en),
      sampleScript: question.sampleScript || ''
    }, {
      mode: 'Part B',
      paper,
      question,
      utterances: [clean],
      coveredCount: 2,
      peerInteractions: 0,
      followUpAsked,
      followUpExpanded: fuExpanded,
      audioClips
    });
  }

  /* ==================== 10. 全真四阶段 DSE 模考总评引擎 (Part A + Part B 合评 /28) ==================== */
  async function evaluateFullMock({ paper, groupStyle = 'balanced', pacingLabel = '标准实战', prepNotes = '', partALog = [], coveredBullets = [], partBQuestion, partBTranscript = '', partBDurationSec = 45, partBAudioClips = [] }) {
    const ctx = getGradeContext();
    const paCandidateTurns = partALog.filter(t => t.role === 'candidate');
    const paClips = paCandidateTurns.map(t => t.audioMeta).filter(Boolean);
    const allAudioClips = [...paClips, ...(partBAudioClips || [])].filter(Boolean);
    const paText = partALog.map(t => `${t.speakerLabel}: ${t.text}`).join('\n');

    const prompt = [
      `[CHALKBOARD_EVAL] 请以香港考评局 (HKEAA) HKDSE Paper 4 考官身份，严格按官方《DSE口语评分标准》0–7 整数等级制对即将参加 HKDSE 公开考试的考生全真模拟考试（小组设定：${groupStyle}）进行四维总评（满分 28 -> HKDSE Level 1–5**，完全不按其他体系或年级放宽或调整标准）。`,
      HKEAA_RUBRIC_PROMPT_SUMMARY,
      `考试卷目：${paper.code || ''} ${paper.titleEn}\n考生备考笔记：${prepNotes || '未填'}\nPart A 已覆盖议纲：${coveredBullets.length}/${(paper.partABullets || []).length}`,
      `Part A 四人互动实录：\n${paText || '(无 Part A 记录)'}`,
      `Part B 个人短讲提问（${partBQuestion.typeLabel}）：${partBQuestion.en}\n考生 Part B 作答（用时 ${partBDurationSec}s）：${partBTranscript || '(无 Part B 作答)'}`,
      '四个维度分数必须是 0 到 7 的整数；仅返回单个合法 JSON 对象（无 Markdown 反引号）：',
      '{"dseLevel":"Level 5","total28":20,"pronunciation":{"score":5,"comment":"对标Band X与官方描述点评语音流利度"},"communication":{"score":5,"comment":"对标Band X点评Part A沟通策略及Part B从容度"},"vocabulary":{"score":5,"comment":"对标Band X点评词汇精准度、句式复杂度与自纠能力"},"ideas":{"score":5,"comment":"对标Band X点评Part A/B论证深度与细节延展"},"partAReview":"2句复盘 Part A 小组表现（含互动次数与盲区）","partBReview":"2句复盘 Part B 1分钟短讲表现与结构建议","overallSummary":"70字总评定位","strengths":["优势1","优势2"],"improvements":["可执行提分点1","可执行提分点2"],"upgrades":[{"original":"考生原句","upgraded":"5** 升档表达","note":"提分解析"}],"partBSampleScript":"1段 5** 个人短讲示范范文"}'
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
        partBTranscript,
        partBDurationSec
      },
      fallbackPrompt: prompt,
      convKey: 'dse_eval_mock_' + Date.now(),
      parseFn: d => d && d.dseLevel && d.pronunciation,
      timeoutMs: 40000
    });
    const allTexts = [...paCandidateTurns.map(t => t.text), partBTranscript].filter(Boolean);
    const m = analyzeCandidateTextMetrics(allTexts, coveredBullets.length, partBDurationSec);

    if (aiRes.ok) {
      const pS = clampHkeaaBand(aiRes.pronunciation && aiRes.pronunciation.score != null ? aiRes.pronunciation.score : m.pronScore, m.limitedProduction, m.zeroOutput);
      const cS = clampHkeaaBand(aiRes.communication && aiRes.communication.score != null ? aiRes.communication.score : m.commScore, m.limitedProduction, m.zeroOutput);
      const vS = clampHkeaaBand(aiRes.vocabulary && aiRes.vocabulary.score != null ? aiRes.vocabulary.score : m.vocabScore, m.limitedProduction, m.zeroOutput);
      const iS = clampHkeaaBand(aiRes.ideas && aiRes.ideas.score != null ? aiRes.ideas.score : m.ideasScore, m.limitedProduction, m.zeroOutput);
      const tot = pS + cS + vS + iS;
      const report = enrichReportDiagnostics({
        ok: true,
        aiLive: true,
        gradeLevel: ctx.grade,
        paperId: paper.id,
        paperCode: paper.code,
        paperTitle: paper.titleZh,
        paperTitleEn: paper.titleEn,
        groupStyle,
        pacingLabel,
        dseLevel: scoreTotalToDseLevel(tot),
        total28: tot,
        partAStats: {
          turns: paCandidateTurns.length,
          peerLinks: m.peerInteractions,
          bulletsCovered: coveredBullets.length,
          bulletsTotal: (paper.partABullets || []).length
        },
        partBStats: {
          questionEn: partBQuestion.en,
          questionType: partBQuestion.typeLabel,
          durationSec: partBDurationSec,
          transcript: partBTranscript
        },
        domains: {
          pronunciation: { score: pS, comment: aiRes.pronunciation.comment },
          communication: { score: cS, comment: aiRes.communication.comment },
          vocabulary: { score: vS, comment: aiRes.vocabulary.comment },
          ideas: { score: iS, comment: aiRes.ideas.comment }
        },
        partAReview: aiRes.partAReview,
        partBReview: aiRes.partBReview,
        overallSummary: (m.limitedProduction ? '【产出受限触发 Band 2 上限规则】' : '') + (aiRes.overallSummary || ''),
        strengths: aiRes.strengths || [],
        improvements: aiRes.improvements || [],
        upgrades: Array.isArray(aiRes.upgrades) ? aiRes.upgrades : extractSentenceUpgrades(m.sentences, paper.titleEn),
        partBSampleScript: aiRes.partBSampleScript || partBQuestion.sampleScript || ''
      }, {
        mode: 'Full Mock',
        paper,
        question: partBQuestion,
        utterances: allTexts,
        coveredCount: coveredBullets.length,
        peerInteractions: m.peerInteractions,
        audioClips: allAudioClips
      });
      return saveMockHistoryItem(report);
    }

    // 离线严格 HKEAA 综合评核报告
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
      partAStats: {
        turns: paCandidateTurns.length,
        peerLinks: m.peerInteractions,
        bulletsCovered: coveredBullets.length,
        bulletsTotal: (paper.partABullets || []).length
      },
      partBStats: {
        questionEn: partBQuestion.en,
        questionType: partBQuestion.typeLabel,
        durationSec: partBDurationSec,
        transcript: partBTranscript
      },
      domains: {
        pronunciation: {
          score: m.pronScore,
          comment: formatOfficialBandComment('pronunciation', m.pronScore,
            `全场（Part A + Part B）共输出约 ${m.wordCount} 词。`)
        },
        communication: {
          score: m.commScore,
          comment: formatOfficialBandComment('communication', m.commScore,
            m.peerInteractions >= 2
              ? `Part A 共完成 ${paCandidateTurns.length} 轮发言，主动呼应队友 ${m.peerInteractions} 次且 Part B 承压稳定。`
              : `Part A 完成 ${paCandidateTurns.length} 轮发言，直接承接或邀请同学次数偏少（${m.peerInteractions} 次）。`)
        },
        vocabulary: {
          score: m.vocabScore,
          comment: formatOfficialBandComment('vocabulary', m.vocabScore,
            m.lexHits >= 2
              ? `命中 ${m.lexHits} 组切合本卷议题的高阶表达，兼有句式变化。`
              : '以基础日常词汇和简单句为主，较少展示复杂句式与自我重述(rephrase)。')
        },
        ideas: {
          score: m.ideasScore,
          comment: formatOfficialBandComment('ideas', m.ideasScore,
            `覆盖 Part A 议纲 ${coveredBullets.length}/${(paper.partABullets || []).length} 项，Part B 短讲用时 ${partBDurationSec} 秒。`)
        }
      },
      partAReview: `你共发言 ${paCandidateTurns.length} 轮、推动讨论覆盖 ${coveredBullets.length}/${(paper.partABullets || []).length} 项要点；与 Bosco、Chloe、Jason 互动时注意“先简评再递进”，避免单向陈述。`,
      partBReview: `Part B 面对「${partBQuestion.typeLabel}」用时 ${partBDurationSec} 秒完成陈述；下一次留意在前 8 秒立刻亮明核心态度，并用“实例+让步”稳住 45–55 秒最佳时长。`,
      overallSummary: m.limitedProduction
        ? `严格依据 HKEAA《DSE口语评分标准》：全场有效英文仅 ${m.wordCount} 词，触发 Band 2 语言产出上限规则（总分 ${m.total28}/28 -> ${m.dseLevel}）。请积极在 Part A 展开多轮讨论并完整回答 Part B 才能进入 Band 3–7。`
        : `严格依据 HKEAA Paper 4 官方 0–7 整数标准（面向即将应考 HKDSE 的考生）：本场总分 ${m.total28}/28，预估等级 ${m.dseLevel}。`,
      strengths: [
        paCandidateTurns.length >= 2 ? '能连续融入多轮四人英文小组讨论，配合考纲稳步展开' : '已按考场流程完成 Part A 与 Part B 尝试',
        m.markerHits >= 2 ? '主动使用逻辑连接词（because / however 等），表达具备清晰条理' : '围绕考卷核心议题作答，具备基本切题意识'
      ],
      improvements: [
        'Part A 积极采用“承接上一位同学 + 点名邀请沉默组员”的完整互动策略（冲击 Band 5–7）',
        'Part B 避免套语与碎片短句，确保在 45–55 秒内给出清晰立场、具体事例与让步延伸'
      ],
      upgrades: extractSentenceUpgrades(m.sentences, paper.titleEn),
      partBSampleScript: partBQuestion.sampleScript || ''
    }, {
      mode: 'Full Mock',
      paper,
      question: partBQuestion,
      utterances: allTexts,
      coveredCount: coveredBullets.length,
      peerInteractions: m.peerInteractions,
      audioClips: allAudioClips
    });
    return saveMockHistoryItem(report);
  }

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
      const wordScore = m.wordCount >= 115 ? 5.6 : (m.wordCount >= 75 ? 4.9 : (m.wordCount >= 45 ? 4.0 : 3.0));
      const depthBonus = (avgWordsPerTurn >= 25 ? 0.8 : (avgWordsPerTurn >= 18 ? 0.45 : 0))
        + Math.min(0.95, m.lexHits * 0.32)
        + Math.min(0.95, complexHits * 0.42)
        + Math.min(0.75, m.peerInteractions * 0.28)
        + (m.markerHits >= 2 ? 0.35 : 0)
        + (coveredBullets.length >= 3 ? 0.25 : 0);
      let rawBand = Math.max(3, Math.min(7, Math.round(wordScore + depthBonus)));
      if (m.wordCount < 35) rawBand = Math.min(4, rawBand);
      else if (m.wordCount < 60 || meaningfulTurns < 2) rawBand = Math.min(5, rawBand);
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
        1: [0, 1],
        2: [1, 0],
        3: [2, 3],
        4: [4, 3],
        5: [5, 4],
        6: [6, 5],
        7: [7, 6]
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
    generatePartBFollowUp,
    evaluatePartADrill,
    evaluatePartBResponse,
    evaluateFullMock
  });
})(window);
