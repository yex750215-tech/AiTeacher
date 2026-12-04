/**
 * HKDSE Paper 3 综合聆听 — Part A 精品仿真精听资源库 (Tasks 1-4 全覆盖)
 * 含多角色口音绑定、思维意群切分、路标信号词、干扰反转陷阱、语流音变标注与真实考题
 */
(function (global) {
  'use strict';
  const L = (global.DseListenData = global.DseListenData || {});

  L.ACCENT_PROFILES = {
    mixed: { id: 'mixed', label: '考场原版混音', short: '考场混音', desc: '贴合 HKEAA 真实考场，按角色自动分配港/英/澳/美多元口音' },
    uk: { id: 'uk', label: '纯正英音 (UK)', short: '英音', desc: '全篇切换至伦敦英式神经语音 (Sonia / Ryan)' },
    hk: { id: 'hk', label: '港式英语 (HK)', short: '港音', desc: '全篇切换至香港本地英语神经语音 (Yan / Sam)' },
    au: { id: 'au', label: '澳洲口音 (AU)', short: '澳音', desc: '全篇切换至悉尼澳式神经语音，专攻元音偏移 (Natasha / William)' },
    us: { id: 'us', label: '标准美音 (US)', short: '美音', desc: '全篇切换至美式广播神经语音 (Jenny / Guy)' }
  };

  L.SPEAKER_VOICES = {
    host_uk: { voice: 'en-GB-RyanNeural', lang: 'en-GB', gender: 'M', accent: '英音 UK', badgeColor: '#2563eb' },
    host_uk_f: { voice: 'en-GB-SoniaNeural', lang: 'en-GB', gender: 'F', accent: '英音 UK', badgeColor: '#4f46e5' },
    student_hk: { voice: 'en-HK-YanNeural', lang: 'en-HK', gender: 'F', accent: '港音 HK', badgeColor: '#ea580c' },
    student_hk_m: { voice: 'en-HK-SamNeural', lang: 'en-HK', gender: 'M', accent: '港音 HK', badgeColor: '#d97706' },
    guest_au: { voice: 'en-AU-NatashaNeural', lang: 'en-AU', gender: 'F', accent: '澳音 AU', badgeColor: '#059669' },
    guest_au_m: { voice: 'en-AU-WilliamNeural', lang: 'en-AU', gender: 'M', accent: '澳音 AU', badgeColor: '#0d9488' },
    expert_us: { voice: 'en-US-GuyNeural', lang: 'en-US', gender: 'M', accent: '美音 US', badgeColor: '#7c3aed' },
    expert_us_f: { voice: 'en-US-JennyNeural', lang: 'en-US', gender: 'F', accent: '美音 US', badgeColor: '#9333ea' }
  };

  L.PART_A_SETS = [
    {
      id: 'pa_01_green_fair',
      part: 'Part A',
      taskLabel: 'Task 1 · 表单与改口',
      yearTag: '2025 模拟热点',
      category: '校园生活',
      level: 'Lv 3-4',
      diffRank: 1,
      durationLabel: '02:35',
      accentTag: '港音 + 英音',
      titleZh: '校园绿色创新节报名与改期筹备',
      titleEn: 'Green Innovation Fair Registration & Schedule Update',
      summary: '中学环保学会干事与顾问老师核对展览表单，密集埋藏改期、人名逐字拼写与预算折扣三大 Task 1 必考陷阱。',
      skillsFocus: ['表单拼写', '数字时间改口', '价格折扣陷阱'],
      speakers: [
        { id: 'host_uk_f', name: 'Ms. Clarke', role: '环保学会顾问' },
        { id: 'student_hk_m', name: 'Kelvin', role: '中五筹委主席' }
      ],
      lines: [
        {
          speakerId: 'host_uk_f',
          en: "Morning, Kelvin. Let's finalise the registration form for the Green Innovation Fair before we upload it to the school intranet.",
          zh: '早安，Kelvin。我们在把绿色创新节报名表上传到校园内网前，先最后确认一下细节吧。',
          chunks: ["Morning, Kelvin.", "Let's finalise the registration form", "for the Green Innovation Fair", "before we upload it to the school intranet."],
          signposts: ['before we'],
          traps: [],
          phonetics: [
            { phrase: 'upload it to', type: '连读+闪音', note: 'upload 尾音 /d/ 与 it 连读，it 的 /t/ 在 to 前失爆合并' }
          ],
          dictationKeys: ['finalise', 'registration', 'intranet'],
          answerAnchor: ''
        },
        {
          speakerId: 'student_hk_m',
          en: "Sure, Ms. Clarke. Originally we booked Saturday the fourteenth of March, wait—actually, the Hall is used for mock exams, so we've moved it to the twenty-first instead.",
          zh: '好的，Clarke 老师。我们原本预订了 3 月 14 日周六，等等——实际上礼堂要用来考模拟考，所以我们改到了 3 月 21 日。',
          chunks: ["Sure, Ms. Clarke.", "Originally we booked Saturday the fourteenth of March,", "wait—actually, the Hall is used for mock exams,", "so we've moved it to the twenty-first instead."],
          signposts: ['Originally', 'wait—actually', 'instead'],
          traps: [{ text: 'fourteenth of March', reason: '经典改期陷阱！先用 Originally 抛出旧日期，随后用 wait—actually + instead 推翻，正确答案是 21 March' }],
          phonetics: [
            { phrase: "we've moved it to", type: '省音+连读', note: 'moved 尾音 /d/ 弱化，快速滑入 it to，极易听漏时态' }
          ],
          dictationKeys: ['Originally', 'fourteenth', 'twenty-first', 'instead'],
          answerAnchor: 'Q1'
        },
        {
          speakerId: 'host_uk_f',
          en: "Good catch. And who is our keynote speaker this year? Is it still Professor Wong from CUHK?",
          zh: '改得及时。今年我们的主讲嘉宾是谁？还是中大的黄教授吗？',
          chunks: ["Good catch.", "And who is our keynote speaker this year?", "Is it still Professor Wong from CUHK?"],
          signposts: ['And who is'],
          traps: [{ text: 'Professor Wong', reason: '提问中预埋的旧嘉宾干扰项，需听清下一句是否否定' }],
          phonetics: [
            { phrase: 'keynote speaker', type: '失爆', note: 'keynote 尾音 /t/ 在 /s/ 前不完全爆破' }
          ],
          dictationKeys: ['keynote', 'speaker'],
          answerAnchor: ''
        },
        {
          speakerId: 'student_hk_m',
          en: "He's away in Singapore, so Dr. Alicia Pendelton is stepping in. That's spelt P-E-N-D-E-L-T-O-N, from the Harbour Sustainability Lab.",
          zh: '他正好去新加坡出差了，所以由海港可持续发展实验室的 Alicia Pendelton 博士代讲。拼写是 P-E-N-D-E-L-T-O-N。',
          chunks: ["He's away in Singapore,", "so Dr. Alicia Pendelton is stepping in.", "That's spelt P-E-N-D-E-L-T-O-N,", "from the Harbour Sustainability Lab."],
          signposts: ["That's spelt"],
          traps: [{ text: 'Pendelton', reason: 'DSE Task 1 必考逐字拼写题！常见拼法是 Pendleton，但录音故意拼作 P-E-N-D-E-L-T-O-N，必须按字母一字不差记录！' }],
          phonetics: [
            { phrase: 'stepping in', type: '连读', note: 'ng 与 in 自然过渡，注意短语 step in 意为“接替/代打”' }
          ],
          dictationKeys: ['Pendelton', 'Sustainability'],
          answerAnchor: 'Q2'
        },
        {
          speakerId: 'host_uk_f',
          en: "Got it. Now about the booth deposit: the leaflet says one hundred and fifty dollars per team, right?",
          zh: '记下了。那摊位押金方面：宣传单上写每队 150 港币，对吧？',
          chunks: ["Got it.", "Now about the booth deposit:", "the leaflet says one hundred and fifty dollars per team, right?"],
          signposts: ['Now about'],
          traps: [{ text: '150 dollars', reason: '数字基数干扰，需警惕紧接着的减免或学生优惠条件' }],
          phonetics: [
            { phrase: 'hundred and fifty', type: '弱读', note: 'and 弱读为 /ən/，fifty 注意重音在第一音节避免与 fifteen 混淆' }
          ],
          dictationKeys: ['booth', 'deposit', 'fifty'],
          answerAnchor: ''
        },
        {
          speakerId: 'student_hk_m',
          en: "That's for external community groups. For our own students, it's discounted to eighty dollars, and it's fully refundable if they sort their recycling properly.",
          zh: '那是给校外社区团体的。如果是本校学生，优惠后是 80 港币，而且只要他们做好回收分类就可以全额退还。',
          chunks: ["That's for external community groups.", "For our own students,", "it's discounted to eighty dollars,", "and it's fully refundable if they sort their recycling properly."],
          signposts: ['For our own students', 'if'],
          traps: [{ text: 'external community groups', reason: '对象限定陷阱！题干问的是 Student booth fee，因此 150 是校外价，80 才是学生价' }],
          phonetics: [
            { phrase: 'sort their recycling', type: '失爆', note: 'sort 尾音 /t/ 在 th 前弱化停顿' }
          ],
          dictationKeys: ['external', 'discounted', 'eighty', 'refundable'],
          answerAnchor: 'Q3'
        },
        {
          speakerId: 'host_uk_f',
          en: "Brilliant. One last thing—remind teams not to bring disposable plastic banners. We only allow fabric signs or digital tablets at the stalls.",
          zh: '太好了。最后一件事——提醒各队不要带一次性塑料横幅。摊位上只允许使用布质标牌或电子平板。',
          chunks: ["Brilliant. One last thing—", "remind teams not to bring disposable plastic banners.", "We only allow fabric signs or digital tablets at the stalls."],
          signposts: ['One last thing', 'not to', 'only allow'],
          traps: [{ text: 'disposable plastic banners', reason: '否定指令！塑料横幅是禁止项（Prohibited），布质标牌和电子平板才是允许项' }],
          phonetics: [
            { phrase: 'not to bring', type: '叠合音', note: 'not 尾音 /t/ 与 to 首音 /t/ 合并为一个 /t/，to 弱读成 /tə/' }
          ],
          dictationKeys: ['disposable', 'banners', 'fabric', 'tablets'],
          answerAnchor: 'Q4'
        }
      ],
      questions: [
        {
          id: 'q1',
          type: 'blank',
          prompt: '1. Confirmed Event Date: Saturday, __________ March',
          answer: '21',
          accept: ['21', '21st', 'twenty-first', 'twenty first'],
          lineIdx: 1,
          trapNote: '干扰项是 14th（因模拟考被改口推翻），注意信号词 wait—actually 和 instead。',
          explanation: 'Kelvin 明确说明礼堂被模拟考占用，因此改期至 the twenty-first (21st) of March。'
        },
        {
          id: 'q2',
          type: 'blank',
          prompt: '2. Keynote Speaker Surname: Dr. Alicia __________',
          answer: 'Pendelton',
          accept: ['pendelton'],
          lineIdx: 3,
          trapNote: 'DSE 高频拼写陷阱：不是常见的 Pendleton，录音逐字母拼出 P-E-N-D-E-L-T-O-N。',
          explanation: 'Professor Wong 出差新加坡，由 Dr. Alicia Pendelton 代讲，务必严格按逐字拼读填对。'
        },
        {
          id: 'q3',
          type: 'blank',
          prompt: '3. Refundable Deposit for School Student Teams: HK$ __________',
          answer: '80',
          accept: ['80', 'eighty'],
          lineIdx: 5,
          trapNote: '区分对象！HK$150 是 external community groups（校外团体）费用，本校学生价为 HK$80。',
          explanation: 'Kelvin 指出 "For our own students, it\'s discounted to eighty dollars"。'
        },
        {
          id: 'q4',
          type: 'mcq',
          prompt: '4. Which display material is STRICTLY FORBIDDEN at the booths?',
          options: [
            'A. Reusable fabric signs',
            'B. Digital tablets',
            'C. Disposable plastic banners',
            'D. Recycled cardboard posters'
          ],
          answer: 'C',
          lineIdx: 6,
          trapNote: '抓紧否定路标词 "not to bring" 和肯定限定词 "only allow"。',
          explanation: 'Ms. Clarke 强调不要带 disposable plastic banners，只允许布质标牌或电子平板。'
        }
      ],
      vocab: [
        { word: 'finalise', ipa: '/ˈfaɪnəlaɪz/', pos: 'v.', zh: '最终敲定', confuse: 'finally', collocation: 'finalise the schedule' },
        { word: 'refundable', ipa: '/rɪˈfʌndəbl/', pos: 'adj.', zh: '可退还的', confuse: 'refusal', collocation: 'fully refundable deposit' },
        { word: 'disposable', ipa: '/dɪˈspəʊzəbl/', pos: 'adj.', zh: '一次性的', confuse: 'indispensable', collocation: 'disposable plastic' },
        { word: 'intranet', ipa: '/ˈɪntrənet/', pos: 'n.', zh: '校内网/内联网', confuse: 'internet', collocation: 'school intranet' }
      ]
    },

    {
      id: 'pa_02_neon_heritage',
      part: 'Part A',
      taskLabel: 'Task 2 · 保育访谈与表格',
      yearTag: '2022 经典题材',
      category: '香港社会',
      level: 'Lv 4-5',
      diffRank: 2,
      durationLabel: '03:05',
      accentTag: '英音 + 港音',
      titleZh: '香港霓虹灯招牌保育导赏团',
      titleEn: 'Hong Kong Neon Signage Conservation & Night Tour',
      summary: '电台文化节目专访霓虹灯保育策展人，涵盖拆卸条例、工艺难点、夜游路线细节与门票安排，对应 Task 2 信息归类与多维推证。',
      skillsFocus: ['因果定位', '同义替换', '细节筛选'],
      speakers: [
        { id: 'host_uk', name: 'Owen', role: '港台文化主持' },
        { id: 'student_hk', name: 'Mandy', role: '霓虹保育策展人' }
      ],
      lines: [
        {
          speakerId: 'host_uk',
          en: "Welcome back to City Pulse. Tonight we're talking to Mandy Lam, who has spent six years rescuing iconic neon signs across Kowloon.",
          zh: '欢迎回到《城市脉搏》。今晚我们请到林曼迪，她花了六年时间在九龙各区抢救标志性的霓虹招牌。',
          chunks: ["Welcome back to City Pulse.", "Tonight we're talking to Mandy Lam,", "who has spent six years", "rescuing iconic neon signs across Kowloon."],
          signposts: ['Tonight'],
          traps: [],
          phonetics: [
            { phrase: 'spent six years', type: '辅音群简化', note: 'spent 尾音 /t/ 在 /s/ 前极轻，连读流畅' }
          ],
          dictationKeys: ['iconic', 'rescuing', 'Kowloon'],
          answerAnchor: ''
        },
        {
          speakerId: 'student_hk',
          en: "Thanks, Owen. Many listeners assume neon vanished simply because LED is brighter, yet the real turning point was stricter building safety regulations introduced after 2010.",
          zh: '谢谢 Owen。许多听众以为霓虹灯消失仅仅是因为 LED 更亮，但真正的转折点其实是 2010 年后收紧的建筑物安全条例。',
          chunks: ["Thanks, Owen.", "Many listeners assume neon vanished simply because LED is brighter,", "yet the real turning point was", "stricter building safety regulations introduced after 2010."],
          signposts: ['Many listeners assume', 'yet the real turning point'],
          traps: [{ text: 'LED is brighter', reason: '经典“大众误解 vs 真实主因”陷阱！assume 引出干扰项，yet the real turning point 才引出答案' }],
          phonetics: [
            { phrase: 'turning point was', type: '失爆', note: 'point 尾音 /t/ 在 /w/ 前失爆，注意抓 safety regulations' }
          ],
          dictationKeys: ['vanished', 'turning', 'regulations'],
          answerAnchor: 'Q1'
        },
        {
          speakerId: 'host_uk',
          en: "And repairing an old glass tube isn't just about plugging in a wire, is it? I heard glass-bending takes years to master.",
          zh: '修复旧玻璃灯管可不只是接根电线那么简单吧？听说弯制玻璃管需要好几年才能练成。',
          chunks: ["And repairing an old glass tube", "isn't just about plugging in a wire, is it?", "I heard glass-bending takes years to master."],
          signposts: ["isn't just about"],
          traps: [],
          phonetics: [
            { phrase: 'plugging in a', type: '连读', note: 'in + a 连读成 /ɪnə/，语速极快' }
          ],
          dictationKeys: ['repairing', 'master'],
          answerAnchor: ''
        },
        {
          speakerId: 'student_hk',
          en: "Exactly. Today fewer than ten master craftsmen remain in Hong Kong. Our workshop pairs retired masters with design undergraduates so the bending techniques aren't lost forever.",
          zh: '没错。如今全香港剩下的霓虹灯老师傅不到十位。我们的工坊让退休师傅与设计系本科生结对，好让弯管工艺不致永久失传。',
          chunks: ["Exactly. Today fewer than ten master craftsmen remain in Hong Kong.", "Our workshop pairs retired masters with design undergraduates", "so the bending techniques aren't lost forever."],
          signposts: ['fewer than', 'so'],
          traps: [{ text: 'fewer than ten', reason: '数量词精确捕捉：fewer than ten = under 10，切忌错选 "over ten" 或 "exactly ten"' }],
          phonetics: [
            { phrase: 'fewer than ten', type: '弱读', note: 'than 弱读为 /ðən/，整体听起来像 fewer-n-ten' }
          ],
          dictationKeys: ['craftsmen', 'retired', 'undergraduates', 'techniques'],
          answerAnchor: 'Q2'
        },
        {
          speakerId: 'host_uk',
          en: "Tell us about your upcoming Heritage Night Walk. Does it start in Mong Kok as usual?",
          zh: '跟我们介绍一下即将举行的保育夜游吧。还是照常在旺角集合出发吗？',
          chunks: ["Tell us about your upcoming Heritage Night Walk.", "Does it start in Mong Kok as usual?"],
          signposts: ['as usual'],
          traps: [{ text: 'Mong Kok', reason: '“照常”暗示旧路线，高度预警下一句即将更改集合点' }],
          phonetics: [
            { phrase: 'Tell us about', type: '连读', note: 'Tell + us + about 三词连读成 /tel əs əbaʊt/' }
          ],
          dictationKeys: ['upcoming', 'Heritage'],
          answerAnchor: ''
        },
        {
          speakerId: 'student_hk',
          en: "We actually moved the meeting point to Yau Ma Tei MTR Exit C because roadworks on Nathan Road made Mong Kok too congested. The tour ends at our Sham Shui Po archive gallery.",
          zh: '我们其实把集合点改到了油麻地港铁站 C 出口，因为弥敦道修路让旺角太拥挤了。导赏团终点是我们位于深水埗的档案展馆。',
          chunks: ["We actually moved the meeting point to Yau Ma Tei MTR Exit C", "because roadworks on Nathan Road made Mong Kok too congested.", "The tour ends at our Sham Shui Po archive gallery."],
          signposts: ['actually moved', 'because', 'ends at'],
          traps: [{ text: 'Sham Shui Po', reason: '起点与终点混淆陷阱！Yau Ma Tei Exit C 是起点（meeting point），Sham Shui Po 是终点（ends at）' }],
          phonetics: [
            { phrase: 'made Mong Kok too', type: '清浊过渡', note: 'congested 重音在第二音节 /kənˈdʒestɪd/，意为拥挤堵塞' }
          ],
          dictationKeys: ['congested', 'roadworks', 'archive'],
          answerAnchor: 'Q3'
        },
        {
          speakerId: 'student_hk',
          en: "Oh, and admission is free for secondary students holding a valid student ID, though you still need to reserve a QR ticket online by Wednesday noon.",
          zh: '对了，中学生凭有效学生证免费入场，但仍需在周三中午前于网上预约二维码门票。',
          chunks: ["Oh, and admission is free for secondary students", "holding a valid student ID,", "though you still need to reserve a QR ticket online", "by Wednesday noon."],
          signposts: ['Oh, and', 'though', 'by Wednesday noon'],
          traps: [{ text: 'free', reason: '条件限制陷阱！虽免门票，但 though 引出硬性要求：必须在周三中午前网约二维码' }],
          phonetics: [
            { phrase: 'valid student ID', type: '连读', note: 'student 尾音 /t/ 与 ID 连读，听感柔和' }
          ],
          dictationKeys: ['admission', 'valid', 'reserve', 'noon'],
          answerAnchor: 'Q4'
        }
      ],
      questions: [
        {
          id: 'q1',
          type: 'mcq',
          prompt: '1. According to Mandy, what was the PRIMARY turning point behind the decline of neon signs?',
          options: [
            'A. LED signs became far brighter and cheaper',
            'B. Stricter building safety regulations after 2010',
            'C. A shortage of electricity in old districts',
            'D. Declining tourist interest in Kowloon'
          ],
          answer: 'B',
          lineIdx: 1,
          trapNote: 'A 项是 Many listeners assume 引出的典型诱饵，真因在 yet the real turning point 之后。',
          explanation: 'Mandy 反驳了大众认为只因 LED 更亮的误解，指出主因是 2010 年后收紧的建筑安全条例。'
        },
        {
          id: 'q2',
          type: 'blank',
          prompt: '2. Workshop mentorship pairs retired masters with design __________ to preserve glass-bending skills.',
          answer: 'undergraduates',
          accept: ['undergraduates', 'undergraduate', 'students'],
          lineIdx: 3,
          trapNote: '注意复数 s！undergraduates 是 5 音节长词，注意拼写与复数尾音。',
          explanation: '原文："pairs retired masters with design undergraduates"。'
        },
        {
          id: 'q3',
          type: 'blank',
          prompt: '3. New Meeting Point for the Night Walk: __________ MTR Exit C',
          answer: 'Yau Ma Tei',
          accept: ['yau ma tei', 'yaumatei'],
          lineIdx: 5,
          trapNote: '避开旧起点 Mong Kok 和终点 Sham Shui Po，锁紧 meeting point。',
          explanation: '因弥敦道工程导致旺角拥挤，集合点改为油麻地（Yau Ma Tei）港铁站 C 出口。'
        },
        {
          id: 'q4',
          type: 'mcq',
          prompt: '4. What MUST secondary students do to join the tour for free?',
          options: [
            'A. Walk in directly with their school uniform',
            'B. Book an online QR ticket before Wednesday noon and show a student ID',
            'C. Submit a design sketch to the archive gallery',
            'D. Pay a refundable deposit on the spot'
          ],
          answer: 'B',
          lineIdx: 6,
          trapNote: '转折词 though 后的附加条件在 DSE 极其容易漏听！',
          explanation: '除了带有效学生证免费外，仍须在周三中午前于网上预约 QR ticket。'
        }
      ],
      vocab: [
        { word: 'congested', ipa: '/kənˈdʒestɪd/', pos: 'adj.', zh: '拥挤的；堵塞的', confuse: 'digested', collocation: 'heavily congested streets' },
        { word: 'craftsman', ipa: '/ˈkrɑːftsmən/', pos: 'n.', zh: '工匠；手艺人', confuse: 'draftsman', collocation: 'master craftsmen' },
        { word: 'archive', ipa: '/ˈɑːkaɪv/', pos: 'n.', zh: '档案馆；珍藏', confuse: 'achieve', collocation: 'archive gallery' },
        { word: 'admission', ipa: '/ədˈmɪʃn/', pos: 'n.', zh: '入场费；准入', confuse: 'emission', collocation: 'free admission' }
      ]
    },

    {
      id: 'pa_03_ai_classroom',
      part: 'Part A',
      taskLabel: 'Task 3 · 圆桌辩论与态度',
      yearTag: '2023 热点题材',
      category: '科技创新',
      level: 'Lv 5-5*',
      diffRank: 3,
      durationLabel: '03:20',
      accentTag: '英音 + 澳音 + 港音',
      titleZh: '生成式 AI 进入香港中学课堂圆桌辩论',
      titleEn: 'Generative AI in Hong Kong Secondary Classrooms',
      summary: '三位嘉宾（校长、澳籍教育科技学者与中六学生代表）三方交锋，深度考查多角色观点归属、让步反驳与隐含态度判断。',
      skillsFocus: ['三人观点配对', '态度倾向推证', '让步句解码'],
      speakers: [
        { id: 'host_uk', name: 'Principal Ho', role: '中学校长' },
        { id: 'guest_au', name: 'Dr. Hannah Brooks', role: '澳籍教育科技学者' },
        { id: 'student_hk', name: 'Chloe', role: '中六学生代表' }
      ],
      lines: [
        {
          speakerId: 'host_uk',
          en: "Thank you both for joining our panel. Since generative AI became widespread, some parents have urged us to ban it outright on campus, fearing students will stop thinking independently.",
          zh: '感谢二位参加圆桌论坛。自从生成式 AI 普及以来，一些家长催促我们在校园全面禁用，担心学生不再独立思考。',
          chunks: ["Thank you both for joining our panel.", "Since generative AI became widespread,", "some parents have urged us to ban it outright on campus,", "fearing students will stop thinking independently."],
          signposts: ['some parents have urged'],
          traps: [{ text: 'ban it outright', reason: '注意这是“部分家长”的观点，而非校长或学者的立场！' }],
          phonetics: [
            { phrase: 'ban it outright', type: '连读', note: 'ban + it + outright 连续辅元连读，outright 意为“彻底地/直接地”' }
          ],
          dictationKeys: ['widespread', 'outright', 'independently'],
          answerAnchor: ''
        },
        {
          speakerId: 'guest_au',
          en: "I sympathise with those parents, honestly, yet a blanket ban is completely unrealistic. Students already use AI on their phones after school; prohibiting it in class only widens the gap between responsible users and reckless copy-pasters.",
          zh: '老实说我理解家长们的担忧，但一刀切禁用完全不现实。学生放学后早就在手机上用了；课堂禁用只会拉大善用者与盲目复制粘贴者之间的差距。',
          chunks: ["I sympathise with those parents, honestly,", "yet a blanket ban is completely unrealistic.", "Students already use AI on their phones after school;", "prohibiting it in class only widens the gap", "between responsible users and reckless copy-pasters."],
          signposts: ['I sympathise with', 'yet', 'only widens'],
          traps: [{ text: 'I sympathise with those parents', reason: '澳音让步陷阱！先共情看似赞同，紧跟 yet 彻底反转反对“一刀切禁令 (blanket ban)”' }],
          phonetics: [
            { phrase: 'blanket ban', type: '爆破音', note: '澳音中 ban 的元音偏高窄，blanket ban 是 DSE 极高频短语“全面禁令”' }
          ],
          dictationKeys: ['sympathise', 'blanket', 'unrealistic', 'prohibiting'],
          answerAnchor: 'Q1'
        },
        {
          speakerId: 'student_hk',
          en: "From a Form Six perspective, I wouldn't say AI makes us lazy—at least not when teachers redesign assignments. When our English teacher asked us to critique an AI-written essay and spot its logical flaws, everyone was far more engaged than usual.",
          zh: '从中六学生角度看，我不会说 AI 让我们变懒——至少在老师重新设计作业时不会。当我们英文老师让我们挑一篇 AI 作文的逻辑漏洞时，大家比平时投入得多。',
          chunks: ["From a Form Six perspective,", "I wouldn't say AI makes us lazy—", "at least not when teachers redesign assignments.", "When our English teacher asked us to critique an AI-written essay", "and spot its logical flaws,", "everyone was far more engaged than usual."],
          signposts: ["I wouldn't say", 'at least not when', 'far more engaged'],
          traps: [],
          phonetics: [
            { phrase: 'spot its logical flaws', type: '连读', note: 'spot + its 连读，flaws 意为“缺陷/漏洞”' }
          ],
          dictationKeys: ['perspective', 'redesign', 'critique', 'flaws'],
          answerAnchor: 'Q2'
        },
        {
          speakerId: 'host_uk',
          en: "That's a fascinating classroom experiment, Chloe. Still, as a school administrator, my primary headache is academic integrity—how can teachers verify authorship without spending hours interrogating students?",
          zh: '这真是个很有意思的课堂实验，Chloe。不过作为学校管理者，我最头疼的还是学术诚信——老师怎么才能既核实原创性，又不花好几个小时盘问学生？',
          chunks: ["That's a fascinating classroom experiment, Chloe.", "Still, as a school administrator,", "my primary headache is academic integrity—", "how can teachers verify authorship", "without spending hours interrogating students?"],
          signposts: ['Still', 'my primary headache is'],
          traps: [{ text: 'fascinating classroom experiment', reason: '礼貌赞美后用 Still 转折，暴露校长内心真正的核心顾虑：学术诚信与核实成本' }],
          phonetics: [
            { phrase: 'verify authorship', type: '重音', note: 'authorship /ˈɔːθəʃɪp/ 意为“作者身份/原创归属”' }
          ],
          dictationKeys: ['administrator', 'integrity', 'verify', 'authorship'],
          answerAnchor: 'Q3'
        },
        {
          speakerId: 'guest_au',
          en: "Rather than relying on unreliable AI detectors—which often falsely accuse non-native English learners—schools should shift weight toward process logs, oral defences, and supervised in-class drafts.",
          zh: '与其依赖经常误判非母语英语学习者的不可靠 AI 检测器，学校不如把评分权重转向过程记录、口头答辩和课堂监考草稿。',
          chunks: ["Rather than relying on unreliable AI detectors—", "which often falsely accuse non-native English learners—", "schools should shift weight toward process logs,", "oral defences, and supervised in-class drafts."],
          signposts: ['Rather than', 'should shift weight toward'],
          traps: [{ text: 'AI detectors', reason: '被 Rather than 否定的方案！注意插入语指出 AI 检测器会误伤非母语学生' }],
          phonetics: [
            { phrase: 'falsely accuse', type: '语流连读', note: 'falsely 尾元音自然滑向 accuse /əˈkjuːz/' }
          ],
          dictationKeys: ['detectors', 'falsely', 'supervised', 'drafts'],
          answerAnchor: 'Q4'
        },
        {
          speakerId: 'student_hk',
          en: "Totally agree. Having a two-minute verbal check on our draft sounds fair, and it even doubles as Paper Four speaking practice!",
          zh: '完全赞同。就我们的草稿做一个两分钟口头核查听起来很公平，而且还能顺便当卷四口语练习呢！',
          chunks: ["Totally agree.", "Having a two-minute verbal check on our draft sounds fair,", "and it even doubles as Paper Four speaking practice!"],
          signposts: ['Totally agree', 'doubles as'],
          traps: [],
          phonetics: [
            { phrase: 'doubles as', type: '连读', note: 'doubles /z/ 与 as 连读，短语 double as 意为“兼具……的功能”' }
          ],
          dictationKeys: ['verbal', 'doubles'],
          answerAnchor: ''
        }
      ],
      questions: [
        {
          id: 'q1',
          type: 'mcq',
          prompt: "1. What is Dr. Hannah Brooks's attitude towards imposing a campus-wide AI ban?",
          options: [
            'A. Enthusiastically supportive for junior forms',
            'B. Skeptical and opposed, viewing it as impractical',
            'C. Indifferent since schools cannot afford AI software',
            'D. Willing to accept it if parents sign a petition'
          ],
          answer: 'B',
          lineIdx: 1,
          trapNote: '不要被开头的 I sympathise with those parents 迷惑，yet 后才是核心态度：completely unrealistic。',
          explanation: 'Dr. Brooks 认为全面禁令不切实际（unrealistic），反而会扩大负责任使用与乱抄者的差距。'
        },
        {
          id: 'q2',
          type: 'blank',
          prompt: "2. In Chloe's class, students were asked to __________ an AI-written essay and locate its logical flaws.",
          answer: 'critique',
          accept: ['critique', 'criticise', 'criticize', 'evaluate'],
          lineIdx: 2,
          trapNote: '高阶词汇听写：critique (v. 评析/批判审阅)，注意区别于名词 critic。',
          explanation: 'Chloe 提到老师要求他们 "critique an AI-written essay and spot its logical flaws"。'
        },
        {
          id: 'q3',
          type: 'mcq',
          prompt: '3. Why does Dr. Brooks advise AGAINST relying heavily on AI detection tools?',
          options: [
            'A. They take too long to load on school Wi-Fi',
            'B. They frequently misidentify work by non-native English learners',
            'C. Students can easily uninstall them from laptops',
            'D. They only detect essays written in Chinese'
          ],
          answer: 'B',
          lineIdx: 4,
          trapNote: '插入语破折号信息在 Task 3/4 常出细节选择题！',
          explanation: '破折号中点明 AI 检测器经常错误指控非英语母语学生（falsely accuse non-native English learners）。'
        },
        {
          id: 'q4',
          type: 'blank',
          prompt: "4. Principal Ho's main concern as an administrator is maintaining academic __________.",
          answer: 'integrity',
          accept: ['integrity'],
          lineIdx: 3,
          trapNote: 'DSE 高频学术搭配：academic integrity（学术诚信）。',
          explanation: '校长说 "my primary headache is academic integrity"。'
        }
      ],
      vocab: [
        { word: 'blanket ban', ipa: '/ˈblæŋkɪt bæn/', pos: 'n. phr.', zh: '全面禁令；一刀切禁用', confuse: 'bracket', collocation: 'impose a blanket ban' },
        { word: 'critique', ipa: '/krɪˈtiːk/', pos: 'v./n.', zh: '评析；批判性评论', confuse: 'critic', collocation: 'critique an essay' },
        { word: 'integrity', ipa: '/ɪnˈteɡrəti/', pos: 'n.', zh: '诚信；正直', confuse: 'integration', collocation: 'academic integrity' },
        { word: 'interrogate', ipa: '/ɪnˈterəɡeɪt/', pos: 'v.', zh: '盘问；审讯', confuse: 'integrate', collocation: 'interrogate students' }
      ]
    },

    {
      id: 'pa_04_vertical_greening',
      part: 'Part A',
      taskLabel: 'Task 4 · 专题播客与速记',
      yearTag: '冲星 5** 精选',
      category: '环保文化',
      level: 'Lv 5*-5**',
      diffRank: 4,
      durationLabel: '03:40',
      accentTag: '英音 + 美音',
      titleZh: '香港高密度城市微气候与垂直绿化',
      titleEn: 'Vertical Greening & Urban Microclimate in Dense Cities',
      summary: '高语速建筑环保播客，密集涵盖热岛效应数据、成本对比、维护隐患与政策建议，专攻 Task 4 信息压缩与长难句听解。',
      skillsFocus: ['数据因果链', '高阶同义改写', '高速信息压缩'],
      speakers: [
        { id: 'host_uk_f', name: 'Claire', role: '科学播客主持' },
        { id: 'expert_us', name: 'Prof. Marcus Reid', role: '城市微气候专家' }
      ],
      lines: [
        {
          speakerId: 'host_uk_f',
          en: "In a hyper-dense metropolis like Hong Kong, ground-level parks are a luxury. Could living walls—facades blanketed in vegetation—genuinely cool our concrete canyons?",
          zh: '在香港这样的超高密度大都市，地面公园实属奢侈品。绿植幕墙——覆盖植物的建筑立面——真的能给我们的水泥峡谷降温吗？',
          chunks: ["In a hyper-dense metropolis like Hong Kong,", "ground-level parks are a luxury.", "Could living walls—facades blanketed in vegetation—", "genuinely cool our concrete canyons?"],
          signposts: ['Could'],
          traps: [],
          phonetics: [
            { phrase: 'facades blanketed in', type: '词汇重音', note: 'facade /fəˈsɑːd/ 建筑正面立面，源自法语，极易听成陌生词' }
          ],
          dictationKeys: ['metropolis', 'facades', 'vegetation'],
          answerAnchor: ''
        },
        {
          speakerId: 'expert_us',
          en: "They can, provided architects pick native drought-tolerant species. Field sensors in Wan Chai recorded facade surface temperatures dropping by up to twelve degrees Celsius, though ambient street air only fell by roughly one point five degrees.",
          zh: '可以，前提是建筑师选用耐旱的本土植物。湾仔的实地传感器测得建筑立面表面温度最高下降了 12 摄氏度，不过街道环境气温只下降了约 1.5 度。',
          chunks: ["They can, provided architects pick native drought-tolerant species.", "Field sensors in Wan Chai recorded facade surface temperatures", "dropping by up to twelve degrees Celsius,", "though ambient street air only fell by roughly one point five degrees."],
          signposts: ['provided', 'up to', 'though'],
          traps: [{ text: 'twelve degrees Celsius', reason: '数据偷换概念陷阱！12°C 是墙体表面降温，而街道环境气温（ambient street air）只降了 1.5°C！' }],
          phonetics: [
            { phrase: 'drought-tolerant', type: '复合词', note: 'drought /draʊt/ 干旱，切勿听混成 draft /drɑːft/' }
          ],
          dictationKeys: ['drought-tolerant', 'sensors', 'ambient'],
          answerAnchor: 'Q1'
        },
        {
          speakerId: 'host_uk_f',
          en: "That distinction matters a lot. Still, critics complain that vertical gardens are mere 'greenwashing'—expensive ornaments that wither after the first typhoon.",
          zh: '这个区分非常重要。不过批评者抱怨垂直花园只是“漂绿”噱头——一场台风过后就枯萎的昂贵摆设。',
          chunks: ["That distinction matters a lot.", "Still, critics complain that vertical gardens are mere 'greenwashing'—", "expensive ornaments that wither after the first typhoon."],
          signposts: ['Still, critics complain'],
          traps: [],
          phonetics: [
            { phrase: 'greenwashing', type: '合成词', note: 'DSE 环保议题 5** 核心词：表面环保实则作秀' }
          ],
          dictationKeys: ['distinction', 'greenwashing', 'ornaments', 'wither'],
          answerAnchor: 'Q2'
        },
        {
          speakerId: 'expert_us',
          en: "Fair criticism. Poorly irrigated hydroponic panels consume huge amounts of potable water and fail quickly. The smarter alternative is modular soil boxes watered by harvested rainwater and greywater from air-conditioning condensation.",
          zh: '批评得很中肯。灌溉设计糟糕的水培板消耗大量饮用水而且很快枯死。更聪明的替代方案是模块化土壤箱，用收集的雨水和空调冷凝灰水灌溉。',
          chunks: ["Fair criticism.", "Poorly irrigated hydroponic panels consume huge amounts of potable water", "and fail quickly.", "The smarter alternative is modular soil boxes", "watered by harvested rainwater and greywater from air-conditioning condensation."],
          signposts: ['Fair criticism', 'The smarter alternative is'],
          traps: [{ text: 'potable water', reason: '优劣方案对比！hydroponic panels 浪费饮用水（缺点），modular soil boxes 用雨水与空调冷凝水（推荐方案）' }],
          phonetics: [
            { phrase: 'harvested rainwater', type: '连读', note: 'condensation /ˌkɒndenˈseɪʃn/ 冷凝水，注意词干 condense' }
          ],
          dictationKeys: ['irrigated', 'potable', 'modular', 'condensation'],
          answerAnchor: 'Q3'
        },
        {
          speakerId: 'expert_us',
          en: "Long term, rather than paying subsidies only at installation, the government should tie incentives to three-year survival audits so developers actually maintain what they plant.",
          zh: '长远来看，政府与其只在安装时发补贴，不如把激励措施与三年存活率审核挂钩，这样发展商才会真正维护种下的植物。',
          chunks: ["Long term, rather than paying subsidies only at installation,", "the government should tie incentives to three-year survival audits", "so developers actually maintain what they plant."],
          signposts: ['Long term', 'rather than', 'should tie'],
          traps: [{ text: 'only at installation', reason: '政策建议对比！反对一次性安装补贴，主张绑定“三年存活率审核 (three-year survival audits)”' }],
          phonetics: [
            { phrase: 'tie incentives to', type: '连读', note: 'survival audits 尾音与元音连读，audits 意为“审计/核查”' }
          ],
          dictationKeys: ['subsidies', 'incentives', 'survival', 'audits'],
          answerAnchor: 'Q4'
        }
      ],
      questions: [
        {
          id: 'q1',
          type: 'blank',
          prompt: '1. In the Wan Chai study, ambient street air temperature dropped by roughly __________ °C.',
          answer: '1.5',
          accept: ['1.5', 'one point five'],
          lineIdx: 1,
          trapNote: '切忌错填 12！12°C 是墙面表面温度，题干问的是 ambient street air（街道环境空气）。',
          explanation: 'Prof. Reid 对比指出表面降 12°C，但街道环境气温仅降 roughly 1.5 degrees。'
        },
        {
          id: 'q2',
          type: 'mcq',
          prompt: "2. What does the term 'greenwashing' imply in the critics' argument?",
          options: [
            'A. Washing exterior glass facades with eco-friendly soap',
            'B. Installing costly plants mainly for image without lasting environmental value',
            'C. Painting concrete walls green instead of planting shrubs',
            'D. Exporting local plants overseas during typhoon season'
          ],
          answer: 'B',
          lineIdx: 2,
          trapNote: '考查上下文释义推理：破折号后解释为 "expensive ornaments that wither after the first typhoon"。',
          explanation: '批评者认为设计不良的绿墙只是昂贵摆设、台风后即枯萎，缺乏持久生态效益。'
        },
        {
          id: 'q3',
          type: 'blank',
          prompt: '3. Sustainable modular soil boxes are irrigated using harvested rainwater and air-conditioning __________.',
          answer: 'condensation',
          accept: ['condensation', 'greywater'],
          lineIdx: 3,
          trapNote: '避开缺点项 potable water，锁定 smarter alternative 中的水源词 condensation。',
          explanation: '专家推荐收集雨水和空调冷凝灰水（greywater from air-conditioning condensation）。'
        },
        {
          id: 'q4',
          type: 'mcq',
          prompt: '4. What policy reform does Prof. Reid recommend to ensure long-term plant maintenance?',
          options: [
            'A. Increase one-off installation subsidies by 50%',
            'B. Fine residents who do not water balcony plants',
            'C. Link financial incentives to three-year plant survival audits',
            'D. Ban hydroponic walls across all public housing estates'
          ],
          answer: 'C',
          lineIdx: 4,
          trapNote: '抓紧 rather than ... should tie ... 结构！',
          explanation: '专家建议把补贴激励与三年存活审核（three-year survival audits）挂钩。'
        }
      ],
      vocab: [
        { word: 'facade', ipa: '/fəˈsɑːd/', pos: 'n.', zh: '建筑正面；表象', confuse: 'arcade', collocation: 'building facade' },
        { word: 'ambient', ipa: '/ˈæmbiənt/', pos: 'adj.', zh: '周围环境的', confuse: 'ambitious', collocation: 'ambient air temperature' },
        { word: 'greenwashing', ipa: '/ˈɡriːnwɒʃɪŋ/', pos: 'n.', zh: '漂绿；假环保宣传', confuse: 'brainwashing', collocation: 'accused of greenwashing' },
        { word: 'subsidy', ipa: '/ˈsʌbsədi/', pos: 'n.', zh: '政府补贴', confuse: 'subsidiary', collocation: 'tie subsidies to audits' }
      ]
    },

    {
      id: 'pa_05_smart_airport',
      part: 'Part A',
      taskLabel: 'Task 2 · 流程与对比',
      yearTag: '2013 升级重构',
      category: '香港社会',
      level: 'Lv 4',
      diffRank: 2,
      durationLabel: '02:50',
      accentTag: '澳音 + 港音',
      titleZh: '香港国际机场智慧通关与候机体验',
      titleEn: 'Smart Airport Flight Token & Terminal Upgrades',
      summary: '机场营运经理向澳籍旅游博主介绍人脸识别登机流程、行李托运时限与无障碍设施升级，专练步骤填空与细节辨析。',
      skillsFocus: ['流程步骤捕捉', '时间截点辨析', '设施对比'],
      speakers: [
        { id: 'guest_au', name: 'Tessa', role: '澳籍旅游博主' },
        { id: 'student_hk_m', name: 'Raymond', role: '机场服务经理' }
      ],
      lines: [
        {
          speakerId: 'guest_au',
          en: "Raymond, I noticed I barely had to pull out my boarding pass at Hong Kong International Airport today. How does this biometric system actually work?",
          zh: 'Raymond，我发现今天在香港国际机场几乎都不用掏登机牌。这套生物识别系统到底是怎么运作的？',
          chunks: ["Raymond, I noticed I barely had to pull out my boarding pass", "at Hong Kong International Airport today.", "How does this biometric system actually work?"],
          signposts: ['How does'],
          traps: [],
          phonetics: [
            { phrase: 'pull out my', type: '连读', note: 'pull + out 连读，out 尾音 /t/ 失爆' }
          ],
          dictationKeys: ['barely', 'boarding', 'biometric'],
          answerAnchor: ''
        },
        {
          speakerId: 'student_hk_m',
          en: "Once you scan your e-passport at the smart check-in kiosk, your facial profile is encrypted and linked to your flight record. You can clear bag drop, security, and boarding gates hands-free.",
          zh: '你在智能值机亭扫描电子护照后，面部特征会加密并与航班记录绑定。你可以全程免手持通过行李托运、安检和登机口。',
          chunks: ["Once you scan your e-passport at the smart check-in kiosk,", "your facial profile is encrypted and linked to your flight record.", "You can clear bag drop, security, and boarding gates hands-free."],
          signposts: ['Once you'],
          traps: [],
          phonetics: [
            { phrase: 'linked to your', type: '叠合音', note: 'linked /t/ 与 to /t/ 合并，to 弱读成 /tə/' }
          ],
          dictationKeys: ['kiosk', 'encrypted', 'hands-free'],
          answerAnchor: 'Q1'
        },
        {
          speakerId: 'guest_au',
          en: "What about privacy? Does the airport store travellers' facial scans for future trips?",
          zh: '那隐私怎么保障呢？机场会把旅客的人脸扫描存下来供以后出行用吗？',
          chunks: ["What about privacy?", "Does the airport store travellers' facial scans for future trips?"],
          signposts: ['What about'],
          traps: [{ text: 'future trips', reason: '诱饵提问，紧盯下一句精确删除时间' }],
          phonetics: [
            { phrase: 'What about', type: '闪音连读', note: '澳音/美音中 what + about 连读成 /wɒdəbaʊt/' }
          ],
          dictationKeys: ['privacy', 'travellers'],
          answerAnchor: ''
        },
        {
          speakerId: 'student_hk_m',
          en: "Definitely not. All biometric templates are automatically purged within twenty-four hours—sorry, actually within twelve hours—after your flight departs.",
          zh: '绝对不会。所有生物识别模板都会在航班起飞后 24 小时内——抱歉，其实是 12 小时内——自动清除。',
          chunks: ["Definitely not.", "All biometric templates are automatically purged within twenty-four hours—", "sorry, actually within twelve hours—", "after your flight departs."],
          signposts: ['Definitely not', 'sorry, actually'],
          traps: [{ text: 'twenty-four hours', reason: '经典即席口误修正！sorry, actually 把 24 小时改口为 12 小时' }],
          phonetics: [
            { phrase: 'automatically purged', type: '核心动词', note: 'purge /pɜːdʒ/ 彻底清除，同义替换 deleted/erased' }
          ],
          dictationKeys: ['templates', 'purged', 'twelve'],
          answerAnchor: 'Q2'
        },
        {
          speakerId: 'student_hk_m',
          en: "We also added a skybridge linking Terminal One to the Satellite Concourse, cutting the transfer time from a fifteen-minute shuttle ride down to a five-minute walk with panoramic runway views.",
          zh: '我们还建了一座连接一号客运大楼与卫星客运廊的天际走廊，把原本 15 分钟的接驳车程缩短到 5 分钟步行，还能全景俯瞰跑道。',
          chunks: ["We also added a skybridge linking Terminal One to the Satellite Concourse,", "cutting the transfer time from a fifteen-minute shuttle ride", "down to a five-minute walk", "with panoramic runway views."],
          signposts: ['We also added', 'from ... down to'],
          traps: [{ text: 'fifteen-minute shuttle ride', reason: '新旧时间对比陷阱！15 分钟是旧接驳车耗时，5 分钟才是新天际走廊步行耗时' }],
          phonetics: [
            { phrase: 'panoramic runway', type: '重音', note: 'panoramic /ˌpænəˈræmɪk/ 全景的，重音在第三个音节' }
          ],
          dictationKeys: ['skybridge', 'shuttle', 'panoramic'],
          answerAnchor: 'Q3'
        }
      ],
      questions: [
        {
          id: 'q1',
          type: 'blank',
          prompt: '1. Step 1: Scan e-passport at the smart check-in __________ to encrypt facial profile.',
          answer: 'kiosk',
          accept: ['kiosk', 'kiosks'],
          lineIdx: 1,
          trapNote: '机场/商场高频场景词 kiosk（自助服务亭），拼写容易漏写 o 或 k。',
          explanation: '原文："scan your e-passport at the smart check-in kiosk"。'
        },
        {
          id: 'q2',
          type: 'blank',
          prompt: '2. Biometric data is automatically deleted within __________ hours after departure.',
          answer: '12',
          accept: ['12', 'twelve'],
          lineIdx: 3,
          trapNote: '警惕 sorry, actually 反转！24 小时已被即时更正为 12 小时。',
          explanation: 'Raymond 更正道 "sorry, actually within twelve hours after your flight departs"。'
        },
        {
          id: 'q3',
          type: 'mcq',
          prompt: '3. How has the new skybridge improved transfers to the Satellite Concourse?',
          options: [
            'A. It offers a free high-speed train every 15 minutes',
            'B. It replaces a 15-minute shuttle ride with a 5-minute walk',
            'C. It eliminates the need for security screening',
            'D. It doubles luggage allowance for transit passengers'
          ],
          answer: 'B',
          lineIdx: 4,
          trapNote: '辨清 from ... down to 的前后变化关系。',
          explanation: '天际走廊将原本 15 分钟接驳巴缩短为 5 分钟景观步行。'
        }
      ],
      vocab: [
        { word: 'kiosk', ipa: '/ˈkiːɒsk/', pos: 'n.', zh: '自助服务亭；信息亭', confuse: 'chaos', collocation: 'self-check-in kiosk' },
        { word: 'purge', ipa: '/pɜːdʒ/', pos: 'v.', zh: '清除；净化', confuse: 'merge', collocation: 'automatically purged' },
        { word: 'panoramic', ipa: '/ˌpænəˈræmɪk/', pos: 'adj.', zh: '全景的', confuse: 'pandemic', collocation: 'panoramic views' },
        { word: 'encrypt', ipa: '/ɪnˈkrɪpt/', pos: 'v.', zh: '加密', confuse: 'script', collocation: 'encrypted profile' }
      ]
    },

    {
      id: 'pa_06_esports_youth',
      part: 'Part A',
      taskLabel: 'Task 3 · 电台 Call-in 与反讽',
      yearTag: '2018 经典题材',
      category: '校园生活',
      level: 'Lv 5',
      diffRank: 3,
      durationLabel: '03:10',
      accentTag: '美音 + 港音',
      titleZh: '电竞职业化与青少年时间管理电台热线',
      titleEn: 'E-Sports Careers & Youth Time Management Radio Call-In',
      summary: '晚间电台热线探讨电竞纳入亚运后香港青少年的职业梦想与学业平衡，重点训练语气反讽、职业数据与听众观点辨析。',
      skillsFocus: ['反讽语气听辨', '数据现实反差', '听众态度区分'],
      speakers: [
        { id: 'expert_us_f', name: 'DJ Rachel', role: '电台主持' },
        { id: 'student_hk_m', name: 'Marco', role: '退役电竞教练' }
      ],
      lines: [
        {
          speakerId: 'expert_us_f',
          en: "Welcome to Youth Talk. Ever since e-sports became a medal event at the Asian Games, more Hong Kong teenagers have told their parents they want to turn pro instead of going to university.",
          zh: '欢迎收听《青年说》。自从电竞成为亚运会正式奖牌项目后，越来越多香港青少年告诉父母想直接打职业而不读大学。',
          chunks: ["Welcome to Youth Talk.", "Ever since e-sports became a medal event at the Asian Games,", "more Hong Kong teenagers have told their parents", "they want to turn pro instead of going to university."],
          signposts: ['Ever since'],
          traps: [],
          phonetics: [
            { phrase: 'turn pro instead of', type: '弱读连读', note: 'instead of 连读弱化为 /ɪnˈstedəv/' }
          ],
          dictationKeys: ['medal', 'teenagers'],
          answerAnchor: ''
        },
        {
          speakerId: 'student_hk_m',
          en: "Oh yeah, because sitting in front of a monitor for twelve hours a day doing repetitive reaction drills is 'pure glamour', right? People only see the stadium fireworks, never the wrist injuries and burnout.",
          zh: '哦对呀，每天坐在屏幕前十二小时做重复反应训练可真是“光鲜亮丽”呢，对吧？大家只看到场馆里的烟火，从没见过手腕劳损和职业倦怠。',
          chunks: ["Oh yeah, because sitting in front of a monitor for twelve hours a day", "doing repetitive reaction drills is 'pure glamour', right?", "People only see the stadium fireworks,", "never the wrist injuries and burnout."],
          signposts: ['Oh yeah, because ... right?'],
          traps: [{ text: 'pure glamour', reason: '典型反讽语气陷阱（Sarcasm）！Marco 并非认为电竞光鲜，而是用反问讽刺大众对高强度枯燥训练的幻想' }],
          phonetics: [
            { phrase: 'wrist injuries', type: '不发音字母', note: 'wrist /rɪst/ 首字母 w 不发音，burnout 指精力耗竭/倦怠' }
          ],
          dictationKeys: ['repetitive', 'glamour', 'injuries', 'burnout'],
          answerAnchor: 'Q1'
        },
        {
          speakerId: 'expert_us_f',
          en: "That's a sobering reality check. Statistically, how tough is it to break into a salaried tier-one roster?",
          zh: '这真是令人清醒的现实提醒。从数据看，打进拿固定薪水的一线战队有多难？',
          chunks: ["That's a sobering reality check.", "Statistically, how tough is it", "to break into a salaried tier-one roster?"],
          signposts: ['Statistically'],
          traps: [],
          phonetics: [
            { phrase: 'break into a', type: '连读', note: 'break + into + a 连贯快读' }
          ],
          dictationKeys: ['sobering', 'salaried', 'roster'],
          answerAnchor: ''
        },
        {
          speakerId: 'student_hk_m',
          en: "Fewer than zero point one percent of ranked players earn a living solely from competing. Even top pros usually retire by age twenty-four, which is why our academy requires trainees to keep up their DSE studies or learn behind-the-scenes roles like broadcasting and event logistics.",
          zh: '排位玩家中只有不到 0.1% 能单靠打比赛谋生。即便顶尖选手通常也在 24 岁前退役，所以我们青训营要求学员兼顾 DSE 学业，或学习赛事转播与活动统筹等幕后岗位。',
          chunks: ["Fewer than zero point one percent of ranked players", "earn a living solely from competing.", "Even top pros usually retire by age twenty-four,", "which is why our academy requires trainees to keep up their DSE studies", "or learn behind-the-scenes roles like broadcasting and event logistics."],
          signposts: ['Fewer than', 'which is why'],
          traps: [{ text: 'twenty-four', reason: '注意数字含义：24 是退役年龄（retire by age 24），不是入行年龄！' }],
          phonetics: [
            { phrase: 'earn a living solely', type: '连读', note: 'solely /ˈsəʊlli/ 仅仅/单独地，同义替换 only' }
          ],
          dictationKeys: ['solely', 'trainees', 'broadcasting', 'logistics'],
          answerAnchor: 'Q2'
        }
      ],
      questions: [
        {
          id: 'q1',
          type: 'mcq',
          prompt: "1. What tone does Marco use when calling pro gaming 'pure glamour'?",
          options: [
            'A. Proud and boastful',
            'B. Sarcastic and critical of unrealistic illusions',
            'C. Optimistic about teenage earnings',
            'D. Confused about training schedules'
          ],
          answer: 'B',
          lineIdx: 1,
          trapNote: 'DSE Paper 3 高阶态度题！切忌按字面意思选“光鲜”，必须听出 "Oh yeah ... right?" 的反讽腔调。',
          explanation: 'Marco 借反讽点出大众只见舞台烟火、无视每日 12 小时机械训练及手腕劳损和倦怠。'
        },
        {
          id: 'q2',
          type: 'blank',
          prompt: '2. Apart from competing, trainees are encouraged to study DSE or train in __________ and event logistics.',
          answer: 'broadcasting',
          accept: ['broadcasting'],
          lineIdx: 3,
          trapNote: '并列结构 A and B：已给出 event logistics，需准确拼写 broadcasting。',
          explanation: '原文："behind-the-scenes roles like broadcasting and event logistics"。'
        }
      ],
      vocab: [
        { word: 'sobering', ipa: '/ˈsəʊbərɪŋ/', pos: 'adj.', zh: '令人清醒/深思的', confuse: 'sobbing', collocation: 'a sobering reality check' },
        { word: 'burnout', ipa: '/ˈbɜːnaʊt/', pos: 'n.', zh: '职业倦怠；精疲力竭', confuse: 'breakout', collocation: 'suffer from burnout' },
        { word: 'logistics', ipa: '/ləˈdʒɪstɪks/', pos: 'n.', zh: '后勤统筹；物流', confuse: 'logic', collocation: 'event logistics' },
        { word: 'glamour', ipa: '/ˈɡlæmə(r)/', pos: 'n.', zh: '魅力；光鲜外表', confuse: 'grammar', collocation: 'pure glamour' }
      ]
    },

    {
      id: 'pa_07_wetland_volunteer',
      part: 'Part A',
      taskLabel: 'Task 1 · 装备与编号速记',
      yearTag: '基础夯实',
      category: '环保文化',
      level: 'Lv 3',
      diffRank: 1,
      durationLabel: '02:20',
      accentTag: '港音 + 英音',
      titleZh: '米埔自然保护区生态义工行前简报',
      titleEn: 'Mai Po Nature Reserve Eco-Volunteer Briefing',
      summary: '义工领队向中学生交代集合班次、通行证代码、防蚊与观鸟装备清单，专练 Task 1 字母数字混合编码与清点勾选。',
      skillsFocus: ['字母数字编号', '时间微调', '物品勾选'],
      speakers: [
        { id: 'student_hk', name: 'Winnie', role: '湿地保护干事' },
        { id: 'host_uk', name: 'Tom', role: '带队老师' }
      ],
      lines: [
        {
          speakerId: 'student_hk',
          en: "Thanks for signing up for Sunday's Mai Po wetland clean-up, everyone. Please note our coach leaves Kowloon Tong Station Exit D at seven forty-five sharp—not eight o'clock as printed on last month's poster.",
          zh: '感谢大家报名周日的米埔湿地清理义工活动。请注意旅游巴会在 7 点 45 分准时从九龙塘站 D 出口出发——不是上月海报印的 8 点整。',
          chunks: ["Thanks for signing up for Sunday's Mai Po wetland clean-up, everyone.", "Please note our coach leaves Kowloon Tong Station Exit D", "at seven forty-five sharp—", "not eight o'clock as printed on last month's poster."],
          signposts: ['Please note', 'sharp', 'not'],
          traps: [{ text: "eight o'clock", reason: '海报旧信息干扰！正确发车时间是 7:45 a.m. sharp' }],
          phonetics: [
            { phrase: 'seven forty-five sharp', type: '时间重读', note: 'sharp 意为“准时/整点”，forty 注意区别于 fourteen' }
          ],
          dictationKeys: ['coach', 'forty-five', 'sharp'],
          answerAnchor: 'Q1'
        },
        {
          speakerId: 'host_uk',
          en: "And since Mai Po sits inside a restricted frontier area, each student must type the permit reference code M-P-7-0-4-K on the registration portal by tonight.",
          zh: '而且由于米埔位于边境禁区内，每位同学今晚前都必须在登记网站输入许可证编号 M-P-7-0-4-K。',
          chunks: ["And since Mai Po sits inside a restricted frontier area,", "each student must type the permit reference code", "M-P-7-0-4-K", "on the registration portal by tonight."],
          signposts: ['reference code'],
          traps: [{ text: 'M-P-7-0-4-K', reason: '字母数字混合码！英音中 0 常读作 oh 或 zero，注意区分 M/N 与 K/A' }],
          phonetics: [
            { phrase: 'restricted frontier', type: '词组', note: 'frontier /ˈfrʌntɪə(r)/ 边境地带' }
          ],
          dictationKeys: ['restricted', 'frontier', 'permit'],
          answerAnchor: 'Q2'
        },
        {
          speakerId: 'student_hk',
          en: "For gear, please wear muted colours like olive or brown so we don't startle migratory birds—avoid bright neon jackets. We'll provide binoculars and cotton gloves, so just bring a refillable water bottle and mosquito repellent.",
          zh: '装备方面，请穿橄榄绿或棕色等素色衣物以免惊扰候鸟——避免穿亮荧光外套。我们会提供望远镜和棉质手套，所以大家只需带可重复灌装水壶和驱蚊液。',
          chunks: ["For gear, please wear muted colours like olive or brown", "so we don't startle migratory birds—avoid bright neon jackets.", "We'll provide binoculars and cotton gloves,", "so just bring a refillable water bottle and mosquito repellent."],
          signposts: ['For gear', 'avoid', "We'll provide", 'just bring'],
          traps: [{ text: 'binoculars and cotton gloves', reason: '“主办方提供 vs 自己携带”经典二分陷阱！望远镜和手套由主办方发，学生自备的是水壶与驱蚊液' }],
          phonetics: [
            { phrase: 'mosquito repellent', type: '高频词', note: 'repellent /rɪˈpelənt/ 驱虫剂；binoculars 复数望远镜' }
          ],
          dictationKeys: ['migratory', 'binoculars', 'refillable', 'repellent'],
          answerAnchor: 'Q3'
        }
      ],
      questions: [
        {
          id: 'q1',
          type: 'blank',
          prompt: '1. Confirmed Coach Departure Time: __________ a.m.',
          answer: '7:45',
          accept: ['7:45', '07:45', 'seven forty-five'],
          lineIdx: 0,
          trapNote: '排除旧海报上的 8:00，锁定 seven forty-five sharp。',
          explanation: 'Winnie 强调旅游巴在 7:45 准时发车。'
        },
        {
          id: 'q2',
          type: 'blank',
          prompt: '2. Frontier Permit Reference Code: __________',
          answer: 'MP704K',
          accept: ['mp704k', 'mp-704-k', 'm-p-7-0-4-k'],
          lineIdx: 1,
          trapNote: '字母数字代码无空格连写最稳妥：MP704K。',
          explanation: 'Tom 逐字读出编号 M-P-7-0-4-K。'
        },
        {
          id: 'q3',
          type: 'mcq',
          prompt: '3. Which item do students need to bring THEMSELVES?',
          options: [
            'A. Binoculars',
            'B. Cotton gloves',
            'C. Bright neon jackets',
            'D. Mosquito repellent'
          ],
          answer: 'D',
          lineIdx: 2,
          trapNote: '区分 "We\'ll provide"（主办提供）与 "just bring"（自备）及 "avoid"（禁止）。',
          explanation: '望远镜与手套由机构提供，亮色外套应避免，驱蚊液和水壶需自备。'
        }
      ],
      vocab: [
        { word: 'migratory', ipa: '/ˈmaɪɡrətri/', pos: 'adj.', zh: '迁徙的', confuse: 'migrate', collocation: 'migratory birds' },
        { word: 'binoculars', ipa: '/bɪˈnɒkjələz/', pos: 'n.(pl.)', zh: '双筒望远镜', confuse: 'circular', collocation: 'a pair of binoculars' },
        { word: 'repellent', ipa: '/rɪˈpelənt/', pos: 'n.', zh: '驱蚊剂；防虫液', confuse: 'rebellious', collocation: 'mosquito repellent' }
      ]
    },

    {
      id: 'pa_08_migration_tech',
      part: 'Part A',
      taskLabel: 'Task 4 · 交通科技高阶播客',
      yearTag: '2024 热点延伸',
      category: '科技创新',
      level: 'Lv 5**',
      diffRank: 4,
      durationLabel: '03:25',
      accentTag: '英音 + 澳音',
      titleZh: '全球高峰迁徙潮与跨境智慧交通调度',
      titleEn: 'Peak Seasonal Migration & Cross-Border Smart Transit',
      summary: '致敬 2024 HKDSE Part A 人类年度迁徙主题，剖析春运与节假日跨境客流预测算法、动态定价争议与枢纽分流，冲刺 5** 听力极限。',
      skillsFocus: ['高密度科技术语', '正反论证提炼', '隐含观点推理'],
      speakers: [
        { id: 'host_uk', name: 'Julian', role: 'BBC 风格主持' },
        { id: 'guest_au_m', name: 'Dr. Liam Vance', role: '交通系统工程教授' }
      ],
      lines: [
        {
          speakerId: 'host_uk',
          en: "Every Lunar New Year, billions of passenger trips turn Asia's rail and border checkpoints into the world's largest recurring human migration. How do transport planners stop the network from grinding to a halt?",
          zh: '每年农历新年，数以十亿计的旅客出行让亚洲铁路和边境口岸变成全球规模最大的周期性人类迁徙。交通规划师如何避免路网陷入瘫痪？',
          chunks: ["Every Lunar New Year, billions of passenger trips", "turn Asia's rail and border checkpoints", "into the world's largest recurring human migration.", "How do transport planners stop the network from grinding to a halt?"],
          signposts: ['How do'],
          traps: [],
          phonetics: [
            { phrase: 'grinding to a halt', type: '习语连读', note: 'to a 极度弱读为 /tʊwə/，意为“彻底停摆/陷入瘫痪”' }
          ],
          dictationKeys: ['checkpoints', 'recurring', 'migration'],
          answerAnchor: ''
        },
        {
          speakerId: 'guest_au_m',
          en: "Decades ago, operators relied purely on historical ticket averages, which collapsed whenever sudden blizzards hit. Nowadays, predictive AI fuses real-time weather radar, anonymised mobile signals, and hotel bookings to reroute spare carriages up to six hours before bottlenecks form.",
          zh: '几十年前运营方纯靠历史售票均值，一遇暴风雪就崩溃。如今预测型 AI 融合实时气象雷达、匿名手机信令和酒店预订数据，能在瓶颈形成前最多六小时调配富余车厢。',
          chunks: ["Decades ago, operators relied purely on historical ticket averages,", "which collapsed whenever sudden blizzards hit.", "Nowadays, predictive AI fuses real-time weather radar,", "anonymised mobile signals, and hotel bookings", "to reroute spare carriages up to six hours before bottlenecks form."],
          signposts: ['Decades ago', 'Nowadays'],
          traps: [{ text: 'historical ticket averages', reason: '过去 vs 现代对比！旧方法遇到暴雪失效，现代依靠三源融合预测（气象+信令+酒店）提前 6 小时调度' }],
          phonetics: [
            { phrase: 'anonymised mobile signals', type: '澳音重音', note: 'anonymised /əˈnɒnɪmaɪzd/ 匿名化处理的' }
          ],
          dictationKeys: ['blizzards', 'predictive', 'anonymised', 'bottlenecks'],
          answerAnchor: 'Q1'
        },
        {
          speakerId: 'host_uk',
          en: "Yet dynamic surge pricing—raising fares during peak hours to spread demand—often sparks public outrage. Do commuters feel penalised simply for visiting family on fixed holidays?",
          zh: '但动态高峰加价——在高峰时段提价以分散需求——经常引发公众不满。通勤者是不是觉得自己只是在法定假期探亲却遭到惩罚？',
          chunks: ["Yet dynamic surge pricing—raising fares during peak hours to spread demand—", "often sparks public outrage.", "Do commuters feel penalised simply for visiting family on fixed holidays?"],
          signposts: ['Yet', 'sparks public outrage'],
          traps: [],
          phonetics: [
            { phrase: 'sparks public outrage', type: '重读', note: 'outrage /ˈaʊtreɪdʒ/ 强烈公愤，penalised 受到惩罚' }
          ],
          dictationKeys: ['dynamic', 'outrage', 'penalised'],
          answerAnchor: ''
        },
        {
          speakerId: 'guest_au_m',
          en: "Precisely. That's why behavioural economists now favour 'off-peak carrots over peak sticks'—offering steep discounts or loyalty credits for travelling twelve hours earlier, rather than hiking standard holiday fares.",
          zh: '正是如此。所以行为经济学家现在更推崇“错峰甜头而非高峰惩罚”——为提前十二小时出行的旅客提供大幅折扣或积分回馈，而不是抬高正常假日票价。',
          chunks: ["Precisely. That's why behavioural economists now favour", "'off-peak carrots over peak sticks'—", "offering steep discounts or loyalty credits", "for travelling twelve hours earlier,", "rather than hiking standard holiday fares."],
          signposts: ['Precisely', "That's why", 'rather than'],
          traps: [{ text: 'hiking standard holiday fares', reason: '比喻理解 + rather than 排除！carrots=折扣/积分激励，sticks=高峰涨价惩罚' }],
          phonetics: [
            { phrase: 'off-peak carrots', type: '习语隐喻', note: 'carrot and stick 萝卜加大棒，听懂隐喻秒杀 5** 推理题' }
          ],
          dictationKeys: ['behavioural', 'loyalty', 'hiking'],
          answerAnchor: 'Q2'
        }
      ],
      questions: [
        {
          id: 'q1',
          type: 'blank',
          prompt: '1. Predictive AI reroutes spare carriages up to __________ hours before bottlenecks form.',
          answer: '6',
          accept: ['6', 'six'],
          lineIdx: 1,
          trapNote: '注意不要与下文的 12 hours 混淆！提前调度车厢是 6 hours。',
          explanation: '原文："reroute spare carriages up to six hours before bottlenecks form"。'
        },
        {
          id: 'q2',
          type: 'mcq',
          prompt: "2. What does 'off-peak carrots over peak sticks' refer to?",
          options: [
            'A. Serving free vegetarian meals on late-night trains',
            'B. Rewarding travellers who shift trips earlier instead of raising peak fares',
            'C. Closing border checkpoints 12 hours before holidays',
            'D. Banning online hotel bookings during snowstorms'
          ],
          answer: 'B',
          lineIdx: 3,
          trapNote: '考查英文习语比喻理解：carrots = discounts/loyalty credits，sticks = hiking fares。',
          explanation: 'Dr. Vance 明确用破折号解释为给提前 12 小时出行的旅客折扣或积分，而非涨价。'
        }
      ],
      vocab: [
        { word: 'bottleneck', ipa: '/ˈbɒtlnek/', pos: 'n.', zh: '交通瓶颈；卡顿环节', confuse: 'backlog', collocation: 'before bottlenecks form' },
        { word: 'penalise', ipa: '/ˈpiːnəlaɪz/', pos: 'v.', zh: '惩罚；使处于不利地位', confuse: 'panelist', collocation: 'feel penalised' },
        { word: 'outrage', ipa: '/ˈaʊtreɪdʒ/', pos: 'n.', zh: '公愤；义愤', confuse: 'outreach', collocation: 'spark public outrage' }
      ]
    }
  ];
})(window);
