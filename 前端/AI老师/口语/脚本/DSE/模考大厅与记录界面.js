/**
 * DSE 全真模考选题、大厅配置与模考记录界面 (前端/AI老师/口语/脚本/DSE/模考大厅与记录界面.js)
 */
(function (global) {
  'use strict';
  const C = global.DseUi._ctx;
  const { D, $, esc, host, fmtTime, fmtBand, uiState, mpaVoiceCtrl, mpbVoiceCtrl, clearAllTimers } = C;

  const _NS = C;

  /* ==================== 3. 全真四阶段 DSE 模考选题 (#view-mock-topics) & 模考大厅 (#view-mock-lobby) ==================== */
  function renderMockTopicsScreen() {
    document.querySelectorAll('[data-mock-cat]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mockCat === uiState.mockCatFilter);
    });
    document.querySelectorAll('[data-mock-year]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mockYear === uiState.mockYearFilter);
    });

    const grid = $('mock-topics-grid');
    if (!grid) return;
    const list = C.getFilteredMockPapers(uiState.mockCatFilter, uiState.mockYearFilter);
    if ($('mock-papers-count')) {
      $('mock-papers-count').textContent = `共 ${list.length} 套历年真题`;
    }
    if (!list.length) {
      grid.innerHTML = `
        <div class="dse-empty-box" style="grid-column:1/-1;">
          <div style="font-size:24px;font-weight:700;color:#1e293b;">暂无该筛选下的历年真题</div>
          <div style="font-size:18px;color:#64748b;margin-top:8px;">请点击上方筛选条件恢复全部话题或年份，或点击右上角随机模考。</div>
        </div>`;
      return;
    }

    const mockCompletedIds = new Set(
      (D.loadMockHistory ? D.loadMockHistory() : []).map(h => h.paperId).filter(Boolean)
    );
    grid.innerHTML = list.map(p => {
      const rawSt = D.getDrillState ? D.getDrillState(`${p.id}::mock`).status : 'idle';
      const st = mockCompletedIds.has(p.id) ? 'completed' : rawSt;
      const btnCls = st === 'in_progress' ? 'is-resume' : (st === 'completed' ? 'is-done' : '');
      const btnText = st === 'in_progress' ? '继续模考' : (st === 'completed' ? '再次模考' : '开始模考');
      return `
        <div class="dse-paper-card" style="cursor:pointer;" data-pick-mock-card="${esc(p.id)}">
          <div>
            ${C.renderPaperTopHtml(p)}
            <div class="dse-paper-title-zh">${esc(p.titleZh)}</div>
            <div class="dse-paper-title-en" title="${esc(p.titleEn)}">${esc(p.titleEn)}</div>
          </div>
          <button type="button" class="mock-pick-btn ${btnCls}" data-pick-mock-paper="${esc(p.id)}">
            ${btnText}
          </button>
        </div>`;
    }).join('');

    const chooseAndProceed = (paperId) => {
      uiState.mockSelectedPaperId = paperId;
      host().showView('mock-lobby');
    };
    grid.querySelectorAll('[data-pick-mock-card]').forEach(card => {
      card.addEventListener('click', () => chooseAndProceed(card.dataset.pickMockCard));
    });
  }

  function renderMockLobbyScreen() {
    C.syncAiBadge('mock-ai-badge');
    const styleKey = ['balanced', 'domineering', 'top'].includes(uiState.mockGroupStyle)
      ? uiState.mockGroupStyle
      : 'balanced';

    document.querySelectorAll('[data-mock-pacing]').forEach(b => {
      b.classList.toggle('active', b.dataset.mockPacing === uiState.mockPacing);
    });
    document.querySelectorAll('[data-mock-style]').forEach(b => {
      b.classList.toggle('active', b.dataset.mockStyle === styleKey);
    });
  }

  /* ==================== 3.5 全真 DSE 模考记录独立页面 (#view-mock-history) ==================== */
  function renderMockHistoryScreen() {
    document.querySelectorAll('[data-mock-hist-filter]').forEach(btn => {
      btn.classList.toggle('active', (btn.dataset.mockHistFilter || 'all') === uiState.mockHistFilter);
    });

    const allHist = D.loadMockHistory ? D.loadMockHistory() : [];
    const kpiEl = $('mock-hist-kpi-grid');
    if (kpiEl) {
      let bestItem = null;
      const sums = { pronunciation: 0, communication: 0, vocabulary: 0, ideas: 0 };
      allHist.forEach(item => {
        if (!bestItem || Number(item.total28 || 0) > Number(bestItem.total28 || 0)) bestItem = item;
        const dm = item.domains || {};
        D.HKEAA_DOMAINS.forEach(d => { sums[d.key] += Number((dm[d.key] && dm[d.key].score) || 0); });
      });
      const n = allHist.length;
      const avgs = D.HKEAA_DOMAINS.map(d => ({
        key: d.key,
        zh: d.zh,
        en: d.en,
        avg: n ? Math.round(sums[d.key] / n) : 0
      }));
      const weakest = n ? avgs.slice().sort((a, b) => a.avg - b.avg)[0] : null;
      const avgStripText = n ? avgs.map(a => `${a.zh.slice(0, 2)} B${a.avg}`).join(' · ') : '暂无评分数据';
      const avgTotal = n ? Math.round(allHist.reduce((acc, r) => acc + Number(r.total28 || 0), 0) / n) : 0;

      kpiEl.innerHTML = `
        <div class="mock-hist-kpi-card">
          <div class="mock-hist-kpi-lbl">累计全真模考</div>
          <div class="mock-hist-kpi-val blue">${n} 场</div>
          <div class="mock-hist-kpi-sub">${n ? `最近场次：${esc(allHist[0].time || '刚刚')}` : '完成一次模考即自动存档'}</div>
        </div>
        <div class="mock-hist-kpi-card">
          <div class="mock-hist-kpi-lbl">最高考评等级</div>
          <div class="mock-hist-kpi-val">${bestItem ? esc(bestItem.dseLevel) : '待考'}</div>
          <div class="mock-hist-kpi-sub">${bestItem ? `最高总分 ${esc(bestItem.total28)} / 28 · ${esc(bestItem.paperCode || bestItem.paperTitle)}` : 'HKEAA 28 分制量化定级'}</div>
        </div>
        <div class="mock-hist-kpi-card">
          <div class="mock-hist-kpi-lbl">平均总分与四维 Band</div>
          <div class="mock-hist-kpi-val">${n ? `${avgTotal} / 28` : '--'}</div>
          <div class="mock-hist-kpi-sub">${esc(avgStripText)}</div>
        </div>
        <div class="mock-hist-kpi-card">
          <div class="mock-hist-kpi-lbl">下阶段冲星焦点</div>
          <div class="mock-hist-kpi-val" style="font-size:24px;color:${weakest ? '#d97706' : '#475569'};">${weakest ? esc(weakest.zh) : '保持均衡练习'}</div>
          <div class="mock-hist-kpi-sub">${weakest ? `平均 Band ${weakest.avg}/7 · ${esc(weakest.en)}` : '对标官方 0–7 四维标准'}</div>
        </div>`;
    }

    const filter = uiState.mockHistFilter || 'all';
    const list = allHist.filter(item => {
      if (filter === 'star') return /Level\s*5/i.test(String(item.dseLevel || '')) || Number(item.total28 || 0) >= 18;
      if (filter === 'authentic') return String(item.pacingLabel || '').includes('1:1');
      return true;
    });

    if ($('mock-hist-count')) {
      $('mock-hist-count').textContent = `共 ${list.length} 场模考成绩`;
    }

    const listEl = $('mock-hist-list-body');
    if (!listEl) return;
    if (!list.length) {
      listEl.innerHTML = `
        <div class="dse-empty-box" style="grid-column:1/-1;margin-top:26px;">
          <div style="font-size:26px;font-weight:700;color:#1e293b;">${allHist.length ? '该筛选条件下暂无模考记录' : '还没有全真 HKDSE Paper 4 模考成绩单'}</div>
          <div style="font-size:18.5px;color:#64748b;margin-top:10px;">挑选一套历年真题完整经历「备考 → Part A 小组 → Part B 短讲」，提交后成绩单将自动沉淀于此。</div>
          <button type="button" class="dse-btn-primary" style="margin-top:22px;" id="btn-mock-hist-go-pick">前往选择模考真题</button>
        </div>`;
      if ($('btn-mock-hist-go-pick')) {
        $('btn-mock-hist-go-pick').addEventListener('click', () => host().showView('mock-topics'));
      }
      return;
    }

    listEl.innerHTML = list.map((m, idx) => {
      const dm = m.domains || {};
      const dimsRow = [
        { k: 'pronunciation', l: '发音' },
        { k: 'communication', l: '沟通' },
        { k: 'vocabulary', l: '词汇' },
        { k: 'ideas', l: '组织' }
      ].map(d => `<span class="dse-rec-dim-pill">${d.l} B${fmtBand((dm[d.k] && dm[d.k].score) || 0)}</span>`).join('');
      const pa = m.partAStats || {};
      const pb = m.partBStats || {};
      const statsStr = `Part A 发言 ${pa.turns || 0} 轮 · 议纲 ${pa.bulletsCovered || 0}/${pa.bulletsTotal || 4} · Part B ${pb.durationSec || 0}s`;
      return `
        <div class="dse-rec-card" data-open-mock-rec="${idx}">
          <div>
            <div class="dse-rec-top">
              <div class="dse-rec-badges">
                <span class="dse-rec-mode pa">${esc(m.paperCode || 'HKDSE 真题')}</span>
                <span class="dse-rec-typechip">${esc(m.pacingLabel || '标准实战')}</span>
              </div>
              <div class="dse-rec-meta-right">
                <span class="dse-rec-time">${esc(m.time || '')}</span>
                <button type="button" class="dse-rec-del" data-del-mock-id="${esc(m.id)}" title="删除此条成绩" aria-label="删除">×</button>
              </div>
            </div>
            <div class="dse-rec-title" style="margin-top:10px;">${esc(m.paperTitle || 'HKDSE Paper 4 模考')}</div>
            ${m.paperTitleEn ? `<div style="font-size:16.5px;color:#64748b;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(m.paperTitleEn)}</div>` : ''}
          </div>
          <div class="dse-rec-score-strip">
            <div>
              <span class="dse-rec-lvl">${esc(m.dseLevel)}</span>
              <span class="dse-rec-tot">${esc(m.total28)} / 28</span>
            </div>
            <div class="dse-rec-dims">${dimsRow}</div>
          </div>
          <div class="dse-rec-foot">
            <span class="dse-rec-stats">${esc(statsStr)}</span>
            ${C.buildCompactHistTagsHtml(m)}
          </div>
        </div>`;
    }).join('');

    listEl.querySelectorAll('[data-open-mock-rec]').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-del-mock-id]')) return;
        const rep = list[Number(card.dataset.openMockRec)];
        if (rep) C.openOfficialMockReport(rep, 'mock-history');
      });
    });
    listEl.querySelectorAll('[data-del-mock-id]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (D.deleteMockHistoryItem) {
          D.deleteMockHistoryItem(btn.dataset.delMockId);
          renderMockHistoryScreen();
          host().showToast('已删除该条模考成绩记录', 1400);
        }
      });
    });
  }


  Object.assign(_NS, { renderMockTopicsScreen, renderMockLobbyScreen, renderMockHistoryScreen });
})(window);
