'use strict';

const fs = require('fs');
const path = require('path');

const { TTS_CACHE_DIR } = require('../配置/服务配置');
const { log, readJsonBody, sendJson } = require('../中间件/跨域与响应工具');

const FEEDBACK_FILE = path.join(TTS_CACHE_DIR, '作业满意度反馈.json');

const VALID_VOTES = new Set(['like', 'dislike']);
const VALID_STATUSES = new Set(['pending', 'processing', 'resolved', 'ignored']);

function buildSeedFeedbacks() {
  const now = new Date();
  const fmt = (daysAgo, hh, mm) => {
    const d = new Date(now.getTime() - daysAgo * 86400000);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00`;
  };

  return [
    {
      id: 'FB2026120101',
      recordKey: 'seed_fb_01',
      vote: 'dislike',
      reasons: ['解析不够详细 / 看不懂', '解题方法不适合'],
      note: '凑十法把9拆成2和7看懂了，但孩子还是习惯拆8，希望能对比两种拆法。',
      subject: '数学',
      grade: '小二',
      school: '香港培桥小学',
      studentUid: '#BB932401',
      studentName: '威小小',
      sampleId: 'sample_arithmetic',
      sampleTitle: '小学数学 · 20以内进位加法',
      questionId: 'q1',
      questionLabel: '8 + 9 = 16',
      questionType: '口算计算题 · 20以内进位加法',
      knowledgeName: '凑十法（8加几）拆数规律',
      studentAnswer: '8 + 9 = 16',
      correctAnswer: '8 + 9 = 17',
      isCorrect: false,
      analysisText: '8 + 9 = 17。可以用“凑十法”：把 9 拆成 2 和 7，先算 8 + 2 = 10，再算 10 + 7 = 17。',
      sourceType: '平板实拍',
      cropDataUrl: '',
      status: 'pending',
      attribution: '',
      handler: '',
      adminNote: '',
      handledAt: '',
      createdAt: fmt(0, 9, 42),
      updatedAt: fmt(0, 9, 42)
    },
    {
      id: 'FB2026120102',
      recordKey: 'seed_fb_02',
      vote: 'dislike',
      reasons: ['题目或作答识别错误'],
      note: '手写的 7 被识别成 1 了，导致本来算对的题被判错。',
      subject: '数学',
      grade: '小三',
      school: '深圳实验小学部',
      studentUid: '#ST202604',
      studentName: '周锐阳',
      sampleId: 'custom_17645001',
      sampleTitle: '实拍作业批改 · 两位加减法',
      questionId: 'custom_q2',
      questionLabel: '27 + 15 = 42',
      questionType: '竖式计算题 · 两位数进位加法',
      knowledgeName: '两位数进位加法',
      studentAnswer: '21 + 15 = 42',
      correctAnswer: '21 + 15 = 36',
      isCorrect: false,
      analysisText: '个位 1 + 5 = 6，十位 2 + 1 = 3，结果应为 36。',
      sourceType: '平板实拍',
      cropDataUrl: '',
      status: 'processing',
      attribution: 'OCR识别误差',
      handler: '林教研',
      adminNote: '已提取该手写样本加入数字 7/1 易混训练集，复核中。',
      handledAt: fmt(0, 10, 5),
      createdAt: fmt(0, 8, 55),
      updatedAt: fmt(0, 10, 5)
    },
    {
      id: 'FB2026120103',
      recordKey: 'seed_fb_03',
      vote: 'like',
      reasons: [],
      note: '',
      subject: '数学',
      grade: '中六',
      school: '香港拔萃女书院',
      studentUid: '#ST202603',
      studentName: '王语嫣',
      sampleId: 'sample_trig',
      sampleTitle: '高中数学 · 三角函数图像与性质',
      questionId: 'q_trig_1',
      questionLabel: '求 y = 2sin(2x + π/3) 的最小正周期与单调递增区间',
      questionType: '解答题 · 三角函数图像与性质',
      knowledgeName: '正弦型函数周期与单调区间',
      studentAnswer: 'T = π，递增区间 [-5π/12 + kπ, π/12 + kπ]',
      correctAnswer: 'T = π，单调递增区间为 [-5π/12 + kπ, π/12 + kπ] (k∈Z)',
      isCorrect: true,
      analysisText: '由 ω = 2 得周期 T = 2π/2 = π；令 -π/2 + 2kπ ≤ 2x + π/3 ≤ π/2 + 2kπ，解得单调递增区间。',
      sourceType: '平板示例',
      cropDataUrl: '',
      status: 'resolved',
      attribution: '',
      handler: '系统归档',
      adminNote: '用户明确点赞满意，无需额外介入。',
      handledAt: fmt(0, 9, 15),
      createdAt: fmt(0, 9, 15),
      updatedAt: fmt(0, 9, 15)
    },
    {
      id: 'FB2026113004',
      recordKey: 'seed_fb_04',
      vote: 'dislike',
      reasons: ['批改结果有误', '答案解析有错误'],
      note: '英语现在完成时 since + 过去时间点用 have lived 是对的，系统判错了。',
      subject: '英语',
      grade: '中四',
      school: '广州执信国际班',
      studentUid: '#ST202602',
      studentName: '林星宇',
      sampleId: 'custom_17644200',
      sampleTitle: 'DSE 英语文法练习批改',
      questionId: 'custom_q4',
      questionLabel: 'She ______ (live) in Hong Kong since 2018.',
      questionType: '语法填空 · 时态语态',
      knowledgeName: '现在完成时与延续性动词',
      studentAnswer: 'has lived',
      correctAnswer: 'lived',
      isCorrect: false,
      analysisText: '句中出现 2018，建议直接用一般过去时 lived。',
      sourceType: '平板实拍',
      cropDataUrl: '',
      status: 'resolved',
      attribution: '大模型判分偏差',
      handler: '陈教研',
      adminNote: '已修复提示词中对 since + 年份标志词的时态判分规则，并同步重算该题解析。',
      handledAt: fmt(1, 16, 40),
      createdAt: fmt(1, 14, 20),
      updatedAt: fmt(1, 16, 40)
    },
    {
      id: 'FB2026113005',
      recordKey: 'seed_fb_05',
      vote: 'dislike',
      reasons: ['题目不是原题 / 框选不准'],
      note: '把旁边一道应用题的题号框进来了，识别出两道题混在一起。',
      subject: '数学',
      grade: '中一',
      school: '深圳中学国际方向',
      studentUid: '#ST202601',
      studentName: '陈梓涵',
      sampleId: 'custom_17644110',
      sampleTitle: '实拍作业批改 · 一元一次方程',
      questionId: 'custom_q1',
      questionLabel: '3(x - 2) = 12 (3)',
      questionType: '解方程 · 一元一次方程',
      knowledgeName: '去括号解一元一次方程',
      studentAnswer: '3(x - 2) = 12，x = 6',
      correctAnswer: 'x = 6',
      isCorrect: false,
      analysisText: '方程右侧多识别了题号 (3)，导致判定结果偏差。',
      sourceType: '平板实拍',
      cropDataUrl: '',
      status: 'pending',
      attribution: '',
      handler: '',
      adminNote: '',
      handledAt: '',
      createdAt: fmt(1, 19, 12),
      updatedAt: fmt(1, 19, 12)
    },
    {
      id: 'FB2026112906',
      recordKey: 'seed_fb_06',
      vote: 'like',
      reasons: [],
      note: '',
      subject: '数学',
      grade: '小二',
      school: '香港培桥小学',
      studentUid: '#BB932401',
      studentName: '威小小',
      sampleId: 'sample_arithmetic',
      sampleTitle: '小学数学 · 20以内进位加法',
      questionId: 'q2',
      questionLabel: '3 + 5 = 8',
      questionType: '口算计算题 · 10以内加法',
      knowledgeName: '10以内加减法口算',
      studentAnswer: '3 + 5 = 8',
      correctAnswer: '3 + 5 = 8',
      isCorrect: true,
      analysisText: '计算正确，3 与 5 合起来是 8。',
      sourceType: '平板示例',
      cropDataUrl: '',
      status: 'resolved',
      attribution: '',
      handler: '系统归档',
      adminNote: '',
      handledAt: fmt(2, 18, 5),
      createdAt: fmt(2, 18, 5),
      updatedAt: fmt(2, 18, 5)
    },
    {
      id: 'FB2026112907',
      recordKey: 'seed_fb_07',
      vote: 'like',
      reasons: [],
      note: '',
      subject: '语文',
      grade: '中五',
      school: '珠海德威合作校',
      studentUid: '#ST202606',
      studentName: '黄诗琪',
      sampleId: 'custom_17643100',
      sampleTitle: 'DSE 中文文言文翻译批改',
      questionId: 'custom_q3',
      questionLabel: '解释“微斯人，吾谁与归”中“微”的含义',
      questionType: '文言实词 · 词义辨析',
      knowledgeName: '文言实词一词多义',
      studentAnswer: '如果没有',
      correctAnswer: '如果没有',
      isCorrect: true,
      analysisText: '“微”在此处作否定副词，意为“如果没有”。',
      sourceType: '平板实拍',
      cropDataUrl: '',
      status: 'resolved',
      attribution: '',
      handler: '系统归档',
      adminNote: '',
      handledAt: fmt(2, 20, 30),
      createdAt: fmt(2, 20, 30),
      updatedAt: fmt(2, 20, 30)
    },
    {
      id: 'FB2026112808',
      recordKey: 'seed_fb_08',
      vote: 'dislike',
      reasons: ['解析不够详细 / 看不懂'],
      note: '直接给了结论，中间移项变号的过程跳太快了。',
      subject: '数学',
      grade: '中二',
      school: '佛山诺德安达',
      studentUid: '#ST202605',
      studentName: '张子轩',
      sampleId: 'custom_17642150',
      sampleTitle: '实拍作业批改 · 二元一次方程组',
      questionId: 'custom_q2',
      questionLabel: '2x + y = 7, x - y = 2',
      questionType: '计算题 · 二元一次方程组',
      knowledgeName: '加减消元法',
      studentAnswer: 'x = 3, y = 2',
      correctAnswer: 'x = 3, y = 1',
      isCorrect: false,
      analysisText: '两式相加得 3x = 9，故 x = 3，代入得 y = 1。',
      sourceType: '平板实拍',
      cropDataUrl: '',
      status: 'resolved',
      attribution: '解析逻辑欠佳',
      handler: '张教研',
      adminNote: '已补充代入验算步骤模板，要求解析写出完整回代算式。',
      handledAt: fmt(3, 15, 10),
      createdAt: fmt(3, 11, 25),
      updatedAt: fmt(3, 15, 10)
    },
    {
      id: 'FB2026112709',
      recordKey: 'seed_fb_09',
      vote: 'like',
      reasons: [],
      note: '',
      subject: '英语',
      grade: '中五',
      school: '香港拔萃女书院',
      studentUid: '#ST202603',
      studentName: '王语嫣',
      sampleId: 'custom_17641120',
      sampleTitle: 'DSE Reading Comprehension 批改',
      questionId: 'custom_q1',
      questionLabel: 'What does "it" in line 14 refer to?',
      questionType: '阅读理解 · 指代题',
      knowledgeName: '代词指代定位技巧',
      studentAnswer: 'the municipal recycling scheme',
      correctAnswer: 'the municipal recycling scheme',
      isCorrect: true,
      analysisText: '结合前一句主语，it 指代前文提到的市政回收计划。',
      sourceType: '平板实拍',
      cropDataUrl: '',
      status: 'resolved',
      attribution: '',
      handler: '系统归档',
      adminNote: '',
      handledAt: fmt(4, 17, 15),
      createdAt: fmt(4, 17, 15),
      updatedAt: fmt(4, 17, 15)
    },
    {
      id: 'FB2026112610',
      recordKey: 'seed_fb_10',
      vote: 'dislike',
      reasons: ['解题方法不适合'],
      note: '点错了，其实挺满意的。',
      subject: '数学',
      grade: '小四',
      school: '深圳贝赛思预备',
      studentUid: '#ST202608',
      studentName: '吴思远',
      sampleId: 'custom_17640100',
      sampleTitle: '简便运算练习',
      questionId: 'custom_q1',
      questionLabel: '25 × 32 × 125',
      questionType: '计算题 · 乘法结合律',
      knowledgeName: '拆数凑整简便计算',
      studentAnswer: '100000',
      correctAnswer: '100000',
      isCorrect: true,
      analysisText: '将 32 拆成 4 × 8，利用乘法交换与结合律计算 (25×4)×(8×125) = 100000。',
      sourceType: '平板实拍',
      cropDataUrl: '',
      status: 'ignored',
      attribution: '用户误操作',
      handler: '运营管理员',
      adminNote: '学生在补充说明中注明为误触，批改与解析核查无误，归档忽略。',
      handledAt: fmt(5, 10, 40),
      createdAt: fmt(5, 10, 12),
      updatedAt: fmt(5, 10, 40)
    },
    {
      id: 'FB2026112511',
      recordKey: 'seed_fb_11',
      vote: 'like',
      reasons: [],
      note: '',
      subject: '数学',
      grade: '小二',
      school: '香港培桥小学',
      studentUid: '#BB932401',
      studentName: '威小小',
      sampleId: 'sample_arithmetic',
      sampleTitle: '小学数学 · 20以内进位加法',
      questionId: 'q3',
      questionLabel: '4 + 7 = 12',
      questionType: '口算计算题 · 20以内进位加法',
      knowledgeName: '大数凑十法（7加几）',
      studentAnswer: '4 + 7 = 12',
      correctAnswer: '4 + 7 = 11',
      isCorrect: false,
      analysisText: '可以用“凑十法”：把 4 拆成 1 和 3，先算 3 + 7 = 10，再算 10 + 1 = 11。',
      sourceType: '平板示例',
      cropDataUrl: '',
      status: 'resolved',
      attribution: '',
      handler: '系统归档',
      adminNote: '',
      handledAt: fmt(6, 19, 45),
      createdAt: fmt(6, 19, 45),
      updatedAt: fmt(6, 19, 45)
    },
    {
      id: 'FB2026112512',
      recordKey: 'seed_fb_12',
      vote: 'like',
      reasons: [],
      note: '',
      subject: '物理',
      grade: '中五',
      school: '香港培桥中学',
      studentUid: '#BB932401',
      studentName: '威小小',
      sampleId: 'custom_17639500',
      sampleTitle: 'HKDSE Physics 力学受力分析',
      questionId: 'custom_q1',
      questionLabel: '斜面静止木块摩擦力方向判断',
      questionType: '选择题 · 静摩擦力',
      knowledgeName: '受力分析与静摩擦力方向',
      studentAnswer: '沿斜面向上',
      correctAnswer: '沿斜面向上',
      isCorrect: true,
      analysisText: '重力沿斜面向下的分力使木块有下滑趋势，故静摩擦力沿斜面向上。',
      sourceType: '平板实拍',
      cropDataUrl: '',
      status: 'resolved',
      attribution: '',
      handler: '系统归档',
      adminNote: '',
      handledAt: fmt(6, 20, 18),
      createdAt: fmt(6, 20, 18),
      updatedAt: fmt(6, 20, 18)
    }
  ];
}

function nowDatetimeStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function ensureStoreDir() {
  if (!fs.existsSync(TTS_CACHE_DIR)) {
    fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
  }
}

function loadStore() {
  ensureStoreDir();
  try {
    if (fs.existsSync(FEEDBACK_FILE)) {
      const raw = fs.readFileSync(FEEDBACK_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.items)) {
        return parsed;
      }
    }
  } catch (e) {
    log('读取作业满意度反馈数据失败，使用初始种子数据:', e.message);
  }
  const initial = {
    version: '1.0.0',
    updatedAt: nowDatetimeStr(),
    items: buildSeedFeedbacks()
  };
  saveStore(initial);
  return initial;
}

function saveStore(store) {
  ensureStoreDir();
  store.updatedAt = nowDatetimeStr();
  fs.writeFileSync(FEEDBACK_FILE, JSON.stringify(store, null, 2), 'utf8');
  return store;
}

function createHomeworkFeedbackController() {
  function handleList(req, res) {
    try {
      const store = loadStore();
      sendJson(res, 200, {
        ok: true,
        updatedAt: store.updatedAt,
        items: store.items
      });
    } catch (err) {
      log('查询作业满意度反馈失败:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  function handleSubmit(req, res) {
    readJsonBody(req, 4 * 1024 * 1024).then((body) => {
      const store = loadStore();
      const recordKey = String(body.recordKey || '').trim() || `fb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const rawVote = body.vote;

      // 取消投票（例如再次点击“满意”取消点赞）
      if (!rawVote || rawVote === 'cancel') {
        const prevLen = store.items.length;
        store.items = store.items.filter((it) => it.recordKey !== recordKey && it.id !== body.id);
        if (store.items.length !== prevLen) {
          saveStore(store);
        }
        sendJson(res, 200, { ok: true, removed: true, recordKey, updatedAt: store.updatedAt });
        return;
      }

      if (!VALID_VOTES.has(rawVote)) {
        sendJson(res, 400, { ok: false, error: '无效的满意度评价类型' });
        return;
      }

      const nowStr = nowDatetimeStr();
      const reasons = rawVote === 'dislike' && Array.isArray(body.reasons)
        ? body.reasons.map((r) => String(r || '').trim()).filter(Boolean).slice(0, 10)
        : [];
      const note = rawVote === 'dislike' ? String(body.note || '').trim().slice(0, 300) : '';
      const existing = store.items.find((it) => it.recordKey === recordKey || (body.id && it.id === body.id));

      if (existing) {
        existing.vote = rawVote;
        existing.reasons = reasons;
        existing.note = note;
        existing.subject = String(body.subject || existing.subject || '数学');
        existing.grade = String(body.grade || existing.grade || '');
        existing.school = String(body.school || existing.school || '');
        existing.studentUid = String(body.studentUid || existing.studentUid || '');
        existing.studentName = String(body.studentName || existing.studentName || '平板学员');
        existing.sampleId = String(body.sampleId || existing.sampleId || '');
        existing.sampleTitle = String(body.sampleTitle || existing.sampleTitle || '');
        existing.questionId = String(body.questionId || existing.questionId || '');
        existing.questionLabel = String(body.questionLabel || existing.questionLabel || '');
        existing.questionType = String(body.questionType || existing.questionType || '');
        existing.knowledgeName = String(body.knowledgeName || existing.knowledgeName || '');
        existing.studentAnswer = String(body.studentAnswer || existing.studentAnswer || '');
        existing.correctAnswer = String(body.correctAnswer || existing.correctAnswer || '');
        existing.isCorrect = typeof body.isCorrect === 'boolean' ? body.isCorrect : existing.isCorrect;
        existing.analysisText = String(body.analysisText || existing.analysisText || '');
        existing.sourceType = String(body.sourceType || existing.sourceType || '平板实拍');
        if (body.cropDataUrl) existing.cropDataUrl = String(body.cropDataUrl);
        existing.status = rawVote === 'like' ? 'resolved' : 'pending';
        if (rawVote === 'dislike') {
          existing.handler = '';
          existing.handledAt = '';
        }
        existing.updatedAt = nowStr;
        saveStore(store);
        log(`更新作业批改满意度反馈 [${existing.id}] vote=${rawVote}`);
        sendJson(res, 200, { ok: true, item: existing, updatedAt: store.updatedAt });
        return;
      }

      const newId = String(body.id || '').trim() || ('FB' + nowStr.replace(/[-:\s]/g, '').slice(0, 12) + String(Math.floor(Math.random() * 90 + 10)));
      const created = {
        id: newId,
        recordKey,
        vote: rawVote,
        reasons,
        note,
        subject: String(body.subject || '数学'),
        grade: String(body.grade || ''),
        school: String(body.school || ''),
        studentUid: String(body.studentUid || '#BB932401'),
        studentName: String(body.studentName || '威小小'),
        sampleId: String(body.sampleId || ''),
        sampleTitle: String(body.sampleTitle || '作业批改'),
        questionId: String(body.questionId || ''),
        questionLabel: String(body.questionLabel || ''),
        questionType: String(body.questionType || ''),
        knowledgeName: String(body.knowledgeName || ''),
        studentAnswer: String(body.studentAnswer || ''),
        correctAnswer: String(body.correctAnswer || ''),
        isCorrect: Boolean(body.isCorrect),
        analysisText: String(body.analysisText || ''),
        sourceType: String(body.sourceType || '平板实拍'),
        cropDataUrl: String(body.cropDataUrl || ''),
        status: rawVote === 'like' ? 'resolved' : 'pending',
        attribution: '',
        handler: rawVote === 'like' ? '系统归档' : '',
        adminNote: rawVote === 'like' ? '学员点赞满意，自动归档。' : '',
        handledAt: rawVote === 'like' ? nowStr : '',
        createdAt: String(body.createdAt || nowStr),
        updatedAt: nowStr
      };
      store.items.unshift(created);
      saveStore(store);
      log(`收到作业批改满意度反馈 [${created.id}] vote=${rawVote} question=${created.questionLabel}`);
      sendJson(res, 200, { ok: true, item: created, updatedAt: store.updatedAt });
    }).catch((err) => {
      log('提交作业满意度反馈异常:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  function handleUpdate(req, res) {
    readJsonBody(req).then((body) => {
      const store = loadStore();
      const ids = Array.isArray(body.ids)
        ? body.ids.map((x) => String(x))
        : (body.id ? [String(body.id)] : []);
      if (!ids.length) {
        sendJson(res, 400, { ok: false, error: '缺少反馈记录 ID' });
        return;
      }

      const idSet = new Set(ids);
      const nowStr = nowDatetimeStr();
      let updatedCount = 0;
      let lastUpdated = null;

      store.items.forEach((item) => {
        if (!idSet.has(item.id) && !idSet.has(item.recordKey)) return;
        if (body.status && VALID_STATUSES.has(body.status)) {
          item.status = body.status;
        }
        if (body.attribution !== undefined) item.attribution = String(body.attribution || '').trim();
        if (body.handler !== undefined) item.handler = String(body.handler || '').trim();
        if (body.adminNote !== undefined) item.adminNote = String(body.adminNote || '').trim();
        item.handledAt = item.status === 'pending' ? '' : (body.handledAt || nowStr);
        item.updatedAt = nowStr;
        updatedCount += 1;
        lastUpdated = item;
      });

      if (!updatedCount) {
        sendJson(res, 404, { ok: false, error: '未找到对应的反馈记录' });
        return;
      }

      saveStore(store);
      log(`更新作业反馈工单状态 [count=${updatedCount}] status=${body.status || '-'}`);
      sendJson(res, 200, { ok: true, updatedCount, item: lastUpdated, updatedAt: store.updatedAt });
    }).catch((err) => {
      log('更新作业反馈工单异常:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  function handleDelete(req, res) {
    readJsonBody(req).then((body) => {
      const store = loadStore();
      const ids = Array.isArray(body.ids)
        ? body.ids.map((x) => String(x))
        : (body.id ? [String(body.id)] : []);
      if (!ids.length) {
        sendJson(res, 400, { ok: false, error: '缺少待删除记录 ID' });
        return;
      }
      const idSet = new Set(ids);
      const before = store.items.length;
      store.items = store.items.filter((it) => !idSet.has(it.id) && !idSet.has(it.recordKey));
      saveStore(store);
      sendJson(res, 200, { ok: true, deletedCount: before - store.items.length, updatedAt: store.updatedAt });
    }).catch((err) => {
      log('删除作业反馈记录异常:', err.message);
      sendJson(res, 500, { ok: false, error: err.message });
    });
  }

  function handleReset(req, res) {
    try {
      const store = saveStore({
        version: '1.0.0',
        updatedAt: nowDatetimeStr(),
        items: buildSeedFeedbacks()
      });
      log('已重置作业满意度反馈演示数据');
      sendJson(res, 200, { ok: true, items: store.items, updatedAt: store.updatedAt });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  return {
    handleList,
    handleSubmit,
    handleUpdate,
    handleDelete,
    handleReset
  };
}

module.exports = { createHomeworkFeedbackController };
