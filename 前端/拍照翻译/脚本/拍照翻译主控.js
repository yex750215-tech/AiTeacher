/**
 * 威学100 拍照翻译模块 — 主状态机与视图路由控制器 (前端/拍照翻译/脚本/拍照翻译主控.js)
 */
(function (global) {
  'use strict';

  const state = {
    currentView: 'camera',      // camera | loading | translate-result | word-result | vision-result | history
    cameraMode: 'translate',    // translate | vision | word | quick（无文件扫描）
    activeResultMode: 'translate',
    sourceMode: 'sample',       // sample | webcam | upload
    activeSampleId: 'sample_slow_living',
    sourceLang: 'en',
    targetLang: 'zh',
    camRotation: 0,
    batchMode: false,
    appendMode: false,
    webcamStream: null,
    lastUploadedTitle: '',
    quickUploadedPage: null,

    pendingBatchPages: [],
    pages: [],
    activePageIdx: 0,
    sessionId: '',
    resultReturnView: 'camera', // camera | history
    subReturnView: '',          // 从翻译结果跳到取词/识图时记录返回 translate-result
    loadingToken: 0,
    langModalRole: 'source'     // source | target
  };

  function $(id) {
    return document.getElementById(id);
  }

  function toast(msg, ms) {
    if (typeof global.showToast === 'function') global.showToast(msg, ms || 1700);
  }

  function showView(viewName) {
    state.currentView = viewName;
    const vp = $('viewport-container');
    if (vp) {
      vp.scrollTop = 0;
      vp.scrollLeft = 0;
    }
    document.querySelectorAll('.pt-view').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });
    if (viewName !== 'camera' && global.PTCameraUi) {
      global.PTCameraUi.stopWebcam();
    }
    if (viewName !== 'translate-result' && global.PTTranslateUi) {
      global.PTTranslateUi.closeExtractDrawer();
    }
    if (viewName !== 'word-result' && global.PTWordVisionUi) {
      global.PTWordVisionUi.closeWordPopover();
    }
  }

  /* ==================== 语言选择弹窗与语言互换 ==================== */

  function openLanguageModal(role) {
    state.langModalRole = role === 'target' ? 'target' : 'source';
    const isSrc = state.langModalRole === 'source';
    const titleEl = $('pt-lang-modal-title');
    const hintEl = $('pt-lang-modal-hint');
    const grid = $('pt-lang-options-grid');
    if (!grid) return;

    if (titleEl) titleEl.textContent = isSrc ? '选择源语言' : '选择目标语言';
    if (hintEl) hintEl.textContent = isSrc ? '选择照片中的原文语言' : '选择需要翻译成的目标语言';

    const list = isSrc ? global.PhotoTranslateApi.LANGUAGES : global.PhotoTranslateApi.TARGET_LANGUAGES;
    const activeCode = isSrc ? state.sourceLang : state.targetLang;

    grid.innerHTML = list
      .map((l) => `
        <button type="button" class="pt-lang-opt-btn ${l.code === activeCode ? 'active' : ''}" data-pick-lang="${l.code}">
          ${l.label}
        </button>`)
      .join('');

    grid.querySelectorAll('[data-pick-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = btn.dataset.pickLang;
        if (!picked) return;
        if (isSrc) {
          if (picked === state.targetLang && picked !== 'auto') {
            state.targetLang = state.sourceLang === 'auto' ? (picked === 'zh' ? 'en' : 'zh') : state.sourceLang;
          }
          state.sourceLang = picked;
        } else {
          if (picked === state.sourceLang) {
            state.sourceLang = state.targetLang;
          }
          state.targetLang = picked;
        }
        closeLanguageModal();
        global.PTCameraUi.syncLangLabels();
        if (state.currentView === 'translate-result') {
          global.PTTranslateUi.retranslateCurrentPage();
        } else {
          toast(`已切换：${global.PhotoTranslateApi.getLangLabel(state.sourceLang)} → ${global.PhotoTranslateApi.getLangLabel(state.targetLang)}`, 1400);
        }
      });
    });

    const modal = $('pt-lang-modal');
    if (modal) modal.classList.add('open');
  }

  function closeLanguageModal() {
    const modal = $('pt-lang-modal');
    if (modal) modal.classList.remove('open');
  }

  function swapLanguages(triggerRetranslate) {
    if (state.sourceLang === 'auto') {
      state.sourceLang = state.targetLang === 'zh' ? 'zh' : 'en';
      state.targetLang = state.sourceLang === 'zh' ? 'en' : 'zh';
    } else {
      const tmp = state.sourceLang;
      state.sourceLang = state.targetLang;
      state.targetLang = tmp;
    }
    global.PTCameraUi.syncLangLabels();
    if (triggerRetranslate && state.currentView === 'translate-result') {
      global.PTTranslateUi.retranslateCurrentPage();
    } else {
      toast(`已切换方向：${global.PhotoTranslateApi.getLangLabel(state.sourceLang)} → ${global.PhotoTranslateApi.getLangLabel(state.targetLang)}`, 1400);
    }
  }

  /* ==================== 核心识别调度与历史保存 ==================== */

  async function ensurePageAnalyzed(page) {
    if (!page || page.analyzed) return true;
    if (page.analyzing) return false;
    page.analyzing = true;

    const res = await global.PhotoTranslateApi.analyzePhoto(page.dataUrl, {
      sourceLang: state.sourceLang,
      targetLang: state.targetLang
    });

    if (res && res.ok) {
      const analysisObj = {
        detectedLang: res.detectedLang || state.sourceLang,
        sourceLang: state.sourceLang,
        targetLang: state.targetLang,
        blocks: Array.isArray(res.blocks) ? res.blocks : [],
        lines: Array.isArray(res.lines) ? res.lines : [],
        words: Array.isArray(res.words) ? res.words : [],
        fullOriginal: res.fullOriginal || '',
        fullTranslated: res.fullTranslated || ''
      };

      if (!page.isSample && global.DictPhotoPixelSnap && analysisObj.words.length > 0) {
        try {
          await global.DictPhotoPixelSnap.refineAnalysisWithImagePixels(page.dataUrl, analysisObj);
        } catch (e) {}
      }

      page.analyzing = false;
      page.analyzed = true;
      page.error = '';
      page.analysis = analysisObj;
      return true;
    }

    page.analyzing = false;
    page.error = (res && res.error) || '识别失败';
    page.analysis = {
      detectedLang: state.sourceLang,
      sourceLang: state.sourceLang,
      targetLang: state.targetLang,
      blocks: [],
      lines: [],
      words: [],
      fullOriginal: '',
      fullTranslated: ''
    };
    if (res && res.offline) {
      toast('本地 AI 视觉服务未启动，请双击「双击启动平板首页.bat」开启实拍识别，或体验内置样张', 3000);
    } else {
      toast(page.error, 2400);
    }
    return false;
  }

  async function saveCurrentSessionToHistory(mode) {
    if (!global.PhotoTranslateHistoryStore || !state.pages.length) return;
    if (state.resultReturnView === 'history') return;
    if (!state.sessionId) {
      state.sessionId = `pt_sess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    }

    const pages = state.pages;
    const first = pages[0];
    const pageCount = pages.length;
    const baseTitle = first.title || (mode === 'vision' ? 'AI识图解析' : (mode === 'word' ? '拍照取词' : '拍照翻译'));
    const title = pageCount > 1 ? `${baseTitle} 等 ${pageCount} 页` : baseTitle;

    let totalBlocks = 0;
    let totalWords = 0;
    pages.forEach((p) => {
      if (p && p.analysis) {
        totalBlocks += Array.isArray(p.analysis.blocks) ? p.analysis.blocks.length : 0;
        totalWords += Array.isArray(p.analysis.words) ? p.analysis.words.length : 0;
      }
    });

    const dirLabel = `${global.PhotoTranslateApi.getLangLabel(state.sourceLang)}译${global.PhotoTranslateApi.getLangLabel(state.targetLang)}`;
    let detailMeta = '';
    if (mode === 'vision') {
      detailMeta = `AI识图 · 智能识图 / 总结 / 图表 / 写作 / 学词`;
    } else if (mode === 'word') {
      detailMeta = totalWords ? `拍照取词 · 识别 ${totalWords} 个词框` : `拍照取词 · 共 ${pageCount} 页`;
    } else {
      detailMeta = totalBlocks ? `${dirLabel} · 共 ${pageCount} 页 · ${totalBlocks} 段译文` : `${dirLabel} · 共 ${pageCount} 页`;
    }

    const allSamples = pages.every((p) => p && p.isSample && p.sampleId);
    const payload = {
      id: state.sessionId,
      mode: mode === 'vision' ? 'vision' : (mode === 'word' ? 'word' : 'translate'),
      sourceLang: state.sourceLang,
      targetLang: state.targetLang,
      title,
      detailMeta,
      pageCount
    };

    if (allSamples) {
      payload.sampleIds = pages.map((p) => p.sampleId);
    } else {
      payload.thumbDataUrl = await global.PhotoTranslateHistoryStore.makeThumbDataUrl(first.dataUrl, 240);
      payload.pages = pages.map((p) => ({
        id: p.id,
        dataUrl: p.dataUrl,
        isSample: Boolean(p.isSample),
        sampleId: p.sampleId || '',
        title: p.title || '',
        analyzed: Boolean(p.analyzed),
        analysis: p.analysis || null,
        visionCache: p.visionCache || {}
      }));
    }

    global.PhotoTranslateHistoryStore.saveHistoryItem(payload);
  }

  async function startRecognitionWithPages(pages, mode) {
    if (!Array.isArray(pages) || !pages.length) return;
    const targetMode = mode === 'vision' ? 'vision' : (mode === 'word' ? 'word' : 'translate');

    state.pages = pages;
    state.activePageIdx = 0;
    state.activeResultMode = targetMode;
    state.sessionId = `pt_sess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    state.resultReturnView = 'camera';
    state.subReturnView = '';

    // 融合写作拍照：先进入激光扫描识别过渡页
    const token = ++state.loadingToken;
    const bgImg = $('pt-loading-bg-img');
    const titleEl = $('pt-loading-title');
    const subEl = $('pt-loading-sub');
    if (bgImg) bgImg.src = pages[0].dataUrl || '';
    if (titleEl) {
      titleEl.textContent = targetMode === 'vision'
        ? 'AI 多模态正在深度识图与总结...'
        : (targetMode === 'word' ? 'AI 视觉正在逐词框选单词边界...' : 'AI 视觉正在精准识别排版与翻译...');
    }
    if (subEl) {
      subEl.textContent = targetMode === 'vision'
        ? '正在生成智能识图、文本总结、图表解读与写作学词建议'
        : (targetMode === 'word' ? '正在精对齐全页单词坐标并加载英美音标释义' : '正在对齐段落边界、匹配纸面底色并生成自然译文');
    }

    showView('loading');

    const firstPage = pages[0];
    const minWait = new Promise((r) => setTimeout(r, firstPage.isSample ? 420 : 280));
    const analyzeTask = (targetMode === 'vision' && !firstPage.isSample)
      ? Promise.all([
          ensurePageAnalyzed(firstPage).catch(() => false),
          global.PhotoTranslateApi.analyzeVision(firstPage.dataUrl, 'smart').then((vr) => {
            if (vr && vr.ok) {
              if (!firstPage.visionCache) firstPage.visionCache = {};
              firstPage.visionCache.smart = vr;
            }
          }).catch(() => {})
        ])
      : ensurePageAnalyzed(firstPage);

    await Promise.all([minWait, analyzeTask]);
    if (token !== state.loadingToken || state.currentView !== 'loading') return;

    openResultForCurrentPages(targetMode, 0, { saveHistory: true });
  }

  async function openResultForCurrentPages(mode, pageIdx = 0, opts = {}) {
    const targetMode = mode === 'vision' ? 'vision' : (mode === 'word' ? 'word' : 'translate');
    state.activeResultMode = targetMode;
    state.activePageIdx = Math.max(0, Math.min(state.pages.length - 1, pageIdx));

    const page = state.pages[state.activePageIdx];
    if (page && !page.analyzed && targetMode !== 'vision') {
      await ensurePageAnalyzed(page);
    }

    if (opts.saveHistory !== false) {
      saveCurrentSessionToHistory(targetMode);
    }

    if (targetMode === 'translate') {
      global.PTTranslateUi.resetUi();
      showView('translate-result');
      global.PTTranslateUi.renderActivePage();
    } else if (targetMode === 'word') {
      showView('word-result');
      global.PTWordVisionUi.renderWordResultPage();
    } else {
      showView('vision-result');
      global.PTWordVisionUi.renderVisionResultPage({
        tab: opts.visionTab || 'smart',
        expanded: Boolean(opts.visionExpanded)
      });
    }
  }

  async function switchActivePage(nextIdx, viewName) {
    if (!state.pages.length) return;
    state.activePageIdx = Math.max(0, Math.min(state.pages.length - 1, nextIdx));
    const page = state.pages[state.activePageIdx];
    if (page && !page.analyzed) {
      toast(`正在识别第 ${state.activePageIdx + 1} 页...`, 1800);
      await ensurePageAnalyzed(page);
    }
    if (viewName === 'word-result') {
      global.PTWordVisionUi.renderWordResultPage();
    } else if (viewName === 'vision-result') {
      global.PTWordVisionUi.renderVisionResultPage();
    } else {
      global.PTTranslateUi.renderActivePage();
    }
  }

  /**
   * 结果页间无缝切换（例如：拍照翻译页点「取词」或「AI识图」，返回时先回到拍照翻译结果页）
   */
  async function switchResultMode(nextMode) {
    const prevView = state.currentView;
    if (prevView === 'translate-result' && (nextMode === 'word' || nextMode === 'vision')) {
      state.subReturnView = 'translate-result';
    } else if (nextMode === 'translate') {
      state.subReturnView = '';
    }
    await openResultForCurrentPages(nextMode, state.activePageIdx, { saveHistory: false });
  }

  function returnFromResult() {
    if (state.subReturnView === 'translate-result' && state.currentView !== 'translate-result') {
      state.subReturnView = '';
      state.activeResultMode = 'translate';
      showView('translate-result');
      global.PTTranslateUi.renderActivePage();
      return;
    }
    state.subReturnView = '';
    if (state.resultReturnView === 'history') {
      global.PTHistoryUi.open();
      return;
    }
    openCamera({ mode: state.cameraMode, appendMode: false });
  }

  function openCamera(opts = {}) {
    state.appendMode = Boolean(opts.appendMode);
    if (opts.mode && ['translate', 'vision', 'word', 'quick'].includes(opts.mode)) {
      state.cameraMode = opts.mode;
    }
    if (!state.appendMode) {
      state.pendingBatchPages = [];
    }
    global.PTCameraUi.syncCameraModeUi();
    showView('camera');
  }

  /* ==================== 跨页跳转查词详情 & 返回无缝还原 ==================== */

  function jumpToWordDetail(word) {
    const clean = String(word || '').trim();
    if (!clean) return;
    global.PhotoTranslateApi.stopSpeak();

    const snapPages = state.pages.map((p) => (
      p.isSample && p.sampleId
        ? { isSample: true, sampleId: p.sampleId }
        : {
            isSample: false,
            id: p.id,
            dataUrl: p.dataUrl,
            title: p.title,
            analyzed: p.analyzed,
            analysis: p.analysis,
            visionCache: p.visionCache || {}
          }
    ));

    global.PhotoTranslateApi.saveRestoreSnapshot({
      currentView: state.currentView,
      cameraMode: state.cameraMode,
      activeResultMode: state.activeResultMode,
      sourceLang: state.sourceLang,
      targetLang: state.targetLang,
      activeSampleId: state.activeSampleId,
      activePageIdx: state.activePageIdx,
      resultReturnView: state.resultReturnView,
      subReturnView: state.subReturnView,
      visionTab: global.PTWordVisionUi ? global.PTWordVisionUi.getActiveVisionTab() : 'smart',
      pages: snapPages
    });

    const qs = new URLSearchParams();
    qs.set('word', clean);
    qs.set('from', 'photo-translate');
    global.navigateToPage(`../查词/index.html?${qs.toString()}`);
  }

  function tryRestoreSnapshot() {
    try {
      const params = new URLSearchParams(global.location.search || '');
      if (params.get('restore') === '1') {
        const snap = global.PhotoTranslateApi.consumeRestoreSnapshot();
        if (snap) {
          state.cameraMode = snap.cameraMode || 'translate';
          state.activeResultMode = snap.activeResultMode || 'translate';
          state.sourceLang = snap.sourceLang || 'en';
          state.targetLang = snap.targetLang || 'zh';
          state.activeSampleId = snap.activeSampleId || 'sample_slow_living';
          state.resultReturnView = snap.resultReturnView || 'camera';
          state.subReturnView = snap.subReturnView || '';

          if (Array.isArray(snap.pages) && snap.pages.length) {
            state.pages = snap.pages
              .map((p) => (p.isSample && p.sampleId ? global.PTCameraUi.createSamplePageRecord(p.sampleId) : p))
              .filter((p) => p && p.dataUrl);
            state.activePageIdx = Math.max(0, Math.min(state.pages.length - 1, Number(snap.activePageIdx) || 0));
          }

          global.PTCameraUi.loadSamplePreview(state.activeSampleId);
          global.PTCameraUi.syncCameraModeUi();

          if (snap.currentView === 'word-result' && state.pages.length) {
            openResultForCurrentPages('word', state.activePageIdx, { saveHistory: false });
            return true;
          }
          if (snap.currentView === 'vision-result' && state.pages.length) {
            openResultForCurrentPages('vision', state.activePageIdx, { saveHistory: false, visionTab: snap.visionTab || 'smart' });
            return true;
          }
          if (snap.currentView === 'translate-result' && state.pages.length) {
            openResultForCurrentPages('translate', state.activePageIdx, { saveHistory: false });
            return true;
          }
          showView('camera');
          return true;
        }
      }

      const modeParam = params.get('mode');
      if (modeParam && ['translate', 'vision', 'word', 'quick'].includes(modeParam)) {
        state.cameraMode = modeParam;
        global.PTCameraUi.syncCameraModeUi();
      }
    } catch (e) {}
    return false;
  }

  /* ==================== 主初始化入口 ==================== */

  const appCtx = {
    state,
    showView,
    openCamera,
    openLanguageModal,
    closeLanguageModal,
    swapLanguages,
    startRecognitionWithPages,
    openResultForCurrentPages,
    switchActivePage,
    switchResultMode,
    returnFromResult,
    jumpToWordDetail
  };

  function init() {
    if (global.TabletCore) global.TabletCore.updateScale();
    if (global.VocabNameModal) global.VocabNameModal.init();
    if (global.VocabCollectModal) global.VocabCollectModal.init();

    global.PTCameraUi.init(appCtx);
    global.PTTranslateUi.init(appCtx);
    global.PTWordVisionUi.init(appCtx);
    global.PTHistoryUi.init(appCtx);

    // 扫描加载页取消按钮
    $('btn-loading-cancel').addEventListener('click', () => {
      state.loadingToken += 1;
      showView('camera');
    });

    // 语言弹窗关闭绑定
    $('btn-lang-modal-close').addEventListener('click', closeLanguageModal);
    $('pt-lang-modal').addEventListener('click', (e) => {
      if (e.target === $('pt-lang-modal')) closeLanguageModal();
    });

    if (!tryRestoreSnapshot()) {
      showView('camera');
    }
  }

  global.PhotoTranslateApp = appCtx;
  window.addEventListener('DOMContentLoaded', init);
})(window);
