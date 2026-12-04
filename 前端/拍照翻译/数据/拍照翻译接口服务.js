/**
 * 威学100 拍照翻译模块 — 后端接口通信、发音播报与跨页会话恢复服务 (前端/拍照翻译/数据/拍照翻译接口服务.js)
 */
(function (global) {
  'use strict';

  const SESSION_RESTORE_KEY = 'weixue_photo_translate_restore_v1';

  const LANGUAGES = [
    { code: 'auto', label: '自动检测', short: '自动' },
    { code: 'en', label: '英文', short: '英文' },
    { code: 'zh', label: '中文', short: '中文' },
    { code: 'ja', label: '日文', short: '日文' },
    { code: 'ko', label: '韩文', short: '韩文' },
    { code: 'fr', label: '法文', short: '法文' }
  ];

  const TARGET_LANGUAGES = LANGUAGES.filter((l) => l.code !== 'auto');

  function getBaseUrl() {
    if (global.AiBridge && typeof global.AiBridge.getBaseUrl === 'function') {
      return global.AiBridge.getBaseUrl();
    }
    if (global.location && global.location.protocol && global.location.protocol.startsWith('http') && global.location.port === '8766') {
      return global.location.origin;
    }
    return 'http://127.0.0.1:8766';
  }

  function getLangLabel(code) {
    const found = LANGUAGES.find((l) => l.code === code);
    return found ? found.label : (code === 'zh' ? '中文' : '英文');
  }

  async function postJson(path, payload, timeoutMs = 45000) {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const resp = await fetch(getBaseUrl() + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl.signal
      });
      clearTimeout(tid);
      if (!resp.ok) return { ok: false, offline: false, error: `HTTP ${resp.status}` };
      return await resp.json();
    } catch (e) {
      clearTimeout(tid);
      return {
        ok: false,
        offline: true,
        error: e && e.name === 'AbortError' ? '识别超时，请重试' : '本地 AI 服务未启动，请双击「双击启动平板首页.bat」启用实拍识别'
      };
    }
  }

  async function analyzePhoto(imageDataUrl, opts = {}) {
    return await postJson('/api/dict/photo-analyze', {
      imageDataUrl,
      sourceLang: opts.sourceLang || 'en',
      targetLang: opts.targetLang || 'zh'
    }, 45000);
  }

  async function analyzeVision(imageDataUrl, tab = 'smart') {
    return await postJson('/api/dict/photo-vision', {
      imageDataUrl,
      tab
    }, 45000);
  }

  async function translateText(text, sourceLang = 'en', targetLang = 'zh') {
    const clean = String(text || '').trim();
    if (!clean) return { ok: false, error: '请输入需要翻译的文字' };
    if (global.DictService && typeof global.DictService.lookup === 'function') {
      return await global.DictService.lookup(clean, {
        mode: 'translate',
        sourceLang: sourceLang === 'auto' ? 'auto' : sourceLang,
        targetLang: targetLang === 'auto' ? 'zh' : targetLang
      });
    }
    return await postJson('/api/dict/lookup', {
      query: clean,
      mode: 'translate',
      sourceLang,
      targetLang
    }, 28000);
  }

  async function lookupWordBrief(word, fallbackHint) {
    if (global.DictService && typeof global.DictService.lookupBrief === 'function') {
      return await global.DictService.lookupBrief(word, fallbackHint);
    }
    return {
      word,
      ukPhonetic: (fallbackHint && fallbackHint.uk) || '',
      usPhonetic: (fallbackHint && fallbackHint.us) || '',
      definitions: [{ pos: '', meaning: (fallbackHint && fallbackHint.brief) || '点击下方查看详细释义' }],
      brief: (fallbackHint && fallbackHint.brief) || ''
    };
  }

  function speak(text, accent, callbacks = {}) {
    if (global.DictService && typeof global.DictService.speak === 'function') {
      global.DictService.speak(text, accent, callbacks);
      return;
    }
    const clean = String(text || '').trim();
    if (!clean) return;
    try {
      if ('speechSynthesis' in global) {
        global.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = accent === 'zh' ? 'zh-CN' : (accent === 'uk' ? 'en-GB' : 'en-US');
        u.onstart = () => callbacks.onStart && callbacks.onStart();
        u.onend = () => callbacks.onEnd && callbacks.onEnd();
        u.onerror = () => callbacks.onEnd && callbacks.onEnd();
        global.speechSynthesis.speak(u);
      }
    } catch (e) {}
  }

  function stopSpeak() {
    if (global.DictService && typeof global.DictService.stopSpeak === 'function') {
      global.DictService.stopSpeak();
      return;
    }
    try {
      if ('speechSynthesis' in global) global.speechSynthesis.cancel();
    } catch (e) {}
  }

  function copyText(text, successMsg) {
    const clean = String(text || '').trim();
    if (!clean) return false;
    const done = () => {
      if (typeof global.showToast === 'function') {
        global.showToast(successMsg || '已复制到剪贴板', 1500);
      }
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(clean).then(done).catch(() => fallbackCopy(clean, done));
    } else {
      fallbackCopy(clean, done);
    }
    return true;
  }

  function fallbackCopy(str, cb) {
    try {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      if (cb) cb();
    } catch (e) {}
  }

  function saveRestoreSnapshot(snapshot) {
    try {
      sessionStorage.setItem(SESSION_RESTORE_KEY, JSON.stringify({
        ts: Date.now(),
        ...snapshot
      }));
    } catch (e) {}
  }

  function consumeRestoreSnapshot() {
    try {
      const raw = sessionStorage.getItem(SESSION_RESTORE_KEY);
      if (!raw) return null;
      sessionStorage.removeItem(SESSION_RESTORE_KEY);
      const parsed = JSON.parse(raw);
      if (parsed && Date.now() - Number(parsed.ts || 0) < 30 * 60 * 1000) {
        return parsed;
      }
    } catch (e) {}
    return null;
  }

  global.PhotoTranslateApi = {
    LANGUAGES,
    TARGET_LANGUAGES,
    getLangLabel,
    analyzePhoto,
    analyzeVision,
    translateText,
    lookupWordBrief,
    speak,
    stopSpeak,
    copyText,
    saveRestoreSnapshot,
    consumeRestoreSnapshot
  };
})(window);
