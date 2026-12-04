/**
 * 模块一 - 子视图 1：配额与时间管控策略 (AI老师/后台/使用量管控/脚本_配额与时段策略.js)
 */
(function (global) {
    'use strict';

    const CYCLE_MAP = {
        daily: { label: '按日重置', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
        weekly: { label: '按周重置', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
        monthly: { label: '按月重置', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
        total: { label: '套餐总量', cls: 'bg-gray-100 text-gray-700 border-gray-300' }
    };

    const ACTION_MAP = {
        block: { label: '硬拦截提示', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
        downgrade: { label: '自动降级模型', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
        warn: { label: '软预警放行', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
    };

    function formatWeekDays(days) {
        if (!Array.isArray(days) || days.length === 7) return '每日';
        if (days.length === 5 && [1, 2, 3, 4, 5].every(d => days.includes(d))) return '工作日';
        if (days.length === 2 && days.includes(6) && days.includes(7)) return '周末';
        const names = ['', '一', '二', '三', '四', '五', '六', '日'];
        return '周' + days.map(d => names[d] || '').join('、');
    }

    function setFilter(key, val) {
        ControlPageState.policyFilters[key] = val;
        renderPage();
    }

    function resetFilters() {
        ControlPageState.policyFilters = { moduleCode: '', planCode: '', cycleType: '', keyword: '' };
        renderPage();
    }

    function togglePolicy(id, checked) {
        const res = AiAdminDB.togglePolicy(id, checked);
        if (res.ok) {
            showToast(`策略【${res.policy.name}】已${checked ? '启用' : '停用'}`, checked ? 'success' : 'info');
        }
    }

    function removePolicy(id, name) {
        if (!confirm(`确认删除管控策略「${name}」吗？删除后将自动回落至上级兜底策略。`)) return;
        AiAdminDB.deletePolicy(id);
        showToast(`已删除策略【${name}】`, 'info');
    }

    function changeConflictMode(mode) {
        AiAdminDB.setConflictMode(mode);
        showToast(
            mode === 'strict'
                ? '已切换为【从严优先】：同一用户命中多条同级策略时取最小额度与最窄时段'
                : '已切换为【从宽优先】：同一用户命中多条同级策略时取最大额度与最宽时段',
            'success'
        );
    }

    function render() {
        const db = AiAdminDB.getState();
        const f = ControlPageState.policyFilters;
        const featMap = new Map(db.features.map(x => [x.featureCode, x]));
        const modMap = new Map(db.modules.map(x => [x.code, x]));
        const groups = AiAdminDB.getUserGroups();
        const conflictMode = (db.controlSettings && db.controlSettings.conflictMode) || 'strict';

        const list = db.policies.filter(p => {
            if (f.moduleCode && p.moduleCode !== f.moduleCode) return false;
            if (f.planCode && p.planCode !== f.planCode) return false;
            if (f.cycleType && p.cycleType !== f.cycleType) return false;
            if (f.keyword) {
                const kw = f.keyword.toLowerCase();
                if (!p.name.toLowerCase().includes(kw) && !(p.remark || '').toLowerCase().includes(kw) && !(p.featureCode || '').toLowerCase().includes(kw)) {
                    return false;
                }
            }
            return true;
        });

        return `
            <!-- 筛选栏 -->
            <div class="px-4 py-2.5 border-b border-gray-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div class="flex flex-wrap items-center gap-2">
                    <select onchange="ControlPoliciesView.setFilter('moduleCode', this.value)" class="border border-gray-300 rounded-md px-2.5 py-1.5 bg-white text-gray-700">
                        <option value="">全部业务模块</option>
                        ${db.modules.map(m => `<option value="${m.code}" ${f.moduleCode === m.code ? 'selected' : ''}>${escapeHtml(m.name)} (${m.status === 'online' ? '已上线' : '预留'})</option>`).join('')}
                    </select>
                    <select onchange="ControlPoliciesView.setFilter('planCode', this.value)" class="border border-gray-300 rounded-md px-2.5 py-1.5 bg-white text-gray-700">
                        <option value="">全部用户分类</option>
                        ${groups.map(pl => `<option value="${pl.code}" ${f.planCode === pl.code ? 'selected' : ''}>${escapeHtml(pl.name)}</option>`).join('')}
                    </select>
                    <select onchange="ControlPoliciesView.setFilter('cycleType', this.value)" class="border border-gray-300 rounded-md px-2.5 py-1.5 bg-white text-gray-700">
                        <option value="">全部重置周期</option>
                        ${Object.entries(CYCLE_MAP).map(([k, v]) => `<option value="${k}" ${f.cycleType === k ? 'selected' : ''}>${v.label}</option>`).join('')}
                    </select>
                    <div class="flex items-center">
                        <input id="pol-search-input" type="text" value="${escapeHtml(f.keyword)}" onkeydown="if(event.key==='Enter') ControlPoliciesView.setFilter('keyword', this.value)" placeholder="搜索策略名、功能码..." class="w-44 px-3 py-1.5 border border-gray-300 rounded-l-md bg-white focus:outline-none focus:border-primary">
                        <button type="button" onclick="ControlPoliciesView.setFilter('keyword', document.getElementById('pol-search-input').value)" class="px-3 py-1.5 bg-gray-100 border border-l-0 border-gray-300 rounded-r-md hover:bg-gray-200 font-medium">查询</button>
                    </div>
                    <button type="button" onclick="ControlPoliciesView.resetFilters()" class="px-2 py-1 text-gray-500 hover:text-primary">重置</button>
                </div>
                <div class="flex flex-wrap items-center gap-2 text-[11px] text-gray-600">
                    <span>同用户多策略命中：</span>
                    <select onchange="ControlPoliciesView.changeConflictMode(this.value)" class="border border-gray-300 rounded-md px-2 py-1 bg-white text-gray-800 font-medium">
                        <option value="strict" ${conflictMode === 'strict' ? 'selected' : ''}>从严优先（取最小额度·推荐）</option>
                        <option value="generous" ${conflictMode === 'generous' ? 'selected' : ''}>从宽优先（取最大额度）</option>
                    </select>
                    <button type="button" onclick="switchControlTab('groups')" class="text-primary hover:underline font-medium">管理用户分类 →</button>
                </div>
            </div>

            <!-- 策略表格 -->
            <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse min-w-[1180px] text-xs">
                    <thead class="bg-gray-50 border-b border-gray-200 text-gray-700 font-semibold">
                        <tr>
                            <th class="py-3 px-4 w-56">策略名称 / 适用范围</th>
                            <th class="py-3 px-3 w-32">适用用户分类</th>
                            <th class="py-3 px-3 w-44">时间控制（周期与可用时段）</th>
                            <th class="py-3 px-3 min-w-[240px]">量控阈值（次数 / Token）</th>
                            <th class="py-3 px-3 w-36">频控与上下文上限</th>
                            <th class="py-3 px-3 w-32">触限动作</th>
                            <th class="py-3 px-3 w-20 text-center">状态</th>
                            <th class="py-3 px-4 w-28 text-center">操作</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-100">
                        ${list.length ? list.map(p => {
                            const mod = p.moduleCode ? modMap.get(p.moduleCode) : null;
                            const feat = p.featureCode ? featMap.get(p.featureCode) : null;
                            const plan = AiAdminDB.getGroupMeta(p.planCode);
                            const cycle = CYCLE_MAP[p.cycleType] || CYCLE_MAP.daily;
                            const action = ACTION_MAP[p.exceedAction] || ACTION_MAP.block;

                            const scopeBadge = p.scopeType === 'global'
                                ? '<span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-semibold">全局兜底</span>'
                                : p.scopeType === 'module'
                                    ? `<span class="px-1.5 py-0.5 rounded border text-[10px] font-semibold ${mod ? mod.badgeCls : 'bg-rose-50 text-rose-700 border-rose-200'}">${mod ? escapeHtml(mod.name) : p.moduleCode} · 模块总池</span>`
                                    : `<span class="px-1.5 py-0.5 rounded border text-[10px] font-semibold ${mod ? mod.badgeCls : 'bg-rose-50 text-rose-700 border-rose-200'}">${feat ? escapeHtml(feat.fullName) : escapeHtml(p.featureCode)}</span>`;

                            return `
                                <tr class="hover:bg-slate-50/80 transition-colors ${!p.enabled ? 'opacity-60 bg-gray-50/40' : ''}">
                                    <td class="py-3 px-4">
                                        <div class="font-bold text-gray-900">${escapeHtml(p.name)}</div>
                                        <div class="mt-1 flex flex-wrap items-center gap-1.5">
                                            ${scopeBadge}
                                            <span class="text-[10px] font-mono text-gray-400">P${p.priority || 50}</span>
                                        </div>
                                        ${p.remark ? `<div class="text-[11px] text-gray-400 mt-1 line-clamp-1">${escapeHtml(p.remark)}</div>` : ''}
                                    </td>
                                    <td class="py-3 px-3">
                                        <span class="px-2 py-0.5 rounded border text-[11px] font-semibold ${plan.cls}">${escapeHtml(plan.name)}</span>
                                    </td>
                                    <td class="py-3 px-3">
                                        <div class="flex items-center gap-1.5">
                                            <span class="px-1.5 py-0.5 rounded border text-[10px] font-semibold ${cycle.cls}">${cycle.label}</span>
                                            <span class="text-[11px] text-gray-700 font-medium">${formatWeekDays(p.allowedDays)}</span>
                                        </div>
                                        <div class="font-mono text-[11px] text-gray-800 font-semibold mt-1">时段 ${escapeHtml(p.timeStart)} ~ ${escapeHtml(p.timeEnd)}</div>
                                        <div class="text-[10px] text-gray-400 mt-0.5">有效期 ${escapeHtml(p.effectiveFrom || '长期')} ~ ${escapeHtml(p.effectiveTo || '长期')}</div>
                                    </td>
                                    <td class="py-3 px-3">
                                        <div class="flex flex-wrap gap-1.5">
                                            <span class="px-2 py-1 rounded bg-slate-50 border border-gray-200 font-mono text-[11px]">
                                                <span class="text-gray-400">次数:</span> <b class="text-gray-900">${p.maxCalls ? p.maxCalls + ' 次' : '不限'}</b>
                                            </span>
                                            <span class="px-2 py-1 rounded bg-slate-50 border border-gray-200 font-mono text-[11px]">
                                                <span class="text-gray-400">Token:</span> <b class="text-indigo-700">${p.maxTokens ? AiUsageUtils.formatTokens(p.maxTokens) : '不限'}</b>
                                            </span>
                                            ${p.maxDurationMin ? `<span class="px-2 py-1 rounded bg-slate-50 border border-gray-200 font-mono text-[11px]"><span class="text-gray-400">时长:</span> <b class="text-purple-700">${p.maxDurationMin} 分钟</b></span>` : ''}
                                        </div>
                                    </td>
                                    <td class="py-3 px-3 font-mono text-[11px] text-gray-600 space-y-0.5">
                                        <div>频控：<b class="text-gray-900">${p.rpmLimit || 10} 次/分</b></div>
                                        <div>上下文：≤ ${p.maxContextTurns || 10} 轮</div>
                                        <div>单次输出：≤ ${p.maxOutputTokens || 4096}</div>
                                    </td>
                                    <td class="py-3 px-3">
                                        <span class="px-2 py-0.5 rounded border text-[11px] font-semibold ${action.cls}">${action.label}</span>
                                    </td>
                                    <td class="py-3 px-3 text-center">
                                        <label class="relative inline-flex items-center cursor-pointer">
                                            <input type="checkbox" class="sr-only peer" ${p.enabled ? 'checked' : ''} onchange="ControlPoliciesView.togglePolicy('${p.id}', this.checked)">
                                            <div class="w-9 h-5 bg-gray-300 rounded-full peer peer-checked:bg-emerald-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4"></div>
                                        </label>
                                    </td>
                                    <td class="py-3 px-4 text-center space-x-2 whitespace-nowrap">
                                        <button type="button" onclick="openEditPolicyModal('${p.id}')" class="text-blue-600 hover:text-blue-800 font-medium">编辑</button>
                                        <button type="button" onclick="ControlPoliciesView.removePolicy('${p.id}', '${escapeHtml(p.name)}')" class="text-rose-500 hover:text-rose-700 font-medium">删除</button>
                                    </td>
                                </tr>
                            `;
                        }).join('') : `
                            <tr><td colspan="8" class="py-12 text-center text-gray-400">暂无匹配的管控策略，点击右上角「+ 新建管控策略」添加</td></tr>
                        `}
                    </tbody>
                </table>
            </div>
        `;
    }

    global.ControlPoliciesView = {
        render,
        setFilter,
        resetFilters,
        togglePolicy,
        removePolicy,
        changeConflictMode
    };
})(window);
