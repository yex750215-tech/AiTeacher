'use strict';

const { log, readJsonBody, sendJson, initSseResponse, writeSseEvent, extractCleanJsonObj } = require('../中间件/跨域与响应工具');

function buildDiagnosisAnalyzeContext(parsed = {}) {
  const rawArr = Array.isArray(parsed.imageDataUrls)
    ? parsed.imageDataUrls.map((u) => String(u || '').trim()).filter(Boolean)
    : [];
  const primaryImg = String(parsed.imageDataUrl || '').trim();
  if (primaryImg && !rawArr.includes(primaryImg)) rawArr.unshift(primaryImg);
  const images = rawArr.slice(0, 4);
  const pagesCount = Math.max(1, Number(parsed.pagesCount || images.length || 1));
  const gradeLevel = String(parsed.gradeLevel || '中六').trim();
  const examSystem = String(parsed.examSystem || '香港DSE考试体系').trim();
  const studentName = String(parsed.studentName || '威小小').trim();
  const subjectHint = String(parsed.subjectHint || '自动识别').trim();
  const homeworkSummary = String(parsed.homeworkSummary || '').trim();

  const subjectInstruction = (!subjectHint || subjectHint === '自动识别')
    ? '请先自动判断照片内容所属学科（语文/数学/英语/物理/化学/生物/历史/地理等），并填入 subjectName 与 subjectTag'
    : `用户指定学科参考：${subjectHint}（若照片内容明显属于其他学科，请以照片实际学科为准）`;

  const prompt = [
    `请作为资深全科（语文、数学、英语、物理、化学、生物、历史、地理）HKDSE 及 K-12 学情诊断首席名师，结合学生信息（姓名：${studentName}，体系：${examSystem}，年级：${gradeLevel}，实传图片 ${images.length} 张 / 共 ${pagesCount} 页）仔细识别并深度诊断附带已作答作业/试卷照片。${subjectInstruction}。`,
    homeworkSummary ? `补充作业内容：${homeworkSummary}` : '',
    '严格注意真实性与学科差异化诊断：',
    '- 务必逐页真实识读每一张附带照片中的题目与手写答案，切勿虚构未出现的题数；homeworkQuestions 中每道题请标明所属页码 pageIndex（从 1 开始）。',
    '- 若为数理化：关注公式/化学方程式配平与条件、受力/几何模型、推导步骤链、单位与计算精度；errorBreakdown 与 dimensions 使用理科维度。',
    '- 若为语文/历史/地理/生物：关注材料/图表提取、专有名词与采分关键词命中情况、因果/实验对照逻辑；stepFindings 务必列出 hitPoints(已踩中得分点) 与 missPoints(遗漏采分点)。',
    '- 若为英语：关注时态三单、固定搭配、从句结构、阅读上下文推理；stepFindings 指出具体语法误区或好句亮点。',
    '严格只输出一个合法 JSON 对象（禁止 Markdown 反引号和多余说明文字），结构如下：',
    '{"subjectName":"物理","subjectTag":"物","subjectMode":"stem","paperType":"力学综合练习","score":58,"beatPercent":46,"speechBubble":"继续加油！","heroGreeting":"同学，可以先学习一下薄弱知识点，巩固一下基础哦","upliftSummary":"优先攻克核心薄弱点并补全关键步骤/采分点，预计掌握度可提升至 80 分+","errorBreakdown":[{"key":"concept","label":"概念原理偏差","pct":40,"count":1,"note":"简明指出具体哪道题概念混淆"},{"key":"method","label":"公式/方法漏步","pct":40,"count":1,"note":"简明指出漏步或采分缺失之处"},{"key":"reading","label":"审题/读图遗漏","pct":20,"count":1,"note":"简明指出漏看的关键词或图表条件"},{"key":"norm","label":"计算与表达规范","pct":0,"count":0,"note":"书写/单位/术语规范评价"}],"stepFindings":[{"qLabel":"第2题","pageIndex":1,"status":"wrong","title":"具体错因或采分亮点标题","detail":"结合学生手写内容的具体分析","hitPoints":["已答对或踩中的要点"],"missPoints":["遗漏的步骤或缺失的采分关键词"]}],"typeStats":[{"label":"选择题","total":4,"correct":3},{"label":"解答/材料题","total":2,"correct":1}],"dimensions":[{"label":"概念理解","val":55},{"label":"模型应用","val":52},{"label":"推导步骤","val":60},{"label":"审题读图","val":48},{"label":"计算规范","val":70}],"knowledgePoints":[{"id":"kp_1","name":"核心知识点名称","tags":["难点","易错点"],"mastery":25,"delta":0,"status":"weak","statusLabel":"高频易错","errorReason":"简明错因分析"}],"homeworkQuestions":[{"index":1,"pageIndex":1,"qType":"选择题","stem":"识别出的题目正文","studentAnswer":"学生作答","correctAnswer":"正确答案","isCorrect":false,"scoreStatus":"wrong","concept":"核心概念标题","steps":["步骤1...","步骤2..."]}]}'
  ].filter(Boolean).join('\n');

  return { images, pagesCount, gradeLevel, subjectHint, homeworkSummary, prompt };
}

function formatDiagnosisResponsePayload(result, images, pagesCount, homeworkSummary) {
  const data = extractCleanJsonObj(result);
  const metaFields = {
    thoughtText: (result && result.thoughtText) || '',
    elapsedMs: (result && result.elapsedMs) || 0,
    modelId: (result && result.modelId) || '',
    usage: (result && result.usage) || null,
    pagesAnalyzed: images.length || (homeworkSummary ? pagesCount : 0),
    engine: (result && result.engine) || '威学AI大模型'
  };
  if (data && (Array.isArray(data.knowledgePoints) || typeof data.score === 'number')) {
    return { ok: true, ...data, ...metaFields };
  }
  return {
    ok: false,
    rawText: (result && (result.rawText || result.text)) || '',
    ...metaFields
  };
}

function createDiagnosisController({ acpClient }) {
  function handleAnalyzeStream(req, res) {
    readJsonBody(req, 16 * 1024 * 1024).then(async (parsed) => {
      const ctx = buildDiagnosisAnalyzeContext(parsed);
      if (!ctx.images.length && !ctx.homeworkSummary) {
        sendJson(res, 400, { ok: false, error: '缺少待诊断作业图片或摘要' });
        return;
      }

      initSseResponse(res);

      const startMs = Date.now();
      let aborted = false;
      let tokenStageSent = false;
      req.on('close', () => { aborted = true; });

      log(`收到流式全科学情深度诊断请求 [${ctx.gradeLevel} / hint=${ctx.subjectHint} / 实传${ctx.images.length}图 / 共${ctx.pagesCount}页]...`);
      writeSseEvent(res, 'status', {
        stage: 'preparing',
        message: `已上传 ${ctx.images.length || ctx.pagesCount} 页原稿，正在识别学科与逐题作答...`,
        elapsedMs: 0
      });

      try {
        const result = await acpClient.ask({
          role: 'diagnosis_analyze',
          promptText: ctx.prompt,
          conversationKey: `diag_an_${Date.now()}`,
          model: parsed.model,
          imageDataUrls: ctx.images,
          imageDataUrl: ctx.images[0] || undefined,
          preserveRaw: true,
          timeoutMs: 55000,
          onThinking: (delta, fullThought) => {
            if (!aborted) {
              writeSseEvent(res, 'thinking', { delta, text: fullThought, elapsedMs: Date.now() - startMs });
            }
          },
          onToken: () => {
            if (!aborted && !tokenStageSent) {
              tokenStageSent = true;
              writeSseEvent(res, 'status', {
                stage: 'structuring',
                message: '推理完成，正在核算各题正误与生成结构化诊断报告...',
                elapsedMs: Date.now() - startMs
              });
            }
          }
        });

        if (!aborted) {
          writeSseEvent(res, 'done', formatDiagnosisResponsePayload(result, ctx.images, ctx.pagesCount, ctx.homeworkSummary));
          res.end();
        }
      } catch (err) {
        log('流式学情诊断分析失败:', err.message);
        if (!aborted) {
          writeSseEvent(res, 'error', { ok: false, error: err.message });
          res.end();
        }
      }
    }).catch((err) => {
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  function handleAnalyze(req, res) {
    readJsonBody(req, 16 * 1024 * 1024).then(async (parsed) => {
      const ctx = buildDiagnosisAnalyzeContext(parsed);
      if (!ctx.images.length && !ctx.homeworkSummary) {
        sendJson(res, 400, { ok: false, error: '缺少待诊断作业图片或摘要' });
        return;
      }

      log(`收到全科学情深度诊断请求 [${ctx.gradeLevel} / hint=${ctx.subjectHint} / 实传${ctx.images.length}图 / 共${ctx.pagesCount}页]...`);
      const result = await acpClient.ask({
        role: 'diagnosis_analyze',
        promptText: ctx.prompt,
        conversationKey: `diag_an_${Date.now()}`,
        model: parsed.model,
        imageDataUrls: ctx.images,
        imageDataUrl: ctx.images[0] || undefined,
        preserveRaw: true,
        timeoutMs: 55000
      });

      sendJson(res, 200, formatDiagnosisResponsePayload(result, ctx.images, ctx.pagesCount, ctx.homeworkSummary));
    }).catch((err) => {
      log('学情诊断分析失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  function handlePractice(req, res) {
    readJsonBody(req, 2 * 1024 * 1024).then(async (parsed) => {
      const knowledgePoint = String(parsed.knowledgePoint || '核心知识点').trim();
      const subjectName = String(parsed.subjectName || '数学').trim();
      const gradeLevel = String(parsed.gradeLevel || '中六').trim();
      const examSystem = String(parsed.examSystem || '香港DSE考试体系').trim();
      const mode = parsed.mode === 'boost' ? 'boost' : 'weak';
      const count = Math.max(2, Math.min(5, Number(parsed.count || 3)));

      const prompt = [
        `请作为资深【${subjectName}】命题名师，针对知识点【${knowledgePoint}】（学段：${examSystem} ${gradeLevel}，训练模式：${mode === 'boost' ? '精准提升进阶题' : '薄弱点举一反三巩固题'}），原创命制 ${count} 道高质量${subjectName}单项选择题。`,
        subjectName === '英语'
          ? '要求题干与 A/B/C 选项使用地道英文（可考语法填空、词汇搭配或短语境推理），解析用清晰中文说明。'
          : '要求题干清晰（文史地生可附简短材料背景，理化注意符号与单位），选项 A/B/C（3个选项）区分度合理、唯一正确答案、解析分步明了。',
        '严格只输出一个合法 JSON 对象（禁止 Markdown 反引号和多余说明）：',
        '{"practiceTitle":"举一反三练习","questions":[{"id":"ai_q1","type":"选择题","stem":"题干内容","options":[{"key":"A","text":"选项A"},{"key":"B","text":"选项B"},{"key":"C","text":"选项C"}],"answer":"C","explanation":"分步解题思路与易错提醒","knowledgePoint":"' + knowledgePoint + '"}]}'
      ].join('\n');

      log(`收到学情AI出题请求 [${subjectName} / ${knowledgePoint} / ${gradeLevel} / ${count}题]...`);
      const result = await acpClient.ask({
        role: 'diagnosis_practice',
        promptText: prompt,
        conversationKey: `diag_prac_${Date.now()}`,
        model: parsed.model,
        preserveRaw: true,
        timeoutMs: 36000
      });

      const data = extractCleanJsonObj(result);
      if (data && Array.isArray(data.questions) && data.questions.length) {
        sendJson(res, 200, { ok: true, ...data, engine: (result && result.engine) || '威学AI老师' });
      } else {
        sendJson(res, 200, { ok: false, rawText: (result && (result.rawText || result.text)) || '' });
      }
    }).catch((err) => {
      log('学情AI出题失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  return { handleAnalyzeStream, handleAnalyze, handlePractice };
}

module.exports = { createDiagnosisController };
