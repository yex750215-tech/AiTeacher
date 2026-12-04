/**
 * 宠物管理后台 - 本地关系型存储中台与等级迁移引擎 (管理后台/宠物管理/公共/宠物数据中台.js)
 */
(function (global) {
  'use strict';
  const {
    STORAGE_KEY, DB_VERSION,
    DEFAULT_GROWTH_STAGES, DEFAULT_LEVEL_STAGES, DEFAULT_MAX_LEVEL_PROFILE, DEFAULT_CARROT_CONFIG,
    DEFAULT_OUTFITS, DEFAULT_SCENES, DEFAULT_PARTNERS, DEFAULT_MAIN_PET,
    DEFAULT_STUDENTS, DEFAULT_LEDGER
  } = global.__PetAdminSeed;

    function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

    function normalizeResourcePath(p) {
        if (!p) return '';
        if (p.startsWith('data:') || p.startsWith('http://') || p.startsWith('https://') || p.startsWith('blob:')) return p;
        const idx = p.indexOf('资源/');
        return idx >= 0 ? p.slice(idx) : p;
    }

    function resolveAssetUrl(rawPath) {
        const clean = normalizeResourcePath(rawPath);
        if (!clean) return '';
        if (clean.startsWith('data:') || clean.startsWith('http://') || clean.startsWith('https://') || clean.startsWith('blob:')) return clean;
        return '../../../前端/宠物/' + clean;
    }

    function computeStagesSummary(stages, dailyTarget = 35) {
        let cumPoints = 0;
        let cumDays = 0;
        let cumIntimacy = 0;
        const safeDaily = Math.max(1, Number(dailyTarget) || 35);
        return stages.map((st, idx) => {
            const costs = Array.isArray(st.pointCosts) ? st.pointCosts.map(n => Math.max(1, parseInt(n, 10) || 1)) : [10];
            const stageTotal = costs.reduce((a, b) => a + b, 0);
            const stageDays = Math.ceil(stageTotal / safeDaily);
            cumPoints += stageTotal;
            cumDays += stageDays;
            cumIntimacy += costs.length;
            return {
                ...st,
                avatar: normalizeResourcePath(st.avatar),
                stageIndex: idx + 1,
                fromLevel: idx + 1,
                toLevel: idx + 2,
                intimacyCount: costs.length,
                pointCosts: costs,
                stageTotalPoints: stageTotal,
                stageDays: stageDays,
                cumPoints: cumPoints,
                cumDays: cumDays,
                cumIntimacy: cumIntimacy
            };
        });
    }

    function normalizeAllPaths(data) {
        if (data.maxLevelProfile) data.maxLevelProfile.avatar = normalizeResourcePath(data.maxLevelProfile.avatar);
        if (data.carrotConfig && Array.isArray(data.carrotConfig.channels)) {
            data.carrotConfig.channels.forEach(c => { c.icon = normalizeResourcePath(c.icon); });
        }
        if (Array.isArray(data.scenes)) {
            data.scenes.forEach(s => {
                s.bgUrl = normalizeResourcePath(s.bgUrl);
                s.thumbUrl = normalizeResourcePath(s.thumbUrl);
            });
        }
        if (Array.isArray(data.partners)) {
            data.partners.forEach(p => {
                p.thumbUrl = normalizeResourcePath(p.thumbUrl);
                p.spriteUrl = normalizeResourcePath(p.spriteUrl);
            });
        }
        if (Array.isArray(data.growthStages)) {
            data.growthStages.forEach(g => {
                g.spriteUrl = normalizeResourcePath(g.spriteUrl);
            });
        }
        if (data.mainPet) {
            data.mainPet.mainSprite = normalizeResourcePath(data.mainPet.mainSprite);
            data.mainPet.avatarSprite = normalizeResourcePath(data.mainPet.avatarSprite);
        }
        return data;
    }

    function createDefaultData() {
        return {
            version: DB_VERSION,
            configVersion: 1,
            growthStages: clone(DEFAULT_GROWTH_STAGES),
            levelStages: computeStagesSummary(clone(DEFAULT_LEVEL_STAGES), DEFAULT_CARROT_CONFIG.dailyQuestionsTarget),
            maxLevelProfile: clone(DEFAULT_MAX_LEVEL_PROFILE),
            carrotConfig: clone(DEFAULT_CARROT_CONFIG),
            outfits: clone(DEFAULT_OUTFITS),
            scenes: clone(DEFAULT_SCENES),
            partners: clone(DEFAULT_PARTNERS),
            mainPet: clone(DEFAULT_MAIN_PET),
            students: clone(DEFAULT_STUDENTS),
            ledger: clone(DEFAULT_LEDGER)
        };
    }

    let state = null;
    const listeners = new Set();

    function init() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                const def = createDefaultData();
                state = normalizeAllPaths({
                    ...def,
                    ...parsed,
                    carrotConfig: { ...def.carrotConfig, ...(parsed.carrotConfig || {}) },
                    maxLevelProfile: { ...def.maxLevelProfile, ...(parsed.maxLevelProfile || {}) },
                    mainPet: { ...def.mainPet, ...(parsed.mainPet || {}) }
                });
                state.levelStages = computeStagesSummary(state.levelStages, state.carrotConfig.dailyQuestionsTarget);
                if (parsed.version !== DB_VERSION) {
                    if (!Array.isArray(state.growthStages) || state.growthStages.length === 0) {
                        state.growthStages = clone(DEFAULT_GROWTH_STAGES);
                    }
                    const removedLines = new Set([
                        '坚持每天35题，我们一起冲刺 Lv.15 满级！',
                        '点击上方“语音对聊”就能和兔宝语音讨论题目哦！'
                    ]);
                    if (state.mainPet && Array.isArray(state.mainPet.speechLines)) {
                        state.mainPet.speechLines = state.mainPet.speechLines.filter(line => !removedLines.has(line));
                    }
                    if (!Array.isArray(state.outfits) || !state.outfits.some(o => o.id === 'outfit_default')) {
                        state.outfits = clone(DEFAULT_OUTFITS);
                    } else {
                        const defMap = new Map(DEFAULT_OUTFITS.map(o => [o.id, o]));
                        state.outfits.forEach(o => {
                            const d = defMap.get(o.id);
                            if (!o.animKey) o.animKey = (d && d.animKey) || `anim_${o.id}`;
                            if (!o.thumbUrl && d) o.thumbUrl = d.thumbUrl;
                        });
                    }
                    if (Array.isArray(state.scenes)) {
                        const sceneKeyMap = new Map(DEFAULT_SCENES.map(s => [s.id, s.sceneKey]));
                        state.scenes.forEach(s => {
                            if (!s.sceneKey) s.sceneKey = sceneKeyMap.get(s.id) || `scene_${s.id}`;
                        });
                    }
                    if (Array.isArray(state.partners)) {
                        const partnerKeyMap = new Map(DEFAULT_PARTNERS.map(p => [p.id, p.partnerKey]));
                        state.partners.forEach(p => {
                            if (!p.partnerKey) p.partnerKey = partnerKeyMap.get(p.id) || `partner_${p.id}`;
                        });
                    }
                    if (state.carrotConfig && Array.isArray(state.carrotConfig.channels)) {
                        state.carrotConfig.channels.forEach(ch => {
                            if (ch.dailyCap === 35 || ch.dailyCap === 20 || ch.dailyCap === 15) {
                                ch.dailyCap = 500;
                            }
                        });
                    }
                    state.version = DB_VERSION;
                    save(true);
                }
            } else {
                state = createDefaultData();
                save(true);
            }
        } catch (e) {
            console.warn('PetAdminDB load failed, fallback to defaults:', e);
            state = createDefaultData();
        }
        return state;
    }

    function save(silent = false) {
        if (!state) init();
        state.levelStages = computeStagesSummary(state.levelStages, state.carrotConfig.dailyQuestionsTarget);
        if (state.maxLevelProfile) {
            state.maxLevelProfile.level = state.levelStages.length + 1;
        }
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) {
            console.error('PetAdminDB save failed:', e);
            if (global.showToast) global.showToast('本地存储空间已满，请先导出备份', 'error');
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
        state = createDefaultData();
        save();
        return state;
    }

    function simulateFeedTransition(input, feedCount) {
        const db = getState();
        const stages = db.levelStages;
        const maxLv = db.maxLevelProfile.level || 15;

        let level = Math.max(1, Math.min(maxLv, parseInt(input.level, 10) || 1));
        let intimacyIndex = Math.max(0, parseInt(input.intimacyIndex, 10) || 0);
        let nodeExp = Math.max(0, parseInt(input.nodeExp, 10) || 0);
        let carrots = Math.max(0, parseInt(input.carrots, 10) || 0);
        let feedToday = Math.max(0, parseInt(input.feedToday, 10) || 0);
        let reqFeed = Math.max(1, parseInt(feedCount, 10) || 1);

        const logs = [];

        if (level >= maxLv) {
            return {
                ok: false, code: 'MAX_LEVEL_REACHED',
                message: `当前已达满级 Lv.${maxLv}，不再消耗胡萝卜升级`,
                actualFed: 0, nextState: { level, intimacyIndex: 0, nodeExp: 0, carrots, feedToday }, logs
            };
        }

        if (carrots < reqFeed) {
            if (db.carrotConfig.batchOverflowPolicy === 'strict_block' || carrots === 0) {
                return {
                    ok: false, code: 'INSUFFICIENT_CARROTS',
                    message: `可用胡萝卜不足 ${reqFeed} 根（当前仅剩 ${carrots} 根）`,
                    actualFed: 0, nextState: { level, intimacyIndex, nodeExp, carrots, feedToday }, logs
                };
            }
            logs.push(`⚠️ 库存不足 ${reqFeed} 根，按智能补足策略实际投喂 ${carrots} 根`);
            reqFeed = carrots;
        }

        let remainingPoints = reqFeed * (db.carrotConfig.pointsPerCarrot || 1);
        let actualPointsUsed = 0;

        while (remainingPoints > 0 && level < maxLv) {
            const stage = stages[level - 1];
            if (!stage) break;
            if (intimacyIndex >= stage.pointCosts.length) {
                intimacyIndex = 0;
                nodeExp = 0;
                level += 1;
                logs.push(`🎉 升级至 Lv.${level}！`);
                continue;
            }
            const nodeTarget = stage.pointCosts[intimacyIndex];
            const needForNode = Math.max(0, nodeTarget - nodeExp);

            if (remainingPoints >= needForNode) {
                remainingPoints -= needForNode;
                actualPointsUsed += needForNode;
                logs.push(`✅ 完成 Lv.${level} 第 ${intimacyIndex + 1}/${stage.pointCosts.length} 颗亲密度点（需 ${nodeTarget} 积分）`);
                intimacyIndex += 1;
                nodeExp = 0;

                if (intimacyIndex >= stage.pointCosts.length) {
                    level += 1;
                    intimacyIndex = 0;
                    logs.push(`🚀 阶段满点！成功升级至 Lv.${level}！`);
                    if (level >= maxLv && remainingPoints > 0) {
                        logs.push(`🛑 已到达满级 Lv.${maxLv}，剩余 ${remainingPoints} 根胡萝卜退回背包不被浪费`);
                    }
                }
            } else {
                nodeExp += remainingPoints;
                actualPointsUsed += remainingPoints;
                logs.push(`➕ Lv.${level} 第 ${intimacyIndex + 1} 颗亲密度点进度 +${remainingPoints}（当前 ${nodeExp}/${nodeTarget}）`);
                remainingPoints = 0;
            }
        }

        const actualFed = Math.ceil(actualPointsUsed / (db.carrotConfig.pointsPerCarrot || 1));
        carrots -= actualFed;
        feedToday += actualFed;

        return {
            ok: true, code: 'SUCCESS',
            message: `成功投喂 ${actualFed} 根胡萝卜（消耗 ${actualPointsUsed} 积分）`,
            actualFed, nextState: { level, intimacyIndex, nodeExp, carrots, feedToday }, logs
        };
    }

    function getStudentProgressDetail(student) {
        const db = getState();
        const maxLv = db.maxLevelProfile.level || 15;
        if (student.level >= maxLv) {
            const totalMax = db.levelStages[db.levelStages.length - 1].cumPoints;
            return {
                isMax: true, stageLabel: `Lv.${maxLv} 满级`,
                intimacyProgressText: '已满级', nodeProgressText: 'MAX', nodePercent: 100, cumPoints: totalMax
            };
        }
        const stage = db.levelStages[student.level - 1];
        const idx = Math.min(student.intimacyIndex, stage.pointCosts.length - 1);
        const target = stage.pointCosts[idx];
        const nodeExp = Math.min(student.nodeExp, target);
        const prevCum = student.level > 1 ? db.levelStages[student.level - 2].cumPoints : 0;
        const stagePassed = stage.pointCosts.slice(0, idx).reduce((a, b) => a + b, 0);
        return {
            isMax: false,
            stageLabel: `Lv.${student.level} → Lv.${student.level + 1}`,
            intimacyProgressText: `${idx}/${stage.pointCosts.length} 亲密度点`,
            nodeProgressText: `${nodeExp}/${target}`,
            nodePercent: Math.min(100, Math.round((nodeExp / target) * 100)),
            cumPoints: prevCum + stagePassed + nodeExp
        };
    }

    function formatNow() {
        const d = new Date();
        const pad = n => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    }

    function addLedgerAndAdjust(payload) {
        const db = getState();
        const stu = db.students.find(s => s.studentId === payload.studentId);
        if (!stu) return { ok: false, message: '未找到指定学员' };
        const delta = parseInt(payload.delta, 10) || 0;
        if (delta === 0) return { ok: false, message: '调整积分不能为 0' };
        if (delta < 0 && stu.carrotsBalance + delta < 0) {
            return { ok: false, message: `扣减失败：学员当前可用余额仅 ${stu.carrotsBalance} 根，不可扣减为负数` };
        }
        stu.carrotsBalance += delta;
        if (delta > 0) stu.totalPointsEarned += delta;
        const nowStr = formatNow();
        stu.lastActiveAt = nowStr.slice(0, 16);

        const expireDate = new Date(Date.now() + (db.carrotConfig.shelfLifeDays || 7) * 86400000);
        const pad = n => String(n).padStart(2, '0');
        const expireStr = delta > 0
            ? `${expireDate.getFullYear()}-${pad(expireDate.getMonth() + 1)}-${pad(expireDate.getDate())} ${pad(expireDate.getHours())}:${pad(expireDate.getMinutes())}`
            : '-';

        const tx = {
            id: 'TX' + Date.now().toString().slice(-10),
            studentId: stu.studentId,
            studentName: stu.studentName,
            type: 'ADMIN_ADJUST',
            channel: 'admin',
            channelLabel: delta > 0 ? '后台补发' : '后台扣减',
            delta,
            balanceAfter: stu.carrotsBalance,
            levelAfter: stu.level,
            expireAt: expireStr,
            remark: payload.remark || '管理员手动调账',
            createdAt: nowStr
        };
        db.ledger.unshift(tx);
        save();
        return { ok: true, tx, student: stu };
    }

    function getMaxLevel() {
        const db = getState();
        return Math.max(2, (db.levelStages ? db.levelStages.length : 14) + 1);
    }

    function buildNextStageTemplate(prevStage, nextIndex) {
        const fromLv = nextIndex + 1;
        const toLv = nextIndex + 2;
        const costs = prevStage && Array.isArray(prevStage.pointCosts) && prevStage.pointCosts.length
            ? [...prevStage.pointCosts]
            : [10, 10, 10];
        return {
            stageIndex: fromLv,
            fromLevel: fromLv,
            toLevel: toLv,
            intimacyCount: costs.length,
            pointCosts: costs,
            title: `进阶阶段 Lv.${fromLv}→Lv.${toLv}`,
            desc: `继续积累亲密度，冲刺 Lv.${toLv}`,
            avatar: prevStage ? prevStage.avatar : '资源/萌兔/萌兔_等级10.png',
            perks: []
        };
    }

    function getHighestStudentLevel() {
        const db = getState();
        if (!Array.isArray(db.students) || !db.students.length) return 1;
        return db.students.reduce((max, s) => Math.max(max, parseInt(s.level, 10) || 1), 1);
    }

    function reconcileStudentsAfterLevelEdit() {
        const db = getState();
        const maxLv = getMaxLevel();
        db.configVersion = (parseInt(db.configVersion, 10) || 1) + 1;

        const updatedStudents = [];
        let upgradedCount = 0;
        let adjustedCount = 0;

        (db.students || []).forEach(stu => {
            const oldLevel = Math.max(1, parseInt(stu.level, 10) || 1);
            const oldIdx = Math.max(0, parseInt(stu.intimacyIndex, 10) || 0);
            const oldExp = Math.max(0, parseInt(stu.nodeExp, 10) || 0);

            if (stu.level >= maxLv) {
                stu.intimacyIndex = 0;
                stu.nodeExp = 0;
                stu.configVersion = db.configVersion;
                return;
            }

            // 规则 1：当前阶段亲密度点数被调小至 <= 已点亮点数，直接平滑升级到下一级
            const curStage = db.levelStages[stu.level - 1];
            if (curStage && stu.intimacyIndex >= curStage.pointCosts.length) {
                stu.level = Math.min(maxLv, stu.level + 1);
                stu.intimacyIndex = 0;
                stu.nodeExp = 0;
            } else {
                // 规则 2：当前点所需积分被调小导致溢出时，while 循环逐点/逐级顺延进位，绝不降级
                while (stu.level < maxLv) {
                    const st = db.levelStages[stu.level - 1];
                    if (!st) break;
                    if (stu.intimacyIndex >= st.pointCosts.length) {
                        stu.level = Math.min(maxLv, stu.level + 1);
                        stu.intimacyIndex = 0;
                        stu.nodeExp = 0;
                        break;
                    }
                    const target = st.pointCosts[stu.intimacyIndex];
                    if (stu.nodeExp >= target) {
                        const overflow = stu.nodeExp - target;
                        stu.intimacyIndex += 1;
                        stu.nodeExp = overflow;
                        if (stu.intimacyIndex >= st.pointCosts.length) {
                            stu.level = Math.min(maxLv, stu.level + 1);
                            stu.intimacyIndex = 0;
                            if (stu.level >= maxLv) stu.nodeExp = 0;
                        }
                    } else {
                        break;
                    }
                }
            }

            stu.configVersion = db.configVersion;
            if (stu.level !== oldLevel || stu.intimacyIndex !== oldIdx || stu.nodeExp !== oldExp) {
                if (stu.level > oldLevel) upgradedCount++;
                else adjustedCount++;
                updatedStudents.push({
                    studentId: stu.studentId,
                    studentName: stu.studentName,
                    from: { level: oldLevel, intimacyIndex: oldIdx, nodeExp: oldExp },
                    to: { level: stu.level, intimacyIndex: stu.intimacyIndex, nodeExp: stu.nodeExp }
                });
            }
        });

        return {
            configVersion: db.configVersion,
            upgradedCount,
            adjustedCount,
            updatedStudents
        };
    }

    function checkMaxLevelDownConflict(targetMax) {
        const db = getState();
        const highestStuLv = getHighestStudentLevel();
        if (targetMax < highestStuLv) {
            return {
                ok: false,
                code: 'STUDENT_LEVEL_CONFLICT',
                highestStudentLevel: highestStuLv,
                message: `拦截操作：当前已有学员达到 Lv.${highestStuLv}，最高等级不可低于存量学员已达最高等级`
            };
        }
        const conflicts = [];
        (db.scenes || []).forEach(s => {
            if ((parseInt(s.unlockLevel, 10) || 1) > targetMax) {
                conflicts.push({ module: '场景', name: s.name, unlockLevel: s.unlockLevel });
            }
        });
        (db.partners || []).forEach(p => {
            if ((parseInt(p.unlockLevel, 10) || 1) > targetMax) {
                conflicts.push({ module: '伙伴', name: p.name, unlockLevel: p.unlockLevel });
            }
        });
        (db.outfits || []).forEach(o => {
            if ((parseInt(o.unlockLevel, 10) || 1) > targetMax) {
                conflicts.push({ module: '装扮', name: o.name, unlockLevel: o.unlockLevel });
            }
        });
        (db.growthStages || []).forEach(g => {
            if ((parseInt(g.startLevel, 10) || 1) > targetMax) {
                conflicts.push({ module: '成长形态', name: g.name, unlockLevel: g.startLevel });
            }
        });
        if (conflicts.length) {
            conflicts.sort((a, b) => b.unlockLevel - a.unlockLevel);
            const top = conflicts[0];
            return {
                ok: false,
                code: 'UNLOCK_LEVEL_CONFLICT',
                highestUnlockLevel: top.unlockLevel,
                conflicts,
                message: `拦截操作：${top.module}【${top.name}】等 ${conflicts.length} 项配置了 Lv.${top.unlockLevel} 解锁，最高等级不可低于已配置的资源解锁等级`
            };
        }
        return { ok: true };
    }

    function setMaxLevel(targetMax) {
        const db = getState();
        const clamped = Math.max(2, Math.min(50, parseInt(targetMax, 10) || 15));
        const guard = checkMaxLevelDownConflict(clamped);
        if (!guard.ok) return guard;
        const targetStages = clamped - 1;
        while (db.levelStages.length < targetStages) {
            const last = db.levelStages[db.levelStages.length - 1];
            db.levelStages.push(buildNextStageTemplate(last, db.levelStages.length));
        }
        if (db.levelStages.length > targetStages) {
            db.levelStages = db.levelStages.slice(0, targetStages);
        }
        const syncRes = reconcileStudentsAfterLevelEdit();
        save();
        return { ok: true, maxLevel: clamped, syncRes };
    }

    function addNextStage() {
        const db = getState();
        if (db.levelStages.length >= 49) return { ok: false, message: '最高等级上限暂支持到 Lv.50' };
        const last = db.levelStages[db.levelStages.length - 1];
        const created = buildNextStageTemplate(last, db.levelStages.length);
        db.levelStages.push(created);
        reconcileStudentsAfterLevelEdit();
        save();
        return { ok: true, stage: db.levelStages[db.levelStages.length - 1] };
    }

    function removeLastStage() {
        const db = getState();
        if (db.levelStages.length <= 1) return { ok: false, message: '至少保留 Lv1 → Lv2 一个升级区间' };
        const nextMax = db.levelStages.length; // 移除后最高等级 = 原长度
        const guard = checkMaxLevelDownConflict(nextMax);
        if (!guard.ok) return guard;
        const removed = db.levelStages.pop();
        reconcileStudentsAfterLevelEdit();
        save();
        return { ok: true, removed };
    }

    function getGrowthStages() {
        const db = getState();
        if (!Array.isArray(db.growthStages) || !db.growthStages.length) {
            db.growthStages = clone(DEFAULT_GROWTH_STAGES);
        }
        return [...db.growthStages].sort((a, b) => a.stageNo - b.stageNo);
    }

    function getGrowthStageForLevel(level) {
        const stages = getGrowthStages();
        const lv = Math.max(1, parseInt(level, 10) || 1);
        let matched = stages[0];
        for (let i = 0; i < stages.length; i++) {
            if (lv >= stages[i].startLevel) matched = stages[i];
        }
        return matched;
    }

    function getGrowthStageRange(stageId) {
        const stages = getGrowthStages();
        const maxLv = getMaxLevel();
        const idx = stages.findIndex(g => g.id === stageId);
        if (idx < 0) return { minLevel: 1, maxLevel: maxLv };
        const minLevel = stages[idx].startLevel;
        const maxLevel = idx < stages.length - 1 ? Math.max(minLevel, stages[idx + 1].startLevel - 1) : maxLv;
        return { minLevel, maxLevel };
    }

    function updateGrowthStage(stageId, patch) {
        const db = getState();
        const stages = getGrowthStages();
        const idx = stages.findIndex(g => g.id === stageId);
        if (idx < 0) return { ok: false, message: '未找到对应成长阶段' };
        const target = db.growthStages.find(g => g.id === stageId);
        const maxLv = getMaxLevel();

        let nextStart = idx === 0 ? 1 : parseInt(patch.startLevel, 10);
        if (idx > 0) {
            const minAllowed = stages[idx - 1].startLevel + 1;
            const maxAllowed = idx < stages.length - 1 ? stages[idx + 1].startLevel - 1 : maxLv;
            if (!Number.isInteger(nextStart) || nextStart < minAllowed || nextStart > maxAllowed) {
                return {
                    ok: false,
                    message: `触发等级须介于 Lv.${minAllowed} ~ Lv.${maxAllowed} 之间，保证各成长阶段严格递增`
                };
            }
        }

        if (patch.scale !== undefined) {
            const nextScale = Number(patch.scale);
            if (!Number.isFinite(nextScale) || nextScale < 0.65 || nextScale > 1.25) {
                return { ok: false, message: '舞台体型比例须介于 0.65 ~ 1.25 之间' };
            }
            target.scale = Math.round(nextScale * 100) / 100;
        }

        target.name = (patch.name || '').trim() || target.name;
        target.formTitle = (patch.formTitle || '').trim() || target.formTitle;
        target.startLevel = nextStart;
        target.heightLabel = (patch.heightLabel || '').trim() || target.heightLabel;
        target.desc = (patch.desc || '').trim() || target.desc;
        target.evolveQuote = (patch.evolveQuote || '').trim() || target.evolveQuote;
        save();
        return { ok: true, stage: target };
    }

    global.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY) {
            init();
            listeners.forEach(fn => { try { fn(state); } catch (err) {} });
        }
    });

    init();

    global.PetAdminDB = {
        init,
        save,
        getState,
        subscribe,
        resetToDefault,
        getMaxLevel,
        getHighestStudentLevel,
        getGrowthStages,
        getGrowthStageForLevel,
        getGrowthStageRange,
        updateGrowthStage,
        reconcileStudentsAfterLevelEdit,
        setMaxLevel,
        addNextStage,
        removeLastStage,
        resolveAssetUrl,
        normalizeResourcePath,
        computeStagesSummary,
        simulateFeedTransition,
        getStudentProgressDetail,
        addLedgerAndAdjust,
        formatNow
    };
})(window);
