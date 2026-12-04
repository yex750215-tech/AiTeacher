/**
 * 作业批改 - 1V1 老师讲解过渡页 (页面/一对一过渡页面.js)
 */
(function (global) {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
      <!-- ==================== 视图 4：1V1 老师讲解过渡页 (100% 全屏沉浸式荧光黑板) ==================== -->
      <section id="view-1v1-intro" class="hw-view">
        <div class="intro-board-inner">
          <svg class="intro-chalk-glow" viewBox="0 0 2000 1200" preserveAspectRatio="xMidYMid slice" fill="none">
            <defs>
              <filter id="chalkNeon" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="4.8" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="chalkWarmGlow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="3.8" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="chalkSoftGlow" x="-25%" y="-25%" width="150%" height="150%">
                <feGaussianBlur stdDeviation="3.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="beamBlur" x="-10%" y="-200%" width="120%" height="500%">
                <feGaussianBlur stdDeviation="16" />
              </filter>
              <pattern id="chalkMicroGrid" width="80" height="80" patternUnits="userSpaceOnUse">
                <circle cx="40" cy="40" r="0.9" fill="rgba(224, 242, 254, 0.14)" />
              </pattern>
              <linearGradient id="beamGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#38bdf8" stop-opacity="0" />
                <stop offset="18%" stop-color="#38bdf8" stop-opacity="0.72" />
                <stop offset="50%" stop-color="#e0f2fe" stop-opacity="1" />
                <stop offset="82%" stop-color="#38bdf8" stop-opacity="0.72" />
                <stop offset="100%" stop-color="#38bdf8" stop-opacity="0" />
              </linearGradient>
              <linearGradient id="waveFadeLeft" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#7dd3fc" stop-opacity="0.2" />
                <stop offset="45%" stop-color="#bae6fd" stop-opacity="0.78" />
                <stop offset="88%" stop-color="#bae6fd" stop-opacity="0.6" />
                <stop offset="100%" stop-color="#bae6fd" stop-opacity="0" />
              </linearGradient>
            </defs>

            <!-- 细腻微点阵黑板质感（去除多余电路、星弧与光束，保留通透留白） -->
            <rect width="2000" height="1200" fill="url(#chalkMicroGrid)" opacity="0.28" />

            <!-- ==================== 左侧黑板区：语文 + 数学 + 理化（居中留白，间距舒展） ==================== -->

            <!-- 1. [语文 Chinese] 左上：简雅竖排诗行与「文」篆印 -->
            <g class="intro-subject-group" filter="url(#chalkWarmGlow)">
              <line x1="210" y1="126" x2="210" y2="338" stroke="rgba(253, 230, 138, 0.42)" stroke-width="2.2" stroke-linecap="round" />
              <line x1="510" y1="126" x2="510" y2="338" stroke="rgba(253, 230, 138, 0.42)" stroke-width="2.2" stroke-linecap="round" />
              <g fill="#fef3c7" font-family="'KaiTi','Kaiti SC','STKaiti','PingFang SC',serif" font-size="38" text-anchor="middle">
                <text x="430" y="168">学</text>
                <text x="430" y="218">海</text>
                <text x="430" y="268">无</text>
                <text x="430" y="318">涯</text>

                <text x="348" y="194" fill="#fde68a">思</text>
                <text x="348" y="244" fill="#fde68a">则</text>
                <text x="348" y="294" fill="#fde68a">致</text>
                <text x="348" y="344" fill="#fde68a">远</text>
              </g>
              <rect x="248" y="274" width="42" height="42" rx="7" stroke="#fda4af" stroke-width="2" fill="rgba(253, 164, 175, 0.14)" />
              <text x="269" y="304" fill="#fecdd3" font-size="25" font-weight="700" text-anchor="middle" font-family="'KaiTi','STKaiti',serif">文</text>
            </g>

            <!-- 2. [数学 Math] 左中：简洁几何直角三角形 + 抛物线坐标与核心公式 -->
            <g class="intro-subject-group delay-1" filter="url(#chalkNeon)" stroke="#93c5fd" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="168,468 168,622 362,622" stroke-width="3" fill="rgba(96, 165, 250, 0.07)" />
              <polyline points="168,596 194,596 194,622" stroke-width="2" fill="none" />
              <text x="142" y="556" fill="#bae6fd" stroke="none" font-size="26" font-style="italic" font-family="Georgia, serif">a</text>
              <text x="260" y="652" fill="#bae6fd" stroke="none" font-size="26" font-style="italic" font-family="Georgia, serif">b</text>
              <text x="276" y="538" fill="#bae6fd" stroke="none" font-size="26" font-style="italic" font-family="Georgia, serif">c</text>
              <text x="168" y="698" fill="rgba(224, 242, 254, 0.9)" stroke="none" font-size="29" font-family="Georgia, serif">a<tspan baseline-shift="super" font-size="18">2</tspan> + b<tspan baseline-shift="super" font-size="18">2</tspan> = c<tspan baseline-shift="super" font-size="18">2</tspan></text>

              <!-- 精简函数坐标系 -->
              <g transform="translate(432 458)" stroke-width="2.4" fill="none">
                <line x1="76" y1="6" x2="76" y2="188" />
                <polyline points="68,20 76,6 84,20" />
                <line x1="6" y1="154" x2="178" y2="154" />
                <polyline points="164,146 178,154 164,162" />
                <path d="M 24,154 Q 96,12 156,136" stroke="#bae6fd" stroke-width="2.8" />
                <circle cx="92" cy="76" r="4" fill="#fde68a" stroke="none" />
                <text x="48" y="28" fill="#e0f2fe" stroke="none" font-size="24" font-style="italic" font-family="Georgia, serif">y</text>
              </g>
            </g>

            <!-- 3. [理化 Science] 左下：E=mc² + 简洁原子模型 + H₂O 分子 -->
            <g class="intro-subject-group delay-2" filter="url(#chalkNeon)" stroke="#7dd3fc" stroke-linecap="round" fill="none">
              <text x="168" y="886" fill="#e0f2fe" stroke="none" font-size="54" font-style="italic" font-family="Georgia, serif">E = mc<tspan baseline-shift="super" font-size="32">2</tspan></text>
              <g transform="translate(454 868)">
                <ellipse cx="0" cy="0" rx="50" ry="16" stroke-width="1.8" opacity="0.84" transform="rotate(-24)" />
                <ellipse cx="0" cy="0" rx="50" ry="16" stroke-width="1.8" opacity="0.78" transform="rotate(34)" />
                <ellipse cx="0" cy="0" rx="16" ry="48" stroke-width="1.6" stroke="#6ee7b7" opacity="0.68" />
                <circle cx="0" cy="0" r="5" fill="#e0f2fe" stroke="none" />
                <circle cx="40" cy="-14" r="3" fill="#fde68a" stroke="none" />
              </g>
              <text x="172" y="956" fill="rgba(167, 243, 208, 0.86)" stroke="none" font-size="26" font-family="Georgia, serif">2H<tspan baseline-shift="sub" font-size="18">2</tspan> + O<tspan baseline-shift="sub" font-size="18">2</tspan> → 2H<tspan baseline-shift="sub" font-size="18">2</tspan>O</text>
            </g>

            <!-- ==================== 右侧黑板区：英语 + 经济/生物 + 史地（清爽对称） ==================== -->

            <!-- 4. [英语 English] 右上：国际音标 + 英文格言与流畅弧线 -->
            <g class="intro-subject-group delay-1" filter="url(#chalkSoftGlow)">
              <text x="1635" y="198" fill="#ddd6fe" font-size="29" text-anchor="middle" font-family="'Segoe UI', 'PingFang SC', sans-serif">[ ˈɪŋɡlɪʃ ] · Tense</text>
              <text x="1635" y="266" fill="#f5f3ff" font-size="34" font-style="italic" text-anchor="middle" font-family="Georgia, serif">“Think · Speak · Shine”</text>
              <path d="M 1455,290 Q 1635,302 1815,286" stroke="#c4b5fd" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="0.82" />
            </g>

            <!-- 5. [经济与生物 Econ & Bio] 右中：简洁供需曲线 + 轻量 DNA 双螺旋 -->
            <g class="intro-subject-group delay-2" filter="url(#chalkWarmGlow)" stroke-linecap="round" fill="none">
              <!-- 经济供需曲线 -->
              <g transform="translate(1410 456)">
                <line x1="20" y1="10" x2="20" y2="174" stroke="#fde68a" stroke-width="2.4" />
                <polyline points="12,24 20,10 28,24" stroke="#fde68a" stroke-width="2.4" />
                <line x1="20" y1="174" x2="210" y2="174" stroke="#fde68a" stroke-width="2.4" />
                <polyline points="196,166 210,174 196,182" stroke="#fde68a" stroke-width="2.4" />
                <path d="M 44,36 Q 108,98 184,150" stroke="#fda4af" stroke-width="2.6" />
                <path d="M 46,152 Q 116,96 184,32" stroke="#6ee7b7" stroke-width="2.6" />
                <circle cx="114" cy="94" r="5" fill="#fef08a" stroke="none" />
                <text x="190" y="38" fill="#6ee7b7" stroke="none" font-size="20" font-style="italic" font-family="Georgia, serif">S</text>
                <text x="190" y="156" fill="#fda4af" stroke="none" font-size="20" font-style="italic" font-family="Georgia, serif">D</text>
                <text x="124" y="88" fill="#fef08a" stroke="none" font-size="20" font-style="italic" font-family="Georgia, serif">E</text>
              </g>

              <!-- 生物 DNA 双螺旋 -->
              <g transform="translate(1720 456)" stroke="#6ee7b7" filter="url(#chalkSoftGlow)">
                <path d="M 18,16 C 68,48 68,88 18,120 C -32,152 -32,192 18,224" stroke-width="2.6" opacity="0.9" />
                <path d="M 62,16 C 12,48 12,88 62,120 C 112,152 112,192 62,224" stroke="#a7f3d0" stroke-width="2.4" opacity="0.82" />
                <line x1="24" y1="42" x2="56" y2="42" stroke-width="1.8" opacity="0.72" />
                <line x1="20" y1="74" x2="60" y2="74" stroke-width="1.8" opacity="0.72" />
                <line x1="8" y1="158" x2="72" y2="158" stroke-width="1.8" opacity="0.72" />
                <line x1="12" y1="190" x2="68" y2="190" stroke-width="1.8" opacity="0.72" />
                <text x="40" y="256" fill="rgba(167, 243, 208, 0.88)" stroke="none" font-size="20" text-anchor="middle" font-family="'Segoe UI', Georgia, serif">DNA</text>
              </g>
            </g>

            <!-- 6. [史地人文 History & Geo] 右下：时间沙漏「以史为鉴」+ 23.5° 经纬地球仪 -->
            <g class="intro-subject-group delay-3" filter="url(#chalkWarmGlow)" fill="none" stroke-linecap="round" stroke-linejoin="round">
              <!-- 简约历史沙漏与题字 -->
              <g transform="translate(1476 862)" stroke="#fde68a">
                <line x1="-26" y1="-44" x2="26" y2="-44" stroke-width="2.4" />
                <line x1="-26" y1="44" x2="26" y2="44" stroke-width="2.4" />
                <path d="M -20,-44 Q -18,-10 0,0 Q 18,-10 20,-44" stroke-width="2" />
                <path d="M -20,44 Q -18,10 0,0 Q 18,10 20,44" stroke-width="2" />
                <path d="M -14,42 Q 0,26 14,42 Z" fill="rgba(253, 230, 138, 0.28)" stroke="none" />
                <text x="0" y="88" fill="#fef3c7" stroke="none" font-size="26" text-anchor="middle" font-family="'KaiTi','STKaiti',Georgia,serif" letter-spacing="2">以史为鉴</text>
              </g>

              <!-- 倾斜 23.5° 经纬地球仪 -->
              <g transform="translate(1748 866) rotate(-23.5)" stroke="rgba(186, 230, 253, 0.78)" stroke-width="2" filter="url(#chalkNeon)">
                <line x1="0" y1="-108" x2="0" y2="108" stroke="#7dd3fc" stroke-width="1.7" stroke-dasharray="5 4" />
                <circle cx="0" cy="0" r="88" fill="rgba(56, 189, 248, 0.05)" />
                <ellipse cx="0" cy="0" rx="88" ry="26" stroke="#6ee7b7" stroke-width="2" />
                <ellipse cx="0" cy="0" rx="34" ry="88" stroke-dasharray="5 4" />
                <circle cx="0" cy="-110" r="3.5" fill="#fde68a" stroke="none" />
              </g>
              <text x="1828" y="782" fill="#a7f3d0" font-size="20" font-family="Georgia, serif">23.5°</text>
            </g>
          </svg>

          <div class="intro-voice-halo"></div>
          <img class="intro-teacher-center" src="../../公共/资源/AI超级老师立绘.png" alt="AI老师" />
        </div>
      </section>

    `);
  }
})(window);
