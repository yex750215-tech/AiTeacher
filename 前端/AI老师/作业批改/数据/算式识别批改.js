/**
 * 作业批改 - 纯前端算式识别与智能定位批改引擎 (AI老师/作业批改/数据/算式识别批改.js)
 */
(function (global) {
  'use strict';
  const HD = (global.__HwDataCtx = global.__HwDataCtx || {});


  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /**
   * 纯前端四则运算识别串解析与数学批改（凑十法 / 破十法 / 不退位加减 / 乘除口诀）
   * 同时返回结构化 decomposeSpec 与富标注 chalkSteps
   */
  function evaluateArithmeticExpression(rawText) {
    const cleaned = String(rawText || '')
      .replace(/[—–−]/g, '-')
      .replace(/[xX*]/g, '×')
      .replace(/[/]/g, '÷')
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
    let coreSteps = [];
    let fastSteps = [];
    let fastSpeech = '';
    let calloutStep = null;
    let socraticIntro = '';
    let socraticQuestion = '';

    const toGuidedDecompose = (spec) => spec ? Object.assign({}, spec, {
      resultText: '?',
      finalText: spec.finalText ? spec.finalText.replace(/=\s*-?\d+(?:\.\d+)?$/, '= ?') : '',
      revealResult: false
    }) : null;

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
          branchB: { num: String(need), tag: `去凑十`, style: 'circle' },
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
        if (b < 10) {
          decomposeSpec = {
            type: 'decompose',
            badge: hasCarry ? '✎ 个位满十进位图解' : '✎ 数位拆分图解',
            subBadge: hasCarry ? `个位相加满 10，想想向十位进几` : `先算个位，十位 ${tens} 先留着`,
            pattern: 'placeAdd',
            exprLeft: String(a),
            op: '+',
            exprRight: String(b),
            resultText: '?',
            splitOn: 'left',
            splitSource: String(a),
            branchA: { num: String(tens), tag: '十位部分', style: 'box' },
            branchB: { num: String(aOnes), tag: '个位先算', style: 'circle' },
            combineText: `${aOnes} + ${b} = ?`,
            finalText: `${tens} + ? = ?`,
            revealResult: false
          };
        }
        socraticQuestion = `先算个位上的 ${aOnes} + ${b} 等于多少呀？`;
        socraticIntro = `我们先从个位看起，把 ${a} 看成 ${tens} 和 ${aOnes}。${socraticQuestion}`;
        coreSteps = [
          { type: 'heading', text: '相同数位对齐相加' },
          ...(decomposeSpec ? [decomposeSpec] : []),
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
        knowledgeName = '10以内基础加法';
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
        fastSpeech = `把 ${a} 和 ${b} 合起来，从 ${Math.max(a, b)} 往后数 ${Math.min(a, b)} 个数，所以 ${a} 加 ${b} 等于 ${expected}。`;
      }
    } else if (op === '-') {
      expected = Number((a - b).toFixed(4));
      opType = '进行减法运算';
      if (Number.isInteger(a) && Number.isInteger(b) && a >= 10 && a < 20 && (a % 10) < b && b <= 10) {
        knowledgeName = '20以内退位减法（破十法）';
        const ones = a % 10;
        const tenRem = 10 - b;
        explanation = `可以用“破十法”：把 ${a} 分成 10 和 ${ones}，先算 10 - ${b} = ${tenRem}，再算 ${tenRem} + ${ones} = ${expected}。`;
        decomposeSpec = {
          type: 'decompose',
          badge: '✎ 破十连线图解',
          subBadge: `个位 ${ones} 不够减 ${b}，从 10 里先减`,
          pattern: 'break10',
          exprLeft: String(a),
          op: '-',
          exprRight: String(b),
          resultText: '?',
          splitOn: 'left',
          splitSource: String(a),
          branchA: { num: String(ones), tag: '个位保留', style: 'box' },
          branchB: { num: '10', tag: '先去减', style: 'circle' },
          combineText: `10 - ${b} = ?`,
          finalText: `? + ${ones} = ?`,
          revealResult: false
        };
        socraticQuestion = `先把 ${a} 拆成 10 和 ${ones}，那先算 10 - ${b} 等于几呀？`;
        socraticIntro = `你看个位 ${ones} 够不够减 ${b} 呢？不够减我们可以请出 10 来帮忙！${socraticQuestion}`;
        coreSteps = [
          { type: 'heading', text: '破十法引导拆解' },
          decomposeSpec,
          { type: 'bullet', stepNum: 1, text: `个位 ${ones} 不够减 ${b}，先把 ${a} 分成 {{box:10 和 ${ones}}}` },
          { type: 'question', text: socraticQuestion }
        ];
        fastSteps = [
          { type: 'heading', text: '极速解题步骤' },
          { type: 'bullet', stepNum: 1, text: `确定方法：用{{squiggle:破十法}}，把 ${a} 拆成 10 和 ${ones}` },
          { type: 'bullet', stepNum: 2, text: `先从 10 减：10 - ${b} = ${tenRem}` },
          { type: 'bulletCheck', text: `加上剩数：{{box:${tenRem} + ${ones} = ${expected} ✓}}` }
        ];
        fastSpeech = `这道题用破十法：个位 ${ones} 不够减 ${b}，把 ${a} 拆成 10 和 ${ones}，先算 10 减 ${b} 等于 ${tenRem}，再算 ${tenRem} 加 ${ones} 等于 ${expected}。`;
      } else if (Number.isInteger(a) && Number.isInteger(b) && a >= 10 && b < 10 && (a % 10) >= b) {
        knowledgeName = '20以内不退位减法';
        const tens = Math.floor(a / 10) * 10;
        const ones = a % 10;
        const onesDiff = ones - b;
        explanation = `个位上是 ${ones} - ${b} = ${onesDiff}，十位上的 ${Math.floor(a / 10)} 不变，所以结果是 ${expected}。`;
        decomposeSpec = {
          type: 'decompose',
          badge: '✎ 数位拆分图解',
          subBadge: `先看个位 ${ones} 够不够减 ${b}`,
          pattern: 'nosub',
          exprLeft: String(a),
          op: '-',
          exprRight: String(b),
          resultText: '?',
          splitOn: 'left',
          splitSource: String(a),
          branchA: { num: String(tens), tag: '十位不变', style: 'box' },
          branchB: { num: String(ones), tag: '个位先算', style: 'circle' },
          combineText: `${ones} - ${b} = ?`,
          finalText: `${tens} + ? = ?`,
          revealResult: false
        };
        socraticQuestion = `先看个位上的 ${ones} 减 ${b} 等于多少，十位不变合起来又是几呢？`;
        socraticIntro = `把 ${a} 分成 ${tens} 和 ${ones}，你先看看个位够不够减？${socraticQuestion}`;
        coreSteps = [
          { type: 'heading', text: '拆分数字 · 引导口算' },
          decomposeSpec,
          { type: 'bullet', stepNum: 1, text: `把 ${a} 分成 ${tens} 和 ${ones}，个位够减不用退位` },
          { type: 'question', text: socraticQuestion }
        ];
        fastSteps = [
          { type: 'heading', text: '极速解题步骤' },
          { type: 'bullet', stepNum: 1, text: `拆开数位：把 ${a} 分成 ${tens} 和 ${ones}` },
          { type: 'bullet', stepNum: 2, text: `先算个位：${ones} - ${b} = ${onesDiff}` },
          { type: 'bulletCheck', text: `合起来算：{{box:${tens} + ${onesDiff} = ${expected} ✓}}` }
        ];
        fastSpeech = `把 ${a} 拆成 ${tens} 和 ${ones}，先算个位 ${ones} 减 ${b} 等于 ${onesDiff}，十位不变合起来就是 ${expected}。`;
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
        fastSpeech = `从被减数 ${a} 里面去掉 ${b}，直接算出结果等于 ${expected}。`;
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
      fastSpeech = `按乘法口诀计算，${a} 个 ${b} 相加，所以 ${a} 乘 ${b} 等于 ${expected}。`;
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
      fastSpeech = `用乘法口诀反推，因为 ${expected} 乘 ${b} 等于 ${a}，所以 ${a} 除以 ${b} 等于 ${expected}。`;
    }

    if (expected === null) return null;

    const hasStudentVal = m[4] !== undefined && m[4] !== '';
    const studentVal = hasStudentVal ? Number(m[4]) : null;
    const isCorrect = hasStudentVal && Math.abs(studentVal - expected) < 1e-6;
    const correctAnswer = `${a} ${op} ${b} = ${expected}`;
    const studentAnswer = hasStudentVal ? `${a} ${op} ${b} = ${studentVal}` : `${a} ${op} ${b} = ?`;

    let diffHint = '';
    let fullExplanation = explanation;
    if (hasStudentVal && !isCorrect) {
      const diff = Number((studentVal - expected).toFixed(4));
      if (Math.abs(diff) === 1) {
        diffHint = diff > 0 ? '多算了 1' : '少算了 1';
        fullExplanation += `你写的结果 ${studentVal} 和正确答案相差 1，记得算完再检查一遍哦。`;
      } else {
        diffHint = diff > 0 ? `偏大了 ${diff}` : `偏小了 ${Math.abs(diff)}`;
        fullExplanation += `你原来的作答是 ${studentVal}，正确答案应该是 ${expected} 哦。`;
      }
    } else if (isCorrect) {
      fullExplanation += ' 计算完全准确，继续保持！';
    }

    const chalkSteps = [
      {
        type: 'kv',
        label: '已知：',
        value: `${a} ${op} ${b}`,
        badge: knowledgeName,
        underline: false
      },
      ...(hasStudentVal && !isCorrect
        ? [{
            type: 'compare',
            wrongLabel: studentAnswer,
            reasonTag: '再核对一步',
            rightLabel: `${a} ${op} ${b} = ?`,
            revealRight: false
          }]
        : []),
      ...coreSteps
    ];

    return {
      a,
      op,
      b,
      expected,
      hasStudentVal,
      studentVal,
      diffHint,
      label: studentAnswer,
      studentAnswer,
      correctAnswer,
      isCorrect,
      operationType: opType,
      explanation: fullExplanation,
      knowledgeName,
      questionType: '口算计算题 · ' + knowledgeName.replace(/（.*?）/g, ''),
      decomposeSpec: toGuidedDecompose(decomposeSpec),
      socraticIntro,
      socraticQuestion,
      chalkSteps,
      fastSteps,
      fastSpeech
    };
  }

  /**
   * 针对用户自主拍照 / 上传图片，根据实拍检测或视觉识别出的全部题目构建批改样本
   */
  function buildCustomPhotoSample(pageDataUrl, cameraDataUrl, detectedItems, customTitle) {
    const items = Array.isArray(detectedItems)
      ? detectedItems.filter(it => it && (it.box || (typeof it.w === 'number' && it.w > 0.03))).slice(0, 12)
      : [];

    const makeQuestionFromItem = (item, idx) => {
      const b = item.box || item;
      const box = {
        x: Number(b.x || 0.16),
        y: Number(b.y || (0.14 + idx * 0.16)),
        w: Number(b.w || 0.66),
        h: Number(b.h || 0.11)
      };

      // 优先使用已识别表达式的精确批改；若传入了 Vision/OCR 字段则直接复用其文本并补充数学校验
      let solved = null;
      const rawCandidate = item.studentAnswer || item.ocrText || item.label || '';
      if (rawCandidate) {
        solved = evaluateArithmeticExpression(rawCandidate);
      }

      const rawLabel = (item.label && item.label.trim()) || (item.ocrText && item.ocrText.trim()) || '';
      const rawStu = (item.studentAnswer && item.studentAnswer.trim()) || '';
      const rawCorrect = (item.correctAnswer && item.correctAnswer.trim()) || '';
      const hasSolvedOrAi = Boolean(solved || rawCorrect || item.explanation);
      const isUnparsed = Boolean(item.isUnparsed) || !hasSolvedOrAi;

      const studentAnswer = rawStu
        || (solved && solved.studentAnswer)
        || '';
      const correctAnswer = (solved && solved.correctAnswer)
        || rawCorrect
        || '';
      const hasStudentAnswer = solved
        ? Boolean(solved.hasStudentVal)
        : (typeof item.hasStudentAnswer === 'boolean' ? item.hasStudentAnswer : Boolean(rawStu && !/\?\s*$/.test(rawStu)));
      const isCorrect = solved
        ? solved.isCorrect
        : (typeof item.isCorrect === 'boolean' ? item.isCorrect : false);
      const opType = (item.operationType && item.operationType.trim())
        || (solved && solved.operationType)
        || (isUnparsed ? '暂未识别出完整算式' : '题目分析');
      const explanation = (item.explanation && item.explanation.trim())
        || (solved && solved.explanation)
        || '当前尚未识别出完整题目或 AI 服务未登录，请重新登录后重拍，或点击「1对1讲解」直接输入题目文字。';
      const knowledgeName = (item.knowledgeName && item.knowledgeName.trim())
        || (solved && solved.knowledgeName)
        || (isUnparsed ? '待识别题目' : '基础运算巩固');
      const questionType = (item.questionType && item.questionType.trim())
        || (solved && solved.questionType)
        || '';
      const label = rawLabel || studentAnswer || `题目 ${idx + 1}`;

      const analysisHtml = isUnparsed
        ? `
          <div class="text-[24px] font-medium text-[#475569] mb-[10px]">${escHtml(rawLabel && !/^题目\s*\d+$/.test(rawLabel) ? rawLabel : '暂未解析出标准答案')}</div>
          <div class="text-[20px] text-[#64748b] leading-[30px]">${escHtml(explanation)}</div>
        `
        : `
          <div class="text-[28px] font-medium text-[#1e2430] tracking-wide mb-[12px]">${escHtml(correctAnswer || label)}</div>
          <div class="text-[24px] italic text-[#334155]">${escHtml(opType)}</div>
          <div class="mt-[12px] text-[20px] text-[#64748b] leading-[30px]">${escHtml(explanation)}</div>
        `;

      const chalkSteps = (solved && solved.chalkSteps && solved.chalkSteps.length)
        ? solved.chalkSteps
        : (isUnparsed
            ? [
                { type: 'kv', label: '已知：', value: label, badge: knowledgeName, underline: false },
                { type: 'heading', text: '暂未识出完整题意' },
                { type: 'bullet', stepNum: 1, text: explanation }
              ]
            : [
                { type: 'kv', label: '已知：', value: label, badge: knowledgeName, underline: false },
                ...(solved && solved.hasStudentVal && !isCorrect ? [{
                  type: 'compare',
                  wrongLabel: studentAnswer,
                  reasonTag: '再核对一步',
                  rightLabel: `${solved.a} ${solved.op} ${solved.b} = ?`,
                  revealRight: false
                }] : []),
                { type: 'heading', text: opType },
                { type: 'bullet', stepNum: 1, text: explanation },
                { type: 'question', text: '对照上面的条件，你觉得第一步应该先从哪里入手呀？' }
              ]);

        const aiSuggested = Array.isArray(item.suggestedQuestions)
          ? item.suggestedQuestions.map(s => String(s || '').trim()).filter(Boolean).slice(0, 2)
          : [];
        return {
        id: `custom_q${idx + 1}`,
        index: idx + 1,
        label,
        questionType,
        studentAnswer,
        correctAnswer,
        hasStudentAnswer,
        isUnparsed,
        isCorrect,
        inWrongBook: !isCorrect && !isUnparsed,
        box,
        knowledgeMain: { name: knowledgeName, mastery: isCorrect ? 94 : 68, delta: isCorrect ? '↑4%' : '↑0%' },
        knowledgeList: [
          { name: knowledgeName, mastery: isCorrect ? 94 : 68, delta: isCorrect ? '↑4%' : '↑0%' },
          { name: '关键条件与题意梳理', mastery: isCorrect ? 92 : 74, delta: '↑2%' },
          { name: '作答规范与复核习惯', mastery: isCorrect ? 90 : 62, delta: '↑1%' }
        ],
        analysis: isUnparsed ? explanation : `${opType}：${explanation}`,
        analysisHtml,
        suggestedQuestions: aiSuggested,
        _aiSuggested: aiSuggested.length >= 2,
        videoDuration: null,
        handRaiseBoard: {
          title: `第 ${idx + 1} 题思路梳理`,
          bullets: [
            { text: '你的作答：', highlight: studentAnswer || label, markStyle: isCorrect ? 'check' : 'strike' },
            { text: '方法点拨：', highlight: opType, markStyle: 'highlight' },
            { text: '标准结果：', highlight: correctAnswer || '暂未解析', markStyle: 'box' }
          ],
          promptQuestion: '对照这一步解析，你能算出正确结果吗？',
          followAnswerHint: correctAnswer ? `答案应该是 ${correctAnswer}` : '请先结合题干梳理条件',
          followUpReply: correctAnswer ? `完全正确！记住这个方法，遇到类似题目就能又快又准算出 ${correctAnswer} 啦！` : '思路清晰！我们继续把下一步推导完成吧！'
        },
        chalkboard: {
          initialSteps: chalkSteps,
          fastSteps: (solved && Array.isArray(solved.fastSteps) && solved.fastSteps.length) ? solved.fastSteps : undefined,
          fastSpeech: (solved && solved.fastSpeech) || '',
          voiceIntro: isCorrect
            ? `这道 ${studentAnswer || label} 你算得真准！那你能跟老师说说刚才是怎么想的，或者用别的办法验证一下吗？`
            : ((solved && solved.socraticIntro) || (isUnparsed ? explanation : `我们先一起看看这道题的已知条件，不急着看答案，你觉得第一步可以先找哪个关键线索呀？`)),
          extraSteps: [
            { type: 'heading', text: '一步一步再理顺' },
            { type: 'bullet', stepNum: 1, text: explanation },
            { type: 'question', text: (solved && solved.socraticQuestion) || '顺着这个提示，你能试着算出这一步的结果吗？' }
          ]
        },
        presetChat: [],
        confusedReply: `没关系，我们把脚步放慢半拍，一起先算最简单的小一步。你觉得这一步先算什么比较轻松呢？`
      };
    };

    const fallbackItems = [
      { box: { x: 0.16, y: 0.16, w: 0.66, h: 0.14 }, label: '第 1 题' },
      { box: { x: 0.16, y: 0.36, w: 0.66, h: 0.15 }, label: '第 2 题' }
    ];

    const finalList = items.length > 0 ? items : fallbackItems;
    return {
      sampleId: 'custom_' + Date.now(),
      title: customTitle || '实拍作业批改 · 智能定位识别',
      cameraDataUrl: cameraDataUrl || pageDataUrl,
      pageDataUrl: pageDataUrl,
      cameraQuestionBoxes: finalList.map((it, i) => {
        const b = it.box || it;
        return { x: b.x, y: b.y, w: b.w, h: b.h, label: `题目 ${i + 1}` };
      }),
      questions: finalList.map(makeQuestionFromItem)
    };
  }

  /**
   * 从原图 dataUrl 中精准裁剪指定归一化区域 (box: {x, y, w, h} in 0..1)
   */
  function cropImageRegion(dataUrl, box) {
    return new Promise((resolve) => {
      if (!dataUrl || !box) return resolve('');
      const img = new Image();
      img.onload = () => {
        const sx = Math.max(0, Math.floor(box.x * img.width));
        const sy = Math.max(0, Math.floor(box.y * img.height));
        const sw = Math.max(20, Math.min(img.width - sx, Math.floor(box.w * img.width)));
        const sh = Math.max(20, Math.min(img.height - sy, Math.floor(box.h * img.height)));
        const c = document.createElement('canvas');
        c.width = sw;
        c.height = sh;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        resolve(c.toDataURL('image/jpeg', 0.92));
      };
      img.onerror = () => resolve('');
      img.src = dataUrl;
    });
  }

  /**
   * 智能上下文老师回复（优先调用本地 8766 AI 桥接服务，否则提供高度拟真的分步数学解析）
   */

  HD.escHtml = escHtml;
  HD.evaluateArithmeticExpression = evaluateArithmeticExpression;
  HD.buildCustomPhotoSample = buildCustomPhotoSample;
  HD.cropImageRegion = cropImageRegion;
})(window);
