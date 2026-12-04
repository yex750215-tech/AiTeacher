/**
 * 作业批改 - 举手小黑板动态手绘粉笔标注与 AI 讲解引擎 (前端/AI老师/作业批改/脚本/小黑板标注渲染.js)
 */
(function (global) {
  'use strict';
  const H = (global.__HwCtx = global.__HwCtx || {});
  const stopVoiceRec = (...a) => H.stopVoiceRec(...a);
  const VALID_CHALK_STYLES = new Set([
    'squiggle', 'doubleSquiggle', 'circle', 'box', 'double',
    'highlight', 'cloud', 'bracket', 'dots', 'strike', 'check', 'dash', 'star'
  ]);
  H.VALID_CHALK_STYLES = VALID_CHALK_STYLES;

  function stripChalkMarkup(raw) {
    return String(raw || '').replace(/\{\{[a-zA-Z]+:([^}]+)\}\}/g, '$1');
  }

  function renderInlineArrowHtml() {
    return '<span class="chalk-plain-arrow" aria-hidden="true">→</span>';
  }

  function formatPlainChalkSegment(text) {
    return H.escapeHtml(text)
      .replace(/\s*(?:→|⇒|->|=>)\s*/g, () => renderInlineArrowHtml())
      .replace(/[✓✔]/g, '<span class="chalk-inline-check">✓</span>');
  }

  function wrapChalkAnnotation(innerText, style = 'squiggle', pending = false) {
    const safeText = H.escapeHtml(innerText);
    const drawnCls = pending ? '' : ' chalk-drawn';
    const dataAttr = pending ? 'pending' : 'drawn';

    if (style === 'circle') {
      return `
        <span class="chalk-annot-wrap chalk-oval-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-oval-svg" viewBox="0 0 180 56" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M22 10 C 66 2, 148 3, 172 20 C 184 32, 160 49, 95 51 C 32 52, 6 40, 10 23 C 13 13, 38 7, 66 7" fill="none" stroke="#facc15" stroke-width="3.2" stroke-linecap="round"/>
            <path class="chalk-annot-path" pathLength="460" d="M16 32 C 18 44, 52 52, 108 49" fill="none" stroke="rgba(250,204,21,0.52)" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </span>`;
    }
    if (style === 'box') {
      return `
        <span class="chalk-annot-wrap chalk-box-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-box-svg" viewBox="0 0 160 48" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M12 4 L148 4 Q156 4 156 12 L156 36 Q156 44 148 44 L12 44 Q4 44 4 36 L4 12 Q4 4 12 4 Z" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>`;
    }
    if (style === 'cloud') {
      return `
        <span class="chalk-annot-wrap chalk-cloud-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-cloud-svg" viewBox="0 0 180 58" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M24 14 Q45 3 68 10 Q92 2 115 10 Q140 3 160 14 Q177 25 168 39 Q164 52 142 50 Q118 56 92 49 Q66 56 42 49 Q20 53 13 38 Q4 24 24 14 Z" fill="none" stroke="#fbbf24" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>`;
    }
    if (style === 'bracket') {
      return `
        <span class="chalk-annot-wrap chalk-bracket-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-bracket-svg" viewBox="0 0 140 16" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M3 2 Q3 8 15 8 L58 8 Q68 8 70 14 Q72 8 82 8 L125 8 Q137 8 137 2" fill="none" stroke="#4ade80" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>`;
    }
    if (style === 'highlight') {
      return `
        <span class="chalk-annot-wrap chalk-highlight-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-highlight-svg" viewBox="0 0 140 12" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M3 8 Q 70 6, 132 7 L 138 3" fill="none" stroke="#fde047" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>`;
    }
    if (style === 'dots') {
      const units = Array.from(String(innerText || '')).map((ch, idx) => {
        if (/\s/.test(ch)) return H.escapeHtml(ch);
        const delayMs = Math.min(480, idx * 45);
        return `<span class="chalk-dot-unit">${H.escapeHtml(ch)}<i class="chalk-dot-pip" style="transition-delay:${delayMs}ms"></i></span>`;
      }).join('');
      return `
        <span class="chalk-annot-wrap chalk-dots-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${units}</span>
        </span>`;
    }
    if (style === 'strike') {
      return `
        <span class="chalk-annot-wrap chalk-strike-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-strike-svg" viewBox="0 0 140 38" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M4 28 Q 70 17, 134 10 M8 11 Q 70 20, 130 29" fill="none" stroke="#fb7185" stroke-width="2.8" stroke-linecap="round"/>
          </svg>
          <span class="chalk-strike-badge" aria-hidden="true">✕</span>
        </span>`;
    }
    if (style === 'check') {
      const cleanLabel = String(innerText || '').replace(/\s*[✓✔]\s*$/g, '').trim() || safeText;
      return `
        <span class="chalk-annot-wrap chalk-check-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${H.escapeHtml(cleanLabel)}</span>
          <svg class="chalk-check-icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10" fill="rgba(34, 197, 94, 0.2)" stroke="#4ade80" stroke-width="1.8" class="chalk-annot-path" pathLength="460"/>
            <path d="M6.5 12.5 L10.2 16.2 L17.8 8.2" fill="none" stroke="#4ade80" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" class="chalk-annot-path" pathLength="460"/>
          </svg>
        </span>`;
    }
    if (style === 'dash') {
      return `
        <span class="chalk-annot-wrap chalk-dash-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-dash-svg" viewBox="0 0 140 12" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M2 7 L18 7 M26 7 L42 7 M50 7 L66 7 M74 7 L90 7 M98 7 L114 7 M122 7 L135 7 M129 3 L137 7 L129 11" fill="none" stroke="#7dd3fc" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>`;
    }
    if (style === 'star') {
      return `
        <span class="chalk-annot-wrap chalk-star-wrap${drawnCls}" data-annot="${dataAttr}">
          <svg class="chalk-star-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2.5 L14.9 8.6 L21.6 9.5 L16.7 14.2 L17.9 20.8 L12 17.6 L6.1 20.8 L7.3 14.2 L2.4 9.5 L9.1 8.6 Z" fill="rgba(250,204,21,0.28)" stroke="#facc15" stroke-width="1.8" stroke-linejoin="round"/>
          </svg>
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-star-line-svg" viewBox="0 0 120 8" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M2 5 Q 60 2, 118 5" fill="none" stroke="#c084fc" stroke-width="2.5" stroke-linecap="round"/>
          </svg>
        </span>`;
    }
    if (style === 'double') {
      return `
        <span class="chalk-annot-wrap chalk-double-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-double-svg" viewBox="0 0 140 13" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M2 4 Q 70 2, 138 4 M4 10 Q 70 8, 136 10" fill="none" stroke="#fb7185" stroke-width="2.7" stroke-linecap="round"/>
          </svg>
        </span>`;
    }
    if (style === 'doubleSquiggle') {
      return `
        <span class="chalk-annot-wrap chalk-doubleSquiggle-wrap${drawnCls}" data-annot="${dataAttr}">
          <span class="chalk-annot-text">${safeText}</span>
          <svg class="chalk-doubleSquiggle-svg" viewBox="0 0 120 15" preserveAspectRatio="none">
            <path class="chalk-annot-path" pathLength="460" d="M2 5 Q 12 1, 22 5 T 42 5 T 62 5 T 82 5 T 102 5 T 118 5" fill="none" stroke="#fb923c" stroke-width="2.4" stroke-linecap="round"/>
            <path class="chalk-annot-path" pathLength="460" d="M4 11 Q 14 7, 24 11 T 44 11 T 64 11 T 84 11 T 104 11 T 118 11" fill="none" stroke="#fb7185" stroke-width="2.2" stroke-linecap="round"/>
          </svg>
        </span>`;
    }
    return `
      <span class="chalk-annot-wrap chalk-squiggle-wrap${drawnCls}" data-annot="${dataAttr}">
        <span class="chalk-annot-text">${safeText}</span>
        <svg class="chalk-squiggle-svg" viewBox="0 0 120 12" preserveAspectRatio="none">
          <path class="chalk-annot-path" pathLength="460" d="M2 7 Q 12 2, 22 7 T 42 7 T 62 7 T 82 7 T 102 7 T 118 7" fill="none" stroke="#facc15" stroke-width="3" stroke-linecap="round"/>
        </svg>
      </span>`;
  }

  function buildSquiggleHtml(highlightText, pending = false) {
    return wrapChalkAnnotation(highlightText, 'squiggle', pending);
  }

  function scanMultiChalkMarks(raw, step, stepIndex = 0) {
    const spans = [];
    const maxMarks = 1;
    const occupied = (s, e) => spans.some(it => !(e <= it.start || s >= it.end));
    const pushSpan = (target, style, sHint = -1) => {
      if (!target || spans.length >= maxMarks) return false;
      const clean = String(target).trim();
      if (clean.length < 1 || clean.length > 22) return false;
      const start = sHint >= 0 ? sHint : raw.indexOf(clean);
      if (start === -1) return false;
      const end = start + clean.length;
      if (occupied(start, end)) return false;
      const styleSet = H.VALID_CHALK_STYLES || VALID_CHALK_STYLES;
      const validStyle = styleSet.has(style) ? style : 'highlight';
      spans.push({ start, end, text: clean, style: validStyle });
      return true;
    };

    if (Array.isArray(step.marks)) {
      step.marks.slice(0, 1).forEach((m) => {
        if (m && m.target) {
          pushSpan(m.target, m.style || 'highlight');
        }
      });
    }

    if (spans.length === 0 && step.markText && raw.indexOf(step.markText) !== -1) {
      const s = step.markStyle || (stepIndex % 2 === 0 ? 'circle' : 'highlight');
      pushSpan(step.markText, s);
    }

    if (spans.length >= maxMarks || !step.allowAutoFocus) {
      return spans.sort((a, b) => a.start - b.start);
    }

    // 1. 语义匹配四大专属手绘标注（珊瑚红双下划线 / 天蓝方框 / 黄色波浪线 / 黄色椭圆圈选）
    const avoid = step && step.avoidStyles instanceof Set ? step.avoidStyles : new Set();
    const candidates = [];

    const errKw = /(?:少加了?\s*\d+|多加了?\s*\d+|漏算[了]?|千万别漏[加算]?|不能直接减|别忘了?[^，。？！\s]{1,8}|缺[少漏]?了?\s*[A-Za-z\u4e00-\u9fa5]{1,6}|容易[写错忘混][^，。？！]{1,6}|原?错答[:：]?\s*[^\s，。？！]{2,12})/.exec(raw);
    if (errKw || step.type === 'bulletWarn') {
      const target = errKw ? errKw[0] : (raw.match(/[^\s，。？！：:]{2,12}/) || [])[0];
      if (target) candidates.push({ style: 'double', text: target, idx: errKw ? errKw.index : raw.indexOf(target), prio: step.type === 'bulletWarn' ? 4 : 3 });
    }

    const eqRegex = /(?:^|[^\+\-×÷/(?])\s*((?:(?:sin|cos|tan|cot|sec|csc)\s*[A-Za-z0-9°θ]+|[a-zA-Z]\([^)]{1,12}\)|[A-Za-z0-9π√?（）()]+(?:\s*[+\-×÷/]\s*[A-Za-z0-9π√?（）()]+)+)\s*=\s*[^，。！？,\s]{1,12})/g;
    const eqMatch = eqRegex.exec(raw);
    if (eqMatch && eqMatch[1]) {
      const eqCand = eqMatch[1].trim();
      const eqIdx = raw.indexOf(eqCand, eqMatch.index);
      const nearError = /(?:错误|错答|错在|写成|少加|多加|漏加|误算)/.test(raw.slice(Math.max(0, eqIdx - 8), eqIdx + eqCand.length + 10));
      candidates.push({ style: nearError ? 'double' : 'box', text: eqCand, idx: eqIdx, prio: 2 });
    }

    const methodKw = /(?:凑十法|破十法|平十法|借十法|进位加法|退位减法|整体换元法?|主系表结构|一般现在时|相同数位对齐|乘法分配律|加法交换律|减法互逆|单数\s*be\s*动词|be\s*动词|巧算思路)/i.exec(raw);
    if (methodKw) {
      candidates.push({ style: 'squiggle', text: methodKw[0], idx: methodKw.index, prio: 2 });
    }

    const circleKw = /(?:大数\s*\d+|小数\s*\d+|数字\s*\d+|个位上的?\s*\d+|十位上的?\s*\d+|主语\s*[A-Za-z“"']{1,10}|“[Aa]\s*cat”|“This”|“These”)/.exec(raw);
    if (circleKw) {
      candidates.push({ style: 'circle', text: circleKw[0], idx: circleKw.index, prio: 1 });
    }

    if (candidates.length) {
      candidates.sort((a, b) => {
        const aAvoid = avoid.has(a.style) ? 1 : 0;
        const bAvoid = avoid.has(b.style) ? 1 : 0;
        if (aAvoid !== bAvoid) return aAvoid - bAvoid;
        return b.prio - a.prio;
      });
      const chosen = candidates[0];
      pushSpan(chosen.text, chosen.style, chosen.idx);
      return spans.sort((a, b) => a.start - b.start);
    }

    return spans.sort((a, b) => a.start - b.start);
  }

  function formatAnnotatedChalkText(step, stepIndex = 0, pending = true) {
    const raw = String((typeof step === 'string' ? step : step && step.text) || '');
    if (!raw) return '';

    const tokenRe = /\{\{([a-zA-Z]+):([^}]+)\}\}/g;
    if (tokenRe.test(raw)) {
      tokenRe.lastIndex = 0;
      let out = '';
      let lastIdx = 0;
      let usedTokens = 0;
      let m;
      while ((m = tokenRe.exec(raw)) !== null) {
        if (m.index > lastIdx) {
          out += formatPlainChalkSegment(raw.slice(lastIdx, m.index));
        }
        const styleSet = H.VALID_CHALK_STYLES || VALID_CHALK_STYLES;
        const style = styleSet.has(m[1]) ? m[1] : 'highlight';
        if (usedTokens < 1 && !(typeof step === 'object' && step.skipInlineMarks) && m[2].trim().length <= 16) {
          out += wrapChalkAnnotation(m[2], style, pending);
          usedTokens += 1;
        } else {
          out += formatPlainChalkSegment(m[2]);
        }
        lastIdx = tokenRe.lastIndex;
      }
      if (lastIdx < raw.length) {
        out += formatPlainChalkSegment(raw.slice(lastIdx));
      }
      return out;
    }

    if (typeof step === 'object' && step && step.skipInlineMarks) {
      return formatPlainChalkSegment(raw);
    }

    const spans = scanMultiChalkMarks(raw, typeof step === 'object' ? step : {}, stepIndex);
    if (!spans.length) return formatPlainChalkSegment(raw);

    let out = '';
    let cursor = 0;
    for (const sp of spans) {
      if (sp.start > cursor) {
        out += formatPlainChalkSegment(raw.slice(cursor, sp.start));
      }
      out += wrapChalkAnnotation(sp.text, sp.style, pending);
      cursor = sp.end;
    }
    if (cursor < raw.length) {
      out += formatPlainChalkSegment(raw.slice(cursor));
    }
    return out;
  }

  function triggerChalkAnnotationsInEl(el) {
    if (!el) return;
    const targets = [];
    if (el.matches && el.matches('[data-annot="pending"]')) {
      targets.push(el);
    }
    el.querySelectorAll('[data-annot="pending"]').forEach(node => {
      if (node !== el) targets.push(node);
    });
    targets.forEach((w, idx) => {
      w.setAttribute('data-annot', 'drawn');
      const tid = setTimeout(() => {
        w.classList.add('chalk-drawn');
      }, idx * 140);
      H.state.v1StepTimers.push(tid);
    });
  }

  function setSingleSubtitleSentence(text) {
    const box = H.$('v1-subtitle-box');
    if (!box) return;
    const clean = String(text || '').trim();
    if (!clean) {
      box.textContent = '';
      box.classList.add('is-hidden');
      box.classList.remove('sub-pop');
      return;
    }
    box.classList.remove('is-hidden');
    box.textContent = clean;
    box.classList.remove('sub-pop');
    void box.offsetWidth;
    box.classList.add('sub-pop');
  }

  function splitSpeechToSingleSentences(text) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const primary = clean
      .split(/(?<=[。！？；!?])\s*/)
      .map(s => s.trim())
      .filter(Boolean);

    const result = [];
    for (const seg of primary) {
      if (seg.length <= 48) {
        result.push(seg);
        continue;
      }
      // 长句按逗号/冒号自然断成单句字幕，保持完整表达同时避免生硬剁碎
      const parts = seg.split(/(?<=[，,：:])\s*/).filter(Boolean);
      let buf = '';
      for (const p of parts) {
        if (!buf) {
          buf = p;
        } else if ((buf + p).length <= 44) {
          buf += p;
        } else {
          result.push(buf);
          buf = p;
        }
      }
      if (buf) result.push(buf);
    }
    return result.length ? result : [clean];
  }

  function buildCleanPresetSmallBoardSteps(q) {
    if (!q || !q.handRaiseBoard) return [];
    const hr = q.handRaiseBoard;
    const out = [];
    const bullets = Array.isArray(hr.bullets) ? hr.bullets : [];
    const midIdx = bullets.length >= 2 ? 1 : 0;
    bullets.forEach((b, idx) => {
      const prefix = String(b.text || '');
      const hi = String(b.highlight || '').trim();
      const useMark = idx === midIdx && hi.length <= 14;
      const styleSet = H.VALID_CHALK_STYLES || VALID_CHALK_STYLES;
      const st = styleSet.has(b.markStyle) ? b.markStyle : 'highlight';
      out.push({
        type: 'bullet',
        text: useMark ? `${prefix}{{${st}:${hi}}}` : `${prefix}${hi}`,
        skipInlineMarks: !useMark
      });
    });
    if (hr.promptQuestion) {
      out.push({ type: 'question', text: hr.promptQuestion });
    }
    return out;
  }

  function writeStepsToSmallChalkboard(q, rawSteps, opts = {}) {
    const bulletsEl = H.$('hr-board-bullets');
    if (!bulletsEl) return;
    if (opts.reset) bulletsEl.innerHTML = '';

    const normalized = (Array.isArray(rawSteps) ? rawSteps : [])
      .filter(s => s && s.type !== 'decompose' && s.type !== 'flowDiagram')
      .map(s => Object.assign({}, s));
    const isOpeningBoard = !bulletsEl.querySelector('.chalk-bullet, .chalk-bullet-warn, .chalk-bullet-check');
    const finalSteps = H.enrichChalkSteps(q || {}, normalized, {
      isInitial: isOpeningBoard,
      compact: true,
      existingDom: bulletsEl
    });

    const baseIdx = bulletsEl.querySelectorAll('.chalk-line').length;
    finalSteps.forEach((step, idx) => {
      bulletsEl.insertAdjacentHTML('beforeend', H.renderChalkStepHtml(step, baseIdx + idx, { pendingAnnot: true }));
    });
    triggerChalkAnnotationsInEl(bulletsEl);
    bulletsEl.scrollTop = bulletsEl.scrollHeight;

    const qStep = finalSteps.slice().reverse().find(s => s && s.type === 'question' && s.text);
    const nextPrompt = String(opts.followUpQuestion || (qStep && stripChalkMarkup(qStep.text)) || '').trim();
    if (nextPrompt) {
      H.state.hrCurrentPrompt = nextPrompt;
    }

    const promptEl = H.$('hr-prompt-question');
    if (promptEl) {
      if (qStep || !nextPrompt) {
        promptEl.textContent = '';
        promptEl.style.display = 'none';
      } else {
        promptEl.textContent = nextPrompt;
        promptEl.style.display = 'block';
      }
    }
  }

  async function openSmallChalkboardWithAI({ source = 'handraise', question, userQuery = '', circledRegion = null } = {}) {
    const q = question || H.getActiveQuestion();
    if (!q) return;
    const token = ++H.state.hrSessionToken;
    H.state.hrCurrentPrompt = '';

    const isCircle = source === 'circle_ask';
    H.$('hr-board-title').textContent = isCircle
      ? `圈问伴学小黑板${circledRegion && circledRegion.hintLabel ? ' · ' + circledRegion.hintLabel : ''}`
      : ((q.handRaiseBoard && q.handRaiseBoard.title) || `${q.label || '当前题目'} · 伴学小黑板`);

    const cropThumb = H.$('hr-circle-crop');
    if (cropThumb) {
      if (isCircle && circledRegion && circledRegion.cropDataUrl) {
        cropThumb.src = circledRegion.cropDataUrl;
        cropThumb.classList.add('visible');
      } else {
        cropThumb.classList.remove('visible');
        cropThumb.removeAttribute('src');
      }
    }

    const bulletsEl = H.$('hr-board-bullets');
    if (bulletsEl) bulletsEl.innerHTML = '';

    H.stopCompanionListening();
    H.stopSpeak();

    const seedSteps = isCircle
      ? [{ type: 'kv', label: '圈选提问：', value: userQuery || `请问 ${q.label || '这里'} 怎么理解？` }]
      : [{ type: 'kv', label: '题目：', value: q.label || q.studentAnswer || '当前题目' }];
    writeStepsToSmallChalkboard(q, seedSteps, { reset: true });

    if (bulletsEl) {
      bulletsEl.insertAdjacentHTML('beforeend', `<div class="chalk-line" id="hr-inline-thinking" style="font-size:21px;line-height:34px;color:#cbd5e1;">${isCircle ? 'AI老师正在查看你圈出的部分并在小黑板板书...' : 'AI老师正在伴学小黑板为你板书思路...'}</div>`);
      bulletsEl.scrollTop = bulletsEl.scrollHeight;
    }

    let effectiveRegion = circledRegion || null;
    if (!effectiveRegion && H.state.sample && H.state.sample.pageDataUrl && q.box) {
      try {
        const cropUrl = await window.HomeworkEngine.cropImageRegion(H.state.sample.pageDataUrl, q.box);
        if (cropUrl) {
          effectiveRegion = { isQuestionCrop: true, hintLabel: q.label, cropDataUrl: cropUrl };
        }
      } catch (e) {}
    }

    if (token !== H.state.hrSessionToken || !H.state.handRaiseBoardOpen) return;

    const res = await window.HomeworkEngine.generateHomeworkStepFeedback({
      mode: isCircle ? 'circle_ask' : 'handraise_open',
      sceneType: isCircle ? 'companion_circle' : 'companion_handraise',
      question: q,
      studentReply: userQuery || '',
      circledRegion: effectiveRegion,
      conversationKey: `hw_smallboard_${q.id}`
    });

    if (token !== H.state.hrSessionToken || !H.state.handRaiseBoardOpen) return;
    const thinkingEl = H.$('hr-inline-thinking');
    if (thinkingEl) thinkingEl.remove();

    const stepsToWrite = (res && Array.isArray(res.chalkSteps) && res.chalkSteps.length)
      ? res.chalkSteps
      : buildCleanPresetSmallBoardSteps(q);
    writeStepsToSmallChalkboard(q, stepsToWrite, {
      reset: false,
      followUpQuestion: res && res.followUpQuestion
    });

    const gp = (window.HomeworkEngine && typeof window.HomeworkEngine.getGradeTeachingProfile === 'function')
      ? window.HomeworkEngine.getGradeTeachingProfile()
      : null;
    const speechReply = (res && res.speechReply) || (q.handRaiseBoard && (q.handRaiseBoard.title + '，' + q.handRaiseBoard.promptQuestion)) || '我们顺着小黑板上的步骤一起来看一看。';
    H.speakText(speechReply, {
      rate: (gp && gp.ttsRate) || 1.0,
      rateStr: (gp && gp.ttsRateStr) || '+2%',
      pitchStr: (gp && gp.ttsPitchStr) || '+2Hz',
      mutedDelay: 900,
      onEnd: () => {
        if (token !== H.state.hrSessionToken || !H.state.handRaiseBoardOpen || !H.state.companionActive) return;
        H.startCompanionListening({ mode: 'smallboard' });
      }
    });
  }

  function renderHandRaiseBoard() {
    openSmallChalkboardWithAI({ source: 'handraise', question: H.getActiveQuestion() });
  }


  H.VALID_CHALK_STYLES = VALID_CHALK_STYLES;
  H.stripChalkMarkup = stripChalkMarkup;
  H.renderInlineArrowHtml = renderInlineArrowHtml;
  H.formatPlainChalkSegment = formatPlainChalkSegment;
  H.wrapChalkAnnotation = wrapChalkAnnotation;
  H.buildSquiggleHtml = buildSquiggleHtml;
  H.scanMultiChalkMarks = scanMultiChalkMarks;
  H.formatAnnotatedChalkText = formatAnnotatedChalkText;
  H.triggerChalkAnnotationsInEl = triggerChalkAnnotationsInEl;
  H.setSingleSubtitleSentence = setSingleSubtitleSentence;
  H.splitSpeechToSingleSentences = splitSpeechToSingleSentences;
  H.buildCleanPresetSmallBoardSteps = buildCleanPresetSmallBoardSteps;
  H.writeStepsToSmallChalkboard = writeStepsToSmallChalkboard;
  H.openSmallChalkboardWithAI = openSmallChalkboardWithAI;
  H.renderHandRaiseBoard = renderHandRaiseBoard;
})(window);
