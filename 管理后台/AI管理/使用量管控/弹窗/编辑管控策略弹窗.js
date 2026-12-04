/**
 * 独立弹窗组件：新建 / 编辑 AI 管控策略 (AI老师/后台/使用量管控/弹窗_编辑管控策略.js)
 * 支持：作用范围（功能/模块总池/全局）、重置周期、可用时段/星期、次数/Token 上限（及二期规划字段置灰展示）
 */
(function () {
    'use strict';

    let editingId = '';

    function initDom() {
        if (document.getElementById('edit-policy-modal')) return;
        const html = `
        <div id="edit-policy-modal" class="hidden fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4" onclick="if(event.target===this) closeEditPolicyModal()">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col border border-gray-200 text-xs overflow-hidden">
                <div class="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between bg-slate-50 shrink-0">
                    <h3 id="pol-modal-title" class="font-bold text-gray-900 text-sm">新建管控策略</h3>
                    <button type="button" onclick="closeEditPolicyModal()" class="w-7 h-7 rounded-lg hover:bg-gray-200 text-gray-500 flex items-center justify-center">✕</button>
                </div>

                <div class="p-5 overflow-y-auto space-y-4">
                    <!-- 基础定位 -->
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div class="sm:col-span-2">
                            <label class="block font-semibold text-gray-700 mb-1">策略名称 <span class="text-primary">*</span></label>
                            <input id="pol-name" type="text" placeholder="例如：DSE 英文写作 · 每日篇数与 Token 管控" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-primary">
                        </div>
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">管控粒度</label>
                            <select id="pol-scope" onchange="syncPolicyScopeFields()" class="w-full px-3 py-2 border border-gray-300 rounded-md bg-white">
                                <option value="feature">功能级独立限额（最精细）</option>
                                <option value="module">业务模块总池（如整个 DSE 共享）</option>
                                <option value="global">全局兜底策略</option>
                            </select>
                        </div>
                        <div>
                            <div class="flex items-center justify-between mb-1">
                                <label class="block font-semibold text-gray-700">适用用户分类</label>
                                <button type="button" onclick="closeEditPolicyModal(); if(window.openUserGroupModal) openUserGroupModal('');" class="text-[11px] text-primary hover:underline font-medium">+ 新建/管理分类</button>
                            </div>
                            <select id="pol-plan" class="w-full px-3 py-2 border border-gray-300 rounded-md bg-white"></select>
                        </div>
                        <div id="pol-module-wrap">
                            <label class="block font-semibold text-gray-700 mb-1">业务模块</label>
                            <select id="pol-module" onchange="syncPolicyFeatureOptions()" class="w-full px-3 py-2 border border-gray-300 rounded-md bg-white"></select>
                        </div>
                        <div id="pol-feature-wrap">
                            <label class="block font-semibold text-gray-700 mb-1">AI 功能</label>
                            <select id="pol-feature" class="w-full px-3 py-2 border border-gray-300 rounded-md bg-white"></select>
                        </div>
                    </div>

                    <!-- 时间维度管控 -->
                    <div class="p-3.5 rounded-lg bg-slate-50 border border-gray-200/80 space-y-3">
                        <div class="font-bold text-gray-800 flex items-center justify-between">
                            <span>时间维度管控（重置周期 & 允许使用时段）</span>
                            <span class="text-[10px] font-normal text-gray-500">北京时间 UTC+8</span>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                                <label class="block text-gray-600 font-medium mb-1">额度刷新周期</label>
                                <select id="pol-cycle" class="w-full px-2.5 py-1.5 border border-gray-300 rounded-md bg-white">
                                    <option value="daily">自然日（每日 00:00 重置）</option>
                                    <option value="weekly">自然周（每周一 00:00 重置）</option>
                                    <option value="monthly">自然月（每月 1 日重置）</option>
                                    <option value="total">套餐周期总量</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-gray-600 font-medium mb-1">每日开始时间</label>
                                <input id="pol-time-start" type="time" value="07:00" class="w-full px-2.5 py-1.5 border border-gray-300 rounded-md bg-white font-mono">
                            </div>
                            <div>
                                <label class="block text-gray-600 font-medium mb-1">每日截止时间</label>
                                <input id="pol-time-end" type="time" value="23:00" class="w-full px-2.5 py-1.5 border border-gray-300 rounded-md bg-white font-mono">
                            </div>
                        </div>
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="text-gray-600 font-medium mr-1">允许星期：</span>
                                ${[1, 2, 3, 4, 5, 6, 7].map(d => {
                                    const label = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'][d];
                                    return `<label class="inline-flex items-center gap-1 px-2 py-1 rounded border border-gray-200 bg-white cursor-pointer select-none"><input type="checkbox" class="pol-weekday accent-primary" value="${d}" checked><span>${label}</span></label>`;
                                }).join('')}
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-3">
                            <div>
                                <label class="block text-gray-600 font-medium mb-1">策略生效日期</label>
                                <input id="pol-eff-from" type="date" class="w-full px-2.5 py-1.5 border border-gray-300 rounded-md bg-white font-mono">
                            </div>
                            <div>
                                <label class="block text-gray-600 font-medium mb-1">策略失效日期</label>
                                <input id="pol-eff-to" type="date" class="w-full px-2.5 py-1.5 border border-gray-300 rounded-md bg-white font-mono">
                            </div>
                        </div>
                    </div>

                    <!-- 量维度管控 -->
                    <div class="p-3.5 rounded-lg bg-slate-50 border border-gray-200/80 space-y-3">
                        <div class="font-bold text-gray-800 flex items-center justify-between">
                            <span>量维度管控（留空表示该维度不设限，多项同时生效）</span>
                            <span class="text-[10px] font-normal text-primary">先到先限 AND 逻辑</span>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                                <label class="block text-gray-600 font-medium mb-1">次数上限 (次)</label>
                                <input id="pol-max-calls" type="number" min="1" placeholder="不限" class="w-full px-2.5 py-1.5 border border-gray-300 rounded-md bg-white font-mono font-bold">
                            </div>
                            <div>
                                <label class="block text-gray-600 font-medium mb-1">Token 上限</label>
                                <input id="pol-max-tokens" type="number" min="1000" step="1000" placeholder="不限" class="w-full px-2.5 py-1.5 border border-gray-300 rounded-md bg-white font-mono font-bold">
                            </div>
                            <div class="opacity-65">
                                <label class="block text-gray-400 font-medium mb-1">时长上限 (分钟) <span class="ml-1 px-1 py-0.5 rounded bg-gray-200 text-gray-500 text-[9px]">二期</span></label>
                                <input id="pol-max-dur" type="number" min="1" disabled placeholder="二期开放" class="w-full px-2.5 py-1.5 border border-gray-200 rounded-md bg-gray-100 text-gray-400 font-mono font-bold cursor-not-allowed">
                            </div>
                        </div>
                        <div class="grid grid-cols-3 gap-3 opacity-65">
                            <div>
                                <label class="block text-gray-400 font-medium mb-1">频率上限 (RPM) <span class="ml-1 px-1 py-0.5 rounded bg-gray-200 text-gray-500 text-[9px]">二期</span></label>
                                <input id="pol-rpm" type="number" min="1" value="8" disabled class="w-full px-2.5 py-1.5 border border-gray-200 rounded-md bg-gray-100 text-gray-400 font-mono cursor-not-allowed">
                            </div>
                            <div>
                                <label class="block text-gray-400 font-medium mb-1">最大上下文轮数 <span class="ml-1 px-1 py-0.5 rounded bg-gray-200 text-gray-500 text-[9px]">二期</span></label>
                                <input id="pol-turns" type="number" min="1" value="10" disabled class="w-full px-2.5 py-1.5 border border-gray-200 rounded-md bg-gray-100 text-gray-400 font-mono cursor-not-allowed">
                            </div>
                            <div>
                                <label class="block text-gray-400 font-medium mb-1">单次最大输出 Token <span class="ml-1 px-1 py-0.5 rounded bg-gray-200 text-gray-500 text-[9px]">二期</span></label>
                                <input id="pol-out-tokens" type="number" min="256" step="256" value="4096" disabled class="w-full px-2.5 py-1.5 border border-gray-200 rounded-md bg-gray-100 text-gray-400 font-mono cursor-not-allowed">
                            </div>
                        </div>
                    </div>

                    <!-- 触限动作与优先级 -->
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">触达上限处置动作</label>
                            <select id="pol-action" class="w-full px-3 py-2 border border-gray-300 rounded-md bg-white">
                                <option value="block">硬拦截（返回恢复倒计时）</option>
                                <option value="warn">软预警放行（记录告警）</option>
                            </select>
                        </div>
                        <div class="opacity-65">
                            <label class="block font-semibold text-gray-400 mb-1">策略优先级 (数字越大越高) <span class="ml-1 px-1 py-0.5 rounded bg-gray-200 text-gray-500 text-[9px] font-normal">二期</span></label>
                            <input id="pol-priority" type="number" min="1" max="100" value="80" disabled class="w-full px-3 py-2 border border-gray-200 rounded-md bg-gray-100 text-gray-400 font-mono font-bold cursor-not-allowed">
                        </div>
                        <div class="sm:col-span-2 opacity-65">
                            <label class="block font-semibold text-gray-400 mb-1">策略说明 / 运营备注 <span class="ml-1 px-1 py-0.5 rounded bg-gray-200 text-gray-500 text-[9px] font-normal">二期</span></label>
                            <input id="pol-remark" type="text" disabled placeholder="二期开放填写运营备注" class="w-full px-3 py-2 border border-gray-200 rounded-md bg-gray-100 text-gray-400 cursor-not-allowed">
                        </div>
                    </div>
                </div>

                <div class="px-5 py-3 border-t border-gray-100 bg-gray-50 flex items-center justify-between shrink-0">
                    <label class="inline-flex items-center gap-2 cursor-pointer text-gray-700 font-medium">
                        <input id="pol-enabled" type="checkbox" checked class="accent-primary w-4 h-4">
                        <span>保存后立即启用</span>
                    </label>
                    <div class="flex items-center gap-2">
                        <button type="button" onclick="closeEditPolicyModal()" class="px-4 py-1.5 rounded-md border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-medium">取消</button>
                        <button type="button" onclick="saveEditPolicyModal()" class="px-4 py-1.5 rounded-md bg-primary hover:bg-primaryHover text-white font-semibold">保存策略</button>
                    </div>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', html);
    }

    function fillDropdowns(selectedModule, selectedFeature) {
        const db = AiAdminDB.getState();
        document.getElementById('pol-plan').innerHTML = AiAdminDB.getUserGroups()
            .map(p => `<option value="${p.code}">${escapeHtml(p.name)}</option>`).join('');
        document.getElementById('pol-module').innerHTML = db.modules
            .map(m => `<option value="${m.code}">${escapeHtml(m.name)} (${m.code})</option>`).join('');

        if (selectedModule) document.getElementById('pol-module').value = selectedModule;
        window.syncPolicyFeatureOptions(selectedFeature);
    }

    window.syncPolicyFeatureOptions = function (selectedFeature) {
        const db = AiAdminDB.getState();
        const modCode = document.getElementById('pol-module').value;
        const feats = db.features.filter(f => f.moduleCode === modCode);
        const sel = document.getElementById('pol-feature');
        sel.innerHTML = feats.length
            ? feats.map(f => `<option value="${f.featureCode}">${escapeHtml(f.fullName)} (${f.featureCode})</option>`).join('')
            : '<option value="">该模块下暂无 AI 功能</option>';
        if (selectedFeature && feats.some(f => f.featureCode === selectedFeature)) {
            sel.value = selectedFeature;
        }
    };

    window.syncPolicyScopeFields = function () {
        const scope = document.getElementById('pol-scope').value;
        document.getElementById('pol-module-wrap').classList.toggle('hidden', scope === 'global');
        document.getElementById('pol-feature-wrap').classList.toggle('hidden', scope !== 'feature');
    };

    window.openEditPolicyModal = function (policyId = '', presetFeatureCode = '') {
        initDom();
        const db = AiAdminDB.getState();
        editingId = policyId || '';
        const existing = editingId ? db.policies.find(p => p.id === editingId) : null;
        const presetFeat = presetFeatureCode ? db.features.find(f => f.featureCode === presetFeatureCode) : null;

        document.getElementById('pol-modal-title').textContent = existing ? `编辑管控策略：${existing.name}` : '新建 AI 配额与时间管控策略';

        const modCode = existing ? (existing.moduleCode || 'dse') : (presetFeat ? presetFeat.moduleCode : 'dse');
        const featCode = existing ? existing.featureCode : (presetFeat ? presetFeat.featureCode : '');
        fillDropdowns(modCode, featCode);

        document.getElementById('pol-name').value = existing ? existing.name : (presetFeat ? `${presetFeat.fullName} · 每日限额规则` : '');
        document.getElementById('pol-scope').value = existing ? existing.scopeType : 'feature';
        document.getElementById('pol-plan').value = existing ? existing.planCode : 'dse_std';
        document.getElementById('pol-cycle').value = existing ? existing.cycleType : 'daily';
        document.getElementById('pol-time-start').value = existing ? existing.timeStart : '07:00';
        document.getElementById('pol-time-end').value = existing ? existing.timeEnd : '23:00';
        document.getElementById('pol-eff-from').value = existing ? (existing.effectiveFrom || '2026-09-01') : '2026-11-27';
        document.getElementById('pol-eff-to').value = existing ? (existing.effectiveTo || '2027-08-31') : '2027-08-31';

        const allowedDays = existing && Array.isArray(existing.allowedDays) ? existing.allowedDays : [1, 2, 3, 4, 5, 6, 7];
        document.querySelectorAll('.pol-weekday').forEach(cb => {
            cb.checked = allowedDays.includes(parseInt(cb.value, 10));
        });

        document.getElementById('pol-max-calls').value = existing && existing.maxCalls ? existing.maxCalls : (existing ? '' : 10);
        document.getElementById('pol-max-tokens').value = existing && existing.maxTokens ? existing.maxTokens : (existing ? '' : 80000);
        document.getElementById('pol-max-dur').value = existing && existing.maxDurationMin ? existing.maxDurationMin : '';
        document.getElementById('pol-rpm').value = existing ? (existing.rpmLimit || 8) : 8;
        document.getElementById('pol-turns').value = existing ? (existing.maxContextTurns || 10) : 10;
        document.getElementById('pol-out-tokens').value = existing ? (existing.maxOutputTokens || 4096) : 4096;
        document.getElementById('pol-action').value = existing && existing.exceedAction === 'warn' ? 'warn' : 'block';
        document.getElementById('pol-priority').value = existing ? (existing.priority || 80) : 80;
        document.getElementById('pol-remark').value = existing ? (existing.remark || '') : '';
        document.getElementById('pol-enabled').checked = existing ? !!existing.enabled : true;

        syncPolicyScopeFields();
        document.getElementById('edit-policy-modal').classList.remove('hidden');
    };

    window.closeEditPolicyModal = function () {
        const el = document.getElementById('edit-policy-modal');
        if (el) el.classList.add('hidden');
        editingId = '';
    };

    window.saveEditPolicyModal = function () {
        const name = document.getElementById('pol-name').value.trim();
        if (!name) {
            showToast('请输入策略名称', 'error');
            return;
        }
        const scopeType = document.getElementById('pol-scope').value;
        const moduleCode = scopeType === 'global' ? '' : document.getElementById('pol-module').value;
        const featureCode = scopeType === 'feature' ? document.getElementById('pol-feature').value : '';
        if (scopeType === 'feature' && !featureCode) {
            showToast('该模块下暂无可用 AI 功能，请先在功能目录中新增功能', 'warning');
            return;
        }
        const allowedDays = Array.from(document.querySelectorAll('.pol-weekday:checked')).map(cb => parseInt(cb.value, 10));
        if (!allowedDays.length) {
            showToast('请至少勾选 1 天允许使用星期', 'error');
            return;
        }

        const parseOptionalInt = (id) => {
            const v = document.getElementById(id).value.trim();
            return v === '' ? null : Math.max(1, parseInt(v, 10) || 1);
        };

        const payload = {
            id: editingId || undefined,
            name,
            scopeType,
            moduleCode,
            featureCode,
            planCode: document.getElementById('pol-plan').value,
            cycleType: document.getElementById('pol-cycle').value,
            allowedDays,
            timeStart: document.getElementById('pol-time-start').value || '00:00',
            timeEnd: document.getElementById('pol-time-end').value || '23:59',
            effectiveFrom: document.getElementById('pol-eff-from').value,
            effectiveTo: document.getElementById('pol-eff-to').value,
            maxCalls: parseOptionalInt('pol-max-calls'),
            maxTokens: parseOptionalInt('pol-max-tokens'),
            maxDurationMin: parseOptionalInt('pol-max-dur'),
            rpmLimit: Math.max(1, parseInt(document.getElementById('pol-rpm').value, 10) || 8),
            maxContextTurns: Math.max(1, parseInt(document.getElementById('pol-turns').value, 10) || 10),
            maxOutputTokens: Math.max(256, parseInt(document.getElementById('pol-out-tokens').value, 10) || 4096),
            exceedAction: document.getElementById('pol-action').value,
            priority: Math.max(1, Math.min(100, parseInt(document.getElementById('pol-priority').value, 10) || 80)),
            remark: document.getElementById('pol-remark').value.trim(),
            enabled: document.getElementById('pol-enabled').checked
        };

        AiAdminDB.upsertPolicy(payload);
        closeEditPolicyModal();
        showToast(`管控策略【${name}】已保存生效`, 'success');
    };
})();
