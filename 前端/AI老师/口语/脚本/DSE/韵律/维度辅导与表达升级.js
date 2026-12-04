/**
 * DSE 四维精准辅导与地道表达升级引擎 (前端/AI老师/口语/脚本/DSE/韵律/维度辅导与表达升级.js)
 */
(function (global) {
  'use strict';
  const D = global.DseEngine;
  const getPaperById = (...a) => D.getPaperById(...a);
  const _NS = (D._prosody = D._prosody || {});

  const PLACEHOLDER_UTT_RE = _NS.PLACEHOLDER_UTT_RE;
  const FABRICATED_LEGACY_ORIG_RE = _NS.FABRICATED_LEGACY_ORIG_RE;
  const OLD_HARDCODED_UPGRADE_RE = _NS.OLD_HARDCODED_UPGRADE_RE;
  const OLD_HARDCODED_MODEL_TURN_RE = _NS.OLD_HARDCODED_MODEL_TURN_RE;
  const cleanRealUtterances = (...a) => _NS.cleanRealUtterances(...a);
  const detectGrammarIssuesWithSnippets = (...a) => _NS.detectGrammarIssuesWithSnippets(...a);
  const splitProsodySentences = (...a) => _NS.splitProsodySentences(...a);
  const formatUpgradeTierTag = (...a) => _NS.formatUpgradeTierTag(...a);
  const formatSampleTierTag = (...a) => _NS.formatSampleTierTag(...a);
  const extractSafeTopicRef = (...a) => _NS.extractSafeTopicRef(...a);
  const resolveReportTargetProfile = (...a) => _NS.resolveReportTargetProfile(...a);
  const buildCalibratedSentenceForBand = (...a) => _NS.buildCalibratedSentenceForBand(...a);
  const buildCalibratedSampleSentences = (...a) => _NS.buildCalibratedSampleSentences(...a);
  const buildCalibratedPartAModelTurn = (...a) => _NS.buildCalibratedPartAModelTurn(...a);
  const extractMatchedHighlights = (...a) => _NS.extractMatchedHighlights(...a);
  const bandTierLabel = (...a) => _NS.bandTierLabel(...a);

  function enrichDomainsCoaching(report, { mode = 'Part A', paper = null, question = null, utterances = [], coveredCount = 0, peerInteractions = 0, autoTags = null } = {}) {
    if (!report || !report.domains) return report && report.domains;
    const cleanUtts = cleanRealUtterances(utterances);
    const joined = cleanUtts.join(' ');
    const low = joined.toLowerCase();
    const rawWords = low.match(/[a-z]+(?:['’-][a-z]+)*/g) || [];
    const fillerRe = /^(um+|uh+|er+|erm+|ah+|hmm+)$/i;
    const fillersFound = rawWords.filter(w => fillerRe.test(w));
    const words = rawWords.filter(w => !fillerRe.test(w));
    const wordCount = words.length;
    const uniqueWords = words.length ? new Set(words).size : 0;
    const sentences = joined ? joined.split(/[.!?]+/).map(s => s.trim()).filter(Boolean) : [];
    const avgWordsPerSent = sentences.length ? Number((wordCount / sentences.length).toFixed(1)) : wordCount;
    const stutterMatch = low.match(/\b([a-z]{1,12})\s+\1\b/);
    const isPartB = /part\s*b/i.test(String(mode || report.mode || ''));
    const isMock = !report.mode || Boolean(report.partAStats && report.partBStats);
    const noSpeech = wordCount === 0 || Boolean(autoTags && autoTags.noSpeech);

    const turnCount = isPartB
      ? (wordCount > 0 ? 1 : 0)
      : (cleanUtts.length || Number((report.metrics && report.metrics.turnCount) || (report.partAStats && report.partAStats.turns) || 0));
    const paTurns = isMock ? Number((report.partAStats && report.partAStats.turns) || 0) : turnCount;
    const pbWords = isMock
      ? Number((report.partBStats && report.partBStats.wordCount) || 0)
      : (isPartB ? wordCount : 0);
    const bulletsCovered = Number((report.metrics && report.metrics.bulletsCovered) || (report.partAStats && report.partAStats.bulletsCovered) || coveredCount || 0);
    const bulletsTotal = Number((report.metrics && report.metrics.bulletsTotal) || (report.partAStats && report.partAStats.bulletsTotal) || (paper && paper.partABullets && paper.partABullets.length) || 4);
    const realPeerHits = (joined.match(/\b(bosco|chloe|jason|building on|agree with|disagree with|fair point|good point|what do you think|how about|echo|your view|your take)\b/gi) || []).length;
    const links = wordCount === 0 ? 0 : Math.max(realPeerHits, Number((report.metrics && report.metrics.peerInteractions) || (report.partAStats && report.partAStats.peerLinks) || peerInteractions || 0));
    const durationSec = Number(report.durationSec || (report.partBStats && report.partBStats.durationSec) || 0);

    const ac = autoTags && autoTags.audioSummary;
    const acDur = ac ? Number(ac.durationSec || 0) : 0;
    const acPauses = ac ? Number(ac.pauseCount || 0) : 0;
    const wpm = ac ? Number(ac.wpm || 0) : 0;

    const matchedVocab = extractMatchedHighlights(low);
    const grammarErrors = detectGrammarIssuesWithSnippets(joined);
    const matchedMarkers = Array.from(new Set(
      (low.match(/\b(however|although|though|moreover|besides|therefore|thus|firstly|secondly|for example|for instance|such as|on the other hand|in conclusion|all in all|personally|in my view|because|since|while|granted|building on|not only|rather than|instead of|ultimately|overall)\b/g) || [])
    ));
    const connectorHits = matchedMarkers.length;
    const peerNames = ['Bosco', 'Chloe', 'Jason'].filter(n => new RegExp(`\\b${n}\\b`, 'i').test(joined));
    const hasEcho = /\b(building on|i agree|agree with|disagree with|fair point|good point|echo|like (?:bosco|chloe|jason)|as (?:bosco|chloe|jason))\b/i.test(joined);
    const hasInvite = /\b(what do you think|how about|what is your (?:view|take|opinion)|do you agree|do you think|your view|your take|haven'?t heard)\b/i.test(joined) || (peerNames.length > 0 && /\?/.test(joined));
    const hasStance = /\b(believe|think|prefer|view|agree|disagree|depends|certainly|absolutely|personally|practical|better|essential|should|must|if i were|while|in my opinion)\b/i.test(joined);
    const hasReason = /\b(because|since|as a result|therefore|thus|so that|helps?|allows?|prevents?|leads? to|due to)\b/i.test(low);
    const hasExampleCue = /\b(for example|for instance|such as|like|school|campus|club|class|weekend|hong kong|homework|exam|teacher|parent|locker|timetable)\b/i.test(low);
    const hasContrastCue = /\b(however|although|though|granted|admittedly|while|whereas|nonetheless|nevertheless|on the other hand|despite|rather than|instead of|but)\b/i.test(low);
    const hasClosingCue = /\b(all in all|ultimately|therefore|in short|in conclusion|overall|to sum up|in the long run)\b/i.test(low);

    // 复杂句型实测统计
    const usedPatterns = [];
    if (/\b(although|even though|whereas|despite|granted that|while\s+[a-z]+\s+[a-z]+|nonetheless|nevertheless)\b/i.test(joined)) usedPatterns.push('让步/对比从句');
    if (/\b(students|teenagers|people|friends|schools|policies|habits|activities|rules|teachers|parents|those)\s+(who|which|that)\s+[a-z]+/i.test(joined)) usedPatterns.push('定语从句');
    if (/\bnot only\b[^.!?]{2,60}\bbut\b/i.test(joined)) usedPatterns.push('not only... but also 结构');
    if (/(?:^|[.!?]\s+|,\s+)(taking|using|having|joining|setting|banning|locking|building|adopting|balancing|participating|requiring|guiding)\s+[a-z]+/i.test(joined)) usedPatterns.push('动名词作主语');
    if (/\b(rather than|instead of)\b/i.test(joined)) usedPatterns.push('rather than / instead of 对比结构');

    // 紧扣当前考卷核心词命中
    const stopTopic = new Set(['about', 'should', 'would', 'could', 'think', 'agree', 'disagree', 'students', 'school', 'schools', 'people', 'young', 'hong', 'kong', 'more', 'most', 'your', 'with', 'that', 'this', 'from', 'they', 'their', 'what', 'why', 'how', 'when', 'which', 'pros', 'cons', 'whether', 'other', 'else', 'anything', 'important']);
    const refText = [
      paper && paper.titleEn,
      paper && paper.stimulusTitle,
      paper && paper.stimulusBody,
      ...((paper && paper.partABullets) || []),
      question && question.en,
      report && report.questionEn
    ].filter(Boolean).join(' ').toLowerCase();
    const refTerms = Array.from(new Set((refText.match(/[a-z]{4,}/g) || []).filter(w => !stopTopic.has(w))));
    const stemSet = new Set(words.map(w => w.replace(/(s|es|ed|ing)$/, '')));
    const matchedTopicTerms = refTerms.filter(t => low.includes(t) || stemSet.has(t.replace(/(s|es|ed|ing)$/, ''))).slice(0, 5);
    const topicColloc = (paper && paper.prepGuide && Array.isArray(paper.prepGuide.collocations) && paper.prepGuide.collocations[0])
      ? String(paper.prepGuide.collocations[0]).split('(')[0].trim()
      : '';
    const sampleQuote = cleanUtts.slice().sort((a, b) => b.length - a.length)[0] || '';
    const shortQuote = sampleQuote ? `${sampleQuote.slice(0, 72)}${sampleQuote.length > 72 ? '…' : ''}` : '';

    const profile = resolveReportTargetProfile(report);
    const tierRangeLabel = profile.tierRangeLabel || 'Band 2–3';
    const nextBandTag = formatUpgradeTierTag(profile.primaryBand);

    const buildFactualCoaching = (key, score) => {
      const sc = Math.max(0, Math.min(7, Math.round(Number(score) || 0)));
      const tone = (sc <= 2 || noSpeech) ? 'warn' : 'ok';

      if (key === 'pronunciation') {
        if (noSpeech || sc === 0) {
          return {
            insightTone: 'warn',
            highlights: [
              '本场未采集到有效英文口语输出（0 词），无法评定发音清晰度、连读与语流表现。',
              acDur > 0 ? `虽记录到 ${acDur} 秒录音时长，但未识别出可理解的英文句段。` : '建议开麦后至少清晰说出 2–3 句完整英文，再进入语流与停顿评测。'
            ],
            advices: [
              `先用下方「慢速精听」跟读 1–2 句 ${tierRangeLabel} 入门示范，熟悉基本重读与停顿节奏。`,
              '开口时按「主语谓语 | 原因/举例」分成 2 个短意群，确保音量清晰、首句不断气。'
            ]
          };
        }
        const obs = [
          acDur > 0
            ? `实测有效英文 ${wordCount} 词（共 ${sentences.length || 1} 句、均句约 ${avgWordsPerSent} 词），录音 ${acDur} 秒${wpm ? `、语速约 ${wpm} 词/分` : ''}，检出 ${acPauses} 处句中停顿。`
            : `实录有效英文 ${wordCount} 词（共 ${sentences.length || 1} 句、均句约 ${avgWordsPerSent} 词）；未附加实时音频波形，本项按文本语流连贯度与句段完整度客观评核。`,
          (fillersFound.length || stutterMatch)
            ? `实录中检测到流畅度干扰：${fillersFound.length ? `口头犹豫词「${fillersFound.slice(0, 3).join(' / ')}」${fillersFound.length} 次` : ''}${fillersFound.length && stutterMatch ? '，且' : ''}${stutterMatch ? `词语重复「${stutterMatch[0]}」` : ''}。`
            : (wordCount < 28
              ? `总产出仅 ${wordCount} 词、偏简短零碎，尚未展示持续多句英文的稳定语流与自然语调变化。`
              : `实录未检出 “um / uh” 口头犹豫词或明显词语重复，${avgWordsPerSent >= 11 ? '能够连续组织较长完整句段' : '句长偏短，长复合句连贯度尚待检验'}。`)
        ];
        const adv = [];
        if (fillersFound.length || stutterMatch) {
          adv.push('开口前先在心里定好第一句主谓骨架，用短暂 0.3s 静音停顿替代 “um / uh” 与重复词。');
        }
        if (acPauses >= 2) {
          adv.push(`录音检出 ${acPauses} 处句中停顿：练习在连词（because / however）前按「|」自然换气，避免在主谓中间卡断。`);
        }
        if (wordCount < 45) {
          adv.push(`下场将单轮或单次输出拉足至 ${isPartB ? '50–80' : '每轮 25–40'} 词，以完整句群展现稳定语流，冲击 ${nextBandTag}。`);
        } else {
          adv.push(`对着下方「${tierRangeLabel} 升档示范」做慢速精听与跟读，重点拉开实词重读与虚词（the / to / of）弱读反差。`);
        }
        adv.push('陈述结论句尾自然降调 ↘ 落稳，向同伴发问时句尾自然上扬 ↗ 或轻落，避免整句平调朗读。');
        return { insightTone: tone, highlights: obs, advices: adv.slice(0, 3) };
      }

      if (key === 'communication') {
        if (noSpeech || sc === 0) {
          return {
            insightTone: 'warn',
            highlights: [
              isPartB
                ? '面对考官 Part B 提问未检测到有效英文作答（0 词），未展现开场立论与控时策略。'
                : `Part A 个人发言 0 轮、呼应队友 0 次，未参与小组互动交流。`
            ],
            advices: isPartB
              ? [
                  '听到考官提问后 5 秒内先用 “Personally, I think… because…” 直接表态破冰，消除 0 词空白。',
                  `先跟读下方 ${tierRangeLabel} 破题与收尾示范句，建立 30–50 秒基本作答节奏。`
                ]
              : [
                  '开局第一步先用 1 句简单英语顺势接话（“I agree with Bosco’s idea because…”），把个人轮次稳在 2 轮以上。',
                  '发言末尾顺手点名询问队友（“Jason, what do you think?”）即可立即激活互动策略分。'
                ]
          };
        }
        if (isPartB) {
          const obs = [
            `实际用时 ${durationSec || '未记录'} 秒、输出 ${wordCount} 词：${hasStance ? '首段已给出立场表态' : '开篇缺少清晰立场态度词'}，${hasClosingCue ? '末段含总结收束信号词' : '末段缺少 “All in all / Overall” 等明确收尾信号'}。`,
            durationSec > 0 && durationSec < 28
              ? `用时 ${durationSec} 秒明显短于 40–55 秒理想控时窗，尚未充分展开即提前结束。`
              : (durationSec >= 59
                ? `用时 ${durationSec} 秒贴近 60 秒上限，末句节奏偏紧。`
                : `整体作答节奏${durationSec >= 38 && durationSec <= 58 ? '落在 40–55 秒合理控时区间' : '尚有进一步拉长与充实空间'}${matchedMarkers.length ? `，实际使用了 ${matchedMarkers.slice(0, 3).join(' / ')} 串联语篇` : '，但缺少显性过渡信号词'}。`)
          ];
          const adv = [
            !hasStance
              ? '前 8 秒直接亮明核心立场（如 “Personally, I believe…”），切忌含糊绕弯。'
              : `按「0–10s 亮明立场 → 10–45s 原因与例证 → 45–55s 明确收束」三段控时，向 ${nextBandTag} 进阶。`,
            !hasClosingCue
              ? '最后 8 秒务必补一句 “All in all / Overall, …” 回扣原题立场，避免突然停麦。'
              : '保持自然过渡衔接，遇到卡壳可用 “What I mean is…” 顺滑重述而不冷场。'
          ];
          return { insightTone: tone, highlights: obs, advices: adv.slice(0, 3) };
        }
        // Part A / Full Mock
        const obs = [
          isMock
            ? `Part A 个人实际发言 ${paTurns} 轮、主动呼应/点名队友 ${links} 次${peerNames.length ? `（提及 ${peerNames.join('、')}）` : '（未提及队友姓名）'}；Part B 输出 ${pbWords} 词（耗时 ${durationSec || 0} 秒）。`
            : `个人实际发言 ${turnCount} 轮、实录检出 ${links} 次承接/互动信号${peerNames.length ? `（提及队友 ${peerNames.join('、')}）` : '（未提及队友姓名）'}。`,
          `${hasEcho ? '实录显示有承接上一位同学观点的表达' : '实录缺少显性承接队友观点的起手句（如 Building on / I agree with）'}；${hasInvite ? '已尝试主动抛球询问队友看法' : '尚未主动向队友提问抛球，互动策略维度单一'}。`
        ];
        const adv = [];
        if (paTurns < 2) {
          adv.push('Part A 至少主动发言 2–3 轮（每轮 25–45 词），避免仅 0–1 轮触发产出与互动低分上限。');
        }
        if (!hasEcho) {
          adv.push('每轮开口第 1 句先复述/承接前一位同学的关键词（“Building on Chloe’s point about…”），切忌自说自话。');
        }
        if (!hasInvite) {
          adv.push(`每场至少主动点名邀请 1 次队友（如 “Jason, what is your view on this?”），这是冲刺 ${nextBandTag} 最直接的加分动作。`);
        } else {
          adv.push(`保持点名邀人习惯，在讨论后半段尝试用 “Shall we agree on…” 推动全组归纳共识，冲击 ${nextBandTag}。`);
        }
        return { insightTone: tone, highlights: obs, advices: adv.slice(0, 3) };
      }

      if (key === 'vocabulary') {
        if (noSpeech || sc === 0) {
          return {
            insightTone: 'warn',
            highlights: [
              '本场未采集到有效英文词汇与句式（0 词），无法评定词汇广度与语法准确度。'
            ],
            advices: [
              topicColloc
                ? `先记住本卷 1–2 个高频核心搭配（如 “${topicColloc}”），结合简单主谓宾开口造句。`
                : '先用准确的基础主谓宾 + because 句型清晰表态，再逐步替换高级词汇。',
              `先对照下方 ${tierRangeLabel} 示范句积累可直接套用的开头与连接表达。`
            ]
          };
        }
        const obs = [
          `实录共输出 ${wordCount} 个有效英文词（涵盖 ${uniqueWords} 个不同词）${matchedVocab.length ? `，实际运用了“${matchedVocab.slice(0, 4).join('、')}”等切题词块` : '，以基础日常词汇为主，未命中高阶学术搭配'}。`,
          usedPatterns.length
            ? `句式层面实际检测到「${usedPatterns.slice(0, 3).join('、')}」；${grammarErrors.length ? `但同时检出 ${grammarErrors.length} 处语法问题（${grammarErrors.slice(0, 2).map(e => e.text).join('；')}）` : '在当前实录中未检出明显基础语法错误'}。`
            : `句式以简单句为主，尚未体现从句/让步等复合结构；${grammarErrors.length ? `且检出 ${grammarErrors.length} 处语法问题（${grammarErrors.slice(0, 2).map(e => e.text).join('；')}）` : (wordCount < 18 ? '因样本过短暂无法判定语法稳定性' : '基础主谓框架尚稳')}。`
        ];
        const adv = [];
        if (grammarErrors.length) {
          adv.push(`优先修正本场实录检出的语法失误：${grammarErrors.slice(0, 2).map(e => e.text).join('；')}。`);
        }
        if (!usedPatterns.length || sc <= 4) {
          adv.push(`冲刺 ${nextBandTag} 需增加句式变化：每轮尝试补入 1 句让步或定语从句（Although… / students who…），替代连续简单句。`);
        } else {
          adv.push(`冲刺 ${tierRangeLabel} 可强化即兴重述（“What I mean is…”）与精准动宾搭配，减少同一基础词反复出现。`);
        }
        if (topicColloc) {
          adv.push(`围绕本卷议题可主动融入搭配 “${topicColloc}” 等贴合语境的精准表达。`);
        } else {
          adv.push(`结合下方真实原句 ${tierRangeLabel} 改写对照，把泛用词（good / bad / very）替换为更贴题的精准词汇。`);
        }
        return { insightTone: tone, highlights: obs, advices: adv.slice(0, 3) };
      }

      // ideas
      if (noSpeech || sc === 0) {
        return {
          insightTone: 'warn',
          highlights: [
            isPartB
              ? '本场未输出任何与考官提问相关的英文观点（0 词）。'
              : `个人未发表讨论观点（0 轮 / 0 词）；左侧阅读材料与 ${bulletsTotal} 项议纲均未由你本人切入。`
          ],
          advices: [
            '采用「核心观点 + 原因（because）+ 香港校园/生活例子（for example）」三步骨架，先确保说清 1 个完整理由。',
            isPartB ? '不要追求一次讲完所有角度，先就考官问题直接给出 1 个鲜明立场与 1 个日常例证。' : '从阅读材料中挑选 1 个具体痛点转化为自己的第一句观点。'
          ]
        };
      }
      const presentDims = [
        hasReason ? '原因阐述' : null,
        hasExampleCue ? '校园/生活例证' : null,
        hasContrastCue ? '正反让步/对比' : null,
        hasClosingCue ? '总结收束' : null
      ].filter(Boolean);
      const missingDims = [
        !hasReason ? '因果剖析' : null,
        !hasExampleCue ? '具体校园/生活实例' : null,
        !hasContrastCue ? '反面权衡/让步' : null
      ].filter(Boolean);
      const obs = [
        `个人实录命中题干/语料核心词 ${matchedTopicTerms.length} 处${matchedTopicTerms.length ? `（${matchedTopicTerms.join('、')}）` : '（切题词重合偏弱）'}${!isPartB ? `；议纲推进记录 ${bulletsCovered}/${bulletsTotal} 项` : ''}。`,
        `内容结构实测：${presentDims.length ? `已体现「${presentDims.join(' + ')}」` : '仅停留在表层表态，缺少展开支撑'}${missingDims.length ? `，缺少「${missingDims.join('、')}」` : '，论证层次较完整'}${shortQuote ? `（实录片段：“${shortQuote}”）` : ''}。`
      ];
      const adv = [];
      if (matchedTopicTerms.length < 2) {
        adv.push('多直接借用题干与阅读材料中的核心概念词展开论述，避免只说放之四海而皆准的空泛套话。');
      }
      if (!hasExampleCue) {
        adv.push(`补入 1 个贴近香港中学或日常生活的具体例子（For example, …），这是从当前档位升至 ${nextBandTag} 的关键。`);
      }
      if (!hasContrastCue) {
        adv.push(`加入 1 句反面顾虑与折中权衡（Although / However…），避免单边论述显得思路单一。`);
      }
      if (adv.length < 2) {
        adv.push(`冲刺 ${tierRangeLabel} 可进一步交代方案的可行性、实施细节或长远影响（如试行周期与效果评估）。`);
      }
      return { insightTone: tone, highlights: obs, advices: adv.slice(0, 3) };
    };

    const outDomains = {};
    ['pronunciation', 'communication', 'vocabulary', 'ideas'].forEach(k => {
      const cur = (report.domains && report.domains[k]) || { score: 0, comment: '' };
      const fb = buildFactualCoaching(k, cur.score);
      // 若为联机 AI 且真实有发言，优先保留 AI 返回的针对性评语，仅用实证观测补足，不再塞入虚夸模板；离线或无发言时一律使用严格实证分析
      const keepAiHighlights = Boolean(report.aiLive && !noSpeech && Number(cur.score || 0) > 0);
      const baseHighlights = keepAiHighlights && cur.highlight
        ? [cur.highlight, ...fb.highlights.filter(x => x !== cur.highlight)].slice(0, 3)
        : fb.highlights;
      const baseAdvices = keepAiHighlights && cur.advice
        ? [cur.advice, ...fb.advices.filter(x => x !== cur.advice)].slice(0, 3)
        : fb.advices;

      outDomains[k] = {
        ...cur,
        bandTag: bandTierLabel(cur.score),
        insightTone: fb.insightTone,
        highlight: baseHighlights[0] || '',
        highlights: baseHighlights,
        advice: baseAdvices[0] || '',
        advices: baseAdvices
      };
    });
    return outDomains;
  }

  function buildCalibratedPartBScript(rep, paper, question) {
    const profile = resolveReportTargetProfile(rep);
    const refRep = {
      ...rep,
      mode: 'Part B',
      questionEn: (question && question.en) || (rep && rep.questionEn) || ''
    };
    return buildCalibratedSampleSentences(refRep, paper, profile).map(x => x.text).join(' ');
  }

  function detectOriginalSentenceFlawHint(orig) {
    const txt = String(orig || '').trim();
    if (!txt) return '';
    if (/\bvery\s+(like|love|enjoy|want|hope)\b/i.test(txt)) return '修正 “very + 动词” 中式表达，并';
    if (/\bthere\s+(have|has)\b/i.test(txt)) return '修正 “there have/has” 为地道句型，并';
    if (/\b(although|though)\b[^.!?]{1,60}\bbut\b/i.test(txt)) return '去掉 “although... but” 连词冗余，并';
    if (/\bbecause\b[^.!?]{1,60}\bso\b/i.test(txt)) return '去掉 “because... so” 因果连词重复，并';
    const wc = (txt.match(/[a-zA-Z'-]+/g) || []).length;
    if (wc > 0 && wc < 9) return '扩展单薄短句为完整主从意群，并';
    return '';
  }

  function isAuthenticOriginalInUtterances(orig, realUtts) {
    const cleanOrig = String(orig || '').trim();
    if (!cleanOrig || PLACEHOLDER_UTT_RE.test(cleanOrig) || FABRICATED_LEGACY_ORIG_RE.test(cleanOrig)) return false;
    if (!realUtts.length) return false;
    const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    const normFull = norm(realUtts.join(' '));
    const normOrig = norm(cleanOrig);
    if (!normOrig) return false;
    if (normFull.includes(normOrig)) return true;
    const origWords = normOrig.split(' ').filter(w => w.length >= 2);
    if (!origWords.length) return false;
    const fullSet = new Set(normFull.split(' ').filter(w => w.length >= 2));
    const overlap = origWords.filter(w => fullSet.has(w)).length / origWords.length;
    return overlap >= 0.65;
  }

  function enrichUpgradesList(report, { utterances = [], paper = null, autoTags = null } = {}) {
    const realUtts = cleanRealUtterances(utterances);
    if ((autoTags && autoTags.noSpeech) || !realUtts.length) return [];
    const profile = resolveReportTargetProfile(report);
    const isPartB = /part\s*b/i.test(String((report && report.mode) || ''));
    const topicRef = extractSafeTopicRef(paper, report && (report.questionEn ? { en: report.questionEn } : null));
    const existing = Array.isArray(report && report.upgrades)
      ? report.upgrades.filter(u => u && u.original && u.upgraded && isAuthenticOriginalInUtterances(u.original, realUtts))
      : [];

    const hasLegacyMismatch = !(report && report.aiLive) && profile.currentBand <= 4 && existing.some(u =>
      u && OLD_HARDCODED_UPGRADE_RE.test(String(u.upgraded || '').trim())
    );
    const keptExisting = hasLegacyMismatch ? [] : existing;
    const out = keptExisting.slice(0, 3).map((u, idx) => {
      const tb = (Number(u.targetBand) >= 2 && Number(u.targetBand) <= 7)
        ? Math.round(Number(u.targetBand))
        : (profile.upgradeTargets[idx] || profile.primaryBand);
      return {
        ...u,
        targetBand: tb,
        targetLabel: u.targetLabel || `${formatUpgradeTierTag(tb)} 升级`
      };
    });

    const usedOrig = new Set(out.map(u => String(u.original || '').toLowerCase().replace(/[^a-z0-9]/g, '')));
    const usedUp = new Set(out.map(u => String(u.upgraded || '').toLowerCase().replace(/[^a-z0-9]/g, '')));

    const candSents = [];
    const candSeen = new Set();
    const pushCand = (raw) => {
      const parts = splitProsodySentences(raw);
      const list = parts.length ? parts : [String(raw || '').trim()];
      list.forEach(s => {
        const wc = (s.match(/[a-zA-Z'-]+/g) || []).length;
        const key = s.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (wc >= 4 && key && !candSeen.has(key) && !PLACEHOLDER_UTT_RE.test(s) && !FABRICATED_LEGACY_ORIG_RE.test(s)) {
          candSeen.add(key);
          candSents.push(s);
        }
      });
    };
    realUtts.forEach(pushCand);
    if (!candSents.length && realUtts.length) {
      candSents.push(realUtts[0]);
    }

    const maxSlots = Math.min(3, Math.max(out.length, candSents.length));
    if (out.length >= maxSlots) return out.slice(0, 3);

    const pickUnusedRealOrig = () => {
      const match = candSents.find(s => !usedOrig.has(s.toLowerCase().replace(/[^a-z0-9]/g, '')));
      if (!match) return '';
      usedOrig.add(match.toLowerCase().replace(/[^a-z0-9]/g, ''));
      return match;
    };

    const skills = profile.skillPriority && profile.skillPriority.length
      ? profile.skillPriority
      : ['vocab', 'ideas', isPartB ? 'closing' : 'interaction'];

    for (let slot = out.length; slot < maxSlots; slot++) {
      const orig = pickUnusedRealOrig();
      if (!orig) break;
      const targetBand = profile.upgradeTargets[slot] || profile.primaryBand;
      const skill = skills[slot % skills.length] || 'vocab';
      const built = buildCalibratedSentenceForBand(targetBand, skill, { topicRef, isPartB });
      const upKey = built.text.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (usedUp.has(upKey)) continue;
      usedUp.add(upKey);
      const flawHint = detectOriginalSentenceFlawHint(orig);
      const tierTag = formatUpgradeTierTag(targetBand);
      const levelDesc = profile.currentBand > 0 ? `当前 ${profile.levelStr}` : '基础起步';
      out.push({
        original: orig,
        upgraded: built.text,
        targetBand,
        targetLabel: `${tierTag} 升级`,
        note: `针对你的实际原句（${levelDesc}）匹配 ${tierTag} 升档参考：${flawHint}${built.note}`
      });
    }

    return out;
  }

  function buildReportSamples(report, { mode = 'Part A', paper = null } = {}) {
    if (report && report.prosodyVersion === 5 && Array.isArray(report.modelSamples) && report.modelSamples.length >= 3) {
      return report.modelSamples;
    }
    const isPartB = /part\s*b/i.test(String(mode || (report && report.mode) || ''));
    const profile = resolveReportTargetProfile({ ...report, mode: isPartB ? 'Part B' : (report && report.mode) || mode });
    const topicRef = extractSafeTopicRef(paper, report && (report.questionEn ? { en: report.questionEn } : null));
    const samples = [];
    const seen = new Set();

    const addSample = (tag, persona, text) => {
      const clean = String(text || '').replace(/\s+/g, ' ').trim();
      if (!clean) return;
      const key = clean.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!key || seen.has(key)) return;
      seen.add(key);
      samples.push({ tag, persona, text: clean });
    };

    if (isPartB) {
      const canUseMainScript = Boolean(
        report
        && (report.sampleScript || report.partBSampleScript)
        && (profile.currentBand >= 5 || (report.aiLive && report.targetCalibrated))
      );
      const mainScript = canUseMainScript
        ? (report.sampleScript || report.partBSampleScript)
        : buildCalibratedPartBScript(report, paper, report && report.questionEn ? { en: report.questionEn } : null);
      const mainTag = `${formatSampleTierTag(profile.stretchBand)} (${formatUpgradeTierTag(profile.stretchBand)}) 考官示范短讲`;
      if (mainScript) addSample(mainTag, 'examiner', mainScript);

      const staged = buildCalibratedSampleSentences({ ...report, mode: 'Part B' }, paper, profile);
      const stageLabels = ['0–10s 破题定调', '10–45s 论证展开', '45–60s 收束升华'];
      staged.forEach((item, i) => {
        addSample(`${formatSampleTierTag(item.targetBand)} · ${stageLabels[i] || item.roleLabel}`, 'examiner', item.text);
      });
      return samples;
    }

    // Part A / Full Mock
    const rawPrimaryTurn = (report && report.modelTurn && (profile.currentBand >= 5 && !OLD_HARDCODED_MODEL_TURN_RE.test(report.modelTurn) || (report.aiLive && report.targetCalibrated)))
      ? report.modelTurn
      : buildCalibratedPartAModelTurn(report, paper);
    addSample(`① ${formatSampleTierTag(profile.commBase)} 顺势承接与拓展`, 'chloe', rawPrimaryTurn);
    addSample(
      `② ${formatSampleTierTag(profile.primaryBand)} 礼貌平衡与方案`,
      'bosco',
      buildCalibratedSentenceForBand(profile.primaryBand, 'ideas', { topicRef, isPartB: false }).text
    );
    addSample(
      `③ ${formatSampleTierTag(profile.commStretch)} 点名联动队友`,
      'chloe',
      buildCalibratedSentenceForBand(profile.commStretch, 'interaction', { topicRef, isPartB: false }).text
    );
    addSample(
      `④ ${formatSampleTierTag(profile.stretchBand)} 归纳达成共识`,
      'jason',
      buildCalibratedSentenceForBand(profile.stretchBand, 'closing', { topicRef, isPartB: false }).text
    );
    return samples;
  }


  Object.assign(_NS, { enrichDomainsCoaching, buildCalibratedPartBScript, detectOriginalSentenceFlawHint, isAuthenticOriginalInUtterances, enrichUpgradesList, buildReportSamples });
})(window);
