/**
 * 威学100 查词模块 — 拍照查词/翻译历史记录日期归类与持久化存储 (前端/查词/数据/拍照历史存储.js)
 * 对齐作文批改记录的数据结构与日期分组规则（今天 / 昨天 / 近7天 / 更早）
 */
(function (global) {
  'use strict';

  const STORAGE_PHOTO_HISTORY_KEY = 'weixue_dict_photo_history_v1';
  const MAX_PHOTO_HISTORY = 16;

  function formatLocalDateStr(d) {
    const dt = d instanceof Date ? d : new Date(d || Date.now());
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function offsetLocalDateStr(daysAgo) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - Number(daysAgo || 0));
    return formatLocalDateStr(d);
  }

  function parseDateOnlyMs(dateStr) {
    const m = String(dateStr || '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) return NaN;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
  }

  function classifyDateCategory(dateStr, fallbackGroup) {
    const todayStr = formatLocalDateStr(new Date());
    let normDate = String(dateStr || '').trim();
    if (!/^\d{4}-\d{1,2}-\d{1,2}$/.test(normDate)) {
      if (fallbackGroup === '昨天') normDate = offsetLocalDateStr(1);
      else if (fallbackGroup === '近7天') normDate = offsetLocalDateStr(3);
      else if (fallbackGroup === '更早') normDate = offsetLocalDateStr(9);
      else normDate = todayStr;
    }
    const todayMs = parseDateOnlyMs(todayStr);
    const targetMs = parseDateOnlyMs(normDate);
    const diffDays = Number.isFinite(targetMs) ? Math.round((todayMs - targetMs) / 86400000) : 0;
    if (diffDays <= 0) return { date: normDate, dateKey: 'today', dateGroup: '今天' };
    if (diffDays === 1) return { date: normDate, dateKey: 'yesterday', dateGroup: '昨天' };
    if (diffDays <= 6) return { date: normDate, dateKey: 'week', dateGroup: '近7天' };
    return { date: normDate, dateKey: 'earlier', dateGroup: '更早' };
  }

  function normalizeHistoryItem(item) {
    const cat = classifyDateCategory(item && item.date, item && item.dateGroup);
    return {
      ...item,
      targetMode: item && item.targetMode === 'translate' ? 'translate' : 'word',
      date: cat.date,
      dateKey: cat.dateKey,
      dateGroup: cat.dateGroup,
      time: String((item && item.time) || '12:00')
    };
  }

  function buildDefaultHistory() {
    const today = offsetLocalDateStr(0);
    const yesterday = offsetLocalDateStr(1);
    const fourDaysAgo = offsetLocalDateStr(4);
    const nineDaysAgo = offsetLocalDateStr(9);
    const now = Date.now();

    return [
      {
        id: 'dict_photo_hist_notebook_today',
        date: today,
        time: '14:35',
        createdAt: now - 1000 * 60 * 30,
        targetMode: 'word',
        title: '手写单词本',
        detailMeta: '共 1 页 · 识别 3 个词汇',
        pageCount: 1,
        sampleIds: ['sample_notebook']
      },
      {
        id: 'dict_photo_hist_article1_today',
        date: today,
        time: '11:20',
        createdAt: now - 1000 * 60 * 180,
        targetMode: 'translate',
        title: 'The Beauty of Slow Living',
        detailMeta: '共 1 页 · 5 段全文译文',
        pageCount: 1,
        sampleIds: ['sample_article_1']
      },
      {
        id: 'dict_photo_hist_article2_yesterday',
        date: yesterday,
        time: '19:40',
        createdAt: now - 86400000,
        targetMode: 'translate',
        title: 'The Power of Deep Focus',
        detailMeta: '共 1 页 · 4 段全文译文',
        pageCount: 1,
        sampleIds: ['sample_article_2']
      },
      {
        id: 'dict_photo_hist_multi_week',
        date: fourDaysAgo,
        time: '16:15',
        createdAt: now - 4 * 86400000,
        targetMode: 'translate',
        title: '英文阅读双页精译',
        detailMeta: '共 2 页 · 9 段全文译文',
        pageCount: 2,
        sampleIds: ['sample_article_1', 'sample_article_2']
      },
      {
        id: 'dict_photo_hist_notebook_earlier',
        date: nineDaysAgo,
        time: '20:05',
        createdAt: now - 9 * 86400000,
        targetMode: 'word',
        title: '生词笔记点词复习',
        detailMeta: '共 1 页 · 识别 3 个词汇',
        pageCount: 1,
        sampleIds: ['sample_notebook']
      }
    ].map(normalizeHistoryItem);
  }

  function sortHistoryList(list) {
    return (list || []).slice().sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      if (a.time !== b.time) return a.time < b.time ? 1 : -1;
      return (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);
    });
  }

  function loadHistory() {
    let items = null;
    try {
      const raw = localStorage.getItem(STORAGE_PHOTO_HISTORY_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          items = parsed.map(normalizeHistoryItem);
        }
      }
    } catch (e) {}
    if (items === null) {
      items = buildDefaultHistory();
      persistSafe(items);
    }
    return sortHistoryList(items);
  }

  function persistSafe(list) {
    const trimmed = (list || []).slice(0, MAX_PHOTO_HISTORY);
    try {
      localStorage.setItem(STORAGE_PHOTO_HISTORY_KEY, JSON.stringify(trimmed));
      return;
    } catch (e) {}

    // 若携带大图触发配额限制，从最旧记录开始逐步剥离大图载荷或缩减条数
    const copy = trimmed.map((it) => ({ ...it }));
    for (let i = copy.length - 1; i >= 1; i--) {
      if (copy[i].pages) {
        delete copy[i].pages;
        try {
          localStorage.setItem(STORAGE_PHOTO_HISTORY_KEY, JSON.stringify(copy));
          return;
        } catch (e) {}
      }
    }
    while (copy.length > 1) {
      copy.pop();
      try {
        localStorage.setItem(STORAGE_PHOTO_HISTORY_KEY, JSON.stringify(copy));
        return;
      } catch (e) {}
    }
  }

  function saveHistoryItem(item) {
    const now = new Date();
    const normalized = normalizeHistoryItem({
      date: formatLocalDateStr(now),
      time: now.toTimeString().slice(0, 5),
      createdAt: Date.now(),
      ...item
    });
    const list = loadHistory().filter((x) => x.id !== normalized.id);
    list.unshift(normalized);
    persistSafe(list);
    return sortHistoryList(list);
  }

  function makeThumbDataUrl(srcDataUrl, maxW = 240) {
    return new Promise((resolve) => {
      if (!srcDataUrl) return resolve('');
      const img = new Image();
      img.onload = () => {
        const w0 = img.naturalWidth || maxW;
        const h0 = img.naturalHeight || maxW;
        const scale = Math.min(1, maxW / Math.max(1, w0));
        const w = Math.max(40, Math.round(w0 * scale));
        const h = Math.max(40, Math.round(h0 * scale));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => resolve(srcDataUrl);
      img.src = srcDataUrl;
    });
  }

  global.DictPhotoHistoryStore = {
    formatLocalDateStr,
    classifyDateCategory,
    loadHistory,
    saveHistoryItem,
    makeThumbDataUrl
  };
})(window);
