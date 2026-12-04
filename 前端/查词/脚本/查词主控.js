/**
 * 威学100 查词模块 — 主控制器：视图路由、查词详情、文本翻译、语音输入与历史管理 (前端/查词/脚本/查词主控.js)
 */
(function (global) {
  'use strict';

  const appState = {
    currentView: 'home',       // home | word | translate | camera | photo-result
    wordReturnView: 'home',    // 从单词详情返回时回到 home / translate / photo-result
    vocabReturnUrl: '',        // 从独立「前端/单词本」模块跳转查看详情时的回跳地址
    sourceLang: 'en',          // en | zh
    targetLang: 'zh',          // zh | en
    currentWordData: null,
    currentMnemonicState: { items: [], activeId: '', activeItem: null },
    activeExampleTag: '全部',
    examplesExpanded: false,
    phrasesExpanded: false,
    currentTransData: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return global.TabletCore ? global.TabletCore.escapeHtml(str) : String(str || '');
  }

  function toast(msg, ms) {
    if (typeof global.showToast === 'function') global.showToast(msg, ms || 1700);
  }

  function showView(viewName) {
    appState.currentView = viewName;
    const vp = $('viewport-container');
    if (vp) {
      vp.scrollTop = 0;
      vp.scrollLeft = 0;
    }
    document.querySelectorAll('.dict-view').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });
    if (viewName !== 'home') {
      stopInlineVoice({ commit: false });
    }
    if (viewName !== 'camera' && global.DictPhotoUi) {
      global.DictPhotoUi.stopWebcam();
    }
  }

  function syncDirectionLabels() {
    const isEnToZh = appState.sourceLang === 'en';

    const ts = $('trans-src-label');
    const tt = $('trans-tgt-label');
    if (ts) ts.textContent = isEnToZh ? '英文' : '中文';
    if (tt) tt.textContent = isEnToZh ? '中文' : '英文';

    const sc = $('trans-source-card-lang');
    const tc = $('trans-target-card-lang');
    if (sc) sc.textContent = isEnToZh ? '原文（英文）' : '原文（中文）';
    if (tc) tc.textContent = isEnToZh ? '译文（中文）' : '译文（英文）';
  }

  function swapDirection() {
    const tmp = appState.sourceLang;
    appState.sourceLang = appState.targetLang;
    appState.targetLang = tmp;
    syncDirectionLabels();
  }

  /* ==================== 首页输入联想 ==================== */

  const suggestTimers = Object.create(null);
  const suggestSeq = Object.create(null);

  function hideSuggestions() {
    ['home-suggestions', 'word-suggestions'].forEach((id) => {
      clearTimeout(suggestTimers[id]);
      suggestSeq[id] = (suggestSeq[id] || 0) + 1;
      const box = $(id);
      if (box) {
        box.classList.remove('open');
        box.innerHTML = '';
      }
    });
  }

  function collectSuggestions(rawInput, limit = 10) {
    const q = String(rawInput || '').trim();
    if (!q || q.length > 24 || q.includes('\n') || !global.DictLocalDB) return [];
    const dbItems = global.DictLocalDB.searchSuggestions(q, limit) || [];
    const seen = new Set(dbItems.map((it) => String(it.word || '').toLowerCase()));
    const qLower = q.toLowerCase();
    const extraHist = [];
    if (global.DictService && typeof global.DictService.loadHistory === 'function') {
      global.DictService.loadHistory().forEach((h) => {
        const hw = String((h && h.query) || '').trim();
        const key = hw.toLowerCase();
        if (!hw || seen.has(key)) return;
        if (key.startsWith(qLower) || (qLower.length >= 2 && key.includes(qLower))) {
          seen.add(key);
          extraHist.push({ word: hw, brief: h.brief || '', badge: h.badge || '英中' });
        }
      });
    }
    return dbItems.concat(extraHist).slice(0, limit);
  }

  function drawSuggestionItems(box, items, returnView) {
    if (!box) return;
    if (!items.length) {
      box.classList.remove('open');
      box.innerHTML = '';
      return;
    }

    box.innerHTML = items
      .map(
        (it) => `
      <div class="suggestion-row" data-sug-word="${escapeHtml(it.word)}">
        <span class="suggestion-word">${escapeHtml(it.word)}</span>
        <span class="suggestion-brief">${escapeHtml(it.brief || '')}</span>
      </div>`
      )
      .join('');
    box.classList.add('open');

    box.querySelectorAll('.suggestion-row').forEach((row) => {
      row.addEventListener('click', () => {
        const w = row.dataset.sugWord;
        hideSuggestions();
        if (w) performQuery(w, returnView ? { returnView } : {});
      });
    });
  }

  function renderSuggestionsInto(boxId, rawInput, returnView) {
    const box = $(boxId);
    if (!box) return;
    clearTimeout(suggestTimers[boxId]);
    const seq = (suggestSeq[boxId] = (suggestSeq[boxId] || 0) + 1);

    const localItems = collectSuggestions(rawInput, 10);
    drawSuggestionItems(box, localItems, returnView);

    const q = String(rawInput || '').trim();
    if (!q || q.length < 2 || q.length > 36 || q.includes('\n')) return;
    if (!global.DictService || typeof global.DictService.suggestOnline !== 'function') return;

    suggestTimers[boxId] = setTimeout(async () => {
      const remoteItems = await global.DictService.suggestOnline(q, 8);
      if (suggestSeq[boxId] !== seq || !remoteItems.length) return;

      const qLower = q.toLowerCase();
      const prefixList = [];
      const otherList = [];
      const seen = new Set();
      const pushMerged = (it) => {
        const w = String((it && it.word) || '').trim();
        const key = w.toLowerCase();
        if (!w || seen.has(key)) return;
        seen.add(key);
        const item = { word: w, brief: it.brief || '' };
        if (key.startsWith(qLower)) prefixList.push(item);
        else otherList.push(item);
      };

      localItems.forEach(pushMerged);
      remoteItems.forEach(pushMerged);
      drawSuggestionItems(box, prefixList.concat(otherList).slice(0, 10), returnView);
    }, 150);
  }

  function renderSuggestions(rawInput) {
    renderSuggestionsInto('home-suggestions', rawInput, 'home');
  }

  /* ==================== 核心查词 & 翻译调度 ==================== */

  async function performQuery(rawQuery, opts = {}) {
    const query = String(rawQuery || '').trim();
    if (!query) {
      toast('请输入要查询的单词或翻译的句子', 1600);
      return;
    }

    hideSuggestions();
    global.DictService.stopSpeak();

    const hasCjk = /[\u4e00-\u9fff]/.test(query);
    const isSingleWord = global.DictService.isEnglishWordQuery(query) && opts.forceMode !== 'translate';

    if (hasCjk) {
      appState.sourceLang = 'zh';
      appState.targetLang = 'en';
    } else if (/[A-Za-z]/.test(query)) {
      appState.sourceLang = 'en';
      appState.targetLang = 'zh';
    }
    syncDirectionLabels();

    if (isSingleWord) {
      if (opts.returnView) appState.wordReturnView = opts.returnView;
      const inp = $('word-search-input');
      if (inp) inp.value = query;
      const btnCollect = $('btn-word-collect');
      if (btnCollect) btnCollect.style.display = 'none';
      showView('word');
      $('word-detail-container').innerHTML = `
        <div class="dict-loading-bar">
          <div class="dict-spinner"></div>
          <span>正在查询 “${escapeHtml(query)}” 的词典详解...</span>
        </div>`;

      const res = await global.DictService.lookup(query, { mode: 'word', sourceLang: 'en', targetLang: 'zh' });
      if (res && res.ok && res.word) {
        appState.currentWordData = res;
        appState.currentMnemonicState = global.DictMnemonicStore
          ? await global.DictMnemonicStore.getWordState(res)
          : { items: [], activeId: '', activeItem: null };
        appState.activeExampleTag = '全部';
        appState.examplesExpanded = false;
        appState.phrasesExpanded = false;
        renderWordDetail(res);
        const firstDef = res.definitions && res.definitions[0];
        global.DictService.addHistoryItem({
          query: res.word,
          badge: '英中',
          kind: 'word',
          brief: firstDef ? `${firstDef.pos} ${firstDef.meaning}` : (res.summary || '')
        });
      } else {
        $('word-detail-container').innerHTML = `
          <div class="dict-loading-bar" style="flex-direction:column;gap:14px;">
            <span style="color:#475569;">${escapeHtml((res && res.error) || '暂未查询到该单词')}</span>
          </div>`;
      }
      return;
    }

    // 句子或中文翻译模式
    const srcInp = $('trans-source-input');
    if (srcInp) srcInp.value = query;
    showView('translate');
    $('trans-target-output').innerHTML = `
      <div class="dict-loading-bar" style="padding:32px 0;justify-content:flex-start;">
        <div class="dict-spinner"></div>
        <span>正在精准翻译中...</span>
      </div>`;
    $('trans-words-section').style.display = 'none';

    const res = await global.DictService.lookup(query, {
      mode: 'translate',
      sourceLang: appState.sourceLang,
      targetLang: appState.targetLang
    });

    if (res && res.ok && res.translatedText) {
      appState.currentTransData = res;
      if (res.sourceLang) appState.sourceLang = res.sourceLang;
      if (res.targetLang) appState.targetLang = res.targetLang;
      syncDirectionLabels();
      renderTranslationResult(res);

      global.DictService.addHistoryItem({
        query: query,
        badge: appState.sourceLang === 'zh' ? '中英' : '英中',
        kind: 'translation',
        brief: res.translatedText
      });
    } else {
      $('trans-target-output').innerHTML = `<span style="color:#64748b;font-size:23px;">${escapeHtml((res && res.error) || '翻译失败，请稍后重试')}</span>`;
    }
  }

  /* ==================== 渲染单词详情页（图4风格） ==================== */

  function renderMnemonicContent(item) {
    if (!item) {
      return '<div class="mnemonic-empty-box">当前词条暂无记忆法</div>';
    }
    if (item.type === 'image') {
      return `
        <div class="mnemonic-image-wrap">
          <img class="mnemonic-media-img" src="${escapeHtml(item.mediaUrl)}" alt="${escapeHtml(item.title)}" data-zoom-src="${escapeHtml(item.mediaUrl)}" title="点击查看大图" />
        </div>`;
    }
    if (item.type === 'audio') {
      return `
        <div class="mnemonic-audio-card">
          <div class="mnemonic-audio-meta">
            <span class="mnemonic-audio-badge">音频</span>
            <span>${escapeHtml(item.fileName || item.title)}</span>
          </div>
          <audio class="mnemonic-audio-player" controls preload="auto" src="${escapeHtml(item.mediaUrl)}"></audio>
        </div>`;
    }
    if (item.type === 'video') {
      return `
        <div class="mnemonic-video-wrap">
          <video class="mnemonic-video-player" controls playsinline preload="auto" src="${escapeHtml(item.mediaUrl)}"></video>
        </div>`;
    }
    return `<div class="mnemonic-text-card">${escapeHtml(item.text || '')}</div>`;
  }

  function buildMnemonicInnerHtml() {
    const mState = appState.currentMnemonicState || { items: [], activeId: '', activeItem: null };
    const items = Array.isArray(mState.items) ? mState.items : [];
    const chipsHtml = items.length
      ? `<div class="mnemonic-chips-row">
          ${items.map((it) => `
            <button type="button" class="mnemonic-chip ${it.id === mState.activeId ? 'active' : ''}" data-mnemonic-select="${escapeHtml(it.id)}">
              <span>${escapeHtml(it.title)}</span>
              ${it.isCustom ? `<span class="mnemonic-chip-del" data-mnemonic-delete="${escapeHtml(it.id)}" title="删除此记忆法">✕</span>` : ''}
            </button>`).join('')}
        </div>`
      : '';

    return `
      <h3 class="word-section-title"><span>记忆法</span></h3>
      ${chipsHtml}
      <div class="mnemonic-stage">${renderMnemonicContent(mState.activeItem)}</div>
    `;
  }

  function bindMnemonicSectionEvents(data) {
    const section = $('word-mnemonic-section');
    if (!section || !data) return;
    const wordKey = data.lemma || data.word;

    section.querySelectorAll('[data-mnemonic-select]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.mnemonicSelect;
        if (!id || !appState.currentMnemonicState) return;
        const found = (appState.currentMnemonicState.items || []).find((it) => it.id === id);
        if (!found) return;
        if (global.DictMnemonicStore) global.DictMnemonicStore.setSelectedId(wordKey, id);
        appState.currentMnemonicState.activeId = id;
        appState.currentMnemonicState.activeItem = found;
        section.innerHTML = buildMnemonicInnerHtml();
        bindMnemonicSectionEvents(data);
      });
    });

    section.querySelectorAll('[data-mnemonic-delete]').forEach((delBtn) => {
      delBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = delBtn.dataset.mnemonicDelete;
        if (!id || !global.DictMnemonicStore) return;
        await global.DictMnemonicStore.removeCustomMnemonic(wordKey, id);
        appState.currentMnemonicState = await global.DictMnemonicStore.getWordState(data);
        section.innerHTML = buildMnemonicInnerHtml();
        bindMnemonicSectionEvents(data);
        toast('已删除该记忆法', 1300);
      });
    });

    section.querySelectorAll('[data-zoom-src]').forEach((imgEl) => {
      imgEl.addEventListener('click', () => {
        if (global.DictMnemonicModal) global.DictMnemonicModal.openLightbox(imgEl.dataset.zoomSrc);
      });
    });
  }

  async function reloadCurrentWordMnemonic() {
    if (!appState.currentWordData || !global.DictMnemonicStore) return;
    appState.currentMnemonicState = await global.DictMnemonicStore.getWordState(appState.currentWordData);
    const section = $('word-mnemonic-section');
    if (section) {
      section.innerHTML = buildMnemonicInnerHtml();
      bindMnemonicSectionEvents(appState.currentWordData);
    }
  }

  function highlightKeywordInSentence(sentence, word) {
    const safeSentence = escapeHtml(sentence || '');
    const clean = String(word || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!clean) return safeSentence;
    const reg = new RegExp(`\\b(${clean}[a-z]*)\\b`, 'gi');
    return safeSentence.replace(reg, '<span class="kw-hl">$1</span>');
  }

  function renderWordDetail(data) {
    const container = $('word-detail-container');
    if (!container || !data) return;

    const speakerSvg = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z" fill="currentColor"></path><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>`;
    const chevronDownSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`;
    const chevronUpSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>`;

    const defs = Array.isArray(data.definitions) ? data.definitions : [];
    const examTags = Array.isArray(data.examTags) ? data.examTags : [];
    const forms = Array.isArray(data.forms) ? data.forms : [];
    const examples = Array.isArray(data.examples) ? data.examples : [];
    const phrases = Array.isArray(data.phrases) ? data.phrases : [];
    const synonyms = Array.isArray(data.synonyms) ? data.synonyms : [];
    const enDefs = Array.isArray(data.enDefinitions) ? data.enDefinitions : [];

    // 收集例句筛选标签
    const exampleTags = ['全部'];
    examples.forEach((ex) => {
      if (ex && ex.tag && !exampleTags.includes(ex.tag)) exampleTags.push(ex.tag);
    });
    const filteredExamples = appState.activeExampleTag === '全部'
      ? examples
      : examples.filter((ex) => ex && ex.tag === appState.activeExampleTag);
    const visibleExamples = appState.examplesExpanded ? filteredExamples : filteredExamples.slice(0, 3);
    const visiblePhrases = appState.phrasesExpanded ? phrases : phrases.slice(0, 3);

    const htmlParts = [];

    // 1. 单词大标题 + 英/美音标发音胶囊抬头（绝无明星语音）
    htmlParts.push(`
      <div class="word-hero-header">
        <h1 class="word-hero-title">${escapeHtml(data.word || '')}</h1>
        <div class="word-phonetics-row">
          <button type="button" class="phonetic-pill" id="btn-play-uk" data-accent="uk">
            <span class="phonetic-label">英</span>
            <span class="phonetic-ipa">${escapeHtml(data.ukPhonetic || '发音')}</span>
            <span class="phonetic-speaker">${speakerSvg}</span>
          </button>
          <button type="button" class="phonetic-pill" id="btn-play-us" data-accent="us">
            <span class="phonetic-label">美</span>
            <span class="phonetic-ipa">${escapeHtml(data.usPhonetic || '发音')}</span>
            <span class="phonetic-speaker">${speakerSvg}</span>
          </button>
        </div>
      </div>
    `);

    // 2. 简明（双栏词性释义 + 彩色词汇标签 + 词形）
    htmlParts.push(`
      <div class="word-section concise-section">
        <h3 class="word-section-title"><span>简明</span></h3>
        <div class="def-list">
          ${defs.map((d) => `
            <div class="def-row">
              <span class="def-pos">${escapeHtml(d.pos || '')}</span>
              <span class="def-meaning">${escapeHtml(d.meaning || '')}</span>
            </div>`).join('')}
        </div>
        ${examTags.length ? `
          <div class="word-vocab-tags">
            ${examTags.map((t, idx) => `<span class="word-vocab-tag vocab-c${idx % 4}">${escapeHtml(t)}</span>`).join('')}
          </div>` : ''}
        ${forms.length ? `
          <div class="word-forms-row">
            <span class="word-forms-label">词形</span>
            <div class="word-forms-values">
              ${forms.map((f) => `<span>${escapeHtml(f.label)}：<button type="button" class="word-form-link" data-jump-word="${escapeHtml(f.word)}">${escapeHtml(f.word)}</button></span>`).join('')}
            </div>
          </div>` : ''}
      </div>
    `);

    // 3.5 记忆法（支持文字 / 图片 / 音频 / 视频四类独立展示、用户切换显示与自主上传）
    htmlParts.push(`
      <div class="word-section mnemonic-section" id="word-mnemonic-section">
        ${buildMnemonicInnerHtml()}
      </div>
    `);

    // 4. 真题例句（红色胶囊选中态 + 红色纯喇叭图标 + 真题来源 + 查看更多）
    if (examples.length) {
      const defaultExamSrc = examTags.length ? `${examTags[examTags.length - 1]}真题例句` : '英语真题例句';
      htmlParts.push(`
        <div class="word-section">
          <h3 class="word-section-title"><span>真题例句</span></h3>
          ${exampleTags.length > 1 ? `
            <div class="example-filter-row">
              ${exampleTags.map((t) => `<button type="button" class="example-filter-chip ${t === appState.activeExampleTag ? 'active' : ''}" data-ex-tag="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join('')}
            </div>` : ''}
          <div class="example-list">
            ${visibleExamples.map((ex, i) => `
              <div class="example-item">
                <button type="button" class="example-play-btn" data-ex-speak="${i}" title="朗读例句">${speakerSvg}</button>
                <div class="example-texts">
                  <div class="example-en">${highlightKeywordInSentence(ex.en, data.lemma || data.word)}</div>
                  ${ex.zh ? `<div class="example-zh">${escapeHtml(ex.zh)}</div>` : ''}
                  <div class="example-source">${escapeHtml(ex.source || defaultExamSrc)}</div>
                </div>
              </div>`).join('')}
          </div>
          ${filteredExamples.length > 3 ? `
            <div class="word-more-wrap">
              <button type="button" class="word-more-btn" id="btn-toggle-examples">
                <span>${appState.examplesExpanded ? '收起例句' : '查看更多'}</span>
                ${appState.examplesExpanded ? chevronUpSvg : chevronDownSvg}
              </button>
            </div>` : ''}
        </div>
      `);
    }

    // 5. 英英释义（参考图1顺序：紧接双语例句）
    if (enDefs.length) {
      const firstPos = enDefs[0] && enDefs[0].pos ? enDefs[0].pos : '';
      htmlParts.push(`
        <div class="word-section">
          <h3 class="word-section-title"><span>英英释义</span></h3>
          ${firstPos ? `<div class="en-def-group-pos">${escapeHtml(firstPos)}</div>` : ''}
          ${enDefs.map((ed, idx) => `
            <div class="en-def-item">
              <span class="en-def-num">${idx + 1}</span>
              <span>${ed.pos && ed.pos !== firstPos ? `<em style="color:#6b7280;margin-right:8px;">${escapeHtml(ed.pos)}</em>` : ''}${escapeHtml(ed.def || '')}</span>
            </div>`).join('')}
        </div>
      `);
    }

    // 6. 同近义词（参考图1：词性左对齐 + 蓝字斜杠分隔）
    if (synonyms.length) {
      htmlParts.push(`
        <div class="word-section">
          <h3 class="word-section-title"><span>同近义词</span></h3>
          <div class="synonym-list">
            ${synonyms.map((s) => {
              const wordsHtml = (s.words || [])
                .map((sw) => `<button type="button" class="synonym-link" data-jump-word="${escapeHtml(sw)}">${escapeHtml(sw)}</button>`)
                .join('<span class="synonym-sep">/</span>');
              return `
                <div class="synonym-row">
                  <span class="def-pos">${escapeHtml(s.pos || '')}</span>
                  <div>
                    <div class="synonym-meaning">${escapeHtml(s.meaning || '')}</div>
                    <div class="synonym-links">${wordsHtml}</div>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>
      `);
    }

    // 7. 词组短语（参考图1：竖排数字编号列表 + 蓝色短语）
    if (phrases.length) {
      htmlParts.push(`
        <div class="word-section">
          <h3 class="word-section-title"><span>词组短语</span></h3>
          <div class="phrase-list">
            ${visiblePhrases.map((p, idx) => `
              <div class="phrase-item" data-phrase-query="${escapeHtml(p.en)}">
                <span class="phrase-num">${idx + 1}</span>
                <div>
                  <div class="phrase-en">${escapeHtml(p.en)}</div>
                  <div class="phrase-zh">${escapeHtml(p.zh)}</div>
                </div>
              </div>`).join('')}
          </div>
          ${phrases.length > 3 ? `
            <div class="word-more-wrap">
              <button type="button" class="word-more-btn" id="btn-toggle-phrases">
                <span>${appState.phrasesExpanded ? '收起短语' : '查看更多'}</span>
                ${appState.phrasesExpanded ? chevronUpSvg : chevronDownSvg}
              </button>
            </div>` : ''}
        </div>
      `);
    }

    // 8. 词源（参考图1：白底编号 + 珊瑚红词头）
    if (data.etymology) {
      htmlParts.push(`
        <div class="word-section">
          <h3 class="word-section-title"><span>词源</span></h3>
          <div class="etymology-row">
            <span class="etymology-num">1</span>
            <div class="etymology-body">
              <div class="etymology-word">${escapeHtml(data.word)}</div>
              <div class="etymology-text">${escapeHtml(data.etymology)}</div>
            </div>
          </div>
        </div>
      `);
    }

    htmlParts.push('<div class="word-bottom-end">我是有底线的</div>');
    container.innerHTML = htmlParts.join('');

    // 绑定记忆法切换与图片预览事件
    bindMnemonicSectionEvents(data);

    // 绑定发音与展开/跳转事件
    const btnToggleEx = $('btn-toggle-examples');
    if (btnToggleEx) {
      btnToggleEx.addEventListener('click', () => {
        appState.examplesExpanded = !appState.examplesExpanded;
        renderWordDetail(data);
      });
    }

    const btnTogglePh = $('btn-toggle-phrases');
    if (btnTogglePh) {
      btnTogglePh.addEventListener('click', () => {
        appState.phrasesExpanded = !appState.phrasesExpanded;
        renderWordDetail(data);
      });
    }

    const bindPlayBtn = (btnId, accent) => {
      const btn = $(btnId);
      if (!btn) return;
      btn.addEventListener('click', () => {
        document.querySelectorAll('.phonetic-pill.playing').forEach((p) => p.classList.remove('playing'));
        const audioUrl = accent === 'uk' ? data.audioUk : data.audioUs;
        if (audioUrl && global.VocabBookStore && typeof global.VocabBookStore.playWordAudio === 'function') {
          global.VocabBookStore.playWordAudio(audioUrl, data.word, accent, {
            onStart: () => btn.classList.add('playing'),
            onEnd: () => btn.classList.remove('playing')
          });
        } else {
          global.DictService.speak(data.word, accent, {
            onStart: () => btn.classList.add('playing'),
            onEnd: () => btn.classList.remove('playing')
          });
        }
      });
    };
    bindPlayBtn('btn-play-uk', 'uk');
    bindPlayBtn('btn-play-us', 'us');
    syncWordCollectButton();

    container.querySelectorAll('[data-ex-tag]').forEach((chip) => {
      chip.addEventListener('click', () => {
        appState.activeExampleTag = chip.dataset.exTag || '全部';
        appState.examplesExpanded = false;
        renderWordDetail(data);
      });
    });

    container.querySelectorAll('[data-ex-speak]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.exSpeak);
        const ex = visibleExamples[idx];
        if (ex && ex.en) global.DictService.speak(ex.en, 'us');
      });
    });

    container.querySelectorAll('[data-jump-word]').forEach((el) => {
      el.addEventListener('click', () => {
        const w = el.dataset.jumpWord;
        if (w) performQuery(w);
      });
    });

    container.querySelectorAll('[data-phrase-query]').forEach((el) => {
      el.addEventListener('click', () => {
        const phrase = el.dataset.phraseQuery;
        if (phrase) global.DictService.speak(phrase, 'us');
      });
    });

    const scroller = $('word-scroll-body');
    if (scroller) scroller.scrollTop = 0;
  }

  /* ==================== 渲染文本翻译结果页 ==================== */

  function renderClickableEnglishText(text) {
    const escaped = escapeHtml(text || '');
    return escaped.replace(/\b([A-Za-z][A-Za-z'-]{1,28})\b/g, '<span class="trans-clickable-word" data-click-en="$1">$1</span>');
  }

  function renderTranslationResult(data) {
    const out = $('trans-target-output');
    if (!out) return;

    const targetIsEn = data.targetLang === 'en' || (!/[\u4e00-\u9fff]/.test(data.translatedText) && /[A-Za-z]/.test(data.translatedText));
    out.innerHTML = targetIsEn ? renderClickableEnglishText(data.translatedText) : escapeHtml(data.translatedText);

    out.querySelectorAll('[data-click-en]').forEach((sp) => {
      sp.addEventListener('click', () => {
        const w = sp.dataset.clickEn;
        if (w) performQuery(w, { returnView: 'translate' });
      });
    });

    // 相关英文词汇 / 候选英文词列表
    const candidates = Array.isArray(data.candidates) && data.candidates.length ? data.candidates : [];
    const keywords = Array.isArray(data.keywords) && data.keywords.length ? data.keywords : [];
    const items = candidates.length ? candidates : keywords;
    const sec = $('trans-words-section');
    const grid = $('trans-words-grid');
    const titleEl = $('trans-words-title');

    if (items.length && sec && grid) {
      sec.style.display = 'block';
      if (titleEl) {
        titleEl.textContent = candidates.length ? '对应英文单词（点击查看详细释义）' : '句子重点词汇（点击查看详细释义）';
      }
      grid.innerHTML = items
        .map(
          (it) => `
        <div class="trans-word-item" data-cand-word="${escapeHtml(it.word)}">
          <div class="trans-word-main">
            <div class="trans-word-head">
              <span class="trans-word-text">${escapeHtml(it.word)}</span>
              <span class="trans-word-ipa">${escapeHtml(it.ukPhonetic || it.phonetic || it.usPhonetic || '')}</span>
            </div>
            <div class="trans-word-def">${escapeHtml((it.pos ? it.pos + ' ' : '') + (it.meaning || ''))}</div>
          </div>
          <button type="button" class="trans-tool-pill" data-cand-speak="${escapeHtml(it.word)}" title="发音">🔊</button>
        </div>`
        )
        .join('');

      grid.querySelectorAll('[data-cand-word]').forEach((card) => {
        card.addEventListener('click', () => {
          const w = card.dataset.candWord;
          if (w) performQuery(w, { returnView: 'translate' });
        });
      });

      grid.querySelectorAll('[data-cand-speak]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          global.DictService.speak(btn.dataset.candSpeak, 'us');
        });
      });
    } else if (sec) {
      sec.style.display = 'none';
    }
  }

  /* ==================== 单词详情页右下角「收藏」状态同步 ==================== */

  const STAR_OUTLINE_SVG = `
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
    </svg>`;

  const STAR_FILLED_SVG = `
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
    </svg>`;

  function syncWordCollectButton() {
    const btn = $('btn-word-collect');
    const label = $('word-collect-topbar-label');
    const starIcon = $('word-collect-star-icon');
    if (!btn) return;
    const data = appState.currentWordData;
    if (!data || !data.word || !global.VocabBookStore) {
      btn.style.display = 'none';
      return;
    }
    btn.style.display = 'inline-flex';
    const savedBooks = global.VocabBookStore.getBooksContainingWord(data.word);
    const collected = savedBooks.length > 0;
    btn.classList.toggle('collected', collected);
    if (starIcon) {
      starIcon.innerHTML = collected ? STAR_FILLED_SVG : STAR_OUTLINE_SVG;
    }
    if (label) {
      label.textContent = collected ? '已收藏' : '收藏';
    }
  }

  /* ==================== 外部入口（拍照取词 / 单词本词表跳转） ==================== */

  function openWordFromPhoto(word) {
    performQuery(word, { returnView: 'photo-result' });
  }

  async function openWordFromVocab(wordItem, returnView) {
    const wordStr = String((wordItem && wordItem.word) || '').trim();
    if (!wordStr) return;

    const wordId = Number((wordItem && (wordItem.wordId || wordItem.word_id)) || 0);
    if (!wordId || !global.VocabBookStore || typeof global.VocabBookStore.fetchWordDetail !== 'function') {
      performQuery(wordStr, { returnView: returnView || 'vocab-book' });
      return;
    }

    hideSuggestions();
    global.VocabBookStore.stopAudio();
    appState.wordReturnView = returnView || 'vocab-book';
    const inp = $('word-search-input');
    if (inp) inp.value = wordStr;
    const btnCollect = $('btn-word-collect');
    if (btnCollect) btnCollect.style.display = 'none';
    showView('word');
    $('word-detail-container').innerHTML = `
      <div class="dict-loading-bar">
        <div class="dict-spinner"></div>
        <span>正在加载 “${escapeHtml(wordStr)}” 的词典详解...</span>
      </div>`;

    let res = await global.VocabBookStore.fetchWordDetail({ id: wordId, wordId });
    if (!res || !res.ok || !res.word) {
      res = await global.DictService.lookup(wordStr, { mode: 'word', sourceLang: 'en', targetLang: 'zh' });
    }

    if (res && res.ok && res.word) {
      // 保留列表带入的音频与基础释义兜底
      if (!res.audioUk && wordItem.audioUk) res.audioUk = wordItem.audioUk;
      if (!res.audioUs && wordItem.audioUs) res.audioUs = wordItem.audioUs;
      if ((!res.definitions || !res.definitions.length) && Array.isArray(wordItem.definitions)) {
        res.definitions = wordItem.definitions;
      }
      appState.currentWordData = res;
      appState.currentMnemonicState = global.DictMnemonicStore
        ? await global.DictMnemonicStore.getWordState(res)
        : { items: [], activeId: '', activeItem: null };
      appState.activeExampleTag = '全部';
      appState.examplesExpanded = false;
      appState.phrasesExpanded = false;
      renderWordDetail(res);
      const firstDef = res.definitions && res.definitions[0];
      global.DictService.addHistoryItem({
        query: res.word,
        badge: '英中',
        kind: 'word',
        brief: firstDef ? `${firstDef.pos} ${firstDef.meaning}` : (res.summary || '')
      });
    } else {
      $('word-detail-container').innerHTML = `
        <div class="dict-loading-bar" style="flex-direction:column;gap:14px;">
          <span style="color:#475569;">${escapeHtml((res && res.error) || '暂未查询到该单词')}</span>
        </div>`;
    }
  }

  /* ==================== 首页直说语音输入（结果直接填入输入框） ==================== */

  let inlineVoiceRecorder = null;
  let inlineVoiceMode = 'idle'; // idle | starting | listening | recognizing
  let inlineVoiceBaseText = '';

  function joinSpokenText(base, spoken) {
    const a = String(base || '').trim();
    const b = String(spoken || '').trim();
    if (!a) return b;
    if (!b) return a;
    const needSpace = /[A-Za-z0-9]$/.test(a) && /^[A-Za-z0-9]/.test(b);
    return needSpace ? `${a} ${b}` : `${a}${b}`;
  }

  function resetInlineVoiceUi() {
    inlineVoiceMode = 'idle';
    inlineVoiceRecorder = null;
    const btnVoice = $('btn-home-voice');
    if (btnVoice) {
      btnVoice.classList.remove('recording', 'recognizing');
      btnVoice.title = '点击直接说话输入';
    }
  }

  function stopInlineVoice(opts = {}) {
    const rec = inlineVoiceRecorder;
    const shouldCommit = Boolean(opts.commit);
    if (rec && rec.isActive()) {
      if (!shouldCommit) {
        resetInlineVoiceUi();
        rec.stop({ commit: false });
      } else {
        inlineVoiceMode = 'recognizing';
        rec.stop({ commit: true });
      }
      return;
    }
    resetInlineVoiceUi();
  }

  /* ==================== 初始化绑定 ==================== */

  function init() {
    if (global.TabletCore) global.TabletCore.updateScale();
    if (global.DictVoiceModal) global.DictVoiceModal.init();
    if (global.DictHistoryModal) {
      global.DictHistoryModal.init({
        onSelect: (query) => performQuery(query, { returnView: 'home' })
      });
    }
    if (global.DictMnemonicModal) {
      global.DictMnemonicModal.init({
        onSaved: () => reloadCurrentWordMnemonic()
      });
    }
    if (global.DictPhotoUi) global.DictPhotoUi.init();
    if (global.VocabNameModal) global.VocabNameModal.init();
    if (global.VocabCollectModal) global.VocabCollectModal.init();

    syncDirectionLabels();

    // 1. 首页返回平板桌面 & 右上角查词历史弹窗
    $('btn-home-back').addEventListener('click', () => {
      stopInlineVoice({ commit: false });
      global.DictService.stopSpeak();
      global.navigateToPage('../首页/index.html');
    });

    $('btn-home-history').addEventListener('click', () => {
      stopInlineVoice({ commit: false });
      if (global.DictHistoryModal) global.DictHistoryModal.open();
    });

    // 2. 首页输入框交互与联想
    const homeInput = $('home-query-input');
    const homeClear = $('btn-home-clear');
    const autoResizeHomeInput = () => {
      if (!homeInput) return;
      homeInput.style.height = 'auto';
      const nextH = Math.max(56, Math.min(180, homeInput.scrollHeight || 56));
      homeInput.style.height = `${nextH}px`;
    };
    const syncHomeClear = () => {
      if (homeClear) homeClear.classList.toggle('visible', Boolean(homeInput.value.trim()));
      autoResizeHomeInput();
    };

    homeInput.addEventListener('input', () => {
      if (inlineVoiceMode !== 'idle') stopInlineVoice({ commit: false });
      syncHomeClear();
      renderSuggestions(homeInput.value);
    });

    homeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (inlineVoiceMode !== 'idle') stopInlineVoice({ commit: false });
        performQuery(homeInput.value, { returnView: 'home' });
      } else if (e.key === 'Escape') {
        hideSuggestions();
      }
    });

    homeClear.addEventListener('click', () => {
      if (inlineVoiceMode !== 'idle') stopInlineVoice({ commit: false });
      homeInput.value = '';
      syncHomeClear();
      hideSuggestions();
      homeInput.focus();
    });

    const homeCard = homeInput.closest('.home-search-card');
    if (homeCard) {
      homeCard.addEventListener('click', (e) => {
        if (!e.target.closest('button') && e.target !== homeInput) {
          homeInput.focus();
        }
      });
    }

    // 点击空白关闭联想下拉
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.home-search-wrap') && !e.target.closest('.detail-search-wrap')) {
        hideSuggestions();
      }
    });

    // 4. 首页麦克风直说（语音内容直接写入输入框）与拍照入口
    const toggleHomeInlineVoice = async () => {
      if (inlineVoiceMode === 'starting' || inlineVoiceMode === 'recognizing') return;
      if (inlineVoiceMode === 'listening' && inlineVoiceRecorder && inlineVoiceRecorder.isActive()) {
        stopInlineVoice({ commit: true });
        return;
      }

      if (!global.AiBridge || typeof global.AiBridge.createRecorder !== 'function') {
        toast('当前环境不支持语音收音，请直接输入文字', 2000);
        return;
      }

      global.DictService.stopSpeak();
      hideSuggestions();

      const btnVoice = $('btn-home-voice');
      inlineVoiceBaseText = homeInput.value.trim();
      inlineVoiceMode = 'starting';

      if (btnVoice) {
        btnVoice.classList.remove('recognizing');
        btnVoice.classList.add('recording');
        btnVoice.title = '正在聆听，再次点击结束';
      }

      const rec = global.AiBridge.createRecorder({
        lang: appState.sourceLang === 'zh' ? 'zh-CN' : 'en-US',
        silenceMs: 1650,
        maxDurationMs: 20000,
        onStateChange: (st) => {
          if (inlineVoiceRecorder !== rec) return;
          if (st === 'listening') {
            inlineVoiceMode = 'listening';
          } else if (st === 'recognizing') {
            inlineVoiceMode = 'recognizing';
            if (btnVoice) {
              btnVoice.classList.remove('recording');
              btnVoice.classList.add('recognizing');
            }
          } else if (st === 'idle') {
            resetInlineVoiceUi();
          }
        },
        onVolume: () => {},
        onInterim: (txt) => {
          if (inlineVoiceRecorder !== rec || !txt) return;
          homeInput.value = joinSpokenText(inlineVoiceBaseText, txt);
          syncHomeClear();
          homeInput.scrollTop = homeInput.scrollHeight;
        },
        onResult: (text) => {
          if (inlineVoiceRecorder !== rec) return;
          const cleaned = String(text || '').trim().replace(/[。！？.!?]+$/, '').trim();
          resetInlineVoiceUi();
          if (cleaned) {
            homeInput.value = joinSpokenText(inlineVoiceBaseText, cleaned);
            syncHomeClear();
            renderSuggestions(homeInput.value);
            homeInput.focus();
            const len = homeInput.value.length;
            try { homeInput.setSelectionRange(len, len); } catch (e) {}
          }
        },
        onError: (_code, msg) => {
          if (inlineVoiceRecorder !== rec) return;
          homeInput.value = inlineVoiceBaseText;
          syncHomeClear();
          resetInlineVoiceUi();
          toast(msg || '未识别到清晰语音，请再试一次', 2000);
        }
      });

      inlineVoiceRecorder = rec;
      const ok = await rec.start();
      if (!ok && inlineVoiceRecorder === rec) {
        resetInlineVoiceUi();
      }
    };

    $('btn-home-voice').addEventListener('click', toggleHomeInlineVoice);
    $('btn-home-camera').addEventListener('click', () => {
      stopInlineVoice({ commit: false });
      global.DictPhotoUi.openCamera({ targetMode: 'word', appendMode: false });
    });

    // 4.5 首页快捷功能图标入口（拍照翻译跳转 前端/拍照翻译/index.html；单词本跳转 前端/单词本/index.html）
    document.querySelectorAll('#view-home [data-home-feature]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const feature = btn.dataset.homeFeature;
        if (feature === 'photo-translate') {
          stopInlineVoice({ commit: false });
          global.DictService.stopSpeak();
          global.navigateToPage('../拍照翻译/index.html');
          return;
        }
        if (feature === 'vocab-book') {
          stopInlineVoice({ commit: false });
          global.DictService.stopSpeak();
          global.navigateToPage('../单词本/index.html');
          return;
        }
        const label = btn.dataset.featureLabel || btn.textContent.trim();
        toast(`「${label}」功能即将上线，敬请期待`, 1600);
      });
    });

    // 5. 单词详情页交互
    $('btn-word-back').addEventListener('click', () => {
      if (global.VocabBookStore) global.VocabBookStore.stopAudio();
      else global.DictService.stopSpeak();
      if (appState.vocabReturnUrl) {
        const backUrl = appState.vocabReturnUrl;
        appState.vocabReturnUrl = '';
        global.navigateToPage(backUrl);
        return;
      }
      const target = appState.wordReturnView || 'home';
      appState.wordReturnView = 'home';
      showView(target);
    });

    const btnWordCollect = $('btn-word-collect');
    if (btnWordCollect) {
      btnWordCollect.addEventListener('click', () => {
        if (!appState.currentWordData || !global.VocabCollectModal) return;
        global.VocabCollectModal.open(appState.currentWordData, {
          onChange: () => {
            syncWordCollectButton();
          }
        });
      });
    }

    const wordInput = $('word-search-input');
    wordInput.addEventListener('input', () => {
      renderSuggestionsInto('word-suggestions', wordInput.value);
    });

    wordInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        performQuery(wordInput.value);
      } else if (e.key === 'Escape') {
        hideSuggestions();
      }
    });

    $('btn-word-input-clear').addEventListener('click', () => {
      wordInput.value = '';
      hideSuggestions();
      wordInput.focus();
    });

    // 6. 文本翻译页交互
    $('btn-trans-back').addEventListener('click', () => {
      global.DictService.stopSpeak();
      showView('home');
    });

    $('btn-trans-lang-swap').addEventListener('click', () => {
      swapDirection();
      const srcEl = $('trans-source-input');
      if (appState.currentTransData && appState.currentTransData.translatedText) {
        srcEl.value = appState.currentTransData.translatedText;
        performQuery(srcEl.value, { forceMode: 'translate' });
      }
    });

    $('btn-trans-run').addEventListener('click', () => {
      performQuery($('trans-source-input').value, { forceMode: 'translate' });
    });

    $('trans-source-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || !e.shiftKey)) {
        e.preventDefault();
        performQuery($('trans-source-input').value, { forceMode: 'translate' });
      }
    });

    $('btn-trans-clear').addEventListener('click', () => {
      $('trans-source-input').value = '';
      $('trans-target-output').textContent = '';
      $('trans-words-section').style.display = 'none';
      $('trans-source-input').focus();
    });

    $('btn-trans-voice').addEventListener('click', () => {
      global.DictVoiceModal.open({
        lang: appState.sourceLang === 'zh' ? 'zh-CN' : 'en-US',
        onResult: (txt) => {
          $('trans-source-input').value = txt;
          performQuery(txt, { forceMode: 'translate' });
        }
      });
    });

    $('btn-trans-camera').addEventListener('click', () => {
      global.DictPhotoUi.openCamera({ targetMode: 'translate', appendMode: false });
    });

    $('btn-trans-speak-src').addEventListener('click', () => {
      const txt = $('trans-source-input').value.trim();
      if (txt) global.DictService.speak(txt, appState.sourceLang === 'zh' ? 'zh' : 'us');
    });

    $('btn-trans-speak-tgt').addEventListener('click', () => {
      const txt = appState.currentTransData && appState.currentTransData.translatedText;
      if (txt) global.DictService.speak(txt, appState.targetLang === 'zh' ? 'zh' : 'us');
    });

    $('btn-trans-copy').addEventListener('click', () => {
      const txt = appState.currentTransData && appState.currentTransData.translatedText;
      if (!txt) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => toast('译文已复制到剪贴板', 1500));
      }
    });

    // 7. 支持从独立单词本模块通过 URL 参数直达单词详情并精准回跳
    try {
      const params = new URLSearchParams(global.location.search || '');
      const queryWord = String(params.get('word') || '').trim();
      const wordId = Number(params.get('wordId') || 0);
      const from = params.get('from') || '';
      const bookId = params.get('bookId') || '';
      const bookReturn = params.get('bookReturn') || 'vocab-all';
      if (queryWord) {
        if (from === 'vocab') {
          const backQs = new URLSearchParams();
          if (bookId) {
            backQs.set('view', 'vocab-book');
            backQs.set('bookId', bookId);
            backQs.set('bookReturn', bookReturn);
          }
          appState.vocabReturnUrl = `../单词本/index.html${backQs.toString() ? `?${backQs.toString()}` : ''}`;
        } else if (from === 'photo-translate') {
          appState.vocabReturnUrl = '../拍照翻译/index.html?restore=1';
        }
        if (wordId > 0) {
          openWordFromVocab({ word: queryWord, wordId }, 'home');
        } else {
          performQuery(queryWord, { returnView: 'home' });
        }
      }
    } catch (e) {}
  }

  global.DictApp = {
    showView,
    performQuery,
    openWordFromPhoto,
    openWordFromVocab
  };

  window.addEventListener('DOMContentLoaded', init);
})(window);
