/**
 * 威学100 查词模块 — 查词/翻译/拍照识别接口与历史记录管理 (前端/查词/数据/查词历史与接口.js)
 */
(function (global) {
  'use strict';

  const HISTORY_KEY = 'weixue_dict_history_v1';
  const MAX_HISTORY = 30;
  const wordCache = new Map();
  const briefCache = new Map();
  const suggestCache = new Map();

  const DEFAULT_HISTORY = [
    { query: 'are', badge: '英中', kind: 'word', brief: 'v. 是；be 的现在时复数形式及第二人称单数形式（there are 表示“有、存在”）', ts: Date.now() - 180000 },
    { query: 'apple', badge: '英中', kind: 'word', brief: 'n. 苹果；苹果树；苹果公司（Apple Inc.）', ts: Date.now() - 120000 },
    { query: 'banana', badge: '英中', kind: 'word', brief: 'n. 香蕉；香蕉树；adj. 疯狂的', ts: Date.now() - 60000 }
  ];

  function getBaseUrl() {
    if (global.AiBridge && typeof global.AiBridge.getBaseUrl === 'function') {
      return global.AiBridge.getBaseUrl();
    }
    if (global.location && global.location.protocol && global.location.protocol.startsWith('http') && global.location.port === '8766') {
      return global.location.origin;
    }
    return 'http://127.0.0.1:8766';
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (raw === null) {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(DEFAULT_HISTORY));
        return DEFAULT_HISTORY.slice();
      }
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return DEFAULT_HISTORY.slice();
    }
  }

  function saveHistory(list) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify((list || []).slice(0, MAX_HISTORY)));
    } catch (e) {}
  }

  function addHistoryItem(item) {
    if (!item || !item.query) return loadHistory();
    const cleanQuery = String(item.query).trim();
    if (!cleanQuery) return loadHistory();
    const list = loadHistory().filter((x) => String(x.query || '').toLowerCase() !== cleanQuery.toLowerCase());
    list.unshift({
      query: cleanQuery,
      badge: item.badge || '英中',
      kind: item.kind || 'word',
      brief: String(item.brief || '').slice(0, 120),
      ts: Date.now()
    });
    saveHistory(list);
    return list;
  }

  function clearHistory() {
    saveHistory([]);
    return [];
  }

  function isEnglishWordQuery(query) {
    const q = String(query || '').trim();
    if (!q || /[\u4e00-\u9fff]/.test(q)) return false;
    if (/^[A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’-][A-Za-zÀ-ÖØ-öø-ÿ]+)*$/.test(q) && q.length <= 36) return true;
    const parts = q.split(/\s+/).filter(Boolean);
    return !/[.!?;:,]/.test(q) && parts.length <= 2 && parts.every((w) => /^[A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’-][A-Za-zÀ-ÖØ-öø-ÿ]+)*$/.test(w));
  }

  async function postJson(path, payload, timeoutMs = 30000) {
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
      return { ok: false, offline: true, error: e && e.name === 'AbortError' ? '请求超时，请重试' : '本地 AI 服务未连接' };
    }
  }

  /**
   * 查词或翻译核心入口
   * 策略：内置完整词典 0ms 瞬时响应；非完整内置词/任意句子/中译英调用后端 /api/dict/lookup
   */
  async function lookup(query, opts = {}) {
    const q = String(query || '').trim();
    if (!q) return { ok: false, error: '请输入单词或句子' };

    const mode = opts.mode || 'auto'; // auto | word | translate
    const sourceLang = opts.sourceLang || 'auto';
    const targetLang = opts.targetLang || 'auto';
    const preferWord = mode === 'word' || (mode === 'auto' && isEnglishWordQuery(q));
    const cacheKey = `${preferWord ? 'word' : 'translate'}|${sourceLang}|${targetLang}|${q.toLowerCase()}`;

    if (wordCache.has(cacheKey)) {
      return { ok: true, ...wordCache.get(cacheKey), cached: true };
    }

    // 1. 优先命中内置完整词典（如 and / apple / banana / others 等）
    if (preferWord && global.DictLocalDB) {
      const local = global.DictLocalDB.getLocalWord(q);
      if (local && !local.isCompactLocal) {
        wordCache.set(cacheKey, local);
        return { ok: true, ...local, source: 'local' };
      }

      // 若命中内置精简词典，先在线尝试丰富详情（超时较快），离线时立即可用精简详情
      if (local && local.isCompactLocal) {
        const remote = await postJson('/api/dict/lookup', { query: q, sourceLang: 'en', targetLang: 'zh', mode: 'word' }, 18000);
        if (remote && remote.ok && remote.word) {
          wordCache.set(cacheKey, remote);
          return remote;
        }
        return { ok: true, ...local, source: 'local-compact' };
      }
    }

    // 2. 中文短词先看本地映射（若后端在线优先后端，离线立刻用本地）
    const localZh = !preferWord && global.DictLocalDB ? global.DictLocalDB.getLocalZhTranslation(q) : null;

    const remote = await postJson('/api/dict/lookup', {
      query: q,
      sourceLang,
      targetLang,
      mode: preferWord ? 'word' : (mode === 'translate' ? 'translate' : 'auto')
    }, 28000);

    if (remote && remote.ok && (remote.word || remote.translatedText)) {
      wordCache.set(cacheKey, remote);
      return remote;
    }

    if (localZh) {
      return { ok: true, ...localZh, source: 'local-zh' };
    }

    return {
      ok: false,
      offline: Boolean(remote && remote.offline),
      error: (remote && remote.offline)
        ? '本地 AI 查词翻译服务未启动，请双击「双击启动平板首页.bat」开启完整在线查词与翻译'
        : ((remote && remote.error) || '暂未查到结果，请重试')
    };
  }

  /**
   * 在线联想词查询（优先有道词典词库，兜底百度词库）
   */
  async function suggestOnline(query, limit = 8) {
    const q = String(query || '').trim();
    if (!q || q.length > 48) return [];
    const key = `${q.toLowerCase()}|${limit}`;
    if (suggestCache.has(key)) return suggestCache.get(key);

    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 2600);
    try {
      const url = `${getBaseUrl()}/api/dict/suggest?q=${encodeURIComponent(q)}&limit=${encodeURIComponent(String(limit))}`;
      const resp = await fetch(url, { method: 'GET', signal: ctrl.signal });
      clearTimeout(tid);
      if (!resp.ok) return [];
      const data = await resp.json();
      const items = data && data.ok && Array.isArray(data.items) ? data.items : [];
      if (items.length) suggestCache.set(key, items);
      return items;
    } catch (e) {
      clearTimeout(tid);
      return [];
    }
  }

  /**
   * 拍照取词浮窗极速释义查询（图3 / 图7 气泡卡片）
   */
  async function lookupBrief(word, fallbackHint) {
    const clean = global.DictLocalDB ? global.DictLocalDB.cleanLookupKey(word) : String(word || '').trim().toLowerCase();
    if (!clean) return null;
    if (briefCache.has(clean)) return briefCache.get(clean);

    // 1. 内置词库 0ms 瞬出
    if (global.DictLocalDB) {
      const local = global.DictLocalDB.getLocalBrief(clean);
      if (local) {
        briefCache.set(clean, local);
        return local;
      }
    }

    // 2. 若视觉接口已经带回了音标与简明释义，先即时展示
    if (fallbackHint && fallbackHint.brief) {
      const defs = Array.isArray(fallbackHint.definitions) && fallbackHint.definitions.length
        ? fallbackHint.definitions
        : [{ pos: '', meaning: fallbackHint.brief }];
      const quick = {
        word: word,
        ukPhonetic: fallbackHint.uk || '',
        usPhonetic: fallbackHint.us || '',
        definitions: defs,
        brief: fallbackHint.brief
      };
      briefCache.set(clean, quick);
      return quick;
    }

    // 3. 在线极速查询简明音标释义（优先有道，未命中兜底本地词库/百度）
    const remote = await postJson('/api/dict/lookup', { query: clean, sourceLang: 'en', targetLang: 'zh', mode: 'brief' }, 15000);
    if (remote && remote.ok && remote.word) {
      const defs = Array.isArray(remote.definitions) ? remote.definitions : [];
      const res = {
        word: remote.word || clean,
        ukPhonetic: remote.ukPhonetic || '',
        usPhonetic: remote.usPhonetic || '',
        definitions: defs,
        brief: defs.map((d) => `${d.pos ? d.pos + ' ' : ''}${d.meaning || ''}`).join('；')
      };
      briefCache.set(clean, res);
      return res;
    }

    return {
      word: word,
      ukPhonetic: '',
      usPhonetic: '',
      definitions: [{ pos: '', meaning: '点击“查看详细释义”查询完整解释（需启动本地服务）' }],
      brief: '点击查看详细释义'
    };
  }

  /**
   * 拍照单页多模态识别与翻译
   */
  async function analyzePhoto(imageDataUrl, opts = {}) {
    const sourceLang = opts.sourceLang || 'en';
    const targetLang = opts.targetLang || 'zh';
    return await postJson('/api/dict/photo-analyze', {
      imageDataUrl,
      sourceLang,
      targetLang
    }, 45000);
  }

  /**
   * 单词与句子真人级发音（英音 / 美音 / 中文）
   */
  function speak(text, accent, callbacks = {}) {
    const clean = String(text || '').trim();
    if (!clean) return;
    let voice = 'en-GB-SoniaNeural';
    let lang = 'en-GB';
    if (accent === 'us') {
      voice = 'en-US-JennyNeural';
      lang = 'en-US';
    } else if (accent === 'zh') {
      voice = 'zh-CN-XiaoxiaoNeural';
      lang = 'zh-CN';
    }

    if (global.TeacherVoice && typeof global.TeacherVoice.speak === 'function') {
      global.TeacherVoice.speak(clean, {
        voice,
        lang,
        rateStr: accent === 'zh' ? '+0%' : '-4%',
        pitchStr: '+0Hz',
        onStart: callbacks.onStart,
        onEnd: callbacks.onEnd
      });
      return;
    }

    // 兜底浏览器朗读
    try {
      if ('speechSynthesis' in global) {
        global.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = lang;
        u.onstart = () => { if (callbacks.onStart) callbacks.onStart(); };
        u.onend = () => { if (callbacks.onEnd) callbacks.onEnd(); };
        u.onerror = () => { if (callbacks.onEnd) callbacks.onEnd(); };
        global.speechSynthesis.speak(u);
      }
    } catch (e) {}
  }

  function stopSpeak() {
    if (global.TeacherVoice && typeof global.TeacherVoice.stop === 'function') {
      global.TeacherVoice.stop();
    } else {
      try {
        if ('speechSynthesis' in global) global.speechSynthesis.cancel();
      } catch (e) {}
    }
  }

  global.DictService = {
    loadHistory,
    addHistoryItem,
    clearHistory,
    isEnglishWordQuery,
    lookup,
    lookupBrief,
    suggestOnline,
    analyzePhoto,
    speak,
    stopSpeak
  };
})(window);
