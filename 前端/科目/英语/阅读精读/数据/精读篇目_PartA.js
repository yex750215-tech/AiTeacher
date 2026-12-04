/**
 * HKDSE Paper 1 阅读精读资源库 — Part A 必考篇目（4 篇全真深度精注语篇）
 */
(function (global) {
  'use strict';
  const D = (global.DseReadData = global.DseReadData || {});

  D.PART_A_PASSAGES = [
    {
      id: 'pa_01',
      part: 'Part A',
      taskLabel: 'Part A · Text 1',
      yearTag: '2026 热点精编',
      category: '文化保育',
      level: 'Lv 3-4',
      textType: '专题特写 Feature',
      wordCount: 348,
      readMinutes: 14,
      titleZh: '香港旧霓虹灯的数字化重生',
      titleEn: "Neon Ghosts: Digitising Hong Kong's Fading Skyline",
      summary: '聚焦香港街头逐渐消失的手工霓虹招牌，探讨建筑安全法规、青年档案志愿团队与 3D 光影保存之间的拉锯。',
      skillsFocus: ['细节定位', 'T/F/NG 排雷', '指代溯源', '撮要填词'],
      authorTone: '怀旧深情中带着务实希望 (Nostalgic yet cautiously hopeful)',
      toneArc: ['昔日盛景引入', '法规拆迁困境', '青年科技保育', '精神延续升华'],
      paragraphs: [
        {
          id: 'p1',
          lineStart: 1,
          roleTag: '场景引入',
          mainIdeaZh: '昔日闪耀的香港霓虹天际线正因安全法规与 LED 替代而迅速消逝。',
          en: 'For decades, walking along Nathan Road after dusk felt like stepping inside a luminous canyon of crimson dragons, emerald teacups, and towering calligraphic characters. Yet over the past fifteen years, more than ninety per cent of Hong Kong\'s hand-bent neon signs have quietly vanished. Strict structural safety inspections and the lower running costs of LED panels have accelerated their removal, leaving once-dazzling streets noticeably dimmer.',
          zh: '数十年来，黄昏后漫步弥敦道，仿佛踏入一座由绯红巨龙、翠绿茶杯与巨幅书法招牌交织而成的光影峡谷。然而过去十五年间，超过九成香港手工弯制的霓虹灯牌已悄然消失。严苛的楼宇结构安全检查，加上 LED 灯板更低的运维成本，加速了它们的拆除，令昔日璀璨的街道明显黯淡下来。',
          toneWords: ['luminous', 'quietly vanished', 'accelerated', 'noticeably dimmer'],
          refTargets: [
            { pronoun: 'their', antecedent: "Hong Kong's hand-bent neon signs", note: '指代前句复数名词短语「香港手工弯制霓虹灯牌」，单复数完全一致。' }
          ]
        },
        {
          id: 'p2',
          lineStart: 9,
          roleTag: '匠人困境',
          mainIdeaZh: '霓虹师傅面临后继无人的传承危机，手工吹管技艺难以被机器复刻。',
          en: 'Behind each dismantled sign lies an endangered craft that cannot simply be replicated by factories. Master Wu, a seventy-two-year-old glassbender in Sham Shui Po, still shapes fragile glass tubes over an open gas flame using only his bare eyes to judge the curve. Although he welcomes curious university students into his cramped workshop, few are willing to endure the years of blisters and unstable income required to master the trade.',
          zh: '每一块被拆下的招牌背后，都是一门无法被工厂轻易复制的濒危手艺。七十二岁的深水埗吹管老师傅胡伯，至今仍凭肉眼判断弧度，在明火煤气灯上弯折脆弱的玻璃管。尽管他欢迎充满好奇心的大学生走进他逼仄的工作室，但鲜有人愿意忍受数年磨出水泡的苦功与不稳定收入去掌握这门行当。',
          toneWords: ['endangered', 'fragile', 'cramped', 'few are willing'],
          refTargets: [
            { pronoun: 'the trade', antecedent: 'hand-bent neon glassbending craft', note: '以概括名词短语回指前文的手工吹制霓虹灯管技艺。' }
          ]
        },
        {
          id: 'p3',
          lineStart: 17,
          roleTag: '保育转折',
          mainIdeaZh: '志愿者团队利用 3D 扫描与街景档案，为面临拆除的招牌建立数字“重生”。',
          en: 'Rather than mourning this loss passively, a volunteer collective known as GlowArchive has turned to photogrammetry and high-resolution 3D scanning. Whenever a shop receives a removal order from the Buildings Department, volunteers rush to capture thousands of overlapping photographs before the scaffolding goes up. These digital twins preserve not only the exact typography and hue of each sign, but also oral interviews with the shopkeepers who commissioned them.',
          zh: '与其消极哀悼这份消逝，一个名为 GlowArchive 的志愿团队转而借助摄影测量法与高清 3D 扫描技术。每当商铺收到屋宇署的清拆令，志愿者便在搭起棚架前赶往现场，拍摄数千张重叠照片。这些“数字孪生”不仅保存了每块招牌精准的字体与色泽，还留存了当年订制招牌的店主们的口述访谈。',
          toneWords: ['Rather than', 'mourning', 'digital twins', 'preserve'],
          refTargets: [
            { pronoun: 'this loss', antecedent: 'the disappearance of neon signs and the endangered craft', note: '指代前两段所述的霓虹招牌与传统手艺双重消逝。' },
            { pronoun: 'them', antecedent: 'the signs', note: '指代前文被店主委托制作的霓虹招牌。' }
          ]
        },
        {
          id: 'p4',
          lineStart: 26,
          roleTag: '争议与平衡',
          mainIdeaZh: '批评者质疑虚拟博物馆缺乏温度，但发起人认为数字档案是激发真实社区记忆的桥梁。',
          en: 'Sceptics argue that viewing a glowing pawnshop bat on a smartphone screen strips the landmark of its warmth, hum, and urban context. GlowArchive\'s co-founder, Clara Leung, concedes that pixels can never replace real argon gas flickering above wet pavement. Still, she insists that an open-access archive sparks conversations across generations and helps museums decide which surviving relics deserve costly physical restoration.',
          zh: '质疑者认为，在智能手机屏幕上观看发光的当铺蝙蝠招牌，剥离了地标原有的温度、电流嗡鸣与街头语境。GlowArchive 联合创办人梁嘉敏坦言，像素永远无法取代潮湿路面上方闪烁的真实氩气灯光。尽管如此，她仍坚持认为，开放获取的数字档案能激发跨代对话，并协助博物馆甄选哪些幸存遗珍值得投入高昂成本进行实体修复。',
          toneWords: ['Sceptics', 'concedes', 'Still', 'insists'],
          refTargets: [
            { pronoun: 'the landmark', antecedent: 'a glowing pawnshop bat neon sign', note: '同义回指前文发光的当铺蝙蝠招牌。' }
          ]
        },
        {
          id: 'p5',
          lineStart: 35,
          roleTag: '升华展望',
          mainIdeaZh: '部分新式咖啡馆与艺廊开始将环保 LED 与传统弯管结合，延续香港视觉基因。',
          en: 'Encouragingly, the story has not ended solely in virtual space. A handful of independent cafés and art galleries in Sheung Wan have recently commissioned small indoor neon pieces that comply with modern safety codes. While Hong Kong\'s streets may never reclaim the dense neon canopy of the 1980s, this quiet revival proves that heritage survives best when innovation works alongside memory.',
          zh: '令人鼓舞的是，这个故事并未止步于虚拟空间。上环几家独立咖啡馆与艺廊近期委托制作了符合现代安全规范的小型室内霓虹作品。虽然香港街头或许永远无法重现八十年代密布的霓虹华盖，但这场静悄悄的复兴证明：当创新与记忆携手同行时，文化遗产才最具生命力。',
          toneWords: ['Encouragingly', 'solely', 'quiet revival', 'alongside'],
          refTargets: [
            { pronoun: 'this quiet revival', antecedent: 'independent cafés and art galleries commissioning code-compliant indoor neon pieces', note: '指代前句上环新商户重新订制合规室内霓虹灯的现象。' }
          ]
        }
      ],
      questions: [
        {
          id: 'q1',
          type: 'mcq',
          paraIdx: 0,
          marks: 1,
          prompt: 'According to Paragraph 1, what are the TWO main reasons why most neon signs in Hong Kong have disappeared?',
          options: [
            'A. Rising shop rents and declining tourism after dusk',
            'B. Tighter safety checks and cheaper LED alternatives',
            'C. Shortage of coloured glass and power restrictions',
            'D. New urban planning laws banning Cantonese calligraphy'
          ],
          answer: 'B',
          evidence: 'Strict structural safety inspections and the lower running costs of LED panels have accelerated their removal',
          explanation: '【定位第 1 段】原文明确列出两大原因：Strict structural safety inspections（对应 tighter safety checks）与 lower running costs of LED panels（对应 cheaper LED alternatives）。其余三项均为原文未提干扰项。'
        },
        {
          id: 'q2',
          type: 'tfng',
          paraIdx: 1,
          marks: 1,
          prompt: 'Decide if the following statement is True (T), False (F) or Not Given (NG): Master Wu refuses to let university students visit his workshop because he wants to protect his secret skills.',
          answer: 'F',
          evidence: 'Although he welcomes curious university students into his cramped workshop, few are willing to endure the years of blisters',
          explanation: '【T/F/NG 排雷】原文写明 he welcomes curious university students（他欢迎大学生参观），与题干 refuses（拒绝）直接矛盾，故为 False！'
        },
        {
          id: 'q3',
          type: 'tfng',
          paraIdx: 2,
          marks: 1,
          prompt: 'Decide if the following statement is True (T), False (F) or Not Given (NG): GlowArchive receives direct financial sponsorship from the Hong Kong Buildings Department.',
          answer: 'NG',
          evidence: 'Whenever a shop receives a removal order from the Buildings Department, volunteers rush to capture thousands of overlapping photographs',
          explanation: '【典型 NG 陷阱】原文仅提及商铺收到屋宇署（Buildings Department）清拆令时志愿者会赶去拍照，但完全未提及屋宇署是否资助该团队，切勿自行脑补，应选 Not Given。'
        },
        {
          id: 'q4',
          type: 'reference',
          paraIdx: 2,
          marks: 1,
          prompt: 'What does "this loss" in Paragraph 3 refer to?',
          answer: 'the disappearance of Hong Kong\'s hand-bent neon signs and the endangered craft',
          accept: ['disappearance of neon signs', 'vanishing of neon signs', 'loss of neon signs', 'neon signs disappearing', 'endangered craft'],
          evidence: 'Rather than mourning this loss passively, a volunteer collective known as GlowArchive has turned to photogrammetry',
          explanation: '【指代向前溯源】this loss 承接第 1–2 段核心议题：香港手工霓虹招牌的大量消失以及吹管工艺的濒危。作答时需精准概括名词短语。'
        },
        {
          id: 'q5',
          type: 'cloze',
          paraIdx: 3,
          marks: 2,
          prompt: 'Complete the summary using ONE word from Paragraph 4 (change the word form if necessary): Critics feel digital archives cannot capture the true atmosphere of neon signs, and Clara Leung admits pixels cannot replace real tubes. However, she believes the archive encourages cross-generational dialogue and guides museums on physical ________.',
          answer: 'restoration',
          accept: ['restoration'],
          posHint: '名词 (n.)，位于形容词 physical 后',
          evidence: 'helps museums decide which surviving relics deserve costly physical restoration.',
          explanation: '【Summary Cloze 词性核查】空格前有形容词 physical，需要单数不可数名词。原文末句直接出现 physical restoration，语义与语法完全匹配。'
        },
        {
          id: 'q6',
          type: 'short',
          paraIdx: 4,
          marks: 2,
          prompt: 'In your own words, explain why the writer ends the article on a hopeful note in Paragraph 5.',
          answer: 'Because some local cafés and art galleries have begun ordering safe indoor neon signs, showing that heritage can continue when combined with modern innovation.',
          keywords: ['cafes', 'galleries', 'indoor', 'safety', 'innovation', 'revival', 'survive'],
          evidence: 'A handful of independent cafés and art galleries in Sheung Wan have recently commissioned small indoor neon pieces that comply with modern safety codes.',
          explanation: '【简答防盲抄】核心两采分点：① 上环独立咖啡馆/艺廊重新订制合规的室内霓虹灯（切忌整句照抄原文）；② 这表明传统文化与现代创新结合后能够延续生命力。'
        }
      ],
      syntaxHighlights: [
        {
          paraIdx: 1,
          sentence: 'Although he welcomes curious university students into his cramped workshop, few are willing to endure the years of blisters and unstable income required to master the trade.',
          coreSkeleton: 'Few are willing to endure the years of blisters and unstable income.',
          zh: '尽管他欢迎充满好奇心的大学生走进逼仄的工作室，但鲜有人愿意忍受掌握这门手艺所需的数年磨泡之苦与不稳定收入。',
          clauses: [
            { text: 'Although he welcomes curious university students into his cramped workshop,', role: '让步状语从句', isCore: false, zh: '尽管他欢迎大学生来工作室', note: '先扬后抑，引出传承困境' },
            { text: 'few are willing to endure the years of blisters and unstable income', role: '核心主干', isCore: true, zh: '很少有人愿意忍受数年苦功与不稳定收入', note: 'few 表示否定“几乎没有”，是 DSE 高频考点' },
            { text: 'required to master the trade.', role: '过去分词后置定语', isCore: false, zh: '（掌握这门手艺所）必需的', note: '修饰前面的 blisters and unstable income' }
          ],
          writingTemplate: 'Although [主体] welcomes [积极举措], few are willing to endure [现实代价] required to [目标].',
          sampleImitation: 'Although local schools promote traditional Cantonese opera, few teenagers are willing to endure the years of vocal training required to master the art.'
        },
        {
          paraIdx: 3,
          sentence: 'Still, she insists that an open-access archive sparks conversations across generations and helps museums decide which surviving relics deserve costly physical restoration.',
          coreSkeleton: 'She insists that an archive sparks conversations and helps museums decide.',
          zh: '尽管如此，她坚持认为开放档案能引发跨代对话，并协助博物馆决定哪些幸存遗珍值得高成本实体修复。',
          clauses: [
            { text: 'Still,', role: '转折副词', isCore: false, zh: '尽管如此', note: '标志作者/受访者反驳前文质疑' },
            { text: 'she insists that an open-access archive sparks conversations across generations and helps museums decide', role: '主干+宾语从句', isCore: true, zh: '她坚持认为开放档案激发跨代对话并协助博物馆决策', note: 'sparks 与 helps 构成并列谓语' },
            { text: 'which surviving relics deserve costly physical restoration.', role: '内嵌宾语从句', isCore: false, zh: '哪些幸存遗珍值得昂贵的实体修复', note: '作 decide 的宾语' }
          ],
          writingTemplate: 'Still, advocates insist that [新方案] sparks [积极互动] and helps [机构] decide which [对象] deserve [投入].',
          sampleImitation: 'Still, educators insist that digital storytelling sparks empathy across generations and helps communities decide which oral histories deserve urgent preservation.'
        }
      ],
      paraphrases: [
        { original: 'have quietly vanished', examVersion: 'have disappeared gradually', note: '隐喻动词 vanish → 题干常用 disappear' },
        { original: 'lower running costs', examVersion: 'cheaper to operate / maintain', note: '名词短语转形容词+不定式结构' },
        { original: 'cannot simply be replicated', examVersion: 'impossible to mass-produce easily', note: '被动语态改写为表语形容词结构' },
        { original: 'concedes that', examVersion: 'admits / acknowledges that', note: 'Paper 1 高频态度动词替换，表“让步承认”' },
        { original: 'comply with modern safety codes', examVersion: 'meet current safety regulations', note: '高频正式搭配 comply with = obey / meet' }
      ],
      vocab: [
        { word: 'luminous', ipa: '/ˈluːmɪnəs/', pos: 'adj.', zh: '发光的、璀璨明亮的', synonyms: ['glowing', 'radiant'], collocation: 'luminous skyline', rootTip: 'lumin(光)+ous → 发光的' },
        { word: 'dismantled', ipa: '/dɪsˈmæntld/', pos: 'adj./v.', zh: '被拆除的、拆卸的', synonyms: ['taken down', 'demolished'], collocation: 'dismantled sign', rootTip: 'dis(分离)+mantle(外罩)→ 拆卸' },
        { word: 'replicated', ipa: '/ˈreplɪkeɪtɪd/', pos: 'v.', zh: '复制、复刻', synonyms: ['duplicated', 'reproduced'], collocation: 'replicated by factories', rootTip: 're(再)+plic(折叠)→ 复刻' },
        { word: 'endure', ipa: '/ɪnˈdjʊə(r)/', pos: 'v.', zh: '忍受、持久承受', synonyms: ['tolerate', 'withstand'], collocation: 'endure unstable income', rootTip: 'en(使)+dur(持久)→ 忍耐坚持' },
        { word: 'concedes', ipa: '/kənˈsiːdz/', pos: 'v.', zh: '（勉强）承认、让步', synonyms: ['admits', 'acknowledges'], collocation: 'concede a limitation', rootTip: 'con+cede(让步)→ 承认对方有理' },
        { word: 'relics', ipa: '/ˈrelɪks/', pos: 'n.', zh: '遗迹、时代遗珍', synonyms: ['artefacts', 'remnants'], collocation: 'surviving relics', rootTip: 're+lic(留下)→ 岁月遗存之物' },
        { word: 'comply', ipa: '/kəmˈplaɪ/', pos: 'v.', zh: '遵守、符合（法规）', synonyms: ['conform', 'adhere to'], collocation: 'comply with safety codes', rootTip: '常与介词 with 搭配' },
        { word: 'canopy', ipa: '/ˈkænəpi/', pos: 'n.', zh: '华盖、遮天蔽日的顶蓬', synonyms: ['overhead cover', 'awning'], collocation: 'dense neon canopy', rootTip: '喻指高空密布如顶篷的霓虹招牌' }
      ]
    },

    {
      id: 'pa_02',
      part: 'Part A',
      taskLabel: 'Part A · Text 2',
      yearTag: '2026 校园纪实',
      category: '校园成长',
      level: 'Lv 3-4',
      textType: '纪实报道 Report',
      wordCount: 342,
      readMinutes: 14,
      titleZh: '九龙中学“零手机午休”实验实录',
      titleEn: "Unplugged at Noon: Inside a Kowloon School's Phone-Free Experiment",
      summary: '直击一所香港九龙中学推行四周午休锁机实验的真实反响：从初时的抵触焦虑，到操场喧闹与专注力回升。',
      skillsFocus: ['段落主旨配对', 'T/F/NG 辨析', '细节推断', '撮要填词'],
      authorTone: '客观纪实且略带欣慰 (Objective yet appreciative)',
      toneArc: ['实验启动阻力', '首周戒断焦虑', '社交意外回暖', '长期机制反思'],
      paragraphs: [
        {
          id: 'p1',
          lineStart: 1,
          roleTag: '实验背景',
          mainIdeaZh: '九龙一所中学推行四周“午休零手机”试行计划，起初引发学生强烈反弹。',
          en: 'When St. Aurelia Secondary School in Kowloon Tong announced a four-week "phone-free lunch" trial last autumn, the student council inbox flooded with complaints within an hour. Under the pilot scheme, students had to lock their smartphones inside magnetic pouches from 12:30 p.m. to 1:35 p.m. Many Form Four pupils protested that midday scrolling was their only chance to unwind between relentless DSE mock drills.',
          zh: '去年秋天，位于九龙塘的圣奥蕾莉亚中学宣布试行四周“零手机午休”计划，学生会收件箱在一小时内便被投诉信淹没。根据该试点方案，学生须在中午 12 时 30 分至下午 1 时 35 分期间将手机锁入磁力袋中。许多中四同学抗议称，午间刷手机是他们在高强度 DSE 模拟操练间隙唯一喘息的机会。',
          toneWords: ['flooded', 'protested', 'relentless'],
          refTargets: [
            { pronoun: 'the pilot scheme', antecedent: 'a four-week "phone-free lunch" trial', note: '同义回指前句四周零手机午休试行计划。' }
          ]
        },
        {
          id: 'p2',
          lineStart: 9,
          roleTag: '初期阵痛',
          mainIdeaZh: '实验第一周饭堂异常安静，学生坦言无手机在手时不知如何应对沉默。',
          en: 'The first three days felt awkwardly silent. Deprived of glowing screens, clusters of teenagers stared down at their lunchboxes or fidgeted with plastic spoons, unsure how to fill the conversational gaps. Sixteen-year-old Marco Chan admitted that he reached instinctively for his empty pocket at least ten times during a single lunch break. "It was embarrassing to realise how automatic the habit had become," he recalled.',
          zh: '头三天显得尴尬而沉寂。失去发光屏幕后，三五成群的青少年低头盯着饭盒，或摆弄着塑胶汤匙，不知该如何填补对话空白。十六岁的陈柏朗坦言，仅一顿午饭的工夫，他便本能地摸了至少十次空口袋。“意识到这习惯竟已如此根深蒂固，真让人有点窘迫，”他回忆道。',
          toneWords: ['awkwardly silent', 'Deprived of', 'instinctively', 'embarrassing'],
          refTargets: [
            { pronoun: 'the habit', antecedent: 'reaching instinctively for his smartphone', note: '回指前文下意识摸手机看屏幕的习惯。' }
          ]
        },
        {
          id: 'p3',
          lineStart: 17,
          roleTag: '转机显现',
          mainIdeaZh: '第二周起，桌游、羽毛球与真实闲聊重新占领校园，饭堂音量大幅提升。',
          en: 'By the second week, however, the atmosphere across the covered playground began to shift dramatically. Without group chats to hide behind, students dusted off forgotten chess sets, organised impromptu badminton rallies, and actually finished conversations without glancing downward every twenty seconds. Canteen staff joked that the noise level had doubled, yet teachers noticed far fewer afternoon yawns during fifth-period lessons.',
          zh: '然而到了第二周，有盖操场的气氛开始出现戏剧性转变。不再能躲在群聊背后，学生们拭去尘封国际象棋上的灰尘，组织起即兴羽毛球对抗，并真正完整地聊完天，不再每隔二十秒就低头看屏。饭堂职员打趣说噪音翻了一倍，但老师们却留意到第五节课时打哈欠的学生明显变少了。',
          toneWords: ['however', 'dramatically', 'impromptu', 'far fewer'],
          refTargets: [
            { pronoun: 'the atmosphere', antecedent: 'the awkward silence during lunch breaks', note: '承接第 2 段尴尬沉默的午休氛围。' }
          ]
        },
        {
          id: 'p4',
          lineStart: 25,
          roleTag: '数据佐证',
          mainIdeaZh: '校方问卷显示近七成学生感到下午更专注，但也有少数人指出需要联系补习与家人。',
          en: 'An anonymous post-trial survey returned surprisingly nuanced results. Sixty-eight per cent of respondents reported feeling less mentally fatigued in afternoon classes, and over half voted to keep at least two phone-free lunches each week. Nevertheless, a vocal minority pointed out genuine inconveniences, such as being unable to confirm after-school tutorial venues or answer urgent messages from working parents.',
          zh: '实验后的匿名问卷给出了出人意料却层次丰富的结果。68% 的受访者表示下午课堂的精神倦怠感减轻，超过半数人投票支持每周至少保留两天无手机午休。尽管如此，仍有少数发声者指出切实不便，例如无法确认课后补习地点，或难以回复上班家长的紧急讯息。',
          toneWords: ['surprisingly nuanced', 'Nevertheless', 'vocal minority', 'genuine'],
          refTargets: [
            { pronoun: 'a vocal minority', antecedent: 'a smaller group of students who openly voiced practical concerns', note: '与前句 68% 及过半数形成鲜明对比。' }
          ]
        },
        {
          id: 'p5',
          lineStart: 33,
          roleTag: '方案迭代',
          mainIdeaZh: '校方采纳折中方案，实行“每周三日无屏+紧急联络柜台”，证明自省比硬性禁止更有效。',
          en: 'Listening to both sides, the principal opted for a compromise rather than a blanket ban: three unplugged lunch days per week paired with a staffed message desk outside the general office. More importantly, the trial nudged teenagers to recognise the invisible grip of constant notifications. As Marco concluded, "Knowing I can survive an hour offline makes me feel like I own my phone again—not the other way round."',
          zh: '听取双方意见后，校长并未采取一刀切禁令，而是选择了折中方案：每周三天无屏午休，并在校务处外设立专人联络柜台。更重要的是，这次实验促使青少年看清了无休止通知推送的无形掌控力。正如柏朗总结道：“知道自己离线一小时也能过得很好，让我觉得重新掌控了手机，而不是被手机掌控。”',
          toneWords: ['compromise', 'blanket ban', 'invisible grip', 'nudged'],
          refTargets: [
            { pronoun: 'the other way round', antecedent: 'being owned / controlled by the phone', note: '意为“反过来（被手机掌控）”，DSE 常考习语理解。' }
          ]
        }
      ],
      questions: [
        {
          id: 'q1',
          type: 'mcq',
          paraIdx: 0,
          marks: 1,
          prompt: 'Why did many Form Four pupils object to the phone-free lunch trial at first?',
          options: [
            'A. The magnetic pouches damaged their phone screens.',
            'B. They relied on lunchtime scrolling to relax between intense exam exercises.',
            'C. They needed phones to submit homework during lunch.',
            'D. The student council did not consult teachers beforehand.'
          ],
          answer: 'B',
          evidence: 'Many Form Four pupils protested that midday scrolling was their only chance to unwind between relentless DSE mock drills.',
          explanation: '【同义改写】unwind = relax；relentless DSE mock drills = intense exam exercises。完全命中 B 项。'
        },
        {
          id: 'q2',
          type: 'matching',
          paraIdx: 2,
          marks: 1,
          prompt: 'Which of the following is the BEST subheading for Paragraph 3?',
          options: [
            'A. A Noisy Problem That Annoyed Canteen Staff',
            'B. Real-World Interaction and Energy Return to Campus',
            'C. Why Chess Is Better Than Badminton for Teenagers',
            'D. Teachers Struggle With Sleepy Afternoon Students'
          ],
          answer: 'B',
          evidence: 'students dusted off forgotten chess sets, organised impromptu badminton rallies, and actually finished conversations ... far fewer afternoon yawns',
          explanation: '【Matching Headings 技巧】避开只抓局部词的干扰项（A/C/D 均以偏概全或曲解原意），B 项全面概括了本段「真实社交回归 + 下午精力回升」双主旨。'
        },
        {
          id: 'q3',
          type: 'tfng',
          paraIdx: 3,
          marks: 1,
          prompt: 'Decide if the following statement is True (T), False (F) or Not Given (NG): All students agreed that the school should ban smartphones during lunch every single day.',
          answer: 'F',
          evidence: 'over half voted to keep at least two phone-free lunches each week. Nevertheless, a vocal minority pointed out genuine inconveniences',
          explanation: '【绝对词预警】题干出现 All / every single day，原文是「超过半数支持每周至少两天，且有少数人提出不便」，直接矛盾，选 False。'
        },
        {
          id: 'q4',
          type: 'cloze',
          paraIdx: 4,
          marks: 2,
          prompt: 'Complete the sentence using ONE word from Paragraph 5: Instead of imposing a total prohibition, the school adopted a ________ by holding three screen-free lunches weekly and setting up a message desk.',
          answer: 'compromise',
          accept: ['compromise'],
          posHint: '单数可数名词 (n.)，位于不定冠词 a 后',
          evidence: 'the principal opted for a compromise rather than a blanket ban',
          explanation: '【同义定位】total prohibition 对应原文 blanket ban（一刀切禁令），其对立方案正是 a compromise（折中方案）。'
        },
        {
          id: 'q5',
          type: 'vocab_ctx',
          paraIdx: 1,
          marks: 1,
          prompt: 'Find a word in Paragraph 2 that means "done naturally without thinking or planning".',
          answer: 'instinctively',
          accept: ['instinctively', 'automatic'],
          evidence: 'Marco Chan admitted that he reached instinctively for his empty pocket at least ten times',
          explanation: '【语境引字】without thinking or planning 精准对应副词 instinctively（本能地）。注意保持与定义一致的副词词性。'
        },
        {
          id: 'q6',
          type: 'short',
          paraIdx: 4,
          marks: 2,
          prompt: 'What does Marco mean by "not the other way round" in the final sentence?',
          answer: 'He means that he no longer feels controlled or dominated by his smartphone.',
          keywords: ['controlled', 'dominated', 'owned', 'addicted', 'phone'],
          evidence: 'makes me feel like I own my phone again—not the other way round.',
          explanation: '【习语指代解释】前句说 "I own my phone"（我掌控手机），因此 "not the other way round" 指「不再被手机反过来支配/奴役」。'
        }
      ],
      syntaxHighlights: [
        {
          paraIdx: 1,
          sentence: 'Deprived of glowing screens, clusters of teenagers stared down at their lunchboxes or fidgeted with plastic spoons, unsure how to fill the conversational gaps.',
          coreSkeleton: 'Clusters of teenagers stared down at lunchboxes or fidgeted with spoons.',
          zh: '失去发光的屏幕后，三五成群的青少年低头盯着饭盒或摆弄着塑胶汤匙，不知如何填补交谈空白。',
          clauses: [
            { text: 'Deprived of glowing screens,', role: '过去分词状语', isCore: false, zh: '被剥夺了发光屏幕（处于无手机状态）', note: '表原因/伴随状态，逻辑主语为 teenagers' },
            { text: 'clusters of teenagers stared down at their lunchboxes or fidgeted with plastic spoons,', role: '核心主干', isCore: true, zh: '成群青少年盯着饭盒或摆弄汤匙', note: 'stared 与 fidgeted 并列刻画焦虑细节' },
            { text: 'unsure how to fill the conversational gaps.', role: '形容词短语作状语', isCore: false, zh: '不知怎样填补谈话空隙', note: '补充描写心理状态，极适合 Paper 2 记叙文' }
          ],
          writingTemplate: 'Deprived of [习惯依赖], [主体] [动作细节], unsure how to [应对困境].',
          sampleImitation: 'Deprived of instant search engines during the open-book seminar, several pupils flipped anxiously through printed journals, unsure how to verify their claims.'
        }
      ],
      paraphrases: [
        { original: 'unwind', examVersion: 'relax / relieve stress', note: '高频口语化书面动词' },
        { original: 'impromptu', examVersion: 'unplanned / spontaneous', note: 'B1/B2 极常考形容词' },
        { original: 'mentally fatigued', examVersion: 'tired / drained in concentration', note: 'fatigue = 疲惫，常替换 tired' },
        { original: 'a blanket ban', examVersion: 'a total / complete prohibition', note: '形象隐喻：像毯子一样全面覆盖的禁令' }
      ],
      vocab: [
        { word: 'relentless', ipa: '/rɪˈlentləs/', pos: 'adj.', zh: '持续不停的、毫不松懈的', synonyms: ['non-stop', 'unyielding'], collocation: 'relentless mock drills', rootTip: 're+lent(松懈)+less → 毫不松懈' },
        { word: 'deprived', ipa: '/dɪˈpraɪvd/', pos: 'adj./v.', zh: '被剥夺的、缺乏……的', synonyms: ['stripped of', 'lacking'], collocation: 'deprived of screens', rootTip: '常搭配介词 of' },
        { word: 'impromptu', ipa: '/ɪmˈprɒmptjuː/', pos: 'adj.', zh: '即兴的、临时起意的', synonyms: ['spontaneous', 'unplanned'], collocation: 'impromptu badminton rally', rootTip: '拉丁词源 in promptu（随时就绪）' },
        { word: 'nuanced', ipa: '/ˈnjuːɑːnst/', pos: 'adj.', zh: '层次丰富的、微妙多面的', synonyms: ['subtle', 'complex'], collocation: 'nuanced survey results', rootTip: '形容观点非黑即白，B2 冲星高频词' },
        { word: 'fatigued', ipa: '/fəˈtiːɡd/', pos: 'adj.', zh: '疲惫不堪的、倦怠的', synonyms: ['exhausted', 'weary'], collocation: 'mentally fatigued', rootTip: '名词与形容词同源，常考听力与阅读' },
        { word: 'compromise', ipa: '/ˈkɒmprəmaɪz/', pos: 'n./v.', zh: '折中方案、妥协', synonyms: ['middle ground', 'settlement'], collocation: 'opt for a compromise', rootTip: 'com(共同)+promise(承诺)→ 互相让步' }
      ]
    },

    {
      id: 'pa_03',
      part: 'Part A',
      taskLabel: 'Part A · Text 3',
      yearTag: '2025 文化随笔',
      category: '香港社会',
      level: 'Lv 4-5',
      textType: '文化随笔 Essay',
      wordCount: 362,
      readMinutes: 15,
      titleZh: '茶餐厅里的语言活化石与社区记忆',
      titleEn: "More Than Milk Tea: How Cha Chaan Tengs Encode Hong Kong's Social DNA",
      summary: '透过茶餐厅飞速落单的俚语密码与“搭台”文化，剖析香港战后草根融合精神与都市温情的演进。',
      skillsFocus: ['暗喻修辞', '指代精准追踪', '语境词义', '同义改写'],
      authorTone: '幽默睿智且充满文化自豪 (Witty, warm and culturally proud)',
      toneArc: ['落单暗号切入', '历史融合渊源', '搭台空间哲学', '时代转型守望'],
      paragraphs: [
        {
          id: 'p1',
          lineStart: 1,
          roleTag: '生动破题',
          mainIdeaZh: '茶餐厅伙计以高度压缩的粤语暗号点单，展现香港独有的效率美学。',
          en: 'Step into a bustling Mong Kok cha chaan teng at 8:15 a.m. and you will hear a linguistic symphony played at breakneck speed. Waiters scribble cryptic shorthand onto pink order slips—"206" for hot lemon cola, "walking green" for iced milk tea with condensed milk—before shouting acronyms toward the kitchen. To outsiders, this rapid-fire code sounds abrupt; to regulars, it is the heartbeat of a city that prizes efficiency above ceremony.',
          zh: '早上八点十五分踏入旺角一家熙攘的茶餐厅，你会听见一曲以极速奏响的语言交响乐。侍应生在粉红点菜单上飞快写下神秘速记——“206”代表热柠乐，“茶走”代表炼奶奶茶——随后朝厨房高声报出简称。在外来者耳中，这连珠炮般的暗号显得生硬唐突；但在熟客听来，这是一座效率至上、不拘礼节的城市脉搏。',
          toneWords: ['linguistic symphony', 'breakneck', 'abrupt', 'heartbeat'],
          refTargets: [
            { pronoun: 'this rapid-fire code', antecedent: 'the waiters\' cryptic shorthand and shouted acronyms', note: '指代前句侍应使用的速记暗号与厨房简称。' }
          ]
        },
        {
          id: 'p2',
          lineStart: 9,
          roleTag: '历史溯源',
          mainIdeaZh: '茶餐厅诞生于战后香港，将昂贵西餐改造成大众负担得起的中西合璧料理。',
          en: 'Far from being an accidental quirk, the cha chaan teng emerged in post-war Hong Kong as an act of culinary democracy. At a time when Western-style dining rooms remained prohibitively expensive for working-class families, local cafés improvised boldly—pairing macaroni with Cantonese broth, glazing thick toast with condensed milk, and straining Ceylon tea through cotton stockings for a silky texture. In doing so, they dissolved the rigid boundary between East and West on a single melamine plate.',
          zh: '茶餐厅绝非偶然奇观，它诞生于战后香港，堪称一场“饮食民主化”创举。彼时西式餐厅对工薪家庭而言高不可攀，本土冰室便大胆即兴改良——用港式上汤配通心粉，在厚多士淋上炼奶，并以棉纱布袋拉出丝滑锡兰奶茶。借此，他们在同一只仿瓷餐碟上消融了东西方的森严界限。',
          toneWords: ['culinary democracy', 'prohibitively', 'improvised boldly', 'dissolved'],
          refTargets: [
            { pronoun: 'they', antecedent: 'local cafés (cha chaan tengs)', note: '指代前句大胆创新的本地茶餐厅/冰室。' }
          ]
        },
        {
          id: 'p3',
          lineStart: 18,
          roleTag: '空间文化',
          mainIdeaZh: '“搭台”制度强迫陌生人共享方寸餐桌，悄然构筑起不打扰却互助的都市默契。',
          en: 'Equally revealing is the unspoken choreography of "dap toi", or table-sharing with strangers. During peak lunch hours, a bank executive in a tailored suit may end up elbow-to-elbow with a delivery rider slurping satay beef noodles. Although eye contact is kept politely minimal, small gestures—passing the soy sauce bottle or nudging a napkin dispenser closer—quietly reinforce an egalitarian spirit rare in stratified metropolises.',
          zh: '同样耐人寻味的，是与陌生人“搭台”时那套心照不宣的礼仪编排。午市高峰期，身穿定制西装的银行高管可能会与大口嗦沙爹牛肉面的外卖员摩肩而坐。尽管彼此礼貌地极少对视，但递过豉油樽、把纸巾盒往前轻推等微小举动，悄然巩固了一种在阶层分明的大都会里极为罕见的平等精神。',
          toneWords: ['unspoken choreography', 'elbow-to-elbow', 'egalitarian', 'stratified'],
          refTargets: [
            { pronoun: 'small gestures', antecedent: 'passing the soy sauce bottle or nudging a napkin dispenser closer', note: '破折号内为具体例证，DSE 极常考破折号解释。' }
          ]
        },
        {
          id: 'p4',
          lineStart: 27,
          roleTag: '现实挑战',
          mainIdeaZh: '数码点餐码与高昂租金正改变茶餐厅生态，令昔日喧闹的人情暗号逐渐静默。',
          en: 'Today, however, soaring rents and staff shortages are rewriting the familiar script. QR-code menus have replaced hand-scribbled slips in many chain outlets, silencing the lively banter between floor staff and the tea bar. While digital ordering reduces errors and eases pressure on ageing waiters, longtime patrons worry that stripping away human friction also erases the spontaneous warmth that once made every booth feel like an extension of home.',
          zh: '然而时至今日，高企的租金与人手短缺正在改写这出熟悉的戏码。许多连锁分店已用二维码点餐取代手写单据，令楼面伙计与水吧之间热闹的吆喝归于沉寂。尽管电子点单降低了出错率并减轻了年迈侍应的负担，但老顾客担心，抹去人与人之间的摩擦，也会一并擦掉那种令每张卡座宛如家中客厅般的自发温情。',
          toneWords: ['soaring', 'silencing', 'human friction', 'spontaneous warmth'],
          refTargets: [
            { pronoun: 'the familiar script', antecedent: 'traditional cha chaan teng ordering and lively human interaction', note: '比喻昔日茶餐厅熟稔的日常互动方式。' }
          ]
        }
      ],
      questions: [
        {
          id: 'q1',
          type: 'figurative',
          paraIdx: 0,
          marks: 2,
          prompt: 'Why does the writer describe the sounds inside a cha chaan teng as a "linguistic symphony" (Paragraph 1)?',
          answer: 'Because the waiters\' fast shorthand, shouted acronyms and kitchen calls blend together rhythmically and harmoniously despite seeming chaotic at first.',
          keywords: ['rhythm', 'harmony', 'coordinated', 'music', 'blend', 'fast', 'waiters'],
          evidence: 'you will hear a linguistic symphony played at breakneck speed. Waiters scribble cryptic shorthand ... before shouting acronyms',
          explanation: '【Metaphor 隐喻题满分公式】点出「喻体特质（symphony 交响乐：多声部协调配合、节奏紧凑而有美感）」+「文本语境（伙计速记与高声叫单的默契协作）」。'
        },
        {
          id: 'q2',
          type: 'mcq',
          paraIdx: 1,
          marks: 1,
          prompt: 'What does "culinary democracy" in Paragraph 2 suggest about early cha chaan tengs?',
          options: [
            'A. Customers voted on which Western dishes should be added to the menu.',
            'B. They made adapted Western-style food affordable and accessible to ordinary workers.',
            'C. They forced luxury European hotels to lower their prices.',
            'D. Only government officials were permitted to dine there after the war.'
          ],
          answer: 'B',
          evidence: 'Western-style dining rooms remained prohibitively expensive for working-class families, local cafés improvised boldly',
          explanation: '【词义推论】后句直接解释了「饮食民主」的含义：过去西餐对工薪阶层贵得遥不可及（prohibitively expensive），茶餐厅通过本土改良让普通市民也吃得起。选 B。'
        },
        {
          id: 'q3',
          type: 'tfng',
          paraIdx: 2,
          marks: 1,
          prompt: 'Decide if the following statement is True (T), False (F) or Not Given (NG): Strangers who share a table during lunch hours usually engage in long personal conversations.',
          answer: 'F',
          evidence: 'Although eye contact is kept politely minimal, small gestures—passing the soy sauce bottle...',
          explanation: '【细节反转】原文指出搭台时双方礼貌地尽量减少眼神接触（eye contact is kept politely minimal），通过递调味品等无声小动作互动，而非长篇攀谈，故为 False。'
        },
        {
          id: 'q4',
          type: 'vocab_ctx',
          paraIdx: 2,
          marks: 1,
          prompt: 'Find a word in Paragraph 3 that means "believing that all people are equally important and deserve equal treatment".',
          answer: 'egalitarian',
          accept: ['egalitarian'],
          evidence: 'quietly reinforce an egalitarian spirit rare in stratified metropolises.',
          explanation: '【B2 级高频词】egalitarian（平等主义的），与后文 stratified（阶层固化的）构成精准反义线索！'
        },
        {
          id: 'q5',
          type: 'cloze',
          paraIdx: 3,
          marks: 2,
          prompt: 'Complete the summary using ONE word from Paragraph 4: Although QR-code menus improve accuracy and lighten the workload of older staff, loyal customers fear that removing everyday human ________ could undermine the cosy atmosphere.',
          answer: 'friction',
          accept: ['friction'],
          posHint: '不可数名词 (n.)，位于形容词 human 后',
          evidence: 'longtime patrons worry that stripping away human friction also erases the spontaneous warmth',
          explanation: '【语境精读】此处的 human friction 并非贬义冲突，而是指人与人之间真实、略带粗糙感却充满温度的面对面互动。'
        }
      ],
      syntaxHighlights: [
        {
          paraIdx: 3,
          sentence: 'While digital ordering reduces errors and eases pressure on ageing waiters, longtime patrons worry that stripping away human friction also erases the spontaneous warmth that once made every booth feel like an extension of home.',
          coreSkeleton: 'Longtime patrons worry that stripping away human friction erases the warmth.',
          zh: '尽管电子点单降低了出错率并减轻了年迈侍应的压力，但老顾客担心，抹去人际磨合感也会同时擦掉昔日令每张卡座恍如家中延伸般的自发温情。',
          clauses: [
            { text: 'While digital ordering reduces errors and eases pressure on ageing waiters,', role: '让步状语从句', isCore: false, zh: '尽管电子点单减少错误并减轻年老伙计负担', note: 'While 放句首常表让步“尽管”' },
            { text: 'longtime patrons worry that stripping away human friction also erases the spontaneous warmth', role: '主干+宾语从句', isCore: true, zh: '老顾客担心抹去人际摩擦也会抹除自发温情', note: '动名词短语 stripping away... 作从句主语' },
            { text: 'that once made every booth feel like an extension of home.', role: '定语从句', isCore: false, zh: '曾让每张卡座宛如家之延伸的（温情）', note: '修饰先行词 spontaneous warmth' }
          ],
          writingTemplate: 'While [科技便利] reduces [缺点] and eases [负担], critics worry that stripping away [人文元素] also erases [情感价值].',
          sampleImitation: 'While self-checkout kiosks reduce queues and ease pressure on cashiers, sociologists worry that stripping away casual greetings also erases the everyday friendliness that holds neighbourhoods together.'
        }
      ],
      paraphrases: [
        { original: 'prohibitively expensive', examVersion: 'far too costly to afford', note: '程度副词 prohibitively 表“贵到令人望而却步”' },
        { original: 'egalitarian spirit', examVersion: 'sense of social equality', note: '形容词转为名词短语' },
        { original: 'soaring rents', examVersion: 'rapidly escalating leasing costs', note: 'soar = 飙升' },
        { original: 'longtime patrons', examVersion: 'loyal / regular customers', note: 'patron 意为常客、光顾者' }
      ],
      vocab: [
        { word: 'cryptic', ipa: '/ˈkrɪptɪk/', pos: 'adj.', zh: '晦涩难懂的、暗号般的', synonyms: ['mysterious', 'coded'], collocation: 'cryptic shorthand', rootTip: 'crypt(隐藏)+ic → 隐藏含义的' },
        { word: 'prohibitively', ipa: '/prəˈhɪbətɪvli/', pos: 'adv.', zh: '高昂得令人望而却步地', synonyms: ['excessively', 'unaffordably'], collocation: 'prohibitively expensive', rootTip: 'prohibit(阻止)→ 贵到把人挡在门外' },
        { word: 'egalitarian', ipa: '/iˌɡælɪˈteəriən/', pos: 'adj.', zh: '平等主义的、一视同仁的', synonyms: ['equal', 'classless'], collocation: 'egalitarian spirit', rootTip: '法语 égal（平等）同源' },
        { word: 'stratified', ipa: '/ˈstrætɪfaɪd/', pos: 'adj.', zh: '分层的、阶层固化的', synonyms: ['layered', 'hierarchical'], collocation: 'stratified metropolis', rootTip: 'strata(地层/阶层)→ 分层化的' },
        { word: 'banter', ipa: '/ˈbæntə(r)/', pos: 'n.', zh: '轻松幽默的打趣闲聊', synonyms: ['playful chat', 'repartee'], collocation: 'lively banter', rootTip: '常指熟人之间热络友善的调侃' },
        { word: 'patrons', ipa: '/ˈpeɪtrənz/', pos: 'n.', zh: '常客、老主顾、赞助人', synonyms: ['regulars', 'customers'], collocation: 'longtime patrons', rootTip: 'DSE 餐饮与文化类文章超高频词' }
      ]
    },

    {
      id: 'pa_04',
      part: 'Part A',
      taskLabel: 'Part A · Text 4',
      yearTag: '2026 环保热点',
      category: '环保城建',
      level: 'Lv 4-5',
      textType: '专题新闻 News Feature',
      wordCount: 356,
      readMinutes: 15,
      titleZh: '告别即弃塑胶：香港“走塑”的理想与摩擦',
      titleEn: "Beyond the Wooden Fork: Navigating Hong Kong's Single-Use Plastic Ban",
      summary: '审视香港“走塑”政策落地后食肆、校园与市民的真实适应过程，反思纸质替代品痛点与可重用餐盒共享实验。',
      skillsFocus: ['因果推理', '观点态度', 'T/F/NG 辨析', '撮要变形'],
      authorTone: '务实平衡且具建设性 (Pragmatic, balanced and constructive)',
      toneArc: ['政策实施现状', '替代餐具槽点', '校园循环试行', '制度习惯双驱动'],
      paragraphs: [
        {
          id: 'p1',
          lineStart: 1,
          roleTag: '政策切入',
          mainIdeaZh: '香港实施即弃胶餐具管制后，外卖文化深厚的都市面临阵痛。',
          en: 'When Hong Kong rolled out its ban on expanded polystyrene and single-use plastic cutlery, environmental groups hailed the move as long overdue. Yet in a city where takeaway meals fuel twelve-hour workdays, the transition proved far bumpier than policy brochures suggested. Overnight, soggy paper straws and shallow wooden spoons became the unlikely protagonists of heated online debates.',
          zh: '当香港正式推行发泡胶及即弃塑胶餐具管制时，环保团体盛赞此举期待已久。然而在这座靠外卖支撑十二小时工作日的城市，转型过程远比政策小册子所描绘的颠簸得多。一夜之间，浸软的纸饮管与浅口木汤匙意外成了网络热议的主角。',
          toneWords: ['hailed', 'long overdue', 'far bumpier', 'unlikely protagonists'],
          refTargets: [
            { pronoun: 'the move', antecedent: 'Hong Kong\'s ban on expanded polystyrene and single-use plastic cutlery', note: '指代前句香港推行的走塑禁令。' }
          ]
        },
        {
          id: 'p2',
          lineStart: 9,
          roleTag: '现实摩擦',
          mainIdeaZh: '小本食肆抱怨环保替代品成本更高、体验欠佳，顾客满意度受影响。',
          en: 'Small family-run eateries felt the pinch most acutely. Switching to bamboo or sugarcane-fibre containers raised packaging expenses by roughly thirty per cent—a margin that tight-budget noodle shops could scarcely absorb without nudging up menu prices. Worse still, some biodegradable lids warped under steaming soup, prompting frustrated customers to blame shopkeepers for leaky deliveries.',
          zh: '小本经营的家庭式食肆首当其冲感受到压力。改用竹制或甘蔗纤维餐盒令包装开支飙升约三成——利润微薄的面店若不微调餐牌定价，几乎无力自行消化。更糟糕的是，部分可降解盒盖在滚烫汤水蒸汽下变形，令不满的顾客把外卖漏汤归咎于店主。',
          toneWords: ['felt the pinch', 'scarcely absorb', 'Worse still', 'frustrated'],
          refTargets: [
            { pronoun: 'a margin', antecedent: 'the roughly 30% increase in packaging expenses', note: '同位语解释前文约三成的包装成本涨幅。' }
          ]
        },
        {
          id: 'p3',
          lineStart: 17,
          roleTag: '破局案例',
          mainIdeaZh: '新界一所中学与社区初创合作推行“借还不锈钢饭盒”系统，显著减少垃圾。',
          en: 'Yet promising workarounds are quietly taking root. At a secondary school in Sha Tin, student eco-prefects partnered with a local start-up to launch a borrow-and-return stainless-steel lunchbox scheme. Pupils scan their Octopus cards to check out clean containers for free and drop them into sanitising kiosks after class. Within one term, the canteen slashed disposable packaging waste by seventy-four per cent while saving money on bulk replacements.',
          zh: '不过，充满潜力的破局之道正在悄然生根。在沙田一所中学，学生环保风纪与本地初创企业合作推出不锈钢饭盒借还计划。同学轻拍八达通即可免费借出洁净餐盒，课后投入消毒回收亭即可归还。仅一个学期，饭堂便削减了 74% 的即弃包装废料，同时省下了批量采购替代餐具的开支。',
          toneWords: ['Yet promising', 'taking root', 'slashed'],
          refTargets: [
            { pronoun: 'them', antecedent: 'the stainless-steel containers', note: '指代学生借用的不锈钢餐盒。' }
          ]
        },
        {
          id: 'p4',
          lineStart: 26,
          roleTag: '深度结论',
          mainIdeaZh: '可持续减废不应只是把塑料换成另一种一次性垃圾，而应通过便捷设施重塑重用习惯。',
          en: 'Environmental analysts note that swapping plastic forks for disposable wooden ones merely shifts the waste burden from oceans to landfills and forests. Lasting progress, they argue, depends less on shaming busy commuters than on designing frictionless reuse systems—such as deposit-return stations outside MTR exits—that make the green choice the easiest default.',
          zh: '环保分析员指出，仅仅把塑胶叉换成即弃木叉，只是将垃圾负担从海洋转移至堆填区与森林。他们认为，持久的进步与其靠羞辱奔波的上班族，不如设计无缝便捷的循环系统——例如在港铁站出口外设置按金回收机——让环保选择成为最省心的默认项。',
          toneWords: ['merely shifts', 'Lasting progress', 'frictionless', 'easiest default'],
          refTargets: [
            { pronoun: 'they', antecedent: 'Environmental analysts', note: '回指本段首句主语环保分析员。' }
          ]
        }
      ],
      questions: [
        {
          id: 'q1',
          type: 'mcq',
          paraIdx: 1,
          marks: 1,
          prompt: 'Which TWO difficulties did small eateries face after switching to eco-friendly packaging (Paragraph 2)?',
          options: [
            'A. Higher packaging costs and lids deforming with hot soup',
            'B. Staff resignations and shorter lunch operating hours',
            'C. Government fines and shortage of noodle suppliers',
            'D. Refusal of delivery platforms to pick up bamboo boxes'
          ],
          answer: 'A',
          evidence: 'raised packaging expenses by roughly thirty per cent ... some biodegradable lids warped under steaming soup',
          explanation: '【同义改写定位】warped = deforming（变形）；packaging expenses = packaging costs。准确命中 A 项。'
        },
        {
          id: 'q2',
          type: 'tfng',
          paraIdx: 2,
          marks: 1,
          prompt: 'Decide if the following statement is True (T), False (F) or Not Given (NG): Students at the Sha Tin school had to pay a HK$20 fee every time they borrowed a stainless-steel lunchbox.',
          answer: 'F',
          evidence: 'Pupils scan their Octopus cards to check out clean containers for free',
          explanation: '【直接矛盾】原文明确说 check out clean containers for free（免费借用），与题干每次付 20 港元直接冲突，选 False。'
        },
        {
          id: 'q3',
          type: 'cloze',
          paraIdx: 3,
          marks: 2,
          prompt: 'Complete the summary using ONE word from Paragraph 4 (change form if necessary): Analysts warn that replacing plastic with throwaway wood only ________ environmental waste elsewhere; the key is building convenient reuse networks.',
          answer: 'shifts',
          accept: ['shifts'],
          posHint: '第三人称单数动词 (v.)，主语为动名词短语 replacing...',
          evidence: 'swapping plastic forks for disposable wooden ones merely shifts the waste burden',
          explanation: '【动词主谓一致】动名词短语 replacing... 作主语，谓语动词需用三单形式 shifts，与原文吻合。'
        },
        {
          id: 'q4',
          type: 'short',
          paraIdx: 3,
          marks: 2,
          prompt: 'According to Paragraph 4, how should Hong Kong encourage lasting waste reduction instead of shaming commuters?',
          answer: 'By creating effortless, convenient reuse systems like deposit-return machines near MTR stations so choosing reusable items becomes the simplest option.',
          keywords: ['convenient', 'reuse', 'deposit', 'MTR', 'easy', 'default', 'system'],
          evidence: 'designing frictionless reuse systems—such as deposit-return stations outside MTR exits—that make the green choice the easiest default.',
          explanation: '【防盲抄改写】将 frictionless reuse systems 改写为 convenient/effortless reuse networks，并点出「让环保成为最简单的默认选择」。'
        }
      ],
      syntaxHighlights: [
        {
          paraIdx: 3,
          sentence: 'Lasting progress, they argue, depends less on shaming busy commuters than on designing frictionless reuse systems—such as deposit-return stations outside MTR exits—that make the green choice the easiest default.',
          coreSkeleton: 'Lasting progress depends less on shaming commuters than on designing reuse systems.',
          zh: '他们认为，持久的进步与其说取决于羞辱忙碌的通勤者，不如说在于设计无缝便捷的重用系统（如港铁口按金回收站），让绿色选择成为最轻松的默认选项。',
          clauses: [
            { text: 'Lasting progress', role: '主语', isCore: true, zh: '持久的进步', note: '核心主语' },
            { text: ', they argue,', role: '插入语', isCore: false, zh: '他们主张', note: '双逗号隔开，阅读时可先跳过' },
            { text: 'depends less on shaming busy commuters than on designing frictionless reuse systems', role: '核心谓语比较结构', isCore: true, zh: '与其靠羞辱通勤者，不如靠设计无缝重用系统', note: 'less on A than on B 是 DSE 议论文神级比较句型！' },
            { text: '—such as deposit-return stations outside MTR exits—', role: '破折号举例插入语', isCore: false, zh: '如港铁出口外的按金归还站', note: '具体具象化举例' },
            { text: 'that make the green choice the easiest default.', role: '定语从句', isCore: false, zh: '令环保选择成为最简易默认项的（系统）', note: '远距离修饰前面的 reuse systems' }
          ],
          writingTemplate: 'Lasting progress depends less on [消极手段] than on designing [积极机制] that make [理想行为] the easiest default.',
          sampleImitation: 'Lasting academic growth depends less on punishing test mistakes than on designing supportive feedback loops that make reflection the easiest default.'
        }
      ],
      paraphrases: [
        { original: 'long overdue', examVersion: 'should have been introduced much earlier', note: '高频政策评论表达' },
        { original: 'felt the pinch', examVersion: 'suffered financial pressure', note: '地道习语：手头紧、感受到经济压力' },
        { original: 'warped', examVersion: 'bent out of shape / deformed', note: '物理形变动词' },
        { original: 'frictionless', examVersion: 'smooth and effortless', note: '科技与政策类高频词：无阻力的、顺滑的' }
      ],
      vocab: [
        { word: 'overdue', ipa: '/ˌəʊvəˈdjuː/', pos: 'adj.', zh: '早该发生的、逾期未至的', synonyms: ['belated', 'delayed'], collocation: 'long overdue reform', rootTip: 'over(超过)+due(到期)' },
        { word: 'acutely', ipa: '/əˈkjuːtli/', pos: 'adv.', zh: '敏锐地、剧烈地、切身地', synonyms: ['sharply', 'intensely'], collocation: 'feel the pinch acutely', rootTip: 'acute 意为尖锐的、急性的' },
        { word: 'warped', ipa: '/wɔːpt/', pos: 'v./adj.', zh: '翘曲变形、扭曲', synonyms: ['twisted', 'deformed'], collocation: 'lids warped under heat', rootTip: '既可指物体受热变形，也可指观念扭曲' },
        { word: 'workarounds', ipa: '/ˈwɜːkəraʊndz/', pos: 'n.', zh: '变通办法、破局巧思', synonyms: ['alternatives', 'solutions'], collocation: 'promising workarounds', rootTip: 'work + around → 绕开障碍的办法' },
        { word: 'slashed', ipa: '/slæʃt/', pos: 'v.', zh: '大幅削减', synonyms: ['cut drastically', 'reduced sharply'], collocation: 'slashed waste by 74%', rootTip: '新闻写作超高频动态动词' },
        { word: 'frictionless', ipa: '/ˈfrɪkʃənləs/', pos: 'adj.', zh: '无阻力的、丝滑便捷的', synonyms: ['seamless', 'effortless'], collocation: 'frictionless reuse system', rootTip: 'friction(摩擦)+less' }
      ]
    }
  ];
})(window);
