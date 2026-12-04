/**
 * 威学100 查词模块 — 拍照查词/拍照翻译高保真示例样张生成器 (前端/查词/数据/拍照示例样张.js)
 * 在 Canvas 上实时绘制逼真样张并精确测量每个单词与段落的归一化坐标 (0~1)，
 * 确保样张的取词框（图3/图5/图7）与整页覆盖译文（图6）像素级严丝合缝！
 */
(function (global) {
  'use strict';

  const cache = new Map();

  function round4(v) {
    return Number(Math.max(0, Math.min(1, v)).toFixed(4));
  }

  /**
   * 样张 1：手写英语单词本（复刻图3 / 图5 笔记本横格手写 apple / banana / orange）
   */
  function buildNotebookSample() {
    const W = 1600;
    const H = 1080;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    // 暗色书桌背景 + 微微倾斜的逼真笔记本纸页
    ctx.fillStyle = '#0d0f13';
    ctx.fillRect(0, 0, W, H);

    // 左侧翻开的纸页阴影
    const leftGrad = ctx.createLinearGradient(70, 0, 520, 0);
    leftGrad.addColorStop(0, '#c8c4b8');
    leftGrad.addColorStop(0.84, '#d9d6ca');
    leftGrad.addColorStop(1, '#a7a295');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(72, 22, 448, H - 44);

    // 右侧主写字页
    const rightGrad = ctx.createLinearGradient(520, 0, W - 70, 0);
    rightGrad.addColorStop(0, '#c8c5b6');
    rightGrad.addColorStop(0.06, '#ece9dc');
    rightGrad.addColorStop(0.65, '#f4f1e4');
    rightGrad.addColorStop(1, '#e1ddd0');
    ctx.fillStyle = rightGrad;
    ctx.fillRect(520, 22, W - 592, H - 44);

    // 书脊折痕
    const spineGrad = ctx.createLinearGradient(504, 0, 542, 0);
    spineGrad.addColorStop(0, 'rgba(0,0,0,0)');
    spineGrad.addColorStop(0.45, 'rgba(30,28,22,0.38)');
    spineGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spineGrad;
    ctx.fillRect(504, 22, 38, H - 44);

    // 绘制标准英文四线三格（左右两页）
    const drawEnglishLines = (x0, x1) => {
      for (let row = 0; row < 10; row++) {
        const baseY = 96 + row * 94;
        for (let ln = 0; ln < 4; ln++) {
          const y = baseY + ln * 18;
          ctx.beginPath();
          ctx.strokeStyle = ln === 2 ? 'rgba(65, 74, 88, 0.42)' : 'rgba(92, 100, 112, 0.28)';
          ctx.lineWidth = ln === 2 ? 1.5 : 1.1;
          ctx.setLineDash(ln === 1 || ln === 2 ? [3, 3] : []);
          ctx.moveTo(x0, y);
          ctx.lineTo(x1, y);
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);
    };
    drawEnglishLines(112, 488);
    drawEnglishLines(574, W - 110);

    // 右下角可爱简约小图标装饰（致敬笔记本风格）
    ctx.save();
    ctx.strokeStyle = 'rgba(55, 62, 74, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(W - 180, H - 68, 44, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(55, 62, 74, 0.75)';
    ctx.beginPath();
    ctx.arc(W - 196, H - 72, 6, 0, Math.PI * 2);
    ctx.arc(W - 164, H - 72, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 手写体单词列表
    const entries = [
      { word: 'apple', zh: '苹果', yRow: 3, x: 760 },
      { word: 'banana', zh: '香蕉', yRow: 5, x: 730 },
      { word: 'orange', zh: '橙子', yRow: 7, x: 750 }
    ];

    const words = [];
    const blocks = [];

    ctx.fillStyle = '#24272d';
    ctx.textBaseline = 'alphabetic';

    entries.forEach((item, idx) => {
      ctx.font = 'italic 400 72px "Segoe Script", "Bradley Hand", "Comic Sans MS", Georgia, cursive';
      const baselineY = 96 + item.yRow * 94 + 38;
      ctx.fillText(item.word, item.x, baselineY);
      const metrics = ctx.measureText(item.word);
      const padX = 16;
      const boxX = item.x - padX;
      const boxY = baselineY - 62;
      const boxW = metrics.width + padX * 2;
      const boxH = 88;

      const normBox = {
        x: round4(boxX / W),
        y: round4(boxY / H),
        w: round4(boxW / W),
        h: round4(boxH / H)
      };

      const briefInfo = global.DictLocalDB ? global.DictLocalDB.getLocalBrief(item.word) : null;
      words.push({
        text: item.word,
        cleanWord: item.word,
        box: normBox,
        uk: briefInfo ? briefInfo.ukPhonetic : '',
        us: briefInfo ? briefInfo.usPhonetic : '',
        brief: briefInfo ? briefInfo.brief : ''
      });

      blocks.push({
        id: idx + 1,
        original: item.word,
        translated: item.zh,
        box: normBox,
        isTitle: false
      });
    });

    const dataUrl = c.toDataURL('image/jpeg', 0.92);
    return {
      id: 'sample_notebook',
      title: '手写单词本',
      subtitle: 'apple · banana · orange',
      dataUrl,
      sourceLang: 'en',
      targetLang: 'zh',
      defaultMode: 'word',
      blocks,
      words,
      fullOriginal: entries.map((e) => e.word).join('\n'),
      fullTranslated: entries.map((e) => `${e.word}：${e.zh}`).join('\n')
    };
  }

  /**
   * 通用印刷英语短文样张绘制器（测量精确逐词框 + 段落覆盖译文框）
   */
  function buildArticleSample({ id, title, subtitle, pageHeader, paragraphs }) {
    const W = 1600;
    const H = 1080;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    // 纸张/屏幕柔和浅灰白质感底纹
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#e3e7ec');
    bgGrad.addColorStop(0.5, '#eef1f5');
    bgGrad.addColorStop(1, '#dce1e8');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 细腻纸页卡片感
    ctx.fillStyle = '#f6f7f9';
    ctx.fillRect(58, 36, W - 116, H - 72);

    // 顶部页眉小标注
    ctx.fillStyle = '#8b95a5';
    ctx.font = '500 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(pageHeader, 120, 84);

    const words = [];
    const blocks = [];
    const leftX = 120;
    const maxLineW = W - 240;
    let cursorY = 128;

    paragraphs.forEach((para, pIdx) => {
      const isTitle = Boolean(para.isTitle);
      const fontSize = isTitle ? 42 : 25;
      const lineHeight = isTitle ? 56 : 38;
      ctx.font = isTitle
        ? `700 ${fontSize}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`
        : `400 ${fontSize}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
      ctx.fillStyle = isTitle ? '#181c24' : '#262b35';
      ctx.textBaseline = 'top';

      const tokens = para.en.split(' ');
      const lines = [];
      let curTokens = [];
      let curLine = '';

      tokens.forEach((tok) => {
        const testLine = curLine ? `${curLine} ${tok}` : tok;
        if (curLine && ctx.measureText(testLine).width > maxLineW) {
          lines.push(curTokens);
          curTokens = [tok];
          curLine = tok;
        } else {
          curTokens.push(tok);
          curLine = testLine;
        }
      });
      if (curTokens.length) lines.push(curTokens);

      const blockStartY = cursorY;
      let blockMaxX = leftX;

      lines.forEach((lineTokens) => {
        let curX = leftX;
        const spaceW = ctx.measureText(' ').width;
        lineTokens.forEach((tok, tIdx) => {
          ctx.fillText(tok, curX, cursorY);
          const tokW = ctx.measureText(tok).width;

          const clean = tok.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
          if (clean) {
            const briefInfo = global.DictLocalDB ? global.DictLocalDB.getLocalBrief(clean) : null;
            words.push({
              text: tok,
              cleanWord: clean,
              box: {
                x: round4((curX - 3) / W),
                y: round4((cursorY - 2) / H),
                w: round4((tokW + 6) / W),
                h: round4((fontSize + 7) / H)
              },
              uk: briefInfo ? briefInfo.ukPhonetic : '',
              us: briefInfo ? briefInfo.usPhonetic : '',
              brief: briefInfo ? briefInfo.brief : ''
            });
          }

          curX += tokW + (tIdx < lineTokens.length - 1 ? spaceW : 0);
          if (curX > blockMaxX) blockMaxX = curX;
        });
        cursorY += lineHeight;
      });

      const blockHeight = Math.max(lineHeight, cursorY - blockStartY);
      blocks.push({
        id: pIdx + 1,
        original: para.en,
        translated: para.zh,
        isTitle,
        box: {
          x: round4((leftX - 8) / W),
          y: round4((blockStartY - 4) / H),
          w: round4((Math.min(maxLineW + 16, blockMaxX - leftX + 24)) / W),
          h: round4((blockHeight + 4) / H)
        }
      });

      cursorY += isTitle ? 22 : 22;
    });

    const dataUrl = c.toDataURL('image/jpeg', 0.92);
    return {
      id,
      title,
      subtitle,
      dataUrl,
      sourceLang: 'en',
      targetLang: 'zh',
      defaultMode: 'translate',
      blocks,
      words,
      fullOriginal: paragraphs.map((p) => p.en).join('\n\n'),
      fullTranslated: paragraphs.map((p) => p.zh).join('\n\n')
    };
  }

  function getSample(sampleId) {
    if (cache.has(sampleId)) return cache.get(sampleId);
    let built = null;
    if (sampleId === 'sample_notebook') {
      built = buildNotebookSample();
    } else if (sampleId === 'sample_article_2') {
      built = buildArticleSample({
        id: 'sample_article_2',
        title: '英文阅读 · 第2页',
        subtitle: 'The Power of Deep Focus',
        pageHeader: 'Reading Practice · Page 2',
        paragraphs: [
          {
            isTitle: true,
            en: 'The Power of Deep Focus',
            zh: '深度专注的力量'
          },
          {
            en: 'In our digital world, constant notifications and screen alerts easily interrupt our attention. When our brain jumps from one task to another, both memory and creativity become weaker.',
            zh: '在数字世界里，源源不断的消息通知和屏幕提醒很容易打断我们的注意力。当大脑在不同任务之间频繁跳转时，记忆力和创造力都会随之减弱。'
          },
          {
            en: 'Good digital habits protect our ability to think clearly. Keeping your phone away for thirty quiet minutes lets you focus on a single task and truly understand complex knowledge.',
            zh: '良好的数字习惯能够保护我们清晰思考的能力。把手机放远三十分钟，能让你专注于单一任务，真正理解复杂的知识。'
          },
          {
            en: 'Building deep focus starts with small, simple steps. Each calm reading session trains your mind to stay balanced, patient, and curious, bringing stronger rewards in every stage of study.',
            zh: '培养深度专注始于微小而简单的行动。每一次安静的阅读都在训练你的思维保持平衡、耐心与好奇，在学习的每个阶段带来更丰厚的回报。'
          }
        ]
      });
    } else {
      built = buildArticleSample({
        id: 'sample_article_1',
        title: '英文文章 · 第1页',
        subtitle: 'The Beauty of Slow Living',
        pageHeader: 'English Reading · Page 1',
        paragraphs: [
          {
            isTitle: true,
            en: 'The Beauty of Slow Living',
            zh: '慢生活的美好'
          },
          {
            en: 'In a world that keeps rushing forward, many people are trapped in a fast-paced rhythm. We chase deadlines, scroll through short videos nonstop, and constantly compare ourselves with others. It seems that being busy equals being successful. Yet more and more of us feel tired, empty, and anxious. Therefore, slow living has become a gentle choice for modern people.',
            zh: '在一个不断向前奔跑的世界里，许多人被困在快节奏的生活中。我们追逐着截止日期，不停地刷着短视频，不断与他人比较自己。似乎忙碌就等于成功。然而，越来越多的人内心感到疲惫、空虚和焦虑。正因如此，慢生活才成为现代人一种温和的选择。'
          },
          {
            en: 'Slow living does not mean being lazy or giving up goals, but reclaiming our time and attention. Instead of doing ten things carelessly at the same time, we can focus on one thing and enjoy the process. We can taste our food carefully instead of eating quickly while working; we can walk outside to feel the breeze and sunlight rather than staring at screens all day. We can also talk sincerely with family and friends without rushing to end the conversation.',
            zh: '慢生活并不意味着懒惰或放弃目标，而是重新掌控我们的时间和注意力。与其同时做十件事而草率行事，不如专注于一件事，并享受其中的过程。我们可以仔细品味食物，而不是在工作时匆忙进食；可以出门散步，感受微风与阳光，而不是整天盯着屏幕。我们也可以真诚地与家人朋友交谈，不必急于结束对话。'
          },
          {
            en: 'This lifestyle teaches us to notice small joys around us: fresh tea in the morning, the soft glow of sunset, the quiet growth of plants on the windowsill. These ordinary moments are easily overlooked, yet they warm our hearts. When we slow down, our minds get space to rest. We can think clearly about what we truly want, instead of following the crowd blindly.',
            zh: '这种生活方式教会我们留意身边的小幸福：清晨新鲜茶香、夕阳的柔和光芒、窗台旁植物静静生长的景象。这些简单时刻容易被忽视，却能温暖我们的心。当我们放慢脚步，内心便有了休息的空间。我们可以清晰地思考自己真正想要什么，而不是盲目地跟从他人。'
          },
          {
            en: 'Of course, it is not easy to keep a slow life all the time. Work and responsibilities still exist. But we do not need huge changes. Even a few quiet minutes each day can make a difference. Life is not a race to finish as fast as possible. The most valuable part lies in the journey itself.',
            zh: '当然，要一直过上慢节奏的生活并不容易。工作和责任依然存在。但我们并不需要做出巨大的改变，每天只需多出几分钟的安静时光，就能带来不同。生活不是一场尽快完成的竞赛，最珍贵的部分恰恰在于旅程本身。'
          }
        ]
      });
    }
    cache.set(sampleId, built);
    return built;
  }

  function getSampleList() {
    return [
      { id: 'sample_notebook', title: '手写单词本', desc: 'apple · banana · orange' },
      { id: 'sample_article_1', title: '英文文章 · 第1页', desc: 'The Beauty of Slow Living' },
      { id: 'sample_article_2', title: '英文阅读 · 第2页', desc: 'The Power of Deep Focus' }
    ];
  }

  global.DictPhotoSamples = {
    getSample,
    getSampleList
  };
})(window);
