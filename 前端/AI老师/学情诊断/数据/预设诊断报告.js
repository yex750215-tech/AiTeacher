/**
 * 学情诊断 - 预设题库与各学科示例报告 (AI老师/学情诊断/数据/预设诊断报告.js)
 */
/**
 * 学情诊断数据上下文与共享工具
 */
(function (global) {
  'use strict';
  const D = (global.__DiagDataCtx = global.__DiagDataCtx || {});

  /* ==================== 2. 题库与预设诊断报告 ==================== */
  const PRACTICE_BANKS = {
    '小数除法商的变化规律': [
      {
        id: 'div_q1',
        type: '选择题',
        stem: '两数相除的商是 1.2，被除数和除数同时扩大为原来的 6 倍，商是 ______。（   ）',
        options: [
          { key: 'A', text: '7.2' },
          { key: 'B', text: '0.3' },
          { key: 'C', text: '1.2' }
        ],
        answer: 'C',
        explanation: '根据商不变的规律：被除数和除数同时乘或除以相同的数（0 除外），商不变。所以同时扩大 6 倍后，商仍然是 1.2。',
        knowledgePoint: '小数除法商的变化规律'
      },
      {
        id: 'div_q2',
        type: '选择题',
        stem: '除数由 0.24 增加到 12，要使商不变，被除数应 ______。（   ）',
        options: [
          { key: 'A', text: '除以 50' },
          { key: 'B', text: '加上 50' },
          { key: 'C', text: '乘 50' }
        ],
        answer: 'C',
        explanation: '先算除数扩大的倍数：12 ÷ 0.24 = 50，说明除数乘了 50。要使商不变，被除数也要同时乘 50（不是加上 50 哦！）。',
        knowledgePoint: '小数除法商的变化规律'
      },
      {
        id: 'div_q3',
        type: '选择题',
        stem: '已知 4.5 ÷ 0.15 = 30，如果被除数不变，除数扩大到原来的 3 倍，新的商是 ______。（   ）',
        options: [
          { key: 'A', text: '10' },
          { key: 'B', text: '30' },
          { key: 'C', text: '90' }
        ],
        answer: 'A',
        explanation: '被除数不变时，除数扩大几倍，商反而缩小到原来的几分之一。30 ÷ 3 = 10，所以选 A。',
        knowledgePoint: '小数除法商的变化规律'
      }
    ],
    '两端种树类型': [
      {
        id: 'tree_q1',
        type: '选择题',
        stem: '在一条长 120 米的小路一旁植树，每隔 6 米种一棵（两端都种），一共需要种 ______ 棵树。（   ）',
        options: [
          { key: 'A', text: '20' },
          { key: 'B', text: '21' },
          { key: 'C', text: '19' }
        ],
        answer: 'B',
        explanation: '两端都种时，棵数 = 间隔数 + 1。间隔数 = 120 ÷ 6 = 20，因此棵数 = 20 + 1 = 21 棵。',
        knowledgePoint: '两端种树类型'
      },
      {
        id: 'tree_q2',
        type: '选择题',
        stem: '笔直的跑道两侧每隔 10 米插一面彩旗（两端都插），跑道长 80 米，一共插了 ______ 面彩旗。（   ）',
        options: [
          { key: 'A', text: '9' },
          { key: 'B', text: '16' },
          { key: 'C', text: '18' }
        ],
        answer: 'C',
        explanation: '单侧旗数 = 80 ÷ 10 + 1 = 9 面；注意题目说“两侧”，所以一共 9 × 2 = 18 面！',
        knowledgePoint: '两端种树类型'
      }
    ],
    '二次函数配方法与最值': [
      {
        id: 'dse_q1',
        type: '选择题',
        stem: '将二次函数 f(x) = x² - 6x + 5 配方化为顶点式，结果是 ______。（   ）',
        options: [
          { key: 'A', text: '(x - 3)² + 4' },
          { key: 'B', text: '(x - 3)² - 4' },
          { key: 'C', text: '(x + 3)² - 4' }
        ],
        answer: 'B',
        explanation: '配方时加上一次项系数一半的平方 3² = 9，同时必须减去 9：f(x) = (x² - 6x + 9) - 9 + 5 = (x - 3)² - 4，顶点为 (3, -4)。',
        knowledgePoint: '二次函数配方法与最值'
      },
      {
        id: 'dse_q2',
        type: '选择题',
        stem: '若抛物线 y = -2(x + 1)² + 7，则其开口方向与最大值为 ______。（   ）',
        options: [
          { key: 'A', text: '向下，最大值 7' },
          { key: 'B', text: '向上，最小值 7' },
          { key: 'C', text: '向下，最大值 -1' }
        ],
        answer: 'A',
        explanation: '二次项系数 a = -2 < 0，开口向下；当 x = -1 时，平方项为 0，取得最大值 y = 7。',
        knowledgePoint: '二次函数配方法与最值'
      }
    ],
    '非谓语动词与主谓一致': [
      {
        id: 'en_q1',
        type: '语法选择题',
        stem: '____ home after school, he found his puppy waiting happily at the door.',
        options: [
          { key: 'A', text: 'Returning' },
          { key: 'B', text: 'Returned' },
          { key: 'C', text: 'To returning' }
        ],
        answer: 'A',
        explanation: '主语 he 与动作 return 之间是主动关系（他放学回家），因此使用现在分词 Returning 作时间状语。',
        knowledgePoint: '非谓语动词与主谓一致'
      },
      {
        id: 'en_q2',
        type: '语法选择题',
        stem: 'Neither Tom nor his sisters ____ interested in playing computer games.',
        options: [
          { key: 'A', text: 'is' },
          { key: 'B', text: 'are' },
          { key: 'C', text: 'was' }
        ],
        answer: 'B',
        explanation: 'neither ... nor ... 连接并列主语时遵循“就近原则”，靠近谓语的 his sisters 为复数，故一般现在时用 are。',
        knowledgePoint: '非谓语动词与主谓一致'
      },
      {
        id: 'en_q3',
        type: '语境词汇题',
        stem: 'Not only ____ the volunteer project on time, but we also raised extra funds.',
        options: [
          { key: 'A', text: 'we finished' },
          { key: 'B', text: 'did we finish' },
          { key: 'C', text: 'finished we' }
        ],
        answer: 'B',
        explanation: 'Not only 位于句首时，所在分句需用部分倒装，一般过去时助动词 did 提前至主语 we 前，后面动词恢复原形 finish。',
        knowledgePoint: '非谓语动词与主谓一致'
      }
    ],
    '牛顿第二定律与控制变量实验': [
      {
        id: 'phy_q1',
        type: '选择题',
        stem: '质量为 2kg 的物体在粗糙水平面上受 10N 水平拉力与 4N 滑动摩擦力作用，其加速度大小为（   ）',
        options: [
          { key: 'A', text: '5 m/s²' },
          { key: 'B', text: '3 m/s²' },
          { key: 'C', text: '7 m/s²' }
        ],
        answer: 'B',
        explanation: '牛顿第二定律中的 F 指物体所受“合外力”！F合 = 10N - 4N = 6N，故加速度 a = F合 / m = 6 / 2 = 3 m/s²。',
        knowledgePoint: '牛顿第二定律与控制变量实验'
      },
      {
        id: 'phy_q2',
        type: '实验选择题',
        stem: '在“探究加速度 a 与物体质量 m 的关系”实验中，必须保持不变的物理量是（   ）',
        options: [
          { key: 'A', text: '小车所受的合外力（槽码拉力的控制量）' },
          { key: 'B', text: '小车的运动速度' },
          { key: 'C', text: '小车运动的时间' }
        ],
        answer: 'A',
        explanation: '根据控制变量法，探究 a 与 m 的关系时，必须控制合外力 F 不变，仅改变小车质量 m。',
        knowledgePoint: '牛顿第二定律与控制变量实验'
      }
    ],
    '近代化探索材料剖析与采分规范': [
      {
        id: 'his_q1',
        type: '材料选择题',
        stem: '历史材料题要求分析“洋务运动的局限性”，下列最核心的根本局限采分点是（   ）',
        options: [
          { key: 'A', text: '未创办任何民用企业' },
          { key: 'B', text: '只学西方器物技术，未触及封建政治制度根基' },
          { key: 'C', text: '完全拒绝引进西方机器设备' }
        ],
        answer: 'B',
        explanation: '洋务运动“师夷长技以自强/求富”，既创办了军事工业也兴办了民用工业，但其根本局限在于“中体西用”，未变革腐朽的封建制度。',
        knowledgePoint: '近代化探索材料剖析与采分规范'
      },
      {
        id: 'his_q2',
        type: '史料实证题',
        stem: '答题时要全面回答某历史事件的“背景”，通常应优先从哪几个结构维度拆解材料？（   ）',
        options: [
          { key: 'A', text: '只抄写材料第一句时间地点' },
          { key: 'B', text: '政治局势 + 经济基础 + 思想/外部因素' },
          { key: 'C', text: '只写个人英雄人物生平' }
        ],
        answer: 'B',
        explanation: '历史背景题通用采分框架为“国内政治/经济/思想文化 + 国际外部形势”，按维度提取材料关键词最不易漏分。',
        knowledgePoint: '近代化探索材料剖析与采分规范'
      }
    ]
  };

  function getFallbackPracticeBank(knowledgePoint, subjectName) {
    if (PRACTICE_BANKS[knowledgePoint]) return PRACTICE_BANKS[knowledgePoint];
    const subj = D.getSubjectMeta(subjectName).name;
    if (subj === '英语') return PRACTICE_BANKS['非谓语动词与主谓一致'];
    if (subj === '物理') return PRACTICE_BANKS['牛顿第二定律与控制变量实验'];
    if (subj === '历史') return PRACTICE_BANKS['近代化探索材料剖析与采分规范'];
    return PRACTICE_BANKS['小数除法商的变化规律'];
  }

  function clampPct(v, min = 0, max = 99) {
    return Math.max(min, Math.min(max, Math.round(Number(v) || 0)));
  }

  function buildTruthfulThinkingTrace(rep) {
    const pages = Array.isArray(rep && rep.homeworkPages) ? rep.homeworkPages : [];
    const meta = D.getSubjectMeta((rep && (rep.subjectName || rep.subjectTag)) || '数学');
    const kps = Array.isArray(rep && rep.knowledgePoints) ? rep.knowledgePoints : [];
    const weakKps = kps.filter(k => k.status !== 'mastered');
    const scoreVal = Math.round(Number(rep && rep.score) || 0);

    const allQs = [];
    const wrongQs = [];
    let partialCount = 0;
    pages.forEach((pg, pIdx) => {
      (pg.questions || []).forEach((q, qIdx) => {
        const qLabel = (pages.length > 1 ? `P${pIdx + 1}-` : '') + `第${q.index || (qIdx + 1)}题`;
        allQs.push({ q, pIdx, qIdx, qLabel });
        if (!q.isCorrect) {
          wrongQs.push({ q, pIdx, qIdx, qLabel });
          if (q.scoreStatus === 'partial') partialCount += 1;
        }
      });
    });

    const totalQs = allQs.length;
    const rightQs = totalQs - wrongQs.length;
    const wrongOnlyCount = wrongQs.length - partialCount;

    if (rep && rep.sourceType === 'offline_fallback') {
      return [
        `【步骤 1 · 离线状态说明】当前未连接到本地 AI 视觉推理服务，已完整保留你上传/拍摄的 ${pages.length} 页【${meta.name}】原稿档案。`,
        '【步骤 2 · 数据生成说明】本报告为离线占位结构，尚未执行真实手写识别与逐题批改，不作为实际得分依据。',
        '【步骤 3 · 恢复建议】确认本地桥接服务（127.0.0.1:8766）运行后返回拍照页重新点击「去诊断」，即可生成基于真实思维链的实景批改报告。'
      ];
    }

    const modeTag = rep && rep.sourceType === 'sample' ? '载入预设示例' : '实景识别批改';
    const partText = partialCount > 0 ? `、部分得分 ${partialCount} 题` : '';
    const step1 = totalQs > 0
      ? `【步骤 1 · 多页识读与题量统计】${modeTag} ${pages.length} 页【${meta.name}】内容（${rep.paperType || '综合练习'}），共核验 ${totalQs} 道题：答对 ${rightQs} 题${partText}、待订正 ${wrongOnlyCount} 题（与上方徽章「${pages.length}页 ${totalQs}题」一致）。`
      : `【步骤 1 · 图像识读】已接收 ${pages.length} 页【${meta.name}】原稿，完成整体卷面与知识点扫描。`;

    let step2 = '';
    if (wrongQs.length > 0) {
      const findingMap = new Map();
      (rep.stepFindings || []).forEach(f => {
        if (f && f.qLabel) findingMap.set(f.qLabel, f);
      });
      const details = wrongQs.slice(0, 3).map(item => {
        const f = findingMap.get(item.qLabel) || (rep.stepFindings || []).find(x => x.pageIdx === item.pIdx && x.qIdx === item.qIdx);
        if (f && f.title) return `${item.qLabel}（${f.title}）`;
        const m0 = item.q.methods && item.q.methods[0];
        return `${item.qLabel}（${(m0 && m0.title) || '作答与参考答案存在偏差'}）`;
      });
      const extraMore = wrongQs.length > 3 ? ` 等共 ${wrongQs.length} 处失分题` : '';
      step2 = `【步骤 2 · 逐题错因/采分核验】结合手写作答与参考解析核对，定位失分题：${details.join('；')}${extraMore}。`;
    } else {
      step2 = `【步骤 2 · 逐题验算复核】本次核验的 ${totalQs} 道题均作答准确，解题步骤与采分关键词命中完整，无明显失分点。`;
    }

    const weakNames = weakKps.slice(0, 3).map(k => `「${k.name}」`).join('、');
    const topErr = (rep.errorBreakdown || [])
      .slice()
      .sort((a, b) => (Number(b.pct) || 0) - (Number(a.pct) || 0))[0];
    const errHint = topErr && Number(topErr.pct) > 0
      ? `主要归因为「${topErr.label}」（占比 ${Math.round(Number(topErr.pct))}%）；`
      : '';
    const runtimeNote = (rep && rep.sourceType === 'ai_live' && rep.elapsedMs > 0)
      ? `本次推理实际耗时 ${(rep.elapsedMs / 1000).toFixed(1)} 秒${rep.modelId ? `（模型：${rep.modelId}）` : ''}。`
      : '';

    const step3 = weakKps.length > 0
      ? `【步骤 3 · 知识点与能力核算】共评估 ${kps.length} 个核心知识点，综合掌握度 ${scoreVal} 分；${errHint}待重点攻克 ${weakKps.length} 项：${weakNames}。${runtimeNote}`
      : `【步骤 3 · 知识点与能力核算】共评估 ${kps.length} 个核心知识点并全部达标，综合掌握度 ${scoreVal} 分，学科五维能力已同步更新。${runtimeNote}`;

    return [step1, step2, step3];
  }

  /**
   * 统一计算/补全报告的学科元信息、四类错因归因、逐题错步/采分点剖析、题型统计与五维能力图谱
   */
  function ensureReportAnalytics(rep) {
    if (!rep) return rep;
    const meta = D.getSubjectMeta(rep.subjectName || rep.subjectTag || '数学');
    rep.subjectName = rep.subjectName || meta.name;
    rep.subjectTag = rep.subjectTag || meta.tag;
    rep.subjectMode = rep.subjectMode || meta.mode;
    rep.strategyTip = rep.strategyTip || meta.defaultTip;
    if (!rep.sourceType) {
      rep.sourceType = String(rep.sampleKey || '').startsWith('sample') || String(rep.id || '').startsWith('diag_rec_') || String(rep.id || '').startsWith('diag_sample_')
        ? 'sample'
        : 'ai_live';
    }

    // 同步每页真实题目计数与错题计数，保证页面显示、详情栏、思考链三处 100% 一致
    (rep.homeworkPages || []).forEach(pg => {
      const qs = Array.isArray(pg.questions) ? pg.questions : [];
      pg.totalCount = qs.length;
      pg.wrongCount = qs.filter(q => !q.isCorrect).length;
    });

    const kps = Array.isArray(rep.knowledgePoints) ? rep.knowledgePoints : [];
    const avgKp = kps.length
      ? kps.reduce((s, k) => s + (Number(k.mastery) || 0), 0) / kps.length
      : (Number(rep.score) || 50);
    const base = clampPct(rep.score, 12, 99);
    const weakCount = kps.filter(k => k.status !== 'mastered').length;

    const dimLabels = meta.dimensions || ['概念理解', '公式应用', '运算准确', '审题严谨', '综合迁移'];
    if (!Array.isArray(rep.dimensions) || !rep.dimensions.length) {
      rep.dimensions = [
        { label: dimLabels[0], val: clampPct(avgKp * 0.55 + base * 0.45 + 6, 18, 99) },
        { label: dimLabels[1], val: clampPct(avgKp * 0.65 + base * 0.35, 18, 99) },
        { label: dimLabels[2], val: clampPct(base * 0.72 + avgKp * 0.28 + 10, 20, 99) },
        { label: dimLabels[3], val: clampPct(base * 0.6 + avgKp * 0.4 + 4, 18, 99) },
        { label: dimLabels[4], val: clampPct((base + avgKp) * 0.5 - 2, 18, 99) }
      ];
    }

    const wrongQs = [];
    const allQs = [];
    (rep.homeworkPages || []).forEach((pg, pIdx) => {
      (pg.questions || []).forEach((q, qIdx) => {
        const qLabel = (rep.homeworkPages.length > 1 ? `P${pIdx + 1}-` : '') + `第${q.index || (qIdx + 1)}题`;
        allQs.push({ q, pIdx, qIdx, qLabel });
        if (!q.isCorrect) wrongQs.push({ q, pIdx, qIdx, qLabel });
      });
    });

    const errLabels = meta.errorLabels || ['概念理解偏差', '公式与步骤漏步', '审题条件遗漏', '运算与规范习惯'];
    if (!Array.isArray(rep.errorBreakdown) || !rep.errorBreakdown.length) {
      const totalWrong = wrongQs.length;
      if (totalWrong === 0 && weakCount === 0) {
        rep.errorBreakdown = [
          { key: 'concept', label: errLabels[0], pct: 0, count: 0, note: '核心概念与题型条件对应精准' },
          { key: 'method', label: errLabels[1], pct: 0, count: 0, note: '关键步骤/采分点完整，无漏步漏点' },
          { key: 'reading', label: errLabels[2], pct: 0, count: 0, note: '能够敏锐捕捉题干限定词与图表细节' },
          { key: 'norm', label: errLabels[3], pct: 0, count: 0, note: '书写、单位与专业术语作答规范' }
        ];
      } else {
        const c1 = Math.max(1, Math.round(totalWrong * 0.4));
        const c2 = Math.max(1, Math.round(totalWrong * 0.4));
        const c3 = Math.max(0, totalWrong - c1 - c2);
        const denom = Math.max(1, c1 + c2 + c3);
        const p1 = Math.round((c1 / denom) * 100);
        const p2 = Math.round((c2 / denom) * 100);
        const p3 = Math.max(0, 100 - p1 - p2);
        rep.errorBreakdown = [
          { key: 'concept', label: errLabels[0], pct: p1, count: c1, note: (kps[0] && kps[0].errorReason) || '核心知识点理解存在偏差或混淆' },
          { key: 'method', label: errLabels[1], pct: p2, count: c2, note: (kps[1] && kps[1].errorReason) || '关键推导步骤或答题采分点存在遗漏' },
          { key: 'reading', label: errLabels[2], pct: p3, count: c3, note: c3 > 0 ? '题干限定条件、材料关键词或图表细节遗漏' : '基本能够抓准题干已知条件与设问方向' },
          { key: 'norm', label: errLabels[3], pct: 0, count: 0, note: '基础书写与规范度良好，重点攻克上述核心失分点' }
        ];
      }
    }

    if (!Array.isArray(rep.stepFindings) || !rep.stepFindings.length) {
      if (wrongQs.length) {
        rep.stepFindings = wrongQs.slice(0, 3).map(item => {
          const m = (item.q.methods && item.q.methods[0]) || {};
          return {
            qLabel: item.qLabel,
            pageIdx: item.pIdx,
            qIdx: item.qIdx,
            status: item.q.scoreStatus === 'partial' ? 'partial' : 'wrong',
            title: m.title || (meta.mode === 'humanities' ? '采分关键词/语境理解有遗漏' : '关键公式/推导步骤失误'),
            detail: m.concept || `你的作答「${item.q.studentAnswer || ''}」与参考答案存在偏差`,
            hitPoints: item.q.scoreStatus === 'partial' ? ['✓ 已把握题干基本方向并写出部分要点'] : [],
            missPoints: [`✕ 参考规范：${item.q.correctAnswer || (m.steps && m.steps[0]) || '详见原卷解析'}`]
          };
        });
      } else {
        const firstQ = allQs[0];
        rep.stepFindings = [{
          qLabel: firstQ ? firstQ.qLabel : '全卷作答',
          pageIdx: firstQ ? firstQ.pIdx : 0,
          qIdx: firstQ ? firstQ.qIdx : 0,
          status: 'highlight',
          title: meta.mode === 'humanities' ? '答题规范与核心要点全命中' : '解题步骤完整且验算严谨',
          detail: meta.mode === 'humanities'
            ? '手写表达切中全部采分关键词，语境判断与条理清晰。'
            : '关键公式、等量关系与单位书写全部准确无跳步，可尝试一题多解拔高。',
          hitPoints: ['✓ 核心要点/步骤零遗漏', '✓ 书写与格式规范'],
          missPoints: []
        }];
      }
    }

    if (!Array.isArray(rep.typeStats) || !rep.typeStats.length) {
      if (allQs.length >= 2) {
        const map = {};
        allQs.forEach(({ q }) => {
          const t = q.qType || (meta.mode === 'humanities' ? '综合/材料题' : '基础应用题');
          if (!map[t]) map[t] = { label: t, total: 0, correct: 0 };
          map[t].total += 1;
          if (q.isCorrect) map[t].correct += 1;
        });
        rep.typeStats = Object.values(map);
      } else {
        const total = Math.max(1, allQs.length);
        const correct = allQs.filter(x => x.q.isCorrect).length;
        rep.typeStats = [{ label: meta.mode === 'humanities' ? '综合训练题' : '专项训练题', total, correct }];
      }
    }

    if (!rep.upliftSummary) {
      if (weakCount > 0) {
        const topWeak = kps.find(k => k.status !== 'mastered') || kps[0];
        const targetScore = Math.min(92, base + 42);
        rep.upliftSummary = `优先攻克「${topWeak ? topWeak.name : '核心薄弱点'}」并对照修正下方失分点，预计掌握度可由 ${base} 分跃升至 ${targetScore} 分+`;
      } else {
        rep.upliftSummary = '当前知识点基础稳固，建议保持周期性跨章节综合变式训练以冲刺更高梯队';
      }
    }

    rep.thinkingTrace = buildTruthfulThinkingTrace(rep);
    return rep;
  }

  function buildWeakSampleReport(overrides = {}) {
    const profile = D.getActiveStudentProfile();
    const nickname = overrides.studentName || profile.nickname || '威小小';
    const dt = overrides.diagnosedAt ? { full: overrides.diagnosedAt, ymd: overrides.date || D.offsetDateYmd(0), hm: overrides.time || '15:06' } : D.formatDateTimeNow();
    const p1 = D.getSampleSheetAsset('weak_p1');
    const p2 = D.getSampleSheetAsset('weak_p2');
    const p3 = D.getSampleSheetAsset('weak_p3');

    return ensureReportAnalytics({
      id: overrides.id || 'diag_sample_weak',
      sampleKey: 'sample_weak',
      sourceType: 'sample',
      subjectTag: '数',
      subjectName: '数学',
      title: '小数除法与几何应用综合诊断',
      gradeLabel: overrides.gradeLabel || profile.grade || '中六',
      date: dt.ymd,
      time: dt.hm,
      diagnosedAt: dt.full,
      unfinished: overrides.unfinished !== undefined ? overrides.unfinished : true,
      addedToHomework: Boolean(overrides.addedToHomework),
      score: overrides.score !== undefined ? overrides.score : 18,
      beatPercent: overrides.beatPercent !== undefined ? overrides.beatPercent : 14,
      speechBubble: '继续加油！',
      heroGreeting: `${nickname}同学，可以先学习一下薄弱知识点，巩固一下基础哦`,
      engineLabel: '威学AI 示范报告（本地预设样本）',
      knowledgePoints: [
        {
          id: 'kp_decimal_div',
          name: '小数除法商的变化规律',
          tags: ['高频考纲', '易错点'],
          mastery: 11,
          delta: 0,
          status: 'weak',
          statusLabel: '高频易错',
          strategyLabel: '攻克薄弱点',
          errorReason: '将“被除数与除数同时乘/除以相同数（0除外）商不变”误记为同步扩大或加减变化'
        },
        {
          id: 'kp_rect_perimeter',
          name: '长方形周长与倍数应用',
          tags: ['基础必会'],
          mastery: 45,
          delta: 5,
          status: 'improve',
          statusLabel: '查漏补缺',
          strategyLabel: '攻克薄弱点',
          errorReason: '计算长方形周长时漏乘 2（仅算了 长+宽），求倍数时误用除法'
        }
      ],
      practiceMode: 'weak',
      practiceTitle: '举一反三练习',
      practiceSub: '本次诊断出现一些错题，针对薄弱点勤加练习才能牢牢掌握知识点，快去练习吧！',
      upliftSummary: '优先攻克「小数除法商的变化规律」并补全周长×2步骤，预计掌握度可从 18 分提升至 68 分+',
      errorBreakdown: [
        { key: 'concept', label: '概念理解偏差', pct: 40, count: 2, note: 'P2 第1–2题把“商不变同乘同除”误记为同步扩大或加减平移' },
        { key: 'formula', label: '公式与步骤漏步', pct: 40, count: 2, note: 'P1 第3题、P3 第1题求长方形周长时仅算长+宽（半周长），遗漏乘 2' },
        { key: 'reading', label: '审题条件遗漏', pct: 20, count: 1, note: 'P1 第1–2题未分清剩余量（减法）与基准倍比方向（乘法）' },
        { key: 'calculation', label: '运算与书写习惯', pct: 0, count: 0, note: '单步四则运算结果与单位书写规范，重点优化前置思路判断' }
      ],
      dimensions: [
        { label: '概念理解', val: 34 },
        { label: '公式应用', val: 30 },
        { label: '运算准确', val: 62 },
        { label: '审题严谨', val: 28 },
        { label: '综合迁移', val: 25 }
      ],
      practiceQuestions: JSON.parse(JSON.stringify(PRACTICE_BANKS['小数除法商的变化规律'])),
      homeworkPages: [
        {
          pageIndex: 1,
          imageUrl: p1.pageDataUrl,
          cameraUrl: p1.cameraDataUrl,
          totalCount: 4,
          wrongCount: 3,
          questions: [
            {
              index: 1,
              stem: '一本故事书有 86 页，小明已经看了 32 页，还剩多少页没看？',
              studentAnswer: '86 + 32 = 118（页）',
              correctAnswer: '86 - 32 = 54（页）',
              isCorrect: false,
              inWrongBook: true,
              box: { x: 0.06, y: 0.11, w: 0.88, h: 0.16 },
              methods: [
                {
                  label: '结果一',
                  title: '减法求剩余页数解析',
                  concept: '求“还剩多少”应当用总数减去已经看过的数量。',
                  steps: [
                    '1. 已知故事书总页数是 86 页，已看页数是 32 页。',
                    '2. 列减法算式：86 - 32 = 54（页），不能把总数和已看相加。',
                    '3. 检验：54 + 32 = 86（页），计算无误，答：还剩 54 页没看。'
                  ]
                },
                {
                  label: '结果二',
                  title: '线段图直观分析法',
                  concept: '把整本 86 页看作一条完整线段，截去已看的 32 页，剩下部分即待求量。',
                  steps: [
                    '1. 整条线段代表 86 页，左段标注 32 页。',
                    '2. 右段未看页数 = 86 - 32 = 54（页）。'
                  ]
                },
                {
                  label: '结果三',
                  title: '易错关键词避坑法',
                  concept: '审题圈出关键词“已经看了”“还剩”，看到“还剩”优先核查是否用减法。',
                  steps: [
                    '1. 圈画题干关键词：共 86 页、已看 32 页、求“还剩”。',
                    '2. 确定运算为减法：86 - 32 = 54（页）。'
                  ]
                }
              ]
            },
            {
              index: 2,
              stem: '果园里有梨树 28 棵，桃树的棵数是梨树的 3 倍，桃树有多少棵？',
              studentAnswer: '28 ÷ 3 = 9（棵）……1（棵）',
              correctAnswer: '28 × 3 = 84（棵）',
              isCorrect: false,
              inWrongBook: true,
              box: { x: 0.06, y: 0.30, w: 0.88, h: 0.16 },
              methods: [
                {
                  label: '结果一',
                  title: '求一个数的几倍是多少解析',
                  concept: '已知 1 份量（梨树 28 棵），求它的 3 倍（桃树）必须用乘法。',
                  steps: [
                    '1. 把梨树的棵数看作 1 份（28 棵），桃树有这样的 3 份。',
                    '2. 列乘法算式：28 × 3 = 84（棵）。',
                    '3. 纠错提醒：切勿把“求几倍”误算成除法 28 ÷ 3。'
                  ]
                },
                {
                  label: '结果二',
                  title: '拆分口算速解法',
                  concept: '将 28 拆为 20 + 8，分别乘 3 再相加。',
                  steps: [
                    '1. 20 × 3 = 60，8 × 3 = 24。',
                    '2. 60 + 24 = 84（棵），快速核对不出错。'
                  ]
                },
                {
                  label: '结果三',
                  title: '顺推逆推区分法',
                  concept: '“谁是基准量”决定乘除：已知基准量用乘法，反求基准量才用除法。',
                  steps: [
                    '1. “桃树是梨树的 3 倍”中，梨树（28 棵）是基准量且已知。',
                    '2. 因此用乘法：28 × 3 = 84（棵）。'
                  ]
                }
              ]
            },
            {
              index: 3,
              stem: '长方形长 10 厘米，宽 4 厘米，周长是多少厘米？',
              studentAnswer: '10 + 4 = 14（厘米）',
              correctAnswer: '(10 + 4) × 2 = 28（厘米）',
              isCorrect: false,
              inWrongBook: true,
              box: { x: 0.06, y: 0.50, w: 0.88, h: 0.16 },
              methods: [
                {
                  label: '结果一',
                  title: '长方形周长计算解析',
                  concept: '核心概念：长方形的周长是它 4 条边的总长度，长方形的对边相等，有 2 条长和 2 条宽。',
                  steps: [
                    '1. 方法一：把长方形的 4 条边依次相加：10 + 4 + 10 + 4 = 28（厘米）。',
                    '2. 方法二：利用公式 周长 = (长 + 宽) × 2 = (10 + 4) × 2 = 28（厘米）。',
                    '3. 易错点：10 + 4 = 14 仅仅是一组长与宽的和（半周长），千万别忘记乘 2！'
                  ]
                },
                {
                  label: '结果二',
                  title: '分步先乘后加法',
                  concept: '分别算出两条长和两条宽的长度再相加：长 × 2 + 宽 × 2。',
                  steps: [
                    '1. 两条长：10 × 2 = 20（厘米）；两条宽：4 × 2 = 8（厘米）。',
                    '2. 总周长：20 + 8 = 28（厘米）。'
                  ]
                },
                {
                  label: '结果三',
                  title: '举一反三对照例题',
                  concept: '同样思路适用于花坛护栏：若长 86 米、宽 32 米，则周长 = (86 + 32) × 2 = 236（米）。',
                  steps: [
                    '1. 先算半周长：86 + 32 = 118（米）。',
                    '2. 再乘以 2：118 × 2 = 236（米）。'
                  ]
                }
              ]
            },
            {
              index: 4,
              stem: '商店运来 4 箱牛奶，每箱 24 盒，一共运来多少盒牛奶？',
              studentAnswer: '24 × 4 = 96（盒）',
              correctAnswer: '24 × 4 = 96（盒）',
              isCorrect: true,
              inWrongBook: false,
              box: { x: 0.06, y: 0.69, w: 0.88, h: 0.16 },
              methods: [
                {
                  label: '结果一',
                  title: '乘法应用题解析',
                  concept: '每份数 × 份数 = 总数。计算准确，解答非常规范！',
                  steps: [
                    '1. 每箱 24 盒，共有 4 箱：24 × 4 = 96（盒）。',
                    '2. 单位与答句完整正确，继续保持！'
                  ]
                }
              ]
            }
          ]
        },
        {
          pageIndex: 2,
          imageUrl: p2.pageDataUrl,
          cameraUrl: p2.cameraDataUrl,
          totalCount: 4,
          wrongCount: 2,
          questions: [
            {
              index: 1,
              stem: '已知 4.8 ÷ 1.6 = 3，若被除数与除数同时乘 5，商等于多少？',
              studentAnswer: '3 × 5 = 15',
              correctAnswer: '3',
              isCorrect: false,
              inWrongBook: true,
              box: { x: 0.06, y: 0.11, w: 0.88, h: 0.18 },
              methods: [
                {
                  label: '结果一',
                  title: '商不变性质核心解析',
                  concept: '被除数和除数同时乘或除以相同的非零数，商保持不变。',
                  steps: [
                    '1. 新算式为 (4.8 × 5) ÷ (1.6 × 5) = 24 ÷ 8 = 3。',
                    '2. 直接应用商不变性质即可判断商仍为 3，不会变成 15。'
                  ]
                }
              ]
            },
            {
              index: 2,
              stem: '除数由 0.24 扩大到 12，要使商不变，被除数应怎样变化？',
              studentAnswer: '加上 50',
              correctAnswer: '乘 50（扩大到原来的 50 倍）',
              isCorrect: false,
              inWrongBook: true,
              box: { x: 0.06, y: 0.33, w: 0.88, h: 0.18 },
              methods: [
                {
                  label: '结果一',
                  title: '倍数变化判断解析',
                  concept: '商不变规律针对的是“同时乘/除以相同倍数”，不是“同时加/减同一个数”。',
                  steps: [
                    '1. 计算除数变化倍数：12 ÷ 0.24 = 50。',
                    '2. 因此被除数必须同样“乘 50”，商才会保持不变。'
                  ]
                }
              ]
            }
          ]
        },
        {
          pageIndex: 3,
          imageUrl: p3.pageDataUrl,
          cameraUrl: p3.cameraDataUrl,
          totalCount: 3,
          wrongCount: 1,
          questions: [
            {
              index: 1,
              stem: '长方形花坛长 86 米，宽 32 米，四周护栏长多少米？',
              studentAnswer: '86 + 32 = 118（米）',
              correctAnswer: '(86 + 32) × 2 = 236（米）',
              isCorrect: false,
              inWrongBook: true,
              box: { x: 0.06, y: 0.11, w: 0.88, h: 0.18 },
              methods: [
                {
                  label: '结果一',
                  title: '长方形花坛护栏周长解析',
                  concept: '四周护栏总长即长方形的周长：(长 + 宽) × 2。',
                  steps: [
                    '1. 先算长与宽的和：86 + 32 = 118（米）。',
                    '2. 再乘以 2 得到四边总长：118 × 2 = 236（米）。'
                  ]
                }
              ]
            }
          ]
        }
      ]
    });
  }

  function buildMasteredSampleReport(overrides = {}) {
    const profile = D.getActiveStudentProfile();
    const nickname = overrides.studentName || profile.nickname || '威小小';
    const dt = overrides.diagnosedAt ? { full: overrides.diagnosedAt, ymd: overrides.date || D.offsetDateYmd(2), hm: overrides.time || '15:16' } : D.formatDateTimeNow();
    const p1 = D.getSampleSheetAsset('mastered_tree');

    return ensureReportAnalytics({
      id: overrides.id || 'diag_sample_mastered',
      sampleKey: 'sample_mastered',
      sourceType: 'sample',
      subjectTag: '数',
      subjectName: '数学',
      title: '两端种树类型 · 专项学情诊断',
      gradeLabel: overrides.gradeLabel || profile.grade || '小四',
      date: dt.ymd,
      time: dt.hm,
      diagnosedAt: dt.full,
      unfinished: false,
      addedToHomework: false,
      score: 96,
      beatPercent: 88,
      speechBubble: '全部掌握，真棒！',
      heroGreeting: `${nickname}同学，本次诊断知识点已全部掌握，继续保持冲刺哦！`,
      engineLabel: '威学AI 示范报告（本地预设样本）',
      knowledgePoints: [
        {
          id: 'kp_tree_both_ends',
          name: '两端种树类型',
          tags: ['难点', '易错点'],
          mastery: 100,
          delta: 0,
          status: 'mastered',
          statusLabel: '已掌握',
          strategyLabel: '巩固提升',
          errorReason: '全部作答正确，已熟练避开“单双侧”和“+1/-1”易错陷阱'
        }
      ],
      practiceMode: 'boost',
      practiceTitle: '精准提升练习',
      practiceSub: '太棒了！本次练习已经基本掌握，结合地区重点为你智能生成了加练题，快去巩固提升吧！',
      upliftSummary: '当前已 100% 掌握核心考纲模型，可继续挑战「封闭图形与一端不种」进阶变式题',
      errorBreakdown: [
        { key: 'concept', label: '概念理解偏差', pct: 0, count: 0, note: '完全理解“间隔数与棵数 +1/-1”的映射逻辑' },
        { key: 'formula', label: '公式与步骤漏步', pct: 0, count: 0, note: '“单侧 vs 两侧”翻倍步骤严谨，无任何漏步' },
        { key: 'reading', label: '审题条件遗漏', pct: 0, count: 0, note: '精准抓取“两端都种 / 两侧”等题干限制条件' },
        { key: 'calculation', label: '运算与书写习惯', pct: 0, count: 0, note: '3 道题全对，列式、单位与检验零失误' }
      ],
      dimensions: [
        { label: '概念理解', val: 96 },
        { label: '公式应用', val: 95 },
        { label: '运算准确', val: 98 },
        { label: '审题严谨', val: 94 },
        { label: '综合迁移', val: 90 }
      ],
      practiceQuestions: JSON.parse(JSON.stringify(PRACTICE_BANKS['两端种树类型'])),
      homeworkPages: [
        {
          pageIndex: 1,
          imageUrl: p1.pageDataUrl,
          cameraUrl: p1.cameraDataUrl,
          totalCount: 3,
          wrongCount: 0,
          questions: [
            {
              index: 1,
              stem: '在长 100 米的道路一旁每隔 5 米种一棵树（两端都种），共种几棵？',
              studentAnswer: '100 ÷ 5 + 1 = 21（棵）',
              correctAnswer: '21 棵',
              isCorrect: true,
              inWrongBook: false,
              box: { x: 0.06, y: 0.11, w: 0.88, h: 0.18 },
              methods: [
                {
                  label: '结果一',
                  title: '两端都种核心公式',
                  concept: '两端都种时，树的棵数比间隔数多 1。',
                  steps: [
                    '1. 先求间隔数：100 ÷ 5 = 20（个间隔）。',
                    '2. 再加 1 得总棵数：20 + 1 = 21（棵）。解答完全正确！'
                  ]
                }
              ]
            }
          ]
        }
      ]
    });
  }

  function buildDseMathSampleReport(overrides = {}) {
    const profile = D.getActiveStudentProfile();
    const nickname = overrides.studentName || profile.nickname || '威小小';
    const dt = overrides.diagnosedAt ? { full: overrides.diagnosedAt, ymd: overrides.date || D.offsetDateYmd(4), hm: overrides.time || '11:56' } : D.formatDateTimeNow();
    const p1 = D.getSampleSheetAsset('dse_math');

    return ensureReportAnalytics({
      id: overrides.id || 'diag_sample_dse_math',
      sampleKey: 'sample_dse_math',
      sourceType: 'sample',
      subjectTag: '数',
      subjectName: '数学',
      title: 'HKDSE 函数与三角函数综合诊断',
      gradeLabel: overrides.gradeLabel || profile.grade || '中六',
      date: dt.ymd,
      time: dt.hm,
      diagnosedAt: dt.full,
      unfinished: overrides.unfinished !== undefined ? overrides.unfinished : true,
      addedToHomework: false,
      score: 64,
      beatPercent: 52,
      speechBubble: '稳步冲星！',
      heroGreeting: `${nickname}同学，函数配方正负号是本次关键提分口，先攻克它就能稳冲 Level 5+！`,
      engineLabel: '威学AI 示范报告（本地预设样本）',
      knowledgePoints: [
        {
          id: 'kp_dse_quad',
          name: '二次函数配方法与最值',
          tags: ['DSE 必考', '易错点'],
          mastery: 35,
          delta: 8,
          status: 'weak',
          statusLabel: '高频易错',
          strategyLabel: '攻克薄弱点',
          errorReason: '配方补项后未同步减去常数项平方，导致顶点纵坐标符号出错'
        },
        {
          id: 'kp_dse_trig',
          name: '三角函数最小正周期与判别式',
          tags: ['难点'],
          mastery: 95,
          delta: 12,
          status: 'mastered',
          statusLabel: '已掌握',
          strategyLabel: '巩固提升',
          errorReason: '周期公式 T = 2π/|ω| 与判别式 Δ = b²-4ac 运用准确'
        }
      ],
      practiceMode: 'weak',
      practiceTitle: '举一反三练习',
      practiceSub: '针对 HKDSE 二次函数配方易错点已智能生成变式题，快去攻克冲星吧！',
      upliftSummary: '攻克「配方法加减恒等变形」符号易错点后，本卷知识掌握度可直接冲刺 90 分+',
      errorBreakdown: [
        { key: 'concept', label: '概念理解偏差', pct: 0, count: 0, note: '三角周期与二次方程判别式理解扎实' },
        { key: 'formula', label: '公式与步骤漏步', pct: 100, count: 1, note: '第 1 题配方补 +9 后漏写 -9，导致顶点纵坐标正负颠倒' },
        { key: 'reading', label: '审题条件遗漏', pct: 0, count: 0, note: '题目设问方向与最值要求抓取准确' },
        { key: 'calculation', label: '运算与书写习惯', pct: 0, count: 0, note: '建议用对称轴 x=-b/(2a) 代入 f(x) 做双向复核' }
      ],
      dimensions: [
        { label: '概念理解', val: 76 },
        { label: '公式应用', val: 58 },
        { label: '运算准确', val: 82 },
        { label: '审题严谨', val: 74 },
        { label: '综合迁移', val: 65 }
      ],
      practiceQuestions: JSON.parse(JSON.stringify(PRACTICE_BANKS['二次函数配方法与最值'])),
      homeworkPages: [
        {
          pageIndex: 1,
          imageUrl: p1.pageDataUrl,
          cameraUrl: p1.cameraDataUrl,
          totalCount: 3,
          wrongCount: 1,
          questions: [
            {
              index: 1,
              stem: '已知二次函数 f(x) = x² - 6x + 5，求其顶点坐标与最小值。',
              studentAnswer: 'f(x) = (x - 3)² + 4，顶点 (3, 4)',
              correctAnswer: 'f(x) = (x - 3)² - 4，顶点 (3, -4)，最小值 -4',
              isCorrect: false,
              inWrongBook: true,
              box: { x: 0.06, y: 0.11, w: 0.88, h: 0.22 },
              methods: [
                {
                  label: '结果一',
                  title: 'HKDSE 配方法标准步骤',
                  concept: '配方法口诀：加一半平方，立刻减一半平方，保持代数式恒等。',
                  steps: [
                    '1. 提取前两项并配常数：x² - 6x + 5 = (x² - 6x + 9) - 9 + 5。',
                    '2. 合并常数项：f(x) = (x - 3)² - 4。',
                    '3. 得出顶点坐标 (3, -4)，当 x = 3 时取得最小值 -4。'
                  ]
                },
                {
                  label: '结果二',
                  title: '对称轴代入校验法',
                  concept: '利用对称轴 x = -b / (2a) 快速验证顶点纵坐标。',
                  steps: [
                    '1. 对称轴 x = -(-6) / 2 = 3。',
                    '2. 代入原函数：f(3) = 9 - 18 + 5 = -4，与配方结果一致！'
                  ]
                }
              ]
            }
          ]
        }
      ]
    });
  }

  function buildEnglishSampleReport(overrides = {}) {
    const profile = D.getActiveStudentProfile();
    const nickname = overrides.studentName || profile.nickname || '威小小';
    const dt = overrides.diagnosedAt ? { full: overrides.diagnosedAt, ymd: overrides.date || D.offsetDateYmd(0), hm: overrides.time || '14:20' } : D.formatDateTimeNow();
    const p1 = D.getSampleSheetAsset('english_p1');

    return ensureReportAnalytics({
      id: overrides.id || 'diag_sample_english',
      sampleKey: 'sample_english',
      sourceType: 'sample',
      subjectTag: '英',
      subjectName: '英语',
      subjectMode: 'humanities',
      paperType: '英语语法与阅读综合练',
      title: '英语非谓语与主谓一致综合诊断',
      gradeLabel: overrides.gradeLabel || profile.grade || '中六',
      date: dt.ymd,
      time: dt.hm,
      diagnosedAt: dt.full,
      unfinished: true,
      addedToHomework: Boolean(overrides.addedToHomework),
      score: 52,
      beatPercent: 41,
      speechBubble: '语法再细心些！',
      heroGreeting: `${nickname}同学，阅读细节抓得很准！重点攻克「非谓语主被动」和「就近原则」就能稳冲高分～`,
      engineLabel: '威学AI 示范报告（本地预设样本）',
      strategyTip: '语法检查三步：先定主谓单复数（就近/就远），再判非谓语主动(doing)/被动(done)，最后查固定搭配。',
      upliftSummary: '修正分词主被动判断与 neither...nor 就近原则后，英语语法准确率预计可从 52 分提升至 86 分+',
      knowledgePoints: [
        {
          id: 'kp_en_nonfinite',
          name: '非谓语动词与主谓一致',
          tags: ['高频语法', '易错点'],
          mastery: 35,
          delta: 4,
          status: 'weak',
          statusLabel: '高频易错',
          strategyLabel: '攻克薄弱点',
          errorReason: '分词作状语时未判断逻辑主语的主被动关系，neither...nor 漏用就近原则'
        },
        {
          id: 'kp_en_reading',
          name: '阅读细节定位与改错',
          tags: ['基础必会'],
          mastery: 92,
          delta: 8,
          status: 'mastered',
          statusLabel: '已掌握',
          strategyLabel: '巩固提升',
          errorReason: '阅读因果定位准确，且成功识别并修正 fastly / 三单错误'
        }
      ],
      errorBreakdown: [
        { key: 'concept', label: '词法与时态误用', pct: 50, count: 1, note: '第 1 题逻辑主语 he 与 return 为主动关系，误用过去分词 Returned' },
        { key: 'method', label: '句法结构偏差', pct: 50, count: 1, note: '第 2 题 neither...nor 连接复数名词 sisters 时谓语应随就近主语用 are' },
        { key: 'reading', label: '语境线索遗漏', pct: 0, count: 0, note: '第 3 题阅读细节依据原文准确作答' },
        { key: 'norm', label: '拼写与中式表达', pct: 0, count: 0, note: '第 4 题准确修正了 fastly 与三单 runs' }
      ],
      stepFindings: [
        {
          qLabel: '第1题',
          pageIdx: 0,
          qIdx: 0,
          status: 'wrong',
          title: '分词作状语主被动误判',
          detail: '你填了 Returned（被动/已完成），但主句主语 he 与 return 之间是主动动作。',
          hitPoints: ['✓ 识别出此处需用非谓语形式作状语'],
          missPoints: ['✕ 逻辑主语 he 主动发出 return 动作，应填 Returning']
        },
        {
          qLabel: '第2题',
          pageIdx: 0,
          qIdx: 1,
          status: 'wrong',
          title: '主谓一致「就近原则」漏用',
          detail: 'neither Tom nor his sisters 中，离谓语最近的是复数名词 his sisters。',
          hitPoints: ['✓ 判断出句子为一般现在时'],
          missPoints: ['✕ 误按前面单数 Tom 用 is，应遵循就近原则填 are']
        }
      ],
      typeStats: [
        { label: '语法填空', total: 2, correct: 0 },
        { label: '阅读问答', total: 1, correct: 1 },
        { label: '短句改错', total: 1, correct: 1 }
      ],
      dimensions: [
        { label: '词汇搭配', val: 74 },
        { label: '语法句法', val: 42 },
        { label: '细节定位', val: 88 },
        { label: '语境推理', val: 68 },
        { label: '表达地道度', val: 78 }
      ],
      practiceMode: 'weak',
      practiceTitle: '英语语法变式专项练',
      practiceSub: '针对非谓语主被动与就近原则易错点智能匹配了全英文变式题，练完立即更新掌握度！',
      practiceQuestions: JSON.parse(JSON.stringify(PRACTICE_BANKS['非谓语动词与主谓一致'])),
      homeworkPages: [
        {
          pageIndex: 1,
          imageUrl: p1.pageDataUrl,
          cameraUrl: p1.cameraDataUrl,
          totalCount: 4,
          wrongCount: 2,
          questions: [
            {
              index: 1,
              qType: '语法填空',
              stem: '____ (Return) home after school, he found his puppy waiting at the door.',
              studentAnswer: 'Returned',
              correctAnswer: 'Returning',
              isCorrect: false,
              inWrongBook: true,
              box: { x: 0.06, y: 0.11, w: 0.88, h: 0.16 },
              methods: [{ label: '结果一', title: '现在分词作时间状语', concept: '看逗号后主语 he 是否主动发出 return 动作。', steps: ['1. 主语是 he，动作是 return（他回家，为主动关系）。', '2. 主动用现在分词 Returning，置于句首首字母大写。'] }]
            },
            {
              index: 2,
              qType: '语法填空',
              stem: 'Neither Tom nor his sisters ____ (be) interested in video games.',
              studentAnswer: 'is',
              correctAnswer: 'are',
              isCorrect: false,
              inWrongBook: true,
              box: { x: 0.06, y: 0.30, w: 0.88, h: 0.16 },
              methods: [{ label: '结果一', title: 'neither...nor 就近原则', concept: '谓语动词单复数与 nor 后最近的主语保持一致。', steps: ['1. nor 后面是复数名词 his sisters。', '2. 一般现在时复数主语搭配 are。'] }]
            },
            {
              index: 3,
              qType: '阅读问答',
              stem: 'Why did the author prefer walking to school?',
              studentAnswer: 'Because it saves energy and keeps him healthy.',
              correctAnswer: 'Because it saves energy and keeps him healthy.',
              isCorrect: true,
              inWrongBook: false,
              box: { x: 0.06, y: 0.49, w: 0.88, h: 0.16 },
              methods: [{ label: '结果一', title: '细节定位完整准确', concept: '准确提取原文两大原因，用词完整。', steps: ['✓ 答案完整切中要点。'] }]
            },
            {
              index: 4,
              qType: '短句改错',
              stem: 'Correct the sentence: "He run to me fastly every day."',
              studentAnswer: 'He runs to me fast every day.',
              correctAnswer: 'He runs to me fast every day.',
              isCorrect: true,
              inWrongBook: false,
              box: { x: 0.06, y: 0.68, w: 0.88, h: 0.16 },
              methods: [{ label: '结果一', title: '三单与副词纠错正确', concept: '同时修正了 runs 与副词 fast（无 fastly）。', steps: ['✓ 纠错全部正确。'] }]
            }
          ]
        }
      ]
    });
  }

  function buildPhysicsSampleReport(overrides = {}) {
    const profile = D.getActiveStudentProfile();
    const nickname = overrides.studentName || profile.nickname || '威小小';
    const dt = overrides.diagnosedAt ? { full: overrides.diagnosedAt, ymd: overrides.date || D.offsetDateYmd(0), hm: overrides.time || '16:10' } : D.formatDateTimeNow();
    const p1 = D.getSampleSheetAsset('physics_p1');

    return ensureReportAnalytics({
      id: overrides.id || 'diag_sample_physics',
      sampleKey: 'sample_physics',
      sourceType: 'sample',
      subjectTag: '物',
      subjectName: '物理',
      subjectMode: 'stem',
      paperType: '力学与实验专项诊断卷',
      title: '物理牛顿第二定律与实验变量诊断',
      gradeLabel: overrides.gradeLabel || profile.grade || '中六',
      date: dt.ymd,
      time: dt.hm,
      diagnosedAt: dt.full,
      unfinished: true,
      addedToHomework: Boolean(overrides.addedToHomework),
      score: 42,
      beatPercent: 36,
      speechBubble: '先画受力图！',
      heroGreeting: `${nickname}同学，斜面受力判断不错！注意列牛二方程前必须先求「合外力」，实验别漏控制变量～`,
      engineLabel: '威学AI 示范报告（本地预设样本）',
      strategyTip: '力学解题口诀：一重二弹三摩擦，先画受力图算合外力 F合，再代 a = F合 / m，最后统一国际单位！',
      upliftSummary: '补齐「合外力 F合 = F - f」减摩擦步骤并牢记实验控制变量法后，物理掌握度可直接提升至 82 分+',
      knowledgePoints: [
        {
          id: 'kp_phy_fnet',
          name: '牛顿第二定律与控制变量实验',
          tags: ['核心主干', '高频易错'],
          mastery: 28,
          delta: 0,
          status: 'weak',
          statusLabel: '高频易错',
          strategyLabel: '攻克薄弱点',
          errorReason: '列式 a=F/m 时漏减阻力求合外力；探究 a 与 m 关系时误控速度不变'
        },
        {
          id: 'kp_phy_slope',
          name: '斜面受力方向判断',
          tags: ['基础必会'],
          mastery: 94,
          delta: 6,
          status: 'mastered',
          statusLabel: '已掌握',
          strategyLabel: '巩固提升',
          errorReason: '重力、支持力与沿斜面向上的滑动摩擦力方向判断准确'
        }
      ],
      errorBreakdown: [
        { key: 'concept', label: '物理概念混淆', pct: 50, count: 1, note: '第 3 题把“控制合外力 F 不变”误答成“控制速度不变”' },
        { key: 'method', label: '公式与受力漏画', pct: 50, count: 1, note: '第 1 题未先画受力分析求合外力 F合 = F - f，直接用单力 10N 代入' },
        { key: 'reading', label: '隐含条件/图像漏读', pct: 0, count: 0, note: '题干“粗糙水平面”暗示存在摩擦力，解题时被忽略' },
        { key: 'norm', label: '单位换算与计算失误', pct: 0, count: 0, note: '单位 m/s² 书写规范，数值计算无误' }
      ],
      stepFindings: [
        {
          qLabel: '第1题',
          pageIdx: 0,
          qIdx: 0,
          status: 'wrong',
          title: '漏减滑动摩擦力（未求合外力）',
          detail: '你的列式 a = 10/2 = 5 m/s² 忽略了粗糙水平面的阻力 f = 4N。',
          hitPoints: ['✓ 正确写出加速度单位 m/s²', '✓ 记住牛二基本结构 a = F/m'],
          missPoints: ['✕ 遗漏合外力合成：F合 = F - f = 10N - 4N = 6N', '✕ 正确加速度应为 a = 6 / 2 = 3 m/s²']
        },
        {
          qLabel: '第3题',
          pageIdx: 0,
          qIdx: 2,
          status: 'wrong',
          title: '探究实验「控制变量」对象错误',
          detail: '探究加速度 a 与质量 m 的反比关系，唯一变量是 m，其余影响因素须保持不变。',
          hitPoints: ['✓ 意识到实验需要控制某物理量不变'],
          missPoints: ['✕ 应控制「小车所受合外力 F」不变，而非速度不变']
        }
      ],
      typeStats: [
        { label: '计算应用题', total: 1, correct: 0 },
        { label: '受力分析题', total: 1, correct: 1 },
        { label: '实验探究题', total: 1, correct: 0 }
      ],
      dimensions: [
        { label: '物理概念', val: 58 },
        { label: '受力/过程建模', val: 44 },
        { label: '公式推导', val: 48 },
        { label: '实验与读图', val: 38 },
        { label: '单位与计算', val: 84 }
      ],
      practiceMode: 'weak',
      practiceTitle: '物理力学变式巩固练',
      practiceSub: '聚焦牛顿第二定律合外力计算与控制变量实验，做对 2 题即可显著拉高掌握度！',
      practiceQuestions: JSON.parse(JSON.stringify(PRACTICE_BANKS['牛顿第二定律与控制变量实验'])),
      homeworkPages: [
        {
          pageIndex: 1,
          imageUrl: p1.pageDataUrl,
          cameraUrl: p1.cameraDataUrl,
          totalCount: 3,
          wrongCount: 2,
          questions: [
            {
              index: 1,
              qType: '计算应用题',
              stem: '质量 m = 2kg 的物体置于粗糙水平面上，受水平拉力 F = 10N，f = 4N，求加速度 a。',
              studentAnswer: 'a = F / m = 10 / 2 = 5 m/s²',
              correctAnswer: 'F合 = 10 - 4 = 6N，a = 6 / 2 = 3 m/s²',
              isCorrect: false,
              inWrongBook: true,
              box: { x: 0.06, y: 0.11, w: 0.88, h: 0.22 },
              methods: [{ label: '结果一', title: '先受力求合外力再求加速度', concept: '牛顿第二定律中的 F 必须是物体所受合外力。', steps: ['1. 水平方向受拉力 F=10N 与阻力 f=4N，故 F合 = 10 - 4 = 6N。', '2. 代入牛顿第二定律：a = F合 / m = 6 / 2 = 3 m/s²。'] }]
            },
            {
              index: 2,
              qType: '受力分析题',
              stem: '一物体沿斜面匀速下滑，画出物体所受重力和摩擦力的方向关系。',
              studentAnswer: '重力竖直向下，滑动摩擦力沿斜面向上，与支持力合力平衡重力。',
              correctAnswer: '重力竖直向下，滑动摩擦力沿斜面向上，三力合力为零。',
              isCorrect: true,
              inWrongBook: false,
              box: { x: 0.06, y: 0.38, w: 0.88, h: 0.22 },
              methods: [{ label: '结果一', title: '平衡态受力判断准确', concept: '匀速下滑即平衡态，摩擦力阻碍相对运动沿斜面向上。', steps: ['✓ 方向与平衡关系阐述完整。'] }]
            },
            {
              index: 3,
              qType: '实验探究题',
              stem: '探究加速度与质量关系实验中，应保持什么物理量不变？',
              studentAnswer: '保持小车速度不变',
              correctAnswer: '保持小车所受合外力 F（钩码/槽码拉力）不变',
              isCorrect: false,
              inWrongBook: true,
              box: { x: 0.06, y: 0.65, w: 0.88, h: 0.22 },
              methods: [{ label: '结果一', title: '控制变量法核心原则', concept: '探究 a 与 m 关系时，必须控制合外力 F 不变。', steps: ['1. 平衡摩擦力后，保持悬挂槽码质量（即拉力 F）不变。', '2. 仅改变小车质量 m 并测量对应加速度 a。'] }]
            }
          ]
        }
      ]
    });
  }

  function buildHistorySampleReport(overrides = {}) {
    const profile = D.getActiveStudentProfile();
    const nickname = overrides.studentName || profile.nickname || '威小小';
    const dt = overrides.diagnosedAt ? { full: overrides.diagnosedAt, ymd: overrides.date || D.offsetDateYmd(0), hm: overrides.time || '19:15' } : D.formatDateTimeNow();
    const p1 = D.getSampleSheetAsset('history_p1');

    return ensureReportAnalytics({
      id: overrides.id || 'diag_sample_history',
      sampleKey: 'sample_history',
      sourceType: 'sample',
      subjectTag: '史',
      subjectName: '历史',
      subjectMode: 'humanities',
      paperType: '历史材料解析综合卷',
      title: '中国近现代史材料解析与采分诊断',
      gradeLabel: overrides.gradeLabel || profile.grade || '中六',
      date: dt.ymd,
      time: dt.hm,
      diagnosedAt: dt.full,
      unfinished: true,
      addedToHomework: Boolean(overrides.addedToHomework),
      score: 68,
      beatPercent: 60,
      speechBubble: '注意采分角度！',
      heroGreeting: `${nickname}同学，史实记忆很扎实！第 1 道材料大题已拿到背景分，补齐「根本局限性」采分点就能拿满分～`,
      engineLabel: '威学AI 示范报告（本地预设样本）',
      strategyTip: '历史材料题答题模板：看分值定条数，按「背景原因 + 核心举措 + 历史影响/局限」分点用专业术语作答。',
      upliftSummary: '掌握材料题“背景+局限性”双维踩分结构后，历史主观题得分率预计可由 68 分提升至 90 分+',
      knowledgePoints: [
        {
          id: 'kp_his_yangwu',
          name: '近代化探索材料剖析与采分规范',
          tags: ['材料大题', '采分缺漏'],
          mastery: 55,
          delta: 5,
          status: 'improve',
          statusLabel: '查漏补缺',
          strategyLabel: '攻克薄弱点',
          errorReason: '主观材料题漏答第二问「历史局限性」（未触及封建制度根基），被扣一半步骤分'
        },
        {
          id: 'kp_his_wusi',
          name: '五四运动与近代史重要时间轴',
          tags: ['核心史实'],
          mastery: 96,
          delta: 10,
          status: 'mastered',
          statusLabel: '已掌握',
          strategyLabel: '巩固提升',
          errorReason: '事件导火索、时间节点及新民主主义革命开端等关键术语踩点精准'
        }
      ],
      errorBreakdown: [
        { key: 'concept', label: '史实记忆偏差', pct: 0, count: 0, note: '历史事件时间、人物与核心史实记忆准确' },
        { key: 'method', label: '材料信息提取不足', pct: 35, count: 1, note: '第 1 题未逐句拆解设问中的“及其历史局限性”第二层要求' },
        { key: 'reading', label: '采分角度/术语缺失', pct: 65, count: 1, note: '缺少“中体西用”“未改变封建制度”等阅卷核心关键词' },
        { key: 'norm', label: '因果与时空错位', pct: 0, count: 0, note: '历史因果顺序与时空节点把握清晰' }
      ],
      stepFindings: [
        {
          qLabel: '第1题',
          pageIdx: 0,
          qIdx: 0,
          status: 'partial',
          title: '材料大题漏答第二问「历史局限性」（得 3/6 分）',
          detail: '你准确答出了兴起背景与目的，但遗漏了题干后半句“及其历史局限性”。',
          hitPoints: ['✓ 踩中背景点：内忧外患（两次鸦片战争与太平天国）', '✓ 踩中目的点：维护清政府统治，兴办军事与民用工业'],
          missPoints: ['✕ 遗漏局限性点：仅学西方先进技术（中体西用），未变革腐朽的封建政治制度']
        },
        {
          qLabel: '第2题',
          pageIdx: 0,
          qIdx: 1,
          status: 'highlight',
          title: '专业术语踩点满分示范',
          detail: '准确写出“巴黎和会外交失败”与“新民主主义革命开端”，表述简练有力。',
          hitPoints: ['✓ 导火索与转折意义双点全命中'],
          missPoints: []
        }
      ],
      typeStats: [
        { label: '材料分析大题', total: 1, correct: 0 },
        { label: '简答题', total: 1, correct: 1 },
        { label: '选择题', total: 1, correct: 1 }
      ],
      dimensions: [
        { label: '史料实证', val: 64 },
        { label: '时空观念', val: 88 },
        { label: '因果解释', val: 72 },
        { label: '术语规范', val: 58 },
        { label: '辩证理解', val: 60 }
      ],
      practiceMode: 'weak',
      practiceTitle: '史料拆解与采分规范练',
      practiceSub: '围绕历史材料题审问分层与核心术语踩点命制变式题，帮你把材料大题拿满！',
      practiceQuestions: JSON.parse(JSON.stringify(PRACTICE_BANKS['近代化探索材料剖析与采分规范'])),
      homeworkPages: [
        {
          pageIndex: 1,
          imageUrl: p1.pageDataUrl,
          cameraUrl: p1.cameraDataUrl,
          totalCount: 3,
          wrongCount: 1,
          questions: [
            {
              index: 1,
              qType: '材料分析大题',
              stem: '结合材料与所学，概括洋务运动兴起的历史背景及其历史局限性（6分）。',
              studentAnswer: '内忧外患背景下，清政府为维护统治兴办军事与民用工业。',
              correctAnswer: '背景：内忧外患，清政府为维护统治掀起“自强/求富”运动；局限：只学西方器物技术（中体西用），未变革封建制度，未能使中国走上富强道路。',
              isCorrect: false,
              scoreStatus: 'partial',
              inWrongBook: true,
              box: { x: 0.06, y: 0.11, w: 0.88, h: 0.24 },
              methods: [{ label: '结果一', title: '材料题“双问拆分”采分解析', concept: '先圈出设问中的两个并列问项：①历史背景 ②历史局限性。', steps: ['1. 背景与目的（3分）：内忧外患，为维护清朝统治师夷长技。', '2. 局限性（3分）：仅停留在学习西方器物技术层面，未触动封建政治制度根基。'] }]
            },
            {
              index: 2,
              qType: '简答题',
              stem: '简述五四运动爆发的直接导火索及其历史转折意义（4分）。',
              studentAnswer: '巴黎和会中国外交失败；标志着新民主主义革命开端。',
              correctAnswer: '直接导火索：巴黎和会中国外交失败；历史意义：中国新民主主义革命的开端。',
              isCorrect: true,
              inWrongBook: false,
              box: { x: 0.06, y: 0.40, w: 0.88, h: 0.22 },
              methods: [{ label: '结果一', title: '满分采分示范', concept: '关键词精准无冗余。', steps: ['✓ 导火索与转折意义全部命中。'] }]
            },
            {
              index: 3,
              qType: '选择题',
              stem: '标志着中国近代史开端的历史事件是？',
              studentAnswer: 'B. 鸦片战争',
              correctAnswer: 'B. 鸦片战争',
              isCorrect: true,
              inWrongBook: false,
              box: { x: 0.06, y: 0.68, w: 0.88, h: 0.20 },
              methods: [{ label: '结果一', title: '基础史实准确', concept: '1840年鸦片战争是中国近代史的开端。', steps: ['✓ 作答正确。'] }]
            }
          ]
        }
      ]
    });
  }


  D.PRACTICE_BANKS = PRACTICE_BANKS;
  D.getFallbackPracticeBank = getFallbackPracticeBank;
  D.clampPct = clampPct;
  D.buildTruthfulThinkingTrace = buildTruthfulThinkingTrace;
  D.ensureReportAnalytics = ensureReportAnalytics;
  D.buildWeakSampleReport = buildWeakSampleReport;
  D.buildMasteredSampleReport = buildMasteredSampleReport;
  D.buildDseMathSampleReport = buildDseMathSampleReport;
  D.buildEnglishSampleReport = buildEnglishSampleReport;
  D.buildPhysicsSampleReport = buildPhysicsSampleReport;
  D.buildHistorySampleReport = buildHistorySampleReport;
})(window);
