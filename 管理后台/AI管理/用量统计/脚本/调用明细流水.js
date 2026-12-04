/**
 * 模块二 - 子视图 3：AI 调用明细流水 (AI老师/后台/用量统计/脚本_调用明细流水.js)
 */
(function (global) {
    'use strict';

    function setLogFilter(key, val) {
        BillingPageState.logFilters[key] = val;
        renderPage();
    }

    function resetLogFilters() {
        BillingPageState.logFilters = { featureCode: '', keyword: '' };
        renderPage();
    }

    function render() {
        const db = AiAdminDB.getState();
        const st = BillingPageState;
        const lf = st.logFilters;

        const baseLogs = AiAdminDB.filterLogsByPeriod(db.usageLogs, st.period, st.moduleCode);
        const filteredLogs = baseLogs.filter(l => {
            if (lf.featureCode && l.featureCode !== lf.featureCode) return false;
            if (lf.keyword) {
                const kw = lf.keyword.toLowerCase();
                if (!l.id.toLowerCase().includes(kw) && !l.userName.toLowerCase().includes(kw) && !l.userId.toLowerCase().includes(kw) && !l.featureName.toLowerCase().includes(kw)) {
                    return false;
                }
            }
            return true;
        });

        const modMap = new Map(db.modules.map(m => [m.code, m]));

        return `
            <div class="p-4 space-y-4">
                <div class="border border-gray-200 rounded-lg overflow-hidden">
                    <div class="px-4 py-2.5 bg-slate-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="font-bold text-gray-900 mr-1">AI 调用明细流水 (${filteredLogs.length})</span>
                            <select onchange="UsageLogsView.setLogFilter('featureCode', this.value)" class="border border-gray-300 rounded-md px-2 py-1 bg-white text-gray-700">
                                <option value="">全部 AI 功能</option>
                                ${db.features.filter(f => f.devStatus === 'online').map(f => `<option value="${f.featureCode}" ${lf.featureCode === f.featureCode ? 'selected' : ''}>${escapeHtml(f.fullName)}</option>`).join('')}
                            </select>
                            <div class="flex items-center">
                                <input id="log-kw-input" type="text" value="${escapeHtml(lf.keyword)}" onkeydown="if(event.key==='Enter') UsageLogsView.setLogFilter('keyword', this.value)" placeholder="流水号 / 学员 / ID..." class="w-44 px-2.5 py-1 border border-gray-300 rounded-l-md bg-white">
                                <button type="button" onclick="UsageLogsView.setLogFilter('keyword', document.getElementById('log-kw-input').value)" class="px-2.5 py-1 bg-gray-100 border border-l-0 border-gray-300 rounded-r-md hover:bg-gray-200 font-medium">查</button>
                            </div>
                            <button type="button" onclick="UsageLogsView.resetLogFilters()" class="text-gray-500 hover:text-primary">重置</button>
                        </div>
                        <span class="text-[11px] text-gray-400">记录每次请求的输入/输出 Token、有效互动时长与响应耗时</span>
                    </div>

                    <div class="overflow-x-auto">
                        <table class="w-full text-left border-collapse min-w-[1040px] text-xs">
                            <thead class="bg-gray-50 border-b border-gray-200 text-gray-700 font-semibold">
                                <tr>
                                    <th class="py-2.5 px-4 w-44">请求号 / 调用时间</th>
                                    <th class="py-2.5 px-3 w-36">学员</th>
                                    <th class="py-2.5 px-3 w-28">业务模块</th>
                                    <th class="py-2.5 px-3 w-44">AI 功能</th>
                                    <th class="py-2.5 px-3 w-28 text-right">输入 Tokens</th>
                                    <th class="py-2.5 px-3 w-28 text-right">输出 Tokens</th>
                                    <th class="py-2.5 px-3 w-28 text-right">总 Tokens</th>
                                    <th class="py-2.5 px-3 w-32 text-right">有效时长 / 耗时</th>
                                    <th class="py-2.5 px-4 w-24 text-center">状态</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-gray-100">
                                ${filteredLogs.length ? filteredLogs.map(l => {
                                    const mod = modMap.get(l.moduleCode) || { name: l.moduleCode, badgeCls: 'bg-gray-100 text-gray-700 border-gray-200' };
                                    return `
                                        <tr class="hover:bg-slate-50/80">
                                            <td class="py-2.5 px-4 font-mono">
                                                <div class="text-[11px] font-semibold text-gray-800">${l.id}</div>
                                                <div class="text-[10px] text-gray-400">${l.createdAt}</div>
                                            </td>
                                            <td class="py-2.5 px-3">
                                                <button type="button" onclick="openUserUsageDetailModal('${l.userId}')" class="font-bold text-gray-900 hover:text-primary">${escapeHtml(l.userName)}</button>
                                                <div class="font-mono text-[10px] text-gray-400">${l.userId}</div>
                                            </td>
                                            <td class="py-2.5 px-3">
                                                <span class="px-2 py-0.5 rounded border text-[10px] font-semibold ${mod.badgeCls}">${escapeHtml(mod.name)}</span>
                                            </td>
                                            <td class="py-2.5 px-3">
                                                <div class="font-semibold text-gray-800">${escapeHtml(l.featureName)}</div>
                                                <div class="font-mono text-[10px] text-gray-400">${l.featureCode}</div>
                                            </td>
                                            <td class="py-2.5 px-3 text-right font-mono text-gray-700">${l.promptTokens.toLocaleString()}</td>
                                            <td class="py-2.5 px-3 text-right font-mono text-gray-700">${l.completionTokens.toLocaleString()}</td>
                                            <td class="py-2.5 px-3 text-right font-mono font-bold text-indigo-700">${l.totalTokens.toLocaleString()}</td>
                                            <td class="py-2.5 px-3 text-right font-mono text-[11px]">
                                                <div class="text-purple-700 font-medium">${AiUsageUtils.formatDuration(l.effectiveDurationSec)}</div>
                                                <div class="text-[10px] text-gray-400">响应 ${(l.latencyMs / 1000).toFixed(1)}s</div>
                                            </td>
                                            <td class="py-2.5 px-4 text-center">
                                                ${l.status === 'success'
                                                    ? '<span class="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">正常完成</span>'
                                                    : '<span class="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">流式中断</span>'
                                                }
                                            </td>
                                        </tr>
                                    `;
                                }).join('') : `
                                    <tr><td colspan="9" class="py-12 text-center text-gray-400">当前筛选条件下暂无 AI 调用流水</td></tr>
                                `}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
    }

    global.UsageLogsView = {
        render,
        setLogFilter,
        resetLogFilters
    };
})(window);
