/**
 * 模块一 - 子视图 4：用户分类管理与多策略命中预览 (AI老师/后台/使用量管控/脚本_用户分类管理.js)
 */
(function (global) {
    'use strict';

    function toggleUserGroupMembership(userId, groupCode, checked) {
        const db = AiAdminDB.getState();
        const user = db.users.find(u => u.userId === userId);
        if (!user) return;
        const cur = Array.isArray(user.groupCodes) && user.groupCodes.length ? [...user.groupCodes] : [user.planCode];
        let next = cur;
        if (checked) {
            if (!next.includes(groupCode)) next.push(groupCode);
        } else {
            next = next.filter(c => c !== groupCode);
            if (!next.length) {
                showToast('每名学员至少需保留 1 个所属用户分类', 'warning');
                renderPage();
                return;
            }
        }
        AiAdminDB.updateUserGroups(userId, next);
        showToast(`已更新【${user.userName}】的用户分类（共 ${next.length} 个）`, 'success');
    }

    function removeGroup(code, name) {
        if (!confirm(`确认删除用户分类「${name}」吗？相关学员将自动移除该标签。`)) return;
        const res = AiAdminDB.deleteUserGroup(code);
        if (!res.ok) {
            showToast(res.message || '删除失败', 'warning');
            return;
        }
        showToast(`已删除用户分类【${name}】`, 'info');
    }

    function changeConflictMode(mode) {
        AiAdminDB.setConflictMode(mode);
        showToast(
            mode === 'strict'
                ? '已切换为【从严优先】：同级多策略取最小配额与最窄时段'
                : '已切换为【从宽优先】：同级多策略取最大配额与最宽时段',
            'success'
        );
    }

    function render() {
        const db = AiAdminDB.getState();
        const groups = AiAdminDB.getUserGroups();
        const conflictMode = (db.controlSettings && db.controlSettings.conflictMode) || 'strict';
        const userStats = AiAdminDB.getUserStatsList('today');

        return `
            <!-- 多策略冲突处理说明与模式切换栏 -->
            <div class="px-4 py-3 border-b border-gray-100 bg-amber-50/40 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div class="space-y-1">
                    <div class="font-bold text-gray-900 flex items-center gap-2">
                        <span>同一用户在多个策略中的处理规则</span>
                        <span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold">一期自动裁决</span>
                    </div>
                    <div class="text-[11px] text-gray-600 leading-relaxed">
                        <b>① 跨粒度叠加（功能级 + 模块总池 + 全局）：</b>不同层级<b>同时生效（AND）</b>，任一先达上限即触发管控。
                        <span class="mx-1 text-gray-300">|</span>
                        <b>② 同粒度多策略冲突（同一用户属于多个分类）：</b>按右侧选定的冲突模式自动合并配额与时段（二期再开放手动优先级数字）。
                    </div>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    <span class="text-[11px] font-semibold text-gray-700">同级冲突裁决：</span>
                    <select onchange="ControlUserGroupsView.changeConflictMode(this.value)" class="border border-amber-300 rounded-md px-2.5 py-1.5 bg-white text-gray-800 font-medium">
                        <option value="strict" ${conflictMode === 'strict' ? 'selected' : ''}>从严优先（取最小额度 + 最窄时段 · 推荐）</option>
                        <option value="generous" ${conflictMode === 'generous' ? 'selected' : ''}>从宽优先（取最大额度 + 最宽时段）</option>
                    </select>
                    <button type="button" onclick="openUserGroupModal('')" class="px-3 py-1.5 bg-primary hover:bg-primaryHover text-white rounded-md font-semibold">
                        + 新建用户分类
                    </button>
                </div>
            </div>

            <div class="p-4 space-y-5">
                <!-- 一、用户分类定义表 -->
                <div>
                    <div class="flex items-center justify-between mb-2">
                        <h4 class="font-bold text-gray-800 text-xs">一、适用用户分类目录（共 ${groups.length} 类，策略配置时从此目录选择适用对象）</h4>
                        <span class="text-[11px] text-gray-400">支持「主套餐等级」与「运营标签组」组合圈选学员</span>
                    </div>
                    <div class="overflow-x-auto border border-gray-200 rounded-lg">
                        <table class="w-full text-left border-collapse min-w-[920px] text-xs">
                            <thead class="bg-gray-50 border-b border-gray-200 text-gray-700 font-semibold">
                                <tr>
                                    <th class="py-2.5 px-4 w-48">分类名称 / 编码</th>
                                    <th class="py-2.5 px-3 w-28">分类性质</th>
                                    <th class="py-2.5 px-3 w-24 text-center">归属学员数</th>
                                    <th class="py-2.5 px-3 w-28 text-center">关联启用策略</th>
                                    <th class="py-2.5 px-3">分类说明</th>
                                    <th class="py-2.5 px-4 w-36 text-center">操作</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-gray-100">
                                ${groups.map(g => {
                                    const memberCount = db.users.filter(u => (u.groupCodes || [u.planCode]).includes(g.code)).length;
                                    const policyCount = db.policies.filter(p => p.enabled && p.planCode === g.code).length;
                                    return `
                                        <tr class="hover:bg-slate-50/70">
                                            <td class="py-2.5 px-4">
                                                <span class="px-2 py-0.5 rounded border text-[11px] font-semibold ${g.cls}">${escapeHtml(g.name)}</span>
                                                <div class="font-mono text-[10px] text-gray-400 mt-1">${escapeHtml(g.code)}</div>
                                            </td>
                                            <td class="py-2.5 px-3">
                                                ${g.tagType === 'tier'
                                                    ? '<span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-medium">主套餐等级</span>'
                                                    : '<span class="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 text-[10px] font-medium">运营标签组</span>'}
                                            </td>
                                            <td class="py-2.5 px-3 text-center font-mono font-bold text-gray-900">${memberCount} 人</td>
                                            <td class="py-2.5 px-3 text-center font-mono font-bold text-blue-700">${policyCount} 条</td>
                                            <td class="py-2.5 px-3 text-gray-600">${escapeHtml(g.desc || '—')}</td>
                                            <td class="py-2.5 px-4 text-center space-x-2 whitespace-nowrap">
                                                <button type="button" onclick="openUserGroupModal('${g.code}')" class="text-primary hover:text-primaryHover font-semibold">配置成员/编辑</button>
                                                ${!g.isSystem
                                                    ? `<button type="button" onclick="ControlUserGroupsView.removeGroup('${g.code}', '${escapeHtml(g.name)}')" class="text-rose-500 hover:text-rose-700 font-medium">删除</button>`
                                                    : `<span class="text-gray-300">内置</span>`}
                                            </td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- 二、学员多分类归属与多策略裁决实时预览 -->
                <div>
                    <div class="flex items-center justify-between mb-2">
                        <h4 class="font-bold text-gray-800 text-xs">二、学员分类归属与「多策略命中」实时裁决结果</h4>
                        <span class="text-[11px] text-gray-500">可直接勾选下方分类标签测试同一用户同时命中多条策略的效果</span>
                    </div>
                    <div class="overflow-x-auto border border-gray-200 rounded-lg">
                        <table class="w-full text-left border-collapse min-w-[1060px] text-xs">
                            <thead class="bg-gray-50 border-b border-gray-200 text-gray-700 font-semibold">
                                <tr>
                                    <th class="py-2.5 px-4 w-44">学员信息</th>
                                    <th class="py-2.5 px-3 min-w-[340px]">所属用户分类（可多选，即时生效）</th>
                                    <th class="py-2.5 px-3 w-56">命中的启用策略</th>
                                    <th class="py-2.5 px-3 w-64">最终生效配额 & 时段（裁决结果）</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-gray-100">
                                ${userStats.map(u => {
                                    const uGroups = Array.isArray(u.groupCodes) && u.groupCodes.length ? u.groupCodes : [u.planCode];
                                    const matched = u.quota.matchedPolicies || [];
                                    const isMultiGroup = uGroups.length > 1;
                                    return `
                                        <tr class="hover:bg-slate-50/70 ${isMultiGroup ? 'bg-amber-50/20' : ''}">
                                            <td class="py-2.5 px-4">
                                                <div class="font-bold text-gray-900">${escapeHtml(u.userName)} <span class="font-mono text-[10px] text-gray-400 font-normal">${u.userId}</span></div>
                                                <div class="text-[11px] text-gray-500 mt-0.5">${escapeHtml(u.school)}</div>
                                            </td>
                                            <td class="py-2.5 px-3">
                                                <div class="flex flex-wrap gap-1.5">
                                                    ${groups.map(g => {
                                                        const checked = uGroups.includes(g.code);
                                                        return `
                                                            <label class="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] cursor-pointer select-none transition-colors ${checked ? g.cls + ' font-semibold' : 'bg-white text-gray-400 border-gray-200 hover:border-gray-300'}">
                                                                <input type="checkbox" class="accent-primary w-3 h-3" ${checked ? 'checked' : ''} onchange="ControlUserGroupsView.toggleUserGroupMembership('${u.userId}', '${g.code}', this.checked)">
                                                                <span>${escapeHtml(g.name)}</span>
                                                            </label>
                                                        `;
                                                    }).join('')}
                                                </div>
                                            </td>
                                            <td class="py-2.5 px-3">
                                                <div class="flex items-center gap-1.5">
                                                    <span class="font-mono font-bold text-gray-800">${matched.length} 条策略</span>
                                                    ${isMultiGroup ? '<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">多分类冲突裁决</span>' : ''}
                                                </div>
                                                <div class="text-[10px] text-gray-500 mt-0.5 truncate max-w-[210px]" title="${matched.map(m => escapeHtml(m.name)).join(' / ')}">
                                                    ${matched.length ? matched.map(m => escapeHtml(m.name)).join('、') : '使用默认兜底规则'}
                                                </div>
                                            </td>
                                            <td class="py-2.5 px-3 font-mono text-[11px]">
                                                <div class="text-gray-800 font-semibold">
                                                    日限 ${u.quota.dailyCallsCap} 次 · ${AiUsageUtils.formatTokens(u.quota.dailyTokensCap)} Tok
                                                </div>
                                                <div class="text-[10px] text-gray-500 mt-0.5">
                                                    可用时段 ${u.quota.timeStart}~${u.quota.timeEnd} · 模式：${conflictMode === 'strict' ? '从严取最小' : '从宽取最大'}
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

    global.ControlUserGroupsView = {
        render,
        toggleUserGroupMembership,
        removeGroup,
        changeConflictMode
    };
})(window);
