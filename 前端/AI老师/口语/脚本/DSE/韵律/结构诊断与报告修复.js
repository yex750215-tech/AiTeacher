/**
 * DSE Part B/模考结构诊断与报告自愈器 (前端/AI老师/口语/脚本/DSE/韵律/结构诊断与报告修复.js)
 */
(function (global) {
  'use strict';
  const D = global.DseEngine;
  const getPaperById = (...a) => D.getPaperById(...a);
  const _NS = (D._prosody = D._prosody || {});

  const OLD_HARDCODED_MODEL_TURN_RE = _NS.OLD_HARDCODED_MODEL_TURN_RE;
  const analyzeSentenceProsody = (...a) => _NS.analyzeSentenceProsody(...a);
  const cleanRealUtterances = (...a) => _NS.cleanRealUtterances(...a);
  const detectHomeworkAutoTags = (...a) => _NS.detectHomeworkAutoTags(...a);
  const formatUpgradeTierTag = (...a) => _NS.formatUpgradeTierTag(...a);
  const resolveReportTargetProfile = (...a) => _NS.resolveReportTargetProfile(...a);
  const buildCalibratedPartAModelTurn = (...a) => _NS.buildCalibratedPartAModelTurn(...a);
  const buildReportProsodyItems = (...a) => _NS.buildReportProsodyItems(...a);
  const compareShadowReading = (...a) => _NS.compareShadowReading(...a);
  const mergeAutoStatsFromClips = (...a) => _NS.mergeAutoStatsFromClips(...a);
  const enrichDomainsCoaching = (...a) => _NS.enrichDomainsCoaching(...a);
  const buildCalibratedPartBScript = (...a) => _NS.buildCalibratedPartBScript(...a);
  const enrichUpgradesList = (...a) => _NS.enrichUpgradesList(...a);
  const buildReportSamples = (...a) => _NS.buildReportSamples(...a);

  function enrichPartBStructureXray(report, { mode = '', utterances = [], autoTags = null } = {}) {
    if (!report || typeof report !== 'object') return null;
    const isPartB = /part\s*b/i.test(String(mode || report.mode || ''));
    if (!isPartB && !report.structureXray) return null;

    const cleanUtts = cleanRealUtterances(utterances);
    const rawTranscript = cleanRealUtterances([report.transcript])[0] || '';
    const joined = String(rawTranscript || cleanUtts.join(' ') || '').trim();
    const low = joined.toLowerCase();
    const words = low.match(/[a-z]+(?:['’-][a-z]+)*/g) || [];
    const wordCount = words.length;
    const durationSec = Number(report.durationSec || (report.partBStats && report.partBStats.durationSec) || 0);
    const isZero = wordCount === 0 || !!(autoTags && autoTags.noSpeech);
    const profile = resolveReportTargetProfile(report);
    const nextTag = formatUpgradeTierTag(profile.primaryBand);

    const raw = report.structureXray && typeof report.structureXray === 'object' ? report.structureXray : {};
    const validObj = (v) => v && typeof v === 'object' && v.diagnosis && v.status;
    if (!isZero && validObj(raw.opening) && validObj(raw.body) && validObj(raw.closing)) {
      return {
        opening: { ...raw.opening, tone: raw.opening.tone || 'ok' },
        body: { ...raw.body, tone: raw.body.tone || 'ok' },
        closing: { ...raw.closing, tone: raw.closing.tone || 'ok' }
      };
    }

    const sentences = joined ? joined.split(/[.!?]+/).map(s => s.trim()).filter(Boolean) : [];
    const firstSent = sentences[0] || '';
    const lastSent = sentences[sentences.length - 1] || '';
    const firstExcerpt = firstSent ? `“${firstSent.slice(0, 68)}${firstSent.length > 68 ? '…' : ''}”` : '';
    const lastExcerpt = lastSent ? `“${lastSent.slice(0, 68)}${lastSent.length > 68 ? '…' : ''}”` : '';

    const dm = report.domains || {};
    const commScore = Number((dm.communication && dm.communication.score) || 0);
    const vocabScore = Number((dm.vocabulary && dm.vocabulary.score) || 0);
    const ideasScore = Number((dm.ideas && dm.ideas.score) || 0);

    const hasStance = /\b(believe|think|prefer|view|agree|disagree|depends|certainly|absolutely|personally|practical|better|essential|should|must|if i were|while|in my opinion)\b/i.test(firstSent || joined);
    const hasReason = /\b(because|since|as a result|therefore|thus|so that|helps?|allows?|prevents?|leads? to|due to)\b/i.test(low);
    const hasExample = /\b(for example|for instance|such as|like|school|campus|parent|parents|teacher|classroom|class|study|hong kong|teenager|student|locker|timetable|homework)\b/i.test(low);
    const hasConcession = /\b(however|although|though|granted|admittedly|while|whereas|nonetheless|nevertheless|on the other hand|despite|but|rather than|instead of)\b/i.test(low);
    const hasClosingMarker = /\b(all in all|ultimately|therefore|in short|in conclusion|overall|to sum up|in the long run)\b/i.test(lastSent.toLowerCase());

    const buildOpening = () => {
      if (isZero) {
        return {
          status: '未开口',
          tone: 'bad',
          diagnosis: '前 10 秒未检测到有效英文破题输出（0 词），考官无法判断你的立意方向。',
          tip: '先用 “Personally, I think… because…” 在 5 秒内直接亮明态度，消除 0 词空白。'
        };
      }
      if (wordCount < 25 || !hasStance) {
        return {
          status: hasStance ? '破题偏短' : '定调偏弱',
          tone: 'warn',
          diagnosis: hasStance
            ? `开场首句（${firstExcerpt}）虽有基本表态，但全篇有效英文仅 ${wordCount} 词，信息量单薄。`
            : `开场首句（${firstExcerpt}）缺少明确立场词，前 10 秒切题倾向不够鲜明。`,
          tip: `面向 ${nextTag} 建议：首句直接采用「表态 + 简短原因」开场（如 “Personally, I believe… because…”）。`
        };
      }
      if (commScore >= 6 && vocabScore >= 6) {
        return {
          status: '破题优异',
          tone: 'good',
          diagnosis: `首句（${firstExcerpt}）迅速切题并确立鲜明立场，语言精准度与控场感均达高阶水平。`,
          tip: '继续保持“首句定调”优势，可在核心立场词加重读并留 0.3s 意群停顿。'
        };
      }
      return {
        status: commScore >= 5 ? '破题清晰' : '基本切题',
        tone: 'ok',
        diagnosis: `首句（${firstExcerpt}）能够切入问题并交代基本立场；${vocabScore <= 4 ? '但句式和选词仍偏基础常见表达。' : '建议进一步凝练开场句式张力。'}`,
        tip: `冲刺 ${nextTag}：开场可直接点明核心对比维度或原因，让首句更有说服力。`
      };
    };

    const buildBody = () => {
      if (isZero) {
        return {
          status: '内容缺失',
          tone: 'bad',
          diagnosis: '中段 35 秒展开区无有效英文输出（0 词），缺少理由推导与事例。',
          tip: '准备「because（原因）+ for example（香港校园/日常事例）」两步骨架，先说足 30–50 词。'
        };
      }
      if (wordCount < 38 || (!hasExample && !hasConcession)) {
        return {
          status: wordCount < 25 ? '展开不足' : '论证单薄',
          tone: wordCount < 25 ? 'bad' : 'warn',
          diagnosis: `实录有效英文 ${wordCount} 词（耗时 ${durationSec || '—'} 秒），${hasReason ? '虽含基础原因说明，但' : '缺少因果剖析，且'}${!hasExample && !hasConcession ? '既无具体生活/校园事例，也缺少反面让步权衡。' : (!hasExample ? '缺少具体校园/日常场景例子落地。' : '缺少反面考量或对比视角。')}`,
          tip: `升档至 ${nextTag}：用「原因（because）→ 具体生活事例（for example）→ 对比转折（however）」把中段稳步扩充至 60–90 词。`
        };
      }
      if (ideasScore >= 6 && hasExample && hasConcession) {
        return {
          status: '展开扎实',
          tone: 'good',
          diagnosis: `中段输出约 ${wordCount} 词，同时具备因果说明、具体生活/校园例证与让步对比推演，思辨层次清晰。`,
          tip: '可在例证末尾补充方案执行细节或长远影响，稳步冲刺最高档。'
        };
      }
      return {
        status: (hasExample && hasConcession) ? '展开达标' : '建议补强',
        tone: (hasExample && hasConcession) ? 'ok' : 'warn',
        diagnosis: (hasExample && hasConcession)
          ? `中段输出约 ${wordCount} 词，已具备例证与转折意识，但细节具体度与高阶词伙密度仍有提升空间。`
          : (!hasExample
            ? `中段输出约 ${wordCount} 词，偏重抽象说理而缺少具体校园/生活场景事例。`
            : `中段输出约 ${wordCount} 词且含日常事例，但偏单边论述、缺少反面让步对比。`),
        tip: `冲刺 ${nextTag}：${!hasExample ? '补入 1 个具象香港学生日常事例' : (!hasConcession ? '补入 1 句反面权衡（While / Although…）' : '把概括性例子细化为具体校情做法')}。`
      };
    };

    const buildClosing = () => {
      if (isZero) {
        return {
          status: '缺少收尾',
          tone: 'bad',
          diagnosis: '末段无总结收束表达（0 词），未形成「立场—论证—结论」闭环。',
          tip: '最后 8 秒用 “Overall / All in all, …” 完成一句自然收尾。'
        };
      }
      if (durationSec > 0 && durationSec < 28) {
        return {
          status: '结束过早',
          tone: 'warn',
          diagnosis: `作答仅 ${durationSec} 秒（共 ${wordCount} 词）即结束，距 40–55 秒理想时长尚余较大空间，尾句（${lastExcerpt}）未及总结升华。`,
          tip: '讲完中段事例后补 1 句 “All in all / Overall, …” 重申立场，把时长稳在 40–55 秒。'
        };
      }
      if (durationSec >= 59) {
        return {
          status: hasClosingMarker ? '卡点完成' : '收尾偏赶',
          tone: hasClosingMarker ? 'ok' : 'warn',
          diagnosis: `用时 ${durationSec} 秒已贴近 60 秒上限，尾句（${lastExcerpt}）${hasClosingMarker ? '虽带出总结词但节奏偏紧。' : '缺少明确总结词，易在计时归零时仓促截断。'}`,
          tip: '将中段精简至 42–45 秒完成，预留最后 8–10 秒从容收束。'
        };
      }
      if (hasClosingMarker && durationSec >= 38 && durationSec <= 58) {
        return {
          status: commScore >= 5 ? '收束完整' : '具备收束',
          tone: commScore >= 6 ? 'good' : 'ok',
          diagnosis: `整体用时 ${durationSec} 秒落在 40–55 秒黄金区间，尾句（${lastExcerpt}）借助总结信号词自然回扣立场。`,
          tip: `冲刺 ${nextTag}：结尾可在重申立场基础上点出一句长远影响或现实意义。`
        };
      }
      return {
        status: '收束偏平',
        tone: 'warn',
        diagnosis: `${durationSec >= 38 ? `整体用时 ${durationSec} 秒，` : `当前用时 ${durationSec || '—'} 秒，`}尾句（${lastExcerpt}）停留在局部陈述，缺少 “All in all / Overall / Ultimately” 等显性总结信号词。`,
        tip: `最后 8 秒补上一句显性总结（如 “All in all, …”），令结构闭环更清晰。`
      };
    };

    return {
      opening: buildOpening(),
      body: buildBody(),
      closing: buildClosing()
    };
  }

  function enrichMockSectionDiagnostics(report, { paper = null, paUtterances = null, pbUtterance = null, autoTags = null } = {}) {
    if (!report || typeof report !== 'object') return null;
    const isMock = !report.mode || (report.partAStats && report.partBStats);
    if (!isMock) return null;

    const pa = report.partAStats || {};
    const pb = report.partBStats || {};
    const turns = Number(pa.turns || 0);
    const peerLinks = Number(pa.peerLinks || 0);
    const paperBullets = Array.isArray(paper && paper.partABullets) ? paper.partABullets : [];
    const covered = Number(pa.bulletsCovered || 0);
    const total = Number(pa.bulletsTotal || paperBullets.length || 4);
    const coveredBulletTexts = Array.isArray(pa.coveredBulletTexts) && pa.coveredBulletTexts.length
      ? pa.coveredBulletTexts
      : paperBullets.slice(0, Math.min(covered, paperBullets.length));
    const missedBulletTexts = Array.isArray(pa.missedBulletTexts) && pa.missedBulletTexts.length
      ? pa.missedBulletTexts
      : paperBullets.slice(Math.min(covered, paperBullets.length));

    const rawPb = String(pb.transcript || pbUtterance || '').trim();
    const pbIsZero = !rawPb || /^\(Candidate/.test(rawPb);
    const pbText = pbIsZero ? '' : rawPb;

    let resolvedPaUtts = Array.isArray(paUtterances) ? paUtterances.map(x => String(x || '').trim()).filter(Boolean) : [];
    if (!resolvedPaUtts.length && turns > 0 && Array.isArray(report.studentSentences)) {
      const lowPb = pbText.toLowerCase();
      resolvedPaUtts = report.studentSentences
        .map(x => String(x || '').trim())
        .filter(u => u && !/^\(Candidate/.test(u) && (!lowPb || u.toLowerCase() !== lowPb))
        .slice(0, turns);
    }

    const paJoined = resolvedPaUtts.join(' ').trim();
    const paWords = pa.wordCount != null
      ? Number(pa.wordCount)
      : (paJoined.toLowerCase().match(/[a-z'-]+/g) || []).length;
    const avgWords = pa.avgWordsPerTurn != null
      ? Number(pa.avgWordsPerTurn)
      : (turns ? Math.round(paWords / turns) : 0);
    const invitedPeers = Array.isArray(pa.invitedPeers) && pa.invitedPeers.length
      ? pa.invitedPeers
      : ['Bosco', 'Chloe', 'Jason'].filter(n => new RegExp(`\\b${n}\\b`, 'i').test(paJoined));
    const paQuote = String(pa.sampleQuote || resolvedPaUtts.slice().sort((a, b) => b.length - a.length)[0] || '').trim().slice(0, 100);
    const paHasEcho = /\b(agree|disagree|building on|echo|fair point|good point|like .* said)\b/i.test(paJoined);
    const paHasInvite = /\b(what do you think|how about|your take|your view|do you agree)\b/i.test(paJoined);
    const paHasComplex = /\b(although|however|while|whereas|granted|rather than|on the other hand|therefore|despite)\b/i.test(paJoined);
    const paLexHits = Number(pa.lexHits || 0);
    const groupStyleLabel = report.groupStyle === 'domineering'
      ? '抢话压迫组'
      : (report.groupStyle === 'top' ? '冲星尖子组' : '均衡友好组');

    const rawAiPa = String(report.partAReview || '').trim();
    const isGenericPa = !rawAiPa || /与 Bosco、Chloe、Jason 互动时注意“先简评再递进”/.test(rawAiPa);

    let paTone = 'ok';
    let paBadge = '表现良好';
    let paSummary = '';
    let paObservations = [];
    let paSuggestions = [];

    if (turns === 0) {
      paTone = 'warn';
      paBadge = '未开口';
      paSummary = `本场 Part A（${groupStyleLabel}）未检测到你的有效英文发言（个人发言 0 轮 / 约 0 词），仅由同组 AI 考生推进讨论（议纲勾选 ${covered}/${total} 项${missedBulletTexts[0] ? `，未覆盖如「${missedBulletTexts[0]}」` : ''}）。由于缺少真实口语产出与小组互动证据，直接触发 HKEAA Communication 与 Ideas 低分档限制。`;
      paObservations = [
        `发言与语流实况：全程个人发言 0 轮（约 0 词），考官在 Part A 无法采集语音流利度与句式样本，Part B 亦随之以基础档开题。`,
        `互动策略缺失：未对 Bosco、Chloe 或 Jason 的观点作出回应、质疑或点名抛球，Communication strategies 缺乏发起与维持交流记录。`,
        `议纲推进归属：全组共推进 ${covered}/${total} 项要点${missedBulletTexts.length ? `，仍有「${missedBulletTexts.slice(0, 2).join('」「')}」等议纲未由你切入补充` : ''}。`
      ];
      paSuggestions = [
        `开场 30 秒破冰急救：先用简单句顺势承接 Bosco（“I agree with Bosco that…, and I’d add one practical point.”），先把发言轮次稳在 2 轮以上。`,
        `最稳妥的互动加分动作：每次发言结尾顺手邀请内向队友 Jason（“Jason, what’s your take on this?”），立即激活双向策略得分。`,
        `${missedBulletTexts[0] ? `下场可直接从遗漏议纲「${missedBulletTexts[0]}」切入，用“原因 + 港校例子”补足 45–60 词。` : '按提纲 1–4 顺序每轮补充 1 个香港日常事例，避免全程静默旁听。'}`
      ];
    } else if (turns === 1 || (paWords > 0 && paWords < 40)) {
      paTone = 'warn';
      paBadge = '产出偏少';
      paSummary = `本场 Part A（${groupStyleLabel}）你共发言 ${turns} 轮${paWords ? `（约 ${paWords} 词，均轮 ${avgWords} 词）` : ''}，主动呼应/邀人 ${peerLinks} 次、议纲覆盖 ${covered}/${total} 项。虽已迈出开口第一步，但论点展开长度与多轮交锋密度偏薄，尚难支撑 Band 4–5 及以上评定。`;
      paObservations = [
        `单轮篇幅与例证：完成 ${turns} 轮发言${paWords ? `（累计约 ${paWords} 词）` : ''}${paQuote ? `，代表表达：“${paQuote}${paQuote.length >= 100 ? '…' : ''}”` : ''}；信息偏短，缺少展开后的校园细节或对比权衡。`,
        `队友联动状况：${peerLinks > 0 ? `检测到 ${peerLinks} 次呼应动作${invitedPeers.length ? `（提及 ${invitedPeers.join('、')}）` : ''}` : '暂未检测到明确承接队友姓名或发问抛球'}${paHasInvite ? '，具备邀人互动意识。' : '，以单向陈述为主，缺少向同学抛球确认共识的动作。'}`,
        `议纲覆盖情况：讨论覆盖 ${covered}/${total} 项要点${missedBulletTexts.length ? `，遗漏要点包括「${missedBulletTexts.slice(0, 2).join('」「')}」` : '，与小组主线保持一致'}。`
      ];
      paSuggestions = [
        `采用“先简评 + 再延展”两步句式：先用 1 句承接上一位同学（“Building on ${invitedPeers[0] || 'Chloe'}’s point…”），再用 “For example / However” 拉长至每轮 25–35 词。`,
        `${paHasInvite ? '保持点名邀人优势，并在末段用 “Shall we agree on…” 尝试总结共识。' : '下场至少主动点名 1 次沉默队友（“Jason, do you think this is feasible?”），快速拉升 Communication 档位。'}`,
        `${missedBulletTexts[0] ? `注意用过渡句把讨论带向未覆盖的「${missedBulletTexts[0]}」，展示统筹推进能力。` : '争取全场保持 3 轮以上连贯轮流发言，巩固 70+ 词稳定输出。'}`
      ];
    } else {
      const isStrongPa = turns >= 3 && (paWords >= 75 || (paWords === 0 && peerLinks >= 2)) && peerLinks >= 2;
      paTone = isStrongPa ? 'good' : 'ok';
      paBadge = isStrongPa ? '互动扎实' : '推进达标';
      paSummary = `本场 Part A（${groupStyleLabel}）你完成 ${turns} 轮有效讨论${paWords ? `（累计约 ${paWords} 词，均轮 ${avgWords} 词）` : ''}，主动呼应/邀人 ${peerLinks} 次并推动覆盖 ${covered}/${total} 项议纲。${isStrongPa ? '多轮承接自然且兼具论证纵深，展现出较成熟的考场控场力。' : '能稳步融入四人轮流交流，但在高阶让步论证或主动邀人控场上仍有冲星空间。'}`;
      paObservations = [
        `发言体量与质量：输出 ${turns} 轮${paWords ? `共约 ${paWords} 词` : ''}${paQuote ? `（如：“${paQuote}${paQuote.length >= 100 ? '…' : ''}”）` : ''}；${paHasComplex ? '能运用转折/让步结构（however / although / while 等）展示双边权衡' : '句式以直接因果为主，尚少使用高阶让步复句'}${paLexHits >= 2 ? `，命中 ${paLexHits} 组高阶表达` : ''}。`,
        `同伴协同与控场：${invitedPeers.length ? `成功联动了 ${invitedPeers.join('、')}` : `共完成 ${peerLinks} 次回应承接`}；${paHasEcho ? '能够顺势接话而非自说自话，' : '接话过渡可更显性化，'}${paHasInvite ? '并能主动提问抛球带动沉默组员。' : '但较少在发言末尾主动点名提问，容易错失 Communication 高分亮点。'}`,
        `议纲覆盖与笔记转化：已推动覆盖 ${covered}/${total} 项议纲${coveredBulletTexts.length ? `（如「${coveredBulletTexts[0]}」）` : ''}${missedBulletTexts.length ? `；尚余「${missedBulletTexts.slice(0, 2).join('」「')}」未及展开` : '，4 项讨论提纲全部推进到位'}。`
      ];
      paSuggestions = [
        `${paHasInvite ? '保持精准抛球习惯，并留意在最后 1 分钟主动归纳小组共识（“To pull our ideas together…”），稳锁 Band 6–7。' : '每轮发言结束前多加半句点名邀人（“Jason, we haven’t heard your view yet—what do you think?”），直接打通 Communication 5*–5**。'}`,
        `${paHasComplex ? '继续强化即时重述（rephrase）能力，用不同高阶词汇总结队友分歧，展现 Vocabulary Band 6+ 广度。' : '尝试把普通转折升级为 “Granted that…, … nonetheless strikes a better balance” 等让步句式，立即拉升思辨质感。'}`,
        `${missedBulletTexts[0] ? `下场注意预留时间主动切入遗漏点「${missedBulletTexts[0]}」，确保全组议纲零死角。` : '在抢话或偏题情境下，可练习用 “That’s fair, though coming back to the third point…” 温和把节奏拉回主线。'}`
      ];
    }

    if (!isGenericPa && rawAiPa) {
      paSummary = rawAiPa;
    }

    // ---- Part B 个人短讲表现剖析 ----
    const qEn = String(pb.questionEn || report.questionEn || '').trim();
    const qType = String(pb.questionType || '综合问答').trim();
    const pbDur = Number(pb.durationSec || 0);
    const pbWords = pb.wordCount != null && !pbIsZero
      ? Number(pb.wordCount)
      : (pbText.toLowerCase().match(/[a-z'-]+/g) || []).length;
    const pbSents = pbText ? pbText.split(/[.!?]+/).map(s => s.trim()).filter(Boolean) : [];
    const pbFirst = pbSents[0] || '';
    const pbLast = pbSents[pbSents.length - 1] || pbText;
    const pbLow = pbText.toLowerCase();

    const pbHasStance = /\b(believe|think|prefer|view|agree|disagree|depends|certainly|absolutely|personally|practical|better|essential|should|must|if i were|while|yes|no)\b/i.test(pbFirst || pbText);
    const pbHasExample = /\b(for example|for instance|such as|like|school|campus|parent|parents|teacher|classroom|class|study|hong kong|teenager|student|friend|family)\b/i.test(pbLow);
    const pbHasConcession = /\b(however|although|though|granted|admittedly|while|whereas|nonetheless|nevertheless|on the other hand|despite|but|rather than)\b/i.test(pbLow);
    const pbHasClosing = /\b(all in all|ultimately|therefore|in short|in conclusion|overall|to sum up|as a result|so|long run)\b/i.test(pbLast.toLowerCase());
    const pbReplayDowngraded = Boolean(pb.replayDowngraded);
    const pbFollowUp = Boolean(pb.followUpAsked);

    const rawAiPb = String(report.partBReview || '').trim();
    const isGenericPb = !rawAiPb || /用时 \d+ 秒完成陈述；下一次留意在前 8 秒立刻亮明核心态度/.test(rawAiPb);

    let pbTone = 'ok';
    let pbBadge = '表现达标';
    let pbSummary = '';
    let pbObservations = [];
    let pbSuggestions = [];

    if (pbWords === 0) {
      pbTone = 'warn';
      pbBadge = '未检测到作答';
      pbSummary = `Part B 面对「${qType}」提问${qEn ? `（“${qEn}”）` : ''}未检测到有效英文口语输出（约 0 词${pbDur > 0 ? `，计时记录 ${pbDur} 秒未录得有效句段` : '，未开麦即交卷'}）。即席短讲缺少语言样本会直接拉低整体流利度与观点组织得分，需先建立“5 秒开口破题”反射。`;
      pbObservations = [
        `作答实况核查：Part B 实际识别 0 词${pbDur >= 55 ? '，倒计时走满但期间未采集到有效英文语音' : (pbDur > 0 ? `（于 ${pbDur} 秒结束，无有效回答内容）` : '（未启动麦克风即完成交卷）')}。`,
        `三段结构空缺：未完成「0–10s 亮明立场 → 10–45s 校园/生活例证 → 45–60s 总结收束」任一环节，Ideas 维度无法给出中等及以上评分。`,
        `考题难度适配：${pb.assessedBand ? `考官结合 Part A 表现将本题匹配在 Band ${pb.assessedBand} 档位` : '本题已依据 Part A 表现动态定档'}${pbReplayDowngraded ? '（作答前检测到重听，已自动为你换出更简单题目）' : '；若临场未听清考官提问，开麦前点击「重听考官原音」即可换出更简单问题'}。`
      ];
      pbSuggestions = [
        `5 秒保底开口法：面对「${qType}」不要追求完美构思，听到结束立刻先说 “Personally, I think… because…” 亮出核心态度，先彻底消除 0 词空白。`,
        `生活场景快速填充：紧接补 1 句香港学生常见场景（如 “For example, in our daily school life…”），即可把输出稳住到 35 词以上。`,
        `最后 8 秒闭环收口：用 “All in all, taking a practical balance works best.” 收束落音，确保整段达到 45–60 词完整结构。`
      ];
    } else if (pbWords < 35) {
      pbTone = 'warn';
      pbBadge = '篇幅偏短';
      pbSummary = `Part B 面对「${qType}」提问${qEn ? `（“${qEn}”）` : ''}输出约 ${pbWords} 词、耗时 ${pbDur} 秒${pbFollowUp ? '（因篇幅较短触发考官追问）' : ''}。你已能针对题目给出初步回应，但总词数距离 1 分钟短讲 60–100 词的理想体量仍有差距，论证细节与尾段总结尚未展开。`;
      pbObservations = [
        `实录与控时剖析：本次产出约 ${pbWords} 词、用时 ${pbDur} 秒${pbDur > 0 && pbDur < 30 ? '（提前较早停麦，剩余近半分钟未充分利用）' : ''}；原句摘录：“${pbText.slice(0, 95)}${pbText.length > 95 ? '…' : ''}”。`,
        `结构要素排查：${pbHasStance ? '✓ 有明确立场' : '✗ 缺核心立场词'} · ${pbHasExample ? '✓ 有生活/校园场景' : '✗ 缺具体事例支撑'} · ${pbHasConcession ? '✓ 有转折意识' : '✗ 缺正反让步对比'} · ${pbHasClosing ? '✓ 有总结收尾' : '✗ 缺收束信号词'}。`,
        `考场动态记录：${pbReplayDowngraded ? '考前触发重听降阶，考官已切换为更简单问句；' : ''}${pbFollowUp ? '首轮回答偏简短后，主考官已温和追问引导继续补充。' : '中段展开不足 2 个完整分论点，导致 Ideas 与 Vocabulary 难以突破 Band 3–4。'}`
      ];
      pbSuggestions = [
        `用“立场 + 双原因”撑厚中段：表态后立刻套用 “First of all… On top of that…” 拆出两个角度，把词量从 ${pbWords} 词拉升至 65+ 词。`,
        `${!pbHasExample ? '务必补入 1 个具象港生事例（如 DSE 备考日程、课后社团或家庭沟通），避免只停留在抽象一句表态。' : '在例子之后多追问自己一句“So what?”，补出 1 句长远影响把时长拖进 40–55 秒黄金区。'}`,
        `${!pbHasClosing ? '最后 8 秒固定加上 “All in all / Overall, …” 回扣原题观点，让整段短讲形成完整闭环。' : '保持自然语速与 0.3 秒意群短停，减少开口前的长时间犹豫。'}`
      ];
    } else {
      const idealTime = pbDur >= 38 && pbDur <= 58;
      const isStrongPb = pbWords >= 70 && pbHasStance && pbHasExample && (pbHasConcession || pbHasClosing);
      pbTone = isStrongPb ? 'good' : 'ok';
      pbBadge = isStrongPb ? '结构饱满' : '基本完整';
      const paceDesc = pbDur >= 59
        ? '用时贴近 60 秒上限，末句节奏略显紧凑'
        : (idealTime ? '落在 40–55 秒黄金控时区间，起承转合节奏从容' : (pbDur > 0 ? '耗时略短于 40 秒理想区间，尚有余量补充细节' : '已输出较充足内容'));
      pbSummary = `Part B 面对「${qType}」提问${qEn ? `（“${qEn}”）` : ''}输出约 ${pbWords} 词、用时 ${pbDur} 秒，${paceDesc}。${isStrongPb ? '破题干脆且兼顾实例与收束，整体达 Band 6–7 考场节奏。' : '核心表态清晰，但对照 5** 标准仍在“具体例子落地 / 反面让步对比 / 总结信号词”上存在可补强空间。'}`;
      pbObservations = [
        `篇幅与控时表现：实录约 ${pbWords} 词（${pbSents.length || 1} 句），耗时 ${pbDur} 秒${pbReplayDowngraded ? '（曾触发重听降阶，在更简题上稳定作答）' : ''}${pbFollowUp ? '，并成功应对考官追问延展' : ''}；${paceDesc}。`,
        `四要素结构体检：${pbHasStance ? '✓ 首段破题定调明确' : '✗ 首句立场不够干脆'} · ${pbHasExample ? '✓ 含香港/校园具体事例' : '✗ 缺具体生活例证'} · ${pbHasConcession ? '✓ 含让步/对比思辨' : '✗ 缺少反面权衡让步'} · ${pbHasClosing ? '✓ 末句信号词收尾完整' : '✗ 尾段收束信号偏弱'}。`,
        `用词与实录切片：${Number(pb.lexHits || 0) >= 2 ? `命中 ${pb.lexHits} 组高阶表达` : '词汇偏基础常规，可融入 balanced / feasible / sustainable 等搭配'}；实录片段：“${pbText.slice(0, 95)}${pbText.length > 95 ? '…' : ''}”。`
      ];
      pbSuggestions = [
        `${!pbHasConcession ? '中段加入 1 句让步对比（“Granted that…, it nonetheless…”），这是拉开 Band 5 与 Band 6–7 思辨差距的关键句型。' : (!pbHasExample ? '中段例证尽量具体到学校日常或试行做法，增强 Ideas 维度说服力。' : '继续保持“立场 → 例证 → 让步”黄金骨架，可在句首加入倒装或动名词主语提升句式多样性。')}`,
        `${!pbHasClosing ? '预留最后 8–10 秒，用 “All in all, nurturing… prepares students far better in the long run.” 完成升华收束。' : (pbDur >= 59 ? '把中段展开精简在 42–45 秒左右完成，为总结句留足从容呼吸时间，避免压线被截停。' : '保持 45–55 秒稳定控时，并在关键立场词上加重读与 0.3 秒短停以凸显语调层次。')}`,
        `对照下方「Part B ${resolveReportTargetProfile(report).tierRangeLabel} 阶梯示范」与「发音语调拆解」，重点跟读 1–2 句高频过渡表达用于下场模考迁移。`
      ];
    }

    if (!isGenericPb && rawAiPb) {
      pbSummary = rawAiPb;
    }

    return {
      partADiagnostics: {
        tone: paTone,
        badge: paBadge,
        summary: paSummary,
        observations: paObservations,
        suggestions: paSuggestions
      },
      partBDiagnostics: {
        tone: pbTone,
        badge: pbBadge,
        summary: pbSummary,
        observations: pbObservations,
        suggestions: pbSuggestions
      }
    };
  }

  function buildTargetTierMeta(profile) {
    return {
      currentBand: profile.currentBand,
      primaryBand: profile.primaryBand,
      stretchBand: profile.stretchBand,
      tierRangeLabel: profile.tierRangeLabel,
      upgradeTargets: profile.upgradeTargets,
      sampleRangeLabel: profile.stretchBand > profile.primaryBand
        ? `Band ${profile.primaryBand}–${profile.stretchBand}`
        : `Band ${profile.primaryBand}`
    };
  }

  function enrichReportDiagnostics(report, { mode = 'Part A', paper = null, question = null, utterances = [], paUtterances = null, pbUtterance = null, coveredCount = 0, peerInteractions = 0, followUpAsked = false, followUpExpanded = false, audioClips = [] } = {}) {
    if (!report || typeof report !== 'object') return report;
    const cleanClips = (audioClips || []).filter(Boolean);
    const audioStats = mergeAutoStatsFromClips(cleanClips);
    const cleanUtts = cleanRealUtterances(utterances);
    const autoTags = detectHomeworkAutoTags({
      mode,
      paper,
      question,
      utterances: cleanUtts,
      coveredCount,
      peerInteractions,
      followUpAsked,
      followUpExpanded,
      audioStats
    });
    const out = {
      ...report,
      studentSentences: cleanUtts,
      audioClips: cleanClips,
      autoTags
    };
    const profile = resolveReportTargetProfile(out);
    out.targetTierMeta = buildTargetTierMeta(profile);
    out.upgrades = enrichUpgradesList(out, { utterances: cleanUtts, paper, autoTags });
    if (!out.aiLive && profile.currentBand <= 4) {
      if (/part\s*a/i.test(String(mode || out.mode || ''))) {
        out.modelTurn = buildCalibratedPartAModelTurn(out, paper);
      } else if (/part\s*b/i.test(String(mode || out.mode || ''))) {
        out.sampleScript = buildCalibratedPartBScript(out, paper, question);
      } else if (out.partBSampleScript) {
        out.partBSampleScript = buildCalibratedPartBScript(out, paper, question);
      }
    }
    out.modelSamples = buildReportSamples(out, { mode, paper });
    out.domains = enrichDomainsCoaching(out, {
      mode,
      paper,
      question,
      utterances: cleanUtts,
      coveredCount,
      peerInteractions,
      autoTags
    });
    out.structureXray = enrichPartBStructureXray(out, { mode, utterances: cleanUtts, autoTags });
    const mockDiag = enrichMockSectionDiagnostics(out, { paper, paUtterances, pbUtterance, autoTags });
    if (mockDiag) {
      out.partADiagnostics = mockDiag.partADiagnostics;
      out.partBDiagnostics = mockDiag.partBDiagnostics;
      out.partAReview = mockDiag.partADiagnostics.summary;
      out.partBReview = mockDiag.partBDiagnostics.summary;
    }
    out.prosodyItems = buildReportProsodyItems(out);
    out.prosodyVersion = 5;
    return out;
  }

  function resolvePaperTitleZh(report, paperOpt = null) {
    if (!report || typeof report !== 'object') return 'HKDSE Paper 4 练习';
    const raw = String(report.paperTitle || '').trim();
    if (/[\u4e00-\u9fa5]/.test(raw)) return raw;
    const paper = paperOpt || (report.paperId
      ? (getPaperById(report.paperId) || (typeof D.getMockPaperById === 'function' ? D.getMockPaperById(report.paperId) : null))
      : null);
    if (paper) {
      const lowRaw = raw.toLowerCase();
      const matchedQ = Array.isArray(paper.partBQuestions)
        ? paper.partBQuestions.find(q => q && String(q.en || '').trim().toLowerCase() === lowRaw)
        : null;
      if (matchedQ && matchedQ.zh) return matchedQ.zh;
      if (paper.titleZh) return paper.titleZh;
    }
    return raw || 'HKDSE Paper 4 练习';
  }

  function ensureReportDiagnostics(report) {
    if (!report || typeof report !== 'object') return report;
    const isMock = !report.mode || (report.partAStats && report.partBStats);
    const mode = isMock ? 'Full Mock' : (report.mode || 'Part A');
    const paper = report.paperId ? getPaperById(report.paperId) : null;
    const resolvedTitle = resolvePaperTitleZh(report, paper);
    const questionEn = report.questionEn || (!/[\u4e00-\u9fa5]/.test(String(report.paperTitle || '')) ? report.paperTitle : '');

    // 严格仅提取真实考生发言，严禁把占位符或旧版虚构的 fallbackOriginals 混入实录
    const rawStudentSources = [
      ...(Array.isArray(report.studentSentences) ? report.studentSentences : []),
      report.transcript,
      report.partBStats && report.partBStats.transcript
    ];
    let utterances = cleanRealUtterances(rawStudentSources);
    const knownNoTurns = isMock
      ? (Number((report.partAStats && report.partAStats.turns) || 0) === 0 && cleanRealUtterances([report.partBStats && report.partBStats.transcript]).length === 0)
      : (mode === 'Part A'
        ? (Number((report.metrics && report.metrics.turnCount) || 0) === 0 || Number((report.metrics && report.metrics.wordCount) || 0) === 0)
        : (cleanRealUtterances([report.transcript]).length === 0 && Number(report.wordCount || 0) === 0));

    if (!utterances.length && !knownNoTurns && Array.isArray(report.upgrades)) {
      utterances = cleanRealUtterances(report.upgrades.map(u => u && u.original));
    }

    // 修复旧版全真模考因 "(Candidate remained brief during Part B.)" 占位符误判 8/28 Level 2 的脏存档
    let normalizedReport = { ...report, paperTitle: resolvedTitle, questionEn, studentSentences: utterances };
    if (knownNoTurns && utterances.length === 0) {
      normalizedReport.dseLevel = 'Unclassified';
      normalizedReport.total28 = 0;
      normalizedReport.upgrades = [];
      normalizedReport.domains = {
        pronunciation: { score: 0, comment: 'Band 0：本次未检测到有效英文语音输出（0 词）。' },
        communication: { score: 0, comment: 'Band 0：本次未进行有效口语发言，暂无沟通与互动策略记录。' },
        vocabulary: { score: 0, comment: 'Band 0：本次未检测到可辨识英文词汇或句式产出。' },
        ideas: { score: 0, comment: 'Band 0：本次未产出与考题相关的个人观点内容。' }
      };
      if (isMock) {
        normalizedReport.partAStats = {
          ...(report.partAStats || {}),
          turns: 0,
          wordCount: 0,
          peerLinks: 0,
          bulletsCovered: 0
        };
        normalizedReport.partBStats = {
          ...(report.partBStats || {}),
          transcript: '',
          wordCount: 0
        };
      }
    }

    const coveredCount = (normalizedReport.metrics && normalizedReport.metrics.bulletsCovered) || (normalizedReport.partAStats && normalizedReport.partAStats.bulletsCovered) || 0;
    const peerInteractions = (normalizedReport.metrics && normalizedReport.metrics.peerInteractions) || (normalizedReport.partAStats && normalizedReport.partAStats.peerLinks) || 0;
    const isFreshV5 = report.prosodyVersion === 5 && !knownNoTurns;
    const audioStats = mergeAutoStatsFromClips(normalizedReport.audioClips || []);

    const autoTags = (isFreshV5 && report.autoTags && Array.isArray(report.autoTags.checks) && report.autoTags.checks.length)
      ? report.autoTags
      : detectHomeworkAutoTags({
          mode: mode === 'Full Mock' ? 'Part A' : mode,
          paper,
          question: mode === 'Part B' ? { en: questionEn || normalizedReport.paperTitle } : (normalizedReport.partBStats ? { en: normalizedReport.partBStats.questionEn } : null),
          utterances,
          coveredCount,
          peerInteractions,
          audioStats
        });

    const baseWithTags = { ...normalizedReport, autoTags };
    const profile = resolveReportTargetProfile(baseWithTags);
    const targetTierMeta = buildTargetTierMeta(profile);
    const upgrades = enrichUpgradesList(baseWithTags, { utterances, paper, autoTags });
    let modelTurn = normalizedReport.modelTurn;
    let sampleScript = normalizedReport.sampleScript;
    let partBSampleScript = normalizedReport.partBSampleScript;
    if (!(normalizedReport.aiLive && normalizedReport.targetCalibrated) && profile.currentBand <= 4) {
      if (mode === 'Part A' && (!modelTurn || OLD_HARDCODED_MODEL_TURN_RE.test(modelTurn) || !isFreshV5)) {
        modelTurn = buildCalibratedPartAModelTurn(baseWithTags, paper);
      } else if (mode === 'Part B' && !isFreshV5) {
        sampleScript = buildCalibratedPartBScript(baseWithTags, paper, { en: questionEn });
      } else if (isMock && !isFreshV5) {
        partBSampleScript = buildCalibratedPartBScript(baseWithTags, paper, { en: (normalizedReport.partBStats && normalizedReport.partBStats.questionEn) || questionEn });
      }
    }
    const modelSamples = buildReportSamples({ ...baseWithTags, modelTurn, sampleScript, partBSampleScript }, { mode, paper });
    const enrichedRef = {
      ...baseWithTags,
      targetTierMeta,
      upgrades,
      modelTurn,
      sampleScript,
      partBSampleScript,
      modelSamples
    };

    const domains = enrichDomainsCoaching(enrichedRef, {
      mode,
      paper,
      question: mode === 'Part B' ? { en: questionEn } : (normalizedReport.partBStats ? { en: normalizedReport.partBStats.questionEn } : null),
      utterances,
      coveredCount,
      peerInteractions,
      autoTags
    });
    const structureXray = enrichPartBStructureXray({ ...enrichedRef, domains }, { mode, utterances, autoTags });
    const mockDiag = isMock
      ? enrichMockSectionDiagnostics({ ...enrichedRef, domains }, { paper, autoTags })
      : null;

    const prosodyItems = (isFreshV5 && Array.isArray(report.prosodyItems) && report.prosodyItems.length)
      ? report.prosodyItems
      : buildReportProsodyItems({ ...enrichedRef, domains });

    return {
      ...normalizedReport,
      autoTags,
      targetTierMeta,
      upgrades,
      modelTurn,
      sampleScript,
      partBSampleScript,
      modelSamples,
      domains,
      structureXray,
      ...(mockDiag ? {
        partADiagnostics: mockDiag.partADiagnostics,
        partBDiagnostics: mockDiag.partBDiagnostics,
        partAReview: mockDiag.partADiagnostics.summary,
        partBReview: mockDiag.partBDiagnostics.summary
      } : {}),
      prosodyItems,
      prosodyVersion: 5
    };
  }

  Object.assign(D, {
    analyzeSentenceProsody,
    detectHomeworkAutoTags,
    resolveReportTargetProfile,
    enrichUpgradesList,
    buildCalibratedPartAModelTurn,
    buildCalibratedPartBScript,
    buildReportProsodyItems,
    compareShadowReading,
    resolvePaperTitleZh,
    enrichReportDiagnostics,
    ensureReportDiagnostics
  });

  Object.assign(_NS, { enrichPartBStructureXray, enrichMockSectionDiagnostics, buildTargetTierMeta, enrichReportDiagnostics, resolvePaperTitleZh, ensureReportDiagnostics });
})(window);
