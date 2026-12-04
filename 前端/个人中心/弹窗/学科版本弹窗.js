/**
 * 个人中心 - 教材版本与选修学科弹窗 (个人中心/弹窗/学科版本弹窗.js)
 */
(function (global) {
  'use strict';
  const PC = (global.__ProfileCtx = global.__ProfileCtx || {});

  function openSubjectsModal() {
    const p = PC.getUserProfile();
    document.getElementById('modal-title').textContent = '教材版本与选修学科';
    document.getElementById('modal-subtitle').textContent = '点击切换各学科是否纳入每日AI学习规划';
    document.getElementById('modal-body').innerHTML = `
      <div id="subjects-grid" class="grid grid-cols-2 gap-[14px] max-h-[460px] overflow-y-auto pr-[4px]">
        ${p.subjects.map((sub, idx) => `
          <button type="button" onclick="toggleSubjectItem(${idx})"
            class="sub-item-btn px-[18px] py-[14px] rounded-[16px] border text-left flex items-center justify-between cursor-pointer transition-all ${sub.enabled ? 'bg-[#edf2ff] border-[#7aa2ff] text-[#2c2d2f]' : 'bg-[#f5f6f7] border-transparent text-[#939599]'}">
            <div>
              <div class="text-[22px] font-semibold">${PC.escHtml(sub.name)}</div>
              <div class="text-[16px] mt-[2px] opacity-80">${PC.escHtml(sub.edition)}</div>
            </div>
            <span class="px-[12px] py-[4px] rounded-full text-[16px] font-medium ${sub.enabled ? 'bg-[#4a7aff] text-white' : 'bg-[#e5e7eb] text-[#616366]'}">
              ${sub.enabled ? '已启用' : '未启用'}
            </span>
          </button>
        `).join('')}
      </div>
      <div class="mt-[24px] flex justify-between items-center">
        <span class="text-[20px] text-[#616366]">当前已启用 <strong id="modal-sub-count" class="text-[#4a7aff]">${p.subjects.filter(s => s.enabled).length}</strong> 个学科</span>
        <button type="button" onclick="closeModal()" class="px-[34px] h-[54px] rounded-[16px] border-0 bg-[#4a7aff] text-white text-[22px] font-medium cursor-pointer">完成</button>
      </div>
    `;
    document.getElementById('profile-modal-mask').classList.add('open');
  }

  function toggleSubjectItem(idx) {
    const p = PC.getUserProfile();
    const nextSubjects = JSON.parse(JSON.stringify(p.subjects));
    const enabledCount = nextSubjects.filter(s => s.enabled).length;
    if (nextSubjects[idx].enabled && enabledCount <= 1) {
      PC.showToast('至少保留 1 个学习学科');
      return;
    }
    nextSubjects[idx].enabled = !nextSubjects[idx].enabled;
    PC.saveProfile({ ...p, subjects: nextSubjects });
    openSubjectsModal();
  }

  PC.openSubjectsModal = openSubjectsModal;
  global.toggleSubjectItem = toggleSubjectItem;
})(window);
