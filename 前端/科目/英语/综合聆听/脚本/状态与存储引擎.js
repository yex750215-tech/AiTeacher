/**
 * HKDSE 综合聆听 — 全局状态管理、持久化档案与公共工具 (脚本/状态与存储引擎.js)
 */
(function (global) {
  'use strict';

  const App = (global.DseListenApp = global.DseListenApp || {});
  const STORAGE_KEY = 'weixue_dse_listening_store_v1';

  const DEFAULT_STORE = {
    completedSetIds: [],
    trapsDefused: 3,
    drillScore: 0,
    radar: {
      retrieval: 66,   // 信息精准撷取
      antiTrap: 58,    // 抗干扰与改口辨析
      phonetics: 61,   // 语流音变解码
      accents: 64,     // 多元口音适应
      shorthand: 56,   // 速记与数字拼写
      integrated: 60   // Part B 双源整合
    },
    earBlindWords: ['complimentary', 'congested', 'refundable', 'facade', 'drought'],
    customSets: [],
    notesBySet: {},
    partBNotes: {},
    partBDrafts: {},
    history: [
      {
        id: 'seed_1',
        setId: 'pa_01_green_fair',
        title: '校园绿色创新节报名与改期筹备',
        part: 'Part A',
        scoreText: '热身推荐 · 待首次精听',
        ts: Date.now() - 86400000
      }
    ],
    lastPrescription: null
  };

  function loadStore() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULT_STORE));
      const parsed = JSON.parse(raw);
      return {
        ...JSON.parse(JSON.stringify(DEFAULT_STORE)),
        ...parsed,
        radar: { ...DEFAULT_STORE.radar, ...(parsed.radar || {}) },
        earBlindWords: Array.isArray(parsed.earBlindWords) ? parsed.earBlindWords : DEFAULT_STORE.earBlindWords.slice(),
        customSets: Array.isArray(parsed.customSets) ? parsed.customSets : [],
        completedSetIds: Array.isArray(parsed.completedSetIds) ? parsed.completedSetIds : [],
        history: Array.isArray(parsed.history) ? parsed.history : []
      };
    } catch (e) {
      return JSON.parse(JSON.stringify(DEFAULT_STORE));
    }
  }

  function saveStore() {
    try {
      global.localStorage && global.localStorage.setItem(STORAGE_KEY, JSON.stringify(App.store));
    } catch (e) {}
  }

  App.store = loadStore();
  App.saveStore = saveStore;

  App.state = {
    view: 'hub',
    aiOnline: false,
    ttsAvailable: false,

    // 资源库筛选
    libPart: 'all',
    libCat: '全部',
    libSearch: '',

    // 精听工坊当前状态
    currentSet: null,
    studioStep: 'blind',      // 'blind' | 'intensive' | 'dictation' | 'shadowing' | 'review'
    subtitleMode: 'blind',    // 'blind' | 'mask' | 'en' | 'bi'
    xrayOn: false,
    chunksOn: false,
    rightTab: 'questions',    // 'questions' | 'notes' | 'clinic'
    activeLineIdx: 0,
    isPlaying: false,
    loopLine: false,
    abRange: null,            // { start: idx, end: idx } | null
    abPendingStart: null,
    playbackRate: 1.0,
    accentMode: 'mixed',
    fmNoiseOn: false,

    // 当前篇答题与听写
    answers: {},
    submitted: false,
    dictMode: 'cloze',        // 'cloze' | 'full'
    dictClozeInputs: {},
    dictFullInput: '',
    dictChecked: false,
    clinicResult: null,
    clinicLoading: false,
    shadowRecording: false,
    shadowResult: null,

    // Part B 双源实战
    pbSet: null,
    pbLeftTab: 'notes',       // 'notes' | 'transcript'
    pbRightTab: 'datafile',   // 'datafile' | 'conflicts' | 'task'
    pbActiveDfIdx: 0,
    pbHighlights: {},
    pbActiveLineIdx: 0,
    pbGradeResult: null,
    pbGrading: false,
    pbRate: 1.0,

    // 微课特训营
    activeDrill: 'blitz',     // 'blitz' | 'traps' | 'phonetics' | 'accents' | 'shorthand'
    blitzIdx: 0,
    blitzChecked: false,
    blitzCorrect: false,
    trapIdx: 0,
    trapPicked: null,
    accentSentenceIdx: 0,
    accentPlayingCode: '',
    shorthandIdx: 0,
    shorthandResult: null,

    // 耳盲词库
    vocabScene: 'all',
    vocabSearch: '',
    vocabQuizActive: false,
    vocabQuizIdx: 0,
    vocabQuizScore: 0,
    vocabQuizPool: []
  };

  App.$ = function (id) { return document.getElementById(id); };

  App.esc = function (str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  let toastTimer = null;
  App.showToast = function (msg, ms = 2200) {
    const el = App.$('lst-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms);
  };

  App.getAllSets = function () {
    const L = global.DseListenData || {};
    return [
      ...(L.PART_A_SETS || []),
      ...(L.PART_B_SETS || []),
      ...(App.store.customSets || [])
    ];
  };

  App.getSetById = function (id) {
    return App.getAllSets().find((s) => s.id === id) || null;
  };

  App.estimateDseLevel = function () {
    const r = App.store.radar;
    const avg = (r.retrieval + r.antiTrap + r.phonetics + r.accents + r.shorthand + r.integrated) / 6;
    if (avg >= 88) return 'Lv 5**';
    if (avg >= 80) return 'Lv 5*';
    if (avg >= 72) return 'Lv 5';
    if (avg >= 60) return 'Lv 4';
    if (avg >= 48) return 'Lv 3';
    return 'Lv 2';
  };

  App.bumpRadar = function (dimKey, delta) {
    if (!App.store.radar || typeof App.store.radar[dimKey] !== 'number') return;
    App.store.radar[dimKey] = Math.max(25, Math.min(99, Math.round(App.store.radar[dimKey] + delta)));
    saveStore();
  };

  App.addEarBlindWord = function (word) {
    const clean = String(word || '').replace(/[^a-zA-Z\-']/g, '').toLowerCase();
    if (!clean || clean.length < 2) return false;
    if (!App.store.earBlindWords.includes(clean)) {
      App.store.earBlindWords.unshift(clean);
      saveStore();
      return true;
    }
    return false;
  };

  App.removeEarBlindWord = function (word) {
    const clean = String(word || '').toLowerCase();
    App.store.earBlindWords = App.store.earBlindWords.filter((w) => w !== clean);
    saveStore();
  };

  App.recordHistory = function ({ setId, title, part, scoreText }) {
    if (setId && !App.store.completedSetIds.includes(setId)) {
      App.store.completedSetIds.push(setId);
    }
    App.store.history.unshift({
      id: 'h_' + Date.now(),
      setId,
      title,
      part,
      scoreText,
      ts: Date.now()
    });
    App.store.history = App.store.history.slice(0, 24);
    saveStore();
  };

  App.getWeakestDim = function () {
    const labels = {
      retrieval: '信息精准撷取',
      antiTrap: '抗干扰与改口辨析',
      phonetics: '语流音变解码',
      accents: '多元口音适应',
      shorthand: '速记与数字拼写',
      integrated: 'Part B 双源整合'
    };
    let minKey = 'antiTrap';
    let minVal = 999;
    Object.keys(labels).forEach((k) => {
      const v = Number(App.store.radar[k] || 60);
      if (v < minVal) {
        minVal = v;
        minKey = k;
      }
    });
    return { key: minKey, label: labels[minKey], score: minVal };
  };
})(window);
