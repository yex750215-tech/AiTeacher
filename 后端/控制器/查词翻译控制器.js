'use strict';

const crypto = require('crypto');
const path = require('path');

const { DICT_LOOKUP_CACHE_FILE, DICT_SUGGEST_CACHE_FILE } = require('../配置/服务配置');
const { log, readJsonBody, sendJson, extractCleanJsonObj } = require('../中间件/跨域与响应工具');
const defaultLocalDictClient = require('../服务/本地词库服务');
const defaultOnlineClient = require('../服务/在线词库客户端');
const localOcr = require('../服务/本地OCR服务');
const { fuseOcrAndAiAnalysis } = require('../服务/拍照文字对齐');
const { PersistentBoundedCache } = require('../服务/查词缓存服务');

const MAX_LOOKUP_CACHE = 1000;
const MAX_SUGGEST_CACHE = 500;
const MAX_PHOTO_CACHE = 40;
const DEFAULT_LOOKUP_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const DEFAULT_BAIDU_TTL_MS = 24 * 60 * 60 * 1000;
const DEFAULT_SUGGEST_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function detectQueryKind(query, sourceLang, targetLang, mode) {
  const q = String(query || '').trim();
  if (mode === 'brief') return 'brief';
  if (mode === 'translate') return 'translation';
  if (mode === 'word') return 'word';

  const hasCjk = /[\u4e00-\u9fff]/.test(q);
  if (hasCjk) return 'translation';

  const isSingleEnWord = /^[A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’-][A-Za-zÀ-ÖØ-öø-ÿ]+)*$/.test(q);
  if (isSingleEnWord && q.length <= 36) return 'word';

  const words = q.split(/\s+/).filter(Boolean);
  const hasSentencePunct = /[.!?;:,，。！？；：]/.test(q);
  if (!hasSentencePunct && words.length <= 3 && words.every((w) => /^[A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’-][A-Za-zÀ-ÖØ-öø-ÿ]+)*$/.test(w)) && q.length <= 34) {
    return 'word';
  }
  return 'translation';
}

function resolveDirections(query, sourceLang, targetLang) {
  const q = String(query || '').trim();
  const hasCjk = /[\u4e00-\u9fff]/.test(q);
  const hasEn = /[A-Za-z]/.test(q);

  let src = sourceLang || 'auto';
  let tgt = targetLang || 'auto';
  if (src === 'auto' || !src) {
    src = hasCjk && !hasEn ? 'zh' : (hasEn && !hasCjk ? 'en' : (hasCjk ? 'zh' : 'en'));
  }
  if (tgt === 'auto' || !tgt || tgt === src) {
    tgt = src === 'en' ? 'zh' : 'en';
  }
  return { src, tgt };
}

function buildLookupCacheKey(kind, src, tgt, query, model) {
  const normalized = (kind === 'word' || kind === 'brief')
    ? String(query || '').trim().replace(/\s+/g, ' ').toLowerCase()
    : String(query || '').trim().toLowerCase();
  const modelSuffix = model ? `|m:${String(model).trim()}` : '';
  return `${kind}|${src}|${tgt}|${normalized}${modelSuffix}`;
}

function buildBriefFromWord(wordPayload) {
  return {
    kind: 'brief',
    word: wordPayload.word,
    ukPhonetic: wordPayload.ukPhonetic || '',
    usPhonetic: wordPayload.usPhonetic || '',
    definitions: Array.isArray(wordPayload.definitions) ? wordPayload.definitions.slice(0, 4) : [],
    sourceProvider: wordPayload.sourceProvider || 'youdao'
  };
}

function buildLookupPrompt(query, kind, src, tgt) {
  if (kind === 'brief') {
    return [
      `请快速给出英文单词或短语 "${query}" 的标准英/美国际音标(IPA)与精炼中文释义。`,
      '严格只输出合法 JSON 对象（不要 Markdown 代码块与额外文字）：',
      '{"kind":"brief","word":"原词","ukPhonetic":"/英式音标/","usPhonetic":"/美式音标/","definitions":[{"pos":"n.","meaning":"简洁中文释义"}]}'
    ].join('\n');
  }
  if (kind === 'word') {
    return [
      `请作为权威英汉词典编纂专家，为英文单词或短语 "${query}" 提供精准、清晰、适合中小学生、HKDSE 及四六级/考研学子的结构化词典详解。`,
      '要求：英式/美式 IPA 音标准确；简明释义按词性分条、准确权威；examTags 给出 3~4 个匹配词汇等级标签（如 小学/初中/高中/HKDSE/CET4/CET6/考研）；真题例句 3 条自然地道并标注真题来源 source（如 "2023年高考全国卷真题"、"2022年HKDSE Paper 1"、"2023年CET4阅读真题"）及核心义项关键词 tag；词组短语 3~4 个；同近义词按词性给出；英英释义 1~2 条；词源说明简洁有趣（50~110字）。',
      '严格只输出一个合法 JSON 对象（不要 Markdown 反引号或多余说明）：',
      '{"kind":"word","word":"规范拼写","summary":"1~2句中文核心用法速览","ukPhonetic":"/英式IPA/","usPhonetic":"/美式IPA/","definitions":[{"pos":"n.","meaning":"详细中文释义"}],"examTags":["高中","HKDSE","CET4","考研"],"forms":[{"label":"复数","word":"..."}],"examples":[{"en":"Natural English exam-style sentence.","zh":"自然流畅的中文翻译。","tag":"核心义项词","source":"2023年CET4阅读真题"}],"phrases":[{"en":"common phrase","zh":"中文含义"}],"synonyms":[{"pos":"n.","meaning":"对应中文意思","words":["syn1","syn2"]}],"enDefinitions":[{"pos":"n.","def":"Clear English definition."}],"etymology":"简洁有趣的词源或构词记忆说明"}'
    ].join('\n');
  }

  const srcName = src === 'en' ? '英文' : '中文';
  const tgtName = tgt === 'en' ? '英文' : '中文';
  const isShortZh = src === 'zh' && query.length <= 12 && !/[，。！？；：,.!?;:]/.test(query);
  return [
    `请将下面这段${srcName}精准、自然、地道地翻译为${tgtName}：`,
    `原文：${query}`,
    isShortZh
      ? '因为这是简短中文词语，请在 candidates 数组中同时列出 2~4 个最常用的对应英文单词（含标准英/美音标、词性与释义），方便学生点选查看英文单词详情。'
      : '请在 keywords 数组中提取 2~5 个原文或译文中的重点英文词汇（含音标、词性、简明中文释义）。',
    '严格只输出一个合法 JSON 对象（不要 Markdown 反引号或多余说明）：',
    '{"kind":"translation","sourceText":"原文","translatedText":"准确自然的目标语译文","sourceLang":"' + src + '","targetLang":"' + tgt + '","keywords":[{"word":"example","phonetic":"/ɪɡˈzɑːmpl/","pos":"n.","meaning":"例子；榜样"}],"candidates":[{"word":"apple","ukPhonetic":"/ˈæpl/","usPhonetic":"/ˈæpl/","pos":"n.","meaning":"苹果；苹果树"}]}'
  ].join('\n');
}

function buildCacheResponse(status, payload) {
  if (status === 'cache') return { ok: true, cached: true, ...payload };
  if (status === 'coalesced') return { ok: true, coalesced: true, ...payload };
  return { ok: true, ...payload };
}

function createDictController(options = {}) {
  const { acpClient } = options;
  const localDictClient = options.localDictClient !== undefined
    ? options.localDictClient
    : defaultLocalDictClient;
  const onlineClient = options.onlineClient || defaultOnlineClient;
  const logger = typeof options.log === 'function' ? options.log : log;
  const lookupTtlMs = options.lookupTtlMs !== undefined ? Math.max(0, Number(options.lookupTtlMs)) : DEFAULT_LOOKUP_TTL_MS;
  const baiduFallbackTtlMs = options.baiduFallbackTtlMs !== undefined ? Math.max(0, Number(options.baiduFallbackTtlMs)) : DEFAULT_BAIDU_TTL_MS;
  const suggestTtlMs = options.suggestTtlMs !== undefined ? Math.max(0, Number(options.suggestTtlMs)) : DEFAULT_SUGGEST_TTL_MS;
  const writeDelayMs = options.writeDelayMs;

  const lookupCacheFile = options.lookupCacheFile !== undefined
    ? options.lookupCacheFile
    : (options.cacheDir ? path.join(options.cacheDir, '查词缓存.json') : DICT_LOOKUP_CACHE_FILE);
  const suggestCacheFile = options.suggestCacheFile !== undefined
    ? options.suggestCacheFile
    : (options.cacheDir ? path.join(options.cacheDir, '查词联想缓存.json') : DICT_SUGGEST_CACHE_FILE);

  const lookupCache = new PersistentBoundedCache({
    filePath: lookupCacheFile,
    maxEntries: options.maxLookupCache || MAX_LOOKUP_CACHE,
    ttlMs: lookupTtlMs,
    writeDelayMs,
    log: logger,
    label: '查词缓存'
  });

  const suggestCache = new PersistentBoundedCache({
    filePath: suggestCacheFile,
    maxEntries: options.maxSuggestCache || MAX_SUGGEST_CACHE,
    ttlMs: suggestTtlMs,
    writeDelayMs,
    log: logger,
    label: '查词联想缓存'
  });

  const photoCache = new PersistentBoundedCache({
    filePath: '',
    maxEntries: options.maxPhotoCache || MAX_PHOTO_CACHE,
    ttlMs: 0,
    log: logger,
    label: '拍照识别缓存'
  });

  const visionCache = new PersistentBoundedCache({
    filePath: '',
    maxEntries: options.maxVisionCache || 60,
    ttlMs: 0,
    log: logger,
    label: '拍照识图缓存'
  });

  const LANG_LABELS = {
    auto: '自动检测语言',
    en: '英文',
    zh: '中文',
    ja: '日文',
    ko: '韩文',
    fr: '法文',
    de: '德文',
    es: '西班牙文'
  };

  function getLangLabel(code, fallback) {
    return LANG_LABELS[String(code || '').toLowerCase()] || fallback;
  }

  const resolveLookupTtl = (val) => (val && val.sourceProvider === 'baidu' ? baiduFallbackTtlMs : lookupTtlMs);

  function handleLookup(req, res) {
    readJsonBody(req, 2 * 1024 * 1024).then(async (parsed) => {
      const query = String(parsed.query || parsed.text || '').trim();
      if (!query) {
        sendJson(res, 400, { ok: false, error: '请输入要查询的单词或句子' });
        return;
      }

      const mode = String(parsed.mode || 'auto').trim();
      const { src, tgt } = resolveDirections(query, parsed.sourceLang, parsed.targetLang);
      const kind = detectQueryKind(query, src, tgt, mode);
      const cacheKey = buildLookupCacheKey(kind, src, tgt, query, parsed.model);

      // 若查询 brief 释义，优先检查 brief 缓存；未命中时若完整词典条目已在缓存中，直接派生返回
      if (kind === 'brief') {
        const cachedBrief = lookupCache.get(cacheKey);
        if (cachedBrief !== undefined) {
          sendJson(res, 200, buildCacheResponse('cache', cachedBrief));
          return;
        }
        const wordKey = buildLookupCacheKey('word', src, tgt, query, parsed.model);
        const cachedWord = lookupCache.get(wordKey);
        if (cachedWord && cachedWord.word) {
          const briefPayload = buildBriefFromWord(cachedWord);
          lookupCache.set(cacheKey, briefPayload, resolveLookupTtl(briefPayload));
          sendJson(res, 200, buildCacheResponse('cache', briefPayload));
          return;
        }
      }

      const { value: payload, status } = await lookupCache.getOrCompute(
        cacheKey,
        async () => {
          // 1. 查词模式优先调取有道词典词库，未命中再回退本地词库（前端/查词/词库）与百度词库
          if (kind === 'brief' || kind === 'word') {
            const tryLocalDict = () => (
              localDictClient && typeof localDictClient.lookupWordOrBrief === 'function'
                ? localDictClient.lookupWordOrBrief(query, kind, logger)
                : null
            );
            const providers = (typeof onlineClient.queryYoudaoWord === 'function' && typeof onlineClient.queryBaiduWord === 'function')
              ? [
                  () => onlineClient.queryYoudaoWord(query, kind, logger),
                  tryLocalDict,
                  () => onlineClient.queryBaiduWord(query, kind, logger)
                ]
              : [
                  () => onlineClient.lookupWordOrBrief(query, kind, logger),
                  tryLocalDict
                ];

            for (const fetchFn of providers) {
              const hit = await fetchFn();
              if (hit && (hit.word || hit.translatedText)) {
                return {
                  ...hit,
                  sourceLang: src,
                  targetLang: tgt
                };
              }
            }
          }

          const prompt = buildLookupPrompt(query, kind, src, tgt);
          logger(`收到查词翻译请求 [${kind}, ${src}->${tgt}]: "${query.slice(0, 42)}"`);
          let result = null;
          let aiError = null;
          try {
            result = await acpClient.ask({
              role: 'dictionary',
              promptText: prompt,
              conversationKey: `dict_${kind}_${Date.now()}`,
              model: parsed.model,
              preserveRaw: true,
              timeoutMs: kind === 'brief' ? 18000 : 28000
            });
          } catch (err) {
            aiError = err;
          }

          const data = result ? extractCleanJsonObj(result) : null;
          if (data && (data.word || data.translatedText)) {
            return {
              ...data,
              kind: data.kind || kind,
              sourceLang: data.sourceLang || src,
              targetLang: data.targetLang || tgt,
              sourceProvider: 'ai',
              elapsedMs: result.elapsedMs || 0
            };
          }

          // 简短中文查词在 AI 服务不可用时尝试有道汉英词典兜底
          if (kind === 'translation' && src === 'zh' && query.length <= 12) {
            const ydZh = await onlineClient.queryYoudaoZh(query);
            if (ydZh) {
              return ydZh;
            }
          }

          if (aiError) throw aiError;
          return null;
        },
        {
          // 本地词库兜底不写入线上持久化缓存，确保恢复联网后仍优先调取有道
          shouldCache: (val) => Boolean(val && (val.word || val.translatedText) && val.sourceProvider !== 'local-dict'),
          getTtlMs: resolveLookupTtl
        }
      );

      if (payload) {
        if (status === 'coalesced') {
          logger(`合并并发重复查词请求 [${kind}, ${src}->${tgt}]: "${query.slice(0, 42)}"`);
        }
        sendJson(res, 200, buildCacheResponse(status, payload));
        return;
      }

      sendJson(res, 200, { ok: false, error: '未能解析查词结果，请稍后重试' });
    }).catch((err) => {
      logger('查词翻译接口异常:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  function handlePhotoAnalyze(req, res) {
    readJsonBody(req, 16 * 1024 * 1024).then(async (parsed) => {
      const imageDataUrl = String(parsed.imageDataUrl || '').trim();
      if (!imageDataUrl) {
        sendJson(res, 400, { ok: false, error: '缺少照片图片数据' });
        return;
      }

      const sourceLang = String(parsed.sourceLang || 'en').trim();
      const targetLang = String(parsed.targetLang || 'zh').trim();
      const hash = crypto
        .createHash('sha1')
        .update(`${sourceLang}|${targetLang}|${imageDataUrl.length}|${imageDataUrl.slice(0, 512)}|${imageDataUrl.slice(-512)}`)
        .digest('hex');

      const { value: payload, status } = await photoCache.getOrCompute(
        hash,
        async () => {
          const srcLabel = getLangLabel(sourceLang, '英文');
          const tgtLabel = getLangLabel(targetLang, '中文');

          const prompt = [
            `请仔细识别这张照片中的所有可见文字（含手写体与印刷体），用于“拍照查词（点击任意单词查释义）”和“拍照翻译（按原位覆盖显示${tgtLabel}译文）”。`,
            `翻译方向：${srcLabel} → ${tgtLabel}。`,
            '请按以下规则输出精准的归一化坐标（0~1，x/y 为左上角，w/h 为宽高）：',
            '1) blocks：按自然段落或标题合并输出，每块包含 exact 原文 original、准确自然的译文 translated、覆盖该段落的紧贴包围盒 box、是否标题 isTitle。',
            '2) 如果画面主要是少数几个独立单词（如手写本上的 1~20 个单词），请将每个单词直接放入 words 数组（含精确紧贴该词的 box、uk/us IPA 音标、简明中文释义 brief）；如果是文章/长段落，请务必逐行把图片里的每一视觉行分别放入 lines 数组（精确记录每一行的完整 text 与该行紧贴的 box，不要把两行合并成一行），并在 wordHints 里给出 10~25 个重点英文单词的音标与简明释义。',
            '3) 严格基于照片真实可见内容识别，若照片中没有清晰文字则 blocks/lines/words 返回空数组，绝不捏造不存在的文字！',
            '严格只输出一个合法 JSON 对象（禁止 Markdown 反引号和多余文字）：',
            '{"detectedLang":"en","blocks":[{"id":1,"original":"The Beauty of Slow Living","translated":"慢生活的美好","box":{"x":0.11,"y":0.16,"w":0.28,"h":0.05},"isTitle":true}],"lines":[{"text":"The Beauty of Slow Living","box":{"x":0.11,"y":0.16,"w":0.28,"h":0.05}}],"words":[],"wordHints":[{"word":"beauty","uk":"/ˈbjuːti/","us":"/ˈbjuːti/","brief":"n. 美丽；美好事物"}]}'
          ].join('\n');

          logger(`收到拍照查词/翻译多模态识别请求 [${sourceLang}->${targetLang}]，并行启动 AI Vision 与本地 WinRT OCR...`);
          const ocrPromise = localOcr
            .recognizeDataUrl(imageDataUrl, 9000, logger)
            .catch((err) => ({ ok: false, error: err && err.message, lines: [] }));

          const aiPromise = acpClient
            .ask({
              role: 'photo_translate',
              promptText: prompt,
              conversationKey: `photo_dict_${Date.now()}`,
              model: parsed.model,
              imageDataUrl,
              preserveRaw: true,
              timeoutMs: 42000
            })
            .catch((err) => ({ error: err && err.message }));

          const [result, ocrData] = await Promise.all([aiPromise, ocrPromise]);
          let data = extractCleanJsonObj(result);

          if (!data && ocrData && ocrData.ok && Array.isArray(ocrData.lines) && ocrData.lines.length > 0) {
            const isOfflineErr = Boolean(result && result.error && /未安装|未启动|未连接|ENOENT/i.test(String(result.error)));
            if (isOfflineErr) {
              return { offline: true, error: result.error };
            }
            data = { detectedLang: sourceLang, blocks: [], lines: ocrData.lines, words: [], wordHints: [] };
          }

          if (data && (Array.isArray(data.blocks) || Array.isArray(data.lines) || Array.isArray(data.words))) {
            const fused = fuseOcrAndAiAnalysis(data, ocrData);
            if (localDictClient && typeof localDictClient.lookupWordOrBrief === 'function' && Array.isArray(fused.words) && fused.words.length) {
              const briefMemo = new Map();
              for (const w of fused.words) {
                if (!w || w.brief) continue;
                const cw = String(w.cleanWord || w.text || '').trim();
                if (!cw || !/[A-Za-zÀ-ÖØ-öø-ÿ]/.test(cw)) continue;
                const mk = cw.toLowerCase();
                let localBrief = briefMemo.get(mk);
                if (localBrief === undefined) {
                  localBrief = await localDictClient.lookupWordOrBrief(cw, 'brief');
                  briefMemo.set(mk, localBrief || null);
                }
                if (localBrief && Array.isArray(localBrief.definitions) && localBrief.definitions.length) {
                  w.uk = w.uk || localBrief.ukPhonetic || '';
                  w.us = w.us || localBrief.usPhonetic || '';
                  w.definitions = localBrief.definitions;
                  w.brief = localBrief.definitions
                    .map((d) => `${d.pos ? `${d.pos} ` : ''}${d.meaning || ''}`)
                    .join('；');
                }
              }
            }
            return {
              detectedLang: data.detectedLang || sourceLang,
              sourceLang,
              targetLang,
              blocks: fused.blocks,
              lines: fused.lines,
              words: fused.words,
              ocrTextAngle: fused.ocrTextAngle || 0,
              fullOriginal: fused.blocks.map((b) => b.original).join('\n\n') || fused.lines.map((l) => l.text).join('\n'),
              fullTranslated: fused.blocks.map((b) => b.translated).join('\n\n'),
              elapsedMs: result.elapsedMs || 0
            };
          }

          return null;
        },
        {
          shouldCache: (val) => Boolean(val && !val.offline && (Array.isArray(val.blocks) || Array.isArray(val.lines) || Array.isArray(val.words)))
        }
      );

      if (payload && payload.offline) {
        sendJson(res, 200, { ok: false, offline: true, error: payload.error });
        return;
      }

      if (payload) {
        sendJson(res, 200, buildCacheResponse(status, payload));
        return;
      }

      sendJson(res, 200, { ok: false, error: '未在照片中识别到清晰可翻译的文字，请调整光线后重拍' });
    }).catch((err) => {
      logger('拍照识别接口异常:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  function buildPhotoVisionPrompt(tab) {
    if (tab === 'summary') {
      return [
        '请对这张图片进行「文本总结」分析，严格忠实于图片中的可见信息，适合中小学生与英语学习者快速把握主旨。',
        '严格只输出一个合法 JSON 对象（禁止 Markdown 反引号或多余文字）：',
        '{"tab":"summary","resultTitle":"识别结果概述（一句话说明图中是什么文档/文章/素材）","summary":"信息总结（80~160字完整概括全文主旨与逻辑）","keyPoints":[{"label":"要点短标题","content":"对应核心信息说明"}]}'
      ].join('\n');
    }
    if (tab === 'chart') {
      return [
        '请对这张图片进行「图表解读」分析：若图中包含表格、统计图、流程图、几何图或示意图，请详尽解读数据趋势、维度对比与核心结论；若图中主要是文字/文章页面，请逐层结构化拆解其段落结构、核心论点与页面要素。',
        '严格只输出一个合法 JSON 对象（禁止 Markdown 反引号或多余文字）：',
        '{"tab":"chart","resultTitle":"识别结果概述（一句话说明图中内容与图表/版面形态）","bullets":["条理清晰的第1条解读要点","第2条解读要点","第3条解读要点","第4条解读要点","第5条解读要点"]}'
      ].join('\n');
    }
    if (tab === 'writing') {
      return [
        '请基于这张图片提供「看图写作」教学指导，提炼适合中小学/HKDSE英语写作的立意角度、写作框架、1篇精炼地道的英文参考范文（100~160词）及流畅中文译文，并列出3~5个高分好词好句。',
        '严格只输出一个合法 JSON 对象（禁止 Markdown 反引号或多余文字）：',
        '{"tab":"writing","resultTitle":"写作主题与立意概述","theme":"建议写作题目（中英双语）","outline":["开头引入：...","主体展开：...","结尾升华：..."],"sampleEn":"Natural well-structured English essay paragraph(s).","sampleZh":"对应流畅自然的中文译文。","highlights":[{"en":"useful expression","zh":"中文含义与用法亮点"}]}'
      ].join('\n');
    }
    if (tab === 'vocab') {
      return [
        '请对这张图片执行「拍照学单词」：从图片内容中精选 6~10 个最有学习价值的英语核心词汇（若图为中文或无字场景图，则提取与图中事物/主题高度相关的英语高频词汇），提供准确英/美 IPA 音标、词性、简明中文释义及1句实用例句。',
        '严格只输出一个合法 JSON 对象（禁止 Markdown 反引号或多余文字）：',
        '{"tab":"vocab","resultTitle":"识别结果概述（说明从图中提取了哪些主题的核心学习词汇）","words":[{"word":"focus","uk":"/ˈfəʊkəs/","us":"/ˈfoʊkəs/","pos":"v./n.","meaning":"专注；聚焦；焦点","example":"We can focus on one thing and enjoy the process.","exampleZh":"我们可以专注于一件事并享受过程。"}]}'
      ].join('\n');
    }
    return [
      '请对这张图片进行「智能识图」全面解析，清晰概括图片属于什么学习材料、物体或场景，并详细说明图中的关键信息与学习价值。',
      '严格只输出一个合法 JSON 对象（禁止 Markdown 反引号或多余文字）：',
      '{"tab":"smart","resultTitle":"识别结果概述（一句话准确点明图中是什么）","info":"信息详情（120~240字自然流畅的一段话，准确涵盖核心内容与实用价值）"}'
    ].join('\n');
  }

  function handlePhotoVision(req, res) {
    readJsonBody(req, 16 * 1024 * 1024).then(async (parsed) => {
      const imageDataUrl = String(parsed.imageDataUrl || '').trim();
      if (!imageDataUrl) {
        sendJson(res, 400, { ok: false, error: '缺少照片图片数据' });
        return;
      }
      const rawTab = String(parsed.tab || 'smart').trim().toLowerCase();
      const tab = ['smart', 'summary', 'chart', 'writing', 'vocab'].includes(rawTab) ? rawTab : 'smart';
      const hash = crypto
        .createHash('sha1')
        .update(`vision|${tab}|${imageDataUrl.length}|${imageDataUrl.slice(0, 512)}|${imageDataUrl.slice(-512)}`)
        .digest('hex');

      const { value: payload, status } = await visionCache.getOrCompute(
        hash,
        async () => {
          const prompt = buildPhotoVisionPrompt(tab);
          logger(`收到拍照AI识图请求 [tab=${tab}]...`);
          let result = null;
          try {
            result = await acpClient.ask({
              role: 'photo_vision',
              promptText: prompt,
              conversationKey: `photo_vision_${tab}_${Date.now()}`,
              model: parsed.model,
              imageDataUrl,
              preserveRaw: true,
              timeoutMs: 42000
            });
          } catch (err) {
            const msg = String((err && err.message) || err || '');
            if (/未安装|未启动|未连接|ENOENT/i.test(msg)) {
              return { offline: true, error: msg };
            }
            throw err;
          }

          const data = extractCleanJsonObj(result);
          if (data && typeof data === 'object') {
            return {
              ...data,
              tab,
              elapsedMs: (result && result.elapsedMs) || 0
            };
          }
          return null;
        },
        {
          shouldCache: (val) => Boolean(val && !val.offline && val.tab)
        }
      );

      if (payload && payload.offline) {
        sendJson(res, 200, { ok: false, offline: true, error: payload.error });
        return;
      }
      if (payload) {
        sendJson(res, 200, buildCacheResponse(status, payload));
        return;
      }
      sendJson(res, 200, { ok: false, error: 'AI 识图暂时未能解析该图片，请重试' });
    }).catch((err) => {
      logger('拍照AI识图接口异常:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  async function handleSuggest(req, res) {
    try {
      let query = '';
      let limit = 8;
      if (req.method === 'GET') {
        const u = new URL(req.url || '/api/dict/suggest', 'http://localhost');
        query = String(u.searchParams.get('q') || u.searchParams.get('query') || '').trim();
        limit = Math.min(12, Math.max(1, Number(u.searchParams.get('limit')) || 8));
      } else {
        const parsed = await readJsonBody(req, 64 * 1024);
        query = String(parsed.query || parsed.q || '').trim();
        limit = Math.min(12, Math.max(1, Number(parsed.limit) || 8));
      }

      if (!query || query.length > 48) {
        sendJson(res, 200, { ok: true, items: [], sourceProvider: 'none' });
        return;
      }

      const key = `${query.toLowerCase()}|${limit}`;
      const { value: resData, status } = await suggestCache.getOrCompute(
        key,
        () => onlineClient.suggestWords(query, limit),
        {
          shouldCache: (val) => Boolean(val && Array.isArray(val.items) && val.items.length > 0)
        }
      );

      const onlineItems = resData && Array.isArray(resData.items) ? resData.items : [];
      if (onlineItems.length >= limit || !localDictClient || typeof localDictClient.suggestWords !== 'function') {
        sendJson(res, 200, buildCacheResponse(status, resData || { items: [], sourceProvider: 'none' }));
        return;
      }

      const localRes = await localDictClient.suggestWords(query, limit, logger);
      const localItems = localRes && Array.isArray(localRes.items) ? localRes.items : [];
      if (!localItems.length) {
        sendJson(res, 200, buildCacheResponse(status, resData || { items: [], sourceProvider: 'none' }));
        return;
      }

      const merged = onlineItems.slice();
      const seen = new Set(merged.map((it) => String(it.word || '').toLowerCase()));
      for (const it of localItems) {
        const w = String((it && it.word) || '').trim();
        if (!w || seen.has(w.toLowerCase())) continue;
        seen.add(w.toLowerCase());
        merged.push(it);
        if (merged.length >= limit) break;
      }

      sendJson(res, 200, {
        ok: true,
        items: merged.slice(0, limit),
        sourceProvider: onlineItems.length ? (resData.sourceProvider || 'youdao') : 'local-dict'
      });
    } catch (err) {
      logger('查词联想接口异常:', err.message);
      sendJson(res, 200, { ok: false, items: [], error: err.message });
    }
  }

  async function flushCache() {
    await Promise.all([lookupCache.flush(), suggestCache.flush()]);
  }

  function flushCacheSync() {
    lookupCache.flushSync();
    suggestCache.flushSync();
  }

  function getCacheStats() {
    return {
      lookup: lookupCache.getStats(),
      suggest: suggestCache.getStats(),
      photo: photoCache.getStats(),
      vision: visionCache.getStats()
    };
  }

  return {
    handleLookup,
    handleSuggest,
    handlePhotoAnalyze,
    handlePhotoVision,
    flushCache,
    flushCacheSync,
    getCacheStats
  };
}

module.exports = { createDictController };
