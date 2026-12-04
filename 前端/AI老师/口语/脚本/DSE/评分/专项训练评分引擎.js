/**
 * DSE Part A 与 Part B 专项评分引擎 (前端/AI老师/口语/脚本/DSE/评分/专项训练评分引擎.js)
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

  async function evaluatePartADrill({ paper, turnHistory = [], prepNotes = '', coveredBullets = [], activeBullets = [], audioClips = [] }) {
    const studentTurns = turnHistory.filter(t => t.role === 'candidate');
    const resolvedClips = (audioClips && audioClips.length)
      ? audioClips
      : studentTurns.map(t => t.audioMeta).filter(Boolean);
    const stTexts = sanitizeCandidateUtterances(studentTurns.map(t => t.text));
    const groupCoveredUnion = Array.from(new Set([...(coveredBullets || []), ...(activeBullets || [])]));
    const m = analyzeCandidateTextMetrics(stTexts, {
      mode: 'Part A',
      paper,
      coveredCount: coveredBullets.length,
      turnCount: stTexts.length,
      audioClips: resolvedClips
    });

    if (m.zeroOutput) {
      const bulletsTotal = (paper.partABullets || []).length;
      const introModelTurn = (D && typeof D.buildCalibratedPartAModelTurn === 'function')
        ? D.buildCalibratedPartAModelTurn({ pronScore: 0, commScore: 0, vocabScore: 0, ideasScore: 0, total28: 0, dseLevel: 'Unclassified' }, paper)
        : '';
      return enrichReportDiagnostics({
        ok: true,
        aiLive: false,
        mode: 'Part A',
        paperId: paper.id,
        paperTitle: paper.titleZh,
        dseLevel: 'Unclassified',
        total28: 0,
        metrics: {
          turnCount: 0,
          wordCount: 0,
          peerInteractions: 0,
          bulletsCovered: 0,
          groupBulletsCovered: groupCoveredUnion.length,
          bulletsTotal
        },
        domains: {
          pronunciation: {
            score: 0,
            comment: formatOfficialBandComment('pronunciation', 0, '本次未进行有效英文发言，未检测到可识别英文语音。')
          },
          communication: {
            score: 0,
            comment: formatOfficialBandComment('communication', 0, '本次未参与小组讨论发言，暂无沟通与互动策略表现。')
          },
          vocabulary: {
            score: 0,
            comment: formatOfficialBandComment('vocabulary', 0, '本次未检测到有效英文词汇或句式输出。')
          },
          ideas: {
            score: 0,
            comment: formatOfficialBandComment('ideas', 0, `本次个人未发表讨论观点（同组 AI 已推进 ${coveredBullets.length}/${bulletsTotal} 项）。`)
          }
        },
        overallSummary: '本次练习未检测到有效英文发言（0 轮 / 0 词），按 HKEAA Paper 4 官方标准评定为 Band 0（Unclassified）。可先查看下方 Band 2–3 入门接话示范与节奏拆解，准备好后再试一轮。',
        upgrades: [],
        modelTurn: introModelTurn
      }, {
        mode: 'Part A',
        paper,
        utterances: [],
        coveredCount: 0,
        peerInteractions: 0,
        audioClips: resolvedClips
      });
    }

    const transcriptSummary = turnHistory.map(t => `${t.speakerLabel}: ${t.text}`).join('\n');

    const prompt = [
      `[CHALKBOARD_EVAL] 请以香港考评局 (HKEAA) HKDSE Paper 4 严格资深考官身份，实事求是评核以下【Part A 小组互动】完整记录（面向即将参加 HKDSE 公开考试的考生，绝不虚高打分）。`,
      HKEAA_RUBRIC_PROMPT_SUMMARY,
      `试卷题目：${paper.titleEn}\n提纲要求：${(paper.partABullets || []).join('；')}\n全组推进议纲编号：${groupCoveredUnion.map(i => i + 1).join(',') || '较少'}（注意：仅计入 Candidate A 本人的观点，绝不把 AI 队友发言算作考生功劳！）`,
      `完整互动记录：\n${transcriptSummary || '(考生发言极少)'}`,
      '【严格实证铁律】1) 四个维度必须严格给 0–7 整数，切勿偏高或默认给 5 分；2) 所有点评与亮点必须严格依据 Candidate A 真实发言文本，严禁杜撰考生未说过的句子、词块或未测得的音量表现；3) upgrades 中的 original 必须逐字摘自 Candidate A 真实发言（不足 3 句只给实际条数，绝不虚构原句！），升级档位匹配其真实评核 +1 至 +2 档并标注 targetBand (2..7)；仅返回单个合法 JSON 对象（无 Markdown 反引号）：',
      '{"dseLevel":"Level 3","total28":12,"pronunciation":{"score":3,"comment":"先写Band X及官方依据，再给客观中文点评","highlight":"1句真实观察（低分如实写现状，勿虚夸）","advice":"1句对应下一档的可落地建议"},"communication":{"score":3,"comment":"严格结合Candidate A实际轮次/承接/点名评价","highlight":"1句真实观察","advice":"1句互动策略建议"},"vocabulary":{"score":3,"comment":"严格引用真实用词、句式与语法错误(若有)评价","highlight":"1句真实观察","advice":"1句词汇句型升级建议"},"ideas":{"score":3,"comment":"严格结合Candidate A个人观点/理由/例证/切题度评价","highlight":"1句真实观察","advice":"1句论证深化建议"},"overallSummary":"70字以内客观总评（指出真实得分瓶颈）","upgrades":[{"original":"逐字摘自Candidate A的真实原句","upgraded":"匹配下一至两档的升档表达","targetBand":4,"targetLabel":"Band 4 升级","note":"中文提分原因"}],"modelTurn":"1段符合该考卷语境且匹配考生下一至两档水平的示范同伴接话回应（50词左右）"}'
    ].join('\n');

    const aiRes = await callDseAi({
      action: 'evaluate_part_a',
      payload: { paper, turnHistory, prepNotes, coveredBullets },
      fallbackPrompt: prompt,
      convKey: 'dse_eval_pa_' + Date.now(),
      parseFn: d => d && d.dseLevel && d.pronunciation,
      timeoutMs: 36000
    });

    const effectiveBullets = Math.max(m.personalBulletsCovered, stTexts.length > 0 ? Math.min(coveredBullets.length, Math.max(1, stTexts.length)) : 0);

    if (aiRes.ok) {
      const pS = applyObjectiveScoreCeilings(aiRes.pronunciation && aiRes.pronunciation.score, m.pronScore, m.ceilings.pronunciation, m);
      const cS = applyObjectiveScoreCeilings(aiRes.communication && aiRes.communication.score, m.commScore, m.ceilings.communication, m);
      const vS = applyObjectiveScoreCeilings(aiRes.vocabulary && aiRes.vocabulary.score, m.vocabScore, m.ceilings.vocabulary, m);
      const iS = applyObjectiveScoreCeilings(aiRes.ideas && aiRes.ideas.score, m.ideasScore, m.ceilings.ideas, m);
      const tot = pS + cS + vS + iS;
      const aiDseLevel = scoreTotalToDseLevel(tot);
      const aiScoresObj = { pronScore: pS, commScore: cS, vocabScore: vS, ideasScore: iS, total28: tot, dseLevel: aiDseLevel };
      const authenticAiUpgrades = filterAuthenticUpgrades(aiRes.upgrades, stTexts);
      const hasCalibratedAi = authenticAiUpgrades.length > 0 && authenticAiUpgrades.some(u => u && Number(u.targetBand) >= 2);
      return enrichReportDiagnostics({
        ok: true,
        aiLive: true,
        targetCalibrated: hasCalibratedAi,
        mode: 'Part A',
        paperId: paper.id,
        paperTitle: paper.titleZh,
        dseLevel: aiDseLevel,
        total28: tot,
        metrics: {
          turnCount: stTexts.length,
          wordCount: m.wordCount,
          peerInteractions: m.peerInteractions,
          bulletsCovered: effectiveBullets,
          groupBulletsCovered: groupCoveredUnion.length,
          personalBulletsCovered: m.personalBulletsCovered,
          bulletsTotal: (paper.partABullets || []).length
        },
        domains: {
          pronunciation: pickAiDomain(aiRes.pronunciation, pS),
          communication: pickAiDomain(aiRes.communication, cS),
          vocabulary: pickAiDomain(aiRes.vocabulary, vS),
          ideas: pickAiDomain(aiRes.ideas, iS)
        },
        overallSummary: (m.limitedProduction ? '【产出受限触发 Band 2 上限规则】' : (m.severeFragment ? '【输出过碎触发 Band 1 上限】' : '')) + (aiRes.overallSummary || ''),
        upgrades: authenticAiUpgrades.length
          ? authenticAiUpgrades
          : extractSentenceUpgrades(m.sentences.length ? m.sentences : stTexts, paper.titleEn, { scores: aiScoresObj, paper, mode: 'Part A' }),
        modelTurn: aiRes.modelTurn || ''
      }, {
        mode: 'Part A',
        paper,
        utterances: stTexts,
        coveredCount: effectiveBullets,
        peerInteractions: m.peerInteractions,
        audioClips: resolvedClips
      });
    }

    const offlineModelTurn = (D && typeof D.buildCalibratedPartAModelTurn === 'function')
      ? D.buildCalibratedPartAModelTurn(m, paper)
      : '';

    // 离线严格量化评估（所有描述严格基于实际观测指标）
    return enrichReportDiagnostics({
      ok: true,
      aiLive: false,
      mode: 'Part A',
      paperId: paper.id,
      paperTitle: paper.titleZh,
      dseLevel: m.dseLevel,
      total28: m.total28,
      metrics: {
        turnCount: stTexts.length,
        wordCount: m.wordCount,
        peerInteractions: m.peerInteractions,
        bulletsCovered: effectiveBullets,
        groupBulletsCovered: coveredBullets.length,
        personalBulletsCovered: m.personalBulletsCovered,
        bulletsTotal: (paper.partABullets || []).length
      },
      domains: {
        pronunciation: {
          score: m.pronScore,
          comment: formatOfficialBandComment('pronunciation', m.pronScore,
            `完成 ${stTexts.length} 轮约 ${m.wordCount} 词有效英文输出（均句约 ${m.avgWordsPerClause} 词）${m.fillerCount ? `，检测到 ${m.fillerCount} 处犹豫词` : ''}${m.audioStats ? `，录音 ${m.audioStats.durationSec} 秒含 ${m.audioStats.pauseCount} 处句中停顿` : ''}。`)
        },
        communication: {
          score: m.commScore,
          comment: formatOfficialBandComment('communication', m.commScore,
            m.peerInteractions >= 2
              ? `共发言 ${stTexts.length} 轮、主动呼应/承接队友 ${m.peerInteractions} 次${m.invitedPeers.length ? `（提及 ${m.invitedPeers.join('、')}）` : ''}${m.hasInvite ? '，并主动抛球邀人' : '，但较少主动向队友提问抛球'}。`
              : `共发言 ${stTexts.length} 轮，直接承接或邀请同学仅 ${m.peerInteractions} 次，偏向独立陈述而非双向小组互动。`)
        },
        vocabulary: {
          score: m.vocabScore,
          comment: formatOfficialBandComment('vocabulary', m.vocabScore,
            `有效词汇 ${m.wordCount} 词（${m.uniqueWords} 个不同词），命中 ${m.lexHits} 处进阶词汇与 ${m.complexSyntaxCount} 种复合句型${m.grammarErrors.length ? `，检出 ${m.grammarErrors.length} 处语法问题（如：${m.grammarErrors[0].label}）` : '，暂未检出明显基础语法错'}。`)
        },
        ideas: {
          score: m.ideasScore,
          comment: formatOfficialBandComment('ideas', m.ideasScore,
            `命中题干相关核心词 ${m.topicTermHits} 处、个人触及 ${m.personalBulletsCovered}/${(paper.partABullets || []).length} 项议纲（全组 ${groupCoveredUnion.length} 项），${m.hasExample ? '含具体场景例证' : '缺少具体校园/生活例证'}${m.hasConcession ? '且有让步对比' : '且缺少反面权衡'}。`)
        }
      },
      overallSummary: m.severeFragment
        ? `依据 HKEAA Paper 4 标准：有效英文仅 ${m.wordCount} 词且过于零碎，评定为 ${m.dseLevel}（${m.total28}/28）。请先完整说出 2–3 句切题主谓宾句子再提交。`
        : (m.limitedProduction
          ? `依据 HKEAA Paper 4 标准：有效英文 ${m.wordCount} 词（${stTexts.length} 轮），触发 Band 2 产出受限上限规则（最高 2/7），评定 ${m.dseLevel}（${m.total28}/28）。`
          : `依据 HKEAA Paper 4 官方四维标准（总分 ${m.total28}/28 -> ${m.dseLevel}）：完成 ${stTexts.length} 轮约 ${m.wordCount} 词输出、呼应队友 ${m.peerInteractions} 次${m.grammarErrors.length ? `、检出 ${m.grammarErrors.length} 处语法问题` : ''}。`),
      upgrades: extractSentenceUpgrades(m.sentences.length ? m.sentences : stTexts, paper.titleEn, { scores: m, paper, mode: 'Part A' }),
      modelTurn: offlineModelTurn
    }, {
      mode: 'Part A',
      paper,
      utterances: stTexts,
      coveredCount: effectiveBullets,
      peerInteractions: m.peerInteractions,
      audioClips: resolvedClips
    });
  }

  async function evaluatePartBResponse({ paper, question, transcript, durationSec = 45, followUpAsked = false, audioClips = [] }) {
    const cleanUtts = sanitizeCandidateUtterances([transcript]);
    const clean = cleanUtts.join(' ');
    const m = analyzeCandidateTextMetrics(cleanUtts, {
      mode: 'Part B',
      paper,
      question,
      durationSec,
      followUpAsked,
      audioClips
    });
    const fuExpanded = !followUpAsked || m.wordCount >= 28;

    if (m.zeroOutput) {
      const introScript = (D && typeof D.buildCalibratedPartBScript === 'function')
        ? D.buildCalibratedPartBScript({ mode: 'Part B', dseLevel: 'Unclassified', total28: 0, domains: { pronunciation: { score: 0 }, communication: { score: 0 }, vocabulary: { score: 0 }, ideas: { score: 0 } }, autoTags: { noSpeech: true } }, paper, question)
        : '';
      return enrichReportDiagnostics({
        ok: true,
        aiLive: false,
        mode: 'Part B',
        paperId: paper ? paper.id : 'custom_pb',
        paperTitle: question.zh || (paper && paper.titleZh) || question.en,
        questionEn: question.en,
        questionType: question.typeLabel,
        durationSec,
        transcript: '',
        dseLevel: 'Unclassified',
        total28: 0,
        wordCount: 0,
        domains: {
          pronunciation: { score: 0, comment: formatOfficialBandComment('pronunciation', 0, '本次未检测到有效英文语音输出。') },
          communication: { score: 0, comment: formatOfficialBandComment('communication', 0, '本次未作出有效口语回应，无法评定控时与沟通策略。') },
          vocabulary: { score: 0, comment: formatOfficialBandComment('vocabulary', 0, '本次未检测到可辨识英文词汇或句式。') },
          ideas: { score: 0, comment: formatOfficialBandComment('ideas', 0, '本次未产出与考官问题相关的观点内容。') }
        },
        structureXray: null,
        overallSummary: '本次 Part B 短讲未检测到有效英文作答（0 词），按 HKEAA Paper 4 官方标准评定为 Band 0（Unclassified）。可先听下方 Band 2–3 入门破题示范再重新开麦作答。',
        upgrades: [],
        sampleScript: introScript
      }, {
        mode: 'Part B',
        paper,
        question,
        utterances: [],
        coveredCount: 0,
        peerInteractions: 0,
        followUpAsked,
        followUpExpanded: false,
        audioClips
      });
    }

    const prompt = [
      `[CHALKBOARD_EVAL] 请以香港考评局 (HKEAA) HKDSE Paper 4 严格考官身份，实事求是按官方《DSE口语评分标准》0–7 整数等级制批改以下 Part B 个人短讲。`,
      HKEAA_RUBRIC_PROMPT_SUMMARY,
      `题型：${question.typeLabel || '综合问答题'}\n考官提问：${question.en}\n作答用时：${durationSec} 秒\n考生真实实录：${clean}`,
      '【严格实证铁律】1) 四个维度分数必须是 0 到 7 的整数，切忌虚高打分或默认给 5 分；2) 所有 comment、highlight、advice 与 structureXray 必须严格对照考生真实作答与耗时，严禁编造未说过的词句或例证；3) upgrades 中的 original 必须逐字摘自考生真实作答（不足 3 句只给对应条数，绝不虚构原句！），升级档位按真实评核跳 +1 至 +2 档并标注 targetBand (2..7)；仅返回单个合法 JSON 对象（无 Markdown 反引号）：',
      '{"dseLevel":"Level 3","total28":12,"pronunciation":{"score":3,"comment":"严格基于真实输出与流畅度的评价","highlight":"1句真实观察（低分如实写现状）","advice":"1句发音节奏建议"},"communication":{"score":3,"comment":"严格基于真实开场/控时/收尾评价","highlight":"1句真实观察","advice":"1句控时与衔接建议"},"vocabulary":{"score":3,"comment":"严格基于真实用词、句式与语法错误(若有)评价","highlight":"1句真实观察","advice":"1句词汇升档建议"},"ideas":{"score":3,"comment":"严格基于真实观点、例证与切题度评价","highlight":"1句真实观察","advice":"1句论证深化建议"},"structureXray":{"opening":{"status":"状态","tone":"good|ok|warn|bad","diagnosis":"严格基于考生实际首句诊断0-10s破题表现","tip":"对应下一档的改进建议"},"body":{"status":"状态","tone":"good|ok|warn|bad","diagnosis":"严格基于考生实际中段诊断10-45s论据与例证","tip":"对应下一档的改进建议"},"closing":{"status":"状态","tone":"good|ok|warn|bad","diagnosis":"严格基于考生实际尾句与用时诊断45-60s收束","tip":"对应下一档的改进建议"}},"overallSummary":"70字客观总评","upgrades":[{"original":"逐字摘自考生作答的原句","upgraded":"匹配下一至两档的升档改写","targetBand":4,"targetLabel":"Band 4 升级","note":"中文解析"}]}'
    ].join('\n');

    const aiRes = await callDseAi({
      action: 'evaluate_part_b',
      payload: { paper, question, studentTurn: clean, durationSec },
      fallbackPrompt: prompt,
      convKey: 'dse_eval_pb_' + Date.now(),
      parseFn: d => d && d.dseLevel && d.pronunciation,
      timeoutMs: 34000
    });

    if (aiRes.ok) {
      const pS = applyObjectiveScoreCeilings(aiRes.pronunciation && aiRes.pronunciation.score, m.pronScore, m.ceilings.pronunciation, m);
      const cS = applyObjectiveScoreCeilings(aiRes.communication && aiRes.communication.score, m.commScore, m.ceilings.communication, m);
      const vS = applyObjectiveScoreCeilings(aiRes.vocabulary && aiRes.vocabulary.score, m.vocabScore, m.ceilings.vocabulary, m);
      const iS = applyObjectiveScoreCeilings(aiRes.ideas && aiRes.ideas.score, m.ideasScore, m.ceilings.ideas, m);
      const tot = pS + cS + vS + iS;
      const aiDseLevel = scoreTotalToDseLevel(tot);
      const aiScoresObj = { pronScore: pS, commScore: cS, vocabScore: vS, ideasScore: iS, total28: tot, dseLevel: aiDseLevel };
      const authenticAiUpgrades = filterAuthenticUpgrades(aiRes.upgrades, cleanUtts);
      const hasCalibratedAi = authenticAiUpgrades.length > 0 && authenticAiUpgrades.some(u => u && Number(u.targetBand) >= 2);
      return enrichReportDiagnostics({
        ok: true,
        aiLive: true,
        targetCalibrated: hasCalibratedAi,
        mode: 'Part B',
        paperId: paper ? paper.id : 'custom_pb',
        paperTitle: question.zh || (paper && paper.titleZh) || question.en,
        questionEn: question.en,
        questionType: question.typeLabel,
        durationSec,
        transcript: clean,
        dseLevel: aiDseLevel,
        total28: tot,
        wordCount: m.wordCount,
        domains: {
          pronunciation: pickAiDomain(aiRes.pronunciation, pS),
          communication: pickAiDomain(aiRes.communication, cS),
          vocabulary: pickAiDomain(aiRes.vocabulary, vS),
          ideas: pickAiDomain(aiRes.ideas, iS)
        },
        structureXray: (aiRes.structureXray && typeof aiRes.structureXray === 'object') ? aiRes.structureXray : null,
        overallSummary: (m.limitedProduction ? '【产出受限触发 Band 2 上限规则】' : (m.severeFragment ? '【输出过碎触发 Band 1 上限】' : '')) + (aiRes.overallSummary || ''),
        upgrades: authenticAiUpgrades.length
          ? authenticAiUpgrades
          : extractSentenceUpgrades(m.sentences.length ? m.sentences : cleanUtts, question.en, { scores: aiScoresObj, paper, question, mode: 'Part B' }),
        sampleScript: question.sampleScript || ''
      }, {
        mode: 'Part B',
        paper,
        question,
        utterances: cleanUtts,
        coveredCount: 0,
        peerInteractions: 0,
        followUpAsked,
        followUpExpanded: fuExpanded,
        audioClips
      });
    }

    const durAssess = durationSec >= 40 && durationSec <= 58
      ? `用时 ${durationSec} 秒、有效英文 ${m.wordCount} 词（落在 40–55 秒理想控时区间）。`
      : (durationSec > 0 && durationSec < 25
        ? `用时仅 ${durationSec} 秒、有效英文 ${m.wordCount} 词，明显偏短。`
        : `用时 ${durationSec} 秒、有效英文 ${m.wordCount} 词${m.fillerCount ? `（含 ${m.fillerCount} 处犹豫词）` : ''}。`);

    return enrichReportDiagnostics({
      ok: true,
      aiLive: false,
      mode: 'Part B',
      paperId: paper ? paper.id : 'custom_pb',
      paperTitle: question.zh || (paper && paper.titleZh) || question.en,
      questionEn: question.en,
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
            `${m.hasStance ? '首段已给出基本立场，' : '开篇缺少明确立场词，'}${m.hasClosing ? '末段具收束信号词' : '缺少明确总结收尾信号'}${followUpAsked ? '（期间因回答较短触发考官追问）' : ''}。`)
        },
        vocabulary: {
          score: m.vocabScore,
          comment: formatOfficialBandComment('vocabulary', m.vocabScore,
            `共输出 ${m.wordCount} 词（${m.uniqueWords} 个不同词），命中 ${m.lexHits} 处进阶词汇与 ${m.complexSyntaxCount} 种复合句型${m.grammarErrors.length ? `，检出 ${m.grammarErrors.length} 处语法问题（如：${m.grammarErrors[0].label}）` : '，未检出明显基础语法错'}。`)
        },
        ideas: {
          score: m.ideasScore,
          comment: formatOfficialBandComment('ideas', m.ideasScore,
            `命中题干关键词 ${m.topicTermHits} 处，${m.hasReason ? '含因果说明' : '缺原因展开'}、${m.hasExample ? '有具体场景例证' : '缺少生活/校园例证'}、${m.hasConcession ? '具备让步对比' : '缺少反面权衡'}。`)
        }
      },
      structureXray: null,
      overallSummary: m.severeFragment
        ? `严格对标 HKEAA 标准：仅 ${m.wordCount} 词且过于零碎，评定 ${m.dseLevel}（${m.total28}/28）。请至少完整说出立场 + 1 条原因。`
        : (m.limitedProduction
          ? `严格对标 HKEAA 标准：有效英文仅 ${m.wordCount} 词，触发 Band 2 产出上限规则（总分 ${m.total28}/28 -> ${m.dseLevel}）。`
          : `严格对标 HKDSE Paper 4 官方 0–7 量表（总分 ${m.total28}/28 -> ${m.dseLevel}）：${durAssess}${m.grammarErrors.length ? `检出 ${m.grammarErrors.length} 处语法问题，` : ''}${m.hasConcession ? '具备一定对比意识。' : '建议补入具体实例与反面让步。'}`),
      upgrades: extractSentenceUpgrades(m.sentences.length ? m.sentences : cleanUtts, question.en, { scores: m, paper, question, mode: 'Part B' }),
      sampleScript: question.sampleScript || ''
    }, {
      mode: 'Part B',
      paper,
      question,
      utterances: cleanUtts,
      coveredCount: 0,
      peerInteractions: 0,
      followUpAsked,
      followUpExpanded: fuExpanded,
      audioClips
    });
  }


  Object.assign(_NS, { evaluatePartADrill, evaluatePartBResponse });
})(window);
