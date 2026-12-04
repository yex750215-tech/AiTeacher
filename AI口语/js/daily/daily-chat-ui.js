/**
 * 每日随口练大厅、情景选择、难度弹窗、AI 对话与同声传译 UI
 */
(function (global) {
  'use strict';
  const H = global._SpkCtx;
  const {
    E, state, $, esc, SPEAKER_ICON_SVG,
    showToast, buildAriaSvg, stopAllAudio, speakText,
    stopActiveRecorder, clearDailyAutoTimer, startVoiceCapture, showView
  } = H;

  /* ==================== 4. 每日随口练 / 选择情景 / 选择难度 / AI对话 ==================== */
  function buildMoreTopicsArtwork() {
    return `
      <div style="width:100%;height:100%;background:linear-gradient(145deg,#8aa7ff 0%,#a7bdfc 100%);position:relative;overflow:hidden;">
        <svg viewBox="0 0 340 226" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="mtB1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#c3d4ff"/>
              <stop offset="100%" stop-color="#dbe6ff"/>
            </linearGradient>
            <linearGradient id="mtB2" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="100%" stop-color="#eef4ff"/>
            </linearGradient>
          </defs>
          <!-- 左侧柔和气泡 -->
          <rect x="64" y="42" width="118" height="72" rx="34" fill="url(#mtB1)" opacity="0.92"/>
          <path d="M98 112 L88 128 L120 112 Z" fill="url(#mtB1)" opacity="0.92"/>
          <path d="M104 72 Q112 80 120 72" stroke="#7d9dff" stroke-width="5" stroke-linecap="round" fill="none"/>
          <path d="M134 72 Q142 80 150 72" stroke="#7d9dff" stroke-width="5" stroke-linecap="round" fill="none"/>
          <!-- 右侧白色 Hello 气泡 -->
          <rect x="156" y="70" width="124" height="76" rx="36" fill="url(#mtB2)"/>
          <path d="M236 144 L248 160 L216 144 Z" fill="url(#mtB2)"/>
          <text x="218" y="106" text-anchor="middle" fill="#7395ff" font-size="27" font-weight="800" font-family="Nunito,sans-serif">Hello</text>
          <path d="M204 118 Q218 130 232 118" stroke="#7395ff" stroke-width="4.5" stroke-linecap="round" fill="none"/>
        </svg>
      </div>`;
  }

  function buildDifficultyBadgeSvg(diff) {
    const id = diff.id || 'L1';
    const fills = {
      L1: ['#86efac', '#22c55e'],
      L2: ['#fde047', '#f59e0b'],
      L3: ['#fdba74', '#f97316']
    }[id] || ['#86efac', '#22c55e'];
    return `
      <svg width="68" height="68" viewBox="0 0 68 68" aria-hidden="true">
        <defs>
          <linearGradient id="df_${id}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${fills[0]}"/>
            <stop offset="100%" stop-color="${fills[1]}"/>
          </linearGradient>
        </defs>
        <path d="M34 5 C37 5 57 17 59 20 C61 23 55 48 53 51 C51 54 37 61 34 61 C31 61 17 54 15 51 C13 48 7 23 9 20 C11 17 31 5 34 5 Z"
              fill="url(#df_${id})" opacity="0.22"/>
        <path d="M34 11 C36.5 11 51.5 20.5 53 23 C54.5 25.5 49.5 45 48 47.5 C46.5 50 36.5 55 34 55 C31.5 55 21.5 50 20 47.5 C18.5 45 13.5 25.5 15 23 C16.5 20.5 31.5 11 34 11 Z"
              fill="url(#df_${id})"/>
        <text x="34" y="39" text-anchor="middle" fill="#ffffff" font-size="18" font-weight="900" font-family="Nunito,sans-serif">${esc(id)}</text>
      </svg>`;
  }

  function renderDailyLobby() {
    $('lobby-aria-avatar').innerHTML = buildAriaSvg(248, 'active');
    const diff = E.getDifficultyMeta(state.dailyDifficulty);
    if ($('daily-diff-pill-text')) {
      $('daily-diff-pill-text').textContent = diff.pillLabel;
    }

    const row = $('daily-quick-row');
    if (!row) return;
    const featured = (E.DAILY_SCENES || []).filter(s => s.quickFeatured).slice(0, 3);
    const cardsHtml = featured.map(s => `
      <div class="daily-scene-card" data-quick-scene="${esc(s.id)}">
        <img src="${esc(s.cover)}" alt="${esc(s.zh)}" />
        <div class="daily-scene-overlay">
          <div class="daily-scene-zh">${esc(s.zh)}</div>
          <div class="daily-scene-en">${esc(s.en)}</div>
        </div>
      </div>`).join('') + `
      <div class="daily-scene-card" id="card-more-daily-topics">
        ${buildMoreTopicsArtwork()}
        <div class="daily-scene-overlay">
          <div class="daily-scene-zh">更多话题</div>
          <div class="daily-scene-en">More Topics</div>
        </div>
      </div>`;

    row.innerHTML = cardsHtml;
    row.querySelectorAll('[data-quick-scene]').forEach(card => {
      card.addEventListener('click', () => startDailySceneSession(card.dataset.quickScene));
    });
    const moreCard = $('card-more-daily-topics');
    if (moreCard) {
      moreCard.addEventListener('click', () => showView('daily-topics'));
    }
  }

  function renderDailyTopicsPicker() {
    const bar = $('scene-cats-bar');
    const grid = $('daily-scenes-grid');
    if (!bar || !grid) return;

    const cats = E.DAILY_SCENE_CATEGORIES || ['热门'];
    if (!cats.includes(state.dailySceneCategory)) state.dailySceneCategory = cats[0];

    bar.innerHTML = cats.map(c => `
      <button type="button" class="scene-cat-tab ${c === state.dailySceneCategory ? 'active' : ''}" data-scat="${esc(c)}">${esc(c)}</button>
    `).join('');

    bar.querySelectorAll('[data-scat]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.dailySceneCategory = btn.dataset.scat;
        renderDailyTopicsPicker();
      });
    });

    const filtered = (E.DAILY_SCENES || []).filter(s => (s.categories || []).includes(state.dailySceneCategory));
    grid.innerHTML = filtered.map(s => `
      <div class="daily-scene-card" data-pick-scene="${esc(s.id)}">
        <img src="${esc(s.cover)}" alt="${esc(s.zh)}" />
        <div class="daily-scene-overlay">
          <div class="daily-scene-zh">${esc(s.zh)}</div>
          <div class="daily-scene-en">${esc(s.en)}</div>
        </div>
      </div>`).join('');

    grid.querySelectorAll('[data-pick-scene]').forEach(card => {
      card.addEventListener('click', () => startDailySceneSession(card.dataset.pickScene));
    });
  }

  function openDifficultyModal() {
    state.dailyTempDifficulty = state.dailyDifficulty;
    renderDifficultyModal();
    $('modal-daily-difficulty').classList.add('open');
  }

  function renderDifficultyModal() {
    const box = $('diff-cards-row');
    if (!box) return;
    box.innerHTML = (E.DAILY_DIFFICULTIES || []).map(d => `
      <div class="diff-option-card ${d.id === state.dailyTempDifficulty ? 'active' : ''}" data-diff-opt="${esc(d.id)}">
        ${buildDifficultyBadgeSvg(d)}
        <div class="diff-title">${esc(d.name)}</div>
        <div class="diff-desc">${esc(d.descLine1)}<br/>${esc(d.descLine2)}</div>
      </div>`).join('');

    box.querySelectorAll('[data-diff-opt]').forEach(card => {
      card.addEventListener('click', () => {
        state.dailyTempDifficulty = card.dataset.diffOpt;
        renderDifficultyModal();
      });
    });
  }

  function setChatOrbVisual(mode) {
    const wrap = $('chat-aria-avatar');
    if (!wrap) return;
    wrap.classList.toggle('speaking', mode === 'speaking');
    const orb = wrap.querySelector('.fig1-orb');
    if (!orb) return;
    orb.classList.toggle('speaking-active', mode === 'speaking');
    orb.classList.toggle('listening', mode === 'listening');
    orb.classList.toggle('look-right', mode === 'thinking');
  }

  function hasValidVoiceTranscript(raw) {
    const cleaned = String(raw || '')
      .replace(/[\[\(（【][^\]\)）】]{1,20}[\]\)）】]/g, '')
      .trim();
    return /[\u4e00-\u9fa5A-Za-z0-9]/.test(cleaned);
  }

  function updateDailyVoiceControls(listeningActive, draftText = '', keepDockOpen = false) {
    state.dailyVoiceDraft = draftText;
    state.dailyVoiceActive = !!(listeningActive || keepDockOpen);
    const actionRow = $('dc-action-row');
    if (actionRow) {
      actionRow.classList.toggle('recording', state.dailyVoiceActive);
    }
    const micOrb = $('btn-dc-mic-orb');
    if (micOrb) {
      micOrb.classList.toggle('listening', !!listeningActive && !state.dailyVoicePaused);
      micOrb.classList.toggle('paused', !listeningActive || state.dailyVoicePaused);
    }
    const pill = $('dc-interim-pill');
    const txtEl = $('dc-interim-text');
    if (pill && txtEl) {
      if (draftText) {
        txtEl.textContent = `“${draftText}”`;
        pill.classList.add('show');
      } else {
        txtEl.textContent = '';
        pill.classList.remove('show');
      }
    }
  }

  function scheduleDailyAutoRearm(token, delayMs = 350) {
    clearDailyAutoTimer();
    if (state.dailyVoicePaused || !state.dailyVoiceActive) return;
    state.dailyAutoRetryTimer = setTimeout(() => {
      if (state.view !== 'daily-chat' || state.dailySessionToken !== token || state.dailyThinking || state.dailyVoicePaused || !state.dailyVoiceActive) return;
      startDailyAutoListening(token);
    }, delayMs);
  }

  async function startDailyAutoListening(token) {
    if (state.view !== 'daily-chat' || state.dailySessionToken !== token || state.dailyThinking || state.dailyVoicePaused) return;
    setChatOrbVisual('listening');
    updateDailyVoiceControls(true, '', true);
    const started = await startVoiceCapture({
      continuous: false,
      maxWaitMs: 120000,
      suppressUnsupportedToast: true,
      onInterim: (txt) => {
        if (state.view !== 'daily-chat' || state.dailySessionToken !== token) return;
        if (hasValidVoiceTranscript(txt)) {
          updateDailyVoiceControls(true, txt, true);
        }
      },
      onResult: (txt) => {
        if (state.view !== 'daily-chat' || state.dailySessionToken !== token) return;
        updateDailyVoiceControls(false, '', false);
        if (hasValidVoiceTranscript(txt)) {
          sendDailyChatTurn(txt, token);
        } else if (!state.dailyVoicePaused) {
          scheduleDailyAutoRearm(token, 320);
        }
      },
      onError: (code) => {
        if (state.view !== 'daily-chat' || state.dailySessionToken !== token) return;
        if (code === 'permission-denied' || code === 'unsupported') {
          updateDailyVoiceControls(false, '', state.dailyVoiceActive);
          setChatOrbVisual('listening');
          return;
        }
        updateDailyVoiceControls(false, '', state.dailyVoiceActive);
        setChatOrbVisual('listening');
        if (state.dailyVoiceActive && !state.dailyVoicePaused) {
          scheduleDailyAutoRearm(token, 480);
        }
      }
    });
    if (!started && state.view === 'daily-chat' && state.dailySessionToken === token) {
      updateDailyVoiceControls(false, '', state.dailyVoiceActive);
      setChatOrbVisual('listening');
    }
  }

  function updateChatHeaderState() {
    const diff = E.getDifficultyMeta(state.dailyDifficulty);
    const scene = state.dailyActiveSceneId ? E.getSceneById(state.dailyActiveSceneId) : null;
    if ($('dc-title')) {
      $('dc-title').textContent = scene ? `${scene.zh} · ${scene.en}` : '每日随口练';
    }
    if ($('dc-diff-badge')) {
      $('dc-diff-badge').textContent = diff.pillLabel;
    }
  }

  async function startDailySceneSession(sceneId) {
    state.dailyActiveSceneId = sceneId || null;
    await wakeAriaSession();
  }

  async function wakeAriaSession() {
    if (state.dailyScene === 'interpret') {
      startInterpretSession();
      return;
    }

    const diff = E.getDifficultyMeta(state.dailyDifficulty);
    const scene = state.dailyActiveSceneId ? E.getSceneById(state.dailyActiveSceneId) : null;

    state.dailyChatMessages = [];
    state.dailySessionStartedAt = Date.now();
    state.dailyThinking = false;
    state.dailyVoiceActive = false;
    state.dailyVoicePaused = true;
    state.dailyVoiceDraft = '';

    showView('daily-chat');
    const token = ++state.dailySessionToken;
    $('chat-aria-avatar').innerHTML = buildAriaSvg(240, 'active');
    setChatOrbVisual('thinking');
    updateDailyVoiceControls(false, '', false);
    updateChatHeaderState();
    $('dc-messages').innerHTML = '';

    const openRes = await E.chatAria({
      practiceMode: state.dailyMode,
      difficultyLevel: diff.id,
      difficultyLabel: diff.pillLabel,
      sceneId: scene ? scene.id : '',
      sceneTitle: scene ? scene.zh : '日常英语对话',
      sceneEn: scene ? scene.en : 'Daily English Chat',
      gradeLevel: state.activeGrade,
      topics: state.dailySelectedTopics,
      history: [],
      isOpening: true,
      conversationKey: 'daily_' + (scene ? scene.id : 'free') + '_' + diff.id
    });

    if (state.view !== 'daily-chat' || state.dailySessionToken !== token) return;
    state.dailyChatMessages.push({
      role: 'ai',
      text: openRes.replyEn,
      zh: openRes.replyZh || '',
      zhExpanded: false
    });
    renderDailyChatMessages();
    setAriaSpeaking(true, openRes.replyEn, 'aria', token);
  }

  function setAriaSpeaking(speaking, textToSpeak, voiceRole, sessionToken) {
    const token = sessionToken !== undefined ? sessionToken : state.dailySessionToken;
    if (speaking) {
      clearDailyAutoTimer();
      stopActiveRecorder(false);
      state.dailyVoiceActive = false;
      state.dailyVoicePaused = true;
      updateDailyVoiceControls(false, '', false);
      setChatOrbVisual('speaking');
      speakText(textToSpeak, voiceRole || 'aria', () => {
        if (state.view !== 'daily-chat' || state.dailySessionToken !== token) return;
        setChatOrbVisual('listening');
      });
    } else {
      setChatOrbVisual('listening');
    }
  }

  async function toggleMessageTranslation(idx) {
    const msg = state.dailyChatMessages[idx];
    if (!msg || msg.role !== 'ai') return;
    msg.zhExpanded = !msg.zhExpanded;
    if (msg.zhExpanded && !msg.zh) {
      msg.zhLoading = true;
      renderDailyChatMessages();
      try {
        const res = await E.translateSpeech({
          sourceLang: 'English',
          targetLang: '中文',
          text: msg.text
        });
        msg.zh = (res && res.translated) ? res.translated : '（暂未获取到中文释义）';
      } catch (e) {
        msg.zh = '（暂未获取到中文释义）';
      }
      msg.zhLoading = false;
    }
    renderDailyChatMessages();
  }

  function renderDailyChatMessages() {
    const box = $('dc-messages');
    const globalShowZh = state.dailyShowZh || state.dailyMode === 'teach';
    box.innerHTML = state.dailyChatMessages.map((m, idx) => {
      if (m.role === 'user') {
        return `
          <div class="aria-msg-row user">
            <div class="aria-bubble-right">
              <div class="dc-bubble-main">
                <button type="button" class="dc-bubble-spk-btn user" data-dc-replay="${idx}" title="重听这句" aria-label="播放我的回答">${SPEAKER_ICON_SVG}</button>
                <span style="flex:1;">${esc(m.text)}</span>
              </div>
            </div>
          </div>`;
      }
      const showCardZh = globalShowZh || !!m.zhExpanded;
      const zhText = m.zhLoading ? '正在翻译中文...' : (m.zh || '');
      return `
        <div class="aria-msg-row aria">
          <div class="aria-bubble-left">
            <div class="dc-bubble-main">
              <button type="button" class="dc-bubble-spk-btn" data-dc-replay="${idx}" title="重听这句" aria-label="播放 AI 语音">${SPEAKER_ICON_SVG}</button>
              <span style="flex:1;">${esc(m.text)}</span>
            </div>
            ${showCardZh && zhText ? `<div class="dc-bubble-zh">${esc(zhText)}</div>` : ''}
            ${showCardZh && m.tip ? `<div class="dc-bubble-tip">${esc(m.tip)}</div>` : ''}
          </div>
          ${!globalShowZh ? `<button type="button" class="dc-tr-toggle" data-dc-tr="${idx}">${m.zhExpanded ? '收起翻译' : '翻译'}</button>` : ''}
        </div>`;
    }).join('');
    box.scrollTop = box.scrollHeight;
    box.querySelectorAll('[data-dc-replay]').forEach(btn => {
      btn.addEventListener('click', () => {
        const msg = state.dailyChatMessages[Number(btn.dataset.dcReplay)];
        if (msg && msg.text) speakText(msg.text, 'aria');
      });
    });
    box.querySelectorAll('[data-dc-tr]').forEach(btn => {
      btn.addEventListener('click', () => {
        toggleMessageTranslation(Number(btn.dataset.dcTr));
      });
    });
  }

  async function sendDailyChatTurn(userText, expectedToken) {
    const clean = String(userText || '').trim();
    if (!clean || state.dailyThinking) return;
    const token = expectedToken !== undefined ? expectedToken : state.dailySessionToken;
    if (state.view !== 'daily-chat' || token !== state.dailySessionToken) return;

    clearDailyAutoTimer();
    await stopActiveRecorder(false);
    updateDailyVoiceControls(false, '');
    state.dailyVoicePaused = false;
    state.dailyThinking = true;
    state.dailyChatMessages.push({ role: 'user', text: clean });
    renderDailyChatMessages();
    setChatOrbVisual('thinking');

    const diff = E.getDifficultyMeta(state.dailyDifficulty);
    const scene = state.dailyActiveSceneId ? E.getSceneById(state.dailyActiveSceneId) : null;
    const res = await E.chatAria({
      practiceMode: state.dailyMode,
      difficultyLevel: diff.id,
      difficultyLabel: diff.pillLabel,
      sceneId: scene ? scene.id : '',
      sceneTitle: scene ? scene.zh : '日常英语对话',
      sceneEn: scene ? scene.en : 'Daily English Chat',
      gradeLevel: state.activeGrade,
      topics: state.dailySelectedTopics,
      history: state.dailyChatMessages,
      userText: clean,
      isOpening: false,
      conversationKey: 'daily_' + (scene ? scene.id : 'free') + '_' + diff.id
    });

    if (state.view !== 'daily-chat' || state.dailySessionToken !== token) {
      state.dailyThinking = false;
      return;
    }
    state.dailyThinking = false;

    const aiText = res.replyEn || res.replyZh || '';
    state.dailyChatMessages.push({
      role: 'ai',
      text: aiText,
      zh: res.replyZh || '',
      tip: res.tip || '',
      zhExpanded: false
    });
    renderDailyChatMessages();
    setAriaSpeaking(true, aiText, 'aria', token);
  }

  async function finishDailyChatAndSave(openReportAfter = false) {
    stopAllAudio();
    clearDailyAutoTimer();
    const userTurns = state.dailyChatMessages.filter(m => m.role === 'user').length;
    if (userTurns >= 1) {
      const diff = E.getDifficultyMeta(state.dailyDifficulty);
      const scene = state.dailyActiveSceneId ? E.getSceneById(state.dailyActiveSceneId) : null;
      const sec = Math.max(8, Math.round((Date.now() - (state.dailySessionStartedAt || Date.now())) / 1000));
      const mm = String(Math.floor(sec / 60)).padStart(2, '0');
      const ss = String(sec % 60).padStart(2, '0');
      const report = await E.generateDailyReport({
        difficultyLevel: diff.id,
        sceneTitle: scene ? scene.zh : '自由口语对话',
        sceneEn: scene ? scene.en : 'Daily Chat',
        practiceMode: state.dailyMode,
        history: state.dailyChatMessages,
        durationSec: sec
      });
      const item = {
        id: 'daily_' + Date.now(),
        type: scene ? 'scene' : state.dailyMode,
        typeLabel: scene ? '情景演练' : (state.dailyMode === 'teach' ? '教学引导' : '自由对话'),
        sceneTitle: scene ? `${scene.zh} · ${scene.en}` : '自由对话',
        difficultyLabel: diff.pillLabel,
        title: scene ? `${scene.zh} · ${scene.en}` : '自由对话',
        durationSec: sec,
        meta: `${userTurns}轮对话 · ${mm}:${ss} · 综合 ${report.score || 88} 分`,
        report,
        messages: state.dailyChatMessages.slice()
      };
      E.saveDailyHistoryItem(item);
      state.dailyActiveSceneId = null;
      if (openReportAfter) {
        if (global.DailyHistoryUi) global.DailyHistoryUi.openReportDetailView(item);
      } else {
        showView('daily-lobby');
      }
      return;
    }
    state.dailyActiveSceneId = null;
    showView('daily-lobby');
  }

  /* ==================== 5. 同声传译 ==================== */
  function populateInterpretSelects() {
    const optsHtml = E.INTERPRET_LANGUAGES.map(l => `<option value="${esc(l.id)}">${esc(l.label)}</option>`).join('');
    $('interp-src-lang').innerHTML = optsHtml;
    $('interp-dst-lang').innerHTML = optsHtml;
    $('interp-src-lang').value = state.interpSrc;
    $('interp-dst-lang').value = state.interpDst;
  }

  function startInterpretSession(returnView = 'daily-lobby') {
    state.interpretReturnView = returnView;
    state.interpRunning = true;
    state.interpItems = [];
    showView('daily-interpret');
    $('interp-aria-avatar').innerHTML = buildAriaSvg(240, 'active');
    populateInterpretSelects();
    updateInterpretUi();
    renderInterpretFeed();
  }

  function updateInterpretUi() {
    const btn = $('btn-interp-toggle');
    const icon = $('interp-btn-icon');
    btn.classList.toggle('active', state.interpRunning);
    icon.style.borderRadius = state.interpRunning ? '6px' : '50%';
    $('interp-btn-label').textContent = state.interpRunning ? '点击结束同声传译' : '点击开启同声传译';
    $('interp-status-text').textContent = state.interpRunning ? 'AI 伙伴正在聆听' : '同声传译已暂停';
    $('interp-foot-status').textContent = state.interpRunning ? '正在实时翻译' : '点击上方按钮或直接输入翻译';
  }

  function renderInterpretFeed() {
    const feed = $('interp-feed');
    if (!state.interpItems.length) {
      feed.innerHTML = `<div style="color:#94a3b8;font-size:21px;margin-top:24px;">说一句话或直接在下方输入，AI 伙伴将实时同声传译为 ${esc(state.interpDst)}</div>`;
      return;
    }
    feed.innerHTML = state.interpItems.map((it, idx) => `
      <div>
        <div style="font-size:22px;color:#94a3b8;margin-bottom:4px;">${esc(it.src)}</div>
        <div style="font-size:32px;font-weight:800;color:#0f172a;display:inline-flex;align-items:center;gap:12px;">
          <span>${esc(it.dst)}</span>
          <button type="button" data-interp-play="${idx}" style="border:none;background:#eff6ff;color:#2563eb;width:36px;height:36px;border-radius:50%;cursor:pointer;font-size:16px;">🔊</button>
        </div>
      </div>`).join('');
    feed.scrollTop = feed.scrollHeight;
    feed.querySelectorAll('[data-interp-play]').forEach(b => {
      b.addEventListener('click', () => {
        const it = state.interpItems[Number(b.dataset.interpPlay)];
        if (it) speakText(it.dst, state.interpDst);
      });
    });
  }

  async function runSimultaneousTranslate(rawText) {
    const clean = String(rawText || '').trim();
    if (!clean) return;
    $('interp-text-input').value = '';
    $('interp-status-text').textContent = 'AI 伙伴正在翻译...';

    const res = await E.translateSpeech({
      sourceLang: state.interpSrc,
      targetLang: state.interpDst,
      text: clean
    });
    const translated = res.translated || clean;
    state.interpItems.push({ src: clean, dst: translated });
    renderInterpretFeed();
    $('interp-status-text').textContent = state.interpRunning ? 'AI 伙伴正在聆听' : '翻译完成';
    speakText(translated, state.interpDst);
  }

  function saveInterpretAndExit() {
    if (state.interpItems.length > 0) {
      E.saveDailyHistoryItem({
        id: 'interp_' + Date.now(),
        type: 'interpret',
        typeLabel: '同声传译',
        title: state.interpItems[0].src,
        meta: `${state.interpSrc} → ${state.interpDst} · ${state.interpItems.length}段译文`,
        messages: state.interpItems.map(it => ({ role: 'interp', src: it.src, dst: it.dst }))
      });
    }
    showView(state.interpretReturnView || 'daily-lobby');
  }

  function bindDailyChatEvents() {
    // Daily lobby, difficulty modal, scenes, chat, interpret, history
    $('btn-daily-difficulty').addEventListener('click', openDifficultyModal);
    $('btn-diff-cancel').addEventListener('click', () => $('modal-daily-difficulty').classList.remove('open'));
    $('btn-diff-save').addEventListener('click', () => {
      state.dailyDifficulty = E.saveDailyDifficulty(state.dailyTempDifficulty);
      $('modal-daily-difficulty').classList.remove('open');
      const diff = E.getDifficultyMeta(state.dailyDifficulty);
      renderDailyLobby();
      showToast(`已切换口语难度：${diff.pillLabel}`, 1800);
    });
    $('modal-daily-difficulty').addEventListener('click', (e) => {
      if (e.target === $('modal-daily-difficulty')) $('modal-daily-difficulty').classList.remove('open');
    });
    $('btn-wake-aria').addEventListener('click', () => {
      state.dailyScene = 'chat';
      state.dailyActiveSceneId = null;
      wakeAriaSession();
    });
    if ($('btn-dc-start-mic')) {
      $('btn-dc-start-mic').addEventListener('click', () => {
        if (state.dailyThinking) return;
        stopAllAudio();
        state.dailyVoiceActive = true;
        state.dailyVoicePaused = false;
        startDailyAutoListening(state.dailySessionToken);
      });
    }
    if ($('btn-dc-cancel-voice')) {
      $('btn-dc-cancel-voice').addEventListener('click', async () => {
        clearDailyAutoTimer();
        state.dailyVoiceActive = false;
        state.dailyVoicePaused = true;
        await stopActiveRecorder(false);
        updateDailyVoiceControls(false, '', false);
        showToast('已取消当前语音', 1400);
      });
    }
    if ($('btn-dc-mic-orb')) {
      $('btn-dc-mic-orb').addEventListener('click', async () => {
        if (state.dailyThinking) return;
        if (state.activeRec && !state.dailyVoicePaused) {
          if (typeof state.activeRec.isSpeaking === 'function' && state.activeRec.isSpeaking()) {
            await stopActiveRecorder(true);
            return;
          }
          state.dailyVoicePaused = true;
          clearDailyAutoTimer();
          await stopActiveRecorder(false);
          updateDailyVoiceControls(false, '', true);
        } else {
          state.dailyVoicePaused = false;
          startDailyAutoListening(state.dailySessionToken);
        }
      });
    }
    if ($('btn-dc-voice-send')) {
      $('btn-dc-voice-send').addEventListener('click', async () => {
        if (state.dailyThinking) return;
        if (state.activeRec && typeof state.activeRec.isSpeaking === 'function' && state.activeRec.isSpeaking()) {
          await stopActiveRecorder(true);
          return;
        }
        if (hasValidVoiceTranscript(state.dailyVoiceDraft)) {
          const draft = state.dailyVoiceDraft;
          state.dailyVoiceActive = false;
          state.dailyVoicePaused = true;
          updateDailyVoiceControls(false, '', false);
          sendDailyChatTurn(draft, state.dailySessionToken);
          return;
        }
        showToast('请先开口说英语后再点击发送', 1800);
      });
    }
    $('btn-back-from-chat').addEventListener('click', () => finishDailyChatAndSave(false));

    // Simultaneous interpret
    $('btn-exit-interp').addEventListener('click', saveInterpretAndExit);
    $('btn-interp-toggle').addEventListener('click', async () => {
      if (state.interpRunning) {
        state.interpRunning = false;
        await stopActiveRecorder(true);
        updateInterpretUi();
      } else {
        state.interpRunning = true;
        updateInterpretUi();
        await startVoiceCapture({
          onResult: (txt) => runSimultaneousTranslate(txt),
          onError: () => {}
        });
      }
    });
    $('btn-swap-langs').addEventListener('click', () => {
      const tmp = state.interpSrc;
      state.interpSrc = state.interpDst;
      state.interpDst = tmp;
      populateInterpretSelects();
    });
    $('interp-src-lang').addEventListener('change', (e) => { state.interpSrc = e.target.value; });
    $('interp-dst-lang').addEventListener('change', (e) => { state.interpDst = e.target.value; });
    $('btn-interp-send').addEventListener('click', () => runSimultaneousTranslate($('interp-text-input').value));
    $('interp-text-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') runSimultaneousTranslate($('interp-text-input').value);
    });
  }

  global.DailyChatUi = {
    init: bindDailyChatEvents,
    renderDailyLobby,
    renderDailyTopicsPicker,
    startInterpretSession
  };
})(window);
