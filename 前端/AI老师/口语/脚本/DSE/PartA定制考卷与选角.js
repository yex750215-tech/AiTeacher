/**
 * DSE 定制拟卷与 Part A 议纲深挖/单人选角策略 (前端/AI老师/口语/脚本/DSE/PartA定制考卷与选角.js)
 */
(function (global) {
  'use strict';
  const D = global.DseEngine;
  const DSE_PEERS = D.DSE_PEERS;
  const callDseAi = (...a) => D.callDseAi(...a);
  const getGradeContext = (...a) => D.getGradeContext(...a);
  const saveCustomPaper = (...a) => D.saveCustomPaper(...a);
  const extractCleanEnglishText = (...a) => D.extractCleanEnglishText(...a);

  const _NS = (D._partA = D._partA || {});

  /* ==================== 7. AI 生成定制 DSE Paper 4 考卷 & 备考提纲 ==================== */
  async function generateCustomPaper(topicInput) {
    const raw = String(topicInput || '').trim() || 'Youth Volunteer Tourism in Asia';
    const prompt = [
      `[CHALKBOARD_EVAL] 你是香港考评局 (HKEAA) HKDSE English Language Paper 4 高级拟题专家，面向即将参加香港 DSE 公开考试的考生。`,
      `请严格围绕主题「${raw}」编写一套完整的 1:1 仿真 Paper 4 试卷 JSON（必须英文考题，兼顾香港中学生语境与中文备考辅导）。`,
      '禁止输出任何 Markdown 代码块反引号或额外文字，仅返回单个合法 JSON：',
      '{"category":"社会环保","titleEn":"English Paper Title","titleZh":"中文标题","sourceType":"HK Campus / News Brief","stimulusTitle":"Article Headline","stimulusBody":"Two authentic HKDSE reading paragraphs (~150 words total separated by \\n\\n) presenting facts and contrasting views.","partATaskPrompt":"Group situation + Discuss:","partABullets":["bullet 1","bullet 2","bullet 3","anything else you think is important"],"prepGuide":{"angles":["角度1","角度2","角度3"],"collocations":["collocation 1 (中文)","collocation 2 (中文)","collocation 3 (中文)","collocation 4 (中文)"],"cautionTip":"1句DSE考场避坑提醒"},"partBQuestions":[{"typeId":"opinion","typeLabel":"立场观点型","en":"One authentic Part B question linked closely to the article","zh":"中文问题对照","examinerLead":"Examiner natural transition sentence","sampleOutline":"0-10s/10-45s/45-60s简要结构","sampleScript":"A 90-110 word Band 7 (Level 5**) spoken sample answer."}]}'
    ].join('\n');

    const aiRes = await callDseAi({
      action: 'generate_paper',
      payload: { topic: raw },
      fallbackPrompt: prompt,
      convKey: 'dse_gen_paper_' + Date.now(),
      parseFn: d => d && d.stimulusBody && Array.isArray(d.partABullets),
      timeoutMs: 38000
    });
    if (aiRes.ok) {
      const paper = {
        id: 'paper_custom_' + Date.now(),
        code: 'AI 定制卷',
        category: aiRes.category || '社会议题',
        yearTag: 'AI 实时命制 · 独家',
        difficulty: '进阶冲星',
        titleEn: aiRes.titleEn || raw,
        titleZh: aiRes.titleZh || `专题：${raw}`,
        sourceType: aiRes.sourceType || 'HKDSE AI Feature',
        stimulusTitle: aiRes.stimulusTitle || raw,
        stimulusBody: aiRes.stimulusBody,
        partATaskPrompt: aiRes.partATaskPrompt || 'Discuss this issue as members of your school club, including:',
        partABullets: aiRes.partABullets.slice(0, 4),
        prepGuide: aiRes.prepGuide || {
          angles: ['剖析现况痛点与现实原因', '对比可行方案的利弊与成本', '提出兼顾公平与效率的折中落实办法'],
          collocations: ['strike a practical balance (取得务实平衡)', 'feasible in the long run (长期可行)', 'address root causes (从根源解决问题)', 'foster student engagement (提升学生参与度)'],
          cautionTip: '记得紧扣资料里的对比观点逐条讨论，并主动向组员确认共识。'
        },
        partBQuestions: (aiRes.partBQuestions && aiRes.partBQuestions.length ? aiRes.partBQuestions : [
          {
            typeId: 'opinion',
            typeLabel: '立场观点型',
            en: `Do you think students in Hong Kong should take a more active role regarding ${raw}? Why or why not?`,
            zh: `你认为香港中学生应在「${raw}」议题上扮演更积极的角色吗？请阐述原因。`,
            examinerLead: 'Building on your group discussion,',
            sampleOutline: '直接表明赞同/辩证立场 -> 从青年视角与可行行动给出2点论据 -> 简短总结。',
            sampleScript: `I firmly believe young people have both the insight and energy to shape conversations around ${raw}. Because teenagers experience school and digital shifts firsthand, our daily observations often expose practical blind spots adults overlook. Take campus campaigns for instance: peer-led initiatives consistently gain warmer buy-in than top-down posters. Granted, students juggle heavy HKDSE schedules, so structured club frameworks help prevent burnout. All in all, empowering youth thoughtfully yields stronger, lasting community impact.`
          }
        ]).map((q, idx) => ({ id: `cpb_${Date.now()}_${idx}`, ...q }))
      };
      saveCustomPaper(paper);
      return { ok: true, aiLive: true, paper };
    }

    // 离线智能按主题组装高仿真 HKEAA Paper
    const cleanTopic = raw;
    const offlinePaper = {
      id: 'paper_custom_' + Date.now(),
      code: '离线仿真定制卷',
      category: '社会环保',
      yearTag: '离线智能拟卷',
      difficulty: '进阶冲星',
      titleEn: cleanTopic,
      titleZh: `专题探讨：${cleanTopic}`,
      sourceType: 'HK Student Issue Briefing',
      stimulusTitle: `Fresh Debate in Local Schools: How Should Hong Kong Respond to "${cleanTopic}"?`,
      stimulusBody:
        `Recently, "${cleanTopic}" has sparked lively discussion among Hong Kong secondary school students, teachers, and parents alike. Surveys indicate that while teenagers welcome fresh ideas and convenience, educators worry about practical side effects on daily study focus, budgets, and long-term habits.\n\nTo gather youth perspectives before drafting a campus or community plan, your discussion panel is reviewing possible benefits, challenges, and feasible compromises tailored to Hong Kong’s fast-paced environment.`,
      partATaskPrompt: `You and your groupmates are Student Representatives reviewing "${cleanTopic}". Discuss:`,
      partABullets: [
        `major benefits and positive opportunities brought by ${cleanTopic}`,
        'potential concerns or practical obstacles in Hong Kong schools',
        'realistic rules or student initiatives to make things work smoothly',
        'anything else you think is important'
      ],
      prepGuide: {
        angles: [
          `从香港中学真实生活节奏切入「${cleanTopic}」带来的改变`,
          '权衡效率便利与学业专注 / 预算限制等潜在隐忧',
          '设计具体试行方案与评价效果指标'
        ],
        collocations: [
          'weigh the pros and cons carefully (审慎权衡利弊)',
          'tailored to Hong Kong’s dense urban context (切合香港高密度城市语境)',
          'a pilot scheme with measurable goals (可衡量目标的试行计划)',
          'bridge opposing views constructively (建设性弥合分歧)'
        ],
        cautionTip: '离线定制卷可完整支持 Part A 四人研讨与 Part B 个人短讲；开考后记得多引用组员姓名接话！'
      },
      partBQuestions: [
        {
          id: 'cpb_off_1',
          typeId: 'opinion',
          typeLabel: '立场观点型',
          en: `Do you think "${cleanTopic}" brings more opportunities or challenges for secondary students in Hong Kong?`,
          zh: `你认为「${cleanTopic}」为香港中学生带来更多机遇还是挑战？`,
          examinerLead: 'Considering what you have just discussed,',
          sampleOutline: '清晰表明偏重“机遇居多但需规则配套” -> 2点核心支撑 + 港生切身例子 -> 总结。',
          sampleScript: `Personally, I think "${cleanTopic}" brings far more meaningful opportunities than drawbacks—provided students manage their time wisely. On the positive side, it pushes teenagers to think beyond narrow textbook drills and engage actively with real Hong Kong issues, sharpening communication and adaptability skills valued by universities. Admittedly, without clear boundaries, busy Form 5 students could easily feel stretched or distracted during exam peaks. Still, learning to balance new experiences with academic focus is itself an essential part of growing up.`
        }
      ]
    };
    saveCustomPaper(offlinePaper);
    return { ok: true, aiLive: false, paper: offlinePaper };
  }

  /* ==================== 8. Part A 四人小组互动推进器 (真实考场顺序 + 内容驱动单人选角 + 稳步深挖控速) ==================== */
  function stripTrailingHandoffQuestion(text) {
    return String(text || '')
      .replace(/(?:what do you think about|what's your take on|how about|shall we also look at|would you like to discuss|moving on to)\b[^.?!]{0,140}[.?]?\s*$/i, '')
      .trim();
  }

  function scoreBulletRelevance(text, paper) {
    const bullets = (paper && Array.isArray(paper.partABullets)) ? paper.partABullets : [];
    const cleanedBase = stripTrailingHandoffQuestion(text);
    const en = extractCleanEnglishText(cleanedBase || text).toLowerCase();
    const scores = bullets.map(() => 0);
    if (!en || !bullets.length) return scores;

    const semanticEn = en
      .replace(/\b(good\s+(?:morning|afternoon|evening|point|idea|question|start|angle|perspective|job)|sounds\s+good)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const stopWords = new Set([
      'about', 'people', 'might', 'other', 'others', 'things', 'think', 'important',
      'whether', 'which', 'what', 'should', 'could', 'would', 'there', 'their', 'these',
      'those', 'being', 'having', 'using', 'hong', 'kong', 'students', 'school', 'schools',
      'issue', 'topic', 'anything', 'else', 'discuss', 'group', 'members', 'public', 'place',
      'places', 'taking', 'photo', 'photos', 'need', 'needs', 'have', 'like',
      'matters', 'highlighted', 'passage', 'regarding', 'practical', 'suggestions', 'benefits',
      'concerns', 'key', 'example', 'aspects', 'reasons', 'effects', 'impact', 'teenagers', 'society'
    ]);
    const titleWords = String((paper && (paper.partATaskPrompt || '') + ' ' + (paper.titleEn || '')) || '').toLowerCase().match(/[a-z]{4,}/g) || [];
    titleWords.forEach(w => stopWords.add(w));

    const hasWordOrStem = (hay, tok) => {
      const escaped = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const stem = tok.slice(0, Math.max(4, tok.length - 1)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b(?:${escaped}|${stem}[a-z]*)\\b`, 'i').test(hay);
    };

    const hasElaboration = /\b(because|since|for example|for instance|such as|helps?|causes?|leads? to|reduces?|improves?|allows?|prevents?|however|although|firstly|secondly|therefore)\b/i.test(semanticEn);

    bullets.forEach((b, idx) => {
      const bLow = String(b || '').toLowerCase();
      if (idx === 3 || /anything else/i.test(bLow)) {
        if (/\b(anything else|is there anything|another important point|one more point|to wrap up|to sum up|in conclusion|group consensus|pull our ideas together|summarize)\b/i.test(semanticEn)) {
          scores[idx] = 2;
        }
        return;
      }

      const tokens = (bLow.match(/[a-z]{4,}/g) || []).filter(w => !stopWords.has(w));
      let tokenHits = 0;
      tokens.forEach(tok => {
        if (hasWordOrStem(semanticEn, tok)) tokenHits += 1;
      });

      let cueHits = 0;
      const addDomainCues = (condRe, matchRe) => {
        if (!condRe.test(bLow)) return;
        const m = semanticEn.match(matchRe) || [];
        const uniq = new Set(m.map(x => x.toLowerCase()));
        if (uniq.size > 0) cueHits += Math.min(2, uniq.size);
      };
      addDomainCues(
        /\b(why|reason|matter|matters)\b/i,
        /\b(because|reason|reasons|matter|matters|important|importance|crucial|essential|mental health|well-being|stress|burnout)\b/gi
      );
      addDomainCues(
        /\b(concern|concerns|problem|drawback|disadvantage|risk|challenge|overwhelmed)\b/i,
        /\b(concern|concerns|worry|worries|problem|problems|risk|drawback|drawbacks|downside|challenge|overwhelmed|exhausted|distract|pressure|heavy workload|timetable)\b/gi
      );
      if (!/\b(rule|law|ban|policy|need)\b/i.test(bLow)) {
        addDomainCues(
          /\b(place|popular|example|where|spot|landmark|attraction)\b/i,
          /\b(victoria|harbour|peak|mong kok|tsim sha tsui|west kowloon|choi hung|quarry bay|monster building|disneyland|ocean park|stanley|central|causeway|library|spot|landmark)\b/gi
        );
      }
      addDomainCues(
        /\b(rule|law|measure|way|solution|suggest|suggestions|how|encourage|plan|activity|activities|promote|practical)\b/i,
        /\b(rule|rules|law|laws|ban|fine|guideline|guidelines|policy|policies|campaign|encourage|suggest|suggestion|suggestions|measure|measures|poster|educate|trial|pilot|mentor|activity|activities|organize|timetable|schedule|club|clubs|workshop|workshops|implement)\b/gi
      );
      if (!/\b(concern|concerns|drawback)\b/i.test(bLow)) {
        addDomainCues(
          /\b(benefit|benefits|advantage|positive|pros)\b/i,
          /\b(benefit|benefits|beneficial|advantage|advantages|positive|helpful|improve|convenient|relax|relaxation|recharge|friendships?|social network|connections)\b/gi
        );
      }

      const wordCount = (semanticEn.match(/[a-z'-]+/g) || []).length;
      const depthBonus = (wordCount >= 12 && hasElaboration && (tokenHits + cueHits) >= 1) ? 1 : 0;
      scores[idx] = tokenHits + cueHits + depthBonus;
    });

    return scores;
  }

  function detectCoveredBulletsFromText(text, paper, existingCovered = []) {
    const out = new Set(Array.isArray(existingCovered) ? existingCovered : []);
    const scores = scoreBulletRelevance(text, paper);
    scores.forEach((sc, idx) => {
      // 要求至少 2 项实质证据命中（词根+句意/展开），防止单字擦边误点亮多个议纲
      if (sc >= 2) out.add(idx);
    });
    return Array.from(out).sort((a, b) => a - b);
  }

  function detectBulletFocusFromText(text, paper, fallbackIdx = 0) {
    const scores = scoreBulletRelevance(text, paper);
    let bestIdx = fallbackIdx;
    let bestScore = -1;
    scores.forEach((sc, idx) => {
      if (sc > bestScore) {
        bestScore = sc;
        bestIdx = idx;
      }
    });
    return {
      bulletIdx: bestScore > 0 ? bestIdx : fallbackIdx,
      score: Math.max(0, bestScore),
      confident: bestScore >= 2
    };
  }

  function detectPartASignals(text, paper) {
    const raw = String(text || '').trim();
    const low = raw.toLowerCase();
    const enOnly = extractCleanEnglishText(raw);
    const enLow = enOnly.toLowerCase();

    const mentionsBosco = /\bbosco\b|candidate\s*b|\bb\s*同学|波斯科/i.test(raw);
    const mentionsChloe = /\bchloe\b|candidate\s*c|\bc\s*同学|克洛伊/i.test(raw);
    const mentionsJason = /\bjason\b|candidate\s*d|\bd\s*同学|杰森/i.test(raw);

    // 区分“直接点名邀请对方发言” vs “引用对方观点”
    const invitedMatches = [];
    const peerChecks = [
      { id: 'bosco', nameRe: '(?:bosco|candidate\\s*b)' },
      { id: 'chloe', nameRe: '(?:chloe|candidate\\s*c)' },
      { id: 'jason', nameRe: '(?:jason|candidate\\s*d)' }
    ];
    peerChecks.forEach(p => {
      const directAskRe = new RegExp(`(?:^|[.!?\\s,;])(${p.nameRe})[,\\s]*(?:what|how|do you|would you|could you|can you|your|please|go ahead|over to|why|don't you|\\?)`, 'i');
      const trailingAskRe = new RegExp(`(?:what do you think|how about you|do you agree|over to you|your turn|ask|invite|hear from)[,\\s]*(?:${p.nameRe})(?:[?!.\\s]|$)`, 'i');
      const refOnlyRe = new RegExp(`(?:building on|agree with|disagree with|as|echoing|to follow up on|take)\\s+${p.nameRe}`, 'i');
      if (directAskRe.test(enLow) || trailingAskRe.test(enLow)) {
        invitedMatches.push(p.id);
      } else if (new RegExp(`\\b${p.nameRe}\\b`, 'i').test(enLow) && !refOnlyRe.test(enLow)) {
        invitedMatches.push(p.id);
      }
    });
    // 若中文语音点名某人
    if (!invitedMatches.length) {
      if (mentionsJason) invitedMatches.push('jason');
      else if (mentionsChloe) invitedMatches.push('chloe');
      else if (mentionsBosco) invitedMatches.push('bosco');
    }

    const addressedPeer = invitedMatches.length ? invitedMatches[invitedMatches.length - 1] : null;
    const invitesPeer = Boolean(addressedPeer) || /(what do you think|what's your take|how about you|do you agree|would you like to add|over to you|anyone else|your turn|轮到你|该你|到你|你说|你们觉得|你觉得呢|下一位)/i.test(low);
    const linksToPeer = /(building on|as (you|bosco|chloe|jason) (said|mentioned|pointed out)|i agree with|i take your point|to echo|i partly agree|that's a fair point|while i see)/i.test(enLow);
    const signalsTransition = /(move on to|turn to|next point|second point|third point|another aspect|shall we also look at|to wrap up|to sum up|in summary|conclude|consensus)/i.test(enLow);
    const words = (enOnly.match(/[a-zA-Z0-9'-]+/g) || []);
    const hasChinese = /[\u4e00-\u9fff]/.test(raw);
    const isHandoffOnly = (!words.length && raw.length > 0) ||
      (words.length <= 6 && /(what do you think|how about you|your turn|over to you|go ahead|anyone else|do you agree|you start|next)/i.test(enLow)) ||
      (hasChinese && words.length < 4);

    // 语义倾向标签：用于决定哪个性格的同伴最适合自然接话
    const hasAnalyticalCue = /(cost|budget|money|expensive|rule|law|ban|fine|policy|privacy|safety|crowd|traffic|disruption|problem|concern|drawback|disadvantage|workload|pressure|unfair|however|although|but|disagree|difficult|risk|limit|enforce)/i.test(enLow) ||
      /(预算|费用|成本|规定|规则|法律|隐私|安全|拥挤|问题|缺点|担心|反对|困难|压力|不过|但是)/.test(raw);
    const hasProactiveCue = signalsTransition || /(suggest|solution|idea|activity|campaign|promote|should|could|let's|start|first|second|third|recommend|plan|action|together)/i.test(enLow) ||
      /(建议|方案|办法|活动|推广|应该|第二|第三|总结|开始|推进)/.test(raw);
    const hasEmpatheticCue = /(feel|feeling|student|friend|experience|personally|school|happy|stress|nervous|shy|maybe|compromise|trial|balance|both|small|respect|resident|quiet|kind)/i.test(enLow) ||
      /(感受|体验|朋友|同学|折中|平衡|试行|互相|理解|内向|紧张)/.test(raw);

    return {
      mentionsBosco,
      mentionsChloe,
      mentionsJason,
      addressedPeer,
      invitesPeer,
      linksToPeer,
      signalsTransition,
      isHandoffOnly,
      hasChinese,
      hasAnalyticalCue,
      hasProactiveCue,
      hasEmpatheticCue,
      englishText: enOnly,
      wordCount: words.length
    };
  }

  function extractStimulusHook(paper) {
    const body = String((paper && paper.stimulusBody) || '').trim();
    if (!body) return '';
    const sents = body.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(s => s.length > 24 && s.length < 150);
    return sents[0] || '';
  }

  function formatBulletForSpeech(bulletText, idx = 0) {
    const raw = String(bulletText || '').trim();
    if (!raw || idx >= 3 || /anything else/i.test(raw)) {
      return 'any remaining points and our final group consensus';
    }
    return raw
      .replace(/\s*\(e\.g\.[^)]*\)/gi, '')
      .replace(/\bhighlighted in the passage\b/gi, 'mentioned in the passage')
      .replace(/^other\s+/i, '')
      .trim();
  }

  function analyzeBulletDepths(turnHistory, paper, studentTurn, sig, remainingSec, totalDurationSec, existingCovered, existingActive, preferredBulletIdx) {
    const bullets = (paper && Array.isArray(paper.partABullets)) ? paper.partABullets : [];
    const n = bullets.length || 4;
    const stats = Array.from({ length: n }, () => ({
      totalTurns: 0,
      peerTurns: 0,
      candidateTurns: 0,
      candidateWords: 0
    }));

    let currentFocus = 0;
    const list = Array.isArray(turnHistory) ? turnHistory : [];
    list.forEach(t => {
      if (!t || typeof t !== 'object') return;
      let idx = typeof t.bulletIdx === 'number' && t.bulletIdx >= 0 && t.bulletIdx < n ? t.bulletIdx : null;
      if (idx === null) {
        const inferred = detectBulletFocusFromText(t.text, paper, currentFocus);
        idx = inferred.confident ? inferred.bulletIdx : currentFocus;
      }
      currentFocus = idx;
      if (t.role === 'candidate') {
        const cSig = detectPartASignals(t.text, paper);
        const substantive = cSig.wordCount >= 6 && !cSig.isHandoffOnly;
        stats[idx].totalTurns += 1;
        if (substantive) {
          stats[idx].candidateTurns += 1;
          stats[idx].candidateWords += cSig.wordCount;
        }
      } else {
        stats[idx].totalTurns += 1;
        stats[idx].peerTurns += 1;
      }
    });

    const hasCandidateTurnInHistory = list.some(t => t && t.role === 'candidate');
    const cleanStudent = String(studentTurn || '').trim();
    let candidateTargetIdx = null;
    if (cleanStudent && !hasCandidateTurnInHistory) {
      // 通常 turnHistory 在 UI 里已 push 本轮 candidate；若独立单测未先 push，则计入统计
      const cWords = sig ? sig.wordCount : 0;
      const substantive = cWords >= 6 && !(sig && sig.isHandoffOnly);
      const stuFocus = detectBulletFocusFromText(cleanStudent, paper, currentFocus);
      const useIdx = stuFocus.confident ? stuFocus.bulletIdx : currentFocus;
      stats[useIdx].totalTurns += 1;
      if (substantive) {
        stats[useIdx].candidateTurns += 1;
        stats[useIdx].candidateWords += cWords;
        candidateTargetIdx = useIdx;
      }
    } else if (cleanStudent && list.length) {
      const last = list[list.length - 1];
      if (last && last.role === 'candidate') {
        const cSig = sig || detectPartASignals(cleanStudent, paper);
        if (cSig.wordCount >= 8 && !cSig.isHandoffOnly) {
          const stuFocus = detectBulletFocusFromText(cleanStudent, paper, currentFocus);
          if (stuFocus.confident) candidateTargetIdx = stuFocus.bulletIdx;
        }
      }
    }

    const activeSet = new Set(Array.isArray(existingActive) ? existingActive.filter(i => i >= 0 && i < n) : []);
    const coveredSet = new Set(Array.isArray(existingCovered) ? existingCovered.filter(i => i >= 0 && i < n) : []);
    // 严格校准：只有当该议纲达到「考生实质参与 + 小组至少展开 2 轮」时，才保留绿色完成状态，避免 AI 发言就提前全绿
    stats.forEach((st, idx) => {
      if (st.totalTurns > 0) activeSet.add(idx);
      const userSatisfied = st.candidateTurns >= 1 && (st.totalTurns >= 2 || st.candidateWords >= 18);
      if (userSatisfied) {
        coveredSet.add(idx);
      } else {
        coveredSet.delete(idx);
      }
    });

    // 时间节奏窗口预算（全真模考传入 remainingSec；专题训练仅按充分轮次控制）
    let totalDur = Number(totalDurationSec || 0);
    if (!totalDur && remainingSec !== null && remainingSec !== undefined) {
      totalDur = Number(remainingSec) > 360 ? 480 : 360;
    }
    const elapsedRatio = (remainingSec !== null && remainingSec !== undefined && totalDur > 0)
      ? Math.max(0, Math.min(1, (totalDur - Number(remainingSec)) / totalDur))
      : null;

    // 决定 AI 同伴何时才从当前议纲推进到下一议纲（每条至少深挖 ~3 轮，且不提前越级）
    const groupProgressedSet = new Set();
    for (let idx = 0; idx < n; idx++) {
      const st = stats[idx];
      if (idx === 3) {
        if (st.totalTurns >= 2 && (st.candidateTurns >= 1 || st.peerTurns >= 2)) groupProgressedSet.add(3);
        continue;
      }
      const minElapsedForAdvance = idx === 0 ? 0.16 : (idx === 1 ? 0.38 : 0.62);
      const timeAllowsFastAdvance = elapsedRatio === null || elapsedRatio >= minElapsedForAdvance;
      const enoughGroupDepth = st.totalTurns >= 3;
      const richCandidatePlusPeer = st.candidateTurns >= 1 && st.totalTurns >= 2 && st.candidateWords >= 22 && timeAllowsFastAdvance;
      if (enoughGroupDepth || richCandidatePlusPeer) {
        groupProgressedSet.add(idx);
      }
    }

    const totalPeerTurns = stats.reduce((s, st) => s + st.peerTurns, 0);
    const totalTurns = stats.reduce((s, st) => s + st.totalTurns, 0);
    const progressedMainCount = [0, 1, 2].filter(i => i < n && groupProgressedSet.has(i)).length;

    const isLateStage = elapsedRatio !== null
      ? (Number(remainingSec) <= 95 || (progressedMainCount >= 3 && totalPeerTurns >= 7 && elapsedRatio >= 0.66))
      : ((progressedMainCount >= 3 && totalTurns >= 9) || totalPeerTurns >= 9);

    let targetBulletIdx = 0;
    const validPreferred = typeof preferredBulletIdx === 'number' && preferredBulletIdx >= 0 && preferredBulletIdx < n
      ? preferredBulletIdx
      : null;

    if (validPreferred !== null && !coveredSet.has(validPreferred)) {
      targetBulletIdx = validPreferred;
    } else if (candidateTargetIdx !== null && !groupProgressedSet.has(candidateTargetIdx) && !(sig && sig.signalsTransition)) {
      // 顺应考生发言重点：考生若主动跳去谈某个未聊完议纲，同伴优先接住该议纲而不生硬打断
      targetBulletIdx = candidateTargetIdx;
    } else if (isLateStage && n >= 4) {
      targetBulletIdx = 3;
    } else {
      targetBulletIdx = n - 1;
      for (let i = 0; i < Math.min(3, n); i++) {
        if (!groupProgressedSet.has(i)) {
          targetBulletIdx = i;
          break;
        }
      }
    }

    activeSet.add(targetBulletIdx);
    const curStats = stats[targetBulletIdx] || { totalTurns: 0, peerTurns: 0, candidateTurns: 0 };
    // 若算上即将生成的这一轮 AI 发言，当前议纲累计仍 < 3 轮，或考生还没参与且刚聊 <= 1 轮，则留在本议纲深挖，严禁跳向下一议纲
    const stayOnCurrentBullet = !isLateStage && targetBulletIdx < 3 && (
      (curStats.totalTurns + 1) < 3 ||
      (curStats.candidateTurns === 0 && (curStats.peerTurns + 1) < 3)
    );
    const advanceMode = isLateStage
      ? 'wrapup'
      : (stayOnCurrentBullet ? 'deepen' : 'transition');

    return {
      stats,
      targetBulletIdx,
      stayOnCurrentBullet,
      advanceMode,
      isLateStage,
      nextActive: Array.from(activeSet).sort((a, b) => a - b),
      nextCovered: Array.from(coveredSet).sort((a, b) => a - b),
      candidateTargetIdx,
      totalPeerTurns,
      elapsedRatio
    };
  }

  function selectNextPartASpeaker({ paper, groupStyle = 'balanced', turnHistory = [], studentTurn = '', coveredBullets = [], activeBullets = [], preferredBulletIdx = null, remainingSec = null, totalDurationSec = null, passTurn = false }) {
    const sig = detectPartASignals(studentTurn, paper);
    const isOpening = !String(studentTurn || '').trim() && !passTurn && (!turnHistory || !turnHistory.length);

    const counts = { bosco: 0, chloe: 0, jason: 0, candidate: 0 };
    let lastPeerId = null;
    let lastTurn = null;
    (turnHistory || []).forEach(t => {
      if (t.role === 'candidate') counts.candidate += 1;
      else if (t.peerId && counts[t.peerId] !== undefined) {
        counts[t.peerId] += 1;
        lastPeerId = t.peerId;
      }
      lastTurn = t;
    });

    const depthState = analyzeBulletDepths(
      turnHistory,
      paper,
      studentTurn,
      sig,
      remainingSec,
      totalDurationSec,
      coveredBullets,
      activeBullets,
      preferredBulletIdx
    );

    if (isOpening) {
      const starter = DSE_PEERS.find(p => p.id === 'bosco');
      return {
        peer: starter,
        sig,
        counts,
        lastPeerId: null,
        targetBulletIdx: 0,
        stayOnCurrentBullet: true,
        advanceMode: 'deepen',
        nextActive: [0],
        nextCovered: [],
        depthState,
        isOpening: true,
        isLateStage: false,
        reasonZh: '开场破冰阶段：由积极抛砖型 Bosco 率先切入第 1 条议纲并向全组抛球'
      };
    }

    const targetBulletIdx = depthState.targetBulletIdx;
    const isLateStage = depthState.isLateStage;

    // 检查上一位 AI 同学是否在句末点名邀请了另一位同学（用于“让同伴继续”场景）
    let peerAskedPeer = null;
    if (passTurn && lastTurn && lastTurn.role === 'peer' && lastTurn.text) {
      const lastSig = detectPartASignals(lastTurn.text, paper);
      if (lastSig.addressedPeer && lastSig.addressedPeer !== lastTurn.peerId) {
        peerAskedPeer = lastSig.addressedPeer;
      }
    }

    const scores = { bosco: 0, chloe: 0, jason: 0 };
    const reasons = { bosco: '', chloe: '', jason: '' };

    // 1. 考生明确点名（最高优先级）
    if (sig.addressedPeer && scores[sig.addressedPeer] !== undefined) {
      scores[sig.addressedPeer] += 100;
      const pName = (DSE_PEERS.find(p => p.id === sig.addressedPeer) || {}).name || sig.addressedPeer;
      reasons[sig.addressedPeer] = `你在发言中直接点名或提问了 ${pName}，考场礼仪上由 ${pName} 单独承接回应`;
    } else if (peerAskedPeer && scores[peerAskedPeer] !== undefined) {
      scores[peerAskedPeer] += 80;
      const pName = (DSE_PEERS.find(p => p.id === peerAskedPeer) || {}).name || peerAskedPeer;
      reasons[peerAskedPeer] = `上一位同学在讨论中邀请了 ${pName}，由 ${pName} 顺势接力发言`;
    }

    // 2. 真实考场轮流公平性与防连续霸麦规则
    const maxPeerCnt = Math.max(counts.bosco, counts.chloe, counts.jason);
    ['bosco', 'chloe', 'jason'].forEach(pid => {
      if (pid === lastPeerId) {
        scores[pid] -= (groupStyle === 'domineering' && pid === 'bosco' && !sig.isHandoffOnly && !passTurn) ? 1.8 : 5.5;
      }
      if (counts[pid] === 0) {
        if (pid === 'jason') {
          scores[pid] += (counts.bosco >= 1 && counts.chloe >= 1) ? 3.8 : 0.3;
        } else if (pid === 'chloe') {
          scores[pid] += 3.4;
        } else {
          scores[pid] += 3.2;
        }
      } else {
        scores[pid] += (maxPeerCnt - counts[pid]) * 1.35;
      }
    });

    // 3. 根据考生说话内容语义倾向动态匹配最合理的同学
    if (!sig.addressedPeer && !passTurn) {
      if (sig.hasAnalyticalCue) {
        scores.chloe += (groupStyle === 'top' ? 3.3 : 2.9);
        if (!reasons.chloe) reasons.chloe = '你谈到了规则可行性/成本或潜在隐忧，由冷静分析型 Chloe 切入权衡讨论';
      }
      if (sig.hasProactiveCue) {
        scores.bosco += 2.6;
        if (!reasons.bosco) reasons.bosco = '你提出了推进方向或行动方案，由活跃推进型 Bosco 顺势延伸议程';
      }
      if ((sig.hasEmpatheticCue || (sig.wordCount > 0 && sig.wordCount < 16 && !sig.isHandoffOnly)) && (counts.chloe >= 1 || sig.hasEmpatheticCue)) {
        scores.jason += (counts.chloe >= 1 ? 2.7 : 1.1);
        if (!reasons.jason && counts.chloe >= 1) reasons.jason = '你从学生实际感受或温和折中角度切入，鼓励慢热型 Jason 接话呼应';
      }
      if (sig.isHandoffOnly) {
        if (counts.chloe === 0 && lastPeerId !== 'chloe') {
          scores.chloe += 2.2;
          reasons.chloe = '你主动把话语权交给组员，由尚未发言的 Chloe 接棒展开讨论';
        } else if (counts.jason === 0 && lastPeerId !== 'jason') {
          scores.jason += 2.4;
          reasons.jason = '你把发言权交给组员，由尚未发言的 Jason 顺势分享看法';
        }
      }
    }

    // 4. 压迫组 / 冲星组 / 讨论后期微调
    if (groupStyle === 'domineering' && !sig.addressedPeer && lastPeerId !== 'bosco') {
      scores.bosco += 1.3;
    }
    if (groupStyle === 'top' && !sig.addressedPeer && lastPeerId !== 'chloe' && counts.chloe <= counts.bosco) {
      scores.chloe += 0.6;
    }
    if (isLateStage && !sig.addressedPeer) {
      if (lastPeerId !== 'chloe') scores.chloe += 1.1;
      else if (lastPeerId !== 'bosco') scores.bosco += 1.0;
    }

    const ordered = ['chloe', 'bosco', 'jason'].sort((a, b) => scores[b] - scores[a]);
    const winnerId = ordered[0];
    const winner = DSE_PEERS.find(p => p.id === winnerId) || DSE_PEERS[1];
    const modeAction = depthState.stayOnCurrentBullet ? '继续深挖' : '稳步推进';
    const defaultReason = counts[winnerId] === 0
      ? `按真实考场四人轮流节奏，由本轮尚未发言的 ${winner.name}（${winner.zhTag}）接棒${modeAction} Bullet ${targetBulletIdx + 1}`
      : `结合刚才讨论深度与考场轮流节奏，由 ${winner.name}（${winner.zhTag}）承接并${modeAction} Bullet ${targetBulletIdx + 1}`;

    return {
      peer: winner,
      sig,
      counts,
      lastPeerId,
      targetBulletIdx,
      stayOnCurrentBullet: depthState.stayOnCurrentBullet,
      advanceMode: depthState.advanceMode,
      nextActive: depthState.nextActive,
      nextCovered: depthState.nextCovered,
      depthState,
      isOpening: false,
      isLateStage,
      reasonZh: reasons[winnerId] || defaultReason
    };
  }


  Object.assign(_NS, { generateCustomPaper, stripTrailingHandoffQuestion, scoreBulletRelevance, detectCoveredBulletsFromText, detectBulletFocusFromText, detectPartASignals, extractStimulusHook, formatBulletForSpeech, analyzeBulletDepths, selectNextPartASpeaker });
})(window);
