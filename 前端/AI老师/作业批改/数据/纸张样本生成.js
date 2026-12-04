/**
 * 作业批改 - 仿真实手写纸张样本生成器 (AI老师/作业批改/数据/纸张样本生成.js)
 */
(function (global) {
  'use strict';
  const HD = (global.__HwDataCtx = global.__HwDataCtx || {});

  const STORAGE_HISTORY_KEY = 'weixue_homework_history_v2';
  let _cachedPrettySampleUrl = '';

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
          questionType: '口算计算题 · 20以内进位加法',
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
                reasonTag: '再核对一步',
                rightLabel: '8 + 9 = ?',
                revealRight: false
              },
              { type: 'heading', text: '凑十法切入' },
              { type: 'bullet', stepNum: 1, text: '想一想：把其中一个数{{squiggle:凑成 10}}，计算会轻松很多' },
              { type: 'question', text: '把哪个数字拆开凑十会更方便？', underline: false }
            ],
            postSplitDiagram: {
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
            initialSegments: [
              {
                segmentId: 'seg_q1_1',
                title: '选定凑十方向',
                speech: '你刚才把 8 加 9 算成了 16，我们用凑十法重新核对一下。先想一想，把哪个数字拆开凑十会更方便？',
                chalkSteps: [
                  {
                    type: 'compare',
                    wrongLabel: '8 + 9 = 16',
                    reasonTag: '再核对一步',
                    rightLabel: '8 + 9 = ?',
                    revealRight: false
                  },
                  { type: 'heading', text: '凑十法切入' },
                  { type: 'bullet', stepNum: 1, text: '先把其中一个数{{squiggle:凑成 10}}，再加剩下的数' },
                  { type: 'question', text: '把哪个数字拆开凑十会更方便？', underline: false }
                ],
                endAction: 'quiz',
                quiz: {
                  question: '把哪个数字拆开凑十会更方便？',
                  options: ['把 8 拆开', '把 9 拆开'],
                  correctOption: '把 8 拆开'
                }
              }
            ],
            voiceIntro: '你刚才把 8 加 9 算成了 16，我们用凑十法重新核对一下。先想一想，把哪个数字拆开凑十会更方便？',
            initialQuiz: {
              question: '把哪个数字拆开凑十会更方便？',
              options: ['把 8 拆开', '把 9 拆开'],
              correctOption: '把 8 拆开'
            },
            fastSpeech: '这道题直接用凑十法就行。大数 9 离 10 只差 1，把 8 拆成 1 和 7，先算 9 加 1 等于 10，再算 10 加 7 等于 17，所以正确答案是 17，原来写的 16 少加了 1。',
            fastSteps: [
              { type: 'compare', wrongLabel: '8 + 9 = 16', reasonTag: '少加了 1', rightLabel: '8 + 9 = 17', revealRight: true },
              { type: 'heading', text: '极速解题步骤' },
              { type: 'bullet', stepNum: 1, text: '确定方法：用{{squiggle:凑十法}}，大数 9 凑成 10 差 1，把 8 拆成 1 和 7' },
              { type: 'bullet', stepNum: 2, text: '先凑成十：9 + 1 = 10' },
              { type: 'bulletCheck', text: '再加剩数：{{box:10 + 7 = 17 ✓}}（原答案 16 少加了 1）' }
            ],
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
          questionType: '口算计算题 · 10以内基础加法',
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
            initialQuiz: {
              question: '下面哪一组相加也等于 8？',
              options: ['2 + 6', '3 + 6'],
              correctOption: '2 + 6'
            },
            fastSpeech: '这道 3 加 5 等于 8 你算得完全正确。把 3 和 5 合起来，从 5 往后数 3 个数得到 8，反过来 8 减 3 等于 5。',
            fastSteps: [
              { type: 'heading', text: '极速解题步骤' },
              { type: 'bullet', stepNum: 1, text: '合数过程：把 3 和 5 合起来，从 5 往后数 3 个数是 6、7、8' },
              { type: 'bulletCheck', text: '最终结论：{{box:3 + 5 = 8 ✓}}（同类组合：1+7=8、2+6=8、4+4=8）' }
            ],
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
          questionType: '口算计算题 · 20以内进位加法',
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
            initialSegments: [
              {
                segmentId: 'seg_q3_1',
                title: '大数凑十拆解',
                speech: '你把 4 加 7 算成了 12，我们用凑十法核对：大数是 7，凑成 10 还差 3，把 4 拆成 3 和 1，先算 7 加 3 等于 10。看清黑板上的图解后，点继续我们算最后一步。',
                chalkSteps: [
                  {
                    type: 'compare',
                    wrongLabel: '4 + 7 = 12',
                    reasonTag: '再核对一步',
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
                  { type: 'bullet', stepNum: 1, text: '先找大数：{{highlight:大数是 7}}，凑成 10 还差 3，把 4 拆成 3 和 1' },
                  { type: 'bullet', stepNum: 2, text: '先凑整十：{{circle:7 + 3 = 10}}' }
                ],
                endAction: 'pause',
                pauseHint: '看清凑十步骤后点击继续',
                nextPreview: '算出 10 + 1',
                quiz: null
              },
              {
                segmentId: 'seg_q3_2',
                title: '算出最终结果',
                speech: '现在合起来算最后一步：10 加 1 等于多少？',
                chalkSteps: [
                  { type: 'question', text: '合起来 10 + 1 等于多少？', underline: false }
                ],
                endAction: 'quiz',
                quiz: {
                  question: '10 + 1 等于多少？',
                  options: ['11', '12'],
                  correctOption: '11'
                }
              }
            ],
            voiceIntro: '我们同样可以用凑十法来算，这道题里大数是 7，7 凑成 10 还差 3，把 4 拆成 3 和 1，那 10 加 1 等于多少呀？',
            initialQuiz: {
              question: '10 + 1 等于多少呀？',
              options: ['11', '12'],
              correctOption: '11'
            },
            fastSpeech: '这道题直接用凑十法：大数 7 凑成 10 差 3，把 4 拆成 3 和 1，先算 7 加 3 等于 10，再算 10 加 1 等于 11，所以正确答案是 11，原来写的 12 多算了 1。',
            fastSteps: [
              { type: 'compare', wrongLabel: '4 + 7 = 12', reasonTag: '多算了 1', rightLabel: '4 + 7 = 11', revealRight: true },
              { type: 'heading', text: '极速解题步骤' },
              { type: 'bullet', stepNum: 1, text: '确定方法：用{{squiggle:凑十法}}，大数 7 凑成 10 差 3，把 4 拆成 3 和 1' },
              { type: 'bullet', stepNum: 2, text: '先凑成十：7 + 3 = 10' },
              { type: 'bulletCheck', text: '再加剩数：{{box:10 + 1 = 11 ✓}}（原答案 12 多算了 1）' }
            ],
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
          questionType: '综合解答题 · 三角函数图像与性质',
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
            initialSegments: [
              {
                segmentId: 'seg_trig_1',
                title: '整体换元与波峰判定',
                speech: '第 1 问周期 T 等于 π 计算准确。第 3 问求区间值域，核心是整体换元令 θ 等于 2x 加三分之 π，由 x 范围推出 θ 落在三分之 π 到六分之五 π，区间包含波峰二分之 π，因此最大值为 1。核对推导后点继续。',
                chalkSteps: [
                  { type: 'heading', text: '整体换元与区间映射 [M1]' },
                  {
                    type: 'flowDiagram',
                    badge: '✎ 整体换元推导路径',
                    subBadge: '先定新角 θ 范围，再判是否含波峰 π/2',
                    nodes: [
                      { title: '自变量范围', expr: 'x ∈ [0, π/4]', arrowLabel: '×2 再 +π/3', style: 'box' },
                      { title: '整体代换角', expr: 'θ ∈ [π/3, 5π/6]', arrowLabel: '含波峰 π/2', style: 'circle' },
                      { title: '最值核对', expr: 'sinθ ∈ [?, 1]', style: 'cloud' }
                    ]
                  },
                  { type: 'bulletCheck', text: '第(1)问：由 ω = 2 得周期 {{check:T = 2π / 2 = π ✓}}' },
                  { type: 'bullet', stepNum: 1, text: '第(3)问换元：x ∈ [0, π/4] → {{box:θ = 2x + π/3 ∈ [π/3, 5π/6]}}' },
                  { type: 'bullet', stepNum: 2, text: '极值点 {{circle:θ = π/2}} 落在区间内，故最大值直接取 1' }
                ],
                endAction: 'pause',
                pauseHint: '核对新角范围后点继续',
                nextPreview: '核验区间最小值陷阱',
                quiz: null
              },
              {
                segmentId: 'seg_trig_2',
                title: '区间最小值陷阱核验',
                speech: '最后盯紧易错端点：θ 在三分之 π 到六分之五 π 之间，比较两个端点的正弦值，函数最小值应该选哪一个？',
                chalkSteps: [
                  { type: 'callout', badge: '⚠ 高频失分点', tone: 'rose', text: '求区间最小值必须比较两端点 sin(π/3) 与 sin(5π/6)，切忌只代左端点。' },
                  { type: 'question', text: 'θ ∈ [π/3, 5π/6] 时，f(x) 的最小值是多少？', underline: false }
                ],
                endAction: 'quiz',
                quiz: {
                  question: 'θ ∈ [π/3, 5π/6] 时，f(x) 的最小值是多少？',
                  options: ['1/2', '√3/2', '0'],
                  correctOption: '1/2'
                }
              }
            ],
            voiceIntro: '第 1 问最小正周期算对了。第 3 问用整体换元把 2x+π/3 记作 θ，θ 范围是 [π/3, 5π/6]，此时最小值是多少？',
            initialQuiz: {
              question: 'θ ∈ [π/3, 5π/6] 时，f(x) 的最小值是多少？',
              options: ['1/2', '√3/2', '0'],
              correctOption: '1/2'
            },
            fastSpeech: '直接看三问结论：第一问 ω 等于 2，最小正周期 T 等于 π；第二问令 2x 加 π 除以 3 落在负二分之 π 到二分之 π 之间，解出增区间；第三问新角 θ 范围含波峰二分之 π，最大值是 1，最小值 sin(5π/6) 等于二分之一，值域是二分之一到 1。',
            fastSteps: [
              { type: 'heading', text: '极速解题步骤' },
              { type: 'bulletCheck', text: '第(1)问：由 ω = 2，最小正周期 {{box:T = 2π / 2 = π ✓}}' },
              { type: 'bullet', stepNum: 1, text: '第(2)问：令 -π/2 + 2kπ ≤ 2x + π/3 ≤ π/2 + 2kπ，得 [-5π/12 + kπ, π/12 + kπ]' },
              { type: 'bulletCheck', text: '第(3)问：θ ∈ [π/3, 5π/6] 含 π/2，最大值 1，最小值 1/2，值域 {{box:[1/2, 1] ✓}}' }
            ],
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


  HD.STORAGE_HISTORY_KEY = STORAGE_HISTORY_KEY;
  HD.drawHandText = drawHandText;
  HD.mapPaperBoxToCameraViewport = mapPaperBoxToCameraViewport;
  HD.generateSampleArithmetic = generateSampleArithmetic;
  HD.generateSampleTrig = generateSampleTrig;
  HD.generateBeautifulSampleSheet = generateBeautifulSampleSheet;
})(window);
