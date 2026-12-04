/**
 * 威学100 AI 对话事件绑定与灵动球状态同步 (前端/公共/AI对话/脚本/事件与状态绑定.js)
 */
(function (global) {
  'use strict';
  const ctx = (global.__AiDialogCtx = global.__AiDialogCtx || {});
  const openWakeBar = (...a) => ctx.openWakeBar(...a);
  const closeWakeBar = (...a) => ctx.closeWakeBar(...a);
  const stopListening = (...a) => ctx.stopListening(...a);
  const clearWakeInactivityTimers = (...a) => ctx.clearWakeInactivityTimers(...a);
  const enablePassiveWakeGuard = (...a) => ctx.enablePassiveWakeGuard(...a);
  const disablePassiveWakeGuard = (...a) => ctx.disablePassiveWakeGuard(...a);
  const triggerVoiceWakeSimulation = (...a) => ctx.triggerVoiceWakeSimulation(...a);
  const bindOneShotGestureArm = (...a) => ctx.bindOneShotGestureArm(...a);

  function bindEvents() {
    // 1. 绑定图1 左下角底座球：增强动效 + 点击直接进入全屏 AI助教 对话页
    const dockOrbBtns = document.querySelectorAll(ctx.DOCK_ORB_SELECTOR);

    dockOrbBtns.forEach((btn, idx) => {
      btn.classList.add('ai-dock-orb-enhanced');
      btn.innerHTML = ctx.renderFig1OrbMarkup('dockOrb_' + idx, { listening: false, lookRight: false });
      btn.title = '进入 AI助教 对话';
      btn.setAttribute('aria-label', '进入 AI助教 对话');

      btn.removeAttribute('onclick');
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        ctx.finishSpeakingAndEnterFullscreen('');
      });
    });

    // 2. 图2 快捷词条点击 -> 使用事件委托支持按年级动态刷新，带微交互与高亮后进入 AI助教（按文字发送样式）
    const wakeCapsule = document.getElementById('ai-wake-capsule');
    if (wakeCapsule) {
      wakeCapsule.addEventListener('click', (e) => {
        const pill = e.target.closest('.ai-wake-pill');
        if (!pill) return;
        e.stopPropagation();
        pill.classList.add('selected');
        const promptText = pill.getAttribute('data-prompt') || '';
        ctx.finishSpeakingAndEnterFullscreen(promptText, { inputType: 'text' });
      });
    }

    // 4. 图2 声波指示器 & 觉醒球点击 -> 完成说话进入 AI助教
    const finishBtn = document.getElementById('ai-wake-finish-btn');
    if (finishBtn) {
      finishBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        ctx.finishSpeakingAndEnterFullscreen(ctx.state.spokenText, { inputType: 'voice' });
      });
    }
    const wakeOrb = document.getElementById('ai-wake-orb');
    if (wakeOrb) {
      wakeOrb.addEventListener('click', (e) => {
        e.stopPropagation();
        ctx.finishSpeakingAndEnterFullscreen(ctx.state.spokenText, { inputType: 'voice' });
      });
    }

    // 5. 点击屏幕上方空白处收起图2
    const viewport = document.getElementById('viewport-container');
    if (viewport) {
      viewport.addEventListener('click', (e) => {
        if (ctx.state.mode === 'wakebar') {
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
        ctx.closeFullscreenPage();
      });
    }

    const histBtn = document.getElementById('ai-fs-history-btn');
    if (histBtn) {
      histBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        ctx.toggleHistoryDrawer();
      });
    }
    const newChatBtn = document.getElementById('ai-fs-new-chat-btn');
    if (newChatBtn) {
      newChatBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        ctx.startNewDialogSession();
      });
    }
    const autoSpeakBtn = document.getElementById('ai-fs-auto-speak-btn');
    if (autoSpeakBtn) {
      autoSpeakBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (typeof ctx.toggleAutoSpeak === 'function') {
          ctx.toggleAutoSpeak();
        }
      });
    }
    const hdClose = document.getElementById('ai-fs-hd-close');
    if (hdClose) {
      hdClose.addEventListener('click', (e) => {
        e.stopPropagation();
        ctx.toggleHistoryDrawer(false);
      });
    }
    const hdSearch = document.getElementById('ai-fs-hd-search');
    if (hdSearch) {
      hdSearch.addEventListener('input', (e) => {
        ctx.rt.historySearchQuery = e.target.value || '';
        ctx.renderHistoryDrawer();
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
          if (typeof ctx.openDeleteSessionConfirm === 'function') {
            ctx.openDeleteSessionConfirm(id);
          }
          return;
        }
        const card = e.target.closest('[data-hd-session]');
        if (card) {
          ctx.loadDialogSession(card.getAttribute('data-hd-session'));
        }
      });
    }
    const hdClear = document.getElementById('ai-fs-hd-clear');
    if (hdClear) {
      hdClear.addEventListener('click', (e) => {
        e.stopPropagation();
        if (typeof ctx.openClearHistoryConfirm === 'function') {
          ctx.openClearHistoryConfirm();
        }
      });
    }
    const confirmModal = document.getElementById('ai-fs-confirm-modal');
    const confirmCancel = document.getElementById('ai-fs-confirm-cancel');
    const confirmOk = document.getElementById('ai-fs-confirm-ok');
    if (confirmModal) {
      confirmModal.addEventListener('click', (e) => {
        e.stopPropagation();
        if (e.target === confirmModal && typeof ctx.closeHistoryConfirmModal === 'function') {
          ctx.closeHistoryConfirmModal();
        }
      });
    }
    if (confirmCancel) {
      confirmCancel.addEventListener('click', (e) => {
        e.stopPropagation();
        if (typeof ctx.closeHistoryConfirmModal === 'function') {
          ctx.closeHistoryConfirmModal();
        }
      });
    }
    if (confirmOk) {
      confirmOk.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = ctx.rt.pendingConfirmAction;
        if (typeof ctx.closeHistoryConfirmModal === 'function') {
          ctx.closeHistoryConfirmModal();
        }
        if (typeof action === 'function') action();
      });
    }
    const fsPageEl = document.getElementById('ai-fullscreen-page');
    if (fsPageEl) {
      fsPageEl.addEventListener('click', (e) => {
        if (ctx.rt.confirmModalOpen) return;
        if (!ctx.rt.historyDrawerOpen) return;
        const drawer = document.getElementById('ai-fs-history-drawer');
        if (
          drawer &&
          !drawer.contains(e.target) &&
          (!histBtn || !histBtn.contains(e.target)) &&
          (!confirmModal || !confirmModal.contains(e.target))
        ) {
          ctx.toggleHistoryDrawer(false);
        }
      });
    }

    // 7. 对话流事件委托（点赞、点踩、朗读、点击语音气泡重播）
    const chatStream = document.getElementById('ai-fs-chat-stream');
    if (chatStream) {
      chatStream.addEventListener('click', (e) => {
        const actionBtn = e.target.closest('.ai-fs-action-btn');
        if (actionBtn) {
          const action = actionBtn.getAttribute('data-action');
          const id = actionBtn.getAttribute('data-id');
          const msg = ctx.state.messages.find(m => m.id === id);
          if (!msg) return;

          if (action === 'like') {
            msg.liked = !msg.liked;
            if (msg.liked) msg.disliked = false;
            ctx.refreshChatStream(false, false);
          } else if (action === 'dislike') {
            msg.disliked = !msg.disliked;
            if (msg.disliked) msg.liked = false;
            ctx.refreshChatStream(false, false);
          } else if (action === 'speak') {
            if (ctx.state.speakingMsgId === msg.id) {
              if (typeof ctx.stopSpeaking === 'function') ctx.stopSpeaking();
            } else {
              ctx.speakText(msg.aiText, msg.id);
            }
          }
          return;
        }

        const voiceBubble = e.target.closest('.ai-fs-voice-bubble');
        if (voiceBubble) {
          const turnId = voiceBubble.getAttribute('data-turn-id');
          const msg = ctx.state.messages.find(m => m.id === turnId);
          const wasPlaying = voiceBubble.classList.contains('playing');
          document.querySelectorAll('.ai-fs-voice-bubble.playing').forEach(el => el.classList.remove('playing'));
          if (ctx.rt.voiceAudioEl) {
            try {
              ctx.rt.voiceAudioEl.pause();
              ctx.rt.voiceAudioEl.currentTime = 0;
            } catch (err) {}
            ctx.rt.voiceAudioEl = null;
          }
          clearTimeout(voiceBubble._playTimer);
          if (wasPlaying) return;
          voiceBubble.classList.add('playing');
          if (msg && msg._audioUrl) {
            try {
              const audio = new Audio(msg._audioUrl);
              ctx.rt.voiceAudioEl = audio;
              const stopAnim = () => {
                voiceBubble.classList.remove('playing');
                if (ctx.rt.voiceAudioEl === audio) ctx.rt.voiceAudioEl = null;
              };
              audio.onended = stopAnim;
              audio.onerror = stopAnim;
              audio.play().catch(stopAnim);
              return;
            } catch (err) {}
          }
          const durMs = Math.min(4500, Math.max(1200, ((msg && msg.durationSec) || 2) * 700));
          voiceBubble._playTimer = setTimeout(() => voiceBubble.classList.remove('playing'), durMs);
        }
      });
    }

    // 8. 全屏页左下角 AI助教 点击 -> 继续语音提问
    const fsOrbStage = document.getElementById('ai-fs-orb-stage');
    if (fsOrbStage) {
      fsOrbStage.addEventListener('click', () => {
        ctx.triggerInPageFollowupVoice();
      });
    }

    // 8.5 全屏页底部提问框（支持文字输入 + 语音输入按钮）
    const fsTextInput = document.getElementById('ai-fs-text-input');
    const fsMicBtn = document.getElementById('ai-fs-mic-btn');
    const fsSendBtn = document.getElementById('ai-fs-send-btn');

    const cancelListeningForText = () => {
      if (ctx.rt.inPageRecorder) {
        try { ctx.rt.inPageRecorder.stop({ commit: false }); } catch (e) {}
        ctx.rt.inPageRecorder = null;
      }
      if (ctx.rt.inPageSpeechRec) {
        try {
          ctx.rt.inPageSpeechRec.onresult = null;
          ctx.rt.inPageSpeechRec.onerror = null;
          ctx.rt.inPageSpeechRec.onend = null;
          ctx.rt.inPageSpeechRec.abort();
        } catch (e) {}
        ctx.rt.inPageSpeechRec = null;
      }
      ctx.state.inPageListening = false;
      if (typeof ctx.setInputBarVoiceState === 'function') ctx.setInputBarVoiceState(false);
      const stageEl = document.getElementById('ai-fs-orb-stage');
      const fsOrbEl = document.getElementById('fsOrb');
      const hintEl = document.getElementById('ai-fs-orb-hint');
      if (stageEl) stageEl.classList.remove('listening');
      if (fsOrbEl) fsOrbEl.classList.remove('listening', 'speaking-active');
      if (hintEl) hintEl.textContent = '点击 AI助教 可继续语音对话';
    };

    const submitFsInput = () => {
      if (!fsTextInput) return;
      const val = (fsTextInput.value || '').trim();
      if (!val) return;
      fsTextInput.value = '';
      cancelListeningForText();
      ctx.askRealAiTurn(val, null, { inputType: 'text' });
    };
    if (fsMicBtn) {
      fsMicBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        ctx.triggerInPageFollowupVoice();
      });
    }
    if (fsSendBtn) fsSendBtn.addEventListener('click', submitFsInput);
    if (fsTextInput) {
      fsTextInput.addEventListener('input', () => {
        if (ctx.state.inPageListening && (fsTextInput.value || '').trim()) {
          cancelListeningForText();
        }
      });
      fsTextInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          submitFsInput();
        }
      });
    }

    // 9. 键盘快捷键：ESC 优先关闭确认弹窗/侧边栏/全屏页；V 触发语音唤醒，wakebar 下回车/空格完成说话
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (ctx.rt.confirmModalOpen && typeof ctx.closeHistoryConfirmModal === 'function') {
          ctx.closeHistoryConfirmModal();
        } else if (ctx.rt.historyDrawerOpen && typeof ctx.toggleHistoryDrawer === 'function') {
          ctx.toggleHistoryDrawer(false);
        } else if (ctx.state.mode === 'fullscreen') {
          ctx.closeFullscreenPage();
        } else if (ctx.state.mode === 'wakebar') {
          closeWakeBar();
        }
        return;
      }
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if ((e.key === 'v' || e.key === 'V') && ctx.state.mode === 'idle') {
        e.preventDefault();
        triggerVoiceWakeSimulation();
      } else if ((e.key === 'Enter' || e.key === ' ') && ctx.state.mode === 'wakebar') {
        e.preventDefault();
        ctx.finishSpeakingAndEnterFullscreen(ctx.state.spokenText, { inputType: 'voice' });
      }
    });

    // 10. 档案年级切换同步（同标签页回退 pageshow 或跨标签页 storage 变动）
    window.addEventListener('pageshow', () => {
      if (typeof ctx.syncStudyContextChanges === 'function') ctx.syncStudyContextChanges();
    });
    window.addEventListener('storage', (e) => {
      if (e && e.key === 'weixue_user_profile_v1' && typeof ctx.syncStudyContextChanges === 'function') {
        ctx.syncStudyContextChanges();
      } else if (e && e.key === ctx.AI_AUTO_SPEAK_KEY && typeof ctx.loadAutoSpeakPref === 'function') {
        ctx.state.autoSpeak = ctx.loadAutoSpeakPref();
        if (typeof ctx.updateAutoSpeakUI === 'function') ctx.updateAutoSpeakUI();
      }
    });
  }

  function updateDockOrbState() {
    const dockOrbs = document.querySelectorAll('.ai-dock-orb-enhanced');
    dockOrbs.forEach(el => {
      if (ctx.state.wakeGuardEnabled) {
        el.classList.add('wake-armed');
      } else {
        el.classList.remove('wake-armed');
      }
    });
  }



  ctx.bindEvents = bindEvents;
  ctx.updateDockOrbState = updateDockOrbState;
})(window);
