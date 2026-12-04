/**
 * 威学100 拍照翻译模块 — 独立弹窗3：段落对照 & 文字提取底部抽屉（1:1 复刻参考图 590 / 591）
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;

  vp.insertAdjacentHTML('beforeend', `
  <div id="pt-extract-drawer" class="pt-drawer-overlay" role="dialog" aria-modal="true" aria-label="段落对照与文字提取">
    <!-- 上半部分原图预览区（段落模式下带可点击蓝色段落框，参考图 590） -->
    <div class="pt-drawer-photo-zone" id="pt-drawer-photo-zone">
      <button type="button" class="pt-drawer-back-btn" id="btn-drawer-back" title="返回译文图">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="19" y1="12" x2="5" y2="12"></line>
          <polyline points="12 19 5 12 12 5"></polyline>
        </svg>
      </button>

      <div class="pt-drawer-photo-frame" id="pt-drawer-photo-frame">
        <img id="pt-drawer-photo-img" alt="原图段落对照" draggable="false" />
        <div class="pt-drawer-para-layer" id="pt-drawer-para-layer"></div>
      </div>
    </div>

    <!-- 下半部分白灰底抽屉面板（参考图 590 / 591） -->
    <div class="pt-drawer-sheet" id="pt-drawer-sheet">
      <button type="button" class="pt-drawer-handle-btn" id="btn-drawer-expand-toggle" title="点击展开或恢复高度">
        <span></span>
      </button>

      <!-- 全文 / 段落 切换胶囊行（参考图 591 左上角） -->
      <div class="pt-drawer-mode-bar" id="pt-drawer-mode-bar">
        <button type="button" class="pt-drawer-tab-pill active" data-drawer-tab="full">全文</button>
        <button type="button" class="pt-drawer-tab-pill" data-drawer-tab="paragraph">段落</button>
        <span class="pt-drawer-para-counter" id="pt-drawer-para-counter"></span>
      </div>

      <!-- 双卡片区：原文卡 + 译文卡 -->
      <div class="pt-drawer-cards-scroll" id="pt-drawer-cards-scroll">
        <!-- 原文卡片 -->
        <div class="pt-extract-card">
          <div class="pt-extract-card-label">原文</div>
          <div class="pt-extract-text orig" id="pt-drawer-orig-text"></div>
          <textarea class="pt-extract-editor" id="pt-drawer-orig-editor" style="display:none;" rows="4"></textarea>
          <div class="pt-extract-edit-bar" id="pt-drawer-edit-bar" style="display:none;">
            <button type="button" class="pt-edit-cancel-btn" id="btn-drawer-edit-cancel">取消</button>
            <button type="button" class="pt-edit-apply-btn" id="btn-drawer-edit-apply">保存并重新翻译</button>
          </div>
          <div class="pt-extract-card-actions">
            <button type="button" class="pt-speak-circle-btn" id="btn-drawer-speak-orig" title="朗读原文">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 10v4"></path>
                <path d="M9 8v8"></path>
                <path d="M13 6v12"></path>
                <path d="M17 9v6"></path>
              </svg>
            </button>
            <div class="pt-extract-right-actions">
              <button type="button" class="pt-icon-action-btn" id="btn-drawer-edit-orig" title="编辑原文并重新翻译">
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </button>
              <button type="button" class="pt-copy-pill-btn" id="btn-drawer-copy-orig">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                <span>复制</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 译文卡片 -->
        <div class="pt-extract-card">
          <div class="pt-extract-card-label">译文</div>
          <div class="pt-extract-text trans" id="pt-drawer-trans-text"></div>
          <div class="pt-extract-card-actions">
            <button type="button" class="pt-speak-circle-btn" id="btn-drawer-speak-trans" title="朗读译文">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 10v4"></path>
                <path d="M9 8v8"></path>
                <path d="M13 6v12"></path>
                <path d="M17 9v6"></path>
              </svg>
            </button>
            <div class="pt-extract-right-actions">
              <button type="button" class="pt-copy-pill-btn" id="btn-drawer-copy-trans">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                <span>复制</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 全部段落列表展开容器（点击“全部段落”时可切换总览） -->
        <div class="pt-all-paras-list" id="pt-all-paras-list" style="display:none;"></div>
      </div>

      <!-- 段落模式底部导航栏：上一段 / 全部段落 / 下一段（1:1 复刻参考图 590） -->
      <footer class="pt-drawer-para-footer" id="pt-drawer-para-footer">
        <button type="button" class="pt-para-nav-pill" id="btn-para-prev">上一段</button>
        <button type="button" class="pt-para-nav-pill center" id="btn-para-all">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <line x1="4" y1="6" x2="20" y2="6"></line>
            <line x1="4" y1="12" x2="20" y2="12"></line>
            <line x1="4" y1="18" x2="20" y2="18"></line>
          </svg>
          <span id="pt-para-all-label">全部段落</span>
        </button>
        <button type="button" class="pt-para-nav-pill" id="btn-para-next">下一段</button>
      </footer>
    </div>
  </div>
  `);
})();
