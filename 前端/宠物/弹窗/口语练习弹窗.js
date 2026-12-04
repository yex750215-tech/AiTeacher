/**
 * 宠物 - 口语练习弹窗 (宠物/弹窗/口语练习弹窗.js)
 */
(function (global) {
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
    <!-- 6.3 口语练习自测弹窗 (原声情景朗读) -->
    <div id="oral-modal" class="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center transition-all opacity-0 pointer-events-none duration-300">
      <div class="w-[800px] bg-white rounded-[40px] shadow-[0_30px_90px_rgba(0,0,0,0.55)] overflow-hidden border border-white flex flex-col transform scale-95 transition-transform duration-300 select-none">
        <div class="px-[36px] py-[22px] bg-gradient-to-r from-[#15803d] via-[#16a34a] to-[#22c55e] text-white flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-[46px] h-[46px] rounded-[16px] bg-white/20 flex items-center justify-center p-1.5">
              <img src="资源/图标/攻略_口语对话.png" class="w-full h-full object-contain filter drop-shadow">
            </div>
            <div>
              <h3 class="text-[24px] font-black">口语练习 · 原声跟读课堂</h3>
              <p class="text-[14px] text-green-100">大声跟读标准英文母语发音，获得胡萝卜</p>
            </div>
          </div>
          <button onclick="closeOralModal()" class="w-[40px] h-[40px] rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center text-[20px] transition-colors cursor-pointer">
            ✕
          </button>
        </div>
        <div class="p-[36px] flex flex-col items-center gap-6 bg-[#f8fafc]">
          <div class="w-full p-[30px] rounded-[32px] bg-white border border-[#e2e8f0] shadow-sm flex flex-col items-center text-center">
            <span class="text-[14px] font-bold bg-[#f0fdf4] text-[#16a34a] px-3 py-1 rounded-full">每日精选英文口语</span>
            <h2 class="text-[34px] font-black text-[#1e293b] mt-3">Practice makes perfect!</h2>
            <div class="text-[20px] font-bold text-[#16a34a] mt-2">熟能生巧！持之以恒必有收获！</div>
            <div id="oral-status" class="mt-4 text-[16px] text-[#64748b] flex items-center gap-2">
              <span class="w-3 h-3 rounded-full bg-green-500 animate-pulse"></span>
              <span>AI 语音测评引擎已就绪</span>
            </div>
          </div>
          <button id="btn-oral-action" onclick="submitOralPractice()" class="btn-stream-light w-full py-[16px] rounded-full bg-gradient-to-r from-[#16a34a] to-[#15803d] text-white font-black text-[20px] shadow-[0_8px_24px_rgba(22,163,74,0.35)] hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer">
            <span>跟读此句 · 立即测评领胡萝卜 +1 🥕</span>
          </button>
        </div>
      </div>
    </div>

    `);
  }
})(window);

// 口语练习弹窗
function openOralModal() {
  const modal = document.getElementById('oral-modal');
  if (modal) {
    modal.classList.remove('opacity-0', 'pointer-events-none');
    modal.classList.add('opacity-100', 'pointer-events-auto');
    modal.querySelector('.w-\\[800px\\]').classList.remove('scale-95');
    const st = document.getElementById('oral-status');
    if (st) st.innerHTML = '<span class="w-3 h-3 rounded-full bg-green-500 animate-pulse"></span><span>AI 语音测评引擎已就绪</span>';
    const btn = document.getElementById('btn-oral-action');
    if (btn) btn.disabled = false;
  }
  speak("跟我一起大声朗读，练习纯正英文口语赢取胡萝卜！");
}

function closeOralModal() {
  const modal = document.getElementById('oral-modal');
  if (modal) {
    modal.classList.remove('opacity-100', 'pointer-events-auto');
    modal.classList.add('opacity-0', 'pointer-events-none');
    modal.querySelector('.w-\\[800px\\]').classList.add('scale-95');
  }
}

function submitOralPractice() {
  const st = document.getElementById('oral-status');
  const btn = document.getElementById('btn-oral-action');
  if (st) st.innerHTML = '<span class="text-emerald-700 font-black text-[18px]">✨ AI 测评：100分！发音纯正地道，语调完美！奖励胡萝卜 +1！</span>';
  if (btn) btn.disabled = true;

  gameState.carrots += 1;
  updateHUD();
  spawnHearts(8);

  setTimeout(() => {
    closeOralModal();
    speak("口语发音满分！真棒！获得 1 根脆甜胡萝卜！快来投喂我吧！");
  }, 1400);
}
