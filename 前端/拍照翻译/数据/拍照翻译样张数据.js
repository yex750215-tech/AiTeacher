/**
 * 威学100 拍照翻译模块 — 高保真示范样张与多维度AI识图数据 (前端/拍照翻译/数据/拍照翻译样张数据.js)
 * 在 Canvas 上实时绘制逼真样张并精确测量逐词框与段落框（0~1 归一化坐标），
 * 内置 4 套样张（慢生活英文长文、专注力英文阅读、学习效率统计图表、中文短文），
 * 完整支持拍照翻译、上下对照、段落对照、文字提取、拍照取词、快速取词与 5 大 AI 识图维度。
 */
(function (global) {
  'use strict';

  const cache = new Map();

  function round4(v) {
    return Number(Math.max(0, Math.min(1, v)).toFixed(4));
  }

  /**
   * 绘制英文排版文章样张并测量精确词框与段落框
   */
  function buildEnglishArticleSample(cfg) {
    const W = 1600;
    const H = 1120;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    // 柔和纸张质感渐变背景（贴近实拍教材/打印稿光感）
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#dde3ea');
    bgGrad.addColorStop(0.5, '#eef1f5');
    bgGrad.addColorStop(1, '#d6dce4');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 居中纸页
    ctx.fillStyle = '#f5f7fa';
    ctx.fillRect(54, 34, W - 108, H - 68);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(54, 34, W - 108, H - 68);

    // 页眉标注
    ctx.fillStyle = '#8b96a8';
    ctx.font = '500 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(cfg.pageHeader || 'English Reading', 112, 82);

    const words = [];
    const blocks = [];
    const linesOut = [];
    const leftX = 112;
    const maxLineW = W - 224;
    let cursorY = 122;

    cfg.paragraphs.forEach((para, pIdx) => {
      const isTitle = Boolean(para.isTitle);
      const fontSize = isTitle ? 44 : 26;
      const lineHeight = isTitle ? 60 : 40;
      ctx.font = isTitle
        ? `700 ${fontSize}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`
        : `400 ${fontSize}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
      ctx.fillStyle = isTitle ? '#181d26' : '#252b36';
      ctx.textBaseline = 'top';

      const tokens = para.en.split(/\s+/).filter(Boolean);
      const wrappedLines = [];
      let curTokens = [];
      let curLine = '';

      tokens.forEach((tok) => {
        const testLine = curLine ? `${curLine} ${tok}` : tok;
        if (curLine && ctx.measureText(testLine).width > maxLineW) {
          wrappedLines.push(curTokens);
          curTokens = [tok];
          curLine = tok;
        } else {
          curTokens.push(tok);
          curLine = testLine;
        }
      });
      if (curTokens.length) wrappedLines.push(curTokens);

      const blockStartY = cursorY;
      let blockMaxX = leftX;

      wrappedLines.forEach((lineTokens) => {
        const lineIdx = linesOut.length;
        let curX = leftX;
        const spaceW = ctx.measureText(' ').width;
        const lineStartX = curX;

        lineTokens.forEach((tok, tIdx) => {
          ctx.fillText(tok, curX, cursorY);
          const tokW = ctx.measureText(tok).width;
          const clean = tok.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
          if (clean) {
            const briefInfo = global.DictLocalDB ? global.DictLocalDB.getLocalBrief(clean) : null;
            words.push({
              text: tok,
              cleanWord: clean,
              lineIndex: lineIdx,
              blockId: pIdx + 1,
              box: {
                x: round4((curX - 3) / W),
                y: round4((cursorY - 2) / H),
                w: round4((tokW + 6) / W),
                h: round4((fontSize + 7) / H)
              },
              uk: briefInfo ? briefInfo.ukPhonetic : '',
              us: briefInfo ? briefInfo.usPhonetic : '',
              brief: briefInfo ? briefInfo.brief : '',
              definitions: briefInfo ? briefInfo.definitions : null
            });
          }
          curX += tokW + (tIdx < lineTokens.length - 1 ? spaceW : 0);
          if (curX > blockMaxX) blockMaxX = curX;
        });

        linesOut.push({
          text: lineTokens.join(' '),
          box: {
            x: round4((lineStartX - 3) / W),
            y: round4((cursorY - 2) / H),
            w: round4((Math.max(40, curX - lineStartX) + 6) / W),
            h: round4((fontSize + 7) / H)
          }
        });
        cursorY += lineHeight;
      });

      const blockH = Math.max(lineHeight, cursorY - blockStartY);
      blocks.push({
        id: pIdx + 1,
        original: para.en,
        translated: para.zh,
        isTitle,
        bgColor: '#f5f7fa',
        box: {
          x: round4((leftX - 8) / W),
          y: round4((blockStartY - 4) / H),
          w: round4(Math.min(maxLineW + 16, blockMaxX - leftX + 24) / W),
          h: round4((blockH + 4) / H)
        }
      });

      cursorY += isTitle ? 26 : 24;
    });

    return {
      id: cfg.id,
      title: cfg.title,
      shortLabel: cfg.shortLabel || cfg.title,
      subtitle: cfg.subtitle || '',
      dataUrl: c.toDataURL('image/jpeg', 0.92),
      sourceLang: 'en',
      targetLang: 'zh',
      blocks,
      lines: linesOut,
      words,
      fullOriginal: cfg.paragraphs.map((p) => p.en).join('\n\n'),
      fullTranslated: cfg.paragraphs.map((p) => p.zh).join('\n\n'),
      visionData: cfg.visionData
    };
  }

  /**
   * 绘制数据图表样张（供图表解读与拍照翻译体验）
   */
  function buildChartSample() {
    const W = 1600;
    const H = 1120;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#eef2f7';
    ctx.fillRect(0, 0, W, H);

    // 卡片白底
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(68, 48, W - 136, H - 96);
    ctx.strokeStyle = '#dbe4f0';
    ctx.lineWidth = 2;
    ctx.strokeRect(68, 48, W - 136, H - 96);

    const blocks = [];
    const words = [];
    const linesOut = [];

    const drawTextBlock = (id, text, zh, x, y, maxW, fontSize, isTitle) => {
      const lineH = Math.round(fontSize * 1.48);
      ctx.font = isTitle
        ? `700 ${fontSize}px "Segoe UI", Arial, sans-serif`
        : `400 ${fontSize}px "Segoe UI", Arial, sans-serif`;
      ctx.fillStyle = isTitle ? '#0f172a' : '#334155';
      ctx.textBaseline = 'top';

      const tokens = text.split(/\s+/).filter(Boolean);
      const rows = [];
      let cur = [];
      let str = '';
      tokens.forEach((tok) => {
        const test = str ? `${str} ${tok}` : tok;
        if (str && ctx.measureText(test).width > maxW) {
          rows.push(cur);
          cur = [tok];
          str = tok;
        } else {
          cur.push(tok);
          str = test;
        }
      });
      if (cur.length) rows.push(cur);

      let cy = y;
      let maxX = x;
      rows.forEach((rowTokens) => {
        const lineIdx = linesOut.length;
        let cx = x;
        const sw = ctx.measureText(' ').width;
        rowTokens.forEach((tok, idx) => {
          ctx.fillText(tok, cx, cy);
          const tw = ctx.measureText(tok).width;
          const clean = tok.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
          if (clean) {
            const briefInfo = global.DictLocalDB ? global.DictLocalDB.getLocalBrief(clean) : null;
            words.push({
              text: tok,
              cleanWord: clean,
              lineIndex: lineIdx,
              blockId: id,
              box: {
                x: round4((cx - 3) / W),
                y: round4((cy - 2) / H),
                w: round4((tw + 6) / W),
                h: round4((fontSize + 7) / H)
              },
              uk: briefInfo ? briefInfo.ukPhonetic : '',
              us: briefInfo ? briefInfo.usPhonetic : '',
              brief: briefInfo ? briefInfo.brief : '',
              definitions: briefInfo ? briefInfo.definitions : null
            });
          }
          cx += tw + (idx < rowTokens.length - 1 ? sw : 0);
          if (cx > maxX) maxX = cx;
        });
        linesOut.push({
          text: rowTokens.join(' '),
          box: {
            x: round4((x - 3) / W),
            y: round4((cy - 2) / H),
            w: round4((maxX - x + 6) / W),
            h: round4((fontSize + 7) / H)
          }
        });
        cy += lineH;
      });

      blocks.push({
        id,
        original: text,
        translated: zh,
        isTitle,
        bgColor: '#ffffff',
        box: {
          x: round4((x - 8) / W),
          y: round4((y - 4) / H),
          w: round4((Math.min(maxW + 16, maxX - x + 22)) / W),
          h: round4((Math.max(lineH, cy - y) + 4) / H)
        }
      });
      return cy;
    };

    drawTextBlock(
      1,
      'Student Weekly Reading & Focus Report',
      '学生每周阅读与专注度报告',
      128,
      96,
      1340,
      40,
      true
    );

    drawTextBlock(
      2,
      'Comparison of daily English reading time (minutes) and vocabulary retention rate (%) across four study weeks.',
      '连续四周每日英语阅读时长（分钟）与词汇记忆留存率（%）对比统计。',
      128,
      166,
      1340,
      24,
      false
    );

    // 绘制精美双维度柱状+折线图区域
    const chartX = 160;
    const chartY = 264;
    const chartW = 1280;
    const chartH = 440;

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(chartX, chartY, chartW, chartH);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(chartX, chartY, chartW, chartH);

    // 水平网格线
    ctx.font = '500 18px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) {
      const gy = chartY + chartH - 58 - i * 82;
      ctx.beginPath();
      ctx.strokeStyle = '#e2e8f0';
      ctx.moveTo(chartX + 76, gy);
      ctx.lineTo(chartX + chartW - 60, gy);
      ctx.stroke();
      ctx.fillText(`${i * 15}m`, chartX + 20, gy);
      ctx.fillText(`${50 + i * 10}%`, chartX + chartW - 50, gy);
    }

    const weeks = [
      { label: 'Week 1', mins: 20, rate: 62 },
      { label: 'Week 2', mins: 32, rate: 71 },
      { label: 'Week 3', mins: 44, rate: 81 },
      { label: 'Week 4', mins: 52, rate: 88 }
    ];

    const colSpan = (chartW - 180) / weeks.length;
    const linePts = [];

    weeks.forEach((wk, idx) => {
      const cx = chartX + 110 + idx * colSpan + colSpan / 2;
      const barW = 92;
      const barH = (wk.mins / 60) * 328;
      const barY = chartY + chartH - 58 - barH;

      const grad = ctx.createLinearGradient(0, barY, 0, chartY + chartH - 58);
      grad.addColorStop(0, '#60a5fa');
      grad.addColorStop(1, '#2563eb');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(cx - barW / 2, barY, barW, barH, [10, 10, 0, 0]);
      ctx.fill();

      ctx.fillStyle = '#1e3a8a';
      ctx.font = '700 20px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${wk.mins} min`, cx, barY - 18);

      ctx.fillStyle = '#334155';
      ctx.font = '600 21px "Segoe UI", Arial, sans-serif';
      ctx.fillText(wk.label, cx, chartY + chartH - 26);

      const ly = chartY + chartH - 58 - ((wk.rate - 50) / 40) * 328;
      linePts.push({ x: cx, y: ly, rate: wk.rate });
    });

    // 留存率折线
    ctx.beginPath();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 4.5;
    linePts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();

    linePts.forEach((pt) => {
      ctx.beginPath();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 4;
      ctx.arc(pt.x, pt.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ea580c';
      ctx.font = '700 20px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${pt.rate}%`, pt.x + 36, pt.y - 14);
    });

    ctx.textAlign = 'left';
    // 图例
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(chartX + 90, chartY + 18, 22, 14);
    ctx.fillStyle = '#334155';
    ctx.font = '600 18px "Segoe UI", Arial, sans-serif';
    ctx.fillText('Daily Reading Time (min)', chartX + 122, chartY + 25);

    ctx.fillStyle = '#f97316';
    ctx.fillRect(chartX + 410, chartY + 22, 24, 6);
    ctx.fillStyle = '#334155';
    ctx.fillText('Vocabulary Retention (%)', chartX + 444, chartY + 25);

    drawTextBlock(
      3,
      'Key Finding: Steady daily reading increased from 20 minutes in Week 1 to 52 minutes in Week 4, lifting vocabulary retention from 62% to 88%.',
      '核心发现：每日持续阅读时间从第 1 周的 20 分钟稳步提升至第 4 周的 52 分钟，带动词汇记忆留存率从 62% 显著提高至 88%。',
      128,
      746,
      1340,
      25,
      false
    );

    drawTextBlock(
      4,
      'Study Advice: Maintaining at least 30 focused minutes each evening produces the fastest improvement in long-term word memory and reading confidence.',
      '学习建议：每晚保持至少 30 分钟专注阅读，能够在长期词汇记忆与阅读自信心方面带来最快的提升。',
      128,
      862,
      1340,
      25,
      false
    );

    return {
      id: 'sample_chart_study',
      title: '数据图表 · 学习效率',
      shortLabel: '英文图表',
      subtitle: 'Weekly Reading & Focus Report',
      dataUrl: c.toDataURL('image/jpeg', 0.92),
      sourceLang: 'en',
      targetLang: 'zh',
      blocks,
      lines: linesOut,
      words,
      fullOriginal: blocks.map((b) => b.original).join('\n\n'),
      fullTranslated: blocks.map((b) => b.translated).join('\n\n'),
      visionData: {
        smart: {
          resultTitle: '图中是一份题为《Student Weekly Reading & Focus Report》的双维度英语学习统计图表，包含柱状图、折线图及核心结论说明。',
          info: '这份图表直观展示了学生在四周内每日英语阅读时长（蓝色柱状图，单位分钟）与词汇记忆留存率（橙色折线图，单位百分比）之间的正相关变化趋势。数据表明，规律坚持每日阅读不仅能逐步建立学习习惯，还能显著增强生词的长期记忆效果。'
        },
        summary: {
          resultTitle: '图中是一份四周英语阅读时长与词汇留存率对比分析报告。',
          summary: '该报告通过四周追踪数据证实：每日稳定增加英文阅读投入，能够持续拉升词汇留存率；当每日专注阅读达到 30 分钟以上时，长期记忆与阅读自信心的提升最为明显。',
          keyPoints: [
            { label: '阅读时长趋势', content: '从第 1 周的每日 20 分钟逐步增至第 4 周的 52 分钟，增幅达 160%。' },
            { label: '词汇留存提升', content: '词汇留存率同步由 62% 攀升至 88%，整体提高 26 个百分点。' },
            { label: '实践学习建议', content: '每晚保持至少 30 分钟无干扰阅读，是提升长期词库留存的高效起点。' }
          ]
        },
        chart: {
          resultTitle: '图中为双纵轴组合图表（左轴：每日阅读时长 0–60 分钟；右轴：词汇留存率 50%–90%），横轴为 Week 1 至 Week 4。',
          bullets: [
            '第 1 周基准阶段：每日阅读 20 分钟，词汇留存率为 62%，处于习惯建立初期。',
            '第 2 周快速跃升：阅读时长增加至 32 分钟（+12 分钟），留存率上升至 71%（+9%）。',
            '第 3 周稳健巩固：阅读时长达到 44 分钟，留存率突破 81%，体现出明显的复利效应。',
            '第 4 周高效稳定：阅读时长达 52 分钟，留存率高达 88%，曲线斜率趋于平稳高位。',
            '核心相关性结论：柱状高度与折线走势高度一致，说明“每日固定频次+足量阅读输入”对词汇巩固具有直接促进作用。'
          ]
        },
        writing: {
          resultTitle: '适合中小学/HKDSE 图表描述类说明文与议论文写作训练。',
          theme: 'The Power of Consistent Daily Reading（每日坚持阅读的力量）',
          outline: [
            '开头引出图表：用一句话概括图表核心数据来源与主题。',
            '主体分析数据：对比 Week 1 与 Week 4 的关键变化，阐释阅读时长与词汇记忆的因果联系。',
            '结尾联系自身：提出每晚专注阅读 30 分钟的个人学习计划。'
          ],
          sampleEn: 'As illustrated in the four-week study report, there is a clear positive relationship between daily reading time and vocabulary retention. In Week 1, students spent only 20 minutes reading each day, resulting in a 62% retention rate. However, as their daily reading gradually rose to 52 minutes by Week 4, their vocabulary retention climbed remarkably to 88%. These figures prove that steady, focused reading is far more effective than cramming before exams. Therefore, dedicating at least thirty quiet minutes to English reading every evening is a practical habit that builds both memory and confidence.',
          sampleZh: '如四周学习报告所示，每日阅读时长与词汇留存率之间存在明显的正相关关系。第 1 周学生每天仅阅读 20 分钟，词汇留存率为 62%；而随着每日阅读时长在第 4 周逐步提升至 52 分钟，词汇留存率显著攀升至 88%。这些数据证明，持续专注的阅读远比考前突击死记硬背更有效。因此，每晚坚持至少三十分钟的安静英语阅读，是同时提升记忆力与自信心的实用习惯。',
          highlights: [
            { en: 'a clear positive relationship', zh: '明显的正相关关系（图表作文高频高分短语）' },
            { en: 'climbed remarkably to', zh: '显著攀升至（替代普通动词 increased）' },
            { en: 'far more effective than cramming', zh: '比考前突击有效得多（地道对比表达）' }
          ]
        },
        vocab: {
          resultTitle: '从本份学习数据图表中提炼出 6 个核心高频英语词汇：',
          words: [
            { word: 'comparison', uk: '/kəmˈpærɪsn/', us: '/kəmˈpærɪsn/', pos: 'n.', meaning: '比较；对照', example: 'This chart shows a comparison of weekly study hours.', exampleZh: '这张图表展示了每周学习时长的对比。' },
            { word: 'retention', uk: '/rɪˈtenʃn/', us: '/rɪˈtenʃn/', pos: 'n.', meaning: '保持；记忆留存', example: 'Daily reading greatly improves vocabulary retention.', exampleZh: '每日阅读能显著提高词汇留存率。' },
            { word: 'steady', uk: '/ˈstedi/', us: '/ˈstedi/', pos: 'adj.', meaning: '稳定的；持续的', example: 'Steady progress comes from daily effort.', exampleZh: '稳步的进步源于每天的努力。' },
            { word: 'maintain', uk: '/meɪnˈteɪn/', us: '/meɪnˈteɪn/', pos: 'v.', meaning: '维持；保持', example: 'It is important to maintain a balanced study schedule.', exampleZh: '保持均衡的学习计划非常重要。' },
            { word: 'focused', uk: '/ˈfəʊkəst/', us: '/ˈfoʊkəst/', pos: 'adj.', meaning: '专注的；注意力集中的', example: 'Thirty focused minutes can beat two distracted hours.', exampleZh: '三十分钟的专注胜过两小时的分心。' },
            { word: 'confidence', uk: '/ˈkɒnfɪdəns/', us: '/ˈkɑːnfɪdəns/', pos: 'n.', meaning: '信心；自信', example: 'Wide reading builds strong confidence in English.', exampleZh: '广泛阅读能建立强大的英语自信。' }
          ]
        }
      }
    };
  }

  /**
   * 绘制中文短文样张（支持 中译英 拍照翻译演示）
   */
  function buildChineseArticleSample() {
    const W = 1600;
    const H = 1120;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#e9e4d9');
    bgGrad.addColorStop(1, '#dcd6c8');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#faf8f2';
    ctx.fillRect(68, 44, W - 136, H - 88);

    const paragraphs = [
      {
        isTitle: true,
        zh: '清晨的图书馆',
        en: 'The Library in the Early Morning'
      },
      {
        zh: '每天清晨七点半，阳光透过高大的玻璃窗洒进安静的图书馆。空气中弥漫着淡淡的书香，一排排整齐的书架仿佛在静静等待每一位热爱思考的读者。',
        en: 'At 7:30 every morning, sunlight streams through the tall glass windows into the quiet library. The faint scent of books fills the air, and neat rows of bookshelves seem to wait silently for every thoughtful reader.'
      },
      {
        zh: '我最喜欢靠窗的木桌。在这里翻开笔记本，听着笔尖在纸上沙沙作响，纷繁的思绪会慢慢沉静下来。无论是背诵英语课文还是攻克数学难题，专注总能让时间变得充实而美好。',
        en: 'My favorite spot is the wooden desk by the window. Opening my notebook here and listening to the gentle scratch of my pen on paper helps my busy thoughts settle down. Whether reciting English passages or solving tough math problems, deep focus always makes time feel rich and rewarding.'
      },
      {
        zh: '阅读教会我们用更宽广的视角看待世界。只要每天坚持走进这片安静的角落，我们就能在潜移默化中积蓄成长的力量。',
        en: 'Reading teaches us to view the world from a broader perspective. As long as we step into this peaceful corner every day, we can quietly gather the strength to grow.'
      }
    ];

    const leftX = 128;
    const maxLineW = W - 256;
    let cursorY = 126;
    const blocks = [];
    const linesOut = [];

    paragraphs.forEach((para, idx) => {
      const isTitle = Boolean(para.isTitle);
      const fontSize = isTitle ? 48 : 30;
      const lineHeight = isTitle ? 68 : 50;
      ctx.font = isTitle
        ? `700 ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`
        : `400 ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.fillStyle = isTitle ? '#1c1917' : '#292524';
      ctx.textBaseline = 'top';

      const chars = Array.from(para.zh);
      const rows = [];
      let cur = '';
      chars.forEach((ch) => {
        if (cur && ctx.measureText(cur + ch).width > maxLineW) {
          rows.push(cur);
          cur = ch;
        } else {
          cur += ch;
        }
      });
      if (cur) rows.push(cur);

      const startY = cursorY;
      let maxX = leftX;
      rows.forEach((row) => {
        ctx.fillText(row, leftX, cursorY);
        const rw = ctx.measureText(row).width;
        if (leftX + rw > maxX) maxX = leftX + rw;
        linesOut.push({
          text: row,
          box: {
            x: round4((leftX - 4) / W),
            y: round4((cursorY - 2) / H),
            w: round4((rw + 8) / W),
            h: round4((fontSize + 8) / H)
          }
        });
        cursorY += lineHeight;
      });

      blocks.push({
        id: idx + 1,
        original: para.zh,
        translated: para.en,
        isTitle,
        bgColor: '#faf8f2',
        box: {
          x: round4((leftX - 10) / W),
          y: round4((startY - 6) / H),
          w: round4(Math.min(maxLineW + 20, maxX - leftX + 26) / W),
          h: round4((Math.max(lineHeight, cursorY - startY) + 8) / H)
        }
      });

      cursorY += isTitle ? 34 : 36;
    });

    return {
      id: 'sample_zh_essay',
      title: '中文短文 · 中译英',
      shortLabel: '中文短文',
      subtitle: '清晨的图书馆',
      dataUrl: c.toDataURL('image/jpeg', 0.92),
      sourceLang: 'zh',
      targetLang: 'en',
      blocks,
      lines: linesOut,
      words: [],
      fullOriginal: paragraphs.map((p) => p.zh).join('\n\n'),
      fullTranslated: paragraphs.map((p) => p.en).join('\n\n'),
      visionData: {
        smart: {
          resultTitle: '图中是一篇题为《清晨的图书馆》的中文散文短篇，适合作为中译英与写景抒情写作素材。',
          info: '文章细腻描绘了清晨七点半图书馆里阳光洒入、书香静谧的氛围，通过靠窗木桌、笔尖沙沙声等细节，表达了专注学习带来的内心平静与成长力量，语言优美流畅，结构清晰完整。'
        },
        summary: {
          resultTitle: '图中是一篇描绘清晨图书馆专注学习体验的中文短文《清晨的图书馆》。',
          summary: '全文从清晨图书馆的宁静环境写起，过渡到作者在窗边木桌专注学习的真实感受，最后升华至“每日坚持阅读能够拓宽视野、积蓄成长力量”的主题感悟。',
          keyPoints: [
            { label: '环境烘托', content: '清晨阳光、玻璃窗、淡淡书香共同营造安静澄澈的阅读氛围。' },
            { label: '专注体验', content: '窗边木桌与纸笔声让人平复思绪，使英语背诵与数学钻研更加充实。' },
            { label: '成长立意', content: '坚持日常阅读能开阔视角，在点滴积累中获得持久成长动力。' }
          ]
        },
        chart: {
          resultTitle: '图中为三段式经典记叙抒情短文排版结构（标题 + 景物引入 + 体验叙事 + 感悟收束）。',
          bullets: [
            '第一段（写景入题）：以时间和光线切入，建立安静、明亮的空间画面感。',
            '第二段（细节展开）：聚焦“靠窗木桌”和“笔尖沙沙作响”的视听细节，凸显专注状态。',
            '第三段（主旨升华）：由具体场景提炼出阅读与坚持的普适价值。',
            '翻译策略提示：中译英时可将长句拆分为富有节奏感的英文并列与非谓语结构（如 Opening my notebook here...）。'
          ]
        },
        writing: {
          resultTitle: '适合“我最喜欢的学习场所”类英文写作与双语仿写练习。',
          theme: 'My Favorite Place to Study（我最喜欢的学习角落）',
          outline: [
            '场景引入：交代时间、地点与第一印象（阳光、书香、静谧感）。',
            '具体体验：描写自己在此学习的具体动作与心理变化。',
            '收获升华：总结这个地方给自己带来的积极改变。'
          ],
          sampleEn: 'At 7:30 every morning, warm sunlight streams through the tall glass windows into our school library. Sitting at my favorite wooden desk by the window, I open my notebook and listen to the gentle scratch of my pen on paper. All my worries fade away as I focus on English passages and math problems. Reading opens a wider window onto the world, and stepping into this quiet corner every day gives me steady strength to grow.',
          sampleZh: '每天清晨七点半，温暖的阳光透过高大的玻璃窗洒进学校图书馆。坐在我最爱的靠窗木桌前，翻开笔记本，听着笔尖在纸上沙沙作响，当我专注于英语课文和数学题时，所有烦恼都悄然散去。阅读为我们打开眺望世界的宽广之窗，每天走进这个安静的角落都赋予我稳步成长的力量。',
          highlights: [
            { en: 'sunlight streams through', zh: '阳光倾泻而入（极具画面感的动词搭配）' },
            { en: 'fade away', zh: '渐渐消散（细腻表达情绪平复）' },
            { en: 'open a wider window onto the world', zh: '打开眺望世界的更宽广之窗（高级比喻句式）' }
          ]
        },
        vocab: {
          resultTitle: '结合《清晨的图书馆》中文短文，精选 6 个地道中译英核心词汇：',
          words: [
            { word: 'sunlight', uk: '/ˈsʌnlaɪt/', us: '/ˈsʌnlaɪt/', pos: 'n.', meaning: '阳光；日光', example: 'Morning sunlight streams through the glass windows.', exampleZh: '清晨的阳光透过玻璃窗洒进来。' },
            { word: 'scent', uk: '/sent/', us: '/sent/', pos: 'n.', meaning: '香味；淡淡的气息', example: 'The faint scent of books fills the quiet room.', exampleZh: '淡淡的书香弥漫在安静的房间里。' },
            { word: 'thoughtful', uk: '/ˈθɔːtfl/', us: '/ˈθɔːtfl/', pos: 'adj.', meaning: '爱思考的；深思熟虑的', example: 'The library welcomes every thoughtful reader.', exampleZh: '图书馆欢迎每一位热爱思考的读者。' },
            { word: 'recite', uk: '/rɪˈsaɪt/', us: '/rɪˈsaɪt/', pos: 'v.', meaning: '背诵；朗诵', example: 'She likes to recite English passages in the morning.', exampleZh: '她喜欢在早晨背诵英语课文。' },
            { word: 'perspective', uk: '/pəˈspektɪv/', us: '/pərˈspektɪv/', pos: 'n.', meaning: '视角；观点', example: 'Reading helps us see the world from a broader perspective.', exampleZh: '阅读帮助我们用更宽广的视角看世界。' },
            { word: 'rewarding', uk: '/rɪˈwɔːdɪŋ/', us: '/rɪˈwɔːrdɪŋ/', pos: 'adj.', meaning: '充实的；值得的；有回报的', example: 'Deep focus makes every study hour rewarding.', exampleZh: '深度专注让每一小时的学习都充实而有收获。' }
          ]
        }
      }
    };
  }

  function getSample(sampleId) {
    if (cache.has(sampleId)) return cache.get(sampleId);
    let built = null;

    if (sampleId === 'sample_deep_focus') {
      built = buildEnglishArticleSample({
        id: 'sample_deep_focus',
        title: '英文阅读 · 深度专注',
        shortLabel: '英文阅读2',
        subtitle: 'The Power of Deep Focus',
        pageHeader: 'English Reading · Page 2',
        paragraphs: [
          {
            isTitle: true,
            en: 'The Power of Deep Focus',
            zh: '深度专注的力量'
          },
          {
            en: 'In our digital world, constant notifications and screen alerts easily interrupt our attention. When our brain jumps from one task to another, both memory and creativity become weaker.',
            zh: '在我们的数字世界里，源源不断的消息通知和屏幕提醒很容易打断我们的注意力。当大脑在不同任务之间频繁切换时，记忆力和创造力都会随之减弱。'
          },
          {
            en: 'Good digital habits protect our ability to think clearly. Keeping your phone away for thirty quiet minutes lets you focus on a single task and truly understand complex knowledge.',
            zh: '良好的数字习惯能够保护我们清晰思考的能力。把手机放远三十分钟，能让你专注于单一任务，真正理解复杂的知识。'
          },
          {
            en: 'Building deep focus starts with small, simple steps. Each calm reading session trains your mind to stay balanced, patient, and curious, bringing stronger rewards in every stage of study.',
            zh: '培养深度专注始于微小而简单的行动。每一次安静的阅读都在训练你的思维保持平衡、耐心与好奇，在学习的每个阶段带来更丰厚的回报。'
          }
        ],
        visionData: {
          smart: {
            resultTitle: '图中是一篇题为《The Power of Deep Focus》的英文阅读理解文章，主题聚焦数字时代的专注力培养。',
            info: '文章首先分析了数字通知和频繁切换任务对记忆力与创造力的负面影响，随后提出了“远离手机三十分钟”等具体可行的专注方法，并强调通过日常安静阅读逐步训练耐心、平衡与好奇心，对学生改善学习效率极具启发意义。'
          },
          summary: {
            resultTitle: '图中是一篇探讨如何对抗数字分心、培养深度专注力的英语阅读短文。',
            summary: '文章指出消息提醒和多任务切换会削弱思考与记忆，主张用每天三十分钟无干扰的单一任务训练重建清晰思维，并从小步坚持的安静阅读中收获长期学习回报。',
            keyPoints: [
              { label: '分心的代价', content: '持续弹窗与任务跳转会同时削弱大脑的记忆力与创造力。' },
              { label: '护航的方法', content: '将手机隔绝 30 分钟，有助于专注于单一任务并吃透复杂知识。' },
              { label: '养成的路径', content: '从每次平静的阅读做起，培养平衡、耐心且富有好奇心的思维品质。' }
            ]
          },
          chart: {
            resultTitle: '图中为“提出问题 → 给出对策 → 实践升华”三段式标准议论文结构。',
            bullets: [
              '第 1 段（现象与问题）：点出数字通知打断注意力的普遍困境，揭示记忆与创造力下降的后果。',
              '第 2 段（核心方案）：提出“30 分钟远离手机 + 单任务专注”的具体可执行策略。',
              '第 3 段（长期价值）：强调专注力是可以靠日常静心阅读逐步训练的思维能力。',
              '语言亮点：句式简练清晰，包含 When 引导的时间状语从句及动名词作主语（Keeping / Building）结构，非常适合中学生精读仿写。'
            ]
          },
          writing: {
            resultTitle: '适合“专注力与电子产品管理”主题英语议论文写作。',
            theme: 'How to Stay Focused in a Digital Age（数字时代如何保持专注）',
            outline: [
              '引入现象：描述手机通知分散学习注意力的常见情景。',
              '提出建议：分享“30 分钟无手机专注法”和单一任务学习原则。',
              '总结展望：强调好习惯带来的长远学业收益。'
            ],
            sampleEn: 'In today’s digital age, staying focused has become a valuable skill for every student. Frequent messages and short videos often divide our attention and make homework take twice as long. To protect our ability to think deeply, we can start by placing our phones in another room for thirty quiet minutes each evening. Focusing on one subject at a time helps us truly master difficult concepts. Step by step, these calm study habits will train our minds to remain patient, clear, and confident.',
            sampleZh: '在当今数字时代，保持专注已成为每位学生珍贵的能力。频繁的消息和短视频常常分散我们的注意力，让作业耗时翻倍。为了保护深度思考的能力，我们可以从每晚把手机放在另一个房间三十分钟做起。一次专注一门学科，能帮助我们真正掌握难点概念。一步步坚持下来，这些平静的学习习惯将训练我们的思维保持耐心、清晰与自信。',
            highlights: [
              { en: 'divide our attention', zh: '分散我们的注意力（地道动宾搭配）' },
              { en: 'protect our ability to think deeply', zh: '保护我们深度思考的能力' },
              { en: 'step by step', zh: '循序渐进；一步一步地' }
            ]
          },
          vocab: {
            resultTitle: '从《The Power of Deep Focus》中精选 6 个高频阅读核心词：',
            words: [
              { word: 'constant', uk: '/ˈkɒnstənt/', us: '/ˈkɑːnstənt/', pos: 'adj.', meaning: '不断的；持续的', example: 'Constant notifications easily break our concentration.', exampleZh: '持续的通知很容易打断我们的专注。' },
              { word: 'interrupt', uk: '/ˌɪntəˈrʌpt/', us: '/ˌɪntəˈrʌpt/', pos: 'v.', meaning: '打断；中断', example: 'Screen alerts easily interrupt our attention.', exampleZh: '屏幕提醒很容易打断我们的注意力。' },
              { word: 'creativity', uk: '/ˌkriːeɪˈtɪvəti/', us: '/ˌkriːeɪˈtɪvəti/', pos: 'n.', meaning: '创造力；创意', example: 'Quiet thinking nurtures memory and creativity.', exampleZh: '安静思考滋养记忆力与创造力。' },
              { word: 'complex', uk: '/ˈkɒmpleks/', us: '/kəmˈpleks/', pos: 'adj.', meaning: '复杂的；难懂的', example: 'Deep focus helps us understand complex knowledge.', exampleZh: '深度专注帮助我们理解复杂的知识。' },
              { word: 'balanced', uk: '/ˈbælənst/', us: '/ˈbælənst/', pos: 'adj.', meaning: '平衡的；稳健的', example: 'Calm reading trains your mind to stay balanced.', exampleZh: '安静阅读训练思维保持平衡。' },
              { word: 'curious', uk: '/ˈkjʊəriəs/', us: '/ˈkjʊriəs/', pos: 'adj.', meaning: '好奇的；求知欲强的', example: 'Stay curious in every stage of study.', exampleZh: '在学习的每个阶段都保持好奇心。' }
            ]
          }
        }
      });
    } else if (sampleId === 'sample_chart_study') {
      built = buildChartSample();
    } else if (sampleId === 'sample_zh_essay') {
      built = buildChineseArticleSample();
    } else {
      // 默认核心样张：完全贴合参考图《The Beauty of Slow Living》
      built = buildEnglishArticleSample({
        id: 'sample_slow_living',
        title: '慢生活之美 · 英文长文',
        shortLabel: '英文长文',
        subtitle: 'The Beauty of Slow Living',
        pageHeader: 'English Reading · Slow Living',
        paragraphs: [
          {
            isTitle: true,
            en: 'The Beauty of Slow Living',
            zh: '慢生活的美好'
          },
          {
            en: 'In a world that keeps rushing forward, many people are trapped in a fast-paced rhythm. We chase deadlines, scroll through short videos nonstop, and constantly compare ourselves with others. It seems that being busy equals being successful. Yet more and more of us feel tired, empty and anxious deep inside. That is why slow living has become a gentle choice for modern people.',
            zh: '在一个不断向前奔跑的世界里，许多人被困在快节奏的生活中。我们追逐着截止日期，不停地刷短视频，不断与他人比较自己。似乎忙碌就等于成功，越来越多的人内心感到疲惫、空虚和焦虑。正因如此，慢生活才成为现代人一种温和的选择。'
          },
          {
            en: 'Slow living does not mean being lazy or giving up our goals. It is about regaining control of our time and attention. Instead of doing ten things carelessly at the same time, we focus on one thing and enjoy the process. We can taste our food carefully instead of eating quickly while working. We can take a walk outside to feel the wind and sunlight, rather than staring at screens all day. We can talk with family and friends sincerely, without hurrying to end the conversation.',
            zh: '慢生活并不意味着懒惰或放弃目标，而是重新掌控我们的时间和注意力。与其同时做十件事而心不在焉，不如专注于一件事，并享受其中的过程。我们可以仔细品味食物，而不是一边工作一边匆忙进食；可以走出户外，感受微风与阳光，而不是整天盯着屏幕；也可以真诚地与家人朋友交谈，不急于结束对话。'
          },
          {
            en: 'This lifestyle teaches us to notice small happiness around us: the smell of fresh tea in the morning, the soft glow of sunset, the quiet growth of plants on the windowsill. These simple moments are easy to ignore, but they warm our hearts. When we slow down, our minds get space to rest. We can think clearly about what we truly want, instead of following the crowd blindly.',
            zh: '这种生活方式教会我们留意身边的小幸福：清晨新茶的香气、夕阳柔和的余晖，以及窗台植物静静生长的模样。这些简单时刻容易被忽视，却能温暖我们的心。当我们放慢脚步，内心便有了喘息的空间。我们可以清晰地思考自己真正想要什么，而不是盲目地跟从人群的脚步前行。'
          },
          {
            en: 'Of course, it is not easy to keep a slow life all the time. Work and responsibilities still exist. But we do not need huge changes. Even a few quiet minutes each day can make a difference. Life is not a race to finish as fast as possible. The most valuable part lies in the journey itself.',
            zh: '当然，要始终过上慢节奏的生活并不容易。工作和责任依然存在，但我们并不需要做出巨大的改变。每天只需多出几分钟的安静时光，就能带来不同。生活不是一场尽快完成的竞赛，最珍贵的部分恰恰在于旅程本身。'
          }
        ],
        visionData: {
          smart: {
            resultTitle: '图中是一篇题为《The Beauty of Slow Living》的英文阅读文章，属于学习类的阅读理解材料。',
            info: '这篇文章围绕“慢生活之美”展开，针对当下快节奏生活中人们的焦虑状态，提出慢生活是对抗焦虑的温和方式。文章指出慢生活并非浪费时间，而是在忙碌中兼顾生活与自我，比如花时间与家人相处、享受自然，这些能缓解身心疲惫。它还强调不必刻意追求慢生活，可从日常小事入手，逐步调整生活节奏，找到适合自己的慢生活方式，以此摆脱快节奏带来的空虚与焦虑，收获生活的美好。'
          },
          summary: {
            resultTitle: '图中是一篇题为《The Beauty of Slow Living》（慢生活之美）的英文文章。',
            summary: '该文章围绕快节奏生活的弊端展开，倡导慢生活的理念，指出慢生活并非懒惰或浪费时间，而是在忙碌中找到平衡，避免被快节奏生活带来的疲惫、焦虑所困扰，同时阐述了慢生活的具体实践方式与意义。',
            keyPoints: [
              { label: '快生活的问题', content: '当下社会人们被快节奏裹挟，陷入持续忙碌、与他人盲目比较的状态，导致自身陷入疲惫、空虚与焦虑。' },
              { label: '慢生活的本质', content: '慢生活不是懒惰，而是在忙碌中合理安排节奏，重新掌控时间与注意力，平衡工作与生活。' },
              { label: '慢生活的实践', content: '可通过仔细品尝食物、户外散步感受自然、与家人朋友真诚交谈、留出几分钟安静时光等方式践行慢生活。' }
            ]
          },
          chart: {
            resultTitle: '图中是一篇题为《The Beauty of Slow Living》的四段式英文议论散文，结构清晰、层次递进。',
            bullets: [
              '文章开篇指出，当下社会人们普遍陷入快节奏生活，被催促、比较，逐渐感到疲惫、空虚和焦虑，而慢生活正成为越来越多人的选择。',
              '第二段解释慢生活并非懒惰或拖延，而是主动放慢节奏、专注于当下的一件事，如细细品味食物、走出户外感受微风阳光、真诚与亲友交流。',
              '第三段提到慢生活的核心是留意身边微小幸福（清晨茶香、夕阳余晖、窗台绿植），给心灵留出喘息空间，避免盲目从众。',
              '第四段辨证说明慢生活并非要求完全脱离现实责任，只需每天留出几分钟安静时光即可带来改变，点明“人生重在旅程本身”的主旨。',
              '整体语言流畅温和，大量运用 Instead of / rather than 对比句式，非常适合中学及 HKDSE 阅读精析与写作借鉴。'
            ]
          },
          writing: {
            resultTitle: '适合中小学、高中及 HKDSE “生活节奏与心理健康”话题英文写作。',
            theme: 'Slow Down to Enjoy the Journey（放慢脚步，享受人生旅程）',
            outline: [
              '开头段：描绘现代人追逐截止日期与刷短视频的忙碌现状，引出放慢节奏的必要性。',
              '主体段：阐明“慢生活 ≠ 懒惰”，列举专注做一件事、感受自然与陪伴家人的具体做法。',
              '结尾段：呼应主题——每天几分钟安静时光即可带来积极改变，人生重在过程而非竞速。'
            ],
            sampleEn: 'In today’s fast-paced world, many students feel overwhelmed by endless homework and constant comparison. However, slowing down does not mean giving up our dreams. Instead, it allows us to regain control of our time and focus wholeheartedly on what truly matters. Taking a short walk after school, enjoying a warm meal with family, or spending ten quiet minutes reading can gently restore our energy. Life is not a race to be finished in a hurry; its true beauty lies in noticing the small joys along the way.',
            sampleZh: '在当今快节奏的世界里，许多学生常被写不完的作业和无休止的比较压得喘不过气。然而，放慢脚步并不意味着放弃梦想；相反，它让我们重新掌控时间，全心专注于真正重要的事。放学后散一小会儿步、与家人共享热腾腾的晚餐，或留出十分钟安静阅读，都能温和地恢复我们的精力。生活不是一场匆忙冲向终点的竞赛，它真正的美好在于留意沿途微小而温暖的幸福。',
            highlights: [
              { en: 'regain control of our time', zh: '重新掌控我们的时间（高频高级短语）' },
              { en: 'focus wholeheartedly on', zh: '全心专注于（提升表达感染力）' },
              { en: 'lies in the journey itself', zh: '在于旅程本身（经典升华金句）' }
            ]
          },
          vocab: {
            resultTitle: '从《The Beauty of Slow Living》中精选 8 个核心高频英语词汇：',
            words: [
              { word: 'fast-paced', uk: '/ˌfɑːst ˈpeɪst/', us: '/ˌfæst ˈpeɪst/', pos: 'adj.', meaning: '快节奏的', example: 'Many people are trapped in a fast-paced rhythm.', exampleZh: '许多人被困在快节奏的生活中。' },
              { word: 'anxious', uk: '/ˈæŋkʃəs/', us: '/ˈæŋkʃəs/', pos: 'adj.', meaning: '焦虑的；不安的', example: 'More of us feel tired, empty and anxious deep inside.', exampleZh: '我们中越来越多人内心感到疲惫、空虚和焦虑。' },
              { word: 'regain', uk: '/rɪˈɡeɪn/', us: '/rɪˈɡeɪn/', pos: 'v.', meaning: '重新获得；恢复', example: 'It is about regaining control of our time and attention.', exampleZh: '它关乎重新掌控我们的时间和注意力。' },
              { word: 'carelessly', uk: '/ˈkeələsli/', us: '/ˈkerləsli/', pos: 'adv.', meaning: '粗心地；草率地', example: 'Instead of doing ten things carelessly, focus on one.', exampleZh: '与其草率做十件事，不如专注做好一件事。' },
              { word: 'sincerely', uk: '/sɪnˈsɪəli/', us: '/sɪnˈsɪrli/', pos: 'adv.', meaning: '真诚地；诚恳地', example: 'We can talk with family and friends sincerely.', exampleZh: '我们可以与家人朋友真诚交谈。' },
              { word: 'ignore', uk: '/ɪɡˈnɔː(r)/', us: '/ɪɡˈnɔːr/', pos: 'v.', meaning: '忽视；不理睬', example: 'These simple moments are easy to ignore.', exampleZh: '这些简单时刻很容易被忽视。' },
              { word: 'blindly', uk: '/ˈblaɪndli/', us: '/ˈblaɪndli/', pos: 'adv.', meaning: '盲目地；不加思考地', example: 'Think clearly instead of following the crowd blindly.', exampleZh: '清晰思考，而不是盲目从众。' },
              { word: 'valuable', uk: '/ˈvæljuəbl/', us: '/ˈvæljuəbl/', pos: 'adj.', meaning: '珍贵的；有价值的', example: 'The most valuable part lies in the journey itself.', exampleZh: '最珍贵的部分在于旅程本身。' }
            ]
          }
        }
      });
    }

    cache.set(sampleId, built);
    return built;
  }

  function getSampleList() {
    return [
      { id: 'sample_slow_living', shortLabel: '英文长文', title: '慢生活之美 · 英文长文', desc: 'The Beauty of Slow Living', sourceLang: 'en', targetLang: 'zh' },
      { id: 'sample_deep_focus', shortLabel: '英文阅读2', title: '英文阅读 · 深度专注', desc: 'The Power of Deep Focus', sourceLang: 'en', targetLang: 'zh' },
      { id: 'sample_chart_study', shortLabel: '数据图表', title: '数据图表 · 学习效率', desc: 'Weekly Reading & Focus Report', sourceLang: 'en', targetLang: 'zh' },
      { id: 'sample_zh_essay', shortLabel: '中文短文', title: '中文短文 · 中译英', desc: '清晨的图书馆（中译英）', sourceLang: 'zh', targetLang: 'en' }
    ];
  }

  global.PhotoTranslateSamples = {
    getSample,
    getSampleList
  };
})(window);
