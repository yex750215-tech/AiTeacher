(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;
  screen.insertAdjacentHTML('beforeend', `
<!-- ==================== 弹窗：选择难度 (#modal-daily-difficulty) ==================== -->
<div id="modal-daily-difficulty" class="spk-modal-mask">
  <div class="diff-modal-box">
    <div style="text-align:center;font-size:28px;font-weight:700;color:#1e293b;">选择难度</div>
    <div id="diff-cards-row" class="diff-cards-row"></div>
    <div class="diff-footer">
      <button type="button" id="btn-diff-cancel" class="diff-btn-cancel">取消</button>
      <button type="button" id="btn-diff-save" class="diff-btn-save">保存</button>
    </div>
  </div>
</div>

<!-- ==================== 弹窗：AI 定制命题 ==================== -->
<div id="modal-dse-custom" class="spk-modal-mask">
  <div class="spk-modal-box" style="width:700px;text-align:left;padding:30px 34px;border-radius:30px;">
    <div style="font-size:24px;font-weight:700;color:#2c2d2f;margin-bottom:8px;">AI 定制 HKDSE Paper 4 仿真考卷</div>
    <div style="font-size:15.5px;color:#616366;margin-bottom:18px;">输入任意香港社会、校园或科技议题，AI 考官即时生成英文阅读材料、4 项小组提纲与 Part B 短讲考题。</div>
    <input id="dse-custom-topic-input" type="text" style="width:100%;height:54px;border-radius:16px;border:1.5px solid #dbe7fe;background:#f6f9ff;padding:0 18px;font-size:18px;outline:none;" placeholder="例如：Pet-Friendly MTR / Night Economy in HK / 校园无作业日..." />
    <div style="display:flex;gap:14px;margin-top:22px;">
      <button type="button" id="btn-cancel-custom-paper" style="flex:1;height:52px;border-radius:999px;border:none;background:#f1f5f9;color:#526075;font-size:17.5px;font-weight:600;cursor:pointer;">取消</button>
      <button type="button" id="btn-confirm-custom-paper" class="dse-btn-primary" style="flex:1.5;height:52px;">AI 生成并开始练习 →</button>
    </div>
  </div>
</div>



<!-- Toast -->
<div id="spk-toast" style="position:absolute;left:50%;bottom:110px;transform:translateX(-50%);background:rgba(15,23,42,.86);color:#fff;padding:12px 28px;border-radius:999px;font-size:21px;font-weight:600;display:none;z-index:300;box-shadow:0 10px 26px rgba(0,0,0,.22);"></div>
  `);
})();
