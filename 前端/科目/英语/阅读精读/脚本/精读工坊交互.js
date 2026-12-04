/**
 * HKDSE 阅读精读 — 五步精读工坊交互引擎 (脚本/精读工坊交互.js)
 * 涵盖：90秒掠读、行号试卷渲染、4色荧光笔、点词即查、多层X-Ray透视、指代溯源、双向证据高亮、
 * 全题型判题与AI防盲抄阅卷、读以致写仿写、AI苏格拉底伴读与批注本。
 */
(function (global) {
  'use strict';

  const App = (global.DseReadApp = global.DseReadApp || {});
  const $ = (id) => App.$(id);
  const esc = (s) => App.esc(s);

  const STEP_ORDER = ['skim', 'exam', 'xray', 'transfer', 'review'];
  const STEP_NEXT_LABELS = {
    skim: '下一步：实战刷题 →',
    exam: '下一步：X-Ray 精解 →',
    xray: '下一步：读以致写 →',
    transfer: '下一步：复盘归因 →',
    review: '✓ 完成本篇并返回语篇库'
  };
  const QTYPE_LABELS = {
    mcq: { text: '单项选择 MC', cls: '' },
    tfng: { text: 'T / F / NG 判断', cls: 'tfng' },
    reference: { text: '指代溯源 Ref', cls: 'ref' },
    cloze: { text: '撮要填词 Cloze', cls: 'cloze' },
    vocab_ctx: { text: '语境引字 Vocab', cls: 'ref' },
    matching: { text: '主旨/观点配对', cls: '' },
    short: { text: '简答改写 Short', cls: 'short' },
    figurative: { text: '隐喻/反讽赏析', cls: 'fig' }
  };

  let clockInterval = null;
  let skimInterval = null;
  let readingFullActive = false;

  /* ==================== 打开精读工坊 ==================== */
  App.openStudioWithPassage = function (passage, initialStep) {
    if (!passage) return;
    stopTimers();
    App.Speech.stop();
    readingFullActive = false;

    App.state.currentPassage = passage;
    App.state.step = initialStep || 'skim';
    App.state.rtab = initialStep === 'exam' ? 'questions' : 'map';
    App.state.xray = {
      syntax: initialStep === 'xray',
      ref: initialStep === 'xray',
      evidence: initialStep === 'xray',
      tone: initialStep === 'xray',
      bilingual: false
    };
    App.state.hlColor = 'none';
    App.state.activeParaIdx = 0;
    App.state.activeRefPronoun = '';
    App.state.activeQuestionId = '';
    App.state.userAnswers = {};
    App.state.submitted = false;
    App.state.aiGrades = {};
    App.state.skimSecLeft = 90;
    App.state.clockSecLeft = (passage.readMinutes || 15) * 60;
    App.state.clockRunning = false;
    App.state.chatHistory = [
      {
        role: 'ai',
        text: `欢迎进入《${passage.titleZh}》五步精读！我是你的 HKDSE Paper 1 AI 导师。你可以点击下方快捷问题，或随时向我追问长难句、T/F/NG 排雷与改写技巧。`,
        tag: `${passage.part} · ${passage.level}`
      }
    ];

    $('studio-title').textContent = passage.titleZh;
    $('studio-sub-en').textContent = passage.titleEn;
    $('studio-part-pill').textContent = `${passage.taskLabel || passage.part} · ${passage.level}`;
    $('studio-wordcount-meta').textContent = `约 ${passage.wordCount || 350} 词 · ${passage.paragraphs.length} 段 · ${passage.textType}`;

    App.switchView('studio');
    syncStepUi();
    syncXrayButtons();
    syncHlButtons();
    updateClockDisplay();
    renderReader();
    renderRightPanel();
    if (App.state.step === 'skim') startSkimCountdown();
  };

  function stopTimers() {
    clearInterval(clockInterval);
    clockInterval = null;
    clearInterval(skimInterval);
    skimInterval = null;
    App.state.clockRunning = false;
  }

  function startSkimCountdown() {
    clearInterval(skimInterval);
    skimInterval = setInterval(() => {
      if (App.state.view !== 'studio' || App.state.step !== 'skim') {
        clearInterval(skimInterval);
        return;
      }
      if (App.state.skimSecLeft > 0) {
        App.state.skimSecLeft -= 1;
        const t = $('skim-timer-val');
        if (t) t.textContent = `${App.state.skimSecLeft}s`;
      } else {
        clearInterval(skimInterval);
      }
    }, 1000);
  }

  function updateClockDisplay() {
    const m = Math.floor(App.state.clockSecLeft / 60);
    const s = App.state.clockSecLeft % 60;
    const txt = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    const el = $('studio-clock-text');
    if (el) el.textContent = txt;
    const btn = $('btn-exam-clock');
    if (btn) btn.classList.toggle('running', App.state.clockRunning);
  }

  function toggleExamClock() {
    if (App.state.clockRunning) {
      clearInterval(clockInterval);
      clockInterval = null;
      App.state.clockRunning = false;
      updateClockDisplay();
      return;
    }
    App.state.clockRunning = true;
    updateClockDisplay();
    clockInterval = setInterval(() => {
      if (App.state.clockSecLeft > 0) {
        App.state.clockSecLeft -= 1;
        updateClockDisplay();
      } else {
        clearInterval(clockInterval);
        App.state.clockRunning = false;
        updateClockDisplay();
        App.showToast('⏰ 本篇限时倒计时结束！建议立即核对答案与证据句');
      }
    }, 1000);
  }

  /* ==================== 五步切换与 UI 同步 ==================== */
  function setStudioStep(step) {
    App.state.step = step;
    clearInterval(skimInterval);
    if (step === 'skim') {
      App.state.rtab = 'map';
      App.state.skimSecLeft = 90;
      startSkimCountdown();
    } else if (step === 'exam') {
      App.state.rtab = 'questions';
    } else if (step === 'xray') {
      App.state.xray.syntax = true;
      App.state.xray.ref = true;
      App.state.xray.evidence = true;
      App.state.xray.tone = true;
      App.state.rtab = 'questions';
    } else if (step === 'transfer') {
      App.state.xray.syntax = true;
      App.state.rtab = 'map';
    } else if (step === 'review') {
      App.state.xray.evidence = true;
      App.state.rtab = 'questions';
    }
    syncStepUi();
    syncXrayButtons();
    renderReader();
    renderRightPanel();
  }

  function syncStepUi() {
    document.querySelectorAll('#studio-steps-bar .studio-step-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.step === App.state.step);
    });
    const nextBtn = $('btn-studio-next-step');
    if (nextBtn) nextBtn.textContent = STEP_NEXT_LABELS[App.state.step] || '下一步 →';
  }

  function syncXrayButtons() {
    const x = App.state.xray;
    const setCls = (id, on, cls) => {
      const el = $(id);
      if (!el) return;
      el.className = 'xray-chip' + (on ? ` ${cls}` : '');
    };
    setCls('toggle-syntax', x.syntax, 'on-purple');
    setCls('toggle-ref', x.ref, 'on-purple');
    setCls('toggle-evidence', x.evidence, 'on-mint');
    setCls('toggle-tone', x.tone, 'on-amber');
    setCls('toggle-bilingual', x.bilingual, 'on-blue');
  }

  function syncHlButtons() {
    document.querySelectorAll('#hl-color-bar .hl-dot-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.hl === App.state.hlColor);
    });
  }

  /* ==================== 左侧真题行号试卷渲染 ==================== */
  function splitSentences(text) {
    const raw = String(text || '').trim();
    if (!raw) return [];
    const matches = raw.match(/[^.!?]+[.!?]+(?:"|”)?|\S+$/g);
    return matches ? matches.map((s) => s.trim()).filter(Boolean) : [raw];
  }

  function buildVocabLookup(passage) {
    const map = new Map();
    App.getAllVocabPool().forEach((v) => map.set(v.word.toLowerCase(), v));
    (passage.vocab || []).forEach((v) => map.set(v.word.toLowerCase(), v));
    return map;
  }

  function tokenizeSentenceHtml(sentText, para, vocabMap, passage) {
    const toneList = (para.toneWords || []).map((w) => w.toLowerCase());
    const refList = (para.refTargets || []).map((r) => r.pronoun.toLowerCase());
    const activeAntecedent = (() => {
      if (!App.state.activeRefPronoun) return '';
      const found = (para.refTargets || []).find((r) => r.pronoun.toLowerCase() === App.state.activeRefPronoun.toLowerCase());
      return found ? found.antecedent.toLowerCase() : '';
    })();

    // 将英文句子按词与非词符号切分，并赋予可点击查词 token
    const tokens = sentText.split(/([A-Za-z]+(?:[-'][A-Za-z]+)*)/g);
    return tokens.map((tok) => {
      if (!/^[A-Za-z]/.test(tok)) return esc(tok);
      const low = tok.toLowerCase();
      const classes = ['rd-word'];
      if (vocabMap.has(low)) classes.push('vocab-hit');
      if (App.state.xray.tone && toneList.some((tw) => tw.includes(low) && low.length >= 3)) {
        classes.push('tone-hit');
      }
      if (App.state.xray.ref && refList.some((rp) => rp.split(/\s+/).includes(low) && low.length >= 2)) {
        classes.push('ref-hit');
      }
      if (App.state.xray.ref && activeAntecedent && activeAntecedent.includes(low) && low.length >= 4) {
        classes.push('ref-antecedent');
      }
      return `<span class="${classes.join(' ')}" data-word="${esc(tok)}">${esc(tok)}</span>`;
    }).join('');
  }

  function renderReader() {
    const p = App.state.currentPassage;
    const container = $('studio-reader-body');
    if (!p || !container) return;

    const vocabMap = buildVocabLookup(p);
    const hlStore = (App.store.highlights && App.store.highlights[p.id]) || {};
    const noteStore = (App.store.notes && App.store.notes[p.id]) || {};
    const isSkim = App.state.step === 'skim';

    const skimBannerHtml = isSkim ? `
      <div class="skim-banner">
        <div>
          <div style="font-size:17px;font-weight:800;color:#1d4ed8;">👀 Step 1 · 90 秒骨架掠读模式（已自动高亮每段首句）</div>
          <div style="font-size:14.5px;color:#475569;margin-top:3px;">HKDSE 考场铁律：先扫标题与段首句摸清全文脉络与立场，切忌逐字纠结生词！右侧已同步展开段落结构图。</div>
        </div>
        <div class="skim-timer-pill">⏳ <span id="skim-timer-val">${App.state.skimSecLeft}s</span></div>
      </div>` : '';

    const headerHtml = `
      <div class="paper-header-box">
        <div class="paper-meta-row">
          <span class="rd-badge-pill">${esc(p.taskLabel || p.part)}</span>
          <span class="rd-badge-pill purple">${esc(p.textType)}</span>
          <span class="rd-badge-pill amber">${esc(p.category)}</span>
          <span style="margin-left:auto;font-size:14px;color:#64748b;font-weight:700;">作者基调：${esc(p.authorTone)}</span>
        </div>
        <div class="paper-title-en">${esc(p.titleEn)}</div>
        <div class="paper-title-zh">${esc(p.titleZh)}</div>
      </div>`;

    const parasHtml = p.paragraphs.map((para, pIdx) => {
      const sents = splitSentences(para.en);
      // 找出本段对应的题目证据与长难句
      const paraQuestions = (p.questions || []).filter((q) => q.paraIdx === pIdx);
      const paraSyntax = (p.syntaxHighlights || []).filter((sh) => sh.paraIdx === pIdx);

      const sentsHtml = sents.map((sText, sIdx) => {
        const sKey = `${pIdx}_${sIdx}`;
        const userHl = hlStore[sKey] || '';
        const matchedQs = paraQuestions.filter((q) => {
          const ev = String(q.evidence || '').toLowerCase();
          return ev && (sText.toLowerCase().includes(ev.slice(0, 26)) || ev.includes(sText.toLowerCase().slice(0, 26)));
        });
        const isSyntaxSent = paraSyntax.some((sh) => sText.toLowerCase().includes(String(sh.sentence || '').toLowerCase().slice(0, 28)));

        const cls = ['sent-span'];
        if (userHl) cls.push(`hl-${userHl}`);
        if (App.state.xray.evidence && matchedQs.length) cls.push('is-evidence');
        if (App.state.xray.syntax && isSyntaxSent) cls.push('is-syntax-target');
        if (isSkim) cls.push(sIdx === 0 ? 'is-skim-focus' : 'is-skim-dim');

        const evBadges = (App.state.xray.evidence && matchedQs.length)
          ? matchedQs.map((q) => `<span class="ev-inline-badge" data-jump-q="${esc(q.id)}" title="点击跳转到右侧对应题目">${esc(q.id.toUpperCase())}</span>`).join('')
          : '';

        return `<span class="${cls.join(' ')}" data-sent-key="${sKey}" data-para-idx="${pIdx}" data-raw-sent="${esc(sText)}">${evBadges}${tokenizeSentenceHtml(sText, para, vocabMap, p)}</span> `;
      }).join('');

      const refBarHtml = (App.state.xray.ref && para.refTargets && para.refTargets.length) ? `
        <div class="ref-trace-bar">
          <span style="font-size:13.5px;font-weight:800;color:#6d28d9;">🔗 指代溯源（点击高亮先行词）：</span>
          ${para.refTargets.map((r) => {
            const act = App.state.activeRefPronoun === r.pronoun;
            return `<button type="button" class="ref-pill-btn ${act ? 'active' : ''}" data-trace-ref="${esc(r.pronoun)}" data-para-idx="${pIdx}">"${esc(r.pronoun)}" → ${esc(r.antecedent)}</button>`;
          }).join('')}
          ${(() => {
            const activeObj = para.refTargets.find((r) => r.pronoun === App.state.activeRefPronoun);
            return activeObj ? `<div style="width:100%;font-size:13.5px;color:#4c1d95;margin-top:2px;">💡 语法校验：${esc(activeObj.note)}</div>` : '';
          })()}
        </div>` : '';

      const syntaxCardsHtml = (App.state.xray.syntax && paraSyntax.length) ? paraSyntax.map((sh) => `
        <div class="inline-syntax-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <span style="font-size:14.5px;font-weight:800;color:#6d28d9;">🧩 长难句主干 X-Ray 透视</span>
            <button type="button" class="mini-act-btn" data-send-to-onion="${esc(sh.sentence)}">🧅 送入剥洋葱实验室</button>
          </div>
          <div style="font-size:15.5px;color:#1e3a8a;font-weight:700;margin-bottom:6px;">
            <span class="syn-pill core">SVO 主干</span> ${esc(sh.coreSkeleton)}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
            ${(sh.clauses || []).map((c) => `
              <span class="syn-pill ${c.isCore ? 'core' : 'mod'}" title="${esc(c.note)}">${esc(c.role)}：${esc(c.zh)}</span>
            `).join('')}
          </div>
          <div style="font-size:14px;color:#475569;">📝 Paper 2 仿写骨架：<b>${esc(sh.writingTemplate)}</b></div>
        </div>`).join('') : '';

      const zhHtml = App.state.xray.bilingual
        ? `<div class="para-zh"><b>第 ${pIdx + 1} 段精译：</b>${esc(para.zh)}</div>`
        : '';

      const userNote = noteStore[pIdx] || '';
      const noteHtml = userNote ? `
        <div class="para-note-chip">
          <span>📌 <b>我的批注：</b>${esc(userNote)}</span>
          <button type="button" class="mini-act-btn" data-open-note="${pIdx}">编辑</button>
        </div>` : '';

      return `
        <article class="para-block ${App.state.activeParaIdx === pIdx ? 'active-para' : ''}" id="para-block-${pIdx}" data-para-idx="${pIdx}">
          <div class="para-gutter">
            <span class="para-num-badge">P${pIdx + 1}</span>
            <span class="para-line-num">L${para.lineStart || (pIdx * 8 + 1)}</span>
          </div>
          <div>
            <div class="para-top-meta">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="para-role-pill">${esc(para.roleTag || `第 ${pIdx + 1} 段`)}</span>
                ${(isSkim || App.state.xray.bilingual) ? `<span style="font-size:14px;color:#475569;font-weight:600;">${esc(para.mainIdeaZh)}</span>` : ''}
              </div>
              <div class="para-actions-mini">
                <button type="button" class="mini-act-btn" data-speak-para="${pIdx}" title="神经语音朗读本段">🔊 朗读</button>
                <button type="button" class="mini-act-btn" data-open-note="${pIdx}" title="为本段添加笔记批注">📝 批注</button>
              </div>
            </div>
            <div class="para-en selectable-text">${sentsHtml}</div>
            ${zhHtml}
            ${refBarHtml}
            ${syntaxCardsHtml}
            ${noteHtml}
          </div>
        </article>`;
    }).join('');

    container.innerHTML = skimBannerHtml + headerHtml + parasHtml;
  }

  /* ==================== 右侧栏渲染（实战题 / 脉络与改写 / AI 伴读 / 批注） ==================== */
  function renderRightPanel() {
    const p = App.state.currentPassage;
    const body = $('studio-right-body');
    if (!p || !body) return;

    document.querySelectorAll('#studio-right-tabs .right-tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.rtab === App.state.rtab);
    });

    const meta = $('studio-right-meta');
    if (App.state.submitted) {
      const scoreObj = App.store.passageScores[p.id];
      meta.textContent = scoreObj ? `得分 ${scoreObj.score}/${scoreObj.max} · ${scoreObj.level}` : '已判卷';
      meta.style.color = '#059669';
    } else {
      meta.textContent = `共 ${(p.questions || []).length} 题`;
      meta.style.color = '#2563eb';
    }

    if (App.state.step === 'transfer' && App.state.rtab === 'map') {
      renderTransferLab(p, body);
      return;
    }
    if (App.state.step === 'review' && App.state.rtab === 'questions') {
      renderReviewSummary(p, body);
      return;
    }

    if (App.state.rtab === 'questions') renderQuestionsTab(p, body);
    else if (App.state.rtab === 'map') renderMapAndParaphraseTab(p, body);
    else if (App.state.rtab === 'ai') renderAiTutorTab(p, body);
    else if (App.state.rtab === 'notes') renderNotesTab(p, body);
  }

  function renderQuestionsTab(p, body) {
    const qs = p.questions || [];
    const cardsHtml = qs.map((q, idx) => {
      const meta = QTYPE_LABELS[q.type] || { text: q.type, cls: '' };
      const uVal = App.state.userAnswers[q.id] || '';
      const isSub = App.state.submitted;
      const grade = App.state.aiGrades[q.id];
      const checkObj = isSub ? evaluateSingleQuestion(q, uVal) : null;
      const cardState = isSub ? (checkObj.isCorrect ? 'correct' : 'wrong') : '';
      const focusedCls = App.state.activeQuestionId === q.id ? 'focused' : '';

      let inputHtml = '';
      if (q.type === 'mcq' || q.type === 'matching') {
        inputHtml = `<div class="q-opt-list">${(q.options || []).map((opt) => {
          const letter = opt.trim().charAt(0).toUpperCase();
          let cls = 'q-opt-btn';
          if (uVal === letter) cls += ' selected';
          if (isSub && letter === String(q.answer).toUpperCase()) cls += ' is-right';
          else if (isSub && uVal === letter && letter !== String(q.answer).toUpperCase()) cls += ' is-wrong';
          return `<button type="button" class="${cls}" data-q-pick="${esc(q.id)}" data-val="${letter}">${esc(opt)}</button>`;
        }).join('')}</div>`;
      } else if (q.type === 'tfng') {
        inputHtml = `<div class="tfng-row">${[
          { k: 'T', l: 'True (正确)' },
          { k: 'F', l: 'False (矛盾)' },
          { k: 'NG', l: 'Not Given (未提)' }
        ].map((item) => {
          let cls = 'tfng-btn';
          if (uVal === item.k) cls += ' selected';
          if (isSub && item.k === q.answer) cls += ' is-right';
          else if (isSub && uVal === item.k && item.k !== q.answer) cls += ' is-wrong';
          return `<button type="button" class="${cls}" data-q-pick="${esc(q.id)}" data-val="${item.k}">${item.l}</button>`;
        }).join('')}</div>`;
      } else if (q.type === 'cloze' || q.type === 'reference' || q.type === 'vocab_ctx') {
        inputHtml = `
          ${q.posHint ? `<div style="font-size:13.5px;color:#047857;font-weight:700;margin-bottom:6px;">💡 语法提示：${esc(q.posHint)}</div>` : ''}
          <input type="text" class="q-input" data-q-input="${esc(q.id)}" value="${esc(uVal)}" placeholder="输入精确英文单词或短语...">`;
      } else {
        const lift = uVal ? App.detectBlindLifting(uVal, q.evidence || '') : { risk: false };
        inputHtml = `
          <textarea class="q-textarea" data-q-input="${esc(q.id)}" placeholder="用你自己的英文同义改写简洁作答（严禁整句盲抄原文）...">${esc(uVal)}</textarea>
          ${lift.risk ? `<div class="blind-warn-pill">⚠️ 防盲抄探测仪：当前作答与原文重合度 ${lift.ratio}%，建议更换核心动词/名词避免 HKEAA 扣分！</div>` : ''}
          <div style="display:flex;justify-content:flex-end;margin-top:8px;">
            <button type="button" class="mini-act-btn" data-ai-grade-q="${esc(q.id)}" style="border-color:#d8b4fe;color:#6d28d9;">🤖 AI 阅卷官即时精批</button>
          </div>`;
      }

      const explainHtml = (isSub || grade) ? `
        <div class="q-explain-box">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
            <b style="color:${checkObj && checkObj.isCorrect ? '#059669' : '#be123c'};">
              ${grade ? `🤖 AI 阅卷官：${grade.score}/${grade.maxScore} 分（${esc(grade.verdict)}）` : (checkObj.isCorrect ? '✓ 回答正确' : `✕ 参考答案：${esc(q.answer)}`)}
            </b>
            <button type="button" class="mini-act-btn" data-locate-para="${q.paraIdx}" data-locate-q="${esc(q.id)}">🔍 定位原文证据</button>
          </div>
          ${grade ? `
            <div style="margin-bottom:4px;"><b>亮点：</b>${esc(grade.strength)}</div>
            <div style="margin-bottom:4px;"><b>提分点：</b>${esc(grade.gap)}</div>
            ${grade.blindLiftingRisk ? `<div class="blind-warn-pill" style="margin:4px 0;">🚫 ${esc(grade.blindLiftingNote)}</div>` : ''}
            <div style="margin-top:6px;padding:8px 10px;border-radius:10px;background:#f0fdf4;color:#065f46;"><b>5** 满分示范：</b>${esc(grade.modelAnswer)}</div>
          ` : ''}
          <div style="margin-top:6px;">${esc(q.explanation)}</div>
        </div>` : '';

      return `
        <div class="q-card ${cardState} ${focusedCls}" id="q-card-${esc(q.id)}">
          <div class="q-head">
            <div style="display:flex;align-items:center;gap:8px;">
              <span style="font-size:16px;font-weight:800;color:#1e293b;">Q${idx + 1}</span>
              <span class="q-type-tag ${meta.cls}">${meta.text}</span>
              <span style="font-size:13px;color:#64748b;font-weight:700;">${q.marks || 1} 分 · 对应 P${(q.paraIdx || 0) + 1}</span>
            </div>
            <button type="button" class="mini-act-btn" data-locate-para="${q.paraIdx}" data-locate-q="${esc(q.id)}" title="在左侧高亮定位所在段落">📍 第 ${(q.paraIdx || 0) + 1} 段</button>
          </div>
          <div class="q-prompt">${esc(q.prompt)}</div>
          ${inputHtml}
          ${explainHtml}
        </div>`;
    }).join('');

    const footerBtn = !App.state.submitted
      ? `<button type="button" class="rd-pill-btn primary" id="btn-submit-exam" style="width:100%;height:52px;font-size:18px;margin-top:4px;">✓ 提交交卷 · 解锁双向证据定位与 AI 批改</button>`
      : `<div style="display:flex;gap:10px;margin-top:6px;">
          <button type="button" class="rd-pill-btn" id="btn-retry-exam" style="flex:1;">↺ 重做本题</button>
          <button type="button" class="rd-pill-btn purple" id="btn-goto-xray" style="flex:1.4;">🔬 开启全篇 X-Ray 深度精解 →</button>
        </div>`;

    body.innerHTML = cardsHtml + footerBtn;
  }

  function renderMapAndParaphraseTab(p, body) {
    const toneNodes = (p.toneArc || []).map((t, i) => `
      <div class="tone-node">
        <div class="tone-node-idx">阶段 ${i + 1}</div>
        <div class="tone-node-lbl">${esc(t)}</div>
      </div>`).join('');

    const paraCards = p.paragraphs.map((pr, i) => `
      <div class="q-card" style="padding:13px 16px;margin-bottom:10px;cursor:pointer;" data-locate-para="${i}">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
          <span class="para-role-pill">P${i + 1} · ${esc(pr.roleTag)}</span>
          <span style="font-size:13px;color:#2563eb;font-weight:700;">点击跳转原文 →</span>
        </div>
        <div style="font-size:15.5px;font-weight:700;color:#1e293b;line-height:1.5;">${esc(pr.mainIdeaZh)}</div>
      </div>`).join('');

    const paraMirror = (p.paraphrases || []).map((pm) => `
      <div class="paraphrase-card">
        <div class="para-orig">📄 ${esc(pm.original)}</div>
        <div style="text-align:center;color:#7c3aed;font-weight:800;">⇄</div>
        <div class="para-exam">🎯 ${esc(pm.examVersion)}</div>
        <div class="para-note-sm">💡 命题规律：${esc(pm.note)}</div>
      </div>`).join('');

    body.innerHTML = `
      <div style="margin-bottom:16px;">
        <div style="font-size:17px;font-weight:800;color:#1e293b;margin-bottom:6px;">📈 作者立场与情感曲线</div>
        <div style="font-size:14.5px;color:#6d28d9;font-weight:700;margin-bottom:6px;">基调定位：${esc(p.authorTone)}</div>
        <div class="tone-arc-row">${toneNodes}</div>
      </div>
      <div style="margin-bottom:18px;">
        <div style="font-size:17px;font-weight:800;color:#1e293b;margin-bottom:10px;">🗺️ 段落骨架逻辑地图</div>
        ${paraCards}
      </div>
      <div>
        <div style="font-size:17px;font-weight:800;color:#1e293b;margin-bottom:10px;">🔄 Paper 1 同义改写对镜（原文 ⇄ 考题）</div>
        ${paraMirror}
      </div>`;
  }

  function renderTransferLab(p, body) {
    const list = p.syntaxHighlights || [];
    body.innerHTML = `
      <div class="hub-prescription-box" style="margin-bottom:16px;">
        <div class="hub-pres-head"><span>✍️ Step 4 · 读以致写：Paper 1 → Paper 2 5** 句型迁移</span></div>
        <div class="hub-pres-text">从本文精选最高含金量的句型骨架，亲手造一句香港生活或社会议题英文，点击即可请 AI 阅卷官按 DSE 写作标准即时点评！</div>
      </div>
      ${list.map((sh, idx) => `
        <div class="q-card">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
            <span class="rd-badge-pill purple">黄金句型 #${idx + 1} · 源自 P${(sh.paraIdx || 0) + 1}</span>
            <button type="button" class="mini-act-btn" data-send-to-onion="${esc(sh.sentence)}">🧅 洋葱实验室拆解</button>
          </div>
          <div style="font-family:Georgia,serif;font-size:16.5px;color:#1e293b;line-height:1.6;margin-bottom:8px;">${esc(sh.sentence)}</div>
          <div style="padding:10px 12px;border-radius:12px;background:#f5f3ff;font-size:14.5px;color:#4c1d95;margin-bottom:8px;">
            <b>万能仿写公式：</b>${esc(sh.writingTemplate)}
          </div>
          <div style="font-size:14.5px;color:#065f46;background:#ecfdf5;padding:9px 12px;border-radius:12px;margin-bottom:10px;">
            <b>5** 范例参考：</b>${esc(sh.sampleImitation)}
          </div>
          <textarea class="q-textarea" id="imitate-input-${idx}" placeholder="套用上方公式，写一句属于你自己的 DSE Paper 2 作文高分句..."></textarea>
          <div style="display:flex;justify-content:flex-end;margin-top:8px;">
            <button type="button" class="rd-pill-btn purple" style="height:38px;font-size:14.5px;" data-grade-imitate="${idx}">✨ AI 润色并打分</button>
          </div>
          <div id="imitate-feedback-${idx}" style="margin-top:8px;"></div>
        </div>`).join('')}`;
  }

  function renderReviewSummary(p, body) {
    const scoreObj = App.store.passageScores[p.id];
    const done = App.store.completedPassageIds.includes(p.id);
    const colCnt = (p.vocab || []).filter((v) => App.store.collectedVocab.some((c) => c.word.toLowerCase() === v.word.toLowerCase())).length;

    body.innerHTML = `
      <div class="q-card" style="background:linear-gradient(135deg,#eef5ff 0%,#f5f0ff 100%);border-color:#c7d9ff;">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <span class="rd-badge-pill">🏁 Step 5 · 本篇精读复盘报告</span>
          <span class="rd-badge-pill mint">${done ? '✓ 已计入精读档案' : '待归档'}</span>
        </div>
        <h3 style="margin:12px 0 6px;font-size:24px;color:#1e293b;">${esc(p.titleZh)}</h3>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0;">
          <div class="hub-stat-tile">
            <div class="hub-stat-val">${scoreObj ? `${scoreObj.score}/${scoreObj.max}` : '--'}</div>
            <div class="hub-stat-lbl">实战得分</div>
          </div>
          <div class="hub-stat-tile">
            <div class="hub-stat-val purple">${scoreObj ? scoreObj.level : App.estimateDseLevel()}</div>
            <div class="hub-stat-lbl">本篇表现</div>
          </div>
          <div class="hub-stat-tile">
            <div class="hub-stat-val mint">${colCnt}/${(p.vocab || []).length}</div>
            <div class="hub-stat-lbl">本篇收录词汇</div>
          </div>
        </div>
        <div style="font-size:15px;color:#334155;line-height:1.6;">
          建议顺手把本篇剩余高频语境词一键收入「语境词库」，之后可在 SRS 翻转闪卡中巩固复习！
        </div>
        <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap;">
          <button type="button" class="rd-pill-btn mint" id="btn-collect-all-passage-vocab" style="flex:1;">⭐ 一键收录本篇全部核心词</button>
          <button type="button" class="rd-pill-btn primary" id="btn-finish-to-report" style="flex:1;">📊 查看六维雷达与选卷建议</button>
        </div>
      </div>

      <div class="q-card">
        <div style="font-size:16.5px;font-weight:800;color:#1e293b;margin-bottom:10px;">📚 本篇核心语境词速览</div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${(p.vocab || []).map((v) => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:12px;background:#ffffff;border:1px solid #e2ecff;">
              <div>
                <b style="font-size:16px;color:#1e293b;">${esc(v.word)}</b>
                <span style="font-size:13.5px;color:#2563eb;margin-left:6px;">${esc(v.ipa)}</span>
                <span style="font-size:14px;color:#475569;margin-left:8px;">${esc(v.pos)} ${esc(v.zh)}</span>
              </div>
              <button type="button" class="mini-act-btn" data-speak-word="${esc(v.word)}">🔊</button>
            </div>`).join('')}
        </div>
      </div>`;
  }

  function renderAiTutorTab(p, body) {
    const quickQs = [
      '用 3 句话梳理全文逻辑架构',
      '分析作者的语气与反讽手法',
      '提炼 2 个可用于 Paper 2 作文的高分表达',
      `深度拆解第 ${App.state.activeParaIdx + 1} 段的关键考点`
    ];
    body.innerHTML = `
      <div class="ai-chat-wrap">
        <div class="ai-quick-prompts" id="ai-quick-prompts">
          ${quickQs.map((q) => `<button type="button" class="ai-chip-q" data-quick-ask="${esc(q)}">${esc(q)}</button>`).join('')}
        </div>
        <div class="ai-chat-stream" id="ai-chat-stream">
          ${App.state.chatHistory.map((m) => `
            <div class="chat-bubble ${m.role}">
              ${m.tag ? `<div style="font-size:12.5px;font-weight:800;color:#7c3aed;margin-bottom:4px;">🏷️ ${esc(m.tag)}</div>` : ''}
              <div>${esc(m.text)}</div>
              ${m.quote ? `<div style="margin-top:6px;padding:7px 10px;border-radius:10px;background:#ffffff;border-left:3px solid #2563eb;font-family:Georgia,serif;font-size:14px;color:#334155;">“${esc(m.quote)}”</div>` : ''}
            </div>`).join('')}
        </div>
        <div class="ai-chat-input-row">
          <input type="text" class="q-input" id="ai-chat-input" placeholder="向 AI 精读导师追问任何词句、题目或推理逻辑...">
          <button type="button" class="rd-pill-btn purple" id="btn-ai-chat-send" style="height:46px;">发送</button>
        </div>
      </div>`;
    const stream = $('ai-chat-stream');
    if (stream) stream.scrollTop = stream.scrollHeight;
  }

  function renderNotesTab(p, body) {
    const noteStore = (App.store.notes && App.store.notes[p.id]) || {};
    const hlStore = (App.store.highlights && App.store.highlights[p.id]) || {};
    const noteEntries = Object.entries(noteStore).filter(([, txt]) => txt && txt.trim());
    const hlCount = Object.keys(hlStore).length;

    body.innerHTML = `
      <div class="hub-prescription-box" style="margin-bottom:14px;">
        <div class="hub-pres-head"><span>📌 本篇标注统计</span><span>荧光笔 ${hlCount} 句 · 批注 ${noteEntries.length} 条</span></div>
        <div class="hub-pres-text">所有荧光笔划线与段落批注都会自动保存在本地，下次复习打开即现。</div>
      </div>
      ${noteEntries.length ? noteEntries.map(([idx, txt]) => `
        <div class="q-card" style="background:#fffdf5;border-color:#fde68a;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
            <span class="rd-badge-pill amber">第 ${Number(idx) + 1} 段批注</span>
            <div style="display:flex;gap:6px;">
              <button type="button" class="mini-act-btn" data-locate-para="${Number(idx)}">定位段落</button>
              <button type="button" class="mini-act-btn" data-open-note="${Number(idx)}">编辑</button>
            </div>
          </div>
          <div style="font-size:15.5px;color:#334155;line-height:1.58;">${esc(txt)}</div>
        </div>`).join('') : `
        <div style="text-align:center;padding:48px 20px;color:#64748b;">
          <div style="font-size:19px;font-weight:700;color:#334155;margin-bottom:6px;">还没有写下段落批注</div>
          <div style="font-size:15px;">点击左侧任意段落右上角的「📝 批注」即可记录你的段意与考场线索！</div>
        </div>`}`;
  }

  /* ==================== 判题与雷达能力更新 ==================== */
  function evaluateSingleQuestion(q, userVal) {
    const ans = String(userVal || '').trim();
    const low = ans.toLowerCase();
    if (q.type === 'mcq' || q.type === 'matching' || q.type === 'tfng') {
      const ok = low === String(q.answer || '').trim().toLowerCase();
      return { isCorrect: ok, earned: ok ? (q.marks || 1) : 0 };
    }
    if (q.type === 'cloze' || q.type === 'reference' || q.type === 'vocab_ctx') {
      const acc = (q.accept || [q.answer]).map((a) => String(a).toLowerCase().trim());
      const ok = acc.some((a) => low === a || (q.type === 'reference' && low.length >= 6 && (low.includes(a) || a.includes(low))));
      return { isCorrect: ok, earned: ok ? (q.marks || 1) : 0 };
    }
    // 简答/修辞题：优先取 AI 批改分，否则按关键词命中估算
    if (App.state.aiGrades[q.id]) {
      const g = App.state.aiGrades[q.id];
      return { isCorrect: g.score >= g.maxScore, earned: g.score };
    }
    const kws = q.keywords || [];
    let hits = 0;
    kws.forEach((k) => { if (low.includes(String(k).toLowerCase())) hits += 1; });
    const earned = hits >= 2 ? (q.marks || 2) : (hits === 1 ? 1 : 0);
    return { isCorrect: earned >= (q.marks || 2), earned };
  }

  async function submitExamAnswers() {
    const p = App.state.currentPassage;
    if (!p) return;
    App.state.submitted = true;
    App.state.xray.evidence = true;
    syncXrayButtons();

    let total = 0;
    let maxTotal = 0;
    const dimMap = { mcq: 'detail', tfng: 'inference', reference: 'syntax', cloze: 'paraphrase', vocab_ctx: 'paraphrase', matching: 'mainIdea', short: 'paraphrase', figurative: 'tone' };

    for (const q of (p.questions || [])) {
      const m = q.marks || 1;
      maxTotal += m;
      const uVal = App.state.userAnswers[q.id] || '';
      if ((q.type === 'short' || q.type === 'figurative') && uVal.trim() && !App.state.aiGrades[q.id]) {
        const g = await App.AI.gradeOpenAnswer({
          questionPrompt: q.prompt,
          qType: q.type,
          evidenceText: q.evidence,
          referenceAnswer: q.answer,
          keywords: q.keywords,
          studentAnswer: uVal,
          maxMarks: m
        });
        App.state.aiGrades[q.id] = g;
      }
      const res = evaluateSingleQuestion(q, uVal);
      total += res.earned;
      const dim = dimMap[q.type] || 'detail';
      App.bumpRadar(dim, res.isCorrect ? 2 : -1);
      if (!res.isCorrect) {
        App.recordWrongQuestion({
          passageId: p.id,
          passageTitle: p.titleZh,
          qId: q.id,
          qType: (QTYPE_LABELS[q.type] && QTYPE_LABELS[q.type].text) || q.type,
          prompt: q.prompt,
          userAns: uVal || '(未作答)',
          rightAns: q.answer,
          explanation: q.explanation
        });
      }
    }

    const pct = maxTotal ? Math.round((total / maxTotal) * 100) : 0;
    const lvl = pct >= 90 ? 'Lv 5**' : (pct >= 78 ? 'Lv 5*' : (pct >= 66 ? 'Lv 5' : (pct >= 52 ? 'Lv 4' : 'Lv 3')));
    App.store.passageScores[p.id] = { score: total, max: maxTotal, pct, level: lvl, ts: Date.now() };
    if (!App.store.completedPassageIds.includes(p.id)) {
      App.store.completedPassageIds.push(p.id);
    }
    App.saveStore();
    renderReader();
    renderRightPanel();
    App.showToast(`🎉 判卷完成！本篇得分 ${total}/${maxTotal}（${lvl}），已点亮全部原文证据句`);
  }

  /* ==================== 点词即查语境浮窗 ==================== */
  function openWordPopover(wordStr, rawSentence, targetEl) {
    const p = App.state.currentPassage;
    const pop = $('word-popover');
    if (!pop || !p) return;

    const cleanWord = String(wordStr || '').replace(/[^a-zA-Z-]/g, '');
    if (!cleanWord) return;
    const vocabMap = buildVocabLookup(p);
    const hit = vocabMap.get(cleanWord.toLowerCase());

    const obj = hit ? { ...hit, example: hit.example || rawSentence } : {
      word: cleanWord,
      ipa: '',
      pos: '语境词',
      zh: '点击下方「✨ AI 语境深解」获取结合本句的精准释义与同义替换',
      synonyms: [],
      rootTip: '建议结合上下文褒贬与标点线索推义',
      collocation: cleanWord,
      example: rawSentence,
      tag: p.part
    };
    App.state.popoverWordObj = obj;
    fillPopoverUi(obj);

    // 将浮窗智能定位在 2000×1200 平板屏幕范围内
    const scr = $('tablet-screen');
    const scrRect = scr.getBoundingClientRect();
    const tRect = targetEl.getBoundingClientRect();
    const scale = scrRect.width / 2000 || 1;
    let left = (tRect.left - scrRect.left) / scale;
    let top = (tRect.bottom - scrRect.top) / scale + 10;
    if (left + 420 > 1960) left = 1960 - 420;
    if (left < 30) left = 30;
    if (top + 280 > 1160) top = Math.max(80, (tRect.top - scrRect.top) / scale - 270);

    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
    pop.classList.add('open');
  }

  function fillPopoverUi(obj) {
    $('wp-word').textContent = obj.word;
    $('wp-ipa').textContent = obj.ipa || '';
    $('wp-zh').textContent = `${obj.pos ? obj.pos + ' ' : ''}${obj.zh}`;
    $('wp-syn').textContent = `🔄 DSE 同义替换：${(obj.synonyms && obj.synonyms.length) ? obj.synonyms.join(' / ') : '可点击 AI 语境深解补充'}`;
    $('wp-root').textContent = `🌱 记忆线索：${obj.rootTip || '结合上下文语境理解'}`;
    $('wp-colloc').textContent = `📌 高频搭配：${obj.collocation || obj.word}`;
  }

  /* ==================== 定位段落与双向证据高亮 ==================== */
  function locateParagraph(paraIdx, qId) {
    const idx = Math.max(0, Number(paraIdx) || 0);
    App.state.activeParaIdx = idx;
    if (qId) App.state.activeQuestionId = qId;
    document.querySelectorAll('.para-block').forEach((el) => {
      el.classList.toggle('active-para', Number(el.dataset.paraIdx) === idx);
    });
    const block = $(`para-block-${idx}`);
    if (block) {
      block.scrollIntoView({ behavior: 'smooth', block: 'center' });
      block.classList.remove('evidence-pulse');
      void block.offsetWidth;
      block.classList.add('evidence-pulse');
    }
  }

  /* ==================== AI 伴读发送消息 ==================== */
  async function sendTutorMessage(questionText) {
    const p = App.state.currentPassage;
    const text = String(questionText || '').trim();
    if (!p || !text) return;

    App.state.chatHistory.push({ role: 'user', text });
    App.state.chatHistory.push({ role: 'ai', text: '🤖 AI 精读导师正在翻阅原文寻找精确依据...' });
    renderRightPanel();

    const excerpt = p.paragraphs.map((pr, i) => `[P${i + 1}] ${pr.en}`).join('\n');
    const activeParaText = p.paragraphs[App.state.activeParaIdx] ? p.paragraphs[App.state.activeParaIdx].en : '';
    const reply = await App.AI.tutorQa({
      passageTitle: `${p.titleZh} (${p.titleEn})`,
      passageExcerpt: excerpt,
      activeParaText,
      userQuestion: text,
      history: App.state.chatHistory.slice(-6)
    });

    App.state.chatHistory.pop();
    App.state.chatHistory.push({
      role: 'ai',
      text: reply.answer || '建议结合原文段落转折句重新定位关键词。',
      quote: reply.evidenceQuote || '',
      tag: reply.dseSkillTag || 'AI 苏格拉底精读'
    });
    renderRightPanel();
  }

  /* ==================== 全篇连读 ==================== */
  function toggleFullRead() {
    const p = App.state.currentPassage;
    const btn = $('btn-read-full');
    if (!p) return;
    if (readingFullActive) {
      readingFullActive = false;
      App.Speech.stop();
      if (btn) btn.className = 'xray-chip';
      App.showToast('已暂停全篇伴读');
      return;
    }
    readingFullActive = true;
    if (btn) btn.className = 'xray-chip on-blue';
    const speakParaIdx = (idx) => {
      if (!readingFullActive || !App.state.currentPassage || idx >= p.paragraphs.length) {
        readingFullActive = false;
        if (btn) btn.className = 'xray-chip';
        return;
      }
      locateParagraph(idx);
      App.Speech.speak(p.paragraphs[idx].en, App.state.ttsVoice, () => {
        if (readingFullActive) setTimeout(() => speakParaIdx(idx + 1), 350);
      });
    };
    speakParaIdx(App.state.activeParaIdx || 0);
    App.showToast('🔊 开始逐段神经语音伴读');
  }

  /* ==================== 绑定所有精读工坊事件 ==================== */
  App.bindStudioEvents = function () {
    $('btn-studio-back').addEventListener('click', () => {
      stopTimers();
      App.Speech.stop();
      readingFullActive = false;
      $('word-popover').classList.remove('open');
      App.switchView('library');
    });

    $('btn-exam-clock').addEventListener('click', toggleExamClock);

    // 五步切换
    $('studio-steps-bar').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-step]');
      if (btn) setStudioStep(btn.dataset.step);
    });
    $('btn-studio-next-step').addEventListener('click', () => {
      const idx = STEP_ORDER.indexOf(App.state.step);
      if (idx < STEP_ORDER.length - 1) {
        setStudioStep(STEP_ORDER[idx + 1]);
      } else {
        stopTimers();
        App.Speech.stop();
        App.switchView('library');
      }
    });

    // X-Ray 透视层开关
    const bindXray = (id, key, label) => {
      $(id).addEventListener('click', () => {
        App.state.xray[key] = !App.state.xray[key];
        syncXrayButtons();
        renderReader();
        App.showToast(`${label}：${App.state.xray[key] ? '已开启' : '已关闭'}`);
      });
    };
    bindXray('toggle-syntax', 'syntax', '🧩 长难句主干透视');
    bindXray('toggle-ref', 'ref', '🔗 指代溯源追踪');
    bindXray('toggle-evidence', 'evidence', '🎯 考点证据定位');
    bindXray('toggle-tone', 'tone', '🔥 情感态度热力');
    bindXray('toggle-bilingual', 'bilingual', '🀄 逐段双语对照');

    // 4 色荧光笔切换
    $('hl-color-bar').addEventListener('click', (e) => {
      const b = e.target.closest('[data-hl]');
      if (!b) return;
      App.state.hlColor = b.dataset.hl;
      syncHlButtons();
      App.showToast(b.dataset.hl === 'none' ? '👆 已切回点词即查模式' : '🖍️ 荧光笔就绪：直接点击正文句子涂色');
    });

    $('btn-clear-hl').addEventListener('click', () => {
      const p = App.state.currentPassage;
      if (!p) return;
      App.store.highlights[p.id] = {};
      App.saveStore();
      renderReader();
      App.showToast('已清除本篇全部荧光笔标记');
    });

    $('btn-read-full').addEventListener('click', toggleFullRead);

    $('btn-focus-mode').addEventListener('click', () => {
      App.state.focusMode = !App.state.focusMode;
      $('studio-body-grid').classList.toggle('focus-reader', App.state.focusMode);
      $('btn-focus-mode').className = 'xray-chip' + (App.state.focusMode ? ' on-blue' : '');
    });

    // 护眼底色 / 字号 / 朗读口音
    $('paper-theme-seg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-paper]');
      if (!b) return;
      App.state.paperTheme = b.dataset.paper;
      $('paper-theme-seg').querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
      const surf = $('studio-reader-body');
      surf.classList.remove('paper-warm', 'paper-sage');
      if (b.dataset.paper === 'warm') surf.classList.add('paper-warm');
      if (b.dataset.paper === 'sage') surf.classList.add('paper-sage');
    });
    $('font-size-seg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-font]');
      if (!b) return;
      App.state.fontSize = b.dataset.font;
      $('font-size-seg').querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
      const surf = $('studio-reader-body');
      surf.classList.remove('font-sm', 'font-md', 'font-lg');
      surf.classList.add(`font-${b.dataset.font}`);
    });
    $('tts-accent-seg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-accent]');
      if (!b) return;
      App.state.ttsVoice = b.dataset.accent;
      $('tts-accent-seg').querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
      App.showToast(`已切换朗读口音：${b.textContent}`);
    });

    $('btn-ask-ai-quick').addEventListener('click', () => {
      App.state.rtab = 'ai';
      renderRightPanel();
    });

    // 右侧栏标签切换
    $('studio-right-tabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-rtab]');
      if (!b) return;
      App.state.rtab = b.dataset.rtab;
      renderRightPanel();
    });

    // 左侧阅读器事件委托：点词查词 / 荧光笔涂色 / 段落朗读 / 批注 / 指代追踪 / 跳题目 / 送入洋葱实验室
    $('studio-reader-body').addEventListener('click', (e) => {
      const p = App.state.currentPassage;
      if (!p) return;

      const speakBtn = e.target.closest('[data-speak-para]');
      if (speakBtn) {
        const idx = Number(speakBtn.dataset.speakPara);
        readingFullActive = false;
        $('btn-read-full').className = 'xray-chip';
        App.Speech.speak(p.paragraphs[idx].en, App.state.ttsVoice);
        App.showToast(`🔊 正在朗读第 ${idx + 1} 段`);
        return;
      }

      const noteBtn = e.target.closest('[data-open-note]');
      if (noteBtn) {
        const idx = Number(noteBtn.dataset.openNote);
        App.state.noteModalParaIdx = idx;
        $('note-modal-para-tag').textContent = `第 ${idx + 1} 段 · ${p.paragraphs[idx].roleTag}`;
        $('note-modal-textarea').value = ((App.store.notes[p.id] || {})[idx]) || '';
        $('modal-note').classList.add('open');
        return;
      }

      const traceBtn = e.target.closest('[data-trace-ref]');
      if (traceBtn) {
        const pr = traceBtn.dataset.traceRef;
        App.state.activeRefPronoun = App.state.activeRefPronoun === pr ? '' : pr;
        renderReader();
        return;
      }

      const jumpQ = e.target.closest('[data-jump-q]');
      if (jumpQ) {
        App.state.rtab = 'questions';
        App.state.activeQuestionId = jumpQ.dataset.jumpQ;
        renderRightPanel();
        const card = $(`q-card-${jumpQ.dataset.jumpQ}`);
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      const sendOnion = e.target.closest('[data-send-to-onion]');
      if (sendOnion) {
        App.openSyntaxLabWithSentence(sendOnion.dataset.sendToOnion);
        return;
      }

      const sentEl = e.target.closest('.sent-span');
      if (sentEl) {
        App.state.activeParaIdx = Number(sentEl.dataset.paraIdx || 0);
        if (App.state.hlColor !== 'none') {
          const sKey = sentEl.dataset.sentKey;
          App.store.highlights[p.id] = App.store.highlights[p.id] || {};
          if (App.store.highlights[p.id][sKey] === App.state.hlColor) {
            delete App.store.highlights[p.id][sKey];
          } else {
            App.store.highlights[p.id][sKey] = App.state.hlColor;
          }
          App.saveStore();
          renderReader();
          return;
        }
        const wordEl = e.target.closest('.rd-word');
        if (wordEl) {
          openWordPopover(wordEl.dataset.word, sentEl.dataset.rawSent, wordEl);
        }
      }
    });

    // 右侧栏交互委托
    $('studio-right-body').addEventListener('click', async (e) => {
      const p = App.state.currentPassage;
      if (!p) return;

      const pick = e.target.closest('[data-q-pick]');
      if (pick) {
        App.state.userAnswers[pick.dataset.qPick] = pick.dataset.val;
        renderRightPanel();
        return;
      }

      const loc = e.target.closest('[data-locate-para]');
      if (loc) {
        locateParagraph(loc.dataset.locatePara, loc.dataset.locateQ);
        return;
      }

      const noteBtn = e.target.closest('[data-open-note]');
      if (noteBtn) {
        const idx = Number(noteBtn.dataset.openNote);
        App.state.noteModalParaIdx = idx;
        $('note-modal-para-tag').textContent = `第 ${idx + 1} 段批注`;
        $('note-modal-textarea').value = ((App.store.notes[p.id] || {})[idx]) || '';
        $('modal-note').classList.add('open');
        return;
      }

      const sendOnion = e.target.closest('[data-send-to-onion]');
      if (sendOnion) {
        App.openSyntaxLabWithSentence(sendOnion.dataset.sendToOnion);
        return;
      }

      const aiGradeBtn = e.target.closest('[data-ai-grade-q]');
      if (aiGradeBtn) {
        const q = (p.questions || []).find((x) => x.id === aiGradeBtn.dataset.aiGradeQ);
        if (!q) return;
        const ans = App.state.userAnswers[q.id] || '';
        if (!ans.trim()) { App.showToast('请先输入英文作答，再召唤 AI 阅卷官批改'); return; }
        aiGradeBtn.textContent = '🤖 阅卷中...';
        aiGradeBtn.disabled = true;
        const g = await App.AI.gradeOpenAnswer({
          questionPrompt: q.prompt, qType: q.type, evidenceText: q.evidence,
          referenceAnswer: q.answer, keywords: q.keywords, studentAnswer: ans, maxMarks: q.marks || 2
        });
        App.state.aiGrades[q.id] = g;
        renderRightPanel();
        return;
      }

      const gradeImitateBtn = e.target.closest('[data-grade-imitate]');
      if (gradeImitateBtn) {
        const idx = Number(gradeImitateBtn.dataset.gradeImitate);
        const sh = (p.syntaxHighlights || [])[idx];
        const inp = $(`imitate-input-${idx}`);
        const fb = $(`imitate-feedback-${idx}`);
        if (!sh || !inp || !fb) return;
        if (!inp.value.trim()) { App.showToast('请先写一句你的仿写句子！'); return; }
        fb.innerHTML = '<div class="q-explain-box">🤖 AI 写作教练正在逐词精批你的仿写...</div>';
        const g = await App.AI.gradeOpenAnswer({
          questionPrompt: `Imitate this HKDSE 5** sentence structure: ${sh.writingTemplate}`,
          qType: 'imitation',
          evidenceText: sh.sentence,
          referenceAnswer: sh.sampleImitation,
          keywords: [],
          studentAnswer: inp.value.trim(),
          maxMarks: 5
        });
        App.store.clausesCracked += 1;
        App.bumpRadar('syntax', 2);
        App.saveStore();
        fb.innerHTML = `
          <div class="q-explain-box">
            <b>✨ 仿写评分：${g.score}/${g.maxScore}（${esc(g.verdict)}）</b><br>
            <div><b>点评：</b>${esc(g.strength)} ${esc(g.gap)}</div>
            <div style="margin-top:5px;color:#065f46;"><b>5** 润色示范：</b>${esc(g.modelAnswer)}</div>
          </div>`;
        return;
      }

      if (e.target.id === 'btn-submit-exam') { submitExamAnswers(); return; }
      if (e.target.id === 'btn-retry-exam') {
        App.state.submitted = false;
        App.state.userAnswers = {};
        App.state.aiGrades = {};
        renderRightPanel();
        return;
      }
      if (e.target.id === 'btn-goto-xray') { setStudioStep('xray'); return; }
      if (e.target.id === 'btn-collect-all-passage-vocab') {
        let added = 0;
        (p.vocab || []).forEach((v) => { if (App.addVocabWord({ ...v, tag: p.part })) added += 1; });
        App.showToast(added ? `⭐ 已新增收录 ${added} 个本篇核心语境词` : '本篇核心词已全部在词库中');
        renderRightPanel();
        return;
      }
      if (e.target.id === 'btn-finish-to-report') { App.openReportView(); return; }

      const spkW = e.target.closest('[data-speak-word]');
      if (spkW) { App.Speech.speak(spkW.dataset.speakWord, App.state.ttsVoice); return; }

      const quickAsk = e.target.closest('[data-quick-ask]');
      if (quickAsk) { sendTutorMessage(quickAsk.dataset.quickAsk); return; }

      if (e.target.id === 'btn-ai-chat-send') {
        const inp = $('ai-chat-input');
        if (inp && inp.value.trim()) {
          const val = inp.value.trim();
          inp.value = '';
          sendTutorMessage(val);
        }
      }
    });

    $('studio-right-body').addEventListener('input', (e) => {
      const qInp = e.target.closest('[data-q-input]');
      if (qInp) {
        App.state.userAnswers[qInp.dataset.qInput] = qInp.value;
      }
    });

    $('studio-right-body').addEventListener('keydown', (e) => {
      if (e.target.id === 'ai-chat-input' && e.key === 'Enter' && e.target.value.trim()) {
        const val = e.target.value.trim();
        e.target.value = '';
        sendTutorMessage(val);
      }
    });

    // 批注弹窗保存/清空
    $('btn-save-note').addEventListener('click', () => {
      const p = App.state.currentPassage;
      if (!p) return;
      App.store.notes[p.id] = App.store.notes[p.id] || {};
      const val = $('note-modal-textarea').value.trim();
      if (val) App.store.notes[p.id][App.state.noteModalParaIdx] = val;
      else delete App.store.notes[p.id][App.state.noteModalParaIdx];
      App.saveStore();
      $('modal-note').classList.remove('open');
      renderReader();
      if (App.state.rtab === 'notes') renderRightPanel();
      App.showToast('📌 段落批注已保存');
    });
    $('btn-delete-note').addEventListener('click', () => {
      const p = App.state.currentPassage;
      if (!p) return;
      if (App.store.notes[p.id]) delete App.store.notes[p.id][App.state.noteModalParaIdx];
      App.saveStore();
      $('modal-note').classList.remove('open');
      renderReader();
      if (App.state.rtab === 'notes') renderRightPanel();
      App.showToast('已清空本段批注');
    });

    // 点词气泡交互
    $('wp-close').addEventListener('click', () => $('word-popover').classList.remove('open'));
    $('wp-speak-uk').addEventListener('click', () => {
      if (App.state.popoverWordObj) App.Speech.speak(App.state.popoverWordObj.word, 'en-GB-SoniaNeural');
    });
    $('wp-speak-us').addEventListener('click', () => {
      if (App.state.popoverWordObj) App.Speech.speak(App.state.popoverWordObj.word, 'en-US-JennyNeural');
    });
    $('wp-collect').addEventListener('click', () => {
      if (!App.state.popoverWordObj) return;
      const added = App.addVocabWord(App.state.popoverWordObj);
      App.showToast(added ? `⭐ 「${App.state.popoverWordObj.word}」已收入语境词库` : '该词已在你的语境词库中');
    });
    $('wp-ai-deep').addEventListener('click', async () => {
      const cur = App.state.popoverWordObj;
      if (!cur) return;
      const btn = $('wp-ai-deep');
      btn.textContent = '✨ 解析中...';
      btn.disabled = true;
      const res = await App.AI.defineWord(cur.word, cur.example);
      btn.textContent = '✨ AI 语境深解';
      btn.disabled = false;
      const merged = { ...cur, ...res, word: cur.word };
      App.state.popoverWordObj = merged;
      fillPopoverUi(merged);
    });
  };
})(window);
