'use strict';

const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const { PersistentBoundedCache } = require('../服务/查词缓存服务');
const { createDictController } = require('../控制器/查词翻译控制器');
const { createHealthAndChatController } = require('../控制器/健康与对话控制器');

const tempDirs = [];

function createTempDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'weixue-dict-cache-'));
  tempDirs.push(dir);
  return dir;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function requestJson(baseUrl, method, reqPath, body) {
  return new Promise((resolve, reject) => {
    const url = new URL(reqPath, baseUrl);
    const payload = body !== undefined ? JSON.stringify(body) : null;
    const req = http.request(
      url,
      {
        method,
        headers: payload
          ? {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(payload)
            }
          : {}
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8');
          resolve({
            status: res.statusCode,
            body: raw ? JSON.parse(raw) : null
          });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function startControllerServer(controller) {
  const server = http.createServer((req, res) => {
    const pathname = (req.url || '/').split('?')[0];
    if (req.method === 'POST' && pathname === '/api/dict/lookup') {
      controller.handleLookup(req, res);
      return;
    }
    if ((req.method === 'GET' || req.method === 'POST') && pathname === '/api/dict/suggest') {
      controller.handleSuggest(req, res);
      return;
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  return {
    server,
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise((resolve) => server.close(resolve))
  };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('PersistentBoundedCache', () => {
  it('persists entries across restarts and cleans temp files', async () => {
    const dir = createTempDir();
    const cacheFile = path.join(dir, 'lookup.json');

    const cache1 = new PersistentBoundedCache({
      filePath: cacheFile,
      maxEntries: 10,
      writeDelayMs: 10
    });
    cache1.set('word|en|zh|apple', { word: 'apple', meaning: '苹果' });
    cache1.set('word|en|zh|banana', { word: 'banana', meaning: '香蕉' });
    await cache1.flush();

    const files = fs.readdirSync(dir);
    assert.deepEqual(files, ['lookup.json']);

    const cache2 = new PersistentBoundedCache({
      filePath: cacheFile,
      maxEntries: 10
    });
    assert.equal(cache2.stats.loadedFromDisk, 2);
    assert.deepEqual(cache2.get('word|en|zh|apple'), { word: 'apple', meaning: '苹果' });
    assert.deepEqual(cache2.get('word|en|zh|banana'), { word: 'banana', meaning: '香蕉' });
  });

  it('enforces LRU eviction on memory and disk', async () => {
    const dir = createTempDir();
    const cacheFile = path.join(dir, 'lru.json');

    const cache1 = new PersistentBoundedCache({
      filePath: cacheFile,
      maxEntries: 3,
      writeDelayMs: 5
    });
    cache1.set('k1', 1);
    cache1.set('k2', 2);
    cache1.set('k3', 3);
    // 访问 k1 使其成为最近使用，随后插入 k4 应淘汰 k2
    assert.equal(cache1.get('k1'), 1);
    cache1.set('k4', 4);
    await cache1.flush();

    const cache2 = new PersistentBoundedCache({
      filePath: cacheFile,
      maxEntries: 3
    });
    assert.equal(cache2.get('k2'), undefined);
    assert.equal(cache2.get('k1'), 1);
    assert.equal(cache2.get('k3'), 3);
    assert.equal(cache2.get('k4'), 4);
  });

  it('expires entries past TTL and drops expired items on reload', async () => {
    const dir = createTempDir();
    const cacheFile = path.join(dir, 'ttl.json');

    const cache1 = new PersistentBoundedCache({
      filePath: cacheFile,
      maxEntries: 10,
      ttlMs: 40,
      writeDelayMs: 5
    });
    cache1.set('short', { ok: true });
    assert.deepEqual(cache1.get('short'), { ok: true });
    await cache1.flush();

    await sleep(65);
    assert.equal(cache1.get('short'), undefined);

    const cache2 = new PersistentBoundedCache({
      filePath: cacheFile,
      maxEntries: 10,
      ttlMs: 40
    });
    assert.equal(cache2.get('short'), undefined);
  });

  it('recovers gracefully from corrupt JSON cache files', () => {
    const dir = createTempDir();
    const cacheFile = path.join(dir, 'corrupt.json');
    fs.writeFileSync(cacheFile, '{not valid json', 'utf8');

    const cache = new PersistentBoundedCache({ filePath: cacheFile });
    assert.equal(cache.size, 0);
    cache.set('ok', { word: 'ok' });
    cache.flushSync();

    const reloaded = new PersistentBoundedCache({ filePath: cacheFile });
    assert.deepEqual(reloaded.get('ok'), { word: 'ok' });
  });

  it('coalesces concurrent in-flight compute calls and allows retry after error', async () => {
    const dir = createTempDir();
    const cache = new PersistentBoundedCache({
      filePath: path.join(dir, 'inflight.json'),
      writeDelayMs: 5
    });

    let execCount = 0;
    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        cache.getOrCompute('same-key', async () => {
          execCount += 1;
          await sleep(30);
          return { word: 'resilient' };
        })
      )
    );

    assert.equal(execCount, 1);
    assert.equal(results.filter((r) => r.status === 'live').length, 1);
    assert.equal(results.filter((r) => r.status === 'coalesced').length, 4);
    for (const r of results) {
      assert.deepEqual(r.value, { word: 'resilient' });
    }

    // 下一次调用走缓存
    const hit = await cache.getOrCompute('same-key', async () => {
      execCount += 1;
      return { word: 'should-not-run' };
    });
    assert.equal(hit.status, 'cache');
    assert.equal(execCount, 1);

    // 失败调用不应缓存，且应清理 inFlight 允许后续重试
    let failCount = 0;
    await assert.rejects(
      Promise.all([
        cache.getOrCompute('err-key', async () => {
          failCount += 1;
          await sleep(15);
          throw new Error('upstream down');
        }),
        cache.getOrCompute('err-key', async () => {
          failCount += 1;
          return { ok: true };
        })
      ]),
      /upstream down/
    );
    assert.equal(failCount, 1);

    const recovered = await cache.getOrCompute('err-key', async () => ({ recovered: true }));
    assert.equal(recovered.status, 'live');
    assert.deepEqual(recovered.value, { recovered: true });
    await cache.flush();
  });
});

describe('查词翻译控制器 disk cache & coalescing integration', () => {
  it('persists word lookups across controller restarts and derives brief from cached word', async () => {
    const dir = createTempDir();
    let onlineCalls = 0;
    const onlineClient1 = {
      async lookupWordOrBrief(query, kind) {
        onlineCalls += 1;
        return {
          kind,
          word: 'resilient',
          ukPhonetic: '/rɪˈzɪliənt/',
          usPhonetic: '/rɪˈzɪliənt/',
          definitions: [{ pos: 'adj.', meaning: '有弹性的；能迅速恢复的' }],
          examTags: ['高中', 'HKDSE'],
          examples: [],
          phrases: [],
          synonyms: [],
          enDefinitions: [],
          etymology: '',
          sourceProvider: 'youdao',
          elapsedMs: 12
        };
      },
      async suggestWords() {
        return { items: [], sourceProvider: 'none' };
      },
      async queryYoudaoZh() {
        return null;
      }
    };

    const controller1 = createDictController({
      acpClient: { async ask() { throw new Error('unexpected AI call'); } },
      localDictClient: null,
      onlineClient: onlineClient1,
      cacheDir: dir,
      writeDelayMs: 10,
      log: () => {}
    });
    const srv1 = await startControllerServer(controller1);

    try {
      const r1 = await requestJson(srv1.baseUrl, 'POST', '/api/dict/lookup', {
        query: 'resilient',
        mode: 'word'
      });
      assert.equal(r1.status, 200);
      assert.equal(r1.body.ok, true);
      assert.equal(r1.body.word, 'resilient');
      assert.equal(r1.body.cached, undefined);
      assert.equal(onlineCalls, 1);

      // 大小写和多余空格变化仍命中缓存
      const r2 = await requestJson(srv1.baseUrl, 'POST', '/api/dict/lookup', {
        query: '  Resilient ',
        mode: 'word'
      });
      assert.equal(r2.status, 200);
      assert.equal(r2.body.cached, true);
      assert.equal(onlineCalls, 1);

      await controller1.flushCache();
    } finally {
      await srv1.close();
    }

    // 模拟服务重启：新控制器实例读取同一 cacheDir
    let onlineCallsAfterRestart = 0;
    const controller2 = createDictController({
      acpClient: { async ask() { throw new Error('unexpected AI call'); } },
      localDictClient: null,
      onlineClient: {
        async lookupWordOrBrief() {
          onlineCallsAfterRestart += 1;
          return null;
        },
        async suggestWords() {
          return { items: [], sourceProvider: 'none' };
        },
        async queryYoudaoZh() {
          return null;
        }
      },
      cacheDir: dir,
      writeDelayMs: 10,
      log: () => {}
    });
    const srv2 = await startControllerServer(controller2);

    try {
      const r3 = await requestJson(srv2.baseUrl, 'POST', '/api/dict/lookup', {
        query: 'resilient',
        mode: 'word'
      });
      assert.equal(r3.status, 200);
      assert.equal(r3.body.ok, true);
      assert.equal(r3.body.cached, true);
      assert.equal(r3.body.word, 'resilient');
      assert.equal(onlineCallsAfterRestart, 0);

      // 请求 brief 时直接从已缓存的 word 派生，不触发外网请求
      const rBrief = await requestJson(srv2.baseUrl, 'POST', '/api/dict/lookup', {
        query: 'resilient',
        mode: 'brief'
      });
      assert.equal(rBrief.status, 200);
      assert.equal(rBrief.body.ok, true);
      assert.equal(rBrief.body.cached, true);
      assert.equal(rBrief.body.kind, 'brief');
      assert.equal(rBrief.body.ukPhonetic, '/rɪˈzɪliənt/');
      assert.equal(onlineCallsAfterRestart, 0);
      await controller2.flushCache();
    } finally {
      await srv2.close();
    }
  });

  it('coalesces concurrent duplicate lookup and suggest requests', async () => {
    const dir = createTempDir();
    let lookupCalls = 0;
    let suggestCalls = 0;

    const controller = createDictController({
      acpClient: { async ask() { throw new Error('unexpected AI call'); } },
      localDictClient: null,
      onlineClient: {
        async lookupWordOrBrief(query, kind) {
          lookupCalls += 1;
          await sleep(40);
          return {
            kind,
            word: query.toLowerCase(),
            ukPhonetic: '/ɪˈfemərəl/',
            usPhonetic: '/ɪˈfemərəl/',
            definitions: [{ pos: 'adj.', meaning: '短暂的' }],
            examTags: ['CET6'],
            examples: [],
            phrases: [],
            synonyms: [],
            enDefinitions: [],
            etymology: '',
            sourceProvider: 'youdao',
            elapsedMs: 40
          };
        },
        async suggestWords(prefix) {
          suggestCalls += 1;
          await sleep(30);
          if (prefix === 'empty') {
            return { items: [], sourceProvider: 'none' };
          }
          return {
            sourceProvider: 'youdao',
            items: [{ word: 'apple', brief: 'n. 苹果', sourceProvider: 'youdao' }]
          };
        },
        async queryYoudaoZh() {
          return null;
        }
      },
      cacheDir: dir,
      writeDelayMs: 10,
      log: () => {}
    });

    const srv = await startControllerServer(controller);
    try {
      const concurrentLookups = await Promise.all([
        requestJson(srv.baseUrl, 'POST', '/api/dict/lookup', { query: 'ephemeral', mode: 'word' }),
        requestJson(srv.baseUrl, 'POST', '/api/dict/lookup', { query: 'Ephemeral', mode: 'word' }),
        requestJson(srv.baseUrl, 'POST', '/api/dict/lookup', { query: 'ephemeral', mode: 'word' }),
        requestJson(srv.baseUrl, 'POST', '/api/dict/lookup', { query: 'ephemeral', mode: 'word' })
      ]);

      assert.equal(lookupCalls, 1);
      assert.equal(concurrentLookups.filter((r) => r.body.coalesced === true).length, 3);
      for (const res of concurrentLookups) {
        assert.equal(res.status, 200);
        assert.equal(res.body.ok, true);
        assert.equal(res.body.word, 'ephemeral');
      }

      const concurrentSuggests = await Promise.all([
        requestJson(srv.baseUrl, 'GET', '/api/dict/suggest?q=app&limit=8'),
        requestJson(srv.baseUrl, 'GET', '/api/dict/suggest?q=APP&limit=8'),
        requestJson(srv.baseUrl, 'GET', '/api/dict/suggest?q=app&limit=8')
      ]);
      assert.equal(suggestCalls, 1);
      assert.equal(concurrentSuggests.filter((r) => r.body.coalesced === true).length, 2);

      // 空联想结果不落盘缓存，后续请求仍可重新触发上游查询
      const empty1 = await requestJson(srv.baseUrl, 'GET', '/api/dict/suggest?q=empty&limit=8');
      const empty2 = await requestJson(srv.baseUrl, 'GET', '/api/dict/suggest?q=empty&limit=8');
      assert.equal(empty1.body.items.length, 0);
      assert.equal(empty2.body.items.length, 0);
      assert.equal(suggestCalls, 3);

      const stats = controller.getCacheStats();
      assert.equal(stats.lookup.coalesced, 3);
      assert.equal(stats.suggest.coalesced, 2);

      await controller.flushCache();
    } finally {
      await srv.close();
    }
  });

  it('falls back to queryYoudaoZh on short Chinese lookup when AI throws and caches result', async () => {
    const dir = createTempDir();
    let zhFallbackCalls = 0;

    const controller = createDictController({
      acpClient: {
        async ask() {
          throw new Error('ACP offline');
        }
      },
      localDictClient: null,
      onlineClient: {
        async lookupWordOrBrief() {
          return null;
        },
        async suggestWords() {
          return { items: [], sourceProvider: 'none' };
        },
        async queryYoudaoZh(query) {
          zhFallbackCalls += 1;
          return {
            kind: 'translation',
            sourceText: query,
            translatedText: 'apple',
            sourceLang: 'zh',
            targetLang: 'en',
            keywords: [],
            candidates: [{ word: 'apple', ukPhonetic: '', usPhonetic: '', pos: 'n.', meaning: '苹果' }],
            sourceProvider: 'youdao'
          };
        }
      },
      cacheDir: dir,
      writeDelayMs: 10,
      log: () => {}
    });

    const srv = await startControllerServer(controller);
    try {
      const r1 = await requestJson(srv.baseUrl, 'POST', '/api/dict/lookup', {
        query: '苹果',
        mode: 'translate'
      });
      assert.equal(r1.status, 200);
      assert.equal(r1.body.ok, true);
      assert.equal(r1.body.translatedText, 'apple');
      assert.equal(zhFallbackCalls, 1);

      const r2 = await requestJson(srv.baseUrl, 'POST', '/api/dict/lookup', {
        query: '苹果',
        mode: 'translate'
      });
      assert.equal(r2.status, 200);
      assert.equal(r2.body.cached, true);
      assert.equal(zhFallbackCalls, 1);

      // 健康检查能读到 dictCacheStats
      const healthController = createHealthAndChatController({
        acpClient: { state: 'ready', lastError: '', stats: {} },
        isTtsAvailable: () => true,
        getDictCacheStats: controller.getCacheStats
      });
      let healthPayload = null;
      healthController.handleHealth(
        {},
        {
          writableEnded: false,
          writeHead() {},
          end(str) {
            healthPayload = JSON.parse(str);
          }
        }
      );
      assert.equal(healthPayload.status, 'ok');
      assert.equal(healthPayload.dictCacheStats.lookup.size, 1);
      assert.equal(healthPayload.dictCacheStats.lookup.hits, 1);

      await controller.flushCache();
    } finally {
      await srv.close();
    }
  });
});

describe('有道优先查词与本地词库/百度兜底集成测试', () => {
  it('prioritizes Youdao first and falls back to 前端/查词/词库 then Baidu', async () => {
    const dir = createTempDir();
    const callOrder = [];

    const controller = createDictController({
      acpClient: { async ask() { throw new Error('unexpected AI call'); } },
      onlineClient: {
        async queryYoudaoWord(query, kind) {
          callOrder.push(`youdao:${query}:${kind}`);
          if (query.toLowerCase() === 'cancel') {
            return {
              kind,
              word: 'cancel',
              ukPhonetic: '/ˈkænsl/',
              usPhonetic: '/ˈkænsl/',
              definitions: [{ pos: 'v.', meaning: '取消（有道权威释义）' }],
              examTags: ['初中', '高中', 'CET4'],
              examples: [],
              phrases: [],
              synonyms: [],
              enDefinitions: [],
              etymology: '',
              sourceProvider: 'youdao',
              elapsedMs: 10
            };
          }
          return null;
        },
        async queryBaiduWord(query, kind) {
          callOrder.push(`baidu:${query}:${kind}`);
          if (query.toLowerCase() === 'algorithm') {
            return {
              kind,
              word: 'algorithm',
              ukPhonetic: '',
              usPhonetic: '',
              definitions: [{ pos: 'n.', meaning: '算法' }],
              examTags: [],
              examples: [],
              phrases: [],
              synonyms: [],
              enDefinitions: [],
              etymology: '',
              sourceProvider: 'baidu',
              elapsedMs: 9
            };
          }
          return null;
        },
        async lookupWordOrBrief() {
          throw new Error('should use queryYoudaoWord/queryBaiduWord when available');
        },
        async suggestWords(prefix) {
          callOrder.push(`suggest_online:${prefix}`);
          if (prefix === 'offlineprefix') {
            return { items: [], sourceProvider: 'none' };
          }
          if (prefix === 'ap') {
            return {
              sourceProvider: 'youdao',
              items: Array.from({ length: 8 }, (_, idx) => ({
                word: `ap_youdao_${idx}`,
                brief: 'n. 有道联想词',
                sourceProvider: 'youdao'
              }))
            };
          }
          return { items: [], sourceProvider: 'none' };
        },
        async queryYoudaoZh() {
          return null;
        }
      },
      cacheDir: dir,
      writeDelayMs: 10,
      log: () => {}
    });

    const srv = await startControllerServer(controller);
    try {
      // 1. 优先调取有道：cancel 同时存在于有道与本地词库时，必须优先返回有道
      const rCancel = await requestJson(srv.baseUrl, 'POST', '/api/dict/lookup', {
        query: 'cancel',
        mode: 'word'
      });
      assert.equal(rCancel.status, 200);
      assert.equal(rCancel.body.ok, true);
      assert.equal(rCancel.body.sourceProvider, 'youdao');
      assert.ok(rCancel.body.definitions[0].meaning.includes('有道'));
      assert.deepEqual(callOrder.slice(0, 1), ['youdao:cancel:word']);

      // 2. 有道未命中（或离线）时，回退读取 前端/查词/词库（pharmacy），且不写入百度/跳过百度
      const rPharmacy = await requestJson(srv.baseUrl, 'POST', '/api/dict/lookup', {
        query: 'pharmacy',
        mode: 'word'
      });
      assert.equal(rPharmacy.status, 200);
      assert.equal(rPharmacy.body.ok, true);
      assert.equal(rPharmacy.body.sourceProvider, 'local-dict');
      assert.ok(rPharmacy.body.definitions.some((d) => d.meaning.includes('药')));
      assert.ok(!callOrder.includes('baidu:pharmacy:word'));

      // 3. 有道与本地词库均未命中时（algorithm），降级百度词库
      const rAlgo = await requestJson(srv.baseUrl, 'POST', '/api/dict/lookup', {
        query: 'algorithm',
        mode: 'word'
      });
      assert.equal(rAlgo.status, 200);
      assert.equal(rAlgo.body.ok, true);
      assert.equal(rAlgo.body.sourceProvider, 'baidu');
      assert.ok(callOrder.includes('youdao:algorithm:word'));
      assert.ok(callOrder.includes('baidu:algorithm:word'));

      // 4. 输入联想：ap 优先走有道；线上空结果（phar / 离线）时回退本地词库
      const sugYoudao = await requestJson(srv.baseUrl, 'GET', '/api/dict/suggest?q=ap&limit=8');
      assert.equal(sugYoudao.status, 200);
      assert.equal(sugYoudao.body.sourceProvider, 'youdao');
      assert.equal(sugYoudao.body.items[0].word, 'ap_youdao_0');

      const sugLocalFallback = await requestJson(srv.baseUrl, 'GET', '/api/dict/suggest?q=phar&limit=8');
      assert.equal(sugLocalFallback.status, 200);
      assert.equal(sugLocalFallback.body.sourceProvider, 'local-dict');
      assert.ok(sugLocalFallback.body.items.some((it) => it.word === 'pharmacy'));

      await controller.flushCache();
    } finally {
      await srv.close();
    }
  });
});
