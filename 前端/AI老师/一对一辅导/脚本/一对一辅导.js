/**
 * 一对一辅导主控制器 (AI老师/一对一辅导/脚本/一对一辅导.js)
 */
(function (global) {
  'use strict';
  const T = (global.__TutorCtx = global.__TutorCtx || {});
  const $ = (id) => document.getElementById(id);

  let isNavigating = false;
  let toastTimer = null;

  function updateScale() {
    const tablet = $('tablet-device');
    if (!tablet) return;
    const scale = Math.min((window.innerWidth - 48) / 2064, (window.innerHeight - 48) / 1264);
    tablet.style.transform = `scale(${scale > 0 ? scale : 1})`;
  }

  function showToast(msg, ms = 1800) {
    const el = $('studio-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms);
  }

  function navigateToPage(url) {
    if (isNavigating) return;
    isNavigating = true;
    if (global.TeacherVoice) global.TeacherVoice.stop();
    const vp = $('viewport-container');
    if (vp) vp.classList.add('page-leaving');
    setTimeout(() => { global.location.href = url; }, 160);
  }

  function getStudyContext() {
    if (global.StudyProfile && typeof global.StudyProfile.getUserProfile === 'function') {
      const prof = global.StudyProfile.getUserProfile();
      const sys = global.StudyProfile.getExamSystemMeta(prof.examSystem);
      return {
        systemId: sys.id,
        systemName: sys.name,
        shortName: sys.shortName,
        grade: prof.grade || sys.defaultGrade || '中六',
        nickname: prof.nickname || '同学'
      };
    }
    return { systemId: 'dse', systemName: '香港DSE考试体系', shortName: '香港 DSE', grade: '中六', nickname: '同学' };
  }

  function getTargetUrl(cardKey) {
    const ctx = getStudyContext();
    const gradeParam = encodeURIComponent(ctx.grade);
    const sysParam = encodeURIComponent(ctx.systemId);
    if (cardKey === 'english') return `../写作/index.html?from=tutor&subject=english&system=${sysParam}&grade=${gradeParam}`;
    if (cardKey === 'chinese') return `../写作/index.html?from=tutor&subject=chinese&system=${sysParam}&grade=${gradeParam}`;
    if (cardKey === 'diagnosis') return `../学情诊断/index.html?from=tutor&system=${sysParam}&grade=${gradeParam}`;
    if (cardKey === 'speaking') {
      const examMap = { dse: 'DSE', ielts: 'IELTS', toefl: 'TOEFL', gaokao: 'GAOKAO', alevel: 'ALEVEL' };
      const examCode = examMap[ctx.systemId] || 'DSE';
      return `../口语/index.html?from=tutor&exam=${examCode}&grade=${gradeParam}`;
    }
    return '../index.html';
  }

    function mountCardFrames() {
    const svgNs = 'http://www.w3.org/2000/svg';
    document.querySelectorAll('.holo-card-shell').forEach((shell, idx) => {
      if (shell.querySelector('.holo-card-frame-svg')) return;
      const uid = 'cf' + idx;
      const w = shell.clientWidth || 408;
      const h = shell.clientHeight || 296;
      const c = 24;
      const b = 11;
      const ci = 19;
      const svg = document.createElementNS(svgNs, 'svg');
      svg.setAttribute('class', 'holo-card-frame-svg');
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svg.setAttribute('preserveAspectRatio', 'none');
      svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = `
        <defs>
          <linearGradient id="${uid}OutRim" x1="0" y1="0" x2="${w}" y2="${h}" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.98" />
            <stop offset="45%" stop-color="#c2e0ff" stop-opacity="0.9" />
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0.95" />
          </linearGradient>
          <radialGradient id="${uid}Face" cx="50%" cy="42%" r="68%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.99" />
            <stop offset="56%" stop-color="#f6faff" stop-opacity="0.96" />
            <stop offset="100%" stop-color="#e4effe" stop-opacity="0.94" />
          </radialGradient>
          <linearGradient id="${uid}InRim" x1="${b}" y1="${b}" x2="${w - b}" y2="${h - b}" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.98" />
            <stop offset="55%" stop-color="#c4ddff" stop-opacity="0.82" />
            <stop offset="100%" stop-color="#eef5ff" stop-opacity="0.94" />
          </linearGradient>
        </defs>
        <polygon points="${c + 1},2 ${w - c - 1},2 ${w - 2},${c + 1} ${w - 2},${h - c - 1} ${w - c - 1},${h - 2} ${c + 1},${h - 2} 2,${h - c - 1} 2,${c + 1}" fill="none" stroke="url(#${uid}OutRim)" stroke-width="2.6" />
        <polygon points="${b + ci},${b} ${w - b - ci},${b} ${w - b},${b + ci} ${w - b},${h - b - ci} ${w - b - ci},${h - b} ${b + ci},${h - b} ${b},${h - b - ci} ${b},${b + ci}" fill="url(#${uid}Face)" stroke="url(#${uid}InRim)" stroke-width="1.8" />
      `;
      shell.insertBefore(svg, shell.firstChild);
    });
  }


  T.getStudyContext = getStudyContext;
  T.showToast = showToast;

  function bindEvents() {
    window.addEventListener('resize', updateScale);
    window.addEventListener('pageshow', () => {
      isNavigating = false;
      const vp = $('viewport-container');
      if (vp) vp.classList.remove('page-leaving');
    });
    $('btn-back').addEventListener('click', () => {
      const params = new URLSearchParams(window.location.search);
      const back = params.get('from') === 'home' ? '../../首页/index.html' : '../index.html';
      navigateToPage(back);
    });
    document.querySelectorAll('.home-card-slot').forEach((card) => {
      card.addEventListener('click', () => navigateToPage(getTargetUrl(card.dataset.target)));
    });
    if (T.bindModalEvents) T.bindModalEvents();
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (window.location.protocol === 'file:' && global.AiBridge && typeof global.AiBridge.checkHealth === 'function') {
      try {
        const h = await global.AiBridge.checkHealth(true);
        if (h && h.online) {
          window.location.replace('http://localhost:8766/' + encodeURIComponent('AI老师') + '/' + encodeURIComponent('一对一辅导') + '/index.html' + (window.location.search || ''));
          return;
        }
      } catch (e) {}
    }
    updateScale();
    mountCardFrames();
    bindEvents();
  });
})(window);
