'use strict';

/**
 * 威学100 查词模块 — 在线公开词库客户端 (后端/服务/在线词库客户端.js)
 * 优先级：1. 有道词典词库 (dict.youdao.com) -> 2. 百度词库 (fanyi.baidu.com/sug)
 */

const YOUDAO_DICT_URL = 'https://dict.youdao.com/jsonapi';
const YOUDAO_SUGGEST_URL = 'https://dict.youdao.com/suggest';
const BAIDU_SUG_URL = 'https://fanyi.baidu.com/sug';

const EXAM_LABEL_MAP = {
  PRIMARY: '小学',
  JUNIOR: '初中',
  MIDDLE: '初中',
  SENIOR: '高中',
  GAOKAO: '高中',
  ZHONGKAO: '初中',
  CET4: 'CET4',
  CET6: 'CET6',
  GRADUATEEXAM: '考研',
  KAOYAN: '考研',
  IELTS: 'IELTS',
  TOEFL: 'TOEFL',
  GRE: 'GRE',
  SAT: 'SAT',
  四级: 'CET4',
  六级: 'CET6',
  中考: '初中',
  高考: '高中'
};

function stripMarkup(text) {
  return String(text || '')
    .replace(/<\/?(?:span|b|strong|em|i|font|u)\b[^>]*>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatIpa(raw) {
  const clean = stripMarkup(raw).replace(/^\/+|\/+$/g, '').trim();
  return clean ? `/${clean}/` : '';
}

function parsePosAndMeaning(rawLine) {
  const clean = stripMarkup(rawLine);
  if (!clean) return null;
  const match = clean.match(/^([a-zA-Z][a-zA-Z.&/]{0,9}\.)\s*(.+)$/);
  if (match) {
    return { pos: match[1].trim(), meaning: match[2].trim() };
  }
  return { pos: '', meaning: clean };
}

function splitMeaningBlocks(rawText) {
  const clean = stripMarkup(rawText);
  if (!clean) return [];
  // 先按分号/换行尝试分段，仅在包含独立词性标注时拆成多行
  const parts = clean
    .split(/\s*[；;]\s*(?=[a-zA-Z][a-zA-Z.&/]{0,8}\.\s)/)
    .map(parsePosAndMeaning)
    .filter(Boolean);
  if (parts.length > 0) return parts;
  const single = parsePosAndMeaning(clean);
  return single ? [single] : [];
}

function normalizeExamTag(raw) {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  const upper = clean.toUpperCase();
  if (EXAM_LABEL_MAP[clean]) return EXAM_LABEL_MAP[clean];
  if (EXAM_LABEL_MAP[upper]) return EXAM_LABEL_MAP[upper];
  return clean;
}

function extractYoudaoSummary(data, headword, definitions, examTags) {
  const aiWords = data.aiDefinition && Array.isArray(data.aiDefinition.words)
    ? data.aiDefinition.words
    : [];
  const rawContent = aiWords[0] && aiWords[0].content ? String(aiWords[0].content) : '';
  if (rawContent) {
    const firstPara = rawContent
      .split(/\n{2,}/)
      .map((line) => stripMarkup(line).replace(/^#+\s*/, '').trim())
      .find((p) => p && !p.startsWith('-'));
    if (firstPara) {
      return firstPara.length > 150 ? `${firstPara.slice(0, 148).trim()}…` : firstPara;
    }
  }

  const topMeanings = definitions
    .slice(0, 2)
    .map((d) => `${d.pos ? `${d.pos} ` : ''}${d.meaning}`)
    .join('；');
  if (!topMeanings) return '';
  const examHint = examTags.length ? `（常见于${examTags.slice(0, 3).join('/')}词汇）` : '';
  return `${headword} 常译为“${topMeanings}”${examHint}。`;
}

function extractYoudaoDefinitions(data) {
  const defs = [];
  const ecWord = data.ec && Array.isArray(data.ec.word) ? data.ec.word[0] : null;
  if (ecWord && Array.isArray(ecWord.trs)) {
    ecWord.trs.forEach((entry) => {
      const trList = Array.isArray(entry && entry.tr) ? entry.tr : [];
      trList.forEach((tr) => {
        const items = tr && tr.l && Array.isArray(tr.l.i) ? tr.l.i : [];
        items.forEach((line) => {
          const parsed = parsePosAndMeaning(line);
          if (parsed && parsed.meaning) defs.push(parsed);
        });
      });
    });
  }

  if (defs.length > 0) return defs.slice(0, 8);

  const expWord = data.expand_ec && Array.isArray(data.expand_ec.word) ? data.expand_ec.word[0] : null;
  const transList = expWord && Array.isArray(expWord.transList) ? expWord.transList : [];
  transList.forEach((t) => {
    const pos = t && t.content && t.content.detailPos ? String(t.content.detailPos).trim() : '';
    const trans = stripMarkup(t && t.trans);
    if (trans) defs.push({ pos, meaning: trans });
  });
  return defs.slice(0, 8);
}

function extractYoudaoExamTags(data) {
  const tags = [];
  const addTag = (raw) => {
    const t = normalizeExamTag(raw);
    if (t && !tags.includes(t)) tags.push(t);
  };

  if (data.ec && Array.isArray(data.ec.exam_type)) {
    data.ec.exam_type.forEach(addTag);
  }
  const expWord = data.expand_ec && Array.isArray(data.expand_ec.word) ? data.expand_ec.word[0] : null;
  if (expWord && Array.isArray(expWord.transList)) {
    expWord.transList.forEach((item) => {
      const list = item && item.content && Array.isArray(item.content.examType) ? item.content.examType : [];
      list.forEach((et) => addTag((et && (et.zh || et.en)) || ''));
    });
  }
  if (data.individual && data.individual.level) {
    addTag(data.individual.level);
  }
  return tags.slice(0, 4);
}

function extractYoudaoExamples(data) {
  const out = [];
  const seen = new Set();
  const pushExample = (enRaw, zhRaw, sourceRaw, tagRaw) => {
    const en = stripMarkup(enRaw);
    const zh = stripMarkup(zhRaw);
    if (!en || !zh) return;
    const key = en.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push({
      en,
      zh,
      tag: tagRaw || '',
      source: stripMarkup(sourceRaw) || '有道权威例句'
    });
  };

  // 1. 优先收录有道真实真题例句 (individual.pastExamSents)
  const pastExams = data.individual && Array.isArray(data.individual.pastExamSents)
    ? data.individual.pastExamSents
    : [];
  pastExams.forEach((s) => {
    pushExample(s && s.en, s && s.zh, (s && s.source) || '历年真题', '');
  });

  // 2. 其次收录柯林斯/真题扩展例句 (expand_ec，其中真题优先)
  const expWord = data.expand_ec && Array.isArray(data.expand_ec.word) ? data.expand_ec.word[0] : null;
  const transList = expWord && Array.isArray(expWord.transList) ? expWord.transList : [];
  const expExam = [];
  const expAuth = [];
  transList.forEach((item) => {
    const senseTag = stripMarkup(item && item.trans).split(/[；;，,]/)[0].trim();
    const sents = item && item.content && Array.isArray(item.content.sents) ? item.content.sents : [];
    sents.forEach((s) => {
      const bucket = s && s.sourceType === '真题' ? expExam : expAuth;
      bucket.push({
        en: (s && (s.sentSpeech || s.sentOrig)) || '',
        zh: (s && s.sentTrans) || '',
        source: (s && s.source) || '权威词典例句',
        tag: senseTag.length <= 8 ? senseTag : ''
      });
    });
  });
  expExam.forEach((s) => pushExample(s.en, s.zh, s.source, s.tag));
  expAuth.forEach((s) => pushExample(s.en, s.zh, s.source, s.tag));

  // 3. 再用双语例句补足
  const blng = data.blng_sents_part && Array.isArray(data.blng_sents_part['sentence-pair'])
    ? data.blng_sents_part['sentence-pair']
    : [];
  blng.slice(0, 6).forEach((p) => {
    pushExample(p && p.sentence, p && p['sentence-translation'], '有道精选双语例句', '');
  });

  return out.slice(0, 6);
}

function extractYoudaoExtras(data) {
  const phrases = [];
  const phraseSeen = new Set();
  const addPhrase = (enRaw, zhRaw) => {
    const en = stripMarkup(enRaw);
    const zh = stripMarkup(zhRaw);
    if (!en || !zh) return;
    const key = en.toLowerCase();
    if (phraseSeen.has(key)) return;
    phraseSeen.add(key);
    phrases.push({ en, zh });
  };

  const phrsList = data.phrs && Array.isArray(data.phrs.phrs) ? data.phrs.phrs : [];
  phrsList.forEach((entry) => {
    const phr = entry && entry.phr;
    if (!phr) return;
    const en = phr.headword && phr.headword.l && phr.headword.l.i;
    const zh = phr.trs && phr.trs[0] && phr.trs[0].tr && phr.trs[0].tr.l && phr.trs[0].tr.l.i;
    addPhrase(en, zh);
  });
  const idiomatic = data.individual && Array.isArray(data.individual.idiomatic) ? data.individual.idiomatic : [];
  idiomatic.forEach((entry) => {
    const col = entry && entry.colloc;
    if (col) addPhrase(col.en, col.zh);
  });

  const synonyms = [];
  const synoList = data.syno && Array.isArray(data.syno.synos) ? data.syno.synos : [];
  synoList.forEach((entry) => {
    const s = entry && entry.syno;
    if (!s) return;
    const words = Array.isArray(s.ws) ? s.ws.map((w) => stripMarkup(w && w.w)).filter(Boolean) : [];
    if (words.length) {
      synonyms.push({
        pos: stripMarkup(s.pos),
        meaning: stripMarkup(s.tran),
        words: words.slice(0, 6)
      });
    }
  });
  if (!synonyms.length && data.individual && Array.isArray(data.individual.synonym)) {
    data.individual.synonym.forEach((entry) => {
      const trans = Array.isArray(entry && entry.trans) ? entry.trans : [];
      const words = trans.map((t) => stripMarkup(t && t.word)).filter(Boolean);
      const meaning = trans.map((t) => stripMarkup(t && t.tran)).find(Boolean) || '';
      if (words.length) synonyms.push({ pos: stripMarkup(entry.pos), meaning, words: words.slice(0, 6) });
    });
  }

  const enDefinitions = [];
  const eeTrs = data.ee && data.ee.word && Array.isArray(data.ee.word.trs) ? data.ee.word.trs : [];
  eeTrs.forEach((group) => {
    const pos = stripMarkup(group && group.pos);
    const items = Array.isArray(group && group.tr) ? group.tr : [];
    items.slice(0, 2).forEach((item) => {
      const def = stripMarkup(item && item.l && item.l.i);
      if (def) enDefinitions.push({ pos, def });
    });
  });

  const forms = [];
  const ecWord = data.ec && Array.isArray(data.ec.word) ? data.ec.word[0] : null;
  if (ecWord && Array.isArray(ecWord.wfs)) {
    ecWord.wfs.forEach((entry) => {
      const wf = entry && entry.wf;
      if (wf && wf.name && wf.value) {
        forms.push({ label: stripMarkup(wf.name), word: stripMarkup(wf.value) });
      }
    });
  }

  let etymology = '';
  const etymZh = data.etym && data.etym.etyms && Array.isArray(data.etym.etyms.zh)
    ? data.etym.etyms.zh
    : [];
  if (etymZh[0] && etymZh[0].value) {
    etymology = stripMarkup(etymZh[0].value);
  } else if (data.individual && data.individual.mnemonic && data.individual.mnemonic.method) {
    etymology = `记忆方法：${stripMarkup(data.individual.mnemonic.method)}`;
  }

  return {
    phrases: phrases.slice(0, 8),
    synonyms: synonyms.slice(0, 5),
    enDefinitions: enDefinitions.slice(0, 4),
    forms: forms.slice(0, 8),
    etymology
  };
}

function parseYoudaoDictPayload(data, query, kind) {
  if (!data || typeof data !== 'object') return null;

  const ecWord = data.ec && Array.isArray(data.ec.word) ? data.ec.word[0] : null;
  const simpleWord = data.simple && Array.isArray(data.simple.word) ? data.simple.word[0] : null;
  const definitions = extractYoudaoDefinitions(data);

  if (!ecWord && !definitions.length) return null;

  const headword = stripMarkup(
    (ecWord && ecWord['return-phrase'] && ecWord['return-phrase'].l && ecWord['return-phrase'].l.i) ||
    (simpleWord && simpleWord['return-phrase']) ||
    data.input ||
    query
  ) || query;

  const ukPhonetic = formatIpa((ecWord && ecWord.ukphone) || (simpleWord && simpleWord.ukphone) || '');
  const usPhonetic = formatIpa((ecWord && ecWord.usphone) || (simpleWord && simpleWord.usphone) || '');

  if (kind === 'brief') {
    if (!definitions.length && !ukPhonetic && !usPhonetic) return null;
    return {
      kind: 'brief',
      word: headword,
      ukPhonetic,
      usPhonetic,
      definitions: definitions.slice(0, 4),
      sourceProvider: 'youdao'
    };
  }

  const examTags = extractYoudaoExamTags(data);
  const examples = extractYoudaoExamples(data);
  const extras = extractYoudaoExtras(data);
  const summary = extractYoudaoSummary(data, headword, definitions, examTags);
  const indMnemonic = data.individual && data.individual.mnemonic && data.individual.mnemonic.method
    ? stripMarkup(data.individual.mnemonic.method)
    : '';

  return {
    kind: 'word',
    word: headword,
    lemma: headword,
    summary,
    ukPhonetic,
    usPhonetic,
    definitions,
    examTags,
    forms: extras.forms,
    examples,
    phrases: extras.phrases,
    synonyms: extras.synonyms,
    enDefinitions: extras.enDefinitions,
    etymology: extras.etymology,
    mnemonic: indMnemonic,
    sourceProvider: 'youdao'
  };
}

function parseYoudaoZhTranslation(data, query) {
  if (!data || typeof data !== 'object') return null;
  const ceWord = data.ce && Array.isArray(data.ce.word) ? data.ce.word[0] : null;
  if (!ceWord || !Array.isArray(ceWord.trs)) return null;

  const candidates = [];
  const seen = new Set();
  ceWord.trs.forEach((entry) => {
    const trList = Array.isArray(entry && entry.tr) ? entry.tr : [];
    trList.forEach((tr) => {
      const l = tr && tr.l;
      if (!l) return;
      const tokens = Array.isArray(l.i)
        ? l.i.map((part) => (typeof part === 'string' ? part : (part && part['#text']) || '')).join('').trim()
        : '';
      const cleanWord = tokens.replace(/\s+/g, ' ').trim();
      const tran = stripMarkup(l['#tran'] || '');
      if (!cleanWord || seen.has(cleanWord.toLowerCase())) return;
      seen.add(cleanWord.toLowerCase());
      candidates.push({
        word: cleanWord,
        ukPhonetic: '',
        usPhonetic: '',
        pos: stripMarkup(l.pos || ''),
        meaning: tran || query
      });
    });
  });

  if (!candidates.length) return null;
  return {
    kind: 'translation',
    sourceText: query,
    translatedText: candidates.slice(0, 3).map((c) => c.word).join('；'),
    sourceLang: 'zh',
    targetLang: 'en',
    keywords: [],
    candidates: candidates.slice(0, 5),
    sourceProvider: 'youdao'
  };
}

async function fetchJsonSafe(url, options = {}, timeoutMs = 4500) {
  try {
    const resp = await fetch(url, {
      ...options,
      signal: AbortSignal.timeout(timeoutMs)
    });
    if (!resp.ok) return null;
    return await resp.json();
  } catch (e) {
    return null;
  }
}

async function queryYoudaoWord(query, kind, logFn) {
  const startedAt = Date.now();
  const url = `${YOUDAO_DICT_URL}?q=${encodeURIComponent(query)}`;
  const raw = await fetchJsonSafe(url, { method: 'GET' }, 4800);
  const parsed = parseYoudaoDictPayload(raw, query, kind);
  if (!parsed) return null;
  const elapsedMs = Date.now() - startedAt;
  if (logFn) logFn(`在线词库命中 [有道/${kind}] "${query}" (${elapsedMs}ms)`);
  return { ...parsed, elapsedMs };
}

async function queryYoudaoZh(query) {
  const url = `${YOUDAO_DICT_URL}?q=${encodeURIComponent(query)}`;
  const raw = await fetchJsonSafe(url, { method: 'GET' }, 4800);
  return parseYoudaoZhTranslation(raw, query);
}

async function queryBaiduSugRaw(query, timeoutMs = 4000) {
  return await fetchJsonSafe(
    BAIDU_SUG_URL,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
      body: `kw=${encodeURIComponent(query)}`
    },
    timeoutMs
  );
}

async function queryBaiduWord(query, kind, logFn) {
  const startedAt = Date.now();
  const raw = await queryBaiduSugRaw(query);
  const rows = raw && raw.errno === 0 && Array.isArray(raw.data) ? raw.data : [];
  if (!rows.length) return null;

  const qLower = query.trim().toLowerCase();
  const exact = rows.find((r) => String(r && r.k || '').trim().toLowerCase() === qLower) || rows[0];
  const headword = String((exact && exact.k) || query).trim();
  const meaningText = String((exact && exact.v) || '').trim();
  if (!meaningText) return null;

  // 若输入严格不在返回首词且差别较大，不误命中
  if (headword.toLowerCase() !== qLower && !headword.toLowerCase().startsWith(qLower)) {
    return null;
  }

  const definitions = splitMeaningBlocks(meaningText);
  if (!definitions.length) return null;

  const elapsedMs = Date.now() - startedAt;
  if (logFn) logFn(`在线词库命中 [百度兜底/${kind}] "${query}" (${elapsedMs}ms)`);

  if (kind === 'brief') {
    return {
      kind: 'brief',
      word: headword,
      ukPhonetic: '',
      usPhonetic: '',
      definitions: definitions.slice(0, 4),
      sourceProvider: 'baidu',
      elapsedMs
    };
  }

  return {
    kind: 'word',
    word: headword,
    lemma: headword,
    summary: `${headword}：${definitions.map((d) => `${d.pos ? `${d.pos} ` : ''}${d.meaning}`).join('；')}。`,
    ukPhonetic: '',
    usPhonetic: '',
    definitions,
    examTags: [],
    forms: [],
    examples: [],
    phrases: [],
    synonyms: [],
    enDefinitions: [],
    etymology: '',
    sourceProvider: 'baidu',
    elapsedMs
  };
}

/**
 * 查词总入口：优先调取有道词典词库，未命中/超时则降级百度词库
 */
async function lookupWordOrBrief(query, kind = 'word', logFn) {
  const youdaoRes = await queryYoudaoWord(query, kind, logFn);
  if (youdaoRes) return youdaoRes;

  const baiduRes = await queryBaiduWord(query, kind, logFn);
  if (baiduRes) return baiduRes;

  return null;
}

/**
 * 在线单词联想：优先有道 suggest，兜底百度 sug
 */
async function suggestWords(prefix, limit = 8) {
  const q = String(prefix || '').trim();
  if (!q) return { items: [], sourceProvider: 'none' };

  const ydUrl = `${YOUDAO_SUGGEST_URL}?num=${Math.min(12, Math.max(1, limit))}&doctype=json&q=${encodeURIComponent(q)}`;
  const ydRaw = await fetchJsonSafe(ydUrl, { method: 'GET' }, 2500);
  const ydEntries = ydRaw && ydRaw.data && Array.isArray(ydRaw.data.entries) ? ydRaw.data.entries : [];
  if (ydEntries.length) {
    return {
      sourceProvider: 'youdao',
      items: ydEntries
        .map((e) => ({
          word: stripMarkup(e && e.entry),
          brief: stripMarkup(e && e.explain),
          sourceProvider: 'youdao'
        }))
        .filter((e) => e.word)
        .slice(0, limit)
    };
  }

  const bdRaw = await queryBaiduSugRaw(q, 2500);
  const bdRows = bdRaw && bdRaw.errno === 0 && Array.isArray(bdRaw.data) ? bdRaw.data : [];
  if (bdRows.length) {
    return {
      sourceProvider: 'baidu',
      items: bdRows
        .map((r) => ({
          word: stripMarkup(r && r.k),
          brief: stripMarkup(r && r.v),
          sourceProvider: 'baidu'
        }))
        .filter((e) => e.word)
        .slice(0, limit)
    };
  }

  return { items: [], sourceProvider: 'none' };
}

module.exports = {
  lookupWordOrBrief,
  queryYoudaoWord,
  queryBaiduWord,
  suggestWords,
  queryYoudaoZh,
  queryBaiduSugRaw
};
