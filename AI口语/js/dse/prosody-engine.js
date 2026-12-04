/**
 * 发音语调拆解（重音 / 停顿 / 升降调 / 跟读对比）与录音作业自动标签引擎
 */
(function (global) {
  'use strict';
  const D = global.DseEngine;
  const getPaperById = (...a) => D.getPaperById(...a);

  /* ==================== 9.5 发音语调拆解（重音/停顿/升降调/跟读对比）与录音作业自动标签 ==================== */
  const UNSTRESSED_WORDS = new Set([
    'a', 'an', 'the', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'as',
    'is', 'are', 'was', 'were', 'be', 'been', 'being', 'am', 'do', 'does', 'did',
    'have', 'has', 'had', 'can', 'could', 'will', 'would', 'shall', 'should', 'may', 'might', 'must',
    'and', 'or', 'but', 'so', 'yet', 'if', 'that', 'which', 'who', 'whom', 'whose',
    'this', 'these', 'those', 'it', 'its', 'we', 'us', 'our', 'they', 'them', 'their',
    'you', 'your', 'i', 'me', 'my', 'he', 'him', 'his', 'she', 'her', 'than', 'into', 'onto', 'per'
  ]);

  const STRESS_LEXICON = {
    perspective: { split: 'per-ˈspec-tive', ipa: '/pəˈspektɪv/' },
    practical: { split: 'ˈprac-ti-cal', ipa: '/ˈpræktɪkl/' },
    balanced: { split: 'ˈbal-anced', ipa: '/ˈbælənst/' },
    balance: { split: 'ˈbal-ance', ipa: '/ˈbæləns/' },
    proposal: { split: 'pro-ˈpo-sal', ipa: '/prəˈpəʊzl/' },
    genuinely: { split: 'ˈgen-u-ine-ly', ipa: '/ˈdʒenjuɪnli/' },
    benefits: { split: 'ˈben-e-fits', ipa: '/ˈbenɪfɪts/' },
    beneficial: { split: 'ben-e-ˈfi-cial', ipa: '/ˌbenɪˈfɪʃl/' },
    unintended: { split: 'un-in-ˈten-ded', ipa: '/ˌʌnɪnˈtendɪd/' },
    burnout: { split: 'ˈburn-out', ipa: '/ˈbɜːnaʊt/' },
    granted: { split: 'ˈgran-ted', ipa: '/ˈɡrɑːntɪd/' },
    schedules: { split: 'ˈsched-ules', ipa: '/ˈʃedjuːlz/' },
    schedule: { split: 'ˈsched-ule', ipa: '/ˈʃedjuːl/' },
    demanding: { split: 'de-ˈman-ding', ipa: '/dɪˈmɑːndɪŋ/' },
    nonetheless: { split: 'none-the-ˈless', ipa: '/ˌnʌnðəˈles/' },
    nevertheless: { split: 'nev-er-the-ˈless', ipa: '/ˌnevəðəˈles/' },
    feasible: { split: 'ˈfea-si-ble', ipa: '/ˈfiːzəbl/' },
    students: { split: 'ˈstu-dents', ipa: '/ˈstjuːdnts/' },
    secondary: { split: 'ˈsec-on-dar-y', ipa: '/ˈsekəndri/' },
    overwhelmed: { split: 'o-ver-ˈwhelmed', ipa: '/ˌəʊvəˈwelmd/' },
    campus: { split: 'ˈcam-pus', ipa: '/ˈkæmpəs/' },
    regular: { split: 'ˈreg-u-lar', ipa: '/ˈreɡjələ(r)/' },
    adopting: { split: 'a-ˈdop-ting', ipa: '/əˈdɒptɪŋ/' },
    guarding: { split: 'ˈguar-ding', ipa: '/ˈɡɑːdɪŋ/' },
    against: { split: 'a-ˈgainst', ipa: '/əˈɡenst/' },
    concern: { split: 'con-ˈcern', ipa: '/kənˈsɜːn/' },
    onboard: { split: 'on-ˈboard', ipa: '/ˌɒnˈbɔːd/' },
    smartest: { split: 'ˈsmar-test', ipa: '/ˈsmɑːtɪst/' },
    enforcing: { split: 'en-ˈfor-cing', ipa: '/ɪnˈfɔːsɪŋ/' },
    overnight: { split: 'o-ver-ˈnight', ipa: '/ˌəʊvəˈnaɪt/' },
    feedback: { split: 'ˈfeed-back', ipa: '/ˈfiːdbæk/' },
    reacting: { split: 're-ˈac-ting', ipa: '/riˈæktɪŋ/' },
    prohibition: { split: 'pro-hi-ˈbi-tion', ipa: '/ˌprəʊɪˈbɪʃn/' },
    permitting: { split: 'per-ˈmit-ting', ipa: '/pəˈmɪtɪŋ/' },
    coordination: { split: 'co-or-di-ˈna-tion', ipa: '/kəʊˌɔːdɪˈneɪʃn/' },
    supervised: { split: 'ˈsu-per-vised', ipa: '/ˈsuːpəvaɪzd/' },
    healthier: { split: 'ˈheal-thi-er', ipa: '/ˈhelθiə(r)/' },
    completely: { split: 'com-ˈplete-ly', ipa: '/kəmˈpliːtli/' },
    smartphones: { split: 'ˈsmart-phones', ipa: '/ˈsmɑːtfəʊnz/' },
    classroom: { split: 'ˈclass-room', ipa: '/ˈklɑːsruːm/' },
    distractions: { split: 'dis-ˈtrac-tions', ipa: '/dɪˈstrækʃnz/' },
    indispensable: { split: 'in-dis-ˈpen-sa-ble', ipa: '/ˌɪndɪˈspensəbl/' },
    convenient: { split: 'con-ˈve-nient', ipa: '/kənˈviːniənt/' },
    personally: { split: 'ˈper-son-al-ly', ipa: '/ˈpɜːsənəli/' },
    ultimately: { split: 'ˈul-ti-mate-ly', ipa: '/ˈʌltɪmətli/' },
    admittedly: { split: 'ad-ˈmit-ted-ly', ipa: '/ədˈmɪtɪdli/' },
    consequently: { split: 'ˈcon-se-quent-ly', ipa: '/ˈkɒnsɪkwəntli/' },
    furthermore: { split: 'fur-ther-ˈmore', ipa: '/ˌfɜːðəˈmɔː(r)/' },
    however: { split: 'how-ˈev-er', ipa: '/haʊˈevə(r)/' },
    academic: { split: 'ac-a-ˈdem-ic', ipa: '/ˌækəˈdemɪk/' },
    performance: { split: 'per-ˈfor-mance', ipa: '/pəˈfɔːməns/' },
    environment: { split: 'en-ˈvi-ron-ment', ipa: '/ɪnˈvaɪrənmənt/' },
    sustainable: { split: 'sus-ˈtain-a-ble', ipa: '/səˈsteɪnəbl/' },
    compromise: { split: 'ˈcom-pro-mise', ipa: '/ˈkɒmprəmaɪz/' },
    initiative: { split: 'i-ˈni-tia-tive', ipa: '/ɪˈnɪʃətɪv/' },
    participate: { split: 'par-ˈtic-i-pate', ipa: '/pɑːˈtɪsɪpeɪt/' },
    opportunity: { split: 'op-por-ˈtu-ni-ty', ipa: '/ˌɒpəˈtjuːnəti/' },
    responsibility: { split: 're-spon-si-ˈbil-i-ty', ipa: '/rɪˌspɒnsəˈbɪləti/' },
    community: { split: 'com-ˈmu-ni-ty', ipa: '/kəˈmjuːnəti/' },
    technology: { split: 'tech-ˈnol-o-gy', ipa: '/tekˈnɒlədʒi/' },
    important: { split: 'im-ˈpor-tant', ipa: '/ɪmˈpɔːtnt/' },
    meaningful: { split: 'ˈmean-ing-ful', ipa: '/ˈmiːnɪŋfl/' },
    essential: { split: 'es-ˈsen-tial', ipa: '/ɪˈsenʃl/' },
    significant: { split: 'sig-ˈnif-i-cant', ipa: '/sɪɡˈnɪfɪkənt/' },
    confidence: { split: 'ˈcon-fi-dence', ipa: '/ˈkɒnfɪdəns/' },
    athletes: { split: 'ˈath-letes', ipa: '/ˈæθliːts/' },
    persistence: { split: 'per-ˈsis-tence', ipa: '/pəˈsɪstəns/' },
    alternative: { split: 'al-ˈter-na-tive', ipa: '/ɔːlˈtɜːnətɪv/' },
    encouragement: { split: 'en-ˈcour-age-ment', ipa: '/ɪnˈkʌrɪdʒmənt/' },
    specifically: { split: 'spe-ˈcif-i-cal-ly', ipa: '/spəˈsɪfɪkli/' },
    definitely: { split: 'ˈdef-i-nite-ly', ipa: '/ˈdefɪnətli/' },
    activities: { split: 'ac-ˈtiv-i-ties', ipa: '/ækˈtɪvətiz/' },
    timetables: { split: 'ˈtime-ta-bles', ipa: '/ˈtaɪmteɪblz/' },
    recharge: { split: 're-ˈcharge', ipa: '/ˌriːˈtʃɑːdʒ/' },
    allows: { split: 'al-ˈlows', ipa: '/əˈlaʊz/' },
    because: { split: 'be-ˈcause', ipa: '/bɪˈkɒz/' },
    taking: { split: 'ˈta-king', ipa: '/ˈteɪkɪŋ/' },
    resilient: { split: 're-ˈsil-ient', ipa: '/rɪˈzɪliənt/' },
    constantly: { split: 'ˈcon-stant-ly', ipa: '/ˈkɒnstəntli/' },
    hectic: { split: 'ˈhec-tic', ipa: '/ˈhektɪk/' },
    vital: { split: 'ˈvi-tal', ipa: '/ˈvaɪtl/' },
    avoid: { split: 'a-ˈvoid', ipa: '/əˈvɔɪd/' },
    rather: { split: 'ˈra-ther', ipa: '/ˈrɑːðə(r)/' },
    imposing: { split: 'im-ˈpos-ing', ipa: '/ɪmˈpəʊzɪŋ/' },
    blanket: { split: 'ˈblan-ket', ipa: '/ˈblæŋkɪt/' },
    strictly: { split: 'ˈstrict-ly', ipa: '/ˈstrɪktli/' },
    learning: { split: 'ˈlearn-ing', ipa: '/ˈlɜːnɪŋ/' },
    strikes: { split: 'ˈstrikes', ipa: '/straɪks/' },
    post: { split: 'ˈpost', ipa: '/pəʊst/' },
    relaxing: { split: 're-ˈlax-ing', ipa: '/rɪˈlæksɪŋ/' },
    instead: { split: 'in-ˈstead', ipa: '/ɪnˈsted/' }
  };

  function splitWordStress(word) {
    const raw = String(word || '').toLowerCase().replace(/^[^a-z-]+|[^a-z-]+$/g, '');
    if (!raw) return { split: '', ipa: '' };
    if (raw.includes('-')) {
      const parts = raw.split('-').filter(Boolean);
      const anyMapped = parts.some(p => STRESS_LEXICON[p]);
      if (!anyMapped) return { split: '', ipa: '' };
      return {
        split: parts.map((p, i) => (STRESS_LEXICON[p] ? STRESS_LEXICON[p].split : (i === 0 ? `ˈ${p}` : p))).join('-'),
        ipa: ''
      };
    }
    const clean = raw.replace(/[^a-z]/g, '');
    if (!clean) return { split: '', ipa: '' };
    if (STRESS_LEXICON[clean]) return STRESS_LEXICON[clean];
    if (clean.length < 8) return { split: '', ipa: '' };
    const protectedWord = clean
      .replace(/ch/g, 'Ç')
      .replace(/sh/g, 'Ş')
      .replace(/th/g, 'Þ')
      .replace(/ph/g, 'Ƒ')
      .replace(/qu/g, 'Ǫ');
    const syls = (protectedWord.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy]+(?![aeiouy]))?/gi) || [protectedWord])
      .map(s => s.replace(/Ç/g, 'ch').replace(/Ş/g, 'sh').replace(/Þ/g, 'th').replace(/Ƒ/g, 'ph').replace(/Ǫ/g, 'qu'));
    if (syls.length <= 1) return { split: '', ipa: '' };
    let stressIdx = 0;
    if (/(tion|sion|ic|ical|ity|ious|eous|ial)$/.test(clean) && syls.length >= 2) {
      stressIdx = syls.length - 2;
    } else if (/^(un|in|re|de|dis|pro|con|pre|en|ex|ad)/.test(clean) && syls.length >= 2) {
      stressIdx = 1;
    }
    const split = syls.map((s, idx) => (idx === stressIdx ? `ˈ${s}` : s)).join('-');
    return { split, ipa: '' };
  }

  function analyzeSentenceProsody(sentence, opts = {}) {
    const raw = String(sentence || '').trim();
    if (!raw) {
      return {
        text: '',
        sourceLabel: opts.sourceLabel || '朗读拆解',
        role: opts.role || 'sample',
        tokens: [],
        focusWords: [],
        stressCount: 0,
        pauseCount: 0,
        toneSummary: '',
        rhythmTip: '',
        audioUrl: opts.audioUrl || '',
        peaks: opts.peaks || [],
        durationMs: opts.durationMs || 0
      };
    }

    const clausePauseAfterWord = new Set(['because', 'while', 'although', 'though', 'whereas', 'unless', 'since', 'whether']);
    const rawParts = raw.split(/\s+/).filter(Boolean);
    const tokens = [];
    const focusWordsMap = new Map();
    const isYesNoQuestion = /\?$/.test(raw) && /^(do|does|did|is|are|was|were|can|could|would|should|will|have|has|may|might)\b/i.test(raw);
    const hasWhOpener = /\?$/.test(raw) && /\b(what|why|how|who|whom|whose|where|when|which)\b/i.test(raw);
    let wordsSincePause = 0;

    rawParts.forEach((part, idx) => {
      const m = part.match(/^([("'“‘]*)([A-Za-z0-9'’-]+)([.,!?;:"”’)—]*)$/);
      if (!m) {
        if (/^[—-]+$/.test(part)) {
          tokens.push({ type: 'pause', pauseKind: 'short', label: '|' });
          wordsSincePause = 0;
        } else {
          tokens.push({ type: 'word', text: part, cleanWord: '', stressed: false });
        }
        return;
      }

      const leadPunct = m[1] || '';
      const coreWord = m[2];
      const trailPunct = m[3] || '';
      const low = coreWord.toLowerCase().replace(/’/g, "'");

      if (wordsSincePause >= 4 && clausePauseAfterWord.has(low) && idx > 0) {
        const prevToken = tokens[tokens.length - 1];
        if (!prevToken || prevToken.type !== 'pause') {
          tokens.push({ type: 'pause', pauseKind: 'short', label: '|' });
          wordsSincePause = 0;
        }
      }

      const isNegativeContraction = /(n't|'t|'ll|'d|'ve|'re)$/.test(low) && !/^(it's|that's|what's)$/.test(low);
      const isStrongConnector = /^(however|nonetheless|nevertheless|granted|admittedly|personally|ultimately|especially|specifically|not|never|only|very|more|most|still|far|genuinely|firmly)$/.test(low);
      const isContentWord = (!UNSTRESSED_WORDS.has(low) && coreWord.replace(/[^A-Za-z]/g, '').length >= 3) || isNegativeContraction || isStrongConnector;

      // Avoid overly dense stress on two short words back-to-back unless clause opener/pivot
      const prevWord = tokens.slice().reverse().find(t => t.type === 'word');
      const stressed = isContentWord && (!prevWord || !prevWord.stressed || coreWord.length >= 7 || isStrongConnector || isNegativeContraction);
      const stressMeta = stressed && coreWord.length >= 6 ? splitWordStress(coreWord) : { split: '', ipa: '' };

      if (stressed && coreWord.length >= 7 && !focusWordsMap.has(low) && focusWordsMap.size < 4) {
        focusWordsMap.set(low, {
          word: coreWord,
          split: stressMeta.split,
          ipa: stressMeta.ipa
        });
      }

      tokens.push({
        type: 'word',
        text: leadPunct + coreWord + trailPunct,
        cleanWord: low,
        stressed,
        syllableSplit: stressMeta.split,
        ipa: stressMeta.ipa,
        wordIdx: idx
      });
      wordsSincePause += 1;

      const isTerminal = /[.!?]["”’]?$/.test(trailPunct);
      const isCommaPause = /[,;:—]["”’]?$/.test(trailPunct);
      const isLastToken = idx === rawParts.length - 1;

      if (isCommaPause && !isLastToken) {
        tokens.push({ type: 'tone', tone: 'rise', label: '↗' });
        tokens.push({ type: 'pause', pauseKind: 'short', label: '|' });
        wordsSincePause = 0;
      } else if (isTerminal || isLastToken) {
        const endTone = /\?/.test(trailPunct)
          ? (isYesNoQuestion && !hasWhOpener ? 'rise' : 'fall')
          : 'fall';
        tokens.push({ type: 'tone', tone: endTone, label: endTone === 'rise' ? '↗' : '↘' });
        tokens.push({ type: 'pause', pauseKind: 'long', label: '‖' });
        wordsSincePause = 0;
      }
    });

    const stressWords = tokens.filter(t => t.type === 'word' && t.stressed).map(t => t.cleanWord);
    const pauseTokens = tokens.filter(t => t.type === 'pause');
    const riseCount = tokens.filter(t => t.type === 'tone' && t.tone === 'rise').length;
    const fallCount = tokens.filter(t => t.type === 'tone' && t.tone === 'fall').length;

    const toneSummary = riseCount > 0 && fallCount > 0
      ? `前半意群/从句用 ↗ 升调保持话语延续（${riseCount} 处），句末核心结论用 ↘ 降调落稳`
      : (isYesNoQuestion
        ? '一般疑问句句尾使用 ↗ 升调，体现向队友礼貌求证与互动邀请感'
        : '陈述/特疑问句核心实词重读，句末自然使用 ↘ 降调收束以显考场自信');

    const firstFocus = Array.from(focusWordsMap.values())[0];
    const rhythmTip = opts.tip || (firstFocus
      ? `优先咬准重读实词「${firstFocus.split}」主重音，在「|」处换气 0.3s 切分意群，虚词（the/to/of/for）轻滑带过即可更地道。`
      : '保持“实词重读 + 虚词弱读 + | 意群短停”的波浪节奏，避免每个词平均用力。');

    return {
      text: raw,
      sourceLabel: opts.sourceLabel || '朗读拆解',
      role: opts.role || 'sample',
      persona: opts.persona || 'examiner',
      tokens,
      focusWords: Array.from(focusWordsMap.values()),
      stressCount: stressWords.length,
      pauseCount: pauseTokens.length,
      toneSummary,
      rhythmTip,
      audioUrl: opts.audioUrl || '',
      peaks: Array.isArray(opts.peaks) ? opts.peaks : [],
      durationMs: Number(opts.durationMs || 0)
    };
  }

  function detectHomeworkAutoTags({ mode = 'Part A', paper = null, question = null, utterances = [], coveredCount = 0, peerInteractions = 0, followUpAsked = false, followUpExpanded = false, audioStats = null }) {
    const cleanUtts = (utterances || []).map(u => String(u || '').trim()).filter(Boolean);
    const joined = cleanUtts.join(' ');
    const low = joined.toLowerCase();
    const words = low.match(/[a-z'-]+/g) || [];
    const wordCount = words.length;
    const sentences = joined.split(/[.!?]+/).map(s => s.trim()).filter(Boolean);
    const avgWordsPerSent = sentences.length ? (wordCount / sentences.length) : wordCount;

    // 1. 卡顿（犹豫词、重复、片段过碎、真实录音静音停顿过长）
    const fillerMatch = joined.match(/\b(um+|uh+|er+|erm+|ah+)\b/i);
    const stutterMatch = low.match(/\b([a-z]{1,12})\s+\1\b/);
    const ellipsisPause = /\.{3}|--/.test(joined);
    const acPauses = Number((audioStats && audioStats.pauseCount) || 0);
    const acDurationMs = Number((audioStats && audioStats.durationMs) || 0);
    const wpm = acDurationMs >= 8000 ? Math.round((wordCount / (acDurationMs / 60000))) : 0;
    const slowSpeech = wpm > 0 && wpm < 68;
    const choppyText = wordCount === 0 || wordCount < 16 || (sentences.length >= 2 && avgWordsPerSent < 6.5);
    const hesitationFlagged = Boolean(fillerMatch || stutterMatch || ellipsisPause || acPauses >= 2 || slowSpeech || choppyText);
    const hesitationReasons = [];
    if (fillerMatch) hesitationReasons.push(`出现口语犹豫词「${fillerMatch[0]}」`);
    if (stutterMatch) hesitationReasons.push(`出现词语重复「${stutterMatch[0]}」`);
    if (ellipsisPause) hesitationReasons.push('作答句段含明显省略停顿，连贯表达偏中断');
    if (acPauses >= 2) hesitationReasons.push(`录音检测到 ${acPauses} 处明显句中停顿`);
    if (slowSpeech) hesitationReasons.push(`语速偏缓（约 ${wpm} 词/分）`);
    if (choppyText) hesitationReasons.push(wordCount < 16 ? `有效英文产出仅 ${wordCount} 词、连续表达中断` : '单句平均偏碎，缺少意群连贯');

    // 2. 语法错（典型港校/中式英语结构与一致错误）
    const grammarErrors = [];
    if (/\b(although|though|even though)\b[^.!?]{2,80}\bbut\b/i.test(joined)) {
      grammarErrors.push('「although / though ... but」连词冗余');
    }
    if (/\bbecause\b[^.!?]{2,80}\bso\b/i.test(joined)) {
      grammarErrors.push('「because ... so」因果连词重复');
    }
    if (/\bthere\s+(have|has)\b/i.test(joined)) {
      grammarErrors.push('误用「there have/has」（应改为 there is/are）');
    }
    if (/\b(students|teenagers|people|parents|teachers|friends|children|phones|rules|schools|apps|they|we)\s+(is|was|has|does|makes|helps|brings|gives)\b/i.test(joined) || /\b(everyone|everybody|nobody|someone|he|she|it|this|that)\s+(are|were|have|do)\b/i.test(joined) || /\bI\s+(is|are|has|does)\b/.test(joined)) {
      grammarErrors.push('主谓单复数不一致');
    }
    if (/\b(more|most)\s+(better|worse|easier|harder|bigger|cheaper|faster|more|best|worst)\b/i.test(joined)) {
      grammarErrors.push('比较级/最高级重复修饰');
    }
    if (/\bvery\s+(like|love|agree|hope|enjoy|want|need|support|welcome|can)\b/i.test(joined)) {
      grammarErrors.push('误用「very + 实义动词/情态动词」（宜用 really / strongly / quite）');
    }
    if (/\b(can|could|should|must|will|would|may|might)\s+to\s+[a-z]+\b/i.test(joined)) {
      grammarErrors.push('情态动词后误加「to」');
    }
    if (/\b(discuss about|despite of|depend with|suggest\s+(?:him|her|them|us|me|students)\s+to)\b/i.test(joined)) {
      grammarErrors.push('动词/介词固定搭配错误');
    }
    if (/\b(?:good\s+for|important\s+for|without|by)\s+(learn|relax|study|help|solve|save|make|improve|use)\b/i.test(joined)) {
      grammarErrors.push('介词后误用动词原形（应使用 V-ing）');
    }
    if (wordCount > 0 && wordCount <= 5 && !/\b(is|are|am|was|were|have|has|had|do|does|did|can|could|will|would|should|think|agree|believe|feel|like|need|want|help|bring|make|support|improve)\b/i.test(low)) {
      grammarErrors.push('存在缺少谓语动词的零碎短语');
    }
    const grammarFlagged = grammarErrors.length > 0;

    // 3. 扣题弱（关键词重合度 & Part A 议纲推进）
    const stopTopic = new Set(['about', 'should', 'would', 'could', 'think', 'agree', 'disagree', 'students', 'school', 'schools', 'people', 'young', 'hong', 'kong', 'more', 'most', 'your', 'with', 'that', 'this', 'from', 'they', 'their', 'what', 'why', 'how', 'when', 'which', 'pros', 'cons', 'whether', 'other', 'else', 'anything', 'important']);
    const refText = [
      paper && paper.titleEn,
      paper && paper.stimulusTitle,
      ...((paper && paper.partABullets) || []),
      question && question.en
    ].filter(Boolean).join(' ').toLowerCase();
    const refTerms = Array.from(new Set((refText.match(/[a-z]{4,}/g) || []).filter(w => !stopTopic.has(w))));
    const wordSet = new Set(words.map(w => w.replace(/(s|es|ed|ing)$/, '')));
    let topicHits = 0;
    refTerms.forEach(t => {
      const stem = t.replace(/(s|es|ed|ing)$/, '');
      if (low.includes(t) || wordSet.has(stem)) topicHits += 1;
    });
    const isPartB = /part\s*b/i.test(String(mode || ''));
    const lowBullets = !isPartB && Number(coveredCount || 0) <= 1;
    const relevanceFlagged = wordCount === 0 || (refTerms.length > 0 && topicHits === 0) || (wordCount >= 18 && refTerms.length >= 4 && topicHits < 1) || lowBullets;
    const relevanceDetail = relevanceFlagged
      ? (lowBullets
        ? `议纲仅推进 ${coveredCount || 0} 项，且紧扣题干核心关键词不足（命中 ${topicHits} 个）`
        : `作答较少扣住题干核心概念词（仅命中 ${topicHits} 处），易流于空泛套话`)
      : `紧扣题干议题，有效覆盖核心关键词（命中 ${topicHits} 处${!isPartB ? ` · 议纲 ${coveredCount} 项` : ''}）`;

    // 4. 缺少拓展（因果解释、实例细节、正反让步）
    const hasReason = /\b(because|since|as a result|therefore|thus|so that|helps|allows|prevents|leads to)\b/i.test(joined);
    const hasExample = /\b(for example|for instance|such as|like|in my school|hong kong|form \d|peer|campus|club|class|weekend)\b/i.test(joined);
    const hasContrast = /\b(however|although|though|granted|admittedly|while|whereas|nonetheless|nevertheless|on the other hand|despite|but)\b/i.test(joined);
    const devSignals = (hasReason ? 1 : 0) + (hasExample ? 1 : 0) + (hasContrast ? 1 : 0);
    const elaborationFlagged = wordCount < 35 || devSignals === 0 || (wordCount < 52 && devSignals < 2);
    const missingParts = [];
    if (!hasReason) missingParts.push('因果剖析');
    if (!hasExample) missingParts.push('具体校情/生活例证');
    if (!hasContrast) missingParts.push('正反让步视角');
    const elaborationDetail = elaborationFlagged
      ? (wordCount < 35 ? `总词数偏少（${wordCount} 词），缺「${missingParts.slice(0, 2).join(' + ') || '细节延展'}」` : `论证偏平面，建议补充「${missingParts.join('、') || '深入举例'}」`)
      : '已结合原因、具体例证与正反权衡自然延展论点';

    // 5. 不会互动（Part A / 全真模考小组互动；Part B 仅在追问未展开时提醒）
    const interactionApplicable = !isPartB || followUpAsked;
    let interactionFlagged = false;
    let interactionDetail = '';
    if (!isPartB) {
      const pi = Number(peerInteractions || 0);
      interactionFlagged = pi < 2;
      interactionDetail = interactionFlagged
        ? `主动承接或点名队友仅 ${pi} 次，建议多用「Building on Bosco/Chloe...」及「Jason, what do you think?」`
        : `能主动承接队友观点并点名互动（共 ${pi} 次），有效维持讨论流动性`;
    } else if (followUpAsked) {
      interactionFlagged = !followUpExpanded;
      interactionDetail = interactionFlagged
        ? '考官追问后仍未作具体展开，建议顺接追问补充 2 句实例'
        : '面对考官追问能顺势接话并补充实质例证';
    } else {
      interactionDetail = 'Part B 个人短讲以独立陈述为主（未触发考官追问）';
    }

    const checks = [
      {
        key: 'hesitation',
        label: '卡顿',
        applicable: true,
        flagged: hesitationFlagged,
        detail: hesitationFlagged ? hesitationReasons.join('；') : '语流相对连贯，无明显犹豫词或破碎停顿'
      },
      {
        key: 'grammar',
        label: '语法错',
        applicable: true,
        flagged: grammarFlagged,
        detail: grammarFlagged ? `检测到：${grammarErrors.join('；')}` : '基本句型与主谓一致控制稳定'
      },
      {
        key: 'relevance',
        label: '扣题弱',
        applicable: true,
        flagged: relevanceFlagged,
        detail: relevanceDetail
      },
      {
        key: 'elaboration',
        label: '缺少拓展',
        applicable: true,
        flagged: elaborationFlagged,
        detail: elaborationDetail
      },
      {
        key: 'interaction',
        label: '不会互动',
        applicable: interactionApplicable,
        flagged: interactionFlagged,
        detail: interactionDetail
      }
    ];

    const flaggedTags = checks.filter(c => c.flagged).map(c => c.label);
    const summaryText = flaggedTags.length
      ? `系统自动识别 ${flaggedTags.length} 项待改进标签：${flaggedTags.join('、')}`
      : '表达流畅、切题且结构饱满，未检出明显失分标签';

    return {
      flaggedTags,
      checks,
      summaryText,
      audioSummary: acDurationMs > 0
        ? { durationSec: Math.max(1, Math.round(acDurationMs / 1000)), pauseCount: acPauses, wpm }
        : null
    };
  }

  function buildReportProsodyItems(rep) {
    if (!rep) return [];
    const items = [];
    const firstUpgrade = Array.isArray(rep.upgrades) && rep.upgrades[0] ? rep.upgrades[0] : null;
    const targetUpText = firstUpgrade && firstUpgrade.upgraded ? firstUpgrade.upgraded : '';
    const origText = (firstUpgrade && firstUpgrade.original) || (rep.studentSentences && rep.studentSentences[0]) || rep.transcript || '';
    const sampleScript = rep.modelTurn || rep.sampleScript || rep.partBSampleScript || '';
    const audioClips = Array.isArray(rep.audioClips) ? rep.audioClips : [];
    const bestClip = audioClips.find(c => c && (c.audioUrl || (c.peaks && c.peaks.length))) || null;

    if (targetUpText) {
      items.push(analyzeSentenceProsody(targetUpText, {
        sourceLabel: '5** 升档示范句',
        role: 'upgrade',
        persona: rep.mode === 'Part A' ? 'chloe' : 'examiner',
        tip: firstUpgrade.note || '重点咬准加粗重音词与「|」意群停顿，尾音自然下沉显露自信。'
      }));
    }

    if (sampleScript && sampleScript.trim() !== targetUpText.trim()) {
      const firstTwo = sampleScript.split(/(?<=[.!?])\s+/).slice(0, 2).join(' ');
      items.push(analyzeSentenceProsody(firstTwo, {
        sourceLabel: rep.mode === 'Part A' ? 'Band 7 接话示范' : 'Band 7 考官范读句',
        role: 'sample',
        persona: rep.mode === 'Part A' ? 'chloe' : 'examiner'
      }));
    }

    if (origText && origText.trim() && !/^\(Candidate/.test(origText.trim())) {
      const trimmedOrig = origText.split(/(?<=[.!?])\s+/).slice(0, 2).join(' ');
      if (trimmedOrig.trim() !== targetUpText.trim()) {
        items.push(analyzeSentenceProsody(trimmedOrig, {
          sourceLabel: '本人原句节奏诊断',
          role: 'student',
          persona: 'aria',
          audioUrl: bestClip ? bestClip.audioUrl : '',
          peaks: bestClip ? bestClip.peaks : [],
          durationMs: bestClip ? bestClip.durationMs : 0,
          tip: bestClip && bestClip.pauseCount >= 2
            ? `原声检测到 ${bestClip.pauseCount} 处句中停顿：建议对照「5** 升档示范句」按「|」意群一口气连读，避免在虚词后卡顿。`
            : '对比「5** 升档示范句」观察实词重读分布，把重要信息词（名词/动词/转折副词）读重、介词冠词轻带过。'
        }));
      }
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

  function enrichReportDiagnostics(report, { mode = 'Part A', paper = null, question = null, utterances = [], coveredCount = 0, peerInteractions = 0, followUpAsked = false, followUpExpanded = false, audioClips = [] } = {}) {
    if (!report || typeof report !== 'object') return report;
    const cleanClips = (audioClips || []).filter(Boolean);
    const audioStats = mergeAutoStatsFromClips(cleanClips);
    const cleanUtts = (utterances || []).map(u => String(u || '').trim()).filter(u => u && !/^\(Candidate/.test(u));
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
    out.prosodyItems = buildReportProsodyItems(out);
    return out;
  }

  function ensureReportDiagnostics(report) {
    if (!report || typeof report !== 'object') return report;
    const isMock = !report.mode || (report.partAStats && report.partBStats);
    const mode = isMock ? 'Full Mock' : (report.mode || 'Part A');
    const paper = report.paperId ? getPaperById(report.paperId) : null;
    const utterances = Array.isArray(report.studentSentences) && report.studentSentences.length
      ? report.studentSentences
      : [
          report.transcript,
          report.partBStats && report.partBStats.transcript,
          ...((report.upgrades || []).map(u => u && u.original))
        ].filter(u => u && !/^\(Candidate/.test(String(u)));

    const autoTags = (report.autoTags && Array.isArray(report.autoTags.checks) && report.autoTags.checks.length)
      ? report.autoTags
      : detectHomeworkAutoTags({
          mode: mode === 'Full Mock' ? 'Part A' : mode,
          paper,
          question: mode === 'Part B' ? { en: report.paperTitle } : (report.partBStats ? { en: report.partBStats.questionEn } : null),
          utterances,
          coveredCount: (report.metrics && report.metrics.bulletsCovered) || (report.partAStats && report.partAStats.bulletsCovered) || (mode === 'Part B' ? 2 : 0),
          peerInteractions: (report.metrics && report.metrics.peerInteractions) || (report.partAStats && report.partAStats.peerLinks) || 0,
          audioStats: null
        });

    const prosodyItems = (Array.isArray(report.prosodyItems) && report.prosodyItems.length)
      ? report.prosodyItems
      : buildReportProsodyItems(report);

    return {
      ...report,
      autoTags,
      prosodyItems
    };
  }

  Object.assign(D, {
    analyzeSentenceProsody,
    detectHomeworkAutoTags,
    buildReportProsodyItems,
    compareShadowReading,
    enrichReportDiagnostics,
    ensureReportDiagnostics
  });
})(window);
