/**
 * 宠物 - 场景选择弹窗 (宠物/弹窗/场景选择弹窗.js)
 */
(function (global) {
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
    <!-- 8. 伴学场景选择右侧滑出弹窗 (严格按照图1红框3列宫格网格布局，底板采用 Gemini_Generated_Image_r9gz3ur9gz3ur9gz) -->
    <div id="changjing-modal-overlay" onclick="closeChangjingModal()">
      
      <!-- 手账木质标牌弹窗卡片 (严格还原图1红框3列宫格布局，靠右对齐避让居中萌兔与底部投喂) -->
      <div id="changjing-modal-card" class="pointer-events-auto select-none" onclick="event.stopPropagation()">
        
        <!-- 底板原画 (来自 挡板/Gemini_Generated_Image_r9gz3ur9gz3ur9gz.jpg，已剔除伪透明棋盘格背景) -->
        <img src="资源/弹窗/场景弹窗背景.png" alt="伴学场景选择" class="w-full h-full object-contain pointer-events-none drop-shadow-2xl">
        
        <!-- 右上角绿色关闭按钮交互热区 (精确定位在原画右上角绿叉按钮上) -->
        <button onclick="closeChangjingModal()" class="absolute right-[4.2%] top-[5.2%] w-[58px] h-[58px] rounded-full cursor-pointer bg-transparent hover:bg-black/15 active:scale-90 transition-all flex items-center justify-center" title="关闭场景选择">
          <span class="sr-only">关闭</span>
        </button>

        <!-- 场景卡片 3列宫格网格容器 (精确嵌入在羊皮纸正中央：支持向下滚动浏览全部 13 个场景) -->
        <div class="absolute top-[124px] bottom-[36px] left-[48px] right-[42px] pointer-events-auto overflow-y-auto pr-1 pb-4 custom-scrollbar">
          
          <!-- 3列宫格场景卡片列表 (已扩展至 13 个精美伴学场景，支持一键切换并实时呈现背景) -->
          <div id="changjing-cards-grid" class="grid grid-cols-3 gap-x-[14px] gap-y-[16px] h-full content-start">
          </div>

        </div>

      </div>
    </div>

    `);
  }
})(window);

/* 伴学场景配置 (已加入用户提供的全部原画素材，等级严格排布：Lv.1, 2, 5, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17) */
const scenesConfig = [
  {
    id: 'forest',
    name: '丛林探险',
    levelReq: 'Lv.1',
    desc: '奇幻森林胡萝卜最甜脆',
    isUnlocked: true,
    bgUrl: '资源/场景/场景_森林.jpg',
    thumbUrl: '资源/场景/场景缩略图_森林.jpg',
    quote: '回到清新的丛林探险啦！这里的胡萝卜最甜脆啦~'
  },
  {
    id: 'snow',
    name: '极光雪境',
    levelReq: 'Lv.2',
    desc: '冬日极光与纯净飘雪',
    isUnlocked: true,
    bgUrl: '资源/场景/场景_雪地.jpg',
    thumbUrl: '资源/场景/场景缩略图_雪地.jpg',
    quote: '哇！下雪啦，极光好美呀！快摸摸我的兔毛暖和一下~'
  },
  {
    id: 'ocean',
    name: '梦幻海底',
    levelReq: 'Lv.5',
    desc: '缤纷珊瑚与深海微光',
    isUnlocked: true,
    bgUrl: '资源/场景/场景_海洋.jpg',
    thumbUrl: '资源/场景/场景缩略图_海洋.jpg',
    quote: '咕噜咕噜~ 欢迎来到神秘梦幻的海底世界！好多彩色小鱼呀！'
  },
  {
    id: 'meadow',
    name: '绿野牧歌',
    levelReq: 'Lv.8',
    desc: '葱茏青草与清凉微风',
    isUnlocked: true,
    bgUrl: '资源/场景/场景_扩展1.jpg',
    thumbUrl: '资源/场景/场景缩略图_扩展1.png',
    quote: '欢迎来到开阔的绿野牧场！这里的空气真清新呀~'
  },
  {
    id: 'blossom',
    name: '春晖花谷',
    levelReq: 'Lv.9',
    desc: '繁花似锦与和煦阳光',
    isUnlocked: true,
    bgUrl: '资源/场景/场景_扩展3.jpg',
    thumbUrl: '资源/场景/场景缩略图_扩展3.png',
    quote: '来到春晖花谷啦！繁花盛开，微风拂面好舒服呀~'
  },
  {
    id: 'sky_castle',
    name: '天空之城',
    levelReq: 'Lv.10',
    desc: '浮空群岛与梦幻圣殿',
    isUnlocked: true,
    bgUrl: '资源/场景/场景_扩展4.jpg',
    thumbUrl: '资源/场景/场景缩略图_扩展4.png',
    quote: '哇！这里是天空之城！浮空岛屿好壮观呀~'
  },
  {
    id: 'twilight_lake',
    name: '暮色湖畔',
    levelReq: 'Lv.11',
    desc: '静谧山峦与倒影涟漪',
    isUnlocked: true,
    bgUrl: '资源/场景/场景_扩展0.jpg',
    thumbUrl: '资源/场景/场景缩略图_扩展0.png',
    quote: '暮色湖畔波光粼粼，静悄悄的太惬意啦~'
  },
  {
    id: 'aqua_bay',
    name: '清凉海湾',
    levelReq: 'Lv.12',
    desc: '碧波水瀑与热带浅滩',
    isUnlocked: true,
    bgUrl: '资源/场景/场景_海洋.jpg',
    thumbUrl: '资源/场景/场景缩略图_扩展8.png',
    quote: '浪花朵朵，清凉海湾的阳光真灿烂！'
  },
  {
    id: 'candy_town',
    name: '糖果小镇',
    levelReq: 'Lv.13',
    desc: '粉彩糖云与梦幻甜点',
    isUnlocked: true,
    bgUrl: '资源/场景/场景_扩展5.jpg',
    thumbUrl: '资源/场景/场景缩略图_扩展5.png',
    quote: '到处都是甜甜的糖果和马卡龙，真想咬一口~'
  },
  {
    id: 'bamboo_grove',
    name: '竹林幽境',
    levelReq: 'Lv.14',
    desc: '翠竹掩映与清泉石涧',
    isUnlocked: true,
    bgUrl: '资源/场景/场景_扩展9.jpg',
    thumbUrl: '资源/场景/场景缩略图_扩展9.png',
    quote: '翠竹挺拔，微风送爽，这里好适合专心学习！'
  },
  {
    id: 'golden_beach',
    name: '金秋暖阳',
    levelReq: 'Lv.15',
    desc: '落霞灿烂与金黄枫叶',
    isUnlocked: true,
    bgUrl: '资源/场景/场景_扩展7.jpg',
    thumbUrl: '资源/场景/场景缩略图_扩展7.png',
    quote: '金黄的落叶像地毯一样，暖洋洋的好舒服！'
  },
  {
    id: 'cloud_realm',
    name: '云巅仙境',
    levelReq: 'Lv.16',
    desc: '冰晶玉宇与云海飘渺',
    isUnlocked: true,
    bgUrl: '资源/场景/场景_扩展2.jpg',
    thumbUrl: '资源/场景/场景缩略图_扩展2.png',
    quote: '在云巅仙境漫步，像踩在棉花糖上一样软绵绵~'
  },
  {
    id: 'galaxy',
    name: '璀璨星海',
    levelReq: 'Lv.17',
    desc: '浩瀚星河与流光幻境',
    isUnlocked: false,
    bgUrl: '资源/场景/场景_雪地.jpg',
    thumbUrl: '资源/场景/场景缩略图_扩展6.png',
    quote: '【璀璨星海】需要萌兔伴学等级达到 Lv.17 才能解锁哦！快做练习升级吧！'
  }
];

let currentSceneId = 'candy_town';

// 渲染场景选择 3 列宫格卡片 (已按用户要求移除底部按钮，选中卡片带明显高亮选中状态)
function renderChangjingCards() {
  const container = document.getElementById('changjing-cards-grid');
  if (!container) return;

  container.innerHTML = scenesConfig.map(scene => {
    const isActive = scene.id === currentSceneId;
    const isUnlocked = scene.isUnlocked;

    return `
      <div onclick="handleSceneClick('${scene.id}')" id="scene-card-${scene.id}" 
           class="scene-card relative flex flex-col p-[8px] pb-[12px] rounded-[22px] cursor-pointer transition-all duration-200 select-none ${
             isActive 
               ? 'bg-[#fffdf5] border-[3px] border-[#f59e0b] shadow-[0_10px_24px_rgba(245,158,11,0.36)] ring-4 ring-amber-400/40 scale-[1.03]' 
               : isUnlocked 
                 ? 'bg-[#fffdf8]/90 border-[2px] border-[#d7ccc8] hover:border-amber-400 hover:bg-[#fffdf0] hover:shadow-md hover:scale-[1.02]' 
                 : 'bg-[#f5f1eb]/75 border-[2px] border-[#e0d6ce] opacity-80 hover:opacity-95 hover:border-[#bcaaa4]'
           }">
        
        <!-- 缩略图容器 (带圆角、等级徽标与选中对勾) -->
        <div class="w-full h-[116px] rounded-[16px] overflow-hidden shadow-inner relative bg-slate-100">
          <img src="${scene.thumbUrl}" alt="${scene.name}" class="w-full h-full object-cover pointer-events-none ${!isUnlocked ? 'filter grayscale-[35%] contrast-90' : ''}">
          
          <!-- 等级徽标 (左上角：严格对应 Lv.1, Lv.2, Lv.5, Lv.8, Lv.9, Lv.10) -->
          <div class="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full ${
            isActive 
              ? 'bg-amber-500 text-white' 
              : isUnlocked 
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white' 
                : 'bg-black/60 text-white/90'
          } backdrop-blur-sm text-[11px] font-black shadow-sm leading-tight">
            ${scene.levelReq}
          </div>

          <!-- 选中状态标志 (右上角高亮绿色对勾圆徽章) -->
          ${isActive ? `
            <div class="absolute top-1.5 right-1.5 w-[26px] h-[26px] rounded-full bg-emerald-500 border-2 border-white text-white flex items-center justify-center text-[15px] font-black shadow-md">
              ✓
            </div>
          ` : ''}

          <!-- 未解锁锁头蒙层 -->
          ${!isUnlocked ? `
            <div class="absolute inset-0 bg-black/35 backdrop-blur-[1px] flex items-center justify-center">
              <div class="w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center text-[14px] shadow">
                🔒
              </div>
            </div>
          ` : ''}
        </div>

        <!-- 场景名称与选中标记 (已删除原有卡片底部操作按钮) -->
        <div class="mt-2.5 text-center flex items-center justify-center gap-1.5">
          <h4 class="text-[16px] font-black ${isActive ? 'text-amber-950 font-extrabold' : 'text-[#2e1d11]'} tracking-wide truncate">${scene.name}</h4>
          ${isActive ? `<span class="text-[11px] font-black text-emerald-700 bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 rounded-full leading-none shadow-xs">使用中</span>` : ''}
        </div>

      </div>
    `;
  }).join('');
}

// 处理卡片点击逻辑
function handleSceneClick(sceneId) {
  const scene = scenesConfig.find(s => s.id === sceneId);
  if (!scene) return;

  if (!scene.isUnlocked) {
    speak(`【${scene.name}】需要伴学等级达到 ${scene.levelReq} 才能解锁哦！快答题投喂胡萝卜升级吧！`);
    spawnHearts(2);
    return;
  }

  switchScene(sceneId);
}

// 动态换场景逻辑
function switchScene(sceneId) {
  if (sceneId === currentSceneId) {
    const cur = scenesConfig.find(s => s.id === sceneId);
    speak(`当前已经在【${cur.name}】场景中啦！`);
    return;
  }
  const target = scenesConfig.find(s => s.id === sceneId);
  if (!target || !target.isUnlocked) return;

  currentSceneId = sceneId;

  // 背景平滑淡入淡出过渡
  const bgMain = document.getElementById('main-scene-bg');
  const bgNext = document.getElementById('main-scene-bg-next');
  const bunnyStandalone = document.getElementById('bunny-standalone-sprite');

  bgNext.src = target.bgUrl;
  bgNext.style.opacity = '1';

  // 居中超清3D立绘始终保持显示
  bunnyStandalone.style.opacity = '1';

  setTimeout(() => {
    bgMain.src = target.bgUrl;
    bgNext.style.opacity = '0';
  }, 500);

  // 刷新卡片高亮状态
  renderChangjingCards();

  // 萌兔对话反馈与爱心粒子
  speak(target.quote);
  spawnHearts(8);
}

// 打开场景选择弹窗
function openChangjingModal() {
  closeVoiceChatModal();
  closeDanganModal();
  closeHuobanModal();
  closeZhuangbanModal();
  closeLevelModal();
  const overlay = document.getElementById('changjing-modal-overlay');
  overlay.classList.add('active');
  renderChangjingCards();
  const current = scenesConfig.find(s => s.id === currentSceneId);
  speak(`当前伴学场景是【${current.name}】，点击右侧卡片可一键切换哦！`);
}

// 关闭场景选择弹窗
function closeChangjingModal() {
  const overlay = document.getElementById('changjing-modal-overlay');
  if (overlay) overlay.classList.remove('active');
}
