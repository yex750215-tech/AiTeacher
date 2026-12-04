(function (global) {
  'use strict';

  const DEFAULT_BRIDGE_ORIGIN = 'http://127.0.0.1:8766';
  let healthCache = { ts: 0, value: null };

  function getBaseUrl() {
    if (global.location && global.location.protocol && global.location.protocol.startsWith('http') && global.location.port === '8766') {
      return global.location.origin;
    }
    return DEFAULT_BRIDGE_ORIGIN;
  }

  async function checkHealth(force) {
    const now = Date.now();
    if (!force && healthCache.value && (now - healthCache.ts) < 6000) {
      return healthCache.value;
    }
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 900);
      const resp = await fetch(getBaseUrl() + '/api/health', { signal: ctrl.signal });
      clearTimeout(tid);
      if (resp.ok) {
        const data = await resp.json();
        const val = {
          online: true,
          acpState: data.acpState || 'ready',
          pluginInstalled: Boolean(data.pluginInstalled),
          ttsAvailable: Boolean(data.ttsAvailable),
          engine: data.engine || '威学AI老师',
          raw: data
        };
        healthCache = { ts: now, value: val };
        return val;
      }
    } catch (e) {}
    const down = { online: false, acpState: 'offline', pluginInstalled: false, ttsAvailable: false };
    healthCache = { ts: now, value: down };
    return down;
  }

  function buildPayload(opts) {
    return {
      text: opts.text || opts.userText || '',
      prompt: opts.prompt || '',
      role: opts.role || (opts.question ? 'homework' : 'tutor'),
      question: opts.question || null,
      circledRegion: opts.circledRegion || null,
      history: Array.isArray(opts.history) ? opts.history : [],
      conversationKey: opts.conversationKey || '',
      model: opts.model || '',
      imageDataUrl: opts.imageDataUrl || ''
    };
  }

  async function ask(opts = {}) {
    const baseUrl = getBaseUrl();
    const payload = buildPayload(opts);
    const timeoutMs = opts.timeoutMs || 46000;
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), timeoutMs);

    if (typeof opts.onThinking === 'function') {
      opts.onThinking('AI 老师正在深度思考中...');
    }

    try {
      const resp = await fetch(baseUrl + '/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl.signal
      });

      if (resp.ok && resp.body && typeof resp.body.getReader === 'function') {
        const reader = resp.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';
        let finalDone = null;
        let streamedText = '';

        const processBlock = (block) => {
          const lines = block.split(/\r?\n/);
          let eventName = 'message';
          const dataLines = [];
          for (const line of lines) {
            if (line.startsWith('event:')) eventName = line.slice(6).trim();
            else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
          }
          if (!dataLines.length) return;
          let parsed = {};
          try { parsed = JSON.parse(dataLines.join('\n')); } catch (e) { return; }

          if ((eventName === 'status' || eventName === 'thinking') && typeof opts.onThinking === 'function') {
            opts.onThinking(parsed.text || parsed.message || '老师思考中...');
          } else if (eventName === 'token') {
            if (parsed.text) streamedText = parsed.text;
            if (typeof opts.onToken === 'function') {
              opts.onToken(parsed.delta || '', streamedText);
            }
          } else if (eventName === 'done') {
            finalDone = parsed;
          } else if (eventName === 'error') {
            throw new Error(parsed.error || 'AI stream error');
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split(/\r?\n\r?\n/);
          buffer = parts.pop() || '';
          for (const part of parts) {
            if (part.trim()) processBlock(part);
          }
        }
        if (buffer.trim()) processBlock(buffer);
        clearTimeout(tid);

        const finalReply = (finalDone && finalDone.reply) || streamedText;
        if (finalReply) {
          return {
            ok: true,
            reply: finalReply,
            thought: (finalDone && finalDone.thought) || '',
            engine: (finalDone && finalDone.engine) || '威学AI老师',
            sessionId: (finalDone && finalDone.sessionId) || '',
            elapsedMs: (finalDone && finalDone.elapsedMs) || 0
          };
        }
      }
    } catch (streamErr) {
      if (ctrl.signal.aborted) {
        clearTimeout(tid);
        return { ok: false, offline: false, error: '请求超时，请再试一次' };
      }
    }

    // 普通 JSON /api/chat 兜底
    try {
      const resp2 = await fetch(baseUrl + '/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl.signal
      });
      clearTimeout(tid);
      if (resp2.ok) {
        const data = await resp2.json();
        if (data && data.reply) {
          return {
            ok: true,
            reply: data.reply,
            rawReply: data.rawReply || data.reply,
            thought: data.thought || '',
            engine: data.engine || '威学AI老师',
            sessionId: data.sessionId || '',
            elapsedMs: data.elapsedMs || 0
          };
        }
      }
      return { ok: false, offline: false, error: 'HTTP ' + resp2.status };
    } catch (e) {
      clearTimeout(tid);
      return { ok: false, offline: true, error: e.message || 'Bridge unreachable' };
    }
  }

  async function evaluateHomework(opts = {}) {
    const baseUrl = getBaseUrl();
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), opts.timeoutMs || 46000);

    if (typeof opts.onThinking === 'function') {
      opts.onThinking('AI老师正在结合题目与板书深度思考...');
    }

    try {
      const resp = await fetch(baseUrl + '/api/homework/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: opts.mode || 'v1_answer',
          question: opts.question || null,
          studentReply: opts.studentReply || '',
          circledRegion: opts.circledRegion || null,
          conversationKey: opts.conversationKey || '',
          model: opts.model || ''
        }),
        signal: ctrl.signal
      });
      clearTimeout(tid);
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.speechReply) {
          return { ok: true, ...data };
        }
      }
      return { ok: false, offline: false, error: 'HTTP ' + resp.status };
    } catch (e) {
      clearTimeout(tid);
      return { ok: false, offline: true, error: e.message || 'Bridge unreachable' };
    }
  }

  function encodeWav16k(chunks, inputRate) {
    let totalLen = 0;
    for (const c of chunks) totalLen += c.length;
    const merged = new Float32Array(totalLen);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.length;
    }

    // 1. 去直流偏置 + 计算峰值能量
    let mean = 0;
    for (let i = 0; i < merged.length; i++) mean += merged[i];
    if (merged.length > 0) mean /= merged.length;

    let peak = 0;
    for (let i = 0; i < merged.length; i++) {
      const v = merged[i] - mean;
      merged[i] = v;
      const a = Math.abs(v);
      if (a > peak) peak = a;
    }

    const targetRate = 16000;
    const ratio = (inputRate || 48000) / targetRate;
    const resampledLen = Math.max(1, Math.floor(merged.length / ratio));

    // 2. 抗混叠重采样（降采样采用区间均值滤波，避免 48k->16k 高频混叠失真）
    const resampled = new Float32Array(resampledLen);
    for (let i = 0; i < resampledLen; i++) {
      if (ratio >= 1.01) {
        const start = Math.floor(i * ratio);
        const end = Math.min(merged.length, Math.max(start + 1, Math.floor((i + 1) * ratio)));
        let sum = 0;
        for (let j = start; j < end; j++) sum += merged[j];
        resampled[i] = sum / (end - start);
      } else {
        const posIdx = i * ratio;
        const idx0 = Math.min(merged.length - 1, Math.floor(posIdx));
        const idx1 = Math.min(merged.length - 1, idx0 + 1);
        const frac = posIdx - idx0;
        resampled[i] = merged[idx0] * (1 - frac) + merged[idx1] * frac;
      }
    }

    // 3. 安全自动增益归一化（拯救笔记本远场小音量麦克风，防止死静音放大底噪）
    let gain = 1;
    if (peak > 0.0025 && peak < 0.55) {
      gain = Math.min(18, 0.76 / peak);
    }

    // 4. 前后各补 120ms 静音缓冲保护首尾字音
    const padSamples = Math.floor(targetRate * 0.12);
    const outLen = resampledLen + padSamples * 2;
    const buffer = new ArrayBuffer(44 + outLen * 2);
    const view = new DataView(buffer);
    const writeStr = (pos, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(pos + i, str.charCodeAt(i));
    };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + outLen * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, targetRate, true);
    view.setUint32(28, targetRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, outLen * 2, true);

    let pos = 44 + padSamples * 2;
    for (let i = 0; i < resampledLen; i++) {
      let s = resampled[i] * gain;
      if (Math.abs(s) > 0.92) {
        s = Math.tanh(s);
      }
      s = Math.max(-1, Math.min(1, s));
      view.setInt16(pos, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      pos += 2;
    }
    return new Blob([buffer], { type: 'audio/wav' });
  }

  async function recognizeWavBlob(wavBlob) {
    try {
      const resp = await fetch(getBaseUrl() + '/api/recognize', {
        method: 'POST',
        headers: { 'Content-Type': 'audio/wav' },
        body: wavBlob
      });
      if (!resp.ok) return '';
      const data = await resp.json();
      return (data && data.text ? String(data.text) : '').trim();
    } catch (e) {
      return '';
    }
  }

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
    const maxWaitMs = Number(opts.maxWaitMs || opts.maxDurationMs || (waitForVoice ? 120000 : 18000));
    const maxSpeechMs = Number(opts.maxSpeechMs || opts.maxDurationMs || 22000);
    const hasMeaningfulSpeechText = (txt) => /[\u4e00-\u9fa5A-Za-z0-9]/.test(String(txt || ''));

    const SpeechRecognitionCtor = global.SpeechRecognition || global.webkitSpeechRecognition || null;
    const isFileProtocol = global.location && global.location.protocol === 'file:';

    const cleanupAudioNodes = () => {
      clearInterval(silenceTimer);
      clearTimeout(maxDurationTimer);
      silenceTimer = null;
      maxDurationTimer = null;
      if (speechRec) {
        try { speechRec.abort(); } catch (e) {}
        speechRec = null;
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
      maxDurationTimer = setTimeout(() => {
        if (!active || settled) return;
        if (isWaitingPhase && !hasVoiceEnergy && !hasMeaningfulSpeechText(speechTranscript)) {
          finishIdleTimeout();
          return;
        }
        stop({ commit: true });
      }, Math.max(1000, delayMs));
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
          try {
            active = true;
            speechRec = new SpeechRecognitionCtor();
            speechRec.lang = 'zh-CN';
            speechRec.interimResults = true;
            speechRec.continuous = Boolean(opts.continuous || waitForVoice);
            speechRec.onresult = (ev) => {
              let t = '';
              for (let i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript;
              speechTranscript = t.trim();
              if (speechTranscript && (!waitForVoice || hasMeaningfulSpeechText(speechTranscript))) {
                markVoiceDetected(Date.now());
                if (typeof opts.onInterim === 'function') opts.onInterim(speechTranscript);
              }
              const lastRes = ev.results[ev.results.length - 1];
              if (!opts.continuous && lastRes && lastRes.isFinal && (!waitForVoice || hasMeaningfulSpeechText(speechTranscript)) && speechTranscript) {
                finishWithText(speechTranscript, 'webspeech');
              }
            };
            speechRec.onerror = () => { if (active) stop({ commit: true }); };
            speechRec.onend = () => { if (active) stop({ commit: true }); };
            speechRec.start();
            scheduleMaxTimer(maxWaitMs, waitForVoice);
            emitState('listening', '正在聆听说话...');
            return true;
          } catch (e) {}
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

      // 并行开启 Web Speech 实时字幕（用于即时交互回显；最终提交优先交给本地 SenseVoice 识别整段高保真音频）
      if (!isFileProtocol && SpeechRecognitionCtor) {
        try {
          speechRec = new SpeechRecognitionCtor();
          speechRec.lang = 'zh-CN';
          speechRec.interimResults = true;
          speechRec.continuous = true;
          speechRec.onresult = (ev) => {
            if (!active) return;
            let t = '';
            for (let i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript;
            speechTranscript = t.trim();
            if (speechTranscript && (!waitForVoice || hasMeaningfulSpeechText(speechTranscript))) {
              markVoiceDetected(Date.now());
              if (typeof opts.onInterim === 'function') opts.onInterim(speechTranscript);
            }
          };
          speechRec.onerror = () => { speechRec = null; };
          speechRec.start();
        } catch (e) {
          speechRec = null;
        }
      }

      const silenceMs = opts.silenceMs === undefined ? 1750 : Number(opts.silenceMs);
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

  function extractJsonFromReply(rawText) {
    const cleaned = String(rawText || '')
      .replace(/<think>[\s\S]*?<\/think>/gi, '')
      .replace(/^```(?:json)?/i, '')
      .replace(/```$/i, '')
      .trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch (e) {
      return null;
    }
  }

  function parseVisionHomeworkJson(rawText) {
    const data = extractJsonFromReply(rawText);
    if (data && Array.isArray(data.questions) && data.questions.length) {
      return {
        ok: true,
        title: data.title || '作业批改 · AI智能识题',
        questions: data.questions.slice(0, 12)
      };
    }
    return null;
  }

  async function postStructuredWithChatFallback({ endpoint, body, chatPayload, parseFn, timeoutMs = 35000 }) {
    const baseUrl = getBaseUrl();
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), timeoutMs);

    if (endpoint) {
      try {
        const resp = await fetch(baseUrl + endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body || {}),
          signal: ctrl.signal
        });
        if (resp.ok) {
          const data = await resp.json();
          const checked = parseFn ? parseFn(data) : (data && data.ok ? data : null);
          if (checked) {
            clearTimeout(tid);
            return checked;
          }
        }
      } catch (e) {
        if (ctrl.signal.aborted) {
          clearTimeout(tid);
          return { ok: false, offline: true };
        }
      }
    }

    // 兼容已运行中或未升级专属路由的 8766 /api/chat 进程
    try {
      const respChat = await fetch(baseUrl + '/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(chatPayload),
        signal: ctrl.signal
      });
      clearTimeout(tid);
      if (respChat.ok) {
        const chatData = await respChat.json();
        const obj = extractJsonFromReply(chatData && (chatData.rawReply || chatData.reply));
        if (obj) {
          const merged = {
            ok: true,
            thoughtText: (chatData && chatData.thought) || '',
            elapsedMs: (chatData && chatData.elapsedMs) || 0,
            modelId: (chatData && chatData.modelId) || '',
            engine: (chatData && chatData.engine) || '',
            ...obj
          };
          const checked = parseFn ? parseFn(merged) : merged;
          if (checked) return checked;
        }
      }
      return { ok: false };
    } catch (e) {
      clearTimeout(tid);
      return { ok: false, offline: true };
    }
  }

  async function recognizeHomework(opts = {}) {
    const imageDataUrl = opts.imageDataUrl || '';
    const boxesHint = Array.isArray(opts.boxesHint) ? opts.boxesHint : [];
    if (!imageDataUrl) return { ok: false };

    const hintText = boxesHint.length ? `\n参考框位置(归一化0~1)：${JSON.stringify(boxesHint)}` : '';
    const visionPrompt =
      '请仔细看这张作业图片，找出里面的每一道题目，按从上到下顺序列出所有题目（不要漏题），逐题识别学生作答与结果、核对是否正确、给出正确答案与解析，并给出每道题的归一化位置框box(0~1的x,y,w,h)及结合该题学科和错因生成的2个学生口语化快捷追问(suggestedQuestions)。' +
      hintText +
      '\n严禁输出Markdown代码块反引号或解释文字，纯文本直接以左大括号{开头输出合法JSON：' +
      '{"title":"作业批改 · AI智能识题","questions":[{"index":1,"box":{"x":0.2,"y":0.2,"w":0.4,"h":0.1},"studentAnswer":"7 + 9 = 15","correctAnswer":"7 + 9 = 16","isCorrect":false,"operationType":"进行加法运算","explanation":"可以用凑十法：把7拆成1和6，先算9+1=10，再算10+6=16。","knowledgeName":"20以内进位加法","suggestedQuestions":["为什么 7 + 9 等于 16 不是 15 呀？","凑十法先凑哪个数更方便？"]}]}';

    return postStructuredWithChatFallback({
      endpoint: '/api/homework/recognize',
      body: { imageDataUrl, boxesHint, model: opts.model || '' },
      chatPayload: {
        role: 'homework',
        prompt: visionPrompt,
        imageDataUrl,
        conversationKey: 'hw_ocr_' + Date.now(),
        model: opts.model || ''
      },
      parseFn: (d) => (d && Array.isArray(d.questions) && d.questions.length ? { ok: true, title: d.title || '作业批改 · AI智能识题', questions: d.questions.slice(0, 12) } : null),
      timeoutMs: opts.timeoutMs || 28000
    });
  }

  async function suggestHomeworkQuestions(opts = {}) {
    const q = opts.question || {};
    const prompt = [
      `[CHALKBOARD_EVAL] 根据题目内容与学生作答，以学生口吻生成2个最贴合学科和具体疑难点的快捷追问（不超22字/句，禁止通用模板）。`,
      `题目：${q.label || ''}`,
      q.studentAnswer ? `学生作答：${q.studentAnswer}` : '',
      q.correctAnswer ? `正确答案：${q.correctAnswer}` : '',
      q.analysis ? `解析：${q.analysis}` : '',
      '仅输出合法JSON：{"suggestedQuestions":["问题1？","问题2？"]}'
    ].filter(Boolean).join('\n');

    return postStructuredWithChatFallback({
      endpoint: '/api/homework/suggest-questions',
      body: { question: q, conversationKey: opts.conversationKey || '', model: opts.model || '' },
      chatPayload: {
        role: 'homework',
        prompt,
        conversationKey: opts.conversationKey || `hw_suggest_${q.id || Date.now()}`,
        model: opts.model || ''
      },
      parseFn: (d) => (d && Array.isArray(d.suggestedQuestions) && d.suggestedQuestions.length ? { ok: true, suggestedQuestions: d.suggestedQuestions.slice(0, 2) } : null),
      timeoutMs: opts.timeoutMs || 20000
    });
  }

  async function analyzeEssay(opts = {}) {
    const imageDataUrl = opts.imageDataUrl || '';
    const essayText = String(opts.essayText || '').trim();
    const subject = opts.subject === 'english' ? 'english' : 'chinese';
    const gradeLevel = String(opts.gradeLevel || '中四');
    const rubricSummary = String(opts.rubricSummary || '').trim();
    const criteriaBullets = Array.isArray(opts.criteriaBullets) ? opts.criteriaBullets : [];
    const radarDims = Array.isArray(opts.radarDims) && opts.radarDims.length
      ? opts.radarDims.map(x => String(x))
      : ['中心明确', '结构严谨', '句子表达', '词句规范', '内容充实'];
    const scaleLabel = String(opts.scaleLabel || '').trim();
    if (!imageDataUrl && !essayText) return { ok: false };

    const subjectHint = subject === 'english' ? '英文作文' : '中文作文';
    const radarJsonHint = JSON.stringify(
      radarDims.slice(0, 5).map((name, idx) => ({
        name,
        grade: idx === 0 ? 'B' : 'C',
        score: idx === 0 ? 82 : Math.max(58, 76 - idx * 4),
        warn: idx === 3
      }))
    );
    const prompt = [
      `[CHALKBOARD_EVAL] 请作为资深${subjectHint}名师，仔细识别并批改这张作文图片${essayText ? '（与正文）' : ''}，严格结合学段【${gradeLevel}】评分标准给出完整结构化批改。`,
      rubricSummary ? `学段核心标准：${rubricSummary}` : '',
      criteriaBullets.length ? `评分细则：\n- ${criteriaBullets.join('\n- ')}` : '',
      scaleLabel ? `等级制参考：${scaleLabel}` : '',
      essayText ? `参考正文：\n${essayText}` : '',
      '必须仅以单个合法JSON对象回复（禁止Markdown代码块和多余文字）：',
      '{"title":"作文题目","gradeLabel":"' + gradeLevel + '","levelBadge":"结合该年级的水平定位标签(如写话良优/预估 DSE Level 4)","wordCount":120,"fullText":"完整转录正文","radar":' + radarJsonHint + ',"overallReview":"总体评价(60~120字，结合本学段标准)","highlights":[{"title":"亮点标题","detail":"结合原文亮点句具体点评..."}],"suggestions":[{"title":"提分建议标题","detail":"给出具体的词语替换和扩写例子..."}],"typos":[{"wrong":"错字或拼写","fix":"订正字","reason":"原因","box":{"x":0.4,"y":0.3,"w":0.06,"h":0.05}}],"sentences":[{"id":1,"type":"improve","original":"原句","lineRect":{"x":0.12,"y":0.22,"w":0.76,"h":0.07},"tag":"优化词语、增加细节描写","suggestion":"具体修改建议","polished":"润色后优美句子"}]}'
    ].filter(Boolean).join('\n');

    return postStructuredWithChatFallback({
      endpoint: '/api/essay/analyze',
      body: {
        imageDataUrl,
        essayText,
        subject,
        gradeLevel,
        rubricSummary,
        criteriaBullets,
        radarDims,
        scaleLabel,
        model: opts.model || ''
      },
      chatPayload: {
        role: 'homework',
        prompt,
        imageDataUrl: imageDataUrl || undefined,
        conversationKey: 'essay_an_' + Date.now(),
        model: opts.model || ''
      },
      parseFn: (d) => (d && (d.overallReview || d.fullText || Array.isArray(d.sentences)) ? { ok: true, ...d } : null),
      timeoutMs: opts.timeoutMs || 42000
    });
  }

  async function polishEssay(opts = {}) {
    const title = String(opts.title || '我的作文').trim();
    const essayText = String(opts.essayText || '').trim();
    const subject = opts.subject === 'english' ? 'english' : 'chinese';
    const style = String(opts.style || '生动形象').trim();
    if (!essayText) return { ok: false };

    const subjectHint = subject === 'english' ? '英文作文' : '中文作文';
    const prompt = [
      `[CHALKBOARD_EVAL] 请按【${style}】文风润色下面这篇${subjectHint}，纠正错字病句并给出 1~3 处关键润色点解析。`,
      `题目：${title}`,
      `原文：\n${essayText}`,
      '注意：highlights[].snippet 必须是 polishedText 中完全一字不差的连续子串。只输出一个合法JSON对象（无Markdown反引号）：',
      '{"title":"' + title + '","polishedText":"润色后完整正文（段落用换行隔开）","highlights":[{"id":1,"title":"润色点1：突出画面与细节","snippet":"polishedText里完全一致的一段句子","reason":"说明如何通过比喻/动作/词汇提升表达（40~110字）"}]}'
    ].join('\n');

    return postStructuredWithChatFallback({
      endpoint: '/api/essay/polish',
      body: { title, essayText, subject, style, model: opts.model || '' },
      chatPayload: {
        role: 'homework',
        prompt,
        conversationKey: 'essay_pol_' + Date.now(),
        model: opts.model || ''
      },
      parseFn: (d) => (d && d.polishedText ? { ok: true, ...d } : null),
      timeoutMs: opts.timeoutMs || 38000
    });
  }

  async function evaluateSpeakingTopic(opts = {}) {
    const transcript = String(opts.transcript || '').trim();
    if (!transcript) return { ok: false };
    const examType = String(opts.examType || 'DSE');
    const gradeLevel = 'HKDSE 应考考生';
    const dseCriteria = String(opts.dseCriteria || '').trim();
    const topicTitle = String(opts.topicTitle || 'Campus AI Usage');
    const part = String(opts.part || 'Part A');
    const question = String(opts.question || '');
    const durationSec = Number(opts.durationSec || 6);
    const isIelts = examType.toUpperCase() === 'IELTS';
    const prompt = [
      isIelts
        ? `[CHALKBOARD_EVAL] 请作为雅思口语教练批改考生作答：话题 ${topicTitle} (${part})。`
        : `[CHALKBOARD_EVAL] 请作为香港考评局 (HKEAA) HKDSE Paper 4 考官，将考生视为即将正式参加 HKDSE 公开考试的学生，严格且唯一依据官方《DSE口语评分标准》0–7 整数等级制（不按其他年级或课程体系放宽或加减分）批改对【${topicTitle} (${part})】的回答。`,
      !isIelts && dseCriteria ? `官方评核准绳：${dseCriteria}` : '',
      `考官提问：${question}`,
      `考生回答：${transcript}`,
      '仅输出一个合法JSON对象（无Markdown反引号）：',
      isIelts
        ? '{"verdict":"Good!","languageScore":6.5,"pronunciationScore":7.0,"overallComment":"中文总评","grammarTips":[{"original":"原句","improved":"修正句","note":"中文原因"}],"idiomaticTips":[{"original":"原句","improved":"地道句","note":"中文点拨"}],"expressionNotes":["替换建议1"],"summarySuggestion":"综合结构建议"}'
        : '{"verdict":"Level 4 · 切题清晰","languageScore":4,"pronunciationScore":4,"overallComment":"严格对标HKEAA Paper 4官方0–7标准的中文总评","grammarTips":[{"original":"原句","improved":"修正句","note":"中文原因"}],"idiomaticTips":[{"original":"原句","improved":"地道DSE加分表达","note":"中文点拨"}],"expressionNotes":["Part A/B实用句型替换建议"],"summarySuggestion":"结合HKEAA官方0–7标准的综合提升建议"}'
    ].filter(Boolean).join('\n');

    return postStructuredWithChatFallback({
      endpoint: '/api/speaking/evaluate',
      body: { examType, gradeLevel, dseCriteria, topicTitle, part, question, transcript, durationSec, model: opts.model || '' },
      chatPayload: { role: 'homework', prompt, conversationKey: 'spk_eval_' + Date.now(), model: opts.model || '' },
      parseFn: (d) => (d && (d.overallComment || Array.isArray(d.grammarTips)) ? { ok: true, ...d } : null),
      timeoutMs: opts.timeoutMs || 38000
    });
  }

  async function chatSpeakingAria(opts = {}) {
    const practiceMode = opts.practiceMode === 'teach' ? 'teach' : 'free';
    const difficultyLevel = String(opts.difficultyLevel || 'L1').toUpperCase();
    const difficultyLabel = String(opts.difficultyLabel || (difficultyLevel === 'L3' ? 'LV3 高级' : (difficultyLevel === 'L2' ? 'LV2 中级' : 'LV1 初级')));
    const sceneTitle = String(opts.sceneTitle || '自由对话').trim();
    const sceneEn = String(opts.sceneEn || 'Daily Chat').trim();
    const gradeLevel = String(opts.gradeLevel || '').trim();
    const topics = Array.isArray(opts.topics) ? opts.topics : [];
    const history = Array.isArray(opts.history) ? opts.history : [];
    const userText = String(opts.userText || '').trim();
    const isOpening = Boolean(opts.isOpening);
    const diffGuide = difficultyLevel === 'L3'
      ? 'LV3 高级：使用地道丰富词汇与开放式追问，必要时温和点拨更地道的表达升级（如 B2-C1/DSE 5* 水准）'
      : (difficultyLevel === 'L2'
        ? 'LV2 中级：使用日常自然英语连接词与常见地道表达，鼓励扩展原因与例子（B1-B2 水准）'
        : 'LV1 初级：使用简单高频基础词汇与短句，语气温和鼓舞，降低开口门槛（A1-A2 水准）');

    const recentLines = history.slice(-6).map(m => `${m.role === 'user' ? '学生' : 'AI伙伴'}: ${m.text || ''}`).filter(Boolean).join('\n');

    const prompt = [
      `[CHALKBOARD_EVAL] 你是威学 AI 口语练习伙伴（严禁自称 Aria、XiaoYuan 或小猿），当前情景=${sceneTitle} (${sceneEn})，难度=${difficultyLabel}（${diffGuide}），模式=${practiceMode === 'teach' ? '教学引导(含中文点拨)' : '自然自由对话'}${gradeLevel ? '，学段=' + gradeLevel : ''}。`,
      topics.length ? `兴趣偏好=${topics.join('、')}。` : '',
      recentLines ? `最近对话记录：\n${recentLines}` : '',
      isOpening ? `请紧扣情景「${sceneTitle} / ${sceneEn}」与「${difficultyLabel}」水准，用自然亲切的英文开场并提出第1个互动问题。` : `学生刚才说：${userText}`,
      '仅输出单个合法JSON对象（无Markdown反引号）：{"replyEn":"natural English response with a friendly follow-up question","replyZh":"简明中文翻译及口语小提示","tip":"可选：针对学生上一句话的1句柔和表达优化或鼓励","quickReplies":["学生可直接跟读/点击回答的简短英文示例1","示例2","示例3"]}'
    ].filter(Boolean).join('\n');

    return postStructuredWithChatFallback({
      endpoint: '',
      body: { practiceMode, difficultyLevel, difficultyLabel, sceneTitle, sceneEn, gradeLevel, topics, history, userText, isOpening, conversationKey: opts.conversationKey || '', model: opts.model || '' },
      chatPayload: { role: 'homework', prompt, conversationKey: opts.conversationKey || (`spk_daily_${difficultyLevel}_${practiceMode}`), model: opts.model || '' },
      parseFn: (d) => (d && d.replyEn ? { ok: true, ...d } : null),
      timeoutMs: opts.timeoutMs || 32000
    });
  }

  async function evaluateDailyReport(opts = {}) {
    const difficultyLabel = String(opts.difficultyLabel || 'LV1 初级');
    const sceneTitle = String(opts.sceneTitle || '自由对话');
    const sceneEn = String(opts.sceneEn || 'Daily Chat');
    const practiceMode = opts.practiceMode === 'teach' ? '教学引导' : '自由对话';
    const durationSec = Number(opts.durationSec || 60);
    const history = Array.isArray(opts.history) ? opts.history : [];
    const lines = history.map(m => `${m.role === 'user' ? '学生' : 'AI伙伴'}: ${m.text || ''}`).join('\n');

    const prompt = [
      `[CHALKBOARD_EVAL] 请针对以下【每日随口练】英语对话生成结构化学习报告（情景=${sceneTitle} / ${sceneEn}，难度=${difficultyLabel}，模式=${practiceMode}，时长=${durationSec}秒）：`,
      lines || '学生完成了日常英文打招呼与情景问答练习。',
      '仅输出单个合法JSON对象（无Markdown反引号）：',
      '{"score":88,"levelBadge":"流利沟通","fluency":87,"vocabulary":85,"grammar":88,"pronunciation":90,"summary":"温暖具体、指出亮点和下一步方向的中文总结","highlights":["本次表现不错的一句英文表达或亮点"],"suggestions":["针对该情景的一条可落地提升建议","推荐记忆的1个实用地道短语"]}'
    ].join('\n');

    return postStructuredWithChatFallback({
      endpoint: '',
      body: { difficultyLabel, sceneTitle, sceneEn, practiceMode, durationSec, history, model: opts.model || '' },
      chatPayload: { role: 'homework', prompt, conversationKey: 'spk_daily_report_' + Date.now(), model: opts.model || '' },
      parseFn: (d) => (d && (d.score !== undefined || d.summary) ? { ok: true, ...d } : null),
      timeoutMs: opts.timeoutMs || 32000
    });
  }

  async function stepSpeakingMock(opts = {}) {
    const examType = String(opts.examType || 'DSE');
    const gradeLevel = 'HKDSE 应考考生';
    const dseCriteria = String(opts.dseCriteria || '').trim();
    const action = String(opts.action || 'next');
    const part = Number(opts.part || 1);
    const questionIndex = Number(opts.questionIndex || 0);
    const history = Array.isArray(opts.history) ? opts.history : [];
    const transcript = String(opts.transcript || '').trim();
    const isIelts = examType.toUpperCase() === 'IELTS';
    const prompt = action === 'report'
      ? (isIelts
          ? `[CHALKBOARD_EVAL] 根据全真雅思模考对话记录输出完整四维Band评分JSON：{"overallBand":6.5,"fluency":{"score":6.5,"comment":"..."},"lexical":{"score":6.5,"comment":"..."},"grammar":{"score":6.0,"comment":"..."},"pronunciation":{"score":6.5,"comment":"..."},"overallSummary":"...","strengths":["..."],"improvements":["..."],"upgradeSample":"..."}`
          : `[CHALKBOARD_EVAL] 根据 HKDSE Paper 4 模考对话记录，将考生视为即将参加真实 HKDSE 公开考试的考生，严格按 HKEAA 官方 0–7 整数等级制输出四维评分JSON（不按体系或年级折算，dseLevel 如 Level 5）：{"dseLevel":"Level 5","overallBand":"Level 5","pronunciation":{"score":5,"comment":"..."},"communication":{"score":5,"comment":"..."},"vocabulary":{"score":5,"comment":"..."},"ideas":{"score":5,"comment":"..."},"overallSummary":"...","strengths":["..."],"improvements":["..."],"upgradeSample":"..."}`)
      : (isIelts
          ? `[CHALKBOARD_EVAL] 雅思认证考官Sam当前位于Part ${part}第${questionIndex + 1}题。${transcript ? '考生作答:' + transcript : ''} 请输出合法JSON：{"examinerText":"...","zhHint":"...","cueCard":null}`
          : `[CHALKBOARD_EVAL] 香港 HKDSE Paper 4 考官Sam当前位于 ${part === 1 ? 'Part A 小组互动' : 'Part B 个人短讲'} 第${questionIndex + 1}轮（面向即将参加 HKDSE 公开考试的考生）。${dseCriteria ? '准绳：' + dseCriteria + '。' : ''}${transcript ? '考生作答:' + transcript : ''} 请输出合法JSON：{"examinerText":"...","zhHint":"...","cueCard":null}`);

    return postStructuredWithChatFallback({
      endpoint: '/api/speaking/mock',
      body: { examType, gradeLevel, dseCriteria, action, part, questionIndex, history, transcript, conversationKey: opts.conversationKey || '', model: opts.model || '' },
      chatPayload: { role: 'homework', prompt, conversationKey: opts.conversationKey || 'spk_mock_turn', model: opts.model || '' },
      parseFn: (d) => (d && (d.examinerText || d.overallBand || d.dseLevel) ? { ok: true, ...d } : null),
      timeoutMs: opts.timeoutMs || 38000
    });
  }

  async function translateSimultaneous(opts = {}) {
    const sourceLang = String(opts.sourceLang || '中文');
    const targetLang = String(opts.targetLang || 'English');
    const text = String(opts.text || '').trim();
    if (!text) return { ok: false };
    const prompt = `[CHALKBOARD_EVAL] 同声传译(${sourceLang} -> ${targetLang})："${text}"。仅输出合法JSON：{"translated":"准确自然的目标语译文"}`;

    return postStructuredWithChatFallback({
      endpoint: '/api/speaking/translate',
      body: { sourceLang, targetLang, text, conversationKey: opts.conversationKey || '', model: opts.model || '' },
      chatPayload: { role: 'homework', prompt, conversationKey: opts.conversationKey || 'spk_trans', model: opts.model || '' },
      parseFn: (d) => (d && d.translated ? { ok: true, ...d } : null),
      timeoutMs: opts.timeoutMs || 24000
    });
  }

  async function analyzeDiagnosis(opts = {}) {
    const imageDataUrl = opts.imageDataUrl || '';
    const imageDataUrls = Array.isArray(opts.imageDataUrls) ? opts.imageDataUrls.filter(Boolean).slice(0, 4) : [];
    const primaryImg = imageDataUrl || imageDataUrls[0] || '';
    const homeworkSummary = String(opts.homeworkSummary || '').trim();
    const pagesCount = Math.max(1, Number(opts.pagesCount || imageDataUrls.length || 1));
    const gradeLevel = String(opts.gradeLevel || '中六').trim();
    const examSystem = String(opts.examSystem || '香港DSE考试体系').trim();
    const studentName = String(opts.studentName || '威小小').trim();
    const subjectHint = String(opts.subjectHint || '自动识别').trim();
    if (!primaryImg && !homeworkSummary) return { ok: false };

    const reqBody = {
      imageDataUrl: primaryImg,
      imageDataUrls: imageDataUrls.length ? imageDataUrls : (primaryImg ? [primaryImg] : []),
      pagesCount,
      gradeLevel,
      examSystem,
      studentName,
      subjectHint,
      homeworkSummary,
      model: opts.model || ''
    };
    const isValidDiagnosis = (d) => (d && (Array.isArray(d.knowledgePoints) || typeof d.score === 'number') ? { ok: true, ...d } : null);
    const timeoutMs = opts.timeoutMs || 55000;
    const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : null;

    // 1. 优先走 SSE 流式诊断通道，实时回传真实思考过程与耗时
    try {
      const baseUrl = getBaseUrl();
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), timeoutMs);
      const resp = await fetch(baseUrl + '/api/diagnosis/analyze/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqBody),
        signal: ctrl.signal
      });
      if (resp.ok && resp.body && typeof resp.body.getReader === 'function') {
        const reader = resp.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';
        let finalDone = null;

        const handleSseBlock = (block) => {
          const lines = block.split(/\r?\n/);
          let eventName = 'message';
          const dataLines = [];
          for (const line of lines) {
            if (line.startsWith('event:')) eventName = line.slice(6).trim();
            else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
          }
          if (!dataLines.length) return;
          let parsed = {};
          try { parsed = JSON.parse(dataLines.join('\n')); } catch (e) { return; }
          if (eventName === 'status' && onProgress) {
            onProgress({ stage: parsed.stage || 'status', message: parsed.message || '', thoughtText: '', elapsedMs: Number(parsed.elapsedMs) || 0 });
          } else if (eventName === 'thinking' && onProgress) {
            onProgress({ stage: 'thinking', message: '正在深度识图与逐题核验...', thoughtText: parsed.text || '', elapsedMs: Number(parsed.elapsedMs) || 0 });
          } else if (eventName === 'done') {
            finalDone = parsed;
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split(/\r?\n\r?\n/);
          buffer = parts.pop() || '';
          for (const part of parts) {
            if (part.trim()) handleSseBlock(part);
          }
        }
        if (buffer.trim()) handleSseBlock(buffer);
        clearTimeout(tid);

        const checked = isValidDiagnosis(finalDone);
        if (checked) return checked;
      } else {
        clearTimeout(tid);
      }
    } catch (streamErr) {
      // 流式不可用时自动降级到普通 JSON / chat 兜底
    }

    const subjDesc = (!subjectHint || subjectHint === '自动识别')
      ? '请先自动判断照片所属学科（语文/数学/英语/物理/化学/生物/历史/地理等）'
      : `学科参考：${subjectHint}（若照片内容明显属于其他学科，请以照片实际学科为准）`;

    const prompt = [
      `[CHALKBOARD_EVAL] 请作为资深全科（语数英物化生史地）K-12 及 HKDSE 学情诊断首席名师，针对学生【${studentName} / ${examSystem} ${gradeLevel}】提交的 ${pagesCount} 页已作答题目/试卷照片进行全面诊断。${subjDesc}。`,
      homeworkSummary ? `补充作业内容：${homeworkSummary}` : '',
      '要求：1) 准确识别学科(subjectName/subjectTag)、卷面类型(paperType)与逐题作答正误(right/partial/wrong)，每道题标明所属页码 pageIndex（从1开始）；2) 归因维度(errorBreakdown)与五维能力(dimensions)必须贴合该学科真实特点（理科重概念/公式/步骤/计算单位，文科与英语重词汇语法/材料读图/采分术语/逻辑）；3) 给出具体的逐题错步或采分点命中/遗漏对照(stepFindings)。',
      '仅输出单个合法JSON对象（无Markdown反引号）：',
      '{"subjectName":"物理","subjectTag":"物","subjectMode":"stem","paperType":"力学综合练习","score":58,"beatPercent":46,"speechBubble":"继续加油！","heroGreeting":"同学，可以先学习一下薄弱知识点，巩固一下基础哦","upliftSummary":"优先攻克核心薄弱点，预计掌握度可提升至 80 分+","errorBreakdown":[{"key":"concept","label":"概念原理偏差","pct":40,"count":1,"note":"说明具体错因"},{"key":"method","label":"公式/方法漏步","pct":40,"count":1,"note":"说明漏步或方法误用"},{"key":"reading","label":"审题/读图遗漏","pct":20,"count":1,"note":"说明条件遗漏"},{"key":"norm","label":"计算与规范表达","pct":0,"count":0,"note":"书写/单位/术语评价"}],"stepFindings":[{"qLabel":"第2题","pageIndex":1,"status":"wrong","title":"简明错因或亮点标题","detail":"结合学生手写内容的具体分析","hitPoints":["已写对/已踩中要点"],"missPoints":["遗漏步骤或缺失采分关键词"]}],"typeStats":[{"label":"选择题","total":4,"correct":3},{"label":"解答题","total":2,"correct":1}],"dimensions":[{"label":"概念理解","val":55},{"label":"模型应用","val":52},{"label":"推导步骤","val":60},{"label":"审题读图","val":48},{"label":"计算规范","val":70}],"knowledgePoints":[{"id":"kp_1","name":"核心知识点名称","tags":["难点"],"mastery":25,"delta":0,"status":"weak","statusLabel":"高频易错","errorReason":"错因说明"}],"homeworkQuestions":[{"index":1,"pageIndex":1,"qType":"选择题","stem":"题干","studentAnswer":"学生答案","correctAnswer":"正确答案","isCorrect":false,"scoreStatus":"wrong","concept":"核心概念","steps":["步骤1","步骤2"]}]}'
    ].filter(Boolean).join('\n');

    return postStructuredWithChatFallback({
      endpoint: '/api/diagnosis/analyze',
      body: reqBody,
      chatPayload: {
        role: 'homework',
        prompt,
        imageDataUrl: primaryImg || undefined,
        conversationKey: 'diag_an_' + Date.now(),
        model: opts.model || ''
      },
      parseFn: isValidDiagnosis,
      timeoutMs
    });
  }

  async function generateDiagnosisPractice(opts = {}) {
    const knowledgePoint = String(opts.knowledgePoint || '核心知识点').trim();
    const subjectName = String(opts.subjectName || '数学').trim();
    const gradeLevel = String(opts.gradeLevel || '中六').trim();
    const examSystem = String(opts.examSystem || '香港DSE考试体系').trim();
    const mode = opts.mode === 'boost' ? 'boost' : 'weak';
    const count = Math.max(2, Math.min(5, Number(opts.count || 3)));
    const prompt = [
      `[CHALKBOARD_EVAL] 请作为资深【${subjectName}】命题名师，针对知识点【${knowledgePoint}】（${examSystem} ${gradeLevel}，模式=${mode}），命制 ${count} 道含 A/B/C 三选项的高质量${subjectName}巩固选择题及分步解析（英语题干与选项用英文，解析用中文；文史地生可附简短材料背景）。`,
      '仅输出单个合法JSON对象（无Markdown反引号）：',
      '{"practiceTitle":"举一反三练习","questions":[{"id":"ai_q1","type":"选择题","stem":"题干","options":[{"key":"A","text":"选项A"},{"key":"B","text":"选项B"},{"key":"C","text":"选项C"}],"answer":"C","explanation":"解析","knowledgePoint":"' + knowledgePoint + '"}]}'
    ].join('\n');

    return postStructuredWithChatFallback({
      endpoint: '/api/diagnosis/practice',
      body: { knowledgePoint, subjectName, gradeLevel, examSystem, mode, count, model: opts.model || '' },
      chatPayload: { role: 'homework', prompt, conversationKey: 'diag_prac_' + Date.now(), model: opts.model || '' },
      parseFn: (d) => (d && Array.isArray(d.questions) && d.questions.length ? { ok: true, ...d } : null),
      timeoutMs: opts.timeoutMs || 36000
    });
  }

  async function callDseSpeaking(opts = {}) {
    const action = String(opts.action || '').trim();
    if (!action) return { ok: false, offline: false };
    const baseUrl = getBaseUrl();
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), opts.timeoutMs || 38000);
    try {
      const resp = await fetch(baseUrl + '/api/dse/speaking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          gradeLevel: 'HKDSE 应考考生',
          topic: opts.topic || '',
          paper: opts.paper || null,
          groupStyle: opts.groupStyle || 'balanced',
          prepNotes: opts.prepNotes || '',
          turnHistory: Array.isArray(opts.turnHistory) ? opts.turnHistory : [],
          coveredBullets: Array.isArray(opts.coveredBullets) ? opts.coveredBullets : [],
          studentTurn: opts.studentTurn || '',
          remainingSec: opts.remainingSec != null ? Number(opts.remainingSec) : null,
          passTurn: Boolean(opts.passTurn),
          targetPeer: opts.targetPeer || null,
          partAAssessment: opts.partAAssessment || null,
          tierCandidates: Array.isArray(opts.tierCandidates) ? opts.tierCandidates : [],
          question: opts.question || null,
          partBQuestion: opts.partBQuestion || null,
          partBTranscript: opts.partBTranscript || '',
          partBDurationSec: Number(opts.partBDurationSec || 45),
          durationSec: Number(opts.durationSec || 45),
          conversationKey: opts.conversationKey || '',
          model: opts.model || ''
        }),
        signal: ctrl.signal
      });
      clearTimeout(tid);
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.ok) return { ...data, aiLive: true };
      }
      return { ok: false, aiLive: false, offline: false };
    } catch (e) {
      clearTimeout(tid);
      return { ok: false, aiLive: false, offline: true, error: e.message || 'Bridge unreachable' };
    }
  }

  global.AiBridge = {
    getBaseUrl,
    checkHealth,
    ask,
    evaluateHomework,
    recognizeHomework,
    suggestHomeworkQuestions,
    analyzeEssay,
    polishEssay,
    evaluateSpeakingTopic,
    chatSpeakingAria,
    evaluateDailyReport,
    stepSpeakingMock,
    callDseSpeaking,
    translateSimultaneous,
    analyzeDiagnosis,
    generateDiagnosisPractice,
    createRecorder,
    encodeWav16k,
    recognizeWavBlob
  };
})(window);
