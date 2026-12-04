/**
 * 宠物管理/形象管理 - 页面主控与视图渲染脚本 (管理后台/宠物管理/形象管理/脚本/页面主控.js)
 */
function renderPage() {
    const body = document.getElementById('appearance-page-body');
    if (!body) return;

    const growthStages = PetAdminDB.getGrowthStages();
    const maxLevel = PetAdminDB.getMaxLevel();

    body.innerHTML = `
        <!-- 1. 宠物成长形态配置卡片区 -->
        <div class="bg-white border border-gray-200 rounded-lg shadow-2xs overflow-hidden">
            <div class="px-4 py-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2 bg-white">
                <div class="flex flex-wrap items-center gap-2 text-xs">
                    <span class="font-bold text-gray-900 text-sm">宠物成长形态配置</span>
                    <span class="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-semibold border border-amber-200">共 ${growthStages.length} 个成长阶段 · 跨级自动长大</span>
                    <span class="px-2 py-0.5 rounded bg-slate-100 text-gray-600 font-medium border border-gray-200">当前等级体系 Lv.1 ~ Lv.${maxLevel}</span>
                </div>
                <span class="text-[11px] text-gray-400">宠物并非每级都变身，达到各阶段触发等级时自动蜕变新形象，与平板端实时联动</span>
            </div>

            <div class="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5 bg-slate-50/40">
                ${growthStages.map((g, idx) => {
                    const range = PetAdminDB.getGrowthStageRange(g.id);
                    const rangeText = range.minLevel === range.maxLevel
                        ? `Lv.${range.minLevel}`
                        : `Lv.${range.minLevel} ~ Lv.${range.maxLevel}`;
                    const previewHeight = Math.round(88 + idx * 14);
                    return `
                        <div class="relative bg-white border border-gray-200 rounded-xl p-3.5 flex flex-col justify-between hover:border-amber-300 hover:shadow-sm transition-all">
                            <div>
                                <div class="flex items-center justify-between gap-2 mb-2">
                                    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold text-white shadow-2xs" style="background:${escapeHtml(g.tagColor || '#f59e0b')}">
                                        阶段 ${g.stageNo} · ${escapeHtml(g.name)}
                                    </span>
                                    <span class="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono font-bold text-[11px] border border-slate-200">
                                        ${rangeText}
                                    </span>
                                </div>

                                <div class="h-36 rounded-lg bg-gradient-to-b from-amber-50/50 via-white to-slate-50 border border-gray-100 flex items-end justify-center pb-2 overflow-hidden relative">
                                    <img src="${PetAdminDB.resolveAssetUrl(g.spriteUrl)}" alt="${escapeHtml(g.formTitle)}" style="height:${previewHeight}px;" class="w-auto object-contain drop-shadow-sm transition-transform duration-300 hover:scale-105">
                                    <span class="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-white/90 text-[10px] font-semibold text-gray-500 border border-gray-200/80">
                                        体型 ×${Number(g.scale).toFixed(2)}
                                    </span>
                                </div>

                                <div class="mt-2.5 space-y-1">
                                    <div class="flex items-center justify-between gap-2">
                                        <span class="font-bold text-gray-900 text-sm">${escapeHtml(g.formTitle)}</span>
                                        <span class="text-[11px] font-semibold ${idx === 0 ? 'text-gray-400' : 'text-orange-600'}">
                                            ${idx === 0 ? 'Lv.1 初始形态' : `Lv.${g.startLevel} 触发长大`}
                                        </span>
                                    </div>
                                    <p class="text-[11px] text-gray-500 line-clamp-2 leading-relaxed">${escapeHtml(g.desc)}</p>
                                </div>
                            </div>

                            <div class="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-[11px]">
                                <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-mono text-[10px] border border-slate-200">${escapeHtml(g.animKey)}</span>
                                <button type="button" onclick="openEditGrowthModal('${g.id}')" class="text-blue-600 hover:text-blue-800 font-semibold">编辑配置</button>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}

PetLayout.renderLayout('appearance');
PetAdminDB.subscribe(renderPage);
renderPage();
