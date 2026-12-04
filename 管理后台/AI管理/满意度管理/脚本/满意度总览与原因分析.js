/**
 * 批改满意度管理 - 子视图 1：满意度趋势、不满意原因归因排行与学科分布 (管理后台/AI管理/满意度管理/脚本/满意度总览与原因分析.js)
 */
(function (global) {
    'use strict';

    function renderTrendSvg(trend) {
        const w = 540;
        const h = 192;
        const padL = 38;
        const padR = 16;
        const padT = 22;
        const padB = 30;
        const chartW = w - padL - padR;
        const chartH = h - padT - padB;

        const totals = trend.map((d) => d.total);
        const maxVal = Math.max(...totals, 4);
        const stepX = chartW / Math.max(1, trend.length);
        const barW = Math.min(34, stepX * 0.46);

        const yTicks = [0, 0.5, 1].map((r) => {
            const val = Math.round(maxVal * r);
            const y = padT + chartH * (1 - r);
            return `
                <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#E5E7EB" stroke-dasharray="3 3"/>
                <text x="${padL - 6}" y="${y + 3}" text-anchor="end" fill="#9CA3AF" font-size="10" font-family="monospace">${val}</text>
            `;
        }).join('');

        const bars = trend.map((d, i) => {
            const cx = padL + stepX * i + stepX / 2;
            const x = cx - barW / 2;
            const totalH = d.total > 0 ? Math.max(4, (d.total / maxVal) * chartH) : 0;
            const likeH = d.total > 0 ? Math.round((d.like / d.total) * totalH) : 0;
            const dislikeH = Math.max(0, totalH - likeH);
            const dislikeY = padT + chartH - totalH;
            const likeY = padT + chartH - likeH;
            const labelY = d.total > 0 ? dislikeY - 6 : padT + chartH - 6;

            return `
                <g>
                    <title>${d.date}：共 ${d.total} 条（满意 ${d.like} / 不满意 ${d.dislike}，好评率 ${d.total ? d.rate + '%' : '-'}）</title>
                    ${dislikeH > 0 ? `<rect x="${x}" y="${dislikeY}" width="${barW}" height="${dislikeH}" rx="3" fill="#F43F5E" fill-opacity="0.88"/>` : ''}
                    ${likeH > 0 ? `<rect x="${x}" y="${likeY}" width="${barW}" height="${likeH}" rx="3" fill="#10B981" fill-opacity="0.88"/>` : ''}
                    ${d.total === 0 ? `<rect x="${x}" y="${padT + chartH - 2}" width="${barW}" height="2" rx="1" fill="#E5E7EB"/>` : ''}
                    <text x="${cx}" y="${labelY}" text-anchor="middle" fill="#374151" font-size="9.5" font-family="monospace" font-weight="600">${d.total > 0 ? `${d.rate}%` : '0'}</text>
                    <text x="${cx}" y="${h - 9}" text-anchor="middle" fill="#6B7280" font-size="10" font-family="monospace">${d.label}</text>
                </g>
            `;
        }).join('');

        return `
            <svg viewBox="0 0 ${w} ${h}" class="w-full h-[192px] overflow-visible">
                ${yTicks}
                ${bars}
            </svg>
        `;
    }

    function drillDownReason(reason) {
        SatPageState.listFilters.vote = 'dislike';
        SatPageState.listFilters.reason = reason;
        SatPageState.activeTab = 'list';
        renderPage();
    }

    function drillDownSubject(subject) {
        SatPageState.subject = subject;
        SatPageState.activeTab = 'list';
        renderPage();
    }

    function render() {
        const st = SatPageState;
        const trend = HwSatisfactionDB.getDailyTrend(st.subject);
        const reasons = HwSatisfactionDB.getReasonStats(st.period, st.subject);
        const subjectStats = HwSatisfactionDB.getSubjectStats(st.period);

        const maxReasonCount = Math.max(...reasons.map((r) => r.count), 1);

        return `
            <div class="p-4 space-y-4">
                <!-- 上半区：近 7 天满意度趋势 + 不满意原因分布排行 -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <div class="lg:col-span-7 border border-gray-200 rounded-lg p-3.5 bg-white">
                        <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <div>
                                <h3 class="font-bold text-gray-900 text-sm">近 7 天作业批改满意度趋势</h3>
                                <p class="text-[11px] text-gray-400">柱顶百分比为当日满意率，悬停可查看满意与不满意详细条数</p>
                            </div>
                            <div class="flex items-center gap-3 text-[11px] text-gray-600">
                                <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-xs bg-emerald-500"></span>满意</span>
                                <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-xs bg-rose-500"></span>不满意</span>
                            </div>
                        </div>
                        ${renderTrendSvg(trend)}
                    </div>

                    <div class="lg:col-span-5 border border-gray-200 rounded-lg p-3.5 bg-white flex flex-col justify-between">
                        <div>
                            <div class="flex items-center justify-between mb-2.5">
                                <h3 class="font-bold text-gray-900 text-sm">不满意原因 Top 排行</h3>
                                <span class="text-[11px] text-gray-400">点击原因可直接下钻筛选明细</span>
                            </div>
                            <div class="space-y-2.5">
                                ${reasons.length ? reasons.map((r, idx) => {
                                    const barPct = r.count > 0 ? Math.max(4, Math.round((r.count / maxReasonCount) * 100)) : 0;
                                    const barColor = idx === 0 ? '#E11D48' : idx === 1 ? '#EA580C' : '#F59E0B';
                                    return `
                                        <button type="button" onclick="SatOverviewView.drillDownReason('${escapeHtml(r.reason)}')" class="w-full text-left group rounded-md p-1.5 -mx-1.5 hover:bg-rose-50/40 transition-colors">
                                            <div class="flex items-center justify-between text-xs mb-1">
                                                <div class="flex items-center gap-2 min-w-0">
                                                    <span class="w-4 h-4 rounded text-[10px] font-mono font-bold flex items-center justify-center shrink-0 ${idx < 2 && r.count > 0 ? 'bg-rose-100 text-rose-700' : 'bg-gray-100 text-gray-600'}">${idx + 1}</span>
                                                    <span class="font-semibold text-gray-800 group-hover:text-primary truncate">${escapeHtml(r.reason)}</span>
                                                </div>
                                                <div class="font-mono shrink-0 ml-2 text-[11px]">
                                                    <span class="font-bold text-gray-900">${r.count} 次</span>
                                                    <span class="text-gray-400">(${r.pct}%)</span>
                                                    ${r.pending > 0 ? `<span class="ml-1 px-1.5 py-0.2 rounded bg-rose-50 text-rose-600 text-[10px] border border-rose-200">待处理 ${r.pending}</span>` : ''}
                                                </div>
                                            </div>
                                            <div class="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                                                <div class="h-full rounded-full transition-all" style="width:${barPct}%; background:${barColor}"></div>
                                            </div>
                                        </button>
                                    `;
                                }).join('') : '<div class="py-10 text-center text-gray-400 text-xs">当前筛选范围内暂无不满意记录</div>'}
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 下半区：按学科批改满意度汇总表 -->
                <div class="border border-gray-200 rounded-lg overflow-hidden bg-white">
                    <div class="px-4 py-2.5 bg-slate-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div class="flex items-center gap-2">
                            <span class="font-bold text-gray-900">各学科批改满意度与工单闭环统计</span>
                            <span class="text-gray-500">点击学科可跳转至明细列表查看对应反馈记录</span>
                        </div>
                        <span class="text-[11px] text-gray-500">指标口径：满意率 = 满意评价数 / 总评价数</span>
                    </div>
                    <div class="overflow-x-auto">
                        <table class="w-full text-left border-collapse min-w-[820px] text-xs">
                            <thead class="bg-gray-50 border-b border-gray-200 text-gray-700 font-semibold">
                                <tr>
                                    <th class="py-2.5 px-4 w-40">学科</th>
                                    <th class="py-2.5 px-3 w-28 text-right">评价总数</th>
                                    <th class="py-2.5 px-3 w-28 text-right">满意 👍</th>
                                    <th class="py-2.5 px-3 w-28 text-right">不满意 👎</th>
                                    <th class="py-2.5 px-4 w-56">满意度占比</th>
                                    <th class="py-2.5 px-3 w-28 text-right">待处理工单</th>
                                    <th class="py-2.5 px-4 w-32 text-right">操作</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-gray-100">
                                ${subjectStats.length ? subjectStats.map((s) => {
                                    const badgeCls = HwSatisfactionDB.SUBJECT_BADGE_MAP[s.subject] || 'bg-gray-100 text-gray-700 border-gray-200';
                                    const rateCls = s.satRate >= 70 ? 'text-emerald-600' : s.satRate >= 50 ? 'text-amber-600' : 'text-rose-600';
                                    const barCls = s.satRate >= 70 ? 'bg-emerald-500' : s.satRate >= 50 ? 'bg-amber-500' : 'bg-rose-500';
                                    return `
                                        <tr class="hover:bg-slate-50/70 transition-colors">
                                            <td class="py-2.5 px-4">
                                                <span class="px-2 py-0.5 rounded border text-[11px] font-semibold ${badgeCls}">${escapeHtml(s.subject)}</span>
                                            </td>
                                            <td class="py-2.5 px-3 text-right font-mono font-bold text-gray-900">${s.total}</td>
                                            <td class="py-2.5 px-3 text-right font-mono text-emerald-700 font-semibold">${s.like}</td>
                                            <td class="py-2.5 px-3 text-right font-mono text-rose-600 font-semibold">${s.dislike}</td>
                                            <td class="py-2.5 px-4">
                                                <div class="flex items-center gap-2">
                                                    <div class="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                                        <div class="h-full rounded-full ${barCls}" style="width:${s.satRate}%"></div>
                                                    </div>
                                                    <span class="font-mono font-bold w-10 text-right ${rateCls}">${s.satRate}%</span>
                                                </div>
                                            </td>
                                            <td class="py-2.5 px-3 text-right font-mono">
                                                ${s.pending > 0
                                                    ? `<span class="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-semibold">${s.pending} 条</span>`
                                                    : '<span class="text-gray-400">0</span>'
                                                }
                                            </td>
                                            <td class="py-2.5 px-4 text-right">
                                                <button type="button" onclick="SatOverviewView.drillDownSubject('${escapeHtml(s.subject)}')" class="text-blue-600 hover:text-blue-800 font-semibold">查看明细 →</button>
                                            </td>
                                        </tr>
                                    `;
                                }).join('') : '<tr><td colspan="7" class="py-10 text-center text-gray-400">当前筛选周期内暂无学科评价数据</td></tr>'}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
    }

    global.SatOverviewView = {
        render,
        drillDownReason,
        drillDownSubject
    };
})(window);
