/**
 * 学情诊断 - 针对练/加练作答与半透明草稿纸交互 (AI老师/学情诊断/脚本/针对练习与草稿交互.js)
 */
(function (global) {
  'use strict';
  const H = (global.__DiagCtx = global.__DiagCtx || {});

  async function openPracticeForKp(kp, forceAiFresh = false, initialIdx = 0) {
    const rep = H.state.report;
    const targetKp = kp || (rep && rep.knowledgePoints && (rep.knowledgePoints.find(k => k.status !== 'mastered') || rep.knowledgePoints[0]));
    H.state.practiceKpId = targetKp ? targetKp.id : '';
    H.state.practiceKpName = targetKp ? targetKp.name : '小数除法商的变化规律';
    const mode = targetKp && targetKp.status === 'mastered' ? 'boost' : 'weak';

    if (forceAiFresh) {
      H.showToast('AI 老师正在为你原创命制新一批变式题...', 2200);
      const gen = await global.DiagnosisEngine.generatePracticeSetWithAi({
        knowledgePoint: H.state.practiceKpName,
        subjectName: (rep && rep.subjectName) || '数学',
        mode,
        count: 3
      });
      H.state.practiceTitle = gen.practiceTitle || '举一反三练习';
      H.state.practiceQuestions = gen.questions || [];
      if (rep && H.state.practiceQuestions.length) {
        rep.practiceQuestions = H.state.practiceQuestions;
        rep.practiceTitle = H.state.practiceTitle;
      }
      H.showToast(gen.fromAi ? 'AI 已生成全新变式练习题！' : '已加载精选变式题组', 1600);
    } else if (rep && Array.isArray(rep.practiceQuestions) && rep.practiceQuestions.length && (!targetKp || rep.practiceQuestions[0].knowledgePoint === targetKp.name)) {
      H.state.practiceTitle = rep.practiceTitle || '举一反三练习';
      H.state.practiceQuestions = rep.practiceQuestions;
    } else {
      const gen = await global.DiagnosisEngine.generatePracticeSetWithAi({
        knowledgePoint: H.state.practiceKpName,
        subjectName: (rep && rep.subjectName) || '数学',
        mode,
        count: 3
      });
      H.state.practiceTitle = gen.practiceTitle || '举一反三练习';
      H.state.practiceQuestions = gen.questions || [];
    }

    const totalLen = Math.max(1, (H.state.practiceQuestions || []).length);
    H.state.practiceIdx = Math.min(totalLen - 1, Math.max(0, Number(initialIdx) || 0));
    H.state.practiceAnswers = {};
    H.state.practiceGraded = false;
    closeDraftOverlay();
    clearDraftCanvas();
    renderPracticeView();
    H.showView('practice');
  }

  function renderPracticeView() {
    const qs = H.state.practiceQuestions || [];
    if (!qs.length) return;
    if (H.state.practiceIdx >= qs.length) H.state.practiceIdx = qs.length - 1;
    const cur = qs[H.state.practiceIdx];
    const selected = H.state.practiceAnswers[cur.id] || '';
    const isLast = H.state.practiceIdx === qs.length - 1;

    // 顶部题号切换标签
    H.$('practice-q-tabs').innerHTML = qs.map((q, idx) => {
      let extra = '';
      if (H.state.practiceGraded) {
        extra = H.state.practiceAnswers[q.id] === q.answer ? ' graded-right' : ' graded-wrong';
      } else if (H.state.practiceAnswers[q.id]) {
        extra = ' answered';
      }
      return `<button type="button" class="prac-num-tab ${idx === H.state.practiceIdx ? 'active' : ''}${extra}" data-pidx="${idx}">${idx + 1}</button>`;
    }).join('');
    H.$('practice-q-tabs').querySelectorAll('.prac-num-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        H.state.practiceIdx = Number(btn.dataset.pidx);
        closeDraftOverlay();
        renderPracticeView();
      });
    });

    // 右上主按钮：非最后一题显示「下一题」，最后一题显示「去批改」，批改后显示「返回报告」
    const actBtn = H.$('btn-practice-action');
    if (H.state.practiceGraded) {
      actBtn.textContent = '返回报告';
    } else {
      actBtn.textContent = isLast ? '去批改' : '下一题';
    }

    H.$('practice-type-badge').textContent = cur.type || '选择题';
    H.$('practice-stem-text').textContent = cur.stem || '';
    const kpBadge = H.$('practice-kp-badge');
    if (kpBadge) kpBadge.textContent = `🎯 ${cur.knowledgePoint || H.state.practiceKpName || '针对巩固'}`;

    // 选项渲染
    H.$('practice-options-list').innerHTML = (cur.options || []).map(opt => {
      const isSel = selected === opt.key;
      let cls = 'prac-option-card';
      if (H.state.practiceGraded) {
        if (opt.key === cur.answer) cls += ' correct';
        else if (isSel && opt.key !== cur.answer) cls += ' wrong';
      } else if (isSel) {
        cls += ' selected';
      }
      return `
        <button type="button" class="${cls}" data-opt-key="${H.escHtml(opt.key)}">
          <span class="prac-opt-letter">${H.escHtml(opt.key)}</span>
          <span class="prac-opt-text">${H.escHtml(opt.text)}</span>
        </button>`;
    }).join('');

    H.$('practice-options-list').querySelectorAll('.prac-option-card').forEach(btn => {
      btn.addEventListener('click', () => {
        if (H.state.practiceGraded) return;
        H.state.practiceAnswers[cur.id] = btn.dataset.optKey;
        renderPracticeView();
      });
    });

    // 批改反馈面板
    const fb = H.$('practice-result-feedback');
    if (H.state.practiceGraded) {
      const isRight = selected === cur.answer;
      fb.style.display = 'block';
      fb.className = 'practice-feedback-card ' + (isRight ? 'right' : 'wrong');
      fb.innerHTML = `
        <div class="prac-fb-head">
          <span>${isRight ? '✓ 回答正确！掌握得很好' : `✕ 回答有误（正确答案：${H.escHtml(cur.answer)}）`}</span>
          <button type="button" class="prac-fb-ask-btn" id="btn-prac-ask-this">向 AI 老师追问此题</button>
        </div>
        <div class="prac-fb-exp">${H.escHtml(cur.explanation || '')}</div>
      `;
      H.$('btn-prac-ask-this').addEventListener('click', () => {
        H.openAiTutorModal({
          title: 'AI 老师逐题精讲',
          subtitle: `知识点：${cur.knowledgePoint || H.state.practiceKpName}`,
          context: `题目：${cur.stem}\n学生选择：${selected || '未选'}，正确答案：${cur.answer}。\n解析：${cur.explanation}`,
          autoAsk: isRight ? '' : `我刚才做这道题选了${selected || '错'}，但正确答案是${cur.answer}，请用一步步引导的方式帮我彻底搞懂！`
        });
      });
      H.$('btn-practice-ai-regen').style.display = 'inline-flex';
    } else {
      fb.style.display = 'none';
      fb.innerHTML = '';
      H.$('btn-practice-ai-regen').style.display = 'none';
    }
  }

  function handlePracticePrimaryAction() {
    const qs = H.state.practiceQuestions || [];
    if (!qs.length) return;
    if (H.state.practiceGraded) {
      H.renderReportView();
      H.showView('report');
      return;
    }
    if (H.state.practiceIdx < qs.length - 1) {
      H.state.practiceIdx += 1;
      closeDraftOverlay();
      renderPracticeView();
      return;
    }

    // 提交批改并回写诊断掌握度
    const unanswered = qs.findIndex(q => !H.state.practiceAnswers[q.id]);
    if (unanswered !== -1) {
      H.state.practiceIdx = unanswered;
      renderPracticeView();
      H.showToast(`第 ${unanswered + 1} 题还没有作答哦，先选一个答案吧`, 1800);
      return;
    }

    H.state.practiceGraded = true;
    closeDraftOverlay();
    const correctCnt = qs.filter(q => H.state.practiceAnswers[q.id] === q.answer).length;
    if (H.state.report) {
      H.state.report = global.DiagnosisEngine.applyPracticeOutcome(H.state.report, H.state.practiceKpId, correctCnt, qs.length);
    }
    renderPracticeView();
    const pct = Math.round((correctCnt / qs.length) * 100);
    H.showToast(`批改完成！答对 ${correctCnt}/${qs.length} 题（正确率 ${pct}%），诊断掌握度已实时更新！`, 2600);
    H.speakText(`批改完成！你一共答对了 ${correctCnt} 道题，总共 ${qs.length} 道题。${correctCnt === qs.length ? '全部正确，掌握度已经大幅提升啦！' : '快看看错题解析，攻克这一题吧！'}`);
  }

  /* ---- 左侧半透明草稿纸画板 (1:1 对齐 草稿.png) ---- */
  let draftDrawing = false;
  let draftLast = null;

  function resizeDraftCanvas() {
    const canvas = H.$('practice-draft-canvas');
    const overlay = H.$('practice-draft-overlay');
    if (!canvas || !overlay) return;
    const rect = overlay.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);
    }
  }

  function clearDraftCanvas() {
    const canvas = H.$('practice-draft-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  function openDraftOverlay() {
    H.state.draftOpen = true;
    const overlay = H.$('practice-draft-overlay');
    if (overlay) overlay.classList.add('open');
    const btn = H.$('btn-toggle-draft');
    if (btn) btn.classList.add('active');
    setTimeout(resizeDraftCanvas, 30);
  }

  function closeDraftOverlay() {
    H.state.draftOpen = false;
    const overlay = H.$('practice-draft-overlay');
    if (overlay) overlay.classList.remove('open');
    const btn = H.$('btn-toggle-draft');
    if (btn) btn.classList.remove('active');
  }

  function initDraftCanvasEvents() {
    const canvas = H.$('practice-draft-canvas');
    if (!canvas) return;
    const getPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      const pt = e.touches && e.touches[0] ? e.touches[0] : e;
      return { x: pt.clientX - rect.left, y: pt.clientY - rect.top };
    };
    const start = (e) => {
      e.preventDefault();
      draftDrawing = true;
      draftLast = getPos(e);
    };
    const move = (e) => {
      if (!draftDrawing || !draftLast) return;
      e.preventDefault();
      const cur = getPos(e);
      const ctx = canvas.getContext('2d');
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(draftLast.x, draftLast.y);
      ctx.lineTo(cur.x, cur.y);
      ctx.stroke();
      draftLast = cur;
    };
    const end = () => {
      draftDrawing = false;
      draftLast = null;
    };
    canvas.addEventListener('pointerdown', start);
    canvas.addEventListener('pointermove', move);
    global.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }


  H.openPracticeForKp = openPracticeForKp;
  H.renderPracticeView = renderPracticeView;
  H.handlePracticePrimaryAction = handlePracticePrimaryAction;
  H.resizeDraftCanvas = resizeDraftCanvas;
  H.clearDraftCanvas = clearDraftCanvas;
  H.openDraftOverlay = openDraftOverlay;
  H.closeDraftOverlay = closeDraftOverlay;
  H.initDraftCanvasEvents = initDraftCanvasEvents;
})(window);
