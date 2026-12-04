/**
 * 威学100 拍照翻译模块 — 拍照取词（586/589/585）与 AI 识图五维解析（580/581/579/578）交互引擎
 */
(function (global) {
  'use strict';

  let ctx = null;

  const wordUiState = {
    selectedIdx: -1,
    activeWord: '',
    activeBrief: null
  };

  const visionUiState = {
    activeTab: 'smart', // smart | summary | chart | writing | vocab
    expanded: false,
    activePlainText: '',
    loadingSeq: 0
  };

  const FEATURED_WORDS = new Set([
    'fast-paced', 'videos', 'carelessly', 'sincerely', 'anxious', 'valuable',
    'retention', 'comparison', 'creativity', 'interrupt', 'balanced', 'curious', 'confidence'
  ]);

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(s) {
    return global.TabletCore ? global.TabletCore.escapeHtml(s) : String(s || '');
  }

  function toast(msg, ms) {
    if (typeof global.showToast === 'function') global.showToast(msg, ms || 1700);
  }

  function getActivePage() {
    if (!ctx || !ctx.state.pages.length) return null;
    const idx = Math.max(0, Math.min(ctx.state.pages.length - 1, ctx.state.activePageIdx));
    return ctx.state.pages[idx];
  }

  /* ==================== 视图 4：拍照取词全屏词框与气泡卡 ==================== */

  function closeWordPopover() {
    wordUiState.selectedIdx = -1;
    wordUiState.activeWord = '';
    wordUiState.activeBrief = null;
    const pop = $('pt-word-popover');
    if (pop) pop.classList.remove('open');
    document.querySelectorAll('#pt-word-overlay-layer .pt-word-box.selected').forEach((el) => {
      el.classList.remove('selected');
    });
  }

  function fitWordFrame() {
    const stage = $('pt-word-stage');
    const frame = $('pt-word-frame');
    const img = $('pt-word-img');
    if (!stage || !frame || !img) return { w: 1200, h: 800 };
    const natW = img.naturalWidth || 1600;
    const natH = img.naturalHeight || 1120;
    const maxW = Math.max(200, stage.clientWidth - 160);
    const maxH = Math.max(200, stage.clientHeight - 28);
    const scale = Math.min(maxW / natW, maxH / natH);
    const w = Math.max(1, Math.round(natW * scale));
    const h = Math.max(1, Math.round(natH * scale));
    frame.style.width = `${w}px`;
    frame.style.height = `${h}px`;
    return { w, h };
  }

  function syncPopoverCollectBtn(word) {
    const btn = $('btn-word-pop-collect');
    if (!btn) return;
    if (!global.VocabBookStore || !word) {
      btn.style.display = 'none';
      return;
    }
    btn.style.display = 'inline-flex';
    const saved = global.VocabBookStore.getBooksContainingWord(word).length > 0;
    btn.classList.toggle('collected', saved);
    btn.textContent = saved ? '★ 已收藏' : '☆ 收藏';
  }

  async function openWordPopover(idx, wordItem, boxEl) {
    document.querySelectorAll('#pt-word-overlay-layer .pt-word-box.selected').forEach((el) => {
      el.classList.remove('selected');
    });
    if (boxEl) boxEl.classList.add('selected');

    const pop = $('pt-word-popover');
    const arrow = $('pt-word-pop-arrow');
    const frame = $('pt-word-frame');
    if (!pop || !frame) return;

    const cleanWord = wordItem.cleanWord || wordItem.text;
    wordUiState.selectedIdx = idx;
    wordUiState.activeWord = cleanWord;

    $('pt-word-pop-title').textContent = cleanWord;
    $('pt-word-pop-phonetics').innerHTML = '<span style="color:#94a3b8;font-size:18px;">加载音标中...</span>';
    $('pt-word-pop-defs').textContent = '正在获取释义...';
    syncPopoverCollectBtn(cleanWord);

    // 精确定位气泡（优先置于目标词下方如参考图 585，空间不足自动翻到上方）
    const fw = frame.clientWidth || 1200;
    const fh = frame.clientHeight || 820;
    const popW = 520;
    const estPopH = 264;
    const wordCenterX = (wordItem.box.x + wordItem.box.w / 2) * fw;
    const wordTopY = wordItem.box.y * fh;
    const wordBottomY = (wordItem.box.y + wordItem.box.h) * fh;

    const spaceBelow = fh - wordBottomY;
    const placeBelow = spaceBelow >= estPopH + 16 || wordTopY < estPopH + 16;

    let leftPx = wordCenterX - popW / 2;
    leftPx = Math.max(12, Math.min(fw - popW - 12, leftPx));

    pop.classList.remove('pos-above', 'pos-below');
    pop.classList.add(placeBelow ? 'pos-below' : 'pos-above');
    pop.style.left = `${Math.round(leftPx)}px`;

    if (placeBelow) {
      pop.style.bottom = 'auto';
      pop.style.top = `${Math.round(wordBottomY + 14)}px`;
    } else {
      pop.style.top = 'auto';
      pop.style.bottom = `${Math.round(fh - wordTopY + 14)}px`;
    }

    if (arrow) {
      const arrowLeft = Math.max(28, Math.min(popW - 28, wordCenterX - leftPx));
      arrow.style.left = `${Math.round(arrowLeft)}px`;
      arrow.style.marginLeft = '-8px';
    }

    pop.classList.add('open');

    const brief = await global.PhotoTranslateApi.lookupWordBrief(cleanWord, wordItem);
    if (wordUiState.activeWord !== cleanWord) return;
    wordUiState.activeBrief = brief;

    const uk = (brief && brief.ukPhonetic) || wordItem.uk || '';
    const us = (brief && brief.usPhonetic) || wordItem.us || '';
    const speakerSvg = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>`;

    const ipaHtml = [];
    if (uk || !us) {
      ipaHtml.push(`
        <button type="button" class="pt-popover-ipa-btn" data-pop-speak="uk">
          <span class="pt-popover-ipa-speaker">${speakerSvg}</span>
          <span>英 ${escapeHtml(uk || '发音')}</span>
        </button>`);
    }
    if (us || !uk) {
      ipaHtml.push(`
        <button type="button" class="pt-popover-ipa-btn" data-pop-speak="us">
          <span class="pt-popover-ipa-speaker">${speakerSvg}</span>
          <span>美 ${escapeHtml(us || '发音')}</span>
        </button>`);
    }
    $('pt-word-pop-phonetics').innerHTML = ipaHtml.join('');
    $('pt-word-pop-phonetics').querySelectorAll('[data-pop-speak]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        global.PhotoTranslateApi.speak(cleanWord, btn.dataset.popSpeak === 'us' ? 'us' : 'uk');
      });
    });

    const defsHtml = brief && Array.isArray(brief.definitions) && brief.definitions.length
      ? brief.definitions.map((d) => `<div>${escapeHtml(d.pos ? d.pos + ' ' : '')}${escapeHtml(d.meaning || '')}</div>`).join('')
      : escapeHtml((brief && brief.brief) || '点击下方查看详细释义');
    $('pt-word-pop-defs').innerHTML = defsHtml;
  }

  async function renderWordResultPage() {
    const page = getActivePage();
    if (!page) return;
    closeWordPopover();

    // 多页指示器
    const nav = $('pt-word-page-nav');
    const ind = $('pt-word-page-indicator');
    const total = ctx.state.pages.length;
    if (nav) nav.style.display = total > 1 ? 'flex' : 'none';
    if (ind) ind.textContent = `${ctx.state.activePageIdx + 1} / ${total}`;
    if ($('btn-word-prev-page')) $('btn-word-prev-page').disabled = ctx.state.activePageIdx <= 0;
    if ($('btn-word-next-page')) $('btn-word-next-page').disabled = ctx.state.activePageIdx >= total - 1;

    const img = $('pt-word-img');
    await new Promise((resolve) => {
      if (!img) return resolve();
      if (img.src === page.dataUrl && img.complete && img.naturalWidth > 0) return resolve();
      img.onload = resolve;
      img.onerror = resolve;
      img.src = page.dataUrl;
    });

    fitWordFrame();
    const layer = $('pt-word-overlay-layer');
    if (!layer) return;
    layer.innerHTML = '';

    const words = (page.analysis && page.analysis.words) || [];
    if (!words.length) {
      toast('当前图片未检测到英文词汇框，可点击右上角切到「译文覆盖」或「AI识图」', 2400);
      return;
    }

    words.forEach((w, idx) => {
      if (!w || !w.box) return;
      const boxEl = document.createElement('div');
      const key = String(w.cleanWord || w.text || '').toLowerCase();
      boxEl.className = 'pt-word-box' + (FEATURED_WORDS.has(key) ? ' featured' : '');
      boxEl.dataset.wordIdx = String(idx);
      boxEl.style.left = `${(w.box.x * 100).toFixed(3)}%`;
      boxEl.style.top = `${(w.box.y * 100).toFixed(3)}%`;
      boxEl.style.width = `${(w.box.w * 100).toFixed(3)}%`;
      boxEl.style.height = `${(w.box.h * 100).toFixed(3)}%`;
      boxEl.title = w.cleanWord || w.text;
      boxEl.addEventListener('click', (e) => {
        e.stopPropagation();
        openWordPopover(idx, w, boxEl);
      });
      layer.appendChild(boxEl);
    });
  }

  /* ==================== 视图 5：拍照识图多维度 AI 解析页（580 / 581 / 579 / 578） ==================== */

  function syncVisionHeaderUi() {
    const header = $('pt-vision-header');
    if (header) header.classList.toggle('expanded', visionUiState.expanded);
  }

  function syncVisionTabsUi() {
    document.querySelectorAll('#pt-vision-tabs [data-vision-tab]').forEach((tabBtn) => {
      const active = tabBtn.dataset.visionTab === visionUiState.activeTab;
      tabBtn.classList.toggle('active', active);
      tabBtn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function buildOfflineVisionFallback(page, tab) {
    const orig = (page && page.analysis && page.analysis.fullOriginal) || '';
    const trans = (page && page.analysis && page.analysis.fullTranslated) || '';
    const blocks = (page && page.analysis && page.analysis.blocks) || [];
    const words = (page && page.analysis && page.analysis.words) || [];
    const title = (blocks[0] && blocks[0].original) || (page && page.title) || '当前照片';

    if (tab === 'summary') {
      return {
        tab: 'summary',
        resultTitle: `图中识别到与《${title}》相关的学习文本材料。`,
        summary: trans ? trans.slice(0, 180) : (orig ? orig.slice(0, 180) : '已载入当前照片，启动本地 AI 服务后即可生成完整多模态文本总结。'),
        keyPoints: blocks.slice(0, 3).map((b, i) => ({
          label: `段落要点 ${i + 1}`,
          content: b.translated || b.original
        }))
      };
    }
    if (tab === 'chart') {
      return {
        tab: 'chart',
        resultTitle: `图中包含 ${Math.max(1, blocks.length)} 个文本/图文区块。`,
        bullets: blocks.length
          ? blocks.map((b) => b.translated || b.original)
          : ['暂未检测到结构化图表数据，启动本地 AI 服务后可对任意图表、试卷或教材页面执行深度多模态图表解读。']
      };
    }
    if (tab === 'writing') {
      return {
        tab: 'writing',
        resultTitle: `围绕《${title}》提炼的写作指导建议：`,
        theme: `${title}`,
        outline: [
          '开头引入：概括图片呈现的核心场景或话题背景。',
          '主体展开：结合图中关键信息分层次论述观点并举例说明。',
          '结尾升华：联系自身学习或生活实际，给出积极总结。'
        ],
        sampleEn: orig ? orig.slice(0, 320) : 'Start the local AI service to generate a tailored English writing sample from this photo.',
        sampleZh: trans ? trans.slice(0, 220) : '启动本地 AI 服务后，可根据这张实拍图片生成定制双语看图范文与高分亮点表达。',
        highlights: []
      };
    }
    if (tab === 'vocab') {
      const seen = new Set();
      const picked = [];
      for (const w of words) {
        const clean = String((w && w.cleanWord) || '').trim();
        if (!clean || clean.length < 4) continue;
        const low = clean.toLowerCase();
        if (seen.has(low)) continue;
        seen.add(low);
        const localBrief = global.DictLocalDB ? global.DictLocalDB.getLocalBrief(low) : null;
        picked.push({
          word: clean,
          uk: (localBrief && localBrief.ukPhonetic) || w.uk || '',
          us: (localBrief && localBrief.usPhonetic) || w.us || '',
          pos: (localBrief && localBrief.definitions && localBrief.definitions[0] && localBrief.definitions[0].pos) || '',
          meaning: (localBrief && localBrief.brief) || w.brief || '点击详情查看权威释义',
          example: '',
          exampleZh: ''
        });
        if (picked.length >= 8) break;
      }
      return {
        tab: 'vocab',
        resultTitle: picked.length ? `已从照片中提取 ${picked.length} 个重点英语学习词汇：` : '暂未提取到英文核心词汇。',
        words: picked
      };
    }
    return {
      tab: 'smart',
      resultTitle: `图中内容识别为《${title}》。`,
      info: trans || orig || '已载入当前照片。启动本地 AI 服务（双击「双击启动平板首页.bat」）即可实时执行任意图片的多模态智能识图、文本总结、图表解读与看图写作。'
    };
  }

  function renderVisionTabPayload(tab, data) {
    const body = $('pt-vision-body');
    if (!body || !data) return;

    body.classList.toggle('full-width', tab === 'vocab' || tab === 'writing');
    const plainLines = [];

    if (tab === 'smart') {
      const rTitle = data.resultTitle || '已完成智能识图解析。';
      const info = data.info || '';
      plainLines.push(`识别结果：${rTitle}`, `信息：${info}`);
      body.innerHTML = `
        <div class="pt-vision-row"><strong>识别结果：</strong>${escapeHtml(rTitle)}</div>
        <div class="pt-vision-row"><strong>信息：</strong>${escapeHtml(info)}</div>
      `;
    } else if (tab === 'summary') {
      const rTitle = data.resultTitle || '已完成文本总结。';
      const summary = data.summary || '';
      const kps = Array.isArray(data.keyPoints) ? data.keyPoints : [];
      plainLines.push(`识别结果：${rTitle}`, `信息总结：${summary}`);
      kps.forEach((kp) => plainLines.push(`${kp.label || ''}：${kp.content || ''}`));

      body.innerHTML = `
        <div class="pt-vision-row"><strong>识别结果：</strong>${escapeHtml(rTitle)}</div>
        <div class="pt-vision-row">
          <strong>信息：</strong>
          <ul class="pt-vision-list">
            <li><strong>信息总结：</strong>${escapeHtml(summary)}</li>
            ${kps.length ? `
              <li>
                <strong>要点提取：</strong>
                <ul class="pt-vision-sublist">
                  ${kps.map((kp) => `<li><strong>${escapeHtml(kp.label || '要点')}：</strong>${escapeHtml(kp.content || '')}</li>`).join('')}
                </ul>
              </li>` : ''}
          </ul>
        </div>
      `;
    } else if (tab === 'chart') {
      const rTitle = data.resultTitle || '已完成图表与版面结构解读。';
      const bullets = Array.isArray(data.bullets) ? data.bullets : [];
      plainLines.push(`识别结果：${rTitle}`, ...bullets);

      body.innerHTML = `
        <div class="pt-vision-row"><strong>识别结果：</strong>${escapeHtml(rTitle)}</div>
        <div class="pt-vision-row">
          <strong>信息：</strong>
          <ul class="pt-vision-list">
            ${bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
          </ul>
        </div>
      `;
    } else if (tab === 'writing') {
      const rTitle = data.resultTitle || '看图写作指导：';
      const theme = data.theme || '';
      const outline = Array.isArray(data.outline) ? data.outline : [];
      const sampleEn = data.sampleEn || '';
      const sampleZh = data.sampleZh || '';
      const highlights = Array.isArray(data.highlights) ? data.highlights : [];
      plainLines.push(theme, sampleEn, sampleZh);

      body.innerHTML = `
        <div class="pt-vision-row" style="padding-right:180px;"><strong>写作方向：</strong>${escapeHtml(rTitle)}</div>
        ${theme ? `<div class="pt-writing-theme-box">推荐题目：${escapeHtml(theme)}</div>` : ''}
        ${outline.length ? `
          <div class="pt-vision-row">
            <strong>写作提纲：</strong>
            <ul class="pt-vision-list">
              ${outline.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}
            </ul>
          </div>` : ''}
        ${sampleEn ? `
          <div class="pt-writing-sample-box">
            <div class="pt-writing-sample-en">${escapeHtml(sampleEn)}</div>
            ${sampleZh ? `<div class="pt-writing-sample-zh">${escapeHtml(sampleZh)}</div>` : ''}
          </div>` : ''}
        ${highlights.length ? `
          <div class="pt-writing-highlights">
            ${highlights.map((h) => `<span class="pt-writing-hl-chip"><b>${escapeHtml(h.en)}</b>${escapeHtml(h.zh)}</span>`).join('')}
          </div>` : ''}
      `;
    } else if (tab === 'vocab') {
      const rTitle = data.resultTitle || '拍照学单词核心词表：';
      const list = Array.isArray(data.words) ? data.words : [];
      plainLines.push(rTitle, ...list.map((w) => `${w.word} ${w.pos || ''} ${w.meaning || ''}`));

      body.innerHTML = `
        <div class="pt-vision-row" style="padding-right:180px;"><strong>识别结果：</strong>${escapeHtml(rTitle)}</div>
        ${list.length ? `
          <div class="pt-vision-vocab-grid">
            ${list.map((w, idx) => {
              const collected = global.VocabBookStore && global.VocabBookStore.getBooksContainingWord(w.word).length > 0;
              return `
                <div class="pt-vocab-card" data-vv-idx="${idx}">
                  <div class="pt-vocab-head">
                    <span class="pt-vocab-word">${escapeHtml(w.word)}</span>
                    <div class="pt-vocab-actions">
                      <button type="button" class="pt-vocab-mini-btn ${collected ? 'collected' : ''}" data-vv-collect="${idx}">${collected ? '★ 已收藏' : '☆ 加入单词本'}</button>
                      <button type="button" class="pt-vocab-mini-btn" data-vv-detail="${escapeHtml(w.word)}">详情 ›</button>
                    </div>
                  </div>
                  <div class="pt-vocab-ipa-row">
                    <button type="button" class="pt-vocab-ipa-btn" data-vv-speak="${escapeHtml(w.word)}" data-vv-accent="uk">🔊 英 ${escapeHtml(w.uk || '发音')}</button>
                    <button type="button" class="pt-vocab-ipa-btn" data-vv-speak="${escapeHtml(w.word)}" data-vv-accent="us">🔊 美 ${escapeHtml(w.us || '发音')}</button>
                  </div>
                  <div class="pt-vocab-meaning">${escapeHtml((w.pos ? w.pos + ' ' : '') + (w.meaning || ''))}</div>
                  ${w.example ? `<div class="pt-vocab-example">${escapeHtml(w.example)}${w.exampleZh ? `<br>${escapeHtml(w.exampleZh)}` : ''}</div>` : ''}
                </div>`;
            }).join('')}
          </div>` : '<div style="color:#64748b;padding:24px 0;">暂未从该图片中提取到英语词汇</div>'}
      `;

      body.querySelectorAll('[data-vv-speak]').forEach((btn) => {
        btn.addEventListener('click', () => {
          global.PhotoTranslateApi.speak(btn.dataset.vvSpeak, btn.dataset.vvAccent === 'uk' ? 'uk' : 'us');
        });
      });

      body.querySelectorAll('[data-vv-detail]').forEach((btn) => {
        btn.addEventListener('click', () => {
          ctx.jumpToWordDetail(btn.dataset.vvDetail);
        });
      });

      body.querySelectorAll('[data-vv-collect]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = list[Number(btn.dataset.vvCollect)];
          if (!item || !global.VocabCollectModal) return;
          global.VocabCollectModal.open({
            word: item.word,
            ukPhonetic: item.uk || '',
            usPhonetic: item.us || '',
            definitions: [{ pos: item.pos || '', meaning: item.meaning || '' }]
          }, {
            onChange: () => {
              const saved = global.VocabBookStore && global.VocabBookStore.getBooksContainingWord(item.word).length > 0;
              btn.classList.toggle('collected', saved);
              btn.textContent = saved ? '★ 已收藏' : '☆ 加入单词本';
            }
          });
        });
      });
    }

    visionUiState.activePlainText = plainLines.filter(Boolean).join('\n');
  }

  async function loadVisionTab(tab) {
    const page = getActivePage();
    if (!page) return;
    visionUiState.activeTab = tab || 'smart';
    syncVisionTabsUi();

    if (!page.visionCache) page.visionCache = {};
    if (page.visionCache[visionUiState.activeTab]) {
      renderVisionTabPayload(visionUiState.activeTab, page.visionCache[visionUiState.activeTab]);
      return;
    }

    const seq = ++visionUiState.loadingSeq;
    const tabNames = {
      smart: '智能识图',
      summary: '文本总结',
      chart: '图表解读',
      writing: '看图写作',
      vocab: '拍照学单词'
    };
    const body = $('pt-vision-body');
    if (body) {
      body.classList.add('full-width');
      body.innerHTML = `
        <div class="pt-vision-loading">
          <div class="pt-vision-spinner"></div>
          <span>AI 正在执行「${tabNames[visionUiState.activeTab] || '智能识图'}」多模态分析...</span>
        </div>`;
    }

    const res = await global.PhotoTranslateApi.analyzeVision(page.dataUrl, visionUiState.activeTab);
    if (seq !== visionUiState.loadingSeq) return;

    if (res && res.ok) {
      page.visionCache[visionUiState.activeTab] = res;
      renderVisionTabPayload(visionUiState.activeTab, res);
    } else {
      const fb = buildOfflineVisionFallback(page, visionUiState.activeTab);
      page.visionCache[visionUiState.activeTab] = fb;
      renderVisionTabPayload(visionUiState.activeTab, fb);
      if (res && res.offline) {
        toast('本地 AI 识图服务未连接，已基于当前识别内容展示本地解析', 2400);
      }
    }
  }

  function renderVisionResultPage(opts = {}) {
    const page = getActivePage();
    if (!page) return;
    const img = $('pt-vision-img');
    if (img) img.src = page.dataUrl || '';

    visionUiState.expanded = Boolean(opts.expanded);
    syncVisionHeaderUi();
    loadVisionTab(opts.tab || visionUiState.activeTab || 'smart');
  }

  /* ==================== 事件绑定 ==================== */

  function init(appCtx) {
    ctx = appCtx;

    // 拍照取词页事件
    $('btn-word-back').addEventListener('click', () => {
      global.PhotoTranslateApi.stopSpeak();
      closeWordPopover();
      ctx.returnFromResult();
    });

    $('btn-word-close').addEventListener('click', () => {
      global.PhotoTranslateApi.stopSpeak();
      closeWordPopover();
      ctx.returnFromResult();
    });

    $('btn-word-dir-toggle').addEventListener('click', () => ctx.swapLanguages(false));
    $('btn-word-to-translate').addEventListener('click', () => ctx.switchResultMode('translate'));
    $('btn-word-to-vision').addEventListener('click', () => ctx.switchResultMode('vision'));

    $('btn-word-prev-page').addEventListener('click', () => {
      if (ctx.state.activePageIdx > 0) ctx.switchActivePage(ctx.state.activePageIdx - 1, 'word-result');
    });
    $('btn-word-next-page').addEventListener('click', () => {
      if (ctx.state.activePageIdx < ctx.state.pages.length - 1) ctx.switchActivePage(ctx.state.activePageIdx + 1, 'word-result');
    });

    $('pt-word-stage').addEventListener('click', closeWordPopover);
    $('pt-word-popover').addEventListener('click', (e) => e.stopPropagation());
    $('btn-word-pop-close').addEventListener('click', closeWordPopover);

    $('btn-word-pop-detail').addEventListener('click', () => {
      if (wordUiState.activeWord) ctx.jumpToWordDetail(wordUiState.activeWord);
    });

    $('btn-word-pop-collect').addEventListener('click', () => {
      if (!wordUiState.activeWord || !global.VocabCollectModal) return;
      const b = wordUiState.activeBrief || {};
      global.VocabCollectModal.open({
        word: wordUiState.activeWord,
        ukPhonetic: b.ukPhonetic || '',
        usPhonetic: b.usPhonetic || '',
        definitions: Array.isArray(b.definitions) ? b.definitions : [{ pos: '', meaning: b.brief || '' }]
      }, {
        onChange: () => syncPopoverCollectBtn(wordUiState.activeWord)
      });
    });

    // AI 识图页事件
    $('btn-vision-back').addEventListener('click', () => {
      global.PhotoTranslateApi.stopSpeak();
      ctx.returnFromResult();
    });

    $('btn-vision-to-translate').addEventListener('click', () => ctx.switchResultMode('translate'));
    $('btn-vision-to-word').addEventListener('click', () => ctx.switchResultMode('word'));

    const toggleExpand = () => {
      visionUiState.expanded = !visionUiState.expanded;
      syncVisionHeaderUi();
    };
    $('btn-vision-thumb-toggle').addEventListener('click', toggleExpand);
    $('btn-vision-drag-handle').addEventListener('click', toggleExpand);

    // 支持拖拽手柄上下滑动展开/收起（参考图 580 ↔ 581）
    const dragHandle = $('btn-vision-drag-handle');
    if (dragHandle) {
      let startY = 0;
      let dragged = false;
      dragHandle.addEventListener('pointerdown', (e) => {
        startY = e.clientY;
        dragged = false;
        const onMove = (ev) => {
          const dy = ev.clientY - startY;
          if (Math.abs(dy) > 26 && !dragged) {
            dragged = true;
            visionUiState.expanded = dy > 0;
            syncVisionHeaderUi();
          }
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    }

    document.querySelectorAll('#pt-vision-tabs [data-vision-tab]').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        global.PhotoTranslateApi.stopSpeak();
        loadVisionTab(tabBtn.dataset.visionTab);
      });
    });

    $('btn-vision-speak').addEventListener('click', () => {
      if (!visionUiState.activePlainText) return;
      const accent = visionUiState.activeTab === 'writing' ? 'us' : 'zh';
      global.PhotoTranslateApi.speak(visionUiState.activePlainText.slice(0, 600), accent);
      toast('正在朗读当前解析内容', 1400);
    });

    $('btn-vision-copy').addEventListener('click', () => {
      global.PhotoTranslateApi.copyText(visionUiState.activePlainText, '已复制当前识图结果');
    });
  }

  global.PTWordVisionUi = {
    init,
    renderWordResultPage,
    renderVisionResultPage,
    closeWordPopover,
    getActiveVisionTab: () => visionUiState.activeTab
  };
})(window);
