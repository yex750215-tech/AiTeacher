'use strict';

const { log, readJsonBody, sendJson, extractCleanJsonObj } = require('../中间件/跨域与响应工具');

const HKEAA_P1_RUBRIC = [
  '严格依据香港考评局 (HKEAA) HKDSE English Language Paper 1 (Reading) 官方评核标准：',
  '• Part A（必答，占卷一 50%）侧重精准定位、细节理解、指代追踪 (Reference)、语境词义 (Vocabulary-in-Context) 与基本撮要填充 (Summary Cloze)。',
  '• Part B1（浅阶，最高 Level 4）侧重实用信息整合、观点配对与直白推理；Part B2（深阶，可夺 Level 5**）侧重长难句语法解构、同义改写 (Paraphrasing)、深层推论 (Inference)、作者态度语气 (Tone/Attitude) 及文学修辞 (Metaphor/Irony: Expectation vs Reality)。',
  '• 阅卷黄金红线：当题目要求 "Explain / In your own words" 或改写时，直接照抄原文 (Blind Lifting) 必须扣分预警；态度题不可接受笼统的 good/bad/positive/negative，需精确态度形容词；Summary Cloze 严查词性、单复数与时态。'
].join('\n');

function buildDseReadingPrompt(parsed) {
  const action = String(parsed.action || '').trim();

  if (action === 'analyze_sentence') {
    const sentence = String(parsed.sentence || '').trim();
    const context = String(parsed.context || '').trim();
    const level = String(parsed.level || 'Part B2').trim();

    return {
      timeoutMs: 28000,
      prompt: [
        '[CHALKBOARD_EVAL] 你是 HKDSE English Paper 1 首席长难句解构名师，擅长用「剥洋葱法」帮助香港中学生一眼看穿 B2 高阶长难句。',
        HKEAA_P1_RUBRIC,
        `目标英文句子：${sentence}`,
        context ? `所在语境摘要：${context}` : '',
        `目标等级定位：${level}`,
        '请进行极其清晰的语法剥离与实战迁移分析，严格仅输出单个合法 JSON 对象（严禁 Markdown 反引号和任何额外说明）：',
        '{"translation":"地道流畅中文翻译","coreSkeleton":"剥除所有修饰成分后最精简的主谓宾英文主干","skeletonZh":"主干直译","difficultyTag":"多重从句|倒装强调|分词后置定语|插入语隔断|同位语展开","grammarFocus":["核心语法点1","核心语法点2"],"clauses":[{"text":"意群/成分英文片段","role":"主语|谓语|宾语|定语从句|状语从句|插入语|分词修饰|介词短语","isCore":true,"zh":"片段直译","note":"15字语法功能说明"}],"examTrap":"若该句出现在DSE阅读考题中，出题人最可能怎么设问或同义改写","writingTemplate":"提炼一个可直接用于DSE Paper 2 作文的5**高分仿写框架（含英文骨架）","sampleImitation":"1句香港生活/社会主题的仿写例句"}'
      ].filter(Boolean).join('\n')
    };
  }

  if (action === 'grade_open_answer') {
    const questionPrompt = String(parsed.questionPrompt || '').trim();
    const qType = String(parsed.qType || 'short').trim();
    const evidenceText = String(parsed.evidenceText || '').trim();
    const referenceAnswer = String(parsed.referenceAnswer || '').trim();
    const studentAnswer = String(parsed.studentAnswer || '').trim();
    const maxMarks = Number(parsed.maxMarks) || 2;

    return {
      timeoutMs: 28000,
      prompt: [
        '[CHALKBOARD_EVAL] 请作为 HKEAA HKDSE Paper 1 资深阅卷官，对考生的阅读简答/改写/修辞赏析作答进行严格批改。',
        HKEAA_P1_RUBRIC,
        `题型：${qType}（满分 ${maxMarks} 分）`,
        `题目要求：${questionPrompt}`,
        evidenceText ? `原文依据句：${evidenceText}` : '',
        referenceAnswer ? `官方参考采分点：${referenceAnswer}` : '',
        `考生作答：${studentAnswer || '(未作答)'}`,
        '请仔细核对：① 是否命中核心语义采分点；② 是否出现盲目照抄原文 (Blind Lifting) 而未做同义改写；③ 若为修辞/讽刺题，是否点明喻体特质或预期与现实反差。严格仅输出单个合法 JSON 对象（严禁 Markdown 反引号）：',
        `{"score":1,"maxScore":${maxMarks},"verdict":"全对满分|部分命中|偏离要点|盲抄预警","blindLiftingRisk":false,"blindLiftingNote":"如存在原文照抄风险指出具体词句及替换建议，否则写无盲抄风险","strength":"25字以内肯定考生做对的地方","gap":"35字以内指出丢分或可提升之处","modelAnswer":"1句地道简洁的 HKEAA 5** 满分示范答案","keyParaphrases":["原文词 -> 高分改写词"]}`
      ].filter(Boolean).join('\n')
    };
  }

  if (action === 'tutor_qa') {
    const passageTitle = String(parsed.passageTitle || '').trim();
    const passageExcerpt = String(parsed.passageExcerpt || '').trim().slice(0, 2800);
    const activeParaText = String(parsed.activeParaText || '').trim().slice(0, 900);
    const userQuestion = String(parsed.userQuestion || '').trim();
    const history = Array.isArray(parsed.history) ? parsed.history.slice(-6) : [];

    return {
      timeoutMs: 30000,
      prompt: [
        '[CHALKBOARD_EVAL] 你是威学100 HKDSE Paper 1 苏格拉底式 AI 精读导师。你温和、专业、极其熟悉香港考评局出题套路，善于用原文证据引导学生自己悟透答案。',
        HKEAA_P1_RUBRIC,
        `当前精读篇目：${passageTitle}`,
        passageExcerpt ? `文章核心正文：\n${passageExcerpt}` : '',
        activeParaText ? `学生当前聚焦段落：\n${activeParaText}` : '',
        history.length ? `近期对话记录：\n${history.map((h) => `${h.role === 'user' ? '学生' : 'AI导师'}：${h.text}`).join('\n')}` : '',
        `学生当前提问：${userQuestion}`,
        '请结合原文具体线索做出精准、易懂、结构化的中文辅导（引用英文原文关键词时保留英文），并给出一个启发式追问或延伸技巧。严格仅输出单个合法 JSON 对象（严禁 Markdown 反引号）：',
        '{"answer":"150字以内清晰耐心的精读讲解，直接回应问题并引用原文依据","evidenceQuote":"引自原文的最关键英文短句（若适用）","dseSkillTag":"核心提分技巧标签（如：T/F/NG排雷、同义改写定位、反讽识别）","followUpPrompts":["推荐学生继续追问的问题1","推荐学生继续追问的问题2"]}'
      ].filter(Boolean).join('\n')
    };
  }

  if (action === 'define_word') {
    const word = String(parsed.word || '').trim();
    const sentence = String(parsed.sentence || '').trim();

    return {
      timeoutMs: 22000,
      prompt: [
        '[CHALKBOARD_EVAL] 你是 HKDSE 英语语境词汇专家。请严格结合给定原句语境解释目标单词，而非罗列泛泛的词典义项。',
        `目标词汇：${word}`,
        sentence ? `所在原句：${sentence}` : '',
        '严格仅输出单个合法 JSON 对象（严禁 Markdown 反引号）：',
        '{"word":"原词","ipa":"/音标/","pos":"词性如 adj.","zh":"当前语境下最精准的中文释义","rootTip":"词根词缀或记忆锚点（20字以内）","synonyms":["DSE高频同义替换词1","同义替换词2"],"collocation":"1条地道搭配","dseNote":"15字考场用法或感情色彩提醒"}'
      ].filter(Boolean).join('\n')
    };
  }

  if (action === 'generate_passage') {
    const topic = String(parsed.topic || '').trim() || 'Hong Kong Night Economy and Youth Creativity';
    const part = String(parsed.part || 'Part B2').trim();
    const level = String(parsed.level || 'Lv 5-5**').trim();
    const textType = String(parsed.textType || 'Feature Article').trim();

    return {
      timeoutMs: 48000,
      prompt: [
        '[CHALKBOARD_EVAL] 你是香港考评局 (HKEAA) HKDSE English Language Paper 1 首席命题专家。',
        `请围绕主题「${topic}」命制一套高仿真 HKDSE ${part} 精读语篇与配套真题（目标难度：${level}，文体：${textType}）。`,
        '要求：',
        '1. 编写 4 段地道、有思辨深度的英文语篇（约 260–340 词），体现真实香港或国际视野，每段包含清晰段落主旨、功能标签、中文译文与至少 1 处态度/路标词。',
        '2. 配套 5 道不同类型 HKDSE 经典考题（须覆盖 mcq、tfng、reference、cloze、short），每道题必须标注对应段落索引 paraIdx、原文证据句 evidence 与精准解析。',
        '3. 提取 2 句典型长难句做语法骨架拆解，4 组高频同义替换对 (paraphrases)，以及 6 个核心语境词汇 (vocab)。',
        '严格仅输出单个合法 JSON 对象（严禁 Markdown 反引号）：',
        '{"titleZh":"中文标题","titleEn":"English Title","category":"香港社会|科技哲学|文化保育|环保城建|校园成长|科学前沿","part":"Part B2","level":"Lv 5-5**","textType":"深度评论","summary":"35字文章亮点简介","authorTone":"审慎乐观且带反思","toneArc":["引出热潮","剖析隐忧","反证转折","提出展望"],"paragraphs":[{"id":"p1","roleTag":"现象引入","mainIdeaZh":"本段核心大意（20字内）","en":"Full natural English paragraph of 3-4 sentences.","zh":"地道中文段落翻译","toneWords":["paradoxically","vibrant"],"refTargets":[{"pronoun":"this shift","antecedent":"the rapid rise of pop-up cultural markets","note":"指代前文快闪文化市集的兴起"}]}],"questions":[{"id":"q1","type":"mcq","prompt":"What is the main purpose of Paragraph 1?","options":["A. ...","B. ...","C. ...","D. ..."],"answer":"B","paraIdx":0,"evidence":"Exact English clause from paragraph 1","explanation":"中文深度解析与干扰项排雷"},{"id":"q2","type":"tfng","prompt":"Statement to evaluate as T, F or NG.","answer":"NG","paraIdx":1,"evidence":"Exact clause from paragraph 2","explanation":"解释为何是Not Given而非False"},{"id":"q3","type":"reference","prompt":"What does \\"this shift\\" in Paragraph 1 refer to?","answer":"the rapid rise of pop-up cultural markets","accept":["pop-up cultural markets","rise of pop-up cultural markets"],"paraIdx":0,"evidence":"Exact sentence containing this shift","explanation":"向前溯源解析"},{"id":"q4","type":"cloze","prompt":"Complete the summary using ONE word from Paragraph 2 (change form if needed): Organisers fear that rising rents may ________ young artisans from participating.","answer":"deter","accept":["deter","discourage"],"posHint":"动词原形 (v.)","paraIdx":1,"evidence":"Exact clause from paragraph 2","explanation":"语法词性与语义解析"},{"id":"q5","type":"short","prompt":"In your own words, explain why the writer remains cautiously optimistic in the final paragraph.","answer":"Because young creators are blending heritage with fresh community experiences rather than chasing short-term hype.","keywords":["heritage","community","creators","long-term"],"paraIdx":3,"evidence":"Exact clause from final paragraph","explanation":"采分点与防盲抄提示"}],"syntaxHighlights":[{"paraIdx":1,"sentence":"Complex English sentence from passage.","coreSkeleton":"Main S+V+O skeleton","zh":"中文翻译","clauses":[{"text":"Main clause","role":"主干","isCore":true,"zh":"直译","note":"核心骨架"},{"text":"Subordinate clause","role":"定语从句","isCore":false,"zh":"直译","note":"补充修饰"}],"writingTemplate":"While + 让步现象, it is + 核心要素 + that + 结果","sampleImitation":"While digital convenience saves time, it is authentic human warmth that sustains neighbourhood culture."}],"paraphrases":[{"original":"原文高阶表达","examVersion":"考题同义改写","note":"命题替换逻辑"}],"vocab":[{"word":"ephemeral","ipa":"/ɪˈfemərəl/","pos":"adj.","zh":"短暂的、转瞬即逝的","synonyms":["fleeting","short-lived"],"collocation":"ephemeral trend","rootTip":"ep-(在)+hemera(天)→仅持续一天"}]}'
      ].join('\n')
    };
  }

  if (action === 'study_prescription') {
    const radar = parsed.radar && typeof parsed.radar === 'object' ? parsed.radar : {};
    const stats = parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : {};
    const weakQTypes = Array.isArray(parsed.weakQTypes) ? parsed.weakQTypes : [];

    return {
      timeoutMs: 26000,
      prompt: [
        '[CHALKBOARD_EVAL] 你是 HKDSE Paper 1 专属 AI 精读规划师与选卷顾问。请根据考生的六维阅读雷达、练习数据与薄弱题型，给出 B1/B2 选卷科学建议和 7 天冲星精读处方。',
        HKEAA_P1_RUBRIC,
        `六维阅读能力分（0-100）：${JSON.stringify(radar)}`,
        `已完成统计：${JSON.stringify(stats)}`,
        weakQTypes.length ? `高频失分题型：${weakQTypes.join('、')}` : '',
        '严格仅输出单个合法 JSON 对象（严禁 Markdown 反引号）：',
        '{"currentEstimate":"Level 4+ → 冲刺 Level 5*","trackAdvice":"明确建议选考 Part B2 或先稳固 B1 再跃迁，并用1句话说明理由","weakestDim":"最薄弱维度名称","headline":"28字以内精准激励与诊断标题","actionPlan":[{"day":"第1-2天","focus":"聚焦维度","task":"具体精读与特训任务","duration":"20分钟"},{"day":"第3-4天","focus":"聚焦维度","task":"具体精读与特训任务","duration":"25分钟"},{"day":"第5-7天","focus":"聚焦维度","task":"具体精读与模拟限时任务","duration":"30分钟"}],"coachTip":"1句 Paper 1 考场黄金时间分配与提分锦囊"}'
      ].filter(Boolean).join('\n')
    };
  }

  return null;
}

function createDseReadingController({ acpClient }) {
  function handleDseReading(req, res) {
    readJsonBody(req, 4 * 1024 * 1024).then(async (parsed) => {
      const action = String(parsed.action || '').trim();
      const built = buildDseReadingPrompt(parsed);
      if (!built) {
        sendJson(res, 400, { ok: false, error: `未知的 DSE 精读 action: ${action}` });
        return;
      }

      log(`收到 DSE 阅读精读 AI 请求 [action=${action}]...`);
      const result = await acpClient.ask({
        role: 'reading_coach',
        promptText: built.prompt,
        conversationKey: parsed.conversationKey || `dse_read_${action}_${Date.now()}`,
        model: parsed.model,
        preserveRaw: true,
        timeoutMs: built.timeoutMs
      });

      const data = extractCleanJsonObj(result);
      if (data) {
        sendJson(res, 200, { ok: true, aiLive: true, ...data, engine: (result && result.engine) || '威学AI精读导师' });
      } else {
        sendJson(res, 200, { ok: false, aiLive: false, rawText: (result && (result.rawText || result.text)) || '' });
      }
    }).catch((err) => {
      log('DSE 阅读精读请求失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  return { handleDseReading };
}

module.exports = { createDseReadingController };
