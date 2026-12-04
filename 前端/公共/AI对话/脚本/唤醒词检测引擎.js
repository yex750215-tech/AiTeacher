/**
 * 威学100 语音唤醒词检测与被动守卫引擎 (前端/公共/AI对话/脚本/唤醒词检测引擎.js)
 */
(function (global) {
  'use strict';
  const ctx = (global.__AiDialogCtx = global.__AiDialogCtx || {});
  const updateDockOrbState = (...a) => ctx.updateDockOrbState(...a);
  const openWakeBar = (...a) => ctx.openWakeBar(...a);

  function hasAskedFileMicInTab() {
    return ctx.IS_FILE_PROTOCOL && typeof window.name === 'string' && window.name.indexOf(ctx.FILE_MIC_ASKED_TOKEN) !== -1;
  }

  function markAskedFileMicInTab() {
    if (!ctx.IS_FILE_PROTOCOL) return;
    try {
      if (typeof window.name !== 'string' || window.name.indexOf(ctx.FILE_MIC_ASKED_TOKEN) === -1) {
        window.name = (window.name ? window.name + '|' : '') + ctx.FILE_MIC_ASKED_TOKEN;
      }
    } catch (e) {}
  }

  function bindOneShotGestureArm() {
    if (ctx.rt.gestureArmBound || ctx.rt.micDeniedThisSession || hasAskedFileMicInTab()) return;
    ctx.rt.gestureArmBound = true;
    const resume = () => {
      ctx.rt.gestureArmBound = false;
      window.removeEventListener('pointerdown', resume, true);
      window.removeEventListener('keydown', resume, true);
      if (ctx.rt.audioContext && ctx.rt.audioContext.state === 'suspended') {
        try { ctx.rt.audioContext.resume(); } catch (e) {}
      }
      if (!ctx.rt.micDeniedThisSession && !hasAskedFileMicInTab() && ctx.state.wakeGuardEnabled && ctx.state.mode === 'idle') {
        startPassiveWakeGuard();
      }
    };
    window.addEventListener('pointerdown', resume, true);
    window.addEventListener('keydown', resume, true);
  }

  async function ensureMicAnalyser(explicitUserAction) {
    if (ctx.rt.micAnalyser && ctx.rt.mediaStream && ctx.rt.mediaStream.active) {
      if (ctx.rt.audioContext && ctx.rt.audioContext.state === 'suspended') {
        try { await ctx.rt.audioContext.resume(); } catch (e) {}
      }
      return ctx.rt.micAnalyser;
    }
    if (ctx.rt.micDeniedThisSession && !explicitUserAction) return null;
    if (hasAskedFileMicInTab() && !explicitUserAction) return null;
    if (ctx.rt.micRequestInFlight) return ctx.rt.micRequestInFlight;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return null;

    ctx.rt.micRequestInFlight = (async () => {
      try {
        markAskedFileMicInTab();
        ctx.rt.mediaStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1
          }
        });
        ctx.rt.micDeniedThisSession = false;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          ctx.rt.audioContext = new AudioCtx();
          if (ctx.rt.audioContext.state === 'suspended') {
            try { await ctx.rt.audioContext.resume(); } catch (e) {}
          }
          const source = ctx.rt.audioContext.createMediaStreamSource(ctx.rt.mediaStream);
          ctx.rt.micAnalyser = ctx.rt.audioContext.createAnalyser();
          ctx.rt.micAnalyser.fftSize = 256;
          source.connect(ctx.rt.micAnalyser);
          ctx.rt.micDataArray = new Uint8Array(ctx.rt.micAnalyser.frequencyBinCount);
        }
        return ctx.rt.micAnalyser;
      } catch (err) {
        const needsGesture = navigator.userActivation && !navigator.userActivation.hasBeenActive;
        if (needsGesture && !explicitUserAction && !hasAskedFileMicInTab()) {
          bindOneShotGestureArm();
        } else {
          ctx.rt.micDeniedThisSession = true;
          ctx.state.wakeGuardEnabled = false;
          ctx.state.wakeGuardState = 'denied';
          updateDockOrbState();
        }
        return null;
      } finally {
        ctx.rt.micRequestInFlight = null;
      }
    })();

    return ctx.rt.micRequestInFlight;
  }

  function triggerByWakeMatch(matchInfo) {
    if (ctx.state.mode !== 'idle' || !matchInfo || !matchInfo.matched) return;
    stopIdleVolumeLoop();
    stopPassiveWakeRecognition();
    fireWakeBurst();
    if (matchInfo.remainder && matchInfo.remainder.length >= 2) {
      openWakeBar('voice', matchInfo.remainder);
      setTimeout(() => {
        if (ctx.state.mode === 'wakebar') {
          ctx.finishSpeakingAndEnterFullscreen(matchInfo.remainder, { inputType: 'voice' });
        }
      }, 680);
    } else {
      openWakeBar('voice');
    }
  }

  function stopIdleVolumeLoop() {
    if (ctx.rt.idleVolumeRaf) {
      cancelAnimationFrame(ctx.rt.idleVolumeRaf);
      ctx.rt.idleVolumeRaf = null;
    }
    if (ctx.rt.idleWakeProcessorNode) {
      try { ctx.rt.idleWakeProcessorNode.disconnect(); } catch (e) {}
      if (ctx.rt.idleWakeProcessorNode._zeroGain) {
        try { ctx.rt.idleWakeProcessorNode._zeroGain.disconnect(); } catch (e) {}
      }
      ctx.rt.idleWakeProcessorNode.onaudioprocess = null;
      ctx.rt.idleWakeProcessorNode = null;
    }
    ctx.rt.idlePcmRing = [];
    document.documentElement.style.setProperty('--ai-idle-vol', '0');
  }

  async function verifyIdleWakeWordChunk(chunksSlice, sampleRate) {
    if (ctx.rt.idleWakeChecking || ctx.state.mode !== 'idle' || !ctx.state.wakeGuardEnabled) return;
    const nowMs = Date.now();
    if ((nowMs - ctx.rt.idleLastCheckAt) < 900) return;
    ctx.rt.idleLastCheckAt = nowMs;

    const bridge = await ctx.waitForAiBridge(200);
    if (!bridge || typeof bridge.checkHealth !== 'function') return;
    const health = await bridge.checkHealth(false);
    if (!health || !health.online || ctx.state.mode !== 'idle') return;

    ctx.rt.idleWakeChecking = true;
    try {
      const wav = bridge.encodeWav16k(chunksSlice, sampleRate);
      const recognized = await bridge.recognizeWavBlob(wav);
      if (ctx.state.mode !== 'idle') return;
      const hit = ctx.matchWakePhrase(recognized);
      if (hit) {
        triggerByWakeMatch(hit);
      }
    } catch (e) {
    } finally {
      ctx.rt.idleWakeChecking = false;
    }
  }

  async function startIdleVolumeLoop() {
    stopIdleVolumeLoop();
    const analyser = await ensureMicAnalyser(false);
    if (!analyser || !ctx.rt.micDataArray || ctx.state.mode !== 'idle' || !ctx.state.wakeGuardEnabled) return false;

    // 保留最近约 2.6 秒环形 PCM 缓存，仅在检测到说话后校验是否命中“你好AI助教/你好威学/你好萌兔”等唤醒词
    ctx.rt.idlePcmRing = [];
    if (ctx.rt.audioContext && ctx.rt.mediaStream && ctx.rt.mediaStream.active && typeof ctx.rt.audioContext.createScriptProcessor === 'function') {
      try {
        const src = ctx.rt.audioContext.createMediaStreamSource(ctx.rt.mediaStream);
        const zeroGain = ctx.rt.audioContext.createGain();
        zeroGain.gain.value = 0;
        ctx.rt.idleWakeProcessorNode = ctx.rt.audioContext.createScriptProcessor(4096, 1, 1);
        const maxRingChunks = Math.max(8, Math.ceil(((ctx.rt.audioContext.sampleRate || 48000) * 2.6) / 4096));
        ctx.rt.idleWakeProcessorNode.onaudioprocess = (ev) => {
          if (ctx.state.mode !== 'idle' || !ctx.state.wakeGuardEnabled) return;
          ctx.rt.idlePcmRing.push(new Float32Array(ev.inputBuffer.getChannelData(0)));
          if (ctx.rt.idlePcmRing.length > maxRingChunks) ctx.rt.idlePcmRing.shift();
        };
        ctx.rt.idleWakeProcessorNode._zeroGain = zeroGain;
        src.connect(ctx.rt.idleWakeProcessorNode);
        ctx.rt.idleWakeProcessorNode.connect(zeroGain);
        zeroGain.connect(ctx.rt.audioContext.destination);
      } catch (e) {
        ctx.rt.idleWakeProcessorNode = null;
      }
    }

    let noiseFloor = 8;
    let burstStart = 0;
    let lastVoiceAt = 0;
    let hasHeardBurst = false;
    let idleSmoothed = 0;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

    const tickIdle = () => {
      if (ctx.state.mode !== 'idle' || !ctx.state.wakeGuardEnabled || !ctx.rt.micAnalyser || !ctx.rt.micDataArray) {
        ctx.rt.idleVolumeRaf = null;
        return;
      }
      ctx.rt.micAnalyser.getByteFrequencyData(ctx.rt.micDataArray);
      let sum = 0;
      for (let i = 0; i < ctx.rt.micDataArray.length; i++) sum += ctx.rt.micDataArray[i];
      const avg = sum / ctx.rt.micDataArray.length;
      const now = performance.now();

      const threshold = Math.max(20, noiseFloor * 2.1 + 9);
      if (avg < noiseFloor + 10) {
        noiseFloor = noiseFloor * 0.97 + avg * 0.03;
      }

      const norm = Math.min(1, Math.max(0, (avg - noiseFloor) / 36));
      idleSmoothed = idleSmoothed * 0.72 + norm * 0.28;
      document.documentElement.style.setProperty('--ai-idle-vol', idleSmoothed.toFixed(3));

      if (avg > threshold) {
        if (!burstStart) burstStart = now;
        lastVoiceAt = now;
        if (now - burstStart >= 300) {
          hasHeardBurst = true;
        }
      } else {
        if (lastVoiceAt && now - lastVoiceAt > 300) {
          burstStart = 0;
        }
        const pauseMs = lastVoiceAt ? (now - lastVoiceAt) : 0;
        // 严禁仅靠音量盲目弹窗；若云端 WebSpeech 未生效，仅在停顿后静音检查唤醒词命中情况
        if (hasHeardBurst && pauseMs >= 460) {
          hasHeardBurst = false;
          burstStart = 0;
          lastVoiceAt = 0;
          const needLocalWakeCheck = ctx.IS_FILE_PROTOCOL || !SpeechRec || ctx.rt.webSpeechBroken || !ctx.rt.hasWebSpeechResult;
          if (needLocalWakeCheck && ctx.rt.idlePcmRing.length >= 4 && !ctx.rt.idleWakeChecking) {
            const snapshot = ctx.rt.idlePcmRing.slice();
            const sr = (ctx.rt.audioContext && ctx.rt.audioContext.sampleRate) || 48000;
            verifyIdleWakeWordChunk(snapshot, sr);
          }
        }
      }

      ctx.rt.idleVolumeRaf = requestAnimationFrame(tickIdle);
    };
    ctx.rt.idleVolumeRaf = requestAnimationFrame(tickIdle);
    return true;
  }

  // 常驻语音唤醒监听（单次授权后串联唤醒词识别：Web Speech + 本地 SenseVoice 双保险，绝不误唤醒）
  async function startPassiveWakeGuard() {
    if (!ctx.state.wakeGuardEnabled || ctx.state.mode !== 'idle') return;
    const micReady = await startIdleVolumeLoop();
    if (!micReady || ctx.state.mode !== 'idle' || !ctx.state.wakeGuardEnabled) return;

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (ctx.IS_FILE_PROTOCOL || !SpeechRec || ctx.rt.webSpeechBroken) {
      ctx.state.wakeGuardState = 'listening';
      updateDockOrbState();
      return;
    }

    stopPassiveWakeRecognition();
    try {
      ctx.rt.wakeRecognition = new SpeechRec();
      ctx.rt.wakeRecognition.lang = 'zh-CN';
      ctx.rt.wakeRecognition.interimResults = true;
      ctx.rt.wakeRecognition.continuous = true;

      ctx.rt.wakeRecognition.onstart = () => {
        ctx.rt.wakeRetryDelay = 450;
        ctx.state.wakeGuardState = 'listening';
        updateDockOrbState();
      };

      ctx.rt.wakeRecognition.onresult = (event) => {
        if (ctx.state.mode !== 'idle' || !ctx.state.wakeGuardEnabled) return;
        const startIdx = Math.max(0, event.resultIndex - 2);
        let transcript = '';
        for (let i = startIdx; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        const cleaned = transcript.trim();
        if (!cleaned) return;
        ctx.rt.hasWebSpeechResult = true;

        const hit = ctx.matchWakePhrase(cleaned);
        if (hit) {
          triggerByWakeMatch(hit);
        }
      };

      ctx.rt.wakeRecognition.onerror = (e) => {
        const err = e && e.error;
        if (err === 'network' || err === 'service-not-allowed' || err === 'audio-capture') {
          ctx.rt.webSpeechBroken = true;
          stopPassiveWakeRecognition();
        } else if (err === 'not-allowed') {
          bindOneShotGestureArm();
        }
      };

      ctx.rt.wakeRecognition.onend = () => {
        if (ctx.state.wakeGuardEnabled && ctx.state.mode === 'idle' && !ctx.rt.webSpeechBroken) {
          setTimeout(() => startPassiveWakeGuard(), ctx.rt.wakeRetryDelay);
        }
      };

      ctx.rt.wakeRecognition.start();
    } catch (e) {
      bindOneShotGestureArm();
    }
  }

  function stopPassiveWakeRecognition() {
    if (ctx.rt.wakeRecognition) {
      try {
        ctx.rt.wakeRecognition.onend = null;
        ctx.rt.wakeRecognition.stop();
      } catch (e) {}
      ctx.rt.wakeRecognition = null;
    }
  }

  function enablePassiveWakeGuard() {
    ctx.state.wakeGuardEnabled = true;
    ctx.state.wakeGuardState = 'arming';
    updateDockOrbState();
    startPassiveWakeGuard();
  }

  function disablePassiveWakeGuard() {
    ctx.state.wakeGuardEnabled = false;
    ctx.state.wakeGuardState = 'off';
    stopIdleVolumeLoop();
    stopPassiveWakeRecognition();
    updateDockOrbState();
  }

  function fireWakeBurst() {
    const ripple = document.getElementById('ai-voice-ripple-burst');
    if (ripple) {
      ripple.classList.remove('firing');
      void ripple.offsetWidth;
      ripple.classList.add('firing');
    }
  }

  function triggerVoiceWakeSimulation() {
    if (ctx.state.mode !== 'idle') return;
    fireWakeBurst();
    if (typeof window.showToast === 'function') {
      window.showToast('语音唤醒：“你好，AI助教”');
    }
    setTimeout(() => openWakeBar('voice'), 140);
  }


  ctx.hasAskedFileMicInTab = hasAskedFileMicInTab;
  ctx.markAskedFileMicInTab = markAskedFileMicInTab;
  ctx.bindOneShotGestureArm = bindOneShotGestureArm;
  ctx.ensureMicAnalyser = ensureMicAnalyser;
  ctx.triggerByWakeMatch = triggerByWakeMatch;
  ctx.stopIdleVolumeLoop = stopIdleVolumeLoop;
  ctx.verifyIdleWakeWordChunk = verifyIdleWakeWordChunk;
  ctx.startIdleVolumeLoop = startIdleVolumeLoop;
  ctx.startPassiveWakeGuard = startPassiveWakeGuard;
  ctx.stopPassiveWakeRecognition = stopPassiveWakeRecognition;
  ctx.enablePassiveWakeGuard = enablePassiveWakeGuard;
  ctx.disablePassiveWakeGuard = disablePassiveWakeGuard;
  ctx.fireWakeBurst = fireWakeBurst;
  ctx.triggerVoiceWakeSimulation = triggerVoiceWakeSimulation;
})(window);
