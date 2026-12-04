/**
 * 平板端 AI 语音助手与全屏 AI 对话组件
 * 交互与动效全链路：
 * 1. 图1 左下角 AI 球（进入页面即自动监听唤醒词“你好，萌兔”，亦支持点击球体或快捷键 V）
 * 2. 唤起图2 下方区域：图1 同款幻彩灵动球从底座弹性跃升 + 声波光环实时响应音量 + 5 枚快捷词条级联弹入
 * 3. 说完话后（真实麦克风静音判停 / 语音识别完成 / 点击词条 / 点击声波或球体 / 回车）-> 球体无缝 FLIP 飞跃放大至全屏 AI 对话页，气泡错峰浮现并语音播报
 */
(function () {
  if (window.__AI_ASSISTANT_INITIALIZED__) return;
  window.__AI_ASSISTANT_INITIALIZED__ = true;

  // 自动加载全端统一的微软晓晓高保真老师语音包引擎 与 DeepSeek Harness AI 客户端
  (function ensureGlobalAiAssets() {
    if (!document.head) return;
    try {
      const cur = document.currentScript && document.currentScript.src;
      const base = cur ? cur.replace(/[^/\\]+$/, '') : '../公共/';
      if (!window.TEACHER_VOICE_MANIFEST) {
        const ms = document.createElement('script');
        ms.src = base + 'voice-pack/voice-manifest.js';
        document.head.appendChild(ms);
      }
      if (!window.TeacherVoice) {
        const tv = document.createElement('script');
        tv.src = base + 'teacher-voice.js';
        document.head.appendChild(tv);
      }
      if (!window.AiBridge) {
        const ac = document.createElement('script');
        ac.src = base + 'ai-client.js';
        document.head.appendChild(ac);
      }
    } catch (e) {}
  })();

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const DOCK_ORB_SELECTOR = '[data-node-id="1:624"], [data-node-id="114:934"] > div, [data-ai-orb="dock"]';

  const QUICK_PROMPTS = [
    '你是谁',
    '你好呀',
    '帮我批改作业',
    '去设置萌兔'
  ];

  // 严格唤醒指令：仅在说出「你好萌兔/你好萌图/你好威学/你好小威/你好兔子/你好兔兔」或点击/按快捷键 V 时唤醒
  const WAKE_PHRASE_PATTERNS = [
    /你好[，,、\s]*(?:萌兔|萌图|蒙兔|梦兔|猛兔|萌途|蒙图)/i,
    /你好[，,、\s]*(?:威学|微学|为学|维学|唯学|伟学)/i,
    /你好[，,、\s]*(?:小威|小微|小伟|晓威|晓微|小维|小为)/i,
    /你好[，,、\s]*兔子/i,
    /你好[，,、\s]*(?:兔兔|图图|涂涂|吐吐)/i
  ];

  function matchWakePhrase(text) {
    const cleaned = String(text || '').trim();
    if (!cleaned) return null;
    for (let i = 0; i < WAKE_PHRASE_PATTERNS.length; i++) {
      const m = cleaned.match(WAKE_PHRASE_PATTERNS[i]);
      if (m) {
        const afterWake = cleaned.slice(m.index + m[0].length);
        const remainder = afterWake
          .replace(/^[，,。！？!?\s、~～]+/, '')
          .trim();
        return { matched: true, remainder };
      }
    }
    return null;
  }

  const INITIAL_MESSAGES = [
    {
      id: 'turn-1',
      userVoice: '你好呀',
      aiText: '我在等你',
      showActions: false,
      showSpeaker: false
    },
    {
      id: 'turn-2',
      userVoice: '帮我出个主意吧',
      aiText: '哈哈，你可以先告诉我你现在在哪里，或者你想去哪里？这样我才能更好地帮你出主意呀！',
      showActions: true,
      showSpeaker: false
    },
    {
      id: 'turn-3',
      userVoice: '我在家里呢',
      aiText: '哦哦，我明白了。那你是想找个地方玩，还是想做个有趣的事情呢？',
      showActions: true,
      showSpeaker: true
    }
  ];

  const AI_REPLY_MAP = {
    '你是谁': '我是你的 AI 智慧学伴呀！不管是答疑讲题、批改作业，还是陪你聊天解闷，我随时都在哦！',
    '你好呀': '哦哦，我明白了。那你是想找个地方玩，还是想做个有趣的事情呢？',
    '帮我批改作业': '没问题！请把你的作业平铺在桌面上，光线亮一点，我马上帮你逐题批改并讲解思路！',
    '去设置萌兔': '好的，正在为你打开萌兔伴学设置，你可以随时调整装扮、声音和互动方式哦！'
  };

  let state = {
    mode: 'idle', // 'idle' | 'wakebar' | 'fullscreen'
    isListening: false,
    wakeGuardEnabled: false,
    wakeGuardState: 'off', // 'off' | 'arming' | 'listening' | 'unsupported' | 'denied'
    spokenText: '',
    messages: JSON.parse(JSON.stringify(INITIAL_MESSAGES)),
    speakingMsgId: 'turn-3',
    inPageListening: false
  };

  let recognition = null;
  let wakeRecognition = null;
  let audioContext = null;
  let mediaStream = null;
  let micAnalyser = null;
  let micDataArray = null;
  let wakeProcessorNode = null;
  let wakePcmChunks = [];
  let idleWakeProcessorNode = null;
  let idlePcmRing = [];
  let idleWakeChecking = false;
  let idleLastCheckAt = 0;
  let inPageRecorder = null;
  let fsConversationKey = 'tablet_ai_' + Date.now().toString(36);
  const AI_DIALOG_HISTORY_KEY = 'weixue_ai_dialog_history_v1';
  let historyDrawerOpen = false;
  let historySearchQuery = '';

  const DEFAULT_HISTORY_SESSIONS = [
    {
      id: 'hist_demo_math_1',
      title: '二次函数配方法怎么快速找顶点和最值？',
      updatedAt: Date.now() - 1000 * 60 * 35,
      timeLabel: '今天 16:42',
      messages: [
        {
          id: 'dm_1',
          userVoice: '二次函数配方法怎么快速找顶点和最值？',
          aiText: '抓住“提取二次项系数 + 补全一次项系数一半的平方”这两步就行啦！比如 y = 2x² - 8x + 5，先提 2 得 2(x² - 4x) + 5，括号里加 4 再减 4，化为 2(x - 2)² - 3，就能一眼看出顶点 (2, -3) 和最小值 -3 哦！',
          showActions: true,
          showSpeaker: true
        }
      ]
    },
    {
      id: 'hist_demo_dse_2',
      title: 'HKDSE 英语口语 Part A 怎么礼貌回应并延展同学观点？',
      updatedAt: Date.now() - 1000 * 60 * 140,
      timeLabel: '今天 14:50',
      messages: [
        {
          id: 'dm_2',
          userVoice: 'HKDSE 英语口语 Part A 怎么礼貌回应并延展同学观点？',
          aiText: '在 DSE Paper 4 Part A 中，最稳妥的三步结构是：先肯定对方（I totally see your point about...），再温和补充或转折（Building on what you just said... / While that works well, we might also consider...），最后抛出反问带动组员互动（What do you all think?）。',
          showActions: true,
          showSpeaker: true
        }
      ]
    },
    {
      id: 'hist_demo_cn_3',
      title: '文言文里“之”字常见有哪些核心用法？',
      updatedAt: Date.now() - 1000 * 60 * 60 * 22,
      timeLabel: '昨天 19:15',
      messages: [
        {
          id: 'dm_3',
          userVoice: '文言文里“之”字常见有哪些核心用法？',
          aiText: '“之”在 DSE 与初中高频考察主要有四种：① 作代词“他/它”（例如“学而时习之”）；② 作结构助词“的”（例如“予独爱莲之出淤泥而不染”里的主谓取消独立性或“水陆草木之花”的“的”）；③ 作动词“到、往”（例如“送孟浩然之广陵”）；④ 宾语前置或音节助词无实义（例如“久之”）。',
          showActions: true,
          showSpeaker: true
        }
      ]
    }
  ];

  function formatHistoryTime(ts) {
    const d = new Date(ts || Date.now());
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `今天 ${hh}:${mm}`;
  }

  function loadDialogHistory() {
    try {
      const raw = localStorage.getItem(AI_DIALOG_HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    const seeded = JSON.parse(JSON.stringify(DEFAULT_HISTORY_SESSIONS));
    try { localStorage.setItem(AI_DIALOG_HISTORY_KEY, JSON.stringify(seeded)); } catch (e) {}
    return seeded;
  }

  function saveDialogHistory(list) {
    try {
      localStorage.setItem(AI_DIALOG_HISTORY_KEY, JSON.stringify((list || []).slice(0, 40)));
    } catch (e) {}
  }

  function updateHistoryBadge() {
    const badge = document.getElementById('ai-fs-hist-count');
    if (badge) {
      badge.textContent = String(loadDialogHistory().length);
    }
  }

  function upsertCurrentDialogSession() {
    const realTurns = (state.messages || [])
      .filter(m => m && m.id !== 'turn-welcome' && m.aiText && !m.isThinking)
      .map(m => ({
        id: m.id,
        userVoice: m.userVoice || '',
        aiText: m.aiText || '',
        liked: Boolean(m.liked),
        disliked: Boolean(m.disliked),
        showActions: true,
        showSpeaker: false
      }));
    if (!realTurns.length) {
      updateHistoryBadge();
      return;
    }
    realTurns[realTurns.length - 1].showSpeaker = true;

    const list = loadDialogHistory().filter(item => item.id !== fsConversationKey);
    const now = Date.now();
    list.unshift({
      id: fsConversationKey,
      title: realTurns[0].userVoice || 'AI 学习提问对话',
      updatedAt: now,
      timeLabel: formatHistoryTime(now),
      messages: realTurns
    });
    saveDialogHistory(list);
    updateHistoryBadge();
    if (historyDrawerOpen) renderHistoryDrawer();
  }
  let volumeRaf = null;
  let idleVolumeRaf = null;
  let silenceTimer = null;
  let enterTimer = null;
  let wakeTimeoutTimer = null;
  let wakeCountdownTimer = null;
  let wakeExitCloseTimer = null;
  let hasDetectedVoice = false;
  let webSpeechBroken = false;
  let hasWebSpeechResult = false;
  let smoothedVol = 0;
  let idleWavePhase = 0;

  // 生成轻盈悦耳的唤醒/确认微音效（纯 Web Audio 合成，无需外链音频）
  function playChime(type) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const now = ctx.currentTime;

      const playTone = (freq, start, dur, peak) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(peak, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      };

      if (type === 'wake') {
        playTone(659.25, now, 0.18, 0.06);       // E5
        playTone(987.77, now + 0.07, 0.28, 0.07); // B5
      } else if (type === 'confirm') {
        playTone(783.99, now, 0.14, 0.055);       // G5
        playTone(1046.5, now + 0.06, 0.24, 0.065); // C6
      } else if (type === 'close') {
        playTone(659.25, now, 0.14, 0.04);
        playTone(523.25, now + 0.05, 0.18, 0.035);
      }

      setTimeout(() => {
        try { ctx.close(); } catch (e) {}
      }, 650);
    } catch (e) {}
  }

  function injectStyles() {
    if (document.getElementById('ai-dialog-styles')) return;
    const style = document.createElement('style');
    style.id = 'ai-dialog-styles';
    style.textContent = `
      :root {
        --ai-vol: 0.15;
        --ai-idle-vol: 0;
      }

      /* ===== 图1 底座球体闲置微动效 ===== */
      .ai-dock-orb-enhanced {
        transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.22s ease, filter 0.28s ease !important;
        cursor: pointer !important;
        transform: scale(calc(1 + var(--ai-idle-vol, 0) * 0.12));
      }
      .ai-dock-orb-enhanced::before {
        content: "";
        position: absolute;
        inset: -10px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(115, 224, 255, 0.35) 0%, rgba(163, 131, 246, 0.18) 55%, rgba(255, 255, 255, 0) 75%);
        opacity: calc(0.55 + var(--ai-idle-vol, 0) * 0.45);
        pointer-events: none;
        animation: aiDockHaloPulse 3.6s ease-in-out infinite;
      }
      .ai-dock-orb-enhanced.wake-armed::after {
        content: "";
        position: absolute;
        inset: -6px;
        border-radius: 50%;
        border: 2px solid rgba(114, 232, 255, 0.55);
        pointer-events: none;
        animation: aiDockWakeRing 2.6s cubic-bezier(0.22, 1, 0.36, 1) infinite;
      }
      .ai-dock-orb-enhanced:hover {
        transform: translateY(-4px) scale(1.07) !important;
        filter: drop-shadow(0 12px 26px rgba(96, 165, 250, 0.45));
      }
      .ai-dock-orb-enhanced:active {
        transform: scale(0.94) !important;
      }
      .ai-dock-orb-eye {
        transform-origin: center center;
        animation: aiOrbBlink 4.2s ease-in-out infinite;
      }

      /* 语音唤醒全屏波纹反馈 */
      #ai-voice-ripple-burst {
        position: absolute;
        left: 180px;
        top: 1108px;
        width: 1px;
        height: 1px;
        pointer-events: none;
        z-index: 195;
      }
      #ai-voice-ripple-burst span {
        position: absolute;
        left: -70px;
        top: -70px;
        width: 140px;
        height: 140px;
        border-radius: 50%;
        border: 2.5px solid rgba(126, 235, 255, 0.85);
        opacity: 0;
      }
      #ai-voice-ripple-burst.firing span:nth-child(1) {
        animation: aiWakeBurst 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      #ai-voice-ripple-burst.firing span:nth-child(2) {
        animation: aiWakeBurst 0.72s cubic-bezier(0.22, 1, 0.36, 1) 0.14s forwards;
      }

      /* ===== 图1 同款幻彩灵动球（通用组件，支持 148px 唤醒态 & 260px 全屏态） ===== */
      .fig1-orb {
        position: relative;
        width: 100%;
        height: 100%;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .fig1-orb-halo {
        position: absolute;
        inset: -12%;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(140, 218, 255, 0.16) 0%, rgba(163, 131, 246, 0.08) 46%, rgba(240, 34, 202, 0) 72%);
        filter: blur(14px);
        transform: scale(calc(0.96 + var(--ai-vol, 0.15) * 0.22));
        transition: transform 0.08s linear;
        pointer-events: none;
      }
      #ai-fullscreen-page .fig1-orb-halo {
        opacity: 0.55;
      }
      .fig1-orb-ring {
        position: absolute;
        inset: -8%;
        border-radius: 50%;
        border: 1.5px solid rgba(152, 234, 255, 0.52);
        opacity: 0;
        pointer-events: none;
      }
      .fig1-orb.listening .fig1-orb-ring-1 {
        animation: aiSoundRing 2.1s cubic-bezier(0.22, 1, 0.36, 1) infinite;
      }
      .fig1-orb.listening .fig1-orb-ring-2 {
        animation: aiSoundRing 2.1s cubic-bezier(0.22, 1, 0.36, 1) 0.75s infinite;
      }
      .fig1-orb-body {
        position: relative;
        width: 100%;
        height: 100%;
        border-radius: 50%;
        overflow: hidden;
        background: radial-gradient(circle at 50% 45%, #f5f9ff 0%, #e4efff 100%);
        box-shadow:
          0 12px 28px rgba(120, 150, 225, 0.16),
          0 0 0 1px rgba(255, 255, 255, 0.92),
          inset 0 10px 22px rgba(255, 255, 255, 0.98),
          inset 0 -12px 28px rgba(255, 255, 255, 0.92);
        transform: scale(calc(1 + var(--ai-vol, 0.1) * 0.09));
        transition: transform 0.08s linear, box-shadow 0.25s ease;
      }
      .ai-dock-orb-enhanced .fig1-orb-halo {
        display: none;
      }
      .ai-dock-orb-enhanced .fig1-orb-body {
        box-shadow:
          0 0 0 0.8px rgba(255, 255, 255, 0.96),
          inset 0 9px 18px rgba(255, 255, 255, 0.98),
          inset 0 -10px 26px rgba(255, 255, 255, 0.92);
        transform: none;
      }
      .fig1-orb-fluid {
        position: absolute;
        inset: 0;
        border-radius: 50%;
        overflow: hidden;
        opacity: 0.95;
        pointer-events: none;
      }
      .fig1-blob {
        position: absolute;
        border-radius: 50%;
        will-change: transform;
        pointer-events: none;
      }
      .fig1-blob-cyan {
        width: 80%;
        height: 80%;
        left: -6%;
        top: -8%;
        background: radial-gradient(circle, rgba(58, 232, 255, 0.92) 0%, rgba(114, 214, 255, 0.56) 44%, rgba(136, 213, 255, 0) 74%);
        animation: aiBlobCyan 4.5s ease-in-out infinite;
      }
      .fig1-blob-pink {
        width: 78%;
        height: 78%;
        right: -8%;
        top: 0%;
        background: radial-gradient(circle, rgba(242, 54, 210, 0.85) 0%, rgba(235, 122, 255, 0.48) 44%, rgba(235, 122, 255, 0) 74%);
        animation: aiBlobPink 5.3s ease-in-out infinite;
      }
      .fig1-blob-blue {
        width: 84%;
        height: 84%;
        left: 0%;
        bottom: -12%;
        background: radial-gradient(circle, rgba(96, 152, 255, 0.88) 0%, rgba(115, 161, 252, 0.5) 45%, rgba(97, 150, 255, 0) 74%);
        animation: aiBlobBlue 5.8s ease-in-out infinite;
      }
      .fig1-blob-violet {
        width: 80%;
        height: 80%;
        right: -6%;
        bottom: -8%;
        background: radial-gradient(circle, rgba(163, 131, 246, 0.9) 0%, rgba(176, 148, 255, 0.48) 46%, rgba(163, 131, 246, 0) 74%);
        animation: aiBlobViolet 4.9s ease-in-out infinite;
      }
      .fig1-blob-sheen {
        position: absolute;
        inset: -20%;
        background: conic-gradient(
          from 0deg,
          rgba(255, 255, 255, 0.2),
          rgba(76, 231, 254, 0.16),
          rgba(240, 34, 202, 0.16),
          rgba(163, 131, 246, 0.18),
          rgba(255, 255, 255, 0.2)
        );
        opacity: 0.72;
        animation: aiAuroraSpin 7s linear infinite;
      }
      .fig1-orb.listening .fig1-blob-cyan,
      .fig1-orb.speaking-active .fig1-blob-cyan { animation-duration: 2.3s; }
      .fig1-orb.listening .fig1-blob-pink,
      .fig1-orb.speaking-active .fig1-blob-pink { animation-duration: 2.7s; }
      .fig1-orb.listening .fig1-blob-blue,
      .fig1-orb.speaking-active .fig1-blob-blue { animation-duration: 3.0s; }
      .fig1-orb.listening .fig1-blob-violet,
      .fig1-orb.speaking-active .fig1-blob-violet { animation-duration: 2.5s; }
      .fig1-orb.listening .fig1-blob-sheen,
      .fig1-orb.speaking-active .fig1-blob-sheen { animation-duration: 3.6s; }
      .fig1-orb-eyes {
        position: absolute;
        inset: 0;
        pointer-events: none;
        transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .fig1-orb.look-right .fig1-orb-eyes {
        transform: translate(3.5%, -1.5%);
      }
      .fig1-orb-eye {
        position: absolute;
        top: 31.6%;
        width: 10%;
        height: 16.6%;
        border-radius: 999px;
        background: #ffffff;
        box-shadow: 0 2px 6px rgba(105, 130, 230, 0.28);
        transform-origin: center center;
        animation: aiOrbBlink 3.9s ease-in-out infinite;
        transition: height 0.12s ease, transform 0.12s ease;
      }
      .fig1-orb-eye.left { left: 30.8%; }
      .fig1-orb-eye.right { left: 59.2%; }
      .fig1-orb.speaking-active .fig1-orb-eye {
        height: 19%;
        top: 30%;
      }
      .fig1-orb-rim {
        position: absolute;
        inset: 0;
        border-radius: 50%;
        box-shadow:
          inset 0 9px 18px rgba(255, 255, 255, 0.92),
          inset 0 -10px 24px rgba(255, 255, 255, 0.85),
          inset 0 0 0 1.2px rgba(255, 255, 255, 0.9);
        pointer-events: none;
      }

      /* ===== 图2 下方区域（唤起态） ===== */
      #ai-wake-layer {
        position: absolute;
        inset: 0;
        z-index: 200;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.32s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #ai-wake-layer.active {
        opacity: 1;
      }

      /* 底部深蓝紫氛围柔光背景 */
      .ai-wake-ambient {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 300px;
        background: linear-gradient(
          180deg,
          rgba(16, 18, 54, 0) 0%,
          rgba(21, 23, 66, 0.48) 42%,
          rgba(16, 18, 54, 0.86) 100%
        );
        opacity: 0;
        transform: translateY(36px);
        transition: opacity 0.36s ease, transform 0.42s cubic-bezier(0.22, 1, 0.36, 1);
        pointer-events: none;
      }
      #ai-wake-layer.active .ai-wake-ambient {
        opacity: 1;
        transform: translateY(0);
      }

      /* 图2 左侧 AI 球容器：从原底座 (120, 1048, 120px) 弹性跃升至 (144, 1024, 148px) */
      .ai-wake-orb-wrap {
        position: absolute;
        left: 144px;
        bottom: 28px;
        width: 148px;
        height: 148px;
        pointer-events: none;
        cursor: pointer;
        opacity: 0;
        transform: translate(-24px, 16px) scale(0.8);
        transition:
          opacity 0.24s ease,
          transform 0.52s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      #ai-wake-layer.active .ai-wake-orb-wrap {
        pointer-events: auto;
        opacity: 1;
        transform: translate(0, 0) scale(1);
      }
      #ai-wake-layer.active .ai-wake-orb-wrap .ai-wake-orb-float {
        width: 100%;
        height: 100%;
        animation: aiOrbFloat 3.4s ease-in-out infinite;
      }
      .ai-wake-orb-wrap:hover .fig1-orb-body {
        filter: brightness(1.04);
      }
      .ai-wake-orb-wrap:active .ai-wake-orb-float {
        transform: scale(0.93);
      }
      #ai-wake-layer.entering-fs .ai-wake-orb-wrap {
        transform: translate(20px, -24px) scale(1.12);
        opacity: 0;
        transition: transform 0.28s cubic-bezier(0.4, 0, 1, 1), opacity 0.22s ease;
      }

      /* 图2 引导区（无底色，透明承载：我在。你可以对我说 + 快捷词条） */
      .ai-wake-capsule {
        position: absolute;
        left: 336px;
        bottom: 24px;
        width: fit-content;
        min-width: 720px;
        height: 152px;
        border-radius: 0;
        background: transparent;
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
        border: none;
        box-shadow: none;
        padding: 20px 8px 18px 8px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        pointer-events: none;
        transform-origin: left center;
        opacity: 0;
        transform: translateX(-44px) scaleX(0.86) scaleY(0.92);
        transition:
          opacity 0.32s ease,
          transform 0.48s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #ai-wake-layer.active .ai-wake-capsule {
        pointer-events: auto;
        opacity: 1;
        transform: translateX(0) scaleX(1) scaleY(1);
      }
      #ai-wake-layer.entering-fs .ai-wake-capsule {
        opacity: 0;
        transform: translateY(18px) scale(0.96);
        transition: opacity 0.22s ease, transform 0.24s ease;
      }

      .ai-wake-top-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        height: 40px;
        opacity: 0;
        transform: translateY(8px);
        transition: opacity 0.3s ease 0.1s, transform 0.36s cubic-bezier(0.22, 1, 0.36, 1) 0.1s;
      }
      #ai-wake-layer.active .ai-wake-top-row {
        opacity: 1;
        transform: translateY(0);
      }

      .ai-wake-title {
        font-size: 28px;
        font-weight: 500;
        color: #ffffff;
        letter-spacing: 0.4px;
        line-height: 36px;
        display: flex;
        align-items: center;
        gap: 16px;
        text-shadow: 0 1px 6px rgba(0, 0, 0, 0.22);
        max-width: 1020px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        transition: color 0.25s ease, opacity 0.25s ease;
      }
      #ai-wake-prompt-text.is-timeout {
        color: #fde68a;
        text-shadow: 0 2px 10px rgba(0, 0, 0, 0.35);
      }
      #ai-wake-layer.exiting-timeout .ai-wake-pills-row {
        opacity: 0.32;
        pointer-events: none;
        transition: opacity 0.28s ease;
      }

      /* 极简声波监听指示器（无笨重按钮框，保持图2干净视觉，同时支持点击完成说话） */
      .ai-wake-wave-inline {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        height: 34px;
        padding: 0 14px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.14);
        color: rgba(255, 255, 255, 0.78);
        font-size: 17px;
        cursor: pointer;
        transition: background 0.2s ease, transform 0.18s ease, color 0.2s ease;
      }
      .ai-wake-wave-inline:hover {
        background: rgba(255, 255, 255, 0.2);
        color: #ffffff;
        transform: scale(1.03);
      }
      .ai-wake-wave-inline:active {
        transform: scale(0.96);
      }

      .ai-mini-bars {
        display: inline-flex;
        align-items: center;
        gap: 3.5px;
        height: 18px;
      }
      .ai-mini-bars span {
        display: block;
        width: 3px;
        background: linear-gradient(180deg, #8eeeff 0%, #ffffff 100%);
        border-radius: 99px;
        transform-origin: center center;
        transition: height 0.08s linear;
      }
      .ai-mini-bars span:nth-child(1) { height: calc(5px + var(--ai-vol, 0.15) * 10px); }
      .ai-mini-bars span:nth-child(2) { height: calc(8px + var(--ai-vol, 0.15) * 16px); }
      .ai-mini-bars span:nth-child(3) { height: calc(11px + var(--ai-vol, 0.15) * 20px); }
      .ai-mini-bars span:nth-child(4) { height: calc(7px + var(--ai-vol, 0.15) * 14px); }
      .ai-mini-bars span:nth-child(5) { height: calc(5px + var(--ai-vol, 0.15) * 11px); }

      /* 图2 底部 5 枚快捷词条：级联弹性浮现 */
      .ai-wake-pills-row {
        display: flex;
        align-items: center;
        gap: 20px;
      }
      .ai-wake-pill {
        height: 50px;
        padding: 0 28px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.22);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border: 1px solid rgba(255, 255, 255, 0.2);
        color: #ffffff;
        font-size: 23px;
        font-weight: 400;
        line-height: 48px;
        cursor: pointer;
        white-space: nowrap;
        position: relative;
        overflow: hidden;
        opacity: 0;
        transform: translateY(16px) scale(0.92);
        transition:
          opacity 0.34s ease,
          transform 0.44s cubic-bezier(0.34, 1.56, 0.64, 1),
          background 0.2s ease,
          box-shadow 0.2s ease;
      }
      #ai-wake-layer.active .ai-wake-pill {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
      #ai-wake-layer.active .ai-wake-pill:nth-child(1) { transition-delay: 0.08s; }
      #ai-wake-layer.active .ai-wake-pill:nth-child(2) { transition-delay: 0.125s; }
      #ai-wake-layer.active .ai-wake-pill:nth-child(3) { transition-delay: 0.17s; }
      #ai-wake-layer.active .ai-wake-pill:nth-child(4) { transition-delay: 0.215s; }
      #ai-wake-layer.active .ai-wake-pill:nth-child(5) { transition-delay: 0.26s; }

      .ai-wake-pill:hover {
        background: rgba(255, 255, 255, 0.32) !important;
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.2);
        transform: translateY(-2px) scale(1.03) !important;
        transition-delay: 0s !important;
      }
      .ai-wake-pill:active,
      .ai-wake-pill.selected {
        background: rgba(114, 212, 255, 0.42) !important;
        border-color: rgba(255, 255, 255, 0.55) !important;
        transform: scale(0.96) !important;
        transition-delay: 0s !important;
      }

      /* ===== 全屏 AI 对话页面（1:1 对齐首页浅色柔和渐变 + 磨砂白卡风格） ===== */
      #ai-fullscreen-page {
        position: absolute;
        inset: 0;
        width: 2000px;
        height: 1200px;
        z-index: 350;
        background:
          radial-gradient(860px 640px at 14% 12%, rgba(168, 240, 244, 0.52) 0%, rgba(223, 229, 242, 0) 70%),
          radial-gradient(780px 660px at 18% 82%, rgba(162, 200, 255, 0.56) 0%, rgba(223, 229, 242, 0) 72%),
          radial-gradient(960px 720px at 86% 88%, rgba(196, 198, 255, 0.48) 0%, rgba(223, 229, 242, 0) 74%),
          radial-gradient(740px 520px at 84% 14%, rgba(255, 248, 236, 0.55) 0%, rgba(223, 229, 242, 0) 72%),
          linear-gradient(155deg, #e7edf8 0%, #dfe5f2 52%, #dce3f2 100%);
        opacity: 0;
        pointer-events: none;
        transform: scale(1.02);
        transition:
          opacity 0.4s cubic-bezier(0.22, 1, 0.36, 1),
          transform 0.44s cubic-bezier(0.22, 1, 0.36, 1);
        overflow: hidden;
      }
      #ai-fullscreen-page.active {
        opacity: 1;
        pointer-events: auto;
        transform: scale(1);
      }

      .ai-fs-statusbar {
        position: absolute;
        top: 10px;
        left: 26px;
        right: 26px;
        height: 28px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        color: rgba(44, 45, 47, 0.75);
        font-size: 18px;
        font-weight: 500;
        pointer-events: none;
      }

      .ai-fs-back-btn {
        position: absolute;
        left: 56px;
        top: 52px;
        width: 56px;
        height: 56px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #2c2d2f;
        background: rgba(255, 255, 255, 0.8);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        border: 1.5px solid rgba(255, 255, 255, 0.96);
        box-shadow: 0 8px 22px rgba(96, 122, 178, 0.14);
        cursor: pointer;
        transition: background 0.2s ease, transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease;
        z-index: 20;
      }
      .ai-fs-back-btn:hover {
        background: #ffffff;
        box-shadow: 0 10px 26px rgba(96, 122, 178, 0.22);
        transform: scale(1.08);
      }
      .ai-fs-back-btn:active {
        transform: scale(0.92);
      }

      /* 全屏页左下角图1同款大号 AI 球舞台（支持 FLIP 飞跃与持续语音互动） */
      .ai-fs-orb-stage {
        position: absolute;
        left: 210px;
        bottom: 165px;
        width: 268px;
        height: 268px;
        cursor: pointer;
        z-index: 10;
        transform-origin: center center;
      }
      .ai-fs-orb-inner {
        width: 100%;
        height: 100%;
        animation: aiOrbFloat 3.8s ease-in-out infinite;
        transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .ai-fs-orb-stage:hover .ai-fs-orb-inner {
        transform: scale(1.04);
      }
      .ai-fs-orb-stage:active .ai-fs-orb-inner {
        transform: scale(0.95);
      }
      .ai-fs-orb-hint {
        position: absolute;
        left: 50%;
        bottom: -56px;
        transform: translateX(-50%) translateY(6px);
        padding: 7px 20px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.88);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border: 1px solid rgba(255, 255, 255, 0.96);
        box-shadow: 0 8px 22px rgba(96, 122, 178, 0.14);
        color: #4b5563;
        font-size: 18px;
        opacity: 0;
        transition: opacity 0.22s ease, transform 0.22s ease;
        pointer-events: none;
        white-space: nowrap;
      }
      .ai-fs-orb-stage:hover .ai-fs-orb-hint,
      .ai-fs-orb-stage.listening .ai-fs-orb-hint {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }

      /* AI 说话时的对话气泡 + 灵动上升泡泡 */
      .ai-fs-orb-speech-bubble {
        position: absolute;
        left: 50%;
        bottom: calc(100% + 26px);
        transform: translateX(-50%) translateY(14px) scale(0.9);
        min-width: 240px;
        max-width: 390px;
        padding: 15px 22px;
        border-radius: 22px;
        background: rgba(255, 255, 255, 0.94);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        border: 1.5px solid rgba(255, 255, 255, 0.98);
        box-shadow: 0 12px 30px rgba(108, 138, 206, 0.16);
        display: flex;
        align-items: center;
        gap: 12px;
        color: #2c2d2f;
        font-size: 20px;
        font-weight: 500;
        line-height: 1.45;
        opacity: 0;
        pointer-events: none;
        transition:
          opacity 0.28s ease,
          transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
        z-index: 20;
      }
      .ai-fs-orb-speech-bubble::after {
        content: "";
        position: absolute;
        left: 50%;
        bottom: -8px;
        width: 16px;
        height: 16px;
        background: rgba(255, 255, 255, 0.95);
        border-right: 1.5px solid rgba(255, 255, 255, 0.98);
        border-bottom: 1.5px solid rgba(255, 255, 255, 0.98);
        transform: translateX(-50%) rotate(45deg);
        border-radius: 0 0 4px 0;
      }
      .ai-fs-orb-stage.speaking .ai-fs-orb-speech-bubble {
        opacity: 1;
        transform: translateX(-50%) translateY(0) scale(1);
        animation: aiSpeechBubbleBob 2.6s ease-in-out infinite 0.35s;
      }
      .ai-fs-bubble-waves {
        display: inline-flex;
        align-items: center;
        gap: 3.5px;
        height: 20px;
        flex-shrink: 0;
      }
      .ai-fs-bubble-waves span {
        display: block;
        width: 3.5px;
        border-radius: 99px;
        background: linear-gradient(180deg, #6ba6ff 0%, #4981ff 100%);
      }
      .ai-fs-bubble-waves span:nth-child(1) { height: 7px; }
      .ai-fs-bubble-waves span:nth-child(2) { height: 15px; }
      .ai-fs-bubble-waves span:nth-child(3) { height: 19px; }
      .ai-fs-bubble-waves span:nth-child(4) { height: 11px; }
      .ai-fs-orb-stage.speaking .ai-fs-bubble-waves span {
        animation: aiWavePulse 0.65s ease-in-out infinite;
      }
      .ai-fs-orb-stage.speaking .ai-fs-bubble-waves span:nth-child(2) { animation-delay: 0.12s; }
      .ai-fs-orb-stage.speaking .ai-fs-bubble-waves span:nth-child(3) { animation-delay: 0.24s; }
      .ai-fs-orb-stage.speaking .ai-fs-bubble-waves span:nth-child(4) { animation-delay: 0.36s; }
      #ai-fs-orb-bubble-text {
        overflow: hidden;
        text-overflow: ellipsis;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
      }

      /* 说话时球周漂浮的通透幻彩小气泡 */
      .ai-fs-float-bubbles {
        position: absolute;
        inset: -30px;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.3s ease;
      }
      .ai-fs-orb-stage.speaking .ai-fs-float-bubbles {
        opacity: 1;
      }
      .ai-fs-float-bubbles span {
        position: absolute;
        border-radius: 50%;
        background: radial-gradient(circle at 32% 30%, rgba(255, 255, 255, 0.96) 0%, rgba(162, 224, 255, 0.58) 58%, rgba(186, 162, 255, 0.42) 100%);
        border: 1px solid rgba(255, 255, 255, 0.85);
        opacity: 0;
      }
      .ai-fs-float-bubbles span:nth-child(1) { left: 12%; top: 18%; width: 16px; height: 16px; }
      .ai-fs-float-bubbles span:nth-child(2) { right: 10%; top: 22%; width: 22px; height: 22px; }
      .ai-fs-float-bubbles span:nth-child(3) { left: 26%; top: 4%; width: 12px; height: 12px; }
      .ai-fs-float-bubbles span:nth-child(4) { right: 22%; top: 6%; width: 14px; height: 14px; }
      .ai-fs-float-bubbles span:nth-child(5) { left: 4%; top: 46%; width: 13px; height: 13px; }
      .ai-fs-float-bubbles span:nth-child(6) { right: 2%; top: 48%; width: 18px; height: 18px; }
      .ai-fs-orb-stage.speaking .ai-fs-float-bubbles span:nth-child(1) { animation: aiFloatBubbleRise 2.2s ease-out infinite 0s; }
      .ai-fs-orb-stage.speaking .ai-fs-float-bubbles span:nth-child(2) { animation: aiFloatBubbleRise 2.5s ease-out infinite 0.45s; }
      .ai-fs-orb-stage.speaking .ai-fs-float-bubbles span:nth-child(3) { animation: aiFloatBubbleRise 1.9s ease-out infinite 0.8s; }
      .ai-fs-orb-stage.speaking .ai-fs-float-bubbles span:nth-child(4) { animation: aiFloatBubbleRise 2.3s ease-out infinite 1.2s; }
      .ai-fs-orb-stage.speaking .ai-fs-float-bubbles span:nth-child(5) { animation: aiFloatBubbleRise 2.1s ease-out infinite 0.3s; }
      .ai-fs-orb-stage.speaking .ai-fs-float-bubbles span:nth-child(6) { animation: aiFloatBubbleRise 2.4s ease-out infinite 1.0s; }

      .ai-fs-Footnote {
        position: absolute;
        left: 34px;
        bottom: 20px;
        font-size: 20px;
        color: rgba(97, 99, 102, 0.62);
        letter-spacing: 0.3px;
        pointer-events: none;
      }

      /* 右侧对话流（无外层卡片底，气泡直接悬浮于柔和背景上） */
      .ai-fs-chat-stream {
        position: absolute;
        left: 740px;
        right: 64px;
        top: 84px;
        bottom: 132px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 30px;
        padding: 8px 4px;
        background: transparent;
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
        border: none;
        box-shadow: none;
        scrollbar-width: none;
      }
      .ai-fs-chat-stream::-webkit-scrollbar {
        display: none;
      }

      .ai-fs-turn {
        display: flex;
        flex-direction: column;
        gap: 26px;
      }
      .ai-fs-turn.animate-enter .ai-fs-user-row {
        animation: aiBubbleInRight 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
      }
      .ai-fs-turn.animate-enter .ai-fs-ai-row {
        animation: aiBubbleInLeft 0.46s cubic-bezier(0.22, 1, 0.36, 1) 0.16s both;
      }

      .ai-fs-user-row {
        display: flex;
        justify-content: flex-end;
        width: 100%;
      }
      .ai-fs-voice-bubble {
        min-width: 218px;
        max-width: 740px;
        min-height: 78px;
        border-radius: 26px 8px 26px 26px;
        background: linear-gradient(135deg, #6ba6ff 0%, #4981ff 100%);
        box-shadow: 0 10px 26px rgba(73, 129, 255, 0.22);
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 18px;
        padding: 16px 28px;
        color: #ffffff;
        font-size: 25px;
        line-height: 1.45;
        cursor: pointer;
        transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.18s ease;
        position: relative;
      }
      .ai-fs-user-text {
        color: #ffffff;
        font-weight: 500;
        word-break: break-word;
      }
      .ai-fs-voice-bubble:hover {
        filter: brightness(1.05);
        box-shadow: 0 12px 30px rgba(73, 129, 255, 0.28);
        transform: scale(1.02);
      }
      .ai-fs-voice-bubble:active {
        transform: scale(0.97);
      }

      .ai-fs-waveform {
        display: flex;
        align-items: center;
        gap: 6.5px;
        height: 40px;
        flex-shrink: 0;
      }
      .ai-fs-waveform span {
        display: block;
        width: 4.5px;
        background: #ffffff;
        border-radius: 99px;
      }
      .ai-fs-waveform span:nth-child(1) { height: 5px; }
      .ai-fs-waveform span:nth-child(2) { height: 5px; }
      .ai-fs-waveform span:nth-child(3) { height: 15px; }
      .ai-fs-waveform span:nth-child(4) { height: 34px; }
      .ai-fs-waveform span:nth-child(5) { height: 22px; }
      .ai-fs-waveform span:nth-child(6) { height: 9px; }
      .ai-fs-waveform span:nth-child(7) { height: 28px; }
      .ai-fs-waveform span:nth-child(8) { height: 19px; }
      .ai-fs-waveform span:nth-child(9) { height: 19px; }

      .ai-fs-voice-bubble.playing .ai-fs-waveform span {
        animation: aiWavePulse 0.68s ease-in-out infinite;
      }
      .ai-fs-voice-bubble.playing .ai-fs-waveform span:nth-child(odd) {
        animation-delay: 0.16s;
      }

      .ai-fs-ai-row {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        width: 100%;
      }
      .ai-fs-ai-bubble {
        max-width: 744px;
        border-radius: 26px;
        background: rgba(255, 255, 255, 0.92);
        border: 1.5px solid rgba(255, 255, 255, 0.98);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        padding: 23px 32px;
        color: #2c2d2f;
        font-size: 27px;
        font-weight: 400;
        line-height: 1.56;
        letter-spacing: 0.3px;
        box-shadow: none;
      }

      .ai-fs-actions {
        display: flex;
        align-items: center;
        gap: 22px;
        margin-top: 14px;
        padding-left: 6px;
        color: rgba(97, 99, 102, 0.56);
      }
      .ai-fs-action-btn {
        background: transparent;
        border: none;
        padding: 4px;
        color: inherit;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: color 0.18s ease, transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .ai-fs-action-btn:hover {
        color: #2c2d2f;
        transform: scale(1.14);
      }
      .ai-fs-action-btn:active {
        transform: scale(0.9);
      }
      .ai-fs-action-btn.active {
        color: #4981ff;
      }
      .ai-fs-action-btn.speaker-btn {
        color: #4b5563;
      }
      .ai-fs-action-btn.speaker-btn.speaking {
        color: #4981ff;
        animation: aiSpeakerPulse 1s ease-in-out infinite;
      }
      .ai-fs-divider {
        width: 1.5px;
        height: 18px;
        background: rgba(147, 149, 153, 0.38);
      }
      .ai-fs-ai-bubble.thinking {
        color: #5b7297;
        background: rgba(255, 255, 255, 0.78);
        border-color: rgba(125, 174, 255, 0.55);
      }
      .ai-fs-input-bar {
        position: absolute;
        left: 740px;
        right: 64px;
        bottom: 34px;
        height: 76px;
        border-radius: 38px;
        background: rgba(255, 255, 255, 0.94);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 1.5px solid rgba(255, 255, 255, 0.98);
        box-shadow: 0 12px 32px rgba(96, 128, 198, 0.14);
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 0 14px 0 28px;
        z-index: 15;
      }
      .ai-fs-input-bar input {
        flex: 1;
        border: none;
        outline: none;
        background: transparent;
        font-size: 24px;
        color: #2c2d2f;
      }
      .ai-fs-input-bar input::placeholder {
        color: #8c99b0;
      }
      .ai-fs-send-btn {
        height: 54px;
        padding: 0 28px;
        border-radius: 999px;
        border: none;
        background: linear-gradient(135deg, #6ba6ff 0%, #4981ff 100%);
        color: #ffffff;
        font-size: 22px;
        font-weight: 600;
        cursor: pointer;
        box-shadow: 0 8px 18px rgba(73, 129, 255, 0.25);
        transition: transform 0.18s ease, filter 0.18s ease;
      }
      .ai-fs-send-btn:hover { filter: brightness(1.06); }
      .ai-fs-send-btn:active { transform: scale(0.95); }

      /* 左上角「对话记录 / 新对话」胶囊按钮 + 玻璃质感侧边抽屉 */
      .ai-fs-topbar-actions {
        position: absolute;
        left: 128px;
        top: 52px;
        display: flex;
        align-items: center;
        gap: 12px;
        z-index: 35;
      }
      .ai-fs-top-pill {
        height: 56px;
        padding: 0 22px;
        border-radius: 999px;
        border: 1.5px solid rgba(255, 255, 255, 0.96);
        background: rgba(255, 255, 255, 0.84);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        box-shadow: 0 8px 22px rgba(96, 122, 178, 0.14);
        color: #2c2d2f;
        font-size: 20px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        transition: background 0.18s ease, transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease, border-color 0.2s ease;
      }
      .ai-fs-top-pill:hover {
        background: #ffffff;
        box-shadow: 0 10px 26px rgba(96, 122, 178, 0.22);
        transform: translateY(-1px) scale(1.02);
      }
      .ai-fs-top-pill:active { transform: scale(0.96); }
      .ai-fs-top-pill.active {
        background: #ffffff;
        border-color: #6ba6ff;
        color: #2563eb;
      }
      .ai-fs-hist-count {
        padding: 2px 9px;
        border-radius: 999px;
        background: #e8f0ff;
        color: #3b7bff;
        font-size: 15px;
        font-weight: 700;
        line-height: 1.3;
      }

      #ai-fs-history-drawer {
        position: absolute;
        left: 36px;
        top: 122px;
        bottom: 68px;
        width: 486px;
        border-radius: 30px;
        background: rgba(255, 255, 255, 0.94);
        backdrop-filter: blur(22px);
        -webkit-backdrop-filter: blur(22px);
        border: 1.5px solid rgba(255, 255, 255, 0.98);
        box-shadow: 0 24px 64px rgba(72, 104, 168, 0.22);
        z-index: 45;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        opacity: 0;
        pointer-events: none;
        transform: translateX(-22px) scale(0.98);
        transition: opacity 0.22s ease, transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
      }
      #ai-fs-history-drawer.open {
        opacity: 1;
        pointer-events: auto;
        transform: translateX(0) scale(1);
      }
      .ai-fs-hd-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 22px 24px 16px;
        border-bottom: 1px solid rgba(226, 232, 240, 0.8);
      }
      .ai-fs-hd-title {
        font-size: 24px;
        font-weight: 700;
        color: #1e293b;
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .ai-fs-hd-close {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        border: none;
        background: #f1f5f9;
        color: #475569;
        font-size: 18px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .ai-fs-hd-close:hover { background: #e2e8f0; }
      .ai-fs-hd-search-wrap {
        padding: 14px 20px 10px;
      }
      .ai-fs-hd-search {
        width: 100%;
        height: 46px;
        padding: 0 18px;
        border-radius: 999px;
        border: 1.5px solid #e2e8f0;
        background: #f8fafc;
        font-size: 18px;
        color: #1e293b;
        outline: none;
        user-select: text;
        -webkit-user-select: text;
      }
      .ai-fs-hd-search:focus {
        border-color: #6ba6ff;
        background: #ffffff;
      }
      .ai-fs-hd-list {
        flex: 1;
        overflow-y: auto;
        padding: 8px 18px 18px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        scrollbar-width: none;
      }
      .ai-fs-hd-list::-webkit-scrollbar { display: none; }
      .ai-fs-hd-card {
        border-radius: 20px;
        padding: 16px 18px;
        background: #f8fafc;
        border: 1.5px solid transparent;
        cursor: pointer;
        transition: all 0.16s ease;
        position: relative;
      }
      .ai-fs-hd-card:hover {
        background: #f1f5ff;
        border-color: rgba(107, 166, 255, 0.45);
        transform: translateY(-1px);
      }
      .ai-fs-hd-card.active {
        background: #eff6ff;
        border-color: #4981ff;
        box-shadow: 0 8px 20px rgba(73, 129, 255, 0.12);
      }
      .ai-fs-hd-q {
        font-size: 19px;
        font-weight: 700;
        color: #1e293b;
        line-height: 1.4;
        padding-right: 34px;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .ai-fs-hd-a {
        font-size: 16px;
        color: #64748b;
        margin-top: 6px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ai-fs-hd-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 10px;
        font-size: 14px;
        color: #94a3b8;
      }
      .ai-fs-hd-del {
        position: absolute;
        top: 14px;
        right: 12px;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        border: none;
        background: transparent;
        color: #94a3b8;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: background 0.15s, color 0.15s;
      }
      .ai-fs-hd-del:hover {
        background: #fee2e2;
        color: #dc2626;
      }
      .ai-fs-hd-footer {
        padding: 12px 22px 16px;
        border-top: 1px solid rgba(226, 232, 240, 0.8);
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      /* 关键帧动效 */
      @keyframes aiOrbFloat {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-7px); }
      }
      @keyframes aiOrbBlink {
        0%, 44%, 48%, 94%, 100% { transform: scaleY(1); }
        46% { transform: scaleY(0.1); }
        96% { transform: scaleY(0.12); }
      }
      @keyframes aiAuroraSpin {
        0% { transform: rotate(0deg) scale(1); }
        50% { transform: rotate(180deg) scale(1.06); }
        100% { transform: rotate(360deg) scale(1); }
      }
      @keyframes aiBlobCyan {
        0%, 100% { transform: translate3d(0%, 0%, 0) scale(1); }
        33% { transform: translate3d(28%, 18%, 0) scale(1.14); }
        66% { transform: translate3d(8%, 32%, 0) scale(0.92); }
      }
      @keyframes aiBlobPink {
        0%, 100% { transform: translate3d(0%, 0%, 0) scale(1); }
        33% { transform: translate3d(-24%, 22%, 0) scale(1.12); }
        66% { transform: translate3d(-30%, -8%, 0) scale(0.9); }
      }
      @keyframes aiBlobBlue {
        0%, 100% { transform: translate3d(0%, 0%, 0) scale(1); }
        33% { transform: translate3d(22%, -26%, 0) scale(1.15); }
        66% { transform: translate3d(-10%, -22%, 0) scale(0.94); }
      }
      @keyframes aiBlobViolet {
        0%, 100% { transform: translate3d(0%, 0%, 0) scale(1); }
        33% { transform: translate3d(-22%, -24%, 0) scale(1.14); }
        66% { transform: translate3d(10%, -28%, 0) scale(0.92); }
      }
      @keyframes aiSoundRing {
        0% { transform: scale(0.94); opacity: 0.72; }
        100% { transform: scale(1.42); opacity: 0; }
      }
      @keyframes aiDockHaloPulse {
        0%, 100% { transform: scale(0.94); opacity: 0.45; }
        50% { transform: scale(1.08); opacity: 0.78; }
      }
      @keyframes aiDockWakeRing {
        0% { transform: scale(0.95); opacity: 0.65; }
        100% { transform: scale(1.32); opacity: 0; }
      }
      @keyframes aiWakeBurst {
        0% { transform: scale(0.8); opacity: 0.9; }
        100% { transform: scale(2.8); opacity: 0; }
      }
      @keyframes aiDotPulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.45; transform: scale(0.8); }
      }
      @keyframes aiWavePulse {
        0%, 100% { transform: scaleY(0.55); opacity: 0.75; }
        50% { transform: scaleY(1.25); opacity: 1; }
      }
      @keyframes aiSpeakerPulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.18); }
      }
      @keyframes aiBubbleInRight {
        0% { opacity: 0; transform: translateY(20px) translateX(18px) scale(0.92); }
        100% { opacity: 1; transform: translateY(0) translateX(0) scale(1); }
      }
      @keyframes aiBubbleInLeft {
        0% { opacity: 0; transform: translateY(22px) translateX(-16px) scale(0.96); }
        100% { opacity: 1; transform: translateY(0) translateX(0) scale(1); }
      }
      @keyframes aiSpeechBubbleBob {
        0%, 100% { transform: translateX(-50%) translateY(0px) scale(1); }
        50% { transform: translateX(-50%) translateY(-5px) scale(1); }
      }
      @keyframes aiFloatBubbleRise {
        0% { opacity: 0; transform: translateY(14px) scale(0.5); }
        25% { opacity: 0.92; transform: translateY(0px) scale(1); }
        80% { opacity: 0.72; transform: translateY(-34px) scale(1.08); }
        100% { opacity: 0; transform: translateY(-52px) scale(0.85); }
      }
    `;
    document.head.appendChild(style);
  }

  // 1:1 复刻图1 球的灵动光影与双眼样式（60fps 流光渐变色块 + 眨眼微动效，各尺寸通用）
  function renderFig1OrbMarkup(uid, options) {
    const opts = options || {};
    const extraCls = [
      'fig1-orb',
      opts.listening ? 'listening' : '',
      opts.lookRight ? 'look-right' : ''
    ].filter(Boolean).join(' ');

    return `
      <div class="${extraCls}" id="${uid}">
        <div class="fig1-orb-halo"></div>
        <div class="fig1-orb-ring fig1-orb-ring-1"></div>
        <div class="fig1-orb-ring fig1-orb-ring-2"></div>
        <div class="fig1-orb-body">
          <div class="fig1-orb-fluid">
            <div class="fig1-blob fig1-blob-cyan"></div>
            <div class="fig1-blob fig1-blob-pink"></div>
            <div class="fig1-blob fig1-blob-blue"></div>
            <div class="fig1-blob fig1-blob-violet"></div>
            <div class="fig1-blob-sheen"></div>
          </div>
          <div class="fig1-orb-eyes">
            <div class="fig1-orb-eye left"></div>
            <div class="fig1-orb-eye right"></div>
          </div>
          <div class="fig1-orb-rim"></div>
        </div>
      </div>
    `;
  }

  function renderChatStreamHTML(animateLatest) {
    return state.messages.map((msg, idx) => {
      const isLatest = idx === state.messages.length - 1;
      const enterCls = animateLatest && isLatest ? 'animate-enter' : '';
      const actionsHTML = msg.showActions ? `
        <div class="ai-fs-actions">
          <button class="ai-fs-action-btn ${msg.liked ? 'active' : ''}" data-action="like" data-id="${msg.id}" title="有帮助">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
              <path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83v7.84C7 18.95 8.05 20 9.34 20h8.11c.7 0 1.36-.37 1.72-.97l2.66-6.15z"/>
            </svg>
          </button>
          <span class="ai-fs-divider"></span>
          <button class="ai-fs-action-btn ${msg.disliked ? 'active' : ''}" data-action="dislike" data-id="${msg.id}" title="没帮助">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
              <path d="M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L9.83 23l6.59-6.59c.36-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2zm4 0v12h4V3h-4z"/>
            </svg>
          </button>
          ${msg.showSpeaker ? `
            <span class="ai-fs-divider"></span>
            <button class="ai-fs-action-btn speaker-btn ${state.speakingMsgId === msg.id ? 'speaking' : ''}" data-action="speak" data-id="${msg.id}" title="语音朗读">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
              </svg>
            </button>
          ` : ''}
        </div>
      ` : '';

      return `
        <div class="ai-fs-turn ${enterCls}" data-turn-id="${msg.id}">
          <div class="ai-fs-user-row">
            <div class="ai-fs-voice-bubble" data-voice-text="${escapeHtml(msg.userVoice || '')}" title="${escapeHtml(msg.userVoice || '点击重播语音')}">
              ${msg.userVoice ? `<span class="ai-fs-user-text">${escapeHtml(msg.userVoice)}</span>` : ''}
              <div class="ai-fs-waveform">
                <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
              </div>
            </div>
          </div>
          <div class="ai-fs-ai-row">
            <div class="ai-fs-ai-bubble ${msg.isThinking && !msg.aiText ? 'thinking' : ''}" data-turn-bubble="${msg.id}">${escapeHtml(msg.aiText || msg.thinkingText || 'AI老师正在深度思考中...')}</div>
            ${actionsHTML}
          </div>
        </div>
      `;
    }).join('');
  }

  function mountDOM() {
    const viewport = document.getElementById('viewport-container');
    if (!viewport) return;

    // 1. 底座球增强：添加呼吸、眨眼与语音唤醒涟漪层
    const dockOrbBtns = document.querySelectorAll(DOCK_ORB_SELECTOR);
    if (dockOrbBtns.length > 0 && !document.getElementById('ai-voice-ripple-burst')) {
      const ripple = document.createElement('div');
      ripple.id = 'ai-voice-ripple-burst';
      ripple.innerHTML = '<span></span><span></span>';
      viewport.appendChild(ripple);
    }

    // 2. 挂载图2 底部唤起层（样式严格采用图1的球 + 红框内元素）
    if (!document.getElementById('ai-wake-layer')) {
      const wakeLayer = document.createElement('div');
      wakeLayer.id = 'ai-wake-layer';
      wakeLayer.innerHTML = `
        <div class="ai-wake-ambient"></div>
        <div class="ai-wake-orb-wrap" id="ai-wake-orb" title="点击完成说话进入 AI 对话">
          <div class="ai-wake-orb-float">
            ${renderFig1OrbMarkup('wakeOrb', { listening: true, lookRight: true })}
          </div>
        </div>
        <div class="ai-wake-capsule" id="ai-wake-capsule">
          <div class="ai-wake-top-row">
            <div class="ai-wake-title">
              <span id="ai-wake-prompt-text">我在。你可以对我说</span>
            </div>
            <div class="ai-wake-wave-inline" id="ai-wake-finish-btn" title="正在倾听，说完自动进入对话（点击也可立即进入）">
              <span class="ai-mini-bars">
                <span></span><span></span><span></span><span></span><span></span>
              </span>
              <span id="ai-wake-status-tip">聆听中</span>
            </div>
          </div>
          <div class="ai-wake-pills-row">
            ${QUICK_PROMPTS.map(p => `<button type="button" class="ai-wake-pill" data-prompt="${p}">${p}</button>`).join('')}
          </div>
        </div>
      `;
      viewport.appendChild(wakeLayer);
    }

    // 4. 挂载全屏 AI 对话页面（左下角同样延续图1 灵动球风格，支持 FLIP 无缝过渡）
    if (!document.getElementById('ai-fullscreen-page')) {
      const fsPage = document.createElement('div');
      fsPage.id = 'ai-fullscreen-page';
      fsPage.innerHTML = `
        <div class="ai-fs-statusbar">
          <span>15:48</span>
          <div style="display:flex;align-items:center;gap:10px;">
            <span>39%</span>
            <svg width="26" height="14" viewBox="0 0 26 14" fill="none">
              <rect x="0.75" y="0.75" width="21.5" height="12.5" rx="3.25" stroke="#2c2d2f" stroke-opacity="0.75" stroke-width="1.5"/>
              <rect x="2.5" y="2.5" width="10" height="9" rx="1.5" fill="#2c2d2f" fill-opacity="0.75"/>
              <path d="M24 4.5V9.5C24.8 9.1 25.5 8.1 25.5 7C25.5 5.9 24.8 4.9 24 4.5Z" fill="#2c2d2f" fill-opacity="0.75"/>
            </svg>
          </div>
        </div>

        <button type="button" class="ai-fs-back-btn" id="ai-fs-back-btn" title="返回上一页">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>

        <div class="ai-fs-topbar-actions">
          <button type="button" class="ai-fs-top-pill" id="ai-fs-history-btn" title="查看与切换对话记录">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4981ff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9"></circle>
              <polyline points="12 7 12 12 15 14"></polyline>
            </svg>
            <span>对话记录</span>
            <span class="ai-fs-hist-count" id="ai-fs-hist-count">0</span>
          </button>
        </div>

        <div id="ai-fs-history-drawer" aria-label="对话记录">
          <div class="ai-fs-hd-header">
            <div class="ai-fs-hd-title">
              <span>对话记录</span>
              <span class="ai-fs-hist-count" id="ai-fs-hd-badge">0</span>
            </div>
            <button type="button" class="ai-fs-hd-close" id="ai-fs-hd-close" title="收起记录">✕</button>
          </div>
          <div class="ai-fs-hd-search-wrap">
            <input type="text" class="ai-fs-hd-search" id="ai-fs-hd-search" placeholder="搜索历史提问或关键词..." />
          </div>
          <div class="ai-fs-hd-list" id="ai-fs-hd-list"></div>
          <div class="ai-fs-hd-footer" style="justify-content:flex-end;">
            <button type="button" id="ai-fs-hd-clear" style="border:none;background:transparent;color:#ef4444;font-size:15px;font-weight:600;cursor:pointer;">清空记录</button>
          </div>
        </div>

        <div class="ai-fs-orb-stage" id="ai-fs-orb-stage" title="点击球体继续语音对话">
          <div class="ai-fs-float-bubbles" aria-hidden="true">
            <span></span><span></span><span></span><span></span><span></span><span></span>
          </div>
          <div class="ai-fs-orb-speech-bubble" id="ai-fs-orb-speech-bubble">
            <span class="ai-fs-bubble-waves">
              <span></span><span></span><span></span><span></span>
            </span>
            <span id="ai-fs-orb-bubble-text">正在语音播报...</span>
          </div>
          <div class="ai-fs-orb-inner">
            ${renderFig1OrbMarkup('fsOrb', { listening: false, lookRight: true })}
          </div>
          <div class="ai-fs-orb-hint" id="ai-fs-orb-hint">点击球体可继续语音对话</div>
        </div>

        <div class="ai-fs-chat-stream" id="ai-fs-chat-stream">
          ${renderChatStreamHTML(false)}
        </div>

        <div class="ai-fs-input-bar" id="ai-fs-input-bar">
          <input type="text" id="ai-fs-text-input" placeholder="输入问题直接向 AI 老师提问，或点击左侧球体说话..." />
          <button type="button" class="ai-fs-send-btn" id="ai-fs-send-btn">发送</button>
        </div>

        <div class="ai-fs-Footnote">*内容由 威学AI老师 生成，仅供参考。</div>
      `;
      viewport.appendChild(fsPage);
    }

    bindEvents();
    updateHistoryBadge();
  }

  function renderHistoryDrawer() {
    const listEl = document.getElementById('ai-fs-hd-list');
    const hdBadge = document.getElementById('ai-fs-hd-badge');
    const topBadge = document.getElementById('ai-fs-hist-count');
    const all = loadDialogHistory();
    if (hdBadge) hdBadge.textContent = String(all.length);
    if (topBadge) topBadge.textContent = String(all.length);
    if (!listEl) return;

    const kw = String(historySearchQuery || '').trim().toLowerCase();
    const filtered = kw
      ? all.filter(s =>
          String(s.title || '').toLowerCase().includes(kw) ||
          (s.messages || []).some(m =>
            String(m.userVoice || '').toLowerCase().includes(kw) ||
            String(m.aiText || '').toLowerCase().includes(kw)
          )
        )
      : all;

    if (!filtered.length) {
      listEl.innerHTML = `<div style="padding:48px 18px;text-align:center;color:#94a3b8;font-size:18px;">${kw ? '未找到匹配的对话记录' : '暂无对话记录，向 AI 老师提问后会自动保存哦'}</div>`;
      return;
    }

    listEl.innerHTML = filtered.map(sess => {
      const msgs = sess.messages || [];
      const lastAi = msgs.length ? (msgs[msgs.length - 1].aiText || '') : '';
      const isCurrent = sess.id === fsConversationKey;
      return `
        <div class="ai-fs-hd-card ${isCurrent ? 'active' : ''}" data-hd-session="${escapeHtml(sess.id)}">
          <button type="button" class="ai-fs-hd-del" data-hd-del="${escapeHtml(sess.id)}" title="删除此条记录" aria-label="删除此条记录">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
          </button>
          <div class="ai-fs-hd-q">${escapeHtml(sess.title || 'AI 学习对话')}</div>
          <div class="ai-fs-hd-a">${escapeHtml(lastAi)}</div>
          <div class="ai-fs-hd-meta">
            <span>${escapeHtml(sess.timeLabel || '最近')}</span>
            ${isCurrent ? '<span style="color:#3b7bff;font-weight:700;">当前对话</span>' : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  function toggleHistoryDrawer(forceState) {
    const drawer = document.getElementById('ai-fs-history-drawer');
    const pill = document.getElementById('ai-fs-history-btn');
    if (!drawer) return;
    historyDrawerOpen = typeof forceState === 'boolean' ? forceState : !historyDrawerOpen;
    if (historyDrawerOpen) renderHistoryDrawer();
    drawer.classList.toggle('open', historyDrawerOpen);
    if (pill) pill.classList.toggle('active', historyDrawerOpen);
  }

  function loadDialogSession(sessionId) {
    const sess = loadDialogHistory().find(s => s.id === sessionId);
    if (!sess) return;
    upsertCurrentDialogSession();
    fsConversationKey = sess.id;
    state.messages = JSON.parse(JSON.stringify(sess.messages || []));
    if (state.messages.length) {
      state.messages.forEach(m => { m.showSpeaker = false; m.showActions = true; m.isThinking = false; });
      state.messages[state.messages.length - 1].showSpeaker = true;
    }
    state.speakingMsgId = null;
    if (window.TeacherVoice) window.TeacherVoice.stop();
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    refreshChatStream(true, false);
    renderHistoryDrawer();
    toggleHistoryDrawer(false);
  }

  function bindEvents() {
    // 1. 绑定图1 左下角底座球：增强动效 + 点击唤起图2
    const dockOrbBtns = document.querySelectorAll(DOCK_ORB_SELECTOR);

    dockOrbBtns.forEach((btn, idx) => {
      btn.classList.add('ai-dock-orb-enhanced');
      btn.innerHTML = renderFig1OrbMarkup('dockOrb_' + idx, { listening: false, lookRight: false });

      btn.removeAttribute('onclick');
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openWakeBar('click');
      });
    });

    // 2. 图2 快捷词条点击 -> 带微交互与高亮后进入 AI 对话页
    const wakeLayer = document.getElementById('ai-wake-layer');
    if (wakeLayer) {
      wakeLayer.querySelectorAll('.ai-wake-pill').forEach((pill) => {
        pill.addEventListener('click', (e) => {
          e.stopPropagation();
          pill.classList.add('selected');
          const promptText = pill.getAttribute('data-prompt') || '';
          finishSpeakingAndEnterFullscreen(promptText);
        });
      });
    }

    // 4. 图2 声波指示器 & 觉醒球点击 -> 完成说话进入 AI 对话页
    const finishBtn = document.getElementById('ai-wake-finish-btn');
    if (finishBtn) {
      finishBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        finishSpeakingAndEnterFullscreen(state.spokenText);
      });
    }
    const wakeOrb = document.getElementById('ai-wake-orb');
    if (wakeOrb) {
      wakeOrb.addEventListener('click', (e) => {
        e.stopPropagation();
        finishSpeakingAndEnterFullscreen(state.spokenText);
      });
    }

    // 5. 点击屏幕上方空白处收起图2
    const viewport = document.getElementById('viewport-container');
    if (viewport) {
      viewport.addEventListener('click', (e) => {
        if (state.mode === 'wakebar') {
          const capsule = document.getElementById('ai-wake-capsule');
          const orb = document.getElementById('ai-wake-orb');
          if (capsule && !capsule.contains(e.target) && orb && !orb.contains(e.target)) {
            closeWakeBar();
          }
        }
      });
    }

    // 6. 全屏页左上角返回按钮 + 对话记录与新对话按钮
    const backBtn = document.getElementById('ai-fs-back-btn');
    if (backBtn) {
      backBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeFullscreenPage();
      });
    }

    const histBtn = document.getElementById('ai-fs-history-btn');
    if (histBtn) {
      histBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleHistoryDrawer();
      });
    }
    const hdClose = document.getElementById('ai-fs-hd-close');
    if (hdClose) {
      hdClose.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleHistoryDrawer(false);
      });
    }
    const hdSearch = document.getElementById('ai-fs-hd-search');
    if (hdSearch) {
      hdSearch.addEventListener('input', (e) => {
        historySearchQuery = e.target.value || '';
        renderHistoryDrawer();
      });
      hdSearch.addEventListener('click', (e) => e.stopPropagation());
    }
    const hdList = document.getElementById('ai-fs-hd-list');
    if (hdList) {
      hdList.addEventListener('click', (e) => {
        e.stopPropagation();
        const delBtn = e.target.closest('[data-hd-del]');
        if (delBtn) {
          const id = delBtn.getAttribute('data-hd-del');
          saveDialogHistory(loadDialogHistory().filter(s => s.id !== id));
          renderHistoryDrawer();
          updateHistoryBadge();
          return;
        }
        const card = e.target.closest('[data-hd-session]');
        if (card) {
          loadDialogSession(card.getAttribute('data-hd-session'));
        }
      });
    }
    const hdClear = document.getElementById('ai-fs-hd-clear');
    if (hdClear) {
      hdClear.addEventListener('click', (e) => {
        e.stopPropagation();
        saveDialogHistory([]);
        renderHistoryDrawer();
        updateHistoryBadge();
      });
    }
    const fsPageEl = document.getElementById('ai-fullscreen-page');
    if (fsPageEl) {
      fsPageEl.addEventListener('click', (e) => {
        if (!historyDrawerOpen) return;
        const drawer = document.getElementById('ai-fs-history-drawer');
        if (drawer && !drawer.contains(e.target) && (!histBtn || !histBtn.contains(e.target))) {
          toggleHistoryDrawer(false);
        }
      });
    }

    // 7. 对话流事件委托（点赞、点踩、朗读、点击语音气泡）
    const chatStream = document.getElementById('ai-fs-chat-stream');
    if (chatStream) {
      chatStream.addEventListener('click', (e) => {
        const actionBtn = e.target.closest('.ai-fs-action-btn');
        if (actionBtn) {
          const action = actionBtn.getAttribute('data-action');
          const id = actionBtn.getAttribute('data-id');
          const msg = state.messages.find(m => m.id === id);
          if (!msg) return;

          if (action === 'like') {
            msg.liked = !msg.liked;
            if (msg.liked) msg.disliked = false;
            refreshChatStream(false, false);
          } else if (action === 'dislike') {
            msg.disliked = !msg.disliked;
            if (msg.disliked) msg.liked = false;
            refreshChatStream(false, false);
          } else if (action === 'speak') {
            speakText(msg.aiText, msg.id);
          }
          return;
        }

        const voiceBubble = e.target.closest('.ai-fs-voice-bubble');
        if (voiceBubble) {
          voiceBubble.classList.add('playing');
          setTimeout(() => voiceBubble.classList.remove('playing'), 1400);
        }
      });
    }

    // 8. 全屏页左下角图1同款大球点击 -> 继续语音提问
    const fsOrbStage = document.getElementById('ai-fs-orb-stage');
    if (fsOrbStage) {
      fsOrbStage.addEventListener('click', () => {
        triggerInPageFollowupVoice();
      });
    }

    // 8.5 全屏页底部文字提问框
    const fsTextInput = document.getElementById('ai-fs-text-input');
    const fsSendBtn = document.getElementById('ai-fs-send-btn');
    const submitFsInput = () => {
      if (!fsTextInput) return;
      const val = (fsTextInput.value || '').trim();
      if (!val) return;
      fsTextInput.value = '';
      if (inPageRecorder) {
        try { inPageRecorder.stop({ commit: false }); } catch (e) {}
        inPageRecorder = null;
        state.inPageListening = false;
      }
      askRealAiTurn(val);
    };
    if (fsSendBtn) fsSendBtn.addEventListener('click', submitFsInput);
    if (fsTextInput) {
      fsTextInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          submitFsInput();
        }
      });
    }

    // 9. 键盘快捷键：V 触发语音唤醒，ESC 关闭，wakebar 下回车/空格完成说话
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if ((e.key === 'v' || e.key === 'V') && state.mode === 'idle') {
        e.preventDefault();
        triggerVoiceWakeSimulation();
      } else if (e.key === 'Escape') {
        if (state.mode === 'fullscreen') {
          closeFullscreenPage();
        } else if (state.mode === 'wakebar') {
          closeWakeBar();
        }
      } else if ((e.key === 'Enter' || e.key === ' ') && state.mode === 'wakebar') {
        e.preventDefault();
        finishSpeakingAndEnterFullscreen(state.spokenText);
      }
    });
  }

  function updateDockOrbState() {
    const dockOrbs = document.querySelectorAll('.ai-dock-orb-enhanced');
    dockOrbs.forEach(el => {
      if (state.wakeGuardEnabled) {
        el.classList.add('wake-armed');
      } else {
        el.classList.remove('wake-armed');
      }
    });
  }

  let wakeRetryDelay = 450;
  let gestureArmBound = false;
  let micRequestInFlight = null;
  let micDeniedThisSession = false;
  const IS_FILE_PROTOCOL = window.location.protocol === 'file:';
  const FILE_MIC_ASKED_TOKEN = '__AI_FILE_MIC_ASKED__';

  function hasAskedFileMicInTab() {
    return IS_FILE_PROTOCOL && typeof window.name === 'string' && window.name.indexOf(FILE_MIC_ASKED_TOKEN) !== -1;
  }

  function markAskedFileMicInTab() {
    if (!IS_FILE_PROTOCOL) return;
    try {
      if (typeof window.name !== 'string' || window.name.indexOf(FILE_MIC_ASKED_TOKEN) === -1) {
        window.name = (window.name ? window.name + '|' : '') + FILE_MIC_ASKED_TOKEN;
      }
    } catch (e) {}
  }

  function bindOneShotGestureArm() {
    if (gestureArmBound || micDeniedThisSession || hasAskedFileMicInTab()) return;
    gestureArmBound = true;
    const resume = () => {
      gestureArmBound = false;
      window.removeEventListener('pointerdown', resume, true);
      window.removeEventListener('keydown', resume, true);
      if (audioContext && audioContext.state === 'suspended') {
        try { audioContext.resume(); } catch (e) {}
      }
      if (!micDeniedThisSession && !hasAskedFileMicInTab() && state.wakeGuardEnabled && state.mode === 'idle') {
        startPassiveWakeGuard();
      }
    };
    window.addEventListener('pointerdown', resume, true);
    window.addEventListener('keydown', resume, true);
  }

  async function ensureMicAnalyser(explicitUserAction) {
    if (micAnalyser && mediaStream && mediaStream.active) {
      if (audioContext && audioContext.state === 'suspended') {
        try { await audioContext.resume(); } catch (e) {}
      }
      return micAnalyser;
    }
    if (micDeniedThisSession && !explicitUserAction) return null;
    if (hasAskedFileMicInTab() && !explicitUserAction) return null;
    if (micRequestInFlight) return micRequestInFlight;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return null;

    micRequestInFlight = (async () => {
      try {
        markAskedFileMicInTab();
        mediaStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1
          }
        });
        micDeniedThisSession = false;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          audioContext = new AudioCtx();
          if (audioContext.state === 'suspended') {
            try { await audioContext.resume(); } catch (e) {}
          }
          const source = audioContext.createMediaStreamSource(mediaStream);
          micAnalyser = audioContext.createAnalyser();
          micAnalyser.fftSize = 256;
          source.connect(micAnalyser);
          micDataArray = new Uint8Array(micAnalyser.frequencyBinCount);
        }
        return micAnalyser;
      } catch (err) {
        const needsGesture = navigator.userActivation && !navigator.userActivation.hasBeenActive;
        if (needsGesture && !explicitUserAction && !hasAskedFileMicInTab()) {
          bindOneShotGestureArm();
        } else {
          micDeniedThisSession = true;
          state.wakeGuardEnabled = false;
          state.wakeGuardState = 'denied';
          updateDockOrbState();
        }
        return null;
      } finally {
        micRequestInFlight = null;
      }
    })();

    return micRequestInFlight;
  }

  function triggerByWakeMatch(matchInfo) {
    if (state.mode !== 'idle' || !matchInfo || !matchInfo.matched) return;
    stopIdleVolumeLoop();
    stopPassiveWakeRecognition();
    fireWakeBurst();
    if (matchInfo.remainder && matchInfo.remainder.length >= 2) {
      openWakeBar('voice', matchInfo.remainder);
      setTimeout(() => {
        if (state.mode === 'wakebar') {
          finishSpeakingAndEnterFullscreen(matchInfo.remainder);
        }
      }, 680);
    } else {
      openWakeBar('voice');
    }
  }

  function stopIdleVolumeLoop() {
    if (idleVolumeRaf) {
      cancelAnimationFrame(idleVolumeRaf);
      idleVolumeRaf = null;
    }
    if (idleWakeProcessorNode) {
      try { idleWakeProcessorNode.disconnect(); } catch (e) {}
      if (idleWakeProcessorNode._zeroGain) {
        try { idleWakeProcessorNode._zeroGain.disconnect(); } catch (e) {}
      }
      idleWakeProcessorNode.onaudioprocess = null;
      idleWakeProcessorNode = null;
    }
    idlePcmRing = [];
    document.documentElement.style.setProperty('--ai-idle-vol', '0');
  }

  async function verifyIdleWakeWordChunk(chunksSlice, sampleRate) {
    if (idleWakeChecking || state.mode !== 'idle' || !state.wakeGuardEnabled) return;
    const nowMs = Date.now();
    if ((nowMs - idleLastCheckAt) < 900) return;
    idleLastCheckAt = nowMs;

    const bridge = await waitForAiBridge(200);
    if (!bridge || typeof bridge.checkHealth !== 'function') return;
    const health = await bridge.checkHealth(false);
    if (!health || !health.online || state.mode !== 'idle') return;

    idleWakeChecking = true;
    try {
      const wav = bridge.encodeWav16k(chunksSlice, sampleRate);
      const recognized = await bridge.recognizeWavBlob(wav);
      if (state.mode !== 'idle') return;
      const hit = matchWakePhrase(recognized);
      if (hit) {
        triggerByWakeMatch(hit);
      }
    } catch (e) {
    } finally {
      idleWakeChecking = false;
    }
  }

  async function startIdleVolumeLoop() {
    stopIdleVolumeLoop();
    const analyser = await ensureMicAnalyser(false);
    if (!analyser || !micDataArray || state.mode !== 'idle' || !state.wakeGuardEnabled) return false;

    // 保留最近约 2.6 秒环形 PCM 缓存，仅在检测到说话后校验是否命中“你好萌兔/你好威学/你好小威/你好兔子/你好兔兔”唤醒词
    idlePcmRing = [];
    if (audioContext && mediaStream && mediaStream.active && typeof audioContext.createScriptProcessor === 'function') {
      try {
        const src = audioContext.createMediaStreamSource(mediaStream);
        const zeroGain = audioContext.createGain();
        zeroGain.gain.value = 0;
        idleWakeProcessorNode = audioContext.createScriptProcessor(4096, 1, 1);
        const maxRingChunks = Math.max(8, Math.ceil(((audioContext.sampleRate || 48000) * 2.6) / 4096));
        idleWakeProcessorNode.onaudioprocess = (ev) => {
          if (state.mode !== 'idle' || !state.wakeGuardEnabled) return;
          idlePcmRing.push(new Float32Array(ev.inputBuffer.getChannelData(0)));
          if (idlePcmRing.length > maxRingChunks) idlePcmRing.shift();
        };
        idleWakeProcessorNode._zeroGain = zeroGain;
        src.connect(idleWakeProcessorNode);
        idleWakeProcessorNode.connect(zeroGain);
        zeroGain.connect(audioContext.destination);
      } catch (e) {
        idleWakeProcessorNode = null;
      }
    }

    let noiseFloor = 8;
    let burstStart = 0;
    let lastVoiceAt = 0;
    let hasHeardBurst = false;
    let idleSmoothed = 0;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

    const tickIdle = () => {
      if (state.mode !== 'idle' || !state.wakeGuardEnabled || !micAnalyser || !micDataArray) {
        idleVolumeRaf = null;
        return;
      }
      micAnalyser.getByteFrequencyData(micDataArray);
      let sum = 0;
      for (let i = 0; i < micDataArray.length; i++) sum += micDataArray[i];
      const avg = sum / micDataArray.length;
      const now = performance.now();

      const threshold = Math.max(20, noiseFloor * 2.1 + 9);
      if (avg < noiseFloor + 10) {
        noiseFloor = noiseFloor * 0.97 + avg * 0.03;
      }

      const norm = Math.min(1, Math.max(0, (avg - noiseFloor) / 36));
      idleSmoothed = idleSmoothed * 0.72 + norm * 0.28;
      document.documentElement.style.setProperty('--ai-idle-vol', idleSmoothed.toFixed(3));

      if (avg > threshold) {
        if (!burstStart) burstStart = now;
        lastVoiceAt = now;
        if (now - burstStart >= 300) {
          hasHeardBurst = true;
        }
      } else {
        if (lastVoiceAt && now - lastVoiceAt > 300) {
          burstStart = 0;
        }
        const pauseMs = lastVoiceAt ? (now - lastVoiceAt) : 0;
        // 严禁仅靠音量盲目弹窗；若云端 WebSpeech 未生效，仅在停顿后静音检查唤醒词命中情况
        if (hasHeardBurst && pauseMs >= 460) {
          hasHeardBurst = false;
          burstStart = 0;
          lastVoiceAt = 0;
          const needLocalWakeCheck = IS_FILE_PROTOCOL || !SpeechRec || webSpeechBroken || !hasWebSpeechResult;
          if (needLocalWakeCheck && idlePcmRing.length >= 4 && !idleWakeChecking) {
            const snapshot = idlePcmRing.slice();
            const sr = (audioContext && audioContext.sampleRate) || 48000;
            verifyIdleWakeWordChunk(snapshot, sr);
          }
        }
      }

      idleVolumeRaf = requestAnimationFrame(tickIdle);
    };
    idleVolumeRaf = requestAnimationFrame(tickIdle);
    return true;
  }

  // 常驻语音唤醒监听（单次授权后串联唤醒词识别：Web Speech + 本地 SenseVoice 双保险，绝不误唤醒）
  async function startPassiveWakeGuard() {
    if (!state.wakeGuardEnabled || state.mode !== 'idle') return;
    const micReady = await startIdleVolumeLoop();
    if (!micReady || state.mode !== 'idle' || !state.wakeGuardEnabled) return;

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (IS_FILE_PROTOCOL || !SpeechRec || webSpeechBroken) {
      state.wakeGuardState = 'listening';
      updateDockOrbState();
      return;
    }

    stopPassiveWakeRecognition();
    try {
      wakeRecognition = new SpeechRec();
      wakeRecognition.lang = 'zh-CN';
      wakeRecognition.interimResults = true;
      wakeRecognition.continuous = true;

      wakeRecognition.onstart = () => {
        wakeRetryDelay = 450;
        state.wakeGuardState = 'listening';
        updateDockOrbState();
      };

      wakeRecognition.onresult = (event) => {
        if (state.mode !== 'idle' || !state.wakeGuardEnabled) return;
        const startIdx = Math.max(0, event.resultIndex - 2);
        let transcript = '';
        for (let i = startIdx; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        const cleaned = transcript.trim();
        if (!cleaned) return;
        hasWebSpeechResult = true;

        const hit = matchWakePhrase(cleaned);
        if (hit) {
          triggerByWakeMatch(hit);
        }
      };

      wakeRecognition.onerror = (e) => {
        const err = e && e.error;
        if (err === 'network' || err === 'service-not-allowed' || err === 'audio-capture') {
          webSpeechBroken = true;
          stopPassiveWakeRecognition();
        } else if (err === 'not-allowed') {
          bindOneShotGestureArm();
        }
      };

      wakeRecognition.onend = () => {
        if (state.wakeGuardEnabled && state.mode === 'idle' && !webSpeechBroken) {
          setTimeout(() => startPassiveWakeGuard(), wakeRetryDelay);
        }
      };

      wakeRecognition.start();
    } catch (e) {
      bindOneShotGestureArm();
    }
  }

  function stopPassiveWakeRecognition() {
    if (wakeRecognition) {
      try {
        wakeRecognition.onend = null;
        wakeRecognition.stop();
      } catch (e) {}
      wakeRecognition = null;
    }
  }

  function enablePassiveWakeGuard() {
    state.wakeGuardEnabled = true;
    state.wakeGuardState = 'arming';
    updateDockOrbState();
    startPassiveWakeGuard();
  }

  function disablePassiveWakeGuard() {
    state.wakeGuardEnabled = false;
    state.wakeGuardState = 'off';
    stopIdleVolumeLoop();
    stopPassiveWakeRecognition();
    updateDockOrbState();
  }

  function fireWakeBurst() {
    const ripple = document.getElementById('ai-voice-ripple-burst');
    if (ripple) {
      ripple.classList.remove('firing');
      void ripple.offsetWidth;
      ripple.classList.add('firing');
    }
  }

  function triggerVoiceWakeSimulation() {
    if (state.mode !== 'idle') return;
    fireWakeBurst();
    if (typeof window.showToast === 'function') {
      window.showToast('语音唤醒：“你好，萌兔”');
    }
    setTimeout(() => openWakeBar('voice'), 140);
  }

  function clearWakeInactivityTimers() {
    if (wakeTimeoutTimer) {
      clearTimeout(wakeTimeoutTimer);
      wakeTimeoutTimer = null;
    }
    if (wakeCountdownTimer) {
      clearInterval(wakeCountdownTimer);
      wakeCountdownTimer = null;
    }
    if (wakeExitCloseTimer) {
      clearTimeout(wakeExitCloseTimer);
      wakeExitCloseTimer = null;
    }
  }

  function handleWakeIdleTimeout() {
    if (state.mode !== 'wakebar' || hasDetectedVoice) return;
    clearWakeInactivityTimers();
    stopListening();

    const wakeLayer = document.getElementById('ai-wake-layer');
    const promptEl = document.getElementById('ai-wake-prompt-text');
    const statusTip = document.getElementById('ai-wake-status-tip');
    const exitText = '10秒未收到指令，萌兔先退出啦，需要我再叫我哦～';
    const exitVoice = '10秒没有收到指令，萌兔先退下啦，需要我再叫我哦！';

    if (wakeLayer) wakeLayer.classList.add('exiting-timeout');
    if (promptEl) {
      promptEl.classList.add('is-timeout');
      promptEl.textContent = exitText;
    }
    if (statusTip) statusTip.textContent = '已退出';
    if (typeof window.showToast === 'function') {
      window.showToast('10秒未收到指令，萌兔已退出唤醒');
    }

    let closed = false;
    const finishExit = () => {
      if (closed) return;
      closed = true;
      clearWakeInactivityTimers();
      if (state.mode === 'wakebar') {
        closeWakeBar();
      }
    };

    if (window.TeacherVoice) {
      window.TeacherVoice.speak(exitVoice, {
        onEnd: () => {
          wakeExitCloseTimer = setTimeout(finishExit, 220);
        }
      });
      wakeExitCloseTimer = setTimeout(finishExit, 4800);
      return;
    }

    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(exitVoice);
        utter.lang = 'zh-CN';
        utter.rate = 1.05;
        utter.pitch = 1.15;
        const voices = window.speechSynthesis.getVoices();
        const zhVoice = voices.find(v => v.lang && v.lang.startsWith('zh') && (v.name.includes('Xiaoxiao') || v.name.includes('晓晓') || v.name.includes('Xiaoyi') || v.name.includes('Natural')))
          || voices.find(v => v.lang && v.lang.startsWith('zh'));
        if (zhVoice) utter.voice = zhVoice;
        utter.onend = () => {
          wakeExitCloseTimer = setTimeout(finishExit, 220);
        };
        utter.onerror = () => {
          wakeExitCloseTimer = setTimeout(finishExit, 1400);
        };
        window.speechSynthesis.speak(utter);
        // 兜底防止部分系统 speechSynthesis 不触发 onend
        wakeExitCloseTimer = setTimeout(finishExit, 4200);
        return;
      } catch (e) {}
    }

    wakeExitCloseTimer = setTimeout(finishExit, 1800);
  }

  function startWakeInactivityCountdown() {
    clearWakeInactivityTimers();
    let remainingSec = 10;
    const statusTip = document.getElementById('ai-wake-status-tip');
    if (statusTip) statusTip.textContent = `聆听中 · ${remainingSec}s`;

    wakeCountdownTimer = setInterval(() => {
      if (state.mode !== 'wakebar' || hasDetectedVoice) {
        clearInterval(wakeCountdownTimer);
        wakeCountdownTimer = null;
        return;
      }
      remainingSec -= 1;
      if (remainingSec > 0 && statusTip) {
        statusTip.textContent = `聆听中 · ${remainingSec}s`;
      }
    }, 1000);

    wakeTimeoutTimer = setTimeout(() => {
      handleWakeIdleTimeout();
    }, 10000);
  }

  // 打开图2 下方区域（包含声波涟漪 + 球体跃升 + 胶囊展开）
  function openWakeBar(source, prefillText) {
    if (state.mode === 'wakebar' || state.mode === 'fullscreen') return;
    stopIdleVolumeLoop();
    stopPassiveWakeRecognition();
    clearTimeout(enterTimer);
    clearWakeInactivityTimers();

    state.mode = 'wakebar';
    state.spokenText = prefillText || '';

    playChime('wake');
    fireWakeBurst();

    const wakeLayer = document.getElementById('ai-wake-layer');
    const promptEl = document.getElementById('ai-wake-prompt-text');
    const statusTip = document.getElementById('ai-wake-status-tip');

    if (wakeLayer) {
      wakeLayer.classList.remove('entering-fs', 'exiting-timeout');
      wakeLayer.querySelectorAll('.ai-wake-pill.selected').forEach(p => p.classList.remove('selected'));
    }
    if (promptEl) {
      promptEl.classList.remove('is-timeout');
      promptEl.textContent = prefillText ? `“${prefillText}”` : '我在。你可以对我说';
    }
    if (statusTip) {
      statusTip.textContent = prefillText ? '正在进入...' : '聆听中 · 10s';
    }

    // 隐藏底座原始图1静态球（用图2 跃升后的图1同款球无缝接管）
    document.querySelectorAll(DOCK_ORB_SELECTOR).forEach(el => {
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
    });

    if (wakeLayer) {
      void wakeLayer.offsetWidth;
      wakeLayer.classList.add('active');
    }

    if (!prefillText) {
      startWakeInactivityCountdown();
      startListeningForWakeBar();
    }
  }

  function closeWakeBar() {
    clearWakeInactivityTimers();
    stopListening();
    clearTimeout(enterTimer);
    state.mode = 'idle';
    playChime('close');

    const wakeLayer = document.getElementById('ai-wake-layer');
    if (wakeLayer) {
      wakeLayer.classList.remove('active', 'entering-fs', 'exiting-timeout');
    }
    const promptEl = document.getElementById('ai-wake-prompt-text');
    if (promptEl) promptEl.classList.remove('is-timeout');

    setTimeout(() => {
      if (state.mode !== 'idle') return;
      document.querySelectorAll(DOCK_ORB_SELECTOR).forEach(el => {
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
      });
      if (state.wakeGuardEnabled) {
        startPassiveWakeGuard();
      }
    }, 180);
  }

  // 启动实时声音振幅 & 语音识别循环
  async function startListeningForWakeBar() {
    stopListening();
    state.isListening = true;
    hasDetectedVoice = false;
    smoothedVol = 0.14;

    const promptEl = document.getElementById('ai-wake-prompt-text');
    const statusTip = document.getElementById('ai-wake-status-tip');
    const wakeOrbEl = document.getElementById('wakeOrb');

    // 1. 优先复用并强制激活已授权麦克风流（用户点击唤醒时可解锁 AudioContext）
    const analyser = await ensureMicAnalyser(true);
    if (state.mode !== 'wakebar') return;
    if (audioContext && audioContext.state === 'suspended') {
      try { await audioContext.resume(); } catch (e) {}
    }

    // 1.5 并行缓存高质量 PCM 数据块（通过静音增益节点输出，避免回声；交给本地 SenseVoice 精准识别）
    wakePcmChunks = [];
    if (audioContext && mediaStream && mediaStream.active && typeof audioContext.createScriptProcessor === 'function') {
      try {
        const srcNode = audioContext.createMediaStreamSource(mediaStream);
        const zeroGain = audioContext.createGain();
        zeroGain.gain.value = 0;
        wakeProcessorNode = audioContext.createScriptProcessor(4096, 1, 1);
        wakeProcessorNode.onaudioprocess = (ev) => {
          if (state.mode === 'wakebar' && state.isListening) {
            wakePcmChunks.push(new Float32Array(ev.inputBuffer.getChannelData(0)));
          }
        };
        wakeProcessorNode._zeroGain = zeroGain;
        srcNode.connect(wakeProcessorNode);
        wakeProcessorNode.connect(zeroGain);
        zeroGain.connect(audioContext.destination);
      } catch (e) {
        wakeProcessorNode = null;
      }
    }

    // 2. Web Speech API 实时字幕显示（continuous=true 防止停顿截断；最终优先走本地 SenseVoice 识别完整录音）
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!IS_FILE_PROTOCOL && analyser && SpeechRec && !webSpeechBroken && !micDeniedThisSession) {
      try {
        recognition = new SpeechRec();
        recognition.lang = 'zh-CN';
        recognition.interimResults = true;
        recognition.continuous = true;

        recognition.onresult = (event) => {
          let transcript = '';
          for (let i = 0; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript;
          }
          transcript = transcript.trim();
          if (transcript) {
            state.spokenText = transcript;
            hasDetectedVoice = true;
            clearWakeInactivityTimers();
            if (promptEl) promptEl.textContent = `“${transcript}”`;
            if (wakeOrbEl) wakeOrbEl.classList.add('speaking-active');
          }
        };

        recognition.onerror = (e) => {
          if (e && (e.error === 'network' || e.error === 'service-not-allowed')) {
            webSpeechBroken = true;
          }
        };
        recognition.start();
      } catch (e) {}
    }

    let wakeNoiseFloor = 10;
    const wakeStartedAt = performance.now();
    const tickVolume = () => {
      if (state.mode !== 'wakebar') return;
      let targetVol = 0.14;

      if (analyser && micDataArray) {
        analyser.getByteFrequencyData(micDataArray);
        let sum = 0;
        for (let i = 0; i < micDataArray.length; i++) sum += micDataArray[i];
        const avg = sum / micDataArray.length;
        if (avg < wakeNoiseFloor + 9) {
          wakeNoiseFloor = wakeNoiseFloor * 0.94 + avg * 0.06;
        }
        const speechThreshold = Math.max(18, wakeNoiseFloor * 1.85 + 7);
        targetVol = Math.min(1, Math.max(0.08, (avg - wakeNoiseFloor) / 40));

        if (avg > speechThreshold) {
          hasDetectedVoice = true;
          clearWakeInactivityTimers();
          if (statusTip) statusTip.textContent = '正在收音 · 请继续说...';
          if (wakeOrbEl) wakeOrbEl.classList.add('speaking-active');
          if (silenceTimer) {
            clearTimeout(silenceTimer);
            silenceTimer = null;
          }
        } else {
          if (wakeOrbEl) wakeOrbEl.classList.remove('speaking-active');
          if (hasDetectedVoice && (performance.now() - wakeStartedAt) > 900 && !silenceTimer) {
            silenceTimer = setTimeout(() => {
              if (state.mode === 'wakebar') {
                finishSpeakingAndEnterFullscreen(state.spokenText);
              }
            }, 1550);
          }
        }
      } else {
        idleWavePhase += 0.08;
        targetVol = 0.14 + Math.sin(idleWavePhase) * 0.08 + Math.sin(idleWavePhase * 2.3) * 0.05;
      }

      smoothedVol = smoothedVol * 0.72 + targetVol * 0.28;
      document.documentElement.style.setProperty('--ai-vol', smoothedVol.toFixed(3));
      volumeRaf = requestAnimationFrame(tickVolume);
    };
    volumeRaf = requestAnimationFrame(tickVolume);
  }

  function stopListening() {
    state.isListening = false;
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
    if (volumeRaf) {
      cancelAnimationFrame(volumeRaf);
      volumeRaf = null;
    }
    const wakeOrbEl = document.getElementById('wakeOrb');
    if (wakeOrbEl) wakeOrbEl.classList.remove('speaking-active');
    document.documentElement.style.setProperty('--ai-vol', '0.12');

    if (recognition) {
      try { recognition.stop(); } catch (e) {}
      recognition = null;
    }
    if (wakeProcessorNode) {
      try { wakeProcessorNode.disconnect(); } catch (e) {}
      if (wakeProcessorNode._zeroGain) {
        try { wakeProcessorNode._zeroGain.disconnect(); } catch (e) {}
      }
      wakeProcessorNode.onaudioprocess = null;
      wakeProcessorNode = null;
    }
  }

  function setFsOrbThinkingVisual(isThinking, bubbleText) {
    const stageEl = document.getElementById('ai-fs-orb-stage');
    const fsOrbEl = document.getElementById('fsOrb');
    const bubbleTextEl = document.getElementById('ai-fs-orb-bubble-text');
    if (bubbleTextEl && bubbleText) bubbleTextEl.textContent = bubbleText;
    if (isThinking) {
      if (stageEl) stageEl.classList.add('speaking');
      if (fsOrbEl) fsOrbEl.classList.add('speaking-active');
    } else if (!state.speakingMsgId) {
      if (stageEl) stageEl.classList.remove('speaking');
      if (fsOrbEl) fsOrbEl.classList.remove('speaking-active');
    }
  }

  async function waitForAiBridge(maxWaitMs = 900) {
    const start = Date.now();
    while (!window.AiBridge && (Date.now() - start) < maxWaitMs) {
      await new Promise(r => setTimeout(r, 40));
    }
    return window.AiBridge || null;
  }

  async function askRealAiTurn(userText, existingTurnId) {
    const q = String(userText || '').trim();
    if (!q) return;

    state.messages.forEach(m => { m.showSpeaker = false; });
    let turn = existingTurnId ? state.messages.find(m => m.id === existingTurnId) : null;
    if (!turn) {
      const newId = 'turn-' + Date.now() + '-' + (state.messages.length + 1);
      turn = {
        id: newId,
        userVoice: q,
        aiText: '',
        isThinking: true,
        thinkingText: '正在连接 威学AI老师 深度思考中...',
        showActions: false,
        showSpeaker: false
      };
      state.messages.push(turn);
    } else {
      turn.userVoice = q;
      turn.aiText = '';
      turn.isThinking = true;
      turn.thinkingText = 'AI 老师正在深度思考中...';
      turn.showActions = false;
      turn.showSpeaker = false;
    }

    refreshChatStream(true, true);
    setFsOrbThinkingVisual(true, '老师正在认真思考...');

    const updateBubbleDom = (text, isToken) => {
      const bubble = document.querySelector(`[data-turn-bubble="${turn.id}"]`);
      if (!bubble) return;
      bubble.classList.toggle('thinking', !isToken);
      bubble.textContent = text;
      const stream = document.getElementById('ai-fs-chat-stream');
      if (stream) stream.scrollTop = stream.scrollHeight;
    };

    const bridge = await waitForAiBridge();
    let finalReply = '';
    const historySnapshot = state.messages.filter(m => m.id !== turn.id && m.aiText).slice(-6);

    if (bridge && typeof bridge.ask === 'function') {
      const res = await bridge.ask({
        role: 'tutor',
        userText: q,
        history: historySnapshot,
        conversationKey: fsConversationKey,
        onThinking: (status) => {
          turn.thinkingText = status || '威学AI老师 正在思考中...';
          if (!turn.aiText) updateBubbleDom(turn.thinkingText, false);
        },
        onToken: (_delta, fullText) => {
          if (fullText) {
            turn.aiText = fullText;
            updateBubbleDom(fullText, true);
          }
        }
      });
      if (res && res.ok && res.reply) {
        finalReply = res.reply;
      }
    }

    if (!finalReply) {
      finalReply = AI_REPLY_MAP[q]
        || `我收到你的问题“${q}”啦！当前尚未连接到本地 威学AI老师 服务，请双击【双击启动平板首页.bat】开启真实 AI 对话与解题哦！`;
    }

    turn.isThinking = false;
    turn.aiText = finalReply;
    turn.showActions = true;
    turn.showSpeaker = true;
    upsertCurrentDialogSession();
    refreshChatStream(true, false);
    speakText(finalReply, turn.id);
  }

  // 说完话 -> FLIP 飞跃过渡进入 AI 对话页面
  async function finishSpeakingAndEnterFullscreen(spokenText) {
    if (state.mode === 'fullscreen') return;
    fsConversationKey = 'tablet_ai_' + Date.now().toString(36);
    historyDrawerOpen = false;
    clearWakeInactivityTimers();
    const fromWakeBar = state.mode === 'wakebar';
    const capturedWavChunks = wakePcmChunks.slice();
    const sampleRate = (audioContext && audioContext.sampleRate) || 48000;
    wakePcmChunks = [];
    stopListening();
    playChime('confirm');

    const promptEl = document.getElementById('ai-wake-prompt-text');
    const statusTip = document.getElementById('ai-wake-status-tip');
    let trimmed = (spokenText || '').trim();
    if (trimmed && promptEl) {
      promptEl.textContent = `“${trimmed}”`;
    }
    if (statusTip) {
      statusTip.textContent = '进入对话';
    }

    const shouldUseInitialDemo = !trimmed && capturedWavChunks.length < 4;
    if (shouldUseInitialDemo) {
      state.messages = [
        {
          id: 'turn-welcome',
          userVoice: '你好，萌兔老师',
          aiText: '你好呀！我是你的 威学AI老师！你可以直接问我数学题、英语口语或任何学习问题，点击左下方 AI 球就能说话，也可以在右下角输入文字哦！',
          showActions: true,
          showSpeaker: true
        }
      ];
    } else {
      state.messages = [
        {
          id: 'turn-pending',
          userVoice: trimmed || '（正在识别你的语音...）',
          aiText: '',
          isThinking: true,
          thinkingText: trimmed ? '正在连接 威学AI老师 思考中...' : '正在识别你刚才说的语音内容...',
          showActions: false,
          showSpeaker: false
        }
      ];
    }

    const wakeLayer = document.getElementById('ai-wake-layer');
    if (fromWakeBar && wakeLayer) {
      wakeLayer.classList.add('entering-fs');
    }

    const doEnter = async () => {
      state.mode = 'fullscreen';
      toggleHistoryDrawer(false);
      updateHistoryBadge();
      refreshChatStream(true, true);

      if (wakeLayer) {
        wakeLayer.classList.remove('active', 'entering-fs');
      }

      const fsPage = document.getElementById('ai-fullscreen-page');
      const fsOrbStage = document.getElementById('ai-fs-orb-stage');

      if (fsPage) fsPage.classList.add('active');

      // FLIP：从图2 左侧球体位置 (left:144, bottom:28, 148px) 丝滑飞跃放大到全屏球体舞台 (left:210, bottom:165, 268px)
      if (fromWakeBar && fsOrbStage) {
        fsOrbStage.style.transition = 'none';
        fsOrbStage.style.transform = 'translate(-126px, 197px) scale(0.552)';
        void fsOrbStage.offsetWidth;
        fsOrbStage.style.transition = 'transform 0.56s cubic-bezier(0.22, 1, 0.36, 1)';
        fsOrbStage.style.transform = 'translate(0px, 0px) scale(1)';
      } else if (fsOrbStage) {
        fsOrbStage.style.transition = '';
        fsOrbStage.style.transform = '';
      }

      if (shouldUseInitialDemo) {
        const lastMsg = state.messages[state.messages.length - 1];
        if (lastMsg) speakText(lastMsg.aiText, lastMsg.id);
        return;
      }

      if (capturedWavChunks.length >= 4) {
        const bridge = await waitForAiBridge();
        if (bridge) {
          const wav = bridge.encodeWav16k(capturedWavChunks, sampleRate);
          const recognized = await bridge.recognizeWavBlob(wav);
          if (recognized && recognized.trim()) {
            trimmed = recognized.trim();
          }
        }
      }

      if (!trimmed) {
        const pendingTurn = state.messages[0];
        if (pendingTurn) {
          pendingTurn.userVoice = '（未听清语音）';
          pendingTurn.isThinking = false;
          pendingTurn.aiText = '刚刚没有听清你说的声音哦，请再点击左下角 AI 球靠近麦克风说一次，或者直接在下方输入框打字问我吧！';
          pendingTurn.showActions = true;
          pendingTurn.showSpeaker = true;
          refreshChatStream(true, false);
          speakText(pendingTurn.aiText, pendingTurn.id);
        }
        return;
      }

      await askRealAiTurn(trimmed, 'turn-pending');
    };

    if (fromWakeBar) {
      clearTimeout(enterTimer);
      enterTimer = setTimeout(doEnter, 190);
    } else {
      doEnter();
    }
  }

  function closeFullscreenPage() {
    upsertCurrentDialogSession();
    toggleHistoryDrawer(false);
    stopListening();
    if (inPageRecorder) {
      try { inPageRecorder.stop({ commit: false }); } catch (e) {}
      inPageRecorder = null;
    }
    state.inPageListening = false;
    clearTimeout(enterTimer);
    playChime('close');

    if (window.TeacherVoice) window.TeacherVoice.stop();
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    clearTimeout(speakFallbackTimer);
    const stageEl = document.getElementById('ai-fs-orb-stage');
    const fsOrbEl = document.getElementById('fsOrb');
    if (stageEl) stageEl.classList.remove('speaking', 'listening');
    if (fsOrbEl) fsOrbEl.classList.remove('speaking-active', 'listening');
    state.speakingMsgId = null;
    if (document.body && document.body.getAttribute('data-standalone-ai') === 'true') {
      window.location.href = '../首页/index.html';
      return;
    }

    state.mode = 'idle';
    const fsPage = document.getElementById('ai-fullscreen-page');
    if (fsPage) fsPage.classList.remove('active');

    const wakeLayer = document.getElementById('ai-wake-layer');
    if (wakeLayer) wakeLayer.classList.remove('active', 'entering-fs');

    document.querySelectorAll(DOCK_ORB_SELECTOR).forEach(el => {
      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
    });

    if (state.wakeGuardEnabled) {
      setTimeout(() => startPassiveWakeGuard(), 350);
    }
  }

  function refreshChatStream(scrollToBottom, animateLatest) {
    const stream = document.getElementById('ai-fs-chat-stream');
    if (!stream) return;
    stream.innerHTML = renderChatStreamHTML(Boolean(animateLatest));
    if (scrollToBottom) {
      stream.scrollTo({ top: stream.scrollHeight, behavior: 'smooth' });
    }
  }

  // 在全屏 AI 对话页内点击图1同款大球继续真实语音收音对话
  async function triggerInPageFollowupVoice() {
    const hintEl = document.getElementById('ai-fs-orb-hint');
    const stageEl = document.getElementById('ai-fs-orb-stage');
    const fsOrbEl = document.getElementById('fsOrb');

    if (state.inPageListening && inPageRecorder) {
      await inPageRecorder.stop({ commit: true });
      return;
    }
    if (state.inPageListening) return;
    state.inPageListening = true;
    clearTimeout(speakFallbackTimer);

    if (window.TeacherVoice) window.TeacherVoice.stop();
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    state.speakingMsgId = null;
    playChime('wake');

    if (stageEl) {
      stageEl.classList.remove('speaking');
      stageEl.classList.add('listening');
    }
    if (fsOrbEl) fsOrbEl.classList.add('listening', 'speaking-active');
    if (hintEl) hintEl.textContent = '正在收音中... 说完自动识别（再点可结束）';

    const resetVisual = (msgHint) => {
      state.inPageListening = false;
      inPageRecorder = null;
      if (stageEl) stageEl.classList.remove('listening');
      if (fsOrbEl) fsOrbEl.classList.remove('listening', 'speaking-active');
      if (hintEl) hintEl.textContent = msgHint || '点击球体可继续语音对话';
    };

    const bridge = await waitForAiBridge();
    if (bridge && typeof bridge.createRecorder === 'function') {
      inPageRecorder = bridge.createRecorder({
        continuous: false,
        silenceMs: 1600,
        maxDurationMs: 15000,
        onStateChange: (st, label) => {
          if (st === 'recognizing' && hintEl) hintEl.textContent = '正在识别你说的话...';
          else if (st === 'listening' && hintEl && label) hintEl.textContent = label + '（再点球体结束）';
        },
        onInterim: (t) => {
          if (hintEl && t) hintEl.textContent = `“${t}”`;
        },
        onResult: (finalText) => {
          resetVisual('点击球体可继续语音对话');
          askRealAiTurn(finalText);
        },
        onError: (_code, msg) => {
          resetVisual(msg || '未听清语音，请再试或下方输入');
          if (typeof window.showToast === 'function' && msg) {
            window.showToast(msg, 2200);
          }
        }
      });
      const started = await inPageRecorder.start();
      if (!started) {
        resetVisual('麦克风不可用，请点击右下角输入框打字提问');
      }
      return;
    }

    // 兜底 Web Speech API（若 ai-client.js 尚未加载完成）
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!IS_FILE_PROTOCOL && SpeechRec && !webSpeechBroken && !micDeniedThisSession) {
      let settled = false;
      try {
        const rec = new SpeechRec();
        rec.lang = 'zh-CN';
        rec.interimResults = true;
        rec.continuous = false;
        let lastText = '';
        rec.onresult = (ev) => {
          let t = '';
          for (let i = ev.resultIndex; i < ev.results.length; i++) t += ev.results[i][0].transcript;
          if (t) {
            lastText = t;
            if (hintEl) hintEl.textContent = `“${t}”`;
          }
          if (ev.results[0] && ev.results[0].isFinal && !settled) {
            settled = true;
            resetVisual();
            askRealAiTurn(t);
          }
        };
        rec.onerror = () => {
          if (!settled) {
            settled = true;
            resetVisual('未检测到清晰语音，请在下方输入文字提问');
          }
        };
        rec.onend = () => {
          if (!settled) {
            settled = true;
            resetVisual();
            if (lastText) askRealAiTurn(lastText);
          }
        };
        rec.start();
        return;
      } catch (e) {}
    }

    resetVisual('当前为离线预览，请在下方输入问题或通过启动脚本打开');
  }

  let speakFallbackTimer = null;

  function speakText(text, msgId) {
    clearTimeout(speakFallbackTimer);
    state.speakingMsgId = msgId;
    const stageEl = document.getElementById('ai-fs-orb-stage');
    const fsOrbEl = document.getElementById('fsOrb');
    const bubbleTextEl = document.getElementById('ai-fs-orb-bubble-text');
    if (bubbleTextEl) {
      const clean = (text || '').trim();
      bubbleTextEl.textContent = clean.length > 26 ? clean.slice(0, 26) + '…' : (clean || '正在语音回答中...');
    }
    if (stageEl) stageEl.classList.add('speaking');
    if (fsOrbEl) fsOrbEl.classList.add('speaking-active');
    refreshChatStream(false, false);

    const stopSpeakingVisual = () => {
      clearTimeout(speakFallbackTimer);
      state.speakingMsgId = null;
      if (stageEl) stageEl.classList.remove('speaking');
      if (fsOrbEl) fsOrbEl.classList.remove('speaking-active');
      refreshChatStream(false, false);
    };

    const estimatedMs = Math.min(9500, Math.max(2200, ((text || '').length) * 190));

    if (window.TeacherVoice) {
      window.TeacherVoice.speak(text, {
        onEnd: stopSpeakingVisual
      });
      speakFallbackTimer = setTimeout(stopSpeakingVisual, estimatedMs + 2000);
      return;
    }

    if (!('speechSynthesis' in window)) {
      speakFallbackTimer = setTimeout(stopSpeakingVisual, estimatedMs);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-CN';
      utter.rate = 1.05;
      utter.pitch = 1.15;
      const voices = window.speechSynthesis.getVoices();
      const zhVoice = voices.find(v => v.lang && v.lang.startsWith('zh') && (v.name.includes('Xiaoxiao') || v.name.includes('晓晓') || v.name.includes('Xiaoyi') || v.name.includes('Natural')))
        || voices.find(v => v.lang && v.lang.startsWith('zh'));
      if (zhVoice) utter.voice = zhVoice;

      utter.onend = stopSpeakingVisual;
      utter.onerror = stopSpeakingVisual;
      window.speechSynthesis.speak(utter);
      speakFallbackTimer = setTimeout(stopSpeakingVisual, estimatedMs + 1200);
    } catch (e) {
      speakFallbackTimer = setTimeout(stopSpeakingVisual, estimatedMs);
    }
  }

  // 进入页面即自动开启语音唤醒监听（说“你好，萌兔”触发；file:// 下同一标签页切页/刷新不重复弹窗）
  function tryAutoArmWakeGuard() {
    if (document.body && document.body.getAttribute('data-standalone-ai') === 'true') return;
    if (hasAskedFileMicInTab()) {
      state.wakeGuardEnabled = false;
      updateDockOrbState();
      return;
    }
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'microphone' }).then((res) => {
        if (res.state === 'denied') {
          state.wakeGuardEnabled = false;
          state.wakeGuardState = 'denied';
          updateDockOrbState();
        } else {
          enablePassiveWakeGuard();
        }
      }).catch(() => {
        enablePassiveWakeGuard();
      });
    } else {
      enablePassiveWakeGuard();
    }
  }

  window.TabletAIAssistant = {
    openWakeBar: (src, text) => openWakeBar(src || 'api', text),
    closeWakeBar,
    triggerVoiceWake: triggerVoiceWakeSimulation,
    enableVoiceWake: () => enablePassiveWakeGuard(),
    disableVoiceWake: disablePassiveWakeGuard,
    enterFullscreen: finishSpeakingAndEnterFullscreen,
    closeFullscreen: closeFullscreenPage
  };

  // 若通过 file:// 打开且本地 8766 服务正在运行，自动跳转至 http://localhost:8766（使浏览器永久记住麦克风权限，只弹窗一次）
  async function tryRedirectToLocalOrigin() {
    if (window.location.protocol !== 'file:') return false;
    const rawPath = decodeURIComponent(window.location.pathname || '');
    const match = rawPath.match(/\/(首页|数学|宠物|AI对话|AI老师)\/index\.html$/);
    if (!match) return false;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 240);
      const resp = await fetch('http://127.0.0.1:8766/api/health', { signal: ctrl.signal });
      clearTimeout(timer);
      if (resp && resp.ok) {
        const target = 'http://localhost:8766/' + encodeURI(match[1]) + '/index.html' + (window.location.search || '');
        window.location.replace(target);
        return true;
      }
    } catch (e) {}
    return false;
  }

  async function init() {
    if (await tryRedirectToLocalOrigin()) return;
    injectStyles();
    mountDOM();
    updateDockOrbState();
    tryAutoArmWakeGuard();

    const params = new URLSearchParams(window.location.search);
    if (document.body && document.body.getAttribute('data-standalone-ai') === 'true') {
      finishSpeakingAndEnterFullscreen(params.get('q') || '');
    } else if (params.get('ai') === 'wake') {
      openWakeBar('param');
    } else if (params.get('ai') === 'chat') {
      finishSpeakingAndEnterFullscreen(params.get('q') || '');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
