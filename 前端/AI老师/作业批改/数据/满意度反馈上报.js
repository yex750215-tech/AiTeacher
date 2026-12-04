/**
 * 作业批改 - 满意/不满意评价本地持久化与后端上报联动 (前端/AI老师/作业批改/数据/满意度反馈上报.js)
 */
(function (global) {
  'use strict';
  const H = (global.__HwCtx = global.__HwCtx || {});
  const SAT_STORAGE_KEY = 'weixue_hw_satisfaction_db_v1';
  const PROFILE_STORAGE_KEY = 'weixue_user_profile_v1';

  function nowStr() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  function stripHtml(html) {
    return String(html || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function inferSubject(q, sample) {
    const text = `${(q && q.subject) || ''} ${(q && q.questionType) || ''} ${(sample && sample.title) || ''} ${(q && q.label) || ''}`;
    if (/英语|English|语法|阅读|完形|时态|词汇/i.test(text) || /[A-Za-z]{4,}/.test((q && q.label) || '')) return '英语';
    if (/语文|文言|古诗|阅读理解|作文|修辞|实词/.test(text)) return '语文';
    if (/物理|力学|电学|摩擦力|加速度|电路/.test(text)) return '物理';
    if (/化学|元素|反应|方程式|摩尔|酸碱/.test(text)) return '化学';
    if (/经济|供需|GDP|通胀|边际/.test(text)) return '经济';
    if (/地理|气候|地形|经纬|洋流/.test(text)) return '地理';
    return '数学';
  }

  function getStudentMeta() {
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p === 'object') {
          return {
            studentUid: p.uid || '#BB932401',
            studentName: p.nickname || '威小小',
            grade: p.grade || '中六',
            school: p.school || '香港培桥中学'
          };
        }
      }
    } catch (e) {}
    return {
      studentUid: '#BB932401',
      studentName: '威小小',
      grade: '中六',
      school: '香港培桥中学'
    };
  }

  function getApiBaseUrl() {
    if (global.AiBridge && typeof global.AiBridge.getBaseUrl === 'function') {
      return global.AiBridge.getBaseUrl();
    }
    if (global.location && global.location.protocol && global.location.protocol.startsWith('http') && global.location.port === '8766') {
      return global.location.origin;
    }
    return 'http://127.0.0.1:8766';
  }

  async function buildLightweightQuestionCrop(q, sample) {
    if (!q) return '';
    if (q._satCropThumb) return q._satCropThumb;
    const pageUrl = sample && sample.pageDataUrl;
    if (!pageUrl || !q.box || !global.HomeworkEngine || typeof global.HomeworkEngine.cropImageRegion !== 'function') {
      return '';
    }
    try {
      const rawCrop = await global.HomeworkEngine.cropImageRegion(pageUrl, q.box);
      if (!rawCrop) return '';
      const thumb = await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          const maxW = 360;
          const scale = img.width > maxW ? (maxW / img.width) : 1;
          const w = Math.max(40, Math.round(img.width * scale));
          const h = Math.max(24, Math.round(img.height * scale));
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d');
          if (ctx) ctx.drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL('image/jpeg', 0.76));
        };
        img.onerror = () => resolve(rawCrop);
        img.src = rawCrop;
      });
      q._satCropThumb = thumb;
      return thumb;
    } catch (e) {
      return '';
    }
  }

  function upsertLocalStore(payload) {
    try {
      const raw = localStorage.getItem(SAT_STORAGE_KEY);
      let store = { version: '1.0.0', updatedAt: nowStr(), items: [] };
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.items)) {
          store = parsed;
        }
      }
      if (!payload.vote || payload.vote === 'cancel') {
        store.items = store.items.filter((it) => it.recordKey !== payload.recordKey);
        store.updatedAt = nowStr();
        localStorage.setItem(SAT_STORAGE_KEY, JSON.stringify(store));
        return;
      }

      const idx = store.items.findIndex((it) => it.recordKey === payload.recordKey);
      if (idx >= 0) {
        const prev = store.items[idx];
        store.items[idx] = {
          ...prev,
          ...payload,
          id: prev.id,
          createdAt: prev.createdAt || payload.createdAt,
          status: payload.vote === 'like' ? 'resolved' : 'pending',
          handler: payload.vote === 'like' ? '系统归档' : '',
          adminNote: payload.vote === 'like' ? '学员点赞满意，自动归档。' : '',
          handledAt: payload.vote === 'like' ? nowStr() : '',
          updatedAt: nowStr()
        };
      } else {
        store.items.unshift({
          ...payload,
          status: payload.vote === 'like' ? 'resolved' : 'pending',
          attribution: '',
          handler: payload.vote === 'like' ? '系统归档' : '',
          adminNote: payload.vote === 'like' ? '学员点赞满意，自动归档。' : '',
          handledAt: payload.vote === 'like' ? nowStr() : '',
          updatedAt: nowStr()
        });
      }
      store.updatedAt = nowStr();
      localStorage.setItem(SAT_STORAGE_KEY, JSON.stringify(store));
    } catch (e) {
      // ignore quota error
    }
  }

  async function reportSatisfactionFeedback(q) {
    if (!q) return;
    const sample = H.state.sample || {};
    if (!H.state.sampleSessionId) {
      H.state.sampleSessionId = 'sess_' + Date.now();
    }
    const recordKey = `${H.state.sampleSessionId}_${q.id || 'q1'}`;
    const vote = q.satisfactionVote === 'like' || q.satisfactionVote === 'dislike' ? q.satisfactionVote : 'cancel';
    const student = getStudentMeta();
    const t = nowStr();
    const cropDataUrl = vote === 'cancel' ? '' : await buildLightweightQuestionCrop(q, sample);

    const payload = {
      id: 'FB' + t.replace(/[-:\s]/g, '').slice(0, 12) + String(Math.floor(Math.random() * 90 + 10)),
      recordKey,
      vote,
      reasons: vote === 'dislike' && Array.isArray(q.dislikeReasons) ? q.dislikeReasons.slice() : [],
      note: vote === 'dislike' ? String(q.dislikeNote || '').trim() : '',
      subject: inferSubject(q, sample),
      grade: student.grade,
      school: student.school,
      studentUid: student.studentUid,
      studentName: student.studentName,
      sampleId: sample.sampleId || '',
      sampleTitle: sample.title || '作业批改',
      questionId: q.id || '',
      questionLabel: q.label || q.studentAnswer || '',
      questionType: q.questionType || '',
      knowledgeName: (q.knowledgeMain && q.knowledgeMain.name) || '',
      studentAnswer: q.studentAnswer || q.label || '',
      correctAnswer: q.correctAnswer || '',
      isCorrect: Boolean(q.isCorrect),
      analysisText: String(q.analysis || stripHtml(q.analysisHtml || '')).slice(0, 400),
      sourceType: String(sample.sampleId || '').startsWith('custom_') ? '平板实拍' : '平板示例',
      cropDataUrl,
      createdAt: t
    };

    upsertLocalStore(payload);

    try {
      const baseUrl = getApiBaseUrl();
      await fetch(baseUrl + '/api/homework/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (e) {
      // 静态离线预览模式自动回退 localStorage
    }
  }

  H.reportSatisfactionFeedback = reportSatisfactionFeedback;
})(window);
