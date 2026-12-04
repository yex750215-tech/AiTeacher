'use strict';

const { log, readJsonBody, sendJson, extractCleanJsonObj } = require('../中间件/跨域与响应工具');

const HKEAA_DSE_RUBRIC_SUMMARY = [
  '严格且唯一依据香港考评局 (HKEAA) HKDSE Paper 4 官方《DSE口语评分标准》0–7 整数等级制（面向即将参加真实 HKDSE 公开考试的考生，绝不因体系或年级放宽或调整标准）：',
  '• 反通胀与零杜撰铁律：严禁虚高打分或默认给 Band 5！真实香港 DSE 考场中，中等普通中六考生通常为 Band 3–4；Band 5 需持续流利、句式词汇较丰富且主动互动；Band 6 (5*) 需几乎无语法错误、有具体例证与让步权衡及熟练控场；Band 7 (5**) 仅给极少数顶尖表现。严禁编造考生未说过的原句、未使用的词块、未提到的例证或未测得的音量/咬字特征；发现语法错、犹豫卡顿、产出少、缺少例证、缺少互动或偏题，必须如实扣分并明确指出！',
  '• 四个评核范畴均为 0–7 整数（Pronunciation & delivery、Communication strategies、Vocabulary & language patterns、Ideas & organization），总分 28 分（25–28=5**, 22–24=5*, 18–21=5, 14–17=4, 10–13=3, 6–9=2, 2–5=1, 0–1=Unclassified）。',
  '• 硬性条款：无任何可辨识有效英文内容必须判 0 分；仅零星单词/单句碎片（<10词）最高 1 分；有效英文产出有限（Part A <28词或仅1轮短句、Part B <25词、全真模考合计 <42词）触发 Band 2 上限条款 "PRODUCTION MAY BE TOO LIMITED TO ALLOW ACCURATE AWARDING OF HIGHER MARKS"，各维度最高不得超过 2 分。',
  '• Band 7: All sounds/clusters accurate, fluent w/ very little hesitation, sophisticated intonation; full range of strategies skilfully; impressive vocab & varied accurate patterns, rephrases skilfully; impressive complex ideas & detail effortlessly.',
  '• Band 6: All sounds clear, occasional hesitation, suitable intonation; full range effectively; wide accurate vocab & patterns w/ minor slips, rephrases effectively; wide well-developed ideas in detail, sustains & extends.',
  '• Band 5: Almost all sounds clear, appropriate intonation; wide range to initiate/maintain/respond; varied generally appropriate vocab/patterns, self-corrects effectively; relevant ideas mostly developed/linked, responds & sustains well.',
  '• Band 4: Most sounds clear, some hesitation in longer turns; range of strategies; generally appropriate vocab/patterns (errors do not impede), self-corrects when careful; some relevant clear ideas elaborated & mostly sustained.',
  '• Band 3: Problems w/ clusters, simple formulaic strategies, simple vocab & patterns sometimes accurate, inconsistent self-correction, expands simple ideas if asked.',
  '• Band 2: Limited familiar vocab, very basic patterns in brief exchanges, errors may impede, unable to self-correct; brief prompted ideas only (limited production ceiling).',
  '• Band 1: Narrow simple common words only, hesitant speech, narrowly-restricted formulaic responses only, brief prompted fragments.',
  '• Band 0: No comprehensible English speech / no interactional strategies / no recognizable words / no relevant material.'
].join('\n');

function buildDseSpeakingPrompt(parsed) {
  const action = String(parsed.action || '').trim();
  const paper = parsed.paper && typeof parsed.paper === 'object' ? parsed.paper : {};
  const groupStyle = String(parsed.groupStyle || 'balanced').trim();
  const prepNotes = String(parsed.prepNotes || '').trim();
  const turnHistory = Array.isArray(parsed.turnHistory) ? parsed.turnHistory : [];
  const coveredBullets = Array.isArray(parsed.coveredBullets) ? parsed.coveredBullets : [];
  const studentTurn = String(parsed.studentTurn || '').trim();

  if (action === 'generate_paper') {
    const topic = String(parsed.topic || '').trim() || 'AI in Hong Kong Schools';
    return {
      timeoutMs: 38000,
      prompt: [
        '[CHALKBOARD_EVAL] 你是香港考评局 (HKEAA) HKDSE English Language Paper 4 资深拟题专家，面向即将参加 HKDSE 公开考试的考生。',
        `请严格围绕主题「${topic}」编排一套完整 1:1 仿真 Paper 4 考卷 JSON（阅读背景与任务全部为地道 HKDSE 英文，兼顾香港中学/社会语境及中文辅导对照）。`,
        '严格只输出单个合法 JSON 对象（禁止 Markdown 反引号和额外说明文字）：',
        '{"category":"社会议题","titleEn":"English Paper Title","titleZh":"中文标题","sourceType":"HK Campus / News Brief","stimulusTitle":"Article Headline","stimulusBody":"Two authentic HKDSE reading paragraphs (~140 words separated by \\n\\n) with facts and balanced viewpoints.","partATaskPrompt":"Group situation + Discuss:","partABullets":["bullet 1","bullet 2","bullet 3","anything else you think is important"],"prepGuide":{"angles":["破题角度1","破题角度2","破题角度3"],"collocations":["collocation 1 (中文)","collocation 2 (中文)","collocation 3 (中文)","collocation 4 (中文)"],"cautionTip":"1句DSE实战提醒"},"partBQuestions":[{"typeId":"opinion","typeLabel":"立场观点型","en":"One authentic Part B question linked to the passage","zh":"中文问题对照","examinerLead":"Building on what your group has just discussed,","sampleOutline":"简明作答结构","sampleScript":"A 90-110 word Band 7 (Level 5**) natural spoken sample response."}]}'
      ].join('\n')
    };
  }

  if (action === 'prep_hint') {
    const bullets = (paper.partABullets || []).map((b, i) => `${i + 1}. ${b}`).join('；');
    return {
      timeoutMs: 28000,
      prompt: [
        '[CHALKBOARD_EVAL] 你是 HKDSE Paper 4 考前 10 分钟备考教练（面向即将参加 HKDSE 公开考试的考生）。',
        `考卷题目：${paper.titleEn || ''}（${paper.titleZh || ''}）`,
        `原文材料：${paper.stimulusBody || ''}`,
        `讨论提纲：${bullets}`,
        prepNotes ? `考生已写笔记草稿：${prepNotes}` : '考生暂未写关键词笔记。',
        '请输出精炼实用的考场备考启发与可写入笔记的英文短语搭配（保持克制简练），严格仅输出单个合法 JSON 对象：',
        '{"angles":["破题角度1","破题角度2","破题角度3"],"collocations":["collocation 1 (中文)","collocation 2 (中文)","collocation 3 (中文)","collocation 4 (中文)"],"cautionTip":"一句切中要害的避坑提醒","suggestedNoteBullets":["可一键填入笔记的英文关键词条1","关键词条2","关键词条3"]}'
      ].join('\n')
    };
  }

  if (action === 'part_a_step') {
    const activeBullets = Array.isArray(parsed.activeBullets) ? parsed.activeBullets : [];
    const bulletsText = (paper.partABullets || []).map((b, i) => {
      const tag = coveredBullets.includes(i)
        ? '考生已参与充分讨论'
        : (activeBullets.includes(i) ? '讨论中/待深挖' : '尚未讨论');
      return `[Bullet ${i + 1} · ${tag}] ${b}`;
    }).join('\n');
    const histLines = turnHistory.slice(-10).map((t) => `${t.speakerLabel}: ${t.text}`).join('\n');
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
    const paceRule = (targetPeer && targetPeer.stayOnCurrentBullet)
      ? `【控速铁律】当前聚焦 Bullet ${Number(targetPeer.targetBulletIdx || 0) + 1}（已进行 ${Number(targetPeer.bulletTurnCount || 0)} 轮），本轮必须继续深挖原因/校园实例/可行性约束，严禁在句尾提前跳转询问下一条议纲或提前收尾！`
      : ((remainingSec !== null && remainingSec <= 95) || (targetPeer && targetPeer.isLateStage)
        ? '提示：已进入讨论最后阶段，请引导小组检查遗漏要点并推动达成共识收尾。'
        : '');
    const turnInstruction = isOpening
      ? '现在是小组开场破冰阶段，请仅安排 1 位同学（Bosco）说 2 句自然切入 Bullet 1 的英文开场白（请用 Good afternoon, everyone 或 Hi everyone，勿用 Good morning），只聚焦 Bullet 1，不要同时跳问后续要点！'
      : (passTurn
        ? `考生 Candidate A 暂时选择倾听，由下一位同学顺势接力讨论。${targetSpec} 请只生成这 1 位同学的 2~3 句口语回应，自然承接前一位同学的观点。`
        : `考生 Candidate A 刚刚发言：「${studentTurn}」\n${targetSpec}\n请只让这 1 位同学作出真实、自然、口语化的英文接话回应（2~3 句）。若考生说了中文或简短交棒词（如“轮到你了”），请用自然英文礼貌接过话头展开讨论，切勿照抄中文！`);

    return {
      timeoutMs: 30000,
      prompt: [
        '[CHALKBOARD_EVAL] 你正在扮演 HKDSE Paper 4 Part A 真实考场小组讨论中的同组考生（全部参与者均为即将参加 HKDSE 公开考试的考生）。',
        `考卷：${paper.titleEn || ''}\n材料摘要：${paper.stimulusBody || ''}\n讨论议纲：\n${bulletsText}`,
        `同组生态：${styleDesc}`,
        prepNotes ? `考生备考关键词：${prepNotes}` : '',
        histLines ? `已有讨论记录：\n${histLines}` : '',
        turnInstruction,
        paceRule,
        '【严格铁律】一次只能有一个人说话！peerTurns 数组必须严格只有 1 个元素（禁止同时输出两位同学！），也不允许一笔带过急速刷完多条议纲。',
        '严格仅输出单个合法 JSON 对象（无 Markdown 反引号）：',
        `{"peerTurns":[{"peerId":"${targetPeer ? targetPeer.id : 'chloe'}","speakerLabel":"${targetPeer ? `${targetPeer.candidateCode} · ${targetPeer.name}` : 'Candidate C · Chloe'}","text":"2-3 natural spoken sentences","zhSummary":"1句简洁中文大意"}],"coveredBullets":[],"coachTip":"1句精炼互动点评或下一步策略(中文)","suggestedStems":["符合当下语境的接话句1","接话/邀人句2"]}`
      ].filter(Boolean).join('\n')
    };
  }

  if (action === 'part_b_question') {
    const histLines = turnHistory.slice(-10).map((t) => `${t.speakerLabel}: ${t.text}`).join('\n');
    const assess = parsed.partAAssessment && typeof parsed.partAAssessment === 'object' ? parsed.partAAssessment : null;
    const tierCandidates = Array.isArray(parsed.tierCandidates) ? parsed.tierCandidates : [];
    const tierText = tierCandidates.map((c) => `- [Q${c.rank}] ${c.en}`).join('\n');
    const assessLine = assess
      ? `考生 Part A 水平评估结果：预估 Band ${assess.estimatedBand}/7（${assess.estimatedDseLevel}），匹配档位：${assess.tierLabel}。评估依据：${assess.rationaleZh || ''}`
      : '请先根据考生在 Part A 实录中的英文产出量、词汇深度与互动表现评估其水平档位（Band 1–2 基础 / Band 3 中低 / Band 4–5 中高 / Band 6–7 高阶）。';

    return {
      timeoutMs: 26000,
      prompt: [
        '[CHALKBOARD_EVAL] 你是 HKEAA HKDSE Paper 4 主考官 Sam，面向即将参加 HKDSE 公开考试的考生。Part A 小组讨论刚刚结束。',
        `考卷主题：${paper.titleEn || ''}`,
        assessLine,
        tierText ? `本卷官方题库中对应此水平档位的参考阶梯题：\n${tierText}` : '',
        `刚才 Part A 讨论记录：\n${histLines || '（考生在 Part A 发言极少）'}`,
        '请严格遵循真实 HKDSE 考官规则：【先依据考生 Part A 实际水平定档，再命制或适配对应难度的 Part B 个人短讲问题】（绝不出固定难度或盲目随机题目！Tier 1 出简单具体的个人日常偏好直答题；Tier 2 出生活校园与原因题；Tier 3 出二选一对比或可行性建议题；Tier 4 出高阶批判评估与政策影响思辨题）。',
        '严禁输出 Markdown 反引号，严格仅输出单个合法 JSON 对象：',
        '{"typeId":"opinion|preference|suggestions|pros_cons|causal|prediction|policy|experience","typeLabel":"如 立场观点型","examinerLead":"Thank you, that is the end of Part A. ...","en":"Natural HKEAA Part B question calibrated to the candidate assessed level?","zh":"准确中文对照","assessmentNote":"1句说明考官如何根据其 Part A 水平匹配本题难度","sampleOutline":"3步短讲结构提示","sampleScript":"95-word Band 7 (Level 5**) sample spoken response."}'
      ].filter(Boolean).join('\n')
    };
  }

  if (action === 'part_b_simpler_question') {
    const curQ = parsed.currentQuestion && typeof parsed.currentQuestion === 'object' ? parsed.currentQuestion : {};
    const prevBand = Number(parsed.previousBand || 3);
    const targetBand = Number(parsed.targetBand || Math.max(1, prevBand - 2));
    const askedList = Array.isArray(parsed.askedQuestions) ? parsed.askedQuestions : [];
    const simpCand = parsed.simplerCandidate && typeof parsed.simplerCandidate === 'object' ? parsed.simplerCandidate : null;
    return {
      timeoutMs: 18000,
      prompt: [
        '[CHALKBOARD_EVAL] 你是 HKEAA HKDSE Paper 4 主考官 Sam。',
        `考卷主题：${paper.titleEn || ''}`,
        `刚才向考生提问（当前难度 Band ${prevBand}）："${curQ.en || ''}"`,
        '考生点击了「重听」，按考场规则主考官判定考生未听懂原题，现在必须【立即换出一道明显更简单的问题】帮考生开口。',
        `目标难度：Band ${targetBand}/7，必须使用高频日常词汇与简短直接句式（如 Do you like... / What do you usually... / Do you prefer A or B...），严禁复杂从句或抽象政策词汇。`,
        askedList.length ? `禁止重复以下已出过的问题：\n${askedList.map((x) => `- ${x}`).join('\n')}` : '',
        simpCand && simpCand.en ? `官方题库同主题低阶参考题：[Q${simpCand.rank}] ${simpCand.en}` : '',
        '严格仅输出单个合法 JSON 对象（无 Markdown 反引号）：',
        '{"typeId":"opinion|preference|experience","typeLabel":"立场观点型|二选一偏好型|个人经历型","examinerLead":"No problem. Let me ask you a simpler question instead:","en":"Short simple everyday English question?","zh":"准确中文对照","sampleOutline":"3步简明提示","sampleScript":"Simple Band 3-5 spoken sample response."}'
      ].filter(Boolean).join('\n')
    };
  }

  if (action === 'part_b_followup') {
    const q = parsed.question && typeof parsed.question === 'object' ? parsed.question : {};
    return {
      timeoutMs: 22000,
      prompt: [
        '[CHALKBOARD_EVAL] 你是 HKEAA HKDSE Paper 4 考官 Sam。',
        `刚才题目：${q.en || ''}\n考生简短作答：${studentTurn}`,
        '考生只回答了十几词偏短，在真实 DSE 考场你会温和地再追问 1 句引导其补充具体理由或香港现实事例。',
        '严格仅输出单个合法 JSON 对象（无 Markdown 反引号）：',
        '{"followUpEn":"One polite, concise 12-22 word follow-up question referencing what the student said.","followUpZh":"简洁中文提示"}'
      ].join('\n')
    };
  }

  if (action === 'evaluate_part_a') {
    const transcriptSummary = turnHistory.map((t) => `${t.speakerLabel}: ${t.text}`).join('\n');
    return {
      timeoutMs: 36000,
      prompt: [
        '[CHALKBOARD_EVAL] 请以 HKEAA HKDSE Paper 4 严格资深考官身份，对即将参加 HKDSE 公开考试的考生实事求是评核以下【Part A 小组互动】完整记录。',
        HKEAA_DSE_RUBRIC_SUMMARY,
        `考卷：${paper.titleEn || ''}\n议纲要求：${(paper.partABullets || []).join('；')}\n全组议纲覆盖编号：${coveredBullets.map((i) => i + 1).join(',') || '较少'}（注意：仅把 Candidate A 自己说出的观点算作考生表现，绝不把 Bosco/Chloe/Jason 的发言算作考生功劳！）`,
        `完整记录：\n${transcriptSummary || '(考生发言极少)'}`,
        '【严格实证要求】1) 四维分数必须实事求是打 0–7 整数，切忌偏高或默认给 5 分；2) 所有 comment/highlight/advice 必须严格基于 Candidate A 真实发言文本，绝不编造未说过的词句或未测得的音量/语音特征；3) upgrades 中的 original 必须逐字摘自 Candidate A 真实英文发言（发言少于 3 句就只输出对应条数，绝不虚构原句！），升级档位按真实评核跳 +1 至 +2 档并标注 targetBand (2..7)；严格仅输出单个合法 JSON 对象：',
        '{"dseLevel":"Level 3","total28":12,"pronunciation":{"score":3,"comment":"严格基于真实输出量与语流/卡顿的客观评价","highlight":"1句真实观察（低分时如实写现状，勿虚夸）","advice":"1句对应下一档的可落地建议"},"communication":{"score":3,"comment":"严格基于Candidate A真实承接/点名/轮次的评价","highlight":"1句真实观察","advice":"1句互动策略建议"},"vocabulary":{"score":3,"comment":"严格引用真实用词与语法错误(若有)的评价","highlight":"1句真实观察","advice":"1句词汇句型建议"},"ideas":{"score":3,"comment":"严格基于Candidate A个人观点/理由/例证的评价","highlight":"1句真实观察","advice":"1句论证建议"},"overallSummary":"55字以内客观总评（指出真实得分瓶颈）","upgrades":[{"original":"逐字摘自Candidate A的真实原句","upgraded":"匹配下一至两档的升档表达","targetBand":4,"targetLabel":"Band 4 升级","note":"针对该原句的具体提分解析"}],"modelTurn":"50词左右匹配考生下一档水平（+1至+2档）的示范接话回应"}'
      ].join('\n')
    };
  }

  if (action === 'evaluate_part_b') {
    const q = parsed.question && typeof parsed.question === 'object' ? parsed.question : {};
    const dur = Number(parsed.durationSec || 45);
    return {
      timeoutMs: 34000,
      prompt: [
        '[CHALKBOARD_EVAL] 请以 HKEAA HKDSE Paper 4 严格考官身份，对即将参加 HKDSE 公开考试的考生实事求是批改以下【Part B 个人短讲】。',
        HKEAA_DSE_RUBRIC_SUMMARY,
        `题型：${q.typeLabel || '综合问答题'}\n提问：${q.en || ''}\n耗时：${dur}秒\n考生真实回答：${studentTurn}`,
        '【严格实证要求】1) 四维分数必须实事求是打 0–7 整数，严禁虚高或空泛夸奖；2) 所有点评与 structureXray 必须严格对照考生真实作答文本与实际耗时，绝不胡编乱造考生未说过的词句或例证；3) upgrades 中的 original 必须逐字摘自考生真实回答（不足 3 句只给对应条数，绝不虚构原句！），升级档位按真实评核跳 +1 至 +2 档并标注 targetBand (2..7)；严格仅输出单个合法 JSON 对象：',
        '{"dseLevel":"Level 3","total28":12,"pronunciation":{"score":3,"comment":"严格基于真实输出与流畅度的评价","highlight":"1句真实观察","advice":"1句节奏建议"},"communication":{"score":3,"comment":"严格基于真实开场/控时/收尾的评价","highlight":"1句真实观察","advice":"1句控时衔接建议"},"vocabulary":{"score":3,"comment":"严格基于真实用词、句式与语法准确度的评价","highlight":"1句真实观察","advice":"1句词汇句型建议"},"ideas":{"score":3,"comment":"严格基于真实论点、例证与切题度的评价","highlight":"1句真实观察","advice":"1句论证深化建议"},"structureXray":{"opening":{"status":"状态","tone":"good|ok|warn|bad","diagnosis":"严格基于考生实际首句诊断","tip":"对应下一档的建议"},"body":{"status":"状态","tone":"good|ok|warn|bad","diagnosis":"严格基于考生实际中段诊断","tip":"对应下一档的建议"},"closing":{"status":"状态","tone":"good|ok|warn|bad","diagnosis":"严格基于考生实际尾句与用时诊断","tip":"对应下一档的建议"}},"overallSummary":"55字客观总评","upgrades":[{"original":"逐字摘自考生回答的原句","upgraded":"匹配下一至两档的升档表达","targetBand":4,"targetLabel":"Band 4 升级","note":"中文解析"}]}'
      ].join('\n')
    };
  }

  if (action === 'evaluate_mock') {
    const paText = turnHistory.map((t) => `${t.speakerLabel}: ${t.text}`).join('\n');
    const q = parsed.partBQuestion && typeof parsed.partBQuestion === 'object' ? parsed.partBQuestion : {};
    const pbTranscript = String(parsed.partBTranscript || '').trim();
    const pbDur = Number(parsed.partBDurationSec || 45);
    return {
      timeoutMs: 40000,
      prompt: [
        `[CHALKBOARD_EVAL] 请以 HKEAA HKDSE Paper 4 严格资深考官身份，对即将参加真实 HKDSE 公开考试的考生全真四阶段模考（小组风格：${groupStyle}）实事求是作官方 0–7 四维合评（满分 28 分）。`,
        HKEAA_DSE_RUBRIC_SUMMARY,
        `考卷：${paper.titleEn || ''}\n备考笔记：${prepNotes || '未填'}\n全组已覆盖提纲：${coveredBullets.length}/${(paper.partABullets || []).length}（注意：只评核 Candidate A 本人的实际表现，若 Candidate A 在 Part A 或 Part B 未发言则必须严格降档！）`,
        `Part A 互动记录：\n${paText || '(无 Part A 记录)'}`,
        `Part B 提问（${q.typeLabel || ''}）：${q.en || ''}\n考生 Part B 真实作答（${pbDur}s）：${pbTranscript || '(无 Part B 作答)'}`,
        '【严格实证要求】1) 四维分数必须实事求是打 0–7 整数，严禁虚高或默认给 5 分；2) partAReview、partBReview 与四维点评必须严格依据 Candidate A 真实轮次、词数、呼应对象与 Part B 实际作答，严禁胡编乱造或把 AI 队友发言算在考生头上；3) upgrades 中的 original 必须逐字摘自 Candidate A 真实英文发言（不足 3 句只输出实际条数，0 句则返回空数组 []！），并按真实评核跳 +1 至 +2 档；严格仅输出单个合法 JSON 对象（无 Markdown 反引号）：',
        '{"dseLevel":"Level 3","total28":12,"pronunciation":{"score":3,"comment":"全场真实语音流畅度点评","highlight":"1句真实观察","advice":"1句节奏建议"},"communication":{"score":3,"comment":"Part A/B 真实沟通策略与控时点评","highlight":"1句真实观察","advice":"1句互动建议"},"vocabulary":{"score":3,"comment":"真实词汇搭配、句式与语法错误点评","highlight":"1句真实观察","advice":"1句词汇句型建议"},"ideas":{"score":3,"comment":"真实论证深度、切题度与例证评价","highlight":"1句真实观察","advice":"1句论证深化建议"},"partAReview":"3句严格基于Candidate A真实轮次、词数与互动的Part A复盘","partBReview":"3句严格基于Candidate A真实词数、用时与结构的Part B复盘","overallSummary":"65字以内客观总评定位","upgrades":[{"original":"逐字摘自Candidate A的真实原句","upgraded":"匹配下一至两档的升档表达","targetBand":4,"targetLabel":"Band 4 升级","note":"中文解析"}],"partBSampleScript":"80-95词匹配考生下一至两档水平（+1至+2档）的个人短讲阶梯示范"}'
      ].join('\n')
    };
  }

  return null;
}

function createDseSpeakingController({ acpClient }) {
  function handleDseSpeaking(req, res) {
    readJsonBody(req, 6 * 1024 * 1024).then(async (parsed) => {
      const action = String(parsed.action || '').trim();
      const built = buildDseSpeakingPrompt(parsed);
      if (!built) {
        sendJson(res, 400, { ok: false, error: `未知的 DSE action: ${action}` });
        return;
      }

      log(`收到 DSE 口语专项 AI 请求 [action=${action}, standard=HKEAA_0_7]...`);
      const result = await acpClient.ask({
        role: 'speaking_coach',
        promptText: built.prompt,
        conversationKey: parsed.conversationKey || `dse_spk_${action}_${Date.now()}`,
        model: parsed.model,
        preserveRaw: true,
        timeoutMs: built.timeoutMs
      });

      const data = extractCleanJsonObj(result);
      if (data) {
        sendJson(res, 200, { ok: true, aiLive: true, ...data, engine: (result && result.engine) || '威学AI老师' });
      } else {
        sendJson(res, 200, { ok: false, aiLive: false, rawText: (result && (result.rawText || result.text)) || '' });
      }
    }).catch((err) => {
      log('DSE 口语专项请求失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  return { handleDseSpeaking };
}

module.exports = { createDseSpeakingController };
