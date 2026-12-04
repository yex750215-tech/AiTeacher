'use strict';

/**
 * 威学100 查词模块 — 本地词库索引与查词服务 (后端/服务/本地词库服务.js)
 * 优先读取 前端/查词/词库/dict/book/*.json 中的 81 本词书（2.3万+词条），
 * 提供毫秒级精准查词、词形屈折还原、多词书字段融合与前缀联想，未命中时再由控制器降级有道/百度。
 */

const fs = require('fs');
const path = require('path');
const { DICT_LOCAL_BOOK_DIR } = require('../配置/服务配置');

const EXAM_TAG_ORDER = [
  '小学', '初中', '高中', 'CET4', 'CET6', '考研',
  '专四', '专八', 'IELTS', 'TOEFL', 'SAT', 'GRE', 'GMAT', 'BEC'
];

const IRREGULAR_LEMMAS = Object.assign(Object.create(null), {
  am: 'be', is: 'be', are: 'be', was: 'be', were: 'be', been: 'be', being: 'be',
  has: 'have', had: 'have', having: 'have',
  does: 'do', did: 'do', done: 'do', doing: 'do',
  went: 'go', gone: 'go', goes: 'go',
  came: 'come', saw: 'see', seen: 'see',
  took: 'take', taken: 'take', gave: 'give', given: 'give',
  made: 'make', got: 'get', gotten: 'get',
  knew: 'know', known: 'know', thought: 'think',
  brought: 'bring', bought: 'buy', caught: 'catch', taught: 'teach', fought: 'fight', sought: 'seek',
  spoke: 'speak', spoken: 'speak', broke: 'break', broken: 'break',
  wrote: 'write', written: 'write', drove: 'drive', driven: 'drive',
  rode: 'ride', ridden: 'ride', rose: 'rise', risen: 'rise',
  chose: 'choose', chosen: 'choose', stole: 'steal', stolen: 'steal',
  woke: 'wake', woken: 'wake', wore: 'wear', worn: 'wear',
  tore: 'tear', torn: 'tear', bore: 'bear', born: 'bear',
  began: 'begin', begun: 'begin', drank: 'drink', drunk: 'drink',
  sang: 'sing', sung: 'sing', swam: 'swim', swum: 'swim',
  rang: 'ring', rung: 'ring', sank: 'sink', sunk: 'sink',
  ran: 'run', sat: 'sit', stood: 'stand', understood: 'understand',
  found: 'find', held: 'hold', kept: 'keep', slept: 'sleep',
  felt: 'feel', left: 'leave', lost: 'lose', met: 'meet',
  sent: 'send', spent: 'spend', built: 'build', lent: 'lend',
  bent: 'bend', dealt: 'deal', meant: 'mean', dreamt: 'dream',
  learnt: 'learn', burnt: 'burn', spelt: 'spell',
  told: 'tell', sold: 'sell', said: 'say', paid: 'pay', laid: 'lay',
  led: 'lead', fed: 'feed', bred: 'breed', fled: 'flee',
  flew: 'fly', flown: 'fly', grew: 'grow', grown: 'grow',
  threw: 'throw', thrown: 'throw', blew: 'blow', blown: 'blow',
  drew: 'draw', drawn: 'draw', fell: 'fall', fallen: 'fall',
  ate: 'eat', eaten: 'eat', bit: 'bite', bitten: 'bite',
  hid: 'hide', hidden: 'hide', forgot: 'forget', forgotten: 'forget',
  forgave: 'forgive', forgiven: 'forgive', forbade: 'forbid', forbidden: 'forbid',
  shook: 'shake', shaken: 'shake', struck: 'strike',
  won: 'win', hung: 'hang', dug: 'dig', stuck: 'stick', swung: 'swing',
  men: 'man', women: 'woman', children: 'child', teeth: 'tooth', feet: 'foot',
  geese: 'goose', mice: 'mouse', lice: 'louse', oxen: 'ox',
  better: 'good', best: 'good', worse: 'bad', worst: 'bad',
  further: 'far', farthest: 'far', furthest: 'far'
});

function foldAccents(str) {
  return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function cleanText(str) {
  return String(str || '').replace(/\s+/g, ' ').trim();
}

function cleanMeaningText(str) {
  let s = cleanText(str)
    .replace(/\s*([，。；、：！？（）])\s*/g, '$1')
    .replace(/\b[a-z]{18,}\)?$/i, '')
    .trim();
  return s.replace(/[，；、]+$/, '').trim();
}

function normalizeMeaningFingerprint(str) {
  return String(str || '')
    .replace(/撤消/g, '撤销')
    .replace(/[\s，。；、：！？（）,.!?;:()\[\]]+/g, '')
    .toLowerCase();
}

function formatIpa(raw) {
  const clean = cleanText(raw).replace(/^[/[\]]+|[/[\]]+$/g, '').trim();
  return clean ? `/${clean}/` : '';
}

function normalizePos(rawPos) {
  const p = cleanText(rawPos);
  if (!p) return '';
  if (p.endsWith('.')) return p;
  return `${p}.`;
}

function resolveBookMeta(fileName) {
  const bookId = fileName.replace(/\.json$/i, '');
  const isLuan = /luan(?:_\d+)?$/i.test(bookId);
  const baseBookId = bookId.replace(/luan(_\d+)$/i, '$1');
  const has3 = /_3$/i.test(bookId);
  const has2 = /_2$/i.test(bookId);

  let examTag = '';
  let rankWeight = 10;
  let readPriority = 40;

  if (/^PEPXiaoXue/i.test(bookId)) {
    examTag = '小学';
    rankWeight = 320;
    readPriority = 85;
  } else if (/^(PEPChuZhong|WaiYanSheChuZhong|ChuZhong)/i.test(bookId)) {
    examTag = '初中';
    rankWeight = 240;
    readPriority = has3 ? 96 : (isLuan ? 25 : 88);
  } else if (/^(PEPGaoZhong|BeiShiGaoZhong|GaoZhong)/i.test(bookId)) {
    examTag = '高中';
    rankWeight = 180;
    readPriority = has3 ? 97 : (isLuan ? 25 : 90);
  } else if (/^CET4/i.test(bookId)) {
    examTag = 'CET4';
    rankWeight = 140;
    readPriority = has2 ? 100 : (has3 ? 98 : (isLuan ? 20 : 75));
  } else if (/^CET6/i.test(bookId)) {
    examTag = 'CET6';
    rankWeight = 110;
    readPriority = has3 ? 97 : (has2 ? 95 : (isLuan ? 20 : 74));
  } else if (/^KaoYan/i.test(bookId)) {
    examTag = '考研';
    rankWeight = 90;
    readPriority = has3 ? 94 : (has2 ? 91 : (isLuan ? 20 : 70));
  } else if (/^IELTS/i.test(bookId)) {
    examTag = 'IELTS';
    rankWeight = 75;
    readPriority = has3 ? 87 : (isLuan ? 18 : 80);
  } else if (/^TOEFL/i.test(bookId)) {
    examTag = 'TOEFL';
    rankWeight = 65;
    readPriority = has3 ? 86 : 62;
  } else if (/^Level4/i.test(bookId)) {
    examTag = '专四';
    rankWeight = 55;
    readPriority = isLuan ? 16 : 76;
  } else if (/^Level8/i.test(bookId)) {
    examTag = '专八';
    rankWeight = 45;
    readPriority = isLuan ? 16 : 78;
  } else if (/^BEC/i.test(bookId)) {
    examTag = 'BEC';
    rankWeight = 45;
    readPriority = has3 ? 82 : 74;
  } else if (/^SAT/i.test(bookId)) {
    examTag = 'SAT';
    rankWeight = 40;
    readPriority = has3 ? 81 : 72;
  } else if (/^GMAT/i.test(bookId)) {
    examTag = 'GMAT';
    rankWeight = 35;
    readPriority = has3 ? 79 : (isLuan ? 15 : 68);
  } else if (/^GRE/i.test(bookId)) {
    examTag = 'GRE';
    rankWeight = 30;
    readPriority = has3 ? 79 : 68;
  }

  return {
    bookId,
    baseBookId,
    isLuan,
    examTag,
    rankWeight,
    readPriority
  };
}

function cleanLookupInput(rawQuery) {
  return String(rawQuery || '')
    .replace(/[’‘]/g, '\'')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[^a-zA-ZÀ-ÖØ-öø-ÿ0-9]+|[^a-zA-ZÀ-ÖØ-öø-ÿ0-9']+$/g, '')
    .trim();
}

function generateInflectionCandidates(wordLower) {
  const out = [];
  const push = (w) => {
    if (w && w !== wordLower && !out.includes(w)) out.push(w);
  };

  if (IRREGULAR_LEMMAS[wordLower]) {
    push(IRREGULAR_LEMMAS[wordLower]);
  }

  // 英式双写 l 变体（如 cancelled -> cancel, travelling -> travel）
  if (wordLower.endsWith('lled') && wordLower.length > 5) {
    push(wordLower.slice(0, -3));
  }
  if (wordLower.endsWith('lling') && wordLower.length > 6) {
    push(wordLower.slice(0, -4));
  }

  // 复数与第三人称单数
  if (wordLower.endsWith('ies') && wordLower.length > 4) {
    push(wordLower.slice(0, -3) + 'y');
  }
  if (wordLower.endsWith('ves') && wordLower.length > 4) {
    push(wordLower.slice(0, -3) + 'f');
    push(wordLower.slice(0, -3) + 'fe');
  }
  if (/(?:ches|shes|xes|zes|sses|oes)$/.test(wordLower) && wordLower.length > 4) {
    push(wordLower.slice(0, -2));
  }
  if (wordLower.endsWith('es') && wordLower.length > 3) {
    push(wordLower.slice(0, -1));
    push(wordLower.slice(0, -2));
  }
  if (wordLower.endsWith('s') && wordLower.length > 3 && !wordLower.endsWith('ss')) {
    push(wordLower.slice(0, -1));
  }

  // 过去式 / 过去分词
  if (wordLower.endsWith('ied') && wordLower.length > 4) {
    push(wordLower.slice(0, -3) + 'y');
  }
  if (wordLower.endsWith('cked') && wordLower.length > 5) {
    push(wordLower.slice(0, -3));
  }
  if (wordLower.endsWith('ed') && wordLower.length > 4) {
    const stem2 = wordLower.slice(0, -2);
    push(stem2);
    push(wordLower.slice(0, -1));
    if (stem2.length >= 3 && stem2[stem2.length - 1] === stem2[stem2.length - 2]) {
      push(stem2.slice(0, -1));
    }
  }

  // 现在分词 / 动名词
  if (wordLower.endsWith('ying') && wordLower.length > 4) {
    push(wordLower.slice(0, -4) + 'ie');
  }
  if (wordLower.endsWith('cking') && wordLower.length > 6) {
    push(wordLower.slice(0, -4));
  }
  if (wordLower.endsWith('ing') && wordLower.length > 5) {
    const stem3 = wordLower.slice(0, -3);
    push(stem3);
    push(stem3 + 'e');
    if (stem3.length >= 3 && stem3[stem3.length - 1] === stem3[stem3.length - 2]) {
      push(stem3.slice(0, -1));
    }
  }

  // 比较级 / 最高级
  if (wordLower.endsWith('ier') && wordLower.length > 4) {
    push(wordLower.slice(0, -3) + 'y');
  }
  if (wordLower.endsWith('iest') && wordLower.length > 5) {
    push(wordLower.slice(0, -4) + 'y');
  }
  if (wordLower.endsWith('er') && wordLower.length > 4) {
    const stem2 = wordLower.slice(0, -2);
    push(stem2);
    push(wordLower.slice(0, -1));
    if (stem2.length >= 3 && stem2[stem2.length - 1] === stem2[stem2.length - 2]) {
      push(stem2.slice(0, -1));
    }
  }
  if (wordLower.endsWith('est') && wordLower.length > 5) {
    const stem3 = wordLower.slice(0, -3);
    push(stem3);
    push(wordLower.slice(0, -2));
    if (stem3.length >= 3 && stem3[stem3.length - 1] === stem3[stem3.length - 2]) {
      push(stem3.slice(0, -1));
    }
  }

  return out;
}

function lruGet(map, key) {
  if (!map.has(key)) return undefined;
  const val = map.get(key);
  map.delete(key);
  map.set(key, val);
  return val;
}

function lruSet(map, key, val, maxEntries) {
  if (map.has(key)) map.delete(key);
  map.set(key, val);
  while (map.size > maxEntries) {
    const oldest = map.keys().next().value;
    map.delete(oldest);
  }
}

function extractRemKey(text) {
  return String(text || '').replace(/[\s，。；、：！？,.!?;:()（）＋+→=]/g, '').toLowerCase();
}

function createLocalDictService(options = {}) {
  const bookDir = options.bookDir !== undefined ? options.bookDir : DICT_LOCAL_BOOK_DIR;
  const maxWordCache = Math.max(64, Number(options.maxWordCache) || 600);
  const maxBriefCache = Math.max(128, Number(options.maxBriefCache) || 1200);

  let loaded = false;
  let files = [];
  let filePaths = [];
  let fileMetas = [];
  const wordIndex = new Map();       // key (lower) -> [fi, pos, len, ...]
  const foldedIndex = new Map();     // folded(lower) -> key
  let suggestRanked = [];            // [{ key, score }]
  const wordLru = new Map();
  const briefLru = new Map();

  function ensureLoaded(logFn) {
    if (loaded) return files.length > 0;
    loaded = true;

    if (!bookDir || !fs.existsSync(bookDir)) {
      if (logFn) logFn(`本地词库目录不存在，将直接走在线词库: ${bookDir}`);
      return false;
    }

    const startedAt = Date.now();
    files = fs.readdirSync(bookDir).filter((f) => f.toLowerCase().endsWith('.json')).sort();
    filePaths = files.map((f) => path.join(bookDir, f));
    fileMetas = files.map(resolveBookMeta);

    const wordScoreMap = new Map();
    const wordBookCount = new Map();
    let totalEntries = 0;

    for (let fi = 0; fi < filePaths.length; fi++) {
      let buf;
      try {
        buf = fs.readFileSync(filePaths[fi]);
      } catch (e) {
        continue;
      }

      const meta = fileMetas[fi];
      let pos = 0;
      while (pos < buf.length) {
        let nl = buf.indexOf(10, pos);
        if (nl === -1) nl = buf.length;
        let end = nl;
        if (end > pos && buf[end - 1] === 13) end -= 1;

        if (end > pos) {
          const sliceEnd = Math.min(end, pos + 240);
          let headSlice = buf.toString('utf8', pos, sliceEnd);
          let m = headSlice.match(/"headWord"\s*:\s*"([^"]+)"/);
          if (!m && sliceEnd < end) {
            headSlice = buf.toString('utf8', pos, end);
            m = headSlice.match(/"headWord"\s*:\s*"([^"]+)"/);
          }
          if (m) {
            const key = cleanText(m[1]).toLowerCase();
            if (key) {
              let arr = wordIndex.get(key);
              if (!arr) {
                arr = [];
                wordIndex.set(key, arr);
              }
              arr.push(fi, pos, end - pos);
              totalEntries += 1;

              const prevScore = wordScoreMap.get(key) || 0;
              if (meta.rankWeight > prevScore) wordScoreMap.set(key, meta.rankWeight);
              wordBookCount.set(key, (wordBookCount.get(key) || 0) + 1);
            }
          }
        }
        pos = nl + 1;
      }
    }

    for (const key of wordIndex.keys()) {
      const folded = foldAccents(key);
      if (folded && folded !== key && !wordIndex.has(folded) && !foldedIndex.has(folded)) {
        foldedIndex.set(folded, key);
      }
    }

    suggestRanked = [];
    for (const [key, baseScore] of wordScoreMap.entries()) {
      if (/[…()（）]/.test(key)) continue;
      const spacePenalty = /\s/.test(key) ? 60 : 0;
      const freqBonus = Math.min(24, (wordBookCount.get(key) || 1) * 2);
      const score = baseScore + freqBonus - key.length * 1.5 - spacePenalty;
      suggestRanked.push({ key, score });
    }
    suggestRanked.sort((a, b) => b.score - a.score || a.key.localeCompare(b.key));

    if (logFn) {
      logFn(`本地词库索引已就绪：${files.length} 本词书，${wordIndex.size} 个词条（${totalEntries} 条记录，耗时 ${Date.now() - startedAt}ms）`);
    }
    return files.length > 0;
  }

  function lookupExactOrFolded(lowerKey) {
    if (!lowerKey) return '';
    if (wordIndex.has(lowerKey)) return lowerKey;
    if (foldedIndex.has(lowerKey)) return foldedIndex.get(lowerKey);
    const folded = foldAccents(lowerKey);
    if (folded !== lowerKey) {
      if (wordIndex.has(folded)) return folded;
      if (foldedIndex.has(folded)) return foldedIndex.get(folded);
    }
    return '';
  }

  function resolveQueryKey(rawQuery) {
    const clean = cleanLookupInput(rawQuery);
    if (!clean) return null;
    const lower = clean.toLowerCase();

    const direct = lookupExactOrFolded(lower);
    if (direct) {
      return { key: direct, displayWord: clean, isInflected: false };
    }

    // 剥离所有格 's / s'
    let noPoss = '';
    if (lower.endsWith('\'s') && lower.length > 3) {
      noPoss = lower.slice(0, -2);
    } else if (lower.endsWith('s\'') && lower.length > 3) {
      noPoss = lower.slice(0, -1);
    }
    if (noPoss) {
      const possHit = lookupExactOrFolded(noPoss);
      if (possHit) {
        return { key: possHit, displayWord: clean, isInflected: true };
      }
    }

    // 单词屈折/词形还原（仅在未精确命中词库词头时尝试）
    if (!/\s/.test(lower) && /^[a-zÀ-ÖØ-öø-ÿ'-]+$/i.test(lower)) {
      const candidates = generateInflectionCandidates(lower);
      for (const cand of candidates) {
        const hit = lookupExactOrFolded(cand);
        if (hit) {
          return { key: hit, displayWord: clean, isInflected: true };
        }
      }
    }

    return null;
  }

  function readSliceObj(fi, offset, len) {
    let fd = null;
    try {
      fd = fs.openSync(filePaths[fi], 'r');
      const buf = Buffer.allocUnsafe(len);
      const bytesRead = fs.readSync(fd, buf, 0, len, offset);
      if (bytesRead <= 0) return null;
      return JSON.parse(buf.toString('utf8', 0, bytesRead));
    } catch (e) {
      return null;
    } finally {
      if (fd !== null) {
        try { fs.closeSync(fd); } catch (e) {}
      }
    }
  }

  function collectExamTags(locs) {
    const tagSet = new Set();
    for (let i = 0; i < locs.length; i += 3) {
      const tag = fileMetas[locs[i]] && fileMetas[locs[i]].examTag;
      if (tag) tagSet.add(tag);
    }
    return EXAM_TAG_ORDER.filter((t) => tagSet.has(t)).slice(0, 5);
  }

  function selectPrioritizedOccurrences(locs, kind) {
    const allOccs = [];
    const nonLuanBaseIds = new Set();

    for (let i = 0; i < locs.length; i += 3) {
      const fi = locs[i];
      const meta = fileMetas[fi];
      if (!meta.isLuan) nonLuanBaseIds.add(meta.baseBookId);
      allOccs.push({ fi, offset: locs[i + 1], len: locs[i + 2], meta });
    }

    // 若同书存在正序版与乱序版（luan），优先跳过重复的乱序版
    const filtered = allOccs.filter((occ) => !(occ.meta.isLuan && nonLuanBaseIds.has(occ.meta.baseBookId)));
    const pool = filtered.length ? filtered : allOccs;
    pool.sort((a, b) => b.meta.readPriority - a.meta.readPriority || a.fi - b.fi);

    if (kind === 'brief') return pool.slice(0, 2);
    return pool.slice(0, 14);
  }

  function buildMergedPayload(resolved, kind) {
    const locs = wordIndex.get(resolved.key);
    if (!locs || !locs.length) return null;

    const occurrences = selectPrioritizedOccurrences(locs, kind);
    const examTags = collectExamTags(locs);

    let headword = '';
    let ukPhonetic = '';
    let usPhonetic = '';
    let fallbackPhone = '';

    const defBuckets = new Map();   // fingerprint -> { pos, meaning, votes, priority, order, posVotes }
    const posVoteMap = new Map();
    const enDefinitions = [];
    const enDefSeen = new Set();
    const bilingualExamples = [];
    const examExamples = [];
    const exampleSeen = new Set();
    const phrases = [];
    const phraseSeen = new Set();
    const synoGroups = new Map();
    const forms = [];
    const formSeen = new Set();
    const remTexts = [];
    const remKeys = new Set();
    const sourceBooks = [];

    const maxInitialReads = kind === 'brief' ? 2 : 9;
    let booksRead = 0;

    for (let idx = 0; idx < occurrences.length; idx++) {
      // 若前 9 本高优先级词书已集齐音标、记忆法与真题例句，则提前结束磁盘读取
      if (
        idx >= maxInitialReads &&
        ukPhonetic &&
        usPhonetic &&
        remTexts.length > 0 &&
        examExamples.length > 0
      ) {
        break;
      }

      const occ = occurrences[idx];
      const obj = readSliceObj(occ.fi, occ.offset, occ.len);
      const wordRoot = obj && obj.content && obj.content.word;
      const c = wordRoot && wordRoot.content;
      if (!c) continue;
      booksRead += 1;

      if (!headword && obj.headWord) headword = cleanText(obj.headWord);
      sourceBooks.push(occ.meta.bookId);

      if (!ukPhonetic && c.ukphone) ukPhonetic = formatIpa(c.ukphone);
      if (!usPhonetic && c.usphone) usPhonetic = formatIpa(c.usphone);
      if (!fallbackPhone && c.phone) fallbackPhone = formatIpa(c.phone);

      if (Array.isArray(c.trans)) {
        const seenInThisBook = new Set();
        for (const t of c.trans) {
          if (!t) continue;
          const pos = normalizePos(t.pos);
          const meaning = cleanMeaningText(t.tranCn);
          if (meaning) {
            const posKey = pos.toLowerCase();
            if (posKey) posVoteMap.set(posKey, (posVoteMap.get(posKey) || 0) + 1);
            const fp = normalizeMeaningFingerprint(meaning);
            if (fp && !seenInThisBook.has(fp)) {
              seenInThisBook.add(fp);
              const existing = defBuckets.get(fp);
              if (!existing) {
                defBuckets.set(fp, {
                  pos,
                  meaning,
                  votes: 1,
                  priority: occ.meta.readPriority,
                  order: defBuckets.size,
                  hasEngDef: Boolean(cleanText(t.tranOther))
                });
              } else {
                existing.votes += 1;
                if (occ.meta.readPriority > existing.priority) {
                  existing.priority = occ.meta.readPriority;
                  if (pos) existing.pos = pos;
                }
                if (cleanText(t.tranOther)) existing.hasEngDef = true;
              }
            }
          }
          const engDef = cleanText(t.tranOther);
          if (engDef) {
            const ek = engDef.toLowerCase();
            if (!enDefSeen.has(ek) && enDefinitions.length < 4) {
              enDefSeen.add(ek);
              enDefinitions.push({ pos, def: engDef });
            }
          }
        }
      }

      if (kind === 'brief') {
        if (defBuckets.size > 0 && (ukPhonetic || fallbackPhone) && (usPhonetic || fallbackPhone)) {
          break;
        }
        continue;
      }

      // 双语例句
      const sents = c.sentence && Array.isArray(c.sentence.sentences) ? c.sentence.sentences : [];
      for (const s of sents) {
        if (!s || bilingualExamples.length >= 6) break;
        const en = cleanText(s.sContent);
        const zh = cleanText(s.sCn);
        if (!en) continue;
        const sk = en.toLowerCase();
        if (exampleSeen.has(sk)) continue;
        exampleSeen.add(sk);
        bilingualExamples.push({
          en,
          zh,
          tag: '',
          source: occ.meta.examTag ? `${occ.meta.examTag}词库例句` : '权威双语例句'
        });
      }

      // 历年真题例句
      const realSents = c.realExamSentence && Array.isArray(c.realExamSentence.sentences)
        ? c.realExamSentence.sentences
        : [];
      for (const s of realSents) {
        if (!s || examExamples.length >= 4) break;
        const en = cleanText(s.sContent);
        if (!en) continue;
        const sk = en.toLowerCase();
        if (exampleSeen.has(sk)) continue;
        exampleSeen.add(sk);
        const info = s.sourceInfo || {};
        const srcParts = [
          info.year ? `${cleanText(info.year)}年` : '',
          cleanText(info.level),
          cleanText(info.type),
          info.paper ? `（${cleanText(info.paper)}）` : ''
        ].filter(Boolean);
        examExamples.push({
          en,
          zh: cleanText(s.sCn),
          tag: cleanText(info.level) || '真题',
          source: srcParts.join(' ') || '历年真题例句'
        });
      }

      // 短语搭配
      const phrList = c.phrase && Array.isArray(c.phrase.phrases) ? c.phrase.phrases : [];
      for (const p of phrList) {
        if (!p || phrases.length >= 10) break;
        const en = cleanText(p.pContent);
        const zh = cleanText(p.pCn);
        if (!en || !zh) continue;
        const pk = en.toLowerCase();
        if (phraseSeen.has(pk)) continue;
        phraseSeen.add(pk);
        phrases.push({ en, zh });
      }

      // 同近义词
      const synoList = c.syno && Array.isArray(c.syno.synos) ? c.syno.synos : [];
      for (const s of synoList) {
        if (!s) continue;
        const pos = normalizePos(s.pos);
        const meaning = cleanText(s.tran);
        const hwds = Array.isArray(s.hwds) ? s.hwds.map((h) => cleanText(h && h.w)).filter(Boolean) : [];
        if (!hwds.length) continue;
        const gk = `${pos.toLowerCase()}|${meaning.toLowerCase()}`;
        let group = synoGroups.get(gk);
        if (!group && synoGroups.size < 5) {
          group = { pos, meaning, words: [], wordSet: new Set() };
          synoGroups.set(gk, group);
        }
        if (group) {
          for (const w of hwds) {
            if (!group.wordSet.has(w.toLowerCase()) && group.words.length < 6) {
              group.wordSet.add(w.toLowerCase());
              group.words.push(w);
            }
          }
        }
      }

      // 同根词 / 派生词形
      const relList = c.relWord && Array.isArray(c.relWord.rels) ? c.relWord.rels : [];
      for (const r of relList) {
        if (!r || forms.length >= 6) break;
        const rPos = normalizePos(r.pos);
        const rWords = Array.isArray(r.words) ? r.words : [];
        for (const rw of rWords) {
          if (forms.length >= 6) break;
          const hwd = cleanText(rw && rw.hwd);
          if (!hwd) continue;
          const hk = hwd.toLowerCase();
          if (hk === resolved.key || formSeen.has(hk)) continue;
          formSeen.add(hk);
          forms.push({
            label: rPos ? `${rPos}派生` : '同根词',
            word: hwd
          });
        }
      }

      // 记忆法
      const remVal = cleanText(c.remMethod && c.remMethod.val);
      if (remVal) {
        const rk = extractRemKey(remVal);
        if (rk && !remKeys.has(rk) && remTexts.length < 3) {
          remKeys.add(rk);
          remTexts.push(remVal);
        }
      }
    }

    let defEntries = Array.from(defBuckets.values());
    let maxPosVotes = 0;
    for (const v of posVoteMap.values()) {
      if (v > maxPosVotes) maxPosVotes = v;
    }
    if (booksRead >= 4 && maxPosVotes >= 3) {
      const filteredDefs = defEntries.filter((d) => {
        const pv = d.pos ? (posVoteMap.get(d.pos.toLowerCase()) || 0) : maxPosVotes;
        // 过滤仅在单本词书偶发错误收录的孤立词性/词义噪音（如 TOEFL_2 错录名词地名）
        return !(d.votes === 1 && pv === 1 && !d.hasEngDef);
      });
      if (filteredDefs.length) defEntries = filteredDefs;
    }
    defEntries.sort((a, b) => b.votes - a.votes || b.priority - a.priority || a.order - b.order);

    // 同一词性（含 v./vt./vi.）若新释义的所有分义项均已被已选释义包含，则跳过冗余重复行
    const selectedDefs = [];
    const tokensByPosFamily = new Map();
    const posFamilyOf = (pos) => (/^(?:v|vt|vi)\.?$/i.test(pos) ? 'v' : pos.toLowerCase());
    const extractSenseTokens = (meaning) =>
      String(meaning || '')
        .replace(/撤消/g, '撤销')
        .split(/[；，、,;]+/)
        .map((s) => s.replace(/\[[^\]]*\]|（[^）]*）|\([^)]*\)/g, '').trim())
        .filter(Boolean);

    for (const d of defEntries) {
      if (selectedDefs.length >= 6) break;
      const fam = posFamilyOf(d.pos);
      const seenTokens = tokensByPosFamily.get(fam) || new Set();
      const tokens = extractSenseTokens(d.meaning);
      const hasNovelToken = tokens.length === 0 || tokens.some((tok) => {
        if (seenTokens.has(tok)) return false;
        for (const existingTok of seenTokens) {
          if (existingTok.includes(tok)) return false;
        }
        return true;
      });
      if (!hasNovelToken) continue;
      tokens.forEach((tok) => seenTokens.add(tok));
      tokensByPosFamily.set(fam, seenTokens);
      selectedDefs.push({ pos: d.pos, meaning: d.meaning });
    }
    const definitions = selectedDefs;

    if (!definitions.length && !ukPhonetic && !usPhonetic && !fallbackPhone) {
      return null;
    }

    const baseHeadword = headword || resolved.key;
    const displayWord = resolved.isInflected ? resolved.displayWord : baseHeadword;
    const finalUk = ukPhonetic || fallbackPhone || usPhonetic;
    const finalUs = usPhonetic || fallbackPhone || ukPhonetic;

    if (kind === 'brief') {
      return {
        kind: 'brief',
        word: displayWord,
        lemma: baseHeadword,
        ukPhonetic: finalUk,
        usPhonetic: finalUs,
        definitions: definitions.slice(0, 4),
        sourceProvider: 'local-dict'
      };
    }

    const finalForms = [];
    if (resolved.isInflected && displayWord.toLowerCase() !== baseHeadword.toLowerCase()) {
      finalForms.push({ label: '词元原形', word: baseHeadword });
    }
    for (const f of forms) {
      if (finalForms.length >= 7) break;
      const fl = f.word.toLowerCase();
      if (fl !== baseHeadword.toLowerCase() && fl !== displayWord.toLowerCase()) {
        finalForms.push(f);
      }
    }

    const synonyms = Array.from(synoGroups.values()).map((g) => ({
      pos: g.pos,
      meaning: g.meaning,
      words: g.words
    }));

    const examples = bilingualExamples.concat(examExamples).slice(0, 8);

    let etymology = '';
    const memoryOnly = [];
    for (const txt of remTexts) {
      if (!etymology && /^(?:源自|来自)/.test(txt) && remTexts.length > 1) {
        etymology = txt;
      } else {
        memoryOnly.push(txt);
      }
    }

    const mnemonicList = (memoryOnly.length ? memoryOnly : remTexts).slice(0, 3);
    const mnemonic = mnemonicList[0] || '';
    const mnemonics = mnemonicList.length > 1
      ? mnemonicList.map((text, i) => ({
          id: `local_dict_${baseHeadword.toLowerCase()}_${i}`,
          type: 'text',
          title: i === 0 ? '文字记忆' : `记忆法 ${i + 1}`,
          text
        }))
      : undefined;

    const topMeaningSummary = definitions
      .slice(0, 2)
      .map((d) => `${d.pos ? `${d.pos} ` : ''}${d.meaning}`)
      .join('；');
    const examHint = examTags.length ? `（收录于${examTags.slice(0, 3).join('/')}词库）` : '';
    const summary = resolved.isInflected
      ? `${displayWord} 为 ${baseHeadword} 的词形变化，常译为“${topMeaningSummary}”${examHint}。`
      : `${displayWord} 常译为“${topMeaningSummary}”${examHint}。`;

    return {
      kind: 'word',
      word: displayWord,
      lemma: baseHeadword,
      summary,
      ukPhonetic: finalUk,
      usPhonetic: finalUs,
      definitions,
      examTags,
      forms: finalForms,
      examples,
      phrases,
      synonyms,
      enDefinitions,
      etymology,
      mnemonic,
      ...(mnemonics ? { mnemonics } : {}),
      sourceBooks: Array.from(new Set(sourceBooks)),
      sourceProvider: 'local-dict'
    };
  }

  function lookupWordOrBrief(rawQuery, kind = 'word', logFn) {
    if (!ensureLoaded(logFn)) return null;
    const normalizedKind = kind === 'brief' ? 'brief' : 'word';
    const resolved = resolveQueryKey(rawQuery);
    if (!resolved) return null;

    const cacheKey = `${normalizedKind}|${resolved.displayWord.toLowerCase()}|${resolved.key}`;
    const targetLru = normalizedKind === 'brief' ? briefLru : wordLru;
    const cached = lruGet(targetLru, cacheKey);
    if (cached) return cached;

    const startedAt = Date.now();
    const payload = buildMergedPayload(resolved, normalizedKind);
    if (!payload) return null;

    const result = {
      ...payload,
      elapsedMs: Date.now() - startedAt
    };
    lruSet(targetLru, cacheKey, result, normalizedKind === 'brief' ? maxBriefCache : maxWordCache);
    if (logFn) {
      logFn(`本地词库命中 [${normalizedKind}] "${rawQuery}" -> "${result.lemma}" (${result.elapsedMs}ms)`);
    }
    return result;
  }

  function suggestWords(prefix, limit = 8, logFn) {
    if (!ensureLoaded(logFn)) return { items: [], sourceProvider: 'none' };
    const clean = cleanLookupInput(prefix).toLowerCase();
    if (!clean || /[\u4e00-\u9fff]/.test(clean)) {
      return { items: [], sourceProvider: 'none' };
    }
    const maxItems = Math.min(12, Math.max(1, Number(limit) || 8));
    const foldedPrefix = foldAccents(clean);

    const matchedKeys = [];
    const seen = new Set();

    // 1. 精确匹配优先
    const exactKey = lookupExactOrFolded(clean);
    if (exactKey) {
      seen.add(exactKey);
      matchedKeys.push(exactKey);
    }

    // 2. 前缀匹配（按词频/学段权重排序）
    for (let i = 0; i < suggestRanked.length && matchedKeys.length < maxItems; i++) {
      const k = suggestRanked[i].key;
      if (seen.has(k)) continue;
      if (k.startsWith(clean) || (foldedPrefix !== clean && foldAccents(k).startsWith(foldedPrefix))) {
        seen.add(k);
        matchedKeys.push(k);
      }
    }

    // 3. 不足时补充子串匹配
    if (matchedKeys.length < maxItems && clean.length >= 2) {
      for (let i = 0; i < suggestRanked.length && matchedKeys.length < maxItems; i++) {
        const k = suggestRanked[i].key;
        if (seen.has(k)) continue;
        if (k.includes(clean)) {
          seen.add(k);
          matchedKeys.push(k);
        }
      }
    }

    if (!matchedKeys.length) {
      return { items: [], sourceProvider: 'none' };
    }

    const items = [];
    for (const k of matchedKeys) {
      const brief = lookupWordOrBrief(k, 'brief');
      if (!brief) continue;
      const briefText = (brief.definitions || [])
        .slice(0, 2)
        .map((d) => `${d.pos ? `${d.pos} ` : ''}${d.meaning}`)
        .join('；');
      items.push({
        word: brief.word,
        brief: briefText,
        sourceProvider: 'local-dict'
      });
    }

    return {
      items,
      sourceProvider: items.length ? 'local-dict' : 'none'
    };
  }

  function hasWord(rawQuery) {
    if (!ensureLoaded()) return false;
    return Boolean(resolveQueryKey(rawQuery));
  }

  function getStats() {
    return {
      loaded,
      bookCount: files.length,
      uniqueWords: wordIndex.size,
      wordCacheSize: wordLru.size,
      briefCacheSize: briefLru.size
    };
  }

  return {
    ensureLoaded,
    lookupWordOrBrief,
    suggestWords,
    hasWord,
    getStats
  };
}

const defaultInstance = createLocalDictService();

module.exports = {
  ...defaultInstance,
  createLocalDictService,
  cleanLookupInput,
  generateInflectionCandidates,
  resolveBookMeta
};
