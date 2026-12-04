/**
 * 全局弹窗集合：
 * 1) AI 定制 HKDSE 精听命题弹窗 (#modal-ai-gen)
 * 2) 考场声学预设与快捷说明弹窗 (#modal-acoustic)
 * 3) 点词查词 & 收录耳盲词悬浮卡 (#word-popover)
 */
(function () {
  'use strict';
  const screen = document.getElementById('tablet-screen');
  if (!screen) return;

  screen.insertAdjacentHTML('beforeend', `
<!-- 弹窗 1：AI 定制 DSE 精听命题 -->
<div class="lst-modal-mask" id="modal-ai-gen">
  <div class="lst-modal-box">
    <button type="button" class="modal-close-x" id="btn-close-ai-gen">×</button>
    <div>
      <span class="lst-breadcrumb-pill" style="background:#f3e8ff;border-color:#d8b4fe;color:#6d28d9;">✨ AI 专属命题工坊</span>
      <h2 style="margin:10px 0 4px;font-size:28px;color:#1e293b;">一键生成你的专属 HKDSE 精听课</h2>
      <p style="margin:0;font-size:16px;color:#64748b;">输入任何香港生活/热点/薄弱话题，AI 自动编写多角色剧本、埋入改口陷阱与音变解析，并即刻用多口音神经语音合成播讲！</p>
    </div>

    <div class="form-field">
      <label for="ai-gen-topic">精听主题（支持中英文）</label>
      <input type="text" class="form-input" id="ai-gen-topic" placeholder="例如：启德体育园青年音乐节、中环海滨无人机表演、中学生睡眠调研...">
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;" id="ai-topic-presets">
        <button type="button" class="mini-icon-btn" data-topic="Kai Tak Sports Park Youth Music Festival">启德体育园青年音乐节</button>
        <button type="button" class="mini-icon-btn" data-topic="Hong Kong Plastic Cutlery Ban & Campus Canteen">走塑政策与校园饭堂</button>
        <button type="button" class="mini-icon-btn" data-topic="Cross-border High-Speed Rail Weekend Trips">高铁周末湾区研学</button>
        <button type="button" class="mini-icon-btn" data-topic="AI Study Apps & Teen Sleep Quality">AI工具与青少年睡眠</button>
      </div>
    </div>

    <div class="form-field">
      <label>目标难度等级</label>
      <div class="chip-selector" id="ai-gen-level">
        <button type="button" class="chip-option" data-val="Lv 3-4">Lv 3-4 基础稳固</button>
        <button type="button" class="chip-option active" data-val="Lv 4-5">Lv 4-5 进阶提分</button>
        <button type="button" class="chip-option" data-val="Lv 5*-5**">Lv 5*-5** 冲星高难</button>
      </div>
    </div>

    <div class="form-field">
      <label>考场口音组合</label>
      <div class="chip-selector" id="ai-gen-accent">
        <button type="button" class="chip-option active" data-val="HK+UK 考场混音">🇭🇰+🇬🇧 港音+英音</button>
        <button type="button" class="chip-option" data-val="UK+AU 多元高难">🇬🇧+🇦🇺 英音+澳音</button>
        <button type="button" class="chip-option" data-val="US+HK 国际访谈">🇺🇸+🇭🇰 美音+港音</button>
      </div>
    </div>

    <div style="display:flex;justify-content:flex-end;gap:12px;margin-top:6px;">
      <button type="button" class="lst-pill-btn" id="btn-cancel-ai-gen">取消</button>
      <button type="button" class="lst-pill-btn purple" id="btn-submit-ai-gen">🚀 立即生成并进入精听</button>
    </div>
  </div>
</div>

<!-- 弹窗 2：考场声学预设与快捷键指南 -->
<div class="lst-modal-mask" id="modal-acoustic">
  <div class="lst-modal-box" style="width:660px;">
    <button type="button" class="modal-close-x" id="btn-close-acoustic">×</button>
    <div>
      <span class="lst-breadcrumb-pill">📻 HKDSE 考场声学模拟器</span>
      <h2 style="margin:10px 0 4px;font-size:26px;color:#1e293b;">提前适应香港考场红白收音机广播环境</h2>
      <p style="margin:0;font-size:15.5px;color:#64748b;">真实 DSE Paper 3 考试采用考场电台 FM 广播接收，开启后将用 Web Audio 实时叠加柔和 FM 底噪，锻炼抗干扰专注力。</p>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
      <div class="clinic-item" style="background:#f8fbff;">
        <div style="font-weight:700;color:#1e293b;margin-bottom:6px;">📻 收音机 FM 环境底噪</div>
        <p style="margin:0 0 10px;font-size:14.5px;color:#64748b;">还原考场轻度电流声与播报空间感</p>
        <button type="button" class="lst-pill-btn soft-amber" id="btn-modal-toggle-fm" style="height:40px;font-size:15px;">切换 FM 考场底噪</button>
      </div>
      <div class="clinic-item" style="background:#f8fbff;">
        <div style="font-weight:700;color:#1e293b;margin-bottom:6px;">🔔 考场开考提示乐</div>
        <p style="margin:0 0 10px;font-size:14.5px;color:#64748b;">模拟 HKEAA 听题准备倒数与提示铃声</p>
        <button type="button" class="lst-pill-btn soft-blue" id="btn-modal-play-chime" style="height:40px;font-size:15px;">试听考场提示音</button>
      </div>
    </div>

    <div class="clinic-item" style="background:#fffdf8;">
      <div style="font-weight:700;color:#1e293b;margin-bottom:6px;">⌨️ 精听高效快捷键（外接键盘 / 电脑预览通用）</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:15px;color:#475569;">
        <div><b>Space</b>：播放 / 暂停</div>
        <div><b>[ / ]</b>：切换上一句 / 下一句</div>
        <div><b>R</b>：立即重播当前句</div>
        <div><b>L</b>：开关单句循环精听</div>
      </div>
    </div>
  </div>
</div>

<!-- 悬浮卡：点词查词 & 收录耳盲词本 -->
<div class="word-popover" id="word-popover">
  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
    <div>
      <span id="wp-word" style="font-size:24px;font-weight:800;color:#1e293b;">refundable</span>
      <span id="wp-ipa" style="font-size:15px;color:#2563eb;margin-left:8px;font-weight:600;">/rɪˈfʌndəbl/</span>
    </div>
    <button type="button" id="wp-close" style="border:none;background:#f1f5f9;width:30px;height:30px;border-radius:50%;cursor:pointer;font-size:17px;">×</button>
  </div>
  <div id="wp-zh" style="font-size:16.5px;color:#334155;font-weight:600;">adj. 可退还的</div>
  <div id="wp-confuse" style="font-size:14.5px;color:#be123c;background:#fff1f2;padding:7px 11px;border-radius:10px;">⚠️ 易混近音词：refusal</div>
  <div id="wp-colloc" style="font-size:14.5px;color:#475569;">📌 DSE 搭配：fully refundable deposit</div>
  <div style="display:flex;align-items:center;gap:8px;margin-top:4px;">
    <button type="button" class="mini-icon-btn" id="wp-speak-uk">🇬🇧 英音朗读</button>
    <button type="button" class="mini-icon-btn" id="wp-speak-us">🇺🇸 美音朗读</button>
    <button type="button" class="mini-icon-btn clinic" id="wp-add-blind" style="margin-left:auto;">⭐ 加入耳盲本</button>
  </div>
</div>
  `);
})();
