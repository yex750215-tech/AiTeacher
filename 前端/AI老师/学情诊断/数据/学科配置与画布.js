/**
 * 学情诊断 - 学科配置与仿手写试卷画布生成器 (AI老师/学情诊断/数据/学科配置与画布.js)
 */
/**
 * 学情诊断数据上下文与共享工具
 */
(function (global) {
  'use strict';
  const D = (global.__DiagDataCtx = global.__DiagDataCtx || {});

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


  D.STORAGE_DIAG_HISTORY_KEY = STORAGE_DIAG_HISTORY_KEY;
  D.SUBJECT_META = SUBJECT_META;
  D.getSubjectMeta = getSubjectMeta;
  D.getActiveStudentProfile = getActiveStudentProfile;
  D.formatDateYmd = formatDateYmd;
  D.formatDateZh = formatDateZh;
  D.formatDateTimeNow = formatDateTimeNow;
  D.offsetDateYmd = offsetDateYmd;
  D.getSampleSheetAsset = getSampleSheetAsset;
})(window);
