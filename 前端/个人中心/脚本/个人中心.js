/**
 * 个人中心主控制器 (个人中心/脚本/个人中心.js)
 */
(function (global) {
  'use strict';
  const PC = (global.__ProfileCtx = global.__ProfileCtx || {});
  const PROFILE_STORAGE_KEY = 'weixue_user_profile_v1';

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

  function structuredCloneSafe(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadProfile() {
    if (global.StudyProfile && typeof global.StudyProfile.getUserProfile === 'function') {
      return global.StudyProfile.getUserProfile();
    }
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (!raw) return structuredCloneSafe(DEFAULT_PROFILE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredCloneSafe(DEFAULT_PROFILE),
        ...parsed,
        subjects: Array.isArray(parsed.subjects) && parsed.subjects.length ? parsed.subjects : structuredCloneSafe(DEFAULT_SUBJECTS)
      };
    } catch (e) {
      return structuredCloneSafe(DEFAULT_PROFILE);
    }
  }

  let userProfile = loadProfile();

  function renderProfile() {
    document.getElementById('meta-uid').textContent = `UID:${userProfile.uid}`;
    document.getElementById('meta-phone').textContent = `手机:${userProfile.phone}`;
    document.getElementById('ribbon-nickname').textContent = userProfile.nickname;
    document.getElementById('val-nickname').textContent = userProfile.nickname;
    document.getElementById('val-gender').textContent = userProfile.gender;
    document.getElementById('val-region').textContent = userProfile.region;
    document.getElementById('val-school').textContent = userProfile.school;
    document.getElementById('val-exam-system').textContent = userProfile.examSystem;
    document.getElementById('val-grade').textContent = userProfile.grade;
    document.getElementById('val-term').textContent = userProfile.term;
    const enabledCount = (userProfile.subjects || []).filter(s => s.enabled).length;
    document.getElementById('val-subjects').textContent = `${enabledCount}个学科`;
  }

  function saveProfile(nextProfile) {
    if (global.StudyProfile && typeof global.StudyProfile.saveUserProfile === 'function') {
      userProfile = global.StudyProfile.saveUserProfile(nextProfile);
    } else {
      userProfile = nextProfile;
      try { localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(userProfile)); } catch (e) {}
    }
    renderProfile();
  }

  function escHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function closeModal() {
    const mask = document.getElementById('profile-modal-mask');
    if (mask) mask.classList.remove('open');
  }

  function openEditModal(type) {
    if (type === 'basic') return PC.openBasicInfoModal();
    if (type === 'subjects') return PC.openSubjectsModal();
    if (type === 'logout') return PC.openLogoutModal();
    return PC.openChoiceModal(type);
  }

  function goBackHome() {
    if (global.TabletCore && typeof global.TabletCore.navigateToPage === 'function') {
      global.TabletCore.navigateToPage('../首页/index.html');
    } else {
      global.location.href = '../首页/index.html';
    }
  }

  PC.getUserProfile = () => userProfile;
  PC.saveProfile = saveProfile;
  PC.escHtml = escHtml;
  PC.closeModal = closeModal;
  PC.showToast = (msg) => (global.showToast ? global.showToast(msg) : undefined);

  global.closeModal = closeModal;
  global.openEditModal = openEditModal;
  global.goBackHome = goBackHome;

  global.addEventListener('DOMContentLoaded', () => {
    if (global.updateScale) global.updateScale();
    renderProfile();
  });
})(window);
