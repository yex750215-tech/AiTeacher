/**
 * AI管理/满意度管理 - 页面主控与双端同步脚本 (管理后台/AI管理/满意度管理/脚本/页面主控.js)
 */
(function () {
    'use strict';

    const urlParams = new URLSearchParams(window.location.search);
    const initTab = urlParams.get('tab');

    window.SatPageState = {
        activeTab: ['overview', 'list'].includes(initTab) ? initTab : 'overview',
        period: '7d',
        subject: '',
        listFilters: {
            vote: '',
            status: '',
            reason: '',
            keyword: ''
        },
        selectedIds: []
    };

    window.switchSatTab = function (tab) {
        SatPageState.activeTab = tab;
        renderPage();
    };

    window.setSatPeriod = function (p) {
        SatPageState.period = p;
        SatPageState.selectedIds = [];
        renderPage();
    };

    window.setSatSubject = function (subj) {
        SatPageState.subject = subj;
        SatPageState.selectedIds = [];
        renderPage();
    };

    window.jumpToPendingTickets = function () {
        SatPageState.activeTab = 'list';
        SatPageState.listFilters.vote = 'dislike';
        SatPageState.listFilters.status = 'pending';
        renderPage();
    };

    window.manualSyncSatisfaction = async function () {
        HwSatisfactionDB.reloadFromLocalStorage(true);
        const res = await HwSatisfactionDB.syncFromServer(true);
        renderPage();
        showToast(res.serverConnected ? '已与本地服务及平板端实时同步' : '已从本地缓存刷新最新评价数据', 'success');
    };

    window.exportSatisfactionCSV = function () {
        const list = SatListView.getFilteredList();
        HwSatisfactionDB.exportCSV(list, `批改满意度反馈_${SatPageState.period}`);
        showToast(`已导出 ${list.length} 条批改满意度记录 CSV`, 'success');
    };

    window.renderPage = function () {
        const db = HwSatisfactionDB.getState();
        const st = SatPageState;
        const kpi = HwSatisfactionDB.getKPIs(st.period, st.subject);
        const subjects = HwSatisfactionDB.getSubjectsList();
        const filteredList = SatListView.getFilteredList();
        const online = HwSatisfactionDB.isServerConnected();

        const headerActions = document.getElementById('page-header-actions');
        if (headerActions) {
            headerActions.innerHTML = `
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium ${online ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-gray-200 bg-white text-gray-500'}" title="平板端点击满意/不满意后，支持通过本地服务与同源缓存同步至此页面">
                    <span class="w-1.5 h-1.5 rounded-full ${online ? 'bg-emerald-500' : 'bg-amber-400'}"></span>
                    ${online ? '服务端实时同步' : '本地缓存同步'}
                </span>
                <div class="inline-flex rounded-md border border-gray-300 bg-white overflow-hidden text-xs">
                    ${[
                        { k: 'today', l: '今日' },
                        { k: '7d', l: '近 7 天' },
                        { k: '30d', l: '近 30 天' },
                        { k: 'all', l: '全部' }
                    ].map((item) => `
                        <button type="button" onclick="setSatPeriod('${item.k}')" class="px-2.5 py-1.5 font-medium ${st.period === item.k ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-50'}">${item.l}</button>
                    `).join('')}
                </div>
                <select onchange="setSatSubject(this.value)" class="border border-gray-300 rounded-md px-2.5 py-1.5 bg-white text-xs text-gray-700">
                    <option value="">全部学科</option>
                    ${subjects.map((s) => `<option value="${escapeHtml(s)}" ${st.subject === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}
                </select>
                <button type="button" onclick="manualSyncSatisfaction()" class="px-3 py-1.5 bg-white border border-gray-300 hover:border-primary hover:text-primary rounded-md text-xs font-medium transition-colors">
                    ↻ 刷新同步
                </button>
                <button type="button" onclick="exportSatisfactionCSV()" class="px-3 py-1.5 bg-white border border-gray-300 hover:border-primary hover:text-primary rounded-md text-xs font-medium transition-colors">
                    导出反馈 CSV
                </button>
            `;
        }

        const root = document.getElementById('satisfaction-page-root');
        if (!root) return;

        const tabHtml = st.activeTab === 'overview'
            ? SatOverviewView.render()
            : SatListView.render();

        root.innerHTML = `
            <!-- 顶部核心满意度 KPI 卡片 -->
            <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                <div class="bg-white border border-gray-200 rounded-lg px-4 py-3 shadow-2xs">
                    <div class="flex items-center justify-between text-xs text-gray-500">
                        <span>累计收到评价</span>
                        <span class="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold text-[10px]">今日 +${kpi.todayCount}</span>
                    </div>
                    <div class="mt-1.5 flex items-baseline gap-2">
                        <span class="text-2xl font-bold text-gray-900 font-mono">${kpi.total}</span>
                        <span class="text-xs text-gray-500">条 · 满意 <b class="text-emerald-600">${kpi.likeCount}</b> / 不满意 <b class="text-rose-600">${kpi.dislikeCount}</b></span>
                    </div>
                    <div class="mt-1 text-[11px] text-gray-400">覆盖平板作业批改全题型评价</div>
                </div>

                <div class="bg-white border border-gray-200 rounded-lg px-4 py-3 shadow-2xs">
                    <div class="flex items-center justify-between text-xs text-gray-500">
                        <span>批改整体满意度</span>
                        <span class="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold text-[10px]">好评率</span>
                    </div>
                    <div class="mt-1.5 flex items-baseline gap-2">
                        <span class="text-2xl font-bold font-mono ${kpi.satRate >= 70 ? 'text-emerald-600' : kpi.satRate >= 50 ? 'text-amber-600' : 'text-rose-600'}">${kpi.satRate}%</span>
                        <span class="text-xs text-gray-500">(${kpi.likeCount}/${kpi.total || 0})</span>
                    </div>
                    <div class="mt-1.5 w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div class="h-full rounded-full ${kpi.satRate >= 70 ? 'bg-emerald-500' : kpi.satRate >= 50 ? 'bg-amber-500' : 'bg-rose-500'}" style="width:${kpi.satRate}%"></div>
                    </div>
                </div>

                <div onclick="jumpToPendingTickets()" class="bg-white border ${kpi.pendingCount > 0 ? 'border-rose-200 hover:border-rose-400' : 'border-gray-200'} rounded-lg px-4 py-3 shadow-2xs cursor-pointer transition-colors">
                    <div class="flex items-center justify-between text-xs text-gray-500">
                        <span>待处理不满意工单</span>
                        <span class="px-1.5 py-0.5 rounded ${kpi.pendingCount > 0 ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'} font-semibold text-[10px]">${kpi.pendingCount > 0 ? '需教研核查' : '全部清零'}</span>
                    </div>
                    <div class="mt-1.5 flex items-baseline gap-2">
                        <span class="text-2xl font-bold font-mono ${kpi.pendingCount > 0 ? 'text-rose-600' : 'text-emerald-600'}">${kpi.pendingCount}</span>
                        <span class="text-xs text-gray-500">条待处理 · 核查中 <b class="text-amber-600">${kpi.processingCount}</b> 条</span>
                    </div>
                    <div class="mt-1 text-[11px] text-blue-600 font-medium">点击快速定位待处理反馈 →</div>
                </div>

                <div class="bg-white border border-gray-200 rounded-lg px-4 py-3 shadow-2xs">
                    <div class="flex items-center justify-between text-xs text-gray-500">
                        <span>不满意问题闭环率</span>
                        <span class="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 font-semibold text-[10px]">已解决 / 忽略</span>
                    </div>
                    <div class="mt-1.5 flex items-baseline gap-2">
                        <span class="text-2xl font-bold text-purple-700 font-mono">${kpi.closeRate}%</span>
                        <span class="text-xs text-gray-500">已闭环 ${kpi.closedDislike}/${kpi.dislikeCount} 条</span>
                    </div>
                    <div class="mt-1 text-[11px] text-gray-500 truncate">
                        首要痛点：${kpi.topReason && kpi.topReason.count > 0 ? `<b class="text-gray-800">${escapeHtml(kpi.topReason.reason)}</b> (${kpi.topReason.count}次)` : '暂无不满意项'}
                    </div>
                </div>
            </div>

            <!-- 主工作区卡片 -->
            <div class="bg-white border border-gray-200 rounded-lg shadow-2xs overflow-hidden">
                <div class="px-4 py-2.5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2 bg-white">
                    <div class="flex flex-wrap items-center gap-1 bg-gray-100 p-1 rounded-lg text-xs">
                        <button type="button" onclick="switchSatTab('overview')" class="px-3.5 py-1.5 rounded-md font-semibold transition-colors ${st.activeTab === 'overview' ? 'bg-white text-primary shadow-xs' : 'text-gray-600 hover:text-gray-900'}">
                            1. 满意度总览与归因分析
                        </button>
                        <button type="button" onclick="switchSatTab('list')" class="px-3.5 py-1.5 rounded-md font-semibold transition-colors ${st.activeTab === 'list' ? 'bg-white text-primary shadow-xs' : 'text-gray-600 hover:text-gray-900'}">
                            2. 评价明细与工单处理 (${filteredList.length})
                        </button>
                    </div>
                    <div class="flex items-center gap-3 text-[11px] text-gray-400">
                        <span>最近更新：${escapeHtml(db.updatedAt || '-')}</span>
                        <a href="../../../前端/AI老师/作业批改/index.html" target="_blank" class="text-blue-600 hover:text-blue-800 font-medium">前往平板端作业批改体验 →</a>
                    </div>
                </div>

                <div>${tabHtml}</div>
            </div>
        `;
    };

    AiAdminLayout.renderLayout('satisfaction');
    HwSatisfactionDB.subscribe(window.renderPage);
    window.renderPage();
    HwSatisfactionDB.syncFromServer();

    window.addEventListener('storage', (e) => {
        if (e.key === 'weixue_hw_satisfaction_db_v1') {
            HwSatisfactionDB.reloadFromLocalStorage();
        }
    });
    window.addEventListener('focus', () => {
        HwSatisfactionDB.reloadFromLocalStorage(true);
        HwSatisfactionDB.syncFromServer();
    });
})();
