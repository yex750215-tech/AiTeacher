'use strict';

/**
 * 威学100 本地高精度算式解析与 WinRT OCR 兜底辅助 (后端/服务/本地算题识别辅助.js)
 * 在云端/本地大模型未登录或暂不可用时，结合 Windows WinRT OCR 提供准确的识题、批改与 1对1 分步讲解。
 */

const { sanitizeSpeechText } = require('./深度引擎客户端');
const {
  resolveCurrentGradeContext,
  getTierPolicy,
  getEffectiveQuotas
} = require('./教学年级策略');

function normalizeOcrEquationText(rawText) {
  let s = String(rawText || '').trim();
  if (!s) return '';
  s = s
    .replace(/[—–−]/g, '-')
    .replace(/＋/g, '+')
    .replace(/＝/g, '=')
    .replace(/×/g, '×')
    .replace(/÷/g, '÷')
    .replace(/(\d)\s*[xX*]\s*(\d)/g, '$1 × $2')
    .replace(/(\d)\s*\/\s*(\d)/g, '$1 ÷ $2')
    // WinRT OCR 常把倾斜或细横杠的 "=" 识别成引号或破折号（例如 "9 + 7 “"）
    .replace(/(\d+(?:\.\d+)?\s*[+\-×÷]\s*\d+(?:\.\d+)?)\s*[“”"'’`~_]+(?:\s*(\d+(?:\.\d+)?))?/g, (_, expr, ans) => (
      ans ? `${expr} = ${ans}` : `${expr} =`
    ))
    .replace(/\s+/g, ' ')
    .trim();
  return s;
}

function stripQuestionNumberPrefix(text) {
  return String(text || '')
    .replace(/^(?:\(\s*\d+\s*\)|（\s*\d+\s*）|\d+\s*[\.、\)])\s*/, '')
    .trim();
}

function evaluateBackendArithmetic(rawText) {
  const normalized = normalizeOcrEquationText(rawText);
  if (!normalized) return null;
  const body = stripQuestionNumberPrefix(normalized);
  // 若明显是含多小问的长文字应用题/几何题，不误判为单纯口算式
  if (/(?:\([a-c]\)|（[a-c]）|\(2\)|（2）)/i.test(body)) return null;
  const cjkCount = (body.match(/[\u4e00-\u9fff]/g) || []).length;
  if (cjkCount > 14) return null;

  const cleaned = body
    .replace(/[^\d.+\-×÷=?\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const m = cleaned.match(/(\d+(?:\.\d+)?)\s*([+\-×÷])\s*(\d+(?:\.\d+)?)(?:\s*=\s*(\d+(?:\.\d+)?))?/);
  if (!m) return null;

  const a = Number(m[1]);
  const op = m[2];
  const b = Number(m[3]);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;

  let expected = null;
  let opType = '进行四则运算';
  let explanation = '';
  let knowledgeName = '基础四则运算';
  let decomposeSpec = null;
  let socraticIntro = '';
  let socraticQuestion = '';
  let fastSteps = [];
  let fastSpeech = '';
  let coreSteps = [];

  if (op === '+') {
    expected = Number((a + b).toFixed(4));
    opType = '进行加法运算';
    if (Number.isInteger(a) && Number.isInteger(b) && a > 0 && a < 10 && b > 0 && b < 10 && a + b >= 10) {
      knowledgeName = '20以内进位加法（凑十法）';
      const big = Math.max(a, b);
      const small = Math.min(a, b);
      const need = 10 - big;
      const rest = small - need;
      const splitOn = a === small ? 'left' : 'right';
      explanation = `可以用“凑十法”：把 ${small} 拆成 ${need} 和 ${rest}，先算 ${big} + ${need} = 10，再算 10 + ${rest} = ${expected}。`;
      decomposeSpec = {
        type: 'decompose',
        badge: '✎ 凑十连线图解',
        subBadge: `看大数 ${big} 凑成 10，还差 ${need}`,
        pattern: 'make10',
        exprLeft: String(a),
        op: '+',
        exprRight: String(b),
        resultText: '?',
        splitOn,
        splitSource: String(small),
        branchA: { num: String(rest), tag: '剩下放旁边', style: 'box' },
        branchB: { num: String(need), tag: '去凑十', style: 'circle' },
        combineText: `${need} + ${big} = 10`,
        finalText: `10 + ${rest} = ?`,
        revealResult: false
      };
      socraticQuestion = `加上剩下的 ${rest}，算算 10 + ${rest} 等于多少呀？`;
      socraticIntro = `这道题大数是 ${big}，我们可以用凑十法：从 ${small} 里拿出 ${need} 和 ${big} 凑成 10，${small} 还剩 ${rest}。那 ${socraticQuestion}`;
      coreSteps = [
        { type: 'heading', text: '凑十法引导拆解' },
        decomposeSpec,
        { type: 'bullet', stepNum: 1, text: `看大数 ${big}，先把 ${small} 拆成 ${need} 和 ${rest}` },
        { type: 'bullet', stepNum: 2, text: `先凑整十：${big} + ${need} = 10` },
        { type: 'question', text: socraticQuestion }
      ];
      fastSteps = [
        { type: 'heading', text: '极速解题步骤' },
        { type: 'bullet', stepNum: 1, text: `确定方法：用{{squiggle:凑十法}}，大数 ${big} 凑成 10 差 ${need}，把 ${small} 拆成 ${need} 和 ${rest}` },
        { type: 'bullet', stepNum: 2, text: `先凑成十：${big} + ${need} = 10` },
        { type: 'bulletCheck', text: `再加剩数：{{box:10 + ${rest} = ${expected} ✓}}` }
      ];
      fastSpeech = `这道题用凑十法：大数 ${big} 凑成 10 差 ${need}，把 ${small} 拆成 ${need} 和 ${rest}，先算 ${big} 加 ${need} 等于 10，再算 10 加 ${rest} 等于 ${expected}，所以答案是 ${expected}。`;
    } else if (Number.isInteger(a) && Number.isInteger(b) && a >= 10 && b >= 1 && b < 100) {
      knowledgeName = '两位数与一位数加法';
      const tens = Math.floor(a / 10) * 10;
      const aOnes = a % 10;
      const onesSum = aOnes + b;
      const hasCarry = b < 10 && onesSum >= 10;
      explanation = b < 10 && hasCarry
        ? `个位 ${aOnes} + ${b} = ${onesSum}，个位满十向十位进一，合起来结果是 ${expected}。`
        : `个位先算 ${aOnes} + ${b % 10} = ${aOnes + (b % 10)}，十位合起来就是 ${expected}。`;
      socraticQuestion = `先算个位上的 ${aOnes} + ${b} 等于多少呀？`;
      socraticIntro = `我们先从个位看起，把 ${a} 看成 ${tens} 和 ${aOnes}。${socraticQuestion}`;
      coreSteps = [
        { type: 'heading', text: '相同数位对齐相加' },
        { type: 'bullet', stepNum: 1, text: `拆开数位：把 ${a} 看作 ${tens} 和 ${aOnes}` },
        { type: 'question', text: socraticQuestion }
      ];
      fastSteps = [
        { type: 'heading', text: '极速解题步骤' },
        { type: 'bullet', stepNum: 1, text: `拆开数位：把 ${a} 分成 ${tens} 和 ${aOnes}` },
        { type: 'bullet', stepNum: 2, text: `先算个位：${aOnes} + ${b} = ${onesSum}` },
        { type: 'bulletCheck', text: `合起来算：{{box:${tens} + ${onesSum} = ${expected} ✓}}` }
      ];
      fastSpeech = `先把 ${a} 看成 ${tens} 和 ${aOnes}，先算个位 ${aOnes} 加 ${b} 等于 ${onesSum}，再加上 ${tens}，最终结果是 ${expected}。`;
    } else {
      knowledgeName = '基础加法运算';
      explanation = `把 ${a} 和 ${b} 合起来，从 ${a} 往后数 ${b} 个数，得到 ${expected}。`;
      socraticQuestion = `从 ${a} 开始接着往后数 ${b} 个数，最后数到几呀？`;
      socraticIntro = `把 ${a} 和 ${b} 合起来算一算。${socraticQuestion}`;
      coreSteps = [
        { type: 'heading', text: '数的合与分' },
        { type: 'bullet', stepNum: 1, text: `记住大数 ${Math.max(a, b)}，接着往下加 ${Math.min(a, b)}` },
        { type: 'question', text: socraticQuestion }
      ];
      fastSteps = [
        { type: 'heading', text: '极速解题步骤' },
        { type: 'bullet', stepNum: 1, text: `合数过程：从大数 ${Math.max(a, b)} 往后接着数 ${Math.min(a, b)} 个数` },
        { type: 'bulletCheck', text: `直接算出：{{box:${a} + ${b} = ${expected} ✓}}` }
      ];
      fastSpeech = `把 ${a} 和 ${b} 合起来，所以 ${a} 加 ${b} 等于 ${expected}。`;
    }
  } else if (op === '-') {
    expected = Number((a - b).toFixed(4));
    opType = '进行减法运算';
    if (Number.isInteger(a) && Number.isInteger(b) && a >= 10 && a < 20 && (a % 10) < b && b <= 10) {
      knowledgeName = '20以内退位减法（破十法）';
      const ones = a % 10;
      const tenRem = 10 - b;
      explanation = `可以用“破十法”：把 ${a} 分成 10 和 ${ones}，先算 10 - ${b} = ${tenRem}，再算 ${tenRem} + ${ones} = ${expected}。`;
      socraticQuestion = `先把 ${a} 拆成 10 和 ${ones}，那先算 10 - ${b} 等于几呀？`;
      socraticIntro = `个位 ${ones} 不够减 ${b}，我们可以请出 10 来帮忙！${socraticQuestion}`;
      coreSteps = [
        { type: 'heading', text: '破十法引导拆解' },
        { type: 'bullet', stepNum: 1, text: `个位 ${ones} 不够减 ${b}，先把 ${a} 分成 {{box:10 和 ${ones}}}` },
        { type: 'question', text: socraticQuestion }
      ];
      fastSteps = [
        { type: 'heading', text: '极速解题步骤' },
        { type: 'bullet', stepNum: 1, text: `确定方法：用{{squiggle:破十法}}，把 ${a} 拆成 10 和 ${ones}` },
        { type: 'bullet', stepNum: 2, text: `先从 10 减：10 - ${b} = ${tenRem}` },
        { type: 'bulletCheck', text: `加上剩数：{{box:${tenRem} + ${ones} = ${expected} ✓}}` }
      ];
      fastSpeech = `这道题用破十法：把 ${a} 拆成 10 和 ${ones}，先算 10 减 ${b} 等于 ${tenRem}，再算 ${tenRem} 加 ${ones} 等于 ${expected}。`;
    } else {
      knowledgeName = '整数减法运算';
      explanation = `从 ${a} 里面去掉 ${b}，逐步相减得到 ${expected}。`;
      socraticQuestion = `从 ${a} 里面去掉 ${b}，你算算还剩多少呀？`;
      socraticIntro = `我们一起来看看从 ${a} 里面拿走 ${b}。${socraticQuestion}`;
      coreSteps = [
        { type: 'heading', text: '减法分步引导' },
        { type: 'bullet', stepNum: 1, text: `被减数是 ${a}，要去掉 ${b}` },
        { type: 'question', text: socraticQuestion }
      ];
      fastSteps = [
        { type: 'heading', text: '极速解题步骤' },
        { type: 'bullet', stepNum: 1, text: `列式相减：从被减数 ${a} 中去掉减数 ${b}` },
        { type: 'bulletCheck', text: `得出结果：{{box:${a} - ${b} = ${expected} ✓}}` }
      ];
      fastSpeech = `从被减数 ${a} 里面去掉 ${b}，结果等于 ${expected}。`;
    }
  } else if (op === '×') {
    expected = Number((a * b).toFixed(4));
    opType = '进行乘法运算';
    knowledgeName = '表内与多位数乘法';
    explanation = `根据乘法口诀或分步相乘计算，${a} 乘 ${b} 等于 ${expected}。`;
    socraticQuestion = `想想乘法口诀，${a} 个 ${b} 合起来等于多少呀？`;
    socraticIntro = `乘法就是表示几个相同的数相加。${socraticQuestion}`;
    coreSteps = [
      { type: 'heading', text: '乘法口诀引导' },
      { type: 'bullet', stepNum: 1, text: `${a} × ${b} 表示 ${a} 个 ${b} 相加` },
      { type: 'question', text: socraticQuestion }
    ];
    fastSteps = [
      { type: 'heading', text: '极速解题步骤' },
      { type: 'bullet', stepNum: 1, text: `按乘法口诀计算：${a} × ${b} 表示 ${a} 个 ${b} 相加` },
      { type: 'bulletCheck', text: `最终结果：{{box:${a} × ${b} = ${expected} ✓}}` }
    ];
    fastSpeech = `按乘法口诀计算，${a} 乘 ${b} 等于 ${expected}。`;
  } else if (op === '÷' && b !== 0) {
    expected = Number((a / b).toFixed(4));
    opType = '进行除法运算';
    knowledgeName = '除法求商运算';
    explanation = `想乘法口诀求商：因为 ${expected} × ${b} = ${a}，所以 ${a} ÷ ${b} = ${expected}。`;
    socraticQuestion = `用乘法口诀反推一下，几乘以 ${b} 刚好等于 ${a} 呀？`;
    socraticIntro = `做除法可以想乘法口诀哦！${socraticQuestion}`;
    coreSteps = [
      { type: 'heading', text: '想乘法口诀求商' },
      { type: 'bullet', stepNum: 1, text: `想一想：( ? ) × ${b} = ${a}` },
      { type: 'question', text: socraticQuestion }
    ];
    fastSteps = [
      { type: 'heading', text: '极速解题步骤' },
      { type: 'bullet', stepNum: 1, text: `想乘法口诀求商：因为 ${expected} × ${b} = ${a}` },
      { type: 'bulletCheck', text: `直接得商：{{box:${a} ÷ ${b} = ${expected} ✓}}` }
    ];
    fastSpeech = `因为 ${expected} 乘 ${b} 等于 ${a}，所以 ${a} 除以 ${b} 等于 ${expected}。`;
  }

  if (expected === null) return null;

  const hasStudentVal = m[4] !== undefined && m[4] !== '';
  const studentVal = hasStudentVal ? Number(m[4]) : null;
  const isCorrect = hasStudentVal && Math.abs(studentVal - expected) < 1e-6;
  const correctAnswer = `${a} ${op} ${b} = ${expected}`;
  const studentAnswer = hasStudentVal ? `${a} ${op} ${b} = ${studentVal}` : `${a} ${op} ${b} = ?`;

  let fullExplanation = explanation;
  if (hasStudentVal && !isCorrect) {
    const diff = Number((studentVal - expected).toFixed(4));
    fullExplanation += Math.abs(diff) === 1
      ? ` 你写的结果 ${studentVal} 和正确答案相差 1，算完记得再检查一遍哦。`
      : ` 你原来的作答是 ${studentVal}，正确答案应该是 ${expected}。`;
  } else if (isCorrect) {
    fullExplanation += ' 计算完全准确，继续保持！';
  }

  const isMake10 = op === '+' && Number.isInteger(a) && Number.isInteger(b) && a < 10 && b < 10 && a + b >= 10;
  const suggestedQuestions = hasStudentVal && !isCorrect
    ? [`为什么 ${a} ${op} ${b} 等于 ${expected} 不是 ${studentVal} 呀？`, isMake10 ? '用凑十法拆哪个数更快？' : '这类计算题怎么算不易错？']
    : [`这道 ${a} ${op} ${b} 怎么算最快呀？`, isMake10 ? '用凑十法时应该拆哪个数？' : '做这类题目最容易踩哪一个坑？'];

  return {
    a,
    op,
    b,
    expected,
    hasStudentVal,
    studentVal,
    isCorrect,
    label: studentAnswer,
    studentAnswer,
    correctAnswer,
    operationType: opType,
    explanation: fullExplanation,
    knowledgeName,
    questionType: '口算计算题 · ' + knowledgeName.replace(/（.*?）/g, ''),
    decomposeSpec,
    coreSteps,
    fastSteps,
    fastSpeech,
    socraticIntro,
    socraticQuestion,
    suggestedQuestions
  };
}

function padBox(box, padX = 0.015, padY = 0.018) {
  const x = Math.max(0.01, (box && Number(box.x)) || 0.08);
  const y = Math.max(0.01, (box && Number(box.y)) || 0.08);
  const w = Math.max(0.06, (box && Number(box.w)) || 0.5);
  const h = Math.max(0.04, (box && Number(box.h)) || 0.08);
  const nx = Math.max(0.008, x - padX);
  const ny = Math.max(0.008, y - padY);
  const nx2 = Math.min(0.992, x + w + padX);
  const ny2 = Math.min(0.992, y + h + padY);
  return {
    x: Number(nx.toFixed(4)),
    y: Number(ny.toFixed(4)),
    w: Number(Math.max(0.05, nx2 - nx).toFixed(4)),
    h: Number(Math.max(0.04, ny2 - ny).toFixed(4))
  };
}

function buildQuestionsFromWinRtOcr(ocrData, boxesHint = [], opts = {}) {
  const lines = ocrData && ocrData.ok && Array.isArray(ocrData.lines)
    ? ocrData.lines.filter((l) => l && String(l.text || '').trim())
    : [];
  if (!lines.length) return [];

  // 1. 尝试按行归组：每条可独立识别为四则算式的行独立成题；其余非算式相邻行合并为题干块
  const sorted = lines.slice().sort((a, b) => ((a.box && a.box.y) || 0) - ((b.box && b.box.y) || 0));
  const groups = [];
  for (const ln of sorted) {
    const txt = normalizeOcrEquationText(ln.text);
    const arith = evaluateBackendArithmetic(txt);
    const b = ln.box || { x: 0.1, y: 0.1, w: 0.6, h: 0.08 };
    const prev = groups.length ? groups[groups.length - 1] : null;
    const vGap = prev ? (b.y - (prev.y + prev.h)) : 99;
    const bothText = prev && !prev.arith && !arith;
    if (bothText && vGap <= Math.max(0.09, (prev.h || 0.04) * 2.4)) {
      const nx = Math.min(prev.x, b.x);
      const ny = Math.min(prev.y, b.y);
      const nx2 = Math.max(prev.x + prev.w, b.x + b.w);
      const ny2 = Math.max(prev.y + prev.h, b.y + b.h);
      prev.x = nx;
      prev.y = ny;
      prev.w = nx2 - nx;
      prev.h = ny2 - ny;
      prev.lines.push(txt);
    } else {
      groups.push({
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
        lines: [txt],
        arith
      });
    }
  }

  const hintList = Array.isArray(boxesHint) ? boxesHint : [];
  const authNote = opts.authRequired
    ? '本地 AI 老师登录态已失效，暂未生成完整推理；当前已通过本地高精度 OCR 提取题目文字。'
    : '当前 AI 服务暂不可用，已通过本地高精度 OCR 提取题目文字。';

  return groups.slice(0, 12).map((g, idx) => {
    const rawCombined = g.lines.join(' ').replace(/\s+/g, ' ').trim();
    const arith = g.arith || evaluateBackendArithmetic(rawCombined);
    const matchingHint = (groups.length === 1 && hintList.length === 1)
      ? hintList[0]
      : hintList.find((hb) => {
          if (!hb) return false;
          const cx = g.x + g.w / 2;
          const cy = g.y + g.h / 2;
          return cx >= hb.x - 0.04 && cx <= hb.x + hb.w + 0.04 && cy >= hb.y - 0.04 && cy <= hb.y + hb.h + 0.04;
        });
    const finalBox = matchingHint && Number.isFinite(matchingHint.w) && matchingHint.w >= g.w * 0.8
      ? { x: matchingHint.x, y: matchingHint.y, w: matchingHint.w, h: matchingHint.h }
      : padBox({ x: g.x, y: g.y, w: g.w, h: g.h });

    if (arith) {
      return {
        index: idx + 1,
        box: finalBox,
        label: arith.label,
        questionType: arith.questionType,
        studentAnswer: arith.studentAnswer,
        correctAnswer: arith.correctAnswer,
        isCorrect: arith.isCorrect,
        hasStudentAnswer: arith.hasStudentVal,
        isUnparsed: false,
        operationType: arith.operationType,
        explanation: arith.explanation,
        knowledgeName: arith.knowledgeName,
        suggestedQuestions: arith.suggestedQuestions
      };
    }

    return {
      index: idx + 1,
      box: finalBox,
      label: rawCombined || `题目 ${idx + 1}`,
      questionType: '拍照识题 · 本地文字识别',
      studentAnswer: '',
      correctAnswer: '',
      isCorrect: false,
      hasStudentAnswer: false,
      isUnparsed: true,
      operationType: '已识别题干文字',
      explanation: `${authNote} 请重新登录后重拍，或点击「1对1讲解」直接查看题干拆解。`,
      knowledgeName: '题干文字识别',
      suggestedQuestions: [
        '这道题的关键已知条件是什么？',
        '解这道题第一步应该用什么方法？'
      ]
    };
  });
}

function buildOcrFallbackEvaluateResponse({ parsed, ocrData, authRequired = false }) {
  const mode = (parsed && parsed.mode) || 'v1_answer';
  const isFastMode = mode === 'fast_explain' || mode === 'fast_followup' || mode === 'fast_continue';
  const q = parsed && parsed.question && typeof parsed.question === 'object' ? parsed.question : {};
  const gradeCtx = resolveCurrentGradeContext(parsed && parsed.studyContext);
  const policy = getTierPolicy(gradeCtx.tierKey);
  const ocrLines = ocrData && ocrData.ok && Array.isArray(ocrData.lines)
    ? ocrData.lines.map((l) => normalizeOcrEquationText(l.text)).filter(Boolean)
    : [];
  const recognizedText = ocrLines.join(' ').replace(/\s+/g, ' ').trim();

  const existingLabel = String(q.label || '').trim();
  const isPlaceholderLbl = /^(?:拍照提问题目|学生上传的题目图片|题目\s*\d+|第\s*\d+\s*题作答区域)?$/.test(existingLabel);
  const effectiveText = recognizedText || (!isPlaceholderLbl ? existingLabel : '');
  const arith = evaluateBackendArithmetic(
    recognizedText || q.studentAnswer || q.correctAnswer || (!isPlaceholderLbl ? existingLabel : '')
  );

  const enrichedQuestion = arith
    ? {
        label: arith.label,
        questionType: arith.questionType,
        studentAnswer: arith.hasStudentVal ? arith.studentAnswer : '',
        correctAnswer: arith.correctAnswer,
        isCorrect: arith.isCorrect,
        analysis: arith.explanation
      }
    : (recognizedText
        ? {
            label: recognizedText,
            questionType: q.questionType || '拍照识题 · 本地文字识别',
            studentAnswer: q.studentAnswer || '',
            correctAnswer: q.correctAnswer || '',
            isCorrect: Boolean(q.isCorrect),
            analysis: q.analysis || ''
          }
        : null);

  const quotas = getEffectiveQuotas(gradeCtx, enrichedQuestion || q, {
    studentReply: (parsed && parsed.studentReply) || '',
    hasQuestionImage: Boolean(parsed && parsed.circledRegion && parsed.circledRegion.cropDataUrl),
    knownDifficulty: (parsed && parsed.paceState && parsed.paceState.difficulty) || ''
  });

  if (arith) {
    if (isFastMode) {
      return {
        ok: true,
        ocrFallback: true,
        authRequired,
        recognizedText,
        evaluatedQuestion: enrichedQuestion,
        questionType: arith.questionType,
        gradeTier: gradeCtx.tierKey,
        grade: gradeCtx.grade,
        difficulty: quotas.difficulty,
        difficultyLabel: quotas.difficultyLabel,
        quotas,
        stage: 'mastered',
        isSolved: false,
        isCorrectOrHelpful: true,
        speechReply: sanitizeSpeechText(arith.fastSpeech),
        chalkSteps: arith.fastSteps,
        segments: [{
          segmentId: 'seg_fast_ocr',
          title: '极速解题步骤',
          speech: sanitizeSpeechText(arith.fastSpeech),
          chalkSteps: arith.fastSteps,
          endAction: 'complete',
          pauseHint: '',
          nextPreview: '',
          quiz: null
        }],
        quickFollowUps: policy.quickFollowUps.slice(),
        followUpQuestion: '',
        questionOptions: [],
        correctOption: ''
      };
    }

    if (mode === 'explain') {
      const isSenior = gradeCtx.tierKey === 's1_s3' || gradeCtx.tierKey === 's4_s6';
      const isMake10 = arith.op === '+' && arith.a < 10 && arith.b < 10 && arith.a + arith.b >= 10;
      let segs;
      if (isSenior) {
        const ask = `直接心算核对，${arith.a} ${arith.op} ${arith.b} 的结果是多少？`;
        segs = [{
          segmentId: 'seg_1',
          title: '算式核对',
          speech: `看清运算符号，${ask}`,
          chalkSteps: [
            { type: 'heading', text: '算式核对' },
            { type: 'bullet', stepNum: 1, text: `计算目标：{{box:${arith.a} ${arith.op} ${arith.b} = ?}}` },
            { type: 'question', text: ask }
          ],
          endAction: 'quiz',
          pauseHint: '',
          nextPreview: '',
          quiz: {
            question: ask,
            options: [String(Math.max(0, arith.expected - 1)), String(arith.expected), String(arith.expected + 1)],
            correctOption: String(arith.expected)
          }
        }];
      } else if (isMake10) {
        const ask = '用凑十法计算时，把哪个数字拆开更方便？';
        segs = [{
          segmentId: 'seg_1',
          title: '选定凑十方向',
          speech: `我们看这道 ${arith.a} 加 ${arith.b}，用凑十法特别好算！先想一想，${ask}`,
          chalkSteps: [
            { type: 'heading', text: '凑十法切入' },
            { type: 'bullet', stepNum: 1, text: `观察两个数：{{circle:${arith.a} + ${arith.b} = ?}}` },
            { type: 'question', text: ask }
          ],
          endAction: 'quiz',
          pauseHint: '',
          nextPreview: '',
          quiz: {
            question: ask,
            options: [`把 ${arith.a} 拆开`, `把 ${arith.b} 拆开`],
            correctOption: `把 ${Math.min(arith.a, arith.b)} 拆开`
          }
        }];
      } else {
        const ask = arith.socraticQuestion || `${arith.a} ${arith.op} ${arith.b} 等于多少呀？`;
        segs = [{
          segmentId: 'seg_1',
          title: '分步思路拆解',
          speech: arith.socraticIntro || ask,
          chalkSteps: arith.coreSteps.filter((s) => s && s.type !== 'kv'),
          endAction: 'quiz',
          pauseHint: '',
          nextPreview: '',
          quiz: {
            question: ask,
            options: [String(Math.max(0, arith.expected - 1)), String(arith.expected), String(arith.expected + 1)],
            correctOption: String(arith.expected)
          }
        }];
      }
      const lastSeg = segs[segs.length - 1];
      return {
        ok: true,
        ocrFallback: true,
        authRequired,
        recognizedText,
        evaluatedQuestion: enrichedQuestion,
        questionType: arith.questionType,
        gradeTier: gradeCtx.tierKey,
        grade: gradeCtx.grade,
        difficulty: quotas.difficulty,
        difficultyLabel: quotas.difficultyLabel,
        quotas,
        stage: 'diagnose',
        isSolved: false,
        isCorrectOrHelpful: true,
        speechReply: segs.map((s) => s.speech).join(' '),
        chalkSteps: segs.reduce((acc, s) => acc.concat(s.chalkSteps || []), []),
        segments: segs,
        quickFollowUps: [],
        followUpQuestion: lastSeg.quiz ? lastSeg.quiz.question : '',
        questionOptions: lastSeg.quiz ? lastSeg.quiz.options : [],
        correctOption: lastSeg.quiz ? lastSeg.quiz.correctOption : ''
      };
    }

    // 交互追问轮次 (v1_answer / v1_confused / v1_step_confused) 交由前端本地算式苏格拉底状态机精细接管
    return null;
  }

  // 非算式且 AI 不可用（例如登录态失效）时：诚实展示识别到的文字并引导恢复连接或文本追问，绝不虚假判定已掌握
  if (recognizedText || authRequired) {
    const notice = authRequired
      ? '本地 AI 老师登录认证已失效，请先在终端完成登录后重试。'
      : '当前 AI 老师暂未连线，暂时无法自动推导完整步骤。';
    const bodyText = recognizedText
      ? `本地已识别到题干文字：${recognizedText}。${notice}`
      : `${notice}你也可以点击上方“输入题目”直接文字提问。`;
    return {
      ok: true,
      ocrFallback: true,
      authRequired,
      isUnparsedFallback: true,
      recognizedText,
      evaluatedQuestion: enrichedQuestion,
      questionType: (enrichedQuestion && enrichedQuestion.questionType) || '拍照识题 · 本地暂未解析',
      gradeTier: gradeCtx.tierKey,
      grade: gradeCtx.grade,
      difficulty: quotas.difficulty,
      difficultyLabel: quotas.difficultyLabel,
      quotas,
      stage: 'guide',
      isSolved: false,
      isCorrectOrHelpful: true,
      speechReply: bodyText,
      chalkSteps: [
        { type: 'heading', text: recognizedText ? '本地识别到题干' : 'AI 引擎暂未连接' },
        ...(recognizedText ? [{ type: 'bullet', stepNum: 1, text: recognizedText }] : []),
        { type: 'callout', badge: authRequired ? '需要登录认证' : '服务提示', tone: 'amber', text: notice }
      ],
      segments: [{
        segmentId: 'seg_ocr_notice',
        title: recognizedText ? '已识别题干文字' : '连接状态提示',
        speech: bodyText,
        chalkSteps: [
          { type: 'heading', text: recognizedText ? '本地识别到题干' : 'AI 引擎暂未连接' },
          ...(recognizedText ? [{ type: 'bullet', stepNum: 1, text: recognizedText }] : []),
          { type: 'callout', badge: authRequired ? '需要登录认证' : '服务提示', tone: 'amber', text: notice }
        ],
        endAction: isFastMode ? 'complete' : 'pause',
        pauseHint: '检查登录状态或直接输入题目',
        nextPreview: '',
        quiz: null
      }],
      quickFollowUps: isFastMode ? ['我可以输入题目文字吗', '怎么恢复AI老师连接'] : [],
      followUpQuestion: '',
      questionOptions: [],
      correctOption: ''
    };
  }

  return null;
}

module.exports = {
  normalizeOcrEquationText,
  evaluateBackendArithmetic,
  buildQuestionsFromWinRtOcr,
  buildOcrFallbackEvaluateResponse
};
