/**
 * 作文助手全局宿主上下文：共享状态、工具函数、Toast 提示、语音播报与视图路由
 */
(function (global) {
  'use strict';

  const state = {
    currentView: 'camera',
    subject: 'chinese',          // 'chinese' | 'english'
    activeGrade: '',             // 同步个人中心的考试年级阶段（小一~中六）
    essayPrompt: '',             // 可选：用户补充的本次作文题目或写作要求
    camMode: 'sample',           // 'sample' | 'webcam' | 'upload'
    camRotation: 0,
    webcamStream: null,
    capturedPages: [],           // [{ cameraDataUrl, pageDataUrl }]
    sampleTemplate: null,        // 当前示例模板对象
    activeCameraPageIdx: 0,      // 取景页当前预览页码
    uploadedDataUrl: '',
    pendingAnalysisPromise: null,
    pendingAnalysisImageUrl: '',
    essay: null,                 // 当前批改页数据对象
    activeEssayPageIdx: 0,       // 批改结果左侧稿纸当前页码
    activeTab: 'full',           // 'full' | 'sentence'
    activeSentenceIdx: 0,
    polishData: null,
    polishStyle: '考场升格',
    activeHighlightId: 1,
    activeSpeechKind: '',        // '' | 'review' | 'polish' | 'sentence'
    historyDateFilter: 'all'     // 'all' | 'today' | 'yesterday' | 'week' | 'earlier'
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getActiveGrade() {
    return state.activeGrade || (global.StudyProfile ? global.StudyProfile.getUserProfile().grade : '中六');
  }

  function getSampleForCurrentSubject() {
    return state.subject === 'english'
      ? global.EssayEngine.generateSampleEnglishEssay(state.activeGrade)
      : global.EssayEngine.generateSampleChineseEssay(state.activeGrade);
  }

  function cycleDseGrade(currentGrade) {
    const dseLevels = global.StudyProfile
      ? global.StudyProfile.getGradesForSystem('香港DSE考试体系')
      : ['小一', '小二', '小三', '小四', '小五', '小六', '中一', '中二', '中三', '中四', '中五', '中六'];
    const curIdx = dseLevels.indexOf(currentGrade);
    const next = dseLevels[(curIdx + 1) % dseLevels.length];
    state.activeGrade = next;
    if (global.StudyProfile) global.StudyProfile.saveUserProfile({ grade: next });
    return next;
  }

  /* ==================== 提示浮条 ==================== */
  let toastTimer = null;
  function showToast(text, duration = 2200) {
    const el = $('dark-center-toast');
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), duration);
  }

  function hideToast() {
    clearTimeout(toastTimer);
    const el = $('dark-center-toast');
    if (el) el.classList.remove('show');
  }

  /* ==================== 微软晓晓 / Jenny Neural 语音播报 ==================== */
  function updateSpeakButtonsUi() {
    const revBtn = $('btn-review-listen');
    const revLbl = $('review-listen-label');
    const playingRev = state.activeSpeechKind === 'review';
    if (revBtn) {
      revBtn.classList.toggle('playing', playingRev);
      revBtn.title = playingRev ? '停止播报' : '收听名师总评';
      revBtn.setAttribute('aria-label', playingRev ? '停止播报' : '收听名师总评');
    }
    if (revLbl) {
      revLbl.textContent = playingRev ? '停止' : '收听';
    }
    const polBtn = $('btn-polish-speak');
    if (polBtn) {
      polBtn.classList.toggle('playing', state.activeSpeechKind === 'polish');
    }
    const sentBtn = $('btn-sent-speak');
    if (sentBtn) {
      const playingSent = state.activeSpeechKind === 'sentence';
      sentBtn.classList.toggle('playing', playingSent);
      sentBtn.title = playingSent ? '停止朗读' : '朗读润色后句子';
    }
  }

  function stopSpeak() {
    state.activeSpeechKind = '';
    updateSpeakButtonsUi();
    if (global.TeacherVoice) {
      global.TeacherVoice.stop();
      return;
    }
    try {
      if ('speechSynthesis' in global) global.speechSynthesis.cancel();
    } catch (e) {}
  }

  function speakText(text, kind, opts = {}) {
    const clean = String(text || '').trim();
    if (!clean) return;
    const isSame = state.activeSpeechKind && state.activeSpeechKind === kind;
    stopSpeak();
    if (isSame) return;

    state.activeSpeechKind = kind || 'general';
    updateSpeakButtonsUi();

    const finish = () => {
      if (state.activeSpeechKind === kind) {
        state.activeSpeechKind = '';
        updateSpeakButtonsUi();
      }
      if (typeof opts.onEnd === 'function') opts.onEnd();
    };

    const isEn = state.essay && state.essay.subject === 'english' && /^[A-Za-z0-9\s.,!?'"-]+$/.test(clean);
    if (global.TeacherVoice) {
      global.TeacherVoice.speak(clean, {
        voice: opts.voice || (isEn ? 'en-US-JennyNeural' : 'zh-CN-XiaoxiaoNeural'),
        rate: opts.rate || 0.98,
        onEnd: finish
      });
      return;
    }
    setTimeout(finish, 1800);
  }

  /* ==================== 视图切换 ==================== */
  function showView(key) {
    state.currentView = key;
    ['camera', 'loading', 'result', 'polish', 'history'].forEach(k => {
      const node = $('view-' + k);
      if (node) node.classList.toggle('active', k === key);
    });
    if (key !== 'polish') {
      const drawer = $('polish-drawer-backdrop');
      if (drawer) drawer.classList.remove('open');
    }
    if (key !== 'result' && key !== 'polish') {
      stopSpeak();
    }
  }

  global._EssayCtx = {
    state,
    $,
    escHtml,
    getActiveGrade,
    getSampleForCurrentSubject,
    cycleDseGrade,
    showToast,
    hideToast,
    stopSpeak,
    updateSpeakButtonsUi,
    speakText,
    showView
  };
})(window);
