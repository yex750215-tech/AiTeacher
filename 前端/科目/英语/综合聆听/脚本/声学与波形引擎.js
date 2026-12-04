/**
 * HKDSE 综合聆听 — 多口音神经语音播放引擎、Web Audio 考场 FM 音效与动态 Canvas 波形引擎
 */
(function (global) {
  'use strict';

  const App = (global.DseListenApp = global.DseListenApp || {});
  const L = (global.DseListenData = global.DseListenData || {});

  const BRIDGE_ORIGIN = (function () {
    try {
      if (global.location && global.location.protocol && global.location.protocol.startsWith('http') && global.location.port === '8766') {
        return '';
      }
    } catch (e) {}
    return 'http://127.0.0.1:8766';
  })();

  let playToken = 0;
  let activeAudio = null;
  let fallbackTimer = null;
  let waveAnimRaf = null;
  let lineProgress = 0;
  let lineStartTs = 0;
  let estLineDurationMs = 4500;
  const blobCache = new Map();
  let bridgeDownUntil = 0;

  /* ==================== Web Audio 考场 FM 底噪 & HKEAA 开考提示乐 ==================== */
  let fmCtx = null;
  let fmNodes = null;

  function setFmNoise(enabled) {
    App.state.fmNoiseOn = Boolean(enabled);
    if (!enabled) {
      if (fmNodes) {
        try { fmNodes.src.stop(); } catch (e) {}
        try { fmNodes.gain.disconnect(); } catch (e) {}
        fmNodes = null;
      }
      if (fmCtx) {
        try { fmCtx.close(); } catch (e) {}
        fmCtx = null;
      }
      return;
    }
    if (fmNodes) return;
    try {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      fmCtx = new AudioCtx();
      const bufferSize = fmCtx.sampleRate * 2;
      const noiseBuf = fmCtx.createBuffer(1, bufferSize, fmCtx.sampleRate);
      const output = noiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        output[i] = (b0 + b1 + b2 + white * 0.12) * 0.25;
      }
      const src = fmCtx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;

      const bandpass = fmCtx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 1850;
      bandpass.Q.value = 0.9;

      const gain = fmCtx.createGain();
      gain.gain.value = 0.042; // 真实而柔和的收音机底噪，不刺耳

      src.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(fmCtx.destination);
      src.start();
      fmNodes = { src, bandpass, gain };
    } catch (e) {}
  }

  function playExamChime() {
    // 柔和模拟 HKEAA 考场 Green Sleeves 风格准备提示旋律
    try {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const melody = [
        [440.0, 0.00, 0.26],
        [523.25, 0.26, 0.36],
        [587.33, 0.62, 0.24],
        [659.25, 0.88, 0.34],
        [698.46, 1.24, 0.18],
        [659.25, 1.44, 0.42]
      ];
      melody.forEach(([freq, start, dur]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
        gain.gain.setValueAtTime(0.0001, ctx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + dur + 0.04);
      });
      setTimeout(() => { try { ctx.close(); } catch (e) {} }, 2200);
    } catch (e) {}
  }

  /* ==================== 口音与语音参数映射 ==================== */
  function resolveSpeakerVoice(speakerId, accentOverride) {
    const mode = accentOverride || App.state.accentMode || 'mixed';
    const base = (L.SPEAKER_VOICES && L.SPEAKER_VOICES[speakerId]) || L.SPEAKER_VOICES.host_uk;
    const isFemale = base.gender === 'F';

    if (mode === 'uk') {
      return { voice: isFemale ? 'en-GB-SoniaNeural' : 'en-GB-RyanNeural', lang: 'en-GB', label: '英音 UK' };
    }
    if (mode === 'hk') {
      return { voice: isFemale ? 'en-HK-YanNeural' : 'en-HK-SamNeural', lang: 'en-HK', label: '港音 HK' };
    }
    if (mode === 'au') {
      return { voice: isFemale ? 'en-AU-NatashaNeural' : 'en-AU-WilliamNeural', lang: 'en-AU', label: '澳音 AU' };
    }
    if (mode === 'us') {
      return { voice: isFemale ? 'en-US-JennyNeural' : 'en-US-GuyNeural', lang: 'en-US', label: '美音 US' };
    }
    return { voice: base.voice, lang: base.lang, label: base.accent };
  }

  function rateToEdgeStr(rate) {
    const r = Math.max(0.6, Math.min(1.4, Number(rate) || 1.0));
    const pct = Math.round((r - 1) * 100);
    return (pct >= 0 ? '+' : '') + pct + '%';
  }

  function stopPlayback() {
    playToken += 1;
    clearTimeout(fallbackTimer);
    fallbackTimer = null;
    App.state.isPlaying = false;
    if (activeAudio) {
      try {
        activeAudio.pause();
        activeAudio.currentTime = 0;
        activeAudio.onended = null;
        activeAudio.onerror = null;
      } catch (e) {}
      activeAudio = null;
    }
    try {
      if ('speechSynthesis' in global) global.speechSynthesis.cancel();
    } catch (e) {}
    if (waveAnimRaf) {
      cancelAnimationFrame(waveAnimRaf);
      waveAnimRaf = null;
    }
    if (typeof App.syncPlayButtonUi === 'function') App.syncPlayButtonUi();
    renderWaveform();
  }

  async function fetchTtsBlobUrl(text, voice, rate) {
    const clean = String(text || '').trim();
    if (!clean || Date.now() < bridgeDownUntil) return '';
    const rateStr = rateToEdgeStr(rate);
    const key = `${voice}|${rateStr}|${clean}`;
    if (blobCache.has(key)) return blobCache.get(key);
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 5000);
      const resp = await fetch(`${BRIDGE_ORIGIN}/api/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: clean, voice, rate: rateStr, pitch: '+0Hz' }),
        signal: ctrl.signal
      });
      clearTimeout(tid);
      if (resp.ok) {
        const blob = await resp.blob();
        if (blob && blob.size > 400) {
          const url = URL.createObjectURL(blob);
          blobCache.set(key, url);
          return url;
        }
      }
    } catch (e) {
      bridgeDownUntil = Date.now() + 10000;
    }
    return '';
  }

  function pickBrowserVoice(lang) {
    try {
      const voices = (global.speechSynthesis && global.speechSynthesis.getVoices()) || [];
      const low = String(lang || 'en-GB').toLowerCase();
      return voices.find((v) => v.lang && v.lang.toLowerCase() === low && /Natural|Online|Google|Microsoft/i.test(v.name))
        || voices.find((v) => v.lang && v.lang.toLowerCase() === low)
        || voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('en-'))
        || null;
    } catch (e) {
      return null;
    }
  }

  function speakSingle({ text, voice, lang, rate = 1.0, onStart, onEnd }) {
    stopPlayback();
    const myToken = playToken;
    const clean = String(text || '').trim();
    if (!clean) {
      if (typeof onEnd === 'function') onEnd();
      return;
    }
    const words = clean.split(/\s+/).length;
    estLineDurationMs = Math.max(1800, Math.round((words / 2.55) * 1000 / Math.max(0.65, rate)));
    lineProgress = 0;
    lineStartTs = performance.now();
    App.state.isPlaying = true;
    if (typeof App.syncPlayButtonUi === 'function') App.syncPlayButtonUi();
    startWaveTicker();

    (async () => {
      const blobUrl = await fetchTtsBlobUrl(clean, voice || 'en-GB-SoniaNeural', rate);
      if (myToken !== playToken) return;

      if (blobUrl) {
        try {
          const audio = new Audio(blobUrl);
          activeAudio = audio;
          audio.onloadedmetadata = () => {
            if (audio.duration && Number.isFinite(audio.duration)) {
              estLineDurationMs = audio.duration * 1000;
            }
          };
          audio.onplaying = () => {
            lineStartTs = performance.now();
            if (myToken === playToken && typeof onStart === 'function') onStart();
          };
          audio.onended = () => {
            if (activeAudio === audio) activeAudio = null;
            if (myToken !== playToken) return;
            lineProgress = 1;
            App.state.isPlaying = false;
            if (typeof App.syncPlayButtonUi === 'function') App.syncPlayButtonUi();
            renderWaveform();
            if (typeof onEnd === 'function') onEnd();
          };
          audio.onerror = () => {
            if (myToken === playToken) fallbackSpeak(clean, lang, rate, myToken, onStart, onEnd);
          };
          const p = audio.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {
              if (myToken === playToken) fallbackSpeak(clean, lang, rate, myToken, onStart, onEnd);
            });
          }
          return;
        } catch (e) {}
      }
      fallbackSpeak(clean, lang, rate, myToken, onStart, onEnd);
    })();
  }

  function fallbackSpeak(clean, lang, rate, myToken, onStart, onEnd) {
    if (!('speechSynthesis' in global)) {
      if (typeof onStart === 'function') onStart();
      fallbackTimer = setTimeout(() => {
        if (myToken !== playToken) return;
        App.state.isPlaying = false;
        if (typeof App.syncPlayButtonUi === 'function') App.syncPlayButtonUi();
        if (typeof onEnd === 'function') onEnd();
      }, estLineDurationMs);
      return;
    }
    try {
      global.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = lang || 'en-GB';
      utter.rate = Math.max(0.6, Math.min(1.45, Number(rate) || 1.0));
      const v = pickBrowserVoice(utter.lang);
      if (v) utter.voice = v;

      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        clearTimeout(fallbackTimer);
        if (myToken !== playToken) return;
        lineProgress = 1;
        App.state.isPlaying = false;
        if (typeof App.syncPlayButtonUi === 'function') App.syncPlayButtonUi();
        renderWaveform();
        if (typeof onEnd === 'function') onEnd();
      };
      utter.onstart = () => {
        lineStartTs = performance.now();
        if (myToken === playToken && typeof onStart === 'function') onStart();
      };
      utter.onend = done;
      utter.onerror = done;
      global.speechSynthesis.speak(utter);
      fallbackTimer = setTimeout(done, estLineDurationMs + 3500);
    } catch (e) {
      App.state.isPlaying = false;
      if (typeof App.syncPlayButtonUi === 'function') App.syncPlayButtonUi();
    }
  }

  function playLineSequence(setObj, startIdx, opts = {}) {
    if (!setObj || !Array.isArray(setObj.lines) || !setObj.lines.length) return;
    const total = setObj.lines.length;
    const idx = Math.max(0, Math.min(total - 1, Number(startIdx) || 0));
    const line = setObj.lines[idx];
    const rate = opts.rate || App.state.playbackRate || 1.0;
    const accentOverride = opts.accentMode || App.state.accentMode || 'mixed';
    const voiceMeta = resolveSpeakerVoice(line.speakerId, accentOverride);

    if (typeof opts.onLineChange === 'function') opts.onLineChange(idx, voiceMeta);

    // 预加载下一句音频，实现零卡顿连播
    if (idx + 1 < total) {
      const nextLine = setObj.lines[idx + 1];
      const nextVoice = resolveSpeakerVoice(nextLine.speakerId, accentOverride);
      fetchTtsBlobUrl(nextLine.en, nextVoice.voice, rate).catch(() => {});
    }

    speakSingle({
      text: line.en,
      voice: voiceMeta.voice,
      lang: voiceMeta.lang,
      rate,
      onEnd: () => {
        if (opts.singleOnly) return;
        // 单句循环
        if (opts.useStudioLoop && App.state.loopLine) {
          setTimeout(() => playLineSequence(setObj, idx, opts), 320);
          return;
        }
        // A-B 区间循环
        if (opts.useStudioLoop && App.state.abRange) {
          const { start, end } = App.state.abRange;
          const nextAb = idx >= end ? start : idx + 1;
          setTimeout(() => playLineSequence(setObj, nextAb, opts), 340);
          return;
        }
        if (idx + 1 < total) {
          setTimeout(() => playLineSequence(setObj, idx + 1, opts), 360);
        } else if (typeof opts.onFinishAll === 'function') {
          opts.onFinishAll();
        }
      }
    });
  }

  /* ==================== 动态交互式 Canvas 波形图 + 考点锚点 ==================== */
  function startWaveTicker() {
    if (waveAnimRaf) cancelAnimationFrame(waveAnimRaf);
    const tick = () => {
      if (!App.state.isPlaying) {
        waveAnimRaf = null;
        return;
      }
      if (activeAudio && activeAudio.duration && Number.isFinite(activeAudio.duration)) {
        lineProgress = Math.min(1, activeAudio.currentTime / activeAudio.duration);
      } else {
        lineProgress = Math.min(0.98, (performance.now() - lineStartTs) / Math.max(1200, estLineDurationMs));
      }
      renderWaveform();
      waveAnimRaf = requestAnimationFrame(tick);
    };
    waveAnimRaf = requestAnimationFrame(tick);
  }

  function renderWaveform() {
    const canvas = App.$('studio-wave-canvas');
    const setObj = App.state.currentSet;
    if (!canvas || !setObj || !setObj.lines || !setObj.lines.length) return;

    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const lines = setObj.lines;
    const count = lines.length;
    const segW = W / count;
    const activeIdx = App.state.activeLineIdx || 0;

    // A-B 复读区间柔紫底色
    if (App.state.abRange) {
      const { start, end } = App.state.abRange;
      ctx.fillStyle = 'rgba(139, 92, 246, 0.14)';
      ctx.fillRect(start * segW, 0, (end - start + 1) * segW, H);
      ctx.strokeStyle = '#8b5cf6';
      ctx.lineWidth = 2;
      ctx.strokeRect(start * segW + 1, 1, (end - start + 1) * segW - 2, H - 2);
    }

    // 当前活跃句背景高亮
    ctx.fillStyle = 'rgba(59, 130, 246, 0.11)';
    ctx.fillRect(activeIdx * segW, 0, segW, H);

    // 绘制模拟声学频谱柱状波形
    const totalBars = 128;
    const barSlot = W / totalBars;
    const barW = Math.max(3, barSlot * 0.56);
    const globalCursorX = (activeIdx + (App.state.isPlaying ? lineProgress : 0.15)) * segW;

    for (let i = 0; i < totalBars; i++) {
      const x = i * barSlot + (barSlot - barW) / 2;
      const lineIdx = Math.min(count - 1, Math.floor((x / W) * count));
      const seed = (i * 19 + lineIdx * 37 + (setObj.id ? setObj.id.length * 13 : 7)) % 100;
      const norm = 0.24 + 0.52 * Math.abs(Math.sin(seed * 0.14 + i * 0.35));
      const pulse = (App.state.isPlaying && lineIdx === activeIdx)
        ? 0.85 + 0.28 * Math.sin(performance.now() * 0.012 + i * 0.8)
        : 1;
      const barH = Math.min(H - 22, Math.max(10, norm * pulse * (H - 26)));
      const y = (H - barH) / 2 + 4;

      if (x <= globalCursorX && lineIdx === activeIdx) {
        ctx.fillStyle = '#2563eb';
      } else if (lineIdx < activeIdx) {
        ctx.fillStyle = '#93c5fd';
      } else if (lineIdx === activeIdx) {
        ctx.fillStyle = '#60a5fa';
      } else {
        ctx.fillStyle = '#cbd5e1';
      }
      ctx.beginPath();
      ctx.roundRect(x, y, barW, barH, 3);
      ctx.fill();
    }

    // 绘制句间分割线与顶部考点标记针（陷阱红 / 答案绿 / 音变紫）
    lines.forEach((ln, idx) => {
      const sx = idx * segW;
      if (idx > 0) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, 8);
        ctx.lineTo(sx, H - 8);
        ctx.stroke();
      }
      let pinX = sx + 14;
      const drawPin = (color) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(pinX, 11, 5, 0, Math.PI * 2);
        ctx.fill();
        pinX += 14;
      };
      if (ln.traps && ln.traps.length) drawPin('#ef4444');
      if (ln.answerAnchor) drawPin('#10b981');
      if (ln.phonetics && ln.phonetics.length) drawPin('#8b5cf6');
    });

    // 实时播放指示光标
    ctx.strokeStyle = '#ff7a29';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(globalCursorX, 4);
    ctx.lineTo(globalCursorX, H - 4);
    ctx.stroke();
  }

  App.AudioEngine = {
    resolveSpeakerVoice,
    speakSingle,
    playLineSequence,
    stopPlayback,
    setFmNoise,
    playExamChime,
    renderWaveform
  };
})(window);
