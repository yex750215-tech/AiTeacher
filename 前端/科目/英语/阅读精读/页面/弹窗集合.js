/**
 * 全局弹窗与交互浮窗集合：
 * 1) AI 专属 HKDSE 精读命题工坊弹窗 (#modal-ai-gen)
 * 2) AI 自定义长难句现场剥洋葱弹窗 (#modal-custom-syntax)
 * 3) HKDSE Paper 1 考场策略锦囊弹窗 (#modal-strategy)
 * 4) 段落批注编辑弹窗 (#modal-note)
 * 5) 点词即查语境悬浮卡 (#word-popover)
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;

  screen.insertAdjacentHTML('beforeend', `
<!-- 弹窗 1：AI 定制 HKDSE 精读篇目 -->
<div class="rd-modal-mask" id="modal-ai-gen">
  <div class="rd-modal-box">
    <button type="button" class="modal-close-x" data-close-modal="modal-ai-gen">×</button>
    <div>
      <span class="rd-badge-pill purple">✨ AI 专属 Paper 1 命题工坊</span>
      <h2 style="margin:10px 0 4px;font-size:27px;color:#1e293b;">输入任何热点话题，一键生成完整 HKDSE 精读课</h2>
      <p style="margin:0;font-size:15.5px;color:#64748b;">AI 将按香港考评局标准生成 4 段地道英文长文、逐段主旨与译文、5 道多题型真题、长难句骨架与同义改写对镜，自动加入你的个人书库！</p>
    </div>

    <div class="form-field">
      <label for="ai-gen-topic">精读主题（支持中英文）</label>
      <input type="text" class="form-input" id="ai-gen-topic" placeholder="例如：启德体育园夜经济、香港慢咖啡文化、AI绘画版权争议、青少年数字排毒...">
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;" id="ai-topic-presets">
        <button type="button" class="mini-act-btn" data-topic="Kai Tak Sports Park and Hong Kong Night Economy">启德体育园夜经济</button>
        <button type="button" class="mini-act-btn" data-topic="AI Art Copyright and Young Illustrators">AI 绘画与年轻插画师</button>
        <button type="button" class="mini-act-btn" data-topic="Why Slow Coffee Bars Thrive in Busy Hong Kong">香港快节奏里的慢咖啡馆</button>
        <button type="button" class="mini-act-btn" data-topic="Microplastics in Deep Ocean Food Chains">深海微塑胶与海洋生态</button>
      </div>
    </div>

    <div class="form-field">
      <label>目标分卷与难度</label>
      <div class="chip-selector" id="ai-gen-part">
        <button type="button" class="chip-option" data-val="Part A" data-lvl="Lv 3-4">Part A 必考基础 (Lv 3-4)</button>
        <button type="button" class="chip-option" data-val="Part B1" data-lvl="Lv 4">Part B1 浅阶冲四 (Lv 4)</button>
        <button type="button" class="chip-option active" data-val="Part B2" data-lvl="Lv 5-5**">Part B2 冲星高难 (Lv 5-5**)</button>
      </div>
    </div>

    <div class="form-field">
      <label>偏好语篇文体</label>
      <div class="chip-selector" id="ai-gen-type">
        <button type="button" class="chip-option active" data-val="深度评论 Op-Ed">深度评论 Op-Ed</button>
        <button type="button" class="chip-option" data-val="专题特写 Feature">专题特写 Feature</button>
        <button type="button" class="chip-option" data-val="科普长文 Science">科普长文 Science</button>
        <button type="button" class="chip-option" data-val="文学散文 Essay">文学散文 Essay</button>
      </div>
    </div>

    <div style="display:flex;justify-content:flex-end;gap:12px;margin-top:6px;">
      <button type="button" class="rd-pill-btn" data-close-modal="modal-ai-gen">取消</button>
      <button type="button" class="rd-pill-btn purple" id="btn-submit-ai-gen">🚀 立即生成并进入五步精读</button>
    </div>
  </div>
</div>

<!-- 弹窗 2：AI 自定义长难句粘贴解剖 -->
<div class="rd-modal-mask" id="modal-custom-syntax">
  <div class="rd-modal-box">
    <button type="button" class="modal-close-x" data-close-modal="modal-custom-syntax">×</button>
    <div>
      <span class="rd-badge-pill purple">🧅 AI 自由剥洋葱拆句器</span>
      <h2 style="margin:10px 0 4px;font-size:26px;color:#1e293b;">粘贴任何让你头疼的英文长难句</h2>
      <p style="margin:0;font-size:15.5px;color:#64748b;">无论是学校真题、外刊《经济学人》还是模拟卷里的 50 词长句，一键剥出主谓宾主干、语法成分与 5** 仿写模板！</p>
    </div>

    <div class="form-field">
      <label for="custom-syntax-input">输入或粘贴英文长难句</label>
      <textarea class="q-textarea" id="custom-syntax-input" style="min-height:110px;font-family:Georgia,serif;font-size:17px;" placeholder="例如：Although digital shortcuts promise effortless revision, educators warn that bypassing the slow struggle of summarising texts quietly weakens students' analytical independence."></textarea>
    </div>

    <div style="display:flex;justify-content:flex-end;gap:12px;">
      <button type="button" class="rd-pill-btn" data-close-modal="modal-custom-syntax">取消</button>
      <button type="button" class="rd-pill-btn purple" id="btn-submit-custom-syntax">🔬 开始 AI 剥洋葱解剖</button>
    </div>
  </div>
</div>

<!-- 弹窗 3：HKDSE Paper 1 考场抢分锦囊 -->
<div class="rd-modal-mask" id="modal-strategy">
  <div class="rd-modal-box" style="width:860px;">
    <button type="button" class="modal-close-x" data-close-modal="modal-strategy">×</button>
    <div>
      <span class="rd-badge-pill">🧭 HKDSE Paper 1 官方评核与应试铁律</span>
      <h2 style="margin:10px 0 4px;font-size:26px;color:#1e293b;">考场 90 分钟高分通关锦囊</h2>
    </div>
    <div class="strategy-grid" id="strategy-modal-grid"></div>
  </div>
</div>

<!-- 弹窗 4：段落批注笔记弹窗 -->
<div class="rd-modal-mask" id="modal-note">
  <div class="rd-modal-box" style="width:620px;">
    <button type="button" class="modal-close-x" data-close-modal="modal-note">×</button>
    <div>
      <span class="rd-badge-pill amber" id="note-modal-para-tag">第 1 段批注</span>
      <h2 style="margin:10px 0 4px;font-size:24px;color:#1e293b;">记下你的段意总结、疑难或考场线索</h2>
    </div>
    <textarea class="q-textarea" id="note-modal-textarea" style="min-height:120px;" placeholder="例如：本段转折词 Yet 后面藏着 Q2 的答案，注意作者用词暗含反讽..."></textarea>
    <div style="display:flex;justify-content:flex-end;gap:10px;">
      <button type="button" class="rd-pill-btn" id="btn-delete-note">清空本段批注</button>
      <button type="button" class="rd-pill-btn primary" id="btn-save-note">💾 保存批注</button>
    </div>
  </div>
</div>

<!-- 悬浮卡：点词即查语境释义气泡 -->
<div class="word-popover" id="word-popover">
  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
    <div>
      <span id="wp-word" style="font-size:24px;font-weight:800;color:#1e293b;">serendipity</span>
      <span id="wp-ipa" style="font-size:15px;color:#2563eb;margin-left:8px;font-weight:600;">/ˌserənˈdɪpəti/</span>
    </div>
    <button type="button" id="wp-close" style="border:none;background:#f1f5f9;width:30px;height:30px;border-radius:50%;cursor:pointer;font-size:17px;">×</button>
  </div>
  <div id="wp-zh" style="font-size:16.5px;color:#1e293b;font-weight:700;">n. 偶遇之喜、意外收获</div>
  <div id="wp-syn" style="font-size:14.5px;color:#6d28d9;background:#f5f3ff;padding:7px 11px;border-radius:10px;font-weight:600;">🔄 DSE 同义替换：chance discovery, happy accident</div>
  <div id="wp-root" style="font-size:14px;color:#475569;">🌱 记忆线索：B2 科技评论高频王牌词</div>
  <div id="wp-colloc" style="font-size:14px;color:#475569;">📌 高频搭配：reclaim serendipity</div>
  <div style="display:flex;align-items:center;gap:8px;margin-top:4px;flex-wrap:wrap;">
    <button type="button" class="mini-act-btn" id="wp-speak-uk">🇬🇧 英音</button>
    <button type="button" class="mini-act-btn" id="wp-speak-us">🇺🇸 美音</button>
    <button type="button" class="mini-act-btn" id="wp-ai-deep" style="border-color:#d8b4fe;color:#6d28d9;">✨ AI 语境深解</button>
    <button type="button" class="mini-act-btn" id="wp-collect" style="margin-left:auto;background:#eff6ff;border-color:#93c5fd;color:#1d4ed8;">⭐ 收入词库</button>
  </div>
</div>
  `);
})();
