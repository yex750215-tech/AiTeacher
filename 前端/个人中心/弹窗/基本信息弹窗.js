/**
 * 个人中心 - 基本信息与地区/学校/体系/年级/学期选择弹窗 (个人中心/弹窗/基本信息弹窗.js)
 */
(function (global) {
  'use strict';
  const PC = (global.__ProfileCtx = global.__ProfileCtx || {});

  const CHOICE_CONFIGS = {
    region: {
      title: '所在地区',
      subtitle: '用于匹配本地考纲资讯与同城学情参照',
      key: 'region',
      allowCustom: true,
      customPlaceholder: '或输入其他地区（如：香港沙田区）',
      options: ['香港九龙区', '香港港岛区', '香港新界区', '香港离岛区', '深圳市南山区', '深圳市福田区', '广州市天河区', '珠海市香洲区']
    },
    school: {
      title: '所在学校',
      subtitle: '系统将结合校内教学进度定制同步练习',
      key: 'school',
      allowCustom: true,
      customPlaceholder: '或输入就读学校全称',
      options: ['香港培桥中学', '圣保罗男女中学', '拔萃女书院', '皇仁书院', '喇沙书院', '香港真光中学']
    },
    examSystem: {
      title: '考试体系',
      subtitle: '当前仅开放香港 DSE 考试体系（小一至中六），AI助教与各助学模块均按此体系适配',
      key: 'examSystem',
      getOptions: () => (global.StudyProfile ? global.StudyProfile.EXAM_SYSTEMS.map(s => s.name) : ['香港DSE考试体系'])
    },
    grade: {
      title: '年级阶段',
      subtitle: 'AI助教、作文、口语与学情诊断将按所选 DSE 年级适配（AI助教支持向下复习，且学段内封顶最多超前 3 个年级）',
      key: 'grade',
      getOptions: () => (global.StudyProfile ? global.StudyProfile.getGradesForSystem(PC.getUserProfile().examSystem) : ['小一', '小二', '小三', '小四', '小五', '小六', '中一', '中二', '中三', '中四', '中五', '中六'])
    },
    term: {
      title: '学期属性',
      subtitle: '调整校内同步课程与阶段测验范围',
      key: 'term',
      options: ['上学期(Term1)', '下学期(Term2)', '暑期衔接班', '考前冲刺期']
    }
  };

  function openBasicInfoModal() {
    const p = PC.getUserProfile();
    const mask = document.getElementById('profile-modal-mask');
    document.getElementById('modal-title').textContent = '个人信息';
    document.getElementById('modal-subtitle').textContent = '修改昵称与性别，首页及 AI 伴学称呼将同步更新';
    document.getElementById('modal-body').innerHTML = `
      <div class="flex flex-col gap-[22px]">
        <div>
          <div class="text-[20px] text-[#616366] mb-[10px]">学生昵称</div>
          <input id="input-nickname" type="text" maxlength="12" value="${PC.escHtml(p.nickname)}"
            class="modal-input w-full h-[64px] px-[20px] rounded-[16px] bg-[#f5f6f7] border-2 border-transparent focus:border-[#4a7aff] text-[24px] text-[#2c2d2f]" />
        </div>
        <div>
          <div class="text-[20px] text-[#616366] mb-[10px]">性别</div>
          <div class="grid grid-cols-2 gap-[16px]">
            <button type="button" data-gender="女" onclick="selectGenderChip('女')"
              class="gender-chip option-chip h-[64px] rounded-[16px] text-[24px] font-medium ${p.gender === '女' ? 'active' : ''}">女</button>
            <button type="button" data-gender="男" onclick="selectGenderChip('男')"
              class="gender-chip option-chip h-[64px] rounded-[16px] text-[24px] font-medium ${p.gender === '男' ? 'active' : ''}">男</button>
          </div>
        </div>
      </div>
      <div class="mt-[30px] flex justify-end gap-[14px]">
        <button type="button" onclick="closeModal()" class="px-[28px] h-[56px] rounded-[16px] border-0 bg-[#f5f6f7] text-[#616366] text-[22px] cursor-pointer">取消</button>
        <button type="button" onclick="submitBasicInfo()" class="px-[34px] h-[56px] rounded-[16px] border-0 bg-[#4a7aff] text-white text-[22px] font-medium cursor-pointer shadow-[0_8px_18px_rgba(74,122,255,0.28)]">保存修改</button>
      </div>
    `;
    mask.dataset.pendingGender = p.gender;
    mask.classList.add('open');
  }

  function openChoiceModal(type) {
    const cfg = CHOICE_CONFIGS[type];
    if (!cfg) return false;
    const p = PC.getUserProfile();
    const optionsList = typeof cfg.getOptions === 'function' ? cfg.getOptions() : (cfg.options || []);
    document.getElementById('modal-title').textContent = cfg.title;
    document.getElementById('modal-subtitle').textContent = cfg.subtitle;
    const curVal = p[cfg.key];
    const renderOptionChip = (opt, extraClass = 'h-[68px]') => `
      <button type="button" onclick="applySimpleOption('${cfg.key}', '${opt.replace(/'/g, "\\'")}')"
        class="option-chip ${extraClass} px-[20px] rounded-[16px] text-[22px] font-medium text-left flex items-center justify-between ${curVal === opt ? 'active' : ''}">
        <span>${PC.escHtml(opt)}</span>
        ${curVal === opt ? '<span class="text-[20px]">✓</span>' : ''}
      </button>
    `;
    const isDseGradeModal = type === 'grade' && optionsList.includes('小一') && optionsList.includes('中六');
    const bodyEl = document.getElementById('modal-body');
    if (isDseGradeModal) {
      const stageGroups = [
        { label: '小学阶段（小一 ~ 小六）', items: optionsList.slice(0, 6) },
        { label: '初中阶段（中一 ~ 中三）', items: optionsList.slice(6, 9) },
        { label: '高中阶段（中四 ~ 中六 · HKDSE 考纲）', items: optionsList.slice(9, 12) }
      ];
      bodyEl.innerHTML = `
        <div class="flex flex-col gap-[16px] max-h-[640px] overflow-y-auto pr-[2px]">
          ${stageGroups.map(grp => `
            <div>
              <div class="text-[18px] font-medium text-[#939599] mb-[8px]">${PC.escHtml(grp.label)}</div>
              <div class="grid grid-cols-3 gap-[12px]">
                ${grp.items.map(opt => renderOptionChip(opt, 'h-[58px]')).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } else {
      bodyEl.innerHTML = `
        <div class="grid ${optionsList.length === 1 ? 'grid-cols-1' : 'grid-cols-2'} gap-[14px]">
          ${optionsList.map(opt => renderOptionChip(opt)).join('')}
        </div>
        ${cfg.allowCustom ? `
          <div class="mt-[18px] flex gap-[12px]">
            <input id="input-custom-field" type="text" maxlength="20" placeholder="${PC.escHtml(cfg.customPlaceholder)}"
              class="modal-input flex-1 h-[60px] px-[18px] rounded-[16px] bg-[#f5f6f7] border border-[#e5e7eb] text-[22px] text-[#2c2d2f]" />
            <button type="button" onclick="applyCustomOption('${cfg.key}')"
              class="px-[26px] h-[60px] rounded-[16px] border-0 bg-[#4a7aff] text-white text-[22px] font-medium cursor-pointer">确定</button>
          </div>
        ` : ''}
      `;
    }
    document.getElementById('profile-modal-mask').classList.add('open');
    return true;
  }

  function selectGenderChip(g) {
    document.getElementById('profile-modal-mask').dataset.pendingGender = g;
    document.querySelectorAll('.gender-chip').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.gender === g);
    });
  }

  function submitBasicInfo() {
    const val = (document.getElementById('input-nickname')?.value || '').trim();
    if (!val) {
      PC.showToast('请输入学生昵称');
      return;
    }
    const p = PC.getUserProfile();
    const g = document.getElementById('profile-modal-mask').dataset.pendingGender || p.gender;
    PC.saveProfile({ ...p, nickname: val, gender: g });
    PC.closeModal();
    PC.showToast('已更新个人信息');
  }

  function applySimpleOption(key, value) {
    const next = { ...PC.getUserProfile(), [key]: value };
    if (key === 'examSystem' && global.StudyProfile) {
      const allowedGrades = global.StudyProfile.getGradesForSystem(value);
      if (!allowedGrades.includes(next.grade)) {
        next.grade = global.StudyProfile.getDefaultGrade(value);
      }
      PC.saveProfile(next);
      PC.closeModal();
      PC.showToast(`已切换为 ${value}（年级已适配：${next.grade}）`);
      return;
    }
    PC.saveProfile(next);
    PC.closeModal();
    PC.showToast(`已更新为：${value}`);
  }

  function applyCustomOption(key) {
    const val = (document.getElementById('input-custom-field')?.value || '').trim();
    if (!val) {
      PC.showToast('请先输入内容');
      return;
    }
    PC.saveProfile({ ...PC.getUserProfile(), [key]: val });
    PC.closeModal();
    PC.showToast(`已保存：${val}`);
  }

  PC.openBasicInfoModal = openBasicInfoModal;
  PC.openChoiceModal = openChoiceModal;
  global.selectGenderChip = selectGenderChip;
  global.submitBasicInfo = submitBasicInfo;
  global.applySimpleOption = applySimpleOption;
  global.applyCustomOption = applyCustomOption;
})(window);
