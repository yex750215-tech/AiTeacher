/**
 * AI 口语全局宿主：视图路由、语音合成/录音、Aria AI 球与共享上下文
 */
(function (global) {
  'use strict';

  const E = global.SpeakingEngine;

  const state = {
    view: 'home',
    activeGrade: '',

    dailyScene: 'chat',   // 'chat' | 'interpret'
    dailyMode: 'free',    // 'free' | 'teach'
    dailyDifficulty: E.loadDailyDifficulty(),
    dailyTempDifficulty: E.loadDailyDifficulty(),
    dailySceneCategory: '热门',
    dailyActiveSceneId: null,
    dailyShowZh: false,
    dailySelectedTopics: E.loadDailySelectedTopics(),
    dailyTempTopics: [],
    dailyChatMessages: [],
    dailyVoiceDraft: '',
    dailyVoiceActive: false,
    dailyVoicePaused: true,
    dailySessionStartedAt: 0,
    dailySessionToken: 0,
    dailyAutoRetryTimer: null,
    dailyThinking: false,

    interpSrc: '中文',
    interpDst: 'English',
    interpRunning: true,
    interpItems: [],

    selectedHistoryId: null,
    historyFilter: 'all',
    historySort: 'newest',
    activeReportItem: null,
    reportDetailTab: 'pron',
    historyReturnView: 'daily-lobby',
    interpretReturnView: 'daily-lobby',
    activeRec: null,
    audioPlayTimer: null
  };

  const SPEAKER_ICON_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M18.6 5.4a9.2 9.2 0 0 1 0 13.2"/></svg>';

  function $(id) { return document.getElementById(id); }

  function esc(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let toastTimer = null;
  function showToast(msg, ms = 2200) {
    const el = $('spk-toast');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.style.display = 'none'; }, ms);
  }

  function updateScale() {
    const s = Math.min((window.innerWidth - 48) / 2064, (window.innerHeight - 48) / 1264);
    document.documentElement.style.setProperty('--tablet-scale', s > 0 ? s : 1);
  }
  window.addEventListener('resize', updateScale);

  /* ==================== 首页同款灵动幻彩 AI 球形象（休眠 / 聆听 / 说话） ==================== */
  function buildAriaSvg(size = 240, mode = 'active') {
    const modeCls = mode === 'resting'
      ? 'resting'
      : (mode === 'listening' ? 'listening' : (mode === 'speaking' ? 'speaking-active' : ''));
    const fullSize = size >= 180;
    const styleStr = fullSize
      ? 'width:100%;height:100%;'
      : `width:${size}px;height:${size}px;display:inline-flex;flex-shrink:0;`;
    return `
      <span class="aria-orb-slot" style="${styleStr}">
        <span class="fig1-orb ${modeCls}">
          <span class="fig1-orb-halo"></span>
          <span class="fig1-orb-ring fig1-orb-ring-1"></span>
          <span class="fig1-orb-ring fig1-orb-ring-2"></span>
          <span class="fig1-orb-body">
            <span class="fig1-orb-fluid">
              <span class="fig1-blob fig1-blob-cyan"></span>
              <span class="fig1-blob fig1-blob-pink"></span>
              <span class="fig1-blob fig1-blob-blue"></span>
              <span class="fig1-blob fig1-blob-violet"></span>
              <span class="fig1-blob-sheen"></span>
            </span>
            <span class="fig1-orb-eyes">
              <span class="fig1-orb-eye left"></span>
              <span class="fig1-orb-eye right"></span>
            </span>
            <span class="fig1-orb-rim"></span>
          </span>
        </span>
      </span>`;
  }

  /* ==================== 语音合成 & 麦克风录音公共工具 ==================== */
  let activeAudioEl = null;

  function stopAllAudio() {
    clearInterval(state.audioPlayTimer);
    state.audioPlayTimer = null;
    if (activeAudioEl) {
      try {
        activeAudioEl.pause();
        activeAudioEl.currentTime = 0;
      } catch (e) {}
      activeAudioEl = null;
    }
    if (global.TeacherVoice && typeof global.TeacherVoice.stop === 'function') {
      global.TeacherVoice.stop();
    }
  }

  function playAudioUrl(url, onEnd) {
    if (!url) {
      if (typeof onEnd === 'function') onEnd();
      return null;
    }
    stopAllAudio();
    try {
      const audio = new Audio(url);
      activeAudioEl = audio;
      const done = () => {
        if (activeAudioEl === audio) activeAudioEl = null;
        if (typeof onEnd === 'function') onEnd();
      };
      audio.onended = done;
      audio.onerror = done;
      const p = audio.play();
      if (p && typeof p.catch === 'function') p.catch(done);
      return audio;
    } catch (e) {
      if (typeof onEnd === 'function') onEnd();
      return null;
    }
  }

  function speakText(text, persona = 'aria', onDone, opts = {}) {
    const clean = String(text || '').trim();
    if (!clean) {
      if (typeof onDone === 'function') onDone();
      return;
    }
    if (!global.TeacherVoice || typeof global.TeacherVoice.speak !== 'function') {
      if (typeof onDone === 'function') setTimeout(onDone, 300);
      return;
    }

    const langObj = E.INTERPRET_LANGUAGES.find(l => l.id === persona);
    let voice = 'en-US-AriaNeural';
    let lang = 'en-US';
    let rate = 1.0;
    if (langObj) {
      voice = langObj.voice;
      lang = langObj.lang;
    } else if (persona === 'sam' || persona === 'examiner') {
      voice = 'en-GB-RyanNeural';
      lang = 'en-GB';
      rate = 0.96;
    } else if (persona === 'bosco') {
      voice = 'en-US-GuyNeural';
      lang = 'en-US';
      rate = 1.03;
    } else if (persona === 'chloe') {
      voice = 'en-GB-SoniaNeural';
      lang = 'en-GB';
      rate = 1.0;
    } else if (persona === 'jason') {
      voice = 'en-US-AndrewNeural';
      lang = 'en-US';
      rate = 0.95;
    } else if (persona === 'zh') {
      voice = 'zh-CN-XiaoxiaoNeural';
      lang = 'zh-CN';
    } else if (/[\u4e00-\u9fa5]/.test(clean) && !/[a-zA-Z]{5,}/.test(clean)) {
      voice = 'zh-CN-XiaoxiaoNeural';
      lang = 'zh-CN';
    }
    if (opts && Number.isFinite(Number(opts.rate))) {
      rate = Math.max(0.55, Math.min(1.5, Number(opts.rate)));
    }

    global.TeacherVoice.speak(clean, {
      voice,
      lang,
      rate,
      onEnd: () => { if (typeof onDone === 'function') onDone(); }
    });
  }

  async function stopActiveRecorder(commit = false) {
    const rec = state.activeRec;
    state.activeRec = null;
    if (rec && typeof rec.stop === 'function') {
      try { await rec.stop({ commit }); } catch (e) {}
    }
  }

  function clearDailyAutoTimer() {
    if (state.dailyAutoRetryTimer) {
      clearTimeout(state.dailyAutoRetryTimer);
      state.dailyAutoRetryTimer = null;
    }
  }

  async function startVoiceCapture({
    onResult,
    onError,
    onInterim,
    onVolume,
    onStateChange,
    maxWaitMs = 120000,
    maxSpeechMs = 180000,
    silenceMs = 1650,
    lang = 'en-US',
    continuous = false,
    suppressUnsupportedToast = false
  }) {
    await stopActiveRecorder(false);
    if (!global.AiBridge || typeof global.AiBridge.createRecorder !== 'function') {
      if (!suppressUnsupportedToast) showToast('请直接输入英文或通过本地服务启动启用麦克风', 2200);
      if (typeof onError === 'function') onError('unsupported');
      return false;
    }
    const rec = global.AiBridge.createRecorder({
      continuous,
      waitForVoice: true,
      minVoicedFrames: 2,
      silenceMs,
      maxWaitMs,
      maxSpeechMs,
      lang,
      onStateChange: (st, label) => {
        if (typeof onStateChange === 'function') onStateChange(st, label);
      },
      onInterim: (txt) => {
        if (typeof onInterim === 'function') onInterim(String(txt || '').trim());
      },
      onVolume: (vol) => {
        if (typeof onVolume === 'function') onVolume(vol);
      },
      onResult: (txt, src, meta) => {
        if (state.activeRec === rec) state.activeRec = null;
        if (typeof onResult === 'function') onResult(String(txt || '').trim(), src, meta || null);
      },
      onError: (code, msg) => {
        if (state.activeRec === rec) state.activeRec = null;
        if (typeof onError === 'function') onError(code, msg);
      },
      onIdleTimeout: () => {
        if (state.activeRec === rec) state.activeRec = null;
        if (typeof onError === 'function') onError('idle-timeout', '未检测到声音');
      }
    });
    state.activeRec = rec;
    const ok = await rec.start();
    if (!ok && state.activeRec === rec) state.activeRec = null;
    return ok;
  }

  /* ==================== 视图切换与 DSE 引擎桥接 ==================== */

  function showView(viewKey) {
    clearDailyAutoTimer();
    if (global.DseUi && typeof global.DseUi.onViewLeave === 'function') {
      global.DseUi.onViewLeave(state.view);
    }
    if (viewKey !== 'daily-chat') {
      state.dailySessionToken++;
      state.dailyThinking = false;
    }
    stopAllAudio();
    stopActiveRecorder(false);
    state.view = viewKey;
    document.querySelectorAll('.spk-view').forEach(el => {
      el.classList.toggle('active', el.id === 'view-' + viewKey);
    });
    if (global.DseUi && typeof global.DseUi.onViewEnter === 'function' && ['topics', 'topic-chat', 'dse-history', 'dse-report', 'mock-topics', 'mock-lobby', 'mock-history', 'mock-exam', 'mock-report'].includes(viewKey)) {
      global.DseUi.onViewEnter(viewKey);
    }
    if (viewKey === 'daily-lobby' && global.DailyChatUi) global.DailyChatUi.renderDailyLobby();
    if (viewKey === 'daily-topics' && global.DailyChatUi) global.DailyChatUi.renderDailyTopicsPicker();
    if (viewKey === 'daily-history' && global.DailyHistoryUi) global.DailyHistoryUi.renderHistoryList();
  }

  function syncDseStandardUi() {
    const ctx = E.getActiveSpeakingContext ? E.getActiveSpeakingContext(state.activeGrade) : null;
    if (ctx) state.activeGrade = ctx.grade;
  }

  global.SpeakingHost = {
    showView,
    speakText,
    playAudioUrl,
    startVoiceCapture,
    stopActiveRecorder,
    stopAllAudio,
    showToast,
    hasActiveRecorder: () => !!state.activeRec,
    isRecorderSpeaking: () => !!(state.activeRec && typeof state.activeRec.isSpeaking === 'function' && state.activeRec.isSpeaking())
  };

  global._SpkCtx = {
    E, state, $, esc, SPEAKER_ICON_SVG,
    showToast, updateScale, buildAriaSvg,
    stopAllAudio, speakText, stopActiveRecorder,
    clearDailyAutoTimer, startVoiceCapture,
    showView, syncDseStandardUi
  };
})(window);
