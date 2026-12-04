/**
 * 独立弹窗组件：积分 / 胡萝卜手动调账 (弹窗_手动调账.js)
 */
(function () {
    let selectedStudentId = '';
    let isFiltering = false;

    function formatStudentLabel(s) {
        return `${s.studentName} (${s.studentId}) - 当前可用 ${s.carrotsBalance}`;
    }

    function initDom() {
        if (document.getElementById('adjust-ledger-modal')) return;
        const html = `
        <div id="adjust-ledger-modal" class="hidden fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4" onclick="if(event.target===this) closeAdjustLedgerModal()">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-lg border border-gray-200 text-xs" onclick="if(!event.target.closest('#adj-student-combobox')) closeAdjStudentDropdown()">
                <div class="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between bg-slate-50 rounded-t-xl">
                    <h3 class="font-bold text-gray-900 text-sm">积分 / 胡萝卜手动调账（带审计流水）</h3>
                    <button onclick="closeAdjustLedgerModal()" class="w-7 h-7 rounded-lg hover:bg-gray-200 text-gray-500 flex items-center justify-center">✕</button>
                </div>
                <div class="p-5 space-y-3">
                    <div>
                        <label class="block font-semibold text-gray-700 mb-1">选择学员</label>
                        <div class="relative" id="adj-student-combobox">
                            <input type="hidden" id="adj-student" value="">
                            <div class="relative flex items-center">
                                <svg class="w-3.5 h-3.5 text-gray-400 absolute left-3 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                                    <circle cx="11" cy="11" r="8"></circle>
                                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                                </svg>
                                <input id="adj-student-search" type="text" autocomplete="off" placeholder="输入学员姓名或 SN 码搜索..." class="w-full pl-8 pr-14 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-primary">
                                <button type="button" id="adj-student-clear" title="清空搜索" class="hidden absolute right-7 w-5 h-5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 flex items-center justify-center">✕</button>
                                <button type="button" id="adj-student-toggle" title="展开/收起列表" class="absolute right-1.5 w-6 h-6 rounded hover:bg-gray-100 text-gray-500 flex items-center justify-center">
                                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                                        <polyline points="6 9 12 15 18 9"></polyline>
                                    </svg>
                                </button>
                            </div>
                            <div id="adj-student-dropdown" class="hidden absolute left-0 right-0 top-full mt-1 max-h-52 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-lg z-30 divide-y divide-gray-50"></div>
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-gray-700 mb-1">调整数量（正数补发 / 负数扣减）</label>
                            <input id="adj-delta" type="number" value="10" class="w-full px-3 py-2 border border-gray-300 rounded-md font-bold">
                        </div>
                        <div class="flex items-end">
                            <div id="adj-shelf-tip" class="p-2 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-800 w-full"></div>
                        </div>
                    </div>
                </div>
                <div class="px-5 py-3 border-t border-gray-100 bg-gray-50 rounded-b-xl flex justify-end gap-2">
                    <button onclick="closeAdjustLedgerModal()" class="px-4 py-1.5 rounded-md border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-medium">取消</button>
                    <button onclick="saveAdjustLedgerModal()" class="px-4 py-1.5 rounded-md bg-primary hover:bg-primaryHover text-white font-semibold">确认调账</button>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', html);

        const searchEl = document.getElementById('adj-student-search');
        const clearBtn = document.getElementById('adj-student-clear');
        const toggleBtn = document.getElementById('adj-student-toggle');

        searchEl.addEventListener('focus', () => {
            isFiltering = false;
            searchEl.select();
            openAdjStudentDropdown();
        });

        searchEl.addEventListener('input', () => {
            isFiltering = true;
            clearBtn.classList.toggle('hidden', !searchEl.value);
            renderStudentOptions(searchEl.value);
            openAdjStudentDropdown();
        });

        searchEl.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeAdjStudentDropdown();
                searchEl.blur();
            } else if (e.key === 'Enter') {
                const dd = document.getElementById('adj-student-dropdown');
                const firstBtn = dd && !dd.classList.contains('hidden') ? dd.querySelector('button[data-student-id]') : null;
                if (firstBtn) {
                    e.preventDefault();
                    selectAdjStudent(firstBtn.getAttribute('data-student-id'));
                }
            }
        });

        clearBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            isFiltering = true;
            searchEl.value = '';
            clearBtn.classList.add('hidden');
            renderStudentOptions('');
            openAdjStudentDropdown();
            searchEl.focus();
        });

        toggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const dd = document.getElementById('adj-student-dropdown');
            if (dd.classList.contains('hidden')) {
                isFiltering = false;
                renderStudentOptions('');
                openAdjStudentDropdown();
                searchEl.focus();
            } else {
                closeAdjStudentDropdown();
            }
        });
    }

    function renderStudentOptions(keyword) {
        const dd = document.getElementById('adj-student-dropdown');
        if (!dd) return;
        const db = PetAdminDB.getState();
        const kw = (keyword || '').trim().toLowerCase();
        const list = kw
            ? db.students.filter(s => s.studentName.toLowerCase().includes(kw) || s.studentId.toLowerCase().includes(kw))
            : db.students;

        if (!list.length) {
            dd.innerHTML = `<div class="px-3 py-4 text-center text-gray-400">未找到匹配的学员</div>`;
            return;
        }

        dd.innerHTML = list.map(s => {
            const isSelected = s.studentId === selectedStudentId;
            return `
                <button type="button" data-student-id="${s.studentId}" onclick="selectAdjStudent('${s.studentId}')" class="w-full px-3 py-2 text-left flex items-center justify-between transition-colors ${isSelected ? 'bg-primaryLight/70 text-primary font-semibold' : 'hover:bg-slate-50 text-gray-700'}">
                    <span class="truncate">
                        <span class="font-semibold text-gray-900">${escapeHtml(s.studentName)}</span>
                        <span class="ml-1.5 font-mono text-[11px] text-gray-500">(${escapeHtml(s.studentId)})</span>
                    </span>
                    <span class="text-[11px] text-gray-500 font-mono shrink-0 ml-2">当前可用 ${s.carrotsBalance}</span>
                </button>
            `;
        }).join('');
    }

    window.openAdjStudentDropdown = function () {
        const dd = document.getElementById('adj-student-dropdown');
        if (!dd) return;
        const searchEl = document.getElementById('adj-student-search');
        renderStudentOptions(isFiltering && searchEl ? searchEl.value : '');
        dd.classList.remove('hidden');
    };

    window.closeAdjStudentDropdown = function () {
        const dd = document.getElementById('adj-student-dropdown');
        if (dd) dd.classList.add('hidden');
        const db = PetAdminDB.getState();
        const cur = db.students.find(s => s.studentId === selectedStudentId);
        const searchEl = document.getElementById('adj-student-search');
        const clearBtn = document.getElementById('adj-student-clear');
        if (cur && searchEl) {
            searchEl.value = formatStudentLabel(cur);
        }
        if (clearBtn) clearBtn.classList.add('hidden');
        isFiltering = false;
    };

    window.selectAdjStudent = function (studentId) {
        const db = PetAdminDB.getState();
        const target = db.students.find(s => s.studentId === studentId);
        if (!target) return;
        selectedStudentId = target.studentId;
        document.getElementById('adj-student').value = target.studentId;
        document.getElementById('adj-student-search').value = formatStudentLabel(target);
        document.getElementById('adj-student-clear').classList.add('hidden');
        isFiltering = false;
        const dd = document.getElementById('adj-student-dropdown');
        if (dd) dd.classList.add('hidden');
    };

    window.openAdjustLedgerModal = function (defaultStudentId = '') {
        initDom();
        const db = PetAdminDB.getState();
        const target = db.students.find(s => s.studentId === defaultStudentId) || db.students[0];
        selectedStudentId = target ? target.studentId : '';
        document.getElementById('adj-student').value = selectedStudentId;
        document.getElementById('adj-student-search').value = target ? formatStudentLabel(target) : '';
        document.getElementById('adj-student-clear').classList.add('hidden');
        isFiltering = false;
        const dd = document.getElementById('adj-student-dropdown');
        if (dd) dd.classList.add('hidden');

        document.getElementById('adj-delta').value = 10;
        document.getElementById('adj-shelf-tip').innerHTML = `补发默认保质期 <b>${db.carrotConfig.shelfLifeDays} 天</b>；扣减不可超出现有余额。`;
        document.getElementById('adjust-ledger-modal').classList.remove('hidden');
    };

    window.closeAdjustLedgerModal = function () {
        const dd = document.getElementById('adj-student-dropdown');
        if (dd) dd.classList.add('hidden');
        const modal = document.getElementById('adjust-ledger-modal');
        if (modal) modal.classList.add('hidden');
    };

    window.saveAdjustLedgerModal = function () {
        const studentId = document.getElementById('adj-student').value;
        if (!studentId) {
            showToast('请先选择要调账的学员', 'error');
            return;
        }
        const delta = parseInt(document.getElementById('adj-delta').value, 10);
        const remark = delta >= 0 ? '后台手动补发' : '后台手动扣减';
        const res = PetAdminDB.addLedgerAndAdjust({ studentId, delta, remark });
        if (!res.ok) {
            showToast(res.message, 'error');
            return;
        }
        closeAdjustLedgerModal();
        showToast(`调账成功：${res.student.studentName} ${delta > 0 ? '+' : ''}${delta}，当前余额 ${res.student.carrotsBalance}`, 'success');
    };
})();
