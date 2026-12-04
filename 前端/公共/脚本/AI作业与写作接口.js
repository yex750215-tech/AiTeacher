/**
 * 威学100 作业批改与写作 AI 接口封装 (前端/公共/脚本/AI作业与写作接口.js)
 */
(function (global) {
  'use strict';
  const getBaseUrl = () => (global.AiBridge && typeof global.AiBridge.getBaseUrl === 'function' ? global.AiBridge.getBaseUrl() : 'http://127.0.0.1:8766');

  function extractJsonFromReply(rawText) {
    const cleaned = String(rawText || '')
      .replace(/<think>[\s\S]*?<\/think>/gi, '')
      .replace(/^```(?:json)?/i, '')
      .replace(/```$/i, '')
      .trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch (e) {
      return null;
    }
  }

  function parseVisionHomeworkJson(rawText) {
    const data = extractJsonFromReply(rawText);
    if (data && Array.isArray(data.questions) && data.questions.length) {
      return {
        ok: true,
        title: data.title || '作业批改 · AI智能识题',
        questions: data.questions.slice(0, 12)
      };
    }
    return null;
  }

  async function postStructuredWithChatFallback({ endpoint, body, chatPayload, parseFn, timeoutMs = 35000 }) {
    const baseUrl = getBaseUrl();
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), timeoutMs);

    if (endpoint) {
      try {
        const resp = await fetch(baseUrl + endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body || {}),
          signal: ctrl.signal
        });
        let data = null;
        try { data = await resp.json(); } catch (e) {}
        if (resp.ok && data) {
          const checked = parseFn ? parseFn(data) : (data.ok ? data : null);
          if (checked) {
            clearTimeout(tid);
            return checked;
          }
          if (data.authRequired) {
            clearTimeout(tid);
            return { ok: false, authRequired: true, error: data.error || 'Authentication required' };
          }
        } else if (data && data.authRequired) {
          clearTimeout(tid);
          return { ok: false, authRequired: true, error: data.error || 'Authentication required' };
        }
      } catch (e) {
        if (ctrl.signal.aborted) {
          clearTimeout(tid);
          return { ok: false, offline: true };
        }
      }
    }

    // 兼容已运行中或未升级专属路由的 8766 /api/chat 进程
    try {
      const respChat = await fetch(baseUrl + '/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(chatPayload),
        signal: ctrl.signal
      });
      clearTimeout(tid);
      if (respChat.ok) {
        const chatData = await respChat.json();
        const obj = extractJsonFromReply(chatData && (chatData.rawReply || chatData.reply));
        if (obj) {
          const merged = {
            ok: true,
            thoughtText: (chatData && chatData.thought) || '',
            elapsedMs: (chatData && chatData.elapsedMs) || 0,
            modelId: (chatData && chatData.modelId) || '',
            engine: (chatData && chatData.engine) || '',
            ...obj
          };
          const checked = parseFn ? parseFn(merged) : merged;
          if (checked) return checked;
        }
      }
      return { ok: false };
    } catch (e) {
      clearTimeout(tid);
      return { ok: false, offline: true };
    }
  }

  async function recognizeHomework(opts = {}) {
    const imageDataUrl = opts.imageDataUrl || '';
    const boxesHint = Array.isArray(opts.boxesHint) ? opts.boxesHint : [];
    if (!imageDataUrl) return { ok: false };

    const hintText = boxesHint.length ? `\n参考框位置(归一化0~1，仅供参考，请以整题完整文字区域为准)：${JSON.stringify(boxesHint)}` : '';
    const visionPrompt =
      '请仔细看这张作业图片，找出里面的每一道完整题目（若一道大题包含多行题干及 (a)(b)(c)/(1)(2)(3) 小问，必须合并为同一道题并用 box 完整包住全部题干与所有小问，绝不只框单行），按从上到下顺序列出所有题目，逐题识别学生作答与结果、核对是否正确、给出正确答案与解析，并给出每道题的归一化位置框box(0~1的x,y,w,h)及结合该题学科和错因生成的2个学生口语化快捷追问(suggestedQuestions)。' +
      hintText +
      '\n严禁输出Markdown代码块反引号或解释文字，纯文本直接以左大括号{开头输出合法JSON：' +
      '{"title":"作业批改 · AI智能识题","questions":[{"index":1,"box":{"x":0.2,"y":0.2,"w":0.4,"h":0.1},"studentAnswer":"7 + 9 = 15","correctAnswer":"7 + 9 = 16","isCorrect":false,"operationType":"进行加法运算","explanation":"可以用凑十法：把7拆成1和6，先算9+1=10，再算10+6=16。","knowledgeName":"20以内进位加法","suggestedQuestions":["为什么 7 + 9 等于 16 不是 15 呀？","凑十法先凑哪个数更方便？"]}]}';

    return postStructuredWithChatFallback({
      endpoint: '/api/homework/recognize',
      body: { imageDataUrl, boxesHint, model: opts.model || '' },
      chatPayload: {
        role: 'homework',
        prompt: visionPrompt,
        imageDataUrl,
        conversationKey: 'hw_ocr_' + Date.now(),
        model: opts.model || ''
      },
      parseFn: (d) => (d && Array.isArray(d.questions) && d.questions.length ? { ok: true, ocrFallback: Boolean(d.ocrFallback), authRequired: Boolean(d.authRequired), title: d.title || '作业批改 · AI智能识题', questions: d.questions.slice(0, 12) } : null),
      timeoutMs: opts.timeoutMs || 28000
    });
  }

  async function suggestHomeworkQuestions(opts = {}) {
    const q = opts.question || {};
    const prompt = [
      `[CHALKBOARD_EVAL] 根据题目内容与学生作答，以学生口吻生成2个最贴合学科和具体疑难点的快捷追问（不超22字/句，禁止通用模板）。`,
      `题目：${q.label || ''}`,
      q.studentAnswer ? `学生作答：${q.studentAnswer}` : '',
      q.correctAnswer ? `正确答案：${q.correctAnswer}` : '',
      q.analysis ? `解析：${q.analysis}` : '',
      '仅输出合法JSON：{"suggestedQuestions":["问题1？","问题2？"]}'
    ].filter(Boolean).join('\n');

    return postStructuredWithChatFallback({
      endpoint: '/api/homework/suggest-questions',
      body: {
        question: q,
        studyContext: opts.studyContext || null,
        conversationKey: opts.conversationKey || '',
        model: opts.model || ''
      },
      chatPayload: {
        role: 'homework',
        prompt,
        studyContext: opts.studyContext || null,
        conversationKey: opts.conversationKey || `hw_suggest_${q.id || Date.now()}`,
        model: opts.model || ''
      },
      parseFn: (d) => (d && Array.isArray(d.suggestedQuestions) && d.suggestedQuestions.length ? { ok: true, suggestedQuestions: d.suggestedQuestions.slice(0, 2) } : null),
      timeoutMs: opts.timeoutMs || 20000
    });
  }

  async function analyzeEssay(opts = {}) {
    const imageDataUrls = Array.isArray(opts.imageDataUrls)
      ? opts.imageDataUrls.filter(Boolean).slice(0, 4)
      : [];
    const imageDataUrl = opts.imageDataUrl || imageDataUrls[0] || '';
    const essayText = String(opts.essayText || '').trim();
    const essayPrompt = String(opts.essayPrompt || '').trim();
    const subject = opts.subject === 'english' ? 'english' : 'chinese';
    const gradeLevel = String(opts.gradeLevel || '中四');
    const rubricSummary = String(opts.rubricSummary || '').trim();
    const rubricPrompt = String(opts.rubricPrompt || '').trim();
    const rubricScoreSchemaHint = String(opts.rubricScoreSchemaHint || '').trim();
    const criteriaBullets = Array.isArray(opts.criteriaBullets) ? opts.criteriaBullets : [];
    const radarDims = Array.isArray(opts.radarDims) && opts.radarDims.length
      ? opts.radarDims.map(x => String(x))
      : ['内容', '表达', '结构', '标点字体', '错别字'];
    const scaleLabel = String(opts.scaleLabel || '').trim();
    if (!imageDataUrl && !essayText) return { ok: false };

    const subjectHint = subject === 'english' ? '英文作文' : '中文作文';
    const pageCount = Math.max(1, imageDataUrls.length || (imageDataUrl ? 1 : 0));
    const hasHandwritingImage = Boolean(imageDataUrl || imageDataUrls.length);
    const radarJsonHint = JSON.stringify(
      radarDims.slice(0, 5).map(name => ({
        name,
        grade: 'C',
        score: 0,
        warn: false
      }))
    );
    const rubricJsonHint = rubricScoreSchemaHint
      ? ',' + rubricScoreSchemaHint
      : (subject === 'english'
          ? ',"isOffTopic":false,"isBlank":false,"isCopyOnly":false,"missingFormat":false,"hasChinglish":false,"hasRegisterMismatch":false,"hasFormulaicLinkers":false,"hasPromptLifting":false,"rubricScores":{"content":{"score":0,"note":"对应维度整数得分及原文依据"},"language":{"score":0,"note":"对应维度整数得分及原文依据"},"organisation":{"score":0,"note":"对应维度整数得分及原文依据"}},"oneStrength":"基于原文的一条具体优点（若无留空）","nextStepGoal":"基于本篇短板的一条具体提分目标"'
          : ',"isOffTopic":false,"isBlank":false,"isCopyOnly":false,"missingFormat":false,"hasNameViolation":false,"hasRedundancy":false,"hasCantoneseColloquial":false,"hasSloganEnding":false,"hasOutOfBounds":false,"rubricScores":{"content":{"band":"中中","score":0,"note":"内容九品定档及原文依据"},"expression":{"band":"中中","score":0,"note":"表达九品定档及原文依据"},"structure":{"band":"中中","score":0,"note":"结构九品定档及原文依据"},"mechanics":{"score":0,"note":"标点(4)+卷面(3)依据"},"typos":{"score":0,"note":"错别字实检数量扣分依据"}},"oneStrength":"基于原文的一条具体优点（若无留空）","nextStepGoal":"基于本篇短板的一条具体提分目标"');
    const genreAuditPrefix = subject === 'chinese'
      ? ',"detectedGenre":"narrative|descriptive|argumentative|practical","promptAudit":"若有指定题目/题眼则逐眼核对切题覆盖情况，无题干则留空"'
      : ',"detectedGenre":"argumentative|article|story|formal_letter|proposal_report|speech|informal_letter_email|guided_short","promptAudit":"若有指定题目/要求则逐点核查 Task Fulfilment 覆盖情况，无题干则留空"';
    const typoItemSchema = subject === 'english'
      ? '{"pageIdx":0,"wrong":"fullText中真实存在的错误原文","fix":"正确订正","category":"grammar|spelling|collocation|punctuation|register","severity":"major|minor","reason":"具体错因","box":{"x":0.4,"y":0.3,"w":0.06,"h":0.05}}'
      : '{"pageIdx":0,"wrong":"fullText中真实存在的错误原文","fix":"正确订正","reason":"具体错因","box":{"x":0.4,"y":0.3,"w":0.06,"h":0.05}}';
    const prompt = [
      `[CHALKBOARD_EVAL] 请作为严谨的香港考评局（HKDSE / TSA）及中小学${subjectHint}评卷考官，逐页仔细识别并批改学生提交的全部${pageCount > 1 ? ` ${pageCount} 页` : ''}作文图片${essayText ? '（与正文）' : ''}，严格依据学段【${gradeLevel}】考场评分标准给出实事求是的结构化批改报告。`,
      essayPrompt ? `【学生本次指定作文题目/要求（必须逐字拆解题眼核查是否切题！）】：${essayPrompt}` : '',
      !hasHandwritingImage ? '【输入说明】本次仅提供纯文本未附手写卷面照片，切勿编造“字迹工整/潦草”等卷面视觉评价。' : '',
      rubricPrompt || (rubricSummary ? `学段核心标准：${rubricSummary}` : ''),
      !rubricPrompt && criteriaBullets.length ? `评分细则：\n- ${criteriaBullets.join('\n- ')}` : '',
      scaleLabel ? `等级制参考：${scaleLabel}` : '',
      essayText ? `参考正文：\n${essayText}` : '',
      '【六大模块 100% 实证与「先查错、再定档、后给分」铁律（严禁胡编乱造，严禁评分偏高）】：',
      '1) fullText（先忠实转录）：逐字转录学生实际写下的全部文字（保留学生原本的错别字、拼写错误、语病、标点与分段），绝不擅自改正或续写！空白或无法辨认文字须如实置 isBlank: true、fullText: ""。',
      '2) 先查错与短板（typos & defects）：在打分之前先找出 fullText 中全部真实错别字/语法硬伤（wrong 必须是 fullText 精确子串且 wrong !== fix；中文规范简/繁体皆不扣分、粤语口语入文设 hasCantoneseColloquial=true 不混算错字；英文规范英式/美式拼写皆不扣分，须标明 category 与 severity 并排查 Chinglish/语域错配/公式化衔接/照搬题干），并列出真实失分短板（defects）。',
      '3) 后定档打分（rubricScores）：看清上述全部错处与短板后，严格按本学段考场真实宽紧度逐维打分（中文中一–中六三大核心维按九品制先定 band 再落离散分；英文中四–中六严格对照 0–7 逐分精细锚点），宁严勿松、严防偏高；内容偏低时不得给语言/表达/结构倒挂高分！',
      '4) highlights（本文亮点）：每条 quote 必须是 fullText 一字不差原文引用；若空白/离题/抄题或偏弱确无亮点须返回 []，严禁硬夸或捏造！',
      '5) structureAnalysis（审题立意与篇章剖析）：3 张卡片须严格紧扣本篇实际题眼覆盖、真实段落推进、实际字/词数与短板分析，问题维度标 warn: true。',
      '6) expressionUpgrades（表达升格示范）：每条 original 必须是 fullText 真实存在的待提升原句，upgraded 基于原意升格；严禁编造学生未写原句！',
      '7) sentences（分句点评）：每条 original 必须是 fullText 真实原句（多页标 pageIdx）；仅无硬伤且出色才标 "good"，含错或待改一律标 "improve"；篇幅足够输出 6–10 句，短文按真实句数输出。',
      '8) overallSections、suggestions、accumulations：全部紧扣本篇实际作答与短板，严禁脱离原作套用模板！',
      '必须严格按以下字段顺序仅输出单个合法JSON对象（禁止Markdown代码块和多余文字）：',
      '{"title":"作文题目（若未写则据原文概括，空白卷填未命名）","gradeLabel":"' + gradeLevel + '","wordCount":0,"fullText":"忠实转录的学生实际作答全文"' + genreAuditPrefix + ',"typos":[' + typoItemSchema + '],"defects":["按原文实证列出的真实失分短板（如偏题/细节单薄/略冗/粤语口语/Chinglish/语域错配/套路衔接/语法硬伤等）"]' + rubricJsonHint + ',"levelBadge":"按真实得分定位","radar":' + radarJsonHint + ',"overallReview":"严格基于学生实际作答的总体评价（禁止Markdown符号）","overallSections":[{"tag":"定档综述","tone":"blue","text":"汇报实际字/词数、总分、等级与各维实得"},{"tag":"亮点剖析","tone":"green","text":"结合原文实证剖析优点（若无明显亮点如实说明）"},{"tag":"失分诊断","tone":"amber","text":"指出实际错处、语法/字词/结构/篇幅短板"},{"tag":"升格路径","tone":"indigo","text":"紧扣本篇短板的最优先改进步骤"}],"highlights":[{"dimTag":"维度标签","title":"亮点标题","quote":"fullText中一字不差的原文引用","detail":"结合该原句具体点评"}],"structureAnalysis":[{"tag":"审题与内容","title":"结合本篇的切题与内容剖析","status":"实事求是状态词","warn":false,"detail":"基于本篇实际内容的分析"},{"tag":"篇章脉络","title":"结合本篇的段落结构剖析","status":"实事求是状态词","warn":false,"detail":"基于本篇实际段落推进的分析"},{"tag":"语言与规范","title":"结合本篇的表达与规范剖析","status":"实事求是状态词","warn":false,"detail":"基于本篇实际语言与错误的分析"}],"expressionUpgrades":[{"tag":"升格技巧标签","original":"fullText中一字不差的真实原句","upgraded":"基于原意升格后的表达","tip":"针对该句的修改点拨"}],"suggestions":[{"priority":"优先修正","title":"针对本篇短板的建议标题","detail":"具体到本篇错误与修改方法"}],"accumulations":[{"expr":"直接可用于升级本篇主题的词句","note":"如何替换或用在本文对应段落"}],"sentences":[{"id":1,"pageIdx":0,"type":"improve","original":"fullText中真实存在的原句","lineRect":{"x":0.12,"y":0.22,"w":0.76,"h":0.07},"tag":"切合该句的点评标签","suggestion":"针对该句的具体修改建议","polished":"基于原句原意的润色句"}]}'
    ].filter(Boolean).join('\n');

    return postStructuredWithChatFallback({
      endpoint: '/api/essay/analyze',
      body: {
        imageDataUrl,
        imageDataUrls,
        essayText,
        essayPrompt,
        subject,
        gradeLevel,
        rubricSummary,
        rubricPrompt,
        rubricScoreSchemaHint,
        criteriaBullets,
        radarDims,
        scaleLabel,
        model: opts.model || ''
      },
      chatPayload: {
        role: 'essay_analyze',
        prompt,
        imageDataUrl: imageDataUrl || undefined,
        imageDataUrls: imageDataUrls.length ? imageDataUrls : undefined,
        conversationKey: 'essay_an_' + Date.now(),
        model: opts.model || ''
      },
      parseFn: (d) => (d && (d.isBlank || d.fullText || d.rubricScores || Array.isArray(d.sentences)) ? { ok: true, ...d } : null),
      timeoutMs: opts.timeoutMs || 55000
    });
  }

  async function polishEssay(opts = {}) {
    const title = String(opts.title || '我的作文').trim();
    const essayText = String(opts.essayText || '').trim();
    const subject = opts.subject === 'english' ? 'english' : 'chinese';
    const style = String(opts.style || '考场升格').trim();
    if (!essayText) return { ok: false };

    const subjectHint = subject === 'english' ? '英文作文' : '中文作文';
    const prompt = [
      `[CHALKBOARD_EVAL] 请按【${style}】标准忠实润色下面这篇${subjectHint}：严格保留学生原文的核心立意、真实事件/论点与人称视角（严禁篡改主题或编造与原文无关的新情节），纠正原作错别字/语法错误并升级词句与衔接，给出 3 处不同段落的关键润色点解析。`,
      `题目：${title}`,
      `原文：\n${essayText}`,
      '注意：highlights 数组须包含 3 个不同句段的润色点，每个 snippet 必须是 polishedText 中完全一字不差的连续子串（1~2句话，勿整篇复制）。只输出一个合法JSON对象（无Markdown反引号）：',
      '{"title":"' + title + '","polishedText":"润色后完整正文（段落用换行隔开）","highlights":[{"id":1,"title":"润色点1：开头点题与词汇升级","snippet":"polishedText里完全一致的一段句子","reason":"说明如何针对学生原句修正并提升表达（40~110字）"},{"id":2,"title":"润色点2：中段细节与句式升格","snippet":"...","reason":"..."},{"id":3,"title":"润色点3：结尾呼应与点睛升华","snippet":"...","reason":"..."}]}'
    ].join('\n');

    return postStructuredWithChatFallback({
      endpoint: '/api/essay/polish',
      body: { title, essayText, subject, style, model: opts.model || '' },
      chatPayload: {
        role: 'homework',
        prompt,
        conversationKey: 'essay_pol_' + Date.now(),
        model: opts.model || ''
      },
      parseFn: (d) => (d && d.polishedText ? { ok: true, ...d } : null),
      timeoutMs: opts.timeoutMs || 38000
    });
  }


  global.AiBridge = Object.assign(global.AiBridge || {}, {
    _extractJsonFromReply: extractJsonFromReply,
    _postStructuredWithChatFallback: postStructuredWithChatFallback,
    recognizeHomework,
    suggestHomeworkQuestions,
    analyzeEssay,
    polishEssay
  });
})(window);
