/**
 * 模块一 - 子视图 3：可扩展业务模块与 AI 功能目录 (AI老师/后台/使用量管控/脚本_模块与功能目录.js)
 * 展示 DSE 现有 5 项功能 + 雅思 / 托福 / A-Level / 国际学校备考 / 香港备考 零改造扩展蓝图
 */
(function (global) {
    'use strict';

    function selectModule(code) {
        ControlPageState.catalogFilterModule = ControlPageState.catalogFilterModule === code ? '' : code;
        renderPage();
    }

    function toggleModule(code) {
        const res = AiAdminDB.toggleModuleStatus(code);
        if (res.ok) {
            const stText = res.module.status === 'online' ? '已上线开放（下属预留功能已可配置启用）' : '已切换为规划预留态';
            showToast(`业务模块【${res.module.name}】${stText}`, res.module.status === 'online' ? 'success' : 'info');
        }
    }

    function toggleFeature(featureCode, checked) {
        const res = AiAdminDB.toggleFeatureEnabled(featureCode, checked);
        if (res.ok) {
            showToast(`功能【${res.feature.fullName}】已${checked ? '启用并接入网关管控' : '停用拦截'}`, checked ? 'success' : 'warning');
        }
    }

    function render() {
        const db = AiAdminDB.getState();
        const activeMod = ControlPageState.catalogFilterModule;
        const featStats7d = new Map(AiAdminDB.getFeatureStats('7d').map(x => [x.featureCode, x]));
        const modMap = new Map(db.modules.map(m => [m.code, m]));

        const visibleFeatures = db.features.filter(f => !activeMod || f.moduleCode === activeMod);

        return `
            <div class="p-4 space-y-4">
                <!-- 1. 业务模块卡片墙（展示横向扩展能力） -->
                <div>
                    <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <div>
                            <h3 class="text-sm font-bold text-gray-900">业务模块目录（一级扩展维度）</h3>
                            <p class="text-[11px] text-gray-500 mt-0.5">当前聚焦 DSE 现有模块，未来新增雅思、托福、A-Level、国际学校备考、香港备考可直接在此一键启用或新增，零代码接入用量管控与统计。</p>
                        </div>
                        <button type="button" onclick="openAddModuleFeatureModal('module')" class="px-3 py-1.5 rounded-md border border-gray-300 bg-white hover:border-primary hover:text-primary text-xs font-medium">
                            + 新增业务模块
                        </button>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                        ${db.modules.map(m => {
                            const isOnline = m.status === 'online';
                            const isSelected = activeMod === m.code;
                            const modFeats = db.features.filter(f => f.moduleCode === m.code);
                            const enabledCnt = modFeats.filter(f => f.enabled).length;
                            return `
                                <div onclick="ControlCatalogView.selectModule('${m.code}')" class="cursor-pointer rounded-xl border p-3.5 transition-all ${isSelected ? 'border-primary ring-2 ring-red-100 bg-red-50/20' : isOnline ? 'border-gray-200 bg-white hover:border-gray-300' : 'border-dashed border-gray-300 bg-slate-50/70 hover:border-gray-400'}">
                                    <div class="flex items-start justify-between gap-2">
                                        <div>
                                            <div class="flex items-center gap-2">
                                                <span class="font-bold text-gray-900 text-sm">${escapeHtml(m.name)}</span>
                                                <span class="px-1.5 py-0.5 rounded border text-[10px] font-mono font-semibold ${m.badgeCls}">${escapeHtml(m.code)}</span>
                                                ${isOnline
                                                    ? '<span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold">已上线</span>'
                                                    : '<span class="px-1.5 py-0.5 rounded bg-gray-200 text-gray-600 text-[10px] font-semibold">扩展预留</span>'
                                                }
                                            </div>
                                            <p class="text-[11px] text-gray-500 mt-1.5 leading-relaxed">${escapeHtml(m.desc)}</p>
                                        </div>
                                    </div>
                                    <div class="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-[11px]">
                                        <span class="text-gray-600">AI 功能：<b class="font-mono text-gray-900">${enabledCnt}</b> / ${modFeats.length} 启用</span>
                                        <div class="flex items-center gap-2" onclick="event.stopPropagation()">
                                            <button type="button" onclick="openAddModuleFeatureModal('feature', '${m.code}')" class="text-blue-600 hover:text-blue-800 font-medium">+ 加功能</button>
                                            <button type="button" onclick="ControlCatalogView.toggleModule('${m.code}')" class="px-2 py-0.5 rounded border text-[11px] font-medium ${isOnline ? 'border-gray-300 text-gray-600 hover:border-rose-400 hover:text-rose-600' : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}">
                                                ${isOnline ? '设为预留' : '一键上线'}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>

                <!-- 2. AI 功能清单表 -->
                <div class="border border-gray-200 rounded-lg overflow-hidden">
                    <div class="px-4 py-2.5 bg-slate-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div class="flex items-center gap-2">
                            <span class="font-bold text-gray-900">AI 功能注册清单（三级能力码）</span>
                            ${activeMod
                                ? `<span class="px-2 py-0.5 rounded bg-primaryLight text-primary font-semibold">筛选模块：${escapeHtml((modMap.get(activeMod) || {}).name || activeMod)} <button onclick="ControlCatalogView.selectModule('${activeMod}')" class="ml-1">✕</button></span>`
                                : '<span class="text-gray-500">展示全部模块功能</span>'
                            }
                        </div>
                        <button type="button" onclick="openAddModuleFeatureModal('feature', '${activeMod || 'dse'}')" class="px-2.5 py-1 rounded bg-primary hover:bg-primaryHover text-white font-semibold">
                            + 新增 AI 功能
                        </button>
                    </div>
                    <div class="overflow-x-auto">
                        <table class="w-full text-left border-collapse min-w-[1040px] text-xs">
                            <thead class="bg-gray-50 border-b border-gray-200 text-gray-700 font-semibold">
                                <tr>
                                    <th class="py-2.5 px-4 w-52">功能名称 & 唯一能力码</th>
                                    <th class="py-2.5 px-3 w-28">所属业务模块</th>
                                    <th class="py-2.5 px-3 w-24">能力大类</th>
                                    <th class="py-2.5 px-3 w-28">推荐管控口径</th>
                                    <th class="py-2.5 px-3 w-40 text-right">近7日调用 / Token & 时长</th>
                                    <th class="py-2.5 px-3 w-24 text-center">接入状态</th>
                                    <th class="py-2.5 px-4 w-28 text-center">网关开关 / 策略</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-gray-100">
                                ${visibleFeatures.map(ft => {
                                    const mod = modMap.get(ft.moduleCode) || { name: ft.moduleCode, badgeCls: 'bg-gray-100 text-gray-700 border-gray-200' };
                                    const cap = AiAdminDB.CAPABILITY_META[ft.capabilityCode] || { name: ft.capabilityCode, cls: 'bg-gray-100 text-gray-700 border-gray-200' };
                                    const stat = featStats7d.get(ft.featureCode);
                                    const isOnline = ft.devStatus === 'online';
                                    return `
                                        <tr class="hover:bg-slate-50/80 ${!isOnline ? 'bg-gray-50/50 text-gray-500' : ''}">
                                            <td class="py-2.5 px-4">
                                                <div class="font-bold ${isOnline ? 'text-gray-900' : 'text-gray-600'}">${escapeHtml(ft.fullName)}</div>
                                                <div class="font-mono text-[10px] text-gray-400 mt-0.5">${escapeHtml(ft.featureCode)}</div>
                                            </td>
                                            <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded border text-[11px] font-semibold ${mod.badgeCls}">${escapeHtml(mod.name)}</span></td>
                                            <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded border text-[11px] font-medium ${cap.cls}">${escapeHtml(cap.name)}</span></td>
                                            <td class="py-2.5 px-3 text-gray-700 font-medium">${escapeHtml(ft.controlMode)}</td>
                                            <td class="py-2.5 px-3 text-right font-mono">
                                                ${stat && stat.calls > 0
                                                    ? `<div class="font-bold text-gray-900">${stat.calls} 次 · ${AiUsageUtils.formatTokens(stat.totalTokens)}</div><div class="text-[11px] text-purple-700">${AiUsageUtils.formatDuration(stat.durationSec)}</div>`
                                                    : '<span class="text-gray-400">-</span>'
                                                }
                                            </td>
                                            <td class="py-2.5 px-3 text-center">
                                                ${isOnline
                                                    ? '<span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">已上线</span>'
                                                    : '<span class="px-2 py-0.5 rounded bg-gray-100 text-gray-500 border border-gray-200 text-[10px] font-medium">待接入</span>'
                                                }
                                            </td>
                                            <td class="py-2.5 px-4 text-center">
                                                <div class="inline-flex items-center gap-2.5">
                                                    <label class="relative inline-flex items-center cursor-pointer" title="${ft.enabled ? '关闭后将拦截该功能所有 AI 请求' : '开启并上线该功能'}">
                                                        <input type="checkbox" class="sr-only peer" ${ft.enabled ? 'checked' : ''} onchange="ControlCatalogView.toggleFeature('${ft.featureCode}', this.checked)">
                                                        <div class="w-8 h-4.5 bg-gray-300 rounded-full peer peer-checked:bg-emerald-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:after:translate-x-3.5"></div>
                                                    </label>
                                                    <button type="button" onclick="openEditPolicyModal('', '${ft.featureCode}')" class="text-blue-600 hover:text-blue-800 font-medium text-[11px]">配限额</button>
                                                </div>
                                            </td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
    }

    global.ControlCatalogView = {
        render,
        selectModule,
        toggleModule,
        toggleFeature
    };
})(window);
