/**
 * 宠物管理后台 - 统一外框布局、导航、Toast 与公共工具 (公共/后台布局.js)
 * 采用纯内联 SVG 图标，不依赖外部图标 CDN，离线打开也可完整显示
 */
(function (global) {
    const MENU_ITEMS = [
        { key: 'level', title: '等级成长', href: '../等级成长管理/等级成长管理.html', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/>' },
        { key: 'carrot', title: '胡萝卜', href: '../胡萝卜规则/胡萝卜规则.html', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>' },
        { key: 'outfit', title: '装扮管理', href: '../装扮管理/装扮管理.html', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3l3.5 2L12 3l3.5 2L19 3l2 5-3 2v11H6V10L3 8l2-5z"/>' },
        { key: 'scene', title: '场景管理', href: '../场景管理/场景管理.html', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>' },
        { key: 'partner', title: '伙伴管理', href: '../伙伴管理/伙伴管理.html', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>' },
        { key: 'ledger', title: '统计明细', href: '../积分明细统计/积分明细统计.html', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>' }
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

    function renderLayout(activeKey) {
        const activeMeta = MENU_ITEMS.find(m => m.key === activeKey) || MENU_ITEMS[0];
        const appMain = document.getElementById('page-main-content');
        const mainHtml = appMain ? appMain.innerHTML : '';

        const chevronSvg = `<svg class="w-3 h-3 text-gray-400 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>`;

        const staticMenus = [
            { id: 'nav-portal', title: '门户管理', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"/>' },
            { id: 'nav-qbank', title: '题库管理', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>' },
            { id: 'nav-abroad', title: '择校留学', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"/>' },
            { id: 'nav-activity', title: '运营活动', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z"/>' },
            { id: 'nav-article', title: '文章资讯', icon: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>' }
        ];

        const layoutHtml = `
            <div id="toast-container" class="fixed top-5 left-1/2 -translate-x-1/2 z-[9999] flex flex-col items-center space-y-2 pointer-events-none"></div>

            <!-- 顶部全局 Header -->
            <header class="h-12 bg-white border-b border-gray-200 flex items-center justify-between px-4 shrink-0 z-30">
                <div class="flex items-center space-x-6">
                    <div class="flex items-center space-x-2.5 w-[196px]">
                        <div class="w-7 h-7 bg-primary rounded flex items-center justify-center text-white font-black text-base shadow-2xs">V</div>
                        <span class="text-gray-900 font-bold text-[15px] tracking-wide">择校 - 威学一百</span>
                    </div>

                    <div class="hidden sm:flex items-center space-x-2 text-xs text-gray-500">
                        <a href="../等级成长管理/等级成长管理.html" class="hover:text-gray-800">欢迎页</a>
                        <span class="text-gray-300">/</span>
                        <span class="text-gray-600">宠物管理</span>
                        <span class="text-gray-300">/</span>
                        <span class="font-semibold text-gray-900">${activeMeta.title}</span>
                    </div>
                </div>

                <div class="flex items-center space-x-3 text-gray-500 text-xs">
                    <div class="flex items-center space-x-2">
                        <div class="w-6 h-6 rounded-full bg-gray-200 text-gray-700 font-bold flex items-center justify-center text-[11px]">1</div>
                        <span class="text-gray-700 font-medium hidden sm:inline">17363308091</span>
                    </div>
                </div>
            </header>

            <div class="flex-1 flex min-h-0 overflow-hidden">
                <!-- 左侧主导航 -->
                <aside class="w-[216px] bg-white border-r border-gray-200/90 flex flex-col justify-between shrink-0 z-20">
                    <div class="flex-1 overflow-y-auto py-3 px-2.5 space-y-1 text-[13px]">
                        <a href="javascript:void(0)" onclick="showToast('当前控制台聚焦【宠物管理】业务模块', 'info')" class="flex items-center space-x-2.5 px-3 py-2 rounded-md text-gray-700 hover:bg-gray-50 transition-colors">
                            ${svgIcon('<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>', 'w-4 h-4 text-gray-400')}
                            <span class="font-medium">欢迎页</span>
                        </a>

                        ${staticMenus.map(m => `
                            <div>
                                <button onclick="PetLayout.toggleMenuGroup('${m.id}')" class="w-full flex items-center justify-between px-3 py-2 rounded-md text-gray-700 hover:bg-gray-50 transition-colors">
                                    <span class="flex items-center space-x-2.5">${svgIcon(m.icon, 'w-4 h-4 text-gray-400')}<span class="font-medium">${m.title}</span></span>
                                    <span id="${m.id}-arrow">${chevronSvg}</span>
                                </button>
                                <div id="${m.id}" class="hidden pl-9 space-y-1 py-1 text-xs text-gray-500">
                                    <div class="py-1 cursor-pointer hover:text-primary" onclick="showToast('演示聚焦【宠物管理】模块', 'info')">模块列表</div>
                                </div>
                            </div>
                        `).join('')}

                        <!-- 单词管理 -->
                        <div>
                            <button onclick="PetLayout.toggleMenuGroup('nav-word')" class="w-full flex items-center justify-between px-3 py-2 rounded-md text-gray-700 hover:bg-gray-50 transition-colors">
                                <span class="flex items-center space-x-2.5">
                                    ${svgIcon('<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/>', 'w-4 h-4 text-gray-400')}
                                    <span class="font-medium">单词管理</span>
                                </span>
                                <span id="nav-word-arrow">${chevronSvg}</span>
                            </button>
                            <div id="nav-word" class="hidden pl-8 space-y-0.5 py-1 text-xs text-gray-600">
                                <a href="../../../威学背单词/单词后台/单词管理/词库/词库.html" target="_blank" class="block px-2.5 py-1.5 rounded hover:bg-gray-50 hover:text-primary">词库</a>
                                <a href="../../../威学背单词/单词后台/单词管理/词书管理/词书管理.html" target="_blank" class="block px-2.5 py-1.5 rounded hover:bg-gray-50 hover:text-primary">词书管理</a>
                                <a href="../../../威学背单词/单词后台/单词管理/单词题型/单词题型.html" target="_blank" class="block px-2.5 py-1.5 rounded hover:bg-gray-50 hover:text-primary">单词题型</a>
                                <a href="../../../威学背单词/单词后台/单词管理/业务应用/业务应用.html" target="_blank" class="block px-2.5 py-1.5 rounded hover:bg-gray-50 hover:text-primary">业务应用</a>
                            </div>
                        </div>

                        <!-- 【一级菜单】宠物管理（单词管理正下方） -->
                        <div class="pt-0.5 space-y-1">
                            <button onclick="PetLayout.toggleMenuGroup('nav-pet')" class="w-full flex items-center justify-between px-3 py-2 rounded-md bg-red-50/70 text-primary transition-colors">
                                <span class="flex items-center space-x-2.5">
                                    ${svgIcon('<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>', 'w-4 h-4 text-primary')}
                                    <span class="font-bold">宠物管理</span>
                                </span>
                                <span id="nav-pet-arrow" style="transform: rotate(180deg);">${chevronSvg}</span>
                            </button>
                            <div id="nav-pet" class="pl-3 space-y-1 py-1 text-xs">
                                ${MENU_ITEMS.map(m => {
                                    const isCur = m.key === activeKey;
                                    return `
                                        <a href="${m.href}" class="flex items-center space-x-2 px-3 py-2 rounded-md transition-colors ${isCur ? 'bg-primaryLight text-primary font-semibold border border-red-200/70' : 'text-gray-600 hover:text-primary hover:bg-gray-50 font-medium'}">
                                            ${svgIcon(m.icon, `w-3.5 h-3.5 ${isCur ? 'text-primary' : 'text-gray-400'}`)}
                                            <span>${m.title}</span>
                                        </a>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    </div>

                    <div class="p-2.5 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-400">
                        <span class="px-1.5">Pet Console v1.0</span>
                    </div>
                </aside>

                <!-- 右侧工作区 -->
                <main class="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#F5F7FA]">
                    <!-- 多页签栏 -->
                    <div class="h-9 bg-white border-b border-gray-200 px-3 flex items-center space-x-1.5 shrink-0 overflow-x-auto text-xs">
                        <span class="px-2.5 py-1 rounded bg-gray-100 text-gray-600 shrink-0">欢迎页</span>
                        ${MENU_ITEMS.map(m => {
                            const isCur = m.key === activeKey;
                            return `
                                <a href="${m.href}" class="px-2.5 py-1 rounded border shrink-0 transition-colors ${isCur ? 'bg-primaryLight border-red-200 text-primary font-semibold' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}">
                                    ${m.title}
                                </a>
                            `;
                        }).join('')}
                    </div>

                    <!-- 主内容滚动区（无右侧冗余副标题） -->
                    <div class="flex-1 overflow-y-auto p-4">
                        <div class="w-full space-y-3">
                            <div class="flex items-center justify-between gap-2">
                                <div class="flex items-center gap-2 text-xs text-gray-500">
                                    <span>宠物</span>
                                    <span>/</span>
                                    <span>宠物管理</span>
                                    <span>/</span>
                                    <span class="font-bold text-gray-800">${activeMeta.title}</span>
                                </div>
                                <div id="page-header-actions" class="flex items-center gap-2 shrink-0"></div>
                            </div>
                            <div id="page-work-area">${mainHtml}</div>
                        </div>
                    </div>

                    <footer class="h-8 bg-white border-t border-gray-200/80 flex items-center justify-center text-[11px] text-gray-400 shrink-0">
                        Copyright © 2026 择校 - 威学一百 2019粤ICP备14096392号
                    </footer>
                </main>
            </div>
        `;

        document.body.className = 'bg-[#F5F7FA] text-gray-800 font-sans h-screen flex flex-col overflow-hidden text-sm select-none';
        document.body.innerHTML = layoutHtml;
    }

    global.showToast = showToast;
    global.escapeHtml = escapeHtml;
    global.PetLayout = {
        renderLayout,
        toggleMenuGroup,
        resetDemo() {
            PetAdminDB.resetToDefault();
            showToast('已恢复宠物管理后台初始演示数据', 'success');
            if (typeof global.renderPage === 'function') global.renderPage();
        }
    };
})(window);
