/**
 * 独立弹窗组件：场景实景大图预览 (弹窗_场景预览.js)
 */
(function () {
    function initDom() {
        if (document.getElementById('scene-preview-modal')) return;
        const html = `
        <div id="scene-preview-modal" class="hidden fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4" onclick="if(event.target===this) closeScenePreviewModal()">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-3xl overflow-hidden border border-gray-200 text-xs">
                <div class="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between bg-slate-50">
                    <h3 id="scene-preview-title" class="font-bold text-gray-900 text-sm">场景预览</h3>
                    <button onclick="closeScenePreviewModal()" class="w-7 h-7 rounded-lg hover:bg-gray-200 text-gray-500 flex items-center justify-center">✕</button>
                </div>
                <div class="p-5 space-y-3">
                    <div class="relative rounded-xl overflow-hidden border border-gray-200 bg-slate-900">
                        <img id="scene-preview-bg" src="" class="w-full max-h-[420px] object-cover" alt="场景大图">
                        <img id="scene-preview-bunny" src="" class="h-44 object-contain absolute bottom-2 left-1/2 -translate-x-1/2 drop-shadow-2xl pointer-events-none" alt="萌兔预览">
                        <div id="scene-preview-badge" class="absolute top-3 left-3 px-3 py-1 rounded-full bg-black/60 text-white text-xs font-bold"></div>
                    </div>
                    <div id="scene-preview-quote" class="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900"></div>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', html);
    }

    window.openScenePreviewModal = function (id) {
        initDom();
        const sc = PetAdminDB.getState().scenes.find(s => s.id === id);
        if (!sc) return;
        document.getElementById('scene-preview-title').textContent = `场景实景预览：${sc.name} (Lv.${sc.unlockLevel} 解锁)`;
        document.getElementById('scene-preview-bg').src = PetAdminDB.resolveAssetUrl(sc.bgUrl);
        document.getElementById('scene-preview-bunny').src = PetAdminDB.resolveAssetUrl('资源/萌兔/萌兔主形象.png');
        document.getElementById('scene-preview-badge').textContent = `平板端效果模拟 · ${sc.name}`;
        document.getElementById('scene-preview-quote').innerHTML = `<b>萌兔切换台词：</b>“${escapeHtml(sc.quote)}”`;
        document.getElementById('scene-preview-modal').classList.remove('hidden');
    };

    window.closeScenePreviewModal = function () {
        const modal = document.getElementById('scene-preview-modal');
        if (modal) modal.classList.add('hidden');
    };
})();
