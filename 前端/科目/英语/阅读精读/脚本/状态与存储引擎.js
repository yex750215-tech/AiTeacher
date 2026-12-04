/**
 * HKDSE 阅读精读 — 状态持久化、六维能力模型、防盲抄检测、神经语音朗读与 AI 引擎 (脚本/状态与存储引擎.js)
 */
(function (global) {
  'use strict';

  const App = (global.DseReadApp = global.DseReadApp || {});
  const D = (global.DseReadData = global.DseReadData || {});

  const STORAGE_KEY = 'weixue_dse_reading_v1';
  const BRIDGE_ORIGIN = (function () {
    try {
      if (global.location && global.location.protocol && global.location.protocol.startsWith('http') && global.location.port === '8766') {
        return '';
      }
    } catch (e) {}
    return 'http://127.0.0.1:8766';
  })();

  const RADAR_DIMS = [
    { key: 'mainIdea', label: '主旨架构' },
    { key: 'detail', label: '细节定位' },
    { key: 'inference', label: '逻辑推理' },
    { key: 'paraphrase', label: '同义改写' },
    { key: 'syntax', label: '长难句解构' },
    { key: 'tone', label: '态度与修辞' }
  ];
  App.RADAR_DIMS = RADAR_DIMS;

  const DEFAULT_STORE = {
    completedPassageIds: [],
    passageScores: {},
    highlights: {},
    notes: {},
    collectedVocab: [],
    masteredWords: [],
    customPassages: [],
    customSentences: [],
    wrongLog: [],
    clausesCracked: 0,
    drillsCorrect: 0,
    radar: {
      mainIdea: 68,
      detail: 74,
      inference: 62,
      paraphrase: 58,
      syntax: 56,
      tone: 60
    }
  };

  function loadStore() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULT_STORE));
      const parsed = JSON.parse(raw);
      return {
        ...JSON.parse(JSON.stringify(DEFAULT_STORE)),
        ...parsed,
        radar: { ...DEFAULT_STORE.radar, ...(parsed.radar || {}) }
      };
    } catch (e) {
      return JSON.parse(JSON.stringify(DEFAULT_STORE));
    }
  }

  App.store = loadStore();

  App.saveStore = function () {
    try {
      global.localStorage && global.localStorage.setItem(STORAGE_KEY, JSON.stringify(App.store));
    } catch (e) {}
  };

  App.state = {
    view: 'hub',
    aiOnline: false,
    ttsAvailable: false,
    libPart: 'all',
    libCat: '全部',
    libSearch: '',
    currentPassage: null,
    step: 'skim',
    rtab: 'questions',
    xray: { syntax: false, ref: false, evidence: false, tone: false, bilingual: false },
    hlColor: 'none',
    paperTheme: 'white',
    fontSize: 'md',
    ttsVoice: 'en-GB-SoniaNeural',
    focusMode: false,
    activeParaIdx: 0,
    activeRefPronoun: '',
    activeQuestionId: '',
    userAnswers: {},
    submitted: false,
    aiGrades: {},
    chatHistory: [],
    skimSecLeft: 90,
    clockSecLeft: 900,
    clockRunning: false,
    noteModalParaIdx: 0,
    popoverWordObj: null,
    // 实验室/特训/词库状态
    activeSyntaxId: 'syn_01',
    onionLayer: 0,
    activeDrill: 'tfng',
    drillIdx: { tfng: 0, cloze: 0, context: 0, tone: 0 },
    matchRoundIdx: 0,
    vocabFilter: 'all',
    vocabSearch: '',
    flashcardIdx: 0,
    flashcardFlipped: false
  };

  App.$ = function (id) { return document.getElementById(id); };

  App.esc = function (str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  let toastTimer = null;
  App.showToast = function (msg) {
    const el = App.$('rd-toast');
    if (!el) return;
    el.textContent = String(msg || '');
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  };

  /* ==================== 语篇与词库聚合访问 ==================== */
  App.getAllPassages = function () {
    const a = Array.isArray(D.PART_A_PASSAGES) ? D.PART_A_PASSAGES : [];
    const b = Array.isArray(D.PART_B_PASSAGES) ? D.PART_B_PASSAGES : [];
    const c = Array.isArray(App.store.customPassages) ? App.store.customPassages : [];
    return [...c, ...a, ...b];
  };

  App.getPassageById = function (id) {
    return App.getAllPassages().find((p) => p.id === id) || null;
  };

  App.getAllSyntaxSentences = function () {
    const base = Array.isArray(D.ONION_SENTENCES) ? D.ONION_SENTENCES : [];
    const custom = Array.isArray(App.store.customSentences) ? App.store.customSentences : [];
    return [...custom, ...base];
  };

  App.getAllVocabPool = function () {
    const map = new Map();
    const put = (item, isCollected) => {
      if (!item || !item.word) return;
      const key = String(item.word).toLowerCase();
      const prev = map.get(key);
      map.set(key, {
        word: item.word,
        ipa: item.ipa || (prev && prev.ipa) || '',
        pos: item.pos || (prev && prev.pos) || 'n./v.',
        zh: item.zh || (prev && prev.zh) || '',
        synonyms: item.synonyms || (prev && prev.synonyms) || [],
        collocation: item.collocation || (prev && prev.collocation) || '',
        rootTip: item.rootTip || (prev && prev.rootTip) || '',
        example: item.example || (prev && prev.example) || '',
        tag: item.tag || (prev && prev.tag) || 'DSE 语境词',
        collected: Boolean(isCollected || (prev && prev.collected))
      });
    };
    (D.CORE_VOCAB || []).forEach((w) => put(w, false));
    (App.store.collectedVocab || []).forEach((w) => put(w, true));
    return Array.from(map.values());
  };

  App.addVocabWord = function (item) {
    if (!item || !item.word) return false;
    const key = String(item.word).toLowerCase();
    const exists = App.store.collectedVocab.some((v) => String(v.word).toLowerCase() === key);
    if (!exists) {
      App.store.collectedVocab.unshift({
        word: item.word,
        ipa: item.ipa || '',
        pos: item.pos || '',
        zh: item.zh || '',
        synonyms: item.synonyms || [],
        collocation: item.collocation || '',
        rootTip: item.rootTip || '',
        example: item.example || '',
        tag: item.tag || '阅读收藏'
      });
      App.saveStore();
      return true;
    }
    return false;
  };

  App.toggleMasteredWord = function (word) {
    const key = String(word || '').toLowerCase();
    if (!key) return false;
    const idx = App.store.masteredWords.indexOf(key);
    if (idx >= 0) {
      App.store.masteredWords.splice(idx, 1);
      App.saveStore();
      return false;
    }
    App.store.masteredWords.push(key);
    App.bumpRadar('paraphrase', 1);
    App.saveStore();
    return true;
  };

  /* ==================== 六维能力模型 & 预估等级 ==================== */
  App.bumpRadar = function (dimKey, delta) {
    if (!App.store.radar || typeof App.store.radar[dimKey] !== 'number') return;
    App.store.radar[dimKey] = Math.max(30, Math.min(99, Math.round(App.store.radar[dimKey] + delta)));
    App.saveStore();
  };

  App.getWeakestDim = function () {
    let best = RADAR_DIMS[0];
    let minVal = 999;
    RADAR_DIMS.forEach((d) => {
      const val = Number(App.store.radar[d.key] || 60);
      if (val < minVal) {
        minVal = val;
        best = { ...d, score: val };
      }
    });
    return best;
  };

  App.getAverageRadar = function () {
    const sum = RADAR_DIMS.reduce((acc, d) => acc + Number(App.store.radar[d.key] || 60), 0);
    return Math.round(sum / RADAR_DIMS.length);
  };

  App.estimateDseLevel = function () {
    const avg = App.getAverageRadar();
    if (avg >= 88) return 'Lv 5**';
    if (avg >= 80) return 'Lv 5*';
    if (avg >= 72) return 'Lv 5';
    if (avg >= 62) return 'Lv 4';
    return 'Lv 3';
  };

  App.recordWrongQuestion = function (entry) {
    if (!entry || !entry.prompt) return;
    const dup = App.store.wrongLog.findIndex((x) => x.passageId === entry.passageId && x.qId === entry.qId);
    if (dup >= 0) App.store.wrongLog.splice(dup, 1);
    App.store.wrongLog.unshift({ ...entry, ts: Date.now() });
    if (App.store.wrongLog.length > 30) App.store.wrongLog.length = 30;
    App.saveStore();
  };

  /* ==================== 防盲抄（Blind Lifting）智能检测 ==================== */
  App.detectBlindLifting = function (studentAns, evidenceText) {
    const clean = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2);
    const sWords = clean(studentAns);
    const eWords = clean(evidenceText);
    if (sWords.length < 5 || eWords.length < 4) return { risk: false, ratio: 0 };
    const eSet = new Set(eWords);
    let hit = 0;
    sWords.forEach((w) => { if (eSet.has(w)) hit += 1; });
    const ratio = hit / sWords.length;
    // 检测是否有连续 5 词与原文完全一致
    const sJoined = sWords.join(' ');
    const eJoined = eWords.join(' ');
    let seqMatch = false;
    for (let i = 0; i <= sWords.length - 5; i++) {
      const gram = sWords.slice(i, i + 5).join(' ');
      if (eJoined.includes(gram)) { seqMatch = true; break; }
    }
    return { risk: seqMatch || ratio >= 0.72, ratio: Math.round(ratio * 100) };
  };

  /* ==================== 神经语音朗读引擎（EdgeTTS + 浏览器平滑回退） ==================== */
  const ttsBlobCache = new Map();
  let activeAudio = null;
  let speakToken = 0;
  let bridgeDownUntil = 0;

  function stopSpeak() {
    speakToken += 1;
    if (activeAudio) {
      try { activeAudio.pause(); activeAudio.currentTime = 0; } catch (e) {}
      activeAudio = null;
    }
    try { if ('speechSynthesis' in global) global.speechSynthesis.cancel(); } catch (e) {}
  }

  async function fetchTts(text, voice) {
    const clean = String(text || '').trim().slice(0, 780);
    if (!clean || Date.now() < bridgeDownUntil) return '';
    const key = `${voice}|${clean}`;
    if (ttsBlobCache.has(key)) return ttsBlobCache.get(key);
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 5000);
      const resp = await fetch(`${BRIDGE_ORIGIN}/api/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: clean, voice: voice || 'en-GB-SoniaNeural', rate: '+0%', pitch: '+0Hz' }),
        signal: ctrl.signal
      });
      clearTimeout(tid);
      if (resp.ok) {
        const blob = await resp.blob();
        if (blob && blob.size > 400) {
          const url = URL.createObjectURL(blob);
          ttsBlobCache.set(key, url);
          return url;
        }
      }
    } catch (e) {
      bridgeDownUntil = Date.now() + 8000;
    }
    return '';
  }

  function speakText(text, voice, onEnd) {
    stopSpeak();
    const myToken = speakToken;
    const clean = String(text || '').trim();
    if (!clean) { if (typeof onEnd === 'function') onEnd(); return; }
    const v = voice || App.state.ttsVoice || 'en-GB-SoniaNeural';
    const lang = v.startsWith('en-US') ? 'en-US' : (v.startsWith('en-HK') ? 'en-HK' : 'en-GB');

    (async () => {
      const blobUrl = await fetchTts(clean, v);
      if (myToken !== speakToken) return;
      if (blobUrl) {
        try {
          const audio = new Audio(blobUrl);
          activeAudio = audio;
          audio.onended = () => { if (myToken === speakToken && typeof onEnd === 'function') onEnd(); };
          audio.onerror = () => { if (myToken === speakToken) browserFallback(clean, lang, myToken, onEnd); };
          await audio.play();
          return;
        } catch (e) {}
      }
      browserFallback(clean, lang, myToken, onEnd);
    })();
  }

  function browserFallback(text, lang, myToken, onEnd) {
    if (!('speechSynthesis' in global)) {
      if (typeof onEnd === 'function') onEnd();
      return;
    }
    try {
      global.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang || 'en-GB';
      u.rate = 0.96;
      u.onend = () => { if (myToken === speakToken && typeof onEnd === 'function') onEnd(); };
      u.onerror = () => { if (myToken === speakToken && typeof onEnd === 'function') onEnd(); };
      global.speechSynthesis.speak(u);
    } catch (e) {
      if (typeof onEnd === 'function') onEnd();
    }
  }

  App.Speech = { speak: speakText, stop: stopSpeak };

  /* ==================== AI 接口封装与离线智能兜底 ==================== */
  async function callReadingAi(payload, timeoutMs = 30000) {
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), timeoutMs);
      const resp = await fetch(`${BRIDGE_ORIGIN}/api/dse/reading`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl.signal
      });
      clearTimeout(tid);
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.ok) return data;
      }
    } catch (e) {}
    return null;
  }

  // 离线兜底：长难句智能规则剥离
  function offlineAnalyzeSentence(sentence) {
    const raw = String(sentence || '').trim();
    const parts = raw.split(/(,\s+|—|\s+which\s+|\s+that\s+|\s+although\s+|\s+while\s+|\s+because\s+)/i).filter((s) => s && s.trim());
    const clauses = [];
    for (let i = 0; i < parts.length; i++) {
      const seg = parts[i].trim();
      if (!seg || seg === ',' || seg === '—') continue;
      const isMod = /^(although|while|because|which|that|who|where|when|unlike|deprived|rather than)/i.test(seg) || seg.length < 18;
      clauses.push({
        text: seg,
        role: isMod ? '修饰/从句成分' : '核心主干片段',
        isCore: !isMod,
        layer: isMod ? 1 : 0,
        zh: isMod ? '（修饰/逻辑铺垫部分，阅读时可先放括号内）' : '（句意核心主谓宾骨架）',
        note: isMod ? '先剥离此层即可看清主句' : '承载句子核心观点'
      });
    }
    if (!clauses.some((c) => c.isCore) && clauses.length) {
      clauses[Math.min(1, clauses.length - 1)].isCore = true;
      clauses[Math.min(1, clauses.length - 1)].layer = 0;
    }
    const core = clauses.filter((c) => c.isCore).map((c) => c.text).join(' ');
    return {
      ok: true,
      aiLive: false,
      translation: '（离线规则拆解）先抓住核心主干，再把让步/定语/插入修饰部分放回对应逻辑位置理解全句。',
      coreSkeleton: core || raw,
      skeletonZh: '提取出的核心主干骨架',
      difficultyTag: '复合多从句',
      grammarFocus: ['主从剥离', '插入语与从句识别'],
      clauses,
      examTrap: '注意句中转折/让步词（Although / While / Yet）后的真正作者立场。',
      writingTemplate: 'While [次要现象], [核心主体] [动词] [关键结论] that [深层影响].',
      sampleImitation: 'While digital shortcuts save surface time, careful sentence dissection builds lasting reading fluency.'
    };
  }

  // 离线兜底：开放简答题本地批改
  function offlineGradeOpen(params) {
    const ans = String(params.studentAnswer || '').trim();
    const maxMarks = Number(params.maxMarks) || 2;
    if (!ans) {
      return {
        score: 0, maxScore: maxMarks, verdict: '未作答',
        blindLiftingRisk: false, blindLiftingNote: '请输入英文作答后再提交批改。',
        strength: '建议先定位原文依据句，再换用同义词简洁概括。',
        gap: '尚未提交答案。',
        modelAnswer: params.referenceAnswer || '',
        keyParaphrases: []
      };
    }
    const lift = App.detectBlindLifting(ans, params.evidenceText || '');
    const kws = Array.isArray(params.keywords) ? params.keywords : [];
    const low = ans.toLowerCase();
    let hitCnt = 0;
    kws.forEach((k) => { if (low.includes(String(k).toLowerCase())) hitCnt += 1; });
    const ratio = kws.length ? hitCnt / Math.min(3, kws.length) : (ans.split(/\s+/).length >= 6 ? 0.75 : 0.4);
    let score = ratio >= 0.65 ? maxMarks : (ratio >= 0.3 ? Math.max(1, maxMarks - 1) : 0);
    if (lift.risk && score > 1) score -= 1;
    return {
      score,
      maxScore: maxMarks,
      verdict: lift.risk ? '盲抄预警' : (score >= maxMarks ? '全对满分' : (score > 0 ? '部分命中' : '偏离要点')),
      blindLiftingRisk: lift.risk,
      blindLiftingNote: lift.risk
        ? `检测到你的作答与原文依据句词汇重合度约 ${lift.ratio}%，HKEAA 要求 "in your own words" 时直接照抄极易失分，建议替换核心动词与形容词！`
        : '改写意识良好，无明显盲抄风险。',
      strength: score > 0 ? '成功捕捉到了原文关键采分方向。' : '句式表达清晰，但核心采分点尚未命中。',
      gap: score < maxMarks ? '可对照下方 5** 参考答案补充完整因果或预期/现实反差。' : '表达精炼到位，达到 HKEAA 高分要求！',
      modelAnswer: params.referenceAnswer || '',
      keyParaphrases: ['建议用同义动词/词性转换替代原文原词']
    };
  }

  // 离线兜底：AI 伴读导师回答
  function offlineTutorReply(params) {
    const q = String(params.userQuestion || '');
    const p = App.state.currentPassage;
    const para = p && p.paragraphs[App.state.activeParaIdx || 0];
    if (/架构|逻辑|大意|总结/.test(q) && p) {
      const outline = p.paragraphs.map((pr, idx) => `第${idx + 1}段【${pr.roleTag}】：${pr.mainIdeaZh}`).join('；');
      return {
        answer: `这篇文章围绕「${p.titleZh}」层层推进：${outline}。全文基调为「${p.authorTone}」。`,
        evidenceQuote: para ? para.en.split('.')[0] + '.' : '',
        dseSkillTag: '篇章骨架宏观把握',
        followUpPrompts: ['本篇最容易踩坑的 T/F/NG 题是哪道？', '提炼 2 个可直接写进 Paper 2 作文的高分表达']
      };
    }
    if (/语气|态度|反讽|修辞/.test(q) && p) {
      return {
        answer: `本文作者整体态度是「${p.authorTone}」。做 DSE 态度题切忌笼统写 positive/negative，建议开启顶部「🔥 态度热力」开关，重点盯住转折词（Yet / Still / Rather than）后的形容词与隐喻！`,
        evidenceQuote: (para && para.toneWords && para.toneWords.join(' / ')) || '',
        dseSkillTag: '精准态度词与修辞识别',
        followUpPrompts: ['如何区分 Irony 题里的预期与现实？', '帮我拆解本篇最难的一句长难句']
      };
    }
    if (/作文|Paper 2|仿写|表达/.test(q) && p) {
      const syn = p.syntaxHighlights && p.syntaxHighlights[0];
      return {
        answer: syn
          ? `这篇精读最值得搬进 Paper 2 作文的 5** 句型骨架是：「${syn.writingTemplate}」。例如：${syn.sampleImitation}`
          : `建议重点背诵本篇的同义替换对与态度动词（如 concede / bolster / alleviate），直接提升议论文 lexical resource！`,
        evidenceQuote: syn ? syn.sentence : '',
        dseSkillTag: '读以致写 · Paper 2 迁移',
        followUpPrompts: ['还有哪些高分同义词可以替换？', '为什么简答题不能直接抄原文？']
      };
    }
    return {
      answer: `好问题！在阅读《${p ? p.titleZh : '当前篇目'}》第 ${(App.state.activeParaIdx || 0) + 1} 段时，核心抓手是「${para ? para.mainIdeaZh : '紧扣段首主题句与转折连词'}」。你可以点击顶部「🎯 考点证据」把每道题对应的原文句直接标绿，对比题干与原文的同义改写，答案就会豁然开朗！`,
      evidenceQuote: para ? para.en.split('.')[0] + '.' : '',
      dseSkillTag: '原文证据精准定位',
      followUpPrompts: ['用 3 句话梳理全文逻辑架构', '分析作者的语气与修辞手法']
    };
  }

  // 离线兜底：AI 现场生成定制精读课
  function offlineGeneratePassage(topic, part, level, textType) {
    const cleanTopic = String(topic || 'Hong Kong Youth Creativity').trim();
    const id = 'custom_' + Date.now();
    return {
      id,
      isCustom: true,
      part: part || 'Part B2',
      taskLabel: `${part || 'Part B2'} · AI 定制`,
      yearTag: '✨ AI 专属命题',
      category: '香港社会',
      level: level || 'Lv 5-5**',
      textType: textType || '深度评论 Op-Ed',
      wordCount: 285,
      readMinutes: 14,
      titleZh: `${cleanTopic}：机遇与深度反思`,
      titleEn: `Rethinking ${cleanTopic}: Between Momentum and Reflection`,
      summary: `围绕「${cleanTopic}」生成的 HKDSE 定制精读课，含四段思辨文本、五种高仿真题型、长难句拆解与同义改写对镜。`,
      skillsFocus: ['主旨架构', 'T/F/NG排雷', '指代追踪', '同义改写'],
      authorTone: '审慎理性且充满建设性洞察 (Analytical yet constructive)',
      toneArc: ['热点现象切入', '表层争议剖析', '深层机制转折', '平衡路径展望'],
      paragraphs: [
        {
          id: 'p1', lineStart: 1, roleTag: '现象引入',
          mainIdeaZh: `围绕「${cleanTopic}」的新趋势迅速走红，引发社会热烈讨论。`,
          en: `Over the past year, "${cleanTopic}" has moved swiftly from niche conversation to front-page debate across Hong Kong. Advocates celebrate its fresh momentum, arguing that bold experimentation is precisely what keeps a fast-paced metropolis vibrant. Yet beneath the enthusiastic headlines lies a far more nuanced question about sustainability and long-term value.`,
          zh: `过去一年间，围绕「${cleanTopic}」的讨论迅速从小众圈层跃升为香港主流热议话题。支持者盛赞其焕发的新动能，认为大胆尝试正是令这座快节奏都市保持活力的关键。然而在热情洋溢的新闻标题之下，隐藏着一个关于可持续性与长远价值的更深层追问。`,
          toneWords: ['vibrant', 'Yet', 'nuanced'],
          refTargets: [{ pronoun: 'its', antecedent: cleanTopic, note: '回指首句主题概念。' }]
        },
        {
          id: 'p2', lineStart: 8, roleTag: '隐忧剖析',
          mainIdeaZh: '批评者警示盲目追逐短期热度可能忽略社区承托力与体验品质。',
          en: 'Critics caution that chasing short-term novelty often overlooks practical foundations. When organisers prioritise viral spectacle over everyday accessibility, initial curiosity fades quickly once social media algorithms move on. Several community planners warn that without transparent consultation, promising initiatives risk alienating the very residents they aim to inspire.',
          zh: '批评者警示，追逐短期新鲜感往往忽略了务实根基。当主办方将流量奇观置于日常可达性之上，一旦社交媒体算法转移焦点，最初的好奇心便会迅速消退。多位社区规划师警告，若缺乏透明咨询，充满潜力的举措反而可能疏离他们本想激励的居民。',
          toneWords: ['caution', 'viral spectacle', 'alienating'],
          refTargets: [{ pronoun: 'they', antecedent: 'promising initiatives', note: '指代前文提到的富有潜力的创新举措。' }]
        },
        {
          id: 'p3', lineStart: 16, roleTag: '破局转折',
          mainIdeaZh: '然而，将本土文化质感与青年共创结合的试点案例正展现持久生命力。',
          en: 'Still, recent neighbourhood pilots offer an encouraging counterweight. Where young creators co-design programmes alongside local shopkeepers and educators, participation deepens beyond one-off photo stops. Rather than treating citizens as passive spectators, these collaborative models invite ordinary people to shape the city\'s evolving story.',
          zh: '尽管如此，近期的社区试点带来了令人鼓舞的正面范例。当年轻创作者与本土商户、教育工作者携手共创项目时，公众参与便超越了一次性打卡拍照。这些协作模式不再将市民视作被动旁观者，而是邀请普通人共同书写城市演进的故事。',
          toneWords: ['Still', 'encouraging counterweight', 'passive spectators'],
          refTargets: [{ pronoun: 'these collaborative models', antecedent: 'programmes co-designed by young creators, shopkeepers and educators', note: '概括回指前句共创项目。' }]
        },
        {
          id: 'p4', lineStart: 24, roleTag: '总结升华',
          mainIdeaZh: '衡量任何城市创新的真正标尺不是声势大小，而是能否沉淀为持久的公共归属感。',
          en: 'Ultimately, the true measure of progress lies not in how loudly a trend arrives, but in how quietly it enriches daily life after the spotlight dims. By pairing imaginative vision with patient local listening, Hong Kong can ensure that innovation strengthens rather than sidelines community roots.',
          zh: '归根结底，进步的真正标尺不在于一股热潮来袭时声势多么浩大，而在于聚光灯散去后它能否静静滋养日常生活。只要将富有想象力的远见与耐心的本土倾听结合，香港就能让创新巩固而非边缘化社区根脉。',
          toneWords: ['true measure', 'spotlight dims', 'sidelines'],
          refTargets: [{ pronoun: 'it', antecedent: 'a trend / innovation', note: '回指前文的新潮流与创新项目。' }]
        }
      ],
      questions: [
        {
          id: 'q1', type: 'mcq', paraIdx: 1, marks: 1,
          prompt: 'According to Paragraph 2, why might promising initiatives lose public interest quickly?',
          options: [
            'A. Because residents dislike all modern experiments.',
            'B. Because organisers focus on viral spectacle rather than lasting everyday accessibility.',
            'C. Because newspapers refuse to report on community events.',
            'D. Because ticket prices are set by social media companies.'
          ],
          answer: 'B',
          evidence: 'When organisers prioritise viral spectacle over everyday accessibility, initial curiosity fades quickly',
          explanation: '【因果定位】原文明确指出把流量噱头置于日常实用性之上，热度会随算法转移迅速消退，选 B。'
        },
        {
          id: 'q2', type: 'tfng', paraIdx: 2, marks: 1,
          prompt: 'Decide if the following statement is True (T), False (F) or Not Given (NG): Collaborative neighbourhood pilots have already received official international design awards.',
          answer: 'NG',
          evidence: 'recent neighbourhood pilots offer an encouraging counterweight.',
          explanation: '【NG 陷阱】原文肯定社区试点的参与深度，但完全未提及是否获得国际设计大奖，选 Not Given。'
        },
        {
          id: 'q3', type: 'reference', paraIdx: 1, marks: 1,
          prompt: 'What does "they" in the last sentence of Paragraph 2 refer to?',
          answer: 'promising initiatives',
          accept: ['promising initiatives', 'initiatives'],
          evidence: 'promising initiatives risk alienating the very residents they aim to inspire.',
          explanation: '【指代回指】向前锁定主语复数名词短语 promising initiatives。'
        },
        {
          id: 'q4', type: 'cloze', paraIdx: 2, marks: 2,
          prompt: 'Complete the summary using ONE word from Paragraph 3: Collaborative community projects succeed because they empower citizens to participate actively instead of remaining passive ________.',
          answer: 'spectators',
          accept: ['spectators'],
          posHint: '复数名词 (n.)，位于形容词 passive 后',
          evidence: 'Rather than treating citizens as passive spectators',
          explanation: '【直接定位与单复数】citizens 为复数，对应复数名词 spectators（旁观者）。'
        },
        {
          id: 'q5', type: 'short', paraIdx: 3, marks: 2,
          prompt: 'In your own words, explain how the writer believes innovation should be evaluated in Paragraph 4.',
          answer: 'It should be judged by whether it genuinely improves ordinary daily life over the long term after media hype fades, rather than by initial publicity.',
          keywords: ['daily life', 'long term', 'enrich', 'improve', 'hype', 'spotlight'],
          evidence: 'lies not in how loudly a trend arrives, but in how quietly it enriches daily life after the spotlight dims.',
          explanation: '【防盲抄改写】将 spotlight dims 改写为 media hype fades，enriches daily life 改写为 genuinely improves everyday living。'
        }
      ],
      syntaxHighlights: [
        {
          paraIdx: 3,
          sentence: 'Ultimately, the true measure of progress lies not in how loudly a trend arrives, but in how quietly it enriches daily life after the spotlight dims.',
          coreSkeleton: 'The true measure of progress lies not in A, but in B.',
          zh: '归根结底，进步的真正标尺不在于热潮抵达时多么喧嚣，而在于聚光灯褪去后它能否静静滋养日常生活。',
          clauses: [
            { text: 'Ultimately, the true measure of progress lies', role: '核心主干', isCore: true, zh: '归根结底，进步的真正尺度在于', note: '议论文收尾神级主语' },
            { text: 'not in how loudly a trend arrives,', role: '否定对比宾语', isCore: true, zh: '不在于热潮来得多喧嚣', note: 'not in A, but in B 结构' },
            { text: 'but in how quietly it enriches daily life after the spotlight dims.', role: '强调核心宾语+时间从句', isCore: true, zh: '而在于聚光灯散去后如何润泽日常', note: 'spotlight dims 隐喻热度退去' }
          ],
          writingTemplate: 'Ultimately, the true measure of [主题] lies not in how loudly [短期效应], but in how quietly it enriches [长远价值].',
          sampleImitation: 'Ultimately, the true measure of education lies not in how loudly scores are celebrated, but in how quietly it nurtures lifelong curiosity.'
        }
      ],
      paraphrases: [
        { original: 'viral spectacle', examVersion: 'short-lived online sensation', note: '流量奇观' },
        { original: 'alienating residents', examVersion: 'making local people feel excluded', note: 'alienate = 疏离、使产生隔阂' },
        { original: 'after the spotlight dims', examVersion: 'once public attention fades', note: '隐喻转中性释义' }
      ],
      vocab: [
        { word: 'momentum', ipa: '/məˈmentəm/', pos: 'n.', zh: '势头、推动力', synonyms: ['drive', 'impetus'], collocation: 'fresh momentum', rootTip: 'moment(动量)同源' },
        { word: 'alienating', ipa: '/ˈeɪliəneɪtɪŋ/', pos: 'v.', zh: '疏离、令……产生隔阂', synonyms: ['estranging', 'distancing'], collocation: 'alienating local residents', rootTip: 'alien(陌生的)+ate → 使变陌生' },
        { word: 'counterweight', ipa: '/ˈkaʊntəweɪt/', pos: 'n.', zh: '平衡力量、正面对照', synonyms: ['balance', 'antidote'], collocation: 'encouraging counterweight', rootTip: 'counter(对抗)+weight(重量)' },
        { word: 'sidelines', ipa: '/ˈsaɪdlaɪnz/', pos: 'v.', zh: '使边缘化、排挤出局', synonyms: ['marginalises', 'pushes aside'], collocation: 'sidelines community roots', rootTip: '球场边线 → 晾在一边' }
      ]
    };
  }

  App.AI = {
    async analyzeSentence(sentence, context) {
      const live = await callReadingAi({ action: 'analyze_sentence', sentence, context }, 28000);
      return live || offlineAnalyzeSentence(sentence);
    },
    async gradeOpenAnswer(params) {
      const live = await callReadingAi({ action: 'grade_open_answer', ...params }, 28000);
      return live || offlineGradeOpen(params);
    },
    async tutorQa(params) {
      const live = await callReadingAi({ action: 'tutor_qa', ...params }, 30000);
      return live || offlineTutorReply(params);
    },
    async defineWord(word, sentence) {
      const live = await callReadingAi({ action: 'define_word', word, sentence }, 22000);
      if (live) return live;
      return {
        word,
        ipa: '',
        pos: '语境词',
        zh: `结合当前所在句语境，建议先判断「${word}」的词性与褒贬色彩（连接 backend AI 服务后可实时返回精准音标与多义项剖析）。`,
        rootTip: '可观察前缀/后缀判断词性',
        synonyms: ['建议点击「AI 伴读」追问本句'],
        collocation: word
      };
    },
    async generatePassage({ topic, part, level, textType }) {
      const live = await callReadingAi({ action: 'generate_passage', topic, part, level, textType }, 48000);
      if (live && Array.isArray(live.paragraphs) && live.paragraphs.length) {
        const totalWords = live.paragraphs.reduce((s, p) => s + String(p.en || '').split(/\s+/).length, 0);
        let lineCursor = 1;
        const paras = live.paragraphs.map((p, idx) => {
          const item = {
            id: p.id || `p${idx + 1}`,
            lineStart: lineCursor,
            roleTag: p.roleTag || `第 ${idx + 1} 段`,
            mainIdeaZh: p.mainIdeaZh || '',
            en: p.en || '',
            zh: p.zh || '',
            toneWords: Array.isArray(p.toneWords) ? p.toneWords : [],
            refTargets: Array.isArray(p.refTargets) ? p.refTargets : []
          };
          lineCursor += Math.max(5, Math.ceil(String(p.en || '').length / 62));
          return item;
        });
        return {
          id: 'custom_' + Date.now(),
          isCustom: true,
          part: live.part || part || 'Part B2',
          taskLabel: `${live.part || part || 'Part B2'} · AI 定制`,
          yearTag: '✨ AI 实时命题',
          category: live.category || '香港社会',
          level: live.level || level || 'Lv 5-5**',
          textType: live.textType || textType || '深度评论',
          wordCount: totalWords,
          readMinutes: 15,
          titleZh: live.titleZh || topic,
          titleEn: live.titleEn || topic,
          summary: live.summary || '',
          skillsFocus: ['AI 定制精读', '证据定位', '长难句拆解', '同义改写'],
          authorTone: live.authorTone || '客观深入',
          toneArc: Array.isArray(live.toneArc) ? live.toneArc : ['背景引入', '核心展开', '多维辩证', '总结升华'],
          paragraphs: paras,
          questions: Array.isArray(live.questions) ? live.questions.map((q, i) => ({
            marks: q.type === 'short' || q.type === 'cloze' ? 2 : 1,
            ...q,
            id: q.id || `q${i + 1}`
          })) : [],
          syntaxHighlights: Array.isArray(live.syntaxHighlights) ? live.syntaxHighlights : [],
          paraphrases: Array.isArray(live.paraphrases) ? live.paraphrases : [],
          vocab: Array.isArray(live.vocab) ? live.vocab : []
        };
      }
      return offlineGeneratePassage(topic, part, level, textType);
    },
    async getStudyPrescription() {
      const weakQTypes = Array.from(new Set(App.store.wrongLog.slice(0, 8).map((w) => w.qType)));
      const live = await callReadingAi({
        action: 'study_prescription',
        radar: App.store.radar,
        stats: {
          passagesDone: App.store.completedPassageIds.length,
          clausesCracked: App.store.clausesCracked,
          drillsCorrect: App.store.drillsCorrect,
          avgScore: App.getAverageRadar()
        },
        weakQTypes
      }, 26000);
      if (live) return live;
      const weak = App.getWeakestDim();
      const avg = App.getAverageRadar();
      return {
        currentEstimate: `${App.estimateDseLevel()} → 冲刺下一星级`,
        trackAdvice: avg >= 68
          ? '你的综合阅读均分已达进阶线，建议果断主攻 Part B2 冲刺 Level 5 / 5*，重点打磨反讽与长难句剥离！'
          : '建议先以 Part A 满分为底盘、用 Part B1 稳拿 Level 4，同时每天在「剥洋葱实验室」拆 2 句 B2 长句实现平滑跃迁！',
        weakestDim: weak.label,
        headline: `优先补强「${weak.label}（${weak.score}分）」，7 天拉高 Paper 1 整体档位`,
        actionPlan: [
          { day: '第 1–2 天', focus: `${weak.label} 专项扫雷`, task: '完成 1 篇 Part A 五步精读 + 2 轮「T/F/NG 扫雷局」与「Cloze 词性炉」', duration: '20 分钟' },
          { day: '第 3–4 天', focus: 'B2 长难句剥洋葱突破', task: '在长难句实验室逐层剥离 4 句 B2 倒装与插入语句，并用模板写 2 句 Paper 2 仿写', duration: '25 分钟' },
          { day: '第 5–7 天', focus: '限时冲星与盲抄自检', task: '开启 15 分钟考场倒计时精做 1 篇 Part B2 评论长文，提交简答题用 AI 阅卷官检查改写度', duration: '30 分钟' }
        ],
        coachTip: 'Paper 1 永远遵循「先看题干画定位词 → 回原文按顺序扫读 → 见到 Explain 必须换词改写」三步黄金节奏！'
      };
    }
  };
})(window);
