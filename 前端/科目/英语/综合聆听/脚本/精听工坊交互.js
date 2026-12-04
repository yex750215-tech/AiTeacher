/**
 * HKDSE 综合聆听 — 五步精听工坊交互引擎 (脚本/精听工坊交互.js)
 * 涵盖：盲听摸底 / 逐句精听 + X-Ray透视 + 意群点读 + 点词查词 / 挖空&全句听写 Diff / 影子跟读 / AI 诊所 / 复盘归因
 */
(function (global) {
  'use strict';

  const App = (global.DseListenApp = global.DseListenApp || {});
  const L = (global.DseListenData = global.DseListenData || {});
  const $ = (id) => App.$(id);
  const esc = (s) => App.esc(s);

  const STEP_META = [
    { key: 'blind', title: '🎧 Step 1 · 盲听摸底与实战作答', nextLabel: '下一步：逐句精听 →', nextKey: 'intensive' },
    { key: 'intensive', title: '🔬 Step 2 · 逐句精听与 X-Ray 透视', nextLabel: '下一步：核心听写 →', nextKey: 'dictation' },
    { key: 'dictation', title: '⌨️ Step 3 · 考点挖空 / 整句听写', nextLabel: '下一步：影子跟读 →', nextKey: 'shadowing' },
    { key: 'shadowing', title: '🎙️ Step 4 · 影子跟读与韵律对标', nextLabel: '下一步：复盘归因 →', nextKey: 'review' },
    { key: 'review', title: '🏆 Step 5 · 精听复盘与能力入档', nextLabel: '完成并返回资源库 ✓', nextKey: 'done' }
  ];

  let wordMapCache = null;
  function getWordMap() {
    if (!wordMapCache) wordMapCache = L.buildWordLookupMap();
    return wordMapCache;
  }

  function openStudioWithSet(setObj) {
    if (!setObj) return;
    App.AudioEngine.stopPlayback();
    App.state.currentSet = setObj;
    App.state.studioStep = 'blind';
    App.state.subtitleMode = 'blind';
    App.state.xrayOn = false;
    App.state.chunksOn = false;
    App.state.rightTab = 'questions';
    App.state.activeLineIdx = 0;
    App.state.loopLine = false;
    App.state.abRange = null;
    App.state.abPendingStart = null;
    App.state.answers = {};
    App.state.submitted = false;
    App.state.dictMode = 'cloze';
    App.state.dictClozeInputs = {};
    App.state.dictFullInput = '';
    App.state.dictChecked = false;
    App.state.clinicResult = null;
    App.state.shadowResult = null;
    wordMapCache = null;

    $('studio-title').textContent = setObj.titleZh;
    $('studio-sub-en').textContent = setObj.titleEn;
    $('studio-level-pill').textContent = `${setObj.part || 'Part A'} · ${setObj.level || 'Lv 4'}`;

    App.switchView('studio');
    renderStudioAll();
  }

  function syncPlayButtonUi() {
    const icon = $('icon-play-state');
    if (icon) {
      icon.innerHTML = App.state.isPlaying
        ? '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>'
        : '<polygon points="7 4 20 12 7 20 7 4"/>';
    }
    const loopBtn = $('btn-loop-line');
    if (loopBtn) loopBtn.classList.toggle('active', App.state.loopLine);

    const abBtn = $('btn-ab-loop');
    if (abBtn) {
      if (App.state.abRange) {
        abBtn.textContent = `🔁 A-B: 句${App.state.abRange.start + 1}~${App.state.abRange.end + 1}`;
        abBtn.classList.add('ab-on');
      } else if (App.state.abPendingStart !== null) {
        abBtn.textContent = `🔁 已设A(句${App.state.abPendingStart + 1})·再点设B`;
        abBtn.classList.add('ab-on');
      } else {
        abBtn.textContent = '🔁 A-B 区间: 关';
        abBtn.classList.remove('ab-on');
      }
    }

    const fmBtn = $('btn-fm-noise');
    if (fmBtn) {
      fmBtn.classList.toggle('active', App.state.fmNoiseOn);
      fmBtn.textContent = App.state.fmNoiseOn ? '📻 考场收音机音效: 开' : '📻 考场收音机音效: 关';
    }
  }
  App.syncPlayButtonUi = syncPlayButtonUi;

  function updateWaveMeta() {
    const setObj = App.state.currentSet;
    if (!setObj || !setObj.lines.length) return;
    const idx = App.state.activeLineIdx;
    const line = setObj.lines[idx] || setObj.lines[0];
    const spk = (setObj.speakers || []).find((s) => s.id === line.speakerId) || { name: 'Speaker', role: '' };
    const voiceMeta = App.AudioEngine.resolveSpeakerVoice(line.speakerId);
    const spkCfg = (L.SPEAKER_VOICES && L.SPEAKER_VOICES[line.speakerId]) || { badgeColor: '#2563eb' };

    const dot = $('wave-speaker-dot');
    if (dot) dot.style.background = spkCfg.badgeColor;
    const nameEl = $('wave-speaker-name');
    if (nameEl) nameEl.textContent = `${spk.name} (${spk.role}) · ${voiceMeta.label}`;
    const progEl = $('wave-line-progress');
    if (progEl) progEl.textContent = `第 ${idx + 1} / ${setObj.lines.length} 句 · 点击波形切句`;
    App.AudioEngine.renderWaveform();
  }

  function renderStudioAll() {
    const step = App.state.studioStep;
    const meta = STEP_META.find((m) => m.key === step) || STEP_META[0];
    $('studio-left-title').textContent = meta.title;
    $('btn-studio-next-step').textContent = meta.nextLabel;

    document.querySelectorAll('#studio-steps-bar .studio-step-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.step === step);
    });

    const showTools = step === 'blind' || step === 'intensive';
    $('studio-left-tools').style.display = showTools ? 'flex' : 'none';
    document.querySelectorAll('#subtitle-mode-seg button').forEach((b) => {
      b.classList.toggle('active', b.dataset.sub === App.state.subtitleMode);
    });
    $('btn-xray-toggle').classList.toggle('active', App.state.xrayOn);
    $('btn-chunk-toggle').classList.toggle('active', App.state.chunksOn);

    updateWaveMeta();
    syncPlayButtonUi();
    renderStudioLeft();
    renderStudioRight();
  }

  /* ==================== 构建可点词查词 + X-Ray 标注的英文句子 ==================== */
  function buildAnnotatedEnHtml(line) {
    const raw = String(line.en || '');
    const signposts = (line.signposts || []).map((s) => s.toLowerCase());
    const trapTerms = (line.traps || []).map((t) => String(t.text || '').toLowerCase());
    const keyMasks = (line.dictationKeys || []).map((k) => k.toLowerCase());
    const isMaskMode = App.state.subtitleMode === 'mask';
    const xray = App.state.xrayOn;

    return raw.split(/(\s+)/).map((tok) => {
      if (/^\s+$/.test(tok)) return tok;
      const clean = tok.replace(/^[^a-zA-Z0-9'-]+|[^a-zA-Z0-9'-]+$/g, '');
      const low = clean.toLowerCase();
      if (!clean) return esc(tok);

      const cls = ['tap-word'];
      if (isMaskMode && keyMasks.some((k) => low === k || low.includes(k))) {
        cls.push('is-key-mask');
      } else if (xray) {
        if (trapTerms.some((t) => t.split(/\s+/).includes(low) && low.length > 2)) {
          cls.push('is-trap');
        } else if (signposts.some((s) => s.split(/\s+/).includes(low) && low.length > 1)) {
          cls.push('is-signpost');
        }
      }
      return `<span class="${cls.join(' ')}" data-word="${esc(clean)}">${esc(tok)}</span>`;
    }).join('');
  }

  /* ==================== 左栏渲染（随 5 个步骤切换） ==================== */
  function renderStudioLeft() {
    const body = $('studio-left-body');
    const setObj = App.state.currentSet;
    if (!body || !setObj) return;

    const step = App.state.studioStep;
    if (step === 'blind' || step === 'intensive') {
      const tipBanner = step === 'blind'
        ? `<div class="clinic-item" style="background:#eef5ff;border-color:#cfe0ff;color:#1e3a8a;display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <span>🎧 <b>盲听建议：</b>先按下方蓝色播放键通听全篇并完成右侧 DSE 考题，切忌先看字幕！</span>
            <button type="button" class="mini-icon-btn" id="btn-blind-play-from-start">▶ 从第 1 句连播</button>
          </div>`
        : `<div class="clinic-item" style="background:#f5f3ff;border-color:#ddd6fe;color:#4c1d95;display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <span>🔬 <b>逐句精听技巧：</b>点击任意单词查词/加耳盲本；打开「X-Ray 透视」一眼识破干扰项与连读音变！</span>
            <button type="button" class="mini-icon-btn" id="btn-auto-xray">${App.state.xrayOn ? '关闭透视' : '✨ 一键开启 X-Ray'}</button>
          </div>`;

      const linesHtml = setObj.lines.map((ln, idx) => {
        const spk = (setObj.speakers || []).find((s) => s.id === ln.speakerId) || { name: 'Speaker', role: '' };
        const voiceMeta = App.AudioEngine.resolveSpeakerVoice(ln.speakerId);
        const isActive = idx === App.state.activeLineIdx;
        const blurCls = App.state.subtitleMode === 'blind' ? 'blind-blur' : '';
        const showZh = App.state.subtitleMode === 'bi';

        let xrayHtml = '';
        if (App.state.xrayOn) {
          const items = [];
          if (ln.answerAnchor) {
            items.push(`<div class="xray-tag-line anchor"><span>🟢</span><div><b>采分点锚定 (${esc(ln.answerAnchor)})：</b>本题核心答案落在本句，注意捕捉最终确认实词。</div></div>`);
          }
          (ln.traps || []).forEach((tr) => {
            items.push(`<div class="xray-tag-line trap"><span>🔴</span><div><b>干扰/改口陷阱「${esc(tr.text)}」：</b>${esc(tr.reason)}</div></div>`);
          });
          (ln.phonetics || []).forEach((ph) => {
            items.push(`<div class="xray-tag-line phonetic"><span>🟣</span><div><b>音变解码 [${esc(ph.type)}] “${esc(ph.phrase)}”：</b>${esc(ph.note)}</div></div>`);
          });
          if (items.length) xrayHtml = `<div class="xray-notes-box">${items.join('')}</div>`;
        }

        let chunksHtml = '';
        if (App.state.chunksOn && Array.isArray(ln.chunks) && ln.chunks.length) {
          chunksHtml = `<div class="line-chunks-row">${ln.chunks.map((ch) =>
            `<span class="chunk-pill" data-chunk="${esc(ch)}" data-spk="${esc(ln.speakerId)}" title="点击单独点读此意群">🔊 ${esc(ch)}</span>`
          ).join('')}</div>`;
        }

        return `
          <div class="line-card ${isActive ? 'active' : ''}" data-line-idx="${idx}">
            <div class="line-card-top">
              <div class="line-speaker-tag">
                <span class="line-idx-badge">S${idx + 1}</span>
                <span>${esc(spk.name)}</span>
                <span class="line-accent-chip">${esc(voiceMeta.label)}</span>
                ${ln.answerAnchor ? `<span class="lib-tag done" style="font-size:12.5px;padding:2px 8px;">${esc(ln.answerAnchor)}</span>` : ''}
                ${(ln.traps && ln.traps.length) ? `<span class="lib-tag" style="background:#fee2e2;color:#b91c1c;font-size:12.5px;padding:2px 8px;">⚠️ 含陷阱</span>` : ''}
              </div>
              <div class="line-action-mini">
                <button type="button" class="mini-icon-btn" data-act="play-one" data-idx="${idx}">▶ 精听</button>
                <button type="button" class="mini-icon-btn" data-act="slow-one" data-idx="${idx}">🐢 0.75x</button>
                <button type="button" class="mini-icon-btn clinic" data-act="clinic-one" data-idx="${idx}">🩺 诊听</button>
              </div>
            </div>
            <div class="line-en ${blurCls}">${buildAnnotatedEnHtml(ln)}</div>
            ${chunksHtml}
            ${showZh ? `<div class="line-zh">${esc(ln.zh)}</div>` : ''}
            ${xrayHtml}
          </div>`;
      }).join('');

      body.innerHTML = tipBanner + linesHtml;
      return;
    }

    if (step === 'dictation') {
      renderDictationPane(body, setObj);
      return;
    }

    if (step === 'shadowing') {
      renderShadowingPane(body, setObj);
      return;
    }

    if (step === 'review') {
      renderReviewPane(body, setObj);
    }
  }

  /* ==================== Step 3: 考点挖空 & 整句听写 ==================== */
  function renderDictationPane(body, setObj) {
    const idx = App.state.activeLineIdx;
    const line = setObj.lines[idx] || setObj.lines[0];
    const keys = (line.dictationKeys && line.dictationKeys.length) ? line.dictationKeys : line.en.split(/\s+/).filter((w) => w.length > 5).slice(0, 3);
    const mode = App.state.dictMode;

    let workHtml = '';
    if (mode === 'cloze') {
      let blankCounter = 0;
      const clozeHtml = line.en.split(/(\s+)/).map((tok) => {
        if (/^\s+$/.test(tok)) return tok;
        const clean = tok.replace(/^[^a-zA-Z0-9'-]+|[^a-zA-Z0-9'-]+$/g, '');
        const low = clean.toLowerCase();
        const hitKey = keys.find((k) => k.toLowerCase() === low);
        if (hitKey) {
          const bId = `b_${idx}_${blankCounter++}`;
          const val = App.state.dictClozeInputs[bId] || '';
          let statusCls = '';
          if (App.state.dictChecked) {
            statusCls = val.trim().toLowerCase() === low ? 'ok' : 'bad';
          }
          const prefix = tok.slice(0, tok.indexOf(clean));
          const suffix = tok.slice(tok.indexOf(clean) + clean.length);
          return `${esc(prefix)}<input class="dict-blank-input ${statusCls}" data-bid="${bId}" data-ans="${esc(clean)}" value="${esc(val)}" placeholder="听写实词">${esc(suffix)}`;
        }
        return esc(tok);
      }).join('');

      workHtml = `
        <div class="dict-cloze-text">${clozeHtml}</div>
        ${App.state.dictChecked ? `<div class="clinic-item" style="background:#f0fdf4;border-color:#bbf7d0;">
          <b>标准关键词：</b> ${keys.map((k) => `<span class="tap-word" data-word="${esc(k)}" style="background:#ffffff;border:1px solid #86efac;padding:3px 10px;border-radius:8px;margin-right:6px;font-weight:700;">${esc(k)}</span>`).join('')}
          <div style="font-size:14.5px;color:#475569;margin-top:6px;">💡 点击任意红色漏错词即可查词并加入「耳盲词本」！</div>
        </div>` : ''}`;
    } else {
      workHtml = `
        <textarea class="dict-textarea" id="dict-full-textarea" placeholder="点击「播放当前句」后，在这里盲听写出完整英文句子...">${esc(App.state.dictFullInput)}</textarea>
        ${App.state.dictChecked ? buildFullDictDiffHtml(line.en, App.state.dictFullInput) : ''}`;
    }

    body.innerHTML = `
      <div class="dict-box">
        <div class="dict-mode-row">
          <div>
            <span class="line-idx-badge">当前听写：第 ${idx + 1} / ${setObj.lines.length} 句</span>
            <span style="font-size:15.5px;color:#64748b;margin-left:8px;">先用 1.0x 听，卡壳切 0.75x</span>
          </div>
          <div class="ctrl-seg" id="dict-mode-seg">
            <button type="button" class="${mode === 'cloze' ? 'active' : ''}" data-dmode="cloze">考点核心词挖空</button>
            <button type="button" class="${mode === 'full' ? 'active' : ''}" data-dmode="full">全句高能听写</button>
          </div>
        </div>
        ${workHtml}
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <button type="button" class="lst-pill-btn primary" id="btn-dict-play" style="height:44px;">▶ 播放当前句</button>
          <button type="button" class="lst-pill-btn soft-blue" id="btn-dict-slow" style="height:44px;">🐢 0.75x 慢速</button>
          <button type="button" class="lst-pill-btn warm" id="btn-dict-check" style="height:44px;">✓ 核对拼写与 Diff</button>
          <button type="button" class="lst-pill-btn" id="btn-dict-ai-clinic" style="height:44px;background:#fff1f2;color:#be123c;border-color:#fecdd3;">🩺 让 AI 诊断为什么听错</button>
          <button type="button" class="lst-pill-btn" id="btn-dict-next" style="height:44px;margin-left:auto;">下一句 →</button>
        </div>
      </div>
      <div class="clinic-item" style="background:#fffdf8;">
        <b>参考中文提示：</b>${esc(line.zh)}
      </div>`;
  }

  function buildFullDictDiffHtml(targetEn, userStr) {
    const targetWords = targetEn.split(/\s+/).filter(Boolean);
    const userWords = String(userStr || '').toLowerCase().replace(/[^a-z0-9'\-\s]/g, ' ').split(/\s+/).filter(Boolean);
    const userSet = new Set(userWords);
    let hits = 0;
    const missed = [];

    const html = targetWords.map((w) => {
      const clean = w.replace(/^[^a-zA-Z0-9'-]+|[^a-zA-Z0-9'-]+$/g, '');
      const ok = !clean || userSet.has(clean.toLowerCase());
      if (ok) {
        hits += 1;
        return `<span class="diff-ok">${esc(w)}</span>`;
      }
      missed.push(clean);
      return `<span class="diff-miss tap-word" data-word="${esc(clean)}" title="点击收录进耳盲词本">${esc(w)}</span>`;
    }).join(' ');

    const acc = Math.round((hits / Math.max(1, targetWords.length)) * 100);
    return `
      <div class="dict-diff-box">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <b style="color:#1e293b;">精确词级比对结果：命中率 <span style="color:${acc >= 80 ? '#16a34a' : '#dc2626'};">${acc}%</span></b>
          <span style="font-size:14px;color:#64748b;">点击红色漏听词可直接加入耳盲本</span>
        </div>
        <div>${html}</div>
      </div>`;
  }

  /* ==================== Step 4: 影子跟读 (Shadowing Lab) ==================== */
  function renderShadowingPane(body, setObj) {
    const idx = App.state.activeLineIdx;
    const line = setObj.lines[idx] || setObj.lines[0];
    const res = App.state.shadowResult;
    const rec = App.state.shadowRecording;

    const phChips = (line.phonetics || []).map((p) =>
      `<span class="lib-tag ai" style="font-size:14px;">🟣 ${esc(p.type)}：${esc(p.phrase)}</span>`
    ).join('');

    body.innerHTML = `
      <div class="shadow-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <span class="lib-tag done" style="font-size:15px;">🎙️ 影子跟读 · 第 ${idx + 1} / ${setObj.lines.length} 句</span>
          <div style="display:flex;gap:8px;">${phChips || '<span class="lib-tag lvl">注意重读实词与自然停顿节奏</span>'}</div>
        </div>
        <div class="shadow-target-en">${buildAnnotatedEnHtml(line)}</div>
        <div style="font-size:16px;color:#475569;">${esc(line.zh)}</div>

        <div class="shadow-mic-stage">
          <button type="button" class="shadow-mic-btn ${rec ? 'recording' : ''}" id="btn-shadow-mic" title="点击开始/结束跟读录音">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>
          </button>
          <div style="flex:1;">
            <div style="font-size:19px;font-weight:700;color:#1e293b;" id="shadow-status-title">
              ${rec ? '🔴 正在聆听你的影子跟读... 说完后再次点击红色按钮评测' : '点击绿色麦克风，跟读上方原句（可先听 1 遍示范）'}
            </div>
            <div style="font-size:15px;color:#64748b;margin-top:4px;">
              接入 SenseVoice / 浏览器语音识别，自动评测实词完整度、语速与连读节奏
            </div>
          </div>
          <div class="shadow-bars" id="shadow-bars">
            ${Array.from({ length: 10 }, (_, i) => `<span class="shadow-bar" style="height:${12 + (i % 4) * 6}px;"></span>`).join('')}
          </div>
        </div>

        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <button type="button" class="lst-pill-btn primary" id="btn-shadow-demo" style="height:44px;">🔊 听原声示范</button>
          <button type="button" class="lst-pill-btn soft-blue" id="btn-shadow-slow" style="height:44px;">🐢 0.8x 慢速跟读</button>
          <button type="button" class="lst-pill-btn" id="btn-shadow-sim" style="height:44px;">✨ 无麦演练评估</button>
          <button type="button" class="lst-pill-btn" id="btn-shadow-next" style="height:44px;margin-left:auto;">下一句 →</button>
        </div>

        ${res ? `
          <div class="clinic-item" style="background:#ffffff;border:1.5px solid #86efac;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
              <b style="font-size:19px;color:#15803d;">跟读声学匹配度：${res.score} 分（${res.verdict}）</b>
              <span class="lib-tag done">实词覆盖 ${res.hitCount}/${res.totalWords}</span>
            </div>
            <div style="font-size:15.5px;color:#334155;margin-bottom:6px;"><b>识别转写：</b>“${esc(res.transcript)}”</div>
            <div style="font-size:15px;color:#475569;">💡 ${esc(res.tip)}</div>
          </div>` : ''}
      </div>`;
  }

  /* ==================== Step 5: 复盘归因面板 ==================== */
  function renderReviewPane(body, setObj) {
    const qs = setObj.questions || [];
    let correctCnt = 0;
    qs.forEach((q) => {
      if (isQuestionCorrect(q, App.state.answers[q.id])) correctCnt += 1;
    });
    const pct = qs.length ? Math.round((correctCnt / qs.length) * 100) : 100;
    const trapLines = setObj.lines.filter((l) => l.traps && l.traps.length);

    body.innerHTML = `
      <div class="dict-box" style="background:linear-gradient(135deg,#f6faff 0%,#fff9ed 100%);border-color:#dbeafe;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;">
          <div>
            <span class="lib-tag done" style="font-size:15px;">🏆 本篇五步精听复盘</span>
            <h3 style="margin:8px 0 4px;font-size:26px;color:#1e293b;">${esc(setObj.titleZh)}</h3>
            <div style="font-size:16px;color:#64748b;">考题正确率 <b>${correctCnt}/${qs.length} (${pct}%)</b> · 本篇含 ${trapLines.length} 处 DSE 高危陷阱</div>
          </div>
          <div style="text-align:center;background:#ffffff;padding:16px 26px;border-radius:20px;border:1.5px solid #bfdbfe;">
            <div style="font-size:34px;font-weight:800;color:#2563eb;">${pct}%</div>
            <div style="font-size:14px;color:#64748b;font-weight:600;">综合掌握度</div>
          </div>
        </div>

        <div class="clinic-item">
          <div style="font-weight:700;color:#be123c;margin-bottom:6px;">🔴 本篇必复盘 DSE 陷阱清单：</div>
          ${trapLines.length ? trapLines.map((l) => l.traps.map((t) =>
            `<div style="margin-bottom:5px;">• <b>「${esc(t.text)}」</b>：${esc(t.reason)}</div>`
          ).join('')).join('') : '<div>本篇以高速信息抓取与逻辑归纳为主，已记录至能力成长档案！</div>'}
        </div>

        <div class="clinic-item">
          <div style="font-weight:700;color:#1e293b;margin-bottom:8px;">⭐ 本篇核心耳盲词一键收录：</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${(setObj.vocab || []).map((v) =>
              `<button type="button" class="mini-icon-btn" data-add-vocab="${esc(v.word)}">+ ${esc(v.word)} (${esc(v.zh)})</button>`
            ).join('')}
          </div>
        </div>

        <div style="display:flex;gap:12px;flex-wrap:wrap;">
          <button type="button" class="lst-pill-btn primary" id="btn-rev-save-archive">💾 写入精听档案并更新雷达</button>
          <button type="button" class="lst-pill-btn soft-amber" id="btn-rev-to-report">📊 查看六维耳力雷达</button>
        </div>
      </div>`;
  }

  /* ==================== 右栏渲染：DSE 考题 / 速记本 / AI 诊所 ==================== */
  function isQuestionCorrect(q, userVal) {
    if (!userVal) return false;
    const u = String(userVal).trim().toLowerCase();
    if (q.type === 'mcq') return u === String(q.answer).trim().toLowerCase();
    const list = (q.accept && q.accept.length ? q.accept : [q.answer]).map((a) => String(a).trim().toLowerCase());
    return list.includes(u);
  }

  function renderStudioRight() {
    const body = $('studio-right-body');
    const setObj = App.state.currentSet;
    if (!body || !setObj) return;

    document.querySelectorAll('#studio-right-tabs .right-tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.rtab === App.state.rightTab);
    });

    if (App.state.rightTab === 'questions') {
      const qs = setObj.questions || [];
      let rightCnt = 0;
      qs.forEach((q) => { if (isQuestionCorrect(q, App.state.answers[q.id])) rightCnt += 1; });
      $('studio-right-meta').textContent = App.state.submitted
        ? `已批改：${rightCnt} / ${qs.length} 题正确`
        : `共 ${qs.length} 道 DSE 题型`;

      const qHtml = qs.map((q) => {
        const val = App.state.answers[q.id] || '';
        const ok = App.state.submitted ? isQuestionCorrect(q, val) : null;
        const cardCls = ok === true ? 'correct' : (ok === false ? 'wrong' : '');

        let inputHtml = '';
        if (q.type === 'mcq') {
          inputHtml = `<div class="q-opt-list">${(q.options || []).map((opt) => {
            const key = opt.trim().charAt(0).toUpperCase();
            let oCls = '';
            if (App.state.submitted) {
              if (key === String(q.answer).toUpperCase()) oCls = 'is-right';
              else if (key === String(val).toUpperCase()) oCls = 'is-wrong';
            } else if (key === String(val).toUpperCase()) {
              oCls = 'selected';
            }
            return `<button type="button" class="q-opt-btn ${oCls}" data-qid="${esc(q.id)}" data-opt="${esc(key)}">${esc(opt)}</button>`;
          }).join('')}</div>`;
        } else {
          inputHtml = `<input type="text" class="q-input" data-qid="${esc(q.id)}" value="${esc(val)}" placeholder="听录音后填入准确英文/数字...">`;
        }

        const expHtml = App.state.submitted ? `
          <div class="q-explain">
            <div><b>${ok ? '✅ 回答正确！' : `❌ 参考答案：${esc(q.answer)}`}</b></div>
            <div style="margin-top:4px;"><b>陷阱预警：</b>${esc(q.trapNote || '')}</div>
            <div style="margin-top:3px;"><b>精听解析：</b>${esc(q.explanation || '')}</div>
            <button type="button" class="q-jump-link" data-jump-line="${Number(q.lineIdx || 0)}">🔊 跳至原声第 ${Number(q.lineIdx || 0) + 1} 句精听核对 →</button>
          </div>` : '';

        return `<div class="q-card ${cardCls}"><div class="q-prompt">${esc(q.prompt)}</div>${inputHtml}${expHtml}</div>`;
      }).join('');

      body.innerHTML = qHtml + `
        <div style="display:flex;gap:10px;margin-top:6px;">
          <button type="button" class="lst-pill-btn primary" id="btn-submit-questions" style="flex:1;">${App.state.submitted ? '🔄 重新核对成绩' : '✓ 提交并自动批改'}</button>
          ${App.state.submitted ? `<button type="button" class="lst-pill-btn soft-amber" id="btn-goto-xray">🔬 去逐句 X-Ray 复盘</button>` : ''}
        </div>`;
      return;
    }

    if (App.state.rightTab === 'notes') {
      $('studio-right-meta').textContent = '速记自动保存 · 点符号一键输入';
      const savedNote = App.store.notesBySet[setObj.id] || '';
      const syms = (L.SHORTHAND_SYMBOLS || []).slice(0, 14);

      body.innerHTML = `
        <div class="shorthand-bar">
          ${syms.map((s) => `<button type="button" class="sym-btn" data-ins-sym="${esc(s.sym)}" title="${esc(s.meaning)} (${esc(s.zh)})">${esc(s.sym)}</button>`).join('')}
          <button type="button" class="sym-btn" id="btn-ins-anchor" style="background:#eff6ff;color:#2563eb;border-color:#93c5fd;">⏱ 插入句锚 [S${App.state.activeLineIdx + 1}]</button>
        </div>
        <textarea class="note-pad-area" id="studio-note-area" placeholder="边听边用 DSE 速记缩写记录实词、数字与改口（例如：★ Date ≠ 14 Mar → 21 Mar; fee $150 ext / $80 std）...">${esc(savedNote)}</textarea>
        <div class="clinic-item" style="background:#f8fbff;">
          <b>💡 DSE 考场速记口诀：</b>只写名词/动词/数字/反转符号（↑ ↓ → ≠ ★），听完后点击顶部「保存」即自动同步本机档案。
        </div>`;
      return;
    }

    if (App.state.rightTab === 'clinic') {
      const idx = App.state.activeLineIdx;
      const line = setObj.lines[idx] || setObj.lines[0];
      $('studio-right-meta').textContent = `正在诊听第 ${idx + 1} 句`;

      if (App.state.clinicLoading) {
        body.innerHTML = `
          <div class="clinic-box">
            <div style="font-size:19px;font-weight:700;color:#6d28d9;">🩺 AI 精听教练正在进行声学与陷阱诊断...</div>
            <div style="font-size:15.5px;color:#475569;">正在逐词比对原句连读音变、口音元音偏移及干扰信号词，请稍候 2–3 秒...</div>
          </div>`;
        return;
      }

      const res = App.state.clinicResult;
      if (!res) {
        body.innerHTML = `
          <div class="clinic-box">
            <div style="font-size:20px;font-weight:700;color:#1e293b;">🩺 AI「为什么这句听不懂」诊所</div>
            <div class="clinic-item"><b>当前选中句 (S${idx + 1})：</b>${esc(line.en)}</div>
            <div style="font-size:15.5px;color:#475569;line-height:1.55;">
              输入你听到的模糊拼写（或直接留空），AI 将从<b>连读弱读、口音偏移、生词盲区、反转陷阱</b>四个维度一针见血帮你找出听不清的根因！
            </div>
            <input type="text" class="q-input" id="clinic-user-input" value="${esc(App.state.dictFullInput)}" placeholder="可选：粘贴你听写错的片段，或直接点击诊断...">
            <button type="button" class="lst-pill-btn purple" id="btn-run-clinic">✨ 立即开始 AI 深度诊断</button>
          </div>`;
        return;
      }

      body.innerHTML = `
        <div class="clinic-box">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span class="clinic-cause-pill">🎯 根因定位：${esc(res.rootCauseTag || '语流音变与信息定位')}</span>
            <button type="button" class="mini-icon-btn" id="btn-clinic-retry">🔄 换句再诊</button>
          </div>
          <div class="clinic-item"><b>深度诊断：</b>${esc(res.diagnosis)}</div>
          ${Array.isArray(res.phoneticBreakdown) && res.phoneticBreakdown.length ? `
            <div class="clinic-item">
              <div style="font-weight:700;color:#6d28d9;margin-bottom:6px;">🟣 声学音变拆解：</div>
              ${res.phoneticBreakdown.map((p) => `<div style="margin-bottom:4px;">• <b>${esc(p.chunk)}</b> ${p.ipa ? `<span style="color:#2563eb;">${esc(p.ipa)}</span>` : ''} — ${esc(p.tip)}</div>`).join('')}
            </div>` : ''}
          ${res.trapAlert ? `<div class="clinic-item" style="background:#fff1f2;border-color:#fecdd3;"><b>🔴 考场陷阱点拨：</b>${esc(res.trapAlert)}</div>` : ''}
          <div class="clinic-item" style="background:#ecfdf5;border-color:#a7f3d0;"><b>🏋️ 立即可做的复训动作：</b>${esc(res.drillAdvice)}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="lst-pill-btn soft-blue" id="btn-clinic-play-slow" style="height:40px;font-size:15px;">🐢 0.75x 慢速重听这句</button>
          </div>
        </div>`;
    }
  }

  /* ==================== AI 听不懂诊所调用（在线真AI + 离线深度本地兜底） ==================== */
  async function runSentenceClinic(lineIdx, studentText) {
    const setObj = App.state.currentSet;
    if (!setObj) return;
    const idx = Math.max(0, Math.min(setObj.lines.length - 1, lineIdx));
    App.state.activeLineIdx = idx;
    App.state.rightTab = 'clinic';
    App.state.clinicLoading = true;
    App.state.clinicResult = null;
    renderStudioRight();

    const line = setObj.lines[idx];
    const voiceMeta = App.AudioEngine.resolveSpeakerVoice(line.speakerId);

    let aiRes = null;
    if (global.AiBridge && typeof global.AiBridge.callDseListening === 'function') {
      const resp = await global.AiBridge.callDseListening({
        action: 'diagnose_sentence',
        targetEn: line.en,
        targetZh: line.zh,
        studentInput: studentText || '',
        accent: voiceMeta.label,
        traps: (line.traps || []).map((t) => `${t.text}: ${t.reason}`),
        phonetics: (line.phonetics || []).map((p) => `${p.phrase} (${p.type}): ${p.note}`)
      });
      if (resp && resp.ok && resp.diagnosis) aiRes = resp;
    }

    if (!aiRes) {
      // 离线/兜底智能声学诊治（严格基于当前句真实音变、陷阱与关键词生成）
      const hasTrap = line.traps && line.traps.length > 0;
      const hasPh = line.phonetics && line.phonetics.length > 0;
      aiRes = {
        rootCauseTag: hasTrap ? '干扰改口误导 + 音变盲区' : (hasPh ? '连读弱读音变盲区' : '高频实词与语速压迫'),
        diagnosis: hasTrap
          ? `本句在 ${voiceMeta.label} 语流中埋入了 DSE 经典陷阱「${line.traps[0].text}」，说话人快速转折容易让你停留在旧信息上而漏听后半句核心答案。`
          : `本句信息密度较高，在 ${voiceMeta.label} 自然语速下功能词弱读极快，建议紧盯实词「${(line.dictationKeys || []).slice(0, 3).join(' / ')}」的声学重音。`,
        phoneticBreakdown: hasPh
          ? line.phonetics.map((p) => ({ chunk: p.phrase, ipa: p.type, tip: p.note }))
          : [{ chunk: (line.chunks && line.chunks[0]) || line.en.slice(0, 28), ipa: voiceMeta.label, tip: '注意意群停顿与句尾降调，先抓主谓宾实词再补介词细节。' }],
        trapAlert: hasTrap ? line.traps[0].reason : `留意本句路标词「${(line.signposts || ['核心实词']).join(' / ')}」，听到它们立刻提笔速记后续信息。`,
        drillAdvice: '建议开启单句循环，先用 0.75x 慢速跟读 2 遍，再切回 1.0x 盲听复测，彻底打通耳脑映射！'
      };
    }

    App.state.clinicLoading = false;
    App.state.clinicResult = aiRes;
    renderStudioRight();
  }

  /* ==================== 影子跟读录音与评分 ==================== */
  let activeShadowRec = null;
  let shadowWaveTimer = null;

  function evaluateShadowText(targetEn, spokenText) {
    const tWords = targetEn.toLowerCase().replace(/[^a-z0-9'\s]/g, ' ').split(/\s+/).filter((w) => w.length > 1);
    const sWords = new Set(String(spokenText || '').toLowerCase().replace(/[^a-z0-9'\s]/g, ' ').split(/\s+/).filter(Boolean));
    let hit = 0;
    tWords.forEach((w) => { if (sWords.has(w)) hit += 1; });
    const ratio = tWords.length ? hit / tWords.length : 0;
    const score = Math.max(35, Math.min(98, Math.round(ratio * 100)));
    const verdict = score >= 85 ? '优秀 · 接近考场 5* 韵律' : (score >= 68 ? '良好 · 实词较稳' : '待加强 · 建议慢速复读');
    const tip = score >= 85
      ? '实词饱满、连读顺畅！可以尝试提速至 1.15x 挑战极速影子跟读。'
      : '部分弱读与尾音未能清晰吐出，建议先点「0.8x 慢速跟读」模仿重音节奏再试一遍。';
    return { score, verdict, hitCount: hit, totalWords: tWords.length, transcript: spokenText, tip };
  }

  async function toggleShadowMic() {
    const setObj = App.state.currentSet;
    if (!setObj) return;
    const line = setObj.lines[App.state.activeLineIdx] || setObj.lines[0];

    if (App.state.shadowRecording) {
      App.state.shadowRecording = false;
      clearInterval(shadowWaveTimer);
      if (activeShadowRec && typeof activeShadowRec.stop === 'function') {
        try { await activeShadowRec.stop({ commit: true }); } catch (e) {}
        activeShadowRec = null;
      }
      renderStudioLeft();
      return;
    }

    App.AudioEngine.stopPlayback();
    if (!global.AiBridge || typeof global.AiBridge.createRecorder !== 'function') {
      App.showToast('当前环境未检测到麦克风组件，已自动启用演练模式');
      App.state.shadowResult = evaluateShadowText(line.en, line.en.split(' ').slice(0, -1).join(' '));
      App.bumpRadar('phonetics', 2);
      renderStudioLeft();
      return;
    }

    App.state.shadowRecording = true;
    App.state.shadowResult = null;
    renderStudioLeft();

    shadowWaveTimer = setInterval(() => {
      document.querySelectorAll('#shadow-bars .shadow-bar').forEach((bar) => {
        bar.style.height = (10 + Math.floor(Math.random() * 34)) + 'px';
      });
    }, 110);

    activeShadowRec = global.AiBridge.createRecorder({
      continuous: true,
      waitForVoice: false,
      silenceMs: 0,
      maxWaitMs: 60000,
      maxSpeechMs: 60000,
      lang: 'en-US',
      onResult: (txt) => {
        clearInterval(shadowWaveTimer);
        App.state.shadowRecording = false;
        activeShadowRec = null;
        const cleanTxt = String(txt || '').trim();
        if (cleanTxt) {
          App.state.shadowResult = evaluateShadowText(line.en, cleanTxt);
          App.bumpRadar('phonetics', App.state.shadowResult.score >= 75 ? 3 : 1);
          App.showToast(`跟读评测完成：${App.state.shadowResult.score} 分`);
        } else {
          App.showToast('未检测到清晰英文人声，可尝试「无麦演练评估」');
        }
        renderStudioLeft();
      },
      onError: () => {
        clearInterval(shadowWaveTimer);
        App.state.shadowRecording = false;
        activeShadowRec = null;
        App.showToast('麦克风授权受限，可使用「无麦演练评估」体验完整打分');
        renderStudioLeft();
      }
    });
    if (activeShadowRec && typeof activeShadowRec.start === 'function') {
      activeShadowRec.start().catch(() => {
        clearInterval(shadowWaveTimer);
        App.state.shadowRecording = false;
        renderStudioLeft();
      });
    }
  }

  /* ==================== 点词查词悬浮卡 ==================== */
  function openWordPopover(word, anchorEl) {
    const pop = $('word-popover');
    if (!pop || !word) return;
    const clean = String(word).replace(/[^a-zA-Z'-]/g, '');
    if (!clean) return;

    const map = getWordMap();
    const info = map[clean.toLowerCase()] || {
      word: clean,
      ipa: '点击下方听英/美原音',
      pos: 'DSE 语境实词',
      zh: '建议结合当前句中英文对照精听记忆',
      confuse: '注意辨听词尾复数/时态与重音位置',
      collocation: '点击加入「耳盲词本」强化听辨'
    };

    $('wp-word').textContent = info.word || clean;
    $('wp-ipa').textContent = info.ipa || '';
    $('wp-zh').textContent = `${info.pos ? info.pos + ' ' : ''}${info.zh || ''}`;
    $('wp-confuse').textContent = `⚠️ 易混/听辨提示：${info.confuse || '注意连读与弱读'}`;
    $('wp-colloc').textContent = `📌 DSE 搭配：${info.collocation || clean}`;

    const isSaved = App.store.earBlindWords.includes(clean.toLowerCase());
    const addBtn = $('wp-add-blind');
    addBtn.textContent = isSaved ? '✓ 已在耳盲本' : '⭐ 加入耳盲本';
    addBtn.dataset.word = clean;
    $('wp-speak-uk').dataset.word = clean;
    $('wp-speak-us').dataset.word = clean;

    const screenRect = $('tablet-screen').getBoundingClientRect();
    const elRect = anchorEl.getBoundingClientRect();
    const scale = screenRect.width / 2000 || 1;
    let left = (elRect.left - screenRect.left) / scale;
    let top = (elRect.bottom - screenRect.top) / scale + 10;
    if (left + 400 > 1960) left = 1960 - 400;
    if (top + 240 > 1160) top = Math.max(80, top - 280);

    pop.style.left = Math.max(30, left) + 'px';
    pop.style.top = Math.max(80, top) + 'px';
    pop.classList.add('open');
  }

  /* ==================== 播放当前句/连播 ==================== */
  function playFromLine(idx, singleOnly = false, overrideRate = null) {
    const setObj = App.state.currentSet;
    if (!setObj) return;
    App.state.activeLineIdx = Math.max(0, Math.min(setObj.lines.length - 1, idx));
    App.AudioEngine.playLineSequence(setObj, App.state.activeLineIdx, {
      singleOnly,
      useStudioLoop: !singleOnly,
      rate: overrideRate || App.state.playbackRate,
      onLineChange: (newIdx) => {
        App.state.activeLineIdx = newIdx;
        updateWaveMeta();
        if (App.state.studioStep === 'blind' || App.state.studioStep === 'intensive') {
          document.querySelectorAll('#studio-left-body .line-card').forEach((card) => {
            const cIdx = Number(card.dataset.lineIdx);
            card.classList.toggle('active', cIdx === newIdx);
            if (cIdx === newIdx) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          });
        }
      },
      onFinishAll: () => {
        App.showToast('本篇音频已播放完毕，可提交答题或切入逐句精听！');
      }
    });
  }

  /* ==================== 事件绑定 ==================== */
  function bindStudioEvents() {
    $('btn-studio-back').addEventListener('click', () => {
      App.AudioEngine.stopPlayback();
      $('word-popover').classList.remove('open');
      App.switchView('library');
    });

    $('btn-studio-chime').addEventListener('click', () => {
      App.AudioEngine.playExamChime();
      App.showToast('🔔 已播放 HKDSE 考场听题准备提示音');
    });

    // 五步切换
    $('studio-steps-bar').addEventListener('click', (e) => {
      const tab = e.target.closest('.studio-step-tab');
      if (!tab) return;
      App.state.studioStep = tab.dataset.step;
      if (tab.dataset.step === 'intensive' && App.state.subtitleMode === 'blind') {
        App.state.subtitleMode = 'bi';
        App.state.xrayOn = true;
      }
      renderStudioAll();
    });

    $('btn-studio-next-step').addEventListener('click', () => {
      const cur = STEP_META.find((m) => m.key === App.state.studioStep);
      if (!cur || cur.nextKey === 'done') {
        if (App.state.currentSet) {
          App.recordHistory({
            setId: App.state.currentSet.id,
            title: App.state.currentSet.titleZh,
            part: App.state.currentSet.part || 'Part A',
            scoreText: '完成五步科学精听闭环'
          });
        }
        App.AudioEngine.stopPlayback();
        App.switchView('library');
        App.showToast('🎉 本篇五步精听已归档！');
        return;
      }
      App.state.studioStep = cur.nextKey;
      if (cur.nextKey === 'intensive') {
        App.state.subtitleMode = 'bi';
        App.state.xrayOn = true;
      }
      renderStudioAll();
    });

    // 字幕与透视工具
    $('subtitle-mode-seg').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-sub]');
      if (!btn) return;
      App.state.subtitleMode = btn.dataset.sub;
      renderStudioAll();
    });
    $('btn-xray-toggle').addEventListener('click', () => {
      App.state.xrayOn = !App.state.xrayOn;
      if (App.state.xrayOn && App.state.subtitleMode === 'blind') App.state.subtitleMode = 'en';
      renderStudioAll();
    });
    $('btn-chunk-toggle').addEventListener('click', () => {
      App.state.chunksOn = !App.state.chunksOn;
      renderStudioAll();
    });

    // 动态波形点击定位
    $('wave-canvas-wrap').addEventListener('click', (e) => {
      const setObj = App.state.currentSet;
      if (!setObj || !setObj.lines.length) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(0.999, (e.clientX - rect.left) / rect.width));
      const targetIdx = Math.floor(ratio * setObj.lines.length);
      playFromLine(targetIdx, false);
    });

    // 底部声学控制条
    $('btn-play-toggle').addEventListener('click', () => {
      if (App.state.isPlaying) {
        App.AudioEngine.stopPlayback();
      } else {
        playFromLine(App.state.activeLineIdx, false);
      }
    });
    $('btn-prev-line').addEventListener('click', () => {
      const idx = Math.max(0, App.state.activeLineIdx - 1);
      App.state.dictChecked = false;
      App.state.dictFullInput = '';
      App.state.shadowResult = null;
      playFromLine(idx, App.state.studioStep === 'dictation' || App.state.studioStep === 'shadowing');
      renderStudioAll();
    });
    $('btn-next-line').addEventListener('click', () => {
      const setObj = App.state.currentSet;
      if (!setObj) return;
      const idx = Math.min(setObj.lines.length - 1, App.state.activeLineIdx + 1);
      App.state.dictChecked = false;
      App.state.dictFullInput = '';
      App.state.shadowResult = null;
      playFromLine(idx, App.state.studioStep === 'dictation' || App.state.studioStep === 'shadowing');
      renderStudioAll();
    });
    $('btn-replay-line').addEventListener('click', () => {
      playFromLine(App.state.activeLineIdx, true);
    });
    $('btn-loop-line').addEventListener('click', () => {
      App.state.loopLine = !App.state.loopLine;
      if (App.state.loopLine) App.state.abRange = null;
      syncPlayButtonUi();
      App.showToast(App.state.loopLine ? '已开启单句无限循环磨耳朵' : '已关闭单句循环');
    });
    $('btn-ab-loop').addEventListener('click', () => {
      const cur = App.state.activeLineIdx;
      if (App.state.abRange) {
        App.state.abRange = null;
        App.state.abPendingStart = null;
        App.showToast('已取消 A-B 区间复读');
      } else if (App.state.abPendingStart === null) {
        App.state.abPendingStart = cur;
        App.showToast(`已锁定起点 A（第 ${cur + 1} 句），切到终点句后再点一次锁定 B`);
      } else {
        const s = Math.min(App.state.abPendingStart, cur);
        const en = Math.max(App.state.abPendingStart, cur);
        App.state.abRange = { start: s, end: en };
        App.state.abPendingStart = null;
        App.state.loopLine = false;
        App.showToast(`已锁定 A-B 复读区间：第 ${s + 1} ~ ${en + 1} 句`);
        playFromLine(s, false);
      }
      syncPlayButtonUi();
      App.AudioEngine.renderWaveform();
    });

    $('select-speed').addEventListener('change', (e) => {
      App.state.playbackRate = Number(e.target.value) || 1.0;
      App.showToast(`播放倍速已切换为 ${App.state.playbackRate.toFixed(2)}x`);
    });
    $('select-accent').addEventListener('change', (e) => {
      App.state.accentMode = e.target.value;
      updateWaveMeta();
      renderStudioLeft();
      App.showToast(`全篇口音已切换为：${e.target.options[e.target.selectedIndex].text}`);
    });
    $('btn-fm-noise').addEventListener('click', () => {
      App.AudioEngine.setFmNoise(!App.state.fmNoiseOn);
      syncPlayButtonUi();
      App.showToast(App.state.fmNoiseOn ? '📻 已开启考场收音机 FM 真实底噪' : '已切换为纯净高保真声学');
    });

    // 左栏事件代理
    $('studio-left-body').addEventListener('click', (e) => {
      const setObj = App.state.currentSet;
      if (!setObj) return;

      if (e.target.id === 'btn-blind-play-from-start') {
        playFromLine(0, false);
        return;
      }
      if (e.target.id === 'btn-auto-xray') {
        App.state.xrayOn = !App.state.xrayOn;
        renderStudioAll();
        return;
      }

      // 点击意群单独朗读
      const chunkEl = e.target.closest('.chunk-pill');
      if (chunkEl) {
        const vm = App.AudioEngine.resolveSpeakerVoice(chunkEl.dataset.spk);
        App.AudioEngine.speakSingle({ text: chunkEl.dataset.chunk, voice: vm.voice, lang: vm.lang, rate: 0.9 });
        return;
      }

      // 句子右上角快捷按钮
      const actBtn = e.target.closest('[data-act]');
      if (actBtn) {
        const idx = Number(actBtn.dataset.idx);
        if (actBtn.dataset.act === 'play-one') playFromLine(idx, true);
        if (actBtn.dataset.act === 'slow-one') playFromLine(idx, true, 0.75);
        if (actBtn.dataset.act === 'clinic-one') runSentenceClinic(idx, '');
        return;
      }

      // 点词查词
      const wordEl = e.target.closest('.tap-word');
      if (wordEl && App.state.subtitleMode !== 'blind') {
        openWordPopover(wordEl.dataset.word, wordEl);
        return;
      }

      // 点击句子卡选中
      const card = e.target.closest('.line-card');
      if (card) {
        const idx = Number(card.dataset.lineIdx);
        App.state.activeLineIdx = idx;
        updateWaveMeta();
        document.querySelectorAll('#studio-left-body .line-card').forEach((c) => {
          c.classList.toggle('active', Number(c.dataset.lineIdx) === idx);
        });
        return;
      }

      // Step 3 听写交互
      const dModeBtn = e.target.closest('#dict-mode-seg button');
      if (dModeBtn) {
        App.state.dictMode = dModeBtn.dataset.dmode;
        App.state.dictChecked = false;
        renderStudioLeft();
        return;
      }
      if (e.target.id === 'btn-dict-play') { playFromLine(App.state.activeLineIdx, true); return; }
      if (e.target.id === 'btn-dict-slow') { playFromLine(App.state.activeLineIdx, true, 0.75); return; }
      if (e.target.id === 'btn-dict-check') {
        App.state.dictChecked = true;
        App.bumpRadar('shorthand', 2);
        renderStudioLeft();
        App.showToast('已完成拼写与词级比对！');
        return;
      }
      if (e.target.id === 'btn-dict-ai-clinic') {
        runSentenceClinic(App.state.activeLineIdx, App.state.dictFullInput);
        return;
      }
      if (e.target.id === 'btn-dict-next') {
        const nextIdx = (App.state.activeLineIdx + 1) % setObj.lines.length;
        App.state.activeLineIdx = nextIdx;
        App.state.dictChecked = false;
        App.state.dictFullInput = '';
        updateWaveMeta();
        renderStudioLeft();
        playFromLine(nextIdx, true);
        return;
      }

      // Step 4 影子跟读交互
      if (e.target.closest('#btn-shadow-mic')) { toggleShadowMic(); return; }
      if (e.target.id === 'btn-shadow-demo') { playFromLine(App.state.activeLineIdx, true, 1.0); return; }
      if (e.target.id === 'btn-shadow-slow') { playFromLine(App.state.activeLineIdx, true, 0.8); return; }
      if (e.target.id === 'btn-shadow-sim') {
        const line = setObj.lines[App.state.activeLineIdx];
        const sample = line.en.split(' ').slice(0, Math.max(4, line.en.split(' ').length - 2)).join(' ');
        App.state.shadowResult = evaluateShadowText(line.en, sample);
        App.bumpRadar('phonetics', 2);
        renderStudioLeft();
        return;
      }
      if (e.target.id === 'btn-shadow-next') {
        const nextIdx = (App.state.activeLineIdx + 1) % setObj.lines.length;
        App.state.activeLineIdx = nextIdx;
        App.state.shadowResult = null;
        updateWaveMeta();
        renderStudioLeft();
        return;
      }

      // Step 5 复盘交互
      const addVocabBtn = e.target.closest('[data-add-vocab]');
      if (addVocabBtn) {
        const w = addVocabBtn.dataset.addVocab;
        const added = App.addEarBlindWord(w);
        App.showToast(added ? `⭐ 已收录「${w}」到耳盲词库` : `「${w}」已在耳盲词库中`);
        return;
      }
      if (e.target.id === 'btn-rev-save-archive') {
        const qs = setObj.questions || [];
        let okCnt = 0;
        qs.forEach((q) => { if (isQuestionCorrect(q, App.state.answers[q.id])) okCnt += 1; });
        App.recordHistory({
          setId: setObj.id,
          title: setObj.titleZh,
          part: setObj.part || 'Part A',
          scoreText: `答题 ${okCnt}/${qs.length} · 完成五步精听`
        });
        App.bumpRadar('retrieval', 3);
        App.bumpRadar('antiTrap', 3);
        App.store.trapsDefused += setObj.lines.filter((l) => l.traps && l.traps.length).length;
        App.saveStore();
        App.showToast('✅ 已保存精听档案并更新六维耳力雷达！');
        return;
      }
      if (e.target.id === 'btn-rev-to-report') {
        App.AudioEngine.stopPlayback();
        App.openReportView();
      }
    });

    // 左栏听写输入同步
    $('studio-left-body').addEventListener('input', (e) => {
      if (e.target.classList.contains('dict-blank-input')) {
        App.state.dictClozeInputs[e.target.dataset.bid] = e.target.value;
      } else if (e.target.id === 'dict-full-textarea') {
        App.state.dictFullInput = e.target.value;
      }
    });

    // 右栏标签切换
    $('studio-right-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.right-tab-btn');
      if (!btn) return;
      App.state.rightTab = btn.dataset.rtab;
      renderStudioRight();
    });

    // 右栏事件代理
    $('studio-right-body').addEventListener('click', (e) => {
      const optBtn = e.target.closest('.q-opt-btn');
      if (optBtn) {
        App.state.answers[optBtn.dataset.qid] = optBtn.dataset.opt;
        renderStudioRight();
        return;
      }
      if (e.target.id === 'btn-submit-questions') {
        App.state.submitted = true;
        const setObj = App.state.currentSet;
        let ok = 0;
        (setObj.questions || []).forEach((q) => { if (isQuestionCorrect(q, App.state.answers[q.id])) ok += 1; });
        const total = (setObj.questions || []).length;
        App.bumpRadar('retrieval', ok >= Math.ceil(total * 0.7) ? 3 : 1);
        App.bumpRadar('antiTrap', ok >= Math.ceil(total * 0.7) ? 3 : 1);
        App.recordHistory({
          setId: setObj.id,
          title: setObj.titleZh,
          part: setObj.part || 'Part A',
          scoreText: `DSE 考题 ${ok}/${total} 题正确`
        });
        renderStudioRight();
        App.showToast(`批改完成：${ok}/${total} 题正确！可点击解析回跳原声`);
        return;
      }
      if (e.target.id === 'btn-goto-xray') {
        App.state.studioStep = 'intensive';
        App.state.subtitleMode = 'bi';
        App.state.xrayOn = true;
        renderStudioAll();
        return;
      }
      const jumpBtn = e.target.closest('[data-jump-line]');
      if (jumpBtn) {
        const lIdx = Number(jumpBtn.dataset.jumpLine);
        App.state.studioStep = 'intensive';
        App.state.subtitleMode = 'bi';
        App.state.xrayOn = true;
        renderStudioAll();
        playFromLine(lIdx, true);
        return;
      }
      const symBtn = e.target.closest('[data-ins-sym]');
      if (symBtn) {
        const ta = $('studio-note-area');
        if (ta) {
          ta.value += (ta.value && !ta.value.endsWith(' ') ? ' ' : '') + symBtn.dataset.insSym + ' ';
          App.store.notesBySet[App.state.currentSet.id] = ta.value;
          App.saveStore();
          ta.focus();
        }
        return;
      }
      if (e.target.id === 'btn-ins-anchor') {
        const ta = $('studio-note-area');
        if (ta) {
          ta.value += `\n[S${App.state.activeLineIdx + 1}] `;
          App.store.notesBySet[App.state.currentSet.id] = ta.value;
          App.saveStore();
          ta.focus();
        }
        return;
      }
      if (e.target.id === 'btn-run-clinic') {
        const inp = $('clinic-user-input');
        runSentenceClinic(App.state.activeLineIdx, inp ? inp.value : '');
        return;
      }
      if (e.target.id === 'btn-clinic-retry') {
        App.state.clinicResult = null;
        renderStudioRight();
        return;
      }
      if (e.target.id === 'btn-clinic-play-slow') {
        playFromLine(App.state.activeLineIdx, true, 0.75);
      }
    });

    $('studio-right-body').addEventListener('input', (e) => {
      if (e.target.classList.contains('q-input') && e.target.dataset.qid) {
        App.state.answers[e.target.dataset.qid] = e.target.value;
      } else if (e.target.id === 'studio-note-area' && App.state.currentSet) {
        App.store.notesBySet[App.state.currentSet.id] = e.target.value;
        App.saveStore();
      }
    });

    // 点词悬浮卡按钮
    $('wp-close').addEventListener('click', () => $('word-popover').classList.remove('open'));
    $('wp-speak-uk').addEventListener('click', (e) => {
      App.AudioEngine.speakSingle({ text: e.currentTarget.dataset.word, voice: 'en-GB-SoniaNeural', lang: 'en-GB', rate: 0.92 });
    });
    $('wp-speak-us').addEventListener('click', (e) => {
      App.AudioEngine.speakSingle({ text: e.currentTarget.dataset.word, voice: 'en-US-JennyNeural', lang: 'en-US', rate: 0.92 });
    });
    $('wp-add-blind').addEventListener('click', (e) => {
      const w = e.currentTarget.dataset.word;
      const added = App.addEarBlindWord(w);
      e.currentTarget.textContent = '✓ 已在耳盲本';
      App.showToast(added ? `⭐ 已将「${w}」加入耳盲词本` : `「${w}」已在耳盲词本中`);
    });

    // 全局精听快捷键（不在输入框聚焦时触发）
    document.addEventListener('keydown', (e) => {
      if (App.state.view !== 'studio') return;
      const tag = (e.target && e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.code === 'Space') {
        e.preventDefault();
        $('btn-play-toggle').click();
      } else if (e.key === '[') {
        $('btn-prev-line').click();
      } else if (e.key === ']') {
        $('btn-next-line').click();
      } else if (e.key.toLowerCase() === 'r') {
        $('btn-replay-line').click();
      } else if (e.key.toLowerCase() === 'l') {
        $('btn-loop-line').click();
      }
    });
  }

  App.openStudioWithSet = openStudioWithSet;
  App.bindStudioEvents = bindStudioEvents;
})(window);
