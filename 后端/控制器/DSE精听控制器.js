'use strict';

const { log, readJsonBody, sendJson, extractCleanJsonObj } = require('../中间件/跨域与响应工具');

const HKEAA_P3_RUBRIC = [
  '严格依据香港考评局 (HKEAA) HKDSE English Language Paper 3 (Listening and Integrated Skills) 官方评核标准：',
  '• Part A 侧重信息精准撷取（拼写、数字、时间、单复数）、抗干扰辨析（self-correction 反转改口、让步转折）、信号词捕捉、观点态度推理及速记归纳。',
  '• Part B 侧重双源整合（Audio Recording + Data File 交叉比对与冲突消解），评核四维度：Task Completion (TC 采分点覆盖与准确度)、Language (L 语法/词汇/避免盲抄改写)、Coherence & Organization (CO 结构格式与衔接)、Appropriacy (A 语域/语气/对象契合度)。',
  '• 严禁虚高打分或编造考生未写出/未听写出的内容，所有分析必须紧扣原句与学生真实输入。'
].join('\n');

function buildDseListeningPrompt(parsed) {
  const action = String(parsed.action || '').trim();

  if (action === 'diagnose_sentence') {
    const targetEn = String(parsed.targetEn || '').trim();
    const targetZh = String(parsed.targetZh || '').trim();
    const studentInput = String(parsed.studentInput || '').trim();
    const accent = String(parsed.accent || 'UK/HK').trim();
    const traps = Array.isArray(parsed.traps) ? parsed.traps.join('；') : '';
    const phonetics = Array.isArray(parsed.phonetics) ? parsed.phonetics.join('；') : '';

    return {
      timeoutMs: 28000,
      prompt: [
        '[CHALKBOARD_EVAL] 你是资深 HKDSE Paper 3 精听诊断教练，擅长从声学音变、多元口音、考场陷阱和词汇语法四个维度诊断学生为什么听不懂或听错某一句英文。',
        HKEAA_P3_RUBRIC,
        `目标英文原句：${targetEn}`,
        targetZh ? `参考中文大意：${targetZh}` : '',
        `朗读口音背景：${accent}`,
        studentInput ? `学生听写或反馈内容：${studentInput}` : '学生反馈：这句话直接没听懂/抓不住关键词。',
        traps ? `已知考场线索：${traps}` : '',
        phonetics ? `已知语音现象：${phonetics}` : '',
        '请进行精准、温和、可落地的诊治，严格仅输出单个合法 JSON 对象（严禁 Markdown 反引号和额外说明）：',
        '{"rootCauseTag":"连读弱读盲区|拼写近音陷阱|干扰改口误导|口音元音偏移|生词短语卡壳","diagnosis":"60字以内一针见血指出听不清或写错的根本原因","phoneticBreakdown":[{"chunk":"连读或弱读片段","ipa":"音标或读音提示","tip":"为什么听起来不像书面词"}],"trapAlert":"若本句含DSE路标词或反转干扰，点明破题信号；否则给出关键实词捕捉法","drillAdvice":"1句立即可做的精听复训动作（如0.75x跟读哪几个词）","similarWords":["容易听混的词1 vs 词2"]}'
      ].filter(Boolean).join('\n')
    };
  }

  if (action === 'generate_material') {
    const topic = String(parsed.topic || '').trim() || 'Kai Tak Sports Park Youth Festival';
    const partType = String(parsed.partType || 'Part A').trim();
    const level = String(parsed.level || 'Lv 4-5').trim();
    const accentPack = String(parsed.accentPack || 'HK+UK 考场混音').trim();

    return {
      timeoutMs: 42000,
      prompt: [
        '[CHALKBOARD_EVAL] 你是香港考评局 (HKEAA) HKDSE Paper 3 首席命题专家。',
        `请围绕主题「${topic}」命制一套高质量、地道香港语境的 HKDSE ${partType} 精听微套题（目标难度：${level}，口音设定：${accentPack}）。`,
        '要求：',
        '1. 编写 6–8 句高度真实的双人或三人英文对话/播客，必须自然埋入至少 2 处 DSE 经典「反转改口/数字拼写陷阱」与 2 处「信号词/连读音变」。',
        '2. 配套 3–4 道高仿真 DSE 题型（含 blank 填空题、mcq 单选题），答案必须严格源自对话最终确认信息。',
        '3. 角色 speakerId 请从以下 4 个中挑选：host_uk (英音主持), student_hk (港音同学), guest_au (澳音嘉宾), expert_us (美音专家)。',
        '严格仅输出单个合法 JSON 对象（严禁 Markdown 反引号）：',
        '{"titleZh":"中文标题","titleEn":"English Title","category":"校园生活|香港社会|科技创新|环保文化|职场活动","level":"Lv 4-5","partTag":"Part A · AI定制","summary":"35字情景简介","speakers":[{"id":"host_uk","name":"David","role":"主持人","accent":"英音"},{"id":"student_hk","name":"Chloe","role":"筹委同学","accent":"港音"}],"lines":[{"speakerId":"host_uk","en":"Natural English sentence.","zh":"地道中文翻译","chunks":["Chunk 1","Chunk 2"],"signposts":["actually"],"traps":[{"text":"Tuesday","reason":"先提周二后被改口否定"}],"phonetics":[{"phrase":"not at all","type":"连读","note":"辅音t与元音a连读成 /nɒt ət ɔːl/"}],"answerAnchor":"Q1"}],"questions":[{"id":"q1","type":"blank","prompt":"Event rescheduled date: __________","answer":"Thursday","accept":["thursday","thu"],"lineIdx":1,"trapNote":"注意说话人用 actually 推翻了 Tuesday","explanation":"中文解析"},{"id":"q2","type":"mcq","prompt":"Why did the team change the venue?","options":["A. Lower rental cost","B. Better MTR access","C. Larger seating capacity","D. Indoor rain protection"],"answer":"D","lineIdx":3,"trapNote":"先提费用但真正原因是防雨","explanation":"中文解析"}],"vocab":[{"word":"reschedule","ipa":"/ˌriːˈʃedʒuːl/","pos":"v.","zh":"重新安排时间","confuse":"schedule","collocation":"reschedule an event"}]}'
      ].join('\n')
    };
  }

  if (action === 'grade_part_b') {
    const taskTitle = String(parsed.taskTitle || '').trim();
    const roleDesc = String(parsed.roleDesc || '').trim();
    const textType = String(parsed.textType || 'Formal Email').trim();
    const contentPoints = Array.isArray(parsed.contentPoints) ? parsed.contentPoints : [];
    const studentDraft = String(parsed.studentDraft || '').trim();
    const studentNotes = String(parsed.studentNotes || '').trim();

    return {
      timeoutMs: 36000,
      prompt: [
        '[CHALKBOARD_EVAL] 请作为 HKEAA HKDSE Paper 3 Part B 资深阅卷官，对考生完成的综合技能双源任务进行精准批改。',
        HKEAA_P3_RUBRIC,
        `任务名称：${taskTitle}（文体：${textType}，角色：${roleDesc}）`,
        `官方必含采分点 (Content Points)：\n${contentPoints.map((c, i) => `${i + 1}. [${c.source || 'Audio+DF'}] ${c.point}`).join('\n')}`,
        studentNotes ? `考生听力速记：\n${studentNotes}` : '',
        `考生提交正文：\n${studentDraft || '(空白)'}`,
        '请逐条核对采分点是否命中（特别检查是否解决了录音与 Data File 的冲突信息，以及是否存在直接照抄原文的 Blind Copying 现象），严格仅输出单个合法 JSON 对象（严禁 Markdown 反引号）：',
        '{"dseLevel":"Level 4","totalScore":14,"maxScore":18,"dimensions":{"tc":{"score":6,"max":8,"comment":"采分点覆盖评价"},"lang":{"score":4,"max":5,"comment":"语言改写与语法评价"},"co":{"score":2,"max":2,"comment":"结构衔接评价"},"app":{"score":2,"max":3,"comment":"文体与语气评价"}},"pointChecks":[{"index":1,"status":"hit|partial|miss","note":"具体命中或遗漏原因"}],"blindCopyingWarning":"是否出现盲抄风险及改写建议","overallAdvice":"60字以内冲星提分建议","upgradeSentence":{"original":"摘自考生正文的一句原句（若无则写空字符串）","upgraded":"Level 5* 地道改写示范","note":"提分原因"}}'
      ].filter(Boolean).join('\n')
    };
  }

  if (action === 'study_prescription') {
    const radar = parsed.radar && typeof parsed.radar === 'object' ? parsed.radar : {};
    const stats = parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : {};
    const earBlindWords = Array.isArray(parsed.earBlindWords) ? parsed.earBlindWords.slice(0, 12) : [];

    return {
      timeoutMs: 26000,
      prompt: [
        '[CHALKBOARD_EVAL] 你是 HKDSE Paper 3 专属 AI 精听学习规划师。请根据考生真实的六维听力能力数据与耳盲词记录，开出精准可执行的 7 天提分处方。',
        `六维能力分（0-100）：${JSON.stringify(radar)}`,
        `练习统计：${JSON.stringify(stats)}`,
        earBlindWords.length ? `高频耳盲词：${earBlindWords.join(', ')}` : '',
        '严格仅输出单个合法 JSON 对象（严禁 Markdown 反引号）：',
        '{"currentEstimate":"Level 4 → 冲刺 Level 5","weakestDim":"最薄弱维度名称","headline":"25字激励与定位诊断","actionPlan":[{"day":"第1-2天","focus":"聚焦目标","task":"具体精听任务","duration":"15分钟"},{"day":"第3-4天","focus":"聚焦目标","task":"具体精听任务","duration":"15分钟"},{"day":"第5-7天","focus":"聚焦目标","task":"具体精听任务","duration":"20分钟"}],"coachTip":"1句考场黄金锦囊"}'
      ].filter(Boolean).join('\n')
    };
  }

  return null;
}

function createDseListeningController({ acpClient }) {
  function handleDseListening(req, res) {
    readJsonBody(req, 4 * 1024 * 1024).then(async (parsed) => {
      const action = String(parsed.action || '').trim();
      const built = buildDseListeningPrompt(parsed);
      if (!built) {
        sendJson(res, 400, { ok: false, error: `未知的 DSE 精听 action: ${action}` });
        return;
      }

      log(`收到 DSE 综合聆听 AI 请求 [action=${action}]...`);
      const result = await acpClient.ask({
        role: 'listening_coach',
        promptText: built.prompt,
        conversationKey: parsed.conversationKey || `dse_lst_${action}_${Date.now()}`,
        model: parsed.model,
        preserveRaw: true,
        timeoutMs: built.timeoutMs
      });

      const data = extractCleanJsonObj(result);
      if (data) {
        sendJson(res, 200, { ok: true, aiLive: true, ...data, engine: (result && result.engine) || '威学AI精听教练' });
      } else {
        sendJson(res, 200, { ok: false, aiLive: false, rawText: (result && (result.rawText || result.text)) || '' });
      }
    }).catch((err) => {
      log('DSE 综合聆听请求失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  return { handleDseListening };
}

module.exports = { createDseListeningController };
