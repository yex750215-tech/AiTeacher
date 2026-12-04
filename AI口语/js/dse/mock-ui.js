/**
 * HKDSE Paper 4 全真模考（选题、大厅、四阶段考场与模考记录）
 */
(function (global) {
  'use strict';
  const C = global.DseUi._ctx;
  const { D, $, esc, host, fmtTime, fmtBand, uiState, mpaVoiceCtrl, mpbVoiceCtrl, clearAllTimers } = C;

  /* ==================== 3. 全真四阶段 DSE 模考选题 (#view-mock-topics) & 模考大厅 (#view-mock-lobby) ==================== */
  function renderMockTopicsScreen() {
    document.querySelectorAll('[data-mock-cat]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mockCat === uiState.mockCatFilter);
    });
    document.querySelectorAll('[data-mock-year]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mockYear === uiState.mockYearFilter);
    });

    const grid = $('mock-topics-grid');
    if (!grid) return;
    const list = C.getFilteredMockPapers(uiState.mockCatFilter, uiState.mockYearFilter);
    if ($('mock-papers-count')) {
      $('mock-papers-count').textContent = `共 ${list.length} 套历年真题`;
    }
    if (!list.length) {
      grid.innerHTML = `
        <div class="dse-empty-box" style="grid-column:1/-1;">
          <div style="font-size:24px;font-weight:700;color:#1e293b;">暂无该筛选下的历年真题</div>
          <div style="font-size:18px;color:#64748b;margin-top:8px;">请点击上方筛选条件恢复全部话题或年份，或点击右上角随机模考。</div>
        </div>`;
      return;
    }

    const mockCompletedIds = new Set(
      (D.loadMockHistory ? D.loadMockHistory() : []).map(h => h.paperId).filter(Boolean)
    );
    grid.innerHTML = list.map(p => {
      const rawSt = D.getDrillState ? D.getDrillState(`${p.id}::mock`).status : 'idle';
      const st = mockCompletedIds.has(p.id) ? 'completed' : rawSt;
      const btnCls = st === 'in_progress' ? 'is-resume' : (st === 'completed' ? 'is-done' : '');
      const btnText = st === 'in_progress' ? '继续模考' : (st === 'completed' ? '再次模考' : '开始模考');
      return `
        <div class="dse-paper-card" style="cursor:pointer;" data-pick-mock-card="${esc(p.id)}">
          <div>
            ${C.renderPaperTopHtml(p)}
            <div class="dse-paper-title-zh">${esc(p.titleZh)}</div>
            <div class="dse-paper-title-en" title="${esc(p.titleEn)}">${esc(p.titleEn)}</div>
          </div>
          <button type="button" class="mock-pick-btn ${btnCls}" data-pick-mock-paper="${esc(p.id)}">
            ${btnText}
          </button>
        </div>`;
    }).join('');

    const chooseAndProceed = (paperId) => {
      uiState.mockSelectedPaperId = paperId;
      host().showView('mock-lobby');
    };
    grid.querySelectorAll('[data-pick-mock-card]').forEach(card => {
      card.addEventListener('click', () => chooseAndProceed(card.dataset.pickMockCard));
    });
  }

  function renderMockLobbyScreen() {
    C.syncAiBadge('mock-ai-badge');
    const ctx = D.getGradeContext();
    if ($('mock-std-banner')) {
      $('mock-std-banner').textContent = `${ctx.std.shortLabel} · 10分钟备考 + Part A 小组互动 + Part B 个人短讲`;
    }

    document.querySelectorAll('[data-mock-pacing]').forEach(b => {
      b.classList.toggle('active', b.dataset.mockPacing === uiState.mockPacing);
    });
    document.querySelectorAll('[data-mock-style]').forEach(b => {
      b.classList.toggle('active', b.dataset.mockStyle === uiState.mockGroupStyle);
    });
  }

  /* ==================== 3.5 全真 DSE 模考记录独立页面 (#view-mock-history) ==================== */
  function renderMockHistoryScreen() {
    document.querySelectorAll('[data-mock-hist-filter]').forEach(btn => {
      btn.classList.toggle('active', (btn.dataset.mockHistFilter || 'all') === uiState.mockHistFilter);
    });

    const allHist = D.loadMockHistory ? D.loadMockHistory() : [];
    const kpiEl = $('mock-hist-kpi-grid');
    if (kpiEl) {
      let bestItem = null;
      const sums = { pronunciation: 0, communication: 0, vocabulary: 0, ideas: 0 };
      allHist.forEach(item => {
        if (!bestItem || Number(item.total28 || 0) > Number(bestItem.total28 || 0)) bestItem = item;
        const dm = item.domains || {};
        D.HKEAA_DOMAINS.forEach(d => { sums[d.key] += Number((dm[d.key] && dm[d.key].score) || 0); });
      });
      const n = allHist.length;
      const avgs = D.HKEAA_DOMAINS.map(d => ({
        key: d.key,
        zh: d.zh,
        en: d.en,
        avg: n ? Math.round(sums[d.key] / n) : 0
      }));
      const weakest = n ? avgs.slice().sort((a, b) => a.avg - b.avg)[0] : null;
      const avgStripText = n ? avgs.map(a => `${a.zh.slice(0, 2)} B${a.avg}`).join(' · ') : '暂无评分数据';
      const avgTotal = n ? Math.round(allHist.reduce((acc, r) => acc + Number(r.total28 || 0), 0) / n) : 0;

      kpiEl.innerHTML = `
        <div class="mock-hist-kpi-card">
          <div class="mock-hist-kpi-lbl">累计全真模考</div>
          <div class="mock-hist-kpi-val blue">${n} 场</div>
          <div class="mock-hist-kpi-sub">${n ? `最近场次：${esc(allHist[0].time || '刚刚')}` : '完成一次模考即自动存档'}</div>
        </div>
        <div class="mock-hist-kpi-card">
          <div class="mock-hist-kpi-lbl">最高考评等级</div>
          <div class="mock-hist-kpi-val">${bestItem ? esc(bestItem.dseLevel) : '待考'}</div>
          <div class="mock-hist-kpi-sub">${bestItem ? `最高总分 ${esc(bestItem.total28)} / 28 · ${esc(bestItem.paperCode || bestItem.paperTitle)}` : 'HKEAA 28 分制量化定级'}</div>
        </div>
        <div class="mock-hist-kpi-card">
          <div class="mock-hist-kpi-lbl">平均总分与四维 Band</div>
          <div class="mock-hist-kpi-val">${n ? `${avgTotal} / 28` : '--'}</div>
          <div class="mock-hist-kpi-sub">${esc(avgStripText)}</div>
        </div>
        <div class="mock-hist-kpi-card">
          <div class="mock-hist-kpi-lbl">下阶段冲星焦点</div>
          <div class="mock-hist-kpi-val" style="font-size:24px;color:${weakest ? '#d97706' : '#475569'};">${weakest ? esc(weakest.zh) : '保持均衡练习'}</div>
          <div class="mock-hist-kpi-sub">${weakest ? `平均 Band ${weakest.avg}/7 · ${esc(weakest.en)}` : '对标官方 0–7 四维标准'}</div>
        </div>`;
    }

    const filter = uiState.mockHistFilter || 'all';
    const list = allHist.filter(item => {
      if (filter === 'star') return /Level\s*5/i.test(String(item.dseLevel || '')) || Number(item.total28 || 0) >= 18;
      if (filter === 'authentic') return String(item.pacingLabel || '').includes('1:1');
      return true;
    });

    if ($('mock-hist-count')) {
      $('mock-hist-count').textContent = `共 ${list.length} 场模考成绩`;
    }

    const listEl = $('mock-hist-list-body');
    if (!listEl) return;
    if (!list.length) {
      listEl.innerHTML = `
        <div class="dse-empty-box" style="grid-column:1/-1;margin-top:26px;">
          <div style="font-size:26px;font-weight:700;color:#1e293b;">${allHist.length ? '该筛选条件下暂无模考记录' : '还没有全真 HKDSE Paper 4 模考成绩单'}</div>
          <div style="font-size:18.5px;color:#64748b;margin-top:10px;">挑选一套历年真题完整经历「备考 → Part A 小组 → Part B 短讲」，提交后成绩单将自动沉淀于此。</div>
          <button type="button" class="dse-btn-primary" style="margin-top:22px;" id="btn-mock-hist-go-pick">前往选择模考真题 →</button>
        </div>`;
      if ($('btn-mock-hist-go-pick')) {
        $('btn-mock-hist-go-pick').addEventListener('click', () => host().showView('mock-topics'));
      }
      return;
    }

    listEl.innerHTML = list.map((m, idx) => {
      const dm = m.domains || {};
      const dimsRow = [
        { k: 'pronunciation', l: '发音' },
        { k: 'communication', l: '沟通' },
        { k: 'vocabulary', l: '词汇' },
        { k: 'ideas', l: '组织' }
      ].map(d => `<span class="dse-rec-dim-pill">${d.l} B${fmtBand((dm[d.k] && dm[d.k].score) || 0)}</span>`).join('');
      const pa = m.partAStats || {};
      const pb = m.partBStats || {};
      const statsStr = `Part A 发言 ${pa.turns || 0} 轮 · 议纲 ${pa.bulletsCovered || 0}/${pa.bulletsTotal || 4} · Part B ${pb.durationSec || 0}s`;
      return `
        <div class="dse-rec-card" data-open-mock-rec="${idx}">
          <div>
            <div class="dse-rec-top">
              <div class="dse-rec-badges">
                <span class="dse-rec-mode pa">${esc(m.paperCode || 'HKDSE 真题')}</span>
                <span class="dse-rec-typechip">${esc(m.pacingLabel || '标准实战')}</span>
              </div>
              <div class="dse-rec-meta-right">
                <span class="dse-rec-time">${esc(m.time || '')}</span>
                <button type="button" class="dse-rec-del" data-del-mock-id="${esc(m.id)}" title="删除此条成绩" aria-label="删除">×</button>
              </div>
            </div>
            <div class="dse-rec-title" style="margin-top:10px;">${esc(m.paperTitle || 'HKDSE Paper 4 模考')}</div>
            ${m.paperTitleEn ? `<div style="font-size:15.5px;color:#64748b;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(m.paperTitleEn)}</div>` : ''}
          </div>
          <div class="dse-rec-score-strip">
            <div>
              <span class="dse-rec-lvl">${esc(m.dseLevel)}</span>
              <span class="dse-rec-tot">${esc(m.total28)} / 28</span>
            </div>
            <div class="dse-rec-dims">${dimsRow}</div>
          </div>
          <div class="dse-rec-summary">${esc(m.overallSummary || '')}</div>
          <div class="dse-rec-foot">
            <span class="dse-rec-stats">${esc(statsStr)}</span>
            <div style="display:flex;align-items:center;gap:10px;">
              ${C.buildCompactHistTagsHtml(m)}
              <span class="dse-rec-open">查看官方成绩单 →</span>
            </div>
          </div>
        </div>`;
    }).join('');

    listEl.querySelectorAll('[data-open-mock-rec]').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-del-mock-id]')) return;
        const rep = list[Number(card.dataset.openMockRec)];
        if (rep) C.openOfficialMockReport(rep, 'mock-history');
      });
    });
    listEl.querySelectorAll('[data-del-mock-id]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (D.deleteMockHistoryItem) {
          D.deleteMockHistoryItem(btn.dataset.delMockId);
          renderMockHistoryScreen();
          host().showToast('已删除该条模考成绩记录', 1400);
        }
      });
    });
  }

  /* ==================== 4. 沉浸式 HKDSE 四阶段考场 (#view-mock-exam) ==================== */
  function startOfficialMockExam() {
    clearAllTimers();
    const papers = typeof D.getAllMockPapers === 'function' ? D.getAllMockPapers() : D.getAllPapers();
    const chosen = uiState.mockSelectedPaperId === 'random'
      ? papers[Math.floor(Math.random() * papers.length)]
      : (typeof D.getMockPaperById === 'function' ? D.getMockPaperById(uiState.mockSelectedPaperId) : D.getPaperById(uiState.mockSelectedPaperId));

    const isFull = uiState.mockPacing === 'authentic';
    uiState.mockPaper = chosen;
    if (D.markDrillProgress && chosen && chosen.id && D.getDrillState(`${chosen.id}::mock`).status !== 'completed') {
      D.markDrillProgress(`${chosen.id}::mock`, 'in_progress');
    }
    uiState.mockStage = 'prep';
    uiState.mockPrepNotes = '';
    uiState.mockSecondsLeft = isFull ? 600 : 120;
    uiState.mockCoveredBullets = [];
    uiState.mockPartALog = [];
    uiState.mockActivePeer = null;
    uiState.mockBusy = false;
    uiState.mockMicActive = false;
    uiState.mockPartBElapsed = 0;
    uiState.mockPartBTranscript = '';
    uiState.mockPartBFollowUpAsked = false;
    uiState.mockPartBAudioClips = [];
    uiState.mockPartBQuestion = null;
    uiState.mockPartBAssessment = null;

    host().showView('mock-exam');
    enterMockStage('prep');
  }

  async function enterMockStage(stage) {
    clearAllTimers();
    host().stopAllAudio();
    host().stopActiveRecorder(false);
    uiState.mockStage = stage;
    uiState.mockBusy = false;
    uiState.mockMicActive = false;

    const isFull = uiState.mockPacing === 'authentic';
    if (stage === 'prep') {
      uiState.mockSecondsLeft = isFull ? 600 : 120;
    } else if (stage === 'partA') {
      uiState.mockSecondsLeft = isFull ? 480 : 240;
    } else if (stage === 'partB') {
      uiState.mockSecondsLeft = 60;
      uiState.mockPartBStartTs = Date.now();
    }

    renderMockExamView();

    if (stage === 'partA') {
      host().speakText('Good afternoon everyone. You may start your Part A group interaction now.', 'examiner');
    } else if (stage === 'partB') {
      if ($('mpb-assess-bar')) $('mpb-assess-bar').style.display = 'none';
      if ($('mpb-question-text')) {
        $('mpb-question-text').textContent = '考官 Sam 正在评估你在 Part A 的口语水平并动态匹配相应难度题目...';
      }
      uiState.mockBusy = true;
      let qRes = null;
      try {
        qRes = await D.generateDynamicPartBQuestion({
          paper: uiState.mockPaper,
          turnHistory: uiState.mockPartALog,
          coveredBullets: uiState.mockCoveredBullets,
          prepNotes: uiState.mockPrepNotes
        });
      } finally {
        uiState.mockBusy = false;
      }
      if (uiState.mockStage !== 'partB') return;
      if (qRes && qRes.question) {
        uiState.mockPartBQuestion = qRes.question;
        uiState.mockPartBAssessment = qRes.assessment || null;
      }
      uiState.mockSecondsLeft = 60;
      uiState.mockPartBStartTs = Date.now();
      renderMockPartBDesk();
      const q = uiState.mockPartBQuestion;
      if (q) {
        host().speakText(`${q.examinerLead || 'Thank you, that is the end of Part A. Now moving on to Part B.'} ${q.en}`, 'examiner');
      }
    }

    if (stage !== 'grading') {
      uiState.mockTimerId = setInterval(() => {
        uiState.mockSecondsLeft -= 1;
        updateMockClockUi();
        if (uiState.mockSecondsLeft === 60 && stage === 'partA') {
          host().showToast('Part A 仅剩最后 1 分钟，请带领小组归纳总结并收尾！', 3000);
        }
        if (uiState.mockSecondsLeft <= 0) {
          clearInterval(uiState.mockTimerId);
          uiState.mockTimerId = null;
          if (stage === 'prep') {
            host().showToast('备考时间到，考官示意进入 Part A 讨论！', 2200);
            enterMockStage('partA');
          } else if (stage === 'partA') {
            host().showToast('Part A 讨论时间结束，即将进入 Part B 个人短讲！', 2400);
            enterMockStage('partB');
          } else if (stage === 'partB') {
            host().showToast('1 分钟短讲时间到！正在提交交卷评核…', 2200);
            const curInput = mpbVoiceCtrl.getDraft().trim();
            finalizeMockSubmission(curInput || uiState.mockPartBTranscript);
          }
        }
      }, 1000);
    }
  }

  function updateMockClockUi() {
    const el = $('mock-live-clock');
    if (!el) return;
    el.textContent = fmtTime(uiState.mockSecondsLeft);
    el.classList.toggle('warn', uiState.mockSecondsLeft <= 30);
  }

  function renderMockExamView() {
    const p = uiState.mockPaper;
    if (!p) return;

    const stageOrder = ['prep', 'partA', 'partB', 'grading'];
    const curIdx = stageOrder.indexOf(uiState.mockStage);
    document.querySelectorAll('[data-mock-step]').forEach((el, idx) => {
      el.classList.toggle('active', idx === curIdx);
      el.classList.toggle('done', idx < curIdx);
    });
    updateMockClockUi();

    const actionBtn = $('btn-mock-top-next');
    $('mock-stage-prep').style.display = uiState.mockStage === 'prep' ? 'grid' : 'none';
    $('mock-stage-parta').style.display = uiState.mockStage === 'partA' ? 'grid' : 'none';
    $('mock-stage-partb').style.display = uiState.mockStage === 'partB' ? 'flex' : 'none';
    $('mock-stage-grading').style.display = uiState.mockStage === 'grading' ? 'flex' : 'none';

    if (uiState.mockStage === 'prep') {
      actionBtn.textContent = '我已备考完毕，进入考场 →';
      actionBtn.style.display = 'inline-flex';
      $('mp-paper-code').textContent = `${p.code} · ${p.sourceType}`;
      $('mp-paper-title').textContent = p.stimulusTitle;
      $('mp-paper-body').innerHTML = String(p.stimulusBody || '').split(/\n\n+/).map(x => `<p>${esc(x)}</p>`).join('');
      $('mp-paper-task').textContent = p.partATaskPrompt;
      $('mp-paper-bullets').innerHTML = (p.partABullets || []).map((b, i) => `<div><strong>${i + 1}.</strong> ${esc(b)}</div>`).join('');
      $('mp-note-input').value = uiState.mockPrepNotes;
    } else if (uiState.mockStage === 'partA') {
      actionBtn.textContent = '结束 Part A，进入 Part B →';
      actionBtn.style.display = 'inline-flex';
      renderMockPartADesk();
    } else if (uiState.mockStage === 'partB') {
      actionBtn.textContent = '完成并生成成绩单 →';
      actionBtn.style.display = 'inline-flex';
      renderMockPartBDesk();
    } else {
      actionBtn.style.display = 'none';
    }
  }

  function renderMockPartADesk() {
    const p = uiState.mockPaper;
    $('mpa-note-preview').textContent = uiState.mockPrepNotes || '（你在备试室未写关键词笔记，可专注阅读上方讨论议纲）';
    $('mpa-bullets-ref').innerHTML = (p.partABullets || []).map((b, idx) => {
      const done = uiState.mockCoveredBullets.includes(idx);
      return `<div class="dse-mpa-bullet ${done ? 'done' : ''}"><span>${done ? '✓' : (idx + 1)}</span><span>${esc(b)}</span></div>`;
    }).join('');

    $('mpa-seats-strip').innerHTML = `
      <div class="dse-seat-pill you"><span class="dse-seat-av" style="background:#2f63eb;color:#fff;">你</span><div><div style="font-size:14px;font-weight:700;">Candidate A</div><div style="font-size:12px;color:#64748b;">本人考席</div></div></div>
      ${D.DSE_PEERS.map(peer => `
        <div class="dse-seat-pill ${uiState.mockActivePeer === peer.id ? 'speaking' : ''}">
          <span class="dse-seat-av" style="background:${peer.avatarBg};color:${peer.avatarColor};">
            ${peer.avatar ? `<img src="${esc(peer.avatar)}" alt="${esc(peer.name)}" />` : esc(peer.initials)}
          </span>
          <div><div style="font-size:14px;font-weight:700;">${esc(peer.name)}</div><div style="font-size:12px;color:#64748b;">${esc(peer.zhTag)}</div></div>
        </div>`).join('')}
    `;

    const stream = $('mpa-chat-stream');
    if (!uiState.mockPartALog.length) {
      if (uiState.mockBusy) {
        stream.innerHTML = `<div class="dse-turn-loading">AI 同组考生正在准备破冰开场...</div>`;
      } else {
        stream.innerHTML = C.buildPartAWelcomeHtml('btn-mpa-peer-open');
        if ($('btn-mpa-peer-open')) {
          $('btn-mpa-peer-open').addEventListener('click', () => {
            host().stopAllAudio();
            stepMockPartATurn('');
          });
        }
      }
    } else {
      stream.innerHTML = uiState.mockPartALog.map((t, i) => C.renderDiscussionBubbleHtml(t, i)).join('')
        + (uiState.mockBusy ? `<div class="dse-turn-loading">正在结合你的发言内容与考场轮流节奏，安排下一位同学接话...</div>` : '');
      stream.scrollTop = stream.scrollHeight;
      C.wireBubbleReplay(stream, uiState.mockPartALog);
    }

    mpaVoiceCtrl.sync();
  }

  async function stepMockPartATurn(studentText, voiceMeta = null, opts = {}) {
    if (uiState.mockBusy || uiState.mockStage !== 'partA') return;
    const passTurn = Boolean(opts && opts.passTurn);
    const clean = String(studentText || '').trim();
    if (clean) {
      uiState.mockPartALog.push({ role: 'candidate', speakerLabel: 'Candidate A · 你', text: clean, audioMeta: voiceMeta || null });
    }
    uiState.mockBusy = true;
    renderMockPartADesk();

    const roundIdx = uiState.mockPartALog.filter(t => t.role === 'candidate').length - (clean ? 1 : 0);
    const res = await D.stepPartADiscussion({
      paper: uiState.mockPaper,
      groupStyle: uiState.mockGroupStyle,
      prepNotes: uiState.mockPrepNotes,
      turnHistory: uiState.mockPartALog,
      studentTurn: clean,
      coveredBullets: uiState.mockCoveredBullets,
      roundIdx: Math.max(0, roundIdx),
      remainingSec: uiState.mockSecondsLeft,
      passTurn
    });
    uiState.mockBusy = false;
    if (uiState.mockStage !== 'partA') return;
    if (res && res.ok) {
      uiState.mockCoveredBullets = res.coveredBullets || uiState.mockCoveredBullets;
      // 一次严格只有一位同学发言，杜绝两个人同时跑出来说话
      const singleTurn = (res.peerTurns || [])[0];
      if (singleTurn) {
        uiState.mockPartALog.push({
          role: 'peer',
          peerId: singleTurn.peerId,
          speakerLabel: singleTurn.speakerLabel,
          text: singleTurn.text,
          zhSummary: singleTurn.zhSummary
        });
        uiState.mockActivePeer = singleTurn.peerId;
        const peerObj = D.DSE_PEERS.find(p => p.id === singleTurn.peerId);
        host().speakText(singleTurn.text, peerObj ? peerObj.voicePersona : 'bosco', () => {
          uiState.mockActivePeer = null;
          if (uiState.mockStage === 'partA') renderMockPartADesk();
        });
      }
    }
    renderMockPartADesk();
  }

  function renderMockPartBDesk() {
    const q = uiState.mockPartBQuestion;
    const assessBar = $('mpb-assess-bar');
    if (!q) {
      if ($('mpb-question-text')) {
        $('mpb-question-text').textContent = '考官 Sam 正在评估你在 Part A 的口语水平并动态匹配相应难度题目...';
      }
      if ($('mpb-follow-notice')) {
        $('mpb-follow-notice').textContent = '正在分析 Part A 词汇量、互动策略与流利度，以定档出题…';
      }
      if (assessBar) assessBar.style.display = 'none';
      mpbVoiceCtrl.sync();
      return;
    }

    if (assessBar) {
      const a = uiState.mockPartBAssessment;
      const badgeTxt = a
        ? `考官定档：预估 Band ${a.estimatedBand}/7 (${a.estimatedDseLevel}) · ${q.questionRankLabel || a.tierLabel}`
        : (q.difficultyLabel ? `考官定档：${q.difficultyLabel}` : '');
      const reasonTxt = q.assessmentNote || (a && a.rationaleZh) || '';
      if (badgeTxt || reasonTxt) {
        assessBar.style.display = 'flex';
        if ($('mpb-assess-badge')) $('mpb-assess-badge').textContent = badgeTxt;
        if ($('mpb-assess-reason')) $('mpb-assess-reason').textContent = reasonTxt;
      } else {
        assessBar.style.display = 'none';
      }
    }

    $('mpb-question-text').textContent = q.en;
    $('mpb-follow-notice').textContent = uiState.mockPartBFollowUpAsked
      ? `AI 考官追问：${uiState.mockPartBFollowUpText || '请再补充 1–2 句理由或实际例子后交卷！'}`
      : '正式考场规则：Part B 不可查看 Part A 笔记，请在 1 分钟内直接作答。';
    mpbVoiceCtrl.sync();
  }

  async function finalizeMockSubmission(text, voiceMeta = null) {
    if (uiState.mockBusy || uiState.mockStage !== 'partB') return;
    uiState.mockBusy = true;
    try {
      if (voiceMeta) {
        uiState.mockPartBAudioClips.push(voiceMeta);
      }
      const clean = String(text || '').trim();
      await mpbVoiceCtrl.stopForEval();
      if (uiState.mockStage !== 'partB') return;
      const wCnt = (clean.match(/[a-zA-Z'-]+/g) || []).length;
      if (clean && wCnt < 14 && !uiState.mockPartBFollowUpAsked && uiState.mockSecondsLeft > 15) {
        uiState.mockPartBFollowUpAsked = true;
        uiState.mockPartBTranscript = clean;
        const fu = await D.generatePartBFollowUp({ question: uiState.mockPartBQuestion, transcript: clean });
        if (uiState.mockStage !== 'partB') return;
        const follow = (fu && fu.followUpEn) || 'Could you explain why you think so, perhaps with a real-life example?';
        uiState.mockPartBFollowUpText = follow;
        host().speakText(follow, 'examiner');
        mpbVoiceCtrl.reset(true);
        renderMockPartBDesk();
        return;
      }

      const combinedTranscript = clean
        ? (uiState.mockPartBFollowUpAsked && uiState.mockPartBTranscript && clean !== uiState.mockPartBTranscript
          ? `${uiState.mockPartBTranscript} ${clean}`
          : clean)
        : uiState.mockPartBTranscript;
      uiState.mockPartBTranscript = combinedTranscript || '(Candidate remained brief during Part B.)';
      uiState.mockPartBElapsed = Math.max(5, 60 - Math.max(0, uiState.mockSecondsLeft));
      enterMockStage('grading');

      const report = await D.evaluateFullMock({
        paper: uiState.mockPaper,
        groupStyle: uiState.mockGroupStyle,
        pacingLabel: uiState.mockPacing === 'authentic' ? '1:1 真实考场计时' : '标准实战模拟',
        prepNotes: uiState.mockPrepNotes,
        partALog: uiState.mockPartALog,
        coveredBullets: uiState.mockCoveredBullets,
        partBQuestion: uiState.mockPartBQuestion,
        partBTranscript: uiState.mockPartBTranscript,
        partBDurationSec: uiState.mockPartBElapsed,
        partBAudioClips: uiState.mockPartBAudioClips
      });

      if (D.markDrillProgress && uiState.mockPaper && uiState.mockPaper.id) {
        D.markDrillProgress(`${uiState.mockPaper.id}::mock`, 'completed', { dseLevel: report.dseLevel });
      }
      if ($('view-mock-exam')?.classList.contains('active') && uiState.mockStage === 'grading') {
        C.openOfficialMockReport(report, 'mock-lobby');
      }
    } finally {
      uiState.mockBusy = false;
    }
  }


  Object.assign(C, {
    renderMockTopicsScreen,
    renderMockLobbyScreen,
    renderMockHistoryScreen,
    startOfficialMockExam,
    enterMockStage,
    stepMockPartATurn,
    finalizeMockSubmission
  });
})(window);
