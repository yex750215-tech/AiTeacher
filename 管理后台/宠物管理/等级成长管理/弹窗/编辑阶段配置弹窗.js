/**
 * 独立弹窗组件：编辑等级阶段配置 (弹窗_编辑阶段配置.js)
 * 支持：客户端内置立绘只读预览、可配置亲密度点数、有序卡片式积分编辑器
 */
(function () {
    let editingStageIndex = null;
    let draftCosts = [];

    function initDom() {
        if (document.getElementById('edit-stage-modal')) return;
        const html = `
        <style>
            .pet-no-spinner::-webkit-outer-spin-button,
            .pet-no-spinner::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
            .pet-no-spinner { -moz-appearance: textfield; }
        </style>
        <div id="edit-stage-modal" class="hidden fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4" onclick="if(event.target===this) closeEditStageModal()">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden border border-gray-200 text-xs">
                <div class="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between bg-slate-50">
                    <h3 id="edit-stage-modal-title" class="font-bold text-gray-900 text-sm">编辑阶段配置</h3>
                    <button onclick="closeEditStageModal()" class="w-7 h-7 rounded-lg hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors">✕</button>
                </div>

                <div class="p-5 space-y-4 max-h-[78vh] overflow-y-auto">
                    <!-- 顶部基础信息：左（称号+描述）右（立绘上传卡）高度对齐 -->
                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
                        <div class="sm:col-span-8 flex flex-col justify-between gap-3">
                            <div>
                                <label class="block font-semibold text-gray-700 mb-1.5">阶段称号</label>
                                <input id="edit-stage-title" type="text" placeholder="请输入阶段称号" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all">
                            </div>
                            <div>
                                <label class="block font-semibold text-gray-700 mb-1.5">阶段描述</label>
                                <input id="edit-stage-desc" type="text" placeholder="请输入阶段描述" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all">
                            </div>
                        </div>

                        <div class="sm:col-span-4 flex flex-col">
                            <label class="block font-semibold text-gray-700 mb-1.5">萌兔立绘（只读预览）</label>
                            <div class="flex-1 flex flex-col items-center justify-center gap-2 p-3 border border-gray-200 rounded-lg bg-slate-50/70">
                                <div class="w-16 h-16 rounded-lg bg-white border border-gray-200 flex items-center justify-center overflow-hidden p-1 shadow-2xs">
                                    <img id="edit-stage-avatar-preview" src="" alt="立绘预览" class="w-full h-full object-contain">
                                </div>
                                <div class="text-center w-full">
                                    <div id="edit-stage-avatar-name" class="text-[11px] font-medium text-gray-700 truncate px-1">-</div>
                                    <div class="mt-1 inline-flex items-center px-2 py-0.5 rounded bg-gray-100 text-[10px] text-gray-500">
                                        客户端内置 · 只读
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- 需要的亲密度点数（精简紧凑条） -->
                    <div class="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-50 border border-gray-200/80">
                        <span class="font-semibold text-gray-800">需要的亲密度点数</span>
                        <div class="flex items-center gap-2">
                            <div class="inline-flex items-center rounded-lg border border-gray-300 bg-white overflow-hidden shadow-2xs">
                                <button type="button" onclick="stepStagePointCount(-1)" class="w-8 h-7 flex items-center justify-center text-gray-600 hover:bg-gray-100 hover:text-primary font-bold text-sm transition-colors">−</button>
                                <input id="edit-stage-point-count" type="number" min="1" max="30" onchange="setStagePointCount(this.value)" class="pet-no-spinner w-12 h-7 text-center font-mono font-bold text-gray-900 border-x border-gray-200 focus:outline-none">
                                <button type="button" onclick="stepStagePointCount(1)" class="w-8 h-7 flex items-center justify-center text-gray-600 hover:bg-gray-100 hover:text-primary font-bold text-sm transition-colors">+</button>
                            </div>
                            <span class="text-gray-500 font-medium">个</span>
                        </div>
                    </div>

                    <!-- 各亲密度点对应积分（交互式有序卡片网格） -->
                    <div>
                        <label class="block font-semibold text-gray-700 mb-2">各亲密度点对应积分（按顺序）</label>
                        <div id="edit-stage-points-grid" class="grid grid-cols-3 sm:grid-cols-5 gap-2.5"></div>
                    </div>
                </div>

                <div class="px-5 py-3 border-t border-gray-100 bg-gray-50 flex justify-end gap-2">
                    <button onclick="closeEditStageModal()" class="px-4 py-1.5 rounded-md border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-medium transition-colors">取消</button>
                    <button onclick="saveEditStageModal()" class="px-4 py-1.5 rounded-md bg-primary hover:bg-primaryHover text-white font-semibold transition-colors">确认保存</button>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', html);
    }

    function renderPointsGrid() {
        const grid = document.getElementById('edit-stage-points-grid');
        const countInput = document.getElementById('edit-stage-point-count');
        if (countInput) countInput.value = draftCosts.length;
        if (!grid) return;

        const cardsHtml = draftCosts.map((pt, idx) => `
            <div class="group relative flex flex-col justify-between gap-1.5 p-2.5 rounded-lg border border-gray-200 bg-white hover:border-red-300 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition-all shadow-2xs">
                <div class="flex items-center justify-between">
                    <span class="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/70 font-mono font-bold text-[10px] leading-none">#${idx + 1}</span>
                    ${draftCosts.length > 1 ? `
                        <button type="button" onclick="removeStagePointAt(${idx})" class="opacity-0 group-hover:opacity-100 w-4 h-4 rounded-full text-gray-400 hover:bg-red-50 hover:text-red-500 flex items-center justify-center text-[10px] transition-all" title="移除此亲密度点">✕</button>
                    ` : ''}
                </div>
                <div class="flex items-center bg-slate-50 border border-gray-200 rounded-md px-2 py-1 focus-within:bg-white focus-within:border-primary transition-colors">
                    <input type="number" min="1" value="${pt}" oninput="updateStagePointCost(${idx}, this.value)" onblur="normalizeStagePointInput(${idx}, this)" class="pet-no-spinner w-full text-center font-mono font-bold text-gray-900 bg-transparent focus:outline-none text-xs">
                    <span class="text-[10px] text-gray-400 shrink-0 ml-1">分</span>
                </div>
            </div>
        `).join('');

        const addCardHtml = draftCosts.length < 30 ? `
            <button type="button" onclick="stepStagePointCount(1)" class="min-h-[68px] flex flex-col items-center justify-center gap-1 p-2 rounded-lg border border-dashed border-gray-300 text-gray-400 hover:border-primary hover:text-primary hover:bg-red-50/30 transition-all">
                <span class="text-base leading-none font-bold">+</span>
                <span class="text-[11px] font-medium">添加 1 点</span>
            </button>
        ` : '';

        grid.innerHTML = cardsHtml + addCardHtml;
    }

    function updateAvatarUI(avatarUrl) {
        const normUrl = PetAdminDB.normalizeResourcePath(avatarUrl);
        const preview = document.getElementById('edit-stage-avatar-preview');
        const nameEl = document.getElementById('edit-stage-avatar-name');
        if (preview) preview.src = PetAdminDB.resolveAssetUrl(normUrl);
        if (nameEl) {
            const parts = normUrl.split('/');
            nameEl.textContent = parts[parts.length - 1] || '内置立绘';
        }
    }

    window.setStagePointCount = function (rawVal) {
        const target = Math.max(1, Math.min(30, parseInt(rawVal, 10) || 1));
        if (target > draftCosts.length) {
            const fillVal = draftCosts.length ? draftCosts[draftCosts.length - 1] : 10;
            while (draftCosts.length < target) draftCosts.push(fillVal);
        } else if (target < draftCosts.length) {
            draftCosts = draftCosts.slice(0, target);
        }
        renderPointsGrid();
    };

    window.stepStagePointCount = function (delta) {
        setStagePointCount(draftCosts.length + delta);
    };

    window.removeStagePointAt = function (idx) {
        if (draftCosts.length <= 1) {
            showToast('至少保留 1 个亲密度点', 'warning');
            return;
        }
        draftCosts.splice(idx, 1);
        renderPointsGrid();
    };

    window.updateStagePointCost = function (idx, val) {
        const n = parseInt(val, 10);
        draftCosts[idx] = Number.isInteger(n) && n >= 1 ? n : 0;
    };

    window.normalizeStagePointInput = function (idx, el) {
        const n = parseInt(el.value, 10);
        const safe = Number.isInteger(n) && n >= 1 ? n : 1;
        draftCosts[idx] = safe;
        el.value = safe;
    };

    window.openEditStageModal = function (stageIndex) {
        initDom();
        const st = PetAdminDB.getState().levelStages.find(s => s.stageIndex === stageIndex);
        if (!st) return;
        editingStageIndex = stageIndex;
        draftCosts = [...st.pointCosts];

        document.getElementById('edit-stage-modal-title').textContent = `编辑阶段配置：Lv${st.fromLevel} → Lv${st.toLevel}`;
        document.getElementById('edit-stage-title').value = st.title;
        document.getElementById('edit-stage-desc').value = st.desc;
        updateAvatarUI(st.avatar);
        renderPointsGrid();
        document.getElementById('edit-stage-modal').classList.remove('hidden');
    };

    window.closeEditStageModal = function () {
        const modal = document.getElementById('edit-stage-modal');
        if (modal) modal.classList.add('hidden');
        editingStageIndex = null;
    };

    window.saveEditStageModal = function () {
        const st = PetAdminDB.getState().levelStages.find(s => s.stageIndex === editingStageIndex);
        if (!st) return;
        if (!draftCosts.length || draftCosts.some(n => !Number.isInteger(n) || n < 1)) {
            showToast('每个亲密度点的积分必须为大于等于 1 的正整数', 'error');
            return;
        }
        st.title = document.getElementById('edit-stage-title').value.trim() || st.title;
        st.desc = document.getElementById('edit-stage-desc').value.trim() || st.desc;
        st.pointCosts = [...draftCosts];
        st.intimacyCount = draftCosts.length;
        const syncRes = PetAdminDB.reconcileStudentsAfterLevelEdit();
        PetAdminDB.save();
        closeEditStageModal();
        const affected = syncRes.upgradedCount + syncRes.adjustedCount;
        const syncTip = affected > 0
            ? `（已按不降级原则平滑结算 ${affected} 名存量学员进度）`
            : '';
        showToast(`已保存 Lv${st.fromLevel}→Lv${st.toLevel} 成长配置并重算累计曲线${syncTip}`, 'success');
    };
})();
