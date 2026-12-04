/**
 * HKDSE Paper 4 官方评核标准、考生人设、试卷库与本地存储基础层
 */
(function (global) {
  'use strict';

  const STORAGE_DSE_DRILL_HISTORY = 'weixue_dse_drill_history_v3';
  const STORAGE_DSE_MOCK_HISTORY = 'weixue_dse_mock_history_v3';
  const STORAGE_DSE_CUSTOM_PAPERS = 'weixue_dse_custom_papers_v3';
  const STORAGE_DSE_PREP_NOTES = 'weixue_dse_prep_notes_v3';
  const STORAGE_DSE_DRILL_PROGRESS = 'weixue_dse_drill_progress_v2';

  /* ==================== 1. HKEAA 官方四大评核维度与 0–7 级严格评分标准 ==================== */
  // 严格对标 HKEAA《HKDSE Paper 4 Assessment Guidelines》(0–7 整数等级，含 Band 2 限时产出上限规则)
  const HKEAA_DOMAINS = [
    {
      key: 'pronunciation',
      en: 'Pronunciation & delivery',
      zh: '发音与表达',
      color: '#2563eb',
      bg: '#eff6ff',
      desc: '声量投射、元音辅音与连音清晰度、自然语流与停顿控制、高级语调运用'
    },
    {
      key: 'communication',
      en: 'Communication strategies',
      zh: '沟通策略',
      color: '#0891b2',
      bg: '#ecfeff',
      desc: '得体肢体与眼神交流，及发起、维持、回应、追问小组互动的策略广度与熟练度'
    },
    {
      key: 'vocabulary',
      en: 'Vocabulary & language patterns',
      zh: '词汇与句型',
      color: '#7c3aed',
      bg: '#f5f3ff',
      desc: '词汇广度与语境准确度、多样化且准确的语法句式、即时重述(rephrase)及自我修正能力'
    },
    {
      key: 'ideas',
      en: 'Ideas & organization',
      zh: '观点与组织',
      color: '#059669',
      bg: '#ecfdf5',
      desc: '切题观点的广度与细节深度、条理衔接与扩展阐述、敏捷回应提问并自然延展对话'
    }
  ];

  const HKEAA_OFFICIAL_BANDS = {
    7: {
      rule: '',
      pronunciation: 'Projects voice appropriately; pronounces all sounds, clusters & words clearly and accurately; speaks fluently and naturally with very little hesitation; uses sophisticated intonation.',
      communication: 'Uses appropriate body language; uses full range of interactional strategies skilfully to initiate, maintain and respond.',
      vocabulary: 'Uses an impressive range of accurate vocabulary; uses varied & highly accurate language patterns; rephrases skilfully.',
      ideas: 'Expresses an impressive range of well-developed complex ideas clearly and fluently; gives impressive amount of detail; consistently responds effectively, sustaining and extending effortlessly.'
    },
    6: {
      rule: '',
      pronunciation: 'Projects voice appropriately; pronounces all sounds clearly; speaks fluently with occasional hesitation; uses suitable intonation.',
      communication: 'Uses appropriate body language; uses full range of interactional strategies effectively to initiate, maintain and respond.',
      vocabulary: 'Uses a wide range of accurate vocabulary; uses varied & accurate language patterns with only minor slips; rephrases effectively.',
      ideas: 'Expresses a wide range of well-developed relevant ideas clearly; gives plenty of detail; responds appropriately, sustaining and extending well.'
    },
    5: {
      rule: '',
      pronunciation: 'Projects voice appropriately; pronounces almost all sounds clearly; speaks fluently with occasional hesitation; uses appropriate intonation.',
      communication: 'Uses appropriate body language; uses wide range of interactional strategies to initiate, maintain and respond.',
      vocabulary: 'Uses varied and generally appropriate vocabulary; uses generally accurate & appropriate language patterns; self-corrects effectively.',
      ideas: 'Expresses a range of relevant ideas, most well-developed & clearly linked; expands appropriately; responds & sustains well and sometimes extends.'
    },
    4: {
      rule: '',
      pronunciation: 'Projects voice satisfactorily most of the time; pronounces most sounds clearly; some hesitation in longer utterances; sufficient intonation to convey meaning.',
      communication: 'Uses some appropriate body language; uses range of appropriate interactional strategies to initiate, maintain & respond.',
      vocabulary: 'Uses generally appropriate vocabulary; uses generally accurate language patterns (errors do not impede); self-corrects when careful or asked.',
      ideas: 'Expresses some relevant ideas clearly, most developed & linked; elaborates most contributions; responds appropriately, sustains most & extends some.'
    },
    3: {
      rule: '',
      pronunciation: 'Does not project voice effectively; pronounces simple sounds clearly but has problems with clusters; less common words misunderstood without context; pacing/intonation acceptable for supportive listener.',
      communication: 'Uses some appropriate body language; uses simple interactional strategies, mainly using formulaic expressions.',
      vocabulary: 'Uses simple vocabulary usually appropriate; uses simple language patterns sometimes accurately; attempts to self-correct inconsistently.',
      ideas: 'Expresses some relevant ideas clearly (may be linked); responds appropriately to simple questions and may expand if asked.'
    },
    2: {
      rule: 'PRODUCTION MAY BE TOO LIMITED TO ALLOW ACCURATE AWARDING OF HIGHER MARKS.',
      pronunciation: 'Does not project voice effectively; pronounces simple sounds/some clusters understandably most of the time; pacing/intonation ok for familiar stretches.',
      communication: 'Uses restricted body language even when prompted; uses simple formulaic expressions mainly in response to others.',
      vocabulary: 'Uses limited familiar vocabulary (often from context); uses very basic patterns in brief exchanges; errors may impede; unable to self-correct.',
      ideas: 'Attempts to express simple relevant ideas sometimes successfully; brief expansion when encouraged; contributes when prompted.'
    },
    1: {
      rule: '',
      pronunciation: 'Does not project voice effectively (likely to be a problem); pronounces some common words clearly; hesitant speech (likely to be a problem).',
      communication: 'Uses restricted body language; uses narrowly-restricted formulaic expressions only in response to others.',
      vocabulary: 'Uses narrow simple vocabulary; uses narrow simple patterns in short/rehearsed utterances; errors often impede communication.',
      ideas: 'Occasionally expresses brief relevant ideas (even if unclearly); responds briefly when prompted.'
    },
    0: {
      rule: '',
      pronunciation: 'Produces no comprehensible English speech.',
      communication: 'Uses no interactional strategies.',
      vocabulary: 'Produces no recognizable English words or sequences.',
      ideas: 'Produces no relevant material.'
    }
  };

  const HKEAA_RUBRIC_PROMPT_SUMMARY = [
    '严格依据香港考评局 HKDSE Paper 4 Assessment Guidelines (0–7 整数级制) 评分，每个维度只能给 0、1、2、3、4、5、6、7 的整数：',
    '• 关键硬性规则：若考生英文有效产出极有限（例如 Part A 总词数 < 20 词或仅只言片语/无法判断更高水平），触发 Band 2 上限规则 "PRODUCTION MAY BE TOO LIMITED TO ALLOW ACCURATE AWARDING OF HIGHER MARKS"，各维度最高不得超过 2 分；若无任何有效英文内容则判 0 分。',
    '• Band 7: All sounds/clusters accurate, fluent w/ very little hesitation, sophisticated intonation; full range of strategies skilfully; impressive vocab & patterns, rephrases skilfully; impressive well-developed complex ideas & detail effortlessly.',
    '• Band 6: All sounds clear, occasional hesitation, suitable intonation; full range effectively; wide accurate vocab & varied accurate patterns w/ minor slips, rephrases effectively; wide well-developed ideas in detail, sustains & extends.',
    '• Band 5: Almost all sounds clear, appropriate intonation; wide range to initiate/maintain/respond; varied generally appropriate vocab/patterns, self-corrects effectively; range of relevant ideas mostly developed/linked, responds & sustains well.',
    '• Band 4: Most sounds clear, some hesitation in longer utterances; some body language + range of strategies; generally appropriate vocab/patterns (errors do not impede), self-corrects when careful/asked; some relevant clear ideas elaborated & mostly sustained.',
    '• Band 3: Problems w/ clusters, less common words need context; simple formulaic strategies; simple vocab & sometimes accurate patterns, inconsistent self-correction; some relevant simple ideas, expands if asked.',
    '• Band 2: Limited familiar vocab, very basic patterns in brief exchanges, errors may impede, unable to self-correct; brief ideas when encouraged (limited production ceiling).',
    '• Band 1: Some common words only, hesitant speech likely problem; narrowly-restricted formulaic responses only; rehearsed short utterances; brief prompted responses only.',
    '• Band 0: No comprehensible English speech / no interactional strategies / no recognizable English words / no relevant material.'
  ].join('\n');

  const BAND_ANCHORS = {
    7: 'Band 7 · 近乎母语级自然流利与精密语调，技巧纯熟地主导对话，词汇丰富且能巧妙重述(rephrase)，论点深广且毫不费力地延展（Level 5**）',
    6: 'Band 6 · 发音清晰、偶有极少停顿，能有效运用全套互动策略，词汇句式宽广准确（仅极微瑕疵），能充分细节展开并延展讨论（Level 5*）',
    5: 'Band 5 · 绝大部分音节清晰，具广泛沟通策略主动发起/维持/回应，词汇得体且能有效自我修正，观点连贯展开良好（Level 5）',
    4: 'Band 4 · 多数音节清楚（长句略有停顿），能运用适当互动策略，错误不碍沟通且可谨慎自纠，能就主要论点适当阐发（Level 4）',
    3: 'Band 3 · 复辅音及冷门词易受影响，主要靠套语维持基本互动，句式简单有时正确、自纠不稳定，经提问才偶作简短拓展（Level 3）',
    2: 'Band 2 · 语言产出受限上限(PRODUCTION MAY BE TOO LIMITED...)：多依赖上下文常用词与极简句型，错误常妨碍理解，难以自纠（Level 2）',
    1: 'Band 1 · 仅能零星说出常见词与背诵短句，停顿严重且完全依赖狭窄套语被动回应（Level 1）',
    0: 'Band 0 · 未产出可理解英语口语、无沟通策略或完全不切题（Unclassified）'
  };

  function scoreTotalToDseLevel(totalOutOf28) {
    const t = Number(totalOutOf28) || 0;
    if (t >= 25) return 'Level 5**';
    if (t >= 22) return 'Level 5*';
    if (t >= 18) return 'Level 5';
    if (t >= 14) return 'Level 4';
    if (t >= 10) return 'Level 3';
    if (t >= 6) return 'Level 2';
    if (t >= 2) return 'Level 1';
    return 'Unclassified';
  }

  /* ==================== 2. HKDSE Part B 八大官方常考题型精讲体系 ==================== */
  const PART_B_TYPES = [
    {
      id: 'opinion',
      name: '立场观点型',
      en: 'Opinion / Value Judgement',
      freq: '极高频 · 32%',
      badgeColor: '#2563eb',
      formula: ['0–10s 直接亮明鲜明立场（避免“Yes/No”单字结束）', '10–45s 核心理由 + 香港中学/社会真实场景例证 + 一句让步对比', '45–60s 一句话回扣立场自然收束'],
      starters: [
        'I firmly believe that ... as it directly shapes...',
        'Personally, I take the view that ... rather than simply...',
        'Admittedly, some worry about ..., yet on balance ...'
      ],
      pitfall: '切忌用“Thank you for your wonderful question”这类模板开场，考官更看重前 5 秒直接破题。'
    },
    {
      id: 'preference',
      name: '二选一偏好型',
      en: 'Preference / Choice',
      freq: '高频 · 18%',
      badgeColor: '#7c3aed',
      formula: ['0–10s 明确选定 A 或 B（也可提有条件结合，但主次必须分明）', '10–45s 围绕两项核心对比维度（效率/社交/成本）说明胜出原因', '45–60s 点出另一种选择在何种情境下适用作平衡收尾'],
      starters: [
        'Between the two options, I would definitely lean towards ...',
        'While ... has its own charm, ... stands out in terms of...',
        'From a student’s practical perspective, ... outweighs ...'
      ],
      pitfall: '不要两边各打五十大板却不给偏好，务必给出清晰对比基准（cost, focus, convenience）。'
    },
    {
      id: 'suggestion',
      name: '建议对策型',
      en: 'Suggestions / Solutions',
      freq: '高频 · 16%',
      badgeColor: '#059669',
      formula: ['0–10s 点出问题本质并提出“1+1”精准切入方向', '10–45s 分对象给 2 条落地措施（e.g. 学生会 / 校方 / 政府层面）+ 预期效果', '45–60s 强调可持续执行力作结'],
      starters: [
        'To tackle this issue effectively, I’d propose a two-pronged approach...',
        'First and foremost, schools could launch ... so that...',
        'Complementing that, ... would make the initiative far more sustainable.'
      ],
      pitfall: '忌空喊口号（如“educate students”），应具体到可落地做法（如 mentorship scheme / House competition）。'
    },
    {
      id: 'pros_cons',
      name: '利弊权衡型',
      en: 'Advantages & Disadvantages',
      freq: '常见 · 11%',
      badgeColor: '#0891b2',
      formula: ['0–10s 概括“双刃剑”本质及个人总体倾向', '10–45s 一句点透最大益处 + 重点剖析主要隐忧（附具体例子）', '45–60s 提出扬长避短的关键条件'],
      starters: [
        'Every coin has two sides, and ... is no exception—though the risks deserve attention.',
        'On the upside, ... clearly offers ...; however, a less obvious drawback is...',
        'Therefore, setting clear boundaries is key to maximizing its benefits.'
      ],
      pitfall: '不能只讲优点漏了题目问的弊端（或反之），否则 Ideas 维度将被扣分。'
    },
    {
      id: 'causal',
      name: '因果分析型',
      en: 'Causal Analysis (Why)',
      freq: '常见 · 9%',
      badgeColor: '#d97706',
      formula: ['0–10s 点明现象背后“内因+外因”或“短期+结构原因”', '10–45s 深入剖析 2 个深层动因，尽量扣紧香港高压学业/城市节奏语境', '45–60s 简短点出该趋势折射的社会心理'],
      starters: [
        'This growing trend stems largely from two interconnected factors.',
        'In a fast-paced city like Hong Kong, ... puts immense pressure on...',
        'Beyond practical convenience, social media amplification also fuels...'
      ],
      pitfall: '不要只停留在表层理由，尝试用 result from / driven by / compounded by 展示因果逻辑链。'
    },
    {
      id: 'prediction',
      name: '预测推演型',
      en: 'Future Prediction',
      freq: '中频 · 6%',
      badgeColor: '#e11d48',
      formula: ['0–10s 给出大方向预判（演进式取代 vs 并存融合）', '10–45s 用科技/人口/Z世代习惯支撑 2 条具体未来变化场景', '45–60s 用一句冷静客观的展望结语收束'],
      starters: [
        'Looking five to ten years ahead, I anticipate a gradual shift towards...',
        'Rather than disappearing entirely, traditional ... will likely evolve into...',
        'Of course, much will depend on how regulations keep pace.'
      ],
      pitfall: '避免纯猜想而无依据，必须使用 will likely / is bound to / may gradually 等精准预测情态表达。'
    },
    {
      id: 'policy',
      name: '政策决策型',
      en: 'Role / Policy Decision',
      freq: '中频 · 4%',
      badgeColor: '#4f46e5',
      formula: ['0–10s 迅速代入角色（校长/学会主席）亮明优先政策', '10–45s 说明这项决策如何回应学生核心痛点 + 如何保障公平/预算', '45–60s 描述实施一学期后的理想校园变化'],
      starters: [
        'If I had the authority as chairperson, my top priority would be to...',
        'Instead of imposing rigid bans, I would introduce an incentive-based policy...',
        'Over a single school term, this change would foster a much healthier...'
      ],
      pitfall: '需紧扣“你拥有决策权”的假设语气（If I were..., I would...），体现虚拟条件句准确性。'
    },
    {
      id: 'experience',
      name: '个人经历型',
      en: 'Personal Reflection',
      freq: '中频 · 4%',
      badgeColor: '#0d9488',
      formula: ['0–10s 快速点出一次真实或典型的个人经历场景（时间/事件）', '10–45s 用生动细节交代经过 + 从中获得的启发或态度转变', '45–60s 升华至该经历对今天看法的意义'],
      starters: [
        'Yes, an experience back in Form Four left a lasting impression on me.',
        'At first I felt quite hesitant; however, seeing how ... changed my view completely.',
        'That moment taught me something textbooks rarely convey:...'
      ],
      pitfall: '勿流于流水账叙事，40% 篇幅要留给 reflection（感悟与收获），扣紧 DSE 高阶思辨要求。'
    }
  ];

  /* ==================== 3. 三位高度拟真 AI 同场考生设定 (Part A 四人研讨组) ==================== */
  const DSE_PEERS = [
    {
      id: 'bosco',
      candidateCode: 'Candidate B',
      name: 'Bosco',
      zhTag: '活跃抛砖型',
      trait: '反应快、观点直接，在压迫组设定下容易抢话或跳题，需要你礼貌衔接或控场',
      avatarColor: '#3b82f6',
      avatarBg: '#dbeafe',
      avatar: 'assets/avatars/peer_bosco.jpg',
      initials: 'B',
      voicePersona: 'bosco'
    },
    {
      id: 'chloe',
      candidateCode: 'Candidate C',
      name: 'Chloe',
      zhTag: '冷静分析型',
      trait: '擅长紧扣校情预算、规则漏洞追问可行性，也会适时向组员抛出反问',
      avatarColor: '#8b5cf6',
      avatarBg: '#ede9fe',
      avatar: 'assets/avatars/peer_chloe.jpg',
      initials: 'C',
      voicePersona: 'chloe'
    },
    {
      id: 'jason',
      candidateCode: 'Candidate D',
      name: 'Jason',
      zhTag: '内向慢热型',
      trait: '常安静倾听、发言较短，若你能点名邀请（"Jason, what do you think?"）可拿下 Communication 高分',
      avatarColor: '#10b981',
      avatarBg: '#d1fae5',
      avatar: 'assets/avatars/peer_jason.jpg',
      initials: 'J',
      voicePersona: 'jason'
    }
  ];

  /* ==================== 4. 话题练习语料库 (158) & 历年真题全真模考库 (2012-2025) ==================== */
  const DSE_PAPERS = Array.isArray(global.DSE_TOPIC_CORPUS) ? global.DSE_TOPIC_CORPUS : [];
  const DSE_PAST_PAPERS = Array.isArray(global.DSE_PAST_PAPERS) ? global.DSE_PAST_PAPERS : [];

  /* ==================== 5. 本地存储管理 ==================== */
  function loadJson(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try {
      global.localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  function loadCustomPapers() {
    const arr = loadJson(STORAGE_DSE_CUSTOM_PAPERS, []);
    return Array.isArray(arr) ? arr : [];
  }

  function saveCustomPaper(paper) {
    const list = loadCustomPapers();
    list.unshift(paper);
    saveJson(STORAGE_DSE_CUSTOM_PAPERS, list.slice(0, 12));
  }

  function getAllPapers() {
    return [...loadCustomPapers(), ...DSE_PAPERS];
  }

  function getPaperById(id) {
    return getAllPapers().find(p => p.id === id)
      || DSE_PAST_PAPERS.find(p => p.id === id)
      || DSE_PAPERS[0]
      || DSE_PAST_PAPERS[0]
      || null;
  }

  function getAllMockPapers() {
    return DSE_PAST_PAPERS.slice();
  }

  function getMockPaperById(id) {
    return DSE_PAST_PAPERS.find(p => p.id === id) || DSE_PAST_PAPERS[0] || null;
  }

  function getAllPartBDrills() {
    const out = [];
    getAllPapers().forEach(paper => {
      const shortCode = String(paper.code || '').replace(/^DSE Paper 4\s*·\s*/i, '');
      (paper.partBQuestions || []).forEach((q, qIdx) => {
        out.push({
          ...q,
          paperId: paper.id,
          qIdx,
          paperCode: shortCode,
          category: paper.category,
          difficulty: paper.difficulty,
          paperTitleZh: paper.titleZh
        });
      });
    });
    return out;
  }

  function loadPrepNote(paperId) {
    const map = loadJson(STORAGE_DSE_PREP_NOTES, {});
    return (map && map[paperId]) || '';
  }

  function savePrepNote(paperId, txt) {
    const map = loadJson(STORAGE_DSE_PREP_NOTES, {});
    map[paperId] = String(txt || '');
    saveJson(STORAGE_DSE_PREP_NOTES, map);
  }

  function loadDrillProgress() {
    const saved = loadJson(STORAGE_DSE_DRILL_PROGRESS, null);
    if (saved && typeof saved === 'object') return saved;
    return {};
  }

  function getDrillState(key) {
    const map = loadDrillProgress();
    return (key && map[key]) || { status: 'idle' };
  }

  function markDrillProgress(key, status, extra = {}) {
    if (!key) return;
    const map = loadDrillProgress();
    const prev = map[key] || {};
    map[key] = Object.assign({}, prev, extra, { status, updatedAt: Date.now() });
    saveJson(STORAGE_DSE_DRILL_PROGRESS, map);
    return map[key];
  }

  const DEFAULT_DSE_DRILL_HISTORY = [
    {
      id: 'drill_demo_corpus001_pa',
      time: '今天 10:15',
      mode: 'Part A',
      paperId: 'corpus_001',
      paperTitle: '放松与交友',
      dseLevel: 'Level 5',
      total28: 20,
      metrics: { turnCount: 4, wordCount: 136, peerInteractions: 3, bulletsCovered: 4, bulletsTotal: 4 },
      domains: {
        pronunciation: { score: 5, comment: 'Band 5：几乎所有音素清楚自然，语流流畅，仅在长复合句偶有轻微停顿。' },
        communication: { score: 5, comment: 'Band 5：能运用多样化互动策略主动发起、承接 Chloe 与 Bosco 的观点并自然点名过渡。' },
        vocabulary: { score: 5, comment: 'Band 5：自然使用 overwhelmed、escape the stress 等切题搭配，偶有口语小瑕疵能自纠。' },
        ideas: { score: 5, comment: 'Band 5：完整覆盖 4 项议纲要点，多数论点结合港校日程实例充分展开与衔接。' }
      },
      overallSummary: '对标 HKEAA 官方 0–7 量表：四维稳居 Band 5（总分 20/28 -> Level 5）。若在词汇维度进一步做到即兴 rephrase 与复合从句零微瑕，可冲击 Band 6。',
      studentSentences: [
        'Building on Chloe’s point about heavy school homework, I believe taking regular breaks helps students avoid burnout and improve daily study efficiency.',
        'For example, joining relaxing social club activities allows teenagers overwhelmed by tight schedules to make friends and strike a healthy balance. What do you think, Jason?'
      ],
      upgrades: [
        {
          original: 'Taking breaks is good because students are very tired from school homework.',
          upgraded: 'Taking regular breaks is vital because it allows students constantly overwhelmed by hectic school schedules to recharge and stay resilient.',
          note: '融合语料高频词 overwhelmed 与 hectic schedule，从简单句升档为含定语结构的高级表达。'
        }
      ],
      modelTurn: 'Building on Chloe’s point about tight study timetables, engaging in social club activities once a week actually helps us escape academic stress while expanding our social circle. Jason, what healthy break works best for you?'
    },
    {
      id: 'drill_demo_corpus036_pb',
      time: '昨天 20:38',
      mode: 'Part B',
      paperId: 'corpus_036',
      paperTitle: 'Should secondary schools completely ban smartphones during the whole school day?',
      questionType: '政策决策型',
      durationSec: 50,
      wordCount: 102,
      transcript: 'While complete smartphone bans during lessons aim to reduce classroom distractions, I believe a balanced usage policy is much more practical in Hong Kong secondary schools. For example, students rely on phones after school to contact parents and look up study materials. However, locking devices away during formal lessons prevents gaming and improves focus.',
      dseLevel: 'Level 5*',
      total28: 22,
      domains: {
        pronunciation: { score: 6, comment: 'Band 6：声量与语速把控稳定，清晰自然、极少停顿，语调起伏得体。' },
        communication: { score: 6, comment: 'Band 6：零备考下即席切题定调，40–55 秒收尾从容不迫。' },
        vocabulary: { score: 5, comment: 'Band 5：句式变化丰富且贴合政策辩析语境；补强更高阶重述表达可再上一个档次。' },
        ideas: { score: 5, comment: 'Band 5：能辩证衡量学习便利与分心隐忧，提出分层管制替代一刀切。' }
      },
      structureXray: {
        opening: '前 8 秒干脆拒绝“非黑即白”思路，直接抛出有条件的折中管制立场。',
        body: '中段结合课堂查字典便利与课室专注力问题展开两层对比论证。',
        closing: '最后 8 秒回扣校园执行可行性并自然收束。'
      },
      overallSummary: '对标 HKEAA 量表总分 22/28（Level 5*）：表达流利度与互动从容度达 Band 6，词汇与观点延展再添香港实景细节即有望冲刺 5**。',
      upgrades: [
        {
          original: 'Students need phones to message parents after school.',
          upgraded: 'Rather than imposing a blanket prohibition, permitting phones strictly for post-school coordination and supervised learning strikes a far healthier balance.',
          note: '以 blanket prohibition 与 strike a balance 替代平铺叙述，显出政策评估题型所需的成熟度。'
        }
      ],
      sampleScript: 'While completely banning smartphones may sound tempting to curb classroom distractions, I believe a structured classroom-lock rule during lessons works better than an all-day ban. Smartphones have become indispensable tools for checking schedules, contacting parents after tutorial classes, and looking up study resources during breaks. At the same time, teachers can require devices to stay in lockers throughout formal lessons so focus never suffers. All in all, guiding students toward responsible self-discipline prepares us far better for university than strict prohibition alone.'
    }
  ];

  function stripBlobUrlsForStorage(item) {
    if (!item || typeof item !== 'object') return item;
    const clone = { ...item };
    if (Array.isArray(clone.audioClips)) {
      clone.audioClips = clone.audioClips.map(c => c ? { ...c, audioUrl: '' } : c);
    }
    if (Array.isArray(clone.prosodyItems)) {
      clone.prosodyItems = clone.prosodyItems.map(p => p ? { ...p, audioUrl: '' } : p);
    }
    return clone;
  }

  function loadDrillHistory() {
    const raw = loadJson(STORAGE_DSE_DRILL_HISTORY, null);
    if (Array.isArray(raw)) return raw;
    return DEFAULT_DSE_DRILL_HISTORY.slice();
  }

  function saveDrillHistoryItem(item) {
    const list = loadDrillHistory();
    const entry = {
      id: item.id || ('drill_' + Date.now()),
      time: item.time || new Date().toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }),
      ...item
    };
    list.unshift(stripBlobUrlsForStorage(entry));
    saveJson(STORAGE_DSE_DRILL_HISTORY, list.slice(0, 30));
    return entry;
  }

  function deleteDrillHistoryItem(id) {
    const list = loadDrillHistory().filter(item => item.id !== id);
    saveJson(STORAGE_DSE_DRILL_HISTORY, list);
  }

  function loadMockHistory() {
    const list = loadJson(STORAGE_DSE_MOCK_HISTORY, []);
    return Array.isArray(list) ? list : [];
  }

  function saveMockHistoryItem(item) {
    const list = loadMockHistory();
    const entry = {
      id: item.id || ('dse_mock_' + Date.now()),
      time: item.time || new Date().toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }),
      ...item
    };
    list.unshift(stripBlobUrlsForStorage(entry));
    saveJson(STORAGE_DSE_MOCK_HISTORY, list.slice(0, 20));
    return entry;
  }

  function deleteMockHistoryItem(id) {
    const list = loadMockHistory().filter(item => item.id !== id);
    saveJson(STORAGE_DSE_MOCK_HISTORY, list);
  }

  /* ==================== 6. 统一 HKDSE Paper 4 官方考生标准 & AI 联通检查 ==================== */
  // 真实 HKDSE Paper 4 考场统一按香港考评局官方《DSE口语评分标准》0–7 整数等级制评核，面向即将参考 HKDSE 的考生，不随体系或年级调整评分标准
  function getGradeContext() {
    return {
      grade: 'HKDSE 应考考生',
      std: {
        tier: 'hkdse_official',
        shortLabel: 'HKDSE Paper 4 官方 0–7 标准',
        targetLevel: '冲刺 Level 5–5**',
        summaryLine: '严格按香港考评局 HKDSE Paper 4《DSE口语评分标准》0–7 整数等级制评核'
      }
    };
  }

  async function refreshAiStatus(force = true) {
    if (global.AiBridge && typeof global.AiBridge.checkHealth === 'function') {
      try {
        const h = await global.AiBridge.checkHealth(force);
        return Boolean(h && h.online);
      } catch (e) {}
    }
    return false;
  }

  function extractCleanJson(rawText) {
    const txt = String(rawText || '').trim();
    if (!txt) return null;
    try { return JSON.parse(txt); } catch (e) {}
    const cleaned = txt.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
    try { return JSON.parse(cleaned); } catch (e) {}
    const s = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (s !== -1 && end > s) {
      try { return JSON.parse(cleaned.slice(s, end + 1)); } catch (e) {}
    }
    return null;
  }

  async function askAiStructured(prompt, key, parseFn, timeoutMs = 34000) {
    if (!global.AiBridge || typeof global.AiBridge.ask !== 'function') {
      return { ok: false, offline: true };
    }
    try {
      const res = await global.AiBridge.ask({
        role: 'homework',
        prompt,
        conversationKey: key || ('dse_' + Date.now()),
        timeoutMs
      });
      if (res && res.ok && res.reply) {
        const parsed = extractCleanJson(res.reply);
        if (parsed && (!parseFn || parseFn(parsed))) {
          return { ok: true, aiLive: true, ...parsed };
        }
      }
      return { ok: false, offline: Boolean(res && res.offline) };
    } catch (e) {
      return { ok: false, offline: true };
    }
  }

  async function callDseAi({ action, payload = {}, fallbackPrompt = '', convKey = '', parseFn = null, timeoutMs = 34000 }) {
    const ctx = getGradeContext();
    if (global.AiBridge && typeof global.AiBridge.callDseSpeaking === 'function') {
      try {
        const res = await global.AiBridge.callDseSpeaking({
          action,
          gradeLevel: ctx.grade,
          ...payload,
          conversationKey: convKey || `dse_${action}_${Date.now()}`,
          timeoutMs
        });
        if (res && res.ok && (!parseFn || parseFn(res))) {
          return { ok: true, aiLive: true, ...res };
        }
        if (res && res.offline) {
          return { ok: false, offline: true };
        }
      } catch (e) {}
    }
    if (fallbackPrompt) {
      return askAiStructured(fallbackPrompt, convKey, parseFn, timeoutMs);
    }
    return { ok: false, offline: true };
  }

  function extractCleanEnglishText(raw) {
    return String(raw || '')
      .replace(/[\[\(（【][^\]\)）】]{1,24}[\]\)）】]/g, ' ')
      .replace(/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  global.DseEngine = Object.assign(global.DseEngine || {}, {
    HKEAA_DOMAINS,
    HKEAA_OFFICIAL_BANDS,
    HKEAA_RUBRIC_PROMPT_SUMMARY,
    BAND_ANCHORS,
    PART_B_TYPES,
    DSE_PEERS,
    DSE_PAPERS,
    DSE_PAST_PAPERS,
    scoreTotalToDseLevel,
    getAllPapers,
    getPaperById,
    getAllMockPapers,
    getMockPaperById,
    getAllPartBDrills,
    loadPrepNote,
    savePrepNote,
    loadDrillProgress,
    getDrillState,
    markDrillProgress,
    loadDrillHistory,
    saveDrillHistoryItem,
    deleteDrillHistoryItem,
    loadMockHistory,
    saveMockHistoryItem,
    deleteMockHistoryItem,
    getGradeContext,
    refreshAiStatus,
    saveCustomPaper,
    callDseAi,
    extractCleanEnglishText
  });
})(window);
