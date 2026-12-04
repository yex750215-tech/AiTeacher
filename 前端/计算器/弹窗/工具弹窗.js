/**
 * CASIO fx-50FH II 程序编辑弹窗模块 (前端/计算器/弹窗/工具弹窗.js)
 * 仅在用户按下机身上的 SHIFT + Prog (PRGM) 或 SHIFT + P1–P4 时弹出
 */
(function (global) {
  'use strict';
  const C = (global.__CalcCtx = global.__CalcCtx || {});

  function escapeHtml(str) {
    if (global.TabletCore && typeof global.TabletCore.escapeHtml === 'function') {
      return global.TabletCore.escapeHtml(str);
    }
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function closeCalcModal() {
    const mask = document.getElementById('calc-modal-mask');
    if (mask) mask.classList.remove('open');
  }

  function calcTotalBytes(programs) {
    const ProgEngine = global.FX50ProgramEngine;
    if (!ProgEngine || !Array.isArray(programs)) return 0;
    return programs.reduce((sum, p) => sum + ProgEngine.estimateCasioBytes(p.code || ''), 0);
  }

  function openProgramEditModal(slotIdx, programs, onSave, onReset, onRun) {
    const mask = document.getElementById('calc-modal-mask');
    const dialog = document.getElementById('calc-modal-dialog');
    if (!mask || !dialog || !Array.isArray(programs)) return;

    let currentSlot = Math.max(0, Math.min(3, Number(slotIdx) || 0));
    const draftList = programs.map((p) => ({ ...p }));

    function render() {
      const prog = draftList[currentSlot] || { id: `P${currentSlot + 1}`, name: '', mode: 'COMP', code: '' };
      const ProgEngine = global.FX50ProgramEngine;
      const maxBytes = ProgEngine ? ProgEngine.MAX_MEMORY_BYTES : 680;
      const slotBytes = ProgEngine ? ProgEngine.estimateCasioBytes(prog.code || '') : (prog.code || '').length;
      const totalBytes = calcTotalBytes(draftList);

      dialog.innerHTML = `
        <div class="calc-modal-header">
          <div>
            <h2>CASIO fx-50FH II 程序编辑器 (PRGM)</h2>
            <div id="prog-modal-bytes-info" style="font-size:15px;color:#64748b;margin-top:4px;">
              当前 P${currentSlot + 1} 占用 ${slotBytes} Bytes · P1–P4 总占用 ${totalBytes} / ${maxBytes} Bytes
            </div>
          </div>
          <button type="button" class="calc-modal-close" id="btn-modal-close">×</button>
        </div>
        <div class="calc-modal-body">
          <div class="prog-modal-tabs">
            <div class="prog-modal-slot-list">
              ${[0, 1, 2, 3].map((idx) => `
                <button type="button" class="prog-modal-pill ${idx === currentSlot ? 'active' : ''}" data-modal-slot="${idx}">
                  P${idx + 1}
                </button>
              `).join('')}
            </div>
            <div class="prog-modal-slot-list">
              <button type="button" class="prog-modal-pill ${prog.mode !== 'CMPLX' ? 'active' : ''}" data-modal-mode="COMP">COMP 实数</button>
              <button type="button" class="prog-modal-pill ${prog.mode === 'CMPLX' ? 'active' : ''}" data-modal-mode="CMPLX">CMPLX 复数</button>
            </div>
          </div>

          <div class="prog-modal-field">
            <label for="modal-prog-name">程序名称</label>
            <input type="text" id="modal-prog-name" value="${escapeHtml(prog.name || '')}" placeholder="例如：一元二次方程">
          </div>

          <div class="prog-modal-field">
            <label for="modal-prog-code">Casio 类 BASIC 代码（支持 ?→A、表达式→B、◢、⇒、Lbl/Goto/Stop）</label>
            <textarea id="modal-prog-code" rows="9" spellcheck="false">${escapeHtml(prog.code || '')}</textarea>
          </div>

          <div class="prog-modal-actions">
            <div style="display:flex;gap:10px;">
              <button type="button" class="prog-modal-btn-secondary" id="btn-modal-prog-reset">恢复默认 P${currentSlot + 1}</button>
            </div>
            <div style="display:flex;gap:10px;">
              <button type="button" class="prog-modal-btn-secondary" id="btn-modal-prog-save">保存</button>
              <button type="button" class="prog-modal-btn-primary" id="btn-modal-prog-run">保存并在机身运行</button>
            </div>
          </div>
        </div>
      `;

      const nameEl = document.getElementById('modal-prog-name');
      const codeEl = document.getElementById('modal-prog-code');
      const bytesInfoEl = document.getElementById('prog-modal-bytes-info');

      function syncDraft() {
        draftList[currentSlot].name = nameEl ? nameEl.value : draftList[currentSlot].name;
        draftList[currentSlot].code = codeEl ? codeEl.value : draftList[currentSlot].code;
        if (bytesInfoEl && ProgEngine) {
          const sB = ProgEngine.estimateCasioBytes(draftList[currentSlot].code || '');
          const tB = calcTotalBytes(draftList);
          bytesInfoEl.textContent = `当前 P${currentSlot + 1} 占用 ${sB} Bytes · P1–P4 总占用 ${tB} / ${maxBytes} Bytes`;
        }
      }

      nameEl?.addEventListener('input', syncDraft);
      codeEl?.addEventListener('input', syncDraft);

      document.getElementById('btn-modal-close')?.addEventListener('click', closeCalcModal);
      dialog.querySelectorAll('[data-modal-slot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          syncDraft();
          currentSlot = Number(btn.getAttribute('data-modal-slot'));
          render();
        });
      });
      dialog.querySelectorAll('[data-modal-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          syncDraft();
          draftList[currentSlot].mode = btn.getAttribute('data-modal-mode');
          render();
        });
      });

      document.getElementById('btn-modal-prog-reset')?.addEventListener('click', () => {
        if (typeof onReset === 'function') {
          const resetProg = onReset(currentSlot);
          if (resetProg) draftList[currentSlot] = { ...resetProg };
          render();
        }
      });

      document.getElementById('btn-modal-prog-save')?.addEventListener('click', () => {
        syncDraft();
        if (typeof onSave === 'function') onSave(currentSlot, draftList[currentSlot]);
        closeCalcModal();
      });

      document.getElementById('btn-modal-prog-run')?.addEventListener('click', () => {
        syncDraft();
        if (typeof onSave === 'function') onSave(currentSlot, draftList[currentSlot]);
        closeCalcModal();
        if (typeof onRun === 'function') onRun(currentSlot);
      });
    }

    render();
    mask.classList.add('open');
  }

  const maskEl = document.getElementById('calc-modal-mask');
  if (maskEl) {
    maskEl.addEventListener('click', (e) => {
      if (e.target === maskEl) closeCalcModal();
    });
  }

  C.openProgramEditModal = openProgramEditModal;
  C.closeCalcModal = closeCalcModal;
})(window);
