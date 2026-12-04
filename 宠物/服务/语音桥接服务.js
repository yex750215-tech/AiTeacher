const http = require('http');
const cp = require('child_process');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const { DeepSeekHarnessAcpClient, sanitizeSpeechText } = require('./deep_harness_acp');
const asrSenseVoice = require('./asr_sensevoice');

let EdgeTTS = null;
try {
  EdgeTTS = require('@andresaya/edge-tts').EdgeTTS;
} catch (e) {}

const AGY_PATH = 'C:\\Users\\张俊加\\AppData\\Local\\agy\\bin\\agy.exe';
const PLUGIN_CHECK_PATHS = [
  path.resolve(__dirname, '../../.agents/plugins/ai-teacher-companion/plugin.json'),
  path.join(process.env.USERPROFILE || '', '.gemini', 'config', 'plugins', 'ai-teacher-companion', 'plugin.json')
];
const PORT = 8766;
const BASE_DIR = path.resolve(__dirname, '..');
const TTS_CACHE_DIR = path.resolve(BASE_DIR, '..', '公共', 'voice-pack', 'cache');
const ttsMemoryCache = new Map();

// 确保输出日志
function log(...args) {
  const time = new Date().toLocaleTimeString();
  console.log(`[威学AI老师服务 ${time}]`, ...args);
}

const acpClient = new DeepSeekHarnessAcpClient({
  agyPath: AGY_PATH,
  log
});

function hasAiTeacherPlugin() {
  return PLUGIN_CHECK_PATHS.some(p => {
    try { return Boolean(p && fs.existsSync(p)); } catch (e) { return false; }
  });
}

function readJsonBody(req, maxBytes = 6 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', chunk => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  if (res.writableEnded) return;
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function writeSseEvent(res, eventName, data) {
  if (res.writableEnded) return;
  res.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
}

function buildContextualPrompt(parsed) {
  const customPrompt = String(parsed.prompt || '').trim();
  const userText = String(parsed.text || '').trim();
  if (customPrompt && !parsed.question) {
    return customPrompt;
  }

  const role = parsed.role || (parsed.question ? 'homework' : 'bunny');
  const q = parsed.question && typeof parsed.question === 'object' ? parsed.question : null;
  const parts = [];

  if (q) {
    parts.push(`【当前题目】${q.label || '作业题目'}`);
    if (q.studentAnswer) parts.push(`【学生作答】${q.studentAnswer}`);
    if (q.correctAnswer) parts.push(`【参考答案】${q.correctAnswer}`);
    if (typeof q.isCorrect === 'boolean') parts.push(`【批改状态】${q.isCorrect ? '正确' : '错误/待订正'}`);
    if (q.analysis) parts.push(`【标准解析参考】${q.analysis}`);
  }

  if (parsed.circledRegion) {
    if (parsed.circledRegion.isQuestionCrop) {
      parts.push('【交互说明】已附带当前作业题目的截图区域，请结合截图中的具体算式/文字和学生作答进行讲解。');
    } else {
      parts.push('【交互说明】学生刚刚在作业纸上画圈标注了局部区域并针对此处提问，请结合圈选截图直接解答。');
    }
  }

  if (Array.isArray(parsed.history) && parsed.history.length > 0 && !parsed.skipHistorySummary) {
    const recent = parsed.history.slice(-4).map(h => {
      const u = String(h.user || h.userVoice || '').trim();
      const a = String(h.reply || h.aiText || '').trim();
      return (u ? `学生：${u}\n` : '') + (a ? `老师：${a}` : '');
    }).filter(Boolean).join('\n');
    if (recent) parts.push(`【此前对话记忆】\n${recent}`);
  }

  if (customPrompt) {
    parts.push(`【附加教学要求】${customPrompt}`);
  }

  if (userText) {
    const speaker = role === 'bunny' ? '小主人' : '学生';
    parts.push(`【${speaker}当前提问/回答】${userText}`);
  }

  return parts.join('\n') || userText || customPrompt;
}

function buildChalkboardEvalPrompt(parsed) {
  const mode = parsed.mode || 'v1_answer';
  const q = parsed.question && typeof parsed.question === 'object' ? parsed.question : {};
  const studentReply = String(parsed.studentReply || '').trim();
  const hr = q.handRaiseBoard || {};

  let taskDesc = '你是一位耐心温柔的 1对1 私人家庭教师。请认真倾听学生刚才的回答，先肯定可取之处，再根据掌握程度做启发式推进（若答对中间步则补写这一步并追问下一步；若答对最终答案则表扬并追问验算或举一反三变式题；若答错或卡壳则不急着报答案，改给小梯子并换一个更易答对的问题），每次回复最后必须抛出 1 个清晰的小问题等待学生思考回答！';
  if (mode === 'handraise') {
    const curAsk = parsed.currentPrompt || hr.promptQuestion || '刚才那一步怎么思考呢？';
    taskDesc = `你是一对一家教老师。学生在伴学【小黑板】里针对提示“${curAsk}”回答或继续提问：“${studentReply}”。请先具体回应学生这句话，并在【小黑板】上增量板书推进 1 小步（千万别一次全部算完），最后用 1 个清晰的启发式追问收尾。`;
  } else if (mode === 'handraise_open') {
    taskDesc = '学生在伴学状态下点击“举手”打开了【小黑板】求助。请以1对1家教老师的口吻，针对这道题先在小黑板上写第 1 步启发式拆解脚手架（千万不要一次剧透最终答案或把每步全算完，关键位置留出待填“?”），并用 1 个亲切具体的小问题收尾引导学生思考。';
  } else if (mode === 'circle_ask') {
    const regionHint = parsed.circledRegion && parsed.circledRegion.hintLabel ? `（圈选区域：${parsed.circledRegion.hintLabel}）` : '';
    taskDesc = `学生在伴学状态下通过“圈问”圈出了题目部位${regionHint}，并提问：“${studentReply || '老师这里不太明白'}”。你正在【小黑板】上进行板书答疑：1) 先紧扣学生圈出的问题给予清晰、温柔的半步点拨或释疑；2) 在小黑板 chalkSteps 中写下清爽分步思路（保留学生可继续思考的空间）；3) 在最后提出 1 个贴合该处难点的启发式小问题，引导学生自己想通关键一步。`;
  } else if (mode === 'v1_confused') {
    taskDesc = '学生点击了“还是不懂，再讲一次”。作为 1对1 家庭教师，请立刻放慢节奏、换用生活实物或更浅显的小步拆解（千万别直接甩出一堆公式或直接报答案），在黑板写 1~2 行极简提示，并在最后提出一个非常容易迈出第一步的引导小问题（例如简单的数字拆分或二选一）。';
  } else if (mode === 'v1_idle_continue') {
    taskDesc = '学生在刚才提问后已经安静思考了 2 分钟还没开口。作为耐心温暖的家教老师，请先表扬孩子认真思考，然后只示范推开“当前卡住的这一小步”帮孩子破冰（依然留出最后结果或下一步给孩子自己算），紧接着用一个更容易切入的温和问题继续邀请学生回答。';
  } else if (mode === 'explain') {
    taskDesc = '你不是直接念完标准答案的讲解机器，而是学生身边的【1对1 启发式私人家庭教师】！开场千万不要直接把最终答案或完整算式全都算出来写在黑板上！请先一句温柔点明切入口（或对比原错答引发好奇），在黑板写第 1 步启发脚手架并刻意留出待填的“?”，然后在 speechReply 结尾、question 步骤和 followUpQuestion 中抛出第 1 个清晰具体的启发提问，把思考与作答主动权交给学生！';
  }

  const lines = [
    `【模式】${mode}`,
    `【题目】${q.label || '数学题目'}`,
    q.studentAnswer ? `【学生作答】${q.studentAnswer}` : '',
    q.correctAnswer ? `【正确答案】${q.correctAnswer}` : '',
    q.analysis ? `【参考解析】${q.analysis}` : '',
    studentReply ? `【学生刚说的内容】${studentReply}` : '',
    `【家教启发教学要求】${taskDesc}`,
    '【板书标注与自然行文原则】板书应保持清爽干净的纯粉笔文字（每句15~45字完整自然，长行会自动换行），同时不要忘了在关键教学位置精选 1~2 处（单行至多 1 处、短语不超过12字）准确运用以下 4 种手绘粉笔标注：1) {{squiggle:方法/概念关键词}}（黄色手绘波浪线，用于关键方法、规律、核心概念）；2) {{circle:关键数字/条件}}（黄色手绘椭圆圈选，用于圈出数字、主语或题意突破口）；3) {{box:核心算式/重要结构}}（天蓝色重点方框高亮，用于框出转化算式、公式或核心句子结构）；4) {{double:易错点/警示}}（珊瑚红易错双下划线，用于提醒错因、进位/漏加或语法易错点）。切忌每行都满屏标注，做到“当用则用、精准点睛”。',
    '【严格输出格式】只输出一个合法JSON对象，字段：{"speechReply":"60~120字温暖自然的家教口语讲解（无Markdown，结尾必须是一句面向学生的启发提问）","isCorrectOrHelpful":true,"chalkSteps":[{"type":"heading","text":"..."},{"type":"bullet","stepNum":1,"text":"完整清楚的引导提示（合适处精用 1 处标注，关键处保留 ? 留白）"},{"type":"question","text":"具体的启发思考小问题？"}],"followUpQuestion":"与结尾一致的清晰追问？"}'
  ].filter(Boolean);

  return lines.join('\n');
}

function limitInlineTokens(text, remainingBudgetRef, perStepMax = 1) {
  let usedInStep = 0;
  return String(text || '').replace(/\{\{([a-zA-Z]+):([^}]+)\}\}/g, (full, _style, inner) => {
    if (remainingBudgetRef.count <= 0 || usedInStep >= perStepMax) {
      return inner;
    }
    remainingBudgetRef.count -= 1;
    usedInStep += 1;
    return full;
  });
}

function extractChalkboardJson(rawText, fallbackReply, mode = 'v1_answer') {
  const raw = String(rawText || '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const fenced = raw.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
  const match = fenced.match(/\{[\s\S]*\}/);
  if (match) {
    try {
      const obj = JSON.parse(match[0]);
      const speechReply = sanitizeSpeechText(obj.speechReply || obj.reply || '');
      const allowedTypes = new Set(['heading', 'bullet', 'bulletWarn', 'bulletCheck', 'callout', 'compare', 'tag', 'question']);
      const allowedMarks = new Set(['squiggle', 'doubleSquiggle', 'circle', 'box', 'double', 'highlight', 'cloud', 'bracket', 'dots', 'strike', 'check', 'dash', 'star']);
      const markBudget = { count: 2 };
      let asideUsed = mode === 'explain' ? 0 : 1;
      const chalkSteps = Array.isArray(obj.chalkSteps)
        ? obj.chalkSteps
            .filter(s => s && (typeof s.text === 'string' && s.text.trim() || s.type === 'compare'))
            .slice(0, 6)
            .map(s => {
              const step = {
                type: allowedTypes.has(s.type) ? s.type : 'bullet',
                text: s.text ? limitInlineTokens(sanitizeSpeechText(s.text), markBudget, 1) : '',
                markText: '',
                markStyle: '',
                say: s.say ? sanitizeSpeechText(s.say) : '',
                underline: false
              };
              if (s.markText && markBudget.count > 0) {
                step.markText = sanitizeSpeechText(s.markText);
                step.markStyle = allowedMarks.has(s.markStyle) ? s.markStyle : 'highlight';
                markBudget.count -= 1;
              }
              if (Number.isInteger(s.stepNum) && s.stepNum > 0) step.stepNum = s.stepNum;
              if (s.aside && asideUsed < 1) {
                step.aside = sanitizeSpeechText(s.aside);
                asideUsed += 1;
              }
              if (s.badge) step.badge = sanitizeSpeechText(s.badge);
              if (s.tone) step.tone = ['gold', 'mint', 'rose'].includes(s.tone) ? s.tone : 'gold';
              if (Array.isArray(s.marks) && markBudget.count > 0) {
                step.marks = s.marks
                  .filter(m => m && typeof m.target === 'string' && m.target.trim())
                  .slice(0, 1)
                  .map(m => {
                    markBudget.count -= 1;
                    return {
                      target: sanitizeSpeechText(m.target),
                      style: allowedMarks.has(m.style) ? m.style : 'highlight'
                    };
                  });
              }
              if (step.type === 'compare') {
                step.wrongLabel = sanitizeSpeechText(s.wrongLabel || '');
                step.rightLabel = sanitizeSpeechText(s.rightLabel || '');
                step.reasonTag = sanitizeSpeechText(s.reasonTag || '');
                step.revealRight = Boolean(s.revealRight);
              }
              return step;
            })
        : [];
      if (speechReply) {
        return {
          speechReply,
          isCorrectOrHelpful: obj.isCorrectOrHelpful !== false,
          chalkSteps,
          followUpQuestion: sanitizeSpeechText(obj.followUpQuestion || '')
        };
      }
    } catch (e) {}
  }

  const clean = sanitizeSpeechText(raw) || fallbackReply;
  return {
    speechReply: clean,
    isCorrectOrHelpful: true,
    chalkSteps: [
      { type: 'tag', text: '【老师板书补充】' },
      { type: 'bullet', text: clean }
    ],
    followUpQuestion: ''
  };
}

// 检查 agy.exe 是否存在
if (!fs.existsSync(AGY_PATH)) {
  log(`警告: 未在默认路径找到 agy.exe: ${AGY_PATH}`);
} else {
  log(`已找到本地 威学AI老师 核心: ${AGY_PATH}`);
}

const server = http.createServer((req, res) => {
  // CORS 头支持
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Requested-With');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  const reqPathname = (req.url || '/').split('?')[0];

  // 健康检查接口
  if (req.method === 'GET' && reqPathname === '/api/health') {
    sendJson(res, 200, {
      status: 'ok',
      engine: '威学AI老师',
      harnessRunning: fs.existsSync(AGY_PATH),
      acpState: acpClient.state,
      acpError: acpClient.lastError || '',
      pluginInstalled: hasAiTeacherPlugin(),
      ttsAvailable: Boolean(EdgeTTS),
      sttEngine: asrSenseVoice.isModelAvailable()
        ? 'SenseVoice-ONNX (zh/en 本地高精度) + Windows SAPI'
        : 'Windows SAPI zh-CN + Web Speech',
      timestamp: Date.now()
    });
    return;
  }

  // 1. 真实 DeepSeek Harness AI 对话接口 (常驻 ACP 多轮引擎 + CLI 兜底)
  if (req.method === 'POST' && reqPathname === '/api/chat') {
    readJsonBody(req).then(async parsed => {
      const promptText = buildContextualPrompt(parsed);
      if (!promptText) {
        sendJson(res, 400, { error: '输入内容不能为空哦！' });
        return;
      }

      const role = parsed.role || (parsed.question ? 'homework' : 'bunny');
      const conversationKey = parsed.conversationKey || (parsed.question && parsed.question.id ? `q_${parsed.question.id}` : '');
      const imageDataUrl = (parsed.circledRegion && parsed.circledRegion.cropDataUrl) || parsed.imageDataUrl || '';

      log(`收到 AI 对话请求 [role=${role}]: "${promptText.slice(0, 72)}"`);

      let result = null;
      try {
        result = await acpClient.ask({
          role,
          promptText,
          conversationKey,
          model: parsed.model,
          imageDataUrl,
          timeoutMs: 45000
        });
      } catch (acpErr) {
        log('ACP 对话失败，自动切换 CLI 模式重试:', acpErr.message);
        result = await acpClient.askCliFallback(promptText, parsed.model, 45000);
      }

      const reply = (result && result.text) || '老师刚刚认真思考了一下，我们一起顺着关键步骤再来试试看！';
      log(`威学AI老师回答 (${result.elapsedMs}ms): "${reply.slice(0, 80)}"`);

      sendJson(res, 200, {
        reply,
        rawReply: result.rawText || reply,
        thought: result.thoughtText || '',
        sessionId: result.sessionId || '',
        modelId: result.modelId || '',
        elapsedMs: result.elapsedMs || 0,
        engine: result.engine || '威学AI老师'
      });
    }).catch(err => {
      log('调用 威学AI老师 出错:', err.message);
      sendJson(res, 500, {
        error: err.message,
        engine: '威学AI老师'
      });
    });
    return;
  }

  // 1.2 真实 DeepSeek Harness AI 流式思考与回复接口 (SSE: thinking / token / done)
  if (req.method === 'POST' && reqPathname === '/api/chat/stream') {
    readJsonBody(req).then(async parsed => {
      const promptText = buildContextualPrompt(parsed);
      if (!promptText) {
        sendJson(res, 400, { error: '输入内容不能为空哦！' });
        return;
      }

      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*'
      });

      const role = parsed.role || (parsed.question ? 'homework' : 'bunny');
      const conversationKey = parsed.conversationKey || (parsed.question && parsed.question.id ? `q_${parsed.question.id}` : '');
      const imageDataUrl = (parsed.circledRegion && parsed.circledRegion.cropDataUrl) || parsed.imageDataUrl || '';
      let aborted = false;
      req.on('close', () => { aborted = true; });

      log(`收到流式 AI 请求 [role=${role}]: "${promptText.slice(0, 72)}"`);
      writeSseEvent(res, 'status', { stage: 'thinking', message: '威学AI老师 正在思考中...' });

      try {
        const result = await acpClient.ask({
          role,
          promptText,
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
            engine: result.engine
          });
          res.end();
        }
      } catch (acpErr) {
        log('流式 ACP 失败，切换 CLI 保底:', acpErr.message);
        try {
          const fallback = await acpClient.askCliFallback(promptText, parsed.model, 45000);
          if (!aborted) {
            writeSseEvent(res, 'done', {
              reply: fallback.text || '请稍候再试一次哦！',
              elapsedMs: fallback.elapsedMs || 0,
              engine: fallback.engine
            });
            res.end();
          }
        } catch (cliErr) {
          if (!aborted) {
            writeSseEvent(res, 'error', { error: cliErr.message });
            res.end();
          }
        }
      }
    }).catch(err => {
      sendJson(res, 500, { error: err.message });
    });
    return;
  }

  // 1.5 作业 1对1 / 举手黑板结构化 AI 评估与动态板书生成接口
  if (req.method === 'POST' && reqPathname === '/api/homework/evaluate') {
    readJsonBody(req).then(async parsed => {
      const evalPrompt = buildChalkboardEvalPrompt(parsed);
      const q = parsed.question || {};
      const conversationKey = parsed.conversationKey || (q.id ? `chalk_${q.id}` : 'chalk_default');
      log(`收到黑板结构化评估请求 [mode=${parsed.mode || 'v1_answer'}]`);

      let result = null;
      try {
        result = await acpClient.ask({
          role: 'chalkboard',
          promptText: evalPrompt,
          conversationKey,
          model: parsed.model,
          imageDataUrl: parsed.circledRegion && parsed.circledRegion.cropDataUrl,
          preserveRaw: true,
          timeoutMs: 45000
        });
      } catch (acpErr) {
        log('黑板评估 ACP 失败，切换 CLI:', acpErr.message);
        result = await acpClient.askCliFallback(evalPrompt, parsed.model, 45000);
      }

      const evalMode = parsed.mode || 'v1_answer';
      const fallbackReply = '你的思考很有方向！我们把关键这一步写在黑板上，再顺着往下算一步。';
      const structured = extractChalkboardJson(result.rawText || result.text, fallbackReply, evalMode);

      sendJson(res, 200, {
        ...structured,
        reply: structured.speechReply,
        elapsedMs: result.elapsedMs || 0,
        engine: result.engine || '威学AI老师'
      });
    }).catch(err => {
      log('黑板结构化评估异常:', err.message);
      sendJson(res, 500, { error: err.message });
    });
    return;
  }

  // 1.6 整页拍照 / 上传作业多模态识题与逐题批改接口
  if (req.method === 'POST' && reqPathname === '/api/homework/recognize') {
    readJsonBody(req, 12 * 1024 * 1024).then(async parsed => {
      const imageDataUrl = String(parsed.imageDataUrl || '').trim();
      if (!imageDataUrl) {
        sendJson(res, 400, { error: '缺少作业图片数据' });
        return;
      }
      const boxesHint = Array.isArray(parsed.boxesHint) ? parsed.boxesHint : [];
      const hintText = boxesHint.length
        ? `\n参考像素位置提示(归一化 0~1)：${JSON.stringify(boxesHint)}`
        : '';
      const recognizePrompt =
        '请仔细查看这张作业图片，识别图片中的所有题目并逐题核对批改结果。' +
        '务必按从上到下、从左到右的顺序列出每一道完整算式或题目（不要漏题，也不要把一道题拆碎），并针对每道题所属学科、考点和学生错因生成2个贴合题意的口语化快捷提问（suggestedQuestions，严禁套用“用到了什么数学概念”等固定模板）。' +
        hintText +
        '\n严格只输出一个合法JSON对象（不要Markdown代码块或解释前后文），格式为：\n' +
        '{"title":"作业批改结果","questions":[{"index":1,"box":{"x":0.2,"y":0.1,"w":0.5,"h":0.08},"label":"7 + 9 = 15","studentAnswer":"7 + 9 = 15","correctAnswer":"7 + 9 = 16","isCorrect":false,"operationType":"进行加法运算","explanation":"可以用“凑十法”：把 7 拆成 6 和 1，先算 1 + 9 = 10，再算 10 + 6 = 16。","knowledgeName":"20以内进位加法","suggestedQuestions":["为什么 7 + 9 等于 16 不是 15 呀？","用凑十法算 7 + 9 时拆哪个数更快？"]}]}';

      log('收到整页作业多模态识题批改请求...');
      const result = await acpClient.ask({
        role: 'homework',
        promptText: recognizePrompt,
        conversationKey: `hw_ocr_${Date.now()}`,
        model: parsed.model,
        imageDataUrl,
        preserveRaw: true,
        timeoutMs: 35000
      });

      const raw = String((result && (result.rawText || result.text)) || '')
        .replace(/<think>[\s\S]*?<\/think>/gi, '')
        .replace(/^```(?:json)?/i, '')
        .replace(/```$/i, '')
        .trim();
      const match = raw.match(/\{[\s\S]*\}/);
      let data = null;
      if (match) {
        try { data = JSON.parse(match[0]); } catch (e) {}
      }
      if (data && Array.isArray(data.questions) && data.questions.length) {
        const cleanedQuestions = data.questions.slice(0, 12).map(q => {
          const item = Object.assign({}, q);
          item.suggestedQuestions = Array.isArray(q && q.suggestedQuestions)
            ? q.suggestedQuestions.map(s => sanitizeSpeechText(s)).filter(Boolean).slice(0, 2)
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
      sendJson(res, 200, { ok: false, error: '未解析出结构化题目结果' });
    }).catch(err => {
      log('整页作业识别异常:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
    return;
  }

  // 1.6b AI 根据具体题目与作答生成 2 个快捷追问提示
  if (req.method === 'POST' && reqPathname === '/api/homework/suggest-questions') {
    readJsonBody(req).then(async parsed => {
      const q = parsed.question && typeof parsed.question === 'object' ? parsed.question : {};
      const promptText = [
        '[CHALKBOARD_EVAL] 请根据下面这道具体作业题的学科特点、题目内容、学生作答与解析，站在学生视角生成 2 个最自然、口语化、针对性强、切合该题核心疑惑或拓展思考的快捷追问（不超过22字/句，绝不要使用“用到了什么数学概念”等生硬通用模板！如果是英语题就问具体语法/词义/搭配区别，如果是语文题就问词句/修辞/理解，如果是数学题就问具体的算理/易错点）。',
        `【题目】${q.label || ''}`,
        q.studentAnswer ? `【学生作答】${q.studentAnswer}` : '',
        q.correctAnswer ? `【正确答案】${q.correctAnswer}` : '',
        `【是否正确】${q.isCorrect ? '正确' : '错误'}`,
        q.analysis ? `【题目解析】${q.analysis}` : '',
        '严格仅输出一个合法 JSON 对象（不要 Markdown 代码块）：{"suggestedQuestions":["追问1？","追问2？"]}'
      ].filter(Boolean).join('\n');

      const convKey = parsed.conversationKey || (q.id ? `hw_suggest_${q.id}` : `hw_suggest_${Date.now()}`);
      let result = null;
      try {
        result = await acpClient.ask({
          role: 'homework',
          promptText,
          conversationKey: convKey,
          model: parsed.model,
          preserveRaw: true,
          timeoutMs: 25000
        });
      } catch (e) {
        result = await acpClient.askCliFallback(promptText, parsed.model, 25000);
      }

      const raw = String((result && (result.rawText || result.text)) || '')
        .replace(/<think>[\s\S]*?<\/think>/gi, '')
        .replace(/^```(?:json)?/i, '')
        .replace(/```$/i, '')
        .trim();
      const match = raw.match(/\{[\s\S]*\}/);
      let suggestedQuestions = [];
      if (match) {
        try {
          const obj = JSON.parse(match[0]);
          if (Array.isArray(obj.suggestedQuestions)) {
            suggestedQuestions = obj.suggestedQuestions.map(s => sanitizeSpeechText(s)).filter(Boolean).slice(0, 2);
          }
        } catch (e) {}
      }
      sendJson(res, 200, {
        ok: suggestedQuestions.length > 0,
        suggestedQuestions,
        elapsedMs: (result && result.elapsedMs) || 0
      });
    }).catch(err => {
      log('快捷追问生成异常:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
    return;
  }

  // 1.7 作文助手：多模态识字批改 (/api/essay/analyze) 与 全文智能润色 (/api/essay/polish)
  const extractCleanJsonObj = (result) => {
    const raw = String((result && (result.rawText || result.text)) || '')
      .replace(/<think>[\s\S]*?<\/think>/gi, '')
      .replace(/^```(?:json)?/i, '')
      .replace(/```$/i, '')
      .trim();
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try { return JSON.parse(match[0]); } catch (e) { return null; }
  };

  if (req.method === 'POST' && reqPathname === '/api/essay/analyze') {
    readJsonBody(req, 12 * 1024 * 1024).then(async parsed => {
      const imageDataUrl = String(parsed.imageDataUrl || '').trim();
      const essayText = String(parsed.essayText || '').trim();
      const subject = parsed.subject === 'english' ? 'english' : 'chinese';
      const gradeLevel = String(parsed.gradeLevel || '中四');
      const rubricSummary = String(parsed.rubricSummary || '').trim();
      const criteriaBullets = Array.isArray(parsed.criteriaBullets) ? parsed.criteriaBullets.map(x => String(x)) : [];
      const radarDims = Array.isArray(parsed.radarDims) && parsed.radarDims.length
        ? parsed.radarDims.map(x => String(x))
        : ['中心明确', '结构严谨', '句子表达', '词句规范', '内容充实'];
      const scaleLabel = String(parsed.scaleLabel || '').trim();
      if (!imageDataUrl && !essayText) {
        sendJson(res, 400, { ok: false, error: '缺少作文图片或文本内容' });
        return;
      }

      const subjectHint = subject === 'english' ? '英文作文' : '中文作文';
      const radarSchemaStr = JSON.stringify(
        radarDims.slice(0, 5).map((name, idx) => ({
          name,
          grade: idx === 0 ? 'B' : 'C',
          score: idx === 0 ? 82 : Math.max(58, 76 - idx * 4),
          warn: idx === 3
        }))
      );
      const prompt = [
        `请作为资深香港 HKDSE 及中小学${subjectHint}名师，仔细查看附带的作文照片${essayText ? '（或文本）' : ''}，严格依据学段【${gradeLevel}】的评分标准给出完整结构化批改。`,
        rubricSummary ? `当前学段核心评价标准：${rubricSummary}` : '',
        criteriaBullets.length ? `核心批改维度要求：\n- ${criteriaBullets.join('\n- ')}` : '',
        scaleLabel ? `等级标尺参考：${scaleLabel}` : '',
        essayText ? `参考正文：\n${essayText}` : '',
        `注意：radar 数组必须严格包含且按顺序使用这 ${radarDims.slice(0, 5).length} 个维度名称：${radarDims.slice(0, 5).join('、')}。`,
        '严格只输出一个合法JSON对象（禁止Markdown代码块和额外说明文字），格式如下：',
        '{"title":"作文题目","gradeLabel":"' + gradeLevel + '","levelBadge":"结合该年级的水平定位标签(如写话良优/预估 DSE Level 4)","wordCount":120,"fullText":"识别出的完整正文","radar":' + radarSchemaStr + ',"overallReview":"一段温柔精准且契合该年级标准的总体评价(60~120字)","highlights":[{"title":"亮点标题","detail":"具体夸赞亮点句并引用原文..."}],"suggestions":[{"title":"提分建议标题","detail":"给出具体的词语替换和细节扩写例子..."}],"typos":[{"wrong":"误写词/拼写","fix":"正确词句","reason":"简短说明","box":{"x":0.4,"y":0.3,"w":0.06,"h":0.05}}],"sentences":[{"id":1,"type":"improve","original":"原句","lineRect":{"x":0.12,"y":0.22,"w":0.76,"h":0.07},"tag":"优化词语、增加细节描写","suggestion":"具体修改建议","polished":"润色后的优美句子"}]}'
      ].filter(Boolean).join('\n');

      log(`收到${subjectHint}多模态批改请求 [${gradeLevel}]...`);
      const result = await acpClient.ask({
        role: 'essay_analyze',
        promptText: prompt,
        conversationKey: `essay_an_${Date.now()}`,
        model: parsed.model,
        imageDataUrl: imageDataUrl || undefined,
        preserveRaw: true,
        timeoutMs: 45000
      });

      const data = extractCleanJsonObj(result);
      if (data && (data.overallReview || data.fullText || Array.isArray(data.sentences))) {
        sendJson(res, 200, { ok: true, ...data, engine: (result && result.engine) || '威学AI老师' });
      } else {
        sendJson(res, 200, { ok: false, rawText: (result && (result.rawText || result.text)) || '' });
      }
    }).catch(err => {
      log('作文批改失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
    return;
  }

  if (req.method === 'POST' && reqPathname === '/api/essay/polish') {
    readJsonBody(req, 6 * 1024 * 1024).then(async parsed => {
      const title = String(parsed.title || '我的作文').trim();
      const essayText = String(parsed.essayText || '').trim();
      const subject = parsed.subject === 'english' ? 'english' : 'chinese';
      const style = String(parsed.style || '生动形象').trim();
      if (!essayText) {
        sendJson(res, 400, { ok: false, error: '缺少作文正文' });
        return;
      }

      const subjectHint = subject === 'english' ? '英文作文' : '中文作文';
      const prompt = [
        `请作为名师，按【${style}】文风为下面这篇${subjectHint}做全文升格润色，保留原作纯真主题同时修复错别字/语病，并给出1~3处高光润色点解析。`,
        `题目：${title}`,
        `原文：\n${essayText}`,
        '注意：每个 highlights 中的 snippet 必须是你生成的 polishedText 里的连续原文片段（一字不差），以便前端精准高亮。',
        '严格只输出一个合法JSON对象（禁止Markdown代码块和解释文字）：',
        '{"title":"' + title + '","polishedText":"润色后的完整正文（段落之间用换行分隔）","highlights":[{"id":1,"title":"润色点1：突出动物外形特征","snippet":"润色正文中连续的关键高光片段（20~140字）","reason":"清晰说明这样润色的表达效果与技巧（40~110字）"}]}'
      ].join('\n');

      log(`收到${subjectHint}润色请求 [文风=${style}]...`);
      const result = await acpClient.ask({
        role: 'essay_polish',
        promptText: prompt,
        conversationKey: `essay_pol_${Date.now()}`,
        model: parsed.model,
        preserveRaw: true,
        timeoutMs: 42000
      });

      const data = extractCleanJsonObj(result);
      if (data && data.polishedText) {
        sendJson(res, 200, { ok: true, ...data, engine: (result && result.engine) || '威学AI老师' });
      } else {
        sendJson(res, 200, { ok: false, rawText: (result && (result.rawText || result.text)) || '' });
      }
    }).catch(err => {
      log('作文润色失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
    return;
  }

  // 1.8 AI 口语：DSE/雅思话题诊断 (/api/speaking/evaluate)、Aria 陪练 (/api/speaking/aria)、全真模考 (/api/speaking/mock)、同声传译 (/api/speaking/translate)
  if (req.method === 'POST' && reqPathname === '/api/speaking/evaluate') {
    readJsonBody(req, 4 * 1024 * 1024).then(async parsed => {
      const examType = String(parsed.examType || 'DSE').trim();
      const topicTitle = String(parsed.topicTitle || 'General Topic').trim();
      const part = String(parsed.part || 'Part A').trim();
      const question = String(parsed.question || '').trim();
      const transcript = String(parsed.transcript || '').trim();
      const durationSec = Number(parsed.durationSec || 6);
      if (!transcript) {
        sendJson(res, 400, { ok: false, error: '缺少学生口语作答文本' });
        return;
      }

      const isIelts = examType.toUpperCase() === 'IELTS';
      const prompt = [
        isIelts
          ? `请作为雅思口语认证教练，批改考生对【${topicTitle} (${part})】问题的回答。`
          : `请作为香港考评局 (HKEAA) HKDSE Paper 4 考官，将考生视为即将正式参加 HKDSE 公开考试的学生，严格且唯一依据官方《DSE口语评分标准》0–7 整数等级制（不按其他年级或课程体系放宽或加减分）批改对【${topicTitle} (${part})】的回答。`,
        `考官提问：${question}`,
        `考生回答(${durationSec}s)：${transcript}`,
        isIelts
          ? '请客观指出语法错误、内容是否跑题或偏短、给出地道高分升级表达与作答结构公式。'
          : '请从 DSE 的 Pronunciation & Delivery、Communication Strategies、Vocabulary & Language Patterns、Ideas & Organization 四个方面指出语法错误、内容深度、交互衔接及地道表达建议。languageScore 与 pronunciationScore 必须严格为 0 到 7 的整数（若产出过短不足20词则触及 Band 2 上限规则最高2分），verdict 体现等级如 Level 4 · 切题清晰。',
        '严格只输出一个合法JSON对象（禁止Markdown反引号和多余解释文字）：',
        isIelts
          ? '{"verdict":"Good!","languageScore":6.5,"pronunciationScore":7.0,"overallComment":"一句中文精准总评(20~45字)","grammarTips":[{"original":"原句中有待改进的句子","improved":"语法修正后的完整英文例句","note":"中文简明语法原因(15~40字)"}],"idiomaticTips":[{"original":"原句或偏中式说法","improved":"地道母语自然表达例句","note":"中文地道用法点拨(15~40字)"}],"expressionNotes":["高阶词组/搭配替换建议1"],"summarySuggestion":"综合结构化作答建议(45~110字，说明下次可采用什么逻辑结构+具体扩展方向)"}'
          : '{"verdict":"Level 4 · 切题清晰","languageScore":4,"pronunciationScore":4,"overallComment":"严格对标HKEAA Paper 4官方0–7标准的一句中文精准总评(20~45字)","grammarTips":[{"original":"原句中有待改进的句子","improved":"语法修正后的完整英文例句","note":"中文简明语法原因(15~40字)"}],"idiomaticTips":[{"original":"原句或偏平白说法","improved":"地道DSE高分自然表达例句","note":"中文地道用法点拨(15~40字)"}],"expressionNotes":["Part A/Part B互动或转折常用高阶句型建议1"],"summarySuggestion":"对标HKEAA官方0–7评分标准的综合结构化作答建议(45~110字)"}'
      ].filter(Boolean).join('\n');

      log(`收到 ${examType} 口语诊断请求 [HKEAA官方标准 / ${topicTitle} / ${part}]...`);
      const result = await acpClient.ask({
        role: 'speaking_coach',
        promptText: prompt,
        conversationKey: `spk_eval_${Date.now()}`,
        model: parsed.model,
        preserveRaw: true,
        timeoutMs: 38000
      });

      const data = extractCleanJsonObj(result);
      if (data && (data.overallComment || Array.isArray(data.grammarTips))) {
        sendJson(res, 200, { ok: true, ...data, engine: (result && result.engine) || '威学AI老师' });
      } else {
        sendJson(res, 200, { ok: false, rawText: (result && (result.rawText || result.text)) || '' });
      }
    }).catch(err => {
      log('口语诊断失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
    return;
  }

  if (req.method === 'POST' && reqPathname === '/api/speaking/aria') {
    readJsonBody(req, 4 * 1024 * 1024).then(async parsed => {
      const practiceMode = parsed.practiceMode === 'teach' ? 'teach' : 'free';
      const topics = Array.isArray(parsed.topics) ? parsed.topics : [];
      const history = Array.isArray(parsed.history) ? parsed.history.slice(-8) : [];
      const userText = String(parsed.userText || '').trim();
      const isOpening = Boolean(parsed.isOpening);
      const topicListStr = topics.length ? topics.join('、') : 'Daily Life、Tech、Travel';
      const histText = history.map(h => `${h.role === 'user' ? 'Student' : 'Aria'}: ${h.text}`).join('\n');

      let instruction = '';
      if (isOpening) {
        instruction = `请以可爱热情的AI口语伙伴“Aria”身份，围绕学生感兴趣的话题【${topicListStr}】打招呼并提出第1个轻松好聊的英语问题（英文25词以内，简短自然）。`;
      } else if (practiceMode === 'teach') {
        instruction = `当前为【教学模式】。请先结合刚才的话题【${topicListStr}】用自然英语温顺回应并引导回英语对话（如果学生说了中文或卡壳、表达有小误，请用亲切中英双语把对方想表达的意思澄清或示范地道英文怎么问/答）。`;
      } else {
        instruction = `当前为【任意聊模式】。请以轻松友好的英语母语朋友 Aria 身份，自然回应学生刚才说的话，即使学生说了中文/偏题也机智友善地顺着聊并轻巧引出下一个英语互动问题（replyEn 简短口语化，18~42词）。`;
      }

      const prompt = [
        `学生定制兴趣话题：${topicListStr}`,
        histText ? `近期对话记录：\n${histText}` : '',
        userText ? `学生刚才说：${userText}` : '',
        instruction,
        '严格只输出一个合法JSON对象（无Markdown反引号）：',
        '{"replyEn":"自然口语化英文回复(含下一个轻提问)","replyZh":"对应的温和中文解释或双语引导提示(教学模式写详细点，任意聊写简洁中文翻译)"}'
      ].filter(Boolean).join('\n');

      log(`收到 Aria 口语对话 [${practiceMode}, open=${isOpening}]...`);
      const result = await acpClient.ask({
        role: 'speaking_aria',
        promptText: prompt,
        conversationKey: parsed.conversationKey || `spk_aria_${practiceMode}`,
        model: parsed.model,
        preserveRaw: true,
        timeoutMs: 32000
      });

      const data = extractCleanJsonObj(result);
      if (data && data.replyEn) {
        sendJson(res, 200, { ok: true, ...data, engine: (result && result.engine) || '威学AI老师' });
      } else {
        sendJson(res, 200, { ok: false, rawText: (result && (result.rawText || result.text)) || '' });
      }
    }).catch(err => {
      log('Aria 口语对话失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
    return;
  }

  if (req.method === 'POST' && reqPathname === '/api/speaking/mock') {
    readJsonBody(req, 6 * 1024 * 1024).then(async parsed => {
      const examType = String(parsed.examType || 'DSE').trim();
      const isIelts = examType.toUpperCase() === 'IELTS';
      const action = String(parsed.action || 'next');
      const currentPart = Number(parsed.part || 1);
      const qIdx = Number(parsed.questionIndex || 0);
      const history = Array.isArray(parsed.history) ? parsed.history.slice(-12) : [];
      const transcript = String(parsed.transcript || '').trim();
      const histStr = history.map(h => `[Part${h.part} ${h.role}]: ${h.text}`).join('\n');

      let prompt = '';
      if (action === 'report') {
        prompt = isIelts ? [
          '全真雅思口语模考已结束，以下是完整三个 Part 的考生作答与考官提问记录：',
          histStr || '考生完成了三部分口语问答。',
          '请严格依据官方 IELTS Speaking 4项评分标准（Fluency & Coherence, Lexical Resource, Grammatical Range & Accuracy, Pronunciation）按 0.5 档打分（0.0~9.0）并给出中文详评报告。',
          '严格只输出合法JSON对象（无Markdown反引号）：',
          '{"overallBand":6.5,"fluency":{"score":6.5,"comment":"流利度与连贯性简评"},"lexical":{"score":6.5,"comment":"词汇丰富度简评"},"grammar":{"score":6.0,"comment":"语法多样性与准确性简评"},"pronunciation":{"score":6.5,"comment":"发音与语调简评"},"overallSummary":"一段鼓励性与指导性兼具的总体考官评语(60~100字)","strengths":["亮点1","亮点2"],"improvements":["提分关键建议1","提分关键建议2"],"upgradeSample":"针对考生刚才作答给出一句高分示范句"}'
        ].join('\n') : [
          '全真香港 HKDSE Paper 4 口语模考已结束，考生为即将正式参加 HKDSE 公开考试的应考学生，以下是 Part A 小组互动与 Part B 个人短讲的完整记录：',
          histStr || '考生完成了 HKDSE Paper 4 Part A 与 Part B 口语问答。',
          '请严格且唯一依据香港考评局 HKDSE English Language Paper 4 官方《DSE口语评分标准》四项评分范畴（Pronunciation & Delivery、Communication Strategies、Vocabulary & Language Patterns、Ideas & Organization）按 0–7 整数打分（不按其他年级或体系折算；产出极其有限时触发 Band 2 上限规则），给出综合等级（Unclassified / Level 1–5**）及中文详评。',
          '严格只输出合法JSON对象（无Markdown反引号）：',
          '{"dseLevel":"Level 5","overallBand":"Level 5","pronunciation":{"score":5,"comment":"发音清晰度、停顿语调简评"},"communication":{"score":5,"comment":"Part A互动礼貌、承接转折与沟通策略简评"},"vocabulary":{"score":5,"comment":"词汇准确性与句式多样性简评"},"ideas":{"score":5,"comment":"观点深度、正反论述与Part B结构简评"},"overallSummary":"严格对标HKEAA官方0–7标准的总体考官评语(60~100字)","strengths":["亮点1","亮点2"],"improvements":["对照HKEAA官方标准的提分建议1","提分建议2"],"upgradeSample":"针对考生刚才作答给出一句DSE高分示范句"}'
        ].filter(Boolean).join('\n');
      } else {
        prompt = isIelts ? [
          `你正在主持【全真雅思口语模考】当前处于 Part ${currentPart} 第 ${qIdx + 1} 轮。`,
          histStr ? `此前考场对话：\n${histStr}` : '',
          transcript ? `考生刚才作答：${transcript}` : '',
          currentPart === 2
            ? '请先用1句自然考官过渡语肯定并切入 Part 2，给出清晰真实的 IELTS Part 2 Cue Card 话题卡（topicTitle 与 4个要点 bullets），用于考生1分钟准备后独白。'
            : `请以严谨友善的考官 Sam 身份先用极简短自然的考官过渡语回应${transcript ? '并结合考生刚才内容' : ''}，随后提出 1 个地道雅思 Part ${currentPart} 真题问题（15~28词）。`,
          '严格只输出合法JSON对象（无Markdown反引号）：',
          '{"examinerText":"考官朗读的英文问题（Part 2含Cue Card说明）","zhHint":"中文简明提示","cueCard":' + (currentPart === 2 ? '{"title":"Describe a memorable trip or learning experience you had","bullets":["When and where it happened","Who you were with","What you did or learned","And explain why it was special to you"]}' : 'null') + '}'
        ].filter(Boolean).join('\n') : [
          `你正在主持【全真 HKDSE Paper 4 口语模考】（面向即将参加真实 HKDSE 公开考试的考生），当前处于 ${currentPart === 1 ? 'Part A 小组互动讨论 (Group Interaction)' : 'Part B 个人短讲回应 (Individual Response)'} 第 ${qIdx + 1} 轮。`,
          histStr ? `此前考场对话：\n${histStr}` : '',
          transcript ? `考生刚才作答：${transcript}` : '',
          currentPart === 2
            ? '请先用1句考官过渡语肯定刚才 Part A 讨论，并切入 HKDSE Part B Individual Response：给出 1 道清晰贴合香港校园/社会语境的 Part B 个人短讲问题，以及简洁题目提示卡 cueCard（title + 3个提示 bullets）。'
            : (qIdx === 0
              ? '请以友好专业的 DSE 考官兼组员 Sam 身份，给出 1 道贴合 HKDSE Part A Group Interaction 的讨论题引子（20~35词）及讨论题纲 cueCard（title + 3个要点 bullets）。'
              : `请以考官兼组员 Sam 身份简短承接考生刚才的观点（${transcript ? '结合考生内容回应' : ''}），然后提出一个有挑战性或深入角度的 Part A 追问（16~28词），cueCard 为 null。`),
          '严格只输出合法JSON对象（无Markdown反引号）：',
          '{"examinerText":"考官朗读的英文题干或追问","zhHint":"中文简明答题思路提示","cueCard":' + ((currentPart === 2 || qIdx === 0) ? '{"title":"HKDSE Paper 4 讨论/短讲题纲","bullets":["Angle 1: Campus/student impact","Angle 2: Practical feasibility & concerns","Angle 3: Balanced recommendation"]}' : 'null') + '}'
        ].filter(Boolean).join('\n');
      }

      log(`收到 ${examType} 模考请求 [HKEAA官方标准, action=${action}, Part=${currentPart}]...`);
      const result = await acpClient.ask({
        role: 'speaking_mock',
        promptText: prompt,
        conversationKey: parsed.conversationKey || `spk_mock_${Date.now()}`,
        model: parsed.model,
        preserveRaw: true,
        timeoutMs: 38000
      });

      const data = extractCleanJsonObj(result);
      if (data && (data.examinerText || data.overallBand || data.dseLevel)) {
        sendJson(res, 200, { ok: true, ...data, engine: (result && result.engine) || '威学AI老师' });
      } else {
        sendJson(res, 200, { ok: false, rawText: (result && (result.rawText || result.text)) || '' });
      }
    }).catch(err => {
      log('同声传译失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
    return;
  }

  // 1.85 HKDSE Paper 4 专项全真 AI 引擎 (/api/dse/speaking)
  const HKEAA_DSE_RUBRIC_SUMMARY = [
    '严格且唯一依据香港考评局 (HKEAA) HKDSE Paper 4 官方《DSE口语评分标准》0–7 整数等级制（面向即将参加真实 HKDSE 公开考试的考生，绝不因体系或年级放宽或调整标准）：',
    '• 四个评核范畴均为 0–7 整数（Pronunciation & delivery、Communication strategies、Vocabulary & language patterns、Ideas & organization），总分 28 分（25–28=5**, 22–24=5*, 18–21=5, 14–17=4, 10–13=3, 6–9=2, 2–5=1, 0–1=Unclassified）。',
    '• 硬性条款：若考生有效英文产出过少（如总词数 < 20 词或仅只言片语无法客观评核更高能力），触发 Band 2 上限条款 "PRODUCTION MAY BE TOO LIMITED TO ALLOW ACCURATE AWARDING OF HIGHER MARKS"，各维度最高不得超过 2 分；无任何可辨识英文内容判 0 分。',
    '• Band 7: All sounds/clusters accurate, fluent w/ very little hesitation, sophisticated intonation; full range of strategies skilfully; impressive vocab & varied accurate patterns, rephrases skilfully; impressive complex ideas & detail effortlessly.',
    '• Band 6: All sounds clear, occasional hesitation, suitable intonation; full range effectively; wide accurate vocab & patterns w/ minor slips, rephrases effectively; wide well-developed ideas in detail, sustains & extends.',
    '• Band 5: Almost all sounds clear, appropriate intonation; wide range to initiate/maintain/respond; varied generally appropriate vocab/patterns, self-corrects effectively; relevant ideas mostly developed/linked, responds & sustains well.',
    '• Band 4: Most sounds clear, some hesitation in longer turns; range of strategies; generally appropriate vocab/patterns (errors do not impede), self-corrects when careful; some relevant clear ideas elaborated & mostly sustained.',
    '• Band 3: Problems w/ clusters, simple formulaic strategies, simple vocab & patterns sometimes accurate, inconsistent self-correction, expands simple ideas if asked.',
    '• Band 2: Limited familiar vocab, very basic patterns in brief exchanges, errors may impede, unable to self-correct; brief prompted ideas only (limited production ceiling).',
    '• Band 1: Narrow simple common words only, hesitant speech, narrowly-restricted formulaic responses only, brief prompted fragments.',
    '• Band 0: No comprehensible English speech / no interactional strategies / no recognizable words / no relevant material.'
  ].join('\n');

  if (req.method === 'POST' && reqPathname === '/api/dse/speaking') {
    readJsonBody(req, 6 * 1024 * 1024).then(async parsed => {
      const action = String(parsed.action || '').trim();
      const paper = parsed.paper && typeof parsed.paper === 'object' ? parsed.paper : {};
      const groupStyle = String(parsed.groupStyle || 'balanced').trim();
      const prepNotes = String(parsed.prepNotes || '').trim();
      const turnHistory = Array.isArray(parsed.turnHistory) ? parsed.turnHistory : [];
      const coveredBullets = Array.isArray(parsed.coveredBullets) ? parsed.coveredBullets : [];
      const studentTurn = String(parsed.studentTurn || '').trim();

      let prompt = '';
      let timeoutMs = 34000;

      if (action === 'generate_paper') {
        const topic = String(parsed.topic || '').trim() || 'AI in Hong Kong Schools';
        timeoutMs = 38000;
        prompt = [
          `[CHALKBOARD_EVAL] 你是香港考评局 (HKEAA) HKDSE English Language Paper 4 资深拟题专家，面向即将参加 HKDSE 公开考试的考生。`,
          `请严格围绕主题「${topic}」编排一套完整 1:1 仿真 Paper 4 考卷 JSON（阅读背景与任务全部为地道 HKDSE 英文，兼顾香港中学/社会语境及中文辅导对照）。`,
          '严格只输出单个合法 JSON 对象（禁止 Markdown 反引号和额外说明文字）：',
          '{"category":"社会议题","titleEn":"English Paper Title","titleZh":"中文标题","sourceType":"HK Campus / News Brief","stimulusTitle":"Article Headline","stimulusBody":"Two authentic HKDSE reading paragraphs (~140 words separated by \\n\\n) with facts and balanced viewpoints.","partATaskPrompt":"Group situation + Discuss:","partABullets":["bullet 1","bullet 2","bullet 3","anything else you think is important"],"prepGuide":{"angles":["破题角度1","破题角度2","破题角度3"],"collocations":["collocation 1 (中文)","collocation 2 (中文)","collocation 3 (中文)","collocation 4 (中文)"],"cautionTip":"1句DSE实战提醒"},"partBQuestions":[{"typeId":"opinion","typeLabel":"立场观点型","en":"One authentic Part B question linked to the passage","zh":"中文问题对照","examinerLead":"Building on what your group has just discussed,","sampleOutline":"简明作答结构","sampleScript":"A 90-110 word Band 7 (Level 5**) natural spoken sample response."}]}'
        ].join('\n');
      } else if (action === 'prep_hint') {
        timeoutMs = 28000;
        const bullets = (paper.partABullets || []).map((b, i) => `${i + 1}. ${b}`).join('；');
        prompt = [
          `[CHALKBOARD_EVAL] 你是 HKDSE Paper 4 考前 10 分钟备考教练（面向即将参加 HKDSE 公开考试的考生）。`,
          `考卷题目：${paper.titleEn || ''}（${paper.titleZh || ''}）`,
          `原文材料：${paper.stimulusBody || ''}`,
          `讨论提纲：${bullets}`,
          prepNotes ? `考生已写笔记草稿：${prepNotes}` : '考生暂未写关键词笔记。',
          '请输出精炼实用的考场备考启发与可写入笔记的英文短语搭配（保持克制简练），严格仅输出单个合法 JSON 对象：',
          '{"angles":["破题角度1","破题角度2","破题角度3"],"collocations":["collocation 1 (中文)","collocation 2 (中文)","collocation 3 (中文)","collocation 4 (中文)"],"cautionTip":"一句切中要害的避坑提醒","suggestedNoteBullets":["可一键填入笔记的英文关键词条1","关键词条2","关键词条3"]}'
        ].join('\n');
      } else if (action === 'part_a_step') {
        timeoutMs = 30000;
        const bulletsText = (paper.partABullets || []).map((b, i) => `[Bullet ${i + 1}${coveredBullets.includes(i) ? ' 已讨论' : ''}] ${b}`).join('\n');
        const histLines = turnHistory.slice(-10).map(t => `${t.speakerLabel}: ${t.text}`).join('\n');
        const targetPeer = parsed.targetPeer && typeof parsed.targetPeer === 'object' ? parsed.targetPeer : null;
        const passTurn = Boolean(parsed.passTurn);
        const remainingSec = parsed.remainingSec != null ? Number(parsed.remainingSec) : null;
        const isOpening = !studentTurn && !passTurn && (!turnHistory || !turnHistory.length);
        const styleDesc = groupStyle === 'domineering'
          ? '抢话压迫组：Bosco(B)语速快、态度鲜明；Chloe(C)坚持理性分析；Jason(D)较文静切入简短。任何时候仍必须遵守一次只能有一位同学发言！'
          : (groupStyle === 'top'
            ? '冲星尖子组：同学以 Band 6–7 地道英文探讨利弊、预算公平与香港实景反例，富有思辨深度。'
            : '均衡友好组：同组同学循序轮流合作推进议纲，先简短承接上一位发言再补充角度。');

        const targetSpec = targetPeer
          ? `【指定唯一发言者】peerId="${targetPeer.id}"（${targetPeer.candidateCode} · ${targetPeer.name}，人设：${targetPeer.zhTag}）。选角依据：${targetPeer.reason || '结合考生发言内容与真实考场轮流节奏'}。`
          : '请仅选出 1 位最合理的同组考生发言。';
        const turnInstruction = isOpening
          ? '现在是小组开场破冰阶段，请仅安排 1 位同学（Bosco）说 2 句自然切入 Bullet 1 的英文开场白（请用 Good afternoon, everyone 或 Hi everyone，勿用 Good morning），并礼貌抛球给全组或 Candidate A。'
          : (passTurn
            ? `考生 Candidate A 暂时选择倾听，由下一位同学顺势接力讨论。${targetSpec} 请只生成这 1 位同学的 2~3 句口语回应，自然承接前一位同学的观点并推进讨论。`
            : `考生 Candidate A 刚刚发言：「${studentTurn}」\n${targetSpec}\n请只让这 1 位同学作出真实、自然、口语化的英文接话回应（2~3 句）。若考生说了中文或简短交棒词（如“轮到你了”），请用自然英文礼貌接过话头展开讨论，切勿照抄中文！`);

        prompt = [
          `[CHALKBOARD_EVAL] 你正在扮演 HKDSE Paper 4 Part A 真实考场小组讨论中的同组考生（全部参与者均为即将参加 HKDSE 公开考试的考生）。`,
          `考卷：${paper.titleEn || ''}\n材料摘要：${paper.stimulusBody || ''}\n讨论议纲：\n${bulletsText}`,
          `同组生态：${styleDesc}`,
          prepNotes ? `考生备考关键词：${prepNotes}` : '',
          histLines ? `已有讨论记录：\n${histLines}` : '',
          turnInstruction,
          (remainingSec !== null && remainingSec <= 95) ? '提示：已进入讨论最后阶段，请引导小组检查遗漏要点或推动达成共识收尾。' : '',
          '【严格铁律】一次只能有一个人说话！peerTurns 数组必须严格只有 1 个元素（禁止同时输出两位同学！）。',
          '严格仅输出单个合法 JSON 对象（无 Markdown 反引号）：',
          `{"peerTurns":[{"peerId":"${targetPeer ? targetPeer.id : 'chloe'}","speakerLabel":"${targetPeer ? `${targetPeer.candidateCode} · ${targetPeer.name}` : 'Candidate C · Chloe'}","text":"2-3 natural spoken sentences","zhSummary":"1句简洁中文大意"}],"coveredBullets":[0],"coachTip":"1句精炼互动点评或下一步策略(中文)","suggestedStems":["符合当下语境的接话句1","接话/邀人句2"]}`
        ].filter(Boolean).join('\n');
      } else if (action === 'part_b_question') {
        timeoutMs = 26000;
        const histLines = turnHistory.slice(-10).map(t => `${t.speakerLabel}: ${t.text}`).join('\n');
        const assess = parsed.partAAssessment && typeof parsed.partAAssessment === 'object' ? parsed.partAAssessment : null;
        const tierCandidates = Array.isArray(parsed.tierCandidates) ? parsed.tierCandidates : [];
        const tierText = tierCandidates.map(c => `- [Q${c.rank}] ${c.en}`).join('\n');
        const assessLine = assess
          ? `考生 Part A 水平评估结果：预估 Band ${assess.estimatedBand}/7（${assess.estimatedDseLevel}），匹配档位：${assess.tierLabel}。评估依据：${assess.rationaleZh || ''}`
          : '请先根据考生在 Part A 实录中的英文产出量、词汇深度与互动表现评估其水平档位（Band 1–2 基础 / Band 3 中低 / Band 4–5 中高 / Band 6–7 高阶）。';

        prompt = [
          `[CHALKBOARD_EVAL] 你是 HKEAA HKDSE Paper 4 主考官 Sam，面向即将参加 HKDSE 公开考试的考生。Part A 小组讨论刚刚结束。`,
          `考卷主题：${paper.titleEn || ''}`,
          assessLine,
          tierText ? `本卷官方题库中对应此水平档位的参考阶梯题：\n${tierText}` : '',
          `刚才 Part A 讨论记录：\n${histLines || '（考生在 Part A 发言极少）'}`,
          '请严格遵循真实 HKDSE 考官规则：【先依据考生 Part A 实际水平定档，再命制或适配对应难度的 Part B 个人短讲问题】（绝不出固定难度或盲目随机题目！Tier 1 出简单具体的个人日常偏好直答题；Tier 2 出生活校园与原因题；Tier 3 出二选一对比或可行性建议题；Tier 4 出高阶批判评估与政策影响思辨题）。',
          '严格仅输出单个合法 JSON 对象（无 Markdown 反引号）：',
          '{"typeId":"opinion|preference|suggestions|pros_cons|causal|prediction|policy|experience","typeLabel":"如 立场观点型","examinerLead":"Thank you, that is the end of Part A. ...","en":"Natural HKEAA Part B question calibrated to the candidate assessed level?","zh":"准确中文对照","assessmentNote":"1句说明考官如何根据其 Part A 水平匹配本题难度","sampleOutline":"3步短讲结构提示","sampleScript":"95-word Band 7 (Level 5**) sample spoken response."}'
        ].filter(Boolean).join('\n');
      } else if (action === 'part_b_followup') {
        timeoutMs = 22000;
        const q = parsed.question && typeof parsed.question === 'object' ? parsed.question : {};
        prompt = [
          `[CHALKBOARD_EVAL] 你是 HKEAA HKDSE Paper 4 考官 Sam。`,
          `刚才题目：${q.en || ''}\n考生简短作答：${studentTurn}`,
          '考生只回答了十几词偏短，在真实 DSE 考场你会温和地再追问 1 句引导其补充具体理由或香港现实事例。',
          '严格仅输出单个合法 JSON 对象（无 Markdown 反引号）：',
          '{"followUpEn":"One polite, concise 12-22 word follow-up question referencing what the student said.","followUpZh":"简洁中文提示"}'
        ].join('\n');
      } else if (action === 'evaluate_part_a') {
        timeoutMs = 36000;
        const transcriptSummary = turnHistory.map(t => `${t.speakerLabel}: ${t.text}`).join('\n');
        prompt = [
          `[CHALKBOARD_EVAL] 请以 HKEAA HKDSE Paper 4 资深考官身份，对即将参加 HKDSE 公开考试的考生评核以下【Part A 小组互动】完整记录。`,
          HKEAA_DSE_RUBRIC_SUMMARY,
          `考卷：${paper.titleEn || ''}\n议纲要求：${(paper.partABullets || []).join('；')}\n已推进议纲编号：${coveredBullets.map(i => i + 1).join(',') || '较少'}`,
          `完整记录：\n${transcriptSummary || '(考生发言极少)'}`,
          '四个维度分数必须是 0 到 7 的整数；必须引用考生真实英文原句给出 5** 升档改写；严格仅输出单个合法 JSON 对象：',
          '{"dseLevel":"Level 5","total28":20,"pronunciation":{"score":5,"comment":"语音流畅与清晰度点评"},"communication":{"score":5,"comment":"承接队友/邀人/推进议纲评价"},"vocabulary":{"score":5,"comment":"词汇搭配与句式复杂度评价"},"ideas":{"score":5,"comment":"论点深度与实景例证评价"},"overallSummary":"55字以内精炼总评","upgrades":[{"original":"考生原句","upgraded":"5** 升档表达","note":"中文解析"}],"modelTurn":"50词左右 Band 7 示范接话回应"}'
        ].join('\n');
      } else if (action === 'evaluate_part_b') {
        timeoutMs = 34000;
        const q = parsed.question && typeof parsed.question === 'object' ? parsed.question : {};
        const dur = Number(parsed.durationSec || 45);
        prompt = [
          `[CHALKBOARD_EVAL] 请以 HKEAA HKDSE Paper 4 考官身份，对即将参加 HKDSE 公开考试的考生批改以下【Part B 个人短讲】。`,
          HKEAA_DSE_RUBRIC_SUMMARY,
          `题型：${q.typeLabel || '综合问答题'}\n提问：${q.en || ''}\n耗时：${dur}秒\n考生回答：${studentTurn}`,
          '四个维度分数必须是 0 到 7 的整数；严禁空泛夸奖，必须针对实际文本给出真实现实评分及原句升档改写；严格仅输出单个合法 JSON 对象：',
          '{"dseLevel":"Level 5","total28":20,"pronunciation":{"score":5,"comment":"发音语调与节奏评价"},"communication":{"score":5,"comment":"控时从容度与首尾衔接评价"},"vocabulary":{"score":5,"comment":"地道词汇与复合句评价"},"ideas":{"score":5,"comment":"论点深度、例子与让步思辨评价"},"overallSummary":"55字精炼总评","upgrades":[{"original":"考生原句","upgraded":"5** 升档改写","note":"中文解析"}]}'
        ].join('\n');
      } else if (action === 'evaluate_mock') {
        timeoutMs = 40000;
        const paText = turnHistory.map(t => `${t.speakerLabel}: ${t.text}`).join('\n');
        const q = parsed.partBQuestion && typeof parsed.partBQuestion === 'object' ? parsed.partBQuestion : {};
        const pbTranscript = String(parsed.partBTranscript || '').trim();
        const pbDur = Number(parsed.partBDurationSec || 45);
        prompt = [
          `[CHALKBOARD_EVAL] 请以 HKEAA HKDSE Paper 4 资深考官身份，对即将参加真实 HKDSE 公开考试的考生全真四阶段模考（小组风格：${groupStyle}）作官方 0–7 四维合评（满分 28 分）。`,
          HKEAA_DSE_RUBRIC_SUMMARY,
          `考卷：${paper.titleEn || ''}\n备考笔记：${prepNotes || '未填'}\n已覆盖提纲：${coveredBullets.length}/${(paper.partABullets || []).length}`,
          `Part A 互动记录：\n${paText || '(无 Part A 记录)'}`,
          `Part B 提问（${q.typeLabel || ''}）：${q.en || ''}\n考生 Part B 作答（${pbDur}s）：${pbTranscript || '(无 Part B 作答)'}`,
          '四个维度分数必须是 0 到 7 的整数；严格仅输出单个合法 JSON 对象（无 Markdown 反引号）：',
          '{"dseLevel":"Level 5","total28":20,"pronunciation":{"score":5,"comment":"全场语音流畅度点评"},"communication":{"score":5,"comment":"Part A/B 沟通策略与从容度点评"},"vocabulary":{"score":5,"comment":"词汇搭配与句式复杂度评价"},"ideas":{"score":5,"comment":"论证深度与香港实景例证评价"},"partAReview":"2句精确复盘 Part A 小组表现","partBReview":"2句精确复盘 Part B 短讲表现","overallSummary":"65字以内总评定位","upgrades":[{"original":"原句","upgraded":"5** 升档表达","note":"中文解析"}],"partBSampleScript":"95词 Band 7 个人短讲满分示范"}'
        ].join('\n');
      } else {
        sendJson(res, 400, { ok: false, error: `未知的 DSE action: ${action}` });
        return;
      }

      log(`收到 DSE 口语专项 AI 请求 [action=${action}, standard=HKEAA_0_7]...`);
      const result = await acpClient.ask({
        role: 'speaking_coach',
        promptText: prompt,
        conversationKey: parsed.conversationKey || `dse_spk_${action}_${Date.now()}`,
        model: parsed.model,
        preserveRaw: true,
        timeoutMs
      });

      const data = extractCleanJsonObj(result);
      if (data) {
        sendJson(res, 200, { ok: true, aiLive: true, ...data, engine: (result && result.engine) || '威学AI老师' });
      } else {
        sendJson(res, 200, { ok: false, aiLive: false, rawText: (result && (result.rawText || result.text)) || '' });
      }
    }).catch(err => {
      log('DSE 口语专项请求失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
    return;
  }

  if (req.method === 'POST' && reqPathname === '/api/speaking/translate') {
    readJsonBody(req, 2 * 1024 * 1024).then(async parsed => {
      const sourceLang = String(parsed.sourceLang || '中文').trim();
      const targetLang = String(parsed.targetLang || 'English').trim();
      const text = String(parsed.text || '').trim();
      if (!text) {
        sendJson(res, 400, { ok: false, error: '缺少待翻译内容' });
        return;
      }

      const prompt = [
        `请进行实时口语同声传译：将【${sourceLang}】精准、自然、地道地翻译为【${targetLang}】。`,
        `原话：${text}`,
        '严格只输出合法JSON对象（无Markdown反引号）：{"translated":"准确自然的目标语译文"}'
      ].join('\n');

      log(`收到同声传译 [${sourceLang} -> ${targetLang}]...`);
      const result = await acpClient.ask({
        role: 'speaking_interpret',
        promptText: prompt,
        conversationKey: parsed.conversationKey || `spk_trans_${sourceLang}_${targetLang}`,
        model: parsed.model,
        preserveRaw: true,
        timeoutMs: 24000
      });

      const data = extractCleanJsonObj(result);
      if (data && data.translated) {
        sendJson(res, 200, { ok: true, ...data, engine: (result && result.engine) || '威学AI老师' });
      } else {
        sendJson(res, 200, { ok: false, rawText: (result && (result.rawText || result.text)) || '' });
      }
    }).catch(err => {
      log('同声传译失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
    return;
  }

  // 1.9 学情诊断：全科多页作业/试卷深度诊断 (/api/diagnosis/analyze 与 SSE 流式 /api/diagnosis/analyze/stream) 及分学科 AI 出题
  const buildDiagnosisAnalyzeContext = (parsed = {}) => {
    const rawArr = Array.isArray(parsed.imageDataUrls)
      ? parsed.imageDataUrls.map(u => String(u || '').trim()).filter(Boolean)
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
  };

  const formatDiagnosisResponsePayload = (result, images, pagesCount, homeworkSummary) => {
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
  };

  if (req.method === 'POST' && reqPathname === '/api/diagnosis/analyze/stream') {
    readJsonBody(req, 16 * 1024 * 1024).then(async parsed => {
      const ctx = buildDiagnosisAnalyzeContext(parsed);
      if (!ctx.images.length && !ctx.homeworkSummary) {
        sendJson(res, 400, { ok: false, error: '缺少待诊断作业图片或摘要' });
        return;
      }

      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*'
      });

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
              writeSseEvent(res, 'thinking', {
                delta,
                text: fullThought,
                elapsedMs: Date.now() - startMs
              });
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
          const payload = formatDiagnosisResponsePayload(result, ctx.images, ctx.pagesCount, ctx.homeworkSummary);
          writeSseEvent(res, 'done', payload);
          res.end();
        }
      } catch (err) {
        log('流式学情诊断分析失败:', err.message);
        if (!aborted) {
          writeSseEvent(res, 'error', { ok: false, error: err.message });
          res.end();
        }
      }
    }).catch(err => {
      sendJson(res, 500, { ok: false, error: err.message });
    });
    return;
  }

  if (req.method === 'POST' && reqPathname === '/api/diagnosis/analyze') {
    readJsonBody(req, 16 * 1024 * 1024).then(async parsed => {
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

      const payload = formatDiagnosisResponsePayload(result, ctx.images, ctx.pagesCount, ctx.homeworkSummary);
      sendJson(res, 200, payload);
    }).catch(err => {
      log('学情诊断分析失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
    return;
  }

  if (req.method === 'POST' && reqPathname === '/api/diagnosis/practice') {
    readJsonBody(req, 2 * 1024 * 1024).then(async parsed => {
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
    }).catch(err => {
      log('学情AI出题失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
    return;
  }

  // 2. 本地音频识别接口 (优先 SenseVoice-ONNX 本地高精度引擎，未就绪时自动回退 Windows SAPI)
  if (req.method === 'POST' && reqPathname === '/api/recognize') {
    const chunks = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => {
      try {
        const audioBuffer = Buffer.concat(chunks);
        if (audioBuffer.length < 800) {
          sendJson(res, 200, { text: '', engine: 'none (buffer too short)' });
          return;
        }

        // 2.1 优先尝试本地 SenseVoice-ONNX（内存直接解码，含去直流、重采样、自动增益）
        const svResult = asrSenseVoice.recognizeWavBuffer(audioBuffer, log);
        if (svResult !== null) {
          log(`[SenseVoice] dur=${svResult.durationSec}s peak=${svResult.peak} rms=${svResult.rms} (${svResult.elapsedMs}ms) => "${svResult.text}"`);
          sendJson(res, 200, svResult);
          return;
        }

        // 2.2 回退方案：Windows System.Speech zh-CN
        const tempWav = path.join(__dirname, `temp_mic_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.wav`);
        fs.writeFileSync(tempWav, audioBuffer);

        const psScript = path.join(__dirname, '离线语音识别.ps1');
        const ps = cp.spawn('powershell', ['-ExecutionPolicy', 'Bypass', '-File', psScript, '-wavPath', tempWav], {
          windowsHide: true,
          stdio: ['pipe', 'pipe', 'pipe']
        });

        let psOut = '';
        ps.stdout.on('data', d => { psOut += d.toString('utf8'); });
        ps.on('close', () => {
          try { fs.unlinkSync(tempWav); } catch(e) {}
          const text = psOut.trim();
          log(`本地音频识别结果 (SAPI): "${text}"`);
          sendJson(res, 200, { text, engine: 'Windows SAPI zh-CN' });
        });

      } catch(err) {
        log(`音频识别处理失败:`, err);
        sendJson(res, 500, { error: err.message });
      }
    });
    return;
  }

  // 2.5 微软高保真 Neural TTS 实时语音合成接口 (/api/tts，内置内存 + 磁盘缓存)
  if ((req.method === 'POST' || req.method === 'GET') && req.url.split('?')[0] === '/api/tts') {
    const handleTts = async (text, voice, rate, pitch) => {
      if (!EdgeTTS) {
        res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'EdgeTTS module not loaded' }));
        return;
      }
      const clean = String(text || '').trim().slice(0, 420);
      if (!clean) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Missing text' }));
        return;
      }
      const v = voice || 'zh-CN-XiaoxiaoNeural';
      const r = rate || '+2%';
      const p = pitch || '+3Hz';
      const hash = crypto.createHash('sha1').update(`${v}|${r}|${p}|${clean}`).digest('hex').slice(0, 16);

      if (ttsMemoryCache.has(hash)) {
        res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'X-TTS-Cache': 'memory' });
        res.end(ttsMemoryCache.get(hash));
        return;
      }

      const diskPath = path.join(TTS_CACHE_DIR, `cache_${hash}.mp3`);
      if (fs.existsSync(diskPath) && fs.statSync(diskPath).size > 400) {
        const buf = fs.readFileSync(diskPath);
        ttsMemoryCache.set(hash, buf);
        res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'X-TTS-Cache': 'disk' });
        res.end(buf);
        return;
      }

      try {
        const tts = new EdgeTTS();
        await tts.synthesize(clean, v, { rate: r, pitch: p });
        const buf = tts.toBuffer();
        ttsMemoryCache.set(hash, buf);
        try {
          fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
          fs.writeFileSync(diskPath, buf);
        } catch (e) {}
        log(`Neural TTS 合成成功 [${v}]: "${clean.slice(0, 26)}..." (${buf.length} bytes)`);
        res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'X-TTS-Cache': 'live' });
        res.end(buf);
      } catch (err) {
        log(`Neural TTS 合成失败:`, err.message || err);
        res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: err.message || 'TTS error' }));
      }
    };

    if (req.method === 'GET') {
      const qs = new URLSearchParams(req.url.split('?')[1] || '');
      handleTts(qs.get('text'), qs.get('voice'), qs.get('rate'), qs.get('pitch'));
      return;
    }

    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body || '{}');
        handleTts(parsed.text, parsed.voice, parsed.rate, parsed.pitch);
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // 3. 静态 HTTP 文件服务 (支持宠物目录及上级 首页/数学 模块，解决浏览器本地 file:// 麦克风限制)
  let reqPath = decodeURIComponent(req.url.split('?')[0]);
  if (reqPath === '/' || reqPath === '') reqPath = '/index.html';
  const relPath = reqPath.replace(/^\/+/, '');
  const rootDir = path.resolve(BASE_DIR, '..');
  let filePath = path.join(BASE_DIR, relPath);
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    const rootCandidate = path.join(rootDir, relPath);
    if (fs.existsSync(rootCandidate) && fs.statSync(rootCandidate).isFile()) {
      filePath = rootCandidate;
    }
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes = {
      '.html': 'text/html; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.svg': 'image/svg+xml',
      '.wav': 'audio/wav',
      '.mp3': 'audio/mpeg'
    };
    res.writeHead(200, {
      'Content-Type': mimeTypes[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Pragma': 'no-cache'
    });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('文件不存在: ' + reqPath);
  }
});

server.listen(PORT, () => {
  log(`=======================================================`);
  log(`🌟 威学AI老师 伴学语音与教学服务已就绪！`);
  log(`📡 首页入口: http://localhost:${PORT}/首页/index.html`);
  log(`📝 作业批改: http://localhost:${PORT}/作业批改/index.html`);
  log(`🧠 流式对话: http://localhost:${PORT}/api/chat/stream`);
  log(`🔊 Neural TTS: http://localhost:${PORT}/api/tts`);
  log(`=======================================================`);
  asrSenseVoice.getRecognizer(log);
  acpClient.ensureReady().catch(err => {
    log('预热 威学AI老师 ACP 失败（将在首次请求时自动重连）:', err.message);
  });
});

function cleanupBridge() {
  acpClient._cleanupProcess();
}
process.on('SIGINT', () => { cleanupBridge(); process.exit(0); });
process.on('SIGTERM', () => { cleanupBridge(); process.exit(0); });
process.on('exit', cleanupBridge);
