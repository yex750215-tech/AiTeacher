/**
 * 中文作文示例生成器（《我的小狗》—— 按当前 DSE 年级输出对应评价标尺）
 */
(function (global) {
  'use strict';

  const Engine = global.EssayEngine = global.EssayEngine || {};

  function generateSampleChineseEssay(gradeOverride) {
    const { getActiveWritingContext, buildDseFullReviewExtras, _canvas } = Engine;
    const { drawHandwritingLine, drawCuteDogDoodle } = _canvas;
    const { grade, std } = getActiveWritingContext('chinese', gradeOverride);

    const tierScores = {
      primary: [86, 78, 76, 66, 82],
      junior: [82, 74, 72, 60, 76],
      s4: [76, 68, 66, 56, 70],
      s5: [72, 62, 60, 52, 64],
      s6: [68, 56, 54, 48, 58]
    }[std.tier] || [72, 62, 60, 52, 64];

    const zhReviewByTier = {
      primary: '这篇小作文童真可爱、语言自然，小黄狗的日常动作写得很有生活气息！按【' + grade + '】小学写话与习作标准：内容已写得很清楚，主要把“wèi/liǎng/dún”等拼音换成汉字，并订正“眼膀/眉巴/足我的腿”等错别字就非常棒啦！',
      junior: '这篇作文紧扣主题、童真自然，小狗的日常互动很有生活气息。按【' + grade + '】初中筑基标准：主要需消除“wèi/liǎng/dún”等拼音替代，并订正“眼膀/眉巴/足我的腿”等错别字。',
      s4: '作品情感真挚，但对照【' + grade + '】HKDSE 卷二起步标准，仍偏口语流水账且存在多处错别字。建议重点强化“借物抒情”段落过渡，把“追蝴蝶”一段扩写为具体场景画面。',
      s5: '立意温暖但深度尚停留在表层生活记录。依据【' + grade + '】DSE 卷二进阶要求：需补充环境烘托、心理转折与首尾点题照应，彻底消灭同音错别字与拼音漏写，以冲刺 Level 4+。',
      s6: '按【' + grade + '】DSE 卷二 5** 冲刺标尺严格评核：本文基础叙事完整，但立意深度、辞章锤炼及错别字规范（出现 7 处拼音与错字扣分点）与上品仍有明显距离；建议运用细腻白描与以小见大的情思升华重塑全文！'
    };

    const tierSugZh = {
      primary: {
        title: `对照 ${grade} 标准 · 消灭拼音与错别字`,
        detail: '小学阶段先把每个汉字写正确（如“喂狗粮”“蹲在地上”“吃得很快”），再用一两个简单的比喻把小狗的可爱神态写具体。'
      },
      junior: {
        title: `对照 ${grade} 标准 · 消除错别字与拼音`,
        detail: '初中中文筑基重在书写规范与描写生动，建议先改掉“wèi狗liǎng/dún”等拼音及“的/得”混淆，再用一两个可爱比喻描写小狗神态。'
      },
      s4: {
        title: `对照 ${grade} 标准 · 强化段落层次与抒情收束`,
        detail: 'DSE 中四开始考核内容(40%)与结构(20%)占比，结尾不要止步于“是我的好朋友”，可点出小狗陪伴带给自己的成长与温暖领悟。'
      },
      s5: {
        title: `对照 ${grade} 标准 · 提升意象对比与辞章表现力`,
        detail: '中五阶段看重立意提升与修辞节奏：建议用“阳光暖融融的小绒球”开篇奠定基调，中间用动态动词刻画忠诚守候，避免平铺直叙。'
      },
      s6: {
        title: `冲刺 DSE 卷二 5** 上品建议（${grade}）`,
        detail: '以 DSE 考评局 5** 标准审视：须实现零错字与语病零失分，同时通过伏笔照应、感官细节与以小见大的情感留白，将“陪伴成长”写得含蓄隽永。'
      }
    }[std.tier];

    const pw = 1000;
    const ph = 1280;
    const pCanvas = document.createElement('canvas');
    pCanvas.width = pw;
    pCanvas.height = ph;
    const pctx = pCanvas.getContext('2d');

    const paperGrad = pctx.createLinearGradient(0, 0, pw, ph);
    paperGrad.addColorStop(0, '#f4f2ec');
    paperGrad.addColorStop(0.4, '#faf8f3');
    paperGrad.addColorStop(1, '#e7e4dc');
    pctx.fillStyle = paperGrad;
    pctx.fillRect(0, 0, pw, ph);

    const shade = pctx.createLinearGradient(0, 0, 72, 0);
    shade.addColorStop(0, 'rgba(60, 56, 48, 0.2)');
    shade.addColorStop(1, 'rgba(60, 56, 48, 0)');
    pctx.fillStyle = shade;
    pctx.fillRect(0, 0, 72, ph);

    pctx.fillStyle = '#d1d5db';
    pctx.fillRect(pw - 10, 0, 10, ph);

    drawHandwritingLine(pctx, '日期：        月        日', 540, 54, '400 22px "KaiTi", serif', '#64748b');

    const lineYs = [132, 234, 336, 438, 540, 642, 744, 846, 948, 1050, 1152];
    pctx.strokeStyle = 'rgba(136, 144, 156, 0.42)';
    pctx.lineWidth = 1.6;
    lineYs.forEach(y => {
      pctx.beginPath();
      pctx.moveTo(46, y);
      pctx.lineTo(pw - 42, y);
      pctx.stroke();
    });

    const hwFont = '500 44px "KaiTi", "STKaiti", "Segoe Print", cursive';
    drawHandwritingLine(pctx, '我的小狗', 240, 96, '600 48px "KaiTi", "STKaiti", cursive');
    drawHandwritingLine(pctx, '我家有一只小狗，它是黄色的。', 120, 198, hwFont);
    drawHandwritingLine(pctx, '它的眼 膀 圆圆的，眉 巴短短的。小狗很', 72, 300, hwFont);
    drawHandwritingLine(pctx, '喜欢跑。每天放学回家，它都会过来 足 我的', 72, 402, hwFont);
    drawHandwritingLine(pctx, '腿。我给它 wèi 狗 liǎng ，它吃的很快。', 72, 504, hwFont);
    drawHandwritingLine(pctx, '有时候小狗会 捉 hú蝶，追不到就dún在地', 72, 606, hwFont);
    drawHandwritingLine(pctx, '上看。我喜欢和小狗一起玩。小狗是我的', 72, 708, hwFont);
    drawHandwritingLine(pctx, '好朋友。', 72, 810, hwFont);

    drawCuteDogDoodle(pctx, 835, 1030);
    drawHandwritingLine(pctx, '未来的你一定会感激现在努力拼搏的自己。', 310, 1214, '400 22px "KaiTi", serif', '#64748b');

    const cw = 1600;
    const ch = 1200;
    const cCanvas = document.createElement('canvas');
    cCanvas.width = cw;
    cCanvas.height = ch;
    const cctx = cCanvas.getContext('2d');

    const deskGrad = cctx.createLinearGradient(0, 0, cw, ch);
    deskGrad.addColorStop(0, '#c6bfb2');
    deskGrad.addColorStop(0.5, '#d7d1c4');
    deskGrad.addColorStop(1, '#aea697');
    cctx.fillStyle = deskGrad;
    cctx.fillRect(0, 0, cw, ch);

    cctx.fillStyle = '#191b22';
    cctx.fillRect(0, 0, 440, 820);

    cctx.save();
    cctx.translate(800, 485);
    cctx.rotate(0.025);
    cctx.shadowColor = 'rgba(0,0,0,0.36)';
    cctx.shadowBlur = 32;
    cctx.shadowOffsetX = 10;
    cctx.shadowOffsetY = 18;
    cctx.drawImage(pCanvas, -430, -490, 820, 960);
    cctx.restore();

    cctx.save();
    cctx.translate(230, 880);
    cctx.rotate(-0.34);
    cctx.fillStyle = '#1e293b';
    cctx.beginPath();
    cctx.roundRect(-14, -140, 22, 280, 10);
    cctx.fill();
    cctx.fillStyle = '#cbd5e1';
    cctx.fillRect(-14, -110, 22, 16);
    cctx.restore();

    const fullText =
      '我家有一只小狗，它是黄色的。它的眼膀圆圆的，眉巴短短的。小狗很喜欢跑。每天放学回家，它都会过来足我的腿。我给它wèi狗liǎng，它吃的很快。有时候小狗会捉hú蝶，追不到就dún在地上看。我喜欢和小狗一起玩。小狗是我的好朋友。';

    const polishedText =
      '我家有只暖融融的小黄狗，像一团晒透阳光的小绒球。它圆溜溜的眼睛总盛着亮闪闪的好奇，短短的尾巴晃得像不停颤动的小弹簧。每天我放学刚踏进门，它就箭似的冲过来，软乎乎的身子蹭着我的腿打转。喂它狗粮时，它埋着脑袋吃得狼吞虎咽。它总爱追着翩跹的蝴蝶跑，追不到就蹲在地上支着下巴望。它是我最贴心的小玩伴，我可太喜欢它了。';

    const zhTypos = [
      { id: 't1', wrong: '膀', fix: '子', reason: '此处应为“眼睛”或“鼻子”等部位描写，字形书写有误', box: { x: 0.215, y: 0.21, w: 0.05, h: 0.045 } },
      { id: 't2', wrong: '眉', fix: '嘴', reason: '联系下文应写“尾巴/嘴巴短短的”，注意偏旁区分', box: { x: 0.435, y: 0.21, w: 0.05, h: 0.045 } },
      { id: 't3', wrong: '足', fix: '舔', reason: '表达小狗亲昵动作应用“舔”或“蹭”', box: { x: 0.785, y: 0.292, w: 0.048, h: 0.044 } },
      { id: 't4', wrong: 'wèi', fix: '喂', reason: '拼音代替汉字，建议规范写作“喂”', box: { x: 0.245, y: 0.372, w: 0.08, h: 0.044 } },
      { id: 't5', wrong: 'liǎng', fix: '粮[liáng]', reason: '“狗粮”的“粮”是二声 liáng，记得加上米字旁', box: { x: 0.395, y: 0.372, w: 0.11, h: 0.045 } },
      { id: 't6', wrong: '的', fix: '得', reason: '动词“吃”后面接状态补语“很快”，要用双人旁“得”', box: { x: 0.625, y: 0.372, w: 0.046, h: 0.044 } },
      { id: 't7', wrong: '捉', fix: '捉', reason: '手写体不够清晰，提手旁要写规范（后文蝴蝶可用“扑蝴蝶”）', box: { x: 0.355, y: 0.452, w: 0.048, h: 0.044 } }
    ];

    const zhSentences = [
      {
        id: 1,
        type: 'improve',
        original: '我家有一只小狗，它是黄色的。',
        badgePos: { x: 0.115, y: 0.12 },
        underlines: [
          { x: 0.118, y: 0.174, w: 0.61, color: '#f59e0b', style: 'solid' }
        ],
        lineRects: [
          { x: 0.115, y: 0.132, w: 0.62, h: 0.045 }
        ],
        tag: '丰富开头 · 运用比喻',
        suggestion: '开头直接交代颜色略显平淡，可以加入毛发触感与比喻修辞，让读者一开篇就被小黄狗可爱的样子吸引。',
        polished: '我家有只暖融融的小黄狗，像一团晒透阳光的小绒球。'
      },
      {
        id: 2,
        type: 'improve',
        original: '小狗很喜欢跑。每天放学回家，它都会过来舔我的腿。',
        badgePos: { x: 0.68, y: 0.20 },
        underlines: [
          { x: 0.695, y: 0.255, w: 0.22, color: '#f59e0b', style: 'solid' },
          { x: 0.07, y: 0.335, w: 0.84, color: '#f59e0b', style: 'solid' },
          { x: 0.07, y: 0.415, w: 0.07, color: '#f59e0b', style: 'solid' }
        ],
        lineRects: [
          { x: 0.69, y: 0.212, w: 0.23, h: 0.044 },
          { x: 0.068, y: 0.292, w: 0.85, h: 0.044 },
          { x: 0.068, y: 0.372, w: 0.08, h: 0.044 }
        ],
        tag: '优化词语、增加细节描写',
        suggestion: '修正语句语病，补充动作细节，用比喻强化小狗的活泼状态，丰富互动画面。',
        polished: '每天我放学刚踏进门，它就箭似的冲过来，软乎乎的身子蹭着我的腿打转。'
      },
      {
        id: 3,
        type: 'good',
        original: '我喜欢和小狗一起玩。小狗是我的好朋友。',
        badgePos: { x: 0.195, y: 0.515 },
        underlines: [
          { x: 0.20, y: 0.576, w: 0.72, color: '#22d3ee', style: 'wavy' },
          { x: 0.07, y: 0.654, w: 0.20, color: '#22d3ee', style: 'wavy' }
        ],
        lineRects: [
          { x: 0.195, y: 0.534, w: 0.72, h: 0.044 },
          { x: 0.068, y: 0.614, w: 0.21, h: 0.044 }
        ],
        tag: '好词好句 · 真情收尾',
        suggestion: '结尾直抒胸臆，表达了对小狗的喜爱与深厚感情。如果把“好朋友”换成“最贴心的小玩伴”，情感会更细腻温暖！',
        polished: '它是我最贴心的小玩伴，我可太喜欢它了。'
      }
    ];

    const zhRadar = std.radarDims.map((name, idx) => ({
      name,
      grade: tierScores[idx] >= 80 ? 'B' : 'C',
      score: tierScores[idx],
      warn: tierScores[idx] < 62
    }));

    const zhExtras = buildDseFullReviewExtras({
      subject: 'chinese',
      tier: std.tier,
      grade,
      typos: zhTypos,
      sentences: zhSentences,
      radar: zhRadar
    });

    return {
      sampleId: 'sample_zh_puppy',
      subject: 'chinese',
      title: '我的小狗',
      gradeLabel: grade,
      dseStandard: std,
      wordCount: 120,
      cameraDataUrl: cCanvas.toDataURL('image/jpeg', 0.9),
      pageDataUrl: pCanvas.toDataURL('image/jpeg', 0.92),
      quadPoints: '26,2 73,2 67,70 32,68',
      fullText,
      radar: zhRadar,
      typos: zhTypos,
      sentences: zhSentences,
      overallReview: zhReviewByTier[std.tier] || zhReviewByTier.s6,
      levelBadge: zhExtras.levelBadge,
      stageModules: zhExtras.stageModules,
      highlights: [
        {
          title: '情感真挚自然',
          detail: '“它过来舔我的腿”、“我给它喂狗粮，它吃得很快”、“我喜欢和小狗一起玩”、“小狗是我的好朋友”这些句子都直接表达了你和小狗之间的亲密互动和深厚感情，没有丝毫矫揉造作，非常打动人心。'
        },
        {
          title: '观察富于童趣',
          detail: '对小狗追逐蝴蝶的描写“有时候小狗会扑蝴蝶，追不到就蹲在地上看”非常形象，捕捉到了它天真烂漫、略带笨拙的动作，充满了童趣。'
        }
      ],
      suggestions: [
        tierSugZh,
        {
          title: '丰富词汇，增强表现力',
          detail: '文章中有些词语可以替换成更生动、更具画面感的词汇。例如，“过来舔我的腿”可以改为“箭似的冲过来蹭着我的腿打转”，“吃得很快”可以改为“狼吞虎咽”，更能体现小狗亲昵与对食物的热情。'
        }
      ],
      polishResult: {
        title: '我的小狗',
        polishedText,
        highlights: [
          {
            id: 1,
            title: '润色点1：突出动物外形特征',
            snippet: polishedText,
            reason: '将原文直白的外形描述，改为带有温度感的比喻，把小黄狗比作晒透阳光的小绒球，眼睛比作盛着好奇的容器，尾巴比作颤动的小弹簧，生动突出了小狗软萌活泼的外形特点'
          }
        ]
      }
    };
  }

  Engine.generateSampleChineseEssay = generateSampleChineseEssay;
})(window);
