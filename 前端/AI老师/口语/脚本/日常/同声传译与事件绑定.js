/**
 * 每日随口练同声传译与全局事件绑定 (前端/AI老师/口语/脚本/日常/同声传译与事件绑定.js)
 */
(function (global) {
  'use strict';
  const H = global._SpkCtx;
  const {
    E, state, $, esc, SPEAKER_ICON_SVG,
    showToast, buildAriaSvg, stopAllAudio, speakText,
    stopActiveRecorder, clearDailyAutoTimer, startVoiceCapture, showView
  } = H;

  const _NS = (H._dailyChat = H._dailyChat || {});

  const renderDailyLobby = (...a) => _NS.renderDailyLobby(...a);
  const renderDailyTopicsPicker = (...a) => _NS.renderDailyTopicsPicker(...a);
  const openDifficultyModal = (...a) => _NS.openDifficultyModal(...a);
  const hasValidVoiceTranscript = (...a) => _NS.hasValidVoiceTranscript(...a);
  const updateDailyVoiceControls = (...a) => _NS.updateDailyVoiceControls(...a);
  const startDailyAutoListening = (...a) => _NS.startDailyAutoListening(...a);
  const wakeAriaSession = (...a) => _NS.wakeAriaSession(...a);
  const sendDailyChatTurn = (...a) => _NS.sendDailyChatTurn(...a);
  const finishDailyChatAndSave = (...a) => _NS.finishDailyChatAndSave(...a);

  /* ==================== 5. 同声传译 ==================== */
  function populateInterpretSelects() {
    const optsHtml = E.INTERPRET_LANGUAGES.map(l => `<option value="${esc(l.id)}">${esc(l.label)}</option>`).join('');
    $('interp-src-lang').innerHTML = optsHtml;
    $('interp-dst-lang').innerHTML = optsHtml;
    $('interp-src-lang').value = state.interpSrc;
    $('interp-dst-lang').value = state.interpDst;
  }

  function startInterpretSession(returnView = 'daily-lobby') {
    state.interpretReturnView = returnView;
    state.interpRunning = true;
    state.interpItems = [];
    showView('daily-interpret');
    $('interp-aria-avatar').innerHTML = buildAriaSvg(240, 'active');
    populateInterpretSelects();
    updateInterpretUi();
    renderInterpretFeed();
  }

  function updateInterpretUi() {
    const btn = $('btn-interp-toggle');
    const icon = $('interp-btn-icon');
    btn.classList.toggle('active', state.interpRunning);
    icon.style.borderRadius = state.interpRunning ? '6px' : '50%';
    $('interp-btn-label').textContent = state.interpRunning ? '点击结束同声传译' : '点击开启同声传译';
    $('interp-status-text').textContent = state.interpRunning ? 'AI 伙伴正在聆听' : '同声传译已暂停';
    $('interp-foot-status').textContent = state.interpRunning ? '正在实时翻译' : '点击上方按钮或直接输入翻译';
  }

  function renderInterpretFeed() {
    const feed = $('interp-feed');
    if (!state.interpItems.length) {
      feed.innerHTML = `<div style="color:#94a3b8;font-size:21px;margin-top:24px;">说一句话或直接在下方输入，AI 伙伴将实时同声传译为 ${esc(state.interpDst)}</div>`;
      return;
    }
    feed.innerHTML = state.interpItems.map((it, idx) => `
      <div>
        <div style="font-size:22px;color:#94a3b8;margin-bottom:4px;">${esc(it.src)}</div>
        <div style="font-size:32px;font-weight:800;color:#0f172a;display:inline-flex;align-items:center;gap:12px;">
          <span>${esc(it.dst)}</span>
          <button type="button" data-interp-play="${idx}" style="border:none;background:#eff6ff;color:#2563eb;width:36px;height:36px;border-radius:50%;cursor:pointer;font-size:16px;">🔊</button>
        </div>
      </div>`).join('');
    feed.scrollTop = feed.scrollHeight;
    feed.querySelectorAll('[data-interp-play]').forEach(b => {
      b.addEventListener('click', () => {
        const it = state.interpItems[Number(b.dataset.interpPlay)];
        if (it) speakText(it.dst, state.interpDst);
      });
    });
  }

  async function runSimultaneousTranslate(rawText) {
    const clean = String(rawText || '').trim();
    if (!clean) return;
    $('interp-text-input').value = '';
    $('interp-status-text').textContent = 'AI 伙伴正在翻译...';

    const res = await E.translateSpeech({
      sourceLang: state.interpSrc,
      targetLang: state.interpDst,
      text: clean
    });
    const translated = res.translated || clean;
    state.interpItems.push({ src: clean, dst: translated });
    renderInterpretFeed();
    $('interp-status-text').textContent = state.interpRunning ? 'AI 伙伴正在聆听' : '翻译完成';
    speakText(translated, state.interpDst);
  }

  function saveInterpretAndExit() {
    if (state.interpItems.length > 0) {
      E.saveDailyHistoryItem({
        id: 'interp_' + Date.now(),
        type: 'interpret',
        typeLabel: '同声传译',
        title: state.interpItems[0].src,
        meta: `${state.interpSrc} → ${state.interpDst} · ${state.interpItems.length}段译文`,
        messages: state.interpItems.map(it => ({ role: 'interp', src: it.src, dst: it.dst }))
      });
    }
    showView(state.interpretReturnView || 'daily-lobby');
  }

  function bindDailyChatEvents() {
    // Daily lobby, difficulty modal, scenes, chat, interpret, history
    $('btn-daily-difficulty').addEventListener('click', openDifficultyModal);
    $('btn-diff-cancel').addEventListener('click', () => $('modal-daily-difficulty').classList.remove('open'));
    $('btn-diff-save').addEventListener('click', () => {
      state.dailyDifficulty = E.saveDailyDifficulty(state.dailyTempDifficulty);
      $('modal-daily-difficulty').classList.remove('open');
      const diff = E.getDifficultyMeta(state.dailyDifficulty);
      renderDailyLobby();
      showToast(`已切换口语难度：${diff.pillLabel}`, 1800);
    });
    $('modal-daily-difficulty').addEventListener('click', (e) => {
      if (e.target === $('modal-daily-difficulty')) $('modal-daily-difficulty').classList.remove('open');
    });
    $('btn-wake-aria').addEventListener('click', () => {
      state.dailyScene = 'chat';
      state.dailyActiveSceneId = null;
      wakeAriaSession();
    });
    if ($('btn-dc-start-mic')) {
      $('btn-dc-start-mic').addEventListener('click', () => {
        if (state.dailyThinking) return;
        stopAllAudio();
        state.dailyVoiceActive = true;
        state.dailyVoicePaused = false;
        startDailyAutoListening(state.dailySessionToken);
      });
    }
    if ($('btn-dc-cancel-voice')) {
      $('btn-dc-cancel-voice').addEventListener('click', async () => {
        clearDailyAutoTimer();
        state.dailyVoiceActive = false;
        state.dailyVoicePaused = true;
        await stopActiveRecorder(false);
        updateDailyVoiceControls(false, '', false);
        showToast('已取消当前语音', 1400);
      });
    }
    if ($('btn-dc-mic-orb')) {
      $('btn-dc-mic-orb').addEventListener('click', async () => {
        if (state.dailyThinking) return;
        if (state.activeRec && !state.dailyVoicePaused) {
          if (typeof state.activeRec.isSpeaking === 'function' && state.activeRec.isSpeaking()) {
            await stopActiveRecorder(true);
            return;
          }
          state.dailyVoicePaused = true;
          clearDailyAutoTimer();
          await stopActiveRecorder(false);
          updateDailyVoiceControls(false, '', true);
        } else {
          state.dailyVoicePaused = false;
          startDailyAutoListening(state.dailySessionToken);
        }
      });
    }
    if ($('btn-dc-voice-send')) {
      $('btn-dc-voice-send').addEventListener('click', async () => {
        if (state.dailyThinking) return;
        if (state.activeRec && typeof state.activeRec.isSpeaking === 'function' && state.activeRec.isSpeaking()) {
          await stopActiveRecorder(true);
          return;
        }
        if (hasValidVoiceTranscript(state.dailyVoiceDraft)) {
          const draft = state.dailyVoiceDraft;
          state.dailyVoiceActive = false;
          state.dailyVoicePaused = true;
          updateDailyVoiceControls(false, '', false);
          sendDailyChatTurn(draft, state.dailySessionToken);
          return;
        }
        showToast('请先开口说英语后再点击发送', 1800);
      });
    }
    $('btn-back-from-chat').addEventListener('click', () => finishDailyChatAndSave(false));

    // Simultaneous interpret
    $('btn-exit-interp').addEventListener('click', saveInterpretAndExit);
    $('btn-interp-toggle').addEventListener('click', async () => {
      if (state.interpRunning) {
        state.interpRunning = false;
        await stopActiveRecorder(true);
        updateInterpretUi();
      } else {
        state.interpRunning = true;
        updateInterpretUi();
        await startVoiceCapture({
          onResult: (txt) => runSimultaneousTranslate(txt),
          onError: () => {}
        });
      }
    });
    $('btn-swap-langs').addEventListener('click', () => {
      const tmp = state.interpSrc;
      state.interpSrc = state.interpDst;
      state.interpDst = tmp;
      populateInterpretSelects();
    });
    $('interp-src-lang').addEventListener('change', (e) => { state.interpSrc = e.target.value; });
    $('interp-dst-lang').addEventListener('change', (e) => { state.interpDst = e.target.value; });
    $('btn-interp-send').addEventListener('click', () => runSimultaneousTranslate($('interp-text-input').value));
    $('interp-text-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') runSimultaneousTranslate($('interp-text-input').value);
    });
  }

  global.DailyChatUi = {
    init: bindDailyChatEvents,
    renderDailyLobby,
    renderDailyTopicsPicker,
    startInterpretSession
  };

  Object.assign(_NS, { populateInterpretSelects, startInterpretSession, updateInterpretUi, renderInterpretFeed, runSimultaneousTranslate, saveInterpretAndExit, bindDailyChatEvents });
})(window);
