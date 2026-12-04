/**
 * 作文批改结果页控制器：五维雷达图、全文点评、学段差异化板块与分句点评
 */
(function (global) {
  'use strict';

  const C = global._EssayCtx;
  const {
    state, $, escHtml, cycleDseGrade,
    showToast, hideToast, stopSpeak, speakText, showView
  } = C;

  function renderRadarChart(radarItems) {
    const items = (Array.isArray(radarItems) && radarItems.length === 5)
      ? radarItems
      : [
          { name: '内容', grade: 'D', score: 0, warn: true },
          { name: '表达', grade: 'D', score: 0, warn: true },
          { name: '结构', grade: 'D', score: 0, warn: true },
          { name: '规范', grade: 'D', score: 0, warn: true },
          { name: '字词', grade: 'D', score: 0, warn: true }
        ];

    const cx = 310;
    const cy = 168;
    const R = 94;
    const angles = items.map((_, i) => -Math.PI / 2 + (i * 2 * Math.PI) / 5);

    const ringCircles = [1, 0.75, 0.5, 0.25].map((ratio, rIdx) => {
      const r = (R * ratio).toFixed(1);
      const isOuter = rIdx === 0;
      const fill = isOuter ? 'rgba(239, 246, 255, 0.42)' : 'none';
      const stroke = isOuter ? '#93c5fd' : '#cbd5e1';
      const strokeWidth = isOuter ? '1.6' : '1.2';
      const dash = (rIdx === 1 || rIdx === 3) ? 'stroke-dasharray="4 4"' : '';
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" ${dash}/>`;
    }).join('');

    const spokes = angles.map(a => {
      const x2 = (cx + R * Math.cos(a)).toFixed(1);
      const y2 = (cy + R * Math.sin(a)).toFixed(1);
      return `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="#e2e8f0" stroke-width="1.2"/><circle cx="${x2}" cy="${y2}" r="2.8" fill="#93c5fd"/>`;
    }).join('');

    const dataPoints = items.map((it, i) => {
      const rawScore = Number(it && it.score);
      const safeScore = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, rawScore)) : 0;
      const norm = safeScore <= 0 ? 0.06 : Math.max(0.12, Math.min(1, safeScore / 100));
      const a = angles[i];
      return {
        x: cx + R * norm * Math.cos(a),
        y: cy + R * norm * Math.sin(a)
      };
    });
    const dataPolyStr = dataPoints.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const dotsHtml = dataPoints.map(p =>
      `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#ffffff" stroke="#3b82f6" stroke-width="2.5"/>`
    ).join('');

    const labelConfigs = [
      { dx: 0, dy: -116, anchor: 'middle' },
      { dx: 112, dy: -22, anchor: 'start' },
      { dx: 74, dy: 112, anchor: 'start' },
      { dx: -74, dy: 112, anchor: 'end' },
      { dx: -112, dy: -22, anchor: 'end' }
    ];

    const labelsHtml = items.map((it, i) => {
      const cfg = labelConfigs[i];
      return `<text x="${cx + cfg.dx}" y="${cy + cfg.dy}" text-anchor="${cfg.anchor}" fill="#1e293b" font-size="22" font-weight="600">${escHtml(it.name)}</text>`;
    }).join('');

    return `
      <svg viewBox="0 0 620 320" width="100%" height="100%">
        ${ringCircles}
        ${spokes}
        <polygon points="${dataPolyStr}" fill="rgba(59, 130, 246, 0.25)" stroke="#3b82f6" stroke-width="2.4" stroke-linejoin="round"/>
        ${dotsHtml}
        ${labelsHtml}
      </svg>`;
  }

  function renderStageModuleCard(mod) {
    if (!mod || !Array.isArray(mod.items) || !mod.items.length) return '';
    if (mod.key === 'structureAnalysis') {
      const rows = (mod.items || []).map(it => `
        <div class="struct-diag-item">
          <div class="struct-diag-head">
            <div class="struct-diag-title-wrap">
              ${it.tag ? `<span class="struct-diag-tag">${escHtml(it.tag)}</span>` : ''}
              <span class="struct-diag-name">${escHtml(it.title)}</span>
            </div>
            ${it.status ? `<span class="struct-diag-status${it.warn ? ' warn' : ''}">${escHtml(it.status)}</span>` : ''}
          </div>
          <div class="struct-diag-text">${escHtml(it.detail)}</div>
        </div>
      `).join('');
      return `
        <div class="review-section-card" data-stage-module="structureAnalysis">
          <div class="review-card-head">
            <span class="review-card-title">${escHtml(mod.title)}</span>
          </div>
          <div class="struct-diag-list">${rows}</div>
        </div>`;
    }
    if (mod.key === 'expressionUpgrades') {
      const rows = (mod.items || []).map(it => `
        <div class="expr-up-item">
          ${it.tag ? `<span class="expr-up-tag">${escHtml(it.tag)}</span>` : ''}
          <div class="expr-up-orig">原表达：${escHtml(it.original)}</div>
          <div class="expr-up-new">升格：${escHtml(it.upgraded)}</div>
          ${it.tip ? `<div class="expr-up-tip">点拨：${escHtml(it.tip)}</div>` : ''}
        </div>
      `).join('');
      return `
        <div class="review-section-card" data-stage-module="expressionUpgrades">
          <div class="review-card-head">
            <span class="review-card-title">${escHtml(mod.title)}</span>
          </div>
          <div class="expr-up-list">${rows}</div>
        </div>`;
    }
    return '';
  }

  function scrollToResultEssayPage(pageIdx) {
    const wrap = $('essay-canvas-wrap');
    if (!wrap) return;
    const pages = wrap.querySelectorAll('.essay-page-item');
    if (!pages.length) return;
    const idx = Math.max(0, Math.min(pages.length - 1, Number(pageIdx) || 0));
    state.activeEssayPageIdx = idx;
    const target = pages[idx];
    if (target) {
      wrap.scrollTo({ top: target.offsetTop, behavior: 'smooth' });
    }
  }

  function renderResultEssayPages(essayObj) {
    const wrap = $('essay-canvas-wrap');
    if (!wrap || !essayObj) return;
    const rawPages = Array.isArray(essayObj.pages) && essayObj.pages.length
      ? essayObj.pages
      : [{ pageDataUrl: essayObj.pageDataUrl || essayObj.cameraDataUrl }];

    wrap.innerHTML = '';
    wrap.scrollTop = 0;

    rawPages.forEach((p, idx) => {
      const pageEl = document.createElement('div');
      pageEl.className = 'essay-page-item';
      pageEl.dataset.pageIdx = String(idx);

      const img = document.createElement('img');
      img.className = 'essay-page-img';
      img.alt = `作文扫描第 ${idx + 1} 页`;

      const layer = document.createElement('div');
      layer.className = 'essay-overlay-layer';

      pageEl.appendChild(img);
      pageEl.appendChild(layer);
      wrap.appendChild(pageEl);

      const onImgReady = () => {
        global.EssayResultAnnotations.syncEssayOverlayBounds();
        global.EssayResultAnnotations.renderLeftEssayAnnotations();
      };
      img.onload = onImgReady;
      img.src = (p && (p.pageDataUrl || p.cameraDataUrl)) || essayObj.pageDataUrl || essayObj.cameraDataUrl || '';
      if (img.complete) onImgReady();
    });
  }

  function renderSentenceDetailPanel() {
    const essay = state.essay;
    const sents = (essay && essay.sentences) || [];
    const pillsRow = $('sent-pills-row');
    const card = $('sent-detail-card');
    if (!sents.length) {
      if (pillsRow) pillsRow.innerHTML = '';
      if (card) {
        card.className = 'sent-detail-card';
        card.innerHTML = `<div class="sent-copy-text" style="margin-bottom:0;color:#64748b;">当前作答未检出可拆分点评的有效句子（如空白卷或篇幅过短），补充完整正文后即可生成逐句点评。</div>`;
      }
      return;
    }
    if (state.activeSentenceIdx >= sents.length) state.activeSentenceIdx = 0;

    pillsRow.innerHTML = sents.map((s, idx) => `
      <button type="button" class="sent-num-pill ${idx === state.activeSentenceIdx ? 'active' : ''}" data-sidx="${idx}">${idx + 1}</button>
    `).join('');
    pillsRow.querySelectorAll('.sent-num-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeSentenceIdx = Number(btn.dataset.sidx);
        const chosen = sents[state.activeSentenceIdx];
        if (chosen && chosen.pageIdx !== undefined && essay.pages && essay.pages.length > 1) {
          scrollToResultEssayPage(chosen.pageIdx);
        }
        renderSentenceDetailPanel();
        global.EssayResultAnnotations.renderLeftEssayAnnotations();
      });
    });

    const cur = sents[state.activeSentenceIdx];
    if (cur && cur.pageIdx !== undefined && essay.pages && essay.pages.length > 1 && (Number(state.activeEssayPageIdx) || 0) !== Number(cur.pageIdx)) {
      scrollToResultEssayPage(cur.pageIdx);
    }
    card.className = 'sent-detail-card' + (cur.type === 'good' ? ' good' : '');
    card.innerHTML = `
      ${cur.original ? `<div class="sent-orig-pill"><b>原句：</b>${escHtml(cur.original)}</div>` : ''}
      <div class="sent-block-title">优化建议</div>
      <div class="sent-sub-tag">
        <span class="sent-accent-bar"></span>
        <span>${escHtml(cur.tag || '优化词语、增加细节描写')}</span>
      </div>
      <div class="sent-copy-text">${escHtml(cur.suggestion)}</div>
      <div class="sent-block-title">润色后</div>
      <div class="sent-copy-text" style="margin-bottom:0;">
        <span>${escHtml(cur.polished)}</span>
        <button type="button" class="btn-listen-pill icon-only sent-inline-speak" id="btn-sent-speak" title="朗读润色后句子" aria-label="朗读润色后句子">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
          </svg>
        </button>
      </div>
    `;

    const speakBtn = $('btn-sent-speak');
    if (speakBtn) {
      speakBtn.addEventListener('click', () => speakText(cur.polished || cur.suggestion, 'sentence'));
    }
  }

  function renderRightEssayPanel() {
    const essay = state.essay;
    if (!essay) return;

    const isFull = state.activeTab === 'full';
    $('tab-full-review').classList.toggle('active', isFull);
    $('tab-sent-review').classList.toggle('active', !isFull);
    $('panel-full-review').style.display = isFull ? 'block' : 'none';
    $('panel-sent-review').style.display = isFull ? 'none' : 'block';

    if (!isFull) {
      renderSentenceDetailPanel();
      return;
    }

    const unit = essay.subject === 'english' ? '词' : '字';
    const ctx = global.EssayEngine.getActiveWritingContext(essay.subject, essay.gradeLabel || state.activeGrade);
    const std = essay.dseStandard || ctx.std;
    $('btn-grade-meta').textContent = `${essay.gradeLabel || std.grade} | ${essay.wordCount || 0}${unit}`;

    // 模块 1：评分总览（成绩定位 + 标准/封顶提示 + 纯中文雷达图 + 五维数值胶囊）
    const reval = essay.rubricEval || null;
    const radarList = Array.isArray(essay.radar) ? essay.radar : [];
    const radarAvg = radarList.length
      ? Math.round(radarList.reduce((acc, r) => acc + (Number.isFinite(Number(r && r.score)) ? Number(r.score) : 0), 0) / radarList.length)
      : 0;

    const mainScoreText = reval
      ? (reval.isBlankU ? 'U (空白卷)' : `${reval.totalScore} / ${reval.maxTotal} 分`)
      : `${radarAvg} / 100 分`;
    const levelTagText = reval
      ? (reval.isBlankU
          ? `0 / ${reval.maxTotal} 分`
          : (reval.dseLevel
              ? `预估 ${reval.dseLevel}`
              : (reval.schoolBand ? `${reval.schoolBand} · ${reval.percentage}%` : `得分率 ${reval.percentage}%`)))
      : (essay.levelBadge || std.targetBand || '待定档');

    const heroEl = $('essay-score-hero');
    if (heroEl) {
      heroEl.innerHTML = `
        <div class="score-hero-left">
          <span class="score-main-badge">${escHtml(mainScoreText)}</span>
          <span class="score-level-tag">${escHtml(levelTagText)}</span>
        </div>
      `;
    }

    $('essay-radar-mount').innerHTML = renderRadarChart(essay.radar);

    const dimPillsEl = $('essay-dim-pills');
    if (dimPillsEl) {
      const rubricDims = (reval && Array.isArray(reval.dimensions)) ? reval.dimensions : [];
      dimPillsEl.innerHTML = radarList.map((r, idx) => {
        const matched = rubricDims[idx] && idx < rubricDims.length ? rubricDims[idx] : null;
        const safeRadarScore = Number.isFinite(Number(r && r.score)) ? Math.round(Number(r.score)) : 0;
        const valText = matched
          ? `${matched.score}/${matched.max}`
          : (r.valLabel || `${safeRadarScore}分`);
        const subText = matched
          ? (matched.capped
              ? '已封顶'
              : (matched.bandLabel
                  ? matched.bandLabel
                  : `${Math.round((matched.score / Math.max(1, matched.max)) * 100)}%`))
          : (r.subLabel || `等级 ${r.grade || 'D'}`);
        return `
          <div class="radar-dim-pill${r.warn ? ' warn' : ''}">
            <span class="radar-dim-name">${escHtml(r.name)}</span>
            <span class="radar-dim-val">${escHtml(valText)}</span>
            <span class="radar-dim-sub">${escHtml(subText)}</span>
          </div>`;
      }).join('');
    }

    // 模块 4 & 5：仅展示基于实际作答生成的有效扩展模块（严禁凭空补造空洞模板）
    let stageModules = Array.isArray(essay.stageModules)
      ? essay.stageModules.filter(m => m && (m.key === 'structureAnalysis' || m.key === 'expressionUpgrades'))
      : [];
    if (!stageModules.length && global.EssayEngine.buildDseFullReviewExtras) {
      const hydrated = global.EssayEngine.buildDseFullReviewExtras({
        subject: essay.subject,
        tier: std.tier,
        grade: essay.gradeLabel || std.grade,
        wordCount: essay.wordCount || 0,
        typos: essay.typos || [],
        sentences: essay.sentences || [],
        radar: essay.radar || [],
        rubricEval: essay.rubricEval || null
      });
      stageModules = hydrated.stageModules;
    }

    // 模块 2：名师总评与错处诊断
    const overallEl = $('essay-overall-text');
    let sections = Array.isArray(essay.overallSections) && essay.overallSections.length ? essay.overallSections : null;
    if (!sections && global.EssayEngine.buildStructuredOverallSections && (!essay.overallReview || essay.overallReview.length < 140)) {
      sections = global.EssayEngine.buildStructuredOverallSections({
        subject: essay.subject,
        grade: essay.gradeLabel || std.grade,
        std,
        rubricEval: reval,
        wordCount: essay.wordCount || 0,
        typos: essay.typos || [],
        radar: radarList,
        overallReview: essay.overallReview || ''
      });
    }
    if (sections && sections.length) {
      overallEl.innerHTML = `<div class="overall-sections-grid">${sections.map(sec => `
        <div class="overall-sec-item tone-${escHtml(sec.tone || 'blue')}">
          <div class="overall-sec-tag">${escHtml(sec.tag)}</div>
          <div class="overall-sec-text">${escHtml(sec.text)}</div>
        </div>
      `).join('')}</div>`;
    } else {
      overallEl.textContent = essay.overallReview || '';
    }

    const typoHead = $('essay-typo-head');
    const typoStrip = $('essay-typo-strip');
    if (essay.typos && essay.typos.length) {
      if (typoHead) {
        typoHead.style.display = 'block';
        typoHead.textContent = essay.subject === 'english'
          ? `共检出 ${essay.typos.length} 处字词/语法扣分点（点击芯片可在左侧稿纸定位）：`
          : `共检出 ${essay.typos.length} 处错别字/行文扣分点（点击芯片可在左侧稿纸定位）：`;
      }
      typoStrip.innerHTML = essay.typos.map((t, idx) =>
        `<button type="button" class="typo-fix-chip" data-typo-idx="${idx}">${escHtml(t.wrong)} → ${escHtml(t.fix)}</button>`
      ).join('');
      typoStrip.querySelectorAll('.typo-fix-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          const target = essay.typos[Number(btn.dataset.typoIdx)];
          if (!target) return;
          if (target.pageIdx !== undefined && essay.pages && essay.pages.length > 1) {
            scrollToResultEssayPage(target.pageIdx);
          }
          global.EssayResultAnnotations.showTypoPopover(target);
        });
      });
    } else {
      if (typoHead) typoHead.style.display = 'none';
      typoStrip.innerHTML = '';
    }

    // 模块 3：本文亮点
    const hlBox = $('essay-highlights-container');
    const hlItems = essay.highlights || [];
    if (hlBox) {
      if (hlItems.length) {
        hlBox.style.display = 'block';
        hlBox.innerHTML = `
          <div class="review-card-head">
            <span class="review-card-title">本文亮点</span>
          </div>` + hlItems.map(h => `
          <div class="review-bullet-item">
            <div class="review-bullet-title">
              <span class="review-bullet-dot" style="background:#16a34a;"></span>
              <span>${escHtml(h.title)}</span>
              ${h.dimTag ? `<span class="hl-dim-badge">${escHtml(h.dimTag)}</span>` : ''}
            </div>
            ${h.quote ? `<div class="hl-quote-pill">“${escHtml(h.quote)}”</div>` : ''}
            <div class="review-body-text">${escHtml(h.detail)}</div>
          </div>
        `).join('');
      } else {
        hlBox.style.display = 'none';
        hlBox.innerHTML = '';
      }
    }

    // 模块 4 & 5 挂载
    const stageBox = $('essay-stage-modules');
    if (stageBox) {
      stageBox.innerHTML = Array.isArray(stageModules) ? stageModules.map(renderStageModuleCard).join('') : '';
    }

    // 模块 6：提分建议与考场积累
    const sugBox = $('essay-suggestions-container');
    const sugItems = essay.suggestions || [];
    const accItems = Array.isArray(essay.accumulations) ? essay.accumulations : [];
    if (sugBox) {
      if (sugItems.length || accItems.length) {
        sugBox.style.display = 'block';
        const sugHtml = sugItems.map((s, idx) => `
          <div class="review-bullet-item">
            <div class="review-bullet-title">
              <span class="review-bullet-dot"></span>
              <span>${escHtml(s.title)}</span>
              <span class="sug-priority-tag${idx === 0 ? ' urgent' : ''}">${escHtml(s.priority || (idx === 0 ? '优先修正' : '拓展提升'))}</span>
            </div>
            <div class="review-body-text">${escHtml(s.detail)}</div>
          </div>
        `).join('');
        const accHtml = accItems.length ? `
          <div class="vocab-bank-box">
            <div class="vocab-bank-head">考场高频加分表达积累</div>
            <div class="vocab-bank-list">
              ${accItems.map(a => `
                <div class="vocab-bank-item">
                  <div class="vocab-bank-expr">${escHtml(a.expr)}</div>
                  ${a.note ? `<div class="vocab-bank-note">${escHtml(a.note)}</div>` : ''}
                </div>
              `).join('')}
            </div>
          </div>` : '';
        sugBox.innerHTML = `
          <div class="review-card-head">
            <span class="review-card-title">提分建议与考场积累</span>
          </div>` + sugHtml + accHtml;
      } else {
        sugBox.style.display = 'none';
        sugBox.innerHTML = '';
      }
    }
  }

  function openEssayResult(essayObj, opts = {}) {
    state.essay = essayObj;
    state.activeTab = 'full';
    state.activeSentenceIdx = 0;
    state.activeEssayPageIdx = 0;
    state.polishData = null;

    if (opts.saveHistory !== false && essayObj) {
      const topScore = essayObj.scoreSummary || (essayObj.radar && essayObj.radar[0] ? essayObj.radar[0].grade : 'B');
      const now = new Date();
      const todayStr = global.EssayEngine.formatLocalDateStr
        ? global.EssayEngine.formatLocalDateStr(now)
        : now.toISOString().slice(0, 10);
      const isSample = String(essayObj.sampleId || '').startsWith('sample_');
      const histId = isSample ? `${essayObj.sampleId}_${essayObj.gradeLabel || 'dse'}` : essayObj.sampleId;
      global.EssayEngine.saveHistoryItem({
        id: histId,
        date: todayStr,
        dateGroup: '今天',
        time: now.toTimeString().slice(0, 5),
        createdAt: Date.now(),
        subject: essayObj.subject,
        title: essayObj.title,
        gradeLabel: essayObj.gradeLabel,
        wordCount: essayObj.wordCount,
        scoreGrade: topScore,
        sampleId: essayObj.sampleId,
        essayData: essayObj
      });
    }

    $('result-topbar-title').textContent = essayObj.subject === 'english' ? '英文作文批改' : '中文作文批改';
    showView('result');
    renderResultEssayPages(essayObj);
    renderRightEssayPanel();
    requestAnimationFrame(() => {
      global.EssayResultAnnotations.syncEssayOverlayBounds();
      global.EssayResultAnnotations.renderLeftEssayAnnotations();
    });
  }

  async function reAnalyzeWithAi(customGradeLabel) {
    const essay = state.essay;
    if (!essay) return;
    const grade = customGradeLabel || essay.gradeLabel;
    const pageUrls = Array.isArray(essay.pages) && essay.pages.length
      ? essay.pages.map(p => p && (p.pageDataUrl || p.cameraDataUrl)).filter(Boolean)
      : [essay.pageDataUrl || essay.cameraDataUrl].filter(Boolean);
    showToast(`正在调用 AI 按【${grade}】标准重新深度批改...`, 2800);
    const res = await global.EssayEngine.analyzeUploadedEssay({
      imageDataUrl: pageUrls[0] || '',
      imageDataUrls: pageUrls,
      essayText: essay.fullText,
      essayPrompt: essay.essayPrompt || '',
      subject: essay.subject,
      gradeLevel: grade
    });
    hideToast();
    if (res && res.ok && res.essay) {
      if (Array.isArray(essay.pages) && essay.pages.length) {
        res.essay.pages = essay.pages;
        res.essay.pageDataUrl = essay.pages[0].pageDataUrl;
        res.essay.cameraDataUrl = essay.pages[0].cameraDataUrl;
      }
      openEssayResult(res.essay, { saveHistory: true });
      showToast('AI 深度批改已更新！', 1800);
    } else {
      showToast((res && res.error) || '本地 AI 服务繁忙或未开启，请稍后重试', 2400);
    }
  }

  function init() {
    $('btn-result-back').addEventListener('click', () => {
      stopSpeak();
      showView('camera');
    });

    document.querySelectorAll('.essay-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeTab = btn.dataset.tab === 'sentence' ? 'sentence' : 'full';
        renderRightEssayPanel();
        global.EssayResultAnnotations.renderLeftEssayAnnotations();
      });
    });

    const essayWrap = $('essay-canvas-wrap');
    if (essayWrap) {
      essayWrap.addEventListener('scroll', () => {
        const items = essayWrap.querySelectorAll('.essay-page-item');
        if (!items.length) return;
        const mid = essayWrap.scrollTop + essayWrap.clientHeight / 2;
        let currentIdx = 0;
        items.forEach((el, idx) => {
          if (el.offsetTop <= mid) currentIdx = idx;
        });
        state.activeEssayPageIdx = currentIdx;
      });
    }

    $('btn-grade-meta').addEventListener('click', () => {
      if (!state.essay) return;
      const next = cycleDseGrade(state.essay.gradeLabel);

      if (String(state.essay.sampleId || '').startsWith('sample_')) {
        const refreshed = state.essay.subject === 'english'
          ? global.EssayEngine.generateSampleEnglishEssay(next)
          : global.EssayEngine.generateSampleChineseEssay(next);
        openEssayResult(refreshed, { saveHistory: false });
        showToast(`已切换年级批改标准：${next}`, 1800);
      } else {
        state.essay.gradeLabel = next;
        $('btn-grade-meta').textContent = `${next} | ${state.essay.wordCount}${state.essay.subject === 'english' ? '词' : '字'}`;
        reAnalyzeWithAi(next);
      }
    });

    $('btn-review-listen').addEventListener('click', () => {
      if (!state.essay) return;
      const parts = [
        state.essay.overallReview || '',
        ...(state.essay.highlights || []).map(h => h.title + '：' + h.detail),
        ...(state.essay.suggestions || []).map(s => s.title + '：' + s.detail)
      ].filter(Boolean).join(' ');
      speakText(parts, 'review');
    });

    $('btn-full-polish').addEventListener('click', () => global.EssayPolishUi.openPolishView(state.polishStyle, false));
  }

  global.EssayResultUi = {
    openEssayResult,
    renderRightEssayPanel,
    init
  };
})(window);
