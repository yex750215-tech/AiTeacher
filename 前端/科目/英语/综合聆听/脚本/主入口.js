/**
 * HKDSE 综合聆听 — 全局主入口、大厅渲染、资源库筛选、视图路由与平板自适应 (脚本/主入口.js)
 */
(function (global) {
  'use strict';

  const App = (global.DseListenApp = global.DseListenApp || {});
  const L = (global.DseListenData = global.DseListenData || {});
  const $ = (id) => App.$(id);
  const esc = (s) => App.esc(s);

  function updateScale() {
    const s = Math.min((window.innerWidth - 48) / 2064, (window.innerHeight - 48) / 1264);
    document.documentElement.style.setProperty('--tablet-scale', s > 0 ? s : 1);
  }

  function switchView(viewKey) {
    App.state.view = viewKey;
    document.querySelectorAll('.lst-view').forEach((v) => v.classList.remove('active'));
    const target = $(`view-${viewKey}`);
    if (target) target.classList.add('active');
    if (viewKey === 'hub') renderHub();
    if (viewKey === 'library') renderLibrary();
  }
  App.switchView = switchView;

  function renderHub() {
    // 保留大厅状态同步入口，供视图切换时调用
  }

  function renderLibrary() {
    document.querySelectorAll('#lib-part-filters .lib-chip').forEach((b) => {
      b.classList.toggle('active', b.dataset.part === App.state.libPart);
    });
    document.querySelectorAll('#lib-cat-filters .lib-chip').forEach((b) => {
      b.classList.toggle('active', b.dataset.cat === App.state.libCat);
    });

    const all = App.getAllSets();
    const kw = String(App.state.libSearch || '').trim().toLowerCase();
    const list = all.filter((s) => {
      if (App.state.libPart === 'custom' && !s.isCustom) return false;
      if (App.state.libPart !== 'all' && App.state.libPart !== 'custom' && s.part !== App.state.libPart) return false;
      if (App.state.libCat !== '全部' && s.category !== App.state.libCat) return false;
      if (kw) {
        const hay = `${s.titleZh} ${s.titleEn} ${s.summary} ${s.accentTag} ${(s.skillsFocus || []).join(' ')}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    $('lib-cards-grid').innerHTML = list.length ? list.map((s) => {
      const isB = String(s.part).startsWith('Part B');
      const isDone = App.store.completedSetIds.includes(s.id);
      return `
        <div class="lib-card" data-open-set="${esc(s.id)}">
          <div class="lib-card-top">
            <div class="lib-badge-row">
              <span class="lib-tag ${s.isCustom ? 'ai' : (isB ? 'pb' : 'pa')}">${esc(s.taskLabel || s.part)}</span>
              <span class="lib-tag lvl">${esc(s.level)}</span>
              ${isDone ? '<span class="lib-tag done">✓ 已精听</span>' : ''}
            </div>
            <span style="font-size:14px;font-weight:700;color:#64748b;">${esc(s.yearTag || '')}</span>
          </div>
          <div>
            <div class="lib-card-title">${esc(s.titleZh)}</div>
            <div class="lib-card-en">${esc(s.titleEn)}</div>
          </div>
          <div class="lib-card-summary">${esc(s.summary)}</div>
          <div class="lib-skill-row">
            ${(s.skillsFocus || []).map((sk) => `<span class="lib-skill-pill">${esc(sk)}</span>`).join('')}
          </div>
          <div class="lib-card-foot">
            <span>🎧 ${esc(s.accentTag)} · ${esc(s.durationLabel)}</span>
            <span class="lib-card-cta">${isB ? '进入双源实战 →' : '开始五步精听 →'}</span>
          </div>
        </div>`;
    }).join('') : `
      <div style="grid-column:1/-1;text-align:center;padding:64px 20px;background:rgba(255,255,255,.8);border-radius:24px;">
        <div style="font-size:22px;font-weight:700;color:#334155;">暂无匹配的精听套题</div>
        <div style="font-size:16px;color:#64748b;margin:8px 0 16px;">你可以清空筛选条件，或让 AI 现场为你定制一套专属 HKDSE 精听课！</div>
        <button type="button" class="lst-pill-btn purple" id="btn-empty-ai-gen">✨ 立即 AI 定制命题</button>
      </div>`;
  }

  function openSetById(id) {
    const s = App.getSetById(id);
    if (!s) return;
    if (String(s.part).startsWith('Part B')) {
      App.openPartBStudio(s);
    } else {
      App.openStudioWithSet(s);
    }
  }

  async function refreshBackendStatus() {
    if (global.AiBridge && typeof global.AiBridge.checkHealth === 'function') {
      const h = await global.AiBridge.checkHealth(true);
      App.state.aiOnline = Boolean(h && h.online);
      App.state.ttsAvailable = Boolean(h && h.ttsAvailable);
    }
    const pill = $('hub-ai-status');
    if (pill) {
      pill.classList.toggle('online', App.state.aiOnline);
      pill.innerHTML = App.state.aiOnline
        ? '<span class="dot"></span>微软多口音神经语音 + AI 教练在线'
        : '<span class="dot"></span>离线全功能精听引擎就绪';
    }
  }

  function bindGlobalNavigation() {
    // 返回英语科目页
    $('btn-back-english').addEventListener('click', () => {
      App.AudioEngine.stopPlayback();
      App.AudioEngine.setFmNoise(false);
      const scr = $('tablet-screen');
      if (scr) scr.classList.add('page-leaving');
      setTimeout(() => { window.location.href = '../index.html'; }, 150);
    });

    // 大厅四大核心入口卡片
    $('card-mode-parta').addEventListener('click', () => {
      App.state.libPart = 'Part A';
      App.state.libCat = '全部';
      switchView('library');
    });
    $('card-mode-partb').addEventListener('click', () => App.openPartBStudio(L.PART_B_SETS[0]));
    $('card-mode-drills').addEventListener('click', () => App.openDrillsView('blitz'));
    $('card-mode-vocab').addEventListener('click', () => App.openVocabView());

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
      const card = e.target.closest('[data-open-set]');
      if (card) openSetById(card.dataset.openSet);
    });

    // 考场音效预设弹窗
    $('btn-close-acoustic').addEventListener('click', () => $('modal-acoustic').classList.remove('open'));
    $('btn-modal-toggle-fm').addEventListener('click', () => {
      App.AudioEngine.setFmNoise(!App.state.fmNoiseOn);
      App.showToast(App.state.fmNoiseOn ? '📻 已开启考场收音机 FM 底噪' : '已关闭考场 FM 底噪');
    });
    $('btn-modal-play-chime').addEventListener('click', () => {
      App.AudioEngine.playExamChime();
      App.showToast('🔔 正在试听 HKDSE 考场提示音');
    });

    // 点击遮罩关闭弹窗
    ['modal-ai-gen', 'modal-acoustic'].forEach((mid) => {
      $(mid).addEventListener('click', (e) => {
        if (e.target.id === mid) $(mid).classList.remove('open');
      });
    });
  }

  window.addEventListener('resize', updateScale);
  window.addEventListener('DOMContentLoaded', () => {
    updateScale();
    bindGlobalNavigation();
    App.bindStudioEvents();
    App.bindPartBEvents();
    App.bindDrillsVocabReportEvents();
    renderHub();
    refreshBackendStatus();
  });
})(window);
