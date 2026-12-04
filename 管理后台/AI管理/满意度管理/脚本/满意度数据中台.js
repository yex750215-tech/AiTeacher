/**
 * 批改满意度管理 - 本地持久化与后端接口同步数据中台 (管理后台/AI管理/满意度管理/脚本/满意度数据中台.js)
 */
(function (global) {
    'use strict';

    const STORAGE_KEY = 'weixue_hw_satisfaction_db_v1';
    const DB_VERSION = '1.0.0';

    const DISLIKE_REASONS = [
        '批改结果有误',
        '题目或作答识别错误',
        '答案解析有错误',
        '解析不够详细 / 看不懂',
        '题目不是原题 / 框选不准',
        '解题方法不适合'
    ];

    const STATUS_META = {
        pending: { key: 'pending', label: '待处理', cls: 'bg-rose-50 text-rose-700 border-rose-200', dotCls: 'bg-rose-500' },
        processing: { key: 'processing', label: '核查中', cls: 'bg-amber-50 text-amber-800 border-amber-200', dotCls: 'bg-amber-500' },
        resolved: { key: 'resolved', label: '已解决', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', dotCls: 'bg-emerald-500' },
        ignored: { key: 'ignored', label: '已忽略', cls: 'bg-gray-100 text-gray-600 border-gray-300', dotCls: 'bg-gray-400' }
    };

    const ATTRIBUTIONS = [
        'OCR识别误差',
        '大模型判分偏差',
        '解析逻辑欠佳',
        '框选切题问题',
        '用户误操作',
        '其他'
    ];

    const SUBJECT_BADGE_MAP = {
        '数学': 'bg-blue-50 text-blue-700 border-blue-200',
        '英语': 'bg-purple-50 text-purple-700 border-purple-200',
        '语文': 'bg-rose-50 text-rose-700 border-rose-200',
        '物理': 'bg-indigo-50 text-indigo-700 border-indigo-200',
        '化学': 'bg-teal-50 text-teal-700 border-teal-200',
        '经济': 'bg-amber-50 text-amber-800 border-amber-200',
        '地理': 'bg-emerald-50 text-emerald-700 border-emerald-200'
    };

    function todayDateStr() {
        const d = new Date();
        const p = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    }

    function nowDatetimeStr() {
        const d = new Date();
        const p = (n) => String(n).padStart(2, '0');
        return `${todayDateStr()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
    }

    function getApiBaseUrl() {
        if (global.location && global.location.protocol && global.location.protocol.startsWith('http') && global.location.port === '8766') {
            return global.location.origin;
        }
        return 'http://127.0.0.1:8766';
    }

    function buildSeedFeedbacks() {
        const now = new Date();
        const fmt = (daysAgo, hh, mm) => {
            const d = new Date(now.getTime() - daysAgo * 86400000);
            const p = (n) => String(n).padStart(2, '0');
            return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(hh)}:${p(mm)}:00`;
        };

        return [
            {
                id: 'FB2026120101',
                recordKey: 'seed_fb_01',
                vote: 'dislike',
                reasons: ['解析不够详细 / 看不懂', '解题方法不适合'],
                note: '凑十法把9拆成2和7看懂了，但孩子还是习惯拆8，希望能对比两种拆法。',
                subject: '数学',
                grade: '小二',
                school: '香港培桥小学',
                studentUid: '#BB932401',
                studentName: '威小小',
                sampleId: 'sample_arithmetic',
                sampleTitle: '小学数学 · 20以内进位加法',
                questionId: 'q1',
                questionLabel: '8 + 9 = 16',
                questionType: '口算计算题 · 20以内进位加法',
                knowledgeName: '凑十法（8加几）拆数规律',
                studentAnswer: '8 + 9 = 16',
                correctAnswer: '8 + 9 = 17',
                isCorrect: false,
                analysisText: '8 + 9 = 17。可以用“凑十法”：把 9 拆成 2 和 7，先算 8 + 2 = 10，再算 10 + 7 = 17。',
                sourceType: '平板实拍',
                cropDataUrl: '',
                status: 'pending',
                attribution: '',
                handler: '',
                adminNote: '',
                handledAt: '',
                createdAt: fmt(0, 9, 42),
                updatedAt: fmt(0, 9, 42)
            },
            {
                id: 'FB2026120102',
                recordKey: 'seed_fb_02',
                vote: 'dislike',
                reasons: ['题目或作答识别错误'],
                note: '手写的 7 被识别成 1 了，导致本来算对的题被判错。',
                subject: '数学',
                grade: '小三',
                school: '深圳实验小学部',
                studentUid: '#ST202604',
                studentName: '周锐阳',
                sampleId: 'custom_17645001',
                sampleTitle: '实拍作业批改 · 两位加减法',
                questionId: 'custom_q2',
                questionLabel: '27 + 15 = 42',
                questionType: '竖式计算题 · 两位数进位加法',
                knowledgeName: '两位数进位加法',
                studentAnswer: '21 + 15 = 42',
                correctAnswer: '21 + 15 = 36',
                isCorrect: false,
                analysisText: '个位 1 + 5 = 6，十位 2 + 1 = 3，结果应为 36。',
                sourceType: '平板实拍',
                cropDataUrl: '',
                status: 'processing',
                attribution: 'OCR识别误差',
                handler: '林教研',
                adminNote: '已提取该手写样本加入数字 7/1 易混训练集，复核中。',
                handledAt: fmt(0, 10, 5),
                createdAt: fmt(0, 8, 55),
                updatedAt: fmt(0, 10, 5)
            },
            {
                id: 'FB2026120103',
                recordKey: 'seed_fb_03',
                vote: 'like',
                reasons: [],
                note: '',
                subject: '数学',
                grade: '中六',
                school: '香港拔萃女书院',
                studentUid: '#ST202603',
                studentName: '王语嫣',
                sampleId: 'sample_trig',
                sampleTitle: '高中数学 · 三角函数图像与性质',
                questionId: 'q_trig_1',
                questionLabel: '求 y = 2sin(2x + π/3) 的最小正周期与单调递增区间',
                questionType: '解答题 · 三角函数图像与性质',
                knowledgeName: '正弦型函数周期与单调区间',
                studentAnswer: 'T = π，递增区间 [-5π/12 + kπ, π/12 + kπ]',
                correctAnswer: 'T = π，单调递增区间为 [-5π/12 + kπ, π/12 + kπ] (k∈Z)',
                isCorrect: true,
                analysisText: '由 ω = 2 得周期 T = 2π/2 = π；令 -π/2 + 2kπ ≤ 2x + π/3 ≤ π/2 + 2kπ，解得单调递增区间。',
                sourceType: '平板示例',
                cropDataUrl: '',
                status: 'resolved',
                attribution: '',
                handler: '系统归档',
                adminNote: '用户明确点赞满意，无需额外介入。',
                handledAt: fmt(0, 9, 15),
                createdAt: fmt(0, 9, 15),
                updatedAt: fmt(0, 9, 15)
            },
            {
                id: 'FB2026113004',
                recordKey: 'seed_fb_04',
                vote: 'dislike',
                reasons: ['批改结果有误', '答案解析有错误'],
                note: '英语现在完成时 since + 过去时间点用 have lived 是对的，系统判错了。',
                subject: '英语',
                grade: '中四',
                school: '广州执信国际班',
                studentUid: '#ST202602',
                studentName: '林星宇',
                sampleId: 'custom_17644200',
                sampleTitle: 'DSE 英语文法练习批改',
                questionId: 'custom_q4',
                questionLabel: 'She ______ (live) in Hong Kong since 2018.',
                questionType: '语法填空 · 时态语态',
                knowledgeName: '现在完成时与延续性动词',
                studentAnswer: 'has lived',
                correctAnswer: 'lived',
                isCorrect: false,
                analysisText: '句中出现 2018，建议直接用一般过去时 lived。',
                sourceType: '平板实拍',
                cropDataUrl: '',
                status: 'resolved',
                attribution: '大模型判分偏差',
                handler: '陈教研',
                adminNote: '已修复提示词中对 since + 年份标志词的时态判分规则，并同步重算该题解析。',
                handledAt: fmt(1, 16, 40),
                createdAt: fmt(1, 14, 20),
                updatedAt: fmt(1, 16, 40)
            },
            {
                id: 'FB2026113005',
                recordKey: 'seed_fb_05',
                vote: 'dislike',
                reasons: ['题目不是原题 / 框选不准'],
                note: '把旁边一道应用题的题号框进来了，识别出两道题混在一起。',
                subject: '数学',
                grade: '中一',
                school: '深圳中学国际方向',
                studentUid: '#ST202601',
                studentName: '陈梓涵',
                sampleId: 'custom_17644110',
                sampleTitle: '实拍作业批改 · 一元一次方程',
                questionId: 'custom_q1',
                questionLabel: '3(x - 2) = 12 (3)',
                questionType: '解方程 · 一元一次方程',
                knowledgeName: '去括号解一元一次方程',
                studentAnswer: '3(x - 2) = 12，x = 6',
                correctAnswer: 'x = 6',
                isCorrect: false,
                analysisText: '方程右侧多识别了题号 (3)，导致判定结果偏差。',
                sourceType: '平板实拍',
                cropDataUrl: '',
                status: 'pending',
                attribution: '',
                handler: '',
                adminNote: '',
                handledAt: '',
                createdAt: fmt(1, 19, 12),
                updatedAt: fmt(1, 19, 12)
            },
            {
                id: 'FB2026112906',
                recordKey: 'seed_fb_06',
                vote: 'like',
                reasons: [],
                note: '',
                subject: '数学',
                grade: '小二',
                school: '香港培桥小学',
                studentUid: '#BB932401',
                studentName: '威小小',
                sampleId: 'sample_arithmetic',
                sampleTitle: '小学数学 · 20以内进位加法',
                questionId: 'q2',
                questionLabel: '3 + 5 = 8',
                questionType: '口算计算题 · 10以内加法',
                knowledgeName: '10以内加减法口算',
                studentAnswer: '3 + 5 = 8',
                correctAnswer: '3 + 5 = 8',
                isCorrect: true,
                analysisText: '计算正确，3 与 5 合起来是 8。',
                sourceType: '平板示例',
                cropDataUrl: '',
                status: 'resolved',
                attribution: '',
                handler: '系统归档',
                adminNote: '',
                handledAt: fmt(2, 18, 5),
                createdAt: fmt(2, 18, 5),
                updatedAt: fmt(2, 18, 5)
            },
            {
                id: 'FB2026112907',
                recordKey: 'seed_fb_07',
                vote: 'like',
                reasons: [],
                note: '',
                subject: '语文',
                grade: '中五',
                school: '珠海德威合作校',
                studentUid: '#ST202606',
                studentName: '黄诗琪',
                sampleId: 'custom_17643100',
                sampleTitle: 'DSE 中文文言文翻译批改',
                questionId: 'custom_q3',
                questionLabel: '解释“微斯人，吾谁与归”中“微”的含义',
                questionType: '文言实词 · 词义辨析',
                knowledgeName: '文言实词一词多义',
                studentAnswer: '如果没有',
                correctAnswer: '如果没有',
                isCorrect: true,
                analysisText: '“微”在此处作否定副词，意为“如果没有”。',
                sourceType: '平板实拍',
                cropDataUrl: '',
                status: 'resolved',
                attribution: '',
                handler: '系统归档',
                adminNote: '',
                handledAt: fmt(2, 20, 30),
                createdAt: fmt(2, 20, 30),
                updatedAt: fmt(2, 20, 30)
            },
            {
                id: 'FB2026112808',
                recordKey: 'seed_fb_08',
                vote: 'dislike',
                reasons: ['解析不够详细 / 看不懂'],
                note: '直接给了结论，中间移项变号的过程跳太快了。',
                subject: '数学',
                grade: '中二',
                school: '佛山诺德安达',
                studentUid: '#ST202605',
                studentName: '张子轩',
                sampleId: 'custom_17642150',
                sampleTitle: '实拍作业批改 · 二元一次方程组',
                questionId: 'custom_q2',
                questionLabel: '2x + y = 7, x - y = 2',
                questionType: '计算题 · 二元一次方程组',
                knowledgeName: '加减消元法',
                studentAnswer: 'x = 3, y = 2',
                correctAnswer: 'x = 3, y = 1',
                isCorrect: false,
                analysisText: '两式相加得 3x = 9，故 x = 3，代入得 y = 1。',
                sourceType: '平板实拍',
                cropDataUrl: '',
                status: 'resolved',
                attribution: '解析逻辑欠佳',
                handler: '张教研',
                adminNote: '已补充代入验算步骤模板，要求解析写出完整回代算式。',
                handledAt: fmt(3, 15, 10),
                createdAt: fmt(3, 11, 25),
                updatedAt: fmt(3, 15, 10)
            },
            {
                id: 'FB2026112709',
                recordKey: 'seed_fb_09',
                vote: 'like',
                reasons: [],
                note: '',
                subject: '英语',
                grade: '中五',
                school: '香港拔萃女书院',
                studentUid: '#ST202603',
                studentName: '王语嫣',
                sampleId: 'custom_17641120',
                sampleTitle: 'DSE Reading Comprehension 批改',
                questionId: 'custom_q1',
                questionLabel: 'What does "it" in line 14 refer to?',
                questionType: '阅读理解 · 指代题',
                knowledgeName: '代词指代定位技巧',
                studentAnswer: 'the municipal recycling scheme',
                correctAnswer: 'the municipal recycling scheme',
                isCorrect: true,
                analysisText: '结合前一句主语，it 指代前文提到的市政回收计划。',
                sourceType: '平板实拍',
                cropDataUrl: '',
                status: 'resolved',
                attribution: '',
                handler: '系统归档',
                adminNote: '',
                handledAt: fmt(4, 17, 15),
                createdAt: fmt(4, 17, 15),
                updatedAt: fmt(4, 17, 15)
            },
            {
                id: 'FB2026112610',
                recordKey: 'seed_fb_10',
                vote: 'dislike',
                reasons: ['解题方法不适合'],
                note: '点错了，其实挺满意的。',
                subject: '数学',
                grade: '小四',
                school: '深圳贝赛思预备',
                studentUid: '#ST202608',
                studentName: '吴思远',
                sampleId: 'custom_17640100',
                sampleTitle: '简便运算练习',
                questionId: 'custom_q1',
                questionLabel: '25 × 32 × 125',
                questionType: '计算题 · 乘法结合律',
                knowledgeName: '拆数凑整简便计算',
                studentAnswer: '100000',
                correctAnswer: '100000',
                isCorrect: true,
                analysisText: '将 32 拆成 4 × 8，利用乘法交换与结合律计算 (25×4)×(8×125) = 100000。',
                sourceType: '平板实拍',
                cropDataUrl: '',
                status: 'ignored',
                attribution: '用户误操作',
                handler: '运营管理员',
                adminNote: '学生在补充说明中注明为误触，批改与解析核查无误，归档忽略。',
                handledAt: fmt(5, 10, 40),
                createdAt: fmt(5, 10, 12),
                updatedAt: fmt(5, 10, 40)
            },
            {
                id: 'FB2026112511',
                recordKey: 'seed_fb_11',
                vote: 'like',
                reasons: [],
                note: '',
                subject: '数学',
                grade: '小二',
                school: '香港培桥小学',
                studentUid: '#BB932401',
                studentName: '威小小',
                sampleId: 'sample_arithmetic',
                sampleTitle: '小学数学 · 20以内进位加法',
                questionId: 'q3',
                questionLabel: '4 + 7 = 12',
                questionType: '口算计算题 · 20以内进位加法',
                knowledgeName: '大数凑十法（7加几）',
                studentAnswer: '4 + 7 = 12',
                correctAnswer: '4 + 7 = 11',
                isCorrect: false,
                analysisText: '可以用“凑十法”：把 4 拆成 1 和 3，先算 3 + 7 = 10，再算 10 + 1 = 11。',
                sourceType: '平板示例',
                cropDataUrl: '',
                status: 'resolved',
                attribution: '',
                handler: '系统归档',
                adminNote: '',
                handledAt: fmt(6, 19, 45),
                createdAt: fmt(6, 19, 45),
                updatedAt: fmt(6, 19, 45)
            },
            {
                id: 'FB2026112512',
                recordKey: 'seed_fb_12',
                vote: 'like',
                reasons: [],
                note: '',
                subject: '物理',
                grade: '中五',
                school: '香港培桥中学',
                studentUid: '#BB932401',
                studentName: '威小小',
                sampleId: 'custom_17639500',
                sampleTitle: 'HKDSE Physics 力学受力分析',
                questionId: 'custom_q1',
                questionLabel: '斜面静止木块摩擦力方向判断',
                questionType: '选择题 · 静摩擦力',
                knowledgeName: '受力分析与静摩擦力方向',
                studentAnswer: '沿斜面向上',
                correctAnswer: '沿斜面向上',
                isCorrect: true,
                analysisText: '重力沿斜面向下的分力使木块有下滑趋势，故静摩擦力沿斜面向上。',
                sourceType: '平板实拍',
                cropDataUrl: '',
                status: 'resolved',
                attribution: '',
                handler: '系统归档',
                adminNote: '',
                handledAt: fmt(6, 20, 18),
                createdAt: fmt(6, 20, 18),
                updatedAt: fmt(6, 20, 18)
            }
        ];
    }

    let state = null;
    let serverConnected = false;
    const listeners = new Set();

    function normalizeItem(it) {
        const vote = it.vote === 'like' ? 'like' : 'dislike';
        const status = STATUS_META[it.status] ? it.status : (vote === 'like' ? 'resolved' : 'pending');
        return {
            ...it,
            vote,
            reasons: Array.isArray(it.reasons) ? it.reasons : [],
            note: String(it.note || ''),
            subject: String(it.subject || '数学'),
            status,
            createdAt: String(it.createdAt || nowDatetimeStr()),
            updatedAt: String(it.updatedAt || it.createdAt || nowDatetimeStr())
        };
    }

    function sortByTimeDesc(items) {
        return (items || []).slice().sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
    }

    function init() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && Array.isArray(parsed.items)) {
                    state = {
                        version: DB_VERSION,
                        updatedAt: parsed.updatedAt || nowDatetimeStr(),
                        items: sortByTimeDesc(parsed.items.map(normalizeItem))
                    };
                    return state;
                }
            }
        } catch (e) {}
        state = {
            version: DB_VERSION,
            updatedAt: nowDatetimeStr(),
            items: sortByTimeDesc(buildSeedFeedbacks().map(normalizeItem))
        };
        save(true);
        return state;
    }

    function save(silent = false) {
        if (!state) init();
        state.updatedAt = nowDatetimeStr();
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) {}
        if (!silent) {
            listeners.forEach((fn) => {
                try { fn(state); } catch (err) { console.error(err); }
            });
        }
    }

    function reloadFromLocalStorage(silent = false) {
        state = null;
        init();
        if (!silent) {
            listeners.forEach((fn) => {
                try { fn(state); } catch (err) { console.error(err); }
            });
        }
        return state;
    }

    function getState() {
        if (!state) init();
        return state;
    }

    function subscribe(fn) {
        listeners.add(fn);
        return () => listeners.delete(fn);
    }

    function isServerConnected() {
        return serverConnected;
    }

    async function syncFromServer(silent = false) {
        try {
            const resp = await fetch(getApiBaseUrl() + '/api/homework/feedback', { cache: 'no-store' });
            if (!resp.ok) throw new Error('HTTP ' + resp.status);
            const data = await resp.json();
            if (data && data.ok && Array.isArray(data.items)) {
                serverConnected = true;
                const localItems = getState().items || [];
                const mergedMap = new Map();
                data.items.forEach((it) => {
                    const norm = normalizeItem(it);
                    mergedMap.set(norm.recordKey || norm.id, norm);
                });
                // 若本地存在尚未同步到后端的新反馈，保留并合并
                localItems.forEach((it) => {
                    const k = it.recordKey || it.id;
                    const existing = mergedMap.get(k);
                    if (!existing) {
                        mergedMap.set(k, normalizeItem(it));
                    } else if ((it.updatedAt || '') > (existing.updatedAt || '')) {
                        mergedMap.set(k, normalizeItem(it));
                    }
                });
                state = {
                    version: DB_VERSION,
                    updatedAt: data.updatedAt || nowDatetimeStr(),
                    items: sortByTimeDesc(Array.from(mergedMap.values()))
                };
                save(silent);
                return { ok: true, serverConnected: true, count: state.items.length };
            }
        } catch (e) {
            serverConnected = false;
        }
        return { ok: false, serverConnected };
    }

    async function updateFeedback(ids, patch) {
        const db = getState();
        const idList = Array.isArray(ids) ? ids : [ids];
        const idSet = new Set(idList.map(String));
        const now = nowDatetimeStr();
        let updatedCount = 0;

        db.items.forEach((item) => {
            if (!idSet.has(item.id) && !idSet.has(item.recordKey)) return;
            if (patch.status && STATUS_META[patch.status]) item.status = patch.status;
            if (patch.attribution !== undefined) item.attribution = String(patch.attribution || '').trim();
            if (patch.handler !== undefined) item.handler = String(patch.handler || '').trim();
            if (patch.adminNote !== undefined) item.adminNote = String(patch.adminNote || '').trim();
            item.handledAt = item.status === 'pending' ? '' : (patch.handledAt || now);
            item.updatedAt = now;
            updatedCount += 1;
        });

        save();

        try {
            const resp = await fetch(getApiBaseUrl() + '/api/homework/feedback/handle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids: idList, ...patch })
            });
            if (resp.ok) serverConnected = true;
        } catch (e) {}

        return { ok: updatedCount > 0, updatedCount };
    }

    async function deleteFeedback(ids) {
        const db = getState();
        const idList = Array.isArray(ids) ? ids : [ids];
        const idSet = new Set(idList.map(String));
        const before = db.items.length;
        db.items = db.items.filter((it) => !idSet.has(it.id) && !idSet.has(it.recordKey));
        save();

        try {
            const resp = await fetch(getApiBaseUrl() + '/api/homework/feedback/delete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids: idList })
            });
            if (resp.ok) serverConnected = true;
        } catch (e) {}

        return { ok: true, deletedCount: before - db.items.length };
    }

    function resetToDefault() {
        state = {
            version: DB_VERSION,
            updatedAt: nowDatetimeStr(),
            items: sortByTimeDesc(buildSeedFeedbacks().map(normalizeItem))
        };
        save();
        fetch(getApiBaseUrl() + '/api/homework/feedback/reset', { method: 'POST' })
            .then((r) => { if (r.ok) serverConnected = true; })
            .catch(() => {});
        return state;
    }

    function filterByPeriodAndSubject(items, period = '7d', subject = '') {
        const today = todayDateStr();
        const todayEnd = new Date(today + 'T23:59:59');
        return (items || []).filter((it) => {
            if (subject && it.subject !== subject) return false;
            if (period === 'all') return true;
            const dStr = (it.createdAt || '').slice(0, 10);
            if (!dStr) return true;
            if (period === 'today') return dStr === today;
            const d = new Date(dStr + 'T12:00:00');
            const diffDays = Math.floor((todayEnd - d) / 86400000);
            if (period === '7d') return diffDays >= 0 && diffDays < 7;
            if (period === '30d') return diffDays >= 0 && diffDays < 30;
            return true;
        });
    }

    function getKPIs(period = '7d', subject = '') {
        const db = getState();
        const items = filterByPeriodAndSubject(db.items, period, subject);
        const today = todayDateStr();
        const todayItems = items.filter((x) => (x.createdAt || '').slice(0, 10) === today);
        const total = items.length;
        const likeCount = items.filter((x) => x.vote === 'like').length;
        const dislikeItems = items.filter((x) => x.vote === 'dislike');
        const dislikeCount = dislikeItems.length;
        const satRate = total > 0 ? Math.round((likeCount / total) * 100) : 0;
        const pendingCount = dislikeItems.filter((x) => x.status === 'pending').length;
        const processingCount = dislikeItems.filter((x) => x.status === 'processing').length;
        const closedDislike = dislikeItems.filter((x) => x.status === 'resolved' || x.status === 'ignored').length;
        const closeRate = dislikeCount > 0 ? Math.round((closedDislike / dislikeCount) * 100) : 100;

        const reasonStats = getReasonStats(period, subject);
        const topReason = reasonStats.length ? reasonStats[0] : null;

        return {
            total,
            todayCount: todayItems.length,
            likeCount,
            dislikeCount,
            satRate,
            pendingCount,
            processingCount,
            closedDislike,
            closeRate,
            topReason
        };
    }

    function getDailyTrend(subject = '') {
        const db = getState();
        const now = new Date();
        const days = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(now.getTime() - i * 86400000);
            const p = (n) => String(n).padStart(2, '0');
            const dateStr = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
            days.push({ date: dateStr, label: dateStr.slice(5) });
        }
        const scoped = (db.items || []).filter((it) => !subject || it.subject === subject);
        return days.map((d) => {
            const dayItems = scoped.filter((it) => (it.createdAt || '').slice(0, 10) === d.date);
            const like = dayItems.filter((it) => it.vote === 'like').length;
            const dislike = dayItems.filter((it) => it.vote === 'dislike').length;
            const total = like + dislike;
            const rate = total > 0 ? Math.round((like / total) * 100) : 0;
            return { ...d, like, dislike, total, rate };
        });
    }

    function getReasonStats(period = '7d', subject = '') {
        const db = getState();
        const dislikes = filterByPeriodAndSubject(db.items, period, subject).filter((x) => x.vote === 'dislike');
        const map = new Map();
        DISLIKE_REASONS.forEach((r) => map.set(r, { reason: r, count: 0, pending: 0 }));

        let extraOnly = 0;
        let extraPending = 0;
        dislikes.forEach((it) => {
            const rs = Array.isArray(it.reasons) && it.reasons.length ? it.reasons : [];
            if (!rs.length) {
                extraOnly += 1;
                if (it.status === 'pending') extraPending += 1;
                return;
            }
            rs.forEach((r) => {
                if (!map.has(r)) map.set(r, { reason: r, count: 0, pending: 0 });
                const entry = map.get(r);
                entry.count += 1;
                if (it.status === 'pending') entry.pending += 1;
            });
        });

        const list = Array.from(map.values());
        if (extraOnly > 0) {
            list.push({ reason: '仅文字补充说明', count: extraOnly, pending: extraPending });
        }

        const totalDislikes = dislikes.length || 1;
        return list
            .map((entry) => ({
                ...entry,
                pct: Math.round((entry.count / totalDislikes) * 100)
            }))
            .sort((a, b) => b.count - a.count);
    }

    function getSubjectStats(period = '7d') {
        const db = getState();
        const items = filterByPeriodAndSubject(db.items, period, '');
        const map = new Map();
        items.forEach((it) => {
            const subj = it.subject || '数学';
            if (!map.has(subj)) {
                map.set(subj, { subject: subj, total: 0, like: 0, dislike: 0, pending: 0, resolved: 0 });
            }
            const s = map.get(subj);
            s.total += 1;
            if (it.vote === 'like') s.like += 1;
            else {
                s.dislike += 1;
                if (it.status === 'pending') s.pending += 1;
                if (it.status === 'resolved' || it.status === 'ignored') s.resolved += 1;
            }
        });
        return Array.from(map.values())
            .map((s) => ({
                ...s,
                satRate: s.total > 0 ? Math.round((s.like / s.total) * 100) : 0
            }))
            .sort((a, b) => b.total - a.total);
    }

    function getSubjectsList() {
        const db = getState();
        const set = new Set(['数学', '英语', '语文', '物理']);
        db.items.forEach((it) => { if (it.subject) set.add(it.subject); });
        return Array.from(set);
    }

    function exportCSV(items, prefix = '作业批改满意度反馈') {
        const headers = [
            '反馈编号', '评价时间', '评价态度', '处理状态', '不满意原因', '补充说明',
            '学科', '年级', '学校', '学员姓名', '学员ID',
            '题目内容', '学生作答', '参考答案', 'AI原判', '来源',
            '问题归因', '处理人', '教研处理备注', '处理时间'
        ];
        const rows = (items || []).map((it) => [
            it.id,
            it.createdAt,
            it.vote === 'like' ? '满意' : '不满意',
            (STATUS_META[it.status] || {}).label || it.status,
            (it.reasons || []).join('；'),
            it.note || '',
            it.subject || '',
            it.grade || '',
            it.school || '',
            it.studentName || '',
            it.studentUid || '',
            it.questionLabel || '',
            it.studentAnswer || '',
            it.correctAnswer || '',
            it.isCorrect ? '答对' : '答错',
            it.sourceType || '',
            it.attribution || '',
            it.handler || '',
            it.adminNote || '',
            it.handledAt || ''
        ]);
        const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${prefix}_${todayDateStr()}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    }

    global.HwSatisfactionDB = {
        DISLIKE_REASONS,
        STATUS_META,
        ATTRIBUTIONS,
        SUBJECT_BADGE_MAP,
        getState,
        subscribe,
        reloadFromLocalStorage,
        syncFromServer,
        isServerConnected,
        updateFeedback,
        deleteFeedback,
        resetToDefault,
        filterByPeriodAndScope: filterByPeriodAndSubject,
        getKPIs,
        getDailyTrend,
        getReasonStats,
        getSubjectStats,
        getSubjectsList,
        exportCSV
    };
})(window);
