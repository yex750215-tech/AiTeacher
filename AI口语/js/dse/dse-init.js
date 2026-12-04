/**
 * DSE 专题与模考事件绑定与视图生命周期入口
 */
(function (global) {
  'use strict';
  const DseUi = global.DseUi;
  const C = DseUi._ctx;
  const { D, $, host, uiState, paVoiceCtrl, pbVoiceCtrl, mpaVoiceCtrl, mpbVoiceCtrl, clearAllTimers } = C;

  /* ==================== 6. 事件绑定与导航生命周期 ==================== */
  function bindDseEvents() {
    if ($('dse-search-input')) {
      $('dse-search-input').addEventListener('input', (e) => {
        uiState.topicSearch = e.target.value;
        C.renderPapersGrid();
      });
    }
    document.querySelectorAll('[data-dse-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.topicsTab = btn.dataset.dseTab;
        C.renderTopicsScreen();
      });
    });
    document.querySelectorAll('[data-dse-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.topicCatFilter = btn.dataset.dseCat;
        document.querySelectorAll('[data-dse-cat]').forEach(b => b.classList.toggle('active', b === btn));
        C.renderPapersGrid();
      });
    });
    document.querySelectorAll('[data-dse-diff]').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.topicDiffFilter = btn.dataset.dseDiff;
        document.querySelectorAll('[data-dse-diff]').forEach(b => b.classList.toggle('active', b === btn));
        C.renderPapersGrid();
      });
    });
    document.querySelectorAll('[data-pb-type]').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.partBTypeFilter = btn.dataset.pbType || 'all';
        C.renderPartBTypesGrid();
      });
    });

    // AI 自定义出题
    if ($('btn-open-custom-paper')) {
      $('btn-open-custom-paper').addEventListener('click', () => {
        $('dse-custom-topic-input').value = '';
        $('modal-dse-custom').classList.add('open');
        setTimeout(() => $('dse-custom-topic-input').focus(), 60);
      });
    }
    if ($('btn-cancel-custom-paper')) {
      $('btn-cancel-custom-paper').addEventListener('click', () => $('modal-dse-custom').classList.remove('open'));
    }
    if ($('btn-confirm-custom-paper')) {
      $('btn-confirm-custom-paper').addEventListener('click', async () => {
        const val = $('dse-custom-topic-input').value.trim();
        if (!val) { host().showToast('请先输入你想练习的话题主题'); return; }
        const btn = $('btn-confirm-custom-paper');
        btn.disabled = true;
        btn.textContent = 'AI 正在生成试卷...';
        const res = await D.generateCustomPaper(val);
        btn.disabled = false;
        btn.textContent = 'AI 生成并开始练习 →';
        $('modal-dse-custom').classList.remove('open');
        if (res && res.ok && res.paper) {
          host().showToast(res.aiLive ? 'AI 实时 HKEAA 试卷已生成！' : '已按主题生成仿真考卷！', 2200);
          C.renderTopicsScreen();
          C.startPartADrill(res.paper.id);
        }
      });
    }

    // DSE 独立评分记录页与报告详情页事件
    if ($('btn-topics-notes')) {
      $('btn-topics-notes').addEventListener('click', () => {
        host().showView('dse-history');
      });
    }
    document.querySelectorAll('[data-dse-hist-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.dseHistModeFilter = btn.dataset.dseHistMode || 'all';
        C.renderDseHistoryScreen();
      });
    });
    if ($('btn-back-from-dse-report')) {
      $('btn-back-from-dse-report').addEventListener('click', () => {
        host().showView(uiState.dseReportReturnView || 'dse-history');
      });
    }

    // 专题训练工作台事件
    if ($('tc-switch-mode-btn')) {
      $('tc-switch-mode-btn').addEventListener('click', () => {
        if (!uiState.drillPaper) return;
        if (uiState.drillMode === 'partA') C.startPartBDrill(uiState.drillPaper.id, 'adaptive');
        else C.startPartADrill(uiState.drillPaper.id);
      });
    }
    document.querySelectorAll('[data-pa-left-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.drillLeftTab = btn.dataset.paLeftTab || 'paper';
        C.renderPartADrillStage();
      });
    });
    if ($('btn-pa-ai-hint')) {
      $('btn-pa-ai-hint').addEventListener('click', async () => {
        if (!uiState.drillPaper) return;
        const btn = $('btn-pa-ai-hint');
        btn.disabled = true;
        btn.textContent = 'AI 生成中...';
        const notes = $('pa-prep-textarea') ? $('pa-prep-textarea').value : '';
        const res = await D.generatePrepGuidance(uiState.drillPaper, notes);
        btn.disabled = false;
        btn.textContent = '✨ AI 破题';
        if (res && res.ok) {
          uiState.drillPrepGuide = res;
          if ($('pa-prep-textarea') && !$('pa-prep-textarea').value.trim() && res.suggestedNoteBullets && res.suggestedNoteBullets.length) {
            $('pa-prep-textarea').value = res.suggestedNoteBullets.map(x => `• ${x}`).join('\n');
            $('pa-prep-textarea')._dirty = true;
            D.savePrepNote(uiState.drillPaper.id, $('pa-prep-textarea').value);
          }
          C.renderPartADrillStage();
          host().showToast(res.aiLive ? 'AI 已生成专属破题思路与高分搭配' : '已加载备考思路与搭配建议', 1800);
        }
      });
    }
    if ($('pa-prep-textarea')) {
      $('pa-prep-textarea').addEventListener('input', (e) => {
        e.target._dirty = true;
        if (uiState.drillPaper) D.savePrepNote(uiState.drillPaper.id, e.target.value);
      });
    }
    document.querySelectorAll('[data-pa-style]').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.drillGroupStyle = btn.dataset.paStyle || 'balanced';
        C.renderPartADrillStage();
      });
    });
    paVoiceCtrl.bind();
    if ($('btn-pa-finish-eval')) {
      $('btn-pa-finish-eval').addEventListener('click', C.finishPartADrillEval);
    }

    // Part B 专项工作台事件
    if ($('btn-pb-replay-q')) {
      $('btn-pb-replay-q').addEventListener('click', () => {
        const q = uiState.drillPbQuestion;
        if (q) host().speakText(`${q.examinerLead || ''} ${q.en}`, 'examiner');
      });
    }
    pbVoiceCtrl.bind();

    // 全真模考选题与大厅设置事件
    document.querySelectorAll('[data-mock-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.mockCatFilter = btn.dataset.mockCat || '全部';
        C.renderMockTopicsScreen();
      });
    });
    document.querySelectorAll('[data-mock-year]').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.mockYearFilter = btn.dataset.mockYear || '全部';
        C.renderMockTopicsScreen();
      });
    });
    if ($('btn-mock-history')) {
      $('btn-mock-history').addEventListener('click', () => {
        host().showView('mock-history');
      });
    }
    document.querySelectorAll('[data-mock-hist-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.mockHistFilter = btn.dataset.mockHistFilter || 'all';
        C.renderMockHistoryScreen();
      });
    });
    if ($('btn-back-from-mock-report')) {
      $('btn-back-from-mock-report').addEventListener('click', () => {
        host().showView(uiState.mockReportReturnView || 'mock-lobby');
      });
    }
    if ($('btn-mr-return')) {
      $('btn-mr-return').addEventListener('click', () => {
        host().showView(uiState.mockReportReturnView || 'mock-lobby');
      });
    }
    if ($('btn-mock-random-enter')) {
      $('btn-mock-random-enter').addEventListener('click', () => {
        uiState.mockSelectedPaperId = 'random';
        host().showView('mock-lobby');
      });
    }
    document.querySelectorAll('[data-mock-pacing]').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.mockPacing = btn.dataset.mockPacing;
        C.renderMockLobbyScreen();
      });
    });
    document.querySelectorAll('[data-mock-style]').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.mockGroupStyle = btn.dataset.mockStyle;
        C.renderMockLobbyScreen();
      });
    });
    if ($('btn-start-mock-exam')) {
      $('btn-start-mock-exam').addEventListener('click', C.startOfficialMockExam);
    }

    // 模考进行中 4 阶段控制事件
    if ($('mp-note-input')) {
      $('mp-note-input').addEventListener('input', (e) => { uiState.mockPrepNotes = e.target.value; });
    }
    if ($('btn-mp-ai-hint')) {
      $('btn-mp-ai-hint').addEventListener('click', async () => {
        if (!uiState.mockPaper) return;
        const btn = $('btn-mp-ai-hint');
        btn.disabled = true;
        btn.textContent = 'AI 提炼中...';
        const res = await D.generatePrepGuidance(uiState.mockPaper, uiState.mockPrepNotes);
        btn.disabled = false;
        btn.textContent = '✨ AI 提炼关键词';
        if (res && res.ok) {
          const lines = (res.suggestedNoteBullets || []).map(x => `• ${x}`).join('\n');
          const cur = $('mp-note-input') ? $('mp-note-input').value.trim() : '';
          const nextVal = cur ? `${cur}\n${lines}` : lines;
          uiState.mockPrepNotes = nextVal;
          if ($('mp-note-input')) $('mp-note-input').value = nextVal;
          host().showToast(res.aiLive ? 'AI 已提炼备考要点填入笔记卡' : '已填入核心关键词提示', 1800);
        }
      });
    }
    if ($('btn-mp-enter-pa')) {
      $('btn-mp-enter-pa').addEventListener('click', () => C.enterMockStage('partA'));
    }
    if ($('btn-mock-top-next')) {
      $('btn-mock-top-next').addEventListener('click', () => {
        if (uiState.mockStage === 'prep') C.enterMockStage('partA');
        else if (uiState.mockStage === 'partA') C.enterMockStage('partB');
        else if (uiState.mockStage === 'partB') C.finalizeMockSubmission(mpbVoiceCtrl.getDraft().trim() || uiState.mockPartBTranscript);
      });
    }
    mpaVoiceCtrl.bind();
    if ($('btn-mpb-replay')) {
      $('btn-mpb-replay').addEventListener('click', () => {
        if (uiState.mockPartBQuestion) host().speakText(uiState.mockPartBQuestion.en, 'examiner');
      });
    }
    mpbVoiceCtrl.bind();
  }

  function onViewEnter(viewKey) {
    if (viewKey === 'topics') C.renderTopicsScreen();
    else if (viewKey === 'topic-chat') C.renderTopicWorkbench();
    else if (viewKey === 'dse-history') C.renderDseHistoryScreen();
    else if (viewKey === 'dse-report') C.renderDseReportScreen();
    else if (viewKey === 'mock-topics') C.renderMockTopicsScreen();
    else if (viewKey === 'mock-lobby') C.renderMockLobbyScreen();
    else if (viewKey === 'mock-history') C.renderMockHistoryScreen();
  }

  function onViewLeave() {
    clearAllTimers();
    if (host().stopActiveRecorder) host().stopActiveRecorder(false);
    uiState.drillMicActive = false;
    uiState.mockMicActive = false;
  }


  Object.assign(DseUi, {
    init: bindDseEvents,
    onViewEnter,
    onViewLeave,
    openOfficialMockReport: C.openOfficialMockReport
  });
})(window);
