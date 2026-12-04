/**
 * AI管理/使用量管控 - 页面主控与视图渲染脚本 (管理后台/AI管理/使用量管控/脚本/页面主控.js)
 */
(function () {
            const urlParams = new URLSearchParams(window.location.search);
            const initTab = urlParams.get('tab');

            window.ControlPageState = {
                activeTab: ['policies', 'users', 'catalog', 'groups'].includes(initTab) ? initTab : 'policies',
                policyFilters: { moduleCode: '', planCode: '', cycleType: '', keyword: '' },
                userFilters: { period: 'today', planCode: '', status: '', keyword: '' },
                catalogFilterModule: ''
            };

            window.switchControlTab = function (tab) {
                ControlPageState.activeTab = tab;
                renderPage();
            };

            window.renderPage = function () {
                const db = AiAdminDB.getState();

                // 页头快捷操作按钮
                const headerActions = document.getElementById('page-header-actions');
                if (headerActions) {
                    headerActions.innerHTML = `
                        <button type="button" onclick="openAddModuleFeatureModal('feature')" class="px-3 py-1.5 bg-white border border-gray-300 hover:border-primary hover:text-primary rounded-md text-xs font-medium transition-colors">
                            + 接入模块 / 功能
                        </button>
                        <button type="button" onclick="openEditPolicyModal('')" class="px-3.5 py-1.5 bg-primary hover:bg-primaryHover text-white rounded-md text-xs font-semibold shadow-2xs transition-colors">
                            + 新建管控策略
                        </button>
                    `;
                }

                const root = document.getElementById('control-page-root');
                if (!root) return;

                const tab = ControlPageState.activeTab;
                let tabContentHtml = '';
                if (tab === 'policies') {
                    tabContentHtml = ControlPoliciesView.render();
                } else if (tab === 'users') {
                    tabContentHtml = ControlUsersView.render();
                } else if (tab === 'catalog') {
                    tabContentHtml = ControlCatalogView.render();
                } else {
                    tabContentHtml = ControlUserGroupsView.render();
                }

                const groups = AiAdminDB.getUserGroups();

                root.innerHTML = `
                    <!-- 主工作区卡片（四大功能页签） -->
                    <div class="bg-white border border-gray-200 rounded-lg shadow-2xs overflow-hidden">
                        <div class="px-4 py-2.5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2 bg-white">
                            <div class="flex flex-wrap items-center gap-1 bg-gray-100 p-1 rounded-lg text-xs">
                                <button type="button" onclick="switchControlTab('policies')" class="px-3.5 py-1.5 rounded-md font-semibold transition-colors ${tab === 'policies' ? 'bg-white text-primary shadow-xs' : 'text-gray-600 hover:text-gray-900'}">
                                    1. 配额与时间管控策略 (${db.policies.length})
                                </button>
                                <button type="button" onclick="switchControlTab('users')" class="px-3.5 py-1.5 rounded-md font-semibold transition-colors ${tab === 'users' ? 'bg-white text-primary shadow-xs' : 'text-gray-600 hover:text-gray-900'}">
                                    2. 用户使用率与时长监控 (${db.users.length})
                                </button>
                                <button type="button" onclick="switchControlTab('catalog')" class="px-3.5 py-1.5 rounded-md font-semibold transition-colors ${tab === 'catalog' ? 'bg-white text-primary shadow-xs' : 'text-gray-600 hover:text-gray-900'}">
                                    3. 业务模块与功能目录 (${db.modules.length} 模块 / ${db.features.length} 功能)
                                </button>
                                <button type="button" onclick="switchControlTab('groups')" class="px-3.5 py-1.5 rounded-md font-semibold transition-colors ${tab === 'groups' ? 'bg-white text-primary shadow-xs' : 'text-gray-600 hover:text-gray-900'}">
                                    4. 用户分类管理 (${groups.length} 类)
                                </button>
                            </div>
                            <div class="text-[11px] text-gray-400">
                                多策略裁决：跨粒度同时生效（AND）· 同粒度默认从严优先（可在「策略/用户分类」页切换）
                            </div>
                        </div>

                        <div>${tabContentHtml}</div>
                    </div>
                `;
            };

            AiAdminLayout.renderLayout('control');
            AiAdminDB.subscribe(window.renderPage);
            window.renderPage();
        })();
