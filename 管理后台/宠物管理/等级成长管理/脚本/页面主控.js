/**
 * 宠物管理/等级成长管理 - 页面主控与视图渲染脚本 (管理后台/宠物管理/等级成长管理/脚本/页面主控.js)
 */
function stepMaxLevel(delta) {
            const cur = PetAdminDB.getMaxLevel();
            const next = Math.max(2, Math.min(50, cur + delta));
            if (next === cur) {
                showToast(cur <= 2 ? '最低满级上限为 Lv.2' : '最高等级上限暂支持到 Lv.50', 'warning');
                return;
            }
            const res = PetAdminDB.setMaxLevel(next);
            if (!res.ok) {
                showToast(res.message, 'error');
                renderPage();
                return;
            }
            const extraTip = next > 15 ? '（Lv.16+ 将沿用客户端 Lv.15 满级兜底形象）' : '';
            showToast(`已调整最高等级为 Lv.${next}${extraTip}`, 'success');
        }

        function updateMaxLevel(val) {
            const parsed = parseInt(val, 10);
            if (!Number.isInteger(parsed) || parsed < 2 || parsed > 50) {
                showToast('最高等级请输入 2 ~ 50 之间的整数', 'warning');
                renderPage();
                return;
            }
            const res = PetAdminDB.setMaxLevel(parsed);
            if (!res.ok) {
                showToast(res.message, 'error');
                renderPage();
                return;
            }
            const extraTip = parsed > 15 ? '（Lv.16+ 将沿用客户端 Lv.15 满级兜底形象）' : '';
            showToast(`已调整最高等级为 Lv.${parsed}${extraTip}`, 'success');
        }

        function handleAddNextStage() {
            const res = PetAdminDB.addNextStage();
            if (!res.ok) {
                showToast(res.message, 'warning');
                return;
            }
            showToast(`已新增 Lv${res.stage.fromLevel} → Lv${res.stage.toLevel}，可直接点击编辑积分`, 'success');
        }

        function handleRemoveLastStage() {
            const res = PetAdminDB.removeLastStage();
            if (!res.ok) {
                showToast(res.message, 'warning');
                return;
            }
            showToast(`已移除末级区间 Lv${res.removed.fromLevel} → Lv${res.removed.toLevel}`, 'info');
        }

        function renderPage() {
            const db = PetAdminDB.getState();
            const stages = db.levelStages;
            const growthStages = PetAdminDB.getGrowthStages();
            const triggerMap = new Map(growthStages.filter(g => g.startLevel > 1).map(g => [g.startLevel, g]));
            const maxLevel = PetAdminDB.getMaxLevel();
            const card = document.getElementById('level-page-card');
            if (!card) return;

            card.innerHTML = `
                <!-- 顶部标题与可配置最高等级栏 -->
                <div class="px-4 py-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3 bg-white">
                    <div class="flex items-center gap-2 text-xs">
                        <span class="font-bold text-gray-900 text-sm">亲密度与积分阶梯表</span>
                        <span class="px-2 py-0.5 rounded bg-red-50 text-primary font-semibold border border-red-100">Lv.1 → Lv.${maxLevel}</span>
                        <span class="px-2 py-0.5 rounded bg-slate-100 text-gray-600 font-medium border border-gray-200">共 ${stages.length} 个升级区间</span>
                    </div>

                    <div class="flex flex-wrap items-center gap-2.5 text-xs">
                        <div class="flex items-center gap-2 bg-slate-50 border border-gray-200 rounded-md px-2.5 py-1">
                            <span class="text-gray-600 font-medium">最高等级配置:</span>
                            <div class="inline-flex items-center rounded border border-gray-300 bg-white overflow-hidden">
                                <button type="button" onclick="stepMaxLevel(-1)" class="w-6 h-6 flex items-center justify-center text-gray-600 hover:bg-gray-100 hover:text-primary font-bold">−</button>
                                <span class="pl-1.5 text-[11px] font-bold text-gray-500">Lv.</span>
                                <input type="number" min="2" max="50" value="${maxLevel}" onchange="updateMaxLevel(this.value)" class="w-10 h-6 text-center font-mono font-bold text-gray-900 focus:outline-none">
                                <button type="button" onclick="stepMaxLevel(1)" class="w-6 h-6 flex items-center justify-center text-gray-600 hover:bg-gray-100 hover:text-primary font-bold border-l border-gray-200">+</button>
                            </div>
                        </div>
                        <button type="button" onclick="handleAddNextStage()" class="px-3 py-1.5 bg-primary hover:bg-primaryHover text-white rounded-md font-semibold shadow-2xs transition-colors">
                            + 新增 Lv.${maxLevel}→Lv.${maxLevel + 1}
                        </button>
                    </div>
                </div>

                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse min-w-[1160px] text-xs">
                        <thead class="bg-gray-50 border-b border-gray-200 text-gray-700 font-semibold">
                            <tr>
                                <th class="py-3 px-4 w-32 whitespace-nowrap">等级区间</th>
                                <th class="py-3 px-3 w-44 whitespace-nowrap">宠物成长形态<a href="../形象管理/形象管理.html" class="ml-1 text-[10px] font-normal text-blue-600 hover:underline">配置</a></th>
                                <th class="py-3 px-3 w-28 text-center">新增亲密度点数</th>
                                <th class="py-3 px-4 min-w-[320px]">各亲密度点对应积分（按顺序）</th>
                                <th class="py-3 px-3 w-24 text-right">本段总积分</th>
                                <th class="py-3 px-3 w-28 text-right">本阶段所需天数</th>
                                <th class="py-3 px-3 w-28 text-right">累计总积分</th>
                                <th class="py-3 px-3 w-32 text-right">累计所需学习天数</th>
                                <th class="py-3 px-4 w-28 text-center">操作</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100">
                            ${stages.map((st, idx) => {
                                const isLast = idx === stages.length - 1;
                                const curGrowth = PetAdminDB.getGrowthStageForLevel(st.fromLevel);
                                const evolveTarget = triggerMap.get(st.toLevel);
                                return `
                                    <tr class="hover:bg-red-50/30 transition-colors ${evolveTarget ? 'bg-amber-50/35' : ''}">
                                        <td class="py-3 px-4 whitespace-nowrap">
                                            <span class="inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                                                Lv${st.fromLevel} → Lv${st.toLevel}
                                            </span>
                                        </td>
                                        <td class="py-3 px-3 whitespace-nowrap">
                                            <div class="flex flex-col gap-1">
                                                <span class="text-[11px] font-semibold text-gray-700">${escapeHtml(curGrowth.name)} · ${escapeHtml(curGrowth.formTitle)}</span>
                                                ${evolveTarget ? `
                                                    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-bold w-fit shadow-2xs">
                                                        ✨ 升至Lv.${st.toLevel}长大 → ${escapeHtml(evolveTarget.formTitle)}
                                                    </span>
                                                ` : `<span class="text-[10px] text-gray-400">保持当前形态</span>`}
                                            </div>
                                        </td>
                                        <td class="py-3 px-3 text-center">
                                            <span class="font-mono font-bold text-gray-800 text-sm">${st.intimacyCount}</span>
                                            <span class="text-gray-400 text-[11px] ml-0.5">点</span>
                                        </td>
                                        <td class="py-3 px-4">
                                            <div class="flex flex-wrap gap-1">
                                                ${st.pointCosts.map((pt, i) => `
                                                    <span class="inline-flex items-center px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 border border-gray-200 font-mono text-[11px]">
                                                        <span class="text-gray-400 mr-1 text-[10px]">#${i + 1}</span>${pt}
                                                    </span>
                                                `).join('')}
                                            </div>
                                        </td>
                                        <td class="py-3 px-3 text-right font-mono font-bold text-gray-900">${st.stageTotalPoints.toLocaleString()}</td>
                                        <td class="py-3 px-3 text-right font-mono text-gray-700">${st.stageDays} 天</td>
                                        <td class="py-3 px-3 text-right font-mono font-bold text-orange-600">${st.cumPoints.toLocaleString()}</td>
                                        <td class="py-3 px-3 text-right font-mono font-semibold text-blue-600">${st.cumDays} 天</td>
                                        <td class="py-3 px-4 text-center space-x-2 whitespace-nowrap">
                                            <button onclick="openEditStageModal(${st.stageIndex})" class="text-blue-600 hover:text-blue-800 font-medium">编辑</button>
                                            ${isLast && stages.length > 1 ? `<button onclick="handleRemoveLastStage()" class="text-red-500 hover:text-red-700 font-medium">删除</button>` : ''}
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }

        PetLayout.renderLayout('level');
        PetAdminDB.subscribe(renderPage);
        renderPage();
