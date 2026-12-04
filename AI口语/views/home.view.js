(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<!-- ==================== 1. 首页 (#view-home · 保持原三卡居中布局，图标与风格对齐首页) ==================== -->
<section id="view-home" class="spk-view active">
  <div class="home-header">
    <div class="home-header-left">
      <button type="button" class="btn-back-circle" id="btn-exit-module" title="返回AI老师" aria-label="返回AI老师">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>
      </button>
    </div>

    <div class="home-header-right"></div>
  </div>

  <div class="home-center-hero">
    <div class="home-center-kicker">HKDSE</div>
    <div class="home-center-subtitle">Speaking Coach</div>
  </div>

  <div class="home-cards-grid">
    <!-- 1. DSE 话题练习 -->
    <div class="home-card card-topic" id="card-enter-topics">
      <div class="home-card-inner">
        <svg class="home-card-bg" viewBox="0 0 534 480" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="hcCardTopicBg" x1="0" y1="0" x2="534" y2="480" gradientUnits="userSpaceOnUse">
              <stop offset="0" stop-color="#FFFFFF"/>
              <stop offset="0.48" stop-color="#F1F6FF"/>
              <stop offset="1" stop-color="#E5F0FF"/>
            </linearGradient>
          </defs>
          <path d="M0 26C0 11.641 11.641 0 26 0H508C522.359 0 534 11.641 534 26V392C534 405.255 523.255 416 510 416H494C480.745 416 470 426.745 470 440V454C470 468.359 458.359 480 444 480H26C11.641 480 0 468.359 0 454V26Z" fill="url(#hcCardTopicBg)"/>
        </svg>
        <div class="home-icon-pedestal">
          <svg width="114" height="114" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="hcMicGrad" x1="16" y1="8" x2="31" y2="29" gradientUnits="userSpaceOnUse"><stop stop-color="#76B2FF"/><stop offset="1" stop-color="#2E62FA"/></linearGradient>
              <linearGradient id="hcMicStand" x1="14" y1="22" x2="33" y2="41" gradientUnits="userSpaceOnUse"><stop stop-color="#6093FF"/><stop offset="1" stop-color="#4564FF"/></linearGradient>
            </defs>
            <rect x="11" y="7" width="29" height="29" rx="9" transform="rotate(9 25 21)" fill="#B6CEFF"/>
            <rect x="15.5" y="7.5" width="16" height="23" rx="8" fill="url(#hcMicGrad)"/>
            <rect x="20" y="13.5" width="7" height="3" rx="1.5" fill="white" fill-opacity="0.9"/>
            <rect x="20" y="19" width="7" height="3" rx="1.5" fill="white" fill-opacity="0.72"/>
            <path d="M12.5 23C12.5 21.8954 13.3954 21 14.5 21C15.6046 21 16.5 21.8954 16.5 23C16.5 26.866 19.634 30 23.5 30C27.366 30 30.5 26.866 30.5 23C30.5 21.8954 31.3954 21 32.5 21C33.6046 21 34.5 21.8954 34.5 23C34.5 28.4424 30.5484 32.9631 25.35 33.8453V37.5H28.5C29.6046 37.5 30.5 38.3954 30.5 39.5C30.5 40.6046 29.6046 41.5 28.5 41.5H18.5C17.3954 41.5 16.5 40.6046 16.5 39.5C16.5 38.3954 17.3954 37.5 18.5 37.5H21.65V33.8453C16.4516 32.9631 12.5 28.4424 12.5 23Z" fill="url(#hcMicStand)"/>
          </svg>
        </div>
        <div class="home-card-bottom">
          <div class="home-card-title">DSE 话题练习</div>
          <div class="home-card-desc">Part A 小组讨论 · Part B 八大题型短讲</div>
        </div>
        <span class="home-card-arrow" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 42 42" fill="none"><path d="M13 21.5H29M22.2 27.5L29 21.5L22.2 14.5" stroke="#2C2D2F" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
      </div>
    </div>

    <!-- 2. 全真 DSE 模考 -->
    <div class="home-card card-mock" id="card-enter-mock">
      <div class="home-card-inner">
        <svg class="home-card-bg" viewBox="0 0 534 480" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="hcCardMockBg" x1="0" y1="0" x2="534" y2="480" gradientUnits="userSpaceOnUse">
              <stop offset="0" stop-color="#FFFFFF"/>
              <stop offset="0.48" stop-color="#FFFBF1"/>
              <stop offset="1" stop-color="#FFF3D9"/>
            </linearGradient>
          </defs>
          <path d="M0 26C0 11.641 11.641 0 26 0H508C522.359 0 534 11.641 534 26V392C534 405.255 523.255 416 510 416H494C480.745 416 470 426.745 470 440V454C470 468.359 458.359 480 444 480H26C11.641 480 0 468.359 0 454V26Z" fill="url(#hcCardMockBg)"/>
        </svg>
        <div class="home-icon-pedestal">
          <svg width="114" height="114" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="hcMockGrad" x1="8" y1="8" x2="34" y2="39" gradientUnits="userSpaceOnUse"><stop stop-color="#FFB85C"/><stop offset="1" stop-color="#FF7830"/></linearGradient>
              <linearGradient id="hcMockStarBadge" x1="25" y1="24" x2="41" y2="41" gradientUnits="userSpaceOnUse"><stop stop-color="#FFD471"/><stop offset="1" stop-color="#F59E0B"/></linearGradient>
            </defs>
            <rect x="12" y="6" width="27" height="33" rx="8.5" transform="rotate(8 25 22)" fill="#FFD485"/>
            <rect x="7" y="8" width="28" height="33" rx="8.5" fill="url(#hcMockGrad)"/>
            <rect x="12.5" y="15" width="16.5" height="3.5" rx="1.75" fill="white" fill-opacity="0.92"/>
            <rect x="12.5" y="21.5" width="13.5" height="3.5" rx="1.75" fill="white" fill-opacity="0.78"/>
            <rect x="12.5" y="28" width="9.5" height="3.5" rx="1.75" fill="white" fill-opacity="0.66"/>
            <circle cx="33.5" cy="32.5" r="8.5" fill="url(#hcMockStarBadge)" stroke="#FFF6E1" stroke-width="2.2"/>
            <path d="M33.5 28L34.7 30.8L37.8 31.1L35.4 33.1L36.1 36.1L33.5 34.5L30.9 36.1L31.6 33.1L29.2 31.1L32.3 30.8L33.5 28Z" fill="white"/>
          </svg>
        </div>
        <div class="home-card-bottom">
          <div class="home-card-title">全真 DSE 模考</div>
          <div class="home-card-desc">10分备考 · 四人互动 · 1分短讲 0–7评分</div>
        </div>
        <span class="home-card-arrow" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 42 42" fill="none"><path d="M13 21.5H29M22.2 27.5L29 21.5L22.2 14.5" stroke="#2C2D2F" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
      </div>
    </div>

    <!-- 3. 每日随口练 -->
    <div class="home-card card-daily" id="card-enter-daily">
      <div class="home-card-inner">
        <svg class="home-card-bg" viewBox="0 0 534 480" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="hcCardDailyBg" x1="0" y1="0" x2="534" y2="480" gradientUnits="userSpaceOnUse">
              <stop offset="0" stop-color="#FFFFFF"/>
              <stop offset="0.48" stop-color="#F0FCF6"/>
              <stop offset="1" stop-color="#E1F8EC"/>
            </linearGradient>
          </defs>
          <path d="M0 26C0 11.641 11.641 0 26 0H508C522.359 0 534 11.641 534 26V392C534 405.255 523.255 416 510 416H494C480.745 416 470 426.745 470 440V454C470 468.359 458.359 480 444 480H26C11.641 480 0 468.359 0 454V26Z" fill="url(#hcCardDailyBg)"/>
        </svg>
        <div class="home-icon-pedestal">
          <svg width="114" height="114" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="hcDailyMain" x1="8" y1="9" x2="34" y2="33" gradientUnits="userSpaceOnUse"><stop stop-color="#3BE095"/><stop offset="1" stop-color="#0EBE76"/></linearGradient>
              <linearGradient id="hcDailySub" x1="20" y1="22" x2="41" y2="39" gradientUnits="userSpaceOnUse"><stop stop-color="#5EEAD4"/><stop offset="1" stop-color="#06B6D4"/></linearGradient>
            </defs>
            <rect x="9" y="6" width="27" height="23" rx="8.5" transform="rotate(-7 22 17)" fill="#9CE7BE"/>
            <rect x="6" y="10" width="28" height="21" rx="8.5" fill="url(#hcDailyMain)"/>
            <circle cx="14.5" cy="20.5" r="2" fill="white" fill-opacity="0.92"/>
            <circle cx="20" cy="20.5" r="2" fill="white" fill-opacity="0.92"/>
            <circle cx="25.5" cy="20.5" r="2" fill="white" fill-opacity="0.92"/>
            <rect x="18" y="23" width="24" height="17" rx="7" fill="url(#hcDailySub)" stroke="#EAFBF3" stroke-width="2"/>
            <rect x="23" y="29" width="12" height="2.6" rx="1.3" fill="white" fill-opacity="0.92"/>
            <rect x="23" y="33.5" width="8" height="2.6" rx="1.3" fill="white" fill-opacity="0.72"/>
            <path d="M38 11L39 13.6L41.6 14.6L39 15.6L38 18.2L37 15.6L34.4 14.6L37 13.6L38 11Z" fill="#10B981"/>
          </svg>
        </div>
        <div class="home-card-bottom">
          <div class="home-card-title">每日随口练</div>
          <div class="home-card-desc">AI伙伴 自由对话与同传</div>
        </div>
        <span class="home-card-arrow" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 42 42" fill="none"><path d="M13 21.5H29M22.2 27.5L29 21.5L22.2 14.5" stroke="#2C2D2F" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
      </div>
    </div>
  </div>
</section>
  `);
})();
