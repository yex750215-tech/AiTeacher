/**
 * 威学100 全端统一 AI 老师神经网络语音包引擎 (公共/脚本/老师语音.js)
 * 优先播放高保真微软晓晓离线语音包 MP3 (zh-CN-XiaoxiaoNeural) -> 其次调用本地 8766 实时 Neural TTS -> 最终兜底浏览器最甜美自然中文女声
 */
(function (global) {
  'use strict';

  const BRIDGE_ORIGIN = (function () {
    try {
      if (global.location && global.location.protocol && global.location.protocol.startsWith('http') && global.location.port === '8766') {
        return '';
      }
    } catch (e) {}
    return 'http://127.0.0.1:8766';
  })();

  // 解析公共/目录基准路径，保证任意子目录页面都能准确找到 voice-pack/*.mp3
  const PUBLIC_BASE_URL = (function () {
    try {
      const cur = document.currentScript && document.currentScript.src;
      if (cur) return new URL('../', cur).href;
    } catch (e) {}
    return '../公共/';
  })();

  // 若宿主页面尚未单独引入 voice-manifest.js，则自动按需加载
  (function ensureManifestLoaded() {
    if (global.TEACHER_VOICE_MANIFEST || typeof document === 'undefined' || !document.head) return;
    try {
      const s = document.createElement('script');
      s.src = PUBLIC_BASE_URL + '语音包/语音包索引.js';
      s.async = true;
      document.head.appendChild(s);
    } catch (e) {}
  })();

  let activeAudio = null;
  let playToken = 0;
  let fallbackTimer = null;
  let bridgeOfflineUntil = 0;
  const blobCache = new Map();
  const inFlightTts = new Map();

  function fetchBridgeTtsBlobUrl(cacheKey, payload, timeoutMs) {
    if (blobCache.has(cacheKey)) {
      return Promise.resolve(blobCache.get(cacheKey));
    }
    if (inFlightTts.has(cacheKey)) {
      return inFlightTts.get(cacheKey);
    }
    if (Date.now() <= bridgeOfflineUntil || typeof fetch !== 'function') {
      return Promise.resolve('');
    }
    const p = (async () => {
      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      const tid = controller ? setTimeout(() => controller.abort(), timeoutMs || 8500) : null;
      try {
        const resp = await fetch(`${BRIDGE_ORIGIN}/api/tts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller ? controller.signal : undefined
        });
        if (tid) clearTimeout(tid);
        if (resp.ok) {
          const blob = await resp.blob();
          if (blob && blob.size > 400 && typeof URL !== 'undefined' && URL.createObjectURL) {
            const blobUrl = URL.createObjectURL(blob);
            blobCache.set(cacheKey, blobUrl);
            return blobUrl;
          }
        }
        return '';
      } catch (err) {
        if (tid) clearTimeout(tid);
        const isAbort = err && err.name === 'AbortError';
        if (!isAbort) {
          // 仅在网络不可达（本地服务未启动）时短暂跳过桥接，不因单次超时误拉黑 Neural TTS
          bridgeOfflineUntil = Date.now() + 5000;
        }
        return '';
      } finally {
        inFlightTts.delete(cacheKey);
      }
    })();
    inFlightTts.set(cacheKey, p);
    return p;
  }

  function cleanDisplayText(raw) {
    return String(raw || '')
      .replace(/<[^>]+>/g, '')
      .replace(/[🐰🥕✨💖🎒🌟🌈💡⚙️🚀✕🔑*#_`]/g, '')
      .trim();
  }

  function normalizeForSpeech(txt) {
    return cleanDisplayText(txt)
      .replace(/\[[MA]\d\]/gi, '')
      .replace(/\[π\/3,\s*5π\/6\]/g, '三分之派到六分之五派')
      .replace(/sin\(π\/2\)=1/g, 'sine二分之派等于1')
      .replace(/sin\(5π\/6\)=1\/2/g, 'sine六分之五派等于二分之一')
      .replace(/π\/2/g, '二分之派')
      .replace(/π\/3/g, '三分之派')
      .replace(/π\/4/g, '四分之派')
      .replace(/5π\/6/g, '六分之五派')
      .replace(/1\/2/g, '二分之一')
      .replace(/sinθ/g, 'sine西塔')
      .replace(/θ/g, '西塔')
      .replace(/π/g, '派')
      .replace(/Δ/g, '德尔塔')
      .replace(/≠/g, '不等于')
      .replace(/≤/g, '小于等于')
      .replace(/≥/g, '大于等于')
      .replace(/∈/g, '属于')
      .replace(/√/g, '根号')
      .replace(/∠/g, '角')
      .replace(/△/g, '三角形')
      .replace(/∞/g, '无穷大')
      .replace(/([a-zA-Z0-9])²/g, '$1的平方')
      .replace(/([a-zA-Z0-9])³/g, '$1的立方')
      .replace(/2x\+π\/3/g, '2x加三分之派')
      .replace(/(\d+)\s*\+\s*(\d+)/g, '$1加$2')
      .replace(/(\d+)\s*\-\s*(\d+)/g, '$1减$2')
      .replace(/=/g, '等于')
      .replace(/[【】~～]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function pickBestBrowserVoice(langPref) {
    try {
      if (!('speechSynthesis' in global) || !global.speechSynthesis.getVoices) return null;
      const voices = global.speechSynthesis.getVoices() || [];
      const lang = String(langPref || 'zh-CN');
      const shortPrefix = lang.split('-')[0].toLowerCase();
      if (shortPrefix !== 'zh') {
        return voices.find(v => /Aria.*Natural|Ryan.*Natural|Sonia.*Natural|Jenny.*Natural|Microsoft/i.test(v.name) && v.lang && v.lang.toLowerCase().startsWith(shortPrefix))
          || voices.find(v => v.lang && v.lang.toLowerCase() === lang.toLowerCase())
          || voices.find(v => v.lang && v.lang.toLowerCase().startsWith(shortPrefix))
          || null;
      }
      return voices.find(v => /Xiaoxiao.*Natural|Microsoft Xiaoxiao/i.test(v.name) && v.lang && v.lang.startsWith('zh'))
        || voices.find(v => /Xiaoyi.*Natural|Microsoft Xiaoyi|Xiaoxiao|晓晓|Xiaoyi|晓伊/i.test(v.name) && v.lang && v.lang.startsWith('zh'))
        || voices.find(v => /Tingting|Yating|Meijia|Natural|Google/i.test(v.name) && v.lang && v.lang.startsWith('zh'))
        || voices.find(v => v.lang && v.lang.startsWith('zh'))
        || null;
    } catch (e) {
      return null;
    }
  }

  function stop() {
    playToken++;
    clearTimeout(fallbackTimer);
    fallbackTimer = null;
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
  }

  function playChime() {
    try {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.11);
        gain.gain.setValueAtTime(0.0001, ctx.currentTime + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.065, ctx.currentTime + idx * 0.11 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.11 + 0.65);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.11);
        osc.stop(ctx.currentTime + idx * 0.11 + 0.68);
      });
      setTimeout(() => { try { ctx.close(); } catch (e) {} }, 1600);
    } catch (e) {}
  }

  function playAudioUrl(url, token, opts) {
    return new Promise((resolve) => {
      if (typeof Audio === 'undefined') return resolve(false);
      try {
        const audio = new Audio(url);
        activeAudio = audio;
        let settled = false;
        const finish = (ok) => {
          if (settled) return;
          settled = true;
          if (activeAudio === audio) activeAudio = null;
          resolve(ok);
        };
        audio.onplaying = () => {
          if (token === playToken && typeof opts.onStart === 'function') opts.onStart();
        };
        audio.onended = () => {
          finish(true);
          if (token === playToken && typeof opts.onEnd === 'function') opts.onEnd();
        };
        audio.onerror = () => finish(false);

        const p = audio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (token !== playToken) {
              try { audio.pause(); } catch (e) {}
              finish(false);
            }
          }).catch(() => finish(false));
        }
      } catch (e) {
        resolve(false);
      }
    });
  }

  function speakWithBrowserFallback(spokenText, token, opts) {
    const estMs = Math.min(11000, Math.max(1800, spokenText.length * 195));
    if (!('speechSynthesis' in global)) {
      if (typeof opts.onStart === 'function') opts.onStart();
      fallbackTimer = setTimeout(() => {
        if (token === playToken && typeof opts.onEnd === 'function') opts.onEnd();
      }, opts.mutedDelay || estMs);
      return;
    }
    try {
      global.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(spokenText);
      const targetLang = opts.lang || 'zh-CN';
      utter.lang = targetLang;
      utter.rate = opts.rate || (targetLang.startsWith('zh') ? 0.99 : 0.96);
      utter.pitch = opts.pitch || (targetLang.startsWith('zh') ? 1.09 : 1.0);
      const voice = pickBestBrowserVoice(targetLang);
      if (voice) utter.voice = voice;

      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(fallbackTimer);
        if (token === playToken && typeof opts.onEnd === 'function') opts.onEnd();
      };
      utter.onstart = () => {
        if (token === playToken && typeof opts.onStart === 'function') opts.onStart();
      };
      utter.onend = finish;
      utter.onerror = finish;
      global.speechSynthesis.speak(utter);
      fallbackTimer = setTimeout(finish, estMs + 1600);
    } catch (e) {
      fallbackTimer = setTimeout(() => {
        if (token === playToken && typeof opts.onEnd === 'function') opts.onEnd();
      }, estMs);
    }
  }

  async function speak(rawText, options) {
    const opts = options || {};
    const display = cleanDisplayText(rawText);
    if (!display) {
      if (typeof opts.onEnd === 'function') setTimeout(opts.onEnd, 100);
      return;
    }

    stop();
    const myToken = playToken;

    // 1. 优先命中离线预设的 zh-CN-XiaoxiaoNeural 真人级语音包 MP3（支持纯 file:// 零延迟播放）
    const manifest = global.TEACHER_VOICE_MANIFEST || {};
    const rawTrimmed = String(rawText || '').trim();
    const packFile = manifest[rawTrimmed] || manifest[display];
    if (packFile && !opts.voice) {
      const mp3Url = PUBLIC_BASE_URL + '语音包/' + packFile;
      const played = await playAudioUrl(mp3Url, myToken, opts);
      if (played || myToken !== playToken) return;
    }

    // 2. 若本地 8766 语音服务在线，实时通过微软 Neural TTS 接口合成广播级人声
    const voiceId = opts.voice || 'zh-CN-XiaoxiaoNeural';
    const isZhVoice = voiceId.startsWith('zh-') && (!opts.lang || String(opts.lang).startsWith('zh'));
    const spoken = isZhVoice ? normalizeForSpeech(display) : display;
    const rateStr = opts.rateStr || (isZhVoice ? '+2%' : '+0%');
    const pitchStr = opts.pitchStr || (isZhVoice ? '+3Hz' : '+0Hz');
    const cacheKey = `${voiceId}|${rateStr}|${pitchStr}|${spoken}`;

    if (blobCache.has(cacheKey)) {
      const played = await playAudioUrl(blobCache.get(cacheKey), myToken, opts);
      if (played || myToken !== playToken) return;
    }

    if (Date.now() > bridgeOfflineUntil && typeof fetch === 'function') {
      let blobUrl = await fetchBridgeTtsBlobUrl(cacheKey, {
        text: spoken,
        voice: voiceId,
        rate: rateStr,
        pitch: pitchStr,
        priority: 'high'
      }, 9000);
      if (myToken !== playToken) return;
      if (!blobUrl && Date.now() > bridgeOfflineUntil) {
        // 若首次因偶发瞬态失败未取到音频，轻微让渡后补试一次
        await new Promise((r) => setTimeout(r, 320));
        if (myToken !== playToken) return;
        blobUrl = await fetchBridgeTtsBlobUrl(cacheKey, {
          text: spoken,
          voice: voiceId,
          rate: rateStr,
          pitch: pitchStr,
          priority: 'high'
        }, 9000);
        if (myToken !== playToken) return;
      }
      if (blobUrl) {
        const played = await playAudioUrl(blobUrl, myToken, opts);
        if (played || myToken !== playToken) return;
      }
    }

    // 3. 最终兜底：系统本地最自然的晓晓/中文女声
    if (myToken === playToken) {
      speakWithBrowserFallback(spoken, myToken, opts);
    }
  }

  async function preload(rawText, options) {
    const opts = options || {};
    const display = cleanDisplayText(rawText);
    if (!display || Date.now() <= bridgeOfflineUntil || typeof fetch !== 'function') return;
    const manifest = global.TEACHER_VOICE_MANIFEST || {};
    const rawTrimmed = String(rawText || '').trim();
    if ((manifest[rawTrimmed] || manifest[display]) && !opts.voice) return;

    const voiceId = opts.voice || 'zh-CN-XiaoxiaoNeural';
    const isZhVoice = voiceId.startsWith('zh-') && (!opts.lang || String(opts.lang).startsWith('zh'));
    const spoken = isZhVoice ? normalizeForSpeech(display) : display;
    if (!spoken) return;
    const rateStr = opts.rateStr || (isZhVoice ? '+2%' : '+0%');
    const pitchStr = opts.pitchStr || (isZhVoice ? '+3Hz' : '+0Hz');
    const cacheKey = `${voiceId}|${rateStr}|${pitchStr}|${spoken}`;
    if (blobCache.has(cacheKey) || inFlightTts.has(cacheKey)) return;

    await fetchBridgeTtsBlobUrl(cacheKey, {
      text: spoken,
      voice: voiceId,
      rate: rateStr,
      pitch: pitchStr,
      priority: 'low'
    }, 10500);
  }

  // 预热浏览器语音列表
  try {
    if ('speechSynthesis' in global && global.speechSynthesis.getVoices) {
      global.speechSynthesis.getVoices();
    }
  } catch (e) {}

  global.TeacherVoice = {
    speak,
    preload,
    stop,
    playChime,
    normalizeForSpeech,
    pickBestBrowserVoice
  };
})(window);
