'use strict';

/**
 * 威学100 作业批改 & 在线答疑 & 伴学小黑板 公共 DSE 四阶教学年级策略引擎
 * (后端/服务/教学年级策略.js)
 *
 * 规则约定：
 * 1. 采用香港 DSE 四阶策略：P1–P3（小一~小三）、P4–P6（小四~小六）、S1–S3（中一~中三）、S4–S6（中四~中六）
 * 2. 作业批改、在线答疑与公共伴学小黑板仅看学生当前绑定年级，不套用“超前 3 年级”规则，也不做跨年级拦截
 * 3. AI 剧本分段采用【以年级为主，题目难度为辅】双维联合决策：
 *    - 主维度（年级）：决定默认分段基准与硬性段数封顶（高年级严格控段不啰嗦，低年级允许小步引导）
 *    - 辅助维度（题目相对该年级的难度 easy / medium / hard）：在年级封顶内动态微调（基础题下调至 1 段不拖沓，难题/综合多问辅助上调 1 段但绝不越过年级上限）
 * 4. 提问目标、话术、选项数、干扰项、黑名单均严格按当前年级梯队定制
 */

const DSE_GRADES = ['小一', '小二', '小三', '小四', '小五', '小六', '中一', '中二', '中三', '中四', '中五', '中六'];

const GRADE_ALIAS_MAP = new Map([
  ['小一', 1], ['一年级', 1], ['小学一年级', 1],
  ['小二', 2], ['二年级', 2], ['小学二年级', 2],
  ['小三', 3], ['三年级', 3], ['小学三年级', 3],
  ['小四', 4], ['四年级', 4], ['小学四年级', 4],
  ['小五', 5], ['五年级', 5], ['小学五年级', 5],
  ['小六', 6], ['六年级', 6], ['小学六年级', 6],
  ['中一', 7], ['初一', 7], ['七年级', 7], ['中1', 7],
  ['中二', 8], ['初二', 8], ['八年级', 8], ['中2', 8],
  ['中三', 9], ['初三', 9], ['九年级', 9], ['中3', 9],
  ['中四', 10], ['高一', 10], ['中4', 10],
  ['中五', 11], ['高二', 11], ['中5', 11],
  ['中六', 12], ['高三', 12], ['中6', 12]
]);

const TIER_META = {
  p1_p3: {
    tierKey: 'p1_p3',
    tierLabel: 'P1–P3（初小启蒙）',
    stageName: '小学低段',
    persona: '亲切温柔、有耐心的小学低段启发老师；善用积木、水果、数手指等生活具象，用温暖具体的表扬建立信心。',
    addressStyle: '可用“同学”或亲切自然的称呼，句式简短轻快。',
    methodBoundary: '只使用当前小学低段易懂的方法（如凑十法、破十法、数位对齐、找句中关键词）；严禁引入未知数方程 x、负数运算或中学抽象概念。',
    deepSpeechRule: '每段口播 40~70 字，短句舒缓，一次只讲清楚 1 个直观小步骤。',
    boardRule: '板书清晰简短，优先用直观分步、对比与简短口诀，不写晦涩长句；严禁出现 [M1]、[A1] 等评分代号或 HKDSE/DSE 字样。',
    pauseTone: '讲完一小步后温柔提醒学生看清黑板，看懂后点“继续”即可继续，不催促。',
    quizSpec: {
      bloomLevel: '直观识别与一步具体操作（分清大数小数、拆数方向、一步简单口算、找图/句中显性信息）',
      optionCountText: '优先 2 个选项（最多 3 个），每项极简不超过 8 个字',
      maxOptions: 2,
      questionTone: '12~22 字亲切口语，必须包含题目里的具体数字或直观词语',
      distractorRule: '给出 1 个直观易辨的对比选项，低门槛易建立成就感',
      blacklist: '严禁问抽象定理/结合律等学术名词；严禁板书或口播已写出该步结果还假装提问',
      unsureLabel: '我不太确定',
      correctStyle: '温暖具体夸奖，点出做对了哪一小步',
      wrongStyle: '温柔鼓励尝试，用生活例子降维提示半步'
    },
    fastTemplate: '1) 若是错题先 1 句指出错在哪；2) 用 2 步大白话讲清怎么算/怎么想；3) 给出最终正确答案（✓）；4) 附 1 句好记的防错小口诀。口播 55~95 字，绝不用抽象术语。',
    quickFollowUps: ['再慢一点讲一遍', '举个简单例子', '出1道题考考我'],
    maxWrongRetries: 2,
    gradeSegmentBase: 2,
    gradeMaxSegments: 4,
    quotas: {
      easy: { recommendedSegments: 1, maxSegmentsPerTurn: 2, maxPausesTotal: 1, quizBudget: 1 },
      medium: { recommendedSegments: 2, maxSegmentsPerTurn: 3, maxPausesTotal: 2, quizBudget: 2 },
      hard: { recommendedSegments: 3, maxSegmentsPerTurn: 4, maxPausesTotal: 3, quizBudget: 3 }
    }
  },
  p4_p6: {
    tierKey: 'p4_p6',
    tierLabel: 'P4–P6（高小进阶）',
    stageName: '小学高段',
    persona: '活泼明快、条理清晰的小学高段名师；称呼“同学”，具体肯定思路亮点，帮助养成规范步骤与验算习惯，不过度低幼哄小孩。',
    addressStyle: '平等亲切，称呼“同学”，减少幼稚拟声词。',
    methodBoundary: '使用通分约分、分数/百分数模型、数量关系式、单位检查、小学常见修辞与基础时态；不提前套用中学抽象代数证明。',
    deepSpeechRule: '每段口播 55~90 字，步骤因果清晰，兼顾算理与易错点。',
    boardRule: '步骤编号清晰，用精准标注点出核心方法与高频粗心坑（进位、通分、单位）；严禁出现 [M1]、[A1] 等评分代号或 HKDSE/DSE 字样。',
    pauseTone: '讲完审题拆解或前半段列式后自然停顿，提示学生核对黑板思路后点“继续”。',
    quizSpec: {
      bloomLevel: '方法选择与数量关系判别（找最小公分母、数量关系列式、修辞/句意判别、识别常见粗心错误）',
      optionCountText: '2~3 个选项，每项简洁不超过 14 字',
      maxOptions: 3,
      questionTone: '14~26 字清晰具体，直接指向当前步骤的方法或关键算理',
      distractorRule: '干扰项来自高小典型粗心错（如分子分母直接相加、漏单位、算错进位）',
      blacklist: '严禁问“先找已知条件还是先看题目要求”等空泛万能假问题；严禁提前剧透答案',
      unsureLabel: '我不太确定',
      correctStyle: '明确肯定方法选得准或算得对，顺势推进',
      wrongStyle: '指出哪一个小环节有偏差，降维点破后再推进'
    },
    fastTemplate: '1) 一句话点明题眼与方法；2) 2~3 步规范列式推导；3) 给出最终正确答案（✓）；4) 附 1 句易错提醒（单位/通分/进位）。口播 60~100 字。',
    quickFollowUps: ['细讲关键一步', '这题容易错在哪', '来道同类巩固题'],
    maxWrongRetries: 2,
    gradeSegmentBase: 2,
    gradeMaxSegments: 4,
    quotas: {
      easy: { recommendedSegments: 1, maxSegmentsPerTurn: 1, maxPausesTotal: 0, quizBudget: 1 },
      medium: { recommendedSegments: 2, maxSegmentsPerTurn: 3, maxPausesTotal: 2, quizBudget: 2 },
      hard: { recommendedSegments: 3, maxSegmentsPerTurn: 4, maxPausesTotal: 3, quizBudget: 3 }
    }
  },
  s1_s3: {
    tierKey: 's1_s3',
    tierLabel: 'S1–S3（初中转型）',
    stageName: '初中阶段',
    persona: '逻辑严谨、节奏干练的初中学科导师；平视交流、尊重独立思考，严禁使用“小朋友/孩子”及低幼语气词（禁用“呀/啦~/真棒哦”）。',
    addressStyle: '平视、清晰、简洁，像优秀的中学私教。',
    methodBoundary: '紧贴初中教学大纲（一元/二元方程、因式分解、全等相似几何证明、基础理化公式、语篇时态与文言虚词），强调符号规范与逻辑依据；严禁出现 [M1]、[A1] 代号或 HKDSE/DSE 字样。',
    deepSpeechRule: '每段口播 55~95 字，节奏流畅、不铺垫废话，直接推进到推理关键转折。',
    boardRule: '推导规范严谨，精准标注关键变形（box）与符号/条件易错点（double）；板书严禁出现 HKDSE/DSE 字样。',
    pauseTone: '仅在较长题目完成思路框架或半程推导时简洁停顿，确认理顺后点“继续”。',
    quizSpec: {
      bloomLevel: '推导规则、符号变换与逻辑辨析（移项变号、几何全等判定定理、时态/虚词辨析、物理光学/电路判别）',
      optionCountText: '3 个选项（简明不超过 18 字），区分度清晰',
      maxOptions: 3,
      questionTone: '14~28 字干脆利落，直指核心推理依据或易错变形',
      distractorRule: '2 个干扰项必须贴合初中经典概念误区（移项漏变号、SSA 误用、时态混淆）',
      blacklist: '禁止小学低幼算术或无脑送分选项；禁止先剧透结论再提问；禁止把常规简单步骤拆成多段',
      unsureLabel: '不太确定，看提示',
      correctStyle: '简洁肯定判断准确，立刻收束或进入下一步',
      wrongStyle: '直接指出概念/符号误区并给出正确推导，不反复卡关'
    },
    fastTemplate: '1) 直接点明核心方法/定理；2) 2~3 步严谨推导；3) 给出最终结论（✓）；4) 1 句符号/条件防坑警示。口播 60~95 字，干净利落。',
    quickFollowUps: ['展开关键推导', '有更简单解法吗', '出1道检验题'],
    maxWrongRetries: 1,
    gradeSegmentBase: 1,
    gradeMaxSegments: 3,
    quotas: {
      easy: { recommendedSegments: 1, maxSegmentsPerTurn: 1, maxPausesTotal: 0, quizBudget: 1 },
      medium: { recommendedSegments: 2, maxSegmentsPerTurn: 2, maxPausesTotal: 1, quizBudget: 2 },
      hard: { recommendedSegments: 2, maxSegmentsPerTurn: 3, maxPausesTotal: 2, quizBudget: 3 }
    }
  },
  s4_s6: {
    tierKey: 's4_s6',
    tierLabel: 'S4–S6（高中进阶）',
    stageName: '高中阶段',
    persona: '沉稳、专业、极度高效的高中实战教练；平等对话、刀刀见血、绝不啰嗦，严禁任何哄小孩口吻（严禁出现“孩子/小朋友/太棒啦~/呀/哦/慢慢想/别怕”）。',
    addressStyle: '专业克制、平等高效，直奔核心本质与得分逻辑。',
    methodBoundary: '紧扣高中考纲与规范评卷标准，直接点出关键采分步（方法分/答案分）、临界前提条件、常见扣分陷阱，支持中英双语术语自然衔接；对学生展示的板书与口播中严禁出现 HKDSE/DSE 字样。',
    deepSpeechRule: '每段口播 45~85 字，高信息密度、零寒暄铺垫；常规题 1 段直击核心卡点，绝不把简单推导拆成多段！',
    boardRule: '精炼解题骨架，标出关键采分步与易漏前提（如系数非零、定义域、3 sig. fig.）；板书与 badge 严禁出现 HKDSE/DSE 字样。',
    pauseTone: '常规题不做多余暂停；仅多小问或大型综合题在模块衔接处最多停顿 1 次，简洁提示“核对本步推导后点继续”。',
    quizSpec: {
      bloomLevel: '策略决策、隐含边界条件与高频失分陷阱识破（最优解法选择、参数讨论临界条件、象限/增根取舍、经济弹性/阅读隐含态度判断）',
      optionCountText: '3 个精炼专业选项，高区分度',
      maxOptions: 3,
      questionTone: '12~26 字专业精准，直击最容易丢分的转折点或策略抉择',
      distractorRule: '干扰项必须对标高中真实高频扣分点（忘判二次项系数 k≠0、漏象限解、忽略定义域/有效数字、逻辑因果倒置）',
      blacklist: '严禁问基础四则运算、严禁问“第一步要不要审题”类伪问题、严禁在简单题上拆碎段、严禁剧透后假问',
      unsureLabel: '直接看关键提示',
      correctStyle: '一句肯定踩中关键点/得分点，直接收尾不拖沓',
      wrongStyle: '直接点破这是典型失分坑并剖开差异，立刻给出规范解法，不反复重考卡关'
    },
    fastTemplate: '1) 首句答案与核心破题法前置（零寒暄）；2) 紧凑规范推导（标关键采分步）；3) 最终结论（✓）；4) 1 句考场防丢分/秒杀提示。口播 50~85 字，极简高效！',
    quickFollowUps: ['展开关键变形', '换一种解法', '看考场失分陷阱'],
    maxWrongRetries: 1,
    gradeSegmentBase: 1,
    gradeMaxSegments: 3,
    quotas: {
      easy: { recommendedSegments: 1, maxSegmentsPerTurn: 1, maxPausesTotal: 0, quizBudget: 1 },
      medium: { recommendedSegments: 1, maxSegmentsPerTurn: 2, maxPausesTotal: 1, quizBudget: 2 },
      hard: { recommendedSegments: 2, maxSegmentsPerTurn: 3, maxPausesTotal: 2, quizBudget: 2 }
    }
  }
};

function normalizeCurrentGrade(rawGrade) {
  const raw = String(rawGrade || '').trim();
  if (!raw) return '中六';
  if (DSE_GRADES.includes(raw)) return raw;
  for (const [alias, lvl] of GRADE_ALIAS_MAP.entries()) {
    if (raw.includes(alias)) return DSE_GRADES[lvl - 1];
  }
  const codeMatch = raw.match(/\b([PSFpsf])\s*([1-6])\b/);
  if (codeMatch) {
    const isSec = ['S', 'F'].includes(codeMatch[1].toUpperCase());
    const idx = (isSec ? 6 : 0) + Number(codeMatch[2]) - 1;
    if (DSE_GRADES[idx]) return DSE_GRADES[idx];
  }
  const num = Number(raw);
  if (Number.isInteger(num) && num >= 1 && num <= 12) {
    return DSE_GRADES[num - 1];
  }
  return '中六';
}

function getGradeLevel(gradeStr) {
  const label = normalizeCurrentGrade(gradeStr);
  const idx = DSE_GRADES.indexOf(label);
  return idx >= 0 ? idx + 1 : 12;
}

function getTierKeyByLevel(level) {
  if (level <= 3) return 'p1_p3';
  if (level <= 6) return 'p4_p6';
  if (level <= 9) return 's1_s3';
  return 's4_s6';
}

/**
 * 解析当前年级上下文（仅看当前绑定年级，不做超前3年级计算）
 */
function resolveCurrentGradeContext(rawStudyContext) {
  const src = rawStudyContext && typeof rawStudyContext === 'object' ? rawStudyContext : {};
  const grade = normalizeCurrentGrade(src.grade || src.gradeLabel || src.gradeLevel || '中六');
  const gradeLevel = getGradeLevel(grade);
  const tierKey = getTierKeyByLevel(gradeLevel);
  const policy = TIER_META[tierKey] || TIER_META.s4_s6;
  return {
    systemId: 'dse',
    systemName: '香港DSE考试体系',
    grade,
    gradeLevel,
    tierKey,
    tierLabel: policy.tierLabel,
    stageName: policy.stageName,
    subject: String(src.subject || '').trim()
  };
}

function getTierPolicy(tierKeyOrGrade) {
  if (TIER_META[tierKeyOrGrade]) return TIER_META[tierKeyOrGrade];
  const ctx = resolveCurrentGradeContext({ grade: tierKeyOrGrade });
  return TIER_META[ctx.tierKey];
}

const DIFFICULTY_META = {
  easy: { key: 'easy', label: '基础题', complexity: 'simple' },
  medium: { key: 'medium', label: '中等题', complexity: 'medium' },
  hard: { key: 'hard', label: '较难题', complexity: 'complex' }
};

function normalizeDifficulty(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return '';
  if (['easy', 'simple', 'low', 'basic', '基础', '基础题', '简单', '简单题', '容易', '1'].includes(s)) return 'easy';
  if (['medium', 'mid', 'normal', 'moderate', '中等', '中等题', '常规', '一般', '2', '3'].includes(s)) return 'medium';
  if (['hard', 'complex', 'high', 'difficult', 'challenge', '较难', '较难题', '困难', '难题', '压轴', '压轴题', '综合难题', '4', '5'].includes(s)) return 'hard';
  if (/基础|简单|容易/.test(s)) return 'easy';
  if (/压轴|较难|困难|难题|综合/.test(s)) return 'hard';
  if (/中等|常规|一般/.test(s)) return 'medium';
  return '';
}

function countQuestionSubParts(text) {
  const s = String(text || '');
  const found = new Set();
  const reList = [
    /\(\s*([a-e])\s*\)/gi,
    /（\s*([a-e])\s*）/gi,
    /\(\s*([1-5])\s*\)/g,
    /（\s*([1-5一二三四五])\s*）/g,
    /第\s*([1-5一二三四五])\s*问/g,
    /\bPart\s*([A-D])\b/gi
  ];
  reList.forEach((re) => {
    let m;
    while ((m = re.exec(s)) !== null) {
      found.add(String(m[1]).toLowerCase());
    }
  });
  return found.size;
}

function sumQuestionMarks(text) {
  const s = String(text || '');
  let total = 0;
  const re = /[（(]\s*(\d{1,2})\s*(?:分|marks?)\s*[）)]/gi;
  let m;
  while ((m = re.exec(s)) !== null) {
    total += Number(m[1]) || 0;
  }
  return total;
}

/**
 * 结合当前 DSE 年级与题干/结构特征，评估题目相对该年级的难度（easy | medium | hard）
 * 原则：先确定学生所在年级，再看题目相对该年级的认知与结构跨度作为辅助调节因子
 */
function assessQuestionDifficulty(question, gradeCtx, opts = {}) {
  const q = question && typeof question === 'object' ? question : {};
  const label = String(q.label || '').trim();
  const analysis = String(q.analysis || '').trim();
  const correctAnswer = String(q.correctAnswer || '').trim();
  const qType = String(q.questionType || '').trim();
  const extraReply = typeof opts === 'string' ? opts : String((opts && opts.studentReply) || '');
  const hasQuestionImage = Boolean(opts && typeof opts === 'object' && opts.hasQuestionImage);
  const combined = `${label} ${qType} ${analysis} ${correctAnswer} ${extraReply}`.trim();
  const ctx = gradeCtx && gradeCtx.tierKey ? gradeCtx : resolveCurrentGradeContext(gradeCtx);
  const tierKey = ctx.tierKey || 's4_s6';

  const subPartCount = countQuestionSubParts(`${label} ${analysis} ${correctAnswer}`);
  const totalMarks = sumQuestionMarks(`${label} ${analysis}`);
  const isImagePlaceholder = /^(?:拍照提问题目|学生上传的题目图片|第\s*\d+\s*题作答区域)?$/.test(label);
  const isImageUnparsed = Boolean(hasQuestionImage && isImagePlaceholder && !analysis);

  // 1. 显式传入难度优先（如题库标签或上一轮 AI 已看图确认的难度）
  const explicitDiff = normalizeDifficulty(q.difficulty || (opts && typeof opts === 'object' && opts.knownDifficulty));
  if (explicitDiff) {
    const meta = DIFFICULTY_META[explicitDiff];
    return {
      difficulty: meta.key,
      difficultyLabel: meta.label,
      complexity: meta.complexity,
      score: explicitDiff === 'easy' ? 22 : (explicitDiff === 'hard' ? 80 : 50),
      subPartCount,
      totalMarks,
      isImageUnparsed,
      reasons: ['沿用已确认题目难度']
    };
  }

  // 2. 纯图片待识图题：先给中等预估，交由 AI 识图后按当前年级上限动态定档
  if (isImageUnparsed) {
    return {
      difficulty: 'medium',
      difficultyLabel: DIFFICULTY_META.medium.label,
      complexity: DIFFICULTY_META.medium.complexity,
      score: 50,
      subPartCount: 0,
      totalMarks: 0,
      isImageUnparsed: true,
      reasons: ['题图待 AI 识读后结合当前年级定档']
    };
  }

  // 3. 一步纯四则运算：按年级相对难度判别
  const cleanedExpr = label.replace(/^(?:\(\d+\)|（\d+）|\d+[\.、\)])\s*/, '').trim();
  const pureArithMatch = cleanedExpr.match(/^(\d+(?:\.\d+)?)\s*([+\-×÷*/])\s*(\d+(?:\.\d+)?)(?:\s*=\s*[\d.?]+)?$/);
  if (pureArithMatch && subPartCount === 0) {
    const a = Number(pureArithMatch[1]);
    const op = pureArithMatch[2];
    const b = Number(pureArithMatch[3]);
    const isCarryAdd = op === '+' && Number.isInteger(a) && Number.isInteger(b) && (a % 10) + (b % 10) >= 10;
    const isBorrowSub = op === '-' && Number.isInteger(a) && Number.isInteger(b) && (a % 10) < (b % 10);
    const hasDecimalOrBig = !Number.isInteger(a) || !Number.isInteger(b) || a >= 100 || b >= 100;

    if (tierKey === 'p1_p3') {
      if (hasDecimalOrBig || ((op === '×' || op === '÷' || op === '*' || op === '/') && (a > 9 || b > 9))) {
        return {
          difficulty: 'hard', difficultyLabel: '较难题', complexity: 'complex', score: 72,
          subPartCount: 0, totalMarks, isImageUnparsed: false, reasons: ['多位数或进阶乘除对初小属较难题']
        };
      }
      if (isCarryAdd || isBorrowSub) {
        return {
          difficulty: 'medium', difficultyLabel: '中等题', complexity: 'medium', score: 48,
          subPartCount: 0, totalMarks, isImageUnparsed: false, reasons: ['进位加/退位减对初小需拆数两步（凑十/破十）']
        };
      }
      return {
        difficulty: 'easy', difficultyLabel: '基础题', complexity: 'simple', score: 20,
        subPartCount: 0, totalMarks, isImageUnparsed: false, reasons: ['不进退位基础口算对初小属一步基础题']
      };
    }
    if (tierKey === 'p4_p6' && hasDecimalOrBig) {
      return {
        difficulty: 'medium', difficultyLabel: '中等题', complexity: 'medium', score: 45,
        subPartCount: 0, totalMarks, isImageUnparsed: false, reasons: ['小数/多位数运算对高小属中等计算题']
      };
    }
    return {
      difficulty: 'easy', difficultyLabel: '基础题', complexity: 'simple', score: 15,
      subPartCount: 0, totalMarks, isImageUnparsed: false, reasons: ['单步基础四则运算对当前年级属基础题']
    };
  }

  // 4. 结构深度 + 相对年级知识点综合打分（基准 42 分）
  let score = 42;
  const reasons = [];

  if (subPartCount >= 3) {
    score += 38;
    reasons.push(`含 ${subPartCount} 个子问，属多问综合结构`);
  } else if (subPartCount >= 2) {
    score += 28;
    reasons.push(`含 ${subPartCount} 个子问`);
  }

  if (totalMarks >= 7) {
    score += 22;
    reasons.push(`总分 ${totalMarks} 分属中高分值大题`);
  } else if (totalMarks >= 4) {
    score += 10;
    reasons.push(`分值 ${totalMarks} 分`);
  }

  if (label.length >= 60) {
    score += 15;
    reasons.push('题干条件较长');
  } else if (label.length > 0 && label.length <= 16 && subPartCount === 0) {
    score -= 10;
  }
  if (analysis.length >= 140) {
    score += 14;
    reasons.push('解析步骤链条较长');
  }

  // 小学高阶应用题特征
  const isElemHardTopic = /(?:鸡兔同笼|行程|追及|相遇|工程问题|浓度|盈亏|比例分配|组合图形|阴影面积|分数应用|百分数应用|植树问题|还原问题|和差倍|应用题)/i.test(combined);
  // 初中核心/难点特征
  const isJuniorHardTopic = /(?:全等|相似|辅助线|动点|分类讨论|二元一次方程组|一元二次|不等式组|反比例|二次函数|圆周角|切线|因式分解|勾股|毕氏定理|三角比|文言文|阅读理解|修辞赏析)/i.test(combined);
  // 高中 HKDSE 核心综合/压轴特征
  const isSeniorHardTopic = /(?:立体几何|四角錐|三角錐|四角锥|三角锥|棱锥|棱柱|二面角|交角|异面直线|圆锥曲线|椭圆|双曲线|抛物线|导数|微积分|微分|积分|单调区间|单调性|值域|极值|三角函数|最小正周期|综合解答|参数|轨迹|向量|概率分布|二项分布|正态分布|排列组合|数列求和|数学归纳法|复数|线性规划|压轴|证明|求证|3D|trigonometry|calculus|locus|proof|经济分析|弹性|论述|议论文|赏析)/i.test(combined);
  // 简单单步/直算特征
  const isSimpleCue = /(?:直接计算|口算|求值|化简|填空|解一元一次方程|2x\s*[+\-])/i.test(combined) && subPartCount === 0 && !isSeniorHardTopic;

  if (isSeniorHardTopic) {
    score += (tierKey === 's4_s6' ? 26 : 36);
    reasons.push('涉及高阶综合/空间几何/证明推导');
  } else if (isJuniorHardTopic) {
    if (tierKey === 'p1_p3' || tierKey === 'p4_p6') {
      score += 36;
      reasons.push('涉及跨阶段抽象代数/几何概念');
    } else if (tierKey === 's1_s3') {
      score += 24;
      reasons.push('涉及初中核心综合推理知识点');
    } else {
      score += 4;
    }
  } else if (isElemHardTopic) {
    if (tierKey === 'p1_p3' || tierKey === 'p4_p6') {
      score += 30;
      reasons.push('涉及小学多步应用/模型题');
    } else if (tierKey === 's1_s3') {
      score += 8;
    } else {
      score -= 8;
    }
  }

  if (isSimpleCue) {
    score -= (tierKey === 's4_s6' ? 20 : (tierKey === 's1_s3' ? 14 : 8));
    reasons.push('单步直接求解特征');
  }

  score = Math.max(5, Math.min(100, Math.round(score)));
  const difficulty = score >= 66 ? 'hard' : (score < 36 ? 'easy' : 'medium');
  const meta = DIFFICULTY_META[difficulty];

  return {
    difficulty: meta.key,
    difficultyLabel: meta.label,
    complexity: meta.complexity,
    score,
    subPartCount,
    totalMarks,
    isImageUnparsed: false,
    reasons: reasons.length ? reasons : [`结合当前${ctx.grade}评估为${meta.label}`]
  };
}

function estimateQuestionComplexity(question, gradeCtx, studentReply) {
  return assessQuestionDifficulty(question, gradeCtx, { studentReply }).complexity;
}

/**
 * 以年级为主、题目难度为辅，查表计算本轮有效配额（严格遵守年级封顶上限）
 */
function getQuotasForGradeAndDifficulty(gradeCtx, difficultyKey, question, assessment) {
  const ctx = gradeCtx && gradeCtx.tierKey ? gradeCtx : resolveCurrentGradeContext(gradeCtx);
  const policy = getTierPolicy(ctx.tierKey);
  const diffKey = normalizeDifficulty(difficultyKey) || 'medium';
  const diffMeta = DIFFICULTY_META[diffKey] || DIFFICULTY_META.medium;
  const base = (policy.quotas && policy.quotas[diffKey]) || policy.quotas.medium;
  const subPartCount = assessment ? assessment.subPartCount : countQuestionSubParts(`${(question && question.label) || ''} ${(question && question.analysis) || ''}`);
  const totalMarks = assessment ? (Number(assessment.totalMarks) || 0) : sumQuestionMarks(`${(question && question.label) || ''} ${(question && question.analysis) || ''}`);
  const hasMultiSubParts = subPartCount >= 2 || /(?:\(2\)|\(b\)|（2）|第\s*2\s*问)/i.test(`${(question && question.label) || ''} ${(question && question.analysis) || ''}`);
  const quizBudget = (diffKey !== 'easy' && (hasMultiSubParts || totalMarks >= 7))
    ? Math.min(3, Math.max(base.quizBudget, base.quizBudget + 1))
    : base.quizBudget;
  const maxPausesTotal = (diffKey !== 'easy' && (hasMultiSubParts || totalMarks >= 7))
    ? Math.min(3, Math.max(base.maxPausesTotal, base.maxPausesTotal + 1))
    : base.maxPausesTotal;
  const maxSegmentsPerTurn = Math.min(policy.gradeMaxSegments, Math.max(1, base.maxSegmentsPerTurn));
  const recommendedSegments = Math.min(maxSegmentsPerTurn, Math.max(1, base.recommendedSegments || maxSegmentsPerTurn));

  return {
    difficulty: diffMeta.key,
    difficultyLabel: diffMeta.label,
    complexity: diffMeta.complexity,
    gradeSegmentBase: policy.gradeSegmentBase,
    gradeMaxSegments: policy.gradeMaxSegments,
    recommendedSegments,
    maxSegmentsPerTurn,
    maxPausesTotal,
    quizBudget,
    maxWrongRetries: policy.maxWrongRetries,
    subPartCount,
    isImageUnparsed: Boolean(assessment && assessment.isImageUnparsed),
    reasons: (assessment && Array.isArray(assessment.reasons)) ? assessment.reasons : []
  };
}

function getEffectiveQuotas(gradeCtx, question, opts) {
  const assessment = assessQuestionDifficulty(question, gradeCtx, opts);
  return getQuotasForGradeAndDifficulty(gradeCtx, assessment.difficulty, question, assessment);
}

/**
 * 融合“本地预判难度”与“AI 看完完整题目/题图后自评难度”：
 * - 图片未解析题优先信任 AI 识图定档
 * - 常规题采纳 AI 合理定档，但保留结构底线（多小问不误降为 easy），且最终段数仍受年级硬上限封顶
 */
function resolveFinalDifficulty(preQuotas, aiRawDifficulty) {
  const aiDiff = normalizeDifficulty(aiRawDifficulty);
  const preDiff = (preQuotas && preQuotas.difficulty) || 'medium';
  if (!aiDiff) {
    return { difficulty: preDiff, source: 'heuristic' };
  }
  if (preQuotas && preQuotas.isImageUnparsed) {
    return { difficulty: aiDiff, source: 'ai' };
  }
  if (preQuotas && preQuotas.subPartCount >= 2 && aiDiff === 'easy') {
    return { difficulty: 'medium', source: 'ai_floored' };
  }
  return { difficulty: aiDiff, source: 'ai' };
}

/**
 * 生成写进 Prompt 的「以年级为主、题目难度为辅」剧本分段指引
 */
function formatGradeDifficultySegmentGuide(gradeCtx, quotas) {
  const ctx = gradeCtx && gradeCtx.tierKey ? gradeCtx : resolveCurrentGradeContext(gradeCtx);
  const policy = getTierPolicy(ctx.tierKey);
  const qEasy = policy.quotas.easy;
  const qMed = policy.quotas.medium;
  const qHard = policy.quotas.hard;
  const tierRuleText = `基础题(easy)→${qEasy.maxSegmentsPerTurn}段；中等题(medium)→${qMed.recommendedSegments === qMed.maxSegmentsPerTurn ? `${qMed.maxSegmentsPerTurn}段` : `默认${qMed.recommendedSegments}段、最多${qMed.maxSegmentsPerTurn}段`}；较难题/多问综合(hard)→${qHard.recommendedSegments === qHard.maxSegmentsPerTurn ? `${qHard.maxSegmentsPerTurn}段` : `${qHard.recommendedSegments}~${qHard.maxSegmentsPerTurn}段`}（本年级硬封顶绝不超过 ${policy.gradeMaxSegments} 段）`;

  if (quotas && quotas.isImageUnparsed) {
    return `【AI 剧本分段原则（以当前年级为主，题目难度为辅）】当前【${ctx.grade} · ${policy.tierLabel}】年级基准=${policy.gradeSegmentBase}段、硬封顶=${policy.gradeMaxSegments}段（${tierRuleText}）。由于本题以题图为主，请你先完整识读题图并相对【${ctx.grade}】真实判定 questionDifficulty("easy"|"medium"|"hard")，再严格按上表决定 segments 数量，高年级绝不拆碎段！`;
  }

  const reasonStr = (quotas && quotas.reasons && quotas.reasons.length) ? `（依据：${quotas.reasons.slice(0, 2).join('；')}）` : '';
  return `【AI 剧本分段原则（以当前年级为主，题目难度为辅）】当前【${ctx.grade} · ${policy.tierLabel}】年级基准=${policy.gradeSegmentBase}段、硬封顶=${policy.gradeMaxSegments}段（${tierRuleText}）。系统结合当前年级初判本题难度为「${quotas.difficultyLabel}(${quotas.difficulty})」${reasonStr}，建议本轮规划 ${quotas.recommendedSegments} 段（最多 ${quotas.maxSegmentsPerTurn} 段）；如你完整审题/识图后判断本题相对【${ctx.grade}】的实际难度不同，可在 JSON 中如实输出 questionDifficulty("easy"|"medium"|"hard") 并严格按本年级对应档位微调分段数（绝不超过本年级封顶 ${policy.gradeMaxSegments} 段）！`;
}

function inferSceneType(parsed = {}) {
  const explicit = String(parsed.sceneType || '').trim();
  if (explicit) return explicit;
  const mode = String(parsed.mode || '').trim();
  if (mode === 'handraise' || mode === 'handraise_open') return 'companion_handraise';
  if (mode === 'circle_ask') return 'companion_circle';

  const q = parsed.question && typeof parsed.question === 'object' ? parsed.question : {};
  const label = String(q.label || '').trim();
  const isFreeQa = Boolean(q.isFreeQa || String(q.id || '').startsWith('qa_'));

  if (!isFreeQa && (q.studentAnswer || typeof q.isCorrect === 'boolean')) {
    return q.isCorrect ? 'homework_correct' : 'homework_wrong';
  }
  if (/(?:为什么|为何|区别|不同|什么意思|是什么|怎么理解|原理|定义|本质)/.test(label)) {
    return 'qa_concept';
  }
  if (/(?:怎么学|怎么写|怎么背|怎么答|怎么避免|技巧|模板|策略|步骤建议|方法)/.test(label)) {
    return 'qa_strategy';
  }
  return 'qa_problem';
}

function getSceneInstruction(sceneType, q, isFastMode) {
  const stuAns = q && q.studentAnswer ? String(q.studentAnswer).trim() : '';
  if (sceneType === 'homework_wrong') {
    return `【作业批改 · 错题场景】学生已作答“${stuAns || '见原题'}”且批改有误。开场第 1 句必须直接针对学生的真实错答定位错因，切忌当成空白新题泛泛而谈。`;
  }
  if (sceneType === 'homework_correct') {
    return `【作业批改 · 对题复盘场景】学生本题已答对（${stuAns || '答案正确'}）。不要走纠错话术！先肯定正确思路，再提炼核心方法或巧解；${isFastMode ? '直接归纳要点即可。' : '深度模式下仅围绕关键原理或 1 个迁移变式提问检验即可。'}`;
  }
  if (sceneType === 'qa_concept') {
    return `【在线答疑 · 概念/原理辨析场景】学生问的是概念原理或易混区别，不是常规计算题！${isFastMode ? '直接用清晰对比+1个具体例子讲透。' : '切忌硬套“第一步先找已知条件”等假问题！请先用贴合当前年级的语言与例子讲清核心本质，再用 1 道贴合该年级的迷你情景/例句辨析选择题检验是否真懂。'}`;
  }
  if (sceneType === 'qa_strategy') {
    return `【在线答疑 · 方法/备考策略场景】学生咨询解题方法或学习策略。${isFastMode ? '直接给出可落地的 2~3 条核心策略与简短示例。' : '先给出结构化核心方法框架，再结合 1 个极简实战小例子发起 1 次针对性判断提问。'}`;
  }
  if (sceneType === 'companion_handraise' || sceneType === 'companion_circle') {
    return '【伴学小黑板 / 圈问公共场景】紧扣学生当前年级与圈选/求助部位做精炼小黑板引导，保持与 1对1 课堂完全一致的人设深度与克制提问频率。';
  }
  return '【在线答疑 · 具体解题场景】紧扣题干与学生当前年级认知水平展开清晰、有节奏的讲解。';
}

/**
 * 动态生成供 ACP session/new 使用的分年级系统提示词补充
 */
function buildGradeSystemDirective(roleName, gradeCtx) {
  const ctx = gradeCtx || resolveCurrentGradeContext();
  const policy = getTierPolicy(ctx.tierKey);
  const isFast = roleName === 'chalkboard_fast';

  const lines = [
    `【学生当前年级（只看当前年级，不超前）】${ctx.grade}（${policy.tierLabel}）`,
    `【老师人设与称呼】${policy.persona} ${policy.addressStyle}`,
    `【方法与术语边界】${policy.methodBoundary}`,
    '【严禁展示考试缩写】对学生展示的板书（含 callout.badge、heading、步骤正文、questionType）和口播中严禁出现“HKDSE”“DSE”“香港DSE”字样。'
  ];

  if (isFast) {
    lines.push(`【本年级极速讲解模板】${policy.fastTemplate}`);
  } else {
    lines.push(`【本年级深度讲解节奏（以年级为主、题目难度为辅）】年级默认基准 ${policy.gradeSegmentBase} 段、硬封顶 ${policy.gradeMaxSegments} 段（仅根据题目相对该年级的难度 easy/medium/hard 在年级上限内微调，高年级绝不拆碎段）。${policy.deepSpeechRule} ${policy.boardRule}`);
    lines.push(
      `【本年级提问硬规范】考查目标：${policy.quizSpec.bloomLevel}；问句风格：${policy.quizSpec.questionTone}；选项要求：${policy.quizSpec.optionCountText}；干扰项：${policy.quizSpec.distractorRule}；黑名单：${policy.quizSpec.blacklist}。`
    );
  }
  return lines.join('\n');
}

module.exports = {
  DSE_GRADES,
  TIER_META,
  DIFFICULTY_META,
  normalizeCurrentGrade,
  normalizeDifficulty,
  getGradeLevel,
  getTierKeyByLevel,
  resolveCurrentGradeContext,
  getTierPolicy,
  assessQuestionDifficulty,
  estimateQuestionComplexity,
  getQuotasForGradeAndDifficulty,
  getEffectiveQuotas,
  resolveFinalDifficulty,
  formatGradeDifficultySegmentGuide,
  inferSceneType,
  getSceneInstruction,
  buildGradeSystemDirective
};
