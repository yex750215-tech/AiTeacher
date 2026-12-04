/**
 * HKDSE 话题练习库、Part A 四人小组互动台与 Part B 个人短讲工作台
 */
(function (global) {
  'use strict';
  const C = global.DseUi._ctx;
  const { D, $, esc, host, fmtTime, fmtBand, MIC_SVG, SPK_SVG, uiState, paVoiceCtrl, pbVoiceCtrl, clearAllTimers } = C;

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
    uiState.drillPaper = paper;
    uiState.drillLeftTab = 'paper';
    uiState.drillPrepGuide = paper.prepGuide || null;
    uiState.drillCoveredBullets = [];
    uiState.drillTurns = [];
    uiState.drillActivePeer = null;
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
      if ($('tc-switch-mode-btn')) $('tc-switch-mode-btn').textContent = '切换练本卷 Part B →';
      if ($('btn-pa-finish-eval')) $('btn-pa-finish-eval').style.display = 'inline-flex';
      $('tc-stage-parta').style.display = 'grid';
      $('tc-stage-partb').style.display = 'none';
      renderPartADrillStage();
    } else {
      badge.textContent = `Part B · ${(uiState.drillPbQuestion && uiState.drillPbQuestion.typeLabel) || '1分钟个人短讲'}`;
      badge.className = 'dse-mode-badge purple';
      if ($('tc-switch-mode-btn')) $('tc-switch-mode-btn').textContent = '切换练本卷 Part A →';
      if ($('btn-pa-finish-eval')) $('btn-pa-finish-eval').style.display = 'none';
      $('tc-stage-parta').style.display = 'none';
      $('tc-stage-partb').style.display = 'grid';
      renderPartBDrillStage();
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

    // 左侧考卷资料 + 议纲勾选
    $('pa-stimulus-title').textContent = p.stimulusTitle;
    $('pa-stimulus-body').innerHTML = String(p.stimulusBody || '').split(/\n\n+/).map(para => `<p>${esc(para)}</p>`).join('');
    $('pa-task-prompt').textContent = p.partATaskPrompt;
    $('pa-bullets-list').innerHTML = (p.partABullets || []).map((b, idx) => {
      const done = uiState.drillCoveredBullets.includes(idx);
      return `
        <button type="button" class="dse-bullet-item ${done ? 'covered' : ''}" data-toggle-pa-bullet="${idx}">
          <span class="dse-bullet-check">${done ? '✓' : (idx + 1)}</span>
          <span>${esc(b)}</span>
        </button>`;
    }).join('');
    $('pa-bullets-list').querySelectorAll('[data-toggle-pa-bullet]').forEach(btn => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.togglePaBullet);
        if (uiState.drillCoveredBullets.includes(i)) {
          uiState.drillCoveredBullets = uiState.drillCoveredBullets.filter(x => x !== i);
        } else {
          uiState.drillCoveredBullets.push(i);
        }
        renderPartADrillStage();
      });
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

    // 右侧同组风格胶囊同步
    document.querySelectorAll('[data-pa-style]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.paStyle === uiState.drillGroupStyle);
    });

    // 四人研讨席位栏
    const seatsEl = $('pa-seats-bar');
    seatsEl.innerHTML = `
      <div class="dse-seat-pill you ${!uiState.drillActivePeer ? 'active-you' : ''}">
        <span class="dse-seat-av" style="background:#2f63eb;color:#fff;">你</span>
        <div style="min-width:0;">
          <div class="dse-seat-name">Candidate A</div>
          <div class="dse-seat-tag">本人考席</div>
        </div>
      </div>
      ${D.DSE_PEERS.map(peer => `
        <div class="dse-seat-pill ${uiState.drillActivePeer === peer.id ? 'speaking' : ''}">
          <span class="dse-seat-av" style="background:${peer.avatarBg};color:${peer.avatarColor};">
            ${peer.avatar ? `<img src="${esc(peer.avatar)}" alt="${esc(peer.name)}" />` : esc(peer.initials)}
          </span>
          <div style="min-width:0;">
            <div class="dse-seat-name">${esc(peer.name)} (${esc(peer.candidateCode.slice(-1))})</div>
            <div class="dse-seat-tag">${esc(peer.zhTag)}</div>
          </div>
        </div>`).join('')}
    `;

    // 对话流或评分报告
    const stream = $('pa-chat-stream');
    if (uiState.drillReport) {
      stream.innerHTML = renderPartAReportHtml(uiState.drillReport);
      wireReportInteractions(stream, uiState.drillReport.modelTurn);
      $('pa-input-controls').style.display = 'none';
      return;
    }

    $('pa-input-controls').style.display = 'flex';

    if (!uiState.drillTurns.length) {
      stream.innerHTML = buildPartAWelcomeHtml('btn-pa-peer-open');
      if ($('btn-pa-peer-open')) {
        $('btn-pa-peer-open').addEventListener('click', () => advancePartADiscussion(''));
      }
    } else {
      stream.innerHTML = uiState.drillTurns.map((t, idx) => renderDiscussionBubbleHtml(t, idx)).join('')
        + (uiState.drillBusy ? `<div class="dse-turn-loading">正在结合你的发言内容与考场轮流节奏，安排下一位同学接话...</div>` : '');
      stream.scrollTop = stream.scrollHeight;
      wireBubbleReplay(stream, uiState.drillTurns);
    }

    paVoiceCtrl.sync();
  }

  /**
   * 构造 Part A 小组讨论就绪欢迎卡（分项练与全真模考共用）。
   * @param {string} openBtnId “Bosco 率先发言”按钮 DOM ID
   * @returns {string}
   */
  function buildPartAWelcomeHtml(openBtnId) {
    return `
        <div class="dse-pa-welcome">
          <div class="dse-pa-welcome-icon" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              <path d="M8 9h8"/>
              <path d="M8 13h5"/>
            </svg>
          </div>
          <div class="dse-pa-welcome-title">小组讨论已就绪</div>
          <div class="dse-pa-welcome-sub">点击下方麦克风直接开场，或让 Bosco 率先发言</div>
          <button type="button" id="${openBtnId}" class="dse-pa-welcome-btn">
            ▶ Bosco 率先发言
          </button>
        </div>`;
  }

  function renderDiscussionBubbleHtml(t, idx) {
    const isYou = t.role === 'candidate';
    const peer = D.DSE_PEERS.find(p => p.id === t.peerId);
    const badgeColor = isYou ? '#2f63eb' : (peer ? peer.avatarColor : '#475569');
    return `
      <div class="dse-turn-row ${isYou ? 'you' : 'peer'}">
        <div class="dse-turn-head">
          <span class="dse-turn-badge" style="background:${badgeColor}18;color:${badgeColor};">${esc(t.speakerLabel)}</span>
          ${!isYou ? `<button type="button" class="dse-mini-spk" data-replay-turn="${idx}" title="朗读此句">${SPK_SVG}</button>` : ''}
        </div>
        <div class="dse-turn-bubble ${isYou ? 'you' : 'peer'}">${esc(t.text)}</div>
      </div>`;
  }

  function wireBubbleReplay(container, list) {
    container.querySelectorAll('[data-replay-turn]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = list[Number(btn.dataset.replayTurn)];
        if (!item) return;
        const peer = D.DSE_PEERS.find(p => p.id === item.peerId);
        host().speakText(item.text, peer ? peer.voicePersona : 'bosco');
      });
    });
  }

  async function advancePartADiscussion(studentText, voiceMeta = null, opts = {}) {
    if (uiState.drillBusy || !uiState.drillPaper) return;
    const passTurn = Boolean(opts && opts.passTurn);
    const clean = String(studentText || '').trim();
    if (clean) {
      uiState.drillTurns.push({
        role: 'candidate',
        speakerLabel: 'Candidate A · 你',
        text: clean,
        audioMeta: voiceMeta || null
      });
    }
    uiState.drillBusy = true;
    renderPartADrillStage();

    const roundIdx = uiState.drillTurns.filter(t => t.role === 'candidate').length - (clean ? 1 : 0);
    const res = await D.stepPartADiscussion({
      paper: uiState.drillPaper,
      groupStyle: uiState.drillGroupStyle,
      prepNotes: $('pa-prep-textarea') ? $('pa-prep-textarea').value : '',
      turnHistory: uiState.drillTurns,
      studentTurn: clean,
      coveredBullets: uiState.drillCoveredBullets,
      roundIdx: Math.max(0, roundIdx),
      passTurn
    });

    uiState.drillBusy = false;
    if (res && res.ok) {
      uiState.drillCoveredBullets = res.coveredBullets || uiState.drillCoveredBullets;
      // 一次严格只有一位同学发言，杜绝同时弹出两个气泡
      const singleTurn = (res.peerTurns || [])[0];
      if (singleTurn) {
        uiState.drillTurns.push({
          role: 'peer',
          peerId: singleTurn.peerId,
          speakerLabel: singleTurn.speakerLabel,
          text: singleTurn.text,
          zhSummary: singleTurn.zhSummary
        });
        uiState.drillActivePeer = singleTurn.peerId;
        const peerObj = D.DSE_PEERS.find(p => p.id === singleTurn.peerId);
        host().speakText(singleTurn.text, peerObj ? peerObj.voicePersona : 'bosco', () => {
          uiState.drillActivePeer = null;
          if ($('pa-seats-bar')) renderPartADrillStage();
        });
      }
    }
    renderPartADrillStage();
  }

  async function finishPartADrillEval() {
    const candidateCount = uiState.drillTurns.filter(t => t.role === 'candidate').length;
    if (!candidateCount) {
      host().showToast('请先至少发言 1 轮参与讨论，再进行 0–7 分详批哦');
      return;
    }
    await paVoiceCtrl.stopForEval();
    uiState.drillBusy = true;
    const evalBtn = $('btn-pa-finish-eval');
    if (evalBtn) {
      evalBtn.disabled = true;
      evalBtn.textContent = 'AI 评核中...';
    }
    $('pa-chat-stream').innerHTML = `<div class="dse-turn-loading" style="padding:40px;">AI 考官正在按 HKEAA Paper 4 四维 0–7 量表精评你的小组互动表现...</div>`;
    const rep = await D.evaluatePartADrill({
      paper: uiState.drillPaper,
      turnHistory: uiState.drillTurns,
      prepNotes: $('pa-prep-textarea') ? $('pa-prep-textarea').value : '',
      coveredBullets: uiState.drillCoveredBullets
    });
    uiState.drillBusy = false;
    if (evalBtn) {
      evalBtn.disabled = false;
      evalBtn.textContent = '结束练习';
    }
    uiState.drillReport = null;
    const savedRep = (D.saveDrillHistoryItem && D.saveDrillHistoryItem(rep)) || rep;
    if (D.markDrillProgress && uiState.drillPaper) {
      D.markDrillProgress(`${uiState.drillPaper.id}::partA`, 'completed', { dseLevel: savedRep.dseLevel });
    }
    renderPartADrillStage();
    C.openDseReport(savedRep, 'topic-chat');
  }

  function renderPartAReportHtml(rep) {
    const domCards = D.HKEAA_DOMAINS.map(d => {
      const info = rep.domains[d.key] || { score: 5, comment: '' };
      return `
        <div class="dse-rep-dim-card">
          <div class="dse-rep-dim-top">
            <span>${esc(d.zh)} <small style="color:#64748b;font-weight:500;">${esc(d.en)}</small></span>
            <span class="dse-rep-score" style="color:${d.color};">${esc(fmtBand(info.score))} <small>/7</small></span>
          </div>
          <div class="dse-rep-dim-desc">${esc(info.comment)}</div>
          <div class="dse-rep-bar-track"><div class="dse-rep-bar-fill" style="width:${Math.min(100, (Number(info.score) / 7) * 100)}%;background:${d.color};"></div></div>
        </div>`;
    }).join('');

    return `
      <div class="dse-inline-report">
        <div class="dse-rep-hero-bar">
          <div class="dse-level-badge">${esc(rep.dseLevel)}</div>
          <div style="flex:1;">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <span style="font-size:23px;font-weight:700;color:#1d3458;">Part A 评核 · 总分 ${esc(rep.total28)} / 28</span>
              <span class="dse-stat-chip">发言 ${rep.metrics.turnCount} 轮</span>
              <span class="dse-stat-chip">提纲 ${rep.metrics.bulletsCovered}/${rep.metrics.bulletsTotal}</span>
            </div>
            <div style="font-size:18px;color:#334155;margin-top:6px;line-height:1.52;">${esc(rep.overallSummary)}</div>
          </div>
        </div>

        <div class="dse-rep-dims-grid">${domCards}</div>

        <div class="dse-rep-upgrades">
          <div style="font-size:19px;font-weight:700;color:#1e2430;margin-bottom:10px;">真实作答 5** 升档改写</div>
          ${(rep.upgrades || []).map(u => `
            <div class="dse-up-item">
              <div><span class="dse-tag-err">原句</span> ${esc(u.original)}</div>
              <div style="margin-top:6px;"><span class="dse-tag-ok">5** 升级</span> <strong>${esc(u.upgraded)}</strong></div>
              <div style="margin-top:5px;font-size:16px;color:#526075;">${esc(u.note)}</div>
            </div>`).join('')}
        </div>

        ${rep.modelTurn ? `
          <div class="dse-rep-sample">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <span style="font-size:19px;font-weight:700;color:#0e8a62;">Band 7 同伴高分接话示范</span>
              <button type="button" class="dse-btn-secondary" data-play-model="1">${SPK_SVG} 示范朗读</button>
            </div>
            <div style="font-size:18px;line-height:1.62;color:#1e293b;">“${esc(rep.modelTurn)}”</div>
          </div>` : ''}

        <div style="display:flex;gap:12px;margin-top:4px;">
          <button type="button" class="dse-btn-secondary" id="btn-pa-retry">再练一轮 Part A</button>
          <button type="button" class="dse-btn-primary" id="btn-pa-to-pb">接着练本卷 Part B →</button>
        </div>
      </div>`;
  }

  function wireReportInteractions(container, modelText) {
    const playBtn = container.querySelector('[data-play-model]');
    if (playBtn && modelText) {
      playBtn.addEventListener('click', () => host().speakText(modelText, 'chloe'));
    }
    const retryBtn = container.querySelector('#btn-pa-retry');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => startPartADrill(uiState.drillPaper.id));
    }
    const nextBtn = container.querySelector('#btn-pa-to-pb');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => startPartBDrill(uiState.drillPaper.id, 'adaptive'));
    }
  }

  /* ---- Part B 1分钟个人短讲专项控制台 ---- */
  function startPartBStopwatch() {
    if (uiState.drillPbTimerId) clearInterval(uiState.drillPbTimerId);
    uiState.drillPbStartTs = Date.now();
    uiState.drillPbTimerSec = 60;
    updatePartBClockUi();
    uiState.drillPbTimerId = setInterval(() => {
      uiState.drillPbTimerSec -= 1;
      uiState.drillPbElapsed = 60 - Math.max(0, uiState.drillPbTimerSec);
      updatePartBClockUi();
      if (uiState.drillPbTimerSec <= 0) {
        clearInterval(uiState.drillPbTimerId);
        uiState.drillPbTimerId = null;
        host().showToast('1 分钟到！真实考场中此时考官会说 “Thank you.”', 2600);
      }
    }, 1000);
  }

  function updatePartBClockUi() {
    const clock = $('pb-clock-display');
    const bar = $('pb-progress-fill');
    const zoneHint = $('pb-zone-label');
    if (!clock || !bar || !zoneHint) return;
    const rem = Math.max(0, uiState.drillPbTimerSec);
    const elapsed = 60 - rem;
    clock.textContent = fmtTime(rem);
    clock.classList.toggle('warn', rem <= 15);
    bar.style.width = `${Math.min(100, (elapsed / 60) * 100)}%`;
    if (elapsed === 0) zoneHint.textContent = '准备开口（真实 Part B 无笔记准备时间）';
    else if (elapsed < 12) zoneHint.textContent = '0–10s 破题定调：直接亮出观点';
    else if (elapsed < 40) zoneHint.textContent = '10–45s 展开论证：举出实例与让步对照';
    else if (elapsed < 56) zoneHint.textContent = '40–55s 黄金区间：准备一句话自然收尾';
    else zoneHint.textContent = '即将满 1 分钟：干脆收束总结！';
  }

  function renderPartBDrillStage() {
    const p = uiState.drillPaper;
    const q = uiState.drillPbQuestion;
    if (!p || !q) return;

    const assessBanner = $('pb-assess-banner');
    if (assessBanner) {
      const a = uiState.drillPbAssessment;
      if (a) {
        assessBanner.style.display = 'flex';
        if ($('pb-assess-badge')) $('pb-assess-badge').textContent = `水平匹配 · 预估 Band ${a.estimatedBand}/7 · ${a.tierLabel}`;
        if ($('pb-assess-reason')) $('pb-assess-reason').textContent = a.rationaleZh || '';
      } else {
        assessBanner.style.display = 'none';
      }
    }

    $('pb-question-en').textContent = q.en;
    $('pb-question-zh').textContent = q.zh || '';

    const qs = p.partBQuestions || [];
    $('pb-q-switcher').innerHTML = qs.map((item, idx) => {
      const isRec = uiState.drillPbAdaptiveIdx === idx;
      return `
        <button type="button" class="dse-pb-tab ${item.id === q.id ? 'active' : ''}" data-pb-idx="${idx}">
          ${isRec ? '★ ' : ''}第 ${idx + 1} 问 · ${esc(item.typeLabel)}
        </button>`;
    }).join('');
    $('pb-q-switcher').querySelectorAll('[data-pb-idx]').forEach(btn => {
      btn.addEventListener('click', () => startPartBDrill(p.id, Number(btn.dataset.pbIdx)));
    });

    updatePartBClockUi();

    const resultPane = $('pb-result-pane');
    if (resultPane) {
      if (!uiState.drillPbTurns.length && !uiState.drillPbBusy) {
        resultPane.innerHTML = '';
      } else {
        resultPane.innerHTML = uiState.drillPbTurns.map((t, idx) => renderDiscussionBubbleHtml(t, idx)).join('')
          + (uiState.drillPbBusy ? `<div class="dse-turn-loading" style="padding:32px;">AI 考官正在对照 HKEAA 0–7 量表批改你的 Part B 个人短讲...</div>` : '');
        resultPane.scrollTop = resultPane.scrollHeight;
        resultPane.querySelectorAll('[data-replay-turn]').forEach(btn => {
          btn.addEventListener('click', () => {
            const item = uiState.drillPbTurns[Number(btn.dataset.replayTurn)];
            if (item) host().speakText(item.text, 'examiner');
          });
        });
      }
    }
    pbVoiceCtrl.sync();
  }

  async function submitPartBDrillAnswer(text, voiceMeta = null) {
    const clean = String(text || '').trim();
    if (!clean || uiState.drillPbBusy) return;
    if (uiState.drillPbTimerId) {
      clearInterval(uiState.drillPbTimerId);
      uiState.drillPbTimerId = null;
    }
    const elapsed = uiState.drillPbStartTs
      ? Math.max(4, Math.min(65, Math.round((Date.now() - uiState.drillPbStartTs) / 1000)))
      : Math.max(12, Math.round((clean.split(/\s+/).length / 2.2)));
    uiState.drillPbElapsed = elapsed;

    uiState.drillPbTurns.push({
      role: 'candidate',
      speakerLabel: 'Candidate A · 你',
      text: clean,
      audioMeta: voiceMeta || null
    });
    const combinedTranscript = uiState.drillPbTurns
      .filter(t => t.role === 'candidate')
      .map(t => t.text)
      .join(' ');
    const pbAudioClips = uiState.drillPbTurns
      .filter(t => t.role === 'candidate' && t.audioMeta)
      .map(t => t.audioMeta);
    const wCnt = (combinedTranscript.match(/[a-zA-Z'-]+/g) || []).length;

    // 作答过短时调用 AI 考官实时针对性追问
    if (wCnt < 16 && !uiState.drillPbFollowUpAsked) {
      uiState.drillPbFollowUpAsked = true;
      renderPartBDrillStage();
      const fu = await D.generatePartBFollowUp({ question: uiState.drillPbQuestion, transcript: combinedTranscript });
      const followText = (fu && fu.followUpEn) || 'Could you give one concrete reason or Hong Kong example to support your point?';
      uiState.drillPbTurns.push({
        role: 'peer',
        speakerLabel: 'Examiner · Sam',
        text: followText
      });
      host().speakText(followText, 'examiner');
      host().showToast('考官追问：请点击下方麦克风继续补充理由或实例', 3200);
      renderPartBDrillStage();
      return;
    }

    await pbVoiceCtrl.stopForEval();
    uiState.drillPbBusy = true;
    renderPartBDrillStage();
    const rep = await D.evaluatePartBResponse({
      paper: uiState.drillPaper,
      question: uiState.drillPbQuestion,
      transcript: combinedTranscript,
      durationSec: elapsed,
      followUpAsked: uiState.drillPbFollowUpAsked,
      audioClips: pbAudioClips
    });
    uiState.drillPbBusy = false;
    const savedRep = (D.saveDrillHistoryItem && D.saveDrillHistoryItem(rep)) || rep;
    uiState.drillPbReport = savedRep;
    if (D.markDrillProgress) {
      if (uiState.drillPbQuestion && uiState.drillPbQuestion.id) {
        D.markDrillProgress(uiState.drillPbQuestion.id, 'completed', { dseLevel: savedRep.dseLevel });
      }
      if (uiState.drillPaper) {
        D.markDrillProgress(`${uiState.drillPaper.id}::partB`, 'completed', { dseLevel: savedRep.dseLevel });
      }
    }
    renderPartBDrillStage();
    C.openDseReport(savedRep, 'topic-chat');
  }


  Object.assign(C, {
    renderTopicsScreen,
    getFilteredMockPapers,
    renderPaperTopHtml,
    renderPapersGrid,
    renderPartBTypesGrid,
    startPartADrill,
    startPartBDrill,
    renderTopicWorkbench,
    renderPartADrillStage,
    buildPartAWelcomeHtml,
    renderDiscussionBubbleHtml,
    wireBubbleReplay,
    advancePartADiscussion,
    finishPartADrillEval,
    startPartBStopwatch,
    updatePartBClockUi,
    submitPartBDrillAnswer
  });
})(window);
