/**
 * 作业批改 - 在线答疑 HKDSE 六科个性化推荐引擎 (AI老师/作业批改/数据/在线答疑推荐引擎.js)
 * 严格按「语文 → 数学 → 听力 → 阅读 → 物化生(物理/化学/生物) → 人文(地理/历史/经济)」顺序，
 * 根据学生香港 DSE 年级及近期答题记录推荐题目，卡片展示具体学科名（不使用笼统的“理科/文科”标签）
 */
(function (global) {
  'use strict';
  const HD = (global.__HwDataCtx = global.__HwDataCtx || {});

  const DSE_SLOT_ORDER = ['语文', '数学', '听力', '阅读', 'science', 'humanities'];
  const SLOT_DEFAULT_SUBJECT = {
    '语文': '语文',
    '数学': '数学',
    '听力': '听力',
    '阅读': '阅读',
    science: '物理',
    humanities: '地理'
  };

  const SUBJECT_THEMES = {
    '语文': {
      accent: '#d97706',
      topTint: 'rgba(255, 237, 213, 0.8)',
      tagBg: '#fff7ed',
      iconSvg: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 25C8 15 15 8 27 8C27 19 21 26 11 26"/><path d="M8 25L19 14"/><path d="M13 26L21 18"/><path d="M10 28L13 25"/></svg>`
    },
    '数学': {
      accent: '#2563eb',
      topTint: 'rgba(219, 234, 254, 0.78)',
      tagBg: '#eff6ff',
      iconSvg: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 27L13 13L20 22L28 9"/><circle cx="13" cy="13" r="2.2"/><circle cx="20" cy="22" r="2.2"/><path d="M6 29H30"/></svg>`
    },
    '听力': {
      accent: '#7c3aed',
      topTint: 'rgba(237, 233, 254, 0.78)',
      tagBg: '#f5f3ff',
      iconSvg: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M7 21V18C7 11.9 11.9 7 18 7C24.1 7 29 11.9 29 18V21"/><rect x="6" y="19" width="5.5" height="9.5" rx="2.7"/><rect x="24.5" y="19" width="5.5" height="9.5" rx="2.7"/></svg>`
    },
    '阅读': {
      accent: '#0891b2',
      topTint: 'rgba(207, 250, 254, 0.78)',
      tagBg: '#ecfeff',
      iconSvg: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9.5H14.5C16.4 9.5 18 11.1 18 13V27.5C18 26 16.6 24.8 15 24.8H6V9.5Z"/><path d="M30 9.5H21.5C19.6 9.5 18 11.1 18 13V27.5C18 26 19.4 24.8 21 24.8H30V9.5Z"/></svg>`
    },
    '物理': {
      accent: '#4f46e5',
      topTint: 'rgba(224, 231, 255, 0.8)',
      tagBg: '#eef2ff',
      iconSvg: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="18" cy="18" rx="12" ry="5" transform="rotate(32 18 18)"/><ellipse cx="18" cy="18" rx="12" ry="5" transform="rotate(-32 18 18)"/><circle cx="18" cy="18" r="2.6" fill="currentColor" stroke="none"/></svg>`
    },
    '化学': {
      accent: '#6366f1',
      topTint: 'rgba(224, 231, 255, 0.8)',
      tagBg: '#eef2ff',
      iconSvg: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 7H22"/><path d="M15.5 7V14L8.8 25.2C8 26.5 8.9 28.2 10.5 28.2H25.5C27.1 28.2 28 26.5 27.2 25.2L20.5 14V7"/><path d="M11.6 22.5H24.4"/><circle cx="16" cy="25.2" r="1.1" fill="currentColor" stroke="none"/></svg>`
    },
    '生物': {
      accent: '#4338ca',
      topTint: 'rgba(224, 231, 255, 0.8)',
      tagBg: '#eef2ff',
      iconSvg: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 7C11 13 25 13 25 18C25 23 11 23 11 29"/><path d="M25 7C25 13 11 13 11 18C11 23 25 23 25 29"/><line x1="13" y1="10" x2="23" y2="10"/><line x1="13" y1="26" x2="23" y2="26"/></svg>`
    },
    '地理': {
      accent: '#059669',
      topTint: 'rgba(209, 250, 229, 0.78)',
      tagBg: '#ecfdf5',
      iconSvg: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="18" r="10.5"/><ellipse cx="18" cy="18" rx="4.8" ry="10.5"/><line x1="7.8" y1="18" x2="28.2" y2="18"/><path d="M10.2 12.2H25.8"/><path d="M10.2 23.8H25.8"/></svg>`
    },
    '历史': {
      accent: '#047857',
      topTint: 'rgba(209, 250, 229, 0.78)',
      tagBg: '#ecfdf5',
      iconSvg: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11C9 8.8 10.8 7 13 7H23C25.2 7 27 8.8 27 11C27 12.8 25.6 14 24 14H12C10.4 14 9 12.8 9 11Z"/><path d="M12.5 14V25"/><path d="M18 14V25"/><path d="M23.5 14V25"/><path d="M9 28H27"/></svg>`
    },
    '经济': {
      accent: '#059669',
      topTint: 'rgba(209, 250, 229, 0.78)',
      tagBg: '#ecfdf5',
      iconSvg: `<svg width="32" height="32" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 28H29"/><path d="M11 28V20"/><path d="M18 28V15"/><path d="M25 28V11"/><path d="M9.5 15L16.5 10.5L21 13L27.5 8"/></svg>`
    }
  };

  // 香港 DSE 四大学段 × 6 个推荐槽位（语文、数学、听力、阅读、物化生具体学科、人文社科具体学科），每栏多道支持「换一批」
  const DSE_STAGE_BANK = {
    p1_p3: {
      '语文': [
        { question: '看图写话怎样把句子写完整又生动？', questionType: '中文基础 · 看图写话' },
        { question: '近义词“开心”和“兴奋”造句有什么区别？', questionType: '中文基础 · 词语辨析' }
      ],
      '数学': [
        { question: '算 8 + 9 和 7 + 6 用凑十法拆哪个数最快？', questionType: '数学基础 · 20以内进位加法' },
        { question: '两位数进位加法怎样避免漏加进位 1？', questionType: '数学基础 · 竖式计算' }
      ],
      '听力': [
        { question: '英语听力里短元音 a 和 e 怎么快速听辨？', questionType: '英语聆听 · 语音辨别' },
        { question: '听英文小对话时怎样第一时间抓住时间数字？', questionType: '英语聆听 · 关键信息' }
      ],
      '阅读': [
        { question: '英文小短文阅读怎么快速定位 Who 和 Where？', questionType: '英语阅读 · 细节定位' },
        { question: '遇到不认识的英文生词怎样联系上下文猜词？', questionType: '英语阅读 · 语境猜词' }
      ],
      science: [
        { subject: '生物', question: '植物生长为什么离不开阳光、水和空气？', questionType: '生物 · 生命科学启蒙' },
        { subject: '物理', question: '冰块融化成水再变成水蒸气经历了什么变化？', questionType: '物理 · 物态变化启蒙' },
        { subject: '化学', question: '为什么小苏打遇到白醋会冒出很多气泡？', questionType: '化学 · 科学实验启蒙' }
      ],
      humanities: [
        { subject: '地理', question: '为什么白天能看到太阳，晚上会变成黑夜？', questionType: '地理 · 地球自转启蒙' },
        { subject: '历史', question: '香港传统节日中秋和端午各有哪些历史习俗？', questionType: '历史 · 传统文化' }
      ]
    },
    p4_p6: {
      '语文': [
        { question: '阅读记叙文怎样三步准确概括中心思想？', questionType: '中文 · 记叙文阅读' },
        { question: '比喻和拟人赏析作用时答题模板有何不同？', questionType: '中文 · 修辞手法' }
      ],
      '数学': [
        { question: '异分母分数加减怎么快速找到最小公分母？', questionType: '数学 · 分数通分' },
        { question: '行程问题里相遇和追及公式怎么一眼分清？', questionType: '数学 · 应用题' }
      ],
      '听力': [
        { question: '英语聆听填空怎样预判空格词性和单复数？', questionType: '英语聆听 · 听前预判' },
        { question: '听力材料里出现转折词 but 后面常考什么？', questionType: '英语聆听 · 信号词定位' }
      ],
      '阅读': [
        { question: '英语阅读理解怎样用关键词定位段落主旨句？', questionType: '英语阅读 · 主旨归纳' },
        { question: '英文日记和书信阅读怎样判断作者态度？', questionType: '英语阅读 · 观点推断' }
      ],
      science: [
        { subject: '物理', question: '同样重的铁块会沉，做成轮船为何能浮起？', questionType: '物理 · 浮力基础' },
        { subject: '化学', question: '铁钉为什么在潮湿的空气里更容易生锈？', questionType: '化学 · 氧化与防锈' },
        { subject: '生物', question: '植物叶片进行光合作用需要哪些条件？', questionType: '生物 · 植物生理' },
        { subject: '物理', question: '串联电路和并联电路里灯泡亮度有何区别？', questionType: '物理 · 电学基础' }
      ],
      humanities: [
        { subject: '地理', question: '天上的云变成雨，水循环包含哪几个环节？', questionType: '地理 · 水循环' },
        { subject: '历史', question: '丝绸之路在古代中外交流中起到了什么作用？', questionType: '历史 · 古代交流' },
        { subject: '地理', question: '地图比例尺变大时，图上范围和细节怎么变？', questionType: '地理 · 地图技能' }
      ]
    },
    s1_s3: {
      '语文': [
        { question: '文言文里“之”字四种常见用法怎么快速判别？', questionType: '中文 · 文言虚词' },
        { question: '议论文分析举例论证和对比论证怎么踩得分点？', questionType: '中文 · 论证手法' }
      ],
      '数学': [
        { question: '一元一次方程移项怎样避免正负号出错？', questionType: '数学 · 方程求解' },
        { question: '证明全等三角形为何 SAS 成立而 SSA 不行？', questionType: '数学 · 平面几何' }
      ],
      '听力': [
        { question: '初中英语聆听怎样识破说话人改口陷阱？', questionType: '英语聆听 · 干扰项识别' },
        { question: '英语聆听笔记怎样用缩写速记关键数据？', questionType: '英语聆听 · 速记技巧' }
      ],
      '阅读': [
        { question: '英语阅读代词指代题（it/they）怎么精准回找？', questionType: '英语阅读 · 指代题' },
        { question: '现在完成时与一般过去时在语篇中怎么区分？', questionType: '英语阅读 · 语篇时态' }
      ],
      science: [
        { subject: '物理', question: '光从空气斜射入水中，折射角和入射角谁大？', questionType: '物理 · 光学折射' },
        { subject: '化学', question: '物理变化和化学变化最本质的判别标准是什么？', questionType: '化学 · 物质变化' },
        { subject: '生物', question: '植物细胞和动物细胞在结构上有哪些区别？', questionType: '生物 · 细胞结构' }
      ],
      humanities: [
        { subject: '经济', question: '经济学中做选择产生的“机会成本”怎么算？', questionType: '经济 · 机会成本' },
        { subject: '地理', question: '板块碰撞边界为何频发地震和火山喷发？', questionType: '地理 · 板块构造' },
        { subject: '历史', question: '分析历史材料题时“背景”和“影响”怎么分条答？', questionType: '历史 · 史料分析' }
      ]
    },
    s4_s6: {
      '语文': [
        { question: '十二篇指定文言文跨篇比较怎么搭框架？', questionType: '中文卷一 · 指定范文' },
        { question: '中文卷二议论文怎样用正反立论提档？', questionType: '中文卷二 · 议论写作' }
      ],
      '数学': [
        { question: '二次函数 y = 2x² - 8x + 5 配方怎么求最值？', questionType: '数学必修 · 二次函数' },
        { question: 'f(x) = sin(2x + π/3) 闭区间值域如何避坑？', questionType: '数学必修 · 三角函数' }
      ],
      '听力': [
        { question: 'Paper 3 Part B 怎么快速整合 Data File？', questionType: '英语卷三 · 聆听综合' },
        { question: '英语聆听 Part A 同义转述题怎样防漏听？', questionType: '英语卷三 · 聆听定位' }
      ],
      '阅读': [
        { question: 'Paper 1 推理题和 T/F/NG 怎么判别？', questionType: '英语卷一 · 阅读理解' },
        { question: '英语阅读长难句怎么抓主干看懂隐含态度？', questionType: '英语卷一 · 长难句分析' }
      ],
      science: [
        { subject: '物理', question: '物理斜面受力分析怎么建坐标系最省力？', questionType: '物理 · 牛顿力学' },
        { subject: '化学', question: '化学升温加压如何用勒夏特列判平衡？', questionType: '化学 · 化学平衡' },
        { subject: '生物', question: '生物酶活性受温度和 pH 影响曲线怎么看？', questionType: '生物 · 酶与代谢' }
      ],
      humanities: [
        { subject: '经济', question: '经济需求弹性大于 1 时降价为何增收益？', questionType: '经济 · 微观弹性' },
        { subject: '地理', question: '地理城市热岛效应成因与缓解措施怎么答？', questionType: '地理 · 城市气候' },
        { subject: '历史', question: '历史资料题怎样对比两则史料的立场差异？', questionType: '历史 · 史料对比' }
      ]
    }
  };

  function safeReadJson(key) {
    try {
      const raw = global.localStorage && global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function getStudentStudyContext() {
    if (global.StudyProfile && typeof global.StudyProfile.getUserProfile === 'function') {
      const profile = global.StudyProfile.getUserProfile();
      const win = typeof global.StudyProfile.getGradeWindow === 'function'
        ? global.StudyProfile.getGradeWindow(profile.grade)
        : null;
      return {
        systemName: (win && win.shortName) || '香港 DSE',
        fullSystemName: profile.examSystem || '香港DSE考试体系',
        grade: (win && win.grade) || profile.grade || '中六',
        stageKey: (win && win.stageKey) || 's4_s6'
      };
    }
    const raw = safeReadJson('weixue_user_profile_v1') || {};
    const grade = String(raw.grade || '中六');
    let stageKey = 's4_s6';
    if (/小[一二三]/.test(grade)) stageKey = 'p1_p3';
    else if (/小[四五六]/.test(grade)) stageKey = 'p4_p6';
    else if (/中[一二三]/.test(grade)) stageKey = 's1_s3';
    return {
      systemName: '香港 DSE',
      fullSystemName: raw.examSystem || '香港DSE考试体系',
      grade,
      stageKey
    };
  }

  function mapSubjectToSlot(rawSubject) {
    const sub = String(rawSubject || '').trim();
    if (sub === '语文') return { slotKey: '语文', subject: '语文' };
    if (sub === '数学') return { slotKey: '数学', subject: '数学' };
    if (sub === '听力') return { slotKey: '听力', subject: '听力' };
    if (sub === '阅读' || sub === '英语') return { slotKey: '阅读', subject: '阅读' };
    if (sub === '物理' || sub === '化学' || sub === '生物') return { slotKey: 'science', subject: sub };
    if (sub === '地理' || sub === '历史' || sub === '经济') return { slotKey: 'humanities', subject: sub };
    return { slotKey: '数学', subject: '数学' };
  }

  function expandShortBadgeToSubject(badge, title) {
    const b = String(badge || '').trim();
    if (b === '语') return '语文';
    if (b === '听') return '听力';
    if (b === '英') return '阅读';
    if (b === '物') return '物理';
    if (b === '化') return '化学';
    if (b === '生') return '生物';
    if (b === '地') return '地理';
    if (b === '史') return '历史';
    if (b === '经') return '经济';
    if (typeof HD.inferSubjectFromFields === 'function') {
      return HD.inferSubjectFromFields(null, { title });
    }
    return '数学';
  }

  function cleanWrongLabel(raw) {
    const txt = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!txt || /^第\s*\d+\s*题作答区域$/.test(txt) || /^(拍照提问题目|作业题目)$/.test(txt)) {
      return '';
    }
    return txt.length > 16 ? txt.slice(0, 15).trim() + '…' : txt;
  }

  function cleanKnowledgeName(raw) {
    const txt = String(raw || '').replace(/（.*?）/g, '').trim();
    if (!txt || /^(基础运算巩固|题目分析|待进一步核对计算步骤)$/.test(txt)) {
      return '';
    }
    return txt.length > 14 ? txt.slice(0, 14).trim() : txt;
  }

  function buildWrongCardItem({ subject, label, knowledgeName, questionType, fallbackTitle }) {
    const shortLabel = cleanWrongLabel(label);
    const kp = cleanKnowledgeName(knowledgeName);
    const cleanTitle = String(fallbackTitle || '').replace(/^(实拍作业批改\s*·\s*智能识别|作业批改结果)$/, '').trim();

    let question = '';
    if (shortLabel && kp) {
      question = `刚拍错题「${shortLabel}」，${kp}怎么梳理不容易错？`;
    } else if (shortLabel) {
      question = `刚拍错题「${shortLabel}」，核心解题步骤怎么梳理？`;
    } else if (kp) {
      question = `复盘近期拍的${kp}错题，易错点怎么彻底改对？`;
    } else if (cleanTitle) {
      question = `复盘「${cleanTitle.slice(0, 12)}」近期错题，关键步骤怎么避免丢分？`;
    } else {
      question = `复盘近期拍的${subject}错题，关键步骤怎么梳理不丢分？`;
    }

    return {
      subject,
      question,
      questionType: questionType || `${subject} · 近期错题巩固`,
      reasonTag: '近期错题'
    };
  }

  function pushWrongOverride(overridesMap, rawSubject, payload) {
    const mapped = mapSubjectToSlot(rawSubject);
    if (!overridesMap[mapped.slotKey]) overridesMap[mapped.slotKey] = [];
    const list = overridesMap[mapped.slotKey];
    const cardItem = buildWrongCardItem(Object.assign({}, payload, { subject: mapped.subject }));
    if (!list.some(it => it.question === cardItem.question)) {
      list.push(cardItem);
    }
  }

  function buildRecentWrongOverrides() {
    const overrides = {};

    // 1. 作业批改实拍/上传历史记录中的错题（忽略默认占位 demo 记录）
    const hwList = safeReadJson('weixue_homework_history_v2');
    if (Array.isArray(hwList) && hwList.length) {
      hwList.forEach((it) => {
        if (!it || String(it.id || '').startsWith('hist_demo_')) return;
        const title = String(it.title || '').trim();
        if (Array.isArray(it.wrongQuestions)) {
          it.wrongQuestions.forEach((wq) => {
            if (!wq) return;
            const inferred = wq.subject
              || (typeof HD.inferSubjectFromFields === 'function'
                ? HD.inferSubjectFromFields(wq, { title })
                : (it.subjectFull || expandShortBadgeToSubject(it.subject, title)));
            pushWrongOverride(overrides, inferred, {
              label: wq.label || wq.studentAnswer || '',
              knowledgeName: wq.knowledgeName || '',
              questionType: wq.questionType || '',
              fallbackTitle: title
            });
          });
          return;
        }
        // 兼容旧版未保存 wrongQuestions 明细的历史错题记录
        if (Number(it.wrong) > 0) {
          const inferred = it.subjectFull || expandShortBadgeToSubject(it.subject, title);
          if (/进位加法|凑十|口算/.test(title)) {
            pushWrongOverride(overrides, inferred, {
              label: '8 + 9 = 16',
              knowledgeName: '20以内进位加法',
              questionType: '数学 · 20以内进位加法',
              fallbackTitle: title
            });
          } else {
            pushWrongOverride(overrides, inferred, {
              label: '',
              knowledgeName: '',
              questionType: `${inferred} · 近期错题`,
              fallbackTitle: title
            });
          }
        }
      });
    }

    // 2. 学情诊断实拍试卷中的错题（仅限非示例的真实诊断记录）
    const diagList = safeReadJson('weixue_diagnosis_history_v1');
    if (Array.isArray(diagList) && diagList.length) {
      diagList.forEach((rec) => {
        if (!rec || rec.sourceType === 'sample') return;
        const pages = Array.isArray(rec.homeworkPages) ? rec.homeworkPages : [];
        const baseSub = rec.subjectName || expandShortBadgeToSubject(rec.subjectTag, rec.title);
        pages.forEach((pg) => {
          const qs = Array.isArray(pg && pg.questions) ? pg.questions : [];
          qs.forEach((q) => {
            if (!q || q.isCorrect !== false) return;
            const sub = (typeof HD.inferSubjectFromFields === 'function')
              ? HD.inferSubjectFromFields({ subject: baseSub, label: q.stem, questionType: rec.paperType }, { title: rec.title })
              : baseSub;
            pushWrongOverride(overrides, sub, {
              label: q.stem || '',
              knowledgeName: (rec.knowledgePoints && rec.knowledgePoints[0] && rec.knowledgePoints[0].name) || '',
              questionType: rec.paperType || `${sub} · 近期错题`,
              fallbackTitle: rec.title || ''
            });
          });
        });
      });
    }

    return overrides;
  }

  function getV1Recommendations(options = {}) {
    const batchOffset = Math.max(0, Number(options.batchOffset) || 0);
    const ctx = getStudentStudyContext();
    const stageBank = DSE_STAGE_BANK[ctx.stageKey] || DSE_STAGE_BANK.s4_s6;
    const wrongOverrides = buildRecentWrongOverrides();
    const hasRecentContext = Object.keys(wrongOverrides).length > 0;

    // 严格按照「语文 → 数学 → 听力 → 阅读 → 物化生具体学科 → 人文社科具体学科」6 槽位输出：
    // 有最近拍的错题则优先推荐错题相关内容；该科目无错题则推荐当前年级相关题目
    const cards = DSE_SLOT_ORDER.map((slotKey, idx) => {
      const list = stageBank[slotKey] || [];
      const wrongList = wrongOverrides[slotKey] || [];
      const fallbackSubject = SLOT_DEFAULT_SUBJECT[slotKey] || '数学';
      let picked = null;
      if (batchOffset < wrongList.length) {
        picked = wrongList[batchOffset];
      } else if (list.length) {
        const gradeIdx = (batchOffset - wrongList.length) % list.length;
        picked = list[gradeIdx];
      } else {
        picked = {
          subject: fallbackSubject,
          question: `${fallbackSubject}高频难点思路怎么梳理？`,
          questionType: fallbackSubject
        };
      }
      const displaySubject = picked.subject || fallbackSubject;
      const theme = SUBJECT_THEMES[displaySubject] || SUBJECT_THEMES[fallbackSubject] || SUBJECT_THEMES['数学'];
      return {
        id: `rec_${batchOffset}_${idx}`,
        subject: displaySubject,
        question: picked.question,
        questionType: picked.questionType || displaySubject,
        reasonTag: picked.reasonTag || '',
        accent: theme.accent,
        topTint: theme.topTint,
        tagBg: theme.tagBg,
        iconSvg: theme.iconSvg
      };
    });

    return {
      profile: ctx,
      hasRecentContext,
      cards
    };
  }

  HD.DSE_SUBJECT_ORDER = ['语文', '数学', '听力', '阅读', '物理/化学/生物', '地理/历史/经济'];
  HD.getStudentStudyContext = getStudentStudyContext;
  HD.getV1Recommendations = getV1Recommendations;
})(window);
