'use strict';

const { log, readJsonBody, sendJson, extractCleanJsonObj } = require('../中间件/跨域与响应工具');

function createSpeakingController({ acpClient }) {
  function handleEvaluate(req, res) {
    readJsonBody(req, 4 * 1024 * 1024).then(async (parsed) => {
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
    }).catch((err) => {
      log('口语诊断失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  function handleAria(req, res) {
    readJsonBody(req, 4 * 1024 * 1024).then(async (parsed) => {
      const practiceMode = parsed.practiceMode === 'teach' ? 'teach' : 'free';
      const topics = Array.isArray(parsed.topics) ? parsed.topics : [];
      const history = Array.isArray(parsed.history) ? parsed.history.slice(-8) : [];
      const userText = String(parsed.userText || '').trim();
      const isOpening = Boolean(parsed.isOpening);
      const topicListStr = topics.length ? topics.join('、') : 'Daily Life、Tech、Travel';
      const histText = history.map((h) => `${h.role === 'user' ? 'Student' : 'Aria'}: ${h.text}`).join('\n');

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
    }).catch((err) => {
      log('Aria 口语对话失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  function handleMock(req, res) {
    readJsonBody(req, 6 * 1024 * 1024).then(async (parsed) => {
      const examType = String(parsed.examType || 'DSE').trim();
      const isIelts = examType.toUpperCase() === 'IELTS';
      const action = String(parsed.action || 'next');
      const currentPart = Number(parsed.part || 1);
      const qIdx = Number(parsed.questionIndex || 0);
      const history = Array.isArray(parsed.history) ? parsed.history.slice(-12) : [];
      const transcript = String(parsed.transcript || '').trim();
      const histStr = history.map((h) => `[Part${h.part} ${h.role}]: ${h.text}`).join('\n');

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
    }).catch((err) => {
      log('口语模考请求失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  function handleTranslate(req, res) {
    readJsonBody(req, 2 * 1024 * 1024).then(async (parsed) => {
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
    }).catch((err) => {
      log('同声传译失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  return { handleEvaluate, handleAria, handleMock, handleTranslate };
}

module.exports = { createSpeakingController };
