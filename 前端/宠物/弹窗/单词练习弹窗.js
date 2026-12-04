/**
 * 宠物 - 单词练习弹窗 (宠物/弹窗/单词练习弹窗.js)
 */
(function (global) {
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
    <!-- 6.2 单词练习自测弹窗 (生词闪卡趣味通关) -->
    <div id="word-modal" class="fixed inset-0 z-50 bg-black/65 backdrop-blur-md flex items-center justify-center transition-all opacity-0 pointer-events-none duration-300">
      <div class="w-[800px] bg-white rounded-[40px] shadow-[0_30px_90px_rgba(0,0,0,0.55)] overflow-hidden border border-white flex flex-col transform scale-95 transition-transform duration-300 select-none">
        <div class="px-[36px] py-[22px] bg-gradient-to-r from-[#1d4ed8] via-[#2563eb] to-[#3b82f6] text-white flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-[46px] h-[46px] rounded-[16px] bg-white/20 flex items-center justify-center p-1.5">
              <img src="资源/图标/攻略_单词记忆.png" class="w-full h-full object-contain filter drop-shadow">
            </div>
            <div>
              <h3 class="text-[24px] font-black">单词练习 · 生词闯关卡</h3>
              <p class="text-[14px] text-blue-100">熟记中高考高频词，轻松赚取胡萝卜</p>
            </div>
          </div>
          <button onclick="closeWordModal()" class="w-[40px] h-[40px] rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center text-[20px] transition-colors cursor-pointer">
            ✕
          </button>
        </div>
        <div class="p-[36px] flex flex-col items-center gap-6 bg-[#f8fafc]">
          <div class="w-full p-[30px] rounded-[32px] bg-white border border-[#e2e8f0] shadow-sm flex flex-col items-center text-center">
            <span class="text-[14px] font-bold bg-[#eff6ff] text-[#2563eb] px-3 py-1 rounded-full">中高考核心词</span>
            <h2 class="text-[44px] font-black text-[#1e293b] mt-3 tracking-wide">diligent</h2>
            <div class="text-[18px] text-[#64748b] font-mono mt-1">/ ˈdɪlɪdʒənt /</div>
            <div class="text-[22px] font-bold text-[#2563eb] mt-3">adj. 勤奋的；刻苦认真的</div>
            <p class="text-[16px] text-[#475569] mt-3 italic bg-[#f1f5f9] p-3 px-5 rounded-[20px]">
              "Practice makes a diligent student truly outstanding."
            </p>
          </div>
          <button onclick="submitWordPractice()" class="btn-stream-light w-full py-[16px] rounded-full bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] text-white font-black text-[20px] shadow-[0_8px_24px_rgba(37,99,235,0.35)] hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer">
            <span>已牢记该生词 · 领取胡萝卜 +1 🥕</span>
          </button>
        </div>
      </div>
    </div>

    `);
  }
})(window);

// 单词练习弹窗
function openWordModal() {
  const modal = document.getElementById('word-modal');
  if (modal) {
    modal.classList.remove('opacity-0', 'pointer-events-none');
    modal.classList.add('opacity-100', 'pointer-events-auto');
    modal.querySelector('.w-\\[800px\\]').classList.remove('scale-95');
  }
  speak("掌握生词即可获得脆甜胡萝卜奖励！");
}

function closeWordModal() {
  const modal = document.getElementById('word-modal');
  if (modal) {
    modal.classList.remove('opacity-100', 'pointer-events-auto');
    modal.classList.add('opacity-0', 'pointer-events-none');
    modal.querySelector('.w-\\[800px\\]').classList.add('scale-95');
  }
}

function submitWordPractice() {
  gameState.carrots += 1;
  updateHUD();
  closeWordModal();
  speak("太棒啦！成功记住新单词，奖励 1 根胡萝卜！快来投喂我吧！");
  spawnHearts(6);
}
