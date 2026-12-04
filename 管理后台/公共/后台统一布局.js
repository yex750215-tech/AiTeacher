/**
 * 威学100 运营管理后台统一外框布局、跨模块导航、Toast 与公共工具 (管理后台/公共/后台统一布局.js)
 * 合并原 AI 管理中心与宠物管理后台两套重复布局，纯内联 SVG 离线可用
 */
(function (global) {
  'use strict';

  const AI_MENU_ITEMS = [
    {
      key: 'control',
      title: 'AI 使用量管控',
      badge: '模块一',
      href: '../../AI管理/使用量管控/使用量管控.html',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"/>'
    },
    {
      key: 'billing',
      title: 'AI 用量统计',
      badge: '模块二',
      href: '../../AI管理/用量统计/用量统计.html',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>'
    },
    {
      key: 'satisfaction',
      title: '批改满意度管理',
      badge: '模块三',
      href: '../../AI管理/满意度管理/满意度管理.html',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5"/>'
    }
  ];

  const PET_MENU_ITEMS = [
    {
      key: 'level',
      title: '等级成长',
      href: '../../宠物管理/等级成长管理/等级成长管理.html',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/>'
    },
    {
      key: 'carrot',
      title: '胡萝卜',
      href: '../../宠物管理/胡萝卜规则/胡萝卜规则.html',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>'
    },
    {
      key: 'appearance',
      title: '形象管理',
      href: '../../宠物管理/形象管理/形象管理.html',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"/>'
    },
    {
      key: 'outfit',
      title: '装扮管理',
      href: '../../宠物管理/装扮管理/装扮管理.html',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3l3.5 2L12 3l3.5 2L19 3l2 5-3 2v11H6V10L3 8l2-5z"/>'
    },
    {
      key: 'scene',
      title: '场景管理',
      href: '../../宠物管理/场景管理/场景管理.html',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>'
    },
    {
      key: 'partner',
      title: '伙伴管理',
      href: '../../宠物管理/伙伴管理/伙伴管理.html',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>'
    },
    {
      key: 'ledger',
      title: '统计明细',
      href: '../../宠物管理/积分明细统计/积分明细统计.html',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>'
    }
  ];

  const STATIC_MENUS = [
    { id: 'nav-portal', title: '门户管理', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"/>' },
    { id: 'nav-qbank', title: '题库管理', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>' },
    { id: 'nav-abroad', title: '择校留学', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"/>' },
    { id: 'nav-activity', title: '运营活动', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z"/>' }
  ];

  function svgIcon(pathD, cls = 'w-4 h-4') {
    return `<svg class="${cls}" fill="none" stroke="currentColor" viewBox="0 0 24 24">${pathD}</svg>`;
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'fixed top-5 left-1/2 -translate-x-1/2 z-[9999] flex flex-col items-center space-y-2 pointer-events-none';
      document.body.appendChild(container);
    }
    const colors = {
      success: 'bg-emerald-600 text-white',
      warning: 'bg-amber-500 text-white',
      error: 'bg-red-600 text-white',
      info: 'bg-slate-800 text-white'
    };
    const el = document.createElement('div');
    el.className = `px-4 py-2 rounded-lg shadow-lg text-xs font-semibold flex items-center gap-2 transition-all duration-300 ${colors[type] || colors.info}`;
    el.innerHTML = `<span>${escapeHtml(msg)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-8px)';
      setTimeout(() => el.remove(), 300);
    }, 2600);
  }

  function toggleMenuGroup(id) {
    const el = document.getElementById(id);
    const arrow = document.getElementById(id + '-arrow');
    if (!el) return;
    const closed = el.classList.contains('hidden');
    el.classList.toggle('hidden', !closed);
    if (arrow) {
      arrow.style.transform = closed ? 'rotate(180deg)' : 'rotate(0deg)';
    }
  }

  function renderAdminLayout(domain, activeKey) {
    const isAi = domain === 'ai';
    const currentItems = isAi ? AI_MENU_ITEMS : PET_MENU_ITEMS;
    const activeMeta = currentItems.find((m) => m.key === activeKey) || currentItems[0];
    const appMain = document.getElementById('page-main-content');
    const mainHtml = appMain ? appMain.innerHTML : '';

    const chevronSvg = '<svg class="w-3 h-3 text-gray-400 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>';
    const groupTitle = isAi ? 'AI 管理中心' : '宠物管理';
    const rootCrumb = isAi ? 'AI 老师' : '宠物';
    const welcomeHref = currentItems[0].href;
    const resetHandler = isAi ? 'AiAdminLayout.resetDemo()' : 'PetLayout.resetDemo()';

    const layoutHtml = `
      <div id="toast-container" class="fixed top-5 left-1/2 -translate-x-1/2 z-[9999] flex flex-col items-center space-y-2 pointer-events-none"></div>

      <header class="h-12 bg-white border-b border-gray-200 flex items-center justify-between px-4 shrink-0 z-30">
        <div class="flex items-center space-x-6">
          <div class="flex items-center space-x-2.5 w-[196px]">
            <div class="w-7 h-7 bg-primary rounded flex items-center justify-center text-white font-black text-base shadow-2xs">V</div>
            <span class="text-gray-900 font-bold text-[15px] tracking-wide">择校 - 威学一百</span>
          </div>
          <div class="hidden sm:flex items-center space-x-2 text-xs text-gray-500">
            <a href="${welcomeHref}" class="hover:text-gray-800">欢迎页</a>
            <span class="text-gray-300">/</span>
            <span class="text-gray-600">${groupTitle}</span>
            <span class="text-gray-300">/</span>
            <span class="font-semibold text-gray-900">${activeMeta.title}</span>
          </div>
        </div>

        <div class="flex items-center space-x-3 text-gray-500 text-xs">
          <a href="../../../前端/首页/index.html" target="_blank" class="px-2.5 py-1 rounded border border-gray-200 bg-white hover:border-primary hover:text-primary text-[11px] font-medium transition-colors">
            打开平板端预览
          </a>
          <button type="button" onclick="${resetHandler}" class="px-2.5 py-1 rounded border border-gray-200 bg-gray-50 hover:border-primary hover:text-primary text-[11px] font-medium transition-colors" title="重置本地演示数据至初始状态">
            重置演示数据
          </button>
          <div class="flex items-center space-x-2 pl-2 border-l border-gray-200">
            <div class="w-6 h-6 rounded-full bg-red-100 text-primary font-bold flex items-center justify-center text-[11px]">管</div>
            <span class="text-gray-700 font-medium hidden sm:inline">运营管理员</span>
          </div>
        </div>
      </header>

      <div class="flex-1 flex min-h-0 overflow-hidden">
        <aside class="w-[216px] bg-white border-r border-gray-200/90 flex flex-col justify-between shrink-0 z-20">
          <div class="flex-1 overflow-y-auto py-3 px-2.5 space-y-1 text-[13px]">
            <a href="javascript:void(0)" onclick="showToast('当前控制台已统一聚合【AI 管理中心】与【宠物管理】', 'info')" class="flex items-center space-x-2.5 px-3 py-2 rounded-md text-gray-700 hover:bg-gray-50 transition-colors">
              ${svgIcon('<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>', 'w-4 h-4 text-gray-400')}
              <span class="font-medium">欢迎页</span>
            </a>

            ${STATIC_MENUS.map((m) => `
              <div>
                <button onclick="AdminLayout.toggleMenuGroup('${m.id}')" class="w-full flex items-center justify-between px-3 py-2 rounded-md text-gray-700 hover:bg-gray-50 transition-colors">
                  <span class="flex items-center space-x-2.5">${svgIcon(m.icon, 'w-4 h-4 text-gray-400')}<span class="font-medium">${m.title}</span></span>
                  <span id="${m.id}-arrow">${chevronSvg}</span>
                </button>
                <div id="${m.id}" class="hidden pl-9 space-y-1 py-1 text-xs text-gray-500">
                  <div class="py-1 cursor-pointer hover:text-primary" onclick="showToast('当前控制台聚焦【${groupTitle}】', 'info')">模块列表</div>
                </div>
              </div>
            `).join('')}

            <!-- AI 管理中心 -->
            <div class="pt-0.5 space-y-1">
              <button onclick="AdminLayout.toggleMenuGroup('nav-ai-center')" class="w-full flex items-center justify-between px-3 py-2 rounded-md transition-colors ${isAi ? 'bg-red-50/80 text-primary' : 'text-gray-700 hover:bg-gray-50'}">
                <span class="flex items-center space-x-2.5">
                  ${svgIcon('<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/>', `w-4 h-4 ${isAi ? 'text-primary' : 'text-gray-400'}`)}
                  <span class="${isAi ? 'font-bold' : 'font-medium'}">AI 管理中心</span>
                </span>
                <span id="nav-ai-center-arrow" style="${isAi ? 'transform: rotate(180deg);' : ''}">${chevronSvg}</span>
              </button>
              <div id="nav-ai-center" class="${isAi ? '' : 'hidden '}pl-2.5 space-y-1 py-1 text-xs">
                ${AI_MENU_ITEMS.map((m) => {
                  const isCur = isAi && m.key === activeKey;
                  return `
                    <a href="${m.href}" class="flex items-center justify-between px-2.5 py-2 rounded-md transition-colors ${isCur ? 'bg-primaryLight text-primary font-semibold border border-red-200/70' : 'text-gray-600 hover:text-primary hover:bg-gray-50 font-medium'}">
                      <span class="flex items-center space-x-2">
                        ${svgIcon(m.icon, `w-3.5 h-3.5 shrink-0 ${isCur ? 'text-primary' : 'text-gray-400'}`)}
                        <span>${m.title}</span>
                      </span>
                      <span class="text-[10px] px-1.5 py-0.5 rounded ${isCur ? 'bg-white/80 text-primary' : 'bg-gray-100 text-gray-500'}">${m.badge}</span>
                    </a>`;
                }).join('')}
              </div>
            </div>

            <!-- 宠物管理 -->
            <div class="pt-0.5 space-y-1">
              <button onclick="AdminLayout.toggleMenuGroup('nav-pet')" class="w-full flex items-center justify-between px-3 py-2 rounded-md transition-colors ${!isAi ? 'bg-red-50/80 text-primary' : 'text-gray-700 hover:bg-gray-50'}">
                <span class="flex items-center space-x-2.5">
                  ${svgIcon('<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>', `w-4 h-4 ${!isAi ? 'text-primary' : 'text-gray-400'}`)}
                  <span class="${!isAi ? 'font-bold' : 'font-medium'}">宠物管理</span>
                </span>
                <span id="nav-pet-arrow" style="${!isAi ? 'transform: rotate(180deg);' : ''}">${chevronSvg}</span>
              </button>
              <div id="nav-pet" class="${!isAi ? '' : 'hidden '}pl-2.5 space-y-1 py-1 text-xs">
                ${PET_MENU_ITEMS.map((m) => {
                  const isCur = !isAi && m.key === activeKey;
                  return `
                    <a href="${m.href}" class="flex items-center space-x-2 px-2.5 py-2 rounded-md transition-colors ${isCur ? 'bg-primaryLight text-primary font-semibold border border-red-200/70' : 'text-gray-600 hover:text-primary hover:bg-gray-50 font-medium'}">
                      ${svgIcon(m.icon, `w-3.5 h-3.5 shrink-0 ${isCur ? 'text-primary' : 'text-gray-400'}`)}
                      <span>${m.title}</span>
                    </a>`;
                }).join('')}
              </div>
            </div>
          </div>

          <div class="p-2.5 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-400">
            <span class="px-1.5">威学管理后台 v2.0</span>
            <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold text-[10px]">${isAi ? 'AI 管控' : '宠物运营'}</span>
          </div>
        </aside>

        <main class="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#F5F7FA]">
          <div class="h-9 bg-white border-b border-gray-200 px-3 flex items-center space-x-1.5 shrink-0 overflow-x-auto text-xs">
            <span class="px-2.5 py-1 rounded bg-gray-100 text-gray-600 shrink-0">欢迎页</span>
            ${currentItems.map((m) => {
              const isCur = m.key === activeKey;
              return `<a href="${m.href}" class="px-2.5 py-1 rounded border shrink-0 transition-colors ${isCur ? 'bg-primaryLight border-red-200 text-primary font-semibold' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}">${m.title}</a>`;
            }).join('')}
          </div>

          <div class="flex-1 overflow-y-auto p-4">
            <div class="w-full space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2 text-xs text-gray-500">
                  <span>${rootCrumb}</span>
                  <span>/</span>
                  <span>${groupTitle}</span>
                  <span>/</span>
                  <span class="font-bold text-gray-800">${activeMeta.title}</span>
                </div>
                <div id="page-header-actions" class="flex flex-wrap items-center gap-2 shrink-0"></div>
              </div>
              <div id="page-work-area">${mainHtml}</div>
            </div>
          </div>

          <footer class="h-8 bg-white border-t border-gray-200/80 flex items-center justify-center text-[11px] text-gray-400 shrink-0">
            Copyright © 2026 择校 - 威学一百 · 统一运营管理后台
          </footer>
        </main>
      </div>
    `;

    document.body.className = 'bg-[#F5F7FA] text-gray-800 font-sans h-screen flex flex-col overflow-hidden text-sm';
    document.body.innerHTML = layoutHtml;
  }

  global.showToast = showToast;
  global.escapeHtml = escapeHtml;

  global.AdminLayout = {
    renderAdminLayout,
    toggleMenuGroup,
    svgIcon,
    showToast,
    escapeHtml
  };

  global.AiAdminLayout = {
    renderLayout: (activeKey) => renderAdminLayout('ai', activeKey),
    toggleMenuGroup,
    svgIcon,
    resetDemo() {
      let didReset = false;
      if (global.HwSatisfactionDB && typeof global.HwSatisfactionDB.resetToDefault === 'function') {
        global.HwSatisfactionDB.resetToDefault();
        didReset = true;
      } else if (global.AiAdminDB) {
        global.AiAdminDB.resetToDefault();
        didReset = true;
      }
      if (didReset) {
        showToast('已恢复初始演示数据', 'success');
        if (typeof global.renderPage === 'function') global.renderPage();
      }
    }
  };

  global.PetLayout = {
    renderLayout: (activeKey) => renderAdminLayout('pet', activeKey),
    toggleMenuGroup,
    svgIcon,
    resetDemo() {
      if (global.PetAdminDB) {
        global.PetAdminDB.resetToDefault();
        showToast('已恢复宠物管理后台初始演示数据', 'success');
        if (typeof global.renderPage === 'function') global.renderPage();
      }
    }
  };
})(window);
