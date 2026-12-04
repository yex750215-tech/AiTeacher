/**
 * 威学100 查词模块 — 多媒体记忆法存储与展示管理 (前端/查词/数据/记忆法存储.js)
 * 支持 4 种独立形态：文字 (text)、图片 (image)、音频 (audio)、视频 (video)
 * 支持用户自定义上传至 IndexedDB，并持久化记录每个单词当前选择显示的记忆法。
 */
(function (global) {
  'use strict';

  const DB_NAME = 'weixue_dict_mnemonics_v1';
  const STORE_NAME = 'mnemonics';
  const PREF_KEY = 'weixue_dict_mnemonic_choice_v1';
  const FALLBACK_KEY = 'weixue_dict_mnemonic_fallback_v1';

  const BUILTIN_MNEMONICS = {
    apple: [
      {
        id: 'builtin_apple_text',
        type: 'text',
        title: '文字记忆',
        text: '联想拆词记忆：a 像圆圆的大红苹果，pp 像一对绿豌豆，l 像嫩绿的果叶，e 像一颗小鸡蛋 —— 连起来 a-p-p-l-e 就是 apple（苹果）！',
        isCustom: false
      },
      {
        id: 'builtin_apple_image',
        type: 'image',
        title: '图片记忆',
        mediaUrl: '资源/记忆法/apple_记忆图.png',
        isCustom: false
      },
      {
        id: 'builtin_apple_audio',
        type: 'audio',
        title: '音频记忆',
        mediaUrl: '资源/记忆法/apple_记忆音频.mp3',
        isCustom: false
      },
      {
        id: 'builtin_apple_video',
        type: 'video',
        title: '视频记忆',
        mediaUrl: '资源/记忆法/apple_记忆视频.webm',
        isCustom: false
      }
    ],
    banana: [
      {
        id: 'builtin_banana_text',
        type: 'text',
        title: '文字记忆',
        text: '谐音节奏口诀：“爸拿那（ba-na-na）一根弯弯的黄香蕉”，ba + na + na 三音节朗朗上口，轻松记住拼写！',
        isCustom: false
      }
    ],
    and: [
      {
        id: 'builtin_and_text',
        type: 'text',
        title: '文字记忆',
        text: '字母串联助记：a（一个）+ n（门框）+ d（大门），把两端事物拉进同一扇门里“合二为一”，就是连词“和、并且”！',
        isCustom: false
      }
    ]
  };

  const TYPE_DEFAULT_TITLES = {
    text: '文字记忆',
    image: '图片记忆',
    audio: '音频记忆',
    video: '视频记忆'
  };

  const objectUrlCache = new Map();
  let dbPromise = null;

  function normalizeWordKey(word) {
    return String(word || '').trim().toLowerCase();
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREF_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function savePrefs(map) {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(map || {}));
    } catch (e) {}
  }

  function getSelectedId(word) {
    const key = normalizeWordKey(word);
    if (!key) return '';
    const prefs = loadPrefs();
    return typeof prefs[key] === 'string' ? prefs[key] : '';
  }

  function setSelectedId(word, id) {
    const key = normalizeWordKey(word);
    if (!key) return;
    const prefs = loadPrefs();
    if (id) prefs[key] = String(id);
    else delete prefs[key];
    savePrefs(prefs);
  }

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      if (!global.indexedDB) return resolve(null);
      try {
        const req = global.indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = (ev) => {
          const db = ev.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            store.createIndex('byWord', 'wordKey', { unique: false });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
    return dbPromise;
  }

  function loadFallbackList() {
    try {
      const raw = localStorage.getItem(FALLBACK_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveFallbackList(arr) {
    try {
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(arr || []));
    } catch (e) {}
  }

  async function readCustomByWord(wordKey) {
    const db = await openDb();
    if (!db) {
      return loadFallbackList().filter((it) => it && it.wordKey === wordKey);
    }
    return await new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const idx = tx.objectStore(STORE_NAME).index('byWord');
        const req = idx.getAll(wordKey);
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      } catch (e) {
        resolve([]);
      }
    });
  }

  function resolveMediaUrl(record) {
    if (!record) return '';
    if (record.mediaUrl) return record.mediaUrl;
    if (record.blob) {
      if (objectUrlCache.has(record.id)) return objectUrlCache.get(record.id);
      const url = URL.createObjectURL(record.blob);
      objectUrlCache.set(record.id, url);
      return url;
    }
    return record.dataUrl || '';
  }

  function normalizeRecordForView(rec) {
    return {
      id: rec.id,
      type: rec.type || 'text',
      title: rec.title || TYPE_DEFAULT_TITLES[rec.type] || '记忆法',
      text: rec.text || '',
      mediaUrl: resolveMediaUrl(rec),
      fileName: rec.fileName || '',
      mimeType: rec.mimeType || '',
      isCustom: Boolean(rec.isCustom),
      createdAt: rec.createdAt || 0
    };
  }

  function buildBuiltinForWord(wordData) {
    const word = wordData && (wordData.lemma || wordData.word);
    const key = normalizeWordKey(word);
    if (!key) return [];
    if (BUILTIN_MNEMONICS[key]) {
      return BUILTIN_MNEMONICS[key].map((item) => ({ ...item }));
    }

    const customList = Array.isArray(wordData && wordData.mnemonics) ? wordData.mnemonics : [];
    if (customList.length) {
      return customList.map((item, idx) => ({
        id: item.id || `builtin_${key}_${idx}`,
        type: item.type || 'text',
        title: item.title || TYPE_DEFAULT_TITLES[item.type || 'text'],
        text: item.text || '',
        mediaUrl: item.mediaUrl || '',
        isCustom: false
      }));
    }

    const textSource = (wordData && (wordData.mnemonic || wordData.etymology)) || '';
    if (textSource) {
      return [{
        id: `builtin_${key}_text`,
        type: 'text',
        title: '文字记忆',
        text: textSource,
        isCustom: false
      }];
    }
    return [];
  }

  async function getWordState(wordData) {
    const key = normalizeWordKey((wordData && (wordData.lemma || wordData.word)) || '');
    if (!key) return { items: [], activeId: '', activeItem: null };

    const builtins = buildBuiltinForWord(wordData);
    const rawCustom = await readCustomByWord(key);
    rawCustom.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    const customs = rawCustom.map((rec) => normalizeRecordForView({ ...rec, isCustom: true }));

    const items = builtins.concat(customs);
    const savedId = getSelectedId(key);
    let activeItem = items.find((it) => it.id === savedId) || items[0] || null;
    const activeId = activeItem ? activeItem.id : '';

    return { items, activeId, activeItem };
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('文件读取失败'));
      reader.readAsDataURL(file);
    });
  }

  async function addCustomMnemonic(word, payload = {}) {
    const wordKey = normalizeWordKey(word);
    const type = ['text', 'image', 'audio', 'video'].includes(payload.type) ? payload.type : 'text';
    const title = String(payload.title || '').trim() || `我的${TYPE_DEFAULT_TITLES[type]}`;
    const id = `usr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const record = {
      id,
      wordKey,
      type,
      title,
      text: type === 'text' ? String(payload.text || '').trim() : '',
      fileName: payload.file ? String(payload.file.name || '') : '',
      mimeType: payload.file ? String(payload.file.type || '') : '',
      blob: payload.file || null,
      isCustom: true,
      createdAt: Date.now()
    };

    const db = await openDb();
    if (db) {
      await new Promise((resolve, reject) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(record);
          tx.oncomplete = resolve;
          tx.onerror = () => reject(tx.error || new Error('IndexedDB 写入失败'));
        } catch (err) {
          reject(err);
        }
      });
    } else {
      const dataUrl = payload.file ? await fileToDataUrl(payload.file) : '';
      const list = loadFallbackList();
      list.push({ ...record, blob: null, dataUrl });
      saveFallbackList(list);
    }

    setSelectedId(wordKey, id);
    return normalizeRecordForView(record);
  }

  async function removeCustomMnemonic(word, id) {
    const wordKey = normalizeWordKey(word);
    if (!id) return;

    if (objectUrlCache.has(id)) {
      try { URL.revokeObjectURL(objectUrlCache.get(id)); } catch (e) {}
      objectUrlCache.delete(id);
    }

    const db = await openDb();
    if (db) {
      await new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).delete(id);
          tx.oncomplete = resolve;
          tx.onerror = resolve;
        } catch (e) {
          resolve();
        }
      });
    } else {
      saveFallbackList(loadFallbackList().filter((it) => it && it.id !== id));
    }

    if (getSelectedId(wordKey) === id) {
      setSelectedId(wordKey, '');
    }
  }

  global.DictMnemonicStore = {
    TYPE_DEFAULT_TITLES,
    getWordState,
    getSelectedId,
    setSelectedId,
    addCustomMnemonic,
    removeCustomMnemonic
  };
})(window);
