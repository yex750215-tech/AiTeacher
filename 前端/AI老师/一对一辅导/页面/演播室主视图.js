/**
 * 新一代 AI 超级老师一对一辅导主视图 (前端/AI老师/一对一辅导/页面/演播室主视图.js)
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;
  vp.innerHTML = `
      <!-- 1. 原创威学智学演播室背景（冰蓝暖光 · 书架与绿植 · 阳光窗景 · 洁净讲台） -->
      <img class="studio-bg-img" src="资源/演播室背景.jpg" alt="威学新一代AI超级老师演播室" />
      <div class="studio-sun-glow"></div>

      <!-- 我方 AI 超级老师立绘（站立于弧形灯龛前方、讲台与玻璃弧带后方） -->
      <div class="studio-teacher-wrap">
        <img class="studio-teacher-img" src="../../公共/资源/AI超级老师立绘.png" alt="威学AI超级老师" />
      </div>
      <div class="studio-desk-front-lip" aria-hidden="true"></div>
      <div class="studio-desk-logo-wrap" aria-hidden="true">
        <img class="studio-desk-logo-img" src="资源/品牌标志.png" alt="威学一百 | 梦洋留学" />
      </div>

      <!-- 点击老师主体也可快捷发起对话 -->
      <button type="button" id="teacher-stage-hotspot" title="点击与 AI 超级老师对话" aria-label="点击与 AI 超级老师对话"></button>

      <!-- 2. 左上角返回按钮 -->
      <button type="button" id="btn-back" class="btn-studio-back" title="返回 AI老师" aria-label="返回 AI老师">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
      </button>

      <!-- 3. 顶部居中冰透双层标题头「新一代 AI超级老师」 -->
      <div class="studio-header-banner">
        <div class="studio-header-shell">
          <div class="studio-header-pill">
            <span class="studio-header-badge">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2L14.4 8.6L21 11L14.4 13.4L12 20L9.6 13.4L3 11L9.6 8.6L12 2Z" />
              </svg>
              AI 智慧辅导
            </span>
            <h1 class="studio-header-title">新一代 <span class="studio-title-ai">AI超级老师</span></h1>
          </div>
        </div>
      </div>

      <!-- 4. 弧形全息冰透蓝玻璃光幕（参考图2高通透立体质感） -->
      <div class="holo-ribbon-backdrop" aria-hidden="true"></div>
      <svg class="holo-ribbon-overlay" viewBox="0 0 2000 1200" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="ribbonDeskGlow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stop-color="#60a5fa" stop-opacity="0.34" />
            <stop offset="65%" stop-color="#93c5fd" stop-opacity="0.14" />
            <stop offset="100%" stop-color="#bfdbfe" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="ribbonSheen" x1="110" y1="740" x2="1890" y2="820" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22" />
            <stop offset="22%" stop-color="#60a5fa" stop-opacity="0.24" />
            <stop offset="50%" stop-color="#ffffff" stop-opacity="0.12" />
            <stop offset="78%" stop-color="#3b82f6" stop-opacity="0.22" />
            <stop offset="100%" stop-color="#e0f2fe" stop-opacity="0.32" />
          </linearGradient>
          <linearGradient id="ribbonRimStroke" x1="104" y1="680" x2="1894" y2="620" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.94" />
            <stop offset="28%" stop-color="#a5d8ff" stop-opacity="0.92" />
            <stop offset="52%" stop-color="#ffffff" stop-opacity="0.98" />
            <stop offset="80%" stop-color="#93c5fd" stop-opacity="0.92" />
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0.96" />
          </linearGradient>
          <linearGradient id="ribbonBottomStroke" x1="104" y1="1010" x2="1894" y2="908" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.72" />
            <stop offset="50%" stop-color="#ffffff" stop-opacity="0.92" />
            <stop offset="100%" stop-color="#bae6fd" stop-opacity="0.82" />
          </linearGradient>
          <filter id="rimGlow" x="-4%" y="-10%" width="108%" height="125%">
            <feGaussianBlur stdDeviation="4.5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="deskLogoIntegrate" color-interpolation-filters="sRGB">
            <feColorMatrix type="matrix" values="
              0.92  0.00  0.00  0  0.10
             -0.06  0.90  0.00  0  0.15
             -0.08  0.00  0.90  0  0.23
              0.00  0.00  0.00  1  0" />
          </filter>
        </defs>

        <!-- 桌面下方微弱蓝光晕 -->
        <ellipse cx="1000" cy="1076" rx="820" ry="72" fill="url(#ribbonDeskGlow)" />

        <!-- 主体弧形透亮光幕与外发光边 -->
        <path
          d="M 102 672 Q 1000 762 1898 672 Q 1916 670 1916 690 L 1916 1010 Q 1916 1028 1898 1030 Q 1000 1096 102 1030 Q 84 1028 84 1010 L 84 690 Q 84 670 102 672 Z"
          fill="url(#ribbonSheen)"
          stroke="url(#ribbonRimStroke)"
          stroke-width="3"
          filter="url(#rimGlow)"
        />
        <!-- 顶部内层二次冰蓝折光高光线 -->
        <path
          d="M 104 686 Q 1000 776 1896 686"
          stroke="rgba(255, 255, 255, 0.56)"
          stroke-width="1.4"
        />
        <!-- 底部内侧双层折射高光 -->
        <path
          d="M 106 1014 Q 1000 1080 1894 1014"
          stroke="url(#ribbonBottomStroke)"
          stroke-width="1.6"
        />

        <!-- 左侧精密结构装饰线与光点 -->
        <path d="M 102 678 L 102 1026 M 114 680 L 114 742" stroke="rgba(255, 255, 255, 0.48)" stroke-width="1.3" />
        <circle cx="108" cy="696" r="4.8" fill="#ffffff" fill-opacity="0.94" />

        <!-- 右侧全息电路折线与双珠光点 -->
        <path d="M 1898 678 L 1898 1026 M 1884 1022 L 1884 944" stroke="rgba(255, 255, 255, 0.48)" stroke-width="1.3" />
        <circle cx="1891" cy="968" r="5" fill="#ffffff" fill-opacity="0.95" />
        <circle cx="1891" cy="968" r="2.2" fill="#60a5fa" />
        <circle cx="1891" cy="990" r="5" fill="#e0f2fe" fill-opacity="0.92" />
        <circle cx="1891" cy="990" r="2.2" fill="#38bdf8" />
      </svg>

      <!-- 5. 四大核心模块卡片（图2 切角双层冰晶框 + 居中立体大图标 · 首页配色风格） -->
      <div class="holo-cards-stage">

        <!-- 模块 1：英文作业批改 -->
        <button type="button" class="home-card-slot card-en-hw" id="card-en-homework" data-target="english">
          <div class="holo-card-shell">
            <div class="home-card-inner">
              <div class="holo-icon-stage en">
                <svg width="106" height="106" viewBox="9 7 68 65" fill="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="enPadGrad" x1="16" y1="14" x2="60" y2="71" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#6FA2FF" />
                      <stop offset="1" stop-color="#2960F6" />
                    </linearGradient>
                    <linearGradient id="enPenBodyGrad" x1="48" y1="44" x2="73" y2="69" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#FFD466" />
                      <stop offset="1" stop-color="#FF8322" />
                    </linearGradient>
                    <linearGradient id="enPenGlassGrad" x1="56" y1="42" x2="72" y2="58" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#8DF3FF" />
                      <stop offset="1" stop-color="#30C5FF" />
                    </linearGradient>
                  </defs>
                  <rect x="20" y="10" width="46" height="58" rx="13" transform="rotate(7 43 39)" fill="#B5D1FF" fill-opacity="0.72" />
                  <rect x="13" y="13" width="48" height="60" rx="13.5" fill="url(#enPadGrad)" stroke="rgba(255,255,255,0.65)" stroke-width="1.5" />
                  <text x="23" y="38" fill="#ffffff" fill-opacity="0.96" font-family="Georgia, 'Times New Roman', serif" font-size="21" font-weight="700">En</text>
                  <rect x="23" y="45" width="27" height="5.2" rx="2.6" fill="#ffffff" fill-opacity="0.86" />
                  <rect x="23" y="54.5" width="18" height="5.2" rx="2.6" fill="#ffffff" fill-opacity="0.66" />
                  <path d="M49.5 58.2L63.8 43.9C65.9 41.8 69.3 41.8 71.4 43.9C73.5 46 73.5 49.4 71.4 51.5L57.1 65.8C56.3 66.6 55.3 67.1 54.2 67.3L47.7 68.5C46.3 68.7 45.1 67.5 45.3 66.1L46.5 59.6C46.7 58.5 47.2 57.5 48 56.7L49.5 58.2Z" fill="url(#enPenBodyGrad)" stroke="rgba(255,255,255,0.72)" stroke-width="1.4" />
                  <path d="M59.2 48.5L63.8 43.9C65.9 41.8 69.3 41.8 71.4 43.9C73.5 46 73.5 49.4 71.4 51.5L66.8 56.1L59.2 48.5Z" fill="url(#enPenGlassGrad)" fill-opacity="0.9" />
                </svg>
              </div>
              <h2 class="home-card-title">英文作业批改</h2>
              <p class="home-card-sub">精批纠错&nbsp;&nbsp;&nbsp;地道润色</p>
            </div>
          </div>
        </button>

        <!-- 模块 2：中文作业批改 -->
        <button type="button" class="home-card-slot card-zh-hw" id="card-zh-homework" data-target="chinese">
          <div class="holo-card-shell">
            <div class="home-card-inner">
              <div class="holo-icon-stage zh">
                <svg width="106" height="106" viewBox="9 7 68 65" fill="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="zhPadGrad" x1="16" y1="14" x2="60" y2="71" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#48E5A2" />
                      <stop offset="1" stop-color="#0AB56E" />
                    </linearGradient>
                    <linearGradient id="zhPenGrad" x1="48" y1="44" x2="73" y2="69" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#FFD466" />
                      <stop offset="1" stop-color="#FF8E24" />
                    </linearGradient>
                  </defs>
                  <rect x="20" y="10" width="46" height="58" rx="13" transform="rotate(7 43 39)" fill="#A4ECCB" fill-opacity="0.76" />
                  <rect x="13" y="13" width="48" height="60" rx="13.5" fill="url(#zhPadGrad)" stroke="rgba(255,255,255,0.68)" stroke-width="1.5" />
                  <!-- 双格田字格（含内部淡雅十字虚意格线） -->
                  <rect x="22" y="23" width="13.5" height="13.5" rx="3.2" stroke="#ffffff" stroke-opacity="0.92" stroke-width="2" />
                  <path d="M28.75 23.5V36M22.5 29.75H35" stroke="#ffffff" stroke-opacity="0.45" stroke-width="1.1" />
                  <rect x="39.5" y="23" width="13.5" height="13.5" rx="3.2" stroke="#ffffff" stroke-opacity="0.72" stroke-width="2" />
                  <path d="M46.25 23.5V36M40 29.75H52.5" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.1" />
                  <rect x="22" y="44.5" width="28" height="5.2" rx="2.6" fill="#ffffff" fill-opacity="0.88" />
                  <rect x="22" y="54.5" width="18" height="5.2" rx="2.6" fill="#ffffff" fill-opacity="0.68" />
                  <path d="M49.5 58.2L63.8 43.9C65.9 41.8 69.3 41.8 71.4 43.9C73.5 46 73.5 49.4 71.4 51.5L57.1 65.8C56.3 66.6 55.3 67.1 54.2 67.3L47.7 68.5C46.3 68.7 45.1 67.5 45.3 66.1L46.5 59.6C46.7 58.5 47.2 57.5 48 56.7L49.5 58.2Z" fill="url(#zhPenGrad)" stroke="rgba(255,255,255,0.72)" stroke-width="1.4" />
                </svg>
              </div>
              <h2 class="home-card-title">中文作业批改</h2>
              <p class="home-card-sub">错字订正&nbsp;&nbsp;&nbsp;立意精批</p>
            </div>
          </div>
        </button>

        <!-- 模块 3：AI学情诊断 -->
        <button type="button" class="home-card-slot card-diag" id="card-diagnosis" data-target="diagnosis">
          <div class="holo-card-shell">
            <div class="home-card-inner">
              <div class="holo-icon-stage diag">
                <svg width="108" height="108" viewBox="10 11 68 63" fill="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="diagFolderBack" x1="14" y1="16" x2="72" y2="66" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#FFA940" />
                      <stop offset="1" stop-color="#F76B15" />
                    </linearGradient>
                    <linearGradient id="diagFolderFront" x1="14" y1="28" x2="72" y2="72" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#FFC456" />
                      <stop offset="1" stop-color="#FF781F" />
                    </linearGradient>
                    <linearGradient id="diagTrendGrad" x1="34" y1="68" x2="75" y2="42" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#8EF7FF" />
                      <stop offset="1" stop-color="#1EB7FF" />
                    </linearGradient>
                  </defs>
                  <!-- 后层暖橙文件夹标签 -->
                  <path d="M14 25C14 19.4772 18.4772 15 24 15H34.2C36.6 15 38.9 16.05 40.5 17.85L43.2 21H64C69.5228 21 74 25.4772 74 31V60C74 65.5228 69.5228 70 64 70H24C18.4772 70 14 65.5228 14 60V25Z" fill="url(#diagFolderBack)" />
                  <!-- 夹层冰白诊断单 -->
                  <rect x="19" y="24" width="50" height="40" rx="8" fill="rgba(255,255,255,0.92)" />
                  <!-- 前层磨砂暖橙半透盖板 + 三柱学情图 -->
                  <rect x="14" y="29" width="60" height="41" rx="11" fill="url(#diagFolderFront)" fill-opacity="0.9" stroke="rgba(255,255,255,0.68)" stroke-width="1.5" />
                  <rect x="26" y="45" width="7" height="14" rx="3.5" fill="#ffffff" fill-opacity="0.72" />
                  <rect x="39" y="38" width="7" height="21" rx="3.5" fill="#ffffff" fill-opacity="0.92" />
                  <rect x="52" y="42" width="7" height="17" rx="3.5" fill="#ffffff" fill-opacity="0.78" />
                  <!-- 冰青上扬能力趋势箭头 -->
                  <path d="M35 66L46.5 55L54.5 60.5L70.5 44.5" stroke="url(#diagTrendGrad)" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" />
                  <path d="M60.5 43.5L72.5 42.5L71.5 54.5Z" fill="#2AD0FF" stroke="#E0FCFF" stroke-width="1.2" stroke-linejoin="round" />
                </svg>
              </div>
              <h2 class="home-card-title">AI学情诊断</h2>
              <p class="home-card-sub">查缺补漏&nbsp;&nbsp;&nbsp;精准定位</p>
            </div>
          </div>
        </button>

        <!-- 模块 4：口语陪练 -->
        <button type="button" class="home-card-slot card-speaking" id="card-speaking" data-target="speaking">
          <div class="holo-card-shell">
            <div class="home-card-inner">
              <div class="holo-icon-stage spk">
                <svg width="106" height="106" viewBox="8 11 71 64" fill="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="spkBubbleBlue" x1="12" y1="15" x2="56" y2="54" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#6BB8FF" />
                      <stop offset="1" stop-color="#356CFF" />
                    </linearGradient>
                    <linearGradient id="spkBubbleMint" x1="34" y1="34" x2="76" y2="69" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#4AEAA6" />
                      <stop offset="1" stop-color="#0EBE76" />
                    </linearGradient>
                  </defs>
                  <!-- 后层亮天蓝对话气泡 -->
                  <path d="M22 15H50C56.0751 15 61 19.9249 61 26V42C61 48.0751 56.0751 53 50 53H24.5L14.5 60.5C13.1 61.5 11 60.5 11 58.7V26C11 19.9249 15.9249 15 22 15Z" fill="url(#spkBubbleBlue)" stroke="rgba(255,255,255,0.68)" stroke-width="1.5" />
                  <rect x="21" y="27" width="23" height="4.8" rx="2.4" fill="#ffffff" fill-opacity="0.92" />
                  <rect x="21" y="36.5" width="15" height="4.8" rx="2.4" fill="#ffffff" fill-opacity="0.72" />
                  <!-- 前层翡翠绿双语回复气泡 -->
                  <path d="M44 34H66C71.5228 34 76 38.4772 76 44V69.2C76 70.9 74.1 71.9 72.7 70.9L64.5 65H44C38.4772 65 34 60.5228 34 55V44C34 38.4772 38.4772 34 44 34Z" fill="url(#spkBubbleMint)" fill-opacity="0.95" stroke="rgba(255,255,255,0.78)" stroke-width="1.5" />
                  <circle cx="46" cy="49.5" r="3.4" fill="#FFF7CC" />
                  <circle cx="55" cy="49.5" r="3.4" fill="#FFF7CC" />
                  <circle cx="64" cy="49.5" r="3.4" fill="#FFF7CC" />
                </svg>
              </div>
              <h2 class="home-card-title">口语陪练</h2>
              <p class="home-card-sub">情景对话&nbsp;&nbsp;&nbsp;发音评测</p>
            </div>
          </div>
        </button>

      </div>

      <div id="studio-toast"></div>
  `;
})();
