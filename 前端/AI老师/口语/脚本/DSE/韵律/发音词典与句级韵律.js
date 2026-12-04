/**
 * DSE 口语重音词典与句级韵律分析引擎 (前端/AI老师/口语/脚本/DSE/韵律/发音词典与句级韵律.js)
 */
(function (global) {
  'use strict';
  const D = global.DseEngine;
  const getPaperById = (...a) => D.getPaperById(...a);
  const _NS = (D._prosody = D._prosody || {});

  /* ==================== 9.5 发音语调拆解（重音/停顿/升降调/跟读对比）与口语表现自动诊断 ==================== */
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
    instead: { split: 'in-ˈstead', ipa: '/ɪnˈsted/' },
    // 日常对话高频多音节词与 IPA 音标
    morning: { split: 'ˈmorn-ing', ipa: '/ˈmɔːnɪŋ/' },
    welcome: { split: 'ˈwel-come', ipa: '/ˈwelkəm/' },
    sunshine: { split: 'ˈsun-shine', ipa: '/ˈsʌnʃaɪn/' },
    started: { split: 'ˈstar-ted', ipa: '/ˈstɑːtɪd/' },
    sugar: { split: 'ˈsu-gar', ipa: '/ˈʃʊɡə(r)/' },
    latte: { split: 'ˈlat-te', ipa: '/ˈlɑːteɪ/' },
    blueberry: { split: 'ˈblue-ber-ry', ipa: '/ˈbluːbəri/' },
    muffins: { split: 'ˈmuf-fins', ipa: '/ˈmʌfɪnz/' },
    practiced: { split: 'ˈprac-ticed', ipa: '/ˈpræktɪst/' },
    english: { split: 'ˈEng-lish', ipa: '/ˈɪŋɡlɪʃ/' },
    reading: { split: 'ˈread-ing', ipa: '/ˈriːdɪŋ/' },
    breakfast: { split: 'ˈbreak-fast', ipa: '/ˈbrekfəst/' },
    awesome: { split: 'ˈawe-some', ipa: '/ˈɔːsəm/' },
    studying: { split: 'ˈstud-y-ing', ipa: '/ˈstʌdiɪŋ/' },
    usually: { split: 'ˈu-su-al-ly', ipa: '/ˈjuːʒuəli/' },
    together: { split: 'to-ˈgeth-er', ipa: '/təˈɡeðə(r)/' },
    finished: { split: 'ˈfin-ished', ipa: '/ˈfɪnɪʃt/' },
    homework: { split: 'ˈhome-work', ipa: '/ˈhəʊmwɜːk/' },
    answering: { split: 'ˈan-swer-ing', ipa: '/ˈɑːnsərɪŋ/' },
    debate: { split: 'de-ˈbate', ipa: '/dɪˈbeɪt/' },
    sharpen: { split: 'ˈshar-pen', ipa: '/ˈʃɑːpən/' },
    critical: { split: 'ˈcrit-i-cal', ipa: '/ˈkrɪtɪkl/' },
    thinking: { split: 'ˈthin-king', ipa: '/ˈθɪŋkɪŋ/' },
    fantastic: { split: 'fan-ˈtas-tic', ipa: '/fænˈtæstɪk/' },
    weekly: { split: 'ˈweek-ly', ipa: '/ˈwiːkli/' },
    fridays: { split: 'ˈFri-days', ipa: '/ˈfraɪdeɪz/' },
    friday: { split: 'ˈFri-day', ipa: '/ˈfraɪdeɪ/' },
    totally: { split: 'ˈto-tal-ly', ipa: '/ˈtəʊtəli/' },
    playing: { split: 'ˈplay-ing', ipa: '/ˈpleɪɪŋ/' },
    basketball: { split: 'ˈbas-ket-ball', ipa: '/ˈbɑːskɪtbɔːl/' },
    weekend: { split: 'ˈweek-end', ipa: '/ˈwiːkend/' },
    weekends: { split: 'ˈweek-ends', ipa: '/ˈwiːkendz/' },
    classmates: { split: 'ˈclass-mates', ipa: '/ˈklɑːsmeɪts/' },
    excuse: { split: 'ex-ˈcuse', ipa: '/ɪkˈskjuːs/' },
    nearest: { split: 'ˈnear-est', ipa: '/ˈnɪərɪst/' },
    subway: { split: 'ˈsub-way', ipa: '/ˈsʌbweɪ/' },
    station: { split: 'ˈsta-tion', ipa: '/ˈsteɪʃn/' },
    museum: { split: 'mu-ˈse-um', ipa: '/mjuˈziːəm/' },
    introduce: { split: 'in-tro-ˈduce', ipa: '/ˌɪntrəˈdjuːs/' },
    favorite: { split: 'ˈfa-vo-rite', ipa: '/ˈfeɪvərɪt/' },
    favourite: { split: 'ˈfa-vou-rite', ipa: '/ˈfeɪvərɪt/' },
    subject: { split: 'ˈsub-ject', ipa: '/ˈsʌbdʒɪkt/' },
    library: { split: 'ˈli-brar-y', ipa: '/ˈlaɪbrəri/' },
    politely: { split: 'po-ˈlite-ly', ipa: '/pəˈlaɪtli/' },
    delicious: { split: 'de-ˈli-cious', ipa: '/dɪˈlɪʃəs/' },
    restaurant: { split: 'ˈres-tau-rant', ipa: '/ˈrestrɒnt/' },
    umbrella: { split: 'um-ˈbrel-la', ipa: '/ʌmˈbrelə/' },
    interested: { split: 'ˈin-ter-es-ted', ipa: '/ˈɪntrəstɪd/' },
    joining: { split: 'ˈjoin-ing', ipa: '/ˈdʒɔɪnɪŋ/' },
    really: { split: 'ˈreal-ly', ipa: '/ˈrɪəli/' },
    helpful: { split: 'ˈhelp-ful', ipa: '/ˈhelpfl/' },
    hobbies: { split: 'ˈhob-bies', ipa: '/ˈhɒbiz/' },
    practice: { split: 'ˈprac-tice', ipa: '/ˈpræktɪs/' },
    partner: { split: 'ˈpart-ner', ipa: '/ˈpɑːtnə(r)/' },
    weather: { split: 'ˈweath-er', ipa: '/ˈweðə(r)/' },
    feeling: { split: 'ˈfeel-ing', ipa: '/ˈfiːlɪŋ/' },
    asking: { split: 'ˈask-ing', ipa: '/ˈɑːskɪŋ/' },
    coffee: { split: 'ˈcof-fee', ipa: '/ˈkɒfi/' },
    prefer: { split: 'pre-ˈfer', ipa: '/prɪˈfɜː(r)/' },
    recommend: { split: 'rec-om-ˈmend', ipa: '/ˌrekəˈmend/' },
    improve: { split: 'im-ˈprove', ipa: '/ɪmˈpruːv/' },
    fluent: { split: 'ˈflu-ent', ipa: '/ˈfluːənt/' },
    natural: { split: 'ˈnat-u-ral', ipa: '/ˈnætʃrəl/' },
    tonight: { split: 'to-ˈnight', ipa: '/təˈnaɪt/' },
    tomorrow: { split: 'to-ˈmor-row', ipa: '/təˈmɒrəʊ/' },
    yesterday: { split: 'ˈyes-ter-day', ipa: '/ˈjestədeɪ/' },
    always: { split: 'ˈal-ways', ipa: '/ˈɔːlweɪz/' },
    travel: { split: 'ˈtrav-el', ipa: '/ˈtrævl/' },
    shopping: { split: 'ˈshop-ping', ipa: '/ˈʃɒpɪŋ/' },
    already: { split: 'al-ˈread-y', ipa: '/ɔːlˈredi/' }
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

      if (stressed && (coreWord.length >= 7 || (stressMeta.ipa && stressMeta.split.includes('-'))) && !focusWordsMap.has(low) && focusWordsMap.size < 4) {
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
      targetBand: opts.targetBand || null,
      tierReason: opts.tierReason || '',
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


  Object.assign(_NS, { UNSTRESSED_WORDS, STRESS_LEXICON, splitWordStress, analyzeSentenceProsody });
})(window);
