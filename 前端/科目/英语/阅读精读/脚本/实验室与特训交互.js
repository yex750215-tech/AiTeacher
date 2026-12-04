/**
 * HKDSE 阅读精读 — 长难句剥洋葱实验室、五大专项特训营、语境词库闪卡、六维雷达与 AI 命题工坊 (脚本/实验室与特训交互.js)
 */
(function (global) {
  'use strict';

  const App = (global.DseReadApp = global.DseReadApp || {});
  const D = (global.DseReadData = global.DseReadData || {});
  const $ = (id) => App.$(id);
  const esc = (s) => App.esc(s);

  /* ==================== 1. 长难句“剥洋葱”解剖实验室 ==================== */
  App.openSyntaxLab = function (syntaxId) {
    if (syntaxId) App.state.activeSyntaxId = syntaxId;
    App.state.onionLayer = 1;
    App.switchView('syntax');
    renderSyntaxLab();
  };

  App.openSyntaxLabWithSentence = async function (rawSentence) {
    const clean = String(rawSentence || '').trim();
    if (!clean) { App.openSyntaxLab(); return; }
    const existing = App.getAllSyntaxSentences().find((s) => s.sentence.toLowerCase().includes(clean.toLowerCase().slice(0, 32)));
    if (existing) {
      App.openSyntaxLab(existing.id);
      return;
    }
    App.switchView('syntax');
    App.showToast('🧅 AI 正在为该长难句分层剥洋葱...');
    const res = await App.AI.analyzeSentence(clean, 'HKDSE Paper 1 Reading');
    const customItem = {
      id: 'csyn_' + Date.now(),
      source: res.aiLive ? '✨ AI 现场解剖' : '🧩 智能拆解',
      difficulty: 'B2 定制',
      grammarType: res.difficultyTag || '高阶复合句',
      sentence: clean,
      coreSkeleton: res.coreSkeleton || clean,
      zh: res.translation || '',
      clauses: (res.clauses || []).map((c) => ({ ...c, layer: c.isCore ? 0 : (c.layer || 1) })),
      examTrap: res.examTrap || '注意主干与修饰语之间的逻辑重心。',
      writingTemplate: res.writingTemplate || '',
      sampleImitation: res.sampleImitation || ''
    };
    App.store.customSentences.unshift(customItem);
    App.store.clausesCracked += 1;
    App.bumpRadar('syntax', 2);
    App.saveStore();
    App.state.activeSyntaxId = customItem.id;
    App.state.onionLayer = 1;
    renderSyntaxLab();
  };

  function renderSyntaxLab() {
    const list = App.getAllSyntaxSentences();
    const active = list.find((s) => s.id === App.state.activeSyntaxId) || list[0];
    if (!active) return;
    App.state.activeSyntaxId = active.id;

    $('syntax-list-scroll').innerHTML = list.map((s) => `
      <div class="syntax-item-card ${s.id === active.id ? 'active' : ''}" data-pick-syn="${esc(s.id)}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;">
          <span class="rd-badge-pill purple" style="padding:2px 9px;font-size:12.5px;">${esc(s.difficulty)}</span>
          <span style="font-size:12.5px;color:#64748b;font-weight:700;">${esc(s.source)}</span>
        </div>
        <div style="font-size:14.5px;font-weight:800;color:#4c1d95;margin-bottom:4px;">${esc(s.grammarType)}</div>
        <div style="font-family:Georgia,serif;font-size:14px;color:#334155;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${esc(s.sentence)}</div>
      </div>`).join('');

    $('syntax-stage-title').textContent = `🧅 ${active.grammarType}（${active.difficulty}）`;
    const lv = App.state.onionLayer;

    const tokenHtml = (active.clauses || []).map((c) => {
      let cls = 'clause-token';
      if (lv === 1) cls += c.isCore ? ' is-core' : ' is-mod-colored';
      else if (lv === 2) cls += c.isCore ? ' is-core' : ' is-mod-faded';
      else if (lv === 3) cls += c.isCore ? ' is-core' : ' is-mod-hidden';
      return `<span class="${cls}" title="${esc(c.role)}：${esc(c.note)}">${esc(c.text)}</span> `;
    }).join('');

    $('onion-stage-body').innerHTML = `
      <div class="onion-layer-bar" id="onion-layer-bar">
        ${[
          { lv: 0, tag: 'Lv 0 · 原貌', nm: '完整原句体验' },
          { lv: 1, tag: 'Lv 1 · 染色', nm: '标出主干与修饰语' },
          { lv: 2, tag: 'Lv 2 · 剥离', nm: '划除插入与从句' },
          { lv: 3, tag: 'Lv 3 · 透视', nm: '纯净 SVO 骨架！' }
        ].map((b) => `
          <button type="button" class="onion-layer-btn ${lv === b.lv ? 'active' : ''}" data-onion-lv="${b.lv}">
            <div class="ol-lv">${b.tag}</div>
            <div class="ol-nm">${b.nm}</div>
          </button>`).join('')}
      </div>

      <div class="onion-display-box">${tokenHtml}</div>

      <div style="padding:16px 20px;border-radius:18px;background:#f2f7ff;border:1.5px solid #cfe0ff;">
        <div style="font-size:15px;font-weight:800;color:#1d4ed8;margin-bottom:4px;">🎯 一眼看穿主干骨架：</div>
        <div style="font-family:Georgia,serif;font-size:19px;font-weight:700;color:#1e293b;">${esc(active.coreSkeleton)}</div>
        <div style="font-size:15.5px;color:#475569;margin-top:6px;"><b>地道中文译文：</b>${esc(active.zh)}</div>
      </div>

      <div class="clause-cards-grid">
        ${(active.clauses || []).map((c) => `
          <div class="clause-detail-card ${c.isCore ? 'core' : ''}">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;">
              <span class="syn-pill ${c.isCore ? 'core' : 'mod'}">${esc(c.role)}</span>
              <span style="font-size:12.5px;color:#64748b;font-weight:700;">${c.isCore ? '核心骨架' : '可先剥离层'}</span>
            </div>
            <div style="font-family:Georgia,serif;font-size:15.5px;font-weight:700;color:#1e293b;margin-bottom:4px;">${esc(c.text)}</div>
            <div style="font-size:14px;color:#334155;">直译：${esc(c.zh)}</div>
            <div style="font-size:13.5px;color:#64748b;margin-top:3px;">💡 ${esc(c.note)}</div>
          </div>`).join('')}
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
        <div class="q-card" style="background:#fff7ed;border-color:#fed7aa;margin:0;">
          <div style="font-size:15.5px;font-weight:800;color:#c2410c;margin-bottom:5px;">⚠️ DSE Paper 1 命题陷阱预警</div>
          <div style="font-size:14.5px;color:#334155;line-height:1.58;">${esc(active.examTrap)}</div>
        </div>
        <div class="q-card" style="background:#f5f3ff;border-color:#ddd6fe;margin:0;">
          <div style="font-size:15.5px;font-weight:800;color:#6d28d9;margin-bottom:5px;">✍️ Paper 2 5** 写作迁移公式</div>
          <div style="font-size:14.5px;color:#1e293b;font-weight:700;margin-bottom:5px;">${esc(active.writingTemplate)}</div>
          <div style="font-family:Georgia,serif;font-size:14px;color:#475569;">范例：${esc(active.sampleImitation)}</div>
        </div>
      </div>`;
  }

  /* ==================== 2. 五大阅读专项特训营 ==================== */
  let drillState = { answered: false, correct: false, userVal: '', matchLeft: null, matchedIds: [] };

  App.openDrillsView = function (tab) {
    App.state.activeDrill = tab || 'tfng';
    drillState = { answered: false, correct: false, userVal: '', matchLeft: null, matchedIds: [] };
    App.switchView('drills');
    renderDrillsView();
  };

  function renderDrillsView() {
    const tab = App.state.activeDrill;
    document.querySelectorAll('#drill-tabs-bar .drill-tab-card').forEach((b) => {
      b.classList.toggle('active', b.dataset.drill === tab);
    });
    $('drill-score-badge').textContent = `累计扫雷答对：${App.store.drillsCorrect || 0} 题`;

    const body = $('drill-stage-body');
    if (tab === 'tfng') renderTfngDrill(body);
    else if (tab === 'cloze') renderClozeDrill(body);
    else if (tab === 'paraphrase') renderParaphraseDrill(body);
    else if (tab === 'context') renderContextDrill(body);
    else if (tab === 'tone') renderToneDrill(body);
  }

  function renderTfngDrill(body) {
    const list = D.DRILLS.tfng;
    const idx = App.state.drillIdx.tfng % list.length;
    const q = list[idx];
    body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span class="rd-badge-pill amber">💣 T / F / NG 扫雷局 · 第 ${idx + 1} / ${list.length} 题</span>
        <span style="font-size:15px;color:#64748b;font-weight:600;">牢记铁律：矛盾选 F，原文完全没提切忌脑补选 NG！</span>
      </div>
      <div style="padding:20px 24px;border-radius:20px;background:#f8fbff;border:1.5px solid #dbe7ff;">
        <div style="font-size:13.5px;font-weight:800;color:#2563eb;margin-bottom:6px;">📄 原文节选 Excerpt</div>
        <div style="font-family:Georgia,serif;font-size:21px;line-height:1.75;color:#1e293b;">${esc(q.excerpt)}</div>
      </div>
      <div style="padding:18px 22px;border-radius:18px;background:#fffdf6;border:1.5px solid #fde68a;">
        <div style="font-size:14px;font-weight:800;color:#b45309;margin-bottom:5px;">📝 待判断陈述 Statement</div>
        <div style="font-size:19px;font-weight:700;color:#1e293b;">${esc(q.statement)}</div>
      </div>
      <div class="tfng-row" style="max-width:760px;">
        ${[
          { k: 'T', l: 'True（与原文同义）' },
          { k: 'F', l: 'False（与原文矛盾）' },
          { k: 'NG', l: 'Not Given（原文未提）' }
        ].map((opt) => {
          let cls = 'tfng-btn';
          if (drillState.answered && opt.k === q.answer) cls += ' is-right';
          else if (drillState.answered && drillState.userVal === opt.k && opt.k !== q.answer) cls += ' is-wrong';
          return `<button type="button" class="${cls}" style="padding:16px 12px;font-size:17px;" data-drill-tfng="${opt.k}">${opt.l}</button>`;
        }).join('')}
      </div>
      ${drillState.answered ? `
        <div class="q-explain-box" style="font-size:16px;">
          <b style="color:${drillState.correct ? '#059669' : '#be123c'};">${drillState.correct ? '✓ 精准排雷！' : `✕ 正确答案：${q.answer}`} · 陷阱类型：${esc(q.trapType)}</b>
          <div style="margin-top:6px;">${esc(q.explanation)}</div>
        </div>
        <div><button type="button" class="rd-pill-btn primary" id="btn-drill-next">下一题扫雷 →</button></div>
      ` : ''}`;
  }

  function renderClozeDrill(body) {
    const list = D.DRILLS.cloze;
    const idx = App.state.drillIdx.cloze % list.length;
    const q = list[idx];
    body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span class="rd-badge-pill mint">🧪 Summary Cloze 词性变形炉 · 第 ${idx + 1} / ${list.length} 题</span>
        <span style="font-size:15px;color:#64748b;font-weight:600;">找出原文核心词，并严格按语法变形（名词/三单/动名词）！</span>
      </div>
      <div style="padding:20px 24px;border-radius:20px;background:#f8fbff;border:1.5px solid #dbe7ff;">
        <div style="font-size:13.5px;font-weight:800;color:#2563eb;margin-bottom:6px;">📄 原文依据</div>
        <div style="font-family:Georgia,serif;font-size:20px;line-height:1.7;color:#1e293b;">${esc(q.sourceText)}</div>
      </div>
      <div style="padding:20px 24px;border-radius:20px;background:#f2fdf8;border:1.5px solid #bbf7d0;">
        <div style="font-size:14px;font-weight:800;color:#047857;margin-bottom:6px;">✏️ Summary Cloze 填词（限填 1 个词）</div>
        <div style="font-size:19.5px;font-weight:700;color:#1e293b;line-height:1.6;">${esc(q.summarySentence)}</div>
        <div style="font-size:14.5px;color:#059669;margin-top:8px;">💡 语法雷达提示：${esc(q.hint)}</div>
      </div>
      <div style="display:flex;gap:12px;max-width:680px;">
        <input type="text" class="q-input" id="drill-cloze-input" value="${esc(drillState.userVal)}" placeholder="输入正确变形后的单个英文词...">
        <button type="button" class="rd-pill-btn primary" id="btn-drill-cloze-check">提交核验</button>
      </div>
      ${drillState.answered ? `
        <div class="q-explain-box" style="font-size:16px;">
          <b style="color:${drillState.correct ? '#059669' : '#be123c'};">${drillState.correct ? '✓ 词性变形满分命中！' : `✕ 标准答案：${esc(q.answer)}`}</b>
          <div style="margin-top:6px;">${esc(q.rule)}</div>
        </div>
        <div><button type="button" class="rd-pill-btn primary" id="btn-drill-next">下一道词性题 →</button></div>
      ` : ''}`;
  }

  function renderParaphraseDrill(body) {
    const rounds = D.DRILLS.paraphraseRounds;
    const round = rounds[App.state.matchRoundIdx % rounds.length];
    const leftItems = round.pairs;
    // 确定性乱序右侧列
    const rightItems = [round.pairs[2], round.pairs[4], round.pairs[0], round.pairs[3], round.pairs[1]].filter(Boolean);
    const allDone = drillState.matchedIds.length >= leftItems.length;

    body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span class="rd-badge-pill purple">🔄 ${esc(round.title)}</span>
        <span style="font-size:15.5px;font-weight:700;color:#059669;">已配对：${drillState.matchedIds.length} / ${leftItems.length}</span>
      </div>
      <div style="font-size:15.5px;color:#475569;">先点击左侧「原文表达」，再点击右侧对应的「Paper 1 考题同义改写」完成配对！</div>
      <div class="match-board">
        <div class="match-col">
          <div style="font-size:15px;font-weight:800;color:#2563eb;">📄 原文高阶表达</div>
          ${leftItems.map((it) => {
            const done = drillState.matchedIds.includes(it.id);
            const sel = drillState.matchLeft === it.id;
            return `<button type="button" class="match-tile ${done ? 'matched' : (sel ? 'selected' : '')}" data-match-left="${it.id}">${done ? '✓ ' : ''}${esc(it.left)}</button>`;
          }).join('')}
        </div>
        <div class="match-col">
          <div style="font-size:15px;font-weight:800;color:#7c3aed;">🎯 考题同义改写</div>
          ${rightItems.map((it) => {
            const done = drillState.matchedIds.includes(it.id);
            return `<button type="button" class="match-tile ${done ? 'matched' : ''}" data-match-right="${it.id}">${done ? '✓ ' : ''}${esc(it.right)}</button>`;
          }).join('')}
        </div>
      </div>
      ${allDone ? `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-radius:18px;background:#ecfdf5;border:1.5px solid #a7f3d0;">
          <b style="font-size:18px;color:#065f46;">🎉 本轮同义改写全部闪电通关！你的 Paraphrase 敏感度 +3！</b>
          <button type="button" class="rd-pill-btn mint" id="btn-next-match-round">挑战下一轮改写 →</button>
        </div>` : ''}`;
  }

  function renderContextDrill(body) {
    const list = D.DRILLS.contextClues;
    const idx = App.state.drillIdx.context % list.length;
    const q = list[idx];
    const highlighted = esc(q.sentence).replace(new RegExp(`(${q.word})`, 'i'), '<mark style="background:#fde047;padding:2px 7px;border-radius:8px;font-weight:800;">$1</mark>');
    body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span class="rd-badge-pill">🕵️ 语境猜词侦探 · 第 ${idx + 1} / ${list.length} 题</span>
        <span style="font-size:15px;color:#64748b;font-weight:600;">不查词典，单靠反义转折、冒号与因果线索秒猜 B2 生词！</span>
      </div>
      <div style="padding:22px 26px;border-radius:20px;background:#f8fbff;border:1.5px solid #dbe7ff;font-family:Georgia,serif;font-size:21px;line-height:1.75;color:#1e293b;">
        ${highlighted}
      </div>
      <div style="font-size:15px;color:#6d28d9;font-weight:700;">🔍 侦探线索提示：${esc(q.clueTip)}</div>
      <div class="q-opt-list" style="max-width:760px;">
        ${q.options.map((opt) => {
          const letter = opt.charAt(0);
          let cls = 'q-opt-btn';
          if (drillState.answered && letter === q.answer) cls += ' is-right';
          else if (drillState.answered && drillState.userVal === letter && letter !== q.answer) cls += ' is-wrong';
          return `<button type="button" class="${cls}" style="font-size:17px;padding:14px 18px;" data-drill-choice="${letter}">${esc(opt)}</button>`;
        }).join('')}
      </div>
      ${drillState.answered ? `
        <div class="q-explain-box" style="font-size:16px;">
          <b style="color:${drillState.correct ? '#059669' : '#be123c'};">${drillState.correct ? '✓ 语境推理精准！' : `✕ 正确答案：${q.answer}`}</b>
          <div style="margin-top:6px;">${esc(q.explanation)}</div>
        </div>
        <div><button type="button" class="rd-pill-btn primary" id="btn-drill-next">下一题侦探挑战 →</button></div>
      ` : ''}`;
  }

  function renderToneDrill(body) {
    const list = D.DRILLS.toneLab;
    const idx = App.state.drillIdx.tone % list.length;
    const q = list[idx];
    body.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span class="rd-badge-pill purple">🎭 作者语气与反讽识别舱 · 第 ${idx + 1} / ${list.length} 题</span>
        <span style="font-size:15px;color:#64748b;font-weight:600;">牢记 HKEAA 铁律：永远不用 good/bad，选用精准态度形容词！</span>
      </div>
      <div style="padding:22px 26px;border-radius:20px;background:linear-gradient(135deg,#faf8ff 0%,#f2f7ff 100%);border:1.5px solid #ddd6fe;font-family:Georgia,serif;font-size:21px;line-height:1.75;color:#1e293b;">
        ${esc(q.excerpt)}
      </div>
      <div style="font-size:18px;font-weight:700;color:#1e293b;">${esc(q.question)}</div>
      <div class="q-opt-list" style="max-width:760px;">
        ${q.options.map((opt) => {
          const letter = opt.charAt(0);
          let cls = 'q-opt-btn';
          if (drillState.answered && letter === q.answer) cls += ' is-right';
          else if (drillState.answered && drillState.userVal === letter && letter !== q.answer) cls += ' is-wrong';
          return `<button type="button" class="${cls}" style="font-size:17px;padding:14px 18px;" data-drill-choice="${letter}">${esc(opt)}</button>`;
        }).join('')}
      </div>
      ${drillState.answered ? `
        <div class="q-explain-box" style="font-size:16px;">
          <b style="color:${drillState.correct ? '#059669' : '#be123c'};">${drillState.correct ? '✓ 语气捕捉一针见血！' : `✕ 正确答案：${q.answer}`}</b>
          <div style="margin-top:6px;">${esc(q.explanation)}</div>
        </div>
        <div><button type="button" class="rd-pill-btn primary" id="btn-drill-next">下一题语气辨析 →</button></div>
      ` : ''}`;
  }

  /* ==================== 3. 语境词库 & SRS 翻转闪卡 ==================== */
  App.openVocabView = function () {
    App.switchView('vocab');
    renderVocabView();
  };

  function getFilteredVocab() {
    const pool = App.getAllVocabPool();
    const f = App.state.vocabFilter;
    const kw = String(App.state.vocabSearch || '').trim().toLowerCase();
    return pool.filter((w) => {
      const m = App.store.masteredWords.includes(w.word.toLowerCase());
      if (f === 'collected' && !w.collected) return false;
      if (f === 'mastered' && !m) return false;
      if (f === 'unmastered' && m) return false;
      if (kw && !`${w.word} ${w.zh} ${(w.synonyms || []).join(' ')}`.toLowerCase().includes(kw)) return false;
      return true;
    });
  }

  function renderVocabView() {
    document.querySelectorAll('#vocab-filter-group .lib-chip').forEach((b) => {
      b.classList.toggle('active', b.dataset.vf === App.state.vocabFilter);
    });
    const list = getFilteredVocab();
    $('vocab-total-badge').textContent = `当前 ${list.length} 词 · 已掌握 ${App.store.masteredWords.length} 词`;

    $('vocab-cards-grid').innerHTML = list.length ? list.map((w) => {
      const mastered = App.store.masteredWords.includes(w.word.toLowerCase());
      return `
        <div class="vocab-card ${mastered ? 'mastered' : ''}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <div>
              <b style="font-size:20px;color:#1e293b;">${esc(w.word)}</b>
              <span style="font-size:13.5px;color:#2563eb;margin-left:6px;font-weight:600;">${esc(w.ipa)}</span>
            </div>
            <div style="display:flex;gap:5px;">
              <button type="button" class="mini-act-btn" data-v-speak="${esc(w.word)}">🔊</button>
              <button type="button" class="mini-act-btn" data-v-master="${esc(w.word)}">${mastered ? '✓ 已掌握' : '标记掌握'}</button>
            </div>
          </div>
          <div style="font-size:15.5px;font-weight:700;color:#334155;">${esc(w.pos)} ${esc(w.zh)}</div>
          ${w.synonyms && w.synonyms.length ? `<div style="font-size:13.5px;color:#6d28d9;font-weight:600;">🔄 同义替换：${esc(w.synonyms.join(' / '))}</div>` : ''}
          ${w.example ? `<div style="font-family:Georgia,serif;font-size:13.5px;color:#64748b;line-height:1.45;">“${esc(w.example)}”</div>` : ''}
        </div>`;
    }).join('') : `<div style="grid-column:1/-1;text-align:center;padding:48px;color:#64748b;">暂无匹配词汇，去精读工坊点击正文单词即可一键收入词库！</div>`;

    // 渲染右侧 SRS 翻转闪卡
    const fcPool = list.length ? list : App.getAllVocabPool();
    const fcIdx = App.state.flashcardIdx % fcPool.length;
    const fc = fcPool[fcIdx];
    $('flashcard-counter').textContent = `${fcIdx + 1} / ${fcPool.length}`;
    if (!fc) return;

    const stage = $('flashcard-stage');
    if (!App.state.flashcardFlipped) {
      stage.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <span class="rd-badge-pill purple">${esc(fc.tag || 'DSE 核心词')}</span>
          <button type="button" class="mini-act-btn" data-v-speak="${esc(fc.word)}">🔊 英音朗读</button>
        </div>
        <div style="text-align:center;padding:28px 10px;">
          <div style="font-size:40px;font-weight:800;color:#1e293b;letter-spacing:-0.5px;">${esc(fc.word)}</div>
          <div style="font-size:18px;color:#2563eb;font-weight:600;margin-top:6px;">${esc(fc.ipa)} · ${esc(fc.pos)}</div>
          ${fc.example ? `<div style="margin-top:20px;padding:14px 16px;border-radius:16px;background:rgba(255,255,255,0.85);font-family:Georgia,serif;font-size:16.5px;color:#334155;line-height:1.55;">${esc(fc.example)}</div>` : ''}
        </div>
        <div style="text-align:center;font-size:14.5px;color:#6d28d9;font-weight:700;">👆 点击卡片任意处翻转查看释义与同义替换</div>`;
    } else {
      stage.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <span class="rd-badge-pill mint">精准语境释义</span>
          <button type="button" class="mini-act-btn" data-v-speak="${esc(fc.word)}">🔊 发音</button>
        </div>
        <div style="padding:18px 8px;display:flex;flex-direction:column;gap:12px;">
          <div style="font-size:28px;font-weight:800;color:#1e293b;">${esc(fc.word)}</div>
          <div style="font-size:22px;font-weight:700;color:#059669;">${esc(fc.pos)} ${esc(fc.zh)}</div>
          <div style="padding:12px 14px;border-radius:14px;background:#ffffff;font-size:15.5px;color:#6d28d9;font-weight:700;">
            🔄 DSE 考场同义替换：${esc((fc.synonyms || []).join(' / ') || '结合语境灵活替换')}
          </div>
          <div style="font-size:15px;color:#475569;">🌱 词根线索：${esc(fc.rootTip || '结合真题例句记忆')}</div>
        </div>
        <div style="text-align:center;font-size:14px;color:#64748b;font-weight:600;">👆 点击翻回正面</div>`;
    }
  }

  /* ==================== 4. 六维能力雷达 & B1/B2 选卷决策报告 ==================== */
  App.openReportView = function () {
    App.switchView('report');
    renderReportView();
  };

  function buildRadarSvg() {
    const cx = 230, cy = 200, R = 135;
    const dims = App.RADAR_DIMS;
    const angle = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / dims.length;
    const pt = (i, ratio) => [cx + Math.cos(angle(i)) * R * ratio, cy + Math.sin(angle(i)) * R * ratio];

    const grids = [0.25, 0.5, 0.75, 1].map((r) => {
      const pts = dims.map((_, i) => pt(i, r).join(',')).join(' ');
      return `<polygon points="${pts}" fill="${r === 1 ? '#f8fbff' : 'none'}" stroke="#dbe7ff" stroke-width="1.5"/>`;
    }).join('');

    const axes = dims.map((_, i) => {
      const [x, y] = pt(i, 1);
      return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#dbe7ff" stroke-width="1.5"/>`;
    }).join('');

    const dataPts = dims.map((d, i) => pt(i, Math.max(0.2, (App.store.radar[d.key] || 60) / 100)));
    const polyStr = dataPts.map((p) => p.join(',')).join(' ');

    const labels = dims.map((d, i) => {
      const [x, y] = pt(i, 1.24);
      const val = App.store.radar[d.key] || 60;
      return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-size="15" font-weight="700" fill="#1e293b">${d.label}</text>
              <text x="${x}" y="${y + 19}" text-anchor="middle" dominant-baseline="middle" font-size="13.5" font-weight="800" fill="#2563eb">${val}分</text>`;
    }).join('');

    const dots = dataPts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5" fill="#2563eb" stroke="#ffffff" stroke-width="2.5"/>`).join('');

    return `<svg width="460" height="400" viewBox="0 0 460 400">
      ${grids}${axes}
      <polygon points="${polyStr}" fill="rgba(59,130,246,0.22)" stroke="#2563eb" stroke-width="3"/>
      ${dots}${labels}
    </svg>`;
  }

  function renderReportView(prescription) {
    const avg = App.getAverageRadar();
    const lvl = App.estimateDseLevel();
    $('report-level-pill').textContent = `当前预估 ${lvl}（均分 ${avg}）`;
    $('radar-svg-wrap').innerHTML = buildRadarSvg();

    const trackPct = Math.max(12, Math.min(92, Math.round(((avg - 40) / 52) * 100)));
    const trackVerdict = avg >= 72
      ? '🚀 强烈建议冲刺 Part B2（目标 Lv 5 / 5* / 5**）'
      : (avg >= 62 ? '⚖️ 处于 B1→B2 跃迁区（建议主练 B2 长难句与改写）' : '🛡️ 建议先用 Part B1 稳拿 Lv 4，再阶梯过渡 B2');

    $('b1b2-meter-box').innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <b style="font-size:17px;color:#1e293b;">⚖️ Part B1 vs Part B2 智能选卷温度计</b>
        <span class="rd-badge-pill purple">B2 准备度 ${trackPct}%</span>
      </div>
      <div class="meter-track"><div class="meter-thumb" style="left:${trackPct}%;"></div></div>
      <div style="display:flex;justify-content:space-between;font-size:13.5px;font-weight:700;color:#64748b;">
        <span>Part B1（稳保 Lv 3-4）</span>
        <span>跃迁临界点</span>
        <span>Part B2（冲星 Lv 5-5**）</span>
      </div>
      <div style="margin-top:10px;font-size:15.5px;font-weight:700;color:#1d4ed8;">${trackVerdict}</div>`;

    const presHtml = prescription ? `
      <div class="q-card" style="background:linear-gradient(135deg,#f3f7ff 0%,#f5f0ff 100%);border-color:#c7d9ff;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <span class="rd-badge-pill purple">✨ AI 专属 7 天冲星处方</span>
          <span style="font-size:14px;font-weight:800;color:#059669;">${esc(prescription.currentEstimate)}</span>
        </div>
        <div style="font-size:19px;font-weight:800;color:#1e293b;margin-bottom:6px;">${esc(prescription.headline)}</div>
        <div style="font-size:15px;color:#4c1d95;font-weight:600;margin-bottom:12px;">⚖️ 选卷建议：${esc(prescription.trackAdvice)}</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:12px;">
          ${(prescription.actionPlan || []).map((a) => `
            <div style="padding:12px 14px;border-radius:14px;background:#ffffff;border:1px solid #dbe7ff;">
              <div style="font-size:13.5px;font-weight:800;color:#2563eb;">${esc(a.day)} · ${esc(a.duration)}</div>
              <div style="font-size:15px;font-weight:700;color:#1e293b;margin:4px 0;">${esc(a.focus)}</div>
              <div style="font-size:13.5px;color:#475569;line-height:1.45;">${esc(a.task)}</div>
            </div>`).join('')}
        </div>
        <div style="font-size:14.5px;color:#065f46;font-weight:700;">💡 考场锦囊：${esc(prescription.coachTip)}</div>
      </div>` : `
      <div class="q-card" style="background:#f8fbff;">
        <div style="font-size:17px;font-weight:800;color:#1e293b;margin-bottom:6px;">🩺 尚未生成 AI 7 天专属处方</div>
        <div style="font-size:15px;color:#475569;line-height:1.55;">点击右上角「✨ 生成 AI 7 天冲星处方」，AI 精读规划师将结合你的六维短板与错题档案定制专属复习计划！</div>
      </div>`;

    const wrongHtml = `
      <div>
        <div style="font-size:18px;font-weight:800;color:#1e293b;margin-bottom:10px;">📌 近期错题溯源档案（${App.store.wrongLog.length} 题）</div>
        ${App.store.wrongLog.length ? App.store.wrongLog.slice(0, 8).map((w) => `
          <div class="q-card" style="margin-bottom:10px;padding:14px 16px;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;">
              <div style="display:flex;gap:8px;align-items:center;">
                <span class="rd-badge-pill amber" style="font-size:12.5px;padding:2px 9px;">${esc(w.qType)}</span>
                <b style="font-size:15px;color:#1e293b;">${esc(w.passageTitle)}</b>
              </div>
              <button type="button" class="mini-act-btn" data-revisit-passage="${esc(w.passageId)}">回原文重看 →</button>
            </div>
            <div style="font-size:14.5px;color:#334155;margin-bottom:4px;">${esc(w.prompt)}</div>
            <div style="font-size:13.5px;color:#be123c;">你的作答：${esc(w.userAns)}　｜　<span style="color:#059669;font-weight:700;">参考答案：${esc(w.rightAns)}</span></div>
          </div>`).join('') : `
          <div style="padding:26px;text-align:center;border-radius:18px;background:#f8fafc;color:#64748b;font-size:15px;">暂无错题记录！去完成 1 篇真题精读即可自动沉淀你的专属错题档案。</div>`}
      </div>`;

    $('report-detail-body').innerHTML = presHtml + wrongHtml;
  }

  /* ==================== 绑定所有实验室、特训营、词库、报告与 AI 命题事件 ==================== */
  App.bindLabAndExtraEvents = function () {
    // 1. 长难句剥洋葱实验室事件
    $('btn-syntax-back').addEventListener('click', () => App.switchView('hub'));
    $('btn-open-custom-syntax').addEventListener('click', () => $('modal-custom-syntax').classList.add('open'));
    $('syntax-list-scroll').addEventListener('click', (e) => {
      const card = e.target.closest('[data-pick-syn]');
      if (!card) return;
      App.state.activeSyntaxId = card.dataset.pickSyn;
      App.state.onionLayer = 1;
      renderSyntaxLab();
    });
    $('onion-stage-body').addEventListener('click', (e) => {
      const lvBtn = e.target.closest('[data-onion-lv]');
      if (!lvBtn) return;
      App.state.onionLayer = Number(lvBtn.dataset.onionLv);
      if (App.state.onionLayer === 3) {
        App.store.clausesCracked += 1;
        App.bumpRadar('syntax', 1);
        App.saveStore();
      }
      renderSyntaxLab();
    });
    $('btn-syntax-speak').addEventListener('click', () => {
      const active = App.getAllSyntaxSentences().find((s) => s.id === App.state.activeSyntaxId);
      if (active) App.Speech.speak(active.sentence, App.state.ttsVoice);
    });
    $('btn-syntax-ai-deep').addEventListener('click', async () => {
      const active = App.getAllSyntaxSentences().find((s) => s.id === App.state.activeSyntaxId);
      if (!active) return;
      App.showToast('🤖 正在请求 AI 深度加讲该句...');
      const res = await App.AI.analyzeSentence(active.sentence, active.source);
      if (res && res.examTrap) {
        active.examTrap = res.examTrap;
        if (res.writingTemplate) active.writingTemplate = res.writingTemplate;
        if (res.sampleImitation) active.sampleImitation = res.sampleImitation;
        renderSyntaxLab();
        App.showToast('✨ AI 深度解析已刷新！');
      }
    });
    $('btn-submit-custom-syntax').addEventListener('click', async () => {
      const val = $('custom-syntax-input').value.trim();
      if (val.length < 15) { App.showToast('请粘贴一句完整的英文长难句（至少 15 字符）'); return; }
      $('modal-custom-syntax').classList.remove('open');
      $('custom-syntax-input').value = '';
      await App.openSyntaxLabWithSentence(val);
    });

    // 2. 五大专项特训营事件
    $('btn-drills-back').addEventListener('click', () => App.switchView('hub'));
    $('drill-tabs-bar').addEventListener('click', (e) => {
      const b = e.target.closest('[data-drill]');
      if (!b) return;
      App.state.activeDrill = b.dataset.drill;
      drillState = { answered: false, correct: false, userVal: '', matchLeft: null, matchedIds: [] };
      renderDrillsView();
    });
    $('drill-stage-body').addEventListener('click', (e) => {
      const tab = App.state.activeDrill;

      const tfBtn = e.target.closest('[data-drill-tfng]');
      if (tfBtn && !drillState.answered) {
        const q = D.DRILLS.tfng[App.state.drillIdx.tfng % D.DRILLS.tfng.length];
        drillState.answered = true;
        drillState.userVal = tfBtn.dataset.drillTfng;
        drillState.correct = drillState.userVal === q.answer;
        if (drillState.correct) { App.store.drillsCorrect += 1; App.bumpRadar('inference', 2); App.saveStore(); }
        renderDrillsView();
        return;
      }

      if (e.target.id === 'btn-drill-cloze-check') {
        const q = D.DRILLS.cloze[App.state.drillIdx.cloze % D.DRILLS.cloze.length];
        const inp = $('drill-cloze-input');
        const val = String((inp && inp.value) || '').trim();
        if (!val) { App.showToast('请输入变形后的英文单词'); return; }
        drillState.answered = true;
        drillState.userVal = val;
        drillState.correct = (q.accept || [q.answer]).map((a) => a.toLowerCase()).includes(val.toLowerCase());
        if (drillState.correct) { App.store.drillsCorrect += 1; App.bumpRadar('paraphrase', 2); App.saveStore(); }
        renderDrillsView();
        return;
      }

      const chBtn = e.target.closest('[data-drill-choice]');
      if (chBtn && !drillState.answered) {
        const list = tab === 'context' ? D.DRILLS.contextClues : D.DRILLS.toneLab;
        const q = list[App.state.drillIdx[tab] % list.length];
        drillState.answered = true;
        drillState.userVal = chBtn.dataset.drillChoice;
        drillState.correct = drillState.userVal === q.answer;
        if (drillState.correct) {
          App.store.drillsCorrect += 1;
          App.bumpRadar(tab === 'context' ? 'paraphrase' : 'tone', 2);
          App.saveStore();
        }
        renderDrillsView();
        return;
      }

      const mLeft = e.target.closest('[data-match-left]');
      if (mLeft) {
        drillState.matchLeft = mLeft.dataset.matchLeft;
        renderDrillsView();
        return;
      }
      const mRight = e.target.closest('[data-match-right]');
      if (mRight && drillState.matchLeft) {
        if (mRight.dataset.matchRight === drillState.matchLeft) {
          drillState.matchedIds.push(drillState.matchLeft);
          drillState.matchLeft = null;
          App.store.drillsCorrect += 1;
          App.bumpRadar('paraphrase', 1);
          App.saveStore();
          renderDrillsView();
        } else {
          mRight.classList.add('shake');
          setTimeout(() => mRight.classList.remove('shake'), 450);
          App.showToast('再对照词义看看，这组不是同义替换哦');
        }
        return;
      }
      if (e.target.id === 'btn-next-match-round') {
        App.state.matchRoundIdx += 1;
        drillState = { answered: false, correct: false, userVal: '', matchLeft: null, matchedIds: [] };
        renderDrillsView();
        return;
      }
      if (e.target.id === 'btn-drill-next') {
        App.state.drillIdx[tab] = (App.state.drillIdx[tab] || 0) + 1;
        drillState = { answered: false, correct: false, userVal: '', matchLeft: null, matchedIds: [] };
        renderDrillsView();
      }
    });

    // 3. 语境词库 & 闪卡事件
    $('btn-vocab-back').addEventListener('click', () => App.switchView('hub'));
    $('vocab-filter-group').addEventListener('click', (e) => {
      const b = e.target.closest('[data-vf]');
      if (!b) return;
      App.state.vocabFilter = b.dataset.vf;
      App.state.flashcardIdx = 0;
      App.state.flashcardFlipped = false;
      renderVocabView();
    });
    $('vocab-search-input').addEventListener('input', (e) => {
      App.state.vocabSearch = e.target.value;
      renderVocabView();
    });
    $('vocab-cards-grid').addEventListener('click', (e) => {
      const spk = e.target.closest('[data-v-speak]');
      if (spk) { App.Speech.speak(spk.dataset.vSpeak, 'en-GB-SoniaNeural'); return; }
      const mBtn = e.target.closest('[data-v-master]');
      if (mBtn) {
        const nowMastered = App.toggleMasteredWord(mBtn.dataset.vMaster);
        App.showToast(nowMastered ? `✓ 已标记掌握「${mBtn.dataset.vMaster}」` : '已移回待巩固');
        renderVocabView();
      }
    });
    $('flashcard-stage').addEventListener('click', (e) => {
      const spk = e.target.closest('[data-v-speak]');
      if (spk) { e.stopPropagation(); App.Speech.speak(spk.dataset.vSpeak, 'en-GB-SoniaNeural'); return; }
      App.state.flashcardFlipped = !App.state.flashcardFlipped;
      renderVocabView();
    });
    $('btn-fc-prev').addEventListener('click', () => {
      const len = Math.max(1, getFilteredVocab().length || App.getAllVocabPool().length);
      App.state.flashcardIdx = (App.state.flashcardIdx - 1 + len) % len;
      App.state.flashcardFlipped = false;
      renderVocabView();
    });
    $('btn-fc-next').addEventListener('click', () => {
      App.state.flashcardIdx += 1;
      App.state.flashcardFlipped = false;
      renderVocabView();
    });
    $('btn-fc-know').addEventListener('click', () => {
      const pool = getFilteredVocab().length ? getFilteredVocab() : App.getAllVocabPool();
      const fc = pool[App.state.flashcardIdx % pool.length];
      if (fc && !App.store.masteredWords.includes(fc.word.toLowerCase())) {
        App.toggleMasteredWord(fc.word);
      }
      App.state.flashcardIdx += 1;
      App.state.flashcardFlipped = false;
      renderVocabView();
      App.showToast('🎉 已记录掌握，自动切换下一张闪卡');
    });

    // 4. 六维雷达报告事件
    $('btn-report-back').addEventListener('click', () => App.switchView('hub'));
    $('btn-ai-prescription').addEventListener('click', async () => {
      const btn = $('btn-ai-prescription');
      btn.textContent = '✨ AI 规划师诊断中...';
      btn.disabled = true;
      const pres = await App.AI.getStudyPrescription();
      btn.textContent = '✨ 重新生成 AI 处方';
      btn.disabled = false;
      renderReportView(pres);
      App.showToast('🩺 专属 7 天冲星精读处方已生成！');
    });
    $('report-detail-body').addEventListener('click', (e) => {
      const rev = e.target.closest('[data-revisit-passage]');
      if (rev) {
        const p = App.getPassageById(rev.dataset.revisitPassage);
        if (p) App.openStudioWithPassage(p, 'xray');
      }
    });

    // 5. AI 定制精读命题工坊弹窗
    let aiPart = 'Part B2', aiLvl = 'Lv 5-5**', aiType = '深度评论 Op-Ed';
    $('ai-topic-presets').addEventListener('click', (e) => {
      const b = e.target.closest('[data-topic]');
      if (b) $('ai-gen-topic').value = b.dataset.topic;
    });
    $('ai-gen-part').addEventListener('click', (e) => {
      const b = e.target.closest('[data-val]');
      if (!b) return;
      aiPart = b.dataset.val;
      aiLvl = b.dataset.lvl;
      $('ai-gen-part').querySelectorAll('.chip-option').forEach((x) => x.classList.toggle('active', x === b));
    });
    $('ai-gen-type').addEventListener('click', (e) => {
      const b = e.target.closest('[data-val]');
      if (!b) return;
      aiType = b.dataset.val;
      $('ai-gen-type').querySelectorAll('.chip-option').forEach((x) => x.classList.toggle('active', x === b));
    });
    $('btn-submit-ai-gen').addEventListener('click', async () => {
      const topic = $('ai-gen-topic').value.trim() || 'Kai Tak Sports Park and Hong Kong Night Economy';
      const btn = $('btn-submit-ai-gen');
      btn.textContent = '✨ AI 正在编撰语篇与真题...';
      btn.disabled = true;
      const created = await App.AI.generatePassage({ topic, part: aiPart, level: aiLvl, textType: aiType });
      btn.textContent = '🚀 立即生成并进入五步精读';
      btn.disabled = false;
      $('modal-ai-gen').classList.remove('open');
      App.store.customPassages.unshift(created);
      App.saveStore();
      App.showToast(`🎉 已生成定制精读《${created.titleZh}》！`);
      App.openStudioWithPassage(created, 'skim');
    });
  };
})(window);
