/**
 * 威学100 全屏 AI 对话流与语音播报控制器 (公共/AI对话/脚本/全屏对话控制.js)
 */
(function (global) {
  'use strict';
  const ctx = (global.__AiDialogCtx = global.__AiDialogCtx || {});

  function setFsOrbThinkingVisual(isThinking, bubbleText) {
    const stageEl = document.getElementById('ai-fs-orb-stage');
    const fsOrbEl = document.getElementById('fsOrb');
    const bubbleTextEl = document.getElementById('ai-fs-orb-bubble-text');
    if (bubbleTextEl && bubbleText) bubbleTextEl.textContent = bubbleText;
    if (isThinking) {
      if (stageEl) stageEl.classList.add('speaking');
      if (fsOrbEl) fsOrbEl.classList.add('speaking-active');
    } else if (!ctx.state.speakingMsgId) {
      if (stageEl) stageEl.classList.remove('speaking');
      if (fsOrbEl) fsOrbEl.classList.remove('speaking-active');
    }
  }

  async function waitForAiBridge(maxWaitMs = 900) {
    const start = Date.now();
    while (!window.AiBridge && (Date.now() - start) < maxWaitMs) {
      await new Promise(r => setTimeout(r, 40));
    }
    return window.AiBridge || null;
  }

  function showFsToast(msg, durationMs = 1800) {
    const toast = document.getElementById('ai-fs-toast');
    if (toast) {
      toast.textContent = msg || '';
      toast.classList.add('show');
      clearTimeout(ctx.rt.fsToastTimer);
      ctx.rt.fsToastTimer = setTimeout(() => {
        toast.classList.remove('show');
      }, durationMs);
      return;
    }
    if (typeof window.showToast === 'function') {
      window.showToast(msg, durationMs);
    }
  }

  function setInputBarVoiceState(isListening, liveTip) {
    const inputBar = document.getElementById('ai-fs-input-bar');
    const micBtn = document.getElementById('ai-fs-mic-btn');
    const textInput = document.getElementById('ai-fs-text-input');
    const defaultPlaceholder = ctx.DEFAULT_INPUT_PLACEHOLDER || '向 AI助教 提问学习问题，或语音输入';
    if (inputBar) inputBar.classList.toggle('is-voice-listening', Boolean(isListening));
    if (micBtn) {
      micBtn.classList.toggle('recording', Boolean(isListening));
      micBtn.title = isListening ? '正在聆听，点击结束并发送' : '点击开始语音输入';
    }
    if (textInput) {
      textInput.placeholder = isListening
        ? (liveTip || '正在聆听，请说话（再点麦克风结束）...')
        : defaultPlaceholder;
    }
  }

  function stopAllActiveVoiceAndSpeech() {
    if (ctx.rt.inPageRecorder) {
      try { ctx.rt.inPageRecorder.stop({ commit: false }); } catch (e) {}
      ctx.rt.inPageRecorder = null;
    }
    if (ctx.rt.inPageSpeechRec) {
      try {
        ctx.rt.inPageSpeechRec.onresult = null;
        ctx.rt.inPageSpeechRec.onerror = null;
        ctx.rt.inPageSpeechRec.onend = null;
        ctx.rt.inPageSpeechRec.abort();
      } catch (e) {}
      ctx.rt.inPageSpeechRec = null;
    }
    ctx.state.inPageListening = false;
    setInputBarVoiceState(false);
    if (ctx.rt.voiceAudioEl) {
      try {
        ctx.rt.voiceAudioEl.pause();
        ctx.rt.voiceAudioEl.currentTime = 0;
      } catch (e) {}
      ctx.rt.voiceAudioEl = null;
    }
    document.querySelectorAll('.ai-fs-voice-bubble.playing').forEach(el => el.classList.remove('playing'));
    clearTimeout(ctx.rt.speakFallbackTimer);
    ctx.rt.speakEpoch = (ctx.rt.speakEpoch || 0) + 1;
    if (window.TeacherVoice) window.TeacherVoice.stop();
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    ctx.state.speakingMsgId = null;
    const stageEl = document.getElementById('ai-fs-orb-stage');
    const fsOrbEl = document.getElementById('fsOrb');
    const hintEl = document.getElementById('ai-fs-orb-hint');
    if (stageEl) stageEl.classList.remove('speaking', 'listening');
    if (fsOrbEl) fsOrbEl.classList.remove('speaking-active', 'listening');
    if (hintEl) hintEl.textContent = '点击 AI助教 可继续语音对话';
  }

  function startNewDialogSession(opts = {}) {
    const isAlreadyEmptyNew = !opts.force && ctx.state.messages.length === 0;
    if (isAlreadyEmptyNew) {
      ctx.toggleHistoryDrawer(false);
      const inputEl = document.getElementById('ai-fs-text-input');
      if (inputEl) inputEl.focus();
      if (!opts.silent) showFsToast('当前已是新对话，直接语音或打字提问吧');
      return;
    }

    if (!opts.skipSave) {
      ctx.upsertCurrentDialogSession();
    }
    ctx.rt.sessionEpoch = (ctx.rt.sessionEpoch || 0) + 1;
    stopAllActiveVoiceAndSpeech();
    const studyCtx = typeof ctx.getCurrentStudyContext === 'function' ? ctx.getCurrentStudyContext() : { grade: '中六', maxAllowedGrade: '中六', allowedRangeText: '小一至中六', gradeLevel: 12 };
    ctx.rt.activeStudyGrade = studyCtx.grade;
    ctx.rt.fsConversationKey = 'tablet_ai_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    ctx.state.messages = [];

    const inputEl = document.getElementById('ai-fs-text-input');
    if (inputEl) {
      inputEl.value = '';
      inputEl.focus();
    }
    ctx.toggleHistoryDrawer(false);
    ctx.updateHistoryBadge();
    refreshChatStream(false, false);
    if (ctx.rt.historyDrawerOpen && typeof ctx.renderHistoryDrawer === 'function') {
      ctx.renderHistoryDrawer();
    }
    ctx.playChime('confirm');
    if (!opts.silent) showFsToast('已开启新对话');
  }

  async function askRealAiTurn(userText, existingTurnId, options = {}) {
    const q = String(userText || '').trim();
    if (!q) return;

    const turnEpoch = ctx.rt.sessionEpoch || 0;
    const studyCtx = typeof ctx.getCurrentStudyContext === 'function'
      ? ctx.getCurrentStudyContext()
      : { systemId: 'dse', systemName: '香港DSE考试体系', grade: '中六', gradeLevel: 12, maxAllowedLevel: 12, maxAllowedGrade: '中六', stageCapLevel: 12, stageCapGrade: '中六', allowedRangeText: '小一至中六' };
    ctx.rt.activeStudyGrade = studyCtx.grade;

    ctx.state.messages.forEach(m => {
      m.showSpeaker = false;
    });
    let turn = existingTurnId ? ctx.state.messages.find(m => m.id === existingTurnId) : null;
    const resolvedInputType = options.inputType === 'voice'
      ? 'voice'
      : (options.inputType === 'text' ? 'text' : ((turn && turn.inputType) || 'text'));
    const resolvedDur = resolvedInputType === 'voice'
      ? (options.durationSec || (turn && turn.durationSec) || ctx.estimateVoiceDuration(q))
      : 0;

    if (!turn) {
      const newId = 'turn-' + Date.now() + '-' + (ctx.state.messages.length + 1);
      turn = {
        id: newId,
        userVoice: q,
        inputType: resolvedInputType,
        durationSec: resolvedDur,
        aiText: '',
        isThinking: true,
        isBlocked: false,
        suggestedPrompts: [],
        thinkingText: '正在连接 AI助教 深度思考中...',
        showActions: false,
        showSpeaker: false
      };
      if (options.audioUrl && resolvedInputType === 'voice') turn._audioUrl = options.audioUrl;
      ctx.state.messages.push(turn);
    } else {
      turn.userVoice = q;
      turn.inputType = resolvedInputType;
      turn.durationSec = resolvedDur;
      if (options.audioUrl && resolvedInputType === 'voice') turn._audioUrl = options.audioUrl;
      turn.aiText = '';
      turn.isThinking = true;
      turn.isBlocked = false;
      turn.suggestedPrompts = [];
      turn.thinkingText = 'AI助教 正在深度思考中...';
      turn.showActions = false;
      turn.showSpeaker = false;
    }

    refreshChatStream(true, true);
    setFsOrbThinkingVisual(true, 'AI助教 正在认真思考...');

    const updateBubbleDom = (text, isToken) => {
      if (turnEpoch !== (ctx.rt.sessionEpoch || 0)) return;
      const bubble = document.querySelector(`[data-turn-bubble="${turn.id}"]`);
      if (!bubble) return;
      bubble.classList.toggle('thinking', !isToken);
      bubble.textContent = text;
      const stream = document.getElementById('ai-fs-chat-stream');
      if (stream) stream.scrollTop = stream.scrollHeight;
    };

    const bridge = await waitForAiBridge();
    if (turnEpoch !== (ctx.rt.sessionEpoch || 0)) return;

    let finalReply = '';
    let isBlocked = false;
    let suggestedPrompts = [];
    const historySnapshot = ctx.state.messages
      .filter(m => m.id !== turn.id && m.id !== 'turn-welcome' && m.id !== 'turn-new-welcome' && m.aiText && !m.isBlocked)
      .slice(-6);

    if (bridge && typeof bridge.ask === 'function') {
      const res = await bridge.ask({
        role: 'elf',
        userText: q,
        studyContext: studyCtx,
        history: historySnapshot,
        conversationKey: ctx.rt.fsConversationKey,
        onThinking: (status) => {
          if (turnEpoch !== (ctx.rt.sessionEpoch || 0)) return;
          turn.thinkingText = status || 'AI助教 正在思考中...';
          if (!turn.aiText) updateBubbleDom(turn.thinkingText, false);
        },
        onToken: (_delta, fullText) => {
          if (turnEpoch !== (ctx.rt.sessionEpoch || 0)) return;
          if (fullText) {
            turn.aiText = fullText;
            updateBubbleDom(fullText, true);
          }
        }
      });
      if (turnEpoch !== (ctx.rt.sessionEpoch || 0)) return;
      if (res && res.ok && res.reply) {
        finalReply = res.reply;
        isBlocked = Boolean(res.blocked);
        suggestedPrompts = Array.isArray(res.suggestedPrompts) ? res.suggestedPrompts : [];
      }
    }

    if (turnEpoch !== (ctx.rt.sessionEpoch || 0)) return;

    if (!finalReply) {
      if (typeof ctx.evaluateOfflineElfGuard === 'function' && typeof ctx.buildOfflineLearningReply === 'function') {
        const offlineGuard = ctx.evaluateOfflineElfGuard(q, studyCtx);
        isBlocked = Boolean(offlineGuard && !offlineGuard.allowed);
        suggestedPrompts = (offlineGuard && Array.isArray(offlineGuard.suggestedPrompts)) ? offlineGuard.suggestedPrompts : [];
        finalReply = ctx.buildOfflineLearningReply(q, studyCtx, offlineGuard);
      } else {
        finalReply = `我收到你的【${studyCtx.grade}】学习问题“${q}”啦！当前尚未连接到本地 AI助教 服务，请双击【双击启动平板首页.bat】开启真实 AI 答疑辅导哦！`;
      }
    }

    turn.isThinking = false;
    turn.isBlocked = isBlocked;
    turn.suggestedPrompts = isBlocked ? suggestedPrompts : [];
    turn.aiText = finalReply;
    turn.showActions = true;
    turn.showSpeaker = true;
    ctx.upsertCurrentDialogSession();
    refreshChatStream(true, false);
    if (ctx.state.autoSpeak) {
      speakText(finalReply, turn.id);
    } else {
      setFsOrbThinkingVisual(false);
    }
  }

  // 说完话 -> FLIP 飞跃过渡进入 AI助教 对话页面
  async function finishSpeakingAndEnterFullscreen(spokenText, options = {}) {
    if (ctx.state.mode === 'fullscreen') return;
    ctx.rt.sessionEpoch = (ctx.rt.sessionEpoch || 0) + 1;
    const entryEpoch = ctx.rt.sessionEpoch;
    ctx.rt.fsConversationKey = 'tablet_ai_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    ctx.rt.historyDrawerOpen = false;
    ctx.clearWakeInactivityTimers();
    const fromWakeBar = ctx.state.mode === 'wakebar';
    const capturedWavChunks = ctx.rt.wakePcmChunks.slice();
    const sampleRate = (ctx.rt.audioContext && ctx.rt.audioContext.sampleRate) || 48000;
    ctx.rt.wakePcmChunks = [];
    if (typeof ctx.stopIdleVolumeLoop === 'function') ctx.stopIdleVolumeLoop();
    if (typeof ctx.stopPassiveWakeRecognition === 'function') ctx.stopPassiveWakeRecognition();
    ctx.stopListening();
    ctx.playChime('confirm');

    const promptEl = document.getElementById('ai-wake-prompt-text');
    const statusTip = document.getElementById('ai-wake-status-tip');
    let trimmed = (spokenText || '').trim();
    if (trimmed && promptEl) {
      promptEl.textContent = `“${trimmed}”`;
    }
    if (statusTip) {
      statusTip.textContent = '进入 AI助教';
    }

    const inputType = (options && (options.inputType === 'voice' || options.inputType === 'text'))
      ? options.inputType
      : ((fromWakeBar || capturedWavChunks.length >= 4) ? 'voice' : 'text');

    let capturedDurationSec = (options && options.durationSec) || 0;
    if (capturedWavChunks.length > 0 && !capturedDurationSec) {
      let totalSamples = 0;
      for (let i = 0; i < capturedWavChunks.length; i++) totalSamples += capturedWavChunks[i].length;
      capturedDurationSec = Math.max(1, Math.min(60, Math.round(totalSamples / sampleRate)));
    }

    const shouldStartEmptyNewChat = !trimmed && capturedWavChunks.length < 4;
    const studyCtx = typeof ctx.getCurrentStudyContext === 'function' ? ctx.getCurrentStudyContext() : { grade: '中六' };
    ctx.rt.activeStudyGrade = studyCtx.grade;
    if (shouldStartEmptyNewChat) {
      ctx.state.messages = [];
      ctx.state.speakingMsgId = null;
    } else {
      const pendingDur = inputType === 'voice'
        ? (capturedDurationSec || (trimmed ? ctx.estimateVoiceDuration(trimmed) : 2))
        : 0;
      ctx.state.messages = [
        {
          id: 'turn-pending',
          userVoice: trimmed || '（正在识别你的语音...）',
          inputType,
          durationSec: pendingDur,
          aiText: '',
          isThinking: true,
          thinkingText: trimmed ? '正在连接 AI助教 思考中...' : '正在识别你刚才说的语音内容...',
          showActions: false,
          showSpeaker: false
        }
      ];
    }

    const wakeLayer = document.getElementById('ai-wake-layer');
    if (fromWakeBar && wakeLayer) {
      wakeLayer.classList.add('entering-fs');
    }

    const doEnter = async () => {
      if (entryEpoch !== (ctx.rt.sessionEpoch || 0)) return;
      ctx.state.mode = 'fullscreen';
      ctx.toggleHistoryDrawer(false);
      ctx.updateHistoryBadge();
      refreshChatStream(true, true);

      if (wakeLayer) {
        wakeLayer.classList.remove('active', 'entering-fs');
      }

      document.querySelectorAll(ctx.DOCK_ORB_SELECTOR).forEach(el => {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
      });

      const fsPage = document.getElementById('ai-fullscreen-page');
      const fsOrbStage = document.getElementById('ai-fs-orb-stage');

      if (fsPage) fsPage.classList.add('active');

      // FLIP：从图2 左侧球体位置 (left:144, bottom:28, 148px) 丝滑飞跃放大到全屏球体舞台 (left:210, bottom:165, 268px)
      if (fromWakeBar && fsOrbStage) {
        fsOrbStage.style.transition = 'none';
        fsOrbStage.style.transform = 'translate(-126px, 197px) scale(0.552)';
        void fsOrbStage.offsetWidth;
        fsOrbStage.style.transition = 'transform 0.56s cubic-bezier(0.22, 1, 0.36, 1)';
        fsOrbStage.style.transform = 'translate(0px, 0px) scale(1)';
      } else if (fsOrbStage) {
        fsOrbStage.style.transition = '';
        fsOrbStage.style.transform = '';
      }

      if (shouldStartEmptyNewChat) {
        setFsOrbThinkingVisual(false);
        const inputEl = document.getElementById('ai-fs-text-input');
        if (inputEl) inputEl.focus();
        return;
      }

      let capturedAudioUrl = '';
      if (capturedWavChunks.length >= 4) {
        const bridge = await waitForAiBridge();
        if (entryEpoch !== (ctx.rt.sessionEpoch || 0)) return;
        if (bridge) {
          const wav = bridge.encodeWav16k(capturedWavChunks, sampleRate);
          try { capturedAudioUrl = URL.createObjectURL(wav); } catch (e) {}
          const recognized = await bridge.recognizeWavBlob(wav);
          if (entryEpoch !== (ctx.rt.sessionEpoch || 0)) return;
          if (recognized && recognized.trim()) {
            trimmed = recognized.trim();
          }
        }
      }

      if (entryEpoch !== (ctx.rt.sessionEpoch || 0)) return;

      if (!trimmed) {
        const pendingTurn = ctx.state.messages[0];
        if (pendingTurn) {
          pendingTurn.userVoice = '（未听清语音）';
          pendingTurn.inputType = 'voice';
          pendingTurn.durationSec = capturedDurationSec || 1;
          pendingTurn.isThinking = false;
          pendingTurn.aiText = '刚刚没有听清你说的声音哦，请再点击左下角 AI助教 靠近麦克风说一次，或者直接在下方输入框打字问我吧！';
          pendingTurn.showActions = true;
          pendingTurn.showSpeaker = true;
          refreshChatStream(true, false);
          if (ctx.state.autoSpeak) {
            speakText(pendingTurn.aiText, pendingTurn.id);
          } else {
            setFsOrbThinkingVisual(false);
          }
        }
        return;
      }

      await askRealAiTurn(trimmed, 'turn-pending', {
        inputType,
        durationSec: capturedDurationSec || (inputType === 'voice' ? ctx.estimateVoiceDuration(trimmed) : 0),
        audioUrl: capturedAudioUrl
      });
    };

    if (fromWakeBar) {
      clearTimeout(ctx.rt.enterTimer);
      ctx.rt.enterTimer = setTimeout(doEnter, 190);
    } else {
      doEnter();
    }
  }

  function closeFullscreenPage() {
    ctx.upsertCurrentDialogSession();
    ctx.rt.sessionEpoch = (ctx.rt.sessionEpoch || 0) + 1;
    ctx.toggleHistoryDrawer(false);
    ctx.stopListening();
    stopAllActiveVoiceAndSpeech();
    clearTimeout(ctx.rt.enterTimer);
    ctx.playChime('close');
    if (document.body && document.body.getAttribute('data-standalone-ai') === 'true') {
      window.location.href = (ctx.ROOT_BASE || '../') + '首页/index.html';
      return;
    }

    ctx.state.mode = 'idle';
    const fsPage = document.getElementById('ai-fullscreen-page');
    if (fsPage) fsPage.classList.remove('active');

    const wakeLayer = document.getElementById('ai-wake-layer');
    if (wakeLayer) wakeLayer.classList.remove('active', 'entering-fs');

    document.querySelectorAll(ctx.DOCK_ORB_SELECTOR).forEach(el => {
      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
    });

    if (ctx.state.wakeGuardEnabled) {
      setTimeout(() => ctx.startPassiveWakeGuard(), 350);
    }
  }

  function refreshChatStream(scrollToBottom, animateLatest) {
    const stream = document.getElementById('ai-fs-chat-stream');
    if (!stream) return;
    stream.innerHTML = ctx.renderChatStreamHTML(Boolean(animateLatest));
    if (scrollToBottom) {
      stream.scrollTo({ top: stream.scrollHeight, behavior: 'smooth' });
    }
  }

  // 在全屏 AI助教 对话页内点击左侧 AI助教 或输入框麦克风继续真实语音收音对话
  async function triggerInPageFollowupVoice() {
    const hintEl = document.getElementById('ai-fs-orb-hint');
    const stageEl = document.getElementById('ai-fs-orb-stage');
    const fsOrbEl = document.getElementById('fsOrb');

    if (ctx.state.inPageListening && ctx.rt.inPageRecorder) {
      await ctx.rt.inPageRecorder.stop({ commit: true });
      return;
    }
    if (ctx.state.inPageListening && ctx.rt.inPageSpeechRec) {
      try { ctx.rt.inPageSpeechRec.stop(); } catch (e) {}
      return;
    }
    if (ctx.state.inPageListening) return;

    const listenEpoch = ctx.rt.sessionEpoch || 0;
    ctx.state.inPageListening = true;
    clearTimeout(ctx.rt.speakFallbackTimer);

    if (ctx.rt.voiceAudioEl) {
      try {
        ctx.rt.voiceAudioEl.pause();
        ctx.rt.voiceAudioEl.currentTime = 0;
      } catch (e) {}
      ctx.rt.voiceAudioEl = null;
    }
    document.querySelectorAll('.ai-fs-voice-bubble.playing').forEach(el => el.classList.remove('playing'));

    if (window.TeacherVoice) window.TeacherVoice.stop();
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    ctx.state.speakingMsgId = null;
    ctx.playChime('wake');

    if (stageEl) {
      stageEl.classList.remove('speaking');
      stageEl.classList.add('listening');
    }
    if (fsOrbEl) fsOrbEl.classList.add('listening', 'speaking-active');
    if (hintEl) hintEl.textContent = '正在收音中... 说完自动识别（再点可结束）';
    setInputBarVoiceState(true, '正在聆听，请说话（再点麦克风结束）...');

    const voiceStartedAt = Date.now();
    const resetVisual = (msgHint) => {
      ctx.state.inPageListening = false;
      ctx.rt.inPageRecorder = null;
      ctx.rt.inPageSpeechRec = null;
      setInputBarVoiceState(false);
      if (stageEl) stageEl.classList.remove('listening');
      if (fsOrbEl) fsOrbEl.classList.remove('listening', 'speaking-active');
      if (hintEl) hintEl.textContent = msgHint || '点击 AI助教 可继续语音对话';
    };

    const bridge = await waitForAiBridge();
    if (listenEpoch !== (ctx.rt.sessionEpoch || 0)) {
      resetVisual();
      return;
    }
    if (bridge && typeof bridge.createRecorder === 'function') {
      ctx.rt.inPageRecorder = bridge.createRecorder({
        continuous: false,
        silenceMs: 1600,
        maxDurationMs: 15000,
        onStateChange: (st, label) => {
          if (listenEpoch !== (ctx.rt.sessionEpoch || 0)) return;
          if (st === 'recognizing') {
            if (hintEl) hintEl.textContent = '正在识别你说的话...';
            setInputBarVoiceState(true, '正在识别你说的话...');
          } else if (st === 'listening' && label) {
            if (hintEl) hintEl.textContent = label + '（再点结束）';
            setInputBarVoiceState(true, label + '（再点麦克风结束）...');
          }
        },
        onInterim: (t) => {
          if (listenEpoch !== (ctx.rt.sessionEpoch || 0)) return;
          if (t) {
            if (hintEl) hintEl.textContent = `“${t}”`;
            setInputBarVoiceState(true, `“${t}”`);
          }
        },
        onResult: (finalText) => {
          if (listenEpoch !== (ctx.rt.sessionEpoch || 0)) {
            resetVisual();
            return;
          }
          const durationSec = Math.max(1, Math.min(60, Math.round((Date.now() - voiceStartedAt) / 1000)));
          resetVisual('点击 AI助教 可继续语音对话');
          askRealAiTurn(finalText, null, { inputType: 'voice', durationSec });
        },
        onError: (_code, msg) => {
          if (listenEpoch !== (ctx.rt.sessionEpoch || 0)) {
            resetVisual();
            return;
          }
          resetVisual(msg || '未听清语音，请再试或下方输入');
          if (msg) showFsToast(msg, 2200);
        }
      });
      const started = await ctx.rt.inPageRecorder.start();
      if (listenEpoch !== (ctx.rt.sessionEpoch || 0)) {
        if (ctx.rt.inPageRecorder) {
          try { ctx.rt.inPageRecorder.stop({ commit: false }); } catch (e) {}
        }
        resetVisual();
        return;
      }
      if (!started) {
        resetVisual('麦克风不可用，请直接打字提问');
        showFsToast('未能开启麦克风，请检查浏览器麦克风权限或直接打字提问', 2400);
      }
      return;
    }

    // 兜底 Web Speech API（若 ai-client.js 尚未加载完成）
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!ctx.IS_FILE_PROTOCOL && SpeechRec && !ctx.rt.webSpeechBroken && !ctx.rt.micDeniedThisSession) {
      let settled = false;
      try {
        const rec = new SpeechRec();
        ctx.rt.inPageSpeechRec = rec;
        rec.lang = 'zh-CN';
        rec.interimResults = true;
        rec.continuous = false;
        let lastText = '';
        rec.onresult = (ev) => {
          if (listenEpoch !== (ctx.rt.sessionEpoch || 0)) return;
          let t = '';
          for (let i = ev.resultIndex; i < ev.results.length; i++) t += ev.results[i][0].transcript;
          if (t) {
            lastText = t;
            if (hintEl) hintEl.textContent = `“${t}”`;
            setInputBarVoiceState(true, `“${t}”`);
          }
          if (ev.results[0] && ev.results[0].isFinal && !settled) {
            settled = true;
            const durationSec = Math.max(1, Math.min(60, Math.round((Date.now() - voiceStartedAt) / 1000)));
            resetVisual();
            askRealAiTurn(t, null, { inputType: 'voice', durationSec });
          }
        };
        rec.onerror = () => {
          if (!settled) {
            settled = true;
            resetVisual('未检测到清晰语音，请在下方输入文字提问');
            if (listenEpoch === (ctx.rt.sessionEpoch || 0)) {
              showFsToast('未检测到清晰语音，请直接打字提问', 2200);
            }
          }
        };
        rec.onend = () => {
          if (!settled) {
            settled = true;
            const durationSec = Math.max(1, Math.min(60, Math.round((Date.now() - voiceStartedAt) / 1000)));
            resetVisual();
            if (lastText && listenEpoch === (ctx.rt.sessionEpoch || 0)) {
              askRealAiTurn(lastText, null, { inputType: 'voice', durationSec });
            }
          }
        };
        rec.start();
        return;
      } catch (e) {
        ctx.rt.inPageSpeechRec = null;
      }
    }

    resetVisual('当前为离线预览，请在下方输入问题或通过启动脚本打开');
    showFsToast('当前为离线预览，请通过【双击启动平板首页.bat】启用语音输入，或直接打字提问', 2600);
  }

  function updateAutoSpeakUI() {
    const btn = document.getElementById('ai-fs-auto-speak-btn');
    if (!btn) return;
    const enabled = Boolean(ctx.state.autoSpeak);
    btn.classList.toggle('active', enabled);
    btn.setAttribute('aria-checked', enabled ? 'true' : 'false');
    btn.title = enabled ? '点击关闭回复自动播报' : '点击开启回复自动播报';
  }

  function toggleAutoSpeak(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !ctx.state.autoSpeak;
    ctx.state.autoSpeak = Boolean(next);
    if (typeof ctx.saveAutoSpeakPref === 'function') {
      ctx.saveAutoSpeakPref(ctx.state.autoSpeak);
    }
    updateAutoSpeakUI();
    if (!ctx.state.autoSpeak && ctx.state.speakingMsgId) {
      stopSpeaking();
    }
    showFsToast(ctx.state.autoSpeak ? '已开启自动播报' : '已关闭自动播报');
  }

  function stopSpeaking() {
    ctx.rt.speakEpoch = (ctx.rt.speakEpoch || 0) + 1;
    clearTimeout(ctx.rt.speakFallbackTimer);
    ctx.rt.speakFallbackTimer = null;
    if (window.TeacherVoice) window.TeacherVoice.stop();
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    ctx.state.speakingMsgId = null;
    const stageEl = document.getElementById('ai-fs-orb-stage');
    const fsOrbEl = document.getElementById('fsOrb');
    if (stageEl) stageEl.classList.remove('speaking');
    if (fsOrbEl) fsOrbEl.classList.remove('speaking-active');
    refreshChatStream(false, false);
  }

  function speakText(text, msgId) {
    clearTimeout(ctx.rt.speakFallbackTimer);
    const mySpeakEpoch = (ctx.rt.speakEpoch = (ctx.rt.speakEpoch || 0) + 1);
    ctx.state.speakingMsgId = msgId;
    const stageEl = document.getElementById('ai-fs-orb-stage');
    const fsOrbEl = document.getElementById('fsOrb');
    const bubbleTextEl = document.getElementById('ai-fs-orb-bubble-text');
    if (bubbleTextEl) {
      const clean = (text || '').trim();
      bubbleTextEl.textContent = clean.length > 26 ? clean.slice(0, 26) + '…' : (clean || '正在语音回答中...');
    }
    if (stageEl) stageEl.classList.add('speaking');
    if (fsOrbEl) fsOrbEl.classList.add('speaking-active');
    refreshChatStream(false, false);

    const stopSpeakingVisual = () => {
      if (mySpeakEpoch !== ctx.rt.speakEpoch) return;
      clearTimeout(ctx.rt.speakFallbackTimer);
      ctx.rt.speakFallbackTimer = null;
      ctx.state.speakingMsgId = null;
      if (stageEl) stageEl.classList.remove('speaking');
      if (fsOrbEl) fsOrbEl.classList.remove('speaking-active');
      refreshChatStream(false, false);
    };

    const estimatedMs = Math.min(9500, Math.max(2200, ((text || '').length) * 190));

    if (window.TeacherVoice) {
      window.TeacherVoice.speak(text, {
        onEnd: stopSpeakingVisual
      });
      ctx.rt.speakFallbackTimer = setTimeout(stopSpeakingVisual, estimatedMs + 2000);
      return;
    }

    if (!('speechSynthesis' in window)) {
      ctx.rt.speakFallbackTimer = setTimeout(stopSpeakingVisual, estimatedMs);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-CN';
      utter.rate = 1.05;
      utter.pitch = 1.15;
      const voices = window.speechSynthesis.getVoices();
      const zhVoice = voices.find(v => v.lang && v.lang.startsWith('zh') && (v.name.includes('Xiaoxiao') || v.name.includes('晓晓') || v.name.includes('Xiaoyi') || v.name.includes('Natural')))
        || voices.find(v => v.lang && v.lang.startsWith('zh'));
      if (zhVoice) utter.voice = zhVoice;

      utter.onend = stopSpeakingVisual;
      utter.onerror = stopSpeakingVisual;
      window.speechSynthesis.speak(utter);
      ctx.rt.speakFallbackTimer = setTimeout(stopSpeakingVisual, estimatedMs + 1200);
    } catch (e) {
      ctx.rt.speakFallbackTimer = setTimeout(stopSpeakingVisual, estimatedMs);
    }
  }

  // 进入页面即自动开启语音唤醒监听（说“你好，AI助教”触发；file:// 下同一标签页切页/刷新不重复弹窗）
  function tryAutoArmWakeGuard() {
    if (document.body && document.body.getAttribute('data-standalone-ai') === 'true') return;
    if (ctx.hasAskedFileMicInTab()) {
      ctx.state.wakeGuardEnabled = false;
      ctx.updateDockOrbState();
      return;
    }
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'microphone' }).then((res) => {
        if (res.state === 'denied') {
          ctx.state.wakeGuardEnabled = false;
          ctx.state.wakeGuardState = 'denied';
          ctx.updateDockOrbState();
        } else {
          ctx.enablePassiveWakeGuard();
        }
      }).catch(() => {
        ctx.enablePassiveWakeGuard();
      });
    } else {
      ctx.enablePassiveWakeGuard();
    }
  }

  window.TabletAIAssistant = {
    openWakeBar: (src, text) => ctx.openWakeBar(src || 'api', text),
    closeWakeBar: () => ctx.closeWakeBar(),
    triggerVoiceWake: (phrase) => ctx.triggerVoiceWakeSimulation(phrase),
    enableVoiceWake: () => ctx.enablePassiveWakeGuard(),
    disableVoiceWake: () => ctx.disablePassiveWakeGuard(),
    enterFullscreen: finishSpeakingAndEnterFullscreen,
    newChat: (opts) => startNewDialogSession(opts),
    closeFullscreen: closeFullscreenPage
  };

  // 若通过 file:// 打开且本地 8766 服务正在运行，自动跳转至 http://localhost:8766（使浏览器永久记住麦克风权限，只弹窗一次）
  async function tryRedirectToLocalOrigin() {
    if (window.location.protocol !== 'file:') return false;
    const rawPath = decodeURIComponent(window.location.pathname || '');
    const match = rawPath.match(/\/((?:科目\/)?(?:首页|数学|语文|英语|经济|地理)|宠物|AI老师(?:\/(?:AI对话|口语|写作|作业批改|学情诊断|一对一辅导))?|个人中心)\/index\.html$/);
    if (!match) return false;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 240);
      const resp = await fetch('http://127.0.0.1:8766/api/health', { signal: ctrl.signal });
      clearTimeout(timer);
      if (resp && resp.ok) {
        const target = 'http://localhost:8766/' + match[1].split('/').map(encodeURIComponent).join('/') + '/index.html' + (window.location.search || '');
        window.location.replace(target);
        return true;
      }
    } catch (e) {}
    return false;
  }

  async function init() {
    if (await tryRedirectToLocalOrigin()) return;
    if (typeof ctx.getCurrentStudyContext === 'function') {
      ctx.rt.activeStudyGrade = ctx.getCurrentStudyContext().grade;
    }
    ctx.mountDOM();
    ctx.updateDockOrbState();
    updateAutoSpeakUI();
    tryAutoArmWakeGuard();

    const params = new URLSearchParams(window.location.search);
    if (document.body && document.body.getAttribute('data-standalone-ai') === 'true') {
      finishSpeakingAndEnterFullscreen(params.get('q') || '');
    } else if (params.get('ai') === 'wake') {
      ctx.openWakeBar('param');
    } else if (params.get('ai') === 'chat') {
      finishSpeakingAndEnterFullscreen(params.get('q') || '');
    }
  }

  function syncStudyContextChanges() {
    const studyCtx = typeof ctx.getCurrentStudyContext === 'function' ? ctx.getCurrentStudyContext() : null;
    if (!studyCtx) return;
    const prevGrade = ctx.rt.activeStudyGrade;
    if (prevGrade === studyCtx.grade) return;
    ctx.rt.activeStudyGrade = studyCtx.grade;

    if (typeof ctx.refreshWakeQuickPrompts === 'function') {
      ctx.refreshWakeQuickPrompts(studyCtx);
    }
    if (typeof ctx.updateHistoryBadge === 'function') {
      ctx.updateHistoryBadge();
    }
    if (ctx.rt.historyDrawerOpen && typeof ctx.renderHistoryDrawer === 'function') {
      ctx.renderHistoryDrawer();
    }
  }

  ctx.syncStudyContextChanges = syncStudyContextChanges;
  ctx.setInputBarVoiceState = setInputBarVoiceState;
  ctx.showFsToast = showFsToast;
  ctx.stopAllActiveVoiceAndSpeech = stopAllActiveVoiceAndSpeech;
  ctx.startNewDialogSession = startNewDialogSession;
  ctx.setFsOrbThinkingVisual = setFsOrbThinkingVisual;
  ctx.waitForAiBridge = waitForAiBridge;
  ctx.askRealAiTurn = askRealAiTurn;
  ctx.finishSpeakingAndEnterFullscreen = finishSpeakingAndEnterFullscreen;
  ctx.closeFullscreenPage = closeFullscreenPage;
  ctx.refreshChatStream = refreshChatStream;
  ctx.triggerInPageFollowupVoice = triggerInPageFollowupVoice;
  ctx.updateAutoSpeakUI = updateAutoSpeakUI;
  ctx.toggleAutoSpeak = toggleAutoSpeak;
  ctx.stopSpeaking = stopSpeaking;
  ctx.speakText = speakText;
  ctx.tryAutoArmWakeGuard = tryAutoArmWakeGuard;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
