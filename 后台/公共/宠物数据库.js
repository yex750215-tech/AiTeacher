/**
 * 宠物管理后台 - 本地关系型存储中台 (PetAdminDB)
 * 路径：公共/宠物数据库.js
 */
(function (global) {
    const STORAGE_KEY = 'weixue_pet_admin_db_v1';
    const DB_VERSION = '1.7.0';

    // =====================================================================
    // 1. Lv1 -> Lv15 等级成长配置（严格匹配需求表，日均35题约3年满级）
    // =====================================================================
    const DEFAULT_LEVEL_STAGES = [
        {
            stageIndex: 1, fromLevel: 1, toLevel: 2,
            intimacyCount: 3,
            pointCosts: [5, 5, 20],
            title: '初阶启蒙 · 萌兔相伴',
            desc: '开启智慧学习旅程，每日做题攒萝卜',
            avatar: '资源/萌兔/萌兔_等级1.png',
            perks: ['解锁初始主角【学伴萌兔】', '解锁默认场景【丛林探险】', '开启每日投喂上限 100']
        },
        {
            stageIndex: 2, fromLevel: 2, toLevel: 3,
            intimacyCount: 7,
            pointCosts: [20, 50, 55, 55, 60, 60, 60],
            title: '冰雪奇缘 · 思维启迪',
            desc: '探索纯白雪境，思维更加清晰敏捷',
            avatar: '资源/萌兔/萌兔_等级2.png',
            perks: ['解锁伴学场景【极光雪境】', '解锁伙伴【龙宝特工】']
        },
        {
            stageIndex: 3, fromLevel: 3, toLevel: 4,
            intimacyCount: 8,
            pointCosts: [60, 65, 70, 75, 75, 80, 80, 80],
            title: '知识探索 · 稳步进阶',
            desc: '题目累积渐入佳境，专注习惯逐步养成',
            avatar: '资源/萌兔/萌兔_等级3.png',
            perks: ['解锁装扮【学院小圆镜】购买资格', '解锁萌兔专属鼓励台词包']
        },
        {
            stageIndex: 4, fromLevel: 4, toLevel: 5,
            intimacyCount: 9,
            pointCosts: [80, 85, 90, 95, 95, 100, 100, 100, 100],
            title: '智慧飞跃 · 默契升温',
            desc: '萌兔亲密度大幅提升，互动更加灵动',
            avatar: '资源/萌兔/萌兔_等级4.png',
            perks: ['轻抚萌兔触发大号爱心特效', '解锁装扮【元气胡萝卜发卡】']
        },
        {
            stageIndex: 5, fromLevel: 5, toLevel: 6,
            intimacyCount: 10,
            pointCosts: [100, 105, 110, 115, 115, 120, 120, 120, 120, 120],
            title: '遨游深蓝 · 潜心钻研',
            desc: '神秘深海珊瑚相伴，激发深度思考力',
            avatar: '资源/萌兔/萌兔_等级5.png',
            perks: ['解锁伴学场景【梦幻海底】', '解锁伙伴【蜜桃豚豚】']
        },
        {
            stageIndex: 6, fromLevel: 6, toLevel: 7,
            intimacyCount: 11,
            pointCosts: [120, 125, 130, 135, 135, 140, 140, 140, 140, 140, 140],
            title: '百尺竿头 · 破茧成蝶',
            desc: '半年学习里程碑，稳健积累成就感',
            avatar: '资源/萌兔/萌兔_等级5.png',
            perks: ['解锁装扮【星光小披风】', '解锁伴学档案金色边框']
        },
        {
            stageIndex: 7, fromLevel: 7, toLevel: 8,
            intimacyCount: 12,
            pointCosts: [140, 145, 150, 155, 155, 160, 160, 160, 160, 160, 160, 160],
            title: '田园牧歌 · 从容笃行',
            desc: '在绿意微风中持续练习，日积月累见真章',
            avatar: '资源/萌兔/萌兔_等级8.png',
            perks: ['解锁伴学场景【绿野牧歌】', '解锁伙伴【元气狮宝】']
        },
        {
            stageIndex: 8, fromLevel: 8, toLevel: 9,
            intimacyCount: 12,
            pointCosts: [160, 165, 170, 175, 175, 180, 180, 180, 180, 180, 180, 180],
            title: '春晖花谷 · 渐露锋芒',
            desc: '繁花似锦相伴，解题正确率节节攀升',
            avatar: '资源/萌兔/萌兔_等级8.png',
            perks: ['解锁伴学场景【春晖花谷】', '解锁装扮【春樱蝴蝶结领结】']
        },
        {
            stageIndex: 9, fromLevel: 9, toLevel: 10,
            intimacyCount: 13,
            pointCosts: [180, 185, 190, 195, 195, 200, 200, 200, 200, 200, 200, 200, 200],
            title: '天空之城 · 登高望远',
            desc: '登上云端圣殿，掌握核心解题秘诀',
            avatar: '资源/萌兔/萌兔_等级9.png',
            perks: ['解锁伴学场景【天空之城】', '解锁伙伴【团子柴柴】']
        },
        {
            stageIndex: 10, fromLevel: 10, toLevel: 11,
            intimacyCount: 13,
            pointCosts: [200, 205, 210, 210, 215, 215, 215, 215, 215, 215, 215, 215, 215],
            title: '暮色湖畔 · 沉静致远',
            desc: '湖光山色倒影，专注解题心无旁骛',
            avatar: '资源/萌兔/萌兔_等级10.png',
            perks: ['解锁伴学场景【暮色湖畔】', '解锁装扮【云端智慧魔法杖】']
        },
        {
            stageIndex: 11, fromLevel: 11, toLevel: 12,
            intimacyCount: 14,
            pointCosts: [215, 220, 225, 225, 230, 230, 230, 230, 230, 230, 230, 230, 230, 230],
            title: '清凉海湾 · 乘风破浪',
            desc: '迎向高阶挑战，保持每日稳定学习节奏',
            avatar: '资源/萌兔/萌兔_等级10.png',
            perks: ['解锁伴学场景【清凉海湾】', '解锁伴学场景【糖果小镇】']
        },
        {
            stageIndex: 12, fromLevel: 12, toLevel: 13,
            intimacyCount: 14,
            pointCosts: [230, 235, 240, 240, 240, 240, 240, 240, 240, 240, 240, 240, 240, 240],
            title: '竹林幽境 · 雅韵修心',
            desc: '翠竹流水为伴，磨砺扎实学科功底',
            avatar: '资源/萌兔/萌兔_等级9.png',
            perks: ['解锁伴学场景【竹林幽境】', '专属称号【博学雅士】']
        },
        {
            stageIndex: 13, fromLevel: 13, toLevel: 14,
            intimacyCount: 15,
            pointCosts: [240, 245, 245, 245, 245, 245, 245, 245, 245, 245, 245, 245, 245, 245, 245],
            title: '金秋暖阳 · 硕果盈枝',
            desc: '迈向满级冲刺阶段，沉淀三年学习成果',
            avatar: '资源/萌兔/萌兔_等级10.png',
            perks: ['解锁伴学场景【金秋暖阳】', '解锁伴学场景【云巅仙境】']
        },
        {
            stageIndex: 14, fromLevel: 14, toLevel: 15,
            intimacyCount: 15,
            pointCosts: [245, 250, 250, 250, 250, 250, 250, 250, 250, 250, 250, 250, 250, 250, 250],
            title: '璀璨星海 · 满级大圆满',
            desc: '三年厚积薄发，达成 Lv.15 至高伴学荣耀',
            avatar: '资源/萌兔/萌兔_等级10.png',
            perks: ['解锁终极伴学场景【璀璨星海】', '解锁终极装扮【星辰宗师皇冠】']
        }
    ];

    const DEFAULT_MAX_LEVEL_PROFILE = {
        level: 15,
        title: 'Lv.15 璀璨星海 · 满级宗师',
        desc: '已达当前版本最高等级 Lv.15，萌兔将持续伴学守护',
        avatar: '资源/萌兔/萌兔_等级10.png',
        maxLevelFeedPolicy: 'stop_exp_warn'
    };

    // =====================================================================
    // 2. 胡萝卜获取与消耗规则
    // =====================================================================
    const DEFAULT_CARROT_CONFIG = {
        pointsPerCarrot: 1,
        dailyQuestionsTarget: 35,
        shelfLifeDays: 7,
        expireStrategy: 'fifo_exact_7d',
        dailySuggestedFeed: 100,
        dailyFeedCap: 100,
        heartUnitCost: 20,
        batchFeedCount: 5,
        batchOverflowPolicy: 'smart_cap',
        expiryWarningHours: 48,
        channels: [
            {
                id: 'ch_quiz', code: 'quiz', name: '做题练习',
                icon: '资源/图标/攻略_趣味问答.png',
                devStatus: 'developed', enabled: true, rewardPerUnit: 1, dailyCap: 500,
                unitLabel: '每答对 1 题',
                ruleDesc: '课内/刷题模块答对1题立即发放1根胡萝卜（=1积分），每日建议完成35题。',
                clientTip: '每日巩固课内题目，答对得胡萝卜'
            },
            {
                id: 'ch_word', code: 'word', name: '背单词',
                icon: '资源/图标/攻略_单词记忆.png',
                devStatus: 'undeveloped', enabled: false, rewardPerUnit: 1, dailyCap: 500,
                unitLabel: '完成 1 组生词闯关',
                ruleDesc: '背单词业务联动模块尚未完成开发，当前阶段暂不可通过此渠道获取胡萝卜。',
                clientTip: '功能开发中，敬请期待'
            },
            {
                id: 'ch_oral', code: 'oral', name: '口语练习',
                icon: '资源/图标/攻略_口语对话.png',
                devStatus: 'undeveloped', enabled: false, rewardPerUnit: 1, dailyCap: 500,
                unitLabel: '完成 1 次AI口语测评',
                ruleDesc: '口语练习测评联动模块尚未完成开发，当前阶段暂不可通过此渠道获取胡萝卜。',
                clientTip: '功能开发中，敬请期待'
            }
        ]
    };

    // =====================================================================
    // 3. 装扮管理数据
    // =====================================================================
    const DEFAULT_OUTFITS = [
        { id: 'outfit_default', animKey: 'anim_outfit_default', name: '默认形象', isDefault: true, unlockType: 'level', unlockLevel: 1, pointPrice: 0, status: 'active', sort: 1, thumbUrl: '资源/装扮/装扮_默认形象.jpg', color: '#f59e0b', equippedCount: 3840, updatedAt: '2026-11-16 10:00' },
        { id: 'outfit_carrot', animKey: 'anim_outfit_carrot', name: '萝卜墩墩', isDefault: false, unlockType: 'level', unlockLevel: 3, pointPrice: 0, status: 'active', sort: 2, thumbUrl: '资源/装扮/装扮_萝卜墩墩.jpg', color: '#fb923c', equippedCount: 1620, updatedAt: '2026-11-16 10:00' },
        { id: 'outfit_fish', animKey: 'anim_outfit_fish', name: '啵啵鱼', isDefault: false, unlockType: 'level', unlockLevel: 6, pointPrice: 0, status: 'active', sort: 3, thumbUrl: '资源/装扮/装扮_啵啵鱼.jpg', color: '#38bdf8', equippedCount: 940, updatedAt: '2026-11-16 10:00' },
        { id: 'outfit_dino', animKey: 'anim_outfit_dino', name: '淘气暴龙', isDefault: false, unlockType: 'level', unlockLevel: 8, pointPrice: 0, status: 'active', sort: 4, thumbUrl: '资源/装扮/装扮_淘气暴龙.jpg', color: '#84cc16', equippedCount: 530, updatedAt: '2026-11-16 10:00' },
        { id: 'outfit_duck', animKey: 'anim_outfit_duck', name: '萌萌鸭', isDefault: false, unlockType: 'level', unlockLevel: 9, pointPrice: 0, status: 'active', sort: 5, thumbUrl: '资源/装扮/装扮_萌萌鸭.jpg', color: '#facc15', equippedCount: 380, updatedAt: '2026-11-16 10:00' },
        { id: 'outfit_hero', animKey: 'anim_outfit_hero', name: '侠客英雄', isDefault: false, unlockType: 'level', unlockLevel: 10, pointPrice: 0, status: 'active', sort: 6, thumbUrl: '资源/装扮/装扮_侠客英雄.jpg', color: '#0ea5e9', equippedCount: 245, updatedAt: '2026-11-16 10:00' },
        { id: 'outfit_astronaut', animKey: 'anim_outfit_astronaut', name: '星辰宇航', isDefault: false, unlockType: 'level', unlockLevel: 13, pointPrice: 0, status: 'active', sort: 7, thumbUrl: '资源/装扮/装扮_星辰宇航.jpg', color: '#6366f1', equippedCount: 92, updatedAt: '2026-11-16 10:00' }
    ];

    // =====================================================================
    // 4. 场景管理数据（13 个实景资源）
    // =====================================================================
    const DEFAULT_SCENES = [
        { id: 'forest', sceneKey: 'scene_forest', name: '丛林探险', unlockLevel: 1, legacyLevelReq: 'Lv.1', isDefault: true, status: 'active', sort: 1, desc: '奇幻森林胡萝卜最甜脆', bgUrl: '资源/场景/场景_森林.jpg', thumbUrl: '资源/场景/场景缩略图_森林.jpg', quote: '回到清新的丛林探险啦！这里的胡萝卜最甜脆啦~' },
        { id: 'snow', sceneKey: 'scene_snow', name: '极光雪境', unlockLevel: 2, legacyLevelReq: 'Lv.2', isDefault: false, status: 'active', sort: 2, desc: '冬日极光与纯净飘雪', bgUrl: '资源/场景/场景_雪地.jpg', thumbUrl: '资源/场景/场景缩略图_雪地.jpg', quote: '哇！下雪啦，极光好美呀！快摸摸我的兔毛暖和一下~' },
        { id: 'ocean', sceneKey: 'scene_ocean', name: '梦幻海底', unlockLevel: 5, legacyLevelReq: 'Lv.5', isDefault: false, status: 'active', sort: 3, desc: '缤纷珊瑚与深海微光', bgUrl: '资源/场景/场景_海洋.jpg', thumbUrl: '资源/场景/场景缩略图_海洋.jpg', quote: '咕噜咕噜~ 欢迎来到神秘梦幻的海底世界！好多彩色小鱼呀！' },
        { id: 'meadow', sceneKey: 'scene_meadow', name: '绿野牧歌', unlockLevel: 7, legacyLevelReq: 'Lv.8', isDefault: false, status: 'active', sort: 4, desc: '葱茏青草与清凉微风', bgUrl: '资源/场景/场景_扩展1.jpg', thumbUrl: '资源/场景/场景缩略图_扩展1.png', quote: '欢迎来到开阔的绿野牧场！这里的空气真清新呀~' },
        { id: 'blossom', sceneKey: 'scene_blossom', name: '春晖花谷', unlockLevel: 8, legacyLevelReq: 'Lv.9', isDefault: false, status: 'active', sort: 5, desc: '繁花似锦与和煦阳光', bgUrl: '资源/场景/场景_扩展3.jpg', thumbUrl: '资源/场景/场景缩略图_扩展3.png', quote: '来到春晖花谷啦！繁花盛开，微风拂面好舒服呀~' },
        { id: 'sky_castle', sceneKey: 'scene_sky_castle', name: '天空之城', unlockLevel: 9, legacyLevelReq: 'Lv.10', isDefault: false, status: 'active', sort: 6, desc: '浮空群岛与梦幻圣殿', bgUrl: '资源/场景/场景_扩展4.jpg', thumbUrl: '资源/场景/场景缩略图_扩展4.png', quote: '哇！这里是天空之城！浮空岛屿好壮观呀~' },
        { id: 'twilight_lake', sceneKey: 'scene_twilight_lake', name: '暮色湖畔', unlockLevel: 10, legacyLevelReq: 'Lv.11', isDefault: false, status: 'active', sort: 7, desc: '静谧山峦与倒影涟漪', bgUrl: '资源/场景/场景_扩展0.jpg', thumbUrl: '资源/场景/场景缩略图_扩展0.png', quote: '暮色湖畔波光粼粼，静悄悄的太惬意啦~' },
        { id: 'aqua_bay', sceneKey: 'scene_aqua_bay', name: '清凉海湾', unlockLevel: 11, legacyLevelReq: 'Lv.12', isDefault: false, status: 'active', sort: 8, desc: '碧波水瀑与热带浅滩', bgUrl: '资源/场景/场景_扩展8.jpg', thumbUrl: '资源/场景/场景缩略图_扩展8.png', quote: '浪花朵朵，清凉海湾的阳光真灿烂！' },
        { id: 'candy_town', sceneKey: 'scene_candy_town', name: '糖果小镇', unlockLevel: 11, legacyLevelReq: 'Lv.13', isDefault: false, status: 'active', sort: 9, desc: '粉彩糖云与梦幻甜点', bgUrl: '资源/场景/场景_扩展5.jpg', thumbUrl: '资源/场景/场景缩略图_扩展5.png', quote: '到处都是甜甜的糖果和马卡龙，真想咬一口~' },
        { id: 'bamboo_grove', sceneKey: 'scene_bamboo_grove', name: '竹林幽境', unlockLevel: 12, legacyLevelReq: 'Lv.14', isDefault: false, status: 'active', sort: 10, desc: '翠竹掩映与清泉石涧', bgUrl: '资源/场景/场景_扩展9.jpg', thumbUrl: '资源/场景/场景缩略图_扩展9.png', quote: '翠竹挺拔，微风送爽，这里好适合专心学习！' },
        { id: 'golden_beach', sceneKey: 'scene_golden_beach', name: '金秋暖阳', unlockLevel: 13, legacyLevelReq: 'Lv.15', isDefault: false, status: 'active', sort: 11, desc: '落霞灿烂与金黄枫叶', bgUrl: '资源/场景/场景_扩展7.jpg', thumbUrl: '资源/场景/场景缩略图_扩展7.png', quote: '金黄的落叶像地毯一样，暖洋洋的好舒服！' },
        { id: 'cloud_realm', sceneKey: 'scene_cloud_realm', name: '云巅仙境', unlockLevel: 14, legacyLevelReq: 'Lv.16(原原型)', isDefault: false, status: 'active', sort: 12, desc: '冰晶玉宇与云海飘渺', bgUrl: '资源/场景/场景_扩展2.jpg', thumbUrl: '资源/场景/场景缩略图_扩展2.png', quote: '在云巅仙境漫步，像踩在棉花糖上一样软绵绵~' },
        { id: 'galaxy', sceneKey: 'scene_galaxy', name: '璀璨星海', unlockLevel: 15, legacyLevelReq: 'Lv.17(原原型)', isDefault: false, status: 'active', sort: 13, desc: '浩瀚星河与流光幻境（满级荣耀场景）', bgUrl: '资源/场景/场景_扩展6.jpg', thumbUrl: '资源/场景/场景缩略图_扩展6.png', quote: '恭喜达到 Lv.15 满级！欢迎来到终极伴学圣地【璀璨星海】！' }
    ];

    // =====================================================================
    // 5. 伙伴管理数据
    // =====================================================================
    const DEFAULT_PARTNERS = [
        { id: 'fox', partnerKey: 'partner_fox', name: '机灵萌狐', unlockLevel: 1, isDefault: true, status: 'active', sort: 1, personality: '思维敏捷，解题小神童', thumbUrl: '资源/伙伴/伙伴缩略图_1.png', spriteUrl: '资源/伙伴/伙伴立绘_1.png', quote: '哇！我是机灵萌狐，乖乖趴在萌兔身边陪你理清解题思路哦！' },
        { id: 'dino', partnerKey: 'partner_dino', name: '龙宝特工', unlockLevel: 2, isDefault: false, status: 'active', sort: 2, personality: '强健身躯，专注力爆棚', thumbUrl: '资源/伙伴/伙伴缩略图_2.png', spriteUrl: '资源/伙伴/伙伴立绘_2.png', quote: '嗷呜！龙宝特工就位，站在萌兔身边为你注入专注神力！' },
        { id: 'kitty', partnerKey: 'partner_kitty', name: '蜜桃豚豚', unlockLevel: 5, isDefault: false, status: 'active', sort: 3, personality: '软萌可爱，陪伴不孤单', thumbUrl: '资源/伙伴/伙伴缩略图_3.png', spriteUrl: '资源/伙伴/伙伴立绘_3.png', quote: '咕噜咕噜~ 蜜桃豚豚靠在萌兔身旁的地上，学习一点也不累！' },
        { id: 'lion', partnerKey: 'partner_lion', name: '元气狮宝', unlockLevel: 7, isDefault: false, status: 'active', sort: 4, personality: '王者自信，英语好口才', thumbUrl: '资源/伙伴/伙伴缩略图_4.png', spriteUrl: '资源/伙伴/伙伴立绘_4.png', quote: '吼吼！元气狮宝陪伴在萌兔身边，今天也是元气满满的学霸！' },
        { id: 'panda', partnerKey: 'partner_panda', name: '团子柴柴', unlockLevel: 9, isDefault: false, status: 'active', sort: 5, personality: '顶尖学霸，全科大通关', thumbUrl: '资源/伙伴/伙伴缩略图_5.png', spriteUrl: '资源/伙伴/伙伴立绘_5.png', quote: '汪汪！团子柴柴趴在地上为你加油打气，全科题目大满贯！' }
    ];

    const DEFAULT_MAIN_PET = {
        defaultName: '兔宝',
        maxNameLength: 8,
        allowRename: true,
        sensitiveFilterEnabled: true,
        defaultVoiceTone: 'chibi',
        mainSprite: '资源/萌兔/萌兔主形象.png',
        avatarSprite: '资源/萌兔/萌兔头像.png',
        speechLines: [
            '今天也要一起加油背单词、刷题哦！',
            '每做对一道题，我都能吃到香甜的胡萝卜呢~',
            '学习累了可以摸摸我的耳朵放松一下呀！'
        ]
    };

    // =====================================================================
    // 6. 学员宠物资产与积分/胡萝卜收支明细
    // =====================================================================
    const DEFAULT_STUDENTS = [
        { studentId: 'STU10086', studentName: '林星宇', grade: '初二 · 数学培优', petName: '兔宝', level: 4, intimacyIndex: 2, nodeExp: 45, totalPointsEarned: 1230, totalCarrotsFed: 1185, totalCarrotsRedeemed: 30, totalCarrotsExpired: 3, carrotsBalance: 12, expiringWithin48h: 4, feedToday: 35, activeDays: 36, currentSceneId: 'snow', currentPartnerId: 'dino', equippedOutfits: ['outfit_02'], lastActiveAt: '2026-11-16 09:32' },
        { studentId: 'STU10092', studentName: '陈梓涵', grade: '高一 · DSE强化', petName: '雪球', level: 7, intimacyIndex: 5, nodeExp: 90, totalPointsEarned: 5280, totalCarrotsFed: 5110, totalCarrotsRedeemed: 120, totalCarrotsExpired: 15, carrotsBalance: 35, expiringWithin48h: 12, feedToday: 100, activeDays: 152, currentSceneId: 'meadow', currentPartnerId: 'lion', equippedOutfits: ['outfit_01', 'outfit_04'], lastActiveAt: '2026-11-16 09:15' },
        { studentId: 'STU10105', studentName: '张子轩', grade: '小六 · 剑桥预备', petName: '小胡萝卜', level: 1, intimacyIndex: 1, nodeExp: 3, totalPointsEarned: 22, totalCarrotsFed: 8, totalCarrotsRedeemed: 0, totalCarrotsExpired: 0, carrotsBalance: 14, expiringWithin48h: 0, feedToday: 8, activeDays: 2, currentSceneId: 'forest', currentPartnerId: 'fox', equippedOutfits: [], lastActiveAt: '2026-11-15 21:40' },
        { studentId: 'STU10118', studentName: '王语嫣', grade: '高三 · 全科冲刺', petName: '星愿兔', level: 15, intimacyIndex: 0, nodeExp: 0, totalPointsEarned: 28040, totalCarrotsFed: 27670, totalCarrotsRedeemed: 350, totalCarrotsExpired: 20, carrotsBalance: 0, expiringWithin48h: 0, feedToday: 0, activeDays: 801, currentSceneId: 'galaxy', currentPartnerId: 'panda', equippedOutfits: ['outfit_06', 'outfit_03', 'outfit_05'], lastActiveAt: '2026-11-16 08:50' },
        { studentId: 'STU10133', studentName: '周锐阳', grade: '初三 · 理科实验', petName: '闪电兔', level: 2, intimacyIndex: 3, nodeExp: 40, totalPointsEarned: 265, totalCarrotsFed: 250, totalCarrotsRedeemed: 0, totalCarrotsExpired: 8, carrotsBalance: 7, expiringWithin48h: 7, feedToday: 25, activeDays: 9, currentSceneId: 'snow', currentPartnerId: null, equippedOutfits: [], lastActiveAt: '2026-11-14 20:10' }
    ];

    const DEFAULT_LEDGER = [
        { id: 'TX20261116001', studentId: 'STU10086', studentName: '林星宇', type: 'EARN', channel: 'quiz', channelLabel: '做题练习', delta: 12, balanceAfter: 27, levelAfter: 4, expireAt: '2026-11-23 09:20', remark: '完成【二次函数图像】专题练习答对 12 题', createdAt: '2026-11-16 09:20:14' },
        { id: 'TX20261116002', studentId: 'STU10086', studentName: '林星宇', type: 'FEED', channel: 'feed', channelLabel: '一键喂5个', delta: -15, balanceAfter: 12, levelAfter: 4, expireAt: '-', remark: '连续投喂 3 次（每次 5 根），优先消耗即将过期批次', createdAt: '2026-11-16 09:32:05' },
        { id: 'TX20261116003', studentId: 'STU10092', studentName: '陈梓涵', type: 'EARN', channel: 'quiz', channelLabel: '做题练习', delta: 35, balanceAfter: 135, levelAfter: 7, expireAt: '2026-11-23 08:40', remark: '今日达标完成 35 题练习（满今日推荐目标）', createdAt: '2026-11-16 08:40:22' },
        { id: 'TX20261116004', studentId: 'STU10092', studentName: '陈梓涵', type: 'FEED', channel: 'feed', channelLabel: '宠物投喂', delta: -100, balanceAfter: 35, levelAfter: 7, expireAt: '-', remark: '投喂达今日上限 100/100（5颗红宝石爱心全满）', createdAt: '2026-11-16 09:15:09' },
        { id: 'TX20261115005', studentId: 'STU10086', studentName: '林星宇', type: 'REDEEM_OUTFIT', channel: 'outfit', channelLabel: '装扮兑换', delta: -30, balanceAfter: 15, levelAfter: 4, expireAt: '-', remark: '积分兑换装扮【学院金丝小圆镜】', createdAt: '2026-11-15 19:12:40' },
        { id: 'TX20261115006', studentId: 'STU10133', studentName: '周锐阳', type: 'EXPIRE', channel: 'system', channelLabel: '7天过期回收', delta: -8, balanceAfter: 7, levelAfter: 2, expireAt: '2026-11-15 00:00', remark: '2026-11-08 获取批次满 7 天未投喂自动过期清零', createdAt: '2026-11-15 00:00:01' },
        { id: 'TX20261114007', studentId: 'STU10105', studentName: '张子轩', type: 'EARN', channel: 'quiz', channelLabel: '做题练习', delta: 14, balanceAfter: 14, levelAfter: 1, expireAt: '2026-11-21 21:30', remark: '完成小学英语语法测试答对 14 题', createdAt: '2026-11-14 21:30:11' },
        { id: 'TX20261113008', studentId: 'STU10092', studentName: '陈梓涵', type: 'ADMIN_ADJUST', channel: 'admin', channelLabel: '后台补发', delta: 20, balanceAfter: 100, levelAfter: 7, expireAt: '2026-11-20 14:00', remark: '管理员补发：周测排名激励补偿（有效期7天）', createdAt: '2026-11-13 14:00:00' },
        { id: 'TX20261112009', studentId: 'STU10118', studentName: '王语嫣', type: 'FEED', channel: 'feed', channelLabel: '宠物投喂', delta: -5, balanceAfter: 0, levelAfter: 15, expireAt: '-', remark: '达到 Lv.15 满级（累计 27,670 积分），触发满级成就', createdAt: '2026-11-12 20:45:33' }
    ];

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
        return '../../宠物/' + clean;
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
