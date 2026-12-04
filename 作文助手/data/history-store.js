/**
 * 作文批改记录日期归类与本地持久化存储
 */
(function (global) {
  'use strict';

  const Engine = global.EssayEngine = global.EssayEngine || {};
  const STORAGE_HISTORY_KEY = 'weixue_essay_history_v1';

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
    return [
      {
        id: 'essay_hist_zh_today',
        date: today,
        time: '14:35',
        createdAt: Date.now() - 1000 * 60 * 30,
        subject: 'chinese',
        title: '我的小狗',
        gradeLabel: '中六',
        wordCount: 120,
        scoreGrade: 'C',
        sampleId: 'sample_zh_puppy'
      },
      {
        id: 'essay_hist_en_today',
        date: today,
        time: '11:20',
        createdAt: Date.now() - 1000 * 60 * 180,
        subject: 'english',
        title: 'My Little Puppy',
        gradeLabel: '中六',
        wordCount: 44,
        scoreGrade: 'C',
        sampleId: 'sample_en_puppy'
      },
      {
        id: 'essay_hist_zh_yesterday',
        date: yesterday,
        time: '19:40',
        createdAt: Date.now() - 86400000,
        subject: 'chinese',
        title: '我的小狗（记叙进阶）',
        gradeLabel: '中四',
        wordCount: 120,
        scoreGrade: 'B-',
        sampleId: 'sample_zh_puppy'
      },
      {
        id: 'essay_hist_en_week',
        date: fourDaysAgo,
        time: '16:15',
        createdAt: Date.now() - 4 * 86400000,
        subject: 'english',
        title: 'My Little Puppy (Paper 2)',
        gradeLabel: '中五',
        wordCount: 44,
        scoreGrade: 'B-',
        sampleId: 'sample_en_puppy'
      },
      {
        id: 'essay_hist_zh_earlier',
        date: nineDaysAgo,
        time: '20:05',
        createdAt: Date.now() - 9 * 86400000,
        subject: 'chinese',
        title: '我的小狗（写话练习）',
        gradeLabel: '小四',
        wordCount: 120,
        scoreGrade: 'B',
        sampleId: 'sample_zh_puppy'
      }
    ].map(normalizeHistoryItem);
  }

  function loadHistory() {
    let items = null;
    try {
      const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list) && list.length) {
          const hasLegacySchema = list.some(x => !x || !x.date);
          if (hasLegacySchema) {
            const keptUserItems = list
              .filter(x => x && x.id !== 'essay_hist_zh' && x.id !== 'essay_hist_en')
              .map(normalizeHistoryItem);
            const defaults = buildDefaultHistory();
            const existingIds = new Set(keptUserItems.map(x => x.id));
            items = [...keptUserItems, ...defaults.filter(d => !existingIds.has(d.id))];
            localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(items.slice(0, 20)));
          } else {
            items = list.map(normalizeHistoryItem);
          }
        }
      }
    } catch (e) {}
    if (!items) items = buildDefaultHistory();
    return items.sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      if (a.time !== b.time) return a.time < b.time ? 1 : -1;
      return (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);
    });
  }

  function saveHistoryItem(item) {
    const now = new Date();
    const normalized = normalizeHistoryItem({
      date: formatLocalDateStr(now),
      time: now.toTimeString().slice(0, 5),
      createdAt: Date.now(),
      ...item
    });
    const list = loadHistory().filter(x => x.id !== normalized.id);
    list.unshift(normalized);
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(list.slice(0, 20)));
    } catch (e) {}
    return list;
  }

  Object.assign(Engine, {
    formatLocalDateStr,
    classifyDateCategory,
    loadHistory,
    saveHistoryItem
  });
})(window);
