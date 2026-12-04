/**
 * 宠物管理/装扮管理 - 页面主控与视图渲染脚本 (管理后台/宠物管理/装扮管理/脚本/页面主控.js)
 */
let filters = { status: '', keyword: '' };

        function setFilter(k, v) { filters[k] = v; renderPage(); }
        function resetFilters() { filters = { status: '', keyword: '' }; renderPage(); }

        function renderPage() {
            const db = PetAdminDB.getState();
            const list = db.outfits.filter(item => {
                if (filters.status && item.status !== filters.status) return false;
                if (filters.keyword) {
                    const kw = filters.keyword.toLowerCase();
                    const keyStr = (item.animKey || `anim_${item.id}`).toLowerCase();
                    if (!item.name.toLowerCase().includes(kw) && !keyStr.includes(kw)) return false;
                }
                return true;
            }).sort((a, b) => (a.unlockLevel - b.unlockLevel) || (a.sort - b.sort));

            const activeCount = db.outfits.filter(o => o.status === 'active').length;
            const body = document.getElementById('outfit-page-body');
            if (!body) return;

            body.innerHTML = `
                <div class="bg-white border border-gray-200 rounded-lg shadow-2xs overflow-hidden">
                    <div class="px-4 py-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2.5">
                        <div class="flex flex-wrap items-center gap-2 text-xs">
                            <select onchange="setFilter('status', this.value)" class="border border-gray-300 rounded-md px-2.5 py-1.5 bg-white text-gray-700">
                                <option value="">全部状态</option>
                                <option value="active" ${filters.status === 'active' ? 'selected' : ''}>● 已上架</option>
                                <option value="inactive" ${filters.status === 'inactive' ? 'selected' : ''}>○ 已下架</option>
                            </select>
                            <div class="flex items-center">
                                <input id="outfit-search" type="text" value="${escapeHtml(filters.keyword)}" onkeydown="if(event.key==='Enter') setFilter('keyword', this.value)" placeholder="搜索装扮名称、资源Key..." class="w-48 px-3 py-1.5 border border-gray-300 rounded-l-md text-xs focus:outline-none focus:border-primary">
                                <button onclick="setFilter('keyword', document.getElementById('outfit-search').value)" class="px-3 py-1.5 bg-gray-50 border border-l-0 border-gray-300 rounded-r-md hover:bg-gray-100 font-medium">查询</button>
                            </div>
                            <button onclick="resetFilters()" class="px-2 py-1.5 text-gray-500 hover:text-primary">重置</button>
                        </div>
                        <div class="flex items-center gap-3 text-[11px] text-gray-400">
                            <span>客户端随版本预置，仅支持规则映射配置</span>
                            <span class="px-2 py-0.5 rounded bg-slate-100 text-gray-600 border border-gray-200 font-semibold">已上架 ${activeCount} / 共 ${db.outfits.length} 套</span>
                        </div>
                    </div>

                    ${renderGrid(list)}
                </div>
            `;
        }

        function renderGrid(list) {
            if (!list.length) return `<div class="py-12 text-center text-gray-400 text-xs">暂无符合条件的装扮配置</div>`;
            return `
                <div class="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    ${list.map(item => {
                        const isActive = item.status === 'active';
                        const thumbPath = PetAdminDB.normalizeResourcePath(item.thumbUrl || '资源/装扮/装扮_默认形象.jpg');
                        return `
                            <div class="border rounded-xl overflow-hidden bg-white flex flex-col justify-between transition-all hover:shadow-md ${item.isDefault ? 'border-amber-400 ring-1 ring-amber-300' : 'border-gray-200'}">
                                <div>
                                    <div class="relative h-40 bg-white border-b border-gray-100 overflow-hidden group cursor-pointer flex items-center justify-center p-2" onclick="openOutfitPreviewModal('${item.id}')">
                                        <img src="${PetAdminDB.resolveAssetUrl(thumbPath)}" alt="${escapeHtml(item.name)}" class="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300 ${!isActive ? 'grayscale opacity-70' : ''}">
                                        <div class="absolute top-2 left-2 flex items-center gap-1">
                                            <span class="px-2 py-0.5 rounded-full bg-black/65 text-white text-[11px] font-bold">${item.isDefault ? '永久默认' : `Lv.${item.unlockLevel} 解锁`}</span>
                                            ${item.isDefault ? '<span class="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[11px] font-bold">默认兜底</span>' : ''}
                                        </div>
                                        <div class="absolute top-2 right-2">
                                            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isActive ? 'bg-emerald-500 text-white' : 'bg-gray-600 text-white'}">${isActive ? '已上架' : '已下架'}</span>
                                        </div>
                                    </div>
                                    <div class="px-3 py-2.5 space-y-1.5">
                                        <div class="flex items-center justify-between gap-2">
                                            <h4 class="font-bold text-gray-900 text-sm truncate">${escapeHtml(item.name)}</h4>
                                            <span class="text-[11px] text-gray-400 shrink-0">${(item.equippedCount || 0).toLocaleString()} 人穿戴</span>
                                        </div>
                                        <div>
                                            <span class="inline-block px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[10px] border border-slate-200">APP Key: ${escapeHtml(item.animKey || ('anim_' + item.id))}</span>
                                        </div>
                                    </div>
                                </div>
                                <div class="px-3 py-2.5 bg-gray-50 border-t border-gray-100 flex items-center justify-between text-xs">
                                    <span class="text-[11px] text-gray-400">${item.isDefault ? '系统初始形象' : `Lv.${item.unlockLevel} 解锁`}</span>
                                    <div class="space-x-2.5">
                                        <button onclick="openOutfitPreviewModal('${item.id}')" class="text-gray-600 hover:text-primary font-medium">预览</button>
                                        <button onclick="openEditOutfitModal('${item.id}')" class="text-blue-600 hover:text-blue-800 font-medium">编辑</button>
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }

        PetLayout.renderLayout('outfit');
        PetAdminDB.subscribe(renderPage);
        renderPage();
