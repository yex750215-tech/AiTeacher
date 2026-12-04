/**
 * DSE 沉浸式四阶段考场与考官 Sam 互动界面 (前端/AI老师/口语/脚本/DSE/考官模考考场界面.js)
 */
(function (global) {
  'use strict';
  const C = global.DseUi._ctx;
  const { D, $, esc, host, fmtTime, fmtBand, uiState, mpaVoiceCtrl, mpbVoiceCtrl, clearAllTimers } = C;

  const _NS = C;

  const renderMockTopicsScreen = (...a) => _NS.renderMockTopicsScreen(...a);
  const renderMockLobbyScreen = (...a) => _NS.renderMockLobbyScreen(...a);
  const renderMockHistoryScreen = (...a) => _NS.renderMockHistoryScreen(...a);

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
    uiState.mockSessionId = String(Date.now());
    uiState.mockPrepNotes = '';
    uiState.mockSecondsLeft = isFull ? 600 : 120;
    uiState.mockCoveredBullets = [];
    uiState.mockActiveBullets = [];
    uiState.mockFocusBullet = null;
    uiState.mockPartALog = [];
    uiState.mockActivePeer = null;
    uiState.mockBusy = false;
    uiState.mockMicActive = false;
    uiState.mockPartBStartTs = 0;
    uiState.mockPartBElapsed = 0;
    uiState.mockPartBTranscript = '';
    uiState.mockPartBFollowUpAsked = false;
    uiState.mockPartBFollowUpText = '';
    uiState.mockPartBReplayCount = 0;
    uiState.mockPartBAskedQuestions = [];
    uiState.mockPartBAudioClips = [];
    uiState.mockPartBQuestion = null;
    uiState.mockPartBAssessment = null;

    host().showView('mock-exam');
    enterMockStage('prep');
  }

  function startMockStageTimer(stage) {
    if (uiState.mockTimerId) {
      clearInterval(uiState.mockTimerId);
      uiState.mockTimerId = null;
    }
    if (stage === 'grading') return;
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
          if (host().isRecorderSpeaking && host().isRecorderSpeaking()) {
            host().stopActiveRecorder(true);
          } else {
            const curInput = mpbVoiceCtrl.getDraft().trim();
            finalizeMockSubmission(curInput || uiState.mockPartBTranscript);
          }
        }
      }
    }, 1000);
  }

  function startMockPartBTimer() {
    if (uiState.mockStage !== 'partB' || uiState.mockPartBStartTs) return;
    uiState.mockPartBStartTs = Date.now();
    uiState.mockSecondsLeft = 60;
    updateMockClockUi();
    startMockStageTimer('partB');
  }

  function resetMockPartBTimer() {
    if (uiState.mockTimerId) {
      clearInterval(uiState.mockTimerId);
      uiState.mockTimerId = null;
    }
    uiState.mockPartBStartTs = 0;
    uiState.mockSecondsLeft = 60;
    uiState.mockPartBElapsed = 0;
    if (uiState.mockStage === 'partB') updateMockClockUi();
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
      uiState.mockSecondsLeft = isFull ? 480 : 360;
    } else if (stage === 'partB') {
      uiState.mockSecondsLeft = 60;
      uiState.mockPartBStartTs = 0;
      uiState.mockPartBElapsed = 0;
      uiState.mockPartBTranscript = '';
      uiState.mockPartBFollowUpAsked = false;
      uiState.mockPartBFollowUpText = '';
      uiState.mockPartBReplayCount = 0;
      uiState.mockPartBAskedQuestions = [];
      uiState.mockPartBAudioClips = [];
      uiState.mockPartBQuestion = null;
      uiState.mockPartBAssessment = null;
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
        uiState.mockPartBAskedQuestions = qRes.question.en ? [qRes.question.en] : [];
      }
      uiState.mockSecondsLeft = 60;
      uiState.mockPartBStartTs = 0;
      updateMockClockUi();
      renderMockPartBDesk();
      const q = uiState.mockPartBQuestion;
      if (q) {
        host().speakText(`${q.examinerLead || 'Thank you, that is the end of Part A. Now moving on to Part B.'} ${q.en}`, 'examiner');
      }
    }

    if (stage === 'prep' || stage === 'partA') {
      startMockStageTimer(stage);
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
      actionBtn.style.display = 'none';
      $('mp-paper-code').textContent = `${p.code} · ${p.sourceType}`;
      $('mp-paper-title').textContent = p.stimulusTitle;
      $('mp-paper-body').innerHTML = String(p.stimulusBody || '').split(/\n\n+/).map(x => `<p>${esc(x)}</p>`).join('');
      $('mp-paper-task').textContent = p.partATaskPrompt;
      $('mp-paper-bullets').innerHTML = (p.partABullets || []).map((b, i) => `<div><strong>${i + 1}.</strong> ${esc(b)}</div>`).join('');
      $('mp-note-input').value = uiState.mockPrepNotes;
    } else if (uiState.mockStage === 'partA') {
      actionBtn.textContent = '进入 Part B';
      actionBtn.style.display = 'inline-flex';
      renderMockPartADesk();
    } else if (uiState.mockStage === 'partB') {
      actionBtn.textContent = '完成并生成成绩单';
      actionBtn.style.display = 'inline-flex';
      renderMockPartBDesk();
    } else {
      actionBtn.style.display = 'none';
    }
  }

  function renderMockPartADesk() {
    const p = uiState.mockPaper;
    $('mpa-note-preview').textContent = uiState.mockPrepNotes || '（你在备试室未写关键词笔记，可专注阅读上方讨论议纲）';
    const lastWithBullet = [...uiState.mockPartALog].reverse().find(t => typeof t.bulletIdx === 'number');
    const curBulletIdx = lastWithBullet ? lastWithBullet.bulletIdx : (uiState.mockActiveBullets.length ? uiState.mockActiveBullets[uiState.mockActiveBullets.length - 1] : null);
    if (typeof C.renderPartABulletsList === 'function') {
      C.renderPartABulletsList($('mpa-bullets-ref'), {
        bullets: p.partABullets || [],
        coveredBullets: uiState.mockCoveredBullets,
        activeBullets: uiState.mockActiveBullets,
        focusBullet: uiState.mockFocusBullet,
        currentBullet: curBulletIdx,
        variant: 'mock',
        onFocusToggle: (i) => {
          const next = uiState.mockFocusBullet === i ? null : i;
          uiState.mockFocusBullet = next;
          renderMockPartADesk();
          host().showToast(
            next !== null
              ? `已聚焦第 ${next + 1} 条议纲，下一轮组员将围绕此要点展开`
              : '已取消手动聚焦，恢复按讨论节奏自动推进',
            1800
          );
        }
      });
    } else {
      $('mpa-bullets-ref').innerHTML = (p.partABullets || []).map((b, idx) => {
        const done = uiState.mockCoveredBullets.includes(idx);
        return `<div class="dse-mpa-bullet ${done ? 'done' : ''}"><span>${done ? '✓' : (idx + 1)}</span><span>${esc(b)}</span></div>`;
      }).join('');
    }

    renderMockSeatsStrip();

    const mpaPassBtn = $('btn-mpa-pass-turn');
    if (mpaPassBtn) {
      mpaPassBtn.style.display = uiState.mockPartALog.length ? 'inline-flex' : 'none';
      mpaPassBtn.disabled = !!uiState.mockBusy;
    }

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
      C.wireBubbleReplay(stream, uiState.mockPartALog, (pid) => {
        uiState.mockActivePeer = pid;
        if (uiState.mockStage === 'partA') renderMockSeatsStrip();
      });
    }

    mpaVoiceCtrl.sync();
  }

  function renderMockSeatsStrip() {
    const el = $('mpa-seats-strip');
    if (!el) return;
    const badgeHtml = typeof C.buildSeatSpeakingBadgeHtml === 'function' ? C.buildSeatSpeakingBadgeHtml() : '';
    const youSpeaking = !!uiState.mockMicActive && !uiState.mockActivePeer;
    el.innerHTML = `
      <div class="dse-seat-pill you ${youSpeaking ? 'speaking' : ''}">
        <span class="dse-seat-av" style="background:#2f63eb;color:#fff;">你</span>
        <div class="dse-seat-info">
          <div style="font-size:16.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Candidate A</div>
          <div style="font-size:14.5px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">本人考席</div>
        </div>
        ${youSpeaking ? badgeHtml : ''}
      </div>
      ${D.DSE_PEERS.map(peer => {
        const isSpeaking = uiState.mockActivePeer === peer.id;
        return `
        <div class="dse-seat-pill ${isSpeaking ? 'speaking' : ''}">
          <span class="dse-seat-av" style="background:${peer.avatarBg};color:${peer.avatarColor};">
            ${peer.avatar ? `<img src="${esc(peer.avatar)}" alt="${esc(peer.name)}" />` : esc(peer.initials)}
          </span>
          <div class="dse-seat-info">
            <div style="font-size:16.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(peer.name)}</div>
            <div style="font-size:14.5px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(peer.zhTag)}</div>
          </div>
          ${isSpeaking ? badgeHtml : ''}
        </div>`;
      }).join('')}
    `;
  }

  async function stepMockPartATurn(studentText, voiceMeta = null, opts = {}) {
    if (uiState.mockBusy || uiState.mockStage !== 'partA') return;
    const passTurn = Boolean(opts && opts.passTurn);
    const clean = String(studentText || '').trim();
    let candidateEntry = null;
    if (clean) {
      candidateEntry = { role: 'candidate', speakerLabel: 'Candidate A · 你', text: clean, audioMeta: voiceMeta || null };
      uiState.mockPartALog.push(candidateEntry);
    }
    uiState.mockBusy = true;
    renderMockPartADesk();

    const roundIdx = uiState.mockPartALog.filter(t => t.role === 'candidate').length - (clean ? 1 : 0);
    const partATotalDur = uiState.mockPacing === 'authentic' ? 480 : 360;
    let res = null;
    try {
      res = await D.stepPartADiscussion({
        paper: uiState.mockPaper,
        groupStyle: uiState.mockGroupStyle,
        prepNotes: uiState.mockPrepNotes,
        turnHistory: uiState.mockPartALog,
        studentTurn: clean,
        coveredBullets: uiState.mockCoveredBullets,
        activeBullets: uiState.mockActiveBullets,
        preferredBulletIdx: uiState.mockFocusBullet,
        roundIdx: Math.max(0, roundIdx),
        remainingSec: uiState.mockSecondsLeft,
        totalDurationSec: partATotalDur,
        passTurn,
        sessionId: uiState.mockSessionId
      });
    } catch (err) {
      res = null;
    } finally {
      uiState.mockBusy = false;
    }
    if (uiState.mockStage !== 'partA') return;
    if (res && res.ok) {
      if (candidateEntry) {
        candidateEntry.bulletIdx = res.candidateBulletIdx != null ? res.candidateBulletIdx : res.currentBulletIdx;
      }
      uiState.mockCoveredBullets = res.coveredBullets || uiState.mockCoveredBullets;
      uiState.mockActiveBullets = res.activeBullets || uiState.mockActiveBullets;
      if (uiState.mockFocusBullet !== null && res.currentBulletIdx === uiState.mockFocusBullet) {
        uiState.mockFocusBullet = null;
      }
      // 一次严格只有一位同学发言，杜绝两个人同时跑出来说话
      const singleTurn = (res.peerTurns || [])[0];
      if (singleTurn) {
        uiState.mockPartALog.push({
          role: 'peer',
          peerId: singleTurn.peerId,
          speakerLabel: singleTurn.speakerLabel,
          text: singleTurn.text,
          zhSummary: singleTurn.zhSummary,
          bulletIdx: singleTurn.bulletIdx != null ? singleTurn.bulletIdx : res.currentBulletIdx
        });
        uiState.mockActivePeer = singleTurn.peerId;
        const peerObj = D.DSE_PEERS.find(p => p.id === singleTurn.peerId);
        host().speakText(singleTurn.text, peerObj ? peerObj.voicePersona : 'bosco', () => {
          uiState.mockActivePeer = null;
          if (uiState.mockStage === 'partA') renderMockSeatsStrip();
        });
      }
    }
    renderMockPartADesk();
  }

  function renderMockPartBDesk() {
    const q = uiState.mockPartBQuestion;
    const noticeEl = $('mpb-follow-notice');
    if (!q) {
      if ($('mpb-question-text')) {
        $('mpb-question-text').textContent = '考官 Sam 正在评估你在 Part A 的口语水平并动态匹配相应难度题目...';
      }
      if (noticeEl) {
        noticeEl.style.display = 'none';
        noticeEl.textContent = '';
        noticeEl.classList.remove('is-followup');
      }
      mpbVoiceCtrl.sync();
      return;
    }

    $('mpb-question-text').textContent = q.en;
    if (noticeEl) {
      if (uiState.mockPartBFollowUpAsked) {
        noticeEl.style.display = 'inline-flex';
        noticeEl.textContent = `AI 考官追问：${uiState.mockPartBFollowUpText || '请再补充 1–2 句理由或实际例子后交卷！'}`;
        noticeEl.classList.add('is-followup');
      } else if (uiState.mockPartBReplayCount > 0) {
        noticeEl.style.display = 'inline-flex';
        noticeEl.textContent = `检测到重听（考官判定未听懂原题）· 已为你换出更简单题目（第 ${uiState.mockPartBReplayCount} 次降阶）`;
        noticeEl.classList.remove('is-followup');
      } else {
        noticeEl.style.display = 'none';
        noticeEl.textContent = '';
        noticeEl.classList.remove('is-followup');
      }
    }
    mpbVoiceCtrl.sync();
  }

  async function replayOrDowngradeMockPartBQuestion() {
    if (uiState.mockStage !== 'partB' || uiState.mockBusy || !uiState.mockPartBQuestion) return;
    host().stopAllAudio();
    if (uiState.mockPartBFollowUpAsked) {
      host().speakText(uiState.mockPartBFollowUpText || uiState.mockPartBQuestion.en, 'examiner');
      return;
    }
    const replayBtn = $('btn-mpb-replay');
    if (replayBtn) replayBtn.disabled = true;
    uiState.mockBusy = true;
    try {
      const nextCount = (uiState.mockPartBReplayCount || 0) + 1;
      const res = await D.generateSimplerPartBQuestion({
        paper: uiState.mockPaper,
        currentQuestion: uiState.mockPartBQuestion,
        assessment: uiState.mockPartBAssessment,
        askedQuestions: uiState.mockPartBAskedQuestions,
        replayCount: nextCount
      });
      if (uiState.mockStage !== 'partB') return;
      if (res && res.question) {
        uiState.mockPartBReplayCount = nextCount;
        uiState.mockPartBQuestion = res.question;
        if (res.question.en) {
          uiState.mockPartBAskedQuestions = [...(uiState.mockPartBAskedQuestions || []), res.question.en];
        }
        renderMockPartBDesk();
        host().speakText(`${res.question.examinerLead || 'No problem. Let me ask you a simpler question instead:'} ${res.question.en}`, 'examiner');
        host().showToast(`考官判定需降低难度，已换出更简单提问（Band ${res.question.assessedBand || 1}）`, 2400);
      }
    } finally {
      uiState.mockBusy = false;
      if (replayBtn) replayBtn.disabled = false;
    }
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
      uiState.mockPartBElapsed = uiState.mockPartBStartTs
        ? Math.max(1, Math.min(60, Math.max(60 - Math.max(0, uiState.mockSecondsLeft), Math.round((Date.now() - uiState.mockPartBStartTs) / 1000))))
        : (combinedTranscript ? Math.max(5, Math.min(60, Math.round(combinedTranscript.split(/\s+/).length / 2.2))) : 0);
      enterMockStage('grading');

      const report = await D.evaluateFullMock({
        paper: uiState.mockPaper,
        groupStyle: uiState.mockGroupStyle,
        pacingLabel: uiState.mockPacing === 'authentic' ? '1:1 真实考场计时' : '标准实战模拟',
        prepNotes: uiState.mockPrepNotes,
        partALog: uiState.mockPartALog,
        coveredBullets: uiState.mockCoveredBullets,
        activeBullets: uiState.mockActiveBullets,
        partBQuestion: uiState.mockPartBQuestion,
        partBTranscript: uiState.mockPartBTranscript,
        partBDurationSec: uiState.mockPartBElapsed,
        partBFollowUpAsked: Boolean(uiState.mockPartBFollowUpAsked),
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


  Object.assign(_NS, { startOfficialMockExam, startMockStageTimer, startMockPartBTimer, resetMockPartBTimer, enterMockStage, updateMockClockUi, renderMockExamView, renderMockPartADesk, renderMockSeatsStrip, stepMockPartATurn, renderMockPartBDesk, replayOrDowngradeMockPartBQuestion, finalizeMockSubmission });
})(window);
