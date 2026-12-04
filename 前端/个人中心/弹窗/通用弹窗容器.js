/**
 * 个人中心编辑弹窗外层容器模板 (前端/个人中心/弹窗/通用弹窗容器.js)
 */
(function () {
  'use strict';
  const root = document.querySelector('#viewport-container > div') || document.getElementById('viewport-container');
  if (!root || document.getElementById('profile-modal-mask')) return;
  root.insertAdjacentHTML('beforeend', `
    <!-- 6. 交互编辑弹窗 -->
    <div id="profile-modal-mask" onclick="if (event.target === this) closeModal()">
      <div id="profile-modal-card" onclick="event.stopPropagation()">
        <div class="flex items-center justify-between mb-[22px]">
          <div>
            <h2 id="modal-title" class="text-[30px] font-semibold text-[#2c2d2f] m-0">修改信息</h2>
            <p id="modal-subtitle" class="text-[20px] text-[#939599] mt-[6px] mb-0"></p>
          </div>
          <button type="button" onclick="closeModal()"
            class="w-[46px] h-[46px] rounded-full bg-[#f5f6f7] hover:bg-[#e5e7eb] border-0 flex items-center justify-center text-[#616366] cursor-pointer transition-colors">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div id="modal-body"></div>
      </div>
    </div>
  `);
})();
