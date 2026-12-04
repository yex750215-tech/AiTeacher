/**
 * 作业批改全局宿主上下文、状态管理与公共工具 (AI老师/作业批改/脚本/宿主上下文.js)
 */
(function (global) {
  'use strict';
  const H = (global.__HwCtx = global.__HwCtx || {});


  const IS_FILE_PROTOCOL = window.location.protocol === 'file:';
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;

  const state = {
    currentView: 'camera',
    resultReturnView: 'camera',
    historyReturnView: 'camera',
    cameraReturnView: 'home',
    v1ReturnView: 'home',
    currentSampleId: 'sample_arithmetic',
    sampleSessionId: '',
    currentHistoryItemId: '',
    modalSampleId: 'sample_arithmetic',
    sample: null,
    currentQuestionId: null,
    camRotation: 0,
    webcamStream: null,
    webcamActive: false,
    webcamRafId: null,
    webcamDetectTimer: null,
    detectedQuestionBoxes: [],
    detectHitStreak: 0,
    detectMissStreak: 0,
    detectCanvas: null,
    uploadedAiPromise: null,
    uploadedAiSampleId: null,
    kpExpanded: false,
    isMuted: false,
    companionActive: false,
    companionListening: false,
    companionListenMode: 'circle',
    companionRetryTimer: null,
    companionManualSubmitting: false,
    companionSpeechBuffer: '',
    pendingCircleRegion: null,
    lastCircleRegion: null,
    handRaiseBoardOpen: false,
    hrSessionToken: 0,
    hrCurrentPrompt: '',
    voiceDockOpen: false,
    voiceDockText: '',
    circleMode: false,
    chatMap: {},
    v1DirectEntry: false,
    v1AwaitQuestion: false,
    v1FreeQuestion: null,
    v1QuestionQueue: [],
    v1ExplainedIds: [],
    v1QuestionSessions: {},
    v1ExplainMode: 'deep',
    v1State: 'explaining',
    v1Paused: false,
    v1InputMode: 'voice',
    v1HoldingTalk: false,
    v1ActiveQuiz: null,
    v1QuizCollapsed: false,
    v1SegmentCursor: null,
    v1FastQuickChips: [],
    v1LecturePlayback: null,
    v1ExtraAppended: false,
    v1IntroTimer: null,
    v1StepTimers: [],
    v1IdleTimer: null,
    v1RetryTimer: null,
    v1IdleDeadline: 0,
    v1InitPromise: null,
    v1SessionToken: 0,
    v1ConvKey: '',
    v1LecturePlayId: 0,
    v1QuestionCrop: '',
    v1LastLectureText: '',
    v1SpeechBuffer: '',
    videoTimer: null,
    videoPlaying: false,
    videoProgress: 18,
    activeRec: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ==================== 响应式平板缩放 ==================== */
  function updateScale() {
    const tablet = $('tablet-device');
    if (!tablet) return;
    const scale = Math.min((window.innerWidth - 48) / 2064, (window.innerHeight - 48) / 1264);
    tablet.style.transform = `scale(${scale > 0 ? scale : 1})`;
  }

  /* ==================== 居中暗色提示条 ==================== */

  function showToast(text, duration = 2200) {
    const el = $('dark-center-toast');
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(H.toastTimer);
    H.toastTimer = setTimeout(() => el.classList.remove('show'), duration);
  }

  function hideToast() {
    clearTimeout(H.toastTimer);
    const el = $('dark-center-toast');
    if (el) el.classList.remove('show');
  }

  /* ==================== 全局微软晓晓 Neural 语音包与课堂提示音 ==================== */
  function stopSpeak() {
    if (window.TeacherVoice) {
      window.TeacherVoice.stop();
      return;
    }
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch (e) {}
  }

  function playWarmClassroomChime() {
    if (state.isMuted) return;
    if (window.TeacherVoice) {
      window.TeacherVoice.playChime();
    }
  }

  function speakText(text, options) {
    const opts = options || {};
    if (state.isMuted || !text) {
      if (typeof opts.onEnd === 'function') setTimeout(opts.onEnd, opts.mutedDelay || 1400);
      return;
    }
    if (window.TeacherVoice) {
      window.TeacherVoice.speak(text, opts);
      return;
    }
    if (typeof opts.onEnd === 'function') setTimeout(opts.onEnd, opts.mutedDelay || 1400);
  }

  /* ==================== 视图切换 ==================== */
  function showView(viewKey) {
    state.currentView = viewKey;
    const views = ['camera', 'loading', 'history', 'result', '1v1-intro', '1v1-class', '1v1-camera'];
    views.forEach(k => {
      const node = $('view-' + k);
      if (node) node.classList.toggle('active', k === viewKey);
    });
    if (viewKey !== 'result' && H.closeFeedbackDropdown) {
      H.closeFeedbackDropdown();
    }
    if (viewKey !== '1v1-intro' && state.v1IntroTimer) {
      clearTimeout(state.v1IntroTimer);
      state.v1IntroTimer = null;
    }
    if (viewKey !== '1v1-class' && H.clearV1ListenTimers) {
      H.clearV1ListenTimers();
    }
    if (viewKey !== '1v1-camera' && H.stopV1CameraStream) {
      H.stopV1CameraStream();
    }
  }


  H.IS_FILE_PROTOCOL = IS_FILE_PROTOCOL;
  H.SpeechRec = SpeechRec;
  H.state = state;
  H.toastTimer = null;
  H.savedAvatarBottomBeforeVoice = null;
  H.cachedOcrTemplates = null;
  H.thumbCache = {};
  H.$ = $;
  H.escapeHtml = escapeHtml;
  H.updateScale = updateScale;
  H.showToast = showToast;
  H.hideToast = hideToast;
  H.stopSpeak = stopSpeak;
  H.playWarmClassroomChime = playWarmClassroomChime;
  H.speakText = speakText;
  H.showView = showView;
})(window);
