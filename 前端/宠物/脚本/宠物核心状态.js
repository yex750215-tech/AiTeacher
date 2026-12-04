/* 宠物核心状态与主交互控制 (宠物/脚本/宠物核心状态.js) */

// 游戏全局状态
const gameState = {
  level: 1,
  exp: 0,
  expMax: 3,
  feedToday: 50, // 初始展示 50 投喂值 (对应 2 颗满心 + 第 3 颗一半)
  hearts: 2.5,
  carrots: 12, // 默认赠送 12 根胡萝卜便于测试投喂
  feed5Mode: false,
  isEating: false,
  selectedAnswer: null,
  isCorrect: null
};

// 经典台词库
const speechLines = [
  "我的肚子还不是圆滚滚的~",
  "今天答对题目就会奖励好吃的胡萝卜哦！",
  "主人主人，我是你的学习好伙伴！",
  "再喂我几根胡萝卜，我就能升级长大啦！",
  "刚刚那道数学题真棒，思维超级敏捷！",
  "摸摸我的长耳朵，今天也要元气满满哦！",
  "学习机里有超多数学和口语练习，一起冲！"
];

// 标称 2000 x 1200 自适应缩放逻辑 (100% 与首页、数学页统一规范)
let currentMode = 'fit';

function updateScale() {
  const tablet = document.getElementById('tablet-device');
  const indicator = document.getElementById('scale-indicator');
  const btnFit = document.getElementById('btn-fit');
  const btn100 = document.getElementById('btn-100');

  if (currentMode === 'fit') {
    const winW = window.innerWidth;
    const winH = window.innerHeight;
    // 平板外框全宽 2064, 全高 1264，预留两边 48px 舒适边距
    const scaleX = (winW - 48) / 2064;
    const scaleY = (winH - 48) / 1264;
    const scale = Math.min(scaleX, scaleY);
    
    tablet.style.transform = `scale(${scale})`;
    if (indicator) indicator.innerText = Math.round(scale * 100) + '%';
    if (btnFit) btnFit.classList.add('active');
    if (btn100) btn100.classList.remove('active');
  } else {
    tablet.style.transform = 'scale(1)';
    if (indicator) indicator.innerText = '100%';
    if (btn100) btn100.classList.add('active');
    if (btnFit) btnFit.classList.remove('active');
  }
}

function setScaleMode(mode) {
  currentMode = mode;
  updateScale();
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }
}

let isNavigating = false;
function navigateToPage(url) {
  if (isNavigating) return;
  isNavigating = true;
  const vp = document.getElementById('viewport-container');
  if (vp) vp.classList.add('page-leaving');
  setTimeout(() => {
    window.location.href = url;
  }, 170);
}

window.addEventListener('pageshow', () => {
  isNavigating = false;
  const vp = document.getElementById('viewport-container');
  if (vp) vp.classList.remove('page-leaving');
});

window.addEventListener('resize', updateScale);

// 胡萝卜保质期提示
let expiryTipTimer = null;
function showCarrotExpiryTip() {
  const tip = document.getElementById('carrot-expiry-tip');
  if (tip) {
    tip.classList.remove('opacity-0', 'translate-y-[-10px]', 'pointer-events-none');
    tip.classList.add('opacity-100', 'translate-y-0', 'pointer-events-auto');
    
    clearTimeout(expiryTipTimer);
    expiryTipTimer = setTimeout(() => {
      tip.classList.remove('opacity-100', 'translate-y-0', 'pointer-events-auto');
      tip.classList.add('opacity-0', 'translate-y-[-10px]', 'pointer-events-none');
    }, 3500);
  }

  speak("胡萝卜保质期7天，请及时投喂");
  spawnHearts(3);
}

// 更新界面状态
function updateHUD() {
  document.getElementById('level-display').innerText = gameState.level;
  document.getElementById('exp-current').innerText = gameState.exp;
  document.getElementById('exp-max').innerText = gameState.expMax;
  const expBar = document.getElementById('exp-bar-fill');
  if (expBar) {
    const pct = Math.min(100, Math.round((gameState.exp / gameState.expMax) * 100));
    expBar.style.width = `${pct}%`;
  }
  document.getElementById('feed-today-count').innerText = gameState.feedToday;
  document.getElementById('carrot-stock-count').innerText = gameState.carrots;

  // 更新 5 颗大号分段红宝石爱心 (每颗爱心对应 20 投喂值，如 50 为 2 满 + 第 3 颗 50%)
  for (let i = 1; i <= 5; i++) {
    const minVal = (i - 1) * 20;
    const maxVal = i * 20;
    let pct = 0;
    if (gameState.feedToday >= maxVal) {
      pct = 100;
    } else if (gameState.feedToday <= minVal) {
      pct = 0;
    } else {
      pct = Math.round(((gameState.feedToday - minVal) / 20) * 100);
    }
    const heartFill = document.getElementById(`heart-fill-${i}`);
    if (heartFill) {
      heartFill.style.width = `${pct}%`;
    }
  }

  // 同步更新等级特权弹窗内的实时数值
  const levelVal = document.getElementById('modal-level-val');
  if (levelVal) levelVal.innerText = gameState.level;
  const levelBadge = document.getElementById('modal-level-badge');
  if (levelBadge) levelBadge.innerText = gameState.level;
  const expVal = document.getElementById('modal-exp-val');
  if (expVal) expVal.innerText = gameState.exp;
  const expMax = document.getElementById('modal-exp-max');
  if (expMax) expMax.innerText = gameState.expMax;
  const needVal = document.getElementById('modal-need-val');
  if (needVal) needVal.innerText = Math.max(0, gameState.expMax - gameState.exp);
  const feedRemain = document.getElementById('modal-feed-remain');
  if (feedRemain) feedRemain.innerText = Math.max(0, 100 - gameState.feedToday);
  const expFill = document.getElementById('modal-exp-fill');
  if (expFill) {
    const pct = Math.min(100, Math.round((gameState.exp / gameState.expMax) * 100));
    expFill.style.width = `${pct}%`;
  }

  if (typeof applyPetGrowthVisual === 'function') {
    applyPetGrowthVisual(gameState.level, { animate: false });
  }
}

// 切换一键喂5个
function toggleFeed5() {
  gameState.feed5Mode = !gameState.feed5Mode;
  const inner = document.getElementById('circle-check-inner');
  const checkCircle = document.getElementById('circle-check-5');
  if (gameState.feed5Mode) {
    inner.style.opacity = '1';
    checkCircle.style.borderColor = '#ff9800';
  } else {
    inner.style.opacity = '0';
    checkCircle.style.borderColor = 'rgba(255, 255, 255, 0.8)';
  }
}

// 投喂逻辑
function doFeed() {
  if (gameState.isEating) return;

  const needed = gameState.feed5Mode ? 5 : 1;
  if (gameState.carrots < needed) {
    speak(`胡萝卜库存不够啦！快做任务练习赢取胡萝卜吧！`);
    openGonglueModal();
    return;
  }

  gameState.carrots -= needed;
  gameState.isEating = true;
  updateHUD();

  // 发射飞行动画胡萝卜 (从底部按钮飞向兔子嘴部)
  shootCarrots(needed);
  if (window.triggerBunnyExcite) window.triggerBunnyExcite(1.1);

  setTimeout(() => {
    gameState.isEating = false;

    // 增加经验与投喂数
    gameState.feedToday += needed;
    gameState.exp += needed;

    // 爱心增加 (每 20 点投喂满一颗爱心)
    gameState.hearts = Math.min(5, gameState.feedToday / 20);

    // 升级判定（支持跨级连续结算，并在跨入新成长阶段时触发宠物长大蜕变）
    const maxLv = typeof getPetMaxLevel === 'function' ? getPetMaxLevel() : 15;
    const prevLevel = gameState.level;
    const prevStageInfo = typeof getGrowthStageByLevel === 'function' ? getGrowthStageByLevel(prevLevel) : null;

    if (gameState.level < maxLv && gameState.exp >= gameState.expMax) {
      while (gameState.level < maxLv && gameState.exp >= gameState.expMax) {
        gameState.level += 1;
        gameState.exp = gameState.exp - gameState.expMax;
        gameState.expMax = Math.round(gameState.expMax * 1.45) + 1;
      }
      if (gameState.level >= maxLv) {
        gameState.exp = gameState.expMax;
      }

      const nextStageInfo = typeof getGrowthStageByLevel === 'function' ? getGrowthStageByLevel(gameState.level) : null;
      const didGrowStage = prevStageInfo && nextStageInfo && prevStageInfo.stage.id !== nextStageInfo.stage.id;
      const newlyUnlockedOutfit = typeof getActiveOutfits === 'function'
        ? getActiveOutfits().find(o => !o.isDefault && o.unlockLevel > prevLevel && o.unlockLevel <= gameState.level)
        : null;

      if (didGrowStage) {
        applyPetGrowthVisual(gameState.level, { animate: true });
        speak(nextStageInfo.stage.evolveQuote || `✨ 哇！升到 Lv.${gameState.level}，兔宝长大成【${nextStageInfo.stage.name} · ${nextStageInfo.stage.formTitle}】啦！`);
        spawnHearts(18);
        setTimeout(() => {
          if (typeof openGrowthEvolveModal === 'function') {
            openGrowthEvolveModal(prevStageInfo.stage, nextStageInfo.stage, gameState.level, false);
          }
        }, 320);
      } else if (newlyUnlockedOutfit) {
        speak(`🎉 太棒啦！升到 Lv.${gameState.level}，成功解锁新装扮【${newlyUnlockedOutfit.name}】，快去【装扮】里试穿吧！`);
        spawnHearts(12);
      } else {
        const nextHint = nextStageInfo && nextStageInfo.nextStage
          ? `再升 ${nextStageInfo.nextStage.startLevel - gameState.level} 级就能长大为【${nextStageInfo.nextStage.formTitle}】哦！`
          : '已达成最高荣耀成长形态，继续保持学习好习惯！';
        speak(`太香啦！升级到 Lv.${gameState.level} 啦！${nextHint}`);
        spawnHearts(12);
      }
      if (typeof renderZhuangbanCards === 'function') renderZhuangbanCards();
      if (typeof renderLevelModalRows === 'function') renderLevelModalRows();
      if (typeof renderGrowthAtlasCards === 'function') renderGrowthAtlasCards();
    } else {
      const quotes = [
        "咔嚓咔嚓！真甜！我的肚子逐渐变圆滚滚啦~",
        "哇！好脆的智慧胡萝卜，感觉思维又变敏捷了！",
        "谢谢主人投喂！学习更有动力啦！"
      ];
      speak(quotes[Math.floor(Math.random() * quotes.length)]);
      spawnHearts(needed * 2);
    }

    updateHUD();
  }, 700);
}

// 供成长图鉴体验切换等级与形态（演示/快速查看成长效果）
function applyGrowthStageLevel(targetLevel, triggerEvolveModal = false) {
  const maxLv = typeof getPetMaxLevel === 'function' ? getPetMaxLevel() : 15;
  const clamped = Math.max(1, Math.min(maxLv, parseInt(targetLevel, 10) || 1));
  const prevInfo = typeof getGrowthStageByLevel === 'function' ? getGrowthStageByLevel(gameState.level) : null;

  gameState.level = clamped;
  gameState.exp = 0;
  gameState.expMax = Math.max(3, Math.round(3 * Math.pow(1.28, clamped - 1)));
  if (gameState.carrots < 12) gameState.carrots = 12;

  const nextInfo = typeof getGrowthStageByLevel === 'function' ? getGrowthStageByLevel(gameState.level) : null;
  updateHUD();
  if (typeof applyPetGrowthVisual === 'function') {
    applyPetGrowthVisual(gameState.level, { animate: true });
  }
  if (typeof renderZhuangbanCards === 'function') renderZhuangbanCards();
  if (typeof renderGrowthAtlasCards === 'function') renderGrowthAtlasCards();
  if (typeof renderLevelModalRows === 'function') renderLevelModalRows();

  if (nextInfo) {
    speak(nextInfo.stage.evolveQuote || `已切换至 Lv.${clamped} · ${nextInfo.stage.name}（${nextInfo.stage.formTitle}）！`);
    spawnHearts(12);
    if (triggerEvolveModal && nextInfo.index > 0 && typeof openGrowthEvolveModal === 'function') {
      const stages = getPetGrowthStages();
      const fromStage = (prevInfo && prevInfo.stage.id !== nextInfo.stage.id)
        ? prevInfo.stage
        : stages[Math.max(0, nextInfo.index - 1)];
      if (typeof closeLevelModal === 'function') closeLevelModal();
      openGrowthEvolveModal(fromStage, nextInfo.stage, clamped, false);
    }
  }
}

// 发射飞行胡萝卜至兔子嘴部
function shootCarrots(count) {
  const container = document.getElementById('viewport-container');

  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      const carrot = document.createElement('div');
      carrot.className = 'flying-carrot';
      carrot.innerHTML = '<img src="资源/萌兔/胡萝卜道具.png" class="w-[48px] h-[48px] object-contain filter drop-shadow-[0_4px_10px_rgba(0,0,0,0.35)]">';
      // 起点：底部按钮中心 (x=1000px, y=1080px)
      carrot.style.left = '1000px';
      carrot.style.top = '1080px';
      container.appendChild(carrot);

      setTimeout(() => {
        // 终点：萌兔嘴部位置 (约 left: 535px, top: 740px)
        const targetX = 535 + (Math.random() * 30 - 15);
        const targetY = 740 + (Math.random() * 30 - 15);
        carrot.style.transform = `translate(${targetX - 1000}px, ${targetY - 1080}px) scale(1.4) rotate(${Math.random() * 60 - 30}deg)`;
        carrot.style.opacity = '0.9';
      }, 30);

      setTimeout(() => {
        carrot.remove();
      }, 750);
    }, i * 110);
  }
}

// 触摸/抚摸兔子
function petBunny(e) {
  // 产生触摸光晕波纹
  const ripple = document.createElement('div');
  ripple.className = 'w-[240px] h-[240px] rounded-full border-4 border-amber-300/80 bg-amber-200/20 pet-ripple';
  const container = document.getElementById('ripple-container');
  container.appendChild(ripple);
  setTimeout(() => ripple.remove(), 700);

  spawnHearts(5);
  speakRandom();
}

// 萌兔对话气泡说话
function speak(text) {
  const textEl = document.getElementById('speech-text');
  const bubble = document.getElementById('speech-bubble');
  textEl.innerText = text;
  bubble.style.transform = 'scale(1.08)';
  setTimeout(() => {
    bubble.style.transform = 'scale(1)';
  }, 250);
}

function speakRandom() {
  const line = speechLines[Math.floor(Math.random() * speechLines.length)];
  speak(line);
}

// 喷发爱心粒子
function spawnHearts(count = 5) {
  const pool = document.getElementById('hearts-pool');
  for (let i = 0; i < count; i++) {
    const heart = document.createElement('div');
    const icons = ['❤️', '✨', '🥕', '💖', '⭐'];
    heart.innerText = icons[Math.floor(Math.random() * icons.length)];
    heart.style.position = 'absolute';
    heart.style.left = `${120 + Math.random() * 100}px`;
    heart.style.top = `${240 + Math.random() * 100}px`;
    heart.style.fontSize = `${26 + Math.random() * 18}px`;
    heart.style.transition = 'all 1s cubic-bezier(0.2, 0.8, 0.2, 1)';
    heart.style.opacity = '1';
    heart.style.pointerEvents = 'none';
    pool.appendChild(heart);

    const offsetX = (Math.random() - 0.5) * 160;
    const offsetY = -(90 + Math.random() * 120);

    setTimeout(() => {
      heart.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(1.3)`;
      heart.style.opacity = '0';
    }, 20);

    setTimeout(() => {
      heart.remove();
    }, 1100);
  }
}

function editPetName() {
  const newName = prompt("请输入你给学伴萌兔起的新名字：", "兔宝");
  if (newName && newName.trim()) {
    speak(`太好啦！以后主人就叫我【${newName.trim()}】啦！`);
  }
}

function openDrawer(title) {
  if (title === '档案') {
    closeChangjingModal();
    closeGonglueModal();
    closeHuobanModal();
    closeZhuangbanModal();
    openDanganModal();
    return;
  }
  if (title === '攻略') {
    closeChangjingModal();
    closeDanganModal();
    closeHuobanModal();
    closeZhuangbanModal();
    openGonglueModal();
    return;
  }
  if (title === '装扮') {
    closeChangjingModal();
    closeDanganModal();
    closeGonglueModal();
    closeHuobanModal();
    openZhuangbanModal();
    return;
  }
  if (title === '场景') {
    closeDanganModal();
    closeGonglueModal();
    closeHuobanModal();
    closeZhuangbanModal();
    openChangjingModal();
    return;
  }
  if (title === '伙伴') {
    closeChangjingModal();
    closeDanganModal();
    closeGonglueModal();
    closeZhuangbanModal();
    openHuobanModal();
    return;
  }
  speak(`正在打开【${title}】功能... 做任务赚胡萝卜可以解锁更多精美道具哦！`);
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeDanganModal();
    closeChangjingModal();
    closeHuobanModal();
    closeZhuangbanModal();
    closeQuizModal();
    closeGonglueModal();
    closeWordModal();
    closeOralModal();
    closeLevelModal();
    if (typeof closeGrowthEvolveModal === 'function') closeGrowthEvolveModal();
  }
});

// 轻提示 Toast
function showFloatingToast(msg) {
  let toast = document.getElementById('floating-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'floating-toast';
    toast.className = 'fixed top-12 left-1/2 -translate-x-1/2 z-[70] px-6 py-3 rounded-full bg-slate-900/90 text-white font-bold text-[15px] shadow-2xl transition-all pointer-events-none opacity-0 duration-300';
    document.body.appendChild(toast);
  }
  toast.innerText = msg;
  toast.classList.remove('opacity-0', '-translate-y-4');
  toast.classList.add('opacity-100', 'translate-y-0');
  setTimeout(() => {
    toast.classList.remove('opacity-100', 'translate-y-0');
    toast.classList.add('opacity-0', '-translate-y-4');
  }, 2200);
}


function initPetPage() {
  const params = new URLSearchParams(window.location.search);
  const urlLevel = parseInt(params.get('level'), 10);
  if (Number.isInteger(urlLevel) && urlLevel >= 1) {
    const maxLv = typeof getPetMaxLevel === 'function' ? getPetMaxLevel() : 15;
    gameState.level = Math.min(maxLv, urlLevel);
    gameState.exp = 0;
    gameState.expMax = Math.max(3, Math.round(3 * Math.pow(1.28, gameState.level - 1)));
  }

  if (typeof updateScale === 'function') updateScale();
  if (typeof updateHUD === 'function') updateHUD();
  if (typeof applyPetGrowthVisual === 'function') applyPetGrowthVisual(gameState.level, { animate: false });
  if (typeof renderChangjingCards === 'function') renderChangjingCards();
  if (typeof renderHuobanCards === 'function') renderHuobanCards();
  if (typeof renderZhuangbanCards === 'function') renderZhuangbanCards();
  if (typeof updateCompanionPetDisplay === 'function') updateCompanionPetDisplay();
  if (typeof updateEquippedOutfitDisplay === 'function') updateEquippedOutfitDisplay();

  const modal = params.get('modal');
  if (modal === 'changjing') {
    openChangjingModal();
    const card = document.getElementById('changjing-modal-card');
    if (card) { card.style.transition = 'none'; card.style.transform = 'translateX(0)'; }
    if (params.get('scroll') === 'bottom') {
      setTimeout(() => {
        const scroller = document.querySelector('#changjing-modal-card .overflow-y-auto');
        if (scroller) scroller.scrollTop = scroller.scrollHeight;
      }, 200);
    }
  } else if (modal === 'level') {
    openLevelModal();
    const card = document.getElementById('level-modal-card');
    if (card) { card.style.transition = 'none'; card.classList.remove('scale-95'); }
    if (params.get('tab') === 'rules') switchLevelTab('rules');
  } else if (modal === 'huoban' || modal === 'pet') {
    openHuobanModal();
    const card = document.getElementById('huoban-modal-card');
    if (card) { card.style.transition = 'none'; card.style.transform = 'translateX(0)'; }
  } else if (modal === 'zhuangban' || modal === 'outfit') {
    openZhuangbanModal();
    const card = document.getElementById('zhuangban-modal-card');
    if (card) { card.style.transition = 'none'; card.style.transform = 'translateX(0)'; }
  } else if (modal === 'gonglue') {
    openGonglueModal();
    const card = document.getElementById('gonglue-modal-card');
    if (card) { card.style.transition = 'none'; card.style.transform = 'translateX(0)'; }
  } else if (modal === 'voice' || modal === 'ai' || modal === 'chat') {
    openVoiceChatModal();
  }
  if (params.get('tip') === 'carrot') {
    showCarrotExpiryTip();
  }
}

window.addEventListener('DOMContentLoaded', initPetPage);
