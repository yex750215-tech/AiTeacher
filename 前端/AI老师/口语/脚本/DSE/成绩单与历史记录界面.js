/**
 * DSE 官方 28 分成绩单与专项评分记录界面 (前端/AI老师/口语/脚本/DSE/成绩单与历史记录界面.js)
 */
(function (global) {
  'use strict';
  const C = global.DseUi._ctx;
  const { D, $, esc, host, fmtBand, SPK_SVG, uiState, clearAllTimers } = C;
  const RPT_SPK_SVG = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M11 5.2L6.6 8.8H3.8a1.3 1.3 0 0 0-1.3 1.3v3.8a1.3 1.3 0 0 0 1.3 1.3h2.8L11 18.8a.9.9 0 0 0 1.5-.7V5.9a.9.9 0 0 0-1.5-.7z" fill="currentColor"/><path d="M15.8 8.7a4.8 4.8 0 0 1 0 6.6" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M18.6 6a8.6 8.6 0 0 1 0 12" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>';

  const _NS = C;

  const buildAutoTagsHtml = (...a) => _NS.buildAutoTagsHtml(...a);
  const buildCompactHistTagsHtml = (...a) => _NS.buildCompactHistTagsHtml(...a);
  const buildProsodyTokensHtml = (...a) => _NS.buildProsodyTokensHtml(...a);
  const mountProsodySection = (...a) => _NS.mountProsodySection(...a);
  const buildDimCardHtml = (...a) => _NS.buildDimCardHtml(...a);
  const buildUpgradesItemsHtml = (...a) => _NS.buildUpgradesItemsHtml(...a);
  const wireUpgradeAudioBtns = (...a) => _NS.wireUpgradeAudioBtns(...a);
  const buildReportHeroHtml = (...a) => _NS.buildReportHeroHtml(...a);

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
      const info = (rep.domains && rep.domains[d.key]) || { score: 0, comment: '' };
      return buildDimCardHtml(d, info);
    }).join('');

    const pa = rep.partAStats || {};
    const pb = rep.partBStats || {};
    const paDiag = rep.partADiagnostics || {
      tone: 'ok',
      badge: '表现复盘',
      summary: rep.partAReview || '',
      observations: [],
      suggestions: []
    };
    const pbDiag = rep.partBDiagnostics || {
      tone: 'ok',
      badge: '表现复盘',
      summary: rep.partBReview || '',
      observations: [],
      suggestions: []
    };
    const renderMockDiagColumns = (diag, obsLabel, sugLabel) => {
      const obs = Array.isArray(diag.observations) ? diag.observations : [];
      const sug = Array.isArray(diag.suggestions) ? diag.suggestions : [];
      if (!obs.length && !sug.length) return '';
      const isWarn = diag.tone === 'warn';
      const leftCls = isWarn ? 'warn' : 'highlight';
      const leftBadgeCls = isWarn ? 'warn' : 'ok';
      return `
        <div class="dse-dim-insights">
          ${obs.length ? `
            <div class="dse-dim-insight ${leftCls}">
              <div class="dse-insight-head">
                <span class="dse-insight-badge ${leftBadgeCls}">${esc(diag.badge || '实况剖析')}</span>
                <span class="dse-insight-sub">${esc(obsLabel)}</span>
              </div>
              <ul class="dse-insight-list ${leftBadgeCls}">
                ${obs.map(txt => `<li>${esc(txt)}</li>`).join('')}
              </ul>
            </div>` : ''}
          ${sug.length ? `
            <div class="dse-dim-insight advice">
              <div class="dse-insight-head">
                <span class="dse-insight-badge tip">建议</span>
                <span class="dse-insight-sub">${esc(sugLabel)}</span>
              </div>
              <ul class="dse-insight-list tip">
                ${sug.map(txt => `<li>${esc(txt)}</li>`).join('')}
              </ul>
            </div>` : ''}
        </div>`;
    };
    const pbWordChip = pb.wordCount != null
      ? `<span class="dse-stat-chip" style="background:#f5f3ff;color:#6d28d9;">约 ${pb.wordCount} 词</span>`
      : '';
    const pbReplayChip = pb.replayDowngraded
      ? '<span class="dse-stat-chip" style="background:#fff7ed;color:#c2410c;">重听降阶题</span>'
      : '';
    const paWordChip = pa.wordCount != null
      ? `<span class="dse-stat-chip" style="background:#eff6ff;color:#1d4ed8;">有效词数 ${pa.wordCount} 词</span>`
      : '';

    const mockHeroHtml = buildReportHeroHtml(rep, {
      title: rep.paperTitle || 'HKDSE Paper 4 全真模考',
      subtitle: rep.paperTitleEn || '',
      kpiItems: [
        { label: 'Part A 发言', value: `${pa.turns || 0} 轮`, accent: true },
        { label: '议纲覆盖', value: `${pa.bulletsCovered || 0} / ${pa.bulletsTotal || 4}` },
        { label: '呼应队友', value: `${pa.peerLinks || 0} 次` },
        { label: 'Part B 短讲', value: `${pb.durationSec || 0} 秒` }
      ]
    });

    const tierMeta = rep.targetTierMeta || {};
    const tierRangeLabel = tierMeta.tierRangeLabel || '5**';
    const mockSampleTitle = (tierMeta.currentBand != null && tierMeta.currentBand < 6)
      ? `Part B ${tierRangeLabel} 阶梯示范`
      : 'Part B 5** 满分示范';

    body.innerHTML = `
      ${mockHeroHtml}

      <div class="dse-rep-dims-grid">${dimsHtml}</div>

      <div id="mock-rpt-prosody-mount" class="dse-rpt-panel" style="flex-shrink:0;"></div>

      <div class="dse-rpt-panel">
        <div class="dse-rpt-sec-title">
          <span class="dse-mr-mod-title"><i class="dse-mr-dot" style="background:#2f63eb;"></i>Part A 小组互动表现</span>
          <div class="dse-mr-chips">
            <span class="dse-stat-chip" style="background:#eff6ff;color:#1d4ed8;">个人发言 ${pa.turns || 0} 轮</span>
            ${paWordChip}
            <span class="dse-stat-chip" style="background:#eff6ff;color:#1d4ed8;">引用/邀人 ${pa.peerLinks || 0} 次</span>
            <span class="dse-stat-chip" style="background:#eff6ff;color:#1d4ed8;">议纲覆盖 ${pa.bulletsCovered || 0}/${pa.bulletsTotal || 4}</span>
          </div>
        </div>
        <div class="dse-mr-review-box blue">${esc(paDiag.summary || rep.partAReview)}</div>
        ${renderMockDiagColumns(paDiag, '本场小组实况剖析', '下场互动提分抓手')}
      </div>

      <div class="dse-rpt-panel">
        <div class="dse-rpt-sec-title">
          <span class="dse-mr-mod-title"><i class="dse-mr-dot" style="background:#6d28d9;"></i>Part B 个人短讲表现</span>
          <div class="dse-mr-chips">
            <span class="dse-stat-chip" style="background:#f5f3ff;color:#6d28d9;">${esc(pb.questionType || 'Part B')}</span>
            ${pbWordChip}
            <span class="dse-stat-chip" style="background:#f5f3ff;color:#6d28d9;">短讲耗时 ${pb.durationSec || 0}s</span>
            ${pbReplayChip}
          </div>
        </div>
        <div class="dse-mr-review-box purple">${esc(pbDiag.summary || rep.partBReview)}</div>
        ${renderMockDiagColumns(pbDiag, '短讲结构与控时诊断', '即席表达提分抓手')}
      </div>

      <div class="dse-rpt-panel">
        <div class="dse-rpt-sec-title">
          <span class="dse-mr-mod-title"><i class="dse-mr-dot" style="background:#334155;"></i>考场实录 ${esc(tierRangeLabel)} 逐句升档</span>
        </div>
        <div>${buildUpgradesItemsHtml(rep.upgrades, !((rep.partAStats && rep.partAStats.turns) || (rep.partBStats && rep.partBStats.transcript && !/^\(Candidate/.test(rep.partBStats.transcript))))}</div>
      </div>

      <div class="dse-rpt-panel">
        <div class="dse-rpt-sec-title">
          <span class="dse-mr-mod-title"><i class="dse-mr-dot" style="background:#0e8a62;"></i>${esc(mockSampleTitle)}</span>
          <button type="button" class="dse-btn-secondary" id="btn-mr-play-sample">${SPK_SVG} 考官范读</button>
        </div>
        <div class="dse-mr-sample-box">“${esc(rep.partBSampleScript || '')}”</div>
      </div>`;

    mountProsodySection($('mock-rpt-prosody-mount'), rep, 'mock');
    wireUpgradeAudioBtns(body, rep.upgrades, 'examiner');

    if ($('btn-mr-play-sample') && rep.partBSampleScript) {
      $('btn-mr-play-sample').addEventListener('click', () => host().speakText(rep.partBSampleScript, 'examiner'));
    }
  }

  /* ==================== 5.5 DSE 专项评分记录页 (#view-dse-history) & 专项报告页 (#view-dse-report) ==================== */
  function buildDseRadarSvg(domains, size = 194) {
    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.27;
    const axes = [
      { key: 'pronunciation', label: '发音', angle: -Math.PI / 2, anchor: 'middle', dx: 0, dy: -12 },
      { key: 'communication', label: '策略', angle: 0, anchor: 'start', dx: 10, dy: 5 },
      { key: 'ideas', label: '组织', angle: Math.PI / 2, anchor: 'middle', dx: 0, dy: 21 },
      { key: 'vocabulary', label: '词汇', angle: Math.PI, anchor: 'end', dx: -10, dy: 5 }
    ];
    const pt = (ang, ratio) => `${(cx + Math.cos(ang) * r * ratio).toFixed(1)},${(cy + Math.sin(ang) * r * ratio).toFixed(1)}`;
    const rings = [1, 0.75, 0.5, 0.25].map(ratio => (
      `<circle cx="${cx}" cy="${cy}" r="${(r * ratio).toFixed(1)}" fill="${ratio === 1 ? 'rgba(241, 247, 255, 0.55)' : 'none'}" stroke="${ratio === 1 ? '#bfdbfe' : '#dbe7fe'}" stroke-width="${ratio === 1 ? '1.5' : '1.1'}" />`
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
      const lx = cx + Math.cos(a.angle) * r + a.dx;
      const ly = cy + Math.sin(a.angle) * r + a.dy;
      return `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${a.anchor}" font-size="16" font-weight="700" fill="#475569">${esc(a.label)}</text>`;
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
        ? `<button type="button" class="dse-btn-secondary" id="btn-drp-retry" style="height:48px;padding:0 24px;font-size:18px;">${isPartA ? '再练 Part A' : '再练 Part B'}</button>`
        : '';
      if ($('btn-drp-retry')) {
        $('btn-drp-retry').addEventListener('click', () => {
          if (isPartA) C.startPartADrill(rep.paperId);
          else C.startPartBDrill(rep.paperId, 'adaptive');
        });
      }
    }

    const m = rep.metrics || {};
    const drillKpiItems = isPartA
      ? [
          { label: '发言轮次', value: `${m.turnCount || 0} 轮`, accent: true },
          { label: '有效词数', value: `${m.wordCount || 0} 词` },
          { label: '提纲覆盖', value: `${m.bulletsCovered || 0} / ${m.bulletsTotal || 4}` },
          { label: '呼应队友', value: `${m.peerInteractions || 0} 次` }
        ]
      : [
          { label: '考查题型', value: rep.questionType || '个人短讲', accent: true },
          { label: '短讲用时', value: `${rep.durationSec || 0} 秒` },
          { label: '有效词数', value: `约 ${rep.wordCount || 0} 词` }
        ];

    const domCards = D.HKEAA_DOMAINS.map(d => {
      const info = (rep.domains && rep.domains[d.key]) || { score: 0, comment: '' };
      return buildDimCardHtml(d, info);
    }).join('');

    const buildXrayStageCard = (label, color, item) => {
      const obj = (item && typeof item === 'object')
        ? item
        : { status: '表现评估', tone: 'ok', diagnosis: String(item || ''), tip: '' };
      const tone = ['good', 'ok', 'warn', 'bad'].includes(obj.tone) ? obj.tone : 'ok';
      const tipLbl = tone === 'good' ? '冲星建议' : (tone === 'bad' ? '急救抓手' : '提分建议');
      return `
        <div class="dse-xray-card">
          <div class="dse-xray-head">
            <span class="dse-xray-stage"><i class="dse-xray-dot" style="background:${color};"></i>${esc(label)}</span>
            <span class="dse-xray-status ${tone}">${esc(obj.status || '表现评估')}</span>
          </div>
          <div class="dse-xray-diag">${esc(obj.diagnosis || '')}</div>
          ${obj.tip ? `
            <div class="dse-xray-tip">
              <span class="dse-xray-tip-lbl">${tipLbl}</span>
              <span>${esc(obj.tip)}</span>
            </div>` : ''}
        </div>`;
    };

    const xrayHtml = (!isPartA && rep.structureXray)
      ? `
        <div style="margin-top:6px;">
          <div class="dse-rpt-sec-title" style="margin-bottom:12px;">1 分钟短讲三段式结构诊断</div>
          <div class="dse-xray-grid">
            ${buildXrayStageCard('0–10s 破题定调', '#2563eb', rep.structureXray.opening)}
            ${buildXrayStageCard('10–45s 展开论证', '#6d28d9', rep.structureXray.body)}
            ${buildXrayStageCard('45–60s 总结收束', '#059669', rep.structureXray.closing)}
          </div>
        </div>`
      : '';

    const noCandidateSpeech = isPartA ? !(m.wordCount || 0) : !(rep.wordCount || 0);
    const upgradesHtml = buildUpgradesItemsHtml(rep.upgrades, noCandidateSpeech);
    const tierMeta = rep.targetTierMeta || {};
    const tierRangeLabel = tierMeta.tierRangeLabel || '5**';
    const sampleRangeLabel = tierMeta.sampleRangeLabel || 'Band 7';
    const sampleTitle = (tierMeta.currentBand != null && tierMeta.currentBand < 6)
      ? (isPartA ? `${sampleRangeLabel} 同伴阶梯接话示范` : `${sampleRangeLabel} 考官阶梯示范短讲`)
      : (isPartA ? 'Band 7 同伴高分接话示范' : 'Band 7 (5**) 考官示范短讲');
    const sampleList = (Array.isArray(rep.modelSamples) && rep.modelSamples.length)
      ? rep.modelSamples
      : ((isPartA ? rep.modelTurn : rep.sampleScript)
        ? [{ tag: sampleTitle, persona: isPartA ? 'chloe' : 'examiner', text: isPartA ? rep.modelTurn : rep.sampleScript }]
        : []);
    const samplesHtml = sampleList.length
      ? `
        <div style="margin-top:6px;">
          <div class="dse-rpt-sec-title" style="margin-bottom:10px;">
            <span>${esc(sampleTitle)}</span>
          </div>
          <div class="dse-samples-grid">
            ${sampleList.map((sp, i) => `
              <div class="dse-rep-sample">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px;">
                  <span style="font-size:19.5px;font-weight:700;color:#0e8a62;">${esc(sp.tag)}</span>
                  <button type="button" class="dse-rpt-spk-btn green" data-play-sample-idx="${i}" title="示范朗读" aria-label="示范朗读">${RPT_SPK_SVG}</button>
                </div>
                <div style="font-size:18.5px;line-height:1.68;color:#1e293b;">“${esc(sp.text)}”</div>
              </div>`).join('')}
          </div>
        </div>`
      : '';

    body.innerHTML = `
      ${buildReportHeroHtml(rep, {
        title: rep.paperTitle || 'HKDSE Paper 4 专项评核',
        kpiItems: drillKpiItems
      })}

      <div class="dse-rpt-cols">
        <div class="dse-rpt-panel">
          <div class="dse-rpt-sec-title">
            <span>四维能力精评</span>
          </div>
          <div class="dse-rep-dims-grid">${domCards}</div>
          ${xrayHtml}
        </div>

        <div id="dse-rpt-prosody-mount" class="dse-rpt-panel"></div>

        <div class="dse-rpt-panel">
          <div class="dse-rpt-sec-title">
            <span>真实作答 ${esc(tierRangeLabel)} 升档改写</span>
          </div>
          <div>${upgradesHtml}</div>
          ${samplesHtml}
        </div>
      </div>`;

    mountProsodySection($('dse-rpt-prosody-mount'), rep, 'dse');
    wireUpgradeAudioBtns(body, rep.upgrades, isPartA ? 'chloe' : 'examiner');

    body.querySelectorAll('[data-play-sample-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sp = sampleList[Number(btn.dataset.playSampleIdx)];
        if (sp && sp.text) host().speakText(sp.text, sp.persona || (isPartA ? 'chloe' : 'examiner'));
      });
    });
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
            <div class="dse-rec-title" style="margin-top:10px;">${esc((D.resolvePaperTitleZh ? D.resolvePaperTitleZh(item) : item.paperTitle) || 'HKDSE Paper 4 练习')}</div>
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


  Object.assign(_NS, { openOfficialMockReport, buildDseRadarSvg, openDseReport, renderDseReportScreen, renderDseHistoryScreen });
})(window);
