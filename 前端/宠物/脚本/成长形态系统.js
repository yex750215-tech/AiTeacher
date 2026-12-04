/**
 * 宠物成长形态系统与长大蜕变庆祝弹窗 (前端/宠物/脚本/成长形态系统.js)
 * 负责：4阶段跨级成长配置读取（与管理后台 localStorage 实时联动）、
 *       主场景立绘与体型比例切换、WebGL 纹理热更新、进化蜕变弹窗动效。
 */
(function (global) {
  'use strict';

  const ADMIN_STORAGE_KEY = 'weixue_pet_admin_db_v1';

  const DEFAULT_GROWTH_STAGES = [
    {
      id: 'growth_stage_1',
      stageNo: 1,
      name: '幼兔期',
      formTitle: '奶萌小兔',
      startLevel: 1,
      scale: 0.80,
      heightLabel: '身高 68cm · 奶萌初见',
      tagColor: '#fb923c',
      animKey: 'anim_growth_baby',
      spriteUrl: '资源/萌兔/萌兔_幼兔期.png',
      desc: '刚开启伴学旅程的软萌兔宝宝，圆滚滚大眼睛最喜欢听你朗读和做题啦！',
      evolveQuote: '咿呀~ 我是刚刚出生的奶萌小兔，以后请多多关照呀！'
    },
    {
      id: 'growth_stage_2',
      stageNo: 2,
      name: '元气成长期',
      formTitle: '活力背带兔',
      startLevel: 4,
      scale: 0.94,
      heightLabel: '身高 86cm · 活力满满',
      tagColor: '#f59e0b',
      animKey: 'anim_growth_child',
      spriteUrl: '资源/萌兔/萌兔主形象.png',
      desc: '换上经典威学牛仔背带裤，个头明显长高啦，思维越来越敏捷！',
      evolveQuote: '哇！我长大啦！穿上经典牛仔背带裤，感觉全身充满学习能量！'
    },
    {
      id: 'growth_stage_3',
      stageNo: 3,
      name: '活力少年期',
      formTitle: '学院少年兔',
      startLevel: 8,
      scale: 1.03,
      heightLabel: '身高 108cm · 学院优等生',
      tagColor: '#3b82f6',
      animKey: 'anim_growth_teen',
      spriteUrl: '资源/萌兔/萌兔_少年期.png',
      desc: '蜕变为挺拔自信的学院少年兔，身着精致学院马甲与斜挎包，解题又快又稳！',
      evolveQuote: '叮咚！我步入活力少年期啦！学院新制服是不是超级精神？'
    },
    {
      id: 'growth_stage_4',
      stageNo: 4,
      name: '荣耀完全体',
      formTitle: '星耀学霸兔',
      startLevel: 12,
      scale: 1.12,
      heightLabel: '身高 128cm · 荣耀全科王',
      tagColor: '#8b5cf6',
      animKey: 'anim_growth_master',
      spriteUrl: '资源/萌兔/萌兔_完全体.png',
      desc: '身披荣耀学霸披风与金色勋章的终极形态，与你并肩冲刺全科满级巅峰！',
      evolveQuote: '闪耀蜕变！荣耀完全体【星耀学霸兔】觉醒，我们一起登顶知识之巅吧！'
    }
  ];

  function readAdminDbSafe() {
    try {
      const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return null;
  }

  function getPetMaxLevel() {
    const db = readAdminDbSafe();
    if (db && Array.isArray(db.levelStages) && db.levelStages.length > 0) {
      return Math.max(2, db.levelStages.length + 1);
    }
    return 15;
  }

  function getPetGrowthStages() {
    const db = readAdminDbSafe();
    if (db && Array.isArray(db.growthStages) && db.growthStages.length >= 2) {
      const defMap = new Map(DEFAULT_GROWTH_STAGES.map(g => [g.id, g]));
      return db.growthStages
        .map((g, idx) => {
          const def = defMap.get(g.id) || DEFAULT_GROWTH_STAGES[Math.min(idx, DEFAULT_GROWTH_STAGES.length - 1)];
          return {
            ...def,
            ...g,
            stageNo: parseInt(g.stageNo, 10) || (idx + 1),
            startLevel: idx === 0 ? 1 : Math.max(2, parseInt(g.startLevel, 10) || def.startLevel),
            scale: Number(g.scale) > 0 ? Number(g.scale) : def.scale,
            spriteUrl: g.spriteUrl || def.spriteUrl
          };
        })
        .sort((a, b) => a.startLevel - b.startLevel);
    }
    return DEFAULT_GROWTH_STAGES.map(g => ({ ...g }));
  }

  function getGrowthStageByLevel(level) {
    const stages = getPetGrowthStages();
    const maxLv = getPetMaxLevel();
    const lv = Math.max(1, parseInt(level, 10) || 1);
    let matchedIdx = 0;
    for (let i = 0; i < stages.length; i++) {
      if (lv >= stages[i].startLevel) matchedIdx = i;
    }
    const stage = stages[matchedIdx];
    const nextStage = matchedIdx < stages.length - 1 ? stages[matchedIdx + 1] : null;
    const minLevel = stage.startLevel;
    const maxLevel = nextStage ? Math.max(minLevel, nextStage.startLevel - 1) : maxLv;
    return { stage, index: matchedIdx, minLevel, maxLevel, nextStage, allStages: stages };
  }

  // 预加载全部 4 阶段立绘，切换时零闪烁
  function preloadGrowthSprites() {
    getPetGrowthStages().forEach(st => {
      const pre = new Image();
      pre.src = st.spriteUrl;
    });
  }

  let lastAppliedSpriteUrl = '';

  function applyPetGrowthVisual(level, options = {}) {
    const { animate = false } = options;
    const info = getGrowthStageByLevel(level);
    const { stage } = info;

    const wrap = document.getElementById('bunny-stage-wrap');
    const sprite = document.getElementById('bunny-standalone-sprite');
    const canvas = document.getElementById('bunny-webgl-canvas');
    const hitbox = document.getElementById('bunny-hitbox');
    const bubble = document.getElementById('speech-bubble');
    const flash = document.getElementById('bunny-growth-flash');

    // 1. 应用成长阶段体型缩放（脚底锚定不离地）
    const scaleVal = stage.scale || 1.0;
    if (wrap) {
      wrap.style.transform = `translateX(-50%) scale(${scaleVal})`;
      wrap.dataset.growthStage = stage.id;
    }
    if (hitbox) {
      hitbox.style.transform = `translateX(-50%) scale(${scaleVal})`;
      hitbox.style.transformOrigin = '50% 100%';
    }

    // 2. 对话气泡高度随萌兔身高自适应浮动，避免遮挡耳尖或空隙过大
    if (bubble) {
      const bubbleTop = Math.round(390 + 660 * (1 - scaleVal) - 102);
      bubble.style.top = `${Math.max(198, Math.min(310, bubbleTop))}px`;
    }

    // 3. 切换萌兔立绘并热更新 WebGL 纹理
    if (sprite && lastAppliedSpriteUrl !== stage.spriteUrl) {
      lastAppliedSpriteUrl = stage.spriteUrl;
      sprite.src = stage.spriteUrl;
      sprite.alt = `${stage.name} · ${stage.formTitle}`;
      if (typeof global.reloadBunnyWebGLTexture === 'function') {
        global.reloadBunnyWebGLTexture(sprite);
      }
    }

    // 4. 长大瞬间舞台闪光特效
    if (animate) {
      if (flash) {
        flash.style.opacity = '1';
        setTimeout(() => { flash.style.opacity = '0'; }, 750);
      }
      if (canvas) {
        canvas.classList.remove('bunny-morph-burst');
        void canvas.offsetWidth;
        canvas.classList.add('bunny-morph-burst');
      }
      if (sprite) {
        sprite.classList.remove('bunny-morph-burst');
        void sprite.offsetWidth;
        sprite.classList.add('bunny-morph-burst');
      }
      if (typeof global.triggerBunnyExcite === 'function') {
        global.triggerBunnyExcite(1.45);
      }
    }

    // 5. 同步顶部 HUD 阶段标签、语音对话弹窗头像、伴学档案标签与等级弹窗横幅
    const hudPill = document.getElementById('hud-growth-stage-pill');
    if (hudPill) {
      hudPill.textContent = stage.name;
      hudPill.style.background = stage.tagColor || '#f59e0b';
    }

    const voiceImg = document.getElementById('voice-bunny-avatar-img');
    if (voiceImg) voiceImg.src = stage.spriteUrl;

    const modalBannerAvatar = document.getElementById('modal-banner-avatar');
    if (modalBannerAvatar) modalBannerAvatar.src = stage.spriteUrl;

    const modalStageBadge = document.getElementById('modal-growth-stage-badge');
    if (modalStageBadge) {
      modalStageBadge.textContent = `${stage.name} · ${stage.formTitle}`;
      modalStageBadge.style.background = stage.tagColor || '#f59e0b';
    }

    const modalNextHint = document.getElementById('modal-growth-next-hint');
    if (modalNextHint) {
      if (info.nextStage) {
        const diff = Math.max(1, info.nextStage.startLevel - level);
        modalNextHint.innerHTML = `再升 <span class="font-black text-[#ea580c]">${diff}</span> 级（Lv.${info.nextStage.startLevel}）将长大为 <span class="font-black text-[#9a3412]">【${info.nextStage.formTitle}】</span>`;
      } else {
        modalNextHint.innerHTML = `已蜕变为最终形态 <span class="font-black text-[#7c3aed]">【${stage.formTitle}】</span> ✨`;
      }
    }

    const danganBadge = document.getElementById('dangan-growth-badge');
    if (danganBadge) {
      danganBadge.textContent = `Lv.${level} · ${stage.name}（${stage.formTitle}）`;
      danganBadge.style.borderColor = stage.tagColor || '#f59e0b';
    }
    const danganHeight = document.getElementById('dangan-growth-height');
    if (danganHeight) {
      danganHeight.textContent = stage.heightLabel;
    }

    return info;
  }

  // =========================================================================
  // 成长蜕变庆祝弹窗 DOM 挂载与交互
  // =========================================================================
  function ensureEvolveModalDom() {
    if (document.getElementById('growth-evolve-modal')) return;
    const vp = document.getElementById('viewport-container');
    if (!vp) return;
    vp.insertAdjacentHTML('beforeend', `
      <div id="growth-evolve-modal" class="fixed inset-0 z-[80] bg-slate-950/75 backdrop-blur-md flex items-center justify-center opacity-0 pointer-events-none transition-all duration-300 select-none" onclick="if(event.target === this) closeGrowthEvolveModal()">
        <div id="growth-evolve-card" class="relative w-[820px] rounded-[42px] bg-gradient-to-b from-[#fffbeb] via-[#ffffff] to-[#fff7ed] border-[4px] border-[#fcd34d] shadow-[0_30px_90px_rgba(0,0,0,0.65)] overflow-hidden p-8 flex flex-col items-center transform scale-90 transition-transform duration-300" onclick="event.stopPropagation()">
          <!-- 顶部旋转阳光光束 -->
          <div class="evolve-sunburst absolute -top-[180px] left-1/2 -translate-x-1/2 w-[780px] h-[780px] rounded-full pointer-events-none opacity-80"></div>
          <div class="absolute top-6 right-6 z-20">
            <button onclick="closeGrowthEvolveModal()" class="w-[42px] h-[42px] rounded-full bg-white/90 hover:bg-white text-amber-700 border border-amber-200 shadow-md flex items-center justify-center text-[20px] font-black cursor-pointer active:scale-90 transition-all">✕</button>
          </div>

          <!-- 顶部荣耀徽标 -->
          <div class="relative z-10 flex flex-col items-center">
            <div id="evolve-mode-pill" class="px-4 py-1 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white text-[14px] font-black tracking-widest shadow-md">
              ✨ 成长里程碑达成 ✨
            </div>
            <h2 id="evolve-title" class="mt-2.5 text-[38px] font-black text-transparent bg-clip-text bg-gradient-to-r from-[#d97706] via-[#ea580c] to-[#be185d] tracking-wide drop-shadow-xs">
              兔宝长大啦！
            </h2>
            <p id="evolve-subtitle" class="mt-1 text-[17px] font-bold text-[#78350f]">
              伴学等级升至 Lv.4，蜕变为全新成长形态！
            </p>
          </div>

          <!-- 中央形态对比进化舞台 -->
          <div class="relative z-10 mt-5 w-full rounded-[28px] bg-gradient-to-b from-[#fef3c7]/70 via-[#fffbeb]/90 to-white border-2 border-amber-200/80 px-6 py-5 flex items-center justify-center gap-6 overflow-hidden">
            <!-- 旧形态 -->
            <div class="flex flex-col items-center w-[210px] opacity-85">
              <span class="px-2.5 py-0.5 rounded-full bg-slate-200/90 text-slate-600 text-[12px] font-bold mb-2">成长前</span>
              <div class="h-[220px] flex items-end justify-center">
                <img id="evolve-prev-img" src="" alt="成长前" class="max-h-[190px] w-auto object-contain filter drop-shadow-[0_10px_20px_rgba(0,0,0,0.18)]">
              </div>
              <div id="evolve-prev-name" class="mt-2 text-[15px] font-black text-slate-600">幼兔期 · 奶萌小兔</div>
            </div>

            <!-- 进化光箭 -->
            <div class="flex flex-col items-center gap-1.5 shrink-0">
              <div class="w-[62px] h-[62px] rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-pink-500 text-white flex items-center justify-center text-[28px] font-black shadow-[0_8px_24px_rgba(249,115,22,0.45)] evolve-glow-pulse">
                ➜
              </div>
              <span class="text-[12px] font-black text-orange-600 tracking-wider">华丽蜕变</span>
            </div>

            <!-- 新形态（高光聚焦 + 弹出动画） -->
            <div class="relative flex flex-col items-center w-[280px]">
              <div class="absolute inset-x-4 top-6 bottom-6 rounded-full bg-amber-300/35 blur-2xl pointer-events-none evolve-glow-pulse"></div>
              <span id="evolve-new-badge" class="relative z-10 px-3.5 py-0.5 rounded-full text-white text-[13px] font-black shadow-sm mb-1.5" style="background:#f59e0b;">新形态解锁</span>
              <div class="relative z-10 h-[250px] flex items-end justify-center">
                <img id="evolve-next-img" src="" alt="成长后" class="max-h-[245px] w-auto object-contain filter drop-shadow-[0_14px_28px_rgba(234,88,12,0.32)]">
              </div>
              <div id="evolve-next-name" class="relative z-10 mt-2 text-[20px] font-black text-[#9a3412]">元气成长期 · 活力背带兔</div>
              <div id="evolve-next-height" class="relative z-10 mt-0.5 text-[13px] font-bold text-amber-700">身高 86cm · 活力满满</div>
            </div>
          </div>

          <!-- 萌兔长大台词卡片 -->
          <div class="relative z-10 mt-4 w-full rounded-[20px] bg-amber-50/90 border border-amber-200 px-5 py-3.5 text-center">
            <p id="evolve-quote" class="text-[17px] font-black text-[#7c2d12] leading-relaxed">
              “哇！我长大啦！穿上经典牛仔背带裤，感觉全身充满学习能量！”
            </p>
          </div>

          <!-- 确认按钮 -->
          <div class="relative z-10 mt-5 flex items-center gap-3">
            <button onclick="closeGrowthEvolveModal()" class="btn-feed-jelly px-12 h-[58px] rounded-full text-white text-[21px] font-black tracking-wide cursor-pointer">
              <span>太棒啦！继续伴学 ✨</span>
            </button>
          </div>
        </div>
      </div>
    `);
  }

  function openGrowthEvolveModal(prevStage, nextStage, reachedLevel, isPreview = false) {
    ensureEvolveModalDom();
    const modal = document.getElementById('growth-evolve-modal');
    const card = document.getElementById('growth-evolve-card');
    if (!modal || !nextStage) return;

    const stages = getPetGrowthStages();
    const fallbackPrev = prevStage || stages[Math.max(0, stages.findIndex(s => s.id === nextStage.id) - 1)] || stages[0];

    document.getElementById('evolve-mode-pill').textContent = isPreview
      ? '✨ 成长形态蜕变预览 ✨'
      : '✨ 成长里程碑达成 ✨';
    document.getElementById('evolve-title').textContent = `兔宝长大啦！`;
    document.getElementById('evolve-subtitle').textContent = isPreview
      ? `达到 Lv.${nextStage.startLevel} 时，兔宝将从【${fallbackPrev.name}】蜕变为【${nextStage.name}】`
      : `恭喜升至 Lv.${reachedLevel}！兔宝成功迈入【${nextStage.name}】`;

    document.getElementById('evolve-prev-img').src = fallbackPrev.spriteUrl;
    document.getElementById('evolve-prev-name').textContent = `${fallbackPrev.name} · ${fallbackPrev.formTitle}`;

    const nextImg = document.getElementById('evolve-next-img');
    nextImg.classList.remove('evolve-pop-in');
    nextImg.src = nextStage.spriteUrl;
    void nextImg.offsetWidth;
    nextImg.classList.add('evolve-pop-in');

    const newBadge = document.getElementById('evolve-new-badge');
    newBadge.textContent = `Lv.${nextStage.startLevel} 新形态`;
    newBadge.style.background = nextStage.tagColor || '#f59e0b';

    document.getElementById('evolve-next-name').textContent = `${nextStage.name} · ${nextStage.formTitle}`;
    document.getElementById('evolve-next-height').textContent = nextStage.heightLabel || '';
    document.getElementById('evolve-quote').textContent = `“${nextStage.evolveQuote || nextStage.desc}”`;

    modal.classList.remove('opacity-0', 'pointer-events-none');
    modal.classList.add('opacity-100', 'pointer-events-auto');
    if (card) card.classList.remove('scale-90');
  }

  function closeGrowthEvolveModal() {
    const modal = document.getElementById('growth-evolve-modal');
    const card = document.getElementById('growth-evolve-card');
    if (!modal) return;
    modal.classList.remove('opacity-100', 'pointer-events-auto');
    modal.classList.add('opacity-0', 'pointer-events-none');
    if (card) card.classList.add('scale-90');
  }

  // 监听管理后台修改配置时的跨标签页同步
  global.addEventListener('storage', (e) => {
    if (e.key === ADMIN_STORAGE_KEY) {
      if (typeof gameState !== 'undefined') {
        applyPetGrowthVisual(gameState.level, { animate: false });
      }
      if (typeof renderLevelModalRows === 'function') renderLevelModalRows();
      if (typeof renderGrowthAtlasCards === 'function') renderGrowthAtlasCards();
    }
  });

  preloadGrowthSprites();

  global.DEFAULT_GROWTH_STAGES = DEFAULT_GROWTH_STAGES;
  global.getPetMaxLevel = getPetMaxLevel;
  global.getPetGrowthStages = getPetGrowthStages;
  global.getGrowthStageByLevel = getGrowthStageByLevel;
  global.applyPetGrowthVisual = applyPetGrowthVisual;
  global.openGrowthEvolveModal = openGrowthEvolveModal;
  global.closeGrowthEvolveModal = closeGrowthEvolveModal;
})(window);
