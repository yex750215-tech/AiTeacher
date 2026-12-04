/**
 * 威学100 平板端公共基础工具 (公共/脚本/平板基础.js)
 * 提供：统一屏幕自适应缩放、页面转场导航、Toast 提示、HTML 转义、根路径解析
 */
(function (global) {
  'use strict';

  const PUBLIC_BASE = (function () {
    try {
      const cur = document.currentScript && document.currentScript.src;
      if (cur) return new URL('../', cur).href;
    } catch (e) {}
    return '../公共/';
  })();

  const ROOT_BASE = (function () {
    try {
      const cur = document.currentScript && document.currentScript.src;
      if (cur) return new URL('../../', cur).href;
    } catch (e) {}
    return '../';
  })();

  let currentMode = 'fit';
  let isNavigating = false;

  function updateScale() {
    const tablet = document.getElementById('tablet-device');
    if (!tablet) return;
    const indicator = document.getElementById('scale-indicator');
    const btnFit = document.getElementById('btn-fit');
    const btn100 = document.getElementById('btn-100');

    if (currentMode === 'fit') {
      const s = Math.min((window.innerWidth - 48) / 2064, (window.innerHeight - 48) / 1264);
      const scale = s > 0 ? s : 1;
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
  }

  function setScaleMode(mode) {
    currentMode = mode === '100' ? '100' : 'fit';
    updateScale();
  }

  function showToast(msg, durationMs) {
    const toast = document.getElementById('toast-msg');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.classList.remove('show');
    }, durationMs || 1700);
  }

  function navigateToPage(url, indicatorLeft) {
    if (isNavigating || !url) return;
    isNavigating = true;
    const navIndicator = document.getElementById('nav-indicator') || document.querySelector('[data-node-id="1:32"]');
    if (navIndicator && typeof indicatorLeft === 'number') {
      navIndicator.style.transition = 'left 0.22s cubic-bezier(0.4, 0, 0.2, 1)';
      navIndicator.style.left = indicatorLeft + 'px';
    }
    const vp = document.getElementById('viewport-container') || document.getElementById('tablet-screen');
    if (vp) vp.classList.add('page-leaving');
    setTimeout(() => {
      global.location.href = url;
    }, 170);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function resolveFromRoot(relPath) {
    return ROOT_BASE + String(relPath || '').replace(/^\/+/, '');
  }

  global.addEventListener('resize', updateScale);
  global.addEventListener('pageshow', () => {
    isNavigating = false;
    const vp = document.getElementById('viewport-container') || document.getElementById('tablet-screen');
    if (vp) vp.classList.remove('page-leaving');
  });

  if (typeof global.showToast !== 'function') global.showToast = showToast;
  if (typeof global.updateScale !== 'function') global.updateScale = updateScale;
  if (typeof global.setScaleMode !== 'function') global.setScaleMode = setScaleMode;
  if (typeof global.navigateToPage !== 'function') global.navigateToPage = navigateToPage;

  global.TabletCore = {
    PUBLIC_BASE,
    ROOT_BASE,
    updateScale,
    setScaleMode,
    showToast,
    navigateToPage,
    escapeHtml,
    resolveFromRoot
  };
})(window);
