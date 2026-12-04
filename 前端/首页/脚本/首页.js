let currentMode = 'fit';

function showToast(msg) {
  const toast = document.getElementById('toast-msg');
  if (toast) {
    toast.innerText = msg;
    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.classList.remove('show');
    }, 1600);
  }
}

function updateScale() {
  const tablet = document.getElementById('tablet-device');
  const indicator = document.getElementById('scale-indicator');
  const btnFit = document.getElementById('btn-fit');
  const btn100 = document.getElementById('btn-100');

  if (currentMode === 'fit') {
    const winW = window.innerWidth;
    const winH = window.innerHeight;
    // 平板外框全宽 2064, 全高 1264，预留两边 40px 舒适边距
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
    document.exitFullscreen().catch(() => {});
  }
}

window.addEventListener('resize', updateScale);
let isNavigating = false;
function navigateToPage(url, indicatorLeft) {
  if (isNavigating) return;
  isNavigating = true;
  const navIndicator = document.querySelector('[data-node-id="1:32"]');
  if (navIndicator && typeof indicatorLeft === 'number') {
    navIndicator.style.transition = 'left 0.22s cubic-bezier(0.4, 0, 0.2, 1)';
    navIndicator.style.left = indicatorLeft + 'px';
  }
  const vp = document.getElementById('viewport-container');
  if (vp) vp.classList.add('page-leaving');
  setTimeout(() => {
    window.location.href = url;
  }, 170);
}

function syncHomeUserProfile() {
  try {
    const saved = window.StudyProfile && typeof window.StudyProfile.getUserProfile === 'function'
      ? window.StudyProfile.getUserProfile()
      : JSON.parse(localStorage.getItem('weixue_user_profile_v1') || 'null');
    if (!saved) return;
    if (saved.nickname) {
      const nameP = document.querySelector('[data-node-id="1:79"] p');
      if (nameP) nameP.textContent = saved.nickname;
    }
    if (saved.grade) {
      const gradeP = document.querySelector('[data-node-id="1:80"] p');
      if (gradeP) gradeP.textContent = saved.grade;
    }
  } catch (e) {}
}

window.addEventListener('pageshow', () => {
  isNavigating = false;
  const vp = document.getElementById('viewport-container');
  if (vp) vp.classList.remove('page-leaving');
  syncHomeUserProfile();
});

window.addEventListener('DOMContentLoaded', () => {
  updateScale();

  // 导航栏选项卡点击切换互动效果
  const navIndicator = document.querySelector('[data-node-id="1:32"]');
  const tabItems = [
    { id: '1:18', name: '首页', left: 132 },
    { id: '1:20', name: 'Ai老师', left: 278, url: '../AI老师/index.html' },
    { id: '1:22', name: '数学', left: 423, url: '../科目/数学/index.html' },
    { id: '1:24', name: '语文', left: 551, url: '../科目/语文/index.html' },
    { id: '1:26', name: '英语', left: 679, url: '../科目/英语/index.html' },
    { id: '1:28', name: '经济', left: 807, url: '../科目/经济/index.html' },
    { id: '1:30', name: '地理', left: 935, url: '../科目/地理/index.html' }
  ];

  tabItems.forEach((tab) => {
    const el = document.querySelector(`[data-node-id="${tab.id}"]`);
    if (el) {
      el.classList.add('nav-tab-item');
      el.addEventListener('click', () => {
        if (tab.url) {
          navigateToPage(tab.url, tab.left);
          return;
        }
        if (navIndicator) {
          navIndicator.style.transition = 'left 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
          navIndicator.style.left = tab.left + 'px';
        }
        tabItems.forEach(t => {
          const itemEl = document.querySelector(`[data-node-id="${t.id}"]`);
          const textEl = itemEl ? itemEl.querySelector('p') : null;
          if (textEl) {
            if (t.id === tab.id) {
              textEl.style.color = '#2c2d2f';
              textEl.style.fontWeight = '600';
              textEl.style.fontSize = '42px';
              textEl.style.lineHeight = '54px';
              itemEl.style.opacity = '1';
            } else {
              textEl.style.color = '#616366';
              textEl.style.fontWeight = '400';
              textEl.style.fontSize = '36px';
              textEl.style.lineHeight = '44px';
              itemEl.style.opacity = '0.88';
            }
          }
        });
        showToast('已切换至：' + tab.name);
      });
    }
  });

  // 能量瓶卡片可点击进入萌兔学伴
  const energyCard = document.querySelector('[data-node-id="1:98"]');
  if (energyCard) {
    energyCard.style.cursor = 'pointer';
    energyCard.addEventListener('click', () => {
      navigateToPage('../宠物/index.html');
    });
  }

  // 同步个人中心昵称与年级并点击头像/姓名直达个人中心
  syncHomeUserProfile();
  ['1:81', '1:79'].forEach(nid => {
    const node = document.querySelector(`[data-node-id="${nid}"]`);
    if (node) {
      node.style.cursor = 'pointer';
      node.title = '进入个人中心';
      node.addEventListener('click', () => navigateToPage('../个人中心/index.html'));
    }
  });

  // 学习计划项添加 hover 与点击效果
  const planNodes = [
    { id: '1:50', title: '三角學：幾何中的應用' },
    { id: '1:56', title: '函數與座標幾何突破' },
    { id: '1:62', title: '平面與立體幾何攻坚' },
    { id: '1:68', title: 'DSE卷一跨章节综合特训' },
    { id: '1:40', title: '一元二次方程与复数' }
  ];
  planNodes.forEach(item => {
    const el = document.querySelector(`[data-node-id="${item.id}"]`);
    if (el) {
      el.classList.add('plan-item');
      el.addEventListener('click', () => {
        showToast('进入学习计划：' + item.title);
      });
    }
  });

  // 名师课 4 个专项卡片添加悬浮动效与点击
  const courseCards = [
    { id: '1:528', title: 'DSE必修同步' },
    { id: '1:484', title: '王牌培优' },
    { id: '1:496', title: '冲星特训' },
    { id: '1:510', title: '全科操卷冲刺' }
  ];
  courseCards.forEach(item => {
    const el = document.querySelector(`[data-node-id="${item.id}"]`);
    if (el) {
      el.classList.add('interactive-card');
      el.addEventListener('click', () => {
        showToast('打开课程：' + item.title);
      });
    }
  });

  // AI 全能辅导 Banner 点击进入 AI老师 页面
  const aiBanner = document.querySelector('[data-node-id="1:111"]');
  if (aiBanner) {
    aiBanner.style.cursor = 'pointer';
    aiBanner.addEventListener('click', () => {
      navigateToPage('../AI老师/index.html', 272);
    });
  }

  // 查看全部计划按钮
  const allPlanBtn = document.querySelector('[data-node-id="1:46"]');
  if (allPlanBtn) {
    allPlanBtn.style.cursor = 'pointer';
    allPlanBtn.addEventListener('click', () => {
      showToast('打开完整学习计划列表');
    });
  }
});
