/**
 * 威学100 拍照翻译模块 — 拍照历史记录日期归类与持久化存储 (前端/拍照翻译/数据/拍照翻译历史存储.js)
 * 对齐中英文写作批改记录数据结构与日期分组规范（今天 / 昨天 / 近7天 / 更早）
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'weixue_photo_translate_history_v1';
  const MAX_ITEMS = 20;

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

  function normalizeItem(item) {
    const cat = classifyDateCategory(item && item.date, item && item.dateGroup);
    const validModes = ['translate', 'vision', 'word'];
    const mode = validModes.includes(item && item.mode) ? item.mode : 'translate';
    return {
      ...item,
      mode,
      sourceLang: (item && item.sourceLang) || 'en',
      targetLang: (item && item.targetLang) || 'zh',
      date: cat.date,
      dateKey: cat.dateKey,
      dateGroup: cat.dateGroup,
      time: String((item && item.time) || '12:00')
    };
  }

  function buildDefaultHistory() {
    const today = offsetLocalDateStr(0);
    const yesterday = offsetLocalDateStr(1);
    const threeDaysAgo = offsetLocalDateStr(3);
    const nineDaysAgo = offsetLocalDateStr(9);
    const now = Date.now();

    return [
      {
        id: 'pt_hist_slow_today',
        date: today,
        time: '16:42',
        createdAt: now - 1000 * 60 * 20,
        mode: 'translate',
        sourceLang: 'en',
        targetLang: 'zh',
        title: 'The Beauty of Slow Living',
        detailMeta: '英译中 · 共 1 页 · 5 段全文译文',
        pageCount: 1,
        sampleIds: ['sample_slow_living']
      },
      {
        id: 'pt_hist_vision_today',
        date: today,
        time: '14:15',
        createdAt: now - 1000 * 60 * 140,
        mode: 'vision',
        sourceLang: 'en',
        targetLang: 'zh',
        title: 'Weekly Reading & Focus Report',
        detailMeta: 'AI识图 · 图表解读 / 文本总结',
        pageCount: 1,
        sampleIds: ['sample_chart_study']
      },
      {
        id: 'pt_hist_word_yesterday',
        date: yesterday,
        time: '20:18',
        createdAt: now - 86400000,
        mode: 'word',
        sourceLang: 'en',
        targetLang: 'zh',
        title: 'The Power of Deep Focus',
        detailMeta: '拍照取词 · 点选查词与音标朗读',
        pageCount: 1,
        sampleIds: ['sample_deep_focus']
      },
      {
        id: 'pt_hist_multi_week',
        date: threeDaysAgo,
        time: '17:05',
        createdAt: now - 3 * 86400000,
        mode: 'translate',
        sourceLang: 'en',
        targetLang: 'zh',
        title: '英文阅读双页精译',
        detailMeta: '英译中 · 共 2 页 · 9 段译文',
        pageCount: 2,
        sampleIds: ['sample_slow_living', 'sample_deep_focus']
      },
      {
        id: 'pt_hist_zh_earlier',
        date: nineDaysAgo,
        time: '09:30',
        createdAt: now - 9 * 86400000,
        mode: 'translate',
        sourceLang: 'zh',
        targetLang: 'en',
        title: '清晨的图书馆',
        detailMeta: '中译英 · 共 1 页 · 4 段双语对照',
        pageCount: 1,
        sampleIds: ['sample_zh_essay']
      }
    ].map(normalizeItem);
  }

  function sortList(list) {
    return (list || []).slice().sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      if (a.time !== b.time) return a.time < b.time ? 1 : -1;
      return (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);
    });
  }

  function persistSafe(list) {
    const trimmed = (list || []).slice(0, MAX_ITEMS);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      return;
    } catch (e) {}

    const copy = trimmed.map((it) => ({ ...it }));
    for (let i = copy.length - 1; i >= 1; i--) {
      if (copy[i].pages) {
        delete copy[i].pages;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(copy));
          return;
        } catch (e) {}
      }
    }
    while (copy.length > 1) {
      copy.pop();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(copy));
        return;
      } catch (e) {}
    }
  }

  function loadHistory() {
    let items = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          items = parsed.map(normalizeItem);
        }
      }
    } catch (e) {}
    if (items === null) {
      items = buildDefaultHistory();
      persistSafe(items);
    }
    return sortList(items);
  }

  function saveHistoryItem(item) {
    const now = new Date();
    const normalized = normalizeItem({
      date: formatLocalDateStr(now),
      time: now.toTimeString().slice(0, 5),
      createdAt: Date.now(),
      ...item
    });
    const list = loadHistory().filter((x) => x.id !== normalized.id);
    list.unshift(normalized);
    persistSafe(list);
    return sortList(list);
  }

  function deleteHistoryItem(id) {
    const list = loadHistory().filter((x) => x.id !== id);
    persistSafe(list);
    return sortList(list);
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

  global.PhotoTranslateHistoryStore = {
    loadHistory,
    saveHistoryItem,
    deleteHistoryItem,
    makeThumbDataUrl
  };
})(window);
