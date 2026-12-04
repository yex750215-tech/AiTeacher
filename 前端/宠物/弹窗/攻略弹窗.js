/**
 * 宠物 - 攻略任务弹窗 (宠物/弹窗/攻略弹窗.js)
 */
(function (global) {
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
    <!-- 6.1 攻略右侧滑出弹窗 (严格按照图2红框右侧位置与布局，底板采用 Gemini_Generated_Image_ai3hsbai3hsbai3h，包含题目练习、单词练习、口语练习三大任务) -->
    <div id="gonglue-modal-overlay" onclick="closeGonglueModal()">
      
      <!-- 手账木质便签弹窗卡片 (严格还原图2红框位置：靠右侧浮现，避让居中萌兔主角与顶部HUD) -->
      <div id="gonglue-modal-card" class="pointer-events-auto select-none" onclick="event.stopPropagation()">
        
        <!-- 底板原画 (来自 挡板/Gemini_Generated_Image_ai3hsbai3hsbai3h.jpg，已精细扣图去底) -->
        <img src="资源/弹窗/攻略弹窗背景.png" alt="伴学攻略做任务" class="w-full h-full object-contain pointer-events-none drop-shadow-2xl">
        
        <!-- 右上角绿色关闭按钮交互热区 (精确定位在底板右上角绿叉按钮上) -->
        <button onclick="closeGonglueModal()" class="absolute right-[4.3%] top-[5.9%] w-[58px] h-[58px] rounded-full cursor-pointer bg-transparent hover:bg-black/15 active:scale-90 transition-all flex items-center justify-center z-10" title="关闭攻略">
          <span class="sr-only">关闭</span>
        </button>

        <!-- 任务列表容器 (精确嵌入在便签纸中央：top 140px, bottom 50px, left 52px, right 48px) -->
        <div class="absolute top-[140px] bottom-[50px] left-[52px] right-[48px] pointer-events-auto flex flex-col justify-between py-2 overflow-hidden">
          
          <div class="flex flex-col gap-[20px] w-full">
            <!-- 1. 题目练习 -->
            <div class="p-[14px] px-[18px] rounded-[24px] bg-white/75 hover:bg-white/95 border border-[#e8d5b5]/80 shadow-[0_4px_14px_rgba(180,120,60,0.08)] hover:shadow-[0_6px_20px_rgba(180,120,60,0.15)] transition-all flex items-center justify-between gap-[14px] group">
              <div class="flex items-center gap-[16px]">
                <div class="w-[72px] h-[72px] rounded-[20px] bg-gradient-to-br from-[#fff1f2] to-[#ffe4e6] border border-[#fecdd3] flex items-center justify-center p-1.5 shadow-inner flex-shrink-0 group-hover:scale-105 transition-transform">
                  <img src="资源/图标/攻略_趣味问答.png" alt="题目练习" class="w-full h-full object-contain filter drop-shadow">
                </div>
                <div class="flex flex-col gap-1">
                  <div class="flex items-center gap-2">
                    <h4 class="text-[20px] font-black text-[#5c3a21]">题目练习</h4>
                    <span class="text-[12px] font-black text-[#ea580c] flex items-center bg-[#fff7ed] px-1.5 py-0.5 rounded-full border border-[#fed7aa]">
                      <img src="资源/萌兔/胡萝卜道具.png" class="w-[14px] h-[14px] object-contain">
                    </span>
                  </div>
                  <p class="text-[13px] text-[#8c5a32] font-medium">每日巩固课内题目，答对得胡萝卜</p>
                </div>
              </div>
              <button onclick="startPracticeFromGonglue('quiz')" class="btn-stream-light flex-shrink-0 px-[24px] py-[10px] rounded-full bg-gradient-to-r from-[#ff9800] via-[#fb8c00] to-[#f57c00] text-white text-[16px] font-black tracking-wide shadow-[0_4px_12px_rgba(245,124,0,0.35)] hover:scale-105 active:scale-95 transition-all cursor-pointer">
                <span>去完成</span>
              </button>
            </div>

            <!-- 2. 单词练习 -->
            <div class="p-[14px] px-[18px] rounded-[24px] bg-white/75 hover:bg-white/95 border border-[#e8d5b5]/80 shadow-[0_4px_14px_rgba(180,120,60,0.08)] hover:shadow-[0_6px_20px_rgba(180,120,60,0.15)] transition-all flex items-center justify-between gap-[14px] group">
              <div class="flex items-center gap-[16px]">
                <div class="w-[72px] h-[72px] rounded-[20px] bg-gradient-to-br from-[#eff6ff] to-[#dbeafe] border border-[#bfdbfe] flex items-center justify-center p-1.5 shadow-inner flex-shrink-0 group-hover:scale-105 transition-transform">
                  <img src="资源/图标/攻略_单词记忆.png" alt="单词练习" class="w-full h-full object-contain filter drop-shadow">
                </div>
                <div class="flex flex-col gap-1">
                  <div class="flex items-center gap-2">
                    <h4 class="text-[20px] font-black text-[#5c3a21]">单词练习</h4>
                    <span class="text-[12px] font-black text-[#ea580c] flex items-center bg-[#fff7ed] px-1.5 py-0.5 rounded-full border border-[#fed7aa]">
                      <img src="资源/萌兔/胡萝卜道具.png" class="w-[14px] h-[14px] object-contain">
                    </span>
                  </div>
                  <p class="text-[13px] text-[#8c5a32] font-medium">趣味生词闪卡闯关，通关得胡萝卜</p>
                </div>
              </div>
              <button onclick="startPracticeFromGonglue('word')" class="btn-stream-light flex-shrink-0 px-[24px] py-[10px] rounded-full bg-gradient-to-r from-[#ff9800] via-[#fb8c00] to-[#f57c00] text-white text-[16px] font-black tracking-wide shadow-[0_4px_12px_rgba(245,124,0,0.35)] hover:scale-105 active:scale-95 transition-all cursor-pointer">
                <span>去完成</span>
              </button>
            </div>

            <!-- 3. 口语练习 -->
            <div class="p-[14px] px-[18px] rounded-[24px] bg-white/75 hover:bg-white/95 border border-[#e8d5b5]/80 shadow-[0_4px_14px_rgba(180,120,60,0.08)] hover:shadow-[0_6px_20px_rgba(180,120,60,0.15)] transition-all flex items-center justify-between gap-[14px] group">
              <div class="flex items-center gap-[16px]">
                <div class="w-[72px] h-[72px] rounded-[20px] bg-gradient-to-br from-[#f0fdf4] to-[#dcfce7] border border-[#bbf7d0] flex items-center justify-center p-1.5 shadow-inner flex-shrink-0 group-hover:scale-105 transition-transform">
                  <img src="资源/图标/攻略_口语对话.png" alt="口语练习" class="w-full h-full object-contain filter drop-shadow">
                </div>
                <div class="flex flex-col gap-1">
                  <div class="flex items-center gap-2">
                    <h4 class="text-[20px] font-black text-[#5c3a21]">口语练习</h4>
                    <span class="text-[12px] font-black text-[#ea580c] flex items-center bg-[#fff7ed] px-1.5 py-0.5 rounded-full border border-[#fed7aa]">
                      <img src="资源/萌兔/胡萝卜道具.png" class="w-[14px] h-[14px] object-contain">
                    </span>
                  </div>
                  <p class="text-[13px] text-[#8c5a32] font-medium">纯正英文原声朗读，开口得胡萝卜</p>
                </div>
              </div>
              <button onclick="startPracticeFromGonglue('oral')" class="btn-stream-light flex-shrink-0 px-[24px] py-[10px] rounded-full bg-gradient-to-r from-[#ff9800] via-[#fb8c00] to-[#f57c00] text-white text-[16px] font-black tracking-wide shadow-[0_4px_12px_rgba(245,124,0,0.35)] hover:scale-105 active:scale-95 transition-all cursor-pointer">
                <span>去完成</span>
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>

    `);
  }
})(window);

// 攻略弹窗与各科任务练习逻辑 (严格参考图2右侧手账便签布局：题目练习、单词练习、口语练习)
function openGonglueModal() {
  closeDanganModal();
  closeChangjingModal();
  closeHuobanModal();
  closeZhuangbanModal();
  closeLevelModal();
  closeQuizModal();
  closeWordModal();
  closeOralModal();
  closeVoiceChatModal();

  const overlay = document.getElementById('gonglue-modal-overlay');
  if (overlay) overlay.classList.add('active');
  speak("做任务练习就能赚到好吃的胡萝卜啦，一起冲！");
}

function closeGonglueModal() {
  const overlay = document.getElementById('gonglue-modal-overlay');
  if (overlay) overlay.classList.remove('active');
}

function startPracticeFromGonglue(type) {
  closeGonglueModal();
  if (type === 'quiz') {
    openQuizModal();
  } else if (type === 'word') {
    openWordModal();
  } else if (type === 'oral') {
    openOralModal();
  }
}
