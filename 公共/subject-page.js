(function () {
  const ASSET = window.SUBJECT_ASSET_BASE || '../数学/资源/';

  const SUBJECT_CONFIGS = {
    math: {
      name: '数学',
      navLeft: 417,
      cards: [
        { title: '函数与图像', desc: '图变拆解，函数筑基' },
        { title: '微积分', desc: '熟用求积，攻克压轴' },
        { title: '概率统计', desc: '样本分布，统计推理' },
        { title: '坐标几何', desc: '向量方程，破解几何' }
      ]
    },
    chinese: {
      name: '语文',
      navLeft: 543,
      cards: [
        { title: '现代文阅读', desc: '句段拆解，文意筑基' },
        { title: '古诗文', desc: '训诂品韵，攻克难点' },
        { title: '写作思辨', desc: '素材甄选，情理推求' },
        { title: '文学鉴赏', desc: '章法剖析，解构篇章' }
      ]
    },
    english: {
      name: '英语',
      navLeft: 671,
      cards: [
        { title: '阅读精读', desc: '语篇拆解，文意筑基' },
        { title: '写作建构', desc: '谋篇构句，攻克长文' },
        { title: '综合聆听', desc: '信息撷取，逻辑推证' },
        { title: '口语思辨', desc: '观点架构，破题表达' }
      ]
    },
    economics: {
      name: '经济',
      navLeft: 799,
      cards: [
        { title: '微观经济', desc: '供需弹性，市场剖析' },
        { title: '宏观经济', desc: '国民收入，政策传导' },
        { title: '货币银行', desc: '利率调控，金融实务' },
        { title: '国际贸易', desc: '比较优势，汇率博弈' }
      ]
    },
    geography: {
      name: '地理',
      navLeft: 927,
      cards: [
        { title: '自然地理', desc: '地貌成因，动力拆解' },
        { title: '气候系统', desc: '大气环流，演变推演' },
        { title: '城市发展', desc: '空间规划，区位分析' },
        { title: '地图判读', desc: '等高读图，坐标实测' }
      ]
    }
  };

  const NAV_TABS = [
    { key: 'home', label: '首页', url: '../首页/index.html', left: 132, isHome: true },
    { key: 'ai', label: 'Ai老师', url: '../AI老师/index.html', left: 272, isAi: true },
    { key: 'math', label: '数学', url: '../数学/index.html', left: 417 },
    { key: 'chinese', label: '语文', url: '../语文/index.html', left: 543 },
    { key: 'english', label: '英语', url: '../英语/index.html', left: 671 },
    { key: 'economics', label: '经济', url: '../经济/index.html', left: 799 },
    { key: 'geography', label: '地理', url: '../地理/index.html', left: 927 }
  ];

  const subjectKey = window.SUBJECT_KEY || 'chinese';
  const cfg = SUBJECT_CONFIGS[subjectKey] || SUBJECT_CONFIGS.chinese;

  function injectStyles() {
    if (document.getElementById('subject-page-styles')) return;
    const style = document.createElement('style');
    style.id = 'subject-page-styles';
    style.textContent = `
      * {
        box-sizing: border-box;
        -webkit-tap-highlight-color: transparent;
        user-select: none;
      }

      body {
        margin: 0;
        padding: 0;
        background-color: #1a1a20;
        font-family: "PingFang SC", "Noto Sans SC", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, sans-serif;
        overflow: hidden;
        width: 100vw;
        height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      [class*="PingFang_SC:Semibold"] {
        font-family: "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif !important;
        font-weight: 600 !important;
      }
      [class*="PingFang_SC:Medium"] {
        font-family: "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif !important;
        font-weight: 500 !important;
      }
      [class*="PingFang_SC:Regular"] {
        font-family: "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif !important;
        font-weight: 400 !important;
      }
      [class*="MiSans:Bold"] {
        font-family: "MiSans", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif !important;
        font-weight: 700 !important;
      }
      [class*="MiSans:Regular"] {
        font-family: "MiSans", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif !important;
        font-weight: 400 !important;
      }
      [class*="Alimama_ShuHeiTi:Bold"] {
        font-family: "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif !important;
        font-weight: 700 !important;
      }

      #tablet-device {
        position: relative;
        width: 2064px;
        height: 1264px;
        padding: 32px;
        box-sizing: border-box;
        border-radius: 52px;
        background: linear-gradient(145deg, #262730 0%, #15161c 100%);
        box-shadow:
          inset 0 0 0 2px rgba(255, 255, 255, 0.18),
          inset 0 0 0 5px rgba(0, 0, 0, 0.7),
          0 0 0 3px #2d2e37,
          0 0 0 6px #101116,
          0 40px 100px -20px rgba(0, 0, 0, 0.85),
          0 20px 40px -10px rgba(0, 0, 0, 0.6);
        transform-origin: center center;
        transform: scale(var(--tablet-scale, 1));
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        user-select: none;
      }

      .tablet-camera {
        position: absolute;
        top: 11px;
        left: 50%;
        transform: translateX(-50%);
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: radial-gradient(circle at 35% 35%, #1e293b 0%, #020617 80%);
        box-shadow: inset 0 0 2px rgba(56, 189, 248, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.15);
        z-index: 100;
      }

      .tablet-sensor {
        position: absolute;
        top: 13px;
        left: calc(50% + 20px);
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #0f172a;
        box-shadow: inset 0 0 1px rgba(255, 255, 255, 0.2);
        z-index: 100;
      }

      .tablet-btn-power {
        position: absolute;
        top: -8px;
        right: 140px;
        width: 68px;
        height: 6px;
        background: #2b2c36;
        border-radius: 3px 3px 0 0;
        box-shadow: 0 -1px 2px rgba(0, 0, 0, 0.5);
      }

      .tablet-btn-vol-up {
        position: absolute;
        top: 140px;
        right: -8px;
        width: 6px;
        height: 64px;
        background: #2b2c36;
        border-radius: 0 3px 3px 0;
        box-shadow: 1px 0 2px rgba(0, 0, 0, 0.5);
      }
      .tablet-btn-vol-down {
        position: absolute;
        top: 220px;
        right: -8px;
        width: 6px;
        height: 64px;
        background: #2b2c36;
        border-radius: 0 3px 3px 0;
        box-shadow: 1px 0 2px rgba(0, 0, 0, 0.5);
      }

      #viewport-container {
        width: 2000px;
        height: 1200px;
        position: relative;
        border-radius: 24px;
        overflow: hidden;
        flex-shrink: 0;
        box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(255, 255, 255, 0.08);
        background-color: #ffffff;
        transition: opacity 0.16s ease-out;
        animation: pageScreenEnter 0.18s ease-out;
      }
      @keyframes pageScreenEnter {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      #viewport-container.page-leaving {
        opacity: 0;
        pointer-events: none;
      }

      .nav-tab-item {
        cursor: pointer;
        transition: all 0.2s ease;
      }
      .nav-tab-item:hover {
        opacity: 1 !important;
        transform: translateY(-1px);
      }

      .interactive-card {
        cursor: pointer;
        transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
      }
      .interactive-card:hover {
        transform: translateY(-4px) scale(1.015);
        box-shadow: 0 12px 24px -6px rgba(44, 45, 47, 0.1);
      }
      .interactive-card:active {
        transform: translateY(0) scale(0.99);
      }

      .btn-go {
        cursor: pointer;
        transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .btn-go:hover {
        transform: scale(1.1);
        filter: brightness(1.05);
      }
      .btn-go:active {
        transform: scale(0.95);
      }

      .dock-icon-btn {
        cursor: pointer;
        transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .dock-icon-btn:hover {
        transform: translateY(-8px) scale(1.08);
        filter: drop-shadow(0 10px 16px rgba(0, 0, 0, 0.15));
      }
      .dock-icon-btn:active {
        transform: translateY(0) scale(0.96);
      }

      #toast-msg {
        position: fixed;
        bottom: 24px;
        left: 50%;
        transform: translateX(-50%) translateY(100px);
        background: rgba(30, 30, 36, 0.9);
        color: white;
        padding: 10px 20px;
        border-radius: 20px;
        font-size: 14px;
        z-index: 999999;
        opacity: 0;
        pointer-events: none;
        transition: all 0.3s ease;
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.25);
      }
      #toast-msg.show {
        transform: translateX(-50%) translateY(0);
        opacity: 1;
      }
    `;
    document.head.appendChild(style);
  }

  function renderNavTabs() {
    return NAV_TABS.map((tab) => {
      const isActive = tab.key === subjectKey;
      const padClass = tab.isHome
        ? 'pr-[28px]'
        : tab.isAi
          ? 'justify-center px-[28px]'
          : 'px-[28px]';
      const clickAttr = isActive ? '' : ` onclick="navigateToPage('${tab.url}', ${tab.left})"`;
      const activeClass = isActive ? ' active' : '';
      const textWrapClass = isActive
        ? "font-['PingFang_SC:Semibold'] text-[#2c2d2f] text-[42px]"
        : `font-['PingFang_SC:Regular'] opacity-88 ${tab.isAi ? 'text-[#6d7177]' : 'text-[#616366]'} text-[36px]`;
      const pClass = isActive ? 'leading-[54px]' : 'leading-[44px]';

      return `
          <div class="content-stretch flex h-[96px] items-center ${padClass} py-[20px] relative shrink-0 nav-tab-item${activeClass}" data-nav="${tab.key}"${clickAttr}>
            <div class="[word-break:break-word] flex flex-col ${textWrapClass} justify-center leading-[0] not-italic relative shrink-0 whitespace-nowrap">
              <p class="${pClass}">${tab.label}</p>
            </div>
          </div>`;
    }).join('');
  }

  function renderHtml() {
    const [c1, c2, c3, c4] = cfg.cards;
    return `
  <div id="toast-msg">已进入${cfg.name}模块</div>

  <div id="tablet-device">
    <div class="tablet-camera"></div>
    <div class="tablet-sensor"></div>
    <div class="tablet-btn-power"></div>
    <div class="tablet-btn-vol-up"></div>
    <div class="tablet-btn-vol-down"></div>

    <div id="viewport-container">
      <div class="bg-white relative size-full" data-node-id="114:821" data-name="校内同步界面">

        <div class="absolute contents left-0 top-[0.14px]" data-node-id="114:822" data-name="背景">
          <div class="absolute bg-[#dfe5f2] h-[1200px] left-0 top-[0.14px] w-[2000px]" data-node-id="114:823"></div>
          <img alt="" class="absolute h-[1200px] left-0 max-w-none pointer-events-none top-0 w-[2000px]" data-node-id="114:824" src="${ASSET}imgBg114.png">
        </div>

        <div class="absolute h-[48px] left-0 top-0 w-[2000px]" data-node-id="114:830" data-name="顶部状态栏"></div>
        <div class="absolute h-[96px] left-0 overflow-clip top-[36px] w-[2000px]" data-node-id="114:831" data-name="导航栏">
          <div class="-translate-y-1/2 absolute content-stretch flex items-center left-[100px] top-1/2" data-node-id="114:832">
            ${renderNavTabs()}
          </div>
          <div id="nav-indicator" class="absolute h-[6px] top-[82px] w-[28px]" data-node-id="114:847" style="left: ${cfg.navLeft}px;">
            <div class="absolute inset-[-66.67%_-14.29%]">
              <img alt="" class="block max-w-none size-full" src="${ASSET}imgVector19.svg">
            </div>
          </div>
        </div>

        <div class="contents relative size-full" data-node-id="114:1336">
          <div class="absolute h-[510px] left-[100px] top-[154px] w-[980px]" data-node-id="114:1337">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}xn_imgRectangle19887.svg" />
          </div>
          <div class="absolute h-[42px] left-[132px] pointer-events-none top-[182px] w-[136px]" data-node-id="114:1338">
            <img alt="校内同步" class="block max-w-none size-full" src="${ASSET}imgTitleSync.svg" />
          </div>
          <div class="absolute h-[462px] left-[124px] top-[178px] w-[932px]" data-node-id="114:1339">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}xn_imgRectangle20015.svg" />
          </div>
          <div class="absolute contents left-[602px] top-[270px]" data-node-id="114:1340">
            <div class="absolute h-[346px] left-[602px] rounded-[24px] top-[270px] w-[430px]" data-node-id="114:1342" style="background-image: linear-gradient(138.37861433825606deg, rgb(253, 245, 222) 9.5594%, rgb(255, 244, 224) 85.21%);"></div>
            <div class="absolute contents left-[602px] top-[270px]" data-node-id="114:1343" data-name="33">
              <div class="absolute h-[187.289px] left-[636px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-34px_-197px] mask-size-[430px_346px] top-[467px] w-[420px]" data-node-id="114:1345" style="-webkit-mask-image: url('${ASSET}xn_imgVector1708.svg'); mask-image: url('${ASSET}xn_imgVector1708.svg');">
                <div class="absolute inset-[-21.36%_-8.14%_-21.36%_-6.67%]">
                  <img alt="" class="block max-w-none size-full" src="${ASSET}xn_imgVector1709.svg" />
                </div>
              </div>
            </div>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Semibold'] leading-[42px] left-[634px] not-italic text-[#2c2d2f] text-[34px] top-[302px] whitespace-nowrap" data-node-id="114:1347">
              进阶培优
            </p>
            <div class="absolute h-[17px] left-[872px] top-[566px] w-[123px]" data-node-id="114:1348">
              <div class="absolute inset-[-145.29%_-20.08%]">
                <img alt="" class="block max-w-none size-full" src="${ASSET}xn_imgEllipse1329.svg" />
              </div>
            </div>
            <div class="absolute left-[864px] size-[140px] top-[446px]" data-node-id="114:1374" data-name="图标王牌">
              <div class="absolute h-[125.417px] left-[11.67px] top-[8.75px] w-[116.667px]" data-node-id="114:1375">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}xn_imgGroup1000006633.svg" />
              </div>
            </div>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[26px] left-[634px] not-italic text-[#939599] text-[22px] top-[352px] whitespace-nowrap" data-node-id="114:1390">
              深挖重难点，冲击高分
            </p>
            <div class="absolute contents left-[634px] top-[398px]" data-node-id="114:1391">
              <div class="absolute bg-[#ffb868] h-[34px] left-[634px] rounded-[100px] top-[398px] w-[64px]" data-node-id="114:1392"></div>
              <p class="[word-break:break-word] absolute font-['PingFang_SC:Medium'] leading-[26px] left-[651px] not-italic text-[22px] text-white top-[401px] whitespace-nowrap" data-node-id="114:1393">
                Go
              </p>
            </div>
          </div>
          <div class="absolute contents left-[148px] top-[270px]" data-node-id="114:1394">
            <div class="absolute bg-[#e6f2fe] h-[346px] left-[148px] rounded-[24px] top-[270px] w-[430px]" data-node-id="114:1395"></div>
            <div class="absolute contents left-[148px] top-[270px]" data-node-id="114:1396" data-name="32">
              <div class="absolute h-[187.289px] left-[182px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-34px_-197px] mask-size-[430px_346px] top-[467px] w-[420px]" data-node-id="114:1399" style="-webkit-mask-image: url('${ASSET}xn_imgVector1708.svg'); mask-image: url('${ASSET}xn_imgVector1708.svg');">
                <div class="absolute inset-[-21.36%_-8.14%_-21.36%_-6.67%]">
                  <img alt="" class="block max-w-none size-full" src="${ASSET}xn_imgVector1710.svg" />
                </div>
              </div>
              <div class="absolute h-[139.58px] left-[393.48px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-245.481px_-179px] mask-size-[430px_346px] top-[449px] w-[129.212px]" data-node-id="114:1400" style="-webkit-mask-image: url('${ASSET}xn_imgVector1708.svg'); mask-image: url('${ASSET}xn_imgVector1708.svg');">
                <div class="absolute inset-[0_-14.51%_-14.89%_-18.52%]">
                  <img alt="" class="block max-w-none size-full" src="${ASSET}xn_imgGroup1000006705.svg" />
                </div>
              </div>
            </div>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Semibold'] leading-[42px] left-[180px] not-italic text-[#2c2d2f] text-[34px] top-[302px] whitespace-nowrap" data-node-id="114:1416">
              校内同步
            </p>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[26px] left-[180px] not-italic text-[#939599] text-[22px] top-[352px] whitespace-nowrap" data-node-id="114:1417">
              精讲精练，吃透课堂内容
            </p>
            <div class="absolute contents left-[180px] top-[398px]" data-node-id="114:1418">
              <div class="absolute bg-[#83c4fd] h-[34px] left-[180px] rounded-[112px] top-[398px] w-[64px]" data-node-id="114:1419"></div>
              <p class="[word-break:break-word] absolute font-['PingFang_SC:Medium'] leading-[26px] left-[197px] not-italic text-[22px] text-white top-[401px] whitespace-nowrap" data-node-id="114:1420">
                Go
              </p>
            </div>
          </div>
        </div>

        <div class="contents relative size-full" data-node-id="114:949">
          <div class="absolute contents left-[1111px] top-[154px]" data-node-id="114:955">
            <div class="absolute h-[510px] left-[1111px] top-[154px] w-[788px]" data-node-id="114:956">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}ai_imgRectangle19887.svg" />
            </div>
            <div class="absolute h-[462px] left-[1135px] top-[178px] w-[740px]" data-node-id="114:957">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}ai_imgRectangle20015.svg" />
            </div>
            <div class="absolute h-[42px] left-[1143px] pointer-events-none top-[182px] w-[103px]" data-node-id="114:958">
              <img alt="AI学习" class="block max-w-none size-full" src="${ASSET}imgTitleAiLearn.svg" />
            </div>
            <div class="absolute contents left-[1159px] top-[220px]" data-node-id="114:959">
              <div class="absolute h-[161px] left-[1159px] rounded-[24px] top-[270px] w-[692px]" data-node-id="114:960" style="background-image: linear-gradient(97.99856093024991deg, rgb(255, 241, 241) 3.0243%, rgb(255, 214, 214) 94.422%);"></div>
              <div class="absolute h-[161px] left-[1159px] top-[270px] w-[692px]" data-node-id="114:961" data-name="背景线">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}ai_img.svg" />
              </div>
              <div class="absolute contents left-[1469px] top-[270px]" data-node-id="114:1164" data-name="背景纹理1">
                <div class="absolute h-[106.456px] left-[1536px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-67px_0.001px] mask-size-[407px_123px] top-[270px] w-[110px]" data-node-id="114:1166" style="-webkit-mask-image: url('${ASSET}ai_img1.svg'); mask-image: url('${ASSET}ai_img1.svg');" data-name="背景纹理1">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}ai_img2.svg" />
                </div>
              </div>
              <div class="absolute contents left-[1532px] top-[220px]" data-node-id="114:1169" data-name="女老师">
                <div class="absolute left-[1517px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[15px_-24px] mask-size-[180px_211px] size-[260px] top-[244px]" data-node-id="114:1171" style="-webkit-mask-image: url('${ASSET}ai_img31.svg'); mask-image: url('${ASSET}ai_img31.svg');" data-name="图片 3 1">
                  <img alt="" class="absolute inset-0 max-w-none object-cover pointer-events-none size-full" src="${ASSET}ai_img32.png" />
                </div>
              </div>
              <div class="absolute h-[131px] left-[1595px] top-[300px] w-[256px]" data-node-id="114:1173" data-name="背景纹理2">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}ai_img3.svg" />
              </div>
              <p class="[word-break:break-word] absolute font-['PingFang_SC:Semibold'] leading-[42px] left-[1191px] not-italic text-[#2c2d2f] text-[34px] top-[312px] whitespace-nowrap" data-node-id="114:1178">
                AI讲题
              </p>
              <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[26px] left-[1191px] not-italic text-[#939599] text-[22px] top-[364px] whitespace-nowrap" data-node-id="114:1179">
                拍照识题，一对一思路拆解
              </p>
              <div class="absolute contents left-[1695px] top-[285px]" data-node-id="114:1180">
                <div class="absolute bg-[#ffe8e2] left-[1695px] rounded-[41px] size-[48px] top-[285px]" data-node-id="114:1181"></div>
                <div class="absolute h-[27.125px] left-[1705px] top-[295px] w-[28px]" data-node-id="114:1182">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}ai_imgGroup1000006691.svg" />
                </div>
              </div>
              <div class="absolute contents left-[1541px] top-[363px]" data-node-id="114:1190">
                <div class="absolute bg-[#ffe8e2] left-[1541px] rounded-[34.167px] size-[40px] top-[363px]" data-node-id="114:1191"></div>
                <div class="-translate-y-1/2 absolute h-[28px] left-[77.35%] right-[21.25%] top-[calc(50%-217px)]" data-node-id="114:1192" data-name="icon_sel">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}ai_imgIconSel.svg" />
                </div>
              </div>
            </div>
            <div class="absolute contents left-[1159px] top-[455px]" data-node-id="114:1199">
              <div class="absolute h-[161px] left-[1159px] rounded-[24px] top-[455px] w-[692px]" data-node-id="114:1200" style="background-image: linear-gradient(96.87924200936867deg, rgb(236, 235, 253) 13.9%, rgb(209, 215, 253) 97.825%);"></div>
              <div class="absolute contents left-[1159px] top-[455px]" data-node-id="114:1201" data-name="Mask group">
                <div class="absolute contents left-[1428px] top-[499px]" data-node-id="114:1203">
                  <div class="absolute h-[88.618px] left-[1568px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-409px_-104.002px] mask-size-[692px_161px] top-[559px] w-[48px]" data-node-id="114:1204" style="-webkit-mask-image: url('${ASSET}ai_imgGroup1000006713.svg'); mask-image: url('${ASSET}ai_imgGroup1000006713.svg');">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}ai_imgGroup1000006714.svg" />
                  </div>
                  <div class="absolute h-[88.618px] left-[1496px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-337px_-44.002px] mask-size-[692px_161px] top-[499px] w-[48px]" data-node-id="114:1208" style="-webkit-mask-image: url('${ASSET}ai_imgGroup1000006713.svg'); mask-image: url('${ASSET}ai_imgGroup1000006713.svg');">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}ai_imgGroup1000006722.svg" />
                  </div>
                  <div class="absolute h-[88.618px] left-[1428px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-269px_-85.002px] mask-size-[692px_161px] top-[540px] w-[48px]" data-node-id="114:1212" style="-webkit-mask-image: url('${ASSET}ai_imgGroup1000006713.svg'); mask-image: url('${ASSET}ai_imgGroup1000006713.svg');">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}ai_imgGroup1000006723.svg" />
                  </div>
                  <div class="absolute h-[88.618px] left-[1661px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-502px_-58.002px] mask-size-[692px_161px] top-[513px] w-[48px]" data-node-id="114:1216" style="-webkit-mask-image: url('${ASSET}ai_imgGroup1000006713.svg'); mask-image: url('${ASSET}ai_imgGroup1000006713.svg');">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}ai_imgGroup1000006714.svg" />
                  </div>
                  <div class="absolute h-[88.618px] left-[1766px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-607px_-92.002px] mask-size-[692px_161px] top-[547px] w-[48px]" data-node-id="114:1220" style="-webkit-mask-image: url('${ASSET}ai_imgGroup1000006713.svg'); mask-image: url('${ASSET}ai_imgGroup1000006713.svg');">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}ai_imgGroup1000006714.svg" />
                  </div>
                </div>
                <div class="absolute contents left-[1536px] top-[480.32px]" data-node-id="114:1224">
                  <div class="absolute contents left-[1559px] top-[514px]" data-node-id="114:1225">
                    <div class="absolute left-[1559px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-400px_-59px] mask-size-[692px_161px] size-[64px] top-[514px]" data-node-id="114:1226" style="-webkit-mask-image: url('${ASSET}ai_imgGroup1000006713.svg'); mask-image: url('${ASSET}ai_imgGroup1000006713.svg');" data-name="Mask group">
                      <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}ai_imgMaskGroup.svg" />
                    </div>
                    <div class="absolute h-[42.002px] left-[1570px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-411px_-69.997px] mask-size-[692px_161px] top-[525px] w-[42px]" data-node-id="114:1236" style="-webkit-mask-image: url('${ASSET}ai_imgGroup1000006713.svg'); mask-image: url('${ASSET}ai_imgGroup1000006713.svg');" data-name="Mask group">
                      <div class="absolute inset-[-0.13%_0]">
                        <img alt="" class="block max-w-none size-full" src="${ASSET}ai_imgMaskGroup1.svg" />
                      </div>
                    </div>
                  </div>
                  <div class="absolute h-[35.5px] left-[1591px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-432px_-47px] mask-size-[692px_161px] top-[502px] w-[68.5px]" data-node-id="114:1246" style="-webkit-mask-image: url('${ASSET}ai_imgGroup1000006713.svg'); mask-image: url('${ASSET}ai_imgGroup1000006713.svg');">
                    <div class="absolute inset-[-5.63%_-2.92%]">
                      <img alt="" class="block max-w-none size-full" src="${ASSET}ai_imgVector1982.svg" />
                    </div>
                  </div>
                  <div class="absolute flex h-[53.173px] items-center justify-center left-[1536px] top-[486.66px] w-[45.503px]" data-node-id="114:1247">
                    <div class="flex-none rotate-[-114.97deg]">
                      <div class="h-[29.217px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-376.998px_-31.664px] mask-size-[692px_161px] relative w-[45.05px]" style="-webkit-mask-image: url('${ASSET}ai_imgGroup1000006713.svg'); mask-image: url('${ASSET}ai_imgGroup1000006713.svg');">
                        <div class="absolute inset-[-6.85%_-4.44%]">
                          <img alt="" class="block max-w-none size-full" src="${ASSET}ai_imgVector1984.svg" />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class="absolute flex h-[67.357px] items-center justify-center left-[1700px] top-[480.32px] w-[66.001px]" data-node-id="114:1248">
                    <div class="flex-none rotate-[46.97deg]">
                      <div class="h-[33.234px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-541px_-25.322px] mask-size-[692px_161px] relative w-[61.12px]" style="-webkit-mask-image: url('${ASSET}ai_imgGroup1000006713.svg'); mask-image: url('${ASSET}ai_imgGroup1000006713.svg');">
                        <div class="absolute inset-[-6.02%_-3.27%]">
                          <img alt="" class="block max-w-none size-full" src="${ASSET}ai_imgVector1983.svg" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div class="absolute contents left-[1657px] top-[473px]" data-node-id="114:1249">
                  <div class="absolute left-[1657px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-498px_-18px] mask-size-[692px_161px] size-[56px] top-[473px]" data-node-id="114:1250" style="-webkit-mask-image: url('${ASSET}ai_imgGroup1000006713.svg'); mask-image: url('${ASSET}ai_imgGroup1000006713.svg');" data-name="Mask group">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}ai_imgMaskGroup2.svg" />
                  </div>
                  <div class="absolute left-[1666.63px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-507.625px_-27.625px] mask-size-[692px_161px] size-[36.75px] top-[482.63px]" data-node-id="114:1260" style="-webkit-mask-image: url('${ASSET}ai_imgGroup1000006713.svg'); mask-image: url('${ASSET}ai_imgGroup1000006713.svg');" data-name="Mask group">
                    <div class="absolute inset-[-0.13%_0]">
                      <img alt="" class="block max-w-none size-full" src="${ASSET}ai_imgMaskGroup3.svg" />
                    </div>
                  </div>
                </div>
                <div class="absolute contents left-[1498px] top-[477px]" data-node-id="114:1270">
                  <div class="absolute left-[1498px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-339px_-22px] mask-size-[692px_161px] size-[44px] top-[477px]" data-node-id="114:1271" style="-webkit-mask-image: url('${ASSET}ai_imgGroup1000006713.svg'); mask-image: url('${ASSET}ai_imgGroup1000006713.svg');" data-name="Mask group">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}ai_imgMaskGroup4.svg" />
                  </div>
                  <div class="absolute left-[1505.56px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-346.563px_-29.563px] mask-size-[692px_161px] size-[28.875px] top-[484.56px]" data-node-id="114:1281" style="-webkit-mask-image: url('${ASSET}ai_imgGroup1000006713.svg'); mask-image: url('${ASSET}ai_imgGroup1000006713.svg');" data-name="Mask group">
                    <div class="absolute inset-[-0.13%_0]">
                      <img alt="" class="block max-w-none size-full" src="${ASSET}ai_imgMaskGroup5.svg" />
                    </div>
                  </div>
                </div>
                <div class="absolute contents left-[1758px] top-[502px]" data-node-id="114:1291">
                  <div class="absolute left-[1758px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-599px_-47px] mask-size-[692px_161px] size-[64px] top-[502px]" data-node-id="114:1292" style="-webkit-mask-image: url('${ASSET}ai_imgGroup1000006713.svg'); mask-image: url('${ASSET}ai_imgGroup1000006713.svg');" data-name="Mask group">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}ai_imgMaskGroup.svg" />
                  </div>
                  <div class="absolute left-[1769px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-610px_-58px] mask-size-[692px_161px] size-[42px] top-[513px]" data-node-id="114:1302" style="-webkit-mask-image: url('${ASSET}ai_imgGroup1000006713.svg'); mask-image: url('${ASSET}ai_imgGroup1000006713.svg');" data-name="Mask group">
                    <div class="absolute inset-[-0.13%_0]">
                      <img alt="" class="block max-w-none size-full" src="${ASSET}ai_imgMaskGroup6.svg" />
                    </div>
                  </div>
                </div>
              </div>
              <p class="[word-break:break-word] absolute font-['PingFang_SC:Semibold'] leading-[42px] left-[1191px] not-italic text-[#2c2d2f] text-[34px] top-[497px] whitespace-nowrap" data-node-id="114:1312">
                AI精准练
              </p>
              <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[26px] left-[1191px] not-italic text-[#939599] text-[22px] top-[549px] whitespace-nowrap" data-node-id="114:1313">
                知识图谱锚定，靶向定位提升
              </p>
            </div>
          </div>
          <div class="absolute contents left-[1703px] top-[500px]" data-node-id="114:1330">
            <div class="absolute backdrop-blur-[9.4px] bg-[rgba(255,255,255,0.16)] border border-[rgba(140,154,255,0.43)] border-solid h-[32px] left-[1703px] rounded-[100px] top-[500px] w-[96px]" data-node-id="114:1331"></div>
            <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[26px] left-[1751px] not-italic text-[#697dfd] text-[18px] text-center top-[503px] whitespace-nowrap" data-node-id="114:1332">
              知识图谱
            </p>
          </div>
          <div class="absolute contents left-[1605px] top-[555px]" data-node-id="114:1333">
            <div class="absolute backdrop-blur-[9.4px] bg-[rgba(255,255,255,0.16)] border border-[rgba(140,154,255,0.43)] border-solid h-[32px] left-[1605px] rounded-[100px] top-[555px] w-[96px]" data-node-id="114:1334"></div>
            <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[26px] left-[1653px] not-italic text-[#697dfd] text-[18px] text-center top-[558px] whitespace-nowrap" data-node-id="114:1335">
              查缺补漏
            </p>
          </div>
        </div>

        <div class="contents relative size-full" data-node-id="114:1500">
          <div class="absolute contents left-[100px] top-[696px]" data-node-id="114:1501">
            <div class="absolute h-[300px] left-[100px] pointer-events-none rounded-[36px] top-[696px] w-[1800px]" data-node-id="114:1502">
              <div aria-hidden class="absolute bg-gradient-to-b from-[#fff2e7] inset-0 rounded-[36px] to-[40.167%] to-white"></div>
              <div class="absolute inset-0 rounded-[inherit] shadow-[inset_0px_1px_0px_0px_white]"></div>
            </div>
            <div class="absolute left-[100px] top-[696px] w-[1800px] h-[108px] rounded-t-[36px] overflow-hidden pointer-events-none" data-node-id="114:1503" data-name="Mask group">
              <div class="absolute left-[3px] top-[-549px] w-[800px] h-[800px] opacity-[0.28]" data-node-id="114:1505" data-name="image 459">
                <img alt="" class="absolute inset-0 max-w-none mix-blend-plus-lighter object-cover pointer-events-none size-full" src="${ASSET}zx_imgImage460.png" />
              </div>
              <div class="absolute left-[800px] top-[-549px] w-[800px] h-[800px] opacity-[0.14]" data-node-id="114:1506" data-name="image 460">
                <img alt="" class="absolute inset-0 max-w-none mix-blend-plus-lighter object-cover pointer-events-none size-full" src="${ASSET}zx_imgImage460.png" />
              </div>
              <div class="absolute h-[256.455px] left-[1173px] top-0 w-[460px]" data-node-id="114:1507">
                <img alt="" class="block max-w-none size-full" src="${ASSET}zx_imgGroup1000006620.svg" />
              </div>
              <div class="absolute left-[1262px] top-[25px] w-[80px] h-[146.07px]" data-node-id="114:1513">
                <img alt="" class="block size-full max-w-none" src="${ASSET}zx_imgUnion.svg" />
              </div>
              <div class="absolute left-[1467px] top-[25px] w-[80px] h-[147px]" data-node-id="114:1530">
                <img alt="" class="block size-full max-w-none" src="${ASSET}zx_imgUnionRight.svg" />
              </div>
              <div class="absolute left-[1328px] top-[4px] size-[140px]" data-node-id="114:1512" data-name="抠出图标 (2) 1">
                <img alt="" class="absolute inset-0 max-w-none object-cover pointer-events-none size-full" src="${ASSET}zx_img21.png" />
              </div>
            </div>
            <p class="[word-break:break-word] absolute font-['MiSans:Regular'] leading-[40px] left-[368px] not-italic opacity-65 text-[#71431e] text-[24px] top-[737px] w-[570px]" data-node-id="114:1547">
              核心能力项集中练，解决薄弱偏科，突破总分瓶颈。
            </p>
            <div class="absolute contents left-[132px] top-[728px]" data-node-id="114:1548">
              <div class="absolute h-[42px] left-[132px] pointer-events-none top-[728px] w-[160px]" data-node-id="114:1549">
                <img alt="专项练习" class="block max-w-none size-full" src="${ASSET}imgTitleSpecial.svg" />
              </div>
              <div class="absolute h-[32px] left-[276px] pointer-events-none top-[736px] w-[74px]" data-node-id="114:1550">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}zx_imgGroup1000006741.svg" />
              </div>
            </div>
          </div>
        </div>

        <div class="absolute contents left-[124px] top-[824px]" data-node-id="114:1554" data-name="1">
          <div class="absolute contents left-[124px] top-[824px]" data-node-id="114:1555">
            <div class="absolute h-[144px] left-[124px] top-[824px] w-[420px]" data-node-id="114:1556">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}zx_imgRectangle19935.svg" />
            </div>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Semibold'] leading-[36px] left-[156px] not-italic text-[#2c2d2f] text-[28px] top-[844px] whitespace-nowrap" data-node-id="114:1557">
              ${c1.title}
            </p>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[26px] left-[156px] not-italic text-[#939599] text-[22px] top-[892px] whitespace-nowrap" data-node-id="114:1558">
              ${c1.desc}
            </p>
            <div class="absolute left-[502px] size-[42px] top-[926px]" data-node-id="114:1559">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}zx_imgGroup1000006628.svg" />
            </div>
            <div class="absolute contents left-[440px] top-[846px]" data-node-id="114:1562">
              <div class="absolute left-[440px] size-[56px] top-[846px]" data-node-id="114:1564">
                <div class="-translate-y-1/2 absolute h-[47.25px] left-[4.69%] right-[4.69%] top-1/2" data-node-id="114:1565">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}zx_imgGroup1000006158.svg" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="absolute contents left-[568px] top-[824px]" data-node-id="114:1571" data-name="2">
          <div class="absolute contents left-[568px] top-[824px]" data-node-id="114:1572">
            <div class="absolute h-[144px] left-[568px] top-[824px] w-[420px]" data-node-id="114:1573">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}zx_imgRectangle19936.svg" />
            </div>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Semibold'] leading-[36px] left-[600px] not-italic text-[#2c2d2f] text-[28px] top-[844px] whitespace-nowrap" data-node-id="114:1578">
              ${c2.title}
            </p>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[26px] left-[600px] not-italic text-[#939599] text-[22px] top-[892px] whitespace-nowrap" data-node-id="114:1579">
              ${c2.desc}
            </p>
            <div class="absolute left-[946px] size-[42px] top-[926px]" data-node-id="114:1580">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}zx_imgGroup1000006629.svg" />
            </div>
            <div class="absolute contents left-[892px] top-[846px]" data-node-id="114:1583">
              <div class="absolute left-[892px] size-[56px] top-[846px]" data-node-id="114:1585">
                <div class="absolute h-[55px] left-[4px] top-px w-[48px]" data-node-id="114:1586">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}zx_imgGroup1000004860.svg" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="absolute contents left-[1012px] top-[824px]" data-node-id="114:1594" data-name="3">
          <div class="absolute contents left-[1012px] top-[824px]" data-node-id="114:1595">
            <div class="absolute h-[144px] left-[1012px] top-[824px] w-[420px]" data-node-id="114:1596">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}zx_imgRectangle19937.svg" />
            </div>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Semibold'] leading-[36px] left-[1044px] not-italic text-[#2c2d2f] text-[28px] top-[844px] whitespace-nowrap" data-node-id="114:1601">
              ${c3.title}
            </p>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[26px] left-[1044px] not-italic text-[#939599] text-[22px] top-[892px] whitespace-nowrap" data-node-id="114:1602">
              ${c3.desc}
            </p>
            <div class="absolute left-[1390px] size-[42px] top-[926px]" data-node-id="114:1603">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}zx_imgGroup1000006630.svg" />
            </div>
            <div class="absolute left-[1336px] size-[56px] top-[846px]" data-node-id="114:1606">
              <div class="absolute contents left-[2px] top-[3px]" data-node-id="114:1607">
                <div class="absolute contents left-[2px] top-[3px]" data-node-id="114:1608">
                  <div class="absolute contents left-[2px] top-[3px]" data-node-id="114:1610">
                    <div class="absolute bg-[#ff8933] left-[10px] rounded-[10px] size-[44px] top-[9px]" data-node-id="114:1611"></div>
                    <div class="absolute h-[50px] left-[2px] top-[3px] w-[44px]" data-node-id="114:1612">
                      <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}zx_imgGroup1000006685.svg" />
                    </div>
                  </div>
                </div>
                <div class="absolute left-[21px] size-[6px] top-[25px]" data-node-id="114:1617">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}zx_imgEllipse1315.svg" />
                </div>
                <div class="absolute left-[21px] size-[6px] top-[37px]" data-node-id="114:1618">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}zx_imgEllipse1315.svg" />
                </div>
                <div class="absolute left-[33px] size-[6px] top-[25px]" data-node-id="114:1619">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}zx_imgEllipse1315.svg" />
                </div>
                <div class="absolute left-[33px] size-[6px] top-[37px]" data-node-id="114:1620">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}zx_imgEllipse1315.svg" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="absolute contents left-[1456px] top-[824px]" data-node-id="114:1621" data-name="4">
          <div class="absolute contents left-[1456px] top-[824px]" data-node-id="114:1622">
            <div class="absolute h-[144px] left-[1456px] top-[824px] w-[420px]" data-node-id="114:1623">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}zx_imgRectangle19938.svg" />
            </div>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Semibold'] leading-[36px] left-[1488px] not-italic text-[#2c2d2f] text-[28px] top-[844px] whitespace-nowrap" data-node-id="114:1628">
              ${c4.title}
            </p>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[26px] left-[1488px] not-italic text-[#939599] text-[22px] top-[892px] whitespace-nowrap" data-node-id="114:1629">
              ${c4.desc}
            </p>
            <div class="absolute left-[1834px] size-[42px] top-[926px]" data-node-id="114:1630">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}zx_imgGroup1000006631.svg" />
            </div>
            <div class="absolute contents left-[1780px] top-[846px]" data-node-id="114:1633">
              <div class="absolute left-[1780px] size-[56px] top-[846px]" data-node-id="114:1635">
                <div class="absolute inset-[3.57%_0.97%_3.88%_1.79%]" data-node-id="114:1636">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}zx_imgGroup1000006687.svg" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="-translate-x-1/2 absolute contents left-1/2 top-[1048px]" data-node-id="114:852">
          <div class="-translate-x-1/2 absolute h-[80px] left-1/2 top-[1097px] w-[990px]" data-node-id="114:855" data-name="01">
            <div class="absolute inset-[0_0.4%]">
              <img alt="" class="block max-w-none size-full" src="${ASSET}img2.svg">
            </div>
          </div>
          <div class="absolute contents left-[556px] top-[1048px]" data-node-id="114:856">
            <div class="absolute contents left-[560px] top-[1048px]" data-node-id="114:857">
              <div class="absolute bg-[#f2dcdd] left-[560px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="showToast('打开试卷中心')">
                <div class="absolute contents left-[573px] top-[1061px]">
                  <div class="absolute h-[44.408px] left-[14px] top-[18px] w-[52.5px]">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}imgGroup1000004857.svg">
                  </div>
                </div>
              </div>
            </div>
            <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[600px] not-italic text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap">
              试卷中心
            </p>
            <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[760px] not-italic text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap">
              王牌练习
            </p>
            <div class="absolute contents left-[720px] top-[1048px]">
              <div class="absolute bg-[#f1dcce] left-[720px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="showToast('打开王牌练习')">
                <div class="absolute contents left-[737px] top-[1064px]">
                  <div class="absolute bg-[#f3be96] h-[48px] left-[22px] rounded-[10px] top-[16px] w-[42px]"></div>
                  <div class="absolute h-[48px] left-[17px] top-[16px] w-[42px]">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}imgRectangle19969.svg">
                  </div>
                  <div class="absolute h-[30px] left-[26px] top-[25px] w-[24px]">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}imgGroup1000006647.svg">
                  </div>
                </div>
              </div>
            </div>
            <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[920px] not-italic text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap">
              搜题
            </p>
            <div class="absolute contents left-[880px] top-[1048px]">
              <div class="absolute bg-[#c9dbff] left-[880px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="showToast('打开AI搜题')">
                <div class="absolute h-[52.853px] left-[12px] top-[14px] w-[55.025px]">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}imgGroup1000004860.svg">
                </div>
              </div>
            </div>
            <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[1080px] not-italic text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap">
              背单词
            </p>
            <div class="absolute contents left-[1040px] top-[1048px]">
              <div class="absolute bg-[#c1ecca] left-[1040px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="showToast('打开背单词')">
                <div class="absolute h-[48.002px] left-[15px] top-[16px] w-[48px]">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}imgGroup1000006234.svg">
                </div>
              </div>
            </div>
            <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[1240px] not-italic text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap">
              错题本
            </p>
            <div class="absolute contents left-[1200px] top-[1048px]">
              <div class="absolute bg-[#f0d1e9] left-[1200px] opacity-95 rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="showToast('打开错题本')">
                <div class="absolute h-[48px] left-[17px] top-[16px] w-[47px]">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}img3.svg">
                </div>
              </div>
            </div>
            <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[28px] left-[1400px] not-italic text-[#2c2d2f] text-[20px] text-center top-[1140px] whitespace-nowrap">
              设置
            </p>
            <div class="absolute contents left-[1360px] top-[1048px]">
              <div class="absolute bg-[#c5ccf0] left-[1360px] opacity-95 rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="navigateToPage('../个人中心/index.html')">
                <div class="absolute left-[10px] size-[60px] top-[10px]">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}imgGroup1000006663.svg">
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="absolute contents left-[120px] top-[1048px]" data-node-id="114:934" data-name="01">
          <div class="absolute left-[120px] size-[120px] top-[1048px] dock-icon-btn" onclick="window.TabletAIAssistant && window.TabletAIAssistant.openWakeBar()">
            <div class="absolute inset-[-0.5%]">
              <img alt="" class="block max-w-none size-full" src="${ASSET}img.svg">
            </div>
            <div class="absolute inset-0">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${ASSET}img4.svg">
            </div>
            <div class="absolute bg-white h-[20px] left-[37px] rounded-[60px] top-[38px] w-[12px]"></div>
            <div class="absolute bg-white h-[20px] left-[71px] rounded-[60px] top-[38px] w-[12px]"></div>
          </div>
        </div>

      </div>
    </div>
  </div>`;
  }

  let currentMode = 'fit';

  window.showToast = function (msg) {
    const toast = document.getElementById('toast-msg');
    if (toast) {
      toast.innerText = msg;
      toast.classList.add('show');
      clearTimeout(toast._timer);
      toast._timer = setTimeout(() => {
        toast.classList.remove('show');
      }, 1600);
    }
  };

  window.updateScale = function () {
    const tablet = document.getElementById('tablet-device');
    const indicator = document.getElementById('scale-indicator');
    const btnFit = document.getElementById('btn-fit');
    const btn100 = document.getElementById('btn-100');
    if (!tablet) return;
    if (currentMode === 'fit') {
      const padding = 48;
      const scaleX = (window.innerWidth - padding) / 2064;
      const scaleY = (window.innerHeight - padding) / 1264;
      const scale = Math.min(scaleX, scaleY);
      tablet.style.transform = `scale(${scale})`;
      if (indicator) indicator.innerText = Math.round(scale * 100) + '%';
      if (btnFit) btnFit.classList.add('active');
      if (btn100) btn100.classList.remove('active');
    } else {
      tablet.style.transform = 'scale(1)';
      if (indicator) indicator.innerText = '100%';
      if (btn100) btn100.classList.add('active');
      if (btnFit) btnFit.classList.remove('active');
    }
  };

  window.setScaleMode = function (mode) {
    currentMode = mode;
    window.updateScale();
  };

  window.toggleFullscreen = function () {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  let isNavigating = false;
  window.navigateToPage = function (url, indicatorLeft) {
    if (isNavigating) return;
    isNavigating = true;
    const navIndicator = document.getElementById('nav-indicator');
    if (navIndicator && typeof indicatorLeft === 'number') {
      navIndicator.style.transition = 'left 0.22s cubic-bezier(0.4, 0, 0.2, 1)';
      navIndicator.style.left = indicatorLeft + 'px';
    }
    const vp = document.getElementById('viewport-container');
    if (vp) vp.classList.add('page-leaving');
    setTimeout(() => {
      window.location.href = url;
    }, 170);
  };

  function alignActiveIndicator() {
    const activeTab = document.querySelector('.nav-tab-item.active');
    const navBar = document.querySelector('[data-node-id="114:831"]');
    const navInd = document.getElementById('nav-indicator');
    if (!activeTab || !navBar || !navInd) return;
    const textEl = activeTab.querySelector('p') || activeTab;
    const navRect = navBar.getBoundingClientRect();
    const txtRect = textEl.getBoundingClientRect();
    if (navRect.width > 0 && txtRect.width > 0) {
      const scale = navRect.width / 2000;
      const relCenter = (txtRect.left + txtRect.width / 2 - navRect.left) / (scale || 1);
      navInd.style.left = Math.round(relCenter - 14) + 'px';
    }
  }

  injectStyles();
  document.title = `威学100 - ${cfg.name}页面`;
  document.body.insertAdjacentHTML('afterbegin', renderHtml());

  window.addEventListener('pageshow', () => {
    isNavigating = false;
    const vp = document.getElementById('viewport-container');
    if (vp) vp.classList.remove('page-leaving');
  });

  window.addEventListener('resize', () => {
    window.updateScale();
    alignActiveIndicator();
  });

  window.addEventListener('DOMContentLoaded', () => {
    window.updateScale();
    alignActiveIndicator();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(alignActiveIndicator).catch(() => {});
    }

    document.querySelectorAll('[data-node-id="114:1391"], [data-node-id="114:1418"]').forEach((el) => {
      el.classList.add('btn-go');
    });

    const cardMap = [
      { id: '114:1394', title: '校内同步' },
      { id: '114:1340', title: '进阶培优' },
      { id: '114:959', title: 'AI讲题' },
      { id: '114:1199', title: 'AI精准练' },
      { id: '114:1554', title: cfg.cards[0].title },
      { id: '114:1571', title: cfg.cards[1].title },
      { id: '114:1594', title: cfg.cards[2].title },
      { id: '114:1621', title: cfg.cards[3].title }
    ];

    cardMap.forEach((item) => {
      const el = document.querySelector(`[data-node-id="${item.id}"]`);
      if (el) {
        el.classList.add('interactive-card');
        el.addEventListener('click', () => {
          window.showToast('进入专项：' + item.title);
        });
      }
    });
  });
})();
