/**
 * 独立弹窗组件：编辑宠物成长形态配置 (管理后台/宠物管理/形象管理/弹窗/编辑成长形态弹窗.js)
 * 支持配置成长阶段名称与触发长大等级
 */
(function () {
    let editingGrowthId = null;

    function initDom() {
        if (document.getElementById('edit-growth-modal')) return;
        const html = `
        <div id="edit-growth-modal" class="hidden fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4" onclick="if(event.target===this) closeEditGrowthModal()">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-xl overflow-hidden border border-gray-200 text-xs">
                <div class="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between bg-slate-50">
                    <h3 id="edit-growth-modal-title" class="font-bold text-gray-900 text-sm">编辑宠物成长形态</h3>
                    <button onclick="closeEditGrowthModal()" class="w-7 h-7 rounded-lg hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors">✕</button>
                </div>

                <div class="p-5 max-h-[78vh] overflow-y-auto">
                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-5 items-stretch">
                        <div class="sm:col-span-5 flex flex-col">
                            <label class="block font-semibold text-gray-700 mb-1.5">客户端内置形象（只读）</label>
                            <div class="flex-1 flex flex-col items-center justify-center gap-2 p-3 border border-gray-200 rounded-xl bg-gradient-to-b from-amber-50/50 to-slate-50">
                                <div class="w-28 h-32 rounded-lg bg-white border border-gray-200/80 flex items-center justify-center overflow-hidden p-1.5 shadow-2xs">
                                    <img id="edit-growth-sprite-preview" src="" alt="成长形态立绘" class="w-full h-full object-contain">
                                </div>
                                <span id="edit-growth-anim-key" class="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[10px] border border-slate-200">-</span>
                            </div>
                        </div>

                        <div class="sm:col-span-7 flex flex-col justify-center space-y-4">
                            <div>
                                <label class="block font-semibold text-gray-700 mb-1">成长阶段名称</label>
                                <input id="edit-growth-name" type="text" maxlength="12" placeholder="如：元气成长期" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20">
                            </div>

                            <div>
                                <label class="block font-semibold text-gray-700 mb-1">触发长大等级</label>
                                <div class="flex items-center gap-2">
                                    <span class="text-gray-500 font-bold">Lv.</span>
                                    <input id="edit-growth-start-level" type="number" min="1" max="50" class="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono font-bold text-gray-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 disabled:bg-gray-100 disabled:text-gray-500">
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="px-5 py-3 border-t border-gray-100 bg-gray-50 flex justify-end gap-2">
                    <button onclick="closeEditGrowthModal()" class="px-4 py-1.5 rounded-md border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-medium transition-colors">取消</button>
                    <button onclick="saveEditGrowthModal()" class="px-4 py-1.5 rounded-md bg-primary hover:bg-primaryHover text-white font-semibold transition-colors">确认保存</button>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', html);
    }

    window.openEditGrowthModal = function (stageId) {
        initDom();
        const stages = PetAdminDB.getGrowthStages();
        const idx = stages.findIndex(g => g.id === stageId);
        if (idx < 0) return;
        const stage = stages[idx];
        const maxLv = PetAdminDB.getMaxLevel();
        editingGrowthId = stageId;

        document.getElementById('edit-growth-modal-title').textContent = `编辑宠物成长形态：第 ${stage.stageNo} 阶段 · ${stage.name}`;
        document.getElementById('edit-growth-sprite-preview').src = PetAdminDB.resolveAssetUrl(stage.spriteUrl);
        document.getElementById('edit-growth-anim-key').textContent = `APP Key: ${stage.animKey}`;
        document.getElementById('edit-growth-name').value = stage.name;

        const lvInput = document.getElementById('edit-growth-start-level');
        lvInput.value = stage.startLevel;
        if (idx === 0) {
            lvInput.disabled = true;
        } else {
            const minAllowed = stages[idx - 1].startLevel + 1;
            const maxAllowed = idx < stages.length - 1 ? stages[idx + 1].startLevel - 1 : maxLv;
            lvInput.disabled = false;
            lvInput.min = minAllowed;
            lvInput.max = maxAllowed;
        }

        document.getElementById('edit-growth-modal').classList.remove('hidden');
    };

    window.closeEditGrowthModal = function () {
        const modal = document.getElementById('edit-growth-modal');
        if (modal) modal.classList.add('hidden');
        editingGrowthId = null;
    };

    window.saveEditGrowthModal = function () {
        if (!editingGrowthId) return;
        const res = PetAdminDB.updateGrowthStage(editingGrowthId, {
            name: document.getElementById('edit-growth-name').value,
            startLevel: document.getElementById('edit-growth-start-level').value
        });
        if (!res.ok) {
            showToast(res.message, 'error');
            return;
        }
        closeEditGrowthModal();
        showToast(`已保存【${res.stage.name}】配置（Lv.${res.stage.startLevel} 起生效），平板端已实时同步`, 'success');
    };
})();
