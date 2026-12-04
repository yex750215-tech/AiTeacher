/**
 * 学情诊断全局宿主上下文与视图路由 (AI老师/学情诊断/脚本/宿主上下文.js)
 */
(function (global) {
  'use strict';
  const H = (global.__DiagCtx = global.__DiagCtx || {});

  const state = {
    currentView: 'camera',
    reportReturnView: 'camera',
    camMode: 'demo',             // 'demo' | 'webcam' | 'upload'
    demoKey: 'sample_weak',      // 'sample_weak' | 'sample_mastered' | 'sample_english' | 'sample_physics' | 'sample_history'
    subjectHint: '自动识别',     // '自动识别' | '语文' | '数学' | '英语' | '物理' | '化学' | '生物' | '历史' | '地理'
    camRotation: 0,
    webcamStream: null,
    capturedPages: [],           // [{ pageDataUrl, cameraDataUrl, isRealPhoto }]
    report: null,                // 当前诊断报告对象
    thinkingExpanded: false,
    historyFilter: 'all',        // 'all' | 'unfinished' | 'mastered' | '数' | '语'
    // 针对练/加练状态
    practiceKpId: '',
    practiceKpName: '',
    practiceTitle: '举一反三练习',
    practiceQuestions: [],
    practiceIdx: 0,
    practiceAnswers: {},         // { qId: 'A'|'B'|'C' }
    practiceGraded: false,
    draftOpen: false,
    // 查看作业详情状态
    detailPageIdx: 0,
    detailQIdx: 0,
    detailMethodIdx: 0,
    detailSpeaking: false,
    // AI 交互弹窗状态
    aiModalContext: '',
    aiMessages: [],
    aiRecording: false,
    aiRecorder: null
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

  /* ==================== Toast & 语音 ==================== */
  let toastTimer = null;
  function showToast(msg, duration = 2000) {
    const el = $('dark-center-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), duration);
  }

  function stopVoice() {
    state.detailSpeaking = false;
    const pill = $('detail-speaking-pill');
    if (pill) pill.classList.remove('visible');
    if (global.TeacherVoice) {
      global.TeacherVoice.stop();
      return;
    }
    try {
      if ('speechSynthesis' in global) global.speechSynthesis.cancel();
    } catch (e) {}
  }

  function speakText(text, opts = {}) {
    const clean = String(text || '').trim();
    if (!clean) return;
    stopVoice();
    if (global.TeacherVoice) {
      global.TeacherVoice.speak(clean, {
        voice: opts.voice || 'zh-CN-XiaoxiaoNeural',
        rate: opts.rate || 0.98,
        onEnd: opts.onEnd
      });
    } else if (typeof opts.onEnd === 'function') {
      setTimeout(opts.onEnd, 1500);
    }
  }

  /* ==================== 视图切换 ==================== */
  function showView(key) {
    state.currentView = key;
    ['camera', 'loading', 'report', 'practice', 'detail', 'history'].forEach(k => {
      const el = $('view-' + k);
      if (el) el.classList.toggle('active', k === key);
    });
    if (key !== 'practice' && H.closeDraftOverlay) H.closeDraftOverlay();
    if (key !== 'detail') stopVoice();
  }


  H.state = state;
  H.$ = $;
  H.escHtml = escHtml;
  H.showToast = showToast;
  H.stopVoice = stopVoice;
  H.speakText = speakText;
  H.showView = showView;
})(window);
