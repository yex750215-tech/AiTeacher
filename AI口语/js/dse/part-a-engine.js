/**
 * HKDSE Paper 4 AI 定制拟卷 & Part A 四人小组互动调度引擎
 */
(function (global) {
  'use strict';
  const D = global.DseEngine;
  const DSE_PEERS = D.DSE_PEERS;
  const callDseAi = (...a) => D.callDseAi(...a);
  const getGradeContext = (...a) => D.getGradeContext(...a);
  const saveCustomPaper = (...a) => D.saveCustomPaper(...a);
  const extractCleanEnglishText = (...a) => D.extractCleanEnglishText(...a);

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

  /* ==================== 8. Part A 四人小组互动推进器 (真实考场顺序 + 内容驱动单人选角) ==================== */
  function detectCoveredBulletsFromText(text, paper, existingCovered = []) {
    const out = new Set(Array.isArray(existingCovered) ? existingCovered : []);
    const bullets = (paper && Array.isArray(paper.partABullets)) ? paper.partABullets : [];
    const en = extractCleanEnglishText(text).toLowerCase();
    if (!en || !bullets.length) return Array.from(out);

    const stopWords = new Set([
      'about', 'people', 'might', 'other', 'others', 'things', 'think', 'important',
      'whether', 'which', 'what', 'should', 'could', 'would', 'there', 'their', 'these',
      'those', 'being', 'having', 'using', 'hong', 'kong', 'students', 'school', 'schools',
      'issue', 'topic', 'anything', 'else', 'discuss', 'group', 'members', 'public', 'place',
      'places', 'taking', 'photo', 'photos', 'need', 'needs', 'have', 'like'
    ]);
    // 排除试卷主干高频词，避免仅仅提到“拍照/公共场所”就误判命中所有议纲
    const titleWords = String((paper && paper.partATaskPrompt) || '').toLowerCase().match(/[a-z]{4,}/g) || [];
    titleWords.forEach(w => stopWords.add(w));

    bullets.forEach((b, idx) => {
      const bLow = String(b || '').toLowerCase();
      if (idx === 3 || /anything else/i.test(bLow)) {
        if (/(anything else|is there anything|another important point|one more point|to wrap up|to sum up|in conclusion|group consensus)/i.test(en)) {
          out.add(idx);
        }
        return;
      }
      const tokens = (bLow.match(/[a-z]{4,}/g) || []).filter(w => !stopWords.has(w));
      let hits = 0;
      tokens.forEach(tok => {
        const stem = tok.slice(0, Math.max(4, tok.length - 1));
        if (en.includes(tok) || en.includes(stem)) hits += 1;
      });
      // 常见 HKDSE 议纲同义触发
      if (/why|reason|dislike|concern|problem|drawback|disadvantage/i.test(bLow) &&
          /(because|reason|problem|privacy|safety|traffic|noise|annoy|disturb|crowd|stress|risk|concern|worry|drawback)/i.test(en)) {
        hits += 1;
      }
      if (/place|popular|example|where|spot|landmark|attraction/i.test(bLow) && !/rule|law|ban|policy|need/i.test(bLow) &&
          /(victoria|harbour|peak|mong kok|tsim sha tsui|west kowloon|choi hung|quarry bay|monster building|disneyland|ocean park|stanley|central|causeway|library|spot|landmark|popular)/i.test(en)) {
        hits += 1;
      }
      if (/rule|law|measure|way|solution|suggest|how|need|encourage|plan|activity|promote/i.test(bLow) &&
          /(rule|rules|law|laws|ban|bans|fine|fines|sign|signage|guideline|guidelines|policy|policies|campaign|encourage|suggest|measure|poster|educate|trial|mentor|activity|organize)/i.test(en)) {
        hits += 1;
      }
      if (/benefit|advantage|positive|pros|good/i.test(bLow) &&
          /(benefit|help|improve|convenient|relax|memory|promote|tourism|economy|good|positive|useful)/i.test(en)) {
        hits += 1;
      }
      if (hits >= 1) out.add(idx);
    });

    return Array.from(out).sort((a, b) => a - b);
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

  function selectNextPartASpeaker({ paper, groupStyle = 'balanced', turnHistory = [], studentTurn = '', coveredBullets = [], remainingSec = null, passTurn = false }) {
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

    const bullets = (paper && Array.isArray(paper.partABullets)) ? paper.partABullets : [];
    const nextCovered = detectCoveredBulletsFromText(studentTurn, paper, coveredBullets);
    let targetBulletIdx = 0;
    for (let i = 0; i < bullets.length; i++) {
      if (!nextCovered.includes(i)) {
        targetBulletIdx = i;
        break;
      }
      if (i === bullets.length - 1) targetBulletIdx = bullets.length - 1;
    }

    const totalPeerTurns = counts.bosco + counts.chloe + counts.jason;
    const isLateStage = (remainingSec !== null && remainingSec <= 95) || (nextCovered.length >= 3 && totalPeerTurns >= 3) || totalPeerTurns >= 5;
    if (isLateStage && bullets.length >= 4) {
      targetBulletIdx = 3;
    }

    if (isOpening) {
      const starter = DSE_PEERS.find(p => p.id === 'bosco');
      return {
        peer: starter,
        sig,
        counts,
        lastPeerId: null,
        targetBulletIdx: 0,
        nextCovered: nextCovered.length ? nextCovered : [0],
        isOpening: true,
        isLateStage: false,
        reasonZh: '开场破冰阶段：由积极抛砖型 Bosco 率先切入第 1 条议纲并向全组抛球'
      };
    }

    // 检查上一位 AI 同学是否在句末点名邀请了另一位同学（用于“暂不插话·听同学继续”场景）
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
        // 除非考生点名或压迫组 Bosco 偶尔抢答反驳，否则不连续让同一位同学连发两次
        scores[pid] -= (groupStyle === 'domineering' && pid === 'bosco' && !sig.isHandoffOnly) ? 1.4 : 5.5;
      }
      if (counts[pid] === 0) {
        if (pid === 'jason') {
          // Jason 内向慢热：B、C 都发过言后大幅提高开口概率；首轮不抢先
          scores[pid] += (counts.bosco >= 1 && counts.chloe >= 1) ? 3.8 : 0.7;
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
        scores.chloe += 2.9;
        if (!reasons.chloe) reasons.chloe = '你谈到了规则可行性/成本或潜在隐忧，由冷静分析型 Chloe 切入权衡讨论';
      }
      if (sig.hasProactiveCue) {
        scores.bosco += 2.6;
        if (!reasons.bosco) reasons.bosco = '你提出了推进方向或行动方案，由活跃推进型 Bosco 顺势延伸议程';
      }
      if (sig.hasEmpatheticCue || (sig.wordCount > 0 && sig.wordCount < 16 && !sig.isHandoffOnly)) {
        scores.jason += 2.7;
        if (!reasons.jason) reasons.jason = '你从学生实际感受或温和折中角度切入，鼓励慢热型 Jason 接话呼应';
      }
      if (sig.isHandoffOnly) {
        // 考生只说“轮到你了/What do you think?”时，严格轮换给未发言过的同学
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
      scores.bosco += 1.1;
    }
    if (isLateStage && !sig.addressedPeer) {
      if (lastPeerId !== 'chloe') scores.chloe += 1.1;
      else if (lastPeerId !== 'bosco') scores.bosco += 1.0;
    }

    const ordered = ['chloe', 'bosco', 'jason'].sort((a, b) => scores[b] - scores[a]);
    const winnerId = ordered[0];
    const winner = DSE_PEERS.find(p => p.id === winnerId) || DSE_PEERS[1];
    const defaultReason = counts[winnerId] === 0
      ? `按真实考场四人轮流节奏，由本轮尚未发言的 ${winner.name}（${winner.zhTag}）接棒推进 Bullet ${targetBulletIdx + 1}`
      : `结合刚才讨论内容与考场轮流节奏，由 ${winner.name}（${winner.zhTag}）承接并推进 Bullet ${targetBulletIdx + 1}`;

    return {
      peer: winner,
      sig,
      counts,
      lastPeerId,
      targetBulletIdx,
      nextCovered,
      isOpening: false,
      isLateStage,
      reasonZh: reasons[winnerId] || defaultReason
    };
  }

  async function stepPartADiscussion({ paper, groupStyle = 'balanced', prepNotes = '', turnHistory = [], studentTurn = '', coveredBullets = [], roundIdx = 0, remainingSec = null, passTurn = false }) {
    const ctx = getGradeContext();
    const routing = selectNextPartASpeaker({
      paper,
      groupStyle,
      turnHistory,
      studentTurn,
      coveredBullets,
      remainingSec,
      passTurn
    });
    const targetPeer = routing.peer;
    const bulletsText = (paper.partABullets || []).map((b, i) => `[Bullet ${i + 1}${routing.nextCovered.includes(i) ? ' 已讨论' : ''}] ${b}`).join('\n');
    const histLines = turnHistory.slice(-8).map(t => `${t.speakerLabel}: ${t.text}`).join('\n');

    const styleDesc = groupStyle === 'domineering'
      ? '压迫抢话组：Bosco(B)语速快且观点强硬、喜欢质疑他人；Chloe(C)坚持理性分析；Jason(D)较内向仅短句切入。但任何时候仍必须遵守一次只有一位同学开口说话！'
      : (groupStyle === 'top'
        ? '冲星尖子组：组员均以 Band 6–7 高阶地道英文探讨深层利弊、资源公平性与资料实证，节奏紧凑有思辨张力。'
        : '均衡友好组：组员轮流合作推进提纲，先简短承接上一位同学再补充自己观点。');

    const turnInstruction = routing.isOpening
      ? `现在是小组开场破冰阶段，请只安排【${targetPeer.candidateCode} · ${targetPeer.name}】说 2 句自然切入 Bullet 1 的英文开场白（请用 Good afternoon, everyone 或 Hi everyone，勿用 Good morning），并礼貌抛球给组员或 Candidate A 接话。`
      : (passTurn
        ? `Candidate A 暂时选择倾听，由下一位同学继续讨论。本次调度器已选定【${targetPeer.candidateCode} · ${targetPeer.name}（${targetPeer.zhTag}）】单独发言（原因：${routing.reasonZh}）。请仅输出这 1 位同学的 2–3 句口语回应，自然承接前一位同学的发言并推进到 Bullet ${routing.targetBulletIdx + 1}。`
        : `考生 Candidate A 刚刚说：「${studentTurn}」\n调度器已根据考生发言内容与真实 DSE 轮流顺序选定由【${targetPeer.candidateCode} · ${targetPeer.name}（${targetPeer.zhTag}）】单独接话（原因：${routing.reasonZh}）。${routing.sig.hasChinese ? '注意：考生刚才说了中文或简短交棒词，请用自然英文礼貌接过话头（切勿直接照抄中文），并围绕当前议纲展开！' : '请针对考生刚才提到的核心观点或细节作出真实口语回应（2~3 句），自然推进讨论！'}`);

    const prompt = [
      `[CHALKBOARD_EVAL] 你正在模拟 HKDSE Paper 4 Part A 四人小组讨论。`,
      `当前试卷：${paper.titleEn}\n背景资料：${paper.stimulusBody}\n讨论提纲：\n${bulletsText}`,
      `小组生态风格：${styleDesc}｜考生定位：即将参加 HKDSE 公开考试的同场考生`,
      prepNotes ? `考生备考笔记关键词：${prepNotes}` : '',
      histLines ? `已有讨论记录：\n${histLines}` : '',
      turnInstruction,
      routing.isLateStage ? '提示：当前已进入讨论后半段，请引导小组检查遗漏要点或准备收束达成共识。' : '',
      '【严格铁律】',
      `1. 一次只能有一位同学发言！peerTurns 数组长度必须严格等于 1，且唯一发言者必须是 peerId="${targetPeer.id}"（speakerLabel="${targetPeer.candidateCode} · ${targetPeer.name}"）。`,
      '2. 绝对禁止同时生成两位或多位同学的发言，也不要重复刚刚已经说过话的同学。',
      '仅输出单个合法 JSON 对象（无 Markdown 反引号）：',
      `{"peerTurns":[{"peerId":"${targetPeer.id}","speakerLabel":"${targetPeer.candidateCode} · ${targetPeer.name}","text":"2-3 natural spoken sentences replying directly to the group","zhSummary":"1句简洁中文大意"}],"coveredBullets":[0],"coachTip":"针对考生下一次接话的1句精准DSE实战建议（中文）","suggestedStems":["符合当前语境可直接点用的地道 Part A 接话起手句1","接话起手句2","邀人/推进句3"]}`
    ].filter(Boolean).join('\n');

    const aiRes = await callDseAi({
      action: 'part_a_step',
      payload: {
        paper,
        groupStyle,
        prepNotes,
        turnHistory: turnHistory.slice(-10),
        coveredBullets: routing.nextCovered,
        studentTurn,
        remainingSec,
        passTurn,
        targetPeer: {
          id: targetPeer.id,
          candidateCode: targetPeer.candidateCode,
          name: targetPeer.name,
          zhTag: targetPeer.zhTag,
          reason: routing.reasonZh,
          targetBulletIdx: routing.targetBulletIdx,
          isLateStage: routing.isLateStage
        }
      },
      fallbackPrompt: prompt,
      convKey: 'dse_pa_' + paper.id,
      parseFn: d => d && Array.isArray(d.peerTurns) && d.peerTurns.length,
      timeoutMs: 30000
    });
    if (aiRes.ok) {
      // 强制仅保留 1 位发言者，并确保与调度选角一致
      const rawFirst = aiRes.peerTurns[0];
      const matchedPeer = DSE_PEERS.find(p => p.id === rawFirst.peerId) || targetPeer;
      const enforcedPeer = (routing.sig.addressedPeer && rawFirst.peerId !== targetPeer.id) ? targetPeer : matchedPeer;
      const singleTurn = {
        peerId: enforcedPeer.id,
        speakerLabel: `${enforcedPeer.candidateCode} · ${enforcedPeer.name}`,
        text: rawFirst.text,
        zhSummary: rawFirst.zhSummary || ''
      };
      const mergedCovered = Array.from(new Set([
        ...routing.nextCovered,
        ...(Array.isArray(aiRes.coveredBullets) ? aiRes.coveredBullets : []),
        ...detectCoveredBulletsFromText(singleTurn.text, paper, [])
      ])).sort((a, b) => a - b);

      return {
        ok: true,
        aiLive: true,
        peerTurns: [singleTurn],
        selectedPeerId: enforcedPeer.id,
        routingReason: routing.reasonZh,
        coveredBullets: mergedCovered,
        coachTip: aiRes.coachTip || '建议先肯定刚才队友的某一个细节，再顺势拓展到下一个 Bullet Point。',
        suggestedStems: Array.isArray(aiRes.suggestedStems) ? aiRes.suggestedStems.slice(0, 3) : [
          `Building on ${enforcedPeer.name}’s point, I think...`,
          'I see where you are coming from; however, shouldn’t we consider...?',
          'Jason, we haven’t heard your perspective yet—what do you think?'
        ]
      };
    }

    // ---------- 离线智能情境响应引擎 ----------
    return buildOfflinePartAResponse({ paper, groupStyle, routing, studentTurn, passTurn });
  }

  function extractTopicKeywordPhrase(text, paper) {
    const en = extractCleanEnglishText(text);
    if (!en) return '';
    const words = (en.match(/[a-zA-Z'-]+/g) || []);
    if (words.length < 4) return '';
    // 若包含常见客套/交棒短语则不做逐字引用
    if (/^(what do you think|how about you|your turn|over to you|i agree|yes|no)\b/i.test(en) && words.length <= 6) {
      return '';
    }
    const snippet = en.split(/[.!?]/)[0].trim().slice(0, 54);
    return snippet.length >= 12 ? `your point about "${snippet.toLowerCase()}"` : '';
  }

  function buildOfflinePartAResponse({ paper, groupStyle, routing, studentTurn, passTurn }) {
    const bullets = (paper && Array.isArray(paper.partABullets)) ? paper.partABullets : [];
    const b0 = bullets[0] || 'the main issue';
    const b1 = bullets[1] || 'practical examples and pros and cons';
    const b2 = bullets[2] || 'feasible rules or solutions';
    const nextBullets = new Set(routing.nextCovered || []);
    const peer = routing.peer;
    const sig = routing.sig;
    const stimHook = extractStimulusHook(paper);

    if (routing.isOpening) {
      nextBullets.add(0);
      return {
        ok: true,
        aiLive: false,
        peerTurns: [
          {
            peerId: peer.id,
            speakerLabel: `${peer.candidateCode} · ${peer.name}`,
            text: `Good afternoon, everyone! Let’s kick off our discussion on ${paper.titleEn}. Looking at the first point—${b0.replace(/^(why|how|whether)\s+/i, '')}—I think students and local communities notice the everyday impact right away. Candidate A, what are your initial thoughts on this?`,
            zhSummary: `${peer.name} 率先破冰并切入第 1 条议纲，向你及全组抛出讨论引子。`
          }
        ],
        selectedPeerId: peer.id,
        routingReason: routing.reasonZh,
        coveredBullets: Array.from(nextBullets).sort((a, b) => a - b),
        coachTip: `${peer.name} 已破冰！建议先简短呼应他的开场（Building on ${peer.name}’s point...），再补充一个贴近香港生活的例子。`,
        suggestedStems: [
          `Building on ${peer.name}’s point, I completely agree because in Hong Kong...`,
          `That’s a solid start, ${peer.name}. I’d also add that...`,
          'I see your angle, though from a practical perspective...'
        ]
      };
    }

    const tIdx = routing.targetBulletIdx;
    nextBullets.add(tIdx);
    const refPhrase = extractTopicKeywordPhrase(studentTurn, paper);
    const targetBulletText = bullets[tIdx] || b1;
    const cleanedBullet = targetBulletText.replace(/^other\s+/i, '');

    let replyText = '';
    let zhSummary = '';
    let coachTip = '';
    let stems = [];

    if (sig.isHandoffOnly || passTurn) {
      if (peer.id === 'chloe') {
        replyText = `Sure, I can share my view next! ${stimHook ? `As the passage highlights, ` : ''}when we look closely at ${cleanedBullet}, I think the key challenge is balancing convenience with practical limits like crowding, privacy, or daily routines in Hong Kong. What do the rest of you think—especially regarding ${b2.replace(/^other\s+/i, '')}?`;
        zhSummary = 'Chloe 接过话头，从可行性与现实约束切入并把讨论推向下一议点。';
        coachTip = 'Chloe 已主动承接！你现在可以接着她的“可行性与平衡”角度补充具体香港例子，或点名还较少开口的 Jason。';
      } else if (peer.id === 'jason') {
        replyText = `Oh, thanks for giving me a turn! Personally, looking at ${cleanedBullet}, I think small, realistic habits matter more than overly strict measures—otherwise students or visitors might just feel pressured instead of genuinely caring. Do you think a softer approach could work better?`;
        zhSummary = 'Jason 温和接过发言权，从普通参与者心态提出“柔性引导胜过硬性限制”。';
        coachTip = 'Jason 刚开口表达了温和观点！记得先肯定他（That’s a thoughtful point, Jason...）再推进讨论。';
      } else {
        replyText = groupStyle === 'domineering'
          ? `Alright, let me jump in here! If we look at ${cleanedBullet}, we shouldn’t overthink things—clear guidelines and decisive action are what actually make a difference in Hong Kong. Don’t you agree we need firmer steps right away?`
          : `Happy to chime in! Moving forward to ${cleanedBullet}, I feel a student-friendly or community-led approach could really bring fresh energy here. How do you feel about trying that in Hong Kong?`;
        zhSummary = `${peer.name} 积极接棒推进 Bullet ${tIdx + 1}，呼吁关注行动落地力度。`;
        coachTip = `${peer.name} 把节奏往前推进了，你可以顺势做对比回应，并照顾还没说话的组员。`;
      }
    } else if (peer.id === 'jason') {
      const lead = sig.addressedPeer === 'jason'
        ? `Thanks for asking me, Candidate A! `
        : `I really appreciate ${refPhrase || 'that thoughtful perspective'}, Candidate A. `;
      replyText = `${lead}From an ordinary student’s point of view, when dealing with ${cleanedBullet}, small practical steps feel much less overwhelming than sudden top-down rules. Maybe starting with a small pilot or clearer awareness reminders would get everyone onboard naturally—what do you think?`;
      zhSummary = sig.addressedPeer === 'jason'
        ? 'Jason 响应你的点名邀请，提出“小步试行 + 温和提醒”的务实想法。'
        : 'Jason 顺势呼应你的观点，从学生实际感受出发给出温和折中建议。';
      coachTip = '你与内向组员 Jason 建立了良好互动！接下来可汇总 Chloe/Bosco 的观点进入下一条议纲。';
    } else if (peer.id === 'chloe') {
      const ack = refPhrase ? `I take ${refPhrase}, Candidate A—it highlights an important angle. ` : `That’s a very valid point, Candidate A. `;
      const toneLine = groupStyle === 'top'
        ? `At the same time, looking at ${cleanedBullet}, we have to weigh real-world trade-offs like administrative workload, public fairness, and long-term sustainability.`
        : `Turning to ${cleanedBullet}, I wonder whether practical constraints—such as limited resources or differing habits in Hong Kong—might complicate things unless we set clear priorities.`;
      replyText = `${ack}${toneLine} Wouldn’t a balanced compromise be more realistic here?`;
      zhSummary = 'Chloe 冷静承接你的发言，从成本、公平性与执行约束角度深入分析。';
      coachTip = 'Chloe 提出了现实执行约束，建议你提出折中方案（phased pilot / clear guidelines），或邀请 Jason 补充看法。';
    } else {
      // bosco
      const ack = refPhrase ? `Building on ${refPhrase}, ` : `I see what you mean, Candidate A—`;
      if (groupStyle === 'domineering') {
        replyText = `${ack}honestly I still think we need firmer action when it comes to ${cleanedBullet}! Waiting around with gentle reminders rarely changes habits quickly in a busy city like Hong Kong. Shouldn’t we push for stricter standards straight away?`;
        zhSummary = '【压迫组挑战】Bosco 强势主张更严格标准，等你礼貌调停折中！';
        coachTip = 'Bosco 抛出了较强硬立场！正是展示“礼貌肯定 + 温和提出替代折中方案”高分沟通策略的好时机。';
      } else {
        replyText = `${ack}that connects nicely to ${cleanedBullet}. In Hong Kong’s fast-paced environment, combining clear guidelines with positive incentives could make the idea genuinely practical. Candidate A, which part do you think should come first?`;
        zhSummary = 'Bosco 顺势承接并推动讨论进入下一议纲，抛出优先实施顺序之问。';
        coachTip = routing.isLateStage
          ? '讨论已接近尾声！建议你综合前面几人的看法，做一句清晰的共识总结（To pull our ideas together...）。'
          : 'Bosco 已把讨论往前推进，可结合你的笔记关键词给出具体实例，并适时邀请 Jason 或 Chloe 补充。';
      }
    }

    if (routing.isLateStage) {
      stems = [
        'To pull everyone’s ideas together, we seem to agree on combining...',
        'Before we wrap up, is there anything else important we haven’t covered?',
        `Echoing ${peer.name}’s summary, a balanced pilot plan looks most feasible.`
      ];
    } else {
      const otherPeer = DSE_PEERS.find(p => p.id !== peer.id && routing.counts[p.id] === 0) || DSE_PEERS.find(p => p.id !== peer.id);
      stems = [
        `Building on ${peer.name}’s point about feasibility, I think...`,
        'I see both sides here—perhaps a balanced compromise would be...',
        `${otherPeer ? otherPeer.name : 'Jason'}, we’d love to hear your take on this point—what do you think?`
      ];
    }

    return {
      ok: true,
      aiLive: false,
      peerTurns: [
        {
          peerId: peer.id,
          speakerLabel: `${peer.candidateCode} · ${peer.name}`,
          text: replyText,
          zhSummary
        }
      ],
      selectedPeerId: peer.id,
      routingReason: routing.reasonZh,
      coveredBullets: Array.from(nextBullets).sort((a, b) => a - b),
      coachTip,
      suggestedStems: stems
    };
  }

  Object.assign(D, {
    generateCustomPaper,
    detectCoveredBulletsFromText,
    selectNextPartASpeaker,
    stepPartADiscussion
  });
})(window);
