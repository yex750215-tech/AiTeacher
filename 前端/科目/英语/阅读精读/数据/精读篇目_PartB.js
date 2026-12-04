/**
 * HKDSE Paper 1 阅读精读资源库 — Part B1 浅阶冲四（3 篇）& Part B2 冲星夺五（3 篇）
 */
(function (global) {
  'use strict';
  const D = (global.DseReadData = global.DseReadData || {});

  D.PART_B_PASSAGES = [
    /* ==================== Part B1 浅阶篇目（3 篇） ==================== */
    {
      id: 'pb1_01',
      part: 'Part B1',
      taskLabel: 'Part B1 · Text 1',
      yearTag: '2026 生态专题',
      category: '环保城建',
      level: 'Lv 3-4',
      textType: '人物访谈 Interview',
      wordCount: 334,
      readMinutes: 14,
      titleZh: '大澳棚屋生态导赏员手记',
      titleEn: "Tides and Timber: A Young Eco-Guide's Diary in Tai O",
      summary: '跟随返乡青年在大澳水乡开展可持续生态导赏，化解打卡游客噪音困扰，守护中华白海豚与棚屋生活尊严。',
      skillsFocus: ['人物观点提取', '因果定位', 'T/F/NG', '实用改写'],
      authorTone: '真诚质朴且富含使命感 (Sincere and dedicated)',
      toneArc: ['返乡契机', '过度旅游烦恼', '慢游导赏设计', '社区共赢愿景'],
      paragraphs: [
        {
          id: 'p1',
          lineStart: 1,
          roleTag: '人物引入',
          mainIdeaZh: '24 岁大澳青年辞去市区市场工作返乡，创办小团生态导赏。',
          en: 'At twenty-four, Winnie Ho surprised her university classmates by leaving a marketing job in Causeway Bay to return to Tai O, the historic stilt-house fishing village where her grandparents once dried salted fish. Instead of opening another souvenir stall, she founded TideWalk—a small-group eco-tour initiative designed to teach visitors how tidal creeks, mangroves, and timber homes coexist.',
          zh: '二十四岁的何咏仪辞去铜锣湾的市场推广工作，回到祖父母昔日晒咸鱼的大澳历史棚屋渔村，令大学同学颇感意外。她没有再开一间手信摊，而是创办了“潮步导赏”——一个旨在向访客讲解潮汐水道、红树林与木构棚屋如何共生的精品小团生态游项目。',
          toneWords: ['surprised', 'historic', 'coexist'],
          refTargets: [
            { pronoun: 'she', antecedent: 'Winnie Ho', note: '指代主人公何咏仪。' }
          ]
        },
        {
          id: 'p2',
          lineStart: 9,
          roleTag: '旅游痛点',
          mainIdeaZh: '周末打卡游客涌入窄巷、随意推门拍照，令长者居民倍感滋扰。',
          en: 'On sunny weekends, narrow wooden bridges in Tai O can feel as packed as an MTR platform. While day-trippers bring welcome income to snack vendors, Winnie noticed growing tension between tourists and elderly residents. Some sightseers leaned over private balconies for selfies or flew noisy drones inches from kitchen windows, treating living neighbourhoods like an open-air film set.',
          zh: '晴朗的周末，大澳狭窄的木桥挤得堪比港铁月台。虽然一日游旅客为小吃摊带来了可观收入，但咏仪察觉到游客与长者居民之间的摩擦日益加剧。部分观光客探身攀上私人露台自拍，或在距离厨房窗户仅几寸处操控嘈杂的航拍机，把真实居住的社区当成了露天片场。',
          toneWords: ['packed', 'growing tension', 'open-air film set'],
          refTargets: [
            { pronoun: 'living neighbourhoods', antecedent: 'the Tai O stilt-house homes where elderly residents actually live', note: '与 open-air film set（露天片场）形成鲜明对比。' }
          ]
        },
        {
          id: 'p3',
          lineStart: 17,
          roleTag: '解方实践',
          mainIdeaZh: '小团实行“静音漫步”与海豚安全观测规范，引导旅客聆听水乡生态。',
          en: 'TideWalk caps every tour at eight participants and begins with a simple etiquette pledge: voices low, no uninvited doorway photos, and reusable bottles only. Rather than promising guaranteed sightings of Chinese white dolphins, Winnie uses hydrophones—underwater microphones—so guests can listen to snapping shrimp beneath the stilts while learning why calmer boat traffic protects marine habitats.',
          zh: '“潮步导赏”将每团人数上限设为八人，出发前先签一份简易礼仪公约：轻声细语、不擅拍民居门口、只用环保水樽。咏仪并不承诺包看中华白海豚，而是借助水下麦克风，让访客聆听棚屋下枪虾发出的噼啪声，同时了解减速航行如何守护海洋栖息地。',
          toneWords: ['caps', 'etiquette pledge', 'Rather than promising'],
          refTargets: [
            { pronoun: 'underwater microphones', antecedent: 'hydrophones', note: '破折号内直接给出专业生词 hydrophones 的语境定义！' }
          ]
        },
        {
          id: 'p4',
          lineStart: 25,
          roleTag: '双向治愈',
          mainIdeaZh: '尊重式导赏消融了戒心，连老街坊也开始热情分享传统晒咸蛋黄手艺。',
          en: 'Slowly, the respectful approach has melted local scepticism. Several retired fishermen who once shut their wooden shutters at noon now greet Winnie\'s groups warmly and demonstrate how duck eggs are cured in sea salt. "Tourism does not have to drain a village," Winnie smiles. "When visitors arrive with curiosity instead of haste, both the place and the guests leave richer."',
          zh: '渐渐地，这种充满尊重的做法融化了街坊的戒心。几位过去一到中午便紧闭木窗的退休渔民，如今会热情向咏仪的导赏团挥手，还现场示范海盐腌制咸鸭蛋的手艺。“旅游业不必透支一座村落，”咏仪笑道，“当访客带着好奇而非匆忙前来，地方与旅人都会满载而归。”',
          toneWords: ['melted local scepticism', 'warmly', 'drain', 'leave richer'],
          refTargets: [
            { pronoun: 'the respectful approach', antecedent: 'TideWalk\'s small-group, quiet, etiquette-guided eco-tours', note: '回指第 3 段的礼仪小团生态游做法。' }
          ]
        }
      ],
      questions: [
        {
          id: 'q1',
          type: 'mcq',
          paraIdx: 1,
          marks: 1,
          prompt: 'Why does Winnie compare some tourists\' behaviour to visiting an "open-air film set" (Paragraph 2)?',
          options: [
            'A. Film crews frequently rent Tai O stilt houses for movies.',
            'B. Tourists focus on taking photos while forgetting real residents live there.',
            'C. Elderly residents dress up in traditional costumes for visitors.',
            'D. Entrance tickets are charged at the wooden bridges.'
          ],
          answer: 'B',
          evidence: 'leaned over private balconies for selfies or flew noisy drones inches from kitchen windows, treating living neighbourhoods like an open-air film set.',
          explanation: '【修辞理解】把居民真实生活的家园当成“片场”，讽刺部分游客只顾打卡拍摄而漠视居民隐私与生活尊严。选 B。'
        },
        {
          id: 'q2',
          type: 'tfng',
          paraIdx: 2,
          marks: 1,
          prompt: 'Decide if the following statement is True (T), False (F) or Not Given (NG): TideWalk guarantees that every participant will see Chinese white dolphins during the tour.',
          answer: 'F',
          evidence: 'Rather than promising guaranteed sightings of Chinese white dolphins, Winnie uses hydrophones',
          explanation: '【反转词 Rather than】原文明确说「与其承诺包看白海豚，不如用水听器听海洋生态」，与题干 guarantees 直接相反，选 False。'
        },
        {
          id: 'q3',
          type: 'cloze',
          paraIdx: 3,
          marks: 2,
          prompt: 'Complete the summary using ONE word from Paragraph 4: Winnie\'s considerate tour style gradually overcame residents\' ________, encouraging retired fishermen to share local traditions.',
          answer: 'scepticism',
          accept: ['scepticism', 'skepticism'],
          posHint: '不可数名词 (n.)，位于所有格 residents\' 后',
          evidence: 'the respectful approach has melted local scepticism.',
          explanation: '【同义替换定位】overcame = melted；considerate = respectful，因此直接锁定名词 scepticism（怀疑、戒心）。'
        },
        {
          id: 'q4',
          type: 'short',
          paraIdx: 2,
          marks: 2,
          prompt: 'State TWO rules included in TideWalk\'s etiquette pledge (Paragraph 3).',
          answer: 'Participants must keep their voices low and avoid taking photos of doorways without permission (or only bring reusable bottles).',
          keywords: ['voice', 'low', 'quiet', 'photo', 'doorway', 'reusable', 'bottle'],
          evidence: 'voices low, no uninvited doorway photos, and reusable bottles only.',
          explanation: '【信息提取】任选三条礼仪公约中的两条即可得分：① 压低音量；② 不未经许可拍摄民居门口；③ 仅携带可重用水瓶。'
        }
      ],
      syntaxHighlights: [
        {
          paraIdx: 2,
          sentence: 'Rather than promising guaranteed sightings of Chinese white dolphins, Winnie uses hydrophones—underwater microphones—so guests can listen to snapping shrimp beneath the stilts while learning why calmer boat traffic protects marine habitats.',
          coreSkeleton: 'Winnie uses hydrophones so guests can listen to snapping shrimp.',
          zh: '咏仪并不承诺包看中华白海豚，而是借助水下麦克风让客人聆听棚屋下的枪虾声，同时了解减速船运为何能保护海洋栖息地。',
          clauses: [
            { text: 'Rather than promising guaranteed sightings of Chinese white dolphins,', role: '对比状语', isCore: false, zh: '与其承诺包看中华白海豚', note: 'Rather than + V-ing 构成地道对比' },
            { text: 'Winnie uses hydrophones', role: '核心主干', isCore: true, zh: '咏仪使用水听器', note: '核心主谓宾' },
            { text: '—underwater microphones—', role: '同位语解释', isCore: false, zh: '即水下麦克风', note: '双破折号解释生词' },
            { text: 'so guests can listen to snapping shrimp beneath the stilts while learning why calmer boat traffic protects marine habitats.', role: '目的+伴随从句', isCore: false, zh: '让访客聆听枪虾声并了解减速航运的保育作用', note: 'so 引导结果/目的状语从句' }
          ],
          writingTemplate: 'Rather than promising [浮夸噱头], [主体] uses [创新方式] so participants can [沉浸体验] while learning why [深层意义].',
          sampleImitation: 'Rather than promising effortless test hacks, our reading club uses peer discussions so students can enjoy classic essays while learning why careful evidence matters.'
        }
      ],
      paraphrases: [
        { original: 'caps every tour at eight', examVersion: 'limits each group to a maximum of eight', note: 'cap 作动词表示“设上限”' },
        { original: 'uninvited doorway photos', examVersion: 'taking pictures of homes without permission', note: '形容词短语化为动宾解释' },
        { original: 'melted local scepticism', examVersion: 'gradually eased residents\' doubts', note: '比喻性动词 melt 转为中性动词 ease/overcome' }
      ],
      vocab: [
        { word: 'coexist', ipa: '/ˌkəʊɪɡˈzɪst/', pos: 'v.', zh: '共存、和谐共处', synonyms: ['live together', 'harmonise'], collocation: 'mangroves and homes coexist', rootTip: 'co(共同)+exist(存在)' },
        { word: 'etiquette', ipa: '/ˈetɪket/', pos: 'n.', zh: '礼仪规范、行为守则', synonyms: ['manners', 'protocol'], collocation: 'etiquette pledge', rootTip: '社会文化类阅读常考词' },
        { word: 'hydrophones', ipa: '/ˈhaɪdrəfəʊnz/', pos: 'n.', zh: '水下听音器、水下麦克风', synonyms: ['underwater microphones'], collocation: 'use hydrophones', rootTip: 'hydro(水)+phone(声音)' },
        { word: 'scepticism', ipa: '/ˈskeptɪsɪzəm/', pos: 'n.', zh: '怀疑态度、戒心', synonyms: ['doubt', 'mistrust'], collocation: 'melt local scepticism', rootTip: '英式拼写 scepticism / 美式 skepticism 均接受' },
        { word: 'haste', ipa: '/heɪst/', pos: 'n.', zh: '匆忙、仓促', synonyms: ['rush', 'hurry'], collocation: 'curiosity instead of haste', rootTip: '与 hasty（草率的）同源' }
      ]
    },

    {
      id: 'pb1_02',
      part: 'Part B1',
      taskLabel: 'Part B1 · Text 2',
      yearTag: '2025 社区创生',
      category: '香港社会',
      level: 'Lv 3-4',
      textType: '社区报导 Feature',
      wordCount: 330,
      readMinutes: 14,
      titleZh: '观塘工厦屋顶农场：混凝土森林里的绿色课堂',
      titleEn: 'Harvesting Above the Traffic: Rooftop Farming in Kwun Tong',
      summary: '探索香港观塘旧工业大厦天台变身都市农圃的故事：如何为上班族减压、为大厦降温并连接邻里。',
      skillsFocus: ['信息归纳', 'T/F/NG', '语境猜词', '原因提炼'],
      authorTone: '明快积极、充满生机 (Upbeat and encouraging)',
      toneArc: ['天台反差画面', '微气候降温效益', '午休农耕疗愈', '推广限制与展望'],
      paragraphs: [
        {
          id: 'p1',
          lineStart: 1,
          roleTag: '反差引入',
          mainIdeaZh: '观塘车水马龙的旧工厦十六楼天台，藏着一片生机勃勃的有机菜园。',
          en: 'Sixteen storeys above the honking minibuses of Hoi Yuen Road in Kwun Tong, rows of cherry tomatoes, basil, and purple okra sway gently in the harbour breeze. What used to be a sun-baked expanse of cracked grey concrete atop a 1970s factory building has been transformed into SkyPlot, a community rooftop farm run by retired engineers and local office workers.',
          zh: '在观塘开源道喇叭声不绝的小巴车流十六层高空之上，一排排车厘茄、罗勒与紫秋葵在海风中轻轻摇曳。这座建于七十年代的工业大厦天台昔日只是烈日暴晒的龟裂灰水泥地，如今已蜕变为由退休工程师与附近上班族共同打理的“天际农圃”。',
          toneWords: ['sway gently', 'sun-baked', 'transformed'],
          refTargets: [
            { pronoun: 'What used to be a sun-baked expanse...', antecedent: 'the rooftop of a 1970s factory building', note: '主语从句指代旧工厦天台昔日面貌。' }
          ]
        },
        {
          id: 'p2',
          lineStart: 9,
          roleTag: '生态效益',
          mainIdeaZh: '天台植被不仅提供零碳蔬果，还显著降低顶层室内温度并蓄滞雨水。',
          en: 'Beyond supplying fresh produce with virtually zero food miles, the rooftop planters serve an unexpected architectural function. Thermal sensors installed by a university team revealed that soil beds lower roof surface temperatures by up to six degrees Celsius during August afternoons, trimming air-conditioning bills for the design studios directly downstairs. During heavy summer downpours, the planters also absorb rainwater that would otherwise overwhelm street drains.',
          zh: '除了提供近乎零食物里程的新鲜蔬果，天台种植箱还发挥着意想不到的建筑功能。大学团队安装的红外传感器显示，八月午后泥土花槽可令天台表面温度降低高达六摄氏度，为楼下设计室省下可观冷气费。盛夏暴雨期间，种植箱还能吸收雨水，减轻街道渠网的排洪压力。',
          toneWords: ['unexpected', 'trimming', 'overwhelm'],
          refTargets: [
            { pronoun: 'the planters', antecedent: 'the rooftop soil beds / planting containers', note: '回指前文屋顶种植箱。' }
          ]
        },
        {
          id: 'p3',
          lineStart: 18,
          roleTag: '心理疗愈',
          mainIdeaZh: '高压白领利用午休二十分钟除草浇水，通过照料植物重获节奏感与社交联结。',
          en: 'For many subscribers who rent a two-metre plot, however, the real harvest is psychological. Accountant Kelvin Tse spends twenty minutes every Tuesday and Thursday weeding lettuce before returning to spreadsheets. "Office deadlines demand instant results," he notes, "whereas a tomato plant stubbornly refuses to hurry. Watching something grow slowly reminds me to breathe."',
          zh: '然而对许多租用两米菜畦的会员而言，真正的收获在心灵层面。会计师谢家明逢周二、周四都会花二十分钟给生菜除草，再回去面对电子表格。“职场死线总要求立竿见影，”他说，“但番茄苗偏偏拒绝催促。看着生命慢慢生长，提醒着我要学会深呼吸。”',
          toneWords: ['real harvest', 'stubbornly refuses', 'breathe'],
          refTargets: [
            { pronoun: 'the real harvest', antecedent: 'psychological relief and mindfulness from gardening', note: '暗喻「心灵上的减压收获」而非单纯农作物。' }
          ]
        },
        {
          id: 'p4',
          lineStart: 26,
          roleTag: '扩展瓶颈',
          mainIdeaZh: '旧楼承重审批与台风防风要求仍是复制推广的主要门槛。',
          en: 'Scaling rooftop agriculture across Hong Kong still faces practical hurdles, including structural weight limits on older buildings and typhoon-proofing regulations. Even so, SkyPlot\'s founders have partnered with three neighbouring primary schools so children can compost canteen fruit peels into fertiliser—turning idle skylines into living classrooms.',
          zh: '在全港推广屋顶农业仍面临实际门槛，包括旧楼天台承重上限以及防台风加固规定。即便如此，“天际农圃”创办人已与三所邻近小学合作，让学童把饭堂果皮堆肥成有机肥料——将闲置天际线转化为鲜活的自然课堂。',
          toneWords: ['practical hurdles', 'Even so', 'living classrooms'],
          refTargets: [
            { pronoun: 'idle skylines', antecedent: 'unused concrete rooftops across the city', note: '喻指香港大量闲置的混凝土大厦天台。' }
          ]
        }
      ],
      questions: [
        {
          id: 'q1',
          type: 'mcq',
          paraIdx: 1,
          marks: 1,
          prompt: 'According to Paragraph 2, how do the rooftop planters benefit the design studios downstairs?',
          options: [
            'A. They provide free salads for studio meetings.',
            'B. They cool the roof and help reduce electricity costs for air conditioning.',
            'C. They block traffic noise from Hoi Yuen Road.',
            'D. They allow studio staff to rent cheaper parking spaces.'
          ],
          answer: 'B',
          evidence: 'lower roof surface temperatures by up to six degrees Celsius ... trimming air-conditioning bills for the design studios directly downstairs.',
          explanation: '【同义改写】trimming air-conditioning bills = reduce electricity costs for air conditioning。选 B。'
        },
        {
          id: 'q2',
          type: 'tfng',
          paraIdx: 2,
          marks: 1,
          prompt: 'Decide if the following statement is True (T), False (F) or Not Given (NG): Kelvin Tse sells his home-grown tomatoes to restaurants in Kwun Tong.',
          answer: 'NG',
          evidence: 'Accountant Kelvin Tse spends twenty minutes every Tuesday and Thursday weeding lettuce',
          explanation: '【NG 排雷】原文仅提及谢家明利用午休照料蔬菜以减压，丝毫未提是否售卖农产品，切忌臆测，选 Not Given。'
        },
        {
          id: 'q3',
          type: 'cloze',
          paraIdx: 3,
          marks: 2,
          prompt: 'Complete the note using ONE word from Paragraph 4: Two main obstacles to expanding rooftop farms are building weight restrictions and ________ safety rules.',
          answer: 'typhoon-proofing',
          accept: ['typhoon-proofing', 'typhoon'],
          posHint: '名词/复合形容词，修饰 safety rules',
          evidence: 'including structural weight limits on older buildings and typhoon-proofing regulations.',
          explanation: '【精准定位】obstacles = hurdles；weight restrictions = weight limits，对应并列第二障碍 typhoon-proofing。'
        },
        {
          id: 'q4',
          type: 'short',
          paraIdx: 2,
          marks: 2,
          prompt: 'Why does Kelvin Tse find gardening helpful compared with his accounting job?',
          answer: 'Because his office job pressures him for immediate results, whereas plants grow at their own unhurried pace and remind him to slow down and relax.',
          keywords: ['instant', 'hurry', 'slow', 'pace', 'relax', 'breathe', 'deadline'],
          evidence: 'Office deadlines demand instant results ... whereas a tomato plant stubbornly refuses to hurry. Watching something grow slowly reminds me to breathe.',
          explanation: '【对比逻辑提炼】抓住转折词 whereas 两侧对比：职场追求即时产出 vs 植物按自然慢节奏生长，带来心理舒缓。'
        }
      ],
      syntaxHighlights: [
        {
          paraIdx: 1,
          sentence: 'Thermal sensors installed by a university team revealed that soil beds lower roof surface temperatures by up to six degrees Celsius during August afternoons, trimming air-conditioning bills for the design studios directly downstairs.',
          coreSkeleton: 'Thermal sensors revealed that soil beds lower roof surface temperatures.',
          zh: '大学团队安装的红外传感器显示，八月午后泥土花槽可令天台表面降温高达六摄氏度，从而为楼下设计室削减冷气开支。',
          clauses: [
            { text: 'Thermal sensors', role: '主语', isCore: true, zh: '红外温度传感器', note: '核心主语' },
            { text: 'installed by a university team', role: '过去分词后置定语', isCore: false, zh: '由大学团队安装的', note: '修饰 sensors' },
            { text: 'revealed that soil beds lower roof surface temperatures by up to six degrees Celsius during August afternoons,', role: '谓语+宾语从句', isCore: true, zh: '显示泥土花槽可使八月午后屋顶降温多达六度', note: 'by up to 表“幅度高达”' },
            { text: 'trimming air-conditioning bills for the design studios directly downstairs.', role: '现在分词结果状语', isCore: false, zh: '从而为楼下设计室削减空调电费', note: '顺承结果，极佳的环保议论文句式' }
          ],
          writingTemplate: '[研究/监测] installed by [机构] revealed that [环保举措] lower [指标] by up to [数据], trimming [成本/负担] for [受益群体].',
          sampleImitation: 'Smart metres installed by the campus team revealed that automated lighting lowers evening power usage by up to forty per cent, trimming annual utility bills for the school.'
        }
      ],
      paraphrases: [
        { original: 'trimming air-conditioning bills', examVersion: 'cutting cooling electricity expenses', note: 'trim 原意修剪，喻指“削减开支”' },
        { original: 'overwhelm street drains', examVersion: 'overload the city drainage system', note: 'overwhelm = 使不堪重负' },
        { original: 'practical hurdles', examVersion: 'real-world obstacles / barriers', note: 'hurdle 栏杆 → 障碍难关' }
      ],
      vocab: [
        { word: 'expanse', ipa: '/ɪkˈspæns/', pos: 'n.', zh: '广阔区域、大片面积', synonyms: ['stretch', 'area'], collocation: 'sun-baked expanse', rootTip: 'expand(扩展)的名词形式' },
        { word: 'thermal', ipa: '/ˈθɜːml/', pos: 'adj.', zh: '热的、热能的', synonyms: ['heat-related'], collocation: 'thermal sensors', rootTip: 'therm(热)+al' },
        { word: 'trimming', ipa: '/ˈtrɪmɪŋ/', pos: 'v.', zh: '削减、缩减', synonyms: ['cutting', 'reducing'], collocation: 'trimming bills', rootTip: '商业与环保报导高频词' },
        { word: 'overwhelm', ipa: '/ˌəʊvəˈwelm/', pos: 'v.', zh: '压垮、令……不堪重负', synonyms: ['overload', 'swamp'], collocation: 'overwhelm drains', rootTip: 'over(超过)+whelm(淹没)' },
        { word: 'hurdles', ipa: '/ˈhɜːdlz/', pos: 'n.', zh: '障碍、难关', synonyms: ['obstacles', 'barriers'], collocation: 'practical hurdles', rootTip: '跨栏运动中的“栏架”引申义' }
      ]
    },

    {
      id: 'pb1_03',
      part: 'Part B1',
      taskLabel: 'Part B1 · Text 3 (双观点论坛)',
      yearTag: '2026 科技思辨',
      category: '科技哲学',
      level: 'Lv 4',
      textType: '正反双观点论坛 Forum Debate',
      wordCount: 358,
      readMinutes: 15,
      titleZh: 'AI 笔记神器：学习拐杖还是思维减负？',
      titleEn: 'Smart Notes or Lazy Minds? Students Debate AI Study Assistants',
      summary: '还原 HKDSE 常见双源观点对读题型：正反两方香港高中生激辩 AI 一键总结课件究竟赋能效率还是掏空思考。',
      skillsFocus: ['人物观点配对', '立场态度识别', '反证推理', '双文对比'],
      authorTone: '正反交锋、平衡思辨 (Balanced multi-perspective debate)',
      toneArc: ['论坛议题背景', '正方效率赋能', '反方思考退化', '教师折中准则'],
      paragraphs: [
        {
          id: 'p1',
          lineStart: 1,
          roleTag: '议题引入',
          mainIdeaZh: 'AI 摘要工具在校园爆红，引发“高效减负”与“认知惰性”的校园大讨论。',
          en: 'Across Hong Kong secondary schools, AI note-taking apps that condense a forty-page history chapter into ten tidy bullet points have become the hottest study shortcut. Ahead of this year\'s mock exams, the Youth Post invited two Form Five students and a veteran English teacher to debate whether automated summaries sharpen learning or hollow it out.',
          zh: '在香港各中学，能把四十页历史章节浓缩成十条工整要点的 AI 笔记软件，已成为最炙手可热的学习捷径。今年模拟考前夕，《青年邮报》邀请两位中五学生与一位资深英文教师展开辩论：自动摘要究竟是在磨砺学习，还是在掏空学习？',
          toneWords: ['shortcut', 'sharpen', 'hollow it out'],
          refTargets: [
            { pronoun: 'it', antecedent: 'learning', note: '指代前文名词 learning（学习本身）。' }
          ]
        },
        {
          id: 'p2',
          lineStart: 8,
          roleTag: '正方观点 · Ethan',
          mainIdeaZh: '中五生 Ethan 认为 AI 像“智能荧光笔”，省去机械抄写后能腾出时间做深度刷题。',
          en: '[Viewpoint A — Ethan Lam, S5] "Critics assume that using AI means dodging work, which misses the point completely. Between four electives and choir rehearsals, my evenings are tightly budgeted. Asking an AI assistant to organise messy lecture slides into a clean timeline lets me spend my energy testing myself on past papers instead of copying dates mindlessly. Used wisely, it is a tireless study partner—not a cheat sheet."',
          zh: '【观点 A — 林毅恒，中五】“批评者总以为用 AI 就是偷懒逃避，这完全抓错了重点。四门选修科加上合唱团排练，我的每个夜晚都分秒必争。让 AI 助手把凌乱的课堂幻灯片整理成清晰时间轴，能让我把精力花在刷历年真题自测上，而非机械抄写年份。只要善加利用，它是永不疲倦的学习拍档，而非作弊小抄。”',
          toneWords: ['misses the point completely', 'mindlessly', 'tireless study partner'],
          refTargets: [
            { pronoun: 'which', antecedent: 'the assumption that using AI means dodging work', note: '非限制性定语从句指代前面整个主句假设。' }
          ]
        },
        {
          id: 'p3',
          lineStart: 17,
          roleTag: '反方观点 · Chloe',
          mainIdeaZh: '中五生 Chloe 警告：跳过亲手筛选重点的“挣扎过程”，记忆根本无法内化。',
          en: '[Viewpoint B — Chloe Yip, S5] "I tried relying on AI revision guides last term and learned a painful lesson in the exam hall. Everything looked crystal clear on my tablet the night before, yet when confronted with an unfamiliar essay prompt, my mind went blank. Summarising a dense text yourself feels slow precisely because struggling to decide what matters is how your brain actually stores knowledge. Outsourcing that struggle leaves you with borrowed sentences you cannot defend."',
          zh: '【观点 B — 叶可儿，中五】“上学期我试过依赖 AI 温习笔记，结果在考场吃了苦头。考前夜晚平板上每条要点都看似一目了然，可真正面对陌生作文题时，我脑中一片空白。亲手归纳晦涩文本之所以显得慢，恰恰因为纠结‘何为重点’的挣扎过程，正是大脑真正固化知识的方式。把这份挣扎外包出去，留下的只是你无法融会贯通的借来词句。”',
          toneWords: ['painful lesson', 'went blank', 'Outsourcing that struggle', 'borrowed sentences'],
          refTargets: [
            { pronoun: 'that struggle', antecedent: 'struggling to decide what matters when summarising a dense text', note: '回指前句筛选要点的思维挣扎过程。' }
          ]
        },
        {
          id: 'p4',
          lineStart: 27,
          roleTag: '教师建言 · Ms. Cheung',
          mainIdeaZh: '张老师提出“先手写草图、再请 AI 查漏”原则，将 AI 用作反馈镜而非替代品。',
          en: '[Educator\'s Note — Ms. Cheung] "Both Ethan and Chloe highlight half of the truth. My classroom rule is simple: draft your own three-sentence summary first, then ask AI to spot what you overlooked or misread. When technology acts as a mirror after effort rather than a substitute before effort, students gain speed without surrendering independent thought."',
          zh: '【教师寄语 — 张老师】“毅恒与可儿各自道出了半边真相。我的课堂原则很简单：先自己写出三句摘要，再请 AI 找出你遗漏或误读之处。当科技在付出努力之后充当一面反馈之镜，而非在努力之前充当替代品时，学生就能兼得效率而不丧失独立思考。”',
          toneWords: ['half of the truth', 'mirror', 'substitute', 'without surrendering'],
          refTargets: [
            { pronoun: 'a mirror', antecedent: 'an AI tool that reflects gaps after a student drafts their own summary', note: '精准隐喻 AI 应承担的诊断复盘角色。' }
          ]
        }
      ],
      questions: [
        {
          id: 'q1',
          type: 'matching',
          paraIdx: 2,
          marks: 1,
          prompt: 'Who holds the view that "feeling confident while reading a neat AI summary can create a false illusion of mastery"?',
          options: [
            'A. Ethan Lam',
            'B. Chloe Yip',
            'C. Ms. Cheung',
            'D. None of the speakers'
          ],
          answer: 'B',
          evidence: 'Everything looked crystal clear on my tablet the night before, yet when confronted with an unfamiliar essay prompt, my mind went blank.',
          explanation: '【人物观点配对】Chloe 亲身经历“考前看着全懂、考场大脑空白”，正是「虚假掌握感（illusion of mastery）」的精准同义改写。选 B。'
        },
        {
          id: 'q2',
          type: 'mcq',
          paraIdx: 1,
          marks: 1,
          prompt: 'What is Ethan\'s attitude towards critics of AI study tools?',
          options: [
            'A. Apologetic',
            'B. Indifferent',
            'C. Dismissive',
            'D. Grateful'
          ],
          answer: 'C',
          evidence: 'Critics assume that using AI means dodging work, which misses the point completely.',
          explanation: '【态度词辨析】misses the point completely（完全抓错重点）语气果断反驳，体现不以为然/驳斥态度（Dismissive）。'
        },
        {
          id: 'q3',
          type: 'cloze',
          paraIdx: 3,
          marks: 2,
          prompt: 'Complete Ms. Cheung\'s advice using ONE word from Paragraph 4: Students should treat AI as a reflective ________ to check their own drafts rather than a replacement for initial thinking.',
          answer: 'mirror',
          accept: ['mirror'],
          posHint: '单数可数名词 (n.)，与 replacement (substitute) 形成对比',
          evidence: 'When technology acts as a mirror after effort rather than a substitute before effort',
          explanation: '【对比定位】replacement = substitute，与之形成对立比喻的词正是 mirror。'
        },
        {
          id: 'q4',
          type: 'short',
          paraIdx: 2,
          marks: 2,
          prompt: 'In your own words, explain why Chloe thinks slow manual summarising is actually valuable.',
          answer: 'Because actively weighing and selecting key ideas forces the brain to process and retain information deeply.',
          keywords: ['decide', 'select', 'brain', 'store', 'memory', 'retain', 'process'],
          evidence: 'struggling to decide what matters is how your brain actually stores knowledge.',
          explanation: '【Paraphrase 要点】切忌照抄 stores knowledge，可改写为 retains / internalises information deeply，并点出「主动筛选重点」的认知价值。'
        }
      ],
      syntaxHighlights: [
        {
          paraIdx: 2,
          sentence: 'Summarising a dense text yourself feels slow precisely because struggling to decide what matters is how your brain actually stores knowledge.',
          coreSkeleton: 'Summarising a dense text feels slow because struggling is how your brain stores knowledge.',
          zh: '亲手归纳晦涩文章之所以显得慢，恰恰因为纠结筛选何为重点的挣扎过程，正是大脑真正储存知识的方式。',
          clauses: [
            { text: 'Summarising a dense text yourself feels slow', role: '核心主句', isCore: true, zh: '亲手总结高密度文本感觉很慢', note: '动名词短语作主语' },
            { text: 'precisely because', role: '强调原因连词', isCore: false, zh: '恰恰因为', note: 'precisely 加强因果论证力度，5** 作文利器！' },
            { text: 'struggling to decide what matters is how your brain actually stores knowledge.', role: '原因状语从句（含表语从句）', isCore: true, zh: '纠结判断重点正是大脑储存知识的方式', note: '套嵌动名词主语 + how 表语从句' }
          ],
          writingTemplate: '[耗时做法] feels slow precisely because struggling to [认知动作] is how [核心能力] actually develops.',
          sampleImitation: 'Revising an essay by hand feels slow precisely because struggling to sharpen imprecise words is how authentic critical voice actually develops.'
        }
      ],
      paraphrases: [
        { original: 'dodging work', examVersion: 'avoiding effort / being lazy', note: 'dodge = 躲避、逃避' },
        { original: 'outsourcing that struggle', examVersion: 'delegating mental effort to technology', note: 'outsource 商业词引申为“把思考外包”' },
        { original: 'without surrendering independent thought', examVersion: 'while preserving autonomous thinking', note: 'surrender = 放弃、交出' }
      ],
      vocab: [
        { word: 'condense', ipa: '/kənˈdens/', pos: 'v.', zh: '浓缩、精简', synonyms: ['compress', 'abridge'], collocation: 'condense a chapter', rootTip: 'con+dense(密集)→ 压缩精炼' },
        { word: 'dodging', ipa: '/ˈdɒdʒɪŋ/', pos: 'v.', zh: '躲避、逃避责任', synonyms: ['evading', 'shunning'], collocation: 'dodging hard work', rootTip: '生动口语化书面动词' },
        { word: 'outsourcing', ipa: '/ˈaʊtsɔːsɪŋ/', pos: 'n./v.', zh: '外包、转交他人代劳', synonyms: ['delegating', 'subcontracting'], collocation: 'outsourcing cognitive struggle', rootTip: 'out+source → 从外部获取替代' },
        { word: 'surrendering', ipa: '/səˈrendərɪŋ/', pos: 'v.', zh: '放弃、交出、屈服', synonyms: ['giving up', 'relinquishing'], collocation: 'surrendering independent thought', rootTip: 'B2 议论文高频高阶动词' }
      ]
    },

    /* ==================== Part B2 冲星夺五篇目（3 篇） ==================== */
    {
      id: 'pb2_01',
      part: 'Part B2',
      taskLabel: 'Part B2 · 5** 冲星篇 1',
      yearTag: '2026 B2 深度思辨',
      category: '科技哲学',
      level: 'Lv 5-5**',
      textType: '深度文化评论 Op-Ed',
      wordCount: 416,
      readMinutes: 18,
      titleZh: '算法策展时代，我们是否正在丧失“偶遇”的快乐？',
      titleEn: 'The Death of Serendipity: How Predictive Algorithms Shrink Our Cultural Horizons',
      summary: '直击 Part B2 压轴级思辨长文：剖析推荐算法如何在无尽“精准投喂”的幻觉下，将人类文化品味困进精致的回音室。',
      skillsFocus: ['反讽与隐喻', '长难句解构', '深层推论', '精准态度词'],
      authorTone: '忧虑警示且暗藏机锋反讽 (Apprehensive, incisive and subtly ironic)',
      toneArc: ['算法便利表象', '反讽揭露狭隘', '实体偶遇珍贵', '夺回探索主权'],
      paragraphs: [
        {
          id: 'p1',
          lineStart: 1,
          roleTag: '现象铺陈',
          mainIdeaZh: '推荐算法声称赋予人类无限文化自由，实则全天候预测并圈定我们的选择。',
          en: 'Never in human history have we enjoyed faster access to music, cinema, and literature—and yet our cultural diets have quietly grown startlingly repetitive. Open any streaming platform on a Friday night and an invisible butler awaits, armed with a carousel titled "Because You Watched..." With uncanny accuracy, predictive algorithms flatter our existing preferences, sparing us the mild discomfort of encountering anything unfamiliar or challenging.',
          zh: '人类历史上从未如此迅捷地触达音乐、电影与文学——然而我们的文化食粮却在不知不觉中变得惊人地千篇一律。周五晚打开任意流媒体平台，一位隐形管家已恭候多时，端出一列写着“因为你看过……”的推荐片单。预测算法以不可思议的精准度迎合我们既有的偏好，替我们省去了遭遇陌生或具挑战性作品时的那点轻微不适。',
          toneWords: ['startlingly repetitive', 'invisible butler', 'flatter', 'mild discomfort'],
          refTargets: [
            { pronoun: 'an invisible butler', antecedent: 'the streaming platform\'s predictive recommendation algorithm', note: '拟人隐喻：看似殷勤服侍，实则悄然替主人做决定。' }
          ]
        },
        {
          id: 'p2',
          lineStart: 10,
          roleTag: '反讽剖析',
          mainIdeaZh: '无限选择的承诺实则充满反讽：算法通过优化“停留时长”将自由缩减为自我复制。',
          en: 'There is a quiet irony embedded in this digital abundance. Platforms market personalisation as liberation from gatekeepers, yet by relentlessly optimising for engagement—measured in uninterrupted minutes rather than genuine curiosity—they trap audiences inside plush velvet echo chambers. A listener who plays two melancholic acoustic tracks is promptly fed forty near-identical playlists, mistaking frictionless comfort for personal taste.',
          zh: '这份数字丰裕之中暗藏着一种静默的反讽。平台将个性化包装为摆脱传统把关人的解放，但通过不懈地优化“用户粘性”——其衡量标准是毫无中断的停留分钟数而非真正的好奇心——它们将受众困进了天鹅绒般舒适的回音室。一名听众只需播完两首忧郁原声民谣，便会立刻被投喂四十份几乎一模一样的歌单，还误把丝滑的舒适感当成了个人品味。',
          toneWords: ['quiet irony', 'relentlessly', 'plush velvet echo chambers', 'mistaking'],
          refTargets: [
            { pronoun: 'this digital abundance', antecedent: 'having instant access to vast libraries of music, cinema and literature', note: '承接第 1 段海量数字内容触手可及的现象。' },
            { pronoun: 'they', antecedent: 'Platforms (streaming platforms)', note: '跨从句回指本句主语 Platforms。' }
          ]
        },
        {
          id: 'p3',
          lineStart: 19,
          roleTag: '核心对比',
          mainIdeaZh: '相比之下，旧书店与图书馆里“无心插柳的偶遇”才能拓展认知边界。',
          en: 'Compare that curated cocoon with the messy magic of wandering into an independent bookshop in Causeway Bay or browsing dusty library stacks. Reaching for a biography, your eye catches an obscure collection of architectural essays shelved accidentally beside it; a single unplanned detour alters how you view the city for years. Sociologists call this serendipity—the productive accident that no algorithm trained exclusively on past clicks can reliably manufacture.',
          zh: '不妨把那个被精心策展的茧房，与漫步铜锣湾独立书店或翻阅布满灰尘图书馆书架时的凌乱魔力作一比较。你本想伸手取一本传记，目光却撞见旁边放错架的一本冷门建筑随笔集；一次计划之外的绕道，竟在往后数年改变了你看待城市的方式。社会学家称之为“偶遇奇缘（serendipity）”——任何仅靠过往点击数据训练的算法都无法可靠批量制造的富有成效的意外。',
          toneWords: ['curated cocoon', 'messy magic', 'serendipity', 'productive accident'],
          refTargets: [
            { pronoun: 'that curated cocoon', antecedent: 'the plush velvet echo chambers built by predictive algorithms', note: '暗喻承接第 2 段算法编织的舒适信息茧房。' },
            { pronoun: 'this', antecedent: 'an unplanned encounter that unexpectedly broadens one\'s perspective', note: '指代前句无意间发现冷门书并改变视野的经历。' }
          ]
        },
        {
          id: 'p4',
          lineStart: 28,
          roleTag: '深层后果',
          mainIdeaZh: '当文化消费只剩下“绝对安全”，社会共同话题与审美冒险精神都将悄然萎缩。',
          en: 'What is at stake extends far beyond stale playlists. Culture evolves through surprise, dissonance, and the willingness to risk boredom in pursuit of an unfamiliar voice. When an entire generation delegates discovery to risk-averse equations, eccentric debut novels, experimental films, and niche local bands struggle to cross the algorithmic moat—quietly impoverishing the shared imagination that binds a diverse society together.',
          zh: '攸关成败的远不止听腻的歌单。文化之所以演进，靠的是惊喜、不协和音，以及为追寻陌生声音而甘冒无聊风险的意愿。当整整一代人把探索权委托给厌恶风险的数学公式时，特立独行的处女作小说、实验电影与小众本地乐队便难以跨越算法护城河——这正悄然令维系多元社会的共同想象力日益贫瘠。',
          toneWords: ['at stake', 'dissonance', 'risk-averse equations', 'impoverishing'],
          refTargets: [
            { pronoun: 'risk-averse equations', antecedent: 'predictive algorithms that avoid recommending unfamiliar or challenging content', note: '贬义同义替换，直指保守迎合的算法。' }
          ]
        },
        {
          id: 'p5',
          lineStart: 37,
          roleTag: '破局呼吁',
          mainIdeaZh: '走出茧房无需抛弃网络，只需刻意练习“不完美探索”：向朋友问书、盲选陌生题材。',
          en: 'Reclaiming serendipity does not require smashing our smartphones or retreating to vinyl records. It begins with small acts of deliberate friction: asking a friend with wildly different tastes for a recommendation, selecting a documentary purely for its baffling title, or ignoring the autoplay countdown. After all, the finest discoveries rarely confirm who we already are—they invite us to imagine who we might yet become.',
          zh: '夺回“偶遇之喜”并不需要砸毁智能手机或退回黑胶时代。它始于微小的刻意“制造阻力”之举：请一位品味迥异的朋友荐书，单凭令人费解的片名点开一部纪录片，或是果断无视自动连播倒计时。说到底，最美妙的发现很少只是印证我们本来的模样——它们邀请我们去想象自己未来还能成为怎样的人。',
          toneWords: ['Reclaiming', 'deliberate friction', 'baffling', 'invite us to imagine'],
          refTargets: [
            { pronoun: 'It', antecedent: 'Reclaiming serendipity', note: '指代首句主语「夺回偶遇的快乐」。' }
          ]
        }
      ],
      questions: [
        {
          id: 'q1',
          type: 'figurative',
          paraIdx: 1,
          marks: 2,
          prompt: 'Explain the irony highlighted by the writer in Paragraph 2.',
          answer: 'Although streaming platforms claim personalisation frees users from traditional gatekeepers, their algorithms actually confine audiences within narrow, repetitive echo chambers.',
          keywords: ['freedom', 'liberation', 'gatekeeper', 'trap', 'confine', 'narrow', 'echo chamber', 'expect', 'reality'],
          evidence: 'Platforms market personalisation as liberation from gatekeepers, yet ... they trap audiences inside plush velvet echo chambers.',
          explanation: '【HKEAA Irony 满分铁律：预期 vs 现实】必须同时写出两面反差：① 宣称/预期（平台号称个性化把人从把关人手中解放出来）；② 现实（算法实则为了留存率把人囚禁在狭隘的舒适回音室里）。只写一面最多拿 1 分！'
        },
        {
          id: 'q2',
          type: 'figurative',
          paraIdx: 1,
          marks: 2,
          prompt: 'Why does the writer describe algorithmic echo chambers as "plush velvet" (Paragraph 2)?',
          answer: 'To suggest that these narrow digital spaces feel so luxurious, cosy and effortless that users willingly stay trapped inside without noticing their horizons are shrinking.',
          keywords: ['comfortable', 'cosy', 'soft', 'pleasant', 'trap', 'notice', 'luxury'],
          evidence: 'they trap audiences inside plush velvet echo chambers ... mistaking frictionless comfort for personal taste.',
          explanation: '【Metaphor 深层赏析】plush velvet（厚实天鹅绒）表极度舒适奢华；放在 echo chamber（回音室/牢笼）前构成矛盾修辞，暗指算法牢笼因为太舒服而让人甘心受困、丧失警觉。'
        },
        {
          id: 'q3',
          type: 'tfng',
          paraIdx: 2,
          marks: 1,
          prompt: 'Decide if the following statement is True (T), False (F) or Not Given (NG): Independent bookshops in Causeway Bay earn higher annual profits than online streaming platforms.',
          answer: 'NG',
          evidence: 'wandering into an independent bookshop in Causeway Bay or browsing dusty library stacks.',
          explanation: '【典型 B2 诱饵 NG】原文仅以铜锣湾独立书店作“偶遇体验”的例子，完全未比较二者营收利润，应选 Not Given。'
        },
        {
          id: 'q4',
          type: 'reference',
          paraIdx: 3,
          marks: 1,
          prompt: 'What does "risk-averse equations" in Paragraph 4 refer to?',
          answer: 'predictive recommendation algorithms that only suggest familiar, safe content',
          accept: ['predictive algorithms', 'recommendation algorithms', 'algorithms'],
          evidence: 'When an entire generation delegates discovery to risk-averse equations, eccentric debut novels ... struggle to cross the algorithmic moat',
          explanation: '【隐喻指代溯源】risk-averse equations（规避风险的公式）即全文批判对象——不敢推荐冷门挑战性作品的预测推荐算法。'
        },
        {
          id: 'q5',
          type: 'cloze',
          paraIdx: 3,
          marks: 2,
          prompt: 'Complete the summary using ONE word from Paragraph 4 (change form if necessary): Because algorithms favour predictable hits, unconventional creators fail to gain visibility, which gradually ________ society\'s collective imagination.',
          answer: 'impoverishes',
          accept: ['impoverishes'],
          posHint: '第三人称单数动词 (v.)，定语从句 which 指代前文整件事',
          evidence: 'quietly impoverishing the shared imagination that binds a diverse society together.',
          explanation: '【高频词性变形考点！】原文为现在分词 impoverishing，但在 summary 的非限制性定语从句 which gradually ___ 中必须变为三单动词 impoverishes！这是 Paper 1 最容易因未变形扣分的陷阱！'
        },
        {
          id: 'q6',
          type: 'mcq',
          paraIdx: 4,
          marks: 1,
          prompt: 'Which word BEST describes the writer\'s tone in the final paragraph?',
          options: [
            'A. Cynical and hopeless',
            'B. Constructive and encouraging',
            'C. Nostalgic and anti-technology',
            'D. Sarcastic and mocking'
          ],
          answer: 'B',
          evidence: 'Reclaiming serendipity does not require smashing our smartphones ... It begins with small acts of deliberate friction',
          explanation: '【态度题排雷】先排除 C（作者明确说不需要砸手机或退回黑胶，绝非反科技）；结尾给出切实可行的小行动并充满启发感，选 B（建设性且鼓舞人心）。'
        }
      ],
      syntaxHighlights: [
        {
          paraIdx: 0,
          sentence: 'Never in human history have we enjoyed faster access to music, cinema, and literature—and yet our cultural diets have quietly grown startlingly repetitive.',
          coreSkeleton: 'We have never enjoyed faster access, yet our cultural diets have grown repetitive.',
          zh: '人类历史上我们从未如此快捷地接触音乐、电影与文学——然而我们的文化食粮却悄然变得惊人地雷同。',
          clauses: [
            { text: 'Never in human history have we enjoyed faster access to music, cinema, and literature', role: '否定副词倒装主句', isCore: true, zh: '人类史上我们从未享有更快捷的文化触达', note: 'Never 置句首触发部分倒装 have we enjoyed，5** 开篇核武器！' },
            { text: '—and yet', role: '强转折破折号连接', isCore: false, zh: '——然而却', note: '制造强烈反差张力' },
            { text: 'our cultural diets have quietly grown startlingly repetitive.', role: '并列转折主句', isCore: true, zh: '我们的文化食粮却悄然变得惊人地重复', note: 'cultural diets 饮食隐喻极地道' }
          ],
          writingTemplate: 'Never in human history have we enjoyed [技术红利]—and yet our [深层体验] has quietly grown startlingly [反差现象].',
          sampleImitation: 'Never in human history have we enjoyed faster ways to message one another—and yet our everyday conversations have quietly grown startlingly superficial.'
        },
        {
          paraIdx: 1,
          sentence: 'Platforms market personalisation as liberation from gatekeepers, yet by relentlessly optimising for engagement—measured in uninterrupted minutes rather than genuine curiosity—they trap audiences inside plush velvet echo chambers.',
          coreSkeleton: 'Platforms market personalisation as liberation, yet they trap audiences inside echo chambers.',
          zh: '平台将个性化兜售为摆脱把关人的解放，但通过不懈优化停留粘性（以连续分钟数而非真好奇心衡量），它们将受众困进了天鹅绒回音室。',
          clauses: [
            { text: 'Platforms market personalisation as liberation from gatekeepers,', role: '前分句主干', isCore: true, zh: '平台将个性化包装为解放', note: 'market A as B = 将A兜售为B' },
            { text: 'yet by relentlessly optimising for engagement', role: '转折+方式状语', isCore: false, zh: '然而通过不懈优化用户粘性', note: 'by + V-ing 说明手段' },
            { text: '—measured in uninterrupted minutes rather than genuine curiosity—', role: '破折号过去分词插入语', isCore: false, zh: '（以连续时长而非真好奇心衡量）', note: '精妙拆解平台 KPI 逻辑' },
            { text: 'they trap audiences inside plush velvet echo chambers.', role: '核心转折主干', isCore: true, zh: '它们把观众困进天鹅绒回音室', note: '核心批判论点落脚点' }
          ],
          writingTemplate: '[主体] markets [方案] as liberation from [旧痛点], yet by relentlessly optimising for [功利指标], it traps users inside [新困境].',
          sampleImitation: 'Fast fashion markets weekly drops as liberation of self-expression, yet by relentlessly optimising for impulse clicks, it traps young shoppers inside an endless cycle of waste.'
        }
      ],
      paraphrases: [
        { original: 'flatter our existing preferences', examVersion: 'cater to / reinforce what we already like', note: 'flatter 拟人化“奉承迎合”' },
        { original: 'plush velvet echo chambers', examVersion: 'comfortable yet closed-off bubbles', note: '文学隐喻转客观解释' },
        { original: 'productive accident', examVersion: 'beneficial unplanned discovery', note: 'serendipity 的同位语精准定义' },
        { original: 'impoverishing the shared imagination', examVersion: 'weakening collective creativity', note: 'impoverish = 使贫瘠/匮乏' },
        { original: 'deliberate friction', examVersion: 'intentional small challenges to convenience', note: '刻意打破过度顺滑的算法舒适区' }
      ],
      vocab: [
        { word: 'serendipity', ipa: '/ˌserənˈdɪpəti/', pos: 'n.', zh: '意外发现珍宝的机缘、偶遇之喜', synonyms: ['happy accident', 'chance discovery'], collocation: 'reclaim serendipity', rootTip: 'B2 文学与科技评论王牌词' },
        { word: 'uncanny', ipa: '/ʌnˈkæni/', pos: 'adj.', zh: '不可思议的、神准得近乎诡异的', synonyms: ['eerily accurate', 'astonishing'], collocation: 'uncanny accuracy', rootTip: 'un+canny(精明)→ 超乎寻常的' },
        { word: 'dissonance', ipa: '/ˈdɪsənəns/', pos: 'n.', zh: '不协和音、观点碰撞的分歧', synonyms: ['friction', 'contrast'], collocation: 'creative dissonance', rootTip: 'dis(不)+son(声音)→ 不和谐音' },
        { word: 'risk-averse', ipa: '/ˌrɪsk əˈvɜːs/', pos: 'adj.', zh: '厌恶风险的、保守求稳的', synonyms: ['cautious', 'conservative'], collocation: 'risk-averse equations', rootTip: 'averse(反感的) 复合词' },
        { word: 'impoverishing', ipa: '/ɪmˈpɒvərɪʃɪŋ/', pos: 'v.', zh: '使贫瘠、令……匮乏', synonyms: ['depleting', 'eroding'], collocation: 'impoverishing imagination', rootTip: 'im+pover(贫穷，同 poverty)+ish' },
        { word: 'baffling', ipa: '/ˈbæflɪŋ/', pos: 'adj.', zh: '令人费解的、神秘莫测的', synonyms: ['puzzling', 'perplexing'], collocation: 'baffling title', rootTip: '动词 baffle 意为使困惑' }
      ]
    },

    {
      id: 'pb2_02',
      part: 'Part B2',
      taskLabel: 'Part B2 · 5** 冲星篇 2',
      yearTag: '2025 文学建筑散文',
      category: '文化保育',
      level: 'Lv 5*-5**',
      textType: '文学散文 Literary Essay',
      wordCount: 404,
      readMinutes: 18,
      titleZh: '聆听混凝土：亚洲最快城市为何需要“慢建筑”？',
      titleEn: "Listening to Concrete: Why Asia's Fastest City Needs Slower Spaces",
      summary: '从步履匆匆的中环天桥写到石澳海风与老屋天井，探讨高密度香港城市空间如何塑形市民的心跳与情绪。',
      skillsFocus: ['文学意象赏析', '作者态度演变', '隐喻解析', '精准推理'],
      authorTone: '沉思诗意且富有建筑人文关怀 (Reflective, lyrical and deeply humane)',
      toneArc: ['中环加速压迫', '空间心理影响', '慢空间诗意例证', '城市留白宣言'],
      paragraphs: [
        {
          id: 'p1',
          lineStart: 1,
          roleTag: '意象开篇',
          mainIdeaZh: '中环高架步道宛如巨型输送带，以无声的建筑指令催促行人加速前行。',
          en: 'On weekday mornings, Central\'s elevated walkways behave less like pavements than like conveyor belts. Glossy marble corridors channel thousands of commuters from escalator to glass lift in an unbroken choreography of brisk heels and checked watches. Even the benches—where any exist at all—are sculpted narrow and cool, subtly whispering that lingering is an extravagance the district cannot afford.',
          zh: '工作日的清晨，中环的高架行人天桥与其说像街道，不如说像一条条巨型输送带。光可鉴人的大理石走廊将数以千计的通勤者从扶手电梯引向玻璃升降机，汇成一曲由急促高跟鞋与频频看表组成的连绵舞步。就连偶尔可见的长椅也被雕琢得狭窄冰凉，悄然低语着：驻足流连是这片金融区负担不起的奢侈。',
          toneWords: ['conveyor belts', 'unbroken choreography', 'subtly whispering', 'extravagance'],
          refTargets: [
            { pronoun: 'the district', antecedent: 'Central (Hong Kong\'s financial district)', note: '回指首句的中环商业核心区。' }
          ]
        },
        {
          id: 'p2',
          lineStart: 9,
          roleTag: '建筑心理',
          mainIdeaZh: '城市心理学家指出，缺乏自然缓冲与留白的密闭空间会长期激活人的焦虑警觉。',
          en: 'Urban psychologists have long observed that architecture does not merely shelter behaviour; it quietly scripts our nervous systems. When a skyline offers few thresholds where one can pause without buying an overpriced latte, the body remains locked in transit mode—shoulders slightly raised, breath shallow, gaze fixed perpetually on the next junction. Speed stops being a choice and calcifies into an ambient obligation.',
          zh: '城市心理学家早就观察到，建筑不只是遮风挡雨的容器，它更在静默中为我们的神经系统编写脚本。当一片天际线极少提供不必花大钱买拿铁就能歇脚的过渡空间时，身体便始终锁死在“赶路模式”——双肩微耸、呼吸浅促、目光永远钉在下一个路口。疾行不再是自主选择，而固化成了一种弥漫空气的义务。',
          toneWords: ['quietly scripts', 'locked in transit mode', 'calcifies', 'ambient obligation'],
          refTargets: [
            { pronoun: 'it', antecedent: 'architecture', note: '指代前句主语「建筑」。' }
          ]
        },
        {
          id: 'p3',
          lineStart: 18,
          roleTag: '慢空间对照',
          mainIdeaZh: '对比之下，石澳蜿蜒小巷与老唐楼露天阶梯以不规则尺度邀请人们放慢脚步。',
          en: 'Travel forty minutes south to Shek O, or slip into the shaded stone courtyards behind Tai Kwun, and the grammar of space transforms entirely. Crooked alleyways refuse straight lines; banyan roots buckle weathered walls into makeshift seats; salty sea air drifts freely through open verandas. Nothing here demands a transaction or a destination. The eye widens, and time regains its elasticity.',
          zh: '往南车行四十分钟抵达石澳，或拐进大馆背后树荫斑驳的石板庭院，空间的“语法”便彻底改变。蜿蜒窄巷拒绝笔直通道，榕树气根把风化老墙拱成天然座椅，咸润海风自由穿行于敞开的外廊。这里没有任何角落要求消费或奔赴目的地。视野随之舒展，时间也重获弹性。',
          toneWords: ['grammar of space', 'refuse straight lines', 'elasticity'],
          refTargets: [
            { pronoun: 'Nothing here', antecedent: 'no feature in Shek O alleyways or Tai Kwun courtyards', note: '与第 2 段“不买高价咖啡就无处停留”形成强烈对照。' }
          ]
        },
        {
          id: 'p4',
          lineStart: 27,
          roleTag: '核心立意',
          mainIdeaZh: '倡导“慢建筑”并非否定高密度效率，而是为高压都市保留喘息与偶遇的免费公共留白。',
          en: 'Championing "slower architecture" in one of the world\'s densest cities is not a naive plea to dismantle skyscrapers. Rather, it is a recognition that vertical ambition must be balanced by generous horizontal pauses—pocket parks with real shade, waterfront steps where teenagers can watch ferries without a ticket, and libraries open after dusk. A truly resilient metropolis measures its wealth not solely by how fast its citizens move, but by how safely they are allowed to stop.',
          zh: '在全球人口最稠密的城市之一倡导“慢建筑”，并非天真地呼吁拆除摩天大楼。相反，它承认垂直向上的雄心必须与慷慨的水平留白相平衡——真正有树荫的袖珍公园、少年无需购票便可静看渡轮的海滨石阶，以及黄昏后依然敞开的图书馆。一座真正具韧性的大都会，衡量其富足的尺度绝不止市民移动得多快，更在于他们能否安心停下脚步。',
          toneWords: ['naive plea', 'Rather', 'generous horizontal pauses', 'resilient'],
          refTargets: [
            { pronoun: 'it', antecedent: 'Championing "slower architecture"', note: '回指首句动名词主语「倡导慢建筑」。' }
          ]
        }
      ],
      questions: [
        {
          id: 'q1',
          type: 'figurative',
          paraIdx: 0,
          marks: 2,
          prompt: 'What effect does the writer achieve by comparing Central\'s walkways to "conveyor belts" (Paragraph 1)?',
          answer: 'It conveys the idea that commuters are moved along mechanically, continuously and rapidly with little control or opportunity to stop and rest.',
          keywords: ['mechanical', 'automatic', 'continuous', 'fast', 'stop', 'factory', 'rush'],
          evidence: 'Central\'s elevated walkways behave less like pavements than like conveyor belts ... subtly whispering that lingering is an extravagance',
          explanation: '【文学隐喻解析】conveyor belt（工厂传送带）凸显「机械化、匀速不停、身不由己、不容停歇」四大特质，精准呼应后文长椅冰凉狭窄的细节。'
        },
        {
          id: 'q2',
          type: 'vocab_ctx',
          paraIdx: 1,
          marks: 1,
          prompt: 'Which single word in Paragraph 2 means "hardens permanently into a fixed state"?',
          answer: 'calcifies',
          accept: ['calcifies', 'calcify'],
          evidence: 'Speed stops being a choice and calcifies into an ambient obligation.',
          explanation: '【B2 学术喻义词】calcify 原指生物学“钙化”，在此精妙隐喻疾行节奏硬化成无法挣脱的默认义务！'
        },
        {
          id: 'q3',
          type: 'tfng',
          paraIdx: 3,
          marks: 1,
          prompt: 'Decide if the following statement is True (T), False (F) or Not Given (NG): The writer believes Hong Kong should tear down its skyscrapers to build low-rise villages instead.',
          answer: 'F',
          evidence: 'Championing "slower architecture" ... is not a naive plea to dismantle skyscrapers.',
          explanation: '【精准否定句定位】原文以 not a naive plea to dismantle skyscrapers 明确辟谣，作者主张高楼与公共留白并存，选 False。'
        },
        {
          id: 'q4',
          type: 'short',
          paraIdx: 3,
          marks: 2,
          prompt: 'In your own words, explain what the writer means by "vertical ambition must be balanced by generous horizontal pauses" (Paragraph 4).',
          answer: 'While Hong Kong continues building tall, high-density towers for economic drive, it should equally invest in open, accessible ground-level public spaces where residents can rest freely.',
          keywords: ['tall', 'skyscraper', 'tower', 'public space', 'park', 'rest', 'balance', 'open'],
          evidence: 'vertical ambition must be balanced by generous horizontal pauses—pocket parks with real shade, waterfront steps',
          explanation: '【B2 抽象对偶解码】vertical ambition = 摩天高楼与高密度向上发展；horizontal pauses = 地面免费开放的公园、海滨石阶等歇脚空间。'
        }
      ],
      syntaxHighlights: [
        {
          paraIdx: 3,
          sentence: 'A truly resilient metropolis measures its wealth not solely by how fast its citizens move, but by how safely they are allowed to stop.',
          coreSkeleton: 'A metropolis measures its wealth not solely by A, but by B.',
          zh: '一座真正具韧性的大都会，衡量其富足的尺度绝不止市民移动得多快，更在于他们能否安心停下脚步。',
          clauses: [
            { text: 'A truly resilient metropolis measures its wealth', role: '核心主干', isCore: true, zh: '真正有韧性的大都会衡量其财富', note: '拟人主语极富思想张力' },
            { text: 'not solely by how fast its citizens move,', role: '否定对比方式状语', isCore: true, zh: '绝不仅靠市民移动的速度', note: 'not solely by A, but by B 经典升华结尾句型！' },
            { text: 'but by how safely they are allowed to stop.', role: '强调递进方式状语', isCore: true, zh: '更靠他们被允许安心驻足的程度', note: 'move 与 stop 形成隽永反义收束' }
          ],
          writingTemplate: 'A truly resilient [社会/教育体系] measures its success not solely by how fast [指标A], but by how safely [人文指标B].',
          sampleImitation: 'A truly resilient education system measures its success not solely by how fast pupils solve past papers, but by how fearlessly they are allowed to ask unfamiliar questions.'
        }
      ],
      paraphrases: [
        { original: 'lingering is an extravagance', examVersion: 'stopping to rest feels like an unaffordable luxury', note: 'extravagance = 奢侈浪费' },
        { original: 'scripts our nervous systems', examVersion: 'subconsciously dictates our emotional and bodily stress', note: 'script 作动词表“编写剧本/暗中操控”' },
        { original: 'time regains its elasticity', examVersion: 'one feels less rushed and senses time stretching comfortably', note: '文学化抽象隐喻解码' }
      ],
      vocab: [
        { word: 'extravagance', ipa: '/ɪkˈstrævəɡəns/', pos: 'n.', zh: '奢侈、挥霍', synonyms: ['luxury', 'indulgence'], collocation: 'an extravagance we cannot afford', rootTip: 'extra(超出)+vag(漫游)→ 铺张过度' },
        { word: 'calcifies', ipa: '/ˈkælsɪfaɪz/', pos: 'v.', zh: '钙化、僵化、固化', synonyms: ['hardens', 'fossilises'], collocation: 'calcifies into obligation', rootTip: 'calci(钙)+fy(使……化)' },
        { word: 'ambient', ipa: '/ˈæmbiənt/', pos: 'adj.', zh: '周围环境的、无处不在的', synonyms: ['surrounding', 'pervasive'], collocation: 'ambient obligation', rootTip: 'ambi(周围)→ 弥漫四周的' },
        { word: 'elasticity', ipa: '/ˌiːlæˈstɪsəti/', pos: 'n.', zh: '弹性、伸缩自如感', synonyms: ['flexibility', 'suppleness'], collocation: 'regain elasticity', rootTip: 'elastic(弹性的) 名词形式' },
        { word: 'resilient', ipa: '/rɪˈzɪliənt/', pos: 'adj.', zh: '具韧性的、能迅速复原的', synonyms: ['adaptable', 'robust'], collocation: 'resilient metropolis', rootTip: 'HKDSE Paper 1 & 2 五星级高频词！' }
      ]
    },

    {
      id: 'pb2_03',
      part: 'Part B2',
      taskLabel: 'Part B2 · 5** 冲星篇 3',
      yearTag: '2026 神经科学前沿',
      category: '科学前沿',
      level: 'Lv 5-5**',
      textType: '科普长文 Science Feature',
      wordCount: 412,
      readMinutes: 18,
      titleZh: '睡眠债务经济学：为何“周末补觉”无法清偿神经赤字？',
      titleEn: 'The Compound Interest of Exhaustion: Neuroscience Challenges the Weekend Catch-Up Myth',
      summary: '结合最新青少年睡眠实验与脑科学机制，戳破“平日熬夜刷题、周末睡到中午补回来”的常见考前迷思。',
      skillsFocus: ['科学实验推理', '词性变形 Cloze', '比喻解读', '长难句拆解'],
      authorTone: '严谨理性且带温和警醒 (Analytical, evidence-driven and cautionary)',
      toneArc: ['补觉银行迷思', '实验数据破壁', '记忆整合机理', '节律修复之道'],
      paragraphs: [
        {
          id: 'p1',
          lineStart: 1,
          roleTag: '破除迷思',
          mainIdeaZh: '许多备考生把睡眠视作可以透支再补存的银行账户，但脑科学证明该类比并不成立。',
          en: 'Every exam season, thousands of secondary students strike an unspoken bargain with their own bodies: survive on five hours of sleep from Monday to Friday, then "repay the loan" by sleeping until noon on Sunday. Tempting as this banking metaphor sounds, recent chronobiology studies reveal that the human brain does not operate like a forgiving savings account. Sleep loss behaves less like a simple balance sheet than like high-interest compound debt.',
          zh: '每逢考试季，数以千计的中学生都会与自己的身体达成一项无声交易：周一至周五靠每天五小时睡眠硬撑，周日再一觉睡到正午来“还债”。尽管这套银行类比听来诱人，但最新的时间生物学研究表明，人脑并不像宽容的储蓄账户那样运作。睡眠缺失与其说像简单的收支账簿，不如说更像滚雪球般的高利复利债务。',
          toneWords: ['unspoken bargain', 'Tempting as', 'forgiving', 'compound debt'],
          refTargets: [
            { pronoun: 'this banking metaphor', antecedent: 'borrowing sleep on weekdays and "repaying the loan" on Sunday', note: '精准概括前句的“透支—偿还”金融比喻。' }
          ]
        },
        {
          id: 'p2',
          lineStart: 10,
          roleTag: '实验证据',
          mainIdeaZh: '对照实验发现周末补觉虽能缓解主观困意，但反应速度与代谢节律依然受损。',
          en: 'In a controlled trial published last year, researchers tracked two groups of young adults restricted to five hours of nightly rest across a working week. Those allowed unlimited weekend recovery reported feeling markedly more alert on Sunday afternoon—yet objective cognitive tests told a sobering story. Their reaction times and working-memory accuracy remained stubbornly depressed, and by Tuesday morning their circadian rhythms had drifted into a state resembling mild jet lag.',
          zh: '去年发表的一项对照实验中，研究人员追踪了两组在工作日每晚仅睡五小时的年轻人。获准在周末无限补觉的组别表示周日下午主观清醒度显著回升——但客观认知测验却道出了令人警醒的真相。他们的反应速度与工作记忆准确率依然顽固走低，到了周二清晨，其昼夜节律更偏移成近似轻度时差反应的状态。',
          toneWords: ['markedly', 'yet', 'sobering story', 'stubbornly depressed'],
          refTargets: [
            { pronoun: 'Those', antecedent: 'the participants who were allowed unlimited weekend recovery sleep', note: '指代实验中的周末补觉组受试者。' }
          ]
        },
        {
          id: 'p3',
          lineStart: 19,
          roleTag: '生理机制',
          mainIdeaZh: '深睡与快动眼睡眠负责当晚把脆弱记忆写入长期皮层，错过窗口便难以事后补录。',
          en: 'The culprit lies in how memory consolidation works during slow-wave and REM sleep. Think of each night as an overnight courier transferring fragile notes from the hippocampus—the brain\'s temporary scratchpad—into durable long-term storage. When a student pulls an all-nighter after cramming vocabulary, those unfiled traces fade rapidly before Sunday ever arrives; extra weekend slumber cannot retrieve memories that were already discarded mid-week.',
          zh: '症结在于慢波睡眠与快速眼动期中记忆巩固的运作方式。不妨把每个夜晚想象成一名夜间快递员，将脆弱的笔记从大脑临时草稿纸（海马体）搬运至稳固的长期存储区。当学生死记单词后通宵熬夜，那些未归档的记忆痕迹早在周日来临前便已迅速消退；周末额外补睡根本无法找回周中就已被丢弃的记忆。',
          toneWords: ['culprit', 'fragile', 'unfiled traces', 'discarded'],
          refTargets: [
            { pronoun: 'those unfiled traces', antecedent: 'fragile vocabulary memories that were not transferred during sleep', note: '指代熬夜后未能及时巩固的短期记忆片段。' }
          ]
        },
        {
          id: 'p4',
          lineStart: 28,
          roleTag: '科学建言',
          mainIdeaZh: '与其周末暴睡打乱生物钟，不如稳住固定起床时间并辅以二十分钟午后小憩。',
          en: 'Neuroscientists therefore urge teenagers to value regularity over dramatic weekend binges. Anchoring wake-up times within a sixty-minute window—even on Saturdays—protects internal clocks, while a twenty-minute early-afternoon nap restores vigilance without triggering grogginess. In a hyper-competitive academic culture that glorifies exhaustion as proof of diligence, treating seven-and-a-half hours of steady sleep as part of exam strategy may be the smartest revision hack of all.',
          zh: '因此，神经科学家呼吁青少年重视规律作息，而非周末报复性嗜睡。即便周六也将起床时间稳定在六十分钟浮动窗口内，才能守护内部生物钟；而午后二十分钟小憩既能恢复警觉，又不会引发昏沉。在一个将精疲力竭美化为勤奋证明的超竞争学业文化里，把每晚七个半小时稳定睡眠视作应试策略本身，或许才是最高明的温习捷径。',
          toneWords: ['regularity', 'glorifies exhaustion', 'smartest revision hack'],
          refTargets: [
            { pronoun: 'hyper-competitive academic culture', antecedent: 'an exam-driven environment where overwork and sleeplessness are praised', note: '隐含对香港东亚式熬夜内卷文化的温和批判。' }
          ]
        }
      ],
      questions: [
        {
          id: 'q1',
          type: 'mcq',
          paraIdx: 1,
          marks: 1,
          prompt: 'What was the key discrepancy revealed by the controlled trial in Paragraph 2?',
          options: [
            'A. Participants refused to sleep on Saturday nights.',
            'B. Weekend sleepers felt refreshed subjectively, yet their actual cognitive performance stayed impaired.',
            'C. Five hours of sleep improved working memory better than eight hours.',
            'D. Jet lag only affected participants who drank coffee on Mondays.'
          ],
          answer: 'B',
          evidence: 'reported feeling markedly more alert on Sunday afternoon—yet objective cognitive tests told a sobering story. Their reaction times and working-memory accuracy remained stubbornly depressed',
          explanation: '【科学实验对比题】discrepancy（差异/落差）精准对应「主观感觉清醒（felt alert） vs 客观认知与反应依然受损（remained depressed）」。选 B。'
        },
        {
          id: 'q2',
          type: 'figurative',
          paraIdx: 2,
          marks: 2,
          prompt: 'Why does the writer compare nightly sleep to an "overnight courier" in Paragraph 3?',
          answer: 'To illustrate how sleep actively transports freshly learned, temporary memories from short-term storage in the hippocampus into permanent long-term memory each night.',
          keywords: ['transfer', 'transport', 'short-term', 'long-term', 'hippocampus', 'memory', 'nightly'],
          evidence: 'an overnight courier transferring fragile notes from the hippocampus—the brain\'s temporary scratchpad—into durable long-term storage.',
          explanation: '【科普类比解释】点出快递员（搬运、准点转运）与脑机制（将海马体中易逝的短期笔记转移至长期存储）的一一对应关系。'
        },
        {
          id: 'q3',
          type: 'cloze',
          paraIdx: 3,
          marks: 2,
          prompt: 'Complete the advice using ONE word from Paragraph 4 (change form if necessary): Rather than sleeping excessively on weekends, students should prioritise ________ by waking up at roughly the same time every day.',
          answer: 'regularity',
          accept: ['regularity'],
          posHint: '不可数名词 (n.)，作动词 prioritise 的宾语',
          evidence: 'Neuroscientists therefore urge teenagers to value regularity over dramatic weekend binges.',
          explanation: '【精确同义定位】prioritise = value ... over；sleeping excessively = dramatic weekend binges，直接锁定 regularity。'
        },
        {
          id: 'q4',
          type: 'tfng',
          paraIdx: 3,
          marks: 1,
          prompt: 'Decide if the following statement is True (T), False (F) or Not Given (NG): A twenty-minute afternoon nap usually causes severe grogginess and damages students\' exam performance.',
          answer: 'F',
          evidence: 'a twenty-minute early-afternoon nap restores vigilance without triggering grogginess.',
          explanation: '【否定介词 without】原文写的是 without triggering grogginess（不会引发昏沉）且能恢复警觉，与题干完全相反，选 False。'
        },
        {
          id: 'q5',
          type: 'short',
          paraIdx: 3,
          marks: 2,
          prompt: 'What aspect of modern academic culture does the writer criticise in the final sentence?',
          answer: 'The writer criticises the tendency to admire and praise sleep deprivation or exhaustion as a sign of hard work.',
          keywords: ['glorify', 'praise', 'exhaustion', 'tired', 'hard work', 'diligence'],
          evidence: 'In a hyper-competitive academic culture that glorifies exhaustion as proof of diligence',
          explanation: '【态度隐藏于定语从句！】B2 极爱把作者批评藏在定语从句 that glorifies exhaustion as proof of diligence 里，改写 glorify 为 praise/admire 即可满分！'
        }
      ],
      syntaxHighlights: [
        {
          paraIdx: 0,
          sentence: 'Tempting as this banking metaphor sounds, recent chronobiology studies reveal that the human brain does not operate like a forgiving savings account.',
          coreSkeleton: 'Chronobiology studies reveal that the brain does not operate like a savings account.',
          zh: '尽管这一银行比喻听起来颇具诱惑，但近期时间生物学研究表明，人脑并不像宽容的储蓄账户那样运作。',
          clauses: [
            { text: 'Tempting as this banking metaphor sounds,', role: '形容词前置让步倒装', isCore: false, zh: '尽管这个银行类比听来诱人', note: 'Adj. + as + S + V = Although S + V + Adj.，HKDSE B2 标志性倒装！' },
            { text: 'recent chronobiology studies reveal that the human brain does not operate like a forgiving savings account.', role: '核心主干+宾语从句', isCore: true, zh: '时间生物学研究揭示人脑并非宽容储蓄账户', note: '权威研究句式引出全文核心反驳' }
          ],
          writingTemplate: '[形容词] as [流行看法] sounds, recent studies reveal that [客观真相].',
          sampleImitation: 'Efficient as multitasking sounds, cognitive studies reveal that switching between tabs silently drains students\' deep comprehension.'
        }
      ],
      paraphrases: [
        { original: 'markedly more alert', examVersion: 'noticeably more awake / refreshed', note: 'markedly = 显著地' },
        { original: 'told a sobering story', examVersion: 'revealed a serious and worrying reality', note: 'sobering = 令人清醒警觉的' },
        { original: 'glorifies exhaustion', examVersion: 'praises overwork and fatigue', note: 'glorify = 美化、颂扬（常含批判语气）' }
      ],
      vocab: [
        { word: 'chronobiology', ipa: '/ˌkrɒnəʊbaɪˈɒlədʒi/', pos: 'n.', zh: '时间生物学（生物钟学科）', synonyms: ['circadian science'], collocation: 'chronobiology studies', rootTip: 'chrono(时间)+biology(生物)' },
        { word: 'sobering', ipa: '/ˈsəʊbərɪŋ/', pos: 'adj.', zh: '令人清醒的、发人深省的', synonyms: ['alarming', 'eye-opening'], collocation: 'a sobering story', rootTip: 'sober(清醒的) 引申为令人严肃面对现实' },
        { word: 'consolidation', ipa: '/kənˌsɒlɪˈdeɪʃn/', pos: 'n.', zh: '巩固、固化整合', synonyms: ['strengthening', 'cementing'], collocation: 'memory consolidation', rootTip: 'con+solid(坚固)+ation' },
        { word: 'vigilance', ipa: '/ˈvɪdʒɪləns/', pos: 'n.', zh: '警觉度、专注敏锐度', synonyms: ['alertness', 'watchfulness'], collocation: 'restore vigilance', rootTip: '形容词 vigilant（警觉的）' },
        { word: 'glorifies', ipa: '/ˈɡlɔːrɪfaɪz/', pos: 'v.', zh: '美化、盲目颂扬', synonyms: ['romanticises', 'praises excessively'], collocation: 'glorifies exhaustion', rootTip: 'glory(荣耀)+fy → 把负面现象包装成光荣' }
      ]
    }
  ];
})(window);
