/**
 * AI老师 - 模块功能互动预览弹窗 (AI老师/弹窗/功能预览弹窗.js)
 */
(function (global) {
  'use strict';
  const A = (global.__AiTeacherCtx = global.__AiTeacherCtx || {});
  const vp = document.getElementById('viewport-container');
  if (vp && !document.getElementById('ai-tool-modal')) {
    vp.insertAdjacentHTML('beforeend', `
        <div id="ai-tool-modal" onclick="if(event.target === this) closeFeatureModal()">
          <div id="ai-tool-card" onclick="event.stopPropagation()">
            <div class="flex items-start justify-between gap-4">
              <div>
                <span id="tool-badge" class="inline-block px-[14px] py-[4px] rounded-full bg-[#eef4ff] text-[#3b66df] text-[16px] font-semibold mb-[10px]">AI 智慧辅导</span>
                <h3 id="tool-title" class="text-[36px] font-bold text-[#2c2d2f] m-0">一对一辅导</h3>
                <p id="tool-desc" class="mt-[8px] text-[22px] text-[#616366] m-0">选择你当前需要老师协助的学习场景，立即开启智能互动。</p>
              </div>
              <button type="button" onclick="closeFeatureModal()" class="w-[46px] h-[46px] rounded-full bg-[#f1f5f9] hover:bg-[#e2e8f0] text-[#475569] flex items-center justify-center cursor-pointer transition-all">
                <svg class="w-[22px] h-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div id="tool-prompts" class="mt-[24px] flex flex-col gap-[14px]"></div>
          </div>
        </div>
    `);
  }

function openFeatureModal(key) {
  const data = A.FEATURE_PRESETS[key];
  if (!data) return;
  const modal = document.getElementById('ai-tool-modal');
  document.getElementById('tool-badge').textContent = data.badge;
  document.getElementById('tool-title').textContent = data.title;
  document.getElementById('tool-desc').textContent = data.desc;
  const container = document.getElementById('tool-prompts');
  container.innerHTML = data.prompts.map(item => `
    <button type="button" onclick="launchAiPrompt('${item.query.replace(/'/g, "\\'")}')" class="w-full text-left px-[24px] py-[18px] rounded-[20px] bg-[#f4f7ff] hover:bg-[#e6efff] border border-[#dfe9ff] flex items-center justify-between text-[22px] text-[#2c2d2f] font-medium cursor-pointer transition-all">
      <span>${item.label}</span>
      <span class="text-[#4981ff] text-[20px] font-semibold">进入 AI助教 对话</span>
    </button>
  `).join('');
  if (modal) modal.classList.add('active');
}

function closeFeatureModal() {
  const modal = document.getElementById('ai-tool-modal');
  if (modal) modal.classList.remove('active');
}

function launchAiPrompt(query) {
  closeFeatureModal();
  if (window.TabletAIAssistant && typeof window.TabletAIAssistant.enterFullscreen === 'function') {
    window.TabletAIAssistant.enterFullscreen(query, { inputType: 'text' });
  } else {
    showToast('开启：' + query);
  }
}

  global.openFeatureModal = openFeatureModal;
  global.closeFeatureModal = closeFeatureModal;
  global.launchAiPrompt = launchAiPrompt;
})(window);
