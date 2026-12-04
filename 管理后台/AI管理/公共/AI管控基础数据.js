/**
 * AI 管理中心 - 初始模型目录、策略与日志种子数据 (管理后台/AI管理/公共/AI管控基础数据.js)
 */
(function (global) {
  'use strict';
    const STORAGE_KEY = 'weixue_ai_admin_db_v2';
    const DB_VERSION = '2.0.0';
    const TODAY_STR = '2026-11-27';

    // =====================================================================
    // 1. 业务模块目录（DSE 已上线，其余 5 大备考模块预留可扩展）
    // =====================================================================
    const DEFAULT_MODULES = [
        {
            code: 'dse',
            name: 'DSE 备考',
            enName: 'HKDSE',
            status: 'online',
            badgeCls: 'bg-rose-50 text-rose-700 border-rose-200',
            barColor: '#F5222D',
            sort: 1,
            desc: '香港中学文凭考试核心 AI 模块，首批上线作业批改、口语陪练、中英文写作与学情诊断'
        },
        {
            code: 'ielts',
            name: '雅思',
            enName: 'IELTS',
            status: 'planned',
            badgeCls: 'bg-blue-50 text-blue-700 border-blue-200',
            barColor: '#2563EB',
            sort: 2,
            desc: '雅思学术/培训类 AI 口语模考、Task 1/2 写作精批与听力词汇强化（可配置化启用）'
        },
        {
            code: 'toefl',
            name: '托福',
            enName: 'TOEFL iBT',
            status: 'planned',
            badgeCls: 'bg-indigo-50 text-indigo-700 border-indigo-200',
            barColor: '#4F46E5',
            sort: 3,
            desc: '托福综合/独立口语陪练、学术写作批改与 TPO 长难句精析（可配置化启用）'
        },
        {
            code: 'alevel',
            name: 'A-Level',
            enName: 'A-Level / IGCSE',
            status: 'planned',
            badgeCls: 'bg-violet-50 text-violet-700 border-violet-200',
            barColor: '#7C3AED',
            sort: 4,
            desc: 'CAIE / Edexcel 全英数理化经作业批改、论述题写作与考纲学情诊断（可配置化启用）'
        },
        {
            code: 'intl_school',
            name: '国际学校备考',
            enName: 'Intl School',
            status: 'planned',
            badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
            barColor: '#059669',
            sort: 5,
            desc: '国际学校入学笔面试口语陪练、MAP/CAT4 评估诊断与英文创意写作（可配置化启用）'
        },
        {
            code: 'hk_prep',
            name: '香港备考',
            enName: 'HK Prep',
            status: 'planned',
            badgeCls: 'bg-amber-50 text-amber-700 border-amber-200',
            barColor: '#D97706',
            sort: 6,
            desc: '香港中小学插班、呈分试、粤英普多语种口语与中文写作辅导（可配置化启用）'
        }
    ];

    const CAPABILITY_META = {
        homework: { code: 'homework', name: '作业批改', color: '#EA580C', cls: 'bg-orange-50 text-orange-700 border-orange-200' },
        speaking: { code: 'speaking', name: '口语陪练', color: '#7C3AED', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
        writing: { code: 'writing', name: '写作助手', color: '#2563EB', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
        diagnosis: { code: 'diagnosis', name: '学情诊断', color: '#059669', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
    };

    // =====================================================================
    // 2. 适用用户分类目录（可配置化管理）
    // =====================================================================
    const DEFAULT_USER_GROUPS = [
        {
            code: 'free',
            name: '免费体验用户',
            tagType: 'tier',
            cls: 'bg-gray-100 text-gray-700 border-gray-300',
            isSystem: true,
            desc: '未付费新客与试用账号，严格限制每日调用次数与可用时段'
        },
        {
            code: 'dse_std',
            name: 'DSE 标准会员',
            tagType: 'tier',
            cls: 'bg-blue-50 text-blue-700 border-blue-200',
            isSystem: true,
            desc: '购买 DSE 标准版套餐的常规付费学员'
        },
        {
            code: 'dse_vip',
            name: 'DSE 冲刺 VIP',
            tagType: 'tier',
            cls: 'bg-amber-50 text-amber-800 border-amber-200',
            isSystem: true,
            desc: '购买 DSE 冲刺 VIP 套餐的高频精批学员'
        },
        {
            code: 'school_b2b',
            name: '合作学校班级版',
            tagType: 'tag',
            cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
            isSystem: false,
            desc: 'B 端合作校统一采购席位（可叠加在个人会员等级上）'
        },
        {
            code: 'dse_camp',
            name: '考前冲刺特训营',
            tagType: 'tag',
            cls: 'bg-purple-50 text-purple-700 border-purple-200',
            isSystem: false,
            desc: '考前集训专项标签组（用于验证同一用户归属多分类时的多策略冲突处理）'
        }
    ];

    const PLAN_META = {};
    DEFAULT_USER_GROUPS.forEach(g => {
        PLAN_META[g.code] = { code: g.code, name: g.name, cls: g.cls };
    });

    const DEFAULT_CONTROL_SETTINGS = {
        conflictMode: 'strict' // 'strict': 从严优先（取最小配额与最窄时段）；'generous': 从宽优先（取最大配额与最宽时段）
    };

    // =====================================================================
    // 3. AI 功能目录（5 项 DSE 现有功能已上线 + 7 项未来模块预留功能）
    // =====================================================================
    const DEFAULT_FEATURES = [
        {
            featureCode: 'dse.homework.grade',
            moduleCode: 'dse',
            capabilityCode: 'homework',
            name: '作业批改',
            fullName: 'DSE 作业批改',
            controlMode: '次数 + Token',
            devStatus: 'online',
            enabled: true,
            desc: '支持拍照识别手写算式与主观题，给出步骤判分、错因解析与举一反三推荐'
        },
        {
            featureCode: 'dse.speaking.practice',
            moduleCode: 'dse',
            capabilityCode: 'speaking',
            name: '口语陪练',
            fullName: 'DSE 口语陪练',
            controlMode: '次数 + Token',
            devStatus: 'online',
            enabled: true,
            desc: '1V1 英文口语情景对练与 DSE Paper 4 模考，记录有效语音交互时长'
        },
        {
            featureCode: 'dse.writing.zh',
            moduleCode: 'dse',
            capabilityCode: 'writing',
            name: '中文写作助手',
            fullName: 'DSE 中文写作助手',
            controlMode: '次数 + Token',
            devStatus: 'online',
            enabled: true,
            desc: 'DSE 中文作文审题立意、结构批注、佳句升格与分项评分建议'
        },
        {
            featureCode: 'dse.writing.en',
            moduleCode: 'dse',
            capabilityCode: 'writing',
            name: '英文写作助手',
            fullName: 'DSE 英文写作助手',
            controlMode: '次数 + Token',
            devStatus: 'online',
            enabled: true,
            desc: 'DSE Paper 2 英文作文语法纠错、地道替换、高分范文对照与考纲评分'
        },
        {
            featureCode: 'dse.diagnosis.report',
            moduleCode: 'dse',
            capabilityCode: 'diagnosis',
            name: '学情诊断',
            fullName: 'DSE 学情诊断',
            controlMode: '次数 + Token',
            devStatus: 'online',
            enabled: true,
            desc: '基于历史错题与拍卷结果生成知识图谱薄弱点报告及个性化提分路径'
        },
        {
            featureCode: 'ielts.speaking.practice',
            moduleCode: 'ielts',
            capabilityCode: 'speaking',
            name: '口语陪练',
            fullName: '雅思口语陪练',
            controlMode: '次数 + Token',
            devStatus: 'planned',
            enabled: false,
            desc: '雅思 Part 1-3 全真外教口语模考与 4 维评分（预留接入）'
        },
        {
            featureCode: 'ielts.writing.en',
            moduleCode: 'ielts',
            capabilityCode: 'writing',
            name: '英文写作助手',
            fullName: '雅思英文写作助手',
            controlMode: '次数 + Token',
            devStatus: 'planned',
            enabled: false,
            desc: '雅思 Task 1 图表作文与 Task 2 大作文 Band 7+ 精批（预留接入）'
        },
        {
            featureCode: 'toefl.speaking.practice',
            moduleCode: 'toefl',
            capabilityCode: 'speaking',
            name: '口语陪练',
            fullName: '托福口语陪练',
            controlMode: '次数 + Token',
            devStatus: 'planned',
            enabled: false,
            desc: '托福独立与综合口语限时答题点评（预留接入）'
        },
        {
            featureCode: 'toefl.writing.en',
            moduleCode: 'toefl',
            capabilityCode: 'writing',
            name: '英文写作助手',
            fullName: '托福英文写作助手',
            controlMode: '次数 + Token',
            devStatus: 'planned',
            enabled: false,
            desc: '托福学术讨论与综合写作逻辑批改（预留接入）'
        },
        {
            featureCode: 'alevel.homework.grade',
            moduleCode: 'alevel',
            capabilityCode: 'homework',
            name: '作业批改',
            fullName: 'A-Level 作业批改',
            controlMode: '次数 + Token',
            devStatus: 'planned',
            enabled: false,
            desc: '全英数理化经 Mark Scheme 对照步骤判分（预留接入）'
        },
        {
            featureCode: 'intl_school.speaking.interview',
            moduleCode: 'intl_school',
            capabilityCode: 'speaking',
            name: '面试口语陪练',
            fullName: '国际学校面试口语陪练',
            controlMode: '次数 + Token',
            devStatus: 'planned',
            enabled: false,
            desc: '国际学校入学全英面试官模拟问答与表达润色（预留接入）'
        },
        {
            featureCode: 'hk_prep.writing.zh',
            moduleCode: 'hk_prep',
            capabilityCode: 'writing',
            name: '中文写作助手',
            fullName: '香港备考中文写作助手',
            controlMode: '次数 + Token',
            devStatus: 'planned',
            enabled: false,
            desc: '香港插班与呈分试繁体/书面语中文作文批改（预留接入）'
        }
    ];

    // =====================================================================
    // 4. 模块一：AI 配额与时间窗口管控策略
    // =====================================================================
    const DEFAULT_POLICIES = [
        {
            id: 'pol_dse_pool_std',
            name: 'DSE 模块月度总池兜底（标准会员）',
            scopeType: 'module',
            moduleCode: 'dse',
            featureCode: '',
            planCode: 'dse_std',
            cycleType: 'monthly',
            allowedDays: [1, 2, 3, 4, 5, 6, 7],
            timeStart: '06:30',
            timeEnd: '23:30',
            effectiveFrom: '2026-09-01',
            effectiveTo: '2027-08-31',
            maxCalls: 300,
            maxTokens: 1500000,
            maxDurationMin: null,
            rpmLimit: 12,
            maxContextTurns: 12,
            maxOutputTokens: 4096,
            exceedAction: 'block',
            priority: 60,
            enabled: true,
            remark: ''
        },
        {
            id: 'pol_dse_hw_std',
            name: 'DSE 作业批改 · 每日限额（标准会员）',
            scopeType: 'feature',
            moduleCode: 'dse',
            featureCode: 'dse.homework.grade',
            planCode: 'dse_std',
            cycleType: 'daily',
            allowedDays: [1, 2, 3, 4, 5, 6, 7],
            timeStart: '07:00',
            timeEnd: '23:00',
            effectiveFrom: '2026-09-01',
            effectiveTo: '2027-08-31',
            maxCalls: 10,
            maxTokens: 60000,
            maxDurationMin: null,
            rpmLimit: 6,
            maxContextTurns: 6,
            maxOutputTokens: 2048,
            exceedAction: 'block',
            priority: 80,
            enabled: true,
            remark: ''
        },
        {
            id: 'pol_dse_spk_std',
            name: 'DSE 口语陪练 · 每日时段与次数管控',
            scopeType: 'feature',
            moduleCode: 'dse',
            featureCode: 'dse.speaking.practice',
            planCode: 'dse_std',
            cycleType: 'daily',
            allowedDays: [1, 2, 3, 4, 5, 6, 7],
            timeStart: '07:00',
            timeEnd: '22:30',
            effectiveFrom: '2026-09-01',
            effectiveTo: '2027-08-31',
            maxCalls: 8,
            maxTokens: 120000,
            maxDurationMin: null,
            rpmLimit: 10,
            maxContextTurns: 16,
            maxOutputTokens: 1024,
            exceedAction: 'block',
            priority: 85,
            enabled: true,
            remark: ''
        },
        {
            id: 'pol_dse_wr_en_std',
            name: 'DSE 英文写作助手 · 每日篇数与 Token 管控',
            scopeType: 'feature',
            moduleCode: 'dse',
            featureCode: 'dse.writing.en',
            planCode: 'dse_std',
            cycleType: 'daily',
            allowedDays: [1, 2, 3, 4, 5, 6, 7],
            timeStart: '07:00',
            timeEnd: '23:30',
            effectiveFrom: '2026-09-01',
            effectiveTo: '2027-08-31',
            maxCalls: 4,
            maxTokens: 60000,
            maxDurationMin: null,
            rpmLimit: 4,
            maxContextTurns: 8,
            maxOutputTokens: 4096,
            exceedAction: 'warn',
            priority: 82,
            enabled: true,
            remark: ''
        },
        {
            id: 'pol_dse_wr_zh_std',
            name: 'DSE 中文写作助手 · 每日限额（标准会员）',
            scopeType: 'feature',
            moduleCode: 'dse',
            featureCode: 'dse.writing.zh',
            planCode: 'dse_std',
            cycleType: 'daily',
            allowedDays: [1, 2, 3, 4, 5, 6, 7],
            timeStart: '07:00',
            timeEnd: '23:30',
            effectiveFrom: '2026-09-01',
            effectiveTo: '2027-08-31',
            maxCalls: 4,
            maxTokens: 55000,
            maxDurationMin: null,
            rpmLimit: 4,
            maxContextTurns: 8,
            maxOutputTokens: 4096,
            exceedAction: 'warn',
            priority: 82,
            enabled: true,
            remark: ''
        },
        {
            id: 'pol_dse_diag_std',
            name: 'DSE 学情诊断 · 每周频次管控',
            scopeType: 'feature',
            moduleCode: 'dse',
            featureCode: 'dse.diagnosis.report',
            planCode: 'dse_std',
            cycleType: 'weekly',
            allowedDays: [1, 2, 3, 4, 5, 6, 7],
            timeStart: '00:00',
            timeEnd: '23:59',
            effectiveFrom: '2026-09-01',
            effectiveTo: '2027-08-31',
            maxCalls: 3,
            maxTokens: 100000,
            maxDurationMin: null,
            rpmLimit: 2,
            maxContextTurns: 4,
            maxOutputTokens: 4096,
            exceedAction: 'block',
            priority: 80,
            enabled: true,
            remark: ''
        },
        {
            id: 'pol_dse_vip_all',
            name: 'DSE 冲刺 VIP · 全功能高配额策略',
            scopeType: 'module',
            moduleCode: 'dse',
            featureCode: '',
            planCode: 'dse_vip',
            cycleType: 'daily',
            allowedDays: [1, 2, 3, 4, 5, 6, 7],
            timeStart: '06:00',
            timeEnd: '23:59',
            effectiveFrom: '2026-09-01',
            effectiveTo: '2027-08-31',
            maxCalls: 40,
            maxTokens: 350000,
            maxDurationMin: null,
            rpmLimit: 20,
            maxContextTurns: 20,
            maxOutputTokens: 8192,
            exceedAction: 'warn',
            priority: 90,
            enabled: true,
            remark: ''
        },
        {
            id: 'pol_free_trial',
            name: '免费体验用户 · 全局严控防刷策略',
            scopeType: 'global',
            moduleCode: '',
            featureCode: '',
            planCode: 'free',
            cycleType: 'daily',
            allowedDays: [1, 2, 3, 4, 5, 6, 7],
            timeStart: '08:00',
            timeEnd: '22:00',
            effectiveFrom: '2026-09-01',
            effectiveTo: '2027-08-31',
            maxCalls: 3,
            maxTokens: 25000,
            maxDurationMin: null,
            rpmLimit: 3,
            maxContextTurns: 5,
            maxOutputTokens: 1500,
            exceedAction: 'block',
            priority: 75,
            enabled: true,
            remark: ''
        }
    ];

    // =====================================================================
    // 5. 演示学员列表（涵盖多分类叠加、特批白名单与风控封禁场景）
    // =====================================================================
    const DEFAULT_USERS = [
        {
            userId: 'STU202601',
            userName: '陈梓涵',
            grade: '中六 · DSE 冲刺班',
            school: '深圳实验国际部',
            planCode: 'dse_vip',
            groupCodes: ['dse_vip', 'dse_camp'],
            status: 'active',
            isWhitelist: false,
            addonCalls: 20,
            addonTokens: 100000,
            addonDurationMin: 60,
            addonExpireAt: '2026-12-31',
            remark: '高活跃核心学员，每日高频练口语与英文写作'
        },
        {
            userId: 'STU202602',
            userName: '林星宇',
            grade: '中五 · DSE 强化班',
            school: '广州执信国际班',
            planCode: 'dse_std',
            groupCodes: ['dse_std'],
            status: 'warn',
            isWhitelist: false,
            addonCalls: 0,
            addonTokens: 0,
            addonDurationMin: 0,
            addonExpireAt: '',
            remark: '今日作业批改与口语使用率接近上限'
        },
        {
            userId: 'STU202603',
            userName: '王语嫣',
            grade: '中六 · DSE 全科班',
            school: '香港拔萃女书院',
            planCode: 'dse_vip',
            groupCodes: ['dse_vip'],
            status: 'active',
            isWhitelist: true,
            addonCalls: 50,
            addonTokens: 300000,
            addonDurationMin: 120,
            addonExpireAt: '2027-03-31',
            remark: '教研种子内测白名单账号（免受时段硬拦截）'
        },
        {
            userId: 'STU202604',
            userName: '周锐阳',
            grade: '中五 · DSE 理科班',
            school: '深圳中学国际方向',
            planCode: 'dse_std',
            groupCodes: ['dse_std'],
            status: 'active',
            isWhitelist: false,
            addonCalls: 10,
            addonTokens: 50000,
            addonDurationMin: 20,
            addonExpireAt: '2026-12-15',
            remark: '主攻数学作业批改与周末学情诊断'
        },
        {
            userId: 'STU202605',
            userName: '张子轩',
            grade: '中四 · DSE 预备班',
            school: '佛山诺德安达',
            planCode: 'free',
            groupCodes: ['free'],
            status: 'warn',
            isWhitelist: false,
            addonCalls: 0,
            addonTokens: 0,
            addonDurationMin: 0,
            addonExpireAt: '',
            remark: '免费试用账号，今日额度已满 100% 触发软引导'
        },
        {
            userId: 'STU202606',
            userName: '黄诗琪',
            grade: '中五 · DSE 文科班',
            school: '珠海德威合作校',
            planCode: 'school_b2b',
            groupCodes: ['dse_std', 'school_b2b'],
            status: 'active',
            isWhitelist: false,
            addonCalls: 0,
            addonTokens: 0,
            addonDurationMin: 0,
            addonExpireAt: '',
            remark: 'B 端合作校统一席位，同时归属标准会员与合作校分类'
        },
        {
            userId: 'STU202607',
            userName: '李浩然',
            grade: '中六 · DSE 强化班',
            school: '东莞清澜山合作班',
            planCode: 'dse_std',
            groupCodes: ['dse_std'],
            status: 'blocked',
            isWhitelist: false,
            addonCalls: 0,
            addonTokens: 0,
            addonDurationMin: 0,
            addonExpireAt: '',
            remark: '因疑似多端共享账号高频刷口语接口，已由风控临时限流封禁'
        },
        {
            userId: 'STU202608',
            userName: '吴思远',
            grade: '中四 · DSE 启蒙班',
            school: '深圳贝赛思预备',
            planCode: 'free',
            groupCodes: ['free'],
            status: 'active',
            isWhitelist: false,
            addonCalls: 5,
            addonTokens: 20000,
            addonDurationMin: 15,
            addonExpireAt: '2026-12-10',
            remark: '新注册体验用户，获赠新手体验加油包'
        }
    ];

    // =====================================================================
    // 6. 生成 7 天 AI 功能调用流水（58 条纯用量样本）
    // =====================================================================
    function generateSeedUsageLogs() {
        const rawSeeds = [
            { u: 'STU202601', f: 'dse.speaking.practice', t: '2026-11-27 08:15:20', inTok: 17200, outTok: 1950, dur: 540, lat: 1420, st: 'success' },
            { u: 'STU202601', f: 'dse.writing.en', t: '2026-11-27 10:12:45', inTok: 11700, outTok: 2950, dur: 480, lat: 4850, st: 'success' },
            { u: 'STU202601', f: 'dse.homework.grade', t: '2026-11-27 11:05:10', inTok: 4700, outTok: 920, dur: 65, lat: 1680, st: 'success' },
            { u: 'STU202601', f: 'dse.diagnosis.report', t: '2026-11-27 13:20:08', inTok: 26800, outTok: 3800, dur: 210, lat: 6420, st: 'success' },
            { u: 'STU202601', f: 'dse.speaking.practice', t: '2026-11-27 14:18:33', inTok: 19000, outTok: 2240, dur: 660, lat: 1380, st: 'success' },
            { u: 'STU202601', f: 'dse.writing.zh', t: '2026-11-27 13:52:40', inTok: 10300, outTok: 2450, dur: 390, lat: 4320, st: 'success' },

            { u: 'STU202602', f: 'dse.homework.grade', t: '2026-11-27 09:15:02', inTok: 4350, outTok: 880, dur: 55, lat: 1520, st: 'success' },
            { u: 'STU202602', f: 'dse.homework.grade', t: '2026-11-27 09:42:18', inTok: 4850, outTok: 910, dur: 50, lat: 1410, st: 'success' },
            { u: 'STU202602', f: 'dse.homework.grade', t: '2026-11-27 10:28:40', inTok: 4980, outTok: 840, dur: 48, lat: 1390, st: 'success' },
            { u: 'STU202602', f: 'dse.speaking.practice', t: '2026-11-27 12:35:00', inTok: 20500, outTok: 2480, dur: 840, lat: 1510, st: 'success' },
            { u: 'STU202602', f: 'dse.speaking.practice', t: '2026-11-27 13:10:15', inTok: 21500, outTok: 2350, dur: 780, lat: 1460, st: 'success' },
            { u: 'STU202602', f: 'dse.writing.en', t: '2026-11-27 14:06:12', inTok: 11200, outTok: 2760, dur: 420, lat: 4710, st: 'success' },
            { u: 'STU202602', f: 'dse.homework.grade', t: '2026-11-27 14:15:55', inTok: 5120, outTok: 760, dur: 42, lat: 1290, st: 'stream_est' },

            { u: 'STU202603', f: 'dse.writing.en', t: '2026-11-27 08:40:11', inTok: 12050, outTok: 3120, dur: 510, lat: 5120, st: 'success' },
            { u: 'STU202603', f: 'dse.writing.zh', t: '2026-11-27 10:05:30', inTok: 11150, outTok: 2680, dur: 460, lat: 4680, st: 'success' },
            { u: 'STU202603', f: 'dse.diagnosis.report', t: '2026-11-27 12:15:44', inTok: 29700, outTok: 4100, dur: 240, lat: 6850, st: 'success' },
            { u: 'STU202603', f: 'dse.speaking.practice', t: '2026-11-27 14:02:19', inTok: 17500, outTok: 1980, dur: 600, lat: 1350, st: 'success' },

            { u: 'STU202604', f: 'dse.homework.grade', t: '2026-11-27 09:50:12', inTok: 4480, outTok: 890, dur: 60, lat: 1490, st: 'success' },
            { u: 'STU202604', f: 'dse.homework.grade', t: '2026-11-27 12:48:27', inTok: 4760, outTok: 810, dur: 52, lat: 1360, st: 'success' },
            { u: 'STU202604', f: 'dse.diagnosis.report', t: '2026-11-27 13:38:05', inTok: 24700, outTok: 3420, dur: 195, lat: 5980, st: 'success' },

            { u: 'STU202605', f: 'dse.homework.grade', t: '2026-11-27 10:15:09', inTok: 4100, outTok: 820, dur: 70, lat: 1580, st: 'success' },
            { u: 'STU202605', f: 'dse.speaking.practice', t: '2026-11-27 12:10:42', inTok: 12000, outTok: 1450, dur: 540, lat: 1440, st: 'success' },
            { u: 'STU202605', f: 'dse.writing.en', t: '2026-11-27 13:45:11', inTok: 6300, outTok: 1280, dur: 180, lat: 1850, st: 'success' },

            { u: 'STU202606', f: 'dse.writing.zh', t: '2026-11-27 09:22:30', inTok: 10850, outTok: 2540, dur: 430, lat: 4510, st: 'success' },
            { u: 'STU202606', f: 'dse.writing.zh', t: '2026-11-27 13:05:19', inTok: 11120, outTok: 2390, dur: 380, lat: 4290, st: 'success' },
            { u: 'STU202606', f: 'dse.homework.grade', t: '2026-11-27 14:10:03', inTok: 4440, outTok: 790, dur: 45, lat: 1320, st: 'success' },

            { u: 'STU202608', f: 'dse.homework.grade', t: '2026-11-27 11:30:22', inTok: 3780, outTok: 760, dur: 58, lat: 1450, st: 'success' },

            { u: 'STU202601', f: 'dse.speaking.practice', t: '2026-11-26 19:20:00', inTok: 20400, outTok: 2380, dur: 720, lat: 1410, st: 'success' },
            { u: 'STU202601', f: 'dse.writing.en', t: '2026-11-26 20:15:14', inTok: 12050, outTok: 2890, dur: 450, lat: 4790, st: 'success' },
            { u: 'STU202602', f: 'dse.homework.grade', t: '2026-11-26 16:40:10', inTok: 4950, outTok: 870, dur: 60, lat: 1480, st: 'success' },
            { u: 'STU202602', f: 'dse.writing.zh', t: '2026-11-26 21:05:33', inTok: 10350, outTok: 2510, dur: 410, lat: 4410, st: 'success' },
            { u: 'STU202603', f: 'dse.diagnosis.report', t: '2026-11-26 18:50:12', inTok: 28100, outTok: 3960, dur: 225, lat: 6510, st: 'success' },
            { u: 'STU202604', f: 'dse.homework.grade', t: '2026-11-26 19:12:48', inTok: 4580, outTok: 840, dur: 52, lat: 1390, st: 'success' },
            { u: 'STU202606', f: 'dse.writing.en', t: '2026-11-26 15:18:05', inTok: 11300, outTok: 2680, dur: 390, lat: 4620, st: 'success' },
            { u: 'STU202607', f: 'dse.speaking.practice', t: '2026-11-26 15:45:00', inTok: 32400, outTok: 4850, dur: 1620, lat: 1790, st: 'success' },
            { u: 'STU202607', f: 'dse.speaking.practice', t: '2026-11-26 16:30:22', inTok: 34400, outTok: 4620, dur: 1560, lat: 1820, st: 'stream_est' },

            { u: 'STU202601', f: 'dse.writing.zh', t: '2026-11-25 19:45:10', inTok: 10680, outTok: 2560, dur: 415, lat: 4460, st: 'success' },
            { u: 'STU202601', f: 'dse.homework.grade', t: '2026-11-25 20:30:44', inTok: 4820, outTok: 910, dur: 58, lat: 1410, st: 'success' },
            { u: 'STU202602', f: 'dse.speaking.practice', t: '2026-11-25 20:10:00', inTok: 18450, outTok: 2120, dur: 690, lat: 1450, st: 'success' },
            { u: 'STU202603', f: 'dse.writing.en', t: '2026-11-25 10:25:18', inTok: 12680, outTok: 3040, dur: 495, lat: 5020, st: 'success' },
            { u: 'STU202604', f: 'dse.diagnosis.report', t: '2026-11-25 21:20:09', inTok: 25100, outTok: 3550, dur: 205, lat: 6120, st: 'success' },
            { u: 'STU202606', f: 'dse.homework.grade', t: '2026-11-25 14:40:55', inTok: 4420, outTok: 830, dur: 54, lat: 1460, st: 'success' },

            { u: 'STU202601', f: 'dse.speaking.practice', t: '2026-11-24 19:05:30', inTok: 19100, outTok: 2190, dur: 660, lat: 1390, st: 'success' },
            { u: 'STU202602', f: 'dse.writing.en', t: '2026-11-24 15:30:12', inTok: 10950, outTok: 2710, dur: 430, lat: 4720, st: 'success' },
            { u: 'STU202603', f: 'dse.writing.zh', t: '2026-11-24 20:18:45', inTok: 11190, outTok: 2620, dur: 440, lat: 4550, st: 'success' },
            { u: 'STU202605', f: 'dse.homework.grade', t: '2026-11-24 18:40:20', inTok: 4110, outTok: 790, dur: 62, lat: 1510, st: 'success' },
            { u: 'STU202606', f: 'dse.speaking.practice', t: '2026-11-24 20:55:11', inTok: 16350, outTok: 1860, dur: 570, lat: 1420, st: 'success' },

            { u: 'STU202601', f: 'dse.diagnosis.report', t: '2026-11-23 20:00:15', inTok: 26450, outTok: 3720, dur: 215, lat: 6280, st: 'success' },
            { u: 'STU202602', f: 'dse.homework.grade', t: '2026-11-23 10:12:08', inTok: 4740, outTok: 860, dur: 55, lat: 1470, st: 'success' },
            { u: 'STU202604', f: 'dse.writing.en', t: '2026-11-23 19:35:40', inTok: 11080, outTok: 2590, dur: 395, lat: 4590, st: 'success' },
            { u: 'STU202607', f: 'dse.speaking.practice', t: '2026-11-23 14:22:00', inTok: 29800, outTok: 4320, dur: 1440, lat: 1740, st: 'success' },

            { u: 'STU202601', f: 'dse.writing.en', t: '2026-11-22 10:30:00', inTok: 12150, outTok: 2980, dur: 470, lat: 4880, st: 'success' },
            { u: 'STU202603', f: 'dse.speaking.practice', t: '2026-11-22 15:10:25', inTok: 19350, outTok: 2210, dur: 690, lat: 1370, st: 'success' },
            { u: 'STU202606', f: 'dse.diagnosis.report', t: '2026-11-22 16:45:00', inTok: 25400, outTok: 3490, dur: 190, lat: 6040, st: 'success' },

            { u: 'STU202601', f: 'dse.homework.grade', t: '2026-11-21 14:20:10', inTok: 4880, outTok: 890, dur: 56, lat: 1400, st: 'success' },
            { u: 'STU202602', f: 'dse.speaking.practice', t: '2026-11-21 16:05:44', inTok: 17500, outTok: 2050, dur: 630, lat: 1430, st: 'success' },
            { u: 'STU202604', f: 'dse.writing.zh', t: '2026-11-21 19:50:18', inTok: 10420, outTok: 2480, dur: 400, lat: 4380, st: 'success' },
            { u: 'STU202608', f: 'dse.speaking.practice', t: '2026-11-21 11:15:30', inTok: 10350, outTok: 1320, dur: 420, lat: 1380, st: 'success' }
        ];

        const userMap = new Map(DEFAULT_USERS.map(x => [x.userId, x]));
        const featMap = new Map(DEFAULT_FEATURES.map(x => [x.featureCode, x]));

        return rawSeeds.map((r, idx) => {
            const user = userMap.get(r.u) || DEFAULT_USERS[0];
            const feat = featMap.get(r.f) || DEFAULT_FEATURES[0];
            return {
                id: 'REQ' + r.t.replace(/[-:\s]/g, '').slice(2, 12) + String(idx + 1).padStart(2, '0'),
                userId: user.userId,
                userName: user.userName,
                planCode: user.planCode,
                moduleCode: feat.moduleCode,
                capabilityCode: feat.capabilityCode,
                featureCode: feat.featureCode,
                featureName: feat.fullName,
                promptTokens: r.inTok,
                completionTokens: r.outTok,
                totalTokens: r.inTok + r.outTok,
                effectiveDurationSec: r.dur,
                latencyMs: r.lat,
                status: r.st,
                createdAt: r.t
            };
        }).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    }


  global.__AiAdminSeed = {
    STORAGE_KEY,
    DB_VERSION,
    TODAY_STR,
    DEFAULT_MODULES,
    CAPABILITY_META,
    DEFAULT_USER_GROUPS,
    PLAN_META,
    DEFAULT_CONTROL_SETTINGS,
    DEFAULT_FEATURES,
    DEFAULT_POLICIES,
    DEFAULT_USERS,
    generateSeedUsageLogs
  };
})(window);
