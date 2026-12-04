/**
 * 威学100 平板端学习档案核心存储与考试体系配置 (前端/公共/脚本/学习档案核心.js)
 */
(function (global) {
  'use strict';
  const ROOT_BASE = (function () {
    try {
      const cur = document.currentScript && document.currentScript.src;
      if (cur) return new URL('../../', cur).href;
    } catch (e) {}
    return '../';
  })();

  const STORAGE_KEY = 'weixue_user_profile_v1';
  const DSE_GRADES = ['小一', '小二', '小三', '小四', '小五', '小六', '中一', '中二', '中三', '中四', '中五', '中六'];
  const MAX_UPWARD_GRADE_SPAN = 3;

  // 当前原型及业务规划仅开放香港 DSE 体系（小一至中六）
  const EXAM_SYSTEMS = [
    {
      id: 'dse',
      name: '香港DSE考试体系',
      shortName: '香港 DSE',
      defaultGrade: '中六',
      grades: DSE_GRADES.slice()
    }
  ];

  const DEFAULT_SUBJECTS = [
    { id: 'chinese', name: '语文', edition: '香港DSE文言及白话读本', enabled: true },
    { id: 'english', name: '英语', edition: 'Oxford HKDSE / 雅思高阶', enabled: true },
    { id: 'math', name: '数学', edition: '香港DSE必修与延伸部分', enabled: true },
    { id: 'economics', name: '经济', edition: 'HKDSE 微观与宏观经济学', enabled: true },
    { id: 'geography', name: '地理', edition: 'HKDSE 地球系统与区域研究', enabled: true },
    { id: 'physics', name: '物理', edition: 'HKDSE 力学与电磁学核心', enabled: true },
    { id: 'chemistry', name: '化学', edition: 'HKDSE 物质结构与反应原理', enabled: true },
    { id: 'citizenship', name: '公民与社会发展', edition: 'HKDSE 当代国家与香港社会', enabled: true }
  ];

  const DEFAULT_PROFILE = {
    uid: '#BB932401',
    phone: '135***4896',
    nickname: '威小小',
    gender: '女',
    region: '香港九龙区',
    school: '香港培桥中学',
    examSystem: '香港DSE考试体系',
    grade: '中六',
    term: '上学期(Term1)',
    subjects: DEFAULT_SUBJECTS
  };

  function cloneSafe(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getExamSystemMeta(_nameOrId) {
    return EXAM_SYSTEMS[0];
  }

  function getGradesForSystem(_examSystemName) {
    return DSE_GRADES.slice();
  }

  function getDefaultGrade(_examSystemName) {
    return EXAM_SYSTEMS[0].defaultGrade;
  }

  function normalizeGradeForSystem(_examSystemName, gradeStr) {
    const sys = EXAM_SYSTEMS[0];
    const raw = String(gradeStr || '').trim();
    if (!raw) return sys.defaultGrade;
    if (DSE_GRADES.includes(raw)) return raw;
    const cnMatch = raw.match(/(小[一二三四五六]|中[一二三四五六])/);
    if (cnMatch && DSE_GRADES.includes(cnMatch[1])) return cnMatch[1];
    const codeMatch = raw.match(/\b([PSps])\s*([1-6])\b/);
    if (codeMatch) {
      const idx = (codeMatch[1].toUpperCase() === 'S' ? 6 : 0) + Number(codeMatch[2]) - 1;
      if (DSE_GRADES[idx]) return DSE_GRADES[idx];
    }
    return sys.defaultGrade;
  }

  function getGradeIndex(gradeStr) {
    const label = normalizeGradeForSystem('dse', gradeStr);
    const idx = DSE_GRADES.indexOf(label);
    return idx >= 0 ? idx + 1 : 12;
  }

  function getGradeLabelByIndex(level) {
    const n = Math.max(1, Math.min(12, Math.round(Number(level) || 12)));
    return DSE_GRADES[n - 1] || '中六';
  }

  function getStageKeyByLevel(level) {
    if (level <= 3) return 'p1_p3';
    if (level <= 6) return 'p4_p6';
    if (level <= 9) return 's1_s3';
    return 's4_s6';
  }

  function getStageCapLevel(level) {
    if (level <= 6) return 6;
    if (level <= 9) return 9;
    return 12;
  }

  function getStageDisplayName(level) {
    if (level <= 6) return '小学阶段';
    if (level <= 9) return '初中阶段';
    return '高中阶段';
  }

  function getGradeWindow(gradeStr, maxSpan = MAX_UPWARD_GRADE_SPAN) {
    const sys = EXAM_SYSTEMS[0];
    const grade = normalizeGradeForSystem(sys.id, gradeStr);
    const gradeLevel = getGradeIndex(grade);
    const span = Math.max(0, Math.min(11, Number.isFinite(Number(maxSpan)) ? Number(maxSpan) : MAX_UPWARD_GRADE_SPAN));
    const stageCapLevel = getStageCapLevel(gradeLevel);
    const maxAllowedLevel = Math.min(gradeLevel + span, stageCapLevel);
    const maxAllowedGrade = getGradeLabelByIndex(maxAllowedLevel);
    return {
      systemId: sys.id,
      systemName: sys.name,
      shortName: sys.shortName,
      grade,
      gradeLevel,
      minAllowedLevel: 1,
      minAllowedGrade: DSE_GRADES[0],
      maxAllowedLevel,
      maxAllowedGrade,
      stageCapLevel,
      stageCapGrade: getGradeLabelByIndex(stageCapLevel),
      stageName: getStageDisplayName(gradeLevel),
      allowedRangeText: `${DSE_GRADES[0]}至${maxAllowedGrade}`,
      upwardSpan: span,
      stageKey: getStageKeyByLevel(gradeLevel)
    };
  }

  function getUserProfile() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneSafe(DEFAULT_PROFILE);
      const parsed = JSON.parse(raw);
      const merged = {
        ...cloneSafe(DEFAULT_PROFILE),
        ...parsed,
        examSystem: EXAM_SYSTEMS[0].name,
        subjects: Array.isArray(parsed.subjects) && parsed.subjects.length
          ? parsed.subjects
          : cloneSafe(DEFAULT_SUBJECTS)
      };
      merged.grade = normalizeGradeForSystem(merged.examSystem, merged.grade);
      return merged;
    } catch (e) {
      return cloneSafe(DEFAULT_PROFILE);
    }
  }

  function saveUserProfile(next) {
    const merged = { ...getUserProfile(), ...next, examSystem: EXAM_SYSTEMS[0].name };
    merged.grade = normalizeGradeForSystem(merged.examSystem, merged.grade);
    try {
      global.localStorage && global.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch (e) {}
    return merged;
  }

  function getDseTier(gradeStr) {
    const g = String(gradeStr || '');
    if (/小[一二三四五六1-6]|P[1-6]|小学/i.test(g)) return 'primary';
    if (/中六|冲刺|S6/i.test(g)) return 's6';
    if (/中五|S5/i.test(g)) return 's5';
    if (/中四|S4/i.test(g)) return 's4';
    if (/中一|中二|中三|S[123]|初中/i.test(g)) return 'junior';
    return 's6';
  }


  global.StudyProfile = Object.assign(global.StudyProfile || {}, {
    STORAGE_KEY,
    DSE_GRADES,
    MAX_UPWARD_GRADE_SPAN,
    EXAM_SYSTEMS,
    DEFAULT_PROFILE,
    getExamSystemMeta,
    getGradesForSystem,
    getDefaultGrade,
    normalizeGradeForSystem,
    getGradeIndex,
    getGradeLabelByIndex,
    getStageKeyByLevel,
    getStageCapLevel,
    getStageDisplayName,
    getGradeWindow,
    getUserProfile,
    saveUserProfile,
    getDseTier
  });
})(window);
