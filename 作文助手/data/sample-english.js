/**
 * 英文作文示例生成器（《My Little Puppy》—— 按当前 DSE 年级输出对应评价标尺）
 */
(function (global) {
  'use strict';

  const Engine = global.EssayEngine = global.EssayEngine || {};

  function generateSampleEnglishEssay(gradeOverride) {
    const { getActiveWritingContext, buildDseFullReviewExtras, _canvas } = Engine;
    const { drawHandwritingLine } = _canvas;
    const { grade, std } = getActiveWritingContext('english', gradeOverride);

    const tierScores = {
      primary: [86, 76, 68, 80, 78],
      junior: [82, 70, 62, 74, 72],
      s4: [76, 68, 56, 68, 64],
      s5: [72, 64, 52, 62, 58],
      s6: [68, 58, 48, 56, 52]
    }[std.tier] || [72, 64, 52, 62, 58];

    const enReviewByTier = {
      primary: `依据【${grade}】小学英语写作标准：你用 6 句话把小狗 Coco 的样子和日常写得很清楚！重点先把 I have / he has / he runs 主谓一致练熟，记住没有 fastly 这个词，表示“非常喜欢”要说 like ... very much。`,
      junior: `依据【${grade}】英语写作筑基标准：整体叙事可爱清晰，重点需先巩固主谓一致（I have / he has / he runs），并避免中式直译“I very like”与错拼 fastly。`,
      s4: `按【${grade}】HKDSE Paper 2 起步标准评核：要点基本完整，但 Language 维度的三单与时态误用（has/have/run）直接拉低档位，建议补入清晰分段与连接词。`,
      s5: `依据【${grade}】HKDSE Paper 2 进阶要求：目前仅用简单并列句叙述且缺乏从句/非谓语结构，L 与 O 维度均需升格，并留意语域自然度（用 adore 替换 very like）。`,
      s6: `按【${grade}】HKDSE Paper 2 5** 冲刺严苛标尺评核（C/L/O 7分制）：本文 4 处基础语法错误（I has, he have, fastly, very like）与全篇简单句式会使 Language 落入 2–3 分段；冲刺 5** 需改写为复合从句、精准高级动词（dash/sparkle）与感官细节！`
    };

    const pw = 1000;
    const ph = 1280;
    const pCanvas = document.createElement('canvas');
    pCanvas.width = pw;
    pCanvas.height = ph;
    const pctx = pCanvas.getContext('2d');

    const grad = pctx.createLinearGradient(0, 0, pw, ph);
    grad.addColorStop(0, '#f4f6fb');
    grad.addColorStop(1, '#e8ecf4');
    pctx.fillStyle = grad;
    pctx.fillRect(0, 0, pw, ph);

    const lineYs = [150, 250, 350, 450, 550, 650, 750, 850, 950];
    pctx.strokeStyle = 'rgba(100, 116, 139, 0.36)';
    pctx.lineWidth = 1.6;
    lineYs.forEach(y => {
      pctx.beginPath();
      pctx.moveTo(64, y);
      pctx.lineTo(pw - 50, y);
      pctx.stroke();
    });

    const hwFont = 'italic 500 36px "Segoe Print", "Comic Sans MS", cursive';
    drawHandwritingLine(pctx, 'My Little Puppy', 310, 110, '600 44px "Segoe Print", cursive', '#1e293b');
    drawHandwritingLine(pctx, 'I has a yellow puppy. His name is', 80, 214, hwFont);
    drawHandwritingLine(pctx, 'Coco. His eyes are big and he have', 80, 314, hwFont);
    drawHandwritingLine(pctx, 'a short tail. Every day after school,', 80, 414, hwFont);
    drawHandwritingLine(pctx, 'he run to me fastly and play with', 80, 514, hwFont);
    drawHandwritingLine(pctx, 'butterflies. I very like my puppy.', 80, 614, hwFont);
    drawHandwritingLine(pctx, 'He is my best friend forever.', 80, 714, hwFont);

    const cw = 1600;
    const ch = 1200;
    const cCanvas = document.createElement('canvas');
    cCanvas.width = cw;
    cCanvas.height = ch;
    const cctx = cCanvas.getContext('2d');
    cctx.fillStyle = '#c9c4b8';
    cctx.fillRect(0, 0, cw, ch);
    cctx.fillStyle = '#181a20';
    cctx.fillRect(0, 0, 420, 820);
    cctx.save();
    cctx.shadowColor = 'rgba(0,0,0,0.34)';
    cctx.shadowBlur = 30;
    cctx.drawImage(pCanvas, 390, 50, 820, 1020);
    cctx.restore();

    const fullText =
      'I has a yellow puppy. His name is Coco. His eyes are big and he have a short tail. Every day after school, he run to me fastly and play with butterflies. I very like my puppy. He is my best friend forever.';

    const polishedText =
      'I have a lovely golden puppy named Coco. His bright eyes sparkle with curiosity, and his fluffy tail wags happily whenever he sees me. Every afternoon after school, he dashes up to greet me joyfully and chases colorful butterflies across the grass. I adore spending time with Coco, because he is truly my sweetest little companion.';

    const enTypos = [
      { id: 'et1', wrong: 'has', fix: 'have', reason: '第一人称 I 作主语，一般现在时用 have 不用 has', box: { x: 0.11, y: 0.145, w: 0.085, h: 0.044 } },
      { id: 'et2', wrong: 'have', fix: 'has', reason: '第三人称单数 he 作主语，谓语动词需用 has', box: { x: 0.65, y: 0.222, w: 0.095, h: 0.044 } },
      { id: 'et3', wrong: 'fastly', fix: 'fast', reason: 'fast 本身即可作副词，英语中无 fastly 一词', box: { x: 0.35, y: 0.378, w: 0.12, h: 0.044 } },
      { id: 'et4', wrong: 'very like', fix: 'like...very much', reason: '中式语序误用：very much 需放在句末修饰 like', box: { x: 0.33, y: 0.456, w: 0.17, h: 0.044 } }
    ];

    const enSentences = [
      {
        id: 1,
        type: 'improve',
        original: 'I has a yellow puppy. His eyes are big and he have a short tail.',
        badgePos: { x: 0.06, y: 0.12 },
        underlines: [
          { x: 0.08, y: 0.194, w: 0.80, color: '#f59e0b', style: 'solid' },
          { x: 0.08, y: 0.272, w: 0.78, color: '#f59e0b', style: 'solid' }
        ],
        lineRects: [
          { x: 0.075, y: 0.145, w: 0.82, h: 0.045 },
          { x: 0.075, y: 0.222, w: 0.80, h: 0.045 }
        ],
        tag: '主谓一致纠错 · 句型合并升级',
        suggestion: '注意主语 I 搭配 have，第三人称单数 he 搭配 has；同时可以用 with / sparkle 合并句子，描写眼睛与尾巴更生动。',
        polished: 'I have a lovely golden puppy named Coco, whose bright eyes sparkle with curiosity.'
      },
      {
        id: 2,
        type: 'improve',
        original: 'Every day after school, he run to me fastly and play with butterflies.',
        badgePos: { x: 0.06, y: 0.28 },
        underlines: [
          { x: 0.08, y: 0.35, w: 0.80, color: '#f59e0b', style: 'solid' },
          { x: 0.08, y: 0.428, w: 0.80, color: '#f59e0b', style: 'solid' }
        ],
        lineRects: [
          { x: 0.075, y: 0.30, w: 0.82, h: 0.045 },
          { x: 0.075, y: 0.378, w: 0.82, h: 0.045 }
        ],
        tag: '修正副词 · 动作动词升级',
        suggestion: '第三人称单数动词要加 s/es（dashes, chases），并删去错误词 fastly，换成 dashes up to greet me joyfully 更地道！',
        polished: 'Every afternoon after school, he dashes up to greet me joyfully and chases colorful butterflies.'
      },
      {
        id: 3,
        type: 'good',
        original: 'He is my best friend forever.',
        badgePos: { x: 0.06, y: 0.51 },
        underlines: [
          { x: 0.08, y: 0.584, w: 0.68, color: '#22d3ee', style: 'wavy' }
        ],
        lineRects: [
          { x: 0.075, y: 0.535, w: 0.70, h: 0.045 }
        ],
        tag: '主题清晰 · 地道表达润色',
        suggestion: '结尾真挚温馨！可以把前面 “I very like my puppy” 的中式语序改成 “I adore spending time with Coco”，读起来像母语小作者！',
        polished: 'I adore spending time with Coco, because he is truly my sweetest little companion.'
      }
    ];

    const enRadar = std.radarDims.map((name, idx) => ({
      name,
      grade: tierScores[idx] >= 80 ? 'B' : 'C',
      score: tierScores[idx],
      warn: tierScores[idx] < 60
    }));

    const enExtras = buildDseFullReviewExtras({
      subject: 'english',
      tier: std.tier,
      grade,
      typos: enTypos,
      sentences: enSentences,
      radar: enRadar
    });

    return {
      sampleId: 'sample_en_puppy',
      subject: 'english',
      title: 'My Little Puppy',
      gradeLabel: grade,
      dseStandard: std,
      wordCount: 44,
      cameraDataUrl: cCanvas.toDataURL('image/jpeg', 0.9),
      pageDataUrl: pCanvas.toDataURL('image/jpeg', 0.92),
      quadPoints: '25,4 74,4 74,89 25,89',
      fullText,
      radar: enRadar,
      typos: enTypos,
      sentences: enSentences,
      overallReview: enReviewByTier[std.tier] || enReviewByTier.s6,
      levelBadge: enExtras.levelBadge,
      stageModules: enExtras.stageModules,
      highlights: [
        {
          title: '结构清晰、要点完整',
          detail: '从外形特征（yellow puppy, big eyes, short tail）自然过渡到放学互动（run to me, play with butterflies）与情感升华（best friend），叙事顺序很清楚。'
        }
      ],
      suggestions: [
        {
          title: `对照 ${grade} 标准 · 句法纠偏与升级`,
          detail: std.criteriaBullets[0] || '第三人称单数作主语时，动词记得变成 has / runs / plays；表示“非常喜欢”用 like ... very much 或 adore，不能写成 very like。'
        },
        {
          title: '用升级动词替代高频基础词',
          detail: '用 sparkle（闪烁）、dash（飞奔）、joyfully（欢快地）以及定语从句（whose bright eyes...）替代简单句，冲刺 DSE 高阶 Language 分段！'
        }
      ],
      polishResult: {
        title: 'My Little Puppy',
        polishedText,
        highlights: [
          {
            id: 1,
            title: '润色点1：修正三单与中式英语，升级动作与神态描写',
            snippet: polishedText,
            reason: '全面修正了 I has / he have / fastly / very like 等高频语法扣分点，并换用 sparkle with curiosity、dashes up to greet me joyfully 等地道英语短语，画面感与语言流畅度显著提升。'
          }
        ]
      }
    };
  }

  Engine.generateSampleEnglishEssay = generateSampleEnglishEssay;
})(window);
