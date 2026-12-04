/**
 * 科目学习页面统一主视图模板 (前端/科目/公共/页面/科目主视图.js)
 */
(function (global) {
  'use strict';
  const S = (global.__SubjectCtx = global.__SubjectCtx || {});
  const SUBJECT_ASSET = window.SUBJECT_ASSET_BASE || '../公共/资源/';
  const SHARED_ASSET = '../../公共/资源/';
  const subjectKey = window.SUBJECT_KEY || 'math';
  const cfg = S.SUBJECT_CONFIGS[subjectKey] || S.SUBJECT_CONFIGS.math;

  function renderNavTabs() {
    return S.NAV_TABS.map((tab) => {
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
          <img alt="" class="absolute h-[1200px] left-0 max-w-none pointer-events-none top-0 w-[2000px]" data-node-id="114:824" src="${SUBJECT_ASSET}科目_页面背景图.png">
        </div>

        <div class="absolute h-[48px] left-0 top-0 w-[2000px]" data-node-id="114:830" data-name="顶部状态栏"></div>
        <div class="absolute h-[96px] left-0 overflow-clip top-[36px] w-[2000px]" data-node-id="114:831" data-name="导航栏">
          <div class="-translate-y-1/2 absolute content-stretch flex items-center left-[100px] top-1/2" data-node-id="114:832">
            ${renderNavTabs()}
          </div>
          <div id="nav-indicator" class="absolute h-[6px] top-[82px] w-[28px]" data-node-id="114:847" style="left: ${cfg.navLeft}px;">
            <div class="absolute inset-[-66.67%_-14.29%]">
              <img alt="" class="block max-w-none size-full" src="${SHARED_ASSET}导航微笑下划线.svg">
            </div>
          </div>
        </div>

        <div class="contents relative size-full" data-node-id="114:1336">
          <div class="absolute h-[510px] left-[100px] top-[154px] w-[980px]" data-node-id="114:1337">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_校内同步素材_04.svg" />
          </div>
          <div class="absolute h-[42px] left-[132px] pointer-events-none top-[182px] w-[136px]" data-node-id="114:1338">
            <img alt="校内同步" class="block max-w-none size-full" src="${SUBJECT_ASSET}科目_校内同步标题.svg" />
          </div>
          <div class="absolute h-[462px] left-[124px] top-[178px] w-[932px]" data-node-id="114:1339">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_校内同步素材_05.svg" />
          </div>
          <div class="absolute contents left-[602px] top-[270px]" data-node-id="114:1340">
            <div class="absolute h-[346px] left-[602px] rounded-[24px] top-[270px] w-[430px]" data-node-id="114:1342" style="background-image: linear-gradient(138.37861433825606deg, rgb(253, 245, 222) 9.5594%, rgb(255, 244, 224) 85.21%);"></div>
            <div class="absolute contents left-[602px] top-[270px]" data-node-id="114:1343" data-name="33">
              <div class="absolute h-[187.289px] left-[636px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-34px_-197px] mask-size-[430px_346px] top-[467px] w-[420px]" data-node-id="114:1345" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_校内同步素材_06.svg'); mask-image: url('${SUBJECT_ASSET}科目_校内同步素材_06.svg');">
                <div class="absolute inset-[-21.36%_-8.14%_-21.36%_-6.67%]">
                  <img alt="" class="block max-w-none size-full" src="${SUBJECT_ASSET}科目_校内同步素材_07.svg" />
                </div>
              </div>
            </div>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Semibold'] leading-[42px] left-[634px] not-italic text-[#2c2d2f] text-[34px] top-[302px] whitespace-nowrap" data-node-id="114:1347">
              进阶培优
            </p>
            <div class="absolute h-[17px] left-[872px] top-[566px] w-[123px]" data-node-id="114:1348">
              <div class="absolute inset-[-145.29%_-20.08%]">
                <img alt="" class="block max-w-none size-full" src="${SUBJECT_ASSET}科目_校内同步素材_01.svg" />
              </div>
            </div>
            <div class="absolute left-[864px] size-[140px] top-[446px]" data-node-id="114:1374" data-name="图标王牌">
              <div class="absolute h-[125.417px] left-[11.67px] top-[8.75px] w-[116.667px]" data-node-id="114:1375">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_校内同步素材_02.svg" />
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
              <div class="absolute h-[187.289px] left-[182px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-34px_-197px] mask-size-[430px_346px] top-[467px] w-[420px]" data-node-id="114:1399" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_校内同步素材_06.svg'); mask-image: url('${SUBJECT_ASSET}科目_校内同步素材_06.svg');">
                <div class="absolute inset-[-21.36%_-8.14%_-21.36%_-6.67%]">
                  <img alt="" class="block max-w-none size-full" src="${SUBJECT_ASSET}科目_校内同步素材_08.svg" />
                </div>
              </div>
              <div class="absolute h-[139.58px] left-[393.48px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-245.481px_-179px] mask-size-[430px_346px] top-[449px] w-[129.212px]" data-node-id="114:1400" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_校内同步素材_06.svg'); mask-image: url('${SUBJECT_ASSET}科目_校内同步素材_06.svg');">
                <div class="absolute inset-[0_-14.51%_-14.89%_-18.52%]">
                  <img alt="" class="block max-w-none size-full" src="${SUBJECT_ASSET}科目_校内同步素材_03.svg" />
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
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_19.svg" />
            </div>
            <div class="absolute h-[462px] left-[1135px] top-[178px] w-[740px]" data-node-id="114:957">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_20.svg" />
            </div>
            <div class="absolute h-[42px] left-[1143px] pointer-events-none top-[182px] w-[103px]" data-node-id="114:958">
              <img alt="AI学习" class="block max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学标题.svg" />
            </div>
            <div class="absolute contents left-[1159px] top-[220px]" data-node-id="114:959">
              <div class="absolute h-[161px] left-[1159px] rounded-[24px] top-[270px] w-[692px]" data-node-id="114:960" style="background-image: linear-gradient(97.99856093024991deg, rgb(255, 241, 241) 3.0243%, rgb(255, 214, 214) 94.422%);"></div>
              <div class="absolute h-[161px] left-[1159px] top-[270px] w-[692px]" data-node-id="114:961" data-name="背景线">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_01.svg" />
              </div>
              <div class="absolute contents left-[1469px] top-[270px]" data-node-id="114:1164" data-name="背景纹理1">
                <div class="absolute h-[106.456px] left-[1536px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-67px_0.001px] mask-size-[407px_123px] top-[270px] w-[110px]" data-node-id="114:1166" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_AI学素材_02.svg'); mask-image: url('${SUBJECT_ASSET}科目_AI学素材_02.svg');" data-name="背景纹理1">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_03.svg" />
                </div>
              </div>
              <div class="absolute contents left-[1532px] top-[220px]" data-node-id="114:1169" data-name="女老师">
                <div class="absolute left-[1517px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[15px_-24px] mask-size-[180px_211px] size-[260px] top-[244px]" data-node-id="114:1171" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_AI学素材_05.svg'); mask-image: url('${SUBJECT_ASSET}科目_AI学素材_05.svg');" data-name="图片 3 1">
                  <img alt="" class="absolute inset-0 max-w-none object-cover pointer-events-none size-full" src="${SHARED_ASSET}AI超级老师立绘.png" />
                </div>
              </div>
              <div class="absolute h-[131px] left-[1595px] top-[300px] w-[256px]" data-node-id="114:1173" data-name="背景纹理2">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_04.svg" />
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
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_06.svg" />
                </div>
              </div>
              <div class="absolute contents left-[1541px] top-[363px]" data-node-id="114:1190">
                <div class="absolute bg-[#ffe8e2] left-[1541px] rounded-[34.167px] size-[40px] top-[363px]" data-node-id="114:1191"></div>
                <div class="-translate-y-1/2 absolute h-[28px] left-[77.35%] right-[21.25%] top-[calc(50%-217px)]" data-node-id="114:1192" data-name="icon_sel">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_11.svg" />
                </div>
              </div>
            </div>
            <div class="absolute contents left-[1159px] top-[455px]" data-node-id="114:1199">
              <div class="absolute h-[161px] left-[1159px] rounded-[24px] top-[455px] w-[692px]" data-node-id="114:1200" style="background-image: linear-gradient(96.87924200936867deg, rgb(236, 235, 253) 13.9%, rgb(209, 215, 253) 97.825%);"></div>
              <div class="absolute contents left-[1159px] top-[455px]" data-node-id="114:1201" data-name="Mask group">
                <div class="absolute contents left-[1428px] top-[499px]" data-node-id="114:1203">
                  <div class="absolute h-[88.618px] left-[1568px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-409px_-104.002px] mask-size-[692px_161px] top-[559px] w-[48px]" data-node-id="114:1204" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg'); mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg');">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_08.svg" />
                  </div>
                  <div class="absolute h-[88.618px] left-[1496px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-337px_-44.002px] mask-size-[692px_161px] top-[499px] w-[48px]" data-node-id="114:1208" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg'); mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg');">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_09.svg" />
                  </div>
                  <div class="absolute h-[88.618px] left-[1428px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-269px_-85.002px] mask-size-[692px_161px] top-[540px] w-[48px]" data-node-id="114:1212" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg'); mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg');">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_10.svg" />
                  </div>
                  <div class="absolute h-[88.618px] left-[1661px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-502px_-58.002px] mask-size-[692px_161px] top-[513px] w-[48px]" data-node-id="114:1216" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg'); mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg');">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_08.svg" />
                  </div>
                  <div class="absolute h-[88.618px] left-[1766px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-607px_-92.002px] mask-size-[692px_161px] top-[547px] w-[48px]" data-node-id="114:1220" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg'); mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg');">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_08.svg" />
                  </div>
                </div>
                <div class="absolute contents left-[1536px] top-[480.32px]" data-node-id="114:1224">
                  <div class="absolute contents left-[1559px] top-[514px]" data-node-id="114:1225">
                    <div class="absolute left-[1559px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-400px_-59px] mask-size-[692px_161px] size-[64px] top-[514px]" data-node-id="114:1226" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg'); mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg');" data-name="Mask group">
                      <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_12.svg" />
                    </div>
                    <div class="absolute h-[42.002px] left-[1570px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-411px_-69.997px] mask-size-[692px_161px] top-[525px] w-[42px]" data-node-id="114:1236" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg'); mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg');" data-name="Mask group">
                      <div class="absolute inset-[-0.13%_0]">
                        <img alt="" class="block max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_13.svg" />
                      </div>
                    </div>
                  </div>
                  <div class="absolute h-[35.5px] left-[1591px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-432px_-47px] mask-size-[692px_161px] top-[502px] w-[68.5px]" data-node-id="114:1246" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg'); mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg');">
                    <div class="absolute inset-[-5.63%_-2.92%]">
                      <img alt="" class="block max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_21.svg" />
                    </div>
                  </div>
                  <div class="absolute flex h-[53.173px] items-center justify-center left-[1536px] top-[486.66px] w-[45.503px]" data-node-id="114:1247">
                    <div class="flex-none rotate-[-114.97deg]">
                      <div class="h-[29.217px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-376.998px_-31.664px] mask-size-[692px_161px] relative w-[45.05px]" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg'); mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg');">
                        <div class="absolute inset-[-6.85%_-4.44%]">
                          <img alt="" class="block max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_23.svg" />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class="absolute flex h-[67.357px] items-center justify-center left-[1700px] top-[480.32px] w-[66.001px]" data-node-id="114:1248">
                    <div class="flex-none rotate-[46.97deg]">
                      <div class="h-[33.234px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-541px_-25.322px] mask-size-[692px_161px] relative w-[61.12px]" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg'); mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg');">
                        <div class="absolute inset-[-6.02%_-3.27%]">
                          <img alt="" class="block max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_22.svg" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div class="absolute contents left-[1657px] top-[473px]" data-node-id="114:1249">
                  <div class="absolute left-[1657px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-498px_-18px] mask-size-[692px_161px] size-[56px] top-[473px]" data-node-id="114:1250" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg'); mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg');" data-name="Mask group">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_14.svg" />
                  </div>
                  <div class="absolute left-[1666.63px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-507.625px_-27.625px] mask-size-[692px_161px] size-[36.75px] top-[482.63px]" data-node-id="114:1260" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg'); mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg');" data-name="Mask group">
                    <div class="absolute inset-[-0.13%_0]">
                      <img alt="" class="block max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_15.svg" />
                    </div>
                  </div>
                </div>
                <div class="absolute contents left-[1498px] top-[477px]" data-node-id="114:1270">
                  <div class="absolute left-[1498px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-339px_-22px] mask-size-[692px_161px] size-[44px] top-[477px]" data-node-id="114:1271" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg'); mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg');" data-name="Mask group">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_16.svg" />
                  </div>
                  <div class="absolute left-[1505.56px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-346.563px_-29.563px] mask-size-[692px_161px] size-[28.875px] top-[484.56px]" data-node-id="114:1281" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg'); mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg');" data-name="Mask group">
                    <div class="absolute inset-[-0.13%_0]">
                      <img alt="" class="block max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_17.svg" />
                    </div>
                  </div>
                </div>
                <div class="absolute contents left-[1758px] top-[502px]" data-node-id="114:1291">
                  <div class="absolute left-[1758px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-599px_-47px] mask-size-[692px_161px] size-[64px] top-[502px]" data-node-id="114:1292" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg'); mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg');" data-name="Mask group">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_12.svg" />
                  </div>
                  <div class="absolute left-[1769px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-610px_-58px] mask-size-[692px_161px] size-[42px] top-[513px]" data-node-id="114:1302" style="-webkit-mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg'); mask-image: url('${SUBJECT_ASSET}科目_AI学素材_07.svg');" data-name="Mask group">
                    <div class="absolute inset-[-0.13%_0]">
                      <img alt="" class="block max-w-none size-full" src="${SUBJECT_ASSET}科目_AI学素材_18.svg" />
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
                <img alt="" class="absolute inset-0 max-w-none mix-blend-plus-lighter object-cover pointer-events-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_11.png" />
              </div>
              <div class="absolute left-[800px] top-[-549px] w-[800px] h-[800px] opacity-[0.14]" data-node-id="114:1506" data-name="image 460">
                <img alt="" class="absolute inset-0 max-w-none mix-blend-plus-lighter object-cover pointer-events-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_11.png" />
              </div>
              <div class="absolute h-[256.455px] left-[1173px] top-0 w-[460px]" data-node-id="114:1507">
                <img alt="" class="block max-w-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_05.svg" />
              </div>
              <div class="absolute left-[1262px] top-[25px] w-[80px] h-[146.07px]" data-node-id="114:1513">
                <img alt="" class="block size-full max-w-none" src="${SUBJECT_ASSET}科目_专项练习素材_16.svg" />
              </div>
              <div class="absolute left-[1467px] top-[25px] w-[80px] h-[147px]" data-node-id="114:1530">
                <img alt="" class="block size-full max-w-none" src="${SUBJECT_ASSET}科目_专项练习素材_17.svg" />
              </div>
              <div class="absolute left-[1328px] top-[4px] size-[140px]" data-node-id="114:1512" data-name="抠出图标 (2) 1">
                <img alt="" class="absolute inset-0 max-w-none object-cover pointer-events-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_01.png" />
              </div>
            </div>
            <p class="[word-break:break-word] absolute font-['MiSans:Regular'] leading-[40px] left-[368px] not-italic opacity-65 text-[#71431e] text-[24px] top-[737px] w-[570px]" data-node-id="114:1547">
              核心能力项集中练，解决薄弱偏科，突破总分瓶颈。
            </p>
            <div class="absolute contents left-[132px] top-[728px]" data-node-id="114:1548">
              <div class="absolute h-[42px] left-[132px] pointer-events-none top-[728px] w-[160px]" data-node-id="114:1549">
                <img alt="专项练习" class="block max-w-none size-full" src="${SUBJECT_ASSET}科目_专项练习标题.svg" />
              </div>
              <div class="absolute h-[32px] left-[276px] pointer-events-none top-[736px] w-[74px]" data-node-id="114:1550">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_10.svg" />
              </div>
            </div>
          </div>
        </div>

        <div class="absolute contents left-[124px] top-[824px]" data-node-id="114:1554" data-name="1">
          <div class="absolute contents left-[124px] top-[824px]" data-node-id="114:1555">
            <div class="absolute h-[144px] left-[124px] top-[824px] w-[420px]" data-node-id="114:1556">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_12.svg" />
            </div>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Semibold'] leading-[36px] left-[156px] not-italic text-[#2c2d2f] text-[28px] top-[844px] whitespace-nowrap" data-node-id="114:1557">
              ${c1.title}
            </p>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[26px] left-[156px] not-italic text-[#939599] text-[22px] top-[892px] whitespace-nowrap" data-node-id="114:1558">
              ${c1.desc}
            </p>
            <div class="absolute left-[502px] size-[42px] top-[926px]" data-node-id="114:1559">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_06.svg" />
            </div>
            <div class="absolute contents left-[440px] top-[846px]" data-node-id="114:1562">
              <div class="absolute left-[440px] size-[56px] top-[846px]" data-node-id="114:1564">
                <div class="-translate-y-1/2 absolute h-[47.25px] left-[4.69%] right-[4.69%] top-1/2" data-node-id="114:1565">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_04.svg" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="absolute contents left-[568px] top-[824px]" data-node-id="114:1571" data-name="2">
          <div class="absolute contents left-[568px] top-[824px]" data-node-id="114:1572">
            <div class="absolute h-[144px] left-[568px] top-[824px] w-[420px]" data-node-id="114:1573">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_13.svg" />
            </div>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Semibold'] leading-[36px] left-[600px] not-italic text-[#2c2d2f] text-[28px] top-[844px] whitespace-nowrap" data-node-id="114:1578">
              ${c2.title}
            </p>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[26px] left-[600px] not-italic text-[#939599] text-[22px] top-[892px] whitespace-nowrap" data-node-id="114:1579">
              ${c2.desc}
            </p>
            <div class="absolute left-[946px] size-[42px] top-[926px]" data-node-id="114:1580">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SHARED_ASSET}卡片角标装饰B.svg" />
            </div>
            <div class="absolute contents left-[892px] top-[846px]" data-node-id="114:1583">
              <div class="absolute left-[892px] size-[56px] top-[846px]" data-node-id="114:1585">
                <div class="absolute h-[55px] left-[4px] top-px w-[48px]" data-node-id="114:1586">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_03.svg" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="absolute contents left-[1012px] top-[824px]" data-node-id="114:1594" data-name="3">
          <div class="absolute contents left-[1012px] top-[824px]" data-node-id="114:1595">
            <div class="absolute h-[144px] left-[1012px] top-[824px] w-[420px]" data-node-id="114:1596">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_14.svg" />
            </div>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Semibold'] leading-[36px] left-[1044px] not-italic text-[#2c2d2f] text-[28px] top-[844px] whitespace-nowrap" data-node-id="114:1601">
              ${c3.title}
            </p>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[26px] left-[1044px] not-italic text-[#939599] text-[22px] top-[892px] whitespace-nowrap" data-node-id="114:1602">
              ${c3.desc}
            </p>
            <div class="absolute left-[1390px] size-[42px] top-[926px]" data-node-id="114:1603">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SHARED_ASSET}卡片角标装饰A.svg" />
            </div>
            <div class="absolute left-[1336px] size-[56px] top-[846px]" data-node-id="114:1606">
              <div class="absolute contents left-[2px] top-[3px]" data-node-id="114:1607">
                <div class="absolute contents left-[2px] top-[3px]" data-node-id="114:1608">
                  <div class="absolute contents left-[2px] top-[3px]" data-node-id="114:1610">
                    <div class="absolute bg-[#ff8933] left-[10px] rounded-[10px] size-[44px] top-[9px]" data-node-id="114:1611"></div>
                    <div class="absolute h-[50px] left-[2px] top-[3px] w-[44px]" data-node-id="114:1612">
                      <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_08.svg" />
                    </div>
                  </div>
                </div>
                <div class="absolute left-[21px] size-[6px] top-[25px]" data-node-id="114:1617">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_02.svg" />
                </div>
                <div class="absolute left-[21px] size-[6px] top-[37px]" data-node-id="114:1618">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_02.svg" />
                </div>
                <div class="absolute left-[33px] size-[6px] top-[25px]" data-node-id="114:1619">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_02.svg" />
                </div>
                <div class="absolute left-[33px] size-[6px] top-[37px]" data-node-id="114:1620">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_02.svg" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="absolute contents left-[1456px] top-[824px]" data-node-id="114:1621" data-name="4">
          <div class="absolute contents left-[1456px] top-[824px]" data-node-id="114:1622">
            <div class="absolute h-[144px] left-[1456px] top-[824px] w-[420px]" data-node-id="114:1623">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_15.svg" />
            </div>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Semibold'] leading-[36px] left-[1488px] not-italic text-[#2c2d2f] text-[28px] top-[844px] whitespace-nowrap" data-node-id="114:1628">
              ${c4.title}
            </p>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[26px] left-[1488px] not-italic text-[#939599] text-[22px] top-[892px] whitespace-nowrap" data-node-id="114:1629">
              ${c4.desc}
            </p>
            <div class="absolute left-[1834px] size-[42px] top-[926px]" data-node-id="114:1630">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_07.svg" />
            </div>
            <div class="absolute contents left-[1780px] top-[846px]" data-node-id="114:1633">
              <div class="absolute left-[1780px] size-[56px] top-[846px]" data-node-id="114:1635">
                <div class="absolute inset-[3.57%_0.97%_3.88%_1.79%]" data-node-id="114:1636">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SUBJECT_ASSET}科目_专项练习素材_09.svg" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="-translate-x-1/2 absolute contents left-1/2 top-[1048px]" data-node-id="114:852">
          <div class="-translate-x-1/2 absolute h-[80px] left-1/2 top-[1097px] w-[1150px]" data-node-id="114:855" data-name="01">
            <div class="absolute inset-[0_0.4%]">
              <img alt="" class="block max-w-none size-full" src="${SHARED_ASSET}公共装饰图标.svg">
            </div>
          </div>
          <div class="absolute contents left-[476px] top-[1048px]" data-node-id="114:856">
            <div class="absolute contents left-[480px] top-[1048px]">
              <div class="absolute bg-[#cceef6] left-[480px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="navigateToPage('../../查词/index.html')">
                <div class="absolute left-[14px] top-[14px] size-[52px]">
                  <img alt="查词" class="absolute block inset-0 max-w-none size-full" src="${SHARED_ASSET}查词图标.svg">
                </div>
              </div>
            </div>
            <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[520px] not-italic text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap">
              查词
            </p>
            <div class="absolute contents left-[640px] top-[1048px]" data-node-id="114:857">
              <div class="absolute bg-[#f2dcdd] left-[640px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="showToast('打开试卷中心')">
                <div class="absolute contents left-[653px] top-[1061px]">
                  <div class="absolute h-[44.408px] left-[14px] top-[18px] w-[52.5px]">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SHARED_ASSET}底部工具栏装饰.svg">
                  </div>
                </div>
              </div>
            </div>
            <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[680px] not-italic text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap">
              试卷中心
            </p>
            <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[840px] not-italic text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap">
              王牌练习
            </p>
            <div class="absolute contents left-[800px] top-[1048px]">
              <div class="absolute bg-[#f1dcce] left-[800px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="showToast('打开王牌练习')">
                <div class="absolute contents left-[817px] top-[1064px]">
                  <div class="absolute bg-[#f3be96] h-[48px] left-[22px] rounded-[10px] top-[16px] w-[42px]"></div>
                  <div class="absolute h-[48px] left-[17px] top-[16px] w-[42px]">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SHARED_ASSET}王牌练习底板.svg">
                  </div>
                  <div class="absolute h-[30px] left-[26px] top-[25px] w-[24px]">
                    <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SHARED_ASSET}王牌练习题卡图标.svg">
                  </div>
                </div>
              </div>
            </div>
            <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[1000px] not-italic text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap">
              计算器
            </p>
            <div class="absolute contents left-[960px] top-[1048px]">
              <div class="absolute bg-[#c9dbff] left-[960px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="navigateToPage('../../计算器/index.html')">
                <div class="absolute left-[14px] top-[14px] size-[52px]">
                  <img alt="计算器" class="absolute block inset-0 max-w-none size-full" src="${SHARED_ASSET}计算器图标.svg">
                </div>
              </div>
            </div>
            <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[1160px] not-italic text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap">
              背单词
            </p>
            <div class="absolute contents left-[1120px] top-[1048px]">
              <div class="absolute bg-[#c1ecca] left-[1120px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="showToast('打开背单词')">
                <div class="absolute h-[48.002px] left-[15px] top-[16px] w-[48px]">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SHARED_ASSET}背单词书本图标.svg">
                </div>
              </div>
            </div>
            <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[1320px] not-italic text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap">
              错题本
            </p>
            <div class="absolute contents left-[1280px] top-[1048px]">
              <div class="absolute bg-[#f0d1e9] left-[1280px] opacity-95 rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="showToast('打开错题本')">
                <div class="absolute h-[48px] left-[17px] top-[16px] w-[47px]">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SHARED_ASSET}错题本图标.svg">
                </div>
              </div>
            </div>
            <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[28px] left-[1480px] not-italic text-[#2c2d2f] text-[20px] text-center top-[1140px] whitespace-nowrap">
              设置
            </p>
            <div class="absolute contents left-[1440px] top-[1048px]">
              <div class="absolute bg-[#c5ccf0] left-[1440px] opacity-95 rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" onclick="navigateToPage('../../个人中心/index.html')">
                <div class="absolute left-[10px] size-[60px] top-[10px]">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SHARED_ASSET}个人设置齿轮图标.svg">
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="absolute contents left-[120px] top-[1048px]" data-node-id="114:934" data-name="01">
          <div class="absolute left-[120px] size-[120px] top-[1048px] dock-icon-btn" onclick="window.TabletAIAssistant && window.TabletAIAssistant.enterFullscreen()">
            <div class="absolute inset-[-0.5%]">
              <img alt="" class="block max-w-none size-full" src="${SHARED_ASSET}灵动球白底外环.svg">
            </div>
            <div class="absolute inset-0">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="${SHARED_ASSET}灵动球渐变光层.svg">
            </div>
            <div class="absolute bg-white h-[20px] left-[37px] rounded-[60px] top-[38px] w-[12px]"></div>
            <div class="absolute bg-white h-[20px] left-[71px] rounded-[60px] top-[38px] w-[12px]"></div>
          </div>
        </div>

      </div>
    </div>
  </div>`;
  }

  S.subjectKey = subjectKey;
  S.cfg = cfg;
  S.renderSubjectHtml = renderHtml;
})(window);
