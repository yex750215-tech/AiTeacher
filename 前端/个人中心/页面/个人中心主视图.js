/**
 * 个人中心主页面视图模板 (前端/个人中心/页面/个人中心主视图.js)
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;
  vp.innerHTML = `
      <div class="relative size-full bg-[#dfe5f2]" data-node-id="129:2" data-name="个人中心">

        <!-- 1. 背景层 (129:3) -->
        <img alt="" class="absolute inset-0 w-[2000px] h-[1200px] max-w-none pointer-events-none select-none object-cover" data-node-id="129:3" src="资源/个人中心背景.png" />

        <!-- 2. 顶部导航栏 (129:13) -->
        <header class="absolute left-0 top-[48px] w-[2000px] h-[88px] z-20" data-node-id="129:13">
          <!-- 左上返回首页圆形按钮 (129:15: left:48, top:49 relative to screen => top:1 inside 48px header) -->
          <button type="button" id="btn-home-back" onclick="goBackHome()" title="返回首页"
            class="home-circle-btn absolute left-[48px] top-[1px] size-[88px] rounded-full bg-white flex items-center justify-center border-0"
            data-node-id="129:15">
            <img alt="首页" class="w-[36px] h-[40px] object-contain pointer-events-none" src="资源/首页图标.svg" />
          </button>

          <!-- 居中标题：个人中心 (129:14: top:70 relative to screen => top:22 inside 48px header) -->
          <h1 class="absolute left-1/2 -translate-x-1/2 top-[22px] text-[36px] font-semibold leading-[44px] text-[#2c2d2f] m-0 whitespace-nowrap" data-node-id="129:14">
            个人中心
          </h1>

          <!-- 右上账号与手机号信息 (129:18: right:48px, top:76 relative to screen => top:28 inside header) -->
          <div id="header-account-meta"
            onclick="openAccountInfoModal()"
            class="absolute right-[48px] top-[28px] flex items-center gap-[36px] text-[24px] font-normal leading-[32px] text-[#616366] whitespace-nowrap cursor-pointer hover:text-[#2c2d2f] transition-colors"
            data-node-id="129:18">
            <span id="meta-uid">UID:#BB932401</span>
            <span id="meta-phone">手机:135***4896</span>
          </div>
        </header>

        <!-- 3. 左侧 3D 学生形象立绘 (129:19) -->
        <div class="absolute left-[-5px] top-[190px] w-[699px] h-[924px] pointer-events-none z-10" data-node-id="129:19">
          <img alt="威小小" class="block w-[699px] h-[924px] max-w-none object-contain" src="资源/学生形象立绘.png" />
        </div>

        <!-- 4. 右侧白色主信息面板 (129:25: left:726, top:190, 1174x924, r=36) -->
        <main class="absolute left-[726px] top-[190px] w-[1174px] h-[924px] rounded-[36px] bg-white z-10 shadow-[0_18px_48px_rgba(148,163,184,0.12)]" data-node-id="129:25">

          <!-- 分组一：基本个人信息 (758-726 = 32px left, 270-190 = 80px top) -->
          <div class="absolute left-[32px] top-[80px] text-[22px] font-normal leading-[30px] text-[#939599]" data-node-id="129:26">
            基本个人信息
          </div>

          <!-- Row 1: 个人信息 (top: 316-190 = 126px, 1110x88, r=16) -->
          <button type="button" id="row-basic-info" onclick="openEditModal('basic')"
            class="profile-row-btn absolute left-[32px] top-[126px] w-[1110px] h-[88px] rounded-[16px] bg-[#f5f6f7] border-0 px-[20px] flex items-center justify-between text-left"
            data-node-id="129:37">
            <span class="text-[26px] font-semibold leading-[34px] text-[#2c2d2f]">个人信息</span>
            <span class="flex items-center gap-[12px] pr-[6px]">
              <span class="flex items-center gap-[10px] text-[26px] font-normal leading-[34px] text-[#616366]">
                <span id="val-nickname">威小小</span>
                <span class="inline-block w-[1px] h-[22px] bg-[#b2b9bf]"></span>
                <span id="val-gender">女</span>
              </span>
              <img alt="" class="w-[28px] h-[28px] object-contain" src="资源/右箭头图标.svg" />
            </span>
          </button>

          <!-- Row 2: 所在地区 (top: 428-190 = 238px, 1110x88, r=16) -->
          <button type="button" id="row-region" onclick="openEditModal('region')"
            class="profile-row-btn absolute left-[32px] top-[238px] w-[1110px] h-[88px] rounded-[16px] bg-[#f5f6f7] border-0 px-[20px] flex items-center justify-between text-left"
            data-node-id="129:74">
            <span class="text-[26px] font-semibold leading-[34px] text-[#2c2d2f]">所在地区</span>
            <span class="flex items-center gap-[12px] pr-[6px]">
              <span id="val-region" class="text-[26px] font-normal leading-[34px] text-[#616366]">香港九龙区</span>
              <img alt="" class="w-[28px] h-[28px] object-contain" src="资源/右箭头图标.svg" />
            </span>
          </button>

          <!-- Row 3: 所在学校 (top: 540-190 = 350px, 1110x88, r=16) -->
          <button type="button" id="row-school" onclick="openEditModal('school')"
            class="profile-row-btn absolute left-[32px] top-[350px] w-[1110px] h-[88px] rounded-[16px] bg-[#f5f6f7] border-0 px-[20px] flex items-center justify-between text-left"
            data-node-id="129:81">
            <span class="text-[26px] font-semibold leading-[34px] text-[#2c2d2f]">所在学校</span>
            <span class="flex items-center gap-[12px] pr-[6px]">
              <span id="val-school" class="text-[26px] font-normal leading-[34px] text-[#616366]">香港培桥中学</span>
              <img alt="" class="w-[28px] h-[28px] object-contain" src="资源/右箭头图标.svg" />
            </span>
          </button>

          <!-- 分组二：升学考试体系 (top: 664-190 = 474px) -->
          <div class="absolute left-[32px] top-[474px] text-[22px] font-normal leading-[30px] text-[#939599]" data-node-id="129:27">
            升学考试体系
          </div>

          <!-- 2x2 Grid Row 1 Left: 考试体系 (left:32, top:710-190=520, 542x88, r=16) -->
          <button type="button" id="row-exam-system" onclick="openEditModal('examSystem')"
            class="profile-row-btn absolute left-[32px] top-[520px] w-[542px] h-[88px] rounded-[16px] bg-[#f5f6f7] border-0 px-[20px] flex items-center justify-between text-left"
            data-node-id="129:46">
            <span class="text-[26px] font-semibold leading-[34px] text-[#2c2d2f]">考试体系</span>
            <span class="flex items-center gap-[12px] pr-[2px]">
              <span id="val-exam-system" class="text-[26px] font-normal leading-[34px] text-[#616366]">香港DSE考试体系</span>
              <img alt="" class="w-[28px] h-[28px] object-contain" src="资源/右箭头图标.svg" />
            </span>
          </button>

          <!-- 2x2 Grid Row 1 Right: 年级阶段 (left:1326-726=600, top:520, 542x88, r=16) -->
          <button type="button" id="row-grade" onclick="openEditModal('grade')"
            class="profile-row-btn absolute left-[600px] top-[520px] w-[542px] h-[88px] rounded-[16px] bg-[#f5f6f7] border-0 px-[20px] flex items-center justify-between text-left"
            data-node-id="129:60">
            <span class="text-[26px] font-semibold leading-[34px] text-[#2c2d2f]">年级阶段</span>
            <span class="flex items-center gap-[12px] pr-[2px]">
              <span id="val-grade" class="text-[26px] font-normal leading-[34px] text-[#616366]">中六</span>
              <img alt="" class="w-[28px] h-[28px] object-contain" src="资源/右箭头图标.svg" />
            </span>
          </button>

          <!-- 2x2 Grid Row 2 Left: 学期属性 (left:32, top:824-190=634, 542x88, r=16) -->
          <button type="button" id="row-term" onclick="openEditModal('term')"
            class="profile-row-btn absolute left-[32px] top-[634px] w-[542px] h-[88px] rounded-[16px] bg-[#f5f6f7] border-0 px-[20px] flex items-center justify-between text-left"
            data-node-id="129:53">
            <span class="text-[26px] font-semibold leading-[34px] text-[#2c2d2f]">学期属性</span>
            <span class="flex items-center gap-[12px] pr-[2px]">
              <span id="val-term" class="text-[26px] font-normal leading-[34px] text-[#616366]">上学期(Term1)</span>
              <img alt="" class="w-[28px] h-[28px] object-contain" src="资源/右箭头图标.svg" />
            </span>
          </button>

          <!-- 2x2 Grid Row 2 Right: 教材版本 (left:600, top:634, 542x88, r=16) -->
          <button type="button" id="row-subjects" onclick="openEditModal('subjects')"
            class="profile-row-btn absolute left-[600px] top-[634px] w-[542px] h-[88px] rounded-[16px] bg-[#f5f6f7] border-0 px-[20px] flex items-center justify-between text-left"
            data-node-id="129:67">
            <span class="text-[26px] font-semibold leading-[34px] text-[#2c2d2f]">教材版本</span>
            <span class="flex items-center gap-[12px] pr-[2px]">
              <span id="val-subjects" class="text-[26px] font-normal leading-[34px] text-[#616366]">8个学科</span>
              <img alt="" class="w-[28px] h-[28px] object-contain" src="资源/右箭头图标.svg" />
            </span>
          </button>

          <!-- 底部操作：退出登录/切换激活设备 (top: 994-190 = 804px, 1110x88, r=16) -->
          <button type="button" id="btn-logout-switch" onclick="openEditModal('logout')"
            class="logout-row-btn absolute left-[32px] top-[804px] w-[1110px] h-[88px] rounded-[16px] bg-[#f5f6f7] border-0 flex items-center justify-center"
            data-node-id="129:88">
            <span class="text-[26px] font-normal leading-[34px] text-[#f7271e]">退出登录/切换激活设备</span>
          </button>
        </main>

        <!-- 5. 悬浮折叠蓝色丝带铭牌 (129:28: left:706, top:176, 328x87) -->
        <div class="absolute left-[706px] top-[176px] w-[328px] h-[87px] z-30" data-node-id="129:28">
          <img alt="" class="absolute left-[2px] top-[65px] w-[18px] h-[23px] pointer-events-none" src="资源/铭牌丝带折角.svg" />
          <img alt="" class="absolute left-0 top-0 w-[327px] h-[68px] pointer-events-none" src="资源/铭牌丝带主体.svg" />
          <span id="ribbon-nickname" class="absolute left-[40px] top-[12px] text-[32px] font-semibold leading-[44px] text-white whitespace-nowrap">
            威小小
          </span>
          <button type="button" id="btn-ribbon-edit" onclick="openEditModal('basic')" title="修改昵称与性别"
            class="ribbon-edit-btn absolute left-[256px] top-[21px] size-[28px] p-0 border-0 bg-transparent flex items-center justify-center"
            data-node-id="129:31">
            <img alt="编辑" class="w-[28px] h-[28px] object-contain pointer-events-none" src="资源/编辑图标.svg" />
          </button>
        </div>

      </div>
  `;
})();
