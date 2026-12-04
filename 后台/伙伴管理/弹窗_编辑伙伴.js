/**
 * 独立弹窗组件：编辑内置地面陪伴伙伴映射配置 (弹窗_编辑伙伴.js)
 * 立绘图片与缩略图为客户端内置资源只读预览
 */
(function () {
    let editingPartnerId = null;

    function initDom() {
        if (document.getElementById('edit-partner-modal')) return;
        const html = `
        <div id="edit-partner-modal" class="hidden fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4" onclick="if(event.target===this) closeEditPartnerModal()">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-xl overflow-hidden border border-gray-200 text-xs">
                <div class="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between bg-slate-50">
                    <h3 id="partner-modal-title" class="font-bold text-gray-900 text-sm">编辑伙伴映射配置</h3>
                    <button onclick="closeEditPartnerModal()" class="w-7 h-7 rounded-lg hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors">✕</button>
                </div>

                <div class="p-5 space-y-4">
                    <div class="grid grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
                        <div>
                            <div class="text-[11px] text-gray-500 mb-0.5">APP 伙伴资源 Key（客户端写死·只读）</div>
                            <div id="pt-app-key" class="font-mono font-semibold text-slate-800">-</div>
                        </div>
                        <div>
                            <div class="text-[11px] text-gray-500 mb-0.5">系统伙伴 ID（内部映射标识）</div>
                            <div id="pt-internal-id" class="font-mono text-slate-600">-</div>
                        </div>
                    </div>

                    <div class="grid grid-cols-3 gap-3">
                        <div class="col-span-2">
                            <label class="block font-semibold text-gray-700 mb-1.5">伙伴名称 <span class="text-red-500">*</span></label>
                            <input id="pt-name" type="text" placeholder="请输入伙伴名称" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20">
                        </div>
                        <div>
                            <label id="pt-level-label" class="block font-semibold text-gray-700 mb-1.5">解锁等级 (1~15)</label>
                            <input id="pt-level" type="number" min="1" max="50" class="w-full px-3 py-2 border border-gray-300 rounded-lg font-bold focus:outline-none focus:border-primary">
                        </div>
                    </div>

                    <!-- 立绘图片 & 缩略图（只读预览） -->
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1.5">立绘图片（只读预览）</label>
                            <div class="flex items-center gap-3 p-2.5 border border-gray-200 rounded-lg bg-slate-50/70">
                                <div class="w-12 h-12 rounded-lg bg-white border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center p-1">
                                    <img id="pt-sprite-preview" src="" alt="立绘预览" class="w-full h-full object-contain">
                                </div>
                                <div class="flex-1 min-w-0">
                                    <div id="pt-sprite-name" class="text-[11px] font-medium text-gray-700 truncate">-</div>
                                    <span class="inline-block mt-1 px-1.5 py-0.5 rounded bg-gray-100 text-[10px] text-gray-500">客户端内置 · 只读</span>
                                </div>
                            </div>
                        </div>

                        <div>
                            <label class="block font-semibold text-gray-700 mb-1.5">缩略图（只读预览）</label>
                            <div class="flex items-center gap-3 p-2.5 border border-gray-200 rounded-lg bg-slate-50/70">
                                <div class="w-12 h-12 rounded-lg bg-white border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center p-1">
                                    <img id="pt-thumb-preview" src="" alt="缩略图预览" class="w-full h-full object-contain">
                                </div>
                                <div class="flex-1 min-w-0">
                                    <div id="pt-thumb-name" class="text-[11px] font-medium text-gray-700 truncate">-</div>
                                    <span class="inline-block mt-1 px-1.5 py-0.5 rounded bg-gray-100 text-[10px] text-gray-500">客户端内置 · 只读</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="px-5 py-3 border-t border-gray-100 bg-gray-50 flex justify-end gap-2">
                    <button onclick="closeEditPartnerModal()" class="px-4 py-1.5 rounded-md border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-medium transition-colors">取消</button>
                    <button onclick="saveEditPartnerModal()" class="px-4 py-1.5 rounded-md bg-primary hover:bg-primaryHover text-white font-semibold transition-colors">确认保存</button>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', html);
    }

    function setPartnerReadonlyPreview(kind, url) {
        const isSprite = kind === 'sprite';
        const normUrl = PetAdminDB.normalizeResourcePath(url);
        const imgEl = document.getElementById(isSprite ? 'pt-sprite-preview' : 'pt-thumb-preview');
        const nameEl = document.getElementById(isSprite ? 'pt-sprite-name' : 'pt-thumb-name');
        if (imgEl) {
            imgEl.src = normUrl ? PetAdminDB.resolveAssetUrl(normUrl) : '';
            imgEl.classList.toggle('hidden', !normUrl);
        }
        if (nameEl) {
            nameEl.textContent = normUrl ? (normUrl.split('/').pop() || '内置资源') : '无预览图';
        }
    }

    window.openEditPartnerModal = function (id) {
        initDom();
        const db = PetAdminDB.getState();
        const existing = id ? db.partners.find(p => p.id === id) : null;
        if (!existing) {
            showToast('仅支持配置 APP 已内置的伙伴映射', 'warning');
            return;
        }
        editingPartnerId = existing.id;

        document.getElementById('partner-modal-title').textContent = `编辑伙伴映射：${existing.name}`;
        document.getElementById('pt-app-key').textContent = existing.partnerKey || `partner_${existing.id}`;
        document.getElementById('pt-internal-id').textContent = existing.id;
        document.getElementById('pt-name').value = existing.name;
        const maxLv = PetAdminDB.getMaxLevel();
        document.getElementById('pt-level-label').textContent = `解锁等级 (1~${maxLv})`;
        const lvEl = document.getElementById('pt-level');
        lvEl.max = maxLv;
        lvEl.value = Math.min(maxLv, existing.unlockLevel);
        lvEl.disabled = !!existing.isDefault;
        lvEl.classList.toggle('bg-gray-100', !!existing.isDefault);

        setPartnerReadonlyPreview('sprite', existing.spriteUrl);
        setPartnerReadonlyPreview('thumb', existing.thumbUrl);
        document.getElementById('edit-partner-modal').classList.remove('hidden');
    };

    window.closeEditPartnerModal = function () {
        const modal = document.getElementById('edit-partner-modal');
        if (modal) modal.classList.add('hidden');
        editingPartnerId = null;
    };

    window.saveEditPartnerModal = function () {
        if (!editingPartnerId) return;
        const name = document.getElementById('pt-name').value.trim();
        if (!name) {
            showToast('请填写伙伴名称', 'error');
            return;
        }
        const maxLv = PetAdminDB.getMaxLevel();
        const db = PetAdminDB.getState();
        const existing = db.partners.find(x => x.id === editingPartnerId);
        if (!existing) return;
        const lv = Math.max(1, Math.min(maxLv, parseInt(document.getElementById('pt-level').value, 10) || 1));
        if (existing.isDefault && lv !== 1) {
            showToast('初始默认伙伴解锁等级必须为 Lv.1', 'error');
            return;
        }
        Object.assign(existing, {
            name,
            unlockLevel: existing.isDefault ? 1 : lv
        });
        showToast(`伙伴【${name}】映射配置已更新`, 'success');
        PetAdminDB.save();
        closeEditPartnerModal();
    };
})();
