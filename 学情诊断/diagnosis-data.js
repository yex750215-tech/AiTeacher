/**
 * 学情诊断核心数据引擎、仿手写多页作业画布生成器、诊断记录持久化与 AI 深度诊断适配器
 * (学情诊断/diagnosis-data.js)
 */
(function (global) {
  'use strict';

  const STORAGE_DIAG_HISTORY_KEY = 'weixue_diagnosis_history_v1';

  const SUBJECT_META = {
    '语文': {
      name: '语文',
      tag: '语',
      mode: 'humanities',
      dimensions: ['字词规范', '文本提取', '概括归纳', '赏析表达', '逻辑条理'],
      errorLabels: ['基础字词偏差', '文本定位漏读', '采分术语缺失', '表述与书写规范'],
      defaultTip: '阅读主观题口诀：先定位原文区间，再按「手法 + 内容 + 情感/主旨」分点作答'
    },
    '数学': {
      name: '数学',
      tag: '数',
      mode: 'stem',
      dimensions: ['概念理解', '公式应用', '运算准确', '审题严谨', '综合迁移'],
      errorLabels: ['概念理解偏差', '公式与步骤漏步', '审题条件遗漏', '运算与规范习惯'],
      defaultTip: '解题复核口诀：看清已知限制条件（非零/单位/区间），逆推验算关键步'
    },
    '英语': {
      name: '英语',
      tag: '英',
      mode: 'humanities',
      dimensions: ['词汇搭配', '语法句法', '细节定位', '语境推理', '表达地道度'],
      errorLabels: ['词法与时态误用', '句法结构偏差', '语境线索遗漏', '拼写与中式表达'],
      defaultTip: '语法检查三步：先定主谓单复数，再查时态语态，最后核对固定搭配与介词'
    },
    '物理': {
      name: '物理',
      tag: '物',
      mode: 'stem',
      dimensions: ['物理概念', '受力/过程建模', '公式推导', '实验与读图', '单位与计算'],
      errorLabels: ['物理概念混淆', '公式与受力漏画', '隐含条件/图像漏读', '单位换算与计算失误'],
      defaultTip: '力学解题口诀：一重二弹三摩擦，先画受力图再列牛顿第二定律或守恒式'
    },
    '化学': {
      name: '化学',
      tag: '化',
      mode: 'stem',
      dimensions: ['元素性质', '方程式规范', '实验探究', '守恒计算', '微观迁移'],
      errorLabels: ['物质性质混淆', '方程式配平/条件遗漏', '实验现象与装置误读', '守恒计算与符号失误'],
      defaultTip: '化学方程式四查：查反应物生成物、查配平系数、查反应条件（△/点燃）、查 ↑/↓ 符号'
    },
    '生物': {
      name: '生物',
      tag: '生',
      mode: 'humanities',
      dimensions: ['生命观念', '实验变量控制', '图表曲线解读', '术语精准度', '综合推导'],
      errorLabels: ['生理概念偏差', '实验对照/变量失误', '坐标曲线误读', '专业术语踩点缺失'],
      defaultTip: '生物实验答题：紧扣「单一变量原则 + 对照原则」，结论必须直接回应实验目的'
    },
    '历史': {
      name: '历史',
      tag: '史',
      mode: 'humanities',
      dimensions: ['史料实证', '时空观念', '因果解释', '术语规范', '辩证理解'],
      errorLabels: ['史实记忆偏差', '材料信息提取不足', '采分角度/术语缺失', '因果与时空错位'],
      defaultTip: '历史材料题模板：先从材料找时代背景，再按「政治 / 经济 / 思想文化」分条踩点'
    },
    '地理': {
      name: '地理',
      tag: '地',
      mode: 'humanities',
      dimensions: ['区域定位', '图表等值线判读', '自然规律推理', '人地区位分析', '术语表达'],
      errorLabels: ['区位/成因原理混淆', '经纬/等值线读图遗漏', '自然与人文要素不全', '地理专业术语不规范'],
      defaultTip: '地理综合题套路：自然看「地形·气候·水源·土壤」，人文看「市场·交通·政策·技术」'
    }
  };

  function getSubjectMeta(subjectHint) {
    const s = String(subjectHint || '').trim();
    if (SUBJECT_META[s]) return SUBJECT_META[s];
    const keys = Object.keys(SUBJECT_META);
    const hit = keys.find(k => s.includes(k) || SUBJECT_META[k].tag === s);
    return SUBJECT_META[hit || '数学'];
  }

  function getActiveStudentProfile() {
    if (global.StudyProfile && typeof global.StudyProfile.getUserProfile === 'function') {
      return global.StudyProfile.getUserProfile();
    }
    return {
      nickname: '威小小',
      examSystem: '香港DSE考试体系',
      grade: '中六'
    };
  }

  function formatDateYmd(d) {
    const dt = d instanceof Date ? d : new Date(d || Date.now());
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatDateZh(ymd) {
    const m = String(ymd || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) return String(ymd || '今天');
    return `${m[1]}年${Number(m[2])}月${Number(m[3])}日`;
  }

  function formatDateTimeNow() {
    const now = new Date();
    const ymd = formatDateYmd(now);
    const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return { ymd, hm, full: `${ymd} ${hm}` };
  }

  function offsetDateYmd(daysAgo) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - Number(daysAgo || 0));
    return formatDateYmd(d);
  }

  /* ==================== 1. 仿真实作业/试卷画布生成器 ==================== */
  function drawPaperLines(ctx, w, h, lines, opts = {}) {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, opts.bgTop || '#f5f6fa');
    grad.addColorStop(0.5, opts.bgMid || '#ffffff');
    grad.addColorStop(1, opts.bgBot || '#ebeef5');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 纸张装订阴影与细网格/横线
    const shade = ctx.createLinearGradient(0, 0, 48, 0);
    shade.addColorStop(0, 'rgba(30, 41, 59, 0.14)');
    shade.addColorStop(1, 'rgba(30, 41, 59, 0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 48, h);

    if (opts.lined !== false) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1.4;
      for (let y = 120; y < h - 60; y += 64) {
        ctx.beginPath();
        ctx.moveTo(52, y);
        ctx.lineTo(w - 48, y);
        ctx.stroke();
      }
    }

    if (opts.header) {
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 32px "Microsoft YaHei", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(opts.header, w / 2, 74);
      ctx.textAlign = 'left';
    }

    let cursorY = opts.header ? 148 : 112;
    (lines || []).forEach(line => {
      if (line.gap) {
        cursorY += line.gap;
        return;
      }
      ctx.save();
      ctx.font = line.font || (line.hand ? 'italic 500 32px "Segoe Print", "KaiTi", cursive' : '500 28px "Microsoft YaHei", sans-serif');
      ctx.fillStyle = line.color || (line.hand ? '#1e3a8a' : '#1e293b');
      ctx.fillText(line.text || '', line.x || 72, cursorY);
      ctx.restore();
      cursorY += line.step || 56;
    });
  }

  function wrapPaperInDesk(paperCanvas) {
    const cw = 1600;
    const ch = 1200;
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, cw, ch);
    bg.addColorStop(0, '#c8c3b8');
    bg.addColorStop(0.5, '#d6d1c6');
    bg.addColorStop(1, '#b1aaa0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);

    ctx.fillStyle = '#1b1d24';
    ctx.fillRect(0, 0, 420, 820);

    ctx.save();
    ctx.translate(820, 560);
    ctx.rotate(0.02);
    ctx.shadowColor = 'rgba(15, 23, 42, 0.36)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetX = 8;
    ctx.shadowOffsetY = 16;
    ctx.drawImage(paperCanvas, -410, -490, 800, 990);
    ctx.restore();
    return c.toDataURL('image/jpeg', 0.88);
  }

  function buildPaperAsset(header, lines, opts = {}) {
    const pw = 960;
    const ph = 1220;
    const pCanvas = document.createElement('canvas');
    pCanvas.width = pw;
    pCanvas.height = ph;
    const pctx = pCanvas.getContext('2d');
    drawPaperLines(pctx, pw, ph, lines, { header, ...opts });
    return {
      pageDataUrl: pCanvas.toDataURL('image/jpeg', 0.9),
      cameraDataUrl: wrapPaperInDesk(pCanvas)
    };
  }

  const assetCache = {};
  function getSampleSheetAsset(key) {
    if (assetCache[key]) return assetCache[key];

    if (key === 'modal_preview') {
      assetCache[key] = buildPaperAsset('综合练习《新目标检测》数学检测卷', [
        { text: '1. 直接写出得数：' },
        { text: '   5.6 - 3.6 = 2        1.5 - 0.7 = 0.8', hand: true },
        { text: '   23 × 4 × 25 = 134    7.9 + 0.8 = 8.7', hand: true, color: '#dc2626' },
        { text: '   0.26 + 0.54 = 0.8    125 × 80 ÷ 8 = 1250', hand: true },
        { gap: 18 },
        { text: '2. 由 5 个十、3 个十分之一和 2 个百分之一组成的数是 ( 50.32 )', hand: false },
        { text: '3. 1 张 A4 纸厚 0.01cm，1000 张 A4 纸厚 ( 10 ) cm。' },
        { gap: 18 },
        { text: '4. 把 3.6 的小数点向左移动两位，这个小数会 ( A )' },
        { text: '   A. 缩小到原来的 1/100   B. 扩大到原来的 100 倍' },
        { gap: 18 },
        { text: '5. 两数相除商是 1.2，被除数与除数同乘 6，商是 ( 7.2 )', hand: true, color: '#dc2626' },
        { text: '6. 从左面观察组合正方体，形状与其他三个不同的是 ( B )' }
      ], { lined: false });
      return assetCache[key];
    }

    if (key === 'weak_p1') {
      assetCache[key] = buildPaperAsset('数学综合练习（第 1 页）', [
        { text: '1. 题目：一本故事书有 86 页，小明已经看了 32 页，还剩多少页没看？' },
        { text: '   作答：86 + 32 = 118（页）   答：还剩 118 页没看。', hand: true, color: '#b91c1c' },
        { gap: 22 },
        { text: '2. 题目：果园里有梨树 28 棵，桃树的棵数是梨树的 3 倍，桃树有多少棵？' },
        { text: '   作答：28 ÷ 3 = 9（棵）……1（棵）   答：桃树有 9 棵。', hand: true, color: '#b91c1c' },
        { gap: 22 },
        { text: '3. 题目：长方形长 10 厘米，宽 4 厘米，周长是多少厘米？' },
        { text: '   作答：10 + 4 = 14（厘米）   答：周长是 14 厘米。', hand: true, color: '#b91c1c' },
        { gap: 22 },
        { text: '4. 题目：商店运来 4 箱牛奶，每箱 24 盒，一共运来多少盒牛奶？' },
        { text: '   作答：24 × 4 = 96（盒）   答：一共运来 96 盒牛奶。', hand: true, color: '#15803d' }
      ]);
      return assetCache[key];
    }

    if (key === 'weak_p2') {
      assetCache[key] = buildPaperAsset('小数除法商的变化规律（第 2 页）', [
        { text: '1. 已知 4.8 ÷ 1.6 = 3，若被除数与除数同乘 5，商等于？' },
        { text: '   作答：3 × 5 = 15', hand: true, color: '#b91c1c' },
        { gap: 24 },
        { text: '2. 除数由 0.24 扩大到 12，要使商不变，被除数应怎样变化？' },
        { text: '   作答：加上 50', hand: true, color: '#b91c1c' },
        { gap: 24 },
        { text: '3. 计算：3.6 ÷ 0.12 = ( 30 )', hand: true, color: '#15803d' },
        { gap: 24 },
        { text: '4. 小明买 0.5 千克苹果花了 4.5 元，每千克苹果多少钱？' },
        { text: '   作答：4.5 ÷ 0.5 = 9（元）', hand: true, color: '#15803d' }
      ]);
      return assetCache[key];
    }

    if (key === 'weak_p3') {
      assetCache[key] = buildPaperAsset('几何与混合运算检测（第 3 页）', [
        { text: '1. 长方形花坛长 86 米，宽 32 米，四周护栏长多少米？' },
        { text: '   作答：86 + 32 = 118（米）', hand: true, color: '#b91c1c' },
        { gap: 24 },
        { text: '2. 正方形边长 20 米，它的周长是多少米？' },
        { text: '   作答：20 × 4 = 80（米）', hand: true, color: '#15803d' },
        { gap: 24 },
        { text: '3. 简便运算：25 × 16 = 25 × 4 × 4 = 400', hand: true, color: '#15803d' }
      ]);
      return assetCache[key];
    }

    if (key === 'mastered_tree') {
      assetCache[key] = buildPaperAsset('两端种树类型 · 专项训练', [
        { text: '1. 在长 100 米的道路一旁每隔 5 米种一棵树（两端都种），共种几棵？' },
        { text: '   作答：100 ÷ 5 + 1 = 21（棵）  ✓', hand: true, color: '#15803d' },
        { gap: 28 },
        { text: '2. 在 60 米走廊两侧每隔 4 米摆一盆花（两端都摆），共需几盆？' },
        { text: '   作答：(60 ÷ 4 + 1) × 2 = 32（盆）  ✓', hand: true, color: '#15803d' },
        { gap: 28 },
        { text: '3. 马路一侧有 15 根电线杆（两端均有），间距 20 米，路长多少米？' },
        { text: '   作答：(15 - 1) × 20 = 280（米）  ✓', hand: true, color: '#15803d' }
      ]);
      return assetCache[key];
    }

    if (key === 'dse_math') {
      assetCache[key] = buildPaperAsset('HKDSE 数学必修 · 函数与三角诊断卷', [
        { text: '1. 已知二次函数 f(x) = x² - 6x + 5，求其顶点坐标与最小值。' },
        { text: '   作答：f(x) = (x - 3)² + 4，顶点 (3, 4)', hand: true, color: '#b91c1c' },
        { gap: 26 },
        { text: '2. 已知函数 g(x) = sin(2x + π/3)，求其最小正周期 T。' },
        { text: '   作答：T = 2π / 2 = π  ✓', hand: true, color: '#15803d' },
        { gap: 26 },
        { text: '3. 若方程 x² - 4x + k = 0 有两个相等实根，求 k 的值。' },
        { text: '   作答：Δ = (-4)² - 4k = 0  ⇒  k = 4  ✓', hand: true, color: '#15803d' }
      ]);
      return assetCache[key];
    }

    if (key === 'english_p1') {
      assetCache[key] = buildPaperAsset('English Grammar & Reading Practice', [
        { text: '1. ____ (Return) home after school, he found his puppy waiting at the door.' },
        { text: '   Ans: Returned', hand: true, color: '#b91c1c' },
        { gap: 22 },
        { text: '2. Neither Tom nor his sisters ____ (be) interested in video games.' },
        { text: '   Ans: is', hand: true, color: '#b91c1c' },
        { gap: 22 },
        { text: '3. Reading Q: Why did the author prefer walking to school?' },
        { text: '   Ans: Because it saves energy and keeps him healthy.  ✓', hand: true, color: '#15803d' },
        { gap: 22 },
        { text: '4. Correct the sentence: "He run to me fastly every day."' },
        { text: '   Ans: He runs to me fast every day.  ✓', hand: true, color: '#15803d' }
      ]);
      return assetCache[key];
    }

    if (key === 'physics_p1') {
      assetCache[key] = buildPaperAsset('物理力学与牛顿定律专项诊断卷', [
        { text: '1. 质量 m = 2kg 的物体置于粗糙水平面上，受水平拉力 F = 10N，f = 4N，求加速度 a。' },
        { text: '   作答：a = F / m = 10 / 2 = 5 m/s²', hand: true, color: '#b91c1c' },
        { gap: 24 },
        { text: '2. 一物体沿斜面匀速下滑，画出物体所受重力和摩擦力的方向关系。' },
        { text: '   作答：重力竖直向下，滑动摩擦力沿斜面向上，与支持力合力平衡重力。✓', hand: true, color: '#15803d' },
        { gap: 24 },
        { text: '3. 探究加速度与质量关系实验中，应保持什么物理量不变？' },
        { text: '   作答：保持小车速度不变', hand: true, color: '#b91c1c' }
      ]);
      return assetCache[key];
    }

    if (key === 'history_p1') {
      assetCache[key] = buildPaperAsset('中国近现代史 · 材料解析综合卷', [
        { text: '1. 材料题：结合材料与所学，概括洋务运动兴起的历史背景及其历史局限性（6分）。' },
        { text: '   作答：内忧外患背景下，清政府为维护统治兴办军事与民用工业。', hand: true, color: '#b45309' },
        { gap: 24 },
        { text: '2. 简述五四运动爆发的直接导火索及其历史转折意义（4分）。' },
        { text: '   作答：巴黎和会中国外交失败；标志着新民主主义革命开端。✓', hand: true, color: '#15803d' },
        { gap: 24 },
        { text: '3. 选择题：标志着中国近代史开端的历史事件是 ( B )' },
        { text: '   A. 辛亥革命   B. 鸦片战争   C. 甲午中日战争  ✓', hand: true, color: '#15803d' }
      ]);
      return assetCache[key];
    }

    // 语文随堂诊断缩略图
    assetCache[key] = buildPaperAsset('中文阅读与词句诊断卷', [
      { text: '1. 找出句子中的错别字并改正：“小狗过来足我的腿，吃得很快。”' },
      { text: '   作答：“足” 改为 “舔”  ✓', hand: true, color: '#15803d' },
      { gap: 24 },
      { text: '2. 指出下列句子运用的修辞手法并简析其作用。' },
      { text: '   作答：比喻，把小黄狗比作晒透阳光的小绒球，生动可爱。✓', hand: true, color: '#15803d' },
      { gap: 24 },
      { text: '3. 概括短文中心思想，用一句话写出作者的真情实感。' },
      { text: '   作答：表达了作者对小动物的喜爱与珍惜之情。✓', hand: true, color: '#15803d' }
    ]);
    return assetCache[key];
  }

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
    const subj = getSubjectMeta(subjectName).name;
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
    const meta = getSubjectMeta((rep && (rep.subjectName || rep.subjectTag)) || '数学');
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
    const meta = getSubjectMeta(rep.subjectName || rep.subjectTag || '数学');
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
    const profile = getActiveStudentProfile();
    const nickname = overrides.studentName || profile.nickname || '威小小';
    const dt = overrides.diagnosedAt ? { full: overrides.diagnosedAt, ymd: overrides.date || offsetDateYmd(0), hm: overrides.time || '15:06' } : formatDateTimeNow();
    const p1 = getSampleSheetAsset('weak_p1');
    const p2 = getSampleSheetAsset('weak_p2');
    const p3 = getSampleSheetAsset('weak_p3');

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
    const profile = getActiveStudentProfile();
    const nickname = overrides.studentName || profile.nickname || '威小小';
    const dt = overrides.diagnosedAt ? { full: overrides.diagnosedAt, ymd: overrides.date || offsetDateYmd(2), hm: overrides.time || '15:16' } : formatDateTimeNow();
    const p1 = getSampleSheetAsset('mastered_tree');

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
    const profile = getActiveStudentProfile();
    const nickname = overrides.studentName || profile.nickname || '威小小';
    const dt = overrides.diagnosedAt ? { full: overrides.diagnosedAt, ymd: overrides.date || offsetDateYmd(4), hm: overrides.time || '11:56' } : formatDateTimeNow();
    const p1 = getSampleSheetAsset('dse_math');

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
    const profile = getActiveStudentProfile();
    const nickname = overrides.studentName || profile.nickname || '威小小';
    const dt = overrides.diagnosedAt ? { full: overrides.diagnosedAt, ymd: overrides.date || offsetDateYmd(0), hm: overrides.time || '14:20' } : formatDateTimeNow();
    const p1 = getSampleSheetAsset('english_p1');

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
    const profile = getActiveStudentProfile();
    const nickname = overrides.studentName || profile.nickname || '威小小';
    const dt = overrides.diagnosedAt ? { full: overrides.diagnosedAt, ymd: overrides.date || offsetDateYmd(0), hm: overrides.time || '16:10' } : formatDateTimeNow();
    const p1 = getSampleSheetAsset('physics_p1');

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
    const profile = getActiveStudentProfile();
    const nickname = overrides.studentName || profile.nickname || '威小小';
    const dt = overrides.diagnosedAt ? { full: overrides.diagnosedAt, ymd: overrides.date || offsetDateYmd(0), hm: overrides.time || '19:15' } : formatDateTimeNow();
    const p1 = getSampleSheetAsset('history_p1');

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

  /* ==================== 3. 诊断记录持久化（对齐 诊断记录.png） ==================== */
  function buildDefaultHistoryRecords() {
    const today = offsetDateYmd(0);
    const twoDaysAgo = offsetDateYmd(2);
    const fourDaysAgo = offsetDateYmd(4);
    const nineDaysAgo = offsetDateYmd(9);

    const r1 = buildWeakSampleReport({
      id: 'diag_rec_today_1',
      date: today,
      time: '15:06',
      diagnosedAt: `${today} 15:06`,
      unfinished: true
    });
    const r2 = buildMasteredSampleReport({
      id: 'diag_rec_today_2',
      date: today,
      time: '11:34',
      diagnosedAt: `${today} 11:34`
    });
    const r3 = buildDseMathSampleReport({
      id: 'diag_rec_2d_1',
      date: twoDaysAgo,
      time: '20:05',
      diagnosedAt: `${twoDaysAgo} 20:05`,
      unfinished: false,
      score: 88,
      beatPercent: 79
    });
    const r4 = ensureReportAnalytics({
      ...buildMasteredSampleReport({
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
          imageUrl: getSampleSheetAsset('zh_sheet').pageDataUrl,
          cameraUrl: getSampleSheetAsset('zh_sheet').cameraDataUrl,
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
    const r5 = buildDseMathSampleReport({
      id: 'diag_rec_4d_1',
      date: fourDaysAgo,
      time: '11:56',
      diagnosedAt: `${fourDaysAgo} 11:56`,
      unfinished: true
    });
    const r6 = buildWeakSampleReport({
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
      const raw = global.localStorage && global.localStorage.getItem(STORAGE_DIAG_HISTORY_KEY);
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
      global.localStorage && global.localStorage.setItem(STORAGE_DIAG_HISTORY_KEY, JSON.stringify(list.slice(0, 20)));
    } catch (e) {}
    return list;
  }

  /* ==================== 4. 实时 AI 诊断与 AI 出题适配 ==================== */
  function normalizeAiDiagnosisReport(rawAi, { pages, gradeLevel, studentName, subjectHint }) {
    const dt = formatDateTimeNow();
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
      : [{ pageDataUrl: getSampleSheetAsset('weak_p1').pageDataUrl, cameraDataUrl: getSampleSheetAsset('weak_p1').cameraDataUrl }];

    const resolvedSubject = (rawAi && rawAi.subjectName)
      || (subjectHint && subjectHint !== '自动识别' ? subjectHint : '数学');
    const meta = getSubjectMeta(resolvedSubject);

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
      : JSON.parse(JSON.stringify(getFallbackPracticeBank(knowledgePoints[0].name, meta.name)));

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

    return ensureReportAnalytics({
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
    const profile = getActiveStudentProfile();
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
      report = buildMasteredSampleReport({ id: 'diag_run_' + Date.now(), gradeLabel: gradeLevel, studentName });
    } else if (demoKey === 'sample_dse_math') {
      report = buildDseMathSampleReport({ id: 'diag_run_' + Date.now(), gradeLabel: gradeLevel, studentName });
    } else if (demoKey === 'sample_english') {
      report = buildEnglishSampleReport({ id: 'diag_run_' + Date.now(), gradeLabel: gradeLevel, studentName });
    } else if (demoKey === 'sample_physics') {
      report = buildPhysicsSampleReport({ id: 'diag_run_' + Date.now(), gradeLabel: gradeLevel, studentName });
    } else if (demoKey === 'sample_history') {
      report = buildHistorySampleReport({ id: 'diag_run_' + Date.now(), gradeLabel: gradeLevel, studentName });
    } else {
      report = buildWeakSampleReport({ id: 'diag_run_' + Date.now(), gradeLabel: gradeLevel, studentName });
    }
    saveHistoryRecord(report);
    return { ok: true, fromAi: false, report };
  }

  async function generatePracticeSetWithAi({ knowledgePoint, subjectName = '数学', mode, count = 3 }) {
    const profile = getActiveStudentProfile();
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

    const fallbackList = getFallbackPracticeBank(knowledgePoint, subjectName);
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
      const profile = getActiveStudentProfile();
      next.speechBubble = '全部掌握，真棒！';
      next.heroGreeting = `${profile.nickname || '威小小'}同学，本次诊断薄弱点已全部攻克，掌握度大幅提升！`;
      next.practiceMode = 'boost';
      next.practiceTitle = '精准提升练习';
      next.practiceSub = '太棒了！本次练习已经基本掌握，结合地区重点为你智能生成了加练题，快去巩固提升吧！';
    }
    next.dimensions = null;
    next.upliftSummary = '';
    ensureReportAnalytics(next);
    saveHistoryRecord(next);
    return next;
  }

  global.DiagnosisEngine = {
    getActiveStudentProfile,
    getSubjectMeta,
    formatDateYmd,
    formatDateZh,
    ensureReportAnalytics,
    getSampleSheetAsset,
    buildWeakSampleReport,
    buildMasteredSampleReport,
    buildDseMathSampleReport,
    buildEnglishSampleReport,
    buildPhysicsSampleReport,
    buildHistorySampleReport,
    loadHistory,
    saveHistoryRecord,
    analyzeHomeworkForDiagnosis,
    generatePracticeSetWithAi,
    applyPracticeOutcome
  };
})(window);
