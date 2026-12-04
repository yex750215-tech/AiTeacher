/**
 * 学情诊断 - 诊断报告仪表盘、雷达图与错因分析渲染 (AI老师/学情诊断/脚本/诊断报告交互.js)
 */
(function (global) {
  'use strict';
  const H = (global.__DiagCtx = global.__DiagCtx || {});

  function renderGaugeSvg(score) {
    const s = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
    // 半圆仪表盘：180° -> 0°（宝蓝背景专用白色刻度、白色指针与白字读数）
    const cx = 140;
    const cy = 128;
    const r = 98;
    const polar = (deg, rad) => {
      const radAngle = (deg * Math.PI) / 180;
      return {
        x: (cx + rad * Math.cos(radAngle)).toFixed(1),
        y: (cy - rad * Math.sin(radAngle)).toFixed(1)
      };
    };
    const arcPath = (startDeg, endDeg, rad) => {
      const p1 = polar(startDeg, rad);
      const p2 = polar(endDeg, rad);
      return `M ${p1.x} ${p1.y} A ${rad} ${rad} 0 0 1 ${p2.x} ${p2.y}`;
    };

    let ticks = '';
    for (let i = 0; i <= 26; i++) {
      const deg = 180 - (i * 180) / 26;
      const pIn = polar(deg, 71);
      const pOut = polar(deg, 80);
      ticks += `<line x1="${pIn.x}" y1="${pIn.y}" x2="${pOut.x}" y2="${pOut.y}" stroke="rgba(255,255,255,0.65)" stroke-width="1.6" stroke-linecap="round"/>`;
    }

    const needleDeg = 180 - (s / 100) * 180;
    const nTip = polar(needleDeg, 79);
    const nBase = polar(needleDeg, 56);

    return `
      <svg viewBox="0 0 280 148" width="276" height="146" aria-label="知识点掌握度 ${s} 分">
        <path d="${arcPath(180, 122, r)}" fill="none" stroke="#ff6259" stroke-width="24" stroke-linecap="butt"/>
        <path d="${arcPath(119, 61, r)}" fill="none" stroke="#22d3ee" stroke-width="24" stroke-linecap="butt"/>
        <path d="${arcPath(58, 0, r)}" fill="none" stroke="#3ce27a" stroke-width="24" stroke-linecap="butt"/>
        ${ticks}
        <line x1="${nBase.x}" y1="${nBase.y}" x2="${nTip.x}" y2="${nTip.y}" stroke="#ffffff" stroke-width="4.2" stroke-linecap="round"/>
        <text x="53" y="92" fill="#ffffff" font-size="14" font-weight="700" text-anchor="middle" transform="rotate(-48 53 92)">基础</text>
        <text x="140" y="34" fill="#ffffff" font-size="14" font-weight="700" text-anchor="middle">平均</text>
        <text x="227" y="92" fill="#ffffff" font-size="14" font-weight="700" text-anchor="middle" transform="rotate(48 227 92)">优秀</text>
        <text x="140" y="126" fill="#ffffff" font-size="42" font-weight="700" text-anchor="middle">${s}<tspan font-size="19" font-weight="600" fill="rgba(255,255,255,0.92)" dx="4">分</tspan></text>
      </svg>`;
  }

  function renderKpCubeIcon(status) {
    const palette = status === 'mastered'
      ? { top: '#86efac', left: '#22c55e', right: '#16a34a', outer: '#dcfce7' }
      : (status === 'improve'
        ? { top: '#fde68a', left: '#f59e0b', right: '#d97706', outer: '#fef3c7' }
        : { top: '#fda4af', left: '#f43f5e', right: '#e11d48', outer: '#ffe4e6' });
    return `
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <polygon points="24,4 42,14 42,34 24,44 6,34 6,14" fill="${palette.outer}"/>
        <polygon points="24,9 37,16.5 24,24 11,16.5" fill="${palette.top}"/>
        <polygon points="11,16.5 24,24 24,39 11,31.5" fill="${palette.left}"/>
        <polygon points="37,16.5 24,24 24,39 37,31.5" fill="${palette.right}"/>
      </svg>`;
  }

  function renderKpStatusCell(status, statusLabel) {
    if (status === 'mastered') {
      return `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" stroke="#22c55e" stroke-width="2"/>
          <path d="M8 12.2l2.7 2.7 5.3-5.3" stroke="#22c55e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>${H.escHtml(statusLabel || '已掌握')}</span>`;
    }
    if (status === 'improve') {
      return `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" stroke="#f59e0b" stroke-width="2"/>
          <path d="M12 7.5v5.5" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/>
          <circle cx="12" cy="16" r="1.2" fill="#f59e0b"/>
        </svg>
        <span>${H.escHtml(statusLabel || '查漏补缺')}</span>`;
    }
    return `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3.8L21 19.5H3L12 3.8Z" stroke="#ef4444" stroke-width="2" stroke-linejoin="round"/>
        <path d="M12 9.5v4.5" stroke="#ef4444" stroke-width="2" stroke-linecap="round"/>
        <circle cx="12" cy="16.8" r="1.1" fill="#ef4444"/>
      </svg>
      <span>${H.escHtml(statusLabel || '高频易错')}</span>`;
  }

  function renderReportView() {
    const rep = H.state.report;
    if (!rep) return;

    if (global.DiagnosisEngine && typeof global.DiagnosisEngine.ensureReportAnalytics === 'function') {
      global.DiagnosisEngine.ensureReportAnalytics(rep);
    }

    const kps = rep.knowledgePoints || [];
    const masteredCnt = kps.filter(k => k.status === 'mastered').length;
    const weakCnt = kps.length - masteredCnt;

    const pages = rep.homeworkPages || [];
    let totalQs = 0;
    let rightQs = 0;
    pages.forEach(pg => {
      (pg.questions || []).forEach(q => {
        totalQs += 1;
        if (q.isCorrect) rightQs += 1;
      });
    });

    // Hero 核心信息
    H.$('report-speech-bubble').textContent = rep.speechBubble || (weakCnt > 0 ? '继续加油！' : '全部掌握，真棒！');
    H.$('report-hero-greeting').textContent = rep.heroGreeting || '';
    H.$('kpi-total').textContent = String(kps.length);
    H.$('kpi-mastered').textContent = String(masteredCnt);
    H.$('kpi-weak').textContent = String(weakCnt);
    H.$('report-gauge-mount').innerHTML = renderGaugeSvg(rep.score);
    H.$('report-beat-text').innerHTML = `当前知识点掌握程度超过了<span class="beat-hl">${H.escHtml(String(rep.beatPercent || 0))}%</span>的同学`;
    H.$('report-time-text').textContent = `诊断时间：${rep.diagnosedAt || `${rep.date || ''} ${rep.time || ''}`}`;

    // 真实分析过程摘要 + 来源徽标 + 可展开模型原始思考过程
    const sourceType = rep.sourceType || 'sample';
    if (H.$('thinking-engine-title')) {
      if (sourceType === 'ai_live') {
        const elapsedText = rep.elapsedMs > 0 ? ` · 耗时 ${(rep.elapsedMs / 1000).toFixed(1)}s` : '';
        H.$('thinking-engine-title').textContent = `${rep.engineLabel || '威学AI大模型 实景分析完成'}${elapsedText}`;
      } else if (sourceType === 'offline_fallback') {
        H.$('thinking-engine-title').textContent = rep.engineLabel || '离线基础诊断完成（未连接本地 AI 服务）';
      } else {
        H.$('thinking-engine-title').textContent = rep.engineLabel || '威学AI 示范报告（本地预设样本）';
      }
    }
    if (H.$('report-source-pill')) {
      const sp = H.$('report-source-pill');
      sp.classList.remove('sample', 'offline');
      if (sourceType === 'ai_live') {
        sp.textContent = '实景 AI 批改';
      } else if (sourceType === 'offline_fallback') {
        sp.textContent = '离线占位';
        sp.classList.add('offline');
      } else {
        sp.textContent = '示例数据';
        sp.classList.add('sample');
      }
    }
    if (H.$('report-subject-badge')) {
      const subj = rep.subjectName || '数学';
      const pType = rep.paperType ? ` · ${rep.paperType}` : '';
      H.$('report-subject-badge').textContent = totalQs > 0
        ? `${subj}${pType}（${pages.length}页 ${totalQs}题）`
        : `${subj}${pType}`;
    }
    if (H.$('thinking-trace-body')) {
      const stepsHtml = (rep.thinkingTrace || []).map(step =>
        `<div class="thinking-step-item">${H.escHtml(step)}</div>`
      ).join('');
      let extraHtml = '';
      if (sourceType === 'ai_live') {
        if (rep.rawThoughtText) {
          const modelLabel = rep.modelId ? `模型：${H.escHtml(rep.modelId)} · ` : '';
          extraHtml = `
            <details class="thinking-raw-details">
              <summary class="thinking-raw-summary">查看模型原始推理过程（${modelLabel}${rep.rawThoughtText.length} 字）</summary>
              <pre class="thinking-raw-pre">${H.escHtml(rep.rawThoughtText)}</pre>
            </details>`;
        } else {
          const modelNote = rep.modelId ? ` · 模型：${H.escHtml(rep.modelId)}` : '';
          extraHtml = `<div class="thinking-meta-note">本次模型直接输出了结构化批改结果（未附带额外思维链文本${modelNote}）。以上步骤均严格依据真实识读题面与批改数据实时生成。</div>`;
        }
      } else if (sourceType === 'offline_fallback') {
        extraHtml = '<div class="thinking-meta-note">提示：当前未连接本地 AI 服务（127.0.0.1:8766），未执行视觉识图与推理；联网后重新点击「去诊断」即可查看真实批改与推理链。</div>';
      } else {
        extraHtml = '<div class="thinking-meta-note">说明：当前展示的是内置教学示例，以上步骤中的页数、题量与错题原因均严格依据示例实际题面数据实时核算。</div>';
      }
      H.$('thinking-trace-body').innerHTML = stepsHtml + extraHtml;
    }
    if (H.$('thinking-pill-bar')) {
      H.$('thinking-pill-bar').classList.toggle('expanded', Boolean(H.state.thinkingExpanded));
    }

    // 01 诊断结果
    const addHwBtn = H.$('btn-add-homework');
    if (weakCnt > 0) {
      H.$('res01-sub').textContent = `从本次诊断结果来看，你目前有${weakCnt}个知识点需要重点学习，可一键将「待攻克薄弱点」加入作业列表`;
      if (addHwBtn) {
        addHwBtn.style.display = 'inline-flex';
        addHwBtn.style.alignItems = 'center';
        addHwBtn.textContent = rep.addedToHomework ? '已加入作业' : '加入作业';
        addHwBtn.classList.toggle('added', Boolean(rep.addedToHomework));
      }
    } else {
      H.$('res01-sub').textContent = '从本次诊断结果来看，你目前的知识点已经全部掌握了，真棒！';
      if (addHwBtn) addHwBtn.style.display = 'none';
    }

    H.$('kp-table-body').innerHTML = kps.map(kp => {
      const isMastered = kp.status === 'mastered';
      const statusCls = isMastered ? 'mastered' : (kp.status === 'improve' ? 'improve' : 'weak');
      const pctNum = Math.max(0, Math.min(100, Number(kp.mastery) || 0));
      const deltaNum = Number(kp.delta) || 0;
      const deltaHtml = deltaNum >= 0
        ? `<span class="delta-up">↑ ${deltaNum}%</span>`
        : `<span class="delta-down">↓ ${Math.abs(deltaNum)}%</span>`;
      const tagsHtml = (kp.tags || []).slice(0, 2).map((t, ti) =>
        `<span class="kp-tag ${ti === 0 ? 'blue' : 'orange'}">${H.escHtml(t)}</span>`
      ).join('');

      return `
        <div class="kp-table-row">
          <div class="kp-col-name">
            <div class="kp-cube-ico">${renderKpCubeIcon(kp.status)}</div>
            <div class="kp-name-stack">
              <div class="kp-name-text">${H.escHtml(kp.name)}</div>
              ${tagsHtml ? `<div class="kp-tags-row">${tagsHtml}</div>` : ''}
            </div>
          </div>
          <div class="kp-col-mastery">
            <div class="kp-pct-val">${H.escHtml(String(pctNum))}%</div>
            <div class="kp-delta-line">较上次 ${deltaHtml}</div>
          </div>
          <div class="kp-col-status ${statusCls}">
            ${renderKpStatusCell(kp.status, kp.statusLabel)}
          </div>
        </div>`;
    }).join('');

    // 02 错因与采分点剖析
    const isHum = rep.subjectMode === 'humanities';
    if (H.$('sec03-title')) {
      if (weakCnt === 0 && rightQs === totalQs) {
        H.$('sec03-title').textContent = '解题亮点与规范拓展';
      } else {
        H.$('sec03-title').textContent = isHum ? '失分原因与采分点剖析' : '错因归因与错步定位';
      }
    }
    if (H.$('sec03-sub')) {
      H.$('sec03-sub').textContent = rep.upliftSummary || '基于拍照手写步骤与作答关键词的逐题精准剖析';
    }
    if (H.$('report-error-grid')) {
      const errs = (rep.errorBreakdown || []).slice(0, 4);
      H.$('report-error-grid').innerHTML = errs.map(err => {
        const pct = Math.max(0, Math.min(100, Math.round(Number(err.pct) || 0)));
        const tone = err.key === 'formula' || err.key === 'method'
          ? 'method'
          : (err.key === 'calculation' || err.key === 'norm' ? 'norm' : (err.key === 'reading' ? 'reading' : 'concept'));
        return `
          <div class="err-cat-card ${tone}">
            <div>
              <div class="err-cat-head">
                <span class="err-cat-name">${H.escHtml(err.label || '')}</span>
                <span class="err-cat-pct">${pct}%</span>
              </div>
              <div class="err-cat-bar" style="margin-top:8px;"><div class="err-cat-fill" style="width:${pct}%;"></div></div>
            </div>
            <div class="err-cat-note">${H.escHtml(err.note || '')}</div>
          </div>`;
      }).join('');
    }
    if (H.$('report-findings-list')) {
      const findings = Array.isArray(rep.stepFindings) ? rep.stepFindings : [];
      H.$('report-findings-list').innerHTML = findings.map(f => {
        const stCls = f.status === 'highlight' ? 'highlight' : (f.status === 'partial' ? 'partial' : 'wrong');
        const stTxt = f.status === 'highlight' ? '得分亮点' : (f.status === 'partial' ? '部分得分' : '失分定位');
        const hits = (f.hitPoints || []).map(p => `<span class="finding-chip hit">${H.escHtml(p)}</span>`).join('');
        const misses = (f.missPoints || []).map(p => `<span class="finding-chip miss">${H.escHtml(p)}</span>`).join('');
        return `
          <div class="finding-item">
            <div class="finding-main">
              <div class="finding-head">
                <span class="finding-q-pill">${H.escHtml(f.qLabel || '题目')}</span>
                <span class="finding-status-pill ${stCls}">${stTxt}</span>
                <span class="finding-title">${H.escHtml(f.title || '')}</span>
              </div>
              <div class="finding-detail">${H.escHtml(f.detail || '')}</div>
              ${(hits || misses) ? `<div class="finding-chips">${hits}${misses}</div>` : ''}
            </div>
            <button type="button" class="finding-jump-btn" data-find-page="${Number(f.pageIdx) || 0}" data-find-q="${Number(f.qIdx) || 0}">查看原题</button>
          </div>`;
      }).join('');
      H.$('report-findings-list').querySelectorAll('.finding-jump-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          H.openHomeworkDetailView(Number(btn.dataset.findPage) || 0, Number(btn.dataset.findQ) || 0);
        });
      });
    }

    // 04 题型表现与学科能力
    const sec04Card = H.$('sec04-card');
    if (sec04Card) {
      const types = Array.isArray(rep.typeStats) ? rep.typeStats : [];
      const dims = Array.isArray(rep.dimensions) ? rep.dimensions : [];
      sec04Card.style.display = (types.length || dims.length) ? 'block' : 'none';
      if (H.$('sec04-paper-stats')) {
        H.$('sec04-paper-stats').textContent = totalQs > 0 ? `共核验 ${totalQs} 题 · 答对 ${rightQs} 题` : '';
      }
      if (H.$('sec04-dim-heading')) {
        H.$('sec04-dim-heading').textContent = `${rep.subjectName || '学科'}五维能力评估`;
      }
      if (H.$('report-type-stats')) {
        H.$('report-type-stats').innerHTML = types.map(t => {
          const tot = Math.max(1, Number(t.total) || 1);
          const cor = Math.max(0, Math.min(tot, Number(t.correct) || 0));
          const pct = Math.round((cor / tot) * 100);
          return `
            <div class="stat-bar-row">
              <div class="stat-bar-top">
                <span>${H.escHtml(t.label || '综合题')}</span>
                <span class="stat-bar-val">${cor}/${tot} 题（${pct}%）</span>
              </div>
              <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${Math.max(8, pct)}%;"></div></div>
            </div>`;
        }).join('');
      }
      if (H.$('report-dim-bars')) {
        H.$('report-dim-bars').innerHTML = dims.map(d => {
          const val = Math.max(10, Math.min(100, Math.round(Number(d.val) || 50)));
          return `
            <div class="stat-bar-row">
              <div class="stat-bar-top">
                <span>${H.escHtml(d.label || '')}</span>
                <span class="stat-bar-val">${val}%</span>
              </div>
              <div class="stat-bar-track"><div class="stat-bar-fill mint" style="width:${val}%;"></div></div>
            </div>`;
        }).join('');
      }
    }
  }

  function openReportView(reportObj, opts = {}) {
    H.state.report = reportObj;
    H.state.thinkingExpanded = false;
    if (opts.returnView) H.state.reportReturnView = opts.returnView;
    renderReportView();
    H.showView('report');
  }


  H.renderReportView = renderReportView;
  H.openReportView = openReportView;
})(window);
