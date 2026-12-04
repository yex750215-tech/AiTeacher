'use strict';

/**
 * 威学100 单词本模块 — 题库单词本上游接口客户端 (后端/服务/单词本接口客户端.js)
 * 代理并缓存 dashboard.weixue100.cn 的词书分类、词书列表、词书单词列表、单词详情接口
 */

const UPSTREAM_BASE = process.env.WEIXUE_VOCAB_API_BASE || 'http://dashboard.weixue100.cn';

const DEFAULT_AUTH_TOKEN =
  process.env.WEIXUE_VOCAB_TOKEN ||
  'Bearer eyJ0eXAiOiJqd3QifQ.eyJzdWIiOiIxIiwiaXNzIjoiaHR0cDpcL1wvOiIsImV4cCI6MTc5ODE5OTg4MiwiaWF0IjoxNzk1NjA3ODgyLCJuYmYiOjE3OTU2MDc4ODIsInVpZCI6MTQ5MDgzLCJzIjoiWGdWNEZhIiwianRpIjoiMjc4OGZjOTgyMTY1NjQ2YTkzYzc0MWM3NjBlZGM4ZGIifQ.JDJ5JDEwJDJEMHhRQy9xdkFjSVFPQ0p0emNRb08wT3R1ZmRpb3FYUy5DMEtmZVBabUdwWFRUL0drYW5X';

const DEFAULT_COOKIE =
  process.env.WEIXUE_VOCAB_COOKIE ||
  'usercentertoken-tips=ssk%E6%97%A0%E6%95%88; __51uvsct__K18gUuiQ5ayLL0Lq=1; __51vcke__K18gUuiQ5ayLL0Lq=f0b2760b-42fb-56aa-997d-4dab594dbde0; __51vuft__K18gUuiQ5ayLL0Lq=1771030955940; Hm_lvt_77fb99f00d630a24daeb30fef0e43cee=1771030957; classRoomToken=eyJ0eXAiOiJqd3QifQ.eyJzdWIiOiIxIiwiaXNzIjoiaHR0cDpcL1wvOiIsImV4cCI6MTkyNjU1MDk5NywiaWF0IjoxNzcxMDMwOTk3LCJuYmYiOjE3NzEwMzA5OTcsInVpZCI6MTQ5MDgzLCJqdGkiOiIzZTk4ZTU1NjE3NWJjNTkyNzJhMTk0Nzc5MTFkMGMyMiJ9.JDJ5JDEwJFVqTVJDbENoTkpVaVdzZnNYNWtDVC5CZlAySXgxVzg5bmsvTUl4a0N3N3ZVZVc4ZFR1Um1L; ssk=mp736iiko5g07yh5o8pz4aczb8io4j; usercentertoken=5d7ee03652295f96cd00ad3cb9faf41c; Hm_lvt_77fb99f00d630a24daeb30fef0e43cee=1773017827';

const CATALOG_TTL_MS = 10 * 60 * 1000;
const PAGE_CACHE_TTL_MS = 5 * 60 * 1000;
const WORD_DETAIL_TTL_MS = 30 * 60 * 1000;

const memCache = new Map();
const inflight = new Map();

function buildHeaders() {
  return {
    Accept: 'application/json, text/plain, */*',
    'Accept-Language': 'zh_CN',
    Authorization: DEFAULT_AUTH_TOKEN,
    'Cache-Control': 'no-cache',
    Cookie: DEFAULT_COOKIE,
    Pragma: 'no-cache',
    Referer: `${UPSTREAM_BASE}/`,
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'
  };
}

function getCached(key) {
  const entry = memCache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt && entry.expiresAt < Date.now()) {
    memCache.delete(key);
    return undefined;
  }
  return entry.value;
}

function setCached(key, value, ttlMs) {
  if (memCache.size > 600) {
    const oldestKey = memCache.keys().next().value;
    if (oldestKey !== undefined) memCache.delete(oldestKey);
  }
  memCache.set(key, {
    value,
    expiresAt: ttlMs > 0 ? Date.now() + ttlMs : 0
  });
}

async function cachedCompute(key, ttlMs, computeFn) {
  const hit = getCached(key);
  if (hit !== undefined) return hit;
  if (inflight.has(key)) return inflight.get(key);

  const p = (async () => {
    try {
      const val = await computeFn();
      if (val !== null && val !== undefined) {
        setCached(key, val, ttlMs);
      }
      return val;
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, p);
  return p;
}

async function fetchUpstreamJson(pathnameAndQuery, timeoutMs = 12000) {
  const url = `${UPSTREAM_BASE}${pathnameAndQuery}`;
  const resp = await fetch(url, {
    method: 'GET',
    headers: buildHeaders(),
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!resp.ok) {
    throw new Error(`上游词库接口返回 HTTP ${resp.status}`);
  }
  const json = await resp.json();
  if (!json || typeof json !== 'object') {
    throw new Error('上游词库接口返回无效 JSON');
  }
  if (json.code !== undefined && json.code !== 0) {
    throw new Error(json.msg || `上游词库接口错误 (code=${json.code})`);
  }
  return json.data;
}

function normalizeIpa(raw) {
  const s = String(raw || '').trim().replace(/^[\[/]+|[\]/]+$/g, '').trim();
  return s ? `/${s}/` : '';
}

function groupDefinitions(rawDefs) {
  const list = Array.isArray(rawDefs) ? rawDefs : [];
  const grouped = new Map();
  const order = [];

  for (const item of list) {
    if (!item) continue;
    const pos = String(
      (item.pos && item.pos.code) || item.pos_code || item.pos_name || ''
    ).trim();
    const rawMeaning = String(item.meaning || item.meaning_normalized || '').trim();
    if (!rawMeaning) continue;
    if (!grouped.has(pos)) {
      grouped.set(pos, []);
      order.push(pos);
    }
    const bucket = grouped.get(pos);
    // 拆分并去重同词性下的重复释义片段（跨词书聚合时常见「废除，废止」与「废除」并存）
    const segments = rawMeaning.split(/[；;，,]+/).map((s) => s.trim()).filter(Boolean);
    for (const seg of segments) {
      if (!bucket.includes(seg)) {
        bucket.push(seg);
      }
    }
  }

  return order.map((pos) => ({
    pos,
    meaning: grouped.get(pos).join('；')
  }));
}

function normalizeBook(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const tagList = Array.isArray(raw.tag_list)
    ? raw.tag_list.map((t) => ({
        id: Number(t.id),
        name: String(t.name || '').trim(),
        code: String(t.code || '').trim(),
        parentId: Number(t.parent_id || 0)
      }))
    : [];

  const tagNames = tagList.map((t) => t.name).filter(Boolean);
  const rawDesc = String(raw.description || '').trim();
  const fallbackDesc = tagNames.length
    ? `精选「${tagNames[0]}」核心词汇表，科学分级编排，助力高效记忆与巩固`
    : '精选英语高频核心词汇，助力日常积累与应试提分';

  return {
    id: Number(raw.id),
    name: String(raw.name || '').trim(),
    coverUrl: String(raw.cover_url || '').trim(),
    description: rawDesc || fallbackDesc,
    hasOriginalDescription: Boolean(rawDesc),
    wordsCount: Number(raw.words_count || 0),
    audioType: String(raw.audio_type || 'us').trim() || 'us',
    sortOrder: Number(raw.sort_order || 0),
    tags: Array.isArray(raw.tags) ? raw.tags.map((id) => Number(id)) : tagList.map((t) => t.id),
    tagList,
    categoryName: raw.category && raw.category.name ? String(raw.category.name).trim() : '',
    createdAt: String(raw.created_at || '')
  };
}

function normalizeBookWord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const wordObj = raw.word && typeof raw.word === 'object' ? raw.word : {};
  const spelling = String(raw.word_spelling || wordObj.word || '').trim();
  const definitions = groupDefinitions(raw.definitions);
  const examples = Array.isArray(raw.examples)
    ? raw.examples
        .map((ex) => ({
          en: String((ex && (ex.sentence || ex.en || ex.example)) || '').trim(),
          zh: String((ex && (ex.translation || ex.zh || ex.meaning)) || '').trim(),
          source: String((ex && ex.source) || '').trim()
        }))
        .filter((ex) => ex.en)
    : [];

  return {
    bookWordId: Number(raw.id || 0),
    bookId: Number(raw.book_id || 0),
    wordId: Number(raw.word_id || wordObj.id || 0),
    word: spelling,
    ukPhonetic: normalizeIpa(wordObj.phonetic_uk || ''),
    usPhonetic: normalizeIpa(wordObj.phonetic_us || ''),
    audioUk: String(wordObj.audio_uk || '').trim(),
    audioUs: String(wordObj.audio_us || '').trim(),
    definitions,
    brief: definitions.map((d) => `${d.pos ? `${d.pos} ` : ''}${d.meaning}`).join('；'),
    examples,
    sortOrder: Number(raw.sort_order || 0)
  };
}

async function fetchAllBooksCatalog() {
  return cachedCompute('vocab:all_books_catalog', CATALOG_TTL_MS, async () => {
    const first = await fetchUpstreamJson('/tiku/admin/vocabulary/book/list?page=1&page_size=200', 15000);
    const items = Array.isArray(first && first.data) ? first.data.slice() : [];
    const lastPage = Math.min(10, Math.max(1, Number((first && first.last_page) || 1)));

    if (lastPage > 1) {
      const restPromises = [];
      for (let p = 2; p <= lastPage; p += 1) {
        restPromises.push(
          fetchUpstreamJson(`/tiku/admin/vocabulary/book/list?page=${p}&page_size=200`, 15000).catch(() => null)
        );
      }
      const restPages = await Promise.all(restPromises);
      for (const pageData of restPages) {
        if (pageData && Array.isArray(pageData.data)) {
          items.push(...pageData.data);
        }
      }
    }

    const normalized = items.map(normalizeBook).filter(Boolean);
    const tagCounts = new Map();
    for (const book of normalized) {
      const seenForBook = new Set();
      for (const tid of book.tags) {
        if (seenForBook.has(tid)) continue;
        seenForBook.add(tid);
        tagCounts.set(tid, (tagCounts.get(tid) || 0) + 1);
      }
    }

    return {
      total: Number((first && first.total) || normalized.length),
      books: normalized,
      tagCounts
    };
  });
}

async function fetchTagTree() {
  return cachedCompute('vocab:tag_tree_with_counts', CATALOG_TTL_MS, async () => {
    const [treeData, catalog] = await Promise.all([
      fetchUpstreamJson('/tiku/admin/vocabulary/tag/tree?status=1', 12000),
      fetchAllBooksCatalog().catch(() => ({ total: 0, books: [], tagCounts: new Map() }))
    ]);

    const rawTree = Array.isArray(treeData) ? treeData : [];
    const flatTags = [];
    const seenIds = new Set();

    const walk = (nodes, groupName) => {
      for (const node of nodes || []) {
        if (!node) continue;
        const id = Number(node.id);
        const name = String(node.name || '').trim();
        const children = Array.isArray(node.children) ? node.children : [];
        if (children.length > 0) {
          walk(children, name);
        } else if (id && name && !seenIds.has(id)) {
          seenIds.add(id);
          const bookCount = catalog.tagCounts.get(id) || 0;
          if (bookCount > 0) {
            flatTags.push({
              id,
              name,
              code: String(node.code || ''),
              groupName: groupName || '',
              wordCount: Number(node.word_count || 0),
              bookCount
            });
          }
        }
      }
    };

    walk(rawTree, '');

    return {
      totalBooks: catalog.total || catalog.books.length,
      tree: rawTree,
      tags: flatTags
    };
  });
}

async function fetchBookList({ page = 1, pageSize = 20, tagId = 0, keyword = '' } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeSize = Math.min(200, Math.max(1, Number(pageSize) || 20));
  const safeTagId = Number(tagId) || 0;
  const cleanKw = String(keyword || '').trim();

  const cacheKey = `vocab:books:p=${safePage}:s=${safeSize}:t=${safeTagId}:k=${cleanKw.toLowerCase()}`;
  return cachedCompute(cacheKey, PAGE_CACHE_TTL_MS, async () => {
    const qs = new URLSearchParams({
      page: String(safePage),
      page_size: String(safeSize)
    });
    if (safeTagId > 0) qs.set('tag_id', String(safeTagId));
    if (cleanKw) qs.set('keyword', cleanKw);

    const data = await fetchUpstreamJson(`/tiku/admin/vocabulary/book/list?${qs.toString()}`, 12000);
    const rows = Array.isArray(data && data.data) ? data.data.map(normalizeBook).filter(Boolean) : [];
    return {
      currentPage: Number((data && data.current_page) || safePage),
      lastPage: Number((data && data.last_page) || 1),
      perPage: Number((data && data.per_page) || safeSize),
      total: Number((data && data.total) || rows.length),
      items: rows
    };
  });
}

async function fetchBookWords({ bookId, page = 1, pageSize = 30, keyword = '' } = {}) {
  const safeBookId = Number(bookId) || 0;
  if (!safeBookId) {
    throw new Error('缺少有效的词书 book_id');
  }
  const safePage = Math.max(1, Number(page) || 1);
  const safeSize = Math.min(100, Math.max(1, Number(pageSize) || 30));
  const cleanKw = String(keyword || '').trim();

  const cacheKey = `vocab:bw:b=${safeBookId}:p=${safePage}:s=${safeSize}:k=${cleanKw.toLowerCase()}`;
  return cachedCompute(cacheKey, PAGE_CACHE_TTL_MS, async () => {
    const qs = new URLSearchParams({
      book_id: String(safeBookId),
      page: String(safePage),
      page_size: String(safeSize)
    });
    if (cleanKw) qs.set('keyword', cleanKw);

    const data = await fetchUpstreamJson(`/tiku/admin/vocabulary/book-word/list?${qs.toString()}`, 12000);
    const rows = Array.isArray(data && data.data) ? data.data.map(normalizeBookWord).filter(Boolean) : [];
    return {
      bookId: safeBookId,
      currentPage: Number((data && data.current_page) || safePage),
      lastPage: Number((data && data.last_page) || 1),
      perPage: Number((data && data.per_page) || safeSize),
      total: Number((data && data.total) || rows.length),
      items: rows
    };
  });
}

function extractFormsFromWordDetail(wordForms) {
  if (!wordForms || typeof wordForms !== 'object') return [];
  const labelMap = [
    ['pl', '复数'],
    ['third', '第三人称单数'],
    ['ing', '现在分词'],
    ['pt', '过去式'],
    ['pp', '过去分词']
  ];
  const out = [];
  for (const [key, label] of labelMap) {
    const val = String(wordForms[key] || '').trim();
    if (val) out.push({ label, word: val });
  }
  return out;
}

function normalizeWordDetailPayload(raw) {
  if (!raw || typeof raw !== 'object') return null;

  // 合并主 definitions 与 book_words 中的 definitions
  let definitions = groupDefinitions(raw.definitions);
  if (!definitions.length && Array.isArray(raw.book_words)) {
    const mergedDefs = [];
    for (const bw of raw.book_words) {
      if (bw && Array.isArray(bw.definitions)) mergedDefs.push(...bw.definitions);
    }
    definitions = groupDefinitions(mergedDefs);
  }

  // 提取考试/词书标签
  const examTags = [];
  const pushTag = (name) => {
    const clean = String(name || '').trim();
    if (!clean) return;
    const mapped =
      /四级/.test(clean) ? 'CET4'
      : /六级/.test(clean) ? 'CET6'
      : /考研/.test(clean) ? '考研'
      : /雅思/.test(clean) ? '雅思'
      : /托福/.test(clean) ? '托福'
      : /DSE/i.test(clean) ? 'HKDSE'
      : /GRE/i.test(clean) ? 'GRE'
      : /GMAT/i.test(clean) ? 'GMAT'
      : /KET/i.test(clean) ? 'KET'
      : /PET/i.test(clean) ? 'PET'
      : /高中|高考/.test(clean) ? '高中'
      : /初中|中考/.test(clean) ? '初中'
      : /小学/.test(clean) ? '小学'
      : '';
    if (mapped && !examTags.includes(mapped)) examTags.push(mapped);
  };
  if (Array.isArray(raw.book_words)) {
    for (const bw of raw.book_words) {
      if (bw && bw.book && bw.book.name) pushTag(bw.book.name);
    }
  }

  // 提取例句
  const rawExamples = [];
  if (Array.isArray(raw.examples)) rawExamples.push(...raw.examples);
  if (Array.isArray(raw.book_words)) {
    for (const bw of raw.book_words) {
      if (bw && Array.isArray(bw.examples)) rawExamples.push(...bw.examples);
    }
  }
  const examples = [];
  const seenEx = new Set();
  for (const ex of rawExamples) {
    if (!ex) continue;
    const en = String(ex.sentence || ex.en || ex.example || '').trim();
    const zh = String(ex.translation || ex.zh || ex.meaning || '').trim();
    if (!en || seenEx.has(en.toLowerCase())) continue;
    seenEx.add(en.toLowerCase());
    examples.push({
      en,
      zh,
      tag: String(ex.tag || '').trim(),
      source: String(ex.source || '威学词库例句').trim()
    });
  }

  // 短语
  const phrases = Array.isArray(raw.phrases)
    ? raw.phrases
        .map((p) => {
          if (typeof p === 'string') return { en: p, zh: '' };
          return {
            en: String((p && (p.en || p.phrase || p.text)) || '').trim(),
            zh: String((p && (p.zh || p.meaning || p.translation)) || '').trim()
          };
        })
        .filter((p) => p.en)
    : [];

  // 同近义词
  const synonyms = [];
  const rawSyns = raw.word_forms && Array.isArray(raw.word_forms.synonyms) ? raw.word_forms.synonyms : [];
  if (rawSyns.length) {
    synonyms.push({
      pos: definitions[0] ? definitions[0].pos : '',
      meaning: '近义词',
      words: rawSyns.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 8)
    });
  }

  // 词源与记忆法
  let etymology = '';
  if (raw.etymology && typeof raw.etymology === 'object') {
    const parts = [raw.etymology.root, raw.etymology.origin].map((x) => String(x || '').trim()).filter(Boolean);
    etymology = parts.join('；');
  } else if (typeof raw.etymology === 'string') {
    etymology = raw.etymology.trim();
  }

  let mnemonic = '';
  if (raw.mnemonic && typeof raw.mnemonic === 'string') {
    mnemonic = raw.mnemonic.trim();
  } else if (Array.isArray(raw.mnemonics) && raw.mnemonics.length) {
    const m0 = raw.mnemonics[0];
    mnemonic = typeof m0 === 'string'
      ? m0.trim()
      : String((m0 && (m0.content || m0.text || m0.method || m0.description)) || '').trim();
  }

  const headword = String(raw.word || '').trim();
  return {
    kind: 'word',
    wordId: Number(raw.id || 0),
    word: headword,
    lemma: headword,
    ukPhonetic: normalizeIpa(raw.phonetic_uk || ''),
    usPhonetic: normalizeIpa(raw.phonetic_us || ''),
    audioUk: String(raw.audio_uk || '').trim(),
    audioUs: String(raw.audio_us || '').trim(),
    imageUrl: String(raw.image_url || '').trim(),
    definitions,
    examTags: examTags.slice(0, 4),
    forms: extractFormsFromWordDetail(raw.word_forms),
    examples: examples.slice(0, 8),
    phrases: phrases.slice(0, 8),
    synonyms,
    enDefinitions: [],
    etymology,
    mnemonic,
    sourceProvider: 'weixue-vocab'
  };
}

async function fetchWordDetail({ id, wordId } = {}) {
  const safeId = Number(wordId || id) || 0;
  if (!safeId) {
    throw new Error('缺少有效的单词 word_id');
  }
  const cacheKey = `vocab:wd:${safeId}`;
  return cachedCompute(cacheKey, WORD_DETAIL_TTL_MS, async () => {
    const qs = new URLSearchParams({
      id: String(safeId),
      word_id: String(safeId)
    });
    const data = await fetchUpstreamJson(`/tiku/admin/vocabulary/word/detail?${qs.toString()}`, 12000);
    return normalizeWordDetailPayload(data);
  });
}

module.exports = {
  fetchTagTree,
  fetchBookList,
  fetchBookWords,
  fetchWordDetail,
  fetchAllBooksCatalog
};
