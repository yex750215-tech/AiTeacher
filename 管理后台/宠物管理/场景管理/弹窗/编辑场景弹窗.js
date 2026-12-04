/**
 * 独立弹窗组件：编辑内置场景映射配置 (弹窗_编辑场景.js)
 * 背景大图与缩略图为客户端内置资源只读预览
 */
(function () {
    let editingSceneId = null;

    function initDom() {
        if (document.getElementById('edit-scene-modal')) return;
        const html = `
        <div id="edit-scene-modal" class="hidden fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4" onclick="if(event.target===this) closeEditSceneModal()">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-xl overflow-hidden border border-gray-200 text-xs">
                <div class="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between bg-slate-50">
                    <h3 id="scene-modal-title" class="font-bold text-gray-900 text-sm">编辑场景映射配置</h3>
                    <button onclick="closeEditSceneModal()" class="w-7 h-7 rounded-lg hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors">✕</button>
                </div>

                <div class="p-5 space-y-4">
                    <div class="grid grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
                        <div>
                            <div class="text-[11px] text-gray-500 mb-0.5">APP 场景资源 Key（客户端写死·只读）</div>
                            <div id="sc-app-key" class="font-mono font-semibold text-slate-800">-</div>
                        </div>
                        <div>
                            <div class="text-[11px] text-gray-500 mb-0.5">系统场景 ID（内部映射标识）</div>
                            <div id="sc-internal-id" class="font-mono text-slate-600">-</div>
                        </div>
                    </div>
                    <div class="grid grid-cols-3 gap-3">
                        <div class="col-span-2">
                            <label class="block font-semibold text-gray-700 mb-1.5">场景名称 <span class="text-red-500">*</span></label>
                            <input id="sc-name" type="text" placeholder="请输入场景名称" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20">
                        </div>
                        <div>
                            <label id="sc-level-label" class="block font-semibold text-gray-700 mb-1.5">解锁等级 (1~15)</label>
                            <input id="sc-level" type="number" min="1" max="50" class="w-full px-3 py-2 border border-gray-300 rounded-lg font-bold focus:outline-none focus:border-primary">
                        </div>
                    </div>

                    <!-- 背景大图 & 缩略图（只读预览） -->
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1.5">背景大图（只读预览）</label>
                            <div class="flex items-center gap-3 p-2.5 border border-gray-200 rounded-lg bg-slate-50/70">
                                <div class="w-16 h-11 rounded-md bg-white border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center">
                                    <img id="sc-bg-preview" src="" alt="背景大图预览" class="w-full h-full object-cover">
                                </div>
                                <div class="flex-1 min-w-0">
                                    <div id="sc-bg-name" class="text-[11px] font-medium text-gray-700 truncate">-</div>
                                    <span class="inline-block mt-1 px-1.5 py-0.5 rounded bg-gray-100 text-[10px] text-gray-500">客户端内置 · 只读</span>
                                </div>
                            </div>
                        </div>

                        <div>
                            <label class="block font-semibold text-gray-700 mb-1.5">缩略图（只读预览）</label>
                            <div class="flex items-center gap-3 p-2.5 border border-gray-200 rounded-lg bg-slate-50/70">
                                <div class="w-16 h-11 rounded-md bg-white border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center">
                                    <img id="sc-thumb-preview" src="" alt="缩略图预览" class="w-full h-full object-cover">
                                </div>
                                <div class="flex-1 min-w-0">
                                    <div id="sc-thumb-name" class="text-[11px] font-medium text-gray-700 truncate">-</div>
                                    <span class="inline-block mt-1 px-1.5 py-0.5 rounded bg-gray-100 text-[10px] text-gray-500">客户端内置 · 只读</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="px-5 py-3 border-t border-gray-100 bg-gray-50 flex justify-end gap-2">
                    <button onclick="closeEditSceneModal()" class="px-4 py-1.5 rounded-md border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-medium transition-colors">取消</button>
                    <button onclick="saveEditSceneModal()" class="px-4 py-1.5 rounded-md bg-primary hover:bg-primaryHover text-white font-semibold transition-colors">确认保存</button>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', html);
    }

    function setReadonlyPreview(kind, url) {
        const isBg = kind === 'bg';
        const normUrl = PetAdminDB.normalizeResourcePath(url);
        const imgEl = document.getElementById(isBg ? 'sc-bg-preview' : 'sc-thumb-preview');
        const nameEl = document.getElementById(isBg ? 'sc-bg-name' : 'sc-thumb-name');
        if (imgEl) {
            imgEl.src = normUrl ? PetAdminDB.resolveAssetUrl(normUrl) : '';
            imgEl.classList.toggle('hidden', !normUrl);
        }
        if (nameEl) {
            nameEl.textContent = normUrl ? (normUrl.split('/').pop() || '内置资源') : '无预览图';
        }
    }

    window.openEditSceneModal = function (id) {
        initDom();
        const db = PetAdminDB.getState();
        const existing = id ? db.scenes.find(s => s.id === id) : null;
        if (!existing) {
            showToast('仅支持配置 APP 已内置的场景映射', 'warning');
            return;
        }
        editingSceneId = existing.id;

        document.getElementById('scene-modal-title').textContent = `编辑场景映射：${existing.name}`;
        document.getElementById('sc-app-key').textContent = existing.sceneKey || `scene_${existing.id}`;
        document.getElementById('sc-internal-id').textContent = existing.id;
        document.getElementById('sc-name').value = existing.name;
        const maxLv = PetAdminDB.getMaxLevel();
        document.getElementById('sc-level-label').textContent = `解锁等级 (1~${maxLv})`;
        const lvEl = document.getElementById('sc-level');
        lvEl.max = maxLv;
        lvEl.value = Math.min(maxLv, existing.unlockLevel);
        lvEl.disabled = !!existing.isDefault;
        lvEl.classList.toggle('bg-gray-100', !!existing.isDefault);

        setReadonlyPreview('bg', existing.bgUrl);
        setReadonlyPreview('thumb', existing.thumbUrl);
        document.getElementById('edit-scene-modal').classList.remove('hidden');
    };

    window.closeEditSceneModal = function () {
        const modal = document.getElementById('edit-scene-modal');
        if (modal) modal.classList.add('hidden');
        editingSceneId = null;
    };

    window.saveEditSceneModal = function () {
        if (!editingSceneId) return;
        const name = document.getElementById('sc-name').value.trim();
        if (!name) {
            showToast('请填写场景名称', 'error');
            return;
        }
        const db = PetAdminDB.getState();
        const existing = db.scenes.find(s => s.id === editingSceneId);
        if (!existing) return;
        const maxLv = PetAdminDB.getMaxLevel();
        const lv = Math.max(1, Math.min(maxLv, parseInt(document.getElementById('sc-level').value, 10) || 1));
        if (existing.isDefault && lv !== 1) {
            showToast('默认兜底场景解锁等级必须为 Lv.1', 'error');
            return;
        }
        Object.assign(existing, {
            name,
            unlockLevel: existing.isDefault ? 1 : lv
        });
        showToast(`场景【${name}】映射配置已更新`, 'success');
        PetAdminDB.save();
        closeEditSceneModal();
    };
})();
