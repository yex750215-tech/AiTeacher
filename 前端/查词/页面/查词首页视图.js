/**
 * 威学100 查词模块 — 查词首页视图模板 (前端/查词/页面/查词首页视图.js)
 * 极简聚焦：手动输入查词/翻译 + 语音输入 + 拍照查词/拍照翻译 + 查询历史
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;

  vp.insertAdjacentHTML('beforeend', `
  <!-- ==================== 视图 1：查词与翻译首页 ==================== -->
  <section id="view-home" class="dict-view active">
    <header class="dict-topbar">
      <button type="button" class="dict-back-btn" id="btn-home-back" title="返回首页">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
      </button>

      <button type="button" class="dict-topbar-action-btn" id="btn-home-history" title="查看查词历史">
        <span>查词历史</span>
      </button>
    </header>

    <div class="home-scroll-body">
      <div class="home-center-col">
        <div class="home-brand-wrap">
          <img class="home-brand-logo" src="资源/在线查词标题.png" alt="在线查词" draggable="false" />
        </div>

        <!-- 主输入大卡片 -->
        <div class="home-search-wrap">
          <div class="home-search-card">
            <div class="home-input-box-row">
              <textarea id="home-query-input" class="home-search-textarea" rows="1" placeholder="输入要查询的单词"></textarea>
              <div class="home-input-tools">
                <button type="button" class="input-clear-btn" id="btn-home-clear" title="清空输入">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
                <button type="button" class="circle-tool-btn" id="btn-home-camera" title="拍照查词 / 拍照翻译">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                    <circle cx="12" cy="13" r="4"></circle>
                  </svg>
                </button>
                <button type="button" class="circle-tool-btn" id="btn-home-voice" title="点击直接说话输入">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                    <line x1="12" y1="19" x2="12" y2="23"></line>
                    <line x1="8" y1="23" x2="16" y2="23"></line>
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <!-- 实时候选词联想 -->
          <div id="home-suggestions" class="home-suggestions"></div>
        </div>

        <!-- 快捷功能图标区（4 × 2 网格） -->
        <div class="home-features-grid" id="home-features-grid">
          <button type="button" class="home-feature-btn" data-home-feature="photo-translate" data-feature-label="拍照翻译">
            <span class="home-feature-icon">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="featCamGrad" x1="10" y1="14" x2="54" y2="54" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#60D4FF"/>
                    <stop offset="1" stop-color="#27A0FF"/>
                  </linearGradient>
                </defs>
                <path d="M22.5 13C23.4 11.4 25.1 10.5 26.9 10.5H37.1C38.9 10.5 40.6 11.4 41.5 13L43.8 17H50C54.4 17 58 20.6 58 25V46C58 50.4 54.4 54 50 54H14C9.6 54 6 50.4 6 46V25C6 20.6 9.6 17 14 17H20.2L22.5 13Z" fill="url(#featCamGrad)"/>
                <circle cx="32" cy="35.5" r="11.5" fill="#FFFFFF" fill-opacity="0.96"/>
                <circle cx="32" cy="35.5" r="6.8" fill="url(#featCamGrad)"/>
                <circle cx="46.5" cy="24.5" r="2.5" fill="#FFFFFF" fill-opacity="0.9"/>
              </svg>
            </span>
            <span class="home-feature-label">拍照翻译</span>
          </button>

          <button type="button" class="home-feature-btn" data-home-feature="doc-translate" data-feature-label="文档翻译">
            <span class="home-feature-icon">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="featDocBack" x1="8" y1="8" x2="42" y2="44" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#6688FF"/>
                    <stop offset="1" stop-color="#4358EE"/>
                  </linearGradient>
                  <linearGradient id="featDocFront" x1="22" y1="22" x2="56" y2="56" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#B9CCFF"/>
                    <stop offset="1" stop-color="#8FA9FF"/>
                  </linearGradient>
                </defs>
                <rect x="8" y="9" width="32" height="34" rx="8" fill="url(#featDocBack)"/>
                <path d="M24 14.5V17.8M15.5 18.8H32.5M28.2 18.8C27.2 23.5 24.4 27.6 19.6 30.8M19.8 21.8C22 25.4 25.4 28.4 30.2 30.6" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
                <rect x="24" y="22" width="32" height="33" rx="8" fill="url(#featDocFront)" stroke="#FFFFFF" stroke-opacity="0.65" stroke-width="1.2"/>
                <path d="M35.5 46L40.5 31L45.5 46M37 41.6H44" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </span>
            <span class="home-feature-label">文档翻译</span>
          </button>

          <button type="button" class="home-feature-btn" data-home-feature="vocab-book" data-feature-label="单词本">
            <span class="home-feature-icon">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="featBookGreen" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#4EE39E"/>
                    <stop offset="1" stop-color="#15BA70"/>
                  </linearGradient>
                </defs>
                <rect x="11" y="9" width="42" height="46" rx="10" fill="url(#featBookGreen)"/>
                <path d="M11 19C11 13.5 15.5 9 21 9H45C49.4 9 53 12.6 53 17V18.5H11V19Z" fill="#FFFFFF" fill-opacity="0.22"/>
                <path d="M20.5 42V27H29.8M20.5 34.4H28.2M20.5 42H30M34.2 42V31.5M34.2 34.8C35.2 32.5 37.1 31.3 39.4 31.3C42.2 31.3 43.8 33.1 43.8 36.2V42" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </span>
            <span class="home-feature-label">单词本</span>
          </button>

          <button type="button" class="home-feature-btn" data-home-feature="vocab-memorize" data-feature-label="背单词">
            <span class="home-feature-icon">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="featCardBack" x1="10" y1="10" x2="40" y2="52" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#B0CCFF"/>
                    <stop offset="1" stop-color="#8BB0FF"/>
                  </linearGradient>
                  <linearGradient id="featCardFront" x1="22" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#70A7FF"/>
                    <stop offset="1" stop-color="#4979F6"/>
                  </linearGradient>
                </defs>
                <rect x="11" y="13" width="31" height="40" rx="8" transform="rotate(-11 26.5 33)" fill="url(#featCardBack)"/>
                <rect x="21" y="12" width="32" height="42" rx="8" transform="rotate(6 37 33)" fill="url(#featCardFront)" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="1.2"/>
                <path d="M31.5 41.2L37.5 24.8L42.3 41.2M33.3 36.2H40.6" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </span>
            <span class="home-feature-label">背单词</span>
          </button>

          <button type="button" class="home-feature-btn" data-home-feature="listening" data-feature-label="听力练习">
            <span class="home-feature-icon">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="featListenGrad" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#5CE8BA"/>
                    <stop offset="1" stop-color="#19BE90"/>
                  </linearGradient>
                </defs>
                <path d="M14 36V31C14 20.5 22.1 12.5 32 12.5C41.9 12.5 50 20.5 50 31V36" stroke="url(#featListenGrad)" stroke-width="6.5" stroke-linecap="round"/>
                <rect x="9" y="31" width="12.5" height="20" rx="6.25" fill="url(#featListenGrad)"/>
                <rect x="42.5" y="31" width="12.5" height="20" rx="6.25" fill="url(#featListenGrad)"/>
                <rect x="12.5" y="35" width="3.5" height="12" rx="1.75" fill="#FFFFFF" fill-opacity="0.45"/>
                <rect x="48" y="35" width="3.5" height="12" rx="1.75" fill="#FFFFFF" fill-opacity="0.45"/>
              </svg>
            </span>
            <span class="home-feature-label">听力练习</span>
          </button>

          <button type="button" class="home-feature-btn" data-home-feature="reading" data-feature-label="阅读练习">
            <span class="home-feature-icon">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="featReadLeft" x1="8" y1="14" x2="32" y2="50" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#76C5FF"/>
                    <stop offset="1" stop-color="#338FFF"/>
                  </linearGradient>
                  <linearGradient id="featReadRight" x1="32" y1="14" x2="56" y2="50" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#A1D8FF"/>
                    <stop offset="1" stop-color="#56A9FF"/>
                  </linearGradient>
                </defs>
                <path d="M9 18.5C9 16 11.1 14 13.6 14.3C20.2 15.1 26.8 17.5 32 21V50.5C26.5 47.4 19.9 45.4 12.9 44.7C10.7 44.5 9 42.6 9 40.4V18.5Z" fill="url(#featReadLeft)"/>
                <path d="M55 18.5C55 16 52.9 14 50.4 14.3C43.8 15.1 37.2 17.5 32 21V50.5C37.5 47.4 44.1 45.4 51.1 44.7C53.3 44.5 55 42.6 55 40.4V18.5Z" fill="url(#featReadRight)"/>
                <rect x="31" y="21" width="2" height="29.5" fill="#FFFFFF" fill-opacity="0.55"/>
              </svg>
            </span>
            <span class="home-feature-label">阅读练习</span>
          </button>

          <button type="button" class="home-feature-btn" data-home-feature="speaking" data-feature-label="口语陪练">
            <span class="home-feature-icon">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="featSpeakGrad" x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#FFA45B"/>
                    <stop offset="1" stop-color="#FF683B"/>
                  </linearGradient>
                </defs>
                <path d="M32 10C18.7 10 8 19.6 8 31.5C8 43.4 18.7 53 32 53C36.6 53 40.9 51.8 44.6 49.8L53.6 52.8C55.1 53.3 56.5 51.9 56 50.4L53.4 42.3C55.1 39.1 56 35.4 56 31.5C56 19.6 45.3 10 32 10Z" fill="url(#featSpeakGrad)"/>
                <circle cx="25" cy="28" r="2.6" fill="#FFFFFF"/>
                <circle cx="39" cy="28" r="2.6" fill="#FFFFFF"/>
                <path d="M24.5 35.5C26.5 38.7 29.1 40.2 32 40.2C34.9 40.2 37.5 38.7 39.5 35.5" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/>
              </svg>
            </span>
            <span class="home-feature-label">口语陪练</span>
          </button>

          <button type="button" class="home-feature-btn" data-home-feature="daily-sentence" data-feature-label="壹句跟读">
            <span class="home-feature-icon">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="featDailyBody" x1="12" y1="14" x2="52" y2="56" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#4EE3AA"/>
                    <stop offset="1" stop-color="#1AB87B"/>
                  </linearGradient>
                </defs>
                <rect x="12" y="13" width="40" height="42" rx="10" fill="url(#featDailyBody)"/>
                <path d="M12 22C12 16.5 16.5 12 22 12H42C47.5 12 52 16.5 52 22V23H12V22Z" fill="#92F3CE"/>
                <path d="M28.5 32.5L32.8 29.8V45.5" stroke="#FFFFFF" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </span>
            <span class="home-feature-label">壹句跟读</span>
          </button>
        </div>
      </div>
    </div>
  </section>
  `);
})();
