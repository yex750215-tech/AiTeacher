/**
 * 威学100 AI 灵动球与底部语音唤醒条视图 (前端/公共/AI对话/页面/灵动球与唤醒条视图.js)
 */
(function (global) {
  'use strict';
  const ctx = (global.__AiDialogCtx = global.__AiDialogCtx || {});

  // 1:1 复刻图1 球的灵动光影与双眼样式（60fps 流光渐变色块 + 眨眼微动效，各尺寸通用）
  function renderFig1OrbMarkup(uid, options) {
    const opts = options || {};
    const extraCls = [
      'fig1-orb',
      opts.listening ? 'listening' : '',
      opts.lookRight ? 'look-right' : ''
    ].filter(Boolean).join(' ');

    return `
      <div class="${extraCls}" id="${uid}">
        <div class="fig1-orb-halo"></div>
        <div class="fig1-orb-ring fig1-orb-ring-1"></div>
        <div class="fig1-orb-ring fig1-orb-ring-2"></div>
        <div class="fig1-orb-body">
          <div class="fig1-orb-fluid">
            <div class="fig1-blob fig1-blob-cyan"></div>
            <div class="fig1-blob fig1-blob-pink"></div>
            <div class="fig1-blob fig1-blob-blue"></div>
            <div class="fig1-blob fig1-blob-violet"></div>
            <div class="fig1-blob-sheen"></div>
          </div>
          <div class="fig1-orb-eyes">
            <div class="fig1-orb-eye left"></div>
            <div class="fig1-orb-eye right"></div>
          </div>
          <div class="fig1-orb-rim"></div>
        </div>
      </div>
    `;
  }


  function renderWakePillsHTML(studyCtx) {
    const prompts = typeof ctx.getWakeQuickPrompts === 'function'
      ? ctx.getWakeQuickPrompts(studyCtx)
      : ['凑十法怎么算？', '小一看图写话技巧', '自然拼读怎么学？', '帮我批改作业'];
    return prompts.map(p => `<button type="button" class="ai-wake-pill" data-prompt="${ctx.escapeHtml(p)}">${ctx.escapeHtml(p)}</button>`).join('');
  }

  function refreshWakeQuickPrompts(studyCtx) {
    const row = document.querySelector('#ai-wake-capsule .ai-wake-pills-row');
    if (row) {
      row.innerHTML = renderWakePillsHTML(studyCtx);
    }
  }

  function mountWakeLayerDOM(viewport) {
    if (!viewport) return;
    // 1. 底座球增强：添加呼吸、眨眼与语音唤醒涟漪层
    const dockOrbBtns = document.querySelectorAll(ctx.DOCK_ORB_SELECTOR);
    if (dockOrbBtns.length > 0 && !document.getElementById('ai-voice-ripple-burst')) {
      const ripple = document.createElement('div');
      ripple.id = 'ai-voice-ripple-burst';
      ripple.innerHTML = '<span></span><span></span>';
      viewport.appendChild(ripple);
    }

    // 2. 挂载图2 底部唤起层（样式严格采用图1的球 + 红框内元素）
    if (!document.getElementById('ai-wake-layer')) {
      const wakeLayer = document.createElement('div');
      wakeLayer.id = 'ai-wake-layer';
      wakeLayer.innerHTML = `
        <div class="ai-wake-ambient"></div>
        <div class="ai-wake-orb-wrap" id="ai-wake-orb" title="点击完成说话进入 AI助教">
          <div class="ai-wake-orb-float">
            ${renderFig1OrbMarkup('wakeOrb', { listening: true, lookRight: true })}
          </div>
        </div>
        <div class="ai-wake-capsule" id="ai-wake-capsule">
          <div class="ai-wake-top-row">
            <div class="ai-wake-title">
              <span id="ai-wake-prompt-text">我是 AI助教，你可以对我说</span>
            </div>
            <div class="ai-wake-wave-inline" id="ai-wake-finish-btn" title="正在倾听，说完自动进入 AI助教（点击也可立即进入）">
              <span class="ai-mini-bars">
                <span></span><span></span><span></span><span></span><span></span>
              </span>
              <span id="ai-wake-status-tip">聆听中</span>
            </div>
          </div>
          <div class="ai-wake-pills-row">
            ${renderWakePillsHTML()}
          </div>
        </div>
      `;
      viewport.appendChild(wakeLayer);
    }

  }

  ctx.renderFig1OrbMarkup = renderFig1OrbMarkup;
  ctx.refreshWakeQuickPrompts = refreshWakeQuickPrompts;
  ctx.mountWakeLayerDOM = mountWakeLayerDOM;
})(window);
