/**
 * 科目学习页面交互与导航控制 (前端/科目/公共/脚本/科目页面交互.js)
 */
(function (global) {
  'use strict';
  const S = (global.__SubjectCtx = global.__SubjectCtx || {});
  const cfg = S.cfg || S.SUBJECT_CONFIGS[window.SUBJECT_KEY || 'math'] || S.SUBJECT_CONFIGS.math;


  let currentMode = 'fit';

  window.showToast = function (msg) {
    const toast = document.getElementById('toast-msg');
    if (toast) {
      toast.innerText = msg;
      toast.classList.add('show');
      clearTimeout(toast._timer);
      toast._timer = setTimeout(() => {
        toast.classList.remove('show');
      }, 1600);
    }
  };

  window.updateScale = function () {
    const tablet = document.getElementById('tablet-device');
    const indicator = document.getElementById('scale-indicator');
    const btnFit = document.getElementById('btn-fit');
    const btn100 = document.getElementById('btn-100');
    if (!tablet) return;
    if (currentMode === 'fit') {
      const padding = 48;
      const scaleX = (window.innerWidth - padding) / 2064;
      const scaleY = (window.innerHeight - padding) / 1264;
      const scale = Math.min(scaleX, scaleY);
      tablet.style.transform = `scale(${scale})`;
      if (indicator) indicator.innerText = Math.round(scale * 100) + '%';
      if (btnFit) btnFit.classList.add('active');
      if (btn100) btn100.classList.remove('active');
    } else {
      tablet.style.transform = 'scale(1)';
      if (indicator) indicator.innerText = '100%';
      if (btn100) btn100.classList.add('active');
      if (btnFit) btnFit.classList.remove('active');
    }
  };

  window.setScaleMode = function (mode) {
    currentMode = mode;
    window.updateScale();
  };

  window.toggleFullscreen = function () {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  let isNavigating = false;
  window.navigateToPage = function (url, indicatorLeft) {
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
  };

  function alignActiveIndicator() {
    const activeTab = document.querySelector('.nav-tab-item.active');
    const navBar = document.querySelector('[data-node-id="114:831"]');
    const navInd = document.getElementById('nav-indicator');
    if (!activeTab || !navBar || !navInd) return;
    const textEl = activeTab.querySelector('p') || activeTab;
    const navRect = navBar.getBoundingClientRect();
    const txtRect = textEl.getBoundingClientRect();
    if (navRect.width > 0 && txtRect.width > 0) {
      const scale = navRect.width / 2000;
      const relCenter = (txtRect.left + txtRect.width / 2 - navRect.left) / (scale || 1);
      navInd.style.left = Math.round(relCenter - 14) + 'px';
    }
  }

  document.title = `威学100 - ${cfg.name}页面`;
  document.body.insertAdjacentHTML('afterbegin', S.renderSubjectHtml());

  window.addEventListener('pageshow', () => {
    isNavigating = false;
    const vp = document.getElementById('viewport-container');
    if (vp) vp.classList.remove('page-leaving');
  });

  window.addEventListener('resize', () => {
    window.updateScale();
    alignActiveIndicator();
  });

  window.addEventListener('DOMContentLoaded', () => {
    window.updateScale();
    alignActiveIndicator();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(alignActiveIndicator).catch(() => {});
    }

    document.querySelectorAll('[data-node-id="114:1391"], [data-node-id="114:1418"]').forEach((el) => {
      el.classList.add('btn-go');
    });

    const cardMap = [
      { id: '114:1394', title: '校内同步' },
      { id: '114:1340', title: '进阶培优' },
      { id: '114:959', title: 'AI讲题' },
      { id: '114:1199', title: 'AI精准练' },
      { id: '114:1554', title: cfg.cards[0].title, url: cfg.cards[0].url },
      { id: '114:1571', title: cfg.cards[1].title, url: cfg.cards[1].url },
      { id: '114:1594', title: cfg.cards[2].title, url: cfg.cards[2].url },
      { id: '114:1621', title: cfg.cards[3].title, url: cfg.cards[3].url }
    ];

    cardMap.forEach((item) => {
      const el = document.querySelector(`[data-node-id="${item.id}"]`);
      if (el) {
        el.classList.add('interactive-card');
        el.addEventListener('click', () => {
          if (item.url) {
            window.navigateToPage(item.url);
          } else {
            window.showToast('进入专项：' + item.title);
          }
        });
      }
    });
  });
})(window);
