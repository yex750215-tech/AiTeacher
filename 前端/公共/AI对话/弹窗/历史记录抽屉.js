/**
 * 威学100 AI 对话历史记录抽屉弹窗 (公共/AI对话/弹窗/历史记录抽屉.js)
 */
(function (global) {
  'use strict';
  const ctx = (global.__AiDialogCtx = global.__AiDialogCtx || {});

  function mountHistoryDrawerDOM(hostEl) {
    if (!hostEl || document.getElementById('ai-fs-history-drawer')) return;
    hostEl.insertAdjacentHTML('beforeend', `
      <div id="ai-fs-history-drawer" aria-label="对话记录">
        <div class="ai-fs-hd-header">
          <div class="ai-fs-hd-title">
            <span>对话记录</span>
            <span class="ai-fs-hist-count" id="ai-fs-hd-badge">0</span>
          </div>
          <button type="button" class="ai-fs-hd-close" id="ai-fs-hd-close" title="收起记录">✕</button>
        </div>
        <div class="ai-fs-hd-search-wrap">
          <div class="ai-fs-hd-search-box">
            <svg class="ai-fs-hd-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7.5"></circle>
              <line x1="16.5" y1="16.5" x2="21" y2="21"></line>
            </svg>
            <input type="text" class="ai-fs-hd-search" id="ai-fs-hd-search" placeholder="搜索对话记录" />
          </div>
        </div>
        <div class="ai-fs-hd-list" id="ai-fs-hd-list"></div>
        <div class="ai-fs-hd-footer">
          <span class="ai-fs-hd-summary" id="ai-fs-hd-summary">共 0 条对话</span>
          <button type="button" class="ai-fs-hd-clear-btn" id="ai-fs-hd-clear">清空记录</button>
        </div>
      </div>
      <div id="ai-fs-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="ai-fs-confirm-title" aria-hidden="true">
        <div class="ai-fs-confirm-card">
          <div class="ai-fs-confirm-icon" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
              <path d="M10 11v6"></path>
              <path d="M14 11v6"></path>
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
            </svg>
          </div>
          <div class="ai-fs-confirm-title" id="ai-fs-confirm-title">确认删除这条对话记录？</div>
          <div class="ai-fs-confirm-desc" id="ai-fs-confirm-desc">删除后将无法恢复。</div>
          <div class="ai-fs-confirm-actions">
            <button type="button" class="ai-fs-confirm-btn cancel" id="ai-fs-confirm-cancel">取消</button>
            <button type="button" class="ai-fs-confirm-btn danger" id="ai-fs-confirm-ok">确认删除</button>
          </div>
        </div>
      </div>
    `);
  }
  function formatHistoryTime(ts) {
    const d = new Date(ts || Date.now());
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `今天 ${hh}:${mm}`;
  }

  function getActiveStudyCtx() {
    if (typeof ctx.getCurrentStudyContext === 'function') {
      return ctx.getCurrentStudyContext();
    }
    return { systemId: 'dse', grade: '中六', gradeLevel: 12, stageKey: 's4_s6' };
  }

  function loadHistoryBuckets() {
    try {
      const raw = localStorage.getItem(ctx.AI_DIALOG_HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && !Array.isArray(parsed) && typeof parsed === 'object') {
          return parsed;
        }
      }
    } catch (e) {}
    return {};
  }

  function saveHistoryBuckets(buckets) {
    try {
      localStorage.setItem(ctx.AI_DIALOG_HISTORY_KEY, JSON.stringify(buckets || {}));
    } catch (e) {}
  }

  function loadDialogHistory() {
    const studyCtx = getActiveStudyCtx();
    const bucketKey = studyCtx.grade;
    const buckets = loadHistoryBuckets();
    if (Array.isArray(buckets[bucketKey])) {
      return buckets[bucketKey];
    }
    const seeded = typeof ctx.getDefaultHistorySessionsForStage === 'function'
      ? JSON.parse(JSON.stringify(ctx.getDefaultHistorySessionsForStage(studyCtx)))
      : [];
    buckets[bucketKey] = seeded;
    saveHistoryBuckets(buckets);
    return seeded;
  }

  function saveDialogHistory(list) {
    const studyCtx = getActiveStudyCtx();
    const buckets = loadHistoryBuckets();
    buckets[studyCtx.grade] = (list || []).slice(0, 200);
    saveHistoryBuckets(buckets);
  }

  function formatHistoryCount(count) {
    const n = Math.max(0, Number(count) || 0);
    return n > 99 ? '99+' : String(n);
  }

  function updateHistoryBadge() {
    const badge = document.getElementById('ai-fs-hist-count');
    if (badge) {
      badge.textContent = formatHistoryCount(loadDialogHistory().length);
    }
  }

  function upsertCurrentDialogSession() {
    const studyCtx = getActiveStudyCtx();
    const realTurns = (ctx.state.messages || [])
      .filter(m => m && m.id !== 'turn-welcome' && m.id !== 'turn-new-welcome' && m.aiText && !m.isThinking)
      .map(m => ({
        id: m.id,
        userVoice: m.userVoice || '',
        inputType: m.inputType === 'text' ? 'text' : 'voice',
        durationSec: m.durationSec || 0,
        aiText: m.aiText || '',
        isBlocked: Boolean(m.isBlocked),
        suggestedPrompts: Array.isArray(m.suggestedPrompts) ? m.suggestedPrompts.slice(0, 4) : [],
        liked: Boolean(m.liked),
        disliked: Boolean(m.disliked),
        showActions: true,
        showSpeaker: false
      }));
    if (!realTurns.length) {
      updateHistoryBadge();
      return;
    }
    realTurns[realTurns.length - 1].showSpeaker = true;

    const list = loadDialogHistory().filter(item => item.id !== ctx.rt.fsConversationKey);
    const now = Date.now();
    list.unshift({
      id: ctx.rt.fsConversationKey,
      systemId: studyCtx.systemId,
      grade: studyCtx.grade,
      gradeLevel: studyCtx.gradeLevel,
      title: realTurns[0].userVoice || 'AI助教 对话',
      updatedAt: now,
      timeLabel: formatHistoryTime(now),
      messages: realTurns
    });
    saveDialogHistory(list);
    updateHistoryBadge();
    if (ctx.rt.historyDrawerOpen) renderHistoryDrawer();
  }

  function renderHistoryDrawer() {
    const listEl = document.getElementById('ai-fs-hd-list');
    const hdBadge = document.getElementById('ai-fs-hd-badge');
    const topBadge = document.getElementById('ai-fs-hist-count');
    const summaryEl = document.getElementById('ai-fs-hd-summary');
    const all = loadDialogHistory();
    const formattedCount = formatHistoryCount(all.length);
    if (hdBadge) hdBadge.textContent = formattedCount;
    if (topBadge) topBadge.textContent = formattedCount;
    if (summaryEl) summaryEl.textContent = `共 ${all.length} 条对话`;
    if (!listEl) return;

    const kw = String(ctx.rt.historySearchQuery || '').trim().toLowerCase();
    const filtered = kw
      ? all.filter(s =>
          String(s.title || '').toLowerCase().includes(kw) ||
          (s.messages || []).some(m =>
            String(m.userVoice || '').toLowerCase().includes(kw) ||
            String(m.aiText || '').toLowerCase().includes(kw)
          )
        )
      : all;

    if (!filtered.length) {
      listEl.innerHTML = `<div class="ai-fs-hd-empty">${kw ? '未找到匹配的对话记录' : '暂无对话记录，向 AI助教 提问后会自动保存哦'}</div>`;
      return;
    }

    listEl.innerHTML = filtered.map(sess => {
      const msgs = sess.messages || [];
      const lastAi = msgs.length ? (msgs[msgs.length - 1].aiText || '') : '';
      const isCurrent = sess.id === ctx.rt.fsConversationKey;
      return `
        <div class="ai-fs-hd-card ${isCurrent ? 'active' : ''}" data-hd-session="${ctx.escapeHtml(sess.id)}">
          <button type="button" class="ai-fs-hd-del" data-hd-del="${ctx.escapeHtml(sess.id)}" title="删除此条记录" aria-label="删除此条记录">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
          </button>
          <div class="ai-fs-hd-q">${ctx.escapeHtml(sess.title || 'AI助教 对话')}</div>
          <div class="ai-fs-hd-a">${ctx.escapeHtml(lastAi)}</div>
          <div class="ai-fs-hd-meta">
            <span>${ctx.escapeHtml(sess.timeLabel || '最近')} · ${msgs.length} 轮对话</span>
            ${isCurrent ? '<span class="ai-fs-hd-current-tag">当前对话</span>' : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  function toggleHistoryDrawer(forceState) {
    const drawer = document.getElementById('ai-fs-history-drawer');
    const pill = document.getElementById('ai-fs-history-btn');
    if (!drawer) return;
    ctx.rt.historyDrawerOpen = typeof forceState === 'boolean' ? forceState : !ctx.rt.historyDrawerOpen;
    if (ctx.rt.historyDrawerOpen) {
      renderHistoryDrawer();
    } else {
      closeHistoryConfirmModal();
    }
    drawer.classList.toggle('open', ctx.rt.historyDrawerOpen);
    if (pill) pill.classList.toggle('active', ctx.rt.historyDrawerOpen);
  }

  function closeHistoryConfirmModal() {
    const modal = document.getElementById('ai-fs-confirm-modal');
    ctx.rt.confirmModalOpen = false;
    ctx.rt.pendingConfirmAction = null;
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  function openHistoryConfirmModal(options = {}) {
    const modal = document.getElementById('ai-fs-confirm-modal');
    const titleEl = document.getElementById('ai-fs-confirm-title');
    const descEl = document.getElementById('ai-fs-confirm-desc');
    const okBtn = document.getElementById('ai-fs-confirm-ok');
    if (!modal) {
      if (typeof options.onConfirm === 'function') options.onConfirm();
      return;
    }
    if (titleEl) titleEl.textContent = options.title || '确认删除？';
    if (descEl) descEl.textContent = options.desc || '删除后将无法恢复。';
    if (okBtn) okBtn.textContent = options.confirmText || '确认删除';
    ctx.rt.pendingConfirmAction = typeof options.onConfirm === 'function' ? options.onConfirm : null;
    ctx.rt.confirmModalOpen = true;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function deleteHistorySessionById(sessionId) {
    saveDialogHistory(loadDialogHistory().filter(s => s.id !== sessionId));
    renderHistoryDrawer();
    updateHistoryBadge();
    if (sessionId === ctx.rt.fsConversationKey && typeof ctx.startNewDialogSession === 'function') {
      ctx.startNewDialogSession({ skipSave: true, force: true, silent: true });
    }
    if (typeof ctx.showFsToast === 'function') {
      ctx.showFsToast('已删除该条对话记录');
    }
  }

  function openDeleteSessionConfirm(sessionId) {
    const sess = loadDialogHistory().find(s => s.id === sessionId);
    if (!sess) return;
    const rawTitle = String(sess.title || 'AI助教 对话').trim();
    const shortTitle = rawTitle.length > 22 ? rawTitle.slice(0, 22) + '...' : rawTitle;
    const isCurrent = sessionId === ctx.rt.fsConversationKey;
    openHistoryConfirmModal({
      title: '删除这条对话记录？',
      desc: isCurrent
        ? `将删除「${shortTitle}」并重置当前对话，删除后无法恢复。`
        : `将删除「${shortTitle}」，删除后将无法恢复。`,
      confirmText: '确认删除',
      onConfirm: () => deleteHistorySessionById(sessionId)
    });
  }

  function clearAllHistorySessions() {
    saveDialogHistory([]);
    renderHistoryDrawer();
    updateHistoryBadge();
    if (typeof ctx.showFsToast === 'function') {
      ctx.showFsToast('已清空全部对话记录');
    }
  }

  function openClearHistoryConfirm() {
    const total = loadDialogHistory().length;
    if (!total) {
      if (typeof ctx.showFsToast === 'function') ctx.showFsToast('当前暂无对话记录');
      return;
    }
    openHistoryConfirmModal({
      title: '清空全部对话记录？',
      desc: `将永久清空全部 ${total} 条历史对话记录，删除后无法恢复。`,
      confirmText: '确认清空',
      onConfirm: clearAllHistorySessions
    });
  }

  function loadDialogSession(sessionId) {
    const sess = loadDialogHistory().find(s => s.id === sessionId);
    if (!sess) return;
    upsertCurrentDialogSession();
    ctx.rt.sessionEpoch = (ctx.rt.sessionEpoch || 0) + 1;
    if (typeof ctx.stopAllActiveVoiceAndSpeech === 'function') {
      ctx.stopAllActiveVoiceAndSpeech();
    } else {
      ctx.state.speakingMsgId = null;
      if (window.TeacherVoice) window.TeacherVoice.stop();
      if ('speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch (e) {}
      }
    }
    ctx.rt.fsConversationKey = sess.id;
    ctx.state.messages = JSON.parse(JSON.stringify(sess.messages || []));
    if (ctx.state.messages.length) {
      ctx.state.messages.forEach(m => {
        m.showSpeaker = false;
        m.showActions = true;
        m.isThinking = false;
        m.isBlocked = Boolean(m.isBlocked);
        m.suggestedPrompts = Array.isArray(m.suggestedPrompts) ? m.suggestedPrompts : [];
        m.inputType = m.inputType === 'text' ? 'text' : 'voice';
        if (m.inputType === 'voice' && !m.durationSec) {
          m.durationSec = typeof ctx.estimateVoiceDuration === 'function' ? ctx.estimateVoiceDuration(m.userVoice) : 2;
        }
      });
      ctx.state.messages[ctx.state.messages.length - 1].showSpeaker = true;
    }
    ctx.refreshChatStream(true, false);
    renderHistoryDrawer();
    toggleHistoryDrawer(false);
  }

  ctx.mountHistoryDrawerDOM = mountHistoryDrawerDOM;
  ctx.formatHistoryTime = formatHistoryTime;
  ctx.loadDialogHistory = loadDialogHistory;
  ctx.saveDialogHistory = saveDialogHistory;
  ctx.updateHistoryBadge = updateHistoryBadge;
  ctx.upsertCurrentDialogSession = upsertCurrentDialogSession;
  ctx.renderHistoryDrawer = renderHistoryDrawer;
  ctx.toggleHistoryDrawer = toggleHistoryDrawer;
  ctx.loadDialogSession = loadDialogSession;
  ctx.openHistoryConfirmModal = openHistoryConfirmModal;
  ctx.closeHistoryConfirmModal = closeHistoryConfirmModal;
  ctx.openDeleteSessionConfirm = openDeleteSessionConfirm;
  ctx.openClearHistoryConfirm = openClearHistoryConfirm;
})(window);
