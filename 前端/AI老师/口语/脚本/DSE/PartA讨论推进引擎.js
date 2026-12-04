/**
 * DSE Part A 四人小组对话生成与离线推进引擎 (前端/AI老师/口语/脚本/DSE/PartA讨论推进引擎.js)
 */
(function (global) {
  'use strict';
  const D = global.DseEngine;
  const DSE_PEERS = D.DSE_PEERS;
  const callDseAi = (...a) => D.callDseAi(...a);
  const getGradeContext = (...a) => D.getGradeContext(...a);
  const saveCustomPaper = (...a) => D.saveCustomPaper(...a);
  const extractCleanEnglishText = (...a) => D.extractCleanEnglishText(...a);

  const _NS = (D._partA = D._partA || {});

  const generateCustomPaper = (...a) => _NS.generateCustomPaper(...a);
  const detectCoveredBulletsFromText = (...a) => _NS.detectCoveredBulletsFromText(...a);
  const detectBulletFocusFromText = (...a) => _NS.detectBulletFocusFromText(...a);
  const extractStimulusHook = (...a) => _NS.extractStimulusHook(...a);
  const formatBulletForSpeech = (...a) => _NS.formatBulletForSpeech(...a);
  const analyzeBulletDepths = (...a) => _NS.analyzeBulletDepths(...a);
  const selectNextPartASpeaker = (...a) => _NS.selectNextPartASpeaker(...a);

  async function stepPartADiscussion({ paper, groupStyle = 'balanced', prepNotes = '', turnHistory = [], studentTurn = '', coveredBullets = [], activeBullets = [], preferredBulletIdx = null, roundIdx = 0, remainingSec = null, totalDurationSec = null, passTurn = false, sessionId = '' }) {
    const routing = selectNextPartASpeaker({
      paper,
      groupStyle,
      turnHistory,
      studentTurn,
      coveredBullets,
      activeBullets,
      preferredBulletIdx,
      remainingSec,
      totalDurationSec,
      passTurn
    });
    const targetPeer = routing.peer;
    const targetStats = routing.depthState.stats[routing.targetBulletIdx] || { totalTurns: 0 };
    const bulletsText = (paper.partABullets || []).map((b, i) => {
      const tag = routing.nextCovered.includes(i)
        ? '你已参与充分讨论'
        : (routing.nextActive.includes(i) ? '小组讨论中/待深挖' : '尚未讨论');
      return `[Bullet ${i + 1} · ${tag}] ${b}`;
    }).join('\n');
    const histLines = turnHistory.slice(-8).map(t => `${t.speakerLabel}: ${t.text}`).join('\n');

    const styleDesc = groupStyle === 'domineering'
      ? '压迫抢话组：Bosco(B)语速快且观点强硬、喜欢质疑他人并催促拍板；Chloe(C)顶住压力理性分析；Jason(D)较内向仅短句切入，需考生主动点名才会展开。任何时候仍必须遵守一次只有一位同学开口说话！'
      : (groupStyle === 'top'
        ? '冲星尖子组：组员均以 Band 6–7 高阶地道英文（使用 Granted that..., trade-off, long-term feasibility 等）探讨深层利弊、资源公平性与资料实证，会用追问考验 Candidate A 的思辨深度。'
        : '均衡友好组：组员轮流合作推进提纲，先简短承接上一位同学再补充自己观点与生活例证。');

    const paceInstruction = routing.stayOnCurrentBullet
      ? `【控速铁律：深挖当前议纲 Bullet ${routing.targetBulletIdx + 1}（目前仅 ${targetStats.totalTurns} 轮），严禁提前跳转到下一条议纲或提前总结！】请从“原因拆解 / 香港生活具体实例 / 可行性或学生感受反问”继续深挖这一条，并在结尾引导 Candidate A 或组员针对 Bullet ${routing.targetBulletIdx + 1} 表态。`
      : (routing.isLateStage
        ? '【进入尾声收束】前面主要议纲已充分展开，请引导全组检查遗漏角度（Bullet 4: anything else important）并汇总达成务实共识。'
        : `【准备过渡】当前 Bullet ${routing.targetBulletIdx + 1} 已展开 ${targetStats.totalTurns} 轮，本轮完成承接与收束后，可自然引导小组关注尚未展开的后续议纲。`);

    const turnInstruction = routing.isOpening
      ? `现在是小组开场破冰阶段，请只安排【${targetPeer.candidateCode} · ${targetPeer.name}】说 2 句自然切入 Bullet 1 的英文开场白（请用 Good afternoon, everyone 或 Hi everyone，勿用 Good morning），只围绕 Bullet 1 抛出引子，切勿同时跳去问后面的议纲。`
      : (passTurn
        ? `Candidate A 暂时选择倾听，由下一位同学继续讨论。本次调度器已选定【${targetPeer.candidateCode} · ${targetPeer.name}（${targetPeer.zhTag}）】单独发言（原因：${routing.reasonZh}）。请仅输出这 1 位同学的 2–3 句口语回应，自然承接前一位同学的发言。`
        : `考生 Candidate A 刚刚说：「${studentTurn}」\n调度器已根据考生发言内容与真实 DSE 轮流顺序选定由【${targetPeer.candidateCode} · ${targetPeer.name}（${targetPeer.zhTag}）】单独接话（原因：${routing.reasonZh}）。${routing.sig.hasChinese ? '注意：考生刚才说了中文或简短交棒词，请用自然英文礼貌接过话头（切勿直接照抄中文），并围绕当前议纲展开！' : '请针对考生刚才提到的核心观点或细节作出真实口语回应（2~3 句），自然推进讨论！'}`);

    const prompt = [
      `[CHALKBOARD_EVAL] 你正在模拟 HKDSE Paper 4 Part A 四人小组讨论。`,
      `当前试卷：${paper.titleEn}\n背景资料：${paper.stimulusBody}\n讨论提纲：\n${bulletsText}`,
      `小组生态风格：${styleDesc}｜考生定位：即将参加 HKDSE 公开考试的同场考生`,
      prepNotes ? `考生备考笔记关键词：${prepNotes}` : '',
      histLines ? `已有讨论记录：\n${histLines}` : '',
      turnInstruction,
      paceInstruction,
      '【严格铁律】',
      `1. 一次只能有一位同学发言！peerTurns 数组长度必须严格等于 1，且唯一发言者必须是 peerId="${targetPeer.id}"（speakerLabel="${targetPeer.candidateCode} · ${targetPeer.name}"）。`,
      '2. 绝对禁止同时生成两位或多位同学的发言，也不要每轮一笔带过急速刷完 4 条议纲！',
      '仅输出单个合法 JSON 对象（无 Markdown 反引号）：',
      `{"peerTurns":[{"peerId":"${targetPeer.id}","speakerLabel":"${targetPeer.candidateCode} · ${targetPeer.name}","text":"2-3 natural spoken sentences replying directly to the group","zhSummary":"1句简洁中文大意"}],"coveredBullets":[],"coachTip":"针对考生下一次接话的1句精准DSE实战建议（中文）","suggestedStems":["符合当前语境可直接点用的地道 Part A 接话起手句1","接话起手句2","邀人/推进句3"]}`
    ].filter(Boolean).join('\n');

    const aiRes = await callDseAi({
      action: 'part_a_step',
      payload: {
        paper,
        groupStyle,
        prepNotes,
        turnHistory: turnHistory.slice(-10),
        coveredBullets: routing.nextCovered,
        activeBullets: routing.nextActive,
        studentTurn,
        remainingSec,
        passTurn,
        targetPeer: {
          id: targetPeer.id,
          candidateCode: targetPeer.candidateCode,
          name: targetPeer.name,
          zhTag: targetPeer.zhTag,
          reason: routing.reasonZh,
          targetBulletIdx: routing.targetBulletIdx,
          stayOnCurrentBullet: routing.stayOnCurrentBullet,
          advanceMode: routing.advanceMode,
          bulletTurnCount: targetStats.totalTurns,
          isLateStage: routing.isLateStage
        }
      },
      fallbackPrompt: prompt,
      convKey: 'dse_pa_' + paper.id + (sessionId ? '_' + sessionId : ''),
      parseFn: d => d && Array.isArray(d.peerTurns) && d.peerTurns.length,
      timeoutMs: 30000
    });
    if (aiRes.ok) {
      const rawFirst = aiRes.peerTurns[0];
      const matchedPeer = DSE_PEERS.find(p => p.id === rawFirst.peerId) || targetPeer;
      const enforcedPeer = (routing.sig.addressedPeer && rawFirst.peerId !== targetPeer.id) ? targetPeer : matchedPeer;
      const singleTurn = {
        peerId: enforcedPeer.id,
        speakerLabel: `${enforcedPeer.candidateCode} · ${enforcedPeer.name}`,
        text: rawFirst.text,
        zhSummary: rawFirst.zhSummary || '',
        bulletIdx: routing.targetBulletIdx
      };
      // 以当前轮后的深度状态重新校准：不允许 AI 越权提前把考生尚未充分展开的议纲标绿
      const afterDepth = analyzeBulletDepths(
        [...turnHistory, singleTurn],
        paper,
        '',
        routing.sig,
        remainingSec,
        totalDurationSec,
        routing.nextCovered,
        routing.nextActive,
        preferredBulletIdx
      );

      return {
        ok: true,
        aiLive: true,
        peerTurns: [singleTurn],
        selectedPeerId: enforcedPeer.id,
        currentBulletIdx: routing.targetBulletIdx,
        candidateBulletIdx: routing.depthState.candidateTargetIdx,
        stayOnCurrentBullet: routing.stayOnCurrentBullet,
        advanceMode: routing.advanceMode,
        routingReason: routing.reasonZh,
        activeBullets: afterDepth.nextActive,
        coveredBullets: afterDepth.nextCovered,
        coachTip: aiRes.coachTip || (routing.stayOnCurrentBullet
          ? `当前仍在深挖第 ${routing.targetBulletIdx + 1} 条议纲，建议先紧扣这一条补充生活实例或正反权衡。`
          : '建议先肯定刚才队友的某一个细节，再顺势拓展到下一条议纲。'),
        suggestedStems: Array.isArray(aiRes.suggestedStems) ? aiRes.suggestedStems.slice(0, 3) : [
          `Building on ${enforcedPeer.name}’s point, I think...`,
          'I see where you are coming from; however, shouldn’t we consider...?',
          'Jason, we haven’t heard your perspective yet—what do you think?'
        ]
      };
    }

    // ---------- 离线智能情境响应引擎 ----------
    return buildOfflinePartAResponse({
      paper,
      groupStyle,
      routing,
      studentTurn,
      passTurn,
      turnHistory,
      remainingSec,
      totalDurationSec,
      preferredBulletIdx
    });
  }

  function extractTopicKeywordPhrase(text, paper) {
    const en = extractCleanEnglishText(text);
    if (!en) return '';
    const words = (en.match(/[a-zA-Z'-]+/g) || []);
    if (words.length < 4) return '';
    if (/^(what do you think|how about you|your turn|over to you|i agree|yes|no|good point)\b/i.test(en) && words.length <= 6) {
      return '';
    }
    const firstClause = en.replace(/^(?:good point|that's a good point|yeah|yes|well|ok|okay)[.,!\s]+/i, '').split(/[.!?]/)[0].trim();
    if (!firstClause || firstClause.length < 12) return '';
    const snippet = firstClause.slice(0, 54);
    const formatted = /^I(?:\b|['’])/.test(snippet) ? snippet : (snippet.charAt(0).toLowerCase() + snippet.slice(1));
    return `your point about "${formatted}"`;
  }

  function buildOfflinePartAResponse({ paper, groupStyle, routing, studentTurn, passTurn, turnHistory, remainingSec, totalDurationSec, preferredBulletIdx }) {
    const bullets = (paper && Array.isArray(paper.partABullets)) ? paper.partABullets : [];
    const b0Speech = formatBulletForSpeech(bullets[0] || 'why this issue matters to teenagers', 0);
    const peer = routing.peer;
    const sig = routing.sig;
    const stimHook = extractStimulusHook(paper);
    const peerRound = routing.counts[peer.id] || 0;
    const isTop = groupStyle === 'top';
    const isDom = groupStyle === 'domineering';

    if (routing.isOpening) {
      const openText = isTop
        ? `Good afternoon, everyone! Let’s dive straight into ${paper.titleEn}. Looking at ${b0Speech}, the passage underscores real pressure points for Hong Kong teenagers—balancing short-term demands with long-term well-being. Candidate A, how do you see the core tension here?`
        : (isDom
          ? `Good afternoon, everyone! Let’s not waste time—on ${paper.titleEn}, starting with ${b0Speech}, the issue is obvious in Hong Kong right now. Candidate A, where do you stand first?`
          : `Good afternoon, everyone! Let’s kick off our discussion on ${paper.titleEn}. Looking at the first point—${b0Speech}—I think students in Hong Kong notice the everyday impact right away. Candidate A, what are your initial thoughts on this?`);
      return {
        ok: true,
        aiLive: false,
        peerTurns: [
          {
            peerId: peer.id,
            speakerLabel: `${peer.candidateCode} · ${peer.name}`,
            text: openText,
            zhSummary: isDom
              ? 'Bosco 节奏紧凑直接抛题，请你围绕第 1 条议纲亮明最初立场。'
              : (isTop ? 'Bosco 从深层张力切入第 1 条议纲，向你发起思辨抛球。' : `${peer.name} 率先破冰并切入第 1 条议纲，先留出讨论空间等你回应。`),
            bulletIdx: 0
          }
        ],
        selectedPeerId: peer.id,
        currentBulletIdx: 0,
        candidateBulletIdx: null,
        stayOnCurrentBullet: true,
        advanceMode: 'deepen',
        routingReason: routing.reasonZh,
        activeBullets: [0],
        coveredBullets: [],
        coachTip: `${peer.name} 刚围绕第 1 条议纲破冰！建议先肯定或回应他提到的要点（Building on ${peer.name}’s point...），补充一个香港日常例子。`,
        suggestedStems: [
          `Building on ${peer.name}’s point, I completely agree because in Hong Kong...`,
          `That’s a solid start, ${peer.name}. I’d also add that...`,
          'I see your angle, though from a practical perspective...'
        ]
      };
    }

    const tIdx = routing.targetBulletIdx;
    const isWrapUp = Boolean(routing.isLateStage);
    const refPhrase = extractTopicKeywordPhrase(studentTurn, paper);
    const activeIdx = (!isWrapUp && tIdx >= 3) ? Math.min(2, Math.max(0, bullets.length - 2)) : tIdx;
    const cleanedBullet = formatBulletForSpeech(bullets[activeIdx] || bullets[1] || 'practical implications', activeIdx);
    const stayHere = Boolean(routing.stayOnCurrentBullet);

    let replyText = '';
    let zhSummary = '';
    let coachTip = '';
    let stems = [];

    if (isWrapUp) {
      if (peer.id === 'chloe') {
        replyText = isTop
          ? `Before we wrap up, we should synthesize our consensus carefully. Granted that different stakeholders have competing priorities, a phased pilot coupled with clear review criteria addresses both feasibility and fairness. Shall we finalize that as our main recommendation?`
          : `Looking at how much ground we’ve covered, I think we should start pulling our ideas together. If we pair practical guidelines with realistic support for students, the plan becomes much easier to sustain. Do we all agree on that direction?`;
        zhSummary = 'Chloe 协助梳理全组共识，提醒用“分层试行 + 清晰标准”收束讨论。';
      } else if (peer.id === 'jason') {
        replyText = `Before time runs out, I just want to add one small thing—making sure students’ voices are actually heard when schools evaluate the plan. Otherwise, even a good policy might feel distant. Does that sound fair to include in our conclusion?`;
        zhSummary = 'Jason 在收尾前补充“重视学生反馈”视角，呼吁纳入最终结论。';
      } else {
        replyText = isDom
          ? `Wait—let’s lock in our final conclusion quickly before the bell! Clearly, combining firm guidelines with practical follow-up is the strongest takeaway here. Candidate A, would you wrap up our final agreement?`
          : `We’ve touched on most of the key angles now, so let’s check if there is anything else important before wrapping up. Combining practical action with balanced support seems to be our shared view—Candidate A, how would you summarize our takeaway?`;
        zhSummary = 'Bosco 提示进入收尾阶段，邀请你汇总全组共识。';
      }
      coachTip = '讨论已进入收尾阶段！建议用 “To pull everyone’s ideas together...” 总结 2 点核心共识并确认有无遗漏。';
    } else if (sig.isHandoffOnly || passTurn) {
      if (peer.id === 'chloe') {
        const chloePassPool = isTop
          ? [
              `I’ll pick up right on ${cleanedBullet}. ${stimHook ? `Echoing the passage’s observation that "${stimHook.slice(0, 72)}..." ` : ''}the deeper tension here lies between immediate convenience and long-term sustainability. How should schools prioritize limited resources on this point?`,
              `Staying on ${cleanedBullet} for a moment—good intentions alone rarely overcome structural barriers like packed Hong Kong timetables or uneven student motivation. Shouldn’t we weigh the trade-offs carefully before moving on?`
            ]
          : [
              `Sure, let’s unpack ${cleanedBullet} a bit further! I think the key challenge on this point is balancing student needs with practical limits like heavy workloads and busy daily schedules in Hong Kong. Do you think that constraint is easy to overcome?`,
              `Happy to add another angle on ${cleanedBullet}. Before we move on, we also need to check whether schools and families have enough time to support this. Jason, or Candidate A, would you add an example here?`
            ];
        replyText = chloePassPool[peerRound % chloePassPool.length];
        zhSummary = stayHere
          ? `Chloe 继续围绕第 ${activeIdx + 1} 条议纲追问可行性与现实约束。`
          : `Chloe 接过话头深化第 ${activeIdx + 1} 条议纲并准备承接后续讨论。`;
        coachTip = `目前仍在充分讨论第 ${activeIdx + 1} 条议纲，可顺着 Chloe 的“现实约束/时间冲突”给出你的例子或看法。`;
      } else if (peer.id === 'jason') {
        const jasonPassPool = isDom
          ? [
              `Um, staying on ${cleanedBullet}—I worry that pushing too hard at once might stress ordinary students out even more. Maybe starting with a gentle trial is safer?`,
              `Sorry to chime in softly on ${cleanedBullet}, but most classmates I know just want something simple they can actually follow each week. What do you think, Candidate A?`
            ]
          : [
              `Thanks for letting me add to ${cleanedBullet}! Personally, I feel small, realistic steps matter far more than strict rules here—otherwise teenagers feel pressured instead of motivated. Does everyone else see that too?`,
              `I can share a student angle on ${cleanedBullet} as well. Even a short weekly habit or friendly peer reminder can make a noticeable difference for shy classmates. Candidate A, would you agree before we turn to the next point?`
            ];
        replyText = jasonPassPool[peerRound % jasonPassPool.length];
        zhSummary = `Jason 围绕第 ${activeIdx + 1} 条议纲从普通学生心态补充视角。`;
        coachTip = `Jason 刚就第 ${activeIdx + 1} 条发表温和观点！建议先肯定他（That’s a thoughtful point, Jason...）再展开你的回应。`;
      } else {
        const boscoPassPool = isDom
          ? [
              `Alright, let’s dig deeper into ${cleanedBullet}! We shouldn’t skim over it too fast—in Hong Kong, only clear expectations actually shift student habits. Candidate A, where do you stand on this point?`,
              `Let’s test this angle on ${cleanedBullet} a little more! Talking broadly without specific campus reasons won’t convince anyone—what concrete example supports your view?`
            ]
          : (isTop
            ? [
                `Let’s examine ${cleanedBullet} from another angle first. In Hong Kong’s competitive climate, we need to distinguish surface-level impressions from real underlying causes. Where do you see the biggest leverage point here?`,
                `Digging deeper into ${cleanedBullet}, I’d argue peer influence plays a much larger role than passive notices. How convincing does that feel to the group?`
              ]
            : [
                `Let’s explore ${cleanedBullet} a bit more before jumping ahead! Looking closely at Hong Kong campus life, students react very differently depending on exam timing and peer habits. Candidate A, what’s your take on this part?`,
                `Happy to add another detail on ${cleanedBullet}. When teachers and students look at this from daily school experience, one clear challenge stands out right away. Shall we hear your view before moving on?`
              ]);
        replyText = boscoPassPool[peerRound % boscoPassPool.length];
        zhSummary = `${peer.name} 继续留在第 ${activeIdx + 1} 条议纲拓展交锋细节。`;
        coachTip = `${peer.name} 仍在第 ${activeIdx + 1} 条深入追问，趁现在直接阐述你的理由和例子就能充分拿下这一条！`;
      }
    } else if (peer.id === 'jason') {
      const lead = sig.addressedPeer === 'jason'
        ? `Thanks for asking me, Candidate A! `
        : `I really appreciate ${refPhrase || 'that thoughtful perspective'}, Candidate A. `;
      const jasonPool = isDom
        ? [
            `${lead}When we look closely at ${cleanedBullet}, I still feel starting with small, low-pressure steps helps ordinary students adjust without feeling overwhelmed—what do you think?`,
            `${lead}Even though everyone wants quick answers on ${cleanedBullet}, giving students space to adapt gradually seems much more realistic to me.`
          ]
        : (isTop
          ? [
              `${lead}From a grassroots student perspective on ${cleanedBullet}, psychological buy-in is often overlooked. Listening to quieter classmates first lets us test assumptions thoroughly—does that strike a sensible balance?`,
              `${lead}Building on that point in ${cleanedBullet}, initiatives work far better when they feel supportive rather than prescriptive, especially for Form 5 students juggling heavy deadlines.`
            ]
          : [
              `${lead}From an ordinary student’s point of view on ${cleanedBullet}, realistic steps feel much less overwhelming than sudden demands. Maybe friendly peer encouragement gets everyone involved naturally—what do you think?`,
              `${lead}Staying on ${cleanedBullet}, I’ve seen classmates respond much better when friends join in together rather than being forced. Would you agree with that angle?`
            ]);
      replyText = jasonPool[peerRound % jasonPool.length];
      zhSummary = sig.addressedPeer === 'jason'
        ? `Jason 响应你的点名，围绕第 ${activeIdx + 1} 条提出务实温和看法。`
        : `Jason 顺势呼应你在第 ${activeIdx + 1} 条的观点，补充学生心态视角。`;
      coachTip = '你与内向组员 Jason 建立了良好互动！可根据节奏继续深化或汇总视角切向下一条议纲。';
    } else if (peer.id === 'chloe') {
      const ack = refPhrase ? `I take ${refPhrase}, Candidate A—it highlights an important angle. ` : `That’s a very valid point, Candidate A. `;
      const chloePool = isTop
        ? [
            `${ack}At the same time, examining ${cleanedBullet}, we have to weigh real-world trade-offs like workload, fairness across different student groups, and sustainability. How should we address that tension?`,
            `${ack}Yet looking deeper into ${cleanedBullet}, short-term enthusiasm often fades once exam pressure mounts. Shouldn’t we probe why that happens before we move on?`
          ]
        : (isDom
          ? [
              `${ack}Still, Bosco’s push for speed aside, on ${cleanedBullet} we cannot ignore practical constraints like tight timetables and uneven resources in Hong Kong. Wouldn’t a balanced view avoid backlash?`,
              `${ack}Hold on—before rushing past ${cleanedBullet}, let’s check how this plays out across different school days.`
            ]
          : [
              `${ack}Looking deeper into ${cleanedBullet}, I wonder whether practical constraints—such as packed schedules or heavy homework in Hong Kong—might complicate things unless we set clear priorities. Don’t you think so?`,
              `${ack}To build further on ${cleanedBullet}, another factor is consistency: students’ habits differ a lot between weekdays and exam periods. How do you see that difference?`
            ]);
      replyText = chloePool[peerRound % chloePool.length];
      zhSummary = `Chloe 冷静承接你在第 ${activeIdx + 1} 条的发言，从约束与权衡角度深入追问。`;
      coachTip = stayHere
        ? `Chloe 针对第 ${activeIdx + 1} 条提出了约束/权衡视角，继续接一句话即可把本条议纲打牢！`
        : 'Chloe 补充了现实执行约束，你可以总结并提出折中观点，或点名 Jason 后进入下一条议纲。';
    } else {
      // bosco
      const ack = refPhrase ? `Building on ${refPhrase}, ` : `I see what you mean, Candidate A—`;
      if (isDom) {
        const domPool = [
          `${ack}honestly I think we haven’t stressed enough urgency on ${cleanedBullet}! In a fast-paced city like Hong Kong, vague ideas rarely shift habits quickly. What’s your direct view on that?`,
          `${ack}let’s press further on ${cleanedBullet}—half-measures won’t move the needle when DSE students are already this busy! What concrete point would persuade sceptics?`
        ];
        replyText = domPool[peerRound % domPool.length];
        zhSummary = `【压迫组挑战】Bosco 就第 ${activeIdx + 1} 条继续追问强硬立场，等你折中调停！`;
        coachTip = 'Bosco 抛出了较强硬质疑！可用 “While I see your point, …” 给出礼貌肯定 + 务实折中回应。';
      } else if (isTop) {
        const topPool = [
          `${ack}that sharpens our view on ${cleanedBullet}. In Hong Kong’s high-pressure context, separating surface symptoms from root causes is essential here. Candidate A, which factor do you think carries more weight?`,
          `${ack}pushing further on ${cleanedBullet}, we should also weigh short-term relief against long-term habits. What example from school life proves that?`
        ];
        replyText = topPool[peerRound % topPool.length];
        zhSummary = `【冲星组进阶】Bosco 围绕第 ${activeIdx + 1} 条展开根因与长短期对比追问。`;
        coachTip = '冲星组追问深入！可用 “Granted that…, …” 对比长短期影响以展示 Band 6–7 思辨深度。';
      } else {
        const balPool = [
          `${ack}that connects directly to ${cleanedBullet}. In Hong Kong’s fast-paced school life, this affects students both academically and socially on a daily basis. Candidate A, have you noticed another example of this?`,
          `${ack}digging a bit more into ${cleanedBullet}, listening to different classmates shows how varied their priorities are. Which aspect seems most convincing to you?`
        ];
        replyText = balPool[peerRound % balPool.length];
        zhSummary = `Bosco 承接你的第 ${activeIdx + 1} 条发言并引导继续举例深化。`;
        coachTip = stayHere
          ? `Bosco 正引导你继续充实第 ${activeIdx + 1} 条细节，补一个校园例子即可点亮完成！`
          : 'Bosco 已把第 1 阶段要点承接完毕，可顺势点名同伴或主动带出下一条议纲。';
      }
    }

    const peerTurn = {
      peerId: peer.id,
      speakerLabel: `${peer.candidateCode} · ${peer.name}`,
      text: replyText,
      zhSummary,
      bulletIdx: tIdx
    };

    const afterDepth = analyzeBulletDepths(
      [...(Array.isArray(turnHistory) ? turnHistory : []), peerTurn],
      paper,
      '',
      sig,
      remainingSec,
      totalDurationSec,
      routing.nextCovered,
      routing.nextActive,
      preferredBulletIdx
    );

    if (isWrapUp) {
      stems = [
        'To pull everyone’s ideas together, we seem to agree on combining...',
        'Before we wrap up, is there anything else important we haven’t covered?',
        `Echoing ${peer.name}’s summary, a balanced pilot plan looks most feasible.`
      ];
    } else {
      const otherPeer = DSE_PEERS.find(p => p.id !== peer.id && routing.counts[p.id] === 0) || DSE_PEERS.find(p => p.id !== peer.id);
      stems = [
        `Building on ${peer.name}’s point, I think a practical angle is...`,
        'For example, in Hong Kong secondary schools, students often...',
        `${otherPeer ? otherPeer.name : 'Jason'}, we haven’t heard your take on this yet—what do you think?`
      ];
    }

    return {
      ok: true,
      aiLive: false,
      peerTurns: [peerTurn],
      selectedPeerId: peer.id,
      currentBulletIdx: tIdx,
      candidateBulletIdx: routing.depthState.candidateTargetIdx,
      stayOnCurrentBullet: stayHere,
      advanceMode: routing.advanceMode,
      routingReason: routing.reasonZh,
      activeBullets: afterDepth.nextActive,
      coveredBullets: afterDepth.nextCovered,
      coachTip,
      suggestedStems: stems
    };
  }

  Object.assign(D, {
    generateCustomPaper,
    detectCoveredBulletsFromText,
    detectBulletFocusFromText,
    analyzeBulletDepths,
    selectNextPartASpeaker,
    stepPartADiscussion
  });

  Object.assign(_NS, { stepPartADiscussion, extractTopicKeywordPhrase, buildOfflinePartAResponse });
})(window);
