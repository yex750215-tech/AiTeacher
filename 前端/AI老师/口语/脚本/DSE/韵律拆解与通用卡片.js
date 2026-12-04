/**
 * DSE 发音语调拆解、诊断标签与通用报告组件 (前端/AI老师/口语/脚本/DSE/韵律拆解与通用卡片.js)
 */
(function (global) {
  'use strict';
  const C = global.DseUi._ctx;
  const { D, $, esc, host, fmtBand, SPK_SVG, uiState, clearAllTimers } = C;
  const RPT_SPK_SVG = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M11 5.2L6.6 8.8H3.8a1.3 1.3 0 0 0-1.3 1.3v3.8a1.3 1.3 0 0 0 1.3 1.3h2.8L11 18.8a.9.9 0 0 0 1.5-.7V5.9a.9.9 0 0 0-1.5-.7z" fill="currentColor"/><path d="M15.8 8.7a4.8 4.8 0 0 1 0 6.6" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M18.6 6a8.6 8.6 0 0 1 0 12" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>';

  const _NS = C;

  const buildDseRadarSvg = (...a) => _NS.buildDseRadarSvg(...a);

  /* ==================== 5. 口语表现自动诊断 & 发音语调拆解（重音 / 停顿 / 升降调 / 跟读对比） ==================== */
  const OK_DIAG_LABELS = {
    hesitation: '无明显卡顿',
    grammar: '语法稳定',
    relevance: '紧扣题干',
    elaboration: '拓展充分',
    interaction: '互动积极'
  };

  function buildAutoTagsHtml(rawRep) {
    const rep = D.ensureReportDiagnostics ? D.ensureReportDiagnostics(rawRep) : rawRep;
    const tagsInfo = rep && rep.autoTags;
    if (!tagsInfo || !Array.isArray(tagsInfo.checks) || !tagsInfo.checks.length) return '';

    const flagged = tagsInfo.checks.filter(c => c.flagged);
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
      const passLabel = OK_DIAG_LABELS[c.key] || c.label;
      return `<span class="dse-auto-tag ok" title="${esc(c.detail)}">${esc(passLabel)}</span>`;
    }).join('');

    const reasonsHtml = flagged.length
      ? `<div class="dse-tag-reasons flagged">${flagged.map(c => `<div class="dse-tag-reason-item">• <b>${esc(c.label)}</b>：${esc(c.detail)}</div>`).join('')}</div>`
      : (tagsInfo.noSpeech
        ? `<div class="dse-tag-reasons"><div class="dse-tag-reason-item">• ${esc(tagsInfo.summaryText || '本次未检测到有效英文发言，暂未生成口语诊断问题项。')}</div></div>`
        : '');

    return `
      <div class="dse-tags-section" data-auto-tags-box="1">
        <div class="dse-tags-head">
          <div class="dse-tags-title">
            <span>口语表现自动诊断</span>
            ${acChip}
          </div>
        </div>
        <div class="dse-tags-row">${pillsHtml}</div>
        ${reasonsHtml}
      </div>`;
  }

  function buildCompactHistTagsHtml(rawItem) {
    const rep = D.ensureReportDiagnostics ? D.ensureReportDiagnostics(rawItem) : rawItem;
    const autoTags = rep && rep.autoTags;
    const flagged = (autoTags && Array.isArray(autoTags.flaggedTags)) ? autoTags.flaggedTags : [];
    if (autoTags && autoTags.noSpeech) {
      return '<div class="dse-hist-tags"><span class="dse-auto-tag muted" style="font-size:15px;padding:3px 10px;">— 未发言</span></div>';
    }
    if (!flagged.length) {
      const hasApplicable = autoTags && Array.isArray(autoTags.checks) && autoTags.checks.some(c => c && c.applicable);
      if (!hasApplicable) {
        return '<div class="dse-hist-tags"><span class="dse-auto-tag muted" style="font-size:15px;padding:3px 10px;">— 样本偏短</span></div>';
      }
      return '<div class="dse-hist-tags"><span class="dse-hist-tag-ok">✓ 表达达标</span></div>';
    }
    return `<div class="dse-hist-tags">${flagged.slice(0, 3).map(t => `<span class="dse-hist-tag-warn">${esc(t)}</span>`).join('')}</div>`;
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
      activeIdx: 0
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

      const tabsHtml = items.map((it, i) => `
        <button type="button" class="dse-prosody-tab ${i === idx ? 'active' : ''}" data-pro-tab="${i}"${it.tierReason ? ` title="${esc(it.tierReason)}"` : ''}>
          ${esc(it.sourceLabel)}
        </button>`).join('');

      const lexHtml = (cur.focusWords && cur.focusWords.length)
        ? `<div class="dse-prosody-lex">${cur.focusWords.map(w => `<span class="pro-lex-chip">${esc(w.split)}${w.ipa ? `<span>${esc(w.ipa)}</span>` : ''}</span>`).join('')}</div>`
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
              <button type="button" class="dse-btn-secondary" data-pro-act="play-std" style="height:48px;padding:0 22px;font-size:17px;">标准范读</button>
              <button type="button" class="dse-btn-secondary" data-pro-act="play-slow" style="height:48px;padding:0 22px;font-size:17px;">慢速精听</button>
            </div>
          </div>
        </div>`;

      mountEl.querySelectorAll('[data-pro-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          stopHighlight();
          host().stopAllAudio();
          state.activeIdx = Number(btn.dataset.proTab) || 0;
          render();
        });
      });

      mountEl.querySelectorAll('[data-pro-act]').forEach(btn => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.proAct;
          if (act === 'play-std') {
            playWithWordSync(cur, 0.96);
          } else if (act === 'play-slow') {
            playWithWordSync(cur, 0.76);
          }
        });
      });
    };

    render();
  }

  function buildDimCardHtml(d, info) {
    const sc = Math.max(0, Math.min(7, Math.round(Number(info && info.score) || 0)));
    const bandTag = (info && info.bandTag) || (sc === 0 ? 'Band 0 · 未发言' : `Band ${sc}`);
    const segments = [1, 2, 3, 4, 5, 6, 7].map(step => (
      `<span class="dse-dim-seg ${step <= sc ? 'filled' : ''}" style="${step <= sc ? `background:${d.color};` : ''}"></span>`
    )).join('');
    const highlightsList = (info && Array.isArray(info.highlights) && info.highlights.length)
      ? info.highlights
      : ((info && info.highlight) ? [info.highlight] : []);
    const advicesList = (info && Array.isArray(info.advices) && info.advices.length)
      ? info.advices
      : ((info && info.advice) ? [info.advice] : []);

    const isWarnDim = sc <= 2 || (info && info.insightTone === 'warn');
    const leftBoxCls = isWarnDim ? 'warn' : 'highlight';
    const leftBadgeCls = isWarnDim ? 'warn' : 'ok';
    const leftBadgeTxt = sc === 0 ? '实况' : (sc <= 2 ? '诊断' : (sc <= 4 ? '实况' : '亮点'));
    const leftSubTxt = sc === 0
      ? '未采集到有效作答'
      : (sc <= 2 ? '当前真实作答诊断' : (sc <= 4 ? '本场真实表现要点' : '本场已体现优势'));
    const adviceSubTxt = sc === 0
      ? '开口第一步抓手'
      : (sc <= 2 ? '夯实基础提分抓手' : (sc <= 4 ? '稳步升档抓手' : '冲星提分抓手'));

    return `
      <div class="dse-rep-dim-card">
        <div class="dse-rep-dim-top">
          <div class="dse-dim-title-wrap">
            <span class="dse-dim-dot" style="background:${d.color};"></span>
            <div style="min-width:0;">
              <div class="dse-dim-zh">${esc(d.zh)}</div>
              <div class="dse-dim-en">${esc(d.en)}</div>
            </div>
          </div>
          <div class="dse-dim-score-wrap">
            <span class="dse-dim-band-pill" style="color:${d.color};background:${d.bg};border-color:${d.color}30;">${esc(bandTag)}</span>
            <span class="dse-rep-score" style="color:${d.color};">${esc(fmtBand(sc))}<small> /7</small></span>
          </div>
        </div>
        <div class="dse-dim-scale" aria-label="${esc(d.zh)} ${sc} / 7 分">${segments}</div>
        <div class="dse-rep-dim-desc">${esc((info && info.comment) || '')}</div>
        ${(highlightsList.length || advicesList.length) ? `
          <div class="dse-dim-insights">
            ${highlightsList.length ? `
              <div class="dse-dim-insight ${leftBoxCls}">
                <div class="dse-insight-head">
                  <span class="dse-insight-badge ${leftBadgeCls}">${esc(leftBadgeTxt)}</span>
                  <span class="dse-insight-sub">${esc(leftSubTxt)}</span>
                </div>
                <ul class="dse-insight-list ${leftBadgeCls}">
                  ${highlightsList.map(txt => `<li>${esc(txt)}</li>`).join('')}
                </ul>
              </div>` : ''}
            ${advicesList.length ? `
              <div class="dse-dim-insight advice">
                <div class="dse-insight-head">
                  <span class="dse-insight-badge tip">建议</span>
                  <span class="dse-insight-sub">${esc(adviceSubTxt)}</span>
                </div>
                <ul class="dse-insight-list tip">
                  ${advicesList.map(txt => `<li>${esc(txt)}</li>`).join('')}
                </ul>
              </div>` : ''}
          </div>` : ''}
      </div>`;
  }

  function buildUpgradesItemsHtml(upgrades, noCandidateSpeech = false) {
    if (Array.isArray(upgrades) && upgrades.length) {
      return upgrades.map((u, idx) => `
        <div class="dse-up-item">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;">
            <div style="flex:1;min-width:0;">
              <div><span class="dse-tag-err">原句 ${upgrades.length > 1 ? idx + 1 : ''}</span> ${esc(u.original)}</div>
              <div style="margin-top:9px;"><span class="dse-tag-ok">${esc(u.targetLabel || '5** 升级')}</span> <strong>${esc(u.upgraded)}</strong></div>
              <div style="margin-top:8px;font-size:17px;color:#526075;line-height:1.58;">${esc(u.note)}</div>
            </div>
            ${u.upgraded ? `<button type="button" class="dse-rpt-spk-btn" data-play-up-idx="${idx}" title="朗读升档示范" aria-label="朗读">${RPT_SPK_SVG}</button>` : ''}
          </div>
        </div>`).join('');
    }
    return `<div style="padding:20px 22px;border-radius:16px;background:#f8fafc;color:#64748b;font-size:18px;line-height:1.6;">${noCandidateSpeech ? '本次未记录英文发言，暂无个人原句改写；可先参考下方阶梯示范积累开场与互动句型。' : '本次表达句式整体自然，继续保持高阶词块与从句准确度即可。'}</div>`;
  }

  function wireUpgradeAudioBtns(container, upgrades, persona = 'chloe') {
    if (!container || !Array.isArray(upgrades)) return;
    container.querySelectorAll('[data-play-up-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = upgrades[Number(btn.dataset.playUpIdx)];
        if (item && item.upgraded) host().speakText(item.upgraded, persona);
      });
    });
  }

  /**
   * 构造 DSE 报告顶部三栏仪表盘 + 口语表现自动诊断总览卡（专项与模考共用）。
   */
  function buildReportHeroHtml(rep, opts = {}) {
    const kpiItems = Array.isArray(opts.kpiItems) ? opts.kpiItems : [];
    const heroKpisHtml = kpiItems.length
      ? `
        <div class="dse-hero-kpis cols-${kpiItems.length}">
          ${kpiItems.map(k => `
            <div class="dse-hero-kpi${k.accent ? ' accent' : ''}">
              <span class="dse-hero-kpi-lbl">${esc(k.label)}</span>
              <span class="dse-hero-kpi-val">${esc(k.value)}</span>
            </div>`).join('')}
        </div>`
      : '';
    const total28Num = Math.max(0, Math.min(28, Number(rep.total28) || 0));
    const levelStr = String(rep.dseLevel || '—');

    return `
      <div class="dse-rpt-hero">
        <div class="dse-rpt-hero-top">
          <div class="dse-rpt-medallion">
            <div class="dse-med-lvl${levelStr.length >= 10 ? ' compact' : ''}">${esc(levelStr)}</div>
            <div class="dse-med-tot">总分 ${esc(total28Num)} / 28</div>
          </div>
          <div class="dse-hero-center">
            <div class="dse-hero-head">
              <div class="dse-hero-title">${esc(opts.title || rep.paperTitle || 'HKDSE Paper 4 评核报告')}</div>
              ${opts.subtitle ? `<div class="dse-hero-sub-en">${esc(opts.subtitle)}</div>` : ''}
            </div>
            ${heroKpisHtml}
          </div>
          <div class="dse-hero-radar-card">
            <div style="flex-shrink:0;">${buildDseRadarSvg(rep.domains, 194)}</div>
          </div>
        </div>
        ${buildAutoTagsHtml(rep)}
      </div>`;
  }


  Object.assign(_NS, { OK_DIAG_LABELS, buildAutoTagsHtml, buildCompactHistTagsHtml, buildProsodyTokensHtml, mountProsodySection, buildDimCardHtml, buildUpgradesItemsHtml, wireUpgradeAudioBtns, buildReportHeroHtml });
})(window);
