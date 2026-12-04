/**
 * 独立弹窗组件：配置胡萝卜获取渠道 (弹窗_配置获取渠道.js)
 */
(function () {
    let editingChannelId = null;

    function initDom() {
        if (document.getElementById('edit-channel-modal')) return;
        const html = `
        <div id="edit-channel-modal" class="hidden fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4" onclick="if(event.target===this) closeEditChannelModal()">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden border border-gray-200 text-xs">
                <div class="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between bg-slate-50">
                    <h3 id="ch-modal-title" class="font-bold text-gray-900 text-sm">配置获取渠道</h3>
                    <button onclick="closeEditChannelModal()" class="w-7 h-7 rounded-lg hover:bg-gray-200 text-gray-500 flex items-center justify-center">✕</button>
                </div>
                <div class="p-5 space-y-3">
                    <div id="ch-undev-warn" class="hidden p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                        <b>未开发拦截：</b>该业务模块尚未完成研发对接，此处仅允许预配置参数，<b>不可开启上线发奖</b>。
                    </div>
                    <div class="space-y-3">
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">渠道名称</label>
                            <input id="ch-name" type="text" class="w-full px-3 py-2 border border-gray-300 rounded-md">
                        </div>
                        <div class="grid grid-cols-2 gap-3">
                            <div>
                                <label class="block font-semibold text-gray-700 mb-1">单次奖励胡萝卜</label>
                                <input id="ch-reward" type="number" min="1" max="10" class="w-full px-3 py-2 border border-gray-300 rounded-md font-bold">
                            </div>
                            <div>
                                <label class="block font-semibold text-gray-700 mb-1">每日获取上限 (根/天)</label>
                                <input id="ch-daily-cap" type="number" min="1" max="9999" class="w-full px-3 py-2 border border-gray-300 rounded-md font-bold">
                            </div>
                        </div>
                    </div>
                </div>
                <div class="px-5 py-3 border-t border-gray-100 bg-gray-50 flex justify-end gap-2">
                    <button onclick="closeEditChannelModal()" class="px-4 py-1.5 rounded-md border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-medium">取消</button>
                    <button onclick="saveEditChannelModal()" class="px-4 py-1.5 rounded-md bg-primary hover:bg-primaryHover text-white font-semibold">确认保存</button>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', html);
    }

    window.openEditChannelModal = function (id) {
        initDom();
        const ch = PetAdminDB.getState().carrotConfig.channels.find(c => c.id === id);
        if (!ch) return;
        if (ch.devStatus !== 'developed') {
            showToast(`【${ch.name}】尚未开发完成，暂不可配置规则`, 'warning');
            return;
        }
        editingChannelId = id;
        const isDev = ch.devStatus === 'developed';
        document.getElementById('ch-modal-title').textContent = `配置获取渠道：${ch.name}`;
        document.getElementById('ch-undev-warn').classList.toggle('hidden', isDev);
        document.getElementById('ch-name').value = ch.name;
        document.getElementById('ch-reward').value = ch.rewardPerUnit;
        document.getElementById('ch-daily-cap').value = ch.dailyCap || 500;
        document.getElementById('edit-channel-modal').classList.remove('hidden');
    };

    window.closeEditChannelModal = function () {
        const modal = document.getElementById('edit-channel-modal');
        if (modal) modal.classList.add('hidden');
        editingChannelId = null;
    };

    window.saveEditChannelModal = function () {
        const ch = PetAdminDB.getState().carrotConfig.channels.find(c => c.id === editingChannelId);
        if (!ch) return;
        ch.name = document.getElementById('ch-name').value.trim() || ch.name;
        ch.rewardPerUnit = Math.max(1, parseInt(document.getElementById('ch-reward').value, 10) || 1);
        ch.dailyCap = Math.max(1, parseInt(document.getElementById('ch-daily-cap').value, 10) || 500);
        PetAdminDB.save();
        closeEditChannelModal();
        showToast(`渠道【${ch.name}】规则已保存`, 'success');
    };
})();
