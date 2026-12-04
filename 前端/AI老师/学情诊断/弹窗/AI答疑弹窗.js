/**
 * 学情诊断 - AI 1对1 答疑与深度讲解弹窗 (AI老师/学情诊断/弹窗/AI答疑弹窗.js)
 */
(function (global) {
  'use strict';
  const H = (global.__DiagCtx = global.__DiagCtx || {});
  const vp = document.getElementById('viewport-container');
  if (vp) vp.insertAdjacentHTML('beforeend', `
      <!-- ==================== 弹窗：AI 1对1 答疑与深度讲解 ==================== -->
      <div id="diag-ai-modal" role="dialog" aria-modal="true">
        <div class="ai-modal-shell">
          <div class="ai-modal-sheet">
            <div class="ai-modal-head">
              <div class="ai-modal-head-left">
                <img class="ai-modal-av" src="../../公共/资源/AI超级老师立绘.png" alt="AI老师" />
                <div>
                  <div id="diag-ai-title">AI 老师 1对1 深度辅导</div>
                  <div id="diag-ai-subtitle">已同步当前学情诊断报告</div>
                </div>
              </div>
              <button type="button" class="ai-modal-close" id="btn-diag-ai-close">✕</button>
            </div>
            <div id="diag-ai-messages"></div>
            <div class="ai-quick-bar" id="diag-ai-quick-chips"></div>
            <div class="ai-input-bar">
              <button type="button" class="btn-ai-mic" id="btn-diag-ai-mic" title="点击语音提问">🎤</button>
              <input type="text" id="diag-ai-input" placeholder="输入问题或点击左侧麦克风语音提问..." />
              <button type="button" class="btn-ai-send" id="btn-diag-ai-send">发送</button>
            </div>
          </div>
        </div>
      </div>

  `);

  function openAiTutorModal({ title, subtitle, context, quickPrompts, autoAsk }) {
    H.state.aiModalContext = context || '';
    H.state.aiMessages = [
      {
        role: 'ai',
        text: autoAsk
          ? '同学你好，我已经收到这道题的诊断情况，马上一步步为你深度拆解！'
          : '同学你好！我是威学 AI 诊断老师，关于本次薄弱知识点、解题步骤或复习计划，都可以文字或语音问我哦～'
      }
    ];
    H.$('diag-ai-title').textContent = title || 'AI 老师 1对1 深度辅导';
    H.$('diag-ai-subtitle').textContent = subtitle || '已同步当前学情诊断报告与年级考纲';

    const chips = quickPrompts && quickPrompts.length
      ? quickPrompts
      : ['帮我拆解这道错题为什么错', '给我总结这个知识点的记忆口诀', '针对我的薄弱点安排本周复习计划'];
    H.$('diag-ai-quick-chips').innerHTML = chips.map(c =>
      `<button type="button" class="ai-quick-chip" data-q="${H.escHtml(c)}">${H.escHtml(c)}</button>`
    ).join('');
    H.$('diag-ai-quick-chips').querySelectorAll('.ai-quick-chip').forEach(btn => {
      btn.addEventListener('click', () => sendAiTutorMessage(btn.dataset.q));
    });

    renderAiTutorMessages();
    H.$('diag-ai-modal').classList.add('open');
    if (autoAsk) {
      sendAiTutorMessage(autoAsk);
    }
  }

  function closeAiTutorModal() {
    H.stopVoice();
    if (H.state.aiRecording) stopAiMicRecord();
    H.$('diag-ai-modal').classList.remove('open');
  }

  function renderAiTutorMessages() {
    const box = H.$('diag-ai-messages');
    if (!box) return;
    box.innerHTML = H.state.aiMessages.map(m => `
      <div class="ai-msg-row ${m.role}">
        <div class="ai-msg-bubble">${H.escHtml(m.text)}</div>
      </div>
    `).join('');
    box.scrollTop = box.scrollHeight;
  }

  async function sendAiTutorMessage(text) {
    const q = String(text || '').trim();
    if (!q) return;
    H.$('diag-ai-input').value = '';
    H.state.aiMessages.push({ role: 'user', text: q });
    const aiMsg = { role: 'ai', text: 'AI 老师正在深度思考中...' };
    H.state.aiMessages.push(aiMsg);
    renderAiTutorMessages();

    const profile = global.DiagnosisEngine.getActiveStudentProfile();
    const prompt = `[HOMEWORK_TUTOR] 学生(${profile.nickname || '威小小'}，${profile.examSystem} ${profile.grade})正在学情诊断页面提问。\n背景信息：${H.state.aiModalContext || '学情诊断报告辅导'}\n学生问题：${q}\n请用温和清晰的口语化中文直接辅导讲解，控制在 120 字以内。`;

    let replyText = '';
    if (global.AiBridge && typeof global.AiBridge.ask === 'function') {
      const res = await global.AiBridge.ask({
        role: 'homework',
        prompt,
        conversationKey: 'diag_tutor_' + ((H.state.report && H.state.report.id) || 'main'),
        onChunk: (partial) => {
          if (partial) {
            aiMsg.text = partial;
            renderAiTutorMessages();
          }
        }
      });
      if (res && res.text) replyText = res.text;
    }

    if (!replyText) {
      if (/商|除法/.test(q + H.state.aiModalContext)) {
        replyText = '记住商不变口诀：被除数和除数同时乘或除以同一个非零数，商才会不变！比如除数从 0.24 变成 12 是乘了 50，所以被除数也要同步乘 50，千万不要写成加 50 哦。';
      } else if (/周长|长方形/.test(q + H.state.aiModalContext)) {
        replyText = '长方形一共有 4 条边，包含 2 条长和 2 条宽。只算长加宽只是半周长，必须再乘以 2 才是完整周长：(长 + 宽) × 2。';
      } else if (/配方|二次函数/.test(q + H.state.aiModalContext)) {
        replyText = '配方法最关键的一步是“加多少就立刻减多少”：x² - 6x + 5 补上 9 后要马上减去 9，写成 (x - 3)² - 9 + 5 = (x - 3)² - 4，这样顶点坐标 (3, -4) 就绝对不会错啦！';
      } else {
        replyText = '非常好的问题！建议先圈出题干中的已知量和关键词，套用对应核心公式分步写清每一步算式，最后把结果代回原题验证一次，正确率马上就能提上去。';
      }
    }

    aiMsg.text = replyText;
    renderAiTutorMessages();
    H.speakText(replyText);
  }

  async function toggleAiMicRecord() {
    if (H.state.aiRecording) {
      stopAiMicRecord();
      return;
    }
    if (!global.AiBridge || typeof global.AiBridge.createRecorder !== 'function') {
      H.showToast('当前环境不支持麦克风录音，可直接输入文字提问');
      return;
    }
    try {
      H.state.aiRecorder = global.AiBridge.createRecorder();
      await H.state.aiRecorder.start();
      H.state.aiRecording = true;
      H.$('btn-diag-ai-mic').classList.add('recording');
      H.showToast('正在聆听，请说出你的问题，再次点击结束...', 2500);
    } catch (e) {
      H.showToast('未获取到麦克风权限，请直接文字提问');
    }
  }

  async function stopAiMicRecord() {
    H.state.aiRecording = false;
    H.$('btn-diag-ai-mic').classList.remove('recording');
    if (!H.state.aiRecorder) return;
    try {
      const rec = H.state.aiRecorder;
      H.state.aiRecorder = null;
      const wavBlob = await rec.stop();
      H.showToast('正在识别语音...', 1500);
      const text = await global.AiBridge.recognizeWavBlob(wavBlob);
      if (text && text.trim()) {
        sendAiTutorMessage(text.trim());
      } else {
        H.showToast('未听清内容，请再试一次或直接打字提问');
      }
    } catch (e) {
      H.showToast('语音识别暂不可用，请直接打字提问');
    }
  }


  H.openAiTutorModal = openAiTutorModal;
  H.closeAiTutorModal = closeAiTutorModal;
  H.renderAiTutorMessages = renderAiTutorMessages;
  H.sendAiTutorMessage = sendAiTutorMessage;
  H.toggleAiMicRecord = toggleAiMicRecord;
  H.stopAiMicRecord = stopAiMicRecord;
})(window);
