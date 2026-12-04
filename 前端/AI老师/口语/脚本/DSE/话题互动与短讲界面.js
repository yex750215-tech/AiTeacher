/**
 * DSE Part A 互动座席与 Part B 短讲交互控制 (前端/AI老师/口语/脚本/DSE/话题互动与短讲界面.js)
 */
(function (global) {
  'use strict';
  const C = global.DseUi._ctx;
  const { D, $, esc, host, fmtTime, fmtBand, MIC_SVG, SPK_SVG, uiState, paVoiceCtrl, pbVoiceCtrl, clearAllTimers } = C;

  const _NS = C;

  const renderTopicsScreen = (...a) => _NS.renderTopicsScreen(...a);
  const getFilteredMockPapers = (...a) => _NS.getFilteredMockPapers(...a);
  const renderPaperTopHtml = (...a) => _NS.renderPaperTopHtml(...a);
  const renderPapersGrid = (...a) => _NS.renderPapersGrid(...a);
  const renderPartBTypesGrid = (...a) => _NS.renderPartBTypesGrid(...a);
  const startPartADrill = (...a) => _NS.startPartADrill(...a);
  const startPartBDrill = (...a) => _NS.startPartBDrill(...a);
  const renderTopicWorkbench = (...a) => _NS.renderTopicWorkbench(...a);
  const renderPartABulletsList = (...a) => _NS.renderPartABulletsList(...a);
  const renderPartADrillStage = (...a) => _NS.renderPartADrillStage(...a);

  function buildSeatSpeakingBadgeHtml() {
    return `<span class="dse-seat-speaking-badge" aria-label="发言中"><span class="dse-seat-wave" aria-hidden="true"><i></i><i></i><i></i></span>发言中</span>`;
  }

  function renderPartASeatsBar() {
    const seatsEl = $('pa-seats-bar');
    if (!seatsEl) return;
    const hasStarted = uiState.drillTurns.length > 0;
    const counts = { candidate: 0, bosco: 0, chloe: 0, jason: 0 };
    uiState.drillTurns.forEach(t => {
      if (t.role === 'candidate') counts.candidate += 1;
      else if (t.peerId && counts[t.peerId] !== undefined) counts[t.peerId] += 1;
    });
    const youSpeaking = !!uiState.drillMicActive && !uiState.drillActivePeer;
    seatsEl.innerHTML = `
      <div class="dse-seat-pill you ${!uiState.drillActivePeer ? 'active-you' : ''}${youSpeaking ? ' speaking' : ''}">
        <span class="dse-seat-av" style="background:#2f63eb;color:#fff;">你</span>
        <div class="dse-seat-info">
          <div class="dse-seat-name">Candidate A</div>
          <div class="dse-seat-tag">${hasStarted ? (counts.candidate ? `本人 · 已发 ${counts.candidate} 轮` : '本人 · 待开口') : '本人考席'}</div>
        </div>
        ${youSpeaking ? buildSeatSpeakingBadgeHtml() : ''}
      </div>
      ${D.DSE_PEERS.map(peer => {
        const cnt = counts[peer.id] || 0;
        const isSpeaking = uiState.drillActivePeer === peer.id;
        const subTxt = hasStarted
          ? `${peer.zhTag} · ${cnt ? `已发 ${cnt} 次` : '待发言'}`
          : peer.zhTag;
        return `
        <div class="dse-seat-pill ${isSpeaking ? 'speaking' : ''}">
          <span class="dse-seat-av" style="background:${peer.avatarBg};color:${peer.avatarColor};">
            ${peer.avatar ? `<img src="${esc(peer.avatar)}" alt="${esc(peer.name)}" />` : esc(peer.initials)}
          </span>
          <div class="dse-seat-info">
            <div class="dse-seat-name">${esc(peer.name)} (${esc(peer.candidateCode.slice(-1))})</div>
            <div class="dse-seat-tag">${esc(subTxt)}</div>
          </div>
          ${isSpeaking ? buildSeatSpeakingBadgeHtml() : ''}
        </div>`;
      }).join('')}
    `;
  }

  function renderPartACoachBar() {
    const bar = $('pa-coach-bar');
    if (!bar) return;
    if (!uiState.drillShowCoach || !uiState.drillTurns.length || uiState.drillBusy || uiState.drillReport) {
      bar.style.display = 'none';
      bar.innerHTML = '';
      return;
    }
    const tip = uiState.drillCoachTip || '可先肯定刚才同学的观点，再补充一个贴近香港生活的具体例子。';
    const stems = Array.isArray(uiState.drillSuggestedStems) ? uiState.drillSuggestedStems : [];
    const activeStem = uiState.drillActiveStem || '';

    bar.style.display = 'flex';
    bar.innerHTML = `
      <div class="dse-coach-tip-row">
        <span class="dse-coach-tag">策略提示</span>
        <span>${esc(tip)}</span>
      </div>
      ${stems.length ? `
        <div class="dse-stems-row">
          ${stems.map((s, i) => `<button type="button" class="dse-stem-chip ${activeStem === s ? 'active' : ''}" data-pa-stem-idx="${i}">${esc(s)}</button>`).join('')}
        </div>` : ''}
      ${activeStem ? `
        <div class="dse-stem-cue">
          <span><strong>参考起手句：</strong>“${esc(activeStem)}”</span>
          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
            <button type="button" class="dse-btn-secondary" id="btn-pa-stem-speak" style="height:36px;padding:0 14px;font-size:15.5px;">${SPK_SVG} 试听</button>
            <button type="button" class="dse-mini-spk" id="btn-pa-stem-close" title="收起参考句" style="font-size:16px;padding:2px 6px;">✕</button>
          </div>
        </div>` : ''}
    `;

    bar.querySelectorAll('[data-pa-stem-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const stem = stems[Number(btn.dataset.paStemIdx)] || '';
        uiState.drillActiveStem = uiState.drillActiveStem === stem ? '' : stem;
        renderPartACoachBar();
      });
    });
    if ($('btn-pa-stem-speak') && activeStem) {
      $('btn-pa-stem-speak').addEventListener('click', () => {
        host().speakText(activeStem, 'chloe', null, { rate: 0.94 });
      });
    }
    if ($('btn-pa-stem-close')) {
      $('btn-pa-stem-close').addEventListener('click', () => {
        uiState.drillActiveStem = '';
        renderPartACoachBar();
      });
    }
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
            <span class="dse-welcome-play-badge" aria-hidden="true">
              <svg width="11" height="12" viewBox="0 0 12 14" fill="none">
                <path d="M1.8 1.5C1.8 0.95 2.4 0.62 2.86 0.91L10.7 5.91C11.12 6.18 11.12 6.82 10.7 7.09L2.86 12.09C2.4 12.38 1.8 12.05 1.8 11.5V1.5Z" fill="currentColor"/>
              </svg>
            </span>
            <span>Bosco 率先发言</span>
          </button>
        </div>`;
  }

  function renderDiscussionBubbleHtml(t, idx, opts = {}) {
    const isYou = t.role === 'candidate';
    const peer = D.DSE_PEERS.find(p => p.id === t.peerId);
    const badgeColor = isYou ? '#2f63eb' : (peer ? peer.avatarColor : '#475569');
    const zhLine = (!isYou && opts && opts.showZh && t.zhSummary)
      ? `<div class="dse-turn-zh">${esc(t.zhSummary)}</div>`
      : '';
    return `
      <div class="dse-turn-row ${isYou ? 'you' : 'peer'}">
        <div class="dse-turn-head">
          <span class="dse-turn-badge" style="background:${badgeColor}18;color:${badgeColor};">${esc(t.speakerLabel)}</span>
          ${!isYou ? `<button type="button" class="dse-mini-spk" data-replay-turn="${idx}" title="朗读此句">${SPK_SVG}</button>` : ''}
        </div>
        <div class="dse-turn-bubble ${isYou ? 'you' : 'peer'}">${esc(t.text)}${zhLine}</div>
      </div>`;
  }

  function wireBubbleReplay(container, list, onSpeakerChange = null) {
    container.querySelectorAll('[data-replay-turn]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = list[Number(btn.dataset.replayTurn)];
        if (!item) return;
        const peer = D.DSE_PEERS.find(p => p.id === item.peerId);
        if (typeof onSpeakerChange === 'function') onSpeakerChange(item.peerId || null);
        host().speakText(item.text, peer ? peer.voicePersona : 'bosco', () => {
          if (typeof onSpeakerChange === 'function') onSpeakerChange(null);
        });
      });
    });
  }

  async function advancePartADiscussion(studentText, voiceMeta = null, opts = {}) {
    if (uiState.drillBusy || !uiState.drillPaper) return;
    const passTurn = Boolean(opts && opts.passTurn);
    const clean = String(studentText || '').trim();
    let candidateEntry = null;
    if (clean) {
      candidateEntry = {
        role: 'candidate',
        speakerLabel: 'Candidate A · 你',
        text: clean,
        audioMeta: voiceMeta || null
      };
      uiState.drillTurns.push(candidateEntry);
    }
    uiState.drillBusy = true;
    renderPartADrillStage();

    const roundIdx = uiState.drillTurns.filter(t => t.role === 'candidate').length - (clean ? 1 : 0);
    let res = null;
    try {
      res = await D.stepPartADiscussion({
        paper: uiState.drillPaper,
        groupStyle: uiState.drillGroupStyle,
        prepNotes: $('pa-prep-textarea') ? $('pa-prep-textarea').value : '',
        turnHistory: uiState.drillTurns,
        studentTurn: clean,
        coveredBullets: uiState.drillCoveredBullets,
        activeBullets: uiState.drillActiveBullets,
        preferredBulletIdx: uiState.drillFocusBullet,
        roundIdx: Math.max(0, roundIdx),
        passTurn,
        sessionId: uiState.drillSessionId
      });
    } catch (err) {
      res = null;
    } finally {
      uiState.drillBusy = false;
    }
    if (res && res.ok) {
      if (candidateEntry) {
        candidateEntry.bulletIdx = res.candidateBulletIdx != null ? res.candidateBulletIdx : res.currentBulletIdx;
      }
      uiState.drillCoveredBullets = res.coveredBullets || uiState.drillCoveredBullets;
      uiState.drillActiveBullets = res.activeBullets || uiState.drillActiveBullets;
      if (uiState.drillFocusBullet !== null && res.currentBulletIdx === uiState.drillFocusBullet) {
        uiState.drillFocusBullet = null;
      }
      uiState.drillCoachTip = res.coachTip || '';
      uiState.drillSuggestedStems = Array.isArray(res.suggestedStems) ? res.suggestedStems : [];
      uiState.drillActiveStem = '';
      // 一次严格只有一位同学发言，杜绝同时弹出两个气泡
      const singleTurn = (res.peerTurns || [])[0];
      if (singleTurn) {
        uiState.drillTurns.push({
          role: 'peer',
          peerId: singleTurn.peerId,
          speakerLabel: singleTurn.speakerLabel,
          text: singleTurn.text,
          zhSummary: singleTurn.zhSummary,
          bulletIdx: singleTurn.bulletIdx != null ? singleTurn.bulletIdx : res.currentBulletIdx
        });
        uiState.drillActivePeer = singleTurn.peerId;
        const peerObj = D.DSE_PEERS.find(p => p.id === singleTurn.peerId);
        host().speakText(singleTurn.text, peerObj ? peerObj.voicePersona : 'bosco', () => {
          uiState.drillActivePeer = null;
          if ($('pa-seats-bar')) renderPartASeatsBar();
        });
      }
    }
    renderPartADrillStage();
  }

  async function finishPartADrillEval() {
    if (uiState.drillBusy || !uiState.drillPaper) return;
    if (host().stopAllAudio) host().stopAllAudio();
    const pendingDraft = (paVoiceCtrl.getDraft ? paVoiceCtrl.getDraft() : '').trim();
    if (pendingDraft && /[A-Za-z0-9]/.test(pendingDraft)) {
      uiState.drillTurns.push({
        role: 'candidate',
        speakerLabel: 'Candidate A · 你',
        text: pendingDraft,
        audioMeta: null
      });
    }
    const candidateCount = uiState.drillTurns.filter(t => t.role === 'candidate').length;
    await paVoiceCtrl.stopForEval();
    uiState.drillBusy = true;
    const evalBtn = $('btn-pa-finish-eval');
    if (evalBtn) {
      evalBtn.disabled = true;
      evalBtn.textContent = candidateCount ? 'AI 评核中...' : '正在结算...';
    }
    $('pa-chat-stream').innerHTML = `<div class="dse-turn-loading" style="padding:40px;">${candidateCount ? 'AI 考官正在按 HKEAA Paper 4 四维 0–7 量表精评你的小组互动表现...' : '正在结束本次 Part A 练习并生成总结报告...'}</div>`;
    const rep = await D.evaluatePartADrill({
      paper: uiState.drillPaper,
      turnHistory: uiState.drillTurns,
      prepNotes: $('pa-prep-textarea') ? $('pa-prep-textarea').value : '',
      coveredBullets: uiState.drillCoveredBullets,
      activeBullets: uiState.drillActiveBullets
    });
    uiState.drillBusy = false;
    if (evalBtn) {
      evalBtn.disabled = false;
      evalBtn.textContent = '结束练习';
    }
    uiState.drillReport = null;
    const savedRep = (D.saveDrillHistoryItem && D.saveDrillHistoryItem(rep)) || rep;
    if (D.markDrillProgress && uiState.drillPaper && candidateCount > 0) {
      D.markDrillProgress(`${uiState.drillPaper.id}::partA`, 'completed', { dseLevel: savedRep.dseLevel });
    }
    renderPartADrillStage();
    C.openDseReport(savedRep, 'topic-chat');
  }

  function renderPartAReportHtml(rep) {
    const tierMeta = rep.targetTierMeta || {};
    const tierRangeLabel = tierMeta.tierRangeLabel || '阶梯';
    const sampleRangeLabel = tierMeta.sampleRangeLabel || '进阶';
    const domCards = D.HKEAA_DOMAINS.map(d => {
      const info = rep.domains[d.key] || { score: 0, comment: '' };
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
          <div style="font-size:19px;font-weight:700;color:#1e2430;margin-bottom:10px;">真实作答 ${esc(tierRangeLabel)} 升档改写</div>
          ${(rep.upgrades && rep.upgrades.length)
            ? rep.upgrades.map(u => `
              <div class="dse-up-item">
                <div><span class="dse-tag-err">原句</span> ${esc(u.original)}</div>
                <div style="margin-top:6px;"><span class="dse-tag-ok">${esc(u.targetLabel || `${tierRangeLabel} 升级`)}</span> <strong>${esc(u.upgraded)}</strong></div>
                <div style="margin-top:5px;font-size:16px;color:#526075;">${esc(u.note)}</div>
              </div>`).join('')
            : '<div style="font-size:16px;color:#64748b;">本次暂无可改写的个人有效英文原句。</div>'}
        </div>

        ${rep.modelTurn ? `
          <div class="dse-rep-sample">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <span style="font-size:19px;font-weight:700;color:#0e8a62;">${esc(sampleRangeLabel)} 同伴阶梯接话示范</span>
              <button type="button" class="dse-btn-secondary" data-play-model="1">${SPK_SVG} 示范朗读</button>
            </div>
            <div style="font-size:18px;line-height:1.62;color:#1e293b;">“${esc(rep.modelTurn)}”</div>
          </div>` : ''}

        <div style="display:flex;gap:12px;margin-top:4px;">
          <button type="button" class="dse-btn-secondary" id="btn-pa-retry">再练一轮 Part A</button>
          <button type="button" class="dse-btn-primary" id="btn-pa-to-pb">接着练本卷 Part B</button>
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
        if (host().isRecorderSpeaking && host().isRecorderSpeaking()) {
          host().stopActiveRecorder(true);
        }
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


  Object.assign(_NS, { buildSeatSpeakingBadgeHtml, renderPartASeatsBar, renderPartACoachBar, buildPartAWelcomeHtml, renderDiscussionBubbleHtml, wireBubbleReplay, advancePartADiscussion, finishPartADrillEval, renderPartAReportHtml, wireReportInteractions, startPartBStopwatch, updatePartBClockUi, renderPartBDrillStage, submitPartBDrillAnswer });
})(window);
