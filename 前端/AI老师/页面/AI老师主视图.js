/**
 * AI老师主页面视图模板 (前端/AI老师/页面/AI老师主视图.js)
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;
  vp.innerHTML = `
      <div class="bg-white relative size-full">

        <!-- 1. 与首页一致的纯净浅灰蓝背景 (#dfe5f2) -->
        <div class="absolute inset-0 pointer-events-none">
          <div class="absolute bg-[#dfe5f2] inset-0"></div>
        </div>

        <!-- 2. 顶部状态栏占位 & 主导航栏（与首页/数学对齐） -->
        <div class="absolute h-[48px] left-0 top-0 w-[2000px]"></div>
        <div class="absolute h-[96px] left-0 overflow-clip top-[48px] w-[2000px]">
          <div class="-translate-y-1/2 absolute flex items-center left-[100px] top-1/2">
            <div class="flex h-[96px] items-center pr-[28px] py-[20px] relative shrink-0 nav-tab-item" onclick="navigateToPage('../首页/index.html', 132)">
              <p class="font-['PingFang_SC:Regular'] leading-[44px] text-[#616366] text-[36px] whitespace-nowrap opacity-88">首页</p>
            </div>
            <div class="flex h-[96px] items-center justify-center px-[28px] py-[20px] relative shrink-0 nav-tab-item active">
              <p class="font-['PingFang_SC:Semibold'] font-semibold leading-[54px] text-[#2c2d2f] text-[42px] whitespace-nowrap">Ai老师</p>
            </div>
            <div class="flex h-[96px] items-center px-[28px] py-[20px] relative shrink-0 nav-tab-item" onclick="navigateToPage('../科目/数学/index.html', 417)">
              <p class="font-['PingFang_SC:Regular'] leading-[44px] text-[#616366] text-[36px] whitespace-nowrap opacity-88">数学</p>
            </div>
            <div class="flex h-[96px] items-center px-[28px] py-[20px] relative shrink-0 nav-tab-item" onclick="navigateToPage('../科目/语文/index.html', 543)">
              <p class="font-['PingFang_SC:Regular'] leading-[44px] text-[#616366] text-[36px] whitespace-nowrap opacity-88">语文</p>
            </div>
            <div class="flex h-[96px] items-center px-[28px] py-[20px] relative shrink-0 nav-tab-item" onclick="navigateToPage('../科目/英语/index.html', 671)">
              <p class="font-['PingFang_SC:Regular'] leading-[44px] text-[#616366] text-[36px] whitespace-nowrap opacity-88">英语</p>
            </div>
            <div class="flex h-[96px] items-center px-[28px] py-[20px] relative shrink-0 nav-tab-item" onclick="navigateToPage('../科目/经济/index.html', 799)">
              <p class="font-['PingFang_SC:Regular'] leading-[44px] text-[#616366] text-[36px] whitespace-nowrap opacity-88">经济</p>
            </div>
            <div class="flex h-[96px] items-center px-[28px] py-[20px] relative shrink-0 nav-tab-item" onclick="navigateToPage('../科目/地理/index.html', 927)">
              <p class="font-['PingFang_SC:Regular'] leading-[44px] text-[#616366] text-[36px] whitespace-nowrap opacity-88">地理</p>
            </div>
            <a href="../宠物/index.html" onclick="event.preventDefault(); navigateToPage('../宠物/index.html', 908);" class="flex h-[96px] items-center px-[28px] py-[20px] relative shrink-0 nav-tab-item transition-all hover:scale-105">
              <p class="leading-[44px] font-bold text-[#ea580c] text-[36px] whitespace-nowrap">萌兔学伴</p>
            </a>
          </div>
          <!-- 红色微笑下划线位于 Ai老师 下方 -->
          <div id="nav-indicator" class="absolute h-[6px] left-[272px] top-[82px] w-[28px]">
            <div class="absolute inset-[-66.67%_-14.29%]">
              <img alt="" class="block max-w-none size-full" src="../公共/资源/导航微笑下划线.svg" />
            </div>
          </div>
        </div>

        <!-- 3. 主内容区（左大右小双栏布局，1800x832 与首页黄金比例一致） -->
        <div class="absolute left-[100px] top-[164px] w-[1800px] h-[832px] flex gap-[28px]">

          <!-- 左侧大区（w: 1164px）：融合为单个旗舰模块（AI超级老师 + 作业批改 + 在线答疑） -->
          <div class="w-[1164px] h-[832px] rounded-[36px] bg-[rgba(255,255,255,0.42)] p-[22px] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] shrink-0">
            <div class="relative w-full h-full rounded-[26px] overflow-hidden flex flex-col justify-between" style="background-image: linear-gradient(128deg, #e2fdfb 0%, #c8e9ff 42%, #b0cefe 76%, #eef5ff 100%); box-shadow: inset 0 1px 0 rgba(255,255,255,0.8);">

              <!-- 首页同款纹理与柔光叠加 -->
              <img alt="" class="absolute right-0 top-0 h-[580px] w-auto opacity-85 pointer-events-none object-cover" src="../公共/资源/背景流光遮罩.svg" />
              <div class="absolute right-[90px] top-[-60px] w-[480px] h-[480px] rounded-full bg-white/30 blur-3xl pointer-events-none"></div>

              <!-- 老师人物立绘 + 单气泡引导（无缝融入统一卡片内部） -->
              <div class="absolute right-0 top-0 bottom-0 w-[560px] pointer-events-none">
                <img alt="AI超级老师" src="../公共/资源/AI超级老师立绘.png" class="absolute right-[92px] bottom-[198px] h-[484px] w-auto object-contain z-[5] drop-shadow-[0_14px_30px_rgba(62,98,162,0.2)]" />

                <div class="hero-bubble-2 absolute right-[28px] top-[256px] z-[8] px-[20px] py-[12px] rounded-[20px] rounded-bl-[6px] bg-white/92 backdrop-blur-md border border-white text-[#2c2d2f] text-[19px] font-medium shadow-[0_10px_26px_rgba(74,112,178,0.14)] whitespace-nowrap">
                  遇到难题？AI老师来帮你
                </div>

                <div class="absolute right-[28px] top-[28px] z-[8] px-[18px] py-[7px] rounded-full bg-white/80 border border-white text-[#4f72c9] text-[18px] font-medium">
                  全天候 1V1 在线
                </div>
              </div>

              <!-- 上半部分：AI超级老师核心信息与主按钮 -->
              <div class="relative z-10 flex-1 flex flex-col justify-start px-[40px] pt-[36px] pb-[28px] max-w-[630px]">
                <div>
                  <div class="flex items-center gap-[12px] mb-[18px]">
                    <span class="inline-flex items-center gap-[8px] px-[18px] py-[6px] rounded-full bg-gradient-to-r from-[#22c9e6] to-[#3b82f6] text-white text-[20px] font-semibold shadow-[0_6px_16px_rgba(59,130,246,0.22)]">
                      <svg class="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2L14.4 8.6L21 11L14.4 13.4L12 20L9.6 13.4L3 11L9.6 8.6L12 2Z"/>
                      </svg>
                      AI 智慧辅导
                    </span>
                    <span class="inline-flex items-center px-[12px] py-[4px] rounded-full bg-gradient-to-r from-[#ff8b2e] to-[#ff5e3a] text-white text-[15px] font-bold tracking-wider">NEW</span>
                  </div>

                  <h1 class="text-[54px] font-bold text-[#1d3458] leading-[66px] tracking-tight m-0">新一代 AI超级老师</h1>

                  <p class="mt-[14px] text-[23px] text-[#416188] leading-[34px] m-0">全学科即时答疑与个性化辅导，全天候专属私教</p>

                  <div class="mt-[22px] flex flex-wrap items-center gap-x-[16px] gap-y-[8px] text-[22px] text-[#325178]">
                    <span class="inline-flex items-center gap-[8px] font-medium">
                      <span class="w-[8px] h-[8px] rounded-full bg-[#3b82f6]"></span>答疑讲题
                    </span>
                    <span class="w-px h-[16px] bg-[#5074a2]/35"></span>
                    <span class="inline-flex items-center gap-[8px] font-medium">
                      <span class="w-[8px] h-[8px] rounded-full bg-[#22c9e6]"></span>口语私教
                    </span>
                    <span class="w-px h-[16px] bg-[#5074a2]/35"></span>
                    <span class="inline-flex items-center gap-[8px] font-medium">
                      <span class="w-[8px] h-[8px] rounded-full bg-[#6366f1]"></span>诊断规划
                    </span>
                    <span class="w-px h-[16px] bg-[#5074a2]/35"></span>
                    <span class="inline-flex items-center gap-[8px] font-medium">
                      <span class="w-[8px] h-[8px] rounded-full bg-[#f59e0b]"></span>写作指导
                    </span>
                  </div>
                </div>

                <!-- 主行动按钮组 -->
                <div class="mt-[36px] flex items-center gap-[16px]">
                  <button type="button" onclick="navigateToPage('./作业批改/index.html?view=1v1&from=ai-teacher')" class="cta-btn h-[68px] px-[36px] rounded-full bg-gradient-to-r from-[#ffaa2b] via-[#ff8b26] to-[#ff6d24] text-white text-[26px] font-semibold flex items-center gap-[12px] border border-white/45 shadow-[0_10px_24px_rgba(255,126,36,0.3)]">
                    <span>一对一辅导</span>
                    <span class="w-[32px] h-[32px] rounded-full bg-white/25 flex items-center justify-center">
                      <svg class="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="9 18 15 12 9 6"></polyline>
                      </svg>
                    </span>
                  </button>
                </div>
              </div>

              <!-- 下半部分：融合在同一模块内的 作业批改 + 在线答疑 快捷子入口 -->
              <div class="relative z-10 px-[28px] pb-[28px]">
                <div class="grid grid-cols-2 gap-[20px] h-[220px]">

                  <!-- 作业批改 -->
                  <div onclick="navigateToPage('./作业批改/index.html')" class="interactive-card rounded-[24px] px-[28px] py-[22px] flex flex-col justify-between border border-white bg-white/92 backdrop-blur-md shadow-[0_10px_28px_rgba(64,104,172,0.08)] relative overflow-hidden" style="background: linear-gradient(135deg, rgba(255,255,255,0.96) 0%, rgba(255,246,236,0.94) 60%, rgba(255,233,209,0.92) 100%);">
                    <div class="flex items-start justify-between">
                      <div class="w-[68px] h-[68px] rounded-[24px] bg-[#f7e2ce] flex items-center justify-center shadow-[0_6px_16px_rgba(255,148,72,0.16)]">
                        <svg class="w-[44px] h-[44px]" viewBox="0 0 48 48" fill="none">
                          <rect x="9" y="5" width="33" height="33" rx="9" transform="rotate(8 25 21)" fill="#FFCBA0"/>
                          <path d="M5 18C5 14.6863 7.68629 12 11 12H14.2C15.3 12 16.3 11.4 16.9 10.4L17.9 8.7C18.5 7.7 19.5 7.1 20.6 7.1H25.4C26.5 7.1 27.5 7.7 28.1 8.7L29.1 10.4C29.7 11.4 30.7 12 31.8 12H35C38.3137 12 41 14.6863 41 18V34C41 37.3137 38.3137 40 35 40H11C7.68629 40 5 37.3137 5 34V18Z" fill="url(#hwCamGrad)"/>
                          <circle cx="23" cy="26" r="8.5" fill="white" fill-opacity="0.86"/>
                          <circle cx="23" cy="26" r="4.2" fill="url(#hwLensGrad)"/>
                          <rect x="31.5" y="16" width="5" height="3.5" rx="1.75" fill="white" fill-opacity="0.78"/>
                          <defs>
                            <linearGradient id="hwCamGrad" x1="10" y1="10" x2="38" y2="39" gradientUnits="userSpaceOnUse">
                              <stop stop-color="#FFB85C"/>
                              <stop offset="1" stop-color="#FF7830"/>
                            </linearGradient>
                            <linearGradient id="hwLensGrad" x1="19" y1="22" x2="27" y2="30" gradientUnits="userSpaceOnUse">
                              <stop stop-color="#FF9C47"/>
                              <stop offset="1" stop-color="#FF6A24"/>
                            </linearGradient>
                          </defs>
                        </svg>
                      </div>
                      <span class="px-[14px] py-[5px] rounded-full bg-[#ff8a34]/15 text-[#d95d16] text-[16px] font-medium">秒级判题</span>
                    </div>
                    <div>
                      <h2 class="text-[32px] font-semibold text-[#2c2d2f] leading-[40px] m-0">作业批改</h2>
                      <p class="mt-[6px] text-[21px] text-[#837466] leading-[28px] m-0">拍题一键批改，红笔标错思路精讲</p>
                    </div>
                  </div>

                  <!-- 在线答疑 -->
                  <div onclick="navigateToPage('./作业批改/index.html?view=1v1&from=ai-teacher')" class="interactive-card rounded-[24px] px-[28px] py-[22px] flex flex-col justify-between border border-white bg-white/92 backdrop-blur-md shadow-[0_10px_28px_rgba(64,104,172,0.08)] relative overflow-hidden" style="background: linear-gradient(135deg, rgba(255,255,255,0.96) 0%, rgba(241,246,255,0.94) 60%, rgba(220,234,255,0.92) 100%);">
                    <div class="flex items-start justify-between">
                      <div class="w-[68px] h-[68px] rounded-[24px] bg-[#d4e4ff] flex items-center justify-center shadow-[0_6px_16px_rgba(73,120,255,0.16)]">
                        <svg class="w-[44px] h-[44px]" viewBox="0 0 48 48" fill="none">
                          <rect x="9" y="6" width="34" height="31" rx="9" transform="rotate(8 26 21)" fill="#B7C7F7"/>
                          <rect x="5" y="10" width="35" height="31" rx="9.5" fill="url(#vidCardGrad)"/>
                          <rect x="10" y="14.5" width="12" height="3.5" rx="1.75" fill="white" fill-opacity="0.48"/>
                          <path d="M19.2 19.6C19.2 18.2 20.7 17.3 21.9 18L30.5 23C31.7 23.7 31.7 25.5 30.5 26.2L21.9 31.2C20.7 31.9 19.2 31 19.2 29.6V19.6Z" fill="white" fill-opacity="0.9"/>
                          <defs>
                            <linearGradient id="vidCardGrad" x1="10" y1="11" x2="36" y2="39" gradientUnits="userSpaceOnUse">
                              <stop stop-color="#76B2FF"/>
                              <stop offset="1" stop-color="#4574FF"/>
                            </linearGradient>
                          </defs>
                        </svg>
                      </div>
                      <span class="px-[14px] py-[5px] rounded-full bg-[#e3edff] text-[#3b66df] text-[16px] font-medium">老师在线</span>
                    </div>
                    <div>
                      <h2 class="text-[32px] font-semibold text-[#2c2d2f] leading-[40px] m-0">在线答疑</h2>
                      <p class="mt-[6px] text-[21px] text-[#6d7b91] leading-[28px] m-0">老师在线答疑，板书演示逐题突破</p>
                    </div>
                  </div>

                </div>
              </div>

            </div>
          </div>

          <!-- 右侧小区（w: 608px）：Bento 错落网格（1 焦点主卡 + 2x2 统一冰透白工具方卡） -->
          <div class="w-[608px] h-[832px] rounded-[36px] bg-[rgba(255,255,255,0.42)] p-[22px] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] shrink-0">
            <div class="w-full h-full rounded-[26px] bg-white/95 p-[26px] flex flex-col">

              <!-- 顶部标题栏 -->
              <div class="flex items-center justify-between mb-[18px]">
                <h2 class="text-[32px] font-semibold text-[#2c2d2f] leading-[40px] m-0">AI 助学</h2>
              </div>

              <!-- Bento 网格主体 -->
              <div class="flex-1 flex flex-col gap-[16px]">

                <!-- 1. 顶部焦点主卡：学情诊断 -->
                <div id="diag-card" onclick="openDiagnosisModal()" class="interactive-card h-[214px] rounded-[24px] p-[22px] flex flex-col justify-between relative overflow-hidden border border-[#dce8ff]" style="background: linear-gradient(135deg, #f4f8ff 0%, #e5f0ff 100%);">
                  <!-- 右侧居中清晰版外圆内五角星雷达（不挤压左侧文案，视觉清晰度均衡） -->
                  <svg class="absolute right-[18px] top-1/2 -translate-y-1/2 w-[176px] h-[176px] pointer-events-none" viewBox="0 0 200 200" fill="none">
                    <!-- 中心柔光底晕 -->
                    <circle cx="100" cy="100" r="82" fill="url(#diagAuraGrad)"/>
                    <!-- 外层精微虚线环 + 三层同心圆 -->
                    <circle cx="100" cy="100" r="84" stroke="#8FB7F8" stroke-opacity="0.36" stroke-width="1" stroke-dasharray="3 5"/>
                    <circle cx="100" cy="100" r="76" stroke="#85B1F8" stroke-opacity="0.52" stroke-width="1.3"/>
                    <circle cx="100" cy="100" r="52" stroke="#96BDF9" stroke-opacity="0.44" stroke-width="1.1"/>
                    <circle cx="100" cy="100" r="28" stroke="#A3C6FA" stroke-opacity="0.4" stroke-width="1.1"/>
                    <!-- 五维径向轴线（每72°一条） -->
                    <path d="M100 100L100 24M100 100L172.28 76.51M100 100L144.67 161.49M100 100L55.33 161.49M100 100L27.72 76.51" stroke="#8FB7F8" stroke-opacity="0.46" stroke-width="1.1"/>
                    <!-- 内部五角星连接网线 -->
                    <polygon points="100,24 144.67,161.49 27.72,76.51 172.28,76.51 55.33,161.49" stroke="#7AA8F7" stroke-opacity="0.34" stroke-width="1.1" stroke-linejoin="round"/>
                    <!-- 轻扫雷达扇区 -->
                    <path d="M100 100L100 24A76 76 0 0 1 172.28 76.51Z" fill="url(#diagSweepGrad)" fill-opacity="0.24"/>
                    <!-- 五维能力数据多边形 -->
                    <polygon points="100,34.6 152.04,83.09 139.32,154.11 77.66,130.74 43.62,81.68" fill="url(#diagRadarGrad)" fill-opacity="0.26" stroke="#3F7BFF" stroke-opacity="0.76" stroke-width="2" stroke-linejoin="round"/>
                    <!-- 外圆轴端刻度点 -->
                    <circle cx="100" cy="24" r="2.2" fill="#7CA9F7" fill-opacity="0.7"/>
                    <circle cx="172.28" cy="76.51" r="2.2" fill="#7CA9F7" fill-opacity="0.7"/>
                    <circle cx="144.67" cy="161.49" r="2.2" fill="#7CA9F7" fill-opacity="0.7"/>
                    <circle cx="55.33" cy="161.49" r="2.2" fill="#7CA9F7" fill-opacity="0.7"/>
                    <circle cx="27.72" cy="76.51" r="2.2" fill="#7CA9F7" fill-opacity="0.7"/>
                    <!-- 数据顶点光点 -->
                    <circle cx="100" cy="34.6" r="3.2" fill="#FFFFFF" stroke="#3F7BFF" stroke-opacity="0.85" stroke-width="1.8"/>
                    <circle cx="152.04" cy="83.09" r="3" fill="#FFFFFF" stroke="#3F7BFF" stroke-opacity="0.85" stroke-width="1.8"/>
                    <circle cx="139.32" cy="154.11" r="3.4" fill="#22C9E6" fill-opacity="0.9"/>
                    <circle cx="77.66" cy="130.74" r="3" fill="#FFFFFF" stroke="#3F7BFF" stroke-opacity="0.85" stroke-width="1.8"/>
                    <circle cx="43.62" cy="81.68" r="3" fill="#FFFFFF" stroke="#3F7BFF" stroke-opacity="0.85" stroke-width="1.8"/>
                    <defs>
                      <radialGradient id="diagAuraGrad" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(100 100) rotate(90) scale(82)">
                        <stop stop-color="#93C5FD" stop-opacity="0.24"/>
                        <stop offset="1" stop-color="#93C5FD" stop-opacity="0"/>
                      </radialGradient>
                      <linearGradient id="diagSweepGrad" x1="100" y1="24" x2="170" y2="88" gradientUnits="userSpaceOnUse">
                        <stop stop-color="#38BDF8" stop-opacity="0.52"/>
                        <stop offset="1" stop-color="#4981FF" stop-opacity="0.06"/>
                      </linearGradient>
                      <linearGradient id="diagRadarGrad" x1="44" y1="35" x2="152" y2="154" gradientUnits="userSpaceOnUse">
                        <stop stop-color="#22C9E6"/>
                        <stop offset="1" stop-color="#4981FF"/>
                      </linearGradient>
                    </defs>
                  </svg>

                  <!-- 上部：图标居左（与下方四宫格图标完全一致） -->
                  <div class="relative z-10">
                    <div class="w-[60px] h-[60px] rounded-[20px] bg-[#dbeaff] flex items-center justify-center shadow-[0_6px_14px_rgba(73,129,255,0.14)] shrink-0">
                      <svg class="w-[40px] h-[40px]" viewBox="0 0 48 48" fill="none">
                        <rect x="9" y="5" width="32" height="35" rx="9" transform="rotate(7 25 22)" fill="#B5D3FF"/>
                        <rect x="6" y="7" width="32" height="35" rx="9" fill="url(#diagIconGrad)"/>
                        <rect x="12.5" y="25" width="5" height="10" rx="2.5" fill="white" fill-opacity="0.86"/>
                        <rect x="20" y="18" width="5" height="17" rx="2.5" fill="white" fill-opacity="0.92"/>
                        <rect x="27.5" y="21.5" width="5" height="13.5" rx="2.5" fill="white" fill-opacity="0.86"/>
                        <circle cx="33.5" cy="11.5" r="5" fill="url(#diagBadgeGrad)"/>
                        <defs>
                          <linearGradient id="diagIconGrad" x1="10" y1="8" x2="35" y2="40" gradientUnits="userSpaceOnUse">
                            <stop stop-color="#69ACFF"/>
                            <stop offset="1" stop-color="#3B7BFF"/>
                          </linearGradient>
                          <linearGradient id="diagBadgeGrad" x1="30" y1="8" x2="37" y2="15" gradientUnits="userSpaceOnUse">
                            <stop stop-color="#7AF3FF"/>
                            <stop offset="1" stop-color="#22C9E6"/>
                          </linearGradient>
                        </defs>
                      </svg>
                    </div>
                  </div>

                  <!-- 下部：标题 + 柔和「立即诊断」胶囊 + 副标题 -->
                  <div class="relative z-10 max-w-[315px]">
                    <div class="flex items-center gap-[10px]">
                      <h3 id="diag-title" class="text-[27px] font-semibold text-[#2c2d2f] leading-[34px] m-0">学情诊断</h3>
                      <span id="diag-pill" class="px-[13px] py-[4px] rounded-full bg-[#dce9ff] text-[#3563d8] text-[15px] font-medium whitespace-nowrap">立即诊断</span>
                    </div>
                    <p id="diag-desc" class="mt-[6px] text-[17px] text-[#68758a] leading-[22px] m-0 line-clamp-2">精准定位知识漏洞</p>
                  </div>
                </div>

                <!-- 2. 下方 2x2 Bento 四宫格：按个人中心所选考试体系与年级动态渲染 -->
                <div id="bento-4-grid" class="flex-1 grid grid-cols-2 grid-rows-2 gap-[16px]">

                  <!-- 1. 英文作文助手 -->
                  <div onclick="navigateToPage('./写作/index.html?subject=english')" class="interactive-card rounded-[24px] p-[22px] bg-[#f4f8ff] hover:bg-[#edf4ff] border border-[#e6efff] flex flex-col justify-between">
                    <div class="flex items-start justify-between">
                      <div class="w-[60px] h-[60px] rounded-[20px] bg-[#e3ecff] flex items-center justify-center shadow-[0_6px_14px_rgba(47,99,250,0.12)]">
                        <svg class="w-[40px] h-[40px]" viewBox="0 0 48 48" fill="none">
                          <rect x="12" y="6.5" width="27" height="33" rx="8" transform="rotate(7 25 23)" fill="#B6CEFF"/>
                          <rect x="7" y="8" width="28" height="33" rx="8.5" fill="url(#enEssayCardGrad)"/>
                          <text x="14.5" y="21.5" fill="white" fill-opacity="0.96" font-family="Georgia, 'Times New Roman', serif" font-size="12" font-weight="700">En</text>
                          <rect x="13" y="25.5" width="15" height="3.2" rx="1.6" fill="white" fill-opacity="0.82"/>
                          <rect x="13" y="31.5" width="10.5" height="3.2" rx="1.6" fill="white" fill-opacity="0.66"/>
                          <path d="M27.8 31.8L35.6 24C36.8 22.8 38.7 22.8 39.9 24C41.1 25.2 41.1 27.1 39.9 28.3L32.1 36.1C31.7 36.5 31.2 36.8 30.6 36.9L27.1 37.6C26.3 37.7 25.6 37 25.8 36.2L26.5 32.7C26.6 32.1 26.9 31.6 27.3 31.2L27.8 31.8Z" fill="url(#enEssayPenGrad)"/>
                          <defs>
                            <linearGradient id="enEssayCardGrad" x1="9" y1="8" x2="34" y2="39" gradientUnits="userSpaceOnUse">
                              <stop stop-color="#6093FF"/>
                              <stop offset="1" stop-color="#2E62FA"/>
                            </linearGradient>
                            <linearGradient id="enEssayPenGrad" x1="27" y1="24" x2="40" y2="37" gradientUnits="userSpaceOnUse">
                              <stop stop-color="#FFE082"/>
                              <stop offset="1" stop-color="#FF9F38"/>
                            </linearGradient>
                          </defs>
                        </svg>
                      </div>
                    </div>
                    <div>
                      <h3 class="text-[25px] font-semibold text-[#2c2d2f] leading-[32px] m-0">英文作文助手</h3>
                      <p class="mt-[6px] text-[18px] text-[#7c8799] leading-[24px] m-0 truncate">精批纠错与句式润色</p>
                    </div>
                  </div>

                  <!-- 2. 中文作文助手 -->
                  <div onclick="navigateToPage('./写作/index.html?subject=chinese')" class="interactive-card rounded-[24px] p-[22px] bg-[#f4f8ff] hover:bg-[#edf4ff] border border-[#e6efff] flex flex-col justify-between">
                    <div class="flex items-start justify-between">
                      <div class="w-[60px] h-[60px] rounded-[20px] bg-[#d3f5e2] flex items-center justify-center shadow-[0_6px_14px_rgba(22,163,74,0.12)]">
                        <svg class="w-[40px] h-[40px]" viewBox="0 0 48 48" fill="none">
                          <rect x="11" y="6" width="28" height="33" rx="8" transform="rotate(7 25 22)" fill="#9CE7BE"/>
                          <rect x="7" y="8" width="28" height="33" rx="8.5" fill="url(#cnEssayCardGrad)"/>
                          <rect x="12.5" y="13.5" width="7.5" height="7.5" rx="2" stroke="white" stroke-opacity="0.88" stroke-width="1.6"/>
                          <rect x="22.5" y="13.5" width="7.5" height="7.5" rx="2" stroke="white" stroke-opacity="0.65" stroke-width="1.6"/>
                          <rect x="12.5" y="25" width="16" height="3.4" rx="1.7" fill="white" fill-opacity="0.84"/>
                          <rect x="12.5" y="31.5" width="10.5" height="3.4" rx="1.7" fill="white" fill-opacity="0.66"/>
                          <path d="M27.6 32.2L35.4 24.4C36.6 23.2 38.5 23.2 39.7 24.4C40.9 25.6 40.9 27.5 39.7 28.7L31.9 36.5C31.5 36.9 31 37.2 30.4 37.3L26.9 38C26.1 38.1 25.4 37.4 25.6 36.6L26.3 33.1C26.4 32.5 26.7 32 27.1 31.6L27.6 32.2Z" fill="url(#cnEssayPenGrad)"/>
                          <defs>
                            <linearGradient id="cnEssayCardGrad" x1="10" y1="9" x2="34" y2="39" gradientUnits="userSpaceOnUse">
                              <stop stop-color="#3BE095"/>
                              <stop offset="1" stop-color="#0EBE76"/>
                            </linearGradient>
                            <linearGradient id="cnEssayPenGrad" x1="27" y1="25" x2="39" y2="37" gradientUnits="userSpaceOnUse">
                              <stop stop-color="#FFE082"/>
                              <stop offset="1" stop-color="#FFA938"/>
                            </linearGradient>
                          </defs>
                        </svg>
                      </div>
                    </div>
                    <div>
                      <h3 class="text-[25px] font-semibold text-[#2c2d2f] leading-[32px] m-0">中文作文助手</h3>
                      <p class="mt-[6px] text-[18px] text-[#7c8799] leading-[24px] m-0 truncate">立意解析与行文润色</p>
                    </div>
                  </div>

                  <!-- 3. 口语陪练 -->
                  <div onclick="navigateToPage('./口语/index.html')" class="interactive-card rounded-[24px] p-[22px] bg-[#f4f8ff] hover:bg-[#edf4ff] border border-[#e6efff] flex flex-col justify-between">
                    <div class="flex items-start justify-between">
                      <div class="w-[60px] h-[60px] rounded-[20px] bg-[#e9e3ff] flex items-center justify-center shadow-[0_6px_14px_rgba(124,92,255,0.12)]">
                        <svg class="w-[40px] h-[40px]" viewBox="0 0 48 48" fill="none">
                          <rect x="11" y="7" width="29" height="29" rx="9" transform="rotate(9 25 21)" fill="#CEBFFF"/>
                          <rect x="15.5" y="7.5" width="16" height="23" rx="8" fill="url(#spkMicGrad)"/>
                          <rect x="20" y="13.5" width="7" height="3" rx="1.5" fill="white" fill-opacity="0.86"/>
                          <rect x="20" y="19" width="7" height="3" rx="1.5" fill="white" fill-opacity="0.74"/>
                          <path d="M12.5 23C12.5 21.8954 13.3954 21 14.5 21C15.6046 21 16.5 21.8954 16.5 23C16.5 26.866 19.634 30 23.5 30C27.366 30 30.5 26.866 30.5 23C30.5 21.8954 31.3954 21 32.5 21C33.6046 21 34.5 21.8954 34.5 23C34.5 28.4424 30.5484 32.9631 25.35 33.8453V37.5H28.5C29.6046 37.5 30.5 38.3954 30.5 39.5C30.5 40.6046 29.6046 41.5 28.5 41.5H18.5C17.3954 41.5 16.5 40.6046 16.5 39.5C16.5 38.3954 17.3954 37.5 18.5 37.5H21.65V33.8453C16.4516 32.9631 12.5 28.4424 12.5 23Z" fill="url(#spkBaseGrad)"/>
                          <defs>
                            <linearGradient id="spkMicGrad" x1="17" y1="8" x2="31" y2="29" gradientUnits="userSpaceOnUse">
                              <stop stop-color="#A78BFA"/>
                              <stop offset="1" stop-color="#714FFF"/>
                            </linearGradient>
                            <linearGradient id="spkBaseGrad" x1="15" y1="22" x2="32" y2="41" gradientUnits="userSpaceOnUse">
                              <stop stop-color="#9B82FF"/>
                              <stop offset="1" stop-color="#6B46FF"/>
                            </linearGradient>
                          </defs>
                        </svg>
                      </div>
                    </div>
                    <div>
                      <h3 class="text-[25px] font-semibold text-[#2c2d2f] leading-[32px] m-0">口语陪练</h3>
                      <p class="mt-[6px] text-[18px] text-[#7c8799] leading-[24px] m-0 truncate">情景对话与口语评测</p>
                    </div>
                  </div>

                  <!-- 4. 更多功能 -->
                  <div onclick="openFeatureModal('more')" class="interactive-card rounded-[24px] p-[22px] bg-[#f4f8ff] hover:bg-[#edf4ff] border border-[#e6efff] flex flex-col justify-between">
                    <div class="flex items-start justify-between">
                      <div class="w-[60px] h-[60px] rounded-[20px] bg-[#ffe4cc] flex items-center justify-center shadow-[0_6px_14px_rgba(249,115,22,0.12)]">
                        <svg class="w-[40px] h-[40px]" viewBox="0 0 48 48" fill="none">
                          <rect x="8.5" y="8.5" width="13.5" height="13.5" rx="4.5" fill="url(#moreTileGrad1)"/>
                          <rect x="8.5" y="25.5" width="13.5" height="13.5" rx="4.5" fill="url(#moreTileGrad1)" fill-opacity="0.86"/>
                          <rect x="25.5" y="25.5" width="13.5" height="13.5" rx="4.5" fill="url(#moreTileGrad1)" fill-opacity="0.92"/>
                          <rect x="26.5" y="9" width="12.5" height="12.5" rx="4" transform="rotate(14 32.7 15.2)" fill="url(#moreAccentGrad)"/>
                          <path d="M32.6 11.8L33.7 14.3L36.2 15.4L33.7 16.5L32.6 19L31.5 16.5L29 15.4L31.5 14.3L32.6 11.8Z" fill="white" fill-opacity="0.92"/>
                          <defs>
                            <linearGradient id="moreTileGrad1" x1="8" y1="8" x2="39" y2="40" gradientUnits="userSpaceOnUse">
                              <stop stop-color="#FFB15E"/>
                              <stop offset="1" stop-color="#FF6F2E"/>
                            </linearGradient>
                            <linearGradient id="moreAccentGrad" x1="26" y1="9" x2="39" y2="21" gradientUnits="userSpaceOnUse">
                              <stop stop-color="#FFD470"/>
                              <stop offset="1" stop-color="#FF8F38"/>
                            </linearGradient>
                          </defs>
                        </svg>
                      </div>
                    </div>
                    <div>
                      <h3 class="text-[25px] font-semibold text-[#2c2d2f] leading-[32px] m-0">更多功能</h3>
                      <p class="mt-[6px] text-[18px] text-[#7c8799] leading-[24px] m-0 truncate">实用工具与学习归档</p>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          </div>

        </div>

        <!-- 4. 底部 Dock 快捷栏 + 左下角 AI 球（与首页/数学 1:1 一致，自动接入 ai-dialog.js） -->
        <div class="-translate-x-1/2 absolute contents left-1/2 top-[1048px]">
          <div class="-translate-x-1/2 absolute h-[80px] left-1/2 top-[1097px] w-[1150px]">
            <div class="absolute inset-[0_0.4%]">
              <img alt="" class="block max-w-none size-full" src="../公共/资源/公共装饰图标.svg">
            </div>
          </div>
          <div class="absolute contents left-[476px] top-[1048px]">
            <div class="absolute bg-[#cceef6] left-[480px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="navigateToPage('../查词/index.html')">
              <div class="absolute left-[14px] top-[14px] size-[52px]">
                <img alt="查词" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/查词图标.svg">
              </div>
            </div>
            <p class="-translate-x-1/2 absolute font-['PingFang_SC:Regular'] leading-[30px] left-[520px] text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap">查词</p>

            <div class="absolute bg-[#f2dcdd] left-[640px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="showToast('进入功能：试卷中心')">
              <div class="absolute h-[44.408px] left-[14px] top-[18px] w-[52.5px]">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/底部工具栏装饰.svg">
              </div>
            </div>
            <p class="-translate-x-1/2 absolute font-['PingFang_SC:Regular'] leading-[30px] left-[680px] text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap">试卷中心</p>

            <div class="absolute bg-[#f1dcce] left-[800px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="showToast('进入功能：王牌练习')">
              <div class="absolute bg-[#f3be96] h-[48px] left-[22px] rounded-[10px] top-[16px] w-[42px]"></div>
              <div class="absolute h-[48px] left-[17px] top-[16px] w-[42px]">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/王牌练习底板.svg">
              </div>
              <div class="absolute h-[30px] left-[26px] top-[25px] w-[24px]">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/王牌练习题卡图标.svg">
              </div>
            </div>
            <p class="-translate-x-1/2 absolute font-['PingFang_SC:Regular'] leading-[30px] left-[840px] text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap">王牌练习</p>

            <div class="absolute bg-[#c9dbff] left-[960px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="navigateToPage('../计算器/index.html')">
              <div class="absolute left-[14px] top-[14px] size-[52px]">
                <img alt="计算器" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/计算器图标.svg">
              </div>
            </div>
            <p class="-translate-x-1/2 absolute font-['PingFang_SC:Regular'] leading-[30px] left-[1000px] text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap">计算器</p>

            <div class="absolute bg-[#c1ecca] left-[1120px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="showToast('进入功能：背单词')">
              <div class="absolute h-[48.002px] left-[15px] top-[16px] w-[48px]">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/背单词书本图标.svg">
              </div>
            </div>
            <p class="-translate-x-1/2 absolute font-['PingFang_SC:Regular'] leading-[30px] left-[1160px] text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap">背单词</p>

            <div class="absolute bg-[#f0d1e9] left-[1280px] opacity-95 rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="showToast('进入功能：错题本')">
              <div class="absolute h-[48px] left-[17px] top-[16px] w-[47px]">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/错题本图标.svg">
              </div>
            </div>
            <p class="-translate-x-1/2 absolute font-['PingFang_SC:Regular'] leading-[30px] left-[1320px] text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap">错题本</p>

            <div class="absolute bg-[#c5ccf0] left-[1440px] opacity-95 rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="navigateToPage('../个人中心/index.html')">
              <div class="absolute left-[10px] size-[60px] top-[10px]">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/个人设置齿轮图标.svg">
              </div>
            </div>
            <p class="-translate-x-1/2 absolute font-['PingFang_SC:Regular'] leading-[28px] left-[1480px] text-[#2c2d2f] text-[20px] text-center top-[1140px] whitespace-nowrap">设置</p>
          </div>
        </div>

        <!-- 左下角 AI 球（供 ai-dialog.js 挂载增强） -->
        <div class="absolute contents left-[120px] top-[1048px]">
          <div class="absolute left-[120px] size-[120px] top-[1048px] dock-icon-btn" data-ai-orb="dock" onclick="window.TabletAIAssistant && window.TabletAIAssistant.enterFullscreen()">
            <div class="absolute inset-[-0.5%]">
              <img alt="" class="block max-w-none size-full" src="../公共/资源/灵动球白底外环.svg" />
            </div>
            <div class="absolute inset-0">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/灵动球渐变光层.svg" />
            </div>
            <div class="absolute bg-white h-[20px] left-[37px] rounded-[60px] top-[38px] w-[12px]"></div>
            <div class="absolute bg-white h-[20px] left-[71px] rounded-[60px] top-[38px] w-[12px]"></div>
          </div>
        </div>

      </div>
  `;
})();
