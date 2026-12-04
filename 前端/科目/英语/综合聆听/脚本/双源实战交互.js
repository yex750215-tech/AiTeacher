/**
 * HKDSE 综合聆听 — Part B1 / B2 双源联动实战室交互引擎 (脚本/双源实战交互.js)
 * 左侧：Note-Taking 结构化速记表 + DSE 符号快捷条 + 会议录音逐句精听
 * 右侧：多页签仿真 Data File（点击行荧光笔高亮）+ 录音×文件冲突核对 + 综合任务作答 & HKEAA AI 批改
 */
(function (global) {
  'use strict';

  const App = (global.DseListenApp = global.DseListenApp || {});
  const L = (global.DseListenData = global.DseListenData || {});
  const $ = (id) => App.$(id);
  const esc = (s) => App.esc(s);

  function openPartBStudio(setObj) {
    const sets = L.PART_B_SETS || [];
    const target = setObj || sets[0];
    if (!target) return;
    App.AudioEngine.stopPlayback();
    App.state.pbSet = target;
    App.state.pbLeftTab = 'notes';
    App.state.pbRightTab = 'datafile';
    App.state.pbActiveDfIdx = 0;
    App.state.pbActiveLineIdx = 0;
    App.state.pbGradeResult = null;
    App.state.pbGrading = false;

    const sel = $('pb-set-switcher');
    if (sel) {
      sel.innerHTML = sets.map((s) =>
        `<option value="${esc(s.id)}" ${s.id === target.id ? 'selected' : ''}>[${esc(s.part)}] ${esc(s.titleZh)}</option>`
      ).join('');
    }
    $('pb-title').textContent = target.titleZh;
    $('pb-tier-pill').textContent = target.taskLabel || target.part;
    $('pb-role-line').textContent = `角色：${target.roleDesc} · 文体：${target.textType}`;

    App.switchView('partb');
    renderPartBAll();
  }

  function renderPartBAll() {
    document.querySelectorAll('#pb-left-tabs .right-tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.pbl === App.state.pbLeftTab);
    });
    document.querySelectorAll('#pb-right-tabs .right-tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.pbr === App.state.pbRightTab);
    });
    const fmBtn = $('btn-pb-fm');
    if (fmBtn) fmBtn.classList.toggle('active', App.state.fmNoiseOn);

    renderPartBLeft();
    renderPartBRight();
  }

  function renderPartBLeft() {
    const body = $('pb-left-body');
    const setObj = App.state.pbSet;
    if (!body || !setObj) return;

    if (App.state.pbLeftTab === 'notes') {
      const savedMap = App.store.partBNotes[setObj.id] || {};
      const syms = (L.SHORTHAND_SYMBOLS || []).slice(0, 14);
      body.innerHTML = `
        <div class="clinic-item" style="background:#fff9ed;border-color:#fed7aa;color:#9a3412;">
          <b>🎧 考场 Note-Taking 策略：</b>播放上方会议录音，按下方 HKEAA 预设提纲用缩写速记，重点捕捉对 Data File 旧信息的<b>推翻与修正</b>！
        </div>
        <div class="shorthand-bar">
          ${syms.map((s) => `<button type="button" class="sym-btn" data-pbsym="${esc(s.sym)}" title="${esc(s.meaning)}">${esc(s.sym)}</button>`).join('')}
        </div>
        ${(setObj.noteHeadings || []).map((h) => `
          <div class="q-card" style="background:#fffef9;border-color:#ede4cf;">
            <div style="font-size:17px;font-weight:700;color:#1e293b;">${esc(h.title)}</div>
            <div style="font-size:14px;color:#78716c;">💡 ${esc(h.hint)}</div>
            <textarea class="note-pad-area pb-note-input" data-nhid="${esc(h.id)}" style="min-height:88px;" placeholder="在此快速记录关键词、数字与符号...">${esc(savedMap[h.id] || '')}</textarea>
          </div>`).join('')}`;
      return;
    }

    // 会议录音逐句精听模式
    body.innerHTML = (setObj.lines || []).map((ln, idx) => {
      const spk = (setObj.speakers || []).find((s) => s.id === ln.speakerId) || { name: 'Speaker', role: '' };
      const vm = App.AudioEngine.resolveSpeakerVoice(ln.speakerId);
      const isActive = idx === App.state.pbActiveLineIdx;
      return `
        <div class="line-card ${isActive ? 'active' : ''}" data-pb-line="${idx}">
          <div class="line-card-top">
            <div class="line-speaker-tag">
              <span class="line-idx-badge">L${idx + 1}</span>
              <span>${esc(spk.name)} (${esc(spk.role)})</span>
              <span class="line-accent-chip">${esc(vm.label)}</span>
              ${ln.answerAnchor ? `<span class="lib-tag pb" style="font-size:12.5px;padding:2px 8px;">${esc(ln.answerAnchor)}</span>` : ''}
            </div>
            <div class="line-action-mini">
              <button type="button" class="mini-icon-btn" data-pbplay="${idx}">▶ 点播</button>
              <button type="button" class="mini-icon-btn" data-pbslow="${idx}">🐢 0.8x</button>
            </div>
          </div>
          <div class="line-en" style="font-size:18.5px;">${esc(ln.en)}</div>
          <div class="line-zh">${esc(ln.zh)}</div>
          ${(ln.traps && ln.traps.length) ? `<div class="xray-notes-box">${ln.traps.map((t) =>
            `<div class="xray-tag-line trap"><span>⚡</span><div><b>双源冲突预警：</b>${esc(t.reason)}</div></div>`
          ).join('')}</div>` : ''}
        </div>`;
    }).join('');
  }

  function renderPartBRight() {
    const body = $('pb-right-body');
    const setObj = App.state.pbSet;
    if (!body || !setObj) return;

    if (App.state.pbRightTab === 'datafile') {
      const dfs = setObj.dataFiles || [];
      const curIdx = Math.min(dfs.length - 1, App.state.pbActiveDfIdx || 0);
      const df = dfs[curIdx];
      if (!df) return;

      const tabsHtml = `<div class="df-tabs-row">${dfs.map((d, i) =>
        `<button type="button" class="df-tab-btn ${i === curIdx ? 'active' : ''}" data-dfidx="${i}">${esc(d.tabTitle)}</button>`
      ).join('')}</div>`;

      const linesHtml = (df.content || []).map((text, lIdx) => {
        const hlKey = `${setObj.id}_${df.id}_${lIdx}`;
        const on = Boolean(App.state.pbHighlights[hlKey]);
        return `<div class="df-doc-line ${on ? 'highlighted' : ''}" data-hlkey="${esc(hlKey)}">${esc(text)}</div>`;
      }).join('');

      body.innerHTML = `
        ${tabsHtml}
        <div class="df-paper-sheet">
          <div class="df-doc-meta">
            <span>📄 ${esc(df.docType)}</span>
            <span>🕒 ${esc(df.date)}</span>
          </div>
          ${linesHtml}
        </div>
        <div class="clinic-item" style="background:#fff7ed;border-color:#fed7aa;color:#9a3412;">
          <b>🔍 本页资料审读锦囊：</b>${esc(df.conflictHint || '')}
        </div>
        <div class="clinic-item" style="background:#f8fbff;">
          <b>📋 任务要求速览 (${esc(setObj.textType)})：</b><br>${esc(setObj.taskPrompt)}
        </div>
        <div style="display:flex;gap:10px;margin-top:4px;">
          <button type="button" class="lst-pill-btn soft-amber" id="btn-pb-jump-conflicts" style="flex:1;height:44px;font-size:15.5px;">⚡ 查看录音×文件全部冲突 (${(setObj.conflicts || []).length} 处)</button>
          <button type="button" class="lst-pill-btn primary" id="btn-pb-jump-task" style="flex:1;height:44px;font-size:15.5px;">📝 去写综合任务并 AI 批改 →</button>
        </div>`;
      return;
    }

    if (App.state.pbRightTab === 'conflicts') {
      const conflicts = setObj.conflicts || [];
      body.innerHTML = `
        <div class="clinic-item" style="background:#fef2f2;border-color:#fecaca;color:#991b1b;">
          <b>⚡ HKEAA Part B2 冲星决胜点：</b>考评局最爱把过时信息藏在 Data File 邮件/旧备忘录中，再用会议录音推翻！以下为本套题全部冲突对照：
        </div>
        ${conflicts.map((c, idx) => `
          <div class="conflict-card">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <b style="color:#991b1b;font-size:16.5px;">冲突 #${idx + 1} · 来源：${esc(c.dfRef)}</b>
              <button type="button" class="mini-icon-btn" data-pbplay="${Number(c.lineIdx || 0)}">🔊 播放录音举证 (L${Number(c.lineIdx || 0) + 1})</button>
            </div>
            <div class="conflict-row">
              <div class="conflict-wrong">❌ 文件旧信息：${esc(c.wrongInfo)}</div>
              <div style="font-size:20px;font-weight:800;color:#16a34a;">→</div>
              <div class="conflict-truth">✅ 录音最新真相：${esc(c.truthInfo)}</div>
            </div>
          </div>`).join('')}
        <div class="clinic-item" style="background:#ecfdf5;border-color:#a7f3d0;">
          <b>📌 本套任务 HKEAA 官方 Content Points 采分点清单（共 ${(setObj.contentPoints || []).length} 项）：</b>
          ${(setObj.contentPoints || []).map((cp, i) =>
            `<div style="margin-top:6px;">${i + 1}. <span class="lib-tag pb" style="font-size:12.5px;padding:2px 8px;">${esc(cp.source)}</span> ${esc(cp.point)}</div>`
          ).join('')}
        </div>`;
      return;
    }

    // 综合任务作答与 AI 批改
    const draft = App.store.partBDrafts[setObj.id] || '';
    const wordsCount = draft.trim() ? draft.trim().split(/\s+/).length : 0;
    const g = App.state.pbGradeResult;

    body.innerHTML = `
      <div class="clinic-item" style="background:#eef5ff;border-color:#cfe0ff;color:#1e3a8a;">
        <b>📝 Task 指令（${esc(setObj.textType)}）：</b><br>${esc(setObj.taskPrompt)}
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;font-size:14.5px;color:#64748b;">
        <span>当前词数：<b>${wordsCount} words</b>（建议用自己的语言整合，避免大段盲抄 Data File）</span>
        <div style="display:flex;gap:8px;">
          <button type="button" class="mini-icon-btn" id="btn-pb-fill-sample">✨ 查看/填入 Level 5* 示范</button>
          <button type="button" class="mini-icon-btn" id="btn-pb-clear-draft">清空</button>
        </div>
      </div>
      <textarea class="partb-draft-area" id="pb-draft-textarea" placeholder="在此结合你的速记与 Data File 完成综合任务写作...">${esc(draft)}</textarea>
      <div style="display:flex;gap:10px;">
        <button type="button" class="lst-pill-btn warm" id="btn-pb-submit-grade" style="flex:1;" ${App.state.pbGrading ? 'disabled' : ''}>
          ${App.state.pbGrading ? '🤖 HKEAA AI 阅卷官正在核对采分点...' : '🚀 提交 HKEAA 四维采分点 AI 批改'}
        </button>
      </div>
      ${g ? renderPartBGradeCard(g, setObj) : ''}`;
  }

  function renderPartBGradeCard(g, setObj) {
    const dims = g.dimensions || {};
    return `
      <div class="clinic-box" style="background:linear-gradient(135deg,#f5f9ff 0%,#fff9ed 100%);border-color:#bfdbfe;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <div>
            <span class="lib-tag done" style="font-size:15px;">🏆 HKEAA Part B 评估结果</span>
            <div style="font-size:28px;font-weight:800;color:#2563eb;margin-top:4px;">${esc(g.dseLevel || 'Level 4')} · ${g.totalScore}/${g.maxScore || 18} 分</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <span class="lib-tag pa">内容 TC: ${dims.tc ? dims.tc.score : '-'}/${dims.tc ? dims.tc.max : 8}</span>
            <span class="lib-tag pb">语言 L: ${dims.lang ? dims.lang.score : '-'}/${dims.lang ? dims.lang.max : 5}</span>
            <span class="lib-tag ai">衔接 CO: ${dims.co ? dims.co.score : '-'}/${dims.co ? dims.co.max : 2}</span>
            <span class="lib-tag done">语域 A: ${dims.app ? dims.app.score : '-'}/${dims.app ? dims.app.max : 3}</span>
          </div>
        </div>
        ${g.blindCopyingWarning ? `<div class="clinic-item" style="background:#fff1f2;border-color:#fecdd3;color:#9f1239;"><b>⚠️ 防盲抄检查 (Blind Copying)：</b>${esc(g.blindCopyingWarning)}</div>` : ''}
        <div style="display:flex;flex-direction:column;gap:7px;">
          ${(g.pointChecks || []).map((pc) => {
            const cp = (setObj.contentPoints || [])[pc.index - 1];
            const cls = pc.status === 'hit' ? 'hit' : 'miss';
            return `<div class="cp-check-item ${cls}"><span>${pc.status === 'hit' ? '✅' : '❌'}</span><div><b>CP${pc.index}:</b> ${cp ? esc(cp.point) : ''}<div style="font-size:14px;opacity:.88;margin-top:2px;">${esc(pc.note || '')}</div></div></div>`;
          }).join('')}
        </div>
        <div class="clinic-item"><b>💡 阅卷官冲星建议：</b>${esc(g.overallAdvice || '')}</div>
      </div>`;
  }

  async function submitPartBGrading() {
    const setObj = App.state.pbSet;
    if (!setObj) return;
    const draft = String(App.store.partBDrafts[setObj.id] || '').trim();
    if (draft.length < 18) {
      App.showToast('请先写下至少几句英文整合内容（或点击「查看/填入示范」体验 AI 批改）');
      return;
    }

    App.state.pbGrading = true;
    renderPartBRight();

    const notesObj = App.store.partBNotes[setObj.id] || {};
    const notesStr = Object.values(notesObj).filter(Boolean).join('\n');

    let grade = null;
    if (global.AiBridge && typeof global.AiBridge.callDseListening === 'function') {
      const resp = await global.AiBridge.callDseListening({
        action: 'grade_part_b',
        taskTitle: setObj.titleEn,
        roleDesc: setObj.roleDesc,
        textType: setObj.textType,
        contentPoints: setObj.contentPoints,
        studentDraft: draft,
        studentNotes: notesStr
      });
      if (resp && resp.ok && resp.dimensions) grade = resp;
    }

    if (!grade) {
      // 本地高精度 HKEAA 启发式采分点 + 防盲抄评估兜底
      const lowDraft = draft.toLowerCase();
      const cps = setObj.contentPoints || [];
      let hitCount = 0;
      const pointChecks = cps.map((cp, i) => {
        const kws = cp.keywords || [];
        const matched = kws.filter((k) => lowDraft.includes(k.toLowerCase()));
        const isHit = matched.length >= Math.min(2, Math.max(1, kws.length));
        if (isHit) hitCount += 1;
        return {
          index: i + 1,
          status: isHit ? 'hit' : 'miss',
          note: isHit ? `命中关键词：${matched.join(', ')}` : `未检测到核心关键词（如：${kws.slice(0, 3).join(' / ')}）`
        };
      });

      const tcScore = Math.round((hitCount / Math.max(1, cps.length)) * 8);
      const wordCount = draft.split(/\s+/).length;
      const langScore = wordCount >= 90 ? 4 : (wordCount >= 45 ? 3 : 2);
      const coScore = draft.includes('\n') ? 2 : 1;
      const appScore = /dear|report|to:|subject|announcement/i.test(draft) ? 3 : 2;
      const total = tcScore + langScore + coScore + appScore;
      const dseLevel = total >= 16 ? 'Level 5*' : (total >= 14 ? 'Level 5' : (total >= 11 ? 'Level 4' : 'Level 3'));

      // 简易盲抄检测：检查是否原封不动复制 Data File 长句
      const dfTexts = (setObj.dataFiles || []).flatMap((d) => d.content || []);
      const copied = dfTexts.some((line) => line.length > 35 && lowDraft.includes(line.toLowerCase().slice(0, 34)));

      grade = {
        dseLevel,
        totalScore: total,
        maxScore: 18,
        dimensions: {
          tc: { score: tcScore, max: 8, comment: `命中 ${hitCount}/${cps.length} 项双源采分点` },
          lang: { score: langScore, max: 5, comment: '语言表述清晰度良好' },
          co: { score: coScore, max: 2, comment: coScore === 2 ? '分段与小标题清晰' : '建议增加分段与连接词' },
          app: { score: appScore, max: 3, comment: appScore === 3 ? '文体格式规范得体' : '请补齐称谓/标题/落款' }
        },
        pointChecks,
        blindCopyingWarning: copied
          ? '检测到与 Data File 高度重合的连续长句！HKEAA 阅卷对盲抄扣 Language 分，建议主动使用同义词和主动/被动语态转换改写。'
          : '未发现大段盲抄现象，信息整合度良好！',
        overallAdvice: hitCount === cps.length
          ? '太棒了！全部冲突点与采分点均已命中，可进一步打磨正式连接词（Contrary to / Following / Furthermore）冲刺 5**！'
          : `已命中 ${hitCount}/${cps.length} 个采分点，请重点补齐上方标红遗漏项，并对照「冲突核对」确认所有被录音推翻的旧数据。`
      };
    }

    App.state.pbGrading = false;
    App.state.pbGradeResult = grade;
    App.bumpRadar('integrated', grade.totalScore >= 13 ? 4 : 2);
    App.recordHistory({
      setId: setObj.id,
      title: setObj.titleZh,
      part: setObj.part,
      scoreText: `${grade.dseLevel} (${grade.totalScore}/18)`
    });
    renderPartBRight();
    App.showToast(`Part B 批改完成：${grade.dseLevel}（${grade.totalScore}/18 分）`);
  }

  function playPartBFrom(startIdx, singleOnly = false, overrideRate = null) {
    const setObj = App.state.pbSet;
    if (!setObj) return;
    App.AudioEngine.playLineSequence(setObj, startIdx, {
      singleOnly,
      rate: overrideRate || App.state.pbRate || 1.0,
      onLineChange: (idx) => {
        App.state.pbActiveLineIdx = idx;
        if (App.state.pbLeftTab === 'transcript') {
          document.querySelectorAll('#pb-left-body .line-card').forEach((c) => {
            c.classList.toggle('active', Number(c.dataset.pbLine) === idx);
          });
        }
      },
      onFinishAll: () => App.showToast('Part B 会议录音播放完毕，请核对冲突并完成任务！')
    });
  }

  function bindPartBEvents() {
    $('btn-partb-back').addEventListener('click', () => {
      App.AudioEngine.stopPlayback();
      App.switchView('hub');
    });

    $('pb-set-switcher').addEventListener('change', (e) => {
      const target = (L.PART_B_SETS || []).find((s) => s.id === e.target.value);
      if (target) openPartBStudio(target);
    });

    $('btn-pb-5min-prep').addEventListener('click', () => {
      App.AudioEngine.playExamChime();
      App.showToast('⏱ 5分钟黄金审题法则：①先看 Task 文体与角色 ②扫读 Data File 标题预判冲突 ③在速记栏划出关键空位！', 4200);
    });

    $('btn-pb-play-all').addEventListener('click', () => playPartBFrom(0, false));
    $('btn-pb-stop-audio').addEventListener('click', () => App.AudioEngine.stopPlayback());
    $('pb-speed-select').addEventListener('change', (e) => {
      App.state.pbRate = Number(e.target.value) || 1.0;
    });
    $('btn-pb-fm').addEventListener('click', () => {
      App.AudioEngine.setFmNoise(!App.state.fmNoiseOn);
      renderPartBAll();
    });

    $('pb-left-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.right-tab-btn');
      if (!btn) return;
      App.state.pbLeftTab = btn.dataset.pbl;
      renderPartBAll();
    });
    $('pb-right-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.right-tab-btn');
      if (!btn) return;
      App.state.pbRightTab = btn.dataset.pbr;
      renderPartBAll();
    });

    // 左栏事件（速记符号插入 & 逐句点播）
    let lastFocusedNote = null;
    $('pb-left-body').addEventListener('focusin', (e) => {
      if (e.target.classList.contains('pb-note-input')) lastFocusedNote = e.target;
    });
    $('pb-left-body').addEventListener('input', (e) => {
      if (e.target.classList.contains('pb-note-input') && App.state.pbSet) {
        const sid = App.state.pbSet.id;
        App.store.partBNotes[sid] = App.store.partBNotes[sid] || {};
        App.store.partBNotes[sid][e.target.dataset.nhid] = e.target.value;
        App.saveStore();
      }
    });
    $('pb-left-body').addEventListener('click', (e) => {
      const symBtn = e.target.closest('[data-pbsym]');
      if (symBtn) {
        const ta = lastFocusedNote || $('pb-left-body').querySelector('.pb-note-input');
        if (ta) {
          ta.value += (ta.value && !ta.value.endsWith(' ') ? ' ' : '') + symBtn.dataset.pbsym + ' ';
          ta.dispatchEvent(new Event('input', { bubbles: true }));
          ta.focus();
        }
        return;
      }
      const pBtn = e.target.closest('[data-pbplay]');
      if (pBtn) { playPartBFrom(Number(pBtn.dataset.pbplay), true); return; }
      const sBtn = e.target.closest('[data-pbslow]');
      if (sBtn) { playPartBFrom(Number(sBtn.dataset.pbslow), true, 0.8); }
    });

    // 右栏事件（Data File 切页、荧光笔高亮、冲突举证播音、提交批改）
    $('pb-right-body').addEventListener('click', (e) => {
      const dfTab = e.target.closest('[data-dfidx]');
      if (dfTab) {
        App.state.pbActiveDfIdx = Number(dfTab.dataset.dfidx);
        renderPartBRight();
        return;
      }
      const hlLine = e.target.closest('[data-hlkey]');
      if (hlLine) {
        const k = hlLine.dataset.hlkey;
        App.state.pbHighlights[k] = !App.state.pbHighlights[k];
        hlLine.classList.toggle('highlighted', App.state.pbHighlights[k]);
        return;
      }
      const playEvidence = e.target.closest('[data-pbplay]');
      if (playEvidence) {
        playPartBFrom(Number(playEvidence.dataset.pbplay), true);
        return;
      }
      if (e.target.id === 'btn-pb-fill-sample' && App.state.pbSet) {
        App.store.partBDrafts[App.state.pbSet.id] = App.state.pbSet.sampleModel || '';
        App.saveStore();
        renderPartBRight();
        App.showToast('已填入 Level 5* 示范范文，可点击下方按钮体验四维 AI 批改！');
        return;
      }
      if (e.target.id === 'btn-pb-clear-draft' && App.state.pbSet) {
        App.store.partBDrafts[App.state.pbSet.id] = '';
        App.state.pbGradeResult = null;
        App.saveStore();
        renderPartBRight();
        return;
      }
      if (e.target.id === 'btn-pb-submit-grade') {
        submitPartBGrading();
        return;
      }
      if (e.target.id === 'btn-pb-jump-conflicts') {
        App.state.pbRightTab = 'conflicts';
        renderPartBAll();
        return;
      }
      if (e.target.id === 'btn-pb-jump-task') {
        App.state.pbRightTab = 'task';
        renderPartBAll();
      }
    });

    $('pb-right-body').addEventListener('input', (e) => {
      if (e.target.id === 'pb-draft-textarea' && App.state.pbSet) {
        App.store.partBDrafts[App.state.pbSet.id] = e.target.value;
        App.saveStore();
      }
    });
  }

  App.openPartBStudio = openPartBStudio;
  App.bindPartBEvents = bindPartBEvents;
})(window);
