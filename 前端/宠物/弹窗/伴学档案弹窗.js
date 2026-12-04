/**
 * 宠物 - 伴学档案弹窗 (宠物/弹窗/伴学档案弹窗.js)
 */
(function (global) {
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
    <!-- 7. 伴学档案右侧滑出弹窗 (100% 严格参考用户红框设计，采用 Gemini_Generated_Image_vdis6zvdis6zvdis 原画) -->
    <div id="dangan-modal-overlay" onclick="closeDanganModal()">
      
      <!-- 手账本弹窗容器 (位于右侧红框区域：top 140px, right 50px, w 680px, h 896px) -->
      <div id="dangan-modal-card" class="pointer-events-auto select-none" onclick="event.stopPropagation()">
        
        <!-- 手账本透明原画图 -->
        <img src="资源/弹窗/档案弹窗背景.png" alt="萌兔伴学档案" class="w-full h-full object-contain pointer-events-none">
        
        <!-- 右上角绿色关闭按钮交互热区 (精确定位在原画右上角绿叉按钮上) -->
        <button onclick="closeDanganModal()" class="absolute right-[5.5%] top-[3.8%] w-[68px] h-[68px] rounded-full cursor-pointer bg-transparent hover:bg-black/10 active:scale-90 transition-all flex items-center justify-center" title="关闭档案">
          <span class="sr-only">关闭</span>
        </button>

        <!-- “我叫兔宝 ✍️” 名字修改交互区 -->
        <div onclick="editPetName()" class="absolute left-[45%] top-[19%] px-4 py-2 rounded-xl cursor-pointer hover:bg-amber-500/10 active:scale-95 transition-all flex items-center gap-2" title="点击修改兔兔名字">
          <span class="sr-only">修改学伴名字</span>
        </div>

        <!-- 当前成长形态手账贴纸（动态跟随等级更新） -->
        <div onclick="openLevelDetail()" class="absolute left-[44%] top-[25.5%] flex flex-col items-start gap-1 cursor-pointer group" title="点击查看全部4个成长形态">
          <span id="dangan-growth-badge" class="px-3 py-1 rounded-full bg-white/92 border-2 border-amber-400 text-[#9a3412] text-[13px] font-black shadow-sm group-hover:scale-105 transition-transform">
            Lv.1 · 幼兔期（奶萌小兔）
          </span>
          <span id="dangan-growth-height" class="pl-1 text-[12px] font-bold text-[#92400e]/85">
            身高 68cm · 奶萌初见
          </span>
        </div>
      </div>
    </div>

    `);
  }
})(window);

function openDanganModal() {
  closeChangjingModal();
  closeHuobanModal();
  closeZhuangbanModal();
  closeLevelModal();
  const overlay = document.getElementById('dangan-modal-overlay');
  overlay.classList.add('active');
  speak("这是我的专属伴学档案哦，快看看我的小秘密吧！");
}

function closeDanganModal() {
  const overlay = document.getElementById('dangan-modal-overlay');
  if (overlay) overlay.classList.remove('active');
}
