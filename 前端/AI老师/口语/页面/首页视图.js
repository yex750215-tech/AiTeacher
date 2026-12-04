/**
 * AI 口语 - 首页入口视图（对齐平板首页 / AI老师 双栏透光玻璃 Bento 视觉规范）
 * 文件：前端/AI老师/口语/页面/首页视图.js
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<!-- ==================== 1. 首页 (#view-home · 对齐首页 / AI老师双栏 Bento 视觉体系) ==================== -->
<section id="view-home" class="spk-view active">
  <div class="home-header">
    <div class="home-header-left">
      <button type="button" class="btn-back-circle" id="btn-exit-module" title="返回AI老师" aria-label="返回AI老师">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>
      </button>
    </div>
    <div class="home-header-right"></div>
  </div>

  <div class="home-stage">
    <div class="home-bento-layout">

      <!-- 左侧旗舰主卡：1. 全真 DSE 模考（对齐首页 / AI老师 天青流光主卡） -->
      <div class="home-glass-shell home-shell-left">
        <div class="home-card home-hero-card card-mock" id="card-enter-mock" role="button" tabindex="0">
          <div class="home-hero-lattice" aria-hidden="true"></div>
          <div class="home-hero-glow" aria-hidden="true"></div>

          <span class="home-hero-glass-pill">0–7 评分</span>

          <!-- 右侧居中：蓝色系 桂冠 + 秒表 + 星章 核心图标 -->
          <svg class="home-hero-art" viewBox="0 0 320 300" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="hmWatchBody" x1="112" y1="84" x2="208" y2="196" gradientUnits="userSpaceOnUse">
                <stop stop-color="#69ACFF"/>
                <stop offset="0.5" stop-color="#3B82F6"/>
                <stop offset="1" stop-color="#2563EB"/>
              </linearGradient>
              <linearGradient id="hmLaurelGrad" x1="32" y1="60" x2="100" y2="210" gradientUnits="userSpaceOnUse">
                <stop stop-color="#60A5FA"/>
                <stop offset="1" stop-color="#2563EB"/>
              </linearGradient>
              <linearGradient id="hmStarSeal" x1="186" y1="154" x2="230" y2="198" gradientUnits="userSpaceOnUse">
                <stop stop-color="#38BDF8"/>
                <stop offset="0.5" stop-color="#3B82F6"/>
                <stop offset="1" stop-color="#1D4ED8"/>
              </linearGradient>
            </defs>

            <!-- 左侧月桂枝叶 -->
            <g opacity="0.9">
              <path d="M86 222C56 190 44 142 54 90" stroke="#3B82F6" stroke-width="2.6" stroke-linecap="round"/>
              <path d="M58 94C42 88 34 72 42 60C54 66 64 80 58 94Z" fill="url(#hmLaurelGrad)"/>
              <path d="M52 122C34 118 24 104 30 90C44 94 54 108 52 122Z" fill="url(#hmLaurelGrad)"/>
              <path d="M52 150C34 150 24 138 28 124C42 126 52 136 52 150Z" fill="url(#hmLaurelGrad)"/>
              <path d="M59 178C42 182 32 174 34 160C46 160 56 168 59 178Z" fill="url(#hmLaurelGrad)"/>
              <path d="M72 204C58 212 46 206 46 192C58 190 68 196 72 204Z" fill="url(#hmLaurelGrad)"/>
            </g>

            <!-- 右侧月桂枝叶 -->
            <g opacity="0.9">
              <path d="M234 222C264 190 276 142 266 90" stroke="#3B82F6" stroke-width="2.6" stroke-linecap="round"/>
              <path d="M262 94C278 88 286 72 278 60C266 66 256 80 262 94Z" fill="url(#hmLaurelGrad)"/>
              <path d="M268 122C286 118 296 104 290 90C276 94 266 108 268 122Z" fill="url(#hmLaurelGrad)"/>
              <path d="M268 150C286 150 296 138 292 124C278 126 268 136 268 150Z" fill="url(#hmLaurelGrad)"/>
              <path d="M261 178C278 182 288 174 286 160C274 160 264 168 261 178Z" fill="url(#hmLaurelGrad)"/>
              <path d="M248 204C262 212 274 206 274 192C262 190 252 196 248 204Z" fill="url(#hmLaurelGrad)"/>
            </g>

            <!-- 底部绶带交汇结 -->
            <path d="M134 228L160 216L186 228L178 240L160 232L142 240L134 228Z" fill="#2563EB" fill-opacity="0.86"/>
            <circle cx="160" cy="221" r="7" fill="#60A5FA" stroke="#FFFFFF" stroke-width="2"/>

            <!-- 居中柔白底盘与蓝色秒表 -->
            <circle cx="160" cy="136" r="84" fill="rgba(255,255,255,0.84)" stroke="#FFFFFF" stroke-width="2.5"/>
            <circle cx="160" cy="136" r="77" stroke="#60A5FA" stroke-opacity="0.25" stroke-width="1.2"/>
            <rect x="144" y="64" width="32" height="11" rx="5.5" fill="#60A5FA"/>
            <path d="M160 75V86" stroke="#3B82F6" stroke-width="6.5" stroke-linecap="round"/>
            <circle cx="160" cy="138" r="51" fill="url(#hmWatchBody)"/>
            <circle cx="160" cy="138" r="39" fill="#FFFFFF" fill-opacity="0.94" stroke="#DBEAFE" stroke-width="2"/>
            <!-- 刻度点 -->
            <circle cx="160" cy="106" r="2.4" fill="#60A5FA"/>
            <circle cx="192" cy="138" r="2.4" fill="#60A5FA"/>
            <circle cx="160" cy="170" r="2.4" fill="#60A5FA"/>
            <circle cx="128" cy="138" r="2.4" fill="#60A5FA"/>
            <!-- 指针 -->
            <path d="M160 114V138L177 148" stroke="#2563EB" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="160" cy="138" r="4.8" fill="#1D4ED8"/>

            <!-- 右下星章角标 -->
            <circle cx="208" cy="176" r="24" fill="url(#hmStarSeal)" stroke="#FFFFFF" stroke-width="3.2"/>
            <path d="M208 163.5L211.5 171.4L220 172.3L213.6 178L215.5 186.4L208 181.9L200.5 186.4L202.4 178L196 172.3L204.5 171.4L208 163.5Z" fill="#FFFFFF"/>
          </svg>

          <!-- 左侧居中排版区（完全对齐 AI老师主卡垂直节奏） -->
          <div class="home-hero-content">
            <div class="home-hero-badges">
              <span class="home-hero-kicker">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2L14.4 8.6L21 11L14.4 13.4L12 20L9.6 13.4L3 11L9.6 8.6L12 2Z"/></svg>
                全真考场
              </span>
            </div>

            <h1 class="home-hero-title">全真 DSE 模考</h1>
            <p class="home-hero-desc">10分备考 · 四人互动 · 1分短讲 0–7评分</p>

            <div class="home-hero-points">
              <span class="home-point-item"><i class="home-point-dot blue"></i>1:1 考场计时</span>
              <span class="home-point-sep"></span>
              <span class="home-point-item"><i class="home-point-dot cyan"></i>四人小组互动</span>
              <span class="home-point-sep"></span>
              <span class="home-point-item"><i class="home-point-dot indigo"></i>HKEAA 0–7评分</span>
            </div>

            <div class="home-hero-action">
              <span class="home-hero-cta">
                <span>开始全真模考</span>
                <span class="home-hero-cta-ico" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧双卡容器（对齐首页学习计划 / AI老师右侧透光玻璃壳） -->
      <div class="home-glass-shell home-shell-right">

        <!-- 2. DSE 话题练习（对齐首页王牌名师课 / AI老师作业批改暖白鎏金卡） -->
        <div class="home-card home-sub-card warm card-topic" id="card-enter-topics" role="button" tabindex="0">
          <!-- 右侧精致话筒与声波几何水印（对齐学情诊断雷达清晰度） -->
          <svg class="home-sub-watermark" viewBox="0 0 220 220" fill="none" aria-hidden="true">
            <defs>
              <radialGradient id="htWarmAura" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(116 110) rotate(90) scale(86)">
                <stop stop-color="#FDBA74" stop-opacity="0.22"/>
                <stop offset="1" stop-color="#FDBA74" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <circle cx="116" cy="110" r="86" fill="url(#htWarmAura)"/>
            <circle cx="116" cy="110" r="82" stroke="#F59E0B" stroke-opacity="0.28" stroke-width="1.3" stroke-dasharray="4 6"/>
            <circle cx="116" cy="110" r="60" stroke="#F59E0B" stroke-opacity="0.34" stroke-width="1.5"/>
            <circle cx="116" cy="110" r="38" fill="#FFF7EB" fill-opacity="0.72" stroke="#FDBA74" stroke-opacity="0.45" stroke-width="1.4"/>
            <rect x="107" y="87" width="18" height="29" rx="9" fill="#EA7B26" fill-opacity="0.65"/>
            <path d="M99 107C99 116.39 106.61 124 116 124C125.39 124 133 116.39 133 107" stroke="#EA7B26" stroke-opacity="0.68" stroke-width="3.2" stroke-linecap="round"/>
            <path d="M116 124V133M108 133H124" stroke="#EA7B26" stroke-opacity="0.68" stroke-width="3.2" stroke-linecap="round"/>
            <circle cx="176" cy="70" r="3.5" fill="#FFFFFF" stroke="#F59E0B" stroke-opacity="0.65" stroke-width="1.8"/>
            <circle cx="62" cy="152" r="3" fill="#FB923C" fill-opacity="0.55"/>
          </svg>

          <div class="home-sub-top">
            <div class="home-squircle warm-sq" aria-hidden="true">
              <svg width="44" height="44" viewBox="0 0 48 48" fill="none">
                <defs>
                  <linearGradient id="htMicMain" x1="15" y1="8" x2="33" y2="34" gradientUnits="userSpaceOnUse"><stop stop-color="#FFB85C"/><stop offset="1" stop-color="#FF7830"/></linearGradient>
                </defs>
                <circle cx="24" cy="24" r="17" fill="#FFD485" fill-opacity="0.35"/>
                <rect x="17.5" y="9" width="13" height="20" rx="6.5" fill="url(#htMicMain)"/>
                <rect x="21" y="14.5" width="6" height="2.4" rx="1.2" fill="#FFFFFF" fill-opacity="0.92"/>
                <rect x="21" y="19" width="6" height="2.4" rx="1.2" fill="#FFFFFF" fill-opacity="0.72"/>
                <path d="M12.5 23.5C12.5 29.85 17.65 35 24 35C30.35 35 35.5 29.85 35.5 23.5" stroke="#FF7830" stroke-width="3.4" stroke-linecap="round"/>
                <path d="M24 35V40M18.5 40H29.5" stroke="#FF7830" stroke-width="3.4" stroke-linecap="round"/>
              </svg>
            </div>
            <span class="home-sub-pill warm">Part A + Part B</span>
          </div>

          <div class="home-sub-bottom">
            <div class="home-sub-text">
              <h2 class="home-sub-title">DSE 话题练习</h2>
              <p class="home-sub-desc">Part A 小组讨论 · Part B 八大题型短讲</p>
            </div>
          </div>
        </div>

        <!-- 3. 每日随口练（对齐首页灵动球 + AI老师冰白柔蓝卡） -->
        <div class="home-card card-daily" id="card-enter-daily" role="button" tabindex="0">
          <!-- 右侧精致声波对话几何水印（对齐学情诊断雷达清晰度） -->
          <svg class="home-sub-watermark" viewBox="0 0 220 220" fill="none" aria-hidden="true">
            <defs>
              <radialGradient id="hmBlueAura" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(116 110) rotate(90) scale(86)">
                <stop stop-color="#93C5FD" stop-opacity="0.24"/>
                <stop offset="1" stop-color="#93C5FD" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <circle cx="116" cy="110" r="86" fill="url(#hmBlueAura)"/>
            <circle cx="116" cy="110" r="82" stroke="#60A5FA" stroke-opacity="0.28" stroke-width="1.3" stroke-dasharray="4 6"/>
            <circle cx="116" cy="110" r="58" stroke="#60A5FA" stroke-opacity="0.34" stroke-width="1.5"/>
            <circle cx="116" cy="110" r="38" fill="#F4F8FF" fill-opacity="0.72" stroke="#93C5FD" stroke-opacity="0.45" stroke-width="1.4"/>
            <rect x="92" y="99" width="7" height="22" rx="3.5" fill="#60A5FA" fill-opacity="0.58"/>
            <rect x="105" y="88" width="7" height="44" rx="3.5" fill="#3B7BFF" fill-opacity="0.62"/>
            <rect x="118" y="94" width="7" height="32" rx="3.5" fill="#3B7BFF" fill-opacity="0.52"/>
            <rect x="131" y="101" width="7" height="18" rx="3.5" fill="#60A5FA" fill-opacity="0.56"/>
            <circle cx="174" cy="74" r="3.5" fill="#FFFFFF" stroke="#3B82F6" stroke-opacity="0.65" stroke-width="1.8"/>
            <circle cx="64" cy="150" r="3" fill="#22C9E6" fill-opacity="0.62"/>
          </svg>

          <div class="home-sub-top">
            <!-- 首页同款 AI 灵动球图标 -->
            <div class="home-orb-badge" aria-hidden="true">
              <img class="home-orb-ring-img" src="../../公共/资源/灵动球白底外环.svg" alt="" />
              <img class="home-orb-grad-img" src="../../公共/资源/灵动球渐变光层.svg" alt="" />
              <span class="home-orb-eye left"></span>
              <span class="home-orb-eye right"></span>
            </div>
            <span class="home-sub-pill blue">自由对话</span>
          </div>

          <div class="home-sub-bottom">
            <div class="home-sub-text">
              <h2 class="home-sub-title">每日随口练</h2>
              <p class="home-sub-desc">AI伙伴 自由对话</p>
            </div>
          </div>
        </div>

      </div>

    </div>
  </div>
</section>
  `);
})();
