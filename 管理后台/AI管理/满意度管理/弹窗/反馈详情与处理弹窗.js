/**
 * 独立弹窗组件：批改满意度反馈详情与教研工单处理弹窗 (管理后台/AI管理/满意度管理/弹窗/反馈详情与处理弹窗.js)
 */
(function (global) {
    'use strict';

    let activeFeedbackId = '';

    const QUICK_NOTES = [
        '已核查题目与解析，反馈属实，已加入题库优化清单。',
        '已优化该类题型 OCR 识别切题规则，下个版本生效。',
        '已完善“凑十法/分步讲解”解析话术，补充过渡步骤。',
        '教研复核批改与解析无误，系学员操作误触，归档忽略。'
    ];

    function initDom() {
        if (document.getElementById('sat-detail-modal')) return;
        const html = `
        <div id="sat-detail-modal" class="hidden fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4" onclick="if(event.target===this) closeFeedbackDetailModal()">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col border border-gray-200 text-xs overflow-hidden">
                <div class="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between bg-slate-50 shrink-0">
                    <div>
                        <h3 id="sdm-title" class="font-bold text-gray-900 text-sm">批改反馈详情与核查工单</h3>
                        <p id="sdm-sub" class="text-[11px] text-gray-500 mt-0.5"></p>
                    </div>
                    <div class="flex items-center gap-2">
                        <button type="button" id="sdm-btn-prev" onclick="navigateFeedbackDetail(-1)" class="px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-50 text-[11px] font-medium text-gray-700">← 上一条</button>
                        <button type="button" id="sdm-btn-next" onclick="navigateFeedbackDetail(1)" class="px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-50 text-[11px] font-medium text-gray-700">下一条 →</button>
                        <button type="button" onclick="closeFeedbackDetailModal()" class="w-7 h-7 rounded-lg hover:bg-gray-200 text-gray-500 flex items-center justify-center ml-1">✕</button>
                    </div>
                </div>

                <div id="sdm-body" class="p-5 overflow-y-auto space-y-4"></div>

                <div class="px-5 py-3 border-t border-gray-100 bg-gray-50 flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <button type="button" onclick="deleteActiveFeedback()" class="px-3 py-1.5 rounded-md border border-red-200 text-red-600 hover:bg-red-50 font-medium">删除此记录</button>
                    <div class="flex items-center gap-2">
                        <button type="button" onclick="closeFeedbackDetailModal()" class="px-4 py-1.5 rounded-md border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-semibold">取消</button>
                        <button type="button" onclick="saveFeedbackDetailHandle()" class="px-4 py-1.5 rounded-md bg-primary hover:bg-primaryHover text-white font-semibold shadow-2xs">保存处理结果</button>
                    </div>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', html);
    }

    function getCurrentVisibleIds() {
        if (global.SatListView && typeof global.SatListView.getFilteredList === 'function') {
            return global.SatListView.getFilteredList().map((x) => x.id);
        }
        return (HwSatisfactionDB.getState().items || []).map((x) => x.id);
    }

    window.openFeedbackDetailModal = function (id) {
        initDom();
        activeFeedbackId = id;
        const db = HwSatisfactionDB.getState();
        const item = (db.items || []).find((x) => x.id === id);
        if (!item) return;

        const visibleIds = getCurrentVisibleIds();
        const curIdx = visibleIds.indexOf(id);
        const prevBtn = document.getElementById('sdm-btn-prev');
        const nextBtn = document.getElementById('sdm-btn-next');
        if (prevBtn) prevBtn.disabled = curIdx <= 0;
        if (nextBtn) nextBtn.disabled = curIdx < 0 || curIdx >= visibleIds.length - 1;
        if (prevBtn) prevBtn.classList.toggle('opacity-40', prevBtn.disabled);
        if (nextBtn) nextBtn.classList.toggle('opacity-40', nextBtn.disabled);

        document.getElementById('sdm-title').textContent = `反馈工单：${item.id} · ${item.vote === 'like' ? '👍 满意评价' : '👎 不满意反馈'}`;
        document.getElementById('sdm-sub').textContent = `提交时间：${item.createdAt} · 学员：${item.studentName || '平板学员'} (${item.studentUid || '-'}) · ${[item.grade, item.school].filter(Boolean).join(' · ')}`;

        const stMeta = HwSatisfactionDB.STATUS_META[item.status] || HwSatisfactionDB.STATUS_META.pending;
        const subjCls = HwSatisfactionDB.SUBJECT_BADGE_MAP[item.subject] || 'bg-gray-100 text-gray-700 border-gray-200';

        document.getElementById('sdm-body').innerHTML = `
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <!-- 左栏：题目与 AI 批改上下文 -->
                <div class="lg:col-span-7 space-y-3">
                    <div class="border border-gray-200 rounded-lg p-3.5 bg-slate-50/60 space-y-2.5">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex items-center gap-2">
                                <span class="font-bold text-gray-900">题目与批改现场还原</span>
                                <span class="px-1.5 py-0.5 rounded border text-[10px] font-semibold ${subjCls}">${escapeHtml(item.subject || '数学')}</span>
                                <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold ${item.isCorrect ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}">AI 原判：${item.isCorrect ? '答对了' : '答错了'}</span>
                            </div>
                            <span class="text-[11px] text-gray-400">${escapeHtml(item.sourceType || '平板实拍')}</span>
                        </div>

                        ${item.cropDataUrl ? `
                            <div class="rounded-lg border border-gray-200 bg-white p-2">
                                <div class="text-[10px] text-gray-400 mb-1">原题框选区域截图：</div>
                                <img src="${item.cropDataUrl}" alt="原题截图" class="max-h-36 rounded border border-gray-100 object-contain bg-slate-50">
                            </div>
                        ` : ''}

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div class="bg-white border border-gray-200 rounded-md p-2.5">
                                <div class="text-[10px] text-gray-400 mb-1">识别作答 / 题干</div>
                                <div class="font-semibold text-gray-900 break-words">${escapeHtml(item.studentAnswer || item.questionLabel || '-')}</div>
                            </div>
                            <div class="bg-white border border-gray-200 rounded-md p-2.5">
                                <div class="text-[10px] text-gray-400 mb-1">系统参考答案</div>
                                <div class="font-semibold text-emerald-700 break-words">${escapeHtml(item.correctAnswer || '-')}</div>
                            </div>
                        </div>

                        <div class="bg-white border border-gray-200 rounded-md p-2.5">
                            <div class="flex items-center justify-between text-[10px] text-gray-400 mb-1">
                                <span>AI 答案解析内容</span>
                                <span>${escapeHtml([item.questionType, item.knowledgeName].filter(Boolean).join(' · '))}</span>
                            </div>
                            <div class="text-gray-700 leading-relaxed whitespace-pre-wrap">${escapeHtml(item.analysisText || '暂无解析文本')}</div>
                        </div>
                    </div>

                    <!-- 学生评价详情 -->
                    <div class="border border-gray-200 rounded-lg p-3.5 bg-white space-y-2">
                        <div class="flex items-center justify-between">
                            <span class="font-bold text-gray-900">学生评价详情</span>
                            ${item.vote === 'like'
                                ? '<span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">👍 满意</span>'
                                : '<span class="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold">👎 不满意</span>'
                            }
                        </div>
                        ${item.vote === 'dislike' ? `
                            <div>
                                <div class="text-[11px] text-gray-500 mb-1">选择的不满意原因：</div>
                                <div class="flex flex-wrap gap-1.5">
                                    ${(item.reasons && item.reasons.length)
                                        ? item.reasons.map((r) => `<span class="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-medium">${escapeHtml(r)}</span>`).join('')
                                        : '<span class="text-gray-400">未勾选快捷标签</span>'
                                    }
                                </div>
                            </div>
                            <div>
                                <div class="text-[11px] text-gray-500 mb-1">学生补充说明：</div>
                                <div class="p-2.5 rounded-md bg-amber-50/50 border border-amber-200/80 text-gray-800">${escapeHtml(item.note || '（未填写额外文字说明）')}</div>
                            </div>
                        ` : '<div class="text-gray-500">该学员点击了“满意”，对本次批改识别与解析表示认可。</div>'}
                    </div>
                </div>

                <!-- 右栏：教研 / 运营核查处理表单 -->
                <div class="lg:col-span-5 border border-gray-200 rounded-lg p-4 bg-white space-y-3 flex flex-col justify-between">
                    <div class="space-y-3">
                        <div class="flex items-center justify-between pb-2 border-b border-gray-100">
                            <span class="font-bold text-gray-900 text-sm">教研核查与工单处理</span>
                            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-semibold ${stMeta.cls}">${stMeta.label}</span>
                        </div>

                        <div>
                            <label class="block text-[11px] font-semibold text-gray-700 mb-1.5">处理状态</label>
                            <div class="grid grid-cols-2 gap-1.5" id="sdm-status-group">
                                ${Object.values(HwSatisfactionDB.STATUS_META).map((m) => `
                                    <label class="flex items-center gap-2 px-2.5 py-2 rounded-md border cursor-pointer transition-colors ${item.status === m.key ? 'border-primary bg-primaryLight text-primary font-semibold' : 'border-gray-200 hover:bg-gray-50 text-gray-700'}">
                                        <input type="radio" name="sdm-status" value="${m.key}" ${item.status === m.key ? 'checked' : ''} class="text-primary focus:ring-primary">
                                        <span>${m.label}</span>
                                    </label>
                                `).join('')}
                            </div>
                        </div>

                        <div>
                            <label class="block text-[11px] font-semibold text-gray-700 mb-1">问题归因分类</label>
                            <select id="sdm-attribution" class="w-full border border-gray-300 rounded-md px-2.5 py-1.5 bg-white text-gray-800">
                                <option value="">请选择问题归因（选填）</option>
                                ${HwSatisfactionDB.ATTRIBUTIONS.map((a) => `<option value="${escapeHtml(a)}" ${item.attribution === a ? 'selected' : ''}>${escapeHtml(a)}</option>`).join('')}
                            </select>
                        </div>

                        <div>
                            <label class="block text-[11px] font-semibold text-gray-700 mb-1">处理人</label>
                            <input id="sdm-handler" type="text" value="${escapeHtml(item.handler || '运营管理员')}" placeholder="填写核查教研或管理员姓名" class="w-full border border-gray-300 rounded-md px-2.5 py-1.5 bg-white text-gray-800">
                        </div>

                        <div>
                            <div class="flex items-center justify-between mb-1">
                                <label class="text-[11px] font-semibold text-gray-700">处理备注 / 改进记录</label>
                                <span class="text-[10px] text-gray-400">可点击下方快捷短语</span>
                            </div>
                            <textarea id="sdm-note" rows="4" maxlength="300" placeholder="记录核查结论、模型提示词/OCR优化措施或沟通结果..." class="w-full border border-gray-300 rounded-md px-2.5 py-2 bg-white text-gray-800">${escapeHtml(item.adminNote || '')}</textarea>
                            <div class="flex flex-wrap gap-1 mt-1.5">
                                ${QUICK_NOTES.map((txt, i) => `
                                    <button type="button" onclick="applyQuickAdminNote(${i})" class="px-2 py-0.5 rounded bg-gray-100 hover:bg-gray-200 text-gray-600 text-[10px] text-left truncate max-w-full">${escapeHtml(txt.slice(0, 16))}…</button>
                                `).join('')}
                            </div>
                        </div>
                    </div>

                    ${item.handledAt ? `<div class="pt-2 border-t border-gray-100 text-[10px] text-gray-400 font-mono">最近处理时间：${escapeHtml(item.handledAt)}</div>` : ''}
                </div>
            </div>
        `;

        // 绑定单选框高亮切换
        const group = document.getElementById('sdm-status-group');
        if (group) {
            group.querySelectorAll('input[name="sdm-status"]').forEach((radio) => {
                radio.addEventListener('change', () => {
                    group.querySelectorAll('label').forEach((lbl) => {
                        const checked = lbl.querySelector('input').checked;
                        lbl.className = `flex items-center gap-2 px-2.5 py-2 rounded-md border cursor-pointer transition-colors ${checked ? 'border-primary bg-primaryLight text-primary font-semibold' : 'border-gray-200 hover:bg-gray-50 text-gray-700'}`;
                    });
                });
            });
        }

        document.getElementById('sat-detail-modal').classList.remove('hidden');
    };

    window.applyQuickAdminNote = function (idx) {
        const el = document.getElementById('sdm-note');
        if (el && QUICK_NOTES[idx]) el.value = QUICK_NOTES[idx];
    };

    window.navigateFeedbackDetail = function (delta) {
        const visibleIds = getCurrentVisibleIds();
        const curIdx = visibleIds.indexOf(activeFeedbackId);
        const nextId = visibleIds[curIdx + delta];
        if (nextId) openFeedbackDetailModal(nextId);
    };

    window.saveFeedbackDetailHandle = async function () {
        if (!activeFeedbackId) return;
        const checkedRadio = document.querySelector('input[name="sdm-status"]:checked');
        const status = checkedRadio ? checkedRadio.value : 'pending';
        const attribution = (document.getElementById('sdm-attribution') || {}).value || '';
        const handler = ((document.getElementById('sdm-handler') || {}).value || '').trim() || '运营管理员';
        const adminNote = ((document.getElementById('sdm-note') || {}).value || '').trim();

        await HwSatisfactionDB.updateFeedback(activeFeedbackId, {
            status,
            attribution,
            handler,
            adminNote
        });
        closeFeedbackDetailModal();
        showToast('已保存批改反馈处理结果', 'success');
    };

    window.deleteActiveFeedback = async function () {
        if (!activeFeedbackId) return;
        await HwSatisfactionDB.deleteFeedback(activeFeedbackId);
        closeFeedbackDetailModal();
        showToast('已删除该条反馈记录', 'info');
    };

    window.closeFeedbackDetailModal = function () {
        const modal = document.getElementById('sat-detail-modal');
        if (modal) modal.classList.add('hidden');
    };
})(window);
