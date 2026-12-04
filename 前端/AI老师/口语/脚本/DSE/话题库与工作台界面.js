/**
 * DSE 话题突破库与训练工作台视图控制 (前端/AI老师/口语/脚本/DSE/话题库与工作台界面.js)
 */
(function (global) {
  'use strict';
  const C = global.DseUi._ctx;
  const { D, $, esc, host, fmtTime, fmtBand, MIC_SVG, SPK_SVG, uiState, paVoiceCtrl, pbVoiceCtrl, clearAllTimers } = C;

  const _NS = C;

  const renderPartASeatsBar = (...a) => _NS.renderPartASeatsBar(...a);
  const renderPartACoachBar = (...a) => _NS.renderPartACoachBar(...a);
  const buildPartAWelcomeHtml = (...a) => _NS.buildPartAWelcomeHtml(...a);
  const renderDiscussionBubbleHtml = (...a) => _NS.renderDiscussionBubbleHtml(...a);
  const wireBubbleReplay = (...a) => _NS.wireBubbleReplay(...a);
  const advancePartADiscussion = (...a) => _NS.advancePartADiscussion(...a);
  const renderPartAReportHtml = (...a) => _NS.renderPartAReportHtml(...a);
  const wireReportInteractions = (...a) => _NS.wireReportInteractions(...a);
  const renderPartBDrillStage = (...a) => _NS.renderPartBDrillStage(...a);

  /* ==================== 1. 话题与题型专项库 (#view-topics) ==================== */
  function renderTopicsScreen() {
    C.syncAiBadge('topics-ai-badge');
    const ctx = D.getGradeContext();
    if ($('topics-std-pill')) {
      $('topics-std-pill').textContent = ctx.std.shortLabel;
    }

    document.querySelectorAll('[data-dse-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.dseTab === uiState.topicsTab);
    });

    if (uiState.topicsTab === 'papers') {
      $('dse-papers-pane').style.display = 'grid';
      $('dse-pbtypes-pane').style.display = 'none';
      $('topics-filter-controls').style.display = 'flex';
      if ($('partb-filter-controls')) $('partb-filter-controls').style.display = 'none';
      renderPapersGrid();
    } else {
      $('dse-papers-pane').style.display = 'none';
      $('dse-pbtypes-pane').style.display = 'grid';
      $('topics-filter-controls').style.display = 'none';
      if ($('partb-filter-controls')) $('partb-filter-controls').style.display = 'flex';
      renderPartBTypesGrid();
    }
  }

  function getFilteredPapers(catFilter, diffFilter, keyword = '') {
    const kw = String(keyword || '').trim().toLowerCase();
    return D.getAllPapers().filter(p => {
      if (catFilter !== '全部' && p.category !== catFilter) return false;
      if (diffFilter !== '全部' && p.difficulty !== diffFilter) return false;
      if (kw) {
        const hay = `${p.titleEn} ${p.titleZh} ${p.category} ${p.stimulusTitle}`.toLowerCase();
        if (hay.indexOf(kw) === -1) return false;
      }
      return true;
    });
  }

  function getFilteredMockPapers(catFilter, yearFilter) {
    const list = typeof D.getAllMockPapers === 'function' ? D.getAllMockPapers() : D.getAllPapers();
    return list.filter(p => {
      if (catFilter && catFilter !== '全部' && p.category !== catFilter) return false;
      if (yearFilter && yearFilter !== '全部') {
        const y = Number(p.year || 0);
        if (yearFilter === '2019-2016') {
          if (y < 2016 || y > 2019) return false;
        } else if (yearFilter === '2015-2012') {
          if (y < 2012 || y > 2015) return false;
        } else if (String(p.year || '') !== yearFilter) {
          return false;
        }
      }
      return true;
    });
  }

  function renderPaperTopHtml(p) {
    const diffClsMap = { '基础巩固': 'green', '进阶冲星': 'blue', '5**挑战': 'purple' };
    const dCls = diffClsMap[p.difficulty] || 'blue';
    const shortCode = String(p.code || '').replace(/^DSE Paper 4\s*·\s*/i, '');
    return `
      <div class="dse-paper-top">
        <span class="dse-paper-code"><span>${esc(shortCode ? `${shortCode} · ${p.category}` : p.category)}</span></span>
        <span class="dse-diff-tag ${dCls}">${esc(p.difficulty)}</span>
      </div>`;
  }

  function renderPapersGrid() {
    const grid = $('dse-papers-pane');
    if (!grid) return;
    const list = getFilteredPapers(uiState.topicCatFilter, uiState.topicDiffFilter, uiState.topicSearch);

    if (!list.length) {
      grid.innerHTML = `
        <div class="dse-empty-box" style="grid-column:1/-1;">
          <div style="font-size:24px;font-weight:700;color:#1e293b;">没有匹配的 DSE 仿真卷</div>
          <div style="font-size:18px;color:#64748b;margin-top:8px;">试试清空搜索条件，或点击左侧「✨ AI 定制命题」即时生成一套专属 Paper 4！</div>
        </div>`;
      return;
    }

    const getStatusCls = (st) => st === 'in_progress' ? 'is-resume' : (st === 'completed' ? 'is-done' : '');
    const getPaperBtnText = (prefix, idleText, st) => {
      if (st === 'in_progress') return `${prefix} 继续练习`;
      if (st === 'completed') return `${prefix} 再次练习`;
      return idleText;
    };

    grid.innerHTML = list.map(p => {
      const stA = D.getDrillState ? D.getDrillState(`${p.id}::partA`).status : 'idle';
      const stB = D.getDrillState ? D.getDrillState(`${p.id}::partB`).status : 'idle';
      return `
        <div class="dse-paper-card">
          <div>
            ${renderPaperTopHtml(p)}
            <div class="dse-paper-title-zh">${esc(p.titleZh)}</div>
            <div class="dse-paper-title-en" title="${esc(p.titleEn)}">${esc(p.titleEn)}</div>
          </div>
          <div class="dse-paper-actions">
            <button type="button" class="dse-btn-pa ${getStatusCls(stA)}" data-launch-pa="${esc(p.id)}">${esc(getPaperBtnText('Part A', 'Part A 小组讨论', stA))}</button>
            <button type="button" class="dse-btn-pb ${getStatusCls(stB)}" data-launch-pb="${esc(p.id)}">${esc(getPaperBtnText('Part B', 'Part B 个人短讲', stB))}</button>
          </div>
        </div>`;
    }).join('');

    grid.querySelectorAll('[data-launch-pa]').forEach(btn => {
      btn.addEventListener('click', () => startPartADrill(btn.dataset.launchPa));
    });
    grid.querySelectorAll('[data-launch-pb]').forEach(btn => {
      btn.addEventListener('click', () => startPartBDrill(btn.dataset.launchPb, 'adaptive'));
    });
  }

  function renderPartBTypesGrid() {
    const grid = $('dse-pbtypes-pane');
    if (!grid) return;

    const activeType = uiState.partBTypeFilter || 'all';
    document.querySelectorAll('[data-pb-type]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.pbType === activeType);
    });

    const allDrills = typeof D.getAllPartBDrills === 'function' ? D.getAllPartBDrills() : [];
    const list = activeType === 'all'
      ? allDrills
      : allDrills.filter(d => d.typeId === activeType);

    if ($('partb-drill-count')) {
      $('partb-drill-count').textContent = `共 ${list.length} 道练习`;
    }

    grid.innerHTML = list.map(q => {
      const st = D.getDrillState ? D.getDrillState(q.id).status : 'idle';
      const btnCls = st === 'in_progress' ? 'is-resume' : (st === 'completed' ? 'is-done' : '');
      const btnText = st === 'in_progress' ? '继续练习' : (st === 'completed' ? '再次练习' : '开始练习');
      return `
        <div class="dse-pbtype-card">
          <div>
            <div class="dse-paper-top">
              <span class="dse-paper-code">${esc(`${q.paperCode} · ${q.category}`)}</span>
              <button type="button" class="dse-pb-type-pill" data-pb-chip-filter="${esc(q.typeId)}">${esc(q.typeLabel)}</button>
            </div>
            <div class="dse-paper-title-zh dse-pbq-title-zh">${esc(q.zh || q.paperTitleZh || '')}</div>
            <div class="dse-paper-title-en dse-pbq-title-en">${esc(q.en)}</div>
          </div>
          <button type="button" class="dse-btn-pb-type ${btnCls}" data-drill-paper="${esc(q.paperId)}" data-drill-qidx="${esc(q.qIdx)}">
            ${esc(btnText)}
          </button>
        </div>`;
    }).join('');

    grid.querySelectorAll('[data-pb-chip-filter]').forEach(chip => {
      chip.addEventListener('click', () => {
        uiState.partBTypeFilter = chip.dataset.pbChipFilter || 'all';
        renderPartBTypesGrid();
      });
    });

    grid.querySelectorAll('[data-drill-paper]').forEach(btn => {
      btn.addEventListener('click', () => {
        startPartBDrill(btn.dataset.drillPaper, Number(btn.dataset.drillQidx) || 0);
      });
    });
  }

  /* ==================== 2. 专题训练工作台 (#view-topic-chat · Part A / Part B) ==================== */
  function startPartADrill(paperId) {
    const paper = D.getPaperById(paperId);
    if (!paper) return;
    clearAllTimers();
    if (host().stopActiveRecorder) host().stopActiveRecorder(false);
    uiState.drillMode = 'partA';
    uiState.drillBusy = false;
    uiState.drillSessionId = String(Date.now());
    uiState.drillPaper = paper;
    uiState.drillLeftTab = 'paper';
    uiState.drillPrepGuide = paper.prepGuide || null;
    uiState.drillCoveredBullets = [];
    uiState.drillActiveBullets = [];
    uiState.drillFocusBullet = null;
    uiState.drillTurns = [];
    uiState.drillActivePeer = null;
    uiState.drillCoachTip = '';
    uiState.drillSuggestedStems = [];
    uiState.drillActiveStem = '';
    uiState.drillMicActive = false;
    uiState.drillReport = null;
    paVoiceCtrl.reset(true);
    if (D.markDrillProgress && D.getDrillState(`${paper.id}::partA`).status !== 'completed') {
      D.markDrillProgress(`${paper.id}::partA`, 'in_progress');
    }
    host().showView('topic-chat');
    renderTopicWorkbench();
  }

  function resolveBaselineAssessmentFromHistory(paper) {
    const qs = (paper && paper.partBQuestions) || [];
    const mockHist = typeof D.loadMockHistory === 'function' ? D.loadMockHistory() : [];
    const drillHist = typeof D.loadDrillHistory === 'function' ? D.loadDrillHistory() : [];
    const combined = [...mockHist, ...drillHist].filter(h => h && h.total28 != null);
    if (!combined.length || typeof D.assessCandidatePartALevel !== 'function') {
      return null;
    }
    const recent = combined.slice(0, 3);
    const avgTot = recent.reduce((acc, r) => acc + Number(r.total28 || 0), 0) / recent.length;
    const avgBand = Math.max(1, Math.min(7, Math.round(avgTot / 4)));
    let rankedIdx = 0;
    if (qs.length > 1 && typeof D.scorePartBQuestionComplexity === 'function') {
      const ranked = qs
        .map((item, idx) => ({ idx, c: D.scorePartBQuestionComplexity(item) }))
        .sort((a, b) => a.c - b.c)
        .map(x => x.idx);
      const pos = avgBand <= 2 ? 0 : (avgBand <= 4 ? Math.floor((ranked.length - 1) * 0.5) : ranked.length - 1);
      rankedIdx = ranked[Math.max(0, Math.min(ranked.length - 1, pos))];
    }
    const tierLabel = avgBand <= 2 ? 'Tier 1 · 基础直答档 (Band 1–2)'
      : (avgBand <= 3 ? 'Tier 2 · 原因展开档 (Band 3)'
        : (avgBand <= 5 ? 'Tier 3 · 对比论证档 (Band 4–5)' : 'Tier 4 · 高阶思辨档 (Band 6–7)'));
    return {
      estimatedBand: avgBand,
      tierLabel,
      recommendedIdx: rankedIdx,
      rationaleZh: `根据你近期 ${recent.length} 次 DSE 评分记录（均分约 Band ${avgBand}/7），智能匹配对应难度题型，避免每次重复第 1 题。`
    };
  }

  function startPartBDrill(paperId, qIdx = 0) {
    const paper = D.getPaperById(paperId);
    if (!paper) return;
    clearAllTimers();
    if (host().stopActiveRecorder) host().stopActiveRecorder(false);
    uiState.drillMicActive = false;
    const qs = paper.partBQuestions || [];
    const fallbackQ = (D.DSE_PAPERS && D.DSE_PAPERS[0] && D.DSE_PAPERS[0].partBQuestions && D.DSE_PAPERS[0].partBQuestions[0]) || { id: 'pb_fallback', typeId: 'opinion', typeLabel: '立场观点型', en: 'Do you think Hong Kong students need more support with time management?', zh: '你认为香港学生需要更多时间管理方面的支持吗？' };

    let resolvedIdx = 0;
    let assessment = null;
    if (qIdx === 'adaptive') {
      const hasSessionPartA = uiState.drillPaper && uiState.drillPaper.id === paper.id && uiState.drillTurns.some(t => t.role === 'candidate');
      if (hasSessionPartA && typeof D.assessCandidatePartALevel === 'function') {
        assessment = D.assessCandidatePartALevel({
          paper,
          turnHistory: uiState.drillTurns,
          coveredBullets: uiState.drillCoveredBullets,
          prepNotes: $('pa-prep-textarea') ? $('pa-prep-textarea').value : ''
        });
        resolvedIdx = assessment.recommendedIdx || 0;
      } else {
        assessment = resolveBaselineAssessmentFromHistory(paper);
        resolvedIdx = assessment ? (assessment.recommendedIdx || 0) : 0;
      }
    } else {
      resolvedIdx = Number(qIdx) || 0;
    }
    const safeIdx = Math.max(0, Math.min(qs.length - 1, resolvedIdx));
    const q = qs[safeIdx] || fallbackQ;
    uiState.drillMode = 'partB';
    uiState.drillPaper = paper;
    uiState.drillPbQuestion = q;
    uiState.drillPbAssessment = assessment;
    uiState.drillPbAdaptiveIdx = assessment ? safeIdx : null;
    uiState.drillPbTimerSec = 60;
    uiState.drillPbStartTs = 0;
    uiState.drillPbElapsed = 0;
    uiState.drillPbFollowUpAsked = false;
    uiState.drillPbBusy = false;
    uiState.drillPbTurns = [];
    uiState.drillPbReport = null;
    pbVoiceCtrl.reset(true);
    if (D.markDrillProgress) {
      if (q && q.id && D.getDrillState(q.id).status !== 'completed') {
        D.markDrillProgress(q.id, 'in_progress');
      }
      if (D.getDrillState(`${paper.id}::partB`).status !== 'completed') {
        D.markDrillProgress(`${paper.id}::partB`, 'in_progress');
      }
    }
    host().showView('topic-chat');
    renderTopicWorkbench();
    host().speakText(`${q.examinerLead || ''} ${q.en}`, 'examiner');
  }

  function renderTopicWorkbench() {
    const paper = uiState.drillPaper;
    if (!paper) return;

    $('tc-paper-title').textContent = paper.titleZh;
    const badge = $('tc-mode-badge');
    if (uiState.drillMode === 'partA') {
      badge.textContent = 'Part A · 四人小组互动';
      badge.className = 'dse-mode-badge blue';
      if ($('tc-switch-mode-btn')) $('tc-switch-mode-btn').textContent = '切换练本卷 Part B';
      if ($('btn-pa-finish-eval')) $('btn-pa-finish-eval').style.display = 'inline-flex';
      $('tc-stage-parta').style.display = 'grid';
      $('tc-stage-partb').style.display = 'none';
      renderPartADrillStage();
    } else {
      badge.textContent = `Part B · ${(uiState.drillPbQuestion && uiState.drillPbQuestion.typeLabel) || '1分钟个人短讲'}`;
      badge.className = 'dse-mode-badge purple';
      if ($('tc-switch-mode-btn')) $('tc-switch-mode-btn').textContent = '切换练本卷 Part A';
      if ($('btn-pa-finish-eval')) $('btn-pa-finish-eval').style.display = 'none';
      $('tc-stage-parta').style.display = 'none';
      $('tc-stage-partb').style.display = 'grid';
      renderPartBDrillStage();
    }
  }

  function renderPartABulletsList(containerEl, {
    bullets = [],
    coveredBullets = [],
    activeBullets = [],
    focusBullet = null,
    currentBullet = null,
    variant = 'drill',
    onFocusToggle = null
  } = {}) {
    if (!containerEl) return;
    const isMock = variant === 'mock';
    const baseCls = isMock ? 'dse-mpa-bullet' : 'dse-bullet-item';
    const doneCls = isMock ? 'done' : 'covered';
    containerEl.innerHTML = (bullets || []).map((b, idx) => {
      const isDone = coveredBullets.includes(idx);
      const isFocused = focusBullet === idx;
      const isInProg = !isDone && (activeBullets.includes(idx) || currentBullet === idx);
      const isCurrent = currentBullet === idx;
      let tagHtml = '';
      if (isFocused) {
        tagHtml = '<span class="dse-bullet-tag focus">已聚焦</span>';
      } else if (isDone) {
        tagHtml = '';
      } else if (isCurrent) {
        tagHtml = '<span class="dse-bullet-tag live">讨论中</span>';
      } else if (isInProg) {
        tagHtml = '<span class="dse-bullet-tag wait">待表态</span>';
      }
      const clsList = [baseCls];
      if (isDone) clsList.push(doneCls);
      else if (isInProg || isFocused) clsList.push('in-progress');
      if (isFocused) clsList.push('focused');

      if (isMock) {
        return `<button type="button" class="${clsList.join(' ')}" data-pa-bullet-idx="${idx}" title="点击可设为下轮讨论聚焦点"><span>${isDone ? '✓' : (idx + 1)}</span><span style="flex:1;">${esc(b)}</span>${tagHtml}</button>`;
      }
      return `
        <button type="button" class="${clsList.join(' ')}" data-pa-bullet-idx="${idx}" title="点击可锁定为下轮重点讨论议纲">
          <span class="dse-bullet-check">${isDone ? '✓' : (idx + 1)}</span>
          <span style="flex:1;">${esc(b)}</span>
          ${tagHtml}
        </button>`;
    }).join('');

    if (typeof onFocusToggle === 'function') {
      containerEl.querySelectorAll('[data-pa-bullet-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          onFocusToggle(Number(btn.dataset.paBulletIdx));
        });
      });
    }
  }

  function renderPartADrillStage() {
    const p = uiState.drillPaper;
    if (!p) return;

    document.querySelectorAll('[data-pa-left-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.paLeftTab === uiState.drillLeftTab);
    });
    if ($('pa-tab-paper')) $('pa-tab-paper').style.display = uiState.drillLeftTab === 'paper' ? 'flex' : 'none';
    if ($('pa-tab-notes')) $('pa-tab-notes').style.display = uiState.drillLeftTab === 'notes' ? 'flex' : 'none';
    if ($('btn-pa-ai-hint')) $('btn-pa-ai-hint').style.display = uiState.drillLeftTab === 'notes' ? 'inline-flex' : 'none';

    const lastTurnWithBullet = [...uiState.drillTurns].reverse().find(t => typeof t.bulletIdx === 'number');
    const curBulletIdx = lastTurnWithBullet ? lastTurnWithBullet.bulletIdx : (uiState.drillActiveBullets.length ? uiState.drillActiveBullets[uiState.drillActiveBullets.length - 1] : null);

    // 左侧考卷资料 + 议纲状态与焦点引导
    $('pa-stimulus-title').textContent = p.stimulusTitle;
    $('pa-stimulus-body').innerHTML = String(p.stimulusBody || '').split(/\n\n+/).map(para => `<p>${esc(para)}</p>`).join('');
    $('pa-task-prompt').textContent = p.partATaskPrompt;
    renderPartABulletsList($('pa-bullets-list'), {
      bullets: p.partABullets || [],
      coveredBullets: uiState.drillCoveredBullets,
      activeBullets: uiState.drillActiveBullets,
      focusBullet: uiState.drillFocusBullet,
      currentBullet: curBulletIdx,
      variant: 'drill',
      onFocusToggle: (i) => {
        const next = uiState.drillFocusBullet === i ? null : i;
        uiState.drillFocusBullet = next;
        renderPartADrillStage();
        host().showToast(
          next !== null
            ? `已聚焦第 ${next + 1} 条议纲，下一轮组员将围绕此要点展开`
            : '已取消手动聚焦，恢复按讨论深度自动推进',
          1800
        );
      }
    });

    // 备考笔记区 + AI 备考思路搭配
    const noteArea = $('pa-prep-textarea');
    if (noteArea && noteArea.value !== D.loadPrepNote(p.id) && !noteArea._dirty) {
      noteArea.value = D.loadPrepNote(p.id);
    }
    const guide = uiState.drillPrepGuide || p.prepGuide;
    const guideBox = $('pa-prep-guide-box');
    if (guideBox && guide) {
      guideBox.innerHTML = `
        <div style="font-weight:700;color:#2f63eb;margin-bottom:8px;">${p.corpusNum ? '话题语料核心句型参考' : '破题角度参考'}</div>
        ${(guide.angles || []).map(a => `<div style="margin-bottom:5px;color:#334155;">• ${esc(a)}</div>`).join('')}
        <div style="font-weight:700;color:#6d28d9;margin:12px 0 8px;">${p.corpusNum ? '语料重点词汇搭配（点击写入笔记）' : '5** 加分短语搭配（点击写入笔记）'}</div>
        <div class="dse-colloc-wrap">${(guide.collocations || []).map(c => `<button type="button" class="dse-colloc-chip" data-add-colloc="${esc(c)}">+ ${esc(c)}</button>`).join('')}</div>`;
      guideBox.querySelectorAll('[data-add-colloc]').forEach(chip => {
        chip.addEventListener('click', () => {
          const phrase = String(chip.dataset.addColloc || '').split('(')[0].trim();
          const area = $('pa-prep-textarea');
          if (!area) return;
          area.value = area.value.trim() ? `${area.value.trim()}\n• ${phrase}` : `• ${phrase}`;
          area._dirty = true;
          D.savePrepNote(p.id, area.value);
          host().showToast(`已填入笔记：${phrase}`, 1400);
        });
      });
    }

    // 右侧同组风格胶囊与实时辅助开关同步
    document.querySelectorAll('[data-pa-style]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.paStyle === uiState.drillGroupStyle);
    });
    if ($('btn-pa-toggle-coach')) {
      $('btn-pa-toggle-coach').classList.toggle('active', !!uiState.drillShowCoach);
    }

    const totalBullets = (p.partABullets || []).length || 4;
    const progressPill = $('pa-progress-pill');
    if (progressPill) {
      if (uiState.drillTurns.length) {
        const focusLabel = curBulletIdx !== null ? `当前第 ${curBulletIdx + 1} 条 · ` : '';
        progressPill.textContent = `第 ${uiState.drillTurns.length} 轮 · ${focusLabel}个人覆盖 ${uiState.drillCoveredBullets.length}/${totalBullets}`;
        progressPill.style.display = 'inline-flex';
      } else {
        progressPill.style.display = 'none';
      }
    }

    // 四人研讨席位栏
    renderPartASeatsBar();

    // 对话流或评分报告
    const stream = $('pa-chat-stream');
    const coachBar = $('pa-coach-bar');
    const passBtn = $('btn-pa-pass-turn');
    if (uiState.drillReport) {
      stream.innerHTML = renderPartAReportHtml(uiState.drillReport);
      wireReportInteractions(stream, uiState.drillReport.modelTurn);
      if (coachBar) coachBar.style.display = 'none';
      if (passBtn) passBtn.style.display = 'none';
      $('pa-input-controls').style.display = 'none';
      return;
    }

    $('pa-input-controls').style.display = 'flex';
    if (passBtn) {
      passBtn.style.display = uiState.drillTurns.length ? 'inline-flex' : 'none';
      passBtn.disabled = !!uiState.drillBusy;
    }

    if (!uiState.drillTurns.length) {
      if (uiState.drillBusy) {
        stream.innerHTML = `<div class="dse-turn-loading">AI 同组考生 Bosco 正在准备破冰开场...</div>`;
      } else {
        stream.innerHTML = buildPartAWelcomeHtml('btn-pa-peer-open');
        if ($('btn-pa-peer-open')) {
          $('btn-pa-peer-open').addEventListener('click', () => {
            if (host().stopAllAudio) host().stopAllAudio();
            advancePartADiscussion('');
          });
        }
      }
    } else {
      stream.innerHTML = uiState.drillTurns.map((t, idx) => renderDiscussionBubbleHtml(t, idx, { showZh: !!uiState.drillShowCoach })).join('')
        + (uiState.drillBusy ? `<div class="dse-turn-loading">正在结合你的发言内容与考场轮流节奏，安排下一位同学接话...</div>` : '');
      stream.scrollTop = stream.scrollHeight;
      wireBubbleReplay(stream, uiState.drillTurns, (pid) => {
        uiState.drillActivePeer = pid;
        renderPartASeatsBar();
      });
    }

    renderPartACoachBar();
    paVoiceCtrl.sync();
  }


  Object.assign(_NS, { renderTopicsScreen, getFilteredPapers, getFilteredMockPapers, renderPaperTopHtml, renderPapersGrid, renderPartBTypesGrid, startPartADrill, resolveBaselineAssessmentFromHistory, startPartBDrill, renderTopicWorkbench, renderPartABulletsList, renderPartADrillStage });
})(window);
