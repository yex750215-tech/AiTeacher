/**
 * 平板端跨页面高精度麦克风录音采集器 (前端/公共/脚本/AI录音采集器.js)
 */
(function (global) {
  'use strict';
  const encodeWav16k = (c, r) => global.AiBridge.encodeWav16k(c, r);
  const recognizeWavBlob = (b) => global.AiBridge.recognizeWavBlob(b);

  function createRecorder(opts = {}) {
    let active = false;
    let settled = false;
    let stream = null;
    let audioCtx = null;
    let sourceNode = null;
    let processorNode = null;
    let speechRec = null;
    let pcmChunks = [];
    let preRollChunks = [];
    let inputRate = 48000;
    let gainNode = null;
    let speechTranscript = '';
    let committedSpeechTranscript = '';
    let currentSpeechSegment = '';
    let speechRestartTimer = null;
    let speechFatalError = false;
    let hasVoiceEnergy = false;
    let voicedHits = 0;
    let lastVoicedFrameAt = 0;
    let voiceStartedAt = 0;
    let lastSoundAt = 0;
    let startedAt = 0;
    let noiseRmsFloor = 0.008;
    let silenceTimer = null;
    let maxDurationTimer = null;

    const waitForVoice = Boolean(opts.waitForVoice);
    const minVoicedFrames = Math.max(1, Number(opts.minVoicedFrames || (waitForVoice ? 2 : 1)));
    const maxWaitMs = opts.maxWaitMs !== undefined
      ? Number(opts.maxWaitMs)
      : Number(opts.maxDurationMs !== undefined ? opts.maxDurationMs : (waitForVoice ? 120000 : 18000));
    const maxSpeechMs = opts.maxSpeechMs !== undefined
      ? Number(opts.maxSpeechMs)
      : Number(opts.maxDurationMs !== undefined ? opts.maxDurationMs : 22000);
    const silenceMs = opts.silenceMs === undefined ? 1750 : Number(opts.silenceMs);
    const speechLang = String(opts.lang || 'zh-CN');
    const keepSpeechAlive = Boolean(opts.continuous || silenceMs <= 0 || maxSpeechMs <= 0 || maxSpeechMs > 35000);
    const hasMeaningfulSpeechText = (txt) => /[\u4e00-\u9fa5A-Za-z0-9]/.test(String(txt || ''));

    const joinTranscriptParts = (base, seg) => {
      const a = String(base || '').trim();
      const b = String(seg || '').trim();
      if (!a) return b;
      if (!b) return a;
      const needsSpace = /[A-Za-z0-9]$/.test(a) && /^[A-Za-z0-9]/.test(b);
      return needsSpace ? `${a} ${b}` : `${a}${b}`;
    };

    const SpeechRecognitionCtor = global.SpeechRecognition || global.webkitSpeechRecognition || null;
    const isFileProtocol = global.location && global.location.protocol === 'file:';

    const cleanupAudioNodes = () => {
      clearInterval(silenceTimer);
      clearTimeout(maxDurationTimer);
      clearTimeout(speechRestartTimer);
      silenceTimer = null;
      maxDurationTimer = null;
      speechRestartTimer = null;
      if (speechRec) {
        const recRef = speechRec;
        speechRec = null;
        try {
          recRef.onresult = null;
          recRef.onerror = null;
          recRef.onend = null;
          recRef.abort();
        } catch (e) {}
      }
      if (processorNode) {
        try { processorNode.disconnect(); } catch (e) {}
        processorNode.onaudioprocess = null;
        processorNode = null;
      }
      if (gainNode) {
        try { gainNode.disconnect(); } catch (e) {}
        gainNode = null;
      }
      if (sourceNode) {
        try { sourceNode.disconnect(); } catch (e) {}
        sourceNode = null;
      }
      if (audioCtx) {
        try { audioCtx.close(); } catch (e) {}
        audioCtx = null;
      }
      if (stream) {
        try { stream.getTracks().forEach(t => t.stop()); } catch (e) {}
        stream = null;
      }
    };

    const emitState = (st, label) => {
      if (typeof opts.onStateChange === 'function') opts.onStateChange(st, label);
    };

    const analyzeCapturedPcm = (chunks, rate) => {
      const sampleRate = Math.max(8000, Number(rate) || 48000);
      const totalSamples = chunks.reduce((acc, c) => acc + c.length, 0);
      if (!totalSamples) {
        return { durationMs: 0, pauseCount: 0, totalPauseMs: 0, peaks: [] };
      }
      const chunkMs = (chunks[0].length / sampleRate) * 1000;
      const chunkRms = chunks.map(c => {
        let sum = 0;
        for (let i = 0; i < c.length; i += 4) sum += c[i] * c[i];
        return Math.sqrt(sum / Math.max(1, c.length / 4));
      });
      const maxRms = Math.max(0.02, ...chunkRms);
      const activeThresh = Math.max(0.01, maxRms * 0.16);
      let firstVoiced = -1;
      let lastVoiced = -1;
      for (let i = 0; i < chunkRms.length; i++) {
        if (chunkRms[i] >= activeThresh) {
          if (firstVoiced === -1) firstVoiced = i;
          lastVoiced = i;
        }
      }
      let pauseCount = 0;
      let totalPauseMs = 0;
      if (firstVoiced !== -1 && lastVoiced > firstVoiced) {
        let silentRunMs = 0;
        for (let i = firstVoiced; i <= lastVoiced; i++) {
          if (chunkRms[i] < activeThresh) {
            silentRunMs += chunkMs;
          } else {
            if (silentRunMs >= 450) {
              pauseCount += 1;
              totalPauseMs += Math.round(silentRunMs);
            }
            silentRunMs = 0;
          }
        }
      }
      const barCount = 32;
      const step = Math.max(1, Math.floor(chunkRms.length / barCount));
      const peaks = [];
      for (let b = 0; b < barCount; b++) {
        const start = b * step;
        const end = Math.min(chunkRms.length, start + step);
        let peak = 0;
        for (let j = start; j < end; j++) if (chunkRms[j] > peak) peak = chunkRms[j];
        peaks.push(Number(Math.min(1, Math.max(0.08, peak / maxRms)).toFixed(2)));
      }
      return {
        durationMs: Math.round((totalSamples / sampleRate) * 1000),
        pauseCount,
        totalPauseMs,
        peaks
      };
    };

    const finishWithText = (text, src, meta = null) => {
      if (settled) return;
      settled = true;
      active = false;
      cleanupAudioNodes();
      const cleaned = String(text || '').trim();
      if (cleaned) {
        emitState('done', '识别完成');
        if (typeof opts.onResult === 'function') opts.onResult(cleaned, src, meta);
      } else {
        emitState('error', '未识别到清晰语音');
        if (typeof opts.onError === 'function') opts.onError('empty', '未听清您说的话，请再试一次或直接输入文字');
      }
    };

    const finishIdleTimeout = () => {
      if (settled) return;
      settled = true;
      active = false;
      cleanupAudioNodes();
      emitState('idle-timeout', '等待思考超时');
      if (typeof opts.onIdleTimeout === 'function') {
        opts.onIdleTimeout();
      } else if (typeof opts.onError === 'function') {
        opts.onError('idle-timeout', '暂未检测到有效语音');
      }
    };

    const scheduleMaxTimer = (delayMs, isWaitingPhase) => {
      clearTimeout(maxDurationTimer);
      maxDurationTimer = null;
      const ms = Number(delayMs);
      if (!Number.isFinite(ms) || ms <= 0) return;
      maxDurationTimer = setTimeout(() => {
        if (!active || settled) return;
        if (isWaitingPhase && !hasVoiceEnergy && !hasMeaningfulSpeechText(speechTranscript)) {
          finishIdleTimeout();
          return;
        }
        stop({ commit: true });
      }, Math.max(1000, ms));
    };

    const markVoiceDetected = (now) => {
      lastSoundAt = now;
      if (hasVoiceEnergy) return;
      hasVoiceEnergy = true;
      voiceStartedAt = now;
      if (preRollChunks.length) {
        pcmChunks = preRollChunks.slice();
        preRollChunks = [];
      }
      if (waitForVoice) {
        scheduleMaxTimer(maxSpeechMs, false);
      }
    };

    const startSpeechRecSession = (isFallbackOnly) => {
      if (!active || settled || speechFatalError || isFileProtocol || !SpeechRecognitionCtor) return false;
      clearTimeout(speechRestartTimer);
      speechRestartTimer = null;
      try {
        const recInst = new SpeechRecognitionCtor();
        speechRec = recInst;
        recInst.lang = speechLang;
        recInst.interimResults = true;
        recInst.continuous = isFallbackOnly ? Boolean(opts.continuous || waitForVoice || keepSpeechAlive) : true;
        recInst.onresult = (ev) => {
          if (!active || settled || speechRec !== recInst) return;
          let seg = '';
          for (let i = 0; i < ev.results.length; i++) seg += ev.results[i][0].transcript;
          currentSpeechSegment = seg.trim();
          speechTranscript = joinTranscriptParts(committedSpeechTranscript, currentSpeechSegment);
          if (speechTranscript && (!waitForVoice || hasMeaningfulSpeechText(speechTranscript))) {
            markVoiceDetected(Date.now());
            if (typeof opts.onInterim === 'function') opts.onInterim(speechTranscript);
          }
          if (isFallbackOnly && !keepSpeechAlive) {
            const lastRes = ev.results[ev.results.length - 1];
            if (!opts.continuous && lastRes && lastRes.isFinal && (!waitForVoice || hasMeaningfulSpeechText(speechTranscript)) && speechTranscript) {
              finishWithText(speechTranscript, 'webspeech');
            }
          }
        };
        recInst.onerror = (ev) => {
          if (speechRec !== recInst) return;
          const errCode = ev && ev.error ? String(ev.error) : '';
          if (errCode === 'not-allowed' || errCode === 'service-not-allowed' || errCode === 'audio-capture') {
            speechFatalError = true;
            speechRec = null;
            if (isFallbackOnly && active) stop({ commit: true });
            return;
          }
          if (isFallbackOnly && !keepSpeechAlive && active) {
            stop({ commit: true });
          }
        };
        recInst.onend = () => {
          if (speechRec === recInst) speechRec = null;
          if (currentSpeechSegment) {
            committedSpeechTranscript = joinTranscriptParts(committedSpeechTranscript, currentSpeechSegment);
            currentSpeechSegment = '';
            speechTranscript = committedSpeechTranscript;
          }
          if (!active || settled) return;
          if (!speechFatalError && (!isFallbackOnly || keepSpeechAlive)) {
            clearTimeout(speechRestartTimer);
            speechRestartTimer = setTimeout(() => {
              if (active && !settled && !speechFatalError) {
                startSpeechRecSession(isFallbackOnly);
              }
            }, 140);
            return;
          }
          if (isFallbackOnly && active) stop({ commit: true });
        };
        recInst.start();
        return true;
      } catch (e) {
        speechRec = null;
        return false;
      }
    };

    const stop = async (stopOpts = {}) => {
      if (!active || settled) return;
      const shouldCommit = stopOpts.commit !== false;
      active = false;

      const capturedChunks = pcmChunks.slice();
      const capturedSpeech = speechTranscript.trim();
      const heardValidVoice = hasVoiceEnergy || hasMeaningfulSpeechText(capturedSpeech);
      cleanupAudioNodes();

      if (!shouldCommit) {
        settled = true;
        emitState('idle', '');
        return;
      }

      if (waitForVoice && !heardValidVoice) {
        finishWithText('', 'no-voice');
        return;
      }

      const sampleCount = capturedChunks.reduce((acc, c) => acc + c.length, 0);
      let acousticMeta = null;
      if (sampleCount > inputRate * 0.22) {
        emitState('recognizing', '正在精准识别你刚才说的话...');
        const wav = encodeWav16k(capturedChunks, inputRate);
        acousticMeta = {
          wavBlob: wav,
          ...analyzeCapturedPcm(capturedChunks, inputRate)
        };
        const senseVoiceText = await recognizeWavBlob(wav);
        if (senseVoiceText && (!waitForVoice || hasMeaningfulSpeechText(senseVoiceText))) {
          finishWithText(senseVoiceText, 'sense-voice', acousticMeta);
          return;
        }
      }

      if (capturedSpeech && (!waitForVoice || hasMeaningfulSpeechText(capturedSpeech))) {
        finishWithText(capturedSpeech, 'webspeech', acousticMeta);
        return;
      }

      finishWithText('', 'none', null);
    };

    const start = async () => {
      if (active) return true;
      settled = false;
      pcmChunks = [];
      preRollChunks = [];
      speechTranscript = '';
      committedSpeechTranscript = '';
      currentSpeechSegment = '';
      speechFatalError = false;
      hasVoiceEnergy = false;
      voicedHits = 0;
      lastVoicedFrameAt = 0;
      voiceStartedAt = 0;
      noiseRmsFloor = 0.008;
      startedAt = Date.now();
      lastSoundAt = startedAt;
      emitState('starting', '正在启动麦克风...');

      if (!global.navigator || !global.navigator.mediaDevices || !global.navigator.mediaDevices.getUserMedia) {
        if (!isFileProtocol && SpeechRecognitionCtor) {
          active = true;
          if (startSpeechRecSession(true)) {
            scheduleMaxTimer(maxWaitMs, waitForVoice);
            emitState('listening', '正在聆听说话...');
            return true;
          }
          active = false;
        }
        emitState('error', '当前环境不支持麦克风收音');
        if (typeof opts.onError === 'function') opts.onError('unsupported', '当前环境不支持麦克风权限，建议使用启动脚本在本地服务打开或直接文字提问');
        return false;
      }

      try {
        stream = await global.navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1
          }
        });
      } catch (err) {
        const msg = err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
          ? '麦克风权限被拒绝，请在浏览器地址栏允许麦克风访问'
          : '未检测到可用麦克风设备';
        emitState('error', msg);
        if (typeof opts.onError === 'function') opts.onError('permission-denied', msg);
        return false;
      }

      active = true;
      emitState('listening', '正在收音 · 请说话...');

      try {
        const Ctx = global.AudioContext || global.webkitAudioContext;
        if (Ctx) {
          audioCtx = new Ctx();
          if (audioCtx.state === 'suspended') {
            try { await audioCtx.resume(); } catch (e) {}
          }
          inputRate = audioCtx.sampleRate || 48000;
          sourceNode = audioCtx.createMediaStreamSource(stream);
          processorNode = audioCtx.createScriptProcessor(4096, 1, 1);
          gainNode = audioCtx.createGain();
          gainNode.gain.value = 0;
          processorNode.onaudioprocess = (ev) => {
            if (!active) return;
            const chCopy = new Float32Array(ev.inputBuffer.getChannelData(0));
            const now = Date.now();

            let sumSq = 0;
            let peak = 0;
            for (let i = 0; i < chCopy.length; i += 4) {
              const s = chCopy[i];
              sumSq += s * s;
              const abs = Math.abs(s);
              if (abs > peak) peak = abs;
            }
            const rms = Math.sqrt(sumSq / Math.max(1, chCopy.length / 4));
            const speechThresh = Math.max(waitForVoice ? 0.015 : 0.011, noiseRmsFloor * (waitForVoice ? 2.5 : 2.2));
            if (rms < speechThresh * 0.85) {
              noiseRmsFloor = noiseRmsFloor * 0.92 + rms * 0.08;
            }
            const vol = Math.min(1, rms * 14);
            if (typeof opts.onVolume === 'function') opts.onVolume(vol);

            if (hasVoiceEnergy) {
              pcmChunks.push(chCopy);
              if (rms > speechThresh || (!waitForVoice && peak > 0.035)) {
                lastSoundAt = now;
              }
            } else {
              preRollChunks.push(chCopy);
              if (preRollChunks.length > 10) preRollChunks.shift();

              const frameVoiced = waitForVoice
                ? (rms > speechThresh)
                : (rms > speechThresh || peak > 0.035);
              if (frameVoiced) {
                if (now - lastVoicedFrameAt > 450) voicedHits = 0;
                voicedHits += 1;
                lastVoicedFrameAt = now;
                if (voicedHits >= minVoicedFrames) {
                  markVoiceDetected(now);
                }
              } else if (now - lastVoicedFrameAt > 450) {
                voicedHits = 0;
              }
            }
          };
          sourceNode.connect(processorNode);
          processorNode.connect(gainNode);
          gainNode.connect(audioCtx.destination);
        }
      } catch (e) {}

      // 并行开启 Web Speech 实时字幕（自动续接避免 45s 浏览器断流；最终提交优先交给本地 SenseVoice 识别整段高保真音频）
      startSpeechRecSession(false);

      if (silenceMs > 0) {
        silenceTimer = setInterval(() => {
          if (!active) return;
          const now = Date.now();
          const baseAt = voiceStartedAt || startedAt;
          if (hasVoiceEnergy && (now - baseAt) > 650 && (now - lastSoundAt) >= silenceMs) {
            stop({ commit: true });
          }
        }, 180);
      }

      scheduleMaxTimer(maxWaitMs, waitForVoice);

      return true;
    };

    return {
      start,
      stop,
      isActive: () => active,
      isSpeaking: () => active && (hasVoiceEnergy || hasMeaningfulSpeechText(speechTranscript)),
      encodeWav16k
    };
  }


  global.AiBridge = Object.assign(global.AiBridge || {}, {
    createRecorder
  });
})(window);
