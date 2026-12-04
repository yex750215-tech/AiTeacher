/**
 * 作业批改 - 1V1 深度课堂粉笔板书结构化渲染引擎 (前端/AI老师/作业批改/脚本/一对一板书渲染.js)
 */
(function (global) {
  'use strict';
  const H = (global.__HwCtx = global.__HwCtx || {});

  function hasValidStudentVoice(text) {
    const cleaned = String(text || '').replace(/[\[\(（【][^\]\)）】]{1,20}[\]\)）】]/g, '').trim();
    return /[\u4e00-\u9fa5A-Za-z0-9]/.test(cleaned);
  }

  function clearV1ListenTimers() {
    if (H.state.v1IdleTimer) {
      clearTimeout(H.state.v1IdleTimer);
      H.state.v1IdleTimer = null;
    }
    if (H.state.v1RetryTimer) {
      clearTimeout(H.state.v1RetryTimer);
      H.state.v1RetryTimer = null;
    }
    H.state.v1IdleDeadline = 0;
  }

  function clearV1Timers() {
    H.state.v1LecturePlayId++;
    if (H.state.v1IntroTimer) {
      clearTimeout(H.state.v1IntroTimer);
      H.state.v1IntroTimer = null;
    }
    clearV1ListenTimers();
    H.state.v1StepTimers.forEach(t => clearTimeout(t));
    H.state.v1StepTimers = [];
  }

  function stripHeadingBrackets(raw) {
    const s = String(raw || '').trim();
    if (/^【[^【】]+】$/.test(s)) return s.slice(1, -1).trim();
    if (/^\[[^\[\]]+\]$/.test(s)) return s.slice(1, -1).trim();
    return s;
  }

  function stripExamBrandLabel(raw) {
    return String(raw || '')
      .replace(/(?:香港\s*)?(?:HK\s*)?DSE/gi, '')
      .replace(/^[·:：\-\s]+|[·:：\-\s]+$/g, '')
      .replace(/·\s*·/g, '·')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function renderDecomposeDiagramHtml(step, pending = true) {
    const dataAttr = pending ? 'pending' : 'drawn';
    const drawnCls = pending ? '' : ' chalk-drawn';
    const aNum = (step.branchA && step.branchA.num) || '10';
    const aTag = (step.branchA && step.branchA.tag) || '保留部分';
    const aStyle = (step.branchA && step.branchA.style) || 'box';
    const bNum = (step.branchB && step.branchB.num) || '8';
    const bTag = (step.branchB && step.branchB.tag) || '先算部分';
    const bStyle = (step.branchB && step.branchB.style) || 'circle';
    const reveal = step.revealResult !== false;
    const resText = step.resultText || '?';

    return `
      <div class="chalk-line chalk-diagram-card${drawnCls}" data-annot="${dataAttr}">
        <div class="chalk-diagram-head">
          <span class="chalk-diagram-badge">${H.escapeHtml(step.badge || '✎ 拆数连线图解')}</span>
          ${step.subBadge ? `<span class="chalk-diagram-sub">${H.escapeHtml(step.subBadge)}</span>` : ''}
        </div>
        <div class="chalk-bond-layout">
          <div class="chalk-bond-graph" style="align-items:center;">
            <span class="chalk-bond-node src">${H.escapeHtml(step.splitSource || step.exprLeft || '')}</span>
            <svg class="chalk-bond-svg-wrap" viewBox="0 0 240 56" style="width:240px;height:56px;">
              <path class="chalk-annot-path" pathLength="460" d="M120 4 Q 84 22, 46 50 M42 40 L45 51 L56 47" fill="none" stroke="#38bdf8" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
              <path class="chalk-annot-path" pathLength="460" d="M120 4 Q 156 22, 194 50 M184 47 L195 51 L198 40" fill="none" stroke="#facc15" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <div class="chalk-bond-children" style="width:240px;justify-content:space-between;gap:12px;">
              <div class="chalk-bond-leaf">
                <span class="chalk-bond-node peer" style="height:34px;min-width:44px;font-size:21px;">${H.escapeHtml(aNum)}</span>
                <span class="chalk-bond-leaf-tag">${H.escapeHtml(aTag)}</span>
              </div>
              <div class="chalk-bond-leaf">
                <span class="chalk-bond-node peer" style="height:34px;min-width:44px;font-size:21px;border-color:rgba(250,204,21,0.75);color:#fde047;">${H.escapeHtml(bNum)}</span>
                <span class="chalk-bond-leaf-tag">${H.escapeHtml(bTag)}</span>
              </div>
            </div>
          </div>

          <svg width="54" height="44" viewBox="0 0 54 44" style="flex-shrink:0;">
            <path class="chalk-annot-path" pathLength="460" d="M4 30 Q 26 8, 48 22 M40 16 L49 22 L42 29" fill="none" stroke="#4ade80" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>

          <div class="chalk-bond-bridge">
            <div class="chalk-bond-eq-row" style="font-size:26px;line-height:36px;">
              <span class="chalk-bond-node peer" style="height:36px;font-size:23px;">${H.escapeHtml(step.exprLeft || '')}</span>
              <span>${H.escapeHtml(step.op || '')}</span>
              <span class="chalk-bond-node peer" style="height:36px;font-size:23px;">${H.escapeHtml(step.exprRight || '')}</span>
              <span>=</span>
              <span class="chalk-bond-node ${reveal ? 'ans' : 'unk'}" style="height:36px;font-size:23px;">${H.escapeHtml(resText)}${reveal ? ' ✓' : ''}</span>
            </div>
            ${step.combineText ? `<div class="chalk-bond-step-row"><span>① 先算：</span><span style="color:#fde68a;font-weight:700;">${H.escapeHtml(step.combineText)}</span></div>` : ''}
            ${step.finalText ? `<div class="chalk-bond-step-row"><span>② 再算：</span>${reveal ? H.wrapChalkAnnotation(step.finalText, 'highlight', pending) : `<span style="color:#e2e8f0;font-weight:600;">${H.escapeHtml(step.finalText)}</span>`}</div>` : ''}
          </div>
        </div>
      </div>`;
  }

  function renderFlowDiagramHtml(step, pending = true) {
    const dataAttr = pending ? 'pending' : 'drawn';
    const drawnCls = pending ? '' : ' chalk-drawn';
    const nodes = Array.isArray(step.nodes) ? step.nodes : [];
    const flowHtml = nodes.map((nd, idx) => {
      const nodeEl = `
        <div class="chalk-bond-leaf" style="align-items:flex-start;">
          ${nd.title ? `<span class="chalk-bond-leaf-tag" style="color:#93c5fd;">${H.escapeHtml(nd.title)}</span>` : ''}
          ${H.wrapChalkAnnotation(nd.expr || nd.text || '', nd.style || (idx === nodes.length - 1 ? 'cloud' : (idx % 2 === 0 ? 'box' : 'circle')), pending)}
        </div>`;
      if (idx === nodes.length - 1) return nodeEl;
      return nodeEl + `
        <div class="chalk-flow-arrow">
          ${nd.arrowLabel ? `<span>${H.escapeHtml(nd.arrowLabel)}</span>` : ''}
          <svg width="64" height="22" viewBox="0 0 64 22">
            <path class="chalk-annot-path" pathLength="460" d="M2 11 Q 32 7, 58 11 M50 5 L59 11 L50 17" fill="none" stroke="#fde047" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>`;
    }).join('');

    return `
      <div class="chalk-line chalk-diagram-card${drawnCls}" data-annot="${dataAttr}">
        <div class="chalk-diagram-head">
          <span class="chalk-diagram-badge">${H.escapeHtml(step.badge || '✎ 思路推导路径图')}</span>
          ${step.subBadge ? `<span class="chalk-diagram-sub">${H.escapeHtml(step.subBadge)}</span>` : ''}
        </div>
        <div class="chalk-flow-row">${flowHtml}</div>
      </div>`;
  }

  function renderChalkStepHtml(step, stepIndex = 0, options = {}) {
    const pending = options.pendingAnnot !== false;
    const dataAttr = pending ? 'pending' : 'drawn';
    const drawnCls = pending ? '' : ' chalk-drawn';

    if (step.type === 'kv') {
      const valText = String(step.value || '').trim();
      const allowUnderline = Boolean(step.underline) && valText.length <= 18 && !/[，。？！；]/.test(valText);
      const valHtml = allowUnderline
        ? H.wrapChalkAnnotation(step.value, step.markStyle || 'highlight', pending)
        : H.formatPlainChalkSegment(step.value);
      const badgeHtml = step.badge
        ? `<span class="chalk-kv-badge">${H.escapeHtml(step.badge)}</span>`
        : '';
      return `
        <div class="chalk-line chalk-kv-row">
          <span class="chalk-kv-label">${H.escapeHtml(step.label)}</span>
          ${valHtml}
          ${badgeHtml}
        </div>`;
    }

    if (step.type === 'heading') {
      const cleanHeading = stripExamBrandLabel(stripHeadingBrackets(step.text)) || stripHeadingBrackets(step.text);
      const underlineSvg = step.showUnderline === true
        ? `<svg class="chalk-heading-line-svg" viewBox="0 0 240 10" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M2 6 Q 120 4, 238 6" fill="none" stroke="rgba(56,189,248,0.65)" stroke-width="2" stroke-linecap="round"/>
          </svg>`
        : '';
      return `
        <div class="chalk-line chalk-heading${drawnCls}" data-annot="${dataAttr}">
          <div class="chalk-heading-inner">${H.escapeHtml(cleanHeading)}</div>
          ${underlineSvg}
        </div>`;
    }

    if (step.type === 'compare') {
      const rightStyled = step.revealRight
        ? `<span style="color:#86efac;font-weight:700;">${H.escapeHtml(step.rightLabel || '')} ✓</span>`
        : `<span style="color:#fef08a;font-weight:700;">${H.escapeHtml(step.rightLabel || '按步骤核对')}</span>`;
      return `
        <div class="chalk-line chalk-compare-card">
          <div class="chalk-compare-side">
            <span class="chalk-mini-label wrong">错答</span>
            <span style="color:#fda4af;text-decoration:line-through;">${H.escapeHtml(step.wrongLabel || '')}</span>
            ${step.reasonTag ? `<span class="chalk-reason-chip">${H.escapeHtml(step.reasonTag)}</span>` : ''}
          </div>
          <span class="chalk-plain-arrow" aria-hidden="true">→</span>
          <div class="chalk-compare-side">
            <span class="chalk-mini-label ${step.revealRight ? 'right' : 'hint'}">${step.revealRight ? '正解' : '目标'}</span>
            ${rightStyled}
          </div>
        </div>`;
    }

    if (step.type === 'decompose') {
      return renderDecomposeDiagramHtml(step, pending);
    }

    if (step.type === 'flowDiagram') {
      return renderFlowDiagramHtml(step, pending);
    }

    if (step.type === 'callout') {
      const toneCls = step.tone === 'mint' ? ' mint' : (step.tone === 'rose' ? ' rose' : '');
      const cleanBadge = step.badge ? stripExamBrandLabel(step.badge) : '';
      const cleanStep = Object.assign({}, step, {
        text: stripExamBrandLabel(step.text) || step.text
      });
      return `
        <div class="chalk-line chalk-callout-card${toneCls}">
          ${cleanBadge ? `<span class="chalk-callout-badge">${H.escapeHtml(cleanBadge)}</span>` : ''}
          <div>${H.formatAnnotatedChalkText(cleanStep, stepIndex, pending)}</div>
        </div>`;
    }

    if (step.type === 'bullet' || step.type === 'step') {
      const asideHtml = step.aside
        ? ` <span class="chalk-aside-note">↖ ${H.escapeHtml(step.aside)}</span>`
        : '';
      return `
        <div class="chalk-line chalk-bullet">
          <span class="chalk-plain-dot" aria-hidden="true">•</span>
          <div class="chalk-step-body">
            <span>${H.formatAnnotatedChalkText(step, stepIndex, pending)}</span>${asideHtml}
          </div>
        </div>`;
    }

    if (step.type === 'bulletWarn') {
      const asideHtml = step.aside
        ? ` <span class="chalk-aside-note" style="border-color:rgba(251,113,133,0.48);color:#fecdd3;">! ${H.escapeHtml(step.aside)}</span>`
        : '';
      return `
        <div class="chalk-line chalk-bullet-warn">
          <span class="chalk-plain-dot warn" aria-hidden="true">•</span>
          <div class="chalk-step-body">
            <span>${H.formatAnnotatedChalkText(step, stepIndex, pending)}</span>${asideHtml}
          </div>
        </div>`;
    }

    if (step.type === 'bulletCheck') {
      const asideHtml = step.aside
        ? ` <span class="chalk-aside-note" style="border-color:rgba(74,222,128,0.45);color:#bbf7d0;">✓ ${H.escapeHtml(step.aside)}</span>`
        : '';
      return `
        <div class="chalk-line chalk-bullet-check">
          <span class="chalk-plain-dot check" aria-hidden="true">•</span>
          <div class="chalk-step-body">
            <span>${H.formatAnnotatedChalkText(step, stepIndex, pending)}</span>${asideHtml}
          </div>
        </div>`;
    }

    if (step.type === 'bulletCircle') {
      return `
        <div class="chalk-line chalk-bullet">
          <span class="chalk-plain-dot" aria-hidden="true">•</span>
          <div class="chalk-step-body">
            <span>
              ${H.formatPlainChalkSegment(step.prefix)}
              ${H.wrapChalkAnnotation(step.circle, step.markStyle || 'circle', pending)}
            </span>
          </div>
        </div>`;
    }

    if (step.type === 'tag') {
      return `<div class="chalk-line chalk-plain-tag">${H.escapeHtml(step.text)}</div>`;
    }

    if (step.type === 'question') {
      const qHtml = H.formatAnnotatedChalkText(step, stepIndex, pending);
      return `
        <div class="chalk-line chalk-question-row">
          <span class="chalk-q-mark" aria-hidden="true">?</span>
          <span class="chalk-q-text">${qHtml}</span>
        </div>`;
    }

    return `<div class="chalk-line">${H.formatAnnotatedChalkText(step, stepIndex, pending)}</div>`;
  }

  function inferChalkAside(text, arith) {
    const t = String(text || '');
    if (/(分成|拆成|分解|拆出)/.test(t)) return '先把数拆清晰';
    if (/凑成?\s*10|凑十/.test(t)) return '大数凑十省力';
    if (/破十|不够减/.test(t)) return '向十位借来 10';
    if (/个位/.test(t) && arith && arith.op === '-') return '先算个位减法';
    if (/个位/.test(t) && arith && arith.op === '+') return '个位相加对齐';
    if (/十位不变/.test(t)) return '十位直接落下来';
    if (/整体换元|代换/.test(t)) return '新角 θ 确定范围';
    return '';
  }

  function stepListRevealsAnswer(steps, arith, question) {
    if (!arith && (!question || !question.correctAnswer)) return true;
    const expectedStr = arith ? String(arith.expected) : '';
    const rightAns = (question && question.correctAnswer) || '';
    return steps.some(s => {
      if (!s || s.type === 'compare' || s.type === 'kv') return false;
      const body = H.stripChalkMarkup(`${s.text || ''} ${s.circle || ''} ${s.value || ''}`);
      if (rightAns && body.indexOf(rightAns) !== -1) return true;
      if (expectedStr && new RegExp(`=\\s*${expectedStr.replace('.', '\\.')}(?:\\s|$|[✓✔，。！])`).test(body)) {
        return true;
      }
      return false;
    });
  }

  function isConciseWrongAnswer(rawText, question) {
    const clean = String(rawText || '').trim();
    if (!clean || clean.length > 24 || /[，。？！；]/.test(clean)) return false;
    if (question && clean === String(question.label || '').trim() && !/\d+\s*[+\-×÷=]\s*\d+/.test(clean)) {
      return false;
    }
    return true;
  }

  function enrichChalkSteps(question, rawSteps, options = {}) {
    const isInitial = options.isInitial !== false;
    const isCompact = Boolean(options.compact);
    const isFastMode = Boolean(options.fastMode);
    const existingDom = options.existingDom || null;
    const steps = Array.isArray(rawSteps)
      ? rawSteps
          .map(s => Object.assign({}, s))
          .filter(s => s && !(isFastMode && s.type === 'question') && (s.type !== 'compare' || isConciseWrongAnswer(s.wrongLabel, question)))
      : [];
    const cbSteps = (question && question.chalkboard && Array.isArray(question.chalkboard.initialSteps))
      ? question.chalkboard.initialSteps
      : [];

    const arith = (window.HomeworkEngine && typeof window.HomeworkEngine.evaluateArithmeticExpression === 'function')
      ? window.HomeworkEngine.evaluateArithmeticExpression((question && (question.studentAnswer || question.correctAnswer || question.label)) || '')
      : null;

    const revealsAnswer = isFastMode
      ? true
      : (isInitial ? stepListRevealsAnswer(steps, arith, question) : true);

    if (isFastMode) {
      steps.forEach((s) => {
        if (s.type === 'compare') {
          s.revealRight = true;
          if (question && question.correctAnswer && (!s.rightLabel || s.rightLabel.indexOf('?') !== -1)) {
            s.rightLabel = question.correctAnswer;
          }
        }
      });
    }

    const domHasCompare = Boolean(existingDom && existingDom.querySelector('.chalk-compare-card'));
    const domHasDiagram = Boolean(existingDom && existingDom.querySelector('.chalk-diagram-card'));
    const domHasCallout = Boolean(existingDom && existingDom.querySelector('.chalk-callout-card'));
    const existingAsideCount = existingDom ? existingDom.querySelectorAll('.chalk-aside-note').length : 0;

    if (isInitial && !isCompact && isFastMode) {
      const stepsHaveCompare = steps.some(s => s.type === 'compare');
      if (question && !question.isCorrect && !domHasCompare && !stepsHaveCompare) {
        const presetCompare = cbSteps.find(s => s.type === 'compare');
        if (presetCompare && isConciseWrongAnswer(presetCompare.wrongLabel, question)) {
          steps.unshift(Object.assign({}, presetCompare, {
            revealRight: true,
            rightLabel: question.correctAnswer || presetCompare.rightLabel
          }));
        } else if (arith && arith.hasStudentVal && isConciseWrongAnswer(question.studentAnswer || arith.studentAnswer, question)) {
          steps.unshift({
            type: 'compare',
            wrongLabel: question.studentAnswer || arith.studentAnswer,
            reasonTag: arith.diffHint || '待订正',
            rightLabel: arith.correctAnswer,
            revealRight: true
          });
        }
      }
      const hasBodySteps = steps.some(s => s && ['bullet', 'step', 'bulletWarn', 'bulletCheck', 'decompose', 'flowDiagram', 'callout'].includes(s.type));
      if (!hasBodySteps) {
        const presetFast = (question && question.chalkboard && Array.isArray(question.chalkboard.fastSteps))
          ? question.chalkboard.fastSteps.filter(s => s && s.type !== 'compare' && s.type !== 'kv' && s.type !== 'question')
          : [];
        const fallbackFast = presetFast.length
          ? presetFast
          : (arith && Array.isArray(arith.fastSteps) ? arith.fastSteps : []);
        const hasHeading = steps.some(s => s.type === 'heading');
        fallbackFast.forEach((s) => {
          if (s.type === 'heading' && hasHeading) return;
          steps.push(Object.assign({}, s));
        });
      }
    }

    if (isInitial && !isCompact && !isFastMode) {
      const stepsHaveCompare = steps.some(s => s.type === 'compare');
      const stepsHaveDiagram = steps.some(s => s.type === 'decompose' || s.type === 'flowDiagram');
      const stepsHaveCallout = steps.some(s => s.type === 'callout');

      // 1. 仅当存在明确且简短的错答表达式时才补充错答对比条
      if (question && !question.isCorrect && !domHasCompare && !stepsHaveCompare) {
        const presetCompare = cbSteps.find(s => s.type === 'compare');
        if (presetCompare && isConciseWrongAnswer(presetCompare.wrongLabel, question)) {
          steps.unshift(Object.assign({}, presetCompare, {
            revealRight: revealsAnswer,
            rightLabel: revealsAnswer ? (question.correctAnswer || presetCompare.rightLabel) : presetCompare.rightLabel
          }));
        } else if (arith && arith.hasStudentVal && isConciseWrongAnswer(question.studentAnswer || arith.studentAnswer, question)) {
          steps.unshift({
            type: 'compare',
            wrongLabel: question.studentAnswer || arith.studentAnswer,
            reasonTag: arith.diffHint || '待订正',
            rightLabel: revealsAnswer ? arith.correctAnswer : `${arith.a} ${arith.op} ${arith.b} = ?`,
            revealRight: revealsAnswer
          });
        }
      }

      // 2. 图解与口诀便签不在已有卡片上方盲目叠加，且在提问段(suppressAutoDiagram)严禁自动插入可能剧透的图解
      if (!options.suppressAutoDiagram && !domHasDiagram && !stepsHaveDiagram && !domHasCallout && !stepsHaveCallout && !steps.some(s => s.type === 'compare')) {
        const presetDiag = cbSteps.find(s => s.type === 'decompose' || s.type === 'flowDiagram');
        let diagToInsert = null;
        if (presetDiag) {
          diagToInsert = Object.assign({}, presetDiag);
          if (!revealsAnswer && diagToInsert.type === 'decompose') {
            diagToInsert.resultText = '?';
            diagToInsert.revealResult = false;
          }
        } else if (arith && arith.decomposeSpec) {
          diagToInsert = Object.assign({}, arith.decomposeSpec);
          if (!revealsAnswer) {
            diagToInsert.resultText = '?';
            diagToInsert.finalText = diagToInsert.finalText ? diagToInsert.finalText.replace(/=\s*\d+(?:\.\d+)?$/, '= ?') : '';
            diagToInsert.revealResult = false;
          }
        }
        if (diagToInsert) {
          const headingIdx = steps.findIndex(s => s.type === 'heading');
          if (headingIdx >= 0) steps.splice(headingIdx + 1, 0, diagToInsert);
          else steps.unshift(diagToInsert);
        }
      }

      const hasAnyVisualCard = steps.some(s => s.type === 'decompose' || s.type === 'flowDiagram' || s.type === 'compare' || s.type === 'callout');
      if (!domHasCallout && !hasAnyVisualCard) {
        const presetCallout = cbSteps.find(s => s.type === 'callout');
        if (presetCallout) {
          const qIdx = steps.findIndex(s => s.type === 'question' || s.type === 'tag');
          if (qIdx >= 0) steps.splice(qIdx, 0, Object.assign({}, presetCallout));
          else steps.push(Object.assign({}, presetCallout));
        }
      }
    }

    // 统一整块黑板的“当用则用、精准点睛”原则：全板累积内联重点标注上限为 4 处，单轮开场最多 2 处、追问最多 1 处（单行至多 1 处）
    const existingInlineCount = existingDom
      ? existingDom.querySelectorAll('.chalk-bullet .chalk-annot-wrap, .chalk-bullet-warn .chalk-annot-wrap, .chalk-bullet-check .chalk-annot-wrap, .chalk-callout-card .chalk-annot-wrap, .chalk-question-row .chalk-annot-wrap').length
      : 0;
    const existingMarkedTexts = new Set(
      Array.from((existingDom && existingDom.querySelectorAll('.chalk-annot-wrap .chalk-annot-text')) || [])
        .map(el => String(el.textContent || '').trim())
        .filter(Boolean)
    );
    const usedStyles = new Set();
    if (existingDom) {
      if (existingDom.querySelector('.chalk-squiggle-wrap')) usedStyles.add('squiggle');
      if (existingDom.querySelector('.chalk-oval-wrap')) usedStyles.add('circle');
      if (existingDom.querySelector('.chalk-box-wrap')) usedStyles.add('box');
      if (existingDom.querySelector('.chalk-double-wrap')) usedStyles.add('double');
    }

    const remainingGlobalInline = Math.max(0, 4 - existingInlineCount);
    const maxAsides = 0;
    const maxInlineAnnotSteps = Math.min(remainingGlobalInline, isInitial ? 2 : 1);
    let asideUsed = existingAsideCount;
    let inlineUsed = 0;
    let stepCounter = 0;

    return steps.map((s, stepIdx) => {
      const copy = Object.assign({}, s);
      if (copy.type === 'heading') {
        copy.showUnderline = copy.showUnderline === true;
        return copy;
      }

      if (copy.type === 'bullet' || copy.type === 'step') {
        if (!copy.stepNum) {
          stepCounter++;
          copy.stepNum = stepCounter;
        }
        if (copy.aside) {
          if (asideUsed >= maxAsides) copy.aside = '';
          else asideUsed += 1;
        }
        const cleanText = H.stripChalkMarkup(copy.text || '');
        if (arith && revealsAnswer && cleanText.indexOf(`= ${arith.expected}`) !== -1 && /合起来|结果|十位不变|再算/.test(cleanText)) {
          copy.type = 'bulletCheck';
        }
      } else if (copy.aside) {
        if (asideUsed >= maxAsides) copy.aside = '';
        else asideUsed += 1;
      }

      if (copy.type === 'bullet' || copy.type === 'step' || copy.type === 'bulletWarn' || copy.type === 'bulletCheck' || copy.type === 'callout' || copy.type === 'question') {
        const inlineMatch = /\{\{([a-zA-Z]+):([^}]+)\}\}/.exec(copy.text || '');
        const explicitStyle = inlineMatch ? inlineMatch[1] : (copy.markStyle || (Array.isArray(copy.marks) && copy.marks[0] && copy.marks[0].style) || '');
        const explicitTarget = (inlineMatch && inlineMatch[2]) || copy.markText || (Array.isArray(copy.marks) && copy.marks[0] && copy.marks[0].target) || '';
        const hasExplicit = Boolean(explicitTarget) && String(explicitTarget).trim().length <= 16;
        const alreadyMarkedSame = Boolean(explicitTarget && existingMarkedTexts.has(String(explicitTarget).trim()));

        if (inlineUsed < maxInlineAnnotSteps && !alreadyMarkedSame) {
          if (hasExplicit) {
            existingMarkedTexts.add(String(explicitTarget).trim());
            if (explicitStyle) usedStyles.add(explicitStyle);
            inlineUsed += 1;
          } else if (copy.type !== 'question') {
            const plain = H.stripChalkMarkup(copy.text || '');
            const avoidSnapshot = new Set(usedStyles);
            const semanticSpans = H.scanMultiChalkMarks(plain, {
              type: copy.type,
              allowAutoFocus: true,
              avoidStyles: avoidSnapshot
            }, stepIdx);
            const picked = semanticSpans.find(sp => !existingMarkedTexts.has(sp.text));
            if (picked) {
              copy.marks = [{ target: picked.text, style: picked.style }];
              existingMarkedTexts.add(picked.text);
              usedStyles.add(picked.style);
              inlineUsed += 1;
            } else {
              copy.skipInlineMarks = true;
            }
          } else {
            copy.skipInlineMarks = true;
          }
        } else {
          copy.skipInlineMarks = true;
        }
      }
      return copy;
    });
  }


  function resolveQuestionType(question) {
    if (!question) return '';
    if (question.questionType && String(question.questionType).trim()) {
      return stripExamBrandLabel(question.questionType) || String(question.questionType).trim();
    }
    const label = String(question.label || '').trim();
    const stu = String(question.studentAnswer || '').trim();
    const ana = String(question.analysis || '').trim();
    const combined = [label, stu, ana].filter(Boolean).join(' ');
    const exprCandidate = (stu || label).replace(/^(?:\(\d+\)|（\d+）|\d+[\.、\)])\s*/, '').trim();

    let category = '学科综合题';
    if (/选择|单选|多选|\b[A-D]\s*[\.．、]/.test(combined)) {
      category = '选择题';
    } else if (/_{2,}|（\s*）|\(\s*\)|填空/.test(combined)) {
      category = '填空题';
    } else if (/判断|对错/.test(combined)) {
      category = '判断题';
    } else if (/证明|求证/.test(combined)) {
      category = '证明题';
    } else if (/^\d+(?:\.\d+)?\s*[+\-×÷xX*\/—–−]\s*\d+(?:\.\d+)?(?:\s*=\s*[\d.?]+)?$/.test(exprCandidate)) {
      category = '口算计算题';
    } else if (/函数|求|解|方程|不等式|几何|应用/.test(combined)) {
      category = '解答题';
    }

    const cbSteps = (question.chalkboard && Array.isArray(question.chalkboard.initialSteps))
      ? question.chalkboard.initialSteps
      : [];
    const kvStep = cbSteps.find(s => s && s.type === 'kv' && s.badge);
    const rawSub = (kvStep && kvStep.badge)
      || (question.knowledgeMain && question.knowledgeMain.name)
      || '';
    const subType = String(rawSub || '').replace(/（.*?）/g, '').trim();

    if (subType && subType !== category && !category.includes(subType) && !subType.includes(category)) {
      return `${category} · ${subType}`;
    }
    return category;
  }


  Object.assign(H, {
    hasValidStudentVoice,
    clearV1ListenTimers,
    clearV1Timers,
    stripHeadingBrackets,
    renderDecomposeDiagramHtml,
    renderFlowDiagramHtml,
    renderChalkStepHtml,
    inferChalkAside,
    stepListRevealsAnswer,
    isConciseWrongAnswer,
    enrichChalkSteps,
    resolveQuestionType,
    stripExamBrandLabel
  });
})(window);
