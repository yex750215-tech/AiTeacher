/**
 * 宠物管理/伙伴管理 - 页面主控与视图渲染脚本 (管理后台/宠物管理/伙伴管理/脚本/页面主控.js)
 */
function setDefaultPartner(id) {
            const db = PetAdminDB.getState();
            const target = db.partners.find(x => x.id === id);
            if (!target || target.status !== 'active' || target.unlockLevel !== 1) {
                showToast('仅「已上架」且「Lv.1解锁」的伙伴可设为初始默认伙伴', 'error');
                return;
            }
            db.partners.forEach(x => { x.isDefault = (x.id === id); });
            PetAdminDB.save();
            showToast(`已将【${target.name}】设为新学员初始地面陪伴伙伴`, 'success');
        }

        function renderPage() {
            const db = PetAdminDB.getState();
            const body = document.getElementById('partner-page-body');
            if (!body) return;

            const activeCount = db.partners.filter(p => p.status === 'active').length;

            body.innerHTML = `
                <div class="bg-white border border-gray-200 rounded-lg shadow-2xs overflow-hidden">
                    <div class="px-4 py-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
                        <div class="flex items-center gap-2 text-xs">
                            <span class="font-bold text-gray-900 text-sm">地面陪伴伙伴</span>
                            <span class="px-2 py-0.5 rounded bg-slate-100 text-gray-600 font-medium border border-gray-200">${db.partners.length} 个</span>
                        </div>
                        <div class="flex items-center gap-3 text-[11px] text-gray-400">
                            <span>客户端随版本预置，仅支持规则映射配置</span>
                            <span class="px-2 py-0.5 rounded bg-slate-100 text-gray-600 border border-gray-200 font-semibold">已上架 ${activeCount} / 共 ${db.partners.length} 个</span>
                        </div>
                    </div>

                    ${renderCompanions(db.partners)}
                </div>
            `;
        }

        function renderCompanions(partners) {
            const list = [...partners].sort((a, b) => (a.unlockLevel - b.unlockLevel) || (a.sort - b.sort));
            return `
                <div class="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    ${list.map(p => {
                        const isActive = p.status === 'active';
                        return `
                            <div class="border rounded-xl p-4 flex flex-col justify-between ${p.isDefault ? 'border-amber-400 bg-amber-50/20' : 'border-gray-200 bg-white'}">
                                <div>
                                    <div class="flex items-start gap-3">
                                        <div class="w-20 h-20 rounded-xl bg-slate-50 border border-gray-200 p-1.5 flex items-center justify-center shrink-0 relative">
                                            <img src="${PetAdminDB.resolveAssetUrl(p.spriteUrl)}" alt="${escapeHtml(p.name)}" class="w-full h-full object-contain ${!isActive ? 'grayscale opacity-60' : ''}">
                                            <span class="absolute -top-2 -left-2 px-1.5 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold shadow">Lv.${p.unlockLevel}</span>
                                        </div>
                                        <div class="flex-1 min-w-0">
                                            <div class="flex items-center justify-between gap-1">
                                                <h4 class="font-bold text-gray-900 text-sm truncate">${escapeHtml(p.name)}</h4>
                                                <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${isActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-gray-100 text-gray-500 border border-gray-200'}">
                                                    ${isActive ? '● 已上架' : '○ 已下架'}
                                                </span>
                                            </div>
                                            <div class="mt-1.5">
                                                <span class="inline-block px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[10px] border border-slate-200">APP Key: ${escapeHtml(p.partnerKey || ('partner_' + p.id))}</span>
                                            </div>
                                            ${p.isDefault ? '<span class="inline-block mt-1.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold">初始默认陪伴</span>' : ''}
                                        </div>
                                    </div>
                                </div>

                                <div class="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                                    <span class="text-[11px] text-gray-400">${p.isDefault ? '系统初始伙伴' : `Lv.${p.unlockLevel} 解锁`}</span>
                                    <div class="space-x-2.5">
                                        ${!p.isDefault && isActive && p.unlockLevel === 1 ? `<button onclick="setDefaultPartner('${p.id}')" class="text-amber-600 hover:text-amber-800 font-medium">设为默认</button>` : ''}
                                        <button onclick="openEditPartnerModal('${p.id}')" class="text-blue-600 hover:text-blue-800 font-medium">编辑</button>
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }

        PetLayout.renderLayout('partner');
        PetAdminDB.subscribe(renderPage);
        renderPage();
