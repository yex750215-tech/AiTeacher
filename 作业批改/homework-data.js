/**
 * 作业批改核心数据引擎与高保真纸张样本生成器 (作业批改/homework-data.js)
 * 1:1 还原参考图样本（小学凑十法算式本 & 高中三角函数演算本），并支持真实拍照/上传裁剪与智能问答
 */
(function (global) {
  const STORAGE_HISTORY_KEY = 'weixue_homework_history_v2';

  // 绘制逼真手写铅笔字迹辅助（带微抖动双层笔触）
  function drawHandText(ctx, text, x, y, font, color = '#2d3138') {
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.88;
    ctx.fillText(text, x, y);
    ctx.globalAlpha = 0.25;
    ctx.fillText(text, x + 0.6, y + 0.4);
    ctx.restore();
  }

  // 将作业纸坐标系 (0..1) 的题目框映射到拍题取景视口 (2000x1200 cover over 1600x1200)
  function mapPaperBoxToCameraViewport(bookRect, qBox, label) {
    const cx = bookRect.x + qBox.x * bookRect.w;
    const cy = bookRect.y + qBox.y * bookRect.h;
    const cw = qBox.w * bookRect.w;
    const ch = qBox.h * bookRect.h;
    return {
      x: Number(((cx * 1.25) / 2000).toFixed(4)),
      y: Number(((cy * 1.25 - 150) / 1200).toFixed(4)),
      w: Number(((cw * 1.25) / 2000).toFixed(4)),
      h: Number(((ch * 1.25) / 1200).toFixed(4)),
      label: label || ''
    };
  }

  /**
   * 生成样本 1（小学口算本：8+9=16, 3+5=8, 4+7=12 + 几何草图框）
   * 返回：{ cameraDataUrl, pageDataUrl, docQuad, questions }
   * docQuad 与 questions 坐标均为归一化比例 (0~1)，对应桌面取景图 / 裁剪作业纸图
   */
  function generateSampleArithmetic() {
    // 1. 生成高清纯净作业纸内页 (1000 x 1340)
    const pw = 1000, ph = 1340;
    const pCanvas = document.createElement('canvas');
    pCanvas.width = pw;
    pCanvas.height = ph;
    const pctx = pCanvas.getContext('2d');

    // 纸张米白渐变 + 轻微折痕光照
    const paperGrad = pctx.createLinearGradient(0, 0, pw, ph);
    paperGrad.addColorStop(0, '#f3f1eb');
    paperGrad.addColorStop(0.35, '#faf8f3');
    paperGrad.addColorStop(0.7, '#eeece6');
    paperGrad.addColorStop(1, '#e6e4de');
    pctx.fillStyle = paperGrad;
    pctx.fillRect(0, 0, pw, ph);

    // 左侧装订阴影与右侧红色书脊边
    const leftShade = pctx.createLinearGradient(0, 0, 90, 0);
    leftShade.addColorStop(0, 'rgba(60, 56, 48, 0.22)');
    leftShade.addColorStop(1, 'rgba(60, 56, 48, 0)');
    pctx.fillStyle = leftShade;
    pctx.fillRect(0, 0, 90, ph);

    // 右侧多页纸张边缘层叠线 + 红色封面边
    pctx.fillStyle = '#cf2a2a';
    pctx.fillRect(pw - 18, 0, 18, ph);
    for (let i = 1; i <= 5; i++) {
      pctx.strokeStyle = 'rgba(130, 125, 118, 0.35)';
      pctx.lineWidth = 1.2;
      pctx.beginPath();
      pctx.moveTo(pw - 18 - i * 4, 8);
      pctx.lineTo(pw - 18 - i * 5, ph - 8);
      pctx.stroke();
    }

    // 笔记本横线（浅灰绿细线）
    pctx.strokeStyle = 'rgba(128, 136, 146, 0.42)';
    pctx.lineWidth = 1.5;
    for (let y = 78; y < ph - 40; y += 36) {
      pctx.beginPath();
      pctx.moveTo(32, y);
      pctx.lineTo(pw - 44, y);
      pctx.stroke();
    }

    // 手写算式 1：8+9=16
    drawHandText(pctx, '8 + 9 = 16', 258, 224, 'italic 600 66px "Segoe Print", "KaiTi", "Comic Sans MS", cursive');
    // 手写算式 2：3+5=8
    drawHandText(pctx, '3 + 5 = 8', 274, 344, 'italic 600 66px "Segoe Print", "KaiTi", "Comic Sans MS", cursive');
    // 手写算式 3：4+7=12
    drawHandText(pctx, '4 + 7 = 12', 268, 456, 'italic 600 64px "Segoe Print", "KaiTi", "Comic Sans MS", cursive');

    // 下方手绘铅笔几何方块草图（呼应拍题.png 与 结果页.jpg 下方的草图）
    pctx.save();
    pctx.strokeStyle = 'rgba(55, 60, 68, 0.72)';
    pctx.lineWidth = 3.2;
    pctx.lineCap = 'round';
    pctx.lineJoin = 'round';
    // 外框
    pctx.beginPath();
    pctx.moveTo(214, 622);
    pctx.quadraticCurveTo(445, 604, 668, 616);
    pctx.lineTo(648, 964);
    pctx.moveTo(214, 622);
    pctx.lineTo(256, 972);
    pctx.stroke();
    // 上排两个大框
    pctx.strokeRect(272, 650, 144, 108);
    pctx.beginPath();
    pctx.moveTo(458, 646);
    pctx.lineTo(604, 644);
    pctx.lineTo(584, 756);
    pctx.lineTo(442, 756);
    pctx.closePath();
    pctx.stroke();
    // 下排三个小框
    pctx.strokeRect(286, 796, 78, 64);
    pctx.strokeRect(398, 798, 86, 62);
    pctx.strokeRect(512, 792, 82, 66);
    pctx.restore();

    // 底部手指轻按纸边阴影（写实感）
    const fingerGrad = pctx.createRadialGradient(240, ph - 10, 12, 240, ph - 10, 150);
    fingerGrad.addColorStop(0, 'rgba(138, 96, 78, 0.85)');
    fingerGrad.addColorStop(0.55, 'rgba(164, 118, 96, 0.6)');
    fingerGrad.addColorStop(1, 'rgba(164, 118, 96, 0)');
    pctx.fillStyle = fingerGrad;
    pctx.beginPath();
    pctx.ellipse(230, ph - 18, 62, 110, 0.16, 0, Math.PI * 2);
    pctx.fill();
    pctx.beginPath();
    pctx.ellipse(340, ph - 8, 56, 95, 0.08, 0, Math.PI * 2);
    pctx.fill();

    // 2. 生成桌面取景画面 (1600 x 1200)
    const cw = 1600, ch = 1200;
    const cCanvas = document.createElement('canvas');
    cCanvas.width = cw;
    cCanvas.height = ch;
    const cctx = cCanvas.getContext('2d');

    // 桌面底色
    const deskGrad = cctx.createLinearGradient(0, 0, cw, ch);
    deskGrad.addColorStop(0, '#c8c3b8');
    deskGrad.addColorStop(0.5, '#d7d3c8');
    deskGrad.addColorStop(1, '#b8b2a6');
    cctx.fillStyle = deskGrad;
    cctx.fillRect(0, 0, cw, ch);

    // 黑色大鼠标垫
    cctx.save();
    cctx.fillStyle = '#181a1f';
    cctx.beginPath();
    cctx.moveTo(0, 0);
    cctx.lineTo(1230, 0);
    cctx.quadraticCurveTo(1270, 310, 680, 640);
    cctx.lineTo(0, 820);
    cctx.closePath();
    cctx.fill();
    cctx.restore();

    // 左侧无线鼠标
    cctx.save();
    cctx.translate(220, 540);
    cctx.rotate(-0.18);
    cctx.fillStyle = 'rgba(0,0,0,0.45)';
    cctx.beginPath();
    cctx.ellipse(18, 28, 130, 210, 0, 0, Math.PI * 2);
    cctx.fill();
    const mouseGrad = cctx.createLinearGradient(-110, -180, 110, 180);
    mouseGrad.addColorStop(0, '#363940');
    mouseGrad.addColorStop(0.5, '#1e2025');
    mouseGrad.addColorStop(1, '#111216');
    cctx.fillStyle = mouseGrad;
    cctx.beginPath();
    cctx.ellipse(0, 0, 118, 198, 0, 0, Math.PI * 2);
    cctx.fill();
    // 鼠标滚轮
    cctx.fillStyle = '#484c56';
    cctx.beginPath();
    cctx.roundRect(-14, -125, 28, 62, 12);
    cctx.fill();
    cctx.restore();

    // 右侧黑色耳机充电盒
    cctx.save();
    cctx.translate(1520, 480);
    cctx.fillStyle = 'rgba(0,0,0,0.28)';
    cctx.beginPath();
    cctx.ellipse(0, 20, 105, 138, 0, 0, Math.PI * 2);
    cctx.fill();
    const podGrad = cctx.createRadialGradient(-24, -24, 12, 0, 0, 130);
    podGrad.addColorStop(0, '#3d4149');
    podGrad.addColorStop(1, '#14161a');
    cctx.fillStyle = podGrad;
    cctx.beginPath();
    cctx.ellipse(0, 0, 96, 128, 0, 0, Math.PI * 2);
    cctx.fill();
    cctx.restore();

    // 左下手机一角
    cctx.save();
    cctx.translate(165, 1080);
    cctx.rotate(-0.46);
    cctx.fillStyle = '#c9b37e';
    cctx.beginPath();
    cctx.roundRect(-210, -160, 420, 320, 42);
    cctx.fill();
    cctx.fillStyle = '#1d1f24';
    cctx.beginPath();
    cctx.roundRect(-195, -145, 390, 290, 32);
    cctx.fill();
    cctx.restore();

    // 将作业纸绘制在桌面偏中右（微带透视摆放）
    const bookX = 590, bookY = 64, bookW = 795, bookH = 928;
    cctx.save();
    cctx.shadowColor = 'rgba(0,0,0,0.42)';
    cctx.shadowBlur = 32;
    cctx.shadowOffsetX = 12;
    cctx.shadowOffsetY = 18;
    cctx.drawImage(pCanvas, bookX, bookY, bookW, bookH);
    cctx.restore();

    // 底部扶本子手掌剪影（真实俯拍质感）
    cctx.save();
    const handGrad = cctx.createLinearGradient(520, 880, 680, 1200);
    handGrad.addColorStop(0, '#be8c72');
    handGrad.addColorStop(1, '#845944');
    cctx.fillStyle = handGrad;
    cctx.beginPath();
    cctx.moveTo(410, 1200);
    cctx.quadraticCurveTo(510, 1020, 608, 958);
    cctx.quadraticCurveTo(646, 946, 652, 995);
    cctx.quadraticCurveTo(682, 938, 722, 954);
    cctx.quadraticCurveTo(735, 982, 718, 1022);
    cctx.quadraticCurveTo(765, 945, 804, 962);
    cctx.quadraticCurveTo(816, 1012, 756, 1085);
    cctx.quadraticCurveTo(712, 1142, 650, 1200);
    cctx.closePath();
    cctx.fill();
    cctx.restore();

    return {
      sampleId: 'sample_arithmetic',
      title: '小学数学 · 20以内进位加法',
      cameraDataUrl: cCanvas.toDataURL('image/jpeg', 0.92),
      pageDataUrl: pCanvas.toDataURL('image/jpeg', 0.92),
      cameraQuestionBoxes: [
        mapPaperBoxToCameraViewport({ x: 590, y: 64, w: 795, h: 928 }, { x: 0.22, y: 0.135, w: 0.46, h: 0.072 }, '题目 1'),
        mapPaperBoxToCameraViewport({ x: 590, y: 64, w: 795, h: 928 }, { x: 0.24, y: 0.225, w: 0.43, h: 0.068 }, '题目 2'),
        mapPaperBoxToCameraViewport({ x: 590, y: 64, w: 795, h: 928 }, { x: 0.23, y: 0.308, w: 0.46, h: 0.072 }, '题目 3')
      ],
      questions: [
        {
          id: 'q1',
          index: 1,
          label: '8 + 9 = 16',
          studentAnswer: '8 + 9 = 16',
          correctAnswer: '8 + 9 = 17',
          isCorrect: false,
          inWrongBook: true,
          box: { x: 0.22, y: 0.135, w: 0.46, h: 0.072 },
          knowledgeMain: { name: '复习20以内加减法', mastery: 67, delta: '↑0%' },
          knowledgeList: [
            { name: '复习20以内加减法', mastery: 67, delta: '↑0%' },
            { name: '凑十法（8加几）拆数规律', mastery: 62, delta: '↑4%' },
            { name: '个位满十向十位进一', mastery: 74, delta: '↑2%' },
            { name: '10的分解与组成基础', mastery: 88, delta: '↑5%' },
            { name: '加法交换律直观感知', mastery: 79, delta: '↑0%' },
            { name: '口算结果复核习惯', mastery: 54, delta: '↓3%' }
          ],
          analysisHtml: '<div class="text-[28px] font-medium text-[#1e2430] tracking-wide mb-[12px]">8 + 9 = 17</div><div class="text-[24px] italic text-[#334155]">进行加法运算</div><div class="mt-[12px] text-[20px] text-[#64748b] leading-[30px]">可以用“凑十法”：把 9 拆成 2 和 7，先算 8 + 2 = 10，再算 10 + 7 = 17。</div>',
          suggestedQuestions: [
            '这道题的具体解题步骤是什么？',
            '这道题用到了什么数学概念？'
          ],
          videoDuration: null,
          handRaiseBoard: {
            title: '凑十法（小积木思路）',
            bullets: [
              { text: '原有：', highlight: '9 块积木', markStyle: 'box' },
              { text: '又拿来：', highlight: '8 块积木', markStyle: 'highlight' },
              { text: '先把大数凑成十：', highlight: '9 + 1 = 10', markStyle: 'circle' }
            ],
            promptQuestion: '这时候 8 块还剩几块呢？',
            followAnswerHint: '还剩 7 块，10+7=17',
            followUpReply: '太棒了！8块拿走1块后还剩7块，9+1凑成10，10加上剩下的7块就是17啦！你学会了吗？'
          },
          chalkboard: {
            initialSteps: [
              { type: 'kv', label: '已知：', value: '8 + 9', badge: '20以内进位加法', underline: false },
              {
                type: 'compare',
                wrongLabel: '8 + 9 = 16',
                reasonTag: '凑十后少加了 1',
                rightLabel: '8 + 9 = ?',
                revealRight: false
              },
              { type: 'heading', text: '凑十法拆数图解' },
              {
                type: 'decompose',
                badge: '✎ 凑十连线图解',
                subBadge: '看大数 9 凑成 10，需再借 1',
                pattern: 'make10',
                exprLeft: '8',
                op: '+',
                exprRight: '9',
                resultText: '?',
                splitOn: 'left',
                splitSource: '8',
                branchA: { num: '7', tag: '剩下的数', style: 'box' },
                branchB: { num: '1', tag: '去凑十', style: 'circle' },
                combineText: '1 + 9 = 10',
                finalText: '10 + 7 = ?',
                revealResult: false
              },
              { type: 'bullet', stepNum: 1, text: '把 {{highlight:9 凑成 10}}：从 8 里拿出 1', aside: '大数凑十最省力' },
              { type: 'bullet', stepNum: 2, text: '8 剩下 7 → 再算 10 + 7' },
              {
                type: 'callout',
                badge: '★ 凑十法口诀',
                tone: 'gold',
                text: '看大数、拆小数、{{box:凑成十}}、加剩数，别忘了加上剩下的 7！'
              },
              { type: 'question', text: '你算一算 8 + 9 等于多少呀？', underline: false }
            ],
            voiceIntro: '这道题我们用凑十法来算哦！把9凑成10，需要从8里面拿出1，这样8就剩下7啦。10加7就是结果，你算一算8加9等于多少呀？',
            extraSteps: [
              { type: 'heading', text: '错因点拨与正确结果' },
              { type: 'bulletWarn', text: '错答 {{strike:8 + 9 = 16}}（{{dots:凑十后漏算了一步}}，少加了 1）', aside: '差了 1' },
              { type: 'bulletCheck', text: '正确计算：先算 {{box:9 + 1 = 10}} → 再算 {{cloud:10 + 7 = 17 ✓}}', aside: '满十进一' },
              { type: 'question', text: '记住口诀了吗？下次算 {{highlight:8 加几}} 时要先给它凑几呀？', underline: false }
            ],
            quickAnswers: [
              '等于 17！',
              '拆成 2 和 7，10+7=17',
              '为什么我刚才算成 16 呀？'
            ]
          },
          presetChat: [
            {
              user: '老师这道题怎么做?',
              reply: '这道题是基础的加法运算哦，我们可以用凑十法来计算：把8拆成7和1，先算1+9=10，再算10+7=17，所以正确的结果应该是17，你原来写的16是计算时出现了小失误啦~'
            }
          ],
          confusedReply: '没关系的，咱们换个更直观的方法来理解~你可以先伸出9根手指，再接着往后数8个数：数字9之后，10、11、12、13、14、15、16、17，数完这8个数之后刚好到17，这样就能得到8+9的结果是17啦！'
        },
        {
          id: 'q2',
          index: 2,
          label: '3 + 5 = 8',
          studentAnswer: '3 + 5 = 8',
          correctAnswer: '3 + 5 = 8',
          isCorrect: true,
          inWrongBook: false,
          box: { x: 0.24, y: 0.225, w: 0.43, h: 0.068 },
          knowledgeMain: { name: '10以内数的合与分', mastery: 94, delta: '↑6%' },
          knowledgeList: [
            { name: '10以内数的合与分', mastery: 94, delta: '↑6%' },
            { name: '一位数不进位加法', mastery: 96, delta: '↑4%' },
            { name: '加数交换位置和不变', mastery: 90, delta: '↑2%' },
            { name: '心算速度与准确度', mastery: 92, delta: '↑3%' },
            { name: '等号左右相等概念', mastery: 95, delta: '↑0%' },
            { name: '书写规范度识别', mastery: 91, delta: '↑1%' }
          ],
          analysisHtml: '<div class="text-[28px] font-medium text-[#1e2430] tracking-wide mb-[12px]">3 + 5 = 8</div><div class="mt-[12px] text-[20px] text-[#64748b] leading-[30px]">3 和 5 合成 8，属于 10 以内基础加法，计算准确、书写清晰。</div>',
          suggestedQuestions: [
            '还有哪些数字相加也等于8？',
            '帮我出两道类似的巩固题'
          ],
          videoDuration: null,
          handRaiseBoard: {
            title: '10以内加法巧记（8的组成）',
            bullets: [
              { text: '已掌握算式：', highlight: '3 + 5 = 8', markStyle: 'check' },
              { text: '交换规律：', highlight: '5 + 3 = 8', markStyle: 'box' },
              { text: '同组好朋友：', highlight: '1+7、2+6、4+4', markStyle: 'highlight' }
            ],
            promptQuestion: '那 8 减 3 等于几呢？',
            followAnswerHint: '8 减 3 等于 5',
            followUpReply: '非常棒！因为 3+5=8，所以 8-3=5、8-5=3，加减法互逆你掌握得特别牢固！'
          },
          chalkboard: {
            initialSteps: [
              { type: 'kv', label: '已知：', value: '3 + 5 = 8', markStyle: 'check', badge: '10以内加法', underline: true },
              { type: 'heading', text: '知识点拓展（8的分与合）' },
              { type: 'bulletCheck', text: '顺推合成：3 和 5 组成 8 → 计算完全正确 ✓', aside: '加数交换和不变' },
              { type: 'bullet', stepNum: 1, text: '加法交换：{{circle:5 + 3 = 8}}（两个加数互换结果不变）' },
              { type: 'bullet', stepNum: 2, text: '减法互逆：由 3 + 5 = 8 可得 {{bracket:8 - 3 = 5}}' },
              { type: 'callout', badge: '★ 8 的组成全家福', tone: 'mint', text: '1 + 7 = 8、2 + 6 = 8、{{check:3 + 5 = 8}}、4 + 4 = 8' },
              { type: 'question', text: '你能再说出另一组相加等于 8 的算式吗？', underline: false }
            ],
            voiceIntro: '这道 3 加 5 等于 8 你算得完全正确！我们顺便拓展一下，因为 3 和 5 组成 8，反过来 8 减 3 就等于 5。你能再说出一组相加等于 8 的算式吗？',
            extraSteps: [
              { type: 'heading', text: '巩固小结' },
              { type: 'bullet', text: '1+7=8、2+6=8、3+5=8、4+4=8' }
            ],
            quickAnswers: [
              '2 + 6 = 8！',
              '4 + 4 = 8！',
              '5 + 3 = 8'
            ]
          },
          presetChat: [],
          confusedReply: '这道题你写得完全正确哦！3 加上 5 就是从 5 往后数 3 个数：6、7、8，答案就是 8~'
        },
        {
          id: 'q3',
          index: 3,
          label: '4 + 7 = 12',
          studentAnswer: '4 + 7 = 12',
          correctAnswer: '4 + 7 = 11',
          isCorrect: false,
          inWrongBook: true,
          box: { x: 0.23, y: 0.308, w: 0.46, h: 0.072 },
          knowledgeMain: { name: '20以内进位加法（凑十法）', mastery: 61, delta: '↑0%' },
          knowledgeList: [
            { name: '20以内进位加法（凑十法）', mastery: 61, delta: '↑0%' },
            { name: '7的凑十拆分（7和3）', mastery: 58, delta: '↑2%' },
            { name: '4的分解（1和3）', mastery: 72, delta: '↑0%' },
            { name: '进位后十位加1', mastery: 76, delta: '↑3%' },
            { name: '大数凑十省力技巧', mastery: 64, delta: '↑1%' },
            { name: '易混进位差1纠偏', mastery: 52, delta: '↓2%' }
          ],
          analysisHtml: '<div class="text-[28px] font-medium text-[#1e2430] tracking-wide mb-[12px]">4 + 7 = 11</div><div class="text-[24px] italic text-[#334155]">进行进位加法运算</div><div class="mt-[12px] text-[20px] text-[#64748b] leading-[30px]">大数是 7，7 凑成 10 还差 3；把 4 拆成 3 和 1，先算 7 + 3 = 10，再算 10 + 1 = 11。</div>',
          suggestedQuestions: [
            '为什么不是12而是11呀？',
            '用凑十法怎么拆4最方便？'
          ],
          videoDuration: null,
          handRaiseBoard: {
            title: '第三道题纠错练习（4+7）',
            bullets: [
              { text: '原错答：', highlight: '4 + 7 = 12', markStyle: 'strike' },
              { text: '大数是 7：', highlight: '7 凑成 10 还差 3', markStyle: 'box' },
              { text: '4 剩下：', highlight: '4 - 3 = 1', markStyle: 'circle' }
            ],
            promptQuestion: '你知道要把4拆成哪两个数吗？',
            followAnswerHint: '拆成 3 和 1',
            followUpReply: '回答正确！把 4 拆成 3 和 1，先算 7+3=10，再算 10+1=11，所以结果是 11 不是 12 哦！'
          },
          chalkboard: {
            initialSteps: [
              { type: 'kv', label: '已知：', value: '4 + 7', badge: '20以内进位加法', underline: false },
              {
                type: 'compare',
                wrongLabel: '4 + 7 = 12',
                reasonTag: '多算了 1',
                rightLabel: '4 + 7 = ?',
                revealRight: false
              },
              { type: 'heading', text: '大数凑十拆数图解' },
              {
                type: 'decompose',
                badge: '✎ 凑十连线图解',
                subBadge: '大数 7 离 10 还差 3，把小数 4 拆开',
                pattern: 'make10',
                exprLeft: '4',
                op: '+',
                exprRight: '7',
                resultText: '?',
                splitOn: 'left',
                splitSource: '4',
                branchA: { num: '1', tag: '剩下的数', style: 'box' },
                branchB: { num: '3', tag: '去凑十', style: 'circle' },
                combineText: '3 + 7 = 10',
                finalText: '10 + 1 = ?',
                revealResult: false
              },
              { type: 'bullet', stepNum: 1, text: '先找大数：{{highlight:大数是 7}}，7 凑成 10 还差 3', aside: '拆小数补大数' },
              { type: 'bullet', stepNum: 2, text: '再拆小数：把 4 拆成 3 和 1 → 先算 {{circle:7 + 3 = 10}}' },
              { type: 'question', text: '那合起来 10 + 1 等于多少呀？', underline: false }
            ],
            voiceIntro: '我们同样可以用凑十法来算，这道题里大数是 7，7 凑成 10 还差 3，把 4 拆成 3 和 1，那 10 加 1 等于多少呀？',
            extraSteps: [
              { type: 'heading', text: '正确计算与提醒' },
              { type: 'bullet', stepNum: 1, text: '先算凑十：{{circle:7 + 3 = 10}}', aside: '恰好凑满十' },
              { type: 'bulletCheck', text: '再加剩数：{{cloud:10 + 1 = 11 ✓}}（原写 {{strike:12}} 多加了 1）', aside: '记住别加多啦' }
            ],
            quickAnswers: [
              '拆成 3 和 1，结果是 11！',
              '先算 7+3=10，再加 1 等于 11',
              '老师我还是有点迷糊'
            ]
          },
          presetChat: [],
          confusedReply: '没关系！你看大数是 7，它离 10 只差 3 个小方块。我们从 4 块里借走 3 块给 7 凑成 10，那 4 块还剩 1 块对不对？10 再加上剩下的 1 块，就是 11 啦！'
        }
      ]
    };
  }

  /**
   * 生成样本 2（高一数学三角函数本：对齐 向老师提问-语音中.png 中的正弦函数例题）
   */
  function generateSampleTrig() {
    const pw = 1000, ph = 1340;
    const pCanvas = document.createElement('canvas');
    pCanvas.width = pw;
    pCanvas.height = ph;
    const pctx = pCanvas.getContext('2d');

    const paperGrad = pctx.createLinearGradient(0, 0, pw, ph);
    paperGrad.addColorStop(0, '#f4f2ec');
    paperGrad.addColorStop(0.5, '#fbf9f4');
    paperGrad.addColorStop(1, '#eae7e0');
    pctx.fillStyle = paperGrad;
    pctx.fillRect(0, 0, pw, ph);

    pctx.fillStyle = '#334155';
    pctx.fillRect(pw - 14, 0, 14, ph);

    pctx.strokeStyle = 'rgba(130, 140, 150, 0.4)';
    pctx.lineWidth = 1.4;
    for (let y = 100; y < ph - 60; y += 44) {
      pctx.beginPath();
      pctx.moveTo(42, y);
      pctx.lineTo(pw - 42, y);
      pctx.stroke();
    }

    drawHandText(pctx, '日期：    月    日', 620, 82, '400 26px "KaiTi", serif', '#64748b');
    drawHandText(pctx, '已知函数 f(x) = sin(2x + π/3)', 120, 210, 'italic 600 44px "Segoe Print", "KaiTi", cursive');
    drawHandText(pctx, '(1) 求 f(x) 的最小正周期', 120, 310, 'italic 500 38px "Segoe Print", "KaiTi", cursive');
    drawHandText(pctx, '(2) 求 f(x) 的单调递增区间', 120, 405, 'italic 500 38px "Segoe Print", "KaiTi", cursive');
    drawHandText(pctx, '(3) 当 x ∈ [0, π/4] 时，求 f(x) 的值域', 120, 498, 'italic 500 38px "Segoe Print", "KaiTi", cursive');
    drawHandText(pctx, '解：(1) 最小正周期', 124, 628, 'italic 500 38px "Segoe Print", "KaiTi", cursive');
    drawHandText(pctx, 'T = 2π / |ω| = 2π / 2 = π', 196, 736, 'italic 600 46px "Segoe Print", "KaiTi", cursive');
    drawHandText(pctx, '(2) 令 -π/2 + 2kπ ≤ 2x + π/3 ≤ π/2 + 2kπ', 124, 862, 'italic 500 34px "Segoe Print", "KaiTi", cursive');

    // 桌面取景图
    const cw = 1600, ch = 1200;
    const cCanvas = document.createElement('canvas');
    cCanvas.width = cw;
    cCanvas.height = ch;
    const cctx = cCanvas.getContext('2d');
    const deskGrad = cctx.createLinearGradient(0, 0, cw, ch);
    deskGrad.addColorStop(0, '#c6c9d0');
    deskGrad.addColorStop(1, '#aeb3bc');
    cctx.fillStyle = deskGrad;
    cctx.fillRect(0, 0, cw, ch);
    cctx.save();
    cctx.shadowColor = 'rgba(0,0,0,0.36)';
    cctx.shadowBlur = 32;
    cctx.drawImage(pCanvas, 430, 62, 760, 1020);
    cctx.restore();

    return {
      sampleId: 'sample_trig',
      title: '高中数学 · 三角函数图像与性质',
      cameraDataUrl: cCanvas.toDataURL('image/jpeg', 0.92),
      pageDataUrl: pCanvas.toDataURL('image/jpeg', 0.92),
      cameraQuestionBoxes: [
        mapPaperBoxToCameraViewport({ x: 430, y: 62, w: 760, h: 1020 }, { x: 0.08, y: 0.12, w: 0.84, h: 0.56 }, '题目 1')
      ],
      questions: [
        {
          id: 'trig1',
          index: 1,
          label: 'f(x) = sin(2x + π/3) 最小正周期与单调性',
          studentAnswer: 'T = 2π / |ω| = π',
          correctAnswer: '(1) π；(2) [-5π/12 + kπ, π/12 + kπ]',
          isCorrect: true,
          inWrongBook: false,
          box: { x: 0.08, y: 0.12, w: 0.84, h: 0.56 },
          knowledgeMain: { name: '正弦型函数周期与单调区间', mastery: 86, delta: '↑4%' },
          knowledgeList: [
            { name: '正弦型函数周期公式 T=2π/|ω|', mastery: 92, delta: '↑5%' },
            { name: '整体换元法 θ = 2x + π/3', mastery: 84, delta: '↑3%' },
            { name: '正弦函数单调递增区间记忆', mastery: 88, delta: '↑4%' },
            { name: '复合区间端点值域求解', mastery: 79, delta: '↑2%' },
            { name: 'π/4、π/3 特殊角三角函数值', mastery: 95, delta: '↑0%' },
            { name: '规范步骤分步书写', mastery: 85, delta: '↑3%' }
          ],
          analysisHtml: '<div class="text-[22px] text-[#1e2430] leading-[34px]">由 <span class="font-mono font-semibold">f(x) = sin(2x + π/3)</span> 得 ω = 2，故最小正周期 <span class="font-mono font-semibold">T = 2π / 2 = π</span>。<br/>求单调增区间时，令 θ = 2x + π/3 ∈ [-π/2 + 2kπ, π/2 + 2kπ]，解得 x ∈ [-5π/12 + kπ, π/12 + kπ] (k∈Z)。</div>',
          suggestedQuestions: [
            '第(3)问区间值域怎么求最大值？',
            '整体换元法容易出错的地方有哪些？'
          ],
          videoDuration: '04:50',
          videoQuestionText: '13. 已知函数 f(x) = √2 sin(ωx + π/4)，若在 (π/8, π/4) 上单调递减，则 ω 的值是 ______。',
          handRaiseBoard: {
            title: '三角函数整体换元法口诀',
            bullets: [
              { text: '先求周期：', highlight: 'T = 2π / |ω| = π', markStyle: 'check' },
              { text: '整体代换：令 ', highlight: 'θ = 2x + π/3', markStyle: 'box' },
              { text: '区间端点：', highlight: 'θ ∈ [π/3, 5π/6]', markStyle: 'circle' }
            ],
            promptQuestion: 'θ 在 [π/3, 5π/6] 时 sinθ 的最大值和最小值分别是多少？',
            followAnswerHint: '最大值为 1，最小值为 1/2',
            followUpReply: '完全正确！因为 π/2 刚好落在 [π/3, 5π/6] 内部，所以最大值为 sin(π/2)=1，最小值为 sin(5π/6)=1/2！'
          },
          chalkboard: {
            initialSteps: [
              { type: 'kv', label: '已知：', value: 'f(x)=sin(2x+π/3)', badge: '正弦型复合函数', underline: false },
              { type: 'heading', text: '整体换元法图解' },
              {
                type: 'flowDiagram',
                badge: '✎ 整体换元推导路径',
                subBadge: '先确定新角 θ 范围，再找正弦波峰',
                nodes: [
                  { title: '自变量范围', expr: 'x ∈ [0, π/4]', arrowLabel: '×2 再 +π/3', style: 'box' },
                  { title: '整体代换角', expr: 'θ ∈ [π/3, 5π/6]', arrowLabel: '波峰 π/2 在内', style: 'circle' },
                  { title: '求最值比较', expr: 'sinθ ∈ [?, 1]', style: 'cloud' }
                ]
              },
              { type: 'bulletCheck', text: '第(1)问：由 ω = 2 得周期 {{check:T = 2π / 2 = π ✓}}' },
              { type: 'bullet', stepNum: 1, text: '第(3)问代换：x ∈ [0, π/4] → {{bracket:θ = 2x + π/3 ∈ [π/3, 5π/6]}}', aside: '区间端点同乘同加' },
              { type: 'bullet', stepNum: 2, text: '关键极值点：{{highlight:θ = π/2}} 落在 [π/3, 5π/6] 内部，故最大值为 1' },
              { type: 'callout', badge: '⚠ 易错避坑提示', tone: 'rose', text: '求区间值域不能只代两个端点，一定要看波峰 π/2 是否落入区间内。' },
              { type: 'question', text: '你能算出此时 f(x) 的最小值是多少吗？', underline: false }
            ],
            voiceIntro: '这道三角函数题你的第 1 问最小正周期算对了！第 3 问求值域时，用整体换元法把 2x+π/3 看成 θ，θ 范围是 [π/3, 5π/6]，你能算出此时最小值是多少吗？',
            extraSteps: [
              { type: 'heading', text: '值域完整结论' },
              { type: 'bulletCheck', text: '最大值：{{box:sin(π/2) = 1}} → 最小值：{{circle:sin(5π/6) = 1/2}} → 值域 {{cloud:[1/2, 1] ✓}}' },
              { type: 'bulletWarn', text: '易错提醒：若只代端点 x=0 得 sin(π/3)=√3/2，{{strike:会错失最大值 1}}！', aside: '先画草图最保险' }
            ],
            quickAnswers: [
              '最小值是 1/2，值域 [1/2, 1]',
              '为什么不能只代两个端点呀？',
              '第(2)问单调递增区间怎么化简？'
            ]
          },
          presetChat: [],
          confusedReply: '我们把 2x + π/3 整体看成一个新角度 θ：当 x 从 0 变到 π/4 时，θ 从 π/3 变到 5π/6，中间经过了最高点 π/2（值为1），而端点 sin(5π/6)=1/2，所以值域就是 [1/2, 1]！'
        }
      ]
    };
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /**
   * 纯前端四则运算识别串解析与数学批改（凑十法 / 破十法 / 不退位加减 / 乘除口诀）
   * 同时返回结构化 decomposeSpec 与富标注 chalkSteps
   */
  function evaluateArithmeticExpression(rawText) {
    const cleaned = String(rawText || '')
      .replace(/[—–−]/g, '-')
      .replace(/[xX*]/g, '×')
      .replace(/[/]/g, '÷')
      .replace(/[^\d.+\-×÷=?\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const m = cleaned.match(/(\d+(?:\.\d+)?)\s*([+\-×÷])\s*(\d+(?:\.\d+)?)(?:\s*=\s*(\d+(?:\.\d+)?))?/);
    if (!m) return null;

    const a = Number(m[1]);
    const op = m[2];
    const b = Number(m[3]);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;

    let expected = null;
    let opType = '进行四则运算';
    let explanation = '';
    let knowledgeName = '基础四则运算';
    let decomposeSpec = null;
    let coreSteps = [];
    let calloutStep = null;
    let socraticIntro = '';
    let socraticQuestion = '';

    const toGuidedDecompose = (spec) => spec ? Object.assign({}, spec, {
      resultText: '?',
      finalText: spec.finalText ? spec.finalText.replace(/=\s*-?\d+(?:\.\d+)?$/, '= ?') : '',
      revealResult: false
    }) : null;

    if (op === '+') {
      expected = Number((a + b).toFixed(4));
      opType = '进行加法运算';
      if (Number.isInteger(a) && Number.isInteger(b) && a > 0 && a < 10 && b > 0 && b < 10 && a + b >= 10) {
        knowledgeName = '20以内进位加法（凑十法）';
        const big = Math.max(a, b);
        const small = Math.min(a, b);
        const need = 10 - big;
        const rest = small - need;
        const splitOn = a === small ? 'left' : 'right';
        explanation = `可以用“凑十法”：把 ${small} 拆成 ${need} 和 ${rest}，先算 ${big} + ${need} = 10，再算 10 + ${rest} = ${expected}。`;
        decomposeSpec = {
          type: 'decompose',
          badge: '✎ 凑十连线图解',
          subBadge: `看大数 ${big} 凑成 10，还差 ${need}`,
          pattern: 'make10',
          exprLeft: String(a),
          op: '+',
          exprRight: String(b),
          resultText: '?',
          splitOn,
          splitSource: String(small),
          branchA: { num: String(rest), tag: '剩下放旁边', style: 'box' },
          branchB: { num: String(need), tag: `去凑十`, style: 'circle' },
          combineText: `${need} + ${big} = 10`,
          finalText: `10 + ${rest} = ?`,
          revealResult: false
        };
        socraticQuestion = `加上剩下的 ${rest}，算算 10 + ${rest} 等于多少呀？`;
        socraticIntro = `这道题大数是 ${big}，我们可以用凑十法：从 ${small} 里拿出 ${need} 和 ${big} 凑成 10，${small} 还剩 ${rest}。那 ${socraticQuestion}`;
        coreSteps = [
          { type: 'heading', text: '凑十法引导拆解' },
          decomposeSpec,
          { type: 'bullet', stepNum: 1, text: `看大数 ${big}，先把 ${small} 拆成 ${need} 和 ${rest}` },
          { type: 'bullet', stepNum: 2, text: `先凑整十：${big} + ${need} = 10` },
          { type: 'question', text: socraticQuestion }
        ];
      } else if (Number.isInteger(a) && Number.isInteger(b) && a >= 10 && b >= 1 && b < 100) {
        knowledgeName = '两位数与一位数加法';
        const tens = Math.floor(a / 10) * 10;
        const aOnes = a % 10;
        const onesSum = aOnes + b;
        const hasCarry = b < 10 && onesSum >= 10;
        explanation = b < 10 && hasCarry
          ? `个位 ${aOnes} + ${b} = ${onesSum}，个位满十向十位进一，合起来结果是 ${expected}。`
          : `个位先算 ${aOnes} + ${b % 10} = ${aOnes + (b % 10)}，十位合起来就是 ${expected}。`;
        if (b < 10) {
          decomposeSpec = {
            type: 'decompose',
            badge: hasCarry ? '✎ 个位满十进位图解' : '✎ 数位拆分图解',
            subBadge: hasCarry ? `个位相加满 10，想想向十位进几` : `先算个位，十位 ${tens} 先留着`,
            pattern: 'placeAdd',
            exprLeft: String(a),
            op: '+',
            exprRight: String(b),
            resultText: '?',
            splitOn: 'left',
            splitSource: String(a),
            branchA: { num: String(tens), tag: '十位部分', style: 'box' },
            branchB: { num: String(aOnes), tag: '个位先算', style: 'circle' },
            combineText: `${aOnes} + ${b} = ?`,
            finalText: `${tens} + ? = ?`,
            revealResult: false
          };
        }
        socraticQuestion = `先算个位上的 ${aOnes} + ${b} 等于多少呀？`;
        socraticIntro = `我们先从个位看起，把 ${a} 看成 ${tens} 和 ${aOnes}。${socraticQuestion}`;
        coreSteps = [
          { type: 'heading', text: '相同数位对齐相加' },
          ...(decomposeSpec ? [decomposeSpec] : []),
          { type: 'bullet', stepNum: 1, text: `拆开数位：把 ${a} 看作 ${tens} 和 ${aOnes}` },
          { type: 'question', text: socraticQuestion }
        ];
      } else {
        knowledgeName = '10以内基础加法';
        explanation = `把 ${a} 和 ${b} 合起来，从 ${a} 往后数 ${b} 个数，得到 ${expected}。`;
        socraticQuestion = `从 ${a} 开始接着往后数 ${b} 个数，最后数到几呀？`;
        socraticIntro = `把 ${a} 和 ${b} 合起来算一算。${socraticQuestion}`;
        coreSteps = [
          { type: 'heading', text: '数的合与分' },
          { type: 'bullet', stepNum: 1, text: `记住大数 ${Math.max(a, b)}，接着往下加 ${Math.min(a, b)}` },
          { type: 'question', text: socraticQuestion }
        ];
      }
    } else if (op === '-') {
      expected = Number((a - b).toFixed(4));
      opType = '进行减法运算';
      if (Number.isInteger(a) && Number.isInteger(b) && a >= 10 && a < 20 && (a % 10) < b && b <= 10) {
        knowledgeName = '20以内退位减法（破十法）';
        const ones = a % 10;
        const tenRem = 10 - b;
        explanation = `可以用“破十法”：把 ${a} 分成 10 和 ${ones}，先算 10 - ${b} = ${tenRem}，再算 ${tenRem} + ${ones} = ${expected}。`;
        decomposeSpec = {
          type: 'decompose',
          badge: '✎ 破十连线图解',
          subBadge: `个位 ${ones} 不够减 ${b}，从 10 里先减`,
          pattern: 'break10',
          exprLeft: String(a),
          op: '-',
          exprRight: String(b),
          resultText: '?',
          splitOn: 'left',
          splitSource: String(a),
          branchA: { num: String(ones), tag: '个位保留', style: 'box' },
          branchB: { num: '10', tag: '先去减', style: 'circle' },
          combineText: `10 - ${b} = ?`,
          finalText: `? + ${ones} = ?`,
          revealResult: false
        };
        socraticQuestion = `先把 ${a} 拆成 10 和 ${ones}，那先算 10 - ${b} 等于几呀？`;
        socraticIntro = `你看个位 ${ones} 够不够减 ${b} 呢？不够减我们可以请出 10 来帮忙！${socraticQuestion}`;
        coreSteps = [
          { type: 'heading', text: '破十法引导拆解' },
          decomposeSpec,
          { type: 'bullet', stepNum: 1, text: `个位 ${ones} 不够减 ${b}，先把 ${a} 分成 {{box:10 和 ${ones}}}` },
          { type: 'question', text: socraticQuestion }
        ];
      } else if (Number.isInteger(a) && Number.isInteger(b) && a >= 10 && b < 10 && (a % 10) >= b) {
        knowledgeName = '20以内不退位减法';
        const tens = Math.floor(a / 10) * 10;
        const ones = a % 10;
        const onesDiff = ones - b;
        explanation = `个位上是 ${ones} - ${b} = ${onesDiff}，十位上的 ${Math.floor(a / 10)} 不变，所以结果是 ${expected}。`;
        decomposeSpec = {
          type: 'decompose',
          badge: '✎ 数位拆分图解',
          subBadge: `先看个位 ${ones} 够不够减 ${b}`,
          pattern: 'nosub',
          exprLeft: String(a),
          op: '-',
          exprRight: String(b),
          resultText: '?',
          splitOn: 'left',
          splitSource: String(a),
          branchA: { num: String(tens), tag: '十位不变', style: 'box' },
          branchB: { num: String(ones), tag: '个位先算', style: 'circle' },
          combineText: `${ones} - ${b} = ?`,
          finalText: `${tens} + ? = ?`,
          revealResult: false
        };
        socraticQuestion = `先看个位上的 ${ones} 减 ${b} 等于多少，十位不变合起来又是几呢？`;
        socraticIntro = `把 ${a} 分成 ${tens} 和 ${ones}，你先看看个位够不够减？${socraticQuestion}`;
        coreSteps = [
          { type: 'heading', text: '拆分数字 · 引导口算' },
          decomposeSpec,
          { type: 'bullet', stepNum: 1, text: `把 ${a} 分成 ${tens} 和 ${ones}，个位够减不用退位` },
          { type: 'question', text: socraticQuestion }
        ];
      } else {
        knowledgeName = '整数减法运算';
        explanation = `从 ${a} 里面去掉 ${b}，逐步相减得到 ${expected}。`;
        socraticQuestion = `从 ${a} 里面去掉 ${b}，你算算还剩多少呀？`;
        socraticIntro = `我们一起来看看从 ${a} 里面拿走 ${b}。${socraticQuestion}`;
        coreSteps = [
          { type: 'heading', text: '减法分步引导' },
          { type: 'bullet', stepNum: 1, text: `被减数是 ${a}，要去掉 ${b}` },
          { type: 'question', text: socraticQuestion }
        ];
      }
    } else if (op === '×') {
      expected = Number((a * b).toFixed(4));
      opType = '进行乘法运算';
      knowledgeName = '表内与多位数乘法';
      explanation = `根据乘法口诀或分步相乘计算，${a} 乘 ${b} 等于 ${expected}。`;
      socraticQuestion = `想想乘法口诀，${a} 个 ${b} 合起来等于多少呀？`;
      socraticIntro = `乘法就是表示几个相同的数相加。${socraticQuestion}`;
      coreSteps = [
        { type: 'heading', text: '乘法口诀引导' },
        { type: 'bullet', stepNum: 1, text: `${a} × ${b} 表示 ${a} 个 ${b} 相加` },
        { type: 'question', text: socraticQuestion }
      ];
    } else if (op === '÷' && b !== 0) {
      expected = Number((a / b).toFixed(4));
      opType = '进行除法运算';
      knowledgeName = '除法求商运算';
      explanation = `想乘法口诀求商：因为 ${expected} × ${b} = ${a}，所以 ${a} ÷ ${b} = ${expected}。`;
      socraticQuestion = `用乘法口诀反推一下，几乘以 ${b} 刚好等于 ${a} 呀？`;
      socraticIntro = `做除法可以想乘法口诀哦！${socraticQuestion}`;
      coreSteps = [
        { type: 'heading', text: '想乘法口诀求商' },
        { type: 'bullet', stepNum: 1, text: `想一想：( ? ) × ${b} = ${a}` },
        { type: 'question', text: socraticQuestion }
      ];
    }

    if (expected === null) return null;

    const hasStudentVal = m[4] !== undefined && m[4] !== '';
    const studentVal = hasStudentVal ? Number(m[4]) : null;
    const isCorrect = hasStudentVal && Math.abs(studentVal - expected) < 1e-6;
    const correctAnswer = `${a} ${op} ${b} = ${expected}`;
    const studentAnswer = hasStudentVal ? `${a} ${op} ${b} = ${studentVal}` : `${a} ${op} ${b} = ?`;

    let diffHint = '';
    let fullExplanation = explanation;
    if (hasStudentVal && !isCorrect) {
      const diff = Number((studentVal - expected).toFixed(4));
      if (Math.abs(diff) === 1) {
        diffHint = diff > 0 ? '多算了 1' : '少算了 1';
        fullExplanation += `你写的结果 ${studentVal} 和正确答案相差 1，记得算完再检查一遍哦。`;
      } else {
        diffHint = diff > 0 ? `偏大了 ${diff}` : `偏小了 ${Math.abs(diff)}`;
        fullExplanation += `你原来的作答是 ${studentVal}，正确答案应该是 ${expected} 哦。`;
      }
    } else if (isCorrect) {
      fullExplanation += ' 计算完全准确，继续保持！';
    }

    const chalkSteps = [
      {
        type: 'kv',
        label: '已知：',
        value: `${a} ${op} ${b}`,
        badge: knowledgeName,
        underline: false
      },
      ...(hasStudentVal && !isCorrect
        ? [{
            type: 'compare',
            wrongLabel: studentAnswer,
            reasonTag: '再核对一步',
            rightLabel: `${a} ${op} ${b} = ?`,
            revealRight: false
          }]
        : []),
      ...coreSteps
    ];

    return {
      a,
      op,
      b,
      expected,
      hasStudentVal,
      studentVal,
      diffHint,
      label: studentAnswer,
      studentAnswer,
      correctAnswer,
      isCorrect,
      operationType: opType,
      explanation: fullExplanation,
      knowledgeName,
      decomposeSpec: toGuidedDecompose(decomposeSpec),
      socraticIntro,
      socraticQuestion,
      chalkSteps
    };
  }

  /**
   * 针对用户自主拍照 / 上传图片，根据实拍检测或视觉识别出的全部题目构建批改样本
   */
  function buildCustomPhotoSample(pageDataUrl, cameraDataUrl, detectedItems, customTitle) {
    const items = Array.isArray(detectedItems)
      ? detectedItems.filter(it => it && (it.box || (typeof it.w === 'number' && it.w > 0.03))).slice(0, 12)
      : [];

    const makeQuestionFromItem = (item, idx) => {
      const b = item.box || item;
      const box = {
        x: Number(b.x || 0.16),
        y: Number(b.y || (0.14 + idx * 0.16)),
        w: Number(b.w || 0.66),
        h: Number(b.h || 0.11)
      };

      // 优先使用已识别表达式的精确批改；若传入了 Vision 字段则直接复用其文本并补充数学校验
      let solved = null;
      if (item.studentAnswer || item.ocrText) {
        solved = evaluateArithmeticExpression(item.studentAnswer || item.ocrText);
      }

      const studentAnswer = (item.studentAnswer && item.studentAnswer.trim())
        || (solved && solved.studentAnswer)
        || `第 ${idx + 1} 题作答区域`;
      const correctAnswer = (solved && solved.correctAnswer)
        || (item.correctAnswer && item.correctAnswer.trim())
        || '待进一步核对计算步骤';
      const isCorrect = solved
        ? solved.isCorrect
        : (typeof item.isCorrect === 'boolean' ? item.isCorrect : false);
      const opType = (item.operationType && item.operationType.trim())
        || (solved && solved.operationType)
        || '题目分析';
      const explanation = (item.explanation && item.explanation.trim())
        || (solved && solved.explanation)
        || '请核对已知条件与每一步运算符号，也可以点击「1对1深度讲解」让老师逐行板书讲解。';
      const knowledgeName = (item.knowledgeName && item.knowledgeName.trim())
        || (solved && solved.knowledgeName)
        || '基础运算巩固';
      const label = (item.label && item.label.trim()) || studentAnswer;

      const analysisHtml = `
        <div class="text-[28px] font-medium text-[#1e2430] tracking-wide mb-[12px]">${escHtml(correctAnswer)}</div>
        <div class="text-[24px] italic text-[#334155]">${escHtml(opType)}</div>
        <div class="mt-[12px] text-[20px] text-[#64748b] leading-[30px]">${escHtml(explanation)}</div>
      `;

      const chalkSteps = (solved && solved.chalkSteps && solved.chalkSteps.length)
        ? solved.chalkSteps
        : [
            { type: 'kv', label: '已知：', value: label, badge: knowledgeName, underline: false },
            ...(solved && solved.hasStudentVal && !isCorrect ? [{
              type: 'compare',
              wrongLabel: studentAnswer,
              reasonTag: '再核对一步',
              rightLabel: `${solved.a} ${solved.op} ${solved.b} = ?`,
              revealRight: false
            }] : []),
            { type: 'heading', text: opType },
            { type: 'bullet', stepNum: 1, text: `先抓关键已知条件：${opType}` },
            { type: 'question', text: '对照上面的条件，你觉得第一步应该先从哪里入手呀？' }
          ];

        const aiSuggested = Array.isArray(item.suggestedQuestions)
          ? item.suggestedQuestions.map(s => String(s || '').trim()).filter(Boolean).slice(0, 2)
          : [];
        return {
        id: `custom_q${idx + 1}`,
        index: idx + 1,
        label,
        studentAnswer,
        correctAnswer,
        isCorrect,
        inWrongBook: !isCorrect,
        box,
        knowledgeMain: { name: knowledgeName, mastery: isCorrect ? 94 : 68, delta: isCorrect ? '↑4%' : '↑0%' },
        knowledgeList: [
          { name: knowledgeName, mastery: isCorrect ? 94 : 68, delta: isCorrect ? '↑4%' : '↑0%' },
          { name: '关键条件与题意梳理', mastery: isCorrect ? 92 : 74, delta: '↑2%' },
          { name: '作答规范与复核习惯', mastery: isCorrect ? 90 : 62, delta: '↑1%' }
        ],
        analysis: `${opType}：${explanation}`,
        analysisHtml,
        suggestedQuestions: aiSuggested,
        _aiSuggested: aiSuggested.length >= 2,
        videoDuration: null,
        handRaiseBoard: {
          title: `第 ${idx + 1} 题思路梳理`,
          bullets: [
            { text: '你的作答：', highlight: studentAnswer, markStyle: isCorrect ? 'check' : 'strike' },
            { text: '方法点拨：', highlight: opType, markStyle: 'highlight' },
            { text: '标准结果：', highlight: correctAnswer, markStyle: 'box' }
          ],
          promptQuestion: '对照这一步解析，你能算出正确结果吗？',
          followAnswerHint: `答案应该是 ${correctAnswer}`,
          followUpReply: `完全正确！记住这个方法，遇到类似题目就能又快又准算出 ${correctAnswer} 啦！`
        },
        chalkboard: {
          initialSteps: chalkSteps,
          voiceIntro: isCorrect
            ? `这道 ${studentAnswer} 你算得真准！那你能跟老师说说刚才是怎么想的，或者用别的办法验证一下吗？`
            : ((solved && solved.socraticIntro) || `我们先一起看看这道题的已知条件，不急着看答案，你觉得第一步可以先找哪个关键线索呀？`),
          extraSteps: [
            { type: 'heading', text: '一步一步再理顺' },
            { type: 'bullet', stepNum: 1, text: explanation },
            { type: 'question', text: (solved && solved.socraticQuestion) || '顺着这个提示，你能试着算出这一步的结果吗？' }
          ]
        },
        presetChat: [],
        confusedReply: `没关系，我们把脚步放慢半拍，一起先算最简单的小一步。你觉得这一步先算什么比较轻松呢？`
      };
    };

    const fallbackItems = [
      { box: { x: 0.16, y: 0.16, w: 0.66, h: 0.14 }, label: '第 1 题' },
      { box: { x: 0.16, y: 0.36, w: 0.66, h: 0.15 }, label: '第 2 题' }
    ];

    const finalList = items.length > 0 ? items : fallbackItems;
    return {
      sampleId: 'custom_' + Date.now(),
      title: customTitle || '实拍作业批改 · 智能定位识别',
      cameraDataUrl: cameraDataUrl || pageDataUrl,
      pageDataUrl: pageDataUrl,
      cameraQuestionBoxes: finalList.map((it, i) => {
        const b = it.box || it;
        return { x: b.x, y: b.y, w: b.w, h: b.h, label: `题目 ${i + 1}` };
      }),
      questions: finalList.map(makeQuestionFromItem)
    };
  }

  /**
   * 从原图 dataUrl 中精准裁剪指定归一化区域 (box: {x, y, w, h} in 0..1)
   */
  function cropImageRegion(dataUrl, box) {
    return new Promise((resolve) => {
      if (!dataUrl || !box) return resolve('');
      const img = new Image();
      img.onload = () => {
        const sx = Math.max(0, Math.floor(box.x * img.width));
        const sy = Math.max(0, Math.floor(box.y * img.height));
        const sw = Math.max(20, Math.min(img.width - sx, Math.floor(box.w * img.width)));
        const sh = Math.max(20, Math.min(img.height - sy, Math.floor(box.h * img.height)));
        const c = document.createElement('canvas');
        c.width = sw;
        c.height = sh;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        resolve(c.toDataURL('image/jpeg', 0.92));
      };
      img.onerror = () => resolve('');
      img.src = dataUrl;
    });
  }

  /**
   * 智能上下文老师回复（优先调用本地 8766 AI 桥接服务，否则提供高度拟真的分步数学解析）
   */
  function buildOfflineTutorReply({ question, userText, circledRegion }) {
    const q = question || {};
    const txt = (userText || '').trim();
    if (/不会|不懂|迷糊|没听懂|还是/.test(txt)) {
      return q.confusedReply || '没关系，我们放慢速度一步一步来！你可以先把大数凑成 10，再把剩下的部分加上去，咱们再试一次看看？';
    }
    if (/步骤|怎么做|思路|讲讲/.test(txt)) {
      if (q.id === 'q1') {
        return '这道题是基础的加法运算哦，我们可以用凑十法来计算：把8拆成7和1，先算1+9=10，再算10+7=17，所以正确的结果应该是17，你原来写的16是计算时出现了小失误啦~';
      }
      if (q.id === 'q3') {
        return '算 4+7 时建议用“大数凑十”法：大数 7 离 10 还差 3，把 4 拆成 3 和 1，先算 7+3=10，再算 10+1=11。你写成 12 是拆分后多加了 1 哦！';
      }
      return `这道题（${q.label}）的核心思路是：先看清已知条件，再按规范步骤推导：${q.correctAnswer}。你可以点击右下角「1对1深度讲解」看我手写黑板一步步推给你看！`;
    }
    if (/概念|原理|知识点|为什么/.test(txt)) {
      return `这道题主要考查【${(q.knowledgeMain && q.knowledgeMain.name) || '核心基础运算'}】。“凑十法”的本质是利用加法结合律，把难算的进位加法转化成“10 加几”的简单口算，这样就不容易算错啦！`;
    }
    if (/17|11|1\/2|正确|拆成/.test(txt)) {
      return '太聪明了，答得完全正确！你的思路非常清晰，记住这个方法，以后遇到同类进位题都能一眼算对哦~';
    }
    if (circledRegion) {
      return `我看到你圈出来的【${circledRegion.hintLabel || q.label}】啦！这一块的关键在于把每一步拆开校验：${q.correctAnswer}。你可以对照看看是不是中间进位或符号出了小偏差？`;
    }
    return `好问题！针对【${q.label}】，正确答案是 ${q.correctAnswer}。如果你还有哪一步卡住了，可以点右下角「圈问」直接圈给我看，或者点「1对1深度讲解」我用黑板慢慢讲给你听~`;
  }

  /**
   * 作业批改 AI 老师对话生成（优先直连本地 8766 DeepSeek Harness ACP 流式服务）
   */
  async function generateTutorReply({ question, userText, circledRegion, history, conversationKey, onThinking, onToken }) {
    const q = question || {};
    const txt = (userText || '').trim();
    const convKey = conversationKey || (q.id ? `hw_${q.id}` : 'hw_general');

    if (global.AiBridge && typeof global.AiBridge.ask === 'function') {
      const res = await global.AiBridge.ask({
        role: 'homework',
        question: {
          id: q.id,
          label: q.label,
          studentAnswer: q.studentAnswer,
          correctAnswer: q.correctAnswer,
          isCorrect: q.isCorrect,
          analysis: q.analysis
        },
        userText: txt,
        circledRegion: circledRegion || null,
        history: Array.isArray(history) ? history : [],
        conversationKey: convKey,
        onThinking,
        onToken
      });
      if (res && res.ok && res.reply) {
        return res.reply;
      }
    }

    return buildOfflineTutorReply({ question: q, userText: txt, circledRegion });
  }

  async function generateHomeworkStepFeedback({ mode, question, studentReply, circledRegion, conversationKey, currentPrompt, onThinking }) {
    const q = question || {};
    const convKey = conversationKey || (q.id ? `hw_chalk_${q.id}` : 'hw_chalk_default');

    if (global.AiBridge && typeof global.AiBridge.evaluateHomework === 'function') {
      const hrPayload = q.handRaiseBoard
        ? Object.assign({}, q.handRaiseBoard, currentPrompt ? { promptQuestion: currentPrompt } : {})
        : (currentPrompt ? { promptQuestion: currentPrompt } : null);
      const res = await global.AiBridge.evaluateHomework({
        mode: mode || 'v1_answer',
        question: {
          id: q.id,
          label: q.label,
          studentAnswer: q.studentAnswer,
          correctAnswer: q.correctAnswer,
          isCorrect: q.isCorrect,
          analysis: q.analysis,
          handRaiseBoard: hrPayload
        },
        studentReply: studentReply || '',
        circledRegion: circledRegion || null,
        conversationKey: convKey,
        onThinking
      });
      if (res && res.ok && res.speechReply) {
        return res;
      }
    }

    // 离线兜底（坚持家教启发式引导，分步推进与提问）
    if (mode === 'explain' && q.chalkboard) {
      const initSteps = Array.isArray(q.chalkboard.initialSteps)
        ? q.chalkboard.initialSteps.filter(s => s && s.type !== 'kv')
        : [];
      const qStep = initSteps.find(s => s && s.type === 'question');
      return {
        speechReply: q.chalkboard.voiceIntro || `我们先一起观察一下这道 ${q.label || '题目'}，你觉得第一步应该怎么入手呀？`,
        chalkSteps: initSteps,
        followUpQuestion: (qStep && qStep.text) || '你能先试着说出第一步的想法吗？'
      };
    }
    if (mode === 'handraise_open' || mode === 'circle_ask') {
      const parsed0 = evaluateArithmeticExpression((q.studentAnswer || q.correctAnswer || q.label) || '');
      const askText = (parsed0 && parsed0.socraticQuestion) || (q.handRaiseBoard && q.handRaiseBoard.promptQuestion) || '我们先观察一下题目关键数字，你觉得第一步应该怎么入手呢？';
      const stepText = (mode === 'circle_ask' && studentReply)
        ? `围绕你的提问“${studentReply}”：先找出关键条件与待求位置`
        : ((parsed0 && parsed0.socraticIntro) || `观察题目 ${q.label || ''}：先找出大数或关键条件，留出待填“?”`);
      const speechReply = mode === 'circle_ask'
        ? `我看到你圈出的部位和问题啦！我们先不用急着一步算完，先把关键结构理清。${askText}`
        : `没问题，老师在小黑板上先写下第一步引导。${askText}`;
      return {
        speechReply,
        chalkSteps: [
          { type: 'heading', text: mode === 'circle_ask' ? '圈问思路引导' : '伴学小黑板引导' },
          { type: 'bullet', text: stepText },
          { type: 'question', text: askText }
        ],
        followUpQuestion: askText
      };
    }
    if (mode === 'handraise' && q.handRaiseBoard) {
      const fallback = q.handRaiseBoard.followUpReply || '思路很有方向！那顺着这一步继续往下推，最后结果是多少呢？';
      return {
        speechReply: fallback,
        chalkSteps: [
          { type: 'bullet', text: fallback },
          { type: 'question', text: '你能把接下来的算式或结论说出来吗？' }
        ],
        followUpQuestion: '你能把接下来的算式或结论说出来吗？'
      };
    }
    if (mode === 'v1_confused') {
      const reply = q.confusedReply || '没关系，我们换个更简单的小步子试试看，先把最前面这一步拆出来好不好？';
      const ask = '先把大的那个数或最关键的条件找出来，你看到的是哪一个呀？';
      return {
        speechReply: reply,
        chalkSteps: [
          { type: 'bullet', text: '放慢一步：只看当前最小这一步，不急着一次算完全部' },
          { type: 'question', text: ask }
        ],
        followUpQuestion: ask
      };
    }
    if (mode === 'v1_idle_continue') {
      const parsed = evaluateArithmeticExpression((q.studentAnswer || q.correctAnswer || q.label) || '');
      let stepHint = '我们先一起把最卡住的第一小步打开来看看。';
      let nextAsk = '看懂这一步后，接下来该怎么往下算呀？';
      if (parsed && parsed.op === '-' && parsed.a >= 10 && parsed.a < 20 && (parsed.a % 10) < parsed.b) {
        const ones = parsed.a % 10;
        const tenRem = 10 - parsed.b;
        stepHint = `老师先帮你迈出第一步：10 - ${parsed.b} = ${tenRem}，个位还留着 ${ones} 哦`;
        nextAsk = `现在把 ${tenRem} 和个位留下的 ${ones} 加起来，等于多少呀？`;
      } else if (parsed && parsed.op === '+' && parsed.a < 10 && parsed.b < 10 && parsed.a + parsed.b >= 10) {
        const big = Math.max(parsed.a, parsed.b);
        const small = Math.min(parsed.a, parsed.b);
        const need = 10 - big;
        const rest = small - need;
        stepHint = `老师先帮你把大数 ${big} 凑成 10：从 ${small} 借走 ${need}，还剩 ${rest}`;
        nextAsk = `那么 10 再加上剩下的 ${rest}，等于多少呢？`;
      } else if (q.analysis) {
        stepHint = String(q.analysis).split(/[。；]/)[0];
      }
      const speechReply = `刚刚安静思考了这么久真棒！没关系，老师陪你先迈出一小步。${stepHint}。${nextAsk}`;
      return {
        speechReply,
        chalkSteps: [
          { type: 'bullet', stepNum: 1, text: stepHint },
          { type: 'question', text: nextAsk }
        ],
        followUpQuestion: nextAsk
      };
    }

    const parsed = evaluateArithmeticExpression((q.studentAnswer || q.correctAnswer || q.label) || '');
    const replyClean = String(studentReply || '').trim();
    if (mode === 'v1_answer' && parsed) {
      const expectedStr = String(parsed.expected);
      const isRight = new RegExp(`(?:^|[^\\d.])${expectedStr.replace('.', '\\.')}(?:$|[^\\d.])`).test(replyClean);
      if (isRight) {
        const nextA = parsed.op === '-' && (parsed.a % 10) < parsed.b && parsed.a > 11 ? parsed.a - 1 : parsed.a + 1;
        const nextB = parsed.op === '-' && (nextA % 10) >= parsed.b ? Math.min(9, parsed.b + 1) : parsed.b;
        const extAsk = `换成 ${nextA} ${parsed.op} ${nextB} 等于几呀？`;
        const verifyAsk = `太厉害了，完全正确！能跟老师说说你刚才是怎么想的，或者挑战一下 ${extAsk}`;
        return {
          speechReply: verifyAsk,
          chalkSteps: [
            { type: 'bulletCheck', text: `回答正确：{{highlight:${parsed.correctAnswer} ✓}}` },
            { type: 'question', text: `考考你举一反三：${extAsk}` }
          ],
          followUpQuestion: extAsk
        };
      }
      if (/不会|不懂|不知道|忘了|难/.test(replyClean)) {
        const ask = parsed.socraticQuestion || '我们先把最前面的两个数看清楚，这一步想一想能怎么拆呀？';
        return {
          speechReply: `敢说出来“不会”特别棒，老师陪你一步一步搭梯子。先想一小步：${ask}`,
          chalkSteps: [{ type: 'question', text: `小提示：只算这一半，${ask}` }],
          followUpQuestion: ask
        };
      }
      if (parsed.op === '-' && parsed.a >= 10 && parsed.a < 20 && (parsed.a % 10) < parsed.b) {
        const tenRem = 10 - parsed.b;
        const ones = parsed.a % 10;
        if (new RegExp(`(?:^|[^\\d.])${tenRem}(?:$|[^\\d.])`).test(replyClean)) {
          const step2Ask = `太棒了，10 减 ${parsed.b} 确实等于 ${tenRem}！那再加上刚才留下的个位 ${ones}，最后是多少呀？`;
          return {
            speechReply: step2Ask,
            chalkSteps: [
              { type: 'bullet', stepNum: 2, text: `第一步算对啦：10 - ${parsed.b} = ${tenRem}` },
              { type: 'question', text: `下一步：${tenRem} + ${ones} 等于多少呀？` }
            ],
            followUpQuestion: `${tenRem} + ${ones} 等于多少呀？`
          };
        }
      }
      const midHint = `你的想法很有参与感！如果这一步有点卡壳，记住关键提示：先算整十或个位那一步，再合起来试试。这次你觉得是多少呀？`;
      return {
        speechReply: midHint,
        chalkSteps: [
          { type: 'bullet', text: `温柔点拨：先算出前半截整十（或个位）的结果` },
          { type: 'question', text: '再试算一次，这次结果是多少呀？' }
        ],
        followUpQuestion: '再试算一次，这次结果是多少呀？'
      };
    }

    const textReply = buildOfflineTutorReply({ question: q, userText: studentReply, circledRegion });
    const offlineAsk = '听完提示后，接下来你打算怎么算呀？';
    return {
      speechReply: /[？?]$/.test(textReply) ? textReply : `${textReply} ${offlineAsk}`,
      chalkSteps: [
        { type: 'bullet', text: textReply },
        { type: 'question', text: offlineAsk }
      ],
      followUpQuestion: offlineAsk
    };
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (e) {}
    return [
      { id: 'hist_demo_1', dateGroup: '今天', time: '15:46', subject: '数', title: '小学数学 · 20以内进位加法', total: 3, correct: 1, wrong: 2, sampleId: 'sample_arithmetic' },
      { id: 'hist_demo_2', dateGroup: '今天', time: '15:46', subject: '数', title: '高中数学 · 三角函数图像与性质', total: 1, correct: 1, wrong: 0, sampleId: 'sample_trig' },
      { id: 'hist_demo_3', dateGroup: '今天', time: '15:44', subject: '数', title: '小学数学 · 凑十法计算练习', total: 3, correct: 1, wrong: 2, sampleId: 'sample_arithmetic' },
      { id: 'hist_demo_4', dateGroup: '今天', time: '15:44', subject: '数', title: '小学数学 · 进位加法专项', total: 3, correct: 1, wrong: 2, sampleId: 'sample_arithmetic' },
      { id: 'hist_demo_5', dateGroup: '今天', time: '14:46', subject: '数', title: '高中数学 · 正弦函数单调区间', total: 1, correct: 1, wrong: 0, sampleId: 'sample_trig' },
      { id: 'hist_demo_6', dateGroup: '今天', time: '14:40', subject: '数', title: '小学数学 · 20以内口算批改', total: 3, correct: 1, wrong: 2, sampleId: 'sample_arithmetic' },
      { id: 'hist_demo_7', dateGroup: '今天', time: '14:40', subject: '数', title: '小学数学 · 课后口算巩固', total: 3, correct: 1, wrong: 2, sampleId: 'sample_arithmetic' },
      { id: 'hist_demo_8', dateGroup: '今天', time: '14:39', subject: '数', title: '高中数学 · 函数周期与最值', total: 1, correct: 1, wrong: 0, sampleId: 'sample_trig' }
    ];
  }

  function saveHistoryItem(item) {
    const list = loadHistory().filter(x => x.id !== item.id);
    const normalized = Object.assign({ dateGroup: '今天', subject: '数' }, item);
    list.unshift(normalized);
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(list.slice(0, 16)));
    } catch (e) {}
    return list;
  }

  function buildOfflineSuggestedQuestions(q) {
    if (!q) return ['这道题的关键突破口在哪里？', '类似题型要怎么避免出错？'];
    if (Array.isArray(q.suggestedQuestions) && q.suggestedQuestions.length >= 2) {
      return q.suggestedQuestions.slice(0, 2);
    }
    const body = `${q.label || ''} ${q.studentAnswer || ''} ${q.correctAnswer || ''} ${q.analysis || ''}`;
    if (/[A-Za-z]{2,}|be\s*动词|语法|时态|选\s*[A-D]/i.test(body)) {
      return [
        q.isCorrect ? '如果换一个主语或场景该怎么变？' : `为什么这题应填 ${q.correctAnswer || '正确答案'} 呢？`,
        '这道题最关键的判断依据是什么？'
      ];
    }
    return [
      q.isCorrect ? '这道题有没有更快的巧算思路？' : `为什么算成 ${q.studentAnswer || '这个结果'} 不太对呀？`,
      '做这类题目最容易踩哪一个坑？'
    ];
  }

  async function generateSuggestedQuestions(q) {
    if (!q) return [];
    if (q._aiSuggested && Array.isArray(q.suggestedQuestions) && q.suggestedQuestions.length) {
      return q.suggestedQuestions.slice(0, 2);
    }
    if (q._aiSuggestPromise) {
      return q._aiSuggestPromise;
    }
    q._aiSuggestPromise = (async () => {
      if (global.AiBridge && typeof global.AiBridge.suggestHomeworkQuestions === 'function') {
        const res = await global.AiBridge.suggestHomeworkQuestions({
          question: {
            id: q.id,
            label: q.label,
            studentAnswer: q.studentAnswer,
            correctAnswer: q.correctAnswer,
            isCorrect: q.isCorrect,
            analysis: q.analysis
          },
          conversationKey: `hw_suggest_${q.id || Date.now()}`
        });
        if (res && res.ok && Array.isArray(res.suggestedQuestions) && res.suggestedQuestions.length) {
          q.suggestedQuestions = res.suggestedQuestions.slice(0, 2);
          q._aiSuggested = true;
          return q.suggestedQuestions;
        }
      }
      const fb = buildOfflineSuggestedQuestions(q);
      q.suggestedQuestions = fb;
      return fb;
    })();
    return q._aiSuggestPromise;
  }

  /**
   * 生成精美高质感「作业拍照标准示例页」（用于拍照示例弹窗展示，100% 清晰无乱码）
   */
  let _cachedPrettySampleUrl = null;
  function generateBeautifulSampleSheet() {
    if (_cachedPrettySampleUrl) return _cachedPrettySampleUrl;
    const cw = 1100, ch = 1380;
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');

    // 1. 柔和浅灰蓝自然光线桌面底色
    const deskGrad = ctx.createLinearGradient(0, 0, cw, ch);
    deskGrad.addColorStop(0, '#eef3fc');
    deskGrad.addColorStop(1, '#dce5f5');
    ctx.fillStyle = deskGrad;
    ctx.fillRect(0, 0, cw, ch);

    // 2. 纸张立体阴影与精装练习纸主体
    const px = 46, py = 38, pw = cw - 92, ph = ch - 76;
    ctx.save();
    ctx.shadowColor = 'rgba(30, 58, 138, 0.16)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#fdfcf9';
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 14);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 14);
    ctx.clip();

    // 纸张左侧轻微装订光影与淡蓝方格底纹
    const spineGrad = ctx.createLinearGradient(px, 0, px + 36, 0);
    spineGrad.addColorStop(0, 'rgba(71, 85, 105, 0.09)');
    spineGrad.addColorStop(1, 'rgba(71, 85, 105, 0)');
    ctx.fillStyle = spineGrad;
    ctx.fillRect(px, py, 36, ph);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    for (let x = px + 44; x < px + pw; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, py + 150);
      ctx.lineTo(x, py + ph - 24);
      ctx.stroke();
    }
    for (let y = py + 150; y < py + ph - 24; y += 36) {
      ctx.beginPath();
      ctx.moveTo(px + 36, y);
      ctx.lineTo(px + pw - 24, y);
      ctx.stroke();
    }

    // 3. 页眉标题栏
    ctx.fillStyle = '#eff5ff';
    ctx.fillRect(px, py, pw, 132);
    ctx.fillStyle = '#2f63eb';
    ctx.beginPath();
    ctx.roundRect(px + 48, py + 34, 240, 44, 22);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('数学每日同步巩固卷', px + 70, py + 64);

    ctx.fillStyle = '#334155';
    ctx.font = '600 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('姓名：威小小       日期：11月20日', px + pw - 390, py + 64);

    ctx.fillStyle = '#64748b';
    ctx.font = '500 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('温馨提示：字迹工整、留白清晰，支持函数图像 / 算式多题整页智能批改', px + 48, py + 112);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px + 40, py + 132);
    ctx.lineTo(px + pw - 40, py + 132);
    ctx.stroke();

    // 辅助函数：绘制带真实蓝笔感的手写行
    function drawInkLine(text, x, y, size = 30, bold = false) {
      ctx.save();
      ctx.font = `${bold ? '700' : '500'} ${size}px "KaiTi", "Segoe Print", "PingFang SC", cursive`;
      ctx.fillStyle = '#1d4ed8';
      ctx.fillText(text, x, y);
      ctx.restore();
    }

    // 4. 第 1 题：二次函数配方法 + 右侧精致抛物线草图
    const q1y = py + 190;
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('1. 已知二次函数 y = x² - 4x + 7，求函数顶点坐标及在 [0, 3] 上的最值。', px + 48, q1y);

    drawInkLine('解：y = (x - 2)² + 3，顶点坐标为 (2, 3)', px + 68, q1y + 62, 28, true);
    drawInkLine('因为对称轴 x = 2 ∈ [0, 3]，且开口向上：', px + 68, q1y + 114, 27);
    drawInkLine('当 x = 2 时，y_min = 3', px + 68, q1y + 166, 27);
    drawInkLine('当 x = 0 时，y_max = 7', px + 68, q1y + 218, 27);

    // 抛物线插图框
    const gx = px + pw - 295, gy = q1y + 38, gw = 235, gh = 195;
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, gh, 12);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(gx + 34, gy + 160);
    ctx.lineTo(gx + gw - 18, gy + 160);
    ctx.moveTo(gx + 46, gy + 174);
    ctx.lineTo(gx + 46, gy + 20);
    ctx.stroke();

    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gx + 54, gy + 44);
    ctx.quadraticCurveTo(gx + 118, gy + 196, gx + 184, gy + 58);
    ctx.stroke();

    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(gx + 118, gy + 124);
    ctx.lineTo(gx + 118, gy + 160);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.arc(gx + 118, gy + 124, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e3a8a';
    ctx.font = '600 17px Georgia, serif';
    ctx.fillText('V(2, 3)', gx + 126, gy + 128);

    // 分隔虚线
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px + 48, q1y + 272);
    ctx.lineTo(px + pw - 48, q1y + 272);
    ctx.stroke();

    // 5. 第 2 题：三角函数图像与性质 + 右侧正弦曲线插图
    const q2y = q1y + 330;
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('2. 已知函数 f(x) = 2sin(2x + π/3)，求最小正周期 T 及单调递增区间。', px + 48, q2y);

    drawInkLine('解：(1) 最小正周期 T = 2π / |ω| = 2π / 2 = π', px + 68, q2y + 62, 28, true);
    drawInkLine('(2) 令 -π/2 + 2kπ ≤ 2x + π/3 ≤ π/2 + 2kπ (k ∈ Z)', px + 68, q2y + 116, 26);
    drawInkLine('解得单调递增区间：[-5π/12 + kπ, π/12 + kπ]', px + 68, q2y + 168, 27);

    const sx = px + pw - 295, sy = q2y + 36, sw = 235, sh = 164;
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(sx, sy, sw, sh, 12);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sx + 20, sy + 84);
    ctx.lineTo(sx + sw - 16, sy + 84);
    ctx.moveTo(sx + 34, sy + 146);
    ctx.lineTo(sx + 34, sy + 20);
    ctx.stroke();

    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 180; i += 2) {
      const xPos = sx + 26 + i;
      const yPos = sy + 84 - Math.sin(i * 0.052 + 0.9) * 44;
      if (i === 0) ctx.moveTo(xPos, yPos);
      else ctx.lineTo(xPos, yPos);
    }
    ctx.stroke();
    ctx.fillStyle = '#1e3a8a';
    ctx.font = '600 17px Georgia, serif';
    ctx.fillText('T = π', sx + sw - 64, sy + 36);

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px + 48, q2y + 236);
    ctx.lineTo(px + pw - 48, q2y + 236);
    ctx.stroke();

    // 6. 第 3 题：基础口算练笔区（与体验算例自然呼应）
    const q3y = q2y + 294;
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('3. 直接写出下列计算结果（支持整页手写算式自动识别批改）：', px + 48, q3y);

    const calcItems = [
      { expr: '(1)  8 + 9 = 16', hint: '先看大数 9 凑成十' },
      { expr: '(2)  3 + 5 = 8', hint: '基础加法口算' },
      { expr: '(3)  4 + 7 = 12', hint: '拆小数 4 补 7 凑十' }
    ];
    calcItems.forEach((it, idx) => {
      const bx = px + 48 + idx * 314;
      const by = q3y + 38;
      ctx.fillStyle = 'rgba(248, 250, 255, 0.92)';
      ctx.strokeStyle = '#dbe7fe';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(bx, by, 294, 156, 14);
      ctx.fill();
      ctx.stroke();

      drawInkLine(it.expr, bx + 24, by + 74, 34, true);
      ctx.fillStyle = '#64748b';
      ctx.font = '500 17px "PingFang SC", sans-serif';
      ctx.fillText(it.hint, bx + 24, by + 122);
    });

    ctx.restore();
    _cachedPrettySampleUrl = canvas.toDataURL('image/jpeg', 0.94);
    return _cachedPrettySampleUrl;
  }

  global.HomeworkEngine = {
    generateSampleArithmetic,
    generateSampleTrig,
    generateBeautifulSampleSheet,
    evaluateArithmeticExpression,
    buildCustomPhotoSample,
    cropImageRegion,
    generateTutorReply,
    generateHomeworkStepFeedback,
    generateSuggestedQuestions,
    loadHistory,
    saveHistoryItem
  };
})(window);
