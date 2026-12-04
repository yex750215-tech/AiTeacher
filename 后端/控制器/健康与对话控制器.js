'use strict';

const fs = require('fs');
const { AGY_PATH, hasAiTeacherPlugin } = require('../配置/服务配置');
const { log, readJsonBody, sendJson, initSseResponse, writeSseEvent } = require('../中间件/跨域与响应工具');
const { sanitizeSpeechText } = require('../服务/深度引擎客户端');
const { buildContextualPrompt } = require('../服务/小黑板评测辅助');
const { resolveStudyContext, evaluateElfCompliance, buildElfSystemPrompt } = require('../服务/学段合规门禁');
const asrSenseVoice = require('../服务/离线语音识别服务');

function createHealthAndChatController({ acpClient, isTtsAvailable, getDictCacheStats }) {
  function handleHealth(_req, res) {
    const cooldownRemainingMs = typeof acpClient.getCooldownRemainingMs === 'function'
      ? acpClient.getCooldownRemainingMs()
      : 0;
    sendJson(res, 200, {
      status: 'ok',
      engine: '威学AI老师',
      harnessRunning: fs.existsSync(AGY_PATH),
      acpState: acpClient.state,
      acpError: acpClient.lastError || '',
      acpAuthRequired: Boolean(acpClient.authRequired),
      acpCooldownRemainingMs: cooldownRemainingMs,
      acpStats: acpClient.stats || null,
      dictCacheStats: typeof getDictCacheStats === 'function' ? getDictCacheStats() : null,
      pluginInstalled: hasAiTeacherPlugin(),
      ttsAvailable: isTtsAvailable(),
      sttEngine: asrSenseVoice.isModelAvailable()
        ? 'SenseVoice-ONNX (zh/en 本地高精度) + Windows SAPI'
        : 'Windows SAPI zh-CN + Web Speech',
      timestamp: Date.now()
    });
  }

  function handleChat(req, res) {
    readJsonBody(req, 24 * 1024 * 1024).then(async (parsed) => {
      const role = parsed.role || (parsed.question ? 'homework' : 'bunny');
      const rawUserText = String(parsed.text || '').trim();
      const rawPromptText = String(parsed.prompt || '').trim();

      if (!rawUserText && !rawPromptText && !parsed.question) {
        sendJson(res, 400, { error: '输入内容不能为空哦！' });
        return;
      }

      let studyContext = null;
      let elfGuard = null;
      let systemPrompt = '';
      let cacheScope = '';

      if (role === 'elf') {
        studyContext = resolveStudyContext(parsed.studyContext || { grade: parsed.grade, examSystem: parsed.examSystem });
        elfGuard = evaluateElfCompliance({
          text: rawUserText || rawPromptText,
          studyContext
        });
        if (!elfGuard.allowed) {
          log(`AI助教前置拦截 [grade=${studyContext.grade}, reason=${elfGuard.reason}]: "${(rawUserText || rawPromptText).slice(0, 60)}"`);
          sendJson(res, 200, {
            reply: elfGuard.reply,
            rawReply: elfGuard.reply,
            thought: '',
            blocked: true,
            blockReason: elfGuard.reason,
            zone: elfGuard.zone,
            suggestedPrompts: elfGuard.suggestedPrompts || [],
            studyContext,
            elapsedMs: 1,
            engine: '威学AI老师-学段门禁'
          });
          return;
        }
        systemPrompt = buildElfSystemPrompt(studyContext, elfGuard);
        cacheScope = `${studyContext.systemId}_L${studyContext.gradeLevel}`;
      }

      const promptText = buildContextualPrompt({
        ...parsed,
        studyContext: studyContext || parsed.studyContext,
        turnDirective: elfGuard && elfGuard.turnDirective ? elfGuard.turnDirective : ''
      });
      if (!promptText) {
        sendJson(res, 400, { error: '输入内容不能为空哦！' });
        return;
      }

      const conversationKey = parsed.conversationKey || (parsed.question && parsed.question.id ? `q_${parsed.question.id}` : '');
      const imageDataUrls = Array.isArray(parsed.imageDataUrls) ? parsed.imageDataUrls.filter(Boolean).slice(0, 4) : [];
      const imageDataUrl = (parsed.circledRegion && parsed.circledRegion.cropDataUrl) || parsed.imageDataUrl || imageDataUrls[0] || '';

      log(`收到 AI 对话请求 [role=${role}${studyContext ? `, grade=${studyContext.grade}` : ''}]: "${promptText.slice(0, 72)}"`);

      const result = await acpClient.ask({
        role,
        promptText,
        systemPrompt,
        cacheScope,
        conversationKey,
        model: parsed.model,
        imageDataUrl,
        imageDataUrls: imageDataUrls.length ? imageDataUrls : undefined,
        timeoutMs: 55000
      });

      const reply = (result && result.text) || '老师刚刚认真思考了一下，我们一起顺着关键步骤再来试试看！';
      log(`威学AI老师回答 (${result.elapsedMs}ms): "${reply.slice(0, 80)}"`);

      sendJson(res, 200, {
        reply,
        rawReply: result.rawText || reply,
        thought: result.thoughtText || '',
        sessionId: result.sessionId || '',
        modelId: result.modelId || '',
        elapsedMs: result.elapsedMs || 0,
        engine: result.engine || '威学AI老师',
        blocked: false,
        zone: elfGuard ? elfGuard.zone : 'default',
        studyContext
      });
    }).catch((err) => {
      log('调用 威学AI老师 出错:', err.message);
      sendJson(res, 500, { error: err.message, engine: '威学AI老师' });
    });
  }

  function handleChatStream(req, res) {
    readJsonBody(req).then(async (parsed) => {
      const role = parsed.role || (parsed.question ? 'homework' : 'bunny');
      const rawUserText = String(parsed.text || '').trim();
      const rawPromptText = String(parsed.prompt || '').trim();

      if (!rawUserText && !rawPromptText && !parsed.question) {
        sendJson(res, 400, { error: '输入内容不能为空哦！' });
        return;
      }

      let studyContext = null;
      let elfGuard = null;
      let systemPrompt = '';
      let cacheScope = '';

      if (role === 'elf') {
        studyContext = resolveStudyContext(parsed.studyContext || { grade: parsed.grade, examSystem: parsed.examSystem });
        elfGuard = evaluateElfCompliance({
          text: rawUserText || rawPromptText,
          studyContext
        });
        if (!elfGuard.allowed) {
          log(`流式 AI助教前置拦截 [grade=${studyContext.grade}, reason=${elfGuard.reason}]: "${(rawUserText || rawPromptText).slice(0, 60)}"`);
          initSseResponse(res);
          writeSseEvent(res, 'done', {
            reply: elfGuard.reply,
            blocked: true,
            blockReason: elfGuard.reason,
            zone: elfGuard.zone,
            suggestedPrompts: elfGuard.suggestedPrompts || [],
            studyContext,
            elapsedMs: 1,
            engine: '威学AI老师-学段门禁'
          });
          res.end();
          return;
        }
        systemPrompt = buildElfSystemPrompt(studyContext, elfGuard);
        cacheScope = `${studyContext.systemId}_L${studyContext.gradeLevel}`;
      }

      const promptText = buildContextualPrompt({
        ...parsed,
        studyContext: studyContext || parsed.studyContext,
        turnDirective: elfGuard && elfGuard.turnDirective ? elfGuard.turnDirective : ''
      });
      if (!promptText) {
        sendJson(res, 400, { error: '输入内容不能为空哦！' });
        return;
      }

      initSseResponse(res);

      const conversationKey = parsed.conversationKey || (parsed.question && parsed.question.id ? `q_${parsed.question.id}` : '');
      const imageDataUrl = (parsed.circledRegion && parsed.circledRegion.cropDataUrl) || parsed.imageDataUrl || '';
      let aborted = false;
      req.on('close', () => { aborted = true; });

      log(`收到流式 AI 请求 [role=${role}${studyContext ? `, grade=${studyContext.grade}` : ''}]: "${promptText.slice(0, 72)}"`);
      writeSseEvent(res, 'status', { stage: 'thinking', message: role === 'elf' ? 'AI助教 正在思考中...' : '威学AI老师 正在思考中...' });

      try {
        const result = await acpClient.ask({
          role,
          promptText,
          systemPrompt,
          cacheScope,
          conversationKey,
          model: parsed.model,
          imageDataUrl,
          timeoutMs: 45000,
          onThinking: (delta, fullThought) => {
            if (!aborted) writeSseEvent(res, 'thinking', { delta, text: fullThought });
          },
          onToken: (delta, fullText) => {
            if (!aborted) writeSseEvent(res, 'token', { delta, text: sanitizeSpeechText(fullText) });
          }
        });
        if (!aborted) {
          writeSseEvent(res, 'done', {
            reply: result.text || '我们一起来梳理一下这道题的突破口吧！',
            thought: result.thoughtText || '',
            sessionId: result.sessionId || '',
            modelId: result.modelId || '',
            elapsedMs: result.elapsedMs || 0,
            engine: result.engine,
            blocked: false,
            zone: elfGuard ? elfGuard.zone : 'default',
            studyContext
          });
          res.end();
        }
      } catch (acpErr) {
        log('流式 ACP 调用失败:', acpErr.message);
        if (!aborted) {
          writeSseEvent(res, 'error', { error: acpErr.message });
          res.end();
        }
      }
    }).catch((err) => {
      sendJson(res, 500, { error: err.message });
    });
  }

  return { handleHealth, handleChat, handleChatStream };
}

module.exports = { createHealthAndChatController };
