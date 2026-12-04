/**
 * HKDSE & CASIO fx-50FH II 专属计算工具引擎 (前端/计算器/脚本/DSE工具引擎.js)
 * 包含：
 * 1. 方程求解 (EQN: 二次、2x2/3x3 联立、三次)
 * 2. 统计与回归分析 (STAT SD & REG: Lin / Quad / Log / Exp / Pwr)
 * 3. 复数运算与极坐标转换 (CMPLX: Deg / Rad / Gra)
 * 4. 进制转换与 32 位位逻辑运算 (BASE-N: BigInt 转换 + and/or/xor/xnor/Not/Neg)
 * 5. CASIO fx-50FH II 全部 23 个内置公式 (FML 01–23)
 */
(function (root, factory) {
  let calcEngine = root.DSECalcEngine;
  if (!calcEngine && typeof require === 'function') {
    try {
      calcEngine = require('./科学计算引擎.js');
    } catch (e) {}
  }
  const api = factory(calcEngine);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.DSEToolsEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (calc) {
  'use strict';

  const cleanFloat = calc && calc.cleanFloat ? calc.cleanFloat : function (n) {
    if (!Number.isFinite(n)) return n;
    if (n === 0) return 0;
    return Number(n.toPrecision(14));
  };
  const gcd = calc && calc.gcd ? calc.gcd : function (a, b) {
    let x = Math.abs(Math.round(a));
    let y = Math.abs(Math.round(b));
    while (y !== 0) { const t = x % y; x = y; y = t; }
    return x || 1;
  };
  const toExactForm = calc && calc.toExactForm ? calc.toExactForm : function () { return null; };
  const formatNumber = calc && calc.formatNumber ? calc.formatNumber : function (v) { return String(v); };

  function fmtVal(n, mode) {
    return formatNumber(n, { mode: mode || 'NORM' });
  }

  function isIntLike(n) {
    return Number.isFinite(n) && Math.abs(n - Math.round(n)) < 1e-11;
  }

  function toRad(val, angleMode) {
    if (angleMode === 'RAD') return val;
    if (angleMode === 'GRA') return (val * Math.PI) / 200;
    return (val * Math.PI) / 180;
  }

  function fromRad(rad, angleMode) {
    if (angleMode === 'RAD') return rad;
    if (angleMode === 'GRA') return (rad * 200) / Math.PI;
    return (rad * 180) / Math.PI;
  }

  function angleUnitLabel(angleMode) {
    if (angleMode === 'RAD') return ' rad';
    if (angleMode === 'GRA') return ' grad';
    return '°';
  }

  function simplifyRadical(n) {
    const absN = Math.round(Math.abs(n));
    if (absN === 0) return { coef: 0, rad: 1 };
    let coef = 1;
    let rad = absN;
    for (let f = Math.floor(Math.sqrt(absN)); f >= 2; f--) {
      const sq = f * f;
      if (rad % sq === 0) {
        coef = f;
        rad = rad / sq;
        break;
      }
    }
    return { coef, rad };
  }

  function formatExactPair(num, den) {
    if (den === 0) return '0';
    let n = Math.round(num);
    let d = Math.round(den);
    if (d < 0) { n = -n; d = -d; }
    if (n === 0) return '0';
    const g = gcd(n, d);
    n /= g;
    d /= g;
    return d === 1 ? `${n}` : `${n}/${d}`;
  }

  function formatQuadraticExactRoots(a, b, c) {
    if (!isIntLike(a) || !isIntLike(b) || !isIntLike(c)) return null;
    const ai = Math.round(a);
    const bi = Math.round(b);
    const ci = Math.round(c);
    const di = bi * bi - 4 * ai * ci;
    const denom = 2 * ai;

    if (di === 0) {
      const single = formatExactPair(-bi, denom);
      return [single, single];
    }

    const absD = Math.abs(di);
    const { coef, rad } = simplifyRadical(absD);
    if (di > 0 && rad === 1) {
      return [
        formatExactPair(-bi + coef, denom),
        formatExactPair(-bi - coef, denom)
      ];
    }

    const g = gcd(gcd(Math.abs(bi), coef), Math.abs(denom));
    const signD = denom < 0 ? -1 : 1;
    const p = (-bi / g) * signD;
    const q = coef / g;
    const d = Math.abs(denom) / g;

    const radUnit = di > 0
      ? (rad === 1 ? '' : `√${rad}`)
      : (rad === 1 ? 'i' : `√${rad}i`);

    const qStr = (q === 1 && radUnit) ? radUnit : `${q}${radUnit}`;

    const buildRoot = (op) => {
      if (p === 0) {
        const sign = op === '−' ? '-' : '';
        return d === 1 ? `${sign}${qStr}` : `${sign}${qStr}/${d}`;
      }
      if (d === 1) return `${p} ${op} ${qStr}`;
      return `(${p} ${op} ${qStr}) / ${d}`;
    };

    return [buildRoot('+'), buildRoot('−')];
  }

  // ----------------- 1. 方程求解 (EQN) -----------------

  function solveQuadratic(a, b, c) {
    if (![a, b, c].every(Number.isFinite)) {
      throw new Error('请输入有效的实数系数');
    }
    if (Math.abs(a) < 1e-12) {
      if (Math.abs(b) < 1e-12) {
        return {
          type: Math.abs(c) < 1e-12 ? 'identity' : 'none',
          message: Math.abs(c) < 1e-12 ? '恒等式（无穷多解）' : '矛盾方程（无解）',
          roots: []
        };
      }
      const x = cleanFloat(-c / b);
      return {
        type: 'linear',
        message: 'a = 0，退化为一元一次方程',
        roots: [{ re: x, im: 0, exact: toExactForm(x), text: fmtVal(x), sig3: fmtVal(x, 'SIG3') }]
      };
    }

    const delta = cleanFloat(b * b - 4 * a * c);
    const vx = cleanFloat(-b / (2 * a));
    const vy = cleanFloat(c - (b * b) / (4 * a));
    const exactList = formatQuadraticExactRoots(a, b, c);

    if (Math.abs(delta) < 1e-12) {
      const r = vx;
      const exact = exactList ? exactList[0] : toExactForm(r);
      return {
        type: 'repeated',
        delta: 0,
        message: 'Δ = 0，有两个相等实根（重根）',
        vertex: { x: vx, y: vy, xExact: toExactForm(vx), yExact: toExactForm(vy) },
        roots: [
          { re: r, im: 0, exact, text: fmtVal(r), sig3: fmtVal(r, 'SIG3') }
        ]
      };
    }

    if (delta > 0) {
      const sq = Math.sqrt(delta);
      const r1 = cleanFloat((-b + sq) / (2 * a));
      const r2 = cleanFloat((-b - sq) / (2 * a));
      return {
        type: 'real',
        delta,
        message: 'Δ > 0，有两个不相等的实根',
        vertex: { x: vx, y: vy, xExact: toExactForm(vx), yExact: toExactForm(vy) },
        roots: [
          { re: r1, im: 0, exact: exactList ? exactList[0] : toExactForm(r1), text: fmtVal(r1), sig3: fmtVal(r1, 'SIG3') },
          { re: r2, im: 0, exact: exactList ? exactList[1] : toExactForm(r2), text: fmtVal(r2), sig3: fmtVal(r2, 'SIG3') }
        ]
      };
    }

    const imag = cleanFloat(Math.sqrt(-delta) / Math.abs(2 * a));
    const reStr = vx === 0 ? '' : fmtVal(vx);
    const imStr = `${fmtVal(imag)}i`;
    return {
      type: 'complex',
      delta,
      message: 'Δ < 0，无实根（有一对共轭复根）',
      vertex: { x: vx, y: vy, xExact: toExactForm(vx), yExact: toExactForm(vy) },
      roots: [
        {
          re: vx,
          im: imag,
          exact: exactList ? exactList[0] : null,
          text: vx === 0 ? imStr : `${reStr} + ${imStr}`,
          sig3: `${fmtVal(vx, 'SIG3')} + ${fmtVal(imag, 'SIG3')}i`
        },
        {
          re: vx,
          im: -imag,
          exact: exactList ? exactList[1] : null,
          text: vx === 0 ? `-${imStr}` : `${reStr} − ${imStr}`,
          sig3: `${fmtVal(vx, 'SIG3')} − ${fmtVal(imag, 'SIG3')}i`
        }
      ]
    };
  }

  function solveLinear2x2(a1, b1, c1, a2, b2, c2) {
    if (![a1, b1, c1, a2, b2, c2].every(Number.isFinite)) {
      throw new Error('请输入有效的方程系数');
    }
    const det = cleanFloat(a1 * b2 - a2 * b1);
    const dx = cleanFloat(c1 * b2 - c2 * b1);
    const dy = cleanFloat(a1 * c2 - a2 * c1);

    if (Math.abs(det) < 1e-12) {
      if (Math.abs(dx) < 1e-12 && Math.abs(dy) < 1e-12) {
        return { type: 'infinite', message: '行列式 D = 0 且常数项成比例，方程组有无穷多组解（两直线重合）' };
      }
      return { type: 'none', message: '行列式 D = 0，方程组无解（两直线平行）' };
    }

    const x = cleanFloat(dx / det);
    const y = cleanFloat(dy / det);
    return {
      type: 'unique',
      det,
      message: '方程组有唯一解',
      values: [
        { name: 'x', value: x, exact: toExactForm(x), text: fmtVal(x), sig3: fmtVal(x, 'SIG3') },
        { name: 'y', value: y, exact: toExactForm(y), text: fmtVal(y), sig3: fmtVal(y, 'SIG3') }
      ]
    };
  }

  function solveLinear3x3(rows) {
    if (!Array.isArray(rows) || rows.length !== 3) {
      throw new Error('需要 3 行增广矩阵系数');
    }
    const mat = rows.map((row) => {
      if (!Array.isArray(row) || row.length !== 4 || !row.every(Number.isFinite)) {
        throw new Error('每行需要 4 个有效数字');
      }
      return row.slice();
    });

    const n = 3;
    for (let col = 0; col < n; col++) {
      let pivotRow = col;
      let maxAbs = Math.abs(mat[col][col]);
      for (let r = col + 1; r < n; r++) {
        if (Math.abs(mat[r][col]) > maxAbs) {
          maxAbs = Math.abs(mat[r][col]);
          pivotRow = r;
        }
      }
      if (maxAbs < 1e-12) continue;
      if (pivotRow !== col) {
        const tmp = mat[col];
        mat[col] = mat[pivotRow];
        mat[pivotRow] = tmp;
      }
      for (let r = col + 1; r < n; r++) {
        const factor = mat[r][col] / mat[col][col];
        for (let c = col; c <= n; c++) {
          mat[r][c] -= factor * mat[col][c];
        }
      }
    }

    for (let r = 0; r < n; r++) {
      const allZeroCoef = Math.abs(mat[r][0]) < 1e-10 && Math.abs(mat[r][1]) < 1e-10 && Math.abs(mat[r][2]) < 1e-10;
      if (allZeroCoef) {
        if (Math.abs(mat[r][3]) > 1e-10) {
          return { type: 'none', message: '系数矩阵奇异且存在矛盾方程，方程组无解' };
        }
        return { type: 'infinite', message: '系数矩阵不满秩，方程组有无穷多组解' };
      }
    }

    const ans = [0, 0, 0];
    for (let r = n - 1; r >= 0; r--) {
      let sum = mat[r][3];
      for (let c = r + 1; c < n; c++) {
        sum -= mat[r][c] * ans[c];
      }
      ans[r] = cleanFloat(sum / mat[r][r]);
    }

    const names = ['x', 'y', 'z'];
    return {
      type: 'unique',
      message: '三元一次方程组有唯一解',
      values: ans.map((val, idx) => ({
        name: names[idx],
        value: val,
        exact: toExactForm(val),
        text: fmtVal(val),
        sig3: fmtVal(val, 'SIG3')
      }))
    };
  }

  function solveCubic(a, b, c, d) {
    if (![a, b, c, d].every(Number.isFinite)) {
      throw new Error('请输入有效的实数系数');
    }
    if (Math.abs(a) < 1e-12) {
      return solveQuadratic(b, c, d);
    }

    const p = b / a;
    const q = c / a;
    const r = d / a;

    const A = q - (p * p) / 3;
    const B = (2 * p * p * p) / 27 - (p * q) / 3 + r;
    const disc = (B * B) / 4 + (A * A * A) / 27;
    const shift = -p / 3;

    const refineReal = (x0) => {
      let x = x0;
      for (let iter = 0; iter < 5; iter++) {
        const fx = ((a * x + b) * x + c) * x + d;
        const dfx = (3 * a * x + 2 * b) * x + c;
        if (Math.abs(dfx) < 1e-9) break;
        x -= fx / dfx;
      }
      return cleanFloat(x);
    };

    if (disc <= 1e-12) {
      let rootsRaw;
      if (Math.abs(A) < 1e-12 && Math.abs(B) < 1e-12) {
        rootsRaw = [shift, shift, shift];
      } else {
        const rho = Math.sqrt(Math.max(0, -A / 3));
        const cosArg = rho > 0 ? Math.max(-1, Math.min(1, -B / (2 * Math.pow(rho, 3)))) : 0;
        const phi = Math.acos(cosArg);
        rootsRaw = [
          2 * rho * Math.cos(phi / 3) + shift,
          2 * rho * Math.cos((phi + 2 * Math.PI) / 3) + shift,
          2 * rho * Math.cos((phi + 4 * Math.PI) / 3) + shift
        ];
      }
      const refined = rootsRaw.map(refineReal).sort((m, n) => n - m);
      return {
        type: 'cubic_real',
        message: '方程有 3 个实根',
        roots: refined.map((val) => ({
          re: val,
          im: 0,
          exact: toExactForm(val),
          text: fmtVal(val),
          sig3: fmtVal(val, 'SIG3')
        }))
      };
    }

    const sqrtDisc = Math.sqrt(disc);
    const u = Math.cbrt(-B / 2 + sqrtDisc);
    const v = Math.cbrt(-B / 2 - sqrtDisc);
    const x1 = refineReal(u + v + shift);
    const realPart = cleanFloat(-(u + v) / 2 + shift);
    const imagPart = cleanFloat((Math.sqrt(3) * Math.abs(u - v)) / 2);

    const reStr = realPart === 0 ? '' : fmtVal(realPart);
    const imStr = `${fmtVal(imagPart)}i`;

    return {
      type: 'cubic_complex',
      message: '方程有 1 个实根和 2 个共轭复根',
      roots: [
        { re: x1, im: 0, exact: toExactForm(x1), text: fmtVal(x1), sig3: fmtVal(x1, 'SIG3') },
        {
          re: realPart,
          im: imagPart,
          exact: null,
          text: realPart === 0 ? imStr : `${reStr} + ${imStr}`,
          sig3: `${fmtVal(realPart, 'SIG3')} + ${fmtVal(imagPart, 'SIG3')}i`
        },
        {
          re: realPart,
          im: -imagPart,
          exact: null,
          text: realPart === 0 ? `-${imStr}` : `${reStr} − ${imStr}`,
          sig3: `${fmtVal(realPart, 'SIG3')} − ${fmtVal(imagPart, 'SIG3')}i`
        }
      ]
    };
  }

  // ----------------- 2. 统计分析 (STAT SD) -----------------

  function medianOfSorted(arr) {
    const len = arr.length;
    if (len === 0) return 0;
    const mid = Math.floor(len / 2);
    if (len % 2 === 1) return arr[mid];
    return cleanFloat((arr[mid - 1] + arr[mid]) / 2);
  }

  function parseStatsInput(input) {
    if (typeof input === 'string') {
      const parts = input
        .split(/[\s,，;；\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (!parts.length) throw new Error('请输入至少一个数值');
      return parts.map((p) => {
        const v = Number(p);
        if (!Number.isFinite(v)) throw new Error(`无效数值: "${p}"`);
        return { value: v, freq: 1 };
      });
    }
    if (Array.isArray(input)) {
      if (!input.length) throw new Error('数据集不能为空');
      return input.map((item) => {
        if (typeof item === 'number') {
          if (!Number.isFinite(item)) throw new Error('包含无效数值');
          return { value: item, freq: 1 };
        }
        const v = Number(item.value);
        const f = Number(item.freq === undefined ? 1 : item.freq);
        if (!Number.isFinite(v) || !Number.isFinite(f) || f <= 0) {
          throw new Error('统计数值须为实数且频数须大于 0');
        }
        return { value: v, freq: f };
      });
    }
    throw new Error('不支持的统计输入格式');
  }

  function analyzeStatistics(input) {
    const entries = parseStatsInput(input);
    let n = 0;
    let sumX = 0;
    let sumX2 = 0;
    const freqMap = new Map();
    const canExpand = entries.every((e) => Number.isInteger(e.freq)) &&
      entries.reduce((acc, e) => acc + e.freq, 0) <= 20000;

    for (let i = 0; i < entries.length; i++) {
      const { value, freq } = entries[i];
      n += freq;
      sumX += value * freq;
      sumX2 += value * value * freq;
      freqMap.set(value, (freqMap.get(value) || 0) + freq);
    }

    if (n <= 0) throw new Error('总频数必须大于 0');

    const mean = cleanFloat(sumX / n);
    let sumSqDiff = 0;
    for (let i = 0; i < entries.length; i++) {
      const diff = entries[i].value - mean;
      sumSqDiff += entries[i].freq * diff * diff;
    }

    const popVar = cleanFloat(sumSqDiff / n);
    const popSd = cleanFloat(Math.sqrt(Math.max(0, popVar)));
    const sampleVar = n > 1 ? cleanFloat(sumSqDiff / (n - 1)) : null;
    const sampleSd = n > 1 ? cleanFloat(Math.sqrt(Math.max(0, sampleVar))) : null;

    let maxFreq = 0;
    freqMap.forEach((f) => { if (f > maxFreq) maxFreq = f; });
    const modes = [];
    let allEqualFreq = true;
    freqMap.forEach((f, val) => {
      if (f !== maxFreq) allEqualFreq = false;
      if (f === maxFreq) modes.push(val);
    });
    modes.sort((a, b) => a - b);
    const modeResult = (freqMap.size > 1 && allEqualFreq) ? [] : modes;

    let minVal, q1, median, q3, maxVal;
    if (canExpand) {
      const expanded = [];
      for (let i = 0; i < entries.length; i++) {
        for (let k = 0; k < entries[i].freq; k++) {
          expanded.push(entries[i].value);
        }
      }
      expanded.sort((a, b) => a - b);
      minVal = expanded[0];
      maxVal = expanded[expanded.length - 1];
      median = medianOfSorted(expanded);
      if (expanded.length === 1) {
        q1 = expanded[0];
        q3 = expanded[0];
      } else {
        const half = Math.floor(expanded.length / 2);
        const lowerHalf = expanded.slice(0, half);
        const upperHalf = expanded.slice(expanded.length % 2 === 1 ? half + 1 : half);
        q1 = medianOfSorted(lowerHalf);
        q3 = medianOfSorted(upperHalf);
      }
    } else {
      const sortedUnique = entries.slice().sort((a, b) => a.value - b.value);
      minVal = sortedUnique[0].value;
      maxVal = sortedUnique[sortedUnique.length - 1].value;
      const quantileAt = (p) => {
        const target = p * n;
        let cum = 0;
        for (let i = 0; i < sortedUnique.length; i++) {
          cum += sortedUnique[i].freq;
          if (cum >= target) return sortedUnique[i].value;
        }
        return maxVal;
      };
      q1 = quantileAt(0.25);
      median = quantileAt(0.5);
      q3 = quantileAt(0.75);
    }

    const iqr = cleanFloat(q3 - q1);
    const range = cleanFloat(maxVal - minVal);

    return {
      n,
      sumX: cleanFloat(sumX),
      sumX2: cleanFloat(sumX2),
      mean,
      popSd,
      sampleSd,
      popVar,
      sampleVar,
      min: cleanFloat(minVal),
      q1: cleanFloat(q1),
      median: cleanFloat(median),
      q3: cleanFloat(q3),
      max: cleanFloat(maxVal),
      iqr,
      range,
      modes: modeResult
    };
  }

  // ----------------- 3. 统计回归分析 (fx-50FH II MODE 5: REG) -----------------

  function computeRegression(pairs, regType) {
    if (!Array.isArray(pairs) || pairs.length < 2) {
      throw new Error('回归分析至少需要 2 组 (x, y) 数据');
    }
    const mode = ['Lin', 'Quad', 'Log', 'Exp', 'Pwr'].includes(regType) ? regType : 'Lin';
    const cleanPairs = pairs.map((pt) => {
      const x = Number(pt.x);
      const y = Number(pt.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        throw new Error('数据点包含无效数值');
      }
      return { x, y };
    });

    const n = cleanPairs.length;
    if (mode === 'Quad' && n < 3) {
      throw new Error('二次回归至少需要 3 组 (x, y) 数据');
    }

    let sumRawX = 0, sumRawX2 = 0, sumRawY = 0, sumRawY2 = 0, sumRawXY = 0;
    cleanPairs.forEach((p) => {
      sumRawX += p.x;
      sumRawX2 += p.x * p.x;
      sumRawY += p.y;
      sumRawY2 += p.y * p.y;
      sumRawXY += p.x * p.y;
    });
    const meanX = cleanFloat(sumRawX / n);
    const meanY = cleanFloat(sumRawY / n);
    const popVarX = Math.max(0, sumRawX2 / n - meanX * meanX);
    const popVarY = Math.max(0, sumRawY2 / n - meanY * meanY);
    const popSdX = cleanFloat(Math.sqrt(popVarX));
    const popSdY = cleanFloat(Math.sqrt(popVarY));
    const sampleSdX = cleanFloat(Math.sqrt((popVarX * n) / (n - 1)));
    const sampleSdY = cleanFloat(Math.sqrt((popVarY * n) / (n - 1)));

    if (mode === 'Quad') {
      let sx = 0, sx2 = 0, sx3 = 0, sx4 = 0, sy = 0, sxy = 0, sx2y = 0;
      cleanPairs.forEach((p) => {
        const x2 = p.x * p.x;
        sx += p.x;
        sx2 += x2;
        sx3 += x2 * p.x;
        sx4 += x2 * x2;
        sy += p.y;
        sxy += p.x * p.y;
        sx2y += x2 * p.y;
      });
      const sol = solveLinear3x3([
        [n, sx, sx2, sy],
        [sx, sx2, sx3, sxy],
        [sx2, sx3, sx4, sx2y]
      ]);
      if (sol.type !== 'unique') {
        throw new Error('数据点共线或 x 值重复过多，无法拟合唯一二次曲线');
      }
      const A = cleanFloat(sol.values[0].value);
      const B = cleanFloat(sol.values[1].value);
      const C = cleanFloat(sol.values[2].value);
      const predictY = (x) => cleanFloat(A + B * x + C * x * x);
      const ssTot = cleanPairs.reduce((acc, p) => acc + Math.pow(p.y - meanY, 2), 0);
      const ssRes = cleanPairs.reduce((acc, p) => acc + Math.pow(p.y - predictY(p.x), 2), 0);
      const r2 = ssTot > 1e-14 ? cleanFloat(Math.max(0, 1 - ssRes / ssTot)) : 1;
      return {
        regType: mode,
        n, A, B, C, r: null, r2,
        formulaText: `y = ${fmtVal(A)} + (${fmtVal(B)})x + (${fmtVal(C)})x²`,
        sumX: cleanFloat(sumRawX), sumX2: cleanFloat(sumRawX2),
        sumY: cleanFloat(sumRawY), sumY2: cleanFloat(sumRawY2),
        sumXY: cleanFloat(sumRawXY),
        meanX, meanY, popSdX, popSdY, sampleSdX, sampleSdY,
        predictY,
        predictX: () => null
      };
    }

    // 线性化模型：Lin (X=x, Y=y), Log (X=ln x, Y=y), Exp (X=x, Y=ln y), Pwr (X=ln x, Y=ln y)
    const txPairs = cleanPairs.map((p) => {
      if ((mode === 'Log' || mode === 'Pwr') && p.x <= 0) {
        throw new Error(`${mode === 'Log' ? '对数' : '幂函数'}回归要求所有 x > 0`);
      }
      if ((mode === 'Exp' || mode === 'Pwr') && p.y <= 0) {
        throw new Error(`${mode === 'Exp' ? '指数' : '幂函数'}回归要求所有 y > 0`);
      }
      const X = (mode === 'Log' || mode === 'Pwr') ? Math.log(p.x) : p.x;
      const Y = (mode === 'Exp' || mode === 'Pwr') ? Math.log(p.y) : p.y;
      return { X, Y };
    });

    let sx = 0, sx2 = 0, sy = 0, sy2 = 0, sxy = 0;
    txPairs.forEach((t) => {
      sx += t.X;
      sx2 += t.X * t.X;
      sy += t.Y;
      sy2 += t.Y * t.Y;
      sxy += t.X * t.Y;
    });
    const denomX = n * sx2 - sx * sx;
    if (Math.abs(denomX) < 1e-14) {
      throw new Error('自变量 x 全部相等，无法计算回归系数');
    }
    const B = cleanFloat((n * sxy - sx * sy) / denomX);
    const aLin = cleanFloat((sy - B * sx) / n);
    const denomY = n * sy2 - sy * sy;
    const r = denomY > 1e-14 ? cleanFloat((n * sxy - sx * sy) / Math.sqrt(denomX * denomY)) : 1;
    const r2 = cleanFloat(r * r);

    let A = aLin;
    let formulaText = '';
    let predictY, predictX;

    if (mode === 'Lin') {
      formulaText = `y = ${fmtVal(A)} ${B >= 0 ? '+ ' + fmtVal(B) : '− ' + fmtVal(Math.abs(B))}x`;
      predictY = (x) => cleanFloat(A + B * x);
      predictX = (y) => (Math.abs(B) < 1e-14 ? null : cleanFloat((y - A) / B));
    } else if (mode === 'Log') {
      formulaText = `y = ${fmtVal(A)} ${B >= 0 ? '+ ' + fmtVal(B) : '− ' + fmtVal(Math.abs(B))} ln(x)`;
      predictY = (x) => (x <= 0 ? NaN : cleanFloat(A + B * Math.log(x)));
      predictX = (y) => (Math.abs(B) < 1e-14 ? null : cleanFloat(Math.exp((y - A) / B)));
    } else if (mode === 'Exp') {
      A = cleanFloat(Math.exp(aLin));
      formulaText = `y = ${fmtVal(A)} · e^(${fmtVal(B)}x)`;
      predictY = (x) => cleanFloat(A * Math.exp(B * x));
      predictX = (y) => (y <= 0 || Math.abs(B) < 1e-14 ? null : cleanFloat(Math.log(y / A) / B));
    } else {
      A = cleanFloat(Math.exp(aLin));
      formulaText = `y = ${fmtVal(A)} · x^(${fmtVal(B)})`;
      predictY = (x) => (x <= 0 ? NaN : cleanFloat(A * Math.pow(x, B)));
      predictX = (y) => (y <= 0 || Math.abs(B) < 1e-14 ? null : cleanFloat(Math.pow(y / A, 1 / B)));
    }

    return {
      regType: mode,
      n, A, B, C: null, r, r2,
      formulaText,
      sumX: cleanFloat(sumRawX), sumX2: cleanFloat(sumRawX2),
      sumY: cleanFloat(sumRawY), sumY2: cleanFloat(sumRawY2),
      sumXY: cleanFloat(sumRawXY),
      meanX, meanY, popSdX, popSdY, sampleSdX, sampleSdY,
      predictY, predictX
    };
  }

  // ----------------- 4. 复数运算 (CMPLX) -----------------

  function formatComplex(re, im, mode) {
    const r = cleanFloat(re);
    const i = cleanFloat(im);
    if (i === 0) return fmtVal(r, mode);
    const absI = Math.abs(i);
    const iStr = absI === 1 ? 'i' : `${fmtVal(absI, mode)}i`;
    if (r === 0) return i < 0 ? `-${iStr}` : iStr;
    return i < 0 ? `${fmtVal(r, mode)} − ${iStr}` : `${fmtVal(r, mode)} + ${iStr}`;
  }

  function rectToPolar(re, im, angleMode) {
    const r = cleanFloat(Math.hypot(re, im));
    const rad = cleanFloat(Math.atan2(im, re));
    const deg = cleanFloat((rad * 180) / Math.PI);
    const gra = cleanFloat((rad * 200) / Math.PI);
    const argVal = angleMode === 'RAD' ? rad : angleMode === 'GRA' ? gra : deg;
    const unit = angleUnitLabel(angleMode);
    return {
      modulus: r,
      argRad: rad,
      argDeg: deg,
      argGra: gra,
      argValue: argVal,
      unit,
      polarText: `${fmtVal(r)} ∠ ${fmtVal(argVal)}${unit}`
    };
  }

  function polarToRect(r, theta, angleMode) {
    const rad = toRad(theta, angleMode);
    const re = cleanFloat(r * Math.cos(rad));
    const im = cleanFloat(r * Math.sin(rad));
    return {
      re,
      im,
      formatted: formatComplex(re, im),
      sig3: formatComplex(re, im, 'SIG3')
    };
  }

  function computeComplex(z1, op, z2, options) {
    const opts = options || {};
    const angleMode = opts.angleMode === 'RAD' ? 'RAD' : opts.angleMode === 'GRA' ? 'GRA' : 'DEG';
    const a = Number(z1 && z1.re) || 0;
    const b = Number(z1 && z1.im) || 0;
    const c = Number(z2 && z2.re) || 0;
    const d = Number(z2 && z2.im) || 0;

    let re = 0;
    let im = 0;

    switch (op) {
      case 'add':
        re = a + c;
        im = b + d;
        break;
      case 'sub':
        re = a - c;
        im = b - d;
        break;
      case 'mul':
        re = a * c - b * d;
        im = a * d + b * c;
        break;
      case 'div': {
        const denom = c * c + d * d;
        if (denom === 0) throw new Error('Math Error: 复数除数不能为 0');
        re = (a * c + b * d) / denom;
        im = (b * c - a * d) / denom;
        break;
      }
      case 'pow': {
        const n = Number(z2 && z2.re);
        if (!Number.isInteger(n)) throw new Error('目前幂次方支持整数次幂 zⁿ');
        if (a === 0 && b === 0) {
          if (n <= 0) throw new Error('Math Error: 0 的非正整数次幂无定义');
          re = 0; im = 0;
        } else {
          const r = Math.hypot(a, b);
          const theta = Math.atan2(b, a);
          const rn = Math.pow(r, n);
          re = rn * Math.cos(n * theta);
          im = rn * Math.sin(n * theta);
        }
        break;
      }
      default:
        throw new Error(`未知复数运算: ${op}`);
    }

    re = cleanFloat(re);
    im = cleanFloat(im);
    const polar = rectToPolar(re, im, angleMode);
    const conjIm = cleanFloat(-im);

    return {
      re,
      im,
      formatted: formatComplex(re, im),
      sig3: formatComplex(re, im, 'SIG3'),
      reExact: toExactForm(re),
      imExact: toExactForm(im),
      conjugate: {
        re,
        im: conjIm,
        formatted: formatComplex(re, conjIm)
      },
      modulus: polar.modulus,
      modulusExact: toExactForm(polar.modulus),
      argDeg: polar.argDeg,
      argRad: polar.argRad,
      argText: `${fmtVal(polar.argValue)}${polar.unit}`,
      polarText: polar.polarText
    };
  }

  // ----------------- 5. 进制转换与 32 位位逻辑运算 (BASE-N) -----------------

  const BASE_PATTERNS = {
    2: /^[01]+$/,
    8: /^[0-7]+$/,
    10: /^[0-9]+$/,
    16: /^[0-9A-Fa-f]+$/
  };

  function parseBigIntBase(digits, base) {
    if (base === 10) return BigInt(digits);
    if (base === 16) return BigInt('0x' + digits);
    if (base === 8) return BigInt('0o' + digits);
    if (base === 2) return BigInt('0b' + digits);
    throw new Error('仅支持 2 / 8 / 10 / 16 进制');
  }

  function groupNibbles(binStr) {
    const padLen = (4 - (binStr.length % 4)) % 4;
    const padded = '0'.repeat(padLen) + binStr;
    return padded.replace(/(.{4})/g, '$1 ').trim();
  }

  function buildExpansion(absDigits, base, decAbsStr) {
    const len = absDigits.length;
    const terms = [];
    for (let i = 0; i < len; i++) {
      const ch = absDigits[i];
      if (ch === '0') continue;
      const digitVal = parseInt(ch, base);
      const power = len - 1 - i;
      terms.push(`${digitVal}×${base}^${power}`);
    }
    if (!terms.length) return `0₍${base}₎ = 0₍₁₀₎`;
    const body = terms.length > 12
      ? terms.slice(0, 6).join(' + ') + ' + ... + ' + terms.slice(-2).join(' + ')
      : terms.join(' + ');
    return `${absDigits}₍${base}₎ = ${body} = ${decAbsStr}₍₁₀₎`;
  }

  function convertBase(rawStr, fromBase) {
    const base = Number(fromBase);
    if (!BASE_PATTERNS[base]) throw new Error('仅支持 2 / 8 / 10 / 16 进制');

    const cleaned = String(rawStr || '').trim().replace(/[\s_]+/g, '');
    if (!cleaned) throw new Error('请输入要转换的数值');

    let negative = false;
    let body = cleaned;
    if (body[0] === '-' || body[0] === '−') {
      negative = true;
      body = body.slice(1);
    } else if (body[0] === '+') {
      body = body.slice(1);
    }

    if (!body || !BASE_PATTERNS[base].test(body)) {
      throw new Error(`输入包含非 ${base} 进制合法字符`);
    }

    const val = parseBigIntBase(body, base);
    if (val === 0n) negative = false;
    const sign = negative ? '-' : '';

    const decAbs = val.toString(10);
    const binAbs = val.toString(2);
    const octAbs = val.toString(8);
    const hexAbs = val.toString(16).toUpperCase();

    const expansionSource = base === 10 ? binAbs : body.toUpperCase();
    const expansionBase = base === 10 ? 2 : base;

    return {
      negative,
      dec: sign + decAbs,
      bin: sign + binAbs,
      binGrouped: sign + groupNibbles(binAbs),
      oct: sign + octAbs,
      hex: sign + hexAbs,
      bitLength: val === 0n ? 1 : binAbs.length,
      expansion: (negative ? '−' : '') + buildExpansion(expansionSource, expansionBase, decAbs)
    };
  }

  // fx-50FH II BASE-N 32位补码位逻辑与整数表达式求值
  function evaluateBaseExpression(rawExpr, baseInput) {
    const base = Number(baseInput) || 10;
    if (!BASE_PATTERNS[base]) throw new Error('仅支持 2 / 8 / 10 / 16 进制');
    const expr = String(rawExpr || '').trim();
    if (!expr) throw new Error('请输入进制算式');

    const tokens = [];
    let i = 0;
    while (i < expr.length) {
      const ch = expr[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '(') { tokens.push({ type: 'lparen' }); i++; continue; }
      if (ch === ')') { tokens.push({ type: 'rparen' }); i++; continue; }
      if (ch === '+' || ch === '-' || ch === '−') {
        tokens.push({ type: 'addop', value: ch === '+' ? '+' : '-' });
        i++;
        continue;
      }
      if (ch === '×' || ch === '*') { tokens.push({ type: 'mulop', value: '*' }); i++; continue; }
      if (ch === '÷' || ch === '/') { tokens.push({ type: 'mulop', value: '/' }); i++; continue; }

      const slice = expr.slice(i);
      const kw = slice.match(/^(xnor|xor|and|or|Not|not|Neg|neg)(?![0-9A-Za-z_])/);
      // 在 16 进制下，A/B/C/D/E/F 为合法十六进制数字，而 xnor/xor/and/or/not/neg 均含非 16 进制字符 x/n/o/r/t/g
      if (kw) {
        const w = kw[1].toLowerCase();
        if (w === 'not' || w === 'neg') tokens.push({ type: 'unary_kw', value: w });
        else tokens.push({ type: 'bitop', value: w });
        i += kw[1].length;
        continue;
      }

      const lit = slice.match(/^[0-9A-Fa-f]+/);
      if (lit) {
        if (!BASE_PATTERNS[base].test(lit[0])) {
          throw new Error(`数字 "${lit[0]}" 超出 ${base} 进制允许字符`);
        }
        const parsed = parseInt(lit[0], base);
        if (!Number.isFinite(parsed)) throw new Error('数值溢出');
        tokens.push({ type: 'num', value: parsed | 0 });
        i += lit[0].length;
        continue;
      }

      throw new Error(`无法识别的 BASE-N 字符 "${ch}"`);
    }

    let pos = 0;
    function peek() { return tokens[pos] || null; }
    function consume() { return tokens[pos++]; }

    function parseOr() {
      let left = parseXor();
      while (peek() && peek().type === 'bitop' && peek().value === 'or') {
        consume();
        left = (left | parseXor()) | 0;
      }
      return left;
    }

    function parseXor() {
      let left = parseAnd();
      while (peek() && peek().type === 'bitop' && (peek().value === 'xor' || peek().value === 'xnor')) {
        const op = consume().value;
        const right = parseAnd();
        left = op === 'xor' ? ((left ^ right) | 0) : ((~(left ^ right)) | 0);
      }
      return left;
    }

    function parseAnd() {
      let left = parseAddSub();
      while (peek() && peek().type === 'bitop' && peek().value === 'and') {
        consume();
        left = (left & parseAddSub()) | 0;
      }
      return left;
    }

    function parseAddSub() {
      let left = parseMulDiv();
      while (peek() && peek().type === 'addop') {
        const op = consume().value;
        const right = parseMulDiv();
        left = op === '+' ? ((left + right) | 0) : ((left - right) | 0);
      }
      return left;
    }

    function parseMulDiv() {
      let left = parseUnary();
      while (peek() && peek().type === 'mulop') {
        const op = consume().value;
        const right = parseUnary();
        if (op === '*') left = Math.imul(left, right);
        else {
          if (right === 0) throw new Error('Math Error: 除数不能为 0');
          left = (left / right) | 0;
        }
      }
      return left;
    }

    function parseUnary() {
      const tok = peek();
      if (!tok) throw new Error('BASE-N 表达式不完整');
      if (tok.type === 'addop') {
        consume();
        const v = parseUnary();
        return tok.value === '-' ? ((-v) | 0) : (v | 0);
      }
      if (tok.type === 'unary_kw') {
        consume();
        const v = parseUnary();
        return tok.value === 'not' ? ((~v) | 0) : ((-v) | 0);
      }
      return parsePrimary();
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new Error('缺少操作数');
      if (tok.type === 'num') { consume(); return tok.value | 0; }
      if (tok.type === 'lparen') {
        consume();
        const val = parseOr();
        if (!peek() || peek().type !== 'rparen') throw new Error('括号未闭合');
        consume();
        return val | 0;
      }
      throw new Error('BASE-N 语法错误');
    }

    const val32 = parseOr() | 0;
    if (pos < tokens.length) throw new Error('BASE-N 表达式末尾存在多余符号');

    const u32 = val32 >>> 0;
    const bin32 = u32.toString(2).padStart(32, '0');
    return {
      val32,
      dec: String(val32),
      hex: u32.toString(16).toUpperCase().padStart(8, '0'),
      oct: u32.toString(8).padStart(11, '0'),
      bin: u32.toString(2),
      bin32,
      binGrouped: groupNibbles(bin32)
    };
  }

  // ----------------- 6. CASIO fx-50FH II 全部 23 个内置公式 (FML 01–23) -----------------

  // 标准正态分布误差函数 erf(x) 有理逼近（Abramowitz & Stegun 7.1.26，误差 < 1.5e-7）
  function erfApprox(x) {
    const sign = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const poly = (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t);
    return sign * (1 - poly * Math.exp(-ax * ax));
  }

  function normalCDF(z) {
    return cleanFloat(0.5 * (1 + erfApprox(z / Math.SQRT2)));
  }

  function makeFmlExtra(label, value, unit) {
    return {
      label,
      value,
      text: fmtVal(value),
      sig3: fmtVal(value, 'SIG3'),
      unit: unit || ''
    };
  }

  function evaluateBuiltinFormula(code, rawInputs, angleModeInput) {
    const angleMode = angleModeInput === 'RAD' ? 'RAD' : angleModeInput === 'GRA' ? 'GRA' : 'DEG';
    const inp = rawInputs || {};
    const num = (k, def) => {
      const v = inp[k] === undefined || inp[k] === '' ? def : Number(inp[k]);
      if (!Number.isFinite(v)) throw new Error(`参数 ${k} 须为有效实数`);
      return v;
    };

    const EPS0 = 8.8541878128e-12;
    let primaryLabel = '结果';
    let primaryValue = 0;
    let primaryText = '';
    let unit = '';
    let extras = [];
    let substitution = '';

    switch (String(code).padStart(2, '0')) {
      case '01': {
        const a = num('a', 2), b = num('b', -5), c = num('c', 2);
        const q = solveQuadratic(a, b, c);
        primaryLabel = q.roots && q.roots.length ? '方程根 x₁' : '结果';
        if (q.roots && q.roots.length) {
          primaryValue = q.roots[0].re;
          primaryText = q.roots[0].exact || q.roots[0].text;
          extras = q.roots.map((r, idx) => ({
            label: `x${idx + 1}`,
            value: r.re,
            text: r.exact ? `${r.exact} (≈ ${r.text})` : r.text,
            sig3: r.sig3,
            unit: ''
          }));
          if (typeof q.delta === 'number') extras.push(makeFmlExtra('判别式 Δ', q.delta));
          if (q.vertex) {
            extras.push({
              label: '顶点 Vertex',
              value: q.vertex.x,
              text: `(${fmtVal(q.vertex.x)}, ${fmtVal(q.vertex.y)})`,
              sig3: `(${fmtVal(q.vertex.x, 'SIG3')}, ${fmtVal(q.vertex.y, 'SIG3')})`,
              unit: ''
            });
          }
        } else {
          primaryText = q.message;
        }
        substitution = `${a}x² + (${b})x + (${c}) = 0`;
        break;
      }
      case '02': {
        const b = num('b', 5), c = num('c', 7), A = num('A', 60);
        const rad = toRad(A, angleMode);
        const a2 = b * b + c * c - 2 * b * c * Math.cos(rad);
        if (a2 < -1e-12) throw new Error('余弦定理根号内为负');
        primaryLabel = '对边长 a';
        primaryValue = cleanFloat(Math.sqrt(Math.max(0, a2)));
        extras.push(makeFmlExtra('a²', cleanFloat(a2)));
        extras.push(makeFmlExtra('三角形面积 ½bc sinA', cleanFloat(0.5 * b * c * Math.sin(rad))));
        substitution = `√(${b}² + ${c}² − 2×${b}×${c}×cos(${A}${angleUnitLabel(angleMode).trim()}))`;
        break;
      }
      case '03': {
        const a = num('a', 5), b = num('b', 6), c = num('c', 7);
        if (a <= 0 || b <= 0 || c <= 0) throw new Error('三角形边长必须为正数');
        const s = (a + b + c) / 2;
        if (s <= a || s <= b || s <= c) throw new Error('三边不能构成三角形（不满足两边之和大于第三边）');
        const area = cleanFloat(Math.sqrt(s * (s - a) * (s - b) * (s - c)));
        primaryLabel = '三角形面积 S';
        primaryValue = area;
        extras.push(makeFmlExtra('半周长 s', cleanFloat(s)));
        extras.push(makeFmlExtra('内切圆半径 r = S/s', cleanFloat(area / s)));
        substitution = `s = ${fmtVal(s)}, S = √(${fmtVal(s)}(${fmtVal(s - a)})(${fmtVal(s - b)})(${fmtVal(s - c)}))`;
        break;
      }
      case '04': {
        const t = num('t', 1.96);
        const p = normalCDF(t);
        const q = cleanFloat(1 - p);
        primaryLabel = '下尾概率 P(t)';
        primaryValue = p;
        extras.push(makeFmlExtra('上尾概率 Q(t) = 1−P(t)', q));
        extras.push(makeFmlExtra('中心概率 R(t) = |P(t)−0.5|', cleanFloat(Math.abs(p - 0.5))));
        extras.push(makeFmlExtra('双侧概率 P(|Z|≤|t|)', cleanFloat(2 * normalCDF(Math.abs(t)) - 1)));
        substitution = `P(Z ≤ ${t})`;
        break;
      }
      case '05': {
        const t = num('t', 1.96);
        const p = normalCDF(t);
        const q = cleanFloat(1 - p);
        primaryLabel = '上尾概率 Q(t)';
        primaryValue = q;
        extras.push(makeFmlExtra('下尾概率 P(t)', p));
        extras.push(makeFmlExtra('中心概率 R(t) = |0.5−Q(t)|', cleanFloat(Math.abs(0.5 - q))));
        substitution = `Q(${t}) = P(Z ≥ ${t})`;
        break;
      }
      case '06': {
        const Q1 = num('Q1', 2e-6), Q2 = num('Q2', 3e-6), r = num('r', 0.3);
        if (r === 0) throw new Error('距离 r 不能为 0');
        primaryLabel = '静电力 F';
        primaryValue = cleanFloat((Q1 * Q2) / (4 * Math.PI * EPS0 * r * r));
        unit = 'N';
        extras.push(makeFmlExtra('静电力大小 |F|', Math.abs(primaryValue), 'N'));
        substitution = `F = (${Q1} × ${Q2}) / (4πε₀ × ${r}²)`;
        break;
      }
      case '07': {
        const rho = num('rho', 1.68e-8), l = num('l', 10), S = num('S', 1e-6);
        if (S === 0) throw new Error('横截面积 S 不能为 0');
        primaryLabel = '导体电阻 R';
        primaryValue = cleanFloat((rho * l) / S);
        unit = 'Ω';
        extras.push(makeFmlExtra('电导 G = 1/R', cleanFloat(1 / primaryValue), 'S'));
        substitution = `R = ${rho} × ${l} / ${S}`;
        break;
      }
      case '08': {
        const I = num('I', 2.5), l = num('l', 0.4), B = num('B', 0.8), theta = num('theta', 90);
        primaryLabel = '磁场力 F';
        primaryValue = cleanFloat(I * l * B * Math.sin(toRad(theta, angleMode)));
        unit = 'N';
        substitution = `F = ${I} × ${l} × ${B} × sin(${theta}${angleUnitLabel(angleMode).trim()})`;
        break;
      }
      case '09': {
        const V0 = num('V0', 12), R = num('R', 1000), C = num('C', 0.001), t = num('t', 1);
        if (R <= 0 || C <= 0) throw new Error('电阻 R 与电容 C 须大于 0');
        const tau = cleanFloat(R * C);
        const vr = cleanFloat(V0 * Math.exp(-t / tau));
        primaryLabel = '电阻端电压 V_R';
        primaryValue = vr;
        unit = 'V';
        extras.push(makeFmlExtra('时间常数 τ = RC', tau, 's'));
        extras.push(makeFmlExtra('电容两端电压 V_C = V₀(1−e⁻ᵗ/ᴿᶜ)', cleanFloat(V0 * (1 - Math.exp(-t / tau))), 'V'));
        substitution = `V_R = ${V0} · exp(−${t} / (${R}×${C}))`;
        break;
      }
      case '10': {
        const Vout = num('Vout', 10), Vin = num('Vin', 0.5);
        if (Vout <= 0 || Vin <= 0) throw new Error('电压比值对数要求 V_out > 0 且 V_in > 0');
        primaryLabel = '电压增益 G_v';
        primaryValue = cleanFloat(20 * Math.log10(Vout / Vin));
        unit = 'dB';
        extras.push(makeFmlExtra('电压放大倍数 V_out / V_in', cleanFloat(Vout / Vin), '倍'));
        substitution = `20 log₁₀(${Vout} / ${Vin})`;
        break;
      }
      case '11': {
        const R = num('R', 100), L = num('L', 0.2), C = num('C', 1e-5), f = num('f', 50);
        if (f <= 0 || C <= 0) throw new Error('频率 f 与电容 C 须大于 0');
        const w = 2 * Math.PI * f;
        const XL = w * L;
        const XC = 1 / (w * C);
        const X = XL - XC;
        const Z = cleanFloat(Math.hypot(R, X));
        primaryLabel = '串联总阻抗 Z';
        primaryValue = Z;
        unit = 'Ω';
        extras.push(makeFmlExtra('感抗 X_L', cleanFloat(XL), 'Ω'));
        extras.push(makeFmlExtra('容抗 X_C', cleanFloat(XC), 'Ω'));
        extras.push(makeFmlExtra('相位角 φ', cleanFloat(fromRad(Math.atan2(X, R), angleMode)), angleUnitLabel(angleMode).trim()));
        if (L > 0) extras.push(makeFmlExtra('谐振频率 f₀', cleanFloat(1 / (2 * Math.PI * Math.sqrt(L * C))), 'Hz'));
        substitution = `√(${R}² + (${fmtVal(XL)} − ${fmtVal(XC)})²)`;
        break;
      }
      case '12': {
        const R = num('R', 100), L = num('L', 0.2), C = num('C', 1e-5), f = num('f', 50);
        if (R <= 0 || f <= 0 || L <= 0) throw new Error('R, f, L 均须大于 0');
        const w = 2 * Math.PI * f;
        const invR = 1 / R;
        const BC = w * C;
        const BL = 1 / (w * L);
        const Y = Math.hypot(invR, BC - BL);
        if (Y === 0) throw new Error('并联导纳为 0，阻抗无穷大');
        primaryLabel = '并联总阻抗 Z';
        primaryValue = cleanFloat(1 / Y);
        unit = 'Ω';
        extras.push(makeFmlExtra('总导纳 Y = 1/Z', cleanFloat(Y), 'S'));
        if (C > 0) extras.push(makeFmlExtra('谐振频率 f₀', cleanFloat(1 / (2 * Math.PI * Math.sqrt(L * C))), 'Hz'));
        substitution = `1 / √((1/${R})² + (${fmtVal(BC)} − ${fmtVal(BL)})²)`;
        break;
      }
      case '13': {
        const L = num('L', 0.01), C = num('C', 1e-6);
        if (L <= 0 || C <= 0) throw new Error('电感 L 与电容 C 须大于 0');
        const f = cleanFloat(1 / (2 * Math.PI * Math.sqrt(L * C)));
        primaryLabel = '振荡频率 f';
        primaryValue = f;
        unit = 'Hz';
        extras.push(makeFmlExtra('振荡周期 T = 1/f', cleanFloat(1 / f), 's'));
        extras.push(makeFmlExtra('角频率 ω = 2πf', cleanFloat(2 * Math.PI * f), 'rad/s'));
        substitution = `1 / (2π√(${L} × ${C}))`;
        break;
      }
      case '14': {
        const v0 = num('v0', 0), t = num('t', 2), g = num('g', 9.81);
        primaryLabel = '下落距离 s';
        primaryValue = cleanFloat(v0 * t + 0.5 * g * t * t);
        unit = 'm';
        extras.push(makeFmlExtra('末速度 v = v₀ + gt', cleanFloat(v0 + g * t), 'm/s'));
        substitution = `${v0}×${t} + ½×${g}×${t}²`;
        break;
      }
      case '15': {
        const L = num('L', 1.0), g = num('g', 9.81);
        if (L < 0 || g <= 0) throw new Error('摆长 L ≥ 0 且重力加速度 g > 0');
        const T = cleanFloat(2 * Math.PI * Math.sqrt(L / g));
        primaryLabel = '单摆周期 T';
        primaryValue = T;
        unit = 's';
        if (T > 0) extras.push(makeFmlExtra('摆动频率 f = 1/T', cleanFloat(1 / T), 'Hz'));
        substitution = `2π√(${L} / ${g})`;
        break;
      }
      case '16': {
        const m = num('m', 0.5), k = num('k', 20);
        if (m < 0 || k <= 0) throw new Error('质量 m ≥ 0 且劲度系数 k > 0');
        const T = cleanFloat(2 * Math.PI * Math.sqrt(m / k));
        primaryLabel = '弹簧振子周期 T';
        primaryValue = T;
        unit = 's';
        if (T > 0) extras.push(makeFmlExtra('固有频率 f = 1/T', cleanFloat(1 / T), 'Hz'));
        extras.push(makeFmlExtra('角频率 ω = √(k/m)', cleanFloat(Math.sqrt(k / m)), 'rad/s'));
        substitution = `2π√(${m} / ${k})`;
        break;
      }
      case '17': {
        const f = num('f', 440), v = num('v', 340), vo = num('vo', 10), vs = num('vs', 20);
        if (v === vs) throw new Error('波源速度 v_s 不能等于波速 v（音爆奇点）');
        primaryLabel = '观测频率 f′';
        primaryValue = cleanFloat(f * ((v + vo) / (v - vs)));
        unit = 'Hz';
        extras.push(makeFmlExtra('频移 Δf = f′ − f', cleanFloat(primaryValue - f), 'Hz'));
        substitution = `${f} × (${v} + ${vo}) / (${v} − ${vs})`;
        break;
      }
      case '18': {
        const n = num('n', 2), T = num('T', 298.15), V = num('V', 0.048), R = num('R', 8.314462618);
        if (V === 0) throw new Error('体积 V 不能为 0');
        primaryLabel = '气体压强 P';
        primaryValue = cleanFloat((n * R * T) / V);
        unit = 'Pa';
        extras.push(makeFmlExtra('压强 (kPa)', cleanFloat(primaryValue / 1000), 'kPa'));
        extras.push(makeFmlExtra('标准大气压换算 (atm)', cleanFloat(primaryValue / 101325), 'atm'));
        substitution = `P = (${n} × ${R} × ${T}) / ${V}`;
        break;
      }
      case '19': {
        const m = num('m', 2), v = num('v', 6), r = num('r', 1.5);
        if (r === 0) throw new Error('圆周半径 r 不能为 0');
        primaryLabel = '向心 / 离心力 F';
        primaryValue = cleanFloat((m * v * v) / r);
        unit = 'N';
        extras.push(makeFmlExtra('向心加速度 a_c = v²/r', cleanFloat((v * v) / r), 'm/s²'));
        extras.push(makeFmlExtra('角速度 ω = v/r', cleanFloat(v / r), 'rad/s'));
        substitution = `F = ${m} × ${v}² / ${r}`;
        break;
      }
      case '20': {
        const k = num('k', 200), x = num('x', 0.1);
        primaryLabel = '弹性势能 E_p';
        primaryValue = cleanFloat(0.5 * k * x * x);
        unit = 'J';
        extras.push(makeFmlExtra('弹性恢复力大小 |F| = kx', cleanFloat(Math.abs(k * x)), 'N'));
        substitution = `E_p = ½ × ${k} × ${x}²`;
        break;
      }
      case '21': {
        const P = num('P', 101325), rho = num('rho', 1000), v = num('v', 3), h = num('h', 2), g = num('g', 9.81);
        const dynP = cleanFloat(0.5 * rho * v * v);
        const hydP = cleanFloat(rho * g * h);
        const tot = cleanFloat(P + dynP + hydP);
        primaryLabel = '伯努利总压常数';
        primaryValue = tot;
        unit = 'Pa';
        extras.push(makeFmlExtra('动压强 ½ρv²', dynP, 'Pa'));
        extras.push(makeFmlExtra('重力静水压 ρgh', hydP, 'Pa'));
        if (rho > 0 && g > 0) extras.push(makeFmlExtra('总水头 H = C/(ρg)', cleanFloat(tot / (rho * g)), 'm'));
        substitution = `${P} + ½×${rho}×${v}² + ${rho}×${g}×${h}`;
        break;
      }
      case '22': {
        const K = num('K', 100), l = num('l', 1.25), theta = num('theta', 15), C = num('C', 0);
        const rad = toRad(theta, angleMode);
        primaryLabel = '视距测量高差 h';
        primaryValue = cleanFloat(K * l * 0.5 * Math.sin(2 * rad) + C * Math.sin(rad));
        unit = 'm';
        substitution = `${K}×${l}×½sin(2×${theta}) + ${C}×sin(${theta})`;
        break;
      }
      case '23': {
        const K = num('K', 100), l = num('l', 1.25), theta = num('theta', 15), C = num('C', 0);
        const rad = toRad(theta, angleMode);
        const cosT = Math.cos(rad);
        primaryLabel = '视距水平距离 S';
        primaryValue = cleanFloat(K * l * cosT * cosT + C * cosT);
        unit = 'm';
        substitution = `${K}×${l}×cos²(${theta}) + ${C}×cos(${theta})`;
        break;
      }
      default:
        throw new Error(`未知内置公式编号: ${code}（仅支持 01–23）`);
    }

    if (!primaryText) primaryText = fmtVal(primaryValue);
    return {
      code: String(code).padStart(2, '0'),
      primaryLabel,
      primaryValue,
      primaryText,
      sig3: fmtVal(primaryValue, 'SIG3'),
      unit,
      extras,
      substitution
    };
  }

  return {
    solveQuadratic,
    solveLinear2x2,
    solveLinear3x3,
    solveCubic,
    analyzeStatistics,
    computeRegression,
    formatComplex,
    rectToPolar,
    polarToRect,
    computeComplex,
    convertBase,
    evaluateBaseExpression,
    normalCDF,
    evaluateBuiltinFormula
  };
});
