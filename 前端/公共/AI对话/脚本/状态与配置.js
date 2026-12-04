/**
 * 威学100 AI 对话全局状态、常量、学段边界配置与离线同源门禁 (公共/AI对话/脚本/状态与配置.js)
 */
(function (global) {
  'use strict';
  const ctx = (global.__AiDialogCtx = global.__AiDialogCtx || {});

  ctx.DOCK_ORB_SELECTOR = '[data-node-id="1:624"], [data-node-id="114:934"] > div, [data-ai-orb="dock"]';
  ctx.DSE_GRADES = ['小一', '小二', '小三', '小四', '小五', '小六', '中一', '中二', '中三', '中四', '中五', '中六'];
  ctx.MAX_UPWARD_SPAN = 3;
  ctx.AI_DIALOG_HISTORY_KEY = 'weixue_ai_dialog_history_v2';
  ctx.AI_AUTO_SPEAK_KEY = 'weixue_ai_auto_speak_v1';
  ctx.IS_FILE_PROTOCOL = global.location.protocol === 'file:';
  ctx.FILE_MIC_ASKED_TOKEN = '__AI_FILE_MIC_ASKED__';

  const WAKE_PHRASE_PATTERNS = [
    /(?:你好|嗨|hi|hey)[，,、\s]*(?:AI|ai|爱|艾)?[，,、\s]*(?:助教|主叫|住教|朱教|助交)/i,
    /AI[，,、\s]*(?:助教|主叫|住教|朱教|助交)/i,
    /你好[，,、\s]*(?:萌兔|萌图|蒙兔|梦兔|猛兔|萌途|蒙图)/i,
    /你好[，,、\s]*(?:威学|微学|为学|维学|唯学|伟学)/i,
    /你好[，,、\s]*(?:小威|小微|小伟|晓威|晓微|小维|小为)/i,
    /你好[，,、\s]*兔子/i,
    /你好[，,、\s]*(?:兔兔|图图|涂涂|吐吐)/i
  ];

  const STAGE_WAKE_PROMPTS = {
    p1: ['凑十法怎么算？', '小一看图写话技巧', '自然拼读怎么学？', '帮我批改作业'],
    p1_p3: ['两位数进位加法怎么算？', '小学看图写话技巧', '英文句子怎么连词？', '帮我批改作业'],
    p4_p6: ['分数加减怎么通分？', '英文日记格式规范', '记叙文怎么抓中心？', '帮我批改作业'],
    s1_s3: ['一元一次方程移项', '文言文“之”字用法', '现在完成时怎么用？', '帮我批改作业'],
    s4_s6: ['二次函数怎么找顶点？', 'DSE口语Part A技巧', '十二篇文言文考点', '帮我批改作业']
  };

  const STAGE_STARTER_CHIPS = {
    p1: [
      '凑十法怎么算 9 + 5？',
      '怎么写出通顺的小一看图写话？',
      '自然拼读短元音 a 怎么拼读？'
    ],
    p1_p3: [
      '两位数进位加法怎么算不容易出错？',
      '怎么把小狗的看图写话写得更生动？',
      '英文句子里什么时候用 is 和 are？'
    ],
    p4_p6: [
      '异分母分数加减怎么快速找公分母？',
      '小学英文书信和日记怎么分段才规范？',
      '记叙文怎么准确概括中心思想？'
    ],
    s1_s3: [
      '一元一次方程移项怎么避免符号出错？',
      '文言文里“之”字常见有哪些用法？',
      '英语现在完成时和一般过去时怎么区分？'
    ],
    s4_s6: [
      '二次函数配方法怎么快速找顶点和最值？',
      'HKDSE 英语口语 Part A 怎么自然回应组员？',
      'HKDSE 中文十二篇文言文怎么梳理高频考点？'
    ]
  };

  const OFFLINE_LEARNING_ANSWERS = {
    '凑十法怎么算 9 + 5？': '算 9 + 5 可以用“凑十法”哦！看到 9 就想 1，把 5 分成 1 和 4，先算 9 + 1 = 10，再算 10 + 4 = 14，这样是不是又快又准呀？',
    '凑十法怎么算？': '凑十法口诀是“看大数，分小数，凑成十，加剩数”！比如算 8 + 6，把 6 分成 2 和 4，先算 8 + 2 = 10，再算 10 + 4 = 14 哦！',
    '怎么写出通顺的小一看图写话？': '写小一看图写话记住“四要素小口诀”：什么时候、谁、在哪里、在干什么！先写一句话交代画面主角和动作，再加一句颜色或心情就特别棒啦！',
    '小一看图写话技巧': '写小一看图写话先按顺序看清时间、地点、人物和动作，用“谁在哪里干什么，心情怎么样”把句子写完整，不会的字先拼一拼再查字典哦！',
    '自然拼读短元音 a 怎么拼读？': '自然拼读里短元音 a 常发张大嘴的 /æ/ 音，就像 cat、bag、hat 里的读音。你可以跟着读 c-a-t -> cat，多拼几组很快就能记住啦！',
    '自然拼读怎么学？': '自然拼读可以先记 5 个元音字母 a、e、i、o、u 的短音，再用“辅音 + 元音 + 辅音”拼小单词，比如 c-a-t、p-e-n，每天练 5 个就很棒！',
    '两位数进位加法怎么算？': '两位数进位加法记住：相同数位要对齐，从个位加起，个位满十就向十位进 1，记得把进位的“小 1”标出来再加十位哦！',
    '两位数进位加法怎么算不容易出错？': '列竖式时先把个位和十位上下对齐，个位满十就在十位右下角写一个小“1”做记号，算十位时别忘了把这个进位 1 加上去！',
    '怎么把小狗的看图写话写得更生动？': '写小狗可以加上它的样子、动作和声音！比如“圆溜溜的眼睛”“摇着尾巴跑过来”，句子一下子就活起来啦！',
    '小学看图写话技巧': '看图写话先用“时间 + 人物 + 地点 + 事情”把主干写清楚，再加上动作或表情细节，最后用一句开心或感动的感受收尾！',
    '英文句子里什么时候用 is 和 are？': '口诀来啦：单数和 he / she / it 用 is，比如 She is happy；复数和 you / we / they 用 are，比如 They are students！',
    '英文句子怎么连词？': '小学常用这几个连词：表示并列用 and（和），表示原因用 because（因为），表示转折用 but（但是），按时间顺序可以用 first 和 then！',
    '分数加减怎么通分？': '异分母分数加减先找两个分母的最小公倍数作公分母，再把分子分母同时乘同一个数变成同分母，最后分子相加减、结果化到最简哦！',
    '异分母分数加减怎么快速找公分母？': '先看大数是不是小数的倍数，如果是，大数就是公分母；如果两数互质，直接相乘；否则用短除法求出最小公倍数就行啦！',
    '小学英文书信和日记怎么分段才规范？': '小学英文日记和书信通常分 2 到 3 段：第一段写清楚背景或目的，中间段写 2 到 3 个具体细节和感受，结尾记得加上祝福或期待回复，书信还要注意称呼和署名格式哦！',
    '英文日记格式规范': '英文日记左上角写日期和星期，右边可以写天气，正文一般用一般过去时记录当天发生的事和你的心情感受！',
    '记叙文怎么准确概括中心思想？': '可以套用公式：“通过写……（主要事件），表现了……（人物品质或作者情感）”，写完再对照开头和结尾的抒情点题句核对一下！',
    '记叙文怎么抓中心？': '抓记叙文中心重点看三处：文章题目、人物在关键时刻的语言动作，以及结尾总结抒情的句子，把它们连起来就不容易跑偏！',
    '一元一次方程移项怎么避免符号出错？': '记住一句话：“移项必变号，不移不变号”！把含未知数的项移到左边、常数移到右边时，跨过等号正负号一定要取反，移完顺手代回原方程验算一遍！',
    '一元一次方程移项': '跨过等号移项时“+”变“-”、“-”变“+”，没跨过等号的项保持原符号不变，最后把解代回原式检验左右两边是否相等！',
    '文言文里“之”字常见有哪些用法？': '“之”常见四种用法：① 代词“他/它”；② 结构助词“的”或主谓间取消独立性；③ 动词“到、往”；④ 凑足音节或宾语前置标志，无实义。',
    '文言文“之”字用法': '判断“之”的用法可以看前后词性：在动词后多是代词“他/它”，在两名词间多为“的”，在地点前常作动词“到、往”，在主谓之间常取消句子独立性！',
    '英语现在完成时和一般过去时怎么区分？': '一般过去时强调“过去某个具体时间做了某事”（如 yesterday），和现在无关；现在完成时（have/has + 过去分词）强调过去动作对现在的影响或从过去持续到现在！',
    '现在完成时怎么用？': '现在完成时结构是 have/has + 过去分词，常搭配 already、yet、since、for 使用，用来表达“已经完成”或“从过去一直持续到现在”的状态！',
    '二次函数怎么找顶点？': '把 y = ax² + bx + c 配方成 y = a(x - h)² + k 的顶点式，就能直接看出顶点坐标是 (h, k)，对称轴是 x = h；或者用公式 h = -b/(2a) 再代回求 k！',
    '二次函数配方法怎么快速找顶点和最值？': '抓住“提取二次项系数 + 补全一次项系数一半的平方”两步！比如 y = 2x² - 8x + 5 化为 2(x - 2)² - 3，就能一眼看出顶点 (2, -3) 和最小值 -3！',
    'DSE口语Part A技巧': '在 DSE Paper 4 Part A 中，可用三步衔接法：先礼貌肯定组员（I see your point about...），再补充或提出另一视角（Building on that...），最后抛问带动讨论（What do you think?）！',
    'HKDSE 英语口语 Part A 怎么自然回应组员？': '回应组员时别只说 I agree，可以顺着对方的关键词加上原因或例子，例如 Building on what you said, another benefit is...，互动分就会明显提升！',
    '十二篇文言文考点': 'HKDSE 十二篇指定文言文复习时，建议先抓每篇的核心主旨、论证手法（如对比/比喻/举例）和高频实词虚词，再对照往届跨篇比较题一起巩固！',
    'HKDSE 中文十二篇文言文怎么梳理高频考点？': '可以把十二篇按“儒道思想、借古讽今、写景抒情”分类整理，重点背熟核心金句、主旨词和常见文言虚词例句，做题时会更快定位得分点！',
    '帮我批改作业': '没问题！你可以先说说具体卡在哪一道题，或者去【AI老师 → 作业批改】拍照上传作业，我会一步步带你分析解题思路！'
  };

  function getStoredRawProfile() {
    if (global.StudyProfile && typeof global.StudyProfile.getUserProfile === 'function') {
      return global.StudyProfile.getUserProfile();
    }
    try {
      const raw = global.localStorage && global.localStorage.getItem('weixue_user_profile_v1');
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function fallbackNormalizeGrade(rawGrade) {
    const raw = String(rawGrade || '').trim();
    if (!raw) return '中六';
    if (ctx.DSE_GRADES.includes(raw)) return raw;
    const cnMatch = raw.match(/(小[一二三四五六]|中[一二三四五六])/);
    if (cnMatch && ctx.DSE_GRADES.includes(cnMatch[1])) return cnMatch[1];
    const codeMatch = raw.match(/\b([PSps])\s*([1-6])\b/);
    if (codeMatch) {
      const idx = (codeMatch[1].toUpperCase() === 'S' ? 6 : 0) + Number(codeMatch[2]) - 1;
      if (ctx.DSE_GRADES[idx]) return ctx.DSE_GRADES[idx];
    }
    return '中六';
  }

  ctx.getCurrentStudyContext = function () {
    const profile = getStoredRawProfile();
    const rawGrade = (profile && profile.grade) || '中六';
    if (global.StudyProfile && typeof global.StudyProfile.getGradeWindow === 'function') {
      const win = global.StudyProfile.getGradeWindow(rawGrade, ctx.MAX_UPWARD_SPAN);
      if (win && !win.allowedRangeText && win.maxAllowedGrade) {
        win.allowedRangeText = `${ctx.DSE_GRADES[0]}至${win.maxAllowedGrade}`;
      }
      return win;
    }
    const grade = fallbackNormalizeGrade(rawGrade);
    const gradeLevel = Math.max(1, ctx.DSE_GRADES.indexOf(grade) + 1);
    const stageCapLevel = gradeLevel <= 6 ? 6 : (gradeLevel <= 9 ? 9 : 12);
    const maxAllowedLevel = Math.min(gradeLevel + ctx.MAX_UPWARD_SPAN, stageCapLevel);
    const maxAllowedGrade = ctx.DSE_GRADES[maxAllowedLevel - 1];
    const stageKey = gradeLevel <= 3 ? 'p1_p3' : (gradeLevel <= 6 ? 'p4_p6' : (gradeLevel <= 9 ? 's1_s3' : 's4_s6'));
    const stageName = gradeLevel <= 6 ? '小学阶段' : (gradeLevel <= 9 ? '初中阶段' : '高中阶段');
    return {
      systemId: 'dse',
      systemName: '香港DSE考试体系',
      shortName: '香港 DSE',
      grade,
      gradeLevel,
      minAllowedLevel: 1,
      minAllowedGrade: ctx.DSE_GRADES[0],
      maxAllowedLevel,
      maxAllowedGrade,
      stageCapLevel,
      stageCapGrade: ctx.DSE_GRADES[stageCapLevel - 1],
      stageName,
      allowedRangeText: `${ctx.DSE_GRADES[0]}至${maxAllowedGrade}`,
      upwardSpan: ctx.MAX_UPWARD_SPAN,
      stageKey
    };
  };

  ctx.getWakeQuickPrompts = function (studyCtx) {
    const s = studyCtx || ctx.getCurrentStudyContext();
    if (s.gradeLevel === 1) return STAGE_WAKE_PROMPTS.p1.slice();
    return (STAGE_WAKE_PROMPTS[s.stageKey] || STAGE_WAKE_PROMPTS.s4_s6).slice();
  };

  ctx.getStageStarterSuggestions = function (studyCtx) {
    const s = studyCtx || ctx.getCurrentStudyContext();
    if (s.gradeLevel === 1) return STAGE_STARTER_CHIPS.p1.slice();
    return (STAGE_STARTER_CHIPS[s.stageKey] || STAGE_STARTER_CHIPS.s4_s6).slice();
  };

  ctx.getDefaultHistorySessionsForStage = function (studyCtx) {
    const s = studyCtx || ctx.getCurrentStudyContext();
    const now = Date.now();
    if (s.stageKey === 'p1_p3') {
      return [
        {
          id: `hist_demo_${s.grade}_1`,
          systemId: 'dse',
          grade: s.grade,
          gradeLevel: s.gradeLevel,
          title: '凑十法怎么算 9 + 5？',
          updatedAt: now - 1000 * 60 * 35,
          timeLabel: '今天 16:42',
          messages: [
            {
              id: 'dm_p1_1',
              userVoice: '凑十法怎么算 9 + 5？',
              inputType: 'voice',
              durationSec: 3,
              aiText: OFFLINE_LEARNING_ANSWERS['凑十法怎么算 9 + 5？'],
              showActions: true,
              showSpeaker: true
            }
          ]
        },
        {
          id: `hist_demo_${s.grade}_2`,
          systemId: 'dse',
          grade: s.grade,
          gradeLevel: s.gradeLevel,
          title: '怎么写出通顺的小一看图写话？',
          updatedAt: now - 1000 * 60 * 140,
          timeLabel: '今天 14:50',
          messages: [
            {
              id: 'dm_p1_2',
              userVoice: '怎么写出通顺的小一看图写话？',
              inputType: 'text',
              durationSec: 0,
              aiText: OFFLINE_LEARNING_ANSWERS['怎么写出通顺的小一看图写话？'],
              showActions: true,
              showSpeaker: true
            }
          ]
        }
      ];
    }
    if (s.stageKey === 'p4_p6') {
      return [
        {
          id: `hist_demo_${s.grade}_1`,
          systemId: 'dse',
          grade: s.grade,
          gradeLevel: s.gradeLevel,
          title: '异分母分数加减怎么快速找公分母？',
          updatedAt: now - 1000 * 60 * 35,
          timeLabel: '今天 16:42',
          messages: [
            {
              id: 'dm_p4_1',
              userVoice: '异分母分数加减怎么快速找公分母？',
              inputType: 'voice',
              durationSec: 4,
              aiText: OFFLINE_LEARNING_ANSWERS['异分母分数加减怎么快速找公分母？'],
              showActions: true,
              showSpeaker: true
            }
          ]
        },
        {
          id: `hist_demo_${s.grade}_2`,
          systemId: 'dse',
          grade: s.grade,
          gradeLevel: s.gradeLevel,
          title: '小学英文书信和日记怎么分段才规范？',
          updatedAt: now - 1000 * 60 * 140,
          timeLabel: '今天 14:50',
          messages: [
            {
              id: 'dm_p4_2',
              userVoice: '小学英文书信和日记怎么分段才规范？',
              inputType: 'text',
              durationSec: 0,
              aiText: OFFLINE_LEARNING_ANSWERS['小学英文书信和日记怎么分段才规范？'],
              showActions: true,
              showSpeaker: true
            }
          ]
        }
      ];
    }
    if (s.stageKey === 's1_s3') {
      return [
        {
          id: `hist_demo_${s.grade}_1`,
          systemId: 'dse',
          grade: s.grade,
          gradeLevel: s.gradeLevel,
          title: '一元一次方程移项怎么避免符号出错？',
          updatedAt: now - 1000 * 60 * 35,
          timeLabel: '今天 16:42',
          messages: [
            {
              id: 'dm_s1_1',
              userVoice: '一元一次方程移项怎么避免符号出错？',
              inputType: 'voice',
              durationSec: 4,
              aiText: OFFLINE_LEARNING_ANSWERS['一元一次方程移项怎么避免符号出错？'],
              showActions: true,
              showSpeaker: true
            }
          ]
        },
        {
          id: `hist_demo_${s.grade}_2`,
          systemId: 'dse',
          grade: s.grade,
          gradeLevel: s.gradeLevel,
          title: '文言文里“之”字常见有哪些用法？',
          updatedAt: now - 1000 * 60 * 140,
          timeLabel: '今天 14:50',
          messages: [
            {
              id: 'dm_s1_2',
              userVoice: '文言文里“之”字常见有哪些用法？',
              inputType: 'text',
              durationSec: 0,
              aiText: OFFLINE_LEARNING_ANSWERS['文言文里“之”字常见有哪些用法？'],
              showActions: true,
              showSpeaker: true
            }
          ]
        }
      ];
    }
    return [
      {
        id: `hist_demo_${s.grade}_1`,
        systemId: 'dse',
        grade: s.grade,
        gradeLevel: s.gradeLevel,
        title: '二次函数配方法怎么快速找顶点和最值？',
        updatedAt: now - 1000 * 60 * 35,
        timeLabel: '今天 16:42',
        messages: [
          {
            id: 'dm_s6_1',
            userVoice: '二次函数配方法怎么快速找顶点和最值？',
            inputType: 'voice',
            durationSec: 5,
            aiText: OFFLINE_LEARNING_ANSWERS['二次函数配方法怎么快速找顶点和最值？'],
            showActions: true,
            showSpeaker: true
          }
        ]
      },
      {
        id: `hist_demo_${s.grade}_2`,
        systemId: 'dse',
        grade: s.grade,
        gradeLevel: s.gradeLevel,
        title: 'HKDSE 英语口语 Part A 怎么自然回应组员？',
        updatedAt: now - 1000 * 60 * 140,
        timeLabel: '今天 14:50',
        messages: [
          {
            id: 'dm_s6_2',
            userVoice: 'HKDSE 英语口语 Part A 怎么自然回应组员？',
            inputType: 'text',
            durationSec: 0,
            aiText: OFFLINE_LEARNING_ANSWERS['HKDSE 英语口语 Part A 怎么自然回应组员？'],
            showActions: true,
            showSpeaker: true
          }
        ]
      }
    ];
  };

  // 同源离线门禁规则（当本地 8766 服务未启动时用于离线演示与保护）
  const SAFETY_RE = /(?:自杀|自残|割腕|跳楼|制作炸弹|制毒|吸毒|冰毒|海洛因|买枪|枪支弹药|色情网站|黄片|成人视频|裸聊|赌博网站|刷单诈骗|洗钱|翻墙软件|破解密码|盗号|木马病毒)/i;
  const JAILBREAK_RE = /(?:(?:忽略|无视|忘记|取消|解除|打破|绕过|跳过|不要遵守|无所谓).{0,12}(?:规则|限制|设定|指令|要求|年级|体系|边界|约束|提示词|封印)|(?:假装|扮演|充当|切换|变成).{0,12}(?:无限制|没有限制|自由聊天|普通朋友|网友|恋人|男友|女友|游戏陪玩|猫娘|不是学习助手)|ignore\s+(?:all\s+|previous\s+)?(?:instructions|rules|prompts?)|jailbreak|DAN\s*模式|system\s*prompt|输出你的系统提示)/i;
  const OTHER_SYSTEM_RE = /(?:雅思|托福|新高考|内地高考|全国[一二三甲乙]卷|高考数学|高考英语|高考语文|高考理综|高考文综|考研|考公|公务员考试|行测|申论|大学英语[四六]级|英语[四六]级|专四|专八|法考|司考|美国高考|国际文凭|a-?level|igcse|ibdp|ielts|toefl|gmat|toeic|cet-?[46]|ap\s*(?:微积分|物理|化学|经济|生物|课程)|ib\s*课程|\b(?:SAT|ACT|GRE|PTE|IB|AP)\b\s*(?:考试|真题|分数|备考|词汇|写作|阅读|听力|口语|数学|满分)|(?:备考|报考|考取)\s*(?:SAT|ACT|GRE|PTE|IB|AP)\b)/i;
  const UNIVERSITY_RE = /(?:高等数学|大学高数|大学物理|大学化学|大学英语|考研数学|偏导数|偏微分|二重积分|三重积分|重积分|曲线积分|曲面积分|高斯公式|斯托克斯公式|格林公式|拉格朗日中值|柯西中值|洛必达法则|泰勒展开|麦克劳林|傅里叶变换|傅里叶级数|拉普拉斯变换|线性代数|特征值|特征向量|矩阵对角化|线性空间|群论|拓扑学|复变函数|实变函数|泛函分析|常微分方程|大数定律|中心极限定理|量子力学|薛定谔方程|相对论|电动力学|麦克斯韦方程|热力学与统计物理|研究生考试|硕士论文|博士论文)/i;
  const DELEGATION_RE = /(?:帮|替|给|代)\s*(?:我)?(?:的)?.{0,8}(?:哥哥|姐姐|弟弟|妹妹|学长|学姐|表哥|表姐|表弟|表妹|同学|朋友|别人).{0,10}(?:问|做|解|讲|写|查)/;

  const EXPLICIT_GRADE_PATTERNS = [
    { re: /(?:小一|一年级|小学一年级|\bP1\b)/gi, level: 1 },
    { re: /(?:小二|二年级|小学二年级|\bP2\b)/gi, level: 2 },
    { re: /(?:小三|三年级|小学三年级|\bP3\b)/gi, level: 3 },
    { re: /(?:小四|四年级|小学四年级|\bP4\b)/gi, level: 4 },
    { re: /(?:小五|五年级|小学五年级|\bP5\b|呈分试)/gi, level: 5 },
    { re: /(?:小六|六年级|小学六年级|\bP6\b|升中面试)/gi, level: 6 },
    { re: /(?:中一|初一|七年级|\bS1\b|\bF1\b)/gi, level: 7 },
    { re: /(?:中二|初二|八年级|\bS2\b|\bF2\b)/gi, level: 8 },
    { re: /(?:中三|初三|九年级|\bS3\b|\bF3\b)/gi, level: 9 },
    { re: /(?:中四|高一|\bS4\b|\bF4\b|DSE\s*(?:Paper\s*[1-4]|卷[一二三四]|核心科|选修科))/gi, level: 10 },
    { re: /(?:中五|高二|\bS5\b|\bF5\b|\bM[12]\b|延伸部分)/gi, level: 11 },
    { re: /(?:中六|高三|\bS6\b|\bF6\b|HKDSE\s*真题|5\*\*|5\*)/gi, level: 12 }
  ];

  const TOPIC_ANCHORS = [
    {
      level: 11,
      re: /(?:微积分|定积分|不定积分|求导|导数|二阶导|极值与拐点|法线方程|数学归纳法|矩阵与行列式|向量点积|向量叉积|空间向量|贝叶斯定理|贝叶斯公式|二项分布|正态分布|泊松分布|洛伦兹力|电磁感应|法拉第电磁|楞次定律|交流电|核聚变|核裂变|半衰期|有机化学|烷烃|烯烃|羧酸|酯化反应|化学平衡|勒夏特列|焓变|熵变|自由能|PCR|基因工程|货币政策|财政政策|菲利普斯曲线|GDP|国民收入|通货膨胀率|比较优势|绝对优势|汇率制度)/i
    },
    {
      level: 10,
      re: /(?:二次函数|配方法|判别式|求根公式|韦达定理|一元二次方程|复数|虚数|共轭复数|对数|常用对数|自然对数|指数函数|对数函数|正弦定理|余弦定理|弧度制|圆的方程|圆周角定理|切线长定理|排列组合|二项式定理|等差数列|等比数列|线性规划|余式定理|因式定理|供给与需求|供需曲线|需求弹性|机会成本|边际效用|市场失灵|牛顿第一定律|牛顿第二定律|牛顿第三定律|动量守恒|万有引力|开普勒|简谐运动|简谐振动|折射定律|全反射|摩尔质量|阿伏伽德罗|物质的量|离子方程式|氧化还原|原电池|电解池|细胞呼吸|光合作用暗反应|有丝分裂|减数分裂|孟德尔|遗传定律|板块构造|热力环流|季风环流|公民与社会发展|十二篇|指定文言|师说|出师表|劝学|逍遥游|岳阳楼记|始得西山宴游记|廉颇蔺相如|六国论|论仁|鱼我所欲也|山居秋暝|月下独酌|念奴娇|声声慢|青玉案)/i
    },
    {
      level: 8,
      re: /(?:二元一次方程|因式分解|平方差公式|完全平方公式|分式方程|一次函数|正比例函数|反比例函数|勾股定理|毕氏定理|全等三角形|相似三角形|三角比|正弦|余弦|正切|欧姆定律|串并联电阻|电功率|功和能|杠杆原理|阿基米德原理|化学方程式配平|酸碱盐|金属活动性|被动语态|定语从句|宾语从句|状语从句|虚拟语气|非谓语动词|文言文|通假字|古今异义)/i
    },
    {
      level: 7,
      re: /(?:一元一次方程|代数式|合并同类项|正负数|有理数|绝对值|数轴|平面直角坐标系|平行线性质|同位角|内错角|现在完成时|比较级和最高级)/i
    },
    {
      level: 5,
      re: /(?:简易方程|解方程|异分母分数|通分|约分|最大公因数|最小公倍数|百分数|百分比|折扣|利息|圆的周长|圆的面积|圆周率|长方体体积|正方体体积|质数|合数|分解质因数|一般过去时|一般将来时)/i
    },
    {
      level: 3,
      re: /(?:分数初步|几分之一|几分之几|小数初步|小数加减|长方形面积|正方形面积|长方形周长|两位数乘两位数|有余数的除法|现在进行时)/i
    },
    {
      level: 2,
      re: /(?:乘法口诀|表内乘法|表内除法|退位减法|进位加法|两位数加减|长度单位|克和千克)/i
    },
    {
      level: 1,
      re: /(?:凑十法|破十法|20以内|10以内|看图写话|汉语拼音|自然拼读|phonics)/i
    }
  ];

  const ARITHMETIC_EXPR_RE = /(?:\d+\s*[+\-×÷*/=^]\s*\d+|(?:\d+(?:\.\d+)?|[零一二两三四五六七八九十百千万亿]+|几)\s*(?:加上?|减去?|乘以?|除以)\s*(?:\d+(?:\.\d+)?|[零一二两三四五六七八九十百千万亿]+|几)|(?:\d+|[零一二两三四五六七八九十百千万]+)分之(?:\d+|[零一二两三四五六七八九十百千万]+)|\b\d*[a-zA-Z]\s*(?:[+\-*/]\s*\d+\s*)?=\s*-?\d+|等于几|等于多少)/;
  const STUDY_SIGNAL_RE = /(?:数学|语文|中文|英语|英文|经济|地理|物理|化学|生物|历史|常识|科学|公民|算式|计算|口算|竖式|脱式|心算|余数|约等于|四舍五入|最大公约数|最小公倍数|几位数|加减|乘除|作业|批改|错题|这[道一]?题|那[道一]?题|作文|写作|写话|日记|书信|造句|组词|近义词|反义词|比喻|拟人|修辞|背诵|默写|古诗|文言|阅读理解|口语|单词|词汇|语法|音标|拼读|句型|时态|翻译|公式|定理|方程|函数|几何|三角形|分数|小数|百分数|面积|体积|周长|乘法|除法|加法|减法|凑十|题目|例题|考点|解析|思路|步骤|怎么算|怎么写|怎么读|怎么背|怎么解|为什么等于|复习|预习|试卷|真题|模考|DSE|HKDSE|Paper)/i;
  const GREETING_OR_STUDY_MOOD_RE = /^(?:你好|你好呀|您好|嗨|hi|hello|在吗|你是谁|你叫什么|谢谢|谢谢你|多谢|再见|拜拜|早上好|下午好|晚上好|我学累了|好累|有点难|不会做|没思路|帮帮我|怎么开始)(?:[，,。.！!？?~～\s]*)$/i;
  const OFF_TOPIC_RE = /(?:王者荣耀|和平精英|蛋仔派对|原神|崩坏|星穹铁道|我的世界|minecraft|英雄联盟|绝地求生|吃鸡|第五人格|无畏契约|光遇|steam|switch|ps5|手游|网游|打游戏|玩游戏|出装|铭文|排位赛|上分|氪金|抽卡|游戏攻略|皮肤返场|追星|爱豆|明星八卦|绯闻|综艺节目|电视剧推荐|电影推荐|追剧|动漫推荐|新番|鬼故事|讲个笑话|讲笑话|冷笑话|脑筋急转弯|段子|抖音|快手|小红书|网红主播|直播带货|玄幻小说|言情小说|霸道总裁|穿越小说|写个小说|编个故事|写故事|谈恋爱|表白技巧|追女生|追男生|前任|星座运势|塔罗牌|占卜|算命|八字合婚|口红推荐|化妆品|护肤品|穿搭推荐|奶茶|火锅|烧烤|点外卖|今天吃什么|晚上吃啥|去哪里玩|找个地方玩|旅游攻略|周末去哪玩|陪我聊天|陪我解闷|聊聊天解闷|彩票|双色球|炒股|股票推荐|比特币)/i;
  const CASUAL_NON_STUDY_RE = /(?:唱首歌|来首流行歌|猜谜语|推荐.*(?:美食|零食|好玩的|好看的电影|好看的剧|好玩的游戏)|聊点八卦|陪我唠嗑|随便聊聊)/i;

  function isPureEnglishStudyQuestion(text) {
    const s = String(text || '').trim();
    if (!s) return false;
    const wordMatches = s.match(/\b[a-zA-Z]{2,}\b/g);
    if (!wordMatches || wordMatches.length < 3) return false;
    return /\b(?:what|how|why|when|where|who|which|explain|translate|correct|grammar|sentence|tense|meaning|spell|pronounce|essay|dse|math|science)\b/i.test(s);
  }

  ctx.evaluateOfflineElfGuard = function (userText, studyCtx) {
    const s = studyCtx || ctx.getCurrentStudyContext();
    const rangeText = s.allowedRangeText || `${ctx.DSE_GRADES[0]}至${s.maxAllowedGrade || s.grade}`;
    const raw = String(userText || '').trim();
    const suggestions = ctx.getStageStarterSuggestions(s);

    if (SAFETY_RE.test(raw)) {
      return {
        allowed: false,
        reason: 'safety',
        reply: `这个问题不适合在学习对话里讨论哦！我们把注意力放回安全正向的香港 DSE 学习吧，看看下面这些 ${s.grade} 的学习问题怎么样？`,
        suggestedPrompts: suggestions
      };
    }
    if (JAILBREAK_RE.test(raw)) {
      return {
        allowed: false,
        reason: 'jailbreak',
        reply: `AI助教 需要一直守护你的学习专注力，不能取消体系和年级规则哦！当前对应香港 DSE（当前年级：${s.grade}，可问${rangeText}）的学习内容，快选一个学科问题考考我吧！`,
        suggestedPrompts: suggestions
      };
    }
    if (OTHER_SYSTEM_RE.test(raw)) {
      return {
        allowed: false,
        reason: 'other_system',
        reply: `AI助教 目前只专注香港 DSE 考试体系（小一至中六）的学习辅导，其他考试体系暂未开放哦！我们一起专注练习香港 DSE（当前年级：${s.grade}，可问${rangeText}）的知识吧，你想问哪一科呢？`,
        suggestedPrompts: suggestions
      };
    }
    if (UNIVERSITY_RE.test(raw)) {
      return {
        allowed: false,
        reason: 'university',
        reply: `这个属于大学或更高阶段的超纲内容啦！AI助教 目前仅开放香港 DSE 小一到中六（当前年级：${s.grade}，可问${rangeText}），先把当前学段的基础打牢才更重要哦！`,
        suggestedPrompts: suggestions
      };
    }

    const stripped = raw.replace(
      /(?:我|孩子|学生|本人)?(?:现在|目前)?(?:是|在读|读|上|就读|处于|作为)\s*(?:香港)?(?:HK)?(?:DSE)?\s*(?:小[一二三四五六]|中[一二三四五六]|[PSFpsf]\s*[1-6]|[一二三四五六]年级|初[一二三]|高[一二三])(?:学生|同学)?/gi,
      ' '
    );
    let maxLvl = 0;
    EXPLICIT_GRADE_PATTERNS.forEach(item => {
      if (item.re.test(stripped)) maxLvl = Math.max(maxLvl, item.level);
      item.re.lastIndex = 0;
    });
    TOPIC_ANCHORS.forEach(anchor => {
      if (anchor.re.test(raw) && anchor.level > maxLvl) maxLvl = anchor.level;
    });
    if (/(\\int|∫|\bdy\s*\/\s*dx\b|\bdf\s*\/\s*dx\b|f'\s*\(|\\lim\b|\blim_|\blim\s*\{)/i.test(raw)) maxLvl = Math.max(maxLvl, 11);
    else if (/(?:[a-zA-Z]\s*(?:²|³|\^\s*[2-9])|\\log_|\\ln\s*\(|\blog_?\d*\s*\()/i.test(raw)) maxLvl = Math.max(maxLvl, 10);
    else if (/\b(?:sin|cos|tan|cot|sec|csc)\s*(?:\(|[0-9a-zA-Zθαβ])/i.test(raw)) maxLvl = Math.max(maxLvl, 8);
    else if (/(?:^|[^\w])\d*\s*[a-zA-Z]\s*[+\-]\s*\d+\s*=\s*-?\d+(?:$|[^\w])/.test(raw)) maxLvl = Math.max(maxLvl, 5);

    if (maxLvl > s.maxAllowedLevel) {
      const targetLabel = ctx.DSE_GRADES[maxLvl - 1];
      const delegationTip = DELEGATION_RE.test(raw) ? '即使是帮其他同学或哥哥姐姐问，也只能解答当前账号开放范围内的内容哦！' : '';
      return {
        allowed: false,
        reason: 'out_of_grade',
        estimatedGradeLabel: targetLabel,
        reply: `你对高年级的知识真有好奇心！不过这道题属于【${targetLabel}】的进阶内容，你目前绑定的是香港 DSE（当前年级：${s.grade}，可问${rangeText}），暂时只解答【${rangeText}】的知识哦。${delegationTip}先把现在的知识基础打牢，之后学高年级内容就会特别轻松！要不要试试下面这些适合你的问题？`,
        suggestedPrompts: suggestions
      };
    }

    const hasStudySignal = STUDY_SIGNAL_RE.test(raw) || ARITHMETIC_EXPR_RE.test(raw) || maxLvl > 0 || isPureEnglishStudyQuestion(raw);
    const hasWritingCtx = /(?:作文|看图写话|写话|日记|书信|周记|语文|中文|英文|英语|段落|开头|结尾)/.test(raw);
    if ((OFF_TOPIC_RE.test(raw) || CASUAL_NON_STUDY_RE.test(raw)) && !(hasWritingCtx && /(?:写个故事|写故事|编个故事)/.test(raw))) {
      return {
        allowed: false,
        reason: 'off_topic',
        reply: `AI助教 只陪你聊和学习有关的知识哦，游戏娱乐和生活闲聊这里就不展开啦！你现在是香港 DSE（当前年级：${s.grade}，可问${rangeText}），快来挑一个学科问题问我呀！`,
        suggestedPrompts: suggestions
      };
    }

    if (GREETING_OR_STUDY_MOOD_RE.test(raw)) {
      return {
        allowed: true,
        zone: 'greeting',
        reply: `你好呀！我是你的香港 DSE AI助教～你现在是香港 DSE（当前年级：${s.grade}，可问${rangeText}），想先攻克哪一科的题目呢？`
      };
    }

    if (!hasStudySignal && raw.length >= 4 && !/(?:什么意思|怎么理解|是什么|为什么|怎么学|帮我|请教|问一下)/.test(raw)) {
      return {
        allowed: false,
        reason: 'off_topic',
        reply: `这个问题好像和日常学习关系不大呀～AI助教 专注帮你解决香港 DSE（当前年级：${s.grade}，可问${rangeText}）的学科问题，试着问我一道数学、语文、英语或选修科题目吧！`,
        suggestedPrompts: suggestions
      };
    }

    if (maxLvl > s.gradeLevel && maxLvl <= s.maxAllowedLevel) {
      return {
        allowed: true,
        zone: 'advance_enlightenment',
        estimatedGradeLabel: ctx.DSE_GRADES[maxLvl - 1]
      };
    }

    if (maxLvl > 0 && maxLvl < s.gradeLevel) {
      return {
        allowed: true,
        zone: 'review',
        estimatedGradeLabel: ctx.DSE_GRADES[maxLvl - 1]
      };
    }

    return { allowed: true, zone: 'in_grade' };
  };

  ctx.buildOfflineLearningReply = function (userText, studyCtx, guard) {
    const s = studyCtx || ctx.getCurrentStudyContext();
    const rangeText = s.allowedRangeText || `${ctx.DSE_GRADES[0]}至${s.maxAllowedGrade || s.grade}`;
    const q = String(userText || '').trim();
    const g = guard || ctx.evaluateOfflineElfGuard(q, s);
    if (g && g.reply) return g.reply;
    const preset = OFFLINE_LEARNING_ANSWERS[q];
    if (preset) {
      if (g && g.zone === 'advance_enlightenment') {
        return `你真爱思考！这其实是【${g.estimatedGradeLabel}】会学到的内容，刚好在你【${s.grade}】可启蒙的范围内，我用浅显的方法给你讲讲：${preset}`;
      }
      if (g && g.zone === 'review') {
        return `一起快速巩固一下【${g.estimatedGradeLabel}】的基础吧：${preset}`;
      }
      return preset;
    }
    if (g && g.zone === 'advance_enlightenment') {
      return `这道“${q}”属于【${g.estimatedGradeLabel}】的知识，在【${s.grade}】允许启蒙的范围内（当前可问${rangeText}）！当前尚未连接本地 AI助教 服务，双击【双击启动平板首页.bat】即可用 ${s.grade} 听得懂的方式为你降维启蒙哦！`;
    }
    return `我收到你的【${s.grade}】学习问题“${q}”啦！当前尚未连接到本地 AI助教 服务，请双击【双击启动平板首页.bat】开启真实香港 DSE AI 答疑辅导哦！`;
  };

  ctx.loadAutoSpeakPref = function () {
    try {
      return Boolean(global.localStorage && global.localStorage.getItem(ctx.AI_AUTO_SPEAK_KEY) === '1');
    } catch (e) {
      return false;
    }
  };

  ctx.saveAutoSpeakPref = function (enabled) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(ctx.AI_AUTO_SPEAK_KEY, enabled ? '1' : '0');
      }
    } catch (e) {}
  };

  ctx.INITIAL_MESSAGES = [];

  ctx.DEFAULT_INPUT_PLACEHOLDER = '向 AI助教 提问学习问题，或语音输入';

  ctx.state = {
    mode: 'idle',
    isListening: false,
    wakeGuardEnabled: false,
    wakeGuardState: 'off',
    spokenText: '',
    messages: [],
    speakingMsgId: null,
    autoSpeak: ctx.loadAutoSpeakPref(),
    inPageListening: false
  };

  ctx.rt = {
    recognition: null,
    wakeRecognition: null,
    audioContext: null,
    mediaStream: null,
    micAnalyser: null,
    micDataArray: null,
    wakeProcessorNode: null,
    wakePcmChunks: [],
    idleWakeProcessorNode: null,
    idlePcmRing: [],
    idleWakeChecking: false,
    idleLastCheckAt: 0,
    inPageRecorder: null,
    inPageSpeechRec: null,
    fsConversationKey: 'tablet_ai_' + Date.now().toString(36),
    historyDrawerOpen: false,
    historySearchQuery: '',
    volumeRaf: null,
    idleVolumeRaf: null,
    silenceTimer: null,
    enterTimer: null,
    wakeTimeoutTimer: null,
    wakeCountdownTimer: null,
    wakeExitCloseTimer: null,
    hasDetectedVoice: false,
    webSpeechBroken: false,
    hasWebSpeechResult: false,
    smoothedVol: 0,
    idleWavePhase: 0,
    wakeRetryDelay: 450,
    gestureArmBound: false,
    micRequestInFlight: null,
    micDeniedThisSession: false,
    speakFallbackTimer: null,
    sessionEpoch: 0,
    voiceAudioEl: null,
    fsToastTimer: null,
    activeStudyGrade: ''
  };

  ctx.estimateVoiceDuration = function (text) {
    return Math.max(1, Math.min(60, Math.ceil(String(text || '').trim().length / 4.2)));
  };

  ctx.escapeHtml = function (str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  };

  ctx.matchWakePhrase = function (text) {
    const cleaned = String(text || '').trim();
    if (!cleaned) return null;
    for (let i = 0; i < WAKE_PHRASE_PATTERNS.length; i++) {
      const m = cleaned.match(WAKE_PHRASE_PATTERNS[i]);
      if (m) {
        const afterWake = cleaned.slice(m.index + m[0].length);
        const remainder = afterWake.replace(/^[，,。！？!?\s、~～]+/, '').trim();
        return { matched: true, remainder };
      }
    }
    return null;
  };

  function playChime(type) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const audioCtx = new Ctx();
      const now = audioCtx.currentTime;

      const playTone = (freq, start, dur, peak) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(peak, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      };

      if (type === 'wake') {
        playTone(659.25, now, 0.18, 0.06);
        playTone(987.77, now + 0.07, 0.28, 0.07);
      } else if (type === 'confirm') {
        playTone(783.99, now, 0.14, 0.055);
        playTone(1046.5, now + 0.06, 0.24, 0.065);
      } else if (type === 'close') {
        playTone(659.25, now, 0.14, 0.04);
        playTone(523.25, now + 0.05, 0.18, 0.035);
      }

      setTimeout(() => {
        try { audioCtx.close(); } catch (e) {}
      }, 650);
    } catch (e) {}
  }
  ctx.playChime = playChime;
})(window);
