/**
 * 学情诊断主入口与全局事件绑定 (AI老师/学情诊断/脚本/学情诊断主入口.js)
 */
(function (global) {
  'use strict';
  const H = (global.__DiagCtx = global.__DiagCtx || {});

  function updateScale() {
    const tablet = H.$('tablet-device');
    if (!tablet) return;
    const s = Math.min((global.innerWidth - 48) / 2064, (global.innerHeight - 48) / 1264);
    tablet.style.transform = `scale(${s > 0 ? s : 1})`;
  }

  function bindEvents() {
    global.addEventListener('resize', () => {
      updateScale();
      if (H.state.draftOpen) H.resizeDraftCanvas();
    });

    // Camera view
    H.$('btn-cam-back').addEventListener('click', () => {
      H.stopVoice();
      H.stopWebcam();
      const vp = H.$('viewport-container');
      if (vp) vp.classList.add('page-leaving');
      setTimeout(() => {
        const fromTutor = new URLSearchParams(global.location.search).get('from') === 'tutor';
        global.location.href = fromTutor ? '../一对一辅导/index.html' : '../index.html';
      }, 160);
    });
    H.$('btn-open-sample').addEventListener('click', () => H.openSampleModal());
    H.$('btn-sample-close').addEventListener('click', () => H.closeSampleModal());
    H.$('diag-sample-modal').addEventListener('click', (e) => {
      if (e.target === H.$('diag-sample-modal')) H.closeSampleModal();
    });
    H.$('btn-sample-try').addEventListener('click', () => {
      H.closeSampleModal();
      H.startDiagnosisRun(H.state.demoKey);
    });
    H.$('btn-open-history').addEventListener('click', () => H.openHistoryView());

    if (H.$('btn-cam-subject-hint')) {
      const subjCycle = ['自动识别', '语文', '数学', '英语', '物理', '化学', '生物', '历史', '地理'];
      H.$('btn-cam-subject-hint').addEventListener('click', () => {
        const idx = subjCycle.indexOf(H.state.subjectHint);
        H.state.subjectHint = subjCycle[(idx + 1) % subjCycle.length];
        H.$('btn-cam-subject-hint').textContent = `学科：${H.state.subjectHint}`;
        H.showToast(H.state.subjectHint === '自动识别' ? '已恢复拍照后 AI 自动识别学科' : `已预设参考学科：${H.state.subjectHint}`, 1600);
      });
    }
    document.querySelectorAll('.cam-mode-chip[data-demo]').forEach(btn => {
      btn.addEventListener('click', () => H.loadCameraDemo(btn.dataset.demo));
    });
    H.$('btn-toggle-webcam').addEventListener('click', () => H.toggleWebcam());
    H.$('btn-upload-pages').addEventListener('click', () => {
      const inp = H.$('diag-upload-input');
      inp.value = '';
      inp.click();
    });
    H.$('diag-upload-input').addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length) H.handleUploadedFiles(e.target.files);
    });
    H.$('btn-cam-rotate').addEventListener('click', () => {
      H.state.camRotation = (H.state.camRotation + 90) % 360;
      const img = H.$('camera-preview-img');
      if (img) img.style.transform = `rotate(${H.state.camRotation}deg)`;
    });
    H.$('btn-cam-shutter').addEventListener('click', () => H.handleCameraShutter());
    H.$('btn-go-diagnose').addEventListener('click', () => H.startDiagnosisRun(null));

    // Report view
    H.$('btn-report-back').addEventListener('click', () => {
      H.stopVoice();
      if (H.state.reportReturnView === 'history') {
        H.openHistoryView();
      } else {
        H.showView('camera');
      }
    });
    H.$('btn-view-hw-detail').addEventListener('click', () => H.openHomeworkDetailView(0, 0));
    if (H.$('btn-thinking-toggle')) {
      H.$('btn-thinking-toggle').addEventListener('click', () => {
        H.state.thinkingExpanded = !H.state.thinkingExpanded;
        if (H.$('thinking-pill-bar')) {
          H.$('thinking-pill-bar').classList.toggle('expanded', H.state.thinkingExpanded);
        }
      });
    }
    if (H.$('btn-report-ai-review')) {
      H.$('btn-report-ai-review').addEventListener('click', () => {
        const rep = H.state.report;
        if (!rep) return;
        const weakNames = (rep.knowledgePoints || []).filter(k => k.status !== 'mastered').map(k => k.name).join('、');
        H.openAiTutorModal({
          title: 'AI 老师 1对1 学情复盘',
          subtitle: `${rep.subjectName || '数学'} · 综合掌握度 ${Math.round(Number(rep.score) || 0)} 分`,
          context: `学生：${rep.studentName || '威小小'}\n综合掌握度：${rep.score} 分\n薄弱知识点：${weakNames || '暂无明显薄弱点'}\n提分建议：${rep.upliftSummary || ''}`,
          quickPrompts: [
            '帮我用1分钟梳理这次最关键的失分原因',
            '我应该先攻克哪个知识点提分最快？',
            '帮我总结一套防粗心检查口诀'
          ]
        });
      });
    }
    H.$('btn-add-homework').addEventListener('click', () => {
      if (!H.state.report) return;
      H.state.report.addedToHomework = !H.state.report.addedToHomework;
      global.DiagnosisEngine.saveHistoryRecord(H.state.report);
      H.renderReportView();
      H.showToast(H.state.report.addedToHomework ? '已将待攻克薄弱点加入作业列表！' : '已从作业列表移除', 1800);
    });

    // Practice view
    H.$('btn-practice-back').addEventListener('click', () => {
      H.stopVoice();
      H.closeDraftOverlay();
      H.renderReportView();
      H.showView('report');
    });
    H.$('btn-practice-action').addEventListener('click', () => H.handlePracticePrimaryAction());
    H.$('btn-practice-speak').addEventListener('click', () => {
      const cur = H.state.practiceQuestions[H.state.practiceIdx];
      if (cur) {
        const optsText = (cur.options || []).map(o => `${o.key}，${o.text}`).join('；');
        H.speakText(`${cur.stem}。选项如下：${optsText}`);
      }
    });
    H.$('btn-toggle-draft').addEventListener('click', () => {
      if (H.state.draftOpen) H.closeDraftOverlay();
      else H.openDraftOverlay();
    });
    H.$('btn-draft-clear').addEventListener('click', () => {
      H.clearDraftCanvas();
      H.showToast('已清空草稿纸', 1200);
    });
    H.$('btn-draft-close').addEventListener('click', () => H.closeDraftOverlay());
    H.$('btn-practice-ai-regen').addEventListener('click', () => H.openPracticeForKp(null, true));
    H.$('fab-practice-ai').addEventListener('click', () => {
      const cur = H.state.practiceQuestions[H.state.practiceIdx];
      H.openAiTutorModal({
        title: 'AI 解题提示助手',
        subtitle: `当前题目：第 ${H.state.practiceIdx + 1} 题 · ${H.state.practiceKpName}`,
        context: cur ? `正在作答：${cur.stem}（先给思路启发，不要直接泄露选项答案）` : '',
        quickPrompts: ['给我一点解题思路提示', '这题考查的核心规律是什么？', '怎么避免掉进干扰项陷阱？']
      });
    });

    // Homework Detail view
    H.$('btn-detail-back').addEventListener('click', () => {
      H.stopVoice();
      H.renderReportView();
      H.showView('report');
    });
    H.$('btn-detail-wrongbook').addEventListener('click', () => {
      const pg = H.state.report && H.state.report.homeworkPages[H.state.detailPageIdx];
      const q = pg && pg.questions[H.state.detailQIdx];
      if (!q) return;
      q.inWrongBook = !q.inWrongBook;
      global.DiagnosisEngine.saveHistoryRecord(H.state.report);
      H.renderHomeworkDetailView();
      H.showToast(q.inWrongBook ? '已加入错题本' : '已从错题本移除', 1500);
    });
    H.$('btn-detail-ask').addEventListener('click', () => {
      const pg = H.state.report && H.state.report.homeworkPages[H.state.detailPageIdx];
      const q = pg && pg.questions[H.state.detailQIdx];
      H.openAiTutorModal({
        title: '向 AI 老师提问',
        subtitle: q ? `第 ${H.state.detailPageIdx + 1} 页 · 第 ${q.index} 题` : '作业答疑',
        context: q ? `题目：${q.stem}\n学生作答：${q.studentAnswer}\n参考答案：${q.correctAnswer}` : '',
        quickPrompts: ['我这一步为什么做错了？', '还有没有更简单的计算方法？', '帮我出一道类似题练一练']
      });
    });
    H.$('btn-detail-tutor').addEventListener('click', () => {
      const pg = H.state.report && H.state.report.homeworkPages[H.state.detailPageIdx];
      const q = pg && pg.questions[H.state.detailQIdx];
      if (!q) return;
      const m = (q.methods && q.methods[H.state.detailMethodIdx]) || { title: '题目精讲', concept: '', steps: [] };
      const pill = H.$('detail-speaking-pill');
      if (pill) pill.classList.add('visible');
      const speech = `${m.title}。${m.concept}。${(m.steps || []).join(' ')}`;
      H.speakText(speech, {
        onEnd: () => { if (pill) pill.classList.remove('visible'); }
      });
      H.openAiTutorModal({
        title: 'AI 1对1 深度讲解',
        subtitle: `第 ${H.state.detailPageIdx + 1} 页 · 第 ${q.index} 题 · 正在语音精讲`,
        context: `题目：${q.stem}\n学生作答：${q.studentAnswer}\n正确答案：${q.correctAnswer}`,
        autoAsk: `请以 1 对 1 老师口吻，先指出我作答「${q.studentAnswer}」的具体错因，再一步步讲清正确答案「${q.correctAnswer}」的思路！`
      });
    });
    H.$('fab-detail-ai').addEventListener('click', () => H.$('btn-detail-ask').click());

    // History view
    H.$('btn-history-back').addEventListener('click', () => H.showView('camera'));
    document.querySelectorAll('.hist-filter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        H.state.historyFilter = btn.dataset.hfilter || 'all';
        H.openHistoryView();
      });
    });
    H.$('fab-history-ai').addEventListener('click', () => {
      H.openAiTutorModal({
        title: 'AI 学情趋势顾问',
        subtitle: '基于历史诊断记录提供长期复习规划',
        context: '学生正在查看历史诊断记录，希望了解近期整体薄弱点变化趋势与复习建议。',
        quickPrompts: ['总结我近期的高频薄弱知识点', '优先补哪一份未完成的诊断？', '怎么把易错题彻底清零？']
      });
    });

    // AI Modal controls
    H.$('btn-diag-ai-close').addEventListener('click', () => H.closeAiTutorModal());
    H.$('diag-ai-modal').addEventListener('click', (e) => {
      if (e.target === H.$('diag-ai-modal')) H.closeAiTutorModal();
    });
    H.$('btn-diag-ai-send').addEventListener('click', () => H.sendAiTutorMessage(H.$('diag-ai-input').value));
    H.$('diag-ai-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        H.sendAiTutorMessage(H.$('diag-ai-input').value);
      }
    });
    H.$('btn-diag-ai-mic').addEventListener('click', () => H.toggleAiMicRecord());

    H.initDraftCanvasEvents();
  }

  document.addEventListener('DOMContentLoaded', () => {
    updateScale();
    bindEvents();
    const params = new URLSearchParams(global.location.search);
    const prof = global.DiagnosisEngine.getActiveStudentProfile();
    const sysShort = /DSE/i.test(prof.examSystem || '') ? '香港DSE' : (prof.examSystem || '通用体系');
    const camBadge = H.$('cam-profile-badge');
    if (camBadge) camBadge.textContent = `AI 全科学情诊断 · ${sysShort} ${params.get('grade') || prof.grade || '中六'}`;
    const demoKey = params.get('demo');
    H.loadCameraDemo(demoKey || 'sample_weak');
    if (params.get('view') === 'history') {
      H.openHistoryView();
    } else {
      H.showView('camera');
    }
  });
})(window);
