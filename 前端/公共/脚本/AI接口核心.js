/**
 * 威学100 平板端 AI 桥接核心请求与健康检测 (前端/公共/脚本/AI接口核心.js)
 */
(function (global) {
  'use strict';
  const DEFAULT_BRIDGE_ORIGIN = 'http://127.0.0.1:8766';
  let healthCache = { ts: 0, value: null };

  function getBaseUrl() {
    if (global.location && global.location.protocol && global.location.protocol.startsWith('http') && global.location.port === '8766') {
      return global.location.origin;
    }
    return DEFAULT_BRIDGE_ORIGIN;
  }

  async function checkHealth(force) {
    const now = Date.now();
    if (!force && healthCache.value && (now - healthCache.ts) < 6000) {
      return healthCache.value;
    }
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 900);
      const resp = await fetch(getBaseUrl() + '/api/health', { signal: ctrl.signal });
      clearTimeout(tid);
      if (resp.ok) {
        const data = await resp.json();
        const val = {
          online: true,
          acpState: data.acpState || 'ready',
          pluginInstalled: Boolean(data.pluginInstalled),
          ttsAvailable: Boolean(data.ttsAvailable),
          engine: data.engine || '威学AI老师',
          raw: data
        };
        healthCache = { ts: now, value: val };
        return val;
      }
    } catch (e) {}
    const down = { online: false, acpState: 'offline', pluginInstalled: false, ttsAvailable: false };
    healthCache = { ts: now, value: down };
    return down;
  }

  function buildPayload(opts) {
    return {
      text: opts.text || opts.userText || '',
      prompt: opts.prompt || '',
      role: opts.role || (opts.question ? 'homework' : 'tutor'),
      studyContext: opts.studyContext || null,
      question: opts.question || null,
      circledRegion: opts.circledRegion || null,
      history: Array.isArray(opts.history) ? opts.history : [],
      conversationKey: opts.conversationKey || '',
      model: opts.model || '',
      imageDataUrl: opts.imageDataUrl || ''
    };
  }

  async function ask(opts = {}) {
    const baseUrl = getBaseUrl();
    const payload = buildPayload(opts);
    const timeoutMs = opts.timeoutMs || 46000;
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), timeoutMs);

    if (typeof opts.onThinking === 'function') {
      opts.onThinking(payload.role === 'elf' ? 'AI助教 正在深度思考中...' : 'AI 老师正在深度思考中...');
    }

    let serverErrorMessage = '';
    try {
      const resp = await fetch(baseUrl + '/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl.signal
      });

      if (!resp.ok) {
        clearTimeout(tid);
        return { ok: false, offline: false, error: 'HTTP ' + resp.status };
      }

      if (resp.body && typeof resp.body.getReader === 'function') {
        const reader = resp.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';
        let finalDone = null;
        let streamedText = '';

        const processBlock = (block) => {
          const lines = block.split(/\r?\n/);
          let eventName = 'message';
          const dataLines = [];
          for (const line of lines) {
            if (line.startsWith('event:')) eventName = line.slice(6).trim();
            else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
          }
          if (!dataLines.length) return;
          let parsed = {};
          try { parsed = JSON.parse(dataLines.join('\n')); } catch (e) { return; }

          if ((eventName === 'status' || eventName === 'thinking') && typeof opts.onThinking === 'function') {
            opts.onThinking(parsed.text || parsed.message || (payload.role === 'elf' ? 'AI助教 思考中...' : '老师思考中...'));
          } else if (eventName === 'token') {
            if (parsed.text) streamedText = parsed.text;
            if (typeof opts.onToken === 'function') {
              opts.onToken(parsed.delta || '', streamedText);
            }
          } else if (eventName === 'done') {
            finalDone = parsed;
          } else if (eventName === 'error') {
            serverErrorMessage = parsed.error || 'AI stream error';
            throw new Error(serverErrorMessage);
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split(/\r?\n\r?\n/);
          buffer = parts.pop() || '';
          for (const part of parts) {
            if (part.trim()) processBlock(part);
          }
        }
        if (buffer.trim()) processBlock(buffer);
        clearTimeout(tid);

        const finalReply = (finalDone && finalDone.reply) || streamedText;
        if (finalReply) {
          return {
            ok: true,
            reply: finalReply,
            thought: (finalDone && finalDone.thought) || '',
            engine: (finalDone && finalDone.engine) || '威学AI老师',
            sessionId: (finalDone && finalDone.sessionId) || '',
            elapsedMs: (finalDone && finalDone.elapsedMs) || 0,
            blocked: Boolean(finalDone && finalDone.blocked),
            blockReason: (finalDone && finalDone.blockReason) || '',
            zone: (finalDone && finalDone.zone) || '',
            suggestedPrompts: Array.isArray(finalDone && finalDone.suggestedPrompts) ? finalDone.suggestedPrompts : [],
            studyContext: (finalDone && finalDone.studyContext) || null
          };
        }
      }
    } catch (streamErr) {
      if (ctrl.signal.aborted) {
        clearTimeout(tid);
        return { ok: false, offline: false, error: '请求超时，请再试一次' };
      }
      if (serverErrorMessage) {
        clearTimeout(tid);
        return { ok: false, offline: false, error: serverErrorMessage };
      }
    }

    // 普通 JSON /api/chat 兜底
    try {
      const resp2 = await fetch(baseUrl + '/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl.signal
      });
      clearTimeout(tid);
      if (resp2.ok) {
        const data = await resp2.json();
        if (data && data.reply) {
          return {
            ok: true,
            reply: data.reply,
            rawReply: data.rawReply || data.reply,
            thought: data.thought || '',
            engine: data.engine || '威学AI老师',
            sessionId: data.sessionId || '',
            elapsedMs: data.elapsedMs || 0,
            blocked: Boolean(data.blocked),
            blockReason: data.blockReason || '',
            zone: data.zone || '',
            suggestedPrompts: Array.isArray(data.suggestedPrompts) ? data.suggestedPrompts : [],
            studyContext: data.studyContext || null
          };
        }
      }
      return { ok: false, offline: false, error: 'HTTP ' + resp2.status };
    } catch (e) {
      clearTimeout(tid);
      return { ok: false, offline: true, error: e.message || 'Bridge unreachable' };
    }
  }

  async function evaluateHomework(opts = {}) {
    const baseUrl = getBaseUrl();
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), opts.timeoutMs || 46000);

    if (typeof opts.onThinking === 'function') {
      opts.onThinking('AI老师正在结合题目与板书深度思考...');
    }

    try {
      const resp = await fetch(baseUrl + '/api/homework/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: opts.mode || 'v1_answer',
          sceneType: opts.sceneType || '',
          question: opts.question || null,
          studentReply: opts.studentReply || '',
          circledRegion: opts.circledRegion || null,
          conversationKey: opts.conversationKey || '',
          history: Array.isArray(opts.history) ? opts.history.slice(-8) : [],
          boardSummary: opts.boardSummary || '',
          turnCount: Number(opts.turnCount) || 0,
          paceState: opts.paceState || null,
          studyContext: opts.studyContext || null,
          model: opts.model || ''
        }),
        signal: ctrl.signal
      });
      clearTimeout(tid);
      let data = null;
      try { data = await resp.json(); } catch (e) {}
      if (resp.ok && data && data.speechReply) {
        return { ok: true, ...data };
      }
      return {
        ok: false,
        offline: false,
        authRequired: Boolean(data && data.authRequired),
        error: (data && data.error) || ('HTTP ' + resp.status)
      };
    } catch (e) {
      clearTimeout(tid);
      return { ok: false, offline: true, error: e.message || 'Bridge unreachable' };
    }
  }


  global.AiBridge = Object.assign(global.AiBridge || {}, {
    getBaseUrl,
    checkHealth,
    ask,
    evaluateHomework
  });
})(window);
