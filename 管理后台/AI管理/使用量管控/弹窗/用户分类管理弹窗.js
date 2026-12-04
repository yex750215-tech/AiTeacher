/**
 * 独立弹窗组件：新建 / 编辑用户分类与归属学员管理 (AI老师/后台/使用量管控/弹窗_用户分类管理.js)
 */
(function () {
    'use strict';

    let editingGroupCode = '';

    const BADGE_STYLE_OPTIONS = [
        { label: '科技蓝', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
        { label: '尊享琥珀', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
        { label: '校园翠绿', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
        { label: '特训绛紫', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
        { label: '警戒玫红', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
        { label: '基础中性灰', cls: 'bg-gray-100 text-gray-700 border-gray-300' }
    ];

    function initDom() {
        if (document.getElementById('user-group-modal')) return;
        const html = `
        <div id="user-group-modal" class="hidden fixed inset-0 z-[105] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4" onclick="if(event.target===this) closeUserGroupModal()">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col border border-gray-200 text-xs overflow-hidden">
                <div class="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between bg-slate-50 shrink-0">
                    <h3 id="ugm-title" class="font-bold text-gray-900 text-sm">新建用户分类</h3>
                    <button type="button" onclick="closeUserGroupModal()" class="w-7 h-7 rounded-lg hover:bg-gray-200 text-gray-500 flex items-center justify-center">✕</button>
                </div>

                <div class="p-5 overflow-y-auto space-y-4">
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">分类名称 <span class="text-primary">*</span></label>
                            <input id="ugm-name" type="text" placeholder="例如：DSE 寒假冲刺营" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-primary">
                        </div>
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">分类编码 <span class="text-primary">*</span></label>
                            <input id="ugm-code" type="text" placeholder="例如：dse_winter_camp" class="w-full px-3 py-2 border border-gray-300 rounded-md font-mono focus:outline-none focus:border-primary">
                        </div>
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">分类性质</label>
                            <select id="ugm-type" class="w-full px-3 py-2 border border-gray-300 rounded-md bg-white">
                                <option value="tier">主套餐等级（建议每名学员单选主等级）</option>
                                <option value="tag">运营标签组（可叠加在主等级上）</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">标签样式</label>
                            <select id="ugm-cls" class="w-full px-3 py-2 border border-gray-300 rounded-md bg-white">
                                ${BADGE_STYLE_OPTIONS.map(o => `<option value="${o.cls}">${o.label}</option>`).join('')}
                            </select>
                        </div>
                        <div class="sm:col-span-2">
                            <label class="block font-semibold text-gray-700 mb-1">分类说明</label>
                            <input id="ugm-desc" type="text" placeholder="说明该用户分类的圈选条件与适用业务场景" class="w-full px-3 py-2 border border-gray-300 rounded-md">
                        </div>
                    </div>

                    <div class="p-3.5 rounded-lg bg-slate-50 border border-gray-200/80 space-y-2.5">
                        <div class="flex items-center justify-between">
                            <span class="font-bold text-gray-800">勾选归属该分类的学员（支持一人归属多个分类）</span>
                            <span id="ugm-selected-count" class="text-[11px] font-mono text-primary font-semibold">已选 0 人</span>
                        </div>
                        <div id="ugm-user-list" class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1"></div>
                        <div class="text-[11px] text-gray-500">
                            提示：若一名学员同时归属多个分类并命中多条同级策略，系统将按全局设置的「从严优先 / 从宽优先」自动合并裁决。
                        </div>
                    </div>
                </div>

                <div class="px-5 py-3 border-t border-gray-100 bg-gray-50 flex justify-end gap-2 shrink-0">
                    <button type="button" onclick="closeUserGroupModal()" class="px-4 py-1.5 rounded-md border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-medium">取消</button>
                    <button type="button" onclick="saveUserGroupModal()" class="px-4 py-1.5 rounded-md bg-primary hover:bg-primaryHover text-white font-semibold">保存分类与成员</button>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', html);
    }

    function updateSelectedCount() {
        const cnt = document.querySelectorAll('.ugm-user-cb:checked').length;
        const el = document.getElementById('ugm-selected-count');
        if (el) el.textContent = `已选 ${cnt} 人`;
    }

    window.openUserGroupModal = function (groupCode = '') {
        initDom();
        const db = AiAdminDB.getState();
        editingGroupCode = groupCode || '';
        const existing = editingGroupCode ? AiAdminDB.getGroupMeta(editingGroupCode) : null;

        document.getElementById('ugm-title').textContent = existing ? `编辑用户分类：${existing.name}` : '新建用户分类（并配置成员）';
        document.getElementById('ugm-name').value = existing ? existing.name : '';
        const codeInput = document.getElementById('ugm-code');
        codeInput.value = existing ? existing.code : '';
        codeInput.disabled = !!existing;
        codeInput.classList.toggle('bg-gray-100', !!existing);
        codeInput.classList.toggle('text-gray-500', !!existing);

        document.getElementById('ugm-type').value = existing ? (existing.tagType || 'tag') : 'tag';
        document.getElementById('ugm-cls').value = existing && BADGE_STYLE_OPTIONS.some(o => o.cls === existing.cls)
            ? existing.cls
            : BADGE_STYLE_OPTIONS[0].cls;
        document.getElementById('ugm-desc').value = existing ? (existing.desc || '') : '';

        const userListEl = document.getElementById('ugm-user-list');
        userListEl.innerHTML = db.users.map(u => {
            const groups = Array.isArray(u.groupCodes) && u.groupCodes.length ? u.groupCodes : [u.planCode];
            const checked = existing ? groups.includes(existing.code) : false;
            return `
                <label class="flex items-center justify-between gap-2 px-2.5 py-2 rounded-md border border-gray-200 bg-white hover:border-primary/50 cursor-pointer">
                    <div class="flex items-center gap-2 min-w-0">
                        <input type="checkbox" class="ugm-user-cb accent-primary" value="${u.userId}" ${checked ? 'checked' : ''} onchange="window._updateUgmCount && window._updateUgmCount()">
                        <div class="truncate">
                            <span class="font-semibold text-gray-800">${escapeHtml(u.userName)}</span>
                            <span class="font-mono text-[10px] text-gray-400 ml-1">${u.userId}</span>
                        </div>
                    </div>
                    <span class="text-[10px] text-gray-400 shrink-0">${groups.length} 类</span>
                </label>
            `;
        }).join('');

        window._updateUgmCount = updateSelectedCount;
        updateSelectedCount();
        document.getElementById('user-group-modal').classList.remove('hidden');
    };

    window.closeUserGroupModal = function () {
        const el = document.getElementById('user-group-modal');
        if (el) el.classList.add('hidden');
        editingGroupCode = '';
    };

    window.saveUserGroupModal = function () {
        const name = document.getElementById('ugm-name').value.trim();
        const code = (editingGroupCode || document.getElementById('ugm-code').value).trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
        if (!name) {
            showToast('请输入分类名称', 'error');
            return;
        }
        if (!code) {
            showToast('请输入合法的分类编码（英文/数字/下划线）', 'error');
            return;
        }
        const selectedUserIds = Array.from(document.querySelectorAll('.ugm-user-cb:checked')).map(cb => cb.value);

        const res = AiAdminDB.upsertUserGroup({
            code,
            name,
            tagType: document.getElementById('ugm-type').value,
            cls: document.getElementById('ugm-cls').value,
            desc: document.getElementById('ugm-desc').value.trim()
        });
        if (!res.ok) {
            showToast(res.message || '保存失败', 'error');
            return;
        }
        AiAdminDB.assignUsersToGroup(code, selectedUserIds);
        closeUserGroupModal();
        showToast(`用户分类【${name}】已保存，归属学员 ${selectedUserIds.length} 人`, 'success');
    };
})();
