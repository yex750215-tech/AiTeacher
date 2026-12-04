/**
 * 学情诊断 - 拍摄示例预览弹窗 (AI老师/学情诊断/弹窗/诊断示例弹窗.js)
 */
(function (global) {
  'use strict';
  const H = (global.__DiagCtx = global.__DiagCtx || {});
  const vp = document.getElementById('viewport-container');
  if (vp) vp.insertAdjacentHTML('beforeend', `
      <!-- ==================== 弹窗：学情诊断示例 ==================== -->
      <div id="diag-sample-modal" role="dialog" aria-modal="true" aria-labelledby="sample-modal-title">
        <div class="sample-modal-shell">
          <div class="sample-modal-card">
            <button type="button" class="sample-close-btn" id="btn-sample-close" title="关闭示例">✕</button>
            <div class="sample-title-row">
              <span class="sample-line"></span>
              <span class="sample-title" id="sample-modal-title">学情诊断</span>
              <span class="sample-line right"></span>
            </div>
            <div class="sample-sub">请拍摄清晰、完整作业或试卷，支持多页<br/>拍摄完成后AI老师帮你自动诊断薄弱点哦～</div>

            <div class="sample-sheet-stage">
              <img id="diag-sample-img" alt="学情诊断示例试卷" />
              <span class="sample-corner tl"></span>
              <span class="sample-corner tr"></span>
              <span class="sample-corner bl"></span>
              <span class="sample-corner br"></span>

              <div class="sample-float-tag t1">
                <span style="font-size:22px;">🟨</span>
                <div>
                  <div class="sft-name">从不同位置观察图形</div>
                  <span class="sft-pill warn">✦ 查漏补缺</span>
                </div>
              </div>
              <div class="sample-float-tag t2">
                <span style="font-size:22px;">🟩</span>
                <div>
                  <div class="sft-name">利用数序解决写数问题</div>
                  <span class="sft-pill ok">✦ 已掌握</span>
                </div>
              </div>
              <div class="sample-float-tag t3">
                <span style="font-size:22px;">🟥</span>
                <div>
                  <div class="sft-name">计算方法与口算</div>
                  <span class="sft-pill err">✦ 高频出错</span>
                </div>
              </div>

              <img class="sample-teacher-cutout" src="../../公共/资源/AI超级老师立绘.png" alt="AI老师" />
            </div>
          </div>
        </div>
        <button type="button" class="sample-try-btn" id="btn-sample-try">体验一下</button>
      </div>

  `);

  function openSampleModal() {
    const asset = global.DiagnosisEngine.getSampleSheetAsset('modal_preview');
    const img = H.$('diag-sample-img');
    if (img) img.src = asset.pageDataUrl;
    H.$('diag-sample-modal').classList.add('open');
  }

  function closeSampleModal() {
    H.$('diag-sample-modal').classList.remove('open');
  }


  H.openSampleModal = openSampleModal;
  H.closeSampleModal = closeSampleModal;
})(window);
