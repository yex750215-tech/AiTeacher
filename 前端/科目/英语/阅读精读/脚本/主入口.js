/**
 * HKDSE 阅读精读 — 全局主入口、首页风格大厅渲染、语篇库多维筛选、策略锦囊与自适应缩放 (脚本/主入口.js)
 */
(function (global) {
  'use strict';

  const App = (global.DseReadApp = global.DseReadApp || {});
  const D = (global.DseReadData = global.DseReadData || {});
  const $ = (id) => App.$(id);
  const esc = (s) => App.esc(s);

  function updateScale() {
    const s = Math.min((window.innerWidth - 48) / 2064, (window.innerHeight - 48) / 1264);
    document.documentElement.style.setProperty('--tablet-scale', s > 0 ? s : 1);
  }

  function switchView(viewKey) {
    App.state.view = viewKey;
    $('word-popover') && $('word-popover').classList.remove('open');
    document.querySelectorAll('.rd-view').forEach((v) => v.classList.remove('active'));
    const target = $(`view-${viewKey}`);
    if (target) target.classList.add('active');
    if (viewKey === 'hub') renderHub();
    if (viewKey === 'library') renderLibrary();
  }
  App.switchView = switchView;

  function renderHub() {
    const all = App.getAllPassages();
    const doneCnt = App.store.completedPassageIds.length;
    $('stat-passages-done').textContent = `${doneCnt}/${all.length}`;
    $('stat-clauses-cracked').textContent = String(App.store.clausesCracked || 0);
    $('stat-est-level').textContent = App.estimateDseLevel();
    $('hub-vocab-count').textContent = String(App.getAllVocabPool().length);

    const weak = App.getWeakestDim();
    $('hub-weak-badge').textContent = `优先提分：${weak.label}`;
    $('hub-pres-text').textContent = `你的六维阅读雷达最薄弱维度为「${weak.label}（${weak.score}分）」。建议先完成 1 篇 Part A 双向证据精读，再挑战 1 篇 Part B2 反讽思辨与剥洋葱长难句！`;

    const featured = [
      D.PART_A_PASSAGES[0],
      D.PART_B_PASSAGES[3], // Part B2 算法偶遇
      D.PART_A_PASSAGES[2], // 茶餐厅
      D.PART_B_PASSAGES[2], // Part B1 双观点 AI 论坛
      D.PART_B_PASSAGES[4], // Part B2 慢建筑
      D.PART_B_PASSAGES[5]  // Part B2 睡眠债务
    ].filter(Boolean);

    $('hub-rec-list').innerHTML = featured.map((p) => {
      const partCls = p.part === 'Part B2' ? 'b2' : (p.part === 'Part B1' ? 'b1' : '');
      const isDone = App.store.completedPassageIds.includes(p.id);
      return `
        <div class="hub-rec-item ${partCls}" data-open-passage="${esc(p.id)}">
          <div class="hub-rec-main">
            <div class="hub-rec-tags">
              <span class="hub-rec-tag">${esc(p.taskLabel || p.part)}</span>
              <span class="hub-mini-chip" style="padding:2px 8px;font-size:12.5px;">${esc(p.level)}</span>
              <span class="hub-mini-chip" style="padding:2px 8px;font-size:12.5px;">${esc(p.category)}</span>
              ${isDone ? '<span class="lib-tag done" style="font-size:12px;padding:2px 8px;">✓ 已精读</span>' : ''}
            </div>
            <div class="hub-rec-name">${esc(p.titleZh)}</div>
            <div class="hub-rec-meta">约 ${p.wordCount} 词 · ${esc(p.textType)} · ${esc((p.skillsFocus || []).slice(0, 3).join(' / '))}</div>
          </div>
          <span class="hub-rec-arrow">→</span>
        </div>`;
    }).join('');
  }

  function renderLibrary() {
    document.querySelectorAll('#lib-part-filters .lib-chip').forEach((b) => {
      b.classList.toggle('active', b.dataset.part === App.state.libPart);
    });
    document.querySelectorAll('#lib-cat-filters .lib-chip').forEach((b) => {
      b.classList.toggle('active', b.dataset.cat === App.state.libCat);
    });

    const all = App.getAllPassages();
    const kw = String(App.state.libSearch || '').trim().toLowerCase();
    const list = all.filter((p) => {
      if (App.state.libPart === 'custom' && !p.isCustom) return false;
      if (App.state.libPart !== 'all' && App.state.libPart !== 'custom' && p.part !== App.state.libPart) return false;
      if (App.state.libCat !== '全部' && p.category !== App.state.libCat) return false;
      if (kw) {
        const hay = `${p.titleZh} ${p.titleEn} ${p.summary} ${p.textType} ${(p.skillsFocus || []).join(' ')}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    $('lib-cards-grid').innerHTML = list.length ? list.map((p) => {
      const tagCls = p.isCustom ? 'ai' : (p.part === 'Part B2' ? 'b2' : (p.part === 'Part B1' ? 'b1' : 'pa'));
      const scoreObj = App.store.passageScores[p.id];
      const isDone = App.store.completedPassageIds.includes(p.id);
      return `
        <div class="lib-card" data-open-passage="${esc(p.id)}">
          <div class="lib-card-top">
            <div class="lib-badge-row">
              <span class="lib-tag ${tagCls}">${esc(p.taskLabel || p.part)}</span>
              <span class="lib-tag lvl">${esc(p.level)}</span>
              ${isDone ? `<span class="lib-tag done">✓ ${scoreObj ? scoreObj.level : '已精读'}</span>` : ''}
            </div>
            <span style="font-size:13.5px;font-weight:700;color:#64748b;">${esc(p.yearTag || '')}</span>
          </div>
          <div>
            <div class="lib-card-title">${esc(p.titleZh)}</div>
            <div class="lib-card-en">${esc(p.titleEn)}</div>
          </div>
          <div class="lib-card-summary">${esc(p.summary)}</div>
          <div class="lib-skill-row">
            ${(p.skillsFocus || []).map((sk) => `<span class="lib-skill-pill">${esc(sk)}</span>`).join('')}
          </div>
          <div class="lib-card-foot">
            <span>📄 ${p.wordCount || 350} 词 · ${(p.questions || []).length} 道真题</span>
            <span class="lib-card-cta">进入五步精读 →</span>
          </div>
        </div>`;
    }).join('') : `
      <div style="grid-column:1/-1;text-align:center;padding:64px 20px;background:rgba(255,255,255,0.88);border-radius:24px;">
        <div style="font-size:22px;font-weight:700;color:#334155;">暂无匹配的精读语篇</div>
        <div style="font-size:16px;color:#64748b;margin:8px 0 18px;">你可以清空筛选条件，或让 AI 现场围绕你感兴趣的话题命制一套 HKDSE Paper 1 精读课！</div>
        <button type="button" class="rd-pill-btn purple" id="btn-empty-ai-gen">✨ 立即 AI 定制命题</button>
      </div>`;
  }

  function renderStrategyModal() {
    const grid = $('strategy-modal-grid');
    if (!grid) return;
    grid.innerHTML = (D.EXAM_STRATEGIES || []).map((s) => `
      <div class="strategy-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <b style="font-size:18px;color:#1e293b;">${esc(s.title)}</b>
          <span class="rd-badge-pill" style="font-size:12.5px;padding:2px 9px;">${esc(s.badge)}</span>
        </div>
        <ul style="margin:0;padding-left:20px;font-size:15px;color:#475569;line-height:1.65;">
          ${s.points.map((pt) => `<li style="margin-bottom:5px;">${esc(pt)}</li>`).join('')}
        </ul>
      </div>`).join('');
  }

  async function refreshBackendStatus() {
    const pill = $('hub-ai-status');
    if (!pill) return;
    if (global.AiBridge && typeof global.AiBridge.checkHealth === 'function') {
      const h = await global.AiBridge.checkHealth(true);
      App.state.aiOnline = Boolean(h && h.online);
      App.state.ttsAvailable = Boolean(h && h.ttsAvailable);
    }
    pill.classList.toggle('online', App.state.aiOnline);
    pill.innerHTML = App.state.aiOnline
      ? '<span class="dot"></span>AI 精读导师 + 神经朗读在线'
      : '<span class="dot"></span>离线全功能精读引擎就绪';
  }

  function bindGlobalNavigation() {
    $('btn-back-english').addEventListener('click', () => {
      App.Speech.stop();
      const scr = $('tablet-screen');
      if (scr) scr.classList.add('page-leaving');
      setTimeout(() => { window.location.href = '../index.html'; }, 150);
    });

    // 大厅入口
    $('btn-quick-parta').addEventListener('click', () => App.openStudioWithPassage(D.PART_A_PASSAGES[0], 'skim'));
    $('btn-quick-partb2').addEventListener('click', () => App.openStudioWithPassage(D.PART_B_PASSAGES[3], 'skim'));
    $('btn-open-strategy').addEventListener('click', () => $('modal-strategy').classList.add('open'));

    $('card-mode-library').addEventListener('click', () => {
      App.state.libPart = 'all';
      App.state.libCat = '全部';
      switchView('library');
    });
    $('card-mode-syntax').addEventListener('click', () => App.openSyntaxLab());
    $('card-mode-drills').addEventListener('click', () => App.openDrillsView('tfng'));
    $('card-mode-vocab').addEventListener('click', () => App.openVocabView());
    $('btn-open-vocab-top').addEventListener('click', () => App.openVocabView());
    $('btn-open-report-top').addEventListener('click', () => App.openReportView());
    $('btn-open-ai-gen-top').addEventListener('click', () => $('modal-ai-gen').classList.add('open'));
    $('btn-hub-all-lib').addEventListener('click', () => {
      App.state.libPart = 'all';
      App.state.libCat = '全部';
      switchView('library');
    });

    $('hub-rec-list').addEventListener('click', (e) => {
      const item = e.target.closest('[data-open-passage]');
      if (item) App.openStudioWithPassage(App.getPassageById(item.dataset.openPassage), 'skim');
    });

    // 资源库事件
    $('btn-lib-back').addEventListener('click', () => switchView('hub'));
    $('btn-lib-ai-gen').addEventListener('click', () => $('modal-ai-gen').classList.add('open'));
    $('lib-part-filters').addEventListener('click', (e) => {
      const b = e.target.closest('[data-part]');
      if (!b) return;
      App.state.libPart = b.dataset.part;
      renderLibrary();
    });
    $('lib-cat-filters').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      App.state.libCat = b.dataset.cat;
      renderLibrary();
    });
    $('lib-search-input').addEventListener('input', (e) => {
      App.state.libSearch = e.target.value;
      renderLibrary();
    });
    $('lib-cards-grid').addEventListener('click', (e) => {
      if (e.target.id === 'btn-empty-ai-gen') {
        $('modal-ai-gen').classList.add('open');
        return;
      }
      const card = e.target.closest('[data-open-passage]');
      if (card) App.openStudioWithPassage(App.getPassageById(card.dataset.openPassage), 'skim');
    });

    // 全局弹窗关闭（关闭按钮 + 遮罩点击 + Esc 键）
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = $(btn.dataset.closeModal);
        if (m) m.classList.remove('open');
      });
    });
    document.querySelectorAll('.rd-modal-mask').forEach((mask) => {
      mask.addEventListener('click', (e) => {
        if (e.target === mask) mask.classList.remove('open');
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.rd-modal-mask.open').forEach((m) => m.classList.remove('open'));
        $('word-popover') && $('word-popover').classList.remove('open');
      }
    });
  }

  window.addEventListener('resize', updateScale);
  window.addEventListener('DOMContentLoaded', () => {
    updateScale();
    renderStrategyModal();
    bindGlobalNavigation();
    App.bindStudioEvents();
    App.bindLabAndExtraEvents();
    renderHub();
    refreshBackendStatus();
  });
})(window);
