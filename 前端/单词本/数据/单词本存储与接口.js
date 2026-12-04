/**
 * 威学100 单词本模块 — 本地书架存储、排序管理与远端词库接口层 (前端/单词本/数据/单词本存储与接口.js)
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'weixue_vocab_books_state_v1';
  const PREVIEW_BOOK_KEY = 'weixue_vocab_preview_book_v1';

  const tagsCache = { data: null };
  const booksPageCache = new Map();
  const bookWordsCache = new Map();
  const wordDetailCache = new Map();

  let currentAudioEl = null;

  function getBaseUrl() {
    if (global.AiBridge && typeof global.AiBridge.getBaseUrl === 'function') {
      return global.AiBridge.getBaseUrl();
    }
    if (
      global.location &&
      global.location.protocol &&
      global.location.protocol.startsWith('http') &&
      global.location.port === '8766'
    ) {
      return global.location.origin;
    }
    return 'http://127.0.0.1:8766';
  }

  function buildStarterState() {
    const baseTs = Date.now() - 86400000 * 6;
    return {
      sortMode: 'custom', // custom | alpha | time-asc | time-desc
      books: [
        {
          id: 'custom_default',
          kind: 'custom',
          apiBookId: 0,
          name: '我的单词本',
          originalName: '我的单词本',
          coverUrl: '',
          description: '个人生词本，收录日常查词与学习中收藏的重点词汇',
          isDefault: true,
          orderIndex: 0,
          createdAt: baseTs,
          wordsCount: 4,
          words: [
            {
              word: 'artist',
              wordId: 0,
              ukPhonetic: '/ˈɑːtɪst/',
              usPhonetic: '/ˈɑːrtɪst/',
              audioUk: '',
              audioUs: '',
              definitions: [{ pos: 'n.', meaning: '艺术家；美术家；画家；艺人' }],
              brief: 'n. 艺术家；美术家；画家；艺人',
              addedAt: baseTs + 1000
            },
            {
              word: 'abolish',
              wordId: 10381,
              ukPhonetic: '/əˈbɒlɪʃ/',
              usPhonetic: '/əˈbɑlɪʃ/',
              audioUk: 'https://weixue-public.oss-cn-shenzhen.aliyuncs.com/production/vocabulary/words/audios/abolish_uk.mp3',
              audioUs: 'https://weixue-public.oss-cn-shenzhen.aliyuncs.com/production/vocabulary/words/audios/abolish_us.mp3',
              definitions: [{ pos: 'v.', meaning: '废除；废止；取消；革除' }],
              brief: 'v. 废除；废止；取消；革除',
              addedAt: baseTs + 2000
            },
            {
              word: 'apple',
              wordId: 0,
              ukPhonetic: '/ˈæpl/',
              usPhonetic: '/ˈæpl/',
              audioUk: '',
              audioUs: '',
              definitions: [{ pos: 'n.', meaning: '苹果；苹果树；苹果公司' }],
              brief: 'n. 苹果；苹果树；苹果公司',
              addedAt: baseTs + 3000
            },
            {
              word: 'achieve',
              wordId: 0,
              ukPhonetic: '/əˈtʃiːv/',
              usPhonetic: '/əˈtʃiːv/',
              audioUk: '',
              audioUs: '',
              definitions: [{ pos: 'v.', meaning: '实现；达到；取得；成功' }],
              brief: 'v. 实现；达到；取得；成功',
              addedAt: baseTs + 4000
            }
          ]
        },
        {
          id: 'official_302',
          kind: 'official',
          apiBookId: 302,
          name: 'KET词汇大全',
          originalName: 'KET词汇大全',
          coverUrl: 'https://weixue-public.oss-cn-shenzhen.aliyuncs.com/production/vocabulary/book/6445412052684911593.jpg',
          description: '收录剑桥通用五级 KET（A2 Key）官方大纲核心词汇，系统覆盖高频听说读写考点。',
          isDefault: false,
          orderIndex: 1,
          createdAt: baseTs + 60000,
          wordsCount: 1496,
          words: []
        },
        {
          id: 'official_297',
          kind: 'official',
          apiBookId: 297,
          name: '四级词汇完整版',
          originalName: '四级词汇完整版',
          coverUrl: 'https://weixue-public.oss-cn-shenzhen.aliyuncs.com/production/vocabulary/book/15807986620045828488.jpg',
          description: '收录大学英语四级考试官方大纲核心生词完整版，涵盖核心词汇与权威释义，科学助力全面夯实英语语言综合基础！',
          isDefault: false,
          orderIndex: 2,
          createdAt: baseTs + 120000,
          wordsCount: 2181,
          words: []
        },
        {
          id: 'official_304',
          kind: 'official',
          apiBookId: 304,
          name: 'PET词汇大全',
          originalName: 'PET词汇大全',
          coverUrl: 'https://weixue-public.oss-cn-shenzhen.aliyuncs.com/production/vocabulary/book/14158536286190494552.jpg',
          description: '收录剑桥通用五级 PET（B1 Preliminary）官方核心词汇，助力稳步突破中级英语读写关。',
          isDefault: false,
          orderIndex: 3,
          createdAt: baseTs + 180000,
          wordsCount: 2457,
          words: []
        },
        {
          id: 'official_298',
          kind: 'official',
          apiBookId: 298,
          name: '考研词汇完整版',
          originalName: '考研词汇完整版',
          coverUrl: 'https://weixue-public.oss-cn-shenzhen.aliyuncs.com/production/vocabulary/book/18270122838006407593.jpg',
          description: '收录全国硕士研究生统一招生考试英语（一）与英语（二）官方大纲全量考纲核心生词完整版。',
          isDefault: false,
          orderIndex: 4,
          createdAt: baseTs + 240000,
          wordsCount: 5404,
          words: []
        },
        {
          id: 'official_290',
          kind: 'official',
          apiBookId: 290,
          name: '雅思阅读答案词',
          originalName: '雅思阅读答案词',
          coverUrl: 'https://weixue-public.oss-cn-shenzhen.aliyuncs.com/production/vocabulary/book/6472205231546839810.jpg',
          description: '精选雅思阅读真题高频答案词与同义替换核心词汇，直击出题规律与得分关键。',
          isDefault: false,
          orderIndex: 5,
          createdAt: baseTs + 300000,
          wordsCount: 1380,
          words: []
        }
      ]
    };
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.books) || !raw.books.length) {
      return buildStarterState();
    }
    const validModes = ['custom', 'alpha', 'time-asc', 'time-desc'];
    const sortMode = validModes.includes(raw.sortMode) ? raw.sortMode : 'custom';

    const books = raw.books
      .filter((b) => b && b.id && b.name)
      .map((b, idx) => {
        const isCustom = b.kind === 'custom';
        const words = Array.isArray(b.words) ? b.words : [];
        return {
          id: String(b.id),
          kind: isCustom ? 'custom' : 'official',
          apiBookId: Number(b.apiBookId || 0),
          name: String(b.name).trim(),
          originalName: String(b.originalName || b.name).trim(),
          coverUrl: String(b.coverUrl || '').trim(),
          description: String(b.description || '').trim(),
          isDefault: Boolean(b.isDefault),
          orderIndex: typeof b.orderIndex === 'number' ? b.orderIndex : idx,
          createdAt: Number(b.createdAt || Date.now()),
          wordsCount: isCustom ? words.length : Number(b.wordsCount || 0),
          words
        };
      });

    if (!books.length) return buildStarterState();
    if (!books.some((b) => b.isDefault)) {
      const firstCustom = books.find((b) => b.kind === 'custom') || books[0];
      firstCustom.isDefault = true;
    }

    return { sortMode, books };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const init = buildStarterState();
        saveState(init);
        return init;
      }
      return normalizeState(JSON.parse(raw));
    } catch (e) {
      return buildStarterState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function savePreviewBook(book) {
    try {
      if (book) sessionStorage.setItem(PREVIEW_BOOK_KEY, JSON.stringify(book));
    } catch (e) {}
  }

  function loadPreviewBook(bookId) {
    try {
      const raw = sessionStorage.getItem(PREVIEW_BOOK_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed) return null;
      if (bookId && String(parsed.id) !== String(bookId)) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function getSortMode() {
    return loadState().sortMode;
  }

  function setSortMode(mode) {
    const valid = ['custom', 'alpha', 'time-asc', 'time-desc'];
    if (!valid.includes(mode)) return loadState().sortMode;
    const state = loadState();
    state.sortMode = mode;
    saveState(state);
    return mode;
  }

  function sortBooksList(books, sortMode) {
    const arr = books.slice();
    if (sortMode === 'alpha') {
      arr.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'zh-Hans-CN', { sensitivity: 'base' }));
    } else if (sortMode === 'time-asc') {
      arr.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    } else if (sortMode === 'time-desc') {
      arr.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    } else {
      arr.sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));
    }
    return arr;
  }

  function getBooksSorted(modeOverride) {
    const state = loadState();
    return sortBooksList(state.books, modeOverride || state.sortMode);
  }

  function getBookById(bookId) {
    const state = loadState();
    return state.books.find((b) => b.id === String(bookId)) || null;
  }

  function getCustomBooks() {
    const state = loadState();
    const customs = state.books.filter((b) => b.kind === 'custom');
    customs.sort((a, b) => {
      if (a.isDefault && !b.isDefault) return -1;
      if (!a.isDefault && b.isDefault) return 1;
      return (a.orderIndex || 0) - (b.orderIndex || 0);
    });
    return customs;
  }

  function isOfficialBookAdded(apiBookId) {
    const idNum = Number(apiBookId || 0);
    if (!idNum) return false;
    const state = loadState();
    return state.books.some((b) => b.kind === 'official' && Number(b.apiBookId) === idNum);
  }

  function createCustomBook(rawName) {
    const name = String(rawName || '').trim().slice(0, 30);
    if (!name) return { ok: false, error: '请输入单词本名称' };

    const state = loadState();
    const maxOrder = state.books.reduce((m, b) => Math.max(m, Number(b.orderIndex || 0)), -1);
    const book = {
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'custom',
      apiBookId: 0,
      name,
      originalName: name,
      coverUrl: '',
      description: '个人自定义生词本',
      isDefault: false,
      orderIndex: maxOrder + 1,
      createdAt: Date.now(),
      wordsCount: 0,
      words: []
    };
    state.books.push(book);
    saveState(state);
    return { ok: true, book };
  }

  function addOfficialBook(apiBook) {
    if (!apiBook || !apiBook.id) return { ok: false, error: '无效的词书信息' };
    const state = loadState();
    const apiId = Number(apiBook.id);
    const existing = state.books.find((b) => b.kind === 'official' && Number(b.apiBookId) === apiId);
    if (existing) {
      return { ok: true, alreadyAdded: true, book: existing };
    }
    const maxOrder = state.books.reduce((m, b) => Math.max(m, Number(b.orderIndex || 0)), -1);
    const book = {
      id: `official_${apiId}`,
      kind: 'official',
      apiBookId: apiId,
      name: String(apiBook.name || '').trim() || `词书 #${apiId}`,
      originalName: String(apiBook.name || '').trim() || `词书 #${apiId}`,
      coverUrl: String(apiBook.coverUrl || apiBook.cover_url || '').trim(),
      description: String(apiBook.description || '').trim(),
      isDefault: false,
      orderIndex: maxOrder + 1,
      createdAt: Date.now(),
      wordsCount: Number(apiBook.wordsCount || apiBook.words_count || 0),
      words: []
    };
    state.books.push(book);
    saveState(state);
    return { ok: true, alreadyAdded: false, book };
  }

  function deleteBook(bookId) {
    const state = loadState();
    const idx = state.books.findIndex((b) => b.id === String(bookId));
    if (idx < 0) return { ok: false, error: '未找到该单词本' };
    if (state.books[idx].isDefault) {
      return { ok: false, error: '默认单词本不可删除' };
    }
    const [removed] = state.books.splice(idx, 1);
    saveState(state);
    return { ok: true, removed };
  }

  function renameBook(bookId, rawName) {
    const name = String(rawName || '').trim().slice(0, 30);
    if (!name) return { ok: false, error: '请输入单词本名称' };
    const state = loadState();
    const book = state.books.find((b) => b.id === String(bookId));
    if (!book) return { ok: false, error: '未找到该单词本' };
    book.name = name;
    saveState(state);
    return { ok: true, book };
  }

  function setDefaultBook(bookId) {
    const state = loadState();
    const target = state.books.find((b) => b.id === String(bookId));
    if (!target) return { ok: false, error: '未找到该单词本' };
    state.books.forEach((b) => {
      b.isDefault = b.id === target.id;
    });
    saveState(state);
    return { ok: true, book: target };
  }

  function reorderBooks(orderedIds) {
    if (!Array.isArray(orderedIds) || !orderedIds.length) return;
    const state = loadState();
    const orderMap = new Map(orderedIds.map((id, idx) => [String(id), idx]));
    let tail = orderedIds.length;
    state.books.forEach((b) => {
      if (orderMap.has(b.id)) {
        b.orderIndex = orderMap.get(b.id);
      } else {
        b.orderIndex = tail++;
      }
    });
    state.sortMode = 'custom';
    saveState(state);
  }

  function normalizeWordEntry(wordObj) {
    const spelling = String((wordObj && (wordObj.word || wordObj.word_spelling)) || '').trim();
    const defs = Array.isArray(wordObj && wordObj.definitions) ? wordObj.definitions : [];
    const brief =
      String((wordObj && wordObj.brief) || '').trim() ||
      defs.map((d) => `${d.pos ? `${d.pos} ` : ''}${d.meaning || ''}`).join('；');

    return {
      word: spelling,
      wordId: Number((wordObj && (wordObj.wordId || wordObj.word_id)) || 0),
      ukPhonetic: String((wordObj && wordObj.ukPhonetic) || '').trim(),
      usPhonetic: String((wordObj && wordObj.usPhonetic) || '').trim(),
      audioUk: String((wordObj && wordObj.audioUk) || '').trim(),
      audioUs: String((wordObj && wordObj.audioUs) || '').trim(),
      definitions: defs.slice(0, 6),
      brief,
      addedAt: Date.now()
    };
  }

  function isWordInBook(bookId, spelling) {
    const clean = String(spelling || '').trim().toLowerCase();
    if (!clean) return false;
    const book = getBookById(bookId);
    if (!book || book.kind !== 'custom' || !Array.isArray(book.words)) return false;
    return book.words.some((w) => String(w.word || '').trim().toLowerCase() === clean);
  }

  function getBooksContainingWord(spelling) {
    const clean = String(spelling || '').trim().toLowerCase();
    if (!clean) return [];
    const state = loadState();
    return state.books.filter(
      (b) => b.kind === 'custom' && Array.isArray(b.words) && b.words.some((w) => String(w.word || '').trim().toLowerCase() === clean)
    );
  }

  function addWordToBook(bookId, wordObj) {
    const entry = normalizeWordEntry(wordObj);
    if (!entry.word) return { ok: false, error: '无效的单词' };

    const state = loadState();
    const book = state.books.find((b) => b.id === String(bookId));
    if (!book || book.kind !== 'custom') return { ok: false, error: '只能添加到自定义单词本' };

    const key = entry.word.toLowerCase();
    const existsIdx = book.words.findIndex((w) => String(w.word || '').trim().toLowerCase() === key);
    if (existsIdx >= 0) {
      return { ok: true, alreadyExists: true, book };
    }

    book.words.unshift(entry);
    book.wordsCount = book.words.length;
    saveState(state);
    return { ok: true, alreadyExists: false, book };
  }

  function removeWordFromBook(bookId, spelling) {
    const clean = String(spelling || '').trim().toLowerCase();
    const state = loadState();
    const book = state.books.find((b) => b.id === String(bookId));
    if (!book || book.kind !== 'custom') return { ok: false, error: '无法操作该单词本' };
    const before = book.words.length;
    book.words = book.words.filter((w) => String(w.word || '').trim().toLowerCase() !== clean);
    book.wordsCount = book.words.length;
    saveState(state);
    return { ok: true, removed: book.words.length < before, book };
  }

  /* ==================== 远端单词本 API 请求 ==================== */

  async function fetchApiJson(path, timeoutMs = 15000) {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const resp = await fetch(getBaseUrl() + path, {
        method: 'GET',
        signal: ctrl.signal
      });
      clearTimeout(tid);
      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data) {
        return { ok: false, error: (data && data.error) || `HTTP ${resp.status}` };
      }
      return data;
    } catch (e) {
      clearTimeout(tid);
      return {
        ok: false,
        offline: true,
        error: e && e.name === 'AbortError' ? '词库请求超时，请重试' : '无法连接本地服务，请确认后端已启动'
      };
    }
  }

  async function fetchTags() {
    if (tagsCache.data) return { ok: true, ...tagsCache.data, cached: true };
    const res = await fetchApiJson('/api/vocab/tags', 16000);
    if (res && res.ok) {
      tagsCache.data = { totalBooks: res.totalBooks, tags: res.tags || [], tree: res.tree || [] };
    }
    return res;
  }

  async function fetchBooks({ page = 1, pageSize = 20, tagId = 0, keyword = '' } = {}) {
    const key = `p=${page}&s=${pageSize}&t=${tagId || 0}&k=${String(keyword || '').trim().toLowerCase()}`;
    if (booksPageCache.has(key)) {
      return { ok: true, ...booksPageCache.get(key), cached: true };
    }
    const qs = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize)
    });
    if (tagId && Number(tagId) > 0) qs.set('tag_id', String(tagId));
    if (keyword && String(keyword).trim()) qs.set('keyword', String(keyword).trim());

    const res = await fetchApiJson(`/api/vocab/books?${qs.toString()}`, 15000);
    if (res && res.ok && Array.isArray(res.items)) {
      booksPageCache.set(key, res);
    }
    return res;
  }

  async function fetchBookWords({ bookId, page = 1, pageSize = 30, keyword = '' } = {}) {
    const key = `b=${bookId}&p=${page}&s=${pageSize}&k=${String(keyword || '').trim().toLowerCase()}`;
    if (bookWordsCache.has(key)) {
      return { ok: true, ...bookWordsCache.get(key), cached: true };
    }
    const qs = new URLSearchParams({
      book_id: String(bookId),
      page: String(page),
      page_size: String(pageSize)
    });
    if (keyword && String(keyword).trim()) qs.set('keyword', String(keyword).trim());

    const res = await fetchApiJson(`/api/vocab/book-words?${qs.toString()}`, 15000);
    if (res && res.ok && Array.isArray(res.items)) {
      bookWordsCache.set(key, res);
    }
    return res;
  }

  async function fetchWordDetail({ id, wordId } = {}) {
    const safeId = Number(wordId || id) || 0;
    if (!safeId) return { ok: false, error: '缺少 word_id' };
    if (wordDetailCache.has(safeId)) {
      return { ok: true, ...wordDetailCache.get(safeId), cached: true };
    }
    const qs = new URLSearchParams({ id: String(safeId), word_id: String(safeId) });
    const res = await fetchApiJson(`/api/vocab/word-detail?${qs.toString()}`, 18000);
    if (res && res.ok && res.word) {
      wordDetailCache.set(safeId, res);
    }
    return res;
  }

  /* ==================== 官方真声音频优先播放（兜底 TTS） ==================== */

  function stopAudio() {
    if (currentAudioEl) {
      try {
        currentAudioEl.pause();
        currentAudioEl.currentTime = 0;
      } catch (e) {}
      currentAudioEl = null;
    }
    if (global.TeacherVoice && typeof global.TeacherVoice.stop === 'function') {
      global.TeacherVoice.stop();
    } else if (global.DictService && typeof global.DictService.stopSpeak === 'function') {
      global.DictService.stopSpeak();
    }
  }

  function speakFallback(word, accent, callbacks = {}) {
    const clean = String(word || '').trim();
    if (!clean) {
      if (callbacks.onEnd) callbacks.onEnd();
      return;
    }
    if (global.DictService && typeof global.DictService.speak === 'function') {
      global.DictService.speak(clean, accent || 'us', callbacks);
      return;
    }
    const voice = accent === 'uk' ? 'en-GB-SoniaNeural' : 'en-US-JennyNeural';
    const lang = accent === 'uk' ? 'en-GB' : 'en-US';
    if (global.TeacherVoice && typeof global.TeacherVoice.speak === 'function') {
      global.TeacherVoice.speak(clean, {
        voice,
        lang,
        rateStr: '-4%',
        pitchStr: '+0Hz',
        onStart: callbacks.onStart,
        onEnd: callbacks.onEnd
      });
      return;
    }
    try {
      if ('speechSynthesis' in global) {
        global.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = lang;
        u.onstart = () => { if (callbacks.onStart) callbacks.onStart(); };
        u.onend = () => { if (callbacks.onEnd) callbacks.onEnd(); };
        u.onerror = () => { if (callbacks.onEnd) callbacks.onEnd(); };
        global.speechSynthesis.speak(u);
        return;
      }
    } catch (e) {}
    if (callbacks.onEnd) callbacks.onEnd();
  }

  function playWordAudio(audioUrl, word, accent, callbacks = {}) {
    stopAudio();
    const url = String(audioUrl || '').trim();
    if (!url) {
      speakFallback(word, accent, callbacks);
      return;
    }

    try {
      const audio = new Audio(url);
      currentAudioEl = audio;
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        if (currentAudioEl === audio) currentAudioEl = null;
        if (callbacks.onEnd) callbacks.onEnd();
      };
      audio.onplay = () => {
        if (callbacks.onStart) callbacks.onStart();
      };
      audio.onended = done;
      audio.onerror = () => {
        if (settled) return;
        settled = true;
        if (currentAudioEl === audio) currentAudioEl = null;
        speakFallback(word, accent, callbacks);
      };
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (settled) return;
          settled = true;
          if (currentAudioEl === audio) currentAudioEl = null;
          speakFallback(word, accent, callbacks);
        });
      }
    } catch (e) {
      speakFallback(word, accent, callbacks);
    }
  }

  global.VocabBookStore = {
    getSortMode,
    setSortMode,
    getBooksSorted,
    getBookById,
    getCustomBooks,
    isOfficialBookAdded,
    createCustomBook,
    addOfficialBook,
    deleteBook,
    renameBook,
    setDefaultBook,
    reorderBooks,
    isWordInBook,
    getBooksContainingWord,
    addWordToBook,
    removeWordFromBook,
    savePreviewBook,
    loadPreviewBook,
    fetchTags,
    fetchBooks,
    fetchBookWords,
    fetchWordDetail,
    playWordAudio,
    stopAudio
  };
})(window);
