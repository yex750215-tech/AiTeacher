'use strict';

/**
 * 威学100 单词本模块 — 后端控制器 (后端/控制器/单词本控制器.js)
 * 提供词书分类树、词书列表、词书单词列表、单词详情四个接口
 */

const { log, sendJson } = require('../中间件/跨域与响应工具');
const vocabClient = require('../服务/单词本接口客户端');
const onlineClient = require('../服务/在线词库客户端');
const localDictClient = require('../服务/本地词库服务');

function mergeWordDetailEnrichment(base, extra) {
  if (!extra) return base;
  return {
    ...base,
    summary: base.summary || extra.summary || '',
    ukPhonetic: base.ukPhonetic || extra.ukPhonetic || '',
    usPhonetic: base.usPhonetic || extra.usPhonetic || '',
    definitions: base.definitions && base.definitions.length ? base.definitions : (extra.definitions || []),
    examTags: base.examTags && base.examTags.length ? base.examTags : (extra.examTags || []),
    forms: base.forms && base.forms.length ? base.forms : (extra.forms || []),
    examples: base.examples && base.examples.length ? base.examples : (extra.examples || []),
    phrases: base.phrases && base.phrases.length ? base.phrases : (extra.phrases || []),
    synonyms: base.synonyms && base.synonyms.length ? base.synonyms : (extra.synonyms || []),
    enDefinitions: base.enDefinitions && base.enDefinitions.length ? base.enDefinitions : (extra.enDefinitions || []),
    etymology: base.etymology || extra.etymology || '',
    mnemonic: base.mnemonic || extra.mnemonic || ''
  };
}

function createVocabController(options = {}) {
  const logger = typeof options.log === 'function' ? options.log : log;

  async function handleTags(req, res) {
    try {
      const data = await vocabClient.fetchTagTree();
      sendJson(res, 200, { ok: true, ...data });
    } catch (err) {
      logger('词书分类接口异常:', err.message);
      sendJson(res, 502, { ok: false, error: err.message || '获取词书分类失败' });
    }
  }

  async function handleBooks(req, res) {
    try {
      const u = new URL(req.url || '/api/vocab/books', 'http://localhost');
      const page = Number(u.searchParams.get('page')) || 1;
      const pageSize = Number(u.searchParams.get('page_size') || u.searchParams.get('pageSize')) || 20;
      const tagId = Number(u.searchParams.get('tag_id') || u.searchParams.get('tagId')) || 0;
      const keyword = String(u.searchParams.get('keyword') || '').trim();

      const data = await vocabClient.fetchBookList({ page, pageSize, tagId, keyword });
      sendJson(res, 200, { ok: true, ...data });
    } catch (err) {
      logger('词书列表接口异常:', err.message);
      sendJson(res, 502, { ok: false, error: err.message || '获取词书列表失败' });
    }
  }

  async function handleBookWords(req, res) {
    try {
      const u = new URL(req.url || '/api/vocab/book-words', 'http://localhost');
      const bookId = Number(u.searchParams.get('book_id') || u.searchParams.get('bookId')) || 0;
      const page = Number(u.searchParams.get('page')) || 1;
      const pageSize = Number(u.searchParams.get('page_size') || u.searchParams.get('pageSize')) || 30;
      const keyword = String(u.searchParams.get('keyword') || '').trim();

      if (!bookId) {
        sendJson(res, 400, { ok: false, error: '缺少 book_id 参数' });
        return;
      }

      const data = await vocabClient.fetchBookWords({ bookId, page, pageSize, keyword });
      sendJson(res, 200, { ok: true, ...data });
    } catch (err) {
      logger('词书单词列表接口异常:', err.message);
      sendJson(res, 502, { ok: false, error: err.message || '获取词书单词列表失败' });
    }
  }

  async function handleWordDetail(req, res) {
    try {
      const u = new URL(req.url || '/api/vocab/word-detail', 'http://localhost');
      const id = Number(u.searchParams.get('id')) || 0;
      const wordId = Number(u.searchParams.get('word_id') || u.searchParams.get('wordId') || id) || 0;
      const enrich = u.searchParams.get('enrich') !== '0';

      if (!wordId) {
        sendJson(res, 400, { ok: false, error: '缺少 word_id 参数' });
        return;
      }

      let detail = await vocabClient.fetchWordDetail({ id: id || wordId, wordId });
      if (!detail || !detail.word) {
        sendJson(res, 404, { ok: false, error: '未找到该单词详情' });
        return;
      }

      const needsEnrich =
        enrich &&
        (!detail.examples.length || !detail.phrases.length || !detail.enDefinitions.length);

      if (needsEnrich) {
        try {
          let extra = await onlineClient.queryYoudaoWord(detail.word, 'word', null).catch(() => null);
          if (!extra && localDictClient && typeof localDictClient.lookupWordOrBrief === 'function') {
            extra = await localDictClient.lookupWordOrBrief(detail.word, 'word', null).catch(() => null);
          }
          if (extra) {
            detail = mergeWordDetailEnrichment(detail, extra);
          }
        } catch (e) {}
      }

      sendJson(res, 200, { ok: true, ...detail });
    } catch (err) {
      logger('单词详情接口异常:', err.message);
      sendJson(res, 502, { ok: false, error: err.message || '获取单词详情失败' });
    }
  }

  return {
    handleTags,
    handleBooks,
    handleBookWords,
    handleWordDetail
  };
}

module.exports = { createVocabController };
