/**
 * 威学100 语音唤醒条交互与录音识别控制 (前端/公共/AI对话/脚本/唤醒条录音控制.js)
 */
(function (global) {
  'use strict';
  const ctx = (global.__AiDialogCtx = global.__AiDialogCtx || {});
  const updateDockOrbState = (...a) => ctx.updateDockOrbState(...a);
  const ensureMicAnalyser = (...a) => ctx.ensureMicAnalyser(...a);
  const stopIdleVolumeLoop = (...a) => ctx.stopIdleVolumeLoop(...a);
  const stopPassiveWakeRecognition = (...a) => ctx.stopPassiveWakeRecognition(...a);
  const startPassiveWakeGuard = (...a) => ctx.startPassiveWakeGuard(...a);
  const fireWakeBurst = (...a) => ctx.fireWakeBurst(...a);

  function clearWakeInactivityTimers() {
    if (ctx.rt.wakeTimeoutTimer) {
      clearTimeout(ctx.rt.wakeTimeoutTimer);
      ctx.rt.wakeTimeoutTimer = null;
    }
    if (ctx.rt.wakeCountdownTimer) {
      clearInterval(ctx.rt.wakeCountdownTimer);
      ctx.rt.wakeCountdownTimer = null;
    }
    if (ctx.rt.wakeExitCloseTimer) {
      clearTimeout(ctx.rt.wakeExitCloseTimer);
      ctx.rt.wakeExitCloseTimer = null;
    }
  }

  function handleWakeIdleTimeout() {
    if (ctx.state.mode !== 'wakebar' || ctx.rt.hasDetectedVoice) return;
    clearWakeInactivityTimers();
    stopListening();

    const wakeLayer = document.getElementById('ai-wake-layer');
    const promptEl = document.getElementById('ai-wake-prompt-text');
    const statusTip = document.getElementById('ai-wake-status-tip');
    const exitText = '10秒未收到指令，AI助教 先退出啦，需要我再叫我哦～';
    const exitVoice = '10秒没有收到指令，AI助教 先退下啦，需要我再叫我哦！';

    if (wakeLayer) wakeLayer.classList.add('exiting-timeout');
    if (promptEl) {
      promptEl.classList.add('is-timeout');
      promptEl.textContent = exitText;
    }
    if (statusTip) statusTip.textContent = '已退出';
    if (typeof window.showToast === 'function') {
      window.showToast('10秒未收到指令，AI助教 已退出唤醒');
    }

    let closed = false;
    const finishExit = () => {
      if (closed) return;
      closed = true;
      clearWakeInactivityTimers();
      if (ctx.state.mode === 'wakebar') {
        closeWakeBar();
      }
    };

    if (window.TeacherVoice) {
      window.TeacherVoice.speak(exitVoice, {
        onEnd: () => {
          ctx.rt.wakeExitCloseTimer = setTimeout(finishExit, 220);
        }
      });
      ctx.rt.wakeExitCloseTimer = setTimeout(finishExit, 4800);
      return;
    }

    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(exitVoice);
        utter.lang = 'zh-CN';
        utter.rate = 1.05;
        utter.pitch = 1.15;
        const voices = window.speechSynthesis.getVoices();
        const zhVoice = voices.find(v => v.lang && v.lang.startsWith('zh') && (v.name.includes('Xiaoxiao') || v.name.includes('晓晓') || v.name.includes('Xiaoyi') || v.name.includes('Natural')))
          || voices.find(v => v.lang && v.lang.startsWith('zh'));
        if (zhVoice) utter.voice = zhVoice;
        utter.onend = () => {
          ctx.rt.wakeExitCloseTimer = setTimeout(finishExit, 220);
        };
        utter.onerror = () => {
          ctx.rt.wakeExitCloseTimer = setTimeout(finishExit, 1400);
        };
        window.speechSynthesis.speak(utter);
        // 兜底防止部分系统 speechSynthesis 不触发 onend
        ctx.rt.wakeExitCloseTimer = setTimeout(finishExit, 4200);
        return;
      } catch (e) {}
    }

    ctx.rt.wakeExitCloseTimer = setTimeout(finishExit, 1800);
  }

  function startWakeInactivityCountdown() {
    clearWakeInactivityTimers();
    let remainingSec = 10;
    const statusTip = document.getElementById('ai-wake-status-tip');
    if (statusTip) statusTip.textContent = `聆听中 · ${remainingSec}s`;

    ctx.rt.wakeCountdownTimer = setInterval(() => {
      if (ctx.state.mode !== 'wakebar' || ctx.rt.hasDetectedVoice) {
        clearInterval(ctx.rt.wakeCountdownTimer);
        ctx.rt.wakeCountdownTimer = null;
        return;
      }
      remainingSec -= 1;
      if (remainingSec > 0 && statusTip) {
        statusTip.textContent = `聆听中 · ${remainingSec}s`;
      }
    }, 1000);

    ctx.rt.wakeTimeoutTimer = setTimeout(() => {
      handleWakeIdleTimeout();
    }, 10000);
  }

  // 打开图2 下方区域（包含声波涟漪 + 球体跃升 + 胶囊展开）
  function openWakeBar(source, prefillText) {
    if (ctx.state.mode === 'wakebar' || ctx.state.mode === 'fullscreen') return;
    stopIdleVolumeLoop();
    stopPassiveWakeRecognition();
    clearTimeout(ctx.rt.enterTimer);
    clearWakeInactivityTimers();

    ctx.state.mode = 'wakebar';
    ctx.state.spokenText = prefillText || '';

    ctx.playChime('wake');
    fireWakeBurst();

    const wakeLayer = document.getElementById('ai-wake-layer');
    const promptEl = document.getElementById('ai-wake-prompt-text');
    const statusTip = document.getElementById('ai-wake-status-tip');

    if (typeof ctx.refreshWakeQuickPrompts === 'function') {
      ctx.refreshWakeQuickPrompts();
    }
    if (wakeLayer) {
      wakeLayer.classList.remove('entering-fs', 'exiting-timeout');
      wakeLayer.querySelectorAll('.ai-wake-pill.selected').forEach(p => p.classList.remove('selected'));
    }
    if (promptEl) {
      promptEl.classList.remove('is-timeout');
      promptEl.textContent = prefillText ? `“${prefillText}”` : '我是 AI助教，你可以对我说';
    }
    if (statusTip) {
      statusTip.textContent = prefillText ? '正在进入...' : '聆听中 · 10s';
    }

    // 隐藏底座原始图1静态球（用图2 跃升后的图1同款球无缝接管）
    document.querySelectorAll(ctx.DOCK_ORB_SELECTOR).forEach(el => {
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
    });

    if (wakeLayer) {
      void wakeLayer.offsetWidth;
      wakeLayer.classList.add('active');
    }

    if (!prefillText) {
      startWakeInactivityCountdown();
      startListeningForWakeBar();
    }
  }

  function closeWakeBar() {
    clearWakeInactivityTimers();
    stopListening();
    clearTimeout(ctx.rt.enterTimer);
    ctx.state.mode = 'idle';
    ctx.playChime('close');

    const wakeLayer = document.getElementById('ai-wake-layer');
    if (wakeLayer) {
      wakeLayer.classList.remove('active', 'entering-fs', 'exiting-timeout');
    }
    const promptEl = document.getElementById('ai-wake-prompt-text');
    if (promptEl) promptEl.classList.remove('is-timeout');

    setTimeout(() => {
      if (ctx.state.mode !== 'idle') return;
      document.querySelectorAll(ctx.DOCK_ORB_SELECTOR).forEach(el => {
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
      });
      if (ctx.state.wakeGuardEnabled) {
        startPassiveWakeGuard();
      }
    }, 180);
  }

  // 启动实时声音振幅 & 语音识别循环
  async function startListeningForWakeBar() {
    stopListening();
    ctx.state.isListening = true;
    ctx.rt.hasDetectedVoice = false;
    ctx.rt.smoothedVol = 0.14;

    const promptEl = document.getElementById('ai-wake-prompt-text');
    const statusTip = document.getElementById('ai-wake-status-tip');
    const wakeOrbEl = document.getElementById('wakeOrb');

    // 1. 优先复用并强制激活已授权麦克风流（用户点击唤醒时可解锁 AudioContext）
    const analyser = await ensureMicAnalyser(true);
    if (ctx.state.mode !== 'wakebar') return;
    if (ctx.rt.audioContext && ctx.rt.audioContext.state === 'suspended') {
      try { await ctx.rt.audioContext.resume(); } catch (e) {}
    }

    // 1.5 并行缓存高质量 PCM 数据块（通过静音增益节点输出，避免回声；交给本地 SenseVoice 精准识别）
    ctx.rt.wakePcmChunks = [];
    if (ctx.rt.audioContext && ctx.rt.mediaStream && ctx.rt.mediaStream.active && typeof ctx.rt.audioContext.createScriptProcessor === 'function') {
      try {
        const srcNode = ctx.rt.audioContext.createMediaStreamSource(ctx.rt.mediaStream);
        const zeroGain = ctx.rt.audioContext.createGain();
        zeroGain.gain.value = 0;
        ctx.rt.wakeProcessorNode = ctx.rt.audioContext.createScriptProcessor(4096, 1, 1);
        ctx.rt.wakeProcessorNode.onaudioprocess = (ev) => {
          if (ctx.state.mode === 'wakebar' && ctx.state.isListening) {
            ctx.rt.wakePcmChunks.push(new Float32Array(ev.inputBuffer.getChannelData(0)));
          }
        };
        ctx.rt.wakeProcessorNode._zeroGain = zeroGain;
        srcNode.connect(ctx.rt.wakeProcessorNode);
        ctx.rt.wakeProcessorNode.connect(zeroGain);
        zeroGain.connect(ctx.rt.audioContext.destination);
      } catch (e) {
        ctx.rt.wakeProcessorNode = null;
      }
    }

    // 2. Web Speech API 实时字幕显示（continuous=true 防止停顿截断；最终优先走本地 SenseVoice 识别完整录音）
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!ctx.IS_FILE_PROTOCOL && analyser && SpeechRec && !ctx.rt.webSpeechBroken && !ctx.rt.micDeniedThisSession) {
      try {
        ctx.rt.recognition = new SpeechRec();
        ctx.rt.recognition.lang = 'zh-CN';
        ctx.rt.recognition.interimResults = true;
        ctx.rt.recognition.continuous = true;

        ctx.rt.recognition.onresult = (event) => {
          let transcript = '';
          for (let i = 0; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript;
          }
          transcript = transcript.trim();
          if (transcript) {
            ctx.state.spokenText = transcript;
            ctx.rt.hasDetectedVoice = true;
            clearWakeInactivityTimers();
            if (promptEl) promptEl.textContent = `“${transcript}”`;
            if (wakeOrbEl) wakeOrbEl.classList.add('speaking-active');
          }
        };

        ctx.rt.recognition.onerror = (e) => {
          if (e && (e.error === 'network' || e.error === 'service-not-allowed')) {
            ctx.rt.webSpeechBroken = true;
          }
        };
        ctx.rt.recognition.start();
      } catch (e) {}
    }

    let wakeNoiseFloor = 10;
    const wakeStartedAt = performance.now();
    const tickVolume = () => {
      if (ctx.state.mode !== 'wakebar') return;
      let targetVol = 0.14;

      if (analyser && ctx.rt.micDataArray) {
        analyser.getByteFrequencyData(ctx.rt.micDataArray);
        let sum = 0;
        for (let i = 0; i < ctx.rt.micDataArray.length; i++) sum += ctx.rt.micDataArray[i];
        const avg = sum / ctx.rt.micDataArray.length;
        if (avg < wakeNoiseFloor + 9) {
          wakeNoiseFloor = wakeNoiseFloor * 0.94 + avg * 0.06;
        }
        const speechThreshold = Math.max(18, wakeNoiseFloor * 1.85 + 7);
        targetVol = Math.min(1, Math.max(0.08, (avg - wakeNoiseFloor) / 40));

        if (avg > speechThreshold) {
          ctx.rt.hasDetectedVoice = true;
          clearWakeInactivityTimers();
          if (statusTip) statusTip.textContent = '正在收音 · 请继续说...';
          if (wakeOrbEl) wakeOrbEl.classList.add('speaking-active');
          if (ctx.rt.silenceTimer) {
            clearTimeout(ctx.rt.silenceTimer);
            ctx.rt.silenceTimer = null;
          }
        } else {
          if (wakeOrbEl) wakeOrbEl.classList.remove('speaking-active');
          if (ctx.rt.hasDetectedVoice && (performance.now() - wakeStartedAt) > 900 && !ctx.rt.silenceTimer) {
            ctx.rt.silenceTimer = setTimeout(() => {
              if (ctx.state.mode === 'wakebar') {
                ctx.finishSpeakingAndEnterFullscreen(ctx.state.spokenText, { inputType: 'voice' });
              }
            }, 1550);
          }
        }
      } else {
        ctx.rt.idleWavePhase += 0.08;
        targetVol = 0.14 + Math.sin(ctx.rt.idleWavePhase) * 0.08 + Math.sin(ctx.rt.idleWavePhase * 2.3) * 0.05;
      }

      ctx.rt.smoothedVol = ctx.rt.smoothedVol * 0.72 + targetVol * 0.28;
      document.documentElement.style.setProperty('--ai-vol', ctx.rt.smoothedVol.toFixed(3));
      ctx.rt.volumeRaf = requestAnimationFrame(tickVolume);
    };
    ctx.rt.volumeRaf = requestAnimationFrame(tickVolume);
  }

  function stopListening() {
    ctx.state.isListening = false;
    if (ctx.rt.silenceTimer) {
      clearTimeout(ctx.rt.silenceTimer);
      ctx.rt.silenceTimer = null;
    }
    if (ctx.rt.volumeRaf) {
      cancelAnimationFrame(ctx.rt.volumeRaf);
      ctx.rt.volumeRaf = null;
    }
    const wakeOrbEl = document.getElementById('wakeOrb');
    if (wakeOrbEl) wakeOrbEl.classList.remove('speaking-active');
    document.documentElement.style.setProperty('--ai-vol', '0.12');

    if (ctx.rt.recognition) {
      try { ctx.rt.recognition.stop(); } catch (e) {}
      ctx.rt.recognition = null;
    }
    if (ctx.rt.wakeProcessorNode) {
      try { ctx.rt.wakeProcessorNode.disconnect(); } catch (e) {}
      if (ctx.rt.wakeProcessorNode._zeroGain) {
        try { ctx.rt.wakeProcessorNode._zeroGain.disconnect(); } catch (e) {}
      }
      ctx.rt.wakeProcessorNode.onaudioprocess = null;
      ctx.rt.wakeProcessorNode = null;
    }
  }


  ctx.clearWakeInactivityTimers = clearWakeInactivityTimers;
  ctx.handleWakeIdleTimeout = handleWakeIdleTimeout;
  ctx.startWakeInactivityCountdown = startWakeInactivityCountdown;
  ctx.openWakeBar = openWakeBar;
  ctx.closeWakeBar = closeWakeBar;
  ctx.startListeningForWakeBar = startListeningForWakeBar;
  ctx.stopListening = stopListening;
})(window);
