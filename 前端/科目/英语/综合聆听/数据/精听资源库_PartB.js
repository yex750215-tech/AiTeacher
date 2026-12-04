/**
 * HKDSE Paper 3 综合聆听 — Part B1 / B2 双源整合精听资源库
 * 包含多角色工作会议录音、结构化 Note-Taking 提纲、多页签仿真 Data File、
 * 录音×文件冲突消解清单、综合任务指令与 HKEAA Content Points 评分库
 */
(function (global) {
  'use strict';
  const L = (global.DseListenData = global.DseListenData || {});

  L.PART_B_SETS = [
    {
      id: 'pb_01_theatre_b2',
      part: 'Part B2',
      tier: 'B2',
      taskLabel: 'Part B2 · 冲星 5*-5**',
      yearTag: '2024 剧场题材致敬',
      category: '职场活动',
      level: 'Lv 5*-5**',
      diffRank: 4,
      durationLabel: '03:50',
      accentTag: '英音 + 港音 + 澳音',
      titleZh: '社区剧场《幽灵邻居》公关危机与复演方案',
      titleEn: "Community Theatre 'My Neighbour is a Phantom' — Incident & Relaunch Report",
      summary: '你扮演剧团助理制作人，须一边听导演与公关会议录音、一边交叉核对 4 份冲突的 Data File，消解票务赔偿与演员变动矛盾并撰写正式报告。',
      skillsFocus: ['录音×文件冲突消解', '去盲抄改写', '正式报告语域'],
      roleDesc: 'Assistant Producer at Harbour Fringe Theatre（海港艺穗剧团助理制作人）',
      textType: 'Formal Incident & Relaunch Report（正式事故复盘与复演报告）',
      taskPrompt: 'Write a concise Formal Report (120–180 words) to the Theatre Director, Mr. Kenneth Cheung, summarising: (1) the REAL cause of last Friday\'s technical blackout, (2) the UPDATED refund & ticket exchange policy, (3) the revised lead actor arrangement, and (4) two backstage safety rules for next week\'s relaunch.',
      speakers: [
        { id: 'host_uk_f', name: 'Eleanor', role: '艺术总监' },
        { id: 'student_hk_m', name: 'Marcus', role: '舞台监督' },
        { id: 'guest_au', name: 'Chloe', role: '公关经理' }
      ],
      noteHeadings: [
        { id: 'n1', title: '1. Blackout Cause (核实停电真因)', hint: '对比 Data File 里的猜测邮件，抓出录音确认的真实原因' },
        { id: 'n2', title: '2. Ticket Refund & Exchange (最新退换票政策)', hint: '注意录音推翻了旧备忘录的 50% 退款方案！' },
        { id: 'n3', title: '3. Cast Change (主演最新替补)', hint: '听清原男主伤情与最终顶替人选及彩排安排' },
        { id: 'n4', title: '4. Backstage Safety Rules (后台新规)', hint: '记下两项具体整改措施' }
      ],
      lines: [
        {
          speakerId: 'host_uk_f',
          en: "Right, team, let's clear up the confusion before the report goes to Kenneth. In the initial WhatsApp chat, someone blamed Friday's ten-minute stage blackout on a citywide power surge—Marcus, did the engineer confirm that?",
          zh: '好了各位，在报告交给 Kenneth 前我们把混乱信息理清。最初的 WhatsApp 群里有人把周五舞台停电十分钟归咎于全区电压骤升——Marcus，工程师证实了吗？',
          chunks: ["Right, team, let's clear up the confusion", "before the report goes to Kenneth.", "In the initial WhatsApp chat, someone blamed Friday's ten-minute stage blackout", "on a citywide power surge—Marcus, did the engineer confirm that?"],
          signposts: ['clear up the confusion', 'initial WhatsApp chat'],
          traps: [{ text: 'citywide power surge', reason: 'Data File 冲突点 #1！WhatsApp 群聊里的传言即将被舞台监督推翻！' }],
          phonetics: [{ phrase: 'clear up the', type: '连读', note: 'clear 尾音与 up 连读' }],
          dictationKeys: ['blackout', 'surge', 'confirm'],
          answerAnchor: 'DF冲突#1'
        },
        {
          speakerId: 'student_hk_m',
          en: "No, that rumour was totally wrong. The chief electrician inspected the fuse box and found an overloaded fog machine plugged into the audio lighting circuit—someone ignored the warning label.",
          zh: '没有，那个传言完全错了。总电工检查配电箱后发现，一台超负荷的烟雾机错插到了音响灯光回路里——有人无视了警告标签。',
          chunks: ["No, that rumour was totally wrong.", "The chief electrician inspected the fuse box", "and found an overloaded fog machine plugged into the audio lighting circuit—", "someone ignored the warning label."],
          signposts: ['totally wrong', 'inspected ... and found'],
          traps: [],
          phonetics: [{ phrase: 'overloaded fog machine', type: '重读', note: 'overloaded 过载的；circuit /ˈsɜːkɪt/ 电路回路' }],
          dictationKeys: ['rumour', 'overloaded', 'circuit'],
          answerAnchor: 'CP1'
        },
        {
          speakerId: 'guest_au',
          en: "Oof, that's embarrassing. On ticketing, the old memo drafted by Finance offered affected audience members a fifty percent voucher only. After reading the angry reviews online, Kenneth just approved a full cash refund OR a complimentary upgrade to VIP seats for next Friday's relaunch.",
          zh: '哎呀，真够尴尬的。票务方面，财务部之前草拟的旧备忘录只给受影响观众发 50% 代金券。看到网上愤怒差评后，Kenneth 刚刚批准了全额现金退款，或免费升级至下周五复演场的 VIP 席。',
          chunks: ["On ticketing, the old memo drafted by Finance", "offered affected audience members a fifty percent voucher only.", "After reading the angry reviews online,", "Kenneth just approved a full cash refund", "OR a complimentary upgrade to VIP seats for next Friday's relaunch."],
          signposts: ['old memo', 'just approved', 'OR'],
          traps: [{ text: 'fifty percent voucher only', reason: 'Data File 冲突点 #2！财务旧备忘录已作废，最新拍板是“全额现金退款 或 免费升级下周五 VIP”' }],
          phonetics: [{ phrase: 'complimentary upgrade', type: '高频词', note: 'complimentary /ˌkɒmplɪˈmentri/ 免费的/赠送的，勿与 complementary（互补的）混淆！' }],
          dictationKeys: ['voucher', 'complimentary', 'relaunch'],
          answerAnchor: 'CP2'
        },
        {
          speakerId: 'host_uk_f',
          en: "Much fairer. And what about our lead actor Daniel? The email thread says he sprained his ankle and might still perform seated.",
          zh: '公平多了。那男主角 Daniel 呢？邮件里说他扭伤了脚踝，可能还想坐着演完。',
          chunks: ["Much fairer. And what about our lead actor Daniel?", "The email thread says he sprained his ankle", "and might still perform seated."],
          signposts: ['The email thread says'],
          traps: [{ text: 'perform seated', reason: 'Data File 冲突点 #3！邮件里的旧猜测，听下一句医嘱与替补决定' }],
          phonetics: [{ phrase: 'sprained his ankle', type: '连读', note: 'his /h/ 弱读脱落，听起来像 sprained-iz-ankle' }],
          dictationKeys: ['sprained', 'ankle', 'seated'],
          answerAnchor: 'DF冲突#3'
        },
        {
          speakerId: 'student_hk_m',
          en: "His physiotherapist ordered two weeks of complete rest, so his understudy Victor Leung is taking over the Phantom role. We've scheduled two extra dress rehearsals on Tuesday and Wednesday evenings so Victor settles in seamlessly.",
          zh: '他的物理治疗师命令完全静养两周，所以由候补演员梁维德 (Victor Leung) 接替幽灵一角。我们已在周二和周三晚加排两场带妆彩排，让 Victor 无缝接轨。',
          chunks: ["His physiotherapist ordered two weeks of complete rest,", "so his understudy Victor Leung is taking over the Phantom role.", "We've scheduled two extra dress rehearsals", "on Tuesday and Wednesday evenings so Victor settles in seamlessly."],
          signposts: ['ordered', 'so his understudy', 'extra dress rehearsals'],
          traps: [],
          phonetics: [{ phrase: 'physiotherapist', type: '多音节词', note: 'understudy 替角/候补演员；dress rehearsal 带妆总彩排' }],
          dictationKeys: ['physiotherapist', 'understudy', 'rehearsals', 'seamlessly'],
          answerAnchor: 'CP3'
        },
        {
          speakerId: 'host_uk_f',
          en: "Lastly, let's include two strict backstage rules from the safety checklist: first, colour-coded power sockets so lighting and sound gear never share a line; second, a mandatory pre-show circuit sign-off by the stage manager forty-five minutes before curtain-up.",
          zh: '最后，我们从安全清单里写进两条严格的后台规定：第一，采用分色电源插座，避免灯光与音响设备共用线路；第二，开演前 45 分钟须由舞台监督强制签署电路检查单。',
          chunks: ["Lastly, let's include two strict backstage rules from the safety checklist:", "first, colour-coded power sockets so lighting and sound gear never share a line;", "second, a mandatory pre-show circuit sign-off", "by the stage manager forty-five minutes before curtain-up."],
          signposts: ['Lastly', 'first', 'second'],
          traps: [],
          phonetics: [{ phrase: 'mandatory pre-show', type: '搭配', note: 'mandatory 强制性的；curtain-up 开演/拉幕' }],
          dictationKeys: ['colour-coded', 'sockets', 'mandatory', 'curtain-up'],
          answerAnchor: 'CP4'
        }
      ],
      dataFiles: [
        {
          id: 'df1',
          tabTitle: 'DF-1 · WhatsApp 群聊',
          docType: 'Staff Chat Log (Outdated Rumour)',
          date: 'Last Friday · 21:15',
          content: [
            '【Theatre Ops Group — Friday Night】',
            'Ben (Usher): Lights & mics just died for 10 mins in Act 2!! Audience is furious.',
            'Sonia (Box Office): Heard on the street there was a citywide power surge in Tsim Sha Tsui? Maybe tell Kenneth that happened.',
            'Ben (Usher): Also Daniel tripped backstage in the dark and hurt his ankle!'
          ],
          conflictHint: '⚠️ 与录音冲突：停电并非全区电压骤升，而是超负荷烟雾机误插灯光音响回路！'
        },
        {
          id: 'df2',
          tabTitle: 'DF-2 · 财务部旧备忘录',
          docType: 'Internal Memo — Ticket Compensation Draft',
          date: 'Saturday · 10:00',
          content: [
            'TO: Production Team | FROM: Finance Dept',
            'SUBJECT: Draft Compensation for Friday Blackout',
            'To minimise financial loss, Finance proposes issuing ONLY a 50% discount voucher valid for future shows. No cash refunds or VIP seat upgrades should be granted without Director approval.'
          ],
          conflictHint: '⚠️ 已被推翻：录音中总监 Kenneth 已批准全额现金退款 OR 免费升级下周五复演 VIP 席！'
        },
        {
          id: 'df3',
          tabTitle: 'DF-3 · 导演邮件往来',
          docType: 'Email Thread — Lead Actor Update',
          date: 'Sunday · 14:30',
          content: [
            'From: Stage Ops <ops@harbourfringe.hk>',
            'Subject: Re: Daniel\'s Ankle Injury',
            'Daniel visited the clinic this morning. Before seeing the physiotherapist, he texted saying he hopes to perform seated next Friday. Understudy Victor Leung is on standby just in case.'
          ],
          conflictHint: '⚠️ 已被更新：物理治疗师勒令静养两周，已由 Victor Leung 正式接替主演，并加排周二/周三晚带妆彩排！'
        },
        {
          id: 'df4',
          tabTitle: 'DF-4 · 复演基本信息',
          docType: 'Fact Sheet — Relaunch Schedule',
          date: 'Monday · 09:00',
          content: [
            'Production: "My Neighbour is a Phantom" (Relaunch Performance)',
            'Venue: Harbour Fringe Studio Theatre, Tsim Sha Tsui',
            'Relaunch Date: Next Friday, 7:30 p.m.',
            'Report Recipient: Mr. Kenneth Cheung (Theatre Director)',
            'Required Tone: Formal, objective, solution-oriented'
          ],
          conflictHint: '✅ 有效背景信息：写作时需自然整合收件人、剧名与复演时间（切忌整段照抄）。'
        }
      ],
      conflicts: [
        { id: 'c1', dfRef: 'DF-1 WhatsApp', wrongInfo: '全区电压骤升 (Citywide power surge)', truthInfo: '过载烟雾机错插灯光音响回路 (Overloaded fog machine in lighting/audio circuit)', lineIdx: 1 },
        { id: 'c2', dfRef: 'DF-2 财务旧备忘录', wrongInfo: '仅提供 50% 代金券且不退现金', truthInfo: '全额现金退款 OR 免费升级下周五 VIP 席', lineIdx: 2 },
        { id: 'c3', dfRef: 'DF-3 导演邮件', wrongInfo: '男主 Daniel 拟坐着演出', truthInfo: '医嘱静养两周，由替角 Victor Leung 主演并加排周二/周三晚彩排', lineIdx: 4 }
      ],
      contentPoints: [
        { id: 'cp1', source: 'Audio 纠偏 DF-1', point: 'Blackout caused by an overloaded fog machine plugged into the audio/lighting circuit (NOT a power surge)', keywords: ['fog machine', 'overload', 'circuit', 'lighting'] },
        { id: 'cp2', source: 'Audio 纠偏 DF-2', point: 'Updated compensation: full cash refund OR complimentary upgrade to VIP seats for next Friday relaunch', keywords: ['full', 'refund', 'vip', 'upgrade', 'complimentary'] },
        { id: 'cp3', source: 'Audio 纠偏 DF-3', point: 'Lead actor Daniel requires 2 weeks rest; understudy Victor Leung takes over with extra dress rehearsals on Tue & Wed', keywords: ['victor', 'understudy', 'rehearsal', 'two weeks', 'rest'] },
        { id: 'cp4', source: 'Audio 新增规则', point: 'Safety Rule 1: Install colour-coded power sockets to separate lighting and sound circuits', keywords: ['colour-coded', 'color-coded', 'socket', 'separate'] },
        { id: 'cp5', source: 'Audio 新增规则', point: 'Safety Rule 2: Mandatory pre-show circuit sign-off by stage manager 45 minutes before curtain-up', keywords: ['sign-off', '45', 'forty-five', 'mandatory', 'stage manager'] },
        { id: 'cp6', source: 'DF-4 格式与语域', point: 'Appropriate Formal Report format (Title, To/From/Date or clear subheadings) & objective formal tone', keywords: ['report', 'kenneth', 'phantom', 'relaunch', 'conclusion', 'recommendations'] }
      ],
      sampleModel: `Report on Technical Blackout and Relaunch Arrangements for "My Neighbour is a Phantom"\nTo: Mr. Kenneth Cheung, Theatre Director\n\n1. Root Cause of Incident\nContrary to initial rumours of a district power surge, our chief electrician confirmed that last Friday's ten-minute blackout resulted from an overloaded fog machine being connected to the lighting and audio circuit.\n\n2. Revised Compensation Policy\nReplacing Finance's earlier voucher proposal, affected patrons are now entitled to either a full cash refund or a complimentary VIP seat upgrade for next Friday's 7:30 p.m. relaunch.\n\n3. Cast Adjustment\nFollowing physiotherapist advice for two weeks of complete rest, Daniel will be replaced by understudy Victor Leung, who will complete two additional dress rehearsals on Tuesday and Wednesday evenings.\n\n4. Backstage Safety Protocols\nTo prevent recurrence, we will introduce colour-coded power sockets separating sound and lighting equipment, alongside a mandatory pre-show circuit sign-off by the stage manager 45 minutes prior to curtain-up.`
    },

    {
      id: 'pb_02_space_expo_b1',
      part: 'Part B1',
      tier: 'B1',
      taskLabel: 'Part B1 · 稳健冲 Lv4',
      yearTag: '2020 太空展致敬',
      category: '科技创新',
      level: 'Lv 3-4',
      diffRank: 2,
      durationLabel: '03:10',
      accentTag: '港音 + 英音',
      titleZh: '香港太空探索展学校参观回复邮件',
      titleEn: 'HK Space Discovery Expo — School Visit Reply Email',
      summary: '你担任太空馆教育助理，结合馆长录音与三份清晰 Data File（学校咨询邮件、展厅时间表、团体票价表），撰写礼貌准确的回复邮件。',
      skillsFocus: ['基础双源抓取', '邮件格式规范', '时间与费用核对'],
      roleDesc: 'Education Assistant at HK Space Discovery Expo（太空探索展教育助理）',
      textType: 'Formal Reply Email（正式回复邮件）',
      taskPrompt: 'Write a polite Reply Email (100–150 words) to Ms. Brenda Lau (Science Teacher) covering: (1) confirmed visit date & VR dome time slot, (2) updated student group ticket price, (3) lunch/bag storage arrangement, and (4) why the Mars Rover workshop is unavailable.',
      speakers: [
        { id: 'host_uk', name: 'Mr. Davies', role: '展览馆长' },
        { id: 'student_hk', name: 'Grace', role: '教育助理' }
      ],
      noteHeadings: [
        { id: 'n1', title: '1. Confirmed Date & VR Slot (确认日期与 VR 时段)', hint: '核对老师申请日期与馆长批复时间' },
        { id: 'n2', title: '2. Student Ticket Fee (团体优惠票价)', hint: '注意满 30 人以上触发折扣价' },
        { id: 'n3', title: '3. Workshop Update (火星车工作坊变动)', hint: '记录取消原因及替代体验' },
        { id: 'n4', title: '4. Lunch & Lockers (午餐与储物安排)', hint: '结合 Data File 3 与录音说明' }
      ],
      lines: [
        {
          speakerId: 'host_uk',
          en: "Grace, regarding St. Mary's Secondary School's booking for forty-five Form Four students, we can confirm Thursday the nineteenth of November, with their VR Space Dome session booked for eleven thirty a.m.",
          zh: 'Grace，关于圣玛丽中学 45 名中四学生的预约，我们可以确认安排在 11 月 19 日周四，VR 太空穹幕场次定在上午 11 点 30 分。',
          chunks: ["Grace, regarding St. Mary's Secondary School's booking", "for forty-five Form Four students,", "we can confirm Thursday the nineteenth of November,", "with their VR Space Dome session booked for eleven thirty a.m."],
          signposts: ['confirm'],
          traps: [],
          phonetics: [{ phrase: 'nineteenth of November', type: '数字辨析', note: 'nineteenth 重音在 teen，勿错听为 ninth 或 ninetieth' }],
          dictationKeys: ['nineteenth', 'session'],
          answerAnchor: 'CP1'
        },
        {
          speakerId: 'student_hk',
          en: "Great! Should I charge them the standard student rate of sixty dollars listed on the leaflet?",
          zh: '太好了！我应该按宣传单上写的标准学生价 60 港币收费吗？',
          chunks: ["Great! Should I charge them", "the standard student rate of sixty dollars listed on the leaflet?"],
          signposts: ['listed on the leaflet'],
          traps: [{ text: 'sixty dollars', reason: 'Data File 冲突点 #1！超过 30 人的学校团体另有优惠价' }],
          phonetics: [{ phrase: 'standard student rate', type: '失爆', note: 'standard 与 student 尾音 /d/, /t/ 弱化' }],
          dictationKeys: ['standard', 'leaflet'],
          answerAnchor: 'DF冲突#1'
        },
        {
          speakerId: 'host_uk',
          en: "Since they have over thirty students, they qualify for the special school-group rate of forty-two dollars per student, and up to three accompanying teachers enter completely free.",
          zh: '因为他们超过 30 名学生，符合特别学校团体价，每位学生 42 港币，而且最多三位随行老师完全免费入场。',
          chunks: ["Since they have over thirty students,", "they qualify for the special school-group rate of forty-two dollars per student,", "and up to three accompanying teachers enter completely free."],
          signposts: ['Since', 'qualify for'],
          traps: [],
          phonetics: [{ phrase: 'accompanying teachers', type: '重音', note: 'accompanying /əˈkʌmpəniɪŋ/ 陪同/随行的' }],
          dictationKeys: ['qualify', 'forty-two', 'accompanying'],
          answerAnchor: 'CP2'
        },
        {
          speakerId: 'host_uk',
          en: "Do apologise that the Mars Rover coding workshop is closed for software maintenance that week. Instead, we can offer them a guided Lunar Rock Lab session at no extra charge.",
          zh: '记得致歉说明火星车编程工作坊那周因软件维护暂停开放。作为替代，我们可以免费为他们安排一场月球岩石实验室导赏课。',
          chunks: ["Do apologise that the Mars Rover coding workshop", "is closed for software maintenance that week.", "Instead, we can offer them a guided Lunar Rock Lab session", "at no extra charge."],
          signposts: ['Do apologise', 'Instead'],
          traps: [],
          phonetics: [{ phrase: 'at no extra charge', type: '连读', note: '高频客气表达：免费/不另收费' }],
          dictationKeys: ['maintenance', 'guided', 'Lunar'],
          answerAnchor: 'CP3'
        },
        {
          speakerId: 'student_hk',
          en: "Got it. And for lunch, remember food isn't permitted inside the galleries, so they can use the Outdoor Harbor Terrace and store backpacks in the free Ground Floor lockers.",
          zh: '明白。午餐方面，记得展厅内禁止饮食，所以他们可以使用户外海港露台，并把背包存放在地下免费的储物柜里。',
          chunks: ["Got it. And for lunch, remember food isn't permitted inside the galleries,", "so they can use the Outdoor Harbor Terrace", "and store backpacks in the free Ground Floor lockers."],
          signposts: ['And for lunch', 'so'],
          traps: [],
          phonetics: [{ phrase: "isn't permitted inside", type: '连读', note: 'permitted /pəˈmɪtɪd/ 允许' }],
          dictationKeys: ['permitted', 'Terrace', 'lockers'],
          answerAnchor: 'CP4'
        }
      ],
      dataFiles: [
        {
          id: 'df1',
          tabTitle: 'DF-1 · 老师咨询邮件',
          docType: 'Incoming Email from St. Mary\'s Secondary',
          date: 'Monday · 11:20',
          content: [
            'From: Ms. Brenda Lau <blau@stmarys.edu.hk>',
            'Subject: School Visit Enquiry — 45 Form 4 Students',
            'Dear Education Team, We would like to book a visit on Thursday 19 Nov for 45 students and 3 teachers. Could you confirm our VR Space Dome time, exact ticket cost, Mars Rover workshop availability, and where students may eat lunch and leave bags?'
          ],
          conflictHint: '✅ 任务清单来源：4 项问题必须在回复邮件中逐一作答！'
        },
        {
          id: 'df2',
          tabTitle: 'DF-2 · 宣传单标准票价',
          docType: 'Public Leaflet — Admission Rates',
          date: 'Autumn 2025 Edition',
          content: [
            'Adult Ticket: HK$100',
            'Standard Student / Senior Ticket: HK$60',
            'Note: Special school-group discounts apply for bookings over 30 students (confirm latest rate with Director).'
          ],
          conflictHint: '⚠️ 需用录音更新：标准学生价 $60，但 45 人团适用录音确认的 HK$42/位 + 3 位老师免费！'
        },
        {
          id: 'df3',
          tabTitle: 'DF-3 · 场馆守则摘要',
          docType: 'Visitor Guidelines',
          date: 'Current Policy',
          content: [
            '1. Eating and drinking are strictly prohibited inside exhibition halls.',
            '2. Outdoor Harbour Terrace seats up to 60 visitors for packed lunches.',
            '3. Ground Floor student lockers are complimentary for school groups.'
          ],
          conflictHint: '✅ 支撑信息：可与录音互证，注意用自己语言组织礼貌提醒。'
        }
      ],
      conflicts: [
        { id: 'c1', dfRef: 'DF-2 票价单', wrongInfo: '标准学生价 HK$60', truthInfo: '30 人以上学校团体价 HK$42/生，最多 3 位随行老师免费', lineIdx: 2 },
        { id: 'c2', dfRef: 'DF-1 预约请求', wrongInfo: '申请参加 Mars Rover 编程工作坊', truthInfo: '因软件维护暂停，免费改配 Lunar Rock Lab 导赏课', lineIdx: 3 }
      ],
      contentPoints: [
        { id: 'cp1', source: 'Audio + DF-1', point: 'Confirm visit on Thursday 19 November with VR Space Dome at 11:30 a.m.', keywords: ['19', 'november', '11:30', 'vr', 'dome'] },
        { id: 'cp2', source: 'Audio 纠偏 DF-2', point: 'School-group ticket fee is HK$42 per student (not $60) and 3 accompanying teachers enter free', keywords: ['42', 'free', 'teacher'] },
        { id: 'cp3', source: 'Audio 更新', point: 'Apologise that Mars Rover workshop is closed for software maintenance; offer free Lunar Rock Lab instead', keywords: ['maintenance', 'lunar', 'rock', 'apologise', 'sorry'] },
        { id: 'cp4', source: 'Audio + DF-3', point: 'No food in galleries; use Outdoor Harbour Terrace for lunch & free Ground Floor lockers for bags', keywords: ['terrace', 'locker', 'ground floor', 'food'] },
        { id: 'cp5', source: '邮件格式规范', point: 'Proper email format (Subject, Dear Ms. Lau, polite sign-off Yours sincerely)', keywords: ['dear', 'lau', 'subject', 'sincerely', 'regards'] }
      ],
      sampleModel: `Subject: Confirmation of School Visit on 19 November — HK Space Discovery Expo\n\nDear Ms. Lau,\n\nThank you for your enquiry. We are delighted to confirm your visit for 45 Form Four students and three teachers on Thursday, 19 November, with your VR Space Dome session scheduled for 11:30 a.m.\n\nAs your group exceeds 30 students, you are eligible for our special school-group rate of HK$42 per student instead of the standard HK$60 fee, and all three accompanying teachers will enjoy complimentary admission.\n\nWe sincerely apologise that the Mars Rover coding workshop is unavailable that week due to software maintenance. As an alternative, we would be pleased to arrange a complimentary guided Lunar Rock Lab session for your students.\n\nPlease note that food and drinks are not permitted inside exhibition galleries. Students may enjoy their packed lunches at the Outdoor Harbour Terrace and store their backpacks in our free Ground Floor lockers.\n\nWe look forward to welcoming St. Mary's Secondary School.\n\nYours sincerely,\nEducation Assistant\nHK Space Discovery Expo`
    },

    {
      id: 'pb_03_visual_festival_b2',
      part: 'Part B2',
      tier: 'B2',
      taskLabel: 'Part B2 · 策展赞助提案',
      yearTag: '2019 视觉艺术节致敬',
      category: '环保文化',
      level: 'Lv 5-5*',
      diffRank: 3,
      durationLabel: '03:30',
      accentTag: '英音 + 美音',
      titleZh: '香港青年视觉艺术节赞助邀请函',
      titleEn: 'HK Youth Visual Media Festival — Corporate Sponsorship Proposal',
      summary: '结合策展总监会议录音与预算表、场地宣传单，精准提炼赞助权益层级、削减冗余预算项并撰写具说服力的商业赞助邀请函。',
      skillsFocus: ['数据筛选', '说服性语域', '预算冲突核对'],
      roleDesc: 'Partnerships Coordinator at HK Youth Visual Media Festival',
      textType: 'Persuasive Sponsorship Letter（商业赞助邀请函）',
      taskPrompt: 'Write a persuasive Sponsorship Letter (120–170 words) to Ms. Vivian Chow (Marketing Head, PixelWave Tech) covering: (1) updated audience reach & venue, (2) Gold Tier sponsorship amount & two exclusive benefits, and (3) how funds support the Young Documentary Grant.',
      speakers: [
        { id: 'expert_us', name: 'Nathan', role: '策展总监' },
        { id: 'host_uk_f', name: 'Clara', role: '合作统筹' }
      ],
      noteHeadings: [
        { id: 'n1', title: '1. Venue & Reach (最新场地与观众规模)', hint: '留意是否从旧场地迁至西九文化区' },
        { id: 'n2', title: '2. Gold Tier Package (金牌赞助额与权益)', hint: '核对预算表与总监最新口头调整金额' },
        { id: 'n3', title: '3. Funding Impact (资金去向：青年纪录片基金)', hint: '记录资助队伍数量与器材用途' }
      ],
      lines: [
        {
          speakerId: 'expert_us',
          en: "Clara, before sending the proposal to PixelWave Tech, update the venue! Our old brochure listed City Hall, but we've secured the West Kowloon Freespace Pavilion, raising projected attendance from three thousand to five thousand visitors.",
          zh: 'Clara，把提案发给 PixelWave 科技前记得改场地！旧手册写着大会堂，但我们已经拿下了西九自由空间，预计观众从三千人提升到五千人。',
          chunks: ["Clara, before sending the proposal to PixelWave Tech, update the venue!", "Our old brochure listed City Hall,", "but we've secured the West Kowloon Freespace Pavilion,", "raising projected attendance from three thousand to five thousand visitors."],
          signposts: ['update the venue', 'but'],
          traps: [{ text: 'City Hall / three thousand', reason: '旧手册数据已作废，最新为西九自由空间 + 预计 5,000 名观众！' }],
          phonetics: [{ phrase: 'projected attendance', type: '学术搭配', note: 'projected 预计的/预测的' }],
          dictationKeys: ['brochure', 'Pavilion', 'projected', 'attendance'],
          answerAnchor: 'DF冲突#1'
        },
        {
          speakerId: 'host_uk_f',
          en: "Awesome! What about the Gold Tier sponsorship fee? The draft spreadsheet shows eighty thousand dollars.",
          zh: '太棒了！那金牌赞助费呢？草稿表格上写的是 8 万港币。',
          chunks: ["Awesome! What about the Gold Tier sponsorship fee?", "The draft spreadsheet shows eighty thousand dollars."],
          signposts: ['draft spreadsheet'],
          traps: [{ text: 'eighty thousand', reason: '草稿报价预警，注意听总监最新定价' }],
          phonetics: [{ phrase: 'draft spreadsheet', type: '失爆', note: 'spreadsheet 电子表格' }],
          dictationKeys: ['sponsorship', 'spreadsheet'],
          answerAnchor: 'DF冲突#2'
        },
        {
          speakerId: 'expert_us',
          en: "Let's trim Gold Tier to sixty-five thousand dollars to stay competitive. In return, PixelWave gets logo placement on all opening-night backdrops AND a dedicated product-demo booth inside the main atrium.",
          zh: '我们把金牌赞助降到 6.5 万港币以保持竞争力。作为回报，PixelWave 可在开幕夜所有背板展示标志，并在主中庭拥有专属产品体验展位。',
          chunks: ["Let's trim Gold Tier to sixty-five thousand dollars to stay competitive.", "In return, PixelWave gets logo placement on all opening-night backdrops", "AND a dedicated product-demo booth inside the main atrium."],
          signposts: ['trim ... to', 'In return', 'AND'],
          traps: [],
          phonetics: [{ phrase: 'dedicated product-demo', type: '重音', note: 'dedicated 专属的；atrium 中庭' }],
          dictationKeys: ['competitive', 'backdrops', 'dedicated', 'atrium'],
          answerAnchor: 'CP2'
        },
        {
          speakerId: 'expert_us',
          en: "Make sure you emphasise social impact: seventy percent of the sponsorship goes directly into our Young Documentary Grant, equipping twelve secondary-school film teams with cameras and editing licences.",
          zh: '务必强调社会影响力：70% 的赞助款将直接注入青年纪录片基金，为 12 支中学电影团队配备摄影机和剪辑软件授权。',
          chunks: ["Make sure you emphasise social impact:", "seventy percent of the sponsorship goes directly into our Young Documentary Grant,", "equipping twelve secondary-school film teams", "with cameras and editing licences."],
          signposts: ['Make sure you emphasise'],
          traps: [],
          phonetics: [{ phrase: 'editing licences', type: '英式拼写', note: 'DSE 推荐英式拼写 licences（名词），equipping 双写 p' }],
          dictationKeys: ['emphasise', 'Documentary', 'equipping', 'licences'],
          answerAnchor: 'CP3'
        }
      ],
      dataFiles: [
        {
          id: 'df1',
          tabTitle: 'DF-1 · 旧版活动手册',
          docType: 'Outdated Brochure Excerpt',
          date: 'Last Year\'s Edition',
          content: [
            'HK Youth Visual Media Festival',
            'Previous Venue: Hong Kong City Hall (3,000 attendees)',
            'Contact Target: Ms. Vivian Chow, Head of Marketing, PixelWave Tech Ltd.'
          ],
          conflictHint: '⚠️ 场地与人数已更新：西九 Freespace Pavilion，预计 5,000 人！'
        },
        {
          id: 'df2',
          tabTitle: 'DF-2 · 赞助方案草表',
          docType: 'Draft Sponsorship Tier Sheet',
          date: 'Draft v1',
          content: [
            'Gold Tier (Draft): HK$80,000 (Pending Director final revision)',
            'Silver Tier: HK$35,000',
            'Social Mission: Empowering local youth filmmakers through the Young Documentary Grant.'
          ],
          conflictHint: '⚠️ 金牌赞助额已由录音下调至 HK$65,000，并补充两项具体回报权益！'
        }
      ],
      conflicts: [
        { id: 'c1', dfRef: 'DF-1 旧手册', wrongInfo: '大会堂 / 3,000 观众', truthInfo: '西九 Freespace Pavilion / 5,000 预计观众', lineIdx: 0 },
        { id: 'c2', dfRef: 'DF-2 草稿表', wrongInfo: '金牌赞助 HK$80,000', truthInfo: '调整为 HK$65,000（含开幕夜背板 Logo + 主中庭专属产品体验位）', lineIdx: 2 }
      ],
      contentPoints: [
        { id: 'cp1', source: 'Audio 纠偏 DF-1', point: 'New venue at West Kowloon Freespace Pavilion with projected 5,000 visitors', keywords: ['west kowloon', 'freespace', '5,000', '5000', 'five thousand'] },
        { id: 'cp2', source: 'Audio 纠偏 DF-2', point: 'Gold Tier adjusted to HK$65,000; benefits: opening-night backdrop logo + main atrium product-demo booth', keywords: ['65,000', '65000', 'backdrop', 'booth', 'atrium'] },
        { id: 'cp3', source: 'Audio 社会影响', point: '70% funds Young Documentary Grant equipping 12 secondary-school film teams with cameras & editing licences', keywords: ['70%', 'seventy', '12', 'twelve', 'documentary', 'cameras'] },
        { id: 'cp4', source: '商业信函格式', point: 'Polite persuasive business letter format addressed to Ms. Vivian Chow', keywords: ['dear', 'chow', 'sincerely', 'partnership', 'sponsorship'] }
      ],
      sampleModel: `Dear Ms. Chow,\n\nI am writing on behalf of the HK Youth Visual Media Festival to invite PixelWave Tech to partner with us as a Gold Tier Sponsor.\n\nThis year, we are relocating to the West Kowloon Freespace Pavilion, expanding our projected audience to 5,000 young creators and tech enthusiasts. To maximise value, we have revised our Gold Tier package to HK$65,000. In return, PixelWave Tech will receive prominent logo placement across all opening-night backdrops as well as a dedicated product-demo booth inside the main atrium.\n\nBeyond brand visibility, 70% of your contribution will directly fund our Young Documentary Grant, equipping 12 secondary-school film teams with cameras and editing licences.\n\nI would be delighted to arrange a brief meeting next week to discuss this collaboration.\n\nYours sincerely,\nPartnerships Coordinator`
    },

    {
      id: 'pb_04_tennis_b1',
      part: 'Part B1',
      tier: 'B1',
      taskLabel: 'Part B1 · 应急安排公告',
      yearTag: '2021 网球公开赛致敬',
      category: '香港社会',
      level: 'Lv 4',
      diffRank: 2,
      durationLabel: '02:55',
      accentTag: '英音 + 港音',
      titleZh: '香港女子网球公开赛恶劣天气应急公告',
      titleEn: "HK Women's Tennis Open — Adverse Weather Announcement",
      summary: '结合赛事总监紧急语音指示与场馆应急手册，快速整理八号风球/黑雨下的赛事顺延、穿梭巴士变更与电子票延用规则，生成观众网页公告。',
      skillsFocus: ['应急条件梳理', '清晰条目化组织', '网页公告语域'],
      roleDesc: 'Event Operations Officer at Victoria Park Tennis Centre',
      textType: 'Official Webpage Announcement（官方网页公告）',
      taskPrompt: 'Write a clear Webpage Announcement (100–140 words) for ticket holders detailing: (1) suspension trigger (Amber vs Black Rainstorm / T8), (2) rescheduled match time, (3) ticket validity & refund deadline, and (4) shuttle bus pick-up relocation.',
      speakers: [
        { id: 'host_uk_f', name: 'Sarah', role: '赛事营运总监' },
        { id: 'student_hk_m', name: 'Jason', role: '场馆协调员' }
      ],
      noteHeadings: [
        { id: 'n1', title: '1. Weather Trigger (停赛天气触发级别)', hint: '区分黄雨照常 vs 黑雨/八号风球停赛' },
        { id: 'n2', title: '2. Rescheduled Time & Ticket Rule (顺延时间与票务)', hint: '记清顺延时段与退票截止日' },
        { id: 'n3', title: '3. Shuttle Bus Relocation (接驳巴新上车点)', hint: '核对旧手册的铜锣湾出口变动' }
      ],
      lines: [
        {
          speakerId: 'host_uk_f',
          en: "Jason, the Observatory just issued a severe weather watch. Remind spectators on our webpage that outdoor matches continue under Amber Rainstorm if the court drains safely, but will be suspended immediately if Black Rainstorm or Typhoon Signal Number Eight is hoisted.",
          zh: 'Jason，天文台刚发出恶劣天气提示。在网页上提醒观众，黄色暴雨下若球场排水安全室外赛仍会继续，但一旦悬挂黑色暴雨或八号风球就会立即暂停。',
          chunks: ["Jason, the Observatory just issued a severe weather watch.", "Remind spectators on our webpage that outdoor matches continue under Amber Rainstorm", "if the court drains safely,", "but will be suspended immediately if Black Rainstorm or Typhoon Signal Number Eight is hoisted."],
          signposts: ['continue under', 'but will be suspended'],
          traps: [{ text: 'Amber Rainstorm', reason: '天气等级区分陷阱！黄雨视排水照常，黑雨或 T8 才立即停赛' }],
          phonetics: [{ phrase: 'hoisted', type: '港式高频词', note: 'hoist /hɔɪst/ 悬挂风球/信号，HKDSE 本地新闻必考词' }],
          dictationKeys: ['Observatory', 'suspended', 'hoisted'],
          answerAnchor: 'CP1'
        },
        {
          speakerId: 'student_hk_m',
          en: "Understood. If tonight's quarter-finals are postponed, do they move to tomorrow morning at ten a.m.?",
          zh: '明白。如果今晚的四分之一决赛推迟，是改到明早十点打吗？',
          chunks: ["Understood. If tonight's quarter-finals are postponed,", "do they move to tomorrow morning at ten a.m.?"],
          signposts: ['postponed'],
          traps: [{ text: 'ten a.m.', reason: '时间猜测诱饵，听总监下一句修正' }],
          phonetics: [{ phrase: 'quarter-finals', type: '词组', note: '八强赛/四分之一决赛' }],
          dictationKeys: ['quarter-finals', 'postponed'],
          answerAnchor: ''
        },
        {
          speakerId: 'host_uk_f',
          en: "Not ten—we need court-drying time, so play resumes at one thirty p.m. tomorrow. Original e-tickets remain valid automatically, and fans who cannot attend may request a refund online by next Tuesday at five p.m.",
          zh: '不是十点——我们需要时间吹干球场，所以明天下午 1 点 30 分恢复比赛。原电子票自动有效，无法到场的球迷可在下周二下午 5 点前在线申请退票。',
          chunks: ["Not ten—we need court-drying time,", "so play resumes at one thirty p.m. tomorrow.", "Original e-tickets remain valid automatically,", "and fans who cannot attend may request a refund online by next Tuesday at five p.m."],
          signposts: ['Not ten', 'so play resumes', 'by next Tuesday'],
          traps: [],
          phonetics: [{ phrase: 'resumes at one thirty', type: '连读', note: 'resume /rɪˈzjuːm/ 恢复进行' }],
          dictationKeys: ['resumes', 'automatically', 'refund'],
          answerAnchor: 'CP2'
        },
        {
          speakerId: 'student_hk_m',
          en: "Also, the old spectator guide listed Causeway Bay Exit E for the free shuttle bus, right? Because of waterlogging there, we've shifted the pick-up bay to Tin Hau Station Exit A2.",
          zh: '还有，旧观众指南写免费接驳巴在铜锣湾 E 出口上车对吧？因为那里积水，我们已经把上车点改到天后站 A2 出口了。',
          chunks: ["Also, the old spectator guide listed Causeway Bay Exit E for the free shuttle bus, right?", "Because of waterlogging there,", "we've shifted the pick-up bay to Tin Hau Station Exit A2."],
          signposts: ['old spectator guide', 'shifted'],
          traps: [{ text: 'Causeway Bay Exit E', reason: '旧指南作废！因积水（waterlogging）迁至天后站 A2 出口' }],
          phonetics: [{ phrase: 'waterlogging', type: '港式词汇', note: 'waterlogging 积水/水浸' }],
          dictationKeys: ['spectator', 'waterlogging', 'Tin Hau'],
          answerAnchor: 'CP3'
        }
      ],
      dataFiles: [
        {
          id: 'df1',
          tabTitle: 'DF-1 · 观众交通旧指南',
          docType: 'Spectator Guide (Pre-Storm)',
          date: 'Tournament Booklet p.4',
          content: [
            'Venue: Victoria Park Tennis Centre',
            'Free Spectator Shuttle Bus: Pick-up at Causeway Bay MTR Exit E (subject to weather diversions).'
          ],
          conflictHint: '⚠️ 因积水已迁至 Tin Hau Station Exit A2！'
        },
        {
          id: 'df2',
          tabTitle: 'DF-2 · 网页公告规范',
          docType: 'PR Style Checklist',
          date: 'Internal Standard',
          content: [
            'Use a clear headline and concise bullet points/subheadings.',
            'Address ticket holders politely and highlight deadlines clearly.'
          ],
          conflictHint: '✅ 格式要求：醒目标题 + 分点清晰！'
        }
      ],
      conflicts: [
        { id: 'c1', dfRef: 'DF-1 交通旧指南', wrongInfo: '铜锣湾站 E 出口上车', truthInfo: '因积水迁至天后站 A2 出口 (Tin Hau Exit A2)', lineIdx: 3 }
      ],
      contentPoints: [
        { id: 'cp1', source: 'Audio 天气触发', point: 'Continue under Amber Rainstorm if safe; suspend immediately under Black Rainstorm or Typhoon Signal No. 8', keywords: ['amber', 'black', 'typhoon', '8', 'eight', 'suspend'] },
        { id: 'cp2', source: 'Audio 复赛与退票', point: 'Resumes tomorrow at 1:30 p.m.; original e-tickets remain valid; online refund deadline next Tuesday 5:00 p.m.', keywords: ['1:30', 'one thirty', 'valid', 'tuesday', '5'] },
        { id: 'cp3', source: 'Audio 纠偏 DF-1', point: 'Free shuttle bus pick-up relocated from Causeway Bay Exit E to Tin Hau MTR Exit A2 due to waterlogging', keywords: ['tin hau', 'a2', 'shuttle'] },
        { id: 'cp4', source: '网页公告格式', point: 'Clear headline and organised bullet points/sections for quick reading', keywords: ['announcement', 'weather', 'victoria park', 'tennis'] }
      ],
      sampleModel: `IMPORTANT ANNOUNCEMENT: Adverse Weather Arrangements — HK Women's Tennis Open\n\nDear Spectators,\n\nDue to unsettled weather forecasts, please take note of our updated arrangements at Victoria Park Tennis Centre:\n\n• Match Suspension Policy: Outdoor matches will proceed under an Amber Rainstorm Warning if courts drain safely, but will be suspended immediately should a Black Rainstorm Warning or Typhoon Signal No. 8 be hoisted.\n• Rescheduled Play & Tickets: Any postponed quarter-finals will resume tomorrow at 1:30 p.m. Original e-tickets remain automatically valid. Fans unable to attend may apply for an online refund by next Tuesday at 5:00 p.m.\n• Updated Shuttle Bus Pick-Up: Owing to waterlogging near Causeway Bay Exit E, the free shuttle bus now departs from Tin Hau MTR Station Exit A2.\n\nThank you for your understanding and stay safe.`
    }
  ];
})(window);
