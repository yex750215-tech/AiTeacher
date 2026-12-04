/**
 * 独立弹窗组件：装扮效果大图预览 (弹窗_装扮预览.js)
 */
(function () {
    function initDom() {
        if (document.getElementById('outfit-preview-modal')) return;
        const html = `
        <div id="outfit-preview-modal" class="hidden fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4" onclick="if(event.target===this) closeOutfitPreviewModal()">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-3xl overflow-hidden border border-gray-200 text-xs">
                <div class="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between bg-slate-50">
                    <h3 id="outfit-preview-title" class="font-bold text-gray-900 text-sm">装扮预览</h3>
                    <button onclick="closeOutfitPreviewModal()" class="w-7 h-7 rounded-lg hover:bg-gray-200 text-gray-500 flex items-center justify-center">✕</button>
                </div>
                <div class="p-5 space-y-3">
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div class="relative rounded-xl border border-gray-200 bg-white p-4 flex items-center justify-center h-[300px]">
                            <img id="outfit-preview-img" src="" class="max-h-[250px] max-w-full object-contain" alt="装扮大图">
                            <div id="outfit-preview-badge" class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/65 text-white text-[11px] font-bold"></div>
                        </div>
                        <div class="relative rounded-xl border border-gray-200 bg-gradient-to-b from-amber-50/50 via-white to-slate-50 p-4 flex items-center justify-center h-[300px]">
                            <img id="outfit-preview-bunny" src="" class="max-h-[250px] max-w-full object-contain drop-shadow-md" alt="萌兔形象参考">
                            <div class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-amber-500/90 text-white text-[11px] font-bold">主角萌兔 · 整套换装参考</div>
                            <div id="outfit-preview-stats" class="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-white/90 border border-gray-200 text-gray-700 text-[11px] font-semibold"></div>
                        </div>
                    </div>
                    <div id="outfit-preview-desc" class="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900"></div>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', html);
    }

    window.openOutfitPreviewModal = function (id) {
        initDom();
        const item = PetAdminDB.getState().outfits.find(o => o.id === id);
        if (!item) return;
        const animKey = item.animKey || `anim_${item.id}`;
        const thumbPath = PetAdminDB.normalizeResourcePath(item.thumbUrl || '资源/装扮/装扮_默认形象.jpg');
        document.getElementById('outfit-preview-title').textContent = `装扮实景预览：${item.name} (${item.isDefault ? '永久默认' : `Lv.${item.unlockLevel} 解锁`})`;
        document.getElementById('outfit-preview-img').src = PetAdminDB.resolveAssetUrl(thumbPath);
        document.getElementById('outfit-preview-bunny').src = PetAdminDB.resolveAssetUrl('资源/萌兔/萌兔主形象.png');
        document.getElementById('outfit-preview-badge').textContent = `平板端效果 · ${item.name}`;
        document.getElementById('outfit-preview-stats').textContent = `当前穿戴：${(item.equippedCount || 0).toLocaleString()} 人`;
        document.getElementById('outfit-preview-desc').innerHTML = `<b>客户端映射说明：</b>APP 动画资源 Key 为 <code>${escapeHtml(animKey)}</code>，学员切换穿戴【${escapeHtml(item.name)}】后将自动替换为对应整套萌兔外观与动作。`;
        document.getElementById('outfit-preview-modal').classList.remove('hidden');
    };

    window.closeOutfitPreviewModal = function () {
        const modal = document.getElementById('outfit-preview-modal');
        if (modal) modal.classList.add('hidden');
    };
})();
