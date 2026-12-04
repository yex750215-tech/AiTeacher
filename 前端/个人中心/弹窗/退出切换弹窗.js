/**
 * 个人中心 - 退出登录与切换设备弹窗 (个人中心/弹窗/退出切换弹窗.js)
 */
(function (global) {
  'use strict';
  const PC = (global.__ProfileCtx = global.__ProfileCtx || {});

  function openLogoutModal() {
    const p = PC.getUserProfile();
    document.getElementById('modal-title').textContent = '退出登录 / 切换激活设备';
    document.getElementById('modal-subtitle').textContent = '请选择需要执行的账号与设备管理操作';
    document.getElementById('modal-body').innerHTML = `
      <div class="rounded-[20px] bg-[#f5f6f7] p-[22px] mb-[22px] flex items-center justify-between">
        <div>
          <div class="text-[22px] font-semibold text-[#2c2d2f]">当前激活设备：威学100 AI平板</div>
          <div class="text-[18px] text-[#939599] mt-[4px]">账号 ${PC.escHtml(p.uid)} · 手机号 ${PC.escHtml(p.phone)}</div>
        </div>
        <span class="px-[14px] py-[6px] rounded-full bg-[#e8f8ee] text-[#16a34a] text-[18px] font-medium">已激活</span>
      </div>
      <div class="grid grid-cols-2 gap-[16px]">
        <button type="button" onclick="handleDeviceSwitch()"
          class="h-[72px] rounded-[16px] border border-[#d6e2ff] bg-[#f4f7ff] hover:bg-[#e8efff] text-[#3563eb] text-[23px] font-medium cursor-pointer transition-colors">
          切换激活设备
        </button>
        <button type="button" onclick="handleLogoutAction()"
          class="h-[72px] rounded-[16px] border border-[#fecaca] bg-[#fff5f5] hover:bg-[#fee2e2] text-[#f7271e] text-[23px] font-medium cursor-pointer transition-colors">
          退出当前登录
        </button>
      </div>
    `;
    document.getElementById('profile-modal-mask').classList.add('open');
  }

  function handleDeviceSwitch() {
    PC.closeModal();
    PC.showToast('已打开设备激活扫码验证，当前设备保持在线');
  }

  function handleLogoutAction() {
    PC.closeModal();
    PC.showToast('已安全退出当前会话，演示环境已为你保留本地学情数据');
  }

  PC.openLogoutModal = openLogoutModal;
  global.handleDeviceSwitch = handleDeviceSwitch;
  global.handleLogoutAction = handleLogoutAction;
})(window);
