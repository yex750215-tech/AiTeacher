/**
 * CASIO fx-50FH II 类 BASIC 程序解释引擎 (前端/计算器/脚本/fx50程序引擎.js)
 * 零 eval / 零 new Function，完整支持：
 *   - ?→A / ?"提示"→A 变量输入
 *   - 表达式→变量 赋值与 Ans 自动更新
 *   - 表达式◢ / "标签":表达式◢ 暂停输出
 *   - 条件⇒语句 (=, ≠, !=, >, ≥, >=, <, ≤, <=)
 *   - Lbl N / Goto N / Stop / Deg / Rad / Gra
 *   - COMP 实数模式与 CMPLX 复数模式（支持二次复根、三次方程 Cardano 等）
 *   - 官方 680 Bytes 内存容量估算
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
  root.FX50ProgramEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (Engine) {
  'use strict';

  const MAX_MEMORY_BYTES = 680;
  const MAX_STEPS = 5000;

  // Casio fx-50FH II 多字节命令估算表（用于估算程序占用字节数）
  const TWO_BYTE_TOKENS = [
    'sinh⁻¹', 'cosh⁻¹', 'tanh⁻¹', 'sin⁻¹', 'cos⁻¹', 'tan⁻¹',
    'Pol(', 'Rec(', 'Conjg', 'Goto', 'Lbl', 'Stop', 'nCr', 'nPr',
    'sinh', 'cosh', 'tanh', 'sin(', 'cos(', 'tan(',
    'log(', 'ln(', 'Abs', 'arg', 'Ans', 'Ran#', 'Rnd', 'Deg', 'Rad', 'Gra'
  ];

  function estimateCasioBytes(rawCode) {
    const lines = String(rawCode || '').split(/\r?\n/);
    let stripped = '';
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.startsWith('//') || line.startsWith('#')) continue;
      stripped += line.replace(/\s+/g, '');
    }
    if (!stripped) return 0;

    let bytes = 0;
    let i = 0;
    while (i < stripped.length) {
      if (stripped[i] === '"') {
        // 自定义提示标签在实机中可省略（计作轻量提示或不超配额）
        const endQ = stripped.indexOf('"', i + 1);
        if (endQ === -1) {
          bytes += 1;
          i++;
        } else {
          i = endQ + 1;
        }
        continue;
      }
      const slice = stripped.slice(i);
      let matched = null;
      for (let t = 0; t < TWO_BYTE_TOKENS.length; t++) {
        if (slice.startsWith(TWO_BYTE_TOKENS[t])) {
          matched = TWO_BYTE_TOKENS[t];
          break;
        }
      }
      if (matched) {
        bytes += 2;
        i += matched.length;
      } else {
        bytes += 1;
        i += 1;
      }
    }
    return bytes;
  }

  function splitStatements(rawCode) {
    const src = String(rawCode || '');
    const stmts = [];
    let buf = '';
    let inQuote = false;

    const lines = src.split(/\r?\n/);
    for (let li = 0; li < lines.length; li++) {
      const rawLine = lines[li].trim();
      if (!rawLine || rawLine.startsWith('//') || rawLine.startsWith('#')) continue;

      for (let i = 0; i < rawLine.length; i++) {
        const ch = rawLine[i];
        if (ch === '"') {
          inQuote = !inQuote;
          buf += ch;
          continue;
        }
        if (!inQuote && ch === ':') {
          if (buf.trim()) stmts.push(buf.trim());
          buf = '';
          continue;
        }
        buf += ch;
        if (!inQuote && ch === '◢') {
          if (buf.trim()) stmts.push(buf.trim());
          buf = '';
        }
      }
      if (buf.trim()) {
        stmts.push(buf.trim());
        buf = '';
      }
      inQuote = false;
    }

    return stmts;
  }

  function indexLabels(stmts) {
    const labels = Object.create(null);
    for (let i = 0; i < stmts.length; i++) {
      const m = stmts[i].match(/^Lbl\s*([A-Za-z0-9]+)$/i);
      if (m) {
        labels[m[1]] = i;
      }
    }
    return labels;
  }

  function createEmptyVars() {
    const vars = Object.create(null);
    for (let c = 65; c <= 90; c++) {
      vars[String.fromCharCode(c)] = 0;
    }
    return vars;
  }

  function evalExpr(expr, session) {
    const ctx = {
      angleMode: session.angleMode,
      ans: session.ans,
      vars: session.vars,
      outVars: session.vars,
      allowAllVars: true
    };
    if (session.mode === 'CMPLX') {
      const c = Engine.evaluateComplex(expr, ctx);
      return c.isComplex ? { re: c.re, im: c.im } : c.re;
    }
    return Engine.evaluate(expr, ctx);
  }

  function valToRe(v) {
    if (v && typeof v === 'object' && typeof v.re === 'number') return v.re;
    return Number(v);
  }

  function valIsComplex(v) {
    return !!(v && typeof v === 'object' && typeof v.im === 'number' && Math.abs(v.im) > 1e-12);
  }

  function formatProgramValue(val) {
    if (valIsComplex(val)) {
      const formatted = Engine.formatComplexNumber(val.re, val.im);
      const sig3 = Engine.formatComplexNumber(val.re, val.im, { mode: 'SIG3', sigDigits: 3 });
      return { formatted, exact: null, sig3, isComplex: true, re: val.re, im: val.im };
    }
    const num = valToRe(val);
    return {
      formatted: Engine.formatNumber(num),
      exact: Engine.toExactForm(num),
      sig3: Engine.formatNumber(num, { mode: 'SIG3', sigDigits: 3 }),
      isComplex: false,
      re: num,
      im: 0
    };
  }

  function splitConditional(stmt) {
    let inQuote = false;
    for (let i = 0; i < stmt.length; i++) {
      const ch = stmt[i];
      if (ch === '"') inQuote = !inQuote;
      if (!inQuote && ch === '⇒') {
        return {
          cond: stmt.slice(0, i).trim(),
          body: stmt.slice(i + 1).trim()
        };
      }
      if (!inQuote && stmt.startsWith('=>', i)) {
        return {
          cond: stmt.slice(0, i).trim(),
          body: stmt.slice(i + 2).trim()
        };
      }
    }
    return null;
  }

  function evalCondition(condStr, session) {
    const ops = ['≠', '!=', '<>', '≥', '>=', '≤', '<=', '=', '>', '<'];
    let inQuote = false;
    let foundOp = null;
    let opPos = -1;

    for (let i = 0; i < condStr.length; i++) {
      const ch = condStr[i];
      if (ch === '"') inQuote = !inQuote;
      if (inQuote) continue;
      for (let k = 0; k < ops.length; k++) {
        const op = ops[k];
        if (condStr.startsWith(op, i)) {
          foundOp = op;
          opPos = i;
          break;
        }
      }
      if (foundOp) break;
    }

    if (!foundOp) {
      const v = evalExpr(condStr, session);
      return valIsComplex(v) ? Math.hypot(v.re, v.im) > 1e-12 : Math.abs(valToRe(v)) > 1e-12;
    }

    const leftExpr = condStr.slice(0, opPos).trim();
    const rightExpr = condStr.slice(opPos + foundOp.length).trim();
    const lv = evalExpr(leftExpr, session);
    const rv = evalExpr(rightExpr, session);

    const lre = valToRe(lv);
    const lim = valIsComplex(lv) ? lv.im : 0;
    const rre = valToRe(rv);
    const rim = valIsComplex(rv) ? rv.im : 0;
    const eq = Math.abs(lre - rre) < 1e-11 && Math.abs(lim - rim) < 1e-11;

    switch (foundOp) {
      case '=': return eq;
      case '≠':
      case '!=':
      case '<>': return !eq;
      case '>': return lre > rre + 1e-11;
      case '≥':
      case '>=': return lre >= rre - 1e-11;
      case '<': return lre < rre - 1e-11;
      case '≤':
      case '<=': return lre <= rre + 1e-11;
      default: return false;
    }
  }

  function createSession(program, options) {
    const opts = options || {};
    const code = typeof program === 'string' ? program : (program && program.code) || '';
    const stmts = splitStatements(code);
    const labels = indexLabels(stmts);
    const vars = createEmptyVars();
    if (opts.initialVars) {
      Object.keys(opts.initialVars).forEach((k) => {
        if (/^[A-Z]$/.test(k)) vars[k] = opts.initialVars[k];
      });
    }

    return {
      programName: (program && program.name) || '自定义程序',
      mode: (program && program.mode === 'CMPLX') || opts.mode === 'CMPLX' ? 'CMPLX' : 'COMP',
      angleMode: opts.angleMode || 'DEG',
      stmts,
      labels,
      pc: 0,
      vars,
      ans: 0,
      pendingLabel: '',
      waitingFor: null, // 'input' | 'pause' | null
      pendingVar: null,
      outputs: [],
      steps: 0,
      finished: false,
      error: null
    };
  }

  function stepSession(session, userInput) {
    if (!session) throw new Error('无效的程序会话');
    if (session.finished) {
      return { status: 'done', outputs: session.outputs, vars: { ...session.vars } };
    }

    // 处理等待中的用户输入 (?→A)
    if (session.waitingFor === 'input') {
      if (userInput === undefined || userInput === null || String(userInput).trim() === '') {
        return {
          status: 'input',
          prompt: session.pendingPrompt || session.pendingVar,
          varName: session.pendingVar,
          outputs: session.outputs
        };
      }
      try {
        const val = evalExpr(String(userInput), session);
        session.vars[session.pendingVar] = val;
        session.ans = val;
        session.waitingFor = null;
        session.pendingPrompt = '';
        session.pendingVar = null;
      } catch (err) {
        return {
          status: 'error',
          message: `输入值无效 (${err.message})`,
          outputs: session.outputs
        };
      }
    } else if (session.waitingFor === 'pause') {
      // 用户按 EXE 确认继续下一句
      session.waitingFor = null;
    }

    while (session.pc < session.stmts.length) {
      if (++session.steps > MAX_STEPS) {
        session.finished = true;
        session.error = 'Runtime Error: 程序执行步数超过上限（可能存在死循环）';
        return { status: 'error', message: session.error, outputs: session.outputs };
      }

      let stmt = session.stmts[session.pc++];
      if (!stmt) continue;

      try {
        // 1. 条件语句 cond⇒stmt
        const condObj = splitConditional(stmt);
        if (condObj) {
          const passed = evalCondition(condObj.cond, session);
          if (!passed) continue;
          stmt = condObj.body;
          if (!stmt) continue;
        }

        // 2. 纯引号标签声明 "text"
        const pureQuote = stmt.match(/^"([^"]*)"$/);
        if (pureQuote) {
          session.pendingLabel = pureQuote[1];
          continue;
        }

        // 3. 角度模式指令
        if (/^(Deg|Rad|Gra)$/i.test(stmt)) {
          session.angleMode = stmt.toUpperCase();
          continue;
        }

        // 4. 停止指令
        if (/^Stop$/i.test(stmt)) {
          session.finished = true;
          return { status: 'done', outputs: session.outputs, vars: { ...session.vars } };
        }

        // 5. 标签与跳转
        if (/^Lbl\s*[A-Za-z0-9]+$/i.test(stmt)) {
          continue;
        }
        const gotoMatch = stmt.match(/^Goto\s*([A-Za-z0-9]+)$/i);
        if (gotoMatch) {
          const target = gotoMatch[1];
          if (session.labels[target] === undefined) {
            throw new Error(`Syntax Error: 未定义标签 Lbl ${target}`);
          }
          session.pc = session.labels[target];
          continue;
        }

        // 6. 输入指令 ?→A 或 ?"prompt"→A
        const inpMatch = stmt.match(/^\?(?:"([^"]*)")?\s*(?:→|->)\s*([A-Z])$/);
        if (inpMatch) {
          const promptLabel = inpMatch[1] || session.pendingLabel || inpMatch[2];
          session.pendingLabel = '';
          session.waitingFor = 'input';
          session.pendingVar = inpMatch[2];
          session.pendingPrompt = promptLabel;
          return {
            status: 'input',
            prompt: promptLabel,
            varName: inpMatch[2],
            outputs: session.outputs
          };
        }

        // 7. 暂停输出指令 expr◢ 或 "label":expr◢
        if (stmt.endsWith('◢')) {
          let body = stmt.slice(0, -1).trim();
          let label = session.pendingLabel;
          session.pendingLabel = '';

          // 兼容行内 "label"expr◢ 或 expr"label"◢
          const leadQuote = body.match(/^"([^"]*)"\s*(.*)$/);
          if (leadQuote) {
            label = leadQuote[1];
            body = leadQuote[2].trim();
          }

          let val;
          if (body === '' || body === 'Ans') {
            val = session.ans;
          } else {
            val = evalExpr(body, session);
            session.ans = val;
          }
          const fmt = formatProgramValue(val);
          const outItem = {
            label: label || `输出 #${session.outputs.length + 1}`,
            value: val,
            formatted: fmt.formatted,
            exact: fmt.exact,
            sig3: fmt.sig3,
            isComplex: fmt.isComplex,
            re: fmt.re,
            im: fmt.im
          };
          session.outputs.push(outItem);
          session.waitingFor = 'pause';
          return {
            status: 'output',
            output: outItem,
            outputs: session.outputs,
            hasMore: session.pc < session.stmts.length
          };
        }

        // 8. 赋值指令 expr→Var
        const assignMatch = stmt.match(/^(.+?)(?:→|->)\s*([A-Z])$/);
        if (assignMatch) {
          const rhs = assignMatch[1].trim();
          const varName = assignMatch[2];
          const val = evalExpr(rhs, session);
          session.vars[varName] = val;
          session.ans = val;
          session.pendingLabel = '';
          continue;
        }

        // 9. 普通表达式求值（例如 Pol(x,y) 或末尾无 ◢ 的表达式）
        const val = evalExpr(stmt, session);
        session.ans = val;
        session.pendingLabel = '';
        if (session.pc >= session.stmts.length) {
          const fmt = formatProgramValue(val);
          const outItem = {
            label: '最终结果',
            value: val,
            formatted: fmt.formatted,
            exact: fmt.exact,
            sig3: fmt.sig3,
            isComplex: fmt.isComplex,
            re: fmt.re,
            im: fmt.im
          };
          session.outputs.push(outItem);
        }
      } catch (err) {
        session.finished = true;
        session.error = err && err.message ? err.message : 'Runtime Error';
        return { status: 'error', message: session.error, outputs: session.outputs };
      }
    }

    session.finished = true;
    return { status: 'done', outputs: session.outputs, vars: { ...session.vars } };
  }

  // 便捷批处理运行器（用于自动化测试或一键按示例运行）
  function runWithInputs(program, inputs, options) {
    const session = createSession(program, options);
    const queue = Array.isArray(inputs) ? inputs.slice() : [];
    let state = stepSession(session);
    while (state.status === 'input' || state.status === 'output') {
      if (state.status === 'input') {
        if (!queue.length) {
          return { status: 'error', message: `缺少输入参数: ${state.prompt}`, outputs: session.outputs };
        }
        state = stepSession(session, queue.shift());
      } else {
        state = stepSession(session);
      }
    }
    return state;
  }

  return {
    MAX_MEMORY_BYTES,
    estimateCasioBytes,
    splitStatements,
    createSession,
    stepSession,
    runWithInputs,
    formatProgramValue
  };
});
