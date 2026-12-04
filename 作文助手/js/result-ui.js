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
          { name: '中心明确', grade: 'B', score: 80, warn: false },
          { name: '结构严谨', grade: 'C', score: 68, warn: false },
          { name: '句子表达', grade: 'C', score: 64, warn: false },
          { name: '词句规范', grade: 'C', score: 54, warn: true },
          { name: '内容充实', grade: 'C', score: 62, warn: false }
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
      const norm = Math.max(0.22, Math.min(1, (Number(it.score) || 65) / 100));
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
    if (!mod) return '';
    if (mod.key === 'checklist') {
      const rows = (mod.items || []).map(it => `
        <div class="chk-row">
          <span class="chk-icon ${it.pass ? 'pass' : 'warn'}">${it.pass ? '✓' : '!'}</span>
          <div>
            <div class="chk-label">${escHtml(it.label)}</div>
            <div class="chk-note">${escHtml(it.note)}</div>
          </div>
        </div>
      `).join('');
      return `
        <div class="review-section-card" data-stage-module="checklist">
          <div class="review-card-head">
            <span class="review-card-title">${escHtml(mod.title)}</span>
          </div>
          <div class="chk-list">${rows}</div>
        </div>`;
    }
    if (mod.key === 'wordUpgrades') {
      const rows = (mod.items || []).map(it => `
        <div class="word-up-item">
          <div class="word-up-pair">
            <span class="word-up-from">${escHtml(it.from)}</span>
            <span class="word-up-arrow">→</span>
            <span class="word-up-to">${escHtml(it.to)}</span>
          </div>
          ${it.tip ? `<div class="word-up-tip">${escHtml(it.tip)}</div>` : ''}
        </div>
      `).join('');
      return `
        <div class="review-section-card" data-stage-module="wordUpgrades">
          <div class="review-card-head">
            <span class="review-card-title">${escHtml(mod.title)}</span>
          </div>
          <div class="word-up-list">${rows}</div>
        </div>`;
    }
    if (mod.key === 'sentenceUpgrades') {
      const rows = (mod.items || []).map(it => `
        <div class="sent-up-item">
          ${it.tag ? `<span class="sent-up-tag">${escHtml(it.tag)}</span>` : ''}
          <div class="sent-up-orig">原句：${escHtml(it.original)}</div>
          <div class="sent-up-new">升格：${escHtml(it.upgraded)}</div>
        </div>
      `).join('');
      return `
        <div class="review-section-card" data-stage-module="sentenceUpgrades">
          <div class="review-card-head">
            <span class="review-card-title">${escHtml(mod.title)}</span>
          </div>
          <div class="sent-up-list">${rows}</div>
        </div>`;
    }
    if (mod.key === 'rubricBreakdown') {
      const rows = (mod.items || []).map(it => {
        const pct = Math.max(12, Math.min(100, Math.round(((Number(it.score) || 0) / (Number(it.max) || 1)) * 100)));
        return `
          <div class="rubric-bar-item">
            <div class="rubric-bar-top">
              <span>${escHtml(it.dim)}</span>
              <span class="rubric-bar-score">${escHtml(String(it.score))} / ${escHtml(String(it.max))}</span>
            </div>
            <div class="rubric-track"><div class="rubric-fill" style="width:${pct}%;"></div></div>
            <div class="rubric-note">${escHtml(it.note)}</div>
          </div>`;
      }).join('');
      return `
        <div class="review-section-card" data-stage-module="rubricBreakdown">
          <div class="review-card-head">
            <span class="review-card-title">${escHtml(mod.title)}</span>
          </div>
          <div class="rubric-bar-list">${rows}</div>
        </div>`;
    }
    if (mod.key === 'calloutBox') {
      const pts = (mod.points || []).map(p => `<div class="callout-pt">${escHtml(p)}</div>`).join('');
      return `
        <div class="review-section-card" data-stage-module="calloutBox">
          <div class="review-card-head">
            <span class="review-card-title">${escHtml(mod.title)}</span>
            ${mod.badge ? `<span class="review-card-badge">${escHtml(mod.badge)}</span>` : ''}
          </div>
          ${pts}
        </div>`;
    }
    return '';
  }

  function renderSentenceDetailPanel() {
    const essay = state.essay;
    const sents = (essay && essay.sentences) || [];
    if (!sents.length) return;
    if (state.activeSentenceIdx >= sents.length) state.activeSentenceIdx = 0;

    const pillsRow = $('sent-pills-row');
    pillsRow.innerHTML = sents.map((s, idx) => `
      <button type="button" class="sent-num-pill ${idx === state.activeSentenceIdx ? 'active' : ''}" data-sidx="${idx}">${idx + 1}</button>
    `).join('');
    pillsRow.querySelectorAll('.sent-num-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeSentenceIdx = Number(btn.dataset.sidx);
        renderSentenceDetailPanel();
        global.EssayResultAnnotations.renderLeftEssayAnnotations();
      });
    });

    const cur = sents[state.activeSentenceIdx];
    const card = $('sent-detail-card');
    card.className = 'sent-detail-card' + (cur.type === 'good' ? ' good' : '');
    card.innerHTML = `
      ${cur.original ? `<div class="sent-orig-pill"><b>原句：</b>${escHtml(cur.original)}</div>` : ''}
      <div class="sent-block-title">优化建议</div>
      <div class="sent-sub-tag">
        <span class="sent-accent-bar"></span>
        <span>${escHtml(cur.tag || '优化词语、增加细节描写')}</span>
      </div>
      <div class="sent-copy-text">${escHtml(cur.suggestion)}</div>
      <div class="sent-block-title" style="display:flex;align-items:center;justify-content:space-between;">
        <span>润色后</span>
        <button type="button" class="btn-listen-pill" id="btn-sent-speak" style="height:36px;font-size:17px;">▶ 朗读</button>
      </div>
      <div class="sent-copy-text" style="margin-bottom:0;">${escHtml(cur.polished)}</div>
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
    $('essay-radar-mount').innerHTML = renderRadarChart(essay.radar);

    const stdBox = $('dse-writing-standard-box');
    if (stdBox && std) {
      const badgeText = std.targetBand || std.scaleLabel || '';
      stdBox.innerHTML = `
        <div class="dse-std-head">
          <span class="dse-std-title">${escHtml(std.shortLabel)} · 批改标准</span>
          ${badgeText ? `<span class="dse-std-badge">${escHtml(badgeText)}</span>` : ''}
        </div>
        <div class="dse-std-summary">${escHtml(std.summaryLine || '')}</div>
        <div class="dse-std-bullets">
          ${(std.criteriaBullets || []).map(b => `<div class="dse-std-bullet">${escHtml(b)}</div>`).join('')}
        </div>
      `;
    }

    let stageModules = essay.stageModules;
    let levelBadge = essay.levelBadge;
    if ((!Array.isArray(stageModules) || !stageModules.length) && global.EssayEngine.buildDseFullReviewExtras) {
      const hydrated = global.EssayEngine.buildDseFullReviewExtras({
        subject: essay.subject,
        tier: std.tier,
        grade: essay.gradeLabel || std.grade,
        typos: essay.typos || [],
        sentences: essay.sentences || [],
        radar: essay.radar || []
      });
      stageModules = hydrated.stageModules;
      levelBadge = levelBadge || hydrated.levelBadge;
    }

    const lvlBadgeEl = $('essay-level-badge');
    if (lvlBadgeEl) {
      if (levelBadge) {
        lvlBadgeEl.textContent = levelBadge;
        lvlBadgeEl.style.display = 'inline-block';
      } else {
        lvlBadgeEl.style.display = 'none';
      }
    }

    $('essay-overall-text').textContent = essay.overallReview || '';

    const typoStrip = $('essay-typo-strip');
    if (essay.typos && essay.typos.length) {
      typoStrip.innerHTML = essay.typos.map((t, idx) =>
        `<button type="button" class="typo-fix-chip" data-typo-idx="${idx}">${escHtml(t.wrong)} → ${escHtml(t.fix)}</button>`
      ).join('');
      typoStrip.querySelectorAll('.typo-fix-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          const target = essay.typos[Number(btn.dataset.typoIdx)];
          if (target) global.EssayResultAnnotations.showTypoPopover(target);
        });
      });
    } else {
      typoStrip.innerHTML = '';
    }

    const hlBox = $('essay-highlights-container');
    const hlItems = essay.highlights || [];
    if (hlBox) {
      if (hlItems.length) {
        hlBox.style.display = 'block';
        hlBox.innerHTML = `
          <div class="review-card-head">
            <span class="review-card-title">本文亮点</span>
            <span class="review-card-badge" style="background:#dcfce7;color:#15803d;">值得肯定</span>
          </div>` + hlItems.map(h => `
          <div class="review-bullet-item">
            <div class="review-bullet-title"><span class="review-bullet-dot" style="background:#16a34a;"></span><span>${escHtml(h.title)}</span></div>
            <div class="review-body-text">${escHtml(h.detail)}</div>
          </div>
        `).join('');
      } else {
        hlBox.style.display = 'none';
        hlBox.innerHTML = '';
      }
    }

    const stageBox = $('essay-stage-modules');
    if (stageBox) {
      stageBox.innerHTML = Array.isArray(stageModules) ? stageModules.map(renderStageModuleCard).join('') : '';
    }

    const sugBox = $('essay-suggestions-container');
    const sugItems = essay.suggestions || [];
    if (sugBox) {
      if (sugItems.length) {
        sugBox.style.display = 'block';
        sugBox.innerHTML = `
          <div class="review-card-head">
            <span class="review-card-title">改进建议</span>
          </div>` + sugItems.map(s => `
          <div class="review-bullet-item">
            <div class="review-bullet-title"><span class="review-bullet-dot"></span><span>${escHtml(s.title)}</span></div>
            <div class="review-body-text">${escHtml(s.detail)}</div>
          </div>
        `).join('');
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
    state.polishData = null;

    if (opts.saveHistory !== false && essayObj) {
      const topScore = essayObj.radar && essayObj.radar[0] ? essayObj.radar[0].grade : 'B';
      const now = new Date();
      const todayStr = global.EssayEngine.formatLocalDateStr
        ? global.EssayEngine.formatLocalDateStr(now)
        : now.toISOString().slice(0, 10);
      const isSample = essayObj.sampleId === 'sample_zh_puppy' || essayObj.sampleId === 'sample_en_puppy';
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
    const imgEl = $('result-essay-img');
    imgEl.onload = () => {
      global.EssayResultAnnotations.syncEssayOverlayBounds();
      global.EssayResultAnnotations.renderLeftEssayAnnotations();
    };
    imgEl.src = essayObj.pageDataUrl || essayObj.cameraDataUrl;
    if (imgEl.complete) {
      global.EssayResultAnnotations.syncEssayOverlayBounds();
      global.EssayResultAnnotations.renderLeftEssayAnnotations();
    }

    renderRightEssayPanel();
    showView('result');
  }

  async function reAnalyzeWithAi(customGradeLabel) {
    const essay = state.essay;
    if (!essay) return;
    const grade = customGradeLabel || essay.gradeLabel;
    showToast(`正在调用 AI 按【${grade}】标准重新深度批改...`, 2800);
    const res = await global.EssayEngine.analyzeUploadedEssay({
      imageDataUrl: essay.pageDataUrl || essay.cameraDataUrl,
      essayText: essay.fullText,
      subject: essay.subject,
      gradeLevel: grade
    });
    hideToast();
    if (res && res.ok && res.essay) {
      openEssayResult(res.essay, { saveHistory: true });
      showToast('AI 深度批改已更新！', 1800);
    } else {
      showToast('本地 AI 服务繁忙或未开启，请稍后重试', 2200);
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

    $('btn-grade-meta').addEventListener('click', () => {
      if (!state.essay) return;
      const next = cycleDseGrade(state.essay.gradeLabel);

      if (state.essay.sampleId === 'sample_zh_puppy' || state.essay.sampleId === 'sample_en_puppy') {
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
