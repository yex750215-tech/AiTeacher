/**
 * 模块二 - 子视图 2：按每个用户统计使用量 (AI老师/后台/用量统计/脚本_用户用量统计.js)
 */
(function (global) {
    'use strict';

    function setFilter(key, val) {
        BillingPageState.userFilters[key] = val;
        renderPage();
    }

    function resetFilters() {
        BillingPageState.userFilters = { planCode: '', keyword: '', sortBy: 'tokens' };
        renderPage();
    }

    function render() {
        const st = BillingPageState;
        const f = st.userFilters;
        const groups = AiAdminDB.getUserGroups();
        const list = AiAdminDB.getUserStatsList(st.period, st.moduleCode).filter(u => {
            const uGroups = Array.isArray(u.groupCodes) && u.groupCodes.length ? u.groupCodes : [u.planCode];
            if (f.planCode && !uGroups.includes(f.planCode)) return false;
            if (f.keyword) {
                const kw = f.keyword.toLowerCase();
                if (!u.userName.toLowerCase().includes(kw) && !u.userId.toLowerCase().includes(kw) && !u.school.toLowerCase().includes(kw)) {
                    return false;
                }
            }
            return true;
        });

        list.sort((a, b) => {
            if (f.sortBy === 'calls') return b.periodAgg.calls - a.periodAgg.calls;
            if (f.sortBy === 'duration') return b.periodAgg.durationSec - a.periodAgg.durationSec;
            return b.periodAgg.totalTokens - a.periodAgg.totalTokens;
        });

        const totalTokensSum = list.reduce((s, u) => s + u.periodAgg.totalTokens, 0);
        const totalCallsSum = list.reduce((s, u) => s + u.periodAgg.calls, 0);

        return `
            <div class="px-4 py-2.5 border-b border-gray-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div class="flex flex-wrap items-center gap-2">
                    <select onchange="BillingUsersView.setFilter('planCode', this.value)" class="border border-gray-300 rounded-md px-2.5 py-1.5 bg-white text-gray-700">
                        <option value="">全部用户分类</option>
                        ${groups.map(pl => `<option value="${pl.code}" ${f.planCode === pl.code ? 'selected' : ''}>${escapeHtml(pl.name)}</option>`).join('')}
                    </select>
                    <select onchange="BillingUsersView.setFilter('sortBy', this.value)" class="border border-gray-300 rounded-md px-2.5 py-1.5 bg-white text-gray-700">
                        <option value="tokens" ${f.sortBy === 'tokens' ? 'selected' : ''}>按总 Token 降序</option>
                        <option value="calls" ${f.sortBy === 'calls' ? 'selected' : ''}>按调用次数降序</option>
                        <option value="duration" ${f.sortBy === 'duration' ? 'selected' : ''}>按有效时长降序</option>
                    </select>
                    <div class="flex items-center">
                        <input id="bill-user-search" type="text" value="${escapeHtml(f.keyword)}" onkeydown="if(event.key==='Enter') BillingUsersView.setFilter('keyword', this.value)" placeholder="搜索学员姓名 / ID / 学校..." class="w-48 px-3 py-1.5 border border-gray-300 rounded-l-md bg-white focus:outline-none focus:border-primary">
                        <button type="button" onclick="BillingUsersView.setFilter('keyword', document.getElementById('bill-user-search').value)" class="px-3 py-1.5 bg-gray-100 border border-l-0 border-gray-300 rounded-r-md hover:bg-gray-200 font-medium">查询</button>
                    </div>
                    <button type="button" onclick="BillingUsersView.resetFilters()" class="px-2 py-1 text-gray-500 hover:text-primary">重置</button>
                </div>
                <div class="font-mono text-gray-600">
                    当前筛选合计 <b class="text-primary">${totalCallsSum} 次</b> · <b class="text-indigo-700">${AiUsageUtils.formatTokens(totalTokensSum)} Tokens</b>（共 ${list.length} 名学员）
                </div>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse min-w-[1100px] text-xs">
                    <thead class="bg-gray-50 border-b border-gray-200 text-gray-700 font-semibold">
                        <tr>
                            <th class="py-3 px-4 w-12 text-center">排名</th>
                            <th class="py-3 px-3 w-52">学员信息 / 用户分类</th>
                            <th class="py-3 px-3 w-28 text-right">调用次数</th>
                            <th class="py-3 px-3 w-48 text-right">Token 消耗（总计 / 输入 / 输出）</th>
                            <th class="py-3 px-3 w-32 text-right">有效使用时长</th>
                            <th class="py-3 px-3 w-28 text-center">今日配额使用率</th>
                            <th class="py-3 px-3 w-44">高频功能分布</th>
                            <th class="py-3 px-4 w-36 text-center">操作</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-100">
                        ${list.length ? list.map((u, idx) => {
                            const uGroups = Array.isArray(u.groupCodes) && u.groupCodes.length ? u.groupCodes : [u.planCode];
                            const rankCls = idx === 0 ? 'bg-rose-500 text-white' : idx === 1 ? 'bg-amber-500 text-white' : idx === 2 ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-600';
                            const topFeats = u.byFeature.slice(0, 2);
                            return `
                                <tr class="hover:bg-slate-50/80 transition-colors">
                                    <td class="py-3 px-4 text-center">
                                        <span class="inline-flex items-center justify-center w-5 h-5 rounded-full font-mono text-[11px] font-bold ${rankCls}">${idx + 1}</span>
                                    </td>
                                    <td class="py-3 px-3">
                                        <div class="flex items-center gap-1.5">
                                            <span class="font-bold text-gray-900">${escapeHtml(u.userName)}</span>
                                            <span class="font-mono text-[10px] text-gray-400">${u.userId}</span>
                                            ${u.status === 'blocked' ? '<span class="px-1 py-0.2 rounded bg-rose-100 text-rose-700 text-[9px] font-bold">已封禁</span>' : ''}
                                        </div>
                                        <div class="mt-1 flex items-center gap-1 flex-wrap">
                                            ${uGroups.map(gc => {
                                                const gm = AiAdminDB.getGroupMeta(gc);
                                                return `<span class="px-1.5 py-0.5 rounded border text-[10px] font-semibold ${gm.cls}">${escapeHtml(gm.name)}</span>`;
                                            }).join('')}
                                        </div>
                                    </td>
                                    <td class="py-3 px-3 text-right font-mono font-bold text-gray-900">${u.periodAgg.calls} 次</td>
                                    <td class="py-3 px-3 text-right font-mono">
                                        <div class="font-bold text-indigo-700">${AiUsageUtils.formatTokens(u.periodAgg.totalTokens)}</div>
                                        <div class="text-[10px] text-gray-500 mt-0.5">
                                            入 ${AiUsageUtils.formatTokens(u.periodAgg.promptTokens)} / 出 ${AiUsageUtils.formatTokens(u.periodAgg.completionTokens)}
                                        </div>
                                    </td>
                                    <td class="py-3 px-3 text-right font-mono font-semibold text-purple-700">
                                        ${AiUsageUtils.formatDuration(u.periodAgg.durationSec)}
                                    </td>
                                    <td class="py-3 px-3 text-center">
                                        <span class="px-2 py-0.5 rounded font-mono text-[11px] font-bold ${u.rates.maxRate >= 80 ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-gray-100 text-gray-700'}">
                                            ${u.rates.maxRate}%
                                        </span>
                                    </td>
                                    <td class="py-3 px-3">
                                        ${topFeats.length ? topFeats.map(ft => `
                                            <div class="flex items-center justify-between text-[11px] leading-5">
                                                <span class="text-gray-700 truncate max-w-[100px]">${escapeHtml(ft.featureName.replace('DSE ', ''))}</span>
                                                <span class="font-mono text-gray-500">${ft.calls}次 · ${AiUsageUtils.formatTokens(ft.tokens)}</span>
                                            </div>
                                        `).join('') : '<span class="text-gray-400 text-[11px]">暂无使用</span>'}
                                    </td>
                                    <td class="py-3 px-4 text-center space-x-2 whitespace-nowrap">
                                        <button type="button" onclick="openUserUsageDetailModal('${u.userId}')" class="text-primary hover:text-primaryHover font-semibold">用量画像</button>
                                        <button type="button" onclick="jumpToUserLogs('${u.userId}')" class="text-blue-600 hover:text-blue-800 font-medium">明细流水</button>
                                    </td>
                                </tr>
                            `;
                        }).join('') : `
                            <tr><td colspan="8" class="py-12 text-center text-gray-400">暂无匹配学员用量数据</td></tr>
                        `}
                    </tbody>
                </table>
            </div>
        `;
    }

    global.BillingUsersView = {
        render,
        setFilter,
        resetFilters
    };
})(window);
