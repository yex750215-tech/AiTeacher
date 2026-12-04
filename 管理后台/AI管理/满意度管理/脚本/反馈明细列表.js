/**
 * 批改满意度管理 - 子视图 2：满意度评价明细与教研工单流转列表 (管理后台/AI管理/满意度管理/脚本/反馈明细列表.js)
 */
(function (global) {
    'use strict';

    function setFilter(key, val) {
        SatPageState.listFilters[key] = val;
        SatPageState.selectedIds = [];
        renderPage();
    }

    function resetFilters() {
        SatPageState.listFilters = {
            vote: '',
            status: '',
            reason: '',
            keyword: ''
        };
        SatPageState.selectedIds = [];
        renderPage();
    }

    function toggleSelectOne(id, checked) {
        const set = new Set(SatPageState.selectedIds || []);
        if (checked) set.add(id);
        else set.delete(id);
        SatPageState.selectedIds = Array.from(set);
        renderPage();
    }

    function toggleSelectAll(checked, visibleIds) {
        SatPageState.selectedIds = checked ? visibleIds.slice() : [];
        renderPage();
    }

    async function batchHandle(targetStatus) {
        const ids = SatPageState.selectedIds || [];
        if (!ids.length) {
            showToast('请先勾选至少一条反馈记录', 'warning');
            return;
        }
        const label = (HwSatisfactionDB.STATUS_META[targetStatus] || {}).label || targetStatus;
        await HwSatisfactionDB.updateFeedback(ids, {
            status: targetStatus,
            handler: '运营管理员',
            adminNote: targetStatus === 'resolved' ? '批量核查并标记为已优化解决' : '批量转入核查处理队列'
        });
        SatPageState.selectedIds = [];
        showToast(`已将 ${ids.length} 条反馈更新为「${label}」`, 'success');
    }

    function getFilteredList() {
        const db = HwSatisfactionDB.getState();
        const st = SatPageState;
        const lf = st.listFilters;
        const scoped = HwSatisfactionDB.filterByPeriodAndScope(db.items, st.period, st.subject);

        return scoped.filter((it) => {
            if (lf.vote && it.vote !== lf.vote) return false;
            if (lf.status && it.status !== lf.status) return false;
            if (lf.reason) {
                if (lf.reason === '仅文字补充说明') {
                    if (Array.isArray(it.reasons) && it.reasons.length > 0) return false;
                } else if (!Array.isArray(it.reasons) || !it.reasons.includes(lf.reason)) {
                    return false;
                }
            }
            if (lf.keyword) {
                const kw = lf.keyword.toLowerCase();
                const hay = [
                    it.id,
                    it.studentName,
                    it.studentUid,
                    it.questionLabel,
                    it.studentAnswer,
                    it.correctAnswer,
                    it.note,
                    it.knowledgeName,
                    it.adminNote,
                    ...(it.reasons || [])
                ].join(' ').toLowerCase();
                if (!hay.includes(kw)) return false;
            }
            return true;
        });
    }

    function render() {
        const st = SatPageState;
        const lf = st.listFilters;
        const filtered = getFilteredList();
        const selectedSet = new Set(st.selectedIds || []);
        const visibleIds = filtered.map((x) => x.id);
        const allChecked = visibleIds.length > 0 && visibleIds.every((id) => selectedSet.has(id));

        return `
            <div class="p-4 space-y-3">
                <div class="border border-gray-200 rounded-lg overflow-hidden bg-white">
                    <!-- 筛选与批量操作工具栏 -->
                    <div class="px-4 py-2.5 bg-slate-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="font-bold text-gray-900 mr-1">评价反馈明细 (${filtered.length})</span>
                            <select onchange="SatListView.setFilter('vote', this.value)" class="border border-gray-300 rounded-md px-2 py-1 bg-white text-gray-700">
                                <option value="">全部态度</option>
                                <option value="like" ${lf.vote === 'like' ? 'selected' : ''}>👍 满意</option>
                                <option value="dislike" ${lf.vote === 'dislike' ? 'selected' : ''}>👎 不满意</option>
                            </select>
                            <select onchange="SatListView.setFilter('status', this.value)" class="border border-gray-300 rounded-md px-2 py-1 bg-white text-gray-700">
                                <option value="">全部状态</option>
                                <option value="pending" ${lf.status === 'pending' ? 'selected' : ''}>待处理</option>
                                <option value="processing" ${lf.status === 'processing' ? 'selected' : ''}>核查中</option>
                                <option value="resolved" ${lf.status === 'resolved' ? 'selected' : ''}>已解决</option>
                                <option value="ignored" ${lf.status === 'ignored' ? 'selected' : ''}>已忽略</option>
                            </select>
                            <select onchange="SatListView.setFilter('reason', this.value)" class="border border-gray-300 rounded-md px-2 py-1 bg-white text-gray-700 max-w-[170px]">
                                <option value="">全部不满意原因</option>
                                ${HwSatisfactionDB.DISLIKE_REASONS.map((r) => `<option value="${escapeHtml(r)}" ${lf.reason === r ? 'selected' : ''}>${escapeHtml(r)}</option>`).join('')}
                                <option value="仅文字补充说明" ${lf.reason === '仅文字补充说明' ? 'selected' : ''}>仅文字补充说明</option>
                            </select>
                            <div class="flex items-center">
                                <input id="sat-kw-input" type="text" value="${escapeHtml(lf.keyword)}" onkeydown="if(event.key==='Enter') SatListView.setFilter('keyword', this.value)" placeholder="编号 / 题目 / 学员 / 备注..." class="w-48 px-2.5 py-1 border border-gray-300 rounded-l-md bg-white">
                                <button type="button" onclick="SatListView.setFilter('keyword', document.getElementById('sat-kw-input').value)" class="px-2.5 py-1 bg-gray-100 border border-l-0 border-gray-300 rounded-r-md hover:bg-gray-200 font-medium">查</button>
                            </div>
                            <button type="button" onclick="SatListView.resetFilters()" class="text-gray-500 hover:text-primary">重置</button>
                        </div>

                        <div class="flex items-center gap-2">
                            ${selectedSet.size > 0 ? `
                                <span class="text-[11px] text-primary font-semibold">已选 ${selectedSet.size} 条</span>
                                <button type="button" onclick="SatListView.batchHandle('processing')" class="px-2.5 py-1 rounded border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 font-medium">批量转核查</button>
                                <button type="button" onclick="SatListView.batchHandle('resolved')" class="px-2.5 py-1 rounded border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-medium">批量标记已解决</button>
                            ` : '<span class="text-[11px] text-gray-400">支持勾选多条反馈批量处理，或点击单条进入详情核查</span>'}
                        </div>
                    </div>

                    <!-- 数据表格 -->
                    <div class="overflow-x-auto">
                        <table class="w-full text-left border-collapse min-w-[1100px] text-xs">
                            <thead class="bg-gray-50 border-b border-gray-200 text-gray-700 font-semibold">
                                <tr>
                                    <th class="py-2.5 pl-4 pr-2 w-9">
                                        <input type="checkbox" ${allChecked ? 'checked' : ''} onchange="SatListView.toggleSelectAll(this.checked, ${JSON.stringify(visibleIds).replace(/"/g, '&quot;')})" class="rounded border-gray-300 text-primary focus:ring-primary">
                                    </th>
                                    <th class="py-2.5 px-3 w-40">编号 / 提交时间</th>
                                    <th class="py-2.5 px-3 w-36">学员信息</th>
                                    <th class="py-2.5 px-3 w-64">题目与 AI 批改快照</th>
                                    <th class="py-2.5 px-3 w-24 text-center">态度</th>
                                    <th class="py-2.5 px-3 w-60">不满意原因 / 补充说明</th>
                                    <th class="py-2.5 px-3 w-32">处理状态 / 归因</th>
                                    <th class="py-2.5 px-4 w-28 text-right">操作</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-gray-100">
                                ${filtered.length ? filtered.map((it) => {
                                    const stMeta = HwSatisfactionDB.STATUS_META[it.status] || HwSatisfactionDB.STATUS_META.pending;
                                    const subjCls = HwSatisfactionDB.SUBJECT_BADGE_MAP[it.subject] || 'bg-gray-100 text-gray-700 border-gray-200';
                                    const checked = selectedSet.has(it.id);
                                    return `
                                        <tr class="hover:bg-slate-50/80 transition-colors ${it.status === 'pending' && it.vote === 'dislike' ? 'bg-rose-50/20' : ''}">
                                            <td class="py-3 pl-4 pr-2 align-top">
                                                <input type="checkbox" ${checked ? 'checked' : ''} onchange="SatListView.toggleSelectOne('${escapeHtml(it.id)}', this.checked)" class="mt-0.5 rounded border-gray-300 text-primary focus:ring-primary">
                                            </td>
                                            <td class="py-3 px-3 align-top font-mono">
                                                <div class="text-[11px] font-semibold text-gray-800">${escapeHtml(it.id)}</div>
                                                <div class="text-[10px] text-gray-400 mt-0.5">${escapeHtml(it.createdAt)}</div>
                                                <span class="inline-block mt-1 px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 text-[10px]">${escapeHtml(it.sourceType || '平板实拍')}</span>
                                            </td>
                                            <td class="py-3 px-3 align-top">
                                                <div class="font-bold text-gray-900">${escapeHtml(it.studentName || '平板学员')}</div>
                                                <div class="font-mono text-[10px] text-gray-400">${escapeHtml(it.studentUid || '')}</div>
                                                <div class="text-[10px] text-gray-500 mt-0.5 truncate max-w-[130px]">${escapeHtml([it.grade, it.school].filter(Boolean).join(' · '))}</div>
                                            </td>
                                            <td class="py-3 px-3 align-top">
                                                <div class="flex items-center gap-1.5 mb-1">
                                                    <span class="px-1.5 py-0.2 rounded border text-[10px] font-semibold ${subjCls}">${escapeHtml(it.subject || '数学')}</span>
                                                    <span class="px-1.5 py-0.2 rounded text-[10px] font-semibold ${it.isCorrect ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}">AI判分:${it.isCorrect ? '对' : '错'}</span>
                                                    ${it.cropDataUrl ? '<span class="px-1.5 py-0.2 rounded bg-blue-50 text-blue-700 text-[10px]">含原题截图</span>' : ''}
                                                </div>
                                                <div class="font-semibold text-gray-900 line-clamp-2" title="${escapeHtml(it.questionLabel)}">${escapeHtml(it.questionLabel || '-')}</div>
                                                <div class="text-[11px] text-gray-500 mt-0.5 truncate max-w-[240px]">参考答案：${escapeHtml(it.correctAnswer || '-')}</div>
                                            </td>
                                            <td class="py-3 px-3 align-top text-center">
                                                ${it.vote === 'like'
                                                    ? '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[11px]">👍 满意</span>'
                                                    : '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-[11px]">👎 不满意</span>'
                                                }
                                            </td>
                                            <td class="py-3 px-3 align-top">
                                                ${it.vote === 'dislike' ? `
                                                    <div class="flex flex-wrap gap-1 mb-1">
                                                        ${(it.reasons && it.reasons.length)
                                                            ? it.reasons.map((r) => `<span class="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200/80 text-[10px] font-medium">${escapeHtml(r)}</span>`).join('')
                                                            : '<span class="text-[10px] text-gray-400">未勾选快捷标签</span>'
                                                        }
                                                    </div>
                                                    ${it.note ? `<div class="text-[11px] text-gray-600 line-clamp-2 bg-slate-50 px-2 py-1 rounded border border-gray-100">${escapeHtml(it.note)}</div>` : ''}
                                                ` : '<span class="text-[11px] text-gray-400">学员对本次批改与解析表示满意</span>'}
                                            </td>
                                            <td class="py-3 px-3 align-top">
                                                <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-[10px] font-semibold ${stMeta.cls}">
                                                    <span class="w-1.5 h-1.5 rounded-full ${stMeta.dotCls}"></span>
                                                    ${stMeta.label}
                                                </span>
                                                ${it.attribution ? `<div class="text-[10px] text-gray-600 mt-1 font-medium">${escapeHtml(it.attribution)}</div>` : ''}
                                                ${it.handler ? `<div class="text-[10px] text-gray-400 mt-0.5">处理人：${escapeHtml(it.handler)}</div>` : ''}
                                            </td>
                                            <td class="py-3 px-4 align-top text-right">
                                                <button type="button" onclick="openFeedbackDetailModal('${escapeHtml(it.id)}')" class="px-2.5 py-1 rounded border font-semibold transition-colors ${it.vote === 'dislike' && it.status === 'pending' ? 'border-primary bg-primaryLight text-primary hover:bg-red-100' : 'border-gray-300 bg-white text-gray-700 hover:border-primary hover:text-primary'}">
                                                    ${it.vote === 'dislike' && it.status === 'pending' ? '立即处理' : '详情 / 核查'}
                                                </button>
                                            </td>
                                        </tr>
                                    `;
                                }).join('') : `
                                    <tr><td colspan="8" class="py-12 text-center text-gray-400">当前筛选条件下暂无批改满意度反馈记录</td></tr>
                                `}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
    }

    global.SatListView = {
        render,
        getFilteredList,
        setFilter,
        resetFilters,
        toggleSelectOne,
        toggleSelectAll,
        batchHandle
    };
})(window);
