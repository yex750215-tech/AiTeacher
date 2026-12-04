/**
 * HKDSE / CASIO fx-50FH II 科学计算核心引擎 (前端/计算器/脚本/科学计算引擎.js)
 * 纯手写词法分析器 + 递归下降语法解析器（零 eval / new Function）
 * 支持：隐式乘法、Deg/Rad/Gra 精确三角归约、双曲/反双曲、变量 A–F/X/Y/M、
 *       a b/c (⌟) 带分数与假分数、°′″ 度分秒、Pol/Rec、ENG 工程记数、S⇔D、CMPLX 复数表达式求值
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.DSECalcEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const SURD_BASES = [2, 3, 5, 6, 7, 10, 11, 13, 15];
  const CASIO_PRIMARY_VARS = new Set(['A', 'B', 'C', 'D', 'E', 'F', 'X', 'Y', 'M']);
  const ALL_UPPER_VARS = new Set('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));

  function CalcError(message, code) {
    const err = new Error(message);
    err.name = 'CalcError';
    err.code = code || 'CALC_ERROR';
    return err;
  }

  function cleanFloat(n) {
    if (typeof n !== 'number' || Number.isNaN(n)) return NaN;
    if (!Number.isFinite(n)) return n;
    if (n === 0) return 0;
    const roundedInt = Math.round(n);
    if (roundedInt !== 0 && Math.abs(n - roundedInt) < 1e-12 * Math.abs(n)) {
      return roundedInt;
    }
    const cleaned = Number(n.toPrecision(14));
    return cleaned === 0 ? 0 : cleaned;
  }

  function cleanAddSub(a, b, res) {
    const scale = Math.max(Math.abs(a), Math.abs(b));
    if (scale > 0 && Math.abs(res) < 1e-13 * scale) return 0;
    return res;
  }

  function gcd(a, b) {
    let x = Math.abs(Math.round(a));
    let y = Math.abs(Math.round(b));
    while (y !== 0) {
      const t = x % y;
      x = y;
      y = t;
    }
    return x || 1;
  }

  // 连分数逼近：在 maxDen 范围内寻找与 x 误差 < tol 的有理分数 p/q
  function approximateFraction(x, maxDen, tol) {
    if (!Number.isFinite(x)) return null;
    if (x === 0) return { p: 0, q: 1 };
    if (Math.abs(x) < 1e-9) return null;
    const limit = maxDen || 9999;
    const epsilon = tol || 1e-10;
    const sign = x < 0 ? -1 : 1;
    const absX = Math.abs(x);

    let h1 = 1, h0 = 0;
    let k1 = 0, k0 = 1;
    let b = absX;

    for (let i = 0; i < 32; i++) {
      const a = Math.floor(b);
      const h2 = a * h1 + h0;
      const k2 = a * k1 + k0;
      if (k2 > limit) break;
      h0 = h1; h1 = h2;
      k0 = k1; k1 = k2;
      if (k1 > 0 && h1 > 0 && Math.abs(absX - h1 / k1) < epsilon * Math.max(1, absX)) {
        return { p: sign * h1, q: k1 };
      }
      const frac = b - a;
      if (frac < 1e-13) break;
      b = 1 / frac;
    }

    if (k1 > 0 && h1 > 0 && Math.abs(absX - h1 / k1) < epsilon * Math.max(1, absX)) {
      return { p: sign * h1, q: k1 };
    }
    return null;
  }

  // S⇔D 精确形式识别：分数 p/q -> π 的有理倍 -> 二次根式 a√b/c
  function toExactForm(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return null;
    const val = cleanFloat(value);
    if (val === 0) return '0';

    const nearestInt = Math.round(val);
    if (nearestInt !== 0 && Math.abs(val - nearestInt) < 1e-11 * Math.abs(val)) {
      return String(nearestInt);
    }

    // 1. 有理分数 p/q
    const frac = approximateFraction(val, 9999, 1e-10);
    if (frac && frac.q > 1) {
      return `${frac.p}/${frac.q}`;
    }

    // 2. π 的有理倍
    const piRatio = val / Math.PI;
    const piFrac = approximateFraction(piRatio, 36, 1e-10);
    if (piFrac && piFrac.p !== 0) {
      const { p, q } = piFrac;
      const sign = p < 0 ? '-' : '';
      const absP = Math.abs(p);
      const numStr = absP === 1 ? 'π' : `${absP}π`;
      return q === 1 ? `${sign}${numStr}` : `${sign}${numStr}/${q}`;
    }

    // 3. 简单二次根式 a√b / c
    for (let bi = 0; bi < SURD_BASES.length; bi++) {
      const b = SURD_BASES[bi];
      const sqrtB = Math.sqrt(b);
      for (let c = 1; c <= 12; c++) {
        const k = (val * c) / sqrtB;
        const a = Math.round(k);
        if (a !== 0 && Math.abs(a) <= 48 && Math.abs(val - (a * sqrtB) / c) < 1e-9) {
          const g = gcd(a, c);
          const simpA = a / g;
          const simpC = c / g;
          const sign = simpA < 0 ? '-' : '';
          const absA = Math.abs(simpA);
          const numStr = absA === 1 ? `√${b}` : `${absA}√${b}`;
          return simpC === 1 ? `${sign}${numStr}` : `${sign}${numStr}/${simpC}`;
        }
      }
    }

    return null;
  }

  // fx-50FH II 带分数形式 (a ⌟ b ⌟ c)
  function toMixedFraction(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return null;
    const val = cleanFloat(value);
    if (val === 0) return '0';
    const frac = approximateFraction(val, 9999, 1e-10);
    if (!frac) return null;
    if (frac.q === 1) return String(frac.p);
    const sign = frac.p < 0 ? '-' : '';
    const absP = Math.abs(frac.p);
    const whole = Math.floor(absP / frac.q);
    const rem = absP % frac.q;
    if (whole === 0) return `${sign}${rem} ⌟ ${frac.q}`;
    return `${sign}${whole} ⌟ ${rem} ⌟ ${frac.q}`;
  }

  // fx-50FH II 假分数形式 (d ⌟ c)
  function toImproperFraction(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return null;
    const val = cleanFloat(value);
    if (val === 0) return '0';
    const frac = approximateFraction(val, 9999, 1e-10);
    if (!frac) return null;
    if (frac.q === 1) return String(frac.p);
    return `${frac.p} ⌟ ${frac.q}`;
  }

  // 十进制度数转度分秒 (D° M′ S″)
  function toDMS(degValue) {
    if (typeof degValue !== 'number' || !Number.isFinite(degValue)) return null;
    const sign = degValue < 0 ? '-' : '';
    let totalSeconds = Math.round(Math.abs(degValue) * 3600 * 100) / 100;
    const degrees = Math.floor(totalSeconds / 3600);
    totalSeconds -= degrees * 3600;
    const minutes = Math.floor(totalSeconds / 60);
    let seconds = Math.round((totalSeconds - minutes * 60) * 100) / 100;
    let finalMin = minutes;
    let finalDeg = degrees;
    if (seconds >= 60) {
      seconds = 0;
      finalMin += 1;
    }
    if (finalMin >= 60) {
      finalMin = 0;
      finalDeg += 1;
    }
    return `${sign}${finalDeg}° ${finalMin}′ ${seconds}″`;
  }

  // 工程记数法 (ENG：指数为 3 的整数倍，支持 ENG / ←ENG 平移)
  function formatEng(value, shiftSteps) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return { text: 'Error', mantissa: 0, exp: 0 };
    }
    const v = cleanFloat(value);
    if (v === 0) {
      const exp = -(Number(shiftSteps) || 0) * 3;
      return { text: `0 × 10^${exp}`, mantissa: 0, exp };
    }
    const baseExp3 = Math.floor(Math.log10(Math.abs(v)) / 3) * 3;
    const shift = Number.isInteger(shiftSteps) ? shiftSteps : 0;
    const targetExp = baseExp3 - shift * 3;
    const mantissaRaw = v / Math.pow(10, targetExp);
    const mantissa = cleanFloat(Number(mantissaRaw.toPrecision(10)));
    return {
      text: `${mantissa} × 10^${targetExp}`,
      mantissa,
      exp: targetExp
    };
  }

  function toSciNotation(v, mantissaDecimals) {
    const dec = typeof mantissaDecimals === 'number' ? mantissaDecimals : 6;
    const raw = v.toExponential(dec);
    const parts = raw.split('e');
    const mantissa = parts[0].replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '');
    const expNum = parseInt(parts[1], 10);
    return `${mantissa} × 10^${expNum}`;
  }

  function formatNumber(value, options) {
    const opts = options || {};
    const mode = opts.mode || 'NORM';
    const fixDigits = Number.isInteger(opts.fixDigits) ? Math.min(9, Math.max(0, opts.fixDigits)) : 2;
    const sigDigits = Number.isInteger(opts.sigDigits) ? Math.min(10, Math.max(1, opts.sigDigits)) : 3;

    if (typeof value !== 'number' || Number.isNaN(value)) return 'Error';
    if (!Number.isFinite(value)) return value > 0 ? '∞' : '-∞';

    const v = cleanFloat(value);
    if (v === 0) {
      if (mode === 'FIX') return Number(0).toFixed(fixDigits);
      if (mode === 'SCI') return '0 × 10^0';
      if (mode === 'ENG') return formatEng(0, opts.engShift).text;
      return '0';
    }

    if (mode === 'FIX') {
      if (Math.abs(v) >= 1e12) return toSciNotation(v, 6);
      const str = v.toFixed(fixDigits);
      return str === '-0' || str === '-0.' + '0'.repeat(fixDigits) ? Number(0).toFixed(fixDigits) : str;
    }

    if (mode === 'SIG3') {
      if (Math.abs(v) >= 1e12 || Math.abs(v) < 1e-6) {
        return toSciNotation(v, sigDigits - 1);
      }
      const sigStr = Number(v.toPrecision(sigDigits)).toString();
      return sigStr.includes('e') || sigStr.includes('E') ? toSciNotation(v, sigDigits - 1) : sigStr;
    }

    if (mode === 'SCI') {
      return toSciNotation(v, 5);
    }

    if (mode === 'ENG') {
      return formatEng(v, opts.engShift).text;
    }

    // NORM 模式
    const absV = Math.abs(v);
    if (absV >= 1e12 || (absV > 0 && absV < 1e-7)) {
      return toSciNotation(v, 8);
    }

    const fixed12 = Number(v.toPrecision(12));
    let out = String(fixed12);
    if (out.includes('e') || out.includes('E')) {
      return toSciNotation(v, 8);
    }
    return out;
  }

  // ----------------- 数学基础与角度归约 -----------------

  function normalizeAngleMode(angleMode) {
    if (angleMode === 'RAD') return 'RAD';
    if (angleMode === 'GRA') return 'GRA';
    return 'DEG';
  }

  function angleToRad(val, angleMode) {
    const mode = normalizeAngleMode(angleMode);
    if (mode === 'RAD') return val;
    if (mode === 'GRA') return (val * Math.PI) / 200;
    return (val * Math.PI) / 180;
  }

  function radToAngle(rad, angleMode) {
    const mode = normalizeAngleMode(angleMode);
    if (mode === 'RAD') return rad;
    if (mode === 'GRA') return (rad * 200) / Math.PI;
    return (rad * 180) / Math.PI;
  }

  function degToCurrentAngle(degVal, angleMode) {
    const mode = normalizeAngleMode(angleMode);
    if (mode === 'RAD') return (degVal * Math.PI) / 180;
    if (mode === 'GRA') return (degVal * 200) / 180;
    return degVal;
  }

  function factorial(n) {
    if (!Number.isFinite(n) || n < 0 || Math.abs(n - Math.round(n)) > 1e-12) {
      throw CalcError('Math Error: 阶乘仅支持非负整数', 'FACTORIAL_DOMAIN');
    }
    const k = Math.round(n);
    if (k > 170) throw CalcError('Math Error: 阶乘结果超出数值范围', 'OVERFLOW');
    let res = 1;
    for (let i = 2; i <= k; i++) res *= i;
    return res;
  }

  function nCr(n, r) {
    if (
      !Number.isFinite(n) || !Number.isFinite(r) ||
      n < 0 || r < 0 ||
      Math.abs(n - Math.round(n)) > 1e-12 ||
      Math.abs(r - Math.round(r)) > 1e-12
    ) {
      throw CalcError('Math Error: nCr 要求 n, r 为非负整数', 'NCR_DOMAIN');
    }
    const ni = Math.round(n);
    let ri = Math.round(r);
    if (ri > ni) throw CalcError('Math Error: nCr 要求 r ≤ n', 'NCR_RANGE');
    if (ri === 0 || ri === ni) return 1;
    if (ri > ni - ri) ri = ni - ri;
    let res = 1;
    for (let i = 1; i <= ri; i++) {
      res = (res * (ni - ri + i)) / i;
    }
    return Math.round(res);
  }

  function nPr(n, r) {
    if (
      !Number.isFinite(n) || !Number.isFinite(r) ||
      n < 0 || r < 0 ||
      Math.abs(n - Math.round(n)) > 1e-12 ||
      Math.abs(r - Math.round(r)) > 1e-12
    ) {
      throw CalcError('Math Error: nPr 要求 n, r 为非负整数', 'NPR_DOMAIN');
    }
    const ni = Math.round(n);
    const ri = Math.round(r);
    if (ri > ni) throw CalcError('Math Error: nPr 要求 r ≤ n', 'NPR_RANGE');
    let res = 1;
    for (let i = 0; i < ri; i++) {
      res *= (ni - i);
    }
    return res;
  }

  function nthRoot(n, x) {
    if (!Number.isFinite(n) || !Number.isFinite(x) || n === 0) {
      throw CalcError('Math Error: 根指数不能为 0', 'ROOT_ZERO');
    }
    if (x === 0) {
      if (n < 0) throw CalcError('Math Error: 0 不能取负次根', 'DIV_ZERO');
      return 0;
    }
    if (x < 0) {
      const roundedN = Math.round(n);
      if (Math.abs(n - roundedN) < 1e-12 && Math.abs(roundedN % 2) === 1) {
        return -Math.pow(-x, 1 / roundedN);
      }
      throw CalcError('Math Error: 负数不能开偶次或非整数次方根', 'ROOT_NEGATIVE');
    }
    return Math.pow(x, 1 / n);
  }

  function trigSin(x, angleMode) {
    const mode = normalizeAngleMode(angleMode);
    if (mode === 'DEG') {
      const deg = ((x % 360) + 360) % 360;
      if (Math.abs(deg) < 1e-12 || Math.abs(deg - 180) < 1e-12 || Math.abs(deg - 360) < 1e-12) return 0;
      if (Math.abs(deg - 90) < 1e-12) return 1;
      if (Math.abs(deg - 270) < 1e-12) return -1;
      if (Math.abs(deg - 30) < 1e-12 || Math.abs(deg - 150) < 1e-12) return 0.5;
      if (Math.abs(deg - 210) < 1e-12 || Math.abs(deg - 330) < 1e-12) return -0.5;
      return Math.sin((x * Math.PI) / 180);
    }
    if (mode === 'GRA') {
      const gra = ((x % 400) + 400) % 400;
      if (Math.abs(gra) < 1e-12 || Math.abs(gra - 200) < 1e-12 || Math.abs(gra - 400) < 1e-12) return 0;
      if (Math.abs(gra - 100) < 1e-12) return 1;
      if (Math.abs(gra - 300) < 1e-12) return -1;
      return Math.sin((x * Math.PI) / 200);
    }
    const res = Math.sin(x);
    return Math.abs(res) < 1e-14 ? 0 : res;
  }

  function trigCos(x, angleMode) {
    const mode = normalizeAngleMode(angleMode);
    if (mode === 'DEG') {
      const deg = ((x % 360) + 360) % 360;
      if (Math.abs(deg - 90) < 1e-12 || Math.abs(deg - 270) < 1e-12) return 0;
      if (Math.abs(deg) < 1e-12 || Math.abs(deg - 360) < 1e-12) return 1;
      if (Math.abs(deg - 180) < 1e-12) return -1;
      if (Math.abs(deg - 60) < 1e-12 || Math.abs(deg - 300) < 1e-12) return 0.5;
      if (Math.abs(deg - 120) < 1e-12 || Math.abs(deg - 240) < 1e-12) return -0.5;
      return Math.cos((x * Math.PI) / 180);
    }
    if (mode === 'GRA') {
      const gra = ((x % 400) + 400) % 400;
      if (Math.abs(gra - 100) < 1e-12 || Math.abs(gra - 300) < 1e-12) return 0;
      if (Math.abs(gra) < 1e-12 || Math.abs(gra - 400) < 1e-12) return 1;
      if (Math.abs(gra - 200) < 1e-12) return -1;
      return Math.cos((x * Math.PI) / 200);
    }
    const res = Math.cos(x);
    return Math.abs(res) < 1e-14 ? 0 : res;
  }

  function trigTan(x, angleMode) {
    const mode = normalizeAngleMode(angleMode);
    if (mode === 'DEG') {
      const deg = ((x % 180) + 180) % 180;
      if (Math.abs(deg - 90) < 1e-12) {
        throw CalcError('Math Error: tan(90°) 无定义', 'TAN_UNDEFINED');
      }
      if (Math.abs(deg) < 1e-12 || Math.abs(deg - 180) < 1e-12) return 0;
      if (Math.abs(deg - 45) < 1e-12) return 1;
      if (Math.abs(deg - 135) < 1e-12) return -1;
      return Math.tan((x * Math.PI) / 180);
    }
    if (mode === 'GRA') {
      const gra = ((x % 200) + 200) % 200;
      if (Math.abs(gra - 100) < 1e-12) {
        throw CalcError('Math Error: tan(100 grad) 无定义', 'TAN_UNDEFINED');
      }
      if (Math.abs(gra) < 1e-12 || Math.abs(gra - 200) < 1e-12) return 0;
      if (Math.abs(gra - 50) < 1e-12) return 1;
      if (Math.abs(gra - 150) < 1e-12) return -1;
      return Math.tan((x * Math.PI) / 200);
    }
    if (Math.abs(Math.cos(x)) < 1e-14) {
      throw CalcError('Math Error: 正切值在此角度无定义', 'TAN_UNDEFINED');
    }
    const res = Math.tan(x);
    return Math.abs(res) < 1e-14 ? 0 : res;
  }

  function trigAsin(x, angleMode) {
    if (x < -1 - 1e-12 || x > 1 + 1e-12) {
      throw CalcError('Math Error: sin⁻¹ 定义域为 [-1, 1]', 'ASIN_DOMAIN');
    }
    const clamped = Math.max(-1, Math.min(1, x));
    return radToAngle(Math.asin(clamped), angleMode);
  }

  function trigAcos(x, angleMode) {
    if (x < -1 - 1e-12 || x > 1 + 1e-12) {
      throw CalcError('Math Error: cos⁻¹ 定义域为 [-1, 1]', 'ACOS_DOMAIN');
    }
    const clamped = Math.max(-1, Math.min(1, x));
    return radToAngle(Math.acos(clamped), angleMode);
  }

  function trigAtan(x, angleMode) {
    return radToAngle(Math.atan(x), angleMode);
  }

  // ----------------- 词法分析器 (Tokenizer) -----------------

  const FUNC_NAMES = [
    'sinh⁻¹', 'cosh⁻¹', 'tanh⁻¹',
    'asinh', 'acosh', 'atanh',
    'sin⁻¹', 'cos⁻¹', 'tan⁻¹',
    'arcsin', 'arccos', 'arctan',
    'logBase', 'log10', 'log₂', 'log2',
    'asin', 'acos', 'atan',
    'sqrt', 'cbrt', 'sinh', 'cosh', 'tanh',
    'Conjg', 'conjg',
    'Pol', 'Rec', 'Abs', 'arg', 'Rnd',
    'Re', 'Im',
    'sin', 'cos', 'tan',
    'ln', 'lg', 'log', 'abs', 'exp'
  ];

  function normalizeFuncName(fn) {
    switch (fn) {
      case 'sin⁻¹':
      case 'arcsin':
        return 'asin';
      case 'cos⁻¹':
      case 'arccos':
        return 'acos';
      case 'tan⁻¹':
      case 'arctan':
        return 'atan';
      case 'sinh⁻¹':
        return 'asinh';
      case 'cosh⁻¹':
        return 'acosh';
      case 'tanh⁻¹':
        return 'atanh';
      case 'lg':
      case 'log':
      case 'log10':
        return 'log10';
      case 'log₂':
      case 'log2':
        return 'log2';
      case 'Abs':
        return 'abs';
      case 'Conjg':
      case 'conjg':
        return 'conjg';
      default:
        return fn;
    }
  }

  function balanceParentheses(expr) {
    let openCount = 0;
    for (let i = 0; i < expr.length; i++) {
      if (expr[i] === '(') openCount++;
      else if (expr[i] === ')') openCount = Math.max(0, openCount - 1);
    }
    return openCount > 0 ? expr + ')'.repeat(openCount) : expr;
  }

  function tokenize(rawExpr, options) {
    const opts = options || {};
    const allowAllVars = !!opts.allowAllVars;
    const allowComplex = !!opts.allowComplex;
    const expr = balanceParentheses(String(rawExpr || '').trim());
    if (!expr) throw CalcError('Syntax Error: 算式为空', 'EMPTY_EXPR');

    const tokens = [];
    let i = 0;
    const len = expr.length;

    while (i < len) {
      const ch = expr[i];

      if (/\s/.test(ch)) {
        i++;
        continue;
      }

      // 数字及无歧义科学记数法：
      // 1) 含小数点的数字可带 E[+-]?\d+（如 6.63E-34, 1.5E+3）
      // 2) 任意数字可带 ᴇ[+-]?\d+（专用 EXP 符号 \u1D07）
      // 3) 整数直接跟 E\d+（如 3E8）也识别为科学记数，避免影响 2E+1 / 2E-1 中变量 E
      if ((ch >= '0' && ch <= '9') || (ch === '.' && i + 1 < len && expr[i + 1] >= '0' && expr[i + 1] <= '9')) {
        const rest = expr.slice(i);
        const m = rest.match(/^(?:(?:\d+\.\d*|\.\d+)(?:(?:ᴇ|E)[+\-−]?\d+)?|\d+(?:ᴇ[+\-−]?\d+|E\d+)?)/);
        if (m) {
          const normNumStr = m[0].replace(/ᴇ/g, 'E').replace(/−/g, '-');
          const numVal = Number(normNumStr);
          if (Number.isNaN(numVal)) throw CalcError('Syntax Error: 无效数字', 'BAD_NUMBER');
          tokens.push({ type: 'num', value: numVal });
          i += m[0].length;
          continue;
        }
      }

      // 两字符以上前缀 root
      if (expr.startsWith('ʸ√', i) || expr.startsWith('ˣ√', i)) {
        tokens.push({ type: 'yroot', value: 'ʸ√' });
        i += 2;
        continue;
      }

      if (ch === '√') {
        tokens.push({ type: 'prefix_root', value: 'sqrt' });
        i++;
        continue;
      }
      if (ch === '∛') {
        tokens.push({ type: 'prefix_root', value: 'cbrt' });
        i++;
        continue;
      }

      // 分数连接符 ⌟ / ┘
      if (ch === '⌟' || ch === '┘') {
        tokens.push({ type: 'frac', value: '⌟' });
        i++;
        continue;
      }

      // 度分秒标记 ° ′ ″
      if (ch === '°' || ch === '′' || ch === '″') {
        tokens.push({ type: 'dms', value: ch });
        i++;
        continue;
      }

      // 极坐标角度符 ∠
      if (ch === '∠') {
        tokens.push({ type: 'angle', value: '∠' });
        i++;
        continue;
      }

      // 上标后缀 ² ³ 与 x⁻¹ 符号 ⁻¹
      if (ch === '²') {
        tokens.push({ type: 'postfix', value: 'sq' });
        i++;
        continue;
      }
      if (ch === '³') {
        tokens.push({ type: 'postfix', value: 'cube' });
        i++;
        continue;
      }
      if (expr.startsWith('⁻¹', i)) {
        tokens.push({ type: 'postfix', value: 'inv' });
        i += 2;
        continue;
      }
      if (ch === '!') {
        tokens.push({ type: 'postfix', value: 'fact' });
        i++;
        continue;
      }
      if (ch === '%') {
        tokens.push({ type: 'postfix', value: 'pct' });
        i++;
        continue;
      }
      if (ch === 'ʳ') {
        tokens.push({ type: 'postfix', value: 'rad_unit' });
        i++;
        continue;
      }
      if (ch === 'ᵍ') {
        tokens.push({ type: 'postfix', value: 'gra_unit' });
        i++;
        continue;
      }

      // 括号与逗号
      if (ch === '(') { tokens.push({ type: 'lparen', value: '(' }); i++; continue; }
      if (ch === ')') { tokens.push({ type: 'rparen', value: ')' }); i++; continue; }
      if (ch === ',') { tokens.push({ type: 'comma', value: ',' }); i++; continue; }

      // 运算符
      if (ch === '+' || ch === '-' || ch === '−') {
        tokens.push({ type: 'addop', value: ch === '+' ? '+' : '-' });
        i++;
        continue;
      }
      if (ch === '×' || ch === '*' || ch === '·') {
        tokens.push({ type: 'mulop', value: '*' });
        i++;
        continue;
      }
      if (ch === '÷' || ch === '/') {
        tokens.push({ type: 'mulop', value: '/' });
        i++;
        continue;
      }
      if (ch === '^') {
        tokens.push({ type: 'pow', value: '^' });
        i++;
        continue;
      }

      // 组合 / 排列显式标记 nCr / nPr（允许后接数字或括号如 5nCr2）
      const slice = expr.slice(i);
      if (slice.startsWith('nCr') && !/[a-zA-Z_]/.test(slice[3] || '')) {
        tokens.push({ type: 'comb', value: 'nCr' });
        i += 3;
        continue;
      }
      if (slice.startsWith('nPr') && !/[a-zA-Z_]/.test(slice[3] || '')) {
        tokens.push({ type: 'comb', value: 'nPr' });
        i += 3;
        continue;
      }

      // Ran# 随机数
      if (slice.startsWith('Ran#') || slice.startsWith('ran#')) {
        tokens.push({ type: 'const', value: 'Ran#' });
        i += 4;
        continue;
      }

      // 匹配函数名（按长度顺序排列，优先匹配 sin⁻¹ / sinh⁻¹ 等长前缀）
      let matchedFunc = null;
      for (let fi = 0; fi < FUNC_NAMES.length; fi++) {
        const fn = FUNC_NAMES[fi];
        if (slice.startsWith(fn)) {
          const nextChar = slice[fn.length] || '';
          const requiresNonDigit = fn === 'log10' || fn === 'log2';
          const validBoundary = requiresNonDigit
            ? !/[a-zA-Z0-9_]/.test(nextChar)
            : !/[a-zA-Z_]/.test(nextChar);
          if (validBoundary || fn.endsWith('⁻¹') || fn === 'log₂') {
            matchedFunc = fn;
            break;
          }
        }
      }
      if (matchedFunc) {
        tokens.push({ type: 'func', value: normalizeFuncName(matchedFunc) });
        i += matchedFunc.length;
        continue;
      }

      // 常数 & 特殊关键字
      if ((slice.startsWith('Ans') || slice.startsWith('ans')) && !/[a-zA-Z0-9_]/.test(slice[3] || '')) {
        tokens.push({ type: 'const', value: 'Ans' });
        i += 3;
        continue;
      }
      if ((slice.startsWith('Mod') || slice.startsWith('mod')) && !/[a-zA-Z_]/.test(slice[3] || '')) {
        tokens.push({ type: 'mulop', value: 'mod' });
        i += 3;
        continue;
      }
      if (slice.startsWith('pi') && !/[a-zA-Z0-9_]/.test(slice[2] || '')) {
        tokens.push({ type: 'const', value: 'pi' });
        i += 2;
        continue;
      }
      if (ch === 'π') {
        tokens.push({ type: 'const', value: 'pi' });
        i++;
        continue;
      }
      if (ch === 'e') {
        tokens.push({ type: 'const', value: 'e' });
        i++;
        continue;
      }
      if (allowComplex && ch === 'i' && !/[a-zA-Z0-9_]/.test(expr[i + 1] || '')) {
        tokens.push({ type: 'const', value: 'i' });
        i++;
        continue;
      }

      // 单字母 C / P：仅当紧邻前后均为数字时才解析为 nCr / nPr（如 5C2、10P3）
      const prevCh = i > 0 ? expr[i - 1] : '';
      const nextCh = i + 1 < len ? expr[i + 1] : '';
      if (ch === 'C' && /[0-9]/.test(prevCh) && /[0-9]/.test(nextCh)) {
        tokens.push({ type: 'comb', value: 'nCr' });
        i++;
        continue;
      }
      if (ch === 'P' && /[0-9]/.test(prevCh) && /[0-9]/.test(nextCh)) {
        tokens.push({ type: 'comb', value: 'nPr' });
        i++;
        continue;
      }

      // Casio 变量寄存器 A–F, X, Y, M（或在程序模式下开放 A–Z）
      if (CASIO_PRIMARY_VARS.has(ch) || (allowAllVars && ALL_UPPER_VARS.has(ch))) {
        tokens.push({ type: 'var', value: ch });
        i++;
        continue;
      }

      // 非程序模式下若独立写出 P 且不在数字之间，兼容 nPr
      if (ch === 'P' && !allowAllVars) {
        tokens.push({ type: 'comb', value: 'nPr' });
        i++;
        continue;
      }

      throw CalcError(`Syntax Error: 无法识别字符 "${ch}"`, 'UNEXPECTED_CHAR');
    }

    return tokens;
  }

  // ----------------- 实数递归下降解析器 -----------------

  function canStartFactor(tok) {
    if (!tok) return false;
    return (
      tok.type === 'num' ||
      tok.type === 'const' ||
      tok.type === 'var' ||
      tok.type === 'func' ||
      tok.type === 'lparen' ||
      tok.type === 'prefix_root'
    );
  }

  function canStartDmsPart(tok) {
    if (!tok) return false;
    return tok.type === 'num' || tok.type === 'lparen';
  }

  function evaluate(rawExpr, context) {
    const ctx = context || {};
    const angleMode = normalizeAngleMode(ctx.angleMode);
    const ansValue = typeof ctx.ans === 'number' && Number.isFinite(ctx.ans) ? ctx.ans : 0;
    const vars = ctx.vars || {};
    const outVars = ctx.outVars || null;

    const tokens = tokenize(rawExpr, {
      allowAllVars: !!ctx.allowAllVars,
      allowComplex: false
    });
    let pos = 0;

    function peek() {
      return tokens[pos] || null;
    }

    function consume() {
      return tokens[pos++];
    }

    function parseExpr() {
      return parseAddSub();
    }

    function parseAddSub() {
      let left = parseMulDiv();
      while (peek() && peek().type === 'addop') {
        const op = consume().value;
        const right = parseMulDiv();
        const raw = op === '+' ? left + right : left - right;
        left = cleanAddSub(left, right, raw);
      }
      return left;
    }

    function parseMulDiv() {
      let left = parseImplicitMul();
      while (peek() && peek().type === 'mulop') {
        const op = consume().value;
        const right = parseImplicitMul();
        if (op === '*') {
          left = left * right;
        } else if (op === '/') {
          if (right === 0) throw CalcError('Math Error: 除数不能为 0', 'DIV_ZERO');
          left = left / right;
        } else if (op === 'mod') {
          if (right === 0) throw CalcError('Math Error: 取余除数不能为 0', 'DIV_ZERO');
          left = left % right;
        }
      }
      return left;
    }

    function parseImplicitMul() {
      let left = parseComb();
      while (peek() && canStartFactor(peek())) {
        // S-V.P.A.M. 隐式乘法优先级高于显式 × / ÷：1÷2π, 6÷2(1+2), 2sin(30)
        const right = parseComb();
        left = left * right;
      }
      return left;
    }

    function parseComb() {
      let left = parseUnary();
      while (peek() && peek().type === 'comb') {
        const op = consume().value;
        const right = parseUnary();
        left = op === 'nCr' ? nCr(left, right) : nPr(left, right);
      }
      return left;
    }

    function parseUnary() {
      const tok = peek();
      if (!tok) throw CalcError('Syntax Error: 表达式不完整', 'INCOMPLETE');
      if (tok.type === 'addop') {
        consume();
        const val = parseUnary();
        return tok.value === '-' ? -val : val;
      }
      if (tok.type === 'prefix_root') {
        consume();
        const val = parseUnary();
        if (tok.value === 'sqrt') {
          if (val < 0) throw CalcError('Math Error: 负数在实数范围内无平方根', 'SQRT_NEGATIVE');
          return Math.sqrt(val);
        }
        return Math.cbrt(val);
      }
      return parsePower();
    }

    function parsePower() {
      const left = parsePostfix();
      const tok = peek();
      if (tok && (tok.type === 'pow' || tok.type === 'yroot')) {
        consume();
        const right = parseUnary();
        if (tok.type === 'pow') {
          if (left === 0 && right < 0) throw CalcError('Math Error: 0 的负次幂无定义', 'DIV_ZERO');
          const res = Math.pow(left, right);
          if (Number.isNaN(res)) throw CalcError('Math Error: 幂运算结果无效', 'POW_NAN');
          return res;
        }
        return nthRoot(left, right);
      }
      return left;
    }

    function parsePostfix() {
      let val = parseCompoundLiteral();
      while (peek() && peek().type === 'postfix') {
        const op = consume().value;
        if (op === 'sq') val = val * val;
        else if (op === 'cube') val = val * val * val;
        else if (op === 'inv') {
          if (val === 0) throw CalcError('Math Error: 0 无倒数', 'DIV_ZERO');
          val = 1 / val;
        }
        else if (op === 'fact') val = factorial(val);
        else if (op === 'pct') val = val / 100;
        else if (op === 'rad_unit') val = radToAngle(val, angleMode);
        else if (op === 'gra_unit') val = radToAngle((val * Math.PI) / 200, angleMode);
      }
      return val;
    }

    // 绑定分数 (a⌟b / a⌟b⌟c) 与度分秒 (d°m′s″)，优先级高于一元负号
    function parseCompoundLiteral() {
      const first = parsePrimary();

      if (peek() && peek().type === 'frac') {
        consume();
        const second = parsePrimary();
        if (peek() && peek().type === 'frac') {
          consume();
          const third = parsePrimary();
          if (third === 0) throw CalcError('Math Error: 分母不能为 0', 'DIV_ZERO');
          return first >= 0 ? first + second / third : first - second / third;
        }
        if (second === 0) throw CalcError('Math Error: 分母不能为 0', 'DIV_ZERO');
        return first / second;
      }

      if (peek() && peek().type === 'dms') {
        consume();
        let min = 0;
        let sec = 0;
        if (canStartDmsPart(peek())) {
          min = parsePrimary();
          if (peek() && peek().type === 'dms') consume();
          if (canStartDmsPart(peek())) {
            sec = parsePrimary();
            if (peek() && peek().type === 'dms') consume();
          }
        }
        return degToCurrentAngle(first + min / 60 + sec / 3600, angleMode);
      }

      return first;
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw CalcError('Syntax Error: 缺少操作数', 'MISSING_OPERAND');

      if (tok.type === 'num') {
        consume();
        return tok.value;
      }

      if (tok.type === 'const') {
        consume();
        if (tok.value === 'pi') return Math.PI;
        if (tok.value === 'e') return Math.E;
        if (tok.value === 'Ans') return ansValue;
        if (tok.value === 'Ran#') return Math.floor(Math.random() * 1000) / 1000;
      }

      if (tok.type === 'var') {
        consume();
        const v = vars[tok.value];
        if (v && typeof v === 'object' && typeof v.re === 'number') {
          if (Math.abs(v.im || 0) > 1e-11) {
            throw CalcError(`Math Error: 变量 ${tok.value} 当前为复数，请切换 CMPLX 模式`, 'COMPLEX_VAR');
          }
          return v.re;
        }
        return typeof v === 'number' && Number.isFinite(v) ? v : 0;
      }

      if (tok.type === 'lparen') {
        consume();
        const val = parseExpr();
        if (!peek() || peek().type !== 'rparen') {
          throw CalcError('Syntax Error: 括号未正确闭合', 'UNMATCHED_PAREN');
        }
        consume();
        return val;
      }

      if (tok.type === 'func') {
        const fn = consume().value;
        const args = [];

        if (peek() && peek().type === 'lparen') {
          consume();
          if (peek() && peek().type === 'rparen') {
            throw CalcError(`Syntax Error: ${fn}() 缺少参数`, 'EMPTY_ARGS');
          }
          args.push(parseExpr());
          while (peek() && peek().type === 'comma') {
            consume();
            args.push(parseExpr());
          }
          if (!peek() || peek().type !== 'rparen') {
            throw CalcError('Syntax Error: 函数括号未闭合', 'UNMATCHED_PAREN');
          }
          consume();
        } else {
          args.push(parseUnary());
        }

        return applyFunction(fn, args, angleMode, ctx, outVars);
      }

      throw CalcError(`Syntax Error: 意外符号 "${tok.value}"`, 'UNEXPECTED_TOKEN');
    }

    const rawResult = parseExpr();
    if (pos < tokens.length) {
      throw CalcError(`Syntax Error: 表达式末尾存在多余符号 "${tokens[pos].value}"`, 'TRAILING_TOKEN');
    }
    if (!Number.isFinite(rawResult)) {
      throw CalcError('Math Error: 结果超出计算范围', 'OVERFLOW');
    }
    return cleanFloat(rawResult);
  }

  function applyFunction(fn, args, angleMode, ctx, outVars) {
    const x = args[0];
    switch (fn) {
      case 'sin': return trigSin(x, angleMode);
      case 'cos': return trigCos(x, angleMode);
      case 'tan': return trigTan(x, angleMode);
      case 'asin': return trigAsin(x, angleMode);
      case 'acos': return trigAcos(x, angleMode);
      case 'atan': return trigAtan(x, angleMode);
      case 'sinh': return Math.sinh(x);
      case 'cosh': return Math.cosh(x);
      case 'tanh': return Math.tanh(x);
      case 'asinh': return Math.asinh(x);
      case 'acosh':
        if (x < 1 - 1e-12) throw CalcError('Math Error: cosh⁻¹ 定义域为 [1, +∞)', 'ACOSH_DOMAIN');
        return Math.acosh(Math.max(1, x));
      case 'atanh':
        if (Math.abs(x) >= 1) throw CalcError('Math Error: tanh⁻¹ 定义域为 (-1, 1)', 'ATANH_DOMAIN');
        return Math.atanh(x);
      case 'sqrt':
        if (x < 0) throw CalcError('Math Error: 负数在实数范围内无平方根', 'SQRT_NEGATIVE');
        return Math.sqrt(x);
      case 'cbrt':
        return Math.cbrt(x);
      case 'abs':
        return Math.abs(x);
      case 'conjg':
      case 'Re':
        return x;
      case 'Im':
        return 0;
      case 'arg':
        return x >= 0 ? 0 : radToAngle(Math.PI, angleMode);
      case 'Rnd': {
        const mode = (ctx && ctx.formatMode) || 'NORM';
        if (mode === 'FIX') {
          const digits = Number.isInteger(ctx && ctx.fixDigits) ? ctx.fixDigits : 2;
          return Number(x.toFixed(Math.min(9, Math.max(0, digits))));
        }
        if (mode === 'SIG3') {
          return Number(x.toPrecision(3));
        }
        return cleanFloat(Number(x.toPrecision(10)));
      }
      case 'exp':
        return Math.exp(x);
      case 'ln':
        if (x <= 0) throw CalcError('Math Error: 对数真数必须大于 0', 'LOG_DOMAIN');
        return Math.log(x);
      case 'log10':
        if (x <= 0) throw CalcError('Math Error: 对数真数必须大于 0', 'LOG_DOMAIN');
        return Math.log10(x);
      case 'log2':
        if (x <= 0) throw CalcError('Math Error: 对数真数必须大于 0', 'LOG_DOMAIN');
        return Math.log2(x);
      case 'logBase': {
        if (args.length < 2) {
          throw CalcError('Syntax Error: logBase 需要两个参数 logBase(底数, 真数)', 'LOGBASE_ARGS');
        }
        const base = args[0];
        const val = args[1];
        if (base <= 0 || base === 1) throw CalcError('Math Error: 对数底数须 > 0 且 ≠ 1', 'LOG_BASE_DOMAIN');
        if (val <= 0) throw CalcError('Math Error: 对数真数必须大于 0', 'LOG_DOMAIN');
        return Math.log(val) / Math.log(base);
      }
      case 'Pol': {
        if (args.length < 2) throw CalcError('Syntax Error: Pol(x, y) 需要两个参数', 'POL_ARGS');
        const px = args[0];
        const py = args[1];
        const r = cleanFloat(Math.hypot(px, py));
        const theta = cleanFloat(radToAngle(Math.atan2(py, px), angleMode));
        if (outVars) {
          outVars.X = r;
          outVars.Y = theta;
        }
        return r;
      }
      case 'Rec': {
        if (args.length < 2) throw CalcError('Syntax Error: Rec(r, θ) 需要两个参数', 'REC_ARGS');
        const r = args[0];
        const rx = cleanFloat(r * trigCos(args[1], angleMode));
        const ry = cleanFloat(r * trigSin(args[1], angleMode));
        if (outVars) {
          outVars.X = rx;
          outVars.Y = ry;
        }
        return rx;
      }
      default:
        throw CalcError(`Syntax Error: 未知函数 ${fn}`, 'UNKNOWN_FUNC');
    }
  }

  // ----------------- 复数表达式求值器 (CMPLX 模式与高级程序支持) -----------------

  function cIsReal(z) {
    if (!z || z.im === 0) return true;
    if (z.re === 0) return false;
    return Math.abs(z.im) < 1e-12 * Math.abs(z.re);
  }

  function cClean(z) {
    const re = (z.im !== 0 && Math.abs(z.re) < 1e-12 * Math.abs(z.im)) ? 0 : cleanFloat(z.re);
    const im = cIsReal(z) ? 0 : cleanFloat(z.im);
    return { re, im };
  }

  function cAdd(a, b) {
    return {
      re: cleanAddSub(a.re, b.re, a.re + b.re),
      im: cleanAddSub(a.im, b.im, a.im + b.im)
    };
  }
  function cSub(a, b) {
    return {
      re: cleanAddSub(a.re, b.re, a.re - b.re),
      im: cleanAddSub(a.im, b.im, a.im - b.im)
    };
  }
  function cMul(a, b) {
    return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
  }
  function cDiv(a, b) {
    const den = b.re * b.re + b.im * b.im;
    if (den === 0) throw CalcError('Math Error: 复数除数不能为 0', 'DIV_ZERO');
    return { re: (a.re * b.re + a.im * b.im) / den, im: (a.im * b.re - a.re * b.im) / den };
  }
  function cExp(z) {
    const er = Math.exp(z.re);
    return { re: er * Math.cos(z.im), im: er * Math.sin(z.im) };
  }
  function cLn(z) {
    const r = Math.hypot(z.re, z.im);
    if (r === 0) throw CalcError('Math Error: ln(0) 无定义', 'LOG_DOMAIN');
    return { re: Math.log(r), im: Math.atan2(z.im, z.re) };
  }
  function cSqrt(z) {
    const r = Math.hypot(z.re, z.im);
    if (r === 0) return { re: 0, im: 0 };
    if (cIsReal(z)) {
      if (z.re >= 0) return { re: Math.sqrt(z.re), im: 0 };
      return { re: 0, im: Math.sqrt(-z.re) };
    }
    const re = Math.sqrt((r + z.re) / 2);
    const im = (z.im >= 0 ? 1 : -1) * Math.sqrt(Math.max(0, (r - z.re) / 2));
    return { re, im };
  }
  function cCbrt(z) {
    // 实数时严格取实立方根（保障三次方程 Cardano 公式数值准确）
    if (cIsReal(z)) {
      return { re: Math.cbrt(z.re), im: 0 };
    }
    const r = Math.hypot(z.re, z.im);
    const theta = Math.atan2(z.im, z.re);
    const cr = Math.cbrt(r);
    return { re: cr * Math.cos(theta / 3), im: cr * Math.sin(theta / 3) };
  }
  function cPow(base, exp) {
    if (cIsReal(base) && cIsReal(exp)) {
      if (base.re === 0 && exp.re < 0) throw CalcError('Math Error: 0 的负次幂无定义', 'DIV_ZERO');
      if (base.re >= 0 || Number.isInteger(exp.re)) {
        const v = Math.pow(base.re, exp.re);
        if (Number.isFinite(v)) return { re: v, im: 0 };
      }
    }
    if (Math.hypot(base.re, base.im) === 0) {
      if (exp.re <= 0) throw CalcError('Math Error: 0 的非正次幂无定义', 'DIV_ZERO');
      return { re: 0, im: 0 };
    }
    if (cIsReal(exp) && Number.isInteger(exp.re)) {
      const n = exp.re;
      const r = Math.hypot(base.re, base.im);
      const th = Math.atan2(base.im, base.re);
      const rn = Math.pow(r, n);
      return { re: rn * Math.cos(n * th), im: rn * Math.sin(n * th) };
    }
    return cExp(cMul(exp, cLn(base)));
  }

  function formatComplexNumber(re, im, opts) {
    const cleaned = cClean({ re, im });
    const r = cleaned.re;
    const i = cleaned.im;
    if (i === 0) return formatNumber(r, opts);
    const absI = Math.abs(i);
    const iStr = Math.abs(absI - 1) < 1e-12 ? 'i' : `${formatNumber(absI, opts)}i`;
    if (r === 0) return i < 0 ? `-${iStr}` : iStr;
    return i < 0 ? `${formatNumber(r, opts)} − ${iStr}` : `${formatNumber(r, opts)} + ${iStr}`;
  }

  function evaluateComplex(rawExpr, context) {
    const ctx = context || {};
    const angleMode = normalizeAngleMode(ctx.angleMode);
    const vars = ctx.vars || {};
    const outVars = ctx.outVars || null;
    const ansRaw = ctx.ans;
    const ansC = (ansRaw && typeof ansRaw === 'object' && typeof ansRaw.re === 'number')
      ? { re: ansRaw.re, im: ansRaw.im || 0 }
      : { re: (typeof ansRaw === 'number' && Number.isFinite(ansRaw)) ? ansRaw : 0, im: 0 };

    const tokens = tokenize(rawExpr, {
      allowAllVars: !!ctx.allowAllVars,
      allowComplex: true
    });
    let pos = 0;

    function peek() { return tokens[pos] || null; }
    function consume() { return tokens[pos++]; }

    function parseExpr() { return parseAddSub(); }

    function parseAddSub() {
      let left = parseMulDiv();
      while (peek() && peek().type === 'addop') {
        const op = consume().value;
        const right = parseMulDiv();
        left = op === '+' ? cAdd(left, right) : cSub(left, right);
      }
      return left;
    }

    function parseMulDiv() {
      let left = parseImplicitMul();
      while (peek() && peek().type === 'mulop') {
        const op = consume().value;
        const right = parseImplicitMul();
        if (op === '*') left = cMul(left, right);
        else if (op === '/') left = cDiv(left, right);
        else if (op === 'mod') {
          if (!cIsReal(left) || !cIsReal(right)) throw CalcError('Math Error: Mod 仅支持实数', 'COMPLEX_MOD');
          if (right.re === 0) throw CalcError('Math Error: 取余除数不能为 0', 'DIV_ZERO');
          left = { re: left.re % right.re, im: 0 };
        }
      }
      return left;
    }

    function parseImplicitMul() {
      let left = parseComb();
      while (peek() && canStartFactor(peek())) {
        const right = parseComb();
        left = cMul(left, right);
      }
      return left;
    }

    function parseComb() {
      let left = parsePolarAngle();
      while (peek() && peek().type === 'comb') {
        const op = consume().value;
        const right = parsePolarAngle();
        if (!cIsReal(left) || !cIsReal(right)) throw CalcError('Math Error: nCr/nPr 仅支持非负整数', 'NCR_DOMAIN');
        left = { re: op === 'nCr' ? nCr(left.re, right.re) : nPr(left.re, right.re), im: 0 };
      }
      return left;
    }

    function parsePolarAngle() {
      const left = parseUnary();
      if (peek() && peek().type === 'angle') {
        consume();
        const right = parseUnary();
        if (!cIsReal(left) || !cIsReal(right)) {
          throw CalcError('Math Error: 极坐标 r∠θ 的模长与辐角须为实数', 'POLAR_DOMAIN');
        }
        const rad = angleToRad(right.re, angleMode);
        return { re: left.re * Math.cos(rad), im: left.re * Math.sin(rad) };
      }
      return left;
    }

    function parseUnary() {
      const tok = peek();
      if (!tok) throw CalcError('Syntax Error: 表达式不完整', 'INCOMPLETE');
      if (tok.type === 'addop') {
        consume();
        const val = parseUnary();
        return tok.value === '-' ? { re: -val.re, im: -val.im } : val;
      }
      if (tok.type === 'prefix_root') {
        consume();
        const val = parseUnary();
        return tok.value === 'sqrt' ? cSqrt(val) : cCbrt(val);
      }
      return parsePower();
    }

    function parsePower() {
      const left = parsePostfix();
      const tok = peek();
      if (tok && (tok.type === 'pow' || tok.type === 'yroot')) {
        consume();
        const right = parseUnary();
        if (tok.type === 'pow') return cPow(left, right);
        if (!cIsReal(left) || !cIsReal(right)) throw CalcError('Math Error: ʸ√ 仅支持实数', 'ROOT_DOMAIN');
        return { re: nthRoot(left.re, right.re), im: 0 };
      }
      return left;
    }

    function parsePostfix() {
      let val = parseCompoundLiteral();
      while (peek() && peek().type === 'postfix') {
        const op = consume().value;
        if (op === 'sq') val = cMul(val, val);
        else if (op === 'cube') val = cMul(cMul(val, val), val);
        else if (op === 'inv') val = cDiv({ re: 1, im: 0 }, val);
        else if (op === 'fact') {
          if (!cIsReal(val)) throw CalcError('Math Error: 阶乘仅支持非负整数', 'FACTORIAL_DOMAIN');
          val = { re: factorial(val.re), im: 0 };
        } else if (op === 'pct') {
          val = { re: val.re / 100, im: val.im / 100 };
        } else if (op === 'rad_unit') {
          if (!cIsReal(val)) throw CalcError('Math Error: 角度单位转换仅支持实数', 'ANGLE_UNIT_DOMAIN');
          val = { re: radToAngle(val.re, angleMode), im: 0 };
        } else if (op === 'gra_unit') {
          if (!cIsReal(val)) throw CalcError('Math Error: 角度单位转换仅支持实数', 'ANGLE_UNIT_DOMAIN');
          val = { re: radToAngle((val.re * Math.PI) / 200, angleMode), im: 0 };
        }
      }
      return val;
    }

    function parseCompoundLiteral() {
      const first = parsePrimary();
      if (peek() && peek().type === 'frac') {
        consume();
        const second = parsePrimary();
        if (peek() && peek().type === 'frac') {
          consume();
          const third = parsePrimary();
          if (!cIsReal(first) || !cIsReal(second) || !cIsReal(third)) {
            throw CalcError('Math Error: 带分数仅支持实数', 'FRAC_DOMAIN');
          }
          if (third.re === 0) throw CalcError('Math Error: 分母不能为 0', 'DIV_ZERO');
          return { re: first.re >= 0 ? first.re + second.re / third.re : first.re - second.re / third.re, im: 0 };
        }
        return cDiv(first, second);
      }
      if (peek() && peek().type === 'dms') {
        consume();
        let min = 0, sec = 0;
        if (canStartDmsPart(peek())) {
          min = parsePrimary().re;
          if (peek() && peek().type === 'dms') consume();
          if (canStartDmsPart(peek())) {
            sec = parsePrimary().re;
            if (peek() && peek().type === 'dms') consume();
          }
        }
        return { re: degToCurrentAngle(first.re + min / 60 + sec / 3600, angleMode), im: 0 };
      }
      return first;
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw CalcError('Syntax Error: 缺少操作数', 'MISSING_OPERAND');

      if (tok.type === 'num') { consume(); return { re: tok.value, im: 0 }; }
      if (tok.type === 'const') {
        consume();
        if (tok.value === 'pi') return { re: Math.PI, im: 0 };
        if (tok.value === 'e') return { re: Math.E, im: 0 };
        if (tok.value === 'i') return { re: 0, im: 1 };
        if (tok.value === 'Ans') return ansC;
        if (tok.value === 'Ran#') return { re: Math.floor(Math.random() * 1000) / 1000, im: 0 };
      }
      if (tok.type === 'var') {
        consume();
        const v = vars[tok.value];
        if (v && typeof v === 'object' && typeof v.re === 'number') {
          return { re: v.re, im: v.im || 0 };
        }
        return { re: typeof v === 'number' && Number.isFinite(v) ? v : 0, im: 0 };
      }
      if (tok.type === 'lparen') {
        consume();
        const val = parseExpr();
        if (!peek() || peek().type !== 'rparen') {
          throw CalcError('Syntax Error: 括号未正确闭合', 'UNMATCHED_PAREN');
        }
        consume();
        return val;
      }
      if (tok.type === 'func') {
        const fn = consume().value;
        const args = [];
        if (peek() && peek().type === 'lparen') {
          consume();
          if (peek() && peek().type === 'rparen') {
            throw CalcError(`Syntax Error: ${fn}() 缺少参数`, 'EMPTY_ARGS');
          }
          args.push(parseExpr());
          while (peek() && peek().type === 'comma') {
            consume();
            args.push(parseExpr());
          }
          if (!peek() || peek().type !== 'rparen') {
            throw CalcError('Syntax Error: 函数括号未闭合', 'UNMATCHED_PAREN');
          }
          consume();
        } else {
          args.push(parseUnary());
        }
        return applyComplexFunction(fn, args, angleMode, ctx, outVars);
      }

      throw CalcError(`Syntax Error: 意外符号 "${tok.value}"`, 'UNEXPECTED_TOKEN');
    }

    const res = cClean(parseExpr());
    if (pos < tokens.length) {
      throw CalcError(`Syntax Error: 表达式末尾存在多余符号 "${tokens[pos].value}"`, 'TRAILING_TOKEN');
    }
    if (!Number.isFinite(res.re) || !Number.isFinite(res.im)) {
      throw CalcError('Math Error: 结果超出计算范围', 'OVERFLOW');
    }
    const modulus = cleanFloat(Math.hypot(res.re, res.im));
    const argRad = cleanFloat(Math.atan2(res.im, res.re));
    const argValue = cleanFloat(radToAngle(argRad, angleMode));
    const unit = angleMode === 'RAD' ? ' rad' : angleMode === 'GRA' ? ' grad' : '°';
    return {
      re: res.re,
      im: res.im,
      isComplex: !cIsReal(res),
      formatted: formatComplexNumber(res.re, res.im),
      sig3: formatComplexNumber(res.re, res.im, { mode: 'SIG3', sigDigits: 3 }),
      modulus,
      argRad,
      argValue,
      polarText: `${formatNumber(modulus)} ∠ ${formatNumber(argValue)}${unit}`
    };
  }

  function applyComplexFunction(fn, args, angleMode, ctx, outVars) {
    const z = args[0];
    switch (fn) {
      case 'sqrt': return cSqrt(z);
      case 'cbrt': return cCbrt(z);
      case 'abs': return { re: Math.hypot(z.re, z.im), im: 0 };
      case 'conjg': return { re: z.re, im: -z.im };
      case 'Re': return { re: z.re, im: 0 };
      case 'Im': return { re: z.im, im: 0 };
      case 'arg': return { re: radToAngle(Math.atan2(z.im, z.re), angleMode), im: 0 };
      case 'exp': return cExp(z);
      case 'ln': return cLn(z);
      case 'log10': return cDiv(cLn(z), { re: Math.LN10, im: 0 });
      case 'log2': return cDiv(cLn(z), { re: Math.LN2, im: 0 });
      default:
        if (!args.every(cIsReal)) {
          throw CalcError(`Math Error: 函数 ${fn} 当前参数须为实数`, 'COMPLEX_FUNC');
        }
        return { re: applyFunction(fn, args.map((a) => a.re), angleMode, ctx, outVars), im: 0 };
    }
  }

  return {
    CalcError,
    cleanFloat,
    gcd,
    approximateFraction,
    toExactForm,
    toMixedFraction,
    toImproperFraction,
    toDMS,
    formatEng,
    formatNumber,
    formatComplexNumber,
    factorial,
    nCr,
    nPr,
    nthRoot,
    tokenize,
    evaluate,
    evaluateComplex
  };
});
