/**
 * 独立弹窗组件：单用户额度调配、加油包发放与黑白名单风控 (AI老师/后台/使用量管控/弹窗_用户额度调配.js)
 */
(function () {
    'use strict';

    let targetUserId = '';

    function initDom() {
        if (document.getElementById('user-quota-modal')) return;
        const html = `
        <div id="user-quota-modal" class="hidden fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4" onclick="if(event.target===this) closeUserQuotaModal()">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-lg border border-gray-200 text-xs overflow-hidden">
                <div class="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between bg-slate-50">
                    <h3 id="uqm-title" class="font-bold text-gray-900 text-sm">用户配额调配与风控管理</h3>
                    <button type="button" onclick="closeUserQuotaModal()" class="w-7 h-7 rounded-lg hover:bg-gray-200 text-gray-500 flex items-center justify-center">✕</button>
                </div>

                <div class="p-5 space-y-4">
                    <div id="uqm-summary" class="p-3 rounded-lg bg-slate-50 border border-gray-200/80 flex items-center justify-between"></div>

                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">主套餐 / 首要用户分类</label>
                            <select id="uqm-plan" class="w-full px-3 py-2 border border-gray-300 rounded-md bg-white"></select>
                        </div>
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">账号管控状态</label>
                            <select id="uqm-status" class="w-full px-3 py-2 border border-gray-300 rounded-md bg-white">
                                <option value="active">正常使用</option>
                                <option value="warn">高耗观察预警</option>
                                <option value="blocked">风控封禁（禁止 AI 调用）</option>
                            </select>
                        </div>
                    </div>

                    <div class="p-3 rounded-lg border border-gray-200 bg-slate-50/70 space-y-2">
                        <div class="flex items-center justify-between">
                            <span class="font-semibold text-gray-700">所属用户分类（可多选，用于验证多策略命中裁决）</span>
                            <button type="button" onclick="closeUserQuotaModal(); if(window.switchControlTab) switchControlTab('groups');" class="text-[11px] text-primary hover:underline">管理分类 →</button>
                        </div>
                        <div id="uqm-groups-wrap" class="flex flex-wrap gap-1.5"></div>
                        <div id="uqm-policy-preview" class="text-[11px] text-gray-500 pt-1 border-t border-gray-200/70"></div>
                    </div>

                    <label class="flex items-start gap-2.5 p-3 rounded-lg border border-indigo-200 bg-indigo-50/40 cursor-pointer">
                        <input id="uqm-whitelist" type="checkbox" class="mt-0.5 accent-indigo-600 w-4 h-4">
                        <div>
                            <div class="font-bold text-indigo-900">设为特批白名单账号（免时段 / 免日限拦截）</div>
                            <div class="text-[11px] text-indigo-700 mt-0.5">适用于教研测试账号或 VIP 特批学生，调用仍照常计入用量统计。</div>
                        </div>
                    </label>

                    <div class="p-3.5 rounded-lg bg-emerald-50/40 border border-emerald-200 space-y-3">
                        <div class="font-bold text-emerald-900">叠加个人加油包 / 临时提额（周期额度用完后自动优先扣减）</div>
                        <div class="grid grid-cols-3 gap-2.5">
                            <div>
                                <label class="block text-gray-600 font-medium mb-1">额外次数 (次)</label>
                                <input id="uqm-addon-calls" type="number" min="0" class="w-full px-2.5 py-1.5 border border-gray-300 rounded-md bg-white font-mono font-bold">
                            </div>
                            <div>
                                <label class="block text-gray-600 font-medium mb-1">额外 Token</label>
                                <input id="uqm-addon-tokens" type="number" min="0" step="10000" class="w-full px-2.5 py-1.5 border border-gray-300 rounded-md bg-white font-mono font-bold">
                            </div>
                            <div>
                                <label class="block text-gray-600 font-medium mb-1">额外时长 (分)</label>
                                <input id="uqm-addon-dur" type="number" min="0" class="w-full px-2.5 py-1.5 border border-gray-300 rounded-md bg-white font-mono font-bold">
                            </div>
                        </div>
                        <div>
                            <label class="block text-gray-600 font-medium mb-1">加油包有效期至</label>
                            <input id="uqm-addon-exp" type="date" class="w-full px-2.5 py-1.5 border border-gray-300 rounded-md bg-white font-mono">
                        </div>
                    </div>

                    <div>
                        <label class="block font-semibold text-gray-700 mb-1">调配 / 风控备注</label>
                        <input id="uqm-remark" type="text" placeholder="记录加包原因或封禁/解封说明" class="w-full px-3 py-2 border border-gray-300 rounded-md">
                    </div>
                </div>

                <div class="px-5 py-3 border-t border-gray-100 bg-gray-50 flex justify-end gap-2">
                    <button type="button" onclick="closeUserQuotaModal()" class="px-4 py-1.5 rounded-md border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-medium">取消</button>
                    <button type="button" onclick="saveUserQuotaModal()" class="px-4 py-1.5 rounded-md bg-primary hover:bg-primaryHover text-white font-semibold">保存生效</button>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', html);
    }

    window.openUserQuotaModal = function (userId) {
        initDom();
        const statsList = AiAdminDB.getUserStatsList('today');
        const user = statsList.find(u => u.userId === userId);
        if (!user) return;
        targetUserId = userId;

        document.getElementById('uqm-title').textContent = `调配额度与风控：${user.userName} (${user.userId})`;
        document.getElementById('uqm-summary').innerHTML = `
            <div>
                <div class="font-bold text-gray-900">${escapeHtml(user.userName)} · ${escapeHtml(user.grade)}</div>
                <div class="text-[11px] text-gray-500 mt-0.5">${escapeHtml(user.school)}</div>
            </div>
            <div class="text-right font-mono">
                <div class="text-[11px] text-gray-500">今日使用率峰值</div>
                <div class="text-base font-bold ${user.rates.maxRate >= 80 ? 'text-rose-600' : 'text-emerald-600'}">${user.rates.maxRate}%</div>
            </div>
        `;

        document.getElementById('uqm-plan').innerHTML = AiAdminDB.getUserGroups()
            .map(p => `<option value="${p.code}">${escapeHtml(p.name)}</option>`).join('');
        document.getElementById('uqm-plan').value = user.planCode;
        document.getElementById('uqm-status').value = user.status;
        document.getElementById('uqm-whitelist').checked = !!user.isWhitelist;
        document.getElementById('uqm-addon-calls').value = user.addonCalls || 0;
        document.getElementById('uqm-addon-tokens').value = user.addonTokens || 0;
        document.getElementById('uqm-addon-dur').value = user.addonDurationMin || 0;
        document.getElementById('uqm-addon-exp').value = user.addonExpireAt || '2026-12-31';
        document.getElementById('uqm-remark').value = user.remark || '';

        const uGroups = Array.isArray(user.groupCodes) && user.groupCodes.length ? user.groupCodes : [user.planCode];
        document.getElementById('uqm-groups-wrap').innerHTML = AiAdminDB.getUserGroups().map(g => `
            <label class="inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] cursor-pointer bg-white border-gray-200">
                <input type="checkbox" class="uqm-group-cb accent-primary" value="${g.code}" ${uGroups.includes(g.code) ? 'checked' : ''}>
                <span>${escapeHtml(g.name)}</span>
            </label>
        `).join('');

        const matched = user.quota && user.quota.matchedPolicies ? user.quota.matchedPolicies : [];
        const modeLabel = (AiAdminDB.getState().controlSettings || {}).conflictMode === 'generous' ? '从宽优先（取最大）' : '从严优先（取最小）';
        document.getElementById('uqm-policy-preview').innerHTML = `
            <div>命中 <b>${matched.length}</b> 条启用策略 · 裁决模式：<b class="text-gray-800">${modeLabel}</b> → 生效日限 <b>${user.quota.dailyCallsCap}</b> 次 / 时段 <b>${user.quota.timeStart}~${user.quota.timeEnd}</b></div>
        `;

        document.getElementById('user-quota-modal').classList.remove('hidden');
    };

    window.closeUserQuotaModal = function () {
        const el = document.getElementById('user-quota-modal');
        if (el) el.classList.add('hidden');
        targetUserId = '';
    };

    window.saveUserQuotaModal = function () {
        if (!targetUserId) return;
        const primaryPlan = document.getElementById('uqm-plan').value;
        const checkedGroups = Array.from(document.querySelectorAll('.uqm-group-cb:checked')).map(cb => cb.value);
        if (!checkedGroups.includes(primaryPlan)) checkedGroups.unshift(primaryPlan);
        const res = AiAdminDB.updateUserQuotaOverride({
            userId: targetUserId,
            planCode: primaryPlan,
            groupCodes: checkedGroups,
            status: document.getElementById('uqm-status').value,
            isWhitelist: document.getElementById('uqm-whitelist').checked,
            addonCalls: parseInt(document.getElementById('uqm-addon-calls').value, 10) || 0,
            addonTokens: parseInt(document.getElementById('uqm-addon-tokens').value, 10) || 0,
            addonDurationMin: parseInt(document.getElementById('uqm-addon-dur').value, 10) || 0,
            addonExpireAt: document.getElementById('uqm-addon-exp').value,
            remark: document.getElementById('uqm-remark').value.trim()
        });
        if (!res.ok) {
            showToast(res.message || '保存失败', 'error');
            return;
        }
        closeUserQuotaModal();
        showToast(`已更新【${res.user.userName}】的配额与风控配置`, 'success');
    };
})();
