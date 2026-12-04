/**
 * DSE 口语表现自动诊断与阶梯范句生成器 (前端/AI老师/口语/脚本/DSE/韵律/诊断标签与阶梯范句.js)
 */
(function (global) {
  'use strict';
  const D = global.DseEngine;
  const getPaperById = (...a) => D.getPaperById(...a);
  const _NS = (D._prosody = D._prosody || {});

  const PLACEHOLDER_UTT_RE = /^\((?:Candidate|无|No\b|Silent)[^)]*\)\.?$/i;
  const FABRICATED_LEGACY_ORIG_RE = /^(?:I think this idea is good for students(?:\s+in school)?\.?|It is convenient but sometimes students are busy\.?|We should ask classmates for feedback before deciding\.?|Students are busy with homework, so it is hard to change\.?|I agree with you, and we should try a small plan first\.?|In short, schools and students should work together on this\.?)$/i;

  function cleanRealUtterances(list) {
    return (Array.isArray(list) ? list : [])
      .map(u => String(u || '').trim())
      .filter(u => {
        if (!u || PLACEHOLDER_UTT_RE.test(u) || FABRICATED_LEGACY_ORIG_RE.test(u)) return false;
        return /[A-Za-z]/.test(u);
      });
  }

  function detectGrammarIssuesWithSnippets(joined) {
    const txt = String(joined || '').trim();
    if (!txt) return [];
    const rules = [
      { re: /\b(although|though|even though)\b[^.!?]{2,80}\bbut\b/i, label: '「although / though ... but」连词冗余' },
      { re: /\bbecause\b[^.!?]{2,80}\bso\b/i, label: '「because ... so」因果连词重复' },
      { re: /\bthere\s+(have|has)\b/i, label: '误用「there have/has」（应改为 there is/are）' },
      { re: /\b(students|teenagers|people|parents|teachers|friends|children|phones|rules|schools|apps|they|we)\s+(is|was|has|does|makes|helps|brings|gives)\b|\b(everyone|everybody|nobody|someone|he|she|it|this|that)\s+(are|were|have|do)\b|\bI\s+(is|are|has|does)\b/i, label: '主谓单复数不一致' },
      { re: /\b(more|most)\s+(better|worse|easier|harder|bigger|cheaper|faster|more|best|worst)\b/i, label: '比较级/最高级重复修饰' },
      { re: /\bvery\s+(like|love|agree|hope|enjoy|want|need|support|welcome|can)\b/i, label: '误用「very + 实义动词/情态动词」（宜用 really / strongly）' },
      { re: /\b(can|could|should|must|will|would|may|might)\s+to\s+[a-z]+\b/i, label: '情态动词后误加「to」' },
      { re: /\b(i|they|we|students|teenagers|people|it|this|that)\s+very\s+(happy|tired|busy|stressed|important|good|bad|hard|easy|difficult|helpful|useful|nervous|relaxed)\b/i, label: '形容词前遗漏系动词 be' },
      { re: /\b(discuss about|despite of|depend with|suggest\s+(?:him|her|them|us|me|students)\s+to|(?:make|let)\s+(?:him|her|them|us|me|students)\s+to\s+[a-z]+|play\s+the\s+(?:basketball|football|badminton|tennis|volleyball)|go\s+to\s+home|in\s+weekend|at\s+morning)\b/i, label: '动词/介词固定搭配错误' },
      { re: /\b(?:good\s+for|important\s+for|without|by)\s+(learn|relax|study|help|solve|save|make|improve|use)\b/i, label: '介词后误用动词原形（应使用 V-ing）' },
      { re: /\bmany\s+(homework|stress|pressure|advice|information|money|news|music|equipment|feedback)\b/i, label: '不可数名词前误用「many」（宜用 much / a lot of）' }
    ];
    const errors = [];
    rules.forEach(r => {
      const m = txt.match(r.re);
      if (m) {
        const snippet = String(m[0] || '').trim().slice(0, 56);
        errors.push({ label: r.label, snippet, text: `${r.label}（“${snippet}”）` });
      }
    });
    const words = txt.toLowerCase().match(/[a-z'-]+/g) || [];
    if (words.length > 0 && words.length <= 6 && !/\b(is|are|am|was|were|have|has|had|do|does|did|can|could|will|would|should|think|agree|believe|feel|like|need|want|help|bring|make|support|improve|prefer|relax|study)\b/i.test(txt)) {
      errors.push({ label: '缺少谓语动词的零碎短语', snippet: txt.slice(0, 56), text: `缺少谓语动词的零碎短语（“${txt.slice(0, 56)}”）` });
    }
    return errors;
  }

  function detectHomeworkAutoTags({ mode = 'Part A', paper = null, question = null, utterances = [], coveredCount = 0, peerInteractions = 0, followUpAsked = false, followUpExpanded = false, audioStats = null }) {
    const cleanUtts = cleanRealUtterances(utterances);
    const joined = cleanUtts.join(' ');
    const low = joined.toLowerCase();
    const rawWords = low.match(/[a-z]+(?:['’-][a-z]+)*/g) || [];
    const fillerRe = /^(um+|uh+|er+|erm+|ah+|hmm+)$/i;
    const words = rawWords.filter(w => !fillerRe.test(w));
    const wordCount = words.length;
    if (wordCount === 0) {
      const noSpeechDetail = '本次未检测到有效英文发言，暂未触发该项诊断';
      return {
        noSpeech: true,
        flaggedTags: [],
        checks: [
          { key: 'hesitation', label: '卡顿', applicable: false, flagged: false, detail: noSpeechDetail },
          { key: 'grammar', label: '语法错', applicable: false, flagged: false, detail: noSpeechDetail },
          { key: 'relevance', label: '扣题弱', applicable: false, flagged: false, detail: noSpeechDetail },
          { key: 'elaboration', label: '缺少拓展', applicable: false, flagged: false, detail: noSpeechDetail },
          { key: 'interaction', label: '不会互动', applicable: false, flagged: false, detail: noSpeechDetail }
        ],
        summaryText: '本次未检测到有效英文发言，暂未生成口语诊断问题项；可先参考下方入门示范句进行跟读练习。',
        audioSummary: null
      };
    }
    const sentences = joined.split(/[.!?]+/).map(s => s.trim()).filter(Boolean);
    const avgWordsPerSent = sentences.length ? (wordCount / sentences.length) : wordCount;

    // 1. 卡顿（犹豫词、重复、片段过碎、真实录音静音停顿过长）
    const fillerMatches = rawWords.filter(w => fillerRe.test(w));
    const stutterMatch = low.match(/\b([a-z]{1,12})\s+\1\b/);
    const ellipsisPause = /\.{3}|--/.test(joined);
    const acPauses = Number((audioStats && audioStats.pauseCount) || 0);
    const acDurationMs = Number((audioStats && audioStats.durationMs) || 0);
    const wpm = acDurationMs >= 8000 ? Math.round((wordCount / (acDurationMs / 60000))) : 0;
    const slowSpeech = wpm > 0 && wpm < 70;
    const choppyText = wordCount < 20 || (sentences.length >= 2 && avgWordsPerSent < 6.8);
    const hesitationFlagged = Boolean(fillerMatches.length || stutterMatch || ellipsisPause || acPauses >= 2 || slowSpeech || choppyText);
    const hesitationReasons = [];
    if (fillerMatches.length) hesitationReasons.push(`出现口语犹豫词「${fillerMatches.slice(0, 3).join(' / ')}」共 ${fillerMatches.length} 次`);
    if (stutterMatch) hesitationReasons.push(`出现词语重复「${stutterMatch[0]}」`);
    if (ellipsisPause) hesitationReasons.push('作答句段含明显省略停顿，连贯表达偏中断');
    if (acPauses >= 2) hesitationReasons.push(`录音实测 ${acPauses} 处句中明显停顿`);
    if (slowSpeech) hesitationReasons.push(`实测语速偏缓（约 ${wpm} 词/分）`);
    if (choppyText) hesitationReasons.push(wordCount < 20 ? `有效英文产出仅 ${wordCount} 词，连续表达不足` : `均句仅约 ${avgWordsPerSent.toFixed(1)} 词，意群偏碎`);

    // 2. 语法错（严格基于实录匹配，样本过短时不虚报“语法稳定”）
    const grammarErrorObjs = detectGrammarIssuesWithSnippets(joined);
    const grammarErrors = grammarErrorObjs.map(e => e.text);
    const grammarFlagged = grammarErrors.length > 0;
    const grammarApplicable = grammarFlagged || wordCount >= 18;

    // 3. 扣题弱（严格检查考生本人实录中的核心关键词命中）
    const stopTopic = new Set(['about', 'should', 'would', 'could', 'think', 'agree', 'disagree', 'students', 'school', 'schools', 'people', 'young', 'hong', 'kong', 'more', 'most', 'your', 'with', 'that', 'this', 'from', 'they', 'their', 'what', 'why', 'how', 'when', 'which', 'pros', 'cons', 'whether', 'other', 'else', 'anything', 'important', 'discuss', 'group', 'points', 'ideas', 'practical', 'suggestions']);
    const refText = [
      paper && paper.titleEn,
      paper && paper.stimulusTitle,
      paper && paper.stimulusBody,
      ...((paper && paper.partABullets) || []),
      question && question.en
    ].filter(Boolean).join(' ').toLowerCase();
    const refTerms = Array.from(new Set((refText.match(/[a-z]{4,}/g) || []).filter(w => !stopTopic.has(w))));
    const wordSet = new Set(words.map(w => w.replace(/(s|es|ed|ing)$/, '')));
    const matchedTerms = [];
    refTerms.forEach(t => {
      const stem = t.replace(/(s|es|ed|ing)$/, '');
      if ((low.includes(t) || wordSet.has(stem)) && !matchedTerms.includes(t)) matchedTerms.push(t);
    });
    const topicHits = matchedTerms.length;
    const isPartB = /part\s*b/i.test(String(mode || ''));
    const relevanceFlagged = (refTerms.length > 0 && topicHits === 0) || (wordCount >= 18 && refTerms.length >= 4 && topicHits < 2);
    const relevanceDetail = relevanceFlagged
      ? `个人发言命中题干/语料核心词不足（仅命中 ${topicHits} 个${matchedTerms.length ? `：${matchedTerms.slice(0, 3).join('、')}` : ''}），易偏离考题重点`
      : `个人发言紧扣议题，命中核心词 ${topicHits} 处（如：${matchedTerms.slice(0, 4).join('、') || '主题相关词'}）`;

    // 4. 缺少拓展（因果解释、实例细节、正反让步）
    const hasReason = /\b(because|since|as a result|therefore|thus|so that|helps?|allows?|prevents?|leads? to|due to)\b/i.test(joined);
    const hasExample = /\b(for example|for instance|such as|like|in my school|hong kong|form \d|peer|campus|club|class|weekend|homework|exam|teacher|parent|locker|timetable)\b/i.test(joined);
    const hasContrast = /\b(however|although|though|granted|admittedly|while|whereas|nonetheless|nevertheless|on the other hand|despite|rather than|instead of|but)\b/i.test(joined);
    const devSignals = (hasReason ? 1 : 0) + (hasExample ? 1 : 0) + (hasContrast ? 1 : 0);
    const elaborationFlagged = wordCount < 38 || devSignals < 2 || (!hasReason && !hasExample);
    const missingParts = [];
    if (!hasReason) missingParts.push('因果剖析');
    if (!hasExample) missingParts.push('具体校情/生活例证');
    if (!hasContrast) missingParts.push('正反让步视角');
    const presentParts = [];
    if (hasReason) presentParts.push('原因说明');
    if (hasExample) presentParts.push('生活/校园例证');
    if (hasContrast) presentParts.push('转折/让步对照');
    const elaborationDetail = elaborationFlagged
      ? (wordCount < 38
        ? `个人有效英文仅 ${wordCount} 词，缺「${missingParts.slice(0, 2).join(' + ') || '细节延展'}」`
        : `个人论证尚偏单薄（已有${presentParts.join('、') || '基础表态'}），缺少「${missingParts.join('、')}」`)
      : `个人作答已具备「${presentParts.join(' + ')}」（共 ${wordCount} 词），展开较完整`;

    // 5. 不会互动（Part A / 全真模考小组互动；Part B 仅在追问未展开时提醒）
    const interactionApplicable = !isPartB || followUpAsked;
    let interactionFlagged = false;
    let interactionDetail = '';
    if (!isPartB) {
      const realPeerHits = (joined.match(/\b(bosco|chloe|jason|building on|agree with|disagree with|fair point|good point|what do you think|how about|echo|your view|your take)\b/gi) || []).length;
      const pi = Math.max(Number(peerInteractions || 0), realPeerHits);
      const namedPeers = ['Bosco', 'Chloe', 'Jason'].filter(n => new RegExp(`\\b${n}\\b`, 'i').test(joined));
      interactionFlagged = pi < 2;
      interactionDetail = interactionFlagged
        ? `实录中主动承接或点名队友仅 ${pi} 次${namedPeers.length ? `（提及 ${namedPeers.join('、')}）` : '（未提及任何队友姓名）'}，建议多用「Building on Bosco/Chloe...」及「Jason, what do you think?」`
        : `实录检测到 ${pi} 次承接/邀人互动${namedPeers.length ? `（提及 ${namedPeers.join('、')}）` : ''}，有效维系小组对话`;
    } else if (followUpAsked) {
      interactionFlagged = !followUpExpanded;
      interactionDetail = interactionFlagged
        ? '考官追问后仍未作具体展开，建议顺接追问补充 2 句实例'
        : '面对考官追问能顺势接话并补充实质例证';
    } else {
      interactionDetail = 'Part B 个人短讲以独立陈述为主（未触发考官追问）';
    }

    const checks = [
      {
        key: 'hesitation',
        label: '卡顿',
        applicable: true,
        flagged: hesitationFlagged,
        detail: hesitationFlagged
          ? hesitationReasons.join('；')
          : `实录共 ${wordCount} 词（均句约 ${avgWordsPerSent.toFixed(1)} 词），未检出犹豫词或词语重复${acDurationMs > 0 ? `，录音含 ${acPauses} 处停顿` : ''}`
      },
      {
        key: 'grammar',
        label: grammarApplicable ? '语法错' : '语法待测',
        applicable: grammarApplicable,
        flagged: grammarFlagged,
        detail: grammarFlagged
          ? `检出 ${grammarErrors.length} 处：${grammarErrors.join('；')}`
          : (grammarApplicable
            ? `在 ${wordCount} 词实录中未检出常见基础语法错误`
            : `有效英文仅 ${wordCount} 词，样本过短暂无法判定语法稳定`)
      },
      {
        key: 'relevance',
        label: '扣题弱',
        applicable: true,
        flagged: relevanceFlagged,
        detail: relevanceDetail
      },
      {
        key: 'elaboration',
        label: '缺少拓展',
        applicable: true,
        flagged: elaborationFlagged,
        detail: elaborationDetail
      },
      {
        key: 'interaction',
        label: '不会互动',
        applicable: interactionApplicable,
        flagged: interactionFlagged,
        detail: interactionDetail
      }
    ];

    const flaggedTags = checks.filter(c => c.flagged).map(c => c.label);
    const summaryText = flaggedTags.length
      ? `基于本场实录自动诊断出 ${flaggedTags.length} 项待改进问题：${flaggedTags.join('、')}`
      : '基于本场实录检查，表达连贯、切题且结构较完整，未检出明显失分项';

    return {
      flaggedTags,
      checks,
      summaryText,
      audioSummary: acDurationMs > 0
        ? { durationSec: Math.max(1, Math.round(acDurationMs / 1000)), pauseCount: acPauses, wpm }
        : null
    };
  }

  function splitProsodySentences(text) {
    return String(text || '')
      .trim()
      .split(/(?<=[.!?])\s+/)
      .map(s => s.trim())
      .filter(Boolean);
  }

  const OLD_HARDCODED_UPGRADE_RE = /^(From a practical campus perspective, adopting a balanced approach|Granted that tight DSE schedules make daily routines demanding|Not only does gathering peer feedback boost student engagement)/;
  const OLD_HARDCODED_MODEL_TURN_RE = /^Taking Bosco’s concern onboard, I still feel a small pilot scheme strikes the smartest balance\./;

  function formatUpgradeTierTag(band) {
    const b = Math.max(2, Math.min(7, Math.round(Number(band) || 2)));
    if (b >= 7) return '5**';
    if (b === 6) return '5*';
    return `Band ${b}`;
  }

  function formatSampleTierTag(band) {
    const b = Math.max(2, Math.min(7, Math.round(Number(band) || 2)));
    return `Band ${b}`;
  }

  function formatTierRangeLabel(primaryBand, stretchBand) {
    const p = Math.max(2, Math.min(7, Math.round(Number(primaryBand) || 2)));
    const s = Math.max(p, Math.min(7, Math.round(Number(stretchBand) || p)));
    if (p === s) return formatUpgradeTierTag(p);
    if (p === 6 && s === 7) return '5*–5**';
    if (p === 5 && s === 6) return 'Band 5–5*';
    return `Band ${p}–${s}`;
  }

  function extractSafeTopicRef(paper, question) {
    const raw = String((paper && paper.titleEn) || (question && question.en) || '').trim();
    const clean = raw.replace(/[?？!！.]+$/g, '').trim();
    const words = clean ? clean.split(/\s+/) : [];
    const looksLikeQuestion = /^(should|do|does|did|is|are|was|were|can|could|will|would|how|why|what|have|has)\b/i.test(clean);
    if (!clean || looksLikeQuestion || words.length > 6) {
      return 'this topic';
    }
    if (/^[A-Z]{2,}/.test(clean) || /^(Edgar|Hong|China|English|STEM|AI)\b/.test(clean)) {
      return clean;
    }
    return clean.charAt(0).toLowerCase() + clean.slice(1);
  }

  /**
   * 依据单份报告的四维得分、总评等级与自动诊断标签，推算匹配的升档阶梯与焦点优先级。
   */
  function resolveReportTargetProfile(rep) {
    const domains = (rep && rep.domains) || {};
    const getSc = k => Math.max(0, Math.min(7, Math.round(Number((domains[k] && domains[k].score) ?? 0))));
    const scores = {
      pronunciation: getSc('pronunciation'),
      communication: getSc('communication'),
      vocabulary: getSc('vocabulary'),
      ideas: getSc('ideas')
    };
    const sumDomains = scores.pronunciation + scores.communication + scores.vocabulary + scores.ideas;
    const total28 = (rep && rep.total28 != null)
      ? Math.max(0, Math.min(28, Number(rep.total28) || 0))
      : sumDomains;
    const levelStr = String((rep && rep.dseLevel) || '').trim();
    const noSpeech = Boolean((rep && rep.autoTags && rep.autoTags.noSpeech) || total28 < 2 || /^unclassified$/i.test(levelStr));

    let currentBand = 0;
    if (!noSpeech) {
      if (/5\*\*/.test(levelStr) || total28 >= 25) currentBand = 7;
      else if (/5\*/.test(levelStr) || total28 >= 22) currentBand = 6;
      else if (/level\s*5/i.test(levelStr) || total28 >= 18) currentBand = 5;
      else if (/level\s*4/i.test(levelStr) || total28 >= 14) currentBand = 4;
      else if (/level\s*3/i.test(levelStr) || total28 >= 10) currentBand = 3;
      else if (/level\s*2/i.test(levelStr) || total28 >= 6) currentBand = 2;
      else currentBand = 1;
    }

    const primaryBand = currentBand <= 1 ? 2 : Math.min(7, currentBand + 1);
    const stretchBand = currentBand <= 1 ? 3 : Math.min(7, currentBand + 2);

    const clampDomTarget = (sc, allowBelowPrimary = false) => {
      if (noSpeech) return 2;
      const next = Math.max(2, Math.min(7, sc + 1));
      const floor = allowBelowPrimary ? Math.max(2, currentBand) : primaryBand;
      return Math.max(floor, Math.min(stretchBand, next));
    };

    const domainTargets = {
      pronunciation: clampDomTarget(scores.pronunciation, true),
      communication: clampDomTarget(scores.communication, true),
      vocabulary: clampDomTarget(scores.vocabulary, true),
      ideas: clampDomTarget(scores.ideas, true)
    };

    const flaggedKeys = new Set(
      ((rep && rep.autoTags && Array.isArray(rep.autoTags.checks)) ? rep.autoTags.checks : [])
        .filter(c => c && c.flagged)
        .map(c => c.key)
    );
    const isPartB = /part\s*b/i.test(String((rep && rep.mode) || ''));
    const skillWeights = [
      {
        skill: 'vocab',
        score: scores.vocabulary - (flaggedKeys.has('grammar') ? 0.8 : 0),
        target: clampDomTarget(scores.vocabulary, false)
      },
      {
        skill: 'ideas',
        score: scores.ideas - ((flaggedKeys.has('elaboration') || flaggedKeys.has('relevance')) ? 0.8 : 0),
        target: clampDomTarget(scores.ideas, false)
      },
      {
        skill: isPartB ? 'closing' : 'interaction',
        score: scores.communication - (flaggedKeys.has('interaction') ? 0.8 : 0),
        target: clampDomTarget(scores.communication, false)
      }
    ].sort((a, b) => a.score - b.score);

    let upgradeTargets;
    if (currentBand >= 6) {
      const hasBand5Sub = currentBand === 6 && (scores.vocabulary <= 5 || scores.ideas <= 5);
      upgradeTargets = hasBand5Sub ? [6, 7, 7] : [7, 7, 7];
    } else {
      const midTarget = (skillWeights[1].score > currentBand && stretchBand > primaryBand)
        ? stretchBand
        : primaryBand;
      upgradeTargets = [primaryBand, midTarget, stretchBand];
    }

    const commBase = noSpeech ? 2 : domainTargets.communication;
    const commStretch = noSpeech
      ? 3
      : Math.min(7, Math.max(commBase + (commBase < stretchBand ? 1 : 0), Math.min(stretchBand, commBase + 1)));
    const ideasTarget = noSpeech ? 2 : domainTargets.ideas;

    return {
      noSpeech,
      currentBand,
      levelStr: levelStr || (currentBand === 0 ? 'Unclassified' : (currentBand === 7 ? 'Level 5**' : (currentBand === 6 ? 'Level 5*' : `Level ${currentBand}`))),
      total28,
      scores,
      primaryBand,
      stretchBand,
      domainTargets,
      commBase,
      commStretch,
      ideasTarget,
      upgradeTargets,
      skillPriority: skillWeights.map(x => x.skill),
      tierRangeLabel: formatTierRangeLabel(primaryBand, stretchBand),
      flaggedKeys: Array.from(flaggedKeys)
    };
  }

  function buildCalibratedSentenceForBand(band, skill, { topicRef = 'this topic', isPartB = false } = {}) {
    const b = Math.max(2, Math.min(7, Math.round(Number(band) || 2)));
    const safeSkill = (isPartB && skill === 'interaction') ? 'closing' : skill;
    const bank = {
      2: {
        vocab: {
          text: `In my opinion, ${topicRef} is very important because it affects students in daily school life.`,
          note: '从零碎短句升档至 Band 2–3：用 “In my opinion...” 清晰表态，并补上 “because...” 交代简单原因。'
        },
        ideas: {
          text: `For example, secondary students can try a small step every week with their classmates at school.`,
          note: '补入 “For example...” 与日常校园动作，摆脱只讲空泛形容词。'
        },
        interaction: {
          text: `I agree with Bosco’s idea about ${topicRef}. What do you think about it, Jason?`,
          note: '加上简洁回应与点名问句（“What do you think...?”），立刻建立最基础互动。'
        },
        closing: {
          text: `Overall, thinking carefully about ${topicRef} helps students make better choices every day.`,
          note: '用 “Overall...” 完成一句清晰自然收尾，避免话说到一半突然停顿。'
        }
      },
      3: {
        vocab: {
          text: `In my view, ${topicRef} really matters to teenagers because it directly shapes our daily habits.`,
          note: '升档至 Band 3：使用 “really matters to...” 与 “directly shapes” 等地道常用搭配替代基础词。'
        },
        ideas: {
          text: `For instance, schools can organize simple activities or talks so students learn more about ${topicRef}.`,
          note: '升档至 Band 3：通过 “For instance...” 与 “so...” 因果链补齐具体校园建议。'
        },
        interaction: {
          text: `I agree with Chloe’s point about ${topicRef}, and starting with a small plan is a good first step. Jason, what is your view?`,
          note: '升档至 Band 3：先承接队友再补个人小建议并抛球给沉默队友，稳步拉升 Communication。'
        },
        closing: {
          text: `All in all, taking a practical step on ${topicRef} is good for both students and our school.`,
          note: '升档至 Band 3：用 “All in all...” 回扣校园与学生双重视角收束短讲。'
        }
      },
      4: {
        vocab: {
          text: `From a student’s point of view, paying attention to ${topicRef} helps teenagers make wiser choices and manage daily school life better.`,
          note: '升档至 Band 4：用动名词作主语搭配并列动词结构，摆脱平铺直叙的 “I think... is good”。'
        },
        ideas: {
          text: `Although secondary students have busy timetables, setting up clear guidelines on ${topicRef} at school can still bring positive results.`,
          note: '升档至 Band 4：运用 “Although..., ...” 让步句式结合具体校情展开论点。'
        },
        interaction: {
          text: `Building on Bosco’s suggestion about ${topicRef}, maybe our school can test a short two-week plan first. Chloe, do you think students would support it?`,
          note: '升档至 Band 4：以 “Building on...” 精准接话并抛出具体试行方案后追问同伴看法。'
        },
        closing: {
          text: `Therefore, combining clear school guidance with students’ own efforts is a balanced way to handle ${topicRef}.`,
          note: '升档至 Band 4：用 “Therefore...” 引出双边兼顾结论，逻辑衔接更清晰。'
        }
      },
      5: {
        vocab: {
          text: `Adopting a balanced approach to ${topicRef} allows students who face tight schedules to see real benefits without adding extra pressure.`,
          note: '升档至 Band 5：融合定语从句（who face...）与 “adopt a balanced approach” 等高分词块。'
        },
        ideas: {
          text: `While daily schoolwork takes up much of our time, launching a small-scale program around ${topicRef} offers a practical path forward.`,
          note: '升档至 Band 5：用 “While...” 展现客观权衡，并给出具象可行的分阶段建议。'
        },
        interaction: {
          text: `Taking Chloe’s concern about feasibility into account, running a trial with two classes first sounds much more realistic. Jason, how would you refine that idea?`,
          note: '升档至 Band 5：以 “Taking... into account” 深化回应同伴细节，并引导他人补充完善方案。'
        },
        closing: {
          text: `Ultimately, weighing both the benefits and practical limits helps teenagers respond thoughtfully to ${topicRef} in the long run.`,
          note: '升档至 Band 5：用 “Ultimately...” 与 “in the long run” 完成兼具思辨与长远眼光的收束。'
        }
      },
      6: {
        vocab: {
          text: `From a practical campus perspective, taking a balanced stance on ${topicRef} delivers lasting benefits while guarding against unintended drawbacks.`,
          note: '冲刺 5*（Band 6）：使用 “campus perspective”、“guarding against unintended drawbacks” 等精准表达。'
        },
        ideas: {
          text: `Even though packed DSE timetables make daily adjustments demanding, launching a small-scale pilot scheme nonetheless proves far more sustainable.`,
          note: '冲刺 5*（Band 6）：用 “Even though..., ... nonetheless ...” 配合 pilot scheme、sustainable 凸显论证深度。'
        },
        interaction: {
          text: `Echoing Bosco’s point about long-term impact, gathering student feedback after a four-week trial would help refine our approach—Jason, what is your perspective?`,
          note: '冲刺 5*（Band 6）：以 “Echoing...” 高效归纳后再做四星期反馈评估提案，精准点名推进共识。'
        },
        closing: {
          text: `All in all, pairing clear school support with realistic expectations prepares students far better to handle ${topicRef} responsibly.`,
          note: '冲刺 5*（Band 6）：收尾句式干练有力，自然升华至学生自主承责能力。'
        }
      },
      7: {
        vocab: {
          text: `Granted that tight DSE schedules make consistency demanding, cultivating a thoughtful approach to ${topicRef} nonetheless yields far greater long-term value.`,
          note: '冲击 5**（Band 7）：运用 HKEAA 极受青睐的 “Granted that..., ... nonetheless ...” 高阶让步句型。'
        },
        ideas: {
          text: `Not only does engaging constructively with ${topicRef} strengthen student awareness, but it also equips teenagers with sound judgment beyond the classroom.`,
          note: '冲击 5**（Band 7）：用 “Not only + 助动词倒装..., but it also ...” 搭配 sound judgment 拉满句式张力。'
        },
        interaction: {
          text: `To reconcile both perspectives on ${topicRef}, pairing clear institutional guidelines with student-led feedback strikes the smartest balance—shall we finalize that as our consensus, Jason?`,
          note: '冲击 5**（Band 7）：展现顶级调停与共识归纳策略（reconcile both perspectives / finalize consensus）。'
        },
        closing: {
          text: `Ultimately, balancing immediate feasibility with long-term sustainability ensures our response to ${topicRef} remains genuinely effective beyond secondary school.`,
          note: '冲击 5**（Band 7）：结尾同时兼顾当下可行性与长远可持续性，充分体现满分思辨格局。'
        }
      }
    };
    const row = bank[b] || bank[4];
    return row[safeSkill] || row.vocab;
  }

  function buildCalibratedSampleSentences(rep, paper, profile) {
    const isPartA = /part\s*a/i.test(String((rep && rep.mode) || ''));
    const topicRef = extractSafeTopicRef(paper, rep && (rep.questionEn ? { en: rep.questionEn } : null));

    const openerByBand = {
      2: `I agree with Bosco’s idea about ${topicRef} because it is closely related to students’ daily life.`,
      3: `I agree with Chloe’s point about ${topicRef}, as many secondary students face similar challenges every week.`,
      4: `Building on Bosco’s point about ${topicRef}, I think paying attention to this issue helps teenagers build healthier daily routines.`,
      5: `Taking Chloe’s perspective on ${topicRef} a step further, adopting a realistic school plan makes the whole idea far easier for busy students to sustain.`,
      6: `Building on Bosco’s point about ${topicRef}, pairing practical campus support with clear priorities makes the whole plan much easier for teenagers to sustain.`,
      7: `Taking Bosco’s concern onboard regarding ${topicRef}, pairing clear guidelines with student-led initiatives nonetheless strikes the smartest long-term balance.`
    };
    const inviteByBand = {
      2: `We can start with a small activity at school. What do you think, Jason?`,
      3: `For example, our school can try a short plan with one or two classes first. Jason, do you agree?`,
      4: `For instance, running a two-week trial after school lets students give honest feedback—what is your view, Jason?`,
      5: `Rather than changing everything overnight, gathering feedback from two classes after a short trial sounds much more feasible—Jason, how do you see students reacting?`,
      6: `Chloe, how do you see the feasibility side if we gather feedback from two classes after four weeks?`,
      7: `Jason, given your focus on student workload, how do you think peers would respond to piloting this across two classes first?`
    };
    const pbOpenByBand = {
      2: `Personally, I think ${topicRef} is important for Hong Kong students in daily school life.`,
      3: `In my view, taking a sensible approach to ${topicRef} brings clear benefits to secondary students in Hong Kong.`,
      4: `From a Hong Kong student’s perspective, dealing wisely with ${topicRef} plays an important role in our everyday school life.`,
      5: `Personally, I take a balanced view on ${topicRef}, as practical habits matter far more than strict rules for busy teenagers.`,
      6: `Personally, I firmly believe a balanced approach to ${topicRef} works far better than rigid extremes in Hong Kong secondary schools.`,
      7: `Personally, I believe cultivating a balanced, student-centred approach to ${topicRef} delivers far greater value than imposing rigid top-down rules.`
    };
    const pbBodyByBand = {
      2: `For example, students are very busy with homework, so small and simple changes can help us every day.`,
      3: `First of all, many students have tight study schedules, so practical support from teachers and classmates makes a real difference.`,
      4: `Although DSE preparation keeps us busy, trying a simple weekly routine at school helps students stay balanced and focused.`,
      5: `Admittedly, heavy academic schedules can make adjustments difficult; however, starting with small structured steps at school quickly builds better habits.`,
      6: `Granted that packed DSE timetables make daily adjustments demanding, ordinary school examples show that small consistent steps nonetheless pay off.`,
      7: `Granted that relentless DSE schedules often leave little margin for error, piloting flexible campus initiatives nonetheless cultivates resilience without sacrificing academic focus.`
    };
    const pbCloseByBand = {
      2: `Overall, I hope students and schools can work together on ${topicRef} step by step.`,
      3: `All in all, finding a practical way to handle ${topicRef} helps students do better at school.`,
      4: `Therefore, combining clear school guidance with students’ own efforts is the best way forward.`,
      5: `All in all, striking a realistic balance prepares teenagers well for both exams and daily life.`,
      6: `All in all, equipping teenagers with clear boundaries and supportive follow-up prepares us far better for university life.`,
      7: `Ultimately, reconciling short-term pressures with sustainable habits equips Hong Kong students with lasting independence well beyond secondary school.`
    };

    if (isPartA) {
      const b0 = Math.max(2, Math.min(7, profile.commBase));
      const b1 = Math.max(b0, Math.min(7, profile.commStretch));
      return [
        { text: openerByBand[b0] || openerByBand[4], roleLabel: '接话开场', targetBand: b0 },
        { text: inviteByBand[b1] || inviteByBand[5], roleLabel: '抛球互动', targetBand: b1 }
      ];
    }

    const pb0 = Math.max(2, Math.min(7, profile.commBase));
    const pb1 = Math.max(2, Math.min(7, profile.ideasTarget));
    const pb2 = Math.max(pb0, Math.min(7, profile.stretchBand));
    return [
      { text: pbOpenByBand[pb0] || pbOpenByBand[4], roleLabel: '破题开场', targetBand: pb0 },
      { text: pbBodyByBand[pb1] || pbBodyByBand[4], roleLabel: '论证展开', targetBand: pb1 },
      { text: pbCloseByBand[pb2] || pbCloseByBand[5], roleLabel: '对比/收尾', targetBand: pb2 }
    ];
  }

  function buildCalibratedPartAModelTurn(scoresOrRep, paper) {
    const repLike = (scoresOrRep && scoresOrRep.domains)
      ? scoresOrRep
      : {
          mode: 'Part A',
          total28: scoresOrRep ? scoresOrRep.total28 : 12,
          dseLevel: scoresOrRep ? scoresOrRep.dseLevel : 'Level 3',
          domains: {
            pronunciation: { score: (scoresOrRep && scoresOrRep.pronScore) || 3 },
            communication: { score: (scoresOrRep && scoresOrRep.commScore) || 3 },
            vocabulary: { score: (scoresOrRep && scoresOrRep.vocabScore) || 3 },
            ideas: { score: (scoresOrRep && scoresOrRep.ideasScore) || 3 }
          }
        };
    const profile = resolveReportTargetProfile({ ...repLike, mode: 'Part A' });
    return buildCalibratedSampleSentences({ ...repLike, mode: 'Part A' }, paper, profile).map(x => x.text).join(' ');
  }


  Object.assign(_NS, { PLACEHOLDER_UTT_RE, FABRICATED_LEGACY_ORIG_RE, OLD_HARDCODED_UPGRADE_RE, OLD_HARDCODED_MODEL_TURN_RE, cleanRealUtterances, detectGrammarIssuesWithSnippets, detectHomeworkAutoTags, splitProsodySentences, formatUpgradeTierTag, formatSampleTierTag, formatTierRangeLabel, extractSafeTopicRef, resolveReportTargetProfile, buildCalibratedSentenceForBand, buildCalibratedSampleSentences, buildCalibratedPartAModelTurn });
})(window);
