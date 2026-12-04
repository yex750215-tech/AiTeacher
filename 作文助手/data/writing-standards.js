/**
 * 作文助手核心评分标尺与学段差异化点评板块生成
 */
(function (global) {
  'use strict';

  const Engine = global.EssayEngine = global.EssayEngine || {};

  function getActiveWritingContext(subject, gradeOverride) {
    const subj = subject === 'english' ? 'english' : 'chinese';
    const profile = global.StudyProfile && typeof global.StudyProfile.getUserProfile === 'function'
      ? global.StudyProfile.getUserProfile()
      : { examSystem: '香港DSE考试体系', grade: '中六' };
    const grade = gradeOverride || profile.grade || '中六';
    const std = global.StudyProfile && typeof global.StudyProfile.getDseWritingStandard === 'function'
      ? global.StudyProfile.getDseWritingStandard(subj, grade)
      : {
          tier: 's6',
          grade,
          shortLabel: `${grade} · 标准`,
          scaleLabel: 'HKDSE 卷二标准',
          targetBand: '预期 Level 5',
          radarDims: subj === 'english'
            ? ['Content 内容', 'Tone 语域', 'Language 语法', 'Organization', 'Lexis 词汇']
            : ['立意深邃', '内容饱满', '章法浑成', '辞章文采', '字词零误'],
          summaryLine: 'HKDSE 写作评核标准',
          criteriaBullets: []
        };
    return { profile, grade, std };
  }

  function countEssayWords(text, subject) {
    const clean = String(text || '').trim();
    if (!clean) return 0;
    if (subject === 'english') {
      const words = clean.match(/[A-Za-z0-9'-]+/g);
      return words ? words.length : clean.length;
    }
    return clean.replace(/\s+/g, '').length;
  }

  /**
   * 按 DSE 年级段（小一~小六 / 中一~中三 / 中四~中六）与中英文学科生成差异化全文点评板块
   */
  function buildDseFullReviewExtras({ subject, tier, grade, typos = [], sentences = [], radar = [], isCustom = false }) {
    const isEn = subject === 'english';
    const typoCount = Array.isArray(typos) ? typos.length : 0;
    const avgScore = radar.length
      ? Math.round(radar.reduce((acc, r) => acc + (Number(r.score) || 70), 0) / radar.length)
      : 70;

    const badgeMap = isEn
      ? {
          primary: '基础良好 · 句法启蒙期',
          junior: '初中进阶 · 衔接 DSE Level 3+',
          s4: '预估 DSE Level 3–4',
          s5: '预估 DSE Level 4',
          s6: '预估 DSE Level 3（冲刺 5** 需升格）'
        }
      : {
          primary: '写话良优 · 字词夯实期',
          junior: '初中筑基 · 衔接 DSE Level 3+',
          s4: '预估 DSE Level 3–4',
          s5: '预估 DSE Level 4',
          s6: '预估 DSE Level 3–4（距 5** 需全面升格）'
        };
    const levelBadge = isCustom && avgScore >= 82 && (tier === 's4' || tier === 's5' || tier === 's6')
      ? '预估 DSE Level 5'
      : (badgeMap[tier] || badgeMap.s6);

    const firstImprove = sentences.find(s => s.type !== 'good') || sentences[0];
    const secondImprove = sentences.filter(s => s.type !== 'good')[1] || sentences[1] || firstImprove;

    if (tier === 'primary') {
      if (isEn) {
        return {
          levelBadge,
          stageModules: [
            {
              key: 'checklist',
              title: '基础语法过关清单',
              items: [
                { label: '句首大写与标点', pass: true, note: '每句开头大写、句末标点清晰完整' },
                { label: '主谓一致（I / he）', pass: typoCount === 0, note: typoCount ? '留意第一人称用 have，第三人称单数用 has / runs' : '主谓搭配准确无误' },
                { label: '高频词拼写', pass: typoCount <= 1, note: typoCount ? '英语中没有 fastly，直接写 fast；切勿漏拼' : '高频词拼写准确' },
                { label: '地道语序表达', pass: typoCount === 0, note: typoCount ? '不说 I very like，改用 I like ... very much' : '句型自然顺畅' }
              ]
            },
            {
              key: 'wordUpgrades',
              title: '好词升级与地道表达',
              items: isCustom
                ? [
                    { from: 'very like / good', to: 'adore / wonderful / lovely', tip: '用精准情感词与形容词替代笼统表达' },
                    { from: 'run / walk', to: 'dash / stroll / skip', tip: '挑选具体动作动词，让句子更有画面感' }
                  ]
                : [
                    { from: 'I very like my puppy', to: 'I adore my puppy / like him very much', tip: '修正中式语序，表达喜爱更地道' },
                    { from: 'run to me fastly', to: 'dash up to greet me joyfully', tip: '删掉错词 fastly，换用灵动动词 dash' },
                    { from: 'His eyes are big', to: 'His bright eyes sparkle with curiosity', tip: '加入神态动词，小狗一下子生动起来' }
                  ]
            }
          ]
        };
      }
      return {
        levelBadge,
        stageModules: [
          {
            key: 'checklist',
            title: '写话要素自检（防流水账）',
            items: [
              { label: '时间与生活场景', pass: true, note: '写明了放学回家、平时喂食等日常情景' },
              { label: '外形神态特点', pass: true, note: '抓住了毛色、圆圆的眼睛和短短的尾巴' },
              { label: '具体互动事件', pass: true, note: '舔腿、吃狗粮、追蝴蝶 3 个生活片段很真实' },
              { label: '规范书写无拼音', pass: typoCount === 0, note: typoCount ? `发现 ${typoCount} 处错别字或拼音代字，记得逐一订正` : '全篇书写规范工整' }
            ]
          },
          {
            key: 'wordUpgrades',
            title: '好词魔法替换（抄进积累本）',
            items: isCustom
              ? [
                  { from: '很开心 / 很好玩', to: '欢呼雀跃 / 兴高采烈', tip: '用具体神态动作把开心写出来' },
                  { from: '很快 / 走过来', to: '箭似的冲过来 / 狼吞虎咽', tip: '加入比喻或四字词语，画面瞬间立起来' }
                ]
              : [
                  { from: '它是黄色的', to: '像一团晒透阳光的小绒球', tip: '用触感+比喻描写颜色，一开篇就讨人喜欢' },
                  { from: '过来舔我的腿', to: '箭似的冲过来蹭着我的腿打转', tip: '“箭似的”写出小狗迫不及待的活泼劲儿' },
                  { from: '吃得很快', to: '埋着脑袋吃得狼吞虎咽', tip: '加上“埋着脑袋”和成语，吃相更可爱' }
                ]
          }
        ]
      };
    }

    if (tier === 'junior') {
      if (isEn) {
        return {
          levelBadge,
          stageModules: [
            {
              key: 'checklist',
              title: '文体与段落衔接诊断',
              items: [
                { label: '中心与要点聚焦', pass: true, note: '围绕宠物外貌、互动与情感展开，主题集中' },
                { label: '分段与连接词', pass: false, note: '目前一段到底，建议按“外貌—互动—情感”分 2–3 段并用 Besides / Whenever 串联' },
                { label: '时态与三单稳定性', pass: typoCount === 0, note: typoCount ? `需修正 ${typoCount} 处主谓一致及副词/语序扣分点` : '时态与主谓一致掌握稳固' }
              ]
            },
            {
              key: 'sentenceUpgrades',
              title: '句式升格实验室（简单句 → 复合句）',
              items: [
                {
                  tag: '定语从句 + 描写动词',
                  original: (firstImprove && firstImprove.original) || 'I has a yellow puppy. His eyes are big.',
                  upgraded: (firstImprove && firstImprove.polished) || 'I have a lovely golden puppy named Coco, whose bright eyes sparkle with curiosity.'
                },
                {
                  tag: '时间/因果从句连接',
                  original: (secondImprove && secondImprove.original) || 'Every day after school, he run to me fastly.',
                  upgraded: (secondImprove && secondImprove.polished) || 'Every afternoon after school, he dashes up to greet me joyfully whenever I step through the door.'
                }
              ]
            }
          ]
        };
      }
      return {
        levelBadge,
        stageModules: [
          {
            key: 'checklist',
            title: '篇章结构诊断（起承转合）',
            items: [
              { label: '开篇点题引人', pass: true, note: '交代了主角，但开篇略平，可加比喻或氛围定调' },
              { label: '主体详略与描写', pass: false, note: '“追蝴蝶”一段偏简略，可扩写动作神态与心理反应' },
              { label: '结尾照应与点睛', pass: false, note: '结尾“好朋友”较直白，建议紧扣温暖陪伴再作一句呼应' }
            ]
          },
          {
            key: 'sentenceUpgrades',
            title: '描写与修辞升格示范',
            items: [
              {
                tag: '比喻修辞 + 视觉触感',
                original: (firstImprove && firstImprove.original) || '我家有一只小狗，它是黄色的。',
                upgraded: (firstImprove && firstImprove.polished) || '我家有只暖融融的小黄狗，像一团晒透阳光的小绒球。'
              },
              {
                tag: '动作链条 + 拟人情趣',
                original: (secondImprove && secondImprove.original) || '每天放学回家，它都会过来舔我的腿。',
                upgraded: (secondImprove && secondImprove.polished) || '每天我放学刚踏进门，它就箭似的冲过来，软乎乎的身子蹭着我的腿打转。'
              }
            ]
          }
        ]
      };
    }

    // 高中 HKDSE 阶段 (s4 / s5 / s6)
    const isS6 = tier === 's6';
    const isS5 = tier === 's5';
    if (isEn) {
      const cScore = isS6 ? 4 : isS5 ? 4 : 5;
      const lScore = typoCount >= 3 ? (isS6 ? 2 : 3) : (isS6 ? 4 : 5);
      const oScore = isS6 ? 3 : isS5 ? 4 : 4;
      return {
        levelBadge,
        stageModules: [
          {
            key: 'rubricBreakdown',
            title: 'HKDSE Paper 2 (C / L / O) 分项估分',
            items: [
              { dim: 'Content 内容', score: cScore, max: 7, note: '要点交代清楚，但缺乏具体生活情境扩展与细节支撑（Elaboration）' },
              { dim: 'Language 语言', score: lScore, max: 7, note: typoCount ? `存在 ${typoCount} 处三单与 Chinglish 硬伤，句式以简单句为主，拉低 L 档位` : '语法基本准确，需增强高阶从句与地道搭配' },
              { dim: 'Organization 结构', score: oScore, max: 7, note: '尚未合理分段，缺少 Topic Sentence 与段间过渡衔接词' }
            ]
          },
          {
            key: 'calloutBox',
            title: '文体格式与语域体检（Format & Register）',
            badge: isS6 ? '5** 严苛语域把关' : 'Paper 2 体裁适配',
            points: [
              '语域自然度：避免 “very like” 式港式/中式直译及生造副词 “fastly”，叙述温情主题宜用 adore / cherish / companion 等自然表达。',
              isS6
                ? '受众与文体张力：若转为 DSE 常见 Speech / Article 写作，需开篇立意抓人（Hook），中段铺陈例证对比，结尾回应主题升华。'
                : '段落结构意识：按 “引入形象 → 典型场景 → 情感反思” 分段，每段以清晰 Topic Sentence 统领。'
            ]
          },
          {
            key: 'sentenceUpgrades',
            title: isS6 ? '5** 冲星句型改写示范' : 'Paper 2 高分句型改写',
            items: [
              {
                tag: 'Not only 倒装 + 定语/状语从句',
                original: 'His eyes are big and he have a short tail.',
                upgraded: 'Not only do his bright eyes sparkle with curiosity, but his fluffy tail also wags joyfully whenever he greets me.'
              },
              {
                tag: '非谓语分词 + 高阶动词替换',
                original: 'Every day after school, he run to me fastly and play with butterflies.',
                upgraded: 'Returning home each afternoon, I am always greeted by Coco dashing across the lawn in pursuit of colorful butterflies.'
              }
            ]
          }
        ]
      };
    }

    const contPct = isS6 ? 25 : isS5 ? 27 : 29;
    const exprPct = isS6 ? 17 : isS5 ? 19 : 21;
    const structPct = isS6 ? 12 : isS5 ? 13 : 14;
    const normPct = typoCount >= 5 ? 5 : 7;
    return {
      levelBadge,
      stageModules: [
        {
          key: 'rubricBreakdown',
          title: 'HKEAA 卷二四维分项估分（100分制）',
          items: [
            { dim: '内容 (40%)', score: contPct, max: 40, note: '叙事有真情实感，但选材停留在表层日常，缺少以小见大的个人感悟' },
            { dim: '表达 (30%)', score: exprPct, max: 30, note: '句式偏平直口语化，需融入精准动词、白描与整散错落句式' },
            { dim: '结构 (20%)', score: structPct, max: 20, note: '脉络清晰但段落层次与伏笔照应不足，结尾收束偏急' },
            { dim: '标点字体 (10%)', score: normPct, max: 10, note: typoCount ? `存在 ${typoCount} 处错别字及拼音漏字，考场会直接扣减规范分` : '字词与标点整体规范' }
          ]
        },
        {
          key: 'calloutBox',
          title: '审题立意与思辨拔高（冲刺上品关键）',
          badge: isS6 ? '对标上品立意深度' : '卷二立意进阶',
          points: [
            '立意升级路径：不要只停留在“小狗很可爱、是好朋友”，可借小狗无论晴雨在门口守候的细节，提炼至“默默陪伴给予少年成长勇气”的深层体悟。',
            isS6
              ? '含蓄留白收束：DSE 考评局上品忌直白口号式结尾，宜用物象（如夕阳下晃动的绒毛、门缝前的等待）收束全文，做到言有尽而意无穷。'
              : '伏笔与照应：开头点出的“黄色绒毛/摇尾巴”，可在结尾学业疲惫归家时再次呼应，增强篇章浑成感。'
          ]
        },
        {
          key: 'wordUpgrades',
          title: isS6 ? '5** 辞章词句升格库' : '卷二高分辞章示范',
          items: [
            { from: '它是黄色的，眼睛圆圆的', to: '像一团晒透午后阳光的小绒球，眸光清亮得仿佛盛着满院碎金', tip: '用通感与精炼白描替代直白交代，瞬间拔高「表达」档次' },
            { from: '小狗是我的好朋友', to: '岁月静默流淌，它以不言的守候，成了我少年归途里最温柔的灯火', tip: '以小见大抒情收束，摆脱浅白稚气感' }
          ]
        }
      ]
    };
  }

  Object.assign(Engine, {
    getActiveWritingContext,
    countEssayWords,
    buildDseFullReviewExtras
  });
})(window);
