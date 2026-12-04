/**
 * 平板端主首页视图模板 (前端/首页/页面/首页主视图.js)
 */
(function () {
  'use strict';
  const vp = document.getElementById('viewport-container');
  if (!vp) return;
  vp.innerHTML = `
    <div class="bg-white relative size-full" data-node-id="1:6" data-name="首页定稿">
      <!-- 与 AI老师页面一致的纯净浅灰蓝背景 (#dfe5f2) -->
      <div class="absolute inset-0 pointer-events-none" data-node-id="1:7" data-name="背景">
        <div class="absolute bg-[#dfe5f2] inset-0" data-node-id="1:8"></div>
      </div>
      <div class="absolute h-[48px] left-0 top-0 w-[2000px]" data-node-id="1:15" data-name="顶部状态栏" ></div>
      <div class="absolute h-[96px] left-0 overflow-clip top-[48px] w-[2000px]" data-node-id="1:16" data-name="导航栏">
        <div class="-translate-y-1/2 absolute content-stretch flex items-center left-[100px] top-1/2" data-node-id="1:17">
          <div class="content-stretch flex h-[96px] items-center pr-[28px] py-[20px] relative shrink-0" data-node-id="1:18">
            <div class="[word-break:break-word] flex flex-col font-['PingFang_SC:Semibold'] justify-center leading-[0] not-italic relative shrink-0 text-[#2c2d2f] text-[42px] whitespace-nowrap" data-node-id="1:19">
              <p class="leading-[54px]">首页</p>
            </div>
          </div>
          <div class="content-stretch flex h-[96px] items-center justify-center px-[28px] py-[20px] relative shrink-0" data-node-id="1:20">
            <div class="[word-break:break-word] flex flex-col font-['PingFang_SC:Regular'] justify-center leading-[0] not-italic opacity-88 relative shrink-0 text-[#6d7177] text-[36px] whitespace-nowrap" data-node-id="1:21">
              <p class="leading-[44px]">Ai老师</p>
            </div>
          </div>
          <div class="content-stretch flex h-[96px] items-center px-[28px] py-[20px] relative shrink-0" data-node-id="1:22">
            <div class="[word-break:break-word] flex flex-col font-['PingFang_SC:Regular'] justify-center leading-[0] not-italic opacity-88 relative shrink-0 text-[#616366] text-[36px] whitespace-nowrap" data-node-id="1:23">
              <p class="leading-[44px]">数学</p>
            </div>
          </div>
          <div class="content-stretch flex h-[96px] items-center px-[28px] py-[20px] relative shrink-0" data-node-id="1:24">
            <div class="[word-break:break-word] flex flex-col font-['PingFang_SC:Regular'] justify-center leading-[0] not-italic opacity-88 relative shrink-0 text-[#616366] text-[36px] whitespace-nowrap" data-node-id="1:25">
              <p class="leading-[44px]">语文</p>
            </div>
          </div>
          <div class="content-stretch flex h-[96px] items-center px-[28px] py-[20px] relative shrink-0" data-node-id="1:26">
            <div class="[word-break:break-word] flex flex-col font-['PingFang_SC:Regular'] justify-center leading-[0] not-italic opacity-88 relative shrink-0 text-[#616366] text-[36px] whitespace-nowrap" data-node-id="1:27">
              <p class="leading-[44px]">英语</p>
            </div>
          </div>
          <div class="content-stretch flex h-[96px] items-center px-[28px] py-[20px] relative shrink-0" data-node-id="1:28">
            <div class="[word-break:break-word] flex flex-col font-['PingFang_SC:Regular'] justify-center leading-[0] not-italic opacity-88 relative shrink-0 text-[#616366] text-[36px] whitespace-nowrap" data-node-id="1:29">
              <p class="leading-[44px]">经济</p>
            </div>
          </div>
          <div class="content-stretch flex h-[96px] items-center px-[28px] py-[20px] relative shrink-0" data-node-id="1:30">
            <div class="[word-break:break-word] flex flex-col font-['PingFang_SC:Regular'] justify-center leading-[0] not-italic opacity-88 relative shrink-0 text-[#616366] text-[36px] whitespace-nowrap" data-node-id="1:31">
              <p class="leading-[44px]">地理</p>
            </div>
          </div>
        </div>
        <div class="absolute h-[6px] left-[132px] top-[82px] w-[28px]" data-node-id="1:32">
          <div class="absolute inset-[-66.67%_-14.29%]">
            <img alt="" class="block max-w-none size-full" src="../公共/资源/导航微笑下划线.svg" />
          </div>
        </div>
      </div>
      <div class="absolute contents left-[1292px] top-[164px]" data-node-id="1:35">
        <div class="absolute bg-[rgba(255,255,255,0.3)] h-[832px] left-[1292px] rounded-[36px] top-[164px] w-[608px]" data-node-id="1:36" ></div>
        <div class="absolute bg-white h-[784px] left-[1316px] rounded-[24px] top-[188px] w-[560px]" data-node-id="1:37" data-name="背景" style="overflow: hidden;" ></div>
        <div class="absolute left-[1316px] top-[188px] w-[560px] h-[784px] rounded-[24px] overflow-hidden" data-node-id="1:38" data-name="Mask group">
          <div class="absolute contents left-[24px] top-[686px]" data-node-id="1:40" data-name="12">
            <div class="absolute bg-[#f1f7ff] h-[124px] left-[24px] rounded-[24px] top-[686px] w-[512px]" data-node-id="1:41"></div>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Medium'] leading-[34px] left-[48px] not-italic text-[#2c2d2f] text-[26px] top-[710px] whitespace-nowrap" data-node-id="1:42">
              一元二次方程与复数
            </p>
            <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[48px] not-italic text-[#939599] text-[22px] top-[756px] whitespace-nowrap" data-node-id="1:43">
              专项练习
            </p>
            <div class="absolute left-[494px] size-[20px] top-[738px]" data-node-id="1:44">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_06.svg" />
            </div>
          </div>
        </div>
        <div class="absolute contents left-[1714px] top-[212px]" data-node-id="1:46">
          <div class="absolute bg-[#f1f7ff] h-[50px] left-[1714px] rounded-[100px] top-[212px] w-[138px]" data-node-id="1:47" ></div>
          <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[1783px] not-italic text-[#616366] text-[22px] text-center top-[222px] whitespace-nowrap" data-node-id="1:48">
            查看全部
          </p>
        </div>
        <p class="[word-break:break-word] absolute font-['PingFang_SC:Semibold'] leading-[42px] left-[1340px] not-italic text-[#2c2d2f] text-[34px] top-[216px] whitespace-nowrap" data-node-id="1:49">
          学习计划
        </p>
        <div class="absolute contents left-[1340px] top-[282px]" data-node-id="1:50" data-name="01">
          <div class="absolute bg-[#f1f7ff] h-[124px] left-[1340px] rounded-[24px] top-[282px] w-[512px]" data-node-id="1:51" ></div>
          <p class="[word-break:break-word] absolute font-['PingFang_SC:Medium'] leading-[34px] left-[1364px] not-italic text-[#2c2d2f] text-[26px] top-[306px] whitespace-nowrap" data-node-id="1:52">
            三角學：幾何中的應用
          </p>
          <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[1364px] not-italic text-[#939599] text-[22px] top-[352px] whitespace-nowrap" data-node-id="1:53">
            DSE数学核心考纲
          </p>
          <div class="absolute left-[1810px] size-[20px] top-[334px]" data-node-id="1:54">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_06.svg" />
          </div>
        </div>
        <div class="absolute contents left-[1340px] top-[430px]" data-node-id="1:56" data-name="9">
          <div class="absolute bg-[#f1f7ff] h-[124px] left-[1340px] rounded-[24px] top-[430px] w-[512px]" data-node-id="1:57" ></div>
          <p class="[word-break:break-word] absolute font-['PingFang_SC:Medium'] leading-[34px] left-[1364px] not-italic text-[#2c2d2f] text-[26px] top-[454px] whitespace-nowrap" data-node-id="1:58">
            函數與座標幾何突破
          </p>
          <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[1364px] not-italic text-[#939599] text-[22px] top-[500px] whitespace-nowrap" data-node-id="1:59">
            Ai 智能提分
          </p>
          <div class="absolute left-[1810px] size-[20px] top-[482px]" data-node-id="1:60">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_06.svg" />
          </div>
        </div>
        <div class="absolute contents left-[1340px] top-[578px]" data-node-id="1:62" data-name="10">
          <div class="absolute bg-[#f1f7ff] h-[124px] left-[1340px] rounded-[24px] top-[578px] w-[512px]" data-node-id="1:63" ></div>
          <p class="[word-break:break-word] absolute font-['PingFang_SC:Medium'] leading-[34px] left-[1364px] not-italic text-[#2c2d2f] text-[26px] top-[602px] whitespace-nowrap" data-node-id="1:64">
            平面與立體幾何攻坚
          </p>
          <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[1364px] not-italic text-[#939599] text-[22px] top-[648px] whitespace-nowrap" data-node-id="1:65">
            冲星特训
          </p>
          <div class="absolute left-[1810px] size-[20px] top-[630px]" data-node-id="1:66">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_06.svg" />
          </div>
        </div>
        <div class="absolute contents left-[1340px] top-[726px]" data-node-id="1:68" data-name="11">
          <div class="absolute bg-[#f1f7ff] h-[124px] left-[1340px] rounded-[24px] top-[726px] w-[512px]" data-node-id="1:69" ></div>
          <p class="[word-break:break-word] absolute font-['PingFang_SC:Medium'] leading-[34px] left-[1364px] not-italic text-[#2c2d2f] text-[26px] top-[750px] whitespace-nowrap" data-node-id="1:70">
            DSE卷一跨章节综合特训
          </p>
          <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[1364px] not-italic text-[#939599] text-[22px] top-[796px] whitespace-nowrap" data-node-id="1:71">
            王牌培优
          </p>
          <div class="absolute left-[1810px] size-[20px] top-[778px]" data-node-id="1:72">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_06.svg" />
          </div>
        </div>
      </div>
      <div class="absolute contents left-[100px] top-[164px]" data-node-id="1:75">
        <div class="absolute h-[234px] left-[100px] top-[164px] w-[1160px]" data-node-id="1:76">
          <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_15.svg" />
        </div>
        <div class="absolute contents left-[124px] top-[182px]" data-node-id="1:77">
          <div class="absolute bg-[#feffff] h-[164px] left-[124px] rounded-[24px] top-[210px] w-[486px]" data-node-id="1:78" ></div>
          <div class="-translate-x-1/2 -translate-y-1/2 [word-break:break-word] absolute flex flex-col font-['PingFang_SC:Semibold'] justify-center leading-[0] left-[292px] not-italic text-[#2c2d2f] text-[32px] text-center top-[300px] whitespace-nowrap" data-node-id="1:79">
            <p class="leading-[40px]">威小小</p>
          </div>
          <div class="-translate-x-1/2 -translate-y-1/2 [word-break:break-word] absolute flex flex-col font-['PingFang_SC:Regular'] justify-center leading-[0] left-[292px] not-italic text-[#939599] text-[24px] text-center top-[340px] whitespace-nowrap" data-node-id="1:80">
            <p class="leading-[32px]">中六</p>
          </div>
          <div class="absolute left-[248px] top-[182px] size-[88px] z-10" data-node-id="1:81" data-name="头像">
            <div class="absolute inset-[-4px]">
              <img alt="" class="block max-w-none size-full" src="资源/首页_装饰矢量_02.svg" />
            </div>
            <div class="absolute inset-0 rounded-full overflow-hidden">
              <img alt="头像" class="absolute left-[-16px] top-[4px] w-[120px] h-[120px] max-w-none object-cover pointer-events-none" src="资源/首页_主视觉老师插画.png" />
            </div>
          </div>
          <div class="absolute contents left-[410px] top-[188px]" data-node-id="1:86">
            <div class="absolute h-[186px] left-[410px] top-[188px] w-[470px]" data-node-id="1:87">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_16.svg" />
            </div>
            <div class="[word-break:break-word] absolute h-[76px] left-[628px] not-italic text-center top-[243px] w-[116px] whitespace-nowrap" data-node-id="1:88">
              <p class="-translate-x-1/2 absolute font-['PingFang_SC:Regular'] leading-[30px] left-1/2 text-[#939599] text-[22px] top-[46px]" data-node-id="1:89">
                排名
              </p>
              <p class="-translate-x-1/2 absolute font-['PingFang_SC:Semibold'] leading-[42px] left-[calc(50%+0.5px)] text-[#2c2d2f] text-[34px] top-0" data-node-id="1:90">
                10
              </p>
            </div>
            <div class="[word-break:break-word] absolute h-[76px] left-[750px] not-italic text-center top-[243px] w-[116px] whitespace-nowrap" data-node-id="1:91">
              <p class="-translate-x-1/2 absolute font-['PingFang_SC:Regular'] leading-[30px] left-1/2 text-[#939599] text-[22px] top-[46px]" data-node-id="1:92">
                等级
              </p>
              <p class="-translate-x-1/2 absolute font-['PingFang_SC:Semibold'] leading-[42px] left-[calc(50%+0.5px)] text-[#2c2d2f] text-[34px] top-0" data-node-id="1:93">
                4
              </p>
            </div>
            <div class="[word-break:break-word] absolute h-[76px] left-[506px] not-italic top-[243px] w-[116px] whitespace-nowrap" data-node-id="1:94">
              <p class="-translate-x-1/2 absolute font-['PingFang_SC:Regular'] leading-[30px] left-1/2 text-[#939599] text-[22px] text-center top-[46px]" data-node-id="1:95">
                学习时长
              </p>
              <p class="-translate-x-1/2 absolute font-['PingFang_SC:Semibold'] leading-[42px] left-[calc(50%-11px)] text-[#2c2d2f] text-[34px] text-center top-0" data-node-id="1:96">
                364
              </p>
              <p class="absolute font-['PingFang_SC:Regular'] leading-[32px] left-[calc(50%+22px)] text-[#2c2d2f] text-[20px] top-[8px]" data-node-id="1:97">
                时
              </p>
            </div>
          </div>
        </div>
        <div class="absolute contents left-[904px] top-[188px]" data-node-id="1:98">
          <div class="absolute bg-gradient-to-b from-[#ddf6d9] h-[186px] left-[904px] rounded-[24px] to-[#fdfffd] top-[188px] w-[332px]" data-node-id="1:99" ></div>
          <div class="absolute h-[120px] left-[1105px] top-[224px] w-[95.217px]" data-node-id="1:101" data-name="组 1 3">
            <img alt="" class="absolute inset-0 max-w-none object-cover pointer-events-none size-full" src="资源/首页_插画图_03.png" />
          </div>
          <div class="absolute left-[1091px] size-[24px] top-[288px]" data-node-id="1:102">
            <div class="absolute inset-[10.49%]">
              <img alt="" class="block max-w-none size-full" src="资源/首页_装饰矢量_23.svg" />
            </div>
          </div>
          <div class="absolute flex items-center justify-center left-[1200.8px] size-[22.409px] top-[224.8px]" data-node-id="1:103">
            <div class="flex-none rotate-[37.04deg]">
              <div class="relative size-[16px]">
                <div class="absolute inset-[10.49%]">
                  <img alt="" class="block max-w-none size-full" src="资源/首页_装饰矢量_24.svg" />
                </div>
              </div>
            </div>
          </div>
          <div class="absolute flex items-center justify-center left-[1076.6px] size-[19.608px] top-[238.8px]" data-node-id="1:104">
            <div class="flex-none rotate-[37.04deg]">
              <div class="relative size-[14px]">
                <div class="absolute inset-[8.99%]">
                  <img alt="" class="block max-w-none size-full" src="资源/首页_装饰矢量_25.svg" />
                </div>
              </div>
            </div>
          </div>
          <div class="absolute h-[40px] left-[952px] top-[219px] w-[112px]" data-node-id="1:105">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_22.svg" />
          </div>
          <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[20px] left-[982px] not-italic text-[#2c2d2f] text-[20px] top-[229px] whitespace-nowrap" data-node-id="1:106">
            能量瓶
          </p>
          <div class="absolute flex h-[68.267px] items-center justify-center left-[924px] top-[199px] w-[64px]" data-node-id="1:109">
            <div class="-scale-y-100 flex-none rotate-180">
              <div class="h-[68.267px] opacity-64 relative w-[64px]" data-name="绿色 1">
                <img alt="" class="absolute inset-0 max-w-none object-cover pointer-events-none size-full" src="资源/首页_插画图_01.png" />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="absolute contents left-[100px] top-[399px]" data-node-id="1:111" data-name="banner">
        <div class="absolute h-[180px] left-[100px] pointer-events-none rounded-[32px] top-[430px] w-[1160px]" data-node-id="1:112">
          <div aria-hidden class="absolute inset-0 rounded-[32px]" style="background-image: linear-gradient(86.26821540364898deg, rgb(217, 250, 248) 4.5485%, rgb(168, 201, 254) 92.166%);" ></div>
          <div class="absolute inset-0 rounded-[inherit] shadow-[inset_0px_1px_0px_0px_rgba(255,255,255,0.61)]" ></div>
        </div>
        <div class="absolute h-[180px] left-[100px] top-[430px] w-[1160px]" data-node-id="1:113" data-name="Mask group">
          <img alt="" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/背景流光遮罩.svg" />
        </div>
        <div class="absolute left-[851px] top-[399px] w-[180px] h-[211px] overflow-hidden pointer-events-none z-10" data-node-id="1:325" data-name="REWNU">
          <img alt="AI超级老师" class="absolute left-[-34px] top-[6px] w-[280px] h-[280px] max-w-none object-cover" src="资源/首页_插画图_02.png" />
        </div>
        <div class="absolute content-stretch flex gap-[10px] items-center left-[140px] top-[534.06px]" data-node-id="1:361">
          <p class="[word-break:break-word] font-['MiSans:Regular'] leading-[40px] not-italic opacity-65 relative shrink-0 text-[#3a5980] text-[24px] whitespace-nowrap" data-node-id="1:362">
            答疑讲题
          </p>
          <div class="bg-[rgba(80,116,162,0.6)] h-[16px] relative shrink-0 w-px" data-node-id="1:363" ></div>
          <p class="[word-break:break-word] font-['MiSans:Regular'] leading-[40px] not-italic opacity-65 relative shrink-0 text-[#3a5980] text-[24px] whitespace-nowrap" data-node-id="1:364">
            口语私教
          </p>
          <div class="bg-[rgba(80,116,162,0.6)] h-[16px] relative shrink-0 w-px" data-node-id="1:365" ></div>
          <p class="[word-break:break-word] font-['MiSans:Regular'] leading-[40px] not-italic opacity-65 relative shrink-0 text-[#3a5980] text-[24px] whitespace-nowrap" data-node-id="1:366">
            诊断规划
          </p>
          <div class="bg-[rgba(80,116,162,0.6)] h-[16px] relative shrink-0 w-px" data-node-id="1:367" ></div>
          <p class="[word-break:break-word] font-['MiSans:Regular'] leading-[40px] not-italic opacity-65 relative shrink-0 text-[#3a5980] text-[24px] whitespace-nowrap" data-node-id="1:368">
            写作指导
          </p>
        </div>
        <div class="absolute contents left-[779px] top-[465px]" data-node-id="1:379" data-name="02">
          <div class="absolute contents left-[1008px] top-[465px]" data-node-id="1:380">
            <div class="absolute h-[15.59px] left-[1008px] top-[490.91px] w-[71.5px]" data-node-id="1:381">
              <div class="absolute inset-[-5.13%_-1.12%]">
                <img alt="" class="block max-w-none size-full" src="资源/首页_装饰矢量_27.svg" />
              </div>
            </div>
            <div class="absolute left-[1077px] size-[6px] top-[488px]" data-node-id="1:382">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_03.svg" />
            </div>
            <div class="absolute left-[1078px] size-[4px] top-[489px]" data-node-id="1:383">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_04.svg" />
            </div>
            <p class="-translate-x-1/2 [word-break:break-word] absolute font-['MiSans:Regular'] leading-[18px] left-[1048px] not-italic text-[#5173cd] text-[20px] text-center top-[465px] whitespace-nowrap" data-node-id="1:384">
              查缺补漏
            </p>
          </div>
          <div class="absolute contents left-[1017px] top-[543px]" data-node-id="1:385">
            <div class="absolute h-[15.59px] left-[1017px] top-[568.91px] w-[71.5px]" data-node-id="1:386">
              <div class="absolute inset-[-5.13%_-1.12%]">
                <img alt="" class="block max-w-none size-full" src="资源/首页_装饰矢量_27.svg" />
              </div>
            </div>
            <div class="absolute left-[1086px] size-[6px] top-[566px]" data-node-id="1:387">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_03.svg" />
            </div>
            <div class="absolute left-[1087px] size-[4px] top-[567px]" data-node-id="1:388">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_04.svg" />
            </div>
            <p class="-translate-x-1/2 [word-break:break-word] absolute font-['MiSans:Regular'] leading-[18px] left-[1057px] not-italic text-[#5173cd] text-[20px] text-center top-[543px] whitespace-nowrap" data-node-id="1:389">
              1V1讲解
            </p>
          </div>
          <div class="absolute contents left-[779px] top-[504px]" data-node-id="1:390">
            <div class="absolute flex h-[15.59px] items-center justify-center left-[784px] top-[530.91px] w-[71.5px]" data-node-id="1:391">
              <div class="-scale-y-100 flex-none rotate-180">
                <div class="h-[15.59px] relative w-[71.5px]">
                  <div class="absolute inset-[-5.13%_-1.12%]">
                    <img alt="" class="block max-w-none size-full" src="资源/首页_装饰矢量_27.svg" />
                  </div>
                </div>
              </div>
            </div>
            <div class="absolute left-[782px] size-[6px] top-[528px]" data-node-id="1:392">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_03.svg" />
            </div>
            <div class="absolute left-[783px] size-[4px] top-[529px]" data-node-id="1:393">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_04.svg" />
            </div>
            <p class="-translate-x-1/2 [word-break:break-word] absolute font-['MiSans:Regular'] leading-[18px] left-[819px] not-italic text-[#5173cd] text-[20px] text-center top-[504px] whitespace-nowrap" data-node-id="1:394">
              智能出题
            </p>
          </div>
        </div>
        <div class="absolute left-[130px] top-[457px] w-[400px] h-[82.528px] pointer-events-none" data-node-id="1:395" data-name="文案">
          <img alt="AI超级老师·全能辅导" class="block size-full max-w-none" src="资源/首页_AI老师标题.svg" />
        </div>
      </div>
      <div class="absolute contents left-[100px] top-[642px]" data-node-id="1:440">
        <div class="absolute h-[188px] left-[100px] top-[808px] w-[1160px]" data-node-id="1:442" data-name="01">
          <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_01.svg" />
        </div>
        <div class="absolute contents left-[100px] top-[642px]" data-node-id="91:2" data-name="banner">
          <div class="absolute flex h-[166px] items-center justify-center left-[100px] top-[642px] w-[1160px]" data-node-id="1:443">
            <div class="-scale-y-100 flex-none">
              <div class="h-[166px] pointer-events-none relative rounded-bl-[36px] rounded-br-[36px] w-[1160px]" data-name="02">
                <div aria-hidden class="absolute bg-gradient-to-t from-[#fcf2e6] inset-0 rounded-bl-[36px] rounded-br-[36px] to-[68.713%] to-white" ></div>
                <div class="absolute inset-0 rounded-[inherit] shadow-[inset_0px_1px_0px_0px_white]" ></div>
              </div>
            </div>
          </div>
          <div class="absolute contents left-[100px] top-[642px]" data-node-id="1:444" data-name="Mask group">
            <div class="absolute h-[274.141px] left-[722.49px] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[-622.494px_11px] mask-size-[1160px_166px] top-[631px] w-[460.41px]" data-node-id="1:446" style="-webkit-mask-image: url('资源/首页_装饰矢量_08.svg'); mask-image: url('资源/首页_装饰矢量_08.svg');">
              <div class="absolute inset-[-0.19%_-0.11%_-0.18%_-0.11%]">
                <img alt="" class="block max-w-none size-full" src="资源/首页_装饰矢量_09.svg" />
              </div>
            </div>
          </div>
          <div class="absolute contents left-[140.03px] top-[695px]" data-node-id="1:451" data-name="文案">
            <p class="[word-break:break-word] absolute font-['MiSans:Regular'] leading-[40px] left-[140.04px] not-italic opacity-65 text-[#71431e] text-[24px] top-[755px] w-[351.313px]" data-node-id="1:452">
              原班资深教研+金牌主讲联合研发
            </p>
            <div class="absolute left-[140.03px] top-[695px] w-[271px] h-[48px] pointer-events-none" data-node-id="1:453">
              <img alt="王牌名师课" class="block size-full max-w-none" src="资源/首页_名师课堂标题.svg" />
            </div>
          </div>
          <div class="absolute left-[788px] top-[642px] w-[355px] h-[166px] overflow-hidden pointer-events-none z-10" data-node-id="1:465" data-name="老师">
            <div class="absolute h-[100px] left-[60px] top-[52px] w-[237px]" data-node-id="1:467">
              <div class="absolute inset-[-60%_-25.32%]">
                <img alt="" class="block max-w-none size-full" src="资源/首页_装饰矢量_05.svg" />
              </div>
            </div>
            <div class="absolute h-[169.634px] left-[15px] top-[20px] w-[130px]" data-node-id="1:468" data-name="image 264">
              <div class="absolute inset-0 overflow-hidden pointer-events-none">
                <img alt="廖勇" class="absolute h-[96.26%] left-0 max-w-none top-[4.16%] w-full" src="资源/首页_插画图_05.png" />
              </div>
            </div>
            <div class="absolute h-[161.707px] left-[196px] top-[28px] w-[130px]" data-node-id="1:469" data-name="image 263">
              <img alt="覃菲菲" class="absolute inset-0 max-w-none object-cover pointer-events-none size-full" src="资源/首页_插画图_04.png" />
            </div>
            <div class="absolute h-[160.741px] left-[109px] top-[7px] w-[124px]" data-node-id="1:470" data-name="image 265">
              <div class="absolute inset-0 overflow-hidden pointer-events-none">
                <img alt="周展珊" class="absolute h-[96.13%] left-0 max-w-none top-[4.49%] w-full" src="资源/首页_插画图_06.png" />
              </div>
            </div>
            <div class="absolute left-[15px] top-[64px] w-[28px] h-[110px]" data-node-id="1:472">
              <div class="absolute h-[110px] left-0 top-0 w-[28px]" data-node-id="1:473">
                <div class="absolute inset-[2.66%_0_2.37%_0]">
                  <img alt="" class="block max-w-none size-full" src="资源/首页_装饰矢量_21.svg" />
                </div>
              </div>
              <p class="-translate-x-1/2 [word-break:break-word] absolute font-['MiSans:Regular'] leading-[18px] left-[14.5px] not-italic text-[16px] text-center text-white top-[24px] w-[17px]" data-node-id="1:474">
                廖勇
              </p>
              <div class="absolute left-[9px] size-[10px] top-[12px]" data-node-id="1:475">
                <div class="absolute inset-[4.62%_6.64%_12.51%_6.64%]">
                  <img alt="" class="block max-w-none size-full" src="资源/首页_装饰矢量_26.svg" />
                </div>
              </div>
            </div>
            <div class="absolute left-[125px] top-[64px] w-[28px] h-[110px]" data-node-id="1:476">
              <div class="absolute h-[110px] left-0 top-0 w-[28px]" data-node-id="1:477">
                <div class="absolute inset-[2.66%_0_2.37%_0]">
                  <img alt="" class="block max-w-none size-full" src="资源/首页_装饰矢量_21.svg" />
                </div>
              </div>
              <p class="-translate-x-1/2 [word-break:break-word] absolute font-['MiSans:Regular'] leading-[18px] left-[14.5px] not-italic text-[16px] text-center text-white top-[24px] w-[17px]" data-node-id="1:478">
                周展珊
              </p>
              <div class="absolute left-[9px] size-[10px] top-[12px]" data-node-id="1:479">
                <div class="absolute inset-[4.62%_6.64%_12.51%_6.64%]">
                  <img alt="" class="block max-w-none size-full" src="资源/首页_装饰矢量_26.svg" />
                </div>
              </div>
            </div>
            <div class="absolute left-[291px] top-[70px] w-[28px] h-[110px]" data-node-id="1:480">
              <div class="absolute h-[110px] left-0 top-0 w-[28px]" data-node-id="1:481">
                <div class="absolute inset-[2.66%_0_2.37%_0]">
                  <img alt="" class="block max-w-none size-full" src="资源/首页_装饰矢量_21.svg" />
                </div>
              </div>
              <p class="-translate-x-1/2 [word-break:break-word] absolute font-['MiSans:Regular'] leading-[18px] left-[13.5px] not-italic text-[16px] text-center text-white top-[25px] w-[17px]" data-node-id="1:482">
                覃菲菲
              </p>
              <div class="absolute left-[9px] size-[10px] top-[12px]" data-node-id="1:483">
                <div class="absolute inset-[4.62%_6.64%_12.51%_6.64%]">
                  <img alt="" class="block max-w-none size-full" src="资源/首页_装饰矢量_26.svg" />
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="absolute contents left-[414px] top-[820px]" data-node-id="1:484">
          <div class="absolute h-[152px] left-[414px] top-[820px] w-[260px]" data-node-id="1:485">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_17.svg" />
          </div>
          <p class="[word-break:break-word] absolute font-['PingFang_SC:Medium'] leading-[36px] left-[434px] not-italic text-[#2c2d2f] text-[28px] top-[842px] whitespace-nowrap" data-node-id="1:486">
            王牌培优
          </p>
          <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[26px] left-[434px] not-italic text-[#939599] text-[22px] top-[890px] whitespace-nowrap" data-node-id="1:487">
            突破瓶颈冲刺摘星
          </p>
          <div class="absolute left-[632px] size-[42px] top-[930px]" data-node-id="1:488">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/卡片角标装饰A.svg" />
          </div>
          <div class="absolute left-[610px] size-[48px] top-[838px]" data-node-id="1:491">
            <div class="absolute h-[43px] left-[4px] top-[3px] w-[40px]" data-node-id="1:492">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_12.svg" />
            </div>
          </div>
        </div>
        <div class="absolute contents left-[698px] top-[820px]" data-node-id="1:496">
          <div class="absolute h-[152px] left-[698px] top-[820px] w-[260px]" data-node-id="1:497">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_18.svg" />
          </div>
          <p class="[word-break:break-word] absolute font-['PingFang_SC:Medium'] leading-[36px] left-[718px] not-italic text-[#2c2d2f] text-[28px] top-[842px] whitespace-nowrap" data-node-id="1:498">
            冲星特训
          </p>
          <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[26px] left-[718px] not-italic text-[#939599] text-[22px] top-[890px] whitespace-nowrap" data-node-id="1:499">
            直击核心攻克难点
          </p>
          <div class="absolute left-[916px] size-[42px] top-[930px]" data-node-id="1:500">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/卡片角标装饰B.svg" />
          </div>
          <div class="absolute left-[894px] size-[48px] top-[838px]" data-node-id="1:503">
            <div class="absolute h-[40.004px] left-[4px] top-[4px] w-[40px]" data-node-id="1:504">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_07.svg" />
            </div>
          </div>
        </div>
        <div class="absolute contents left-[976px] top-[820px]" data-node-id="1:510">
          <div class="absolute h-[152px] left-[976px] top-[820px] w-[260px]" data-node-id="1:511">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_19.svg" />
          </div>
          <p class="[word-break:break-word] absolute font-['PingFang_SC:Medium'] leading-[36px] left-[996px] not-italic text-[#2c2d2f] text-[28px] top-[842px] whitespace-nowrap" data-node-id="1:512">
            全科操卷冲刺
          </p>
          <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[26px] left-[996px] not-italic text-[#939599] text-[22px] top-[890px] whitespace-nowrap" data-node-id="1:513">
            跨卷演练锁定五星
          </p>
          <div class="absolute left-[1194px] size-[42px] top-[930px]" data-node-id="1:514">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_10.svg" />
          </div>
          <div class="absolute left-[1172px] size-[48px] top-[838px]" data-node-id="1:517">
            <div class="absolute contents left-[4px] top-[5px]" data-node-id="1:518">
              <div class="absolute contents left-[4px] top-[5px]" data-node-id="1:519">
                <div class="absolute bg-[#ffd176] h-[32px] left-[18px] rounded-[8px] top-[11px] w-[26px]" data-node-id="1:520" ></div>
                <div class="absolute h-[38px] left-[4px] rounded-[8px] top-[5px] w-[32px]" data-node-id="1:521" style="background-image: linear-gradient(149.03624267593906deg, rgb(255, 182, 114) 14.86%, rgb(255, 149, 78) 86.189%);" ></div>
                <div class="absolute h-[21.909px] left-[7.64px] top-[13.09px] w-[21.765px]" data-node-id="1:522">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_14.svg" />
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="absolute contents left-[130px] top-[820px]" data-node-id="1:528">
          <div class="absolute h-[152px] left-[130px] top-[820px] w-[260px]" data-node-id="1:529">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_20.svg" />
          </div>
          <p class="[word-break:break-word] absolute font-['PingFang_SC:Medium'] leading-[36px] left-[150px] not-italic text-[#2c2d2f] text-[28px] top-[842px] whitespace-nowrap" data-node-id="1:530">
            DSE必修同步
          </p>
          <p class="[word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[26px] left-[150px] not-italic text-[#939599] text-[22px] top-[890px] whitespace-nowrap" data-node-id="1:531">
            紧扣考纲夯实必修
          </p>
          <div class="absolute left-[348px] size-[42px] top-[930px]" data-node-id="1:532">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_11.svg" />
          </div>
          <div class="absolute left-[326px] size-[48px] top-[838px]" data-node-id="1:535">
            <div class="absolute h-[39px] left-[-4px] top-px w-[56px]" data-node-id="1:536">
              <img alt="" class="absolute block inset-0 max-w-none size-full" src="资源/首页_装饰矢量_13.svg" />
            </div>
          </div>
        </div>
      </div>
      <div class="-translate-x-1/2 absolute contents left-1/2 top-[1048px]" data-node-id="1:541">
        <div class="-translate-x-1/2 absolute h-[80px] left-1/2 top-[1097px] w-[1150px]" data-node-id="1:544" data-name="01">
          <div class="absolute inset-[0_0.4%]">
            <img alt="" class="block max-w-none size-full" src="../公共/资源/公共装饰图标.svg" />
          </div>
        </div>
        <div class="absolute contents left-[476px] top-[1048px]" data-node-id="1:545">
          <div class="absolute contents left-[480px] top-[1048px]" data-node-id="1:545a">
            <div class="absolute bg-[#cceef6] left-[480px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" data-node-id="1:545b" onclick="navigateToPage('../查词/index.html')">
              <div class="absolute left-[14px] top-[14px] size-[52px]" data-node-id="1:545c">
                <img alt="查词" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/查词图标.svg" />
              </div>
            </div>
          </div>
          <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[520px] not-italic text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap" data-node-id="1:545d">
            查词
          </p>
          <div class="absolute contents left-[640px] top-[1048px]" data-node-id="1:546">
            <div class="absolute bg-[#f2dcdd] left-[640px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" data-node-id="1:547" onclick="showToast('进入功能：试卷中心')">
              <div class="absolute contents left-[653px] top-[1061px]" data-node-id="1:548" data-name="icon_17">
                <div class="absolute h-[44.408px] left-[14px] top-[18px] w-[52.5px]" data-node-id="1:550">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/底部工具栏装饰.svg" />
                </div>
              </div>
            </div>
          </div>
          <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[680px] not-italic text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap" data-node-id="1:557">
            试卷中心
          </p>
          <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[840px] not-italic text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap" data-node-id="1:558">
            王牌练习
          </p>
          <div class="absolute contents left-[800px] top-[1048px]" data-node-id="1:559">
            <div class="absolute bg-[#f1dcce] left-[800px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" data-node-id="1:560" onclick="showToast('进入功能：王牌练习')">
              <div class="absolute contents left-[817px] top-[1064px]" data-node-id="1:561">
                <div class="absolute bg-[#f3be96] h-[48px] left-[22px] rounded-[10px] top-[16px] w-[42px]" data-node-id="1:562"></div>
                <div class="absolute h-[48px] left-[17px] top-[16px] w-[42px]" data-node-id="1:563">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/王牌练习底板.svg" />
                </div>
                <div class="absolute h-[30px] left-[26px] top-[25px] w-[24px]" data-node-id="1:568">
                  <img alt="" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/王牌练习题卡图标.svg" />
                </div>
              </div>
            </div>
          </div>
          <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[1000px] not-italic text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap" data-node-id="1:572">
            计算器
          </p>
          <div class="absolute contents left-[960px] top-[1048px]" data-node-id="1:573">
            <div class="absolute bg-[#c9dbff] left-[960px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" data-node-id="1:574" onclick="navigateToPage('../计算器/index.html')">
              <div class="absolute left-[14px] top-[14px] size-[52px]" data-node-id="1:575">
                <img alt="计算器" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/计算器图标.svg" />
              </div>
            </div>
          </div>
          <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[1160px] not-italic text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap" data-node-id="1:584">
            背单词
          </p>
          <div class="absolute contents left-[1120px] top-[1048px]" data-node-id="1:585">
            <div class="absolute bg-[#c1ecca] left-[1120px] rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" data-node-id="1:586" onclick="showToast('进入功能：背单词')">
              <div class="absolute h-[48.002px] left-[15px] top-[16px] w-[48px]" data-node-id="1:590">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/背单词书本图标.svg" />
              </div>
            </div>
          </div>
          <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[30px] left-[1320px] not-italic text-[#2c2d2f] text-[22px] text-center top-[1140px] whitespace-nowrap" data-node-id="1:602">
            错题本
          </p>
          <div class="absolute contents left-[1280px] top-[1048px]" data-node-id="1:603">
            <div class="absolute bg-[#f0d1e9] left-[1280px] opacity-95 rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" data-node-id="1:604" onclick="showToast('进入功能：错题本')">
              <div class="absolute h-[48px] left-[17px] top-[16px] w-[47px]" data-node-id="1:606" data-name="2">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/错题本图标.svg" />
              </div>
            </div>
          </div>
          <p class="-translate-x-1/2 [word-break:break-word] absolute font-['PingFang_SC:Regular'] leading-[28px] left-[1480px] not-italic text-[#2c2d2f] text-[20px] text-center top-[1140px] whitespace-nowrap" data-node-id="1:616">
            设置
          </p>
          <div class="contents left-[1440px] top-[1048px]" data-node-id="1:617">
            <div class="absolute bg-[#c5ccf0] left-[1440px] opacity-95 rounded-[32px] size-[80px] top-[1048px] dock-icon-btn" data-node-id="1:618" onclick="navigateToPage('../个人中心/index.html')">
              <div class="absolute left-[10px] size-[60px] top-[10px]" data-node-id="1:619">
                <img alt="" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/个人设置齿轮图标.svg" />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="absolute contents left-[120px] top-[1048px]" data-node-id="1:623" data-name="01">
        <div class="absolute left-[120px] size-[120px] top-[1048px] dock-icon-btn" data-node-id="1:624" data-name="白色圆圈" onclick="window.TabletAIAssistant && window.TabletAIAssistant.enterFullscreen()">
          <div class="absolute inset-[-0.5%]">
            <img alt="" class="block max-w-none size-full" src="../公共/资源/灵动球白底外环.svg" />
          </div>
          <div class="absolute inset-0" data-node-id="1:625" data-name="渐变层">
            <img alt="" class="absolute block inset-0 max-w-none size-full" src="../公共/资源/灵动球渐变光层.svg" />
          </div>
          <div class="absolute bg-white h-[20px] left-[37px] rounded-[60px] top-[38px] w-[12px]" data-node-id="1:633"></div>
          <div class="absolute bg-white h-[20px] left-[71px] rounded-[60px] top-[38px] w-[12px]" data-node-id="1:634"></div>
        </div>
      </div>
    </div>
  `;
})();
