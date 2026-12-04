/**
 * HKDSE Paper 1 长难句剥洋葱实验室库 + 五大专项特训营题库 + 32 词高频语境词库 + 策略锦囊
 */
(function (global) {
  'use strict';
  const D = (global.DseReadData = global.DseReadData || {});

  /* ==================== 1. 长难句“剥洋葱”实验室库（10 句 HKDSE B2 经典句式） ==================== */
  D.ONION_SENTENCES = [
    {
      id: 'syn_01',
      source: 'HKDSE B2 · 科技评论',
      difficulty: 'Lv 5**',
      grammarType: '否定副词倒装 + 破折号转折',
      sentence: 'Never in human history have we enjoyed faster access to global culture—and yet our daily diets of ideas have quietly grown startlingly repetitive.',
      coreSkeleton: 'We have never enjoyed faster access, yet our diets of ideas have grown repetitive.',
      zh: '人类历史上我们从未如此快捷地接触全球文化——然而我们每日汲取的思想食粮却在悄然间变得惊人地千篇一律。',
      clauses: [
        { text: 'Never in human history', role: '否定倒装状语', isCore: false, layer: 1, zh: '人类史上从未', note: '否定副词置句首触发部分倒装' },
        { text: 'have we enjoyed faster access', role: '核心主谓宾①', isCore: true, layer: 0, zh: '我们享有更快捷的获取渠道', note: '倒装主干，还原为 we have enjoyed' },
        { text: 'to global culture', role: '介词定语', isCore: false, layer: 2, zh: '通往全球文化的', note: 'access 常接介词 to' },
        { text: '—and yet', role: '强转折连词', isCore: true, layer: 0, zh: '——然而', note: '引出核心反差论点' },
        { text: 'our daily diets of ideas have quietly grown startlingly repetitive.', role: '核心主系表②', isCore: true, layer: 0, zh: '我们的思想食粮悄然变得惊人雷同', note: 'grown 为系动词，接表语 repetitive' }
      ],
      examTrap: 'DSE 常把句中隐喻 diets of ideas 改写为 intellectual / cultural consumption，切勿字面直译为“饮食习惯”。',
      writingTemplate: 'Never before have [群体] enjoyed [便利]—and yet [深层体验] has quietly grown startlingly [问题].',
      sampleImitation: 'Never before have students enjoyed faster access to revision videos—and yet genuine independent reading has quietly grown startlingly rare.'
    },
    {
      id: 'syn_02',
      source: 'HKDSE B2 · 生态政策',
      difficulty: 'Lv 5*',
      grammarType: '插入语隔断 + less on A than on B + 远距定从',
      sentence: 'Lasting progress, environmental analysts argue, depends less on shaming busy commuters than on designing frictionless reuse systems—such as deposit stations outside MTR exits—that make the green choice the easiest default.',
      coreSkeleton: 'Lasting progress depends less on shaming commuters than on designing reuse systems.',
      zh: '环保分析员指出，持久进步与其靠羞辱奔波的上班族，不如靠设计无缝重用系统（如港铁口按金回收站），让绿色选择成为最轻松的默认项。',
      clauses: [
        { text: 'Lasting progress', role: '核心主语', isCore: true, layer: 0, zh: '持久进步', note: '核心主语' },
        { text: ', environmental analysts argue,', role: '双逗号插入语', isCore: false, layer: 2, zh: '环保分析员主张', note: '剥离插入语即可立刻把主语和谓语 depends 连起来！' },
        { text: 'depends less on shaming busy commuters than on designing frictionless reuse systems', role: '核心谓语比较结构', isCore: true, layer: 0, zh: '与其依赖羞辱通勤者，不如依赖设计便捷重用系统', note: 'less on A than on B 强调重点在 B' },
        { text: '—such as deposit stations outside MTR exits—', role: '破折号举例插入', isCore: false, layer: 2, zh: '例如港铁出口外的按金回收站', note: '具象举例，可先剥除抓主干' },
        { text: 'that make the green choice the easiest default.', role: '远距离定语从句', isCore: false, layer: 1, zh: '令环保选择成为最简易默认项的（系统）', note: '跨越破折号修饰前面的 reuse systems' }
      ],
      examTrap: '考生极易被双破折号干扰而误以为 that 修饰 exits；须识别复数谓语 make 对应的是 reuse systems！',
      writingTemplate: 'Lasting [目标], experts argue, depends less on [消极管制] than on designing [友好机制] that make [正行] the easiest default.',
      sampleImitation: 'Lasting mental wellbeing, school counsellors argue, depends less on banning social media than on designing supportive campus spaces that make offline friendship the easiest default.'
    },
    {
      id: 'syn_03',
      source: 'HKDSE B2 · 神经科学',
      difficulty: 'Lv 5**',
      grammarType: '形容词前置 as 让步倒装',
      sentence: 'Tempting as the weekend catch-up metaphor sounds to exhausted teenagers, recent chronobiology studies reveal that the human brain does not operate like a forgiving savings account.',
      coreSkeleton: 'Recent studies reveal that the human brain does not operate like a savings account.',
      zh: '尽管周末补觉的类比对精疲力竭的青少年而言听来颇具诱惑，但近期时间生物学研究揭示人脑并不像宽容的储蓄账户。',
      clauses: [
        { text: 'Tempting as the weekend catch-up metaphor sounds', role: 'as 引导让步倒装', isCore: false, layer: 1, zh: '尽管周末补觉类比听来诱人', note: '等价于 Although the metaphor sounds tempting' },
        { text: 'to exhausted teenagers,', role: '介词对象短语', isCore: false, layer: 2, zh: '对疲惫的青少年来说', note: '补充限定对象' },
        { text: 'recent chronobiology studies reveal that the human brain does not operate like a forgiving savings account.', role: '核心主干+宾从', isCore: true, layer: 0, zh: '研究揭示人脑不按宽容储蓄账户运作', note: '全句真正立场落在主句' }
      ],
      examTrap: '部分同学把 Tempting as... 误读成因果“因为诱人”，导致把作者态度看反！看到「Adj/N + as + S + V」必译作“尽管”！',
      writingTemplate: '[形容词] as [常见捷径] sounds to [人群], empirical studies reveal that [本质规律].',
      sampleImitation: 'Appealing as rote memorisation sounds to anxious exam candidates, educational studies reveal that active paraphrasing builds far stronger reading comprehension.'
    },
    {
      id: 'syn_04',
      source: 'HKDSE B2 · 建筑美学',
      difficulty: 'Lv 5*',
      grammarType: 'not solely by A, but by B 对偶强调',
      sentence: 'A truly resilient metropolis, unlike a mere financial hub obsessed with turnover, measures its wealth not solely by how fast its citizens move, but by how safely they are allowed to stop.',
      coreSkeleton: 'A resilient metropolis measures its wealth not solely by how fast citizens move, but by how safely they stop.',
      zh: '一座真正具韧性的大都会，有别于只迷恋周转率的金融枢纽，衡量富足的尺度不仅在于市民移动得多快，更在于他们能否安心驻足。',
      clauses: [
        { text: 'A truly resilient metropolis', role: '核心主语', isCore: true, layer: 0, zh: '真正具韧性的大都会', note: '主语核心' },
        { text: ', unlike a mere financial hub obsessed with turnover,', role: '对比插入语+分词定语', isCore: false, layer: 2, zh: '有别于只迷恋周转率的金融中心', note: 'obsessed with 为过去分词短语修饰 hub' },
        { text: 'measures its wealth not solely by how fast its citizens move, but by how safely they are allowed to stop.', role: '核心谓语+双宾语从句对比', isCore: true, layer: 0, zh: '不仅以移动速度，更以安心停驻衡量富足', note: '对比结构形成绝佳议论文尾句' }
      ],
      examTrap: '注意 unlike 插入语里的负面态度词 mere / obsessed with，这是作者暗贬单纯追求效率的隐性线索。',
      writingTemplate: 'A truly resilient [事物] measures its success not solely by how fast [量化指标], but by how safely [人文关怀].',
      sampleImitation: 'A truly resilient city measures its progress not solely by how tall its skyline rises, but by how warmly its neighbourhoods welcome the elderly.'
    },
    {
      id: 'syn_05',
      source: 'HKDSE B2 · 文化遗产',
      difficulty: 'Lv 5',
      grammarType: '分词前置原因 + 形容词伴随状语',
      sentence: 'Deprived of glowing screens during the noon trial, clusters of teenagers stared awkwardly at their lunchboxes, unsure how to bridge the sudden conversational silence.',
      coreSkeleton: 'Clusters of teenagers stared at their lunchboxes.',
      zh: '午休试行期间失去发光屏幕后，成群青少年尴尬地盯着饭盒，不知如何打破骤然降临的谈话沉寂。',
      clauses: [
        { text: 'Deprived of glowing screens', role: '过去分词状语', isCore: false, layer: 1, zh: '被剥夺了发光屏幕后', note: '逻辑主语与主句主语 teenagers 一致（被动）' },
        { text: 'during the noon trial,', role: '时间介词短语', isCore: false, layer: 2, zh: '在午休试行期间', note: '时间背景' },
        { text: 'clusters of teenagers stared awkwardly at their lunchboxes,', role: '核心主谓宾', isCore: true, layer: 0, zh: '成群青少年尴尬盯着饭盒', note: '最精简句子骨架' },
        { text: 'unsure how to bridge the sudden conversational silence.', role: '形容词短语作伴随状语', isCore: false, layer: 1, zh: '不知如何打破突如其来的沉默', note: '刻画心理反应' }
      ],
      examTrap: '常考词义 bridge the silence = overcome/fill the awkward quietness。',
      writingTemplate: 'Deprived of [熟悉工具], [主语] [细节动作], unsure how to [应对挑战].',
      sampleImitation: 'Deprived of GPS navigation during the Sai Kung hike, our team studied the contour map carefully, unsure how to locate the hidden trailhead.'
    },
    {
      id: 'syn_06',
      source: 'HKDSE B2 · 媒体与算法',
      difficulty: 'Lv 5**',
      grammarType: '动名词长主语 + 非限制性分词结果',
      sentence: 'Delegating cultural discovery to risk-averse equations leaves eccentric debut novels and niche local bands stranded outside the algorithmic moat, quietly impoverishing our shared imagination.',
      coreSkeleton: 'Delegating discovery to equations leaves debut novels and bands stranded.',
      zh: '将文化探索权委派给厌恶风险的算法公式，令特立独行的处女作小说与小众本地乐队搁浅在算法护城河之外，悄然令我们的共同想象力日益贫瘠。',
      clauses: [
        { text: 'Delegating cultural discovery to risk-averse equations', role: '动名词短语主语', isCore: true, layer: 0, zh: '将文化探索委派给保守公式', note: '整体作单数主语，故谓语用 leaves' },
        { text: 'leaves eccentric debut novels and niche local bands stranded', role: '核心谓语+宾补', isCore: true, layer: 0, zh: '令小众小说与乐队陷入搁浅困境', note: 'leave + O + stranded（使某物陷于孤立无援）' },
        { text: 'outside the algorithmic moat,', role: '地点隐喻状语', isCore: false, layer: 2, zh: '在算法护城河之外', note: 'moat（护城河）喻指流量壁垒' },
        { text: 'quietly impoverishing our shared imagination.', role: '现在分词结果状语', isCore: false, layer: 1, zh: '悄然削弱我们的共同想象力', note: '点明前整件事的深远恶果' }
      ],
      examTrap: 'Summary Cloze 极爱把 impoverishing 改成三单动词 impoverishes 或名词 impoverishment 设空！',
      writingTemplate: 'Delegating [核心能力] to [工具] leaves [宝贵事物] stranded, quietly impoverishing [长远价值].',
      sampleImitation: 'Delegating personal reflection to automated templates leaves genuine voice stranded, quietly impoverishing students\' persuasive writing.'
    },
    {
      id: 'syn_07',
      source: 'HKDSE B1/B2 · 人工智能教育',
      difficulty: 'Lv 4-5',
      grammarType: 'precisely because + 双重名词性从句',
      sentence: 'Summarising a dense academic chapter by hand feels painfully slow precisely because struggling to decide what truly matters is how the brain consolidates long-term knowledge.',
      coreSkeleton: 'Summarising by hand feels slow because struggling is how the brain consolidates knowledge.',
      zh: '手写归纳晦涩学术章节之所以显得格外缓慢，恰恰因为纠结筛选何为重点的挣扎过程，正是大脑巩固长期知识的方式。',
      clauses: [
        { text: 'Summarising a dense academic chapter by hand feels painfully slow', role: '核心主句', isCore: true, layer: 0, zh: '亲手总结晦涩章节觉得很慢', note: '动名词作主语' },
        { text: 'precisely because', role: '强调因果连词', isCore: false, layer: 1, zh: '恰恰因为', note: '把表面缺点翻转为核心优势！' },
        { text: 'struggling to decide what truly matters is how the brain consolidates long-term knowledge.', role: '原因从句主干', isCore: true, zh: '纠结甄别重点正是大脑固化知识的方式', layer: 0, note: 'what 从句嵌在动名词内，how 引导表语从句' }
      ],
      examTrap: '问 Why is manual summarising slow yet beneficial? 时，不能只抄 feels slow，必须答出「主动筛选重点帮助大脑记忆巩固」。',
      writingTemplate: '[深度行为] feels slow precisely because struggling to [思维过程] is how [核心素养] takes root.',
      sampleImitation: 'Annotating a Paper 1 passage carefully feels slow precisely because struggling to trace pronoun references is how deep textual precision takes root.'
    },
    {
      id: 'syn_08',
      source: 'HKDSE B2 · 城市更新',
      difficulty: 'Lv 5*',
      grammarType: 'What 引导主语从句 + 过去分词定语',
      sentence: 'What critics dismiss as messy street clutter—hand-painted signs, folding stools, and bustling wet-market stalls—often forms the very social glue that keeps ageing districts alive.',
      coreSkeleton: 'What critics dismiss as clutter forms the social glue.',
      zh: '被批评者轻蔑斥作杂乱街景的东西——手绘招牌、折叠圆凳与喧闹街市摊档——往往构成了令老区保持活力的社会黏合剂。',
      clauses: [
        { text: 'What critics dismiss as messy street clutter', role: 'What 主语从句', isCore: true, layer: 0, zh: '被批评者视作凌乱杂物的事物', note: 'dismiss A as B = 将A轻蔑地贬为B' },
        { text: '—hand-painted signs, folding stools, and bustling wet-market stalls—', role: '破折号具体列举', isCore: false, layer: 2, zh: '手绘招牌、折凳与热闹街市', note: '三连具象名词画面感拉满' },
        { text: 'often forms the very social glue', role: '核心谓语+宾语', isCore: true, layer: 0, zh: '往往构成真正的社会黏合剂', note: 'the very 强调“恰恰正是”' },
        { text: 'that keeps ageing districts alive.', role: '定语从句', isCore: false, layer: 1, zh: '维系老龄社区活力的', note: '修饰 social glue' }
      ],
      examTrap: '考点在于识别作者与 critics 的立场对立：critics 认为 clutter（负面），但作者认为 social glue（正面）。',
      writingTemplate: 'What critics dismiss as [贬义标签]—[例1], [例2], and [例3]—often forms the very [正面价值] that keeps [对象] alive.',
      sampleImitation: 'What critics dismiss as inefficient banter—casual greetings, tea-bar jokes, and shared tables—often forms the very community warmth that keeps Hong Kong\'s old estates alive.'
    },
    {
      id: 'syn_09',
      source: 'HKDSE B2 · 气候与海洋',
      difficulty: 'Lv 5*',
      grammarType: 'Not only 部分倒装 + 隐含因果',
      sentence: 'Not only do restored mangrove forests buffer coastal villages against intensifying typhoon surges, but they also shelter juvenile marine species whose survival sustains local fisheries.',
      coreSkeleton: 'Mangrove forests buffer villages and shelter juvenile marine species.',
      zh: '复育后的红树林不仅为沿海村落缓冲日趋猛烈的台风风暴潮，还庇护着维系本土渔业存续的幼年海洋生物。',
      clauses: [
        { text: 'Not only do restored mangrove forests buffer coastal villages', role: '部分倒装核心①', isCore: true, layer: 0, zh: '复育红树林不仅缓冲保护沿海村落', note: 'Not only 置首，助动词 do 提前至主语前' },
        { text: 'against intensifying typhoon surges,', role: '介词防御对象', isCore: false, layer: 2, zh: '抵御加剧的台风风暴潮', note: 'buffer A against B = 为A抵御B' },
        { text: 'but they also shelter juvenile marine species', role: '并列递进核心②', isCore: true, layer: 0, zh: '而且它们还庇护幼年海洋物种', note: '后半句不再倒装！' },
        { text: 'whose survival sustains local fisheries.', role: 'whose 所属定语从句', isCore: false, layer: 1, zh: '其存续支撑着本土渔业', note: 'whose 修饰 marine species' }
      ],
      examTrap: '常考双采分点简答题：Give TWO ecological or economic benefits of restoring mangroves.',
      writingTemplate: 'Not only does [措施] buffer [对象] against [风险], but it also fosters [附加价值] whose growth sustains [长远利益].',
      sampleImitation: 'Not only does intensive reading buffer candidates against deceptive distractors, but it also cultivates vocabulary precision whose impact sustains Paper 2 writing.'
    },
    {
      id: 'syn_10',
      source: 'HKDSE B2 · 文化传承',
      difficulty: 'Lv 5',
      grammarType: 'While 让步 + 宾语从句嵌套',
      sentence: 'While sceptics doubt whether virtual archives can capture the tactile warmth of flickering argon glass, curators maintain that open-access models democratise heritage once locked behind museum doors.',
      coreSkeleton: 'Curators maintain that open-access models democratise heritage.',
      zh: '尽管质疑者怀疑虚拟档案能否捕捉闪烁氩气玻璃的触感温度，但策展人坚持认为开放共享模型让曾经深锁博物馆大门的文化遗产走向大众。',
      clauses: [
        { text: 'While sceptics doubt whether virtual archives can capture the tactile warmth of flickering argon glass,', role: '让步状语从句', isCore: false, layer: 1, zh: '尽管质疑者怀疑虚拟档案能否捕捉实景温度', note: '先呈现反方声音显客观' },
        { text: 'curators maintain that open-access models democratise heritage', role: '核心主干+宾从', isCore: true, layer: 0, zh: '策展人坚持开放模型使遗产大众化', note: 'maintain 在议论文中意为“主张、坚持认为”' },
        { text: 'once locked behind museum doors.', role: '过去分词后置定语', isCore: false, layer: 2, zh: '曾经被锁在博物馆大门后的', note: '修饰 heritage' }
      ],
      examTrap: '熟词僻义：maintain 此处不是“维修保养”，而是「主张/坚持认为（insist/argue）」！',
      writingTemplate: 'While sceptics doubt whether [新事物] can capture [传统优势], advocates maintain that [新事物] democratises [资源] once limited to [少数人].',
      sampleImitation: 'While sceptics doubt whether AI tutors can capture the warmth of classroom mentorship, educators maintain that adaptive tools democratise personalised feedback once limited to pricey private lessons.'
    }
  ];

  /* ==================== 2. 五大专项特训营题库 ==================== */
  D.DRILLS = {
    /* 特训 1：T/F/NG 扫雷局（10 题） */
    tfng: [
      {
        id: 't1',
        excerpt: 'While most students in the survey favoured keeping two phone-free lunches weekly, a smaller group raised practical concerns about confirming after-school tutorials.',
        statement: 'Every surveyed student opposed the idea of holding phone-free lunches.',
        answer: 'F',
        trapType: '绝对词反转陷阱',
        explanation: '原文为「多数学生支持每周两天」，与题干 Every... opposed 直接矛盾，故为 False。'
      },
      {
        id: 't2',
        excerpt: 'Whenever a Kowloon shop receives a removal order from the Buildings Department, GlowArchive volunteers hurry to scan the neon sign in 3D.',
        statement: 'The Buildings Department pays GlowArchive volunteers a fee for each neon sign they scan.',
        answer: 'NG',
        trapType: '跨概念脑补陷阱',
        explanation: '原文只提到收到屋宇署清拆令时志愿者去扫描，完全未提双方是否存在付费或资助关系，选 Not Given！'
      },
      {
        id: 't3',
        excerpt: 'Thermal sensors showed that rooftop soil beds cut afternoon roof temperatures by up to six degrees, helping downstairs offices spend less on cooling.',
        statement: 'The rooftop garden contributed to lower air-conditioning expenses for tenants directly beneath it.',
        answer: 'T',
        trapType: '同义改写确认',
        explanation: 'spend less on cooling = lower air-conditioning expenses；downstairs offices = tenants directly beneath it，精准同义，选 True。'
      },
      {
        id: 't4',
        excerpt: 'Master Wu welcomes curious university students into his Sham Shui Po studio, yet few are willing to endure years of blisters to master neon glassbending.',
        statement: 'Master Wu charges university students high tuition fees to enter his workshop.',
        answer: 'NG',
        trapType: '常识臆测陷阱',
        explanation: '原文未提参观或学艺是否收取学费，只提学生不愿吃苦与行业收入不稳定，故为 Not Given。'
      },
      {
        id: 't5',
        excerpt: 'Although participants who caught up on sleep over the weekend felt markedly more alert on Sunday, objective tests showed their reaction speed remained impaired.',
        statement: 'Sleeping longer on weekends completely restored participants\' cognitive reaction speed.',
        answer: 'F',
        trapType: '主观 vs 客观偷换',
        explanation: '原文明确指出只是主观感觉清醒，客观反应速度仍受损（remained impaired），与 completely restored 矛盾，选 False。'
      },
      {
        id: 't6',
        excerpt: 'TideWalk limits every Tai O eco-tour to eight guests and asks participants not to photograph private doorways without consent.',
        statement: 'Visitors on a TideWalk tour are allowed to enter residents\' stilt houses freely as long as they stay quiet.',
        answer: 'F',
        trapType: '细节违背规则',
        explanation: '连门口拍照都须征得同意，更不可能随意进入民居，与隐私保护原则矛盾，选 False。'
      },
      {
        id: 't7',
        excerpt: 'In post-war Hong Kong, when Western hotel restaurants were prohibitively expensive for ordinary workers, cha chaan tengs created affordable hybrid dishes.',
        statement: 'Early cha chaan tengs helped make Western-inspired food accessible to working-class families.',
        answer: 'T',
        trapType: '正面改写匹配',
        explanation: 'affordable hybrid dishes = Western-inspired food accessible；ordinary workers = working-class families，完全吻合，选 True。'
      },
      {
        id: 't8',
        excerpt: 'Reclaiming serendipity does not require smashing our smartphones; it begins with small choices such as asking a friend with different tastes for a book tip.',
        statement: 'The author recommends that readers stop using all digital streaming services permanently.',
        answer: 'F',
        trapType: '极端立场歪曲',
        explanation: '原文明确否定“砸毁手机”这种极端做法，主张微调探索习惯，与题干 stop... permanently 矛盾，选 False。'
      }
    ],

    /* 特训 2：Summary Cloze 词性变形炉（8 题） */
    cloze: [
      {
        id: 'c1',
        sourceText: 'When discovery is left to cautious algorithms, niche local bands struggle to get heard, quietly impoverishing our shared imagination.',
        summarySentence: 'Over-reliance on cautious algorithms limits exposure for niche artists and gradually ________ collective creativity.',
        hint: '根据原文 impoverishing 变形成适合主语 Over-reliance 的谓语形式',
        answer: 'impoverishes',
        accept: ['impoverishes'],
        rule: '原文是现在分词 impoverishing，但摘要中与 limits 并列作谓语，必须变为第三人称单数 impoverishes！'
      },
      {
        id: 'c2',
        sourceText: 'The principal refused to impose a blanket ban and instead proposed a flexible compromise.',
        summarySentence: 'Rather than enforcing a total ban, the school reached a ________ acceptable to both sides.',
        hint: '位于不定冠词 a 之后，填入单数名词',
        answer: 'compromise',
        accept: ['compromise'],
        rule: 'a 后接单数可数名词 compromise，直接呼应原文 flexible compromise。'
      },
      {
        id: 'c3',
        sourceText: 'Because biodegradable lids frequently warped under hot broth, annoyed customers blamed noodle shops.',
        summarySentence: 'Frequent ________ of eco-friendly lids in hot soup caused customer complaints.',
        hint: '把原文动词 warped 变为名词/动名词作主语！',
        answer: 'warping',
        accept: ['warping', 'deformation'],
        rule: '形容词 Frequent 后须接名词或动名词，故把动词过去式 warped 转为动名词 warping！'
      },
      {
        id: 'c4',
        sourceText: 'Neuroscientists advise students to keep wake-up hours regular rather than binge-sleeping on Sunday.',
        summarySentence: 'Experts emphasise that maintaining sleep ________ is healthier than weekend binge-sleeping.',
        hint: '把原文形容词 regular 转为不可数名词！',
        answer: 'regularity',
        accept: ['regularity'],
        rule: 'maintaining sleep + 名词，把形容词 regular 精准变形为名词 regularity（规律性）。'
      },
      {
        id: 'c5',
        sourceText: 'Students scanned their Octopus cards to borrow stainless-steel boxes, slashing canteen waste dramatically.',
        summarySentence: 'The reusable lunchbox trial led to a dramatic ________ in disposable canteen waste.',
        hint: '结合 dramatic + in，填入表示“减少/削减”的名词',
        answer: 'reduction',
        accept: ['reduction', 'drop', 'cut', 'decrease'],
        rule: 'a dramatic ___ in 需填名词，由 slashing... dramatically 改写变形为 reduction / drop / cut。'
      },
      {
        id: 'c6',
        sourceText: 'Visitors listened through hydrophones and learned why calmer boat traffic protects marine habitats.',
        summarySentence: 'The eco-tour educates guests on the ________ of marine ecosystems through reduced boat speed.',
        hint: '将原文动词 protects 变形为名词放入 the ___ of 结构！',
        answer: 'protection',
        accept: ['protection'],
        rule: 'HKEAA 最经典考法：the ___ of 结构必把动词 protects 变形为名词 protection！'
      }
    ],

    /* 特训 3：同义改写连连看（2 轮 × 5 对） */
    paraphraseRounds: [
      {
        title: '第 1 轮 · 态度与趋势高频替换',
        pairs: [
          { id: 'p1', left: 'prohibitively expensive', right: 'far too costly to afford' },
          { id: 'p2', left: 'concedes a limitation', right: 'admits a weakness' },
          { id: 'p3', left: 'a blanket ban', right: 'a total prohibition' },
          { id: 'p4', left: 'long overdue', right: 'delayed far too long' },
          { id: 'p5', left: 'felt the pinch acutely', right: 'suffered heavy cost pressure' }
        ]
      },
      {
        title: '第 2 轮 · B2 冲星抽象高阶改写',
        pairs: [
          { id: 'p6', left: 'impoverish imagination', right: 'weaken collective creativity' },
          { id: 'p7', left: 'calcify into obligation', right: 'harden into a fixed duty' },
          { id: 'p8', left: 'frictionless system', right: 'effortless seamless design' },
          { id: 'p9', left: 'glorify exhaustion', right: 'praise overwork excessively' },
          { id: 'p10', left: 'egalitarian spirit', right: 'sense of social equality' }
        ]
      }
    ],

    /* 特训 4：语境猜词侦探（6 题） */
    contextClues: [
      {
        id: 'cc1',
        word: 'ephemeral',
        sentence: 'Unlike centuries-old stone temples, pop-up neon art installations are deliberately ephemeral, vanishing after just two weekends.',
        clueTip: '注意反义对比 Unlike centuries-old 以及后缀解释 vanishing after just two weekends！',
        options: ['A. Extremely costly', 'B. Short-lived and temporary', 'C. Brightly coloured', 'D. Legally protected'],
        answer: 'B',
        explanation: '通过 Unlike centuries-old（与数百年老庙相反）和两周后消失双重线索，秒推 ephemeral = 短暂的、转瞬即逝的。'
      },
      {
        id: 'cc2',
        word: 'ubiquitous',
        sentence: 'Once regarded as an exotic gadget, QR-code menus have become so ubiquitous in Hong Kong diners that finding a printed booklet now feels like a novelty.',
        clueTip: '注意因果结构 so... that 找到纸质菜单反而显得稀奇！',
        options: ['A. Found everywhere', 'B. Difficult to scan', 'C. Outdated and broken', 'D. Restricted to luxury hotels'],
        answer: 'A',
        explanation: '纸质菜单反成稀罕物，说明二维码菜单已“无处不在（ubiquitous）”。'
      },
      {
        id: 'cc3',
        word: 'ambivalent',
        sentence: 'Longtime residents remain ambivalent about the new coastal promenade: they welcome the safer seawall yet mourn the loss of their quiet fishing pier.',
        clueTip: '冒号后精准解释：既欢迎 welcome 又哀叹 mourn！',
        options: ['A. Completely furious', 'B. Having mixed or conflicting feelings', 'C. Totally indifferent', 'D. Overjoyed and proud'],
        answer: 'B',
        explanation: '冒号后“又喜又忧”的对称结构直接锁定 ambivalent（心情矛盾的、爱恨交织的），是 B2 态度题最高频神词！'
      },
      {
        id: 'cc4',
        word: 'bolster',
        sentence: 'To bolster declining ridership on outlying island ferries, the operator introduced half-price weekend family passes.',
        clueTip: 'To + 目的动词，针对 declining（下滑的）客流推出半价优惠！',
        options: ['A. Strengthen and boost', 'B. Cancel permanently', 'C. Investigate secretly', 'D. Complicate unnecessarily'],
        answer: 'A',
        explanation: '针对客流下滑推优惠，目的必然是「提振、加强（bolster = boost/strengthen）」。'
      },
      {
        id: 'cc5',
        word: 'candour',
        sentence: 'Rather than hiding behind polished corporate jargon, the start-up founder spoke with refreshing candour about why her first recycling app failed.',
        clueTip: 'Rather than hiding behind polished jargon（不躲在粉饰术语后面）形成反义对照！',
        options: ['A. Open honesty and frankness', 'B. Technical complexity', 'C. Bitter resentment', 'D. Nervous hesitation'],
        answer: 'A',
        explanation: '不掩饰、坦承首次创业失败，对应 candour（坦率、直言不讳）。'
      },
      {
        id: 'cc6',
        word: 'alleviate',
        sentence: 'Planting shade trees along concrete schoolyards can significantly alleviate afternoon heat stress for students playing basketball.',
        clueTip: '种遮阴树对午后暑热压力（heat stress）起什么作用？',
        options: ['A. Measure accurately', 'B. Make less severe / ease', 'C. Ignore completely', 'D. Cause unexpectedly'],
        answer: 'B',
        explanation: '树荫必然“缓解、减轻（alleviate = ease/relieve）”高温压力。'
      }
    ],

    /* 特训 5：作者语气与反讽识别舱（6 题） */
    toneLab: [
      {
        id: 'tl1',
        excerpt: '"Nothing screams authentic urban relaxation quite like paying HK$68 for an iced matcha while perched on a stool engineered to give you backache after twelve minutes."',
        question: 'Which adjective BEST describes the writer\'s tone in this sentence?',
        options: ['A. Enthusiastic', 'B. Satirical / Ironic', 'C. Objective', 'D. Nostalgic'],
        answer: 'B',
        explanation: '【反讽识别】Nothing screams X quite like Y 是英语极其经典的反话句式，用“12分钟就腰酸的凳子配68元抹茶”辛辣讽刺高消费假放松。选 B（Satirical / Ironic）。'
      },
      {
        id: 'tl2',
        excerpt: '"While the pilot scheme trimmed plastic waste impressively in two schools, scaling it across four hundred crowded canteens will test both budgets and hygiene logistics."',
        question: 'What is the writer\'s attitude towards expanding the pilot scheme?',
        options: ['A. Cautiously realistic / Pragmatic', 'B. Hostile and dismissive', 'C. Blindly optimistic', 'D. Apologetic'],
        answer: 'A',
        explanation: '【精准态度词】既肯定试点成效（impressively），又冷静指出全港推广的预算与卫生考验，体现审慎务实（Cautiously realistic / Pragmatic）。'
      },
      {
        id: 'tl3',
        excerpt: '"Even today, the faint scent of toasted pineapple buns carries me straight back to Saturday mornings when my grandfather folded the newspaper beside our Formica table."',
        question: 'Which word BEST captures the mood of this excerpt?',
        options: ['A. Skeptical', 'B. Nostalgic', 'C. Alarmed', 'D. Indifferent'],
        answer: 'B',
        explanation: '【情感基调】气味唤起童年与祖父共度周末的温馨记忆，精准对应 Nostalgic（怀旧的、眷恋往昔的）。'
      },
      {
        id: 'tl4',
        excerpt: '"If we continue treating eight hours of sleep as a shameful luxury rather than biological maintenance, we should not act surprised when teenage burnout reaches crisis levels."',
        question: 'What is the writer\'s tone here?',
        options: ['A. Cautionary / Critical', 'B. Light-hearted', 'C. Neutral', 'D. Admiring'],
        answer: 'A',
        explanation: '【警示批判】使用假设警示句 If we continue... should not act surprised 及 crisis levels，明确表达告诫与批评（Cautionary / Critical）。'
      },
      {
        id: 'tl5',
        excerpt: '"Promoters promise that AI tutors will liberate every classroom overnight—a breathless claim we have heard before about interactive whiteboards, tablets, and MOOCs."',
        question: 'What is the writer\'s attitude towards the promoters\' promise?',
        options: ['A. Skeptical', 'B. Grateful', 'C. Sympathetic', 'D. Bewildered'],
        answer: 'A',
        explanation: '【质疑线索】形容口号为 breathless claim（吹得天花乱坠的宣称）并援引历次科技泡沫作类比，明显持怀疑态度（Skeptical）。'
      },
      {
        id: 'tl6',
        excerpt: '"Admittedly, the museum\'s virtual walkthrough cannot replicate the hush of standing beneath real temple beams; still, watching wheelchair-bound elders explore it with beaming eyes reminded me why access matters."',
        question: 'Which term BEST reflects the writer\'s overall stance?',
        options: ['A. Dismissive', 'B. Appreciative yet balanced', 'C. Pessimistic', 'D. Mocking'],
        answer: 'B',
        explanation: '【先让步后赞赏】Admittedly 承认局限，still 转折后被残障长者圆梦的笑容打动，展现客观而赞赏的平衡立场。'
      }
    ]
  };

  /* ==================== 3. 预置核心语境词库（32 词，含音标/同义替换/词根/语境句） ==================== */
  D.CORE_VOCAB = [
    { word: 'serendipity', ipa: '/ˌserənˈdɪpəti/', pos: 'n.', zh: '偶遇之喜、意外收获', synonyms: ['chance discovery', 'happy accident'], rootTip: 'B2 科技与文化评论高频王牌词', example: 'No algorithm trained solely on past clicks can manufacture genuine serendipity.', tag: 'Part B2' },
    { word: 'ambivalent', ipa: '/æmˈbɪvələnt/', pos: 'adj.', zh: '矛盾心理的、爱恨交织的', synonyms: ['conflicted', 'of mixed feelings'], rootTip: 'ambi(双)+val(价值)→ 两面拉扯', example: 'Residents feel ambivalent about tourism: grateful for income yet weary of crowds.', tag: '态度神词' },
    { word: 'pragmatic', ipa: '/præɡˈmætɪk/', pos: 'adj.', zh: '务实的、讲求实效的', synonyms: ['practical', 'realistic'], rootTip: 'HKEAA 态度题满分替换词（勿写 good）', example: 'The principal took a pragmatic approach by pairing unplugged days with a message desk.', tag: '态度神词' },
    { word: 'skeptical', ipa: '/ˈskeptɪkl/', pos: 'adj.', zh: '持怀疑态度的、存疑的', synonyms: ['doubtful', 'unconvinced'], rootTip: '英式可拼 sceptical，DSE 均认可', example: 'Critics remain skeptical about whether digital archives capture real street warmth.', tag: '态度神词' },
    { word: 'concede', ipa: '/kənˈsiːd/', pos: 'v.', zh: '（让步）承认', synonyms: ['admit', 'acknowledge'], rootTip: 'con+cede(让步)→ 先承认对方一点', example: 'She concedes that pixels can never replace real argon light above wet pavement.', tag: '议论动词' },
    { word: 'impoverish', ipa: '/ɪmˈpɒvərɪʃ/', pos: 'v.', zh: '使贫瘠、令……匮乏', synonyms: ['deplete', 'erode'], rootTip: 'im+pover(贫穷)+ish', example: 'Over-reliance on safe algorithms quietly impoverishes our shared cultural imagination.', tag: 'Part B2' },
    { word: 'resilient', ipa: '/rɪˈzɪliənt/', pos: 'adj.', zh: '具韧性的、抗压复原力强的', synonyms: ['robust', 'adaptable'], rootTip: 're(回)+sil(弹跳)→ 压弯后能弹回', example: 'A truly resilient metropolis allows its citizens both speed and safe places to pause.', tag: 'Part B2' },
    { word: 'calcify', ipa: '/ˈkælsɪfaɪ/', pos: 'v.', zh: '僵化、固化（原指钙化）', synonyms: ['harden', 'rigidify'], rootTip: 'calci(钙)+fy', example: 'In high-pressure districts, constant haste calcifies into an unspoken obligation.', tag: 'Part B2' },
    { word: 'ephemeral', ipa: '/ɪˈfemərəl/', pos: 'adj.', zh: '短暂的、转瞬即逝的', synonyms: ['fleeting', 'short-lived'], rootTip: 'ep+hemera(一天)→ 朝生暮死', example: 'Social media trends are notoriously ephemeral compared with neighbourhood craft.', tag: 'Part B2' },
    { word: 'ubiquitous', ipa: '/juːˈbɪkwɪtəs/', pos: 'adj.', zh: '无处不在的、司空见惯的', synonyms: ['everywhere', 'omnipresent'], rootTip: 'ubique(处处)+ous', example: 'QR-code menus have become ubiquitous across Hong Kong chain restaurants.', tag: 'Part B1/B2' },
    { word: 'egalitarian', ipa: '/iˌɡælɪˈteəriən/', pos: 'adj.', zh: '平等主义的、不阶层化的', synonyms: ['equal', 'classless'], rootTip: '法语 égal（平等）同源', example: 'Sharing tables in a cha chaan teng fosters a quiet egalitarian spirit.', tag: 'Part A/B2' },
    { word: 'prohibitively', ipa: '/prəˈhɪbətɪvli/', pos: 'adv.', zh: '高昂得令人望而却步地', synonyms: ['unaffordably', 'excessively'], rootTip: 'prohibit(阻止)→ 贵到拒人门外', example: 'Western hotel dining rooms were once prohibitively expensive for factory workers.', tag: 'Part A' },
    { word: 'nuanced', ipa: '/ˈnjuːɑːnst/', pos: 'adj.', zh: '细微多面的、有层次感的', synonyms: ['subtle', 'multi-layered'], rootTip: '形容观点辩证不极端', example: 'The anonymous survey revealed far more nuanced feelings than teachers expected.', tag: 'Part A/B2' },
    { word: 'sobering', ipa: '/ˈsəʊbərɪŋ/', pos: 'adj.', zh: '发人深省的、令人警醒的', synonyms: ['eye-opening', 'alarming'], rootTip: 'sober(清醒的)', example: 'Objective cognitive tests told a sobering story about weekend sleep recovery.', tag: 'Part B2' },
    { word: 'frictionless', ipa: '/ˈfrɪkʃənləs/', pos: 'adj.', zh: '无阻力的、便捷顺滑的', synonyms: ['seamless', 'effortless'], rootTip: 'friction(摩擦)+less', example: 'Lasting green habits require frictionless return stations outside MTR exits.', tag: 'Part A' },
    { word: 'glorify', ipa: '/ˈɡlɔːrɪfaɪ/', pos: 'v.', zh: '美化、过度颂扬', synonyms: ['romanticise', 'praise unduly'], rootTip: 'glory(荣誉)+fy，常含反讽批判', example: 'An exam culture that glorifies exhaustion overlooks the science of memory.', tag: 'Part B2' },
    { word: 'alleviate', ipa: '/əˈliːvieɪt/', pos: 'v.', zh: '缓解、减轻（痛楚/压力）', synonyms: ['ease', 'mitigate'], rootTip: 'al+levi(轻)→ 使变轻', example: 'Rooftop soil beds help alleviate urban heat island stress in Kwun Tong.', tag: '环保高频' },
    { word: 'bolster', ipa: '/ˈbəʊlstə(r)/', pos: 'v.', zh: '提振、加强支撑', synonyms: ['boost', 'reinforce'], rootTip: '原意“长枕/垫木”→ 托举加强', example: 'Community eco-tours can bolster local pride while protecting fragile wildlife.', tag: '议论动词' },
    { word: 'candour', ipa: '/ˈkændə(r)/', pos: 'n.', zh: '坦率、直言不讳', synonyms: ['frankness', 'honesty'], rootTip: '与 candid(坦诚的) 同源', example: 'Students spoke with refreshing candour about their struggle to stay offline.', tag: 'Part B2' },
    { word: 'dissonance', ipa: '/ˈdɪsənəns/', pos: 'n.', zh: '不协和、冲突碰撞', synonyms: ['discord', 'creative friction'], rootTip: 'dis(不)+son(声音)', example: 'Artistic breakthroughs often emerge from surprise and creative dissonance.', tag: 'Part B2' }
  ];

  /* ==================== 4. HKDSE Paper 1 考场高分策略锦囊 ==================== */
  D.EXAM_STRATEGIES = [
    {
      title: '⏱ 90 分钟黄金时间切分',
      badge: '考场统筹',
      points: [
        'Part A（必考，占 50%）：严格控制在 30–35 分钟内，追求高准确率不丢冤枉分。',
        'Part B1/B2（选答，占 50%）：预留 50 分钟精做，最后留 5 分钟专查 Summary Cloze 词性与单复数拼写。'
      ]
    },
    {
      title: '⚖️ Part B1 vs B2 科学选卷法则',
      badge: '决策指南',
      points: [
        'Part B1 最高封顶 Level 4，适合目标稳 3 冲 4、长难句速度尚待提升的同学。',
        'Part B2 可直冲 Level 5 / 5* / 5**，即使目标 Lv 4+，若平时 B2 得分率稳定 > 52%，冲 B2 往往更具性价比。'
      ]
    },
    {
      title: '🚫 阅卷官 3 大零分红线',
      badge: '防丢分铁律',
      points: [
        'Blind Lifting（盲抄原文）：见到 Explain / In your own words 照抄整句极易 0 分，必须做同义改写！',
        '模糊态度词：问 Writer\'s tone 写 positive / negative / good / bad 统统不给分，必须用 skeptical / ironic / pragmatic 等精确词。',
        'Summary Cloze 未变形：找对原文词但忘了改三单、过去式或名词形式，直接扣分！'
      ]
    },
    {
      title: '🎯 顺序定位 + 剥洋葱两步杀',
      badge: '提速秘笈',
      points: [
        'Paper 1 题目 95% 按段落顺序推进：卡在 Q6 时，先找 Q5 与 Q7 的定位句，Q6 答案必然夹在两者之间！',
        '遇 40 词以上 B2 长难句，第一时间用括弧跳过双逗号插入语与破折号举例，秒抓主谓宾骨架。'
      ]
    }
  ];
})(window);
