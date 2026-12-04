/**
 * 学情诊断 - 诊断记录持久化与实时 AI 诊断适配 (AI老师/学情诊断/数据/记录存储与AI适配.js)
 */
/**
 * 学情诊断数据上下文与共享工具
 */
(function (global) {
  'use strict';
  const D = (global.__DiagDataCtx = global.__DiagDataCtx || {});

  /* ==================== 3. 诊断记录持久化（对齐 诊断记录.png） ==================== */
  function buildDefaultHistoryRecords() {
    const today = D.offsetDateYmd(0);
    const twoDaysAgo = D.offsetDateYmd(2);
    const fourDaysAgo = D.offsetDateYmd(4);
    const nineDaysAgo = D.offsetDateYmd(9);

    const r1 = D.buildWeakSampleReport({
      id: 'diag_rec_today_1',
      date: today,
      time: '15:06',
      diagnosedAt: `${today} 15:06`,
      unfinished: true
    });
    const r2 = D.buildMasteredSampleReport({
      id: 'diag_rec_today_2',
      date: today,
      time: '11:34',
      diagnosedAt: `${today} 11:34`
    });
    const r3 = D.buildDseMathSampleReport({
      id: 'diag_rec_2d_1',
      date: twoDaysAgo,
      time: '20:05',
      diagnosedAt: `${twoDaysAgo} 20:05`,
      unfinished: false,
      score: 88,
      beatPercent: 79
    });
    const r4 = D.ensureReportAnalytics({
      ...D.buildMasteredSampleReport({
        id: 'diag_rec_2d_zh',
        date: twoDaysAgo,
        time: '19:36',
        diagnosedAt: `${twoDaysAgo} 19:36`
      }),
      sourceType: 'sample',
      subjectTag: '语',
      subjectName: '语文',
      subjectMode: 'humanities',
      paperType: '中文词句随堂练习',
      title: '中文词句与修辞随堂诊断',
      homeworkPages: [
        {
          pageIndex: 1,
          imageUrl: D.getSampleSheetAsset('zh_sheet').pageDataUrl,
          cameraUrl: D.getSampleSheetAsset('zh_sheet').cameraDataUrl,
          totalCount: 1,
          wrongCount: 0,
          questions: [
            {
              index: 1,
              stem: '找出句子中的错别字并改正：“小狗过来足我的腿，吃得很快。”',
              studentAnswer: '“足”改为“舔”',
              correctAnswer: '“足”改为“舔”',
              isCorrect: true,
              inWrongBook: false,
              box: { x: 0.06, y: 0.11, w: 0.88, h: 0.22 },
              methods: [{ label: '结果一', title: '语境字形辨析', concept: '结合动作语境准确订正错别字。', steps: ['1. “舔”表示小狗亲昵动作，形声字易于记忆。'] }]
            }
          ]
        }
      ]
    });
    const r5 = D.buildDseMathSampleReport({
      id: 'diag_rec_4d_1',
      date: fourDaysAgo,
      time: '11:56',
      diagnosedAt: `${fourDaysAgo} 11:56`,
      unfinished: true
    });
    const r6 = D.buildWeakSampleReport({
      id: 'diag_rec_9d_1',
      date: nineDaysAgo,
      time: '18:20',
      diagnosedAt: `${nineDaysAgo} 18:20`,
      unfinished: true
    });

    return [r1, r2, r3, r4, r5, r6];
  }

  function loadHistory() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(D.STORAGE_DIAG_HISTORY_KEY);
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list) && list.length) {
          return list.sort((a, b) => {
            const dA = `${a.date || ''} ${a.time || ''}`;
            const dB = `${b.date || ''} ${b.time || ''}`;
            return dA < dB ? 1 : (dA > dB ? -1 : 0);
          });
        }
      }
    } catch (e) {}
    return buildDefaultHistoryRecords();
  }

  function saveHistoryRecord(record) {
    if (!record || !record.id) return loadHistory();
    const list = loadHistory().filter(x => x.id !== record.id);
    list.unshift(record);
    try {
      global.localStorage && global.localStorage.setItem(D.STORAGE_DIAG_HISTORY_KEY, JSON.stringify(list.slice(0, 20)));
    } catch (e) {}
    return list;
  }

  /* ==================== 4. 实时 AI 诊断与 AI 出题适配 ==================== */
  function normalizeAiDiagnosisReport(rawAi, { pages, gradeLevel, studentName, subjectHint }) {
    const dt = D.formatDateTimeNow();
    const isLive = Boolean(rawAi && rawAi.ok);
    const sourceType = isLive ? 'ai_live' : 'offline_fallback';
    const kpsRaw = Array.isArray(rawAi && rawAi.knowledgePoints) && rawAi.knowledgePoints.length
      ? rawAi.knowledgePoints
      : [{
          id: 'kp_ai_1',
          name: isLive ? '核心运算与审题规范' : '待连接 AI 识图核验',
          tags: [isLive ? '高频易错' : '离线占位'],
          mastery: 35,
          delta: 0,
          status: 'weak',
          statusLabel: isLive ? '高频易错' : '待在线分析',
          strategyLabel: '攻克薄弱点',
          errorReason: isLive ? '部分审题步骤跳步导致计算失误' : '本地 AI 服务离线，暂未识别照片手写作答'
        }];

    const knowledgePoints = kpsRaw.map((kp, i) => {
      const mastery = Math.max(0, Math.min(100, Number(kp.mastery) || 0));
      const status = kp.status === 'mastered' || mastery >= 85
        ? 'mastered'
        : (kp.status === 'improve' || mastery >= 50 ? 'improve' : 'weak');
      return {
        id: kp.id || `kp_ai_${i + 1}`,
        name: String(kp.name || `核心知识点 ${i + 1}`),
        tags: Array.isArray(kp.tags) ? kp.tags.slice(0, 3).map(String) : (status === 'mastered' ? ['难点'] : ['易错点']),
        mastery,
        delta: Number(kp.delta) || 0,
        status,
        statusLabel: String(kp.statusLabel || (status === 'mastered' ? '已掌握' : (status === 'improve' ? '查漏补缺' : '高频易错'))),
        strategyLabel: String(kp.strategyLabel || (status === 'mastered' ? '巩固提升' : '攻克薄弱点')),
        errorReason: String(kp.errorReason || '')
      };
    });

    const weakCount = knowledgePoints.filter(k => k.status !== 'mastered').length;
    const score = typeof (rawAi && rawAi.score) === 'number'
      ? Math.max(0, Math.min(100, Math.round(rawAi.score)))
      : Math.round(knowledgePoints.reduce((s, k) => s + k.mastery, 0) / knowledgePoints.length);
    const beatPercent = typeof (rawAi && rawAi.beatPercent) === 'number'
      ? Math.max(0, Math.min(99, Math.round(rawAi.beatPercent)))
      : Math.min(96, Math.max(5, Math.round(score * 0.9)));

    const rawQs = Array.isArray(rawAi && rawAi.homeworkQuestions) && rawAi.homeworkQuestions.length
      ? rawAi.homeworkQuestions
      : [{
          index: 1,
          pageIndex: 1,
          stem: isLive
            ? 'AI 已识读你提交的作业图片，完成逐题核验与薄弱知识点提取。'
            : '本地 AI 视觉服务未在线，暂无法识别照片手写题干与作答内容。',
          studentAnswer: '见左侧原稿图片',
          correctAnswer: isLive ? '详见下方 AI 分步解析' : '启动本地 AI 桥接服务后重新诊断即可获取逐题解析',
          isCorrect: weakCount === 0,
          concept: knowledgePoints[0].name,
          steps: isLive
            ? ['1. 核对题目已知条件与设问关键词。', '2. 结合公式逐步验算并检查单位/符号。']
            : ['1. 请确保本地 127.0.0.1:8766 桥接服务已启动。', '2. 返回拍照页再次点击「去诊断」即可进行真题识图分析。']
        }];

    const pageList = Array.isArray(pages) && pages.length
      ? pages
      : [{ pageDataUrl: D.getSampleSheetAsset('weak_p1').pageDataUrl, cameraDataUrl: D.getSampleSheetAsset('weak_p1').cameraDataUrl }];

    const resolvedSubject = (rawAi && rawAi.subjectName)
      || (subjectHint && subjectHint !== '自动识别' ? subjectHint : '数学');
    const meta = D.getSubjectMeta(resolvedSubject);

    const bucketedQs = pageList.map(() => []);
    rawQs.forEach((q, qIdx) => {
      const targetPIdx = Math.max(0, Math.min(pageList.length - 1, (Number(q.pageIndex) || 1) - 1));
      bucketedQs[targetPIdx].push({ q, qIdx });
    });

    const homeworkPages = pageList.map((pg, pIdx) => {
      const entries = bucketedQs[pIdx] || [];
      const qs = entries.length
        ? entries.map(({ q }, localIdx) => {
            const isCorrect = q.scoreStatus ? q.scoreStatus === 'right' : Boolean(q.isCorrect);
            const scoreStatus = q.scoreStatus || (isCorrect ? 'right' : 'wrong');
            return {
              index: Number(q.index) || (localIdx + 1),
              qType: String(q.qType || ''),
              stem: String(q.stem || `第 ${localIdx + 1} 题`),
              studentAnswer: String(q.studentAnswer || '详见原稿'),
              correctAnswer: String(q.correctAnswer || '详见解析'),
              isCorrect,
              scoreStatus,
              inWrongBook: !isCorrect,
              box: { x: 0.08, y: Math.min(0.75, 0.12 + localIdx * 0.2), w: 0.84, h: 0.16 },
              methods: [
                {
                  label: '结果一',
                  title: String(q.concept || 'AI 深度解题解析'),
                  concept: String(q.concept || '核心考点与分步推导'),
                  steps: Array.isArray(q.steps) && q.steps.length
                    ? q.steps.map(String)
                    : ['1. 审清题意条件与已知量。', '2. 结合学科规律逐步求解/采分并复核。']
                }
              ]
            };
          })
        : [{
            index: 1,
            stem: isLive
              ? `第 ${pIdx + 1} 页原稿已一并送入视觉分析（本页暂无新增错题/独立摘录题）`
              : `第 ${pIdx + 1} 页原稿（离线状态未做逐题识别）`,
            studentAnswer: '见左侧页面原稿',
            correctAnswer: '可点击下方“向老师提问”针对本页任意题追问',
            isCorrect: weakCount === 0,
            inWrongBook: false,
            box: { x: 0.08, y: 0.14, w: 0.84, h: 0.25 },
            methods: [{ label: '结果一', title: '多页作业联动档案', concept: '已纳入整卷原稿留档。', steps: ['1. 支持随时点击“1对1深度讲解”针对本页任意题目语音追问。'] }]
          }];
      return {
        pageIndex: pIdx + 1,
        imageUrl: pg.pageDataUrl || pg.cameraDataUrl,
        cameraUrl: pg.cameraDataUrl || pg.pageDataUrl,
        totalCount: qs.length,
        wrongCount: qs.filter(x => !x.isCorrect).length,
        questions: qs
      };
    });

    const aiPracticeQs = Array.isArray(rawAi && rawAi.practiceQuestions) && rawAi.practiceQuestions.length
      ? rawAi.practiceQuestions.map((pq, idx) => ({
          id: pq.id || `ai_pq_${idx + 1}`,
          type: String(pq.type || '选择题'),
          stem: String(pq.stem || ''),
          options: Array.isArray(pq.options) && pq.options.length >= 2
            ? pq.options.map((o, oi) => ({ key: String(o.key || ['A', 'B', 'C', 'D'][oi]), text: String(o.text || '') }))
            : [{ key: 'A', text: '选项 A' }, { key: 'B', text: '选项 B' }, { key: 'C', text: '选项 C' }],
          answer: String(pq.answer || 'C').trim().toUpperCase().slice(0, 1),
          explanation: String(pq.explanation || '结合核心知识点逐步代入校验即可得出正确答案。'),
          knowledgePoint: String(pq.knowledgePoint || knowledgePoints[0].name)
        }))
      : JSON.parse(JSON.stringify(D.getFallbackPracticeBank(knowledgePoints[0].name, meta.name)));

    const normalizedFindings = Array.isArray(rawAi && rawAi.stepFindings)
      ? rawAi.stepFindings.map(f => ({
          ...f,
          pageIdx: f && f.pageIndex ? Math.max(0, Math.min(pageList.length - 1, Number(f.pageIndex) - 1)) : (Number(f && f.pageIdx) || 0)
        }))
      : null;

    const rawThoughtText = isLive ? String((rawAi && rawAi.thoughtText) || '').trim() : '';
    const elapsedMs = isLive ? Math.max(0, Number(rawAi && rawAi.elapsedMs) || 0) : 0;
    const modelId = isLive ? String((rawAi && rawAi.modelId) || '').trim() : '';
    const pagesAnalyzed = isLive ? Math.max(1, Number((rawAi && rawAi.pagesAnalyzed) || pageList.length)) : pageList.length;
    const engineDisplay = (rawAi && rawAi.engine && !/DeepSeek R1/i.test(rawAi.engine))
      ? String(rawAi.engine)
      : '威学AI大模型';

    return D.ensureReportAnalytics({
      id: 'diag_ai_' + Date.now(),
      sampleKey: isLive ? 'custom_ai' : 'offline_placeholder',
      sourceType,
      rawThoughtText,
      elapsedMs,
      modelId,
      pagesAnalyzed,
      subjectTag: String((rawAi && rawAi.subjectTag) || meta.tag),
      subjectName: meta.name,
      subjectMode: String((rawAi && rawAi.subjectMode) || meta.mode),
      paperType: String((rawAi && rawAi.paperType) || `${meta.name}作业诊断`),
      title: `${knowledgePoints[0].name} · ${isLive ? 'AI 学情诊断' : '离线归档报告'}`,
      gradeLabel: gradeLevel || '中六',
      date: dt.ymd,
      time: dt.hm,
      diagnosedAt: dt.full,
      unfinished: weakCount > 0,
      addedToHomework: false,
      score,
      beatPercent,
      speechBubble: String((rawAi && rawAi.speechBubble) || (weakCount > 0 ? '继续加油！' : '全部掌握，真棒！')),
      heroGreeting: String((rawAi && rawAi.heroGreeting) || (isLive
        ? (weakCount > 0
          ? `${studentName}同学，可以先学习一下薄弱知识点，巩固一下基础哦`
          : `${studentName}同学，本次诊断知识点已全部掌握，继续保持冲刺哦！`)
        : `${studentName}同学，当前本地 AI 服务离线，已先为你保存原稿档案，联网后即可进行逐题批改`)),
      engineLabel: isLive
        ? `${engineDisplay} 实景分析完成`
        : '离线基础诊断完成（未连接本地 AI 服务）',
      strategyTip: (rawAi && rawAi.strategyTip) ? String(rawAi.strategyTip) : meta.defaultTip,
      upliftSummary: (rawAi && rawAi.upliftSummary) ? String(rawAi.upliftSummary) : '',
      errorBreakdown: Array.isArray(rawAi && rawAi.errorBreakdown) ? rawAi.errorBreakdown : null,
      stepFindings: normalizedFindings,
      typeStats: Array.isArray(rawAi && rawAi.typeStats) ? rawAi.typeStats : null,
      dimensions: Array.isArray(rawAi && rawAi.dimensions) ? rawAi.dimensions : null,
      knowledgePoints,
      practiceMode: weakCount > 0 ? 'weak' : 'boost',
      practiceTitle: String((rawAi && rawAi.practiceTitle) || (weakCount > 0 ? '举一反三练习' : '精准提升练习')),
      practiceSub: weakCount > 0
        ? '本次诊断出现一些错题，针对薄弱点勤加练习才能牢牢掌握知识点，快去练习吧！'
        : '太棒了！本次练习已经基本掌握，结合地区重点为你智能生成了加练题，快去巩固提升吧！',
      practiceQuestions: aiPracticeQs,
      homeworkPages
    });
  }

  async function analyzeHomeworkForDiagnosis({ pages, isRealPhoto, demoKey, subjectHint, onProgress }) {
    const profile = D.getActiveStudentProfile();
    const gradeLevel = profile.grade || '中六';
    const examSystem = profile.examSystem || '香港DSE考试体系';
    const studentName = profile.nickname || '威小小';
    const effectiveHint = subjectHint || '自动识别';

    if (isRealPhoto && global.AiBridge && typeof global.AiBridge.analyzeDiagnosis === 'function') {
      const firstPage = Array.isArray(pages) && pages[0] ? pages[0] : null;
      const imageDataUrls = Array.isArray(pages)
        ? pages.map(p => p && (p.pageDataUrl || p.cameraDataUrl)).filter(Boolean).slice(0, 4)
        : [];
      const res = await global.AiBridge.analyzeDiagnosis({
        imageDataUrl: firstPage ? (firstPage.pageDataUrl || firstPage.cameraDataUrl) : '',
        imageDataUrls,
        pagesCount: Array.isArray(pages) ? pages.length : 1,
        gradeLevel,
        examSystem,
        studentName,
        subjectHint: effectiveHint,
        onProgress
      });
      if (res && res.ok) {
        const report = normalizeAiDiagnosisReport(res, { pages, gradeLevel, studentName, subjectHint: effectiveHint });
        saveHistoryRecord(report);
        return { ok: true, fromAi: true, report };
      }
      // 本地 AI 离线时，仍保留用户实拍多页图并生成诚实的离线归档报告
      const fallback = normalizeAiDiagnosisReport(null, { pages, gradeLevel, studentName, subjectHint: effectiveHint });
      saveHistoryRecord(fallback);
      return { ok: false, fromAi: false, report: fallback };
    }

    // 示范样本
    let report;
    if (demoKey === 'sample_mastered') {
      report = D.buildMasteredSampleReport({ id: 'diag_run_' + Date.now(), gradeLabel: gradeLevel, studentName });
    } else if (demoKey === 'sample_dse_math') {
      report = D.buildDseMathSampleReport({ id: 'diag_run_' + Date.now(), gradeLabel: gradeLevel, studentName });
    } else if (demoKey === 'sample_english') {
      report = D.buildEnglishSampleReport({ id: 'diag_run_' + Date.now(), gradeLabel: gradeLevel, studentName });
    } else if (demoKey === 'sample_physics') {
      report = D.buildPhysicsSampleReport({ id: 'diag_run_' + Date.now(), gradeLabel: gradeLevel, studentName });
    } else if (demoKey === 'sample_history') {
      report = D.buildHistorySampleReport({ id: 'diag_run_' + Date.now(), gradeLabel: gradeLevel, studentName });
    } else {
      report = D.buildWeakSampleReport({ id: 'diag_run_' + Date.now(), gradeLabel: gradeLevel, studentName });
    }
    saveHistoryRecord(report);
    return { ok: true, fromAi: false, report };
  }

  async function generatePracticeSetWithAi({ knowledgePoint, subjectName = '数学', mode, count = 3 }) {
    const profile = D.getActiveStudentProfile();
    if (global.AiBridge && typeof global.AiBridge.generateDiagnosisPractice === 'function') {
      const res = await global.AiBridge.generateDiagnosisPractice({
        knowledgePoint,
        subjectName,
        gradeLevel: profile.grade || '中六',
        examSystem: profile.examSystem || '香港DSE考试体系',
        mode: mode === 'boost' ? 'boost' : 'weak',
        count
      });
      if (res && res.ok && Array.isArray(res.questions) && res.questions.length) {
        return {
          ok: true,
          fromAi: true,
          practiceTitle: res.practiceTitle || (mode === 'boost' ? '精准提升练习' : '举一反三练习'),
          questions: res.questions
        };
      }
    }

    const fallbackList = D.getFallbackPracticeBank(knowledgePoint, subjectName);
    return {
      ok: true,
      fromAi: false,
      practiceTitle: mode === 'boost' ? '精准提升练习' : '举一反三练习',
      questions: JSON.parse(JSON.stringify(fallbackList))
    };
  }

  function applyPracticeOutcome(report, targetKpId, correctCount, totalCount) {
    if (!report || !totalCount) return report;
    const accuracy = Math.round((correctCount / totalCount) * 100);
    const next = JSON.parse(JSON.stringify(report));
    const kps = next.knowledgePoints || [];
    const target = kps.find(k => k.id === targetKpId) || kps.find(k => k.status !== 'mastered') || kps[0];
    if (target) {
      const prev = Number(target.mastery) || 0;
      const nextMastery = accuracy >= 80
        ? Math.max(prev, Math.min(100, Math.max(88, accuracy)))
        : Math.max(prev, Math.min(82, Math.round(prev + accuracy * 0.45)));
      target.delta = nextMastery - prev;
      target.mastery = nextMastery;
      if (nextMastery >= 85) {
        target.status = 'mastered';
        target.statusLabel = '已掌握';
        target.strategyLabel = '巩固提升';
      } else if (nextMastery >= 50) {
        target.status = 'improve';
        target.statusLabel = '查漏补缺';
        target.strategyLabel = '攻克薄弱点';
      }
    }

    const weakLeft = kps.filter(k => k.status !== 'mastered').length;
    const avg = kps.length ? Math.round(kps.reduce((s, k) => s + (Number(k.mastery) || 0), 0) / kps.length) : accuracy;
    next.score = Math.max(Number(next.score) || 0, avg);
    next.beatPercent = Math.min(98, Math.max(Number(next.beatPercent) || 0, Math.round(next.score * 0.92)));
    next.unfinished = weakLeft > 0;
    if (weakLeft === 0) {
      const profile = D.getActiveStudentProfile();
      next.speechBubble = '全部掌握，真棒！';
      next.heroGreeting = `${profile.nickname || '威小小'}同学，本次诊断薄弱点已全部攻克，掌握度大幅提升！`;
      next.practiceMode = 'boost';
      next.practiceTitle = '精准提升练习';
      next.practiceSub = '太棒了！本次练习已经基本掌握，结合地区重点为你智能生成了加练题，快去巩固提升吧！';
    }
    next.dimensions = null;
    next.upliftSummary = '';
    D.ensureReportAnalytics(next);
    saveHistoryRecord(next);
    return next;
  }


  global.DiagnosisEngine = {
    getActiveStudentProfile: D.getActiveStudentProfile,
    getSubjectMeta: D.getSubjectMeta,
    formatDateYmd: D.formatDateYmd,
    formatDateZh: D.formatDateZh,
    ensureReportAnalytics: D.ensureReportAnalytics,
    getSampleSheetAsset: D.getSampleSheetAsset,
    buildWeakSampleReport: D.buildWeakSampleReport,
    buildMasteredSampleReport: D.buildMasteredSampleReport,
    buildDseMathSampleReport: D.buildDseMathSampleReport,
    buildEnglishSampleReport: D.buildEnglishSampleReport,
    buildPhysicsSampleReport: D.buildPhysicsSampleReport,
    buildHistorySampleReport: D.buildHistorySampleReport,
    loadHistory,
    saveHistoryRecord,
    analyzeHomeworkForDiagnosis,
    generatePracticeSetWithAi,
    applyPracticeOutcome
  };
})(window);
