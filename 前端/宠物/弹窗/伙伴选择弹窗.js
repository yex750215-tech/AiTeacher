/**
 * 宠物 - 伙伴选择弹窗 (宠物/弹窗/伙伴选择弹窗.js)
 */
(function (global) {
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
    <!-- 9. 伴学宠物选择右侧滑出弹窗 (底板采用用户指定的 Gemini_Generated_Image_2qpod62qpod62qpo.jpg 原画) -->
    <div id="huoban-modal-overlay" onclick="closeHuobanModal()">
      
      <!-- 羊皮纸木质卡片容器 (660×890，靠右对齐避让居中主角萌兔与地面宠物) -->
      <div id="huoban-modal-card" class="pointer-events-auto select-none" onclick="event.stopPropagation()">
        
        <!-- 底板原画 (Gemini_Generated_Image_2qpod62qpod62qpo.jpg 抠图透明底板，自带【伙伴】木纹标牌) -->
        <img src="资源/弹窗/伙伴弹窗背景.png" alt="伴学宠物选择" class="w-full h-full object-contain pointer-events-none drop-shadow-2xl">
        
        <!-- 右上角绿色关闭按钮交互热区 -->
        <button onclick="closeHuobanModal()" class="absolute right-[4.2%] top-[5.2%] w-[58px] h-[58px] rounded-full cursor-pointer bg-transparent hover:bg-black/15 active:scale-90 transition-all flex items-center justify-center" title="关闭宠物选择">
          <span class="sr-only">关闭</span>
        </button>

        <!-- 宠物卡片 3列宫格网格容器 (精确嵌入在正中央：top 124px, bottom 36px, left 48px, right 48px) -->
        <div class="absolute top-[124px] bottom-[36px] left-[48px] right-[48px] pointer-events-auto overflow-hidden">
          <!-- 3列宫格宠物卡片列表 (2行3列共6个，点击放置在萌兔身旁的地上) -->
          <div id="huoban-cards-grid" class="grid grid-cols-3 gap-x-[14px] gap-y-[16px] h-full content-start">
          </div>
        </div>

      </div>
    </div>

    `);
  }
})(window);

/* 伴学地面宠物配置 (兔子是主角永远都在，这里面的是地面陪伴宠物，点击放置在兔子身旁地上) */
let currentPetId = 'fox'; // 默认机灵萌狐趴在地上陪伴萌兔主角

const petsConfig = [
  {
    id: 'fox',
    name: '机灵萌狐',
    levelReq: 'Lv.1',
    desc: '思维敏捷，解题小神童',
    isUnlocked: true,
    thumbUrl: '资源/伙伴/伙伴缩略图_1.png',
    spriteUrl: '资源/伙伴/伙伴立绘_1.png',
    quote: '哇！我是机灵萌狐，乖乖趴在萌兔身边陪你理清解题思路哦！'
  },
  {
    id: 'dino',
    name: '龙宝特工',
    levelReq: 'Lv.2',
    desc: '强健身躯，专注力爆棚',
    isUnlocked: true,
    thumbUrl: '资源/伙伴/伙伴缩略图_2.png',
    spriteUrl: '资源/伙伴/伙伴立绘_2.png',
    quote: '嗷呜！龙宝特工就位，站在萌兔身边为你注入专注神力！'
  },
  {
    id: 'kitty',
    name: '蜜桃豚豚',
    levelReq: 'Lv.5',
    desc: '软萌可爱，陪伴不孤单',
    isUnlocked: true,
    thumbUrl: '资源/伙伴/伙伴缩略图_3.png',
    spriteUrl: '资源/伙伴/伙伴立绘_3.png',
    quote: '咕噜咕噜~ 蜜桃豚豚靠在萌兔身旁的地上，学习一点也不累！'
  },
  {
    id: 'lion',
    name: '元气狮宝',
    levelReq: 'Lv.8',
    desc: '王者自信，英语好口才',
    isUnlocked: true,
    thumbUrl: '资源/伙伴/伙伴缩略图_4.png',
    spriteUrl: '资源/伙伴/伙伴立绘_4.png',
    quote: '吼吼！元气狮宝陪伴在萌兔身边，今天也是元气满满的学霸！'
  },
  {
    id: 'panda',
    name: '团子柴柴',
    levelReq: 'Lv.10',
    desc: '顶尖学霸，全科大通关',
    isUnlocked: true,
    thumbUrl: '资源/伙伴/伙伴缩略图_5.png',
    spriteUrl: '资源/伙伴/伙伴立绘_5.png',
    quote: '汪汪！团子柴柴趴在地上为你加油打气，全科题目大满贯！'
  }
];

function renderHuobanCards() {
  const container = document.getElementById('huoban-cards-grid');
  if (!container) return;

  container.innerHTML = petsConfig.map(pet => {
    const isRestCard = pet.id === 'none';
    const isActive = isRestCard ? !currentPetId : pet.id === currentPetId;
    const isUnlocked = pet.isUnlocked;

    return `
      <div onclick="handlePartnerClick('${pet.id}')" id="partner-card-${pet.id}" 
           class="partner-card relative flex flex-col p-[8px] pb-[12px] rounded-[22px] cursor-pointer transition-all duration-200 select-none ${
             isActive 
               ? 'bg-[#fffdf5] border-[3px] border-[#f59e0b] shadow-[0_10px_24px_rgba(245,158,11,0.36)] ring-4 ring-amber-400/40 scale-[1.03]' 
               : isUnlocked 
                 ? 'bg-[#fffdf8]/90 border-[2px] border-[#d7ccc8] hover:border-amber-400 hover:bg-[#fffdf0] hover:shadow-md hover:scale-[1.02]' 
                 : 'bg-[#f5f1eb]/75 border-[2px] border-[#e0d6ce] opacity-80 hover:opacity-95 hover:border-[#bcaaa4]'
           }">
        
        <!-- 缩略图容器 -->
        <div class="w-full h-[116px] rounded-[16px] overflow-hidden shadow-inner relative bg-slate-100 flex items-center justify-center">
          <img src="${pet.thumbUrl}" alt="${pet.name}" class="w-full h-full object-cover pointer-events-none ${!isUnlocked ? 'filter grayscale-[35%] contrast-90' : ''}">
          
          <!-- 等级徽标 -->
          <div class="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full ${
            isActive 
              ? 'bg-amber-500 text-white shadow' 
              : isUnlocked 
                ? 'bg-black/55 text-amber-200' 
                : 'bg-zinc-600/70 text-zinc-300'
          } text-[11px] font-black tracking-wider leading-tight backdrop-blur-xs">
            ${pet.levelReq}
          </div>

          <!-- 选中对勾 -->
          ${isActive ? `
            <div class="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-md border-2 border-white">
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path>
              </svg>
            </div>
          ` : ''}

          <!-- 未解锁锁头遮罩 -->
          ${!isUnlocked ? `
            <div class="absolute inset-0 bg-slate-900/35 backdrop-blur-[1px] flex items-center justify-center">
              <div class="w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center text-[14px] shadow">
                🔒
              </div>
            </div>
          ` : ''}
        </div>

        <!-- 宠物名称与选中标记 -->
        <div class="mt-2.5 text-center flex items-center justify-center gap-1.5">
          <h4 class="text-[16px] font-black ${isActive ? 'text-amber-950 font-extrabold' : 'text-[#2e1d11]'} tracking-wide truncate">${pet.name}</h4>
          ${isActive ? `<span class="text-[11px] font-black text-emerald-700 bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 rounded-full leading-none shadow-xs">${isRestCard ? '已收回' : '地面陪伴'}</span>` : ''}
        </div>

      </div>
    `;
  }).join('');
}

function handlePartnerClick(petId) {
  const pet = petsConfig.find(p => p.id === petId);
  if (!pet) return;

  if (!pet.isUnlocked) {
    speak(`【${pet.name}】需要伴学等级达到 ${pet.levelReq} 才能解锁哦！快做任务练习投喂升级吧！`);
    spawnHearts(2);
    return;
  }

  if (petId === 'none' || petId === currentPetId) {
    currentPetId = null;
    updateCompanionPetDisplay(true);
    renderHuobanCards();
    speak(`宠物伙伴回窝休息啦！主角萌兔永远在这里陪你专心学习~`);
    spawnHearts(4);
    return;
  }

  currentPetId = petId;
  updateCompanionPetDisplay(true);
  renderHuobanCards();
  speak(`学伴萌兔：“哇！【${pet.name}】来到我身边的地上陪伴我们一起学习啦~”`);
  spawnHearts(8);
}

function updateCompanionPetDisplay(animate = false) {
  const container = document.getElementById('companion-pet-container');
  const sprite = document.getElementById('companion-pet-sprite');
  const nameEl = document.getElementById('companion-pet-name');
  if (!container || !sprite) return;

  if (!currentPetId || currentPetId === 'none') {
    container.style.opacity = '0';
    container.style.pointerEvents = 'none';
    container.style.transform = 'scale(0.8) translateY(20px)';
    return;
  }

  const pet = petsConfig.find(p => p.id === currentPetId);
  if (!pet || !pet.spriteUrl) {
    container.style.opacity = '0';
    container.style.pointerEvents = 'none';
    return;
  }

  container.style.opacity = '1';
  container.style.pointerEvents = 'auto';
  if (nameEl) nameEl.innerText = pet.name;

  if (animate) {
    sprite.style.transform = 'scale(0.85) translateY(15px)';
    sprite.style.opacity = '0.4';
    setTimeout(() => {
      sprite.src = pet.spriteUrl;
      sprite.style.transform = 'scale(1) translateY(0)';
      sprite.style.opacity = '1';
    }, 150);
  } else {
    sprite.src = pet.spriteUrl;
    sprite.style.transform = 'scale(1) translateY(0)';
    sprite.style.opacity = '1';
  }
}

function clickCompanionPet(event) {
  if (event) event.stopPropagation();
  const pet = petsConfig.find(p => p.id === currentPetId);
  if (!pet) return;
  const sprite = document.getElementById('companion-pet-sprite');
  if (sprite) {
    sprite.style.transform = 'translateY(-24px) scale(1.08)';
    setTimeout(() => {
      sprite.style.transform = 'translateY(0) scale(1)';
    }, 300);
  }
  speak(`【${pet.name}】趴在地上欢快地摇着尾巴：“主人主人，我和萌兔一起陪你学英语做算术！”`);
  spawnHearts(6);
}

function openHuobanModal() {
  closeVoiceChatModal();
  closeDanganModal();
  closeChangjingModal();
  closeGonglueModal();
  closeZhuangbanModal();
  closeQuizModal();
  closeLevelModal();
  const overlay = document.getElementById('huoban-modal-overlay');
  if (overlay) {
    overlay.classList.add('active');
    renderHuobanCards();
  }
  const cur = petsConfig.find(p => p.id === currentPetId);
  if (cur) {
    speak(`当前伴学宠物是【${cur.name}】，正乖乖立在萌兔身旁的地上哦！点击卡片可切换~`);
  } else {
    speak(`主角萌兔正在为你伴学，点击卡片可挑选一只可爱宠物放置在地上陪伴哦！`);
  }
}

function closeHuobanModal() {
  const overlay = document.getElementById('huoban-modal-overlay');
  if (overlay) overlay.classList.remove('active');
}
