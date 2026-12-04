/**
 * 作业批改 - 伴学模式、举手提问与圈问画板交互 (AI老师/作业批改/脚本/伴学与圈问交互.js)
 */
(function (global) {
  'use strict';
  const H = (global.__HwCtx = global.__HwCtx || {});

  /* ==================== 伴学模式 (点击头像进入伴学；点击圈问→画圈→圈完后才出现收音中) ==================== */
  function hidePendingCircleHighlight() {
    H.state.pendingCircleRegion = null;
    const boxEl = H.$('pending-circle-box');
    if (boxEl) boxEl.classList.remove('visible');
  }

  function showPendingCircleHighlight(normBox) {
    const boxEl = H.$('pending-circle-box');
    if (!boxEl || !normBox) return;
    boxEl.style.left = (normBox.x * 100) + '%';
    boxEl.style.top = (normBox.y * 100) + '%';
    boxEl.style.width = (normBox.w * 100) + '%';
    boxEl.style.height = (normBox.h * 100) + '%';
    boxEl.classList.add('visible');
  }

  function clearCompanionTimers() {
    if (H.state.companionRetryTimer) {
      clearTimeout(H.state.companionRetryTimer);
      H.state.companionRetryTimer = null;
    }
  }

  function hasValidCompanionVoice(txt) {
    const cleaned = String(txt || '').replace(/[\[\(（【][^\]\)）】]{1,20}[\]\)）】]/g, '').trim();
    return /[\u4e00-\u9fa5A-Za-z0-9]/.test(cleaned);
  }

  function stopCompanionListening() {
    clearCompanionTimers();
    H.state.companionListening = false;
    H.state.companionManualSubmitting = false;
    H.state.companionSpeechBuffer = '';
    const vr = H.$('view-result');
    if (vr) vr.classList.remove('companion-listening');
    const lbl = H.$('comp-listen-label');
    if (lbl) lbl.textContent = '收音中，点击可提交';
    H.stopVoiceRec(false);
    hidePendingCircleHighlight();
  }

  function scheduleCompanionRearm(delayMs = 350) {
    clearCompanionTimers();
    H.state.companionRetryTimer = setTimeout(() => {
      if (H.state.companionListening && !H.state.companionManualSubmitting) {
        startCompanionBackgroundRec();
      }
    }, delayMs);
  }

  async function startCompanionBackgroundRec() {
    clearCompanionTimers();
    H.state.companionSpeechBuffer = '';
    const lbl = H.$('comp-listen-label');
    if (lbl) lbl.textContent = '收音中，点击可提交';
    await H.stopVoiceRec(false);
    if (!H.state.companionListening) return;

    if (window.AiBridge && typeof window.AiBridge.createRecorder === 'function') {
      const rec = window.AiBridge.createRecorder({
        continuous: false,
        waitForVoice: true,
        minVoicedFrames: 2,
        silenceMs: 1650,
        maxWaitMs: 120000,
        maxSpeechMs: 26000,
        onInterim: (txt) => {
          const clean = String(txt || '').trim();
          if (hasValidCompanionVoice(clean)) {
            H.state.companionSpeechBuffer = clean;
          }
        },
        onResult: (finalTxt) => {
          if (H.state.activeRec === rec) H.state.activeRec = null;
          if (!H.state.companionListening || H.state.companionManualSubmitting) return;
          const clean = String(finalTxt || H.state.companionSpeechBuffer || '').trim();
          if (!hasValidCompanionVoice(clean)) {
            scheduleCompanionRearm(320);
            return;
          }
          if (H.state.companionListenMode === 'smallboard') {
            stopCompanionListening();
            submitHandRaiseAnswer(clean);
          } else {
            commitCompanionCircleQuestion(clean);
          }
        },
        onIdleTimeout: () => {
          if (H.state.activeRec === rec) H.state.activeRec = null;
          if (H.state.companionListening && !H.state.companionManualSubmitting) {
            scheduleCompanionRearm(400);
          }
        },
        onError: (code) => {
          if (H.state.activeRec === rec) H.state.activeRec = null;
          if (!H.state.companionListening || H.state.companionManualSubmitting) return;
          if (code === 'permission-denied' || code === 'unsupported') return;
          scheduleCompanionRearm(500);
        }
      });
      H.state.activeRec = rec;
      await rec.start();
      return;
    }

    if (!H.SpeechRec || H.IS_FILE_PROTOCOL) return;
    try {
      const rec = new H.SpeechRec();
      rec.lang = 'zh-CN';
      rec.interimResults = true;
      rec.continuous = false;
      rec.onresult = (ev) => {
        if (!H.state.companionListening) return;
        let txt = '';
        for (let i = 0; i < ev.results.length; i++) {
          txt += ev.results[i][0].transcript;
        }
        const clean = txt.trim();
        if (hasValidCompanionVoice(clean)) H.state.companionSpeechBuffer = clean;
        const lastRes = ev.results[ev.results.length - 1];
        if (lastRes && lastRes.isFinal && hasValidCompanionVoice(clean) && !H.state.companionManualSubmitting) {
          if (H.state.companionListenMode === 'smallboard') {
            stopCompanionListening();
            submitHandRaiseAnswer(clean);
          } else {
            commitCompanionCircleQuestion(clean);
          }
        }
      };
      rec.onerror = () => { H.state.activeRec = null; };
      rec.onend = () => { H.state.activeRec = null; };
      H.state.activeRec = rec;
      rec.start();
    } catch (e) {}
  }

  function startCompanionListening(opts = {}) {
    if (!H.state.companionActive) enterCompanionMode();
    H.hideToast();
    H.state.companionListenMode = opts.mode || (H.state.handRaiseBoardOpen ? 'smallboard' : 'circle');
    H.state.companionListening = true;
    H.state.companionManualSubmitting = false;
    H.$('view-result').classList.add('companion-listening');
    startCompanionBackgroundRec();
  }

  function enterCompanionMode() {
    if (H.state.companionActive) return;
    H.state.companionActive = true;
    H.state.companionListening = false;
    H.$('view-result').classList.add('companion-mode');
  }

  function exitCompanionMode() {
    H.state.companionActive = false;
    H.state.handRaiseBoardOpen = false;
    H.state.hrSessionToken++;
    H.state.hrCurrentPrompt = '';
    H.state.lastCircleRegion = null;
    stopCompanionListening();
    H.stopSpeak();
    H.$('view-result').classList.remove('companion-mode');
    H.$('handraise-chalkboard').classList.remove('open');
    const cropThumb = H.$('hr-circle-crop');
    if (cropThumb) {
      cropThumb.classList.remove('visible');
      cropThumb.removeAttribute('src');
    }
    H.$('btn-reopen-board').style.display = 'none';
    H.$('btn-hand-raise').classList.remove('active');
    H.$('btn-circle-ask').classList.remove('active');
    if (H.state.circleMode) toggleCircleMode(true);
  }

  function commitCompanionCircleQuestion(voiceQuery) {
    const q = H.getActiveQuestion();
    const pendingCircle = H.state.pendingCircleRegion;
    const hintLabel = (pendingCircle && pendingCircle.hintLabel) || (q && q.label) || '这一步';
    const fallbackText = pendingCircle
      ? `老师，我圈出来的这部分（${hintLabel}）不太明白，可以讲一下吗？`
      : (q && q.id === 'q1'
          ? '老师这道题怎么做?'
          : `老师，${hintLabel}的解题步骤可以再讲一遍吗？`);
    const cleanVoice = String(voiceQuery || '').trim();
    const query = !hasValidCompanionVoice(cleanVoice) ? fallbackText : cleanVoice;

    stopCompanionListening();
    H.$('btn-circle-ask').classList.remove('active');
    if (!H.state.companionActive) enterCompanionMode();
    H.state.lastCircleRegion = pendingCircle || null;
    H.state.handRaiseBoardOpen = true;
    H.$('btn-hand-raise').classList.add('active');
    H.$('handraise-chalkboard').classList.add('open');
    H.$('btn-reopen-board').style.display = 'none';

    H.openSmallChalkboardWithAI({
      source: 'circle_ask',
      question: q,
      userQuery: query,
      circledRegion: pendingCircle || null
    });
  }

  async function submitCompanionBottomVoice() {
    if (!H.state.companionListening) return;
    H.state.companionManualSubmitting = true;
    H.$('comp-listen-label').textContent = '正在发送提问...';
    await H.stopVoiceRec(true);
    const captured = (H.state.companionSpeechBuffer || '').trim();
    if (H.state.companionListenMode === 'smallboard') {
      const val = hasValidCompanionVoice(captured) ? captured : '请老师再提示一步';
      stopCompanionListening();
      submitHandRaiseAnswer(val);
    } else {
      commitCompanionCircleQuestion(captured);
    }
  }

  function toggleHandRaiseMode(forceOff) {
    if (forceOff) {
      exitCompanionMode();
      return;
    }
    if (!H.state.companionActive) enterCompanionMode();
    const nextBoard = !H.state.handRaiseBoardOpen;
    H.state.handRaiseBoardOpen = nextBoard;
    H.$('btn-hand-raise').classList.toggle('active', nextBoard);
    H.$('handraise-chalkboard').classList.toggle('open', nextBoard);
    H.$('btn-reopen-board').style.display = 'none';

    if (nextBoard) {
      stopCompanionListening();
      H.state.lastCircleRegion = null;
      if (H.state.circleMode) toggleCircleMode(true);
      H.openSmallChalkboardWithAI({ source: 'handraise', question: H.getActiveQuestion() });
    } else {
      H.state.hrSessionToken++;
      stopCompanionListening();
      H.stopSpeak();
    }
  }

  async function submitHandRaiseAnswer(text) {
    const q = H.getActiveQuestion();
    if (!q) return;
    const val = String(text || '').trim();
    if (!val) return;
    const token = ++H.state.hrSessionToken;

    stopCompanionListening();
    H.stopSpeak();

    const oldThinking = H.$('hr-inline-thinking');
    if (oldThinking) oldThinking.remove();

    H.writeStepsToSmallChalkboard(q, [{ type: 'kv', label: '你的回答：', value: val }], { reset: false });

    const bulletsEl = H.$('hr-board-bullets');
    if (bulletsEl) {
      bulletsEl.insertAdjacentHTML('beforeend', '<div class="chalk-line" id="hr-inline-thinking" style="font-size:21px;line-height:34px;color:#cbd5e1;">AI老师正在点评并在小黑板继续板书...</div>');
      bulletsEl.scrollTop = bulletsEl.scrollHeight;
    }

    const res = await window.HomeworkEngine.generateHomeworkStepFeedback({
      mode: 'handraise',
      sceneType: 'companion_handraise',
      question: q,
      studentReply: val,
      circledRegion: H.state.lastCircleRegion || null,
      currentPrompt: H.state.hrCurrentPrompt,
      conversationKey: `hw_smallboard_${q.id}`
    });
    if (token !== H.state.hrSessionToken || !H.state.handRaiseBoardOpen) return;

    const thinkingEl = H.$('hr-inline-thinking');
    if (thinkingEl) thinkingEl.remove();

    const gp = (window.HomeworkEngine && typeof window.HomeworkEngine.getGradeTeachingProfile === 'function')
      ? window.HomeworkEngine.getGradeTeachingProfile()
      : null;
    const reply = (res && res.speechReply) || (q.handRaiseBoard && q.handRaiseBoard.followUpReply) || '思路清晰，顺着小黑板这一步我们继续往下看。';
    const stepsToWrite = (res && Array.isArray(res.chalkSteps) && res.chalkSteps.length)
      ? res.chalkSteps
      : [
          { type: 'bullet', text: reply },
          ...(res && res.isSolved ? [] : [{ type: 'question', text: (res && res.followUpQuestion) || '顺着这一步，你能算出下一步的结果吗？' }])
        ];
    H.writeStepsToSmallChalkboard(q, stepsToWrite, {
      reset: false,
      followUpQuestion: res && res.followUpQuestion
    });
    H.speakText(reply, {
      rate: (gp && gp.ttsRate) || 1.0,
      rateStr: (gp && gp.ttsRateStr) || '+2%',
      pitchStr: (gp && gp.ttsPitchStr) || '+2Hz',
      mutedDelay: 900,
      onEnd: () => {
        if (token !== H.state.hrSessionToken || !H.state.handRaiseBoardOpen || !H.state.companionActive) return;
        startCompanionListening({ mode: 'smallboard' });
      }
    });
  }

  /* ==================== 圈问功能 (点击圈问→画圈→圈完后出现收音中→自动打开小黑板板书) ==================== */
  function toggleCircleMode(forceOff, opts = {}) {
    const next = forceOff ? false : !H.state.circleMode;
    H.state.circleMode = next;
    if (next && !H.state.companionActive) enterCompanionMode();
    H.$('btn-circle-ask').classList.toggle('active', next || Boolean(opts.keepPending));
    H.$('circle-ask-canvas').classList.toggle('active', next);
    H.$('circle-guide-banner').classList.toggle('active', next);
    if (next) {
      stopCompanionListening();
      if (H.state.handRaiseBoardOpen) {
        H.state.handRaiseBoardOpen = false;
        H.$('handraise-chalkboard').classList.remove('open');
        H.$('btn-hand-raise').classList.remove('active');
      }
      resizeCircleCanvas();
      H.showToast('请在左侧题目区域画一个圈，圈完即可语音提问', 2200);
    } else if (!opts.keepPending) {
      stopCompanionListening();
    }
  }

  function resizeCircleCanvas() {
    const wrap = H.$('paper-canvas-wrap');
    const canvas = H.$('circle-ask-canvas');
    if (!wrap || !canvas) return;
    const rect = wrap.getBoundingClientRect();
    canvas.width = Math.max(100, Math.round(rect.width));
    canvas.height = Math.max(100, Math.round(rect.height));
  }

  function setupCircleCanvasDrawing() {
    const canvas = H.$('circle-ask-canvas');
    const ctx = canvas.getContext('2d');
    let drawing = false;
    let points = [];

    function getCanvasPt(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * canvas.width,
        y: ((e.clientY - rect.top) / rect.height) * canvas.height
      };
    }

    canvas.addEventListener('pointerdown', (e) => {
      if (!H.state.circleMode) return;
      drawing = true;
      points = [getCanvasPt(e)];
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!drawing || !H.state.circleMode) return;
      const pt = getCanvasPt(e);
      points.push(pt);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.beginPath();
      points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(56, 189, 248, 0.7)';
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.restore();
    });

    async function finishStroke() {
      if (!drawing) return;
      drawing = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (points.length < 4) return;

      let minX = canvas.width, minY = canvas.height, maxX = 0, maxY = 0;
      points.forEach(p => {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      });

      const normBox = {
        x: Math.max(0, minX / canvas.width - 0.02),
        y: Math.max(0, minY / canvas.height - 0.02),
        w: Math.max(0.14, Math.min(1, (maxX - minX) / canvas.width + 0.04)),
        h: Math.max(0.06, Math.min(1, (maxY - minY) / canvas.height + 0.04))
      };

      const cx = normBox.x + normBox.w / 2;
      const cy = normBox.y + normBox.h / 2;

      // 匹配离画圈中心最近的题目
      let matched = H.getActiveQuestion();
      let bestDist = Infinity;
      (H.state.sample.questions || []).forEach(q => {
        const qx = q.box.x + q.box.w / 2;
        const qy = q.box.y + q.box.h / 2;
        const d = Math.hypot(cx - qx, cy - qy);
        if (d < bestDist) {
          bestDist = d;
          matched = q;
        }
      });

      toggleCircleMode(true, { keepPending: true });
      if (matched && matched.id !== H.state.currentQuestionId) {
        H.selectQuestion(matched.id);
      }
      const cropDataUrl = await window.HomeworkEngine.cropImageRegion(H.state.sample.pageDataUrl, normBox);
      H.state.pendingCircleRegion = {
        hintLabel: matched ? matched.label : '框选区域',
        normBox,
        cropDataUrl
      };
      showPendingCircleHighlight(normBox);
      startCompanionListening();
    }

    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);
  }


  H.hidePendingCircleHighlight = hidePendingCircleHighlight;
  H.showPendingCircleHighlight = showPendingCircleHighlight;
  H.clearCompanionTimers = clearCompanionTimers;
  H.hasValidCompanionVoice = hasValidCompanionVoice;
  H.stopCompanionListening = stopCompanionListening;
  H.scheduleCompanionRearm = scheduleCompanionRearm;
  H.startCompanionBackgroundRec = startCompanionBackgroundRec;
  H.startCompanionListening = startCompanionListening;
  H.enterCompanionMode = enterCompanionMode;
  H.exitCompanionMode = exitCompanionMode;
  H.commitCompanionCircleQuestion = commitCompanionCircleQuestion;
  H.submitCompanionBottomVoice = submitCompanionBottomVoice;
  H.toggleHandRaiseMode = toggleHandRaiseMode;
  H.submitHandRaiseAnswer = submitHandRaiseAnswer;
  H.toggleCircleMode = toggleCircleMode;
  H.resizeCircleCanvas = resizeCircleCanvas;
  H.setupCircleCanvasDrawing = setupCircleCanvasDrawing;
})(window);
