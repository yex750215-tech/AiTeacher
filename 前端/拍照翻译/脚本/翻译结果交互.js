/**
 * 威学100 拍照翻译模块 — 译文覆盖（592）、上下分屏对照（588）、导出保存与段落/文字提取抽屉（590/591）
 */
(function (global) {
  'use strict';

  let ctx = null;

  const uiState = {
    showOriginal: false,
    splitMode: false,
    activeParaIdx: 0,
    drawerOpen: false,
    drawerTab: 'paragraph', // 'paragraph' | 'full'
    drawerAllParasList: false,
    drawerExpanded: false,
    editingOrig: false
  };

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

  function fitFrameToContainer(containerEl, frameEl, imgEl, padW = 0, padH = 0) {
    if (!containerEl || !frameEl || !imgEl) return { w: 1200, h: 800 };
    const natW = imgEl.naturalWidth || 1600;
    const natH = imgEl.naturalHeight || 1120;
    const maxW = Math.max(120, containerEl.clientWidth - padW);
    const maxH = Math.max(120, containerEl.clientHeight - padH);
    const scale = Math.min(maxW / natW, maxH / natH);
    const w = Math.max(1, Math.round(natW * scale));
    const h = Math.max(1, Math.round(natH * scale));
    frameEl.style.width = `${w}px`;
    frameEl.style.height = `${h}px`;
    return { w, h };
  }

  function computeBlockFontSize(blk, frameW, frameH, isCompact) {
    const padX = isCompact ? 10 : 18;
    const padY = isCompact ? 4 : 8;
    const pxW = Math.max(50, blk.box.w * frameW - padX);
    const pxH = Math.max(16, blk.box.h * frameH - padY);
    const text = String(blk.translated || '');
    const isCjk = /[\u4e00-\u9fff]/.test(text);
    if (blk.isTitle) {
      return Math.max(11, Math.min(isCompact ? 22 : 40, Math.floor(pxH * 0.64)));
    }
    const charFactor = isCjk ? (isCompact ? 1.88 : 1.62) : (isCompact ? 0.92 : 0.78);
    const areaPerChar = (pxW * pxH) / Math.max(1, text.length * charFactor);
    const maxFs = isCompact ? (isCjk ? 14 : 13) : (isCjk ? 24 : 21);
    const minFs = isCompact ? 8.5 : (isCjk ? 12 : 11);
    return Number(Math.max(minFs, Math.min(maxFs, Math.sqrt(areaPerChar))).toFixed(1));
  }

  function renderTranslatedBlocksIntoLayer(layerEl, blocks, frameW, frameH, onClickBlock, isCompact = false) {
    if (!layerEl) return;
    layerEl.innerHTML = '';
    (blocks || []).forEach((blk, idx) => {
      if (!blk || !blk.box || !blk.translated) return;
      const el = document.createElement('div');
      el.className = 'pt-trans-block' + (blk.isTitle ? ' is-title' : '');
      el.dataset.paraIdx = String(idx);
      el.style.left = `${(blk.box.x * 100).toFixed(3)}%`;
      el.style.top = `${(blk.box.y * 100).toFixed(3)}%`;
      el.style.width = `${(blk.box.w * 100).toFixed(3)}%`;
      el.style.height = isCompact ? `${(blk.box.h * 100).toFixed(3)}%` : '';
      el.style.minHeight = `${(blk.box.h * 100).toFixed(3)}%`;
      if (blk.bgColor) el.style.background = blk.bgColor;
      el.style.fontSize = `${computeBlockFontSize(blk, frameW, frameH, isCompact)}px`;
      el.textContent = blk.translated;
      if (typeof onClickBlock === 'function') {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          onClickBlock(idx, blk);
        });
      }
      layerEl.appendChild(el);
    });
  }

  /* ==================== 主结果页：单图原位覆写 & 上下分屏双语对照 ==================== */

  function syncTopModeButtons() {
    const origBtn = $('btn-trans-orig-toggle');
    const splitBtn = $('btn-trans-split-toggle');
    const overlay = $('pt-trans-overlay-layer');
    const origBadge = $('pt-orig-compare-badge');
    const singleStage = $('pt-trans-single-stage');
    const splitStage = $('pt-trans-split-stage');
    const dock = $('pt-trans-dock');

    if (origBtn) {
      origBtn.classList.toggle('active', uiState.showOriginal && !uiState.splitMode);
      origBtn.style.display = uiState.splitMode ? 'none' : 'inline-flex';
    }
    if (overlay) {
      overlay.classList.toggle('hidden-for-orig', uiState.showOriginal);
    }
    if (origBadge) {
      origBadge.classList.toggle('visible', uiState.showOriginal && !uiState.splitMode);
    }

    if (splitBtn) {
      splitBtn.classList.toggle('active', uiState.splitMode);
      const offSvg = splitBtn.querySelector('.icon-split-off');
      const onSvg = splitBtn.querySelector('.icon-split-on');
      if (offSvg) offSvg.style.display = uiState.splitMode ? 'none' : 'block';
      if (onSvg) onSvg.style.display = uiState.splitMode ? 'block' : 'none';
    }

    if (singleStage) singleStage.style.display = uiState.splitMode ? 'none' : 'flex';
    if (splitStage) splitStage.style.display = uiState.splitMode ? 'flex' : 'none';
    if (dock) dock.style.display = uiState.splitMode ? 'none' : 'flex';
  }

  function renderMultipageBar() {
    const bar = $('pt-trans-multipage-bar');
    const thumbs = $('pt-trans-mp-thumbs');
    const prevBtn = $('btn-trans-prev-page');
    const nextBtn = $('btn-trans-next-page');
    if (!bar || !thumbs || !ctx) return;

    const total = ctx.state.pages.length;
    if (total <= 1 || uiState.splitMode) {
      bar.style.display = 'none';
      return;
    }

    bar.style.display = 'flex';
    if (prevBtn) prevBtn.disabled = ctx.state.activePageIdx <= 0;
    if (nextBtn) nextBtn.disabled = ctx.state.activePageIdx >= total - 1;

    thumbs.innerHTML = ctx.state.pages
      .map((p, idx) => `
        <div class="pt-mp-thumb ${idx === ctx.state.activePageIdx ? 'active' : ''}" data-mp-idx="${idx}" title="第 ${idx + 1} 页">
          <img src="${p.dataUrl}" alt="第${idx + 1}页" />
        </div>`)
      .join('');

    thumbs.querySelectorAll('[data-mp-idx]').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.mpIdx);
        if (!Number.isNaN(idx) && idx !== ctx.state.activePageIdx) {
          ctx.switchActivePage(idx, 'translate-result');
        }
      });
    });
  }

  function renderSplitComparison(page) {
    if (!page || !page.analysis) return;
    const topImg = $('pt-split-orig-img');
    const botImg = $('pt-split-trans-img');
    const topFrame = $('pt-split-top-frame');
    const botFrame = $('pt-split-bot-frame');
    const topLayer = $('pt-split-orig-layer');
    const botTransLayer = $('pt-split-trans-layer');
    const botBoxLayer = $('pt-split-trans-box-layer');
    if (!topImg || !botImg || !topFrame || !botFrame) return;

    const panes = document.querySelectorAll('#pt-trans-split-stage .pt-split-pane');
    const topPane = panes[0];
    const botPane = panes[1];

    const doDraw = () => {
      const topSize = fitFrameToContainer(topPane, topFrame, topImg, 20, 6);
      const botSize = fitFrameToContainer(botPane, botFrame, botImg, 20, 6);
      const blocks = page.analysis.blocks || [];

      renderTranslatedBlocksIntoLayer(botTransLayer, blocks, botSize.w, botSize.h, null, true);

      const buildBlueBoxes = (layer) => {
        if (!layer) return;
        layer.innerHTML = '';
        blocks.forEach((blk, idx) => {
          if (!blk || !blk.box) return;
          const bEl = document.createElement('div');
          bEl.className = 'pt-para-blue-box' + (idx === uiState.activeParaIdx ? ' active' : '');
          bEl.dataset.splitIdx = String(idx);
          bEl.style.left = `${(blk.box.x * 100).toFixed(3)}%`;
          bEl.style.top = `${(blk.box.y * 100).toFixed(3)}%`;
          bEl.style.width = `${(blk.box.w * 100).toFixed(3)}%`;
          bEl.style.height = `${(blk.box.h * 100).toFixed(3)}%`;

          bEl.addEventListener('mouseenter', () => syncSplitHighlight(idx));
          bEl.addEventListener('click', (e) => {
            e.stopPropagation();
            syncSplitHighlight(idx);
            openExtractDrawer('paragraph', idx);
          });
          layer.appendChild(bEl);
        });
      };

      buildBlueBoxes(topLayer);
      buildBlueBoxes(botBoxLayer);
    };

    const loadImg = (img, src) => new Promise((resolve) => {
      if (img.src === src && img.complete && img.naturalWidth > 0) return resolve();
      img.onload = resolve;
      img.onerror = resolve;
      img.src = src;
    });

    Promise.all([loadImg(topImg, page.dataUrl), loadImg(botImg, page.dataUrl)]).then(doDraw);
  }

  function syncSplitHighlight(idx) {
    uiState.activeParaIdx = idx;
    document.querySelectorAll('#pt-trans-split-stage .pt-para-blue-box').forEach((el) => {
      el.classList.toggle('active', Number(el.dataset.splitIdx) === idx);
    });
  }

  async function renderActivePage() {
    const page = getActivePage();
    if (!page) return;
    uiState.activeParaIdx = 0;

    syncTopModeButtons();
    renderMultipageBar();

    const img = $('pt-trans-img');
    const stage = $('pt-trans-single-stage');
    const frame = $('pt-trans-frame');
    const layer = $('pt-trans-overlay-layer');

    await new Promise((resolve) => {
      if (!img) return resolve();
      if (img.src === page.dataUrl && img.complete && img.naturalWidth > 0) return resolve();
      img.onload = resolve;
      img.onerror = resolve;
      img.src = page.dataUrl;
    });

    if (!uiState.splitMode) {
      const size = fitFrameToContainer(stage, frame, img, 160, 32);
      const blocks = (page.analysis && page.analysis.blocks) || [];
      renderTranslatedBlocksIntoLayer(layer, blocks, size.w, size.h, (idx) => {
        openExtractDrawer('paragraph', idx);
      });
    } else {
      renderSplitComparison(page);
    }
  }

  /* ==================== 保存合成译文图片 ==================== */

  function saveTranslatedImage() {
    const page = getActivePage();
    if (!page || !page.dataUrl) return;
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || 1600;
      const h = img.naturalHeight || 1120;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0, w, h);

      const blocks = (page.analysis && page.analysis.blocks) || [];
      blocks.forEach((blk) => {
        if (!blk || !blk.box || !blk.translated) return;
        const bx = blk.box.x * w;
        const by = blk.box.y * h;
        const bw = blk.box.w * w;
        const bh = blk.box.h * h;

        g.fillStyle = blk.bgColor || 'rgba(244, 246, 250, 0.99)';
        g.beginPath();
        g.roundRect(bx, by, bw, bh, 8);
        g.fill();

        const fs = computeBlockFontSize(blk, w, h);
        g.font = `${blk.isTitle ? '700' : '500'} ${fs}px "PingFang SC", "Microsoft YaHei", sans-serif`;
        g.fillStyle = blk.isTitle ? '#0f172a' : '#181c24';
        g.textBaseline = 'top';

        const padX = 10;
        const maxW = Math.max(40, bw - padX * 2);
        const lineH = Math.round(fs * 1.42);
        const chars = Array.from(blk.translated);
        let curLine = '';
        let cy = by + 6;
        chars.forEach((ch) => {
          if (curLine && g.measureText(curLine + ch).width > maxW) {
            if (cy + fs <= by + bh + 6) g.fillText(curLine, bx + padX, cy);
            cy += lineH;
            curLine = ch;
          } else {
            curLine += ch;
          }
        });
        if (curLine && cy + fs <= by + bh + 6) g.fillText(curLine, bx + padX, cy);
      });

      const a = document.createElement('a');
      a.href = c.toDataURL('image/jpeg', 0.92);
      a.download = `威学拍照翻译_${Date.now()}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast('译文图片已保存', 1600);
    };
    img.src = page.dataUrl;
  }

  /* ==================== 段落对照 & 文字提取底部抽屉（参考图 590 / 591） ==================== */

  function exitInlineEdit() {
    uiState.editingOrig = false;
    if ($('pt-drawer-orig-text')) $('pt-drawer-orig-text').style.display = 'block';
    if ($('pt-drawer-orig-editor')) $('pt-drawer-orig-editor').style.display = 'none';
    if ($('pt-drawer-edit-bar')) $('pt-drawer-edit-bar').style.display = 'none';
  }

  function renderDrawerPhoto(page) {
    const zone = $('pt-drawer-photo-zone');
    const frame = $('pt-drawer-photo-frame');
    const img = $('pt-drawer-photo-img');
    const layer = $('pt-drawer-para-layer');
    if (!zone || !frame || !img || !layer || !page) return;

    const drawBoxes = () => {
      fitFrameToContainer(zone, frame, img, 176, 28);
      layer.innerHTML = '';
      if (uiState.drawerTab !== 'paragraph') return;
      const blocks = (page.analysis && page.analysis.blocks) || [];
      blocks.forEach((blk, idx) => {
        if (!blk || !blk.box) return;
        const boxEl = document.createElement('div');
        boxEl.className = 'pt-para-blue-box' + (idx === uiState.activeParaIdx ? ' active' : '');
        boxEl.style.left = `${(blk.box.x * 100).toFixed(3)}%`;
        boxEl.style.top = `${(blk.box.y * 100).toFixed(3)}%`;
        boxEl.style.width = `${(blk.box.w * 100).toFixed(3)}%`;
        boxEl.style.height = `${(blk.box.h * 100).toFixed(3)}%`;
        boxEl.addEventListener('click', (e) => {
          e.stopPropagation();
          uiState.activeParaIdx = idx;
          uiState.drawerAllParasList = false;
          renderExtractDrawerContent();
        });
        layer.appendChild(boxEl);
      });
    };

    if (img.src === page.dataUrl && img.complete && img.naturalWidth > 0) {
      drawBoxes();
    } else {
      img.onload = drawBoxes;
      img.src = page.dataUrl;
    }
  }

  function renderExtractDrawerContent() {
    const page = getActivePage();
    if (!page || !page.analysis) return;
    exitInlineEdit();

    const blocks = page.analysis.blocks || [];
    const total = blocks.length;
    if (uiState.activeParaIdx >= total) uiState.activeParaIdx = Math.max(0, total - 1);

    // 同步 全文 / 段落 胶囊选中态
    document.querySelectorAll('#pt-drawer-mode-bar [data-drawer-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.drawerTab === uiState.drawerTab);
    });

    const counter = $('pt-drawer-para-counter');
    const footer = $('pt-drawer-para-footer');
    const allListEl = $('pt-all-paras-list');
    const cards = document.querySelectorAll('#pt-drawer-cards-scroll .pt-extract-card');

    if (uiState.drawerTab === 'full') {
      if (counter) counter.textContent = total ? `共 ${total} 段` : '';
      if (footer) footer.style.display = 'none';
      if (allListEl) allListEl.style.display = 'none';
      cards.forEach((c) => { c.style.display = 'flex'; });

      const fullOrig = page.analysis.fullOriginal || blocks.map((b) => b.original).join('\n\n') || '未检测到可提取文字';
      const fullTrans = page.analysis.fullTranslated || blocks.map((b) => b.translated).join('\n\n') || '暂无译文';
      $('pt-drawer-orig-text').textContent = fullOrig;
      $('pt-drawer-trans-text').textContent = fullTrans;
    } else {
      if (counter) counter.textContent = total ? `第 ${uiState.activeParaIdx + 1} / ${total} 段` : '';
      if (footer) footer.style.display = 'flex';
      if ($('btn-para-prev')) $('btn-para-prev').disabled = uiState.activeParaIdx <= 0;
      if ($('btn-para-next')) $('btn-para-next').disabled = uiState.activeParaIdx >= total - 1;
      if ($('pt-para-all-label')) $('pt-para-all-label').textContent = uiState.drawerAllParasList ? '返回单段' : '全部段落';

      if (uiState.drawerAllParasList) {
        cards.forEach((c) => { c.style.display = 'none'; });
        if (allListEl) {
          allListEl.style.display = 'flex';
          allListEl.innerHTML = blocks.map((b, idx) => `
            <div class="pt-all-para-item ${idx === uiState.activeParaIdx ? 'active' : ''}" data-all-para-idx="${idx}">
              <div class="pt-all-para-idx">第 ${idx + 1} 段</div>
              <div class="pt-all-para-orig">${escapeHtml(b.original)}</div>
              <div class="pt-all-para-trans">${escapeHtml(b.translated)}</div>
            </div>
          `).join('');
          allListEl.querySelectorAll('[data-all-para-idx]').forEach((itemEl) => {
            itemEl.addEventListener('click', () => {
              uiState.activeParaIdx = Number(itemEl.dataset.allParaIdx) || 0;
              uiState.drawerAllParasList = false;
              renderExtractDrawerContent();
            });
          });
        }
      } else {
        if (allListEl) allListEl.style.display = 'none';
        cards.forEach((c) => { c.style.display = 'flex'; });
        const curBlk = blocks[uiState.activeParaIdx];
        $('pt-drawer-orig-text').textContent = curBlk ? curBlk.original : (page.analysis.fullOriginal || '');
        $('pt-drawer-trans-text').textContent = curBlk ? curBlk.translated : (page.analysis.fullTranslated || '');
      }
    }

    renderDrawerPhoto(page);
  }

  function openExtractDrawer(tabMode, paraIdx) {
    const page = getActivePage();
    if (!page || !page.analysis) {
      toast('当前页面暂无可提取文字', 1600);
      return;
    }
    uiState.drawerOpen = true;
    uiState.drawerTab = tabMode === 'full' ? 'full' : 'paragraph';
    uiState.drawerAllParasList = false;
    uiState.drawerExpanded = false;
    if (typeof paraIdx === 'number' && paraIdx >= 0) {
      uiState.activeParaIdx = paraIdx;
    }
    const drawer = $('pt-extract-drawer');
    if (drawer) {
      drawer.classList.remove('expanded');
      drawer.classList.add('open');
    }
    renderExtractDrawerContent();
  }

  function closeExtractDrawer() {
    global.PhotoTranslateApi.stopSpeak();
    exitInlineEdit();
    uiState.drawerOpen = false;
    const drawer = $('pt-extract-drawer');
    if (drawer) drawer.classList.remove('open', 'expanded');
  }

  async function applyEditedOriginalText() {
    const page = getActivePage();
    const editor = $('pt-drawer-orig-editor');
    if (!page || !page.analysis || !editor) return;
    const nextText = editor.value.trim();
    if (!nextText) {
      toast('原文不能为空', 1400);
      return;
    }

    const applyBtn = $('btn-drawer-edit-apply');
    if (applyBtn) {
      applyBtn.disabled = true;
      applyBtn.textContent = '重新翻译中...';
    }

    const res = await global.PhotoTranslateApi.translateText(nextText, ctx.state.sourceLang, ctx.state.targetLang);
    if (applyBtn) {
      applyBtn.disabled = false;
      applyBtn.textContent = '保存并重新翻译';
    }

    const newTranslated = (res && res.ok && res.translatedText) ? res.translatedText : '';
    const blocks = page.analysis.blocks || [];

    if (uiState.drawerTab === 'paragraph' && blocks[uiState.activeParaIdx]) {
      blocks[uiState.activeParaIdx].original = nextText;
      if (newTranslated) blocks[uiState.activeParaIdx].translated = newTranslated;
      page.analysis.fullOriginal = blocks.map((b) => b.original).join('\n\n');
      page.analysis.fullTranslated = blocks.map((b) => b.translated).join('\n\n');
    } else {
      page.analysis.fullOriginal = nextText;
      if (newTranslated) page.analysis.fullTranslated = newTranslated;
    }

    exitInlineEdit();
    renderExtractDrawerContent();
    renderActivePage();
    toast(newTranslated ? '已更新原文并完成重新翻译' : '已保存原文修改（在线重译需启动本地服务）', 1800);
  }

  /* ==================== 重新翻译当前页面（语言切换时） ==================== */

  async function retranslateCurrentPage() {
    const page = getActivePage();
    if (!page || !page.analysis) return;

    const blocks = page.analysis.blocks || [];
    const wantEnToZh = ctx.state.targetLang === 'zh';

    // 示范样张双向即时切换：若译回原方向或对调中英文
    if (page.isSample && page.sampleId) {
      const sample = global.PhotoTranslateSamples.getSample(page.sampleId);
      if (sample && ctx.state.targetLang === sample.targetLang) {
        page.analysis.blocks = sample.blocks.map((b) => ({ ...b, box: { ...b.box } }));
        page.analysis.fullOriginal = sample.fullOriginal;
        page.analysis.fullTranslated = sample.fullTranslated;
        renderActivePage();
        toast(`已切换为 ${global.PhotoTranslateApi.getLangLabel(ctx.state.sourceLang)} → ${global.PhotoTranslateApi.getLangLabel(ctx.state.targetLang)}`, 1500);
        return;
      }
      if (sample && ctx.state.targetLang === sample.sourceLang) {
        // 反向对照（如中文短文切英译中或英文长文保持原文对照）
        page.analysis.blocks = sample.blocks.map((b) => ({
          ...b,
          box: { ...b.box },
          original: b.translated,
          translated: b.original
        }));
        page.analysis.fullOriginal = sample.fullTranslated;
        page.analysis.fullTranslated = sample.fullOriginal;
        renderActivePage();
        toast(`已互换为 ${global.PhotoTranslateApi.getLangLabel(ctx.state.sourceLang)} → ${global.PhotoTranslateApi.getLangLabel(ctx.state.targetLang)}`, 1500);
        return;
      }
    }

    // 任意目标语种（如日文/韩文/法文或实拍照片）调后端重新识别翻译
    toast(`正在重新翻译为${global.PhotoTranslateApi.getLangLabel(ctx.state.targetLang)}...`, 2000);
    const res = await global.PhotoTranslateApi.analyzePhoto(page.dataUrl, {
      sourceLang: ctx.state.sourceLang,
      targetLang: ctx.state.targetLang
    });
    if (res && res.ok && Array.isArray(res.blocks) && res.blocks.length) {
      page.analysis.blocks = res.blocks;
      page.analysis.fullOriginal = res.fullOriginal || page.analysis.fullOriginal;
      page.analysis.fullTranslated = res.fullTranslated || '';
      renderActivePage();
      toast('已完成重新翻译', 1400);
    } else if (!wantEnToZh && blocks.length) {
      toast('在线多语种重译需启动本地 AI 服务', 2200);
    }
  }

  /* ==================== 事件绑定 ==================== */

  function init(appCtx) {
    ctx = appCtx;

    $('btn-trans-back').addEventListener('click', () => {
      global.PhotoTranslateApi.stopSpeak();
      if (uiState.splitMode) {
        uiState.splitMode = false;
        renderActivePage();
        return;
      }
      ctx.returnFromResult();
    });

    $('btn-res-src-lang').addEventListener('click', () => ctx.openLanguageModal('source'));
    $('btn-res-tgt-lang').addEventListener('click', () => ctx.openLanguageModal('target'));
    $('btn-res-swap-lang').addEventListener('click', () => ctx.swapLanguages(true));

    // 原图对比开关
    $('btn-trans-orig-toggle').addEventListener('click', () => {
      uiState.showOriginal = !uiState.showOriginal;
      syncTopModeButtons();
    });

    // 上下分屏对照开关（参考图 592 ↔ 588）
    $('btn-trans-split-toggle').addEventListener('click', () => {
      uiState.splitMode = !uiState.splitMode;
      uiState.showOriginal = false;
      renderActivePage();
    });

    // 底部 6 大功能按钮（参考图 592）
    $('btn-trans-save').addEventListener('click', saveTranslatedImage);
    $('btn-trans-to-word').addEventListener('click', () => ctx.switchResultMode('word'));
    $('btn-trans-to-vision').addEventListener('click', () => ctx.switchResultMode('vision'));
    $('btn-trans-retake').addEventListener('click', () => ctx.openCamera({ mode: 'translate', appendMode: false }));
    $('btn-trans-open-para').addEventListener('click', () => openExtractDrawer('paragraph', uiState.activeParaIdx));
    $('btn-trans-open-extract').addEventListener('click', () => openExtractDrawer('full'));

    // 多页导航与「+ 拍多页」
    $('btn-trans-prev-page').addEventListener('click', () => {
      if (ctx.state.activePageIdx > 0) ctx.switchActivePage(ctx.state.activePageIdx - 1, 'translate-result');
    });
    $('btn-trans-next-page').addEventListener('click', () => {
      if (ctx.state.activePageIdx < ctx.state.pages.length - 1) ctx.switchActivePage(ctx.state.activePageIdx + 1, 'translate-result');
    });
    $('btn-trans-add-more').addEventListener('click', () => {
      ctx.openCamera({ mode: 'translate', appendMode: true });
      toast('可继续拍照或从相册追加更多页面', 1900);
    });

    // 抽屉交互事件（参考图 590 / 591）
    $('btn-drawer-back').addEventListener('click', closeExtractDrawer);
    $('btn-drawer-expand-toggle').addEventListener('click', () => {
      uiState.drawerExpanded = !uiState.drawerExpanded;
      const drawer = $('pt-extract-drawer');
      if (drawer) drawer.classList.toggle('expanded', uiState.drawerExpanded);
      setTimeout(() => renderDrawerPhoto(getActivePage()), 280);
    });

    document.querySelectorAll('#pt-drawer-mode-bar [data-drawer-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.drawerTab = btn.dataset.drawerTab === 'full' ? 'full' : 'paragraph';
        uiState.drawerAllParasList = false;
        renderExtractDrawerContent();
      });
    });

    $('btn-para-prev').addEventListener('click', () => {
      if (uiState.activeParaIdx > 0) {
        uiState.activeParaIdx -= 1;
        uiState.drawerAllParasList = false;
        renderExtractDrawerContent();
      }
    });

    $('btn-para-next').addEventListener('click', () => {
      const page = getActivePage();
      const total = (page && page.analysis && page.analysis.blocks && page.analysis.blocks.length) || 0;
      if (uiState.activeParaIdx < total - 1) {
        uiState.activeParaIdx += 1;
        uiState.drawerAllParasList = false;
        renderExtractDrawerContent();
      }
    });

    $('btn-para-all').addEventListener('click', () => {
      uiState.drawerAllParasList = !uiState.drawerAllParasList;
      renderExtractDrawerContent();
    });

    // 朗读原文 / 朗读译文
    const bindSpeakBtn = (btnId, textElId, isOrig) => {
      const btn = $(btnId);
      if (!btn) return;
      btn.addEventListener('click', () => {
        const text = ($(textElId) && $(textElId).textContent || '').trim();
        if (!text) return;
        const hasZh = /[\u4e00-\u9fff]/.test(text);
        const accent = hasZh ? 'zh' : 'us';
        document.querySelectorAll('.pt-speak-circle-btn.playing').forEach((b) => b.classList.remove('playing'));
        global.PhotoTranslateApi.speak(text, accent, {
          onStart: () => btn.classList.add('playing'),
          onEnd: () => btn.classList.remove('playing')
        });
      });
    };
    bindSpeakBtn('btn-drawer-speak-orig', 'pt-drawer-orig-text', true);
    bindSpeakBtn('btn-drawer-speak-trans', 'pt-drawer-trans-text', false);

    // 复制原文 / 复制译文
    $('btn-drawer-copy-orig').addEventListener('click', () => {
      const t = ($('pt-drawer-orig-text') && $('pt-drawer-orig-text').textContent) || '';
      global.PhotoTranslateApi.copyText(t, '原文已复制到剪贴板');
    });
    $('btn-drawer-copy-trans').addEventListener('click', () => {
      const t = ($('pt-drawer-trans-text') && $('pt-drawer-trans-text').textContent) || '';
      global.PhotoTranslateApi.copyText(t, '译文已复制到剪贴板');
    });

    // 在线编辑原文并重新翻译
    $('btn-drawer-edit-orig').addEventListener('click', () => {
      if (uiState.editingOrig) {
        exitInlineEdit();
        return;
      }
      uiState.editingOrig = true;
      const curText = ($('pt-drawer-orig-text') && $('pt-drawer-orig-text').textContent) || '';
      const editor = $('pt-drawer-orig-editor');
      if (editor) {
        editor.value = curText;
        editor.style.display = 'block';
        editor.focus();
      }
      if ($('pt-drawer-orig-text')) $('pt-drawer-orig-text').style.display = 'none';
      if ($('pt-drawer-edit-bar')) $('pt-drawer-edit-bar').style.display = 'flex';
    });
    $('btn-drawer-edit-cancel').addEventListener('click', exitInlineEdit);
    $('btn-drawer-edit-apply').addEventListener('click', applyEditedOriginalText);
  }

  global.PTTranslateUi = {
    init,
    renderActivePage,
    retranslateCurrentPage,
    openExtractDrawer,
    closeExtractDrawer,
    resetUi: () => {
      uiState.showOriginal = false;
      uiState.splitMode = false;
      uiState.activeParaIdx = 0;
      closeExtractDrawer();
    }
  };
})(window);
