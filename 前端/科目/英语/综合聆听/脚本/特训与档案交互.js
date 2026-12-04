/**
 * HKDSE 综合聆听 — 五大微课特训营 / 耳盲词库 & 听辨闪卡 / 六维耳力雷达 / AI 定制命题工坊
 */
(function (global) {
  'use strict';

  const App = (global.DseListenApp = global.DseListenApp || {});
  const L = (global.DseListenData = global.DseListenData || {});
  const $ = (id) => App.$(id);
  const esc = (s) => App.esc(s);

  /* ==================== A. 五大微课特训营 (#view-drills) ==================== */
  function openDrillsView(drillKey) {
    App.AudioEngine.stopPlayback();
    App.state.activeDrill = drillKey || 'blitz';
    App.switchView('drills');
    renderDrillsView();
  }

  function renderDrillsView() {
    $('drills-streak-pill').textContent = `🔥 今日特训得分：${App.store.drillScore || 0} 分`;
    document.querySelectorAll('#drills-nav-row .drill-nav-card').forEach((card) => {
      card.classList.toggle('active', card.dataset.drill === App.state.activeDrill);
    });

    const body = $('drill-stage-body');
    const mode = App.state.activeDrill;

    if (mode === 'blitz') {
      const list = L.BLITZ_ITEMS || [];
      const item = list[App.state.blitzIdx % list.length];
      body.innerHTML = `
        <div class="blitz-stage-card">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span class="lib-tag pa" style="font-size:15px;">⚡ ${esc(item.tag)} · 第 ${(App.state.blitzIdx % list.length) + 1} / ${list.length} 题</span>
            <button type="button" class="lst-pill-btn primary" id="btn-blitz-play" style="height:44px;">🔊 播放考场播报</button>
          </div>
          <div style="font-size:26px;font-weight:700;color:#1e293b;">${esc(item.prompt)}</div>
          <div class="blitz-input-row">
            <input type="text" class="blitz-input" id="blitz-answer-input" placeholder="听清后立即键入数字/日期/拼写..." autocomplete="off">
            <button type="button" class="lst-pill-btn warm" id="btn-blitz-check" style="height:56px;padding:0 28px;font-size:19px;">✓ 核对</button>
            <button type="button" class="lst-pill-btn" id="btn-blitz-next" style="height:56px;">下一题 →</button>
          </div>
          <div id="blitz-feedback"></div>
        </div>`;
      return;
    }

    if (mode === 'traps') {
      const list = L.TRAP_DEFUSER_ITEMS || [];
      const item = list[App.state.trapIdx % list.length];
      const picked = App.state.trapPicked;
      body.innerHTML = `
        <div class="blitz-stage-card" style="background:linear-gradient(135deg,#fff5f7 0%,#f5f8ff 100%);border-color:#fecdd3;">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
            <span class="lib-tag" style="background:#fee2e2;color:#b91c1c;font-size:15px;">💣 ${esc(item.trapType)} · 第 ${(App.state.trapIdx % list.length) + 1}/${list.length} 弹</span>
            <div style="display:flex;gap:10px;">
              <button type="button" class="lst-pill-btn warm" id="btn-trap-play" style="height:44px;">🔊 播放高危录音</button>
              <button type="button" class="lst-pill-btn soft-blue" id="btn-trap-slow" style="height:44px;">🐢 0.8x 慢听</button>
            </div>
          </div>
          <div style="font-size:24px;font-weight:700;color:#1e293b;">${esc(item.question)}</div>
          <div class="q-opt-list">
            ${item.options.map((opt, idx) => {
              let cls = '';
              if (picked !== null) {
                if (idx === item.answerIdx) cls = 'is-right';
                else if (idx === picked) cls = 'is-wrong';
              }
              return `<button type="button" class="q-opt-btn ${cls}" data-trapopt="${idx}" style="font-size:19px;padding:15px 18px;">${String.fromCharCode(65 + idx)}. ${esc(opt)}</button>`;
            }).join('')}
          </div>
          ${picked !== null ? `
            <div class="clinic-item" style="background:#ffffff;border:1.5px solid ${picked === item.answerIdx ? '#86efac' : '#fda4af'};">
              <div style="font-size:18px;font-weight:700;color:${picked === item.answerIdx ? '#15803d' : '#be123c'};">
                ${picked === item.answerIdx ? '🎯 拆弹成功！精准避开干扰项 +10 分' : '💥 踩中 DSE 陷阱！看看你为什么被误导：'}
              </div>
              <div style="margin-top:6px;"><b>原句文本：</b>${esc(item.audioText)}</div>
              <div style="margin-top:4px;"><b>关键路标词：</b><span class="lib-tag pa">${esc(item.signalWord)}</span> · <b>诱饵词：</b><span class="lib-tag" style="background:#fee2e2;color:#b91c1c;">${esc(item.trapText)}</span></div>
              <div style="margin-top:4px;"><b>拆解解析：</b>${esc(item.explain)}</div>
              <button type="button" class="lst-pill-btn primary" id="btn-trap-next" style="height:42px;margin-top:10px;">下一颗陷阱弹 →</button>
            </div>` : ''}
        </div>`;
      return;
    }

    if (mode === 'phonetics') {
      const list = L.PHONETICS_LESSONS || [];
      body.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <div style="font-size:21px;font-weight:700;">🔊 HKDSE 高频 8 大语流音变声学对照实验室（先听慢速逐词，再听母语快读！）</div>
        </div>
        <div class="phonetics-grid">
          ${list.map((p, idx) => `
            <div class="phonetic-card">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <span class="lib-tag ai">${esc(p.category)}</span>
                <div style="display:flex;gap:8px;">
                  <button type="button" class="mini-icon-btn" data-phplay="${idx}" data-rate="0.7">🐢 0.7x 逐词</button>
                  <button type="button" class="mini-icon-btn" data-phplay="${idx}" data-rate="1.15" style="background:#ede9fe;color:#6d28d9;border-color:#c4b5fd;">⚡ 1.15x 连读</button>
                </div>
              </div>
              <div style="font-size:24px;font-weight:800;color:#1e293b;">“${esc(p.phrase)}”</div>
              <div class="ipa-compare">
                <span class="ipa-pill slow">书面慢读 ${esc(p.ipaSlow)}</span>
                <span>→</span>
                <span class="ipa-pill fast">考场真音 ${esc(p.ipaFast)}</span>
              </div>
              <div style="font-size:16.5px;color:#334155;"><b>例句：</b>${esc(p.example)}<br><span style="color:#64748b;font-size:15px;">${esc(p.zh)}</span></div>
              <div style="font-size:14.5px;color:#6d28d9;background:#ffffff;padding:8px 12px;border-radius:10px;">💡 ${esc(p.whyHard)}</div>
            </div>`).join('')}
        </div>`;
      return;
    }

    if (mode === 'accents') {
      const list = L.ACCENT_GYM_SENTENCES || [];
      const curIdx = App.state.accentSentenceIdx % list.length;
      const item = list[curIdx];
      const accents = [
        { code: 'hk', flag: '🇭🇰', name: '香港英语 (HK)', voice: 'en-HK-YanNeural', lang: 'en-HK', note: '音节分明、香港本地考场高频' },
        { code: 'uk', flag: '🇬🇧', name: '伦敦英音 (UK)', voice: 'en-GB-RyanNeural', lang: 'en-GB', note: '不卷舌 r、长元音浑厚、考官主力' },
        { code: 'au', flag: '🇦🇺', name: '悉尼澳音 (AU)', voice: 'en-AU-NatashaNeural', lang: 'en-AU', note: '双元音偏移明显（today/mate），极易失分' },
        { code: 'us', flag: '🇺🇸', name: '标准美音 (US)', voice: 'en-US-GuyNeural', lang: 'en-US', note: '卷舌 r + 闪音 t (water/data)' }
      ];
      body.innerHTML = `
        <div class="blitz-stage-card">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
            <span class="lib-tag pa" style="font-size:15px;">🌏 ${esc(item.title)} (${curIdx + 1}/${list.length})</span>
            <div style="display:flex;gap:10px;">
              <button type="button" class="lst-pill-btn purple" id="btn-accent-tour" style="height:42px;">🔄 一键四国口音轮播对比</button>
              <button type="button" class="lst-pill-btn" id="btn-accent-next" style="height:42px;">换一句考句 →</button>
            </div>
          </div>
          <div style="font-size:24px;font-weight:700;color:#1e293b;line-height:1.5;background:#ffffff;padding:18px 22px;border-radius:18px;border:1px solid #dbeafe;">
            ${esc(item.en)}
            <div style="font-size:16px;font-weight:500;color:#64748b;margin-top:6px;">${esc(item.zh)}</div>
          </div>
          <div class="accent-grid">
            ${accents.map((a) => `
              <div class="accent-play-tile ${App.state.accentPlayingCode === a.code ? 'playing' : ''}" data-accode="${a.code}" data-acvoice="${a.voice}" data-aclang="${a.lang}">
                <div style="font-size:32px;">${a.flag}</div>
                <div style="font-size:19px;font-weight:800;margin-top:6px;">${a.name}</div>
                <div style="font-size:13.5px;opacity:.85;margin-top:5px;">${a.note}</div>
                <div style="margin-top:10px;font-weight:700;">▶ 点击试听</div>
              </div>`).join('')}
          </div>
          <div class="clinic-item"><b>👂 听辨对比焦点：</b>${esc(item.focusNote)}</div>
        </div>`;
      return;
    }

    if (mode === 'shorthand') {
      const syms = L.SHORTHAND_SYMBOLS || [];
      const challenges = L.SHORTHAND_CHALLENGES || [];
      const ch = challenges[App.state.shorthandIdx % challenges.length];
      body.innerHTML = `
        <div style="font-size:20px;font-weight:700;color:#1e293b;">✍️ HKDSE 考场官方高频 20 大速记符号密码本</div>
        <div class="shorthand-grid">
          ${syms.map((s) => `
            <div class="shorthand-tile">
              <span class="shorthand-sym">${esc(s.sym)}</span>
              <div>
                <div style="font-size:15px;font-weight:700;color:#1e293b;">${esc(s.zh)}</div>
                <div style="font-size:12.5px;color:#64748b;">${esc(s.meaning)}</div>
              </div>
            </div>`).join('')}
        </div>
        <div class="blitz-stage-card" style="margin-top:4px;max-width:none;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span class="lib-tag pb" style="font-size:15px;">⏱ 速记实战挑战 ${(App.state.shorthandIdx % challenges.length) + 1}/${challenges.length}（听录音用符号记下核心实词）</span>
            <div style="display:flex;gap:10px;">
              <button type="button" class="lst-pill-btn primary" id="btn-sh-play" style="height:42px;">🔊 播放速记考句</button>
              <button type="button" class="lst-pill-btn" id="btn-sh-next" style="height:42px;">下一句 →</button>
            </div>
          </div>
          <div class="blitz-input-row">
            <input type="text" class="blitz-input" id="sh-note-input" style="font-size:20px;" placeholder="例如：∵ govt $ ↑20% → solar w/o ↑fee ...">
            <button type="button" class="lst-pill-btn warm" id="btn-sh-check" style="height:56px;padding:0 24px;">✓ 检验信息覆盖率</button>
          </div>
          ${App.state.shorthandResult ? `
            <div class="clinic-item" style="background:#ffffff;border:1.5px solid #86efac;">
              <div style="font-size:18px;font-weight:700;color:#15803d;">核心实词覆盖率：${App.state.shorthandResult.hit}/${App.state.shorthandResult.total} (${App.state.shorthandResult.pct}%)</div>
              <div style="margin-top:5px;"><b>原句：</b>${esc(ch.spoken)}（${esc(ch.zh)}）</div>
              <div style="margin-top:4px;"><b>5** 学霸速记示范：</b><code style="background:#fff3df;padding:3px 10px;border-radius:8px;color:#c25e0a;font-weight:700;">${esc(ch.modelNote)}</code></div>
            </div>` : ''}
        </div>`;
    }
  }

  /* ==================== B. 耳盲词库 & 听辨闪卡 (#view-vocab) ==================== */
  function openVocabView() {
    App.AudioEngine.stopPlayback();
    App.state.vocabQuizActive = false;
    App.switchView('vocab');
    renderVocabView();
  }

  function getFilteredVocab() {
    const bank = L.VOCAB_BANK || [];
    const blindSet = new Set(App.store.earBlindWords.map((w) => w.toLowerCase()));
    const extraBlinds = App.store.earBlindWords
      .filter((w) => !bank.some((b) => b.word.toLowerCase() === w.toLowerCase()))
      .map((w) => ({ word: w, ipa: '耳盲自收词', pos: 'word', scene: '我的耳盲本', zh: '精听中标记的耳盲生词，建议反复听辨', confuse: '点击听英/美对比', collocation: '耳盲强化复习' }));

    const merged = [...extraBlinds, ...bank];
    const scene = App.state.vocabScene;
    const kw = String(App.state.vocabSearch || '').trim().toLowerCase();

    return merged.filter((item) => {
      const isBlind = blindSet.has(item.word.toLowerCase());
      if (scene === 'blind' && !isBlind) return false;
      if (scene !== 'all' && scene !== 'blind' && item.scene !== scene) return false;
      if (kw && !(`${item.word} ${item.zh} ${item.confuse || ''}`.toLowerCase().includes(kw))) return false;
      return true;
    });
  }

  function renderVocabView() {
    document.querySelectorAll('#vocab-scene-filters .lib-chip').forEach((b) => {
      b.classList.toggle('active', b.dataset.scene === App.state.vocabScene);
    });

    const quizBanner = $('vocab-quiz-banner');
    if (App.state.vocabQuizActive && App.state.vocabQuizPool.length) {
      const pool = App.state.vocabQuizPool;
      const idx = App.state.vocabQuizIdx;
      if (idx >= pool.length) {
        quizBanner.style.display = 'block';
        quizBanner.innerHTML = `
          <div class="blitz-stage-card" style="max-width:none;padding:22px 28px;">
            <div style="font-size:24px;font-weight:800;color:#15803d;">🎉 听音辨词抽测完成！得分：${App.state.vocabQuizScore} / ${pool.length}</div>
            <div style="display:flex;gap:10px;">
              <button type="button" class="lst-pill-btn mint" id="btn-vq-restart" style="height:42px;">再测一轮</button>
              <button type="button" class="lst-pill-btn" id="btn-vq-close" style="height:42px;">返回词库列表</button>
            </div>
          </div>`;
      } else {
        const cur = pool[idx];
        const distractors = (L.VOCAB_BANK || []).filter((x) => x.word !== cur.word).sort(() => Math.random() - 0.5).slice(0, 3);
        const opts = [cur, ...distractors].sort((a, b) => a.word.localeCompare(b.word));
        quizBanner.style.display = 'block';
        quizBanner.innerHTML = `
          <div class="blitz-stage-card" style="max-width:none;padding:20px 26px;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span class="lib-tag done" style="font-size:15px;">🎧 盲听辨词抽测 ${idx + 1} / ${pool.length} · 当前得分 ${App.state.vocabQuizScore}</span>
              <div style="display:flex;gap:10px;">
                <button type="button" class="lst-pill-btn primary" id="btn-vq-speak" data-word="${esc(cur.word)}" style="height:42px;">🔊 听发音选正确释义</button>
                <button type="button" class="lst-pill-btn" id="btn-vq-close" style="height:42px;">退出测验</button>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;">
              ${opts.map((o) => `<button type="button" class="q-opt-btn" data-vqans="${esc(o.word)}" data-vqright="${esc(cur.word)}"><b>${esc(o.pos)}</b> ${esc(o.zh)} <span style="color:#94a3b8;font-size:14px;">(易混提示: ${esc(o.confuse || '-')})</span></button>`).join('')}
            </div>
          </div>`;
      }
    } else {
      quizBanner.style.display = 'none';
    }

    const blindSet = new Set(App.store.earBlindWords.map((w) => w.toLowerCase()));
    const list = getFilteredVocab();
    $('vocab-cards-grid').innerHTML = list.length ? list.map((v) => {
      const isBlind = blindSet.has(v.word.toLowerCase());
      return `
        <div class="vocab-card ${isBlind ? 'blind-marked' : ''}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div>
              <span style="font-size:23px;font-weight:800;color:#1e293b;">${esc(v.word)}</span>
              <span style="font-size:14.5px;color:#2563eb;margin-left:6px;font-weight:600;">${esc(v.ipa)}</span>
            </div>
            <span class="lib-tag lvl">${esc(v.scene)}</span>
          </div>
          <div style="font-size:16.5px;color:#334155;font-weight:600;">${esc(v.pos)} ${esc(v.zh)}</div>
          <div style="font-size:14px;color:#be123c;background:#fff1f2;padding:6px 10px;border-radius:10px;">⚠️ 易混音：${esc(v.confuse)}</div>
          <div style="font-size:14px;color:#64748b;">📌 ${esc(v.collocation)}</div>
          <div style="display:flex;gap:8px;margin-top:auto;padding-top:6px;">
            <button type="button" class="mini-icon-btn" data-vspeak="${esc(v.word)}" data-vlang="en-GB">🇬🇧 英音</button>
            <button type="button" class="mini-icon-btn" data-vspeak="${esc(v.word)}" data-vlang="en-AU">🇦🇺 澳音</button>
            <button type="button" class="mini-icon-btn ${isBlind ? 'clinic' : ''}" data-vtoggle="${esc(v.word)}" style="margin-left:auto;">${isBlind ? '★ 已在耳盲本' : '☆ 收入耳盲本'}</button>
          </div>
        </div>`;
    }).join('') : '<div style="grid-column:1/-1;text-align:center;padding:60px;font-size:20px;color:#64748b;">当前筛选条件下暂无词汇</div>';
  }

  /* ==================== C. 六维耳力基因雷达与 AI 冲星处方 (#view-report) ==================== */
  function openReportView() {
    App.AudioEngine.stopPlayback();
    App.switchView('report');
    renderReportView();
  }

  function buildRadarSvg(radar) {
    const dims = [
      { key: 'retrieval', label: '信息撷取' },
      { key: 'antiTrap', label: '抗干扰辨析' },
      { key: 'phonetics', label: '音变解码' },
      { key: 'accents', label: '多元口音' },
      { key: 'shorthand', label: '速记拼写' },
      { key: 'integrated', label: 'Part B 双源' }
    ];
    const cx = 210, cy = 165, R = 112;
    const pt = (i, r) => {
      const ang = (Math.PI * 2 * i) / 6 - Math.PI / 2;
      return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
    };
    const rings = [0.33, 0.66, 1.0].map((k) => {
      const pts = dims.map((_, i) => pt(i, R * k).map((n) => n.toFixed(1)).join(',')).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="#dbeafe" stroke-width="1.5"/>`;
    }).join('');
    const axes = dims.map((d, i) => {
      const [x, y] = pt(i, R);
      const [lx, ly] = pt(i, R + 28);
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#e2e8f0" stroke-width="1.2"/>
              <text x="${lx.toFixed(1)}" y="${(ly + 5).toFixed(1)}" text-anchor="middle" fill="#334155" font-size="14" font-weight="700">${d.label}</text>`;
    }).join('');
    const valPts = dims.map((d, i) => pt(i, R * ((radar[d.key] || 60) / 100)).map((n) => n.toFixed(1)).join(',')).join(' ');
    const dots = dims.map((d, i) => {
      const [x, y] = pt(i, R * ((radar[d.key] || 60) / 100));
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="#2563eb" stroke="#ffffff" stroke-width="2"/>`;
    }).join('');

    return `<svg width="420" height="330" viewBox="0 0 420 330">${rings}${axes}<polygon points="${valPts}" fill="rgba(47,99,235,0.22)" stroke="#2f63eb" stroke-width="2.6"/>${dots}</svg>`;
  }

  function renderReportView() {
    const r = App.store.radar;
    const est = App.estimateDseLevel();
    $('rpt-est-badge').textContent = `当前预估：${est}`;
    $('rpt-radar-svg').innerHTML = buildRadarSvg(r);

    const metaList = [
      ['retrieval', '信息精准撷取 (Task 1-2)', '#2563eb'],
      ['antiTrap', '抗干扰与改口辨析', '#ef4444'],
      ['phonetics', '语流音变与连读解码', '#8b5cf6'],
      ['accents', 'HK/UK/AU/US 多元口音', '#0ea86d'],
      ['shorthand', '速记符号与数字拼写', '#f59e0b'],
      ['integrated', 'Part B 双源碰撞整合', '#ec4899']
    ];
    $('rpt-dim-bars').innerHTML = metaList.map(([k, lbl, col]) => {
      const v = r[k] || 60;
      return `
        <div>
          <div style="display:flex;justify-content:space-between;font-size:15px;font-weight:700;color:#334155;margin-bottom:4px;">
            <span>${lbl}</span><span style="color:${col};">${v} / 100</span>
          </div>
          <div style="height:10px;border-radius:999px;background:#eef2f8;overflow:hidden;">
            <div style="height:100%;width:${v}%;background:${col};border-radius:999px;"></div>
          </div>
        </div>`;
    }).join('');

    const pres = App.store.lastPrescription || buildLocalPrescription();
    $('rpt-prescription-area').innerHTML = `
      <div class="clinic-box" style="background:linear-gradient(135deg,#f3f7ff 0%,#f5f3ff 100%);border-color:#c7d2fe;">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <b style="font-size:20px;color:#1e293b;">🎯 ${esc(pres.headline)}</b>
          <span class="lib-tag pa">${esc(pres.currentEstimate)}</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
          ${(pres.actionPlan || []).map((a) => `
            <div class="clinic-item">
              <div style="font-weight:800;color:#2563eb;">${esc(a.day)} · ${esc(a.duration)}</div>
              <div style="font-weight:700;color:#1e293b;margin:4px 0;">${esc(a.focus)}</div>
              <div style="font-size:14.5px;color:#475569;">${esc(a.task)}</div>
            </div>`).join('')}
        </div>
        <div style="font-size:15px;color:#4c1d95;font-weight:600;">💡 考场锦囊：${esc(pres.coachTip)}</div>
      </div>`;

    const hist = App.store.history || [];
    $('rpt-history-list').innerHTML = hist.map((h) => `
      <div class="hub-rec-item ${String(h.part).includes('B') ? 'partb' : ''}" data-open-hist="${esc(h.setId)}">
        <div class="hub-rec-main">
          <div class="hub-rec-tags">
            <span class="hub-rec-tag">${esc(h.part)}</span>
            <span style="font-size:13.5px;color:#64748b;">${new Date(h.ts).toLocaleDateString()}</span>
          </div>
          <div class="hub-rec-name">${esc(h.title)}</div>
          <div class="hub-rec-meta">${esc(h.scoreText)}</div>
        </div>
        <span class="hub-rec-arrow">→</span>
      </div>`).join('');
  }

  function buildLocalPrescription() {
    const weak = App.getWeakestDim();
    const est = App.estimateDseLevel();
    return {
      currentEstimate: `${est} → 冲刺下一档`,
      weakestDim: weak.label,
      headline: `优先攻克「${weak.label}」（当前 ${weak.score} 分），7 天稳步提档！`,
      actionPlan: [
        { day: '第 1-2 天', focus: '陷阱与数字脱敏', task: '完成 10 题「数字拼写闪电战」+ 6 弹「干扰陷阱拆弹」', duration: '15分钟' },
        { day: '第 3-4 天', focus: '五步精听深挖', task: '精听 2 篇 Part A Task 2/3 并逐句开启 X-Ray 透视与跟读', duration: '20分钟' },
        { day: '第 5-7 天', focus: 'Part B2 冲星整合', task: '演练 1 套剧场/艺术节双源冲突实战并提交四维 AI 批改', duration: '25分钟' }
      ],
      coachTip: '听到 actually / wait / however / whereas 立刻提笔准备改写答案；Part B 切忌整句照抄 Data File！'
    };
  }

  async function generateAiPrescription() {
    const btn = $('btn-gen-ai-prescription');
    if (btn) { btn.disabled = true; btn.textContent = '🤖 正在生成专属处方...'; }
    let res = null;
    if (global.AiBridge && typeof global.AiBridge.callDseListening === 'function') {
      const resp = await global.AiBridge.callDseListening({
        action: 'study_prescription',
        radar: App.store.radar,
        stats: { completed: App.store.completedSetIds.length, trapsDefused: App.store.trapsDefused },
        earBlindWords: App.store.earBlindWords
      });
      if (resp && resp.ok && resp.actionPlan) res = resp;
    }
    App.store.lastPrescription = res || buildLocalPrescription();
    App.saveStore();
    if (btn) { btn.disabled = false; btn.textContent = '🤖 生成 AI 7天冲星处方'; }
    renderReportView();
    App.showToast(res ? '✨ AI 专属 7 天提分处方已生成！' : '✨ 已基于你的六维真实数据刷新 7 天提分处方！');
  }

  /* ==================== D. AI 专属命题工坊生成新套题 ==================== */
  async function submitAiGenerateSet() {
    const topic = String($('ai-gen-topic').value || '').trim() || 'Kai Tak Sports Park Youth Music Festival';
    const levelEl = $('ai-gen-level').querySelector('.chip-option.active');
    const accentEl = $('ai-gen-accent').querySelector('.chip-option.active');
    const level = levelEl ? levelEl.dataset.val : 'Lv 4-5';
    const accentPack = accentEl ? accentEl.dataset.val : 'HK+UK 考场混音';

    const btn = $('btn-submit-ai-gen');
    btn.disabled = true;
    btn.textContent = '✨ AI 正在编排多角色剧本与陷阱...';

    let created = null;
    if (global.AiBridge && typeof global.AiBridge.callDseListening === 'function') {
      const resp = await global.AiBridge.callDseListening({
        action: 'generate_material',
        topic,
        partType: 'Part A',
        level,
        accentPack
      });
      if (resp && resp.ok && Array.isArray(resp.lines) && resp.lines.length >= 3) {
        created = {
          id: 'ai_custom_' + Date.now(),
          part: 'Part A',
          isCustom: true,
          taskLabel: resp.partTag || 'Part A · AI定制',
          yearTag: 'AI 专属定制',
          category: resp.category || '香港社会',
          level: resp.level || level,
          durationLabel: '02:30',
          accentTag: accentPack,
          titleZh: resp.titleZh || `AI 定制：${topic}`,
          titleEn: resp.titleEn || topic,
          summary: resp.summary || `围绕「${topic}」定制的 HKDSE 多角色精听课。`,
          skillsFocus: ['AI定制语境', '改口陷阱', '音变拆解'],
          speakers: resp.speakers || [{ id: 'host_uk', name: 'David', role: '主持人' }, { id: 'student_hk', name: 'Chloe', role: '学生代表' }],
          lines: resp.lines,
          questions: resp.questions || [],
          vocab: resp.vocab || []
        };
      }
    }

    if (!created) {
      // 离线/瞬时兜底：根据用户输入主题生成高度完整、可立即多角色播放与作答的 DSE 精听微套题
      created = {
        id: 'ai_custom_' + Date.now(),
        part: 'Part A',
        isCustom: true,
        taskLabel: 'Part A · AI定制',
        yearTag: 'AI 专属定制',
        category: '香港社会',
        level,
        durationLabel: '02:20',
        accentTag: accentPack,
        titleZh: `AI 定制精听：${topic}`,
        titleEn: `HKDSE Custom Listening: ${topic}`,
        summary: `针对主题「${topic}」即时编排的双人访谈，内含日期改口陷阱、人数细节及语流连读标注。`,
        skillsFocus: ['定制主题精听', '时间改口陷阱', '连读解码'],
        speakers: [
          { id: 'host_uk', name: 'David', role: '节目主持' },
          { id: 'student_hk', name: 'Chloe', role: '香港筹委代表' }
        ],
        lines: [
          {
            speakerId: 'host_uk',
            en: `Welcome to HK Campus Radio. Today we are previewing a trending local event on "${topic}". Chloe, is the opening ceremony still scheduled for Friday evening?`,
            zh: `欢迎收听香港校园电台。今天我们抢先关注热门话题「${topic}」。Chloe，开幕式还是定在周五晚上吗？`,
            chunks: ['Welcome to HK Campus Radio.', `Today we are previewing "${topic}".`, 'Is the opening ceremony still scheduled for Friday evening?'],
            signposts: ['still scheduled'],
            traps: [{ text: 'Friday evening', reason: '预埋旧日程诱饵，留意下句反转' }],
            phonetics: [{ phrase: 'scheduled for', type: '英美差异', note: '英音读 /ˈʃedjuːld/，美音读 /ˈskedʒuːld/' }],
            dictationKeys: ['previewing', 'ceremony', 'scheduled'],
            answerAnchor: ''
          },
          {
            speakerId: 'student_hk',
            en: "Actually, we pushed it back to Saturday afternoon at two thirty so more secondary students can attend without rushing straight after lessons.",
            zh: '实际上，我们把它延后到了周六下午两点半，这样更多中学生不必放学后匆忙赶场就能参加。',
            chunks: ['Actually, we pushed it back to Saturday afternoon at two thirty', 'so more secondary students can attend', 'without rushing straight after lessons.'],
            signposts: ['Actually', 'so'],
            traps: [{ text: 'pushed it back', reason: '核心改口！周五晚已取消，最终时间为周六下午 2:30' }],
            phonetics: [{ phrase: 'pushed it back', type: '连读', note: 'pushed /t/ 与 it 连读流畅' }],
            dictationKeys: ['Actually', 'afternoon', 'attend'],
            answerAnchor: 'Q1'
          },
          {
            speakerId: 'host_uk',
            en: "Smart move. And how can students register—do they need to buy tickets at the entrance?",
            zh: '很明智。那学生怎么报名——需要在入口现场购票吗？',
            chunks: ['Smart move.', 'And how can students register—', 'do they need to buy tickets at the entrance?'],
            signposts: ['how can'],
            traps: [{ text: 'buy tickets at the entrance', reason: '现场买票诱饵，注意下句免费预约规则' }],
            phonetics: [{ phrase: 'at the entrance', type: '连读', note: 'the 在元音前读 /ðiː/' }],
            dictationKeys: ['register', 'entrance'],
            answerAnchor: ''
          },
          {
            speakerId: 'student_hk',
            en: "Not at all! Entry is completely free, though every participant must download a digital pass on our mobile app at least forty-eight hours in advance.",
            zh: '完全不用！入场完全免费，不过每位参与者必须至少提前 48 小时在我们的手机应用上下载电子通行证。',
            chunks: ['Not at all! Entry is completely free,', 'though every participant must download a digital pass', 'at least forty-eight hours in advance.'],
            signposts: ['Not at all', 'though', 'at least'],
            traps: [{ text: 'forty-eight hours', reason: 'though 引导强制前提：虽免费但须提前 48 小时下载电子证' }],
            phonetics: [{ phrase: 'Not at all', type: '三词连读', note: '连读成 /nɒ.tə.tɔːl/' }],
            dictationKeys: ['participant', 'digital', 'advance'],
            answerAnchor: 'Q2'
          }
        ],
        questions: [
          {
            id: 'q1',
            type: 'blank',
            prompt: '1. Rescheduled Opening Ceremony Time: Saturday, __________ p.m.',
            answer: '2:30',
            accept: ['2:30', '2.30', 'two thirty'],
            lineIdx: 1,
            trapNote: 'Friday evening 被 Actually 推翻，改为 Saturday 2:30 p.m.。',
            explanation: 'Chloe 说明推迟到周六下午两点半方便中学生放学后参加。'
          },
          {
            id: 'q2',
            type: 'mcq',
            prompt: '2. What must students do before attending the event?',
            options: [
              'A. Purchase a ticket at the entrance gate',
              'B. Download a digital pass on the app at least 48 hours beforehand',
              'C. Submit a paper form to their school office',
              'D. Arrive straight after Friday lessons'
            ],
            answer: 'B',
            lineIdx: 3,
            trapNote: '警惕 though 后的必须条件。',
            explanation: '虽然免费入场，但必须至少提前 48 小时通过 App 下载电子通行证。'
          }
        ],
        vocab: [
          { word: 'participant', ipa: '/pɑːˈtɪsɪpənt/', pos: 'n.', zh: '参与者', confuse: 'anticipate', collocation: 'every participant' }
        ]
      };
    }

    App.store.customSets.unshift(created);
    App.saveStore();
    btn.disabled = false;
    btn.textContent = '🚀 立即生成并进入精听';
    $('modal-ai-gen').classList.remove('open');
    App.showToast('✨ 专属 DSE 精听课已生成并加入「AI 我的定制」库！');
    App.openStudioWithSet(created);
  }

  /* ==================== 统一事件绑定 ==================== */
  function bindDrillsVocabReportEvents() {
    // 特训营返回与切换
    $('btn-drills-back').addEventListener('click', () => {
      App.AudioEngine.stopPlayback();
      App.switchView('hub');
    });
    $('drills-nav-row').addEventListener('click', (e) => {
      const card = e.target.closest('.drill-nav-card');
      if (!card) return;
      App.AudioEngine.stopPlayback();
      App.state.activeDrill = card.dataset.drill;
      App.state.trapPicked = null;
      App.state.shorthandResult = null;
      renderDrillsView();
    });

    $('drill-stage-body').addEventListener('click', (e) => {
      // 1. 闪电战
      if (e.target.id === 'btn-blitz-play') {
        const item = L.BLITZ_ITEMS[App.state.blitzIdx % L.BLITZ_ITEMS.length];
        App.AudioEngine.speakSingle({ text: item.spoken, voice: item.voice, lang: item.voice.slice(0, 5), rate: 1.0 });
        return;
      }
      if (e.target.id === 'btn-blitz-check') {
        const item = L.BLITZ_ITEMS[App.state.blitzIdx % L.BLITZ_ITEMS.length];
        const inp = $('blitz-answer-input');
        const val = String((inp && inp.value) || '').trim().toLowerCase();
        const ok = item.accept.map((a) => a.toLowerCase()).includes(val);
        if (ok) {
          App.store.drillScore = (App.store.drillScore || 0) + 10;
          App.bumpRadar('shorthand', 2);
          App.saveStore();
        }
        $('drills-streak-pill').textContent = `🔥 今日特训得分：${App.store.drillScore} 分`;
        $('blitz-feedback').innerHTML = `
          <div class="clinic-item" style="background:#ffffff;border:1.5px solid ${ok ? '#86efac' : '#fda4af'};">
            <b style="font-size:18px;color:${ok ? '#15803d' : '#be123c'};">${ok ? '✅ 闪电命中！+10 分' : `❌ 标准答案：${esc(item.answer)}`}</b>
            <div style="margin-top:5px;"><b>播报原文：</b>${esc(item.spoken)}</div>
            <div style="margin-top:3px;color:#475569;">💡 ${esc(item.tip)}</div>
          </div>`;
        return;
      }
      if (e.target.id === 'btn-blitz-next') {
        App.state.blitzIdx += 1;
        renderDrillsView();
        return;
      }

      // 2. 陷阱拆弹局
      if (e.target.id === 'btn-trap-play' || e.target.id === 'btn-trap-slow') {
        const item = L.TRAP_DEFUSER_ITEMS[App.state.trapIdx % L.TRAP_DEFUSER_ITEMS.length];
        App.AudioEngine.speakSingle({
          text: item.audioText,
          voice: item.voice,
          lang: item.voice.slice(0, 5),
          rate: e.target.id === 'btn-trap-slow' ? 0.8 : 1.0
        });
        return;
      }
      const trapOpt = e.target.closest('[data-trapopt]');
      if (trapOpt && App.state.trapPicked === null) {
        const item = L.TRAP_DEFUSER_ITEMS[App.state.trapIdx % L.TRAP_DEFUSER_ITEMS.length];
        const idx = Number(trapOpt.dataset.trapopt);
        App.state.trapPicked = idx;
        if (idx === item.answerIdx) {
          App.store.drillScore = (App.store.drillScore || 0) + 10;
          App.store.trapsDefused += 1;
          App.bumpRadar('antiTrap', 3);
          App.saveStore();
        }
        renderDrillsView();
        return;
      }
      if (e.target.id === 'btn-trap-next') {
        App.state.trapIdx += 1;
        App.state.trapPicked = null;
        renderDrillsView();
        return;
      }

      // 3. 语流音变解码室
      const phBtn = e.target.closest('[data-phplay]');
      if (phBtn) {
        const p = L.PHONETICS_LESSONS[Number(phBtn.dataset.phplay)];
        const r = Number(phBtn.dataset.rate || 1.0);
        App.AudioEngine.speakSingle({ text: p.example, voice: p.voice, lang: p.voice.slice(0, 5), rate: r });
        App.bumpRadar('phonetics', 1);
        return;
      }

      // 4. 四口音适应舱
      const acTile = e.target.closest('[data-accode]');
      if (acTile) {
        const item = L.ACCENT_GYM_SENTENCES[App.state.accentSentenceIdx % L.ACCENT_GYM_SENTENCES.length];
        App.state.accentPlayingCode = acTile.dataset.accode;
        renderDrillsView();
        App.AudioEngine.speakSingle({
          text: item.en,
          voice: acTile.dataset.acvoice,
          lang: acTile.dataset.aclang,
          rate: 1.0,
          onEnd: () => {
            App.state.accentPlayingCode = '';
            renderDrillsView();
          }
        });
        App.bumpRadar('accents', 1);
        return;
      }
      if (e.target.id === 'btn-accent-next') {
        App.state.accentSentenceIdx += 1;
        App.state.accentPlayingCode = '';
        renderDrillsView();
        return;
      }
      if (e.target.id === 'btn-accent-tour') {
        const item = L.ACCENT_GYM_SENTENCES[App.state.accentSentenceIdx % L.ACCENT_GYM_SENTENCES.length];
        const seq = [
          { code: 'hk', voice: 'en-HK-YanNeural', lang: 'en-HK' },
          { code: 'uk', voice: 'en-GB-RyanNeural', lang: 'en-GB' },
          { code: 'au', voice: 'en-AU-NatashaNeural', lang: 'en-AU' },
          { code: 'us', voice: 'en-US-GuyNeural', lang: 'en-US' }
        ];
        const runStep = (k) => {
          if (k >= seq.length) {
            App.state.accentPlayingCode = '';
            renderDrillsView();
            App.showToast('🌏 四国口音轮播对比完毕！');
            return;
          }
          App.state.accentPlayingCode = seq[k].code;
          renderDrillsView();
          App.AudioEngine.speakSingle({
            text: item.en,
            voice: seq[k].voice,
            lang: seq[k].lang,
            rate: 1.0,
            onEnd: () => setTimeout(() => runStep(k + 1), 350)
          });
        };
        runStep(0);
        return;
      }

      // 5. 速记实战挑战
      if (e.target.id === 'btn-sh-play') {
        const ch = L.SHORTHAND_CHALLENGES[App.state.shorthandIdx % L.SHORTHAND_CHALLENGES.length];
        App.AudioEngine.speakSingle({ text: ch.spoken, voice: ch.voice, lang: ch.voice.slice(0, 5), rate: 1.05 });
        return;
      }
      if (e.target.id === 'btn-sh-next') {
        App.state.shorthandIdx += 1;
        App.state.shorthandResult = null;
        renderDrillsView();
        return;
      }
      if (e.target.id === 'btn-sh-check') {
        const ch = L.SHORTHAND_CHALLENGES[App.state.shorthandIdx % L.SHORTHAND_CHALLENGES.length];
        const raw = String(($('sh-note-input') && $('sh-note-input').value) || '').toLowerCase();
        let hit = 0;
        ch.keyConcepts.forEach((kc) => {
          if (kc.match.some((m) => raw.includes(m))) hit += 1;
        });
        const pct = Math.round((hit / ch.keyConcepts.length) * 100);
        App.state.shorthandResult = { hit, total: ch.keyConcepts.length, pct };
        if (pct >= 60) {
          App.store.drillScore = (App.store.drillScore || 0) + 10;
          App.bumpRadar('shorthand', 3);
          App.saveStore();
        }
        renderDrillsView();
      }
    });

    // 耳盲词库事件
    $('btn-vocab-back').addEventListener('click', () => {
      App.AudioEngine.stopPlayback();
      App.switchView('hub');
    });
    $('vocab-scene-filters').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-scene]');
      if (!btn) return;
      App.state.vocabScene = btn.dataset.scene;
      renderVocabView();
    });
    $('vocab-search-input').addEventListener('input', (e) => {
      App.state.vocabSearch = e.target.value;
      renderVocabView();
    });
    $('btn-start-vocab-quiz').addEventListener('click', () => {
      const pool = getFilteredVocab().slice(0, 8);
      if (pool.length < 2) {
        App.showToast('当前列表词汇不足 2 个，请先切换到「全部词库」开始抽测');
        return;
      }
      App.state.vocabQuizActive = true;
      App.state.vocabQuizIdx = 0;
      App.state.vocabQuizScore = 0;
      App.state.vocabQuizPool = pool;
      renderVocabView();
      App.AudioEngine.speakSingle({ text: pool[0].word, voice: 'en-GB-SoniaNeural', lang: 'en-GB', rate: 0.92 });
    });

    $('vocab-quiz-banner').addEventListener('click', (e) => {
      if (e.target.id === 'btn-vq-close') {
        App.state.vocabQuizActive = false;
        renderVocabView();
        return;
      }
      if (e.target.id === 'btn-vq-restart') {
        $('btn-start-vocab-quiz').click();
        return;
      }
      if (e.target.id === 'btn-vq-speak') {
        App.AudioEngine.speakSingle({ text: e.target.dataset.word, voice: 'en-GB-SoniaNeural', lang: 'en-GB', rate: 0.9 });
        return;
      }
      const opt = e.target.closest('[data-vqans]');
      if (opt) {
        const right = opt.dataset.vqans === opt.dataset.vqright;
        if (right) {
          App.state.vocabQuizScore += 1;
          App.showToast(`✅ 听辨正确：${opt.dataset.vqright}`, 1200);
        } else {
          App.showToast(`❌ 正确词汇是：${opt.dataset.vqright}`, 1600);
        }
        App.state.vocabQuizIdx += 1;
        renderVocabView();
        const nextItem = App.state.vocabQuizPool[App.state.vocabQuizIdx];
        if (nextItem) {
          setTimeout(() => App.AudioEngine.speakSingle({ text: nextItem.word, voice: 'en-GB-SoniaNeural', lang: 'en-GB', rate: 0.92 }), 450);
        }
      }
    });

    $('vocab-cards-grid').addEventListener('click', (e) => {
      const spk = e.target.closest('[data-vspeak]');
      if (spk) {
        const vlang = spk.dataset.vlang || 'en-GB';
        const voice = vlang === 'en-AU' ? 'en-AU-NatashaNeural' : 'en-GB-SoniaNeural';
        App.AudioEngine.speakSingle({ text: spk.dataset.vspeak, voice, lang: vlang, rate: 0.92 });
        return;
      }
      const tog = e.target.closest('[data-vtoggle]');
      if (tog) {
        const w = tog.dataset.vtoggle;
        if (App.store.earBlindWords.includes(w.toLowerCase())) {
          App.removeEarBlindWord(w);
          App.showToast(`已从耳盲本移出「${w}」`);
        } else {
          App.addEarBlindWord(w);
          App.showToast(`⭐ 已加入耳盲本「${w}」`);
        }
        renderVocabView();
      }
    });

    // 能力雷达与档案页
    $('btn-report-back').addEventListener('click', () => App.switchView('hub'));
    $('btn-gen-ai-prescription').addEventListener('click', generateAiPrescription);
    $('rpt-history-list').addEventListener('click', (e) => {
      const item = e.target.closest('[data-open-hist]');
      if (!item) return;
      const setObj = App.getSetById(item.dataset.openHist);
      if (!setObj) return;
      if (String(setObj.part).startsWith('Part B')) App.openPartBStudio(setObj);
      else App.openStudioWithSet(setObj);
    });

    // AI 定制弹窗
    $('btn-close-ai-gen').addEventListener('click', () => $('modal-ai-gen').classList.remove('open'));
    $('btn-cancel-ai-gen').addEventListener('click', () => $('modal-ai-gen').classList.remove('open'));
    $('ai-topic-presets').addEventListener('click', (e) => {
      const b = e.target.closest('[data-topic]');
      if (b) $('ai-gen-topic').value = b.dataset.topic;
    });
    ['ai-gen-level', 'ai-gen-accent'].forEach((gid) => {
      $(gid).addEventListener('click', (e) => {
        const c = e.target.closest('.chip-option');
        if (!c) return;
        $(gid).querySelectorAll('.chip-option').forEach((x) => x.classList.remove('active'));
        c.classList.add('active');
      });
    });
    $('btn-submit-ai-gen').addEventListener('click', submitAiGenerateSet);
  }

  App.openDrillsView = openDrillsView;
  App.openVocabView = openVocabView;
  App.openReportView = openReportView;
  App.bindDrillsVocabReportEvents = bindDrillsVocabReportEvents;
})(window);
