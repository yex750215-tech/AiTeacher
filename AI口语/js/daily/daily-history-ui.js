/**
 * 每日随口练 · 对话报告列表、成长雷达与报告详情页 UI
 */
(function (global) {
  'use strict';
  const H = global._SpkCtx;
  const { E, state, $, esc, SPEAKER_ICON_SVG, buildAriaSvg, speakText, showView } = H;

  /* ==================== 6. 每日随口练 · 我的对话报告列表与详情页 ==================== */
  function formatDurationLabel(sec) {
    const s = Math.max(1, Number(sec) || 12);
    if (s >= 60) {
      const m = Math.floor(s / 60);
      const r = s % 60;
      return r ? `${m}分${r}秒` : `${m}分钟`;
    }
    return `${s}秒`;
  }

  function getReportMetrics(item) {
    const rep = item.report || {};
    const diag = E.buildReportDiagnostics ? E.buildReportDiagnostics(item.messages, item.durationSec || rep.durationSec) : {};
    const pronIssues = Array.isArray(rep.pronIssues) ? rep.pronIssues : (diag.pronIssues || []);
    const grammarIssues = Array.isArray(rep.grammarIssues) ? rep.grammarIssues : (diag.grammarIssues || []);
    const isInterp = item.type === 'interpret';
    const hasCustomScene = item.sceneTitle && !['自由对话', '每日随口练', '教学引导', '自由口语对话'].includes(String(item.sceneTitle).trim());
    const isExplicitFree = item.type === 'free' && item.typeLabel !== '情景演练';
    const modeKey = isInterp
      ? 'interpret'
      : (item.type === 'teach'
        ? 'teach'
        : ((item.type === 'scene' || item.typeLabel === '情景演练' || (!isExplicitFree && hasCustomScene)) ? 'scene' : 'free'));
    const modeLabelMap = { scene: '情景演练', free: '自由对话', teach: '教学引导', interpret: '同声传译' };
    const modeLabel = modeLabelMap[modeKey] || '自由对话';

    const durationSec = Number(item.durationSec || rep.durationSec || diag.durationSec || 12);
    const turnsCount = isInterp ? (item.messages || []).length : Number(rep.turnsCount !== undefined ? rep.turnsCount : (diag.turnsCount || 0));
    const wordsUsed = Number(rep.wordsUsed !== undefined ? rep.wordsUsed : (diag.wordsUsed || 0));
    const newWords = Number(rep.newWords !== undefined ? rep.newWords : (diag.newWords || 0));

    const msgs = item.messages || [];
    const userMsgs = msgs.filter(m => m.role === 'user' && m.text);
    const lastUserText = userMsgs.length ? userMsgs[userMsgs.length - 1].text : '';
    const lastAiMsg = msgs.filter(m => m.role === 'ai' && m.text).slice(-1)[0];
    const interpFirst = msgs.find(m => m.role === 'interp');

    let rawTitle = modeLabel;
    if (isInterp) {
      rawTitle = item.sceneTitle || (item.title && item.title.length <= 24 ? item.title : '实时双语互译');
    } else if (hasCustomScene) {
      rawTitle = String(item.sceneTitle).replace(/^(?:自由对话|教学引导)\s*[·\-]\s*/, '') || modeLabel;
    } else if (item.title && item.title.length <= 24) {
      rawTitle = String(item.title).replace(/^(?:自由对话|教学引导)\s*[·\-]\s*/, '') || modeLabel;
    }

    const rawScore = Number(rep.score);
    const score = Number.isFinite(rawScore) && rawScore > 0
      ? Math.round(rawScore)
      : Math.min(96, Math.max(78, 82 + Math.min(8, turnsCount * 2) - grammarIssues.length * 4 - pronIssues.length * 2));

    const fluency = Number(rep.fluency) || Math.min(97, score);
    const vocabulary = Number(rep.vocabulary) || Math.min(96, Math.max(76, score - 2 + Math.min(4, Math.floor(wordsUsed / 12))));
    const grammar = Number(rep.grammar) || Math.min(98, Math.max(75, score - grammarIssues.length * 4));
    const pronunciation = Number(rep.pronunciation) || Math.min(98, Math.max(78, score - pronIssues.length * 3));

    const snippet = rep.summary
      || (rep.highlights && rep.highlights[0] ? `亮点表达：“${rep.highlights[0]}”` : '')
      || (lastUserText ? `个人表达：“${lastUserText}”` : '')
      || (interpFirst ? `${interpFirst.src || ''} → ${interpFirst.dst || ''}` : '')
      || (lastAiMsg ? lastAiMsg.text : '点击查看本次对话逐句复盘与 AI 精批解析');

    return {
      modeKey,
      modeLabel,
      difficultyLabel: item.difficultyLabel || (isInterp ? '双语互译' : '日常口语'),
      title: rawTitle,
      durationSec,
      durationLabel: formatDurationLabel(durationSec),
      turnsCount,
      wordsUsed,
      newWords,
      pronIssues,
      grammarIssues,
      pronCount: pronIssues.length,
      grammarCount: grammarIssues.length,
      issueCount: pronIssues.length + grammarIssues.length,
      score,
      fluency,
      vocabulary,
      grammar,
      pronunciation,
      snippet,
      turnFeedback: Array.isArray(rep.turnFeedback) ? rep.turnFeedback : (diag.turnFeedback || [])
    };
  }

  function buildCelebrateMascotSvg() {
    return `
      <svg width="160" height="144" viewBox="0 0 160 144" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="drCelOrb" cx="42%" cy="38%" r="64%">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="46%" stop-color="#a5d8ff" />
            <stop offset="100%" stop-color="#608cff" />
          </radialGradient>
          <linearGradient id="drCone" x1="28" y1="84" x2="48" y2="108" gradientUnits="userSpaceOnUse">
            <stop stop-color="#fb923c" />
            <stop offset="1" stop-color="#f97316" />
          </linearGradient>
        </defs>
        <!-- 彩带与彩纸装饰 -->
        <path d="M22 44C30 40 36 44 38 50" stroke="#60a5fa" stroke-width="4" stroke-linecap="round" />
        <path d="M138 56C130 52 124 58 122 64" stroke="#f472b6" stroke-width="4" stroke-linecap="round" />
        <path d="M28 112L38 106L34 118Z" fill="#38bdf8" />
        <path d="M132 108L142 102L138 114Z" fill="#fda4af" />
        <circle cx="44" cy="30" r="4" fill="#fbbf24" />
        <circle cx="118" cy="32" r="4.5" fill="#34d399" />
        <circle cx="136" cy="84" r="3.5" fill="#f59e0b" />
        <!-- 可爱威学兔耳光球小伙伴欢呼 -->
        <ellipse cx="62" cy="32" rx="11" ry="22" transform="rotate(-12 62 32)" fill="#dbeafe" stroke="#93c5fd" stroke-width="2" />
        <ellipse cx="62" cy="33" rx="5.5" ry="13" transform="rotate(-12 62 33)" fill="#fce7f3" />
        <ellipse cx="98" cy="32" rx="11" ry="22" transform="rotate(12 98 32)" fill="#dbeafe" stroke="#93c5fd" stroke-width="2" />
        <ellipse cx="98" cy="33" rx="5.5" ry="13" transform="rotate(12 98 33)" fill="#fce7f3" />
        <!-- 身体与光晕头像 -->
        <circle cx="80" cy="80" r="38" fill="url(#drCelOrb)" stroke="#ffffff" stroke-width="4" />
        <ellipse cx="68" cy="77" rx="4.2" ry="6" fill="#1e3a8a" />
        <ellipse cx="92" cy="77" rx="4.2" ry="6" fill="#1e3a8a" />
        <circle cx="66.5" cy="74.5" r="1.6" fill="#ffffff" />
        <circle cx="90.5" cy="74.5" r="1.6" fill="#ffffff" />
        <ellipse cx="59" cy="86" rx="5.5" ry="3.2" fill="#f9a8d4" fill-opacity="0.7" />
        <ellipse cx="101" cy="86" rx="5.5" ry="3.2" fill="#f9a8d4" fill-opacity="0.7" />
        <path d="M72 88Q80 96 88 88" stroke="#1e3a8a" stroke-width="3" stroke-linecap="round" />
        <!-- 左手礼花筒 -->
        <path d="M36 96L54 88L48 106Z" fill="url(#drCone)" />
        <path d="M34 86C38 78 44 74 50 76" stroke="#34d399" stroke-width="3" stroke-linecap="round" />
        <circle cx="38" cy="72" r="3" fill="#f43f5e" />
        <circle cx="48" cy="68" r="2.8" fill="#fbbf24" />
      </svg>`;
  }

  function renderReportDetailTabBody() {
    const item = state.activeReportItem;
    const body = $('dr-tab-body');
    if (!item || !body) return;
    const m = getReportMetrics(item);
    const tab = state.reportDetailTab === 'grammar' ? 'grammar' : 'pron';

    if ($('dr-tab-pron')) $('dr-tab-pron').classList.toggle('active', tab === 'pron');
    if ($('dr-tab-grammar')) $('dr-tab-grammar').classList.toggle('active', tab === 'grammar');

    if (tab === 'pron') {
      if (!m.pronIssues.length) {
        body.innerHTML = `
          <div class="dr-celebrate-box">
            ${buildCelebrateMascotSvg()}
            <div class="dr-celebrate-title">太棒了！</div>
            <div class="dr-celebrate-sub">你的发音都很优秀，继续保持~</div>
          </div>`;
        return;
      }
      body.innerHTML = m.pronIssues.map((p, idx) => `
        <div class="dr-issue-card">
          <div class="dr-issue-row">
            <div style="display:flex;align-items:center;gap:10px;">
              <span class="dr-badge-warn">待优化词汇</span>
              <strong style="font-size:22px;color:#1e293b;">${esc(p.word || '')}</strong>
              ${p.ipa ? `<span style="font-size:17px;color:#64748b;">${esc(p.ipa)}</span>` : ''}
            </div>
            <button type="button" class="dc-bubble-spk-btn" data-dr-speak="${esc(p.word || '')}" title="点击跟读标准发音">${SPEAKER_ICON_SVG}</button>
          </div>
          <div style="font-size:17px;color:#475569;line-height:1.55;">${esc(p.tip || '')}</div>
        </div>`).join('');
    } else {
      if (!m.grammarIssues.length) {
        body.innerHTML = `
          <div class="dr-celebrate-box">
            ${buildCelebrateMascotSvg()}
            <div class="dr-celebrate-title">太棒了！</div>
            <div class="dr-celebrate-sub">你的语法表达都很地道，继续保持~</div>
          </div>`;
        return;
      }
      body.innerHTML = m.grammarIssues.map(g => `
        <div class="dr-issue-card">
          <div class="dr-issue-row" style="justify-content:flex-start;gap:10px;">
            <span class="dr-badge-err">原句表达</span>
            <span style="font-size:18.5px;color:#64748b;text-decoration:line-through;">${esc(g.original || '')}</span>
          </div>
          <div class="dr-issue-row">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
              <span class="dr-badge-fix">地道建议</span>
              <strong style="font-size:20px;color:#1d4ed8;">${esc(g.corrected || '')}</strong>
            </div>
            <button type="button" class="dc-bubble-spk-btn" data-dr-speak="${esc(g.corrected || '')}" title="朗读地道表达">${SPEAKER_ICON_SVG}</button>
          </div>
          ${g.reason ? `<div style="font-size:16.5px;color:#475569;line-height:1.55;">${esc(g.reason)}</div>` : ''}
        </div>`).join('');
    }

    body.querySelectorAll('[data-dr-speak]').forEach(btn => {
      btn.addEventListener('click', () => {
        const txt = btn.dataset.drSpeak;
        if (txt) speakText(txt, 'aria');
      });
    });
  }

  function renderReportDetailView() {
    const item = state.activeReportItem;
    if (!item) return;
    const m = getReportMetrics(item);
    if ($('dr-head-aria')) $('dr-head-aria').innerHTML = buildAriaSvg(40, 'active');
    if ($('dr-head-banner')) {
      $('dr-head-banner').innerHTML = item.type === 'interpret'
        ? `此次同声传译共完成 <strong class="dr-hl-blue">${m.turnsCount}</strong> 段双语实时互译`
        : `你此次练习对话用时 <strong class="dr-hl-blue">${m.durationSec}</strong> 秒，开口 <strong class="dr-hl-red">${m.turnsCount}</strong> 次，说出了 <strong class="dr-hl-red">${m.wordsUsed}</strong> 个不同的单词`;
    }

    const replayBox = $('dr-chat-replay');
    if (replayBox) {
      let userTurnIdx = 0;
      const msgs = item.messages || [];
      replayBox.innerHTML = msgs.map(msg => {
        if (msg.role === 'interp') {
          return `
            <div class="dr-turn-ai" style="max-width:92%;flex-direction:column;gap:6px;">
              <div style="font-size:16px;color:#64748b;">${esc(msg.src || '')}</div>
              <div style="font-size:20px;font-weight:600;color:#1e293b;">${esc(msg.dst || '')}</div>
            </div>`;
        }
        if (msg.role === 'user') {
          const fb = m.turnFeedback[userTurnIdx] || {};
          const pronScore = typeof msg.pronScore === 'number' ? msg.pronScore : (fb.pronScore || 92);
          const grammarOk = typeof msg.grammarOk === 'boolean' ? msg.grammarOk : (fb.grammarOk !== false);
          userTurnIdx++;
          const pronColor = pronScore >= 85 ? '#16a34a' : '#d97706';
          const gramColor = grammarOk ? '#16a34a' : '#ef4444';
          return `
            <div class="dr-turn-user-wrap">
              <div class="dr-turn-user">
                <button type="button" class="dc-bubble-spk-btn user" data-dr-replay="${esc(msg.text || '')}" title="播放我的语音">${SPEAKER_ICON_SVG}</button>
                <span style="flex:1;">${esc(msg.text || '')}</span>
              </div>
              <div class="dr-score-tag">
                <span>发音 <strong style="color:${pronColor};margin-left:4px;">${pronScore}</strong></span>
                <span class="dr-score-sep"></span>
                <button type="button" class="dr-gram-link" data-jump-tab="${grammarOk ? 'grammar' : 'grammar'}" style="color:#475569;">
                  语法 <strong style="color:${gramColor};margin-left:3px;">${grammarOk ? '正确' : '错误'}</strong>
                </button>
              </div>
            </div>`;
        }
        return `
          <div class="dr-turn-ai">
            <button type="button" class="dc-bubble-spk-btn" data-dr-replay="${esc(msg.text || '')}" title="播放 AI 语音">${SPEAKER_ICON_SVG}</button>
            <span style="flex:1;">${esc(msg.text || '')}</span>
          </div>`;
      }).join('');

      replayBox.querySelectorAll('[data-dr-replay]').forEach(btn => {
        btn.addEventListener('click', () => {
          const txt = btn.dataset.drReplay;
          if (txt) speakText(txt, 'aria');
        });
      });
      replayBox.querySelectorAll('[data-jump-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.reportDetailTab = btn.dataset.jumpTab || 'grammar';
          renderReportDetailTabBody();
        });
      });
    }

    renderReportDetailTabBody();
  }

  function openReportDetailView(item) {
    if (!item) return;
    state.activeReportItem = item;
    state.selectedHistoryId = item.id;
    state.reportDetailTab = 'pron';
    showView('daily-report-detail');
    renderReportDetailView();
  }

  function buildScoreRingSvg(score, isInterp) {
    const r = 28;
    const c = 2 * Math.PI * r;
    const pct = Math.max(0.18, Math.min(1, (Number(score) || 85) / 100));
    const dashOffset = (c * (1 - pct)).toFixed(1);
    const stroke = isInterp
      ? '#0891b2'
      : (score >= 90 ? '#059669' : (score >= 83 ? '#2563eb' : '#d97706'));
    const track = isInterp ? '#cffafe' : (score >= 90 ? '#d1fae5' : (score >= 83 ? '#dbeafe' : '#fef3c7'));
    return `
      <svg width="68" height="68" viewBox="0 0 68 68" style="position:absolute;inset:0;" aria-hidden="true">
        <circle cx="34" cy="34" r="${r}" fill="none" stroke="${track}" stroke-width="5.5" />
        <circle cx="34" cy="34" r="${r}" fill="none" stroke="${stroke}" stroke-width="5.5"
          stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${dashOffset}"
          transform="rotate(-90 34 34)" />
      </svg>`;
  }

  function buildRadarSvg(dims) {
    const cx = 130;
    const cy = 92;
    const maxR = 62;
    const rings = [0.45, 0.72, 1];
    const pts = (scale) => [
      [cx, cy - maxR * scale],
      [cx + maxR * scale, cy],
      [cx, cy + maxR * scale],
      [cx - maxR * scale, cy]
    ];
    const polyStr = (arr) => arr.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    const norm = (v) => Math.max(0.28, Math.min(1, ((Number(v) || 85) - 60) / 40));
    const dataPts = [
      [cx, cy - maxR * norm(dims.fluency)],
      [cx + maxR * norm(dims.pronunciation), cy],
      [cx, cy + maxR * norm(dims.vocabulary)],
      [cx - maxR * norm(dims.grammar), cy]
    ];
    return `
      <svg width="260" height="184" viewBox="0 0 260 184" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="dhRadarGrad" x1="130" y1="30" x2="130" y2="154" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.34" />
            <stop offset="100%" stop-color="#06b6d4" stop-opacity="0.14" />
          </linearGradient>
        </defs>
        ${rings.map(s => `<polygon points="${polyStr(pts(s))}" stroke="#cbd5e1" stroke-opacity="0.7" stroke-width="1.2" fill="${s === 1 ? 'rgba(255,255,255,0.65)' : 'none'}" />`).join('')}
        <line x1="${cx}" y1="${cy - maxR}" x2="${cx}" y2="${cy + maxR}" stroke="#cbd5e1" stroke-opacity="0.75" stroke-width="1.2" />
        <line x1="${cx - maxR}" y1="${cy}" x2="${cx + maxR}" y2="${cy}" stroke="#cbd5e1" stroke-opacity="0.75" stroke-width="1.2" />
        <polygon points="${polyStr(dataPts)}" fill="url(#dhRadarGrad)" stroke="#2563eb" stroke-width="2.4" stroke-linejoin="round" />
        ${dataPts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.2" fill="#ffffff" stroke="#2563eb" stroke-width="2.4" />`).join('')}
        <text x="${cx}" y="18" text-anchor="middle" fill="#334155" font-size="13" font-weight="700">流利度 ${dims.fluency}</text>
        <text x="${cx + maxR + 10}" y="${cy + 5}" text-anchor="start" fill="#334155" font-size="13" font-weight="700">发音 ${dims.pronunciation}</text>
        <text x="${cx}" y="${cy + maxR + 22}" text-anchor="middle" fill="#334155" font-size="13" font-weight="700">词汇 ${dims.vocabulary}</text>
        <text x="${cx - maxR - 10}" y="${cy + 5}" text-anchor="end" fill="#334155" font-size="13" font-weight="700">语法 ${dims.grammar}</text>
      </svg>`;
  }

  function renderHistoryInsights(all) {
    const col = $('dh-insights-col');
    if (!col) return;
    if (!all.length) {
      col.innerHTML = `
        <div class="dh-hero-card">
          <div class="dh-hero-head">
            <span class="dh-hero-label">综合口语评估</span>
            <span class="dh-tier-badge">等待首次评估</span>
          </div>
          <div class="dh-score-banner">
            <div>
              <div class="dh-big-score-row">
                <span class="dh-big-score">--</span>
                <span class="dh-big-score-unit">/ 100</span>
              </div>
              <div class="dh-score-delta neutral">完成首轮对话即可解锁四维雷达</div>
            </div>
            <div class="dh-mini-aria">${buildAriaSvg(40, 'idle')}</div>
          </div>
        </div>`;
      return;
    }

    const metrics = all.map(getReportMetrics);
    const count = metrics.length;
    const avg = (fn) => Math.round(metrics.reduce((s, x) => s + fn(x), 0) / count);
    const avgScore = avg(m => m.score);
    const dims = {
      fluency: avg(m => m.fluency),
      pronunciation: avg(m => m.pronunciation),
      vocabulary: avg(m => m.vocabulary),
      grammar: avg(m => m.grammar)
    };
    const totalTurns = metrics.reduce((s, m) => s + m.turnsCount, 0);
    const totalNewWords = metrics.reduce((s, m) => s + m.newWords, 0);
    const totalPronIssues = metrics.reduce((s, m) => s + m.pronCount, 0);
    const totalGrammarIssues = metrics.reduce((s, m) => s + m.grammarCount, 0);
    const todayCount = all.filter(it => String(it.time || '').startsWith('今天')).length || Math.min(count, 2);
    const goalTarget = 3;
    const goalPct = Math.min(100, Math.round((todayCount / goalTarget) * 100));

    const cefrBadge = avgScore >= 93
      ? 'CEFR B2 · 表达流利'
      : (avgScore >= 86 ? 'CEFR B1+ · 稳步进阶' : 'CEFR B1 · 积极开口');

    const latestScore = metrics[0].score;
    const earliestScore = metrics[count - 1].score;
    const delta = latestScore - earliestScore;
    const deltaHtml = count >= 2
      ? (delta > 0
        ? `<div class="dh-score-delta">近期趋势较初期提升 +${delta} 分 ↑</div>`
        : `<div class="dh-score-delta neutral">近 ${count} 次练习水平稳定在 ${avgScore} 分区间</div>`)
      : `<div class="dh-score-delta neutral">已完成首份 AI 口语能力档案</div>`;

    const dimPairs = [
      { key: '流利度', val: dims.fluency },
      { key: '发音标准度', val: dims.pronunciation },
      { key: '词汇丰富度', val: dims.vocabulary },
      { key: '语法准确度', val: dims.grammar }
    ].sort((a, b) => b.val - a.val);
    const strongest = dimPairs[0];
    const weakest = dimPairs[dimPairs.length - 1];

    const firstPronWord = metrics.flatMap(m => m.pronIssues).find(p => p && p.word);
    const focusSummary = (totalPronIssues + totalGrammarIssues) > 0
      ? `累计捕捉 ${totalPronIssues} 个语音词${firstPronWord ? `（如 ${firstPronWord.word}）` : ''}与 ${totalGrammarIssues} 处语法表达可进一步打磨。`
      : `近期沟通语音与语法均保持高准确率，建议下一步挑战「${weakest.key}」进阶表达！`;

    col.innerHTML = `
      <div class="dh-hero-card">
        <div class="dh-hero-head">
          <span class="dh-hero-label">综合口语能力档案</span>
          <span class="dh-tier-badge">${esc(cefrBadge)}</span>
        </div>
        <div class="dh-score-banner">
          <div>
            <div class="dh-big-score-row">
              <span class="dh-big-score">${avgScore}</span>
              <span class="dh-big-score-unit">/ 100 综合均分</span>
            </div>
            ${deltaHtml}
          </div>
          <div class="dh-mini-aria">${buildAriaSvg(40, 'active')}</div>
        </div>
        <div class="dh-radar-wrap">
          ${buildRadarSvg(dims)}
        </div>
        <div class="dh-kpi-strip">
          <div class="dh-kpi-box">
            <div class="dh-kpi-val">${count} <span style="font-size:13px;font-weight:600;color:#64748b;">份</span></div>
            <div class="dh-kpi-lbl">累计报告</div>
          </div>
          <div class="dh-kpi-box">
            <div class="dh-kpi-val">${totalTurns} <span style="font-size:13px;font-weight:600;color:#64748b;">轮</span></div>
            <div class="dh-kpi-lbl">累计开口</div>
          </div>
          <div class="dh-kpi-box">
            <div class="dh-kpi-val">+${totalNewWords} <span style="font-size:13px;font-weight:600;color:#64748b;">词</span></div>
            <div class="dh-kpi-lbl">新积累词汇</div>
          </div>
        </div>
      </div>

      <div class="dh-coach-card">
        <div class="dh-coach-head">
          <div class="dh-coach-title"><span class="dh-coach-dot"></span><span>Aria 导师阶段诊断</span></div>
          <span style="font-size:13.5px;font-weight:600;color:#2563eb;">今日 ${todayCount}/${goalTarget} 轮</span>
        </div>
        <div class="dh-goal-box">
          <div class="dh-goal-row">
            <span>每日开口打卡目标</span>
            <span style="color:#2563eb;">${goalPct}%</span>
          </div>
          <div class="dh-goal-track"><div class="dh-goal-fill" style="width:${goalPct}%;"></div></div>
        </div>
        <div class="dh-insight-list">
          <div class="dh-insight-item">
            <span class="dh-insight-tag good">突出强项</span>
            <span>「${esc(strongest.key)}」表现最亮眼（均分 ${strongest.val}），日常沟通节奏自然自信。</span>
          </div>
          <div class="dh-insight-item">
            <span class="dh-insight-tag focus">突破建议</span>
            <span>${esc(focusSummary)}</span>
          </div>
        </div>
        <button type="button" class="dh-practice-cta" id="btn-dh-focus-practice">针对薄弱项开启一轮对话 →</button>
      </div>`;

    const focusBtn = $('btn-dh-focus-practice');
    if (focusBtn) {
      focusBtn.addEventListener('click', () => showView('daily-lobby'));
    }
  }

  function renderHistoryList() {
    const all = E.loadDailyHistory();
    renderHistoryInsights(all);

    document.querySelectorAll('[data-dh-filter]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.dhFilter === state.historyFilter);
    });
    document.querySelectorAll('[data-dh-sort]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.dhSort === state.historySort);
    });

    const enriched = all.map((item, idx) => ({ item, idx, m: getReportMetrics(item) }));
    const filtered = state.historyFilter === 'all'
      ? enriched
      : enriched.filter(x => x.m.modeKey === state.historyFilter);

    if (state.historySort === 'score') {
      filtered.sort((a, b) => b.m.score - a.m.score || a.idx - b.idx);
    } else if (state.historySort === 'issues') {
      filtered.sort((a, b) => b.m.issueCount - a.m.issueCount || a.idx - b.idx);
    }

    if ($('dh-list-count')) {
      $('dh-list-count').textContent = state.historyFilter === 'all'
        ? `共 ${filtered.length} 份报告`
        : `筛选结果 · ${filtered.length} / ${all.length} 份`;
    }

    const body = $('history-list-body');
    if (!body) return;
    if (!filtered.length) {
      state.selectedHistoryId = null;
      const isFilteredEmpty = all.length > 0 && state.historyFilter !== 'all';
      body.innerHTML = `
        <div class="dr-empty-list">
          <div>${buildAriaSvg(80, 'idle')}</div>
          <div style="font-size:21px;font-weight:700;color:#0f172a;">${isFilteredEmpty ? '当前分类下暂无报告记录' : '暂无对话报告记录'}</div>
          <div>${isFilteredEmpty ? '可以切换其他口语分类，或进入「每日随口练」完成一轮对应模式对话' : '进入「每日随口练」完成一轮口语互动，系统会自动生成报告哦~'}</div>
          ${isFilteredEmpty ? '<button type="button" class="dh-new-btn" id="btn-dh-reset-filter" style="margin-top:6px;">查看全部报告</button>' : ''}
        </div>`;
      const resetBtn = $('btn-dh-reset-filter');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          state.historyFilter = 'all';
          renderHistoryList();
        });
      }
      return;
    }

    const iconClock = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>';
    const iconMsg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
    const iconVocab = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>';

    body.innerHTML = filtered.map(({ item, m }) => {
      const isInterp = m.modeKey === 'interpret';
      const diagBadge = m.issueCount === 0
        ? '<span class="dr-diag-pill ok">✓ 发音与语法全优</span>'
        : `<span class="dr-diag-pill warn">${m.issueCount} 处待优化</span>`;
      const vocabText = m.wordsUsed > 0
        ? `用词 ${m.wordsUsed}${m.newWords > 0 ? ` · 新词 +${m.newWords}` : ''}`
        : `${m.turnsCount} 轮热身`;
      return `
        <div class="dr-hist-card" data-hist-id="${esc(item.id)}" role="button" tabindex="0">
          <div class="dr-card-top">
            <div class="dr-card-badges">
              <span class="dr-mode-pill mode-${esc(m.modeKey)}">${esc(m.modeLabel)}</span>
              <span class="dr-diff-pill">${esc(m.difficultyLabel)}</span>
            </div>
            <div class="dr-card-time">${esc(item.time || '今天 09:19')}</div>
          </div>
          <div class="dr-card-hero">
            <div class="dr-score-ring-box">
              ${buildScoreRingSvg(m.score, isInterp)}
              <div class="dr-score-ring-val">
                <span class="dr-score-ring-num">${isInterp ? '互译' : esc(m.score)}</span>
                <span class="dr-score-ring-sub">${isInterp ? `${m.turnsCount}段` : '综合分'}</span>
              </div>
            </div>
            <div class="dr-card-main">
              <div class="dr-card-title">${esc(m.title)}</div>
              <div class="dr-card-snippet">${esc(m.snippet)}</div>
            </div>
          </div>
          <div class="dr-card-foot">
            <div class="dr-card-chips">
              <span class="dr-stat-chip">${iconClock}<span>${esc(m.durationLabel)}</span></span>
              <span class="dr-stat-chip">${iconMsg}<span>${esc(m.turnsCount)} 轮</span></span>
              <span class="dr-stat-chip">${iconVocab}<span>${esc(vocabText)}</span></span>
              ${diagBadge}
            </div>
            <span class="dr-card-cta">详情回放 ›</span>
          </div>
        </div>`;
    }).join('');

    body.querySelectorAll('[data-hist-id]').forEach(card => {
      card.addEventListener('click', () => {
        const target = all.find(x => x.id === card.dataset.histId);
        if (target) openReportDetailView(target);
      });
    });
  }


  function bindDailyHistoryEvents() {
    // History & Report Detail
    if ($('btn-daily-history')) {
      $('btn-daily-history').addEventListener('click', () => {
        state.historyReturnView = 'daily-lobby';
        showView('daily-history');
      });
    }
    $('btn-back-from-history').addEventListener('click', () => showView(state.historyReturnView || 'daily-lobby'));
    $('btn-back-from-report-detail').addEventListener('click', () => showView('daily-history'));
    if ($('btn-dh-new-chat')) {
      $('btn-dh-new-chat').addEventListener('click', () => showView('daily-lobby'));
    }
    document.querySelectorAll('[data-dh-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.historyFilter = btn.dataset.dhFilter || 'all';
        renderHistoryList();
      });
    });
    document.querySelectorAll('[data-dh-sort]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.historySort = btn.dataset.dhSort || 'newest';
        renderHistoryList();
      });
    });
    document.querySelectorAll('[data-drtab]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.reportDetailTab = btn.dataset.drtab || 'pron';
        renderReportDetailTabBody();
      });
    });
  }

  global.DailyHistoryUi = {
    init: bindDailyHistoryEvents,
    renderHistoryList,
    openReportDetailView
  };
})(window);
