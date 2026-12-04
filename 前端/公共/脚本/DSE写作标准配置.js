/**
 * 香港 DSE / 中小学中英文写作学段评分标准配置 (前端/公共/脚本/DSE写作标准配置.js)
 */
(function (global) {
  'use strict';
  const SP = (global.StudyProfile = global.StudyProfile || {});
  const getDseTier = (g) => SP.getDseTier(g);
  const normalizeGradeForSystem = (sys, g) => SP.normalizeGradeForSystem(sys, g);

  function getDseWritingStandard(subject, gradeStr) {
    const isEn = subject === 'english';
    const tier = getDseTier(gradeStr);
    const displayGrade = normalizeGradeForSystem('dse', gradeStr) || '中六';

    if (isEn) {
      const enByGrade = {
        小一: {
          tier: 'primary',
          gradeKey: 'P1',
          grade: '小一',
          isOfficial: false,
          maxTotal: 8,
          shortLabel: '小一 P1 · 校本英文写作标准',
          cardDesc: 'P1 (KS1)：看图写句/仿写 3–5 句，内容3+语言3+书写拼写2=8分',
          scaleLabel: '校本建议（KS1 · 满分8分）',
          targetBand: '满分 8 分 · 建议 3–5 句',
          radarDims: ['内容', '语言', '书写与拼写', '句子完整度', '标点大小写'],
          summaryLine: '小一 P1 英文写作标准（满分 8 分）：看图写句/填空/仿写 3–5 句；不设最低词数、不要求连接词，重点字母清楚与句首大写句末标点',
          criteriaBullets: [
            '内容 Content (0–3分)：句子与图片/题目相关，写出 3–5 个意思清楚的信息；仅抄写题目/提示词内容记 0 分',
            '语言 Language (0–3分)：用熟悉词汇写出基本完整句子，错误不影响理解',
            '书写与拼写 (0–2分)：字母书写清楚，常见词拼写、句首大写与句末标点基本正确'
          ]
        },
        小二: {
          tier: 'primary',
          gradeKey: 'P2',
          grade: '小二',
          isOfficial: false,
          maxTotal: 8,
          shortLabel: '小二 P2 · 校本英文写作标准',
          cardDesc: 'P2 (KS1)：看图短文/便条 20–30 词，满分8分（不足15词封顶2分）',
          scaleLabel: '校本建议（KS1 · 满分8分）',
          targetBand: '满分 8 分 · 建议 20–30 词（2–4 句）',
          radarDims: ['内容', '语言', '书写与拼写', '简单连接词', '时态一致'],
          summaryLine: '小二 P2 英文写作标准（满分 8 分）：看图写短文/便条/贺卡约 20–30 词，会用 and/then，不足 15 词内容与语言各最高 2 分',
          criteriaBullets: [
            '内容 Content (0–3分)：切题且有简单细节（人物、地点、动作），想法清楚',
            '语言 Language (0–3分)：基本词汇与简单句型，错误少；不足 15 词内容与语言各最高 2 分',
            '书写与拼写 (0–2分)：书写工整，拼写、大小写、标点大致正确'
          ]
        },
        小三: {
          tier: 'primary',
          gradeKey: 'P3',
          grade: '小三',
          isOfficial: true,
          maxTotal: 6,
          shortLabel: '小三 P3 · 官方 TSA 写作标准',
          cardDesc: 'P3 (KS1末官方TSA)：引导式短文 30–50 词，内容3+语言3=6分',
          scaleLabel: '官方 TSA 框架（满分6分 / U空白卷）',
          targetBand: '满分 6 分 · 建议 30–50 词',
          radarDims: ['内容', '语言', '支持细节', '句型连接词', '连贯可理解'],
          summaryLine: '小三 P3 官方 TSA 英文写作标准（满分 6 分）：约 30–50 词，按内容 0–3 分 + 语言 0–3 分评核（空白卷评 U），可按 ×100/6 换算百分比',
          criteriaBullets: [
            '内容 Content (0–3分)：切题、有一些支持细节、想法清楚且前后连贯；只重复题目/提示或完全离题记 0 分',
            '语言 Language (0–3分)：使用小范围词汇、句型与连接词且运用恰当，轻微错误不影响理解',
            '官方备注：空白卷评 U；总分 6 分可按 ×100/6 转为百分比，或按 3+3 分别报告'
          ]
        },
        小四: {
          tier: 'primary',
          gradeKey: 'P4',
          grade: '小四',
          isOfficial: false,
          maxTotal: 12,
          shortLabel: '小四 P4 · 校本英文写作标准',
          cardDesc: 'P4 (KS2)：叙事/描述/简单书信 50–60 词，内容4+语言4+组织4=12分',
          scaleLabel: '校本建议（KS2 · 满分12分）',
          targetBand: '满分 12 分 · 建议 50–60 词（分2段）',
          radarDims: ['内容', '语言', '组织', '动词时态', '顺序连接词'],
          summaryLine: '小四 P4 英文写作标准（满分 12 分）：约 50–60 词分 2 段；字数不足 30 词三项均不得高于 2 分，内容 0 分语言通常也记 0 分',
          criteriaBullets: [
            '内容 Content (0–4分)：想法有趣、有充足细节并有适当结尾',
            '语言 Language (0–4分)：词汇句型较多样、时态基本正确、错误很少',
            '组织 Organisation (0–4分)：有开头、中间、结尾，first/then/finally 连接顺畅；不足 30 词三项均 ≤2 分'
          ]
        },
        小五: {
          tier: 'primary',
          gradeKey: 'P5',
          grade: '小五',
          isOfficial: false,
          maxTotal: 12,
          shortLabel: '小五 P5 · 校本英文写作标准',
          cardDesc: 'P5 (KS2)：叙事/电邮/日记 60–80 词，内容4+语言4+组织4=12分',
          scaleLabel: '校本建议（KS2 · 满分12分）',
          targetBand: '满分 12 分 · 建议 60–80 词（分2–3段）',
          radarDims: ['内容', '语言', '组织', '叙事时态', '文体格式'],
          summaryLine: '小五 P5 英文写作标准（满分 12 分）：约 60–80 词分 2–3 段；需含个人感受，不足 40 词内容与语言各最高 2 分，缺格式组织扣 1 分',
          criteriaBullets: [
            '内容 Content (0–4分)：至少 2 个有细节的要点 + 1 个个人感受或想法，结尾恰当',
            '语言 Language (0–4分)：过去时/将来时基本正确，能用 because/but/so 连接；不足 40 词内容与语言最高 2 分',
            '组织 Organisation (0–4分)：分段清楚每段有主题句；信/电邮/日记缺称呼、结尾语或日期在组织项扣 1 分'
          ]
        },
        小六: {
          tier: 'primary',
          gradeKey: 'P6',
          grade: '小六',
          isOfficial: true,
          maxTotal: 7,
          shortLabel: '小六 P6 · 官方 TSA 写作标准',
          cardDesc: 'P6 (KS2末官方TSA)：主题写作约 80 词，内容4+语言3=7分',
          scaleLabel: '官方 TSA 框架（满分7分）',
          targetBand: '官方满分 7 分 · 建议约 80 词',
          radarDims: ['内容', '语言', '支持细节', '句型连接词', '段内连贯'],
          summaryLine: '小六 P6 官方 TSA 英文写作标准（满分 7 分）：约 80 词，内容 0–4 分 + 语言 0–3 分；不足 40 词内容与语言各最高 2 分，内容 0 分语言亦 0 分',
          criteriaBullets: [
            '内容 Content (0–4分)：想法有趣、有大量支持细节、有恰当结尾或总结，沟通非常清楚且段内连贯',
            '语言 Language (0–3分)：沟通清楚连贯，词汇、句型、连接词与动词形式恰当，错误少或没有',
            '官方封顶规则：不足 40 词内容与语言各最高 2 分；内容 0 分时语言通常也记 0 分（校本 11 分制可另加组织 0–4）'
          ]
        },
        中一: {
          tier: 'junior',
          gradeKey: 'S1',
          grade: '中一',
          isOfficial: false,
          maxTotal: 16,
          shortLabel: '中一 S1 · 校本英文写作标准',
          cardDesc: 'S1 (KS3)：记叙/非正式信函 100–120 词，四维各4分=16分',
          scaleLabel: '校本建议（KS3 · 满分16分）',
          targetBand: '满分 16 分 · 建议 100–120 词（3–4段）',
          radarDims: ['内容', '语言', '组织', '文体特征', '时态句型'],
          summaryLine: '中一 S1 英文写作标准（满分 16 分）：约 100–120 词分 3–4 段；不足 80 词内容语言 ≤2、组织文体 ≤1，离题内容文体记 0 分',
          criteriaBullets: [
            '内容 & 语言 (各0–4分)：切题并有 2–3 个细节要点；使用多种简单句与并列句，时态基本正确',
            '组织 & 文体特征 (各0–4分)：开头主体结尾分段合理；称呼、结尾语、日期、语气完整恰当',
            '封顶规则：不足 80 词内容与语言 ≤2、组织与文体 ≤1；离题内容与文体记 0 分，语言与组织 ≤2'
          ]
        },
        中二: {
          tier: 'junior',
          gradeKey: 'S2',
          grade: '中二',
          isOfficial: false,
          maxTotal: 16,
          shortLabel: '中二 S2 · 校本英文写作标准',
          cardDesc: 'S2 (KS3)：记叙/报告/简单议论 120–150 词，四维各4分=16分',
          scaleLabel: '校本建议（KS3 · 满分16分）',
          targetBand: '满分 16 分 · 建议 120–150 词（约4段）',
          radarDims: ['内容', '语言', '组织', '文体特征', '复合句运用'],
          summaryLine: '中二 S2 英文写作标准（满分 16 分）：约 120–150 词 4 段左右，能提个人观点并给理由、用复合句及区分正式/非正式语气；不足 100 词封顶',
          criteriaBullets: [
            '内容 & 语言 (各0–4分)：至少 3 个展开要点并有个人观点与理由；熟练用 when/because/although 复合句与时态切换',
            '组织 & 文体特征 (各0–4分)：每段有主题句、段间有过渡；能区分正式与非正式语气且格式完整',
            '封顶规则：不足 100 词按中一不足 80 词封顶（内容语言 ≤2、组织文体 ≤1）'
          ]
        },
        中三: {
          tier: 'junior',
          gradeKey: 'S3',
          grade: '中三',
          isOfficial: true,
          maxTotal: 16,
          shortLabel: '中三 S3 · 官方 TSA 写作标准',
          cardDesc: 'S3 (KS3末官方TSA)：信件/故事/演讲稿 ≥100 词，四维各4分=16分',
          scaleLabel: '官方 TSA 框架（满分16分）',
          targetBand: '满分 16 分 · 至少 100 词',
          radarDims: ['内容', '语言', '组织', '文体特征', '准确度'],
          summaryLine: '中三 S3 官方 TSA 英文写作标准（满分 16 分）：至少 100 词；不足 100 词内容 ≤2、语言 ≤2、组织 ≤1、文体 ≤1；离题内容文体 0 分、语言组织 ≤2',
          criteriaBullets: [
            '内容 & 语言 (各0–4分)：所有内容相关且想法表达有效清楚；词汇句型范围好，语法拼写标点错误极少或没有',
            '组织 & 文体特征 (各0–4分)：段落充分发展、段内段间连贯，连接词自然；文体特征完整恰当',
            '官方封顶规则：不足 100 词内容 ≤2、语言 ≤2、组织 ≤1、文体 ≤1；离题内容 0、语言 ≤2、组织 ≤2、文体 0'
          ]
        },
        中四: {
          tier: 's4',
          gradeKey: 'S4',
          grade: '中四',
          isOfficial: false,
          maxTotal: 21,
          shortLabel: '中四 S4 · HKDSE 逐分内插标准',
          cardDesc: 'S4 (KS4)：应用引导/短议论 150–200 词，C/L/O 逐分 0–7=21 分',
          scaleLabel: 'HKDSE 内插（满分21分 · 目标2–3级）',
          targetBand: '满分 21 分 · 建议 150–200 词（目标各项3–4分）',
          radarDims: ['内容', '语言', '组织', '语气文体', '衔接词汇'],
          summaryLine: '中四 S4 英文写作标准（HKDSE 逐分 21 分制）：建议 150–200 词，自动识别文体并按 0–7 逐分锚点严评，严查港式直译、语域错配与欠字封顶',
          criteriaBullets: [
            'Content / Language / Organisation (逐分 0–7 分)：对照八档精细描述实评，重点切题展开、语法准确、语域得体与清晰分段',
            '阶梯字数与防倒挂：<35 词极短残句封顶 Unclassified；<120 词内容与组织 ≤3 分；内容低档时联动约束语言与组织上限',
            '香港考场规则：英/美拼写双轨兼容；离题内容 0 分、语言与组织 ≤3 分；缺失文体格式扣组织 1 分'
          ]
        },
        中五: {
          tier: 's5',
          gradeKey: 'S5',
          grade: '中五',
          isOfficial: false,
          maxTotal: 21,
          shortLabel: '中五 S5 · HKDSE 逐分内插标准',
          cardDesc: 'S5 (KS4)：应用 200 词 / 长篇 300 词，C/L/O 逐分 0–7=21 分',
          scaleLabel: 'HKDSE 内插（满分21分 · 目标3–4级）',
          targetBand: '满分 21 分 · 应用 200 词 / 长篇 300 词（目标4–5分）',
          radarDims: ['内容', '语言', '组织', '语气文体', '衔接词汇'],
          summaryLine: '中五 S5 英文写作标准（HKDSE 逐分 21 分制）：隐式区分应用文（~200词）与长篇拓展（~300词），严查港式英语、语域错配与机械套路衔接',
          criteriaBullets: [
            'Content / Language / Organisation (逐分 0–7 分)：重点考察论据深化、句型多样准确、受众语域（演讲稿/建议书/议论）与自然过渡',
            '隐式文体与错误分级：长篇体裁不足 200 词内容与组织 ≤4 分；区分严重语法硬伤与轻微瑕疵，3 处以上硬伤语言不高于 5 分',
            '离题与格式封顶：离题内容记 0 分、语言与组织各 ≤3 分；缺失应用文格式扣组织 1 分且不高于 5 分'
          ]
        },
        中六: {
          tier: 's6',
          gradeKey: 'S6',
          grade: '中六',
          isOfficial: true,
          maxTotal: 21,
          shortLabel: '中六 S6 · 官方 HKDSE 卷二标准',
          cardDesc: 'S6 (KS4末官方HKDSE)：应用 200 词 / 长篇 400 词，C/L/O 逐分 0–7=21 分',
          scaleLabel: '官方 HKDSE 卷二（逐分21分制 · 1–5**）',
          targetBand: '满分 21 分 · 冲刺 5–7 分（Level 4 至 5**）',
          radarDims: ['内容', '语言', '组织', '语气文体', '衔接词汇'],
          summaryLine: '中六 S6 官方 HKDSE 卷二英文写作标准（C/L/O 逐分 0–7 分，满分 21 分）：隐式适配应用（~200词）与长篇（~400词），先查错后定档严防评分虚高',
          criteriaBullets: [
            'Content (逐分 0–7 分)：6–7 分须全面满足题目要求、论据深入且有独到见解；长篇不足 300 词内容不高于 5 分',
            'Language (逐分 0–7 分)：英/美拼写双轨兼容；严查港式直译与语域错配，只要存在严重语法硬伤绝不授 7 分',
            'Organisation (逐分 0–7 分)：机械套用公式化连接词组织封顶 5 分；<35 词极短残句封顶 Unclassified；离题语言组织 ≤3 分'
          ]
        }
      };
      return enByGrade[displayGrade] || enByGrade['中六'];
    }

    const zhByGrade = {
      小一: {
        tier: 'primary',
        gradeKey: 'P1',
        grade: '小一',
        isOfficial: false,
        maxTotal: 20,
        shortLabel: '小一 P1 · 校本中文写话标准',
        cardDesc: 'P1 (KS1)：看图写句/短段 60–120 字，重字词规范与句段完整',
        scaleLabel: '校本建议（KS1 · 满分20分）',
        targetBand: '满分 20 分 · 建议 60–120 字',
        radarDims: ['内容', '词句', '条理', '写字', '字词正误'],
        summaryLine: '小一 P1 中文写作标准（满分 20 分）：写清人物、动作与简单感受，消灭拼音代字与常见同音别字，正确使用逗号句号',
        criteriaBullets: [
          '内容表达 (0–8分)：紧扣题目或图意，交代清楚观察对象与生活互动细节；仅抄题目记 0 分',
          '词句通顺 (0–5分)：语句完整连贯，会用简单形容词或叠词描摹外形与心情',
          '条理与书写 (条理3+写字2+字词正误2)：按观察或时间顺序连句成段，消灭拼音替代汉字（如 wèi→喂）'
        ]
      },
      小二: {
        tier: 'primary',
        gradeKey: 'P2',
        grade: '小二',
        isOfficial: false,
        maxTotal: 20,
        shortLabel: '小二 P2 · 校本中文写话标准',
        cardDesc: 'P2 (KS1)：看图记事 80–150 字，满分20分（重顺序与规范写字）',
        scaleLabel: '校本建议（KS1 · 满分20分）',
        targetBand: '满分 20 分 · 建议 80–150 字',
        radarDims: ['内容', '词句', '条理', '写字', '字词正误'],
        summaryLine: '小二 P2 中文写作标准（满分 20 分）：约 80–150 字，会用先/接着/最后连接事件，字词准确、少涂改',
        criteriaBullets: [
          '内容表达 (0–8分)：写清事件起因与经过，含简单神态或心理感受',
          '词句通顺 (0–5分)：尝试运用比喻句与四字好词，病句少',
          '条理与字词 (条理3+写字2+字词正误2)：顺序清楚，减少同音错别字与“的/得/地”误用'
        ]
      },
      小三: {
        tier: 'primary',
        gradeKey: 'P3',
        grade: '小三',
        isOfficial: true,
        maxTotal: 30,
        shortLabel: '小三 P3 · 中文写话与记叙衔接',
        cardDesc: 'P3 (KS1末 TSA 衔接)：记事/看图写话 150–250 字，满分30分',
        scaleLabel: '官方 TSA 衔接框架（满分30分）',
        targetBand: '满分 30 分 · 建议 150–250 字',
        radarDims: ['内容', '表达', '结构', '标点字面', '错别字'],
        summaryLine: '小三 P3 中文写作标准（满分 30 分）：约 150–250 字，记叙四要素齐备，能用比喻拟人与顺序段落，严查同音错别字',
        criteriaBullets: [
          '内容 (0–12分)：时间、地点、人物、经过完整，中心明确并有生活画面细节',
          '表达 (0–8分)：用词贴切生动，能自然运用比喻、拟人与常见关联词',
          '结构与规范 (结构4+标点字面3+错别字3)：按早/中/晚或事情发展分段，严防同音错字（如百/白、及/极）'
        ]
      },
      小四: {
        tier: 'primary',
        gradeKey: 'P4',
        grade: '小四',
        isOfficial: false,
        maxTotal: 50,
        shortLabel: '小四 P4 · 校本高小中文写作标准',
        cardDesc: 'P4 (KS2)：写人记事 220–320 字，内容20+表达15+结构8+标字4+错字3=50分',
        scaleLabel: '校本建议（KS2 · 满分50分）',
        targetBand: '满分 50 分 · 建议 220–320 字',
        radarDims: ['内容', '表达', '结构', '标点字面', '错别字'],
        summaryLine: '小四 P4 中文写作标准（满分 50 分）：约 220–320 字，重点突出事件过程与人物动作神态，分 3–4 段、标点停顿准确',
        criteriaBullets: [
          '内容立意 (0–20分)：围绕一件事写清波折与细节，不写流水账',
          '词句表达 (0–15分)：连续动词准确，能结合五官感受与修辞描写',
          '结构与规范 (结构8+标点字面4+错别字3)：开头点题、主体详实、结尾照应，掌握引号等常用标点'
        ]
      },
      小五: {
        tier: 'primary',
        gradeKey: 'P5',
        grade: '小五',
        isOfficial: false,
        maxTotal: 50,
        shortLabel: '小五 P5 · 校本高小中文写作标准',
        cardDesc: 'P5 (KS2)：记叙/实用书信 280–400 字，满分50分（详略得当·情感真挚）',
        scaleLabel: '校本建议（KS2 · 满分50分）',
        targetBand: '满分 50 分 · 建议 280–400 字',
        radarDims: ['内容', '表达', '结构', '标点字面', '错别字'],
        summaryLine: '小五 P5 中文写作标准（满分 50 分）：约 280–400 字，详略分明、写出真实心理波动与人物对话，严查“的/地/得”',
        criteriaBullets: [
          '内容立意 (0–20分)：选材真实有波折，能由生活小事引出个人真切体悟',
          '词句表达 (0–15分)：善用环境衬托、动作链条与心理描写，减少口水话',
          '结构与规范 (结构8+标点字面4+错别字3)：起承转合清楚，严格区分结构助词“的/地/得”与形近错别字'
        ]
      },
      小六: {
        tier: 'primary',
        gradeKey: 'P6',
        grade: '小六',
        isOfficial: true,
        maxTotal: 50,
        shortLabel: '小六 P6 · 中文写作升中衔接标准',
        cardDesc: 'P6 (KS2末 TSA 衔接)：记叙/书信 320–480 字，满分50分',
        scaleLabel: '官方 TSA 衔接框架（满分50分）',
        targetBand: '满分 50 分 · 建议 320–480 字',
        radarDims: ['内容', '表达', '结构', '标点字面', '错别字'],
        summaryLine: '小六 P6 中文写作标准（满分 50 分）：约 320–480 字，以真挚生活片段呈现成长感悟，要求结构首尾呼应、字词零硬伤',
        criteriaBullets: [
          '内容立意 (0–20分)：切题紧扣题眼，叙事有波折、有高潮、有真实情意',
          '词句表达 (0–15分)：描写细致（动作/神态/环境渲染），语言流畅生动',
          '结构与规范 (结构8+标点字面4+错别字3)：详略得当、首尾呼应，严查“流/留”“的/得/地”等升中高频错漏'
        ]
      },
      中一: {
        tier: 'junior',
        gradeKey: 'S1',
        grade: '中一',
        isOfficial: false,
        maxTotal: 100,
        shortLabel: '中一 S1 · 校本初中中文写作标准',
        cardDesc: 'S1 (KS3)：借物抒情/写人记事 350–500 字，衔接 DSE 卷二比例 100分制',
        scaleLabel: '校本建议（KS3 · 满分100分）',
        targetBand: '满分 100 分 · 建议 350–500 字',
        radarDims: ['内容', '表达', '结构', '标点字体', '错别字'],
        summaryLine: '中一 S1 中文写作标准（满分 100 分）：约 350–500 字，按内容 40 · 表达 30 · 结构 20 · 标字 7 · 错别字 3 评核，重借物喻人与细节刻画',
        criteriaBullets: [
          '内容 (0–40分)：立意集中，选材贴近校园/家庭生活，避免多事堆砌流水账',
          '表达 (0–30分)：善用比喻、通感与对话/动作特写，书面语感逐渐替代口语化叙述',
          '结构与规范 (结构20+标字7+错别字3)：开篇聚焦、中段伏笔、末段呼应物象；消灭“映象/印象”“在/再”等别字'
        ]
      },
      中二: {
        tier: 'junior',
        gradeKey: 'S2',
        grade: '中二',
        isOfficial: false,
        maxTotal: 100,
        shortLabel: '中二 S2 · 校本初中中文写作标准',
        cardDesc: 'S2 (KS3)：叙事抒情/夹叙夹议 400–550 字，满分100分',
        scaleLabel: '校本建议（KS3 · 满分100分）',
        targetBand: '满分 100 分 · 建议 400–550 字',
        radarDims: ['内容', '表达', '结构', '标点字体', '错别字'],
        summaryLine: '中二 S2 中文写作标准（满分 100 分）：约 400–550 字，强调以小见大、情理交融与段间承转衔接',
        criteriaBullets: [
          '内容 (0–40分)：能从具体生活物象提炼真切感悟，议论部分言之有物',
          '表达 (0–30分)：句式整散结合，善用景物烘托与人物神态白描',
          '结构与规范 (结构20+标字7+错别字3)：前后照应严密，标点规范且错别字控制在 1 处以内'
        ]
      },
      中三: {
        tier: 'junior',
        gradeKey: 'S3',
        grade: '中三',
        isOfficial: true,
        maxTotal: 100,
        shortLabel: '中三 S3 · 官方 TSA / DSE 衔接标准',
        cardDesc: 'S3 (KS3末)：叙事抒情/说明议论 450–600 字，对接 DSE 四维结构 100分制',
        scaleLabel: '官方衔接框架（满分100分）',
        targetBand: '满分 100 分 · 建议 450–600 字',
        radarDims: ['内容', '表达', '结构', '标点字体', '错别字'],
        summaryLine: '中三 S3 中文写作标准（满分 100 分）：约 450–600 字，要求克制白描、前伏后应，戒除“原来爱就藏在……”口号式收尾',
        criteriaBullets: [
          '内容 (0–40分)：小切口深挖掘，借细微动作与留白传情，立意真挚不落俗套',
          '表达 (0–30分)：锤炼动作链条与感官意象，结尾以景语/物象含蓄收束，忌套路说教',
          '结构与规范 (结构20+标字7+错别字3)：前有伏笔后有照应，标点字体工整，严控错别字'
        ]
      },
      中四: {
        tier: 's4',
        gradeKey: 'S4',
        grade: '中四',
        isOfficial: false,
        maxTotal: 100,
        shortLabel: '中四 S4 · HKDSE 卷二内插标准',
        cardDesc: 'S4 (KS4)：HKDSE 九品定档百分制起步（内容40·表达30·结构20·标字7·错字3），目标 Level 3–4',
        scaleLabel: 'HKDSE 内插（九品百分制 · 目标 Level 3–4）',
        targetBand: '满分 100 分 · 目标 Level 3–4',
        radarDims: ['内容', '表达', '结构', '标点字体', '错别字'],
        summaryLine: '中四 S4 HKDSE 卷二九品百分制标准：按内容 40 · 表达 30 · 结构 20 · 标点字体 7 · 错别字 3 评核，自动适配记叙、议论与实用评论体裁',
        criteriaBullets: [
          '九品定档 (内容40·表达30·结构20)：按 HKEAA 九品离散步长定档（内容4/表达3/结构2分一阶），严防跨维倒挂',
          '体裁自适应与考规：记叙/议论重选材真切与伏笔留白，实用评论重回应要点与落地对策；粤语口语入文扣表达，规范简繁体皆可接受',
          '标字与错别字 (7+3分)：标点分段 4 分 + 卷面字体边界 3 分；错别字按实检 0错=3 / 1–2错=2 / 3–4错=1 / 5+错=0 确定性扣分'
        ]
      },
      中五: {
        tier: 's5',
        gradeKey: 'S5',
        grade: '中五',
        isOfficial: false,
        maxTotal: 100,
        shortLabel: '中五 S5 · HKDSE 卷二进阶标准',
        cardDesc: 'S5 (KS4)：HKDSE 九品百分制进阶（立意深度·体裁语域·防略冗与说教），目标 Level 4–5',
        scaleLabel: 'HKDSE 内插（九品百分制 · 目标 Level 4–5）',
        targetBand: '满分 100 分 · 目标 Level 4–5',
        radarDims: ['内容', '表达', '结构', '标点字体', '错别字'],
        summaryLine: '中五 S5 HKDSE 卷二九品百分制进阶标准：按内容 40 · 表达 30 · 结构 20 · 标点字体 7 · 错别字 3 评核，兼顾长篇思辨白描与实用对策落地',
        criteriaBullets: [
          '九品定档与体裁细则：先查错与短板再定九品品第，长篇不足 500 字展开受限，实用评论 300–550 字正常充分评核',
          '专项失分排查：严查中段「略冗」、刻意苦情套路、末句口号说教、非对话粤语口语入文与跨维评分倒挂',
          '标字与考规 (7+3分)：标点分段 4 分 + 卷面字迹边界 3 分；严守考生姓名规定，目标 56–63/100（Level 4–5）'
        ]
      },
      中六: {
        tier: 's6',
        gradeKey: 'S6',
        grade: '中六',
        isOfficial: true,
        maxTotal: 100,
        shortLabel: '中六 S6 · 官方 HKDSE 卷二标准',
        cardDesc: 'S6 (KS4末官方HKDSE)：九品定档百分制（内容40+表达30+结构20+标字7+错字3=100）',
        scaleLabel: '官方 HKDSE 卷二（九品百分制 · 1–5** 级）',
        targetBand: '64+/100 冲刺 Level 5*–5**',
        radarDims: ['内容', '表达', '结构', '标点字体', '错别字'],
        summaryLine: '中六 S6 官方 HKDSE 中文卷二九品百分制标准（内容40 · 表达30 · 结构20 · 标点字体7 · 错别字3），自动适配各类体裁评核，严防虚高',
        criteriaBullets: [
          '实卷等级标尺（严防虚高）：41–49 达 Level 3，50–57 达 Level 4，58–63 达 Level 5，64–71 达 Level 5*，72+ 冲 Level 5**',
          'HKEAA 九品定档与防倒挂：内容(4分一阶)、表达(3分一阶)、结构(2分一阶)先定品第再落分；内容偏低时表达与结构联动封顶',
          '标字、错字与香港考规：标点 4 + 卷面边界 3 = 7 分；规范简繁体均不扣分，粤语口语入文扣表达；错别字 0错=3 / 1–2错=2 / 3–4错=1 / 5+错=0'
        ]
      }
    };
    return zhByGrade[displayGrade] || zhByGrade['中六'];
  }


  SP.getDseWritingStandard = getDseWritingStandard;
})(window);
