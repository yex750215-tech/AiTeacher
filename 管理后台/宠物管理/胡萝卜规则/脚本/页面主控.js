/**
 * 宠物管理/胡萝卜规则 - 页面主控与视图渲染脚本 (管理后台/宠物管理/胡萝卜规则/脚本/页面主控.js)
 */
function syncHeartUnitPreview(val) {
            const suggested = Math.max(5, parseInt(val, 10) || 100);
            const heartUnit = Number((suggested / 5).toFixed(2));
            const heartInput = document.getElementById('cfg-heart-unit');
            const heartTip = document.getElementById('cfg-heart-tip');
            if (heartInput) heartInput.value = heartUnit;
            if (heartTip) heartTip.textContent = `建议投喂 ÷ 5（5 颗 = ${suggested}）`;
        }

        function renderPage() {
            const db = PetAdminDB.getState();
            const cfg = db.carrotConfig;
            const suggestedFeed = cfg.dailySuggestedFeed ?? cfg.dailyFeedCap ?? 100;
            const heartUnit = Number((suggestedFeed / 5).toFixed(2));

            const headerActions = document.getElementById('page-header-actions');
            if (headerActions) {
                headerActions.innerHTML = `<button onclick="saveCarrotRules()" class="px-4 py-1.5 bg-primary hover:bg-primaryHover text-white rounded-md text-xs font-semibold shadow-xs transition-colors">保存</button>`;
            }

            const body = document.getElementById('carrot-page-body');
            if (!body) return;

            body.innerHTML = `
                <!-- 1. 获取渠道配置 -->
                <div class="bg-white border border-gray-200 rounded-lg shadow-2xs overflow-hidden">
                    <div class="px-4 py-2.5 border-b border-gray-100 flex items-center justify-between gap-2">
                        <h3 class="font-bold text-gray-900 text-sm">胡萝卜获取渠道配置</h3>
                        <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                            已上线渠道：${cfg.channels.filter(c => c.devStatus === 'developed' && c.enabled).length} / ${cfg.channels.length}
                        </span>
                    </div>

                    <div class="p-3.5 grid grid-cols-1 md:grid-cols-3 gap-3">
                        ${cfg.channels.map(ch => {
                            const isDev = ch.devStatus === 'developed';
                            return `
                                <div class="border rounded-xl p-3.5 flex flex-col justify-between ${isDev ? 'border-emerald-200 bg-emerald-50/20' : 'border-gray-200 bg-gray-50/80 opacity-85'}">
                                    <div>
                                        <div class="flex items-start justify-between gap-2">
                                            <div class="flex items-center gap-2.5">
                                                <div class="w-10 h-10 rounded-lg bg-white border border-gray-200 p-1 shrink-0 ${!isDev ? 'grayscale opacity-70' : ''}">
                                                    <img src="${PetAdminDB.resolveAssetUrl(ch.icon)}" class="w-full h-full object-contain" alt="${escapeHtml(ch.name)}">
                                                </div>
                                                <div>
                                                    <div class="flex items-center gap-1.5">
                                                        <h4 class="font-bold text-gray-900 text-sm">${escapeHtml(ch.name)}</h4>
                                                        ${isDev
                                                            ? '<span class="px-1.5 py-0.5 text-[10px] font-bold rounded bg-emerald-100 text-emerald-700">已开发</span>'
                                                            : '<span class="px-1.5 py-0.5 text-[10px] font-bold rounded bg-gray-200 text-gray-600">未开发</span>'
                                                        }
                                                    </div>
                                                    <div class="text-[11px] text-gray-500 mt-0.5">渠道编码：<code>${ch.code}</code></div>
                                                </div>
                                            </div>
                                            <label class="relative inline-flex items-center ${isDev ? 'cursor-pointer' : 'cursor-not-allowed'}" title="${isDev ? '切换渠道启用状态' : '该模块尚未开发完成，暂不可开启'}">
                                                <input type="checkbox" class="sr-only peer" ${ch.enabled ? 'checked' : ''} ${!isDev ? 'disabled' : ''} onchange="toggleChannel('${ch.id}', this.checked)">
                                                <div class="w-9 h-5 bg-gray-300 rounded-full peer peer-checked:bg-emerald-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4"></div>
                                            </label>
                                        </div>

                                        <div class="mt-2.5 pt-2.5 border-t border-gray-200/70 grid grid-cols-2 gap-2 text-xs">
                                            <div class="bg-white px-2.5 py-1.5 rounded border border-gray-200/80">
                                                <div class="text-[10px] text-gray-400">单次奖励</div>
                                                <div class="font-bold text-gray-800 mt-0.5">${escapeHtml(ch.unitLabel)} → +${ch.rewardPerUnit}</div>
                                            </div>
                                            <div class="bg-white px-2.5 py-1.5 rounded border border-gray-200/80">
                                                <div class="text-[10px] text-gray-400">每日获取上限</div>
                                                <div class="font-bold text-gray-800 mt-0.5">${ch.dailyCap} 根/天</div>
                                            </div>
                                        </div>
                                    </div>

                                    <div class="mt-2.5 flex items-center justify-end text-xs">
                                        ${isDev
                                            ? `<button onclick="openEditChannelModal('${ch.id}')" class="px-2.5 py-1 rounded border border-gray-300 bg-white hover:border-primary hover:text-primary font-medium">配置规则</button>`
                                            : `<button type="button" disabled title="该模块尚未开发完成，暂不可配置" class="px-2.5 py-1 rounded border border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed font-medium">配置规则</button>`
                                        }
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>

                <!-- 2. 投喂与保质期规则配置 -->
                <div class="bg-white border border-gray-200 rounded-lg shadow-2xs overflow-hidden">
                    <div class="px-4 py-2.5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
                        <h3 class="font-bold text-gray-900 text-sm">投喂与保质期规则</h3>
                        <span class="text-[11px] text-gray-400">投喂进度每日 00:00 (UTC+8) 重置 · 保质期 ${cfg.shelfLifeDays} 天</span>
                    </div>

                    <div class="p-4 space-y-3">
                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                            <div>
                                <label class="block text-gray-600 font-medium mb-1">每日建议投喂</label>
                                <div class="flex items-center border border-gray-300 rounded-md overflow-hidden bg-white focus-within:border-primary">
                                    <input id="cfg-daily-suggested-feed" type="number" min="5" max="1000" value="${suggestedFeed}" oninput="syncHeartUnitPreview(this.value)" class="w-full min-w-0 px-3 py-1.5 font-bold focus:outline-none">
                                    <span class="px-2.5 py-1.5 bg-gray-50 border-l border-gray-200 text-[11px] text-gray-500 shrink-0">根/天</span>
                                </div>
                                <p class="text-[11px] text-gray-400 mt-1">满额后仍可继续投喂</p>
                            </div>
                            <div>
                                <label class="block text-gray-600 font-medium mb-1">单颗爱心对应投喂值</label>
                                <div class="flex items-center border border-gray-200 rounded-md overflow-hidden bg-gray-100">
                                    <input id="cfg-heart-unit" type="text" readonly value="${heartUnit}" class="w-full min-w-0 px-3 py-1.5 font-bold bg-gray-100 text-gray-700 cursor-not-allowed focus:outline-none">
                                    <span class="px-2.5 py-1.5 bg-gray-100 border-l border-gray-200 text-[11px] text-gray-500 shrink-0">根/颗</span>
                                </div>
                                <p id="cfg-heart-tip" class="text-[11px] text-gray-400 mt-1">建议投喂 ÷ 5（5 颗 = ${suggestedFeed}）</p>
                            </div>
                            <div>
                                <label class="block text-gray-600 font-medium mb-1">快捷批量投喂数量</label>
                                <div class="flex items-center border border-gray-300 rounded-md overflow-hidden bg-white focus-within:border-primary">
                                    <input id="cfg-batch-count" type="number" min="2" max="20" value="${cfg.batchFeedCount}" class="w-full min-w-0 px-3 py-1.5 font-bold focus:outline-none">
                                    <span class="px-2.5 py-1.5 bg-gray-50 border-l border-gray-200 text-[11px] text-gray-500 shrink-0">根/次</span>
                                </div>
                                <p class="text-[11px] text-gray-400 mt-1">对应客户端「一键喂 N 个」</p>
                            </div>
                            <div>
                                <label class="block text-gray-600 font-medium mb-1">胡萝卜保质期</label>
                                <div class="flex items-center border border-gray-300 rounded-md overflow-hidden bg-white focus-within:border-primary">
                                    <input id="cfg-shelf-life" type="number" min="1" max="90" value="${cfg.shelfLifeDays}" class="w-full min-w-0 px-3 py-1.5 font-bold focus:outline-none">
                                    <span class="px-2.5 py-1.5 bg-gray-50 border-l border-gray-200 text-[11px] text-gray-500 shrink-0">天</span>
                                </div>
                                <p class="text-[11px] text-gray-400 mt-1">修改仅对新发放批次生效</p>
                            </div>
                        </div>

                        <div class="border border-gray-200/80 rounded-lg px-3.5 py-2.5 bg-slate-50 text-[11px] text-gray-600 leading-relaxed">
                            <span class="font-semibold text-gray-800">FIFO 扣减与惰性过期流转：</span>每笔做题入账生成独立批次（<code>expireAt = +${cfg.shelfLifeDays}d</code>）。投喂/兑换优先扣除最早到期批次；操作前先执行惰性过期校验并记 <code>EXPIRE</code> 流水，防止过期萝卜被误扣。
                        </div>
                    </div>
                </div>
            `;
        }

        function toggleChannel(id, checked) {
            const ch = PetAdminDB.getState().carrotConfig.channels.find(c => c.id === id);
            if (!ch) return;
            if (ch.devStatus !== 'developed') {
                showToast(`【${ch.name}】尚未开发完成，禁止开启获取渠道`, 'error');
                renderPage();
                return;
            }
            ch.enabled = checked;
            PetAdminDB.save();
            showToast(`已${checked ? '开启' : '暂停'}【${ch.name}】胡萝卜获取渠道`, 'success');
        }

        function saveCarrotRules() {
            const cfg = PetAdminDB.getState().carrotConfig;
            const suggested = Math.max(5, parseInt(document.getElementById('cfg-daily-suggested-feed').value, 10) || 100);
            cfg.dailySuggestedFeed = suggested;
            cfg.dailyFeedCap = suggested;
            cfg.heartUnitCost = Number((suggested / 5).toFixed(2));
            cfg.batchFeedCount = Math.max(2, parseInt(document.getElementById('cfg-batch-count').value, 10) || 5);
            cfg.shelfLifeDays = Math.max(1, parseInt(document.getElementById('cfg-shelf-life').value, 10) || 7);
            PetAdminDB.save();
            showToast('规则配置已保存', 'success');
        }

        function saveFeedingRules() { return saveCarrotRules(); }
        function saveShelfLifeRules() { return saveCarrotRules(); }

        PetLayout.renderLayout('carrot');
        PetAdminDB.subscribe(renderPage);
        renderPage();
