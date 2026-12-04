/**
 * 个人中心 - 账号与绑定设备弹窗 (个人中心/弹窗/账号信息弹窗.js)
 */
(function (global) {
  'use strict';
  const PC = (global.__ProfileCtx = global.__ProfileCtx || {});

  function openAccountInfoModal() {
    const p = PC.getUserProfile();
    document.getElementById('modal-title').textContent = '账号与绑定设备';
    document.getElementById('modal-subtitle').textContent = '当前平板已安全绑定至威学云学习账号';
    document.getElementById('modal-body').innerHTML = `
      <div class="rounded-[20px] bg-[#f5f6f7] p-[24px] flex flex-col gap-[16px] text-[22px] text-[#2c2d2f]">
        <div class="flex justify-between"><span class="text-[#939599]">用户 UID</span><span class="font-medium">${PC.escHtml(p.uid)}</span></div>
        <div class="flex justify-between"><span class="text-[#939599]">绑定手机号</span><span class="font-medium">${PC.escHtml(p.phone)}</span></div>
        <div class="flex justify-between"><span class="text-[#939599]">当前学习设备</span><span class="font-medium">威学100 AI学习平板 Pro</span></div>
      </div>
      <div class="mt-[28px] flex justify-end gap-[14px]">
        <button type="button" onclick="copyUidAndClose()" class="px-[28px] h-[54px] rounded-[16px] border-0 bg-[#4a7aff] text-white text-[22px] font-medium cursor-pointer">复制 UID</button>
      </div>
    `;
    document.getElementById('profile-modal-mask').classList.add('open');
  }

  function copyUidAndClose() {
    const p = PC.getUserProfile();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(p.uid).catch(() => {});
    }
    PC.closeModal();
    PC.showToast(`已复制账号标识 ${p.uid}`);
  }

  global.openAccountInfoModal = openAccountInfoModal;
  global.copyUidAndClose = copyUidAndClose;
})(window);
