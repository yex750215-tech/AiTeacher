/**
 * 计算器主视图模板 (前端/计算器/页面/计算器主视图.js)
 * 采用参考图2纯净浅色平板计算器布局（#f3f5f8 浅底 + 纯白圆角键 + 7×6 科学主键盘 + CASIO fx-50FH II 功能轻排条），
 * 并支持左上返回、历史记录查看及右上科学/普通计算器切换。
 */
(function (global) {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;

  const BACKSPACE_SVG = `
    <svg width="34" height="24" viewBox="0 0 34 24" fill="none" aria-hidden="true">
      <path d="M11 3H29C30.6569 3 32 4.34315 32 6V18C32 19.6569 30.6569 21 29 21H11L3 12L11 3Z" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M17.5 8.8L23.9 15.2M23.9 8.8L17.5 15.2" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    </svg>
  `;

  const BASIC_KEYS = [
    { label: 'AC', act: 'clear', cls: 'is-blue', title: '全部清零 (Esc)' },
    { label: BACKSPACE_SVG, act: 'backspace', cls: 'is-blue', isSvg: true, title: '退格删除 (Backspace)' },
    { label: '%', act: 'percent', cls: 'is-num', title: '百分号 (%)' },
    { label: '÷', act: 'op_div', cls: 'is-blue', title: '除以 (/)' },
    { label: '7', act: 'digit_7', cls: 'is-num' },
    { label: '8', act: 'digit_8', cls: 'is-num' },
    { label: '9', act: 'digit_9', cls: 'is-num' },
    { label: '×', act: 'op_mul', cls: 'is-blue', title: '乘以 (*)' },
    { label: '4', act: 'digit_4', cls: 'is-num' },
    { label: '5', act: 'digit_5', cls: 'is-num' },
    { label: '6', act: 'digit_6', cls: 'is-num' },
    { label: '−', act: 'op_sub', cls: 'is-blue', title: '减去 (-)' },
    { label: '1', act: 'digit_1', cls: 'is-num' },
    { label: '2', act: 'digit_2', cls: 'is-num' },
    { label: '3', act: 'digit_3', cls: 'is-num' },
    { label: '+', act: 'op_add', cls: 'is-blue', title: '加上 (+)' },
    { label: '+/−', act: 'negate', cls: 'is-sci', title: '正负号切换' },
    { label: '0', act: 'digit_0', cls: 'is-num' },
    { label: '.', act: 'dot', cls: 'is-num', title: '小数点 (.)' },
    { label: '=', act: 'equals', cls: 'is-eq', title: '计算结果 (Enter)' }
  ];

  vp.innerHTML = `
    <div class="calc-shell" id="calc-shell">
      <!-- 顶部导航栏：左上返回 + 历史记录图标；右上纯文字模式切换胶囊 -->
      <header class="calc-header">
        <div class="calc-header-left">
          <button type="button" class="calc-exit-btn" id="btn-calc-back">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
            <span>退出计算器</span>
          </button>
          <button type="button" class="calc-history-icon-btn" id="btn-open-history" title="查看计算历史记录" aria-label="查看历史记录">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="9"></circle>
              <polyline points="12 7 12 12 15.5 14"></polyline>
            </svg>
          </button>
        </div>

        <div class="calc-mode-switch" id="calc-mode-switch" role="tablist" aria-label="计算器类型切换">
          <button type="button" class="calc-mode-btn active" id="btn-mode-sci" data-calc-view="sci" role="tab" aria-selected="true">
            <span>科学计算器</span>
          </button>
          <button type="button" class="calc-mode-btn" id="btn-mode-basic" data-calc-view="basic" role="tab" aria-selected="false">
            <span>普通计算器</span>
          </button>
        </div>
      </header>

      <!-- 主内容区 -->
      <main class="calc-main-grid">
        <section class="calc-left-stage">
          <!-- 科学计算器视图：图2纯净浅色风格 + CASIO fx-50FH II 全功能 -->
          <div class="calc-view-pane active" id="calc-view-sci">
            <!-- 上半区：无缝开放式显示区 -->
            <div class="sci-display-stage">
              <div class="sci-status-row">
                <div class="sci-status-left">
                  <button type="button" class="sci-status-chip is-mode" id="badge-fx-mode" title="点击打开 MODE 模式菜单">COMP</button>
                  <button type="button" class="sci-status-chip" id="badge-angle-mode" title="点击切换角度制 Deg / Rad / Gra">DEG</button>
                  <button type="button" class="sci-status-chip" id="badge-format-mode" title="点击切换显示格式 NORM / 3 s.f. / FIX / SCI">NORM</button>
                  <div class="sci-mod-badges" id="sci-mod-badges"></div>
                </div>

                <div class="sci-context-bar" id="sci-context-bar"></div>

                <div class="sci-replay-strip" aria-label="光标与历史导航">
                  <button type="button" class="sci-replay-btn" id="btn-replay-left" title="光标左移">◄</button>
                  <button type="button" class="sci-replay-btn" id="btn-replay-right" title="光标右移">►</button>
                  <button type="button" class="sci-replay-btn" id="btn-replay-up" title="向上翻阅历史 / 浏览菜单">▲</button>
                  <button type="button" class="sci-replay-btn" id="btn-replay-down" title="向下翻阅历史 / 浏览菜单">▼</button>
                </div>
              </div>

              <div class="sci-expr-line" id="fx50-lcd-expr">0</div>

              <div class="sci-res-row">
                <span class="sci-disp-flag" id="fx50-lcd-disp-flag"></span>
                <div class="sci-res-main" id="fx50-lcd-res">0.</div>
              </div>
            </div>

            <!-- CASIO fx-50FH II 专属功能轻排条 (14 键) -->
            <div class="fx50-fn-strip" id="fx50-fn-strip"></div>

            <!-- 图2 7列 × 6行 主键盘 -->
            <div class="sci-keypad-grid" id="sci-keypad-grid"></div>
          </div>

          <!-- 普通计算器视图：同款纯净浅色风格 -->
          <div class="calc-view-pane" id="calc-view-basic">
            <div class="basic-device" id="basic-device">
              <div class="basic-display">
                <div class="basic-sub-expr" id="basic-sub-expr"></div>
                <div class="basic-main-display" id="basic-main-display">0</div>
                <div class="basic-live-preview" id="basic-live-preview"></div>
              </div>
              <div class="basic-keypad" id="basic-keypad">
                ${BASIC_KEYS.map((k) => `
                  <button type="button" class="basic-key ${k.cls}" data-basic-act="${k.act}"${k.title ? ` title="${k.title}"` : ''}>${k.label}</button>
                `).join('')}
              </div>
            </div>
          </div>
        </section>
      </main>

      <!-- 轻量浅色历史记录浮层 -->
      <section class="calc-history-overlay" id="calc-history-overlay" aria-hidden="true">
        <div class="calc-history-header">
          <div class="calc-history-left">
            <button type="button" class="calc-exit-btn" id="btn-history-close">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
              <span>历史记录</span>
            </button>
          </div>
          <button type="button" class="calc-history-clear-btn" id="btn-history-clear">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6L18 20C18 21.1 17.1 22 16 22H8C6.9 22 6 21.1 6 20L5 6"></path>
              <path d="M10 11V17M14 11V17M9 6V4C9 3.45 9.45 3 10 3H14C14.55 3 15 3.45 15 4V6"></path>
            </svg>
            <span>清空记录</span>
          </button>
        </div>
        <div class="calc-history-body">
          <div class="calc-history-list" id="calc-history-list"></div>
        </div>
      </section>

      <!-- 隐藏弹窗挂载容器（仅用于 PRGM 程序编辑） -->
      <div class="calc-modal-mask" id="calc-modal-mask">
        <div class="calc-modal-dialog" id="calc-modal-dialog"></div>
      </div>
    </div>
  `;
})(window);
