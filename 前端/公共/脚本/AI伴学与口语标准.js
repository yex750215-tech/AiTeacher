/**
 * DSE 口语学段标准与 AI 伴学助手配置 (前端/公共/脚本/AI伴学与口语标准.js)
 */
(function (global) {
  'use strict';
  const SP = (global.StudyProfile = global.StudyProfile || {});
  const getDseTier = (g) => SP.getDseTier(g);
  const normalizeGradeForSystem = (sys, g) => SP.normalizeGradeForSystem(sys, g);
  const getUserProfile = () => SP.getUserProfile();
  const getExamSystemMeta = (n) => SP.getExamSystemMeta(n);
  const getDseWritingStandard = (s, g) => SP.getDseWritingStandard(s, g);

  function getDseSpeakingStandard(gradeStr) {
    const tier = getDseTier(gradeStr);
    const displayGrade = normalizeGradeForSystem('dse', gradeStr) || '中六';
    const map = {
      primary: {
        tier: 'primary',
        grade: displayGrade,
        shortLabel: `${displayGrade} · 口语启蒙`,
        cardDesc: `${displayGrade}：自然拼读、日常情景问答与完整句表达`,
        scaleLabel: '香港小学英语口语评价 (0–7分)',
        targetLevel: '阶段目标：发音清晰 + 自信完整对话',
        summaryLine: `香港${displayGrade}英语口语标准：重在自然语音语调、礼貌日常问候与 2–4 句完整情景作答`,
        criteriaBullets: [
          'Pronunciation & Delivery：清晰读准高频日常词汇重音与尾音，语速稳健自然',
          'Communication：听懂日常英文提问并能礼貌用 Yes/No + 简单理由回应',
          'Ideas & Sentences：结合日常生活喜好，说出 2–4 句完整主谓宾英语表达'
        ]
      },
      junior: {
        tier: 'junior',
        grade: displayGrade,
        shortLabel: `${displayGrade} · 口语筑基`,
        cardDesc: `${displayGrade}：DSE Paper 4 启蒙、发音与完整句互动`,
        scaleLabel: 'DSE Paper 4 启蒙评价 (0–7分)',
        targetLevel: '阶段目标：发音清晰 + 完整表达观点',
        summaryLine: 'DSE 初中口语标准：注重基础语音语调、礼貌小组衔接语与 3–5 句完整观点陈述',
        criteriaBullets: [
          'Pronunciation & Delivery：清晰读出元音/尾音与句末自然语调，语速稳健不卡顿',
          'Communication Strategies：能用 I agree / What do you think 回应同伴与考官',
          'Ideas & Vocabulary：用基本理由 + 个人生活实例撑起 30–40 秒连续输出'
        ]
      },
      s4: {
        tier: 's4',
        grade: displayGrade,
        shortLabel: 'DSE 中四 · Paper 4 起步',
        cardDesc: 'DSE中四标准：Part A 小组建言与 Part B 个人短讲入门',
        scaleLabel: 'HKDSE Paper 4 (0–7分 · 预期 Level 3–4)',
        targetLevel: '目标 Level 3–4 (各维度 4–5/7)',
        summaryLine: 'HKDSE 中四 Paper 4 起步标准：掌握小组讨论功能句型及 Part B 45秒“立场+原因+例子”作答公式',
        criteriaBullets: [
          'Part A Group Interaction：能积极表态并顺承前一位同学论点提出补充建议',
          'Part B Individual Response：开篇直接亮明立场，并围绕 1–2 个分论点作完整陈述',
          'Language：时态切换（过去/现在/假设）准确，避免反复依赖单一简单词汇'
        ]
      },
      s5: {
        tier: 's5',
        grade: displayGrade,
        shortLabel: 'DSE 中五 · Paper 4 进阶',
        cardDesc: 'DSE中五标准：主动引导讨论、多视角思辨与地道表达',
        scaleLabel: 'HKDSE Paper 4 (0–7分 · 预期 Level 4–5)',
        targetLevel: '目标 Level 4–5 (各维度 5–6/7)',
        summaryLine: 'HKDSE 中五 Paper 4 进阶标准：考察互动中的澄清追问、利弊对比思维与丰富连接词库',
        criteriaBullets: [
          'Communication Strategies：能温和提出不同看法（Building on... / While that makes sense...）并推进议题',
          'Ideas & Organization：能够从校园、家长、社会多角度剖析问题并附带具体对比实例',
          'Vocabulary：自然运用学术及热点搭配（e.g. cost-effective, long-term impact）'
        ]
      },
      s6: {
        tier: 's6',
        grade: displayGrade,
        shortLabel: 'DSE 中六冲刺 · 5** 标尺',
        cardDesc: 'Paper 4 5** 实战模考',
        scaleLabel: 'HKDSE Paper 4 (7分满分制 · 目标 Level 5*–5**)',
        targetLevel: '目标 Level 5*–5** (四维均衡 6–7/7)',
        summaryLine: 'HKDSE 中六考场 5** 冲刺标准：严格对标考评局四维（Pronunciation / Communication / Vocabulary / Ideas），Part B 满分 1 分钟立体作答',
        criteriaBullets: [
          'Pronunciation & Delivery：语调抑扬自然，轻重音与意群停顿接近母语流畅节奏',
          'Communication Strategies：在 Part A 能担任小组总结与桥梁角色，主动衔接并深化同伴观点',
          'Ideas & Organization：1 分钟 Part B 须包含核心立场 + 双维论证 + 正反让步（Concession）+ 有力收束'
        ]
      }
    };
    return map[tier] || map.s6;
  }

  function getAiAssistantConfig(profile) {
    const p = profile || getUserProfile();
    const sys = getExamSystemMeta(p.examSystem);
    const grade = p.grade || sys.defaultGrade;

    if (sys.id === 'dse') {
      return {
        systemId: 'dse',
        systemName: sys.name,
        shortBadge: `${sys.shortName} · ${grade}`,
        grade,
        diagnosis: {
          title: '学情诊断',
          pill: '立即诊断',
          desc: '精准定位知识漏洞',
          modalKey: 'diagnosis_dse'
        },
        cards: [
          {
            id: 'en_essay',
            title: '英文作文助手',
            desc: '精批纠错与句式润色',
            icon: 'enEssay',
            bgClass: 'bg-[#e3ecff]',
            shadowClass: 'shadow-[0_6px_14px_rgba(47,99,250,0.12)]',
            actionType: 'nav',
            url: `${ROOT_BASE}AI老师/写作/index.html?subject=english&system=dse&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'zh_essay',
            title: '中文作文助手',
            desc: '立意解析与行文润色',
            icon: 'cnEssay',
            bgClass: 'bg-[#d3f5e2]',
            shadowClass: 'shadow-[0_6px_14px_rgba(22,163,74,0.12)]',
            actionType: 'nav',
            url: `${ROOT_BASE}AI老师/写作/index.html?subject=chinese&system=dse&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'speaking',
            title: '口语陪练',
            desc: '情景对话与口语评测',
            icon: 'speaking',
            bgClass: 'bg-[#e9e3ff]',
            shadowClass: 'shadow-[0_6px_14px_rgba(124,92,255,0.12)]',
            actionType: 'nav',
            url: `${ROOT_BASE}AI老师/口语/index.html?exam=DSE&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'more',
            title: '更多功能',
            desc: '实用工具与学习归档',
            icon: 'more',
            bgClass: 'bg-[#ffe4cc]',
            shadowClass: 'shadow-[0_6px_14px_rgba(249,115,22,0.12)]',
            actionType: 'modal',
            modalKey: 'more'
          }
        ]
      };
    }

    if (sys.id === 'ielts') {
      return {
        systemId: 'ielts',
        systemName: sys.name,
        shortBadge: `${sys.shortName} · ${grade}`,
        grade,
        diagnosis: {
          title: '雅思学情诊断',
          pill: 'Band 测评',
          desc: `剖析 ${grade} 四科冲分差距`,
          modalKey: 'diagnosis_ielts'
        },
        cards: [
          {
            id: 'ielts_writing',
            title: 'IELTS 写作精批',
            desc: 'Task 1 图表与 Task 2 大作文批改',
            icon: 'enEssay',
            bgClass: 'bg-[#e3ecff]',
            shadowClass: 'shadow-[0_6px_14px_rgba(47,99,250,0.12)]',
            actionType: 'nav',
            url: `${ROOT_BASE}AI老师/写作/index.html?subject=english&system=ielts&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'ielts_vocab',
            title: '剑雅学术词伙',
            desc: '高频同义替换与考官加分表达',
            icon: 'bookCard',
            bgClass: 'bg-[#d3f5e2]',
            shadowClass: 'shadow-[0_6px_14px_rgba(22,163,74,0.12)]',
            actionType: 'modal',
            modalKey: 'ielts_vocab'
          },
          {
            id: 'ielts_speaking',
            title: '雅思口语陪练',
            desc: 'Part 1–3 真题题库与考官模考',
            icon: 'speaking',
            bgClass: 'bg-[#e9e3ff]',
            shadowClass: 'shadow-[0_6px_14px_rgba(124,92,255,0.12)]',
            actionType: 'nav',
            url: `${ROOT_BASE}AI老师/口语/index.html?exam=IELTS&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'ielts_more',
            title: '雅思专项工具',
            desc: '剑雅精听、转写与文件夹',
            icon: 'more',
            bgClass: 'bg-[#ffe4cc]',
            shadowClass: 'shadow-[0_6px_14px_rgba(249,115,22,0.12)]',
            actionType: 'modal',
            modalKey: 'more_ielts'
          }
        ]
      };
    }

    if (sys.id === 'toefl') {
      return {
        systemId: 'toefl',
        systemName: sys.name,
        shortBadge: `${sys.shortName} · ${grade}`,
        grade,
        diagnosis: {
          title: '托福四维诊断',
          pill: 'iBT 测评',
          desc: `定位 ${grade} 听说读写提分点`,
          modalKey: 'diagnosis_toefl'
        },
        cards: [
          {
            id: 'toefl_writing',
            title: '托福写作精批',
            desc: '综合写作与学术讨论精改润色',
            icon: 'enEssay',
            bgClass: 'bg-[#e3ecff]',
            shadowClass: 'shadow-[0_6px_14px_rgba(47,99,250,0.12)]',
            actionType: 'nav',
            url: `${ROOT_BASE}AI老师/写作/index.html?subject=english&system=toefl&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'toefl_reading',
            title: 'TPO 长难句精析',
            desc: '北美学科讲座与长难句拆解',
            icon: 'bookCard',
            bgClass: 'bg-[#d3f5e2]',
            shadowClass: 'shadow-[0_6px_14px_rgba(22,163,74,0.12)]',
            actionType: 'modal',
            modalKey: 'toefl_reading'
          },
          {
            id: 'toefl_speaking',
            title: '托福口语陪练',
            desc: 'Task 1–4 45s/60s 计时',
            icon: 'speaking',
            bgClass: 'bg-[#e9e3ff]',
            shadowClass: 'shadow-[0_6px_14px_rgba(124,92,255,0.12)]',
            actionType: 'nav',
            url: `${ROOT_BASE}AI老师/口语/index.html?exam=TOEFL&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'toefl_more',
            title: '更多托福工具',
            desc: '听力笔记、转写与文件夹',
            icon: 'more',
            bgClass: 'bg-[#ffe4cc]',
            shadowClass: 'shadow-[0_6px_14px_rgba(249,115,22,0.12)]',
            actionType: 'modal',
            modalKey: 'more_toefl'
          }
        ]
      };
    }

    if (sys.id === 'gaokao') {
      return {
        systemId: 'gaokao',
        systemName: sys.name,
        shortBadge: `${sys.shortName} · ${grade}`,
        grade,
        diagnosis: {
          title: '新高考学情诊断',
          pill: '立即诊断',
          desc: `聚焦 ${grade} 考纲高频失分项`,
          modalKey: 'diagnosis_gaokao'
        },
        cards: [
          {
            id: 'gk_en',
            title: '读后续写助手',
            desc: '应用文与读后续写高分细节润色',
            icon: 'enEssay',
            bgClass: 'bg-[#e3ecff]',
            shadowClass: 'shadow-[0_6px_14px_rgba(47,99,250,0.12)]',
            actionType: 'nav',
            url: `${ROOT_BASE}AI老师/写作/index.html?subject=english&system=gaokao&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'gk_zh',
            title: '议论文作文助手',
            desc: '新材料审题立意与素材论证升格',
            icon: 'cnEssay',
            bgClass: 'bg-[#d3f5e2]',
            shadowClass: 'shadow-[0_6px_14px_rgba(22,163,74,0.12)]',
            actionType: 'nav',
            url: `${ROOT_BASE}AI老师/写作/index.html?subject=chinese&system=gaokao&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'gk_spk',
            title: '听说人机陪练',
            desc: '朗读模仿、情景快答与故事复述',
            icon: 'speaking',
            bgClass: 'bg-[#e9e3ff]',
            shadowClass: 'shadow-[0_6px_14px_rgba(124,92,255,0.12)]',
            actionType: 'nav',
            url: `${ROOT_BASE}AI老师/口语/index.html?exam=GAOKAO&grade=${encodeURIComponent(grade)}`
          },
          {
            id: 'gk_more',
            title: '更多助学工具',
            desc: '古诗文默写、AI转写与错题档',
            icon: 'more',
            bgClass: 'bg-[#ffe4cc]',
            shadowClass: 'shadow-[0_6px_14px_rgba(249,115,22,0.12)]',
            actionType: 'modal',
            modalKey: 'more'
          }
        ]
      };
    }

    return {
      systemId: 'alevel',
      systemName: sys.name,
      shortBadge: `${sys.shortName} · ${grade}`,
      grade,
      diagnosis: {
        title: 'A-Level 能力诊断',
        pill: '立即诊断',
        desc: `评估 ${grade} 考纲核心单元掌握`,
        modalKey: 'diagnosis_alevel'
      },
      cards: [
        {
          id: 'al_essay',
          title: '学术 Essay 助手',
          desc: '全英文论述结构与批判表达精批',
          icon: 'enEssay',
          bgClass: 'bg-[#e3ecff]',
          shadowClass: 'shadow-[0_6px_14px_rgba(47,99,250,0.12)]',
          actionType: 'nav',
          url: `${ROOT_BASE}AI老师/写作/index.html?subject=english&system=alevel&grade=${encodeURIComponent(grade)}`
        },
        {
          id: 'al_terms',
          title: '学科双语术语库',
          desc: '数理化经核心全英概念图谱',
          icon: 'bookCard',
          bgClass: 'bg-[#d3f5e2]',
          shadowClass: 'shadow-[0_6px_14px_rgba(22,163,74,0.12)]',
          actionType: 'modal',
          modalKey: 'alevel_terms'
        },
        {
          id: 'al_speaking',
          title: '牛剑面试口语',
          desc: '学术答辩情景与批判英文对练',
          icon: 'speaking',
          bgClass: 'bg-[#e9e3ff]',
          shadowClass: 'shadow-[0_6px_14px_rgba(124,92,255,0.12)]',
          actionType: 'nav',
          url: `${ROOT_BASE}AI老师/口语/index.html?exam=ALEVEL&grade=${encodeURIComponent(grade)}`
        },
        {
          id: 'al_more',
          title: '更多助学工具',
          desc: 'Past Paper 归档与AI课堂转写',
          icon: 'more',
          bgClass: 'bg-[#ffe4cc]',
          shadowClass: 'shadow-[0_6px_14px_rgba(249,115,22,0.12)]',
          actionType: 'modal',
          modalKey: 'more'
        }
      ]
    };
  }


  SP.getDseSpeakingStandard = getDseSpeakingStandard;
  SP.getAiAssistantConfig = getAiAssistantConfig;
})(window);
