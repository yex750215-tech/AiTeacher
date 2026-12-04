/**
 * 作业批改 - 1V1 双模式（深度讲解 / 极速讲解）课堂语音、暂停与交互式答题卡控制
 * (前端/AI老师/作业批改/脚本/一对一课堂控制.js)
 */
(function (global) {
  'use strict';
  const H = (global.__HwCtx = global.__HwCtx || {});
  const MODE_STORAGE_KEY = 'weixue_v1_explain_mode';
  const hasValidStudentVoice = (...a) => H.hasValidStudentVoice(...a);
  const clearV1ListenTimers = (...a) => H.clearV1ListenTimers(...a);
  const clearV1Timers = (...a) => H.clearV1Timers(...a);
  const renderChalkStepHtml = (...a) => H.renderChalkStepHtml(...a);
  const enrichChalkSteps = (...a) => H.enrichChalkSteps(...a);

  let holdTalkStartAt = 0;
  let holdTalkResultPromise = null;
  let holdTalkResolve = null;
  let quizLocked = false;
  let quizAdvanceTimer = null;

  function playV1QuizSound(kind) {
    if (H.state.isMuted) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const notes = kind === 'correct'
        ? [{ f: 523.25, t: 0, d: 0.12 }, { f: 659.25, t: 0.1, d: 0.14 }, { f: 783.99, t: 0.2, d: 0.22 }]
        : [{ f: 349.23, t: 0, d: 0.13 }, { f: 293.66, t: 0.12, d: 0.2 }];
      notes.forEach((n) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.f, now + n.t);
        gain.gain.setValueAtTime(0.0001, now + n.t);
        gain.gain.exponentialRampToValueAtTime(0.11, now + n.t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + n.t);
        osc.stop(now + n.t + n.d + 0.02);
      });
      setTimeout(() => { try { ctx.close(); } catch (e) {} }, 650);
    } catch (e) {}
  }

  function loadSavedV1Mode() {
    // 默认一律进入深度讲解模式（不继承上次残留的极速模式）
    return 'deep';
  }

  function getV1ExplainMode() {
    return H.state.v1ExplainMode === 'fast' ? 'fast' : 'deep';
  }

  function isV1FastMode() {
    return getV1ExplainMode() === 'fast';
  }

  function sanitizeFastSpeechReply(text) {
    let clean = String(text || '').trim();
    if (!clean) return '';
    // 极速模式下严禁老师主动提问或发起互动，剔除末尾问句/邀答句
    const parts = clean.split(/(?<=[。！？；!?])\s*/).map(s => s.trim()).filter(Boolean);
    while (parts.length > 1 && /[？?]$/.test(parts[parts.length - 1])) {
      parts.pop();
    }
    clean = parts.join(' ').trim();
    if (/[？?]$/.test(clean)) {
      clean = clean.replace(/[？?]+$/, '。');
    }
    return clean;
  }

  function syncV1ModeSwitchUi() {
    const mode = getV1ExplainMode();
    const deepBtn = H.$('btn-v1-mode-deep');
    const fastBtn = H.$('btn-v1-mode-fast');
    if (deepBtn) {
      deepBtn.classList.toggle('active', mode === 'deep');
      deepBtn.setAttribute('aria-selected', mode === 'deep' ? 'true' : 'false');
    }
    if (fastBtn) {
      fastBtn.classList.toggle('active', mode === 'fast');
      fastBtn.setAttribute('aria-selected', mode === 'fast' ? 'true' : 'false');
    }
  }

  function getV1Question() {
    if (H.state.v1FreeQuestion) return H.state.v1FreeQuestion;
    if (H.state.v1AwaitQuestion) return null;
    return H.getActiveQuestion();
  }

  function syncV1HistoryBtnUi() {
    const historyBtn = H.$('btn-v1-open-history');
    if (historyBtn) {
      historyBtn.style.display = H.state.v1DirectEntry ? 'inline-flex' : 'none';
    }
  }

  function setV1ChalkboardMode({ isEmpty = false, textQuestion = '', showNewQaBtn = false } = {}) {
    const emptyEl = H.$('chalk-empty-stage');
    const qRow = H.$('chalk-question-row');
    const eRow = H.$('chalk-explain-row');
    const qTextEl = H.$('chalk-question-text');
    const newQaBtn = H.$('btn-v1-new-qa');
    if (emptyEl) emptyEl.style.display = isEmpty ? 'flex' : 'none';
    if (qRow) qRow.style.display = isEmpty ? 'none' : 'flex';
    if (eRow) eRow.style.display = isEmpty ? 'none' : 'flex';
    if (qTextEl) {
      const clean = String(textQuestion || '').trim();
      qTextEl.textContent = clean;
      qTextEl.style.display = (!isEmpty && clean) ? 'block' : 'none';
    }
    if (newQaBtn) {
      newQaBtn.style.display = showNewQaBtn ? 'inline-flex' : 'none';
    }
    syncV1HistoryBtnUi();
  }

  function setV1QuestionType(typeText) {
    const row = H.$('chalk-question-type-row');
    const textEl = H.$('chalk-question-type-text');
    const stripped = typeof H.stripExamBrandLabel === 'function'
      ? H.stripExamBrandLabel(typeText)
      : String(typeText || '');
    const clean = String(stripped || typeText || '').trim();
    if (textEl) textEl.textContent = clean;
    if (row) row.style.display = clean ? 'inline-flex' : 'none';
  }

  function getCurrentGradeProfile() {
    if (window.HomeworkEngine && typeof window.HomeworkEngine.getGradeTeachingProfile === 'function') {
      return window.HomeworkEngine.getGradeTeachingProfile();
    }
    return {
      tierKey: 's4_s6',
      grade: '中六',
      isSenior: true,
      isHighSchool: true,
      ttsRate: 1.08,
      ttsRateStr: '+8%',
      ttsPitchStr: '+0Hz',
      sentenceGapMs: 120,
      introHoldMs: 1700,
      unsureLabel: '直接看关键提示',
      continuePrimaryLabel: '继续下一步',
      stepConfusedLabel: '细讲这一步',
      checkpointStateText: '核对后点继续',
      quickFollowUps: ['展开关键变形', '换一种解法', '看考场失分陷阱'],
      maxWrongRetries: 1,
      quizFeedback: {
        correct: '✓ 准确，踩中关键得分点',
        wrong: (r) => (r ? `✕ 高频失分点，应选「${r}」，直接看差异` : '✕ 注意此处隐含条件，直接看规范解法'),
        unsure: '💡 直接点破这一步的转化关键',
        chosen: '✓ 已确认，看解析收束'
      },
      estimateQuotas: () => ({ complexity: 'medium', maxSegmentsPerTurn: 1, maxPausesTotal: 0, quizBudget: 1, maxWrongRetries: 1 }),
      buildWelcomeSpeech: (fast) => (fast ? '进入极速讲解，直接看核心解法。' : '马上进入 1对1 精讲，直接看题。')
    };
  }

  function inferCurrentSceneType(q) {
    if (!q) return 'qa_problem';
    const isFreeQa = Boolean(q.isFreeQa || String(q.id || '').startsWith('qa_'));
    if (!isFreeQa && (q.studentAnswer || typeof q.isCorrect === 'boolean')) {
      return q.isCorrect ? 'homework_correct' : 'homework_wrong';
    }
    const lbl = String(q.label || '').trim();
    if (/(?:为什么|为何|区别|不同|什么意思|是什么|怎么理解|原理|定义|本质)/.test(lbl)) {
      return 'qa_concept';
    }
    if (/(?:怎么学|怎么写|怎么背|怎么答|怎么避免|技巧|模板|策略|方法)/.test(lbl)) {
      return 'qa_strategy';
    }
    return 'qa_problem';
  }

  function syncV1PauseButtonUi() {
    const pauseBtn = H.$('btn-v1-pause');
    if (!pauseBtn) return;
    const showPlay = Boolean(H.state.v1Paused)
      || H.state.v1State === 'checkpoint'
      || H.state.v1State === 'finished'
      || H.state.v1State === 'listening'
      || H.state.v1State === 'ready';
    pauseBtn.classList.toggle('is-paused', showPlay);
    pauseBtn.title = H.state.v1State === 'checkpoint'
      ? '继续下一部分'
      : (H.state.v1Paused
          ? '继续讲解'
          : (H.state.v1State === 'explaining' ? '暂停讲解' : (H.state.v1State === 'ready' ? '等待提问' : '重听本段讲解')));
    pauseBtn.setAttribute('aria-label', pauseBtn.title);
  }

  function setV1TutorState(nextState) {
    H.state.v1State = nextState;
    if (nextState !== 'listening') {
      clearV1ListenTimers();
    }
    if (nextState !== 'paused') {
      H.state.v1Paused = false;
    }
    const pill = H.$('v1-state-pill');
    const cloud = H.$('v1-think-cloud');
    const speechBubble = H.$('v1-speech-bubble');
    const fast = isV1FastMode();
    const gp = getCurrentGradeProfile();

    if (nextState === 'thinking' || nextState === 'ready') {
      const compBar = H.$('chalk-completion-bar');
      if (compBar) compBar.style.display = 'none';
      hideV1CheckpointBar();
      hideV1FastQuickBar();
    }
    if (nextState !== 'checkpoint') {
      hideV1CheckpointBar();
    }
    if (nextState !== 'finished') {
      hideV1FastQuickBar();
    }
    if (cloud) cloud.classList.toggle('visible', nextState === 'thinking');
    if (speechBubble) speechBubble.style.display = nextState === 'explaining' ? 'flex' : 'none';

    if (nextState === 'ready') {
      if (pill) {
        pill.textContent = fast ? '在线答疑 · 极速模式' : '在线答疑 · 等待提问';
        pill.className = 'v1-state-pill explaining' + (fast ? ' fast-mode' : '');
      }
    } else if (nextState === 'checkpoint') {
      if (pill) {
        pill.textContent = gp.checkpointStateText || '已讲完本段 · 点继续';
        pill.className = 'v1-state-pill checkpoint';
      }
    } else if (nextState === 'listening') {
      if (pill) {
        pill.textContent = H.state.v1HoldingTalk ? '正在聆听...' : '请回答老师提问';
        pill.className = 'v1-state-pill listening';
      }
    } else if (nextState === 'thinking') {
      if (pill) {
        pill.textContent = '老师思考中...';
        pill.className = 'v1-state-pill thinking';
      }
    } else if (nextState === 'paused') {
      if (pill) {
        pill.textContent = '已暂停讲解';
        pill.className = 'v1-state-pill paused';
      }
    } else if (nextState === 'finished') {
      if (pill) {
        pill.textContent = fast ? '极速讲解完成' : '讲解完成';
        pill.className = 'v1-state-pill finished';
      }
    } else {
      if (pill) {
        pill.textContent = fast ? '极速讲解中' : '深度讲解中';
        pill.className = 'v1-state-pill explaining' + (fast ? ' fast-mode' : '');
      }
    }
    syncV1PauseButtonUi();
  }

  /* ==================== 图3：老师提问选择题卡片 ==================== */
  function uniqueShortOptions(list) {
    const out = [];
    const seen = new Set();
    (Array.isArray(list) ? list : []).forEach((item) => {
      const clean = String(item || '').replace(/^[A-D][\.\、\s]+/i, '').trim();
      if (!clean || /^我不太确定$/.test(clean) || seen.has(clean)) return;
      seen.add(clean);
      out.push(clean);
    });
    return out.slice(0, 3);
  }

  function buildFallbackQuestionOptions(question, questionText) {
    const qText = String(questionText || '').trim();
    const q = question || {};
    const arith = (window.HomeworkEngine && typeof window.HomeworkEngine.evaluateArithmeticExpression === 'function')
      ? window.HomeworkEngine.evaluateArithmeticExpression((q.studentAnswer || q.correctAnswer || q.label) || '')
      : null;

    // 1. 匹配「把哪个数字拆开凑十」
    if (/拆开|拆哪个|先拆/.test(qText) && arith && Number.isFinite(arith.a) && Number.isFinite(arith.b)) {
      return uniqueShortOptions([`把 ${arith.a} 拆开`, `把 ${arith.b} 拆开`]);
    }

    // 2. 匹配「拆成哪两个数 / 拆成几和几」
    if (/拆成|分成/.test(qText) && arith && arith.op === '+' && arith.a < 10 && arith.b < 10 && arith.a + arith.b >= 10) {
      const big = Math.max(arith.a, arith.b);
      const small = Math.min(arith.a, arith.b);
      const need = 10 - big;
      const rest = small - need;
      const altA = Math.max(1, need - 1);
      const altB = small - altA;
      return uniqueShortOptions([
        `拆成 ${need} 和 ${rest}`,
        altB > 0 && altA !== need ? `拆成 ${altA} 和 ${altB}` : `拆成 ${need + 1} 和 ${Math.max(1, rest - 1)}`
      ]);
    }

    // 3. 匹配问句中的算式（例如「10 + 7 等于多少」「换成 9 + 9 等于几」）
    const exprMatch = qText.match(/(\d+)\s*([+\-×÷])\s*(\d+)/);
    if (exprMatch && /等于|多少|几/.test(qText)) {
      const x = Number(exprMatch[1]);
      const op = exprMatch[2];
      const y = Number(exprMatch[3]);
      let ans = null;
      if (op === '+') ans = x + y;
      else if (op === '-') ans = x - y;
      else if (op === '×') ans = x * y;
      else if (op === '÷' && y !== 0) ans = Math.round((x / y) * 100) / 100;
      if (Number.isFinite(ans)) {
        const opts = ans >= 2 ? [String(ans - 1), String(ans), String(ans + 1)] : [String(ans), String(ans + 1), String(ans + 2)];
        return uniqueShortOptions(opts);
      }
    }

    // 4. 匹配「凑成 10 差几 / 借几 / 剩几」
    if (/还差|借走|剩/.test(qText) && arith && arith.op === '+' && arith.a < 10 && arith.b < 10 && arith.a + arith.b >= 10) {
      const big = Math.max(arith.a, arith.b);
      const small = Math.min(arith.a, arith.b);
      const need = 10 - big;
      const rest = small - need;
      const target = /剩/.test(qText) ? rest : need;
      return uniqueShortOptions([String(target), String(target + 1), String(Math.max(1, target - 1))]);
    }

    // 5. 匹配三角函数最值 / 周期 / 8的组成
    if (/最小值/.test(qText) && /sin|三角|f\(x\)/i.test(`${q.label || ''} ${qText}`)) {
      return ['1/2', '√3/2'];
    }
    if (/相加等于\s*8|等于\s*8/.test(qText)) {
      return ['2 + 6', '3 + 6'];
    }

    // 6. 通用四则题直接算结果选项
    if (arith && Number.isFinite(arith.expected)) {
      const ans = arith.expected;
      const opts = ans >= 2 ? [String(ans - 1), String(ans), String(ans + 1)] : [String(ans), String(ans + 1)];
      return uniqueShortOptions(opts);
    }

    // 7. 兜底使用题目自带的快捷回答（剔除反问句）
    const quick = (q.chalkboard && Array.isArray(q.chalkboard.quickAnswers)) ? q.chalkboard.quickAnswers : [];
    const usableQuick = quick.filter(s => s && !/[？?]$/.test(String(s).trim()) && !/迷糊|不懂/.test(String(s)));
    if (usableQuick.length >= 2) {
      return uniqueShortOptions(usableQuick.slice(0, 2));
    }
    return ['按提示步骤继续计算', '换一种更简单的方法'];
  }

  function normalizeOptStr(s) {
    return String(s || '').replace(/\s+/g, '').replace(/[？?！!。，,]/g, '').toLowerCase();
  }

  function findOptionMatchingNumber(options, num) {
    if (!Number.isFinite(num)) return -1;
    const targetStr = String(num);
    // 优先匹配仅含该单一数字的选项（例如「还剩下 7」「7」「等于 17」）
    const exactSingle = options.findIndex((opt) => {
      const nums = String(opt || '').match(/\d+(?:\.\d+)?/g) || [];
      return nums.length === 1 && nums[0] === targetStr;
    });
    if (exactSingle >= 0) return exactSingle;
    return options.findIndex((opt) => new RegExp(`(?:^|[^\\d.])${targetStr.replace('.', '\\.')}(?:$|[^\\d.])`).test(String(opt || '')));
  }

  function inferCorrectOptionIndex(question, questionText, options, explicitCorrect) {
    if (!Array.isArray(options) || !options.length) return -1;

    // 1. 优先匹配显式给出的 correctOption
    if (explicitCorrect) {
      const normTarget = normalizeOptStr(explicitCorrect);
      const exactIdx = options.findIndex((o) => normalizeOptStr(o) === normTarget);
      if (exactIdx >= 0) return exactIdx;
      const containsIdx = options.findIndex((o) => {
        const no = normalizeOptStr(o);
        return no && normTarget && (no.includes(normTarget) || normTarget.includes(no));
      });
      if (containsIdx >= 0) return containsIdx;
    }

    const qText = String(questionText || '').trim();
    const q = question || {};
    const arith = (window.HomeworkEngine && typeof window.HomeworkEngine.evaluateArithmeticExpression === 'function')
      ? window.HomeworkEngine.evaluateArithmeticExpression((q.studentAnswer || q.correctAnswer || q.label) || '')
      : null;

    // 2. 凑十法「把哪个数拆开」vs「把哪个数凑成 10」
    if (/拆开|拆哪个|先拆/.test(qText) && arith && Number.isFinite(arith.a) && Number.isFinite(arith.b) && arith.a !== arith.b) {
      const idx = findOptionMatchingNumber(options, Math.min(arith.a, arith.b));
      if (idx >= 0) return idx;
    }
    if (/凑成\s*10|变成\s*10/.test(qText) && /哪个数|哪个数字|先把/.test(qText) && arith && Number.isFinite(arith.a) && Number.isFinite(arith.b) && arith.a !== arith.b) {
      const idx = findOptionMatchingNumber(options, Math.max(arith.a, arith.b));
      if (idx >= 0) return idx;
    }

    // 3. 「把 X 变成/凑成 10，需要分出/借/差几」
    const makeTenNeed = qText.match(/(\d+)\s*(?:变成|凑成|离)\s*10/);
    if (makeTenNeed && /分出|借|差|加|需要/.test(qText)) {
      const need = 10 - Number(makeTenNeed[1]);
      const idx = findOptionMatchingNumber(options, need);
      if (idx >= 0) return idx;
    }

    // 4. 口语减法情景（如「伸出 8 根手指收回 1 根，还剩下几呢」「8 被借走 1 个，还剩多少」「8 减去 1」）
    const subWord = qText.match(/(\d+)[^\d]{0,14}(?:减去|减掉|减|收回|借走|拿走|去掉|分走|分出|拿出)[^\d]{0,8}(\d+)/);
    if (subWord) {
      const idx = findOptionMatchingNumber(options, Number(subWord[1]) - Number(subWord[2]));
      if (idx >= 0) return idx;
    }

    // 5. 口语加法情景（如「10 加上 7 等于多少」「10 和 7 合起来」）
    const addWord = qText.match(/(\d+)[^\d]{0,10}(?:加上|加|再加|合起来)[^\d]{0,6}(\d+)/);
    if (addWord && !/拆/.test(qText)) {
      const idx = findOptionMatchingNumber(options, Number(addWord[1]) + Number(addWord[2]));
      if (idx >= 0) return idx;
    }

    // 6. 问句中的直接四则算式（如「10 + 7 等于多少」「8 - 1 = ?」）
    const exprMatch = qText.match(/(\d+(?:\.\d+)?)\s*([+\-×÷])\s*(\d+(?:\.\d+)?)/);
    if (exprMatch) {
      const x = Number(exprMatch[1]);
      const op = exprMatch[2];
      const y = Number(exprMatch[3]);
      let ans = null;
      if (op === '+') ans = x + y;
      else if (op === '-') ans = x - y;
      else if (op === '×') ans = x * y;
      else if (op === '÷' && y !== 0) ans = Math.round((x / y) * 100) / 100;
      const idx = findOptionMatchingNumber(options, ans);
      if (idx >= 0) return idx;
    }

    // 7. 选项本身为算式且题干要求等于某个目标和（如「哪一组相加也等于 8」）
    const sumTarget = qText.match(/(?:相加|和).*?等于\s*(\d+)/);
    if (sumTarget) {
      const target = Number(sumTarget[1]);
      const idx = options.findIndex((opt) => {
        const m = String(opt || '').match(/(\d+)\s*\+\s*(\d+)/);
        return m && (Number(m[1]) + Number(m[2]) === target);
      });
      if (idx >= 0) return idx;
    }

    // 8. 拆成 X 和 Y
    if (/拆成|分成/.test(qText) && arith && arith.op === '+' && arith.a < 10 && arith.b < 10 && arith.a + arith.b >= 10) {
      const big = Math.max(arith.a, arith.b);
      const small = Math.min(arith.a, arith.b);
      const need = 10 - big;
      const rest = small - need;
      const idx = options.findIndex((opt) => {
        const nums = (String(opt || '').match(/\d+/g) || []).map(Number);
        return nums.length === 2 && ((nums[0] === need && nums[1] === rest) || (nums[0] === rest && nums[1] === need));
      });
      if (idx >= 0) return idx;
    }

    // 9. 三角函数最小值 / 兜底匹配题目最终算式答案
    if (/最小值/.test(qText) && /sin|三角|f\(x\)/i.test(`${q.label || ''} ${qText}`)) {
      const idx = options.findIndex((opt) => normalizeOptStr(opt).includes('1/2'));
      if (idx >= 0) return idx;
    }
    if (arith && Number.isFinite(arith.expected) && /等于|多少|几|结果|答案/.test(qText)) {
      const idx = findOptionMatchingNumber(options, arith.expected);
      if (idx >= 0) return idx;
    }

    return -1;
  }

  function resolveQuizCardPayload(question, aiRes, followUpQuestion, isInitial) {
    if (isV1FastMode()) return null;
    const qText = String(followUpQuestion || '').trim();
    if (!qText) return null;

    let options = uniqueShortOptions(aiRes && aiRes.questionOptions);
    let explicitCorrect = (aiRes && aiRes.correctOption) || '';
    if (options.length < 2 && isInitial && question && question.chalkboard && question.chalkboard.initialQuiz) {
      const preset = question.chalkboard.initialQuiz;
      if (Array.isArray(preset.options) && preset.options.length >= 2) {
        options = uniqueShortOptions(preset.options);
        if (!explicitCorrect && preset.correctOption) explicitCorrect = preset.correctOption;
      }
    }
    if (options.length < 2) {
      options = buildFallbackQuestionOptions(question, qText);
    }
    const correctIndex = inferCorrectOptionIndex(question, qText, options, explicitCorrect);
    return {
      question: qText,
      options,
      correctIndex,
      correctOption: correctIndex >= 0 ? options[correctIndex] : ''
    };
  }

  function showV1CheckpointBar() {
    const bar = H.$('v1-checkpoint-bar');
    const hintEl = H.$('v1-checkpoint-hint');
    const lblEl = H.$('v1-continue-seg-label');
    const secBtn = H.$('btn-v1-step-confused');
    hideV1FastQuickBar();
    const reopenBar = H.$('v1-quiz-reopen-bar');
    if (reopenBar) reopenBar.style.display = 'none';
    if (hintEl) hintEl.style.display = 'none';
    if (secBtn) secBtn.style.display = 'none';
    if (lblEl) {
      lblEl.textContent = '继续';
    }
    if (bar) bar.style.display = 'flex';
  }

  function hideV1CheckpointBar() {
    const bar = H.$('v1-checkpoint-bar');
    if (bar) bar.style.display = 'none';
  }

  function showV1FastQuickBar(chips) {
    const bar = H.$('v1-fast-quick-bar');
    if (!bar) return;
    if (!isV1FastMode()) {
      bar.style.display = 'none';
      return;
    }
    const gp = getCurrentGradeProfile();
    const list = (Array.isArray(chips) && chips.length ? chips : (gp.quickFollowUps || [])).slice(0, 3);
    H.state.v1FastQuickChips = list.slice();
    if (!list.length) {
      bar.style.display = 'none';
      bar.innerHTML = '';
      return;
    }
    bar.innerHTML = list.map((txt) => {
      const isCheck = /考考我|检验|巩固题/.test(String(txt || ''));
      return `<button type="button" class="v1-fast-quick-chip${isCheck ? ' is-check' : ''}" data-fast-chip="${H.escapeHtml(txt)}">${H.escapeHtml(txt)}</button>`;
    }).join('');
    bar.style.display = 'flex';
  }

  function hideV1FastQuickBar() {
    const bar = H.$('v1-fast-quick-bar');
    if (bar) bar.style.display = 'none';
  }

  function showV1QuizCard(payload) {
    if (isV1FastMode()) {
      hideV1QuizCard();
      return;
    }
    const overlay = H.$('v1-quiz-overlay');
    const qEl = H.$('v1-quiz-question');
    const optsEl = H.$('v1-quiz-options');
    const fbEl = H.$('v1-quiz-feedback');
    const unsureBtn = H.$('btn-v1-quiz-unsure');
    const reopenBar = H.$('v1-quiz-reopen-bar');
    if (!overlay || !qEl || !optsEl) return;
    if (!payload || !payload.question || !Array.isArray(payload.options) || !payload.options.length) {
      hideV1QuizCard();
      return;
    }
    if (quizAdvanceTimer) {
      clearTimeout(quizAdvanceTimer);
      quizAdvanceTimer = null;
    }
    hideV1CheckpointBar();
    hideV1FastQuickBar();
    if (reopenBar) reopenBar.style.display = 'none';
    quizLocked = false;
    H.state.v1ActiveQuiz = payload;
    H.state.v1QuizCollapsed = false;
    const gp = getCurrentGradeProfile();
    qEl.textContent = payload.question;
    optsEl.innerHTML = payload.options.map((opt, idx) => `
      <button type="button" class="v1-quiz-opt-btn" data-quiz-opt="${H.escapeHtml(opt)}" data-quiz-idx="${idx}">
        <span class="v1-quiz-opt-text">${H.escapeHtml(opt)}</span>
        <span class="v1-quiz-opt-badge" aria-hidden="true"></span>
      </button>
    `).join('');
    if (fbEl) {
      fbEl.textContent = '';
      fbEl.className = 'v1-quiz-feedback';
    }
    if (unsureBtn) {
      unsureBtn.textContent = gp.unsureLabel || '我不太确定';
      unsureBtn.disabled = false;
      unsureBtn.classList.remove('is-active');
    }
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
  }

  function collapseV1QuizCard() {
    if (quizAdvanceTimer) {
      clearTimeout(quizAdvanceTimer);
      quizAdvanceTimer = null;
    }
    const overlay = H.$('v1-quiz-overlay');
    if (overlay) {
      overlay.classList.remove('open');
      overlay.setAttribute('aria-hidden', 'true');
    }
    if (H.state.v1ActiveQuiz && !isV1FastMode()) {
      H.state.v1QuizCollapsed = true;
      const reopenBar = H.$('v1-quiz-reopen-bar');
      if (reopenBar) reopenBar.style.display = 'flex';
    }
  }

  function reopenV1QuizCard() {
    if (!H.state.v1ActiveQuiz || isV1FastMode()) return;
    showV1QuizCard(H.state.v1ActiveQuiz);
  }

  function hideV1QuizCard() {
    if (quizAdvanceTimer) {
      clearTimeout(quizAdvanceTimer);
      quizAdvanceTimer = null;
    }
    quizLocked = false;
    const overlay = H.$('v1-quiz-overlay');
    if (overlay) {
      overlay.classList.remove('open');
      overlay.setAttribute('aria-hidden', 'true');
    }
    const reopenBar = H.$('v1-quiz-reopen-bar');
    if (reopenBar) reopenBar.style.display = 'none';
    H.state.v1ActiveQuiz = null;
    H.state.v1QuizCollapsed = false;
  }

  function selectV1QuizOption(answerText, btnEl) {
    const clean = String(answerText || '').trim();
    if (!clean || quizLocked) return;
    quizLocked = true;

    const optsEl = H.$('v1-quiz-options');
    const fbEl = H.$('v1-quiz-feedback');
    const unsureBtn = H.$('btn-v1-quiz-unsure');
    const allOptBtns = optsEl ? Array.from(optsEl.querySelectorAll('.v1-quiz-opt-btn')) : [];
    allOptBtns.forEach((b) => { b.disabled = true; });
    if (unsureBtn) unsureBtn.disabled = true;

    const quiz = H.state.v1ActiveQuiz;
    const token = H.state.v1SessionToken;
    const gp = getCurrentGradeProfile();
    const curQ = getV1Question();
    const curModeState = curQ ? getV1ModeState(curQ, getV1ExplainMode()) : null;
    const isUnsure = clean === '我不太确定' || clean === gp.unsureLabel || /^(?:不太确定|直接看关键提示)/.test(clean);

    if (isUnsure) {
      if (curModeState) curModeState.wrongStreak += 1;
      allOptBtns.forEach((b) => b.classList.add('is-dimmed'));
      if (unsureBtn) unsureBtn.classList.add('is-active');
      if (fbEl) {
        fbEl.textContent = (gp.quizFeedback && gp.quizFeedback.unsure) || '💡 没关系，老师马上换个更简单的小步带你算~';
        fbEl.className = 'v1-quiz-feedback show hint';
      }
      quizAdvanceTimer = setTimeout(() => {
        quizAdvanceTimer = null;
        if (H.state.v1SessionToken !== token || H.state.currentView !== '1v1-class') return;
        hideV1QuizCard();
        const q = getV1Question();
        if (!q) return;
        runV1AiEvaluation({
          mode: isV1FastMode() ? 'fast_followup' : 'v1_confused',
          question: q,
          studentReply: clean,
          thinkingSubtitle: gp.isSenior ? '正在直接梳理关键提示...' : '没关系，老师换个更简单的方式引导你...'
        });
      }, 720);
      return;
    }

    const clickedIdx = btnEl && btnEl.dataset && btnEl.dataset.quizIdx !== undefined
      ? Number(btnEl.dataset.quizIdx)
      : allOptBtns.findIndex((b) => b.dataset.quizOpt === clean);
    const correctIdx = (quiz && Number.isInteger(quiz.correctIndex)) ? quiz.correctIndex : -1;

    let holdDelay = 700;
    if (correctIdx >= 0 && clickedIdx >= 0) {
      const isRight = clickedIdx === correctIdx;
      if (isRight) {
        if (curModeState) curModeState.wrongStreak = 0;
        holdDelay = gp.isSenior ? 760 : 950;
        playV1QuizSound('correct');
        allOptBtns.forEach((b, idx) => {
          const badge = b.querySelector('.v1-quiz-opt-badge');
          if (idx === clickedIdx) {
            b.classList.add('is-correct');
            if (badge) badge.textContent = '✓';
          } else {
            b.classList.add('is-dimmed');
          }
        });
        if (fbEl) {
          fbEl.textContent = (gp.quizFeedback && gp.quizFeedback.correct) || '✓ 答对啦！看看老师怎么说~';
          fbEl.className = 'v1-quiz-feedback show correct';
        }
      } else {
        if (curModeState) curModeState.wrongStreak += 1;
        holdDelay = gp.isSenior ? 1100 : 1350;
        playV1QuizSound('wrong');
        const rightText = (quiz && quiz.options && quiz.options[correctIdx]) || '';
        allOptBtns.forEach((b, idx) => {
          const badge = b.querySelector('.v1-quiz-opt-badge');
          if (idx === clickedIdx) {
            b.classList.add('is-wrong');
            if (badge) badge.textContent = '✕';
          } else if (idx === correctIdx) {
            b.classList.add('is-correct-hint');
            if (badge) badge.textContent = '✓ 正确答案';
          } else {
            b.classList.add('is-dimmed');
          }
        });
        if (fbEl) {
          fbEl.textContent = (gp.quizFeedback && typeof gp.quizFeedback.wrong === 'function')
            ? gp.quizFeedback.wrong(rightText)
            : (rightText ? `✕ 差一点点，应该是「${rightText}」` : '✕ 差一点点，马上再理一遍');
          fbEl.className = 'v1-quiz-feedback show wrong';
        }
      }
    } else {
      if (curModeState) curModeState.wrongStreak = 0;
      playV1QuizSound('correct');
      allOptBtns.forEach((b, idx) => {
        const badge = b.querySelector('.v1-quiz-opt-badge');
        if (idx === clickedIdx) {
          b.classList.add('is-chosen');
          if (badge) badge.textContent = '✓';
        } else {
          b.classList.add('is-dimmed');
        }
      });
      if (fbEl) {
        fbEl.textContent = (gp.quizFeedback && gp.quizFeedback.chosen) || '✓ 已收到你的选择，马上点评';
        fbEl.className = 'v1-quiz-feedback show hint';
      }
    }

    quizAdvanceTimer = setTimeout(() => {
      quizAdvanceTimer = null;
      if (H.state.v1SessionToken !== token || H.state.currentView !== '1v1-class') return;
      hideV1QuizCard();
      submitV1StudentAnswer(clean, { fromQuiz: true });
    }, holdDelay);
  }

  /* ==================== 图2：底部按住说话 + 键盘输入 + 暂停/继续 ==================== */
  function setV1InputMode(mode) {
    const next = mode === 'text' ? 'text' : 'voice';
    H.state.v1InputMode = next;
    const voicePill = H.$('v1-voice-pill');
    const textPill = H.$('v1-text-pill');
    const textInput = H.$('v1-text-input');
    if (voicePill) voicePill.style.display = next === 'voice' ? 'flex' : 'none';
    if (textPill) textPill.style.display = next === 'text' ? 'flex' : 'none';
    if (next === 'text' && textInput) {
      setTimeout(() => textInput.focus(), 40);
    }
  }

  function submitV1TextInput() {
    const input = H.$('v1-text-input');
    if (!input) return;
    const val = String(input.value || '').trim();
    if (!val) {
      H.showToast('请输入你的回答或问题', 1400);
      input.focus();
      return;
    }
    input.value = '';
    setV1InputMode('voice');
    submitV1StudentAnswer(val, { sourceLabel: '手动输入' });
  }

  function setHoldTalkVisual(isHolding, labelText) {
    const pill = H.$('v1-voice-pill');
    const label = H.$('v1-listen-status-text');
    if (pill) pill.classList.toggle('is-holding', Boolean(isHolding));
    if (label) label.textContent = labelText || (isHolding ? '松开发送 · 正在收音...' : '按住说话');
  }

  async function startV1HoldVoiceRec(token) {
    await H.stopVoiceRec(false);
    H.state.v1SpeechBuffer = '';
    holdTalkResultPromise = new Promise((resolve) => {
      holdTalkResolve = resolve;
    });

    const settle = (text) => {
      const clean = String(text || H.state.v1SpeechBuffer || '').trim();
      if (clean && hasValidStudentVoice(clean)) {
        H.state.v1SpeechBuffer = clean;
      }
      if (holdTalkResolve) {
        const r = holdTalkResolve;
        holdTalkResolve = null;
        r(H.state.v1SpeechBuffer);
      }
    };

    if (window.AiBridge && typeof window.AiBridge.createRecorder === 'function') {
      const rec = window.AiBridge.createRecorder({
        continuous: false,
        waitForVoice: false,
        minVoicedFrames: 1,
        silenceMs: 30000,
        maxWaitMs: 30000,
        maxSpeechMs: 30000,
        onInterim: (partial) => {
          if (H.state.v1SessionToken !== token) return;
          const clean = String(partial || '').trim();
          if (hasValidStudentVoice(clean)) {
            H.state.v1SpeechBuffer = clean;
            if (H.state.v1HoldingTalk) {
              setHoldTalkVisual(true, clean.length > 12 ? clean.slice(-12) : clean);
            }
          }
        },
        onResult: (finalText) => {
          if (H.state.activeRec === rec) H.state.activeRec = null;
          settle(finalText);
        },
        onError: (code, msg) => {
          if (H.state.activeRec === rec) H.state.activeRec = null;
          if ((code === 'permission-denied' || code === 'unsupported') && msg) {
            H.showToast(msg, 2200);
          }
          settle('');
        }
      });
      H.state.activeRec = rec;
      const started = await rec.start();
      if (!started && H.state.activeRec === rec) {
        H.state.activeRec = null;
        settle('');
      }
      return;
    }

    if (!H.SpeechRec || H.IS_FILE_PROTOCOL) {
      settle('');
      return;
    }

    try {
      const rec = new H.SpeechRec();
      rec.lang = 'zh-CN';
      rec.interimResults = true;
      rec.continuous = true;
      rec.onresult = (ev) => {
        if (H.state.v1SessionToken !== token) return;
        let text = '';
        for (let i = 0; i < ev.results.length; i++) {
          text += ev.results[i][0].transcript;
        }
        const clean = text.trim();
        if (hasValidStudentVoice(clean)) {
          H.state.v1SpeechBuffer = clean;
          if (H.state.v1HoldingTalk) {
            setHoldTalkVisual(true, clean.length > 12 ? clean.slice(-12) : clean);
          }
        }
      };
      rec.onerror = () => {
        if (H.state.activeRec === rec) H.state.activeRec = null;
        settle('');
      };
      rec.onend = () => {
        if (H.state.activeRec === rec) H.state.activeRec = null;
        settle(H.state.v1SpeechBuffer);
      };
      H.state.activeRec = rec;
      rec.start();
    } catch (e) {
      settle('');
    }
  }

  function startV1HoldTalk() {
    if (H.state.v1State === 'thinking' || H.state.v1HoldingTalk) return;
    H.state.v1HoldingTalk = true;
    H.state._v1StateBeforeHold = H.state.v1State;
    holdTalkStartAt = Date.now();
    if (H.state.v1ActiveQuiz) {
      collapseV1QuizCard();
    }
    pauseCurrentLectureSilently();
    setV1TutorState('listening');
    setHoldTalkVisual(true, '松开发送 · 正在收音...');
    startV1HoldVoiceRec(H.state.v1SessionToken);
  }

  function restoreStateAfterCancelledTalk() {
    if (H.state.v1AwaitQuestion) {
      setV1TutorState('ready');
      return;
    }
    if (H.state._v1StateBeforeHold === 'checkpoint' && H.state.v1SegmentCursor) {
      setV1TutorState('checkpoint');
      showV1CheckpointBar();
      return;
    }
    if (isV1FastMode()) {
      setV1TutorState('finished');
      showV1FastQuickBar(H.state.v1FastQuickChips);
      return;
    }
    setV1TutorState(H.state.v1ActiveQuiz ? 'listening' : 'paused');
  }

  async function endV1HoldTalk(shouldCommit = true) {
    if (!H.state.v1HoldingTalk) return;
    H.state.v1HoldingTalk = false;
    const heldMs = Date.now() - holdTalkStartAt;
    const commit = Boolean(shouldCommit) && heldMs >= 200;
    setHoldTalkVisual(false, '按住说话');

    const pendingPromise = holdTalkResultPromise;
    await H.stopVoiceRec(commit);

    if (!commit) {
      if (holdTalkResolve) {
        holdTalkResolve('');
        holdTalkResolve = null;
      }
      if (heldMs < 200) {
        H.showToast('请按住说话，松开发送（也可点右侧键盘输入）', 1800);
      }
      if (H.state.v1State === 'listening') {
        restoreStateAfterCancelledTalk();
      }
      return;
    }

    let finalText = (H.state.v1SpeechBuffer || '').trim();
    if (!hasValidStudentVoice(finalText) && pendingPromise) {
      const raceRes = await Promise.race([
        pendingPromise,
        new Promise((r) => setTimeout(() => r(H.state.v1SpeechBuffer || ''), 1800))
      ]);
      finalText = String(raceRes || H.state.v1SpeechBuffer || '').trim();
    }

    if (hasValidStudentVoice(finalText)) {
      submitV1StudentAnswer(finalText, { sourceLabel: '语音提问' });
    } else if (!window.AiBridge && (!H.SpeechRec || H.IS_FILE_PROTOCOL)) {
      H.showToast('未检测到本地语音服务，可点击右侧键盘图标直接输入', 2200);
      restoreStateAfterCancelledTalk();
    } else {
      H.showToast('未听清说话内容，请再试一次或点键盘输入', 1800);
      restoreStateAfterCancelledTalk();
    }
  }

  function pauseCurrentLectureSilently() {
    const pb = H.state.v1LecturePlayback;
    if (pb && !pb.done) {
      pb.isPaused = true;
    }
    H.state.v1LecturePlayId++;
    H.state.v1StepTimers.forEach(t => clearTimeout(t));
    H.state.v1StepTimers = [];
    H.stopSpeak();
  }

  function toggleV1LecturePause() {
    if (H.state.v1State === 'thinking' || H.state.v1HoldingTalk) return;
    const pb = H.state.v1LecturePlayback;

    // 0. 处于阶段暂停节点 -> 点击播放键直接继续下一部分
    if (H.state.v1State === 'checkpoint') {
      continueV1Checkpoint();
      return;
    }

    // 1. 正在讲解中 -> 立即暂停
    if (H.state.v1State === 'explaining') {
      H.state.v1Paused = true;
      pauseCurrentLectureSilently();
      setV1TutorState('paused');
      return;
    }

    // 2. 已暂停且当前讲座尚未播完 -> 从断点继续播报与板书
    if (H.state.v1Paused && pb && !pb.done && pb.token === H.state.v1SessionToken && typeof pb.resume === 'function') {
      H.state.v1Paused = false;
      hideV1QuizCard();
      setV1TutorState('explaining');
      pb.resume();
      return;
    }

    // 3. 已播完（完成态或等待作答态）-> 重听本段讲解
    const replayText = H.state.v1LastLectureText || (H.$('v1-subtitle-box') && H.$('v1-subtitle-box').textContent) || '';
    if (!replayText.trim()) return;
    const curQ = getV1Question();
    const replayQuiz = H.state.v1ActiveQuiz || (pb && pb.quizPayload) || null;
    const replayTrId = (pb && pb.transcriptEntryId) || (curQ ? getLastTeacherTranscriptId(curQ, getV1ExplainMode()) : '');
    hideV1QuizCard();
    H.state.v1Paused = false;
    setV1TutorState('explaining');
    playSynchronizedChalkLecture({
      headerEls: [],
      pendingSteps: [],
      speechText: replayText,
      token: H.state.v1SessionToken,
      quizPayload: replayQuiz,
      isSolved: Boolean(pb && pb.isSolved),
      transcriptEntryId: replayTrId,
      onComplete: pb && typeof pb.onComplete === 'function' ? pb.onComplete : null
    });
  }

  /* ==================== 同步黑板板书与单句口播引擎（支持暂停/继续与切模式断点续播） ==================== */
  function playSynchronizedChalkLecture({
    headerEls = [],
    pendingSteps = [],
    speechText = '',
    startSentenceIdx = 0,
    startNextRenderIdx = 0,
    startPaused = false,
    token,
    quizPayload = null,
    isSolved = false,
    transcriptEntryId = '',
    onComplete = null,
    playbackMeta = null
  }) {
    const playId = ++H.state.v1LecturePlayId;
    H.state.v1StepTimers.forEach(t => clearTimeout(t));
    H.state.v1StepTimers = [];
    H.stopSpeak();
    H.state.v1Paused = Boolean(startPaused);

    const gp = getCurrentGradeProfile();
    const fullText = String(speechText || '').trim();
    H.state.v1LastLectureText = fullText;
    const sentences = H.splitSpeechToSingleSentences(fullText);
    const list = H.$('chalk-steps-list');
    const surface = H.$('main-chalkboard-surface');

    const stepSchedule = new Map();
    const hasHeader = Array.isArray(headerEls) && headerEls.length > 0;
    const totalBeats = Math.max(1, sentences.length);
    const startOffset = hasHeader && totalBeats > 1 ? 1 : 0;

    pendingSteps.forEach((step, idx) => {
      const span = Math.max(1, totalBeats - startOffset);
      const beat = pendingSteps.length === 1
        ? startOffset
        : Math.min(totalBeats - 1, startOffset + Math.floor((idx * span) / pendingSteps.length));
      if (!stepSchedule.has(beat)) stepSchedule.set(beat, []);
      stepSchedule.get(beat).push({ step, idx });
    });

    const clampedStartSentence = Math.max(0, Math.min(sentences.length, Number(startSentenceIdx) || 0));
    const clampedNextRender = Math.max(0, Math.min(pendingSteps.length, Number(startNextRenderIdx) || 0));

    const playback = {
      token,
      playId,
      speechText: fullText,
      sentences,
      pendingSteps: Array.isArray(pendingSteps) ? pendingSteps.slice() : [],
      currentIdx: clampedStartSentence,
      nextRenderIdx: clampedNextRender,
      isPaused: Boolean(startPaused),
      done: false,
      quizPayload,
      isSolved: Boolean(isSolved),
      transcriptEntryId: transcriptEntryId || (playbackMeta && playbackMeta.transcriptEntryId) || '',
      playbackMeta: playbackMeta || null,
      onComplete: typeof onComplete === 'function' ? onComplete : null,
      resume: null
    };
    H.state.v1LecturePlayback = playback;

    const finishLecture = () => {
      playback.done = true;
      if (isV1TranscriptOpen()) {
        renderV1TranscriptList({ autoScroll: false });
      }
      if (typeof playback.onComplete === 'function') {
        playback.onComplete();
        return;
      }
      const curQ = getV1Question();
      const fast = isV1FastMode();
      if (curQ && Array.isArray(H.state.v1QuestionQueue) && H.state.v1QuestionQueue.length > 1) {
        markQuestionExplainedInQueue(curQ.id);
      }
      if (isSolved || fast) {
        if (curQ) {
          const modeKey = fast ? 'fast' : 'deep';
          const mState = getV1ModeState(curQ, modeKey);
          mState.isSolved = Boolean(isSolved);
          getV1QuestionSession(curQ).solvedByMode[modeKey] = Boolean(isSolved);
        }
        hideV1QuizCard();
        setV1TutorState('finished');
        syncCompletionBarUi(Boolean(isSolved && !fast));
        if (fast) showV1FastQuickBar(H.state.v1FastQuickChips);
        if (curQ) saveModeSnapshot(curQ, fast ? 'fast' : 'deep');
        return;
      }
      syncCompletionBarUi(false);
      setV1TutorState('listening');
      if (quizPayload && quizPayload.question && Array.isArray(quizPayload.options) && quizPayload.options.length) {
        showV1QuizCard(quizPayload);
      }
      if (curQ) {
        saveModeSnapshot(curQ, 'deep');
      }
    };

    const renderStepSafely = (stepObj, stepIdx) => {
      try {
        return renderChalkStepHtml(stepObj, stepIdx, { pendingAnnot: true });
      } catch (err) {
        const plain = typeof H.stripChalkMarkup === 'function'
          ? H.stripChalkMarkup((stepObj && stepObj.text) || '')
          : String((stepObj && stepObj.text) || '');
        if (!plain) return '';
        return `<div class="chalk-line chalk-bullet"><span class="chalk-plain-dot" aria-hidden="true">•</span><div class="chalk-step-body"><span>${H.escapeHtml(plain)}</span></div></div>`;
      }
    };

    if (!sentences.length) {
      headerEls.forEach(el => H.triggerChalkAnnotationsInEl(el));
      for (let i = playback.nextRenderIdx; i < pendingSteps.length; i++) {
        playback.nextRenderIdx = i + 1;
        if (!list) continue;
        const html = renderStepSafely(pendingSteps[i], i);
        if (html) {
          list.insertAdjacentHTML('beforeend', html);
          H.triggerChalkAnnotationsInEl(list.lastElementChild);
        }
      }
      if (startPaused) {
        playback.resume = () => {
          if (playback.done || H.state.v1SessionToken !== token || H.state.currentView !== '1v1-class') return;
          playback.isPaused = false;
          playback.playId = ++H.state.v1LecturePlayId;
          finishLecture();
        };
        return;
      }
      const fallbackTid = setTimeout(() => {
        if (H.state.v1LecturePlayId !== playback.playId || H.state.v1SessionToken !== token || H.state.currentView !== '1v1-class') return;
        finishLecture();
      }, 700);
      H.state.v1StepTimers.push(fallbackTid);
      return;
    }

    let headerFlushed = clampedStartSentence > 0;
    const flushHeaderBeat = () => {
      if (headerFlushed) return;
      headerFlushed = true;
      headerEls.forEach((el, idx) => {
        const tid = setTimeout(() => {
          if (H.state.v1LecturePlayId !== playback.playId || H.state.v1SessionToken !== token) return;
          H.triggerChalkAnnotationsInEl(el);
        }, 200 + idx * 420);
        H.state.v1StepTimers.push(tid);
      });
    };

    const appendUpTo = (targetIdx) => {
      const cap = Math.min(pendingSteps.length - 1, targetIdx);
      while (playback.nextRenderIdx <= cap) {
        const idxToDraw = playback.nextRenderIdx++;
        const step = pendingSteps[idxToDraw];
        if (!step || !list) continue;
        const html = renderStepSafely(step, idxToDraw);
        if (!html) continue;
        list.insertAdjacentHTML('beforeend', html);
        const addedEl = list.lastElementChild;
        if (surface) surface.scrollTop = surface.scrollHeight;
        const drawTid = setTimeout(() => {
          if (H.state.v1LecturePlayId !== playback.playId || H.state.v1SessionToken !== token) return;
          H.triggerChalkAnnotationsInEl(addedEl);
        }, 200);
        H.state.v1StepTimers.push(drawTid);
      }
    };

    const flushStepsForBeat = (beatIdx) => {
      // 合并覆盖当前及之前尚未落板的步骤（断点续播时既不漏写，也绝不重复写入）
      let maxDueIdx = -1;
      for (let b = 0; b <= beatIdx; b++) {
        const batch = stepSchedule.get(b);
        if (!batch || !batch.length) continue;
        batch.forEach((entry) => {
          if (entry.idx > maxDueIdx) maxDueIdx = entry.idx;
        });
      }
      if (maxDueIdx < playback.nextRenderIdx) return;
      const dueIndices = [];
      for (let idx = playback.nextRenderIdx; idx <= maxDueIdx; idx++) {
        dueIndices.push(idx);
      }
      dueIndices.forEach((stepIdx, offsetIdx) => {
        const tid = setTimeout(() => {
          if (H.state.v1LecturePlayId !== playback.playId || H.state.v1SessionToken !== token || !list) return;
          appendUpTo(stepIdx);
        }, offsetIdx * 220);
        H.state.v1StepTimers.push(tid);
      });
    };

    const runSentence = (idx) => {
      if (H.state.v1LecturePlayId !== playback.playId || H.state.v1SessionToken !== token || H.state.currentView !== '1v1-class' || playback.isPaused) {
        return;
      }
      playback.currentIdx = idx;
      if (idx >= sentences.length) {
        appendUpTo(pendingSteps.length - 1);
        const endTid = setTimeout(() => {
          if (H.state.v1LecturePlayId !== playback.playId || H.state.v1SessionToken !== token || H.state.currentView !== '1v1-class' || playback.isPaused) return;
          finishLecture();
        }, 240);
        H.state.v1StepTimers.push(endTid);
        return;
      }

      const curSentence = sentences[idx];
      H.setSingleSubtitleSentence(curSentence);
      if (isV1TranscriptOpen()) {
        renderV1TranscriptList({ autoScroll: true });
      }

      if (idx === 0 && hasHeader) {
        flushHeaderBeat();
      }
      flushStepsForBeat(idx);

      const voiceOpts = {
        rate: gp.ttsRate || 1.0,
        rateStr: gp.ttsRateStr || '+2%',
        pitchStr: gp.ttsPitchStr || '+2Hz'
      };
      const perCharMs = gp.isHighSchool ? 118 : (gp.isSenior ? 130 : 148);
      H.speakText(curSentence, {
        ...voiceOpts,
        mutedDelay: Math.min(2600, Math.max(1200, curSentence.length * perCharMs)),
        onEnd: () => {
          if (H.state.v1LecturePlayId !== playback.playId || H.state.v1SessionToken !== token || playback.isPaused) return;
          const gapTid = setTimeout(() => runSentence(idx + 1), gp.sentenceGapMs || 150);
          H.state.v1StepTimers.push(gapTid);
        }
      });
      if (idx + 1 < sentences.length && window.TeacherVoice && typeof window.TeacherVoice.preload === 'function') {
        const preloadTid = setTimeout(() => {
          if (H.state.v1LecturePlayId !== playback.playId || H.state.v1SessionToken !== token || playback.isPaused) return;
          window.TeacherVoice.preload(sentences[idx + 1], voiceOpts);
        }, 160);
        H.state.v1StepTimers.push(preloadTid);
      }
    };

    playback.resume = () => {
      if (playback.done || H.state.v1SessionToken !== token || H.state.currentView !== '1v1-class') return;
      playback.isPaused = false;
      playback.playId = ++H.state.v1LecturePlayId;
      runSentence(playback.currentIdx);
    };

    if (!startPaused) {
      runSentence(clampedStartSentence);
    }
  }

  /* ==================== 多段剧本编排与「阶段暂停 · 点击继续」引擎 ==================== */
  function buildPacePayload(q, cursorOverride) {
    const session = getV1QuestionSession(q);
    const modeState = getV1ModeState(q, getV1ExplainMode());
    const cursor = cursorOverride !== undefined ? cursorOverride : H.state.v1SegmentCursor;
    const hasRemainingLocal = Boolean(cursor && Array.isArray(cursor.segments) && cursor.nextIndex < cursor.segments.length);
    const hasSavedMain = Boolean(cursor && cursor.savedMainSegments && Array.isArray(cursor.savedMainSegments.segments) && cursor.savedMainSegments.nextIndex < cursor.savedMainSegments.segments.length);
    return {
      quizzesAsked: Number(modeState.quizzesAsked) || 0,
      quizBudget: Number(session.quizBudget) || 1,
      wrongStreak: Number(modeState.wrongStreak) || 0,
      difficulty: session.difficulty || '',
      currentSegmentIndex: cursor ? (Number(cursor.currentIndex) || 0) : 0,
      currentSegmentTitle: (cursor && cursor.currentSegment && cursor.currentSegment.title) || '',
      hasRemainingSegments: hasRemainingLocal || hasSavedMain
    };
  }

  function createSegmentCompleteHandler(meta, token) {
    return () => {
      if (H.state.v1SessionToken !== token || H.state.currentView !== '1v1-class') return;
      const curQ = getV1Question();
      if (!curQ || !meta) return;
      const isFast = Boolean(meta.isFast);
      const isSolved = Boolean(meta.isSolved);
      const segList = Array.isArray(meta.segList) ? meta.segList : [];
      const startIndex = Math.max(0, Number(meta.startIndex) || 0);
      const seg = segList[startIndex] || meta.currentSegment || {};
      const isLastSeg = startIndex >= segList.length - 1;
      const segAction = meta.segAction || (isFast ? 'complete' : (isLastSeg && isSolved ? 'complete' : 'pause'));
      const quizPayload = meta.quizPayload || null;
      const quickFollowUps = Array.isArray(meta.quickFollowUps) ? meta.quickFollowUps : [];
      const savedMainSegments = meta.savedMainSegments || null;
      const modeKey = isFast ? 'fast' : 'deep';
      const session = getV1QuestionSession(curQ);
      const modeState = getV1ModeState(curQ, modeKey);
      const gp = getCurrentGradeProfile();

      if (Array.isArray(H.state.v1QuestionQueue) && H.state.v1QuestionQueue.length > 1) {
        markQuestionExplainedInQueue(curQ.id);
      }

      if (isFast || segAction === 'complete' || (isSolved && isLastSeg)) {
        H.state.v1SegmentCursor = null;
        modeState.isSolved = Boolean(isSolved);
        session.solvedByMode[modeKey] = Boolean(isSolved);
        hideV1QuizCard();
        hideV1CheckpointBar();
        setV1TutorState('finished');
        syncCompletionBarUi(Boolean(isSolved && !isFast));
        if (isFast) {
          showV1FastQuickBar(quickFollowUps);
        }
        saveModeSnapshot(curQ, modeKey);
        return;
      }

      if (segAction === 'pause' || (!quizPayload && !isLastSeg)) {
        // 阶段暂停：一直静待学生，绝不自动倒计时跳过
        clearV1ListenTimers();
        modeState.pausesUsed = (modeState.pausesUsed || 0) + 1;

        hideV1QuizCard();
        syncCompletionBarUi(false);
        setV1TutorState('checkpoint');
        showV1CheckpointBar();
        saveModeSnapshot(curQ, 'deep');
        return;
      }

      // 精准弹窗选择题
      modeState.quizzesAsked = (modeState.quizzesAsked || 0) + 1;
      H.state.v1SegmentCursor = null;
      syncCompletionBarUi(false);
      setV1TutorState('listening');
      if (quizPayload) {
        showV1QuizCard(quizPayload);
      }
      saveModeSnapshot(curQ, 'deep');
    };
  }

  function playV1SegmentsQueue({
    q,
    segments,
    startIndex = 0,
    headerEls = [],
    isFirstRender = false,
    token,
    isFast = false,
    isSolved = false,
    quickFollowUps = [],
    savedMainSegments = null
  }) {
    const list = H.$('chalk-steps-list');
    const segList = Array.isArray(segments) ? segments : [];
    const seg = segList[startIndex];
    if (!q || !seg) return;

    const isLastSeg = startIndex >= segList.length - 1;
    const segAction = isFast
      ? 'complete'
      : (isLastSeg && isSolved ? 'complete' : (seg.endAction || (isLastSeg ? 'complete' : 'pause')));

    const segSpeech = isFast ? sanitizeFastSpeechReply(seg.speech || '') : String(seg.speech || '').trim();
    const segStepsRaw = Array.isArray(seg.chalkSteps) ? seg.chalkSteps.slice() : [];
    const segQuizRaw = segAction === 'quiz' ? seg.quiz : null;

    let transcriptEntryId = '';
    if (segSpeech) {
      recordV1SessionTurn(q, 'teacher', segSpeech, isFast ? 'fast' : 'deep', segAction === 'complete' ? 'mastered' : 'guide');
      const trEntry = appendV1TranscriptEntry(q, 'teacher', segSpeech, isFast ? 'fast' : 'deep');
      transcriptEntryId = trEntry ? trEntry.id : '';
    }

    const dynamicSteps = enrichChalkSteps(q, segStepsRaw, {
      isInitial: Boolean(isFirstRender && startIndex === 0),
      fastMode: isFast,
      existingDom: list,
      suppressAutoDiagram: segAction === 'quiz'
    });

    const quizPayload = (segAction === 'quiz' && segQuizRaw && segQuizRaw.question)
      ? resolveQuizCardPayload(
          q,
          { questionOptions: segQuizRaw.options, correctOption: segQuizRaw.correctOption },
          segQuizRaw.question,
          Boolean(isFirstRender && startIndex === 0)
        )
      : null;

    hideV1CheckpointBar();
    hideV1FastQuickBar();
    setV1TutorState('explaining');

    // 保存当前播放游标，方便学生中途插话打断或切换模式时保留剩余主线段
    H.state.v1SegmentCursor = {
      qId: q.id,
      segments: segList,
      currentIndex: startIndex,
      nextIndex: startIndex + 1,
      currentSegment: seg,
      token,
      isSolved: Boolean(isSolved),
      savedMainSegments: savedMainSegments || null
    };

    const playbackMeta = {
      qId: q.id,
      segList,
      startIndex,
      currentSegment: seg,
      isFast: Boolean(isFast),
      isSolved: Boolean(isSolved),
      segAction,
      quizPayload,
      transcriptEntryId,
      quickFollowUps: Array.isArray(quickFollowUps) ? quickFollowUps.slice() : [],
      savedMainSegments: savedMainSegments || null
    };

    playSynchronizedChalkLecture({
      headerEls: startIndex === 0 ? headerEls : [],
      pendingSteps: dynamicSteps,
      speechText: segSpeech,
      token,
      quizPayload,
      isSolved: Boolean(isSolved && isLastSeg),
      transcriptEntryId,
      playbackMeta,
      onComplete: createSegmentCompleteHandler(playbackMeta, token)
    });
  }

  function continueV1Checkpoint() {
    if (H.state.v1State === 'thinking' || H.state.v1HoldingTalk) return;
    const q = getV1Question();
    const cursor = H.state.v1SegmentCursor;
    if (!q) return;

    hideV1CheckpointBar();
    const token = H.state.v1SessionToken;

    // 1. 0ms 本地续播当前剧本下一段（0 次 ACP 请求）
    if (cursor && Array.isArray(cursor.segments) && cursor.nextIndex < cursor.segments.length) {
      playV1SegmentsQueue({
        q,
        segments: cursor.segments,
        startIndex: cursor.nextIndex,
        headerEls: [],
        isFirstRender: false,
        token,
        isFast: false,
        isSolved: cursor.isSolved,
        savedMainSegments: cursor.savedMainSegments
      });
      return;
    }

    // 2. 0ms 本地回到被打断/细讲前的原主线剩余段落（0 次 ACP 请求）
    if (cursor && cursor.savedMainSegments && Array.isArray(cursor.savedMainSegments.segments) && cursor.savedMainSegments.nextIndex < cursor.savedMainSegments.segments.length) {
      const main = cursor.savedMainSegments;
      playV1SegmentsQueue({
        q,
        segments: main.segments,
        startIndex: main.nextIndex,
        headerEls: [],
        isFirstRender: false,
        token,
        isFast: false,
        isSolved: Boolean(main.isSolved),
        savedMainSegments: null
      });
      return;
    }

    // 3. 无剩余本地预规划段落时，向 AI 发起续讲请求
    runV1AiEvaluation({
      mode: 'v1_answer',
      question: q,
      studentReply: '我看明白了，请继续下一步',
      thinkingSubtitle: '正在推进下一步讲解...'
    });
  }

  function requestV1StepDetail() {
    if (H.state.v1State === 'thinking' || H.state.v1HoldingTalk) return;
    const q = getV1Question();
    if (!q) return;
    const cursor = H.state.v1SegmentCursor;
    const preservedMain = (cursor && Array.isArray(cursor.segments) && cursor.nextIndex < cursor.segments.length)
      ? { segments: cursor.segments, nextIndex: cursor.nextIndex, isSolved: cursor.isSolved }
      : (cursor && cursor.savedMainSegments ? cursor.savedMainSegments : null);
    const curTitle = (cursor && cursor.currentSegment && cursor.currentSegment.title) || '刚才这一步';
    hideV1CheckpointBar();
    runV1AiEvaluation({
      mode: 'v1_step_confused',
      question: q,
      studentReply: `刚才「${curTitle}」没太看懂，请细讲一下这一步`,
      thinkingSubtitle: `正在把「${curTitle}」拆细讲清楚...`,
      savedMainSegments: preservedMain,
      cursorSnapshot: cursor
    });
  }

  function triggerV1FastQuickFollowUp(chipText) {
    const clean = String(chipText || '').trim();
    if (!clean || H.state.v1State === 'thinking') return;
    if (/考考我|检验|巩固题/.test(clean)) {
      switchV1ExplainMode('deep');
      return;
    }
    hideV1FastQuickBar();
    submitV1StudentAnswer(clean, { sourceLabel: '快捷追问' });
  }

  /* ==================== 多轮会话记忆、快照与收束闭环辅助 ==================== */
  function getV1SessionKey(q) {
    if (q && q.id) return String(q.id);
    if (q && q.label) return `lbl_${String(q.label).slice(0, 32)}`;
    return 'free';
  }

  function createEmptyModeTrack(baseConv, modeKey) {
    return {
      mode: modeKey,
      convKey: `${baseConv}_${modeKey}`,
      history: [],
      transcriptLog: [],
      turnCount: 0,
      quizzesAsked: 0,
      pausesUsed: 0,
      wrongStreak: 0,
      isSolved: false,
      snapshot: null
    };
  }

  function getV1QuestionSession(q) {
    if (!H.state.v1QuestionSessions || typeof H.state.v1QuestionSessions !== 'object') {
      H.state.v1QuestionSessions = {};
    }
    const key = getV1SessionKey(q);
    if (!H.state.v1QuestionSessions[key]) {
      const gp = getCurrentGradeProfile();
      const quotas = gp.estimateQuotas(q);
      const baseConv = `hw_v1_${key}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      H.state.v1QuestionSessions[key] = {
        id: key,
        convKey: baseConv,
        lastActiveMode: 'deep',
        difficulty: quotas.difficulty || '',
        quizBudget: quotas.quizBudget,
        cropUrl: '',
        modes: {
          deep: createEmptyModeTrack(baseConv, 'deep'),
          fast: createEmptyModeTrack(baseConv, 'fast')
        },
        solvedByMode: { deep: false, fast: false },
        snapshots: { deep: null, fast: null }
      };
    }
    return H.state.v1QuestionSessions[key];
  }

  function getV1ModeState(q, mode) {
    const targetMode = mode === 'fast' ? 'fast' : 'deep';
    const session = getV1QuestionSession(q);
    if (!session.modes) {
      session.modes = {
        deep: createEmptyModeTrack(session.convKey || 'hw_v1', 'deep'),
        fast: createEmptyModeTrack(session.convKey || 'hw_v1', 'fast')
      };
    }
    if (!session.modes[targetMode]) {
      session.modes[targetMode] = createEmptyModeTrack(session.convKey || 'hw_v1', targetMode);
    }
    return session.modes[targetMode];
  }

  function syncSessionQuotasFromAiRes(q, aiRes) {
    if (!q || !aiRes) return;
    const session = getV1QuestionSession(q);
    if (aiRes.difficulty) {
      session.difficulty = String(aiRes.difficulty).trim();
    } else if (aiRes.quotas && aiRes.quotas.difficulty) {
      session.difficulty = String(aiRes.quotas.difficulty).trim();
    }
    if (aiRes.quotas && Number.isFinite(Number(aiRes.quotas.quizBudget)) && Number(aiRes.quotas.quizBudget) >= 1) {
      session.quizBudget = Math.max(1, Number(aiRes.quotas.quizBudget));
    }
  }

  function recordV1SessionTurn(q, role, text, mode, stage) {
    const clean = String(text || '').trim();
    if (!q || !clean) return null;
    const targetMode = mode === 'fast' ? 'fast' : (mode === 'deep' ? 'deep' : getV1ExplainMode());
    const modeState = getV1ModeState(q, targetMode);
    modeState.history.push({
      role: role === 'student' ? 'student' : 'teacher',
      mode: targetMode,
      text: clean.slice(0, 180),
      stage: stage || ''
    });
    if (modeState.history.length > 12) {
      modeState.history = modeState.history.slice(-12);
    }
    if (role === 'student') {
      modeState.turnCount += 1;
    }
    return modeState;
  }

  /* ==================== 图5风格：全量实时字幕列表与返回继续听 ==================== */
  function ensureTranscriptLog(modeState) {
    if (!modeState) return [];
    if (!Array.isArray(modeState.transcriptLog)) {
      modeState.transcriptLog = [];
    }
    return modeState.transcriptLog;
  }

  function isV1TranscriptOpen() {
    const overlay = H.$('v1-transcript-overlay');
    return Boolean(overlay && overlay.classList && overlay.classList.contains('open'));
  }

  function getLastTeacherTranscriptId(q, mode) {
    if (!q) return '';
    const list = ensureTranscriptLog(getV1ModeState(q, mode || getV1ExplainMode()));
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i] && list[i].role === 'teacher' && list[i].id) {
        return list[i].id;
      }
    }
    return '';
  }

  function appendV1TranscriptEntry(q, role, text, mode) {
    const clean = String(text || '').trim();
    if (!q || !clean) return null;
    if (role === 'student' && clean === '我看明白了，请继续下一步') return null;
    const targetMode = mode === 'fast' ? 'fast' : (mode === 'deep' ? 'deep' : getV1ExplainMode());
    const logList = ensureTranscriptLog(getV1ModeState(q, targetMode));
    const entry = {
      id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      role: role === 'student' ? 'student' : 'teacher',
      text: clean,
      sentences: role === 'student'
        ? [clean]
        : (typeof H.splitSpeechToSingleSentences === 'function' ? H.splitSpeechToSingleSentences(clean) : [clean])
    };
    logList.push(entry);
    if (logList.length > 80) {
      logList.splice(0, logList.length - 80);
    }
    if (isV1TranscriptOpen()) {
      renderV1TranscriptList({ autoScroll: true });
    }
    return entry;
  }

  function renderV1TranscriptList({ autoScroll = false } = {}) {
    const listEl = H.$('v1-transcript-list');
    const scrollEl = H.$('v1-transcript-scroll');
    if (!listEl) return;

    const q = getV1Question();
    const mode = getV1ExplainMode();
    let entries = q ? ensureTranscriptLog(getV1ModeState(q, mode)).slice() : [];
    if (!entries.length) {
      const subText = String(H.state.v1LastLectureText || (H.$('v1-subtitle-box') && H.$('v1-subtitle-box').textContent) || '').trim();
      if (subText) {
        entries = [{
          id: 'tr_fallback',
          role: 'teacher',
          text: subText,
          sentences: typeof H.splitSpeechToSingleSentences === 'function' ? H.splitSpeechToSingleSentences(subText) : [subText]
        }];
      }
    }

    const pb = H.state.v1LecturePlayback;
    const activeEntryId = (pb && !pb.done && pb.transcriptEntryId) ? pb.transcriptEntryId : '';
    const activeIdx = (pb && !pb.done && Number.isInteger(pb.currentIdx)) ? pb.currentIdx : -1;

    listEl.innerHTML = entries.map((entry) => {
      if (!entry || !entry.text) return '';
      if (entry.role === 'student') {
        return `<div class="v1-transcript-student-note">我：${H.escapeHtml(entry.text)}</div>`;
      }
      const sents = Array.isArray(entry.sentences) && entry.sentences.length ? entry.sentences : [entry.text];
      const isActiveEntry = Boolean(activeEntryId && entry.id === activeEntryId);
      const sentHtml = sents.map((s, sIdx) => {
        let cls = 'v1-transcript-sent';
        if (isActiveEntry && activeIdx >= 0) {
          if (sIdx === activeIdx) cls += ' is-current';
          else if (sIdx > activeIdx) cls += ' is-upcoming';
        }
        return `<span class="${cls}">${H.escapeHtml(s)}</span>`;
      }).join(' ');
      return `<div class="v1-transcript-para" data-transcript-id="${H.escapeHtml(entry.id || '')}">${sentHtml}</div>`;
    }).join('');

    if (autoScroll && scrollEl) {
      const curEl = listEl.querySelector ? listEl.querySelector('.v1-transcript-sent.is-current') : null;
      if (curEl && typeof curEl.scrollIntoView === 'function') {
        curEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
      } else {
        scrollEl.scrollTop = scrollEl.scrollHeight || 0;
      }
    }
  }

  function openV1TranscriptModal() {
    const subBox = H.$('v1-subtitle-box');
    const overlay = H.$('v1-transcript-overlay');
    if (!overlay || !subBox) return;
    if ((subBox.classList && subBox.classList.contains('is-hidden')) || !String(subBox.textContent || '').trim()) {
      return;
    }
    renderV1TranscriptList({ autoScroll: true });
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    setTimeout(() => {
      const scrollEl = H.$('v1-transcript-scroll');
      const listEl = H.$('v1-transcript-list');
      if (!scrollEl || !listEl) return;
      const curEl = listEl.querySelector ? listEl.querySelector('.v1-transcript-sent.is-current') : null;
      if (curEl && typeof curEl.scrollIntoView === 'function') {
        curEl.scrollIntoView({ block: 'center', behavior: 'auto' });
      } else {
        scrollEl.scrollTop = scrollEl.scrollHeight || 0;
      }
    }, 24);
  }

  function closeV1TranscriptModal() {
    const overlay = H.$('v1-transcript-overlay');
    if (!overlay) return;
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
  }

  function getBoardSummaryText() {
    const list = H.$('chalk-steps-list');
    if (!list) return '';
    const texts = Array.from(list.children)
      .map((el) => (el && el.textContent ? String(el.textContent).replace(/\s+/g, ' ').trim() : ''))
      .filter(Boolean);
    return texts.slice(-6).join(' | ').slice(0, 280);
  }

  function syncCompletionBarUi() {
    const bar = H.$('chalk-completion-bar');
    if (bar) bar.style.display = 'none';
  }

  function saveModeSnapshot(q, mode) {
    if (!q) return;
    const list = H.$('chalk-steps-list');
    const targetMode = mode === 'fast' ? 'fast' : 'deep';
    const session = getV1QuestionSession(q);
    const modeState = getV1ModeState(q, targetMode);
    const pb = H.state.v1LecturePlayback;
    const hasBoardDom = Boolean(list && list.children && list.children.length > 0);
    const hasLivePlayback = Boolean(pb && !pb.done && pb.speechText);
    const hasCursorOrQuiz = Boolean(
      (targetMode === 'deep' && H.state.v1SegmentCursor && H.state.v1SegmentCursor.qId === q.id)
      || H.state.v1ActiveQuiz
    );

    // 若刚点进某模式仍在「老师思考中」且尚未输出任何内容，不写入无效空快照，确保下次切回来重新正常开讲
    if (H.state.v1State === 'thinking') {
      if (modeState.snapshot) return;
      if (!hasBoardDom && !hasLivePlayback) return;
    }
    if (!hasBoardDom && !hasLivePlayback && !hasCursorOrQuiz) return;

    const qTypeEl = H.$('chalk-question-type-text');
    const subEl = H.$('v1-subtitle-box');
    const currentSubText = (subEl && subEl.textContent) ? String(subEl.textContent).trim() : '';
    const snap = {
      stepsHtml: list ? list.innerHTML : '',
      lastSubtitle: currentSubText || H.state.v1LastLectureText || '',
      fullLectureText: H.state.v1LastLectureText || currentSubText || '',
      tutorState: H.state.v1State === 'thinking'
        ? (targetMode === 'fast' ? 'finished' : 'listening')
        : (H.state.v1State || (targetMode === 'fast' ? 'finished' : 'listening')),
      quizPayload: H.state.v1ActiveQuiz ? Object.assign({}, H.state.v1ActiveQuiz) : null,
      segmentCursor: (targetMode === 'deep' && H.state.v1SegmentCursor && H.state.v1SegmentCursor.qId === q.id)
        ? Object.assign({}, H.state.v1SegmentCursor)
        : null,
      fastQuickChips: targetMode === 'fast' && Array.isArray(H.state.v1FastQuickChips) ? H.state.v1FastQuickChips.slice() : [],
      isSolved: Boolean(modeState.isSolved),
      qTypeText: qTypeEl ? qTypeEl.textContent : '',
      pendingPlayback: hasLivePlayback
        ? {
            speechText: pb.speechText,
            pendingSteps: Array.isArray(pb.pendingSteps) ? pb.pendingSteps.slice() : [],
            currentIdx: Number(pb.currentIdx) || 0,
            nextRenderIdx: Number(pb.nextRenderIdx) || 0,
            quizPayload: pb.quizPayload ? Object.assign({}, pb.quizPayload) : null,
            isSolved: Boolean(pb.isSolved),
            transcriptEntryId: pb.transcriptEntryId || '',
            playbackMeta: pb.playbackMeta ? Object.assign({}, pb.playbackMeta) : null
          }
        : null
    };
    modeState.snapshot = snap;
    session.snapshots[targetMode] = snap;
  }

  function restoreModeSnapshot(q, targetMode, tokenOverride) {
    const mode = targetMode === 'fast' ? 'fast' : 'deep';
    const list = H.$('chalk-steps-list');
    if (!q || !list) return false;
    const modeState = getV1ModeState(q, mode);
    const snap = modeState.snapshot;
    if (!snap) {
      return false;
    }

    const activeToken = tokenOverride || H.state.v1SessionToken;
    H.state.v1ConvKey = modeState.convKey;
    if (snap.qTypeText) setV1QuestionType(snap.qTypeText);
    list.innerHTML = snap.stepsHtml || '';
    Array.from(list.children).forEach((el) => {
      if (el && el.querySelector && el.querySelector('.chalk-annot-pending') && typeof H.triggerChalkAnnotationsInEl === 'function') {
        H.triggerChalkAnnotationsInEl(el);
      }
    });
    H.state.v1LastLectureText = snap.fullLectureText || snap.lastSubtitle || '';
    if (snap.lastSubtitle) H.setSingleSubtitleSentence(snap.lastSubtitle);
    H.state.v1FastQuickChips = mode === 'fast' && Array.isArray(snap.fastQuickChips) ? snap.fastQuickChips.slice() : [];
    H.state.v1SegmentCursor = (mode === 'deep' && snap.segmentCursor)
      ? Object.assign({}, snap.segmentCursor, { token: activeToken })
      : null;

    // 1. 若上次切走时该模式正播报到一半（explaining 或手动 paused），精准从断点句子与待落板步骤无缝续播！
    if (snap.pendingPlayback && snap.pendingPlayback.speechText) {
      const pb = snap.pendingPlayback;
      const shouldStayPaused = snap.tutorState === 'paused';
      const rebuiltOnComplete = pb.playbackMeta
        ? createSegmentCompleteHandler(pb.playbackMeta, activeToken)
        : null;
      hideV1QuizCard();
      hideV1CheckpointBar();
      hideV1FastQuickBar();
      syncCompletionBarUi(false);
      setV1TutorState(shouldStayPaused ? 'paused' : 'explaining');
      playSynchronizedChalkLecture({
        headerEls: [],
        pendingSteps: pb.pendingSteps || [],
        speechText: pb.speechText,
        startSentenceIdx: pb.currentIdx,
        startNextRenderIdx: pb.nextRenderIdx,
        startPaused: shouldStayPaused,
        token: activeToken,
        quizPayload: pb.quizPayload || null,
        isSolved: Boolean(pb.isSolved),
        transcriptEntryId: pb.transcriptEntryId || '',
        playbackMeta: pb.playbackMeta || null,
        onComplete: rebuiltOnComplete
      });
      const surface = H.$('main-chalkboard-surface');
      if (surface) surface.scrollTop = surface.scrollHeight;
      return true;
    }

    // 2. 已播完当前段的静止态恢复（checkpoint / listening / finished / paused）
    H.state.v1LecturePlayback = {
      token: activeToken,
      playId: ++H.state.v1LecturePlayId,
      speechText: snap.fullLectureText || snap.lastSubtitle || '',
      sentences: [],
      pendingSteps: [],
      currentIdx: 0,
      nextRenderIdx: 0,
      isPaused: false,
      done: true,
      quizPayload: snap.quizPayload || null,
      isSolved: Boolean(snap.isSolved),
      playbackMeta: null,
      resume: null
    };
    const nextState = (snap.isSolved || mode === 'fast')
      ? 'finished'
      : (snap.tutorState === 'checkpoint' && H.state.v1SegmentCursor
          ? 'checkpoint'
          : (snap.tutorState === 'paused' ? 'paused' : (snap.tutorState || 'listening')));
    setV1TutorState(nextState);

    if (mode === 'fast') {
      hideV1QuizCard();
      hideV1CheckpointBar();
      showV1FastQuickBar(snap.fastQuickChips);
    } else if (nextState === 'checkpoint' && H.state.v1SegmentCursor) {
      hideV1QuizCard();
      showV1CheckpointBar();
    } else if (!snap.isSolved && snap.quizPayload && snap.quizPayload.question && Array.isArray(snap.quizPayload.options) && snap.quizPayload.options.length) {
      hideV1CheckpointBar();
      showV1QuizCard(snap.quizPayload);
    } else {
      hideV1QuizCard();
      hideV1CheckpointBar();
    }
    syncCompletionBarUi(Boolean(snap.isSolved && mode === 'deep'));
    const surface = H.$('main-chalkboard-surface');
    if (surface) surface.scrollTop = surface.scrollHeight;
    return true;
  }

  /* ==================== 进入课堂 & 模式切换 ==================== */
  function buildFreshV1ConvKey(q) {
    return getV1ModeState(q, getV1ExplainMode()).convKey;
  }

  function createV1InitRequest(q, token, cropImg) {
    const fast = isV1FastMode();
    const modeKey = fast ? 'fast' : 'deep';
    const session = getV1QuestionSession(q);
    const modeState = getV1ModeState(q, modeKey);
    const convKey = modeState.convKey;
    H.state.v1ConvKey = convKey;
    session.lastActiveMode = modeKey;
    const needsVisionCrop = Boolean(q && (q.isImageQa || String(q.id || '').startsWith('custom_')));
    return (async () => {
      let cropUrl = H.state.v1QuestionCrop || session.cropUrl || '';
      if (!cropUrl && H.state.sample && H.state.sample.pageDataUrl && q.box) {
        try {
          cropUrl = await window.HomeworkEngine.cropImageRegion(H.state.sample.pageDataUrl, q.box);
        } catch (e) {}
      }
      if (cropUrl) {
        session.cropUrl = cropUrl;
      }
      if (H.state.v1SessionToken === token && cropUrl && cropImg) {
        cropImg.src = cropUrl;
        H.state.v1QuestionCrop = cropUrl;
      }
      if (!window.HomeworkEngine || typeof window.HomeworkEngine.generateHomeworkStepFeedback !== 'function') {
        return null;
      }
      return window.HomeworkEngine.generateHomeworkStepFeedback({
        mode: fast ? 'fast_explain' : 'explain',
        sceneType: inferCurrentSceneType(q),
        question: q,
        circledRegion: (needsVisionCrop && cropUrl)
          ? { isQuestionCrop: true, hintLabel: q.label, cropDataUrl: cropUrl }
          : null,
        conversationKey: convKey,
        history: modeState.history,
        boardSummary: '',
        turnCount: modeState.turnCount,
        paceState: buildPacePayload(q, null),
        timeoutMs: needsVisionCrop ? 25000 : 12000
      });
    })();
  }

  let recBatchOffset = 0;

  function renderV1RecommendationCards(opts = {}) {
    const track = H.$('chalk-rec-track');
    if (!track) return;
    if (opts.reset) recBatchOffset = 0;
    else if (opts.nextBatch) recBatchOffset += 1;

    const engine = global.__HwDataCtx && typeof global.__HwDataCtx.getV1Recommendations === 'function'
      ? global.__HwDataCtx.getV1Recommendations
      : null;
    if (!engine) return;

    const data = engine({ batchOffset: recBatchOffset });
    const cards = (data && Array.isArray(data.cards)) ? data.cards : [];
    track.innerHTML = cards.map((card) => `
      <button
        type="button"
        class="chalk-rec-card"
        style="--rec-tint:${card.topTint};--rec-accent:${card.accent};--rec-tag-bg:${card.tagBg};"
        data-rec-question="${H.escapeHtml(card.question)}"
        data-rec-qtype="${H.escapeHtml(card.questionType || '')}"
        data-rec-subject="${H.escapeHtml(card.subject || '')}"
      >
        <div class="chalk-rec-card-top">
          <span class="chalk-rec-icon" aria-hidden="true">${card.iconSvg || ''}</span>
          ${card.reasonTag ? `<span class="chalk-rec-reason">${H.escapeHtml(card.reasonTag)}</span>` : ''}
        </div>
        <div class="chalk-rec-question">${H.escapeHtml(card.question)}</div>
        <div class="chalk-rec-card-foot">
          <span class="chalk-rec-subject">${H.escapeHtml(card.subject)}</span>
          <span class="chalk-rec-arrow" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </span>
        </div>
      </button>
    `).join('');
  }

  function getQueueLabel(q, idx) {
    const raw = String((q && (q.label || q.studentAnswer)) || '').replace(/\s+/g, ' ').trim();
    if (!raw || /^第\s*\d+\s*题作答区域$/.test(raw)) {
      return `第 ${idx + 1} 题`;
    }
    return raw.length > 14 ? `${idx + 1}. ${raw.slice(0, 13).trim()}…` : `${idx + 1}. ${raw}`;
  }

  function markQuestionExplainedInQueue(qId) {
    if (!qId) return;
    if (!Array.isArray(H.state.v1ExplainedIds)) H.state.v1ExplainedIds = [];
    if (!H.state.v1ExplainedIds.includes(qId)) {
      H.state.v1ExplainedIds.push(qId);
      syncMultiQuestionBarUi();
    }
  }

  function syncMultiQuestionBarUi() {
    const bar = H.$('chalk-multi-q-bar');
    const metaEl = H.$('chalk-multi-q-meta');
    const pillsEl = H.$('chalk-multi-q-pills');
    const nextBtn = H.$('btn-v1-next-wrong');
    if (!bar) return;

    const queue = Array.isArray(H.state.v1QuestionQueue) ? H.state.v1QuestionQueue : [];
    if (H.state.v1AwaitQuestion || queue.length <= 1) {
      bar.style.display = 'none';
      if (pillsEl) pillsEl.innerHTML = '';
      if (nextBtn) nextBtn.style.display = 'none';
      return;
    }

    const activeQ = getV1Question();
    const activeId = activeQ ? activeQ.id : H.state.currentQuestionId;
    const activeIdx = Math.max(0, queue.findIndex(q => q && q.id === activeId));
    const hasWrong = queue.some(q => q && !q.isCorrect);
    const doneSet = new Set(Array.isArray(H.state.v1ExplainedIds) ? H.state.v1ExplainedIds : []);

    if (metaEl) {
      metaEl.textContent = hasWrong
        ? `共拍到 ${queue.length} 道错题 (${activeIdx + 1}/${queue.length})`
        : `共拍到 ${queue.length} 道题目 (${activeIdx + 1}/${queue.length})`;
    }

    if (pillsEl) {
      pillsEl.innerHTML = queue.map((q, idx) => {
        const isActive = q && q.id === activeId;
        const isDone = q && doneSet.has(q.id);
        const cls = 'chalk-multi-q-pill' + (isActive ? ' active' : '') + (isDone ? ' done' : '');
        const statusHtml = isDone && !isActive ? '<span class="chalk-multi-q-status">✓</span>' : '';
        return `<button type="button" class="${cls}" data-qid="${H.escapeHtml(q.id)}">${statusHtml}<span>${H.escapeHtml(getQueueLabel(q, idx))}</span></button>`;
      }).join('');
    }

    if (nextBtn) {
      const nextTarget = findNextQueueQuestion(queue, activeId, doneSet);
      nextBtn.style.display = nextTarget ? 'inline-flex' : 'none';
      const labelSpan = nextBtn.querySelector('span');
      if (labelSpan) {
        labelSpan.textContent = hasWrong ? '下一道错题' : '下一题';
      }
    }
    bar.style.display = 'flex';
  }

  function findNextQueueQuestion(queue, activeId, doneSet) {
    if (!Array.isArray(queue) || queue.length <= 1) return null;
    const curIdx = queue.findIndex(q => q && q.id === activeId);
    for (let offset = 1; offset < queue.length; offset++) {
      const candidate = queue[(curIdx + offset) % queue.length];
      if (candidate && !doneSet.has(candidate.id)) return candidate;
    }
    const nextSequential = queue[(curIdx + 1) % queue.length];
    return nextSequential && nextSequential.id !== activeId ? nextSequential : null;
  }

  function switchV1QueueQuestion(qId) {
    const queue = Array.isArray(H.state.v1QuestionQueue) ? H.state.v1QuestionQueue : [];
    const target = queue.find(q => q && q.id === qId);
    if (!target) return;
    const prevQ = getV1Question();
    if (prevQ && prevQ.id !== target.id) {
      saveModeSnapshot(prevQ, getV1ExplainMode());
      markQuestionExplainedInQueue(prevQ.id);
    }
    H.state.currentQuestionId = target.id;
    H.enter1V1Explain({
      skipIntro: true,
      preserveQueue: true,
      showNewQaBtn: true,
      returnView: H.state.v1ReturnView || (H.state.v1DirectEntry ? 'home' : 'result')
    });
  }

  function advanceToNextV1QueueQuestion() {
    const queue = Array.isArray(H.state.v1QuestionQueue) ? H.state.v1QuestionQueue : [];
    if (queue.length <= 1) return;
    const activeQ = getV1Question();
    const activeId = activeQ ? activeQ.id : H.state.currentQuestionId;
    if (activeId) markQuestionExplainedInQueue(activeId);
    const doneSet = new Set(Array.isArray(H.state.v1ExplainedIds) ? H.state.v1ExplainedIds : []);
    const nextQ = findNextQueueQuestion(queue, activeId, doneSet);
    if (nextQ) {
      switchV1QueueQuestion(nextQ.id);
    } else {
      H.showToast('本次拍到的错题已全部讲完啦！', 1800);
    }
  }

  function enterV1BlankQaMode() {
    H.state.v1ExplainMode = loadSavedV1Mode();
    H.state.v1ReturnView = H.state.v1DirectEntry ? 'home' : 'result';
    H.state.v1AwaitQuestion = true;
    H.state.v1FreeQuestion = null;
    H.state.v1QuestionQueue = [];
    H.state.v1ExplainedIds = [];
    H.state.v1QuestionSessions = {};
    H.state.v1ExtraAppended = false;
    H.state.v1QuestionCrop = '';
    H.state.v1SpeechBuffer = '';
    H.state.v1LastLectureText = '';
    H.state.v1Paused = false;
    H.state.v1HoldingTalk = false;
    H.state.v1SegmentCursor = null;
    H.state.v1FastQuickChips = [];
    H.state.v1LecturePlayback = null;
    H.state.v1InitPromise = null;
    clearV1Timers();
    H.state.v1SessionToken++;
    H.stopSpeak();
    H.stopVoiceRec(false);
    hideV1QuizCard();
    hideV1CheckpointBar();
    hideV1FastQuickBar();
    closeV1TranscriptModal();
    syncCompletionBarUi(false);
    setV1InputMode('voice');
    setHoldTalkVisual(false, '按住说话');
    syncV1ModeSwitchUi();

    const cropImg = H.$('chalk-question-crop');
    if (cropImg) cropImg.removeAttribute('src');
    const list = H.$('chalk-steps-list');
    if (list) list.innerHTML = '';
    setV1QuestionType('');
    setV1ChalkboardMode({ isEmpty: true, textQuestion: '', showNewQaBtn: false });
    syncMultiQuestionBarUi();
    renderV1RecommendationCards({ reset: true });

    H.showView('1v1-class');
    setV1TutorState('ready');
    H.setSingleSubtitleSentence('同学你好！有什么不会的题目或知识点，直接按住下方说话、打字输入，或点左侧推荐题目问我吧~');
  }

  function saveFreeQaHistoryRecord(liveQuestion, opts = {}) {
    if (!liveQuestion || !window.HomeworkEngine || typeof window.HomeworkEngine.saveHistoryItem !== 'function') {
      return;
    }
    const eng = window.HomeworkEngine;
    const inferSub = typeof eng.inferSubjectFromFields === 'function' ? eng.inferSubjectFromFields : (() => '数学');
    const badgeMap = eng.SUBJECT_TO_BADGE || {};
    const subjectFull = inferSub(liveQuestion);
    const now = new Date();
    const hhmm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const thumbUrl = String(opts.thumbDataUrl || '');
    eng.saveHistoryItem({
      id: liveQuestion.id,
      dateGroup: '今天',
      time: hhmm,
      subject: badgeMap[subjectFull] || '数',
      subjectFull,
      entryType: liveQuestion.isImageQa ? 'image' : 'text',
      sourceLabel: opts.sourceLabel || (liveQuestion.isImageQa ? '拍照提问' : '手动输入'),
      questionText: liveQuestion.label || '',
      questionType: liveQuestion.questionType || '',
      studentAnswer: liveQuestion.studentAnswer || '',
      correctAnswer: liveQuestion.correctAnswer || '',
      analysis: liveQuestion.analysis || '',
      title: liveQuestion.label || '',
      isFreeQa: true,
      isImageQa: Boolean(liveQuestion.isImageQa),
      thumbDataUrl: thumbUrl.length <= 120000 ? thumbUrl : ''
    });
  }

  function shrinkImageForHistory(dataUrl, callback) {
    if (!dataUrl || dataUrl.length <= 80000 || typeof Image !== 'function' || typeof document === 'undefined') {
      callback(dataUrl && dataUrl.length <= 120000 ? dataUrl : '');
      return;
    }
    try {
      const img = new Image();
      img.onload = () => {
        try {
          const maxW = 300;
          const scale = img.width > maxW ? (maxW / img.width) : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          callback(canvas.toDataURL('image/jpeg', 0.72));
        } catch (e) {
          callback('');
        }
      };
      img.onerror = () => callback('');
      img.src = dataUrl;
    } catch (e) {
      callback('');
    }
  }

  function startV1FreeQuestionFromText(rawText, meta = {}) {
    const clean = String(rawText || '').trim();
    if (!clean) return;
    const arith = (window.HomeworkEngine && typeof window.HomeworkEngine.evaluateArithmeticExpression === 'function')
      ? window.HomeworkEngine.evaluateArithmeticExpression(clean)
      : null;

    const explicitQType = meta && meta.questionType ? String(meta.questionType).trim() : '';
    const liveQuestion = {
      id: 'qa_' + Date.now(),
      label: clean,
      subject: (meta && meta.subject) || '',
      studentAnswer: arith && arith.hasStudentVal ? arith.studentAnswer : '',
      correctAnswer: arith ? arith.correctAnswer : '',
      isCorrect: arith ? Boolean(arith.isCorrect) : false,
      analysis: arith ? arith.explanation : '',
      questionType: explicitQType
        || (arith && arith.questionType)
        || (typeof H.resolveQuestionType === 'function' ? H.resolveQuestionType({ label: clean }) : ''),
      isFreeQa: true,
      isImageQa: false
    };

    if (meta && meta.returnView) {
      H.state.v1ReturnView = meta.returnView;
    }
    if (!(meta && meta.skipHistorySave)) {
      saveFreeQaHistoryRecord(liveQuestion, {
        sourceLabel: (meta && meta.sourceLabel) || '手动输入'
      });
    }

    // 非空白提问页发起的新题（例如历史记录/重拍新题）默认回到深度讲解；空白提问页保留用户刚手动点选的模式
    if (!H.state.v1AwaitQuestion) {
      H.state.v1ExplainMode = (meta && (meta.mode === 'fast' || meta.mode === 'deep')) ? meta.mode : 'deep';
      syncV1ModeSwitchUi();
    }
    hideV1QuizCard();
    hideV1CheckpointBar();
    hideV1FastQuickBar();
    closeV1TranscriptModal();
    H.state.v1FreeQuestion = liveQuestion;
    H.state.v1AwaitQuestion = false;
    H.state.v1QuestionQueue = [];
    H.state.v1ExplainedIds = [];
    H.state.v1QuestionCrop = '';
    H.state.v1SpeechBuffer = '';
    H.state.v1Paused = false;
    H.state.v1LecturePlayback = null;
    clearV1Timers();
    const token = ++H.state.v1SessionToken;

    const cropImg = H.$('chalk-question-crop');
    if (cropImg) cropImg.removeAttribute('src');
    setV1ChalkboardMode({ isEmpty: false, textQuestion: clean, showNewQaBtn: true });
    setV1QuestionType(liveQuestion.questionType);
    H.state.v1InitPromise = createV1InitRequest(liveQuestion, token, null);
    startV1Classroom();
  }

  function startV1FreeQuestionFromImage(dataUrl, meta = {}) {
    if (!dataUrl) return;
    const presetLabel = meta && meta.questionText ? String(meta.questionText).trim() : '';
    const arith = (presetLabel && window.HomeworkEngine && typeof window.HomeworkEngine.evaluateArithmeticExpression === 'function')
      ? window.HomeworkEngine.evaluateArithmeticExpression(presetLabel)
      : null;
    const explicitQType = meta && meta.questionType ? String(meta.questionType).trim() : '';
    const liveQuestion = {
      id: 'qa_img_' + Date.now(),
      label: presetLabel || '拍照提问题目',
      subject: (meta && meta.subject) || '',
      studentAnswer: (meta && meta.studentAnswer) || (arith && arith.hasStudentVal ? arith.studentAnswer : ''),
      correctAnswer: (meta && meta.correctAnswer) || (arith ? arith.correctAnswer : ''),
      isCorrect: arith ? Boolean(arith.isCorrect) : false,
      analysis: (meta && meta.analysis) || (arith ? arith.explanation : ''),
      questionType: explicitQType
        || (arith && arith.questionType)
        || (presetLabel && typeof H.resolveQuestionType === 'function' ? H.resolveQuestionType({ label: presetLabel }) : ''),
      isFreeQa: true,
      isImageQa: true
    };

    if (meta && meta.returnView) {
      H.state.v1ReturnView = meta.returnView;
    }
    if (!(meta && meta.skipHistorySave)) {
      saveFreeQaHistoryRecord(liveQuestion, { sourceLabel: '拍照提问' });
      shrinkImageForHistory(dataUrl, (thumb) => {
        if (thumb) {
          saveFreeQaHistoryRecord(liveQuestion, { sourceLabel: '拍照提问', thumbDataUrl: thumb });
        }
      });
    }

    // 非空白提问页发起的新题（例如历史记录/重拍新题）默认回到深度讲解；空白提问页保留用户刚手动点选的模式
    if (!H.state.v1AwaitQuestion) {
      H.state.v1ExplainMode = (meta && (meta.mode === 'fast' || meta.mode === 'deep')) ? meta.mode : 'deep';
      syncV1ModeSwitchUi();
    }
    hideV1QuizCard();
    hideV1CheckpointBar();
    hideV1FastQuickBar();
    closeV1TranscriptModal();
    hideV1QuizCard();
    hideV1CheckpointBar();
    hideV1FastQuickBar();
    closeV1TranscriptModal();
    H.state.v1FreeQuestion = liveQuestion;
    H.state.v1AwaitQuestion = false;
    H.state.v1QuestionQueue = [];
    H.state.v1ExplainedIds = [];
    H.state.v1QuestionCrop = dataUrl;
    H.state.v1SpeechBuffer = '';
    H.state.v1Paused = false;
    H.state.v1LecturePlayback = null;
    clearV1Timers();
    const token = ++H.state.v1SessionToken;

    const cropImg = H.$('chalk-question-crop');
    if (cropImg) cropImg.src = dataUrl;
    setV1ChalkboardMode({ isEmpty: false, textQuestion: '', showNewQaBtn: true });
    setV1QuestionType(liveQuestion.questionType);
    H.state.v1InitPromise = createV1InitRequest(liveQuestion, token, cropImg);
    startV1Classroom();
  }

  async function enter1V1Explain(options = {}) {
    if (options && options.blankQa) {
      enterV1BlankQaMode();
      return;
    }
    H.state.v1ReturnView = (options && options.returnView) ? options.returnView : 'result';
    H.state.v1AwaitQuestion = false;
    H.state.v1FreeQuestion = null;
    if (options && Array.isArray(options.questionQueue)) {
      H.state.v1QuestionQueue = options.questionQueue.slice();
      H.state.v1ExplainedIds = [];
      H.state.v1QuestionSessions = {};
    } else if (!(options && options.preserveQueue)) {
      H.state.v1QuestionQueue = [];
      H.state.v1ExplainedIds = [];
    }
    const q = getV1Question();
    if (!q) return;
    if (options && options.preserveQueue) {
      const targetSession = getV1QuestionSession(q);
      H.state.v1ExplainMode = targetSession.lastActiveMode === 'fast' ? 'fast' : 'deep';
    } else {
      // 新题默认一律进入深度讲解模式，并重置该题旧快照避免串入上次记录
      if (H.state.v1QuestionSessions && typeof H.state.v1QuestionSessions === 'object') {
        delete H.state.v1QuestionSessions[getV1SessionKey(q)];
      }
      H.state.v1ExplainMode = (options && (options.mode === 'fast' || options.mode === 'deep'))
        ? options.mode
        : 'deep';
    }
    syncV1ModeSwitchUi();
    syncMultiQuestionBarUi();
    hideV1QuizCard();
    hideV1CheckpointBar();
    hideV1FastQuickBar();
    closeV1TranscriptModal();
    syncCompletionBarUi(false);
    setV1InputMode('voice');
    setHoldTalkVisual(false, '按住说话');
    setV1ChalkboardMode({
      isEmpty: false,
      textQuestion: q.isFreeQa ? (q.label || '') : '',
      showNewQaBtn: Boolean(options && options.showNewQaBtn)
    });
    H.stopSpeak();
    H.stopVoiceRec(false);
    H.state.v1ExtraAppended = false;
    H.state.v1QuestionCrop = '';
    H.state.v1SpeechBuffer = '';
    H.state.v1Paused = false;
    H.state.v1HoldingTalk = false;
    H.state.v1SegmentCursor = null;
    H.state.v1FastQuickChips = [];
    H.state.v1LecturePlayback = null;
    clearV1Timers();
    const token = ++H.state.v1SessionToken;

    const cropImg = H.$('chalk-question-crop');
    if (cropImg) cropImg.removeAttribute('src');
    setV1QuestionType(typeof H.resolveQuestionType === 'function' ? H.resolveQuestionType(q) : (q.questionType || ''));

    if (options && options.preserveQueue) {
      const session = getV1QuestionSession(q);
      const activeMode = getV1ExplainMode();
      const modeState = getV1ModeState(q, activeMode);
      H.state.v1ConvKey = modeState.convKey;
      if (session.cropUrl && cropImg) {
        cropImg.src = session.cropUrl;
        H.state.v1QuestionCrop = session.cropUrl;
      }
      if (modeState.snapshot) {
        H.showView('1v1-class');
        if (restoreModeSnapshot(q, activeMode, token)) {
          return;
        }
      }
    }

    H.state.v1InitPromise = createV1InitRequest(q, token, cropImg);

    if (options && options.skipIntro) {
      startV1Classroom();
      return;
    }

    H.showView('1v1-intro');
    H.playWarmClassroomChime();

    const gp = getCurrentGradeProfile();
    const qCount = Array.isArray(H.state.v1QuestionQueue) ? H.state.v1QuestionQueue.length : 0;
    const welcomeSpeech = typeof gp.buildWelcomeSpeech === 'function'
      ? gp.buildWelcomeSpeech(isV1FastMode(), qCount)
      : '马上进入 1对1 讲解，一起来看题。';
    const holdMs = H.state.isMuted ? Math.min(1400, gp.introHoldMs || 1600) : (gp.introHoldMs || 4600);
    H.state.v1IntroTimer = setTimeout(() => {
      if (H.state.currentView === '1v1-intro') startV1Classroom();
    }, holdMs);

    setTimeout(() => {
      if (H.state.currentView !== '1v1-intro') return;
      H.speakText(welcomeSpeech, {
        rate: gp.ttsRate || 1.0,
        rateStr: gp.ttsRateStr || '+2%',
        pitchStr: gp.ttsPitchStr || '+2Hz',
        mutedDelay: 1200,
        onEnd: () => {
          if (H.state.currentView === '1v1-intro') {
            setTimeout(() => {
              if (H.state.currentView === '1v1-intro') startV1Classroom();
            }, 260);
          }
        }
      });
    }, 220);
  }

  function extractNormalizedSegments(res, {
    q,
    isFast = false,
    isSolved = false,
    existingKvLabels = null,
    fallbackSpeech = '',
    fallbackSteps = [],
    fallbackFollowUp = '',
    fallbackQuestion = '',
    forceQuizWhenMissing = false
  }) {
    const kvSet = existingKvLabels instanceof Set ? existingKvLabels : new Set();
    const filterKv = (arr) => (Array.isArray(arr) ? arr.filter((s) => s && !(s.type === 'kv' && kvSet.has(s.label))) : []);

    if (isFast) {
      const hasSolvingStep = (steps) => Array.isArray(steps) && steps.some(s => s && ['bullet', 'step', 'bulletWarn', 'bulletCheck', 'decompose', 'flowDiagram', 'callout'].includes(s.type));
      const rawSeg = res && Array.isArray(res.segments) && res.segments.length ? res.segments[0] : null;
      const rawSteps = (rawSeg && Array.isArray(rawSeg.chalkSteps) && rawSeg.chalkSteps.length)
        ? rawSeg.chalkSteps
        : (res && Array.isArray(res.chalkSteps) ? res.chalkSteps : []);
      let fastSteps = filterKv(rawSteps).filter((s) => s.type !== 'question');
      if (!hasSolvingStep(fastSteps)) {
        fastSteps = filterKv(fallbackSteps).filter((s) => s.type !== 'question');
      }
      const speech = sanitizeFastSpeechReply((rawSeg && rawSeg.speech) || (res && res.speechReply) || fallbackSpeech)
        || `这道题的正确答案是 ${(q && q.correctAnswer) || ''}。`;
      if (!hasSolvingStep(fastSteps)) {
        fastSteps = [
          { type: 'heading', text: '极速解题步骤' },
          { type: 'bullet', stepNum: 1, text: speech },
          ...(q && q.correctAnswer ? [{ type: 'bulletCheck', text: `最终答案：{{box:${q.correctAnswer} ✓}}` }] : [])
        ];
      }
      return [{
        segmentId: 'seg_fast_1',
        title: '极速解题步骤',
        speech,
        chalkSteps: fastSteps,
        endAction: 'complete',
        pauseHint: '',
        nextPreview: '',
        quiz: null
      }];
    }

    if (res && Array.isArray(res.segments) && res.segments.length) {
      return res.segments.map((seg, idx) => {
        const isLast = idx === res.segments.length - 1;
        const cleanedSteps = filterKv(seg.chalkSteps);
        const endAction = (isSolved && isLast)
          ? 'complete'
          : (['pause', 'quiz', 'complete'].includes(seg.endAction) ? seg.endAction : (seg.quiz ? 'quiz' : (isLast ? 'pause' : 'pause')));
        const quizObj = (endAction === 'quiz' && seg.quiz && seg.quiz.question)
          ? seg.quiz
          : null;
        return {
          segmentId: seg.segmentId || `seg_${idx + 1}`,
          title: seg.title || '',
          speech: String(seg.speech || '').trim(),
          chalkSteps: endAction === 'quiz' ? cleanedSteps : cleanedSteps.filter((s) => s.type !== 'question'),
          endAction: (endAction === 'quiz' && !quizObj) ? (isSolved ? 'complete' : 'pause') : endAction,
          pauseHint: seg.pauseHint || '',
          nextPreview: seg.nextPreview || '',
          quiz: quizObj
        };
      }).filter((s) => s.speech || s.chalkSteps.length);
    }

    const baseSteps = (res && Array.isArray(res.chalkSteps) && res.chalkSteps.length)
      ? filterKv(res.chalkSteps)
      : filterKv(fallbackSteps);
    const hasExplicitFollowUp = Boolean((res && res.followUpQuestion) || fallbackFollowUp);
    const shouldAskQuiz = !isSolved && (hasExplicitFollowUp || forceQuizWhenMissing);

    if (!shouldAskQuiz) {
      const cleanSpeech = String((res && res.speechReply) || fallbackSpeech || '').trim().replace(/[？?]+$/, '。');
      const nonQSteps = baseSteps.filter((s) => s && s.type !== 'question');
      if (isSolved && !nonQSteps.some((s) => s && ['bulletCheck', 'callout', 'bullet'].includes(s.type)) && cleanSpeech) {
        nonQSteps.push({ type: 'bulletCheck', text: cleanSpeech });
      }
      return [{
        segmentId: 'seg_1',
        title: isSolved ? '总结通关' : '思路拆解',
        speech: cleanSpeech,
        chalkSteps: nonQSteps,
        endAction: isSolved ? 'complete' : 'pause',
        pauseHint: '',
        nextPreview: '',
        quiz: null
      }];
    }

    const prepared = composeSocraticTutorTurn({
      speech: (res && res.speechReply) || fallbackSpeech,
      steps: baseSteps,
      followUp: (res && res.followUpQuestion) || fallbackFollowUp,
      fallbackQuestion,
      isSolved
    });
    return [{
      segmentId: 'seg_1',
      title: '核心卡点提问',
      speech: prepared.speech,
      chalkSteps: prepared.steps,
      endAction: prepared.isSolved ? 'complete' : 'quiz',
      pauseHint: '',
      nextPreview: '',
      quiz: prepared.isSolved
        ? null
        : {
            question: prepared.followUpQuestion,
            options: (res && Array.isArray(res.questionOptions)) ? res.questionOptions : [],
            correctOption: (res && res.correctOption) || ''
          }
    }];
  }

  function switchV1ExplainMode(nextMode) {
    const normalized = nextMode === 'fast' ? 'fast' : 'deep';
    const prevMode = getV1ExplainMode();
    if (prevMode === normalized && H.state.currentView === '1v1-class') {
      syncV1ModeSwitchUi();
      return;
    }

    const q = getV1Question();
    // 1. 保存当前模式的精确讲解进度快照（包含正在播报的句子与待落板步骤断点）
    if (q && H.state.currentView === '1v1-class' && !H.state.v1AwaitQuestion) {
      saveModeSnapshot(q, prevMode);
    }

    H.state.v1ExplainMode = normalized;
    if (q) {
      getV1QuestionSession(q).lastActiveMode = normalized;
    }
    syncV1ModeSwitchUi();

    if (H.state.v1AwaitQuestion && H.state.currentView === '1v1-class') {
      setV1TutorState('ready');
      H.showToast(normalized === 'fast' ? '已切换至极速讲解模式，提问后将直接为你讲题' : '已切换至深度讲解模式，提问后将分步启发互动', 1800);
      return;
    }

    if (!q || H.state.currentView !== '1v1-class') return;

    hideV1QuizCard();
    hideV1CheckpointBar();
    hideV1FastQuickBar();
    closeV1TranscriptModal();
    syncCompletionBarUi(false);
    setV1InputMode('voice');
    setHoldTalkVisual(false, '按住说话');
    H.stopSpeak();
    H.stopVoiceRec(false);
    H.state.v1Paused = false;
    H.state.v1HoldingTalk = false;
    H.state.v1SpeechBuffer = '';
    H.state.v1SegmentCursor = null;
    H.state.v1LecturePlayback = null;
    clearV1Timers();

    const token = ++H.state.v1SessionToken;
    H.state.v1InitPromise = null;

    // 2. 若本题之前已进入过目标模式 -> 精确恢复到上次讲解的位置继续！
    if (restoreModeSnapshot(q, normalized, token)) {
      H.showToast(normalized === 'fast' ? '已回到极速讲解进度继续' : '已回到深度讲解进度继续', 1400);
      return;
    }

    // 3. 若本题从未点过目标模式 -> 清空黑板，重新从头开始讲解目标模式！
    const cropImg = H.$('chalk-question-crop');
    H.state.v1InitPromise = createV1InitRequest(q, token, cropImg);
    H.showToast(normalized === 'fast' ? '开始极速讲解本题' : '开始深度讲解本题', 1600);
    startV1Classroom();
  }

  async function startV1Classroom() {
    if (H.state.v1IntroTimer) {
      clearTimeout(H.state.v1IntroTimer);
      H.state.v1IntroTimer = null;
    }
    H.showView('1v1-class');
    syncV1HistoryBtnUi();
    syncV1ModeSwitchUi();
    syncMultiQuestionBarUi();
    hideV1QuizCard();
    hideV1CheckpointBar();
    hideV1FastQuickBar();
    syncCompletionBarUi(false);
    const q = getV1Question();
    if (!q) {
      if (H.state.v1DirectEntry) enterV1BlankQaMode();
      return;
    }
    const token = H.state.v1SessionToken;
    const cb = q.chalkboard || {};
    const fast = isV1FastMode();
    const modeKey = fast ? 'fast' : 'deep';
    const modeState = getV1ModeState(q, modeKey);
    const gp = getCurrentGradeProfile();

    H.stopVoiceRec(false);
    H.state.v1SpeechBuffer = '';
    H.state.v1SegmentCursor = null;

    const list = H.$('chalk-steps-list');
    list.innerHTML = '';

    const qTypeText = typeof H.resolveQuestionType === 'function'
      ? H.resolveQuestionType(q)
      : (q.questionType || '');
    setV1QuestionType(qTypeText);

    const headerSteps = (cb.initialSteps || []).filter(s => s.type === 'kv').slice(0, 2);
    const headerEls = [];
    headerSteps.forEach((step, idx) => {
      const badgeStr = String(step.badge || '').trim();
      const dedupStep = (badgeStr && qTypeText && qTypeText.indexOf(badgeStr) !== -1)
        ? Object.assign({}, step, { badge: '' })
        : step;
      list.insertAdjacentHTML('beforeend', renderChalkStepHtml(dedupStep, idx, { pendingAnnot: true }));
      if (list.lastElementChild) headerEls.push(list.lastElementChild);
    });

    setV1TutorState('thinking');
    H.setSingleSubtitleSentence(fast ? 'AI老师正在整理极速直讲步骤...' : 'AI老师正在查看题目并准备板书...');

    let aiRes = null;
    const initTimeoutMs = (q.isImageQa || String(q.id || '').startsWith('custom_')) ? 26000 : 12500;
    if (H.state.v1InitPromise) {
      try {
        aiRes = await Promise.race([
          H.state.v1InitPromise,
          new Promise((resolve) => setTimeout(() => resolve(null), initTimeoutMs))
        ]);
      } catch (e) {}
    }

    if (H.state.v1SessionToken !== token || H.state.currentView !== '1v1-class') return;

    // 若远程接口超时未返回，立刻回退本地离线结构化板书
    if ((!aiRes || (!aiRes.speechReply && !(Array.isArray(aiRes.segments) && aiRes.segments.length))) && window.HomeworkEngine && typeof window.HomeworkEngine.generateHomeworkStepFeedback === 'function') {
      try {
        aiRes = await window.HomeworkEngine.generateHomeworkStepFeedback({
          mode: fast ? 'fast_explain' : 'explain',
          sceneType: inferCurrentSceneType(q),
          question: q,
          history: modeState.history,
          boardSummary: getBoardSummaryText(),
          turnCount: modeState.turnCount,
          paceState: buildPacePayload(q, null),
          skipRemote: true
        });
      } catch (e) {}
    }
    if (H.state.v1SessionToken !== token || H.state.currentView !== '1v1-class') return;

    if (aiRes && (String(q.id || '').startsWith('custom_') || q.isFreeQa)) {
      if (aiRes.evaluatedQuestion && typeof aiRes.evaluatedQuestion === 'object') {
        const eq = aiRes.evaluatedQuestion;
        const isPlaceholderLbl = /^(?:拍照提问题目|学生上传的题目图片|题目\s*\d+|第\s*\d+\s*题作答区域)?$/.test(String(q.label || '').trim());
        if (isPlaceholderLbl && eq.label) q.label = eq.label;
        if (!q.studentAnswer && eq.studentAnswer) q.studentAnswer = eq.studentAnswer;
        if (!q.correctAnswer && eq.correctAnswer) q.correctAnswer = eq.correctAnswer;
        if (!q.analysis && eq.analysis) q.analysis = eq.analysis;
        if (!q.questionType && eq.questionType) q.questionType = eq.questionType;
      } else if (aiRes.recognizedText && /^(?:拍照提问题目|学生上传的题目图片|题目\s*\d+|第\s*\d+\s*题作答区域)?$/.test(String(q.label || '').trim())) {
        q.label = aiRes.recognizedText;
      }
      if (aiRes.questionType) {
        setV1QuestionType(aiRes.questionType);
      }
    }
    if (aiRes && aiRes.authRequired) {
      H.showToast(
        aiRes.ocrFallback && !aiRes.isUnparsedFallback
          ? 'AI 老师未登录，已启用本地 OCR 算式讲解（终端运行 agy acp --login 可恢复）'
          : '本地 AI 老师认证已失效，请在终端运行 agy acp --login 登录后重启服务',
        3600
      );
    }
    syncSessionQuotasFromAiRes(q, aiRes);

    const existingKvLabels = new Set(headerSteps.map(s => s.label));

    if (fast) {
      let fallbackFastSteps = [];
      if (Array.isArray(cb.fastSteps) && cb.fastSteps.length) {
        fallbackFastSteps = cb.fastSteps.map(s => Object.assign({}, s));
      } else {
        const arithFast = (window.HomeworkEngine && typeof window.HomeworkEngine.evaluateArithmeticExpression === 'function')
          ? window.HomeworkEngine.evaluateArithmeticExpression((q.studentAnswer || q.correctAnswer || q.label) || '')
          : null;
        if (arithFast && Array.isArray(arithFast.fastSteps) && arithFast.fastSteps.length) {
          fallbackFastSteps = arithFast.fastSteps.map(s => Object.assign({}, s));
        } else {
          fallbackFastSteps = (cb.initialSteps || []).filter(s => s && s.type !== 'kv' && s.type !== 'question');
        }
      }
      const fastSegs = extractNormalizedSegments(aiRes, {
        q,
        isFast: true,
        isSolved: false,
        existingKvLabels,
        fallbackSpeech: cb.fastSpeech || `这道题直接按核心步骤计算，正确答案是 ${q.correctAnswer || ''}。`,
        fallbackSteps: fallbackFastSteps
      });
      playV1SegmentsQueue({
        q,
        segments: fastSegs,
        startIndex: 0,
        headerEls,
        isFirstRender: true,
        token,
        isFast: true,
        isSolved: false,
        quickFollowUps: (aiRes && aiRes.quickFollowUps) || gp.quickFollowUps
      });
      return;
    }

    const deepSegs = extractNormalizedSegments(aiRes, {
      q,
      isFast: false,
      isSolved: false,
      existingKvLabels,
      fallbackSpeech: cb.voiceIntro || (gp.isSenior ? '先定位题干条件与突破口。' : '我们先一起观察一下这道题，想想第一步怎么入手？'),
      fallbackSteps: (cb.initialSteps || []).filter(s => s.type !== 'kv'),
      fallbackFollowUp: (cb.initialQuiz && cb.initialQuiz.question) || '',
      fallbackQuestion: gp.isSenior ? '这一步的关键判断应该选哪一项？' : '看完提示后，这一步你觉得应该怎么算？',
      forceQuizWhenMissing: true
    });
    playV1SegmentsQueue({
      q,
      segments: deepSegs,
      startIndex: 0,
      headerEls,
      isFirstRender: true,
      token,
      isFast: false,
      isSolved: false
    });
  }

  function composeSocraticTutorTurn({ speech, steps, followUp, fallbackQuestion, isSolved = false }) {
    let finalSpeech = String(speech || '').trim();
    const outSteps = Array.isArray(steps) ? steps.slice() : [];

    if (isSolved) {
      const solvedSteps = outSteps.filter(s => s && s.type !== 'question');
      if (!solvedSteps.some(s => s && ['bulletCheck', 'callout', 'bullet'].includes(s.type)) && finalSpeech) {
        solvedSteps.push({ type: 'bulletCheck', text: finalSpeech });
      }
      finalSpeech = finalSpeech.replace(/[？?]+$/, '。');
      return {
        speech: finalSpeech,
        steps: solvedSteps,
        followUpQuestion: '',
        isSolved: true
      };
    }

    const qText = String(followUp || '').trim();
    const hasQuestionStep = outSteps.some(s => s && s.type === 'question');
    let resolvedQuestion = qText;

    if (qText) {
      if (!/[？?]$/.test(finalSpeech) && finalSpeech.indexOf(qText) === -1) {
        finalSpeech = finalSpeech ? (finalSpeech.replace(/[。！!，,\s]+$/, '') + '，' + qText) : qText;
      }
      if (!hasQuestionStep) {
        outSteps.push({ type: 'question', text: qText });
      }
    } else {
      const existingQ = outSteps.find(s => s && s.type === 'question' && s.text);
      const ask = existingQ ? H.stripChalkMarkup(existingQ.text).trim() : String(fallbackQuestion || '').trim();
      resolvedQuestion = ask;
      if (!/[？?]$/.test(finalSpeech) && ask) {
        finalSpeech = finalSpeech ? (finalSpeech.replace(/[。！!，,\s]+$/, '') + '，' + ask) : ask;
        if (!hasQuestionStep) outSteps.push({ type: 'question', text: ask });
      }
    }
    return { speech: finalSpeech, steps: outSteps, followUpQuestion: resolvedQuestion, isSolved: false };
  }

  async function runV1AiEvaluation({ mode, question, studentReply, thinkingSubtitle, savedMainSegments = null, cursorSnapshot = null }) {
    if (!question) return;
    const token = H.state.v1SessionToken;
    const fast = isV1FastMode();
    const effMode = fast ? 'fast_followup' : mode;
    const modeKey = fast ? 'fast' : 'deep';
    const modeState = getV1ModeState(question, modeKey);
    const convKey = modeState.convKey;
    const prevHistory = modeState.history.slice();
    const prevBoardSummary = getBoardSummaryText();
    const nextTurnCount = modeState.turnCount + 1;
    const gp = getCurrentGradeProfile();
    const pacePayload = buildPacePayload(question, cursorSnapshot !== null ? cursorSnapshot : H.state.v1SegmentCursor);
    if (savedMainSegments && Array.isArray(savedMainSegments.segments) && savedMainSegments.nextIndex < savedMainSegments.segments.length) {
      pacePayload.hasRemainingSegments = true;
    }

    recordV1SessionTurn(question, 'student', studentReply, fast ? 'fast' : 'deep', '');
    appendV1TranscriptEntry(question, 'student', studentReply, fast ? 'fast' : 'deep');
    hideV1QuizCard();
    hideV1CheckpointBar();
    hideV1FastQuickBar();
    closeV1TranscriptModal();
    syncCompletionBarUi(false);
    H.state.v1LecturePlayId++;
    H.state.v1Paused = false;
    H.stopSpeak();
    H.stopVoiceRec(false);
    setV1TutorState('thinking');
    H.setSingleSubtitleSentence(thinkingSubtitle !== undefined ? thinkingSubtitle : 'AI老师正在组织解答...');

    H.state.v1ConvKey = convKey;
    const needsVisionCrop = Boolean(question && (question.isImageQa || String(question.id || '').startsWith('custom_')));

    let res = null;
    try {
      res = await Promise.race([
        window.HomeworkEngine.generateHomeworkStepFeedback({
          mode: effMode,
          sceneType: inferCurrentSceneType(question),
          question,
          studentReply: studentReply || '',
          circledRegion: (needsVisionCrop && H.state.v1QuestionCrop)
            ? { isQuestionCrop: true, hintLabel: question.label, cropDataUrl: H.state.v1QuestionCrop }
            : null,
          conversationKey: convKey,
          history: prevHistory,
          boardSummary: prevBoardSummary,
          turnCount: nextTurnCount,
          paceState: pacePayload,
          timeoutMs: 18000
        }),
        new Promise((resolve) => setTimeout(() => resolve(null), 18500))
      ]);
    } catch (e) {}

    if (H.state.v1SessionToken !== token || H.state.currentView !== '1v1-class') return;
    if (!res || (!res.speechReply && !(Array.isArray(res.segments) && res.segments.length))) {
      try {
        res = await window.HomeworkEngine.generateHomeworkStepFeedback({
          mode: effMode,
          sceneType: inferCurrentSceneType(question),
          question,
          studentReply: studentReply || '',
          history: prevHistory,
          boardSummary: prevBoardSummary,
          turnCount: nextTurnCount,
          paceState: pacePayload,
          skipRemote: true
        });
      } catch (e) {}
    }
    if (H.state.v1SessionToken !== token || H.state.currentView !== '1v1-class') return;
    syncSessionQuotasFromAiRes(question, res);

    if (fast) {
      const fastSegs = extractNormalizedSegments(res, {
        q: question,
        isFast: true,
        isSolved: false,
        fallbackSpeech: `这道题的正确答案是 ${question.correctAnswer || ''}。`,
        fallbackSteps: [
          ...(question.correctAnswer ? [{ type: 'bulletCheck', text: `最终答案：{{box:${question.correctAnswer} ✓}}` }] : [])
        ]
      });
      playV1SegmentsQueue({
        q: question,
        segments: fastSegs,
        startIndex: 0,
        isFirstRender: false,
        token,
        isFast: true,
        isSolved: false,
        quickFollowUps: (res && res.quickFollowUps) || gp.quickFollowUps
      });
      return;
    }

    const isSolved = Boolean(res && (res.isSolved === true || res.stage === 'mastered'));
    const deepSegs = extractNormalizedSegments(res, {
      q: question,
      isFast: false,
      isSolved,
      fallbackSpeech: question.confusedReply || '我们顺着关键步骤推进。',
      fallbackSteps: [{ type: 'bullet', text: (res && res.speechReply) || question.confusedReply || '我们顺着关键步骤再来推一步' }],
      fallbackQuestion: '',
      forceQuizWhenMissing: false
    });

    playV1SegmentsQueue({
      q: question,
      segments: deepSegs,
      startIndex: 0,
      isFirstRender: false,
      token,
      isFast: false,
      isSolved,
      savedMainSegments: isSolved ? null : savedMainSegments
    });
  }

  function matchSpokenTextToQuizOption(txt, quiz) {
    if (!quiz || !Array.isArray(quiz.options) || !quiz.options.length) return '';
    const clean = String(txt || '').trim();
    if (!clean) return '';
    const idxMap = [
      { re: /^(?:选|第)?\s*(?:1|一|A)\s*(?:个|项)?$/i, idx: 0 },
      { re: /^(?:选|第)?\s*(?:2|二|B)\s*(?:个|项)?$/i, idx: 1 },
      { re: /^(?:选|第)?\s*(?:3|三|C)\s*(?:个|项)?$/i, idx: 2 }
    ];
    for (const rule of idxMap) {
      if (rule.re.test(clean) && quiz.options[rule.idx]) {
        return quiz.options[rule.idx];
      }
    }
    const normClean = normalizeOptStr(clean);
    const matched = quiz.options.find((opt) => {
      const nOpt = normalizeOptStr(opt);
      return nOpt && normClean && (normClean === nOpt || normClean.includes(nOpt));
    });
    return matched || '';
  }

  async function submitV1StudentAnswer(answerText, meta = {}) {
    const txt = (answerText || H.state.v1SpeechBuffer || '').trim();
    H.state.v1SpeechBuffer = '';
    if (!txt || !hasValidStudentVoice(txt)) return;

    if (H.state.v1AwaitQuestion) {
      startV1FreeQuestionFromText(txt, meta);
      return;
    }

    const q = getV1Question();
    if (!q) return;

    // 1. 处于阶段暂停节点且用户口述/输入“继续/懂了/下一步” -> 0ms 本地续播下一段（0次AI调用）
    const isContinueCmd = /^(?:继续|往下讲|继续讲|懂了|明白了|看懂了|好了|下一步|下一个|ok|okay|好的)[！!。，,~～\s]*$/i.test(txt);
    if (!isV1FastMode() && (H.state.v1State === 'checkpoint' || H.state._v1StateBeforeHold === 'checkpoint') && H.state.v1SegmentCursor && isContinueCmd) {
      H.state._v1StateBeforeHold = '';
      continueV1Checkpoint();
      return;
    }

    // 2. 若当前有挂起的选择题且学生通过语音/文字直接口答选项，自动规范化匹配并同步 wrongStreak
    let finalReply = txt;
    const activeQuiz = H.state.v1ActiveQuiz;
    if (!meta.fromQuiz && activeQuiz && !isV1FastMode()) {
      const matchedOpt = matchSpokenTextToQuizOption(txt, activeQuiz);
      if (matchedOpt) {
        finalReply = matchedOpt;
        const matchedIdx = activeQuiz.options.indexOf(matchedOpt);
        const modeState = getV1ModeState(q, 'deep');
        if (activeQuiz.correctIndex >= 0 && matchedIdx >= 0) {
          modeState.wrongStreak = matchedIdx === activeQuiz.correctIndex ? 0 : (modeState.wrongStreak + 1);
        }
      }
    }

    // 3. 若在主线还有未播完段落时插话提问，保留主线以便答完后一键「继续原讲解」
    const cursor = H.state.v1SegmentCursor;
    const hasPendingMain = !isV1FastMode()
      && !meta.fromQuiz
      && !activeQuiz
      && cursor
      && (
        (Array.isArray(cursor.segments) && cursor.nextIndex < cursor.segments.length)
        || (cursor.savedMainSegments && cursor.savedMainSegments.nextIndex < cursor.savedMainSegments.segments.length)
      );
    const preservedMain = hasPendingMain
      ? ((Array.isArray(cursor.segments) && cursor.nextIndex < cursor.segments.length)
          ? { segments: cursor.segments, nextIndex: cursor.nextIndex, isSolved: cursor.isSolved }
          : cursor.savedMainSegments)
      : null;

    await runV1AiEvaluation({
      mode: isV1FastMode() ? 'fast_followup' : (hasPendingMain ? 'v1_interrupt' : 'v1_answer'),
      question: q,
      studentReply: finalReply,
      thinkingSubtitle: `正在回应：“${finalReply.slice(0, 18)}${finalReply.length > 18 ? '...' : ''}”`,
      savedMainSegments: preservedMain,
      cursorSnapshot: cursor
    });
  }

  H.getV1Question = getV1Question;
  H.getV1QuestionSession = getV1QuestionSession;
  H.getCurrentGradeProfile = getCurrentGradeProfile;
  H.syncCompletionBarUi = syncCompletionBarUi;
  H.saveModeSnapshot = saveModeSnapshot;
  H.restoreModeSnapshot = restoreModeSnapshot;
  H.setV1ChalkboardMode = setV1ChalkboardMode;
  H.syncMultiQuestionBarUi = syncMultiQuestionBarUi;
  H.switchV1QueueQuestion = switchV1QueueQuestion;
  H.advanceToNextV1QueueQuestion = advanceToNextV1QueueQuestion;
  H.renderV1RecommendationCards = renderV1RecommendationCards;
  H.enterV1BlankQaMode = enterV1BlankQaMode;
  H.startV1FreeQuestionFromText = startV1FreeQuestionFromText;
  H.startV1FreeQuestionFromImage = startV1FreeQuestionFromImage;
  H.getV1ExplainMode = getV1ExplainMode;
  H.syncV1ModeSwitchUi = syncV1ModeSwitchUi;
  H.switchV1ExplainMode = switchV1ExplainMode;
  H.setV1QuestionType = setV1QuestionType;
  H.setV1TutorState = setV1TutorState;
  H.buildFallbackQuestionOptions = buildFallbackQuestionOptions;
  H.inferCorrectOptionIndex = inferCorrectOptionIndex;
  H.resolveQuizCardPayload = resolveQuizCardPayload;
  H.showV1CheckpointBar = showV1CheckpointBar;
  H.hideV1CheckpointBar = hideV1CheckpointBar;
  H.showV1FastQuickBar = showV1FastQuickBar;
  H.hideV1FastQuickBar = hideV1FastQuickBar;
  H.openV1TranscriptModal = openV1TranscriptModal;
  H.closeV1TranscriptModal = closeV1TranscriptModal;
  H.appendV1TranscriptEntry = appendV1TranscriptEntry;
  H.renderV1TranscriptList = renderV1TranscriptList;
  H.getLastTeacherTranscriptId = getLastTeacherTranscriptId;
  H.continueV1Checkpoint = continueV1Checkpoint;
  H.requestV1StepDetail = requestV1StepDetail;
  H.triggerV1FastQuickFollowUp = triggerV1FastQuickFollowUp;
  H.showV1QuizCard = showV1QuizCard;
  H.collapseV1QuizCard = collapseV1QuizCard;
  H.reopenV1QuizCard = reopenV1QuizCard;
  H.hideV1QuizCard = hideV1QuizCard;
  H.selectV1QuizOption = selectV1QuizOption;
  H.setV1InputMode = setV1InputMode;
  H.submitV1TextInput = submitV1TextInput;
  H.startV1HoldTalk = startV1HoldTalk;
  H.endV1HoldTalk = endV1HoldTalk;
  H.toggleV1LecturePause = toggleV1LecturePause;
  H.enter1V1Explain = enter1V1Explain;
  H.playSynchronizedChalkLecture = playSynchronizedChalkLecture;
  H.playV1SegmentsQueue = playV1SegmentsQueue;
  H.startV1Classroom = startV1Classroom;
  H.composeSocraticTutorTurn = composeSocraticTutorTurn;
  H.runV1AiEvaluation = runV1AiEvaluation;
  H.submitV1StudentAnswer = submitV1StudentAnswer;
})(window);
