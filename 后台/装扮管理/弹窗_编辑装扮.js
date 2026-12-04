/**
 * 独立弹窗组件：编辑内置装扮映射配置 (弹窗_编辑装扮.js)
 */
(function () {
    let editingOutfitId = null;

    function initDom() {
        if (document.getElementById('edit-outfit-modal')) return;
        const html = `
        <div id="edit-outfit-modal" class="hidden fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4" onclick="if(event.target===this) closeEditOutfitModal()">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-xl overflow-hidden border border-gray-200 text-xs">
                <div class="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between bg-slate-50">
                    <h3 id="outfit-modal-title" class="font-bold text-gray-900 text-sm">编辑装扮映射配置</h3>
                    <button onclick="closeEditOutfitModal()" class="w-7 h-7 rounded-lg hover:bg-gray-200 text-gray-500 flex items-center justify-center">✕</button>
                </div>
                <div class="p-5 space-y-4">
                    <div class="grid grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
                        <div>
                            <div class="text-[11px] text-gray-500 mb-0.5">APP 动画资源 Key（客户端写死·只读）</div>
                            <div id="of-anim-key" class="font-mono font-semibold text-slate-800">-</div>
                        </div>
                        <div>
                            <div class="text-[11px] text-gray-500 mb-0.5">系统装扮 ID（内部映射标识）</div>
                            <div id="of-internal-id" class="font-mono text-slate-600">-</div>
                        </div>
                    </div>
                    <div class="grid grid-cols-3 gap-3">
                        <div class="col-span-2">
                            <label class="block font-semibold text-gray-700 mb-1.5">装扮名称 <span class="text-red-500">*</span></label>
                            <input id="of-name" type="text" maxlength="20" placeholder="请输入装扮名称" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-primary">
                        </div>
                        <div>
                            <label id="of-level-label" class="block font-semibold text-gray-700 mb-1.5">解锁等级（只读）</label>
                            <input id="of-level" type="text" readonly disabled class="w-full px-3 py-2 border border-gray-200 rounded-lg font-bold bg-gray-100 text-gray-600 cursor-not-allowed focus:outline-none">
                        </div>
                    </div>
                    <!-- 装扮预览（只读） -->
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1.5">装扮套装图（只读预览）</label>
                            <div class="flex items-center gap-3 p-2.5 border border-gray-200 rounded-lg bg-slate-50/70">
                                <div class="w-14 h-14 rounded-lg border border-gray-200 bg-white shrink-0 flex items-center justify-center overflow-hidden p-1">
                                    <img id="of-thumb-preview" src="" alt="装扮预览" class="w-full h-full object-contain">
                                </div>
                                <div class="flex-1 min-w-0">
                                    <div id="of-preview-label" class="text-[11px] font-medium text-gray-700 truncate">-</div>
                                    <span class="inline-block mt-1 px-1.5 py-0.5 rounded bg-gray-100 text-[10px] text-gray-500">客户端内置 · 只读</span>
                                </div>
                            </div>
                        </div>
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1.5">主角萌兔（只读参考）</label>
                            <div class="flex items-center gap-3 p-2.5 border border-gray-200 rounded-lg bg-gradient-to-b from-amber-50/40 to-slate-50/70">
                                <div class="w-14 h-14 rounded-lg border border-gray-200 bg-white shrink-0 flex items-center justify-center overflow-hidden p-0.5">
                                    <img id="of-bunny-preview" src="" alt="萌兔预览" class="w-full h-full object-contain">
                                </div>
                                <div class="flex-1 min-w-0">
                                    <div class="text-[11px] font-medium text-gray-700 truncate">整套外观替换</div>
                                    <span class="inline-block mt-1 px-1.5 py-0.5 rounded bg-gray-100 text-[10px] text-gray-500">客户端动画渲染</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="px-5 py-3 border-t border-gray-100 bg-gray-50 flex justify-end gap-2">
                    <button onclick="closeEditOutfitModal()" class="px-4 py-1.5 rounded-md border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-medium">取消</button>
                    <button onclick="saveEditOutfitModal()" class="px-4 py-1.5 rounded-md bg-primary hover:bg-primaryHover text-white font-semibold">确认保存</button>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', html);
    }

    window.openEditOutfitModal = function (id) {
        initDom();
        const existing = id ? PetAdminDB.getState().outfits.find(o => o.id === id) : null;
        if (!existing) {
            showToast('仅支持编辑 APP 已内置的装扮配置', 'warning');
            return;
        }
        editingOutfitId = existing.id;

        document.getElementById('outfit-modal-title').textContent = `编辑装扮映射：${existing.name}`;
        document.getElementById('of-anim-key').textContent = existing.animKey || `anim_${existing.id}`;
        document.getElementById('of-internal-id').textContent = existing.id;
        document.getElementById('of-name').value = existing.name;

        const thumbPath = PetAdminDB.normalizeResourcePath(existing.thumbUrl || '资源/装扮/装扮_默认形象.jpg');
        document.getElementById('of-thumb-preview').src = PetAdminDB.resolveAssetUrl(thumbPath);
        document.getElementById('of-preview-label').textContent = thumbPath.split('/').pop() || existing.name;
        document.getElementById('of-bunny-preview').src = PetAdminDB.resolveAssetUrl('资源/萌兔/萌兔主形象.png');

        document.getElementById('of-level-label').textContent = '解锁等级（只读）';
        const lvEl = document.getElementById('of-level');
        lvEl.value = `Lv.${existing.unlockLevel}`;
        document.getElementById('edit-outfit-modal').classList.remove('hidden');
    };

    window.closeEditOutfitModal = function () {
        const modal = document.getElementById('edit-outfit-modal');
        if (modal) modal.classList.add('hidden');
        editingOutfitId = null;
    };

    window.saveEditOutfitModal = function () {
        if (!editingOutfitId) return;
        const name = document.getElementById('of-name').value.trim();
        if (!name) {
            showToast('请填写装扮名称', 'error');
            return;
        }
        const db = PetAdminDB.getState();
        const existing = db.outfits.find(o => o.id === editingOutfitId);
        if (!existing) return;
        Object.assign(existing, {
            name,
            unlockType: 'level',
            pointPrice: 0,
            updatedAt: PetAdminDB.formatNow().slice(0, 16)
        });
        showToast(`装扮【${name}】映射配置已更新`, 'success');
        PetAdminDB.save();
        closeEditOutfitModal();
    };
})();
