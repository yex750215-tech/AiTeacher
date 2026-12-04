/**
 * 宠物管理/场景管理 - 页面主控与视图渲染脚本 (管理后台/宠物管理/场景管理/脚本/页面主控.js)
 */
let filters = { status: '', keyword: '', viewMode: 'grid' };

        function setFilter(k, v) { filters[k] = v; renderPage(); }
        function resetFilters() { filters = { status: '', keyword: '', viewMode: filters.viewMode }; renderPage(); }

        function setDefaultScene(id) {
            const db = PetAdminDB.getState();
            const target = db.scenes.find(s => s.id === id);
            if (!target || target.status !== 'active' || target.unlockLevel !== 1) {
                showToast('仅「已上架」且「Lv.1解锁」的场景可设为默认兜底场景', 'error');
                return;
            }
            db.scenes.forEach(s => { s.isDefault = (s.id === id); });
            PetAdminDB.save();
            showToast(`已将【${target.name}】设为系统默认兜底场景`, 'success');
        }

        function renderPage() {
            const db = PetAdminDB.getState();
            const scenes = db.scenes.filter(s => {
                if (filters.status && s.status !== filters.status) return false;
                if (filters.keyword) {
                    const kw = filters.keyword.toLowerCase();
                    const keyStr = (s.sceneKey || `scene_${s.id}`).toLowerCase();
                    if (!s.name.toLowerCase().includes(kw) && !s.desc.toLowerCase().includes(kw) && !keyStr.includes(kw)) return false;
                }
                return true;
            }).sort((a, b) => (a.unlockLevel - b.unlockLevel) || (a.sort - b.sort));

            const activeCount = db.scenes.filter(s => s.status === 'active').length;
            const defaultScene = db.scenes.find(s => s.isDefault);
            const body = document.getElementById('scene-page-body');
            if (!body) return;

            body.innerHTML = `
                <div class="px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                        <img src="${PetAdminDB.resolveAssetUrl('资源/图标/场景图标.png')}" class="w-6 h-6 object-contain" alt="场景">
                        <span><b>客户端内置映射：</b>伴学场景美术与动效由 APP 发版内置写死，后台仅通过 <code>APP 场景资源 Key</code> 映射配置场景名称、解锁等级与默认场景（默认按解锁等级排序，不支持自由新增或删除）。</span>
                    </div>
                    <span class="text-[11px] font-semibold">已上架 ${activeCount} / 共 ${db.scenes.length} 个</span>
                </div>

                <div class="bg-white border border-gray-200 rounded-lg shadow-2xs overflow-hidden">
                    <div class="px-4 py-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2.5">
                        <div class="flex flex-wrap items-center gap-2 text-xs">
                            <select onchange="setFilter('status', this.value)" class="border border-gray-300 rounded-md px-2.5 py-1.5 bg-white text-gray-700">
                                <option value="">全部状态</option>
                                <option value="active" ${filters.status === 'active' ? 'selected' : ''}>● 已上架</option>
                                <option value="inactive" ${filters.status === 'inactive' ? 'selected' : ''}>○ 已下架</option>
                            </select>
                            <div class="flex items-center">
                                <input id="scene-search" type="text" value="${escapeHtml(filters.keyword)}" onkeydown="if(event.key==='Enter') setFilter('keyword', this.value)" placeholder="搜索场景名称、资源Key..." class="w-48 px-3 py-1.5 border border-gray-300 rounded-l-md text-xs focus:outline-none focus:border-primary">
                                <button onclick="setFilter('keyword', document.getElementById('scene-search').value)" class="px-3 py-1.5 bg-gray-50 border border-l-0 border-gray-300 rounded-r-md hover:bg-gray-100 font-medium">查询</button>
                            </div>
                            <button onclick="resetFilters()" class="px-2 py-1.5 text-gray-500 hover:text-primary">重置</button>
                        </div>

                        <span class="text-[11px] text-gray-400">客户端随版本预置，仅支持规则映射配置</span>
                    </div>

                    ${renderGrid(scenes)}
                </div>
            `;
        }

        function renderGrid(scenes) {
            if (!scenes.length) return `<div class="py-12 text-center text-gray-400 text-xs">暂无符合条件的场景</div>`;
            return `
                <div class="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    ${scenes.map(sc => {
                        const isActive = sc.status === 'active';
                        return `
                            <div class="border rounded-xl overflow-hidden bg-white flex flex-col justify-between transition-all hover:shadow-md ${sc.isDefault ? 'border-amber-400 ring-1 ring-amber-300' : 'border-gray-200'}">
                                <div>
                                    <div class="relative h-36 bg-slate-100 overflow-hidden group cursor-pointer" onclick="openScenePreviewModal('${sc.id}')">
                                        <img src="${PetAdminDB.resolveAssetUrl(sc.thumbUrl)}" alt="${escapeHtml(sc.name)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${!isActive ? 'grayscale opacity-70' : ''}">
                                        <div class="absolute top-2 left-2 flex items-center gap-1">
                                            <span class="px-2 py-0.5 rounded-full bg-black/65 text-white text-[11px] font-bold">Lv.${sc.unlockLevel} 解锁</span>
                                            ${sc.isDefault ? '<span class="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[11px] font-bold">默认兜底</span>' : ''}
                                        </div>
                                        <div class="absolute top-2 right-2">
                                            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isActive ? 'bg-emerald-500 text-white' : 'bg-gray-600 text-white'}">${isActive ? '已上架' : '已下架'}</span>
                                        </div>
                                    </div>
                                    <div class="px-3 py-2.5 space-y-1.5">
                                        <div class="flex items-center justify-between">
                                            <h4 class="font-bold text-gray-900 text-sm">${escapeHtml(sc.name)}</h4>
                                        </div>
                                        <div>
                                            <span class="inline-block px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[10px] border border-slate-200">APP Key: ${escapeHtml(sc.sceneKey || ('scene_' + sc.id))}</span>
                                        </div>
                                    </div>
                                </div>
                                <div class="px-3 py-2.5 bg-gray-50 border-t border-gray-100 flex items-center justify-between text-xs">
                                    ${!sc.isDefault && isActive && sc.unlockLevel === 1
                                        ? `<button onclick="setDefaultScene('${sc.id}')" class="text-amber-600 hover:text-amber-800 font-medium">设为默认</button>`
                                        : `<span class="text-[11px] text-gray-400">${sc.isDefault ? '系统初始场景' : `Lv.${sc.unlockLevel} 解锁`}</span>`
                                    }
                                    <div class="space-x-2.5">
                                        <button onclick="openEditSceneModal('${sc.id}')" class="text-blue-600 hover:text-blue-800 font-medium">编辑</button>
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }

        PetLayout.renderLayout('scene');
        PetAdminDB.subscribe(renderPage);
        renderPage();
