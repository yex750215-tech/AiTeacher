/**
 * 作业批改 - 底部语音提问条与语音识别控制 (前端/AI老师/作业批改/脚本/语音举手提问.js)
 */
(function (global) {
  'use strict';
  const H = (global.__HwCtx = global.__HwCtx || {});

  function setVoiceDockMode(mode) {
    const nextMode = mode === 'text' ? 'text' : 'voice';
    H.state.voiceDockMode = nextMode;
    const dock = H.$('bottom-voice-dock');
    const voiceRow = H.$('bottom-voice-row');
    const textRow = H.$('bottom-text-row');
    const textInput = H.$('voice-dock-text-input');
    if (dock) dock.classList.toggle('text-mode', nextMode === 'text');
    if (voiceRow) voiceRow.style.display = nextMode === 'voice' ? 'flex' : 'none';
    if (textRow) textRow.style.display = nextMode === 'text' ? 'flex' : 'none';

    if (nextMode === 'text') {
      stopVoiceRec(false);
      if (textInput) {
        if (!textInput.value.trim() && H.state.voiceDockText) {
          textInput.value = H.state.voiceDockText;
        }
        setTimeout(() => textInput.focus(), 40);
      }
      return;
    }

    if (H.state.voiceDockOpen && (window.AiBridge || (H.SpeechRec && !H.IS_FILE_PROTOCOL))) {
      startOrToggleSpeechRec(null, H.$('btn-voice-mic'), (msg) => {
        if (msg && msg.indexOf('未听清') !== -1) H.showToast(msg, 1800);
      }, {
        onInterimResult: (partial) => {
          H.state.voiceDockText = partial;
        },
        onFinalResult: (finalText) => {
          H.state.voiceDockText = finalText;
          if (H.state.voiceDockOpen && H.state.voiceDockMode !== 'text' && finalText) {
            setTimeout(() => {
              if (!H.state.voiceDockOpen || H.state.voiceDockMode === 'text') return;
              closeVoiceDock();
              H.sendQuestionToChat(finalText);
            }, 180);
          }
        }
      });
    }
  }

  function openVoiceDock(mode) {
    const startMode = mode === 'text' ? 'text' : 'voice';
    H.state.voiceDockOpen = true;
    H.state.voiceDockText = '';
    const textInput = H.$('voice-dock-text-input');
    if (textInput) textInput.value = '';
    H.$('bottom-default-actions').style.display = 'none';
    H.$('right-bottom-bar').classList.add('voice-open');
    H.$('bottom-voice-dock').classList.add('active');

    // 保持圆圈头像露在提问条上方
    const av = H.$('companion-teacher-avatar');
    if (av && !H.state.companionActive) {
      const cs = window.getComputedStyle ? window.getComputedStyle(av) : null;
      const curBottom = parseFloat(av.style.bottom) || (cs ? parseFloat(cs.bottom) : 118) || 118;
      if (curBottom < 194) {
        H.savedAvatarBottomBeforeVoice = curBottom;
        av.style.bottom = '194px';
      } else {
        H.savedAvatarBottomBeforeVoice = null;
      }
    }

    setVoiceDockMode(startMode);
  }

  function submitVoiceDockText() {
    const textInput = H.$('voice-dock-text-input');
    if (!textInput) return;
    const val = String(textInput.value || '').trim();
    if (!val) {
      H.showToast('请输入你想问老师的问题', 1500);
      textInput.focus();
      return;
    }
    textInput.value = '';
    closeVoiceDock();
    H.sendQuestionToChat(val);
  }

  function closeVoiceDock() {
    H.state.voiceDockOpen = false;
    H.state.voiceDockMode = 'voice';
    H.state.voiceDockText = '';
    stopVoiceRec(false);
    const textInput = H.$('voice-dock-text-input');
    if (textInput) textInput.value = '';
    const dock = H.$('bottom-voice-dock');
    if (dock) {
      dock.classList.remove('active');
      dock.classList.remove('text-mode');
    }
    if (H.$('bottom-voice-row')) H.$('bottom-voice-row').style.display = 'flex';
    if (H.$('bottom-text-row')) H.$('bottom-text-row').style.display = 'none';
    H.$('right-bottom-bar').classList.remove('voice-open');
    H.$('bottom-default-actions').style.display = 'flex';

    const av = H.$('companion-teacher-avatar');
    if (av && H.savedAvatarBottomBeforeVoice !== null) {
      av.style.bottom = H.savedAvatarBottomBeforeVoice + 'px';
      H.savedAvatarBottomBeforeVoice = null;
    }
  }

  async function startOrToggleSpeechRec(targetInputEl, waveBtnEl, onStatus, extraOpts) {
    const opts = extraOpts || {};
    if (H.state.activeRec) {
      await stopVoiceRec(true);
      return;
    }

    if (window.AiBridge && typeof window.AiBridge.createRecorder === 'function') {
      const rec = window.AiBridge.createRecorder({
        continuous: false,
        silenceMs: 1650,
        maxDurationMs: 15000,
        onStateChange: (st, label) => {
          if (waveBtnEl) {
            waveBtnEl.classList.toggle('paused', st !== 'listening' && st !== 'starting');
          }
          if (onStatus && label) onStatus(label);
        },
        onInterim: (partial) => {
          if (targetInputEl) targetInputEl.value = partial;
          if (typeof opts.onInterimResult === 'function') opts.onInterimResult(partial);
          if (onStatus) onStatus('正在听你说...');
        },
        onResult: (finalText) => {
          H.state.activeRec = null;
          if (waveBtnEl) waveBtnEl.classList.add('paused');
          if (targetInputEl) targetInputEl.value = finalText;
          if (onStatus) onStatus('已收音识别：' + finalText.slice(0, 14));
          if (typeof opts.onFinalResult === 'function') {
            opts.onFinalResult(finalText);
          }
        },
        onError: (code, msg) => {
          H.state.activeRec = null;
          if (waveBtnEl) waveBtnEl.classList.add('paused');
          if (code === 'permission-denied' || code === 'unsupported') {
            H.showToast(msg, 2200);
          } else if (onStatus && msg) {
            onStatus(msg);
          }
        }
      });
      H.state.activeRec = rec;
      const started = await rec.start();
      if (!started && H.state.activeRec === rec) {
        H.state.activeRec = null;
      }
      return;
    }

    if (!H.SpeechRec || H.IS_FILE_PROTOCOL) {
      H.showToast('请通过【双击启动平板首页.bat】打开，即可启用真实麦克风收音', 2200);
      return;
    }
    try {
      const rec = new H.SpeechRec();
      rec.lang = 'zh-CN';
      rec.interimResults = true;
      rec.onresult = (ev) => {
        let text = '';
        for (let i = 0; i < ev.results.length; i++) {
          text += ev.results[i][0].transcript;
        }
        if (targetInputEl) targetInputEl.value = text;
        if (typeof opts.onInterimResult === 'function') opts.onInterimResult(text);
        const lastRes = ev.results[ev.results.length - 1];
        if (lastRes && lastRes.isFinal && typeof opts.onFinalResult === 'function') {
          opts.onFinalResult(text.trim());
        }
      };
      rec.onerror = () => {
        stopVoiceRec(false);
        if (onStatus) onStatus('语音识别不可用，请直接键盘输入');
      };
      rec.onend = () => {
        H.state.activeRec = null;
        if (waveBtnEl) waveBtnEl.classList.add('paused');
      };
      H.state.activeRec = rec;
      if (waveBtnEl) waveBtnEl.classList.remove('paused');
      rec.start();
    } catch (e) {
      H.showToast('语音识别启动失败，请直接输入文字');
    }
  }

  async function stopVoiceRec(commit) {
    if (H.state.activeRec) {
      const rec = H.state.activeRec;
      H.state.activeRec = null;
      try {
        if (typeof rec.stop === 'function') {
          await rec.stop({ commit: Boolean(commit) });
        }
      } catch (e) {}
    }
  }


  Object.assign(H, {
    openVoiceDock,
    setVoiceDockMode,
    submitVoiceDockText,
    closeVoiceDock,
    startOrToggleSpeechRec,
    stopVoiceRec
  });
})(window);
