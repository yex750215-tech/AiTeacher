/**
 * 一对一辅导 - AI 超级老师 1对1 实时伴学对话弹窗 (AI老师/一对一辅导/弹窗/一对一对话弹窗.js)
 */
(function (global) {
  'use strict';
  const T = (global.__TutorCtx = global.__TutorCtx || {});

  const vp = document.getElementById('viewport-container');
  if (vp && !document.getElementById('tutor-chat-modal')) {
    vp.insertAdjacentHTML('beforeend', `
      <!-- 6. AI 超级老师 1对1 实时伴学对话弹窗 -->
      <div id="tutor-chat-modal" role="dialog" aria-modal="true" aria-label="AI超级老师一对一对话">
        <div class="tutor-chat-panel" onclick="event.stopPropagation()">
          <div class="tutor-chat-head">
            <div class="tutor-chat-head-left">
              <img class="tutor-chat-av" src="资源/老师头像.png" alt="AI超级老师" />
              <div>
                <h3 class="tutor-chat-title">
                  <span>AI 超级老师</span>
                  <span class="tutor-chat-badge" id="tc-profile-badge">1V1 专属私教</span>
                </h3>
                <p class="tutor-chat-sub">可语音或文字提问，也能为你引导英文/中文批改、诊断与口语训练</p>
              </div>
            </div>
            <button type="button" class="tutor-chat-close" id="btn-tc-close" title="关闭对话">✕</button>
          </div>

          <div class="tutor-chat-messages" id="tc-messages"></div>

          <div class="tutor-chat-quick">
            <button type="button" class="tc-quick-chip" data-ask="帮我看看英语作文怎么避免中式英语表达">英文批改技巧</button>
            <button type="button" class="tc-quick-chip" data-ask="中文作文审题立意总是跑偏怎么办？">中文批改技巧</button>
            <button type="button" class="tc-quick-chip" data-ask="我想用 AI 学情诊断找出最近的薄弱点">AI学情诊断</button>
            <button type="button" class="tc-quick-chip" data-ask="和我练习两分钟地道英语口语对话吧">口语陪练热身</button>
          </div>

          <div class="tutor-chat-inputbar">
            <input type="text" class="tc-input" id="tc-input" placeholder="向 AI 超级老师提问（如：帮我润色这段英文作业）..." />
            <button type="button" class="tc-mic-btn" id="btn-tc-mic" title="点击语音提问">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="9" y="2" width="6" height="12" rx="3"></rect>
                <path d="M5 10v2a7 7 0 0 0 14 0v-2"></path>
                <line x1="12" y1="19" x2="12" y2="22"></line>
                <line x1="8" y1="22" x2="16" y2="22"></line>
              </svg>
            </button>
            <button type="button" class="tc-send-btn" id="btn-tc-send">发送</button>
          </div>
        </div>
      </div>

    `);
  }

  let activeRecorder = null;
  let isRecording = false;
  let chatOpenedOnce = false;
  const chatMessages = [];

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function renderMessages() {
    const box = document.getElementById('tc-messages');
    if (!box) return;
    box.innerHTML = chatMessages.map((m) => {
      if (m.role === 'user') {
        return `<div class="tc-msg-row user"><div class="tc-msg-bubble">${escapeHtml(m.text)}</div></div>`;
      }
      return `<div class="tc-msg-row ai"><img class="tc-msg-av" src="资源/老师头像.png" alt="AI老师" /><div class="tc-msg-bubble">${escapeHtml(m.text)}</div></div>`;
    }).join('');
    box.scrollTop = box.scrollHeight;
  }

  function openChatModal(initialPrompt) {
    const ctx = T.getStudyContext();
    const badge = document.getElementById('tc-profile-badge');
    if (badge) badge.textContent = `${ctx.shortName} · ${ctx.grade}`;

    if (!chatOpenedOnce) {
      chatOpenedOnce = true;
      chatMessages.push({
        role: 'ai',
        text: `${ctx.nickname}你好呀！我是你的 AI 超级老师。今天想先使用英文作业批改、中文作业批改、AI学情诊断还是口语陪练呢？也可以直接在这里向我提问哦！`
      });
    }
    renderMessages();
    document.getElementById('tutor-chat-modal').classList.add('open');
    if (initialPrompt) sendTutorQuestion(initialPrompt);
  }

  function closeChatModal() {
    if (isRecording && activeRecorder) stopMicCapture(false);
    if (global.TeacherVoice) global.TeacherVoice.stop();
    document.getElementById('tutor-chat-modal').classList.remove('open');
  }

  async function sendTutorQuestion(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return;
    document.getElementById('tc-input').value = '';
    chatMessages.push({ role: 'user', text });
    const aiMsg = { role: 'ai', text: '正在思考你的问题...' };
    chatMessages.push(aiMsg);
    renderMessages();

    const ctx = T.getStudyContext();
    let reply = '';
    if (global.AiBridge && typeof global.AiBridge.chatStream === 'function') {
      try {
        const res = await global.AiBridge.chatStream({
          role: 'tutor',
          conversationId: 'super_teacher_1v1',
          userMessage: `（学生当前体系：${ctx.systemName} ${ctx.grade}）${text}`,
          onToken: (partial) => { if (partial) { aiMsg.text = partial; renderMessages(); } }
        });
        if (res && res.reply) reply = res.reply;
      } catch (e) {}
    }
    if (!reply && global.AiBridge && typeof global.AiBridge.ask === 'function') {
      try {
        const res = await global.AiBridge.ask({
          role: 'tutor',
          conversationKey: 'super_teacher_1v1',
          prompt: `（学生当前体系：${ctx.systemName} ${ctx.grade}）${text}`,
          onToken: (partial) => { if (partial) { aiMsg.text = partial; renderMessages(); } }
        });
        if (res && res.reply) reply = res.reply;
      } catch (e) {}
    }
    if (!reply) {
      if (/英文|英语|中式/.test(text) && !/口语/.test(text)) {
        reply = '英文作业与写作批改最看重语法准确与地道搭配！点击「英文作业批改」拍照上传你的作答，我会逐句标出中式表达并给出高分润色示范哦。';
      } else if (/中文|语文|立意|审题/.test(text)) {
        reply = '中文作业与作文最重要的是紧扣题眼与结构层次！点击「中文作业批改」，我会帮你检查错别字并逐段拆解立意与行文润色。';
      } else if (/诊断|薄弱|规划|漏洞/.test(text)) {
        reply = '想知道哪块最容易丢分，可以点击「AI学情诊断」拍一下最近的作业或试卷，我会自动定位薄弱知识点并分析错因。';
      } else if (/口语|发音|对话/.test(text)) {
        reply = '口语陪练贵在高频开口！点击「口语陪练」就可以马上进入一对一情景对练和实时发音评分训练啦。';
      } else {
        reply = '收到你的问题啦！你可以直接告诉我具体知识点，或者点击下方「英文作业批改」「中文作业批改」「AI学情诊断」「口语陪练」卡片进入专项 1V1 辅导。';
      }
    }
    aiMsg.text = reply;
    renderMessages();
    if (global.TeacherVoice && typeof global.TeacherVoice.speak === 'function') {
      global.TeacherVoice.speak(reply);
    }
  }

  async function stopMicCapture(submitResult = true) {
    isRecording = false;
    const micBtn = document.getElementById('btn-tc-mic');
    if (micBtn) micBtn.classList.remove('recording');
    if (activeRecorder) {
      try {
        const res = await activeRecorder.stop();
        activeRecorder = null;
        if (submitResult && res && res.text) sendTutorQuestion(res.text);
      } catch (e) { activeRecorder = null; }
    }
  }

  async function toggleMicCapture() {
    if (isRecording) { await stopMicCapture(true); return; }
    if (!global.AiBridge || typeof global.AiBridge.createRecorder !== 'function') {
      T.showToast('当前环境暂不支持麦克风录音，可直接输入文字提问');
      return;
    }
    isRecording = true;
    document.getElementById('btn-tc-mic').classList.add('recording');
    T.showToast('正在聆听，再次点击麦克风结束说话');
    activeRecorder = global.AiBridge.createRecorder({
      lang: 'zh-CN',
      onInterim: (txt) => { if (txt) document.getElementById('tc-input').value = txt; },
      onError: () => {
        isRecording = false;
        document.getElementById('btn-tc-mic').classList.remove('recording');
        activeRecorder = null;
        T.showToast('未能开启麦克风，可直接输入文字提问');
      }
    });
    try { await activeRecorder.start(); } catch (e) {
      isRecording = false;
      document.getElementById('btn-tc-mic').classList.remove('recording');
      activeRecorder = null;
      T.showToast('麦克风权限不可用，可直接输入文字提问');
    }
  }

  function bindModalEvents() {
    document.getElementById('teacher-stage-hotspot')?.addEventListener('click', () => openChatModal());
    document.getElementById('btn-tc-close')?.addEventListener('click', closeChatModal);
    document.getElementById('tutor-chat-modal')?.addEventListener('click', (e) => {
      if (e.target === document.getElementById('tutor-chat-modal')) closeChatModal();
    });
    document.querySelectorAll('.tc-quick-chip').forEach((chip) => {
      chip.addEventListener('click', () => sendTutorQuestion(chip.dataset.ask));
    });
    document.getElementById('btn-tc-send')?.addEventListener('click', () => sendTutorQuestion(document.getElementById('tc-input').value));
    document.getElementById('tc-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); sendTutorQuestion(document.getElementById('tc-input').value); }
    });
    document.getElementById('btn-tc-mic')?.addEventListener('click', toggleMicCapture);
  }

  T.openChatModal = openChatModal;
  T.closeChatModal = closeChatModal;
  T.bindModalEvents = bindModalEvents;
})(window);
