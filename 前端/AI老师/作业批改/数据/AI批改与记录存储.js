/**
 * 作业批改 - AI 启发式讲解、步骤点评与记录持久化 (AI老师/作业批改/数据/AI批改与记录存储.js)
 */
(function (global) {
  'use strict';
  const HD = (global.__HwDataCtx = global.__HwDataCtx || {});

  function isPlaceholderAnswer(ans) {
    const s = String(ans || '').trim();
    return !s || /^(?:待进一步核对计算步骤|第\s*\d+\s*题作答区域)$/.test(s);
  }

  function isPlaceholderQuestion(q) {
    if (!q || typeof q !== 'object') return true;
    if (q.isUnparsed) return true;
    const lbl = String(q.label || '').trim();
    const isDummyLabel = /^(?:拍照提问题目|学生上传的题目图片|题目\s*\d+|第\s*\d+\s*题作答区域)?$/.test(lbl);
    if (!isDummyLabel) return false;
    return isPlaceholderAnswer(q.correctAnswer) && !HD.evaluateArithmeticExpression(q.studentAnswer || q.correctAnswer || lbl);
  }

  function buildOfflineTutorReply({ question, userText, circledRegion }) {
    const q = question || {};
    const txt = (userText || '').trim();
    const hasRealAns = !isPlaceholderAnswer(q.correctAnswer);
    const hasRealAnalysis = Boolean(q.analysis && !/请核对已知条件与每一步运算符号/.test(q.analysis));
    if (isPlaceholderQuestion(q)) {
      return '当前 AI 老师暂未连接且图片暂未解析出完整算式，请先检查本地 AI 服务登录状态，或者点击「1对1讲解」直接输入题目文字让我为你一步步解答。';
    }
    if (/不会|不懂|迷糊|没听懂|还是/.test(txt)) {
      return q.confusedReply || '没关系，我们放慢速度一步一步来！你可以先找出题干里的核心已知条件，再试着列一步算式看看？';
    }
    if (/步骤|怎么做|思路|讲讲/.test(txt)) {
      if (q.id === 'q1') {
        return '这道题是基础的加法运算哦，我们可以用凑十法来计算：把8拆成7和1，先算1+9=10，再算10+7=17，所以正确的结果应该是17，你原来写的16是计算时出现了小失误啦~';
      }
      if (q.id === 'q3') {
        return '算 4+7 时建议用“大数凑十”法：大数 7 离 10 还差 3，把 4 拆成 3 和 1，先算 7+3=10，再算 10+1=11。你写成 12 是拆分后多加了 1 哦！';
      }
      const stepDetail = hasRealAnalysis ? q.analysis : (hasRealAns ? `先抓已知条件再规范推导：${q.correctAnswer}` : '先梳理题干已知条件与所求目标，再逐步套用对应公式求解');
      return `这道题（${q.label}）的核心思路是：${stepDetail}。`;
    }
    if (/概念|原理|知识点|为什么/.test(txt)) {
      return `这道题主要考查【${(q.knowledgeMain && q.knowledgeMain.name) || '核心基础运算'}】。${hasRealAnalysis ? q.analysis : '先厘清已知条件和目标之间的对应关系，按步骤代入规律就能稳稳做对！'}`;
    }
    if (/17|11|1\/2|正确|拆成/.test(txt)) {
      return '太聪明了，答得完全正确！你的思路非常清晰，记住这个方法，以后遇到同类题都能一眼算对哦~';
    }
    if (circledRegion) {
      return `我看到你圈出来的【${circledRegion.hintLabel || q.label}】啦！${hasRealAns ? `这一步的关键结论是 ${q.correctAnswer}。` : ''}${hasRealAnalysis ? q.analysis : '你可以对照看看是不是中间进位或符号出了小偏差？'}`;
    }
    return `好问题！针对【${q.label}】，${hasRealAns ? `参考结论是 ${q.correctAnswer}。` : ''}${hasRealAnalysis ? q.analysis : '你可以先锁定已知条件，或者在 1对1 黑板里输入你的思路我带你核对~'}`;
  }

  /**
   * 作业批改 AI 老师对话生成（优先直连本地 8766 DeepSeek Harness ACP 流式服务）
   */
  async function generateTutorReply({ question, userText, circledRegion, history, conversationKey, onThinking, onToken }) {
    const q = question || {};
    const txt = (userText || '').trim();
    const convKey = conversationKey || (q.id ? `hw_${q.id}` : 'hw_general');
    const resolvedStudyCtx = resolveLocalStudyContext(q);

    if (global.AiBridge && typeof global.AiBridge.ask === 'function') {
      const res = await global.AiBridge.ask({
        role: 'homework',
        studyContext: resolvedStudyCtx,
        question: {
          id: q.id,
          label: q.label,
          studentAnswer: q.studentAnswer,
          correctAnswer: q.correctAnswer,
          isCorrect: q.isCorrect,
          analysis: q.analysis
        },
        userText: txt,
        circledRegion: circledRegion || null,
        history: Array.isArray(history) ? history : [],
        conversationKey: convKey,
        onThinking,
        onToken
      });
      if (res && res.ok && res.reply) {
        return res.reply;
      }
    }

    return buildOfflineTutorReply({ question: q, userText: txt, circledRegion });
  }

  /**
   * 仅读取学生当前绑定 DSE 年级（不做超前 3 年级范围计算）
   */
  function resolveLocalStudyContext(q, overrideCtx) {
    const sp = global.StudyProfile;
    const profile = sp && typeof sp.getUserProfile === 'function' ? sp.getUserProfile() : null;
    const rawGrade = (overrideCtx && (overrideCtx.grade || overrideCtx.gradeLabel))
      || (profile && profile.grade)
      || '中六';
    const grade = (sp && typeof sp.normalizeGradeForSystem === 'function')
      ? sp.normalizeGradeForSystem('dse', rawGrade)
      : String(rawGrade || '中六');
    const gradeLevel = (sp && typeof sp.getGradeIndex === 'function')
      ? sp.getGradeIndex(grade)
      : 12;
    const tierKey = (sp && typeof sp.getStageKeyByLevel === 'function')
      ? sp.getStageKeyByLevel(gradeLevel)
      : (gradeLevel <= 3 ? 'p1_p3' : (gradeLevel <= 6 ? 'p4_p6' : (gradeLevel <= 9 ? 's1_s3' : 's4_s6')));
    const stageName = (sp && typeof sp.getStageDisplayName === 'function')
      ? sp.getStageDisplayName(gradeLevel)
      : (gradeLevel <= 6 ? '小学阶段' : (gradeLevel <= 9 ? '初中阶段' : '高中阶段'));
    return {
      systemId: 'dse',
      grade,
      gradeLevel,
      tierKey,
      stageKey: tierKey,
      stageName,
      subject: (overrideCtx && overrideCtx.subject) || (q && q.subject) || ''
    };
  }

  const GRADE_TEACHING_PROFILES = {
    p1_p3: {
      tierKey: 'p1_p3',
      tierLabel: 'P1–P3',
      isSenior: false,
      isHighSchool: false,
      ttsRate: 0.92,
      ttsRateStr: '-6%',
      ttsPitchStr: '+4Hz',
      sentenceGapMs: 250,
      introHoldMs: 5000,
      unsureLabel: '我不太确定',
      continuePrimaryLabel: '继续',
      stepConfusedLabel: '这步有点迷糊',
      checkpointStateText: '已讲完这一步 · 点继续',
      quickFollowUps: ['再慢一点讲一遍', '举个简单例子', '出1道题考考我'],
      maxWrongRetries: 2,
      gradeSegmentBase: 2,
      gradeMaxSegments: 3,
      quotas: {
        easy: { recommendedSegments: 1, maxSegmentsPerTurn: 1, maxPausesTotal: 0, quizBudget: 1 },
        medium: { recommendedSegments: 2, maxSegmentsPerTurn: 2, maxPausesTotal: 1, quizBudget: 2 },
        hard: { recommendedSegments: 3, maxSegmentsPerTurn: 3, maxPausesTotal: 2, quizBudget: 2 }
      },
      quizFeedback: {
        correct: '✓ 答对啦！真聪明，看看老师怎么说~',
        wrong: (r) => (r ? `✕ 差一点点哦，应该是「${r}」，老师带你再看一眼~` : '✕ 差一点点哦，老师带你再理一遍~'),
        unsure: '💡 没关系，老师马上换个更简单的小步带你算~',
        chosen: '✓ 收到你的想法啦，看看老师怎么说~'
      }
    },
    p4_p6: {
      tierKey: 'p4_p6',
      tierLabel: 'P4–P6',
      isSenior: false,
      isHighSchool: false,
      ttsRate: 0.98,
      ttsRateStr: '-1%',
      ttsPitchStr: '+3Hz',
      sentenceGapMs: 180,
      introHoldMs: 3600,
      unsureLabel: '我不太确定',
      continuePrimaryLabel: '继续',
      stepConfusedLabel: '这步没看懂',
      checkpointStateText: '本段已讲完 · 点继续',
      quickFollowUps: ['细讲关键一步', '这题容易错在哪', '来道同类巩固题'],
      maxWrongRetries: 2,
      gradeSegmentBase: 2,
      gradeMaxSegments: 3,
      quotas: {
        easy: { recommendedSegments: 1, maxSegmentsPerTurn: 1, maxPausesTotal: 0, quizBudget: 1 },
        medium: { recommendedSegments: 2, maxSegmentsPerTurn: 2, maxPausesTotal: 1, quizBudget: 1 },
        hard: { recommendedSegments: 2, maxSegmentsPerTurn: 3, maxPausesTotal: 2, quizBudget: 2 }
      },
      quizFeedback: {
        correct: '✓ 选得准！思路很清楚，接着往下看',
        wrong: (r) => (r ? `✕ 注意看这里，正确应是「${r}」，我们理顺这一步` : '✕ 思路稍有偏差，老师带你理顺这一步'),
        unsure: '💡 没问题，老师把这一步拆清楚带你推一遍',
        chosen: '✓ 已收到你的选择，马上点评这一步'
      }
    },
    s1_s3: {
      tierKey: 's1_s3',
      tierLabel: 'S1–S3',
      isSenior: true,
      isHighSchool: false,
      ttsRate: 1.04,
      ttsRateStr: '+5%',
      ttsPitchStr: '+1Hz',
      sentenceGapMs: 140,
      introHoldMs: 2400,
      unsureLabel: '不太确定，看提示',
      continuePrimaryLabel: '继续',
      stepConfusedLabel: '展开这一步',
      checkpointStateText: '本步已完成 · 点继续',
      quickFollowUps: ['展开关键推导', '有更简单解法吗', '出1道检验题'],
      maxWrongRetries: 1,
      gradeSegmentBase: 1,
      gradeMaxSegments: 2,
      quotas: {
        easy: { recommendedSegments: 1, maxSegmentsPerTurn: 1, maxPausesTotal: 0, quizBudget: 1 },
        medium: { recommendedSegments: 1, maxSegmentsPerTurn: 2, maxPausesTotal: 1, quizBudget: 1 },
        hard: { recommendedSegments: 2, maxSegmentsPerTurn: 2, maxPausesTotal: 1, quizBudget: 2 }
      },
      quizFeedback: {
        correct: '✓ 判断准确，直接进入下一步',
        wrong: (r) => (r ? `✕ 这里容易踩坑，正确应为「${r}」，看关键原因` : '✕ 这里有误区，直接看正确推导'),
        unsure: '💡 没关系，直接看这一步的关键转化',
        chosen: '✓ 已记录判断，继续推进'
      }
    },
    s4_s6: {
      tierKey: 's4_s6',
      tierLabel: 'S4–S6',
      isSenior: true,
      isHighSchool: true,
      ttsRate: 1.1,
      ttsRateStr: '+10%',
      ttsPitchStr: '+0Hz',
      sentenceGapMs: 115,
      introHoldMs: 1700,
      unsureLabel: '直接看关键提示',
      continuePrimaryLabel: '继续',
      stepConfusedLabel: '细讲这一步',
      checkpointStateText: '核对后点继续',
      quickFollowUps: ['展开关键变形', '换一种解法', '看考场失分陷阱'],
      maxWrongRetries: 1,
      gradeSegmentBase: 1,
      gradeMaxSegments: 2,
      quotas: {
        easy: { recommendedSegments: 1, maxSegmentsPerTurn: 1, maxPausesTotal: 0, quizBudget: 1 },
        medium: { recommendedSegments: 1, maxSegmentsPerTurn: 1, maxPausesTotal: 0, quizBudget: 1 },
        hard: { recommendedSegments: 2, maxSegmentsPerTurn: 2, maxPausesTotal: 1, quizBudget: 1 }
      },
      quizFeedback: {
        correct: '✓ 准确，踩中关键得分点',
        wrong: (r) => (r ? `✕ 高频失分点，应选「${r}」，直接看差异` : '✕ 注意此处隐含条件，直接看规范解法'),
        unsure: '💡 直接点破这一步的转化关键',
        chosen: '✓ 已确认，看解析收束'
      }
    }
  };

  function normalizeLocalDifficulty(raw) {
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

  function countLocalSubParts(text) {
    const s = String(text || '');
    const found = new Set();
    [
      /\(\s*([a-e])\s*\)/gi,
      /（\s*([a-e])\s*）/gi,
      /\(\s*([1-5])\s*\)/g,
      /（\s*([1-5一二三四五])\s*）/g,
      /第\s*([1-5一二三四五])\s*问/g,
      /\bPart\s*([A-D])\b/gi
    ].forEach((re) => {
      let m;
      while ((m = re.exec(s)) !== null) found.add(String(m[1]).toLowerCase());
    });
    return found.size;
  }

  function sumLocalMarks(text) {
    const s = String(text || '');
    let total = 0;
    const re = /[（(]\s*(\d{1,2})\s*(?:分|marks?)\s*[）)]/gi;
    let m;
    while ((m = re.exec(s)) !== null) total += Number(m[1]) || 0;
    return total;
  }

  function assessLocalDifficulty(qObj, tierKey, opts = {}) {
    const label = String(qObj.label || '').trim();
    const analysis = String(qObj.analysis || '').trim();
    const correctAnswer = String(qObj.correctAnswer || '').trim();
    const qType = String(qObj.questionType || '').trim();
    const combined = `${label} ${qType} ${analysis} ${correctAnswer}`.trim();
    const subPartCount = countLocalSubParts(`${label} ${analysis} ${correctAnswer}`);
    const totalMarks = sumLocalMarks(`${label} ${analysis}`);
    const isImagePlaceholder = /^(?:拍照提问题目|学生上传的题目图片|第\s*\d+\s*题作答区域)?$/.test(label);
    const isImageUnparsed = Boolean((qObj.isImageQa || opts.hasQuestionImage) && isImagePlaceholder && !analysis);

    const explicit = normalizeLocalDifficulty(qObj.difficulty || opts.knownDifficulty);
    if (explicit) return { difficulty: explicit, subPartCount, totalMarks, isImageUnparsed };
    if (isImageUnparsed) return { difficulty: 'medium', subPartCount: 0, totalMarks: 0, isImageUnparsed: true };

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
          return { difficulty: 'hard', subPartCount: 0, totalMarks, isImageUnparsed: false };
        }
        if (isCarryAdd || isBorrowSub) return { difficulty: 'medium', subPartCount: 0, totalMarks, isImageUnparsed: false };
        return { difficulty: 'easy', subPartCount: 0, totalMarks, isImageUnparsed: false };
      }
      if (tierKey === 'p4_p6' && hasDecimalOrBig) return { difficulty: 'medium', subPartCount: 0, totalMarks, isImageUnparsed: false };
      return { difficulty: 'easy', subPartCount: 0, totalMarks, isImageUnparsed: false };
    }

    let score = 42;
    if (subPartCount >= 3) score += 38;
    else if (subPartCount >= 2) score += 28;
    if (totalMarks >= 7) score += 22;
    else if (totalMarks >= 4) score += 10;
    if (label.length >= 60) score += 15;
    else if (label.length > 0 && label.length <= 16 && subPartCount === 0) score -= 10;
    if (analysis.length >= 140) score += 14;

    const isElemHard = /(?:鸡兔同笼|行程|追及|相遇|工程问题|浓度|盈亏|比例分配|组合图形|阴影面积|分数应用|百分数应用|植树问题|还原问题|和差倍|应用题)/i.test(combined);
    const isJuniorHard = /(?:全等|相似|辅助线|动点|分类讨论|二元一次方程组|一元二次|不等式组|反比例|二次函数|圆周角|切线|因式分解|勾股|毕氏定理|三角比|文言文|阅读理解|修辞赏析)/i.test(combined);
    const isSeniorHard = /(?:立体几何|四角錐|三角錐|四角锥|三角锥|棱锥|棱柱|二面角|交角|异面直线|圆锥曲线|椭圆|双曲线|抛物线|导数|微积分|微分|积分|单调区间|单调性|值域|极值|三角函数|最小正周期|综合解答|参数|轨迹|向量|概率分布|二项分布|正态分布|排列组合|数列求和|数学归纳法|复数|线性规划|压轴|证明|求证|3D|trigonometry|calculus|locus|proof|经济分析|弹性|论述|议论文|赏析)/i.test(combined);
    const isSimpleCue = /(?:直接计算|口算|求值|化简|填空|解一元一次方程|2x\s*[+\-])/i.test(combined) && subPartCount === 0 && !isSeniorHard;

    if (isSeniorHard) score += (tierKey === 's4_s6' ? 26 : 36);
    else if (isJuniorHard) score += ((tierKey === 'p1_p3' || tierKey === 'p4_p6') ? 36 : (tierKey === 's1_s3' ? 24 : 4));
    else if (isElemHard) score += ((tierKey === 'p1_p3' || tierKey === 'p4_p6') ? 30 : (tierKey === 's1_s3' ? 8 : -8));
    if (isSimpleCue) score -= (tierKey === 's4_s6' ? 20 : (tierKey === 's1_s3' ? 14 : 8));

    const difficulty = score >= 66 ? 'hard' : (score < 36 ? 'easy' : 'medium');
    return { difficulty, subPartCount, totalMarks, isImageUnparsed: false };
  }

  function mergeOfflineSegmentsToCap(segments, maxSegs) {
    const cap = Math.max(1, Number(maxSegs) || 1);
    const list = (Array.isArray(segments) ? segments : []).slice();
    while (list.length > cap && list.length >= 2) {
      const first = list[0];
      const second = list[1];
      list.splice(0, 2, {
        segmentId: second.segmentId || first.segmentId || 'seg_1',
        title: second.title || first.title || '核心思路',
        speech: [first.speech, second.speech].filter(Boolean).join(' '),
        chalkSteps: (first.chalkSteps || []).concat(second.chalkSteps || []).slice(0, 7),
        endAction: second.endAction,
        pauseHint: second.pauseHint || first.pauseHint || '',
        nextPreview: second.nextPreview || '',
        quiz: second.quiz || null
      });
    }
    return list;
  }

  function getGradeTeachingProfile(overrideCtx) {
    const ctx = resolveLocalStudyContext(null, overrideCtx);
    const base = GRADE_TEACHING_PROFILES[ctx.tierKey] || GRADE_TEACHING_PROFILES.s4_s6;
    return Object.assign({}, base, {
      grade: ctx.grade,
      gradeLevel: ctx.gradeLevel,
      stageName: ctx.stageName,
      studyContext: ctx,
      estimateQuotas(q, opts) {
        const qObj = q && typeof q === 'object' ? q : {};
        const assessed = assessLocalDifficulty(qObj, ctx.tierKey, opts || {});
        const diff = assessed.difficulty || 'medium';
        const qBase = (base.quotas && base.quotas[diff]) || base.quotas.medium;
        const labelAndAnalysis = `${qObj.label || ''} ${qObj.analysis || ''}`;
        const hasThreeSubParts = assessed.subPartCount >= 3 || /(?:\(3\)|\(c\)|（3）|第\s*3\s*问)/i.test(labelAndAnalysis);
        const quizBudget = (ctx.tierKey === 's4_s6' && diff === 'hard' && hasThreeSubParts) ? Math.max(qBase.quizBudget, 2) : qBase.quizBudget;
        const maxSegmentsPerTurn = Math.min(base.gradeMaxSegments || 2, Math.max(1, qBase.maxSegmentsPerTurn));
        const recommendedSegments = Math.min(maxSegmentsPerTurn, Math.max(1, qBase.recommendedSegments || maxSegmentsPerTurn));
        const diffLabel = diff === 'easy' ? '基础题' : (diff === 'hard' ? '较难题' : '中等题');
        const complexity = diff === 'easy' ? 'simple' : (diff === 'hard' ? 'complex' : 'medium');
        return {
          difficulty: diff,
          difficultyLabel: diffLabel,
          complexity,
          gradeSegmentBase: base.gradeSegmentBase,
          gradeMaxSegments: base.gradeMaxSegments,
          recommendedSegments,
          maxSegmentsPerTurn,
          maxPausesTotal: qBase.maxPausesTotal,
          quizBudget,
          maxWrongRetries: base.maxWrongRetries
        };
      },
      buildWelcomeSpeech(isFast, qCount) {
        if (base.isHighSchool) {
          if (isFast) return qCount > 1 ? `共 ${qCount} 道待讲错题，进入极速直讲，先看第 1 题。` : '进入极速讲解，直接看核心解法。';
          return qCount > 1 ? `共 ${qCount} 道待讲错题，马上进入 1对1 精讲，先看第 1 题。` : '马上进入 1对1 精讲，直接看题。';
        }
        if (base.isSenior) {
          if (isFast) return qCount > 1 ? `共找到 ${qCount} 道错题，进入极速讲解，从第 1 题开始直接理清思路。` : '进入极速讲解，直接梳理核心步骤。';
          return qCount > 1 ? `共找到 ${qCount} 道错题，马上进入 1对1 深度讲解，从第 1 题开始。` : '马上进入 1对1 深度讲解，我们一起把这道题理透。';
        }
        if (isFast) {
          return qCount > 1
            ? `同学你好呀！这次共找到 ${qCount} 道待讲错题，马上进入极速讲解模式，我们从第 1 题开始直接讲透！`
            : '同学你好呀！马上进入极速讲解模式，老师直接帮你把这道题讲透！';
        }
        return qCount > 1
          ? `同学你好呀！这次一共找到 ${qCount} 道待讲错题，请先集中注意力，我们先从第 1 题开始，一起打开黑板彻底弄懂吧！`
          : '同学你好呀！请先集中注意力，跟着老师一起打开黑板，我们来把这道题彻底弄懂吧！';
      }
    });
  }

  function wrapOfflineResponse(base, gradeProfile, opts = {}) {
    const isFast = Boolean(opts.isFast);
    const isSolved = Boolean(base.isSolved);
    const segments = Array.isArray(base.segments) && base.segments.length
      ? base.segments
      : [{
          segmentId: 'seg_1',
          title: base.segmentTitle || (isFast ? '极速解题步骤' : (isSolved ? '总结通关' : '思路拆解')),
          speech: base.speechReply || '',
          chalkSteps: Array.isArray(base.chalkSteps) ? base.chalkSteps : [],
          endAction: (isFast || isSolved)
            ? 'complete'
            : (base.endAction || (base.followUpQuestion ? 'quiz' : 'pause')),
          pauseHint: base.pauseHint || '',
          nextPreview: base.nextPreview || '',
          quiz: (!isFast && !isSolved && base.followUpQuestion)
            ? {
                question: base.followUpQuestion,
                options: Array.isArray(base.questionOptions) ? base.questionOptions : [],
                correctOption: base.correctOption || ''
              }
            : null
        }];
    const lastSeg = segments[segments.length - 1];
    const finalQuiz = lastSeg && lastSeg.endAction === 'quiz' ? lastSeg.quiz : null;
    return {
      gradeTier: gradeProfile.tierKey,
      grade: gradeProfile.grade,
      difficulty: base.difficulty || '',
      difficultyLabel: base.difficultyLabel || '',
      quotas: base.quotas || null,
      stage: isSolved ? 'mastered' : (base.stage || (isFast ? 'mastered' : 'guide')),
      isSolved,
      isCorrectOrHelpful: base.isCorrectOrHelpful !== false,
      speechReply: segments.map((s) => s.speech).filter(Boolean).join(' '),
      chalkSteps: segments.reduce((acc, s) => acc.concat(s.chalkSteps || []), []),
      segments,
      quickFollowUps: isFast ? (Array.isArray(base.quickFollowUps) && base.quickFollowUps.length ? base.quickFollowUps : gradeProfile.quickFollowUps.slice()) : [],
      followUpQuestion: finalQuiz ? finalQuiz.question : '',
      questionOptions: finalQuiz ? finalQuiz.options : [],
      correctOption: finalQuiz ? finalQuiz.correctOption : ''
    };
  }

  function buildFastSolvePayload(q, isContinue, gradeProfile) {
    const gp = gradeProfile || getGradeTeachingProfile();
    if (isPlaceholderQuestion(q)) {
      const notice = '当前 AI 识图引擎未连接且本地未能识别出完整算式，请先检查本地 AI 服务登录状态，或点击上方「输入题目」直接输入题目内容。';
      return wrapOfflineResponse({
        stage: 'guide',
        isSolved: false,
        speechReply: notice,
        chalkSteps: [
          { type: 'heading', text: '暂未识别出完整题目' },
          { type: 'callout', badge: '提示', tone: 'amber', text: notice }
        ],
        quickFollowUps: ['我可以输入题目文字吗', '怎么恢复AI老师连接']
      }, gp, { isFast: true });
    }
    const parsedFast = HD.evaluateArithmeticExpression((q.studentAnswer || q.correctAnswer || q.label) || '');
    if (!isContinue && q.chalkboard && Array.isArray(q.chalkboard.fastSteps) && q.chalkboard.fastSteps.length) {
      return wrapOfflineResponse({
        stage: 'mastered',
        isSolved: false,
        speechReply: q.chalkboard.fastSpeech || `这道题按关键步骤直接计算，正确答案是 ${q.correctAnswer || ''}。`,
        chalkSteps: q.chalkboard.fastSteps.map(s => Object.assign({}, s)),
        quickFollowUps: gp.quickFollowUps.slice()
      }, gp, { isFast: true });
    }
    if (parsedFast) {
      const fastSteps = [];
      if (!isContinue && !q.isCorrect && (q.studentAnswer || parsedFast.studentAnswer)) {
        fastSteps.push({
          type: 'compare',
          wrongLabel: q.studentAnswer || parsedFast.studentAnswer,
          reasonTag: parsedFast.diffHint || '计算偏差',
          rightLabel: parsedFast.correctAnswer,
          revealRight: true
        });
      }
      if (!isContinue && Array.isArray(parsedFast.fastSteps) && parsedFast.fastSteps.length) {
        parsedFast.fastSteps.forEach(s => fastSteps.push(Object.assign({}, s)));
      } else {
        fastSteps.push({ type: 'heading', text: isContinue ? '极速续讲结论' : '极速解题步骤' });
        fastSteps.push({
          type: 'bullet',
          stepNum: 1,
          text: parsedFast.explanation || `按运算规则直接计算 ${parsedFast.a} ${parsedFast.op} ${parsedFast.b}`
        });
        fastSteps.push({ type: 'bulletCheck', text: `最终正确答案：{{box:${parsedFast.correctAnswer} ✓}}` });
      }
      const fastTalk = gp.isSenior
        ? (isContinue
            ? `接上一步直接收口：答案是 ${parsedFast.expected}。`
            : `直接看结论：${parsedFast.a} ${parsedFast.op} ${parsedFast.b} = ${parsedFast.expected}。${parsedFast.explanation || ''}`)
        : (isContinue
            ? `我们接着刚才的思路直接收尾：${parsedFast.explanation || ''} 所以最终答案就是 ${parsedFast.expected}。`
            : (parsedFast.fastSpeech || `这道题直接算就行：${parsedFast.explanation || ''} 所以正确答案是 ${parsedFast.expected}。`));
      return wrapOfflineResponse({
        stage: 'mastered',
        isSolved: false,
        speechReply: fastTalk,
        chalkSteps: fastSteps,
        quickFollowUps: gp.quickFollowUps.slice()
      }, gp, { isFast: true });
    }
    const rawAnalysis = String(q.analysis || '').trim();
    const analysisParts = rawAnalysis
      ? rawAnalysis.split(/[。；;]+/).map(s => s.trim()).filter(Boolean).slice(0, isContinue ? 2 : 3)
      : [];
    const isImgPlaceholder = q.isImageQa && (!q.label || /^(拍照提问题目|学生上传的题目图片)$/.test(String(q.label).trim()));
    const imgFocusLabel = isImgPlaceholder ? '上方拍摄题图' : `“${q.label || '当前题目'}”`;
    const fallbackSteps = analysisParts.length
      ? [
          { type: 'heading', text: isContinue ? '极速续讲结论' : (gp.isHighSchool ? '极速采分步骤' : '极速解题步骤') },
          ...analysisParts.map((part, idx) => ({
            type: idx === analysisParts.length - 1 && !q.correctAnswer ? 'bulletCheck' : 'bullet',
            stepNum: idx + 1,
            text: part
          })),
          ...(q.correctAnswer ? [{ type: 'bulletCheck', text: `最终答案：{{box:${q.correctAnswer} ✓}}` }] : [])
        ]
      : [
          { type: 'heading', text: isContinue ? '极速续讲结论' : (gp.isHighSchool ? '极速采分步骤' : '极速解题步骤') },
          ...(isContinue ? [] : [{ type: 'bullet', stepNum: 1, text: gp.isHighSchool ? `破题定位：锁定${imgFocusLabel}的核心已知条件与采分目标` : `审题定位：抓出${imgFocusLabel}中的核心已知条件与所求目标` }]),
          { type: 'bullet', stepNum: isContinue ? 1 : 2, text: gp.isHighSchool ? '核心推导：代入对应公式或定理完成关键变形，留意定义域与符号边界' : '套用规律：紧接前序思路代入核心公式、定义或关键推导步骤' },
          { type: 'bulletCheck', text: q.correctAnswer ? `最终结论：{{box:${q.correctAnswer} ✓}}` : '得出结论：按上述推导整理即可得到完整准确答案 ✓' }
        ];
    const plainSpeech = rawAnalysis
      ? `${isContinue ? '接上一步直接看结论：' : (gp.isHighSchool ? '直接切入核心步骤：' : '直接看解题过程：')}${rawAnalysis.replace(/[？?]+\s*$/, '。')}`
      : (q.correctAnswer
          ? `${isContinue ? '接上一步直接收尾，' : (gp.isHighSchool ? '先定破题方法再按关键采分步推进，' : '这道题先锁定已知条件再代入对应规则推导，')}最终正确答案是 ${q.correctAnswer}。`
          : (gp.isHighSchool ? '直接锁定核心已知量并代入对应定理推导，注意检查边界与符号即可得出结论。' : '这道题直接抓核心条件并代入对应公式或规律完成推导，即可核对得出完整结论。'));
    return wrapOfflineResponse({
      stage: 'mastered',
      isSolved: false,
      speechReply: plainSpeech,
      chalkSteps: fallbackSteps,
      quickFollowUps: gp.quickFollowUps.slice()
    }, gp, { isFast: true });
  }

  async function generateHomeworkStepFeedback({
    mode,
    sceneType,
    question,
    studentReply,
    circledRegion,
    conversationKey,
    currentPrompt,
    history,
    boardSummary,
    turnCount,
    paceState,
    studyContext,
    onThinking,
    timeoutMs,
    skipRemote
  }) {
    const q = question || {};
    const convKey = conversationKey || (q.id ? `hw_chalk_${q.id}` : 'hw_chalk_default');
    const resolvedStudyCtx = resolveLocalStudyContext(q, studyContext);
    const gp = getGradeTeachingProfile(resolvedStudyCtx);
    const pace = paceState && typeof paceState === 'object' ? paceState : {};
    const quotas = gp.estimateQuotas(q, {
      hasQuestionImage: Boolean(circledRegion && circledRegion.cropDataUrl),
      knownDifficulty: pace.difficulty || ''
    });
    const quizzesAsked = Math.max(0, Number(pace.quizzesAsked) || 0);
    const quizBudget = Math.max(1, Math.min(quotas.quizBudget, Number(pace.quizBudget) || quotas.quizBudget));
    const remainingQuiz = Math.max(0, quizBudget - quizzesAsked);
    const wrongStreak = Math.max(0, Number(pace.wrongStreak) || 0);

    let remoteAuthRequired = false;
    if (!skipRemote && global.AiBridge && typeof global.AiBridge.evaluateHomework === 'function') {
      const hrPayload = q.handRaiseBoard
        ? Object.assign({}, q.handRaiseBoard, currentPrompt ? { promptQuestion: currentPrompt } : {})
        : (currentPrompt ? { promptQuestion: currentPrompt } : null);
      const res = await global.AiBridge.evaluateHomework({
        mode: mode || 'v1_answer',
        sceneType: sceneType || '',
        question: {
          id: q.id,
          label: q.label,
          subject: q.subject || '',
          questionType: q.questionType || '',
          difficulty: q.difficulty || '',
          studentAnswer: q.studentAnswer,
          correctAnswer: q.correctAnswer,
          isCorrect: q.isCorrect,
          isFreeQa: Boolean(q.isFreeQa),
          analysis: q.analysis,
          handRaiseBoard: hrPayload
        },
        studentReply: studentReply || '',
        circledRegion: circledRegion || null,
        conversationKey: convKey,
        history: Array.isArray(history) ? history.slice(-8) : [],
        boardSummary: boardSummary || '',
        turnCount: Number(turnCount) || 0,
        paceState: {
          quizzesAsked,
          quizBudget,
          wrongStreak,
          difficulty: pace.difficulty || quotas.difficulty || '',
          currentSegmentIndex: Number(pace.currentSegmentIndex) || 0,
          currentSegmentTitle: pace.currentSegmentTitle || '',
          hasRemainingSegments: Boolean(pace.hasRemainingSegments)
        },
        studyContext: resolvedStudyCtx,
        timeoutMs: timeoutMs || (mode === 'explain' || mode === 'fast_explain' ? 12000 : 18000),
        onThinking
      });
      if (res && res.ok && res.speechReply) {
        return res;
      }
      if (res && res.authRequired) {
        remoteAuthRequired = true;
      }
    }

    const markAuth = (payload) => (remoteAuthRequired && payload ? Object.assign({}, payload, { authRequired: true }) : payload);

    // 离线兜底：极速讲解模式（按 DSE 四阶年级适配，绝不主动弹窗）
    if (mode === 'fast_explain' || mode === 'fast_continue') {
      return markAuth(buildFastSolvePayload(q, mode === 'fast_continue', gp));
    }

    if (mode === 'fast_followup') {
      const cleanUserAsk = String(studentReply || '').trim();
      const rawAns = buildOfflineTutorReply({ question: q, userText: cleanUserAsk, circledRegion })
        .replace(/[^。！？?!]*[？?]\s*$/, '')
        .replace(/[？?]+/g, '。')
        .trim() || `针对你的疑问，本题直接按照核心步骤推导即可得出 ${q.correctAnswer || '正确结论'}。`;
      return wrapOfflineResponse({
        stage: 'mastered',
        isSolved: false,
        speechReply: rawAns,
        chalkSteps: [
          { type: 'bullet', stepNum: 1, text: cleanUserAsk ? `针对疑问“${cleanUserAsk}”：` : '补充说明：' },
          { type: 'bulletCheck', text: rawAns }
        ]
      }, gp, { isFast: true });
    }

    // 离线兜底：阶段暂停时点击「这步没懂 / 细讲这一步」
    if (mode === 'v1_step_confused') {
      const segTitle = pace.currentSegmentTitle || '这一步';
      const parsedStep = HD.evaluateArithmeticExpression((q.studentAnswer || q.correctAnswer || q.label) || '');
      let explainLine = q.analysis ? String(q.analysis).split(/[。；;]/)[0] : '把这一步拆成最直观的条件和运算，一步步核对就不容易乱';
      if (parsedStep && parsedStep.op === '+' && parsedStep.a < 10 && parsedStep.b < 10 && parsedStep.a + parsedStep.b >= 10) {
        const big = Math.max(parsedStep.a, parsedStep.b);
        const small = Math.min(parsedStep.a, parsedStep.b);
        const need = 10 - big;
        explainLine = `大数 ${big} 离 10 只差 ${need}，所以从小数 ${small} 里借 ${need} 给 ${big} 凑成 10，${small} 还剩 ${small - need}`;
      }
      const speech = gp.isSenior
        ? `我们把「${segTitle}」展开来看：${explainLine}。核对清楚后点继续即可回到主线。`
        : `没关系，我们把「${segTitle}」再拆细一点来看：${explainLine}。看明白后点继续，老师接着往下讲。`;
      return wrapOfflineResponse({
        stage: 'guide',
        isSolved: false,
        segments: [{
          segmentId: 'seg_step_help',
          title: `细讲：${segTitle}`,
          speech,
          chalkSteps: [
            { type: 'bullet', text: `细化拆解：${explainLine}` }
          ],
          endAction: 'pause',
          pauseHint: '看懂这一步后点击继续',
          nextPreview: pace.hasRemainingSegments ? '回到原讲解继续' : '核对结论',
          quiz: null
        }]
      }, gp);
    }

    // 离线兜底：中途主动插话答疑（保留主线暂停回跳）
    if (mode === 'v1_interrupt') {
      const cleanAsk = String(studentReply || '').trim();
      const ans = buildOfflineTutorReply({ question: q, userText: cleanAsk, circledRegion })
        .replace(/[^。！？?!]*[？?]\s*$/, '')
        .trim() || `好问题，围绕「${cleanAsk}」的关键点在于核对题干条件与这一步的对应关系。`;
      const tailHint = pace.hasRemainingSegments
        ? (gp.isSenior ? '理清后点继续回到原讲解。' : '明白后点一下继续，我们回到刚才的黑板接着讲。')
        : '';
      return wrapOfflineResponse({
        stage: 'guide',
        isSolved: false,
        segments: [{
          segmentId: 'seg_interrupt',
          title: '插话即时答疑',
          speech: `${ans}${tailHint ? ' ' + tailHint : ''}`,
          chalkSteps: [
            { type: 'bullet', text: cleanAsk ? `回应提问「${cleanAsk.slice(0, 20)}」：${ans}` : ans }
          ],
          endAction: 'pause',
          pauseHint: pace.hasRemainingSegments ? '答疑完成，可点继续原讲解' : '看懂后可继续提问或总结',
          nextPreview: pace.hasRemainingSegments ? '继续原讲解' : '',
          quiz: null
        }]
      }, gp);
    }

    // 离线兜底：深度讲解开场（反剧透 + 以当前年级为主、题目难度为辅联合分段编排）
    if (mode === 'explain' && q.chalkboard) {
      if (isPlaceholderQuestion(q)) {
        const notice = '当前 AI 识图服务未登录或暂未连接，且本地未从图片中提取到完整算式。请检查本地 AI 服务登录状态后重试，或点击上方「输入题目」直接打字/语音告诉我题目。';
        return markAuth(wrapOfflineResponse({
          stage: 'guide',
          isSolved: false,
          segments: [{
            segmentId: 'seg_unparsed_notice',
            title: '暂未识别出题目内容',
            speech: notice,
            chalkSteps: [
              { type: 'heading', text: '暂未识别出完整题目' },
              { type: 'callout', badge: '提示', tone: 'amber', text: notice }
            ],
            endAction: 'pause',
            pauseHint: '可输入题目文字或检查AI服务登录',
            nextPreview: '',
            quiz: null
          }]
        }, gp));
      }
      if (Array.isArray(q.chalkboard.initialSegments) && q.chalkboard.initialSegments.length) {
        const clonedSegs = q.chalkboard.initialSegments.map((seg) => Object.assign({}, seg, {
          chalkSteps: Array.isArray(seg.chalkSteps) ? seg.chalkSteps.map(s => Object.assign({}, s)) : [],
          quiz: seg.quiz ? Object.assign({}, seg.quiz, { options: Array.isArray(seg.quiz.options) ? seg.quiz.options.slice() : [] }) : null
        }));
        const capped = mergeOfflineSegmentsToCap(clonedSegs, quotas.maxSegmentsPerTurn);
        return wrapOfflineResponse({
          stage: 'diagnose',
          isSolved: false,
          difficulty: quotas.difficulty,
          difficultyLabel: quotas.difficultyLabel,
          quotas,
          segments: capped
        }, gp);
      }
      const parsedBoardArith = HD.evaluateArithmeticExpression((q.studentAnswer || q.correctAnswer || q.label) || '');
      if (!parsedBoardArith) {
        const initSteps = Array.isArray(q.chalkboard.initialSteps)
          ? q.chalkboard.initialSteps.filter(s => s && s.type !== 'kv')
          : [];
        const qStep = initSteps.find(s => s && s.type === 'question');
        const initQuiz = q.chalkboard.initialQuiz || null;
        return markAuth(wrapOfflineResponse({
          stage: 'diagnose',
          isSolved: false,
          speechReply: q.chalkboard.voiceIntro || `我们先看这道 ${q.label || '题目'}，聚焦关键一步该怎么切入？`,
          chalkSteps: initSteps,
          followUpQuestion: (initQuiz && initQuiz.question) || (qStep && qStep.text) || '这一步你觉得应该选哪个思路？',
          questionOptions: (initQuiz && Array.isArray(initQuiz.options)) ? initQuiz.options.slice(0, 3) : [],
          correctOption: (initQuiz && initQuiz.correctOption) || ''
        }, gp));
      }
    }

    if (mode === 'explain' && !q.chalkboard && isPlaceholderQuestion(q)) {
      const notice = '当前 AI 识图服务未登录或暂未连接，暂时无法读取这张题图。请检查本地 AI 服务登录状态，或点击上方「输入题目」直接把题目发给我讲解。';
      return markAuth(wrapOfflineResponse({
        stage: 'guide',
        isSolved: false,
        segments: [{
          segmentId: 'seg_unparsed_free',
          title: '暂未读取到题图内容',
          speech: notice,
          chalkSteps: [
            { type: 'heading', text: '暂未读取到题目内容' },
            { type: 'callout', badge: '提示', tone: 'amber', text: notice }
          ],
          endAction: 'pause',
          pauseHint: '可直接输入题目或恢复AI登录',
          nextPreview: '',
          quiz: null
        }]
      }, gp));
    }

    if (mode === 'explain') {
      const parsedFree = HD.evaluateArithmeticExpression((q.studentAnswer || q.correctAnswer || q.label) || '');
      if (parsedFree) {
        const isMake10 = parsedFree.op === '+' && parsedFree.a < 10 && parsedFree.b < 10 && parsedFree.a + parsedFree.b >= 10;
        if (gp.isSenior) {
          const askText = `直接心算核对，${parsedFree.a} ${parsedFree.op} ${parsedFree.b} 的结果是？`;
          return wrapOfflineResponse({
            stage: 'diagnose',
            isSolved: false,
            segments: [{
              segmentId: 'seg_1',
              title: '快速核对',
              speech: `看清运算符号，${askText}`,
              chalkSteps: [
                { type: 'heading', text: '算式核对' },
                { type: 'bullet', stepNum: 1, text: `计算目标：{{box:${parsedFree.a} ${parsedFree.op} ${parsedFree.b} = ?}}` },
                { type: 'question', text: askText }
              ],
              endAction: 'quiz',
              quiz: {
                question: askText,
                options: [String(Math.max(0, parsedFree.expected - 1)), String(parsedFree.expected), String(parsedFree.expected + 1)],
                correctOption: String(parsedFree.expected)
              }
            }]
          }, gp);
        }
        const askText = isMake10
          ? '把哪个数字拆开凑十会更方便？'
          : (parsedFree.socraticQuestion || `${parsedFree.a} ${parsedFree.op} ${parsedFree.b} 等于多少呀？`);
        const opts = isMake10
          ? [`把 ${parsedFree.a} 拆开`, `把 ${parsedFree.b} 拆开`]
          : [String(Math.max(0, parsedFree.expected - 1)), String(parsedFree.expected), String(parsedFree.expected + 1)];
        const correctOpt = isMake10
          ? `把 ${Math.min(parsedFree.a, parsedFree.b)} 拆开`
          : String(parsedFree.expected);
        return wrapOfflineResponse({
          stage: 'diagnose',
          isSolved: false,
          segments: [{
            segmentId: 'seg_1',
            title: isMake10 ? '选定凑十方向' : '观察算式',
            speech: isMake10
              ? `算 ${parsedFree.a} 加 ${parsedFree.b} 用凑十法特别方便！先想一想，${askText}`
              : `这道 ${parsedFree.a} ${parsedFree.op} ${parsedFree.b} 我们一步步来算！${askText}`,
            chalkSteps: [
              { type: 'heading', text: isMake10 ? '凑十法切入' : '分步思路拆解' },
              { type: 'bullet', stepNum: 1, text: `观察两个数：{{circle:${parsedFree.a} ${parsedFree.op} ${parsedFree.b} = ?}}` },
              { type: 'question', text: askText }
            ],
            endAction: 'quiz',
            quiz: { question: askText, options: opts, correctOption: correctOpt }
          }]
        }, gp);
      }

      // 概念/辨析类在线答疑离线兜底（杜绝“先找已知条件”假选项）
      const labelStr = String(q.label || '').trim();
      const isConceptQa = /(?:为什么|为何|区别|不同|什么意思|是什么|怎么理解|原理|定义)/.test(labelStr);
      if (isConceptQa) {
        const isTense = /完成时|过去时/.test(labelStr);
        if (isTense) {
          const checkQ = '“我弄丢钥匙导致现在进不去门”，动词应选哪个？';
          const segs = gp.isHighSchool
            ? [{
                segmentId: 'seg_1',
                title: '核心区别与实战辨析',
                speech: `核心差异看“是否强调对现在的结果影响”：一般过去时只交代过去动作，现在完成时强调过去动作延续或影响至今。实战判断：${checkQ}`,
                chalkSteps: [
                  { type: 'heading', text: '时态辨析核心' },
                  { type: 'bullet', stepNum: 1, text: '一般过去时（did）：动作与时间点均停留在过去' },
                  { type: 'bullet', stepNum: 2, text: '现在完成时（have done）：{{box:强调对现在造成的结果/影响}}' },
                  { type: 'question', text: checkQ }
                ],
                endAction: 'quiz',
                quiz: { question: checkQ, options: ['lost', 'have lost', 'was losing'], correctOption: 'have lost' }
              }]
            : [
                {
                  segmentId: 'seg_1',
                  title: '先抓核心区别',
                  speech: '区分这两个时态只要抓一条线：一般过去时只说过去发生过、和现在没关系；现在完成时强调过去做的事一直影响到现在。看清楚对比后点继续，我们来试一道小例句。',
                  chalkSteps: [
                    { type: 'heading', text: '一般过去时 vs 现在完成时' },
                    { type: 'bullet', stepNum: 1, text: '一般过去时：只看过去时间点（yesterday / last week）' },
                    { type: 'bullet', stepNum: 2, text: '现在完成时：{{box:过去动作对现在仍有结果或影响}}' }
                  ],
                  endAction: 'pause',
                  pauseHint: '看清核心区别后点击继续',
                  nextPreview: '例句实战辨析',
                  quiz: null
                },
                {
                  segmentId: 'seg_2',
                  title: '例句实战判断',
                  speech: `马上检验一下：${checkQ}`,
                  chalkSteps: [{ type: 'question', text: checkQ }],
                  endAction: 'quiz',
                  quiz: { question: checkQ, options: ['lost', 'have lost', 'was losing'], correctOption: 'have lost' }
                }
              ];
          return wrapOfflineResponse({
            stage: 'diagnose',
            isSolved: false,
            difficulty: quotas.difficulty,
            difficultyLabel: quotas.difficultyLabel,
            quotas,
            segments: mergeOfflineSegmentsToCap(segs, quotas.maxSegmentsPerTurn)
          }, gp);
        }

        const isTriangle180 = /三角形.*180/.test(labelStr);
        if (isTriangle180) {
          const checkQ = '若一个三角形有两个角分别是 50° 和 60°，第三个角是多少度？';
          const triSegs = gp.isSenior
            ? [{
                segmentId: 'seg_1',
                title: '平行线证明与速验',
                speech: `过顶点作对边平行线，利用内错角相等可把三角形三个内角拼成一个平角，因此和恒为 180 度。顺手检验：${checkQ}`,
                chalkSteps: [
                  { type: 'heading', text: '三角形内角和 180° 原理' },
                  { type: 'bullet', stepNum: 1, text: '过顶点作底边平行线 → 借助{{squiggle:内错角相等}}转化' },
                  { type: 'bullet', stepNum: 2, text: '三个内角拼合为一个{{box:平角 = 180°}}' },
                  { type: 'question', text: checkQ }
                ],
                endAction: 'quiz',
                quiz: { question: checkQ, options: ['60°', '70°', '80°'], correctOption: '70°' }
              }]
            : [
                {
                  segmentId: 'seg_1',
                  title: '拼角直观原理',
                  speech: '把三角形纸片的三个角剪下来拼在一起，刚好拼成一条直直的平角，平角就是 180 度！看明白后点继续，算一道小练习试试。',
                  chalkSteps: [
                    { type: 'heading', text: '为什么三角形内角和是 180°' },
                    { type: 'bullet', stepNum: 1, text: '把三个角拼到同一点 → 刚好组成一个{{box:平角（180°）}}' }
                  ],
                  endAction: 'pause',
                  pauseHint: '看懂拼角原理后点击继续',
                  nextPreview: '小练习检验',
                  quiz: null
                },
                {
                  segmentId: 'seg_2',
                  title: '小练习验证',
                  speech: checkQ,
                  chalkSteps: [{ type: 'question', text: checkQ }],
                  endAction: 'quiz',
                  quiz: { question: checkQ, options: ['70°', '80°'], correctOption: '70°' }
                }
              ];
          return wrapOfflineResponse({
            stage: 'diagnose',
            isSolved: false,
            difficulty: quotas.difficulty,
            difficultyLabel: quotas.difficultyLabel,
            quotas,
            segments: mergeOfflineSegmentsToCap(triSegs, quotas.maxSegmentsPerTurn)
          }, gp);
        }
      }

      const isImgPlaceholder = q.isImageQa && (!q.label || /^(拍照提问题目|学生上传的题目图片)$/.test(labelStr));
      const freeAsk = gp.isHighSchool
        ? '切入这道题时，最容易忽略的限制条件或核心公式是哪一类？'
        : '看清题目条件后，你更想先从哪一步开始拆解？';
      return wrapOfflineResponse({
        stage: 'diagnose',
        isSolved: false,
        segments: [{
          segmentId: 'seg_1',
          title: '审题与思路切入',
          speech: gp.isSenior
            ? `先锁定题干已知与所求目标。${freeAsk}`
            : `老师收到你的问题啦！我们先一起看清题干关键信息。${freeAsk}`,
          chalkSteps: [
            { type: 'heading', text: gp.isHighSchool ? '审题定位与破题框架' : '在线答疑 · 思路拆解' },
            { type: 'bullet', stepNum: 1, text: isImgPlaceholder ? '定位上方拍摄题图中的已知条件与所求目标' : `锁定题干关键信息：${labelStr || '请结合题目条件分析'}` },
            { type: 'question', text: freeAsk }
          ],
          endAction: 'quiz',
          quiz: {
            question: freeAsk,
            options: gp.isHighSchool ? ['锁定公式与隐含限制条件', '先看完整规范步骤'] : ['从关键已知条件入手', '直接看一步示例'],
            correctOption: ''
          }
        }]
      }, gp);
    }

    if (mode === 'handraise_open' || mode === 'circle_ask') {
      const parsed0 = HD.evaluateArithmeticExpression((q.studentAnswer || q.correctAnswer || q.label) || '');
      const askText = (parsed0 && parsed0.socraticQuestion)
        || (q.handRaiseBoard && q.handRaiseBoard.promptQuestion)
        || (gp.isSenior ? '对照关键条件，这一步的转化结果应该是什么？' : '我们先观察一下题目关键数字，你觉得第一步应该怎么入手呢？');
      const stepText = (mode === 'circle_ask' && studentReply)
        ? `围绕提问“${studentReply}”：锁定核心条件与转化关系`
        : ((parsed0 && parsed0.socraticIntro) || `观察题目 ${q.label || ''}：先找出关键突破口，留出待填“?”`);
      const speechReply = gp.isSenior
        ? (mode === 'circle_ask' ? `直接看你圈出的这部分：先理顺关键转化逻辑。${askText}` : `小黑板已列出切入框架。${askText}`)
        : (mode === 'circle_ask'
            ? `我看到你圈出的部位和问题啦！我们先不用急着一步算完，先把关键结构理清。${askText}`
            : `没问题，老师在小黑板上先写下第一步引导。${askText}`);
      return wrapOfflineResponse({
        stage: 'diagnose',
        isSolved: false,
        speechReply,
        chalkSteps: [
          { type: 'heading', text: mode === 'circle_ask' ? '圈问思路引导' : '伴学小黑板引导' },
          { type: 'bullet', text: stepText },
          { type: 'question', text: askText }
        ],
        followUpQuestion: askText
      }, gp);
    }

    if (mode === 'handraise' && q.handRaiseBoard) {
      const fallback = q.handRaiseBoard.followUpReply || (gp.isSenior ? '思路准确，顺着这一步直接核对结论即可。' : '思路很有方向！那顺着这一步继续往下推，最后结果是多少呢？');
      return wrapOfflineResponse({
        stage: 'guide',
        isSolved: false,
        speechReply: fallback,
        chalkSteps: [
          { type: 'bullet', text: fallback },
          { type: 'question', text: gp.isSenior ? '顺着这一步，最终结论是什么？' : '你能把接下来的算式或结论说出来吗？' }
        ],
        followUpQuestion: gp.isSenior ? '顺着这一步，最终结论是什么？' : '你能把接下来的算式或结论说出来吗？'
      }, gp);
    }

    if (mode === 'v1_confused') {
      const parsedC = HD.evaluateArithmeticExpression((q.studentAnswer || q.correctAnswer || q.label) || '');
      // 达到重试上限时直接温柔示范并收束/暂停，绝不反复逼问
      if (wrongStreak + 1 >= quotas.maxWrongRetries) {
        const finalDemo = parsedC
          ? `${parsedC.explanation} 最终正确答案是 ${parsedC.expected}。`
          : (q.analysis || `直接看关键步骤即可得出 ${q.correctAnswer || '正确结论'}。`);
        return wrapOfflineResponse({
          stage: 'mastered',
          isSolved: true,
          segments: [{
            segmentId: 'seg_demo_done',
            title: '直接示范与总结',
            speech: gp.isSenior ? `直接点破这一步：${finalDemo}` : `没关系，老师直接把这一步示范给你看：${finalDemo}`,
            chalkSteps: [
              { type: 'bulletCheck', text: parsedC ? `完整解法：{{box:${parsedC.correctAnswer} ✓}}` : `关键解法：${finalDemo}` },
              { type: 'callout', text: gp.isHighSchool ? '核心要点：复盘易卡壳的转化条件即可稳稳拿分' : '记住这个方法，下次遇到同类题就能顺畅算出来' }
            ],
            endAction: 'complete',
            quiz: null
          }]
        }, gp);
      }

      if (parsedC && parsedC.op === '+' && parsedC.a < 10 && parsedC.b < 10 && parsedC.a + parsedC.b >= 10) {
        const big = Math.max(parsedC.a, parsedC.b);
        const small = Math.min(parsedC.a, parsedC.b);
        const need = 10 - big;
        const rest = small - need;
        const easyAsk = `大数 ${big} 凑成 10 借走了 ${need}，那 10 + ${rest} 等于几？`;
        return wrapOfflineResponse({
          stage: 'guide',
          isSolved: false,
          segments: [{
            segmentId: 'seg_hint',
            title: '降维小步提示',
            speech: `没关系，我们放慢半拍：大数 ${big} 离 10 只差 ${need}，从 ${small} 借 ${need} 凑成 10，还剩 ${rest}。${remainingQuiz > 0 ? easyAsk : `10 加 ${rest} 就等于 ${parsedC.expected}。`}`,
            chalkSteps: [
              { type: 'bullet', text: `提示：大数 ${big} 凑 10 借 ${need}，小数 ${small} 剩 ${rest}` },
              ...(remainingQuiz > 0 ? [{ type: 'question', text: easyAsk }] : [{ type: 'bulletCheck', text: `最终结果：{{box:10 + ${rest} = ${parsedC.expected} ✓}}` }])
            ],
            endAction: remainingQuiz > 0 ? 'quiz' : 'complete',
            quiz: remainingQuiz > 0 ? { question: easyAsk, options: [String(parsedC.expected - 1), String(parsedC.expected)], correctOption: String(parsedC.expected) } : null
          }],
          isSolved: remainingQuiz <= 0
        }, gp);
      }

      const reply = gp.isSenior
        ? '直接看这一步的关键提示：先把核心关系式列出来，再代入已知量核对。'
        : (q.confusedReply || '没关系，我们换个更直观的小步，先看最关键的一个条件。');
      return wrapOfflineResponse({
        stage: 'guide',
        isSolved: false,
        segments: [{
          segmentId: 'seg_hint',
          title: '关键提示',
          speech: reply,
          chalkSteps: [{ type: 'bullet', text: reply }],
          endAction: 'pause',
          pauseHint: '看懂提示后点继续或直接提问',
          nextPreview: '',
          quiz: null
        }]
      }, gp);
    }

    const parsed = HD.evaluateArithmeticExpression((q.studentAnswer || q.correctAnswer || q.label) || '');
    const replyClean = String(studentReply || '').trim();

    if (mode === 'deep_continue') {
      if (parsed) {
        const askText = gp.isSenior
          ? `核对一下关键结果：${parsed.a} ${parsed.op} ${parsed.b} 等于？`
          : `刚看完了完整过程，检验一步：${parsed.a} ${parsed.op} ${parsed.b} 的最终答案是多少？`;
        return wrapOfflineResponse({
          stage: 'guide',
          isSolved: false,
          segments: [{
            segmentId: 'seg_check',
            title: '核心检验',
            speech: askText,
            chalkSteps: [
              { type: 'heading', text: '关键点检验' },
              { type: 'question', text: askText }
            ],
            endAction: 'quiz',
            quiz: {
              question: askText,
              options: [String(parsed.expected - 1), String(parsed.expected), String(parsed.expected + 1)],
              correctOption: String(parsed.expected)
            }
          }]
        }, gp);
      }
      const deepCheckAsk = gp.isHighSchool
        ? '回顾刚才的极速推导，本题最容易扣分的关键限制或转化步是哪一步？'
        : (q.correctAnswer ? `看完了极速步骤，你确认最终结论「${q.correctAnswer}」的关键推导依据了吗？` : '看完极速解答，这一题最容易出错的环节是哪一步？');
      return wrapOfflineResponse({
        stage: 'guide',
        isSolved: false,
        segments: [{
          segmentId: 'seg_check',
          title: '深度巩固检验',
          speech: gp.isSenior ? deepCheckAsk : `刚看完了完整步骤，我们快速检验一下核心理解：${deepCheckAsk}`,
          chalkSteps: [
            { type: 'heading', text: '关键理解检验' },
            { type: 'question', text: deepCheckAsk }
          ],
          endAction: 'quiz',
          quiz: {
            question: deepCheckAsk,
            options: gp.isHighSchool ? ['抓准隐含条件与关键变形', '已掌握完整采分逻辑'] : ['关键计算/转化步骤', '已经完全懂啦'],
            correctOption: ''
          }
        }]
      }, gp);
    }

    if (mode === 'v1_answer' && parsed) {
      const expectedStr = String(parsed.expected);
      const isRight = new RegExp(`(?:^|[^\\d.])${expectedStr.replace('.', '\\.')}(?:$|[^\\d.])`).test(replyClean);
      if (isRight) {
        const ruleSummary = parsed.op === '+' && parsed.a < 10 && parsed.b < 10 && parsed.a + parsed.b >= 10
          ? `口诀小结：看大数、拆小数、凑成十、加剩数（${Math.max(parsed.a, parsed.b)} 凑十借 ${10 - Math.max(parsed.a, parsed.b)}）`
          : `思路小结：按规范拆解与数位核对，得数 ${parsed.expected} 完全准确`;
        return wrapOfflineResponse({
          stage: 'mastered',
          isSolved: true,
          isCorrectOrHelpful: true,
          segments: [{
            segmentId: 'seg_done',
            title: '通关总结',
            speech: gp.isSenior
              ? `准确，结果就是 ${parsed.expected}，这道题已经完全拿下。`
              : `太棒了，算出 ${parsed.expected} 完全正确！这道题的核心解法你已经稳稳掌握啦。`,
            chalkSteps: [
              { type: 'bulletCheck', text: `回答正确：{{box:${parsed.correctAnswer} ✓}}` },
              { type: 'callout', text: ruleSummary }
            ],
            endAction: 'complete',
            quiz: null
          }]
        }, gp);
      }

      // 响应「把 X 拆开」凑十法选择：此时才动态手绘拆数图解 -> 阶段暂停看图 -> 点继续后收尾或轻问
      if (parsed.op === '+' && parsed.a < 10 && parsed.b < 10 && parsed.a + parsed.b >= 10 && /拆/.test(replyClean)) {
        const big = Math.max(parsed.a, parsed.b);
        const small = Math.min(parsed.a, parsed.b);
        const pickedBig = new RegExp(`(?:^|\\D)${big}(?:\\D|$)`).test(replyClean) && !new RegExp(`(?:^|\\D)${small}(?:\\D|$)`).test(replyClean);
        const need = 10 - (pickedBig ? small : big);
        const rest = (pickedBig ? big : small) - need;
        const targetMake = pickedBig ? small : big;
        const diagramStep = (q.chalkboard && q.chalkboard.postSplitDiagram && !pickedBig)
          ? Object.assign({}, q.chalkboard.postSplitDiagram)
          : (parsed.decomposeSpec && !pickedBig ? Object.assign({}, parsed.decomposeSpec) : null);

        if (gp.isSenior || remainingQuiz <= 0) {
          // 高年级或提问预算已用完：1 段直接图解+收束通关，不啰嗦
          return wrapOfflineResponse({
            stage: 'mastered',
            isSolved: true,
            segments: [{
              segmentId: 'seg_finish',
              title: '凑十推演与结论',
              speech: pickedBig
                ? `把 ${big} 拆成 ${need} 和 ${rest} 也能算：先算 ${small} 加 ${need} 等于 10，再算 10 加 ${rest} 等于 ${parsed.expected}。`
                : `选得准！大数 ${big} 离 10 差 ${need}，把 ${small} 拆成 ${need} 和 ${rest}，先算 ${big} 加 ${need} 等于 10，再算 10 加 ${rest} 等于 ${parsed.expected}。`,
              chalkSteps: [
                ...(diagramStep ? [Object.assign({}, diagramStep, { revealResult: true, resultText: String(parsed.expected), finalText: `10 + ${rest} = ${parsed.expected}` })] : []),
                { type: 'bullet', stepNum: 1, text: `拆成 ${need} 和 ${rest}：先算 {{box:${targetMake} + ${need} = 10}}` },
                { type: 'bulletCheck', text: `再加剩数：{{box:10 + ${rest} = ${parsed.expected} ✓}}` },
                { type: 'callout', badge: '★ 凑十法口诀', tone: 'gold', text: `看大数、拆小数、凑成十、加剩数，别漏加剩下的 ${rest}！` }
              ],
              endAction: 'complete',
              quiz: null
            }]
          }, gp);
        }

        // 低/高小（且仍有预算）：Segment 1 画拆数连线图解并「暂停静待」看图 -> 点继续后 Segment 2 轻问最后一步收口
        const nextAsk = `现在算算看，10 + ${rest} 等于多少呀？`;
        return wrapOfflineResponse({
          stage: 'guide',
          isSolved: false,
          segments: [
            {
              segmentId: 'seg_diagram_pause',
              title: '凑十连线图解',
              speech: pickedBig
                ? `把 ${big} 拆开也可以算！给 ${small} 凑十需要借 ${need}，${big} 剩下 ${rest}，先算 ${small} 加 ${need} 等于 10。看清黑板上的拆数图后，点继续我们算最后一步。`
                : `选得太棒啦！大数 ${big} 离 10 只差 ${need}，我们把小数 ${small} 拆成 ${need} 和 ${rest}，先算 ${big} 加 ${need} 等于 10。看清黑板上的凑十图解后，点继续我们来算最后一步。`,
              chalkSteps: [
                ...(diagramStep ? [diagramStep] : []),
                { type: 'bullet', stepNum: 1, text: `把 {{highlight:${targetMake} 凑成 10}}：从 ${pickedBig ? big : small} 里借出 ${need}，还剩 ${rest}` },
                { type: 'bullet', stepNum: 2, text: `先凑整十：{{box:${targetMake} + ${need} = 10}}` }
              ],
              endAction: 'pause',
              pauseHint: '看清凑十图解后，点继续算最后一步',
              nextPreview: `计算 10 + ${rest}`,
              quiz: null
            },
            {
              segmentId: 'seg_final_check',
              title: '算出最终得数',
              speech: nextAsk,
              chalkSteps: [
                { type: 'question', text: nextAsk }
              ],
              endAction: 'quiz',
              quiz: {
                question: nextAsk,
                options: [String(parsed.expected - 1), String(parsed.expected), String(parsed.expected + 1)],
                correctOption: String(parsed.expected)
              }
            }
          ]
        }, gp);
      }

      if (/不确定|不会|不懂|不知道|忘了|难/.test(replyClean) || wrongStreak + 1 >= quotas.maxWrongRetries) {
        return wrapOfflineResponse({
          stage: 'mastered',
          isSolved: true,
          segments: [{
            segmentId: 'seg_resolve',
            title: '清晰拆解与结论',
            speech: `${parsed.explanation} 所以最终结果是 ${parsed.expected}。`,
            chalkSteps: [
              { type: 'bullet', stepNum: 1, text: parsed.explanation },
              { type: 'bulletCheck', text: `最终正确答案：{{box:${parsed.correctAnswer} ✓}}` }
            ],
            endAction: 'complete',
            quiz: null
          }]
        }, gp);
      }

      const midAsk = gp.isSenior ? `再核对一次关键计算，${parsed.a} ${parsed.op} ${parsed.b} 等于多少？` : '再仔细核对一下，这次你觉得等于多少呀？';
      return wrapOfflineResponse({
        stage: 'guide',
        isSolved: false,
        segments: [{
          segmentId: 'seg_retry',
          title: '错因点拨',
          speech: gp.isSenior ? `这个结果稍有偏差，注意进位/借位。${midAsk}` : `敢于尝试很棒！这一步注意先凑整十再加剩下的数。${midAsk}`,
          chalkSteps: [
            { type: 'bullet', text: '重点提示：先核对整十或个位这一步，再合起来算' },
            { type: 'question', text: midAsk }
          ],
          endAction: remainingQuiz > 0 ? 'quiz' : 'pause',
          quiz: remainingQuiz > 0
            ? { question: midAsk, options: [String(parsed.expected - 1), String(parsed.expected), String(parsed.expected + 1)], correctOption: String(parsed.expected) }
            : null
        }]
      }, gp);
    }

    const rawCorrect = String(q.correctAnswer || '').trim();
    const ansClean = isPlaceholderAnswer(rawCorrect) ? '' : rawCorrect;
    const isTrigMinRight = /1\/2|二分之一|0\.5/.test(replyClean) && /sin|三角|f\(x\)/i.test(String(q.label || ''));
    const isConceptRight = /have\s+lost|70/i.test(replyClean);
    const isExplicitMastery = /(懂了|明白了|学会了|搞懂了|已掌握|已经完全懂啦|完全会了)/.test(replyClean);
    const isNonMasteryPrompt = /^(?:按提示步骤继续计算|换一种更简单的方法|从关键已知条件入手|先看完整规范步骤|直接看一步示例|展开关键变形|换一种解法|看考场失分陷阱)$/.test(replyClean)
      || /[？?]$/.test(replyClean)
      || /^(?:为什么|怎么|如何|啥|什么|哪|求|帮我|讲讲|解释)/.test(replyClean);
    const matchedExactAnswer = Boolean(ansClean && ansClean.length <= 24 && replyClean.includes(ansClean));
    const isComprehended = isTrigMinRight
      || isConceptRight
      || isExplicitMastery
      || matchedExactAnswer
      || (mode === 'v1_answer'
          && !isPlaceholderQuestion(q)
          && !isNonMasteryPrompt
          && Boolean(ansClean || q.analysis)
          && (remainingQuiz <= 0 || Number(turnCount) >= 1)
          && replyClean.length >= 2
          && !/不确定|不会|不懂|不知道|忘了|难/.test(replyClean));

    if (mode === 'v1_answer' && isComprehended) {
      const answeredConcrete = isTrigMinRight || isConceptRight || matchedExactAnswer;
      const doneText = isTrigMinRight
        ? '准确：sin(5π/6) = 1/2，结合最大值 1 得值域 {{box:[1/2, 1] ✓}}'
        : (answeredConcrete && ansClean
            ? `回答正确：{{box:${ansClean} ✓}}`
            : (ansClean ? `核心结论：{{box:${ansClean} ✓}}` : '已理顺本题关键解题思路 ✓'));
      const summaryLine = isTrigMinRight
        ? '采分要点：[M1] 写出新角范围 θ∈[π/3, 5π/6] 并指出含波峰 π/2；[A1] 写出完整闭区间 [1/2, 1]'
        : (q.analysis && !/请核对已知条件与每一步运算符号/.test(q.analysis)
            ? `总结要点：${String(q.analysis).split(/[。；;]+/)[0]}`
            : '总结要点：抓准题目核心条件与易错边界即可稳定拿分');
      return wrapOfflineResponse({
        stage: 'mastered',
        isSolved: true,
        isCorrectOrHelpful: true,
        segments: [{
          segmentId: 'seg_mastered',
          title: '总结通关',
          speech: gp.isSenior
            ? '判断准确，踩中了最核心的得分点，这道题已经完整收束。'
            : (answeredConcrete ? '太棒了，你的思路特别清晰！这道题的关键方法你已经彻底掌握啦。' : '很好，这道题的关键方法已经理顺，遇到同类题按这个步骤做就行！'),
          chalkSteps: [
            { type: 'bulletCheck', text: doneText },
            { type: 'callout', text: summaryLine }
          ],
          endAction: 'complete',
          quiz: null
        }]
      }, gp);
    }

    if (mode === 'v1_answer' && isPlaceholderQuestion(q)) {
      const guideMsg = '这张题图暂未识别出完整算式或文字，建议先检查本地 AI 登录状态后重拍，或者直接用语音/文字把题目打出来，我就能一步步为你讲解。';
      return wrapOfflineResponse({
        stage: 'guide',
        isSolved: false,
        segments: [{
          segmentId: 'seg_need_text',
          title: '需要补充题目内容',
          speech: guideMsg,
          chalkSteps: [{ type: 'callout', badge: '提示', tone: 'amber', text: guideMsg }],
          endAction: 'pause',
          pauseHint: '可直接打字或语音输入题目内容',
          quiz: null
        }]
      }, gp);
    }

    const textReply = buildOfflineTutorReply({ question: q, userText: studentReply, circledRegion });
    return wrapOfflineResponse({
      stage: 'guide',
      isSolved: false,
      segments: [{
        segmentId: 'seg_guide',
        title: '思路跟进',
        speech: textReply.replace(/[？?]+$/, '。'),
        chalkSteps: [{ type: 'bullet', text: textReply.replace(/[？?]+$/, '。') }],
        endAction: 'pause',
        pauseHint: '看懂后可点继续或直接提问',
        quiz: null
      }]
    }, gp);
  }

  const SUBJECT_TO_BADGE = {
    '语文': '语',
    '数学': '数',
    '听力': '听',
    '阅读': '英',
    '英语': '英',
    '物理': '物',
    '化学': '化',
    '生物': '生',
    '地理': '地',
    '历史': '史',
    '经济': '经'
  };

  function inferSubjectFromFields(q, sample) {
    const qObj = q || {};
    const sObj = sample || {};
    const explicit = String(qObj.subject || '').trim();
    if (SUBJECT_TO_BADGE[explicit]) {
      return explicit === '英语' ? '阅读' : explicit;
    }
    const label = String(qObj.label || qObj.studentAnswer || '').trim();
    const combined = [
      explicit,
      qObj.questionType,
      qObj.knowledgeMain && qObj.knowledgeMain.name,
      qObj.knowledgeName,
      sObj.title,
      label,
      qObj.analysis
    ].filter(Boolean).join(' ');

    if (/物理|力学|电学|浮力|压强|光学|折射|电路|电流|电压|电阻|受力|加速度|摩擦力|牛顿|动能|势能/.test(combined)) return '物理';
    if (/化学|元素|化合价|方程式|摩尔|酸碱|氧化|还原|化学平衡|勒夏特列|离子|溶液/.test(combined)) return '化学';
    if (/生物|细胞|光合|呼吸作用|酶活性|遗传|基因|DNA|植物生长|生态/.test(combined)) return '生物';
    if (/地理|水循环|比例尺|气候|地形|板块|经纬|洋流|热岛|气压|风向/.test(combined)) return '地理';
    if (/历史|史料|古代|丝绸之路|朝代|条约|革命|文明/.test(combined)) return '历史';
    if (/经济|供需|GDP|通胀|边际|弹性|机会成本/.test(combined)) return '经济';
    if (/语文|文言|古诗|记叙文|议论文|作文|修辞|错别字|成语|病句|中心思想|看图写话/.test(combined)) return '语文';
    if (/听力|聆听|Paper\s*3|Listening|音频/i.test(combined)) return '听力';
    if (/英语|英文|English|Reading|Paper\s*1|完形|语法|时态|从句|主旨句/i.test(combined)) return '阅读';
    if (/[A-Za-z]{3,}(?:\s+[A-Za-z]{2,}){2,}/.test(label) && !/\b(?:sin|cos|tan|log|ln|lim|dx|dy)\b|[=+\-×÷^²³√]/i.test(label)) {
      return '阅读';
    }
    return '数学';
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(HD.STORAGE_HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (e) {}
    return [
      {
        id: 'hist_demo_text_1',
        dateGroup: '今天',
        time: '15:52',
        subject: '数',
        subjectFull: '数学',
        entryType: 'text',
        sourceLabel: '手动输入',
        questionText: '20以内进位加法：8 + 9 怎样用凑十法算才不易错？',
        questionType: '口算方法 · 20以内进位加法',
        correctAnswer: '17',
        title: '20以内进位加法：8 + 9 怎样用凑十法算才不易错？',
        isFreeQa: true
      },
      { id: 'hist_demo_1', dateGroup: '今天', time: '15:46', subject: '数', title: '小学数学 · 20以内进位加法', total: 3, correct: 1, wrong: 2, sampleId: 'sample_arithmetic' },
      {
        id: 'hist_demo_text_2',
        dateGroup: '今天',
        time: '15:45',
        subject: '英',
        subjectFull: '阅读',
        entryType: 'text',
        sourceLabel: '手动输入',
        questionText: '一般过去时和现在完成时在实际做题时有什么核心区别？',
        questionType: '英语语法 · 动词时态辨析',
        title: '一般过去时和现在完成时在实际做题时有什么核心区别？',
        isFreeQa: true
      },
      { id: 'hist_demo_2', dateGroup: '今天', time: '15:46', subject: '数', title: '高中数学 · 三角函数图像与性质', total: 1, correct: 1, wrong: 0, sampleId: 'sample_trig' },
      { id: 'hist_demo_3', dateGroup: '今天', time: '15:44', subject: '数', title: '小学数学 · 凑十法计算练习', total: 3, correct: 1, wrong: 2, sampleId: 'sample_arithmetic' },
      { id: 'hist_demo_4', dateGroup: '今天', time: '15:44', subject: '数', title: '小学数学 · 进位加法专项', total: 3, correct: 1, wrong: 2, sampleId: 'sample_arithmetic' },
      { id: 'hist_demo_5', dateGroup: '今天', time: '14:46', subject: '数', title: '高中数学 · 正弦函数单调区间', total: 1, correct: 1, wrong: 0, sampleId: 'sample_trig' },
      { id: 'hist_demo_6', dateGroup: '今天', time: '14:40', subject: '数', title: '小学数学 · 20以内口算批改', total: 3, correct: 1, wrong: 2, sampleId: 'sample_arithmetic' }
    ];
  }

  function saveHistoryItem(item) {
    const list = loadHistory().filter(x => x.id !== item.id);
    const normalized = Object.assign({ dateGroup: '今天', subject: '数' }, item);
    list.unshift(normalized);
    const capped = list.slice(0, 16);
    try {
      localStorage.setItem(HD.STORAGE_HISTORY_KEY, JSON.stringify(capped));
    } catch (e) {
      // 超出 localStorage 配额时裁剪历史大图，确保文本与元数据不丢失
      try {
        const slim = capped.map((entry, idx) => (idx > 0 && entry && entry.thumbDataUrl)
          ? Object.assign({}, entry, { thumbDataUrl: '' })
          : entry);
        localStorage.setItem(HD.STORAGE_HISTORY_KEY, JSON.stringify(slim));
      } catch (e2) {
        try {
          const minimal = capped.map(entry => (entry && entry.thumbDataUrl)
            ? Object.assign({}, entry, { thumbDataUrl: '' })
            : entry);
          localStorage.setItem(HD.STORAGE_HISTORY_KEY, JSON.stringify(minimal));
        } catch (e3) {}
      }
    }
    return capped;
  }

  function buildOfflineSuggestedQuestions(q) {
    if (!q) return ['这道题的关键突破口在哪里？', '类似题型要怎么避免出错？'];
    if (Array.isArray(q.suggestedQuestions) && q.suggestedQuestions.length >= 2) {
      return q.suggestedQuestions.slice(0, 2);
    }
    const arith = HD.evaluateArithmeticExpression((q.studentAnswer || q.correctAnswer || q.label) || '');
    if (arith) {
      const isMake10 = arith.op === '+' && arith.a < 10 && arith.b < 10 && arith.a + arith.b >= 10;
      if (arith.hasStudentVal && !arith.isCorrect) {
        return [
          `为什么 ${arith.a} ${arith.op} ${arith.b} 等于 ${arith.expected} 不是 ${arith.studentVal} 呀？`,
          isMake10 ? '用凑十法算时拆哪个数更快？' : '做这类计算题怎么算不易错？'
        ];
      }
      return [
        `这道 ${arith.a} ${arith.op} ${arith.b} 怎么算最快呀？`,
        isMake10 ? '用凑十法时应该拆哪个数更方便？' : '做这类计算题最容易踩哪一个坑？'
      ];
    }
    if (isPlaceholderQuestion(q)) {
      return ['这道题第一步应该从哪里入手？', '做这类题目最容易踩哪一个坑？'];
    }
    const body = `${q.label || ''} ${q.studentAnswer || ''} ${q.correctAnswer || ''} ${q.analysis || ''}`;
    if (/[A-Za-z]{2,}|be\s*动词|语法|时态|选\s*[A-D]/i.test(body)) {
      return [
        q.isCorrect || isPlaceholderAnswer(q.correctAnswer)
          ? '如果换一个主语或场景该怎么变？'
          : `为什么这题应填 ${q.correctAnswer} 呢？`,
        '这道题最关键的判断依据是什么？'
      ];
    }
    const stuClean = isPlaceholderAnswer(q.studentAnswer) || /\?\s*$/.test(String(q.studentAnswer || ''))
      ? ''
      : String(q.studentAnswer || '').trim();
    return [
      q.isCorrect
        ? '这道题有没有更快的巧算思路？'
        : (stuClean ? `为什么算成 ${stuClean} 不太对呀？` : '这道题的关键解题步骤是什么？'),
      '做这类题目最容易踩哪一个坑？'
    ];
  }

  async function generateSuggestedQuestions(q) {
    if (!q) return [];
    if (Array.isArray(q.suggestedQuestions) && q.suggestedQuestions.length >= 2) {
      q._aiSuggested = true;
      return q.suggestedQuestions.slice(0, 2);
    }
    if (q._aiSuggested && Array.isArray(q.suggestedQuestions) && q.suggestedQuestions.length) {
      return q.suggestedQuestions.slice(0, 2);
    }
    if (q._aiSuggestPromise) {
      return q._aiSuggestPromise;
    }
    q._aiSuggestPromise = (async () => {
      if (global.AiBridge && typeof global.AiBridge.suggestHomeworkQuestions === 'function') {
        const res = await global.AiBridge.suggestHomeworkQuestions({
          question: {
            id: q.id,
            label: q.label,
            studentAnswer: q.studentAnswer,
            correctAnswer: q.correctAnswer,
            isCorrect: q.isCorrect,
            analysis: q.analysis
          },
          studyContext: resolveLocalStudyContext(q),
          conversationKey: `hw_suggest_${q.id || Date.now()}`
        });
        if (res && res.ok && Array.isArray(res.suggestedQuestions) && res.suggestedQuestions.length) {
          q.suggestedQuestions = res.suggestedQuestions.slice(0, 2);
          q._aiSuggested = true;
          return q.suggestedQuestions;
        }
      }
      const fb = buildOfflineSuggestedQuestions(q);
      q.suggestedQuestions = fb;
      return fb;
    })();
    return q._aiSuggestPromise;
  }

  /**
   * 生成精美高质感「作业拍照标准示例页」（用于拍照示例弹窗展示，100% 清晰无乱码）
   */
  let _cachedPrettySampleUrl = null;

  HD.SUBJECT_TO_BADGE = SUBJECT_TO_BADGE;
  HD.inferSubjectFromFields = inferSubjectFromFields;
  HD.resolveLocalStudyContext = resolveLocalStudyContext;
  HD.getGradeTeachingProfile = getGradeTeachingProfile;

  global.HomeworkEngine = {
    generateSampleArithmetic: HD.generateSampleArithmetic,
    generateSampleTrig: HD.generateSampleTrig,
    generateBeautifulSampleSheet: HD.generateBeautifulSampleSheet,
    evaluateArithmeticExpression: HD.evaluateArithmeticExpression,
    buildCustomPhotoSample: HD.buildCustomPhotoSample,
    cropImageRegion: HD.cropImageRegion,
    SUBJECT_TO_BADGE,
    inferSubjectFromFields,
    resolveLocalStudyContext,
    getGradeTeachingProfile,
    generateTutorReply,
    generateHomeworkStepFeedback,
    generateSuggestedQuestions,
    loadHistory,
    saveHistoryItem
  };
})(window);
