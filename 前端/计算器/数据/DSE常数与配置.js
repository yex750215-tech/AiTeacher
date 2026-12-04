/**
 * HKDSE 科学计算器与 CASIO fx-50FH II 全量配置、23 内置公式、40 科学常数及 DSE 程序库
 * (前端/计算器/数据/DSE常数与配置.js)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.DSECalcConfig = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  // CASIO fx-50FH II 实体按键完整布局（橙色 SHIFT / 红色 ALPHA / 四向 REPLAY / P1-P4 直达键）
  const FX50_KEYPAD = {
    topLeft: [
      { id: 'shift', main: 'SHIFT', action: 'toggle_shift', modifier: 'shift', tip: '第二功能键 (SHIFT)' },
      { id: 'alpha', main: 'ALPHA', action: 'toggle_alpha', modifier: 'alpha', tip: '变量字母键 (ALPHA A–F, X, Y, M)' },
      { id: 'prog', main: 'Prog', shift: 'PRGM', action: 'prog_run_menu', shiftAction: 'open_prgm_mode', tip: '运行 P1–P4 程序 / SHIFT 编辑程序' },
      { id: 'fml', main: 'FML', shift: 'CONST', action: 'fml_prompt', shiftAction: 'const_prompt', tip: '调用 23 内置公式 / SHIFT 调 40 科学常数' }
    ],
    topRight: [
      { id: 'mode', main: 'MODE', shift: 'CLR', action: 'mode_menu', shiftAction: 'clr_menu', tip: '模式菜单 (COMP/CMPLX/BASE/SD/REG/PRGM) / SHIFT 清除' },
      { id: 'on', main: 'ON', action: 'on_reset', tip: '复位回到主计算画面' },
      { id: 'invx', main: 'x⁻¹', shift: 'x!', action: 'reciprocal', shiftAction: 'fact', tip: '倒数 x⁻¹ / 阶乘 x!' },
      { id: 'ncr', main: 'nCr', shift: 'nPr', action: 'nCr', shiftAction: 'nPr', tip: '组合 nCr / 排列 nPr' }
    ],
    // 3 行 × 6 列科学功能区
    sciRows: [
      // Row 1
      { id: 'frac', main: 'a b/c', shift: 'd/c', alpha: ':', action: 'frac_sep', shiftAction: 'toggle_dc', alphaChar: ':', tip: '分数输入 ⌟ / SHIFT 带分数⇔假分数 / ALPHA :' },
      { id: 'sqrt', main: '√', shift: '∛', action: 'sqrt', shiftAction: 'cbrt', tip: '平方根 √ / SHIFT 立方根 ∛' },
      { id: 'sq', main: 'x²', shift: 'x³', action: 'square', shiftAction: 'cube', tip: '平方 x² / SHIFT 立方 x³' },
      { id: 'pow', main: '^', shift: 'ˣ√', action: 'power', shiftAction: 'yroot', tip: '幂运算 ^ / SHIFT n次方根 ˣ√' },
      { id: 'log', main: 'log', shift: '10ˣ', action: 'log', shiftAction: 'pow10', tip: '常用对数 log₁₀ / SHIFT 10ˣ' },
      { id: 'ln', main: 'ln', shift: 'eˣ', alpha: 'e', action: 'ln', shiftAction: 'exp_e', alphaVar: 'e', tip: '自然对数 ln / SHIFT eˣ / ALPHA e' },
      // Row 2
      { id: 'neg', main: '(-)', shift: 'Abs', alpha: 'A', action: 'negate', shiftAction: 'abs', alphaVar: 'A', tip: '负号 (-) / SHIFT 绝对值 Abs / ALPHA 变量 A' },
      { id: 'dms', main: '°′″', shift: '←DMS', alpha: 'B', action: 'dms_input', shiftAction: 'toggle_dms', alphaVar: 'B', tip: '输入度分秒 / SHIFT 小数⇔度分秒 / ALPHA 变量 B' },
      { id: 'hyp', main: 'hyp', shift: 'Conjg', alpha: 'C', action: 'toggle_hyp', shiftAction: 'conjg', alphaVar: 'C', tip: '双曲函数 hyp / SHIFT 共轭 Conjg / ALPHA 变量 C' },
      { id: 'sin', main: 'sin', shift: 'sin⁻¹', alpha: 'D', action: 'sin', shiftAction: 'asin', alphaVar: 'D', tip: '正弦 sin / SHIFT sin⁻¹ / ALPHA 变量 D' },
      { id: 'cos', main: 'cos', shift: 'cos⁻¹', alpha: 'E', action: 'cos', shiftAction: 'acos', alphaVar: 'E', tip: '余弦 cos / SHIFT cos⁻¹ / ALPHA 变量 E' },
      { id: 'tan', main: 'tan', shift: 'tan⁻¹', alpha: 'F', action: 'tan', shiftAction: 'atan', alphaVar: 'F', tip: '正切 tan / SHIFT tan⁻¹ / ALPHA 变量 F' },
      // Row 3
      { id: 'rcl', main: 'RCL', shift: 'STO', action: 'toggle_rcl', shiftAction: 'toggle_sto', tip: '读取变量 RCL / SHIFT 存入变量 STO' },
      { id: 'eng', main: 'ENG', shift: '←ENG', alpha: 'i', action: 'eng_fwd', shiftAction: 'eng_back', alphaVar: 'i', tip: '工程记数 ENG / SHIFT ←ENG / ALPHA 虚数 i' },
      { id: 'lparen', main: '(', shift: '%', action: 'lparen', shiftAction: 'percent', tip: '左括号 ( / SHIFT 百分号 %' },
      { id: 'rparen', main: ')', shift: ',', alpha: 'X', action: 'rparen', shiftAction: 'comma', alphaVar: 'X', tip: '右括号 ) / SHIFT 逗号 , / ALPHA 变量 X' },
      { id: 'pol', main: 'Pol(', shift: 'Rec(', alpha: 'Y', action: 'pol', shiftAction: 'rec', alphaVar: 'Y', tip: '直角转极坐标 Pol(x,y) / SHIFT Rec(r,θ) / ALPHA Y' },
      { id: 'mplus', main: 'M+', shift: 'M-', alpha: 'M', action: 'mplus', shiftAction: 'mminus', alphaVar: 'M', tip: '独立内存 M+ / SHIFT M- / ALPHA 变量 M' }
    ],
    // P1-P4 程序快捷条
    progStrip: [
      { id: 'p1', label: 'P1', slot: 0, title: '程序 P1' },
      { id: 'p2', label: 'P2', slot: 1, title: '程序 P2' },
      { id: 'p3', label: 'P3', slot: 2, title: '程序 P3' },
      { id: 'p4', label: 'P4', slot: 3, title: '程序 P4' }
    ],
    // 4 行 × 5 列主数字与基础运算区
    numRows: [
      // Row 1
      { id: 'd7', main: '7', shift: 'CONST', action: 'digit_7', shiftAction: 'const_prompt', variant: 'digit', tip: '数字 7 / SHIFT 科学常数 CONST (01–40)' },
      { id: 'd8', main: '8', shift: 'S⇔D', action: 'digit_8', shiftAction: 'toggle_sd', variant: 'digit', tip: '数字 8 / SHIFT 分数根式小数互转 S⇔D' },
      { id: 'd9', main: '9', shift: 'CLR', action: 'digit_9', shiftAction: 'clr_menu', variant: 'digit', tip: '数字 9 / SHIFT 清除菜单 CLR' },
      { id: 'del', main: 'DEL', shift: 'INS', action: 'backspace', shiftAction: 'toggle_ins', variant: 'blue', tip: '删除光标前字符 DEL / SHIFT 插入模式 INS' },
      { id: 'ac', main: 'AC', shift: 'OFF', action: 'clear', shiftAction: 'ac_off', variant: 'blue', tip: '全部清零 AC / SHIFT 复归待机' },
      // Row 2
      { id: 'd4', main: '4', shift: 'HEX', action: 'digit_4', shiftAction: 'base_hex', variant: 'digit', tip: '数字 4 / SHIFT 切至十六进制' },
      { id: 'd5', main: '5', shift: 'BIN', action: 'digit_5', shiftAction: 'base_bin', variant: 'digit', tip: '数字 5 / SHIFT 切至二进制' },
      { id: 'd6', main: '6', shift: 'OCT', action: 'digit_6', shiftAction: 'base_oct', variant: 'digit', tip: '数字 6 / SHIFT 切至八进制' },
      { id: 'mul', main: '×', shift: 'DEC', action: 'op_mul', shiftAction: 'base_dec', variant: 'op', tip: '乘 × / SHIFT 切至十进制' },
      { id: 'div', main: '÷', shift: 'Mod', action: 'op_div', shiftAction: 'mod', variant: 'op', tip: '除 ÷ / SHIFT 取余 Mod' },
      // Row 3
      { id: 'd1', main: '1', shift: 'S-SUM', action: 'digit_1', shiftAction: 'open_stats', variant: 'digit', tip: '数字 1 / SHIFT 统计求和 S-SUM' },
      { id: 'd2', main: '2', shift: 'S-VAR', action: 'digit_2', shiftAction: 'open_stats', variant: 'digit', tip: '数字 2 / SHIFT 统计标准差 S-VAR' },
      { id: 'd3', main: '3', shift: 'PRGM', action: 'digit_3', shiftAction: 'open_prgm_mode', variant: 'digit', tip: '数字 3 / SHIFT 程序编辑 PRGM' },
      { id: 'add', main: '+', shift: 'Pol(', action: 'op_add', shiftAction: 'pol', variant: 'op', tip: '加 + / SHIFT Pol(' },
      { id: 'sub', main: '−', shift: 'Rec(', action: 'op_sub', shiftAction: 'rec', variant: 'op', tip: '减 − / SHIFT Rec(' },
      // Row 4
      { id: 'd0', main: '0', shift: 'Rnd', action: 'digit_0', shiftAction: 'rnd_result', variant: 'digit', tip: '数字 0 / SHIFT 四舍五入 Rnd' },
      { id: 'dot', main: '.', shift: 'Ran#', action: 'dot', shiftAction: 'ran_num', variant: 'digit', tip: '小数点 . / SHIFT 随机数 Ran#' },
      { id: 'exp', main: 'EXP', shift: 'π', action: 'exp_sci', shiftAction: 'const_pi', variant: 'digit', tip: '科学记数 ×10ˣ (EXP) / SHIFT 圆周率 π' },
      { id: 'ans', main: 'Ans', shift: 'DRG▶', action: 'ans', shiftAction: 'toggle_angle', variant: 'digit', tip: '上次结果 Ans / SHIFT 角度单位切换 DRG' },
      { id: 'exe', main: 'EXE', shift: 'Re⇔Im', action: 'equals', shiftAction: 're_im_toggle', variant: 'exe', tip: '执行计算 EXE / SHIFT 复数实部虚部切换' }
    ]
  };

  // 保留兼容旧测试引用的平铺键配置
  const SCIENTIFIC_KEYS = [
    { id: 'lparen', label: '(', sub: 'nCr', action: 'lparen', invAction: 'nCr', invLabel: 'nCr', tip: '左括号 / 组合 nCr' },
    { id: 'rparen', label: ')', sub: 'nPr', action: 'rparen', invAction: 'nPr', invLabel: 'nPr', tip: '右括号 / 排列 nPr' },
    { id: 'invx', label: '1/x', sub: '×10ˣ', action: 'reciprocal', invAction: 'exp_sci', invLabel: '×10ˣ', tip: '倒数 / 科学记数 ×10ˣ' },
    { id: 'sq', label: 'x²', sub: '|x|', action: 'square', invAction: 'abs', invLabel: '|x|', tip: '平方 / 绝对值' },
    { id: 'cube', label: 'x³', sub: '∛', action: 'cube', invAction: 'cbrt', invLabel: '∛', tip: '立方 / 立方根' },
    { id: 'pow', label: 'xʸ', sub: 'logₓy', action: 'power', invAction: 'logBase', invLabel: 'logₓy', tip: '幂运算 / 任意底对数' },
    { id: 'fact', label: 'x!', sub: '°′″', action: 'fact', invAction: 'toggle_dms', invLabel: '°′″', tip: '阶乘 / 度分秒转换' },
    { id: 'sqrt', label: '√', sub: 'Ans', action: 'sqrt', invAction: 'ans', invLabel: 'Ans', tip: '平方根 / 上次结果 Ans' },
    { id: 'yroot', label: 'ʸ√x', sub: 'Mod', action: 'yroot', invAction: 'mod', invLabel: 'Mod', tip: 'n次方根 / 取余 Mod' },
    { id: 'e', label: 'e', sub: 'eˣ', action: 'const_e', invAction: 'exp_e', invLabel: 'eˣ', tip: '自然常数 e / eˣ' },
    { id: 'ln', label: 'ln', sub: '10ˣ', action: 'ln', invAction: 'pow10', invLabel: '10ˣ', tip: '自然对数 / 10ˣ' },
    { id: 'log', label: 'log', sub: 'log₂', action: 'log', invAction: 'log2', invLabel: 'log₂', tip: '常用对数 log₁₀ / log₂' },
    { id: 'sin', label: 'sin', sub: 'sin⁻¹', action: 'sin', invAction: 'asin', invLabel: 'sin⁻¹', tip: '正弦 / 反正弦' },
    { id: 'cos', label: 'cos', sub: 'cos⁻¹', action: 'cos', invAction: 'acos', invLabel: 'cos⁻¹', tip: '余弦 / 反余弦' },
    { id: 'tan', label: 'tan', sub: 'tan⁻¹', action: 'tan', invAction: 'atan', invLabel: 'tan⁻¹', tip: '正切 / 反正切' },
    { id: 'inv', label: 'SHIFT', sub: '2nd', action: 'toggle_shift', isInvToggle: true, tip: '切换第二功能 (SHIFT)' },
    { id: 'angle', label: 'Deg', sub: 'Rad', action: 'toggle_angle', isAngleToggle: true, tip: '切换角度制 Deg/Rad/Gra' },
    { id: 'pi', label: 'π', sub: '+/−', action: 'const_pi', invAction: 'negate', invLabel: '+/−', tip: '圆周率 π / 正负号切换' }
  ];

  const MAIN_KEYS = [
    { id: 'mc', label: 'MC', action: 'mc', variant: 'memory', tip: '清除内存' },
    { id: 'mplus', label: 'M+', action: 'mplus', variant: 'memory', tip: '当前值加入内存' },
    { id: 'mminus', label: 'M-', action: 'mminus', variant: 'memory', tip: '内存减去当前值' },
    { id: 'mr', label: 'MR', action: 'mr', variant: 'memory', tip: '读取内存值' },
    { id: 'clear', label: 'AC', action: 'clear', variant: 'op', tip: '全部清零 (Esc)' },
    { id: 'div', label: '÷', action: 'op_div', variant: 'op', tip: '除 (/)' },
    { id: 'mul', label: '×', action: 'op_mul', variant: 'op', tip: '乘 (*)' },
    { id: 'back', label: 'DEL', action: 'backspace', variant: 'op', isBackspace: true, tip: '退格 (Backspace)' },
    { id: 'd7', label: '7', action: 'digit_7', variant: 'digit' },
    { id: 'd8', label: '8', action: 'digit_8', variant: 'digit' },
    { id: 'd9', label: '9', action: 'digit_9', variant: 'digit' },
    { id: 'sub', label: '−', action: 'op_sub', variant: 'op', tip: '减 (-)' },
    { id: 'd4', label: '4', action: 'digit_4', variant: 'digit' },
    { id: 'd5', label: '5', action: 'digit_5', variant: 'digit' },
    { id: 'd6', label: '6', action: 'digit_6', variant: 'digit' },
    { id: 'add', label: '+', action: 'op_add', variant: 'op', tip: '加 (+)' },
    { id: 'd1', label: '1', action: 'digit_1', variant: 'digit' },
    { id: 'd2', label: '2', action: 'digit_2', variant: 'digit' },
    { id: 'd3', label: '3', action: 'digit_3', variant: 'digit' },
    { id: 'eq', label: 'EXE', action: 'equals', variant: 'equals', rowSpan: 2, tip: '计算结果 (Enter)' },
    { id: 'pct', label: '%', action: 'percent', variant: 'digit', tip: '百分号' },
    { id: 'd0', label: '0', action: 'digit_0', variant: 'digit' },
    { id: 'dot', label: '.', action: 'dot', variant: 'digit' }
  ];

  // CASIO fx-50FH II 官方 40 个内置科学常数 (CONST 01–40)
  const CASIO_CONSTANTS_40 = [
    { code: '01', symbol: 'mp', name: '质子质量', enName: 'Proton mass', insertValue: '1.67262192369E-27', displayValue: '1.672621924 × 10⁻²⁷', unit: 'kg', group: '01-10', note: '核物理与粒子质量亏损计算' },
    { code: '02', symbol: 'mn', name: '中子质量', enName: 'Neutron mass', insertValue: '1.67492749804E-27', displayValue: '1.674927498 × 10⁻²⁷', unit: 'kg', group: '01-10', note: '核反应 ΔE = Δmc² 精密估算' },
    { code: '03', symbol: 'me', name: '电子质量', enName: 'Electron mass', insertValue: '9.1093837015E-31', displayValue: '9.109383702 × 10⁻³¹', unit: 'kg', group: '01-10', note: '电场与磁场中带电粒子偏转' },
    { code: '04', symbol: 'mμ', name: 'μ子质量', enName: 'Muon mass', insertValue: '1.883531627E-28', displayValue: '1.883531627 × 10⁻²⁸', unit: 'kg', group: '01-10', note: '高能轻子质量参数' },
    { code: '05', symbol: 'a₀', name: '玻尔半径', enName: 'Bohr radius', insertValue: '5.29177210903E-11', displayValue: '5.291772109 × 10⁻¹¹', unit: 'm', group: '01-10', note: '氢原子基态电子轨道半径' },
    { code: '06', symbol: 'h', name: '普朗克常数', enName: 'Planck constant', insertValue: '6.62607015E-34', displayValue: '6.62607015 × 10⁻³⁴', unit: 'J s', group: '01-10', note: '光子能量 E = hf 与光电效应' },
    { code: '07', symbol: 'μN', name: '核磁子', enName: 'Nuclear magneton', insertValue: '5.0507837461E-27', displayValue: '5.050783746 × 10⁻²⁷', unit: 'J T⁻¹', group: '01-10', note: '原子核磁矩标准单位' },
    { code: '08', symbol: 'μB', name: '玻尔磁子', enName: 'Bohr magneton', insertValue: '9.2740100783E-24', displayValue: '9.274010078 × 10⁻²⁴', unit: 'J T⁻¹', group: '01-10', note: '电子磁矩基本量子单位' },
    { code: '09', symbol: 'ħ', name: '约化普朗克常数', enName: 'Planck constant / 2π', insertValue: '1.054571817E-34', displayValue: '1.054571817 × 10⁻³⁴', unit: 'J s', group: '01-10', note: '量子角动量 ħ = h / (2π)' },
    { code: '10', symbol: 'α', name: '精细结构常数', enName: 'Fine-structure constant', insertValue: '7.2973525693E-3', displayValue: '7.297352569 × 10⁻³', unit: '无量纲', group: '01-10', note: '电磁相互作用耦合常数 ≈ 1/137' },

    { code: '11', symbol: 're', name: '经典电子半径', enName: 'Classical electron radius', insertValue: '2.8179403262E-15', displayValue: '2.817940326 × 10⁻¹⁵', unit: 'm', group: '11-20', note: '汤姆孙散射尺度参数' },
    { code: '12', symbol: 'λC', name: '康普顿波长', enName: 'Compton wavelength', insertValue: '2.42631023867E-12', displayValue: '2.426310239 × 10⁻¹²', unit: 'm', group: '11-20', note: '电子康普顿散射特征波长 h/(mₑc)' },
    { code: '13', symbol: 'γp', name: '质子旋磁比', enName: 'Proton gyromagnetic ratio', insertValue: '2.6752218744E8', displayValue: '2.675221874 × 10⁸', unit: 's⁻¹ T⁻¹', group: '11-20', note: '核磁共振 (NMR) 进动频率参数' },
    { code: '14', symbol: 'λCp', name: '质子康普顿波长', enName: 'Proton Compton wavelength', insertValue: '1.32140985539E-15', displayValue: '1.321409855 × 10⁻¹⁵', unit: 'm', group: '11-20', note: 'h / (mp c)' },
    { code: '15', symbol: 'λCn', name: '中子康普顿波长', enName: 'Neutron Compton wavelength', insertValue: '1.31959090581E-15', displayValue: '1.319590906 × 10⁻¹⁵', unit: 'm', group: '11-20', note: 'h / (mn c)' },
    { code: '16', symbol: 'R∞', name: '里德伯常数', enName: 'Rydberg constant', insertValue: '10973731.56816', displayValue: '1.097373157 × 10⁷', unit: 'm⁻¹', group: '11-20', note: '氢原子光谱波长公式 1/λ = R∞(1/n₁²−1/n₂²)' },
    { code: '17', symbol: 'u', name: '原子质量单位', enName: 'Atomic mass constant', insertValue: '1.6605390666E-27', displayValue: '1.660539067 × 10⁻²⁷', unit: 'kg', group: '11-20', note: '1 u ≈ 931.5 MeV 核裂变/聚变计算' },
    { code: '18', symbol: 'μp', name: '质子磁矩', enName: 'Proton magnetic moment', insertValue: '1.41060679736E-26', displayValue: '1.410606797 × 10⁻²⁶', unit: 'J T⁻¹', group: '11-20', note: '质子自旋磁矩' },
    { code: '19', symbol: 'μe', name: '电子磁矩', enName: 'Electron magnetic moment', insertValue: '-9.2847647043E-24', displayValue: '-9.284764704 × 10⁻²⁴', unit: 'J T⁻¹', group: '11-20', note: '电子自旋磁矩' },
    { code: '20', symbol: 'μn', name: '中子磁矩', enName: 'Neutron magnetic moment', insertValue: '-9.6623651E-27', displayValue: '-9.6623651 × 10⁻²⁷', unit: 'J T⁻¹', group: '11-20', note: '中子自旋磁矩' },

    { code: '21', symbol: 'μμ', name: 'μ子磁矩', enName: 'Muon magnetic moment', insertValue: '-4.4904483E-26', displayValue: '-4.4904483 × 10⁻²⁶', unit: 'J T⁻¹', group: '21-30', note: 'μ轻子磁矩' },
    { code: '22', symbol: 'F', name: '法拉第常数', enName: 'Faraday constant', insertValue: '96485.33212', displayValue: '96485.33212', unit: 'C mol⁻¹', group: '21-30', note: '1 mol 电子所带电量 F = Nₐe' },
    { code: '23', symbol: 'e', name: '元电荷 (基本电荷)', enName: 'Elementary charge', insertValue: '1.602176634E-19', displayValue: '1.602176634 × 10⁻¹⁹', unit: 'C', group: '21-30', note: '电子电荷量与 1 eV 焦耳换算' },
    { code: '24', symbol: 'Nₐ', name: '阿伏伽德罗常数', enName: 'Avogadro constant', insertValue: '6.02214076E23', displayValue: '6.02214076 × 10²³', unit: 'mol⁻¹', group: '21-30', note: '1 mol 物质所含微粒数目' },
    { code: '25', symbol: 'k', name: '玻尔兹曼常数', enName: 'Boltzmann constant', insertValue: '1.380649E-23', displayValue: '1.380649 × 10⁻²³', unit: 'J K⁻¹', group: '21-30', note: '气体分子平均动能 Eₖ = (3/2)kT' },
    { code: '26', symbol: 'Vₘ', name: '理想气体摩尔体积', enName: 'Molar volume (273.15K, 100kPa)', insertValue: '22.71095464', displayValue: '22.71095464', unit: 'dm³ mol⁻¹', group: '21-30', note: '标准状况 (STP: 273.15K, 100kPa) 摩尔体积' },
    { code: '27', symbol: 'R', name: '摩尔气体常数', enName: 'Molar gas constant', insertValue: '8.314462618', displayValue: '8.314462618', unit: 'J mol⁻¹ K⁻¹', group: '21-30', note: '理想气体方程 PV = nRT' },
    { code: '28', symbol: 'c₀', name: '真空光速', enName: 'Speed of light in vacuum', insertValue: '299792458', displayValue: '2.99792458 × 10⁸', unit: 'm s⁻¹', group: '21-30', note: '电磁波速度与质能方程 E = mc²' },
    { code: '29', symbol: 'C₁', name: '第一辐射常数', enName: 'First radiation constant', insertValue: '3.741771852E-16', displayValue: '3.741771852 × 10⁻¹⁶', unit: 'W m²', group: '21-30', note: '黑体辐射定律 2πhc²' },
    { code: '30', symbol: 'C₂', name: '第二辐射常数', enName: 'Second radiation constant', insertValue: '1.438776877E-2', displayValue: '1.438776877 × 10⁻²', unit: 'm K', group: '21-30', note: '维恩位移与普朗克黑体辐射 hc/k' },

    { code: '31', symbol: 'σ', name: '斯特藩-玻尔兹曼常数', enName: 'Stefan-Boltzmann constant', insertValue: '5.670374419E-8', displayValue: '5.670374419 × 10⁻⁸', unit: 'W m⁻² K⁻⁴', group: '31-40', note: '天文选修：恒星光度 L = 4πR²σT⁴' },
    { code: '32', symbol: 'ε₀', name: '真空介电常数', enName: 'Electric constant (Vacuum permittivity)', insertValue: '8.8541878128E-12', displayValue: '8.854187813 × 10⁻¹²', unit: 'F m⁻¹', group: '31-40', note: '库仑定律 F = Q₁Q₂/(4πε₀r²) 与电容' },
    { code: '33', symbol: 'μ₀', name: '真空磁导率', enName: 'Magnetic constant (Vacuum permeability)', insertValue: '1.25663706212E-6', displayValue: '1.256637062 × 10⁻⁶', unit: 'N A⁻²', group: '31-40', note: '长直导线与螺线管磁场 B = μ₀nI' },
    { code: '34', symbol: 'Φ₀', name: '磁通量子', enName: 'Magnetic flux quantum', insertValue: '2.067833848E-15', displayValue: '2.067833848 × 10⁻¹⁵', unit: 'Wb', group: '31-40', note: 'h / (2e)' },
    { code: '35', symbol: 'g', name: '标准重力加速度', enName: 'Standard acceleration of gravity', insertValue: '9.80665', displayValue: '9.80665', unit: 'm s⁻²', group: '31-40', note: '标准重力加速度（HKDSE 卷常取 9.81）' },
    { code: '36', symbol: 'G₀', name: '电导量子', enName: 'Conductance quantum', insertValue: '7.748091729E-5', displayValue: '7.748091729 × 10⁻⁵', unit: 'S', group: '31-40', note: '2e² / h' },
    { code: '37', symbol: 'Z₀', name: '真空特性阻抗', enName: 'Characteristic impedance of vacuum', insertValue: '376.730313668', displayValue: '376.7303137', unit: 'Ω', group: '31-40', note: 'μ₀ c₀ ≈ 120π Ω' },
    { code: '38', symbol: 't', name: '摄氏温度零点', enName: 'Celsius temperature offset', insertValue: '273.15', displayValue: '273.15', unit: 'K', group: '31-40', note: '热力学温标 T(K) = t(°C) + 273.15' },
    { code: '39', symbol: 'G', name: '万有引力常数', enName: 'Newtonian constant of gravitation', insertValue: '6.67430E-11', displayValue: '6.67430 × 10⁻¹¹', unit: 'N m² kg⁻²', group: '31-40', note: '牛顿万有引力定律与行星轨道' },
    { code: '40', symbol: 'atm', name: '标准大气压', enName: 'Standard atmosphere', insertValue: '101325', displayValue: '101325', unit: 'Pa', group: '31-40', note: '1 atm = 101.325 kPa' }
  ];

  // HKDSE 考纲常用四舍五入常数（试卷封面公式表标准值）
  const DSE_CONSTANTS = {
    math: [
      { symbol: 'π', name: '圆周率 (Pi)', insertValue: 'π', displayValue: '3.1415926536', unit: '无量纲', note: '圆与扇形弧度计算、三角函数与球体体积' },
      { symbol: 'e', name: '自然常数 (Euler’s Number)', insertValue: 'e', displayValue: '2.7182818285', unit: '无量纲', note: 'M1/M2 指数增长、自然对数与微积分' },
      { symbol: 'φ', name: '黄金比例 (Golden Ratio)', insertValue: '1.6180339887', displayValue: '(1+√5)/2 ≈ 1.6180', unit: '无量纲', note: '数列极限与几何黄金分割' },
      { symbol: '√2', name: '2 的算术平方根', insertValue: '√(2)', displayValue: '1.4142135624', unit: '无量纲', note: '等腰直角三角形、sin/cos 45° 计算' },
      { symbol: '√3', name: '3 的算术平方根', insertValue: '√(3)', displayValue: '1.7320508076', unit: '无量纲', note: '等边三角形、sin/cos 30°/60° 计算' }
    ],
    physics: [
      { symbol: 'g', name: '重力加速度 (HKDSE 试卷取)', insertValue: '9.81', displayValue: '9.81', unit: 'm s⁻²', note: 'HKDSE 物理试卷统一取 g = 9.81 m s⁻²' },
      { symbol: 'c', name: '真空光速 (DSE 取值)', insertValue: '3E8', displayValue: '3.00 × 10⁸', unit: 'm s⁻¹', note: '波动光学、电磁波及质能方程 E=mc²' },
      { symbol: 'h', name: '普朗克常数 (DSE 取值)', insertValue: '6.63E-34', displayValue: '6.63 × 10⁻³⁴', unit: 'J s', note: '选修原子世界 E = hf 考纲参考值' },
      { symbol: 'e', name: '元电荷 (DSE 取值)', insertValue: '1.60E-19', displayValue: '1.60 × 10⁻¹⁹', unit: 'C', note: '电学 Q=Ne 与电子伏特 1 eV 换算' },
      { symbol: 'G', name: '万有引力常数 (DSE 取值)', insertValue: '6.67E-11', displayValue: '6.67 × 10⁻¹¹', unit: 'N m² kg⁻²', note: '力和运动：行星轨道与引力场' },
      { symbol: 'ε₀', name: '真空介电常数 (DSE 取值)', insertValue: '8.85E-12', displayValue: '8.85 × 10⁻¹²', unit: 'C² N⁻¹ m⁻²', note: '电与磁：库仑定律 F = Q₁Q₂/(4πε₀r²)' },
      { symbol: 'mₑ', name: '电子静止质量 (DSE 取值)', insertValue: '9.11E-31', displayValue: '9.11 × 10⁻³¹', unit: 'kg', note: '带电粒子在电场/磁场中的偏转' },
      { symbol: 'u', name: '原子质量单位 (1 u)', insertValue: '1.661E-27', displayValue: '1.661 × 10⁻²⁷', unit: 'kg', note: '核反应质量亏损 (1 u ≈ 931 MeV)' }
    ],
    chemistry: [
      { symbol: 'L / Nₐ', name: '阿伏伽德罗常数 (DSE)', insertValue: '6.02E23', displayValue: '6.02 × 10²³', unit: 'mol⁻¹', note: 'HKDSE 化学摩尔数与粒子数目换算' },
      { symbol: 'R', name: '摩尔气体常数 (DSE)', insertValue: '8.31', displayValue: '8.31', unit: 'J K⁻¹ mol⁻¹', note: '理想气体方程 pV = nRT 与热化学' },
      { symbol: 'F', name: '法拉第常数 (DSE)', insertValue: '96500', displayValue: '96 500', unit: 'C mol⁻¹', note: '电解计算：1 mol 电子所带电量' },
      { symbol: 'Vₘ', name: '气体摩尔体积 (r.t.p.)', insertValue: '24.0', displayValue: '24.0', unit: 'dm³ mol⁻¹', note: '常温常压 (25°C, 1 atm) 下气体体积' },
      { symbol: 'P₀', name: '标准大气压 (1 atm)', insertValue: '101325', displayValue: '101 325', unit: 'Pa', note: '气压单位换算 (101.3 kPa)' },
      { symbol: 'T₀', name: '绝对零度换算基数 (0°C)', insertValue: '273', displayValue: '273 (精密 273.15)', unit: 'K', note: 'T(K) = t(°C) + 273' }
    ]
  };

  // CASIO fx-50FH II 全部 23 个内置公式 (FML 01–23)
  const FX50_FORMULAS_23 = [
    {
      code: '01', name: '二次方程求根公式', enName: 'Quadratic Equation Solution', category: '数学',
      formulaText: 'ax² + bx + c = 0 ⇒ x = (−b ± √(b²−4ac)) / (2a)',
      desc: '直接求解一元二次方程的实根或共轭复根、判别式 Δ 及顶点坐标',
      inputs: [
        { key: 'a', label: '系数 a', unit: '', defaultVal: 2 },
        { key: 'b', label: '系数 b', unit: '', defaultVal: -5 },
        { key: 'c', label: '常数项 c', unit: '', defaultVal: 2 }
      ]
    },
    {
      code: '02', name: '余弦公式 (求第三边)', enName: 'Cosine Theorem', category: '数学',
      formulaText: 'a = √(b² + c² − 2bc cos A)',
      desc: '已知三角形两边 b, c 及其夹角 A，求对边长度 a（遵循当前角度单位）',
      inputs: [
        { key: 'b', label: '边长 b', unit: '', defaultVal: 5 },
        { key: 'c', label: '边长 c', unit: '', defaultVal: 7 },
        { key: 'A', label: '夹角 A', unit: '∠', defaultVal: 60 }
      ]
    },
    {
      code: '03', name: '海伦公式 (三角形面积)', enName: 'Heron’s Formula', category: '数学',
      formulaText: 'S = √(s(s−a)(s−b)(s−c)),  s = (a+b+c)/2',
      desc: '已知三角形三边长 a, b, c 求面积 S 与半周长 s',
      inputs: [
        { key: 'a', label: '边长 a', unit: '', defaultVal: 5 },
        { key: 'b', label: '边长 b', unit: '', defaultVal: 6 },
        { key: 'c', label: '边长 c', unit: '', defaultVal: 7 }
      ]
    },
    {
      code: '04', name: '标准正态分布下尾概率 P(t)', enName: 'Normal Probability P(t)', category: '概率统计',
      formulaText: 'P(t) = Φ(t) = (1/√2π) ∫₋∞ᵗ e^(−u²/2) du',
      desc: 'M1 高频必用：计算标准正态分布 Z ~ N(0,1) 的累积概率 P(Z ≤ t)',
      inputs: [
        { key: 't', label: '标准分数 t (z-score)', unit: '', defaultVal: 1.96 }
      ]
    },
    {
      code: '05', name: '标准正态分布上尾概率 Q(t)', enName: 'Normal Probability Q(t)', category: '概率统计',
      formulaText: 'Q(t) = 1 − Φ(t) = (1/√2π) ∫ₜ^∞ e^(−u²/2) du',
      desc: 'M1 高频必用：计算标准正态分布 Z ~ N(0,1) 的右尾概率 P(Z ≥ t)',
      inputs: [
        { key: 't', label: '标准分数 t (z-score)', unit: '', defaultVal: 1.96 }
      ]
    },
    {
      code: '06', name: '库仑静电力定律', enName: 'Coulomb’s Law', category: '电磁学',
      formulaText: 'F = Q₁Q₂ / (4πε₀ r²)',
      desc: '计算真空中两点电荷 Q₁, Q₂ 在距离 r 处的静电力大小（正值表斥力，负值表引力）',
      inputs: [
        { key: 'Q1', label: '电荷量 Q₁', unit: 'C', defaultVal: 2e-6 },
        { key: 'Q2', label: '电荷量 Q₂', unit: 'C', defaultVal: 3e-6 },
        { key: 'r', label: '间距 r', unit: 'm', defaultVal: 0.3 }
      ]
    },
    {
      code: '07', name: '导体电阻定律', enName: 'Resistance of a Conductor', category: '电磁学',
      formulaText: 'R = ρ · l / S',
      desc: '已知电阻率 ρ、导体长度 l 与横截面积 S 计算电阻 R',
      inputs: [
        { key: 'rho', label: '电阻率 ρ', unit: 'Ω·m', defaultVal: 1.68e-8 },
        { key: 'l', label: '长度 l', unit: 'm', defaultVal: 10 },
        { key: 'S', label: '横截面积 S', unit: 'm²', defaultVal: 1e-6 }
      ]
    },
    {
      code: '08', name: '安培力 / 磁场力', enName: 'Magnetic Force', category: '电磁学',
      formulaText: 'F = I l B sin θ',
      desc: '通电直导线在匀强磁场中所受磁场力（遵循当前角度制）',
      inputs: [
        { key: 'I', label: '电流 I', unit: 'A', defaultVal: 2.5 },
        { key: 'l', label: '有效长度 l', unit: 'm', defaultVal: 0.4 },
        { key: 'B', label: '磁感应强度 B', unit: 'T', defaultVal: 0.8 },
        { key: 'theta', label: '夹角 θ', unit: '∠', defaultVal: 90 }
      ]
    },
    {
      code: '09', name: 'RC 串联电阻端电压变化', enName: 'Terminal Voltage in RC Circuit', category: '电路',
      formulaText: 'V_R = V₀ · e^(−t / (RC))',
      desc: 'RC 串联电路充电/放电瞬间电阻 R 两端瞬时电压随时间 t 的指数变化',
      inputs: [
        { key: 'V0', label: '初始电压 V₀', unit: 'V', defaultVal: 12 },
        { key: 'R', label: '电阻 R', unit: 'Ω', defaultVal: 1000 },
        { key: 'C', label: '电容 C', unit: 'F', defaultVal: 0.001 },
        { key: 't', label: '时间 t', unit: 's', defaultVal: 1 }
      ]
    },
    {
      code: '10', name: '电压增益 (分贝 dB)', enName: 'Voltage Gain', category: '电路',
      formulaText: 'G_v = 20 · log₁₀(V_out / V_in)',
      desc: '计算放大器或信号网络的电压分贝增益 (dB) 与放大倍数',
      inputs: [
        { key: 'Vout', label: '输出电压 V_out', unit: 'V', defaultVal: 10 },
        { key: 'Vin', label: '输入电压 V_in', unit: 'V', defaultVal: 0.5 }
      ]
    },
    {
      code: '11', name: 'LRC 串联电路总阻抗', enName: 'Impedance in LRC Series Circuit', category: '电路',
      formulaText: 'Z = √(R² + (2πfL − 1/(2πfC))²)',
      desc: '计算交流串联谐振电路的阻抗 Z、电抗 X 与相位角 φ',
      inputs: [
        { key: 'R', label: '电阻 R', unit: 'Ω', defaultVal: 100 },
        { key: 'L', label: '电感 L', unit: 'H', defaultVal: 0.2 },
        { key: 'C', label: '电容 C', unit: 'F', defaultVal: 1e-5 },
        { key: 'f', label: '频率 f', unit: 'Hz', defaultVal: 50 }
      ]
    },
    {
      code: '12', name: 'LRC 并联电路总阻抗', enName: 'Impedance in LRC Parallel Circuit', category: '电路',
      formulaText: 'Z = 1 / √((1/R)² + (2πfC − 1/(2πfL))²)',
      desc: '计算交流并联 LRC 电路的总阻抗 Z 与总导纳 Y',
      inputs: [
        { key: 'R', label: '电阻 R', unit: 'Ω', defaultVal: 100 },
        { key: 'L', label: '电感 L', unit: 'H', defaultVal: 0.2 },
        { key: 'C', label: '电容 C', unit: 'F', defaultVal: 1e-5 },
        { key: 'f', label: '频率 f', unit: 'Hz', defaultVal: 50 }
      ]
    },
    {
      code: '13', name: 'LC 电振荡谐振频率', enName: 'Frequency of Electric Oscillation', category: '电路',
      formulaText: 'f = 1 / (2π√(LC))',
      desc: '计算 LC 振荡回路的固有谐振频率 f 与周期 T',
      inputs: [
        { key: 'L', label: '电感 L', unit: 'H', defaultVal: 0.01 },
        { key: 'C', label: '电容 C', unit: 'F', defaultVal: 1e-6 }
      ]
    },
    {
      code: '14', name: '自由落体下落距离', enName: 'Distance of Drop', category: '力学',
      formulaText: 's = v₀t + ½ g t²',
      desc: '计算初速度 v₀ 下匀加速自由下落时间 t 的位移 s 与末速度 v（DSE 默认 g=9.81）',
      inputs: [
        { key: 'v0', label: '初速度 v₀', unit: 'm/s', defaultVal: 0 },
        { key: 't', label: '下落时间 t', unit: 's', defaultVal: 2 },
        { key: 'g', label: '重力加速度 g', unit: 'm/s²', defaultVal: 9.81 }
      ]
    },
    {
      code: '15', name: '单摆周期公式', enName: 'Cycle of Simple Pendulum', category: '力学',
      formulaText: 'T = 2π √(L / g)',
      desc: '计算摆长为 L 的单摆小角度简谐运动周期 T 与频率 f',
      inputs: [
        { key: 'L', label: '摆长 L', unit: 'm', defaultVal: 1.0 },
        { key: 'g', label: '重力加速度 g', unit: 'm/s²', defaultVal: 9.81 }
      ]
    },
    {
      code: '16', name: '弹簧振子周期公式', enName: 'Cycle of Spring Pendulum', category: '力学',
      formulaText: 'T = 2π √(m / k)',
      desc: '计算质量 m 挂于劲度系数 k 的轻弹簧做简谐运动的周期 T',
      inputs: [
        { key: 'm', label: '振子质量 m', unit: 'kg', defaultVal: 0.5 },
        { key: 'k', label: '劲度系数 k', unit: 'N/m', defaultVal: 20 }
      ]
    },
    {
      code: '17', name: '多普勒效应频率', enName: 'Doppler Effect', category: '波动',
      formulaText: 'f′ = f · (v + v_o) / (v − v_s)',
      desc: '波源朝观察者运动取正 v_s、观察者朝波源运动取正 v_o；远离则输入负值',
      inputs: [
        { key: 'f', label: '波源频率 f', unit: 'Hz', defaultVal: 440 },
        { key: 'v', label: '波速 v', unit: 'm/s', defaultVal: 340 },
        { key: 'vo', label: '观察者接近速度 v_o', unit: 'm/s', defaultVal: 10 },
        { key: 'vs', label: '波源接近速度 v_s', unit: 'm/s', defaultVal: 20 }
      ]
    },
    {
      code: '18', name: '理想气体状态方程', enName: 'Equation of State of Ideal Gas', category: '热学化学',
      formulaText: 'P · V = n · R · T  (R = 8.314462618)',
      desc: '给定任意三个状态量，求解压强 P（支持选择求解目标）',
      inputs: [
        { key: 'n', label: '物质的量 n', unit: 'mol', defaultVal: 2 },
        { key: 'T', label: '热力学温度 T', unit: 'K', defaultVal: 298.15 },
        { key: 'V', label: '体积 V', unit: 'm³', defaultVal: 0.048 },
        { key: 'R', label: '气体常数 R', unit: 'J/(mol·K)', defaultVal: 8.314462618 }
      ]
    },
    {
      code: '19', name: '向心力 / 离心力公式', enName: 'Centrifugal Force', category: '力学',
      formulaText: 'F = m v² / r',
      desc: '计算质量 m 以切向速度 v 绕半径 r 做匀速圆周运动所需的向心力与向心加速度',
      inputs: [
        { key: 'm', label: '质量 m', unit: 'kg', defaultVal: 2 },
        { key: 'v', label: '线速度 v', unit: 'm/s', defaultVal: 6 },
        { key: 'r', label: '轨道半径 r', unit: 'm', defaultVal: 1.5 }
      ]
    },
    {
      code: '20', name: '弹性势能公式', enName: 'Elastic Potential Energy', category: '力学',
      formulaText: 'E_p = ½ k x²',
      desc: '计算劲度系数 k 的弹性体形变量为 x 时所储存的弹性势能',
      inputs: [
        { key: 'k', label: '劲度系数 k', unit: 'N/m', defaultVal: 200 },
        { key: 'x', label: '形变量 x', unit: 'm', defaultVal: 0.1 }
      ]
    },
    {
      code: '21', name: '伯努利流体方程', enName: 'Bernoulli’s Theorem', category: '流体力学',
      formulaText: 'P + ½ρv² + ρgh = Constant',
      desc: '计算不可压缩稳定流体流线上的总压与动压、静压及重力势压之和',
      inputs: [
        { key: 'P', label: '静压强 P', unit: 'Pa', defaultVal: 101325 },
        { key: 'rho', label: '流体密度 ρ', unit: 'kg/m³', defaultVal: 1000 },
        { key: 'v', label: '流速 v', unit: 'm/s', defaultVal: 3 },
        { key: 'h', label: '高度 h', unit: 'm', defaultVal: 2 },
        { key: 'g', label: '重力加速度 g', unit: 'm/s²', defaultVal: 9.81 }
      ]
    },
    {
      code: '22', name: '视距测量 (高差 h)', enName: 'Stadia Calculation (Height)', category: '测量几何',
      formulaText: 'h = K · l · ½ sin(2θ) + C · sin θ',
      desc: '光学经纬仪视距测量两点高差 h（通常乘常数 K=100, 加常数 C=0）',
      inputs: [
        { key: 'K', label: '乘常数 K', unit: '', defaultVal: 100 },
        { key: 'l', label: '视距丝读数差 l', unit: 'm', defaultVal: 1.25 },
        { key: 'theta', label: '仰角 θ', unit: '∠', defaultVal: 15 },
        { key: 'C', label: '加常数 C', unit: 'm', defaultVal: 0 }
      ]
    },
    {
      code: '23', name: '视距测量 (水平距离 S)', enName: 'Stadia Calculation (Distance)', category: '测量几何',
      formulaText: 'S = K · l · cos²θ + C · cos θ',
      desc: '光学经纬仪视距测量测站至标尺的水平距离 S',
      inputs: [
        { key: 'K', label: '乘常数 K', unit: '', defaultVal: 100 },
        { key: 'l', label: '视距丝读数差 l', unit: 'm', defaultVal: 1.25 },
        { key: 'theta', label: '仰角 θ', unit: '∠', defaultVal: 15 },
        { key: 'C', label: '加常数 C', unit: 'm', defaultVal: 0 }
      ]
    }
  ];

  // 默认装入 P1–P4 的 HKDSE 必入程序（总字节数严格控制 <= 680 Bytes）
  const FX50_DEFAULT_PROGRAMS = [
    {
      slot: 0,
      id: 'P1',
      name: '一元二次方程 (含复根与顶点)',
      category: 'DSE 必入',
      mode: 'CMPLX',
      desc: '输入 ax²+bx+c=0 的系数 a, b, c，依次输出判别式 Δ、两根 x₁, x₂（含虚根）及抛物线顶点坐标 (h, k)',
      sampleInputs: [1, -4, 13],
      code: [
        '?"a"→A:?"b"→B:?"c"→C:',
        'B²-4AC→D:',
        '"Δ":D◢',
        '(-B+√(D))÷(2A)→X:',
        '"x1":X◢',
        '(-B-√(D))÷(2A)→Y:',
        '"x2":Y◢',
        '-B÷(2A)→E:',
        '"h":E◢',
        'C-B²÷(4A)→F:',
        '"k":F◢'
      ].join('\n')
    },
    {
      slot: 1,
      id: 'P2',
      name: '二元一次联立方程 (2×2)',
      category: 'DSE 必入',
      mode: 'COMP',
      desc: '求解 a₁x + b₁y = c₁ 与 a₂x + b₂y = c₂，输入 6 个系数输出行列式 D 及唯一解 x, y',
      sampleInputs: [2, 3, 13, 5, -2, 4],
      code: [
        '?"a1"→A:?"b1"→B:?"c1"→C:',
        '?"a2"→D:?"b2"→E:?"c2"→F:',
        'AE-BD→M:',
        '"D":M◢',
        'M=0⇒Goto 1:',
        '(CE-BF)÷M→X:',
        '"x":X◢',
        '(AF-CD)÷M→Y:',
        '"y":Y◢',
        'Stop:',
        'Lbl 1:',
        '"NoUnique":0◢'
      ].join('\n')
    },
    {
      slot: 2,
      id: 'P3',
      name: '一元三次方程求根 (Cardano)',
      category: 'DSE 皇牌',
      mode: 'CMPLX',
      desc: '求解 ax³+bx²+cx+d=0（fx-50FH II 内置无三次方程，DSE 考场必备！支持全实根或 1 实 2 共轭复根）',
      sampleInputs: [1, -6, 11, -6],
      code: [
        'Deg:?"a"→A:?"b"→B:?"c"→C:?"d"→D:',
        'B÷A→E:C÷A→F:D÷A→M:',
        'F-E²÷3→P:',
        '2E³÷27-EF÷3+M→Q:',
        'Q²÷4+P³÷27→R:',
        '-E÷3→S:',
        'R≥0⇒Goto 1:',
        '√(-P÷3)→T:',
        'cos⁻¹(-Q÷(2T³))→U:',
        '2Tcos(U÷3)+S→X:"x1":X◢',
        '2Tcos((U+360)÷3)+S→Y:"x2":Y◢',
        '2Tcos((U+720)÷3)+S→Z:"x3":Z◢',
        'Stop:',
        'Lbl 1:',
        '∛(-Q÷2+√(R))→U:',
        '∛(-Q÷2-√(R))→V:',
        'U+V+S→X:"x1":X◢',
        '-(U+V)÷2+S+√(3)÷2×(U-V)i→Y:"x2":Y◢',
        '-(U+V)÷2+S-√(3)÷2×(U-V)i→Z:"x3":Z◢'
      ].join('\n')
    },
    {
      slot: 3,
      id: 'P4',
      name: '圆的方程：圆心与半径',
      category: 'DSE 必入',
      mode: 'COMP',
      desc: '输入圆的一般式 Ax²+Ay²+Dx+Ey+F=0 的 A, D, E, F，直接计算圆心坐标 (h, k) 与半径 r',
      sampleInputs: [2, -8, 12, -24],
      code: [
        '?"A"→A:?"D"→D:?"E"→E:?"F"→F:',
        '-D÷(2A)→X:',
        '-E÷(2A)→Y:',
        '"h":X◢',
        '"k":Y◢',
        'X²+Y²-F÷A→M:',
        '"r²":M◢',
        'M<0⇒Goto 1:',
        '√(M)→C:',
        '"r":C◢',
        'Stop:',
        'Lbl 1:',
        '"ImagCircle":0◢'
      ].join('\n')
    }
  ];

  // WebCal 风格 HKDSE 完整程序模板库（共 8 个，可一键载入任意 P1–P4 槽位）
  const FX50_PROGRAM_LIBRARY = [
    ...FX50_DEFAULT_PROGRAMS,
    {
      id: 'LIB_CENTRES',
      name: '三角形四心 (形心/外心/垂心/内心)',
      category: '坐标几何',
      mode: 'COMP',
      desc: '依次输入三顶点 (x₁,y₁), (x₂,y₂), (x₃,y₃)，一次性输出形心 G、外心 O、垂心 H 与内心 I 坐标',
      sampleInputs: [0, 0, 6, 0, 0, 8],
      code: [
        '?"x1"→A:?"y1"→B:?"x2"→C:?"y2"→D:?"x3"→E:?"y3"→F:',
        '(A+C+E)÷3→G:(B+D+F)÷3→H:',
        '"Gx":G◢ "Gy":H◢',
        '2(A(D-F)+C(F-B)+E(B-D))→M:',
        '((A²+B²)(D-F)+(C²+D²)(F-B)+(E²+F²)(B-D))÷M→P:',
        '((A²+B²)(E-C)+(C²+D²)(A-E)+(E²+F²)(C-A))÷M→Q:',
        '"Ox":P◢ "Oy":Q◢',
        'A+C+E-2P→R:B+D+F-2Q→S:',
        '"Hx":R◢ "Hy":S◢',
        '√((C-E)²+(D-F)²)→U:',
        '√((A-E)²+(B-F)²)→V:',
        '√((A-C)²+(B-D)²)→W:',
        '(UA+VC+WE)÷(U+V+W)→X:',
        '(UB+VD+WF)÷(U+V+W)→Y:',
        '"Ix":X◢ "Iy":Y◢'
      ].join('\n')
    },
    {
      id: 'LIB_LINE_CIRCLE',
      name: '直线 y=mx+c 与圆交点',
      category: '坐标几何',
      mode: 'CMPLX',
      desc: '输入圆 x²+y²+Dx+Ey+F=0 与直线 y=mx+c 的 D,E,F,m,c，输出交点坐标 (x₁,y₁) 与 (x₂,y₂)',
      sampleInputs: [0, 0, -25, 1, 1],
      code: [
        '?"D"→D:?"E"→E:?"F"→F:?"m"→M:?"c"→C:',
        '1+M²→A:',
        '2MC+D+EM→B:',
        'C²+EC+F→P:',
        'B²-4AP→Q:"Δ":Q◢',
        '(-B+√(Q))÷(2A)→X:"x1":X◢',
        'MX+C→Y:"y1":Y◢',
        '(-B-√(Q))÷(2A)→R:"x2":R◢',
        'MR+C→S:"y2":S◢'
      ].join('\n')
    },
    {
      id: 'LIB_TRI_SSS',
      name: '已知三边解三角形 (SSS)',
      category: '三角学',
      mode: 'COMP',
      desc: '输入三角形三边 a, b, c，按当前角度制输出三角 A, B, C 及海伦面积 S',
      sampleInputs: [5, 6, 7],
      code: [
        '?"a"→A:?"b"→B:?"c"→C:',
        'cos⁻¹((B²+C²-A²)÷(2BC))→X:"A":X◢',
        'cos⁻¹((A²+C²-B²)÷(2AC))→Y:"B":Y◢',
        'cos⁻¹((A²+B²-C²)÷(2AB))→Z:"C":Z◢',
        '(A+B+C)÷2→M:',
        '√(M(M-A)(M-B)(M-C))→S:"Area":S◢'
      ].join('\n')
    },
    {
      id: 'LIB_AS_GS',
      name: '等差 / 等比数列 (第n项与前n项和)',
      category: '数列',
      mode: 'COMP',
      desc: '输入首项 a、公差 d、公比 r 与项数 n，计算等差第n项 T_n, S_n 及等比 G_n, S_n(GS)',
      sampleInputs: [3, 2, 2, 5],
      code: [
        '?"a"→A:?"d"→D:?"r"→R:?"n"→N:',
        'A+(N-1)D→X:"AS_Tn":X◢',
        'N÷2×(2A+(N-1)D)→Y:"AS_Sn":Y◢',
        'AR^(N-1)→E:"GS_Tn":E◢',
        'R=1⇒Goto 1:',
        'A(1-R^N)÷(1-R)→F:"GS_Sn":F◢',
        'Stop:',
        'Lbl 1:',
        'NA→F:"GS_Sn":F◢'
      ].join('\n')
    }
  ];

  // DSE 科学计算与各工具预设示例
  const DSE_QUICK_EXAMPLES = [
    { label: '三角恒等', expr: 'sin(60)^2+cos(60)^2', desc: 'sin²60° + cos²60° = 1' },
    { label: '组合概率', expr: '5nCr2×(1÷2)^2×(1÷2)^3', desc: '二项分布 P(X=2)' },
    { label: '分数计算', expr: '1⌟2⌟3+2⌟1⌟6', desc: '1⅔ + 2⅙ = 3⅚' },
    { label: '余弦定理', expr: '√(5^2+7^2-2×5×7×cos(60))', desc: '已知两边夹角求第三边' }
  ];

  const TOOL_PRESETS = {
    quadratic: { a: 2, b: -5, c: 2 },
    linear2: { a1: 2, b1: 3, c1: 13, a2: 5, b2: -2, c2: 4 },
    linear3: [
      [1, 1, 1, 6],
      [2, -1, 1, 3],
      [1, 2, -1, 2]
    ],
    cubic: { a: 1, b: -6, c: 11, d: -6 },
    statsRaw: '12, 15, 18, 18, 20, 22, 24, 25, 28, 30',
    statsGrouped: [
      { value: 10, freq: 2 },
      { value: 15, freq: 4 },
      { value: 20, freq: 6 },
      { value: 25, freq: 3 },
      { value: 30, freq: 1 }
    ],
    regPairs: [
      { x: 1, y: 2.1 },
      { x: 2, y: 3.9 },
      { x: 3, y: 6.2 },
      { x: 4, y: 7.8 },
      { x: 5, y: 10.3 }
    ],
    complex: { a1: 3, b1: 4, op: 'mul', a2: 1, b2: -2 },
    base: { value: '101101', fromBase: 2 }
  };

  return {
    FX50_KEYPAD,
    SCIENTIFIC_KEYS,
    MAIN_KEYS,
    CASIO_CONSTANTS_40,
    DSE_CONSTANTS,
    FX50_FORMULAS_23,
    FX50_DEFAULT_PROGRAMS,
    FX50_PROGRAM_LIBRARY,
    DSE_QUICK_EXAMPLES,
    TOOL_PRESETS
  };
});
