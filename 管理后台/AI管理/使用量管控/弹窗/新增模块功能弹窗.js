/**
 * 独立弹窗组件：新增业务模块 / 注册 AI 功能 (AI老师/后台/使用量管控/弹窗_新增模块功能.js)
 * 演示未来接入 雅思/托福/A-Level/国际学校备考/香港备考 或其他新考试模块的零代码扩展流程
 */
(function () {
    'use strict';

    let mode = 'feature';

    function initDom() {
        if (document.getElementById('add-mod-feat-modal')) return;
        const html = `
        <div id="add-mod-feat-modal" class="hidden fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4" onclick="if(event.target===this) closeAddModuleFeatureModal()">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-lg border border-gray-200 text-xs overflow-hidden">
                <div class="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between bg-slate-50">
                    <h3 class="font-bold text-gray-900 text-sm">扩展接入：业务模块与 AI 功能目录</h3>
                    <button type="button" onclick="closeAddModuleFeatureModal()" class="w-7 h-7 rounded-lg hover:bg-gray-200 text-gray-500 flex items-center justify-center">✕</button>
                </div>

                <div class="px-5 pt-4">
                    <div class="inline-flex bg-gray-100 p-1 rounded-lg">
                        <button type="button" id="amf-tab-feature" onclick="switchAmfMode('feature')" class="px-3.5 py-1.5 rounded-md font-semibold">新增 AI 功能</button>
                        <button type="button" id="amf-tab-module" onclick="switchAmfMode('module')" class="px-3.5 py-1.5 rounded-md font-semibold">新增业务模块</button>
                    </div>
                </div>

                <!-- 表单 A：新增 AI 功能 -->
                <div id="amf-form-feature" class="p-5 space-y-3">
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">归属业务模块</label>
                            <select id="amf-feat-module" onchange="previewFeatureCode()" class="w-full px-3 py-2 border border-gray-300 rounded-md bg-white"></select>
                        </div>
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">AI 能力大类</label>
                            <select id="amf-feat-cap" onchange="previewFeatureCode()" class="w-full px-3 py-2 border border-gray-300 rounded-md bg-white">
                                <option value="homework">作业批改 (homework)</option>
                                <option value="speaking">口语陪练 (speaking)</option>
                                <option value="writing">写作助手 (writing)</option>
                                <option value="diagnosis">学情诊断 (diagnosis)</option>
                            </select>
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">子场景标识 (英文) <span class="text-primary">*</span></label>
                            <input id="amf-feat-scene" type="text" value="task2" oninput="previewFeatureCode()" placeholder="如 en / zh / part2 / mock" class="w-full px-3 py-2 border border-gray-300 rounded-md font-mono">
                        </div>
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">生成三级能力码</label>
                            <input id="amf-feat-code-preview" type="text" readonly class="w-full px-3 py-2 border border-gray-200 rounded-md bg-gray-100 font-mono text-gray-700">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">功能展示名称 <span class="text-primary">*</span></label>
                            <input id="amf-feat-name" type="text" placeholder="如：Task 2 议论文写作助手" class="w-full px-3 py-2 border border-gray-300 rounded-md">
                        </div>
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">推荐管控口径</label>
                            <select id="amf-feat-ctrl" class="w-full px-3 py-2 border border-gray-300 rounded-md bg-white">
                                <option value="次数 + Token">次数 + Token</option>
                                <option value="时长 + Token">时长 + Token（口语类）</option>
                                <option value="仅按 Token">仅按 Token</option>
                                <option value="次数 + 时长 + Token">次数 + 时长 + Token</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label class="block font-semibold text-gray-700 mb-1">功能说明</label>
                        <input id="amf-feat-desc" type="text" placeholder="简要描述该 AI 功能的适用业务场景" class="w-full px-3 py-2 border border-gray-300 rounded-md">
                    </div>
                </div>

                <!-- 表单 B：新增业务模块 -->
                <div id="amf-form-module" class="hidden p-5 space-y-3">
                    <div class="p-3 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 text-[11px]">
                        系统采用模块化目录体系，新增考试/业务模块后即可立即在【管控策略】和【AI 用量统计】中按模块独立管控与统计。
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">模块英文编码 <span class="text-primary">*</span></label>
                            <input id="amf-mod-code" type="text" placeholder="例如：ib / sat / ap / gre" class="w-full px-3 py-2 border border-gray-300 rounded-md font-mono">
                        </div>
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">模块中文名称 <span class="text-primary">*</span></label>
                            <input id="amf-mod-name" type="text" placeholder="例如：IB 国际文凭 / SAT 备考" class="w-full px-3 py-2 border border-gray-300 rounded-md">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">英文简称</label>
                            <input id="amf-mod-en" type="text" placeholder="例如：IB Diploma" class="w-full px-3 py-2 border border-gray-300 rounded-md">
                        </div>
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">初始状态</label>
                            <select id="amf-mod-status" class="w-full px-3 py-2 border border-gray-300 rounded-md bg-white">
                                <option value="online">已上线（立即可配置启用）</option>
                                <option value="planned">规划预留</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label class="block font-semibold text-gray-700 mb-1">模块定位说明</label>
                        <input id="amf-mod-desc" type="text" placeholder="描述该模块下的 AI 辅导规划" class="w-full px-3 py-2 border border-gray-300 rounded-md">
                    </div>
                </div>

                <div class="px-5 py-3 border-t border-gray-100 bg-gray-50 flex justify-end gap-2">
                    <button type="button" onclick="closeAddModuleFeatureModal()" class="px-4 py-1.5 rounded-md border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-medium">取消</button>
                    <button type="button" onclick="saveAddModuleFeatureModal()" class="px-4 py-1.5 rounded-md bg-primary hover:bg-primaryHover text-white font-semibold">确认注册</button>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', html);
    }

    window.switchAmfMode = function (nextMode) {
        mode = nextMode;
        const isFeat = mode === 'feature';
        document.getElementById('amf-form-feature').classList.toggle('hidden', !isFeat);
        document.getElementById('amf-form-module').classList.toggle('hidden', isFeat);
        document.getElementById('amf-tab-feature').className = `px-3.5 py-1.5 rounded-md font-semibold ${isFeat ? 'bg-white text-primary shadow-xs' : 'text-gray-600'}`;
        document.getElementById('amf-tab-module').className = `px-3.5 py-1.5 rounded-md font-semibold ${!isFeat ? 'bg-white text-primary shadow-xs' : 'text-gray-600'}`;
    };

    window.previewFeatureCode = function () {
        const mod = document.getElementById('amf-feat-module').value || 'dse';
        const cap = document.getElementById('amf-feat-cap').value || 'writing';
        const scene = (document.getElementById('amf-feat-scene').value || 'default').trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
        document.getElementById('amf-feat-code-preview').value = `${mod}.${cap}.${scene}`;
    };

    window.openAddModuleFeatureModal = function (initMode = 'feature', defaultModuleCode = 'dse') {
        initDom();
        const db = AiAdminDB.getState();
        document.getElementById('amf-feat-module').innerHTML = db.modules
            .map(m => `<option value="${m.code}">${escapeHtml(m.name)} (${m.code})</option>`).join('');

        if (defaultModuleCode && db.modules.some(m => m.code === defaultModuleCode)) {
            document.getElementById('amf-feat-module').value = defaultModuleCode;
        }
        document.getElementById('amf-feat-scene').value = 'custom';
        document.getElementById('amf-feat-name').value = '';
        document.getElementById('amf-feat-desc').value = '';

        document.getElementById('amf-mod-code').value = '';
        document.getElementById('amf-mod-name').value = '';
        document.getElementById('amf-mod-en').value = '';
        document.getElementById('amf-mod-desc').value = '';

        switchAmfMode(initMode);
        previewFeatureCode();
        document.getElementById('add-mod-feat-modal').classList.remove('hidden');
    };

    window.closeAddModuleFeatureModal = function () {
        const el = document.getElementById('add-mod-feat-modal');
        if (el) el.classList.add('hidden');
    };

    window.saveAddModuleFeatureModal = function () {
        const db = AiAdminDB.getState();
        if (mode === 'module') {
            const code = document.getElementById('amf-mod-code').value.trim().toLowerCase();
            const name = document.getElementById('amf-mod-name').value.trim();
            if (!code || !name) {
                showToast('请填写模块英文编码与中文名称', 'error');
                return;
            }
            const res = AiAdminDB.upsertModule({
                code,
                name,
                enName: document.getElementById('amf-mod-en').value.trim() || code.toUpperCase(),
                status: document.getElementById('amf-mod-status').value,
                desc: document.getElementById('amf-mod-desc').value.trim() || `${name} AI 备考业务模块`
            });
            if (!res.ok) {
                showToast(res.message, 'error');
                return;
            }
            closeAddModuleFeatureModal();
            showToast(`业务模块【${name}】已接入目录`, 'success');
        } else {
            const moduleCode = document.getElementById('amf-feat-module').value;
            const capabilityCode = document.getElementById('amf-feat-cap').value;
            const featureCode = document.getElementById('amf-feat-code-preview').value;
            const name = document.getElementById('amf-feat-name').value.trim();
            if (!name) {
                showToast('请输入功能展示名称', 'error');
                return;
            }
            const mod = db.modules.find(m => m.code === moduleCode);
            const fullName = name.includes(mod ? mod.name : '') ? name : `${mod ? mod.name.replace(' 备考', '') : moduleCode} ${name}`;

            AiAdminDB.upsertFeature({
                featureCode,
                moduleCode,
                capabilityCode,
                name,
                fullName,
                controlMode: document.getElementById('amf-feat-ctrl').value,
                devStatus: 'online',
                enabled: true,
                desc: document.getElementById('amf-feat-desc').value.trim() || `${fullName} AI 能力`
            });
            closeAddModuleFeatureModal();
            showToast(`已注册并上线功能【${fullName}】(${featureCode})`, 'success');
        }
    };
})();
