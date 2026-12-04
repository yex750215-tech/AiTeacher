/**
 * 模块一 - 子视图 2：用户配额使用率、有效时长与特批管控 (AI老师/后台/使用量管控/脚本_用户使用率与时长.js)
 */
(function (global) {
    'use strict';

    function setFilter(key, val) {
        ControlPageState.userFilters[key] = val;
        renderPage();
    }

    function resetFilters() {
        ControlPageState.userFilters = { period: 'today', planCode: '', status: '', keyword: '' };
        renderPage();
    }

    function rateBarColor(rate) {
        if (rate >= 95) return 'bg-rose-500';
        if (rate >= 80) return 'bg-amber-500';
        if (rate >= 40) return 'bg-blue-500';
        return 'bg-emerald-500';
    }

    function statusBadge(u) {
        if (u.status === 'blocked') {
            return '<span class="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">风控封禁</span>';
        }
        if (u.isWhitelist) {
            return '<span class="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">白名单免限</span>';
        }
        if (u.rates.maxRate >= 90) {
            return '<span class="px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 text-[10px] font-bold">即将触顶</span>';
        }
        if (u.rates.maxRate >= 75) {
            return '<span class="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">高饱和预警</span>';
        }
        return '<span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">正常使用</span>';
    }

    function render() {
        const f = ControlPageState.userFilters;
        const allUsers = AiAdminDB.getUserStatsList(f.period);
        const groups = AiAdminDB.getUserGroups();

        const list = allUsers.filter(u => {
            const uGroups = Array.isArray(u.groupCodes) && u.groupCodes.length ? u.groupCodes : [u.planCode];
            if (f.planCode && !uGroups.includes(f.planCode)) return false;
            if (f.status === 'blocked' && u.status !== 'blocked') return false;
            if (f.status === 'whitelist' && !u.isWhitelist) return false;
            if (f.status === 'warn' && !(u.rates.maxRate >= 75 && u.status !== 'blocked')) return false;
            if (f.status === 'normal' && (u.status === 'blocked' || u.rates.maxRate >= 75)) return false;
            if (f.keyword) {
                const kw = f.keyword.toLowerCase();
                if (!u.userName.toLowerCase().includes(kw) && !u.userId.toLowerCase().includes(kw) && !u.school.toLowerCase().includes(kw)) {
                    return false;
                }
            }
            return true;
        }).sort((a, b) => b.rates.maxRate - a.rates.maxRate);

        const periodLabel = f.period === 'today' ? '今日' : f.period === '7d' ? '近 7 天' : '累计全部';

        return `
            <!-- 筛选与防挂机时长口径说明 -->
            <div class="px-4 py-2.5 border-b border-gray-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div class="flex flex-wrap items-center gap-2">
                    <div class="inline-flex rounded-md border border-gray-300 bg-white overflow-hidden">
                        ${[
                            { k: 'today', l: '今日' },
                            { k: '7d', l: '近 7 天' },
                            { k: 'all', l: '全部' }
                        ].map(item => `
                            <button type="button" onclick="ControlUsersView.setFilter('period', '${item.k}')" class="px-2.5 py-1.5 font-medium ${f.period === item.k ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-50'}">${item.l}</button>
                        `).join('')}
                    </div>
                    <select onchange="ControlUsersView.setFilter('planCode', this.value)" class="border border-gray-300 rounded-md px-2.5 py-1.5 bg-white text-gray-700">
                        <option value="">全部用户分类</option>
                        ${groups.map(pl => `<option value="${pl.code}" ${f.planCode === pl.code ? 'selected' : ''}>${escapeHtml(pl.name)}</option>`).join('')}
                    </select>
                    <select onchange="ControlUsersView.setFilter('status', this.value)" class="border border-gray-300 rounded-md px-2.5 py-1.5 bg-white text-gray-700">
                        <option value="">全部管控状态</option>
                        <option value="warn" ${f.status === 'warn' ? 'selected' : ''}>高饱和预警 (≥75%)</option>
                        <option value="blocked" ${f.status === 'blocked' ? 'selected' : ''}>风控封禁</option>
                        <option value="whitelist" ${f.status === 'whitelist' ? 'selected' : ''}>白名单特批</option>
                        <option value="normal" ${f.status === 'normal' ? 'selected' : ''}>正常使用</option>
                    </select>
                    <div class="flex items-center">
                        <input id="usr-ctrl-search" type="text" value="${escapeHtml(f.keyword)}" onkeydown="if(event.key==='Enter') ControlUsersView.setFilter('keyword', this.value)" placeholder="搜索学员姓名 / ID / 学校..." class="w-48 px-3 py-1.5 border border-gray-300 rounded-l-md bg-white focus:outline-none focus:border-primary">
                        <button type="button" onclick="ControlUsersView.setFilter('keyword', document.getElementById('usr-ctrl-search').value)" class="px-3 py-1.5 bg-gray-100 border border-l-0 border-gray-300 rounded-r-md hover:bg-gray-200 font-medium">查询</button>
                    </div>
                    <button type="button" onclick="ControlUsersView.resetFilters()" class="px-2 py-1 text-gray-500 hover:text-primary">重置</button>
                </div>
                <div class="text-[11px] text-gray-500">
                    有效时长按 <b class="text-gray-700">30s 交互心跳 + 3 分钟无操作截断</b> 统计（剔除后台挂机）
                </div>
            </div>

            <!-- 用户使用率与时长监控表 -->
            <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse min-w-[1220px] text-xs">
                    <thead class="bg-gray-50 border-b border-gray-200 text-gray-700 font-semibold">
                        <tr>
                            <th class="py-3 px-4 w-48">学员信息 / 套餐</th>
                            <th class="py-3 px-3 w-28">管控状态</th>
                            <th class="py-3 px-3 w-52">今日配额使用率（次 / Token / 时长）</th>
                            <th class="py-3 px-3 w-40">${periodLabel}调用量 & Token</th>
                            <th class="py-3 px-3 w-36">${periodLabel}有效使用时长</th>
                            <th class="py-3 px-3 w-44">个人加油包 & 可用时段</th>
                            <th class="py-3 px-3 w-40">高频功能分布</th>
                            <th class="py-3 px-4 w-36 text-center">操作</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-100">
                        ${list.length ? list.map(u => {
                            const uGroups = Array.isArray(u.groupCodes) && u.groupCodes.length ? u.groupCodes : [u.planCode];
                            const hasAddon = (u.addonCalls > 0 || u.addonTokens > 0 || u.addonDurationMin > 0);
                            const topFeats = u.byFeature.slice(0, 2);
                            const todayDurMin = Math.round(u.todayAgg.durationSec / 60);
                            const matchedCount = (u.quota && u.quota.matchedPolicies) ? u.quota.matchedPolicies.length : 0;

                            return `
                                <tr class="hover:bg-slate-50/80 transition-colors ${u.status === 'blocked' ? 'bg-rose-50/25' : ''}">
                                    <td class="py-3 px-4">
                                        <div class="flex items-center gap-1.5">
                                            <span class="font-bold text-gray-900">${escapeHtml(u.userName)}</span>
                                            <span class="font-mono text-[10px] text-gray-400">${u.userId}</span>
                                        </div>
                                        <div class="mt-1 flex items-center gap-1 flex-wrap">
                                            ${uGroups.map(gc => {
                                                const gm = AiAdminDB.getGroupMeta(gc);
                                                return `<span class="px-1.5 py-0.5 rounded border text-[10px] font-semibold ${gm.cls}">${escapeHtml(gm.name)}</span>`;
                                            }).join('')}
                                            ${matchedCount > 1 ? `<span class="text-[10px] text-amber-700 font-medium">命中${matchedCount}策略</span>` : ''}
                                        </div>
                                        <div class="text-[10px] text-gray-400 mt-0.5">${escapeHtml(u.grade)}</div>
                                    </td>
                                    <td class="py-3 px-3">
                                        <div>${statusBadge(u)}</div>
                                        <div class="text-[10px] text-gray-400 mt-1">最近活跃 ${u.lastActiveAt.slice(5, 16)}</div>
                                    </td>
                                    <td class="py-3 px-3 space-y-1.5">
                                        <div class="flex items-center justify-between text-[11px]">
                                            <span class="text-gray-500">综合峰值使用率</span>
                                            <span class="font-mono font-bold ${u.rates.maxRate >= 80 ? 'text-rose-600' : 'text-gray-800'}">${u.rates.maxRate}%</span>
                                        </div>
                                        <div class="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                                            <div class="h-full ${rateBarColor(u.rates.maxRate)} transition-all" style="width:${u.rates.maxRate}%"></div>
                                        </div>
                                        <div class="flex items-center justify-between text-[10px] font-mono text-gray-500">
                                            <span>次 ${u.todayAgg.calls}/${u.quota.dailyCallsCap}</span>
                                            <span>Tok ${u.rates.tokensRate}%</span>
                                            <span>时 ${todayDurMin}/${u.quota.dailyDurMinCap}m</span>
                                        </div>
                                    </td>
                                    <td class="py-3 px-3 font-mono">
                                        <div class="font-bold text-gray-900">${u.periodAgg.calls} 次</div>
                                        <div class="text-[11px] text-indigo-700 mt-0.5">${AiUsageUtils.formatTokens(u.periodAgg.totalTokens)} Tokens</div>
                                        <div class="text-[10px] text-gray-400">入 ${AiUsageUtils.formatTokens(u.periodAgg.promptTokens)} / 出 ${AiUsageUtils.formatTokens(u.periodAgg.completionTokens)}</div>
                                    </td>
                                    <td class="py-3 px-3">
                                        <div class="font-mono font-bold text-purple-700 text-sm">${AiUsageUtils.formatDuration(u.periodAgg.durationSec)}</div>
                                        <div class="text-[10px] text-gray-400 mt-0.5">
                                            日均/单次 ${u.periodAgg.calls ? AiUsageUtils.formatDuration(Math.round(u.periodAgg.durationSec / u.periodAgg.calls)) : '0秒'}
                                        </div>
                                    </td>
                                    <td class="py-3 px-3 text-[11px]">
                                        <div class="font-mono text-gray-700">时段 ${u.quota.timeStart}~${u.quota.timeEnd}</div>
                                        ${hasAddon
                                            ? `<div class="mt-0.5 text-emerald-700 font-medium">加油包：+${u.addonCalls}次 / +${AiUsageUtils.formatTokens(u.addonTokens)} / +${u.addonDurationMin}分</div>`
                                            : `<div class="mt-0.5 text-gray-400">无额外加油包</div>`
                                        }
                                    </td>
                                    <td class="py-3 px-3">
                                        ${topFeats.length ? topFeats.map(ft => `
                                            <div class="flex items-center justify-between text-[11px] leading-5">
                                                <span class="text-gray-700 truncate max-w-[100px]">${escapeHtml(ft.featureName.replace('DSE ', ''))}</span>
                                                <span class="font-mono text-gray-500">${ft.calls}次 · ${AiUsageUtils.formatDuration(ft.durationSec)}</span>
                                            </div>
                                        `).join('') : '<span class="text-gray-400 text-[11px]">该周期暂无使用</span>'}
                                    </td>
                                    <td class="py-3 px-4 text-center space-x-2 whitespace-nowrap">
                                        <button type="button" onclick="openUserQuotaModal('${u.userId}')" class="text-primary hover:text-primaryHover font-semibold">调配/风控</button>
                                        <a href="../用量统计/用量统计.html?tab=users&userId=${encodeURIComponent(u.userId)}" class="text-blue-600 hover:text-blue-800 font-medium">查用量</a>
                                    </td>
                                </tr>
                            `;
                        }).join('') : `
                            <tr><td colspan="8" class="py-12 text-center text-gray-400">暂无匹配的用户记录</td></tr>
                        `}
                    </tbody>
                </table>
            </div>
        `;
    }

    global.ControlUsersView = {
        render,
        setFilter,
        resetFilters
    };
})(window);
