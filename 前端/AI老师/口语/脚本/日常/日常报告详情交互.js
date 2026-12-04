/**
 * 每日随口练报告详情页、韵律回放与优化面板 (前端/AI老师/口语/脚本/日常/日常报告详情交互.js)
 */
(function (global) {
  'use strict';
  const H = global._SpkCtx;
  const { E, state, $, esc, SPEAKER_ICON_SVG, buildAriaSvg, speakText, showView } = H;

  const _NS = (H._dailyHist = H._dailyHist || {});

  /* ==================== 6. 每日随口练 · 我的对话报告列表与详情页 ==================== */
  function formatDurationLabel(sec) {
    const raw = Number(sec);
    const s = Number.isFinite(raw) && raw >= 0 ? Math.round(raw) : 0;
    if (s >= 60) {
      const m = Math.floor(s / 60);
      const r = s % 60;
      return r ? `${m}分${r}秒` : `${m}分钟`;
    }
    return `${s}秒`;
  }

  function getReportMetrics(item) {
    const rep = item.report || {};
    const diag = E.buildReportDiagnostics
      ? E.buildReportDiagnostics(item.messages, item.durationSec !== undefined ? item.durationSec : rep.durationSec, item)
      : { normalizedMessages: item.messages || [], totalWords: 0, wordsUsed: 0, contentWords: 0, turnsCount: 0, grammarErrTotal: 0, hasAudio: false, audioSummary: null, wordListLower: [], userTexts: [], pronIssues: [], grammarIssues: [], turnFeedback: [] };
    const msgs = Array.isArray(diag.normalizedMessages) ? diag.normalizedMessages : (item.messages || []);
    const isInterp = item.type === 'interpret';

    const spokenWordSet = new Set(Array.isArray(diag.wordListLower) ? diag.wordListLower : []);
    const userTexts = Array.isArray(diag.userTexts) ? diag.userTexts : [];

    // 严格校验发音分析词：必须真实出现在学生本人作答中，且不附带未测量的假分数
    const rawPronList = Array.isArray(rep.pronIssues) && rep.pronIssues.length ? rep.pronIssues : [];
    const verifiedRepPron = [];
    const seenPron = new Set();
    rawPronList.forEach(p => {
      if (!p || !p.word) return;
      const cleanW = String(p.word).toLowerCase().replace(/[^a-z'-]/g, '');
      if (!cleanW || !spokenWordSet.has(cleanW) || seenPron.has(cleanW)) return;
      seenPron.add(cleanW);
      const base = typeof E.lookupWordPronInfo === 'function' ? E.lookupWordPronInfo(cleanW) : null;
      const merged = base ? Object.assign({}, base, p, { word: base.word }) : Object.assign({}, p, { word: cleanW });
      delete merged.score;
      verifiedRepPron.push(merged);
    });
    const pronIssues = verifiedRepPron.length ? verifiedRepPron : (diag.pronIssues || []);

    // 严格校验语法纠错/润色：原句必须真实源自学生本人发言
    const rawGramList = Array.isArray(rep.grammarIssues) && rep.grammarIssues.length ? rep.grammarIssues : [];
    const verifiedRepGram = rawGramList.filter(g => {
      if (!g || !g.original) return false;
      const normOrig = String(g.original).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      return normOrig.length >= 4 && userTexts.some(ut => {
        const normUt = ut.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        return normUt.includes(normOrig) || normOrig.includes(normUt);
      });
    });
    const grammarIssues = verifiedRepGram.length ? verifiedRepGram : (diag.grammarIssues || []);

    const hasCustomScene = item.sceneTitle && !['自由对话', '每日随口练', '教学引导', '自由口语对话'].includes(String(item.sceneTitle).trim());
    const isExplicitFree = item.type === 'free' && item.typeLabel !== '情景演练';
    const modeKey = isInterp
      ? 'interpret'
      : (item.type === 'teach'
        ? 'teach'
        : ((item.type === 'scene' || item.typeLabel === '情景演练' || (!isExplicitFree && hasCustomScene)) ? 'scene' : 'free'));
    const modeLabelMap = { scene: '情景演练', free: '自由对话', teach: '教学引导', interpret: '同声传译' };
    const modeLabel = modeLabelMap[modeKey] || '自由对话';

    const rawDur = item.durationSec !== undefined ? Number(item.durationSec) : Number(rep.durationSec);
    const durationSec = Number.isFinite(rawDur) && rawDur >= 0 ? Math.round(rawDur) : (diag.durationSec || 0);
    const turnsCount = isInterp ? msgs.length : Number(diag.turnsCount || 0);
    const totalWords = Number(diag.totalWords || 0);
    const wordsUsed = Number(diag.wordsUsed || 0);
    const contentWords = Number(diag.contentWords || 0);
    const hasAudio = Boolean(diag.hasAudio);
    const audioSummary = diag.audioSummary || { clipCount: 0, totalAudioMs: 0, totalPauses: 0, wpm: 0 };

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

    const objective = typeof E.scoreDailyConversation === 'function'
      ? E.scoreDailyConversation(diag)
      : { score: totalWords > 0 ? 70 : 0, fluency: totalWords > 0 ? 70 : 0, vocabulary: totalWords > 0 ? 70 : 0, grammar: totalWords > 0 ? 70 : 0, pronunciation: null };

    const clampMetric = (savedVal, objVal, cap) => {
      if (totalWords === 0) return 0;
      const n = Number(savedVal);
      if (!Number.isFinite(n) || n <= 0) return objVal;
      return Math.max(15, Math.min(cap, Math.round(n)));
    };
    const capOverall = totalWords === 0 ? 0 : (totalWords < 6 ? 58 : (totalWords < 12 ? 74 : (diag.grammarErrTotal >= 2 ? 82 : 96)));
    const capGram = totalWords === 0 ? 0 : (totalWords < 5 ? 62 : (totalWords < 10 ? 76 : Math.max(40, 95 - (diag.grammarErrTotal || 0) * 7)));
    const capVocab = totalWords === 0 ? 0 : (totalWords < 6 ? 56 : (wordsUsed < 12 ? 74 : 96));
    const capFlu = totalWords === 0 ? 0 : (totalWords < 6 ? 58 : (totalWords < 12 ? 75 : 96));

    const score = isInterp ? 100 : clampMetric(rep.score, objective.score, capOverall);
    const fluency = isInterp ? 100 : clampMetric(rep.fluency, objective.fluency, capFlu);
    const vocabulary = isInterp ? 100 : clampMetric(rep.vocabulary, objective.vocabulary, capVocab);
    const grammar = isInterp ? 100 : clampMetric(rep.grammar, objective.grammar, capGram);
    const pronunciation = hasAudio
      ? clampMetric(rep.pronunciation, objective.pronunciation || fluency, capFlu)
      : null;

    const snippet = rep.summary
      || (lastUserText ? `个人表达：“${lastUserText}”` : '')
      || (interpFirst ? `${interpFirst.src || ''} → ${interpFirst.dst || ''}` : '')
      || (lastAiMsg ? lastAiMsg.text : '点击查看本次对话逐句复盘与实况分析');

    const actualGrammarErrors = grammarIssues.filter(g => g && g.kind !== 'upgrade').length;

    return {
      modeKey,
      modeLabel,
      difficultyLabel: item.difficultyLabel || (isInterp ? '双语互译' : '日常口语'),
      title: rawTitle,
      durationSec,
      durationLabel: formatDurationLabel(durationSec),
      turnsCount,
      totalWords,
      wordsUsed,
      contentWords,
      hasAudio,
      audioSummary,
      pronIssues,
      grammarIssues,
      pronCount: pronIssues.length,
      grammarCount: actualGrammarErrors,
      issueCount: actualGrammarErrors,
      score,
      fluency,
      vocabulary,
      grammar,
      pronunciation,
      snippet,
      messages: msgs,
      turnFeedback: Array.isArray(diag.turnFeedback) ? diag.turnFeedback : []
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

  function formatTipRichHtml(raw) {
    return esc(raw || '').replace(/`([^`]+)`/g, '<code class="dr-inline-code">$1</code>');
  }

  function renderReportDetailTabBody() {
    const item = state.activeReportItem;
    const body = $('dr-tab-body');
    if (!item || !body) return;
    const m = getReportMetrics(item);
    const tab = state.reportDetailTab === 'grammar' ? 'grammar' : 'pron';

    if ($('dr-tab-pron')) {
      $('dr-tab-pron').classList.toggle('active', tab === 'pron');
      $('dr-tab-pron').innerHTML = `<span>发音优化</span>${m.pronIssues.length ? `<span class="dr-tab-count">${m.pronIssues.length}</span>` : ''}`;
    }
    if ($('dr-tab-grammar')) {
      $('dr-tab-grammar').classList.toggle('active', tab === 'grammar');
      $('dr-tab-grammar').innerHTML = `<span>语法优化</span>${m.grammarIssues.length ? `<span class="dr-tab-count">${m.grammarIssues.length}</span>` : ''}`;
    }

    if (tab === 'pron') {
      if (m.wordsUsed === 0) {
        body.innerHTML = `
          <div class="dr-celebrate-box">
            <div class="dr-celebrate-title muted">未含英文作答</div>
            <div class="dr-celebrate-sub">本次作答未检测到有效英文单词，暂无法拆解英文发音。</div>
          </div>`;
        return;
      }
      if (!m.pronIssues.length) {
        body.innerHTML = `
          <div class="dr-celebrate-box">
            <div class="dr-celebrate-title muted">样本偏短（${m.wordsUsed} 词）</div>
            <div class="dr-celebrate-sub">本次英文词汇较短，暂无可重点拆解的多音节或易错词。</div>
          </div>`;
        return;
      }
      const pronSummaryText = m.hasAudio && m.pronunciation !== null
        ? `语音流利 ${m.pronunciation} 分${m.audioSummary && m.audioSummary.wpm ? ` · 语速 ${m.audioSummary.wpm} 词/分` : ''} · ${m.pronIssues.length} 个实词拆解`
        : `未录原声（文本作答）· ${m.pronIssues.length} 个实词音标参考`;
      const pronHeaderHtml = `
        <div class="dr-overview-card pron">
          <div class="dr-overview-head">
            <div class="dr-overview-title-row">
              <span class="dr-overview-pill blue">音韵总览</span>
              <strong class="dr-overview-title">${pronSummaryText}</strong>
            </div>
          </div>
        </div>`;
      body.innerHTML = pronHeaderHtml + m.pronIssues.map(p => {
        const sc = typeof p.measuredScore === 'number' ? Math.round(p.measuredScore) : 0;
        const scCls = sc >= 88 ? 'good' : (sc >= 82 ? 'mid' : 'low');
        return `
        <div class="dr-issue-card pron-card">
          <div class="dr-issue-row">
            <div class="dr-pron-word-group">
              <span class="dr-badge-warn">${esc(p.focusPoint || '音节与重音参考')}</span>
              <strong class="dr-pron-word">${esc(p.word || '')}</strong>
              ${p.ipa ? `<span class="dr-pron-ipa">${esc(p.ipa)}</span>` : ''}
              ${sc ? `<span class="dr-pron-score ${scCls}">${esc(sc)} 分</span>` : ''}
            </div>
            <button type="button" class="dc-bubble-spk-btn dr-issue-spk" data-dr-speak="${esc(p.word || '')}" title="点击跟读标准发音">${SPEAKER_ICON_SVG}</button>
          </div>
          <div class="dr-issue-tip">${formatTipRichHtml(p.tip || '')}</div>
        </div>`;
      }).join('');
    } else {
      if (m.wordsUsed === 0) {
        body.innerHTML = `
          <div class="dr-celebrate-box">
            <div class="dr-celebrate-title muted">未含英文作答</div>
            <div class="dr-celebrate-sub">本次作答未检测到英文内容，请尝试用英文回答后查看语法诊断。</div>
          </div>`;
        return;
      }
      if (!m.grammarIssues.length) {
        if (m.wordsUsed < 5) {
          body.innerHTML = `
            <div class="dr-celebrate-box">
              <div class="dr-celebrate-title muted">样本偏短（${m.wordsUsed} 词）</div>
              <div class="dr-celebrate-sub">当前英文表达较简短，未发现语法错误；可多说完整句子获取进一步优化建议。</div>
            </div>`;
          return;
        }
        body.innerHTML = `
          <div class="dr-celebrate-box">
            ${buildCelebrateMascotSvg()}
            <div class="dr-celebrate-title">未检出语法错误</div>
            <div class="dr-celebrate-sub">本次 ${m.turnsCount} 轮英文表达语法结构稳定，继续保持~</div>
          </div>`;
        return;
      }
      const gramHeaderHtml = `
        <div class="dr-overview-card grammar">
          <div class="dr-overview-head">
            <div class="dr-overview-title-row">
              <span class="dr-overview-pill green">语法诊断</span>
              <strong class="dr-overview-title">语法准确度 ${m.grammar} 分</strong>
            </div>
          </div>
        </div>`;
      body.innerHTML = gramHeaderHtml + m.grammarIssues.map(g => {
        const isUpgrade = g && g.kind === 'upgrade';
        return `
        <div class="dr-issue-card grammar-card">
          <div class="dr-gram-diff">
            <div class="dr-gram-line orig ${isUpgrade ? 'upgrade' : 'err'}">
              <span class="${isUpgrade ? 'dr-badge-warn' : 'dr-badge-err'}">${isUpgrade ? '原句表达' : '原句纠错'}</span>
              <span class="dr-gram-orig-txt ${isUpgrade ? '' : 'strike'}">${esc(g.original || '')}</span>
            </div>
            <div class="dr-gram-line fix">
              <div class="dr-gram-fix-main">
                <span class="dr-badge-fix">${isUpgrade ? '进阶润色' : '地道建议'}</span>
                <strong class="dr-gram-fix-txt">${esc(g.corrected || '')}</strong>
              </div>
              <button type="button" class="dc-bubble-spk-btn dr-issue-spk" data-dr-speak="${esc(g.corrected || '')}" title="朗读地道表达">${SPEAKER_ICON_SVG}</button>
            </div>
          </div>
          ${g.reason ? `<div class="dr-issue-tip">${formatTipRichHtml(g.reason)}</div>` : ''}
        </div>`;
      }).join('');
    }

    body.querySelectorAll('[data-dr-speak]').forEach(btn => {
      btn.addEventListener('click', () => {
        const txt = btn.dataset.drSpeak;
        if (txt) speakText(txt, 'aria');
      });
    });
  }

  let dailyReplayTimer = null;

  function stopDailyReplaySync(container) {
    if (dailyReplayTimer) {
      clearInterval(dailyReplayTimer);
      dailyReplayTimer = null;
    }
    const scope = container || $('dr-chat-replay') || document;
    if (scope && typeof scope.querySelectorAll === 'function') {
      scope.querySelectorAll('.pro-word.speaking').forEach(el => el.classList.remove('speaking'));
      scope.querySelectorAll('.dc-bubble-spk-btn.playing').forEach(el => el.classList.remove('playing'));
    }
  }

  function splitSentencesForProsody(text) {
    const normalized = String(text || '').replace(/\s+/g, ' ').trim();
    if (!normalized) return [];
    const parts = normalized.match(/[^.!?]+(?:[.!?]+["”’]?|$)/g) || [normalized];
    return parts.map(s => s.trim()).filter(Boolean);
  }

  function analyzeTurnProsody(rawText) {
    const clean = String(rawText || '').trim();
    const engine = global.DseEngine;
    if (!clean || !/[A-Za-z]/.test(clean) || !engine || typeof engine.analyzeSentenceProsody !== 'function') {
      return null;
    }
    const sentences = splitSentencesForProsody(clean);
    const allTokens = [];
    const focusMap = new Map();
    let nextWordIdx = 0;

    sentences.forEach((sent) => {
      const res = engine.analyzeSentenceProsody(sent);
      if (!res) return;
      (res.tokens || []).forEach(tok => {
        if (tok.type === 'word') {
          allTokens.push(Object.assign({}, tok, { wordIdx: nextWordIdx++ }));
        } else {
          allTokens.push(Object.assign({}, tok));
        }
      });
      (res.focusWords || []).forEach(fw => {
        const k = String(fw.word || '').toLowerCase();
        if (k && !focusMap.has(k) && focusMap.size < 4) {
          focusMap.set(k, fw);
        }
      });
    });

    if (!allTokens.length) return null;
    if (typeof E.lookupWordPronInfo === 'function') {
      focusMap.forEach((fw, k) => {
        if (!fw.ipa) {
          const info = E.lookupWordPronInfo(k);
          if (info && info.ipa) fw.ipa = info.ipa;
        }
      });
      if (focusMap.size < 2) {
        allTokens.forEach(tok => {
          if (focusMap.size >= 4 || tok.type !== 'word') return;
          const low = String(tok.cleanWord || tok.text || '').toLowerCase().replace(/[^a-z'-]/g, '');
          if (!low || low.length < 4 || focusMap.has(low)) return;
          const info = E.lookupWordPronInfo(low);
          if (info && info.ipa) {
            focusMap.set(low, { word: info.word, split: info.split || low, ipa: info.ipa });
          }
        });
      }
    }
    return {
      text: clean,
      tokens: allTokens,
      focusWords: [...focusMap.values()]
    };
  }

  function buildDailyProsodyHtml(prosody, fallbackText, opts = {}) {
    if (!prosody || !prosody.tokens || !prosody.tokens.length) {
      return `<div class="dr-prosody-surface"><div style="font-size:18px;line-height:1.55;color:#1e293b;">${esc(fallbackText || '')}</div></div>`;
    }
    const displayTokens = opts.isUser
      ? prosody.tokens.filter(t => t && t.type === 'word')
      : prosody.tokens;
    const dseCtx = global.DseUi && global.DseUi._ctx;
    const buildTokensFn = dseCtx && typeof dseCtx.buildProsodyTokensHtml === 'function'
      ? dseCtx.buildProsodyTokensHtml
      : null;
    const tokensHtml = buildTokensFn
      ? buildTokensFn(displayTokens)
      : `<span style="font-size:18px;line-height:1.55;color:#1e293b;">${esc(prosody.text)}</span>`;
    const lexHtml = (prosody.focusWords && prosody.focusWords.length)
      ? `<div class="dse-prosody-lex">${prosody.focusWords.map(w => `<span class="pro-lex-chip">${esc(w.split || w.word)}${w.ipa ? `<span>${esc(w.ipa)}</span>` : ''}</span>`).join('')}</div>`
      : '';
    return `
      <div class="dr-prosody-surface">
        <div class="dse-prosody-tokens">${tokensHtml}</div>
        ${lexHtml}
      </div>`;
  }

  function playTurnWithProsodySync(replayBox, msg, idx, spokenText, btn) {
    if (H.stopAllAudio) H.stopAllAudio();
    stopDailyReplaySync(replayBox);
    const card = replayBox ? replayBox.querySelector(`[data-dr-card-idx="${idx}"]`) : null;
    const wordEls = card ? [...card.querySelectorAll('.pro-word')] : [];
    if (btn) btn.classList.add('playing');
    if (wordEls.length) {
      let cur = 0;
      const durMs = msg && msg.audioMeta && Number(msg.audioMeta.durationMs);
      const stepMs = durMs > 400
        ? Math.max(150, Math.round(durMs / wordEls.length))
        : 310;
      wordEls[0].classList.add('speaking');
      dailyReplayTimer = setInterval(() => {
        wordEls.forEach(el => el.classList.remove('speaking'));
        cur += 1;
        if (cur >= wordEls.length) {
          stopDailyReplaySync(replayBox);
          return;
        }
        wordEls[cur].classList.add('speaking');
      }, stepMs);
    }
    const onDone = () => stopDailyReplaySync(replayBox);
    if (msg && msg.role === 'user' && msg.audioMeta && msg.audioMeta.audioUrl && global.SpeakingHost && typeof global.SpeakingHost.playAudioUrl === 'function') {
      global.SpeakingHost.playAudioUrl(msg.audioMeta.audioUrl, onDone);
      return;
    }
    speakText(spokenText, 'aria', onDone);
  }

  function renderReportDetailView() {
    const item = state.activeReportItem;
    if (!item) return;
    stopDailyReplaySync();
    const m = getReportMetrics(item);
    if ($('dr-head-banner')) {
      $('dr-head-banner').innerHTML = item.type === 'interpret'
        ? `此次同声传译共完成 <strong class="dr-hl-blue">${m.turnsCount}</strong> 段双语实时互译`
        : `你此次练习对话用时 <strong class="dr-hl-blue">${m.durationSec}</strong> 秒，开口 <strong class="dr-hl-red">${m.turnsCount}</strong> 次，说出了 <strong class="dr-hl-red">${m.wordsUsed}</strong> 个不同的英文单词`;
    }

    const replayBox = $('dr-chat-replay');
    if (replayBox) {
      let userTurnIdx = 0;
      const msgs = Array.isArray(m.messages) && m.messages.length ? m.messages : (item.messages || []);
      const playTexts = [];
      const legendHtml = `
        <div class="dr-prosody-legend-bar">
          <span class="dr-prosody-legend-title"><i class="dr-title-bar"></i>逐句语音语调拆解</span>
          <div class="dse-prosody-legend">
            <span class="pro-legend-pill stress">ˈ 重音重读</span>
            <span class="pro-legend-pill pause">| 短停 · ‖ 长停</span>
            <span class="pro-legend-pill rise">↗ 升调</span>
            <span class="pro-legend-pill fall">↘ 降调</span>
          </div>
        </div>`;

      const cardsHtml = msgs.map((msg, idx) => {
        if (msg.role === 'interp') {
          const dstHasEn = /[A-Za-z]{2,}/.test(msg.dst || '');
          const srcHasEn = /[A-Za-z]{2,}/.test(msg.src || '');
          const targetEn = dstHasEn ? msg.dst : (srcHasEn ? msg.src : '');
          const subText = dstHasEn ? (msg.src || '') : (msg.dst || '');
          const prosody = targetEn ? analyzeTurnProsody(targetEn) : null;
          const playStr = targetEn || msg.dst || msg.src || '';
          playTexts[idx] = playStr;
          return `
            <div class="dr-voice-card interp" data-dr-card-idx="${idx}">
              <div class="dr-voice-head">
                <div class="dr-voice-head-left">
                  <button type="button" class="dc-bubble-spk-btn" data-dr-msg-idx="${idx}" title="播放译文语音" aria-label="播放译文语音">${SPEAKER_ICON_SVG}</button>
                  <span class="dr-voice-role interp">同声传译</span>
                </div>
              </div>
              ${subText ? `<div class="dr-interp-src">${esc(subText)}</div>` : ''}
              ${buildDailyProsodyHtml(prosody, playStr)}
            </div>`;
        }
        if (msg.role === 'user') {
          const fb = m.turnFeedback[userTurnIdx] || {};
          const hasEnglish = typeof fb.hasEnglish === 'boolean' ? fb.hasEnglish : /[A-Za-z]{2,}/.test(msg.text || '');
          const hasAudio = Boolean(fb.hasAudio || (msg.audioMeta && Number(msg.audioMeta.durationMs) > 0));
          const pronScore = hasAudio && typeof fb.pronScore === 'number'
            ? fb.pronScore
            : (hasAudio && typeof msg.pronScore === 'number' ? msg.pronScore : null);
          const grammarOk = typeof fb.grammarOk === 'boolean'
            ? fb.grammarOk
            : (typeof msg.grammarOk === 'boolean' ? msg.grammarOk : null);
          userTurnIdx++;
          const gramColor = grammarOk === false ? '#be123c' : '#475569';
          const prosody = hasEnglish ? analyzeTurnProsody(msg.text || '') : null;
          const durMs = Number((msg.audioMeta && msg.audioMeta.durationMs) || fb.durationMs || 0);
          const metaParts = [];
          if (hasAudio && durMs > 0) metaParts.push(`原声 ${(durMs / 1000).toFixed(1)}s`);
          if (hasAudio && fb.wpm > 0) metaParts.push(`${fb.wpm} 词/分`);
          if (hasAudio && fb.pauseCount > 0) metaParts.push(`停顿 ${fb.pauseCount} 次`);
          const durChip = metaParts.length ? `<span class="dr-voice-meta-chip">${metaParts.join(' · ')}</span>` : '';

          const scoreTagInner = !hasEnglish
            ? '<span>未含英文</span>'
            : `
              ${hasAudio && pronScore !== null
                ? `<span>语音 <strong style="color:#1e293b;margin-left:4px;">${pronScore}</strong></span>`
                : '<span>文本作答</span>'}
              <span class="dr-score-sep"></span>
              <button type="button" class="dr-gram-link" data-jump-tab="grammar">
                语法 <strong style="color:${gramColor};margin-left:3px;">${grammarOk === false ? '待纠错' : '正确'}</strong>
              </button>`;

          playTexts[idx] = msg.text || '';
          return `
            <div class="dr-voice-card user" data-dr-card-idx="${idx}">
              <div class="dr-voice-head">
                <div class="dr-voice-head-left">
                  <button type="button" class="dc-bubble-spk-btn user" data-dr-msg-idx="${idx}" title="播放我的语音" aria-label="播放我的语音">${SPEAKER_ICON_SVG}</button>
                  <span class="dr-voice-role user">我的语音</span>
                  ${durChip}
                </div>
                <div class="dr-score-tag">${scoreTagInner}</div>
              </div>
              ${buildDailyProsodyHtml(prosody, msg.text || '', { isUser: true })}
            </div>`;
        }
        const prosody = analyzeTurnProsody(msg.text || '');
        playTexts[idx] = msg.text || '';
        return `
          <div class="dr-voice-card ai" data-dr-card-idx="${idx}">
            <div class="dr-voice-head">
              <div class="dr-voice-head-left">
                <button type="button" class="dc-bubble-spk-btn" data-dr-msg-idx="${idx}" title="播放 AI 语音" aria-label="播放 AI 语音">${SPEAKER_ICON_SVG}</button>
                <span class="dr-voice-role ai">AI 伙伴</span>
              </div>
            </div>
            ${buildDailyProsodyHtml(prosody, msg.text || '')}
          </div>`;
      }).join('');

      replayBox.innerHTML = legendHtml + `<div class="dr-replay-stream">${cardsHtml}</div>`;

      replayBox.querySelectorAll('[data-dr-msg-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.drMsgIdx);
          const msg = msgs[idx];
          const txt = playTexts[idx];
          if (msg && txt) playTurnWithProsodySync(replayBox, msg, idx, txt, btn);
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


  Object.assign(_NS, { formatDurationLabel, getReportMetrics, buildCelebrateMascotSvg, formatTipRichHtml, renderReportDetailTabBody, stopDailyReplaySync, splitSentencesForProsody, analyzeTurnProsody, buildDailyProsodyHtml, playTurnWithProsodySync, renderReportDetailView, openReportDetailView });
})(window);
