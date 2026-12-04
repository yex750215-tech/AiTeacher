/**
 * 宠物管理/积分明细统计 - 页面主控与视图渲染脚本 (管理后台/宠物管理/积分明细统计/脚本/页面主控.js)
 */
let activeTab = 'ledger';
        let filters = { studentKeyword: '', type: '', channel: '' };

        const TYPE_MAP = {
            EARN: { label: '获取入账', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
            FEED: { label: '投喂消耗', cls: 'bg-orange-50 text-orange-700 border-orange-200' },
            REDEEM_OUTFIT: { label: '装扮兑换', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
            EXPIRE: { label: '7天过期回收', cls: 'bg-gray-100 text-gray-600 border-gray-300' },
            ADMIN_ADJUST: { label: '后台调账', cls: 'bg-blue-50 text-blue-700 border-blue-200' }
        };

        function switchTab(t) { activeTab = t; renderPage(); }
        function setFilter(k, v) { filters[k] = v; renderPage(); }
        function resetFilters() { filters = { studentKeyword: '', type: '', channel: '' }; renderPage(); }
        function filterByStudent(studentId) { filters.studentKeyword = studentId; activeTab = 'ledger'; renderPage(); }

        function exportCSV() {
            const ledger = PetAdminDB.getState().ledger;
            const headers = ['流水号', 'SN码', '学员姓名', '类型', '渠道', '变动数量', '变动后余额', '等级', '过期时间', '说明', '时间'];
            const rows = ledger.map(tx => [tx.id, tx.studentId, tx.studentName, tx.type, tx.channelLabel, tx.delta, tx.balanceAfter, tx.levelAfter, tx.expireAt, `"${(tx.remark || '').replace(/"/g, '""')}"`, tx.createdAt]);
            const csv = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `宠物积分胡萝卜明细_${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            URL.revokeObjectURL(url);
            showToast('已导出积分与胡萝卜明细 CSV 文件', 'success');
        }

        function renderPage() {
            const db = PetAdminDB.getState();
            const students = db.students;
            const ledger = db.ledger;

            const body = document.getElementById('ledger-page-body');
            if (!body) return;

            body.innerHTML = `
                <div class="bg-white border border-gray-200 rounded-lg shadow-2xs overflow-hidden">
                    <div class="px-4 py-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
                        <div class="flex items-center space-x-1 bg-gray-100 p-1 rounded-lg text-xs">
                            <button onclick="switchTab('ledger')" class="px-3.5 py-1.5 rounded-md font-semibold ${activeTab === 'ledger' ? 'bg-white text-primary shadow-xs' : 'text-gray-600 hover:text-gray-900'}">积分与胡萝卜收支明细 (${ledger.length})</button>
                            <button onclick="switchTab('students')" class="px-3.5 py-1.5 rounded-md font-semibold ${activeTab === 'students' ? 'bg-white text-primary shadow-xs' : 'text-gray-600 hover:text-gray-900'}">学员资产与成长台账 (${students.length})</button>
                        </div>
                        <div class="flex items-center gap-2 text-xs">
                            <button onclick="openAdjustLedgerModal()" class="px-3 py-1.5 bg-white border border-gray-300 hover:border-primary hover:text-primary rounded-md font-medium">手动补发 / 扣减</button>
                            <button onclick="exportCSV()" class="px-3 py-1.5 bg-white border border-gray-300 hover:border-orange-500 hover:text-orange-600 rounded-md font-medium">导出明细 CSV</button>
                        </div>
                    </div>

                    ${activeTab === 'ledger' ? renderLedgerTable(ledger) : renderStudentsTable(students, db)}
                </div>
            `;
        }

        function renderLedgerTable(ledger) {
            const list = ledger.filter(tx => {
                if (filters.type && tx.type !== filters.type) return false;
                if (filters.channel && tx.channel !== filters.channel) return false;
                if (filters.studentKeyword) {
                    const kw = filters.studentKeyword.toLowerCase();
                    if (!tx.studentName.toLowerCase().includes(kw) && !tx.studentId.toLowerCase().includes(kw) && !tx.remark.toLowerCase().includes(kw)) return false;
                }
                return true;
            });

            return `
                <div class="px-4 py-2.5 border-b border-gray-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div class="flex flex-wrap items-center gap-2">
                        <select onchange="setFilter('type', this.value)" class="border border-gray-300 rounded-md px-2.5 py-1.5 bg-white text-gray-700">
                            <option value="">全部变动类型</option>
                            ${Object.entries(TYPE_MAP).map(([k, v]) => `<option value="${k}" ${filters.type === k ? 'selected' : ''}>${v.label}</option>`).join('')}
                        </select>
                        <select onchange="setFilter('channel', this.value)" class="border border-gray-300 rounded-md px-2.5 py-1.5 bg-white text-gray-700">
                            <option value="">全部业务渠道</option>
                            <option value="quiz" ${filters.channel === 'quiz' ? 'selected' : ''}>做题练习（已开放）</option>
                            <option value="word" ${filters.channel === 'word' ? 'selected' : ''}>背单词（未开发）</option>
                            <option value="oral" ${filters.channel === 'oral' ? 'selected' : ''}>口语练习（未开发）</option>
                            <option value="feed" ${filters.channel === 'feed' ? 'selected' : ''}>投喂消费</option>
                            <option value="outfit" ${filters.channel === 'outfit' ? 'selected' : ''}>装扮兑换</option>
                            <option value="system" ${filters.channel === 'system' ? 'selected' : ''}>7天过期回收</option>
                            <option value="admin" ${filters.channel === 'admin' ? 'selected' : ''}>后台调账</option>
                        </select>
                        <div class="flex items-center">
                            <input id="ledger-search" type="text" value="${escapeHtml(filters.studentKeyword)}" onkeydown="if(event.key==='Enter') setFilter('studentKeyword', this.value)" placeholder="搜索SN码、姓名、备注..." class="w-52 px-3 py-1.5 border border-gray-300 rounded-l-md bg-white">
                            <button onclick="setFilter('studentKeyword', document.getElementById('ledger-search').value)" class="px-3 py-1.5 bg-gray-100 border border-l-0 border-gray-300 rounded-r-md hover:bg-gray-200 font-medium">查询</button>
                        </div>
                        <button onclick="resetFilters()" class="px-2 py-1 text-gray-500 hover:text-primary">重置</button>
                    </div>
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse min-w-[820px] text-xs">
                        <thead class="bg-gray-50 border-b border-gray-200 text-gray-700 font-semibold">
                            <tr>
                                <th class="py-3 px-4 w-36">流水号 / 时间</th>
                                <th class="py-3 px-3 w-24">学员姓名</th>
                                <th class="py-3 px-3 w-28">SN码</th>
                                <th class="py-3 px-3 w-20">宠物等级</th>
                                <th class="py-3 px-3 w-28">变动类型</th>
                                <th class="py-3 px-3 w-28">渠道来源</th>
                                <th class="py-3 px-3 w-24 text-right">积分/萝卜</th>
                                <th class="py-3 px-3 w-28 text-right">变动后余额</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100">
                            ${list.length ? list.map(tx => {
                                const tMeta = TYPE_MAP[tx.type] || TYPE_MAP.EARN;
                                const isPos = tx.delta > 0;
                                return `
                                    <tr class="hover:bg-gray-50/80">
                                        <td class="py-3 px-4"><div class="font-mono text-[11px] font-semibold text-gray-800">${tx.id}</div><div class="text-[10px] text-gray-400 mt-0.5">${tx.createdAt}</div></td>
                                        <td class="py-3 px-3 font-bold text-gray-900">${escapeHtml(tx.studentName)}</td>
                                        <td class="py-3 px-3 font-mono text-gray-600">${tx.studentId}</td>
                                        <td class="py-3 px-3 font-mono font-semibold text-indigo-600">Lv.${tx.levelAfter}</td>
                                        <td class="py-3 px-3"><span class="px-2 py-0.5 rounded border text-[11px] font-semibold ${tMeta.cls}">${tMeta.label}</span></td>
                                        <td class="py-3 px-3 text-gray-700 font-medium">${escapeHtml(tx.channelLabel)}</td>
                                        <td class="py-3 px-3 text-right font-mono font-bold text-sm ${isPos ? 'text-emerald-600' : 'text-rose-600'}">${isPos ? '+' + tx.delta : tx.delta}</td>
                                        <td class="py-3 px-3 text-right font-mono font-semibold text-gray-800">${tx.balanceAfter}</td>
                                    </tr>
                                `;
                            }).join('') : `<tr><td colspan="8" class="py-12 text-center text-gray-400">暂无匹配流水记录</td></tr>`}
                        </tbody>
                    </table>
                </div>
            `;
        }

        function renderStudentsTable(students, db) {
            return `
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse min-w-[1050px] text-xs">
                        <thead class="bg-gray-50 border-b border-gray-200 text-gray-700 font-semibold">
                            <tr>
                                <th class="py-3 px-4 w-44">学员信息 & 宠物昵称</th>
                                <th class="py-3 px-3 w-52">当前等级与亲密度进度</th>
                                <th class="py-3 px-3 w-32 text-right">可用萝卜 / 临期</th>
                                <th class="py-3 px-3 w-28 text-center">今日投喂</th>
                                <th class="py-3 px-3 w-36">累计获取 / 消耗</th>
                                <th class="py-3 px-3 w-40">当前场景 & 伙伴</th>
                                <th class="py-3 px-4 w-36 text-center">操作</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100">
                            ${students.map(stu => {
                                const prog = PetAdminDB.getStudentProgressDetail(stu);
                                const scene = db.scenes.find(s => s.id === stu.currentSceneId);
                                const partner = stu.currentPartnerId ? db.partners.find(p => p.id === stu.currentPartnerId) : null;
                                const dailySuggested = db.carrotConfig.dailySuggestedFeed || db.carrotConfig.dailyFeedCap || 100;
                                return `
                                    <tr class="hover:bg-gray-50/80">
                                        <td class="py-3 px-4"><div class="font-bold text-gray-900">${escapeHtml(stu.studentName)} <span class="font-mono text-[10px] text-gray-400">${stu.studentId}</span></div><div class="text-[11px] text-gray-500 mt-0.5">${escapeHtml(stu.grade)} · 宠物【${escapeHtml(stu.petName)}】</div></td>
                                        <td class="py-3 px-3">
                                            <div class="flex items-center justify-between mb-1"><span class="font-bold ${prog.isMax ? 'text-amber-600' : 'text-primary'}">${prog.stageLabel}</span><span class="text-[10px] font-mono text-gray-500">${prog.intimacyProgressText} (${prog.nodeProgressText})</span></div>
                                            <div class="w-full h-2 bg-gray-100 rounded-full overflow-hidden"><div class="h-full ${prog.isMax ? 'bg-amber-500' : 'bg-orange-500'}" style="width:${prog.nodePercent}%"></div></div>
                                        </td>
                                        <td class="py-3 px-3 text-right font-mono"><div class="font-bold text-gray-900">${stu.carrotsBalance} 🥕</div>${stu.expiringWithin48h > 0 ? `<div class="text-[10px] text-rose-600 font-semibold">${stu.expiringWithin48h} 根临期(&lt;48h)</div>` : `<div class="text-[10px] text-gray-400">无临期</div>`}</td>
                                        <td class="py-3 px-3 text-center"><span class="px-2 py-0.5 rounded font-mono font-semibold ${stu.feedToday >= dailySuggested ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-gray-100 text-gray-700'}">${stu.feedToday}/${dailySuggested}</span></td>
                                        <td class="py-3 px-3 font-mono text-[11px]"><div class="text-emerald-600">获 +${stu.totalPointsEarned.toLocaleString()}</div><div class="text-gray-500">喂 ${stu.totalCarrotsFed.toLocaleString()} · 过 ${stu.totalCarrotsExpired}</div></td>
                                        <td class="py-3 px-3 text-[11px]"><div class="text-gray-800 font-medium">场景：${scene ? escapeHtml(scene.name) : '默认'}</div><div class="text-gray-500">伙伴：${partner ? escapeHtml(partner.name) : '休息中'}</div></td>
                                        <td class="py-3 px-4 text-center space-x-2"><button onclick="filterByStudent('${stu.studentId}')" class="text-blue-600 hover:text-blue-800 font-medium">查明细</button><button onclick="openAdjustLedgerModal('${stu.studentId}')" class="text-primary hover:text-primaryHover font-medium">调账</button></td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }

        PetLayout.renderLayout('ledger');
        PetAdminDB.subscribe(renderPage);
        renderPage();
