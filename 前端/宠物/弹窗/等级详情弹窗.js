/**
 * 宠物 - 等级详情、成长形态图鉴与特权弹窗 (宠物/弹窗/等级详情弹窗.js)
 */
(function (global) {
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
    <!-- 10. 伴学等级与成长形态弹窗 -->
    <div id="level-modal" class="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center transition-all opacity-0 pointer-events-none duration-300" onclick="if(event.target === this) closeLevelModal()">
      <div id="level-modal-card" class="w-[820px] max-h-[1040px] bg-white rounded-[38px] shadow-[0_25px_70px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col transform scale-95 transition-transform duration-300 select-none" onclick="event.stopPropagation()">

        <!-- 顶部暖金阳光渐变区 -->
        <div class="relative pl-[38px] pr-[76px] pt-[24px] pb-[36px] bg-gradient-to-b from-[#ffe26a] via-[#ffc947] to-[#ffae2b] overflow-hidden flex items-center gap-[22px]">
          <!-- 背景柔和光晕装饰 -->
          <div class="absolute left-[46px] top-1/2 -translate-y-1/2 w-[170px] h-[170px] rounded-full bg-white/35 blur-2xl pointer-events-none"></div>

          <!-- 右上角独立圆形关闭按钮 -->
          <button onclick="closeLevelModal()" class="absolute right-[22px] top-[20px] w-[42px] h-[42px] rounded-full bg-white/85 hover:bg-white active:scale-90 text-[#d97706] border border-white shadow-[0_3px_10px_rgba(180,95,0,0.18)] flex items-center justify-center cursor-pointer transition-all z-20" title="关闭等级弹窗">
            <svg class="w-[20px] h-[20px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>

          <!-- 左侧：当前成长形态立绘 -->
          <div class="relative w-[132px] h-[138px] flex items-end justify-center flex-shrink-0 z-10">
            <div class="absolute inset-2 rounded-full bg-white/55 blur-md"></div>
            <img id="modal-banner-avatar" src="资源/萌兔/萌兔_幼兔期.png" alt="当前成长形态" class="relative max-h-[132px] w-auto object-contain filter drop-shadow-[0_8px_18px_rgba(180,95,0,0.3)]">
          </div>

          <!-- 右侧：半透明暖白圆角进度卡 -->
          <div class="relative z-10 flex-1 bg-white/60 backdrop-blur-sm border border-white/80 rounded-[22px] px-[22px] py-[14px] shadow-[0_6px_20px_rgba(180,100,0,0.12)]">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-[26px] font-black text-[#ea580c] tracking-tight leading-none">Lv.<span id="modal-level-val">1</span></span>
              <span id="modal-growth-stage-badge" class="px-2.5 py-0.5 rounded-full text-[12px] font-black text-white shadow-xs" style="background:#fb923c;">幼兔期 · 奶萌小兔</span>
              <span class="text-[16px] font-bold text-[#3e2723] leading-snug ml-auto">
                还差<span id="modal-need-val" class="text-[#ea580c] font-black mx-1">3</span>亲密度升级
              </span>
            </div>

            <!-- 爱心徽章 + 质感进度条 -->
            <div class="mt-[10px] relative flex items-center">
              <div class="relative z-10 w-[38px] h-[34px] -mr-[9px] flex items-center justify-center flex-shrink-0 filter drop-shadow-[0_3px_6px_rgba(225,29,72,0.45)]">
                <svg class="w-full h-full" viewBox="0 0 24 22">
                  <path fill="url(#ruby-heart-grad)" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                </svg>
                <span class="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white leading-none pb-0.5 tracking-tight">
                  <span id="modal-exp-val">0</span>/<span id="modal-exp-max">3</span>
                </span>
              </div>
              <div class="flex-1 h-[14px] rounded-full bg-[#e5c384]/80 border border-[#d4a656]/55 p-[2px] overflow-hidden shadow-inner flex items-center">
                <div id="modal-exp-fill" class="h-full bg-gradient-to-r from-[#ff5e62] via-[#ff7b39] to-[#ffaa2b] rounded-full transition-all duration-500 shadow-[0_1px_4px_rgba(255,110,40,0.45)]" style="width: 0%;"></div>
              </div>
            </div>

            <!-- 下一次长大里程碑倒计时提示 -->
            <div id="modal-growth-next-hint" class="mt-[8px] text-[13px] font-bold text-[#78350f]">
              再升 <span class="font-black text-[#ea580c]">3</span> 级（Lv.4）将长大为 <span class="font-black text-[#9a3412]">【活力背带兔】</span>
            </div>
          </div>
        </div>

        <!-- 下方白色圆角内容区：萌兔4阶段成长形态图鉴 + 等级明细列表 -->
        <div class="relative z-10 -mt-[18px] bg-white rounded-t-[28px] px-[26px] pt-[20px] pb-[24px] flex-1 overflow-hidden flex flex-col gap-[16px]">
          
          <!-- 宠物成长形态图鉴（4阶段跨级成长） -->
          <div class="rounded-[22px] bg-[#fffaf2] border border-[#fde6bd] px-[16px] py-[14px]">
            <div class="flex items-center justify-between mb-[10px]">
              <span class="text-[16px] font-black text-[#7c2d12]">萌兔成长形态图鉴</span>
            </div>
            <div id="growth-atlas-grid" class="grid grid-cols-4 gap-[10px]"></div>
          </div>

          <!-- 等级特权列表 -->
          <div id="level-rows-container" class="max-h-[420px] overflow-y-auto pr-1 custom-scrollbar flex flex-col gap-[10px]">
          </div>
        </div>

      </div>
    </div>
    `);
  }
})(window);

/* 伴学等级与特权配置（对齐 Lv.1 ~ Lv.15 三年满级体系） */
const levelPrivilegesConfig = [
  { level: 1, title: 'Lv.1 幼兔启蒙', desc: '获得初始形态【奶萌小兔】、场景【丛林探险】与伙伴【机灵萌狐】', avatar: '资源/萌兔/萌兔_等级1.png' },
  { level: 2, title: 'Lv.2 极光雪境', desc: '解锁伴学场景【极光雪境】、地面伙伴【龙宝特工】', avatar: '资源/萌兔/萌兔_等级2.png' },
  { level: 3, title: 'Lv.3 知识探索', desc: '解锁主题装扮【萝卜墩墩】，学习专注力稳步提升', avatar: '资源/萌兔/萌兔_等级3.png' },
  { level: 4, title: 'Lv.4 元气成长', desc: '萌兔长大蜕变为【活力背带兔】，轻抚触发大号爱心喷发特效', avatar: '资源/萌兔/萌兔_等级4.png' },
  { level: 5, title: 'Lv.5 梦幻海底', desc: '解锁伴学场景【梦幻海底】、地面伙伴【蜜桃豚豚】', avatar: '资源/萌兔/萌兔_等级5.png' },
  { level: 6, title: 'Lv.6 深蓝探索', desc: '解锁主题装扮【啵啵鱼】，半年伴学成就达成', avatar: '资源/萌兔/萌兔_等级5.png' },
  { level: 7, title: 'Lv.7 绿野牧歌', desc: '解锁伴学场景【绿野牧歌】、地面伙伴【元气狮宝】', avatar: '资源/萌兔/萌兔_等级8.png' },
  { level: 8, title: 'Lv.8 学院少年', desc: '萌兔长大蜕变为【学院少年兔】，解锁场景【春晖花谷】与装扮【淘气暴龙】', avatar: '资源/萌兔/萌兔_等级8.png' },
  { level: 9, title: 'Lv.9 天空之城', desc: '解锁伴学场景【天空之城】、伙伴【团子柴柴】与装扮【萌萌鸭】', avatar: '资源/萌兔/萌兔_等级9.png' },
  { level: 10, title: 'Lv.10 暮色湖畔', desc: '解锁伴学场景【暮色湖畔】与主题装扮【侠客英雄】', avatar: '资源/萌兔/萌兔_等级10.png' },
  { level: 11, title: 'Lv.11 糖果海湾', desc: '解锁伴学场景【清凉海湾】与【糖果小镇】', avatar: '资源/萌兔/萌兔_等级10.png' },
  { level: 12, title: 'Lv.12 星耀完全体', desc: '萌兔长大蜕变为最终形态【星耀学霸兔】，解锁场景【竹林幽境】', avatar: '资源/萌兔/萌兔_等级9.png' },
  { level: 13, title: 'Lv.13 金秋暖阳', desc: '解锁伴学场景【金秋暖阳】与主题装扮【星辰宇航】', avatar: '资源/萌兔/萌兔_等级10.png' },
  { level: 14, title: 'Lv.14 云巅仙境', desc: '解锁伴学场景【云巅仙境】，冲刺满级巅峰', avatar: '资源/萌兔/萌兔_等级8.png' },
  { level: 15, title: 'Lv.15 璀璨星海', desc: '解锁终极场景【璀璨星海】，达成【全科大宗师】满级荣耀', avatar: '资源/萌兔/萌兔_等级10.png' }
];

function renderGrowthAtlasCards() {
  const grid = document.getElementById('growth-atlas-grid');
  if (!grid || typeof getPetGrowthStages !== 'function') return;

  const stages = getPetGrowthStages();
  const maxLv = typeof getPetMaxLevel === 'function' ? getPetMaxLevel() : 15;
  const curInfo = getGrowthStageByLevel(gameState.level);

  grid.innerHTML = stages.map((st, idx) => {
    const nextSt = idx < stages.length - 1 ? stages[idx + 1] : null;
    const minLv = st.startLevel;
    const endLv = nextSt ? Math.max(minLv, nextSt.startLevel - 1) : maxLv;
    const rangeLabel = minLv === endLv ? `Lv.${minLv}` : `Lv.${minLv}~${endLv}`;
    const isCurrent = curInfo.stage.id === st.id;
    const isUnlocked = gameState.level >= st.startLevel;
    const spriteH = Math.round(78 + idx * 12);

    return `
      <div onclick="handleGrowthAtlasClick(${st.startLevel}, ${idx > 0 ? 'true' : 'false'})"
           class="relative rounded-[18px] p-2.5 flex flex-col justify-between cursor-pointer transition-all duration-200 ${
             isCurrent
               ? 'bg-gradient-to-b from-[#fff4cc] to-white border-[2.5px] border-[#f59e0b] shadow-[0_6px_18px_rgba(245,158,11,0.25)] scale-[1.02]'
               : isUnlocked
                 ? 'bg-white border-[1.5px] border-amber-200 hover:border-amber-400 hover:shadow-sm'
                 : 'bg-[#f8f9fb] border-[1.5px] border-slate-200 hover:border-amber-300'
           }">
        <!-- 顶部状态与等级段 -->
        <div class="flex items-center justify-between gap-1">
          <span class="px-1.5 py-0.5 rounded-md text-[10px] font-black text-white leading-none" style="background:${st.tagColor || '#f59e0b'}">
            ${rangeLabel}
          </span>
          ${isCurrent
            ? '<span class="text-[10px] font-black text-[#ea580c]">当前</span>'
            : isUnlocked
              ? '<span class="text-[10px] font-bold text-emerald-600">已解锁</span>'
              : '<span class="text-[10px] font-bold text-slate-400">🔒 待长大</span>'
          }
        </div>

        <!-- 居中按体型递增展示立绘 -->
        <div class="h-[118px] flex items-end justify-center pt-1 pb-0.5 overflow-hidden">
          <img src="${st.spriteUrl}" alt="${st.formTitle}" style="height:${spriteH}px;"
               class="w-auto object-contain pointer-events-none transition-transform duration-300 ${!isUnlocked ? 'opacity-65 grayscale-[28%]' : ''}">
        </div>

        <!-- 底部名称与体验入口 -->
        <div class="text-center mt-1">
          <div class="text-[13px] font-black text-[#2c2d2f] leading-tight truncate">${st.name}</div>
          <div class="text-[11px] font-bold text-[#7c8087] leading-tight truncate mt-0.5">${st.formTitle}</div>
          <div class="mt-1.5 flex items-center justify-center gap-1">
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${
              isCurrent
                ? 'bg-amber-100 text-amber-800'
                : 'bg-orange-50 text-orange-600 border border-orange-200/80'
            }">
              ${isCurrent ? '当前展示中' : idx === 0 ? '切回幼兔' : '试看长大'}
            </span>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function handleGrowthAtlasClick(targetLevel, canEvolveAnim) {
  if (typeof applyGrowthStageLevel === 'function') {
    applyGrowthStageLevel(targetLevel, canEvolveAnim && gameState.level < targetLevel);
  }
}

function getEffectiveLevelRows() {
  const maxLv = typeof getPetMaxLevel === 'function' ? getPetMaxLevel() : 15;
  const map = new Map(levelPrivilegesConfig.map(item => [item.level, item]));
  const rows = [];
  for (let lv = 1; lv <= maxLv; lv++) {
    const base = map.get(lv);
    if (base) {
      rows.push(base);
    } else {
      rows.push({
        level: lv,
        title: `Lv.${lv} 进阶伴学`,
        desc: `持续坚持学习，收获更多伴学荣耀`,
        avatar: '资源/萌兔/萌兔_等级10.png'
      });
    }
  }
  return rows;
}

function renderLevelModalRows() {
  const container = document.getElementById('level-rows-container');
  if (!container) return;

  const stages = typeof getPetGrowthStages === 'function' ? getPetGrowthStages() : [];
  const triggerMap = new Map(stages.map(s => [s.startLevel, s]));
  const rows = getEffectiveLevelRows();

  container.innerHTML = rows.map(item => {
    const isReached = gameState.level >= item.level;
    const isCurrent = gameState.level === item.level;
    const growthTrigger = triggerMap.get(item.level);
    const stageInfo = typeof getGrowthStageByLevel === 'function' ? getGrowthStageByLevel(item.level) : null;
    const rowAvatar = growthTrigger ? growthTrigger.spriteUrl : item.avatar;

    return `
      <div class="min-h-[84px] px-[18px] py-[13px] rounded-[20px] transition-all flex items-center justify-between gap-3 ${
        isCurrent
          ? 'bg-[#fff2ba] border border-amber-300'
          : growthTrigger
            ? isReached
              ? 'bg-[#fff7e6] border border-amber-200/80'
              : 'bg-[#f8f5ef] border border-amber-200/60'
            : isReached
              ? 'bg-[#fffaf0]'
              : 'bg-[#f5f5f7]'
      }">
        <!-- 左侧：萌兔立绘/徽章 + 标题与描述 -->
        <div class="flex items-center gap-[14px] min-w-0 flex-1">
          <div class="w-[58px] h-[58px] flex items-center justify-center flex-shrink-0 ${
            !isReached ? 'grayscale opacity-75' : ''
          }">
            <img src="${rowAvatar}" alt="${item.title}" class="w-full h-full object-contain filter drop-shadow-xs">
          </div>

          <div class="flex flex-col justify-center gap-1 min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h4 class="text-[18px] font-black text-[#2c2d2f] leading-snug">
                ${item.title}
              </h4>
              ${growthTrigger ? `
                <span class="px-2.5 py-0.5 rounded-full text-[11px] font-black text-white shadow-xs" style="background:${growthTrigger.tagColor || '#f59e0b'}">
                  ${growthTrigger.stageNo === 1 ? '🐣 初始形态' : '✨ 宠物长大'} · ${growthTrigger.formTitle}
                </span>
              ` : stageInfo ? `
                <span class="px-2 py-0.5 rounded-full bg-black/5 text-[11px] font-bold text-[#6b7280]">
                  ${stageInfo.stage.name}
                </span>
              ` : ''}
            </div>
            <p class="text-[13px] text-[#7c8087] font-medium leading-snug">
              ${item.desc}
            </p>
          </div>
        </div>

        <!-- 右侧：状态文字/胶囊 -->
        <div class="flex items-center flex-shrink-0 pl-2">
          ${isCurrent ? `
            <span class="text-[15px] font-black text-[#ea580c] whitespace-nowrap">当前等级</span>
          ` : isReached ? `
            <span class="text-[14px] font-bold text-emerald-600 bg-emerald-50 px-3.5 py-1 rounded-full whitespace-nowrap">已解锁</span>
          ` : `
            <span class="text-[14px] font-bold text-[#6b7280] bg-[#e2e4e8] px-3.5 py-1 rounded-full whitespace-nowrap">待解锁</span>
          `}
        </div>
      </div>
    `;
  }).join('');
}

function openLevelModal() { openLevelDetail(); }
function openLevelDetail() {
  closeDanganModal();
  closeChangjingModal();
  closeHuobanModal();
  closeZhuangbanModal();
  closeQuizModal();
  closeGonglueModal();
  closeWordModal();
  closeOralModal();
  closeVoiceChatModal();

  const modal = document.getElementById('level-modal');
  const card = document.getElementById('level-modal-card');
  if (modal) {
    modal.classList.remove('opacity-0', 'pointer-events-none');
    modal.classList.add('opacity-100', 'pointer-events-auto');
    if (card) card.classList.remove('scale-95');

    const levelVal = document.getElementById('modal-level-val');
    if (levelVal) levelVal.innerText = gameState.level;
    const expVal = document.getElementById('modal-exp-val');
    if (expVal) expVal.innerText = gameState.exp;
    const expMax = document.getElementById('modal-exp-max');
    if (expMax) expMax.innerText = gameState.expMax;
    const needVal = document.getElementById('modal-need-val');
    if (needVal) needVal.innerText = Math.max(0, gameState.expMax - gameState.exp);

    const expFill = document.getElementById('modal-exp-fill');
    if (expFill) {
      const pct = Math.min(100, Math.round((gameState.exp / gameState.expMax) * 100));
      expFill.style.width = `${pct}%`;
    }

    if (typeof applyPetGrowthVisual === 'function') {
      applyPetGrowthVisual(gameState.level, { animate: false });
    }
    renderGrowthAtlasCards();
    renderLevelModalRows();
  }

  const info = typeof getGrowthStageByLevel === 'function' ? getGrowthStageByLevel(gameState.level) : null;
  if (info && info.nextStage) {
    speak(`当前是 Lv.${gameState.level}【${info.stage.name} · ${info.stage.formTitle}】，升到 Lv.${info.nextStage.startLevel} 我就会长大变成【${info.nextStage.formTitle}】哦！`);
  } else {
    speak(`当前伴学等级为 Lv.${gameState.level}，已经蜕变为最闪耀的【星耀学霸兔】啦！`);
  }
}

function closeLevelModal() {
  const modal = document.getElementById('level-modal');
  const card = document.getElementById('level-modal-card');
  if (modal) {
    modal.classList.remove('opacity-100', 'pointer-events-auto');
    modal.classList.add('opacity-0', 'pointer-events-none');
    if (card) card.classList.add('scale-95');
  }
}

function goToFeedFromModal() {
  closeLevelModal();
  if (gameState.carrots >= 1) {
    doFeed();
  } else {
    speak(`胡萝卜库存不够啦！快做任务练习赢取胡萝卜吧！`);
    openGonglueModal();
  }
}
