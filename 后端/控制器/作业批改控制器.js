'use strict';

const { log, readJsonBody, sendJson, extractCleanJsonObj } = require('../中间件/跨域与响应工具');
const { sanitizeSpeechText } = require('../服务/深度引擎客户端');
const { buildChalkboardEvalPrompt, extractChalkboardJson } = require('../服务/小黑板评测辅助');
const localOcr = require('../服务/本地OCR服务');
const {
  buildQuestionsFromWinRtOcr,
  buildOcrFallbackEvaluateResponse
} = require('../服务/本地算题识别辅助');
const {
  resolveCurrentGradeContext,
  getEffectiveQuotas,
  buildGradeSystemDirective
} = require('../服务/教学年级策略');

function isAuthFailureMessage(msg) {
  return /(authentication\s*required|unauthenticated|unauthorized|login\s*required|auth.*expired)/i.test(String(msg || ''));
}

function createHomeworkController({ acpClient }) {
  function handleEvaluate(req, res) {
    readJsonBody(req).then(async (parsed) => {
      req.__parsedBodyForFallback = parsed;
      const q = parsed.question || {};
      const evalMode = parsed.mode || 'v1_answer';
      const isFastMode = evalMode === 'fast_explain' || evalMode === 'fast_followup' || evalMode === 'fast_continue';
      const roleName = isFastMode ? 'chalkboard_fast' : 'chalkboard';
      const gradeCtx = resolveCurrentGradeContext(parsed.studyContext);
      const cropImage = parsed.circledRegion && parsed.circledRegion.cropDataUrl;
      const quotas = getEffectiveQuotas(gradeCtx, q, {
        studentReply: parsed.studentReply || '',
        hasQuestionImage: Boolean(cropImage),
        knownDifficulty: (parsed.paceState && parsed.paceState.difficulty) || ''
      });
      const gradeSystemPrompt = buildGradeSystemDirective(roleName, gradeCtx);
      const evalPrompt = buildChalkboardEvalPrompt(parsed);
      const conversationKey = parsed.conversationKey || (q.id ? `chalk_${q.id}` : 'chalk_default');
      log(`收到黑板结构化评估请求 [mode=${evalMode}, grade=${gradeCtx.grade}(${gradeCtx.tierKey}), difficulty=${quotas.difficulty}(${quotas.difficultyLabel}), maxSegs=${quotas.maxSegmentsPerTurn}/${quotas.gradeMaxSegments}]`);

      const result = await acpClient.ask({
        role: roleName,
        cacheScope: gradeCtx.tierKey,
        systemPrompt: gradeSystemPrompt,
        promptText: evalPrompt,
        conversationKey,
        model: parsed.model,
        imageDataUrl: cropImage,
        preserveRaw: true,
        timeoutMs: cropImage ? 25000 : 20000
      });

      const fallbackReply = isFastMode
        ? '这道题按关键步骤直接计算即可得出最终正确答案。'
        : (gradeCtx.tierKey === 's4_s6' || gradeCtx.tierKey === 's1_s3'
            ? '我们把关键推导步骤写在黑板上，接着往后核对结论。'
            : '你的思考很有方向！我们把关键这一步写在黑板上，再顺着往下算一步。');
      const structured = extractChalkboardJson(result.rawText || result.text, fallbackReply, evalMode, {
        gradeCtx,
        quotas,
        hasQuestionImage: Boolean(cropImage),
        paceState: parsed.paceState,
        question: q
      });

      sendJson(res, 200, {
        ...structured,
        reply: structured.speechReply,
        elapsedMs: result.elapsedMs || 0,
        engine: result.engine || '威学AI老师'
      });
    }).catch(async (err) => {
      const errMsg = (err && err.message) ? err.message : String(err || '');
      const authRequired = isAuthFailureMessage(errMsg) || Boolean(acpClient && acpClient.authRequired);
      log('黑板结构化评估异常:', errMsg);
      try {
        const bodyParsed = req.__parsedBodyForFallback || null;
        const cropImage = bodyParsed && bodyParsed.circledRegion && bodyParsed.circledRegion.cropDataUrl;
        let ocrData = null;
        if (cropImage) {
          ocrData = await localOcr.recognizeDataUrl(cropImage, 6000, log).catch(() => null);
        }
        if (ocrData && ocrData.ok) {
          const fallbackPayload = buildOcrFallbackEvaluateResponse({
            parsed: bodyParsed,
            ocrData,
            authRequired
          });
          if (fallbackPayload) {
            sendJson(res, 200, {
              ...fallbackPayload,
              reply: fallbackPayload.speechReply,
              engine: '威学本地OCR兜底'
            });
            return;
          }
        }
      } catch (e) {}
      sendJson(res, 500, { ok: false, authRequired, error: errMsg });
    });
  }

  function handleRecognize(req, res) {
    readJsonBody(req, 12 * 1024 * 1024).then(async (parsed) => {
      const imageDataUrl = String(parsed.imageDataUrl || '').trim();
      if (!imageDataUrl) {
        sendJson(res, 400, { error: '缺少作业图片数据' });
        return;
      }
      const boxesHint = Array.isArray(parsed.boxesHint) ? parsed.boxesHint : [];
      const hintText = boxesHint.length
        ? `\n参考像素位置提示(归一化 0~1，仅供参考；若提示仅框到局部单行，请务必输出覆盖整道完整题目的准确包围框)：${JSON.stringify(boxesHint)}`
        : '';
      const recognizePrompt =
        '请仔细查看这张作业图片，识别图片中的所有题目并逐题核对批改结果。' +
        '务必按从上到下、从左到右的顺序列出每一道完整算式或题目：若一道大题包含多行题干以及下属的 (a)(b)(c) / (1)(2)(3) 小问，必须合并为【同一道完整题目】且其归一化 box(x,y,w,h in 0~1) 必须完整包住该题从首行题干最左端到末行最右端和最底端的全部内容（绝对不要只框其中一行，也不要把同一题的各个小问拆碎成多道题）！' +
        '同时针对每道题所属学科、考点和学生错因生成2个贴合题意的口语化快捷提问（suggestedQuestions，严禁套用“用到了什么数学概念”等固定模板）。' +
        hintText +
        '\n严格只输出一个合法JSON对象（不要Markdown代码块或解释前后文），格式为：\n' +
        '{"title":"作业批改结果","questions":[{"index":1,"box":{"x":0.2,"y":0.1,"w":0.5,"h":0.08},"label":"7 + 9 = 15","questionType":"口算计算题 · 20以内进位加法","studentAnswer":"7 + 9 = 15","correctAnswer":"7 + 9 = 16","isCorrect":false,"operationType":"进行加法运算","explanation":"可以用“凑十法”：把 7 拆成 6 和 1，先算 1 + 9 = 10，再算 10 + 6 = 16。","knowledgeName":"20以内进位加法","suggestedQuestions":["为什么 7 + 9 等于 16 不是 15 呀？","用凑十法算 7 + 9 时拆哪个数更快？"]}]}';

      log('收到整页作业多模态识题批改请求...');
      let result = null;
      let aiErr = null;
      try {
        result = await acpClient.ask({
          role: 'homework',
          promptText: recognizePrompt,
          conversationKey: `hw_ocr_${Date.now()}`,
          model: parsed.model,
          imageDataUrl,
          preserveRaw: true,
          timeoutMs: 35000
        });
      } catch (err) {
        aiErr = err;
        log('整页作业识别异常:', err.message);
      }

      const data = result ? extractCleanJsonObj(result) : null;
      if (data && Array.isArray(data.questions) && data.questions.length) {
        const cleanedQuestions = data.questions.slice(0, 12).map((q) => {
          const item = Object.assign({}, q);
          item.suggestedQuestions = Array.isArray(q && q.suggestedQuestions)
            ? q.suggestedQuestions.map((s) => sanitizeSpeechText(s)).filter(Boolean).slice(0, 2)
            : [];
          return item;
        });
        sendJson(res, 200, {
          ok: true,
          title: sanitizeSpeechText(data.title || '实拍作业批改 · 智能识别'),
          questions: cleanedQuestions,
          elapsedMs: result.elapsedMs || 0
        });
        return;
      }

      // AI 识图失败/未登录/未解析时，自动启用 Windows WinRT OCR + 本地算式批改兜底
      const authRequired = isAuthFailureMessage(aiErr && aiErr.message) || Boolean(acpClient && acpClient.authRequired);
      const ocrData = await localOcr.recognizeDataUrl(imageDataUrl, 9000, log).catch(() => null);
      const ocrQuestions = buildQuestionsFromWinRtOcr(ocrData, boxesHint, { authRequired });
      if (ocrQuestions.length > 0) {
        log(`本地 WinRT OCR 兜底识题成功：共识别 ${ocrQuestions.length} 道题目`);
        sendJson(res, 200, {
          ok: true,
          ocrFallback: true,
          authRequired,
          title: '实拍作业批改 · 本地高精度识别',
          questions: ocrQuestions,
          elapsedMs: (result && result.elapsedMs) || 0
        });
        return;
      }

      sendJson(res, 200, {
        ok: false,
        authRequired,
        error: (aiErr && aiErr.message) || '未解析出结构化题目结果'
      });
    }).catch((err) => {
      log('整页作业识别异常:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  function handleSuggestQuestions(req, res) {
    readJsonBody(req).then(async (parsed) => {
      const q = parsed.question && typeof parsed.question === 'object' ? parsed.question : {};
      const gradeCtx = resolveCurrentGradeContext(parsed.studyContext);
      const promptText = [
        `[CHALKBOARD_EVAL] 请根据下面这道具体作业题的学科特点、题目内容、学生作答与解析，站在香港 DSE【${gradeCtx.grade}（${gradeCtx.tierLabel}）】学生视角生成 2 个最自然、口语化、针对性强、切合该年级认知水平与该题核心疑惑的快捷追问（不超过22字/句，绝不要使用“用到了什么数学概念”等生硬通用模板！）。`,
        `【学生当前年级】${gradeCtx.grade}（${gradeCtx.tierLabel}，只看当前年级）`,
        `【题目】${q.label || ''}`,
        q.studentAnswer ? `【学生作答】${q.studentAnswer}` : '',
        q.correctAnswer ? `【正确答案】${q.correctAnswer}` : '',
        `【是否正确】${q.isCorrect ? '正确' : '错误'}`,
        q.analysis ? `【题目解析】${q.analysis}` : '',
        '严格仅输出一个合法 JSON 对象（不要 Markdown 代码块）：{"suggestedQuestions":["追问1？","追问2？"]}'
      ].filter(Boolean).join('\n');

      const convKey = parsed.conversationKey || (q.id ? `hw_suggest_${q.id}` : `hw_suggest_${Date.now()}`);
      const result = await acpClient.ask({
        role: 'homework',
        cacheScope: gradeCtx.tierKey,
        promptText,
        conversationKey: convKey,
        model: parsed.model,
        preserveRaw: true,
        timeoutMs: 25000
      });

      const obj = extractCleanJsonObj(result);
      let suggestedQuestions = [];
      if (obj && Array.isArray(obj.suggestedQuestions)) {
        suggestedQuestions = obj.suggestedQuestions.map((s) => sanitizeSpeechText(s)).filter(Boolean).slice(0, 2);
      }
      sendJson(res, 200, {
        ok: suggestedQuestions.length > 0,
        suggestedQuestions,
        elapsedMs: (result && result.elapsedMs) || 0
      });
    }).catch((err) => {
      const errMsg = (err && err.message) ? err.message : String(err || '');
      const authRequired = isAuthFailureMessage(errMsg) || Boolean(acpClient && acpClient.authRequired);
      log('快捷追问生成异常:', errMsg);
      sendJson(res, 500, { ok: false, authRequired, error: errMsg });
    });
  }

  return { handleEvaluate, handleRecognize, handleSuggestQuestions };
}

module.exports = { createHomeworkController };
