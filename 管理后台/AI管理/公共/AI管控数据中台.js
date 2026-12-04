/**
 * AI 管理中心 - 本地持久化数据中台与配额统计引擎 (管理后台/AI管理/公共/AI管控数据中台.js)
 */
(function (global) {
  'use strict';
  const {
    STORAGE_KEY, DB_VERSION, TODAY_STR,
    DEFAULT_MODULES, CAPABILITY_META, DEFAULT_USER_GROUPS, PLAN_META,
    DEFAULT_CONTROL_SETTINGS, DEFAULT_FEATURES, DEFAULT_POLICIES, DEFAULT_USERS,
    generateSeedUsageLogs
  } = global.__AiAdminSeed;

    function clone(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    function syncPlanMeta(groups) {
        Object.keys(PLAN_META).forEach(k => delete PLAN_META[k]);
        (groups || DEFAULT_USER_GROUPS).forEach(g => {
            PLAN_META[g.code] = { code: g.code, name: g.name, cls: g.cls };
        });
    }

    function normalizeState(s) {
        if (!Array.isArray(s.userGroups) || !s.userGroups.length) {
            s.userGroups = clone(DEFAULT_USER_GROUPS);
        }
        if (!s.controlSettings || typeof s.controlSettings !== 'object') {
            s.controlSettings = clone(DEFAULT_CONTROL_SETTINGS);
        }
        if (Array.isArray(s.users)) {
            s.users.forEach(u => {
                if (!Array.isArray(u.groupCodes) || !u.groupCodes.length) {
                    u.groupCodes = [u.planCode || 'dse_std'];
                }
                if (!u.planCode) u.planCode = u.groupCodes[0];
            });
        }
        syncPlanMeta(s.userGroups);
        return s;
    }

    function createDefaultState() {
        const s = {
            version: DB_VERSION,
            todayStr: TODAY_STR,
            modules: clone(DEFAULT_MODULES),
            features: clone(DEFAULT_FEATURES),
            policies: clone(DEFAULT_POLICIES),
            userGroups: clone(DEFAULT_USER_GROUPS),
            controlSettings: clone(DEFAULT_CONTROL_SETTINGS),
            users: clone(DEFAULT_USERS),
            usageLogs: generateSeedUsageLogs()
        };
        return normalizeState(s);
    }

    let state = null;
    const listeners = new Set();

    function init() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && parsed.version === DB_VERSION && Array.isArray(parsed.usageLogs)) {
                    state = normalizeState(parsed);
                    return state;
                }
            }
        } catch (e) {
            console.warn('AiAdminDB init fallback:', e);
        }
        state = createDefaultState();
        save(true);
        return state;
    }

    function save(silent = false) {
        if (!state) init();
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) {
            console.error('AiAdminDB save error:', e);
        }
        if (!silent) {
            listeners.forEach(fn => {
                try { fn(state); } catch (err) { console.error(err); }
            });
        }
    }

    function getState() {
        if (!state) init();
        return state;
    }

    function subscribe(fn) {
        listeners.add(fn);
        return () => listeners.delete(fn);
    }

    function resetToDefault() {
        state = createDefaultState();
        save();
        return state;
    }

    function filterLogsByPeriod(logs, period = '7d', moduleCode = '') {
        const db = getState();
        const today = db.todayStr || TODAY_STR;
        const todayDate = new Date(today + 'T23:59:59');

        return (logs || []).filter(log => {
            if (moduleCode && log.moduleCode !== moduleCode) return false;
            if (period === 'all') return true;
            const logDateStr = (log.createdAt || '').slice(0, 10);
            if (period === 'today') return logDateStr === today;
            const d = new Date(logDateStr + 'T12:00:00');
            const diffDays = Math.floor((todayDate - d) / 86400000);
            if (period === '7d') return diffDays >= 0 && diffDays < 7;
            if (period === '30d') return diffDays >= 0 && diffDays < 30;
            return true;
        });
    }

    // =====================================================================
    // 多策略命中与配额裁决算法
    // =====================================================================
    function resolveUserPolicies(user, featureCode = '') {
        const db = getState();
        const conflictMode = (db.controlSettings && db.controlSettings.conflictMode) || 'strict';
        const userGroups = Array.isArray(user.groupCodes) && user.groupCodes.length
            ? user.groupCodes
            : [user.planCode || 'dse_std'];

        const matchedPolicies = db.policies.filter(p => {
            if (!p.enabled) return false;
            if (!userGroups.includes(p.planCode)) return false;
            if (featureCode) {
                return p.featureCode === featureCode || (!p.featureCode && (p.moduleCode === featureCode.split('.')[0] || p.scopeType === 'global'));
            }
            return true;
        });

        const defaultsByPlan = {
            free: { calls: 3, tokens: 25000, durationMin: 10, timeStart: '08:00', timeEnd: '22:00' },
            dse_std: { calls: 15, tokens: 120000, durationMin: 40, timeStart: '07:00', timeEnd: '23:00' },
            dse_vip: { calls: 40, tokens: 350000, durationMin: 90, timeStart: '06:00', timeEnd: '23:59' },
            school_b2b: { calls: 20, tokens: 180000, durationMin: 50, timeStart: '07:00', timeEnd: '23:00' }
        };
        const baseCandidates = userGroups.map(gc => defaultsByPlan[gc] || defaultsByPlan.dse_std);
        const base = baseCandidates.reduce((acc, cur) => {
            if (conflictMode === 'generous') {
                return {
                    calls: Math.max(acc.calls, cur.calls),
                    tokens: Math.max(acc.tokens, cur.tokens),
                    durationMin: Math.max(acc.durationMin, cur.durationMin),
                    timeStart: acc.timeStart < cur.timeStart ? acc.timeStart : cur.timeStart,
                    timeEnd: acc.timeEnd > cur.timeEnd ? acc.timeEnd : cur.timeEnd
                };
            }
            return {
                calls: Math.min(acc.calls, cur.calls),
                tokens: Math.min(acc.tokens, cur.tokens),
                durationMin: Math.min(acc.durationMin, cur.durationMin),
                timeStart: acc.timeStart > cur.timeStart ? acc.timeStart : cur.timeStart,
                timeEnd: acc.timeEnd < cur.timeEnd ? acc.timeEnd : cur.timeEnd
            };
        }, { ...baseCandidates[0] });

        const dailyMatched = matchedPolicies.filter(p => p.cycleType === 'daily');
        const pickCap = (arr, field, fallback) => {
            const vals = arr.map(p => p[field]).filter(v => typeof v === 'number' && v > 0);
            if (!vals.length) return fallback;
            return conflictMode === 'generous' ? Math.max(...vals) : Math.min(...vals);
        };

        const timeStarts = matchedPolicies.map(p => p.timeStart).filter(Boolean);
        const timeEnds = matchedPolicies.map(p => p.timeEnd).filter(Boolean);
        const resolvedTimeStart = timeStarts.length
            ? (conflictMode === 'generous' ? timeStarts.reduce((a, b) => (a < b ? a : b)) : timeStarts.reduce((a, b) => (a > b ? a : b)))
            : base.timeStart;
        const resolvedTimeEnd = timeEnds.length
            ? (conflictMode === 'generous' ? timeEnds.reduce((a, b) => (a > b ? a : b)) : timeEnds.reduce((a, b) => (a < b ? a : b)))
            : base.timeEnd;

        const baseCalls = pickCap(dailyMatched, 'maxCalls', base.calls);
        const baseTokens = pickCap(dailyMatched, 'maxTokens', base.tokens);
        const baseDurMin = pickCap(dailyMatched, 'maxDurationMin', base.durationMin);

        const actionPriority = conflictMode === 'generous' ? ['warn', 'block'] : ['block', 'warn'];
        let exceedAction = 'block';
        if (matchedPolicies.length) {
            const actions = matchedPolicies.map(p => p.exceedAction || 'block');
            exceedAction = actionPriority.find(a => actions.includes(a)) || 'block';
        }

        return {
            matchedPolicies,
            conflictMode,
            policyName: matchedPolicies.length ? matchedPolicies.map(p => p.name).join(' + ') : '分类默认规则',
            timeStart: resolvedTimeStart <= resolvedTimeEnd ? resolvedTimeStart : base.timeStart,
            timeEnd: resolvedTimeStart <= resolvedTimeEnd ? resolvedTimeEnd : base.timeEnd,
            dailyCallsCap: baseCalls + (Number(user.addonCalls) || 0),
            dailyTokensCap: baseTokens + (Number(user.addonTokens) || 0),
            dailyDurMinCap: baseDurMin + (Number(user.addonDurationMin) || 0),
            exceedAction
        };
    }

    function getUserEffectiveQuota(user, featureCode = '') {
        return resolveUserPolicies(user, featureCode);
    }

    function getUserStatsList(period = 'today', moduleCode = '') {
        const db = getState();
        const logs = filterLogsByPeriod(db.usageLogs, period, moduleCode);
        const todayLogs = filterLogsByPeriod(db.usageLogs, 'today', moduleCode);

        return db.users.map(user => {
            const uLogs = logs.filter(l => l.userId === user.userId);
            const uToday = todayLogs.filter(l => l.userId === user.userId);

            const sum = (arr) => arr.reduce((acc, l) => {
                acc.calls += 1;
                acc.promptTokens += l.promptTokens;
                acc.completionTokens += l.completionTokens;
                acc.totalTokens += l.totalTokens;
                acc.durationSec += l.effectiveDurationSec;
                return acc;
            }, {
                calls: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0, durationSec: 0
            });

            const periodAgg = sum(uLogs);
            const todayAgg = sum(uToday);
            const quota = getUserEffectiveQuota(user);

            const callsRate = quota.dailyCallsCap > 0 ? Math.min(100, Math.round((todayAgg.calls / quota.dailyCallsCap) * 100)) : 0;
            const tokensRate = quota.dailyTokensCap > 0 ? Math.min(100, Math.round((todayAgg.totalTokens / quota.dailyTokensCap) * 100)) : 0;
            const durationRate = quota.dailyDurMinCap > 0 ? Math.min(100, Math.round(((todayAgg.durationSec / 60) / quota.dailyDurMinCap) * 100)) : 0;
            const maxRate = Math.max(callsRate, tokensRate, durationRate);

            const byFeature = {};
            uLogs.forEach(l => {
                if (!byFeature[l.featureCode]) {
                    byFeature[l.featureCode] = { featureCode: l.featureCode, featureName: l.featureName, calls: 0, tokens: 0, durationSec: 0 };
                }
                byFeature[l.featureCode].calls += 1;
                byFeature[l.featureCode].tokens += l.totalTokens;
                byFeature[l.featureCode].durationSec += l.effectiveDurationSec;
            });

            const lastLog = db.usageLogs.find(l => l.userId === user.userId);
            return {
                ...user,
                periodAgg,
                todayAgg,
                quota,
                rates: { callsRate, tokensRate, durationRate, maxRate },
                byFeature: Object.values(byFeature).sort((a, b) => b.tokens - a.tokens),
                lastActiveAt: lastLog ? lastLog.createdAt : '暂无记录'
            };
        });
    }

    function getFeatureStats(period = '7d', moduleCode = '') {
        const db = getState();
        const logs = filterLogsByPeriod(db.usageLogs, period, moduleCode);
        const totalUsersCount = db.users.length || 1;

        const targetFeatures = db.features.filter(f => !moduleCode || f.moduleCode === moduleCode);
        return targetFeatures.map(feat => {
            const fLogs = logs.filter(l => l.featureCode === feat.featureCode);
            const uniqUsers = new Set(fLogs.map(l => l.userId));
            const calls = fLogs.length;
            const promptTokens = fLogs.reduce((s, l) => s + l.promptTokens, 0);
            const completionTokens = fLogs.reduce((s, l) => s + l.completionTokens, 0);
            const totalTokens = promptTokens + completionTokens;
            const durationSec = fLogs.reduce((s, l) => s + l.effectiveDurationSec, 0);

            return {
                ...feat,
                calls,
                activeUsers: uniqUsers.size,
                adoptionRate: Number(((uniqUsers.size / totalUsersCount) * 100).toFixed(1)),
                promptTokens,
                completionTokens,
                totalTokens,
                durationSec,
                avgDurationSec: calls > 0 ? Math.round(durationSec / calls) : 0,
                avgTokensPerCall: calls > 0 ? Math.round(totalTokens / calls) : 0
            };
        });
    }

    function getOverviewKPIs(period = '7d', moduleCode = '') {
        const db = getState();
        const logs = filterLogsByPeriod(db.usageLogs, period, moduleCode);
        const uniqUsers = new Set(logs.map(l => l.userId));
        const calls = logs.length;
        const promptTokens = logs.reduce((s, l) => s + l.promptTokens, 0);
        const completionTokens = logs.reduce((s, l) => s + l.completionTokens, 0);
        const totalTokens = promptTokens + completionTokens;
        const durationSec = logs.reduce((s, l) => s + l.effectiveDurationSec, 0);

        return {
            calls,
            activeUsers: uniqUsers.size,
            totalUsers: db.users.length,
            promptTokens,
            completionTokens,
            totalTokens,
            durationSec,
            avgCallsPerUser: uniqUsers.size > 0 ? Number((calls / uniqUsers.size).toFixed(1)) : 0,
            avgTokensPerUser: uniqUsers.size > 0 ? Math.round(totalTokens / uniqUsers.size) : 0,
            avgDurationPerCall: calls > 0 ? Math.round(durationSec / calls) : 0
        };
    }

    function getDailyTrend(moduleCode = '') {
        const db = getState();
        const dates = ['2026-11-21', '2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27'];
        const logs = filterLogsByPeriod(db.usageLogs, '7d', moduleCode);
        return dates.map(dt => {
            const dLogs = logs.filter(l => (l.createdAt || '').slice(0, 10) === dt);
            const calls = dLogs.length;
            const tokens = dLogs.reduce((s, l) => s + l.totalTokens, 0);
            const durationMin = Math.round(dLogs.reduce((s, l) => s + l.effectiveDurationSec, 0) / 60);
            return { date: dt, label: dt.slice(5), calls, tokens, durationMin };
        });
    }

    // =====================================================================
    // 写操作接口
    // =====================================================================
    function upsertModule(mod) {
        const db = getState();
        const code = String(mod.code || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
        if (!code) return { ok: false, message: '模块编码不能为空' };
        const existing = db.modules.find(m => m.code === code);
        if (existing) {
            Object.assign(existing, mod, { code });
        } else {
            db.modules.push({
                code,
                name: mod.name || code,
                enName: mod.enName || code.toUpperCase(),
                status: mod.status || 'online',
                badgeCls: mod.badgeCls || 'bg-cyan-50 text-cyan-700 border-cyan-200',
                barColor: mod.barColor || '#0891B2',
                sort: db.modules.length + 1,
                desc: mod.desc || ''
            });
        }
        save();
        return { ok: true };
    }

    function toggleModuleStatus(code) {
        const db = getState();
        const mod = db.modules.find(m => m.code === code);
        if (!mod) return { ok: false, message: '未找到业务模块' };
        mod.status = mod.status === 'online' ? 'planned' : 'online';
        if (mod.status === 'online') {
            db.features.forEach(f => {
                if (f.moduleCode === code && f.devStatus === 'planned') {
                    f.devStatus = 'online';
                }
            });
        }
        save();
        return { ok: true, module: mod };
    }

    function upsertFeature(feat) {
        const db = getState();
        const code = String(feat.featureCode || '').trim().toLowerCase();
        if (!code) return { ok: false, message: '功能编码不能为空' };
        const existing = db.features.find(f => f.featureCode === code);
        if (existing) {
            Object.assign(existing, feat, { featureCode: code });
        } else {
            db.features.push({
                featureCode: code,
                moduleCode: feat.moduleCode || 'dse',
                capabilityCode: feat.capabilityCode || 'writing',
                name: feat.name || code,
                fullName: feat.fullName || feat.name || code,
                controlMode: feat.controlMode || '次数 + Token',
                devStatus: feat.devStatus || 'online',
                enabled: feat.enabled !== false,
                desc: feat.desc || ''
            });
            const mod = db.modules.find(m => m.code === feat.moduleCode);
            if (mod && feat.devStatus === 'online') mod.status = 'online';
        }
        save();
        return { ok: true };
    }

    function toggleFeatureEnabled(featureCode, enabled) {
        const db = getState();
        const feat = db.features.find(f => f.featureCode === featureCode);
        if (!feat) return { ok: false, message: '未找到对应功能' };
        if (enabled && feat.devStatus !== 'online') {
            feat.devStatus = 'online';
            const mod = db.modules.find(m => m.code === feat.moduleCode);
            if (mod) mod.status = 'online';
        }
        feat.enabled = !!enabled;
        save();
        return { ok: true, feature: feat };
    }

    function upsertPolicy(pol) {
        const db = getState();
        if (pol.id) {
            const idx = db.policies.findIndex(p => p.id === pol.id);
            if (idx >= 0) {
                db.policies[idx] = { ...db.policies[idx], ...pol };
                save();
                return { ok: true, policy: db.policies[idx] };
            }
        }
        const created = {
            ...pol,
            id: 'pol_' + Date.now().toString().slice(-8)
        };
        db.policies.unshift(created);
        save();
        return { ok: true, policy: created };
    }

    function deletePolicy(id) {
        const db = getState();
        db.policies = db.policies.filter(p => p.id !== id);
        save();
        return { ok: true };
    }

    function togglePolicy(id, enabled) {
        const db = getState();
        const p = db.policies.find(x => x.id === id);
        if (!p) return { ok: false };
        p.enabled = !!enabled;
        save();
        return { ok: true, policy: p };
    }

    function getUserGroups() {
        const db = getState();
        return db.userGroups || [];
    }

    function getGroupMeta(code) {
        const db = getState();
        const found = (db.userGroups || []).find(g => g.code === code);
        if (found) return found;
        return PLAN_META[code] || { code, name: code || '未分类', cls: 'bg-gray-100 text-gray-700 border-gray-300', tagType: 'tag' };
    }

    function upsertUserGroup(group) {
        const db = getState();
        const code = String(group.code || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
        if (!code) return { ok: false, message: '分类编码不能为空' };
        if (!Array.isArray(db.userGroups)) db.userGroups = clone(DEFAULT_USER_GROUPS);
        const existing = db.userGroups.find(g => g.code === code);
        if (existing) {
            existing.name = group.name || existing.name;
            existing.tagType = group.tagType || existing.tagType;
            existing.cls = group.cls || existing.cls;
            existing.desc = group.desc !== undefined ? group.desc : existing.desc;
        } else {
            db.userGroups.push({
                code,
                name: group.name || code,
                tagType: group.tagType || 'tag',
                cls: group.cls || 'bg-blue-50 text-blue-700 border-blue-200',
                isSystem: false,
                desc: group.desc || ''
            });
        }
        syncPlanMeta(db.userGroups);
        save();
        return { ok: true };
    }

    function deleteUserGroup(code) {
        const db = getState();
        const target = (db.userGroups || []).find(g => g.code === code);
        if (!target) return { ok: false, message: '未找到该用户分类' };
        if (target.isSystem) return { ok: false, message: '系统内置基础分类不可删除' };
        db.userGroups = db.userGroups.filter(g => g.code !== code);
        db.users.forEach(u => {
            const next = (u.groupCodes || [u.planCode]).filter(c => c !== code);
            u.groupCodes = next.length ? next : ['dse_std'];
            if (u.planCode === code) u.planCode = u.groupCodes[0];
        });
        syncPlanMeta(db.userGroups);
        save();
        return { ok: true };
    }

    function assignUsersToGroup(groupCode, userIds) {
        const db = getState();
        const idSet = new Set(userIds || []);
        db.users.forEach(u => {
            const cur = Array.isArray(u.groupCodes) && u.groupCodes.length ? [...u.groupCodes] : [u.planCode];
            if (idSet.has(u.userId)) {
                if (!cur.includes(groupCode)) cur.push(groupCode);
                u.groupCodes = cur;
            } else {
                const next = cur.filter(c => c !== groupCode);
                u.groupCodes = next.length ? next : cur;
                if (!u.groupCodes.includes(u.planCode)) u.planCode = u.groupCodes[0];
            }
        });
        save();
        return { ok: true };
    }

    function updateUserGroups(userId, groupCodes) {
        const db = getState();
        const user = db.users.find(u => u.userId === userId);
        if (!user) return { ok: false, message: '未找到学员' };
        const valid = Array.isArray(groupCodes) && groupCodes.length ? [...new Set(groupCodes)] : [user.planCode || 'dse_std'];
        user.groupCodes = valid;
        user.planCode = valid[0];
        save();
        return { ok: true, user };
    }

    function setConflictMode(mode) {
        const db = getState();
        if (!db.controlSettings) db.controlSettings = clone(DEFAULT_CONTROL_SETTINGS);
        db.controlSettings.conflictMode = mode === 'generous' ? 'generous' : 'strict';
        save();
        return { ok: true, conflictMode: db.controlSettings.conflictMode };
    }

    function updateUserQuotaOverride(payload) {
        const db = getState();
        const user = db.users.find(u => u.userId === payload.userId);
        if (!user) return { ok: false, message: '未找到学员' };
        if (payload.planCode) user.planCode = payload.planCode;
        if (Array.isArray(payload.groupCodes) && payload.groupCodes.length) {
            user.groupCodes = [...new Set(payload.groupCodes)];
        } else if (payload.planCode) {
            const cur = Array.isArray(user.groupCodes) ? user.groupCodes : [];
            user.groupCodes = cur.includes(payload.planCode) ? cur : [payload.planCode, ...cur];
        }
        if (payload.status) user.status = payload.status;
        if (typeof payload.isWhitelist === 'boolean') user.isWhitelist = payload.isWhitelist;
        if (payload.addonCalls !== undefined) user.addonCalls = Math.max(0, parseInt(payload.addonCalls, 10) || 0);
        if (payload.addonTokens !== undefined) user.addonTokens = Math.max(0, parseInt(payload.addonTokens, 10) || 0);
        if (payload.addonDurationMin !== undefined) user.addonDurationMin = Math.max(0, parseInt(payload.addonDurationMin, 10) || 0);
        if (payload.addonExpireAt !== undefined) user.addonExpireAt = payload.addonExpireAt;
        if (payload.remark !== undefined) user.remark = payload.remark;
        save();
        return { ok: true, user };
    }

    function exportLogsCSV(logs, filenamePrefix = 'AI用量统计明细') {
        const headers = [
            '请求流水号', '调用时间', '学员ID', '学员姓名', '用户分类', '业务模块', 'AI功能',
            '输入Tokens', '输出Tokens', '总Tokens', '有效时长(秒)', '响应耗时(ms)', '状态'
        ];
        const rows = (logs || []).map(l => [
            l.id, l.createdAt, l.userId, l.userName, (PLAN_META[l.planCode] || {}).name || l.planCode,
            l.moduleCode.toUpperCase(), l.featureName,
            l.promptTokens, l.completionTokens, l.totalTokens,
            l.effectiveDurationSec, l.latencyMs, l.status === 'success' ? '正常完成' : '流式中断'
        ]);
        const csv = '\uFEFF' + [headers.join(','), ...rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${filenamePrefix}_${TODAY_STR}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    }

    global.AiAdminDB = {
        CAPABILITY_META,
        PLAN_META,
        TODAY_STR,
        getState,
        subscribe,
        save,
        resetToDefault,
        filterLogsByPeriod,
        resolveUserPolicies,
        getUserEffectiveQuota,
        getUserStatsList,
        getFeatureStats,
        getOverviewKPIs,
        getDailyTrend,
        upsertModule,
        toggleModuleStatus,
        upsertFeature,
        toggleFeatureEnabled,
        upsertPolicy,
        deletePolicy,
        togglePolicy,
        getUserGroups,
        getGroupMeta,
        upsertUserGroup,
        deleteUserGroup,
        assignUsersToGroup,
        updateUserGroups,
        setConflictMode,
        updateUserQuotaOverride,
        exportLogsCSV
    };
})(window);
