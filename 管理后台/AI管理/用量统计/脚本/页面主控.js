/**
 * AI管理/用量统计 - 页面主控与视图渲染脚本 (管理后台/AI管理/用量统计/脚本/页面主控.js)
 */
(function () {
            const urlParams = new URLSearchParams(window.location.search);
            const initTab = urlParams.get('tab');
            const initUserId = urlParams.get('userId') || '';

            window.BillingPageState = {
                activeTab: ['overview', 'users', 'logs'].includes(initTab) ? initTab : 'overview',
                period: '7d',
                moduleCode: '',
                trendMetric: 'tokens',
                userFilters: { planCode: '', keyword: initUserId, sortBy: 'tokens' },
                logFilters: { featureCode: '', keyword: '' }
            };

            window.switchBillingTab = function (tab) {
                BillingPageState.activeTab = tab;
                renderPage();
            };

            window.setBillingPeriod = function (p) {
                BillingPageState.period = p;
                renderPage();
            };

            window.setBillingModule = function (m) {
                BillingPageState.moduleCode = m;
                renderPage();
            };

            window.exportCurrentUsageCSV = function () {
                const db = AiAdminDB.getState();
                const logs = AiAdminDB.filterLogsByPeriod(db.usageLogs, BillingPageState.period, BillingPageState.moduleCode);
                AiAdminDB.exportLogsCSV(logs, `AI用量统计明细_${BillingPageState.period}`);
                showToast(`已导出 ${logs.length} 条 AI 用量明细 CSV`, 'success');
            };

            window.jumpToUserLogs = function (userId) {
                BillingPageState.logFilters.keyword = userId;
                BillingPageState.activeTab = 'logs';
                renderPage();
            };

            window.renderPage = function () {
                const db = AiAdminDB.getState();
                const st = BillingPageState;
                const kpi = AiAdminDB.getOverviewKPIs(st.period, st.moduleCode);
                const periodLogs = AiAdminDB.filterLogsByPeriod(db.usageLogs, st.period, st.moduleCode);

                // 页头全局筛选与操作栏
                const headerActions = document.getElementById('page-header-actions');
                if (headerActions) {
                    headerActions.innerHTML = `
                        <div class="inline-flex rounded-md border border-gray-300 bg-white overflow-hidden text-xs">
                            ${[
                                { k: 'today', l: '今日' },
                                { k: '7d', l: '近 7 天' },
                                { k: '30d', l: '近 30 天' },
                                { k: 'all', l: '全部' }
                            ].map(item => `
                                <button type="button" onclick="setBillingPeriod('${item.k}')" class="px-2.5 py-1.5 font-medium ${st.period === item.k ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-50'}">${item.l}</button>
                            `).join('')}
                        </div>
                        <select onchange="setBillingModule(this.value)" class="border border-gray-300 rounded-md px-2.5 py-1.5 bg-white text-xs text-gray-700">
                            <option value="">全部业务模块</option>
                            ${db.modules.map(m => `<option value="${m.code}" ${st.moduleCode === m.code ? 'selected' : ''}>${escapeHtml(m.name)}</option>`).join('')}
                        </select>
                        <button type="button" onclick="exportCurrentUsageCSV()" class="px-3 py-1.5 bg-white border border-gray-300 hover:border-primary hover:text-primary rounded-md text-xs font-medium transition-colors">
                            导出用量 CSV
                        </button>
                    `;
                }

                const root = document.getElementById('usage-page-root');
                if (!root) return;

                let tabHtml = '';
                if (st.activeTab === 'overview') {
                    tabHtml = BillingOverviewView.render();
                } else if (st.activeTab === 'users') {
                    tabHtml = BillingUsersView.render();
                } else {
                    tabHtml = UsageLogsView.render();
                }

                const activeRatio = kpi.totalUsers > 0 ? Math.round((kpi.activeUsers / kpi.totalUsers) * 100) : 0;

                root.innerHTML = `
                    <!-- 顶部核心用量 KPI 卡片 -->
                    <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                        <div class="bg-white border border-gray-200 rounded-lg px-4 py-3 shadow-2xs">
                            <div class="flex items-center justify-between text-xs text-gray-500">
                                <span>总调用次数</span>
                                <span class="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold text-[10px]">调用频次</span>
                            </div>
                            <div class="mt-1.5 flex items-baseline gap-2">
                                <span class="text-2xl font-bold text-gray-900 font-mono">${kpi.calls}</span>
                                <span class="text-xs text-gray-500">次 · 活跃 <b class="text-gray-800">${kpi.activeUsers}</b>/${kpi.totalUsers} 人 (${activeRatio}%)</span>
                            </div>
                            <div class="mt-1 text-[11px] text-gray-400 font-mono">
                                人均调用 ${kpi.avgCallsPerUser} 次
                            </div>
                        </div>

                        <div class="bg-white border border-gray-200 rounded-lg px-4 py-3 shadow-2xs">
                            <div class="flex items-center justify-between text-xs text-gray-500">
                                <span>总 Token 消耗量</span>
                                <span class="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold text-[10px]">Input / Output</span>
                            </div>
                            <div class="mt-1.5 flex items-baseline gap-2">
                                <span class="text-2xl font-bold text-indigo-700 font-mono">${AiUsageUtils.formatTokens(kpi.totalTokens)}</span>
                                <span class="text-xs text-gray-500">Tokens</span>
                            </div>
                            <div class="mt-1 text-[11px] text-gray-400 font-mono">
                                输入 ${AiUsageUtils.formatTokens(kpi.promptTokens)} · 输出 ${AiUsageUtils.formatTokens(kpi.completionTokens)}
                            </div>
                        </div>

                        <div class="bg-white border border-gray-200 rounded-lg px-4 py-3 shadow-2xs">
                            <div class="flex items-center justify-between text-xs text-gray-500">
                                <span>累计有效使用时长</span>
                                <span class="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 font-semibold text-[10px]">防挂机口径</span>
                            </div>
                            <div class="mt-1.5 flex items-baseline gap-2">
                                <span class="text-2xl font-bold text-purple-700 font-mono">${AiUsageUtils.formatDuration(kpi.durationSec)}</span>
                            </div>
                            <div class="mt-1 text-[11px] text-gray-400 font-mono">
                                单次平均 ${AiUsageUtils.formatDuration(kpi.avgDurationPerCall)}
                            </div>
                        </div>

                        <div class="bg-white border border-gray-200 rounded-lg px-4 py-3 shadow-2xs">
                            <div class="flex items-center justify-between text-xs text-gray-500">
                                <span>人均 Token 消耗强度</span>
                                <span class="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold text-[10px]">活跃均值</span>
                            </div>
                            <div class="mt-1.5 flex items-baseline gap-2">
                                <span class="text-2xl font-bold text-gray-900 font-mono">${AiUsageUtils.formatTokens(kpi.avgTokensPerUser)}</span>
                                <span class="text-xs text-gray-500">Tokens / 人</span>
                            </div>
                            <div class="mt-1 text-[11px] text-gray-400">
                                按当前周期内实际有调用记录的学员统计
                            </div>
                        </div>
                    </div>

                    <!-- 主工作区卡片 -->
                    <div class="bg-white border border-gray-200 rounded-lg shadow-2xs overflow-hidden">
                        <div class="px-4 py-2.5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2 bg-white">
                            <div class="flex flex-wrap items-center gap-1 bg-gray-100 p-1 rounded-lg text-xs">
                                <button type="button" onclick="switchBillingTab('overview')" class="px-3.5 py-1.5 rounded-md font-semibold transition-colors ${st.activeTab === 'overview' ? 'bg-white text-primary shadow-xs' : 'text-gray-600 hover:text-gray-900'}">
                                    1. 用量总览与功能模块统计
                                </button>
                                <button type="button" onclick="switchBillingTab('users')" class="px-3.5 py-1.5 rounded-md font-semibold transition-colors ${st.activeTab === 'users' ? 'bg-white text-primary shadow-xs' : 'text-gray-600 hover:text-gray-900'}">
                                    2. 用户使用量统计 (${db.users.length})
                                </button>
                                <button type="button" onclick="switchBillingTab('logs')" class="px-3.5 py-1.5 rounded-md font-semibold transition-colors ${st.activeTab === 'logs' ? 'bg-white text-primary shadow-xs' : 'text-gray-600 hover:text-gray-900'}">
                                    3. AI 调用明细流水 (${periodLogs.length})
                                </button>
                            </div>
                            <a href="../使用量管控/使用量管控.html" class="text-xs text-blue-600 hover:text-blue-800 font-medium">
                                ← 返回模块一：调整限额策略
                            </a>
                        </div>

                        <div>${tabHtml}</div>
                    </div>
                `;
            };

            AiAdminLayout.renderLayout('billing');
            AiAdminDB.subscribe(window.renderPage);
            window.renderPage();

            if (initUserId && initTab === 'users') {
                setTimeout(() => {
                    if (typeof openUserUsageDetailModal === 'function') {
                        openUserUsageDetailModal(initUserId);
                    }
                }, 120);
            }
        })();
