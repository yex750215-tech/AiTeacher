/**
 * 模块二 - 子视图 1：AI 用量总览趋势图与按业务模块/功能统计 (AI老师/后台/用量统计/脚本_总览与功能统计.js)
 */
(function (global) {
    'use strict';

    function switchTrendMetric(m) {
        BillingPageState.trendMetric = m;
        renderPage();
    }

    function renderTrendSvg(trend, metric) {
        const w = 540;
        const h = 185;
        const padL = 44;
        const padR = 16;
        const padT = 20;
        const padB = 28;
        const chartW = w - padL - padR;
        const chartH = h - padT - padB;

        const values = trend.map(d => (metric === 'tokens' ? d.tokens : metric === 'duration' ? d.durationMin : d.calls));
        const maxVal = Math.max(...values, 10);
        const stepX = chartW / Math.max(1, trend.length);
        const barW = Math.min(34, stepX * 0.48);

        const yTicks = [0, 0.5, 1].map(r => {
            const val = maxVal * r;
            const y = padT + chartH * (1 - r);
            const label = metric === 'tokens'
                ? AiUsageUtils.formatTokens(Math.round(val))
                : metric === 'duration'
                    ? Math.round(val) + '分'
                    : Math.round(val);
            return `
                <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#E5E7EB" stroke-dasharray="3 3"/>
                <text x="${padL - 6}" y="${y + 3}" text-anchor="end" fill="#9CA3AF" font-size="10" font-family="monospace">${label}</text>
            `;
        }).join('');

        const barsAndPts = trend.map((d, i) => {
            const val = values[i];
            const bh = Math.max(3, (val / maxVal) * chartH);
            const cx = padL + stepX * i + stepX / 2;
            const x = cx - barW / 2;
            const y = padT + chartH - bh;
            const valLabel = metric === 'tokens'
                ? AiUsageUtils.formatTokens(val)
                : metric === 'duration'
                    ? val + '分'
                    : val + '次';
            const fill = metric === 'tokens' ? '#4F46E5' : metric === 'duration' ? '#7C3AED' : '#059669';

            return `
                <g>
                    <rect x="${x}" y="${y}" width="${barW}" height="${bh}" rx="4" fill="${fill}" fill-opacity="0.85">
                        <title>${d.date}：${d.calls}次 | ${AiUsageUtils.formatTokens(d.tokens)} Tokens | ${d.durationMin}分钟</title>
                    </rect>
                    <text x="${cx}" y="${y - 5}" text-anchor="middle" fill="#374151" font-size="9.5" font-family="monospace" font-weight="600">${valLabel}</text>
                    <text x="${cx}" y="${h - 8}" text-anchor="middle" fill="#6B7280" font-size="10" font-family="monospace">${d.label}</text>
                </g>
            `;
        }).join('');

        return `
            <svg viewBox="0 0 ${w} ${h}" class="w-full h-[185px] overflow-visible">
                ${yTicks}
                ${barsAndPts}
            </svg>
        `;
    }

    function render() {
        const db = AiAdminDB.getState();
        const st = BillingPageState;
        const trend = AiAdminDB.getDailyTrend(st.moduleCode);
        const featStats = AiAdminDB.getFeatureStats(st.period, st.moduleCode);

        const activeFeats = featStats.filter(f => f.calls > 0).sort((a, b) => b.totalTokens - a.totalTokens);
        const totalTokensSum = activeFeats.reduce((s, f) => s + f.totalTokens, 0) || 1;

        const groupedByMod = db.modules
            .filter(m => !st.moduleCode || m.code === st.moduleCode)
            .map(mod => {
                const items = featStats.filter(f => f.moduleCode === mod.code);
                const modCalls = items.reduce((s, x) => s + x.calls, 0);
                const modPrompt = items.reduce((s, x) => s + x.promptTokens, 0);
                const modCompletion = items.reduce((s, x) => s + x.completionTokens, 0);
                const modTokens = items.reduce((s, x) => s + x.totalTokens, 0);
                const modDur = items.reduce((s, x) => s + x.durationSec, 0);
                return { mod, items, modCalls, modPrompt, modCompletion, modTokens, modDur };
            });

        return `
            <div class="p-4 space-y-4">
                <!-- 上半区：趋势图 + 功能用量占比 -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <div class="lg:col-span-7 border border-gray-200 rounded-lg p-3.5 bg-white">
                        <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <div>
                                <h3 class="font-bold text-gray-900 text-sm">近 7 天 AI 使用量趋势</h3>
                                <p class="text-[11px] text-gray-400">悬停柱状图可查看单日调用次数、Token 消耗与有效使用时长</p>
                            </div>
                            <div class="inline-flex bg-gray-100 p-0.5 rounded-md text-[11px]">
                                ${[
                                    { k: 'tokens', l: 'Token 量' },
                                    { k: 'calls', l: '调用次数' },
                                    { k: 'duration', l: '有效时长' }
                                ].map(opt => `
                                    <button type="button" onclick="BillingOverviewView.switchTrendMetric('${opt.k}')" class="px-2.5 py-1 rounded font-semibold ${st.trendMetric === opt.k ? 'bg-white text-primary shadow-2xs' : 'text-gray-600'}">${opt.l}</button>
                                `).join('')}
                            </div>
                        </div>
                        ${renderTrendSvg(trend, st.trendMetric)}
                    </div>

                    <div class="lg:col-span-5 border border-gray-200 rounded-lg p-3.5 bg-white flex flex-col justify-between">
                        <div>
                            <div class="flex items-center justify-between mb-2.5">
                                <h3 class="font-bold text-gray-900 text-sm">各 AI 功能用量占比</h3>
                                <span class="text-[11px] text-gray-400">按 Token 消耗降序</span>
                            </div>
                            <div class="space-y-2.5">
                                ${activeFeats.length ? activeFeats.map(ft => {
                                    const pct = Math.max(1, Math.round((ft.totalTokens / totalTokensSum) * 100));
                                    const cap = AiAdminDB.CAPABILITY_META[ft.capabilityCode] || { color: '#64748B' };
                                    return `
                                        <div class="text-xs">
                                            <div class="flex items-center justify-between mb-1">
                                                <div class="flex items-center gap-1.5">
                                                    <span class="w-2 h-2 rounded-full shrink-0" style="background:${cap.color}"></span>
                                                    <span class="font-semibold text-gray-800">${escapeHtml(ft.fullName)}</span>
                                                    <span class="text-[10px] font-mono text-gray-400">${ft.calls}次</span>
                                                </div>
                                                <div class="font-mono">
                                                    <span class="font-bold text-gray-900">${AiUsageUtils.formatTokens(ft.totalTokens)}</span>
                                                    <span class="text-[10px] text-gray-400 ml-1">(${pct}%)</span>
                                                </div>
                                            </div>
                                            <div class="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                                                <div class="h-full rounded-full" style="width:${pct}%; background:${cap.color}"></div>
                                            </div>
                                            <div class="flex items-center justify-between text-[10px] text-gray-400 mt-0.5 font-mono">
                                                <span>单次均耗 ${AiUsageUtils.formatTokens(ft.avgTokensPerCall)} Tokens</span>
                                                <span>时长 ${AiUsageUtils.formatDuration(ft.durationSec)} · 活跃 ${ft.activeUsers}人</span>
                                            </div>
                                        </div>
                                    `;
                                }).join('') : '<div class="py-10 text-center text-gray-400 text-xs">当前筛选范围内暂无调用数据</div>'}
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 下半区：按业务模块 -> AI 功能树形统计表 -->
                <div class="border border-gray-200 rounded-lg overflow-hidden">
                    <div class="px-4 py-2.5 bg-slate-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div class="flex items-center gap-2">
                            <span class="font-bold text-gray-900">业务模块 & AI 功能使用量明细</span>
                            <span class="text-gray-500">支持按考试模块汇总并下钻至各细分 AI 功能</span>
                        </div>
                        <span class="text-[11px] text-gray-500">统计维度：调用次数、活跃人数、输入/输出 Token 与有效使用时长</span>
                    </div>

                    <div class="overflow-x-auto">
                        <table class="w-full text-left border-collapse min-w-[1040px] text-xs">
                            <thead class="bg-gray-50 border-b border-gray-200 text-gray-700 font-semibold">
                                <tr>
                                    <th class="py-2.5 px-4 w-56">业务模块 / AI 功能</th>
                                    <th class="py-2.5 px-3 w-32 text-right">调用次数</th>
                                    <th class="py-2.5 px-3 w-32 text-right">活跃人数 / 渗透率</th>
                                    <th class="py-2.5 px-3 w-48 text-right">输入 / 输出 Token</th>
                                    <th class="py-2.5 px-3 w-32 text-right">总 Token</th>
                                    <th class="py-2.5 px-3 w-32 text-right">单次均耗 Token</th>
                                    <th class="py-2.5 px-4 w-36 text-right">累计有效时长</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-gray-100">
                                ${groupedByMod.map(g => {
                                    const isOnline = g.mod.status === 'online';
                                    const modHeader = `
                                        <tr class="bg-slate-50/90 font-semibold">
                                            <td class="py-2.5 px-4">
                                                <div class="flex items-center gap-2">
                                                    <span class="px-2 py-0.5 rounded border text-[11px] font-bold ${g.mod.badgeCls}">${escapeHtml(g.mod.name)}</span>
                                                    <span class="font-mono text-[10px] text-gray-400">${escapeHtml(g.mod.code)}</span>
                                                    ${isOnline
                                                        ? '<span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px]">已上线</span>'
                                                        : '<span class="px-1.5 py-0.5 rounded bg-gray-200 text-gray-600 text-[10px]">未来扩展预留</span>'
                                                    }
                                                </div>
                                            </td>
                                            <td class="py-2.5 px-3 text-right font-mono text-gray-900">${g.modCalls} 次</td>
                                            <td class="py-2.5 px-3 text-right text-gray-400">-</td>
                                            <td class="py-2.5 px-3 text-right font-mono text-gray-600">入 ${AiUsageUtils.formatTokens(g.modPrompt)} / 出 ${AiUsageUtils.formatTokens(g.modCompletion)}</td>
                                            <td class="py-2.5 px-3 text-right font-mono text-indigo-700">${AiUsageUtils.formatTokens(g.modTokens)}</td>
                                            <td class="py-2.5 px-3 text-right font-mono text-gray-600">${g.modCalls ? AiUsageUtils.formatTokens(Math.round(g.modTokens / g.modCalls)) : '-'}</td>
                                            <td class="py-2.5 px-4 text-right font-mono text-purple-700">${AiUsageUtils.formatDuration(g.modDur)}</td>
                                        </tr>
                                    `;

                                    const featRows = g.items.map(ft => `
                                        <tr class="hover:bg-red-50/20 transition-colors ${ft.calls === 0 ? 'text-gray-400' : ''}">
                                            <td class="py-2.5 pl-8 pr-4">
                                                <div class="font-semibold ${ft.calls > 0 ? 'text-gray-900' : 'text-gray-500'}">└ ${escapeHtml(ft.name)}</div>
                                                <div class="font-mono text-[10px] text-gray-400">${escapeHtml(ft.featureCode)}</div>
                                            </td>
                                            <td class="py-2.5 px-3 text-right font-mono font-bold ${ft.calls > 0 ? 'text-gray-900' : 'text-gray-400'}">${ft.calls} 次</td>
                                            <td class="py-2.5 px-3 text-right font-mono text-gray-600">${ft.activeUsers} 人 (${ft.adoptionRate}%)</td>
                                            <td class="py-2.5 px-3 text-right font-mono text-[11px] text-gray-600">
                                                入 ${AiUsageUtils.formatTokens(ft.promptTokens)} / 出 ${AiUsageUtils.formatTokens(ft.completionTokens)}
                                            </td>
                                            <td class="py-2.5 px-3 text-right font-mono font-bold ${ft.totalTokens > 0 ? 'text-indigo-700' : 'text-gray-400'}">${AiUsageUtils.formatTokens(ft.totalTokens)}</td>
                                            <td class="py-2.5 px-3 text-right font-mono text-gray-700">${ft.calls > 0 ? AiUsageUtils.formatTokens(ft.avgTokensPerCall) : '-'}</td>
                                            <td class="py-2.5 px-4 text-right font-mono">
                                                <div>${AiUsageUtils.formatDuration(ft.durationSec)}</div>
                                                ${ft.calls > 0 ? `<div class="text-[10px] text-gray-400">均 ${AiUsageUtils.formatDuration(ft.avgDurationSec)}</div>` : ''}
                                            </td>
                                        </tr>
                                    `).join('');

                                    return modHeader + featRows;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
    }

    global.BillingOverviewView = {
        render,
        switchTrendMetric
    };
})(window);
