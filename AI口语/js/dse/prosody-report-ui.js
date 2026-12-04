/**
 * 发音语调拆解、自动质检标签、DSE 雷达图及专项/模考报告渲染
 */
(function (global) {
  'use strict';
  const C = global.DseUi._ctx;
  const { D, $, esc, host, fmtBand, SPK_SVG, uiState, clearAllTimers } = C;

  /* ==================== 5. 录音作业自动标签 & 发音语调拆解（重音 / 停顿 / 升降调 / 跟读对比） ==================== */
  function buildAutoTagsHtml(rawRep) {
    const rep = D.ensureReportDiagnostics ? D.ensureReportDiagnostics(rawRep) : rawRep;
    const tagsInfo = rep && rep.autoTags;
    if (!tagsInfo || !Array.isArray(tagsInfo.checks) || !tagsInfo.checks.length) return '';

    const flagged = tagsInfo.checks.filter(c => c.flagged);
    const badgeCls = flagged.length ? 'flagged' : 'ok';
    const badgeTxt = flagged.length ? `⚠ 自动标记 ${flagged.length} 项待改进问题` : '✓ 自动质检全达标';
    const ac = tagsInfo.audioSummary;
    const acChip = ac
      ? `<span class="dse-stat-chip blue">🎙️ 录音 ${esc(ac.durationSec)}s · ${esc(ac.pauseCount)} 处停顿${ac.wpm ? ` · ${esc(ac.wpm)} 词/分` : ''}</span>`
      : '';

    const pillsHtml = tagsInfo.checks.map(c => {
      if (c.flagged) {
        return `<span class="dse-auto-tag flagged" title="${esc(c.detail)}">⚠ ${esc(c.label)}</span>`;
      }
      if (!c.applicable) {
        return `<span class="dse-auto-tag muted" title="${esc(c.detail)}">— ${esc(c.label)}</span>`;
      }
      return `<span class="dse-auto-tag ok" title="${esc(c.detail)}">✓ ${esc(c.label)}</span>`;
    }).join('');

    const reasonsHtml = flagged.length
      ? `<div class="dse-tag-reasons">${flagged.map(c => `<div class="dse-tag-reason-item">• <b>${esc(c.label)}</b>：${esc(c.detail)}</div>`).join('')}</div>`
      : `<div class="dse-tag-reasons"><div>✓ ${esc(tagsInfo.summaryText)}</div></div>`;

    return `
      <div class="dse-tags-section" data-auto-tags-box="1">
        <div class="dse-tags-head">
          <div class="dse-tags-title">
            <span>录音作业自动标签</span>
            <span class="dse-auto-tag ${badgeCls}" style="padding:3px 11px;font-size:13.5px;">${badgeTxt}</span>
            ${acChip}
          </div>
          <div class="dse-tags-row">${pillsHtml}</div>
        </div>
        ${reasonsHtml}
      </div>`;
  }

  function buildCompactHistTagsHtml(rawItem) {
    const rep = D.ensureReportDiagnostics ? D.ensureReportDiagnostics(rawItem) : rawItem;
    const flagged = (rep && rep.autoTags && Array.isArray(rep.autoTags.flaggedTags)) ? rep.autoTags.flaggedTags : [];
    if (!flagged.length) {
      return '<div class="dse-hist-tags"><span class="dse-hist-tag-ok">✓ 表达达标</span></div>';
    }
    return `<div class="dse-hist-tags">${flagged.slice(0, 3).map(t => `<span class="dse-hist-tag-warn">⚠ ${esc(t)}</span>`).join('')}</div>`;
  }

  function buildProsodyTokensHtml(tokens) {
    return (tokens || []).map(tok => {
      if (tok.type === 'pause') {
        const isLong = tok.pauseKind === 'long';
        return `<span class="pro-pause ${isLong ? 'long' : 'short'}" title="${isLong ? '句末长停顿 (~0.6s)' : '意群短停顿 (~0.3s)'}"><span>${isLong ? '‖' : '|'}</span><small>${isLong ? '0.6s' : '0.3s'}</small></span>`;
      }
      if (tok.type === 'tone') {
        const isRise = tok.tone === 'rise';
        return `<span class="pro-tone ${isRise ? 'rise' : 'fall'}" title="${isRise ? '升调：列举/从句延展或一般疑问' : '降调：核心结论与肯定陈述'}">${isRise ? '↗' : '↘'}</span>`;
      }
      const splitBadge = tok.syllableSplit ? `<span class="pro-stress-sub">${esc(tok.syllableSplit)}</span>` : '';
      return `<span class="pro-word ${tok.stressed ? 'stressed' : ''}" data-pro-word-idx="${esc(tok.wordIdx)}">${splitBadge}<span>${tok.stressed && !tok.syllableSplit ? 'ˈ' : ''}${esc(tok.text)}</span></span>`;
    }).join('');
  }

  function buildWaveStripHtml(peaks, label = '') {
    const arr = Array.isArray(peaks) && peaks.length ? peaks : [0.22, 0.45, 0.72, 0.56, 0.84, 0.4, 0.18, 0.65, 0.9, 0.52, 0.3, 0.74, 0.62, 0.25, 0.58, 0.82];
    const bars = arr.map(v => `<span class="dse-wave-bar" style="height:${Math.round(4 + Math.max(0.08, Math.min(1, Number(v) || 0.2)) * 18)}px;"></span>`).join('');
    return `<div class="dse-wave-strip" title="${esc(label || '录音能量波形')}">${bars}</div>`;
  }

  function mountProsodySection(mountEl, rawRep, slotPrefix = 'dse') {
    if (!mountEl || !rawRep) return;
    const rep = D.ensureReportDiagnostics ? D.ensureReportDiagnostics(rawRep) : rawRep;
    const items = Array.isArray(rep.prosodyItems) ? rep.prosodyItems : [];
    if (!items.length) {
      mountEl.style.display = 'none';
      return;
    }
    mountEl.style.display = '';
    const state = {
      activeIdx: 0,
      shadowResults: {},
      recording: false,
      fallbackOpen: false,
      draftText: ''
    };

    const stopHighlight = () => {
      if (uiState.prosodyHighlightTimer) {
        clearInterval(uiState.prosodyHighlightTimer);
        uiState.prosodyHighlightTimer = null;
      }
      mountEl.querySelectorAll('.pro-word.speaking').forEach(el => el.classList.remove('speaking'));
    };

    const playWithWordSync = (item, rate) => {
      stopHighlight();
      const wordEls = [...mountEl.querySelectorAll('.pro-word')];
      if (wordEls.length) {
        let cur = 0;
        const stepMs = Math.max(160, Math.round(310 / rate));
        wordEls[0].classList.add('speaking');
        uiState.prosodyHighlightTimer = setInterval(() => {
          wordEls.forEach(el => el.classList.remove('speaking'));
          cur += 1;
          if (cur >= wordEls.length) {
            stopHighlight();
            return;
          }
          wordEls[cur].classList.add('speaking');
        }, stepMs);
      }
      host().speakText(item.text, item.persona || 'examiner', stopHighlight, { rate });
    };

    const render = () => {
      const idx = Math.max(0, Math.min(state.activeIdx, items.length - 1));
      const cur = items[idx];
      const shadowRes = state.shadowResults[idx] || null;

      const tabsHtml = items.map((it, i) => `
        <button type="button" class="dse-prosody-tab ${i === idx ? 'active' : ''}" data-pro-tab="${i}">
          ${esc(it.sourceLabel)}
        </button>`).join('');

      const lexHtml = (cur.focusWords && cur.focusWords.length)
        ? `<div class="dse-prosody-lex">${cur.focusWords.map(w => `<span class="pro-lex-chip">${esc(w.split)}${w.ipa ? `<span>${esc(w.ipa)}</span>` : ''}</span>`).join('')}</div>`
        : '';

      const origAudioBtn = cur.audioUrl
        ? `<button type="button" class="dse-btn-secondary" data-pro-act="orig" style="height:44px;padding:0 18px;font-size:15.5px;">▶ 原声录音对比</button>${buildWaveStripHtml(cur.peaks, '本次原声波形')}`
        : `<button type="button" class="dse-btn-secondary" data-pro-act="orig" style="height:44px;padding:0 18px;font-size:15.5px;opacity:.75;" title="若未开启麦克风录制该句，可点右侧「跟读对比」现场录音对照">▶ 原声对照（暂无麦录）</button>`;

      const shadowBtnLabel = state.recording
        ? '⏹ 完成跟读并对比'
        : (shadowRes ? '🎙️ 重新跟读对比' : '🎙️ 跟读对比');

      const fallbackHtml = state.fallbackOpen
        ? `
          <div class="dse-shadow-fallback">
            <input type="text" class="voice-text-input" data-pro-fb-input="1" value="${esc(state.draftText)}" placeholder="当前环境未检测到可用麦克风，可直接输入或微调你跟读后的英文文本生成重音与流畅度对比..." style="font-size:16px;" />
            <button type="button" class="dse-btn-primary" data-pro-act="fb-submit" style="height:42px;padding:0 20px;font-size:15.5px;flex-shrink:0;">提交对比</button>
          </div>`
        : '';

      const resultHtml = shadowRes
        ? `
          <div class="dse-shadow-result" data-shadow-result-box="1">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
              <div class="dse-shadow-metrics">
                <span style="font-size:20px;font-weight:800;color:#15803d;">跟读匹配 ${esc(shadowRes.overallScore)}%</span>
                <span class="dse-stat-chip" style="background:#dcfce7;color:#15803d;">重音词命中 ${esc(shadowRes.stressHitCount)}/${esc(shadowRes.stressTotal)}</span>
                <span class="dse-stat-chip">词义覆盖 ${esc(shadowRes.coveragePct)}%</span>
                ${shadowRes.wpm ? `<span class="dse-stat-chip">语速 ${esc(shadowRes.wpm)} 词/分</span>` : ''}
                ${shadowRes.pauseCount ? `<span class="dse-stat-chip">停顿 ${esc(shadowRes.pauseCount)} 次</span>` : ''}
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                ${shadowRes.audioUrl ? `<button type="button" class="dse-btn-secondary" data-pro-act="play-shadow" style="height:38px;padding:0 14px;font-size:14.5px;">▶ 播放我的跟读</button>${buildWaveStripHtml(shadowRes.peaks, '跟读声波')}` : ''}
                <button type="button" class="dse-btn-secondary" data-pro-act="play-std" style="height:38px;padding:0 14px;font-size:14.5px;">🔊 对比标准示范</button>
              </div>
            </div>
            <div style="font-size:15.5px;color:#1e293b;line-height:1.55;">
              ${shadowRes.matchedStressWords.length ? shadowRes.matchedStressWords.map(w => `<span class="dse-shadow-word hit">✓ ${esc(w)}</span>`).join('') : ''}
              ${shadowRes.missedStressWords.length ? shadowRes.missedStressWords.map(w => `<span class="dse-shadow-word miss">△ 待加强重音: ${esc(w)}</span>`).join('') : ''}
            </div>
            <div style="font-size:15.5px;color:#166534;font-weight:600;">${esc(shadowRes.feedback)}</div>
          </div>`
        : '';

      mountEl.innerHTML = `
        <div class="dse-rpt-sec-title">
          <span>发音语调拆解与跟读对比</span>
          <div class="dse-prosody-legend">
            <span class="pro-legend-pill stress">ˈ 重音重读</span>
            <span class="pro-legend-pill pause">| 短停 · ‖ 长停</span>
            <span class="pro-legend-pill rise">↗ 升调</span>
            <span class="pro-legend-pill fall">↘ 降调</span>
          </div>
        </div>
        <div class="dse-prosody-tabs">${tabsHtml}</div>
        <div class="dse-prosody-stage" id="${esc(slotPrefix)}-prosody-stage">
          <div class="dse-prosody-tokens">${buildProsodyTokensHtml(cur.tokens)}</div>
          ${lexHtml}
          <div class="dse-prosody-tip">
            <strong>升降调规律：</strong>${esc(cur.toneSummary)}<br/>
            <strong>节奏点拨：</strong>${esc(cur.rhythmTip)}
          </div>
          <div class="dse-shadow-bar">
            <div class="dse-shadow-btns">
              <button type="button" class="dse-btn-secondary" data-pro-act="play-std" style="height:44px;padding:0 18px;font-size:15.5px;">${SPK_SVG} 标准范读</button>
              <button type="button" class="dse-btn-secondary" data-pro-act="play-slow" style="height:44px;padding:0 18px;font-size:15.5px;">🐢 慢速精听</button>
              ${origAudioBtn}
            </div>
            <button type="button" class="dse-btn-primary" data-pro-act="shadow" style="height:44px;padding:0 22px;font-size:16px;${state.recording ? 'background:#ef4444;border-color:#ef4444;' : ''}">${shadowBtnLabel}</button>
          </div>
          ${fallbackHtml}
          ${resultHtml}
        </div>`;

      mountEl.querySelectorAll('[data-pro-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          stopHighlight();
          host().stopAllAudio();
          state.activeIdx = Number(btn.dataset.proTab) || 0;
          state.fallbackOpen = false;
          render();
        });
      });

      mountEl.querySelectorAll('[data-pro-act]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const act = btn.dataset.proAct;
          if (act === 'play-std') {
            playWithWordSync(cur, 0.96);
          } else if (act === 'play-slow') {
            playWithWordSync(cur, 0.76);
          } else if (act === 'orig') {
            if (cur.audioUrl && host().playAudioUrl) {
              stopHighlight();
              host().playAudioUrl(cur.audioUrl);
            } else {
              host().showToast('该句尚未录制麦克风原声，可直接点击右侧「跟读对比」现场录音！', 2200);
            }
          } else if (act === 'play-shadow') {
            if (shadowRes && shadowRes.audioUrl && host().playAudioUrl) {
              stopHighlight();
              host().playAudioUrl(shadowRes.audioUrl);
            }
          } else if (act === 'shadow') {
            if (state.recording) {
              state.recording = false;
              render();
              await host().stopActiveRecorder(true);
              return;
            }
            stopHighlight();
            host().stopAllAudio();
            state.recording = true;
            state.fallbackOpen = false;
            render();
            const ok = await host().startVoiceCapture({
              suppressUnsupportedToast: true,
              maxWaitMs: 30000,
              onResult: (spokenTxt, src, meta) => {
                state.recording = false;
                const clip = toAudioClipMeta(meta);
                state.shadowResults[idx] = D.compareShadowReading({
                  targetText: cur.text,
                  targetProsody: cur,
                  spokenText: spokenTxt,
                  acousticMeta: clip
                });
                render();
              },
              onError: (code) => {
                state.recording = false;
                if (code === 'unsupported' || code === 'permission-denied') {
                  state.fallbackOpen = true;
                  state.draftText = cur.text;
                  host().showToast('未开启麦克风权限，已展开跟读文本演练对比栏', 2000);
                } else {
                  host().showToast('未识别到清晰语音，请再试一次', 1800);
                }
                render();
              }
            });
            if (!ok && state.recording) {
              state.recording = false;
              state.fallbackOpen = true;
              state.draftText = cur.text;
              render();
            }
          } else if (act === 'fb-submit') {
            const inp = mountEl.querySelector('[data-pro-fb-input]');
            const spoken = inp ? inp.value.trim() : '';
            if (!spoken) {
              host().showToast('请先输入你跟读的英文内容', 1600);
              return;
            }
            state.shadowResults[idx] = D.compareShadowReading({
              targetText: cur.text,
              targetProsody: cur,
              spokenText: spoken,
              acousticMeta: { durationMs: Math.max(2000, Math.round(spoken.split(/\s+/).length * 460)), pauseCount: 0 }
            });
            state.fallbackOpen = false;
            render();
          }
        });
      });

      const fbInp = mountEl.querySelector('[data-pro-fb-input]');
      if (fbInp) {
        fbInp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            const sub = mountEl.querySelector('[data-pro-act="fb-submit"]');
            if (sub) sub.click();
          }
        });
      }
    };

    render();
  }

  /* ==================== 5.5 HKEAA 官方 28 分制成绩单 (#view-mock-report) ==================== */
  function openOfficialMockReport(rawRep, returnView = 'mock-lobby') {
    clearAllTimers();
    uiState.mockReportReturnView = returnView || 'mock-lobby';
    host().showView('mock-report');
    if ($('btn-mr-return')) {
      $('btn-mr-return').textContent = uiState.mockReportReturnView === 'mock-history' ? '返回模考记录' : '返回模考大厅';
    }
    const body = $('mock-report-body');
    const rep = D.ensureReportDiagnostics ? D.ensureReportDiagnostics(rawRep) : rawRep;
    if (!body || !rep) return;

    const dimsHtml = D.HKEAA_DOMAINS.map(d => {
      const info = (rep.domains && rep.domains[d.key]) || { score: 5, comment: '' };
      return `
        <div class="dse-rep-dim-card" style="padding:20px 24px;">
          <div class="dse-rep-dim-top" style="font-size:19px;">
            <span>${esc(d.zh)} <small style="color:#64748b;font-weight:500;">${esc(d.en)}</small></span>
            <span class="dse-rep-score" style="color:${d.color};font-size:26px;">${esc(fmtBand(info.score))} <small>/7</small></span>
          </div>
          <div class="dse-rep-dim-desc" style="font-size:16px;margin-top:8px;">${esc(info.comment)}</div>
          <div class="dse-rep-bar-track"><div class="dse-rep-bar-fill" style="width:${Math.min(100, (Number(info.score) / 7) * 100)}%;background:${d.color};"></div></div>
        </div>`;
    }).join('');

    body.innerHTML = `
      <div class="dse-wb-shell" style="padding:14px;display:flex;flex-direction:column;gap:12px;">
        <div class="dse-report-hero-sheet" style="width:100%;">
          <img style="position:absolute;right:0;top:0;width:840px;height:100%;object-fit:cover;opacity:.75;pointer-events:none;" src="../首页/资源/imgMaskGroup.svg" alt="" />
          <div class="dse-score-medallion" style="position:relative;z-index:2;">
            <div style="font-size:14px;color:#64748b;font-weight:600;">HKDSE Paper 4</div>
            <div style="font-size:34px;font-weight:800;color:#2f63eb;line-height:1.15;margin-top:4px;">${esc(rep.dseLevel)}</div>
            <div style="font-size:15.5px;font-weight:700;color:#1d3458;margin-top:4px;">总分 ${esc(rep.total28)} / 28</div>
          </div>
          <div style="flex:1;position:relative;z-index:2;">
            <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:8px;">
              <span style="font-size:26px;font-weight:700;color:#1d3458;">${esc(rep.paperTitle)}</span>
              <span class="dse-stat-chip blue">HKEAA 官方 0–7 标准</span>
              <span class="dse-stat-chip">${rep.aiLive ? 'AI 考官实评' : '考场量化评估'}</span>
            </div>
            <div style="font-size:18px;color:#334155;line-height:1.58;">${esc(rep.overallSummary)}</div>
          </div>
        </div>
        ${buildAutoTagsHtml(rep)}
      </div>

      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:18px;">${dimsHtml}</div>

      <div id="mock-rpt-prosody-mount" class="dse-rpt-panel" style="flex-shrink:0;"></div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;">
        <div class="dse-rep-panel">
          <div style="font-size:19.5px;font-weight:700;color:#2f63eb;margin-bottom:10px;">Part A 小组互动表现</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
            <span class="dse-stat-chip" style="background:#f1f7ff;">个人发言 ${(rep.partAStats && rep.partAStats.turns) || 0} 轮</span>
            <span class="dse-stat-chip" style="background:#f1f7ff;">引用/邀人 ${(rep.partAStats && rep.partAStats.peerLinks) || 0} 次</span>
            <span class="dse-stat-chip" style="background:#f1f7ff;">议纲覆盖 ${(rep.partAStats && rep.partAStats.bulletsCovered) || 0}/${(rep.partAStats && rep.partAStats.bulletsTotal) || 4}</span>
          </div>
          <div style="font-size:16.5px;color:#334155;line-height:1.6;">${esc(rep.partAReview)}</div>
        </div>
        <div class="dse-rep-panel">
          <div style="font-size:19.5px;font-weight:700;color:#6d28d9;margin-bottom:10px;">Part B 个人短讲表现</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
            <span class="dse-stat-chip" style="background:#f5f3ff;color:#6d28d9;">${esc((rep.partBStats && rep.partBStats.questionType) || 'Part B')}</span>
            <span class="dse-stat-chip" style="background:#f5f3ff;color:#6d28d9;">短讲耗时 ${(rep.partBStats && rep.partBStats.durationSec) || 0}s</span>
          </div>
          <div style="font-size:16.5px;color:#334155;line-height:1.6;">${esc(rep.partBReview)}</div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1.1fr 0.9fr;gap:18px;">
        <div class="dse-rep-panel">
          <div style="font-size:19.5px;font-weight:700;color:#1e2430;margin-bottom:12px;">考场实录 -> 5** 逐句升档</div>
          ${(rep.upgrades || []).map(u => `
            <div class="dse-up-item" style="margin-bottom:10px;">
              <div><span class="dse-tag-err">原句</span> ${esc(u.original)}</div>
              <div style="margin-top:6px;"><span class="dse-tag-ok">5** 升级</span> <strong>${esc(u.upgraded)}</strong></div>
              <div style="margin-top:4px;font-size:14.5px;color:#526075;">${esc(u.note)}</div>
            </div>`).join('')}
        </div>
        <div class="dse-rep-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <span style="font-size:19.5px;font-weight:700;color:#0e8a62;">Part B 5** 满分示范</span>
            <button type="button" class="dse-btn-secondary" id="btn-mr-play-sample">${SPK_SVG} 考官范读</button>
          </div>
          <div style="font-size:16px;line-height:1.65;color:#1e293b;background:#f6f9ff;border:1px solid #e4efff;padding:15px 18px;border-radius:16px;">“${esc(rep.partBSampleScript || '')}”</div>
          <div style="margin-top:14px;display:flex;gap:12px;">
            <button type="button" class="dse-btn-secondary" id="btn-mr-drill-pa" style="flex:1;">针对练本卷 Part A</button>
            <button type="button" class="dse-btn-primary" id="btn-mr-drill-pb" style="flex:1;">针对练本卷 Part B</button>
          </div>
        </div>
      </div>`;

    mountProsodySection($('mock-rpt-prosody-mount'), rep, 'mock');

    if ($('btn-mr-play-sample') && rep.partBSampleScript) {
      $('btn-mr-play-sample').addEventListener('click', () => host().speakText(rep.partBSampleScript, 'examiner'));
    }
    if ($('btn-mr-drill-pa')) {
      $('btn-mr-drill-pa').addEventListener('click', () => C.startPartADrill(rep.paperId));
    }
    if ($('btn-mr-drill-pb')) {
      $('btn-mr-drill-pb').addEventListener('click', () => C.startPartBDrill(rep.paperId, 'adaptive'));
    }
  }

  /* ==================== 5.5 DSE 专项评分记录页 (#view-dse-history) & 专项报告页 (#view-dse-report) ==================== */
  function buildDseRadarSvg(domains, size = 186) {
    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.27;
    const axes = [
      { key: 'pronunciation', label: '发音', angle: -Math.PI / 2 },
      { key: 'communication', label: '策略', angle: 0 },
      { key: 'ideas', label: '组织', angle: Math.PI / 2 },
      { key: 'vocabulary', label: '词汇', angle: Math.PI }
    ];
    const pt = (ang, ratio) => `${(cx + Math.cos(ang) * r * ratio).toFixed(1)},${(cy + Math.sin(ang) * r * ratio).toFixed(1)}`;
    const rings = [1, 0.75, 0.5, 0.25].map(ratio => (
      `<circle cx="${cx}" cy="${cy}" r="${(r * ratio).toFixed(1)}" fill="${ratio === 1 ? 'rgba(241, 247, 255, 0.45)' : 'none'}" stroke="${ratio === 1 ? '#bfdbfe' : '#dbe7fe'}" stroke-width="${ratio === 1 ? '1.5' : '1.1'}" />`
    )).join('');
    const spokes = axes.map(a => (
      `<line x1="${cx}" y1="${cy}" x2="${(cx + Math.cos(a.angle) * r).toFixed(1)}" y2="${(cy + Math.sin(a.angle) * r).toFixed(1)}" stroke="#dbe7fe" stroke-width="1.2" />`
    )).join('');
    const polyPts = axes.map(a => {
      const val = Number((domains && domains[a.key] && domains[a.key].score) || 0);
      return pt(a.angle, Math.max(0.1, Math.min(1, val / 7)));
    }).join(' ');
    const dots = axes.map(a => {
      const val = Number((domains && domains[a.key] && domains[a.key].score) || 0);
      const ratio = Math.max(0.1, Math.min(1, val / 7));
      return `<circle cx="${(cx + Math.cos(a.angle) * r * ratio).toFixed(1)}" cy="${(cy + Math.sin(a.angle) * r * ratio).toFixed(1)}" r="4" fill="#2563eb" stroke="#ffffff" stroke-width="1.6" />`;
    }).join('');
    const labels = axes.map(a => {
      const lx = cx + Math.cos(a.angle) * (r + 22);
      const ly = cy + Math.sin(a.angle) * (r + 17) + 4;
      return `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="14" font-weight="700" fill="#475569">${esc(a.label)}</text>`;
    }).join('');
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" data-dse-radar="1" style="overflow:visible;" aria-hidden="true">${rings}${spokes}<polygon points="${polyPts}" fill="rgba(59,130,246,0.22)" stroke="#2563eb" stroke-width="2.2" stroke-linejoin="round" />${dots}${labels}</svg>`;
  }

  function openDseReport(rep, returnView = 'dse-history') {
    if (!rep) return;
    uiState.activeDseReport = rep;
    uiState.dseReportReturnView = returnView || 'dse-history';
    host().showView('dse-report');
  }

  function renderDseReportScreen() {
    const rawRep = uiState.activeDseReport || (D.loadDrillHistory()[0] || null);
    const rep = D.ensureReportDiagnostics ? D.ensureReportDiagnostics(rawRep) : rawRep;
    const body = $('dse-report-body');
    if (!body) return;
    if (!rep) {
      body.innerHTML = `<div class="dse-rpt-panel" style="text-align:center;padding:64px;"><div style="font-size:22px;font-weight:700;color:#1e293b;">暂无可查看的评分报告</div></div>`;
      return;
    }

    const isPartA = !/part\s*b/i.test(String(rep.mode || ''));
    if ($('drp-time-badge')) {
      $('drp-time-badge').textContent = rep.time || '刚刚';
      $('drp-time-badge').style.display = rep.time ? 'inline-flex' : 'none';
    }

    const topActs = $('drp-top-actions');
    if (topActs) {
      const hasPaper = !!(rep.paperId && D.getPaperById && D.getPaperById(rep.paperId));
      topActs.innerHTML = hasPaper
        ? `<button type="button" class="dse-btn-secondary" id="btn-drp-retry">${isPartA ? '再练 Part A' : '再练 Part B'}</button>`
          + (isPartA ? `<button type="button" class="dse-btn-primary" id="btn-drp-to-pb">接着练本卷 Part B →</button>` : '')
        : '';
      if ($('btn-drp-retry')) {
        $('btn-drp-retry').addEventListener('click', () => {
          if (isPartA) C.startPartADrill(rep.paperId);
          else C.startPartBDrill(rep.paperId, 'adaptive');
        });
      }
      if ($('btn-drp-to-pb')) {
        $('btn-drp-to-pb').addEventListener('click', () => C.startPartBDrill(rep.paperId, 'adaptive'));
      }
    }

    const m = rep.metrics || {};
    const statChips = isPartA
      ? `
        <span class="dse-stat-chip blue">发言 ${esc(m.turnCount || 0)} 轮</span>
        <span class="dse-stat-chip">词数 ${esc(m.wordCount || 0)} 词</span>
        <span class="dse-stat-chip">提纲覆盖 ${esc(m.bulletsCovered || 0)}/${esc(m.bulletsTotal || 4)}</span>
        <span class="dse-stat-chip">呼应队友 ${esc(m.peerInteractions || 0)} 次</span>
      `
      : `
        <span class="dse-stat-chip blue">${esc(rep.questionType || 'Part B 个人短讲')}</span>
        <span class="dse-stat-chip">耗时 ${esc(rep.durationSec || 0)}s</span>
        <span class="dse-stat-chip">约 ${esc(rep.wordCount || 0)} 词</span>
      `;

    const domCards = D.HKEAA_DOMAINS.map(d => {
      const info = (rep.domains && rep.domains[d.key]) || { score: 5, comment: '' };
      const sc = Number(info.score || 0);
      return `
        <div class="dse-rep-dim-card">
          <div class="dse-rep-dim-top">
            <span>${esc(d.zh)} <small style="color:#64748b;font-weight:500;">${esc(d.en)}</small></span>
            <span class="dse-rep-score" style="color:${d.color};">${esc(fmtBand(sc))} <small>/7</small></span>
          </div>
          <div class="dse-rep-dim-desc">${esc(info.comment)}</div>
          <div class="dse-rep-bar-track"><div class="dse-rep-bar-fill" style="width:${Math.min(100, (sc / 7) * 100)}%;background:${d.color};"></div></div>
        </div>`;
    }).join('');

    const xrayHtml = (!isPartA && rep.structureXray)
      ? `
        <div style="margin-top:6px;">
          <div class="dse-rpt-sec-title" style="margin-bottom:10px;">1 分钟短讲三段式结构诊断</div>
          <div class="dse-xray-grid">
            <div class="dse-xray-card">
              <div style="font-size:13.5px;font-weight:700;color:#2563eb;margin-bottom:4px;">0–10s 破题定调</div>
              <div style="font-size:15px;color:#334155;line-height:1.5;">${esc(rep.structureXray.opening || '')}</div>
            </div>
            <div class="dse-xray-card">
              <div style="font-size:13.5px;font-weight:700;color:#6d28d9;margin-bottom:4px;">10–45s 展开论证</div>
              <div style="font-size:15px;color:#334155;line-height:1.5;">${esc(rep.structureXray.body || '')}</div>
            </div>
            <div class="dse-xray-card">
              <div style="font-size:13.5px;font-weight:700;color:#059669;margin-bottom:4px;">45–60s 总结收束</div>
              <div style="font-size:15px;color:#334155;line-height:1.5;">${esc(rep.structureXray.closing || '')}</div>
            </div>
          </div>
        </div>`
      : '';

    const upgradesHtml = (rep.upgrades && rep.upgrades.length)
      ? rep.upgrades.map(u => `
          <div class="dse-up-item">
            <div><span class="dse-tag-err">原句</span> ${esc(u.original)}</div>
            <div style="margin-top:7px;"><span class="dse-tag-ok">5** 升级</span> <strong>${esc(u.upgraded)}</strong></div>
            <div style="margin-top:6px;font-size:15.5px;color:#526075;">${esc(u.note)}</div>
          </div>`).join('')
      : `<div style="padding:18px;border-radius:14px;background:#f8fafc;color:#64748b;font-size:16px;">本次表达句式整体自然，继续保持高阶词块与从句准确度即可。</div>`;

    const sampleText = isPartA ? rep.modelTurn : rep.sampleScript;
    const sampleTitle = isPartA ? 'Band 7 同伴高分接话示范' : 'Band 7 (5**) 考官示范短讲';

    body.innerHTML = `
      <div class="dse-rpt-hero" style="flex-direction:column;align-items:stretch;gap:16px;">
        <div style="display:flex;align-items:center;gap:24px;">
          <div class="dse-rpt-medallion">
            <div style="font-size:14px;font-weight:700;color:#3b5998;">HKEAA 预估等级</div>
            <div style="font-size:36px;font-weight:800;color:#2563eb;line-height:1.15;margin-top:6px;">${esc(rep.dseLevel)}</div>
            <div style="font-size:17px;font-weight:700;color:#1e3a8a;margin-top:6px;">总分 ${esc(rep.total28)} / 28</div>
          </div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:24px;font-weight:700;color:#0f172a;line-height:1.35;">${esc(rep.paperTitle || 'HKDSE Paper 4 专项评核')}</div>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:10px;">${statChips}</div>
          </div>
          <div style="flex-shrink:0;">${buildDseRadarSvg(rep.domains, 174)}</div>
        </div>
        ${buildAutoTagsHtml(rep)}
      </div>

      <div class="dse-rpt-cols">
        <div class="dse-rpt-panel">
          <div class="dse-rpt-sec-title">
            <span>HKEAA 四维能力精评（0–7 分）</span>
            <span style="font-size:14.5px;font-weight:600;color:#64748b;">标准等级对照 · 满分 28 分</span>
          </div>
          <div class="dse-rep-dims-grid">${domCards}</div>
          ${xrayHtml}
        </div>

        <div id="dse-rpt-prosody-mount" class="dse-rpt-panel"></div>

        <div class="dse-rpt-panel">
          <div class="dse-rpt-sec-title">
            <span>真实作答 5** 升档改写</span>
            <span style="font-size:14.5px;font-weight:600;color:#059669;">逐句点拨对比</span>
          </div>
          <div>${upgradesHtml}</div>
          ${sampleText ? `
            <div class="dse-rep-sample" style="margin-top:4px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span style="font-size:18.5px;font-weight:700;color:#0e8a62;">${sampleTitle}</span>
                <button type="button" class="dse-btn-secondary" id="btn-drp-play-sample" style="height:42px;font-size:16px;padding:0 16px;">${SPK_SVG} 示范朗读</button>
              </div>
              <div style="font-size:17.5px;line-height:1.64;color:#1e293b;">“${esc(sampleText)}”</div>
            </div>` : ''}
        </div>
      </div>`;

    mountProsodySection($('dse-rpt-prosody-mount'), rep, 'dse');

    if ($('btn-drp-play-sample') && sampleText) {
      $('btn-drp-play-sample').addEventListener('click', () => host().speakText(sampleText, isPartA ? 'chloe' : 'examiner'));
    }
  }

  function renderDseHistoryScreen() {
    document.querySelectorAll('[data-dse-hist-mode]').forEach(btn => {
      btn.classList.toggle('active', (btn.dataset.dseHistMode || 'all') === uiState.dseHistModeFilter);
    });

    const allList = D.loadDrillHistory();
    const list = uiState.dseHistModeFilter === 'all'
      ? allList.slice()
      : allList.filter(item => item.mode === uiState.dseHistModeFilter);

    const listEl = $('dse-hist-list-body');
    if (!listEl) return;
    if (!list.length) {
      listEl.innerHTML = `
        <div class="dse-empty-box" style="grid-column:1/-1;margin-top:40px;">
          <div style="font-size:26px;font-weight:700;color:#1e293b;">暂无该分类的 DSE 评分记录</div>
          <div style="font-size:19px;color:#64748b;margin-top:10px;">进入话题库完成一次 Part A 小组互动或 Part B 短讲，点击「结束练习」即会自动生成报告并存档于此。</div>
          <button type="button" class="dse-btn-primary" style="margin-top:22px;" data-nav="topics">前往 DSE 话题练习</button>
        </div>`;
      listEl.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', () => host().showView(b.dataset.nav)));
      return;
    }

    listEl.innerHTML = list.map((item, idx) => {
      const isPa = item.mode === 'Part A';
      const dm = item.domains || {};
      const dimsRow = [
        { k: 'pronunciation', l: '发音' },
        { k: 'communication', l: '策略' },
        { k: 'vocabulary', l: '词汇' },
        { k: 'ideas', l: '组织' }
      ].map(d => `<span class="dse-rec-dim-pill">${d.l} Band ${fmtBand((dm[d.k] && dm[d.k].score) || 0)}</span>`).join('');
      const statsStr = isPa
        ? `发言 ${(item.metrics && item.metrics.turnCount) || 0} 轮 · 提纲 ${(item.metrics && item.metrics.bulletsCovered) || 0}/${(item.metrics && item.metrics.bulletsTotal) || 4}`
        : `用时 ${item.durationSec || 0}s · 约 ${item.wordCount || 0} 词`;
      return `
        <div class="dse-rec-card" data-open-rec-idx="${idx}">
          <div>
            <div class="dse-rec-top">
              <div class="dse-rec-badges">
                <span class="dse-rec-mode ${isPa ? 'pa' : 'pb'}">${isPa ? 'Part A 小组' : 'Part B 短讲'}</span>
                ${item.questionType ? `<span class="dse-rec-typechip">${esc(item.questionType)}</span>` : ''}
              </div>
              <div class="dse-rec-meta-right">
                <span class="dse-rec-time">${esc(item.time || '')}</span>
                <button type="button" class="dse-rec-del" data-del-rec-id="${esc(item.id)}" title="删除此条记录" aria-label="删除">×</button>
              </div>
            </div>
            <div class="dse-rec-title" style="margin-top:10px;">${esc(item.paperTitle || 'HKDSE Paper 4 练习')}</div>
          </div>
          <div class="dse-rec-score-strip">
            <div>
              <span class="dse-rec-lvl">${esc(item.dseLevel)}</span>
              <span class="dse-rec-tot">${esc(item.total28)} / 28</span>
            </div>
            <div class="dse-rec-dims">${dimsRow}</div>
          </div>
          <div class="dse-rec-foot">
            <span class="dse-rec-stats">${esc(statsStr)}</span>
            ${buildCompactHistTagsHtml(item)}
          </div>
        </div>`;
    }).join('');

    listEl.querySelectorAll('[data-open-rec-idx]').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-del-rec-id]')) return;
        const item = list[Number(card.dataset.openRecIdx)];
        if (item) openDseReport(item, 'dse-history');
      });
    });
    listEl.querySelectorAll('[data-del-rec-id]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (D.deleteDrillHistoryItem) {
          D.deleteDrillHistoryItem(btn.dataset.delRecId);
          renderDseHistoryScreen();
          host().showToast('已移除该条评分记录', 1400);
        }
      });
    });
  }


  Object.assign(C, {
    buildAutoTagsHtml,
    buildCompactHistTagsHtml,
    mountProsodySection,
    openOfficialMockReport,
    openDseReport,
    renderDseReportScreen,
    renderDseHistoryScreen
  });
})(window);
