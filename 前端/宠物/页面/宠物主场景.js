/**
 * 宠物主场景视图挂载 (宠物/页面/宠物主场景.js)
 */
(function (global) {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.innerHTML = `
    <!-- 1. 背景层：超高清 2.6K 伴学场景与平滑切换过渡容器 -->
    <div class="absolute inset-0 w-full h-full pointer-events-none select-none overflow-hidden">
      <img id="main-scene-bg" src="资源/场景/场景_扩展5.jpg" alt="伴学场景" class="w-full h-full object-cover">
      <img id="main-scene-bg-next" src="" alt="切换过渡" class="w-full h-full object-cover absolute inset-0 opacity-0 transition-opacity duration-500">
    </div>

    <!-- 萌兔主角独立立绘 (WebGL 2D 网格柔体形变待机动画，支持随成长阶段自动切换形象与体型缩放) -->
    <div id="bunny-stage-wrap" onclick="openVoiceChatModal()" class="absolute left-1/2 top-[390px] w-[380px] h-[660px] pointer-events-auto cursor-pointer z-20 transition-all duration-500 ease-out" style="transform: translateX(-50%) scale(0.8); transform-origin: 50% 100%;" title="点击与学伴萌兔开启纯语音对话 (直连本地 威学AI老师)">
      <div id="bunny-growth-flash" class="pointer-events-none absolute -inset-10 rounded-full bg-gradient-radial from-amber-200/80 via-yellow-300/30 to-transparent blur-2xl opacity-0 transition-opacity duration-500"></div>
      <div id="bunny-outfit-aura" class="hidden absolute inset-6 rounded-full blur-2xl opacity-35 pointer-events-none transition-all duration-300"></div>
      <canvas id="bunny-webgl-canvas" width="760" height="1320" class="w-full h-full hidden pointer-events-none filter drop-shadow-[0_20px_45px_rgba(0,0,0,0.4)]"></canvas>
      <img id="bunny-standalone-sprite" src="资源/萌兔/萌兔_幼兔期.png" alt="学伴萌兔主角" class="w-full h-full object-contain opacity-100 bunny-idle-anim filter drop-shadow-[0_20px_45px_rgba(0,0,0,0.4)]">
      <div id="bunny-outfit-badge" class="hidden absolute bottom-[18px] left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-white/92 border border-amber-300 shadow-lg flex items-center gap-1.5 whitespace-nowrap pointer-events-none">
        <img id="bunny-outfit-badge-img" src="" class="w-5 h-5 rounded-full object-cover" alt="">
        <span id="bunny-outfit-badge-name" class="text-[13px] font-black text-amber-900"></span>
      </div>
    </div>

    <!-- 伴学地面宠物伙伴 (立于主角萌兔身旁地面，点击宠物放置在萌兔旁边地上陪伴) -->
    <div id="companion-pet-container" onclick="clickCompanionPet(event)" 
         class="absolute left-[calc(50%-320px)] top-[670px] w-[220px] h-[300px] z-20 pointer-events-auto cursor-pointer flex flex-col items-center justify-end group select-none transition-all duration-300 transform hover:scale-105 active:scale-95" 
         title="点击与伴学宠物互动">
      
      <!-- 宠物独立立绘立在地面 (超清立体无白边抠图) -->
      <div class="relative w-full h-[230px] flex items-center justify-center">
        <img id="companion-pet-sprite" src="资源/伙伴/伙伴立绘_1.png" alt="伴学宠物" class="w-full h-full object-contain companion-idle-anim filter drop-shadow-[0_12px_24px_rgba(0,0,0,0.35)] transition-all duration-300">
      </div>

      <!-- 宠物脚底椭圆地面阴影 (稳稳立在地上) -->
      <div class="w-[150px] h-[16px] bg-black/30 rounded-full blur-[3px] -mt-2"></div>
    </div>

    <!-- 全局 SVG 渐变与特效定义 (用于红宝石爱心等高质感组件) -->
    <svg class="absolute w-0 h-0 pointer-events-none overflow-hidden" aria-hidden="true" style="position: absolute; width: 0; height: 0;">
      <defs>
        <!-- 高质感红宝石晶润立体爱心渐变 -->
        <linearGradient id="ruby-heart-grad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#ff4a6e"/>
          <stop offset="30%" stop-color="#ff1744"/>
          <stop offset="70%" stop-color="#e00034"/>
          <stop offset="100%" stop-color="#a80024"/>
        </linearGradient>
        <filter id="heart-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="#ff1744" flood-opacity="0.45"/>
        </filter>
      </defs>
    </svg>

    <!-- 2. 顶部 HUD 状态栏 (严格还原用户红框设计布局与规范) -->
    <header class="absolute top-[36px] inset-x-0 px-[60px] flex items-center justify-between z-40 pointer-events-auto">
      
      <!-- 左侧功能组：[返回键] + [等级胶囊] + [今日投喂胶囊] (紧密并排，对应红框左侧布局) -->
      <div class="flex items-center gap-[22px]">
        <!-- 返回箭头按钮 (深色半透明圆胶囊) -->
        <a href="../首页/index.html" onclick="event.preventDefault(); navigateToPage('../首页/index.html');" class="w-[76px] h-[76px] rounded-full topbar-pill flex items-center justify-center text-white hover:scale-105 active:scale-95 transition-all shadow-md" title="返回首页">
          <svg class="w-[30px] h-[30px] text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </a>

        <!-- 等级胶囊 【当前等级 Lv.1 幼兔期  加长进度条  >】 (点击查看成长形态图鉴与等级特权) -->
        <div onclick="openLevelDetail()" class="cursor-pointer topbar-pill h-[76px] pl-[14px] pr-[18px] rounded-full flex items-center gap-[16px] hover:scale-105 transition-transform shadow-md select-none">
          <div class="w-[62px] h-[62px] flex items-center justify-center filter drop-shadow">
            <img id="hud-level-avatar" src="资源/萌兔/萌兔_等级1.png" alt="学伴萌兔" class="w-full h-full object-contain">
          </div>
          <div class="flex flex-col items-center justify-center">
            <!-- 顶部居中文字布局：当前等级 Lv.1 · 幼兔期 -->
            <div class="flex items-center justify-center gap-2 w-[238px] mb-1.5">
              <span class="text-[17px] font-bold text-white/95 tracking-wide leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">当前等级</span>
              <span class="text-[#ffd54f] font-black text-[19px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] leading-tight">Lv.<span id="level-display">1</span></span>
              <span id="hud-growth-stage-pill" class="px-2 py-0.5 rounded-full text-[11px] font-black text-white shadow-xs leading-none tracking-wide" style="background:#fb923c;">幼兔期</span>
            </div>
            <!-- 磨砂玻璃质感成长值经验条 (暖金橙渐变填充 + 居中数字) -->
            <div class="w-[238px] h-[20px] rounded-full bg-white/15 border border-white/25 relative overflow-hidden flex items-center justify-center shadow-[inset_0_1px_3px_rgba(0,0,0,0.35)]">
              <div id="exp-bar-fill" class="absolute left-0 top-0 h-full bg-gradient-to-r from-[#ff7a18] via-[#ff9d2e] to-[#ffd54f] rounded-full transition-all duration-500 shadow-[0_0_8px_rgba(255,180,50,0.6)]" style="width: 0%;"></div>
              <span class="relative z-10 text-[12px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)] leading-none tracking-wider"><span id="exp-current">0</span> / <span id="exp-max">3</span></span>
            </div>
          </div>
          <!-- 右侧小圆圆圈右箭头 -->
          <div class="w-[34px] h-[34px] rounded-full bg-black/30 flex items-center justify-center ml-1">
            <svg class="w-[18px] h-[18px] text-white/80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </div>
        </div>

        <!-- 今日投喂胶囊 【今日投喂 50/100  高质感红宝石爱心】 (直接紧跟在等级胶囊右侧，采用3D立体胡萝卜) -->
        <div class="topbar-pill h-[76px] pl-[18px] pr-[28px] rounded-full flex items-center gap-[16px] shadow-md select-none">
          <div class="w-[52px] h-[52px] flex items-center justify-center filter drop-shadow">
            <img src="资源/萌兔/胡萝卜道具.png" alt="胡萝卜" class="w-full h-full object-contain">
          </div>
          <div class="flex flex-col justify-center">
            <span class="text-[21px] font-bold text-white leading-tight">今日投喂 <span id="feed-today-count">50</span>/100</span>
            <!-- 5颗优化后的高质感晶润立体红宝石爱心 (每颗20点，满爱心带柔和红润外发光) -->
            <div class="flex items-center gap-[8px] mt-1.5" id="hearts-indicator">
              <!-- 心 1 -->
              <div class="relative w-[22px] h-[20px] flex items-center justify-center flex-shrink-0">
                <svg class="w-full h-full text-white/20 filter drop-shadow-xs" viewBox="0 0 24 22" fill="currentColor">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                </svg>
                <div id="heart-fill-1" class="absolute left-0 top-0 h-full overflow-hidden transition-all duration-300" style="width: 100%;">
                  <svg class="w-[22px] h-[20px] flex-shrink-0" viewBox="0 0 24 22" style="width: 22px; min-width: 22px;" filter="url(#heart-glow)">
                    <path fill="url(#ruby-heart-grad)" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                    <ellipse cx="7.2" cy="6.2" rx="2.8" ry="1.6" transform="rotate(-30 7.2 6.2)" fill="white" opacity="0.75"/>
                  </svg>
                </div>
              </div>

              <!-- 心 2 -->
              <div class="relative w-[22px] h-[20px] flex items-center justify-center flex-shrink-0">
                <svg class="w-full h-full text-white/20 filter drop-shadow-xs" viewBox="0 0 24 22" fill="currentColor">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                </svg>
                <div id="heart-fill-2" class="absolute left-0 top-0 h-full overflow-hidden transition-all duration-300" style="width: 100%;">
                  <svg class="w-[22px] h-[20px] flex-shrink-0" viewBox="0 0 24 22" style="width: 22px; min-width: 22px;" filter="url(#heart-glow)">
                    <path fill="url(#ruby-heart-grad)" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                    <ellipse cx="7.2" cy="6.2" rx="2.8" ry="1.6" transform="rotate(-30 7.2 6.2)" fill="white" opacity="0.75"/>
                  </svg>
                </div>
              </div>

              <!-- 心 3 -->
              <div class="relative w-[22px] h-[20px] flex items-center justify-center flex-shrink-0">
                <svg class="w-full h-full text-white/20 filter drop-shadow-xs" viewBox="0 0 24 22" fill="currentColor">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                </svg>
                <div id="heart-fill-3" class="absolute left-0 top-0 h-full overflow-hidden transition-all duration-300" style="width: 50%;">
                  <svg class="w-[22px] h-[20px] flex-shrink-0" viewBox="0 0 24 22" style="width: 22px; min-width: 22px;" filter="url(#heart-glow)">
                    <path fill="url(#ruby-heart-grad)" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                    <ellipse cx="7.2" cy="6.2" rx="2.8" ry="1.6" transform="rotate(-30 7.2 6.2)" fill="white" opacity="0.75"/>
                  </svg>
                </div>
              </div>

              <!-- 心 4 -->
              <div class="relative w-[22px] h-[20px] flex items-center justify-center flex-shrink-0">
                <svg class="w-full h-full text-white/20 filter drop-shadow-xs" viewBox="0 0 24 22" fill="currentColor">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                </svg>
                <div id="heart-fill-4" class="absolute left-0 top-0 h-full overflow-hidden transition-all duration-300" style="width: 0%;">
                  <svg class="w-[22px] h-[20px] flex-shrink-0" viewBox="0 0 24 22" style="width: 22px; min-width: 22px;" filter="url(#heart-glow)">
                    <path fill="url(#ruby-heart-grad)" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                    <ellipse cx="7.2" cy="6.2" rx="2.8" ry="1.6" transform="rotate(-30 7.2 6.2)" fill="white" opacity="0.75"/>
                  </svg>
                </div>
              </div>

              <!-- 心 5 -->
              <div class="relative w-[22px] h-[20px] flex items-center justify-center flex-shrink-0">
                <svg class="w-full h-full text-white/20 filter drop-shadow-xs" viewBox="0 0 24 22" fill="currentColor">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                </svg>
                <div id="heart-fill-5" class="absolute left-0 top-0 h-full overflow-hidden transition-all duration-300" style="width: 0%;">
                  <svg class="w-[22px] h-[20px] flex-shrink-0" viewBox="0 0 24 22" style="width: 22px; min-width: 22px;" filter="url(#heart-glow)">
                    <path fill="url(#ruby-heart-grad)" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                    <ellipse cx="7.2" cy="6.2" rx="2.8" ry="1.6" transform="rotate(-30 7.2 6.2)" fill="white" opacity="0.75"/>
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右上角：【🥕 12】胡萝卜仓与快速答题入口 (采用3D立体胡萝卜) -->
      <!-- 右上角：【🥕 12】胡萝卜仓 (点击提示胡萝卜保质期7天，请及时投喂) -->
      <div class="relative">
        <div id="top-carrot-box" onclick="showCarrotExpiryTip()" class="cursor-pointer topbar-pill h-[76px] pl-[20px] pr-[30px] rounded-full flex items-center gap-[15px] hover:scale-105 active:scale-95 transition-all shadow-md select-none" title="点击查看胡萝卜保质期">
          <div class="w-[58px] h-[58px] flex items-center justify-center filter drop-shadow-[0_4px_10px_rgba(0,0,0,0.3)]">
            <img src="资源/萌兔/胡萝卜道具.png" alt="胡萝卜" class="w-full h-full object-contain">
          </div>
          <span id="carrot-stock-count" class="text-[28px] font-black text-white leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">12</span>
        </div>

        <!-- 点击弹出的胡萝卜保质期提示气泡 (带小箭头正对胡萝卜仓) -->
        <div id="carrot-expiry-tip" class="absolute right-0 top-[90px] z-50 pointer-events-none opacity-0 translate-y-[-10px] transition-all duration-300">
          <div class="relative bg-gradient-to-r from-[#fff7ed] via-white to-[#fff7ed] border-2 border-[#fdba74] shadow-[0_12px_32px_rgba(234,88,12,0.28)] rounded-[22px] px-5 py-3 flex items-center gap-2.5 whitespace-nowrap">
            <!-- 顶部小三角指示箭头 -->
            <div class="absolute -top-[9px] right-[40px] w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-b-[9px] border-b-[#fdba74]"></div>
            <div class="absolute -top-[7px] right-[40px] w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-b-[8px] border-b-[#fff7ed]"></div>

            <div class="w-6 h-6 flex items-center justify-center flex-shrink-0">
              <img src="资源/萌兔/胡萝卜道具.png" alt="胡萝卜" class="w-full h-full object-contain">
            </div>
            <span class="text-[17px] font-black text-[#9a3412] tracking-wide">胡萝卜保质期7天，请及时投喂</span>
          </div>
        </div>
      </div>

    </header>

    <!-- 3. 左侧五个全新 3D 萌系功能图标（档案、攻略、装扮、场景、伙伴） (严格对应图 2 到图 6) -->
    <aside class="absolute left-[58px] top-[152px] flex flex-col gap-[22px] z-30 pointer-events-auto">
      
      <!-- 1. 档案 (图 2) -->
      <div onclick="openDrawer('档案')" class="side-icon-btn w-[120px] h-[160px] cursor-pointer flex items-center justify-center select-none" title="伴学档案">
        <img src="资源/图标/档案图标.png" alt="档案" class="w-full h-full object-contain pointer-events-none">
      </div>

      <!-- 2. 攻略 (图 3) (严格参考图1布局：做任务赚胡萝卜) -->
      <div onclick="openGonglueModal()" class="side-icon-btn w-[120px] h-[160px] cursor-pointer flex items-center justify-center select-none" title="攻略 & 做任务赚胡萝卜">
        <img src="资源/图标/攻略图标.png" alt="攻略" class="w-full h-full object-contain pointer-events-none">
      </div>

      <!-- 3. 装扮 (图 4) -->
      <div onclick="openDrawer('装扮')" class="side-icon-btn w-[120px] h-[160px] cursor-pointer flex items-center justify-center select-none" title="个性装扮">
        <img src="资源/图标/装扮图标.png" alt="装扮" class="w-full h-full object-contain pointer-events-none">
      </div>

      <!-- 4. 场景 (图 5) -->
      <div onclick="openDrawer('场景')" class="side-icon-btn w-[120px] h-[160px] cursor-pointer flex items-center justify-center select-none" title="伴学场景">
        <img src="资源/图标/场景图标.png" alt="场景" class="w-full h-full object-contain pointer-events-none">
      </div>

      <!-- 5. 宠物 (图 6) (点击打开伴学宠物选择弹窗，放置宠物在萌兔身旁地上) -->
      <div onclick="openHuobanModal()" class="side-icon-btn w-[120px] h-[160px] cursor-pointer flex items-center justify-center select-none" title="伴学宠物">
        <img src="资源/图标/伙伴图标.png" alt="宠物" class="w-full h-full object-contain pointer-events-none">
      </div>

    </aside>

    <!-- 4. 主角区域：萌兔头顶对话气泡与交互热区 (精准居中对齐全新超清 3D 萌兔，支持点击开启与 DeepSeek AI 对话) -->
    
    <!-- 头顶对话气泡 (点击直接开启与萌兔纯语音对话，直连本地 DeepSeek Harness) -->
    <div id="speech-bubble" onclick="openVoiceChatModal()" class="speech-bubble absolute left-1/2 -translate-x-1/2 top-[246px] z-30 bg-white/95 backdrop-blur-md text-[#2c3e50] px-[26px] py-[13px] rounded-[28px] cursor-pointer select-none transition-all shadow-[0_12px_36px_rgba(109,40,217,0.22)] pointer-events-auto hover:scale-105 group border-2 border-purple-200/70" title="点击与学伴萌兔开启纯语音对话">
      <div class="flex items-center justify-center">
        <span id="speech-text" class="text-[19px] font-black text-[#6d28d9] tracking-wide leading-snug">做任务练习就能赚到好吃的胡萝卜啦，一起冲！</span>
      </div>
    </div>

    <!-- 萌兔可交互热区 (覆盖萌兔全身，位于中央，点击抚摸、波纹回馈、喷发爱心与台词) -->
    <div id="bunny-hitbox" class="absolute left-1/2 -translate-x-1/2 top-[390px] w-[380px] h-[660px] z-20 pointer-events-auto cursor-pointer rounded-[80px]" onclick="petBunny(event)" title="点击抚摸萌兔互动">
      <!-- 抚摸波纹容器 -->
      <div id="ripple-container" class="absolute inset-0 pointer-events-none overflow-visible flex items-center justify-center"></div>
      <!-- 爱心动画喷发池 -->
      <div id="hearts-pool" class="absolute inset-0 pointer-events-none overflow-visible"></div>
    </div>

    <!-- 5. 底部居中操作面板 (投喂面板) (精巧微调紧凑尺寸，与右侧弹窗保持充足安全间距，彻底杜绝遮挡) -->
    <div class="absolute bottom-[36px] left-1/2 -translate-x-1/2 z-40 flex flex-col items-center pointer-events-auto">
      
      <!-- 半透明深色底座胶囊 (精巧紧凑底座) -->
      <div class="pill-hud px-[30px] pt-[10px] pb-[14px] rounded-[36px] flex flex-col items-center gap-[8px] shadow-[0_20px_55px_rgba(0,0,0,0.55)]">
        
        <!-- 一键喂5个：空心小圆圈 + 文字 -->
        <div onclick="toggleFeed5()" class="flex items-center gap-[8px] cursor-pointer text-white/90 hover:text-white select-none transition-colors">
          <div id="circle-check-5" class="w-[18px] h-[18px] rounded-full border-2 border-white/80 flex items-center justify-center transition-all">
            <div id="circle-check-inner" class="w-[9px] h-[9px] rounded-full bg-[#ff9800] opacity-0 transition-opacity"></div>
          </div>
          <span class="text-[17px] font-bold tracking-wide">一键喂5个</span>
        </div>

        <!-- 橙黄晶莹果冻质感按钮：【投喂胡萝卜】 (微调精巧紧凑尺寸 280×66 + 立体动态流光) -->
        <button id="btn-feed-carrot" onclick="doFeed()" class="btn-feed-jelly w-[280px] h-[66px] rounded-[33px] flex items-center justify-center text-white text-[25px] font-black tracking-wider cursor-pointer">
          <span>投喂胡萝卜</span>
        </button>

      </div>

    </div>

    `;
  }
})(window);
