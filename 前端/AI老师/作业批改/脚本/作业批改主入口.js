/**
 * 作业批改 - 批改记录页面、全局事件绑定与初始化入口 (AI老师/作业批改/脚本/作业批改主入口.js)
 */
(function (global) {
  'use strict';
  const H = (global.__HwCtx = global.__HwCtx || {});

  /* ==================== 历史批改记录整页 & 视频播放器弹窗 ==================== */

  function getHistoryThumbUrl(sampleId) {
    const key = sampleId === 'sample_trig' ? 'sample_trig' : 'sample_arithmetic';
    if (!H.thumbCache[key]) {
      const s = key === 'sample_trig'
        ? window.HomeworkEngine.generateSampleTrig()
        : window.HomeworkEngine.generateSampleArithmetic();
      H.thumbCache[key] = s.pageDataUrl;
    }
    return H.thumbCache[key];
  }

  function openHistoryView(options = {}) {
    if (options && options.returnView) {
      H.state.historyReturnView = options.returnView;
    } else if (!H.state.historyReturnView) {
      H.state.historyReturnView = 'camera';
    }
    const backBtn = H.$('btn-history-back');
    if (backBtn) {
      backBtn.title = H.state.historyReturnView === '1v1-class' ? '返回讲解' : '返回拍照';
    }

    const items = window.HomeworkEngine.loadHistory();
    const groups = new Map();
    items.forEach(item => {
      const g = item.dateGroup || '今天';
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(item);
    });

    const body = H.$('history-page-body');
    const itemsById = new Map();
    const resolveSourceClass = (label) => {
      const s = String(label || '');
      if (/语音/.test(s)) return 'is-voice';
      if (/推荐/.test(s)) return 'is-rec';
      if (/拍|图/.test(s)) return 'is-photo';
      return 'is-manual';
    };

    let html = '';
    groups.forEach((list, groupTitle) => {
      html += `<div class="history-group-title">${H.escapeHtml(groupTitle)}</div><div class="history-card-grid">`;
      html += list.map((item, idx) => {
        const key = String(item.id || `${groupTitle}_${idx}`);
        itemsById.set(key, item);
        const isTextQa = item.entryType === 'text'
          || (!item.thumbDataUrl && !item.sampleId)
          || (item.isFreeQa && !item.thumbDataUrl);
        if (isTextQa) {
          const sourceText = item.sourceLabel || (item.isImageQa ? '拍照提问' : '手动输入');
          const questionPreview = item.questionText || item.title || '在线答疑题目';
          const footMeta = item.questionType || '1对1在线答疑';
          return `
            <div class="history-record-item" data-history-id="${H.escapeHtml(key)}" data-sample="${H.escapeHtml(item.sampleId || '')}">
              <div class="history-record-card is-text-qa">
                <div class="history-text-head">
                  <span class="history-source-tag ${resolveSourceClass(sourceText)}">${H.escapeHtml(sourceText)}</span>
                </div>
                <div class="history-text-sheet">
                  <div class="history-text-question">${H.escapeHtml(questionPreview)}</div>
                </div>
                <div class="history-text-foot">
                  <span class="history-text-meta">${H.escapeHtml(footMeta)}</span>
                  <span class="history-text-action">继续讲解 ›</span>
                </div>
                <span class="history-subject-badge">${H.escapeHtml(item.subject || '数')}</span>
              </div>
              <div class="history-record-time">${H.escapeHtml(item.time)}</div>
            </div>
          `;
        }
        const thumbSrc = item.thumbDataUrl ? item.thumbDataUrl : getHistoryThumbUrl(item.sampleId);
        return `
          <div class="history-record-item" data-history-id="${H.escapeHtml(key)}" data-sample="${H.escapeHtml(item.sampleId || 'sample_arithmetic')}">
            <div class="history-record-card">
              <img class="history-record-thumb" src="${thumbSrc}" alt="${H.escapeHtml(item.title)}" />
              <span class="history-subject-badge">${H.escapeHtml(item.subject || '数')}</span>
            </div>
            <div class="history-record-time">${H.escapeHtml(item.time)}</div>
          </div>
        `;
      }).join('');
      html += '</div>';
    });
    body.innerHTML = html;

    body.querySelectorAll('.history-record-item').forEach(el => {
      el.addEventListener('click', () => {
        const item = itemsById.get(el.dataset.historyId);
        const isFreeEntry = Boolean(
          item && (item.isFreeQa || item.entryType === 'text' || (!item.sampleId && (item.questionText || item.title)))
        );
        if (isFreeEntry) {
          if (item.isImageQa && item.thumbDataUrl && typeof H.startV1FreeQuestionFromImage === 'function') {
            H.startV1FreeQuestionFromImage(item.thumbDataUrl, {
              questionText: item.questionText || item.title || '',
              questionType: item.questionType || '',
              studentAnswer: item.studentAnswer || '',
              correctAnswer: item.correctAnswer || '',
              analysis: item.analysis || '',
              subject: item.subjectFull || item.subject || '',
              skipHistorySave: true,
              returnView: 'history'
            });
            return;
          }
          if (typeof H.startV1FreeQuestionFromText === 'function') {
            H.startV1FreeQuestionFromText(item.questionText || item.title || '', {
              subject: item.subjectFull || item.subject || '',
              questionType: item.questionType || '',
              sourceLabel: item.sourceLabel || '手动输入',
              skipHistorySave: true,
              returnView: 'history'
            });
            return;
          }
        }
        const sid = el.dataset.sample === 'sample_trig' ? 'sample_trig' : 'sample_arithmetic';
        H.loadCameraSample(sid);
        H.enterResultView({ skipHistorySave: true, returnView: 'history' });
      });
    });

    H.showView('history');
  }


  /* ==================== 返回 AI 老师首页 ==================== */
  function navigateBackHome() {
    H.stopSpeak();
    H.stopWebcam();
    if (typeof H.stopV1CameraStream === 'function') H.stopV1CameraStream();
    const vp = H.$('viewport-container');
    if (vp) vp.classList.add('page-leaving');
    setTimeout(() => {
      const fromTutor = new URLSearchParams(window.location.search).get('from') === 'tutor';
      window.location.href = fromTutor ? '../一对一辅导/index.html' : '../index.html';
    }, 160);
  }

  /* ==================== 悬浮头像自由拖动 & 始终自动吸右 ==================== */
  function makeRightEdgeDraggableAvatar(avatarEl, { defaultRight = 20, minBottom = 108, maxBottom = 1060, onClick }) {
    if (!avatarEl) return;
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let startRight = defaultRight;
    let startBottom = parseFloat(avatarEl.style.bottom) || minBottom;
    let suppressClick = false;

    function getScale() {
      const vp = H.$('viewport-container');
      if (!vp) return { sx: 1, sy: 1 };
      const rect = vp.getBoundingClientRect();
      return {
        sx: rect.width ? rect.width / 2000 : 1,
        sy: rect.height ? rect.height / 1200 : 1
      };
    }

    avatarEl.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      const cs = window.getComputedStyle ? window.getComputedStyle(avatarEl) : null;
      startRight = parseFloat(avatarEl.style.right) || (cs ? parseFloat(cs.right) : 0) || defaultRight;
      startBottom = parseFloat(avatarEl.style.bottom) || (cs ? parseFloat(cs.bottom) : 0) || minBottom;
      if (avatarEl.setPointerCapture) {
        try { avatarEl.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
      if (!moved && dist > 6) {
        moved = true;
        avatarEl.classList.add('dragging');
        avatarEl.style.transition = 'none';
      }
      if (!moved) return;

      const { sx, sy } = getScale();
      const dx = (e.clientX - startX) / sx;
      const dy = (e.clientY - startY) / sy;
      const nextRight = Math.max(8, Math.min(1910, startRight - dx));
      const nextBottom = Math.max(minBottom, Math.min(maxBottom, startBottom - dy));
      avatarEl.style.right = Math.round(nextRight) + 'px';
      avatarEl.style.bottom = Math.round(nextBottom) + 'px';
    });

    function finishDrag() {
      if (!dragging) return;
      dragging = false;
      if (moved) {
        suppressClick = true;
        avatarEl.classList.remove('dragging');
        avatarEl.style.transition = '';
        void avatarEl.offsetWidth;
        // 松手后始终自动吸附到右侧边缘，同时保留当前拖拽后的纵坐标
        avatarEl.style.right = defaultRight + 'px';
        setTimeout(() => { suppressClick = false; }, 60);
      }
    }

    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    avatarEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (suppressClick) return;
      if (typeof onClick === 'function') onClick(e);
    });
  }

  /* ==================== 事件绑定与初始化 ==================== */
  function bindEvents() {
    window.addEventListener('resize', () => {
      H.updateScale();
      if (H.state.currentView === 'result') H.fitResultPaperWrap();
      if (H.state.circleMode) H.resizeCircleCanvas();
    });

    // 拍题区与批改记录页
    H.$('btn-cam-back').addEventListener('click', () => {
      if (H.state.cameraReturnView === '1v1-class') {
        if (typeof H.stopWebcam === 'function') H.stopWebcam();
        H.state.cameraReturnView = 'home';
        H.$('btn-cam-back').title = '返回 AI 老师';
        if (H.state.v1AwaitQuestion && typeof H.renderV1RecommendationCards === 'function') {
          H.renderV1RecommendationCards({ reset: true });
        }
        H.showView('1v1-class');
        return;
      }
      navigateBackHome();
    });
    if (H.$('btn-hw-sample')) {
      H.$('btn-hw-sample').addEventListener('click', () => H.openHomeworkSampleModal());
    }
    if (H.$('btn-hw-sample-close')) {
      H.$('btn-hw-sample-close').addEventListener('click', () => H.closeHomeworkSampleModal());
    }
    if (H.$('hw-sample-preview-modal')) {
      H.$('hw-sample-preview-modal').addEventListener('click', (e) => {
        if (e.target === H.$('hw-sample-preview-modal')) H.closeHomeworkSampleModal();
      });
    }
    if (H.$('btn-hw-sample-try')) {
      H.$('btn-hw-sample-try').addEventListener('click', () => {
        const sid = H.state.modalSampleId || 'sample_arithmetic';
        H.closeHomeworkSampleModal();
        H.loadCameraSample(sid);
        H.triggerShutterAndGrade();
      });
    }
    H.$('btn-open-history').addEventListener('click', () => openHistoryView({ returnView: 'camera' }));
    if (H.$('btn-v1-open-history')) {
      H.$('btn-v1-open-history').addEventListener('click', () => {
        if (H.state.v1State === 'explaining' && typeof H.toggleV1LecturePause === 'function') {
          H.toggleV1LecturePause();
        }
        H.stopSpeak();
        if (typeof H.stopVoiceRec === 'function') H.stopVoiceRec(false);
        if (typeof H.clearV1ListenTimers === 'function') H.clearV1ListenTimers();
        openHistoryView({ returnView: '1v1-class' });
      });
    }
    H.$('btn-history-back').addEventListener('click', () => {
      H.showView(H.state.historyReturnView || 'camera');
    });
    makeRightEdgeDraggableAvatar(H.$('history-teacher-avatar'), {
      defaultRight: 24,
      minBottom: 90,
      maxBottom: 1060,
      onClick: () => H.showToast('点击任意一条批改记录即可查看原题解答与精讲', 1800)
    });
    H.$('btn-cam-shutter').addEventListener('click', () => H.triggerShutterAndGrade());
    H.$('btn-toggle-webcam').addEventListener('click', () => H.toggleWebcam());
    const uploadBtn = H.$('btn-upload-homework');
    const uploadInput = H.$('homework-upload-input');
    if (uploadBtn && uploadInput) {
      uploadBtn.addEventListener('click', () => {
        uploadInput.value = '';
        uploadInput.click();
      });
      uploadInput.addEventListener('change', (e) => {
        const file = e.target && e.target.files && e.target.files[0];
        if (file) H.handleUploadedHomeworkFile(file);
      });
    }
    document.querySelectorAll('.cam-chip[data-sample]').forEach(btn => {
      btn.addEventListener('click', () => H.loadCameraSample(btn.dataset.sample));
    });

    // 结果页头部与工具
    H.$('btn-result-back').addEventListener('click', () => {
      H.exitCompanionMode();
      if (H.state.resultReturnView === 'history') {
        openHistoryView();
      } else {
        H.showView('camera');
      }
    });
    H.$('btn-retake').addEventListener('click', () => {
      H.exitCompanionMode();
      H.showView('camera');
    });
    H.$('companion-exit-pill').addEventListener('click', () => H.exitCompanionMode());

    // 错题本 & 反馈菜单
    H.$('btn-wrongbook-toggle').addEventListener('click', () => {
      const q = H.getActiveQuestion();
      if (!q) return;
      q.inWrongBook = !q.inWrongBook;
      H.renderQuestionDetail();
      H.showToast(q.inWrongBook ? '已加入错题本，便于期末复习巩固' : '已移出错题本', 1600);
    });

    H.$('btn-feedback-menu').addEventListener('click', (e) => {
      e.stopPropagation();
      H.$('feedback-dropdown').classList.toggle('open');
    });
    document.addEventListener('click', () => H.closeFeedbackDropdown());
    H.$('feedback-dropdown').addEventListener('click', (e) => e.stopPropagation());
    document.querySelectorAll('.feedback-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const fb = btn.dataset.fb;
        H.closeFeedbackDropdown();
        if (fb === 'adjust') {
          H.openAdjustModal();
        } else {
          H.showToast('感谢您的反馈！我们会认真核查并优化，让学习体验更准确', 2500);
        }
      });
    });

    // 批改与解析满意度评价（满意直接切换；不满意弹窗选择原因）
    const satLikeBtn = H.$('btn-sat-like');
    if (satLikeBtn) {
      satLikeBtn.addEventListener('click', () => {
        const q = H.getActiveQuestion();
        if (!q) return;
        q.satisfactionVote = q.satisfactionVote === 'like' ? null : 'like';
        if (q.satisfactionVote === 'like') {
          q.dislikeReasons = [];
          q.dislikeNote = '';
        }
        if (typeof H.renderSatisfactionBar === 'function') H.renderSatisfactionBar(q);
        if (typeof H.reportSatisfactionFeedback === 'function') H.reportSatisfactionFeedback(q);
        if (q.satisfactionVote === 'like') {
          H.showToast('感谢认可，我会继续加油讲解！', 1600);
        }
      });
    }
    const satDislikeBtn = H.$('btn-sat-dislike');
    if (satDislikeBtn) {
      satDislikeBtn.addEventListener('click', () => {
        if (typeof H.openDislikeReasonModal === 'function') {
          H.openDislikeReasonModal();
        }
      });
    }

    // 不满意原因选择弹窗交互
    const dislikeModal = H.$('dislike-reason-modal');
    if (dislikeModal) {
      dislikeModal.addEventListener('click', (e) => {
        if (e.target === dislikeModal && typeof H.closeDislikeReasonModal === 'function') {
          H.closeDislikeReasonModal();
        }
      });
    }
    if (H.$('btn-dislike-close')) {
      H.$('btn-dislike-close').addEventListener('click', () => H.closeDislikeReasonModal());
    }
    if (H.$('btn-dislike-cancel')) {
      H.$('btn-dislike-cancel').addEventListener('click', () => H.closeDislikeReasonModal());
    }
    if (H.$('btn-dislike-submit')) {
      H.$('btn-dislike-submit').addEventListener('click', () => H.submitDislikeReason());
    }
    if (H.$('dislike-reason-grid')) {
      H.$('dislike-reason-grid').addEventListener('click', (e) => {
        const chip = e.target && e.target.closest ? e.target.closest('.dislike-reason-chip') : null;
        if (chip && typeof H.toggleDislikeReason === 'function') {
          H.toggleDislikeReason(chip.dataset.reason);
        }
      });
    }
    if (H.$('dislike-extra-input')) {
      H.$('dislike-extra-input').addEventListener('input', () => {
        if (typeof H.syncDislikeModalUi === 'function') H.syncDislikeModalUi();
      });
    }

    H.$('btn-adjust-cancel').addEventListener('click', () => H.$('adjust-result-modal').classList.remove('open'));
    H.$('btn-adjust-confirm').addEventListener('click', () => H.confirmAdjustResult());

    // 回到顶部与静音
    const scrollBody = H.$('right-scroll-body');
    scrollBody.addEventListener('scroll', () => {
      H.$('btn-scroll-top').classList.toggle('visible', scrollBody.scrollTop > 180);
    });
    H.$('btn-scroll-top').addEventListener('click', () => {
      scrollBody.scrollTo({ top: 0, behavior: 'smooth' });
    });

    const toggleMute = () => {
      H.state.isMuted = !H.state.isMuted;
      if (H.state.isMuted) H.stopSpeak();
      H.$('btn-chat-mute').style.opacity = H.state.isMuted ? '0.45' : '1';
      H.$('btn-v1-mute').style.opacity = H.state.isMuted ? '0.45' : '1';
      H.showToast(H.state.isMuted ? '已静音 AI 老师语音朗读' : '已开启 AI 老师语音朗读', 1400);
    };
    H.$('btn-chat-mute').addEventListener('click', toggleMute);
    H.$('btn-v1-mute').addEventListener('click', toggleMute);

    // 底部向老师提问（支持语音提问与键盘打字提问自由切换）
    H.$('btn-open-voice-ask').addEventListener('click', () => H.openVoiceDock('voice'));
    if (H.$('btn-open-text-ask')) {
      H.$('btn-open-text-ask').addEventListener('click', (e) => {
        e.stopPropagation();
        H.openVoiceDock('text');
      });
    }
    if (H.$('btn-dock-to-text')) {
      H.$('btn-dock-to-text').addEventListener('click', () => H.setVoiceDockMode('text'));
    }
    if (H.$('btn-dock-to-voice')) {
      H.$('btn-dock-to-voice').addEventListener('click', () => H.setVoiceDockMode('voice'));
    }
    if (H.$('btn-dock-text-cancel')) {
      H.$('btn-dock-text-cancel').addEventListener('click', () => H.closeVoiceDock());
    }
    if (H.$('btn-dock-text-send')) {
      H.$('btn-dock-text-send').addEventListener('click', () => H.submitVoiceDockText());
    }
    if (H.$('voice-dock-text-input')) {
      H.$('voice-dock-text-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          H.submitVoiceDockText();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          H.closeVoiceDock();
        }
      });
    }
    H.$('btn-voice-cancel').addEventListener('click', () => H.closeVoiceDock());
    H.$('btn-voice-mic').addEventListener('click', () => {
      H.startOrToggleSpeechRec(null, H.$('btn-voice-mic'), (msg) => {
        if (msg && msg.indexOf('未听清') !== -1) H.showToast(msg, 1800);
      }, {
        onInterimResult: (partial) => { H.state.voiceDockText = partial; },
        onFinalResult: (finalText) => {
          H.state.voiceDockText = finalText;
          if (H.state.voiceDockOpen && finalText) {
            setTimeout(() => {
              if (!H.state.voiceDockOpen) return;
              H.closeVoiceDock();
              H.sendQuestionToChat(finalText);
            }, 180);
          }
        }
      });
    });
    const submitVoiceQuestion = async () => {
      const q = H.getActiveQuestion();
      if (!H.state.voiceDockText.trim() && H.state.activeRec) {
        H.showToast('正在识别刚才说的话...', 1200);
        await H.stopVoiceRec(true);
      }
      const raw = (H.state.voiceDockText || '').trim();
      const val = raw || (q && q.id === 'q1' ? '老师这道题怎么做?' : `老师，${(q && q.label) || '这道题'}可以帮我讲讲思路吗？`);
      H.closeVoiceDock();
      H.sendQuestionToChat(val);
    };
    H.$('btn-voice-send').addEventListener('click', submitVoiceQuestion);

    // 圆圈头像支持自由拖动并始终吸右，轻点则进入伴学（同时底部开启“收音中，点击可提交”）
    makeRightEdgeDraggableAvatar(H.$('companion-teacher-avatar'), {
      defaultRight: 20,
      minBottom: 108,
      maxBottom: 1040,
      onClick: () => H.enterCompanionMode()
    });
    H.$('companion-teacher-standing').addEventListener('click', (e) => {
      e.stopPropagation();
      H.exitCompanionMode();
    });
    H.$('btn-comp-bottom-submit').addEventListener('click', (e) => {
      e.stopPropagation();
      H.submitCompanionBottomVoice();
    });

    // 举手 & 圈问
    H.$('btn-hand-raise').addEventListener('click', (e) => {
      e.stopPropagation();
      H.toggleHandRaiseMode();
    });
    H.$('btn-collapse-board').addEventListener('click', () => {
      H.state.handRaiseBoardOpen = false;
      H.state.hrSessionToken++;
      H.stopCompanionListening();
      H.stopSpeak();
      H.$('handraise-chalkboard').classList.remove('open');
      H.$('btn-reopen-board').style.display = 'inline-flex';
    });
    H.$('btn-reopen-board').addEventListener('click', () => {
      H.state.handRaiseBoardOpen = true;
      H.$('btn-reopen-board').style.display = 'none';
      H.$('handraise-chalkboard').classList.add('open');
    });

    H.$('btn-circle-ask').addEventListener('click', (e) => {
      e.stopPropagation();
      H.toggleCircleMode();
    });
    H.$('btn-cancel-circle').addEventListener('click', () => H.toggleCircleMode(true));

    // 1对1 深度讲解 / 极速讲解 课堂（过渡页全屏点击可立即进入课堂）
    H.$('btn-enter-1v1').addEventListener('click', () => H.enter1V1Explain());
    H.$('view-1v1-intro').addEventListener('click', () => H.startV1Classroom());
    const exitV1 = () => {
      H.state.v1SessionToken++;
      H.state.v1InitPromise = null;
      H.state.v1SpeechBuffer = '';
      H.state.v1Paused = false;
      H.state.v1HoldingTalk = false;
      H.state.v1SegmentCursor = null;
      H.state.v1FastQuickChips = [];
      H.state.v1LecturePlayback = null;
      H.state.v1QuestionQueue = [];
      H.state.v1ExplainedIds = [];
      if (typeof H.syncMultiQuestionBarUi === 'function') H.syncMultiQuestionBarUi();
      if (typeof H.hideV1QuizCard === 'function') H.hideV1QuizCard();
      if (typeof H.hideV1CheckpointBar === 'function') H.hideV1CheckpointBar();
      if (typeof H.hideV1FastQuickBar === 'function') H.hideV1FastQuickBar();
      if (typeof H.closeV1TranscriptModal === 'function') H.closeV1TranscriptModal();
      if (typeof H.setV1InputMode === 'function') H.setV1InputMode('voice');
      H.clearV1Timers();
      H.stopSpeak();
      H.stopVoiceRec(false);
      if (H.state.v1ReturnView === 'history') {
        H.state.v1ReturnView = H.state.v1DirectEntry ? 'home' : 'result';
        H.showView('history');
      } else if (H.state.v1ReturnView === 'result') {
        H.showView('result');
      } else if (H.state.v1DirectEntry) {
        navigateBackHome();
      } else {
        H.showView('result');
      }
    };
    H.$('btn-v1-exit').addEventListener('click', exitV1);

    // 深度讲解 / 极速讲解 模式切换 & 问新题 / 空黑板传图与打字快捷入口
    ['btn-v1-mode-deep', 'btn-v1-mode-fast'].forEach((btnId) => {
      const btn = H.$(btnId);
      if (!btn) return;
      btn.addEventListener('click', () => {
        if (typeof H.switchV1ExplainMode === 'function') {
          H.switchV1ExplainMode(btn.dataset.v1Mode);
        }
      });
    });

    if (H.$('btn-v1-new-qa')) {
      H.$('btn-v1-new-qa').addEventListener('click', () => {
        if (typeof H.enterV1BlankQaMode === 'function') H.enterV1BlankQaMode();
      });
    }
    if (H.$('chalk-multi-q-pills')) {
      H.$('chalk-multi-q-pills').addEventListener('click', (e) => {
        const pill = e.target && e.target.closest ? e.target.closest('.chalk-multi-q-pill') : null;
        if (pill && pill.dataset && pill.dataset.qid && typeof H.switchV1QueueQuestion === 'function') {
          H.switchV1QueueQuestion(pill.dataset.qid);
        }
      });
    }
    if (H.$('btn-v1-next-wrong')) {
      H.$('btn-v1-next-wrong').addEventListener('click', () => {
        if (typeof H.advanceToNextV1QueueQuestion === 'function') {
          H.advanceToNextV1QueueQuestion();
        }
      });
    }
    if (H.$('btn-v1-focus-input')) {
      H.$('btn-v1-focus-input').addEventListener('click', () => {
        if (typeof H.setV1InputMode === 'function') H.setV1InputMode('text');
      });
    }
    if (H.$('btn-v1-refresh-recs')) {
      H.$('btn-v1-refresh-recs').addEventListener('click', () => {
        if (typeof H.renderV1RecommendationCards === 'function') {
          H.renderV1RecommendationCards({ nextBatch: true });
        }
      });
    }
    if (H.$('chalk-rec-track')) {
      H.$('chalk-rec-track').addEventListener('click', (e) => {
        const card = e.target && e.target.closest ? e.target.closest('.chalk-rec-card') : null;
        if (card && typeof H.startV1FreeQuestionFromText === 'function') {
          H.startV1FreeQuestionFromText(card.dataset.recQuestion, {
            questionType: card.dataset.recQtype || '',
            subject: card.dataset.recSubject || '',
            sourceLabel: '智能推荐'
          });
        }
      });
    }
    if (typeof H.bindV1CameraEvents === 'function') {
      H.bindV1CameraEvents();
    }
    const v1QaUploadBtn = H.$('btn-v1-upload-question');
    if (v1QaUploadBtn) {
      v1QaUploadBtn.addEventListener('click', () => {
        if (H.state.v1State === 'explaining' && typeof H.toggleV1LecturePause === 'function') {
          H.toggleV1LecturePause();
        }
        H.stopSpeak();
        if (typeof H.stopVoiceRec === 'function') H.stopVoiceRec(false);
        if (typeof H.clearV1ListenTimers === 'function') H.clearV1ListenTimers();
        H.state.cameraReturnView = '1v1-class';
        if (H.$('btn-cam-back')) H.$('btn-cam-back').title = '返回讲解';
        if (!H.state.sample && typeof H.loadCameraSample === 'function') {
          H.loadCameraSample('sample_arithmetic');
        }
        H.showView('camera');
      });
    }

    // 图2底部交互栏：按住说话 / 键盘输入 / 暂停与继续
    const holdTalkBtn = H.$('btn-v1-hold-talk');
    if (holdTalkBtn) {
      holdTalkBtn.addEventListener('pointerdown', (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
        if (holdTalkBtn.setPointerCapture) {
          try { holdTalkBtn.setPointerCapture(e.pointerId); } catch (_) {}
        }
        if (typeof H.startV1HoldTalk === 'function') H.startV1HoldTalk();
      });
      const finishHold = (commit) => () => {
        if (H.state.v1HoldingTalk && typeof H.endV1HoldTalk === 'function') {
          H.endV1HoldTalk(commit);
        }
      };
      holdTalkBtn.addEventListener('pointerup', finishHold(true));
      holdTalkBtn.addEventListener('pointercancel', finishHold(false));
      holdTalkBtn.addEventListener('lostpointercapture', finishHold(true));
    }

    if (H.$('btn-v1-keyboard')) {
      H.$('btn-v1-keyboard').addEventListener('click', (e) => {
        e.stopPropagation();
        if (typeof H.setV1InputMode === 'function') H.setV1InputMode('text');
      });
    }
    if (H.$('btn-v1-to-voice')) {
      H.$('btn-v1-to-voice').addEventListener('click', () => {
        if (typeof H.setV1InputMode === 'function') H.setV1InputMode('voice');
      });
    }
    if (H.$('btn-v1-text-send')) {
      H.$('btn-v1-text-send').addEventListener('click', () => {
        if (typeof H.submitV1TextInput === 'function') H.submitV1TextInput();
      });
    }
    if (H.$('v1-text-input')) {
      H.$('v1-text-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (typeof H.submitV1TextInput === 'function') H.submitV1TextInput();
        }
      });
    }
    if (H.$('btn-v1-pause')) {
      H.$('btn-v1-pause').addEventListener('click', () => {
        if (typeof H.toggleV1LecturePause === 'function') H.toggleV1LecturePause();
      });
    }

    // 阶段暂停 · 点击继续 & 这步没懂
    if (H.$('btn-v1-continue-seg')) {
      H.$('btn-v1-continue-seg').addEventListener('click', () => {
        if (typeof H.continueV1Checkpoint === 'function') H.continueV1Checkpoint();
      });
    }
    if (H.$('btn-v1-step-confused')) {
      H.$('btn-v1-step-confused').addEventListener('click', () => {
        if (typeof H.requestV1StepDetail === 'function') H.requestV1StepDetail();
      });
    }
    if (H.$('btn-v1-quiz-reopen')) {
      H.$('btn-v1-quiz-reopen').addEventListener('click', () => {
        if (typeof H.reopenV1QuizCard === 'function') H.reopenV1QuizCard();
      });
    }
    if (H.$('v1-fast-quick-bar')) {
      H.$('v1-fast-quick-bar').addEventListener('click', (e) => {
        const chip = e.target && e.target.closest ? e.target.closest('.v1-fast-quick-chip') : null;
        if (chip && chip.dataset && chip.dataset.fastChip && typeof H.triggerV1FastQuickFollowUp === 'function') {
          H.triggerV1FastQuickFollowUp(chip.dataset.fastChip);
        }
      });
    }

    // 图3老师提问选择题卡片事件（点击关闭折叠到恢复入口，不丢题）
    if (H.$('btn-v1-quiz-close')) {
      H.$('btn-v1-quiz-close').addEventListener('click', () => {
        if (typeof H.collapseV1QuizCard === 'function') H.collapseV1QuizCard();
        else if (typeof H.hideV1QuizCard === 'function') H.hideV1QuizCard();
      });
    }
    if (H.$('v1-quiz-options')) {
      H.$('v1-quiz-options').addEventListener('click', (e) => {
        const optBtn = e.target && e.target.closest ? e.target.closest('.v1-quiz-opt-btn') : null;
        if (optBtn && typeof H.selectV1QuizOption === 'function') {
          H.selectV1QuizOption(optBtn.dataset.quizOpt, optBtn);
        }
      });
    }
    if (H.$('btn-v1-quiz-unsure')) {
      H.$('btn-v1-quiz-unsure').addEventListener('click', () => {
        if (typeof H.selectV1QuizOption === 'function') {
          const btnText = String((H.$('btn-v1-quiz-unsure') && H.$('btn-v1-quiz-unsure').textContent) || '').trim() || '我不太确定';
          H.selectV1QuizOption(btnText);
        }
      });
    }

    // 图4/图5：点击单句字幕框展开全量实时字幕面板，点击「返回继续听」收起
    if (H.$('v1-subtitle-box')) {
      H.$('v1-subtitle-box').addEventListener('click', () => {
        if (typeof H.openV1TranscriptModal === 'function') H.openV1TranscriptModal();
      });
      H.$('v1-subtitle-box').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (typeof H.openV1TranscriptModal === 'function') H.openV1TranscriptModal();
        }
      });
    }
    if (H.$('btn-v1-transcript-close')) {
      H.$('btn-v1-transcript-close').addEventListener('click', () => {
        if (typeof H.closeV1TranscriptModal === 'function') H.closeV1TranscriptModal();
      });
    }

    H.$('v1-speech-bubble').addEventListener('click', () => {
      H.stopVoiceRec(false);
      if (typeof H.hideV1QuizCard === 'function') H.hideV1QuizCard();
      H.setV1TutorState('explaining');
      const replayText = H.state.v1LastLectureText || H.$('v1-subtitle-box').textContent;
      const pb = H.state.v1LecturePlayback;
      const curQ = typeof H.getV1Question === 'function' ? H.getV1Question() : null;
      const replayTrId = (pb && pb.transcriptEntryId)
        || (curQ && typeof H.getLastTeacherTranscriptId === 'function' && typeof H.getV1ExplainMode === 'function'
          ? H.getLastTeacherTranscriptId(curQ, H.getV1ExplainMode())
          : '');
      H.playSynchronizedChalkLecture({
        headerEls: [],
        pendingSteps: [],
        speechText: replayText,
        token: H.state.v1SessionToken,
        quizPayload: pb && pb.quizPayload ? pb.quizPayload : null,
        isSolved: Boolean(pb && pb.isSolved),
        transcriptEntryId: replayTrId,
        onComplete: pb && typeof pb.onComplete === 'function' ? pb.onComplete : null
      });
    });

    // 视频弹窗
    H.$('btn-open-video').addEventListener('click', () => {
      H.$('video-preview-modal').classList.add('open');
      H.updateVideoUi();
      H.startVideoPlayback();
    });
    H.$('btn-close-video').addEventListener('click', () => {
      H.stopVideoPlayback();
      H.$('video-preview-modal').classList.remove('open');
    });
    H.$('btn-video-play-toggle').addEventListener('click', () => {
      if (H.state.videoPlaying) H.stopVideoPlayback();
      else H.startVideoPlayback();
    });
    H.$('video-progress-slider').addEventListener('input', (e) => {
      H.state.videoProgress = Number(e.target.value);
      H.updateVideoUi();
    });
  }

  window.addEventListener('DOMContentLoaded', async () => {
    if (H.IS_FILE_PROTOCOL && window.AiBridge && typeof window.AiBridge.checkHealth === 'function') {
      try {
        const h = await window.AiBridge.checkHealth(true);
        if (h && h.online) {
          window.location.replace('http://localhost:8766/' + encodeURIComponent('AI老师') + '/' + encodeURIComponent('作业批改') + '/index.html' + (window.location.search || ''));
          return;
        }
      } catch (e) {}
    }
    // 预热语音列表，确保进入 1对1 过渡页时立即选用最甜美自然的中文女声
    try {
      if ('speechSynthesis' in window && window.speechSynthesis.getVoices) {
        window.speechSynthesis.getVoices();
      }
    } catch (e) {}
    H.updateScale();
    H.loadCameraSample('sample_arithmetic');
    H.setupCircleCanvasDrawing();
    bindEvents();

    const params = new URLSearchParams(window.location.search);
    if (params.get('view') === '1v1') {
      H.state.v1DirectEntry = true;
      H.state.v1ReturnView = 'home';
      H.enter1V1Explain({ skipIntro: true, blankQa: true });
    }
  });
})(window);
