/**
 * HKDSE Paper 3 综合聆听 — 五大微课特训营 & 耳盲词汇词典
 * 1) 数字/日期/拼写闪电战  2) DSE 干扰陷阱拆弹局  3) 语流音变解码室
 * 4) 四国口音适应舱 (HK/UK/AU/US)  5) DSE 速记密码实战场  6) 6大场景耳盲词库
 */
(function (global) {
  'use strict';
  const L = (global.DseListenData = global.DseListenData || {});

  /* ==================== 1. 数字·时间·拼写闪电战题库 ==================== */
  L.BLITZ_ITEMS = [
    { id: 'bz1', tag: '易混数字', spoken: 'The workshop fee for students is fourteen dollars, not forty.', prompt: 'Student workshop fee: HK$ ________', answer: '14', accept: ['14', 'fourteen'], voice: 'en-GB-SoniaNeural', tip: '辨听 teen 重读在尾音节 vs ty 重读在首音节 + 排除 not forty' },
    { id: 'bz2', tag: '逐字拼写', spoken: 'Please email the coordinator, Mr. B-R-A-D-S-H-A-W, before Friday.', prompt: 'Coordinator Surname: Mr. ________', answer: 'Bradshaw', accept: ['bradshaw'], voice: 'en-GB-RyanNeural', tip: '注意 D/T 与 S/H 连读节奏，按字母落笔绝不凭记忆瞎拼' },
    { id: 'bz3', tag: '编号混合', spoken: 'Your locker pass code has been updated to H-K-9-0-8-V.', prompt: 'Updated Pass Code: ________', answer: 'HK908V', accept: ['hk908v', 'hk-908-v'], voice: 'en-HK-YanNeural', tip: '英港音中 0 读作 zero 或 oh，注意区分 V 与 B/D' },
    { id: 'bz4', tag: '时间改口', spoken: 'The ferry departs at a quarter to nine—sorry, a quarter past nine on Sundays.', prompt: 'Sunday Ferry Time (24h/12h): ________', answer: '9:15', accept: ['9:15', '09:15', '9.15', 'quarter past nine'], voice: 'en-AU-NatashaNeural', tip: 'quarter to nine (8:45) 被 sorry 推翻，改为 quarter past nine (9:15)' },
    { id: 'bz5', tag: '易混数字', spoken: 'We need at least ninety volunteers, though only nineteen have signed up so far.', prompt: 'Number signed up SO FAR: ________', answer: '19', accept: ['19', 'nineteen'], voice: 'en-US-GuyNeural', tip: '审清题干问的是“目前已报名”人数（19），而非目标人数（90）！' },
    { id: 'bz6', tag: '日期拼写', spoken: 'The deadline has been extended from the thirteenth to the thirtieth of October.', prompt: 'New Deadline: ________ October', answer: '30', accept: ['30', '30th', 'thirtieth'], voice: 'en-GB-RyanNeural', tip: 'from A to B 结构中，B（30th）才是最终截止日' },
    { id: 'bz7', tag: '逐字拼写', spoken: 'The exhibition takes place at the C-A-V-E-N-D-I-S-H Wing.', prompt: 'Exhibition Venue: ________ Wing', answer: 'Cavendish', accept: ['cavendish'], voice: 'en-GB-SoniaNeural', tip: '逐字听写：C-A-V-E-N-D-I-S-H' },
    { id: 'bz8', tag: '金额小数', spoken: 'A single adult ticket costs two hundred and sixty-five dollars fifty cents.', prompt: 'Adult Ticket Price: HK$ ________', answer: '265.50', accept: ['265.50', '265.5'], voice: 'en-HK-SamNeural', tip: '听到 cents 自动补齐小数点两位：265.50' },
    { id: 'bz9', tag: '电话区号', spoken: 'Call the hotline on two-eight-double-four, seven-zero-nine-one.', prompt: 'Hotline Number: ________', answer: '28447091', accept: ['28447091', '2844-7091', '2844 7091'], voice: 'en-GB-SoniaNeural', tip: '英式读法 double-four = 44，一气呵成记下 8 位香港电话' },
    { id: 'bz10', tag: '逐字拼写', spoken: 'Our guest author is Ms. Elena K-O-W-A-L-S-K-I from Warsaw.', prompt: 'Guest Author Surname: ________', answer: 'Kowalski', accept: ['kowalski'], voice: 'en-AU-WilliamNeural', tip: '留意 W 读作 double-u，K-O-W-A-L-S-K-I' }
  ];

  /* ==================== 2. 干扰陷阱拆弹局 (10 组典型 DSE 陷阱) ==================== */
  L.TRAP_DEFUSER_ITEMS = [
    {
      id: 'tr1',
      trapType: '反转改口型 (Self-Correction)',
      signalWord: 'wait—actually',
      voice: 'en-HK-YanNeural',
      audioText: "Let's hold the rehearsal in Room 302—wait, actually the air-con there is broken, so let's move to the Music Studio instead.",
      question: 'Where will the rehearsal ACTUALLY take place?',
      options: ['Room 302', 'Music Studio', 'Main Hall'],
      answerIdx: 1,
      trapText: 'Room 302',
      explain: '先抛出 Room 302 诱饵，紧接着用 "wait, actually" 推翻，最后落脚在 Music Studio。'
    },
    {
      id: 'tr2',
      trapType: '让步否定型 (Concession)',
      signalWord: 'While ... ,',
      voice: 'en-GB-RyanNeural',
      audioText: "While the downtown hotel looks stylish and close to shops, the noisy tramway right outside makes it unsuitable for our visiting judges.",
      question: 'Does the speaker recommend booking the downtown hotel?',
      options: ['Yes, because it is stylish', 'No, because street noise makes it unsuitable', 'Only if judges like shopping'],
      answerIdx: 1,
      trapText: 'stylish and close to shops',
      explain: 'While 引导让步从句（先夸优点），真正结论在主句：unsuitable（不合适）。'
    },
    {
      id: 'tr3',
      trapType: '对象限定型 (Wrong Target)',
      signalWord: 'whereas',
      voice: 'en-AU-NatashaNeural',
      audioText: "Parking is complimentary for performers and VIP sponsors, whereas general visitors must pay forty dollars per hour.",
      question: 'How much do general visitors pay for parking?',
      options: ['Free of charge', 'HK$40 per hour', 'HK$14 per hour'],
      answerIdx: 1,
      trapText: 'complimentary (free)',
      explain: 'complimentary 仅限演员与赞助商，whereas 反转引出普通访客价 HK$40/hr。'
    },
    {
      id: 'tr4',
      trapType: '否定隐藏型 (Hidden Negation)',
      signalWord: 'hardly / anything but',
      voice: 'en-GB-SoniaNeural',
      audioText: "To be honest, the new booking app is anything but user-friendly—I spent twenty minutes just resetting my password.",
      question: "What is the speaker's opinion of the booking app?",
      options: ['Very easy to use', 'Frustrating and NOT user-friendly', 'Fast for password resets'],
      answerIdx: 1,
      trapText: 'user-friendly',
      explain: '核心高危结构 "anything but + adj." = 绝不/一点也不！所以意思是“一点都不友好”。'
    },
    {
      id: 'tr5',
      trapType: '多人否定型 (Peer Override)',
      signalWord: 'That might clash with',
      voice: 'en-US-GuyNeural',
      audioText: "I initially suggested launching on Monday morning, yet Sarah pointed out that clashes with exams, so we agreed on Wednesday afternoon.",
      question: 'What launch time did the team finally agree on?',
      options: ['Monday morning', 'Tuesday evening', 'Wednesday afternoon'],
      answerIdx: 2,
      trapText: 'Monday morning',
      explain: 'initially suggested 只是提案，clashes with 否决之，agreed on 后的 Wednesday afternoon 是定案。'
    },
    {
      id: 'tr6',
      trapType: '反讽语气型 (Sarcasm)',
      signalWord: 'Oh brilliant ...',
      voice: 'en-GB-RyanNeural',
      audioText: "Oh brilliant, another forty-minute bus delay in pouring rain—just what I needed before my DSE mock exam!",
      question: 'How does the speaker truly feel?',
      options: ['Delighted and relaxed', 'Deeply annoyed and stressed', 'Grateful for extra revision time'],
      answerIdx: 1,
      trapText: 'Oh brilliant / just what I needed',
      explain: '英式经典反讽！遇到暴雨误车说 "Oh brilliant"，表达强烈恼火与焦虑。'
    },
    {
      id: 'tr7',
      trapType: '条件反转型 (Unless)',
      signalWord: 'unless',
      voice: 'en-HK-SamNeural',
      audioText: "The outdoor charity run will definitely go ahead as planned, unless wind speeds exceed sixty kilometres per hour.",
      question: 'Under what condition will the charity run be CANCELLED?',
      options: ['Whenever it drizzles slightly', 'If wind speeds go above 60 km/h', 'It is already cancelled'],
      answerIdx: 1,
      trapText: 'definitely go ahead',
      explain: 'unless = if not，听清 unless 后的临界值（风速超 60 km/h）即取消条件。'
    },
    {
      id: 'tr8',
      trapType: '近音词混淆型 (Homophone Trap)',
      signalWord: 'stationery vs stationary',
      voice: 'en-AU-WilliamNeural',
      audioText: "Please collect complimentary stationery packs—notebooks and highlighters—from the reception desk before entering the seminar.",
      question: 'What is given out at the reception desk?',
      options: ['Stationery packs (文具包)', 'Stationary bikes (固定单车)', 'Refreshment vouchers'],
      answerIdx: 0,
      trapText: 'stationary',
      explain: 'stationery（带 e，如 pen/paper 文具）vs stationary（带 a，静止不动的），靠上下文 notebooks 秒破！'
    }
  ];

  /* ==================== 3. 语流音变解码室 (Connected Speech Lab) ==================== */
  L.PHONETICS_LESSONS = [
    {
      id: 'ph1',
      category: '辅元连读 (Linking)',
      phrase: 'not at all',
      ipaSlow: '/nɒt æt ɔːl/',
      ipaFast: '/nɒ.tə.tɔːl/',
      example: "I don't mind waiting for the next shuttle, not at all.",
      zh: '我一点也不介意等下一班接驳车。',
      whyHard: '三个词首尾辅音与元音打通，听起来像一个三音节生词 "no-ta-tall"。',
      voice: 'en-GB-SoniaNeural'
    },
    {
      id: 'ph2',
      category: '弱读吞音 (Weak Forms)',
      phrase: 'a cup of coffee for us',
      ipaSlow: '/eɪ kʌp ɒv ˈkɒfi fɔːr ʌs/',
      ipaFast: '/ə kʌpə ˈkɒfi fərəs/',
      example: 'Could you grab a cup of coffee for us before the briefing?',
      zh: '简报会前你能帮我们买杯咖啡吗？',
      whyHard: '功能词 of 弱化为 /ə/，for 弱化为 /fə/，母语者只重读实词 cup / coffee。',
      voice: 'en-GB-RyanNeural'
    },
    {
      id: 'ph3',
      category: '爆破失爆 (Elision)',
      phrase: 'next Tuesday morning',
      ipaSlow: '/nekst ˈtjuːzdeɪ ˈmɔːnɪŋ/',
      ipaFast: '/neks ˈtjuːzdeɪ ˈmɔːnɪŋ/',
      example: 'The revised deadline has been pushed to next Tuesday morning.',
      zh: '修订后的截止时间推迟到了下周二早上。',
      whyHard: 'next 尾音 /t/ 在 Tuesday 的 /t/ 前完全失去爆破，直接省音成 "neks Tuesday"。',
      voice: 'en-US-GuyNeural'
    },
    {
      id: 'ph4',
      category: '同化变音 (Assimilation)',
      phrase: 'would you / did you',
      ipaSlow: '/wʊd juː/ /dɪd juː/',
      ipaFast: '/ˈwʊdʒu/ /ˈdɪdʒu/',
      example: 'Did you double-check whether the microphone works?',
      zh: '你再次确认过麦克风能正常工作了吗？',
      whyHard: '/d/ 遇到 /j/ 同化成 /dʒ/，听起来像 "didja / wouldja"，在 Part A 访谈对话中极高频。',
      voice: 'en-AU-NatashaNeural'
    },
    {
      id: 'ph5',
      category: '闪音化 (Flap T)',
      phrase: 'water bottle / better data',
      ipaSlow: '/ˈwɔːtə ˈbɒtl/',
      ipaFast: '/ˈwɔːɾɚ ˈbɑːɾl/',
      example: 'Remember to bring a refillable water bottle for the field trip.',
      zh: '记得带一个可重复灌装水壶去实地考察。',
      whyHard: '美音与澳音中夹在元音之间的 /t/ 闪化为轻快的 /d/ 音，听感像 "wader boddle"。',
      voice: 'en-US-JennyNeural'
    },
    {
      id: 'ph6',
      category: 'H 音脱落 (H-Dropping)',
      phrase: 'tell him / sprained his ankle',
      ipaSlow: '/tel hɪm/ /spreɪnd hɪz/',
      ipaFast: '/ˈtelɪm/ /spreɪndɪz/',
      example: 'Tell him the sponsor already signed his approval form.',
      zh: '告诉他赞助商已经签了审批表。',
      whyHard: '非重读代词 him/his/her 首音 /h/ 在快速语流中经常脱落并与前词连读。',
      voice: 'en-GB-RyanNeural'
    },
    {
      id: 'ph7',
      category: '插入滑音 (Intrusive R/W/J)',
      phrase: 'go on / the idea of',
      ipaSlow: '/ɡəʊ ɒn/ /ði aɪˈdɪə ɒv/',
      ipaFast: '/ɡəʊwɒn/ /ði aɪˈdɪərəv/',
      example: 'The idea of banning disposable plastics gained wide support.',
      zh: '禁用一次性塑料的想法获得了广泛支持。',
      whyHard: '英音/澳音在 idea + of 之间常自然插入 /r/ 滑音，听成 "idea-r-of"。',
      voice: 'en-GB-SoniaNeural'
    },
    {
      id: 'ph8',
      category: '助动词缩读 (Contractions)',
      phrase: "should've / wouldn't've",
      ipaSlow: '/ʃʊd hæv/',
      ipaFast: '/ˈʃʊdəv/',
      example: "We should've booked the larger auditorium months ago.",
      zh: '我们几个月前就该订下那个更大的礼堂。',
      whyHard: "should've 听起来极像 should of，且表达“本该做却没做”的隐含否定事实！",
      voice: 'en-AU-WilliamNeural'
    }
  ];

  /* ==================== 4. 四口音适应舱 (HK / UK / AU / US 对比典句) ==================== */
  L.ACCENT_GYM_SENTENCES = [
    {
      id: 'ac1',
      title: '考场高频 · 日期与场馆通知',
      en: "Today's afternoon seminar on urban architecture has been relocated to the Watermark Gallery at half past three.",
      zh: '今天下午关于城市建筑的研讨会已改至下午三点半在 Watermark 展厅举行。',
      focusNote: '注意比较：UK/AU 的 non-rhotic（不卷舌 r，如 architecture / Watermark）、AU 的 today 元音偏近 /taɪ/、US 的卷舌与闪音、HK 的清晰音节节奏。'
    },
    {
      id: 'ac2',
      title: 'Part A 必考 · 价格折扣与退费',
      en: "Although early-bird passes cost eighty-four dollars, full-time secondary students only pay forty-eight dollars upon presenting their card.",
      zh: '虽然早鸟票价为 84 港币，但全日制中学生出示学生证仅需 48 港币。',
      focusNote: '重点对比 84 vs 48 在四国口音里的 /t/ 爆破与闪音差异，以及 card / passes 的元音开口度。'
    },
    {
      id: 'ac3',
      title: 'Part B2 职场 · 政策转折与冲突消解',
      en: "Contrary to the preliminary schedule in your Data File, the committee opted to postpone the carbon audit until after the Easter break.",
      zh: '与你资料册里的初步日程相反，委员会决定把碳排放审计推迟到复活节假期之后。',
      focusNote: '关注 schedule 的英音 /ˈʃedjuːl/ vs 美音 /ˈskedʒuːl/ 经典发音分水岭！'
    },
    {
      id: 'ac4',
      title: '电台访谈 · 情绪与连读节奏',
      en: "I'd love to say everything ran smoothly, yet half the volunteers couldn't even find the harbourside entrance in the rain.",
      zh: '我很想说一切都很顺利，但有一半义工在雨中甚至连海滨入口都没找到。',
      focusNote: '感受澳音与英音在 half / harbourside / couldn\'t 上的重音抑扬与连读韵律。'
    },
    {
      id: 'ac5',
      title: '环保播客 · 学术多音节词汇',
      en: "Installing modular rainwater collectors significantly reduces municipal water waste during Hong Kong's humid summer months.",
      zh: '安装模块化雨水收集器能在香港潮湿的夏季大幅减少市政用水浪费。',
      focusNote: '训练快速捕捉多音节实词：modular / significantly / municipal / humid。'
    }
  ];

  /* ==================== 5. DSE 官方速记密码本 & 限时挑战 ==================== */
  L.SHORTHAND_SYMBOLS = [
    { sym: '↑', meaning: 'increase / rise / grow / boost', zh: '上升/增长' },
    { sym: '↓', meaning: 'decrease / drop / cut / decline', zh: '下降/削减' },
    { sym: '→', meaning: 'lead to / cause / result in', zh: '导致/引起' },
    { sym: '←', meaning: 'due to / caused by / from', zh: '源于/因为' },
    { sym: '≠', meaning: 'different / not / cancel / reject', zh: '不同/否定' },
    { sym: '=', meaning: 'equals / means / same as', zh: '等于/即' },
    { sym: '+', meaning: 'and / advantage / pro / benefit', zh: '优点/而且' },
    { sym: '-', meaning: 'disadvantage / con / problem', zh: '缺点/问题' },
    { sym: 'w/', meaning: 'with / including', zh: '包含/带有' },
    { sym: 'w/o', meaning: 'without / lacking', zh: '缺少/不含' },
    { sym: 'govt', meaning: 'government / authorities', zh: '政府' },
    { sym: 'ppl', meaning: 'people / citizens / public', zh: '市民/民众' },
    { sym: 'info', meaning: 'information / details', zh: '信息资料' },
    { sym: 'imp', meaning: 'important / crucial', zh: '重要' },
    { sym: 'esp', meaning: 'especially / particularly', zh: '尤其' },
    { sym: 'approx', meaning: 'approximately / roughly', zh: '大约' },
    { sym: 'max/min', meaning: 'maximum / minimum', zh: '最多/最少' },
    { sym: '$', meaning: 'cost / fee / budget / funding', zh: '费用/预算' },
    { sym: '★', meaning: 'key point / final decision', zh: '重点/最终拍板' },
    { sym: '∵/∴', meaning: 'because / therefore', zh: '因为/所以' }
  ];

  L.SHORTHAND_CHALLENGES = [
    {
      id: 'sh1',
      voice: 'en-GB-RyanNeural',
      spoken: 'Because government subsidies increased by twenty percent, more schools can afford solar panels without raising tuition fees.',
      zh: '由于政府补贴增加了 20%，更多学校能够负担太阳能板而无需提高学费。',
      modelNote: '∵ govt $ ↑20% → more sch afford solar w/o ↑tuition',
      keyConcepts: [
        { label: '政府补贴', match: ['govt', 'gov', 'sub', '$'] },
        { label: '增长 20%', match: ['20', '↑', 'inc', 'rise'] },
        { label: '太阳能板', match: ['solar', 'panel'] },
        { label: '不涨学费', match: ['w/o', 'no', 'not', 'tuition', 'fee'] }
      ]
    },
    {
      id: 'sh2',
      voice: 'en-HK-YanNeural',
      spoken: 'Although online booking saves time, elderly residents without smartphones struggle to reserve sports courts, especially on weekends.',
      zh: '尽管网上预约省时，没有智能手机的长者却很难预订运动场地，尤其是周末。',
      modelNote: '+ online bk saves time, ≠ elderly w/o phones hard to bk courts, esp wknd',
      keyConcepts: [
        { label: '网约省时', match: ['online', 'book', 'bk', 'time'] },
        { label: '长者群体', match: ['elder', 'old', 'senior'] },
        { label: '无智能手机', match: ['w/o', 'no', 'phone'] },
        { label: '周末尤其', match: ['esp', 'wknd', 'weekend'] }
      ]
    },
    {
      id: 'sh3',
      voice: 'en-AU-NatashaNeural',
      spoken: 'The final decision is to cut printing costs by forty percent and switch to digital leaflets, leading to less paper waste.',
      zh: '最终决定是将印刷成本削减 40% 并改用电子传单，从而减少纸张浪费。',
      modelNote: '★ cut print $ ↓40% + digital leaflets → ↓paper waste',
      keyConcepts: [
        { label: '削减成本 40%', match: ['40', '↓', 'cut', '$', 'cost'] },
        { label: '电子传单', match: ['digital', 'e-', 'leaflet'] },
        { label: '减少废纸', match: ['→', 'less', '↓', 'paper', 'waste'] }
      ]
    }
  ];

  /* ==================== 6. DSE 六大高频场景耳盲词库 (含音标、近音易混词) ==================== */
  L.VOCAB_BANK = [
    // 场景1：活动筹备与表单
    { word: 'itinerary', ipa: '/aɪˈtɪnərəri/', pos: 'n.', scene: '活动表单', zh: '行程表；路线计划', confuse: 'intern / literary', collocation: 'revised itinerary' },
    { word: 'complimentary', ipa: '/ˌkɒmplɪˈmentri/', pos: 'adj.', scene: '活动表单', zh: '免费的；赠送的', confuse: 'complementary (互补的)', collocation: 'complimentary pass' },
    { word: 'refundable', ipa: '/rɪˈfʌndəbl/', pos: 'adj.', zh: '可退款的', scene: '活动表单', confuse: 'refusal', collocation: 'refundable deposit' },
    { word: 'rehearsal', ipa: '/rɪˈhɜːsl/', pos: 'n.', scene: '活动表单', zh: '排练；彩排', confuse: 'reversal', collocation: 'dress rehearsal' },
    { word: 'brochure', ipa: '/ˈbrəʊʃə(r)/', pos: 'n.', scene: '活动表单', zh: '宣传小册子', confuse: 'voucher', collocation: 'event brochure' },
    { word: 'voucher', ipa: '/ˈvaʊtʃə(r)/', pos: 'n.', scene: '活动表单', zh: '代金券；礼券', confuse: 'brochure', collocation: 'discount voucher' },
    // 场景2：香港城市与保育
    { word: 'heritage', ipa: '/ˈherɪtɪdʒ/', pos: 'n.', scene: '香港保育', zh: '文化遗产', confuse: 'heredity', collocation: 'cultural heritage' },
    { word: 'congested', ipa: '/kənˈdʒestɪd/', pos: 'adj.', scene: '香港保育', zh: '拥挤的；交通堵塞的', confuse: 'digested', collocation: 'congested junction' },
    { word: 'pedestrian', ipa: '/pəˈdestriən/', pos: 'n.', scene: '香港保育', zh: '行人；步行者', confuse: 'paediatrician (儿科医生)', collocation: 'pedestrian zone' },
    { word: 'revitalise', ipa: '/ˌriːˈvaɪtəlaɪz/', pos: 'v.', scene: '香港保育', zh: '活化；使重获生机', confuse: 'realise', collocation: 'revitalise historic buildings' },
    { word: 'facade', ipa: '/fəˈsɑːd/', pos: 'n.', scene: '香港保育', zh: '建筑立面', confuse: 'arcade', collocation: 'historic facade' },
    { word: 'hoist', ipa: '/hɔɪst/', pos: 'v.', scene: '香港保育', zh: '悬挂（风球/信号）', confuse: 'host / moist', collocation: 'hoist Typhoon Signal No. 8' },
    // 场景3：校园教育与科技
    { word: 'curriculum', ipa: '/kəˈrɪkjələm/', pos: 'n.', scene: '校园科技', zh: '课程体系', confuse: 'circular', collocation: 'school curriculum' },
    { word: 'integrity', ipa: '/ɪnˈteɡrəti/', pos: 'n.', scene: '校园科技', zh: '诚信；正直', confuse: 'integration', collocation: 'academic integrity' },
    { word: 'plagiarism', ipa: '/ˈpleɪdʒərɪzəm/', pos: 'n.', scene: '校园科技', zh: '抄袭；剽窃', confuse: 'pragmatism', collocation: 'detect plagiarism' },
    { word: 'algorithm', ipa: '/ˈælɡərɪðəm/', pos: 'n.', scene: '校园科技', zh: '算法', confuse: 'rhythm', collocation: 'predictive algorithm' },
    { word: 'biometric', ipa: '/ˌbaɪəʊˈmetrɪk/', pos: 'adj.', scene: '校园科技', zh: '生物识别的', confuse: 'barometric', collocation: 'biometric verification' },
    { word: 'intranet', ipa: '/ˈɪntrənet/', pos: 'n.', scene: '校园科技', zh: '内联网/校园网', confuse: 'internet', collocation: 'upload to intranet' },
    // 场景4：环保与气候
    { word: 'sustainability', ipa: '/səˌsteɪnəˈbɪləti/', pos: 'n.', scene: '环保气候', zh: '可持续发展', confuse: 'stability', collocation: 'urban sustainability' },
    { word: 'drought', ipa: '/draʊt/', pos: 'n.', scene: '环保气候', zh: '干旱', confuse: 'draft (草稿/穿堂风)', collocation: 'drought-tolerant plants' },
    { word: 'biodegradable', ipa: '/ˌbaɪəʊdɪˈɡreɪdəbl/', pos: 'adj.', scene: '环保气候', zh: '可生物降解的', confuse: 'degrading', collocation: 'biodegradable packaging' },
    { word: 'condensation', ipa: '/ˌkɒndenˈseɪʃn/', pos: 'n.', scene: '环保气候', zh: '冷凝水；凝结', confuse: 'compensation', collocation: 'air-con condensation' },
    { word: 'migratory', ipa: '/ˈmaɪɡrətri/', pos: 'adj.', scene: '环保气候', zh: '迁徙的', confuse: 'mandatory', collocation: 'migratory birds' },
    { word: 'greenwashing', ipa: '/ˈɡriːnwɒʃɪŋ/', pos: 'n.', scene: '环保气候', zh: '漂绿；假环保宣传', confuse: 'brainwashing', collocation: 'corporate greenwashing' },
    // 场景5：职场与 Part B 商务
    { word: 'preliminary', ipa: '/prɪˈlɪmɪnəri/', pos: 'adj.', scene: '职场双源', zh: '初步的；预备的', confuse: 'primary', collocation: 'preliminary schedule' },
    { word: 'mandatory', ipa: '/ˈmændətəri/', pos: 'adj.', scene: '职场双源', zh: '强制性的', confuse: 'monetary (货币的)', collocation: 'mandatory sign-off' },
    { word: 'discrepancy', ipa: '/dɪˈskrepənsi/', pos: 'n.', scene: '职场双源', zh: '差异；矛盾出入', confuse: 'dependency', collocation: 'data discrepancy' },
    { word: 'subsidy', ipa: '/ˈsʌbsədi/', pos: 'n.', scene: '职场双源', zh: '补贴；津贴', confuse: 'subsidiary', collocation: 'government subsidy' },
    { word: 'logistics', ipa: '/ləˈdʒɪstɪks/', pos: 'n.', scene: '职场双源', zh: '后勤统筹；物流', confuse: 'logic', collocation: 'event logistics' },
    { word: 'understudy', ipa: '/ˈʌndəstʌdi/', pos: 'n.', scene: '职场双源', zh: '替角；候补演员', confuse: 'undergraduate', collocation: 'lead actor understudy' },
    // 场景6：态度与辩论路标
    { word: 'skeptical', ipa: '/ˈskeptɪkl/', pos: 'adj.', scene: '态度推证', zh: '持怀疑态度的', confuse: 'spectacle', collocation: 'remain skeptical' },
    { word: 'sarcastic', ipa: '/sɑːˈkæstɪk/', pos: 'adj.', scene: '态度推证', zh: '讽刺的；挖苦的', confuse: 'drastic', collocation: 'sarcastic tone' },
    { word: 'ambivalent', ipa: '/æmˈbɪvələnt/', pos: 'adj.', scene: '态度推证', zh: '矛盾心理的；摇摆不定的', confuse: 'equivalent', collocation: 'ambivalent attitude' },
    { word: 'outrage', ipa: '/ˈaʊtreɪdʒ/', pos: 'n.', scene: '态度推证', zh: '公愤；义愤', confuse: 'outreach', collocation: 'spark public outrage' },
    { word: 'unanimous', ipa: '/juːˈnænɪməs/', pos: 'adj.', scene: '态度推证', zh: '全体一致同意的', confuse: 'anonymous (匿名的)', collocation: 'unanimous decision' },
    { word: 'pragmatic', ipa: '/præɡˈmætɪk/', pos: 'adj.', scene: '态度推证', zh: '务实的；实用主义的', confuse: 'dramatic', collocation: 'pragmatic solution' }
  ];

  /* ==================== 快捷点词内建微词典索引 ==================== */
  L.buildWordLookupMap = function () {
    const map = Object.create(null);
    const add = (item) => {
      if (!item || !item.word) return;
      const key = String(item.word).toLowerCase().trim();
      if (!map[key]) map[key] = item;
    };
    (L.VOCAB_BANK || []).forEach(add);
    (L.PART_A_SETS || []).forEach((s) => (s.vocab || []).forEach(add));
    (L.PART_B_SETS || []).forEach((s) => (s.vocab || []).forEach(add));
    return map;
  };
})(window);
