/**
 * 独立弹窗组件：单用户 AI 用量画像详情 (AI老师/后台/用量统计/弹窗_用户用量详情.js)
 */
(function () {
    'use strict';

    let activeUserId = '';

    function initDom() {
        if (document.getElementById('user-usage-detail-modal')) return;
        const html = `
        <div id="user-usage-detail-modal" class="hidden fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4" onclick="if(event.target===this) closeUserUsageDetailModal()">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[88vh] flex flex-col border border-gray-200 text-xs overflow-hidden">
                <div class="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between bg-slate-50 shrink-0">
                    <div>
                        <h3 id="uud-title" class="font-bold text-gray-900 text-sm">学员 AI 用量画像详情</h3>
                        <p id="uud-sub" class="text-[11px] text-gray-500 mt-0.5"></p>
                    </div>
                    <button type="button" onclick="closeUserUsageDetailModal()" class="w-7 h-7 rounded-lg hover:bg-gray-200 text-gray-500 flex items-center justify-center">✕</button>
                </div>

                <div id="uud-body" class="p-5 overflow-y-auto space-y-4"></div>

                <div class="px-5 py-3 border-t border-gray-100 bg-gray-50 flex items-center justify-between shrink-0">
                    <a id="uud-goto-control" href="../使用量管控/使用量管控.html?tab=users" class="text-blue-600 hover:text-blue-800 font-semibold">前往模块一调整该用户配额 / 风控 →</a>
                    <div class="flex items-center gap-2">
                        <button type="button" onclick="exportSingleUserUsageCSV()" class="px-3.5 py-1.5 rounded-md border border-gray-300 bg-white hover:border-primary hover:text-primary font-medium">导出该用户用量 CSV</button>
                        <button type="button" onclick="closeUserUsageDetailModal()" class="px-4 py-1.5 rounded-md bg-slate-800 hover:bg-slate-900 text-white font-semibold">关闭</button>
                    </div>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', html);
    }

    window.exportSingleUserUsageCSV = function () {
        if (!activeUserId) return;
        const db = AiAdminDB.getState();
        const logs = AiAdminDB.filterLogsByPeriod(db.usageLogs, BillingPageState.period, BillingPageState.moduleCode)
            .filter(l => l.userId === activeUserId);
        AiAdminDB.exportLogsCSV(logs, `学员AI用量_${activeUserId}`);
        showToast(`已导出 ${activeUserId} 的 ${logs.length} 条用量流水`, 'success');
    };

    window.openUserUsageDetailModal = function (userId) {
        initDom();
        activeUserId = userId;
        const st = BillingPageState;
        const userStats = AiAdminDB.getUserStatsList(st.period, st.moduleCode).find(u => u.userId === userId);
        if (!userStats) return;

        const uGroups = Array.isArray(userStats.groupCodes) && userStats.groupCodes.length ? userStats.groupCodes : [userStats.planCode];
        const groupNames = uGroups.map(gc => AiAdminDB.getGroupMeta(gc).name).join('、');
        const db = AiAdminDB.getState();
        const recentLogs = AiAdminDB.filterLogsByPeriod(db.usageLogs, st.period, st.moduleCode)
            .filter(l => l.userId === userId)
            .slice(0, 10);

        document.getElementById('uud-title').textContent = `学员用量画像：${userStats.userName} (${userStats.userId})`;
        document.getElementById('uud-sub').textContent = `${userStats.grade} · ${userStats.school} · 用户分类：${groupNames}`;

        const totalTokensSafe = userStats.periodAgg.totalTokens || 1;
        document.getElementById('uud-body').innerHTML = `
            <!-- 4 项汇总卡 -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div class="p-3 rounded-lg bg-rose-50/50 border border-rose-200/80">
                    <div class="text-[11px] text-gray-500">周期调用次数</div>
                    <div class="font-mono font-bold text-lg text-primary mt-0.5">${userStats.periodAgg.calls} 次</div>
                    <div class="text-[10px] text-gray-500 font-mono">今日 ${userStats.todayAgg.calls}/${userStats.quota.dailyCallsCap} 次</div>
                </div>
                <div class="p-3 rounded-lg bg-indigo-50/50 border border-indigo-200/80">
                    <div class="text-[11px] text-gray-500">总 Token 消耗</div>
                    <div class="font-mono font-bold text-lg text-indigo-700 mt-0.5">${AiUsageUtils.formatTokens(userStats.periodAgg.totalTokens)}</div>
                    <div class="text-[10px] text-gray-500 font-mono">入 ${AiUsageUtils.formatTokens(userStats.periodAgg.promptTokens)} / 出 ${AiUsageUtils.formatTokens(userStats.periodAgg.completionTokens)}</div>
                </div>
                <div class="p-3 rounded-lg bg-purple-50/50 border border-purple-200/80">
                    <div class="text-[11px] text-gray-500">有效使用时长</div>
                    <div class="font-mono font-bold text-lg text-purple-700 mt-0.5">${AiUsageUtils.formatDuration(userStats.periodAgg.durationSec)}</div>
                    <div class="text-[10px] text-gray-500 font-mono">单次均长 ${userStats.periodAgg.calls ? AiUsageUtils.formatDuration(Math.round(userStats.periodAgg.durationSec / userStats.periodAgg.calls)) : '0秒'}</div>
                </div>
                <div class="p-3 rounded-lg bg-slate-50 border border-gray-200">
                    <div class="text-[11px] text-gray-500">今日配额峰值使用率</div>
                    <div class="font-mono font-bold text-lg ${userStats.rates.maxRate >= 80 ? 'text-rose-600' : 'text-emerald-600'} mt-0.5">${userStats.rates.maxRate}%</div>
                    <div class="text-[10px] text-gray-500 font-mono">可用时段 ${userStats.quota.timeStart}~${userStats.quota.timeEnd}</div>
                </div>
            </div>

            <!-- 各功能消耗拆分 -->
            <div class="border border-gray-200 rounded-lg p-3.5">
                <div class="font-bold text-gray-900 mb-2.5">各 AI 功能用量构成</div>
                ${userStats.byFeature.length ? `
                    <div class="space-y-2">
                        ${userStats.byFeature.map(ft => {
                            const pct = Math.max(2, Math.round((ft.tokens / totalTokensSafe) * 100));
                            return `
                                <div>
                                    <div class="flex items-center justify-between text-[11px] mb-0.5">
                                        <span class="font-semibold text-gray-800">${escapeHtml(ft.featureName)} <span class="font-mono text-gray-400">(${ft.calls}次 · ${AiUsageUtils.formatDuration(ft.durationSec)})</span></span>
                                        <span class="font-mono font-bold text-gray-900">${AiUsageUtils.formatTokens(ft.tokens)} Tok <span class="text-gray-400 font-normal">(${pct}%)</span></span>
                                    </div>
                                    <div class="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                        <div class="h-full bg-indigo-600 rounded-full" style="width:${pct}%"></div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                ` : '<div class="text-center py-4 text-gray-400">当前周期无用量记录</div>'}
            </div>

            <!-- 最近调用明细 -->
            <div class="border border-gray-200 rounded-lg overflow-hidden">
                <div class="px-3.5 py-2 bg-slate-50 border-b border-gray-200 font-bold text-gray-900">最近调用明细（最多显示 10 条）</div>
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse text-[11px]">
                        <thead class="bg-gray-50 border-b border-gray-200 text-gray-600">
                            <tr>
                                <th class="py-2 px-3">时间</th>
                                <th class="py-2 px-3">功能</th>
                                <th class="py-2 px-3 text-right">输入 Tokens</th>
                                <th class="py-2 px-3 text-right">输出 Tokens</th>
                                <th class="py-2 px-3 text-right">总 Tokens</th>
                                <th class="py-2 px-3 text-right">有效时长</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100 font-mono">
                            ${recentLogs.length ? recentLogs.map(l => `
                                <tr>
                                    <td class="py-2 px-3 text-gray-500">${l.createdAt.slice(5)}</td>
                                    <td class="py-2 px-3 font-sans font-medium text-gray-800">${escapeHtml(l.featureName)}</td>
                                    <td class="py-2 px-3 text-right">${l.promptTokens.toLocaleString()}</td>
                                    <td class="py-2 px-3 text-right">${l.completionTokens.toLocaleString()}</td>
                                    <td class="py-2 px-3 text-right font-bold text-indigo-700">${l.totalTokens.toLocaleString()}</td>
                                    <td class="py-2 px-3 text-right font-sans">${AiUsageUtils.formatDuration(l.effectiveDurationSec)}</td>
                                </tr>
                            `).join('') : '<tr><td colspan="6" class="py-6 text-center text-gray-400 font-sans">暂无流水</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        document.getElementById('user-usage-detail-modal').classList.remove('hidden');
    };

    window.closeUserUsageDetailModal = function () {
        const el = document.getElementById('user-usage-detail-modal');
        if (el) el.classList.add('hidden');
        activeUserId = '';
    };
})();
