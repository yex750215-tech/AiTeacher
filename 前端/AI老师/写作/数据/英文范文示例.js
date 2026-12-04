/**
 * 英文作文真实学生范文示例库（覆盖 小一 P1 / 小三 P3 / 小六 P6 / 中一 S1 / 中三 S3 / 中六 S6）
 * 严格对标《香港英文写作评分标准 P1–S6》，按真实学生写作水准与常见笔误编写。
 */
(function (global) {
  'use strict';

  const Engine = global.EssayEngine = global.EssayEngine || {};

  const MILESTONE_FALLBACK = {
    P1: 'P1', P2: 'P1',
    P3: 'P3', P4: 'P3',
    P5: 'P6', P6: 'P6',
    S1: 'S1', S2: 'S1',
    S3: 'S3', S4: 'S3',
    S5: 'S6', S6: 'S6'
  };

  const ENGLISH_STUDENT_DEMOS = {
    P1: {
      sampleId: 'sample_en_p1',
      title: 'My Dog',
      detectedGenre: 'guided_short',
      paragraphs: [
        'This is my cute dog. His name is Bobo.',
        'He is yellow and white. He have two big ears and a short tail.',
        'I like play with Bobo after school. We run on the grass in the park together.',
        'He is my good frend. I love Bobo very much!'
      ],
      typos: [
        { id: 'p1_t1', wrong: 'have', fix: 'has', category: 'grammar', severity: 'major', reason: '第三人称单数 He 作主语，要用 has 不用 have', matchText: 'have' },
        { id: 'p1_t2', wrong: 'play', fix: 'playing', category: 'grammar', severity: 'major', reason: 'like 后面接动词时常用 like playing 或 like to play', matchText: 'play' },
        { id: 'p1_t3', wrong: 'frend', fix: 'friend', category: 'spelling', severity: 'minor', reason: '拼写失误：friend 中间不要漏掉字母 i', matchText: 'frend' }
      ],
      sentences: [
        {
          id: 1,
          type: 'good',
          original: 'This is my cute dog. His name is Bobo.',
          tag: '句型规范 · 介绍清楚',
          suggestion: '用 This is... 与 His name is... 开头非常地道，句首大写和句末句号都很规范！',
          polished: 'This is my cute golden dog, and his name is Bobo.'
        },
        {
          id: 2,
          type: 'improve',
          original: 'He is yellow and white. He have two big ears and a short tail.',
          tag: '主谓一致纠错',
          suggestion: '能写出黄白毛色和短尾巴很棒！注意主语 He 是单数第三人称，要把 have 改成 has。',
          polished: 'He has soft yellow and white fur, two big ears, and a cute short tail.'
        },
        {
          id: 3,
          type: 'improve',
          original: 'I like play with Bobo after school.',
          tag: '动词搭配修正',
          suggestion: '注意 like 后面不能直接加动词原形 play，要改成 like playing 或 like to play！',
          polished: 'I like playing ball games with Bobo happily after school.'
        },
        {
          id: 4,
          type: 'good',
          original: 'We run on the grass in the park together.',
          tag: '地点状语完整 · 画面活泼',
          suggestion: '一句话清楚交代了在公园草地一起奔跑的地点和动作，语序很标准！',
          polished: 'We run cheerfully on the soft green grass in the park together.'
        },
        {
          id: 5,
          type: 'improve',
          original: 'He is my good frend. I love Bobo very much!',
          tag: '拼写纠错 · 真挚收尾',
          suggestion: '情感表达很真诚！记得把 frend 拼写改正为 friend（i-e 别写漏）。',
          polished: 'He is my best friend, and I love Bobo very much!'
        }
      ],
      polishedText:
        'This is my cute dog, and his name is Bobo. He has two big brown ears and a small black nose. I like playing with Bobo after school because he is my best friend.',
      polishHighlights: [
        {
          id: 1,
          title: '润色点1：用 and 合并短句，开篇更流畅',
          snippet: 'This is my cute dog, and his name is Bobo.',
          reason: '用并列连词 and 把原本两句简短介绍连在一起，再补上 cute 修饰小狗，一年级写话立刻更有完整感。'
        },
        {
          id: 2,
          title: '润色点2：修正 He has 三单与外形细节',
          snippet: 'He has two big brown ears and a small black nose.',
          reason: '把原句 He have 改正为第三人称单数 He has，并补充毛色 brown 与小黑鼻细节，画面更具体可爱。'
        },
        {
          id: 3,
          title: '润色点3：规范 like playing 与 friend 拼写',
          snippet: 'I like playing with Bobo after school because he is my best friend.',
          reason: '修正 like play→like playing、frend→friend，并用 because 合并结尾句，自然点出“放学后陪玩”的时间与原因。'
        }
      ],
      rawScores: { content: 3, language: 2, mechanics: 1 },
      rawNotes: {
        content: '全文 49 词写出 7 句完整相关信息（超出小一 3–5 句基础要求），介绍了小狗名字、毛色外貌、放学互动与公园草地奔跑。',
        language: '能用 This is / I like 等熟悉词汇写出简单句，但有 He have 与 like play 2 处语法错误，仍可清楚理解。',
        mechanics: '句首大写与句末标点规范，但出现 frend 1 处基础拼写失误。'
      },
      oneStrength: '能用 This is / His name is 等一年级核心句式写出 7 句意思清楚的句子，外形与互动细节完整。',
      nextStepGoal: '牢记 He has 的三单搭配、like playing 用法，并把 friend 拼写订正准确。',
      overallSections: [
        {
          tag: '定档综述',
          tone: 'blue',
          text: '全文共 49 词，总分 6/8 分（75%），分项表现：内容 3/3 · 语言 2/3 · 书写与拼写 1/2。'
        },
        {
          tag: '亮点剖析',
          tone: 'green',
          text: '紧扣“My Dog”写出小狗名字 Bobo、黄白毛色（yellow and white）、外形特征（two big ears and a short tail）及公园草地奔跑互动，信息完整明确；句首大写与句末标点均规范。'
        },
        {
          tag: '失分诊断',
          tone: 'amber',
          text: '共有 3 处一年级典型失误拉低了语言与拼写分：1）第三人称单数 He 后误用了 have（应为 has）；2）like 后接动词需用 playing 或 to play；3）friend 漏掉字母 i 写成了 frend。'
        },
        {
          tag: '升格路径',
          tone: 'indigo',
          text: '先订正上述 3 处高频基础错词，再尝试用 and 合并相邻短句并补充声音/动作小词，即可稳步迈向更高分！'
        }
      ],
      overallReview:
        '全文 49 词共写出 7 句完整句子，实得内容 3/3 分、语言 2/3 分、书写与拼写 1/2 分，总分 6/8 分（75%）。紧扣“My Dog”写出了名字 Bobo、黄白毛色、大耳朵与短尾巴及放学后草地奔跑，句首大写与句末标点规范。主要失分在于 He have→He has、like play→like playing 与 frend→friend 三处基础错误，订正后语言与拼写均可提分。',
      highlights: [
        {
          dimTag: '审题内容',
          title: '核心句型介绍清楚，信息要点完整',
          quote: 'This is my cute dog. His name is Bobo.',
          detail: '开篇使用一年级核心的 This is... 与 His name is... 句型交代宠物身份与名字，全篇 7 句均紧扣小狗展开。'
        },
        {
          dimTag: '书写规范',
          title: '大小写与句末标点意识良好',
          quote: 'He is my good frend.',
          detail: '虽有 frend 一处拼写失误，但全篇每句话句首字母均大写，句尾标点齐全，书写格式习惯良好。'
        }
      ],
      structureAnalysisItems: [
        {
          tag: '审题与内容',
          title: '信息要点完整度（内容 3/3）',
          status: '要点充足',
          warn: false,
          detail: '全文 49 词共 7 句，依次交代小狗名字、毛色、外形特征、放学玩耍、公园草地奔跑与喜爱之情，切题完整。'
        },
        {
          tag: '篇章脉络',
          title: '句子顺序与连贯性',
          status: '顺序自然',
          warn: false,
          detail: '按“介绍名字 → 外貌特征 → 互动场景 → 表达喜爱”自然推进，符合低年级观察顺序。'
        },
        {
          tag: '文体与语域',
          title: '基础句式与规范意识（语言 2/3 · 书写 1/2）',
          status: '3 处错词待修',
          warn: true,
          detail: '句子简短可理解，但主谓一致（He has）、动词搭配（like playing）与拼写（friend）存在明显扣分点。'
        }
      ],
      expressionUpgrades: [
        {
          tag: '主谓一致 + 句子衔接升级',
          original: 'He is yellow and white. He have two big ears and a short tail.',
          upgraded: 'He has soft yellow and white fur, two big ears, and a cute short tail.',
          tip: '把第三人称单数 have 改为 has，并用并列结构把毛色与五官连成更自然的一句。'
        },
        {
          tag: '动词搭配 + 动作副词',
          original: 'I like play with Bobo after school.',
          upgraded: 'I like playing ball games with Bobo happily after school.',
          tip: '记住 like playing 固定用法，并补充具体游戏内容与神态副词 happily。'
        },
        {
          tag: '拼写订正 + 情感词升级',
          original: 'He is my good frend.',
          upgraded: 'He is my best friend forever.',
          tip: '改正 friend 的拼写，并用 best friend 替代 good friend，喜爱之情更真切。'
        }
      ],
      suggestions: [
        {
          priority: '优先修正',
          title: '牢记 He / She + has 与 like playing 固定句式',
          detail: '每天朗读 3 遍“He has two big ears.”和“I like playing with Bobo.”，建立一年级三单和动名词的语感肌肉记忆。'
        },
        {
          priority: '拓展积累',
          title: '尝试用形容词给句子“添颜色”',
          detail: '下次写动物或人物时，试着在名词前加上颜色或大小词（如 a small yellow dog、bright eyes），让 3–5 句短文更出彩。'
        }
      ],
      accumulations: [
        { expr: 'He has + 颜色/特征（如 two big brown ears）', note: '介绍动物或人物外貌必备三单句型，注意用 has 不用 have。' },
        { expr: 'like playing with...（喜欢和……一起玩）', note: '表达日常爱好，like 后接动词-ing 形式。' },
        { expr: 'best friend / cute puppy（好朋友 / 可爱的小狗）', note: '替代单一的 good / dog，让低年级写话用词更生动。' }
      ]
    },

    P3: {
      sampleId: 'sample_en_p3',
      title: 'A Picnic in the Park',
      detectedGenre: 'story',
      paragraphs: [
        'Last Sunday, my family and I go to the park for a picnic. The weather was sunny and warm. We bring some sandwiches, sweet apples and orange juice in a big basket.',
        'After lunch, I play football with my dad on the green grass. My little sister drawed a picture of a tall tree and some colorful flowers. We was very happy and went home at five o\'clock.'
      ],
      typos: [
        { id: 'p3_t1', wrong: 'go', fix: 'went', category: 'grammar', severity: 'major', reason: 'Last Sunday 表示过去时间，go 要用过去式 went', matchText: 'go' },
        { id: 'p3_t2', wrong: 'bring', fix: 'brought', category: 'grammar', severity: 'major', reason: '一般过去时中，bring 的过去式是 brought', matchText: 'bring' },
        { id: 'p3_t3', wrong: 'play', fix: 'played', category: 'grammar', severity: 'major', reason: '过去发生的动作，规则动词 play 词尾要加 -ed', matchText: 'play' },
        { id: 'p3_t4', wrong: 'drawed', fix: 'drew', category: 'grammar', severity: 'major', reason: 'draw 是不规则动词，过去式是 drew 不是 drawed', matchText: 'drawed' },
        { id: 'p3_t5', wrong: 'was', fix: 'were', category: 'grammar', severity: 'major', reason: '主语 We 是复数，be 动词过去式要用 were', matchText: 'was', occurrence: 1 }
      ],
      sentences: [
        {
          id: 1,
          type: 'improve',
          original: 'Last Sunday, my family and I go to the park for a picnic.',
          tag: '过去时态起步校准',
          suggestion: '看到 Last Sunday 就要提醒自己全篇使用一般过去时！把 go 改成 went，句子就更准确了。',
          polished: 'Last Sunday, my family and I went to Victoria Park for a joyful picnic.'
        },
        {
          id: 2,
          type: 'good',
          original: 'The weather was sunny and warm.',
          tag: '景物烘托 · 时态正确',
          suggestion: 'be 动词过去式 was 用得很准确！还可以试着添上一句微风或蓝天让画面更美。',
          polished: 'The weather was sunny and warm with a gentle breeze blowing.'
        },
        {
          id: 3,
          type: 'improve',
          original: 'We bring some sandwiches, sweet apples and orange juice in a big basket.',
          tag: '不规则动词与食物描写',
          suggestion: '把 bring 改成过去式 brought，还可以加上形容词 tasty、fresh 让野餐食物更诱人。',
          polished: 'We brought tasty sandwiches, sweet apples, and fresh orange juice in a big picnic basket.'
        },
        {
          id: 4,
          type: 'improve',
          original: 'After lunch, I play football with my dad on the green grass.',
          tag: '规则动词加 -ed',
          suggestion: '用 After lunch 衔接时间顺序很好！记得把过去的动作 play 改成 played。',
          polished: 'After lunch, I played football excitedly with my dad on the soft green grass.'
        },
        {
          id: 5,
          type: 'good',
          original: 'My little sister drawed a picture of a tall tree and some colorful flowers.',
          tag: '生活细节丰富 · 修正不规则变化',
          suggestion: '能写出妹妹画高树与五颜六色的花很有画面感！记得 draw 的过去式是 drew 不是 drawed。',
          polished: 'My little sister drew a lovely picture of a tall tree and bright colorful flowers.'
        },
        {
          id: 6,
          type: 'improve',
          original: "We was very happy and went home at five o'clock.",
          tag: '复数主语 be 动词一致性',
          suggestion: '结尾清楚写出了回家时间；注意主语 We 是复数，所以要把 We was 改成 We were。',
          polished: "We were all very happy and went home together at five o'clock."
        }
      ],
      polishedText:
        'Last Sunday, my family and I went to Victoria Park for a joyful picnic. The weather was warm and sunny. We brought tasty sandwiches and fresh juice. After lunch, I played football excitedly with my dad, while my sister drew a lovely picture of a green tree. We all had a wonderful time together.',
      polishHighlights: [
        {
          id: 1,
          title: '润色点1：过去式 went 纠偏与形容词点睛',
          snippet: 'Last Sunday, my family and I went to Victoria Park for a joyful picnic.',
          reason: '将原句 go 改正为一般过去式 went，同时用具体地点 Victoria Park 与形容词 joyful 替代笼统表达，开篇更吸睛。'
        },
        {
          id: 2,
          title: '润色点2：补足感官美食词，修正 brought',
          snippet: 'We brought tasty sandwiches and fresh juice.',
          reason: '把原句 bring 修正为过去式 brought，并在食物前加入 tasty 与 fresh 修饰，让野餐画面更有生活质感。'
        },
        {
          id: 3,
          title: '润色点3：while 并列活动与不规则动词 drew',
          snippet: 'After lunch, I played football excitedly with my dad, while my sister drew a lovely picture of a green tree.',
          reason: '一次性修正 play→played 与 drawed→drew 两处过去式错点，并用 while 串联“我踢球”和“妹妹画树”两个同步场景，句式显著升级。'
        }
      ],
      rawScores: { content: 3, language: 1 },
      rawScoresByGrade: {
        P4: { content: 3, language: 1, organisation: 3 }
      },
      rawNotes: {
        content: '全文 68 词（高于 P3 建议 30–50 词），切题且有食物、踢球、妹妹画画与回家时间等支持细节，前后连贯。',
        language: '全文 68 词内连续出现 5 处一般过去时与主谓一致硬伤（go/bring/play/drawed/was），错误偏多，严格按 TSA 记 1/3 分。'
      },
      oneStrength: '全文 68 词切题连贯，清晰写出时间、晴暖天气、食物篮内容、饭后活动与回家时间等支持细节。',
      nextStepGoal: '集中攻克一般过去时规则与不规则动词变化（went / brought / played / drew / were），先消除时态硬伤。',
      overallSections: [
        {
          tag: '定档综述',
          tone: 'blue',
          text: '全文共 68 词，总分 4/6 分（得分率 67%），分项表现：内容 3/3 · 语言 1/3。'
        },
        {
          tag: '亮点剖析',
          tone: 'green',
          text: '短文清晰交代了时间（Last Sunday）、天气（sunny and warm）、野餐食物（sandwiches, sweet apples and orange juice）、饭后活动（踢足球、妹妹画高树和彩色花朵）及回家时间，还运用了 After lunch 连接，内容切题饱满。'
        },
        {
          tag: '失分诊断',
          tone: 'amber',
          text: '失分高度集中于一般过去时错误：全文仅 68 词却连续出现 go→went、bring→brought、play→played、drawed→drew、We was→We were 共 5 处动词硬伤，直接将语言维度拉低至 1/3 分。'
        },
        {
          tag: '升格路径',
          tone: 'indigo',
          text: '熟记小学高频不规则动词过去式（went / brought / drew / were），交卷前圈出每个谓语动词逐一核查过去时态，语言分即可由 1 分跃升至 3 分。'
        }
      ],
      overallReview:
        '全文共 68 词，按小三官方 TSA 框架实得内容 3/3 分、语言 1/3 分，总分 4/6 分（67%）。内容要素与支持细节非常扎实，但文首 Last Sunday 已锁定过去时间，后文仍连续出现 go、bring、play、drawed、We was 共 5 处动词时态硬伤，须重点强化过去时规则与不规则变化。',
      highlights: [
        {
          dimTag: '审题内容',
          title: '野餐食物与晴暖天气描写具体切题',
          quote: 'The weather was sunny and warm. We bring some sandwiches, sweet apples and orange juice in a big basket.',
          detail: '具体写出晴暖天气与大篮子里的三明治、甜苹果与橙汁，完全符合 P3 TSA“有支持细节且想法清楚”的 3 分内容标准。'
        },
        {
          dimTag: '篇章衔接',
          title: '善用时间连接词推进午后活动',
          quote: 'After lunch, I play football with my dad on the green grass.',
          detail: '以 Last Sunday 开篇、After lunch 承接下半段绿草地踢球与妹妹画画，两段顺序清楚连贯。'
        }
      ],
      structureAnalysisItems: [
        {
          tag: '审题与内容',
          title: 'P3 引导叙事要点覆盖（内容 3/3）',
          status: '切题满分',
          warn: false,
          detail: '全文 68 词，涵盖时间、人物、天气、食物、两项户外活动与五点回家收尾，细节充实。'
        },
        {
          tag: '篇章脉络',
          title: '段间过渡与时间推进',
          status: '连贯清楚',
          warn: false,
          detail: '第一段交代到达公园、天气与野餐食物，第二段用 After lunch 引出午后活动并总结感受，结构完整。'
        },
        {
          tag: '语言与规范',
          title: '一般过去时一致性（语言 1/3）',
          status: '5 处时态硬伤',
          warn: true,
          detail: '仅 The weather was sunny 与 went home 时态正确，其余 5 处谓语动词均出错（go/bring/play/drawed/was），严重制约语言分。'
        }
      ],
      expressionUpgrades: [
        {
          tag: '过去时校准 + 场景形容词',
          original: 'Last Sunday, my family and I go to the park for a picnic.',
          upgraded: 'Last Sunday, my family and I went to Victoria Park for a joyful picnic.',
          tip: '修正 go → went，把泛指 the park 具体化并加上 joyful，开篇更有画面感。'
        },
        {
          tag: '不规则动词 + 感官修饰',
          original: 'We bring some sandwiches, sweet apples and orange juice in a big basket.',
          upgraded: 'We brought tasty sandwiches, sweet apples, and fresh orange juice in a big picnic basket.',
          tip: '修正 bring → brought，并用 tasty、fresh 丰富野餐食物的味觉画面。'
        },
        {
          tag: '不规则动词 + 复数 be 动词校准',
          original: "My little sister drawed a picture of a tall tree and some colorful flowers. We was very happy and went home at five o'clock.",
          upgraded: "My little sister drew a lovely picture of a tall tree and bright flowers, and we were all very happy when we went home at five o'clock.",
          tip: '同步修正 drawed → drew 与 We was → We were 两处动词硬伤。'
        }
      ],
      suggestions: [
        {
          priority: '优先修正',
          title: '制作“周末记叙常用过去式卡片”逐词打卡',
          detail: '重点背熟 go–went、bring–brought、draw–drew、are–were、eat–ate 五组 P3 最高频不规则动词，写完 Last Sunday 题材后逐句划出动词检查。'
        },
        {
          priority: '表达提升',
          title: '给食物、天气和心情换上更鲜活的形容词',
          detail: '把 very happy 替换为 had a wonderful time，把 some sandwiches 改为 tasty sandwiches，可轻松在 TSA 语言维度冲击 3/3 满分。'
        }
      ],
      accumulations: [
        { expr: 'Last Sunday / After lunch / At last', note: '小三记叙文黄金时间线连接词，让段落衔接更自然。' },
        { expr: 'have a wonderful time / feel overjoyed', note: '比简单的 very happy 更地道地表达开心感受。' },
        { expr: 'tasty sandwiches / fresh juice / green trees', note: '用精准形容词丰富感官细节，提升内容生动度。' }
      ]
    },

    P6: {
      sampleId: 'sample_en_p6',
      title: 'A Special Bus Trip',
      detectedGenre: 'story',
      hasChinglish: true,
      paragraphs: [
        'Last Friday morning, I woke up a bit late and hurried to the bus stop as usual. When I got on the crowded bus, I searched my schoolbag and suddenly found that I forgot bring my wallet! My face turned red and I felt very nervous because there were many passengers waiting behind me.',
        'Just then, a kind old lady smiled at me and paid the bus fare for me without hesitation. I thanked her warmly. Although I promised to return back the money next time, but she just shook her head gently and told me to help others in need.',
        'This special bus trip taught me a meaningful lesson. A small act of kindness can really warm someone heart on a chilly morning.'
      ],
      typos: [
        { id: 'p6_t1', wrong: 'forgot bring', fix: 'forgot to bring', category: 'grammar', severity: 'major', reason: '表示“忘记做某事”需用 forget to do sth.，漏了不定式 to', matchText: 'forgot bring' },
        { id: 'p6_t2', wrong: 'return back', fix: 'return', category: 'collocation', severity: 'minor', reason: 'return 本身已含“归还”之意，不可与 back 重复连用（港式直译）', matchText: 'return back' },
        { id: 'p6_t3', wrong: 'but', fix: '删去 but', category: 'grammar', severity: 'major', reason: '英文中 Although 与 but 不能在同一句中同时使用（港式直译）', matchText: 'but' },
        { id: 'p6_t4', wrong: 'someone heart', fix: "someone's heart", category: 'punctuation', severity: 'minor', reason: '表示“某人的心”，不定代词 someone 后需加所有格 ’s', matchText: 'someone heart' }
      ],
      sentences: [
        {
          id: 1,
          type: 'good',
          original: 'Last Friday morning, I woke up a bit late and hurried to the bus stop as usual.',
          tag: '开篇交代时间与紧凑节奏',
          suggestion: 'woke up 与 hurried 两个动词准确交代了迟到赶车的紧张氛围，开篇自然入题！',
          polished: 'Last Friday morning, I overslept slightly and dashed to the bus stop in a hurry as usual.'
        },
        {
          id: 2,
          type: 'improve',
          original: 'When I got on the crowded bus, I searched my schoolbag and suddenly found that I forgot bring my wallet!',
          tag: '动词不定式搭配纠偏',
          suggestion: 'forgot 后面接动作要加 to（forgot to bring）；同时可用 realized 替代 found 让叙事更地道。',
          polished: 'When I got on the crowded bus, I searched my schoolbag anxiously and suddenly realized that I had forgotten to bring my wallet!'
        },
        {
          id: 3,
          type: 'good',
          original: 'My face turned red and I felt very nervous because there were many passengers waiting behind me.',
          tag: '神态与心理描写生动',
          suggestion: '用 face turned red 和 felt very nervous 配合后排乘客等待的场景，焦急尴尬感跃然纸上！',
          polished: 'My face flushed with embarrassment as a long queue of passengers stood waiting right behind me.'
        },
        {
          id: 4,
          type: 'good',
          original: 'Just then, a kind old lady smiled at me and paid the bus fare for me without hesitation.',
          tag: '过渡词与高频短语运用佳',
          suggestion: 'Just then 转折紧凑，without hesitation（毫不犹豫）用得准确又富有感情色彩。',
          polished: 'Just then, a kind-hearted elderly lady gave me a reassuring smile and paid my bus fare without hesitation.'
        },
        {
          id: 5,
          type: 'improve',
          original: 'I thanked her warmly.',
          tag: '扩写感恩动作细节',
          suggestion: '句子正确但偏短，可稍微补充表情或语气细节，让受助后的感激更真切。',
          polished: 'I breathed a sigh of relief and thanked her warmly with a grateful bow.'
        },
        {
          id: 6,
          type: 'improve',
          original: 'Although I promised to return back the money next time, but she just shook her head gently and told me to help others in need.',
          tag: '消除港式/中式冗余句式',
          suggestion: '小六高分必改雷区：1) return 不加 back；2) Although 和 but 只能留一个！',
          polished: 'Although I gratefully promised to pay her back next time, she gently shook her head and encouraged me to pass the kindness on.'
        },
        {
          id: 7,
          type: 'good',
          original: 'This special bus trip taught me a meaningful lesson. A small act of kindness can really warm someone heart on a chilly morning.',
          tag: '结尾点题升华 · 所有格订正',
          suggestion: '结尾点出“善举温暖人心”非常切题有力！记得把 someone heart 改成 someone’s heart。',
          polished: "This unforgettable bus trip taught me that even a small act of kindness can truly warm someone's heart."
        }
      ],
      polishedText:
        "Last Friday morning, I took a bus to school as usual. Suddenly, I realized that I had forgotten to bring my wallet! My face turned red with embarrassment because a long queue of passengers was waiting behind me.\nJust then, a kind-hearted elderly lady stepped forward and paid the bus fare for me. Although I gratefully promised to repay her next time, she simply shook her head with a gentle smile.\nThis unforgettable bus trip taught me a valuable lesson: even a tiny act of kindness can truly warm someone's heart.",
      polishHighlights: [
        {
          id: 1,
          title: '润色点1：修正 forgot to bring 与神态动作描写',
          snippet: 'Suddenly, I realized that I had forgotten to bring my wallet! My face turned red with embarrassment because a long queue of passengers was waiting behind me.',
          reason: '补充遗漏的不定式 to（forgotten to bring），并用“face turned red with embarrassment”替代平白的 very nervous，紧张感扑面而来。'
        },
        {
          id: 2,
          title: '润色点2：消除 Although...but 与 return back 冗余',
          snippet: 'Although I gratefully promised to repay her next time, she simply shook her head with a gentle smile.',
          reason: '彻底删除香港小学作文常见扣分点“Although...but”和“return back”，换用动词 repay，句意紧凑且地道自然。'
        },
        {
          id: 3,
          title: '润色点3：修正所有格与冒号点题收束',
          snippet: "This unforgettable bus trip taught me a valuable lesson: even a tiny act of kindness can truly warm someone's heart.",
          reason: '改正 someone heart 为 someone’s heart，并用冒号整合结尾两句，点题力量与 TSA 语言流畅度同步跃升。'
        }
      ],
      rawScores: { content: 3, language: 2 },
      rawScoresByGrade: {
        P5: { content: 3, language: 2, organisation: 3 }
      },
      rawNotes: {
        content: '全文 124 词（远超 40 词封顶线），情节有波折、有神态心理描写及温暖感悟，唯“道谢”环节略简略，按严谨考场记 3/4 分。',
        language: '能运用 when/because/although 连接，但存在 forgot bring、return back、Although...but 及 someone heart 共 4 处典型语法硬伤，记 2/3 分。'
      },
      oneStrength: '故事起承转合完整生动，用脸红紧张（face turned red / nervous）与温暖结尾呼应主题。',
      nextStepGoal: '重点消除香港小学常见语法扣分点：Although 不与 but 连用、return 不加 back、forget to do 及名词所有格。',
      overallSections: [
        {
          tag: '定档综述',
          tone: 'blue',
          text: '全文共 124 词，总分 5/7 分（得分率 71%），分项表现：内容 3/4 · 语言 2/3。'
        },
        {
          tag: '亮点剖析',
          tone: 'green',
          text: '故事“起承转合”完整：从上学搭巴士忘带钱包的紧张神态（face turned red、nervous），到老奶奶毫不犹豫代付车费的转折，再到结尾点出“微小善举温暖寒晨”的主题，情感真挚自然。'
        },
        {
          tag: '失分诊断',
          tone: 'amber',
          text: '扣分集中于 4 处香港小学生高频语法雷区：1）forget to bring 漏了不定式 to；2）return 已含“归还”之意，不可与 back 连用；3）Although 与 but 不能同句连用；4）someone’s heart 漏了所有格 ’s；此外“I thanked her warmly.”一句略显简略。'
        },
        {
          tag: '升格路径',
          tone: 'indigo',
          text: '逐一扫清上述 4 类港式语法冗余与所有格错误，并在致谢片段补写 1 句人物神态或简短对话，即可稳步向 7/7 满分靠拢。'
        }
      ],
      overallReview:
        '全文共 124 词，按小六官方 TSA 框架实得内容 3/4 分、语言 2/3 分，总分 5/7 分（71%）。故事起承转合完整、神态与心理描写自然；主要扣分在 forgot bring、return back、Although...but、someone heart 4 处语法错误，及受助道谢处铺陈略简。',
      highlights: [
        {
          dimTag: '审题内容',
          title: '情节波折完整，有神态与环境呼应',
          quote: 'My face turned red and I felt very nervous because there were many passengers waiting behind me.',
          detail: '通过“后面排着很多乘客”的环境压力烘托脸红紧张的心理，让后续老奶奶主动帮忙的转折显得顺理成章。'
        },
        {
          dimTag: '结尾升华',
          title: '紧扣标题点出感悟，收束温暖有力',
          quote: 'This special bus trip taught me a meaningful lesson.',
          detail: '末段自然呼应题目 A Special Bus Trip，并提炼出善举温暖人心的感悟，符合 P6 TSA 恰当总结的要求。'
        }
      ],
      structureAnalysisItems: [
        {
          tag: '审题与内容',
          title: '124 词充实度与细节支撑（内容 3/4）',
          status: '切题较实',
          warn: false,
          detail: '全文 124 词（远高于 40 词封顶线），起因、冲突、解决与感想四要素齐全；若在受助致谢段补充简短对话细节，内容可冲满分 4 分。'
        },
        {
          tag: '篇章脉络',
          title: '三段式起承转合布局',
          status: '过渡自然',
          warn: false,
          detail: '采用 Last Friday morning（突发状况）→ Just then（转折帮手）→ This special bus trip（总结感悟）三段结构，时间线顺畅。'
        },
        {
          tag: '语言与规范',
          title: '叙事语态与搭配准确度（语言 2/3）',
          status: '4 处硬伤待改',
          warn: true,
          detail: '受母语迁移影响出现 forgot bring、return back、Although...but 与 someone heart 4 处语法错误，须逐项订正。'
        }
      ],
      expressionUpgrades: [
        {
          tag: '不定式搭配 + 心理动词升级',
          original: 'When I got on the crowded bus, I searched my schoolbag and suddenly found that I forgot bring my wallet!',
          upgraded: 'When I got on the crowded bus, I searched my schoolbag anxiously and suddenly realized that I had forgotten to bring my wallet!',
          tip: '补齐 forgot to bring，并用 anxiously 与 realized 升级紧张气氛。'
        },
        {
          tag: '消除中式语法冗余',
          original: 'Although I promised to return back the money next time, but she just shook her head gently and told me to help others in need.',
          upgraded: 'Although I gratefully promised to pay her back next time, she gently shook her head and encouraged me to pass the kindness on.',
          tip: '删去多余的 but 与 back，换用 pay her back 与 pass the kindness on，句式紧凑地道。'
        },
        {
          tag: '名词所有格 + 感人收束',
          original: 'A small act of kindness can really warm someone heart on a chilly morning.',
          upgraded: "Even a tiny act of kindness can truly warm someone's heart on a chilly morning.",
          tip: "修正 someone's heart 所有格，并用 Even... truly... 增强结尾感染力。"
        }
      ],
      suggestions: [
        {
          priority: '优先修正',
          title: '自建“港式英文四大避坑清单”',
          detail: '考前重点排查：1）Although 不配 but；2）because 不配 so；3）return 不加 back；4）forget/remember to do sth. 不漏 to，及名词所有格 ’s。'
        },
        {
          priority: '细节深化',
          title: '丰满“受助道谢”关键一幕的动作与对话',
          detail: '第一段已有脸红和翻书包的生动刻画，第二段“I thanked her warmly.”偏短，可补充松一口气或鞠躬致谢的动作细节。'
        }
      ],
      accumulations: [
        { expr: 'a kind-hearted elderly lady / step forward', note: '替代简单的 kind old lady，使助人画面更具文学感。' },
        { expr: 'pay sb. back / repay her kindness', note: '地道表达“还钱/回报善意”，避免误用 return back。' },
        { expr: 'teach me a valuable lesson / warm one’s heart', note: '小学高年级记叙文结尾升华高频万能句块。' }
      ]
    },

    S1: {
      sampleId: 'sample_en_s1',
      title: 'An Email to My Cousin',
      detectedGenre: 'informal_letter_email',
      paragraphs: [
        'Dear Leo,',
        'How are you? I am writing to share my new secondary school life with you. Everything here is fresh and exciting, although the homework is much more than before and we have eight lessons every day.',
        'Last week, I joined in the English Drama Club with my new deskmate Tom. At first, I was too shy to speak loudly on stage because I worried my pronunciation was not good enough. However, our senior students encouraged me patiently after every rehearsal. Now, I am very interested on acting and made two close friends there. We even plan to perform a short play for the school open day next month!',
        'After school, I usually spend half an hour revising vocabulary in the library before taking the MTR home. Even though I feel a bit tired sometimes, I really enjoy the lively campus atmosphere.',
        'By the way, how is your basketball team going this term? Did you win the inter-school match last weekend? I am looking forward to hear from you soon.',
        'Best wishes,',
        'Chris'
      ],
      typos: [
        { id: 's1_t1', wrong: 'joined in', fix: 'joined', category: 'collocation', severity: 'minor', reason: '表示“加入某个社团/组织”直接用及物动词 join，不加 in', matchText: 'joined in' },
        { id: 's1_t2', wrong: 'interested on', fix: 'interested in', category: 'collocation', severity: 'minor', reason: '固定搭配为 be interested in（对……感兴趣），不用 on', matchText: 'interested on' },
        { id: 's1_t3', wrong: 'to hear', fix: 'to hearing', category: 'grammar', severity: 'major', reason: 'look forward to 中的 to 是介词，后面须接动名词 hearing', matchText: 'to hear' }
      ],
      sentences: [
        {
          id: 1,
          type: 'good',
          original: 'How are you? I am writing to share my new secondary school life with you.',
          tag: '电邮寒暄 · 目的明确',
          suggestion: '标准亲切的开篇寒暄后立即说明写信目的，非常符合初中非正式电邮的礼仪与语域！',
          polished: 'How have you been lately? I am writing to share a glimpse of my exciting new secondary school life with you.'
        },
        {
          id: 2,
          type: 'improve',
          original: 'Everything here is fresh and exciting, although the homework is much more than before and we have eight lessons every day.',
          tag: '不可数名词修饰优化',
          suggestion: 'homework 为不可数名词，表达“功课繁重”用 the workload is much heavier 比 homework is much more 更地道。',
          polished: 'Everything here feels fresh and exciting, although the workload is much heavier than in primary school.'
        },
        {
          id: 3,
          type: 'improve',
          original: 'Last week, I joined in the English Drama Club with my new deskmate Tom.',
          tag: '及物动词 join 搭配纠错',
          suggestion: '表示“加入某社团/组织”直接用 joined the English Drama Club，无需多余的介词 in！',
          polished: 'Last week, I joined the English Drama Club together with my new deskmate Tom.'
        },
        {
          id: 4,
          type: 'good',
          original: 'At first, I was too shy to speak loudly on stage because I worried my pronunciation was not good enough.',
          tag: 'too...to 句型与心理原因',
          suggestion: '运用 too...to 结构自然道出初登舞台的羞怯与顾虑，因果逻辑顺畅清晰！',
          polished: 'At first, I was too nervous to project my voice on stage because I worried about my pronunciation.'
        },
        {
          id: 5,
          type: 'improve',
          original: 'Now, I am very interested on acting and made two close friends there.',
          tag: '介词搭配与时态校准',
          suggestion: '记得将 interested on 改为 interested in；后半句可用现在完成时 have made 体现至今的收获。',
          polished: 'Now, I am genuinely interested in acting and have already made two close friends there.'
        },
        {
          id: 6,
          type: 'good',
          original: 'After school, I usually spend half an hour revising vocabulary in the library before taking the MTR home.',
          tag: 'spend...doing 地道表达',
          suggestion: 'spend time doing sth. 与 before doing 连接日常放学动线，自然充实且富有生活气息！',
          polished: 'After school, I usually spend half an hour revising vocabulary in the library before heading home by MTR.'
        },
        {
          id: 7,
          type: 'improve',
          original: 'By the way, how is your basketball team going this term? Did you win the inter-school match last weekend? I am looking forward to hear from you soon.',
          tag: '电邮结尾 · 介词 to 纠偏',
          suggestion: '问候表弟近况与校际比赛、语气亲切自然！注意 look forward to 后接动名词 hearing，把 to hear 改为 to hearing。',
          polished: 'By the way, how is your basketball team doing this term? I look forward to hearing all about your recent matches soon.'
        }
      ],
      polishedText:
        'Dear Leo,\nHow have you been? I am writing to share my new secondary school life with you. Everything here feels fresh and exciting, although the workload is much heavier than in primary school.\nLast week, I joined the English Drama Club. At first, I felt too nervous to speak on stage because I worried about my pronunciation. However, the senior students encouraged me patiently. Now I am genuinely interested in acting and have made two close friends there.\nBy the way, how is your basketball team doing? I look forward to hearing from you soon.\nBest wishes,\nChris',
      polishHighlights: [
        {
          id: 1,
          title: '润色点1：升级地道开篇问候与 workload 搭配',
          snippet: 'How have you been? I am writing to share my new secondary school life with you. Everything here feels fresh and exciting, although the workload is much heavier than in primary school.',
          reason: '用亲友电邮高频问候“How have you been?”开篇，并用“the workload is much heavier”替代中式搭配 homework is much more。'
        },
        {
          id: 2,
          title: '润色点2：修正 joined / interested in 与并列完成时',
          snippet: 'Last week, I joined the English Drama Club.',
          reason: '删去多余介词 in（joined the club），后文同步将 interested on 改正为 interested in 并改用 have made 凸显至今交友成果。'
        },
        {
          id: 3,
          title: '润色点3：修正 look forward to + V-ing 经典电邮收尾',
          snippet: 'By the way, how is your basketball team doing? I look forward to hearing from you soon.',
          reason: '把原句 to hear 改正为动名词 to hearing，并用 doing 替换口语化 going，完美契合 S1 非正式电邮语域。'
        }
      ],
      rawScores: { content: 3, language: 2, organisation: 3, features: 4 },
      rawNotes: {
        content: '全文 174 词（远超 S1 80 词门槛），围绕中学功课、话剧社转变、放学图书馆温习与问候表弟展开，要点较充实但话剧社排练画面仍可更具体（3/4）。',
        language: '能使用 although、because、too...to 等句型，但有 joined in、interested on、to hear 3 处典型介词与动名词误用及 homework is much more 中式表达，按严谨标准记 2/4 分。',
        organisation: '按问候—话剧社—放学日常—结尾问候分 4 个主体段，使用 At first / However / By the way 连接，结构清楚（3/4）。',
        features: '称呼、署名、亲友问候与非正式电邮语气完整得体（4/4）。'
      },
      oneStrength: '非正式电邮格式与亲友问候语气完整自然，段落清晰且紧扣升中适应体验。',
      nextStepGoal: '巩固初中高频介词与动名词搭配（join + 组织、be interested in、look forward to + V-ing），将语言分由 2 分提至 3–4 分。',
      overallSections: [
        {
          tag: '定档综述',
          tone: 'blue',
          text: '全文共 174 词（共 2 页），总分 12/16 分（得分率 75%），分项表现：内容 3/4 · 语言 2/4 · 组织 3/4 · 文体特征 4/4。'
        },
        {
          tag: '亮点剖析',
          tone: 'green',
          text: '电邮称呼（Dear Leo）、亲切寒暄、问候表弟校际篮球赛与署名（Best wishes, Chris）完全符合非正式电邮文体；主体段生动写出加入英文话剧社从“害羞不敢大声念台词”到计划下月开放日登台的转变。'
        },
        {
          tag: '失分诊断',
          tone: 'amber',
          text: '语言准确度是主要扣分项，出现 3 处初中高频介词与动名词硬伤：joined in 应为及物动词 joined；interested on 应为 interested in；look forward to 后须接动名词 hearing；另 homework is much more 属中式搭配（宜用 workload is much heavier）。'
        },
        {
          tag: '升格路径',
          tone: 'indigo',
          text: '订正上述 3 处介词搭配与不可数名词修饰问题，并微调第三段与前段的衔接过渡，语言与组织即可同步提升。'
        }
      ],
      overallReview:
        '全文共 174 词，实得内容 3/4、语言 2/4、组织 3/4、文体特征 4/4，总分 12/16 分（75%）。电邮格式与亲友语气完整得体，内容紧扣升中适应与话剧社成长；主要扣分在 joined in、interested on、to hear 三处介词/动名词硬伤及 homework is much more 中式搭配。',
      highlights: [
        {
          dimTag: '文体特征',
          title: '非正式电邮格式与受众语气完全契合',
          quote: 'By the way, how is your basketball team going this term? Did you win the inter-school match last weekend? I am looking forward to hear from you soon.',
          detail: '称呼、By the way 过渡提问表弟篮球赛近况及 Best wishes 结尾署名一气呵成（注意修正末尾 to hear→to hearing），充分体现亲友电邮的自然语域。'
        },
        {
          dimTag: '审题内容',
          title: '紧扣升中适应心理变化，经历具体真实',
          quote: 'At first, I was too shy to speak loudly on stage because I worried my pronunciation was not good enough.',
          detail: '具体写出初登话剧社舞台因担心发音而羞怯的真实心理，为后文在高年级同学鼓励下进步做好铺垫。'
        }
      ],
      structureAnalysisItems: [
        {
          tag: '审题与内容',
          title: '校园适应主题与细节展开（内容 3/4）',
          status: '要点较实',
          warn: false,
          detail: '全文 174 词（远过 80 词门槛），涵盖中学功课、英文话剧社、放学图书馆温习及关切表弟四部分内容；若补充一句排练具体趣事，内容可冲满分。'
        },
        {
          tag: '篇章脉络',
          title: '四段式电邮衔接逻辑（组织 3/4）',
          status: '结构清楚',
          warn: false,
          detail: '使用 At first / However / Now / After school / By the way 串联各段，唯第三段“放学搭港铁回家”与前段话剧社衔接可加一过渡句。'
        },
        {
          tag: '语言与规范',
          title: '亲友电邮格式与介词准确度（语言 2/4 · 文体 4/4）',
          status: '3 处介词硬伤',
          warn: true,
          detail: '非正式电邮格式规范完整，但 joined in / interested on / to hear 三处固定搭配错误明显拉低语言得分。'
        }
      ],
      expressionUpgrades: [
        {
          tag: '不可数名词搭配升级',
          original: 'Everything here is fresh and exciting, although the homework is much more than before and we have eight lessons every day.',
          upgraded: 'Everything here feels fresh and exciting, although the workload is much heavier than in primary school with eight lessons every day.',
          tip: '用 the workload is much heavier 替换中式的 homework is much more，表达更地道精准。'
        },
        {
          tag: '介词搭配 + 时态升级',
          original: 'Now, I am very interested on acting and made two close friends there.',
          upgraded: 'Now I am keenly interested in acting and have already made two close friends there.',
          tip: '改 interested on → interested in，并用现在完成时 have made 体现入校以来的收获。'
        },
        {
          tag: '固定搭配与电邮收尾',
          original: 'I am looking forward to hear from you soon.',
          upgraded: 'I look forward to hearing all about your recent matches soon.',
          tip: '修正 look forward to + 动名词 hearing，并具体回扣前文的篮球队话题。'
        }
      ],
      suggestions: [
        {
          priority: '优先修正',
          title: '整理初中必背“易错介词固定搭配表”',
          detail: '重点辨析：join + 组织（不加 in）、be interested in（不用 on）、look forward to + V-ing（to 是介词），先将语言维度由 2/4 提至 3–4/4。'
        },
        {
          priority: '细节深化',
          title: '补写一处排练具体片段以冲击内容满分',
          detail: '正文 174 词篇幅已足够，提分重点不在拉长字数，而在为话剧社排练补充 1 句具体角色或台词互动，让段落更有画面感。'
        }
      ],
      accumulations: [
        { expr: 'heavy workload / adapt to secondary school life', note: '升中校园话题高频地道表达，替代单一的 much homework。' },
        { expr: 'be keenly interested in + V-ing / N.', note: '表达浓厚兴趣的准确搭配，避免误用介词 on。' },
        { expr: 'look forward to hearing from you', note: '书信/电邮结尾必备黄金句型，牢记 to 后接动名词。' }
      ]
    },

    S3: {
      sampleId: 'sample_en_s3',
      title: 'Speech: Say No to Plastic Bags',
      detectedGenre: 'speech',
      paragraphs: [
        'Good morning, Principal, teachers and fellow students. Have you ever noticed how full the rubbish bins in our playground become right after lunchtime? Today, I would like to talk about reducing single-use plastic bags at school.',
        'Every day, hundreds of plastic bags and drink sleeves are thrown away on our campus. Since plastic takes centuries to break down, this convenient habit causes a serious pollutions to our oceans, beaches and marine wildlife. What is worse, burning plastic waste releases harmful gases into the air we breathe.',
        'Actually, changing this situation is much simpler than we think. First, we should bring our own reusable bag when buying snacks or stationery at the tuck shop. Second, the school canteen can offer a small discount to students who bring their own lunch boxes and water bottles. Third, our Student Union can set up a "Green Friday" corner to remind classmates about eco-friendly habits. These practical steps are easy to follow and cost nothing.',
        'In conclusion, protecting the environment starts from small daily choices rather than grand speeches. Let us taking action together from today onwards to build a cleaner, greener campus for everyone. Thank you for listening.'
      ],
      typos: [
        { id: 's3_t1', wrong: 'a serious pollutions', fix: 'serious pollution', category: 'grammar', severity: 'major', reason: 'pollution 为不可数名词，不能加不定冠词 a 或复数词尾 -s', matchText: 'a serious pollutions' },
        { id: 's3_t2', wrong: 'reusable bag', fix: 'reusable bags', category: 'grammar', severity: 'minor', reason: 'our own 后泛指大家各自的环保袋，可数名词宜用复数 bags', matchText: 'reusable bag' },
        { id: 's3_t3', wrong: 'taking', fix: 'take', category: 'grammar', severity: 'major', reason: '使役动词结构 Let us + 动词原形（take action），不可用动名词', matchText: 'taking' }
      ],
      sentences: [
        {
          id: 1,
          type: 'good',
          original: 'Have you ever noticed how full the rubbish bins in our playground become right after lunchtime? Today, I would like to talk about reducing single-use plastic bags at school.',
          tag: '演讲设问开篇 · 点题鲜明',
          suggestion: '以校园操场垃圾桶设问切入主题，现场代入感极强，完全符合中三 TSA 演讲稿受众意识！',
          polished: 'Have you ever noticed how quickly our playground bins overflow right after lunch? Today, I would like to urge everyone to cut down on single-use plastic bags.'
        },
        {
          id: 2,
          type: 'good',
          original: 'Every day, hundreds of plastic bags and drink sleeves are thrown away on our campus.',
          tag: '被动语态与具体例证',
          suggestion: '以 hundreds of... 配合被动语态 are thrown away 量化校园浪费现象，说服力立刻提升！',
          polished: 'Every single day, hundreds of plastic bags and drink sleeves are discarded needlessly on our campus.'
        },
        {
          id: 3,
          type: 'improve',
          original: 'Since plastic takes centuries to break down, this convenient habit causes a serious pollutions to our oceans, beaches and marine wildlife.',
          tag: '不可数名词准确度修正',
          suggestion: 'Since 因果从句用得很棒！但 pollution 是不可数名词，去掉 a 和 s；此外 poses a serious threat to 更精准地道。',
          polished: 'Since plastic takes centuries to decompose, this wasteful habit poses a serious threat to our oceans, beaches, and marine wildlife.'
        },
        {
          id: 4,
          type: 'good',
          original: 'What is worse, burning plastic waste releases harmful gases into the air we breathe.',
          tag: '递进衔接与定语从句',
          suggestion: '用 What is worse 层层推进危害论证，末尾定语从句 the air we breathe 贴近生活，唤醒听众共鸣！',
          polished: 'What is worse, incinerating plastic waste releases toxic fumes straight into the air we breathe every day.'
        },
        {
          id: 5,
          type: 'improve',
          original: 'First, we should bring our own reusable bag when buying snacks or stationery at the tuck shop.',
          tag: '名词单复数一致性修正',
          suggestion: '主语是复数 we，对应的随身环保袋应使用复数 reusable bags；when buying 分词省去主语非常简练。',
          polished: 'First, we should carry our own reusable bags whenever buying snacks or stationery at the tuck shop.'
        },
        {
          id: 6,
          type: 'good',
          original: 'Second, the school canteen can offer a small discount to students who bring their own lunch boxes and water bottles.',
          tag: '可行性措施 + who 定语从句',
          suggestion: '不仅提出倡议，更从校方奖励机制角度给出可落地举措，逻辑周全且句式自然！',
          polished: 'Second, the school canteen could offer a modest discount to students who bring their own lunch boxes and water bottles.'
        },
        {
          id: 7,
          type: 'improve',
          original: 'Let us taking action together from today onwards to build a cleaner, greener campus for everyone. Thank you for listening.',
          tag: '祈使句语法修正 · 呼吁收尾',
          suggestion: 'Let us 后必须接动词原形 take！修改后即成非常标准的演讲收尾号召句。',
          polished: 'Let us take immediate action together from today onwards to build a cleaner, greener campus for everyone. Thank you for listening.'
        }
      ],
      polishedText:
        'Good morning, Principal, teachers and fellow students. Today, I would like to urge everyone to cut down on single-use plastic bags at school.\nEvery day, hundreds of plastic bags are discarded after lunch. Since plastic takes centuries to decompose, this wasteful habit poses a serious threat to our oceans and marine wildlife.\nFortunately, making a change is simple. First, we can carry our own reusable bags whenever we buy snacks. Second, the school canteen could offer a small discount to students who bring their own lunch boxes. Both measures are practical and effortless.\nIn conclusion, protecting the environment starts with small daily choices. Let us take immediate action together to build a greener campus. Thank you for listening.',
      polishHighlights: [
        {
          id: 1,
          title: '润色点1：增强演讲劝导语气（urge / cut down on）',
          snippet: 'Today, I would like to urge everyone to cut down on single-use plastic bags at school.',
          reason: '用 urge everyone to cut down on 替代平淡的 talk about reducing，开篇即树立呼吁全体同学行动的演讲感染力。'
        },
        {
          id: 2,
          title: '润色点2：修正不可数名词 pollution 并升级高频环保词伙',
          snippet: 'Since plastic takes centuries to decompose, this wasteful habit poses a serious threat to our oceans and marine wildlife.',
          reason: '消除 a serious pollutions 语法错误，升级使用 decompose（降解）与 poses a serious threat to（构成严重威胁），语言档次直达 S3 满分。'
        },
        {
          id: 3,
          title: '润色点3：修正 reusable bags 复数与 Let us 祈使句原形',
          snippet: 'Protecting the environment starts with small daily choices. Let us take immediate action together to build a greener campus.',
          reason: '将 starts from 改为地道搭配 starts with，修正 Let us taking 为 Let us take immediate action，演讲收尾铿锵有力。'
        }
      ],
      rawScores: { content: 3, language: 2, organisation: 3, features: 4 },
      rawScoresByGrade: {
        S4: { content: 4, language: 3, organisation: 4 }
      },
      rawNotes: {
        content: '全文 194 词（远超 TSA 100 词门槛），问题现状、生态危害与三条校园措施均切题具体，唯部分措施预期成效未再展开（3/4）。',
        language: '能使用被动语态、定语从句（who bring their own lunch boxes）与因果从句，但出现 a serious pollutions、reusable bag 单复数、Let us taking 及 starts from 搭配失误，按严谨标准记 2/4 分。',
        organisation: '开场设问—危害—三条措施—呼吁四段分明，First / Second / Third / In conclusion 衔接清楚，唯首句设问后与“Actually”转折略显常规（3/4）。',
        features: '具备完整的校内演讲称呼、开篇互动设问、呼吁口吻与致谢收尾（4/4）。'
      },
      oneStrength: '演讲稿格式与受众互动意识极佳，以午饭后操场垃圾桶设问开篇，并提出自带环保袋、饭堂折扣与“Green Friday”三条校园落地措施。',
      nextStepGoal: '严查不可数名词（pollution）、单复数一致性（reusable bags）与祈使句原形（Let us take action），优先将语言维度由 2/4 提至 3–4/4。',
      overallSections: [
        {
          tag: '定档综述',
          tone: 'blue',
          text: '全文共 194 词（共 2 页），总分 12/16 分（得分率 75%），分项表现：内容 3/4 · 语言 2/4 · 组织 3/4 · 文体特征 4/4。'
        },
        {
          tag: '亮点剖析',
          tone: 'green',
          text: '校内演讲称呼、午饭后垃圾桶设问互动与致谢收尾规范得体；采用“现象危害—三条校园举措—呼吁总结”四段布局，运用被动语态、Since 从句与定语从句，且饭堂自带餐盒折扣与 Green Friday 建议具体可行。'
        },
        {
          tag: '失分诊断',
          tone: 'amber',
          text: '语言准确度拉低总分，实检 3 处语法硬伤：1）pollution 为不可数名词，错写为 a serious pollutions；2）our own 后泛指大家各自的环保袋宜用复数 reusable bags；3）祈使句 Let us 后误接动名词 taking（须用原形 take）；另 starts from 改为 starts with 更地道。'
        },
        {
          tag: '升格路径',
          tone: 'indigo',
          text: '扫清不可数名词、单复数与使役动词原形错误，并把开篇 talk about 升格为更具说服力的演讲呼吁句式，语言与内容均可再上一档。'
        }
      ],
      overallReview:
        '全文共 194 词，按中三官方 TSA 框架实得内容 3/4、语言 2/4、组织 3/4、文体特征 4/4，总分 12/16 分（75%）。演讲称呼、设问互动与三条校园减塑举措扎实落地；但 a serious pollutions、reusable bag 单复数及 Let us taking 3 处硬伤制约了语言高分，订正后可显著提档。',
      highlights: [
        {
          dimTag: '文体特征',
          title: '演讲稿称呼规范、开篇设问互动感鲜明',
          quote: 'Good morning, Principal, teachers and fellow students. Have you ever noticed how full the rubbish bins in our playground become right after lunchtime? Today, I would like to talk about reducing single-use plastic bags at school.',
          detail: '开场称呼涵盖全校听众并紧扣校园午饭后垃圾桶发问，末尾以 Thank you for listening 收束，完全契合 S3 TSA 演讲文体满分标准。'
        },
        {
          dimTag: '审题与句式',
          title: '建议具体落地，且善用定语从句',
          quote: 'Second, the school canteen can offer a small discount to students who bring their own lunch boxes and water bottles.',
          detail: '校园减塑方案贴近学生日常、易于执行；同时自然运用了 who 引导的定语从句，句式较有层次。'
        }
      ],
      structureAnalysisItems: [
        {
          tag: '审题与内容',
          title: '194 词达标与三条校园举措覆盖（内容 3/4）',
          status: '切题较实',
          warn: false,
          detail: '全文 194 词稳过 S3 TSA 100 词下限，清晰阐述危害与三条校园措施；若进一步说明推行后的减塑效果或可行细节，内容可冲满分 4/4。'
        },
        {
          tag: '篇章脉络',
          title: '四段递进与衔接词运用（组织 3/4）',
          status: '结构清楚',
          warn: false,
          detail: '开篇设问 → 危害分析 → First / Second / Third 分点建议 → In conclusion 收束，逻辑清晰；可把过渡词 Actually 升级为更具演讲节奏的 Fortunately。'
        },
        {
          tag: '语言与规范',
          title: '演讲语域与语法准确度（语言 2/4 · 文体 4/4）',
          status: '3 处语法硬伤',
          warn: true,
          detail: '演讲口吻得体有互动感，但不可数名词 a serious pollutions、复数 bags 及 Let us + 原形动词 take 3 处硬伤直接制约语言档次。'
        }
      ],
      expressionUpgrades: [
        {
          tag: '演讲呼吁语气升级',
          original: 'Today, I would like to talk about reducing single-use plastic bags at school.',
          upgraded: 'Today, I would like to urge everyone to cut down on single-use plastic bags on campus.',
          tip: '前句已有精彩的操场垃圾桶设问，此处用 urge everyone to cut down on 替代平淡的 talk about reducing，劝导张力更强。'
        },
        {
          tag: '不可数名词修正 + 高阶动词短语',
          original: 'Since plastic takes centuries to break down, this convenient habit causes a serious pollutions to our oceans, beaches and marine wildlife.',
          upgraded: 'Since plastic takes centuries to decompose, this wasteful habit poses a serious threat to our oceans, beaches, and marine wildlife.',
          tip: '去掉 pollution 前的 a 和复数 s，用 decompose 与 poses a serious threat to 替代平白词汇。'
        },
        {
          tag: '祈使句校准 + 收束凝练',
          original: 'Let us taking action together from today onwards to build a cleaner, greener campus for everyone. Thank you for listening.',
          upgraded: 'Let us take immediate action together from today onwards to build a cleaner, greener campus for everyone. Thank you for listening.',
          tip: '修正 Let us take action（不可用 taking），并用 immediate action 增强演讲号召力。'
        }
      ],
      suggestions: [
        {
          priority: '优先修正',
          title: '专项排查不可数名词与使役动词原形结构',
          detail: '重点记忆 pollution / advice / information / rubbish 等不可数名词不加 a/-s；牢记 Let us + V 原形（take action）的祈使句结构，并注意 starts with 介词搭配。'
        },
        {
          priority: '论证深化',
          title: '为校园建议补充简短成效预期以冲刺高阶',
          detail: '开篇设问与三条措施已具雏形，升入高中 S4–S6 时可补充“推行后预计如何减少浪费/培养习惯”的效果推演，让说服力更进一步。'
        }
      ],
      accumulations: [
        { expr: 'pose a serious threat to...（对……构成严重威胁）', note: '环保与社会议题高频高分搭配，比 cause pollution 更具书面张力。' },
        { expr: 'take immediate action / cut down on single-use plastics', note: '演讲稿呼吁段必备精准动宾词组，替代简单的 do something。' },
        { expr: 'starts with small daily choices（从日常小选择做起）', note: '注意介词用 with 而非 from，结尾升华自然有力。' }
      ]
    },

    S6: {
      sampleId: 'sample_en_s6',
      title: 'Should Students Rely on AI Tools for Homework?',
      detectedGenre: 'argumentative',
      hasChinglish: true,
      hasFormulaicLinkers: true,
      paragraphs: [
        'Nowadays, artificial intelligence tools have become increasingly popular among secondary students in Hong Kong. From drafting outlines to solving tricky mathematics problems, generative chatbots seem to be everywhere on our study desks. While some educators worry that AI encourages academic dishonesty, I believe it can serve as a valuable learning partner if used responsibly.',
        'On one hand, AI offers instant, tailored explanations when students struggle with difficult concepts at home. Instead of waiting helplessly until the next school day, learners can receive step-by-step guidance on physics equations or English grammar and revise far more efficiently. Moreover, for shy students who hesitate to raise their hands in class, an AI tutor provides a judgement-free space to ask follow-up questions repeatedly. This personalized support is especially helpful for DSE candidates preparing for demanding public examinations.',
        'On the other hand, we cannot ignore the potential drawbacks of unchecked usage. Despite AI is convenient, over-reliance on generated answers may deprive students the chance to think independently. When argumentative essays or laboratory reflections are copied directly, students fail to develop their own writing voice and lack of critical thinking skills. Over time, such shortcuts weaken their resilience when facing unfamiliar questions in a closed-book exam hall where digital tools are strictly prohibited.',
        'To strike a healthy balance, schools should teach students how to use AI ethically, such as treating it as an interactive tutor rather than a shortcut. For instance, teachers can design assignments that require learners to compare AI drafts against their own reasoning and cite any prompts used. Meanwhile, students themselves must cultivate self-discipline by attempting every problem independently first. Only with proper guidance can technology truly empower our learning instead of replacing our own intellectual effort.'
      ],
      typos: [
        { id: 's6_t1', wrong: 'Despite AI is convenient', fix: 'Although AI is convenient', category: 'grammar', severity: 'major', reason: 'Despite 为介词，不能直接引导完整从句；接从句须用 Although / Even though', matchText: 'Despite AI is convenient' },
        { id: 's6_t2', wrong: 'deprive students the chance', fix: 'deprive students of the chance', category: 'collocation', severity: 'major', reason: '固定搭配为 deprive sb. of sth.（剥夺某人某机会），不可遗漏介词 of', matchText: 'deprive students the chance' },
        { id: 's6_t3', wrong: 'lack of critical', fix: 'lack critical', category: 'grammar', severity: 'major', reason: '此处与 fail to 并列作谓语动词，及物动词 lack 直接接宾语，不加 of（港式常见错误）', matchText: 'lack of critical' }
      ],
      sentences: [
        {
          id: 1,
          type: 'good',
          original: 'While some educators worry that AI encourages academic dishonesty, I believe it can serve as a valuable learning partner if used responsibly.',
          tag: '让步状语开篇 · 立场鲜明',
          suggestion: '使用 While... 引导让步并引出个人平衡立场，是 HKDSE Paper 2 非常受考官青睐的立论开篇！',
          polished: 'While some educators fear that artificial intelligence fosters academic dishonesty, I firmly believe it can act as an indispensable learning companion when used prudently.'
        },
        {
          id: 2,
          type: 'good',
          original: 'Instead of waiting helplessly until the next school day, learners can receive step-by-step guidance on physics equations or English grammar and revise far more efficiently.',
          tag: '对比论证 · 学科例证具体',
          suggestion: 'Instead of 对比未用 AI 前后的学习痛点，以物理公式与英语语法举例落地，论证不空洞！',
          polished: 'Instead of waiting helplessly until the next school day, learners can obtain step-by-step guidance on physics equations or English syntax and revise with greater efficiency.'
        },
        {
          id: 3,
          type: 'good',
          original: 'Moreover, for shy students who hesitate to raise their hands in class, an AI tutor provides a judgement-free space to ask follow-up questions repeatedly.',
          tag: '受众细分视角 · 高分短语',
          suggestion: '关注内向学生的学习需求让立意更有温度，judgement-free space（无评判压力的空间）用词非常精准地道！',
          polished: 'Moreover, for diffident students who hesitate to speak up in class, an AI tutor offers a judgement-free space to pose follow-up questions freely.'
        },
        {
          id: 4,
          type: 'improve',
          original: 'Despite AI is convenient, over-reliance on generated answers may deprive students the chance to think independently.',
          tag: '介词/连词混用与搭配纠偏',
          suggestion: 'DSE 高频扣分点：Despite 后不能接主谓从句（改为 Although AI is convenient 或 Despite its convenience）；同时补全 deprive sb. of sth.。',
          polished: 'Notwithstanding its undeniable convenience, excessive reliance on AI-generated answers risks depriving students of the opportunity to cultivate independent reasoning.'
        },
        {
          id: 5,
          type: 'improve',
          original: 'When argumentative essays or laboratory reflections are copied directly, students fail to develop their own writing voice and lack of critical thinking skills.',
          tag: '词性精准度 · 动词 lack 用法',
          suggestion: 'lack 作名词时才用 a lack of，作动词直接写 lack critical thinking skills；或改写为分词结构增强句式张力。',
          polished: 'By copying model responses verbatim, students forfeit the chance to nurture their authentic voice and critical judgement.'
        },
        {
          id: 6,
          type: 'good',
          original: 'Over time, such shortcuts weaken their resilience when facing unfamiliar questions in a closed-book exam hall where digital tools are strictly prohibited.',
          tag: 'where 定语从句深化危机感',
          suggestion: '用 where 定语从句精准勾勒“严禁数码工具的闭卷考场”情境，完美论证过度依赖 AI 的现实隐患！',
          polished: 'Over time, such shortcuts erode their resilience when tackling unfamiliar prompts inside a closed-book exam hall where digital aids are strictly prohibited.'
        },
        {
          id: 7,
          type: 'good',
          original: 'For instance, teachers can design assignments that require learners to compare AI drafts against their own reasoning and cite any prompts used.',
          tag: '学校方案可落地 · 思辨度高',
          suggestion: '“比对 AI 草稿与自主推理 + 引用提示词”比空喊“禁止作弊”高级得多，彰显 HKDSE 议论文的实践洞察力。',
          polished: 'For instance, educators can assign tasks requiring learners to critique AI drafts against their own reasoning and transparently cite any prompts used.'
        },
        {
          id: 8,
          type: 'good',
          original: 'Only with proper guidance can technology truly empower our learning instead of replacing our own intellectual effort.',
          tag: 'Only 倒装收束 · 冲星亮点句',
          suggestion: '结尾巧妙运用 Only + 介词短语置于句首的部分倒装，收束有力且语域严谨！',
          polished: 'Only through clear ethical boundaries and self-discipline can technology genuinely empower students rather than erode their intellectual effort.'
        }
      ],
      polishedText:
        'Nowadays, artificial intelligence tools have become increasingly prevalent among secondary students. While some educators fear that AI fosters academic dishonesty, I believe it can serve as an indispensable learning companion when used prudently.\nOn one hand, AI delivers immediate, tailored explanations whenever students grapple with challenging concepts at home. Rather than waiting helplessly until the next school day, learners can access step-by-step guidance and consolidate their understanding more efficiently—a clear advantage for DSE candidates under intense exam pressure.\nOn the other hand, we must remain vigilant about its potential pitfalls. Although AI offers undeniable convenience, over-reliance on automated answers risks depriving students of the vital struggle that nurtures independent thought. When essays are copied verbatim, learners fail to cultivate an authentic writing voice and critical judgement.\nTo strike a healthy balance, schools should establish clear guidelines on treating AI as an interactive tutor rather than a shortcut. Only with proper guidance and self-discipline can technology genuinely empower learning without replacing human effort.',
      polishHighlights: [
        {
          id: 1,
          title: '润色点1：DSE 5** 级立论词汇（prevalent / indispensable / prudently）',
          snippet: 'While some educators fear that AI fosters academic dishonesty, I believe it can serve as an indispensable learning companion when used prudently.',
          reason: '将 popular / valuable / responsibly 升级为 prevalent、fosters、indispensable 及 prudently，瞬间提升议论文开头语域与精准度。'
        },
        {
          id: 2,
          title: '润色点2：修正 Despite 从句硬伤与 deprive sb. of sth.',
          snippet: 'Although AI offers undeniable convenience, over-reliance on automated answers risks depriving students of the vital struggle that nurtures independent thought.',
          reason: '彻底修复 Despite AI is convenient 与 deprive 漏 of 两处 DSE 高频语法硬伤，并嵌入定语从句与精准词组 risks depriving...，冲击 Language 6–7 分。'
        },
        {
          id: 3,
          title: '润色点3：保留 Only 倒装收束并深化辩证措辞',
          snippet: 'Only with proper guidance and self-discipline can technology genuinely empower learning without replacing human effort.',
          reason: '在保留原作部分倒装句式优势基础上，补充 self-discipline 与 parallel 动词结构，全篇收束有力且逻辑闭环严密。'
        }
      ],
      rawScores: { content: 5, language: 5, organisation: 5 },
      rawNotes: {
        content: '全文 284 词，紧扣议题兼顾正反视角（即时学科解惑、内向学生提问空间 vs 闭卷考场应变削弱）并提出“比对 AI 草稿与自主推理”落地建议，按严格考场标尺达稳健 5/7 分；若再深化反方回应或长远影响推演可冲 6–7 分。',
        language: '能运用 While 让步、where 定语从句、Only 倒装及 judgement-free space 等地道表达，但存在 Despite+从句、deprive 漏 of 及 lack of 误作谓语 3 处典型 DSE 语法硬伤，严格限制在 5/7 分。',
        organisation: '四段布局清楚，On one hand / On the other hand / To strike a healthy balance 衔接自然，唯正反两段衔接偏公式化，按严格标准记 5/7 分。'
      },
      oneStrength: '正反思辨平衡、学科与考场例证具体，且能自然运用 While 让步与 Only 倒装等高阶 DSE 句式。',
      nextStepGoal: '清零 Despite/Although、deprive sb. of sth. 及 lack 词性 3 处语法硬伤，并升级段间衔接与论据纵深以冲刺 17+/21（Level 5*）。',
      overallSections: [
        {
          tag: '定档综述',
          tone: 'blue',
          text: '全文共 284 词（共 3 页），总分 15/21 分（预估 Level 5），分项表现：内容 5/7 · 语言 5/7 · 组织 5/7。'
        },
        {
          tag: '亮点剖析',
          tone: 'green',
          text: '四段式立论结构清楚，包含物理公式/英语语法辅导、内向学生提问空间、闭卷考场风险及“比对 AI 草稿与自主推理”等具体校本实例；开篇 While 让步与结尾 Only with proper guidance can... 部分倒装展现成熟语域。'
        },
        {
          tag: '失分诊断',
          tone: 'amber',
          text: '第三段集中出现 3 处典型 DSE 语言硬伤：1）Despite 为介词不可接完整从句（应改为 Although AI is convenient）；2）固定搭配 deprive sb. of sth. 漏了介词 of；3）作谓语动词时 lack 直接接宾语（误写作 lack of）。此外段间过渡依赖 On one hand / On the other hand 常规框架，距 6–7 分仍有差距。'
        },
        {
          tag: '升格路径',
          tone: 'indigo',
          text: '优先清零第三段 3 处语法搭配硬伤，同时将常规过渡句升级为紧扣上文语义的自然承转，并在建议段回应“学校如何落地监督”，即可冲击 17+/21（Level 5*–5**）。'
        }
      ],
      overallReview:
        '全文共 284 词，按 HKDSE 英文卷二评分标准实得内容 5/7、语言 5/7、组织 5/7，总分 15/21 分（预估 Level 5）。立论平衡且具学科/闭卷考场具体例证，While 让步与 Only 倒装运用得体；主要扣分在第三段 Despite+从句、deprive 漏 of 及 lack of 误作谓语 3 处典型 DSE 硬伤，清零后可冲击 Level 5*。',
      highlights: [
        {
          dimTag: '审题与立论',
          title: 'While 让步开篇，建立客观平衡的 DSE 议论立场',
          quote: 'While some educators worry that AI encourages academic dishonesty, I believe it can serve as a valuable learning partner if used responsibly.',
          detail: '没有偏激站队，而是以让步从句承认隐忧，再用条件从句（if used responsibly）提出核心论点，契合 HKDSE 议论文思辨开篇。'
        },
        {
          dimTag: '高阶句式',
          title: 'Only + 介词短语倒装收束，语域严谨有力',
          quote: 'Only with proper guidance can technology truly empower our learning instead of replacing our own intellectual effort.',
          detail: '末段采用部分倒装句式点睛，形成与首段呼应的节奏张力，并精准区分 empower 与 replace 的逻辑对比。'
        },
        {
          dimTag: '篇章组织',
          title: '四段正反架构清楚，功能定位分明',
          quote: 'On one hand, AI offers instant, tailored explanations... On the other hand, we cannot ignore the potential drawbacks... To strike a healthy balance,',
          detail: '各段主题句明确，从即时辅导优势转入依赖风险，最终落在学校与学生的双向自律方案，整体脉络清楚。'
        }
      ],
      structureAnalysisItems: [
        {
          tag: '审题与内容',
          title: '284 词正反论证与具体例证（C=5/7）',
          status: '切题充实',
          warn: false,
          detail: '完整回应“是否应依赖 AI 完成功课”，已给出物理公式、内向学生提问、闭卷考场与比对草稿实例；若进一步剖析潜在反驳或实施难点，内容可望升至 6–7 分。'
        },
        {
          tag: '篇章脉络',
          title: '四段逻辑推进与衔接词（O=5/7）',
          status: '结构清楚',
          warn: false,
          detail: '引入立场 → 正面论证 → 反面论证 → 平衡方案四段布局工整；若减少公式化 On one hand / On the other hand 转场、改用语义递进过渡，组织可冲 6–7 分。'
        },
        {
          tag: '语言与规范',
          title: '正式议论文语域与语法精准度（L=5/7）',
          status: '3 处硬伤拉分',
          warn: true,
          detail: '通篇保持客观正式语域，但第三段集中出现 Despite + 从句、deprive 漏 of 及 lack of 误用，严格按考场标准无法进入 6–7 分档。'
        }
      ],
      expressionUpgrades: [
        {
          tag: '消除介词/连词混用 + 精准动词搭配',
          original: 'Despite AI is convenient, over-reliance on generated answers may deprive students the chance to think independently.',
          upgraded: 'Notwithstanding its undeniable convenience, excessive reliance on AI-generated answers risks depriving students of the opportunity to cultivate independent reasoning.',
          tip: '改用 Notwithstanding + 名词短语（或 Although + 从句），并补全 deprive sb. of sth.，同时用 cultivate reasoning 升级表达。'
        },
        {
          tag: '非谓语分词升级 + 词性校准',
          original: 'When argumentative essays or laboratory reflections are copied directly, students fail to develop their own writing voice and lack of critical thinking skills.',
          upgraded: 'By copying argumentative essays or laboratory reflections verbatim, students forfeit the chance to nurture their authentic voice and critical judgement.',
          tip: '修正 lack 误作谓语时的多余介词 of；用 By + V-ing 分词短语与 verbatim（逐字地）提升词汇精准度。'
        },
        {
          tag: '学术动词升级（冲刺 Language 6–7 分）',
          original: 'Instead of waiting helplessly until the next school day, learners can receive step-by-step guidance on physics equations or English grammar and revise far more efficiently.',
          upgraded: 'Rather than waiting helplessly until the next school day, learners grappling with physics equations or English syntax can obtain step-by-step guidance and consolidate weak concepts far more efficiently.',
          tip: '用 Rather than、grappling with、obtain、consolidate 升级动词与句式密度，进一步拉高书面学术语域。'
        }
      ],
      suggestions: [
        {
          priority: '优先修正',
          title: '清零 HKDSE 高频句法与介词搭配失误',
          detail: '考前务必自查：Despite/In spite of 后只能接名词或动名词，接从句必须用 Although/Even though；牢记 deprive sb. of sth. 与及物动词 lack 直接接宾语。'
        },
        {
          priority: '冲刺 5*–5**',
          title: '打破公式化过渡框架，增强思辨纵深',
          detail: '全文 284 词篇幅已足够，提分关键在于将 On one hand / On the other hand 等套路连接替换为更自然的语义承转，并深化学校伦理引导的可行性探讨，把 C/L/O 同步推向 6 分以上。'
        }
      ],
      accumulations: [
        { expr: 'Notwithstanding its undeniable convenience, ...', note: '替代简单的 Although it is convenient，正式议论文高分让步句型。' },
        { expr: 'deprive sb. of the opportunity to cultivate...', note: '论证负面影响的高级动宾搭配，务必带上介词 of。' },
        { expr: 'serve as an indispensable companion rather than a shortcut', note: '科技/AI 议题平衡立场万能对比表达，语义精准。' }
      ]
    }
  };

  function generateSampleEnglishEssay(gradeOverride) {
    const {
      getActiveWritingContext,
      evaluateEnglishEssayRubric,
      buildDseFullReviewExtras,
      buildStructuredOverallSections,
      countEssayWords,
      _canvas
    } = Engine;
    const { renderRuledEssayPaper } = _canvas;
    const { grade, std } = getActiveWritingContext('english', gradeOverride);
    const gradeKey = std.gradeKey || 'S6';
    const demoKey = MILESTONE_FALLBACK[gradeKey] || 'S6';
    const demo = ENGLISH_STUDENT_DEMOS[demoKey] || ENGLISH_STUDENT_DEMOS.S6;

    const fullText = demo.paragraphs.join(' ');
    const wordCount = countEssayWords(fullText, 'english');

    const rendered = renderRuledEssayPaper({
      subject: 'english',
      title: demo.title,
      paragraphs: demo.paragraphs,
      typos: demo.typos,
      sentences: demo.sentences,
      indentFirst: demoKey !== 'P1'
    });

    const resolvedRawScores = (demo.rawScoresByGrade && (demo.rawScoresByGrade[gradeKey] || demo.rawScoresByGrade[grade])) || demo.rawScores;
    const rubricEval = evaluateEnglishEssayRubric({
      grade,
      fullText,
      title: demo.title,
      detectedGenre: demo.detectedGenre || '',
      wordCount,
      sentenceCount: demo.sentences.length,
      rawScores: resolvedRawScores,
      rawNotes: demo.rawNotes,
      typos: demo.typos,
      isOffTopic: false,
      isBlank: false,
      hasChinglish: Boolean(demo.hasChinglish),
      hasFormulaicLinkers: Boolean(demo.hasFormulaicLinkers),
      hasHandwritingImage: true,
      typoCount: rendered.typos.length
    });

    const enExtras = buildDseFullReviewExtras({
      subject: 'english',
      tier: std.tier,
      grade,
      wordCount,
      paragraphCount: demo.paragraphs.length,
      typos: rendered.typos,
      sentences: rendered.sentences,
      radar: rubricEval.radar,
      rubricEval,
      oneStrength: demo.oneStrength,
      nextStepGoal: demo.nextStepGoal,
      structureAnalysisItems: demo.structureAnalysisItems,
      expressionUpgrades: demo.expressionUpgrades
    });

    // 动态同步当前学段、文体识别、实际词数与页数到定档综述，确保各年级/多页示例数据 100% 一致
    const pageTag = rendered.pages && rendered.pages.length > 1 ? `（共 ${rendered.pages.length} 页）` : '';
    const dimLine = rubricEval.dimensions.map(d => `${d.name.split(' ')[0]} ${d.score}/${d.max}`).join(' · ');
    const capNote = rubricEval.cappingAlerts.length ? `；已触发规则提示（${rubricEval.cappingAlerts.join('；')}）` : '';
    const rankTag = rubricEval.dseLevel
      ? `预估 ${rubricEval.dseLevel}`
      : `${rubricEval.schoolBand ? `${rubricEval.schoolBand} · ` : ''}${rubricEval.lpfLevel ? `${rubricEval.lpfLevel} · ` : ''}${rubricEval.percentage}%`;
    const genreTag = rubricEval.genre && rubricEval.genre.label ? `，识别文体「${rubricEval.genre.label}」` : '';
    const baseSections = Array.isArray(demo.overallSections) && demo.overallSections.length
      ? demo.overallSections.map((sec, idx) => {
          if (idx === 0) {
            return {
              ...sec,
              text: `全文共 ${wordCount} 词${pageTag}${genreTag}，总分 ${rubricEval.totalScore}/${rubricEval.maxTotal} 分（${rankTag}），分项表现：${dimLine}${capNote}。`
            };
          }
          return sec;
        })
      : buildStructuredOverallSections({
          subject: 'english',
          grade,
          std,
          rubricEval,
          wordCount,
          typos: rendered.typos,
          radar: rubricEval.radar,
          oneStrength: demo.oneStrength,
          nextStepGoal: demo.nextStepGoal,
          overallReview: demo.overallReview
        });

    const resolvedOverallReview = baseSections.map(s => `${s.tag}：${s.text}`).join('\n');

    return {
      sampleId: `${demo.sampleId}_${gradeKey}`,
      subject: 'english',
      title: demo.title,
      gradeLabel: grade,
      dseStandard: std,
      rubricEval,
      scoreSummary: rubricEval.scoreSummary,
      wordCount,
      cameraDataUrl: rendered.cameraDataUrl,
      pageDataUrl: rendered.pageDataUrl,
      quadPoints: rendered.quadPoints,
      pages: rendered.pages,
      fullText,
      radar: rubricEval.radar,
      typos: rendered.typos,
      sentences: rendered.sentences,
      overallReview: resolvedOverallReview,
      overallSections: baseSections,
      levelBadge: enExtras.levelBadge,
      stageModules: enExtras.stageModules,
      highlights: Array.isArray(demo.highlights) && demo.highlights.length
        ? demo.highlights
        : [{ dimTag: '审题内容', title: '结构清晰、主题明确', detail: demo.oneStrength }],
      suggestions: Array.isArray(demo.suggestions) && demo.suggestions.length
        ? demo.suggestions
        : [{ priority: '优先修正', title: `下一步目标（对标 ${grade} ${gradeKey} 标准）`, detail: demo.nextStepGoal }],
      accumulations: Array.isArray(demo.accumulations) ? demo.accumulations : [],
      polishResult: {
        title: demo.title,
        polishedText: demo.polishedText,
        highlights: Array.isArray(demo.polishHighlights) && demo.polishHighlights.length
          ? demo.polishHighlights
          : [
              {
                id: 1,
                title: `润色点1：对照 ${grade} 标准全面纠偏与表达升格`,
                snippet: demo.polishedText,
                reason: `保留原作真实思路，逐一修正语法与拼写扣分点，并对照 ${grade}（${gradeKey}）英文写作标准升级句型与用词自然度。`
              }
            ]
      }
    };
  }

  Engine.generateSampleEnglishEssay = generateSampleEnglishEssay;
})(window);
