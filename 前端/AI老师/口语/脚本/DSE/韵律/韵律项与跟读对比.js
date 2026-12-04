/**
 * DSE 报告韵律拆解与跟读对比引擎 (前端/AI老师/口语/脚本/DSE/韵律/韵律项与跟读对比.js)
 */
(function (global) {
  'use strict';
  const D = global.DseEngine;
  const getPaperById = (...a) => D.getPaperById(...a);
  const _NS = (D._prosody = D._prosody || {});

  const PLACEHOLDER_UTT_RE = _NS.PLACEHOLDER_UTT_RE;
  const FABRICATED_LEGACY_ORIG_RE = _NS.FABRICATED_LEGACY_ORIG_RE;
  const OLD_HARDCODED_MODEL_TURN_RE = _NS.OLD_HARDCODED_MODEL_TURN_RE;
  const analyzeSentenceProsody = (...a) => _NS.analyzeSentenceProsody(...a);
  const cleanRealUtterances = (...a) => _NS.cleanRealUtterances(...a);
  const detectGrammarIssuesWithSnippets = (...a) => _NS.detectGrammarIssuesWithSnippets(...a);
  const splitProsodySentences = (...a) => _NS.splitProsodySentences(...a);
  const formatUpgradeTierTag = (...a) => _NS.formatUpgradeTierTag(...a);
  const formatSampleTierTag = (...a) => _NS.formatSampleTierTag(...a);
  const extractSafeTopicRef = (...a) => _NS.extractSafeTopicRef(...a);
  const resolveReportTargetProfile = (...a) => _NS.resolveReportTargetProfile(...a);
  const buildCalibratedSentenceForBand = (...a) => _NS.buildCalibratedSentenceForBand(...a);
  const buildCalibratedSampleSentences = (...a) => _NS.buildCalibratedSampleSentences(...a);

  function buildReportProsodyItems(rep) {
    if (!rep) return [];
    const items = [];
    const seen = new Set();
    const isPartA = /part\s*a/i.test(String(rep.mode || ''));
    const isPartB = /part\s*b/i.test(String(rep.mode || ''));
    const paper = rep.paperId ? getPaperById(rep.paperId) : null;
    const audioClips = Array.isArray(rep.audioClips) ? rep.audioClips : [];
    const profile = resolveReportTargetProfile(rep);
    const tierContextTip = profile.currentBand === 0
      ? '当前报告未检测到开口发言，优先推荐 Band 2–3 入门可模仿示范：'
      : `依据本场评核（${profile.levelStr}），推荐跨档可迁移示范：`;

    const pushItem = (rawText, opts = {}) => {
      const clean = String(rawText || '').replace(/\s+/g, ' ').trim();
      if (!clean || PLACEHOLDER_UTT_RE.test(clean) || FABRICATED_LEGACY_ORIG_RE.test(clean)) return false;
      const wordCnt = (clean.match(/[a-zA-Z'-]+/g) || []).length;
      const minWords = opts.role === 'student' ? 3 : 5;
      if (wordCnt < minWords) return false;
      const key = clean.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!key || seen.has(key)) return false;
      seen.add(key);
      items.push(analyzeSentenceProsody(clean, opts));
      return true;
    };

    // 1. 仅针对考生真实作答生成的阶梯升档示范句（未发言时不展示伪造的“升档改写”）
    const upgrades = (!profile.noSpeech && Array.isArray(rep.upgrades)) ? rep.upgrades.slice(0, 3) : [];
    const resolvedUpgradeBands = upgrades.map((u, idx) => {
      const b = Number(u && u.targetBand);
      if (Number.isFinite(b) && b >= 2 && b <= 7) return Math.round(b);
      return profile.upgradeTargets[idx] || profile.primaryBand;
    });
    const tierCounts = {};
    resolvedUpgradeBands.forEach(b => {
      const tag = formatUpgradeTierTag(b);
      tierCounts[tag] = (tierCounts[tag] || 0) + 1;
    });
    const tierSeen = {};

    upgrades.forEach((u, idx) => {
      if (!u || !u.upgraded) return;
      const tBand = resolvedUpgradeBands[idx];
      const tag = formatUpgradeTierTag(tBand);
      tierSeen[tag] = (tierSeen[tag] || 0) + 1;
      const label = upgrades.length === 1
        ? `${tag} 升档示范句`
        : (tierCounts[tag] > 1 ? `${tag} 升档示范 ${tierSeen[tag]}` : `${tag} 升档示范`);
      pushItem(u.upgraded, {
        sourceLabel: label,
        role: 'upgrade',
        targetBand: tBand,
        tierReason: `${tierContextTip}${tag} 升档示范（本场参考总分 ${profile.total28}/28）`,
        persona: isPartA ? 'chloe' : 'examiner',
        tip: u.note || '重点咬准高亮重音词与「|」意群停顿，句末自然降调落稳显露自信。'
      });
    });

    // 2. 根据当前报告水平与互动/组织得分校准的接话开场 / 抛球互动 / 破题示范拆解
    const rawSampleScript = rep.modelTurn || rep.sampleScript || rep.partBSampleScript || '';
    const canUseRawSample = Boolean(
      rawSampleScript
      && (
        profile.currentBand >= 6
        || (profile.currentBand === 5 && !OLD_HARDCODED_MODEL_TURN_RE.test(rawSampleScript))
        || (rep.aiLive && rep.targetCalibrated)
      )
    );

    let sampleEntries;
    if (canUseRawSample) {
      const rawSents = splitProsodySentences(rawSampleScript).slice(0, 3);
      const roleLabels = isPartA
        ? (rawSents.length <= 2 ? ['接话开场', '抛球互动'] : ['接话开场', '论证推进', '抛球互动'])
        : ['破题开场', '论证展开', '对比/收尾'];
      const bandMap = isPartA
        ? (rawSents.length <= 2 ? [profile.commBase, profile.commStretch] : [profile.commBase, profile.ideasTarget, profile.commStretch])
        : [profile.commBase, profile.ideasTarget, profile.stretchBand];
      sampleEntries = rawSents.map((sent, idx) => {
        const isBallPass = isPartA && /\?$/.test(sent) && idx > 0;
        const rLabel = isBallPass ? '抛球互动' : (roleLabels[idx] || `示范句 ${idx + 1}`);
        const tBand = isBallPass ? profile.commStretch : (bandMap[idx] || profile.primaryBand);
        return { text: sent, roleLabel: rLabel, targetBand: tBand };
      });
    } else {
      sampleEntries = buildCalibratedSampleSentences(rep, paper, profile);
    }

    sampleEntries.forEach(entry => {
      const tag = formatSampleTierTag(entry.targetBand);
      pushItem(entry.text, {
        sourceLabel: `${tag} ${entry.roleLabel}`,
        role: 'sample',
        targetBand: entry.targetBand,
        tierReason: `${tierContextTip}${tag} ${entry.roleLabel}（对应沟通 Band ${profile.scores.communication} → ${tag}）`,
        persona: isPartA ? 'chloe' : 'examiner',
        tip: /\?$/.test(entry.text)
          ? '注意句尾疑问语调自然上扬或平顺落问，体现向同伴/考官求证互动的礼貌感。'
          : '先按「|」意群短停切分长句，再把核心实词读重、介词冠词轻滑带过。'
      });
    });

    // 3. 本卷话题专属高频表达 / 阅读材料精读句
    if (paper && paper.prepGuide && Array.isArray(paper.prepGuide.angles)) {
      let angleIdx = 0;
      paper.prepGuide.angles.forEach(a => {
        if (angleIdx >= 2 || items.length >= 7) return;
        const m = String(a || '').match(/^可用句型\s*\d*[：:]\s*(.+)$/);
        if (m && m[1]) {
          if (pushItem(m[1], {
            sourceLabel: `话题核心句 ${angleIdx + 1}`,
            role: 'topic',
            persona: 'bosco',
            tip: '本卷高频话题原声骨架：先放稳主语与转折实词重音，再流畅带出原因或目的从句。'
          })) {
            angleIdx += 1;
          }
        }
      });
    }
    if (paper && paper.stimulusBody && items.length < 6) {
      const stimSents = splitProsodySentences(paper.stimulusBody).filter(s => {
        const wc = (s.match(/[a-zA-Z'-]+/g) || []).length;
        return wc >= 10 && wc <= 26;
      });
      if (stimSents[0]) {
        pushItem(stimSents[0], {
          sourceLabel: '考卷语料精读',
          role: 'stimulus',
          persona: 'examiner',
          tip: '考卷原汁原味句型示范：适合提取核心词块并模仿其平稳的陈述节奏。'
        });
      }
    }

    // 4. DSE 高频场景功能句兜底（按当前报告档位匹配难度，确保每份报告至少 6 句可练）
    if (items.length < 6) {
      const topicRef = extractSafeTopicRef(paper, rep && (rep.questionEn ? { en: rep.questionEn } : null));
      const funcPool = isPartB
        ? [
            {
              label: `${formatSampleTierTag(profile.primaryBand)} 破题立论`,
              targetBand: profile.primaryBand,
              text: buildCalibratedSentenceForBand(profile.primaryBand, 'vocab', { topicRef, isPartB: true }).text,
              tip: 'Part B 前 5 秒黄金定调句：重读核心立场词，开场立刻立住观点。'
            },
            {
              label: `${formatSampleTierTag(profile.stretchBand)} 收束句`,
              targetBand: profile.stretchBand,
              text: buildCalibratedSentenceForBand(profile.stretchBand, 'closing', { topicRef, isPartB: true }).text,
              tip: '用总结信号词自然落稳结论，前升调 ↗ 蓄势、后降调 ↘ 收束。'
            }
          ]
        : [
            {
              label: `${formatSampleTierTag(profile.primaryBand)} 展开句`,
              targetBand: profile.primaryBand,
              text: buildCalibratedSentenceForBand(profile.primaryBand, 'ideas', { topicRef, isPartB: false }).text,
              tip: '顺畅衔接校情理由与生活细节，控制意群呼吸节奏。'
            },
            {
              label: `${formatSampleTierTag(profile.stretchBand)} 邀人问句`,
              targetBand: profile.stretchBand,
              text: buildCalibratedSentenceForBand(profile.stretchBand, 'interaction', { topicRef, isPartB: false }).text,
              tip: '联动队友观点并点名邀请沉默组员：句尾疑问自然收问，直接加分 Communication。'
            }
          ];
      funcPool.forEach(fn => {
        if (items.length < 6) {
          pushItem(fn.text, {
            sourceLabel: fn.label,
            role: 'sample',
            targetBand: fn.targetBand,
            tierReason: `${tierContextTip}${fn.label}`,
            persona: isPartB ? 'examiner' : 'chloe',
            tip: fn.tip
          });
        }
      });
    }

    // 5. 本人原句节奏诊断（严格只来源于真实发言记录，严禁从 upgrades 或模板回填虚构原句）
    const candRawList = [];
    if (!profile.noSpeech) {
      if (Array.isArray(rep.studentSentences) && rep.studentSentences.length) {
        rep.studentSentences.forEach(s => candRawList.push(s));
      }
      if (rep.transcript) candRawList.push(rep.transcript);
      if (rep.partBStats && rep.partBStats.transcript) candRawList.push(rep.partBStats.transcript);
    }

    const candSents = [];
    const candSeen = new Set();
    cleanRealUtterances(candRawList).forEach(raw => {
      const parts = splitProsodySentences(raw);
      const merged = [];
      parts.forEach(s => {
        const wc = (s.match(/[a-zA-Z'-]+/g) || []).length;
        if (wc < 6 && merged.length) {
          merged[merged.length - 1] = `${merged[merged.length - 1]} ${s}`;
        } else {
          merged.push(s);
        }
      });
      merged.forEach(s => {
        const k = s.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (k && !candSeen.has(k) && !PLACEHOLDER_UTT_RE.test(s) && !FABRICATED_LEGACY_ORIG_RE.test(s)) {
          candSeen.add(k);
          candSents.push(s);
        }
      });
    });

    const maxStudentItems = Math.min(3, candSents.length);
    for (let i = 0; i < maxStudentItems; i++) {
      const clip = audioClips[i] || audioClips.find(c => c && (c.audioUrl || (c.peaks && c.peaks.length))) || null;
      const lbl = maxStudentItems > 1 ? `本人原句 ${i + 1}` : '本人原句节奏诊断';
      const sentErrors = detectGrammarIssuesWithSnippets(candSents[i]);
      const studentTip = sentErrors.length
        ? `原句检出 ${sentErrors[0].text}；朗读时先修正语法骨架，再对照上方阶梯示范按「|」意群换气。`
        : (clip && clip.pauseCount >= 2
          ? `原声实测 ${clip.pauseCount} 处句中停顿：建议对照上方示范按「|」意群一口气连读，减少在虚词后卡顿。`
          : '对照上方示范句观察你本句的实词重读分布，把核心名词/动词/转折词读重、虚词轻滑带过。');
      pushItem(candSents[i], {
        sourceLabel: lbl,
        role: 'student',
        persona: 'aria',
        audioUrl: clip ? clip.audioUrl : '',
        peaks: clip ? clip.peaks : [],
        durationMs: clip ? clip.durationMs : 0,
        tip: studentTip
      });
    }

    return items;
  }

  function compareShadowReading({ targetText, targetProsody, spokenText, acousticMeta }) {
    const cleanSpoken = String(spokenText || '').trim();
    const prosody = targetProsody || analyzeSentenceProsody(targetText);
    const targetWords = (String(targetText || '').toLowerCase().match(/[a-z'-]+/g) || []);
    const spokenWords = (cleanSpoken.toLowerCase().match(/[a-z'-]+/g) || []);
    const spokenSet = new Set(spokenWords);

    const matchedWords = targetWords.filter(w => spokenSet.has(w));
    const coveragePct = targetWords.length ? Math.round((matchedWords.length / targetWords.length) * 100) : 0;

    const stressWords = (prosody.tokens || []).filter(t => t.type === 'word' && t.stressed && t.cleanWord).map(t => t.cleanWord);
    const uniqueStress = Array.from(new Set(stressWords));
    const matchedStressWords = uniqueStress.filter(w => spokenSet.has(w));
    const missedStressWords = uniqueStress.filter(w => !spokenSet.has(w));
    const stressPct = uniqueStress.length ? Math.round((matchedStressWords.length / uniqueStress.length) * 100) : coveragePct;

    const durationMs = Number((acousticMeta && acousticMeta.durationMs) || 0);
    const pauseCount = Number((acousticMeta && acousticMeta.pauseCount) || 0);
    const wpm = durationMs >= 1500 ? Math.round((spokenWords.length / (durationMs / 60000))) : 0;
    const pausePenalty = Math.min(20, Math.max(0, pauseCount - prosody.pauseCount) * 6);
    const overallScore = cleanSpoken
      ? Math.max(25, Math.min(100, Math.round(stressPct * 0.55 + coveragePct * 0.30 + (100 - pausePenalty) * 0.15)))
      : 0;

    let feedback = '';
    if (!cleanSpoken) {
      feedback = '未检测到清晰英文跟读语音，请靠近麦克风按意群再试一次。';
    } else if (overallScore >= 85 && missedStressWords.length <= 1) {
      feedback = `节奏与重音命中极佳（重读词 ${matchedStressWords.length}/${uniqueStress.length}），${wpm ? `语速 ${wpm} 词/分，接近 Band 6–7 从容语流！` : '继续保持自然降调收尾！'}`;
    } else if (missedStressWords.length > 0) {
      feedback = `核心重读词漏读或弱化较多（留意：${missedStressWords.slice(0, 4).join(', ')}），请先点「慢速精听」再跟读一遍。`;
    } else {
      feedback = '基本词义已读出，注意在「|」意群切分处换气并放大句尾升降调反差。';
    }

    return {
      spokenText: cleanSpoken,
      overallScore,
      coveragePct,
      stressHitCount: matchedStressWords.length,
      stressTotal: uniqueStress.length,
      stressPct,
      matchedStressWords,
      missedStressWords,
      pauseCount,
      wpm,
      audioUrl: (acousticMeta && acousticMeta.audioUrl) || '',
      peaks: (acousticMeta && acousticMeta.peaks) || [],
      feedback
    };
  }

  function mergeAutoStatsFromClips(audioClips = []) {
    const clips = (audioClips || []).filter(Boolean);
    if (!clips.length) return null;
    return clips.reduce((acc, c) => ({
      durationMs: acc.durationMs + (Number(c.durationMs) || 0),
      pauseCount: acc.pauseCount + (Number(c.pauseCount) || 0),
      totalPauseMs: acc.totalPauseMs + (Number(c.totalPauseMs) || 0)
    }), { durationMs: 0, pauseCount: 0, totalPauseMs: 0 });
  }

  const COACHING_LEXICON = [
    'overwhelmed', 'hectic schedule', 'escape the stress', 'take breaks', 'burnout', 'mental health',
    'social network', 'social circle', 'strike a balance', 'balance', 'feasible', 'practical',
    'sustainable', 'incentive', 'prohibition', 'indispensable', 'self-discipline', 'distractions',
    'efficiency', 'perspective', 'compromise', 'guideline', 'guidelines', 'pilot', 'accountability',
    'resilient', 'beneficial', 'essential', 'priority', 'consequently', 'furthermore', 'nonetheless',
    'nevertheless', 'granted', 'admittedly', 'on the other hand'
  ];

  function extractMatchedHighlights(joinedLower) {
    const hits = [];
    COACHING_LEXICON.forEach(item => {
      if (joinedLower.includes(item) && !hits.includes(item)) hits.push(item);
    });
    return hits.slice(0, 4);
  }

  function bandTierLabel(score) {
    const s = Math.max(0, Math.min(7, Math.round(Number(score) || 0)));
    if (s === 0) return 'Band 0 · 未发言';
    if (s === 1) return 'Band 1 · 起步受限';
    if (s === 2) return 'Band 2 · 产出偏少';
    if (s === 3) return 'Band 3 · 基础达意';
    if (s === 4) return 'Band 4 · 稳步展开';
    if (s === 5) return 'Band 5 · 良好连贯';
    if (s === 6) return 'Band 6 · 高阶 5*';
    return 'Band 7 · 顶尖 5**';
  }


  Object.assign(_NS, { COACHING_LEXICON, buildReportProsodyItems, compareShadowReading, mergeAutoStatsFromClips, extractMatchedHighlights, bandTierLabel });
})(window);
