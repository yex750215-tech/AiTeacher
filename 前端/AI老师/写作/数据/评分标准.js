/**
 * 作文助手核心评分标尺与学段差异化点评板块生成
 * 英文写作严格对标《香港学校英文写作评分标准 P1–S6》（HKEAA TSA / HKDSE Paper 2 / 校本内插框架）
 */
(function (global) {
  'use strict';

  const Engine = global.EssayEngine = global.EssayEngine || {};

  const GRADE_ALIAS_TO_ZH = {
    P1: '小一', P2: '小二', P3: '小三', P4: '小四', P5: '小五', P6: '小六',
    S1: '中一', S2: '中二', S3: '中三', S4: '中四', S5: '中五', S6: '中六',
    小一: '小一', 小二: '小二', 小三: '小三', 小四: '小四', 小五: '小五', 小六: '小六',
    中一: '中一', 中二: '中二', 中三: '中三', 中四: '中四', 中五: '中五', 中六: '中六'
  };

  function resolveZhGrade(grade) {
    const raw = String(grade || '').trim();
    if (GRADE_ALIAS_TO_ZH[raw]) return GRADE_ALIAS_TO_ZH[raw];
    const upper = raw.toUpperCase();
    if (GRADE_ALIAS_TO_ZH[upper]) return GRADE_ALIAS_TO_ZH[upper];
    const m = raw.match(/(小[一二三四五六]|中[一二三四五六]|P[1-6]|S[1-6])/i);
    if (m) {
      const k = m[1].toUpperCase();
      return GRADE_ALIAS_TO_ZH[k] || GRADE_ALIAS_TO_ZH[m[1]] || '中六';
    }
    return '中六';
  }

  /* ==================== 香港中文写作评分标准 P1–S6（v2.0：九品定档 + 隐式体裁适配 + 统一百分制，不区分甲乙部） ==================== */
  const HK_CHINESE_NINE_BANDS = [
    { key: '上上', label: '上品上', aliases: ['上上', '上品上', '上上品'], content: 36, expression: 27, structure: 18 },
    { key: '上中', label: '上品中', aliases: ['上中', '上品中', '上中品'], content: 32, expression: 24, structure: 16 },
    { key: '上下', label: '上品下', aliases: ['上下', '上品下', '上下品'], content: 28, expression: 21, structure: 14 },
    { key: '中上', label: '中上品', aliases: ['中上', '中上品', '中品上'], content: 24, expression: 18, structure: 12 },
    { key: '中中', label: '中品中', aliases: ['中中', '中品中', '中品'], content: 20, expression: 15, structure: 10 },
    { key: '中下', label: '中品下', aliases: ['中下', '中品下'], content: 16, expression: 12, structure: 8 },
    { key: '下上', label: '中下品', aliases: ['下上', '中下品', '下品上'], content: 12, expression: 9, structure: 6 },
    { key: '下中', label: '下品中', aliases: ['下中', '下品中', '下品'], content: 8, expression: 6, structure: 4 },
    { key: '下下', label: '下品下', aliases: ['下下', '下品下', '下下品'], content: 4, expression: 3, structure: 2 },
    { key: '不入品', label: '不入品', aliases: ['不入品', '0', '零', '离题', '空白'], content: 0, expression: 0, structure: 0 }
  ];

  const CHINESE_GENRE_PROFILES = {
    narrative: {
      key: 'narrative',
      label: '记叙抒情',
      isLongForm: true,
      focus: '审题扣紧题眼、选材真切有质感（忌刻意苦情套路）、动作/神态/多感官白描、伏笔照应自然、含蓄留白收束（忌末句口号说教）。'
    },
    descriptive: {
      key: 'descriptive',
      label: '写景托物',
      isLongForm: true,
      focus: '景物/物象观察细腻层次分明、借景抒情或托物言志自然融汇、多感官与动静对比传神、首尾意象呼应。'
    },
    argumentative: {
      key: 'argumentative',
      label: '议论思辨',
      isLongForm: true,
      focus: '立场鲜明聚焦、论据多元扎实（历史/现实/生活实证）、设反面观点并有效驳论、说理层层递进无逻辑跳跃。'
    },
    practical: {
      key: 'practical',
      label: '实用评论/书信',
      isLongForm: false,
      focus: '全面回应议题与各方观点、立场清晰客观、提出具体可落地对策、受众意识与语域语气得体、标题/称谓/署名等格式完备。'
    }
  };

  function resolveChineseGenre(declaredGenre, fullText, title) {
    const raw = String(declaredGenre || '').trim().toLowerCase();
    if (raw) {
      if (raw.includes('practical') || raw.includes('实用') || raw.includes('评论') || raw.includes('书信') || raw.includes('演讲') || raw.includes('建议')) return CHINESE_GENRE_PROFILES.practical;
      if (raw.includes('argument') || raw.includes('议论') || raw.includes('思辨') || raw.includes('说理')) return CHINESE_GENRE_PROFILES.argumentative;
      if (raw.includes('descript') || raw.includes('写景') || raw.includes('托物') || raw.includes('咏物')) return CHINESE_GENRE_PROFILES.descriptive;
      if (raw.includes('narrat') || raw.includes('记叙') || raw.includes('抒情') || raw.includes('叙事')) return CHINESE_GENRE_PROFILES.narrative;
    }
    const text = `${String(title || '')}\n${String(fullText || '')}`;
    if (/(敬启者|此致|谨上|敬上|各位同学|各位老师|校长|同学热议|校园报|建议书|演讲辞|演讲稿|中[一二三四五六][甲乙丙丁]班学生|综上所述|总括而言|利大于弊|弊大于利)/.test(text)) {
      return CHINESE_GENRE_PROFILES.practical;
    }
    if (/(论点|论据|由此可见|诚然|然而不可否认|试论|谈.+|议.+|我认为.+原因)/.test(text)) {
      return CHINESE_GENRE_PROFILES.argumentative;
    }
    return CHINESE_GENRE_PROFILES.narrative;
  }

  function resolveChineseNineBand(dimKey, bandInput, numericScore, maxScore) {
    const isNineDim = (dimKey === 'content' && maxScore === 40)
      || (dimKey === 'expression' && maxScore === 30)
      || (dimKey === 'structure' && maxScore === 20);
    if (!isNineDim) {
      const ratio = maxScore > 0 ? (Number(numericScore) || 0) / maxScore : 0;
      const lbl = ratio >= 0.85 ? '上品' : (ratio >= 0.65 ? '中上品' : (ratio >= 0.45 ? '中品' : (ratio > 0 ? '中下品' : '不入品')));
      return { bandKey: lbl, bandLabel: lbl, score: Math.max(0, Math.min(maxScore, Math.round(Number(numericScore) || 0))) };
    }
    const step = dimKey === 'content' ? 4 : (dimKey === 'expression' ? 3 : 2);
    const cleanBand = String(bandInput || '').replace(/[\s（）()·:：]/g, '');
    if (cleanBand) {
      const matched = HK_CHINESE_NINE_BANDS.find(b => b.aliases.some(a => cleanBand === a || cleanBand.includes(a)));
      if (matched) {
        return { bandKey: matched.key, bandLabel: matched.label, score: matched[dimKey] };
      }
    }
    const rawNum = Math.max(0, Math.min(maxScore, Number(numericScore) || 0));
    if (rawNum <= 0) return { bandKey: '不入品', bandLabel: '不入品', score: 0 };
    // 按 HKEAA 真实离散步长（内容4/表达3/结构2）向下保守取整对齐，严防四舍五入虚高
    const snapped = Math.max(step, Math.min(step * 9, Math.round(rawNum / step) * step));
    const byVal = HK_CHINESE_NINE_BANDS.find(b => b[dimKey] === snapped) || HK_CHINESE_NINE_BANDS[4];
    return { bandKey: byVal.key, bandLabel: byVal.label, score: byVal[dimKey] };
  }

  function mapChineseSchoolBand(percentage) {
    const p = Number(percentage) || 0;
    if (p >= 85) return '优秀';
    if (p >= 75) return '良好';
    if (p >= 65) return '中上';
    if (p >= 55) return '合格';
    return '待加强';
  }

  const HK_CHINESE_KS4_DIMENSIONS = [
    {
      key: 'content',
      name: '内容',
      max: 40,
      step: 4,
      bands: {
        '36-40': '上品上(36)：审题洞见极深，选材独到真切，情感/思辨具震撼力，考场极罕见顶尖佳作',
        '32-35': '上品中(32)：审题精深，选材丰厚有质感，以小见大或驳论透彻，全面回应题眼并有深刻见地',
        '28-31': '上品下(28)：立意深刻鲜明，细节或例证具体扎实，切题度高，无套路苦情或空泛敷衍',
        '24-27': '中上品(24)：审题准确切意，选材稳妥有生活实感或清晰立场对策，属实卷 5 / 5* 常见核心档',
        '20-23': '中品中(20)：大致切题、材料尚充实，但立意偏平、构思常规或部分细节未充分展开（实卷 Level 4 常见档）',
        '16-19': '中品下(16)：基本切题但内容偏泛化/复述/套路化，细节或论据较单薄（实卷 Level 3 核心档）',
        '12-15': '中下品(12)：仅部分扣题或内容拼凑单薄，漏扣重要题眼',
        '8-11': '下品中(8)：明显偏题或内容极度空洞',
        '1-7': '下品下(4)：近乎离题或不成篇幅',
        0: '不入品(0)：完全空白或仅抄写题目'
      }
    },
    {
      key: 'expression',
      name: '表达',
      max: 30,
      step: 3,
      bands: {
        '27-30': '上品上(27)：文笔炉火纯青、凝练典雅，用词极精妙，留白与语域把控达顶尖水准',
        '24-26': '上品中(24)：文采斐然、句式收放自如，多感官白描或犀利说理传神，无口水或说教瑕疵',
        '21-23': '上品下(21)：文笔流畅老练，用词准确生动，善用修辞与细节描写，整体语域纯熟',
        '18-20': '中上品(18)：文从字顺、用词较准，偶有佳句或得体议论，允许轻微口语或末句微瑕（实卷 5 / 5* 常见档）',
        '15-17': '中品中(15)：表达大致通顺，词汇句式较平常规矩，可见口水话或说教收尾（实卷 Level 4 常见档）',
        '12-14': '中品下(12)：语句尚可理解，但用词平淡重复、偶有病句或粤语口语入文（实卷 Level 3 常见档）',
        '9-11': '中下品(9)：语病较多、搭配生硬或充斥空洞套话，影响阅读流畅',
        '6-8': '下品中(6)：词不达意、病句频现',
        '1-5': '下品下(3)：文句支离破碎，难以理解',
        0: '不入品(0)：空白或无法评核'
      }
    },
    {
      key: 'structure',
      name: '结构',
      max: 20,
      step: 2,
      bands: {
        '18-20': '上品上(18)：章法浑然天成，伏笔照应出神入化，节奏张弛有度',
        '16-17': '上品中(16)：布局严谨精巧，详略极为得当，首尾呼应浑成无痕',
        '14-15': '上品下(14)：结构严密顺畅，起承转合自然，前后呼应有力（实用类格式完备）',
        '12-13': '中上品(12)：分段清楚合理，脉络连贯完整，偶见微段「略冗」或衔接稍平（实卷 5 / 5* 常见档）',
        '10-11': '中品中(10)：结构大致完整可辨，但详略略失衡、中段偏拖沓或结尾稍仓促（实卷 Level 4 常见档）',
        '8-9': '中品下(8)：段落布局较机械，过渡生硬、中段明显略冗或应用格式有缺漏',
        '6-7': '中下品(6)：段落松散拼凑，前后脱节，缺乏有效照应',
        '4-5': '下品中(4)：层次混乱，详略严重失调',
        '1-3': '下品下(2)：全篇无序散乱，未成段落布局',
        0: '不入品(0)：空白或未成篇'
      }
    },
    {
      key: 'mechanics',
      name: '标点字体',
      max: 7,
      bands: {
        '6-7': '上品(6–7)：标点规范(4/4，含引号/破折/分号精准) + 卷面字体工整洁净、绝无出界(2–3/3)',
        '4-5': '中上品(4–5)：常用标点大致准确(3/4) + 字迹端正易认、偶有轻微涂改(1–2/3)',
        '2-3': '中品(2–3)：逗句混用或漏标(1–2/4) + 涂改偏多或字迹较潦草(1/3)',
        '0-1': '下品(0–1)：一逗到底、标点混乱，或字迹难辨/严重写于边界外'
      }
    },
    {
      key: 'typos',
      name: '错别字',
      max: 3,
      bands: {
        3: '0 处错别字：规范简/繁体书写皆可接受，字词零硬伤',
        2: '1–2 处错别字：极少同音/形近或繁简误转换，不影响阅读',
        1: '3–4 处错别字：错别字偏多，影响书面严谨度',
        0: '5 处及以上错别字或拼音代字：错别字扣至 0 分'
      }
    }
  ];

  const HK_CHINESE_RUBRICS_P1_S6 = {
    小一: {
      grade: '小一', gradeKey: 'P1', tier: 'primary', stage: '关键学习阶段一（KS1）', nature: '校本建议（启蒙）',
      isOfficial: false, maxTotal: 20, suggestedLength: '60–120 字（3–6 句）',
      typicalTasks: '看图写句、写小动物/家庭生活短段。',
      scoringFocus: '写出完整可理解的句子，消灭拼音代字与常见同音别字，正确使用逗号句号。',
      dimensions: [
        { key: 'content', name: '内容', max: 8, bands: { '7-8': '紧扣题目与画面，写出清晰特征与生活互动', '5-6': '大致切题，有一定生活细节', '3-4': '内容较单薄或只写一两句', '0-2': '离题或仅抄题目' } },
        { key: 'expression', name: '词句', max: 5, bands: { 5: '句子完整通顺，能用叠词或简单比喻', '3-4': '句子基本通顺，偶有口语化', '0-2': '语病多或句意不清' } },
        { key: 'structure', name: '条理', max: 3, bands: { 3: '先外形后互动，顺序清楚', 2: '基本按顺序连句', '0-1': '句子零散跳脱' } },
        { key: 'mechanics', name: '写字', max: 2, bands: { 2: '卷面整洁，逗号句号基本正确', 1: '标点有漏误但可辨认', 0: '无标点或难以辨认' } },
        { key: 'typos', name: '字词正误', max: 2, bands: { 2: '0–1 处错字且无拼音代字', 1: '2–4 处错别字或少量拼音', 0: '5 处及以上错字或较多拼音代字' } }
      ],
      capping: {
        minWords: 35, wordCaps: { content: 4, expression: 2 }, wordCapLabel: '篇幅过短（不足 35 字）：内容与词句减半封顶',
        offTopicCaps: { content: 0, expression: 2 }, offTopicLabel: '离题：内容记 0 分', copyOnlyCaps: { content: 0 },
        notes: ['重在写清一件事与规范写字，消灭用拼音代替汉字。']
      }
    },
    小二: {
      grade: '小二', gradeKey: 'P2', tier: 'primary', stage: '关键学习阶段一（KS1）', nature: '校本建议（启蒙）',
      isOfficial: false, maxTotal: 20, suggestedLength: '80–150 字',
      typicalTasks: '看图记事、写人写物短文、简单日记。',
      scoringFocus: '按顺序交代事件经过并表达简单心情，减少同音错字。',
      dimensions: [
        { key: 'content', name: '内容', max: 8, bands: { '7-8': '切题完整，写出人物动作与真实心情', '5-6': '内容较相关，有简单细节', '3-4': '细节较少', '0-2': '离题或极简' } },
        { key: 'expression', name: '词句', max: 5, bands: { 5: '句式自然，会用简单比喻与连接词', '3-4': '基本通顺', '0-2': '错误较多' } },
        { key: 'structure', name: '条理', max: 3, bands: { 3: '起因—经过—心情顺序清楚', 2: '大致有顺序', '0-1': '顺序混乱' } },
        { key: 'mechanics', name: '写字', max: 2, bands: { 2: '标点停顿大致准确', 1: '标点有漏错', 0: '标点混乱' } },
        { key: 'typos', name: '字词正误', max: 2, bands: { 2: '0–1 处错别字', 1: '2–4 处错别字', 0: '5 处及以上错别字' } }
      ],
      capping: {
        minWords: 50, wordCaps: { content: 4, expression: 2 }, wordCapLabel: '不足 50 字：内容与词句封顶减半',
        offTopicCaps: { content: 0, expression: 2 }, offTopicLabel: '离题：内容记 0 分', copyOnlyCaps: { content: 0 },
        notes: ['鼓励用“先……接着……最后……”串联事情经过。']
      }
    },
    小三: {
      grade: '小三', gradeKey: 'P3', tier: 'primary', stage: '关键学习阶段一末（KS1 检查点）', nature: '官方 TSA 衔接',
      isOfficial: true, maxTotal: 30, suggestedLength: '150–250 字',
      typicalTasks: '看图叙事、郊游/校园记事、生活日记。',
      scoringFocus: '时间地点人物经过四要素完整；会用比喻拟人；严查同音错别字。',
      dimensions: [
        { key: 'content', name: '内容', max: 12, bands: { '10-12': '四要素齐全，画面具体有童趣与心情', '7-9': '切题较具体，有基本细节', '4-6': '记叙略平或细节少', '0-3': '离题或未展开' } },
        { key: 'expression', name: '表达', max: 8, bands: { '7-8': '语句通顺生动，自然运用比喻拟人', '5-6': '用词准确，语句大致流畅', '3-4': '偏口语化，句式单一', '0-2': '病句多' } },
        { key: 'structure', name: '结构', max: 4, bands: { 4: '早中晚或三段式推进分明，详略合理', 3: '分段清楚', 2: '过渡略生硬', '0-1': '无分段意识' } },
        { key: 'mechanics', name: '标点字面', max: 3, bands: { 3: '常用标点准确，字迹整洁', 2: '偶有标点疏漏', '0-1': '标点错误多' } },
        { key: 'typos', name: '错别字', max: 3, bands: { 3: '0 处错别字', 2: '1–2 处错别字', 1: '3–4 处错别字', 0: '5 处及以上错别字' } }
      ],
      capping: {
        minWords: 90, wordCaps: { content: 6, expression: 4 }, wordCapLabel: '不足 90 字：内容与表达最高减半',
        offTopicCaps: { content: 0, expression: 3 }, offTopicLabel: '离题：内容记 0 分', copyOnlyCaps: { content: 0 },
        notes: ['写完作文需通读核查“白/百”“极/及”等高频同音别字。']
      }
    },
    小四: {
      grade: '小四', gradeKey: 'P4', tier: 'primary', stage: '关键学习阶段二（KS2）', nature: '校本建议',
      isOfficial: false, maxTotal: 50, suggestedLength: '220–320 字',
      typicalTasks: '写人记事、一次体验与感悟、简单书信。',
      scoringFocus: '突出事件经过与波折，加入动作神态描写，分段合理。',
      dimensions: [
        { key: 'content', name: '内容', max: 20, bands: { '16-20': '选材真实，细节丰富，有情感聚焦', '12-15': '切题清楚，有基本细节', '8-11': '内容略平淡', '0-7': '偏题或内容单薄' } },
        { key: 'expression', name: '表达', max: 15, bands: { '12-15': '动词准确，善用感官与修辞描写', '9-11': '语句顺畅自然', '5-8': '用词较平白', '0-4': '语病多' } },
        { key: 'structure', name: '结构', max: 8, bands: { '7-8': '起承转合清楚，详略得当', '5-6': '分段较合理', '3-4': '流水账倾向', '0-2': '散乱无序' } },
        { key: 'mechanics', name: '标点字面', max: 4, bands: { 4: '标点准确（含对话引号）', 3: '偶有漏误', '0-2': '标点错误较多' } },
        { key: 'typos', name: '错别字', max: 3, bands: { 3: '0 处错别字', 2: '1–2 处错别字', 1: '3–4 处错别字', 0: '5 处及以上错别字' } }
      ],
      capping: {
        minWords: 140, wordCaps: { content: 10, expression: 7 }, wordCapLabel: '不足 140 字：内容与表达最高减半',
        offTopicCaps: { content: 0, expression: 6 }, offTopicLabel: '离题：内容记 0 分', copyOnlyCaps: { content: 0 },
        notes: ['记叙事件忌面面俱到流水账，要重点写活最精彩的一幕。']
      }
    },
    小五: {
      grade: '小五', gradeKey: 'P5', tier: 'primary', stage: '关键学习阶段二（KS2）', nature: '校本建议',
      isOfficial: false, maxTotal: 50, suggestedLength: '280–400 字',
      typicalTasks: '记叙成长片段、写景抒情、日常书信与周记。',
      scoringFocus: '写清波折与真实心理变化，避免“的/地/得”混用。',
      dimensions: [
        { key: 'content', name: '内容', max: 20, bands: { '16-20': '立意明确，有生活波折与真诚体会', '12-15': '切题且有细节支撑', '8-11': '感受流于表面', '0-7': '离题或内容极少' } },
        { key: 'expression', name: '表达', max: 15, bands: { '12-15': '动作链条、神态心理刻画鲜活', '9-11': '流畅自然', '5-8': '平铺直叙', '0-4': '表达障碍' } },
        { key: 'structure', name: '结构', max: 8, bands: { '7-8': '详略分明，首尾呼应', '5-6': '结构完整', '3-4': '衔接偏弱', '0-2': '结构混乱' } },
        { key: 'mechanics', name: '标点字面', max: 4, bands: { 4: '标点精准、卷面工整', 3: '基本正确', '0-2': '错漏偏多' } },
        { key: 'typos', name: '错别字', max: 3, bands: { 3: '0 处错别字', 2: '1–2 处错别字', 1: '3–4 处错别字', 0: '5 处及以上错别字' } }
      ],
      capping: {
        minWords: 200, wordCaps: { content: 10, expression: 7 }, wordCapLabel: '不足 200 字：内容与表达最高减半',
        offTopicCaps: { content: 0, expression: 6 }, offTopicLabel: '离题：内容记 0 分', copyOnlyCaps: { content: 0 },
        notes: ['注意区分“的/地/得”与同音字。']
      }
    },
    小六: {
      grade: '小六', gradeKey: 'P6', tier: 'primary', stage: '关键学习阶段二末（KS2 检查点）', nature: '官方 TSA 衔接',
      isOfficial: true, maxTotal: 50, suggestedLength: '320–480 字',
      typicalTasks: '成长感悟记叙文（如《那一刻，我长大了》）、实用书信。',
      scoringFocus: '扣紧题眼写出波折与心理成长；连续动词传神；严控“的/得/流/留”错漏。',
      dimensions: [
        { key: 'content', name: '内容', max: 20, bands: { '16-20': '紧扣题眼，事迹真实有波折，体悟真切动人', '12-15': '切题有细节，结尾合理', '8-11': '较平泛，缺乏高潮转折', '0-7': '离题或未展开' } },
        { key: 'expression', name: '表达', max: 15, bands: { '12-15': '连贯动词与环境烘托到位，语言富感染力', '9-11': '通顺贴切，偶有亮点', '5-8': '口语偏多或修饰单调', '0-4': '表达欠通顺' } },
        { key: 'structure', name: '结构', max: 8, bands: { '7-8': '起因—波折—高潮—点题四环严密呼应', '5-6': '结构稳妥，详略尚可', '3-4': '结尾仓促或过渡生硬', '0-2': '无结构' } },
        { key: 'mechanics', name: '标点字面', max: 4, bands: { 4: '标点及引号运用准确，卷面清秀', 3: '基本规范', '0-2': '标点错误多' } },
        { key: 'typos', name: '错别字', max: 3, bands: { 3: '0 处错别字', 2: '1–2 处错别字', 1: '3–4 处错别字', 0: '5 处及以上错别字' } }
      ],
      capping: {
        minWords: 240, wordCaps: { content: 10, expression: 7, structure: 4 }, wordCapLabel: '不足 240 字：内容、表达与结构均减半封顶',
        offTopicCaps: { content: 0, expression: 6, structure: 3 }, offTopicLabel: '离题：内容记 0 分，表达与结构受限', copyOnlyCaps: { content: 0 },
        notes: ['升中关键关口：严防结构助词“的/地/得”与常见同音字失分。']
      }
    },
    中一: {
      grade: '中一', gradeKey: 'S1', tier: 'junior', stage: '关键学习阶段三（KS3）', nature: '校本建议（九品百分制）',
      isOfficial: false, maxTotal: 100, suggestedLength: '350–500 字',
      typicalTasks: '借物抒情、校园写人记事、游记描写。',
      scoringFocus: '立意集中，借具体物象托情；善用通感与对比；消灭初中高频易混词；接入 HKEAA 九品定档比例。',
      dimensions: HK_CHINESE_KS4_DIMENSIONS,
      capping: {
        minWords: 300, wordCaps: { content: 20, expression: 15, structure: 10 }, wordCapLabel: '不足 300 字：内容、表达与结构最高减半',
        offTopicCaps: { content: 8, expression: 12, structure: 8 }, offTopicLabel: '离题：内容最高 8 分（下品中），表达与结构受限', copyOnlyCaps: { content: 0, expression: 3, structure: 2 },
        notes: ['开始以 HKEAA 九品定档与 40:30:20:7:3 百分制结构衡量内容、表达、结构、标点字体与错别字。']
      }
    },
    中二: {
      grade: '中二', gradeKey: 'S2', tier: 'junior', stage: '关键学习阶段三（KS3）', nature: '校本建议（九品百分制）',
      isOfficial: false, maxTotal: 100, suggestedLength: '400–550 字',
      typicalTasks: '叙事抒情、夹叙夹议、说明与校园评论。',
      scoringFocus: '以小见大、情理交融；段间承转自然；避免套路说教；按九品定档严格评核。',
      dimensions: HK_CHINESE_KS4_DIMENSIONS,
      capping: {
        minWords: 350, wordCaps: { content: 20, expression: 15, structure: 10 }, wordCapLabel: '不足 350 字：内容、表达与结构最高减半',
        offTopicCaps: { content: 8, expression: 12, structure: 8 }, offTopicLabel: '离题：内容最高 8 分（下品中），表达与结构受限', copyOnlyCaps: { content: 0, expression: 3, structure: 2 },
        notes: ['注意减少口号式总结，练习用具体画面或细节收束。']
      }
    },
    中三: {
      grade: '中三', gradeKey: 'S3', tier: 'junior', stage: '关键学习阶段三末（KS3 检查点）', nature: '官方 TSA / DSE 衔接',
      isOfficial: true, maxTotal: 100, suggestedLength: '450–600 字',
      typicalTasks: '叙事抒情（如《掌心的温度》）、实用书信、议论短篇。',
      scoringFocus: '白描传神（以形写情）、前伏后应严密、戒除口号说教结尾；全面衔接 HKEAA 九品定档。',
      dimensions: HK_CHINESE_KS4_DIMENSIONS,
      capping: {
        minWords: 400, wordCaps: { content: 20, expression: 15, structure: 10 }, wordCapLabel: '不足 400 字：内容、表达与结构最高减半',
        offTopicCaps: { content: 8, expression: 12, structure: 8 }, offTopicLabel: '离题：内容最高 8 分（下品中），表达与结构受限', copyOnlyCaps: { content: 0, expression: 3, structure: 2 },
        notes: ['中三向高中 DSE 过渡：注重伏笔照应及含蓄留白收束。']
      }
    },
    中四: {
      grade: '中四', gradeKey: 'S4', tier: 's4', stage: '关键学习阶段四（KS4 · HKDSE 卷二内插）', nature: '校本内插（HKDSE 卷二）',
      isOfficial: false, maxTotal: 100, suggestedLength: '一般建议 450–650 字以上（视文体而定）',
      typicalTasks: '记叙抒情、写景托物、议论说理及实用评论/书信写作。',
      scoringFocus: '接入 HKDSE 卷二九品百分制（内容40·表达30·结构20·标字7·错别字3）；中四目标 Level 3–4。',
      dimensions: HK_CHINESE_KS4_DIMENSIONS,
      capping: {
        minWords: 240,
        wordCaps: { content: 16, expression: 12, structure: 8 },
        wordCapLabel: '篇幅过短（不足 240 字）：内容、表达与结构封顶中品下',
        formatPenalty: { dim: 'structure', deduct: 2, label: '特定文体格式（称谓/署名）有缺失：结构扣 2 分' },
        offTopicCaps: { content: 8, expression: 12, structure: 8 },
        offTopicLabel: '离题：内容最高 8 分（下品中），表达与结构受限',
        copyOnlyCaps: { content: 0, expression: 3, structure: 2 },
        notes: ['按 HKDSE 卷二九品百分制评核，中四目标 46–56 分（约 Level 3–4）。']
      }
    },
    中五: {
      grade: '中五', gradeKey: 'S5', tier: 's5', stage: '关键学习阶段四（KS4 · HKDSE 卷二内插）', nature: '校本内插（HKDSE 卷二）',
      isOfficial: false, maxTotal: 100, suggestedLength: '一般建议 500–700 字以上（视文体而定）',
      typicalTasks: '记叙抒情、议论思辨、校园评论、书信与建议书等各类体裁写作。',
      scoringFocus: '统一按 HKDSE 九品百分制评核：重立意深度、语域得体、严防中段略冗与说教结尾；目标 Level 4–5。',
      dimensions: HK_CHINESE_KS4_DIMENSIONS,
      capping: {
        minWords: 260,
        wordCaps: { content: 16, expression: 12, structure: 8 },
        wordCapLabel: '篇幅过短（不足 260 字）：内容、表达与结构封顶中品下',
        formatPenalty: { dim: 'structure', deduct: 2, label: '特定文体格式（称谓/署名）有缺失：结构扣 2 分' },
        offTopicCaps: { content: 8, expression: 12, structure: 8 },
        offTopicLabel: '离题：内容最高 8 分（下品中），表达与结构受限',
        copyOnlyCaps: { content: 0, expression: 3, structure: 2 },
        notes: ['按 HKDSE 卷二九品百分制评核，中五目标 56–63 分（约 Level 4–5）。']
      }
    },
    中六: {
      grade: '中六', gradeKey: 'S6', tier: 's6', stage: 'HKDSE 中文卷二（官方全真）', nature: '官方 HKDSE 卷二框架',
      isOfficial: true, maxTotal: 100, suggestedLength: '实用短评约 300–550 字；长篇命题写作建议 650 字以上',
      typicalTasks: '各类 DSE 中文写作题型（记叙抒情、写景托物、议论说理、校园评论、书信演讲辞等）。',
      scoringFocus: '对标 2026 HKDSE 考评局实卷九品离散尺度换算百分制（满分 100 分）：50–57 达 Level 4、58–63 达 Level 5、64–71 达 Level 5*、72+ 冲 Level 5**。',
      dimensions: HK_CHINESE_KS4_DIMENSIONS,
      capping: {
        minWords: 280,
        wordCaps: { content: 16, expression: 12, structure: 8 },
        wordCapLabel: '篇幅明显过短（不足 280 字）：内容、表达与结构封顶中品下',
        formatPenalty: { dim: 'structure', deduct: 2, label: '特定文体格式（称谓/署名）有缺失：结构扣 2 分' },
        offTopicCaps: { content: 8, expression: 12, structure: 8 },
        offTopicLabel: '离题：内容最高 8 分（下品中），表达与结构受限',
        copyOnlyCaps: { content: 0, expression: 3, structure: 2 },
        notes: [
          '统一按 HKDSE 卷二九品百分制「内容40 · 表达30 · 结构20 · 标字7 · 错别字3 = 100分」评核，不因题材体裁切换分制。',
          '严查刻意苦情套路、中段「略冗」、末句口号说教、粤语口语入文、超界书写、错别字及考生姓名合规要求。',
          '若属长篇记叙/议论建议充实至 650 字以上；实用评论/书信在 300–550 字内正常充分评核。'
        ]
      }
    }
  };

  function getChineseRubricSpec(grade) {
    const zh = resolveZhGrade(grade);
    return HK_CHINESE_RUBRICS_P1_S6[zh] || HK_CHINESE_RUBRICS_P1_S6['中六'];
  }

  function lookupChineseBandDescriptor(dim, score) {
    if (!dim || !dim.bands) return '';
    const s = Math.round(Number(score) || 0);
    if (dim.bands[s] !== undefined) return dim.bands[s];
    const keys = Object.keys(dim.bands);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (k.includes('-')) {
        const [lo, hi] = k.split('-').map(n => parseInt(n, 10));
        if (s >= lo && s <= hi) return dim.bands[k];
      }
    }
    return '';
  }

  function mapChineseDseToLevel(totalScore, isOffTopic) {
    const t = Number(totalScore) || 0;
    if (isOffTopic) return t <= 29 ? 'Level 1（离题封顶）' : 'Level 2（离题封顶）';
    if (t >= 72) return 'Level 5**';
    if (t >= 64) return 'Level 5*';
    if (t >= 58) return 'Level 5';
    if (t >= 50) return 'Level 4';
    if (t >= 41) return 'Level 3';
    if (t >= 30) return 'Level 2';
    if (t >= 17) return 'Level 1';
    return 'Unclassified';
  }

  function buildRubricScoreSchemaHint(subject, grade) {
    const isEn = subject === 'english';
    const spec = isEn ? getEnglishRubricSpec(grade) : getChineseRubricSpec(grade);
    const isZhHundred = !isEn && spec.maxTotal === 100;
    const scoreObj = {};
    spec.dimensions.forEach(d => {
      if (isZhHundred && (d.key === 'content' || d.key === 'expression' || d.key === 'structure')) {
        scoreObj[d.key] = {
          band: '中中（填九品：上上/上中/上下/中上/中中/中下/下上/下中/下下/不入品）',
          score: 0,
          note: `${d.name}(0-${d.max}，对应九品离散分值)得分实证依据`
        };
      } else {
        scoreObj[d.key] = { score: 0, note: `${d.name}(0-${d.max}整数)得分实证依据` };
      }
    });
    const baseFlags = {
      isOffTopic: false,
      isBlank: false,
      isCopyOnly: false,
      missingFormat: false
    };
    if (isEn) {
      baseFlags.hasChinglish = false;
      baseFlags.hasRegisterMismatch = false;
      baseFlags.hasFormulaicLinkers = false;
      baseFlags.hasPromptLifting = false;
    } else {
      baseFlags.hasNameViolation = false;
      baseFlags.hasRedundancy = false;
      baseFlags.hasCantoneseColloquial = false;
      baseFlags.hasSloganEnding = false;
      baseFlags.hasOutOfBounds = false;
    }
    const payload = {
      ...baseFlags,
      rubricScores: scoreObj,
      oneStrength: '基于原文的一条具体优点（若空白/离题/无明显亮点则留空字符串）',
      nextStepGoal: '基于本篇最大短板的一条具体提分目标'
    };
    return JSON.stringify(payload).slice(1, -1);
  }

  function buildChineseRubricPromptBlock(grade, essayPrompt) {
    const spec = getChineseRubricSpec(grade);
    const dimLines = spec.dimensions.map(d => {
      const bandDesc = Object.keys(d.bands).map(k => `${k}分: ${d.bands[k]}`).join('；');
      return `  - ${d.key} (${d.name}, 满分 ${d.max} 分): ${bandDesc}`;
    }).join('\n');
    const ruleLines = (spec.capping && spec.capping.notes ? spec.capping.notes : []).map(n => `  * ${n}`).join('\n');
    const isKs4 = spec.tier === 's4' || spec.tier === 's5' || spec.tier === 's6';
    const isHundred = spec.maxTotal === 100;
    return [
      `【香港中文写作考场评分标准 v2.0 · ${spec.grade} (${spec.gradeKey})｜${spec.nature}｜满分 ${spec.maxTotal} 分】`,
      essayPrompt ? `【本次指定题目/写作要求（逐字拆解题眼严核切题度！）】：${String(essayPrompt).trim()}` : '',
      `适用体裁：${spec.typicalTasks}`,
      `篇幅参考：${spec.suggestedLength}`,
      `评分重点：${spec.scoringFocus}`,
      `【体裁自动识别与隐式评核细则（统一百分制，不区分甲乙部）】：先判定学生作答的真实文体（detectedGenre: narrative 记叙抒情 / descriptive 写景托物 / argumentative 议论思辨 / practical 实用评论书信）：`,
      `  * narrative/descriptive（记叙抒情/写景托物）：重选材真切（严查刻意苦情套路）、动作神态白描、伏笔照应与留白收束（严查末句口号说教）；高中长篇建议 ≥650 字，不足 500 字展开受限。`,
      `  * argumentative（议论思辨）：重立论聚焦、论据多元具体、正反驳论与逻辑严密；高中长篇建议 ≥650 字。`,
      `  * practical（实用评论/书信/演讲辞）：重回应议题要点、建设性对策落地、受众语域得体及标题/称谓/署名格式；300–550 字正常充分评核（不因不足 650 字扣分）。`,
      `评分维度与分值描述（必须逐维对照精确 key 打分，严禁遗漏维度、严禁切换分制）：`,
      dimLines,
      isHundred
        ? [
            `【HKEAA 九品定档离散分值表（中一–中六三大核心维先定品第 band，再落离散分 score，严禁随手给漂移分！）】：`,
            `  - 上品上(上上)：内容 36 · 表达 27 · 结构 18（极罕见顶尖佳作）`,
            `  - 上品中(上中)：内容 32 · 表达 24 · 结构 16`,
            `  - 上品下(上下)：内容 28 · 表达 21 · 结构 14`,
            `  - 中上品(中上)：内容 24 · 表达 18 · 结构 12（实卷 5 / 5* 最常见核心档！）`,
            `  - 中品中(中中)：内容 20 · 表达 15 · 结构 10（实卷 Level 4 最常见核心档！）`,
            `  - 中品下(中下)：内容 16 · 表达 12 · 结构 8（实卷 Level 3 核心档）`,
            `  - 中下品(下上)：内容 12 · 表达 9 · 结构 6；下品中(下中)：8 / 6 / 4；下品下(下下)：4 / 3 / 2；不入品：0`
          ].join('\n')
        : '',
      isKs4
        ? [
            `【2026 HKDSE 实卷标杆刻度与等级锚定（严禁评分偏高！以下仅为刻度参照，严禁引用范卷内容）】：`,
            `  - Level 3（41–49/100）：基本切题但立意平泛、中下/中中为主（内容 16–20、表达 12–15、结构 8–10）。`,
            `  - Level 4（50–57/100，实卷刻度）：叙事完整有波折但含常见套路/略平/偶有说教或错字（内容 20–24、表达 15–18、结构 10–12、标字 3–4、错字 0–2）。`,
            `  - Level 5（58–63/100，实卷刻度）：审题准确、立意稳健或对策可行、字迹端正少硬伤（内容 24、表达 18、结构 12、标字 4–5、错字 1–2）。`,
            `  - Level 5*（64–71/100，实卷刻度）：选材真切有画面意象、伏笔照应自然、文笔凝练，即使偶有微段「略冗」或 1–2 错字（内容 24–28、表达 18–21、结构 12–14、标字 5–6、错字 2–3）。`,
            `  - Level 5**（72+/100，极罕见）：立意独到深邃、辞章高度凝练、章法浑成且几乎零错字（内容 ≥28、表达 ≥21、结构 ≥14），考场极罕见超过 76 分！`,
            `  - 硬性风控：严禁给普通习作打 70+！内容低于中品下(≤16)时，表达与结构不得脱离内容给上品高分！`
          ].join('\n')
        : `【考场真实宽紧度要求（严禁评分偏高！）】：严格按【${spec.grade}】学段校本标尺评核——普通合格 55–64%、中上 65–74%、良好 75–84%、优秀 85%+（仅授予细节饱满、结构稳健且几乎零硬伤之作）；凡欠字、流水账、离题或错字偏多须据实降档。`,
      `【香港考场专项规则】：`,
      `  1) 错别字与繁简规范：规范简体字与规范繁体字均予接受不扣分！仅对真实错字、别字、拼音代字、繁简误转换（如「头发→頭發」「以后→以候」）计入 typos 并按实检数量锁定错别字分（0错=3、1–2错=2、3–4错=1、5+错=0）。`,
      `  2) 粤语口语入文分离：非人物对话中误用粤语口语（如「佢」「嘅」「咗」「唔」）及语病搭配不当，计入「表达」扣分并置 hasCantoneseColloquial=true，切勿混入错别字扣分。`,
      `  3) 标点字体(7分)双子项：标点与分段规范(4分) + 卷面字迹/涂改/边界合规(3分)；若实拍手写稿有文字明显超出答卷边界置 hasOutOfBounds=true；若仅收到纯文本未附手写照片，标字仅按标点与分段如实评定，严禁虚夸“字迹清秀”。`,
      `  4) 末句说教与略冗：末段突转口号式说教置 hasSloganEnding=true；中段重复拖沓置 hasRedundancy=true；明显属应用/书信且缺称谓署名置 missingFormat=true；自写考生真实姓名置 hasNameViolation=true。`,
      ruleLines ? `补充备注：\n${ruleLines}` : '',
      `【先查错、再定品、后给分推理链】：严格按 JSON 顺序先逐字转录 fullText → 识别体裁 detectedGenre → 拆解题眼核查 promptAudit → 实检 typos 与 defects（全部短板）→ 最后才对照九品锚点逐维落分 rubricScores！`
    ].filter(Boolean).join('\n');
  }

  /**
   * 确定性执行香港中文写作（v2.0：P1–S6 统一架构 + 中一–中六九品定档 + 隐式体裁字数标尺 + 跨维防倒挂）
   */
  function evaluateChineseEssayRubric({
    grade,
    fullText = '',
    title = '',
    detectedGenre = '',
    wordCount = 0,
    sentenceCount = 0,
    rawScores = {},
    rawBands = {},
    rawNotes = {},
    radar = [],
    isOffTopic = false,
    isBlank = false,
    isCopyOnly = false,
    missingFormat = false,
    hasNameViolation = false,
    hasRedundancy = false,
    hasCantoneseColloquial = false,
    hasSloganEnding = false,
    hasOutOfBounds = false,
    hasHandwritingImage = true,
    typoCount = 0
  }) {
    const normRaw = {};
    const normBands = Object.assign({}, rawBands || {});
    if (rawScores && typeof rawScores === 'object') {
      Object.keys(rawScores).forEach(k => {
        const v = rawScores[k];
        if (v && typeof v === 'object') {
          if (v.band && !normBands[k]) normBands[k] = String(v.band);
          const num = Number(v.score);
          if (v.score !== null && v.score !== undefined && v.score !== '' && !Number.isNaN(num)) normRaw[k] = num;
        } else if (v !== null && v !== undefined && v !== '' && !Number.isNaN(Number(v))) {
          normRaw[k] = Number(v);
        }
      });
    }
    const spec = getChineseRubricSpec(grade);
    const wc = Math.max(0, Number(wordCount) || 0);
    const tc = Math.max(0, Number(typoCount) || 0);
    const cappingAlerts = [];
    const scores = {};
    const isKs4 = spec.tier === 's4' || spec.tier === 's5' || spec.tier === 's6';
    const isHundred = spec.maxTotal === 100;
    const genre = resolveChineseGenre(detectedGenre, fullText, title);

    const aliasMap = {
      content: ['content', '内容'],
      expression: ['expression', 'language', '表达'],
      structure: ['structure', 'organisation', '结构', '组织'],
      mechanics: ['mechanics', '标字', '标点字体', '标点字面', '写字'],
      typos: ['typos', '错别字', '字词正误']
    };

    const providedRatios = [];
    spec.dimensions.forEach(dim => {
      if (dim.key === 'typos') return;
      let foundVal;
      let foundBand = '';
      (aliasMap[dim.key] || [dim.key]).some(k => {
        if (normBands[k] && !foundBand) foundBand = normBands[k];
        if (normRaw[k] !== undefined) {
          foundVal = normRaw[k];
          return true;
        }
        return false;
      });
      if (isHundred && (dim.key === 'content' || dim.key === 'expression' || dim.key === 'structure') && foundBand) {
        const resolved = resolveChineseNineBand(dim.key, foundBand, foundVal, dim.max);
        providedRatios.push(Math.max(0, Math.min(1, resolved.score / Math.max(1, dim.max))));
      } else if (foundVal !== undefined && Number.isFinite(Number(foundVal))) {
        providedRatios.push(Math.max(0, Math.min(1, Number(foundVal) / Math.max(1, dim.max))));
      }
    });
    const conservativeRatio = providedRatios.length
      ? Math.max(0, Math.min(0.85, (providedRatios.reduce((a, b) => a + b, 0) / providedRatios.length) * 0.92))
      : (Array.isArray(radar) && radar.length
          ? Math.max(0, Math.min(0.68, (radar.reduce((s, r) => s + (Number.isFinite(Number(r && r.score)) ? Number(r.score) : 45), 0) / radar.length) / 100))
          : 0.45);

    spec.dimensions.forEach(dim => {
      let foundVal;
      let foundBand = '';
      (aliasMap[dim.key] || [dim.key]).some(k => {
        if (normBands[k] && !foundBand) foundBand = normBands[k];
        if (normRaw[k] !== undefined) {
          foundVal = normRaw[k];
          return true;
        }
        return false;
      });

      let val;
      if (dim.key === 'typos') {
        const detTypoScore = dim.max === 3
          ? (tc === 0 ? 3 : (tc <= 2 ? 2 : (tc <= 4 ? 1 : 0)))
          : (tc <= 1 ? dim.max : (tc <= 3 ? Math.max(0, dim.max - 1) : 0));
        val = (foundVal !== undefined && Number.isFinite(Number(foundVal)))
          ? Math.min(Math.round(Number(foundVal)), detTypoScore)
          : detTypoScore;
      } else if (isHundred && (dim.key === 'content' || dim.key === 'expression' || dim.key === 'structure')) {
        if (foundBand || (foundVal !== undefined && Number.isFinite(Number(foundVal)))) {
          const bandRes = resolveChineseNineBand(dim.key, foundBand, foundVal, dim.max);
          // 若 AI 同时给了品第与分数，取两者较保守值防虚高
          if (foundBand && foundVal !== undefined && Number.isFinite(Number(foundVal))) {
            const numSnapped = resolveChineseNineBand(dim.key, '', foundVal, dim.max).score;
            val = Math.min(bandRes.score, numSnapped);
          } else {
            val = bandRes.score;
          }
        } else {
          val = resolveChineseNineBand(dim.key, '', Math.round(dim.max * conservativeRatio), dim.max).score;
        }
      } else if (foundVal !== undefined && Number.isFinite(Number(foundVal))) {
        val = Math.round(Number(foundVal));
      } else {
        val = Math.round(dim.max * conservativeRatio);
      }
      val = Math.max(0, Math.min(dim.max, val));
      scores[dim.key] = { raw: val, final: val, capped: false, reasons: [] };
    });

    const snapCapVal = (dimKey, capVal) => {
      if (!isHundred) return capVal;
      const step = dimKey === 'content' ? 4 : (dimKey === 'expression' ? 3 : (dimKey === 'structure' ? 2 : 1));
      if (step <= 1 || capVal <= 0) return Math.max(0, capVal);
      return Math.floor(capVal / step) * step;
    };

    const applyCap = (dimKey, capVal, reason) => {
      const targetCap = snapCapVal(dimKey, capVal);
      if (scores[dimKey] && scores[dimKey].final > targetCap) {
        scores[dimKey].final = targetCap;
        scores[dimKey].capped = true;
        if (reason && !scores[dimKey].reasons.includes(reason)) {
          scores[dimKey].reasons.push(reason);
        }
      }
    };

    const blankDetected = Boolean(isBlank) || wc === 0;
    if (blankDetected) {
      spec.dimensions.forEach(dim => {
        scores[dim.key].final = 0;
        scores[dim.key].capped = true;
        scores[dim.key].reasons.push('空白卷评为 U');
      });
      cappingAlerts.push('空白卷评为 U（0 分）');
    } else {
      if (isCopyOnly) {
        const copyCaps = (spec.capping && spec.capping.copyOnlyCaps) || { content: 0 };
        Object.keys(copyCaps).forEach(k => applyCap(k, copyCaps[k], '仅抄写题目'));
        if (scores.expression) applyCap('expression', Math.max(0, Math.floor(spec.dimensions.find(d => d.key === 'expression').max * 0.2)), '仅抄写题目');
        if (scores.structure) applyCap('structure', Math.max(0, Math.floor(spec.dimensions.find(d => d.key === 'structure').max * 0.15)), '仅抄写题目');
        cappingAlerts.push('仅抄写题目或提示语：内容记 0 分且表达与结构大幅封顶');
      }

      if (isOffTopic && spec.capping && spec.capping.offTopicCaps) {
        Object.keys(spec.capping.offTopicCaps).forEach(k => {
          applyCap(k, spec.capping.offTopicCaps[k], '触发离题封顶');
        });
        cappingAlerts.push(spec.capping.offTopicLabel || '触发离题封顶规则');
      }

      // 体裁自适应阶梯字数约束（统一百分制，不误伤实用评论类短篇）
      const cap = spec.capping || {};
      if (isKs4) {
        if (wc < 50) {
          applyCap('content', 4, `未成篇极短残句（仅 ${wc} 字）`);
          applyCap('expression', 3, `未成篇极短残句（仅 ${wc} 字）`);
          applyCap('structure', 2, `未成篇极短残句（仅 ${wc} 字）`);
          applyCap('mechanics', 1, `未成篇极短残句（仅 ${wc} 字）`);
          applyCap('typos', 1, `未成篇不授错别字满分（仅 ${wc} 字）`);
          cappingAlerts.push(`未成篇极短残句（仅 ${wc} 字）：各维度封顶下品下（Unclassified）`);
        } else if (wc < 100) {
          applyCap('content', 8, `极短篇幅（仅 ${wc} 字）`);
          applyCap('expression', 6, `极短篇幅（仅 ${wc} 字）`);
          applyCap('structure', 4, `极短篇幅（仅 ${wc} 字）`);
          applyCap('mechanics', 2, `极短篇幅（仅 ${wc} 字）`);
          applyCap('typos', 2, `极短篇幅不授错别字满分（仅 ${wc} 字）`);
          cappingAlerts.push(`篇幅严重不足（仅 ${wc} 字，远低于成篇底线）：各项大幅封顶`);
        } else if (wc < 180) {
          applyCap('content', 12, `篇幅过短（仅 ${wc} 字）`);
          applyCap('expression', 9, `篇幅过短（仅 ${wc} 字）`);
          applyCap('structure', 6, `篇幅过短（仅 ${wc} 字）`);
          applyCap('mechanics', 3, `极短篇幅（仅 ${wc} 字）`);
          cappingAlerts.push(`篇幅严重偏短（仅 ${wc} 字）：内容、表达与结构严格封顶`);
        } else if (cap.wordCaps && cap.minWords > 0 && wc < cap.minWords) {
          Object.keys(cap.wordCaps).forEach(k => {
            applyCap(k, cap.wordCaps[k], `实际 ${wc} 字 < ${cap.minWords} 字门槛`);
          });
          cappingAlerts.push(`${cap.wordCapLabel}（当前 ${wc} 字）`);
        } else if (genre.isLongForm && wc < 500) {
          applyCap('content', 24, `${genre.label}长篇篇幅偏单薄（${wc} 字 < 500 字）`);
          applyCap('structure', 12, `${genre.label}长篇篇幅偏单薄（${wc} 字 < 500 字）`);
          cappingAlerts.push(`${genre.label}类篇幅偏单薄（当前 ${wc} 字，考场长篇建议 650 字以上）：内容与结构不入上品`);
        } else if (genre.isLongForm && spec.gradeKey === 'S6' && wc < 650) {
          applyCap('content', 28, `略低于中六长篇 650 字考场底线（当前 ${wc} 字）`);
          cappingAlerts.push(`篇幅提醒：当前 ${wc} 字略低于 DSE 长篇命题写作 650 字底线，建议充实细节与论据`);
        } else if (!genre.isLongForm && wc > 600) {
          cappingAlerts.push(`控字提醒：当前 ${wc} 字，若用于考场实用评论/书信须留意 550 字上限并精炼篇幅`);
        }
      } else if (cap.wordCaps && cap.minWords > 0 && wc < cap.minWords) {
        if (wc < Math.max(15, Math.round(cap.minWords * 0.45))) {
          spec.dimensions.forEach(d => {
            if (d.key === 'content') applyCap(d.key, Math.max(1, Math.round(d.max * 0.25)), `极短篇幅（${wc} 字）`);
            if (d.key === 'expression') applyCap(d.key, Math.max(1, Math.round(d.max * 0.3)), `极短篇幅（${wc} 字）`);
            if (d.key === 'structure') applyCap(d.key, Math.max(0, Math.round(d.max * 0.3)), `极短篇幅（${wc} 字）`);
          });
          cappingAlerts.push(`篇幅严重不足（仅 ${wc} 字，远低于 ${cap.minWords} 字门槛）：内容、表达与结构大幅封顶`);
        } else {
          Object.keys(cap.wordCaps).forEach(k => {
            applyCap(k, cap.wordCaps[k], `实际 ${wc} 字 < ${cap.minWords} 字门槛`);
          });
          cappingAlerts.push(`${cap.wordCapLabel}（当前 ${wc} 字）`);
        }
      }

      // 错别字确定性锁定 + 高错率联动压顶
      const typoDim = spec.dimensions.find(d => d.key === 'typos');
      if (typoDim && scores.typos) {
        const maxAllowedTypoScore = typoDim.max === 3
          ? (tc === 0 ? 3 : (tc <= 2 ? 2 : (tc <= 4 ? 1 : 0)))
          : (tc <= 1 ? typoDim.max : (tc <= 3 ? Math.max(0, typoDim.max - 1) : 0));
        if (scores.typos.final > maxAllowedTypoScore) {
          applyCap('typos', maxAllowedTypoScore, `实检 ${tc} 处错别字按规扣分`);
        }
      }
      const errRate = wc > 0 ? tc / wc : 0;
      const exprDim = spec.dimensions.find(d => d.key === 'expression');
      const structDim = spec.dimensions.find(d => d.key === 'structure');
      const contentDim = spec.dimensions.find(d => d.key === 'content');
      if (exprDim && scores.expression) {
        if (tc >= 8 || (tc >= 5 && errRate >= 0.035)) {
          applyCap('expression', Math.round(exprDim.max * 0.6), `错别字/病句偏多（${tc} 处）限制表达上限`);
        } else if (tc >= 5 || (tc >= 4 && errRate >= 0.025)) {
          applyCap('expression', Math.round(exprDim.max * 0.7), `错别字较多（${tc} 处）影响表达档次`);
        }
      }
      const mechDim = spec.dimensions.find(d => d.key === 'mechanics');
      if (mechDim && scores.mechanics && tc >= 5) {
        applyCap('mechanics', Math.max(1, mechDim.max - 2), `较多错别字/规范失误（${tc} 处）`);
      }

      // 粤语口语入文（仅扣表达，不混扣错别字）
      if (hasCantoneseColloquial && exprDim && scores.expression && scores.expression.final > 0) {
        const deduct = isHundred ? 3 : 1;
        scores.expression.final = Math.max(0, scores.expression.final - deduct);
        scores.expression.capped = true;
        scores.expression.reasons.push('非对话处夹杂粤语口语入文');
        cappingAlerts.push('书面语规范提醒：非对话处出现粤语口语入文，已于「表达」维度扣分（不重复计入错别字）');
      }

      // 末句空泛口号说教（高中表达上限锁死在 21/30 上品下）
      if (hasSloganEnding) {
        if (isKs4 && scores.expression && scores.expression.final > 21) {
          applyCap('expression', 21, '末句口号说教限制表达入上品中');
        }
        cappingAlerts.push('结尾诊断提醒：末句滑向口号式说教，建议改用具体物象或留白收束以拔高表达档次');
      }

      if (missingFormat && cap.formatPenalty) {
        const fp = cap.formatPenalty;
        if (scores[fp.dim] && scores[fp.dim].final > 0) {
          scores[fp.dim].final = Math.max(0, scores[fp.dim].final - fp.deduct);
          scores[fp.dim].capped = true;
          scores[fp.dim].reasons.push('文体格式有缺失');
        }
        cappingAlerts.push(fp.label);
      }

      if (hasOutOfBounds && mechDim && scores.mechanics) {
        if (scores.mechanics.final > 0) {
          scores.mechanics.final = Math.max(0, scores.mechanics.final - 1);
          scores.mechanics.capped = true;
          scores.mechanics.reasons.push('书写超出答卷边界');
        }
        cappingAlerts.push('考场边界警告：写于答卷边界以外之文字在正式考场将不予评阅，已扣减卷面标字分');
      }

      if (hasNameViolation) {
        cappingAlerts.push('考生姓名规范提醒：不可自写考生真实姓名，须依题中指定或考评局规定名字作答');
      }
      if (hasRedundancy) {
        if (isKs4 && scores.structure && scores.structure.final > 14) {
          applyCap('structure', 14, '中段略冗限制结构上限');
        }
        cappingAlerts.push('考官批注提示「略冗」：中段部分叙事或抒情略显重复，精简后可提升结构与表达分');
      }

      // 跨维度防倒挂联动（「以内容定基调」：内容低档时表达与结构不得脱离内容拿高分）
      if (contentDim && scores.content && !isOffTopic && !isCopyOnly) {
        const cRatio = scores.content.final / Math.max(1, contentDim.max);
        if (cRatio <= 0.35) {
          if (exprDim) applyCap('expression', Math.round(exprDim.max * 0.5), '内容处于下/中下品，触发以内容定基调联动封顶');
          if (structDim) applyCap('structure', Math.round(structDim.max * 0.5), '内容处于下/中下品，触发以内容定基调联动封顶');
          cappingAlerts.push('跨维防倒挂规则：内容偏低（中下品或以下），表达与结构同步封顶至中品中');
        } else if (cRatio <= 0.45) {
          if (exprDim) applyCap('expression', Math.round(exprDim.max * 0.6), '内容处于中品下，表达上限联动约束');
          if (structDim) applyCap('structure', Math.round(structDim.max * 0.6), '内容处于中品下，结构上限联动约束');
        }
      }
    }

    const dimensions = spec.dimensions.map(dim => {
      const st = scores[dim.key];
      const descriptor = lookupChineseBandDescriptor(dim, st.final);
      let bandLabel = '';
      if (dim.key === 'typos') {
        bandLabel = blankDetected ? '空白' : (tc === 0 ? '零错字' : `${tc} 处错`);
      } else if (dim.key === 'mechanics') {
        const r = st.final / Math.max(1, dim.max);
        bandLabel = blankDetected ? '空白' : (r >= 0.8 ? '上品' : (r >= 0.55 ? '中上品' : (r >= 0.3 ? '中品' : '下品')));
      } else {
        bandLabel = resolveChineseNineBand(dim.key, '', st.final, dim.max).bandLabel;
      }
      const customNote = String(rawNotes[dim.key] || '').trim();
      const textOnlyHint = (dim.key === 'mechanics' && !hasHandwritingImage && !blankDetected && !customNote.includes('未附手写'))
        ? '（未附手写卷面照片，本项仅据标点与分段评定）'
        : '';
      const capSuffix = st.capped && st.reasons.length ? `（已触发：${st.reasons.join('；')}）` : '';
      return {
        key: dim.key,
        name: dim.name,
        score: st.final,
        rawScore: st.raw,
        max: dim.max,
        bandLabel,
        capped: st.capped,
        descriptor,
        note: (customNote || descriptor) + textOnlyHint + capSuffix
      };
    });

    const totalScore = dimensions.reduce((sum, d) => sum + d.score, 0);
    const maxTotal = spec.maxTotal;
    const percentage = maxTotal > 0 ? Math.round((totalScore / maxTotal) * 100) : 0;
    const isBlankU = blankDetected;
    const dseLevel = isKs4 ? mapChineseDseToLevel(totalScore, isOffTopic) : '';
    const schoolBand = !isKs4 && !isBlankU ? mapChineseSchoolBand(percentage) : '';

    let scoreSummary = '';
    let levelBadge = '';
    if (isBlankU) {
      scoreSummary = 'U (空白卷)';
      levelBadge = `${spec.gradeKey} · U (空白卷 0/${maxTotal})`;
    } else if (isKs4) {
      scoreSummary = `${totalScore}/${maxTotal} · ${dseLevel}`;
      levelBadge = `${spec.gradeKey} · ${totalScore}/${maxTotal} 分 · 预估 ${dseLevel}`;
    } else {
      scoreSummary = `${totalScore}/${maxTotal} 分 (${percentage}%)`;
      const capTag = cappingAlerts.length ? ' · 已触发提示' : '';
      levelBadge = `${spec.gradeKey} · ${schoolBand} · ${totalScore}/${maxTotal} 分（${percentage}%${capTag}）`;
    }

    const warnCutoff = isKs4 ? 55 : 60;
    const radarList = dimensions.map(d => {
      const sc = isBlankU ? 0 : Math.max(0, Math.min(100, Math.round((d.score / Math.max(1, d.max)) * 100)));
      const g = sc >= 85 ? 'A' : sc >= 70 ? 'B' : sc >= 55 ? 'C' : 'D';
      const isTypoWarn = d.key === 'typos' && d.score <= 1;
      return {
        name: d.name,
        grade: g,
        score: sc,
        warn: isBlankU || Boolean(d.capped) || isTypoWarn || sc < warnCutoff
      };
    });

    return {
      spec,
      genre,
      dimensions,
      totalScore,
      maxTotal,
      percentage,
      wordCount: wc,
      sentenceCount,
      isBlankU,
      isOffTopic: Boolean(isOffTopic),
      isCopyOnly: Boolean(isCopyOnly),
      hasNameViolation: Boolean(hasNameViolation),
      hasRedundancy: Boolean(hasRedundancy),
      hasCantoneseColloquial: Boolean(hasCantoneseColloquial),
      hasSloganEnding: Boolean(hasSloganEnding),
      hasOutOfBounds: Boolean(hasOutOfBounds),
      dseLevel,
      schoolBand,
      scoreSummary,
      levelBadge,
      cappingAlerts,
      radar: radarList
    };
  }

  /* ==================== 香港学校英文写作评分标准 P1–S6（v2.0：HKDSE 逐分八档 + 隐式文体识别 + 错误分级 + 香港考场防虚高） ==================== */
  const ENGLISH_GENRE_PROFILES = {
    argumentative: {
      key: 'argumentative',
      label: '议论文 (Argumentative)',
      isExtended: true,
      expectedRegister: 'formal',
      needsFormat: false,
      focus: '立场鲜明平衡、论据具体多元、有效回应反方观点、正式客观学术语域（忌口语缩略与情绪化表达）。'
    },
    article: {
      key: 'article',
      label: '专栏/杂志文章 (Article)',
      isExtended: true,
      expectedRegister: 'semi-formal',
      needsFormat: false,
      focus: '具备吸引读者的标题与引人入胜的开篇、半正式生动语域、清晰受众互动与具体生活/社会例证。'
    },
    story: {
      key: 'story',
      label: '记叙故事 (Story/Narrative)',
      isExtended: true,
      expectedRegister: 'narrative',
      needsFormat: false,
      focus: '起承转合清晰、人物动作神态与感官描写具体、过去叙事时态一致准确、结尾点题自然有余韵。'
    },
    formal_letter: {
      key: 'formal_letter',
      label: '正式书信 (Formal Letter)',
      isExtended: false,
      expectedRegister: 'formal',
      needsFormat: true,
      focus: '完整称谓与落款（Dear Sir/Madam… Yours faithfully / Dear Mr… Yours sincerely）、开篇明示写信目的、礼貌正式语域、要点与诉求具体。'
    },
    proposal_report: {
      key: 'proposal_report',
      label: '建议书/报告 (Proposal/Report)',
      isExtended: false,
      expectedRegister: 'formal',
      needsFormat: true,
      focus: '具备标题与清晰小标题（如 Introduction / Recommendations / Conclusion）、客观正式语域、建议具体可落地并说明可行性或成效。'
    },
    speech: {
      key: 'speech',
      label: '演讲稿 (Speech)',
      isExtended: false,
      expectedRegister: 'semi-formal',
      needsFormat: true,
      focus: '开场听众称呼（如 Good morning, Principal, teachers and fellow students）、互动设问与劝导感染力、结尾致谢（Thank you for listening）。'
    },
    informal_letter_email: {
      key: 'informal_letter_email',
      label: '非正式书信/电邮/日记 (Email/Diary)',
      isExtended: false,
      expectedRegister: 'informal',
      needsFormat: true,
      focus: '称呼、自然寒暄、亲切得体的非正式语域及恰当落款/日期；切忌生硬套用正式公文语域。'
    },
    guided_short: {
      key: 'guided_short',
      label: '看图写话/引导短文 (Guided Writing)',
      isExtended: false,
      expectedRegister: 'neutral',
      needsFormat: false,
      focus: '紧扣图意与题目提示、句子完整可理解、基本时态一致与常见词拼写规范。'
    }
  };

  function resolveEnglishGenre(declaredGenre, fullText, title, gradeKey) {
    const raw = String(declaredGenre || '').trim().toLowerCase();
    if (raw) {
      if (raw.includes('proposal') || raw.includes('report') || raw.includes('建议书') || raw.includes('报告')) return ENGLISH_GENRE_PROFILES.proposal_report;
      if (raw.includes('informal') || raw.includes('email') || raw.includes('diary') || raw.includes('电邮') || raw.includes('日记') || raw.includes('非正式')) return ENGLISH_GENRE_PROFILES.informal_letter_email;
      if (raw.includes('formal_letter') || raw.includes('formal letter') || raw.includes('letter to the editor') || raw.includes('正式书信') || raw.includes('投诉信')) return ENGLISH_GENRE_PROFILES.formal_letter;
      if (raw.includes('speech') || raw.includes('演讲')) return ENGLISH_GENRE_PROFILES.speech;
      if (raw.includes('argument') || raw.includes('essay') || raw.includes('议论')) return ENGLISH_GENRE_PROFILES.argumentative;
      if (raw.includes('article') || raw.includes('blog') || raw.includes('专栏') || raw.includes('文章')) return ENGLISH_GENRE_PROFILES.article;
      if (raw.includes('story') || raw.includes('narrat') || raw.includes('故事') || raw.includes('记叙')) return ENGLISH_GENRE_PROFILES.story;
      if (raw.includes('guided') || raw.includes('picture') || raw.includes('看图') || raw.includes('引导')) return ENGLISH_GENRE_PROFILES.guided_short;
    }
    const text = `${String(title || '')}\n${String(fullText || '')}`;
    const lower = text.toLowerCase();
    if (/\b(good morning|good afternoon|fellow students|thank you for listening|speech)\b/i.test(lower)) {
      return ENGLISH_GENRE_PROFILES.speech;
    }
    if (/\b(proposal|report on|executive summary|recommendations|survey findings)\b/i.test(lower)) {
      return ENGLISH_GENRE_PROFILES.proposal_report;
    }
    if (/\b(dear editor|dear sir|dear madam|yours faithfully|yours sincerely|letter to the editor|i am writing to express my concern|i am writing to complain)\b/i.test(lower)) {
      return ENGLISH_GENRE_PROFILES.formal_letter;
    }
    if (/\b(dear\s+[a-z]+,|email|diary|best wishes,|love,|yours,|how are you\?|how have you been|looking forward to hear)/i.test(lower)) {
      return ENGLISH_GENRE_PROFILES.informal_letter_email;
    }
    if (/\b(should\s+.+\?|agree or disagree|on one hand|on the other hand|drawbacks|advantages|disadvantages|educators|policymakers|government should|in conclusion,\s+.*should)\b/i.test(lower)) {
      return ENGLISH_GENRE_PROFILES.argumentative;
    }
    if (/\b(article|blog|readers|have you ever wondered)\b/i.test(lower)) {
      return ENGLISH_GENRE_PROFILES.article;
    }
    if (gradeKey === 'P1' || gradeKey === 'P2' || gradeKey === 'P3') {
      return ENGLISH_GENRE_PROFILES.guided_short;
    }
    if (/\b(last\s+(sunday|friday|saturday|week|month|year)|yesterday|once upon a time|suddenly|one day)\b/i.test(lower)) {
      return ENGLISH_GENRE_PROFILES.story;
    }
    if (gradeKey === 'S4' || gradeKey === 'S5' || gradeKey === 'S6') {
      return ENGLISH_GENRE_PROFILES.argumentative;
    }
    return ENGLISH_GENRE_PROFILES.story;
  }

  function mapEnglishSchoolBand(percentage) {
    const p = Number(percentage) || 0;
    if (p >= 85) return '优秀';
    if (p >= 75) return '良好';
    if (p >= 65) return '中上';
    if (p >= 55) return '合格';
    return '待加强';
  }

  function mapEnglishLpfLevel(gradeKey, percentage, isBlankU) {
    if (isBlankU) return 'LPF 未达级';
    const p = Number(percentage) || 0;
    const ranges = {
      P1: [1, 2], P2: [1, 3], P3: [2, 3],
      P4: [2, 4], P5: [3, 5], P6: [3, 5],
      S1: [4, 6], S2: [4, 6], S3: [4, 7],
      S4: [5, 7], S5: [5, 8], S6: [5, 8]
    };
    const [lo, hi] = ranges[gradeKey] || [4, 7];
    if (p >= 85) return `LPF Level ${hi}`;
    if (p >= 68) return `LPF Level ${Math.min(hi, Math.max(lo, Math.round((lo + hi) / 2)))}`;
    if (p >= 50) return `LPF Level ${lo}`;
    return `LPF Level ${Math.max(1, lo - 1)}`;
  }

  function resolveEnglishDimBandLabel(dim, score, isBlankU) {
    if (isBlankU) return '空白';
    const s = Math.round(Number(score) || 0);
    if (dim.max === 7) {
      const map7 = { 7: '顶尖', 6: '优异', 5: '良好', 4: '稳健', 3: '尚可', 2: '偏弱', 1: '薄弱', 0: '不入档' };
      return map7[Math.max(0, Math.min(7, s))] || '尚可';
    }
    const r = dim.max > 0 ? s / dim.max : 0;
    if (s <= 0) return '不入档';
    if (r >= 0.85) return '优秀';
    if (r >= 0.68) return '良好';
    if (r >= 0.5) return '合格';
    return '待强';
  }

  function classifyEnglishErrors(typosList, fallbackCount) {
    const list = Array.isArray(typosList) ? typosList : [];
    if (!list.length) {
      const n = Math.max(0, Number(fallbackCount) || 0);
      return {
        total: n,
        majorCount: Math.ceil(n * 0.5),
        minorCount: Math.floor(n * 0.5),
        grammarCount: n,
        spellingCount: 0,
        punctuationCount: 0,
        collocationCount: 0,
        registerCount: 0,
        mechCount: 0,
        chinglishHit: false
      };
    }
    let majorCount = 0;
    let minorCount = 0;
    let grammarCount = 0;
    let spellingCount = 0;
    let punctuationCount = 0;
    let collocationCount = 0;
    let registerCount = 0;
    let chinglishHit = false;

    list.forEach(t => {
      if (!t) return;
      const rawCat = String(t.category || '').trim().toLowerCase();
      const rawSev = String(t.severity || '').trim().toLowerCase();
      const reason = String(t.reason || '').toLowerCase();
      const wrong = String(t.wrong || '').toLowerCase();

      let cat = '';
      if (['grammar', 'spelling', 'collocation', 'punctuation', 'register'].includes(rawCat)) {
        cat = rawCat;
      } else if (/(拼写|漏掉字母|spelling|大小写|capital)/i.test(reason)) {
        cat = 'spelling';
      } else if (/(标点|逗号|句号|punctuation|comma|apostrophe|所有格)/i.test(reason)) {
        cat = 'punctuation';
      } else if (/(语域|口语|缩略|register|informal|tone)/i.test(reason)) {
        cat = 'register';
      } else if (/(搭配|介词|collocation|重复连用|不可加|多余)/i.test(reason)) {
        cat = 'collocation';
      } else {
        cat = 'grammar';
      }

      if (cat === 'spelling') spellingCount += 1;
      else if (cat === 'punctuation') punctuationCount += 1;
      else if (cat === 'register') registerCount += 1;
      else if (cat === 'collocation') collocationCount += 1;
      else grammarCount += 1;

      if (/(although.*but|because.*so|return back|there have|very like|lack of|despite.*从句|中式|港式|chinglish)/i.test(`${wrong} ${reason}`)) {
        chinglishHit = true;
      }

      let isMajor = false;
      if (rawSev === 'major') isMajor = true;
      else if (rawSev === 'minor') isMajor = false;
      else {
        isMajor = cat === 'grammar'
          || /(从句|时态|主谓|谓语|祈使句|不定式|不规则动词|不可数|although|because|despite|deprive|lack|run-on|fragment|tense)/i.test(reason);
      }
      if (isMajor) majorCount += 1;
      else minorCount += 1;
    });

    return {
      total: list.length,
      majorCount,
      minorCount,
      grammarCount,
      spellingCount,
      punctuationCount,
      collocationCount,
      registerCount,
      mechCount: spellingCount + punctuationCount,
      chinglishHit
    };
  }

  const KS4_DSE_DIMENSIONS = [
    {
      key: 'content',
      name: '内容 Content',
      max: 7,
      bands: {
        7: '任务圆满达成，全部要点高度切题并充分展开，论据/细节精准有力，语气与读者意识极佳，持续展现独立洞察或创意（考场极罕见）',
        6: '全面回应题目要求，要点充实且多数配有恰当细节或例证，想法发展深入，读者与语域意识准确，偶见巧思',
        5: '清楚切题并覆盖主要要求，多数要点有合理解释与支持细节，但深层思辨或反面回应略欠火候',
        4: '大致切题并回应基本要求，包含若干支持细节，但发展偏平面常规，个别要点略显简略或泛泛',
        3: '仅部分回应题目要求，要点偏少或细节单薄，想法停留于表面陈述，偶有偏离焦点',
        2: '仅少量相关内容，想法简单零散、缺乏展开，或明显依赖照搬题干凑词',
        1: '仅有零星勉强相关的只言片语，几乎未展开',
        0: '离题、仅抄题目或无法理解'
      }
    },
    {
      key: 'language',
      name: '语言 Language',
      max: 7,
      bands: {
        7: '句型高度多样且娴熟运用复杂结构；语法、拼写与标点近乎零失误；词汇精准地道能传达细微差异；语气文体自然契合近母语水准',
        6: '句型多样且准确，能有效驾驭复杂句；仅偶见极轻微瑕疵且绝不影响阅读；词汇丰富搭配地道；语域恰当',
        5: '具备多种句型并尝试复杂结构；语法整体稳妥，偶有少量失误但极少干扰理解；词汇较恰当，语气基本合宜',
        4: '以简单句及常见并列/复合句为主；出现若干明显语法、时态或中式搭配错误，偶有影响流畅度；词汇基本够用但偏常规',
        3: '句型较单一（简单句为主），语法/时态/拼写错误较频密并影响部分阅读理解；词汇较有限，语域不够稳定',
        2: '仅用极简单句式，错误频繁且多处阻碍理解，词汇匮乏，中式直译严重',
        1: '几乎无法构成完整正确句子，严重错误遍布，读者须反复猜测意思',
        0: '无法理解'
      }
    },
    {
      key: 'organisation',
      name: '组织 Organisation',
      max: 7,
      bands: {
        7: '全篇谋篇布局极有效，段落推进层层递进、逻辑严密，主题句与段内段间衔接自然无痕，完全契合文体规范',
        6: '整体结构清晰严谨，分段合理且段内聚焦，衔接手段自然多样（不依赖机械套路词），开头收束呼应有力',
        5: '结构清楚、分段恰当，主线连贯且衔接多数成功，但部分过渡略显公式化或个别段落发展不均',
        4: '具备基本开头—主体—结尾架构与分段意识，但部分段落重点不够聚焦或过渡生硬，以常见简单连接词为主',
        3: '整体脉络大致可辨但分段不稳定，段内跳跃或重复较多，衔接单一机械，文体框架略有缺漏',
        2: '结构不清、缺乏合理分段或仅依提示零散罗列，几乎无有效衔接',
        1: '想法杂乱堆砌，极难辨认组织脉络',
        0: '无组织'
      }
    }
  ];

  const HK_ENGLISH_RUBRICS_P1_S6 = {
    小一: {
      grade: '小一',
      gradeKey: 'P1',
      tier: 'primary',
      stage: '关键学习阶段一（KS1）',
      nature: '校本建议（内插）',
      isOfficial: false,
      maxTotal: 8,
      typicalTasks: '看图写句、填空、仿写句子；用 I like…／This is… 等句式写 3–5 句。',
      suggestedLength: '3–5 句；不设最低词数。',
      scoringFocus: '能否用熟悉词写出完整、可理解的句子；字母书写清楚；句首大写、句末标点。',
      selfCheckGroup: 'P1–P3',
      dimensions: [
        {
          key: 'content',
          name: '内容 Content',
          max: 3,
          bands: {
            3: '句子与图片/题目相关，能写出 3–5 个意思清楚的信息',
            2: '句子相关，有 2–3 个清楚的信息',
            1: '只有 1–2 个相关信息，或意思不太清楚',
            0: '离题，或只抄写题目'
          }
        },
        {
          key: 'language',
          name: '语言 Language',
          max: 3,
          bands: {
            3: '用熟悉词汇写出基本完整的句子；错误不影响理解',
            2: '句子大体完整，有些错误，但仍可理解',
            1: '用词很有限，多处错误，需猜测意思',
            0: '无法理解'
          }
        },
        {
          key: 'mechanics',
          name: '书写与拼写',
          max: 2,
          bands: {
            2: '字母书写清楚，常见词拼写大致正确，句首大写、句末标点基本正确',
            1: '书写勉强可辨，拼写与标点错误较多',
            0: '无法辨认'
          }
        }
      ],
      capping: {
        minWords: 0,
        wordCaps: null,
        offTopicCaps: { content: 0 },
        copyOnlyCaps: { content: 0 },
        notes: [
          '不追求篇幅，不要求连接词。',
          '仅抄写题目或提示词，内容记 0 分，书写与拼写另计。',
          '此为校本建议标准，参照 TSA 小三框架向下内插。'
        ]
      }
    },
    小二: {
      grade: '小二',
      gradeKey: 'P2',
      tier: 'primary',
      stage: '关键学习阶段一（KS1）',
      nature: '校本建议（内插）',
      isOfficial: false,
      maxTotal: 8,
      typicalTasks: '看图写短文、写简单便条或贺卡、描述自己和家人。',
      suggestedLength: '约 20–30 词（2–4 句）。',
      scoringFocus: '能写出相关且带简单细节的句子；会用 and、then 等简单连接词；时态大致一致。',
      selfCheckGroup: 'P1–P3',
      dimensions: [
        {
          key: 'content',
          name: '内容 Content',
          max: 3,
          bands: {
            3: '切题，有简单细节（人物、地点、动作），想法清楚',
            2: '切题，想法大致清楚，细节很少',
            1: '想法很少，或部分不清楚',
            0: '离题或无法理解'
          }
        },
        {
          key: 'language',
          name: '语言 Language',
          max: 3,
          bands: {
            3: '用基本词汇和简单句型，错误少，不影响理解',
            2: '词汇和句型有限，有些错误，但可以理解',
            1: '词汇和句型很有限，错误多',
            0: '无法理解'
          }
        },
        {
          key: 'mechanics',
          name: '书写与拼写',
          max: 2,
          bands: {
            2: '书写工整，拼写、大小写、标点大致正确',
            1: '错误较多但仍可辨读',
            0: '无法辨认'
          }
        }
      ],
      capping: {
        minWords: 15,
        wordCaps: { content: 2, language: 2 },
        wordCapLabel: '不足 15 词：内容与语言各最高 2 分（校本建议）',
        offTopicCaps: { content: 0 },
        notes: [
          '不足 15 词：内容与语言各最高 2 分（校本建议）。',
          '此为校本建议标准，参照 TSA 小三框架向下内插。'
        ]
      }
    },
    小三: {
      grade: '小三',
      gradeKey: 'P3',
      tier: 'primary',
      stage: '关键学习阶段一末（KS1 检查点）',
      nature: '官方 TSA 框架',
      isOfficial: true,
      maxTotal: 6,
      typicalTasks: "TSA 式看图叙事（如 John's Picnic）、介绍学校（My School）等引导式短文。",
      suggestedLength: '约 30–50 词。',
      scoringFocus: '是否切题并提供支持细节；是否使用小范围词汇、句型和连接词且运用恰当。',
      selfCheckGroup: 'P1–P3',
      dimensions: [
        {
          key: 'content',
          name: '内容 Content',
          max: 3,
          bands: {
            3: '切题，有一些支持细节；想法清楚、前后连贯',
            2: '篇幅短但切题；想法大致清楚，几乎没有支持细节',
            1: '想法非常有限；或不清楚、零散，令读者困惑；或部分离题',
            0: '完全离题、无法理解，或只重复题目/提示（空白卷评 U）'
          }
        },
        {
          key: 'language',
          name: '语言 Language',
          max: 3,
          bands: {
            3: '使用小范围词汇、句型和连接词，运用恰当；错误少或没有，轻微错误不影响理解',
            2: '词汇和句型有限但尚可，有些错误；或范围很窄但几乎无错。语言基本但合用',
            1: '词汇和句型非常有限，错误多',
            0: '语言无法理解（空白卷评 U）'
          }
        }
      ],
      capping: {
        minWords: 0,
        wordCaps: null,
        offTopicCaps: { content: 0 },
        supportsBlankU: true,
        notes: [
          '本页为官方 TSA 评分框架的中文意译（内容 0–3 + 语言 0–3 = 6 分，空白卷评 U）。',
          '校内换算：总分 6 分，可按 ×100/6 转为百分比，或按 3+3 分别报告。'
        ]
      }
    },
    小四: {
      grade: '小四',
      gradeKey: 'P4',
      tier: 'primary',
      stage: '关键学习阶段二（KS2）',
      nature: '校本建议（内插）',
      isOfficial: false,
      maxTotal: 12,
      typicalTasks: '叙事（过去的一次经历）、人物或地点描述、简单书信或电邮。',
      suggestedLength: '约 50–60 词，分 2 段。',
      scoringFocus: '细节是否充分；动词时态是否基本正确；有无开头、中间、结尾；是否使用 first、then、finally 等连接词。',
      selfCheckGroup: 'P4–P6',
      dimensions: [
        {
          key: 'content',
          name: '内容 Content',
          max: 4,
          bands: {
            4: '想法有趣，有充足细节，有适当结尾',
            3: '想法大致相关，有一些细节',
            2: '有少量想法，细节很少，意思尚清楚',
            1: '信息很少，或零散不清',
            0: '离题或想法未展开'
          }
        },
        {
          key: 'language',
          name: '语言 Language',
          max: 4,
          bands: {
            4: '词汇、句型较多样，时态基本正确，错误很少',
            3: '小范围词汇和句型，有些错误但不影响阅读',
            2: '范围有限，错误较多，仍可理解',
            1: '范围很有限，错误多，影响理解',
            0: '错误严重，无法理解'
          }
        },
        {
          key: 'organisation',
          name: '组织 Organisation',
          max: 4,
          bands: {
            4: '有开头、中间、结尾，first、then、finally 等连接词使用顺畅',
            3: '顺序清楚，有基本连接词',
            2: '有简单顺序，连接词少',
            1: '想法零散，顺序混乱',
            0: '无组织'
          }
        }
      ],
      capping: {
        minWords: 30,
        wordCaps: { content: 2, language: 2, organisation: 2 },
        wordCapLabel: '字数不足 30 词：三项均不得高于 2 分（校本建议）',
        offTopicCaps: { content: 0, language: 0 },
        contentZeroCapsLanguage: true,
        notes: [
          '字数不足 30 词，三项均不得高于 2 分（校本建议）。',
          '内容 0 分，语言通常也记 0 分（参照 TSA 小六备注）。',
          '此为校本建议标准，参照 TSA 小六框架向下内插。'
        ]
      }
    },
    小五: {
      grade: '小五',
      gradeKey: 'P5',
      tier: 'primary',
      stage: '关键学习阶段二（KS2）',
      nature: '校本建议（内插）',
      isOfficial: false,
      maxTotal: 12,
      typicalTasks: '叙事、描述、电邮、日记、简单介绍文。',
      suggestedLength: '约 60–80 词，分 2–3 段。',
      scoringFocus: '能表达个人感受或想法；叙事时态（过去时、将来时）基本正确；有主题句和结尾句；掌握文体格式。',
      selfCheckGroup: 'P4–P6',
      dimensions: [
        {
          key: 'content',
          name: '内容 Content',
          max: 4,
          bands: {
            4: '想法有趣，至少 2 个有细节的要点，并有 1 个个人感受或想法，结尾恰当',
            3: '相关，有一些细节，有结尾或感受之一',
            2: '相关但细节很少，感受缺失',
            1: '信息很少，或零散',
            0: '离题或未展开'
          }
        },
        {
          key: 'language',
          name: '语言 Language',
          max: 4,
          bands: {
            4: '词汇、句型较多样，过去时和将来时基本正确，能用 because、but、so 连接；错误很少',
            3: '小范围词汇与句型，有些错误但不影响阅读',
            2: '范围有限，错误较多，仍可理解',
            1: '范围很有限，错误多，影响理解',
            0: '无法理解'
          }
        },
        {
          key: 'organisation',
          name: '组织 Organisation',
          max: 4,
          bands: {
            4: '分段清楚，每段有主题句，有开头和结尾，连接词顺畅',
            3: '分段大致清楚，顺序清楚',
            2: '有简单顺序，分段不稳定',
            1: '想法零散，顺序混乱',
            0: '无组织'
          }
        }
      ],
      capping: {
        minWords: 40,
        wordCaps: { content: 2, language: 2 },
        wordCapLabel: '字数不足 40 词：内容与语言各最高 2 分（参照 TSA 小六规则）',
        offTopicCaps: { content: 0, language: 0 },
        contentZeroCapsLanguage: true,
        formatPenalty: { dim: 'organisation', deduct: 1, label: '文体格式（称呼、结尾语或日期）缺失：组织项扣 1 分' },
        notes: [
          '文体格式（信、电邮、日记的称呼、结尾语或日期）缺失，可在组织项扣 1 分（校本建议）。',
          '字数不足 40 词，内容与语言各最高 2 分（参照 TSA 小六规则）。'
        ]
      }
    },
    小六: {
      grade: '小六',
      gradeKey: 'P6',
      tier: 'primary',
      stage: '关键学习阶段二末（KS2 检查点）',
      nature: '官方 TSA 框架',
      isOfficial: true,
      maxTotal: 7,
      typicalTasks: 'TSA 式主题写作，如 My Favourite Festival、A Special Bus Trip、Family Baking Competition、My Favourite Place。',
      suggestedLength: '约 80 词。',
      scoringFocus: '内容是否有趣、有支持细节且有结尾；语言的词汇、句型、连接词与动词形式是否恰当；错误是否影响理解。',
      selfCheckGroup: 'P4–P6',
      dimensions: [
        {
          key: 'content',
          name: '内容 Content',
          max: 4,
          bands: {
            4: '想法有趣，有大量支持细节，有恰当的结尾或总结；沟通非常清楚，段内连贯',
            3: '想法有趣、有细节但无结尾；或想法大多相关，有细节和结尾',
            2: '有些相关想法和一些细节，但不够清楚；或只有少量简短想法；沟通尚清楚',
            1: '信息很少；或信息不清楚、零散，可能影响意思',
            0: '想法离题或未展开'
          }
        },
        {
          key: 'language',
          name: '语言 Language',
          max: 3,
          bands: {
            3: '沟通清楚连贯；小范围词汇、句型、连接词、动词形式，有些语法和拼写错误；或运用恰当，错误少或没有',
            2: '词汇、句型、连接词、动词形式范围有限，有些错误；或范围有限但运用恰当，错误少',
            1: '词汇和动词形式很有限，语法拼写错误多，可能影响意思',
            0: '大量错误，影响意思'
          }
        }
      ],
      capping: {
        minWords: 40,
        wordCaps: { content: 2, language: 2 },
        wordCapLabel: '官方字数规则：不足 40 词，内容与语言各最高 2 分',
        offTopicCaps: { content: 0, language: 0 },
        contentZeroCapsLanguage: true,
        notes: [
          '官方备注：接受任何合理、合逻辑的想法；内容 0 分，语言通常也是 0 分。',
          '官方字数规则：不足 40 词，内容与语言各最高 2 分。',
          '校本补充：若学校用 11 分制，可加“组织 0–4”，沿用小五组织描述。'
        ]
      }
    },
    中一: {
      grade: '中一',
      gradeKey: 'S1',
      tier: 'junior',
      stage: '关键学习阶段三（KS3）',
      nature: '校本建议（内插）',
      isOfficial: false,
      maxTotal: 16,
      typicalTasks: '记叙文、人物或地点描述、非正式书信、电邮、短报告。',
      suggestedLength: '约 100–120 词，3–4 段。',
      scoringFocus: '要点是否切题并有细节；是否使用简单与并列句，时态基本正确；分段与连接词；文体基本格式。',
      selfCheckGroup: 'S1–S3',
      dimensions: [
        {
          key: 'content',
          name: '内容 Content',
          max: 4,
          bands: {
            4: '切题，想法清楚，至少 2–3 个有细节的要点',
            3: '大部分切题，有一些细节',
            2: '部分切题，细节少',
            1: '内容有限',
            0: '离题或无法理解'
          }
        },
        {
          key: 'language',
          name: '语言 Language',
          max: 4,
          bands: {
            4: '熟悉词汇和多种简单、并列句，时态基本正确，错误少',
            3: '有一些错误，但不严重影响阅读',
            2: '句型简单，错误影响部分句子',
            1: '错误多，影响理解',
            0: '无法理解'
          }
        },
        {
          key: 'organisation',
          name: '组织 Organisation',
          max: 4,
          bands: {
            4: '有清楚开头、主体、结尾，分段合理，连接词有效',
            3: '结构大致清楚，连接词基本恰当',
            2: '有分段意识，连接词简单',
            1: '想法依题目提示堆砌',
            0: '无结构'
          }
        },
        {
          key: 'features',
          name: '文体特征 Features',
          max: 4,
          bands: {
            4: '称呼、结尾语、日期、语气等完整恰当',
            3: '大致正确',
            2: '部分正确',
            1: '只有个别特征',
            0: '无'
          }
        }
      ],
      capping: {
        minWords: 80,
        wordCaps: { content: 2, language: 2, organisation: 1, features: 1 },
        wordCapLabel: '字数不足 80 词：内容与语言最高 2 分，组织与文体最高 1 分（校本建议）',
        offTopicCaps: { content: 0, language: 2, organisation: 2, features: 0 },
        offTopicLabel: '离题：内容与文体特征记 0 分，语言与组织最高 2 分（参照 TSA 中三规则）',
        notes: [
          '字数不足 80 词：内容与语言最高 2 分，组织与文体最高 1 分（校本建议）。',
          '离题：内容与文体特征记 0 分，语言与组织最高 2 分（参照 TSA 中三规则）。'
        ]
      }
    },
    中二: {
      grade: '中二',
      gradeKey: 'S2',
      tier: 'junior',
      stage: '关键学习阶段三（KS3）',
      nature: '校本建议（内插）',
      isOfficial: false,
      maxTotal: 16,
      typicalTasks: '记叙文、报告、正式与非正式信件、简单议论文、文章或博客。',
      suggestedLength: '约 120–150 词，4 段左右。',
      scoringFocus: '能提出个人观点并给出理由；使用 when、because、although 等复合句；每段有主题句，段间有过渡；区分正式与非正式语气。',
      selfCheckGroup: 'S1–S3',
      dimensions: [
        {
          key: 'content',
          name: '内容 Content',
          max: 4,
          bands: {
            4: '切题，有至少 3 个展开的要点，有个人观点并有理由',
            3: '大部分切题，有细节',
            2: '部分切题，只有少量细节',
            1: '内容有限',
            0: '离题或无法理解'
          }
        },
        {
          key: 'language',
          name: '语言 Language',
          max: 4,
          bands: {
            4: '有复合句，时态切换基本正确，用词较丰富，错误少',
            3: '有一定范围的词汇和句型，有一些小错误',
            2: '熟悉词汇和简单句型，有些错误但不影响意思',
            1: '范围有限，错误多，影响意思',
            0: '几乎无句型，无法理解'
          }
        },
        {
          key: 'organisation',
          name: '组织 Organisation',
          max: 4,
          bands: {
            4: '每段有主题句，段间有过渡，连接词有效，开头结尾完整',
            3: '结构大致清楚，连接词基本恰当',
            2: '段落有一些细节，连接简单',
            1: '依提示堆砌，只用简单连接词',
            0: '无结构'
          }
        },
        {
          key: 'features',
          name: '文体特征 Features',
          max: 4,
          bands: {
            4: '能区分正式与非正式语气，格式完整',
            3: '大致正确',
            2: '部分正确',
            1: '只有个别特征',
            0: '无'
          }
        }
      ],
      capping: {
        minWords: 100,
        wordCaps: { content: 2, language: 2, organisation: 1, features: 1 },
        wordCapLabel: '字数不足 100 词：按中一不足 80 词方式封顶（内容与语言 ≤2，组织与文体 ≤1）',
        offTopicCaps: { content: 0, language: 2, organisation: 2, features: 0 },
        offTopicLabel: '离题：内容与文体特征记 0 分，语言与组织最高 2 分',
        notes: [
          '字数不足 100 词，按中一不足 80 词的方式封顶（内容与语言 ≤2，组织与文体 ≤1）。',
          '此为校本建议标准。'
        ]
      }
    },
    中三: {
      grade: '中三',
      gradeKey: 'S3',
      tier: 'junior',
      stage: '关键学习阶段三末（KS3 检查点）',
      nature: '官方 TSA 框架',
      isOfficial: true,
      maxTotal: 16,
      typicalTasks: 'TSA 式写作：信件、故事、描述文、演讲稿等。',
      suggestedLength: '至少 100 词（TSA 以 100 词为封顶门槛）。',
      scoringFocus: '内容是否相关并有细节；词汇与句型范围和准确度；段落发展与连接；文体特征。',
      selfCheckGroup: 'S1–S3',
      dimensions: [
        {
          key: 'content',
          name: '内容 Content',
          max: 4,
          bands: {
            4: '所有内容相关，想法表达有效清楚',
            3: '大部分或全部内容相关，想法切题并有细节支持',
            2: '部分内容相关，部分想法有细节',
            1: '内容有限或只部分相关，缺乏细节',
            0: '内容未展开，想法无关'
          }
        },
        {
          key: 'language',
          name: '语言 Language',
          max: 4,
          bands: {
            4: '词汇和句型范围好，语法、拼写、标点、大小写错误极少或没有',
            3: '有一定范围词汇与句型，有少量不严重影响阅读的小错误',
            2: '熟悉词汇和简单句型，有些错误但不影响意思',
            1: '词汇和句型有限，错误多并影响意思',
            0: '几乎没有句型，错误极多，难以理解'
          }
        },
        {
          key: 'organisation',
          name: '组织 Organisation',
          max: 4,
          bands: {
            4: '（校本补充）段落充分发展，段内段间连贯，连接词有效且自然',
            3: '（校本补充）段落有细节，大致连贯',
            2: '段落有支持细节或描述，段内段间连接连贯，连接词有效',
            1: '段落主要依题目提示发展，只用 and、but、first、then 等简单连接词',
            0: '段落无组织、缺细节，想法零散'
          }
        },
        {
          key: 'features',
          name: '文体特征 Features',
          max: 4,
          bands: {
            4: '（校本补充）文体特征完整恰当',
            3: '（校本补充）文体特征大致正确',
            2: '文体特征大致正确',
            1: '用到一些基本特征，如信件的称呼和结尾',
            0: '看不到基本特征'
          }
        }
      ],
      capping: {
        minWords: 100,
        wordCaps: { content: 2, language: 2, organisation: 1, features: 1 },
        wordCapLabel: '官方（2021）字数规则：不足 100 词，内容 ≤2、语言 ≤2、组织 ≤1、文体 ≤1',
        offTopicCaps: { content: 0, language: 2, organisation: 2, features: 0 },
        offTopicLabel: '官方离题规则：内容 0、语言 ≤2、组织 ≤2、文体 0',
        notes: [
          '官方（2021 年）字数备注：不足 100 词，内容 ≤2、语言 ≤2、组织 ≤1、文体 ≤1。',
          '官方离题备注：内容 0、语言 ≤2、组织 ≤2、文体 0。'
        ]
      }
    },
    中四: {
      grade: '中四',
      gradeKey: 'S4',
      tier: 's4',
      stage: '关键学习阶段四（KS4 · 按 HKDSE 内插）',
      nature: '校本建议（内插）',
      isOfficial: false,
      maxTotal: 21,
      typicalTasks: 'A 部分式引导写作：信件、建议书、报告；简单议论文或故事。',
      suggestedLength: '约 150–200 词。',
      scoringFocus: '年级目标（校本）：各项达到 3–4 分，个别项目可到 5 分（约 HKDSE 2–3 级）。重点：切题、要点有细节、基本语法和分段。',
      selfCheckGroup: 'S4–S6',
      dimensions: KS4_DSE_DIMENSIONS,
      capping: {
        minWords: 120,
        softMinWords: 150,
        wordCaps: { content: 4 },
        wordCapLabel: '明显低于要求篇幅（约 150–200 词）：内容不高于 4 分（校本建议）',
        offTopicCaps: { content: 0, language: 3, organisation: 3 },
        offTopicLabel: '离题：内容记 0 分，语言与组织各不高于 3 分（HKDSE 评卷参考）',
        notes: [
          '离题：语言与组织各不高于 3 分（HKDSE 评卷参考）。',
          '明显低于要求篇幅：内容不高于 4 分（校本建议）。',
          '对照 HKDSE 1–5** 级：约 2–3 级。'
        ]
      }
    },
    中五: {
      grade: '中五',
      gradeKey: 'S5',
      tier: 's5',
      stage: '关键学习阶段四（KS4 · 按 HKDSE 内插）',
      nature: '校本建议（内插）',
      isOfficial: false,
      maxTotal: 21,
      typicalTasks: 'A 部分式引导写作 + B 部分式长篇写作：演讲稿、建议书、文章、议论文、故事。',
      suggestedLength: 'A 约 200 词；B 约 300 词。',
      scoringFocus: '年级目标（校本）：各项达到 4–5 分，较强学生冲 6 分（约 HKDSE 3–4 级）。重点：语气与文体适切、观点有论据、句型多样。',
      selfCheckGroup: 'S4–S6',
      dimensions: KS4_DSE_DIMENSIONS,
      capping: {
        minWords: 140,
        softMinWords: 200,
        wordCaps: { content: 4 },
        wordCapLabel: '明显低于要求篇幅（A 约 200 词 / B 约 300 词）：内容与展开受限，不高于 4 分',
        offTopicCaps: { content: 0, language: 3, organisation: 3 },
        offTopicLabel: '离题：内容记 0 分，语言与组织各不高于 3 分（HKDSE 评卷参考）',
        notes: [
          'A×2 + B×3 合并，再换算为百分比（卷二总分 105 分）。',
          '离题：语言与组织各不高于 3 分。',
          '对照 HKDSE 1–5** 级：约 3–4 级。'
        ]
      }
    },
    中六: {
      grade: '中六',
      gradeKey: 'S6',
      tier: 's6',
      stage: 'HKDSE 英文卷二',
      nature: '官方 HKDSE 框架',
      isOfficial: true,
      maxTotal: 21,
      typicalTasks: 'HKDSE 卷二常见文体：应用引导类（约 200 词：建议书、报告、正式书信、演讲稿）及长篇拓展类（约 400 词：议论文、专栏文章、故事等）。',
      suggestedLength: '应用引导类约 200 词；长篇拓展类约 400 词。',
      scoringFocus: '年级目标：冲刺 5–7 分，对应 HKDSE 4 级至 5**。重点：逐分锚定内容发展深度、语气文体与语域适切、复杂句准确度及自然有机衔接。',
      selfCheckGroup: 'S4–S6',
      dimensions: KS4_DSE_DIMENSIONS,
      capping: {
        minWords: 140,
        extendedSoftWords: 300,
        wordCaps: null,
        offTopicCaps: { content: 0, language: 3, organisation: 3 },
        offTopicLabel: '离题：内容记 0 分，语言与组织各不高于 3 分（HKDSE 评卷参考）',
        notes: [
          'HKEAA 按考生所写内容正向评分，不因字数过长扣分；但严重欠字（<70 词 / <140 词）或长篇体裁不足 300 词将明显制约内容与组织上限。',
          '英式与美式拼写双轨兼容，只要全文风格基本一致均不扣分；严查港式直译（Chinglish）、语域错配、机械套路衔接与照搬题干。',
          '离题：内容记 0 分，语言与组织各不高于 3 分；每篇按 C/L/O 各 0–7 分（满分 21 分）换算 HKDSE 1–5** 预估等级。'
        ]
      }
    }
  };

  function getEnglishRubricSpec(grade) {
    const zh = resolveZhGrade(grade);
    return HK_ENGLISH_RUBRICS_P1_S6[zh] || HK_ENGLISH_RUBRICS_P1_S6['中六'];
  }

  function lookupBandDescriptor(dim, score) {
    if (!dim || !dim.bands) return '';
    const s = Math.max(0, Math.min(dim.max || 7, Math.round(Number(score) || 0)));
    if (dim.bands[s] !== undefined) return dim.bands[s];
    if (dim.max === 7) {
      if (s >= 7) return dim.bands[7];
      if (s >= 5) return dim.bands['5-6'] || dim.bands[5] || '';
      if (s >= 3) return dim.bands['3-4'] || dim.bands[3] || '';
      if (s >= 1) return dim.bands['1-2'] || dim.bands[1] || '';
      return dim.bands[0] || '';
    }
    return '';
  }

  function mapDse21ToLevel(total21, isOffTopic) {
    const t = Number(total21) || 0;
    if (isOffTopic) return t <= 3 ? 'Level 1（离题封顶）' : 'Level 2（离题封顶）';
    if (t >= 19) return 'Level 5**';
    if (t >= 17) return 'Level 5*';
    if (t >= 15) return 'Level 5';
    if (t >= 12) return 'Level 4';
    if (t >= 9) return 'Level 3';
    if (t >= 6) return 'Level 2';
    if (t >= 3) return 'Level 1';
    return 'Unclassified';
  }

  function buildEnglishRubricPromptBlock(grade, essayPrompt) {
    const spec = getEnglishRubricSpec(grade);
    const isKs4 = spec.tier === 's4' || spec.tier === 's5' || spec.tier === 's6';
    const dimLines = spec.dimensions.map(d => {
      const bandDesc = Object.keys(d.bands)
        .sort((a, b) => parseInt(b, 10) - parseInt(a, 10))
        .map(k => `${k}分: ${d.bands[k]}`)
        .join('；');
      return `  - ${d.key} (${d.name}, 满分 ${d.max} 分): ${bandDesc}`;
    }).join('\n');
    const ruleLines = (spec.capping && spec.capping.notes ? spec.capping.notes : []).map(n => `  * ${n}`).join('\n');
    return [
      `【香港英文写作考场评分标准 v2.0 · ${spec.grade} (${spec.gradeKey})｜${spec.nature}｜满分 ${spec.maxTotal} 分】`,
      essayPrompt ? `【本次指定英文作文题目/要求（必须逐点核查 Task Fulfilment 与题眼覆盖！）】：${String(essayPrompt).trim()}` : '',
      `典型任务：${spec.typicalTasks}`,
      `建议篇幅：${spec.suggestedLength}`,
      `评分重点：${spec.scoringFocus}`,
      `【体裁自动识别与隐式评核细则（无需用户手选 Part A/B）】：先判定学生作答的真实英文文体（detectedGenre: argumentative 议论文 / article 专栏文章 / story 故事记叙 / formal_letter 正式书信 / proposal_report 建议书报告 / speech 演讲稿 / informal_letter_email 非正式书信电邮日记 / guided_short 看图引导短文）：`,
      `  * 应用/引导文体（formal_letter / proposal_report / speech / informal_letter_email）：重点核查文体格式（称呼、听众问候、标题/小标题、落款/致谢，缺失则置 missingFormat=true）与受众语域；高中约 180–250 词即可充分评核。`,
      `  * 长篇拓展文体（argumentative / article / story）：重点核查论据深度/反方回应或情节细节张力；高中中五–中六不足 200 词展开受限，中六不足 300 词难以进入 Content 6–7 分高档。`,
      `评分维度与逐分精准锚点（必须逐维对照精确 key 打整数分，严禁遗漏维度、严禁凭印象给高分）：`,
      dimLines,
      isKs4
        ? [
            `【HKDSE 英文卷二实卷标杆刻度与严格防虚高红线（宁严勿松！）】：`,
            `  - Unclassified（0–2/21）：空白卷或未成篇极短残句（<35 词）。`,
            `  - Level 1–2（3–8/21）：内容严重单薄/跑题边缘、简单句为主且错误频密阻碍理解。`,
            `  - Level 3（9–11/21，各维约 3–4 分）：基本回应题目但发展偏浅、句式单一、多处明显语法或中式表达硬伤。`,
            `  - Level 4（12–14/21，各维约 4–5 分）：普通扎实考生的真实档位——要点基本完整但论据常规、可见若干语法/搭配错误、衔接偏套路。`,
            `  - Level 5（15–16/21，各维约 5 分）：审题充实有具体例证、能运用多种句式、偶有少量语法瑕疵（约 2–3 处），衔接清楚。`,
            `  - Level 5*（17–18/21，各维约 6 分）：要点深入且有独到视角、复杂句娴熟准确、极少轻微瑕疵（无严重硬伤）、语域精准、段间过渡有机自然。`,
            `  - Level 5**（19–21/21，极罕见）：近母语级词义与语域拿捏，几乎零失误且持续展现高阶思辨或创意，7/7 考场极罕见！`,
            `  - 硬性红线：凡有 ≥1 处严重语法/搭配硬伤（major）Language 绝不可给 7 分；≥3 处严重硬伤 Language 不得高于 5 分；内容 ≤2/7 时，组织与语言严禁倒挂给 5–7 分！`
          ].join('\n')
        : `【香港中小学考场宽紧度要求（严禁评分偏高！）】：严格对照【${spec.grade} (${spec.gradeKey})】官方 TSA / 校本各档实评（校本换算：优秀 ≥85% · 良好 75–84% · 中上 65–74% · 合格 55–64% · 待加强 <55%）；满分仅授予细节充分且几乎零失误之作；凡出现多处时态、主谓、介词或拼写错误，Language 必须据实降档！`,
      `【香港英文考场专项规则】：`,
      `  1) 英式与美式拼写双轨兼容：规范 British English（如 colour / organise / centre / programme）与 American English（如 color / organize / center / program）均予接受，只要全文大致一致绝不判为拼写错！`,
      `  2) 错处分级分类（typos）：每条错处必须标注 category（grammar / spelling / collocation / punctuation / register）与 severity（major 破坏句法/时态/主谓/从句/中式直译或影响理解 vs minor 轻微拼写/冠词/单复数/标点瑕疵）；P1–P2 书写与拼写维度仅依拼写/大小写/标点/卷面评定，不与语法混扣。`,
      `  3) 港式英语（Chinglish）排查：出现 Although...but、Because...so、There have、very like、return back、Despite+从句、lack of 作谓语、discuss about 等典型母语直译硬伤，置 hasChinglish=true 并压低 Language 上限。`,
      `  4) 语域错配（Register Mismatch）：正式书信/建议书/报告/议论文中滥用口语缩略（wanna / gonna / kids / stuff / a lot of / can't / don't）或感叹号，或未匹配读者语气，置 hasRegisterMismatch=true。`,
      `  5) 公式化衔接与照搬题干：全篇机械依赖 Firstly / Secondly / Thirdly / On the one hand / On the other hand 缺乏自然语义过渡，置 hasFormulaicLinkers=true；大段照搬题目原句凑词数，置 hasPromptLifting=true；应用/书信/演讲/报告缺必要格式置 missingFormat=true。`,
      ruleLines ? `补充备注：\n${ruleLines}` : '',
      `【先查错、再定档、后给分推理链】：严格按 JSON 顺序先逐字转录 fullText → 识别英文文体 detectedGenre → 逐点核查题眼 promptAudit → 检出全部 typos（含 category 与 severity）与 defects（真实短板）→ 最后才对照逐分锚点打分 rubricScores！`
    ].filter(Boolean).join('\n');
  }

  /**
   * 确定性执行《香港英文写作评分标准 P1–S6》（v2.0：逐分八档 + 隐式文体篇幅 + 错处分级 + 香港考场专项封顶 + 跨维防倒挂）
   */
  function evaluateEnglishEssayRubric({
    grade,
    fullText = '',
    title = '',
    detectedGenre = '',
    wordCount = 0,
    sentenceCount = 0,
    rawScores = {},
    rawNotes = {},
    typos = null,
    isOffTopic = false,
    isBlank = false,
    isCopyOnly = false,
    missingFormat = false,
    hasChinglish = false,
    hasRegisterMismatch = false,
    hasFormulaicLinkers = false,
    hasPromptLifting = false,
    hasHandwritingImage = true,
    typoCount = 0
  }) {
    const normRaw = {};
    if (rawScores && typeof rawScores === 'object') {
      Object.keys(rawScores).forEach(k => {
        const v = rawScores[k];
        const num = (v && typeof v === 'object') ? Number(v.score) : Number(v);
        if (v !== null && v !== undefined && v !== '' && !Number.isNaN(num)) normRaw[k] = num;
      });
    }
    const spec = getEnglishRubricSpec(grade);
    const wc = Math.max(0, Number(wordCount) || 0);
    const errStats = classifyEnglishErrors(typos, typoCount);
    const tc = errStats.total;
    const genre = resolveEnglishGenre(detectedGenre, fullText, title, spec.gradeKey);
    const chinglishDetected = Boolean(hasChinglish) || errStats.chinglishHit;
    const registerMismatchDetected = Boolean(hasRegisterMismatch) || errStats.registerCount >= 2;
    const formulaicDetected = Boolean(hasFormulaicLinkers);
    const liftingDetected = Boolean(hasPromptLifting);
    const cappingAlerts = [];
    const scores = {};
    const isKs4 = spec.tier === 's4' || spec.tier === 's5' || spec.tier === 's6';
    const isKs3 = spec.tier === 'junior';

    const providedRatios = [];
    spec.dimensions.forEach(dim => {
      const rv = normRaw[dim.key];
      if (rv !== undefined && Number.isFinite(Number(rv))) {
        providedRatios.push(Math.max(0, Math.min(1, Number(rv) / Math.max(1, dim.max))));
      }
    });
    const conservativeRatio = providedRatios.length
      ? Math.max(0, Math.min(0.82, (providedRatios.reduce((a, b) => a + b, 0) / providedRatios.length) * 0.9))
      : 0.42;

    spec.dimensions.forEach(dim => {
      const rawVal = normRaw[dim.key];
      let val = rawVal !== undefined && Number.isFinite(Number(rawVal))
        ? Math.round(Number(rawVal))
        : Math.round(dim.max * conservativeRatio);
      val = Math.max(0, Math.min(dim.max, val));
      scores[dim.key] = { raw: val, final: val, capped: false, reasons: [] };
    });

    const applyCap = (dimKey, capVal, reason) => {
      if (scores[dimKey] && scores[dimKey].final > capVal) {
        scores[dimKey].final = capVal;
        scores[dimKey].capped = true;
        if (reason && !scores[dimKey].reasons.includes(reason)) {
          scores[dimKey].reasons.push(reason);
        }
      }
    };

    const blankDetected = Boolean(isBlank) || wc === 0;
    if (blankDetected) {
      spec.dimensions.forEach(dim => {
        scores[dim.key].final = 0;
        scores[dim.key].capped = true;
        scores[dim.key].reasons.push('空白卷评为 U');
      });
      cappingAlerts.push('空白卷评为 U（0 分）');
    } else {
      if (isCopyOnly) {
        const copyCaps = (spec.capping && spec.capping.copyOnlyCaps) || { content: 0 };
        Object.keys(copyCaps).forEach(k => applyCap(k, copyCaps[k], '仅抄写题目/提示词'));
        if (scores.language) applyCap('language', isKs4 ? 1 : Math.min(1, scores.language.final), '仅抄写题目/提示词');
        if (scores.organisation) applyCap('organisation', isKs4 ? 0 : 0, '仅抄写题目/提示词');
        if (scores.features) applyCap('features', 0, '仅抄写题目/提示词');
        cappingAlerts.push('仅抄写题目或提示词：内容记 0 分，语言与组织大幅封顶');
      }

      if (isOffTopic && spec.capping && spec.capping.offTopicCaps) {
        Object.keys(spec.capping.offTopicCaps).forEach(k => {
          applyCap(k, spec.capping.offTopicCaps[k], '触发离题封顶');
        });
        cappingAlerts.push(spec.capping.offTopicLabel || '触发离题封顶规则');
      }

      // 1. 阶梯字数封顶（含极短残句封顶 + 高中隐式文体长/短篇自适应）
      if (isKs4) {
        const severeFloor = spec.gradeKey === 'S4' ? 60 : 70;
        const softFloor = spec.gradeKey === 'S4' ? 120 : 140;
        if (wc < 35) {
          applyCap('content', 1, `未成篇极短残句（仅 ${wc} 词）`);
          applyCap('language', 1, `未成篇极短残句（仅 ${wc} 词）`);
          applyCap('organisation', 0, `未成篇极短残句（仅 ${wc} 词）`);
          cappingAlerts.push(`篇幅极短未成篇（当前仅 ${wc} 词）：内容与语言最高 1 分、组织记 0 分（总分 ≤2/21 · Unclassified）`);
        } else if (wc < severeFloor) {
          applyCap('content', 2, `严重欠字（仅 ${wc} 词）`);
          applyCap('language', 2, `严重欠字（仅 ${wc} 词）`);
          applyCap('organisation', 2, `严重欠字（仅 ${wc} 词）`);
          cappingAlerts.push(`篇幅严重不足（当前仅 ${wc} 词）：内容、语言与组织均最高 2 分（总分 ≤6/21）`);
        } else if (wc < softFloor) {
          applyCap('content', 3, `篇幅明显不足（${wc} 词 < ${softFloor} 词）`);
          applyCap('language', 4, `篇幅明显不足难以展示多元句式`);
          applyCap('organisation', 3, `篇幅明显不足（${wc} 词 < ${softFloor} 词）`);
          cappingAlerts.push(`篇幅明显低于高中卷二底线（当前 ${wc} 词 < ${softFloor} 词）：内容与组织最高 3 分、语言最高 4 分`);
        } else if (genre.isExtended && (spec.gradeKey === 'S5' || spec.gradeKey === 'S6')) {
          if (wc < 200) {
            applyCap('content', 4, `长篇体裁（${genre.label}）不足 200 词，内容展开受限`);
            applyCap('organisation', 4, `长篇体裁不足 200 词，结构展开受限`);
            cappingAlerts.push(`识别为长篇体裁「${genre.label}」（当前 ${wc} 词 < 200 词）：内容与组织最高 4 分`);
          } else if (spec.gradeKey === 'S6' && wc < 300) {
            applyCap('content', 5, `中六长篇体裁不足 300 词（参考约 400 词），暂不入 6–7 分档`);
            if (scores.content && scores.content.raw > 5) {
              cappingAlerts.push(`中六长篇体裁建议约 400 词（当前 ${wc} 词 < 300 词）：内容最高 5 分`);
            }
          } else if (spec.gradeKey === 'S5' && wc < 220) {
            applyCap('content', 5, `中五长篇体裁不足 220 词（参考约 300 词），暂不入 6–7 分档`);
          }
        }
      } else if (spec.capping && spec.capping.wordCaps && spec.capping.minWords > 0 && wc < spec.capping.minWords) {
        if ((isKs3 && wc < 25) || (!isKs3 && wc < 10 && spec.gradeKey !== 'P1')) {
          applyCap('content', 1, `极短残句（仅 ${wc} 词）`);
          applyCap('language', 1, `极短残句（仅 ${wc} 词）`);
          applyCap('organisation', 0, `极短残句（仅 ${wc} 词）`);
          applyCap('features', 0, `极短残句（仅 ${wc} 词）`);
          cappingAlerts.push(`篇幅极短未成篇（仅 ${wc} 词）：各维度大幅封顶`);
        } else {
          Object.keys(spec.capping.wordCaps).forEach(k => {
            applyCap(k, spec.capping.wordCaps[k], `实际 ${wc} 词 < ${spec.capping.minWords} 词封顶`);
          });
          cappingAlerts.push(`${spec.capping.wordCapLabel}（当前 ${wc} 词）`);
        }
      } else if (spec.gradeKey === 'P3' && wc < 15) {
        applyCap('content', 1, `篇幅极短（仅 ${wc} 词）`);
        applyCap('language', 1, `篇幅极短（仅 ${wc} 词）`);
        cappingAlerts.push(`篇幅过短（仅 ${wc} 词，远低于 P3 建议 30–50 词）：内容与语言最高 1 分`);
      }

      // 2. 分级分类错误防虚高上限（区分 major 严重句法硬伤 vs minor 轻微瑕疵，避免 P1–P2 语法误连坐书写分）
      const errPer100 = wc > 0 ? (tc / wc) * 100 : 0;
      const majorPer100 = wc > 0 ? (errStats.majorCount / wc) * 100 : 0;
      const langDim = spec.dimensions.find(d => d.key === 'language');
      if (langDim && scores.language) {
        if (langDim.max === 7) {
          if (tc >= 11 || errStats.majorCount >= 7 || (tc >= 6 && errPer100 >= 11)) {
            applyCap('language', 3, `语法/拼写错误密集（实检 ${tc} 处，严重硬伤 ${errStats.majorCount} 处）`);
          } else if (tc >= 7 || errStats.majorCount >= 5 || (tc >= 5 && errPer100 >= 6.5) || (errStats.majorCount >= 4 && majorPer100 >= 3)) {
            applyCap('language', 4, `语法/搭配错误较多（实检 ${tc} 处，严重硬伤 ${errStats.majorCount} 处）`);
          } else if (tc >= 4 || errStats.majorCount >= 3 || (tc >= 3 && errPer100 >= 3.5)) {
            applyCap('language', 5, `实检 ${tc} 处错处（含 ${errStats.majorCount} 处严重硬伤），不符 6–7 分极高准确度`);
          } else if (tc >= 2 || errStats.majorCount >= 1) {
            applyCap('language', 6, `实检 ${tc} 处语言瑕疵，不符 7 分近乎零失误要求`);
          }
        } else if (langDim.max === 4) {
          if (tc >= 9 || errStats.majorCount >= 5 || (tc >= 5 && errPer100 >= 12)) {
            applyCap('language', 1, `语言错误密集（实检 ${tc} 处，严重硬伤 ${errStats.majorCount} 处）`);
          } else if (tc >= 5 || errStats.majorCount >= 3 || (tc >= 4 && errPer100 >= 7)) {
            applyCap('language', 2, `语言错误较多（实检 ${tc} 处，严重硬伤 ${errStats.majorCount} 处）`);
          } else if (tc >= 2 || errStats.majorCount >= 1) {
            applyCap('language', 3, `实检 ${tc} 处语言错处，不符满分极少失误要求`);
          }
        } else if (langDim.max === 3) {
          if (tc >= 5 || errStats.majorCount >= 4 || (tc >= 4 && errPer100 >= 9)) {
            applyCap('language', 1, `语法/拼写错误偏多（实检 ${tc} 处，严重硬伤 ${errStats.majorCount} 处）`);
          } else if (tc >= 2 || errStats.majorCount >= 1) {
            applyCap('language', 2, `实检 ${tc} 处语言失误，不符满分要求`);
          }
        }
      }

      // P1–P2 书写与拼写：仅针对 spelling / punctuation 扣分，不再被语法错误误连坐
      const mechDim = spec.dimensions.find(d => d.key === 'mechanics');
      if (mechDim && scores.mechanics) {
        if (errStats.mechCount >= 3) {
          applyCap('mechanics', 0, `实检 ${errStats.mechCount} 处拼写/标点错误`);
        } else if (errStats.mechCount >= 1) {
          applyCap('mechanics', Math.max(0, mechDim.max - 1), `实检 ${errStats.mechCount} 处拼写/标点失误`);
        }
      }

      // 3. 香港英文考场专项规则（Chinglish / 语域错配 / 公式化衔接 / 照搬题干 / 全年级文体格式扣分）
      if (chinglishDetected && langDim && scores.language) {
        const capVal = langDim.max === 7 ? 5 : (langDim.max === 4 ? 3 : 2);
        applyCap('language', capVal, '出现典型港式/中式英文直译硬伤（Chinglish）');
        cappingAlerts.push('港式/中式直译提示（Chinglish）：存在明显母语迁移语病（如 Although...but / return back / Despite+从句 / lack of 作谓语等），已约束语言上限');
      }

      if (registerMismatchDetected) {
        if (isKs4) {
          applyCap('language', 5, '语域/语气与文体受众不匹配（Register Mismatch）');
        } else if (isKs3) {
          applyCap('features', 2, '语域/语气与文体受众不匹配');
          applyCap('language', 3, '语域不够得体');
        }
        cappingAlerts.push(`语域错配提醒（Register Mismatch）：部分用词或语气与「${genre.label}」受众规范不符`);
      }

      if (formulaicDetected && scores.organisation) {
        if (isKs4) {
          applyCap('organisation', 5, '衔接偏机械公式化（如过度套用常规连接词），暂不入 6–7 分有机衔接档');
        } else if (isKs3) {
          applyCap('organisation', 3, '衔接方式略显公式化');
        }
        if (isKs4 && scores.organisation.raw > 5) {
          cappingAlerts.push('考官衔接提示：段间过渡偏公式化，改用语义有机承转方可冲击组织 6–7 分');
        }
      }

      if (liftingDetected) {
        if (isKs4) {
          applyCap('content', 4, '存在照搬题干凑词（Prompt Lifting）');
          applyCap('language', 4, '大量照搬题干原句难以展示独立语言能力');
        } else if (isKs3 || spec.gradeKey === 'P4' || spec.gradeKey === 'P5') {
          applyCap('content', 2, '存在明显照搬题干原句');
          applyCap('language', 2, '大量照搬题干原句');
        } else {
          applyCap('content', 1, '存在明显照搬题目提示');
          applyCap('language', 1, '存在明显照搬题目提示');
        }
        cappingAlerts.push('照搬题干封顶（Prompt Lifting）：大段照抄题目原句凑词数，已按考场规则压顶内容与语言分');
      }

      if (missingFormat) {
        if (spec.capping && spec.capping.formatPenalty) {
          const fp = spec.capping.formatPenalty;
          if (scores[fp.dim] && scores[fp.dim].final > 0) {
            scores[fp.dim].final = Math.max(0, scores[fp.dim].final - fp.deduct);
            scores[fp.dim].capped = true;
            scores[fp.dim].reasons.push('文体格式缺失扣 1 分');
          }
          cappingAlerts.push(fp.label);
        } else if (isKs3 && scores.features) {
          applyCap('features', 2, '应用/书信/演讲等文体格式缺失');
          cappingAlerts.push('文体格式缺失（称呼、听众问候、小标题或落款不全）：文体特征最高 2 分');
        } else if (isKs4 && scores.organisation) {
          if (scores.organisation.final > 0) {
            scores.organisation.final = Math.min(5, Math.max(0, scores.organisation.final - 1));
            scores.organisation.capped = true;
            scores.organisation.reasons.push('文体格式缺失扣 1 分（最高 5 分）');
          }
          cappingAlerts.push('文体格式缺失（称呼/标题/致谢/落款不全）：组织项扣 1 分且不高于 5 分');
        }
      }

      // 4. 跨维度防倒挂联动（「以内容定基调」：全年级内容偏低时限制组织/语言/文体不得倒挂高分）
      const contentDim = spec.dimensions.find(d => d.key === 'content');
      if (contentDim && scores.content && scores.content.final === 0) {
        if (spec.capping && spec.capping.contentZeroCapsLanguage && scores.language) {
          applyCap('language', 0, '内容 0 分，语言同步记 0 分');
          if (!isOffTopic && !isCopyOnly) cappingAlerts.push('内容 0 分，语言同步记 0 分');
        } else if (!isOffTopic && !isCopyOnly) {
          if (isKs4) {
            applyCap('language', 3, '内容 0 分，触发跨维封顶');
            applyCap('organisation', 3, '内容 0 分，触发跨维封顶');
          } else if (isKs3) {
            applyCap('language', 2, '内容 0 分，触发跨维封顶');
            applyCap('organisation', 2, '内容 0 分，触发跨维封顶');
            applyCap('features', 0, '内容 0 分，文体同步记 0 分');
          }
        }
      } else if (contentDim && scores.content && !isOffTopic && !isCopyOnly) {
        const cRatio = scores.content.final / Math.max(1, contentDim.max);
        if (cRatio <= 0.3) {
          if (isKs4) {
            applyCap('organisation', 3, '内容处于 1–2 分低档，触发以内容定基调联动封顶');
            applyCap('language', 4, '内容严重单薄，语言上限联动约束至 4 分');
          } else if (isKs3) {
            applyCap('organisation', 2, '内容仅 1 分，组织上限联动封顶');
            applyCap('language', 2, '内容仅 1 分，语言上限联动封顶');
            applyCap('features', 2, '内容仅 1 分，文体上限联动封顶');
          } else {
            const orgDim = spec.dimensions.find(d => d.key === 'organisation');
            if (orgDim) applyCap('organisation', Math.max(1, Math.round(orgDim.max * 0.5)), '内容偏薄，组织上限联动约束');
          }
          cappingAlerts.push('跨维防倒挂规则：内容处于低档，组织与语言上限同步约束');
        } else if (isKs4 && scores.content.final === 3) {
          applyCap('organisation', 4, '内容仅 3/7，组织上限联动约束至 4 分');
          applyCap('language', 5, '内容仅 3/7，语言上限联动约束至 5 分');
        }
      }
    }

    const dimensions = spec.dimensions.map(dim => {
      const st = scores[dim.key];
      const descriptor = lookupBandDescriptor(dim, st.final);
      const bandLabel = resolveEnglishDimBandLabel(dim, st.final, blankDetected);
      const customNote = String(rawNotes[dim.key] || '').trim();
      const textOnlyHint = (dim.key === 'mechanics' && !hasHandwritingImage && !blankDetected && !customNote.includes('未附手写'))
        ? '（未附手写卷面照片，本项仅据拼写、大小写与标点评定）'
        : '';
      const capSuffix = st.capped && st.reasons.length ? `（已触发：${st.reasons.join('；')}）` : '';
      return {
        key: dim.key,
        name: dim.name,
        score: st.final,
        rawScore: st.raw,
        max: dim.max,
        bandLabel,
        capped: st.capped,
        descriptor,
        note: (customNote || descriptor) + textOnlyHint + capSuffix
      };
    });

    const totalScore = dimensions.reduce((sum, d) => sum + d.score, 0);
    const maxTotal = spec.maxTotal;
    const percentage = maxTotal > 0 ? Math.round((totalScore / maxTotal) * 100) : 0;
    const isBlankU = blankDetected;
    const dseLevel = isKs4 ? mapDse21ToLevel(totalScore, isOffTopic) : '';
    const schoolBand = !isKs4 && !isBlankU ? mapEnglishSchoolBand(percentage) : '';
    const lpfLevel = mapEnglishLpfLevel(spec.gradeKey, percentage, isBlankU);

    let scoreSummary = '';
    let levelBadge = '';
    if (isBlankU) {
      scoreSummary = 'U (空白卷)';
      levelBadge = `${spec.gradeKey} · U (空白卷 0/${maxTotal})`;
    } else if (isKs4) {
      scoreSummary = `${totalScore}/${maxTotal} · ${dseLevel}`;
      levelBadge = `${spec.gradeKey} · ${totalScore}/${maxTotal} 分 · 预估 ${dseLevel}`;
    } else {
      scoreSummary = `${totalScore}/${maxTotal} 分 (${percentage}%)`;
      const capTag = cappingAlerts.length ? ' · 已封顶' : '';
      levelBadge = `${spec.gradeKey} · ${schoolBand} · ${totalScore}/${maxTotal} 分（${percentage}%${capTag}）`;
    }

    // 映射 5 维雷达图分值（0~100）：主轴直映真实分，辅轴联动实检语域/衔接/错处数据（严禁无依据复制镜像或虚高兜底）
    const toPct = (dimKey, fallbackPct) => {
      if (isBlankU) return 0;
      const d = dimensions.find(x => x.key === dimKey);
      return d && d.max ? Math.max(0, Math.min(100, Math.round((d.score / d.max) * 100))) : fallbackPct;
    };
    const clampPct = (v) => Math.max(0, Math.min(100, Math.round(v)));
    const cPct = toPct('content', percentage);
    const lPct = toPct('language', percentage);
    const oPct = toPct('organisation', clampPct((cPct + lPct) / 2 - (formulaicDetected ? 12 : 0)));
    const mPct = toPct('mechanics', clampPct(lPct - errStats.mechCount * 14));
    const fPct = toPct('features', clampPct(oPct - (missingFormat ? 20 : 0) - (registerMismatchDetected ? 16 : 0)));

    const registerPen = (registerMismatchDetected ? 18 : 0) + (missingFormat ? 15 : 0);
    const cohesionPen = (formulaicDetected ? 14 : 0) + errStats.collocationCount * 7;
    const accuracyPen = errStats.majorCount * 10 + errStats.minorCount * 4;
    const detailPen = liftingDetected ? 20 : (wc < (spec.capping && spec.capping.minWords || 0) ? 14 : 0);

    const std = getActiveWritingContext('english', spec.grade).std;
    const radarNames = (std && std.radarDims && std.radarDims.length === 5)
      ? std.radarDims
      : ['内容', '语言', '组织', '语气文体', '衔接词汇'];
    const radarRawScores = isBlankU
      ? [0, 0, 0, 0, 0]
      : (spec.gradeKey === 'P1' || spec.gradeKey === 'P2'
          ? [cPct, lPct, mPct, clampPct(lPct - errStats.grammarCount * 8), clampPct(mPct - errStats.punctuationCount * 12)]
          : spec.gradeKey === 'P3' || spec.gradeKey === 'P6'
            ? [cPct, lPct, clampPct(cPct - detailPen), clampPct(lPct - errStats.collocationCount * 8 - (chinglishDetected ? 10 : 0)), clampPct((cPct + lPct) / 2 - Math.min(20, errStats.majorCount * 5))]
            : spec.gradeKey === 'P4' || spec.gradeKey === 'P5'
              ? [cPct, lPct, oPct, clampPct(Math.max(lPct > 0 ? 12 : 0, lPct - Math.min(20, errStats.majorCount * 5))), clampPct(oPct - registerPen - (formulaicDetected ? 10 : 0))]
              : isKs3
                ? [cPct, lPct, oPct, fPct, clampPct(lPct - Math.min(24, accuracyPen * 0.6))]
                : [cPct, lPct, oPct, clampPct(Math.min(lPct, Math.round((cPct + oPct) / 2)) - registerPen), clampPct(Math.round((lPct + oPct) / 2) - cohesionPen)]);

    const radar = radarNames.map((name, idx) => {
      const rawVal = Number(radarRawScores[idx]);
      const sc = isBlankU ? 0 : Math.max(0, Math.min(100, Number.isFinite(rawVal) ? rawVal : percentage));
      const g = sc >= 85 ? 'A' : sc >= 70 ? 'B' : sc >= 55 ? 'C' : 'D';
      const dimMatch = dimensions[idx] && idx < dimensions.length ? dimensions[idx] : null;
      return { name, grade: g, score: sc, warn: isBlankU || Boolean(dimMatch && dimMatch.capped) || sc < 60 };
    });

    return {
      spec,
      genre,
      dimensions,
      totalScore,
      maxTotal,
      percentage,
      wordCount: wc,
      sentenceCount,
      errorStats: errStats,
      isBlankU,
      isOffTopic: Boolean(isOffTopic),
      isCopyOnly: Boolean(isCopyOnly),
      missingFormat: Boolean(missingFormat),
      hasChinglish: chinglishDetected,
      hasRegisterMismatch: registerMismatchDetected,
      hasFormulaicLinkers: formulaicDetected,
      hasPromptLifting: liftingDetected,
      dseLevel,
      schoolBand,
      lpfLevel,
      scoreSummary,
      levelBadge,
      cappingAlerts,
      radar
    };
  }

  function getActiveWritingContext(subject, gradeOverride) {
    const subj = subject === 'english' ? 'english' : 'chinese';
    const profile = global.StudyProfile && typeof global.StudyProfile.getUserProfile === 'function'
      ? global.StudyProfile.getUserProfile()
      : { examSystem: '香港DSE考试体系', grade: '中六' };
    const grade = gradeOverride || profile.grade || '中六';
    const std = global.StudyProfile && typeof global.StudyProfile.getDseWritingStandard === 'function'
      ? global.StudyProfile.getDseWritingStandard(subj, grade)
      : {
          tier: 's6',
          grade,
          shortLabel: `${grade} · 标准`,
          scaleLabel: 'HKDSE 卷二标准',
          targetBand: '预期 Level 5',
          radarDims: subj === 'english'
            ? ['内容', '语言', '组织', '语气文体', '衔接词汇']
            : ['内容', '表达', '结构', '标点字体', '错别字'],
          summaryLine: 'HKDSE 写作评核标准',
          criteriaBullets: []
        };
    return { profile, grade, std };
  }

  function countEssayWords(text, subject) {
    const clean = String(text || '').trim();
    if (!clean) return 0;
    if (subject === 'english') {
      const words = clean.match(/[A-Za-z0-9'-]+/g);
      return words ? words.length : clean.length;
    }
    return clean.replace(/\s+/g, '').length;
  }

  /**
   * 统一构建 4 段式名师总评结构（定档综述 / 亮点剖析 / 失分诊断 / 升格路径）
   * 严格立足学生实际作答与真实评分数据，绝不输出与得分矛盾的模板夸奖
   */
  function buildStructuredOverallSections({
    subject,
    grade,
    std,
    rubricEval,
    wordCount = 0,
    pageCount = 1,
    typos = [],
    radar = [],
    oneStrength = '',
    nextStepGoal = '',
    overallReview = ''
  }) {
    const isEn = subject === 'english';
    const typoList = Array.isArray(typos) ? typos : [];
    const typoCount = typoList.length;
    const pageTag = pageCount > 1 ? `（共 ${pageCount} 页）` : '';
    const unit = isEn ? '词' : '字';

    if (rubricEval) {
      const {
        spec, dimensions, totalScore, maxTotal, percentage, dseLevel,
        cappingAlerts, isBlankU, isOffTopic, isCopyOnly
      } = rubricEval;
      const dimLine = dimensions.map(d => {
        const showBand = !isEn && spec.maxTotal === 100 && d.bandLabel && d.key !== 'typos' && d.key !== 'mechanics';
        return `${d.name.split(' ')[0]} ${d.score}/${d.max}${showBand ? `(${d.bandLabel})` : ''}`;
      }).join(' · ');
      const capText = cappingAlerts.length
        ? `；触发考场规则提示（${cappingAlerts.join('；')}）`
        : '';

      if (isBlankU) {
        return [
          {
            tag: '定档综述',
            tone: 'blue',
            text: `本次提交未检出有效作文作答（0 ${unit}），按【${spec.grade} ${spec.gradeKey}】考场标准评为 U（0/${maxTotal} 分）。`
          },
          {
            tag: '亮点剖析',
            tone: 'green',
            text: '当前未检测到可评价的有效作答内容，暂无亮点可供提取。'
          },
          {
            tag: '失分诊断',
            tone: 'amber',
            text: '整卷无有效正文内容（或照片未能识别出文字），各维度均按空白卷计 0 分。'
          },
          {
            tag: '升格路径',
            tone: 'indigo',
            text: nextStepGoal || `请先完成符合【${spec.grade}】篇幅要求（${spec.suggestedLength}）的完整作答，并确保拍摄清晰后再重新提交批改。`
          }
        ];
      }

      const sortedDims = dimensions.slice().sort((a, b) => (a.score / Math.max(1, a.max)) - (b.score / Math.max(1, b.max)));
      const weakest = sortedDims[0];
      const strongest = sortedDims[sortedDims.length - 1];
      const strongestRatio = strongest ? (strongest.score / Math.max(1, strongest.max)) : 0;

      let strengthText = String(oneStrength || '').trim();
      if (!strengthText) {
        if (isCopyOnly) {
          strengthText = '本次作答以抄写题目或提示语为主，尚未形成学生独立构思的有效内容亮点。';
        } else if (isOffTopic) {
          strengthText = strongest && strongestRatio >= 0.4
            ? `文章偏离题目要求，但基础书面表达仍具一定可读性（${strongest.name.split(' ')[0]} ${strongest.score}/${strongest.max}：${strongest.note}）。`
            : '本次作答明显偏离题目核心要求，暂未形成切题的内容亮点。';
        } else if (strongest && strongestRatio >= 0.5) {
          strengthText = `相对稳健之处在「${strongest.name.split(' ')[0]}」（${strongest.score}/${strongest.max}）：${strongest.note}`;
        } else {
          strengthText = `当前各维度均处于起步偏弱区间（总分 ${totalScore}/${maxTotal}），尚待围绕题目补足基本要点与通顺句式。`;
        }
      }

      const typoSummary = typoCount
        ? (isEn
            ? `实检 ${typoCount} 处语法/拼写扣分点（如 ${typoList.slice(0, 3).map(t => `${t.wrong} → ${t.fix}`).join('、')}）`
            : `实检 ${typoCount} 处错别字/用词扣分点（如 ${typoList.slice(0, 3).map(t => `${t.wrong} → ${t.fix}`).join('、')}）`)
        : '';
      const weakSummary = weakest
        ? `当前主要失分项在「${weakest.name.split(' ')[0]}」（${weakest.score}/${weakest.max}）：${weakest.note}`
        : '';
      const diagParts = [
        cappingAlerts.length ? `已触发考场封顶/提醒：${cappingAlerts.join('；')}` : '',
        typoSummary,
        weakSummary
      ].filter(Boolean);
      const diagText = diagParts.length
        ? diagParts.join('；') + '。'
        : `对照【${spec.gradeKey}】更高档位标准，仍需结合各维度得分实证进一步打磨细节与准确度。`;

      const goalText = String(nextStepGoal || '').trim() || (
        weakest
          ? `优先补强当前最薄弱的「${weakest.name.split(' ')[0]}」（目前 ${weakest.score}/${weakest.max}）${typoCount ? `，并逐一订正上述 ${typoCount} 处实检错处` : ''}，对照【${spec.gradeKey}】评分档位逐项落实修改。`
          : `对照【${spec.gradeKey}】考场评分标准，针对实检失分项逐句修订。`
      );

      const rankLabel = dseLevel
        ? `预估 ${dseLevel}`
        : (rubricEval.schoolBand
            ? `${rubricEval.schoolBand}${isEn && rubricEval.lpfLevel ? ` · ${rubricEval.lpfLevel}` : ''} · 得分率 ${percentage}%`
            : `得分率 ${percentage}%`);
      const genreSuffix = rubricEval.genre && rubricEval.genre.label ? `，体裁识别为「${rubricEval.genre.label}」` : '';

      return [
        {
          tag: '定档综述',
          tone: 'blue',
          text: `全文共 ${wordCount} ${unit}${pageTag}${genreSuffix}，总分 ${totalScore}/${maxTotal} 分（${rankLabel}），分项表现：${dimLine}${capText}。`
        },
        {
          tag: '亮点剖析',
          tone: 'green',
          text: strengthText
        },
        {
          tag: '失分诊断',
          tone: 'amber',
          text: diagText
        },
        {
          tag: '升格路径',
          tone: 'indigo',
          text: goalText
        }
      ];
    }

    return [
      {
        tag: '定档综述',
        tone: 'blue',
        text: `全文实测 ${wordCount} ${unit}${pageTag}。`
      }
    ];
  }

  /**
   * 统一构建全年级（小一~中六）与中英文双科一致的 2 个核心扩展模块：
   * 1) 审题立意与篇章剖析（structureAnalysis）
   * 2) 表达升格示范（expressionUpgrades）
   * 严格立足学生真实作答数据：严禁插入任何与学生原文无关的固定范句或模板夸奖！
   */
  function buildDseFullReviewExtras({
    subject,
    tier,
    grade,
    wordCount = 0,
    paragraphCount = 0,
    typos = [],
    sentences = [],
    radar = [],
    rubricEval = null,
    oneStrength = '',
    nextStepGoal = '',
    essayPrompt = '',
    promptAudit = '',
    structureAnalysisItems = null,
    expressionUpgrades = null,
    isCustom = false
  }) {
    const isEn = subject === 'english';
    const typoList = Array.isArray(typos) ? typos : [];
    const typoCount = typoList.length;
    const sentList = Array.isArray(sentences) ? sentences : [];

    // 仅从学生真实分句中提取不重复、且原句与润色句确实不同的升格项（绝不编造虚假原句！）
    const buildGroundedUpgradesFromSentences = () => {
      const seenOrig = new Set();
      const ordered = [
        ...sentList.filter(s => s && s.type !== 'good'),
        ...sentList.filter(s => s && s.type === 'good')
      ];
      const out = [];
      for (let i = 0; i < ordered.length && out.length < 3; i++) {
        const s = ordered[i];
        const orig = String(s.original || '').trim();
        const pol = String(s.polished || '').trim();
        if (!orig || !pol || orig === pol) continue;
        if (seenOrig.has(orig)) continue;
        seenOrig.add(orig);
        out.push({
          tag: String(s.tag || (isEn ? '原句表达升格' : '原句辞章升格')),
          original: orig,
          upgraded: pol,
          tip: String(s.suggestion || '').trim()
        });
      }
      return out;
    };

    const resolvedUpgrades = Array.isArray(expressionUpgrades) && expressionUpgrades.length
      ? expressionUpgrades
      : buildGroundedUpgradesFromSentences();

    if (isEn) {
      const resolvedEval = rubricEval || evaluateEnglishEssayRubric({
        grade,
        wordCount,
        sentenceCount: sentList.length,
        typos: typoList,
        typoCount
      });
      const { spec, dimensions, isBlankU, isOffTopic, isCopyOnly, cappingAlerts } = resolvedEval;
      const contentDim = dimensions.find(d => d.key === 'content');
      const orgDim = dimensions.find(d => d.key === 'organisation');
      const featDim = dimensions.find(d => d.key === 'features');
      const langDim = dimensions.find(d => d.key === 'language');
      const mechDim = dimensions.find(d => d.key === 'mechanics');

      const ratioOf = (d) => (d && d.max ? d.score / d.max : 0);
      const paraDesc = paragraphCount > 0 ? `，实分 ${paragraphCount} 段` : '';
      const enGenreLabel = resolvedEval.genre && resolvedEval.genre.label ? `，识别文体：${resolvedEval.genre.label}` : '';
      const enPromptAuditInfo = String(promptAudit || '').trim()
        ? ` 【审题核查】${String(promptAudit).trim()}`
        : (String(essayPrompt || '').trim() ? ` 【指定题目】${String(essayPrompt).trim()}。` : '');

      const defaultStructureItems = isBlankU
        ? [
            {
              tag: '审题与内容',
              title: '未检出有效作答（0 词）',
              status: '空白卷 U',
              warn: true,
              detail: `未识别出学生有效作答文本（0 词），依据【${spec.gradeKey}】标准按空白卷评为 U（0/${resolvedEval.maxTotal} 分）。`
            }
          ]
        : [
            {
              tag: '审题与内容',
              title: `切题度与要点展开（内容 ${contentDim ? `${contentDim.score}/${contentDim.max}${contentDim.bandLabel ? ` · ${contentDim.bandLabel}` : ''}` : '-'}）`,
              status: isCopyOnly ? '仅抄题目' : (isOffTopic ? '离题封顶' : (resolvedEval.hasPromptLifting ? '照搬题干' : ((contentDim && contentDim.bandLabel) || (ratioOf(contentDim) >= 0.7 ? '切题较充分' : (ratioOf(contentDim) >= 0.5 ? '要点尚可' : '内容偏薄'))))),
              warn: isCopyOnly || isOffTopic || Boolean(resolvedEval.hasPromptLifting) || Boolean(contentDim && contentDim.capped) || ratioOf(contentDim) < 0.6,
              detail: `全文实测 ${wordCount} 词（${spec.gradeKey} 建议 ${spec.suggestedLength}）${enGenreLabel}。${(contentDim && contentDim.note) || ''}${enPromptAuditInfo}`
            },
            {
              tag: '篇章脉络',
              title: orgDim
                ? `段落结构与衔接（组织 ${orgDim.score}/${orgDim.max}${orgDim.bandLabel ? ` · ${orgDim.bandLabel}` : ''}）`
                : `句段连贯度（实测 ${sentList.length || 0} 句${paraDesc}）`,
              status: orgDim
                ? (resolvedEval.hasFormulaicLinkers ? '衔接套路' : (resolvedEval.missingFormat ? '格式缺失' : (orgDim.bandLabel || (ratioOf(orgDim) >= 0.7 ? '结构较清' : '衔接一般'))))
                : (ratioOf(contentDim) >= 0.7 ? '句意连贯' : '连贯待强'),
              warn: Boolean(resolvedEval.hasFormulaicLinkers) || Boolean(resolvedEval.missingFormat) || (orgDim ? (Boolean(orgDim.capped) || ratioOf(orgDim) < 0.6) : ratioOf(contentDim) < 0.6),
              detail: orgDim
                ? `全文${paragraphCount > 0 ? `共 ${paragraphCount} 段，` : ''}组织维度实得 ${orgDim.score}/${orgDim.max} 分：${orgDim.note}`
                : `当前年级官方以内容与语言两维评核，全文 ${wordCount} 词${paraDesc}；${(contentDim && contentDim.note) || ''}`
            },
            {
              tag: '语言与规范',
              title: featDim
                ? `文体与语言准确度（语言 ${langDim ? `${langDim.score}/${langDim.max}` : '-'} · 文体 ${featDim.score}/${featDim.max}）`
                : (mechDim
                    ? `语言与书写拼写（语言 ${langDim ? `${langDim.score}/${langDim.max}` : '-'} · 书写 ${mechDim.score}/${mechDim.max}）`
                    : `语言准确度与语域（语言 ${langDim ? `${langDim.score}/${langDim.max}${langDim.bandLabel ? ` · ${langDim.bandLabel}` : ''}` : '-'}）`),
              status: resolvedEval.hasRegisterMismatch
                ? '语域错配'
                : (resolvedEval.hasChinglish
                    ? '港式直译'
                    : (typoCount >= 3 ? `实检 ${typoCount} 处扣分` : ((langDim && langDim.bandLabel) || (ratioOf(langDim) >= 0.7 ? '语言较稳' : '准确度待修')))),
              warn: typoCount >= 3 || Boolean(resolvedEval.hasChinglish) || Boolean(resolvedEval.hasRegisterMismatch) || ratioOf(langDim) < 0.6 || Boolean(featDim && ratioOf(featDim) < 0.6) || cappingAlerts.some(a => a.includes('格式')),
              detail: [
                langDim ? `语言实得 ${langDim.score}/${langDim.max} 分：${langDim.note}` : '',
                featDim ? `文体特征实得 ${featDim.score}/${featDim.max} 分：${featDim.note}` : '',
                mechDim ? `书写与拼写实得 ${mechDim.score}/${mechDim.max} 分：${mechDim.note}` : '',
                typoCount ? `实检 ${typoCount} 处语法/拼写扣分点（含 ${resolvedEval.errorStats ? resolvedEval.errorStats.majorCount : 0} 处严重硬伤，如 ${typoList.slice(0, 3).map(t => `${t.wrong} → ${t.fix}`).join('、')}）。` : ''
              ].filter(Boolean).join(' ')
            }
          ];

      const modules = [
        {
          key: 'structureAnalysis',
          title: '审题立意与篇章剖析',
          badge: `${spec.gradeKey} · ${spec.isOfficial ? '官方标准' : '校本标准'}`,
          items: Array.isArray(structureAnalysisItems) && structureAnalysisItems.length
            ? structureAnalysisItems
            : defaultStructureItems
        }
      ];
      if (!isBlankU && resolvedUpgrades.length) {
        modules.push({
          key: 'expressionUpgrades',
          title: '表达升格示范',
          badge: isCustom ? '基于原作升格' : `${spec.grade}升格对照`,
          items: resolvedUpgrades
        });
      }

      return {
        levelBadge: resolvedEval.levelBadge,
        rubricEval: resolvedEval,
        stageModules: modules
      };
    }

    // ==================== 中文作文（小一~中六统一架构，严格基于实作数据） ====================
    const resolvedZhEval = rubricEval || evaluateChineseEssayRubric({
      grade,
      wordCount,
      sentenceCount: sentList.length,
      radar,
      typoCount
    });
    const {
      spec: zhSpec,
      dimensions: zhDims,
      levelBadge: zhLevelBadge,
      isBlankU: zhBlank,
      isOffTopic: zhOffTopic,
      isCopyOnly: zhCopyOnly
    } = resolvedZhEval;

    const findDim = (k) => zhDims.find(d => d.key === k);
    const ratioOf = (d) => (d && d.max ? d.score / d.max : 0);
    const isKs4 = zhSpec.tier === 's4' || zhSpec.tier === 's5' || zhSpec.tier === 's6';
    const cDim = findDim('content');
    const eDim = findDim('expression');
    const sDim = findDim('structure');
    const mDim = findDim('mechanics');
    const tDim = findDim('typos');
    const minW = (zhSpec.capping && zhSpec.capping.minWords) || 0;
    const shortWarn = minW > 0 && wordCount < minW;
    const paraInfo = paragraphCount > 0 ? `，共 ${paragraphCount} 段` : '';
    const genreLabel = resolvedZhEval.genre && resolvedZhEval.genre.label ? `，识别体裁：${resolvedZhEval.genre.label}` : '';
    const promptAuditInfo = String(promptAudit || '').trim()
      ? ` 【审题核查】${String(promptAudit).trim()}`
      : (String(essayPrompt || '').trim() ? ` 【指定题目】${String(essayPrompt).trim()}。` : '');

    const defaultZhStructure = zhBlank
      ? [
          {
            tag: '审题与立意',
            title: '未检出有效作答（0 字）',
            status: '空白卷 U',
            warn: true,
            detail: `未识别出学生有效正文（0 字），按【${zhSpec.grade} ${zhSpec.gradeKey}】考场标准计 U（0/${resolvedZhEval.maxTotal} 分）。`
          }
        ]
      : [
          {
            tag: '审题与立意',
            title: `切题立意与材料充实度（${cDim ? `${cDim.name} ${cDim.score}/${cDim.max}${cDim.bandLabel ? ` · ${cDim.bandLabel}` : ''}` : ''}）`,
            status: zhCopyOnly ? '仅抄题目' : (zhOffTopic ? '离题封顶' : ((cDim && cDim.bandLabel && zhSpec.maxTotal === 100) ? cDim.bandLabel : (ratioOf(cDim) >= 0.65 ? '切题较实' : (ratioOf(cDim) >= 0.5 ? '立意尚平' : '内容偏薄')))),
            warn: zhCopyOnly || zhOffTopic || Boolean(cDim && cDim.capped) || ratioOf(cDim) < (isKs4 ? 0.55 : 0.6),
            detail: `全文实测 ${wordCount} 字${paraInfo}${genreLabel}。${(cDim && cDim.note) || ''}${promptAuditInfo}`
          },
          {
            tag: '章法与详略',
            title: `脉络推进与详略把控（${sDim ? `${sDim.name} ${sDim.score}/${sDim.max}${sDim.bandLabel ? ` · ${sDim.bandLabel}` : ''}` : ''}）`,
            status: shortWarn ? `不足 ${minW} 字` : (resolvedZhEval.hasRedundancy ? '中段略冗' : ((sDim && sDim.bandLabel && zhSpec.maxTotal === 100) ? sDim.bandLabel : (ratioOf(sDim) >= 0.65 ? '章法较稳' : '结构待强'))),
            warn: shortWarn || Boolean(resolvedZhEval.hasRedundancy) || Boolean(sDim && sDim.capped) || ratioOf(sDim) < (isKs4 ? 0.55 : 0.6),
            detail: [
              shortWarn ? `实测 ${wordCount} 字低于 ${zhSpec.grade} 基本成篇门槛（${minW} 字），内容与结构已按考场规则受限。` : '',
              sDim ? `${sDim.name}实得 ${sDim.score}/${sDim.max} 分：${sDim.note}` : ''
            ].filter(Boolean).join(' ')
          },
          {
            tag: '辞章与标字',
            title: `语言表达与字词规范（${eDim ? `${eDim.name} ${eDim.score}/${eDim.max}${eDim.bandLabel ? `·${eDim.bandLabel}` : ''}` : ''}${mDim ? ` · ${mDim.name} ${mDim.score}/${mDim.max}` : ''}${tDim ? ` · ${tDim.name} ${tDim.score}/${tDim.max}` : ''}）`,
            status: (tDim && tDim.score <= 1) || typoCount >= 3 ? `实检 ${typoCount} 处错字` : ((eDim && eDim.bandLabel && zhSpec.maxTotal === 100) ? eDim.bandLabel : (ratioOf(eDim) >= 0.65 ? '表达较顺' : '辞章待炼')),
            warn: (tDim ? tDim.score <= 1 : false) || typoCount >= 3 || Boolean(resolvedZhEval.hasCantoneseColloquial) || Boolean(resolvedZhEval.hasSloganEnding) || ratioOf(eDim) < (isKs4 ? 0.55 : 0.6),
            detail: [
              eDim ? `${eDim.name}实得 ${eDim.score}/${eDim.max} 分：${eDim.note}` : '',
              mDim ? `${mDim.name}实得 ${mDim.score}/${mDim.max} 分：${mDim.note}` : '',
              typoCount ? `实检 ${typoCount} 处错别字/用词扣分点（如 ${typoList.slice(0, 3).map(t => `${t.wrong} → ${t.fix}`).join('、')}）。` : (tDim ? `${tDim.name}实得 ${tDim.score}/${tDim.max} 分。` : '')
            ].filter(Boolean).join(' ')
          }
        ];

    const zhModules = [
      {
        key: 'structureAnalysis',
        title: '审题立意与篇章剖析',
        badge: `${zhSpec.gradeKey} · ${zhSpec.isOfficial ? '官方标准' : '校本标准'}`,
        items: Array.isArray(structureAnalysisItems) && structureAnalysisItems.length
          ? structureAnalysisItems
          : defaultZhStructure
      }
    ];
    if (!zhBlank && resolvedUpgrades.length) {
      zhModules.push({
        key: 'expressionUpgrades',
        title: '表达升格示范',
        badge: isCustom ? '基于原作升格' : `${zhSpec.grade}辞章升格`,
        items: resolvedUpgrades
      });
    }

    return {
      levelBadge: zhLevelBadge,
      rubricEval: resolvedZhEval,
      stageModules: zhModules
    };
  }

  Object.assign(Engine, {
    HK_CHINESE_NINE_BANDS,
    CHINESE_GENRE_PROFILES,
    resolveChineseGenre,
    resolveChineseNineBand,
    mapChineseSchoolBand,
    HK_CHINESE_RUBRICS_P1_S6,
    getChineseRubricSpec,
    buildChineseRubricPromptBlock,
    evaluateChineseEssayRubric,
    ENGLISH_GENRE_PROFILES,
    resolveEnglishGenre,
    mapEnglishSchoolBand,
    mapEnglishLpfLevel,
    resolveEnglishDimBandLabel,
    classifyEnglishErrors,
    HK_ENGLISH_RUBRICS_P1_S6,
    getEnglishRubricSpec,
    buildEnglishRubricPromptBlock,
    evaluateEnglishEssayRubric,
    buildRubricScoreSchemaHint,
    getActiveWritingContext,
    countEssayWords,
    buildStructuredOverallSections,
    buildDseFullReviewExtras
  });
})(window);
