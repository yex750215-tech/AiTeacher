/**
 * 威学100 AI 口语与学情诊断接口封装 (前端/公共/脚本/AI口语与学情接口.js)
 */
(function (global) {
  'use strict';
  const getBaseUrl = () => (global.AiBridge && typeof global.AiBridge.getBaseUrl === 'function' ? global.AiBridge.getBaseUrl() : 'http://127.0.0.1:8766');
  const extractJsonFromReply = (raw) => global.AiBridge._extractJsonFromReply(raw);
  const postStructuredWithChatFallback = (args) => global.AiBridge._postStructuredWithChatFallback(args);

  async function evaluateSpeakingTopic(opts = {}) {
    const transcript = String(opts.transcript || '').trim();
    if (!transcript) return { ok: false };
    const examType = String(opts.examType || 'DSE');
    const gradeLevel = 'HKDSE 应考考生';
    const dseCriteria = String(opts.dseCriteria || '').trim();
    const topicTitle = String(opts.topicTitle || 'Campus AI Usage');
    const part = String(opts.part || 'Part A');
    const question = String(opts.question || '');
    const durationSec = Number(opts.durationSec || 6);
    const isIelts = examType.toUpperCase() === 'IELTS';
    const prompt = [
      isIelts
        ? `[CHALKBOARD_EVAL] 请作为雅思口语教练批改考生作答：话题 ${topicTitle} (${part})。`
        : `[CHALKBOARD_EVAL] 请作为香港考评局 (HKEAA) HKDSE Paper 4 考官，将考生视为即将正式参加 HKDSE 公开考试的学生，严格且唯一依据官方《DSE口语评分标准》0–7 整数等级制（不按其他年级或课程体系放宽或加减分）批改对【${topicTitle} (${part})】的回答。`,
      !isIelts && dseCriteria ? `官方评核准绳：${dseCriteria}` : '',
      `考官提问：${question}`,
      `考生回答：${transcript}`,
      '仅输出一个合法JSON对象（无Markdown反引号）：',
      isIelts
        ? '{"verdict":"Good!","languageScore":6.5,"pronunciationScore":7.0,"overallComment":"中文总评","grammarTips":[{"original":"原句","improved":"修正句","note":"中文原因"}],"idiomaticTips":[{"original":"原句","improved":"地道句","note":"中文点拨"}],"expressionNotes":["替换建议1"],"summarySuggestion":"综合结构建议"}'
        : '{"verdict":"Level 4 · 切题清晰","languageScore":4,"pronunciationScore":4,"overallComment":"严格对标HKEAA Paper 4官方0–7标准的中文总评","grammarTips":[{"original":"原句","improved":"修正句","note":"中文原因"}],"idiomaticTips":[{"original":"原句","improved":"地道DSE加分表达","note":"中文点拨"}],"expressionNotes":["Part A/B实用句型替换建议"],"summarySuggestion":"结合HKEAA官方0–7标准的综合提升建议"}'
    ].filter(Boolean).join('\n');

    return postStructuredWithChatFallback({
      endpoint: '/api/speaking/evaluate',
      body: { examType, gradeLevel, dseCriteria, topicTitle, part, question, transcript, durationSec, model: opts.model || '' },
      chatPayload: { role: 'homework', prompt, conversationKey: 'spk_eval_' + Date.now(), model: opts.model || '' },
      parseFn: (d) => (d && (d.overallComment || Array.isArray(d.grammarTips)) ? { ok: true, ...d } : null),
      timeoutMs: opts.timeoutMs || 38000
    });
  }

  async function chatSpeakingAria(opts = {}) {
    const practiceMode = opts.practiceMode === 'teach' ? 'teach' : 'free';
    const difficultyLevel = String(opts.difficultyLevel || 'L1').toUpperCase();
    const difficultyLabel = String(opts.difficultyLabel || (difficultyLevel === 'L3' ? 'LV3 高级' : (difficultyLevel === 'L2' ? 'LV2 中级' : 'LV1 初级')));
    const sceneTitle = String(opts.sceneTitle || '自由对话').trim();
    const sceneEn = String(opts.sceneEn || 'Daily Chat').trim();
    const gradeLevel = String(opts.gradeLevel || '').trim();
    const topics = Array.isArray(opts.topics) ? opts.topics : [];
    const history = Array.isArray(opts.history) ? opts.history : [];
    const userText = String(opts.userText || '').trim();
    const isOpening = Boolean(opts.isOpening);
    const diffGuide = difficultyLevel === 'L3'
      ? 'LV3 高级：使用地道丰富词汇与开放式追问，必要时温和点拨更地道的表达升级（如 B2-C1/DSE 5* 水准）'
      : (difficultyLevel === 'L2'
        ? 'LV2 中级：使用日常自然英语连接词与常见地道表达，鼓励扩展原因与例子（B1-B2 水准）'
        : 'LV1 初级：使用简单高频基础词汇与短句，语气温和鼓舞，降低开口门槛（A1-A2 水准）');

    const recentLines = history.slice(-6).map(m => `${m.role === 'user' ? '学生' : 'AI伙伴'}: ${m.text || ''}`).filter(Boolean).join('\n');

    const prompt = [
      `[CHALKBOARD_EVAL] 你是威学 AI 口语练习伙伴（严禁自称 Aria、XiaoYuan 或小猿），当前情景=${sceneTitle} (${sceneEn})，难度=${difficultyLabel}（${diffGuide}），模式=${practiceMode === 'teach' ? '教学引导(含中文点拨)' : '自然自由对话'}${gradeLevel ? '，学段=' + gradeLevel : ''}。`,
      topics.length ? `兴趣偏好=${topics.join('、')}。` : '',
      recentLines ? `最近对话记录：\n${recentLines}` : '',
      isOpening ? `请紧扣情景「${sceneTitle} / ${sceneEn}」与「${difficultyLabel}」水准，用自然亲切的英文开场并提出第1个互动问题。` : `学生刚才说：${userText}`,
      '仅输出单个合法JSON对象（无Markdown反引号）：{"replyEn":"natural English response with a friendly follow-up question","replyZh":"简明中文翻译及口语小提示","tip":"可选：针对学生上一句话的1句柔和表达优化或鼓励","quickReplies":["学生可直接跟读/点击回答的简短英文示例1","示例2","示例3"]}'
    ].filter(Boolean).join('\n');

    return postStructuredWithChatFallback({
      endpoint: '',
      body: { practiceMode, difficultyLevel, difficultyLabel, sceneTitle, sceneEn, gradeLevel, topics, history, userText, isOpening, conversationKey: opts.conversationKey || '', model: opts.model || '' },
      chatPayload: { role: 'homework', prompt, conversationKey: opts.conversationKey || (`spk_daily_${difficultyLevel}_${practiceMode}`), model: opts.model || '' },
      parseFn: (d) => (d && d.replyEn ? { ok: true, ...d } : null),
      timeoutMs: opts.timeoutMs || 32000
    });
  }

  async function evaluateDailyReport(opts = {}) {
    const difficultyLabel = String(opts.difficultyLabel || 'LV1 初级');
    const sceneTitle = String(opts.sceneTitle || '自由对话');
    const sceneEn = String(opts.sceneEn || 'Daily Chat');
    const practiceMode = opts.practiceMode === 'teach' ? '教学引导' : '自由对话';
    const durationSec = Number(opts.durationSec || 0);
    const hasAudio = Boolean(opts.hasAudio);
    const audioSummary = opts.audioSummary && typeof opts.audioSummary === 'object' ? opts.audioSummary : null;
    const stats = opts.factualStats && typeof opts.factualStats === 'object' ? opts.factualStats : null;
    const history = Array.isArray(opts.history) ? opts.history : [];
    const lines = history.map(m => `${m.role === 'user' ? '学生' : 'AI伙伴'}: ${m.text || ''}`).join('\n');
    const statLine = stats
      ? `客观统计：学生有效发言 ${stats.turnsCount || 0} 轮，总英文词数 ${stats.totalWords || 0} 词，不重复词汇 ${stats.wordsUsed || 0} 词，初筛语病 ${stats.grammarErrTotal || 0} 处；${hasAudio ? `已录原声（${audioSummary && audioSummary.wpm ? `语速 ${audioSummary.wpm} 词/分` : '含音频'}）` : '未录原声（文本输入，严禁虚构语音音量、音准或停顿表现）'}。`
      : '';

    const prompt = [
      `[CHALKBOARD_EVAL] 请严格且唯一依据下面【每日随口练】中“学生”的实际作答记录生成客观学习报告（情景=${sceneTitle} / ${sceneEn}，难度=${difficultyLabel}，模式=${practiceMode}，时长=${durationSec}秒）：`,
      statLine,
      lines || '（无对话记录）',
      '评分与分析铁律：',
      '1. 严禁虚高打分或默认给高分！严格按学生真实英文产出质量在 0–100 打分（0英文词判0分，不足6词仅片段上限58分，不足12词上限74分，有语病需如实扣分，仅多轮完整且少错作答可达85+）。',
      '2. 严禁把“AI伙伴”的话算作学生表现；严禁编造学生未说过的英文原句、未用过的词汇或未录得的发音特征。',
      '3. 若需给出 grammarIssues，original 必须一字不差源自上面“学生”原话；若未录原声，pronunciation 请输出 null。',
      '仅输出单个合法JSON对象（无Markdown反引号）：',
      '{"score":72,"levelBadge":"基础达意","fluency":72,"vocabulary":70,"grammar":74,"pronunciation":null,"summary":"严格结合学生真实作答轮数、词数与具体表现的客观总结","highlights":["学生真实说出的原句或实际优点（无则空数组）"],"suggestions":["针对学生实际不足的一条具体改进建议"]}'
    ].filter(Boolean).join('\n');

    return postStructuredWithChatFallback({
      endpoint: '',
      body: { difficultyLabel, sceneTitle, sceneEn, practiceMode, durationSec, history, model: opts.model || '' },
      chatPayload: { role: 'homework', prompt, conversationKey: 'spk_daily_report_' + Date.now(), model: opts.model || '' },
      parseFn: (d) => (d && (d.score !== undefined || d.summary) ? { ok: true, ...d } : null),
      timeoutMs: opts.timeoutMs || 32000
    });
  }

  async function stepSpeakingMock(opts = {}) {
    const examType = String(opts.examType || 'DSE');
    const gradeLevel = 'HKDSE 应考考生';
    const dseCriteria = String(opts.dseCriteria || '').trim();
    const action = String(opts.action || 'next');
    const part = Number(opts.part || 1);
    const questionIndex = Number(opts.questionIndex || 0);
    const history = Array.isArray(opts.history) ? opts.history : [];
    const transcript = String(opts.transcript || '').trim();
    const isIelts = examType.toUpperCase() === 'IELTS';
    const prompt = action === 'report'
      ? (isIelts
          ? `[CHALKBOARD_EVAL] 根据全真雅思模考对话记录输出完整四维Band评分JSON：{"overallBand":6.5,"fluency":{"score":6.5,"comment":"..."},"lexical":{"score":6.5,"comment":"..."},"grammar":{"score":6.0,"comment":"..."},"pronunciation":{"score":6.5,"comment":"..."},"overallSummary":"...","strengths":["..."],"improvements":["..."],"upgradeSample":"..."}`
          : `[CHALKBOARD_EVAL] 根据 HKDSE Paper 4 模考对话记录，将考生视为即将参加真实 HKDSE 公开考试的考生，严格按 HKEAA 官方 0–7 整数等级制输出四维评分JSON（不按体系或年级折算，dseLevel 如 Level 5）：{"dseLevel":"Level 5","overallBand":"Level 5","pronunciation":{"score":5,"comment":"..."},"communication":{"score":5,"comment":"..."},"vocabulary":{"score":5,"comment":"..."},"ideas":{"score":5,"comment":"..."},"overallSummary":"...","strengths":["..."],"improvements":["..."],"upgradeSample":"..."}`)
      : (isIelts
          ? `[CHALKBOARD_EVAL] 雅思认证考官Sam当前位于Part ${part}第${questionIndex + 1}题。${transcript ? '考生作答:' + transcript : ''} 请输出合法JSON：{"examinerText":"...","zhHint":"...","cueCard":null}`
          : `[CHALKBOARD_EVAL] 香港 HKDSE Paper 4 考官Sam当前位于 ${part === 1 ? 'Part A 小组互动' : 'Part B 个人短讲'} 第${questionIndex + 1}轮（面向即将参加 HKDSE 公开考试的考生）。${dseCriteria ? '准绳：' + dseCriteria + '。' : ''}${transcript ? '考生作答:' + transcript : ''} 请输出合法JSON：{"examinerText":"...","zhHint":"...","cueCard":null}`);

    return postStructuredWithChatFallback({
      endpoint: '/api/speaking/mock',
      body: { examType, gradeLevel, dseCriteria, action, part, questionIndex, history, transcript, conversationKey: opts.conversationKey || '', model: opts.model || '' },
      chatPayload: { role: 'homework', prompt, conversationKey: opts.conversationKey || 'spk_mock_turn', model: opts.model || '' },
      parseFn: (d) => (d && (d.examinerText || d.overallBand || d.dseLevel) ? { ok: true, ...d } : null),
      timeoutMs: opts.timeoutMs || 38000
    });
  }

  async function translateSimultaneous(opts = {}) {
    const sourceLang = String(opts.sourceLang || '中文');
    const targetLang = String(opts.targetLang || 'English');
    const text = String(opts.text || '').trim();
    if (!text) return { ok: false };
    const prompt = `[CHALKBOARD_EVAL] 同声传译(${sourceLang} -> ${targetLang})："${text}"。仅输出合法JSON：{"translated":"准确自然的目标语译文"}`;

    return postStructuredWithChatFallback({
      endpoint: '/api/speaking/translate',
      body: { sourceLang, targetLang, text, conversationKey: opts.conversationKey || '', model: opts.model || '' },
      chatPayload: { role: 'homework', prompt, conversationKey: opts.conversationKey || 'spk_trans', model: opts.model || '' },
      parseFn: (d) => (d && d.translated ? { ok: true, ...d } : null),
      timeoutMs: opts.timeoutMs || 24000
    });
  }

  async function analyzeDiagnosis(opts = {}) {
    const imageDataUrl = opts.imageDataUrl || '';
    const imageDataUrls = Array.isArray(opts.imageDataUrls) ? opts.imageDataUrls.filter(Boolean).slice(0, 4) : [];
    const primaryImg = imageDataUrl || imageDataUrls[0] || '';
    const homeworkSummary = String(opts.homeworkSummary || '').trim();
    const pagesCount = Math.max(1, Number(opts.pagesCount || imageDataUrls.length || 1));
    const gradeLevel = String(opts.gradeLevel || '中六').trim();
    const examSystem = String(opts.examSystem || '香港DSE考试体系').trim();
    const studentName = String(opts.studentName || '威小小').trim();
    const subjectHint = String(opts.subjectHint || '自动识别').trim();
    if (!primaryImg && !homeworkSummary) return { ok: false };

    const reqBody = {
      imageDataUrl: primaryImg,
      imageDataUrls: imageDataUrls.length ? imageDataUrls : (primaryImg ? [primaryImg] : []),
      pagesCount,
      gradeLevel,
      examSystem,
      studentName,
      subjectHint,
      homeworkSummary,
      model: opts.model || ''
    };
    const isValidDiagnosis = (d) => (d && (Array.isArray(d.knowledgePoints) || typeof d.score === 'number') ? { ok: true, ...d } : null);
    const timeoutMs = opts.timeoutMs || 55000;
    const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : null;

    // 1. 优先走 SSE 流式诊断通道，实时回传真实思考过程与耗时
    try {
      const baseUrl = getBaseUrl();
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), timeoutMs);
      const resp = await fetch(baseUrl + '/api/diagnosis/analyze/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqBody),
        signal: ctrl.signal
      });
      if (resp.ok && resp.body && typeof resp.body.getReader === 'function') {
        const reader = resp.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';
        let finalDone = null;

        const handleSseBlock = (block) => {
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
          if (eventName === 'status' && onProgress) {
            onProgress({ stage: parsed.stage || 'status', message: parsed.message || '', thoughtText: '', elapsedMs: Number(parsed.elapsedMs) || 0 });
          } else if (eventName === 'thinking' && onProgress) {
            onProgress({ stage: 'thinking', message: '正在深度识图与逐题核验...', thoughtText: parsed.text || '', elapsedMs: Number(parsed.elapsedMs) || 0 });
          } else if (eventName === 'done') {
            finalDone = parsed;
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split(/\r?\n\r?\n/);
          buffer = parts.pop() || '';
          for (const part of parts) {
            if (part.trim()) handleSseBlock(part);
          }
        }
        if (buffer.trim()) handleSseBlock(buffer);
        clearTimeout(tid);

        const checked = isValidDiagnosis(finalDone);
        if (checked) return checked;
      } else {
        clearTimeout(tid);
      }
    } catch (streamErr) {
      // 流式不可用时自动降级到普通 JSON / chat 兜底
    }

    const subjDesc = (!subjectHint || subjectHint === '自动识别')
      ? '请先自动判断照片所属学科（语文/数学/英语/物理/化学/生物/历史/地理等）'
      : `学科参考：${subjectHint}（若照片内容明显属于其他学科，请以照片实际学科为准）`;

    const prompt = [
      `[CHALKBOARD_EVAL] 请作为资深全科（语数英物化生史地）K-12 及 HKDSE 学情诊断首席名师，针对学生【${studentName} / ${examSystem} ${gradeLevel}】提交的 ${pagesCount} 页已作答题目/试卷照片进行全面诊断。${subjDesc}。`,
      homeworkSummary ? `补充作业内容：${homeworkSummary}` : '',
      '要求：1) 准确识别学科(subjectName/subjectTag)、卷面类型(paperType)与逐题作答正误(right/partial/wrong)，每道题标明所属页码 pageIndex（从1开始）；2) 归因维度(errorBreakdown)与五维能力(dimensions)必须贴合该学科真实特点（理科重概念/公式/步骤/计算单位，文科与英语重词汇语法/材料读图/采分术语/逻辑）；3) 给出具体的逐题错步或采分点命中/遗漏对照(stepFindings)。',
      '仅输出单个合法JSON对象（无Markdown反引号）：',
      '{"subjectName":"物理","subjectTag":"物","subjectMode":"stem","paperType":"力学综合练习","score":58,"beatPercent":46,"speechBubble":"继续加油！","heroGreeting":"同学，可以先学习一下薄弱知识点，巩固一下基础哦","upliftSummary":"优先攻克核心薄弱点，预计掌握度可提升至 80 分+","errorBreakdown":[{"key":"concept","label":"概念原理偏差","pct":40,"count":1,"note":"说明具体错因"},{"key":"method","label":"公式/方法漏步","pct":40,"count":1,"note":"说明漏步或方法误用"},{"key":"reading","label":"审题/读图遗漏","pct":20,"count":1,"note":"说明条件遗漏"},{"key":"norm","label":"计算与规范表达","pct":0,"count":0,"note":"书写/单位/术语评价"}],"stepFindings":[{"qLabel":"第2题","pageIndex":1,"status":"wrong","title":"简明错因或亮点标题","detail":"结合学生手写内容的具体分析","hitPoints":["已写对/已踩中要点"],"missPoints":["遗漏步骤或缺失采分关键词"]}],"typeStats":[{"label":"选择题","total":4,"correct":3},{"label":"解答题","total":2,"correct":1}],"dimensions":[{"label":"概念理解","val":55},{"label":"模型应用","val":52},{"label":"推导步骤","val":60},{"label":"审题读图","val":48},{"label":"计算规范","val":70}],"knowledgePoints":[{"id":"kp_1","name":"核心知识点名称","tags":["难点"],"mastery":25,"delta":0,"status":"weak","statusLabel":"高频易错","errorReason":"错因说明"}],"homeworkQuestions":[{"index":1,"pageIndex":1,"qType":"选择题","stem":"题干","studentAnswer":"学生答案","correctAnswer":"正确答案","isCorrect":false,"scoreStatus":"wrong","concept":"核心概念","steps":["步骤1","步骤2"]}]}'
    ].filter(Boolean).join('\n');

    return postStructuredWithChatFallback({
      endpoint: '/api/diagnosis/analyze',
      body: reqBody,
      chatPayload: {
        role: 'homework',
        prompt,
        imageDataUrl: primaryImg || undefined,
        conversationKey: 'diag_an_' + Date.now(),
        model: opts.model || ''
      },
      parseFn: isValidDiagnosis,
      timeoutMs
    });
  }

  async function generateDiagnosisPractice(opts = {}) {
    const knowledgePoint = String(opts.knowledgePoint || '核心知识点').trim();
    const subjectName = String(opts.subjectName || '数学').trim();
    const gradeLevel = String(opts.gradeLevel || '中六').trim();
    const examSystem = String(opts.examSystem || '香港DSE考试体系').trim();
    const mode = opts.mode === 'boost' ? 'boost' : 'weak';
    const count = Math.max(2, Math.min(5, Number(opts.count || 3)));
    const prompt = [
      `[CHALKBOARD_EVAL] 请作为资深【${subjectName}】命题名师，针对知识点【${knowledgePoint}】（${examSystem} ${gradeLevel}，模式=${mode}），命制 ${count} 道含 A/B/C 三选项的高质量${subjectName}巩固选择题及分步解析（英语题干与选项用英文，解析用中文；文史地生可附简短材料背景）。`,
      '仅输出单个合法JSON对象（无Markdown反引号）：',
      '{"practiceTitle":"举一反三练习","questions":[{"id":"ai_q1","type":"选择题","stem":"题干","options":[{"key":"A","text":"选项A"},{"key":"B","text":"选项B"},{"key":"C","text":"选项C"}],"answer":"C","explanation":"解析","knowledgePoint":"' + knowledgePoint + '"}]}'
    ].join('\n');

    return postStructuredWithChatFallback({
      endpoint: '/api/diagnosis/practice',
      body: { knowledgePoint, subjectName, gradeLevel, examSystem, mode, count, model: opts.model || '' },
      chatPayload: { role: 'homework', prompt, conversationKey: 'diag_prac_' + Date.now(), model: opts.model || '' },
      parseFn: (d) => (d && Array.isArray(d.questions) && d.questions.length ? { ok: true, ...d } : null),
      timeoutMs: opts.timeoutMs || 36000
    });
  }

  async function callDseSpeaking(opts = {}) {
    const action = String(opts.action || '').trim();
    if (!action) return { ok: false, offline: false };
    const baseUrl = getBaseUrl();
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), opts.timeoutMs || 38000);
    try {
      const resp = await fetch(baseUrl + '/api/dse/speaking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          gradeLevel: 'HKDSE 应考考生',
          topic: opts.topic || '',
          paper: opts.paper || null,
          groupStyle: opts.groupStyle || 'balanced',
          prepNotes: opts.prepNotes || '',
          turnHistory: Array.isArray(opts.turnHistory) ? opts.turnHistory : [],
          coveredBullets: Array.isArray(opts.coveredBullets) ? opts.coveredBullets : [],
          studentTurn: opts.studentTurn || '',
          remainingSec: opts.remainingSec != null ? Number(opts.remainingSec) : null,
          passTurn: Boolean(opts.passTurn),
          targetPeer: opts.targetPeer || null,
          partAAssessment: opts.partAAssessment || null,
          tierCandidates: Array.isArray(opts.tierCandidates) ? opts.tierCandidates : [],
          question: opts.question || null,
          partBQuestion: opts.partBQuestion || null,
          partBTranscript: opts.partBTranscript || '',
          partBDurationSec: Number(opts.partBDurationSec || 45),
          durationSec: Number(opts.durationSec || 45),
          conversationKey: opts.conversationKey || '',
          model: opts.model || ''
        }),
        signal: ctrl.signal
      });
      clearTimeout(tid);
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.ok) return { ...data, aiLive: true };
      }
      return { ok: false, aiLive: false, offline: false };
    } catch (e) {
      clearTimeout(tid);
      return { ok: false, aiLive: false, offline: true, error: e.message || 'Bridge unreachable' };
    }
  }


  async function callDseListening(opts = {}) {
    const action = String(opts.action || '').trim();
    if (!action) return { ok: false, offline: false };
    const baseUrl = getBaseUrl();
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), opts.timeoutMs || 42000);
    try {
      const resp = await fetch(baseUrl + '/api/dse/listening', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...opts, action }),
        signal: ctrl.signal
      });
      clearTimeout(tid);
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.ok) return { ...data, aiLive: true };
      }
      return { ok: false, aiLive: false, offline: false };
    } catch (e) {
      clearTimeout(tid);
      return { ok: false, aiLive: false, offline: true, error: e.message || 'Bridge unreachable' };
    }
  }


  global.AiBridge = Object.assign(global.AiBridge || {}, {
    evaluateSpeakingTopic,
    chatSpeakingAria,
    evaluateDailyReport,
    stepSpeakingMock,
    translateSimultaneous,
    analyzeDiagnosis,
    generateDiagnosisPractice,
    callDseSpeaking,
    callDseListening
  });
})(window);
