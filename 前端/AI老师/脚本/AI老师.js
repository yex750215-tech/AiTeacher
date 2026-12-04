/**
 * AI老师主页主控制器 (AI老师/脚本/AI老师.js)
 */
(function (global) {
  'use strict';
  const A = (global.__AiTeacherCtx = global.__AiTeacherCtx || {});

let currentMode = 'fit';

function showToast(msg) {
  const toast = document.getElementById('toast-msg');
  if (toast) {
    toast.innerText = msg;
    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.classList.remove('show');
    }, 1600);
  }
}

function updateScale() {
  const tablet = document.getElementById('tablet-device');
  if (!tablet) return;
  if (currentMode === 'fit') {
    const scale = Math.min((window.innerWidth - 48) / 2064, (window.innerHeight - 48) / 1264);
    tablet.style.transform = `scale(${scale > 0 ? scale : 1})`;
  } else {
    tablet.style.transform = 'scale(1)';
  }
}

window.addEventListener('resize', updateScale);

let isNavigating = false;
function navigateToPage(url, indicatorLeft) {
  if (isNavigating) return;
  isNavigating = true;
  const navIndicator = document.getElementById('nav-indicator');
  if (navIndicator && typeof indicatorLeft === 'number') {
    navIndicator.style.transition = 'left 0.22s cubic-bezier(0.4, 0, 0.2, 1)';
    navIndicator.style.left = indicatorLeft + 'px';
  }
  const vp = document.getElementById('viewport-container');
  if (vp) vp.classList.add('page-leaving');
  setTimeout(() => {
    window.location.href = url;
  }, 170);
}

window.addEventListener('pageshow', () => {
  isNavigating = false;
  const vp = document.getElementById('viewport-container');
  if (vp) vp.classList.remove('page-leaving');
  renderAiAssistantPanel();
});

function openDiagnosisModal() {
  const prof = global.StudyProfile ? global.StudyProfile.getUserProfile() : { examSystem: '香港DSE考试体系', grade: '中六' };
  const sys = global.StudyProfile ? global.StudyProfile.getExamSystemMeta(prof.examSystem) : { id: 'dse' };
  const targetUrl = `./学情诊断/index.html?system=${encodeURIComponent(sys.id)}&grade=${encodeURIComponent(prof.grade || '中六')}`;
  navigateToPage(targetUrl);
}

function renderAiAssistantPanel() {
  if (!global.StudyProfile) return;
  const cfg = global.StudyProfile.getAiAssistantConfig();
  const dTitle = document.getElementById('diag-title');
  const dPill = document.getElementById('diag-pill');
  const dDesc = document.getElementById('diag-desc');
  if (dTitle) dTitle.textContent = cfg.diagnosis.title;
  if (dPill) dPill.textContent = cfg.diagnosis.pill;
  if (dDesc) dDesc.textContent = cfg.diagnosis.desc;

  const grid = document.getElementById('bento-4-grid');
  if (grid && Array.isArray(cfg.cards)) {
    grid.innerHTML = cfg.cards.map(c => {
      const iconSvg = (A.BENTO_SVG_ICONS[c.icon] || A.BENTO_SVG_ICONS.more)();
      const handler = c.actionType === 'nav'
        ? `navigateToPage('${c.url.replace(/'/g, "\\'")}')`
        : `openFeatureModal('${c.modalKey}')`;
      return `
        <div onclick="${handler}" class="interactive-card rounded-[24px] p-[22px] bg-[#f4f8ff] hover:bg-[#edf4ff] border border-[#e6efff] flex flex-col justify-between" data-card-id="${c.id}">
          <div class="flex items-start justify-between">
            <div class="w-[60px] h-[60px] rounded-[20px] ${c.bgClass} flex items-center justify-center ${c.shadowClass}">
              ${iconSvg}
            </div>
          </div>
          <div>
            <h3 class="text-[24px] font-semibold text-[#2c2d2f] leading-[30px] m-0 whitespace-nowrap">${c.title}</h3>
            <p class="mt-[6px] text-[17px] text-[#7c8799] leading-[22px] m-0 line-clamp-2">${c.desc}</p>
          </div>
        </div>
      `;
    }).join('');
  }
}

global.showToast = showToast;
global.updateScale = updateScale;
global.navigateToPage = navigateToPage;
global.openDiagnosisModal = openDiagnosisModal;
global.renderAiAssistantPanel = renderAiAssistantPanel;

global.addEventListener('DOMContentLoaded', () => {
  updateScale();
  renderAiAssistantPanel();
});
global.addEventListener('pageshow', () => {
  renderAiAssistantPanel();
});
})(window);
