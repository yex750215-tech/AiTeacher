/**
 * DSE 专题与模考共享状态、语音控制器与基础工具
 */
(function (global) {
  'use strict';
  const DseUi = global.DseUi || (global.DseUi = {});
  const C = DseUi._ctx || (DseUi._ctx = {});


  const D = global.DseEngine;

  function $(id) { return document.getElementById(id); }

  function esc(str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function host() {
    return global.SpeakingHost || {};
  }

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  function fmtBand(score) {
    const n = Number(score);
    if (!Number.isFinite(n)) return '0';
    return Number.isInteger(n) ? String(n) : String(Math.round(n));
  }

  const MIC_SVG = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>';
  const SPK_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>';

  const uiState = {
    aiOnline: false,
    topicsTab: 'papers',      // 'papers' | 'partb_types'
    topicCatFilter: '全部',
    topicDiffFilter: '全部',
    partBTypeFilter: 'all',
    topicSearch: '',
    dseHistModeFilter: 'all',
    activeDseReport: null,
    dseReportReturnView: 'dse-history',

    // #view-topic-chat 训练工作台状态
    drillMode: 'partA',       // 'partA' | 'partB'
    drillPaper: null,
    drillLeftTab: 'paper',    // 'paper' | 'notes'
    drillPrepGuide: null,
    drillGroupStyle: 'balanced',
    drillCoveredBullets: [],
    drillTurns: [],
    drillActivePeer: null,
    drillBusy: false,
    drillMicActive: false,
    drillReport: null,

    // Part B 专项状态
    drillPbQuestion: null,
    drillPbAssessment: null,
    drillPbAdaptiveIdx: null,
    drillPbTimerSec: 60,
    drillPbTimerId: null,
    drillPbStartTs: 0,
    drillPbElapsed: 0,
    drillPbFollowUpAsked: false,
    drillPbBusy: false,
    drillPbTurns: [],
    drillPbReport: null,

    // #view-mock-topics / lobby / history / exam 模考状态
    mockCatFilter: '全部',
    mockYearFilter: '全部',
    mockHistFilter: 'all',
    mockReportReturnView: 'mock-lobby',
    mockSelectedPaperId: 'random',
    mockPacing: 'standard',   // 'standard' (2+4+1) | 'authentic' (10+8+1)
    mockGroupStyle: 'balanced',

    // #view-mock-exam 4 阶段实操状态
    mockStage: 'prep',        // 'prep' | 'partA' | 'partB' | 'grading'
    mockPaper: null,
    mockPrepNotes: '',
    mockTimerId: null,
    mockSecondsLeft: 120,
    mockCoveredBullets: [],
    mockPartALog: [],
    mockActivePeer: null,
    mockBusy: false,
    mockMicActive: false,
    mockPartBQuestion: null,
    mockPartBAssessment: null,
    mockPartBStartTs: 0,
    mockPartBElapsed: 0,
    mockPartBTranscript: '',
    mockPartBFollowUpAsked: false,
    mockPartBAudioClips: [],
    prosodyHighlightTimer: null
  };

  function toAudioClipMeta(rawMeta) {
    if (!rawMeta || typeof rawMeta !== 'object') return null;
    let audioUrl = rawMeta.audioUrl || '';
    if (!audioUrl && rawMeta.wavBlob && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      try { audioUrl = URL.createObjectURL(rawMeta.wavBlob); } catch (e) {}
    }
    return {
      audioUrl,
      durationMs: Number(rawMeta.durationMs || 0),
      pauseCount: Number(rawMeta.pauseCount || 0),
      totalPauseMs: Number(rawMeta.totalPauseMs || 0),
      peaks: Array.isArray(rawMeta.peaks) ? rawMeta.peaks : []
    };
  }

  function hasValidVoiceTranscript(raw) {
    const cleaned = String(raw || '')
      .replace(/[\[\(（【][^\]\)）】]{1,20}[\]\)）】]/g, '')
      .trim();
    return /[\u4e00-\u9fa5A-Za-z0-9]/.test(cleaned);
  }

  function createDrillVoiceController({ prefix, modeKey, isActiveContext, micStateKey = 'drillMicActive', maxWaitMs = 120000, isBusy, onStartListen, onCancel, onSubmit }) {
    const st = { active: false, paused: false, draft: '', retryTimer: null, token: 0 };
    const el = (suffix) => $(`${prefix}-${suffix}`);
    const clearTimer = () => {
      if (st.retryTimer) {
        clearTimeout(st.retryTimer);
        st.retryTimer = null;
      }
    };
    const isCurrentMode = typeof isActiveContext === 'function'
      ? isActiveContext
      : () => $('view-topic-chat')?.classList.contains('active') && uiState.drillMode === modeKey;

    function sync() {
      const listening = !!(st.active && !st.paused);
      const row = el('action-row');
      if (row) row.classList.toggle('recording', !!st.active);
      const orb = $(`btn-${prefix}-mic-orb`);
      if (orb) {
        orb.classList.toggle('listening', listening);
        orb.classList.toggle('paused', !listening);
      }
      const pill = el('interim-pill');
      const txtEl = el('interim-text');
      if (pill && txtEl) {
        if (st.draft) {
          txtEl.textContent = `“${st.draft}”`;
          pill.classList.add('show');
        } else {
          txtEl.textContent = '';
          pill.classList.remove('show');
        }
      }
    }

    function update(listeningActive, draftText = '', keepDockOpen = false) {
      st.draft = draftText;
      st.active = !!(listeningActive || keepDockOpen);
      uiState[micStateKey] = !!listeningActive;
      sync();
    }

    function scheduleRearm(token, delayMs = 350) {
      clearTimer();
      if (st.paused || !st.active) return;
      st.retryTimer = setTimeout(() => {
        if (!isCurrentMode() || st.token !== token || isBusy() || st.paused || !st.active) return;
        startListen(token);
      }, delayMs);
    }

    async function startListen(token) {
      if (!isCurrentMode() || st.token !== token || isBusy() || st.paused) return;
      if (typeof onStartListen === 'function') onStartListen();
      update(true, '', true);
      const started = await host().startVoiceCapture({
        continuous: false,
        maxWaitMs,
        suppressUnsupportedToast: true,
        onInterim: (txt) => {
          if (st.token !== token || !isCurrentMode()) return;
          if (hasValidVoiceTranscript(txt)) update(true, txt, true);
        },
        onResult: (txt, src, meta) => {
          if (st.token !== token || !isCurrentMode()) return;
          update(false, '', false);
          if (hasValidVoiceTranscript(txt)) {
            st.paused = true;
            onSubmit(txt, toAudioClipMeta(meta));
          } else if (!st.paused) {
            scheduleRearm(token, 320);
          }
        },
        onError: (code) => {
          if (st.token !== token || !isCurrentMode()) return;
          if (code === 'permission-denied' || code === 'unsupported') {
            update(false, '', st.active);
            return;
          }
          update(false, '', st.active);
          if (st.active && !st.paused) scheduleRearm(token, 480);
        }
      });
      if (!started && st.token === token && isCurrentMode()) {
        update(false, '', st.active);
      }
    }

    function reset(bumpToken = true) {
      clearTimer();
      if (bumpToken) st.token += 1;
      st.active = false;
      st.paused = false;
      st.draft = '';
      sync();
    }

    async function stopForEval() {
      clearTimer();
      st.token += 1;
      st.paused = true;
      if (host().stopActiveRecorder) await host().stopActiveRecorder(false);
      update(false, '', false);
    }

    function bind() {
      if ($(`btn-${prefix}-start-mic`)) {
        $(`btn-${prefix}-start-mic`).addEventListener('click', () => {
          if (isBusy()) return;
          host().stopAllAudio();
          st.active = true;
          st.paused = false;
          startListen(st.token);
        });
      }
      if ($(`btn-${prefix}-cancel-voice`)) {
        $(`btn-${prefix}-cancel-voice`).addEventListener('click', async () => {
          clearTimer();
          st.active = false;
          st.paused = true;
          await host().stopActiveRecorder(false);
          update(false, '', false);
          if (typeof onCancel === 'function') onCancel();
          host().showToast('已取消当前语音', 1400);
        });
      }
      if ($(`btn-${prefix}-mic-orb`)) {
        $(`btn-${prefix}-mic-orb`).addEventListener('click', async () => {
          if (isBusy()) return;
          const hasRec = host().hasActiveRecorder && host().hasActiveRecorder();
          if (hasRec && !st.paused) {
            if (host().isRecorderSpeaking && host().isRecorderSpeaking()) {
              await host().stopActiveRecorder(true);
              return;
            }
            st.paused = true;
            clearTimer();
            await host().stopActiveRecorder(false);
            update(false, st.draft || '', true);
          } else {
            st.paused = false;
            startListen(st.token);
          }
        });
      }
      if ($(`btn-${prefix}-voice-send`)) {
        $(`btn-${prefix}-voice-send`).addEventListener('click', async () => {
          if (isBusy()) return;
          if (host().isRecorderSpeaking && host().isRecorderSpeaking()) {
            await host().stopActiveRecorder(true);
            return;
          }
          if (hasValidVoiceTranscript(st.draft)) {
            const draft = st.draft;
            st.active = false;
            st.paused = true;
            update(false, '', false);
            onSubmit(draft);
            return;
          }
          host().showToast('请先开口说英语后再点击发送', 1800);
        });
      }
    }

    return { sync, reset, stopForEval, bind, getDraft: () => st.draft || '' };
  }

  const paVoiceCtrl = createDrillVoiceController({
    prefix: 'pa',
    modeKey: 'partA',
    maxWaitMs: 120000,
    isBusy: () => !!(uiState.drillBusy || uiState.drillReport),
    onSubmit: (txt, meta) => C.advancePartADiscussion(txt, meta)
  });

  const pbVoiceCtrl = createDrillVoiceController({
    prefix: 'pb',
    modeKey: 'partB',
    maxWaitMs: 62000,
    isBusy: () => !!uiState.drillPbBusy,
    onStartListen: () => { if (!uiState.drillPbStartTs) C.startPartBStopwatch(); },
    onCancel: () => {
      if (!uiState.drillPbTurns.length) {
        if (uiState.drillPbTimerId) {
          clearInterval(uiState.drillPbTimerId);
          uiState.drillPbTimerId = null;
        }
        uiState.drillPbStartTs = 0;
        uiState.drillPbTimerSec = 60;
        uiState.drillPbElapsed = 0;
        C.updatePartBClockUi();
      }
    },
    onSubmit: (txt, meta) => C.submitPartBDrillAnswer(txt, meta)
  });

  const mpaVoiceCtrl = createDrillVoiceController({
    prefix: 'mpa',
    micStateKey: 'mockMicActive',
    isActiveContext: () => $('view-mock-exam')?.classList.contains('active') && uiState.mockStage === 'partA',
    maxWaitMs: 120000,
    isBusy: () => !!(uiState.mockBusy || uiState.mockStage !== 'partA'),
    onSubmit: (txt, meta) => C.stepMockPartATurn(txt, meta)
  });

  const mpbVoiceCtrl = createDrillVoiceController({
    prefix: 'mpb',
    micStateKey: 'mockMicActive',
    isActiveContext: () => $('view-mock-exam')?.classList.contains('active') && uiState.mockStage === 'partB',
    maxWaitMs: 62000,
    isBusy: () => !!(uiState.mockBusy || uiState.mockStage !== 'partB'),
    onSubmit: (txt, meta) => C.finalizeMockSubmission(txt, meta)
  });

  function clearAllTimers() {
    paVoiceCtrl.reset(true);
    pbVoiceCtrl.reset(true);
    mpaVoiceCtrl.reset(true);
    mpbVoiceCtrl.reset(true);
    if (uiState.drillPbTimerId) {
      clearInterval(uiState.drillPbTimerId);
      uiState.drillPbTimerId = null;
    }
    if (uiState.mockTimerId) {
      clearInterval(uiState.mockTimerId);
      uiState.mockTimerId = null;
    }
    if (uiState.prosodyHighlightTimer) {
      clearInterval(uiState.prosodyHighlightTimer);
      uiState.prosodyHighlightTimer = null;
    }
  }

  async function syncAiBadge(badgeId) {
    uiState.aiOnline = await D.refreshAiStatus(true);
    ['topics-ai-badge', 'tc-ai-badge', 'mock-ai-badge'].forEach(id => {
      const el = $(id);
      if (!el) return;
      el.className = 'dse-ai-pill ' + (uiState.aiOnline ? 'online' : 'offline');
      el.innerHTML = uiState.aiOnline
        ? '<span class="dse-ai-dot"></span>AI 实时引擎已连接'
        : '<span class="dse-ai-dot"></span>离线全真模拟中';
    });
    if (badgeId && $(badgeId)) {
      $(badgeId).title = uiState.aiOnline
        ? '已连接本地大模型及神经网络语音服务'
        : '本地 AI 服务未开启：当前自动使用上下文全真模拟与动态量化评估';
    }
  }


  Object.assign(C, {
    D, $, esc, host, fmtTime, fmtBand, MIC_SVG, SPK_SVG,
    uiState, toAudioClipMeta, hasValidVoiceTranscript,
    paVoiceCtrl, pbVoiceCtrl, mpaVoiceCtrl, mpbVoiceCtrl,
    clearAllTimers, syncAiBadge
  });
})(window);
