/**
 * 作业批改 - 批改结果主界面与题目对话交互 (AI老师/作业批改/脚本/批改结果与对话.js)
 */
(function (global) {
  'use strict';
  const H = (global.__HwCtx = global.__HwCtx || {});

  /* ==================== 2. 批改结果主界面逻辑 ==================== */
  function fitResultPaperWrap() {
    const wrap = H.$('paper-canvas-wrap');
    const img = H.$('result-page-img');
    const stage = H.$('left-paper-stage');
    if (!wrap || !img || !stage || !img.naturalWidth || !img.naturalHeight) return;
    const availW = stage.clientWidth - 64;
    const availH = stage.clientHeight - 24;
    if (availW <= 0 || availH <= 0) return;
    const scale = Math.min(availW / img.naturalWidth, availH / img.naturalHeight);
    wrap.style.width = Math.round(img.naturalWidth * scale) + 'px';
    wrap.style.height = Math.round(img.naturalHeight * scale) + 'px';
    img.style.width = '100%';
    img.style.height = '100%';
  }

  function resetResultTransientState() {
    H.state.companionActive = false;
    H.state.handRaiseBoardOpen = false;
    H.state.hrSessionToken++;
    H.state.hrCurrentPrompt = '';
    H.state.lastCircleRegion = null;
    H.state.circleMode = false;
    H.state.voiceDockOpen = false;
    H.state.chatMap = {};
    const vr = H.$('view-result');
    if (vr) vr.classList.remove('companion-mode');
    H.$('handraise-chalkboard').classList.remove('open');
    const cropThumb = H.$('hr-circle-crop');
    if (cropThumb) {
      cropThumb.classList.remove('visible');
      cropThumb.removeAttribute('src');
    }
    H.$('btn-reopen-board').style.display = 'none';
    H.$('btn-hand-raise').classList.remove('active');
    H.$('btn-circle-ask').classList.remove('active');
    H.$('circle-ask-canvas').classList.remove('active');
    H.$('circle-guide-banner').classList.remove('active');
    H.state.companionSpeechBuffer = '';
    H.closeVoiceDock();
    if (typeof H.closeDislikeReasonModal === 'function') H.closeDislikeReasonModal();
  }

  function syncCurrentHistoryRecord(customId) {
    const sample = H.state.sample;
    if (!sample || !window.HomeworkEngine || typeof window.HomeworkEngine.saveHistoryItem !== 'function') return;
    const qs = Array.isArray(sample.questions) ? sample.questions : [];
    const now = new Date();
    const hhmm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const correctCnt = qs.filter(q => q.isCorrect).length;
    const inferSub = typeof window.HomeworkEngine.inferSubjectFromFields === 'function'
      ? window.HomeworkEngine.inferSubjectFromFields
      : (() => '数学');
    const badgeMap = window.HomeworkEngine.SUBJECT_TO_BADGE || {};
    const wrongQuestions = qs.filter(q => !q.isCorrect).map((q) => ({
      id: q.id || '',
      subject: inferSub(q, sample),
      label: String(q.label || q.studentAnswer || '').trim(),
      studentAnswer: String(q.studentAnswer || '').trim(),
      correctAnswer: String(q.correctAnswer || '').trim(),
      questionType: String(q.questionType || '').trim(),
      knowledgeName: String((q.knowledgeMain && q.knowledgeMain.name) || q.knowledgeName || '').trim()
    }));
    const primarySub = (wrongQuestions[0] && wrongQuestions[0].subject)
      || (qs[0] && inferSub(qs[0], sample))
      || inferSub(null, sample)
      || '数学';
    const itemId = customId || H.state.currentHistoryItemId || ('hist_' + sample.sampleId + '_' + now.getTime());
    H.state.currentHistoryItemId = itemId;

    window.HomeworkEngine.saveHistoryItem({
      id: itemId,
      dateGroup: '今天',
      time: hhmm,
      subject: badgeMap[primarySub] || '数',
      subjectFull: primarySub,
      title: sample.title,
      total: qs.length,
      correct: correctCnt,
      wrong: qs.length - correctCnt,
      sampleId: sample.sampleId,
      wrongQuestions
    });
  }

  function enterResultView(options) {
    const opts = typeof options === 'object' && options ? options : { preserveChat: Boolean(options) };
    if (!opts.preserveChat) {
      resetResultTransientState();
      H.state.sampleSessionId = 'sess_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    }
    H.state.resultReturnView = opts.returnView || 'camera';
    const qs = H.state.sample.questions;
    const firstWrong = qs.find(q => !q.isCorrect) || qs[0];
    H.state.currentQuestionId = firstWrong ? firstWrong.id : null;

    // 写入历史记录（从批改记录点击查看时不重复写入）
    if (!opts.skipHistorySave) {
      H.state.currentHistoryItemId = '';
      syncCurrentHistoryRecord();
    }

    const resImg = H.$('result-page-img');
    resImg.onload = fitResultPaperWrap;
    resImg.src = H.state.sample.pageDataUrl;
    renderPaperOverlays();
    renderSummaryPill();
    renderQuestionDetail();
    H.showView('result');
    fitResultPaperWrap();
  }

  function getActiveQuestion() {
    if (!H.state.sample || !H.state.sample.questions.length) return null;
    return H.state.sample.questions.find(q => q.id === H.state.currentQuestionId) || H.state.sample.questions[0];
  }

  function renderSummaryPill() {
    const qs = H.state.sample.questions;
    const correctCnt = qs.filter(q => q.isCorrect).length;
    const wrongCnt = qs.length - correctCnt;
    H.$('grading-summary-pill').innerHTML = `
      <span style="display:inline-flex;align-items:center;gap:10px;font-weight:700;color:#111827;">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
          <polyline points="22 4 12 14.01 9 11.01"></polyline>
        </svg>
        <span>批改完成！</span>
      </span>
      <span style="color:#334155;">作答 <b style="color:#2563eb;">${qs.length}</b> 道题，正确 <b style="color:#16a34a;">${correctCnt}</b> 道题，错误(半对) <b style="color:#ef4444;">${wrongCnt}</b> 道题</span>
    `;
  }

  function renderPaperOverlays() {
    const boxLayer = H.$('question-overlays');
    boxLayer.innerHTML = '';
    const qs = H.state.sample.questions;

    qs.forEach(q => {
      const div = document.createElement('div');
      const isActive = q.id === H.state.currentQuestionId;
      div.className = `q-hotspot ${isActive ? 'active' : ''} ${q.isCorrect ? 'correct' : 'wrong'}`;
      div.style.left = (q.box.x * 100) + '%';
      div.style.top = (q.box.y * 100) + '%';
      div.style.width = (q.box.w * 100) + '%';
      div.style.height = (q.box.h * 100) + '%';

      if (!q.isCorrect) {
        div.innerHTML = `
          <svg class="q-red-oval-svg" viewBox="0 0 200 70" preserveAspectRatio="none">
            <ellipse cx="100" cy="35" rx="96" ry="31" fill="none" stroke="#ff3b3f" stroke-width="3.2" stroke-dasharray="${isActive ? '0' : '6 3'}" transform="rotate(-1.2 100 35)"/>
          </svg>
          <div class="q-status-tag ${isActive ? 'explaining' : 'view-analysis'}">
            ${isActive ? '<span class="eq-bars"><span></span><span></span><span></span></span>讲解中' : '看解析'}
          </div>
        `;
      } else {
        div.innerHTML = `
          <div class="q-check-badge">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <path d="M5 17L12.5 24L27 8" stroke="#16a34a" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          ${isActive ? '<div class="q-status-tag explaining"><span class="eq-bars"><span></span><span></span><span></span></span>讲解中</div>' : ''}
        `;
      }

      div.addEventListener('click', () => {
        if (H.state.circleMode) return;
        selectQuestion(q.id);
      });
      boxLayer.appendChild(div);
    });
  }

  function selectQuestion(qId) {
    H.state.currentQuestionId = qId;
    renderPaperOverlays();
    renderQuestionDetail();
    if (H.state.handRaiseBoardOpen) H.renderHandRaiseBoard();
  }

  function renderQuestionDetail() {
    const q = getActiveQuestion();
    if (!q) return;

    // 1. 状态徽章 & 错题本按钮
    const statusPill = H.$('q-status-pill');
    const sadFaceSvg = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10.5" fill="#FBBF24"/><circle cx="9" cy="10" r="1.4" fill="#78350F"/><circle cx="15" cy="10" r="1.4" fill="#78350F"/><path d="M8.5 16C9.5 14.4 14.5 14.4 15.5 16" stroke="#78350F" stroke-width="1.8" stroke-linecap="round"/></svg>`;
    const smileFaceSvg = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10.5" fill="#4ADE80"/><circle cx="9" cy="10" r="1.4" fill="#14532D"/><circle cx="15" cy="10" r="1.4" fill="#14532D"/><path d="M8.5 14.5C9.5 16.2 14.5 16.2 15.5 14.5" stroke="#14532D" stroke-width="1.8" stroke-linecap="round"/></svg>`;
    const statusLabel = q.isCorrect
      ? '答对了'
      : (q.isUnparsed ? '待识别' : (q.hasStudentAnswer === false ? '待作答' : '答错了'));
    statusPill.innerHTML = `${q.isCorrect ? smileFaceSvg : sadFaceSvg}<span>${statusLabel}</span>`;
    statusPill.className = 'status-pill-text ' + (q.isCorrect ? 'correct' : 'wrong');

    const wbBtn = H.$('btn-wrongbook-toggle');
    if (q.isCorrect || q.isUnparsed) {
      wbBtn.style.display = 'none';
    } else {
      wbBtn.style.display = 'inline-flex';
      wbBtn.classList.toggle('muted-added', Boolean(q.inWrongBook));
      H.$('wrongbook-label').textContent = q.inWrongBook ? '已加入错题本' : '+ 加入错题本';
    }

    // 2. 作答、解析、参考答案
    H.$('recog-answer-box').textContent = q.studentAnswer || (q.label && !/^题目\s*\d+$/.test(q.label) ? q.label : '未检测到手写答案');
    H.$('analysis-body').innerHTML = q.analysisHtml || '';
    H.$('ref-answer-box').textContent = q.correctAnswer || '暂未解析出标准答案（请检查本地 AI 登录或点击 1对1 讲解）';

    // 4. 相似题视频讲解卡片
    const vidWrap = H.$('video-section-wrap');
    if (q.videoDuration) {
      vidWrap.style.display = 'block';
      H.$('video-duration-tag').textContent = q.videoDuration;
      H.$('video-thumb-text').textContent = q.videoQuestionText || q.label;
      H.$('video-board-question').textContent = q.videoQuestionText || q.label;
    } else {
      vidWrap.style.display = 'none';
    }

    // 5. 猜你可能想问（由 AI 按具体题目实时生成）
    const chipsBox = H.$('suggest-chips-box');
    const renderSuggestChips = (list) => {
      chipsBox.innerHTML = (Array.isArray(list) ? list : []).slice(0, 2).map(txt => `
        <button type="button" class="suggest-chip-btn" data-query="${H.escapeHtml(txt)}">${H.escapeHtml(txt)}</button>
      `).join('');
      chipsBox.querySelectorAll('.suggest-chip-btn').forEach(btn => {
        btn.addEventListener('click', () => sendQuestionToChat(btn.dataset.query));
      });
    };

    if (q._aiSuggested && Array.isArray(q.suggestedQuestions) && q.suggestedQuestions.length) {
      renderSuggestChips(q.suggestedQuestions);
    } else {
      chipsBox.innerHTML = '<span style="font-size:17px;color:#94a3b8;padding:6px 2px;">AI老师正在生成针对这道题的提问提示...</span>';
      if (window.HomeworkEngine && typeof window.HomeworkEngine.generateSuggestedQuestions === 'function') {
        window.HomeworkEngine.generateSuggestedQuestions(q).then((list) => {
          const active = getActiveQuestion();
          if (!active || active.id !== q.id) return;
          renderSuggestChips(list);
        });
      }
    }

    // 6. 满意度评价与对话历史（默认不展示预置气泡以免遮挡初始清爽布局，用户点击提问后即刻展开）
    renderSatisfactionBar(q);
    if (!H.state.chatMap[q.id]) {
      H.state.chatMap[q.id] = [];
    }
    renderChatThread();
  }

  function renderSatisfactionBar(q) {
    const likeBtn = H.$('btn-sat-like');
    const dislikeBtn = H.$('btn-sat-dislike');
    const vote = q && q.satisfactionVote;
    if (likeBtn) likeBtn.classList.toggle('active-like', vote === 'like');
    if (dislikeBtn) dislikeBtn.classList.toggle('active-dislike', vote === 'dislike');
  }

  function renderChatThread() {
    const q = getActiveQuestion();
    if (!q) return;
    const sec = H.$('teacher-chat-section');
    const thread = H.$('chat-thread');
    const msgs = H.state.chatMap[q.id] || [];
    if (!msgs.length) {
      if (sec) sec.style.display = 'none';
      thread.innerHTML = '';
      return;
    }
    if (sec) sec.style.display = 'block';

    const thumbUpSvg = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z"/><path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>`;
    const thumbDownSvg = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3H10z"/><path d="M17 2h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"/></svg>`;
    const speakSvg = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;

    thread.innerHTML = msgs.map(m => `
      <div class="chat-msg-student">
        <div class="student-bubble">
          ${m.thumbUrl ? `<img class="student-crop-thumb" src="${m.thumbUrl}" alt="圈选题区"/>` : ''}
          <div>${H.escapeHtml(m.user)}</div>
        </div>
      </div>
      ${m.reply ? `
      <div class="chat-msg-teacher">
        <div class="teacher-bubble" data-stream-mid="${m.id}">${H.escapeHtml(m.reply)}</div>
        <div class="teacher-bubble-actions">
          <button type="button" class="tb-act-btn ${m.vote === 'up' ? 'active' : ''}" data-act="up" data-mid="${m.id}" title="有帮助">${thumbUpSvg}</button>
          <button type="button" class="tb-act-btn ${m.vote === 'down' ? 'active' : ''}" data-act="down" data-mid="${m.id}" title="再想想">${thumbDownSvg}</button>
          <button type="button" class="tb-act-btn" data-act="speak" data-mid="${m.id}" title="朗读">${speakSvg}</button>
        </div>
      </div>` : `
      <div class="chat-msg-teacher">
        <div class="teacher-bubble" data-stream-mid="${m.id}" style="color:#64748b;">${H.escapeHtml(m.thinkingText || 'AI老师正在深度思考中...')}</div>
      </div>`}
    `).join('');

    thread.querySelectorAll('.tb-act-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const mid = btn.dataset.mid;
        const act = btn.dataset.act;
        const target = msgs.find(x => x.id === mid);
        if (!target) return;
        if (act === 'speak') {
          H.speakText(target.reply);
        } else {
          target.vote = target.vote === act ? null : act;
          renderChatThread();
          if (act === 'up') H.showToast('感谢认可，我会继续加油讲解！', 1400);
        }
      });
    });
  }

  async function sendQuestionToChat(userText, circledRegion) {
    const q = getActiveQuestion();
    const txt = (userText || '').trim();
    if (!q || !txt) return;

    if (!H.state.chatMap[q.id]) H.state.chatMap[q.id] = [];
    const msgId = 'msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    const historySnapshot = H.state.chatMap[q.id].slice(-6);
    const item = {
      id: msgId,
      user: txt,
      thumbUrl: circledRegion && circledRegion.cropDataUrl ? circledRegion.cropDataUrl : '',
      reply: '',
      thinkingText: 'AI老师正在认真查看题目并深度思考中...',
      vote: null
    };
    H.state.chatMap[q.id].push(item);
    renderChatThread();

    const scroller = H.$('right-scroll-body');
    const scrollBottom = () => {
      if (scroller) scroller.scrollTop = scroller.scrollHeight;
    };
    setTimeout(scrollBottom, 40);

    const updateLiveBubble = (text, isStreamToken) => {
      const bubble = document.querySelector(`[data-stream-mid="${msgId}"]`);
      if (!bubble) return;
      bubble.style.color = isStreamToken ? '#1e293b' : '#64748b';
      bubble.textContent = text;
      scrollBottom();
    };

    let effectiveRegion = circledRegion || null;
    if (!effectiveRegion && H.state.sample && H.state.sample.pageDataUrl && q.box) {
      try {
        const cropUrl = await window.HomeworkEngine.cropImageRegion(H.state.sample.pageDataUrl, q.box);
        if (cropUrl) {
          effectiveRegion = { isQuestionCrop: true, hintLabel: q.label, cropDataUrl: cropUrl };
        }
      } catch (e) {}
    }

    const reply = await window.HomeworkEngine.generateTutorReply({
      question: q,
      userText: txt,
      circledRegion: effectiveRegion,
      history: historySnapshot,
      conversationKey: `hw_chat_${q.id}`,
      onThinking: (statusText) => {
        item.thinkingText = statusText || 'AI老师正在深度思考中...';
        updateLiveBubble(item.thinkingText, false);
      },
      onToken: (_delta, fullText) => {
        if (fullText) {
          item.reply = fullText;
          updateLiveBubble(fullText, true);
        }
      }
    });

    item.reply = reply;
    renderChatThread();
    setTimeout(scrollBottom, 40);
    // 本页对话回复不自动播报语音，仅在点击回复气泡左下角小喇叭图标时朗读
  }


  H.fitResultPaperWrap = fitResultPaperWrap;
  H.resetResultTransientState = resetResultTransientState;
  H.syncCurrentHistoryRecord = syncCurrentHistoryRecord;
  H.enterResultView = enterResultView;
  H.getActiveQuestion = getActiveQuestion;
  H.renderSummaryPill = renderSummaryPill;
  H.renderPaperOverlays = renderPaperOverlays;
  H.selectQuestion = selectQuestion;
  H.renderQuestionDetail = renderQuestionDetail;
  H.renderSatisfactionBar = renderSatisfactionBar;
  H.renderChatThread = renderChatThread;
  H.sendQuestionToChat = sendQuestionToChat;
})(window);
