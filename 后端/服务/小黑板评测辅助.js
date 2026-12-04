'use strict';

const { sanitizeSpeechText } = require('./深度引擎客户端');
const {
  resolveCurrentGradeContext,
  getTierPolicy,
  getQuotasForGradeAndDifficulty,
  getEffectiveQuotas,
  resolveFinalDifficulty,
  formatGradeDifficultySegmentGuide,
  inferSceneType,
  getSceneInstruction
} = require('./教学年级策略');

function buildContextualPrompt(parsed) {
  const customPrompt = String(parsed.prompt || '').trim();
  const userText = String(parsed.text || '').trim();
  const studyContext = parsed.studyContext && typeof parsed.studyContext === 'object' ? parsed.studyContext : null;
  const turnDirective = String(parsed.turnDirective || '').trim();

  if (customPrompt && !parsed.question && !studyContext && !turnDirective) {
    return customPrompt;
  }

  const role = parsed.role || (parsed.question ? 'homework' : 'bunny');
  const q = parsed.question && typeof parsed.question === 'object' ? parsed.question : null;
  const parts = [];

  if (studyContext && studyContext.grade) {
    if (role === 'elf') {
      const maxGrade = studyContext.maxAllowedGrade || studyContext.grade;
      const rangeText = studyContext.allowedRangeText || `小一至${maxGrade}`;
      parts.push(`【学生当前学段】当前年级：${studyContext.grade}（可问${rangeText}，学段内封顶）`);
    } else {
      const gradeCtx = resolveCurrentGradeContext(studyContext);
      const policy = getTierPolicy(gradeCtx.tierKey);
      parts.push(`【学生当前年级（只看当前年级）】${gradeCtx.grade}（${policy.tierLabel}）`);
      parts.push(`【年级风格要求】${policy.persona} ${policy.methodBoundary}`);
    }
  }
  if (turnDirective) {
    parts.push(`【本轮边界指引】${turnDirective}`);
  }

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
    const recent = parsed.history.slice(-4).map((h) => {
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

function stripUserFacingExamBrand(raw) {
  return String(raw || '')
    .replace(/(?:香港\s*)?(?:HK\s*)?DSE/gi, '')
    .replace(/^[·:：\-\s]+|[·:：\-\s]+$/g, '')
    .replace(/·\s*·/g, '·')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function formatStudyContextBlock(gradeCtx, policy, q) {
  const parts = [`当前年级：${gradeCtx.grade}（${policy.tierLabel}，只看当前年级）`];
  const subject = sanitizeSpeechText((q && q.subject) || gradeCtx.subject || '');
  const qType = sanitizeSpeechText((q && q.questionType) || '');
  if (subject || qType) {
    parts.push([subject, qType].filter(Boolean).join(' · '));
  }
  return `【学生当前年级与学科】${parts.join(' | ')}`;
}

function formatHistoryContextBlock(history, boardSummary, turnCount) {
  const lines = [];
  const summary = sanitizeSpeechText(boardSummary || '').slice(0, 260);
  if (summary) {
    lines.push(`【黑板已有板书摘要】${summary}`);
  }
  const list = Array.isArray(history) ? history.slice(-6) : [];
  if (list.length) {
    const formatted = list.map((item) => {
      if (!item || !item.text) return '';
      const who = item.role === 'student' ? '学生' : '老师';
      return `${who}：${sanitizeSpeechText(item.text).slice(0, 120)}`;
    }).filter(Boolean);
    if (formatted.length) {
      lines.push(`【最近对话记忆（当前第 ${Number(turnCount) || list.length} 轮）】\n${formatted.join('\n')}`);
    }
  } else if (Number(turnCount) > 0) {
    lines.push(`【当前对话轮次】第 ${Number(turnCount)} 轮`);
  }
  return lines.join('\n');
}

function buildChalkboardEvalPrompt(parsed) {
  const mode = parsed.mode || 'v1_answer';
  const isFastMode = mode === 'fast_explain' || mode === 'fast_followup' || mode === 'fast_continue';
  const isCompanionMode = mode === 'handraise' || mode === 'handraise_open' || mode === 'circle_ask';
  const q = parsed.question && typeof parsed.question === 'object' ? parsed.question : {};
  const studentReply = String(parsed.studentReply || '').trim();
  const hr = q.handRaiseBoard || {};
  const hasQuestionImage = Boolean(parsed.circledRegion && parsed.circledRegion.cropDataUrl);
  const imageInstruction = hasQuestionImage
    ? '【题目截图识别要求】已附带学生实拍/圈选的题目图片，请务必先仔细识读图片中的完整文字、算式、图形条件及学生手写作答，再紧扣图中真实内容进行判断与讲解。'
    : '';

  const gradeCtx = resolveCurrentGradeContext(parsed.studyContext);
  const policy = getTierPolicy(gradeCtx.tierKey);
  const pace = parsed.paceState && typeof parsed.paceState === 'object' ? parsed.paceState : {};
  const quotas = getEffectiveQuotas(gradeCtx, q, {
    studentReply,
    hasQuestionImage,
    knownDifficulty: pace.difficulty || ''
  });
  const sceneType = inferSceneType(parsed);
  const sceneDesc = getSceneInstruction(sceneType, q, isFastMode);
  const quizzesAsked = Math.max(0, Number(pace.quizzesAsked) || 0);
  const effectiveQuizBudget = Math.max(1, Math.min(quotas.quizBudget, Number(pace.quizBudget) || quotas.quizBudget));
  const remainingQuiz = Math.max(0, effectiveQuizBudget - quizzesAsked);
  const wrongStreak = Math.max(0, Number(pace.wrongStreak) || 0);

  const studyBlock = formatStudyContextBlock(gradeCtx, policy, q);
  const memoryBlock = formatHistoryContextBlock(parsed.history, parsed.boardSummary, parsed.turnCount);

  if (isFastMode) {
    let fastTaskDesc = `你现在处于【极速讲解模式】，面对【${gradeCtx.grade} · ${policy.tierLabel}】学生！老师绝不主动互动或反问，严禁留“?”占位！请严格按该年级模板一次把解题方法、2~4 步完整关键推导与最终正确答案讲清写透：${policy.fastTemplate}`;
    if (mode === 'fast_followup') {
      fastTaskDesc = `【${gradeCtx.grade}】学生在【极速讲解模式】下主动追问：“${studentReply}”。请贴合该年级口吻（${policy.persona}），用最直白精准的 1~2 句话直接把疑问答透，并在黑板补充 1~2 条核心推导与结论，严禁向学生反问或弹选择题。`;
    } else if (mode === 'fast_continue') {
      fastTaskDesc = `【${gradeCtx.grade}】学生刚才在【深度讲解模式】已经学过黑板前序步骤（见【黑板已有板书摘要】与【最近对话记忆】），现在切换成【极速讲解】希望直接看完剩余推导与最终答案！请绝对不要重复前面已写步骤，只增量输出【剩余推导步骤】到【最终正确答案（✓）】的 2~3 条紧凑板书，严禁反问或留“?”。`;
    }

    return [
      `【模式】${mode}`,
      `【题目】${q.label || '当前题目'}`,
      studyBlock,
      sceneDesc,
      `【本年级人设与方法边界】${policy.persona} ${policy.methodBoundary}`,
      imageInstruction,
      q.studentAnswer ? `【学生作答】${q.studentAnswer}` : '',
      q.correctAnswer ? `【正确答案】${q.correctAnswer}` : '',
      q.analysis ? `【参考解析】${q.analysis}` : '',
      memoryBlock,
      studentReply ? `【学生追问】${studentReply}` : '',
      `【极速直讲要求】${fastTaskDesc}`,
      `【板书原则】在“${mode === 'fast_continue' ? '极速续讲结论' : '极速解题步骤'}”标题下必须写出具体推导过程并给出最终答案（✓），严禁标题下留空、严禁输出 question 类型步骤、严禁留“?”占位；仅在关键处精用 1~2 处粉笔标注（{{squiggle:...}} / {{circle:...}} / {{box:...}} / {{double:...}}）。`,
      `【严格输出格式】只输出一个合法JSON对象：{"questionType":"大类题型 · 细分考点","stage":"mastered","isSolved":false,"speechReply":"简洁直白的完整讲题口语（无Markdown，结尾陈述句绝不反问）","isCorrectOrHelpful":true,"chalkSteps":[{"type":"heading","text":"${mode === 'fast_continue' ? '极速续讲结论' : '极速解题步骤'}"},{"type":"bullet","stepNum":1,"text":"第一步方法与条件拆解"},{"type":"bullet","stepNum":2,"text":"第二步核心推导或算式"},{"type":"bulletCheck","text":"最终正确答案与关键结论 ✓"}],"quickFollowUps":["贴合${gradeCtx.grade}的快捷追问1","贴合${gradeCtx.grade}的快捷追问2"],"followUpQuestion":"","questionOptions":[]}`
    ].filter(Boolean).join('\n');
  }

  // 伴学小黑板 / 圈问（公共复用四阶年级策略，保持紧凑单段）
  if (isCompanionMode) {
    let compTask = '';
    if (mode === 'handraise_open') {
      compTask = `【${gradeCtx.grade}】学生在伴学状态下点击“举手”打开小黑板求助。请严格按【${policy.tierLabel}】风格与方法边界，在小黑板写下简洁清晰的切入引导（不提前剧透最终答案），并在最后用 1 个贴合该年级认知层级的小问题引导思考（stage:"diagnose", isSolved:false）。`;
    } else if (mode === 'circle_ask') {
      const regionHint = parsed.circledRegion && parsed.circledRegion.hintLabel ? `（圈选区域：${parsed.circledRegion.hintLabel}）` : '';
      compTask = `【${gradeCtx.grade}】学生在伴学状态下通过“圈问”圈出了题目部位${regionHint}，并提问：“${studentReply || '这里不太明白'}”。请严格按【${policy.tierLabel}】风格，先直接针对圈选处给予清晰点拨并在小黑板写下精炼思路，最后视是否已解决决定追问 1 个贴合该年级的小问题或直接 stage:"mastered", isSolved:true 收口。`;
    } else {
      const curAsk = parsed.currentPrompt || hr.promptQuestion || '刚才那一步怎么思考？';
      compTask = `【${gradeCtx.grade}】学生在伴学小黑板针对“${curAsk}”回复：“${studentReply}”。请按【${policy.tierLabel}】风格精准回应并在小黑板增量推进；若已答对关键结论或完全明白，立即设 stage:"mastered", isSolved:true 收口，不啰嗦追问。`;
    }

    return [
      `【模式】${mode}`,
      `【题目】${q.label || '当前题目'}`,
      studyBlock,
      sceneDesc,
      `【本年级人设与方法边界】${policy.persona} ${policy.methodBoundary}`,
      `【本年级提问要求】考查目标：${policy.quizSpec.bloomLevel}；问句风格：${policy.quizSpec.questionTone}；黑名单：${policy.quizSpec.blacklist}`,
      imageInstruction,
      q.studentAnswer ? `【学生作答】${q.studentAnswer}` : '',
      q.correctAnswer ? `【正确答案】${q.correctAnswer}` : '',
      q.analysis ? `【参考解析】${q.analysis}` : '',
      memoryBlock,
      studentReply ? `【学生刚说的内容】${studentReply}` : '',
      `【伴学小黑板教学要求】${compTask}`,
      '【板书标注原则】清爽干净、精选 1~2 处标注（{{squiggle:...}} / {{circle:...}} / {{box:...}} / {{double:...}}）。',
      '【严格输出格式】只输出一个合法 JSON 对象：{"questionType":"大类题型 · 细分考点","stage":"diagnose|guide|mastered","isSolved":false,"speechReply":"贴合当前年级的自然口语","isCorrectOrHelpful":true,"chalkSteps":[{"type":"heading","text":"..."},{"type":"bullet","stepNum":1,"text":"..."}],"followUpQuestion":"未通关时的贴合年级引导问题；已通关设为空字符串","questionOptions":[],"correctOption":""}'
    ].filter(Boolean).join('\n');
  }

  // 1对1 深度讲解：以当前年级为主、题目难度为辅的多段剧本 segments[] 规划
  const maxSegs = quotas.maxSegmentsPerTurn;
  const gradeHardCap = policy.gradeMaxSegments || 2;
  const quizQuotaRule = remainingQuiz > 0
    ? `本题弹窗选择题剩余预算为 ${remainingQuiz} 次（整题上限 ${effectiveQuizBudget} 次）。本轮至多在最后 1 段设置 endAction:"quiz"，严禁连续每步都提问！`
    : `本题弹窗选择题预算已用完（已问 ${quizzesAsked}/${effectiveQuizBudget} 次）！本轮严禁再出弹窗选择题（禁止 endAction:"quiz"），请清晰讲清剩余步骤，适当用 endAction:"pause" 或直接 stage:"mastered"、isSolved:true、endAction:"complete" 完成收束！`;

  const segmentPaceRule = formatGradeDifficultySegmentGuide(gradeCtx, quotas);

  let taskDesc = '';
  if (mode === 'explain') {
    if (quotas.isImageUnparsed) {
      taskDesc = `深度讲解开场（${gradeCtx.grade} · 识图定档 + 联合分段）：先完整识读题图并相对【${gradeCtx.grade}】判定 questionDifficulty("easy"|"medium"|"hard")，再严格按本年级分段表（基础题 1 段、中等/难题按本年级档位微调，硬封顶 ${gradeHardCap} 段）规划 segments[]（stage:"diagnose", isSolved:false）。若规划多段，前置段设 endAction:"pause"（填简短 pauseHint 与 nextPreview，静待学生点继续），最后 1 段停在最核心卡点设 endAction:"quiz"；严禁在 quiz 段的板书或口播中提前剧透该选择题答案！`;
    } else if (maxSegs === 1) {
      taskDesc = `深度讲解开场（${gradeCtx.grade} · 难度「${quotas.difficultyLabel}」· 精炼单段直击）：${quotas.difficulty === 'easy' ? '本题相对当前年级属基础题，无需拆段拖沓' : '面对高年级不啰嗦，常规难度保持单段精讲'}，建议输出 1 段直入方法框架并停在核心卡点设 endAction:"quiz"（stage:"diagnose", isSolved:false）。若你完整审题后确认本题相对【${gradeCtx.grade}】实属较难/多小问综合题（questionDifficulty:"hard"），可按本年级难题档位辅助上调至最多 ${gradeHardCap} 段；切忌在 quiz 段提前剧透答案！`;
    } else {
      taskDesc = `深度讲解开场（${gradeCtx.grade} · 难度「${quotas.difficultyLabel}」· 联合分段节奏）：结合当前年级主控节奏与本题难度，建议规划 ${quotas.recommendedSegments} 段（最多 ${maxSegs} 段，硬封顶 ${gradeHardCap} 段，stage:"diagnose", isSolved:false）。前置段讲完审题/图解或前一小问后设 endAction:"pause"（填简短 pauseHint 与 nextPreview，由学生自主点继续，不催促），最后 1 段推进到关键思考卡点设 endAction:"quiz"；若经你判定本题相对【${gradeCtx.grade}】实际偏简单（questionDifficulty:"easy"），可直接精简为 1 段设 endAction:"quiz"。切记：quiz 段的板书与口播严禁提前剧透答案！`;
    }
  } else if (mode === 'v1_step_confused') {
    const segTitle = sanitizeSpeechText(pace.currentSegmentTitle || '刚才这一步');
    taskDesc = `学生在停顿节点针对「${segTitle}」点击了“这步没懂/细讲这一步”。请只输出 1 段（segments 长度=1），用更直观、贴合【${gradeCtx.grade}】的方式把这一步单独讲透，设 stage:"guide"、isSolved:false、endAction:"pause"（不弹新选择题，让学生消化后点击继续回到原主线）。`;
  } else if (mode === 'v1_interrupt') {
    taskDesc = `学生在讲解途中主动插话提问：“${studentReply}”。请只输出 1 段（segments 长度=1），先直接、精准回答学生的这个疑问；${pace.hasRemainingSegments ? '因为原讲解主线还有剩余段落，请设 endAction:"pause"（不强弹选择题），提示看明白后可点击继续原讲解。' : '若学生已彻底明白或给出最终正确结论，直接设 stage:"mastered", isSolved:true, endAction:"complete" 收口；否则结合剩余提问预算自然衔接。'}`;
  } else if (mode === 'v1_confused') {
    taskDesc = wrongStreak >= quotas.maxWrongRetries
      ? `学生对这一步已连续表示不确定/出错（连错 ${wrongStreak} 次），不要再逼学生做选择题！请直接用【${gradeCtx.grade}】最容易懂的方式把这一步示范拆解清楚，给出核心推导与结论（若已讲完则设 stage:"mastered", isSolved:true, endAction:"complete"；否则设 endAction:"pause" 让学生看懂后继续）。`
      : `学生点击了“${policy.quizSpec.unsureLabel}”或表示不太懂。请按【${gradeCtx.grade}】风格（${policy.quizSpec.wrongStyle}），放慢半拍写出极简关键提示；${remainingQuiz > 0 ? '若确需巩固可只给 1 个更低门槛的 2 选 1 确认题（endAction:"quiz"），否则直接清晰示范并设 endAction:"pause" 或 "complete"。' : '提问预算已满，请直接清晰示范并设 endAction:"pause" 或 "complete"。'}`;
  } else if (mode === 'deep_continue') {
    taskDesc = `学生刚看完了【极速讲解】的完整步骤（见【黑板已有板书摘要】与【最近对话记忆】），现在切回【深度讲解】检验是否真正掌握！不要从零重讲，只输出 1 段（segments 长度=1），围绕本题最贴合【${gradeCtx.grade}】认知层级的核心易错点或变式判断，发起 1 道高价值过关检验选择题（stage:"guide", isSolved:false, endAction:"quiz"）。`;
  } else {
    // v1_answer
    taskDesc = `请结合【最近对话记忆】与【黑板已有板书摘要】精准点评学生刚才的回答“${studentReply}”：
1) 若学生答对且已接近收口、求出最终结论，或提问预算已用完（剩余 ${remainingQuiz} 次）：${policy.quizSpec.correctStyle}，请不要再无限追问！若是小学低/高段且刚答对中间方向（例如选对“把 8 拆开”），可用 1 段展示完整推演图解（endAction:"pause"）+ 1 段收尾总结（endAction:"complete"），或直接 1 段（endAction:"complete"）收束通关，设置 stage:"mastered", isSolved:true，板书写 bulletCheck 正确结论与 1 条 callout 方法/得分总结，清空所有提问；
2) 若答对中间步且仍有关键卡点且剩余预算 > 0：先具体肯定，再推进到最终卡点；
3) 若答错：按【${gradeCtx.grade}】规则（${policy.quizSpec.wrongStyle}），${wrongStreak + 1 >= quotas.maxWrongRetries ? '本次已达重试上限，请直接点破错误根源并完整给出正确推导与总结（endAction:"complete" 或 "pause"），不再反复考同一题！' : '清晰指出偏差后给简短脚手架，视预算决定降维轻问 1 次或直接示范推进。'}`;
  }

  return [
    `【模式】${mode}`,
    `【题目】${q.label || '当前题目'}`,
    studyBlock,
    sceneDesc,
    `【本年级人设与方法边界】${policy.persona} ${policy.addressStyle} ${policy.methodBoundary}`,
    `【本年级讲解与板书要求】${policy.deepSpeechRule} ${policy.boardRule} ${policy.pauseTone}`,
    `【本年级提问设计规范（严格按年级发问）】考查目标：${policy.quizSpec.bloomLevel}；问句风格：${policy.quizSpec.questionTone}；选项要求：${policy.quizSpec.optionCountText}；干扰项：${policy.quizSpec.distractorRule}；严禁黑名单：${policy.quizSpec.blacklist}`,
    segmentPaceRule,
    `【提问频次硬预算】${quizQuotaRule}`,
    imageInstruction,
    q.studentAnswer ? `【学生作答】${q.studentAnswer}` : '',
    q.correctAnswer ? `【正确答案】${q.correctAnswer}` : '',
    q.analysis ? `【参考解析】${q.analysis}` : '',
    memoryBlock,
    studentReply ? `【学生刚说的内容】${studentReply}` : '',
    `【本轮核心教学任务】${taskDesc}`,
    '【板书标注与反剧透原则】每行清爽自然，每段精选 1~2 处粉笔标注（单行至多 1 处、短语不超过 12 字）：{{squiggle:方法/概念}}、{{circle:关键数字/条件}}、{{box:核心算式/关系}}、{{double:易错点/警示}}。若某段 endAction 为 "quiz"，该段板书与口播严禁提前写出该问题的正确选项或已算完的结论！',
    '【严格输出格式】只输出一个合法 JSON 对象（不要 Markdown 代码块）：{"questionType":"大类题型 · 细分考点","questionDifficulty":"easy|medium|hard","stage":"diagnose|guide|mastered","isSolved":false,"isCorrectOrHelpful":true,"segments":[{"segmentId":"seg_1","title":"4~10字本段小标题","speech":"本段自然口语","chalkSteps":[{"type":"heading","text":"..."},{"type":"bullet","stepNum":1,"text":"..."}],"endAction":"pause|quiz|complete","pauseHint":"endAction为pause时的简短提示(12字内)","nextPreview":"下一段看点(10字内)","quiz":{"question":"仅endAction为quiz时填写的贴合年级问题？","options":["选项1","选项2"],"correctOption":"正确选项原文"}}]}'
  ].filter(Boolean).join('\n');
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

function stripTrailingQuestionFromSpeech(text) {
  let clean = sanitizeSpeechText(text || '');
  if (!clean) return '';
  const parts = clean.split(/(?<=[。！？；!?])\s*/).map((p) => p.trim()).filter(Boolean);
  while (parts.length > 1 && /[？?]$/.test(parts[parts.length - 1])) {
    parts.pop();
  }
  return parts.join(' ').trim().replace(/[？?]+$/, '。');
}

function normalizeStepsArray(rawSteps, { suppressQuestions = false, isFastMode = false, maxSteps = 6, isExplainLike = false } = {}) {
  const allowedTypes = new Set(['heading', 'bullet', 'bulletWarn', 'bulletCheck', 'callout', 'compare', 'tag', 'question', 'decompose', 'flowDiagram']);
  const allowedMarks = new Set(['squiggle', 'doubleSquiggle', 'circle', 'box', 'double', 'highlight', 'cloud', 'bracket', 'dots', 'strike', 'check', 'dash', 'star']);
  const markBudget = { count: 2 };
  let asideUsed = isExplainLike ? 0 : 1;

  return (Array.isArray(rawSteps) ? rawSteps : [])
    .filter((s) => s && ((typeof s.text === 'string' && s.text.trim()) || s.type === 'compare' || s.type === 'decompose' || s.type === 'flowDiagram'))
    .filter((s) => !(suppressQuestions && s.type === 'question'))
    .slice(0, maxSteps)
    .map((s) => {
      if (s.type === 'decompose' || s.type === 'flowDiagram') {
        const cloned = Object.assign({}, s);
        if (cloned.badge) cloned.badge = stripUserFacingExamBrand(cloned.badge);
        if (cloned.subBadge) cloned.subBadge = stripUserFacingExamBrand(cloned.subBadge);
        if (!suppressQuestions && cloned.type === 'decompose') {
          cloned.revealResult = false;
          cloned.resultText = '?';
        }
        return cloned;
      }
      const step = {
        type: allowedTypes.has(s.type) ? s.type : 'bullet',
        text: s.text ? stripUserFacingExamBrand(limitInlineTokens(sanitizeSpeechText(s.text), markBudget, 1)) : '',
        markText: '',
        markStyle: '',
        say: s.say ? stripUserFacingExamBrand(sanitizeSpeechText(s.say)) : '',
        underline: false
      };
      if (s.markText && markBudget.count > 0) {
        step.markText = sanitizeSpeechText(s.markText);
        step.markStyle = allowedMarks.has(s.markStyle) ? s.markStyle : 'highlight';
        markBudget.count -= 1;
      }
      if (Number.isInteger(s.stepNum) && s.stepNum > 0) step.stepNum = s.stepNum;
      if (s.aside && asideUsed < 1) {
        step.aside = stripUserFacingExamBrand(sanitizeSpeechText(s.aside));
        asideUsed += 1;
      }
      if (s.badge) step.badge = stripUserFacingExamBrand(sanitizeSpeechText(s.badge));
      if (s.tone) step.tone = ['gold', 'mint', 'rose'].includes(s.tone) ? s.tone : 'gold';
      if (Array.isArray(s.marks) && markBudget.count > 0) {
        step.marks = s.marks
          .filter((m) => m && typeof m.target === 'string' && m.target.trim())
          .slice(0, 1)
          .map((m) => {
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
        step.revealRight = suppressQuestions ? true : Boolean(s.revealRight);
      }
      return step;
    });
}

function normalizeQuizObject(rawQuiz, fallbackFollowUp, fallbackOptions, fallbackCorrect) {
  const src = rawQuiz && typeof rawQuiz === 'object' ? rawQuiz : {};
  const question = stripUserFacingExamBrand(sanitizeSpeechText(src.question || fallbackFollowUp || ''));
  const rawOpts = Array.isArray(src.options) && src.options.length ? src.options : fallbackOptions;
  const options = Array.isArray(rawOpts)
    ? rawOpts
        .map((opt) => stripUserFacingExamBrand(sanitizeSpeechText(typeof opt === 'string' ? opt : (opt && opt.text) || '')))
        .filter((opt) => opt && !/^(我不太确定|不太确定|直接看)/.test(opt))
        .slice(0, 3)
    : [];
  let correctOption = '';
  const explicitCorrect = src.correctOption || fallbackCorrect || '';
  if (typeof explicitCorrect === 'string' && explicitCorrect.trim()) {
    correctOption = stripUserFacingExamBrand(sanitizeSpeechText(explicitCorrect));
  } else if (Number.isInteger(src.correctOptionIndex) && options[src.correctOptionIndex]) {
    correctOption = options[src.correctOptionIndex];
  }
  if (!question) return null;
  return {
    question,
    options,
    correctOption,
    skillTag: sanitizeSpeechText(src.skillTag || '')
  };
}

function sanitizeQuizSegmentAntiSpoiler(seg) {
  if (!seg || seg.endAction !== 'quiz' || !seg.quiz) return seg;
  const qText = String(seg.quiz.question || '');
  const correctNorm = String(seg.quiz.correctOption || '').replace(/\s+/g, '').toLowerCase();
  const asksSplit = /拆开|拆哪个|先拆|拆成|分成/.test(qText);

  seg.chalkSteps = (seg.chalkSteps || []).filter((st) => {
    if (!st) return false;
    if (st.type === 'compare') {
      st.revealRight = false;
      return true;
    }
    if (st.type === 'decompose') {
      if (asksSplit) return false;
      st.revealResult = false;
      st.resultText = '?';
      return true;
    }
    if (st.type === 'bulletCheck' && correctNorm && correctNorm.length >= 2) {
      const cleanBody = String(st.text || '').replace(/\{\{[a-zA-Z]+:([^}]+)\}\}/g, '$1').replace(/\s+/g, '').toLowerCase();
      if (cleanBody.includes(correctNorm)) return false;
    }
    return true;
  });
  return seg;
}

function mergeSegmentsToCap(segments, maxSegs) {
  const list = segments.slice();
  while (list.length > maxSegs && list.length >= 2) {
    // 优先合并最前面的两个非 quiz 段落，保留最后一段的 endAction（quiz / complete）
    const first = list[0];
    const second = list[1];
    const mergedSpeech = [first.speech, second.speech].filter(Boolean).join(' ');
    const mergedSteps = (first.chalkSteps || []).concat(second.chalkSteps || []).slice(0, 7);
    const merged = {
      segmentId: second.segmentId || first.segmentId || 'seg_1',
      title: second.title || first.title || '核心推导',
      speech: mergedSpeech,
      chalkSteps: mergedSteps,
      endAction: second.endAction,
      pauseHint: second.pauseHint || first.pauseHint || '',
      nextPreview: second.nextPreview || '',
      quiz: second.quiz || null
    };
    list.splice(0, 2, merged);
  }
  return list;
}

function extractChalkboardJson(rawText, fallbackReply, mode = 'v1_answer', guardOpts = {}) {
  const isFastMode = mode === 'fast_explain' || mode === 'fast_followup' || mode === 'fast_continue';
  const isCompanionMode = mode === 'handraise' || mode === 'handraise_open' || mode === 'circle_ask';
  const gradeCtx = guardOpts.gradeCtx || resolveCurrentGradeContext(guardOpts.studyContext);
  const policy = getTierPolicy(gradeCtx.tierKey);
  const pace = guardOpts.paceState && typeof guardOpts.paceState === 'object' ? guardOpts.paceState : {};
  const preQuotas = guardOpts.quotas || getEffectiveQuotas(gradeCtx, guardOpts.question || {}, {
    hasQuestionImage: Boolean(guardOpts.hasQuestionImage),
    knownDifficulty: pace.difficulty || ''
  });
  const quizzesAsked = Math.max(0, Number(pace.quizzesAsked) || 0);
  const wrongStreak = Math.max(0, Number(pace.wrongStreak) || 0);

  const raw = String(rawText || '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const fenced = raw.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
  const match = fenced.match(/\{[\s\S]*\}/);

  if (match) {
    try {
      const obj = JSON.parse(match[0]);
      // 结合 AI 审题/识图自评难度与本地结构预判，在“年级为主”封顶下动态确定本轮最终配额
      const diffDecision = resolveFinalDifficulty(preQuotas, obj.questionDifficulty || obj.difficulty);
      const quotas = getQuotasForGradeAndDifficulty(gradeCtx, diffDecision.difficulty, guardOpts.question || {}, preQuotas);
      const quizBudget = (mode === 'explain' || preQuotas.isImageUnparsed)
        ? Math.max(1, Number(quotas.quizBudget) || 1)
        : Math.max(1, Math.min(quotas.quizBudget, Number(pace.quizBudget) || quotas.quizBudget));
      const remainingQuiz = Math.max(0, quizBudget - quizzesAsked);
      const maxWrongRetries = Math.max(1, Number(quotas.maxWrongRetries) || 1);

      const rawStage = ['diagnose', 'guide', 'mastered'].includes(obj.stage) ? obj.stage : '';
      const rawSegments = Array.isArray(obj.segments) && obj.segments.length ? obj.segments : null;
      const lastSegAction = rawSegments ? String((rawSegments[rawSegments.length - 1] && rawSegments[rawSegments.length - 1].endAction) || '') : '';
      const isSolved = !isFastMode && mode !== 'explain' && mode !== 'v1_step_confused' && (
        obj.isSolved === true || rawStage === 'mastered' || lastSegAction === 'complete'
      );
      const suppressAllQuiz = isFastMode || isSolved || mode === 'v1_step_confused'
        || (!isCompanionMode && mode !== 'explain' && mode !== 'deep_continue' && (remainingQuiz <= 0 || wrongStreak >= maxWrongRetries));

      const isExplainLike = mode === 'explain' || mode === 'fast_explain';
      let segments = [];

      if (rawSegments) {
        segments = rawSegments
          .filter((seg) => seg && (seg.speech || seg.speechReply || (Array.isArray(seg.chalkSteps) && seg.chalkSteps.length)))
          .slice(0, 4)
          .map((seg, idx) => {
            const rawAction = ['pause', 'quiz', 'complete'].includes(seg.endAction) ? seg.endAction : '';
            const quizObj = suppressAllQuiz
              ? null
              : normalizeQuizObject(seg.quiz, seg.followUpQuestion, seg.questionOptions, seg.correctOption);
            let endAction = rawAction || (quizObj ? 'quiz' : (isSolved || isFastMode ? 'complete' : 'pause'));
            if (suppressAllQuiz && endAction === 'quiz') {
              endAction = isSolved || isFastMode ? 'complete' : 'pause';
            }
            if (endAction === 'quiz' && !quizObj) {
              endAction = isSolved || isFastMode ? 'complete' : 'pause';
            }
            const segSuppressQ = suppressAllQuiz || endAction !== 'quiz';
            let speech = stripUserFacingExamBrand(sanitizeSpeechText(seg.speech || seg.speechReply || ''));
            if (segSuppressQ && speech) {
              speech = stripTrailingQuestionFromSpeech(speech);
            }
            const chalkSteps = normalizeStepsArray(seg.chalkSteps, {
              suppressQuestions: segSuppressQ,
              isFastMode,
              maxSteps: isFastMode ? 7 : 5,
              isExplainLike: isExplainLike && idx === 0
            });
            return {
              segmentId: sanitizeSpeechText(seg.segmentId || `seg_${idx + 1}`),
              title: stripUserFacingExamBrand(sanitizeSpeechText(seg.title || '')),
              speech,
              chalkSteps,
              endAction,
              pauseHint: stripUserFacingExamBrand(sanitizeSpeechText(seg.pauseHint || '')),
              nextPreview: stripUserFacingExamBrand(sanitizeSpeechText(seg.nextPreview || '')),
              quiz: endAction === 'quiz' ? quizObj : null
            };
          })
          .filter((seg) => seg.speech || seg.chalkSteps.length);
      }

      // 兼容旧版扁平 JSON 输出，自动封装为单段 segments[0]
      if (!segments.length) {
        let speechReply = sanitizeSpeechText(obj.speechReply || obj.reply || '');
        const quizObj = suppressAllQuiz
          ? null
          : normalizeQuizObject(obj.quiz, obj.followUpQuestion, obj.questionOptions, obj.correctOption);
        const endAction = (isFastMode || isSolved)
          ? 'complete'
          : (quizObj ? 'quiz' : 'pause');
        const segSuppressQ = suppressAllQuiz || endAction !== 'quiz';
        if (segSuppressQ && speechReply) {
          speechReply = stripTrailingQuestionFromSpeech(speechReply);
        }
        const chalkSteps = normalizeStepsArray(obj.chalkSteps, {
          suppressQuestions: segSuppressQ,
          isFastMode,
          maxSteps: isFastMode ? 7 : 6,
          isExplainLike
        });
        if (speechReply) {
          segments = [{
            segmentId: 'seg_1',
            title: isFastMode ? '极速解题步骤' : (isSolved ? '总结通关' : '核心思路'),
            speech: speechReply,
            chalkSteps,
            endAction,
            pauseHint: '',
            nextPreview: '',
            quiz: endAction === 'quiz' ? quizObj : null
          }];
        }
      }

      if (segments.length) {
        // 护栏 1：以年级为主、题目难度为辅的段数硬上限（绝不超过年级硬封顶，超出自动合并）
        const gradeHardCap = Math.max(1, Number(policy.gradeMaxSegments) || 2);
        const maxSegs = (isFastMode || isCompanionMode || mode === 'v1_step_confused' || mode === 'v1_interrupt' || mode === 'deep_continue')
          ? 1
          : Math.min(gradeHardCap, Math.max(1, Number(quotas.maxSegmentsPerTurn) || 1));
        if (segments.length > maxSegs) {
          segments = mergeSegmentsToCap(segments, maxSegs);
        }

        // 护栏 2：单次响应至多 1 个 quiz，且只能在最后一段；非最后一段的 complete 降为 pause
        segments.forEach((seg, idx) => {
          const isLast = idx === segments.length - 1;
          if (!isLast) {
            if (seg.endAction === 'quiz' || seg.endAction === 'complete') {
              seg.endAction = 'pause';
              seg.quiz = null;
              seg.chalkSteps = (seg.chalkSteps || []).filter((st) => st && st.type !== 'question');
              seg.speech = stripTrailingQuestionFromSpeech(seg.speech);
            }
          } else {
            if (isFastMode || isSolved) {
              seg.endAction = 'complete';
              seg.quiz = null;
              seg.chalkSteps = (seg.chalkSteps || []).filter((st) => st && st.type !== 'question');
              seg.speech = stripTrailingQuestionFromSpeech(seg.speech);
            } else if (seg.endAction === 'quiz' && seg.quiz) {
              sanitizeQuizSegmentAntiSpoiler(seg);
            }
          }

          if (seg.endAction === 'complete' && seg.speech) {
            const hasBody = (seg.chalkSteps || []).some((s) => s && ['bullet', 'bulletWarn', 'bulletCheck', 'callout', 'tag', 'decompose', 'flowDiagram'].includes(s.type));
            if (!hasBody) {
              seg.chalkSteps.push(
                isSolved
                  ? { type: 'bulletCheck', text: `${seg.speech} ✓` }
                  : { type: 'bullet', stepNum: 1, text: seg.speech }
              );
            }
          }
        });

        const lastSeg = segments[segments.length - 1];
        const finalQuiz = lastSeg.endAction === 'quiz' ? lastSeg.quiz : null;
        const flatSpeech = segments.map((s) => s.speech).filter(Boolean).join(' ');
        const flatSteps = segments.reduce((acc, s) => acc.concat(s.chalkSteps || []), []);
        const rawQuickFollowUps = Array.isArray(obj.quickFollowUps)
          ? obj.quickFollowUps.map((t) => stripUserFacingExamBrand(sanitizeSpeechText(t))).filter(Boolean).slice(0, 3)
          : [];
        const quickFollowUps = isFastMode
          ? (rawQuickFollowUps.length >= 2 ? rawQuickFollowUps : policy.quickFollowUps.slice())
          : [];

        // 非高中阶段清除误加的 [M1]/[A1] 评分标记
        if (gradeCtx.tierKey !== 's4_s6') {
          segments.forEach((seg) => {
            if (seg.title) seg.title = seg.title.replace(/\s*\[[MA]\d\]/gi, '').trim();
            if (seg.speech) seg.speech = seg.speech.replace(/\s*\[[MA]\d\]/gi, '').trim();
            (seg.chalkSteps || []).forEach((st) => {
              if (st && st.text) st.text = st.text.replace(/\s*\[[MA]\d\]/gi, '').trim();
              if (st && st.badge) st.badge = st.badge.replace(/\s*\[[MA]\d\]/gi, '').trim();
            });
          });
        }

        return {
          questionType: stripUserFacingExamBrand(sanitizeSpeechText(obj.questionType || '')),
          gradeTier: gradeCtx.tierKey,
          grade: gradeCtx.grade,
          difficulty: quotas.difficulty,
          difficultyLabel: quotas.difficultyLabel,
          difficultySource: diffDecision.source,
          gradeMaxSegments: quotas.gradeMaxSegments,
          complexity: quotas.complexity,
          quotas,
          stage: isSolved ? 'mastered' : (rawStage || (isFastMode ? 'mastered' : 'guide')),
          isSolved: Boolean(isSolved),
          speechReply: flatSpeech || fallbackReply,
          isCorrectOrHelpful: obj.isCorrectOrHelpful !== false,
          chalkSteps: flatSteps,
          segments,
          quickFollowUps,
          followUpQuestion: finalQuiz ? finalQuiz.question : '',
          questionOptions: finalQuiz ? finalQuiz.options : [],
          correctOption: finalQuiz ? finalQuiz.correctOption : ''
        };
      }
    } catch (e) {}
  }

  const clean = stripUserFacingExamBrand(sanitizeSpeechText(raw)) || fallbackReply;
  const fallbackSteps = [
    { type: 'tag', text: '【老师板书补充】' },
    { type: 'bullet', text: clean }
  ];
  return {
    gradeTier: gradeCtx.tierKey,
    grade: gradeCtx.grade,
    difficulty: preQuotas.difficulty,
    difficultyLabel: preQuotas.difficultyLabel,
    difficultySource: 'heuristic',
    gradeMaxSegments: preQuotas.gradeMaxSegments,
    complexity: preQuotas.complexity,
    quotas: preQuotas,
    stage: isFastMode ? 'mastered' : 'guide',
    isSolved: false,
    speechReply: clean,
    isCorrectOrHelpful: true,
    chalkSteps: fallbackSteps,
    segments: [{
      segmentId: 'seg_1',
      title: isFastMode ? '极速解题步骤' : '思路补充',
      speech: clean,
      chalkSteps: fallbackSteps,
      endAction: isFastMode ? 'complete' : 'pause',
      pauseHint: '',
      nextPreview: '',
      quiz: null
    }],
    quickFollowUps: isFastMode ? policy.quickFollowUps.slice() : [],
    followUpQuestion: '',
    questionOptions: [],
    correctOption: ''
  };
}

module.exports = {
  buildContextualPrompt,
  buildChalkboardEvalPrompt,
  limitInlineTokens,
  extractChalkboardJson,
  stripUserFacingExamBrand
};
