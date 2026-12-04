/**
 * 宠物 - 装扮选择弹窗 (宠物/弹窗/装扮选择弹窗.js)
 */
(function (global) {
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
    <!-- 9.5 装扮选择右侧滑出弹窗 (参考图1：暖米白圆角卡片 + 顶部【装扮】标牌 + 3列套装网格 + 底部使用按钮) -->
    <div id="zhuangban-modal-overlay" onclick="closeZhuangbanModal()">
      <div id="zhuangban-modal-card" class="pointer-events-auto select-none" onclick="event.stopPropagation()">
        <div class="relative w-full h-full pt-[26px] flex flex-col">
          <!-- 顶部居中【装扮】弧形标签 -->
          <div class="absolute top-0 left-1/2 -translate-x-1/2 z-20 px-12 h-[54px] rounded-t-[24px] rounded-b-[14px] bg-gradient-to-b from-[#fce0b8] via-[#f9d29c] to-[#f2bc79] border-[3px] border-[#e6ae6c] shadow-[0_6px_14px_rgba(140,80,20,0.2)] flex items-center justify-center">
            <span class="text-[24px] font-black tracking-widest text-[#5e3816]">装扮</span>
          </div>

          <!-- 右上角绿色圆形关闭按钮 -->
          <button onclick="closeZhuangbanModal()" class="absolute right-[-10px] top-[14px] z-30 w-[52px] h-[52px] rounded-full bg-gradient-to-b from-[#a7e048] to-[#68b81f] border-[4px] border-white shadow-[0_6px_16px_rgba(0,0,0,0.28)] text-white text-[26px] font-black flex items-center justify-center cursor-pointer hover:brightness-105 active:scale-90 transition-all" title="关闭装扮选择">
            ✕
          </button>

          <!-- 主卡片内容区 -->
          <div class="flex-1 bg-[#fff9ef] border-[6px] border-[#f4d7ac] rounded-[34px] shadow-[inset_0_0_24px_rgba(244,215,172,0.4)] pt-[46px] pb-[22px] px-[22px] flex flex-col overflow-hidden">
            <!-- 3列装扮宫格滚动区 -->
            <div class="flex-1 overflow-y-auto pr-1 custom-scrollbar">
              <div id="zhuangban-cards-grid" class="grid grid-cols-3 gap-x-[14px] gap-y-[14px] content-start pb-2"></div>
            </div>

            <!-- 底部全宽操作按钮 -->
            <div class="pt-[16px] shrink-0">
              <button id="zhuangban-action-btn" onclick="applySelectedOutfit()" class="w-full h-[58px] rounded-full text-[20px] font-black tracking-wide transition-all flex items-center justify-center">
                使用中
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    `);
  }
})(window);

/* 宠物装扮配置 (参考图1：默认形象 + 等级解锁整套主题装扮，支持从后台 localStorage 同步名称与解锁等级) */
const defaultOutfitsConfig = [
  { id: 'outfit_default', name: '默认形象', isDefault: true, unlockLevel: 1, status: 'active', thumbUrl: '资源/装扮/装扮_默认形象.jpg', color: '#f59e0b', quote: '换回经典的背带裤默认形象啦！精力满满继续学习~' },
  { id: 'outfit_carrot', name: '萝卜墩墩', isDefault: false, unlockLevel: 3, status: 'active', thumbUrl: '资源/装扮/装扮_萝卜墩墩.jpg', color: '#fb923c', quote: '哇！穿上香甜软萌的【萝卜墩墩】套装，感觉随时都有胡萝卜能量！' },
  { id: 'outfit_fish', name: '啵啵鱼', isDefault: false, unlockLevel: 6, status: 'active', thumbUrl: '资源/装扮/装扮_啵啵鱼.jpg', color: '#38bdf8', quote: '咕噜咕噜~ 【啵啵鱼】套装上身，在题海里自由畅游吧！' },
  { id: 'outfit_dino', name: '淘气暴龙', isDefault: false, unlockLevel: 8, status: 'active', thumbUrl: '资源/装扮/装扮_淘气暴龙.jpg', color: '#84cc16', quote: '嗷呜！【淘气暴龙】变身成功，今天难题全部一口吞掉！' },
  { id: 'outfit_duck', name: '萌萌鸭', isDefault: false, unlockLevel: 9, status: 'active', thumbUrl: '资源/装扮/装扮_萌萌鸭.jpg', color: '#facc15', quote: '嘎嘎~ 【萌萌鸭】小黄鸭套装可爱上线，做题都更有精神啦！' },
  { id: 'outfit_hero', name: '侠客英雄', isDefault: false, unlockLevel: 10, status: 'active', thumbUrl: '资源/装扮/装扮_侠客英雄.jpg', color: '#0ea5e9', quote: '身披侠衣、背负木剑！【侠客英雄】陪你一路过关斩将！' },
  { id: 'outfit_astronaut', name: '星辰宇航', isDefault: false, unlockLevel: 13, status: 'active', thumbUrl: '资源/装扮/装扮_星辰宇航.jpg', color: '#6366f1', quote: '准备起飞！【星辰宇航】套装已就绪，向着知识宇宙进发！' }
];

let currentOutfitId = 'outfit_default';
let selectedOutfitId = 'outfit_default';

function getActiveOutfits() {
  try {
    const raw = localStorage.getItem('weixue_pet_admin_db_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.outfits) && parsed.outfits.some(o => o.id === 'outfit_default')) {
        const defMap = new Map(defaultOutfitsConfig.map(o => [o.id, o]));
        return parsed.outfits
          .filter(o => o.status !== 'inactive')
          .map(o => {
            const def = defMap.get(o.id) || {};
            return {
              id: o.id,
              name: o.name || def.name || '个性装扮',
              isDefault: !!o.isDefault,
              unlockLevel: Math.max(1, parseInt(o.unlockLevel, 10) || def.unlockLevel || 1),
              status: o.status || 'active',
              thumbUrl: o.thumbUrl || def.thumbUrl || '资源/装扮/装扮_默认形象.jpg',
              color: o.color || def.color || '#f59e0b',
              quote: def.quote || `已穿戴【${o.name}】！感觉焕然一新啦~`
            };
          })
          .sort((a, b) => (a.isDefault ? -1 : b.isDefault ? 1 : a.unlockLevel - b.unlockLevel));
      }
    }
  } catch (e) {}
  return defaultOutfitsConfig;
}

function isOutfitUnlocked(outfit) {
  return !!outfit.isDefault || gameState.level >= outfit.unlockLevel;
}

function renderZhuangbanCards() {
  const container = document.getElementById('zhuangban-cards-grid');
  if (!container) return;
  const outfits = getActiveOutfits();
  if (!outfits.some(o => o.id === currentOutfitId)) {
    currentOutfitId = outfits[0] ? outfits[0].id : 'outfit_default';
  }
  if (!outfits.some(o => o.id === selectedOutfitId)) {
    selectedOutfitId = currentOutfitId;
  }

  container.innerHTML = outfits.map(outfit => {
    const isEquipped = outfit.id === currentOutfitId;
    const isSelected = outfit.id === selectedOutfitId;
    const unlocked = isOutfitUnlocked(outfit);

    return `
      <div onclick="handleOutfitCardClick('${outfit.id}')" id="outfit-card-${outfit.id}"
           class="relative flex flex-col justify-between p-2.5 pt-3 rounded-[18px] bg-white cursor-pointer transition-all duration-150 select-none ${
             isSelected
               ? 'border-[2.5px] border-[#ff8a2b] shadow-[0_6px_18px_rgba(255,138,43,0.22)]'
               : 'border-[1.5px] border-[#efe5d8] hover:border-[#f7b97e]'
           }">
        <!-- 左上角徽标：使用中 / LvX -->
        <div class="absolute top-2 left-2 z-10">
          ${isEquipped
            ? `<span class="inline-block px-2 py-0.5 rounded-md bg-gradient-to-r from-[#ff9838] to-[#ff761a] text-white text-[11px] font-black shadow-xs">使用中</span>`
            : `<span class="inline-block px-2 py-0.5 rounded-md bg-[#edeef2] text-[#667085] text-[11px] font-bold">Lv${outfit.unlockLevel}</span>`
          }
        </div>

        <!-- 中央套装缩略图 -->
        <div class="w-full h-[132px] flex items-center justify-center overflow-hidden rounded-[12px] bg-white mt-2">
          <img src="${outfit.thumbUrl}" alt="${outfit.name}" class="w-full h-full object-contain pointer-events-none transition-all ${!unlocked ? 'opacity-70 grayscale-[20%]' : ''}">
        </div>

        <!-- 底部名称与解锁状态 -->
        <div class="mt-2 text-center">
          <div class="text-[16px] font-black text-[#2e241b] truncate">${outfit.name}</div>
          <div class="mt-0.5 text-[12px] font-bold flex items-center justify-center gap-1 ${
            outfit.isDefault || unlocked ? 'text-[#8c8c8c]' : 'text-[#98a2b3]'
          }">
            ${outfit.isDefault
              ? '永久'
              : unlocked
                ? '<span class="text-emerald-600">已解锁</span>'
                : '<span>🔒 待解锁</span>'
            }
          </div>
        </div>
      </div>
    `;
  }).join('');

  updateZhuangbanActionBtn();
}

function updateZhuangbanActionBtn() {
  const btn = document.getElementById('zhuangban-action-btn');
  if (!btn) return;
  const outfits = getActiveOutfits();
  const sel = outfits.find(o => o.id === selectedOutfitId) || outfits[0];
  if (!sel) return;

  const isEquipped = sel.id === currentOutfitId;
  const unlocked = isOutfitUnlocked(sel);

  if (isEquipped) {
    btn.disabled = true;
    btn.className = 'w-full h-[58px] rounded-full text-[20px] font-black tracking-wide bg-[#eef0f3] text-[#98a2b3] cursor-default flex items-center justify-center';
    btn.textContent = '使用中';
  } else if (unlocked) {
    btn.disabled = false;
    btn.className = 'w-full h-[58px] rounded-full text-[20px] font-black tracking-wide bg-gradient-to-r from-[#ff9e2c] to-[#ff7315] text-white shadow-[0_8px_20px_rgba(255,115,21,0.35)] hover:brightness-105 active:scale-[0.98] cursor-pointer flex items-center justify-center transition-all';
    btn.textContent = '使用装扮';
  } else {
    btn.disabled = false;
    btn.className = 'w-full h-[58px] rounded-full text-[20px] font-black tracking-wide bg-[#eef0f3] text-[#98a2b3] hover:bg-[#e5e7eb] cursor-pointer flex items-center justify-center transition-all';
    btn.textContent = `Lv.${sel.unlockLevel} 解锁`;
  }
}

function handleOutfitCardClick(outfitId) {
  const outfits = getActiveOutfits();
  const target = outfits.find(o => o.id === outfitId);
  if (!target) return;
  selectedOutfitId = outfitId;
  renderZhuangbanCards();
  if (!isOutfitUnlocked(target)) {
    speak(`【${target.name}】需要伴学等级达到 Lv.${target.unlockLevel} 才能解锁哦！快投喂胡萝卜升级吧~`);
    spawnHearts(2);
  }
}

function applySelectedOutfit() {
  const outfits = getActiveOutfits();
  const target = outfits.find(o => o.id === selectedOutfitId);
  if (!target) return;
  if (!isOutfitUnlocked(target)) {
    speak(`【${target.name}】需要伴学等级达到 Lv.${target.unlockLevel} 才能解锁哦！`);
    spawnHearts(2);
    return;
  }
  if (target.id === currentOutfitId) return;

  currentOutfitId = target.id;
  updateEquippedOutfitDisplay();
  renderZhuangbanCards();
  if (window.triggerBunnyExcite) window.triggerBunnyExcite(1.0);
  speak(target.quote);
  spawnHearts(8);
}

function updateEquippedOutfitDisplay() {
  const outfits = getActiveOutfits();
  const cur = outfits.find(o => o.id === currentOutfitId) || outfits[0];
  const badge = document.getElementById('bunny-outfit-badge');
  const badgeImg = document.getElementById('bunny-outfit-badge-img');
  const badgeName = document.getElementById('bunny-outfit-badge-name');
  const aura = document.getElementById('bunny-outfit-aura');
  if (!cur || cur.isDefault) {
    if (badge) badge.classList.add('hidden');
    if (aura) aura.classList.add('hidden');
    return;
  }
  if (badge && badgeImg && badgeName) {
    badgeImg.src = cur.thumbUrl;
    badgeName.textContent = `当前装扮：${cur.name}`;
    badge.classList.remove('hidden');
  }
  if (aura) {
    aura.style.background = cur.color || '#f59e0b';
    aura.classList.remove('hidden');
  }
}

function openZhuangbanModal() {
  closeVoiceChatModal();
  closeDanganModal();
  closeChangjingModal();
  closeHuobanModal();
  closeGonglueModal();
  closeQuizModal();
  closeLevelModal();
  selectedOutfitId = currentOutfitId;
  renderZhuangbanCards();
  const overlay = document.getElementById('zhuangban-modal-overlay');
  if (overlay) overlay.classList.add('active');
  const cur = getActiveOutfits().find(o => o.id === currentOutfitId);
  speak(`正在查看【装扮】衣橱，当前穿戴【${cur ? cur.name : '默认形象'}】，点击卡片预览或切换哦！`);
}

function closeZhuangbanModal() {
  const overlay = document.getElementById('zhuangban-modal-overlay');
  if (overlay) overlay.classList.remove('active');
}
