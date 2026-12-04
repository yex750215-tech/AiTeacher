/**
 * 计算器主控制器 (前端/计算器/脚本/计算器主控.js)
 * 职责：
 * 1. 图2纯净浅色 7×6 科学主键盘 + CASIO fx-50FH II 14 键功能轻排条 + 开放式显示区
 * 2. 完整内聚于主显示区的 fx-50FH II 全功能：
 *    - COMP / CMPLX / BASE-N (DEC/HEX/BIN/OCT + A–F) / SD / REG / MODE 4页菜单
 *    - FML 01–23 内置公式向导、CONST 01–40 科学常数、Prog P1–P4 程序运行与 PRGM 编辑
 *    - Inv (SHIFT) / ALPHA / HYP / STO / RCL / INS / REPLAY (◄► 光标与 ▲▼ Multi-Replay)
 *    - a b/c ⇔ d/c、S⇔D、°′″、ENG/←ENG、Pol/Rec、M+/M-/MC/MR、Rnd、Ran#、DRG▶、Re⇔Im
 * 3. 普通计算器独立切换 & 轻量历史记录查看
 */
(function (global) {
  'use strict';
  const C = (global.__CalcCtx = global.__CalcCtx || {});
  const Engine = global.DSECalcEngine;
  const Tools = global.DSEToolsEngine;
  const ProgEngine = global.FX50ProgramEngine;
  const Config = global.DSECalcConfig || {};

  const HISTORY_KEY = 'weixue_dse_calc_history_v1';
  const SETTINGS_KEY = 'weixue_dse_calc_settings_v2';
  const PROGRAMS_KEY = 'weixue_fx50_programs_v1';
  const VARS_KEY = 'weixue_fx50_vars_v1';
  const MAX_HISTORY = 120;

  const ANGLE_ORDER = ['DEG', 'RAD', 'GRA'];
  const ANGLE_SHORT = { DEG: 'Deg', RAD: 'Rad', GRA: 'Gra' };
  const FORMAT_ORDER = ['NORM', 'SIG3', 'FIX', 'SCI', 'ENG'];
  const FORMAT_LABELS = { NORM: 'NORM', SIG3: '3 s.f.', FIX: 'FIX', SCI: 'SCI', ENG: 'ENG' };
  const VAR_NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'X', 'Y', 'M'];
  const HEX_ALPHA_VARS = ['A', 'B', 'C', 'D', 'E', 'F'];
  const BASE_LABELS = { 10: 'DEC', 16: 'HEX', 2: 'BIN', 8: 'OCT' };

  const BACKSPACE_SVG = `
    <svg width="34" height="24" viewBox="0 0 34 24" fill="none" aria-hidden="true">
      <path d="M11 3H29C30.6569 3 32 4.34315 32 6V18C32 19.6569 30.6569 21 29 21H11L3 12L11 3Z" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M17.5 8.8L23.9 15.2M23.9 8.8L17.5 15.2" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
    </svg>
  `;

  // CASIO fx-50FH II 专属功能轻排条 (14 键)
  const FX50_FN_STRIP_KEYS = [
    { id: 'fn_alpha', main: 'ALPHA', action: 'toggle_alpha', modifier: 'alpha', tip: '变量字母键 A–F, X, Y, M, i' },
    { id: 'fn_mode', main: 'MODE', shift: 'CLR', action: 'mode_menu', shiftAction: 'clr_menu', tip: '模式菜单 / Inv: CLR 清除' },
    { id: 'fn_fml', main: 'FML', shift: 'CONST', action: 'fml_prompt', shiftAction: 'const_prompt', tip: '23 内置公式 / Inv: 40 科学常数' },
    { id: 'fn_const', main: 'CONST', action: 'const_prompt', tip: 'CASIO 40 科学常数 (01–40)' },
    { id: 'fn_abc', main: 'a b/c', shift: 'd/c', alpha: ':', action: 'frac_sep', shiftAction: 'toggle_dc', alphaChar: ':', tip: '分数输入与带分数切换 / Inv: d/c' },
    { id: 'fn_sd', main: 'S⇔D', action: 'toggle_sd', tip: '小数与精确分数/根式/π 切换' },
    { id: 'fn_dms', main: '°′″', shift: '←DMS', action: 'dms_input', shiftAction: 'toggle_dms', tip: '度分秒输入 / Inv: 小数⇔度分秒' },
    { id: 'fn_hyp', main: 'hyp', action: 'toggle_hyp', modifier: 'hyp', tip: '双曲函数 sinh/cosh/tanh' },
    { id: 'fn_exp', main: 'EXP', shift: '←ENG', action: 'exp_sci', shiftAction: 'eng_back', tip: '科学记数 ×10ˣ / Inv: ←ENG' },
    { id: 'fn_ans', main: 'Ans', shift: 'DRG▶', action: 'ans', shiftAction: 'drg_menu', tip: '上次结果 Ans / Inv: DRG▶ 角度单位 ° r g' },
    { id: 'fn_p1', main: 'P1', shift: 'Edit', action: 'prog_slot_0', progSlot: 0, isProg: true, tip: '运行 P1 程序 / Inv: 编辑代码' },
    { id: 'fn_p2', main: 'P2', shift: 'Edit', action: 'prog_slot_1', progSlot: 1, isProg: true, tip: '运行 P2 程序 / Inv: 编辑代码' },
    { id: 'fn_p3', main: 'P3', shift: 'Edit', action: 'prog_slot_2', progSlot: 2, isProg: true, tip: '运行 P3 程序 / Inv: 编辑代码' },
    { id: 'fn_p4', main: 'P4', shift: 'Edit', action: 'prog_slot_3', progSlot: 3, isProg: true, tip: '运行 P4 程序 / Inv: 编辑代码' }
  ];

  // 参考图2 7列 × 6行 主键盘（41 键，其中 = 跨 2 行）
  const SCI_GRID_KEYS = [
    // Row 1
    { id: 'lparen', main: '(', shift: 'Pol(', alpha: ':', action: 'lparen', shiftAction: 'pol', alphaChar: ':', variant: 'sci', shiftReplacesMain: true, tip: '左括号 ( / Inv: Pol( / ALPHA :' },
    { id: 'rparen', main: ')', shift: 'Rec(', alpha: 'X', action: 'rparen', shiftAction: 'rec', alphaVar: 'X', variant: 'sci', shiftReplacesMain: true, tip: '右括号 ) / Inv: Rec( / ALPHA X' },
    { id: 'invx', main: '1/x', shift: ',', alpha: 'Y', action: 'reciprocal', shiftAction: 'comma', alphaVar: 'Y', variant: 'sci', shiftReplacesMain: true, tip: '倒数 1/x / Inv: 逗号 , / ALPHA Y' },
    { id: 'mc', main: 'MC', shift: 'CLR', action: 'mc', shiftAction: 'clr_menu', variant: 'sci', shiftReplacesMain: true, tip: '清除内存 MC / Inv: CLR 菜单' },
    { id: 'mplus', main: 'M+', shift: 'M-', alpha: 'M', action: 'mplus', shiftAction: 'mminus', alphaVar: 'M', variant: 'sci', shiftReplacesMain: true, tip: '内存 M+ (统计模式下为 DT 录入) / Inv: M- / ALPHA M' },
    { id: 'mminus', main: 'M−', shift: 'RCL', action: 'mminus', shiftAction: 'toggle_rcl', variant: 'sci', shiftReplacesMain: true, tip: '内存 M− / Inv: RCL 读取变量 (A–F, X, Y, M)' },
    { id: 'mr', main: 'MR', shift: 'STO', action: 'mr', shiftAction: 'toggle_sto', variant: 'sci', shiftReplacesMain: true, tip: '读取内存 M / Inv: STO 存入变量' },
    // Row 2
    { id: 'sq', main: 'x²', shift: '|x|', alpha: 'A', action: 'square', shiftAction: 'abs', alphaVar: 'A', variant: 'sci', shiftReplacesMain: true, tip: '平方 x² / Inv: 绝对值 |x| / ALPHA A' },
    { id: 'cube', main: 'x³', shift: 'nPr', alpha: 'B', action: 'cube', shiftAction: 'nPr', alphaVar: 'B', variant: 'sci', shiftReplacesMain: true, tip: '立方 x³ / Inv: 排列 nPr / ALPHA B' },
    { id: 'pow', main: 'xʸ', shift: 'nCr', alpha: 'C', action: 'power', shiftAction: 'nCr', alphaVar: 'C', variant: 'sci', shiftReplacesMain: true, tip: '幂运算 xʸ / Inv: 组合 nCr / ALPHA C' },
    { id: 'clear', main: 'C', shift: 'OFF', action: 'clear', shiftAction: 'ac_off', variant: 'blue', shiftReplacesMain: true, isClearKey: true, tip: '清零 C/AC / Inv: 复位待机' },
    { id: 'div', main: '÷', action: 'op_div', variant: 'blue', tip: '除以 (/)' },
    { id: 'mul', main: '×', shift: 'DEC', action: 'op_mul', shiftAction: 'base_dec', variant: 'blue', shiftReplacesMain: true, tip: '乘 × / Inv: 十进制 DEC' },
    { id: 'del', main: BACKSPACE_SVG, shift: 'INS', isSvg: true, action: 'backspace', shiftAction: 'toggle_ins', variant: 'blue', tip: '退格删除 / Inv: 插入/覆写模式 INS' },
    // Row 3
    { id: 'fact', main: 'x!', shift: 'Conjg', action: 'fact', shiftAction: 'conjg', variant: 'sci', shiftReplacesMain: true, tip: '阶乘 x! / Inv: 共轭复数 Conjg' },
    { id: 'sqrt', main: '√', shift: '∛', action: 'sqrt', shiftAction: 'cbrt', variant: 'sci', shiftReplacesMain: true, tip: '平方根 √ / Inv: 立方根 ∛' },
    { id: 'yroot', main: 'ʸ√x', shift: 'Mod', action: 'yroot', shiftAction: 'mod', variant: 'sci', shiftReplacesMain: true, tip: 'n 次方根 ʸ√x / Inv: 取余 Mod' },
    { id: 'd7', main: '7', shift: 'CONST', action: 'digit_7', shiftAction: 'const_prompt', variant: 'num', shiftReplacesMain: true, tip: '数字 7 / Inv: 科学常数 CONST (01–40)' },
    { id: 'd8', main: '8', shift: 'S⇔D', action: 'digit_8', shiftAction: 'toggle_sd', variant: 'num', shiftReplacesMain: true, tip: '数字 8 / Inv: 分数小数互转 S⇔D' },
    { id: 'd9', main: '9', shift: 'CLR', action: 'digit_9', shiftAction: 'clr_menu', variant: 'num', shiftReplacesMain: true, tip: '数字 9 / Inv: 清除菜单 CLR' },
    { id: 'sub', main: '−', action: 'op_sub', variant: 'blue', tip: '减去 (-)' },
    // Row 4
    { id: 'const_e', main: 'e', shift: 'i', action: 'const_e', shiftAction: 'const_i', alphaVar: 'e', variant: 'sci', shiftReplacesMain: true, tip: '自然常数 e / Inv: 虚数单位 i' },
    { id: 'ln', main: 'ln', shift: 'eˣ', action: 'ln', shiftAction: 'exp_e', variant: 'sci', shiftReplacesMain: true, tip: '自然对数 ln / Inv: eˣ' },
    { id: 'log', main: 'lg', shift: '10ˣ', action: 'log', shiftAction: 'pow10', variant: 'sci', shiftReplacesMain: true, tip: '常用对数 lg / Inv: 10ˣ' },
    { id: 'd4', main: '4', shift: 'HEX', action: 'digit_4', shiftAction: 'base_hex', variant: 'num', shiftReplacesMain: true, tip: '数字 4 / Inv: 十六进制 HEX' },
    { id: 'd5', main: '5', shift: 'BIN', action: 'digit_5', shiftAction: 'base_bin', variant: 'num', shiftReplacesMain: true, tip: '数字 5 / Inv: 二进制 BIN' },
    { id: 'd6', main: '6', shift: 'OCT', action: 'digit_6', shiftAction: 'base_oct', variant: 'num', shiftReplacesMain: true, tip: '数字 6 / Inv: 八进制 OCT' },
    { id: 'add', main: '+', action: 'op_add', variant: 'blue', tip: '加上 (+)' },
    // Row 5
    { id: 'sin', main: 'sin', shift: 'sin⁻¹', hypLabel: 'sinh', hypShiftLabel: 'sinh⁻¹', alpha: 'D', action: 'sin', shiftAction: 'asin', hypAction: 'sinh', hypShiftAction: 'asinh', alphaVar: 'D', variant: 'sci', shiftReplacesMain: true, tip: '正弦 sin / Inv: sin⁻¹ / ALPHA D' },
    { id: 'cos', main: 'cos', shift: 'cos⁻¹', hypLabel: 'cosh', hypShiftLabel: 'cosh⁻¹', alpha: 'E', action: 'cos', shiftAction: 'acos', hypAction: 'cosh', hypShiftAction: 'acosh', alphaVar: 'E', variant: 'sci', shiftReplacesMain: true, tip: '余弦 cos / Inv: cos⁻¹ / ALPHA E' },
    { id: 'tan', main: 'tan', shift: 'tan⁻¹', hypLabel: 'tanh', hypShiftLabel: 'tanh⁻¹', alpha: 'F', action: 'tan', shiftAction: 'atan', hypAction: 'tanh', hypShiftAction: 'atanh', alphaVar: 'F', variant: 'sci', shiftReplacesMain: true, tip: '正切 tan / Inv: tan⁻¹ / ALPHA F' },
    { id: 'd1', main: '1', shift: 'S-SUM', action: 'digit_1', shiftAction: 'open_s_sum', variant: 'num', shiftReplacesMain: true, tip: '数字 1 / Inv: 统计求和 S-SUM' },
    { id: 'd2', main: '2', shift: 'S-VAR', action: 'digit_2', shiftAction: 'open_s_var', variant: 'num', shiftReplacesMain: true, tip: '数字 2 / Inv: 统计变量 S-VAR' },
    { id: 'd3', main: '3', shift: 'PRGM', action: 'digit_3', shiftAction: 'open_prgm_menu', variant: 'num', shiftReplacesMain: true, tip: '数字 3 / Inv: 程序管理 PRGM' },
    { id: 'exe', main: '=', shift: 'Re⇔Im', action: 'equals', shiftAction: 're_im_toggle', variant: 'eq', rowSpan: 2, tip: '执行计算 (Enter) / Inv: 复数实虚部切换' },
    // Row 6 (第 7 列由 = 跨两行占据)
    { id: 'shift', main: 'Inv', action: 'toggle_shift', modifier: 'shift', variant: 'sci', tip: '第二功能切换 (SHIFT / Inv)' },
    { id: 'angle', main: 'Deg', action: 'toggle_angle', isAngleToggle: true, variant: 'sci', tip: '切换角度制 Deg / Rad / Gra' },
    { id: 'pi', main: 'π', shift: 'Ran#', alpha: 'i', action: 'const_pi', shiftAction: 'ran_num', alphaVar: 'i', variant: 'sci', shiftReplacesMain: true, tip: '圆周率 π / Inv: 随机数 Ran# / ALPHA i' },
    { id: 'pct', main: '%', shift: 'ENG', action: 'percent', shiftAction: 'eng_fwd', variant: 'num', shiftReplacesMain: true, tip: '百分号 % / Inv: 工程记数 ENG' },
    { id: 'd0', main: '0', shift: 'Rnd', action: 'digit_0', shiftAction: 'rnd_result', variant: 'num', shiftReplacesMain: true, tip: '数字 0 / Inv: 四舍五入 Rnd' },
    { id: 'dot', main: '.', shift: '(-)', action: 'dot', shiftAction: 'negate', variant: 'num', shiftReplacesMain: true, tip: '小数点 . / Inv: 负号 (-)' }
  ];

  // ----------------- 持久化存取 -----------------

  function loadSettings() {
    try {
      const raw = global.localStorage ? global.localStorage.getItem(SETTINGS_KEY) : null;
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        angleMode: ANGLE_ORDER.includes(parsed.angleMode) ? parsed.angleMode : 'DEG',
        formatMode: FORMAT_ORDER.includes(parsed.formatMode) ? parsed.formatMode : 'NORM',
        fixDigits: Number.isInteger(parsed.fixDigits) ? parsed.fixDigits : 2
      };
    } catch (e) {
      return { angleMode: 'DEG', formatMode: 'NORM', fixDigits: 2 };
    }
  }

  function saveSettings() {
    try {
      if (global.localStorage) global.localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
    } catch (e) {}
  }

  function loadHistory() {
    try {
      const raw = global.localStorage ? global.localStorage.getItem(HISTORY_KEY) : null;
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function saveHistory() {
    try {
      if (global.localStorage) global.localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history.slice(0, MAX_HISTORY)));
    } catch (e) {}
  }

  function defaultProgramsClone() {
    const defs = Config.FX50_DEFAULT_PROGRAMS || [];
    return [0, 1, 2, 3].map((slot) => {
      const found = defs[slot] || { slot, id: `P${slot + 1}`, name: `自定义程序 P${slot + 1}`, mode: 'COMP', code: '' };
      return {
        slot,
        id: `P${slot + 1}`,
        name: found.name,
        mode: found.mode === 'CMPLX' ? 'CMPLX' : 'COMP',
        code: found.code || '',
        sampleInputs: Array.isArray(found.sampleInputs) ? found.sampleInputs.slice() : []
      };
    });
  }

  function loadPrograms() {
    const fallback = defaultProgramsClone();
    try {
      const raw = global.localStorage ? global.localStorage.getItem(PROGRAMS_KEY) : null;
      const parsed = raw ? JSON.parse(raw) : null;
      if (!Array.isArray(parsed) || parsed.length !== 4) return fallback;
      return parsed.map((p, idx) => ({ ...fallback[idx], ...p, slot: idx, id: `P${idx + 1}` }));
    } catch (e) {
      return fallback;
    }
  }

  function savePrograms() {
    try {
      if (global.localStorage) global.localStorage.setItem(PROGRAMS_KEY, JSON.stringify(state.programs));
    } catch (e) {}
  }

  function emptyVars() {
    return { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, X: 0, Y: 0, M: 0 };
  }

  function loadVars() {
    try {
      const raw = global.localStorage ? global.localStorage.getItem(VARS_KEY) : null;
      const parsed = raw ? JSON.parse(raw) : {};
      const out = emptyVars();
      VAR_NAMES.forEach((k) => {
        if (typeof parsed[k] === 'number' && Number.isFinite(parsed[k])) out[k] = parsed[k];
        else if (parsed[k] && typeof parsed[k] === 'object' && typeof parsed[k].re === 'number') out[k] = parsed[k];
      });
      return out;
    } catch (e) {
      return emptyVars();
    }
  }

  function saveVars() {
    try {
      if (global.localStorage) global.localStorage.setItem(VARS_KEY, JSON.stringify(state.vars));
    } catch (e) {}
  }

  // ----------------- 全局状态 -----------------

  const state = {
    viewMode: 'sci', // 'sci' | 'basic'
    fxMode: 'COMP',  // 'COMP' | 'CMPLX' | 'BASE' | 'SD' | 'REG'
    baseRadix: 10,   // 10 | 16 | 2 | 8
    baseLastResult: null,
    sdData: [],
    regData: [],
    lastSdEntry: null,
    lastRegEntry: null,

    expr: '0',
    cursorPos: 1,
    lastRawExpr: '0',
    subExpr: '',
    lastEvaluated: false,
    isError: false,
    errorText: '',
    ans: 0,
    lastResultObj: { re: 0, im: 0, isComplex: false },
    vars: loadVars(),
    memoryHasValue: false,

    shiftActive: false,
    alphaActive: false,
    hypActive: false,
    stoActive: false,
    rclActive: false,
    insertMode: true,

    fracMode: 0,
    exactMode: false,
    dmsMode: false,
    engActive: false,
    engShift: 0,
    reImShowImag: false,
    complexPolarOutput: false,
    replayIdx: -1,

    lcdOverlay: null,
    promptBuffer: '',
    promptBrowseIdx: -1,
    activeFmlSession: null,

    programs: loadPrograms(),
    activeProgramSession: null,
    activeProgramState: null,
    activeProgramSlot: -1,
    progInputExpr: '',

    settings: loadSettings(),
    history: loadHistory()
  };
  state.memoryHasValue = state.vars.M !== 0;

  const basicState = {
    expr: '0',
    subExpr: '',
    lastEvaluated: false,
    lastNum: 0,
    isError: false,
    errorText: ''
  };

  // ----------------- 基础工具 -----------------

  function toast(msg) {
    if (global.TabletCore && typeof global.TabletCore.showToast === 'function') {
      global.TabletCore.showToast(msg, 1800);
    } else if (typeof global.showToast === 'function') {
      global.showToast(msg);
    }
  }

  function escHtml(str) {
    if (global.TabletCore && typeof global.TabletCore.escapeHtml === 'function') {
      return global.TabletCore.escapeHtml(str);
    }
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isComplexValObj(val) {
    if (!val || typeof val !== 'object' || typeof val.im !== 'number') return false;
    if (val.im === 0) return false;
    if (!val.re) return true;
    return Math.abs(val.im) >= 1e-12 * Math.abs(val.re);
  }

  function formatDisplayValue(val) {
    if (val && typeof val === 'object' && typeof val.re === 'number') {
      if (isComplexValObj(val)) {
        return Engine.formatComplexNumber(val.re, val.im, {
          mode: state.settings.formatMode,
          fixDigits: state.settings.fixDigits,
          sigDigits: 3,
          engShift: state.engShift
        });
      }
      val = val.re;
    }
    return Engine.formatNumber(val, {
      mode: state.settings.formatMode,
      fixDigits: state.settings.fixDigits,
      sigDigits: 3,
      engShift: state.engShift
    });
  }

  function goBack() {
    try {
      if (document.referrer && new URL(document.referrer).origin === global.location.origin && global.history.length > 1) {
        global.history.back();
        return;
      }
    } catch (e) {}
    if (global.TabletCore && typeof global.TabletCore.navigateToPage === 'function') {
      global.TabletCore.navigateToPage('../首页/index.html');
    } else if (global.location) {
      global.location.href = '../首页/index.html';
    }
  }

  // ----------------- 渲染 14 键功能轻排条 & 7×6 主键盘 -----------------

  function renderKeypads() {
    const stripEl = document.getElementById('fx50-fn-strip');
    const gridEl = document.getElementById('sci-keypad-grid');

    if (stripEl) {
      stripEl.innerHTML = FX50_FN_STRIP_KEYS.map((k) => `
        <button type="button"
          class="fx50-fn-btn ${k.isProg ? 'is-prog' : ''}"
          data-fx-id="${escHtml(k.id)}"
          title="${escHtml(k.tip || k.main)}">
          ${k.shift ? `<span class="fx50-fn-sub">${escHtml(k.shift)}</span>` : ''}
          <span class="fx50-fn-main">${escHtml(k.main)}</span>
        </button>
      `).join('');
    }

    if (gridEl) {
      gridEl.innerHTML = SCI_GRID_KEYS.map((k) => {
        const varCls = k.variant === 'num' ? 'is-num'
          : k.variant === 'blue' ? 'is-blue'
          : k.variant === 'eq' ? 'is-eq'
          : 'is-sci';
        return `
          <button type="button"
            class="sci-key ${varCls}"
            data-fx-id="${escHtml(k.id)}"
            title="${escHtml(k.tip || (k.isSvg ? '退格' : k.main))}">
            ${k.alpha ? `<span class="sci-key-alpha">${escHtml(k.alpha)}</span>` : ''}
            ${k.shift ? `<span class="sci-key-sub">${escHtml(k.shift)}</span>` : ''}
            <span class="sci-key-main">${k.isSvg ? k.main : escHtml(k.main)}</span>
          </button>
        `;
      }).join('');
    }

    const keyDefMap = new Map([...FX50_FN_STRIP_KEYS, ...SCI_GRID_KEYS].map((k) => [k.id, k]));
    document.querySelectorAll('[data-fx-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kd = keyDefMap.get(btn.getAttribute('data-fx-id'));
        if (kd) handleHardwareKey(kd);
      });
    });
  }

  function updateKeyDynamicLabels() {
    const gridEl = document.getElementById('sci-keypad-grid');
    const stripEl = document.getElementById('fx50-fn-strip');
    const varPick = state.stoActive || state.rclActive;

    if (gridEl) {
      gridEl.classList.toggle('is-shift', state.shiftActive);
      gridEl.classList.toggle('is-alpha', state.alphaActive);
      gridEl.classList.toggle('is-var-pick', varPick);
    }
    if (stripEl) {
      stripEl.classList.toggle('is-shift', state.shiftActive);
    }

    const isClearIdle = state.expr === '0' && !state.lastEvaluated && !state.isError &&
      !state.lcdOverlay && !state.activeFmlSession && !state.activeProgramSession;

    const allDefs = [...FX50_FN_STRIP_KEYS, ...SCI_GRID_KEYS];
    allDefs.forEach((k) => {
      const btn = document.querySelector(`[data-fx-id="${k.id}"]`);
      if (!btn) return;
      const mainEl = btn.querySelector('.fx50-fn-main, .sci-key-main');

      if (k.id === 'shift') {
        btn.classList.toggle('is-toggle-active', state.shiftActive);
      } else if (k.id === 'fn_alpha') {
        btn.classList.toggle('is-alpha-active', state.alphaActive || varPick);
      } else if (k.id === 'fn_hyp') {
        btn.classList.toggle('is-active', state.hypActive);
      } else if (typeof k.progSlot === 'number') {
        const prog = state.programs[k.progSlot];
        btn.classList.toggle('is-active', state.activeProgramSlot === k.progSlot && !!state.activeProgramSession);
        if (prog) btn.title = `P${k.progSlot + 1}: ${prog.name}（Inv 后点击可编辑）`;
      }

      if (state.fxMode === 'BASE' && state.baseRadix === 16 && k.alphaVar && HEX_ALPHA_VARS.includes(k.alphaVar)) {
        btn.classList.add('is-hex-lit');
      } else {
        btn.classList.remove('is-hex-lit');
      }

      if (!mainEl || k.isSvg) return;

      if (k.isAngleToggle) {
        mainEl.textContent = ANGLE_SHORT[state.settings.angleMode] || 'Deg';
        return;
      }

      if (k.isClearKey) {
        if (state.shiftActive && k.shift) mainEl.textContent = k.shift;
        else mainEl.textContent = isClearIdle ? 'AC' : 'C';
        return;
      }

      if (state.hypActive && k.hypLabel) {
        mainEl.textContent = state.shiftActive && k.hypShiftLabel ? k.hypShiftLabel : k.hypLabel;
        return;
      }

      if (state.shiftActive && k.shiftReplacesMain && k.shift) {
        mainEl.textContent = k.shift;
      } else {
        mainEl.textContent = k.main;
      }
    });
  }

  // ----------------- 双视图切换（科学计算器 ↔ 普通计算器） -----------------

  function switchCalcView(targetView) {
    const next = targetView === 'basic' ? 'basic' : 'sci';
    if (state.viewMode === next) return;
    state.viewMode = next;

    document.querySelectorAll('[data-calc-view]').forEach((btn) => {
      const active = btn.getAttribute('data-calc-view') === next;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    const sciPane = document.getElementById('calc-view-sci');
    const basicPane = document.getElementById('calc-view-basic');
    if (sciPane) sciPane.classList.toggle('active', next === 'sci');
    if (basicPane) basicPane.classList.toggle('active', next === 'basic');

    if (next === 'basic') refreshBasicDisplay();
    else updateAllSciUI();
  }

  // ----------------- 程序编辑器弹窗 -----------------

  function openProgramEditor(slotIdx) {
    if (typeof C.openProgramEditModal !== 'function') return;
    C.openProgramEditModal(
      slotIdx,
      state.programs,
      (slot, updated) => {
        state.programs[slot] = { ...state.programs[slot], ...updated, slot, id: `P${slot + 1}` };
        savePrograms();
        updateKeyDynamicLabels();
        toast(`已保存程序 P${slot + 1}`);
      },
      (slot) => {
        const def = (Config.FX50_DEFAULT_PROGRAMS || [])[slot];
        if (!def) return null;
        state.programs[slot] = {
          slot,
          id: `P${slot + 1}`,
          name: def.name,
          mode: def.mode === 'CMPLX' ? 'CMPLX' : 'COMP',
          code: def.code,
          sampleInputs: Array.isArray(def.sampleInputs) ? def.sampleInputs.slice() : []
        };
        savePrograms();
        updateKeyDynamicLabels();
        toast(`已恢复 P${slot + 1} 默认程序`);
        return state.programs[slot];
      },
      (slot) => startProgramInCalc(slot)
    );
  }

  // ----------------- 历史记录浮层 -----------------

  function renderHistoryOverlay() {
    const listEl = document.getElementById('calc-history-list');
    if (!listEl) return;
    if (!state.history.length) {
      listEl.innerHTML = '<div class="calc-history-empty">暂无历史计算记录，完成计算后会自动保存</div>';
      return;
    }
    listEl.innerHTML = state.history.map((h) => `
      <div class="calc-history-card" data-hist-id="${escHtml(h.id)}">
        <div style="min-width:0;flex:1;">
          <div class="calc-history-expr">${escHtml(h.expr)}</div>
          <div class="calc-history-res">= ${escHtml(h.resultText)}${h.exactText ? ` <span style="font-size:20px;color:#1668f3;font-weight:500;">(${escHtml(h.exactText)})</span>` : ''}</div>
        </div>
        <span class="calc-history-tag">${escHtml(h.angleMode || 'DEG')}</span>
      </div>
    `).join('');

    listEl.querySelectorAll('[data-hist-id]').forEach((card) => {
      card.addEventListener('click', () => {
        const item = state.history.find((h) => h.id === card.getAttribute('data-hist-id'));
        if (!item) return;
        closeHistoryOverlay();
        switchCalcView('sci');
        if (state.fxMode === 'BASE' || state.fxMode === 'SD' || state.fxMode === 'REG') {
          state.fxMode = 'COMP';
        }
        state.expr = item.expr;
        state.cursorPos = item.expr.length;
        state.lastEvaluated = false;
        state.isError = false;
        state.subExpr = '';
        updateAllSciUI();
      });
    });
  }

  function openHistoryOverlay() {
    renderHistoryOverlay();
    const overlay = document.getElementById('calc-history-overlay');
    if (overlay) {
      overlay.classList.add('open');
      overlay.setAttribute('aria-hidden', 'false');
    }
  }

  function closeHistoryOverlay() {
    const overlay = document.getElementById('calc-history-overlay');
    if (overlay) {
      overlay.classList.remove('open');
      overlay.setAttribute('aria-hidden', 'true');
    }
  }

  // ----------------- 硬件按键调度 -----------------

  function clearOneShotModifiers() {
    state.shiftActive = false;
    state.alphaActive = false;
    state.stoActive = false;
    state.rclActive = false;
  }

  function resolveShiftAction(keyDef) {
    if (keyDef.id === 'd1') return 'open_s_sum';
    if (keyDef.id === 'd2') return 'open_s_var';
    if (keyDef.id === 'd3') return 'open_prgm_menu';
    return keyDef.shiftAction || keyDef.action;
  }

  function handleHardwareKey(keyDef) {
    if (!keyDef) return;

    // 1. P1–P4 程序快捷按键
    if (typeof keyDef.progSlot === 'number') {
      const slot = keyDef.progSlot;
      if (state.shiftActive) {
        clearOneShotModifiers();
        updateAllSciUI();
        openProgramEditor(slot);
      } else {
        clearOneShotModifiers();
        startProgramInCalc(slot);
      }
      return;
    }

    // 2. Inv / ALPHA 修饰切换键
    if (keyDef.action === 'toggle_shift') {
      state.shiftActive = !state.shiftActive;
      if (state.shiftActive) state.alphaActive = false;
      updateAllSciUI();
      return;
    }
    if (keyDef.action === 'toggle_alpha') {
      state.alphaActive = !state.alphaActive;
      if (state.alphaActive) state.shiftActive = false;
      updateAllSciUI();
      return;
    }
    if (keyDef.action === 'toggle_hyp') {
      state.hypActive = !state.hypActive;
      updateAllSciUI();
      return;
    }

    // 3. STO / RCL 变量存取态
    if ((state.stoActive || state.rclActive) && keyDef.alphaVar && VAR_NAMES.includes(keyDef.alphaVar)) {
      const vName = keyDef.alphaVar;
      const wasSto = state.stoActive;
      clearOneShotModifiers();
      if (wasSto) storeToVar(vName);
      else recallFromVar(vName);
      updateAllSciUI();
      return;
    }

    // 4. ALPHA 状态优先输入变量或冒号
    if (state.alphaActive && !state.shiftActive) {
      if (keyDef.alphaVar) {
        clearOneShotModifiers();
        if (state.activeProgramSession && state.activeProgramState && state.activeProgramState.status === 'input') {
          appendProgPromptToken(keyDef.alphaVar);
        } else if (state.activeFmlSession && state.activeFmlSession.phase === 'input') {
          appendFmlInputToken(keyDef.alphaVar);
        } else {
          appendTokenOrFunc(keyDef.alphaVar, true);
        }
        updateAllSciUI();
        return;
      }
      if (keyDef.alphaChar) {
        clearOneShotModifiers();
        appendTokenOrFunc(keyDef.alphaChar, false);
        updateAllSciUI();
        return;
      }
    }

    // 5. LCD 内嵌菜单 / 编号提示打开时
    if (state.lcdOverlay) {
      const handled = handleLcdOverlayKey(keyDef);
      if (handled) {
        updateAllSciUI();
        return;
      }
    }

    // 6. 正在运行 P1–P4 程序
    if (state.activeProgramSession) {
      const handled = handleActiveProgramHardwareKey(keyDef);
      if (handled) {
        updateAllSciUI();
        return;
      }
    }

    // 7. 正在运行 FML 01–23 公式
    if (state.activeFmlSession) {
      const handled = handleActiveFmlHardwareKey(keyDef);
      if (handled) {
        updateAllSciUI();
        return;
      }
    }

    // 8. BASE HEX 模式直点 A–F 键
    if (state.fxMode === 'BASE' && state.baseRadix === 16 && !state.shiftActive && !state.alphaActive) {
      if (keyDef.alphaVar && HEX_ALPHA_VARS.includes(keyDef.alphaVar)) {
        appendBaseChar(keyDef.alphaVar);
        updateAllSciUI();
        return;
      }
    }

    // 9. 解析 Inv / HYP / 标准动作
    const isShift = state.shiftActive;
    let action = isShift ? resolveShiftAction(keyDef) : keyDef.action;
    state.shiftActive = false;
    state.alphaActive = false;

    if (state.hypActive) {
      if (!isShift && keyDef.hypAction) {
        action = keyDef.hypAction;
        state.hypActive = false;
      } else if (isShift && keyDef.hypShiftAction) {
        action = keyDef.hypShiftAction;
        state.hypActive = false;
      }
    }

    handleAction(action);
  }

  // ----------------- 模式切换与内嵌菜单 -----------------

  function switchFxMode(nextMode, radixOpt) {
    state.fxMode = nextMode;
    state.lcdOverlay = null;
    state.promptBuffer = '';
    state.promptBrowseIdx = -1;
    state.activeProgramSession = null;
    state.activeProgramState = null;
    state.activeProgramSlot = -1;
    state.activeFmlSession = null;
    state.isError = false;
    state.errorText = '';
    resetResultFlags();

    if (nextMode === 'BASE') {
      const nextRadix = radixOpt || state.baseRadix || 10;
      state.baseRadix = nextRadix;
      let initVal = 0;
      if (state.baseLastResult !== null) {
        initVal = state.baseLastResult;
      } else if (state.lastEvaluated && !state.lastResultObj.isComplex && Number.isFinite(state.lastResultObj.re)) {
        initVal = Math.trunc(state.lastResultObj.re);
      }
      state.baseLastResult = BigInt(initVal);
      state.expr = formatBaseBigInt(state.baseLastResult, state.baseRadix);
      state.cursorPos = state.expr.length;
      state.lastEvaluated = true;
      state.lastRawExpr = state.expr;
      state.subExpr = '';
    } else {
      state.expr = '0';
      state.cursorPos = 1;
      state.lastEvaluated = false;
      state.subExpr = '';
    }
  }

  function handleLcdOverlayKey(keyDef) {
    const isShift = state.shiftActive;
    const act = isShift ? resolveShiftAction(keyDef) : keyDef.action;
    clearOneShotModifiers();

    if (keyDef.action === 'clear' || keyDef.action === 'on_reset') {
      state.lcdOverlay = null;
      state.promptBuffer = '';
      state.promptBrowseIdx = -1;
      return true;
    }

    if (state.lcdOverlay.startsWith('MODE_')) {
      const order = ['MODE_1', 'MODE_2', 'MODE_3', 'MODE_4'];
      if (keyDef.action === 'mode_menu') {
        const nextIdx = (order.indexOf(state.lcdOverlay) + 1) % order.length;
        state.lcdOverlay = order[nextIdx];
        return true;
      }
      if (state.lcdOverlay === 'MODE_1') {
        if (act === 'digit_1') { switchFxMode('COMP'); toast('模式：COMP 实数'); return true; }
        if (act === 'digit_2') { switchFxMode('CMPLX'); toast('模式：CMPLX 复数'); return true; }
        if (act === 'digit_3') { switchFxMode('BASE', 10); toast('模式：BASE-N 进制'); return true; }
      } else if (state.lcdOverlay === 'MODE_2') {
        if (act === 'digit_4') { switchFxMode('SD'); toast('模式：SD 单变量统计'); return true; }
        if (act === 'digit_5') { switchFxMode('REG'); toast('模式：REG 线性回归'); return true; }
        if (act === 'digit_6') { state.lcdOverlay = 'PRGM_MENU'; return true; }
      } else if (state.lcdOverlay === 'MODE_3') {
        if (act === 'digit_1') { updateSettings({ angleMode: 'DEG' }); state.lcdOverlay = null; toast('角度单位：DEG'); return true; }
        if (act === 'digit_2') { updateSettings({ angleMode: 'RAD' }); state.lcdOverlay = null; toast('角度单位：RAD'); return true; }
        if (act === 'digit_3') { updateSettings({ angleMode: 'GRA' }); state.lcdOverlay = null; toast('角度单位：GRA'); return true; }
      } else if (state.lcdOverlay === 'MODE_4') {
        if (act === 'digit_1') { state.lcdOverlay = 'FIX_PROMPT'; state.promptBuffer = ''; return true; }
        if (act === 'digit_2') { updateSettings({ formatMode: 'SCI' }); state.lcdOverlay = null; toast('显示格式：SCI'); return true; }
        if (act === 'digit_3') { updateSettings({ formatMode: 'NORM' }); state.lcdOverlay = null; toast('显示格式：NORM'); return true; }
        if (act === 'digit_4') { updateSettings({ formatMode: 'SIG3' }); state.lcdOverlay = null; toast('显示格式：3 s.f.'); return true; }
      }
      return true;
    }

    if (state.lcdOverlay === 'FIX_PROMPT') {
      if (act.startsWith('digit_')) {
        const d = Number(act.slice(6));
        updateSettings({ formatMode: 'FIX', fixDigits: d });
        state.lcdOverlay = null;
        toast(`显示精度：FIX ${d}`);
      }
      return true;
    }

    if (state.lcdOverlay === 'DRG_MENU') {
      const unitMap = { digit_1: '°', digit_2: 'ʳ', digit_3: 'ᵍ' };
      if (unitMap[act]) {
        state.lcdOverlay = null;
        appendPostfix(unitMap[act]);
      }
      return true;
    }

    if (state.lcdOverlay === 'CLR_MENU') {
      if (act === 'digit_1') {
        state.sdData = [];
        state.regData = [];
        state.lcdOverlay = null;
        toast('已清空统计数据 Scl');
      } else if (act === 'digit_2') {
        clearAllVariables();
        state.lcdOverlay = null;
      } else if (act === 'digit_3') {
        clearAllVariables();
        state.sdData = [];
        state.regData = [];
        state.ans = 0;
        state.fxMode = 'COMP';
        handleClear();
        toast('已初始化计算器');
      }
      return true;
    }

    if (state.lcdOverlay === 'PRGM_MENU') {
      if (act === 'digit_1') { state.lcdOverlay = 'PROG_MENU'; return true; }
      if (act === 'digit_2') { state.lcdOverlay = null; openProgramEditor(0); return true; }
      if (act === 'digit_3') { resetDefaultPrograms(); state.lcdOverlay = null; return true; }
      return true;
    }

    if (state.lcdOverlay === 'PROG_MENU') {
      if (['digit_1', 'digit_2', 'digit_3', 'digit_4'].includes(act)) {
        const slot = Number(act.slice(6)) - 1;
        state.lcdOverlay = null;
        startProgramInCalc(slot);
      }
      return true;
    }

    if (state.lcdOverlay === 'S_SUM_MENU') {
      handleStatsQueryKey('SUM', act);
      return true;
    }

    if (state.lcdOverlay === 'S_VAR_MENU') {
      handleStatsQueryKey('VAR', act);
      return true;
    }

    if (state.lcdOverlay === 'FML_PROMPT' || state.lcdOverlay === 'CONST_PROMPT') {
      const isFml = state.lcdOverlay === 'FML_PROMPT';
      const list = isFml ? (Config.FX50_FORMULAS_23 || []) : (Config.CASIO_CONSTANTS_40 || []);
      if (!list.length) { state.lcdOverlay = null; return true; }

      if (act.startsWith('digit_')) {
        if (state.promptBuffer.length < 2) state.promptBuffer += act.slice(6);
        else state.promptBuffer = act.slice(6);
        state.promptBrowseIdx = list.findIndex((item) => item.code === state.promptBuffer.padStart(2, '0'));
        return true;
      }
      if (act === 'backspace') {
        state.promptBuffer = state.promptBuffer.slice(0, -1);
        state.promptBrowseIdx = -1;
        return true;
      }
      if (keyDef.action === 'replay_up' || keyDef.id === 'btn-replay-up') {
        const cur = state.promptBrowseIdx < 0 ? 0 : (state.promptBrowseIdx - 1 + list.length) % list.length;
        state.promptBrowseIdx = cur;
        state.promptBuffer = list[cur].code;
        return true;
      }
      if (keyDef.action === 'replay_down' || keyDef.id === 'btn-replay-down') {
        const cur = state.promptBrowseIdx < 0 ? 0 : (state.promptBrowseIdx + 1) % list.length;
        state.promptBrowseIdx = cur;
        state.promptBuffer = list[cur].code;
        return true;
      }
      if (act === 'equals') {
        const rawCode = state.promptBuffer || (state.promptBrowseIdx >= 0 ? list[state.promptBrowseIdx].code : '');
        const code = rawCode.padStart(2, '0');
        const found = list.find((x) => x.code === code);
        if (!found) {
          toast(isFml ? '公式编号范围为 01 – 23' : '常数编号范围为 01 – 40');
          state.promptBuffer = '';
          return true;
        }
        state.lcdOverlay = null;
        state.promptBuffer = '';
        state.promptBrowseIdx = -1;
        if (isFml) startFmlSession(found);
        else insertConstantIntoCalc(found);
        return true;
      }
      return true;
    }

    return false;
  }

  // ----------------- FML 01-23 内置公式向导 -----------------

  function startFmlSession(fml) {
    if (!fml) return;
    if (state.fxMode === 'BASE' || state.fxMode === 'SD' || state.fxMode === 'REG') {
      state.fxMode = 'COMP';
    }
    state.activeProgramSession = null;
    state.activeProgramState = null;
    state.activeProgramSlot = -1;
    state.activeFmlSession = {
      fml,
      stepIdx: 0,
      inputs: {},
      outputs: [],
      outIdx: 0,
      phase: 'input',
      inputExpr: ''
    };
  }

  function appendFmlInputToken(tok) {
    if (state.activeFmlSession) state.activeFmlSession.inputExpr += tok;
  }

  function handleActiveFmlHardwareKey(keyDef) {
    const isShift = state.shiftActive;
    const act = isShift ? resolveShiftAction(keyDef) : keyDef.action;
    clearOneShotModifiers();

    if (act === 'clear' || act === 'on_reset') {
      state.activeFmlSession = null;
      handleClear();
      return true;
    }

    const ses = state.activeFmlSession;
    if (!ses) return false;

    if (ses.phase === 'output') {
      if (act === 'equals') {
        if (ses.outIdx + 1 < ses.outputs.length) {
          ses.outIdx += 1;
        } else {
          const primary = ses.outputs[0];
          state.activeFmlSession = null;
          state.lastEvaluated = true;
          state.subExpr = `FML ${ses.fml.code} · ${primary.label} =`;
          state.lastRawExpr = state.subExpr;
          state.expr = primary.text;
          state.cursorPos = state.expr.length;
        }
        return true;
      }
      return true;
    }

    if (act.startsWith('digit_')) { appendFmlInputToken(act.slice(6)); return true; }
    if (act === 'dot') { appendFmlInputToken('.'); return true; }
    if (act === 'negate' || act === 'op_sub') { appendFmlInputToken('−'); return true; }
    if (act === 'op_add') { appendFmlInputToken('+'); return true; }
    if (act === 'op_mul') { appendFmlInputToken('×'); return true; }
    if (act === 'op_div') { appendFmlInputToken('÷'); return true; }
    if (act === 'lparen') { appendFmlInputToken('('); return true; }
    if (act === 'rparen') { appendFmlInputToken(')'); return true; }
    if (act === 'sqrt') { appendFmlInputToken('√('); return true; }
    if (act === 'const_pi') { appendFmlInputToken('π'); return true; }
    if (act === 'const_e') { appendFmlInputToken('e'); return true; }
    if (act === 'exp_sci') { appendFmlInputToken('ᴇ'); return true; }
    if (act === 'ans') { appendFmlInputToken('Ans'); return true; }
    if (act === 'backspace') {
      ses.inputExpr = ses.inputExpr.slice(0, -1);
      return true;
    }
    if (act === 'equals') {
      const curInp = ses.fml.inputs[ses.stepIdx];
      let val = curInp.defaultVal;
      if (ses.inputExpr.trim()) {
        try {
          val = Engine.evaluate(ses.inputExpr, {
            angleMode: state.settings.angleMode,
            ans: state.ans,
            vars: state.vars
          });
        } catch (err) {
          toast(err && err.message ? err.message : '输入数值无效');
          return true;
        }
      }
      ses.inputs[curInp.key] = val;
      ses.inputExpr = '';
      ses.stepIdx += 1;

      if (ses.stepIdx < ses.fml.inputs.length) return true;

      try {
        const res = Tools.evaluateBuiltinFormula(ses.fml.code, ses.inputs, state.settings.angleMode);
        const outList = [{
          label: res.primaryLabel,
          value: res.primaryValue,
          text: res.unit ? `${res.primaryText} ${res.unit}` : res.primaryText
        }];
        if (Array.isArray(res.extras)) {
          res.extras.forEach((ex) => {
            outList.push({
              label: ex.label,
              value: ex.value,
              text: ex.unit ? `${ex.text} ${ex.unit}` : ex.text
            });
          });
        }
        ses.outputs = outList;
        ses.outIdx = 0;
        ses.phase = 'output';
        state.ans = Number.isFinite(res.primaryValue) ? res.primaryValue : state.ans;
        state.lastResultObj = { re: state.ans, im: 0, isComplex: false };
        state.lastEvaluated = true;
        state.isError = false;
      } catch (err) {
        state.activeFmlSession = null;
        state.isError = true;
        state.errorText = err && err.message ? err.message : 'Math Error';
      }
      return true;
    }
    return true;
  }

  // ----------------- 常数插入 -----------------

  function insertConstantIntoCalc(item) {
    if (!item || !item.insertValue) return;
    if (state.fxMode === 'BASE') switchFxMode('COMP');
    if (/^[0-9.-]/.test(item.insertValue)) appendNumericConstant(item.insertValue);
    else appendTokenOrFunc(item.insertValue, true);
    toast(`已插入 ${item.symbol} (${item.displayValue})`);
  }

  // ----------------- BASE-N 进制运算与转换 -----------------

  function formatBaseBigInt(bigVal, radix) {
    const v = typeof bigVal === 'bigint' ? bigVal : BigInt(Math.trunc(Number(bigVal) || 0));
    if (radix === 10) return v.toString(10);
    if (v >= 0n) return v.toString(radix).toUpperCase();
    return BigInt.asUintN(32, v).toString(radix).toUpperCase();
  }

  function isValidBaseChar(ch, radix) {
    if (radix === 2) return /^[01]$/.test(ch);
    if (radix === 8) return /^[0-7]$/.test(ch);
    if (radix === 10) return /^[0-9]$/.test(ch);
    if (radix === 16) return /^[0-9A-Fa-f]$/.test(ch);
    return false;
  }

  function appendBaseChar(ch) {
    const upper = String(ch).toUpperCase();
    if (!isValidBaseChar(upper, state.baseRadix)) {
      const name = state.baseRadix === 2 ? '二进制仅支持 0 和 1' : state.baseRadix === 8 ? '八进制仅支持 0 到 7' : '当前进制不支持该数字';
      toast(name);
      return;
    }
    if (state.lastEvaluated || state.expr === '0') {
      state.expr = upper;
      state.cursorPos = upper.length;
      state.lastEvaluated = false;
      state.subExpr = '';
    } else {
      insertAtCursor(upper);
    }
    state.isError = false;
  }

  function evaluateBaseCurrent(saveHist) {
    if (!Tools) return null;
    try {
      const raw = state.expr.trim();
      const cleaned = raw.replace(/[\s_]+/g, '');
      const isPureLiteral = /^[+\-−]?[0-9A-Fa-f]+$/.test(cleaned);
      let displayStr = '';
      let bigVal = 0n;

      let handledAsBig = false;
      if (isPureLiteral) {
        const res = Tools.convertBase(cleaned, state.baseRadix);
        const parsedBig = BigInt(res.dec);
        const fits32 = state.baseRadix === 10
          ? (parsedBig >= -0x80000000n && parsedBig <= 0x7FFFFFFFn)
          : (parsedBig >= -0x80000000n && parsedBig <= 0xFFFFFFFFn);
        if (!fits32) {
          displayStr = state.baseRadix === 10 ? res.dec : state.baseRadix === 16 ? res.hex : state.baseRadix === 8 ? res.oct : res.bin;
          bigVal = parsedBig;
          handledAsBig = true;
        }
      }

      if (!handledAsBig) {
        const res = Tools.evaluateBaseExpression(raw, state.baseRadix);
        bigVal = BigInt(res.val32);
        displayStr = formatBaseBigInt(bigVal, state.baseRadix);
      }

      if (saveHist) {
        state.baseLastResult = bigVal;
        state.lastRawExpr = raw;
        state.subExpr = `${raw} =`;
        state.expr = displayStr;
        state.cursorPos = displayStr.length;
        state.lastEvaluated = true;
        state.isError = false;
        state.errorText = '';
        updateAllSciUI();
      }
      return { bigVal, displayStr };
    } catch (err) {
      if (saveHist) {
        state.isError = true;
        state.errorText = err && err.message ? err.message : 'Syntax Error';
        state.lastEvaluated = false;
        updateAllSciUI();
      }
      return null;
    }
  }

  function handleBaseRadixSwitch(nextRadix) {
    if (state.fxMode !== 'BASE') {
      switchFxMode('BASE', nextRadix);
      updateAllSciUI();
      return;
    }
    if (state.lastEvaluated && state.baseLastResult !== null) {
      state.baseRadix = nextRadix;
      const converted = formatBaseBigInt(state.baseLastResult, nextRadix);
      state.expr = converted;
      state.cursorPos = converted.length;
      state.isError = false;
      updateAllSciUI();
      return;
    }
    if (state.expr && state.expr !== '0') {
      const prevEval = evaluateBaseCurrent(true);
      if (prevEval) {
        state.baseRadix = nextRadix;
        const converted = formatBaseBigInt(prevEval.bigVal, nextRadix);
        state.expr = converted;
        state.cursorPos = converted.length;
        updateAllSciUI();
        return;
      }
    }
    state.baseRadix = nextRadix;
    state.expr = '0';
    state.cursorPos = 1;
    state.lastEvaluated = false;
    updateAllSciUI();
  }

  // ----------------- SD / REG 统计录入与查询 -----------------

  function addStatsEntryFromExpr() {
    const raw = state.expr.trim();
    if (state.fxMode === 'SD') {
      let val, freq = 1;
      if (state.lastEvaluated && state.expr.startsWith('n = ') && state.lastSdEntry) {
        val = state.lastSdEntry.value;
        freq = state.lastSdEntry.freq;
      } else {
        const parts = raw.split(/[,;；]/).map((s) => s.trim()).filter(Boolean);
        if (!parts.length || parts.length > 2) {
          toast('SD 录入格式：数值 或 数值,频数');
          return;
        }
        try {
          val = Engine.evaluate(parts[0], { angleMode: state.settings.angleMode, ans: state.ans, vars: state.vars });
          freq = parts[1] !== undefined
            ? Engine.evaluate(parts[1], { angleMode: state.settings.angleMode, ans: state.ans, vars: state.vars })
            : 1;
          if (!Number.isFinite(freq) || freq <= 0) throw new Error('频数必须大于 0');
        } catch (err) {
          toast(err && err.message ? err.message : '数据无效');
          return;
        }
      }
      state.lastSdEntry = { value: val, freq };
      state.sdData.push({ value: val, freq });
      const stats = Tools.analyzeStatistics(state.sdData);
      state.subExpr = `SD Data (${formatDisplayValue(val)})`;
      state.lastRawExpr = state.subExpr;
      state.expr = `n = ${stats.n}`;
      state.cursorPos = state.expr.length;
      state.lastEvaluated = true;
      state.lastResultObj = { re: stats.n, im: 0, isComplex: false };
      state.ans = stats.n;
      return;
    }

    if (state.fxMode === 'REG') {
      let x, y;
      if (state.lastEvaluated && state.expr.startsWith('n = ') && state.lastRegEntry) {
        x = state.lastRegEntry.x;
        y = state.lastRegEntry.y;
      } else {
        const parts = raw.split(',').map((s) => s.trim()).filter(Boolean);
        if (parts.length !== 2) {
          toast('REG 录入格式：x, y');
          return;
        }
        try {
          x = Engine.evaluate(parts[0], { angleMode: state.settings.angleMode, ans: state.ans, vars: state.vars });
          y = Engine.evaluate(parts[1], { angleMode: state.settings.angleMode, ans: state.ans, vars: state.vars });
        } catch (err) {
          toast(err && err.message ? err.message : '坐标数据无效');
          return;
        }
      }
      state.lastRegEntry = { x, y };
      state.regData.push({ x, y });
      state.subExpr = `REG (${formatDisplayValue(x)}, ${formatDisplayValue(y)})`;
      state.lastRawExpr = state.subExpr;
      state.expr = `n = ${state.regData.length}`;
      state.cursorPos = state.expr.length;
      state.lastEvaluated = true;
      state.lastResultObj = { re: state.regData.length, im: 0, isComplex: false };
      state.ans = state.regData.length;
    }
  }

  function removeLastStatsEntry() {
    if (state.fxMode === 'SD') {
      if (!state.sdData.length) { toast('暂无可撤销的 SD 数据'); return; }
      state.sdData.pop();
      const total = state.sdData.reduce((s, r) => s + r.freq, 0);
      state.subExpr = 'SD 撤销一条';
      state.lastRawExpr = state.subExpr;
      state.expr = `n = ${total}`;
      state.cursorPos = state.expr.length;
      state.lastResultObj = { re: total, im: 0, isComplex: false };
      state.lastEvaluated = true;
    } else if (state.fxMode === 'REG') {
      if (!state.regData.length) { toast('暂无可撤销的 REG 数据'); return; }
      state.regData.pop();
      state.subExpr = 'REG 撤销一条';
      state.lastRawExpr = state.subExpr;
      state.expr = `n = ${state.regData.length}`;
      state.cursorPos = state.expr.length;
      state.lastResultObj = { re: state.regData.length, im: 0, isComplex: false };
      state.lastEvaluated = true;
    }
  }

  function resolveStatTargetExprVal() {
    if (!state.lastEvaluated && state.expr !== '0' && !state.expr.startsWith('n = ') && !state.isError) {
      try {
        return Engine.evaluate(state.expr, { angleMode: state.settings.angleMode, ans: state.ans, vars: state.vars });
      } catch (e) {}
    }
    return typeof state.ans === 'number' && Number.isFinite(state.ans) ? state.ans : 0;
  }

  function applyStatQueryValue(label, val) {
    state.lcdOverlay = null;
    const formatted = formatDisplayValue(val);
    const isEditingFormula = !state.lastEvaluated && state.expr !== '0' && !state.expr.startsWith('n = ') && !state.isError;
    if (isEditingFormula) {
      appendNumericConstant(Engine.cleanFloat(val));
      toast(`已插入 ${label} = ${formatted}`);
      return;
    }
    resetResultFlags();
    state.lastRawExpr = label;
    state.subExpr = `${label} =`;
    state.expr = formatted;
    state.cursorPos = formatted.length;
    state.ans = val;
    state.lastResultObj = { re: val, im: 0, isComplex: false };
    state.lastEvaluated = true;
    state.errorText = '';
  }

  function handleStatsQueryKey(kind, act) {
    if (!Tools) return;
    if (state.fxMode === 'SD') {
      if (!state.sdData.length) {
        state.lcdOverlay = null;
        toast('请先在 SD 模式下输入数据并按 M+');
        return;
      }
      const stats = Tools.analyzeStatistics(state.sdData);
      let label = '', val = 0;
      if (kind === 'SUM') {
        if (act === 'digit_1') { label = 'Σx²'; val = stats.sumX2; }
        else if (act === 'digit_2') { label = 'Σx'; val = stats.sumX; }
        else if (act === 'digit_3') { label = 'n'; val = stats.n; }
        else return;
      } else {
        if (act === 'digit_1') { label = 'x̄'; val = stats.mean; }
        else if (act === 'digit_2') { label = 'xσn'; val = stats.popSd; }
        else if (act === 'digit_3') {
          if (stats.sampleSd === null) {
            state.lcdOverlay = null;
            state.isError = true;
            state.errorText = 'Math Error: n ≤ 1 无样本标准差';
            state.lastEvaluated = false;
            return;
          }
          label = 'xσn-1';
          val = stats.sampleSd;
        }
        else return;
      }
      applyStatQueryValue(label, val);
      return;
    }

    if (state.fxMode === 'REG') {
      if (state.regData.length < 2) {
        state.lcdOverlay = null;
        toast('REG 回归分析至少需要录入 2 组 (x, y) 数据');
        return;
      }
      const reg = Tools.computeRegression(state.regData, 'Lin');
      let label = '', val = 0;
      if (kind === 'SUM') {
        if (act === 'digit_1') { label = 'Σx²'; val = state.regData.reduce((s, p) => s + p.x * p.x, 0); }
        else if (act === 'digit_2') { label = 'Σx'; val = reg.sumX; }
        else if (act === 'digit_3') { label = 'n'; val = reg.n; }
        else if (act === 'digit_4') { label = 'Σy²'; val = state.regData.reduce((s, p) => s + p.y * p.y, 0); }
        else if (act === 'digit_5') { label = 'Σy'; val = reg.sumY; }
        else if (act === 'digit_6') { label = 'Σxy'; val = reg.sumXY; }
        else return;
      } else {
        if (act === 'digit_1') { label = 'A (截距)'; val = reg.A; }
        else if (act === 'digit_2') { label = 'B (斜率)'; val = reg.B; }
        else if (act === 'digit_3') { label = 'r (相关系数)'; val = reg.r; }
        else if (act === 'digit_4') { label = 'x̄'; val = reg.meanX; }
        else if (act === 'digit_5') { label = 'ȳ'; val = reg.meanY; }
        else if (act === 'digit_6') {
          const yIn = resolveStatTargetExprVal();
          const xHat = reg.predictX(yIn);
          if (xHat === null) {
            state.lcdOverlay = null;
            state.isError = true;
            state.errorText = 'Math Error: 斜率 B = 0 无法计算 x̂';
            state.lastEvaluated = false;
            return;
          }
          state.lcdOverlay = null;
          resetResultFlags();
          const formatted = formatDisplayValue(xHat);
          state.lastRawExpr = `${formatDisplayValue(yIn)}x̂`;
          state.subExpr = `${formatDisplayValue(yIn)}x̂ =`;
          state.expr = formatted;
          state.cursorPos = formatted.length;
          state.ans = xHat;
          state.lastResultObj = { re: xHat, im: 0, isComplex: false };
          state.lastEvaluated = true;
          state.errorText = '';
          return;
        } else if (act === 'digit_7') {
          const xIn = resolveStatTargetExprVal();
          const yHat = reg.predictY(xIn);
          state.lcdOverlay = null;
          resetResultFlags();
          const formatted = formatDisplayValue(yHat);
          state.lastRawExpr = `${formatDisplayValue(xIn)}ŷ`;
          state.subExpr = `${formatDisplayValue(xIn)}ŷ =`;
          state.expr = formatted;
          state.cursorPos = formatted.length;
          state.ans = yHat;
          state.lastResultObj = { re: yHat, im: 0, isComplex: false };
          state.lastEvaluated = true;
          state.errorText = '';
          return;
        }
        else return;
      }
      applyStatQueryValue(label, val);
    }
  }

  // ----------------- 光标编辑与科学求值 -----------------

  const BINARY_OPS = ['+', '−', '×', '÷', '^'];

  function endsWithBinaryOp(str) {
    if (!str) return false;
    const last = str[str.length - 1];
    return BINARY_OPS.includes(last) || str.endsWith('ʸ√') || str.endsWith('Mod') || str.endsWith('nCr') || str.endsWith('nPr');
  }

  function endsWithOperand(str) {
    if (!str) return false;
    const last = str[str.length - 1];
    return /[0-9πeiA-FMXY)²³!%°′″ʳᵍ]$/.test(last) || str.endsWith('Ans') || str.endsWith('Ran#') || str.endsWith('⁻¹');
  }

  function extractTrailingTerm(str) {
    if (!str) return null;
    if (str.endsWith(')')) {
      let depth = 0;
      for (let i = str.length - 1; i >= 0; i--) {
        if (str[i] === ')') depth++;
        else if (str[i] === '(') {
          depth--;
          if (depth === 0) return { start: i, term: str.slice(i) };
        }
      }
    }
    const m = str.match(/(Ans|Ran#|π|e|i|[A-FMXY]|(?:\d+(?:\.\d*)?|\.\d+)(?:(?:ᴇ|E)[+-]?\d+)?)$/);
    if (m) return { start: str.length - m[0].length, term: m[0] };
    return null;
  }

  function resetResultFlags() {
    state.exactMode = false;
    state.dmsMode = false;
    state.fracMode = 0;
    state.engActive = false;
    state.engShift = 0;
    state.reImShowImag = false;
    state.complexPolarOutput = false;
    state.isError = false;
    state.replayIdx = -1;
  }

  function insertAtCursor(str) {
    const pos = Math.max(0, Math.min(state.cursorPos, state.expr.length));
    if (!state.insertMode && pos < state.expr.length && str.length === 1) {
      state.expr = state.expr.slice(0, pos) + str + state.expr.slice(pos + 1);
    } else {
      state.expr = state.expr.slice(0, pos) + str + state.expr.slice(pos);
    }
    state.cursorPos = pos + str.length;
  }

  function appendDigit(d) {
    if (state.fxMode === 'BASE') {
      appendBaseChar(d);
      updateAllSciUI();
      return;
    }
    resetResultFlags();
    if (state.lastEvaluated || state.expr === '0') {
      state.expr = d;
      state.cursorPos = d.length;
      if (state.lastEvaluated) state.subExpr = '';
      state.lastEvaluated = false;
    } else {
      insertAtCursor(d);
    }
    updateAllSciUI();
  }

  function appendDot() {
    if (state.fxMode === 'BASE') { toast('BASE 进制模式仅支持整数运算'); return; }
    resetResultFlags();
    if (state.lastEvaluated) {
      state.expr = '0.';
      state.cursorPos = 2;
      state.subExpr = '';
      state.lastEvaluated = false;
      updateAllSciUI();
      return;
    }
    const left = state.expr.slice(0, state.cursorPos);
    const m = left.match(/(?:\d+(?:\.\d*)?|\.\d+)$/);
    if (m && m[0].includes('.')) return;

    if (!left || endsWithBinaryOp(left) || left.endsWith('(') || left.endsWith(',') || left.endsWith('⌟')) {
      insertAtCursor('0.');
    } else if (!/[0-9]$/.test(left)) {
      insertAtCursor('×0.');
    } else {
      insertAtCursor('.');
    }
    updateAllSciUI();
  }

  function continueBaseAfterEval() {
    if (state.fxMode === 'BASE') return state.expr;
    return 'Ans';
  }

  function appendNumericConstant(numStr) {
    resetResultFlags();
    const sVal = String(numStr);
    const formatted = Number(sVal) < 0 && !state.lastEvaluated && state.expr !== '0' && !state.expr.endsWith('(')
      ? `(${sVal})`
      : sVal;

    if (state.lastEvaluated || state.expr === '0') {
      state.expr = sVal;
      state.cursorPos = sVal.length;
      if (state.lastEvaluated) state.subExpr = '';
      state.lastEvaluated = false;
    } else {
      const left = state.expr.slice(0, state.cursorPos);
      if (endsWithOperand(left) || /\.$/.test(left)) insertAtCursor('×' + formatted);
      else insertAtCursor(sVal);
    }
    updateAllSciUI();
  }

  function appendBinaryOp(opSymbol) {
    resetResultFlags();
    if (state.lastEvaluated) {
      state.expr = continueBaseAfterEval() + opSymbol;
      state.cursorPos = state.expr.length;
      state.subExpr = '';
      state.lastEvaluated = false;
      updateAllSciUI();
      return;
    }

    const s = state.expr;
    if (state.cursorPos < s.length) {
      insertAtCursor(opSymbol);
      updateAllSciUI();
      return;
    }

    if (!s || s === '0') {
      state.expr = opSymbol === '−' ? '−' : '0' + opSymbol;
      state.cursorPos = state.expr.length;
      updateAllSciUI();
      return;
    }

    if (opSymbol === '−' && (s.endsWith('(') || s.endsWith(',') || s.endsWith('×') || s.endsWith('÷') || s.endsWith('^') || s.endsWith('ʸ√') || s.endsWith('∠') || s.endsWith('ᴇ'))) {
      insertAtCursor('−');
      updateAllSciUI();
      return;
    }
    if (s === '−') return;

    if (s.endsWith('ʸ√')) state.expr = s.slice(0, -2) + opSymbol;
    else if (s.endsWith('Mod') || s.endsWith('nCr') || s.endsWith('nPr')) state.expr = s.slice(0, -3) + opSymbol;
    else if (BINARY_OPS.includes(s[s.length - 1])) {
      if (s.length >= 2 && s[s.length - 1] === '−' && (BINARY_OPS.includes(s[s.length - 2]) || s[s.length - 2] === '(')) return;
      state.expr = s.slice(0, -1) + opSymbol;
    } else {
      state.expr += opSymbol;
    }
    state.cursorPos = state.expr.length;
    updateAllSciUI();
  }

  function appendTokenOrFunc(tokenStr, isOperandStart) {
    resetResultFlags();
    if (state.lastEvaluated) {
      state.expr = tokenStr;
      state.cursorPos = tokenStr.length;
      state.subExpr = '';
      state.lastEvaluated = false;
    } else if (state.expr === '0' && isOperandStart) {
      state.expr = tokenStr;
      state.cursorPos = tokenStr.length;
    } else {
      const left = state.expr.slice(0, state.cursorPos);
      if (/^[0-9]/.test(tokenStr) && /[0-9.]$/.test(left)) {
        insertAtCursor('×' + tokenStr);
      } else {
        insertAtCursor(tokenStr);
      }
    }
    updateAllSciUI();
  }

  function appendPostfix(suffix) {
    resetResultFlags();
    if (state.lastEvaluated) {
      state.expr = continueBaseAfterEval();
      state.cursorPos = state.expr.length;
      state.lastEvaluated = false;
      state.subExpr = '';
    }
    const left = state.expr.slice(0, state.cursorPos);
    if (!endsWithOperand(left) && state.expr !== '0') {
      toast('请先输入数值再使用该运算');
      return;
    }
    insertAtCursor(suffix);
    updateAllSciUI();
  }

  function handleExpSci() {
    resetResultFlags();
    if (state.lastEvaluated) {
      state.expr = `${continueBaseAfterEval()}×10^`;
      state.cursorPos = state.expr.length;
      state.lastEvaluated = false;
      state.subExpr = '';
      updateAllSciUI();
      return;
    }
    const left = state.expr.slice(0, state.cursorPos);
    if (state.expr === '0' || !left || endsWithBinaryOp(left) || left.endsWith('(') || left.endsWith(',')) {
      if (state.expr === '0') {
        state.expr = '1ᴇ';
        state.cursorPos = 2;
      } else {
        insertAtCursor('1ᴇ');
      }
    } else if (/[0-9]$/.test(left)) {
      insertAtCursor('ᴇ');
    } else if (endsWithOperand(left)) {
      insertAtCursor('×10^');
    } else {
      appendTokenOrFunc('10^(', true);
      return;
    }
    updateAllSciUI();
  }

  function handleNegate() {
    resetResultFlags();
    if (state.lastEvaluated) {
      state.lastEvaluated = false;
      state.subExpr = '';
      state.expr = '−';
      state.cursorPos = 1;
      updateAllSciUI();
      return;
    }
    if (state.fxMode === 'BASE') {
      const left = state.expr.slice(0, state.cursorPos);
      const right = state.expr.slice(state.cursorPos);
      if (state.expr === '0' || !state.expr) {
        state.expr = '−';
        state.cursorPos = 1;
      } else if (state.expr === '−') {
        state.expr = '0';
        state.cursorPos = 1;
      } else if (!left || /[+−×÷(]$/.test(left)) {
        insertAtCursor('−');
      } else {
        const mWrap = left.match(/^(.*)\(−([0-9A-Fa-f]+)\)$/);
        const mHeadNeg = left.match(/^−([0-9A-Fa-f]+)$/);
        const mTail = left.match(/^(.*?)([0-9A-Fa-f]+)$/);
        if (mWrap) {
          const nextLeft = mWrap[1] + mWrap[2];
          state.expr = nextLeft + right;
          state.cursorPos = nextLeft.length;
        } else if (mHeadNeg && !right) {
          state.expr = mHeadNeg[1];
          state.cursorPos = state.expr.length;
        } else if (mTail) {
          const nextLeft = mTail[1] + `(−${mTail[2]})`;
          state.expr = nextLeft + right;
          state.cursorPos = nextLeft.length;
        } else {
          insertAtCursor('−');
        }
      }
      updateAllSciUI();
      return;
    }
    if (state.expr === '0' || !state.expr) {
      state.expr = '−';
      state.cursorPos = 1;
      updateAllSciUI();
      return;
    }
    if (state.expr === '−') {
      state.expr = '0';
      state.cursorPos = 1;
      updateAllSciUI();
      return;
    }
    const left = state.expr.slice(0, state.cursorPos);
    if (!left || endsWithBinaryOp(left) || left.endsWith('(') || left.endsWith(',') || left.endsWith('ᴇ') || left.endsWith('ʸ√') || left.endsWith('∠')) {
      insertAtCursor('−');
      updateAllSciUI();
      return;
    }
    const trailing = extractTrailingTerm(left);
    if (trailing && trailing.start > 0 && left.slice(trailing.start - 2, trailing.start) === '(−') {
      const removed = left.slice(0, trailing.start - 2) + trailing.term;
      state.expr = removed + state.expr.slice(state.cursorPos);
      state.cursorPos = removed.length;
      updateAllSciUI();
      return;
    }
    if (trailing) {
      const wrapped = left.slice(0, trailing.start) + `(−${trailing.term})`;
      state.expr = wrapped + state.expr.slice(state.cursorPos);
      state.cursorPos = wrapped.length;
    } else {
      insertAtCursor('−');
    }
    updateAllSciUI();
  }

  function handleBackspace() {
    const wasError = state.isError;
    resetResultFlags();
    if (wasError) {
      state.errorText = '';
      state.lastEvaluated = false;
      state.subExpr = '';
      state.cursorPos = state.expr.length;
    } else if (state.lastEvaluated) {
      state.lastEvaluated = false;
      state.subExpr = '';
      state.expr = state.lastRawExpr || state.expr;
      state.cursorPos = state.expr.length;
    }
    if (state.cursorPos <= 0) {
      updateAllSciUI();
      return;
    }

    const left = state.expr.slice(0, state.cursorPos);
    const right = state.expr.slice(state.cursorPos);
    const multiSuffixes = [
      'sinh⁻¹(', 'cosh⁻¹(', 'tanh⁻¹(', 'sin⁻¹(', 'cos⁻¹(', 'tan⁻¹(',
      'logBase(', 'Conjg(', 'sinh(', 'cosh(', 'tanh(', 'log₂(', 'Ran#',
      'Pol(', 'Rec(', 'Abs(', 'abs(', 'arg(', 'Rnd(', 'sin(', 'cos(', 'tan(',
      'Ans', 'Mod', 'nCr', 'nPr', 'ln(', 'log(', '10^(', 'e^(', 'ʸ√', '√(', '∛(', '⁻¹'
    ];
    for (let i = 0; i < multiSuffixes.length; i++) {
      const suf = multiSuffixes[i];
      if (left.endsWith(suf)) {
        const nextLeft = left.slice(0, -suf.length);
        state.expr = (nextLeft + right) || '0';
        state.cursorPos = nextLeft.length || (state.expr === '0' ? 1 : 0);
        updateAllSciUI();
        return;
      }
    }
    const nextLeft = left.slice(0, -1);
    state.expr = (nextLeft + right) || '0';
    state.cursorPos = nextLeft.length || (state.expr === '0' ? 1 : 0);
    updateAllSciUI();
  }

  function handleClear() {
    state.expr = '0';
    state.cursorPos = 1;
    state.subExpr = '';
    state.lastEvaluated = false;
    state.isError = false;
    state.errorText = '';
    state.lcdOverlay = null;
    state.promptBuffer = '';
    state.promptBrowseIdx = -1;
    resetResultFlags();
    updateAllSciUI();
  }

  function evalExpressionRaw(exprStr, captureVars) {
    const ctx = {
      angleMode: state.settings.angleMode,
      ans: state.ans,
      vars: state.vars,
      outVars: captureVars ? state.vars : null,
      formatMode: state.settings.formatMode,
      fixDigits: state.settings.fixDigits
    };
    const isCmplx = state.fxMode === 'CMPLX' || /(?:^|[^a-zA-Z])i(?![a-zA-Z])|∠|Conjg|arg\(/i.test(exprStr);
    if (isCmplx) {
      const c = Engine.evaluateComplex(exprStr, ctx);
      return c.isComplex
        ? { re: c.re, im: c.im, isComplex: true, formatted: c.formatted, sig3: c.sig3 }
        : { re: c.re, im: 0, isComplex: false, formatted: formatDisplayValue(c.re), sig3: Engine.formatNumber(c.re, { mode: 'SIG3', sigDigits: 3 }) };
    }
    const num = Engine.evaluate(exprStr, ctx);
    return {
      re: num,
      im: 0,
      isComplex: false,
      formatted: formatDisplayValue(num),
      sig3: Engine.formatNumber(num, { mode: 'SIG3', sigDigits: 3 })
    };
  }

  function evaluateCurrent(saveToHistory) {
    if (state.fxMode === 'BASE') return evaluateBaseCurrent(saveToHistory);
    if (!Engine) return null;
    try {
      const rawExpr = state.expr;
      const res = evalExpressionRaw(rawExpr, !!saveToHistory);
      const formatted = res.isComplex
        ? Engine.formatComplexNumber(res.re, res.im, {
            mode: state.settings.formatMode,
            fixDigits: state.settings.fixDigits,
            sigDigits: 3,
            engShift: state.engShift
          })
        : formatDisplayValue(res.re);
      const exactForm = res.isComplex ? null : Engine.toExactForm(res.re);

      if (saveToHistory) {
        saveVars();
        state.lastRawExpr = rawExpr;
        state.subExpr = `${rawExpr} =`;
        state.ans = res.isComplex ? { re: res.re, im: res.im } : res.re;
        state.lastResultObj = { re: res.re, im: res.im, isComplex: res.isComplex };
        state.expr = formatted;
        state.cursorPos = formatted.length;
        state.lastEvaluated = true;
        state.isError = false;
        state.errorText = '';
        state.exactMode = false;
        state.dmsMode = false;
        state.fracMode = 0;
        if (!res.isComplex && rawExpr.includes('⌟')) {
          const mixedFrac = Engine.toMixedFraction(res.re);
          if (mixedFrac && mixedFrac.includes('⌟')) state.fracMode = 1;
        }
        state.engActive = false;
        state.engShift = 0;
        state.reImShowImag = false;
        state.complexPolarOutput = false;
        state.memoryHasValue = state.vars.M !== 0;

        if (!res.isComplex && /\b(?:Pol|Rec)\(/i.test(rawExpr)) {
          toast(`已存入 X = ${formatDisplayValue(state.vars.X)}, Y = ${formatDisplayValue(state.vars.Y)}（Inv+M− 可读取）`);
        }

        if (!state.history.length || state.history[0].expr !== rawExpr || state.history[0].resultText !== formatted) {
          state.history.unshift({
            id: Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            expr: rawExpr,
            resultText: formatted,
            resultNum: res.re,
            resultIm: res.im,
            isComplex: res.isComplex,
            exactText: exactForm && exactForm !== formatted ? exactForm : null,
            angleMode: state.settings.angleMode,
            ts: Date.now()
          });
          if (state.history.length > MAX_HISTORY) state.history.length = MAX_HISTORY;
          saveHistory();
        }
        updateAllSciUI();
      }
      return res;
    } catch (err) {
      if (saveToHistory) {
        state.isError = true;
        state.errorText = err && err.message ? err.message : 'Math Error';
        state.lastEvaluated = false;
        updateAllSciUI();
      }
      return null;
    }
  }

  function getActiveValueForStore() {
    if (state.isError) return null;
    if (state.lastEvaluated) {
      return state.lastResultObj.isComplex ? { re: state.lastResultObj.re, im: state.lastResultObj.im } : state.lastResultObj.re;
    }
    try {
      const r = evalExpressionRaw(state.expr, false);
      return r.isComplex ? { re: r.re, im: r.im } : r.re;
    } catch (e) {
      return null;
    }
  }

  function storeToVar(varName) {
    const val = getActiveValueForStore();
    if (val === null) { toast('当前算式无效，无法存入变量'); return; }
    const rawExpr = state.lastEvaluated ? (state.lastRawExpr || state.expr) : state.expr;
    const formatted = formatDisplayValue(val);
    state.vars[varName] = val;
    if (varName === 'M') state.memoryHasValue = val !== 0;
    resetResultFlags();
    state.ans = val;
    state.lastResultObj = (val && typeof val === 'object' && typeof val.re === 'number')
      ? { re: val.re, im: val.im || 0, isComplex: isComplexValObj(val) }
      : { re: val, im: 0, isComplex: false };
    state.lastRawExpr = `${rawExpr} → ${varName}`;
    state.subExpr = `${rawExpr} → ${varName}`;
    state.expr = formatted;
    state.cursorPos = formatted.length;
    state.lastEvaluated = true;
    state.errorText = '';
    saveVars();
    toast(`已存入 ${varName} = ${formatted}`);
    updateAllSciUI();
  }

  function recallFromVar(varName) {
    const val = state.vars[varName] !== undefined ? state.vars[varName] : 0;
    const formatted = formatDisplayValue(val);
    if (state.expr === '0' || state.lastEvaluated || state.isError) {
      resetResultFlags();
      state.lastRawExpr = varName;
      state.subExpr = `${varName} =`;
      state.ans = val;
      state.lastResultObj = (val && typeof val === 'object' && typeof val.re === 'number')
        ? { re: val.re, im: val.im || 0, isComplex: isComplexValObj(val) }
        : { re: val, im: 0, isComplex: false };
      state.expr = formatted;
      state.cursorPos = formatted.length;
      state.lastEvaluated = true;
      state.errorText = '';
      updateAllSciUI();
    } else {
      appendTokenOrFunc(varName, true);
    }
    toast(`读取 ${varName} = ${formatted}`);
  }

  function clearMemory() {
    state.vars.M = 0;
    state.memoryHasValue = false;
    saveVars();
    updateAllSciUI();
    toast('已清除内存 M (MC)');
  }

  function clearAllVariables() {
    state.vars = emptyVars();
    state.memoryHasValue = false;
    saveVars();
    updateAllSciUI();
    toast('已清空全部变量 A–F, X, Y, M');
  }

  function resetDefaultPrograms() {
    state.programs = defaultProgramsClone();
    savePrograms();
    updateKeyDynamicLabels();
    toast('已恢复 P1–P4 默认 DSE 程序');
  }

  // ----------------- 显示形态切换 -----------------

  function ensureEvaluated() {
    if (state.lastEvaluated) return true;
    return !!evaluateCurrent(true);
  }

  function toggleSD() {
    if (state.fxMode === 'BASE') { toast('进制模式下请使用 HEX / BIN / OCT / DEC 切换'); return; }
    if (!ensureEvaluated()) return;
    if (state.lastResultObj.isComplex) { toast('复数模式下请使用 Inv + = (Re⇔Im) 切换实部/虚部'); return; }
    const exact = Engine.toExactForm(state.lastResultObj.re);
    if (!exact || exact === formatDisplayValue(state.lastResultObj.re)) {
      toast('当前结果无更简分数或根式精确形式');
      return;
    }
    state.dmsMode = false;
    state.fracMode = 0;
    state.engActive = false;
    state.exactMode = !state.exactMode;
    renderLcdScreen();
  }

  function toggleFracCycle(forceImproper) {
    if (state.fxMode === 'BASE') return;
    if (!ensureEvaluated()) return;
    if (state.lastResultObj.isComplex) { toast('复数暂不支持带分数形式'); return; }
    const mixed = Engine.toMixedFraction(state.lastResultObj.re);
    const imp = Engine.toImproperFraction(state.lastResultObj.re);
    if (!mixed && !imp) { toast('当前数值无有理分数逼近'); return; }
    state.exactMode = false;
    state.dmsMode = false;
    state.engActive = false;
    if (forceImproper) state.fracMode = state.fracMode === 2 ? 1 : 2;
    else state.fracMode = state.fracMode === 0 ? 1 : 0;
    renderLcdScreen();
  }

  function toggleDMS() {
    if (state.fxMode === 'BASE') return;
    if (!ensureEvaluated()) return;
    if (state.lastResultObj.isComplex) { toast('复数暂不支持度分秒格式'); return; }
    state.exactMode = false;
    state.fracMode = 0;
    state.engActive = false;
    state.dmsMode = !state.dmsMode;
    renderLcdScreen();
  }

  function shiftEng(delta) {
    if (state.fxMode === 'BASE') return;
    if (!ensureEvaluated()) return;
    if (state.lastResultObj.isComplex) { toast('复数暂不支持 ENG 工程平移'); return; }
    state.exactMode = false;
    state.fracMode = 0;
    state.dmsMode = false;
    if (!state.engActive) {
      state.engActive = true;
      state.engShift = 0;
    } else {
      state.engShift += delta;
    }
    renderLcdScreen();
  }

  function toggleReIm() {
    if (!ensureEvaluated()) return;
    if (!state.lastResultObj.isComplex) { toast('当前结果为实数 (虚部 = 0)'); return; }
    state.complexPolarOutput = false;
    state.reImShowImag = !state.reImShowImag;
    renderLcdScreen();
  }

  function navigateHistoryReplay(dir) {
    if (!state.history.length) { toast('暂无历史计算记录'); return; }
    if (state.replayIdx === -1) {
      if (dir > 0 && state.lastEvaluated && state.history.length > 1 && state.history[0].expr === state.lastRawExpr) {
        state.replayIdx = 1;
      } else {
        state.replayIdx = 0;
      }
    } else {
      state.replayIdx = Math.max(0, Math.min(state.history.length - 1, state.replayIdx + dir));
    }
    const item = state.history[state.replayIdx];
    if (!item) return;
    state.expr = item.expr;
    state.cursorPos = item.expr.length;
    state.subExpr = `${item.expr} =`;
    state.lastRawExpr = item.expr;
    state.lastResultObj = { re: item.resultNum, im: item.resultIm || 0, isComplex: !!item.isComplex };
    state.lastEvaluated = true;
    state.isError = false;
    renderLcdScreen();
  }

  const BASE_ALLOWED_ACTIONS = new Set([
    'clear', 'on_reset', 'ac_off', 'backspace', 'toggle_ins', 'equals',
    'op_add', 'op_sub', 'op_mul', 'op_div', 'lparen', 'rparen', 'negate',
    'mode_menu', 'clr_menu', 'prog_run_menu', 'open_prgm_menu', 'open_prgm_mode',
    'fml_prompt', 'const_prompt', 'base_hex', 'base_bin', 'base_oct', 'base_dec',
    'toggle_sto', 'toggle_rcl', 'toggle_angle'
  ]);

  function handleAction(action) {
    if (!action) return;

    if (action.startsWith('digit_')) {
      appendDigit(action.slice(6));
      return;
    }

    if (state.fxMode === 'BASE' && !BASE_ALLOWED_ACTIONS.has(action)) {
      toast('BASE 进制模式仅支持整数与 + − × ÷ 括号运算');
      return;
    }

    switch (action) {
      case 'dot': appendDot(); break;
      case 'clear': handleClear(); break;
      case 'on_reset':
        if (state.activeProgramSession) stopProgramSession();
        if (state.activeFmlSession) state.activeFmlSession = null;
        handleClear();
        break;
      case 'ac_off':
        if (state.activeProgramSession) stopProgramSession();
        if (state.activeFmlSession) state.activeFmlSession = null;
        handleClear();
        toast('计算器已复位待机');
        break;
      case 'backspace': handleBackspace(); break;
      case 'toggle_ins':
        state.insertMode = !state.insertMode;
        toast(state.insertMode ? '已切回插入模式 (INS)' : '已切至覆写模式 (OVR)');
        renderLcdScreen();
        break;
      case 'equals': evaluateCurrent(true); break;
      case 'op_add': appendBinaryOp('+'); break;
      case 'op_sub': appendBinaryOp('−'); break;
      case 'op_mul': appendBinaryOp('×'); break;
      case 'op_div': appendBinaryOp('÷'); break;
      case 'power': appendBinaryOp('^'); break;
      case 'yroot': appendBinaryOp('ʸ√'); break;
      case 'mod': appendBinaryOp('Mod'); break;
      case 'nCr': appendBinaryOp('nCr'); break;
      case 'nPr': appendBinaryOp('nPr'); break;
      case 'lparen': appendTokenOrFunc('(', true); break;
      case 'rparen': appendTokenOrFunc(')', false); break;
      case 'comma': appendTokenOrFunc(', ', false); break;
      case 'const_pi': appendTokenOrFunc('π', true); break;
      case 'const_e': appendTokenOrFunc('e', true); break;
      case 'const_i': appendTokenOrFunc('i', true); break;
      case 'ans': appendTokenOrFunc('Ans', true); break;
      case 'ran_num': appendTokenOrFunc('Ran#', true); break;
      case 'frac_sep':
        if (state.lastEvaluated) toggleFracCycle(false);
        else appendTokenOrFunc('⌟', false);
        break;
      case 'toggle_dc': toggleFracCycle(true); break;
      case 'toggle_sd': toggleSD(); break;
      case 'dms_input':
        if (state.lastEvaluated) toggleDMS();
        else appendTokenOrFunc('°', false);
        break;
      case 'toggle_dms': toggleDMS(); break;
      case 'eng_fwd': shiftEng(1); break;
      case 'eng_back': shiftEng(-1); break;
      case 're_im_toggle': toggleReIm(); break;
      case 'toggle_polar_complex':
        if (!ensureEvaluated()) return;
        state.reImShowImag = false;
        state.complexPolarOutput = !state.complexPolarOutput;
        renderLcdScreen();
        break;
      case 'drg_menu':
        state.lcdOverlay = 'DRG_MENU';
        updateAllSciUI();
        break;
      case 'square': appendPostfix('²'); break;
      case 'cube': appendPostfix('³'); break;
      case 'reciprocal': appendPostfix('⁻¹'); break;
      case 'fact': appendPostfix('!'); break;
      case 'percent': appendPostfix('%'); break;
      case 'exp_sci': handleExpSci(); break;
      case 'negate': handleNegate(); break;
      case 'sqrt': appendTokenOrFunc('√(', true); break;
      case 'cbrt': appendTokenOrFunc('∛(', true); break;
      case 'abs': appendTokenOrFunc('Abs(', true); break;
      case 'conjg': appendTokenOrFunc('Conjg(', true); break;
      case 'ln': appendTokenOrFunc('ln(', true); break;
      case 'log': appendTokenOrFunc('log(', true); break;
      case 'exp_e': appendTokenOrFunc('e^(', true); break;
      case 'pow10': appendTokenOrFunc('10^(', true); break;
      case 'sin': appendTokenOrFunc('sin(', true); break;
      case 'cos': appendTokenOrFunc('cos(', true); break;
      case 'tan': appendTokenOrFunc('tan(', true); break;
      case 'asin': appendTokenOrFunc('sin⁻¹(', true); break;
      case 'acos': appendTokenOrFunc('cos⁻¹(', true); break;
      case 'atan': appendTokenOrFunc('tan⁻¹(', true); break;
      case 'sinh': appendTokenOrFunc('sinh(', true); break;
      case 'cosh': appendTokenOrFunc('cosh(', true); break;
      case 'tanh': appendTokenOrFunc('tanh(', true); break;
      case 'asinh': appendTokenOrFunc('sinh⁻¹(', true); break;
      case 'acosh': appendTokenOrFunc('cosh⁻¹(', true); break;
      case 'atanh': appendTokenOrFunc('tanh⁻¹(', true); break;
      case 'pol': appendTokenOrFunc('Pol(', true); break;
      case 'rec': appendTokenOrFunc('Rec(', true); break;
      case 'rnd_result':
        if (state.lastEvaluated && !state.lastResultObj.isComplex) {
          state.expr = `Rnd(${state.lastResultObj.re})`;
          state.cursorPos = state.expr.length;
          state.lastEvaluated = false;
          evaluateCurrent(true);
        } else {
          appendTokenOrFunc('Rnd(', true);
        }
        break;
      case 'toggle_hyp':
        state.hypActive = !state.hypActive;
        updateAllSciUI();
        break;
      case 'toggle_sto':
        state.stoActive = !state.stoActive;
        state.rclActive = false;
        updateAllSciUI();
        break;
      case 'toggle_rcl':
        state.rclActive = !state.rclActive;
        state.stoActive = false;
        updateAllSciUI();
        break;
      case 'mr':
        recallFromVar('M');
        break;
      case 'toggle_angle': {
        const idx = ANGLE_ORDER.indexOf(state.settings.angleMode);
        const next = ANGLE_ORDER[(idx + 1) % ANGLE_ORDER.length];
        updateSettings({ angleMode: next });
        toast(`角度单位：${next}`);
        break;
      }
      case 'mode_menu': {
        const order = ['MODE_1', 'MODE_2', 'MODE_3', 'MODE_4'];
        const curIdx = order.indexOf(state.lcdOverlay);
        state.lcdOverlay = curIdx === -1 ? 'MODE_1' : order[(curIdx + 1) % order.length];
        updateAllSciUI();
        break;
      }
      case 'clr_menu':
        state.lcdOverlay = 'CLR_MENU';
        updateAllSciUI();
        break;
      case 'fml_prompt':
        state.lcdOverlay = 'FML_PROMPT';
        state.promptBuffer = '';
        state.promptBrowseIdx = -1;
        updateAllSciUI();
        break;
      case 'const_prompt':
        state.lcdOverlay = 'CONST_PROMPT';
        state.promptBuffer = '';
        state.promptBrowseIdx = -1;
        updateAllSciUI();
        break;
      case 'prog_run_menu':
        state.lcdOverlay = 'PROG_MENU';
        updateAllSciUI();
        break;
      case 'open_prgm_menu':
      case 'open_prgm_mode':
        state.lcdOverlay = 'PRGM_MENU';
        updateAllSciUI();
        break;
      case 'open_s_sum':
      case 'open_stats':
        if (state.fxMode !== 'SD' && state.fxMode !== 'REG') {
          toast('请先通过 MODE → 4(SD) 或 5(REG) 进入统计模式');
          return;
        }
        state.lcdOverlay = 'S_SUM_MENU';
        updateAllSciUI();
        break;
      case 'open_s_var':
        if (state.fxMode !== 'SD' && state.fxMode !== 'REG') {
          toast('请先通过 MODE → 4(SD) 或 5(REG) 进入统计模式');
          return;
        }
        state.lcdOverlay = 'S_VAR_MENU';
        updateAllSciUI();
        break;
      case 'base_hex': handleBaseRadixSwitch(16); break;
      case 'base_bin': handleBaseRadixSwitch(2); break;
      case 'base_oct': handleBaseRadixSwitch(8); break;
      case 'base_dec': handleBaseRadixSwitch(10); break;
      case 'mplus':
        if (state.fxMode === 'SD' || state.fxMode === 'REG') {
          addStatsEntryFromExpr();
          updateAllSciUI();
          break;
        }
        // fallthrough
      case 'mminus': {
        if (action === 'mminus' && (state.fxMode === 'SD' || state.fxMode === 'REG')) {
          removeLastStatsEntry();
          updateAllSciUI();
          break;
        }
        const rawExpr = state.lastEvaluated ? (state.lastRawExpr || state.expr) : state.expr;
        const v = getActiveValueForStore();
        if (v === null || isComplexValObj(v)) {
          toast('仅支持将实数加入独立内存 M');
          return;
        }
        const numV = (v && typeof v === 'object' && typeof v.re === 'number') ? v.re : v;
        const curM = typeof state.vars.M === 'number' ? state.vars.M : 0;
        const rawNextM = action === 'mplus' ? curM + numV : curM - numV;
        const scale = Math.max(Math.abs(curM), Math.abs(numV));
        state.vars.M = Engine.cleanFloat(scale > 0 && Math.abs(rawNextM) < 1e-13 * scale ? 0 : rawNextM);
        state.memoryHasValue = state.vars.M !== 0;
        const opTag = action === 'mplus' ? 'M+' : 'M−';
        const formatted = formatDisplayValue(numV);
        resetResultFlags();
        state.ans = numV;
        state.lastResultObj = { re: numV, im: 0, isComplex: false };
        state.lastRawExpr = `${rawExpr} ${opTag}`;
        state.subExpr = `${rawExpr} ${opTag}`;
        state.expr = formatted;
        state.cursorPos = formatted.length;
        state.lastEvaluated = true;
        state.errorText = '';
        saveVars();
        updateAllSciUI();
        toast(`${opTag} 成功，当前 M = ${formatDisplayValue(state.vars.M)}`);
        break;
      }
      case 'mc':
        clearMemory();
        break;
      default:
        break;
    }
  }

  // ----------------- P1–P4 程序运行 -----------------

  function startProgramInCalc(slot) {
    if (!ProgEngine) return;
    const prog = state.programs[slot];
    if (!prog) return;
    state.lcdOverlay = null;
    state.activeFmlSession = null;
    if (state.fxMode === 'BASE' || state.fxMode === 'SD' || state.fxMode === 'REG') {
      state.fxMode = 'COMP';
    }
    state.activeProgramSlot = slot;
    state.activeProgramSession = ProgEngine.createSession(prog, { angleMode: state.settings.angleMode });
    state.progInputExpr = '';
    state.activeProgramState = ProgEngine.stepSession(state.activeProgramSession);
    handleProgramStepOutcome();
    updateAllSciUI();
  }

  function appendProgPromptToken(tok) {
    state.progInputExpr += tok;
  }

  function handleActiveProgramHardwareKey(keyDef) {
    const st = state.activeProgramState;
    if (!st) return false;

    if (st.status === 'done' || st.status === 'error') {
      stopProgramSession();
      if (keyDef.action === 'clear' || keyDef.action === 'on_reset') {
        clearOneShotModifiers();
        toast('已退出程序运行');
        return true;
      }
      return false;
    }

    const isShift = state.shiftActive;
    const act = isShift ? resolveShiftAction(keyDef) : keyDef.action;
    clearOneShotModifiers();

    if (act === 'clear' || act === 'on_reset') {
      stopProgramSession();
      toast('已退出程序运行');
      return true;
    }

    if (st.status === 'output') {
      if (act === 'equals') {
        state.activeProgramState = ProgEngine.stepSession(state.activeProgramSession);
        handleProgramStepOutcome();
        return true;
      }
      return true;
    }

    if (st.status === 'input') {
      if (act.startsWith('digit_')) { appendProgPromptToken(act.slice(6)); return true; }
      if (act === 'dot') { appendProgPromptToken('.'); return true; }
      if (act === 'negate' || act === 'op_sub') { appendProgPromptToken('−'); return true; }
      if (act === 'op_add') { appendProgPromptToken('+'); return true; }
      if (act === 'op_mul') { appendProgPromptToken('×'); return true; }
      if (act === 'op_div') { appendProgPromptToken('÷'); return true; }
      if (act === 'lparen') { appendProgPromptToken('('); return true; }
      if (act === 'rparen') { appendProgPromptToken(')'); return true; }
      if (act === 'sqrt') { appendProgPromptToken('√('); return true; }
      if (act === 'const_pi') { appendProgPromptToken('π'); return true; }
      if (act === 'frac_sep') { appendProgPromptToken('⌟'); return true; }
      if (act === 'exp_sci') { appendProgPromptToken('ᴇ'); return true; }
      if (act === 'ans') { appendProgPromptToken('Ans'); return true; }
      if (act === 'backspace') {
        state.progInputExpr = state.progInputExpr.slice(0, -1);
        return true;
      }
      if (act === 'equals') {
        submitProgramInput(state.progInputExpr || '0');
        return true;
      }
      return true;
    }
    return false;
  }

  function submitProgramInput(rawStr) {
    if (!state.activeProgramSession) return;
    state.activeProgramState = ProgEngine.stepSession(state.activeProgramSession, rawStr);
    state.progInputExpr = '';
    handleProgramStepOutcome();
    updateAllSciUI();
  }

  function handleProgramStepOutcome() {
    const st = state.activeProgramState;
    if (!st || !state.activeProgramSession) return;

    if (st.status === 'output' && st.output) {
      state.lastResultObj = { re: st.output.re, im: st.output.im, isComplex: st.output.isComplex };
      state.lastEvaluated = true;
      state.isError = false;
      state.subExpr = `P${state.activeProgramSlot + 1} · ${st.output.label} =`;
      state.expr = st.output.formatted;
      state.cursorPos = state.expr.length;
    } else if (st.status === 'done') {
      VAR_NAMES.forEach((k) => {
        if (state.activeProgramSession.vars[k] !== undefined) state.vars[k] = state.activeProgramSession.vars[k];
      });
      state.memoryHasValue = state.vars.M !== 0;
      saveVars();
      if (st.outputs && st.outputs.length) {
        const last = st.outputs[st.outputs.length - 1];
        state.ans = last.isComplex ? { re: last.re, im: last.im } : last.re;
        state.lastResultObj = { re: last.re, im: last.im, isComplex: last.isComplex };
        state.lastEvaluated = true;
        state.subExpr = `P${state.activeProgramSlot + 1} 运行完成 · ${last.label} =`;
        state.expr = last.formatted;
      }
      toast(`程序 P${state.activeProgramSlot + 1} 执行完毕`);
    } else if (st.status === 'error') {
      state.isError = true;
      state.errorText = st.message || 'Runtime Error';
    }
  }

  function stopProgramSession() {
    state.activeProgramSession = null;
    state.activeProgramState = null;
    state.activeProgramSlot = -1;
    state.progInputExpr = '';
    updateAllSciUI();
  }

  // ----------------- 顶部状态栏 & 开放式显示区渲染 -----------------

  function renderStatusBar() {
    const modeEl = document.getElementById('badge-fx-mode');
    const angleEl = document.getElementById('badge-angle-mode');
    const fmtEl = document.getElementById('badge-format-mode');
    const modWrap = document.getElementById('sci-mod-badges');
    const ctxWrap = document.getElementById('sci-context-bar');

    if (modeEl) modeEl.textContent = state.fxMode;
    if (angleEl) angleEl.textContent = state.settings.angleMode;
    if (fmtEl) {
      const m = state.settings.formatMode;
      fmtEl.textContent = m === 'FIX' ? `FIX ${state.settings.fixDigits}` : (FORMAT_LABELS[m] || 'NORM');
    }

    if (modWrap) {
      const chips = [];
      if (state.shiftActive) chips.push('<span class="sci-mod-badge is-shift">Inv</span>');
      if (state.alphaActive) chips.push('<span class="sci-mod-badge is-alpha">ALPHA</span>');
      if (state.hypActive) chips.push('<span class="sci-mod-badge is-hyp">HYP</span>');
      if (state.stoActive) chips.push('<span class="sci-mod-badge is-alpha">STO</span>');
      if (state.rclActive) chips.push('<span class="sci-mod-badge is-alpha">RCL</span>');
      if (state.memoryHasValue || state.vars.M !== 0) {
        chips.push(`<span class="sci-mod-badge is-mem">M=${escHtml(formatDisplayValue(state.vars.M))}</span>`);
      }
      if (state.activeProgramSession) chips.push(`<span class="sci-mod-badge is-prgm">P${state.activeProgramSlot + 1}</span>`);
      modWrap.innerHTML = chips.join('');
    }

    if (ctxWrap) {
      if (state.fxMode === 'BASE') {
        const baseBtns = [10, 16, 2, 8].map((r) => `
          <button type="button" class="sci-ctx-btn ${state.baseRadix === r ? 'active' : ''}" data-ctx-base="${r}">${BASE_LABELS[r]}</button>
        `).join('');
        const hexBtns = state.baseRadix === 16
          ? HEX_ALPHA_VARS.map((h) => `<button type="button" class="sci-ctx-btn is-hex" data-ctx-hex="${h}">${h}</button>`).join('')
          : '';
        const bitBtns = ['and', 'or', 'xor', 'Not', 'Neg'].map((op) => `
          <button type="button" class="sci-ctx-btn" data-ctx-base-op="${op}">${op}</button>
        `).join('');
        ctxWrap.innerHTML = baseBtns + hexBtns + bitBtns;
      } else if (state.fxMode === 'CMPLX') {
        const tokBtns = [
          { label: 'i', tok: 'i' },
          { label: '∠', tok: '∠' },
          { label: 'arg', tok: 'arg(' },
          { label: 'Conjg', tok: 'Conjg(' },
          { label: '|z|', tok: 'Abs(' }
        ].map((item) => `<button type="button" class="sci-ctx-btn" data-ctx-cmplx-tok="${item.tok}">${item.label}</button>`).join('');
        const actBtns = `
          <button type="button" class="sci-ctx-btn ${state.reImShowImag ? 'active' : ''}" data-ctx-act="re_im_toggle">Re⇔Im</button>
          <button type="button" class="sci-ctx-btn ${state.complexPolarOutput ? 'active' : ''}" data-ctx-act="toggle_polar_complex">r∠θ</button>
        `;
        ctxWrap.innerHTML = tokBtns + actBtns;
      } else if (state.fxMode === 'SD' || state.fxMode === 'REG') {
        const count = state.fxMode === 'SD'
          ? state.sdData.reduce((s, r) => s + r.freq, 0)
          : state.regData.length;
        ctxWrap.innerHTML = `
          <span class="sci-ctx-stat">${state.fxMode} n=${count}</span>
          <button type="button" class="sci-ctx-btn" data-ctx-act="mplus">M+ 录入</button>
          <button type="button" class="sci-ctx-btn" data-ctx-act="mminus">M− 撤销</button>
          <button type="button" class="sci-ctx-btn" data-ctx-act="open_s_sum">S-SUM</button>
          <button type="button" class="sci-ctx-btn" data-ctx-act="open_s_var">S-VAR</button>
        `;
      } else {
        ctxWrap.innerHTML = '';
      }
    }
  }

  function computeActiveDisplayString() {
    if (state.isError) return state.errorText;
    if (state.fxMode === 'BASE') return state.expr;
    if ((state.fxMode === 'SD' || state.fxMode === 'REG') && state.expr.startsWith('n = ')) return state.expr;
    if (!state.lastEvaluated) return state.expr;

    const r = state.lastResultObj;
    if (r.isComplex || (state.fxMode === 'CMPLX' && state.complexPolarOutput)) {
      if (state.reImShowImag) return `${formatDisplayValue(r.im)}i`;
      if (state.complexPolarOutput) {
        const mod = Engine.cleanFloat(Math.hypot(r.re, r.im));
        const rad = Math.atan2(r.im, r.re);
        const mode = state.settings.angleMode;
        const argVal = Engine.cleanFloat(mode === 'RAD' ? rad : mode === 'GRA' ? (rad * 200) / Math.PI : (rad * 180) / Math.PI);
        const unit = mode === 'RAD' ? ' rad' : mode === 'GRA' ? ' grad' : '°';
        return `${formatDisplayValue(mod)} ∠ ${formatDisplayValue(argVal)}${unit}`;
      }
      return Engine.formatComplexNumber(r.re, r.im, {
        mode: state.settings.formatMode,
        fixDigits: state.settings.fixDigits,
        sigDigits: 3
      });
    }
    if (state.fracMode === 1) return Engine.toMixedFraction(r.re) || formatDisplayValue(r.re);
    if (state.fracMode === 2) return Engine.toImproperFraction(r.re) || formatDisplayValue(r.re);
    if (state.exactMode) return Engine.toExactForm(r.re) || formatDisplayValue(r.re);
    if (state.dmsMode) return Engine.toDMS(r.re) || formatDisplayValue(r.re);
    if (state.engActive) return Engine.formatEng(r.re, state.engShift).text;
    return formatDisplayValue(r.re);
  }

  function applyResScale(resEl, text, isErr) {
    if (!resEl) return;
    resEl.classList.remove('is-md', 'is-sm', 'is-xs', 'is-error');
    if (isErr) {
      resEl.classList.add('is-error');
      return;
    }
    const len = String(text || '').length;
    if (len > 26) resEl.classList.add('is-xs');
    else if (len > 18) resEl.classList.add('is-sm');
    else if (len > 12) resEl.classList.add('is-md');
  }

  function renderLcdScreen() {
    const exprEl = document.getElementById('fx50-lcd-expr');
    const resEl = document.getElementById('fx50-lcd-res');
    const flagEl = document.getElementById('fx50-lcd-disp-flag');
    if (!exprEl || !resEl || !flagEl) return;

    const showMain = (topHtml, resText, flagText, isHtmlTop, isErr) => {
      if (isHtmlTop) exprEl.innerHTML = topHtml;
      else exprEl.textContent = topHtml;
      resEl.textContent = resText;
      flagEl.textContent = flagText || '';
      applyResScale(resEl, resText, !!isErr);
    };

    // 1. 内嵌菜单
    if (state.lcdOverlay === 'MODE_1') { showMain('1:COMP   2:CMPLX   3:BASE', 'MODE (1/4) ▸', 'MODE'); return; }
    if (state.lcdOverlay === 'MODE_2') { showMain('4:SD     5:REG     6:PRGM', 'MODE (2/4) ▸', 'MODE'); return; }
    if (state.lcdOverlay === 'MODE_3') { showMain('1:Deg    2:Rad     3:Gra', 'MODE (3/4) ▸', state.settings.angleMode); return; }
    if (state.lcdOverlay === 'MODE_4') { showMain('1:Fix   2:Sci   3:Norm   4:3sf', 'MODE (4/4) ◂', state.settings.formatMode); return; }
    if (state.lcdOverlay === 'FIX_PROMPT') { showMain('Fix 0 ~ 9 ?', '_', 'FIX'); return; }
    if (state.lcdOverlay === 'DRG_MENU') { showMain('1:°   2:r   3:g', 'DRG▶ ?', 'DRG'); return; }
    if (state.lcdOverlay === 'CLR_MENU') { showMain('1:Scl   2:Var   3:All', 'CLR ?', 'CLR'); return; }
    if (state.lcdOverlay === 'PRGM_MENU') { showMain('1:Run   2:Edit   3:Reset', 'PRGM ?', 'PRGM'); return; }
    if (state.lcdOverlay === 'PROG_MENU') { showMain('1:P1   2:P2   3:P3   4:P4', 'Prog ?', 'Prog'); return; }
    if (state.lcdOverlay === 'S_SUM_MENU') {
      showMain(state.fxMode === 'REG' ? '1:Σx²  2:Σx  3:n  4:Σy²  5:Σy  6:Σxy' : '1:Σx²   2:Σx   3:n', 'S-SUM ?', state.fxMode);
      return;
    }
    if (state.lcdOverlay === 'S_VAR_MENU') {
      showMain(state.fxMode === 'REG' ? '1:A  2:B  3:r  4:x̄  5:ȳ  6:x̂  7:ŷ' : '1:x̄   2:xσn   3:xσn-1', 'S-VAR ?', state.fxMode);
      return;
    }
    if (state.lcdOverlay === 'FML_PROMPT') {
      const fList = Config.FX50_FORMULAS_23 || [];
      const curItem = state.promptBrowseIdx >= 0 ? fList[state.promptBrowseIdx] : fList.find((x) => x.code === state.promptBuffer.padStart(2, '0'));
      showMain(curItem ? `FML ${curItem.code}: ${curItem.name} (${curItem.formulaText})` : 'Formula No. (01-23)?', state.promptBuffer || '__', 'FML ▲▼');
      return;
    }
    if (state.lcdOverlay === 'CONST_PROMPT') {
      const cList = Config.CASIO_CONSTANTS_40 || [];
      const curItem = state.promptBrowseIdx >= 0 ? cList[state.promptBrowseIdx] : cList.find((x) => x.code === state.promptBuffer.padStart(2, '0'));
      showMain(curItem ? `CONST ${curItem.code} ${curItem.symbol}: ${curItem.name} = ${curItem.displayValue}` : 'CONST No. (01-40)?', state.promptBuffer || '__', 'CONST ▲▼');
      return;
    }

    // 2. P1–P4 程序运行
    if (state.activeProgramSession && state.activeProgramState) {
      const st = state.activeProgramState;
      const pName = `P${state.activeProgramSlot + 1}`;
      if (st.status === 'input') {
        showMain(`${escHtml(pName)} · ${escHtml(st.prompt)}? <span class="fx50-caret"></span>`, state.progInputExpr || '0', `${st.varName}←`, true);
        return;
      }
      if (st.status === 'output' && st.output) {
        showMain(`${pName} · ${st.output.label} =`, st.output.formatted, 'Disp ◢');
        return;
      }
      if (st.status === 'error') {
        showMain(`${pName} Runtime Error`, st.message || 'Error', 'ERR', false, true);
        return;
      }
    }

    // 3. FML 01–23 向导
    if (state.activeFmlSession) {
      const ses = state.activeFmlSession;
      if (ses.phase === 'input') {
        const inp = ses.fml.inputs[ses.stepIdx];
        showMain(`FML ${escHtml(ses.fml.code)} · ${escHtml(inp.label)}? <span class="fx50-caret"></span>`, ses.inputExpr || String(inp.defaultVal), `${inp.key}←`, true);
        return;
      }
      if (ses.phase === 'output') {
        const curOut = ses.outputs[ses.outIdx];
        const flag = ses.outputs.length > 1 ? `Disp ${ses.outIdx + 1}/${ses.outputs.length}` : 'Disp ◢';
        showMain(`FML ${ses.fml.code} · ${curOut.label} =`, curOut.text, flag);
        return;
      }
    }

    // 4. 常规 / 误差 / 结果显示
    if (state.isError) {
      showMain(state.expr, state.errorText || 'Math Error', 'ERR', false, true);
      return;
    }

    if (state.lastEvaluated) {
      const resStr = computeActiveDisplayString();
      let flag = '';
      if (state.fxMode === 'BASE') flag = BASE_LABELS[state.baseRadix] || 'DEC';
      else if (state.lastResultObj.isComplex || (state.fxMode === 'CMPLX' && state.complexPolarOutput)) {
        flag = state.reImShowImag ? 'Im' : (state.complexPolarOutput ? 'r∠θ' : 'a+bi');
      }
      else if (state.fracMode === 1) flag = 'a b/c';
      else if (state.fracMode === 2) flag = 'd/c';
      else if (state.exactMode) flag = 'S⇔D';
      else if (state.dmsMode) flag = '°′″';
      else if (state.engActive) flag = 'ENG';
      showMain(state.lastRawExpr || state.subExpr.replace(/\s*=$/, ''), resStr, flag);
    } else {
      const left = escHtml(state.expr.slice(0, state.cursorPos));
      const right = escHtml(state.expr.slice(state.cursorPos));
      const caretCls = state.insertMode ? 'fx50-caret' : 'fx50-caret is-ins';
      let previewText = state.fxMode === 'BASE' ? '0' : '0.';
      if (state.expr && state.expr !== '0' && state.fxMode !== 'BASE') {
        try {
          const pv = evalExpressionRaw(state.expr, false);
          previewText = pv.isComplex
            ? Engine.formatComplexNumber(pv.re, pv.im, { mode: state.settings.formatMode, fixDigits: state.settings.fixDigits })
            : formatDisplayValue(pv.re);
        } catch (e) {
          previewText = '';
        }
      } else if (state.expr && state.expr !== '0' && state.fxMode === 'BASE') {
        const bPv = evaluateBaseCurrent(false);
        previewText = bPv ? bPv.displayStr : '';
      }
      const flag = state.fxMode === 'BASE' ? (BASE_LABELS[state.baseRadix] || 'DEC')
        : state.fxMode === 'CMPLX' ? 'a+bi' : '';
      showMain(`${left}<span class="${caretCls}"></span>${right}`, previewText, flag, true);
    }
  }

  function updateAllSciUI() {
    renderStatusBar();
    updateKeyDynamicLabels();
    renderLcdScreen();
  }

  function updateSettings(patch) {
    Object.assign(state.settings, patch);
    saveSettings();
    updateAllSciUI();
  }

  // ----------------- 普通计算器独立逻辑 -----------------

  const BASIC_OPS = ['+', '−', '×', '÷'];

  function refreshBasicDisplay() {
    const subEl = document.getElementById('basic-sub-expr');
    const mainEl = document.getElementById('basic-main-display');
    const previewEl = document.getElementById('basic-live-preview');

    if (subEl) subEl.textContent = basicState.subExpr;

    const text = basicState.isError ? basicState.errorText : basicState.expr;
    if (mainEl) {
      mainEl.textContent = text;
      mainEl.classList.toggle('is-error', basicState.isError);
      mainEl.classList.remove('is-md', 'is-sm');
      if (!basicState.isError) {
        if (text.length > 18) mainEl.classList.add('is-sm');
        else if (text.length > 11) mainEl.classList.add('is-md');
      }
    }

    if (previewEl) {
      if (basicState.isError || basicState.lastEvaluated || basicState.expr === '0') {
        previewEl.textContent = '';
      } else {
        const hasOp = /[+\-−×÷]/.test(basicState.expr.replace(/^[-−]/, ''));
        if (hasOp && !BASIC_OPS.includes(basicState.expr[basicState.expr.length - 1])) {
          try {
            const val = Engine.evaluate(basicState.expr, { angleMode: 'DEG' });
            previewEl.textContent = `= ${Engine.formatNumber(val, { mode: 'NORM' })}`;
          } catch (e) {
            previewEl.textContent = '';
          }
        } else {
          previewEl.textContent = '';
        }
      }
    }
  }

  function handleBasicAction(act) {
    if (!act) return;

    if (act === 'clear') {
      basicState.expr = '0';
      basicState.subExpr = '';
      basicState.lastEvaluated = false;
      basicState.lastNum = 0;
      basicState.isError = false;
      basicState.errorText = '';
      refreshBasicDisplay();
      return;
    }

    if (basicState.isError && act !== 'backspace') {
      basicState.isError = false;
      basicState.errorText = '';
      basicState.expr = '0';
      basicState.subExpr = '';
    }

    if (act.startsWith('digit_')) {
      const d = act.slice(6);
      if (basicState.lastEvaluated || basicState.expr === '0') {
        basicState.expr = d;
        basicState.lastEvaluated = false;
        basicState.subExpr = '';
      } else {
        basicState.expr += d;
      }
      refreshBasicDisplay();
      return;
    }

    if (act === 'dot') {
      if (basicState.lastEvaluated) {
        basicState.expr = '0.';
        basicState.lastEvaluated = false;
        basicState.subExpr = '';
      } else {
        const parts = basicState.expr.split(/[+−×÷()]/);
        const tail = parts[parts.length - 1] || '';
        if (tail.includes('.')) return;
        const last = basicState.expr[basicState.expr.length - 1];
        if (!last || BASIC_OPS.includes(last) || last === '(') basicState.expr += '0.';
        else basicState.expr += '.';
      }
      refreshBasicDisplay();
      return;
    }

    if (['op_add', 'op_sub', 'op_mul', 'op_div'].includes(act)) {
      const opMap = { op_add: '+', op_sub: '−', op_mul: '×', op_div: '÷' };
      const op = opMap[act];
      if (basicState.lastEvaluated) {
        const baseStr = basicState.lastNum < 0 ? `(${basicState.lastNum})` : String(basicState.lastNum);
        basicState.expr = baseStr + op;
        basicState.lastEvaluated = false;
        basicState.subExpr = '';
      } else {
        const s = basicState.expr;
        if (s === '0' && op === '−') basicState.expr = '−';
        else if (s === '−') return;
        else if (BASIC_OPS.includes(s[s.length - 1])) basicState.expr = s.slice(0, -1) + op;
        else basicState.expr += op;
      }
      refreshBasicDisplay();
      return;
    }

    if (act === 'backspace') {
      if (basicState.isError) { handleBasicAction('clear'); return; }
      if (basicState.lastEvaluated) { basicState.lastEvaluated = false; basicState.subExpr = ''; }
      basicState.expr = basicState.expr.length > 1 ? basicState.expr.slice(0, -1) : '0';
      refreshBasicDisplay();
      return;
    }

    if (act === 'negate') {
      if (basicState.lastEvaluated) { basicState.lastEvaluated = false; basicState.subExpr = ''; }
      if (basicState.expr === '0') return;
      if (/^[-−]$/.test(basicState.expr)) { basicState.expr = '0'; refreshBasicDisplay(); return; }
      const mWrapped = basicState.expr.match(/^(.*)\([-−]([0-9.]+)\)$/);
      if (mWrapped) { basicState.expr = mWrapped[1] + mWrapped[2]; refreshBasicDisplay(); return; }
      if (/^[-−][0-9.]+$/.test(basicState.expr)) { basicState.expr = basicState.expr.slice(1); refreshBasicDisplay(); return; }
      if (/^[0-9.]+$/.test(basicState.expr)) { basicState.expr = '−' + basicState.expr; refreshBasicDisplay(); return; }
      const mTail = basicState.expr.match(/^(.*[+\-−×÷])([0-9.]+)$/);
      if (mTail) basicState.expr = `${mTail[1]}(−${mTail[2]})`;
      refreshBasicDisplay();
      return;
    }

    if (act === 'percent') {
      const mExpr = basicState.expr.match(/^(.*?)([+−×÷])([0-9.]+)$/);
      if (mExpr) {
        const leftPart = mExpr[1];
        const op = mExpr[2];
        const rightNum = Number(mExpr[3]);
        if (Number.isFinite(rightNum)) {
          let replacement = Engine.cleanFloat(rightNum / 100);
          if (op === '+' || op === '−') {
            try {
              const baseVal = Engine.evaluate(leftPart, { angleMode: 'DEG' });
              replacement = Engine.cleanFloat(baseVal * (rightNum / 100));
            } catch (e) {}
          }
          basicState.expr = `${leftPart}${op}${replacement < 0 ? `(${replacement})` : replacement}`;
        }
      } else {
        try {
          const val = Engine.evaluate(basicState.expr, { angleMode: 'DEG' });
          const res = Engine.cleanFloat(val / 100);
          basicState.expr = Engine.formatNumber(res, { mode: 'NORM' });
          basicState.lastNum = res;
        } catch (e) {}
      }
      refreshBasicDisplay();
      return;
    }

    if (act === 'equals') {
      try {
        const raw = basicState.expr;
        const val = Engine.evaluate(raw, { angleMode: 'DEG' });
        const formatted = Engine.formatNumber(val, { mode: 'NORM' });
        basicState.subExpr = `${raw} =`;
        basicState.expr = formatted;
        basicState.lastNum = val;
        basicState.lastEvaluated = true;
        basicState.isError = false;
        basicState.errorText = '';
        refreshBasicDisplay();
      } catch (err) {
        basicState.isError = true;
        basicState.errorText = err && err.message ? err.message : '计算错误';
        basicState.lastEvaluated = false;
        refreshBasicDisplay();
      }
    }
  }

  // ----------------- 事件绑定与键盘支持 -----------------

  function bindEvents() {
    document.getElementById('btn-calc-back')?.addEventListener('click', goBack);
    document.getElementById('btn-open-history')?.addEventListener('click', openHistoryOverlay);
    document.getElementById('btn-history-close')?.addEventListener('click', closeHistoryOverlay);
    document.getElementById('btn-history-clear')?.addEventListener('click', () => {
      state.history = [];
      saveHistory();
      renderHistoryOverlay();
      toast('已清空全部历史记录');
    });

    document.querySelectorAll('[data-calc-view]').forEach((btn) => {
      btn.addEventListener('click', () => switchCalcView(btn.getAttribute('data-calc-view')));
    });

    // 状态条点击交互
    document.getElementById('badge-fx-mode')?.addEventListener('click', () => handleAction('mode_menu'));
    document.getElementById('badge-angle-mode')?.addEventListener('click', () => handleAction('toggle_angle'));
    document.getElementById('badge-format-mode')?.addEventListener('click', () => {
      const idx = FORMAT_ORDER.indexOf(state.settings.formatMode);
      const next = FORMAT_ORDER[(idx + 1) % FORMAT_ORDER.length];
      updateSettings({ formatMode: next });
      toast(`显示精度：${next === 'FIX' ? 'FIX ' + state.settings.fixDigits : FORMAT_LABELS[next]}`);
    });

    // 上下文快捷芯片（BASE / CMPLX / SD / REG）
    document.getElementById('sci-context-bar')?.addEventListener('click', (e) => {
      const baseBtn = e.target.closest('[data-ctx-base]');
      if (baseBtn) {
        handleBaseRadixSwitch(Number(baseBtn.getAttribute('data-ctx-base')));
        return;
      }
      const hexBtn = e.target.closest('[data-ctx-hex]');
      if (hexBtn) {
        appendBaseChar(hexBtn.getAttribute('data-ctx-hex'));
        updateAllSciUI();
        return;
      }
      const baseOpBtn = e.target.closest('[data-ctx-base-op]');
      if (baseOpBtn) {
        const op = baseOpBtn.getAttribute('data-ctx-base-op');
        const isUnary = op === 'Not' || op === 'Neg';
        const tok = isUnary ? `${op} ` : ` ${op} `;
        if (isUnary && (state.lastEvaluated || state.expr === '0')) {
          state.expr = tok;
          state.cursorPos = tok.length;
          state.lastEvaluated = false;
          state.subExpr = '';
        } else if (state.lastEvaluated) {
          state.expr = state.expr + tok;
          state.cursorPos = state.expr.length;
          state.lastEvaluated = false;
          state.subExpr = '';
        } else {
          insertAtCursor(tok);
        }
        state.isError = false;
        updateAllSciUI();
        return;
      }
      const cmplxBtn = e.target.closest('[data-ctx-cmplx-tok]');
      if (cmplxBtn) {
        const tok = cmplxBtn.getAttribute('data-ctx-cmplx-tok');
        if (tok === '∠') {
          resetResultFlags();
          if (state.lastEvaluated) {
            state.expr = `${continueBaseAfterEval()}∠`;
            state.cursorPos = state.expr.length;
            state.lastEvaluated = false;
            state.subExpr = '';
          } else {
            insertAtCursor('∠');
          }
          updateAllSciUI();
        } else {
          appendTokenOrFunc(tok, true);
        }
        return;
      }
      const actBtn = e.target.closest('[data-ctx-act]');
      if (actBtn) {
        handleAction(actBtn.getAttribute('data-ctx-act'));
      }
    });

    // 4 向导航键
    document.getElementById('btn-replay-left')?.addEventListener('click', () => {
      if (state.lcdOverlay && state.lcdOverlay.startsWith('MODE_')) {
        const order = ['MODE_1', 'MODE_2', 'MODE_3', 'MODE_4'];
        const idx = order.indexOf(state.lcdOverlay);
        state.lcdOverlay = order[(idx - 1 + order.length) % order.length];
        updateAllSciUI();
        return;
      }
      if (state.lcdOverlay || state.activeProgramSession || state.activeFmlSession) return;
      if (state.isError) {
        state.isError = false;
        state.errorText = '';
        state.lastEvaluated = false;
        state.subExpr = '';
        state.cursorPos = state.expr.length;
      } else if (state.lastEvaluated) {
        state.expr = state.lastRawExpr || state.expr;
        state.cursorPos = state.expr.length;
        state.lastEvaluated = false;
        state.subExpr = '';
      } else {
        state.cursorPos = Math.max(0, state.cursorPos - 1);
      }
      updateAllSciUI();
    });
    document.getElementById('btn-replay-right')?.addEventListener('click', () => {
      if (state.lcdOverlay && state.lcdOverlay.startsWith('MODE_')) {
        const order = ['MODE_1', 'MODE_2', 'MODE_3', 'MODE_4'];
        const idx = order.indexOf(state.lcdOverlay);
        state.lcdOverlay = order[(idx + 1) % order.length];
        updateAllSciUI();
        return;
      }
      if (state.lcdOverlay || state.activeProgramSession || state.activeFmlSession) return;
      if (state.isError) {
        state.isError = false;
        state.errorText = '';
        state.lastEvaluated = false;
        state.subExpr = '';
        state.cursorPos = 0;
      } else if (state.lastEvaluated) {
        state.expr = state.lastRawExpr || state.expr;
        state.cursorPos = 0;
        state.lastEvaluated = false;
        state.subExpr = '';
      } else {
        state.cursorPos = Math.min(state.expr.length, state.cursorPos + 1);
      }
      updateAllSciUI();
    });
    document.getElementById('btn-replay-up')?.addEventListener('click', () => {
      if (state.lcdOverlay === 'FML_PROMPT' || state.lcdOverlay === 'CONST_PROMPT') {
        handleLcdOverlayKey({ id: 'btn-replay-up', action: 'replay_up' });
        updateAllSciUI();
        return;
      }
      if (state.activeFmlSession && state.activeFmlSession.phase === 'output') {
        const ses = state.activeFmlSession;
        ses.outIdx = (ses.outIdx - 1 + ses.outputs.length) % ses.outputs.length;
        renderLcdScreen();
        return;
      }
      navigateHistoryReplay(1);
    });
    document.getElementById('btn-replay-down')?.addEventListener('click', () => {
      if (state.lcdOverlay === 'FML_PROMPT' || state.lcdOverlay === 'CONST_PROMPT') {
        handleLcdOverlayKey({ id: 'btn-replay-down', action: 'replay_down' });
        updateAllSciUI();
        return;
      }
      if (state.activeFmlSession && state.activeFmlSession.phase === 'output') {
        const ses = state.activeFmlSession;
        ses.outIdx = (ses.outIdx + 1) % ses.outputs.length;
        renderLcdScreen();
        return;
      }
      navigateHistoryReplay(-1);
    });

    // 普通计算器按键
    document.getElementById('basic-keypad')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-basic-act]');
      if (btn) handleBasicAction(btn.getAttribute('data-basic-act'));
    });

    // 物理键盘快捷键
    global.addEventListener('keydown', (e) => {
      const activeTag = document.activeElement ? document.activeElement.tagName : '';
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag)) return;

      const modalOpen = document.getElementById('calc-modal-mask')?.classList.contains('open');
      const histOpen = document.getElementById('calc-history-overlay')?.classList.contains('open');
      if (e.key === 'Escape') {
        if (modalOpen && typeof C.closeCalcModal === 'function') { C.closeCalcModal(); return; }
        if (histOpen) { closeHistoryOverlay(); return; }
        if (state.viewMode === 'basic') handleBasicAction('clear');
        else handleAction('clear');
        return;
      }
      if (modalOpen || histOpen) return;

      if (state.viewMode === 'basic') {
        if (/^[0-9]$/.test(e.key)) { e.preventDefault(); handleBasicAction('digit_' + e.key); }
        else if (e.key === '.') { e.preventDefault(); handleBasicAction('dot'); }
        else if (e.key === '+') { e.preventDefault(); handleBasicAction('op_add'); }
        else if (e.key === '-') { e.preventDefault(); handleBasicAction('op_sub'); }
        else if (e.key === '*') { e.preventDefault(); handleBasicAction('op_mul'); }
        else if (e.key === '/') { e.preventDefault(); handleBasicAction('op_div'); }
        else if (e.key === '%') { e.preventDefault(); handleBasicAction('percent'); }
        else if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); handleBasicAction('equals'); }
        else if (e.key === 'Backspace') { e.preventDefault(); handleBasicAction('backspace'); }
        else if (e.key === 'Delete') { e.preventDefault(); handleBasicAction('clear'); }
        return;
      }

      const dispatchKey = (id, action) => handleHardwareKey({ id, action });
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); dispatchKey('d' + e.key, 'digit_' + e.key); }
      else if (state.fxMode === 'BASE' && state.baseRadix === 16 && /^[a-fA-F]$/.test(e.key)) {
        e.preventDefault();
        appendBaseChar(e.key);
        updateAllSciUI();
      }
      else if (e.key === '.') { e.preventDefault(); dispatchKey('dot', 'dot'); }
      else if (e.key === '+') { e.preventDefault(); dispatchKey('add', 'op_add'); }
      else if (e.key === '-') { e.preventDefault(); dispatchKey('sub', 'op_sub'); }
      else if (e.key === '*') { e.preventDefault(); dispatchKey('mul', 'op_mul'); }
      else if (e.key === '/') { e.preventDefault(); dispatchKey('div', 'op_div'); }
      else if (e.key === '^') { e.preventDefault(); dispatchKey('pow', 'power'); }
      else if (e.key === '(') { e.preventDefault(); dispatchKey('lparen', 'lparen'); }
      else if (e.key === ')') { e.preventDefault(); dispatchKey('rparen', 'rparen'); }
      else if (e.key === '%') { e.preventDefault(); dispatchKey('pct', 'percent'); }
      else if (e.key === '!') { e.preventDefault(); dispatchKey('fact', 'fact'); }
      else if (e.key === ',') { e.preventDefault(); dispatchKey('invx', 'comma'); }
      else if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); dispatchKey('exe', 'equals'); }
      else if (e.key === 'Backspace') { e.preventDefault(); dispatchKey('del', 'backspace'); }
      else if (e.key === 'Delete') { e.preventDefault(); dispatchKey('clear', 'clear'); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); document.getElementById('btn-replay-left')?.click(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); document.getElementById('btn-replay-right')?.click(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); document.getElementById('btn-replay-up')?.click(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); document.getElementById('btn-replay-down')?.click(); }
      else if (e.key.toLowerCase() === 'p') { e.preventDefault(); dispatchKey('pi', 'const_pi'); }
      else if (e.key.toLowerCase() === 's') { e.preventDefault(); toggleSD(); }
    });
  }

  // 暴露调试与测试接口
  C.switchCalcView = switchCalcView;
  C.handleBasicAction = handleBasicAction;
  C.handleHardwareKey = handleHardwareKey;
  C.openHistoryOverlay = openHistoryOverlay;
  C.closeHistoryOverlay = closeHistoryOverlay;
  C.getState = function () { return state; };
  C.getBasicState = function () { return basicState; };
  C.getKeys = function () { return { strip: FX50_FN_STRIP_KEYS, grid: SCI_GRID_KEYS }; };

  global.addEventListener('DOMContentLoaded', () => {
    if (global.TabletCore && typeof global.TabletCore.updateScale === 'function') {
      global.TabletCore.updateScale();
    }
    renderKeypads();
    updateAllSciUI();
    refreshBasicDisplay();
    bindEvents();
  });
})(window);
