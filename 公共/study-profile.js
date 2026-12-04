(function (global) {
  'use strict';

  const STORAGE_KEY = 'weixue_user_profile_v1';

  const EXAM_SYSTEMS = [
    {
      id: 'dse',
      name: '香港DSE考试体系',
      shortName: '香港 DSE',
      defaultGrade: '中六',
      grades: ['小一', '小二', '小三', '小四', '小五', '小六', '中一', '中二', '中三', '中四', '中五', '中六']
    },
    {
      id: 'ielts',
      name: '雅思IELTS体系',
      shortName: 'IELTS 雅思',
      defaultGrade: '雅思强化(6.5冲7.0)',
      grades: ['雅思冲刺(7.5+)', '雅思强化(6.5冲7.0)', '雅思基础(5.5冲6.0)', '青少年雅思预备']
    },
    {
      id: 'toefl',
      name: '托福TOEFL体系',
      shortName: 'TOEFL 托福',
      defaultGrade: '托福强化(95冲105)',
      grades: ['托福冲刺(110+)', '托福强化(95冲105)', '托福基础(80冲90)', '小托福(TOEFL Junior)']
    },
    {
      id: 'gaokao',
      name: '内地新高考体系',
      shortName: '新高考',
      defaultGrade: '高三冲刺',
      grades: ['高三冲刺', '高二强化', '高一同步', '初三中考']
    },
    {
      id: 'alevel',
      name: 'IGCSE / A-Level',
      shortName: 'A-Level',
      defaultGrade: 'AS Level',
      grades: ['A2 冲刺', 'AS Level', 'IGCSE Year 11', 'IGCSE Year 10']
    }
  ];

  const DEFAULT_SUBJECTS = [
    { id: 'chinese', name: '语文', edition: '香港DSE文言及白话读本', enabled: true },
    { id: 'english', name: '英语', edition: 'Oxford HKDSE / 雅思高阶', enabled: true },
    { id: 'math', name: '数学', edition: '香港DSE必修与延伸部分', enabled: true },
    { id: 'economics', name: '经济', edition: 'HKDSE 微观与宏观经济学', enabled: true },
    { id: 'geography', name: '地理', edition: 'HKDSE 地球系统与区域研究', enabled: true },
    { id: 'physics', name: '物理', edition: 'HKDSE 力学与电磁学核心', enabled: true },
    { id: 'chemistry', name: '化学', edition: 'HKDSE 物质结构与反应原理', enabled: true },
    { id: 'citizenship', name: '公民与社会发展', edition: 'HKDSE 当代国家与香港社会', enabled: true }
  ];

  const DEFAULT_PROFILE = {
    uid: '#BB932401',
    phone: '135***4896',
    nickname: '威小小',
    gender: '女',
    region: '香港九龙区',
    school: '香港培桥中学',
    examSystem: '香港DSE考试体系',
    grade: '中六',
    term: '上学期(Term1)',
    subjects: DEFAULT_SUBJECTS
  };

  function cloneSafe(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getExamSystemMeta(nameOrId) {
    const raw = String(nameOrId || '').trim();
    return EXAM_SYSTEMS.find(s => s.id === raw || s.name === raw) || EXAM_SYSTEMS[0];
  }

  function getGradesForSystem(examSystemName) {
    return getExamSystemMeta(examSystemName).grades.slice();
  }

  function getDefaultGrade(examSystemName) {
    return getExamSystemMeta(examSystemName).defaultGrade;
  }

  function normalizeGradeForSystem(examSystemName, gradeStr) {
    const sys = getExamSystemMeta(examSystemName);
    const raw = String(gradeStr || '').trim();
    if (!raw) return sys.defaultGrade;
    if (sys.grades.includes(raw)) return raw;
    if (sys.id === 'dse') {
      const m = raw.match(/(小[一二三四五六]|中[一二三四五六])/);
      if (m && sys.grades.includes(m[1])) return m[1];
    }
    return raw;
  }

  function getUserProfile() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneSafe(DEFAULT_PROFILE);
      const parsed = JSON.parse(raw);
      const merged = {
        ...cloneSafe(DEFAULT_PROFILE),
        ...parsed,
        subjects: Array.isArray(parsed.subjects) && parsed.subjects.length
          ? parsed.subjects
          : cloneSafe(DEFAULT_SUBJECTS)
      };
      merged.grade = normalizeGradeForSystem(merged.examSystem, merged.grade);
      return merged;
    } catch (e) {
      return cloneSafe(DEFAULT_PROFILE);
    }
  }

  function saveUserProfile(next) {
    const merged = { ...getUserProfile(), ...next };
    merged.grade = normalizeGradeForSystem(merged.examSystem, merged.grade);
    try {
      global.localStorage && global.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch (e) {}
    return merged;
  }

  function getDseTier(gradeStr) {
    const g = String(gradeStr || '');
    if (/小[一二三四五六1-6]|P[1-6]|小学/i.test(g)) return 'primary';
    if (/中六|冲刺|S6/i.test(g)) return 's6';
    if (/中五|S5/i.test(g)) return 's5';
    if (/中四|S4/i.test(g)) return 's4';
    if (/中一|中二|中三|S[123]|初中/i.test(g)) return 'junior';
    return 's6';
  }

  function getDseWritingStandard(subject, gradeStr) {
    const isEn = subject === 'english';
    const tier = getDseTier(gradeStr);
    const displayGrade = normalizeGradeForSystem('dse', gradeStr) || '中六';

    if (isEn) {
      const enMap = {
        primary: {
          tier: 'primary',
          grade: displayGrade,
          shortLabel: `${displayGrade} · 英语写作启蒙`,
          cardDesc: `${displayGrade}：基础词句、时态与拼写纠错`,
          scaleLabel: '香港小学英文写作标准',
          targetBand: '目标优良（P1–P6 分级达标）',
          radarDims: ['内容完整', '基础语法', '拼写规范', '词汇运用', '语句连贯'],
          summaryLine: `香港${displayGrade}英文写作标准：重在字母拼写规范、主谓一致（be/have/三单）与完整简单句表达`,
          criteriaBullets: [
            '基础语法：正确使用 I/He/She 搭配 am/is/are 与 have/has，养成句首大写和句末标点习惯',
            '词汇拼写：准确拼写日常高频词，避免中式逐字直译（如 very like）与生造副词',
            '句子连贯：能围绕单一主题写出 4–6 句通顺短文，用 and / because 自然串联'
          ]
        },
        junior: {
          tier: 'junior',
          grade: displayGrade,
          shortLabel: `${displayGrade} · 英语写作筑基`,
          cardDesc: `${displayGrade}：基础时态与句法纠错`,
          scaleLabel: '基础达标 / 初中衔接',
          targetBand: '目标 Grade B–A（衔接 DSE Level 3+）',
          radarDims: ['内容切题', '时态主谓', '拼写规范', '基础句型', '连贯自然'],
          summaryLine: 'HKDSE 初中英文标准：重基础语法（三单/一般过去时）、拼写零失误与完整段落意识',
          criteriaBullets: [
            '语法基石：重点排查主谓一致、时态一致性与常见中式直译（如 very like）',
            '篇幅连贯：按时间或逻辑顺序组织段落，能正确运用 and / because / then',
            '词汇准确：掌握初中核心形容词、副词及生动动词搭配，消除拼写低级失误'
          ]
        },
        s4: {
          tier: 's4',
          grade: displayGrade,
          shortLabel: `DSE 中四 · Paper 2 起步`,
          cardDesc: `DSE中四标准：体裁语域与结构入门`,
          scaleLabel: 'DSE Paper 2 (7分制 C/L/O)',
          targetBand: '对标预期 Level 3–4',
          radarDims: ['Content 内容', 'Tone 语域体裁', 'Language 语法', 'Org 结构连贯', 'Lexis 词汇'],
          summaryLine: 'HKDSE 中四 Paper 2 起步标准：审清书信/演讲辞格式与受众语气，确立清晰主题句',
          criteriaBullets: [
            'Content & Format：完整覆盖题目要点，准确把握 Letter / Speech / Article 格式',
            'Language (L)：复合句与从句连接词（although, which, when）运用正确少犯错',
            'Organization (O)：每段具备清晰 Topic Sentence，段落起承转合明确'
          ]
        },
        s5: {
          tier: 's5',
          grade: displayGrade,
          shortLabel: `DSE 中五 · Paper 2 强化`,
          cardDesc: `DSE中五标准：C/L/O 论据拓展与句式升格`,
          scaleLabel: 'DSE Paper 2 (7分制 C/L/O)',
          targetBand: '对标预期 Level 4–5',
          radarDims: ['Content 内容', 'Register 语域', 'Language 语法', 'Organization', 'Lexis 词汇'],
          summaryLine: 'HKDSE 中五 Paper 2 进阶标准：强调论点具体例证展开、分词与倒装句式多样化',
          criteriaBullets: [
            'Content Elaboration：每个论点须有具体校园/社会事例支撑，避免空洞口号',
            'Sentence Variety：熟练混合定语从句、非谓语分词与强调句提升语言档次',
            'Register & Tone：精准区分正式议论、温和倡议与反思口吻'
          ]
        },
        s6: {
          tier: 's6',
          grade: displayGrade,
          shortLabel: `DSE 中六冲刺 · 5** 标尺`,
          cardDesc: `5** 严苛审题与修辞`,
          scaleLabel: 'HKDSE Level 5*–5**',
          targetBand: '考评局 Paper 2 (21分满分制 18+)',
          radarDims: ['Content 内容', 'Tone 语域', 'Language 语法', 'Organization', 'Lexis 词汇'],
          summaryLine: 'HKDSE 中六考场 5** 冲刺标准：考评局 C(7)/L(7)/O(7) 严苛把关，零 Chinglish 与高阶思辨张力',
          criteriaBullets: [
            'Content 6–7分：立意独到且审题精准，能兼顾正反视角（Counter-argument）并自然扣题',
            'Language 6–7分：地道母语搭配与修辞隐喻自如运用，彻底消除中式直译与冠词/介词疏漏',
            'Organization 6–7分：段间递进逻辑严密（Cohesion & Coherence），开头吸睛、结尾升华有力'
          ]
        }
      };
      return enMap[tier] || enMap.s6;
    }

    const zhMap = {
      primary: {
        tier: 'primary',
        grade: displayGrade,
        shortLabel: `${displayGrade} · 中文写作启蒙`,
        cardDesc: `${displayGrade}：写清叙事、标点规范与错字订正`,
        scaleLabel: '香港小学中文写作标准',
        targetBand: '目标良优（P1–P6 写话与记叙衔接）',
        radarDims: ['审题清晰', '语句通顺', '写字规范', '观察细节', '情感真挚'],
        summaryLine: `香港${displayGrade}中文写作标准：重在把一件事写清楚、消灭错别字与拼音替代、写通顺完整句`,
        criteriaBullets: [
          '写字规范：消灭用拼音代替汉字及常见同音错别字（如“的/得/地”混淆）',
          '句段通顺：能写清时间、地点、人物与事情经过，标点停顿（，。）准确',
          '观察生动：尝试加入外貌、动作或比喻句，让小动物或人物形象更可爱鲜活'
        ]
      },
      junior: {
        tier: 'junior',
        grade: displayGrade,
        shortLabel: `${displayGrade} · 中文写作筑基`,
        cardDesc: `${displayGrade}：审题叙事、描写细节与错字订正`,
        scaleLabel: '基础达标 / 初中衔接',
        targetBand: '目标良优（衔接 DSE 卷二四品标准）',
        radarDims: ['中心明确', '结构严谨', '句子表达', '词句规范', '内容充实'],
        summaryLine: 'DSE 初中中文写作标准：重点夯实记叙要素、神态动作细节描写与零错别字规范',
        criteriaBullets: [
          '立意叙事：紧扣题目不跑题，把一两件事的起因、经过、转折交待清楚生动',
          '细节描写：善于运用比喻、拟人及动作/神态描写，忌用拼音代替或口水话流水账',
          '字词规范：严格纠偏常见同音错别字与标点停顿，保证语句通顺自然'
        ]
      },
      s4: {
        tier: 's4',
        grade: displayGrade,
        shortLabel: `DSE 中四 · 卷二起步`,
        cardDesc: `DSE中四标准：记叙抒情与议论过渡`,
        scaleLabel: 'HKDSE 卷二 (内容40%·表达30%·结构20%·标点10%)',
        targetBand: '对标预期 Level 3–4',
        radarDims: ['审题立意', '选材内容', '结构层次', '词句表达', '字词标点'],
        summaryLine: 'HKDSE 中四卷二起步标准：紧扣考评局「内容40%·表达30%·结构20%」，强调借物抒情与过渡呼应',
        criteriaBullets: [
          '审题立意：准确抓准题眼（如记叙中之“情意”或议论之“核心立场”），确立鲜明主题',
          '结构呼应：重视开篇点题、中间详略得当及结尾照应升华',
          '表达流畅：克服病句与繁琐口语，逐步尝试精准用词与整散句结合'
        ]
      },
      s5: {
        tier: 's5',
        grade: displayGrade,
        shortLabel: `DSE 中五 · 卷二进阶`,
        cardDesc: `DSE中五标准：立意深度、论据辨析与修辞铺陈`,
        scaleLabel: 'HKDSE 卷二 (内容40%·表达30%·结构20%·标点10%)',
        targetBand: '对标预期 Level 4–5',
        radarDims: ['立意深度', '内容详实', '章法结构', '辞章表达', '字词标点'],
        summaryLine: 'HKDSE 中五卷二进阶标准：看重立意不落俗套、场景意象营造及正反论证的思辨层次',
        criteriaBullets: [
          '立意高度：能从个人日常经历提炼至人性反思或社会观察，避免浅白陈套结尾',
          '辞章修辞：熟练运用对比、排比、烘托等手法，增强段落画面感与节奏张力',
          '章法严密：议论文需兼顾立论与驳论；记叙文需突出感情脉络的暗线推进'
        ]
      },
      s6: {
        tier: 's6',
        grade: displayGrade,
        shortLabel: `DSE 中六冲刺 · 5** 标尺`,
        cardDesc: `5** 立意深邃与文采`,
        scaleLabel: 'HKDSE Level 5*–5** (考评局上品标准)',
        targetBand: '目标上品（内容34+/40 · 表达26+/30）',
        radarDims: ['立意深邃', '内容饱满', '章法浑成', '辞章文采', '字词零误'],
        summaryLine: 'HKDSE 中六考场 5** 冲刺标准：对标考评局上品评核——立意深切独到、文笔简练典雅、伏笔呼应浑成',
        criteriaBullets: [
          '内容上品（40%）：选材深刻切意，思辨深刻或情感真挚动人，能以小见大写出个人独到体悟',
          '表达上品（30%）：用词精准凝练、句式长短错落富有文采，化用典故诗句自然不生硬',
          '结构与规范（30%）：谋篇布局严密（层层推进/双线交织），严查任何错别字与标点误用'
        ]
      }
    };
    return zhMap[tier] || zhMap.s6;
  }

  function getDseSpeakingStandard(gradeStr) {
    const tier = getDseTier(gradeStr);
    const displayGrade = normalizeGradeForSystem('dse', gradeStr) || '中六';
    const map = {
      primary: {
        tier: 'primary',
        grade: displayGrade,
        shortLabel: `${displayGrade} · 口语启蒙`,
        cardDesc: `${displayGrade}：自然拼读、日常情景问答与完整句表达`,
        scaleLabel: '香港小学英语口语评价 (0–7分)',
        targetLevel: '阶段目标：发音清晰 + 自信完整对话',
        summaryLine: `香港${displayGrade}英语口语标准：重在自然语音语调、礼貌日常问候与 2–4 句完整情景作答`,
        criteriaBullets: [
          'Pronunciation & Delivery：清晰读准高频日常词汇重音与尾音，语速稳健自然',
          'Communication：听懂日常英文提问并能礼貌用 Yes/No + 简单理由回应',
          'Ideas & Sentences：结合日常生活喜好，说出 2–4 句完整主谓宾英语表达'
        ]
      },
      junior: {
        tier: 'junior',
        grade: displayGrade,
        shortLabel: `${displayGrade} · 口语筑基`,
        cardDesc: `${displayGrade}：DSE Paper 4 启蒙、发音与完整句互动`,
        scaleLabel: 'DSE Paper 4 启蒙评价 (0–7分)',
        targetLevel: '阶段目标：发音清晰 + 完整表达观点',
        summaryLine: 'DSE 初中口语标准：注重基础语音语调、礼貌小组衔接语与 3–5 句完整观点陈述',
        criteriaBullets: [
          'Pronunciation & Delivery：清晰读出元音/尾音与句末自然语调，语速稳健不卡顿',
          'Communication Strategies：能用 I agree / What do you think 回应同伴与考官',
          'Ideas & Vocabulary：用基本理由 + 个人生活实例撑起 30–40 秒连续输出'
        ]
      },
      s4: {
        tier: 's4',
        grade: displayGrade,
        shortLabel: 'DSE 中四 · Paper 4 起步',
        cardDesc: 'DSE中四标准：Part A 小组建言与 Part B 个人短讲入门',
        scaleLabel: 'HKDSE Paper 4 (0–7分 · 预期 Level 3–4)',
        targetLevel: '目标 Level 3–4 (各维度 4–5/7)',
        summaryLine: 'HKDSE 中四 Paper 4 起步标准：掌握小组讨论功能句型及 Part B 45秒“立场+原因+例子”作答公式',
        criteriaBullets: [
          'Part A Group Interaction：能积极表态并顺承前一位同学论点提出补充建议',
          'Part B Individual Response：开篇直接亮明立场，并围绕 1–2 个分论点作完整陈述',
          'Language：时态切换（过去/现在/假设）准确，避免反复依赖单一简单词汇'
        ]
      },
      s5: {
        tier: 's5',
        grade: displayGrade,
        shortLabel: 'DSE 中五 · Paper 4 进阶',
        cardDesc: 'DSE中五标准：主动引导讨论、多视角思辨与地道表达',
        scaleLabel: 'HKDSE Paper 4 (0–7分 · 预期 Level 4–5)',
        targetLevel: '目标 Level 4–5 (各维度 5–6/7)',
        summaryLine: 'HKDSE 中五 Paper 4 进阶标准：考察互动中的澄清追问、利弊对比思维与丰富连接词库',
        criteriaBullets: [
          'Communication Strategies：能温和提出不同看法（Building on... / While that makes sense...）并推进议题',
          'Ideas & Organization：能够从校园、家长、社会多角度剖析问题并附带具体对比实例',
          'Vocabulary：自然运用学术及热点搭配（e.g. cost-effective, long-term impact）'
        ]
      },
      s6: {
        tier: 's6',
        grade: displayGrade,
        shortLabel: 'DSE 中六冲刺 · 5** 标尺',
        cardDesc: 'Paper 4 5** 实战模考',
        scaleLabel: 'HKDSE Paper 4 (7分满分制 · 目标 Level 5*–5**)',
        targetLevel: '目标 Level 5*–5** (四维均衡 6–7/7)',
        summaryLine: 'HKDSE 中六考场 5** 冲刺标准：严格对标考评局四维（Pronunciation / Communication / Vocabulary / Ideas），Part B 满分 1 分钟立体作答',
        criteriaBullets: [
          'Pronunciation & Delivery：语调抑扬自然，轻重音与意群停顿接近母语流畅节奏',
          'Communication Strategies：在 Part A 能担任小组总结与桥梁角色，主动衔接并深化同伴观点',
          'Ideas & Organization：1 分钟 Part B 须包含核心立场 + 双维论证 + 正反让步（Concession）+ 有力收束'
        ]
      }
    };
    return map[tier] || map.s6;
  }

  function getAiAssistantConfig(profile) {
    const p = profile || getUserProfile();
    const sys = getExamSystemMeta(p.examSystem);
    const grade = p.grade || sys.defaultGrade;

    if (sys.id === 'dse') {
      return {
        systemId: 'dse',
        systemName: sys.name,
        shortBadge: `${sys.shortName} · ${grade}`,
        grade,
        diagnosis: {
          title: '学情诊断',
          pill: '立即诊断',
          desc: '精准定位知识漏洞',
          modalKey: 'diagnosis_dse'
        },
        cards: [
          {
            id: 'en_essay',
            title: '英文作文助手',
            desc: '精批纠错与句式润色',
            icon: 'enEssay',
            bgClass: 'bg-[#e3ecff]',
            shadowClass: 'shadow-[0_6px_14px_rgba(47,99,250,0.12)]',
            actionType: 'nav',
            url: `../作文助手/index.html?subject=english&system=dse&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'zh_essay',
            title: '中文作文助手',
            desc: '立意解析与行文润色',
            icon: 'cnEssay',
            bgClass: 'bg-[#d3f5e2]',
            shadowClass: 'shadow-[0_6px_14px_rgba(22,163,74,0.12)]',
            actionType: 'nav',
            url: `../作文助手/index.html?subject=chinese&system=dse&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'speaking',
            title: '口语陪练',
            desc: '情景对话与口语评测',
            icon: 'speaking',
            bgClass: 'bg-[#e9e3ff]',
            shadowClass: 'shadow-[0_6px_14px_rgba(124,92,255,0.12)]',
            actionType: 'nav',
            url: `../AI口语/index.html?exam=DSE&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'more',
            title: '更多功能',
            desc: '实用工具与学习归档',
            icon: 'more',
            bgClass: 'bg-[#ffe4cc]',
            shadowClass: 'shadow-[0_6px_14px_rgba(249,115,22,0.12)]',
            actionType: 'modal',
            modalKey: 'more'
          }
        ]
      };
    }

    if (sys.id === 'ielts') {
      return {
        systemId: 'ielts',
        systemName: sys.name,
        shortBadge: `${sys.shortName} · ${grade}`,
        grade,
        diagnosis: {
          title: '雅思学情诊断',
          pill: 'Band 测评',
          desc: `剖析 ${grade} 四科冲分差距`,
          modalKey: 'diagnosis_ielts'
        },
        cards: [
          {
            id: 'ielts_writing',
            title: 'IELTS 写作精批',
            desc: 'Task 1 图表与 Task 2 大作文批改',
            icon: 'enEssay',
            bgClass: 'bg-[#e3ecff]',
            shadowClass: 'shadow-[0_6px_14px_rgba(47,99,250,0.12)]',
            actionType: 'nav',
            url: `../作文助手/index.html?subject=english&system=ielts&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'ielts_vocab',
            title: '剑雅学术词伙',
            desc: '高频同义替换与考官加分表达',
            icon: 'bookCard',
            bgClass: 'bg-[#d3f5e2]',
            shadowClass: 'shadow-[0_6px_14px_rgba(22,163,74,0.12)]',
            actionType: 'modal',
            modalKey: 'ielts_vocab'
          },
          {
            id: 'ielts_speaking',
            title: '雅思口语陪练',
            desc: 'Part 1–3 真题题库与考官模考',
            icon: 'speaking',
            bgClass: 'bg-[#e9e3ff]',
            shadowClass: 'shadow-[0_6px_14px_rgba(124,92,255,0.12)]',
            actionType: 'nav',
            url: `../AI口语/index.html?exam=IELTS&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'ielts_more',
            title: '雅思专项工具',
            desc: '剑雅精听、转写与文件夹',
            icon: 'more',
            bgClass: 'bg-[#ffe4cc]',
            shadowClass: 'shadow-[0_6px_14px_rgba(249,115,22,0.12)]',
            actionType: 'modal',
            modalKey: 'more_ielts'
          }
        ]
      };
    }

    if (sys.id === 'toefl') {
      return {
        systemId: 'toefl',
        systemName: sys.name,
        shortBadge: `${sys.shortName} · ${grade}`,
        grade,
        diagnosis: {
          title: '托福四维诊断',
          pill: 'iBT 测评',
          desc: `定位 ${grade} 听说读写提分点`,
          modalKey: 'diagnosis_toefl'
        },
        cards: [
          {
            id: 'toefl_writing',
            title: '托福写作精批',
            desc: '综合写作与学术讨论精改润色',
            icon: 'enEssay',
            bgClass: 'bg-[#e3ecff]',
            shadowClass: 'shadow-[0_6px_14px_rgba(47,99,250,0.12)]',
            actionType: 'nav',
            url: `../作文助手/index.html?subject=english&system=toefl&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'toefl_reading',
            title: 'TPO 长难句精析',
            desc: '北美学科讲座与长难句拆解',
            icon: 'bookCard',
            bgClass: 'bg-[#d3f5e2]',
            shadowClass: 'shadow-[0_6px_14px_rgba(22,163,74,0.12)]',
            actionType: 'modal',
            modalKey: 'toefl_reading'
          },
          {
            id: 'toefl_speaking',
            title: '托福口语陪练',
            desc: 'Task 1–4 45s/60s 计时',
            icon: 'speaking',
            bgClass: 'bg-[#e9e3ff]',
            shadowClass: 'shadow-[0_6px_14px_rgba(124,92,255,0.12)]',
            actionType: 'nav',
            url: `../AI口语/index.html?exam=TOEFL&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'toefl_more',
            title: '更多托福工具',
            desc: '听力笔记、转写与文件夹',
            icon: 'more',
            bgClass: 'bg-[#ffe4cc]',
            shadowClass: 'shadow-[0_6px_14px_rgba(249,115,22,0.12)]',
            actionType: 'modal',
            modalKey: 'more_toefl'
          }
        ]
      };
    }

    if (sys.id === 'gaokao') {
      return {
        systemId: 'gaokao',
        systemName: sys.name,
        shortBadge: `${sys.shortName} · ${grade}`,
        grade,
        diagnosis: {
          title: '新高考学情诊断',
          pill: '立即诊断',
          desc: `聚焦 ${grade} 考纲高频失分项`,
          modalKey: 'diagnosis_gaokao'
        },
        cards: [
          {
            id: 'gk_en',
            title: '读后续写助手',
            desc: '应用文与读后续写高分细节润色',
            icon: 'enEssay',
            bgClass: 'bg-[#e3ecff]',
            shadowClass: 'shadow-[0_6px_14px_rgba(47,99,250,0.12)]',
            actionType: 'nav',
            url: `../作文助手/index.html?subject=english&system=gaokao&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'gk_zh',
            title: '议论文作文助手',
            desc: '新材料审题立意与素材论证升格',
            icon: 'cnEssay',
            bgClass: 'bg-[#d3f5e2]',
            shadowClass: 'shadow-[0_6px_14px_rgba(22,163,74,0.12)]',
            actionType: 'nav',
            url: `../作文助手/index.html?subject=chinese&system=gaokao&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'gk_spk',
            title: '听说人机陪练',
            desc: '朗读模仿、情景快答与故事复述',
            icon: 'speaking',
            bgClass: 'bg-[#e9e3ff]',
            shadowClass: 'shadow-[0_6px_14px_rgba(124,92,255,0.12)]',
            actionType: 'nav',
            url: `../AI口语/index.html?exam=GAOKAO&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'gk_more',
            title: '更多助学工具',
            desc: '古诗文默写、AI转写与错题档',
            icon: 'more',
            bgClass: 'bg-[#ffe4cc]',
            shadowClass: 'shadow-[0_6px_14px_rgba(249,115,22,0.12)]',
            actionType: 'modal',
            modalKey: 'more'
          }
        ]
      };
    }

    return {
      systemId: 'alevel',
      systemName: sys.name,
      shortBadge: `${sys.shortName} · ${grade}`,
      grade,
      diagnosis: {
        title: 'A-Level 能力诊断',
        pill: '立即诊断',
        desc: `评估 ${grade} 考纲核心单元掌握`,
        modalKey: 'diagnosis_alevel'
      },
      cards: [
        {
          id: 'al_essay',
          title: '学术 Essay 助手',
          desc: '全英文论述结构与批判表达精批',
          icon: 'enEssay',
          bgClass: 'bg-[#e3ecff]',
          shadowClass: 'shadow-[0_6px_14px_rgba(47,99,250,0.12)]',
          actionType: 'nav',
          url: `../作文助手/index.html?subject=english&system=alevel&grade=${encodeURIComponent(grade)}`
        },
        {
          id: 'al_terms',
          title: '学科双语术语库',
          desc: '数理化经核心全英概念图谱',
          icon: 'bookCard',
          bgClass: 'bg-[#d3f5e2]',
          shadowClass: 'shadow-[0_6px_14px_rgba(22,163,74,0.12)]',
          actionType: 'modal',
          modalKey: 'alevel_terms'
        },
        {
          id: 'al_speaking',
          title: '牛剑面试口语',
          desc: '学术答辩情景与批判英文对练',
          icon: 'speaking',
          bgClass: 'bg-[#e9e3ff]',
          shadowClass: 'shadow-[0_6px_14px_rgba(124,92,255,0.12)]',
          actionType: 'nav',
          url: `../AI口语/index.html?exam=ALEVEL&grade=${encodeURIComponent(grade)}`
        },
        {
          id: 'al_more',
          title: '更多助学工具',
          desc: 'Past Paper 归档与AI课堂转写',
          icon: 'more',
          bgClass: 'bg-[#ffe4cc]',
          shadowClass: 'shadow-[0_6px_14px_rgba(249,115,22,0.12)]',
          actionType: 'modal',
          modalKey: 'more'
        }
      ]
    };
  }

  global.StudyProfile = {
    STORAGE_KEY,
    EXAM_SYSTEMS,
    DEFAULT_PROFILE,
    getExamSystemMeta,
    getGradesForSystem,
    getDefaultGrade,
    normalizeGradeForSystem,
    getUserProfile,
    saveUserProfile,
    getDseTier,
    getDseWritingStandard,
    getDseSpeakingStandard,
    getAiAssistantConfig
  };
})(window);
