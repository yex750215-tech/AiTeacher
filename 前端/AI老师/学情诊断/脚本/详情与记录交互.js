/**
 * 学情诊断 - 查看作业详情与诊断记录列表交互 (AI老师/学情诊断/脚本/详情与记录交互.js)
 */
(function (global) {
  'use strict';
  const H = (global.__DiagCtx = global.__DiagCtx || {});

  function openHomeworkDetailView(pageIdx, qIdx) {
    if (!H.state.report || !H.state.report.homeworkPages || !H.state.report.homeworkPages.length) {
      H.showToast('暂无作业原稿详情');
      return;
    }
    H.state.detailPageIdx = typeof pageIdx === 'number' ? pageIdx : 0;
    H.state.detailQIdx = typeof qIdx === 'number' ? qIdx : 0;
    H.state.detailMethodIdx = 0;
    renderHomeworkDetailView();
    H.showView('detail');
  }

  function renderHomeworkDetailView() {
    const rep = H.state.report;
    if (!rep) return;
    const pages = rep.homeworkPages || [];
    if (!pages.length) return;
    if (H.state.detailPageIdx >= pages.length) H.state.detailPageIdx = 0;
    const page = pages[H.state.detailPageIdx];
    const qs = page.questions || [];
    if (H.state.detailQIdx >= qs.length) H.state.detailQIdx = 0;
    const q = qs[H.state.detailQIdx] || qs[0];

    // 左侧多页缩略图栏
    H.$('detail-pages-count').textContent = `已批改${pages.length}页`;
    H.$('detail-pages-rail').innerHTML = pages.map((pg, idx) => `
      <button type="button" class="detail-page-thumb ${idx === H.state.detailPageIdx ? 'active' : ''}" data-dpidx="${idx}">
        <img src="${pg.imageUrl}" alt="第${idx + 1}页" />
        <span class="detail-page-num">P${idx + 1}</span>
      </button>
    `).join('');
    H.$('detail-pages-rail').querySelectorAll('.detail-page-thumb').forEach(btn => {
      btn.addEventListener('click', () => {
        H.stopVoice();
        H.state.detailPageIdx = Number(btn.dataset.dpidx);
        H.state.detailQIdx = 0;
        H.state.detailMethodIdx = 0;
        renderHomeworkDetailView();
      });
    });

    // 中间原稿与题目红/绿定位框
    H.$('detail-paper-img').src = page.imageUrl;
    H.$('detail-boxes-layer').innerHTML = qs.map((item, idx) => {
      const b = item.box || { x: 0.06, y: 0.12 + idx * 0.2, w: 0.88, h: 0.16 };
      const cls = `detail-q-box ${item.isCorrect ? 'right' : 'wrong'} ${idx === H.state.detailQIdx ? 'active' : ''}`;
      return `
        <button type="button" class="${cls}" data-dqidx="${idx}"
          style="left:${(b.x * 100).toFixed(1)}%;top:${(b.y * 100).toFixed(1)}%;width:${(b.w * 100).toFixed(1)}%;height:${(b.h * 100).toFixed(1)}%;">
          <span class="detail-q-num">${item.index || idx + 1}</span>
          <span class="detail-q-mark">${item.isCorrect ? '✓' : '✕'}</span>
        </button>`;
    }).join('');
    H.$('detail-boxes-layer').querySelectorAll('.detail-q-box').forEach(btn => {
      btn.addEventListener('click', () => {
        H.stopVoice();
        H.state.detailQIdx = Number(btn.dataset.dqidx);
        H.state.detailMethodIdx = 0;
        renderHomeworkDetailView();
      });
    });

    H.$('detail-summary-pill').innerHTML = `✓ 批改完成！ 作答 <span class="sum-blue">${page.totalCount || qs.length}</span> 道题，错误(半对) <span class="sum-red">${page.wrongCount || 0}</span> 道题`;

    if (!q) return;
    // 右侧解析面板
    const statusPill = H.$('detail-status-pill');
    statusPill.className = 'detail-status-pill ' + (q.isCorrect ? 'right' : 'wrong');
    statusPill.textContent = q.isCorrect ? '😊 答对了' : '😟 答错了';

    const wbBtn = H.$('btn-detail-wrongbook');
    wbBtn.textContent = q.inWrongBook ? '已加入错题本' : '+ 加入错题本';
    wbBtn.classList.toggle('saved', Boolean(q.inWrongBook));

    const methods = (Array.isArray(q.methods) && q.methods.length)
      ? q.methods
      : [{ label: '结果一', title: '智能解题解析', concept: q.stem, steps: [`正确答案：${q.correctAnswer}`] }];
    if (H.state.detailMethodIdx >= methods.length) H.state.detailMethodIdx = 0;
    const curMethod = methods[H.state.detailMethodIdx];

    H.$('detail-method-tabs').innerHTML = methods.map((m, idx) =>
      `<button type="button" class="detail-method-tab ${idx === H.state.detailMethodIdx ? 'active' : ''}" data-midx="${idx}">${H.escHtml(m.label || `结果${idx + 1}`)}</button>`
    ).join('');
    H.$('detail-method-tabs').querySelectorAll('.detail-method-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        H.state.detailMethodIdx = Number(btn.dataset.midx);
        renderHomeworkDetailView();
      });
    });

    H.$('detail-question-box').innerHTML = `
      <div class="detail-stem-line">${H.escHtml(q.stem || '')}</div>
      <div class="detail-ans-compare">
        <span class="cmp-chip ${q.isCorrect ? 'ok' : 'err'}">你的作答：${H.escHtml(q.studentAnswer || '-')}</span>
        <span class="cmp-chip ok">参考答案：${H.escHtml(q.correctAnswer || '-')}</span>
      </div>
    `;

    H.$('detail-analysis-box').innerHTML = `
      <div class="detail-ana-title">${H.escHtml(curMethod.title || '答案解析')}</div>
      <div class="detail-ana-concept">${H.escHtml(curMethod.concept || '')}</div>
      <div class="detail-ana-steps">
        ${(curMethod.steps || []).map(st => `<div class="detail-ana-step">${H.escHtml(st)}</div>`).join('')}
      </div>
    `;
  }

  /* ==================== 5. 诊断记录页 (诊断记录.png + 首页 Bento 玻璃风格) ==================== */
  function openHistoryView() {
    const allRecords = global.DiagnosisEngine.loadHistory();
    const badge = H.$('history-total-badge');
    if (badge) badge.textContent = `共 ${allRecords.length} 份档案`;

    document.querySelectorAll('.hist-filter-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.hfilter === (H.state.historyFilter || 'all'));
    });

    const f = H.state.historyFilter || 'all';
    const filtered = allRecords
      .map((rec, origIdx) => ({ rec, origIdx }))
      .filter(({ rec }) => {
        if (f === 'unfinished') return Boolean(rec.unfinished);
        if (f === 'mastered') return !rec.unfinished;
        if (f === '数' || f === '语') return (rec.subjectTag || '数') === f;
        return true;
      });

    const groupMap = new Map();
    filtered.forEach(item => {
      const label = global.DiagnosisEngine.formatDateZh(item.rec.date);
      if (!groupMap.has(label)) groupMap.set(label, []);
      groupMap.get(label).push(item);
    });

    let html = '';
    groupMap.forEach((entries, dateLabel) => {
      html += `
        <div class="hist-date-group">
          <div class="hist-date-header">
            <div class="hist-date-heading">${H.escHtml(dateLabel)}</div>
            <span class="hist-date-cnt">${entries.length} 份</span>
          </div>
          <div class="hist-card-grid">
            ${entries.map(({ rec, origIdx }) => {
              const firstPage = rec.homeworkPages && rec.homeworkPages[0];
              const thumb = (firstPage && firstPage.imageUrl) || global.DiagnosisEngine.getSampleSheetAsset('weak_p1').pageDataUrl;
              const pageCnt = (rec.homeworkPages && rec.homeworkPages.length) || 1;
              const score = Math.round(Number(rec.score) || 0);
              return `
                <div class="hist-record-item" data-hidx="${origIdx}">
                  <div class="hist-card-box">
                    <img class="hist-card-img" src="${thumb}" alt="${H.escHtml(rec.title || '诊断记录')}" />
                    ${rec.unfinished ? '<span class="hist-unfinished-tag">未完成</span>' : ''}
                    <span class="hist-subj-badge">${H.escHtml(rec.subjectTag || '数')}</span>
                    <span class="hist-pages-badge">共${pageCnt}页</span>
                  </div>
                  <div class="hist-card-meta">
                    <div class="hist-card-title">${H.escHtml(rec.title || '学情诊断报告')}</div>
                    <div class="hist-card-foot">
                      <span class="hist-card-time">${H.escHtml(rec.time || '')}</span>
                      <span class="hist-card-score ${score >= 85 ? 'good' : ''}">${score}分</span>
                    </div>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>`;
    });

    const mount = H.$('history-groups-mount');
    mount.innerHTML = html || '<div style="text-align:center;color:#68758a;font-size:22px;padding:80px;">当前筛选下暂无诊断记录</div>';
    mount.querySelectorAll('.hist-record-item').forEach(card => {
      card.addEventListener('click', () => {
        const rec = allRecords[Number(card.dataset.hidx)];
        if (rec) H.openReportView(rec, { returnView: 'history' });
      });
    });
    H.showView('history');
  }


  H.openHomeworkDetailView = openHomeworkDetailView;
  H.renderHomeworkDetailView = renderHomeworkDetailView;
  H.openHistoryView = openHistoryView;
})(window);
