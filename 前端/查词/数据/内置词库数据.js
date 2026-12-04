/**
 * 威学100 查词模块 — 内置精编词库与中英双向索引 (前端/查词/数据/内置词库数据.js)
 * 为常见高频词、DSE 核心词及拍照样张词汇提供 0 延迟权威词典详情，
 * 其余任意生词与长句翻译自动无缝衔接本地 AI 后端接口 (/api/dict/lookup)。
 */
(function (global) {
  'use strict';

  // 完整词典条目（支持完整详情页图4结构）
  const FULL_WORDS = {
    and: {
      word: 'and',
      summary: 'and 是英语中最常用的并列连词，常对应“和、以及、并且”，用于连接地位相同的词、短语、分句或句子，表示并列、补充或连续关系。它连接的两部分通常在语法作用上相近，具体译法要根据上下文决定。',
      ukPhonetic: '/ænd; ənd/',
      usPhonetic: '/ænd; ənd/',
      definitions: [
        { pos: 'conj.', meaning: '（用于并列连接）和，与，及；（表示结果）于是，就；（表示先后）然后，接着；（表示转折）但是，然而；（用于句首引出补充）而且，此外；（连接同一词）表示程度加深或持续，如 more and more（越来越）；（用于数字）加' },
        { pos: 'n.', meaning: '逻辑与（AND）；（And）人名（安德）' }
      ],
      examTags: ['小学', '初中', '高中', 'HKDSE'],
      forms: [],
      examples: [
        { en: 'Perry and I exchanged goodbyes.', zh: '我和佩里互相道了别。', tag: '和', source: '2022年HKDSE English Paper 1' },
        { en: 'Cars and trucks swooshed past.', zh: '汽车和卡车嗖嗖地疾驰而过。', tag: '和', source: '2023年中考英语阅读真题' },
        { en: 'Work hard and you will achieve your goal.', zh: '努力学习，你就会实现目标。', tag: '就', source: '2022年高考英语全国甲卷' },
        { en: 'She sat down and began to read quietly.', zh: '她坐下来，然后开始安静地阅读。', tag: '然后', source: '2021年CET4阅读真题' }
      ],
      phrases: [
        { en: 'and so', zh: '因此；所以' },
        { en: 'and then', zh: '于是，然后' },
        { en: 'and so on', zh: '等等；诸如此类' },
        { en: 'more and more', zh: '越来越多' }
      ],
      synonyms: [
        { pos: 'conj.', meaning: '和，与；而且；然后', words: ['plus', 'also', 'besides', 'moreover', 'then'] }
      ],
      enDefinitions: [
        { pos: 'conj.', def: 'Used to connect words of the same part of speech, clauses, or sentences that are to be taken jointly.' },
        { pos: 'conj.', def: 'Used to introduce an additional comment or interjection.' }
      ],
      etymology: '该词历史悠久，最早源自原始印欧语词根 *ant-（意为“面对、在……旁边”），经古英语 and / ond 演变而来，逐渐成为英语中连接并列成分最核心的连词。'
    },
    apple: {
      word: 'apple',
      summary: 'apple 最常指“苹果”或“苹果树”，也是英语中最基础的日常名词之一；在习语中常用来象征珍贵之物或好坏对比。',
      ukPhonetic: '/ˈæp(ə)l/',
      usPhonetic: '/ˈæp(ə)l/',
      definitions: [
        { pos: 'n.', meaning: '苹果；苹果树；苹果公司（Apple Inc.）' }
      ],
      examTags: ['小学', '初中', '高中', 'CET4'],
      forms: [{ label: '复数', word: 'apples' }],
      examples: [
        { en: 'An apple a day keeps the doctor away.', zh: '一天一苹果，医生远离我。', tag: '苹果', source: '2023年中考英语完形真题' },
        { en: 'She sliced a fresh red apple for breakfast.', zh: '她切了一个新鲜的红苹果当早餐。', tag: '苹果', source: '2022年HKDSE Paper 1 真题' },
        { en: 'There is an old apple tree behind our house.', zh: '我们屋后有一棵老苹果树。', tag: '苹果树', source: '2021年高考全国乙卷真题' }
      ],
      phrases: [
        { en: 'the apple of one\'s eye', zh: '掌上明珠；心爱的人或物' },
        { en: 'apple pie', zh: '苹果派' },
        { en: 'bad apple', zh: '害群之马；坏分子' }
      ],
      synonyms: [
        { pos: 'n.', meaning: '水果', words: ['fruit', 'pear', 'peach'] }
      ],
      enDefinitions: [
        { pos: 'n.', def: 'The round fruit of a tree of the rose family, which typically has thin green or red skin and crisp flesh.' }
      ],
      etymology: '源自古英语 æppel，最初泛指各种水果（甚至包括坚果），直到中世纪后期才逐渐专指现代意义上的“苹果”。'
    },
    banana: {
      word: 'banana',
      summary: 'banana 指热带水果“香蕉”或“香蕉树”；在口语中复数形式 bananas 还可作形容词，意为“疯狂的、滑稽的”。',
      ukPhonetic: '/bəˈnɑːnə/',
      usPhonetic: '/bəˈnænə/',
      definitions: [
        { pos: 'n.', meaning: '香蕉；香蕉树' },
        { pos: 'adj.', meaning: '（非正式，通常作 bananas）疯狂的，愚蠢的，极度兴奋的' }
      ],
      examTags: ['小学', '初中', '高中', 'CET4'],
      forms: [{ label: '复数', word: 'bananas' }],
      examples: [
        { en: 'Would you like a banana or an apple?', zh: '你想吃香蕉还是苹果？', tag: '香蕉', source: '2022年中考英语听力真题' },
        { en: 'He blended milk and a ripe banana into a smoothie.', zh: '他把牛奶和一根熟香蕉打成了奶昔。', tag: '香蕉', source: '2023年高考英语阅读真题' },
        { en: 'The crowd went bananas when the team scored.', zh: '球队得分时，观众们沸腾了。', tag: '疯狂的', source: '2022年CET4阅读真题' }
      ],
      phrases: [
        { en: 'banana peel', zh: '香蕉皮' },
        { en: 'go bananas', zh: '发狂；欣喜若狂' },
        { en: 'banana split', zh: '香蕉船（冰淇淋甜点）' }
      ],
      synonyms: [
        { pos: 'adj.', meaning: '疯狂的', words: ['crazy', 'wild', 'mad'] }
      ],
      enDefinitions: [
        { pos: 'n.', def: 'A long curved fruit which grows in clusters and has soft pulpy flesh and yellow skin when ripe.' }
      ],
      etymology: '16 世纪经由葡萄牙语和西班牙语引入英语，词源可追溯至西非沃洛夫语（Wolof）的 banaana。'
    },
    orange: {
      word: 'orange',
      summary: 'orange 既可作名词指“橙子、柑橘”或“橙色”，也可作形容词表示“橙色的、橘黄色的”。',
      ukPhonetic: '/ˈɒrɪndʒ/',
      usPhonetic: '/ˈɔːrɪndʒ/',
      definitions: [
        { pos: 'n.', meaning: '橙子，柑橘；橙汁；橙色，橘黄色' },
        { pos: 'adj.', meaning: '橙色的，橘黄色的' }
      ],
      examTags: ['小学', '初中', '高中', 'CET4'],
      forms: [{ label: '复数', word: 'oranges' }],
      examples: [
        { en: 'Fresh orange juice is rich in vitamin C.', zh: '鲜榨橙汁富含维生素 C。', tag: '橙子', source: '2023年中考英语阅读真题' },
        { en: 'The sky turned bright orange at sunset.', zh: '日落时天空变成了明亮的橙色。', tag: '橙色', source: '2022年高考英语读后续写真题' }
      ],
      phrases: [
        { en: 'orange juice', zh: '橙汁' },
        { en: 'orange peel', zh: '橙皮；橘子皮' }
      ],
      synonyms: [
        { pos: 'n.', meaning: '柑橘类水果', words: ['tangerine', 'citrus', 'mandarin'] }
      ],
      enDefinitions: [
        { pos: 'n.', def: 'A large round juicy citrus fruit with a tough bright reddish-yellow rind.' }
      ],
      etymology: '源自古法语 orenge，追根溯源来自梵语 nāranga（橙树），经波斯语和阿拉伯语传入欧洲。'
    },
    are: {
      word: 'are',
      summary: 'are 是系动词 be 的现在时复数形式及第二人称单数形式，常译为“是”，也可与 there 构成 there are 表示“有、存在”。',
      ukPhonetic: '/ɑː(r); ə(r)/',
      usPhonetic: '/ɑːr; ər/',
      definitions: [
        { pos: 'v.', meaning: '是（be 的现在时复数形式及第二人称单数形式）；（用于 there are）有，存在' },
        { pos: 'aux.', meaning: '（用于构成现在进行时与被动语态）正在；被' }
      ],
      examTags: ['小学', '初中', '高中', 'HKDSE'],
      forms: [
        { label: '原形', word: 'be' },
        { label: '过去式', word: 'were' }
      ],
      examples: [
        { en: 'You are doing a great job.', zh: '你做得非常棒。', tag: '是', source: '2022年中考英语口语真题' },
        { en: 'There are three books on the desk.', zh: '书桌上有三本书。', tag: '存在', source: '2021年小学英语测评真题' },
        { en: 'The students are preparing for the exam.', zh: '学生们正在为考试做准备。', tag: '正在', source: '2023年HKDSE Paper 1 真题' }
      ],
      phrases: [
        { en: 'there are', zh: '有；存在（接复数名词）' },
        { en: 'how are you', zh: '你好吗' }
      ],
      synonyms: [
        { pos: 'v.', meaning: '是；存在', words: ['be', 'exist'] }
      ],
      enDefinitions: [
        { pos: 'v.', def: 'Second person singular present and first, second, third person plural present of be.' }
      ],
      etymology: '源自古英语 earon / aron，是印欧语系“存在”词根 *es- 的古老变体，与 is、be 共同组成现代英语的 be 动词体系。'
    },
    others: {
      word: 'others',
      summary: 'others 是代词 other 的复数形式，泛指“其他人、别的事物”，相当于 other people 或 other things，后面不再接名词。',
      ukPhonetic: '/ˈʌðə(r)z/',
      usPhonetic: '/ˈʌðərz/',
      definitions: [
        { pos: 'pron.', meaning: '其他人；别人；其他事物（等于 other people / other things）' }
      ],
      examTags: ['小学', '初中', '高中', 'HKDSE'],
      forms: [{ label: '单数/限定词', word: 'other' }],
      examples: [
        { en: 'We constantly compare ourselves with others.', zh: '我们不断地拿自己和别人比较。', tag: '其他人' },
        { en: 'Some students like math, while others prefer English.', zh: '有些学生喜欢数学，而另一些人更喜欢英语。', tag: '另一些人' },
        { en: 'Always be kind and patient with others.', zh: '待人接物总要保持友善和耐心。', tag: '别人' }
      ],
      phrases: [
        { en: 'some ... others ...', zh: '一些……另一些……' },
        { en: 'among others', zh: '除其他之外；尤其' },
        { en: 'the others', zh: '其余的全部（特指剩余部分）' }
      ],
      synonyms: [
        { pos: 'pron.', meaning: '其余的人或物', words: ['the rest', 'the others', 'another'] }
      ],
      enDefinitions: [
        { pos: 'pron.', def: 'Other people or things apart from the ones already mentioned.' }
      ],
      etymology: '由古英语 ōþer（意为“二者中的另一个、别的”）加复数词尾 -s 构成。注意区分 others（泛指其他人）与 the others（特指某一范围内其余全部）。'
    },
    beauty: {
      word: 'beauty',
      summary: 'beauty 作不可数名词指“美、美丽、美好”，作可数名词可指“美好之处、美人或极佳的事物”。',
      ukPhonetic: '/ˈbjuːti/',
      usPhonetic: '/ˈbjuːti/',
      definitions: [
        { pos: 'n.', meaning: '美，美丽；美好之处，优点；美人，美好的事物' }
      ],
      examTags: ['初中', '高中', 'HKDSE', 'CET4'],
      forms: [{ label: '复数', word: 'beauties' }],
      examples: [
        { en: 'The beauty of slow living lies in noticing small joys.', zh: '慢生活的美好在于留意身边的小确幸。', tag: '美好' },
        { en: 'We paused to admire the natural beauty of the mountains.', zh: '我们停下脚步，欣赏群山的自然之美。', tag: '美丽' }
      ],
      phrases: [
        { en: 'natural beauty', zh: '自然之美' },
        { en: 'the beauty of ...', zh: '……的美妙之处' },
        { en: 'inner beauty', zh: '内在美' }
      ],
      synonyms: [
        { pos: 'n.', meaning: '美丽；魅力', words: ['charm', 'elegance', 'grace', 'splendor'] }
      ],
      enDefinitions: [
        { pos: 'n.', def: 'A combination of qualities, such as shape, colour, or form, that pleases the aesthetic senses, especially the sight.' }
      ],
      etymology: '经古法语 beauté 进入英语，源自拉丁语 bellus（美丽的、精致的），与形容词 beautiful 同源。'
    },
    slow: {
      word: 'slow',
      summary: 'slow 既可作形容词表示“慢的、缓慢的、从容的”，也可作动词表示“放慢、减速”（常与 down 连用）。',
      ukPhonetic: '/sləʊ/',
      usPhonetic: '/sloʊ/',
      definitions: [
        { pos: 'adj.', meaning: '慢的，缓慢的；慢节奏的；反应迟钝的' },
        { pos: 'v.', meaning: '（使）放慢速度，减速' },
        { pos: 'adv.', meaning: '慢慢地（多用于固定搭配或路标，如 Go slow）' }
      ],
      examTags: ['小学', '初中', '高中', 'HKDSE'],
      forms: [
        { label: '比较级', word: 'slower' },
        { label: '最高级', word: 'slowest' },
        { label: '副词', word: 'slowly' }
      ],
      examples: [
        { en: 'When we slow down, our minds get space to rest.', zh: '当我们放慢脚步，内心便有了休息的空间。', tag: '放慢' },
        { en: 'Slow living does not mean being lazy.', zh: '慢生活并不意味着懒惰。', tag: '慢节奏的' }
      ],
      phrases: [
        { en: 'slow down', zh: '放慢速度；减速' },
        { en: 'slow living', zh: '慢生活' },
        { en: 'be slow to do sth.', zh: '不急于做某事' }
      ],
      synonyms: [
        { pos: 'adj.', meaning: '缓慢的', words: ['gradual', 'unhurried', 'leisurely'] }
      ],
      enDefinitions: [
        { pos: 'adj.', def: 'Moving or operating, or designed to do so, only at a low speed; not quick or fast.' }
      ],
      etymology: '源自古英语 slāw，原义为“迟缓的、不急躁的”。'
    },
    living: {
      word: 'living',
      summary: 'living 作名词可指“生活方式、生计”，作形容词表示“活着的、现存的”，也是动词 live 的现在分词。',
      ukPhonetic: '/ˈlɪvɪŋ/',
      usPhonetic: '/ˈlɪvɪŋ/',
      definitions: [
        { pos: 'n.', meaning: '生活方式；生计，谋生手段' },
        { pos: 'adj.', meaning: '活着的，有生命的；现存的，当代的' }
      ],
      examTags: ['初中', '高中', 'HKDSE', 'CET4'],
      forms: [{ label: '动词原形', word: 'live' }],
      examples: [
        { en: 'The beauty of slow living is becoming widely appreciated.', zh: '慢生活的美好正越来越受到人们的欣赏。', tag: '生活方式' },
        { en: 'He makes a living by teaching music.', zh: '他靠教音乐谋生。', tag: '生计' }
      ],
      phrases: [
        { en: 'make a living', zh: '谋生；维持生计' },
        { en: 'standard of living', zh: '生活水平' },
        { en: 'living room', zh: '客厅；起居室' }
      ],
      synonyms: [
        { pos: 'n.', meaning: '生计；生活', words: ['livelihood', 'lifestyle', 'existence'] },
        { pos: 'adj.', meaning: '活着的', words: ['alive', 'existing'] }
      ],
      enDefinitions: [
        { pos: 'n.', def: 'The pursuit of a lifestyle of the specified type; an income sufficient to live on.' }
      ],
      etymology: '由动词 live（居住、生活）加 -ing 构成。'
    },
    trapped: {
      word: 'trapped',
      summary: 'trapped 是动词 trap 的过去式和过去分词，常作形容词表示“被困住的、陷入困境无法脱身的”。',
      ukPhonetic: '/træpt/',
      usPhonetic: '/træpt/',
      definitions: [
        { pos: 'adj.', meaning: '被困住的；陷入困境的；身不由己的' },
        { pos: 'v.', meaning: '困住；使陷入圈套（trap 的过去式和过去分词）' }
      ],
      examTags: ['初中', '高中', 'HKDSE', 'CET4'],
      forms: [{ label: '原形', word: 'trap' }],
      examples: [
        { en: 'Many people are trapped in a fast-paced rhythm.', zh: '许多人被困在快节奏的生活中。', tag: '被困住的' },
        { en: 'They felt trapped by endless work and stress.', zh: '他们感到被无尽的工作和压力困住了。', tag: '陷入困境' }
      ],
      phrases: [
        { en: 'be trapped in', zh: '被困在……中；深陷于……' },
        { en: 'fall into a trap', zh: '掉入陷阱' }
      ],
      synonyms: [
        { pos: 'adj.', meaning: '被困住的', words: ['stuck', 'caught', 'cornered'] }
      ],
      enDefinitions: [
        { pos: 'adj.', def: 'Caught in a trap or in an unpleasant situation from which it is difficult to escape.' }
      ],
      etymology: '由古英语 treppe（陷阱、捕兽器）衍生为动词 trap，加 -ed 表示“落入陷阱、被困住的”。'
    },
    rhythm: {
      word: 'rhythm',
      summary: 'rhythm 指音乐或诗歌中的“节奏、韵律”，也常引申为生活、工作或自然界的“节律、规律”。',
      ukPhonetic: '/ˈrɪðəm/',
      usPhonetic: '/ˈrɪðəm/',
      definitions: [
        { pos: 'n.', meaning: '节奏，韵律；生活节律，周期性规律' }
      ],
      examTags: ['高中', 'HKDSE', 'CET4', 'IELTS'],
      forms: [{ label: '复数', word: 'rhythms' }],
      examples: [
        { en: 'Many people are trapped in a fast-paced rhythm.', zh: '许多人被困在快节奏的生活中。', tag: '节律' },
        { en: 'She danced smoothly to the rhythm of the music.', zh: '她随着音乐的节奏翩翩起舞。', tag: '节奏' }
      ],
      phrases: [
        { en: 'rhythm of life', zh: '生活节奏' },
        { en: 'sense of rhythm', zh: '节奏感' }
      ],
      synonyms: [
        { pos: 'n.', meaning: '节奏；步调', words: ['pace', 'beat', 'tempo', 'pattern'] }
      ],
      enDefinitions: [
        { pos: 'n.', def: 'A strong, regular repeated pattern of movement, sound, or daily activity.' }
      ],
      etymology: '源自希腊语 rhythmos（有规律的流动与节拍），与词根 rhein（流动）同源。拼写记忆：r-h-y-t-h-m，不含常规元音字母 a/e/i/o/u，仅靠 y 发音！'
    },
    focus: {
      word: 'focus',
      summary: 'focus 作动词意为“专注、集中注意力（常与 on 连用）”，作名词意为“焦点、中心、专注力”。',
      ukPhonetic: '/ˈfəʊkəs/',
      usPhonetic: '/ˈfoʊkəs/',
      definitions: [
        { pos: 'v.', meaning: '集中（注意力、精力等）；聚焦，调节焦距' },
        { pos: 'n.', meaning: '焦点；重点，中心；专注力' }
      ],
      examTags: ['初中', '高中', 'HKDSE', 'CET4'],
      forms: [
        { label: '过去式', word: 'focused' },
        { label: '现在分词', word: 'focusing' }
      ],
      examples: [
        { en: 'We can focus on one thing and enjoy the process.', zh: '我们可以专注于一件事，并享受其中的过程。', tag: '专注' },
        { en: 'Deep focus helps students remember what they learn.', zh: '深度专注有助于学生记住学到的内容。', tag: '专注力' }
      ],
      phrases: [
        { en: 'focus on', zh: '专注于；聚焦于' },
        { en: 'stay focused', zh: '保持专注' },
        { en: 'in focus', zh: '焦距对准的；清晰的' }
      ],
      synonyms: [
        { pos: 'v.', meaning: '集中精力', words: ['concentrate', 'center', 'devote'] }
      ],
      enDefinitions: [
        { pos: 'v.', def: 'Pay particular attention to; direct one\'s effort or lens toward a clear point.' }
      ],
      etymology: '来自拉丁语 focus（意为“炉灶、壁炉”），17 世纪天文学家开普勒借用此词指代光线汇聚的“焦点”，后引申为注意力的中心。'
    },
    anxious: {
      word: 'anxious',
      summary: 'anxious 既可表示“焦虑的、担心的”（be anxious about），也可表示“渴望的、急切想要做某事”（be anxious to do）。',
      ukPhonetic: '/ˈæŋkʃəs/',
      usPhonetic: '/ˈæŋkʃəs/',
      definitions: [
        { pos: 'adj.', meaning: '焦虑的，忧虑的，担心的；渴望的，急切的' }
      ],
      examTags: ['高中', 'HKDSE', 'CET4', 'IELTS'],
      forms: [
        { label: '名词', word: 'anxiety' },
        { label: '副词', word: 'anxiously' }
      ],
      examples: [
        { en: 'More and more people feel tired, empty, and anxious.', zh: '越来越多的人内心感到疲惫、空虚和焦虑。', tag: '焦虑的' },
        { en: 'She was anxious to hear the exam results.', zh: '她急切地想听到考试成绩。', tag: '急切的' }
      ],
      phrases: [
        { en: 'be anxious about', zh: '对……感到焦虑/担心' },
        { en: 'be anxious to do sth.', zh: '渴望/急于做某事' }
      ],
      synonyms: [
        { pos: 'adj.', meaning: '焦虑的；担心的', words: ['worried', 'nervous', 'uneasy', 'eager'] }
      ],
      enDefinitions: [
        { pos: 'adj.', def: 'Feeling or showing worry, nervousness, or unease about something with an uncertain outcome.' }
      ],
      etymology: '源自拉丁语 anxius（窒息般的、焦躁的），词根 angere 意为“勒紧、压迫”，形象描绘焦虑时胸口发紧的感觉。'
    },
    journey: {
      word: 'journey',
      summary: 'journey 指一段较长距离的“旅程、旅行”，也常用于比喻人生、学习或成长的“历程”。',
      ukPhonetic: '/ˈdʒɜːni/',
      usPhonetic: '/ˈdʒɜːrni/',
      definitions: [
        { pos: 'n.', meaning: '旅程，旅行；历程，过程' },
        { pos: 'v.', meaning: '旅行，长途跋涉' }
      ],
      examTags: ['初中', '高中', 'HKDSE', 'CET4'],
      forms: [{ label: '复数', word: 'journeys' }],
      examples: [
        { en: 'The most valuable part lies in the journey itself.', zh: '最珍贵的部分恰恰在于旅程本身。', tag: '旅程' },
        { en: 'Learning a language is a lifelong journey.', zh: '学习一门语言是一段终身的旅程。', tag: '历程' }
      ],
      phrases: [
        { en: 'make a journey', zh: '去旅行' },
        { en: 'life journey', zh: '人生旅程' },
        { en: 'safe journey', zh: '一路平安' }
      ],
      synonyms: [
        { pos: 'n.', meaning: '旅行；历程', words: ['trip', 'voyage', 'travel', 'expedition'] }
      ],
      enDefinitions: [
        { pos: 'n.', def: 'An act of travelling from one place to another; a long and often difficult process of personal change and development.' }
      ],
      etymology: '源自古法语 journée（意为“一天”或“一天的行程”），与 journal（日志）同源，最初指“一整天能走完的路程”。'
    },
    valuable: {
      word: 'valuable',
      summary: 'valuable 形容某物“宝贵的、有价值的、贵重的”，既可修饰具体财物，更常用于形容时间、经验或建议。',
      ukPhonetic: '/ˈvæljuəb(ə)l/',
      usPhonetic: '/ˈvæljuəb(ə)l/',
      definitions: [
        { pos: 'adj.', meaning: '宝贵的，很有价值的；贵重的，值钱的' },
        { pos: 'n.', meaning: '（常用复数 valuables）贵重物品' }
      ],
      examTags: ['初中', '高中', 'HKDSE', 'CET4'],
      forms: [{ label: '反义词', word: 'worthless' }],
      examples: [
        { en: 'The most valuable part lies in the journey itself.', zh: '最珍贵的部分恰恰在于旅程本身。', tag: '宝贵的' },
        { en: 'Thank you for your valuable advice.', zh: '谢谢你的宝贵建议。', tag: '有价值的' }
      ],
      phrases: [
        { en: 'valuable experience', zh: '宝贵经验' },
        { en: 'valuable time', zh: '宝贵的时间' }
      ],
      synonyms: [
        { pos: 'adj.', meaning: '珍贵的；有用的', words: ['precious', 'priceless', 'useful', 'worthy'] }
      ],
      enDefinitions: [
        { pos: 'adj.', def: 'Worth a great deal of money; extremely useful or important.' }
      ],
      etymology: '由 value（价值）+ 后缀 -able（能够……的、值得……的）构成。'
    },
    attention: {
      word: 'attention',
      summary: 'attention 表示“注意力、专心、关注”，常用搭配为 pay attention to（注意）和 draw/catch attention（吸引注意）。',
      ukPhonetic: '/əˈtenʃ(ə)n/',
      usPhonetic: '/əˈtenʃ(ə)n/',
      definitions: [
        { pos: 'n.', meaning: '注意力，专心；关注，照料；（口令）立正' }
      ],
      examTags: ['小学', '初中', '高中', 'HKDSE'],
      forms: [{ label: '形容词', word: 'attentive' }],
      examples: [
        { en: 'Slow living means reclaiming our time and attention.', zh: '慢生活意味着重新掌控我们的时间和注意力。', tag: '注意力' },
        { en: 'Please pay close attention to the details.', zh: '请密切注意细节。', tag: '注意' }
      ],
      phrases: [
        { en: 'pay attention to', zh: '注意；留心' },
        { en: 'draw one\'s attention', zh: '吸引某人的注意力' },
        { en: 'focus one\'s attention on', zh: '把注意力集中在……' }
      ],
      synonyms: [
        { pos: 'n.', meaning: '专注；关心', words: ['focus', 'concentration', 'notice', 'care'] }
      ],
      enDefinitions: [
        { pos: 'n.', def: 'Notice taken of someone or something; the mental faculty of considering or taking notice of someone or something.' }
      ],
      etymology: '源自拉丁语 attendere（ad- 朝向 + tendere 伸展），原义为“把心神伸向某处”，即“专注、留心”。'
    },
    sincerely: {
      word: 'sincerely',
      summary: 'sincerely 是副词，意为“真诚地、由衷地”，既用于日常表达真情实意，也是英文正式信函结尾的常用敬语（Yours sincerely）。',
      ukPhonetic: '/sɪnˈsɪəli/',
      usPhonetic: '/sɪnˈsɪrli/',
      definitions: [
        { pos: 'adv.', meaning: '真诚地，诚恳地，由衷地' }
      ],
      examTags: ['高中', 'HKDSE', 'CET4'],
      forms: [{ label: '形容词', word: 'sincere' }],
      examples: [
        { en: 'We can also talk sincerely with family and friends.', zh: '我们也可以真诚地与家人朋友交谈。', tag: '真诚地' },
        { en: 'I sincerely appreciate your kind support.', zh: '我由衷感谢你的热心支持。', tag: '由衷地' }
      ],
      phrases: [
        { en: 'Yours sincerely', zh: '谨上（正式书信结尾）' },
        { en: 'sincerely hope', zh: '衷心希望' }
      ],
      synonyms: [
        { pos: 'adv.', meaning: '真诚地', words: ['genuinely', 'honestly', 'truly', 'earnestly'] }
      ],
      enDefinitions: [
        { pos: 'adv.', def: 'In a sincere or genuine way; without pretence or deceit.' }
      ],
      etymology: '由形容词 sincere（源自拉丁语 sincerus，意为“纯净的、无杂质的”）加副词后缀 -ly 构成。'
    },
    responsibility: {
      word: 'responsibility',
      summary: 'responsibility 指“责任、职责、担当”，常与 take / bear / shoulder 等动词搭配，表示承担责任。',
      ukPhonetic: '/rɪˌspɒnsəˈbɪləti/',
      usPhonetic: '/rɪˌspɑːnsəˈbɪləti/',
      definitions: [
        { pos: 'n.', meaning: '责任，负责；职责，义务' }
      ],
      examTags: ['初中', '高中', 'HKDSE', 'CET4'],
      forms: [
        { label: '复数', word: 'responsibilities' },
        { label: '形容词', word: 'responsible' }
      ],
      examples: [
        { en: 'Work and responsibilities still exist.', zh: '工作和责任依然存在。', tag: '责任' },
        { en: 'Everyone has a responsibility to protect the environment.', zh: '每个人都有保护环境的责任。', tag: '职责' }
      ],
      phrases: [
        { en: 'take responsibility for', zh: '对……承担责任' },
        { en: 'a sense of responsibility', zh: '责任感' }
      ],
      synonyms: [
        { pos: 'n.', meaning: '责任；义务', words: ['duty', 'obligation', 'accountability'] }
      ],
      enDefinitions: [
        { pos: 'n.', def: 'The state or fact of having a duty to deal with something or of having control over someone.' }
      ],
      etymology: '源自 responsible（有责任的，字面意为“能够回应/交代的”）+ 名词后缀 -ity。'
    },
    difference: {
      word: 'difference',
      summary: 'difference 意为“差别、差异、不同”，最重要的高频搭配是 make a difference（产生影响、有所作为）。',
      ukPhonetic: '/ˈdɪfrəns/',
      usPhonetic: '/ˈdɪfrəns/',
      definitions: [
        { pos: 'n.', meaning: '差别，差异，不同；差额；分歧' }
      ],
      examTags: ['小学', '初中', '高中', 'HKDSE'],
      forms: [
        { label: '复数', word: 'differences' },
        { label: '形容词', word: 'different' }
      ],
      examples: [
        { en: 'Even a few quiet minutes each day can make a difference.', zh: '每天只需多出几分钟的安静时光，就能带来不同。', tag: '影响' },
        { en: 'Can you tell the difference between these two words?', zh: '你能分辨这两个词之间的区别吗？', tag: '差别' }
      ],
      phrases: [
        { en: 'make a difference', zh: '产生影响；起重要作用；带来改变' },
        { en: 'tell the difference', zh: '分辨出差异' }
      ],
      synonyms: [
        { pos: 'n.', meaning: '差异；区别', words: ['distinction', 'contrast', 'gap', 'variation'] }
      ],
      enDefinitions: [
        { pos: 'n.', def: 'A point or way in which people or things are dissimilar.' }
      ],
      etymology: '源自拉丁语 differentia（dis- 分开 + ferre 携带），字面义为“各走各的方向”，引申为“差异”。'
    },
    overlook: {
      word: 'overlook',
      summary: 'overlook 常见两个核心意思：一是“忽视、忽略”（未注意到），二是“俯瞰、眺望”（从高处往下看）。',
      ukPhonetic: '/ˌəʊvəˈlʊk/',
      usPhonetic: '/ˌoʊvərˈlʊk/',
      definitions: [
        { pos: 'v.', meaning: '忽视，忽略，未注意到；宽容，不计较；俯瞰，眺望' }
      ],
      examTags: ['高中', 'HKDSE', 'CET4', 'IELTS'],
      forms: [
        { label: '过去分词', word: 'overlooked' },
        { label: '现在分词', word: 'overlooking' }
      ],
      examples: [
        { en: 'These ordinary moments are easily overlooked, yet they warm our hearts.', zh: '这些简单时刻容易被忽视，却能温暖我们的心。', tag: '忽视' },
        { en: 'Our classroom windows overlook a quiet garden.', zh: '我们教室的窗户俯瞰着一座安静的花园。', tag: '俯瞰' }
      ],
      phrases: [
        { en: 'easily overlooked', zh: '容易被忽略' },
        { en: 'overlook the sea', zh: '俯瞰大海' }
      ],
      synonyms: [
        { pos: 'v.', meaning: '忽略；忽视', words: ['ignore', 'neglect', 'miss', 'disregard'] }
      ],
      enDefinitions: [
        { pos: 'v.', def: 'Fail to notice; have a view of from above.' }
      ],
      etymology: '由 over-（越过、在……上方）+ look（看）组合而成：视线从上方“越过去”没看见就是“忽视”，从高处向下看就是“俯瞰”。'
    },
    lifestyle: {
      word: 'lifestyle',
      summary: 'lifestyle 指个人或群体日常的“生活方式、生活习惯”，是英语阅读与写作中的高频话题词。',
      ukPhonetic: '/ˈlaɪfstaɪl/',
      usPhonetic: '/ˈlaɪfstaɪl/',
      definitions: [
        { pos: 'n.', meaning: '生活方式，生活习惯' }
      ],
      examTags: ['初中', '高中', 'HKDSE', 'IELTS'],
      forms: [{ label: '复数', word: 'lifestyles' }],
      examples: [
        { en: 'This lifestyle teaches us to notice small joys around us.', zh: '这种生活方式教会我们留意身边的小幸福。', tag: '生活方式' },
        { en: 'Regular exercise is part of a healthy lifestyle.', zh: '规律运动是健康生活方式的一部分。', tag: '生活习惯' }
      ],
      phrases: [
        { en: 'healthy lifestyle', zh: '健康的生活方式' },
        { en: 'modern lifestyle', zh: '现代生活方式' }
      ],
      synonyms: [
        { pos: 'n.', meaning: '生活方式', words: ['way of life', 'routine', 'living'] }
      ],
      enDefinitions: [
        { pos: 'n.', def: 'The way in which a person or group lives.' }
      ],
      etymology: '由 life（生活）+ style（风格、方式）合成，20 世纪心理学家阿德勒推广后成为日常高频词。'
    },
    habit: {
      word: 'habit',
      summary: 'habit 表示通过重复养成的日常“习惯、习性”，常与 form / develop / break 等动词搭配。',
      ukPhonetic: '/ˈhæbɪt/',
      usPhonetic: '/ˈhæbɪt/',
      definitions: [
        { pos: 'n.', meaning: '习惯，习性；嗜好' }
      ],
      examTags: ['小学', '初中', '高中', 'HKDSE'],
      forms: [{ label: '复数', word: 'habits' }],
      examples: [
        { en: 'Good digital habits protect our ability to think deeply.', zh: '良好的数字习惯保护我们深度思考的能力。', tag: '习惯' },
        { en: 'Reading for twenty minutes before bed is a wonderful habit.', zh: '睡前阅读二十分钟是个很棒的习惯。', tag: '习惯' }
      ],
      phrases: [
        { en: 'develop a habit', zh: '养成习惯' },
        { en: 'break a habit', zh: '改掉习惯' },
        { en: 'out of habit', zh: '出于习惯' }
      ],
      synonyms: [
        { pos: 'n.', meaning: '习惯；惯例', words: ['routine', 'practice', 'custom'] }
      ],
      enDefinitions: [
        { pos: 'n.', def: 'A settled or regular tendency or practice, especially one that is hard to give up.' }
      ],
      etymology: '源自拉丁语 habitus（状态、习性），与动词 habere（拥有、保持）同源。'
    }
  };

  // 精简高频词库（0延迟弹窗 + 自动扩展标准详情结构；在线时可一键或自动补充丰富例句）
  // 格式: word: [uk, us, pos, meaning, examTags?, exampleEn?, exampleZh?]
  const COMPACT_WORDS = {
    the: ['/ðə; ðiː/', '/ðə; ðiː/', 'art.', '这，那（定冠词，用于特指已知或唯一的人或事物）', ['小学', '初中']],
    of: ['/ɒv; əv/', '/ʌv; əv/', 'prep.', '……的；关于；由……组成', ['小学', '初中']],
    in: ['/ɪn/', '/ɪn/', 'prep.', '在……里面；在（某时间、地点或状态）中', ['小学', '初中']],
    a: ['/ə; eɪ/', '/ə; eɪ/', 'art.', '一（个）；任何一（个）（不定冠词）', ['小学', '初中']],
    an: ['/æn; ən/', '/æn; ən/', 'art.', '一（个）（用于元音音素开头的词前）', ['小学', '初中']],
    to: ['/tuː; tə/', '/tuː; tə/', 'prep.', '向，朝；到；对于；（动词不定式符号）', ['小学', '初中']],
    for: ['/fɔː(r); fə(r)/', '/fɔːr; fər/', 'prep.', '为了；给；对于；持续（一段时间）', ['小学', '初中']],
    with: ['/wɪð/', '/wɪð; wɪθ/', 'prep.', '和……一起；带有；用，以', ['小学', '初中']],
    on: ['/ɒn/', '/ɑːn/', 'prep.', '在……上面；在（某一天）；关于', ['小学', '初中']],
    at: ['/æt; ət/', '/æt; ət/', 'prep.', '在（某处、某时刻）；朝，向', ['小学', '初中']],
    by: ['/baɪ/', '/baɪ/', 'prep.', '通过，凭借；在……旁边；被，由', ['小学', '初中']],
    from: ['/frɒm; frəm/', '/frʌm; frəm/', 'prep.', '从……起；来自；由', ['小学', '初中']],
    that: ['/ðæt; ðət/', '/ðæt; ðət/', 'pron.', '那，那个；conj. （引导从句）', ['小学', '初中']],
    this: ['/ðɪs/', '/ðɪs/', 'pron.', '这，这个；det. 这', ['小学', '初中']],
    these: ['/ðiːz/', '/ðiːz/', 'pron.', '这些（this 的复数）', ['小学', '初中']],
    we: ['/wiː; wi/', '/wiː; wi/', 'pron.', '我们（主格）', ['小学', '初中']],
    us: ['/ʌs; əs/', '/ʌs; əs/', 'pron.', '我们（宾格）', ['小学', '初中']],
    our: ['/ˈaʊə(r)/', '/ˈaʊər/', 'det.', '我们的', ['小学', '初中']],
    ourselves: ['/ˌaʊəˈselvz/', '/ˌaʊərˈselvz/', 'pron.', '我们自己', ['初中', '高中']],
    it: ['/ɪt/', '/ɪt/', 'pron.', '它；（作形式主语或宾语）', ['小学', '初中']],
    itself: ['/ɪtˈself/', '/ɪtˈself/', 'pron.', '它自己；本身', ['初中', '高中']],
    they: ['/ðeɪ/', '/ðeɪ/', 'pron.', '他们；她们；它们', ['小学', '初中']],
    is: ['/ɪz/', '/ɪz/', 'v.', '是（be 的第三人称单数现在时）', ['小学', '初中']],
    be: ['/biː; bi/', '/biː; bi/', 'v.', '是；存在；成为', ['小学', '初中']],
    being: ['/ˈbiːɪŋ/', '/ˈbiːɪŋ/', 'n.', '存在；生物；v. 是（be 的现在分词）', ['初中', '高中']],
    do: ['/duː; də/', '/duː; də/', 'v.', '做，干；aux. （构成疑问或否定）', ['小学', '初中']],
    does: ['/dʌz; dəz/', '/dʌz; dəz/', 'v.', '做（do 的第三人称单数）', ['小学', '初中']],
    not: ['/nɒt/', '/nɑːt/', 'adv.', '不，没有', ['小学', '初中']],
    can: ['/kæn; kən/', '/kæn; kən/', 'modal v.', '能够，可以；n. 罐头', ['小学', '初中']],
    or: ['/ɔː(r)/', '/ɔːr/', 'conj.', '或者，还是；否则', ['小学', '初中']],
    but: ['/bʌt; bət/', '/bʌt; bət/', 'conj.', '但是，然而；prep. 除……之外', ['小学', '初中']],
    yet: ['/jet/', '/jet/', 'conj.', '然而，但是；adv. 还，尚', ['初中', '高中', 'HKDSE']],
    if: ['/ɪf/', '/ɪf/', 'conj.', '如果，假如；是否', ['小学', '初中']],
    when: ['/wen/', '/wen/', 'conj.', '当……的时候；adv. 什么时候', ['小学', '初中']],
    what: ['/wɒt/', '/wɑːt/', 'pron.', '什么；……的事物', ['小学', '初中']],
    while: ['/waɪl/', '/waɪl/', 'conj.', '当……时候；然而；n. 一会儿', ['初中', '高中']],
    also: ['/ˈɔːlsəʊ/', '/ˈɔːlsoʊ/', 'adv.', '也，同样；而且', ['小学', '初中']],
    even: ['/ˈiːvn/', '/ˈiːvn/', 'adv.', '甚至，即使；adj. 均匀的；偶数的', ['初中', '高中']],
    still: ['/stɪl/', '/stɪl/', 'adv.', '仍然，依然；adj. 静止的', ['小学', '初中']],
    more: ['/mɔː(r)/', '/mɔːr/', 'det.', '更多的；adv. 更，更加', ['小学', '初中']],
    most: ['/məʊst/', '/moʊst/', 'adv.', '最；det. 大多数的', ['小学', '初中']],
    many: ['/ˈmeni/', '/ˈmeni/', 'det.', '许多的，大量的', ['小学', '初中']],
    few: ['/fjuː/', '/fjuː/', 'det.', '几个，少数的；几乎没有', ['初中', '高中']],
    each: ['/iːtʃ/', '/iːtʃ/', 'det.', '每个，各自的', ['小学', '初中']],
    all: ['/ɔːl/', '/ɔːl/', 'det.', '全部的，所有的；adv. 完全地', ['小学', '初中']],
    one: ['/wʌn/', '/wʌn/', 'num.', '一；pron. 一个人，一个', ['小学', '初中']],
    ten: ['/ten/', '/ten/', 'num.', '十', ['小学']],
    world: ['/wɜːld/', '/wɜːrld/', 'n.', '世界；地球；领域', ['小学', '初中'], 'In a world that keeps rushing forward, calm is precious.', '在一个不断奔跑的世界里，平静尤为珍贵。'],
    keep: ['/kiːp/', '/kiːp/', 'v.', '保持，继续；保留，保存', ['小学', '初中'], 'Keep practicing every day and you will see progress.', '每天坚持练习，你就会看到进步。'],
    rush: ['/rʌʃ/', '/rʌʃ/', 'v.', '冲，奔跑；仓促行事；n. 匆忙，高峰', ['初中', '高中'], 'There is no need to rush through the meal.', '没必要匆匆忙忙吃完这顿饭。'],
    forward: ['/ˈfɔːwəd/', '/ˈfɔːrwərd/', 'adv.', '向前，前进；adj. 向前的', ['初中', '高中'], 'We look forward to seeing you soon.', '我们期待很快见到你。'],
    people: ['/ˈpiːpl/', '/ˈpiːpl/', 'n.', '人们；民族；人民', ['小学', '初中']],
    fast: ['/fɑːst/', '/fæst/', 'adj.', '快的，迅速的；adv. 快速地', ['小学', '初中']],
    'fast-paced': ['/ˌfɑːst ˈpeɪst/', '/ˌfæst ˈpeɪst/', 'adj.', '快节奏的；高速运转的', ['高中', 'HKDSE', 'IELTS'], 'Many people are trapped in a fast-paced rhythm.', '许多人被困在快节奏的生活中。'],
    chase: ['/tʃeɪs/', '/tʃeɪs/', 'v.', '追逐，追赶；追求；n. 追捕', ['初中', '高中', 'HKDSE'], 'We chase deadlines from morning to night.', '我们从早到晚追逐着截止日期。'],
    deadline: ['/ˈdedlaɪn/', '/ˈdedlaɪn/', 'n.', '截止日期，最后期限', ['高中', 'HKDSE', 'CET4'], 'Make sure you submit the report before the deadline.', '请务必在截止日期前提交报告。'],
    scroll: ['/skrəʊl/', '/skroʊl/', 'v.', '（在屏幕上）滚动浏览，刷屏；n. 卷轴', ['高中', 'HKDSE'], 'Avoid scrolling through short videos late at night.', '避免深夜不停地刷短视频。'],
    through: ['/θruː/', '/θruː/', 'prep.', '穿过，通过；遍及；凭借', ['小学', '初中']],
    short: ['/ʃɔːt/', '/ʃɔːrt/', 'adj.', '短的；矮的；简短的', ['小学', '初中']],
    video: ['/ˈvɪdiəʊ/', '/ˈvɪdioʊ/', 'n.', '视频，录像', ['小学', '初中']],
    nonstop: ['/ˌnɒnˈstɒp/', '/ˌnɑːnˈstɑːp/', 'adv.', '不停地，不间断地；adj. 直达的，连续的', ['高中', 'HKDSE'], 'It rained nonstop for three days.', '雨不停地下了三天。'],
    constantly: ['/ˈkɒnstəntli/', '/ˈkɑːnstəntli/', 'adv.', '不断地，经常地，持续地', ['高中', 'HKDSE', 'CET4'], 'We constantly compare ourselves with others.', '我们不断地拿自己与他人比较。'],
    compare: ['/kəmˈpeə(r)/', '/kəmˈper/', 'v.', '比较，对比；把……比作', ['初中', '高中', 'HKDSE'], 'Do not compare your chapter one with someone else\'s chapter twenty.', '不要拿自己的第一章去和别人的第二十章比较。'],
    seem: ['/siːm/', '/siːm/', 'v.', '似乎，好像，看来', ['初中', '高中']],
    busy: ['/ˈbɪzi/', '/ˈbɪzi/', 'adj.', '忙碌的，繁忙的；占线的', ['小学', '初中']],
    equal: ['/ˈiːkwəl/', '/ˈiːkwəl/', 'v.', '等于，比得上；adj. 相等的，平等的', ['初中', '高中', 'HKDSE'], 'Being busy does not always equal being successful.', '忙碌并不总是等同于成功。'],
    successful: ['/səkˈsesfl/', '/səkˈsesfl/', 'adj.', '成功的，有成就的', ['初中', '高中', 'HKDSE']],
    feel: ['/fiːl/', '/fiːl/', 'v.', '感觉，觉得；触摸', ['小学', '初中']],
    tired: ['/ˈtaɪəd/', '/ˈtaɪərd/', 'adj.', '疲倦的，累的；厌倦的', ['小学', '初中']],
    empty: ['/ˈempti/', '/ˈempti/', 'adj.', '空的；空虚的；v. 倒空', ['初中', '高中']],
    therefore: ['/ˈðeəfɔː(r)/', '/ˈðerfɔːr/', 'adv.', '因此，所以，因而', ['高中', 'HKDSE', 'CET4']],
    become: ['/bɪˈkʌm/', '/bɪˈkʌm/', 'v.', '成为，变成', ['小学', '初中']],
    gentle: ['/ˈdʒentl/', '/ˈdʒentl/', 'adj.', '温和的，轻柔的，和缓的', ['初中', '高中', 'HKDSE'], 'Slow living has become a gentle choice for modern people.', '慢生活成为现代人一种温和的选择。'],
    choice: ['/tʃɔɪs/', '/tʃɔɪs/', 'n.', '选择，抉择；入选者', ['初中', '高中', 'HKDSE']],
    modern: ['/ˈmɒdn/', '/ˈmɑːdərn/', 'adj.', '现代的，当代的；时髦的', ['初中', '高中', 'HKDSE']],
    mean: ['/miːn/', '/miːn/', 'v.', '意味着，意思是；打算；adj. 吝啬的', ['小学', '初中']],
    lazy: ['/ˈleɪzi/', '/ˈleɪzi/', 'adj.', '懒惰的，懒散的', ['小学', '初中']],
    give: ['/ɡɪv/', '/ɡɪv/', 'v.', '给，给予；赠送；放弃（give up）', ['小学', '初中']],
    up: ['/ʌp/', '/ʌp/', 'adv.', '向上；起来；完全地', ['小学', '初中']],
    goal: ['/ɡəʊl/', '/ɡoʊl/', 'n.', '目标，目的；球门；进球得分', ['初中', '高中', 'HKDSE']],
    instead: ['/ɪnˈsted/', '/ɪnˈsted/', 'adv.', '反而，代替，作为替代', ['初中', '高中']],
    reclaim: ['/rɪˈkleɪm/', '/rɪˈkleɪm/', 'v.', '重新掌控，收回，开垦', ['高中', 'HKDSE', 'IELTS'], 'Slow living is about reclaiming our time and attention.', '慢生活是重新掌控我们的时间和注意力。'],
    time: ['/taɪm/', '/taɪm/', 'n.', '时间；次数；时代', ['小学', '初中']],
    thing: ['/θɪŋ/', '/θɪŋ/', 'n.', '事情，事物，东西', ['小学', '初中']],
    carelessly: ['/ˈkeələsli/', '/ˈkerləsli/', 'adv.', '粗心地，草率地，漫不经心地', ['初中', '高中']],
    same: ['/seɪm/', '/seɪm/', 'adj.', '相同的，同一的', ['小学', '初中']],
    enjoy: ['/ɪnˈdʒɔɪ/', '/ɪnˈdʒɔɪ/', 'v.', '享受，喜爱，欣赏', ['小学', '初中']],
    process: ['/ˈprəʊses/', '/ˈprɑːses/', 'n.', '过程，进程；步骤；v. 加工，处理', ['高中', 'HKDSE', 'CET4']],
    taste: ['/teɪst/', '/teɪst/', 'v.', '品尝，细品；尝起来；n. 味道，品味', ['初中', '高中']],
    food: ['/fuːd/', '/fuːd/', 'n.', '食物，食品', ['小学', '初中']],
    carefully: ['/ˈkeəfəli/', '/ˈkerfəli/', 'adv.', '仔细地，小心地，认真地', ['小学', '初中']],
    eat: ['/iːt/', '/iːt/', 'v.', '吃，进食', ['小学', '初中']],
    quickly: ['/ˈkwɪkli/', '/ˈkwɪkli/', 'adv.', '迅速地，匆忙地', ['小学', '初中']],
    work: ['/wɜːk/', '/wɜːrk/', 'v.', '工作；运转；n. 工作，作品', ['小学', '初中']],
    walk: ['/wɔːk/', '/wɔːk/', 'v.', '散步，步行；n. 散步', ['小学', '初中']],
    outside: ['/ˌaʊtˈsaɪd/', '/ˌaʊtˈsaɪd/', 'adv.', '在外面，出门；prep. 在……之外', ['小学', '初中']],
    breeze: ['/briːz/', '/briːz/', 'n.', '微风，和风；轻而易举的事', ['高中', 'HKDSE'], 'Step outside and feel the gentle breeze and sunlight.', '出门散步，感受微风与阳光。'],
    sunlight: ['/ˈsʌnlaɪt/', '/ˈsʌnlaɪt/', 'n.', '阳光，日光', ['初中', '高中']],
    rather: ['/ˈrɑːðə(r)/', '/ˈræðər/', 'adv.', '相当；宁愿；而不是（rather than）', ['初中', '高中']],
    than: ['/ðæn; ðən/', '/ðæn; ðən/', 'conj.', '比；（与 rather 连用）而不是', ['小学', '初中']],
    stare: ['/steə(r)/', '/ster/', 'v.', '盯着看，凝视（常与 at 连用）', ['初中', '高中', 'HKDSE']],
    screen: ['/skriːn/', '/skriːn/', 'n.', '屏幕；银幕；屏风；v. 筛选', ['初中', '高中']],
    day: ['/deɪ/', '/deɪ/', 'n.', '天，白昼；时代', ['小学', '初中']],
    talk: ['/tɔːk/', '/tɔːk/', 'v.', '交谈，谈话；n. 演讲，谈话', ['小学', '初中']],
    family: ['/ˈfæməli/', '/ˈfæməli/', 'n.', '家庭；家人', ['小学', '初中']],
    friend: ['/frend/', '/frend/', 'n.', '朋友，友人', ['小学', '初中']],
    without: ['/wɪˈðaʊt/', '/wɪˈðaʊt/', 'prep.', '没有，缺乏；不（做某事）', ['小学', '初中']],
    end: ['/end/', '/end/', 'v.', '结束，终止；n. 末端，结局', ['小学', '初中']],
    conversation: ['/ˌkɒnvəˈseɪʃn/', '/ˌkɑːnvərˈseɪʃn/', 'n.', '交谈，谈话，对话', ['初中', '高中', 'HKDSE']],
    teach: ['/tiːtʃ/', '/tiːtʃ/', 'v.', '教，教授，教会', ['小学', '初中']],
    notice: ['/ˈnəʊtɪs/', '/ˈnoʊtɪs/', 'v.', '注意到，留意；n. 通知，布告', ['初中', '高中']],
    small: ['/smɔːl/', '/smɔːl/', 'adj.', '小的，微小的', ['小学', '初中']],
    joy: ['/dʒɔɪ/', '/dʒɔɪ/', 'n.', '喜悦，幸福，乐事', ['初中', '高中']],
    fresh: ['/freʃ/', '/freʃ/', 'adj.', '新鲜的；清新的；精力充沛的', ['小学', '初中']],
    tea: ['/tiː/', '/tiː/', 'n.', '茶，茶叶', ['小学', '初中']],
    morning: ['/ˈmɔːnɪŋ/', '/ˈmɔːrnɪŋ/', 'n.', '早晨，上午', ['小学', '初中']],
    soft: ['/sɒft/', '/sɔːft/', 'adj.', '柔和的，柔软的；轻柔的', ['小学', '初中']],
    glow: ['/ɡləʊ/', '/ɡloʊ/', 'n.', '柔和的光芒，光辉；v. 发光，洋溢', ['高中', 'HKDSE'], 'The soft glow of sunset warmed the whole room.', '夕阳柔和的光芒温暖了整个房间。'],
    sunset: ['/ˈsʌnset/', '/ˈsʌnset/', 'n.', '日落，夕阳，傍晚', ['初中', '高中']],
    quiet: ['/ˈkwaɪət/', '/ˈkwaɪət/', 'adj.', '安静的，宁静的；v. 使安静', ['小学', '初中']],
    growth: ['/ɡrəʊθ/', '/ɡroʊθ/', 'n.', '生长，成长，增长', ['初中', '高中', 'HKDSE']],
    plant: ['/plɑːnt/', '/plænt/', 'n.', '植物；工厂；v. 种植', ['小学', '初中']],
    windowsill: ['/ˈwɪndəʊsɪl/', '/ˈwɪndoʊsɪl/', 'n.', '窗台', ['高中', 'HKDSE']],
    ordinary: ['/ˈɔːdnri/', '/ˈɔːrdneri/', 'adj.', '普通的，平凡的，日常的', ['初中', '高中', 'HKDSE']],
    moment: ['/ˈməʊmənt/', '/ˈmoʊmənt/', 'n.', '时刻，片刻，瞬间', ['初中', '高中']],
    easily: ['/ˈiːzəli/', '/ˈiːzəli/', 'adv.', '容易地，轻易地', ['小学', '初中']],
    warm: ['/wɔːm/', '/wɔːrm/', 'v.', '使温暖；adj. 温暖的，热情的', ['小学', '初中']],
    heart: ['/hɑːt/', '/hɑːrt/', 'n.', '心，内心；核心', ['小学', '初中']],
    down: ['/daʊn/', '/daʊn/', 'adv.', '向下；减慢；prep. 沿着', ['小学', '初中']],
    mind: ['/maɪnd/', '/maɪnd/', 'n.', '头脑，内心，思想；v. 介意', ['小学', '初中']],
    get: ['/ɡet/', '/ɡet/', 'v.', '获得，得到；变得；到达', ['小学', '初中']],
    space: ['/speɪs/', '/speɪs/', 'n.', '空间；空隙；太空', ['小学', '初中']],
    rest: ['/rest/', '/rest/', 'v.', '休息，歇息；n. 休息；其余部分', ['小学', '初中']],
    think: ['/θɪŋk/', '/θɪŋk/', 'v.', '思考，认为，想', ['小学', '初中']],
    clearly: ['/ˈklɪəli/', '/ˈklɪrli/', 'adv.', '清晰地，清楚地；明显地', ['初中', '高中']],
    about: ['/əˈbaʊt/', '/əˈbaʊt/', 'prep.', '关于；大约', ['小学', '初中']],
    truly: ['/ˈtruːli/', '/ˈtruːli/', 'adv.', '真正地，真诚地，确实', ['初中', '高中']],
    want: ['/wɒnt/', '/wɑːnt/', 'v.', '想要，希望；需要', ['小学', '初中']],
    follow: ['/ˈfɒləʊ/', '/ˈfɑːloʊ/', 'v.', '跟随，遵循；理解', ['小学', '初中']],
    crowd: ['/kraʊd/', '/kraʊd/', 'n.', '人群，群众；v. 拥挤', ['初中', '高中', 'HKDSE']],
    blindly: ['/ˈblaɪndli/', '/ˈblaɪndli/', 'adv.', '盲目地，不加思索地', ['高中', 'HKDSE']],
    course: ['/kɔːs/', '/kɔːrs/', 'n.', '课程；过程；当然（of course）', ['小学', '初中']],
    easy: ['/ˈiːzi/', '/ˈiːzi/', 'adj.', '容易的，轻松的', ['小学', '初中']],
    life: ['/laɪf/', '/laɪf/', 'n.', '生活；生命；一生', ['小学', '初中']],
    exist: ['/ɪɡˈzɪst/', '/ɪɡˈzɪst/', 'v.', '存在，生存', ['初中', '高中', 'HKDSE']],
    need: ['/niːd/', '/niːd/', 'v.', '需要；n. 需要，需求', ['小学', '初中']],
    huge: ['/hjuːdʒ/', '/hjuːdʒ/', 'adj.', '巨大的，庞大的', ['初中', '高中']],
    change: ['/tʃeɪndʒ/', '/tʃeɪndʒ/', 'n.', '改变，变化；零钱；v. 改变', ['小学', '初中']],
    minute: ['/ˈmɪnɪt/', '/ˈmɪnɪt/', 'n.', '分钟；片刻', ['小学', '初中']],
    make: ['/meɪk/', '/meɪk/', 'v.', '制造，使，产生', ['小学', '初中']],
    race: ['/reɪs/', '/reɪs/', 'n.', '竞赛，赛跑；种族；v. 赛跑', ['初中', '高中']],
    finish: ['/ˈfɪnɪʃ/', '/ˈfɪnɪʃ/', 'v.', '完成，结束；n. 结尾', ['小学', '初中']],
    as: ['/æz; əz/', '/æz; əz/', 'adv.', '同样地；conj. 当……时；因为；prep. 作为', ['小学', '初中']],
    possible: ['/ˈpɒsəbl/', '/ˈpɑːsəbl/', 'adj.', '可能的，做得到的', ['小学', '初中']],
    part: ['/pɑːt/', '/pɑːrt/', 'n.', '部分；角色；零件', ['小学', '初中']],
    lie: ['/laɪ/', '/laɪ/', 'v.', '在于（lie in）；躺；说谎', ['初中', '高中']],
    power: ['/ˈpaʊə(r)/', '/ˈpaʊər/', 'n.', '力量，能力；电力；权力', ['初中', '高中', 'HKDSE']],
    deep: ['/diːp/', '/diːp/', 'adj.', '深的，深入的；专心的', ['小学', '初中']],
    digital: ['/ˈdɪdʒɪtl/', '/ˈdɪdʒɪtl/', 'adj.', '数字的，数码的', ['初中', '高中', 'HKDSE']],
    distraction: ['/dɪˈstrækʃn/', '/dɪˈstrækʃn/', 'n.', '分心，干扰，使人分心的事物', ['高中', 'HKDSE', 'IELTS'], 'Turning off notifications removes unnecessary distractions.', '关闭消息通知可以消除不必要的干扰。'],
    notification: ['/ˌnəʊtɪfɪˈkeɪʃn/', '/ˌnoʊtɪfɪˈkeɪʃn/', 'n.', '通知，消息提醒', ['高中', 'HKDSE']],
    alert: ['/əˈlɜːt/', '/əˈlɜːrt/', 'n.', '提醒，警报；adj. 警觉的', ['高中', 'HKDSE']],
    interrupt: ['/ˌɪntəˈrʌpt/', '/ˌɪntəˈrʌpt/', 'v.', '打断，中断，打扰', ['初中', '高中', 'HKDSE'], 'Constant alerts interrupt our train of thought.', '不断弹出的提醒会打断我们的思路。'],
    memory: ['/ˈmeməri/', '/ˈmeməri/', 'n.', '记忆，记忆力；回忆', ['初中', '高中']],
    creativity: ['/ˌkriːeɪˈtɪvəti/', '/ˌkriːeɪˈtɪvəti/', 'n.', '创造力，创意', ['高中', 'HKDSE', 'IELTS']],
    calm: ['/kɑːm/', '/kɑːm/', 'adj.', '平静的，沉着的；v. 使平静', ['初中', '高中']],
    balance: ['/ˈbæləns/', '/ˈbæləns/', 'n.', '平衡，均衡；v. 使平衡', ['初中', '高中', 'HKDSE']],
    knowledge: ['/ˈnɒlɪdʒ/', '/ˈnɑːlɪdʒ/', 'n.', '知识，学问，了解', ['初中', '高中']],
    curious: ['/ˈkjʊəriəs/', '/ˈkjʊriəs/', 'adj.', '好奇的，求知欲强的', ['初中', '高中']],
    improve: ['/ɪmˈpruːv/', '/ɪmˈpruːv/', 'v.', '改善，提高，进步', ['初中', '高中']],
    study: ['/ˈstʌdi/', '/ˈstʌdi/', 'v.', '学习，研究；n. 学习，书房', ['小学', '初中']],
    read: ['/riːd/', '/riːd/', 'v.', '阅读，朗读，理解', ['小学', '初中']],
    reading: ['/ˈriːdɪŋ/', '/ˈriːdɪŋ/', 'n.', '阅读；读物', ['小学', '初中']],
    brain: ['/breɪn/', '/breɪn/', 'n.', '大脑，头脑；智力', ['初中', '高中']],
    build: ['/bɪld/', '/bɪld/', 'v.', '建立，建造，培养', ['小学', '初中']],
    clear: ['/klɪə(r)/', '/klɪr/', 'adj.', '清晰的，清楚的；v. 清除', ['小学', '初中']],
    simple: ['/ˈsɪmpl/', '/ˈsɪmpl/', 'adj.', '简单的，朴素的', ['小学', '初中']],
    step: ['/step/', '/step/', 'n.', '步骤，脚步；v. 迈步', ['小学', '初中']],
    phone: ['/fəʊn/', '/foʊn/', 'n.', '手机，电话；v. 打电话', ['小学', '初中']],
    away: ['/əˈweɪ/', '/əˈweɪ/', 'adv.', '离开，远离，在远处', ['小学', '初中']],
    task: ['/tɑːsk/', '/tæsk/', 'n.', '任务，作业，工作', ['初中', '高中']],
    single: ['/ˈsɪŋɡl/', '/ˈsɪŋɡl/', 'adj.', '单一的，单个的；单身的', ['初中', '高中']],
    reward: ['/rɪˈwɔːd/', '/rɪˈwɔːrd/', 'n.', '回报，奖励；v. 奖励，酬谢', ['高中', 'HKDSE']],
    stronger: ['/ˈstrɒŋɡə(r)/', '/ˈstrɔːŋɡər/', 'adj.', '更强大的，更牢固的（strong 的比较级）', ['小学', '初中']],
    better: ['/ˈbetə(r)/', '/ˈbetər/', 'adj.', '更好的；adv. 更好地', ['小学', '初中']],
    understand: ['/ˌʌndəˈstænd/', '/ˌʌndərˈstænd/', 'v.', '理解，明白，懂得', ['小学', '初中']],
    hello: ['/həˈləʊ/', '/həˈloʊ/', 'interj.', '你好，喂（打招呼用语）', ['小学']],
    thank: ['/θæŋk/', '/θæŋk/', 'v.', '感谢，谢谢', ['小学']],
    student: ['/ˈstjuːdnt/', '/ˈstuːdnt/', 'n.', '学生，学者', ['小学', '初中']],
    teacher: ['/ˈtiːtʃə(r)/', '/ˈtiːtʃər/', 'n.', '老师，教师', ['小学', '初中']],
    school: ['/skuːl/', '/skuːl/', 'n.', '学校，学院', ['小学', '初中']],
    english: ['/ˈɪŋɡlɪʃ/', '/ˈɪŋɡlɪʃ/', 'n.', '英语；英国人；adj. 英语的，英国的', ['小学', '初中']],
    book: ['/bʊk/', '/bʊk/', 'n.', '书，书籍；v. 预订', ['小学', '初中']],
    dictionary: ['/ˈdɪkʃənri/', '/ˈdɪkʃəneri/', 'n.', '词典，字典', ['小学', '初中']]
  };

  // 不规则词形与常见屈折还原映射
  const LEMMA_MAP = {
    apples: 'apple',
    bananas: 'banana',
    oranges: 'orange',
    keeps: 'keep',
    rushing: 'rush',
    deadlines: 'deadline',
    videos: 'video',
    equals: 'equal',
    seems: 'seem',
    goals: 'goal',
    doing: 'do',
    things: 'thing',
    eating: 'eat',
    working: 'work',
    staring: 'stare',
    screens: 'screen',
    friends: 'friend',
    teaches: 'teach',
    joys: 'joy',
    plants: 'plant',
    moments: 'moment',
    overlooked: 'overlook',
    hearts: 'heart',
    minds: 'mind',
    following: 'follow',
    responsibilities: 'responsibility',
    changes: 'change',
    minutes: 'minute',
    lies: 'lie',
    habits: 'habit',
    distractions: 'distraction',
    notifications: 'notification',
    alerts: 'alert',
    interrupts: 'interrupt',
    tasks: 'task',
    rewards: 'reward',
    steps: 'step',
    phones: 'phone',
    students: 'student',
    teachers: 'teacher',
    books: 'book',
    beauties: 'beauty',
    journeys: 'journey',
    differences: 'difference',
    focused: 'focus',
    focusing: 'focus'
  };

  // 中文词语 -> 常用英文对应（用于中译英快捷候选词 & 离线查中文词）
  const ZH_TO_EN = {
    '苹果': { translated: 'apple', candidates: ['apple'] },
    '香蕉': { translated: 'banana', candidates: ['banana'] },
    '橙子': { translated: 'orange', candidates: ['orange'] },
    '桔子': { translated: 'orange', candidates: ['orange'] },
    '和': { translated: 'and', candidates: ['and'] },
    '其他人': { translated: 'others', candidates: ['others'] },
    '别人': { translated: 'others', candidates: ['others'] },
    '专注': { translated: 'focus', candidates: ['focus', 'attention'] },
    '注意力': { translated: 'attention', candidates: ['attention', 'focus'] },
    '焦虑': { translated: 'anxious', candidates: ['anxious'] },
    '旅程': { translated: 'journey', candidates: ['journey'] },
    '宝贵的': { translated: 'valuable', candidates: ['valuable'] },
    '责任': { translated: 'responsibility', candidates: ['responsibility'] },
    '习惯': { translated: 'habit', candidates: ['habit', 'lifestyle'] },
    '生活方式': { translated: 'lifestyle', candidates: ['lifestyle', 'living'] },
    '节奏': { translated: 'rhythm', candidates: ['rhythm'] },
    '美好': { translated: 'beauty', candidates: ['beauty'] },
    '美丽': { translated: 'beauty', candidates: ['beauty'] },
    '慢生活': { translated: 'slow living', candidates: ['slow', 'living', 'lifestyle'] },
    '真诚地': { translated: 'sincerely', candidates: ['sincerely'] },
    '忽视': { translated: 'overlook', candidates: ['overlook'] },
    '差异': { translated: 'difference', candidates: ['difference'] },
    '区别': { translated: 'difference', candidates: ['difference'] },
    '你好': { translated: 'Hello!', candidates: ['hello'] },
    '谢谢': { translated: 'Thank you!', candidates: ['thank'] },
    '词典': { translated: 'dictionary', candidates: ['dictionary'] },
    '学生': { translated: 'student', candidates: ['student'] },
    '老师': { translated: 'teacher', candidates: ['teacher'] },
    '知识': { translated: 'knowledge', candidates: ['knowledge'] },
    '欢迎使用威学查词！': { translated: 'Welcome to WeiXue Dictionary!', candidates: ['dictionary'] }
  };

  function cleanLookupKey(word) {
    return String(word || '')
      .trim()
      .toLowerCase()
      .replace(/^[^a-zÀ-ÖØ-öø-ÿ]+|[^a-zÀ-ÖØ-öø-ÿ]+$/gi, '');
  }

  function resolveLemma(key) {
    if (!key) return '';
    if (FULL_WORDS[key] || COMPACT_WORDS[key]) return key;
    if (LEMMA_MAP[key]) return LEMMA_MAP[key];
    if (key.endsWith('ies') && key.length > 4) {
      const stem = key.slice(0, -3) + 'y';
      if (FULL_WORDS[stem] || COMPACT_WORDS[stem]) return stem;
    }
    if (key.endsWith('es') && key.length > 3) {
      const stem = key.slice(0, -2);
      if (FULL_WORDS[stem] || COMPACT_WORDS[stem]) return stem;
    }
    if (key.endsWith('s') && key.length > 3 && !key.endsWith('ss')) {
      const stem = key.slice(0, -1);
      if (FULL_WORDS[stem] || COMPACT_WORDS[stem]) return stem;
    }
    if (key.endsWith('ed') && key.length > 4) {
      for (const stem of [key.slice(0, -2), key.slice(0, -1)]) {
        if (FULL_WORDS[stem] || COMPACT_WORDS[stem]) return stem;
      }
    }
    if (key.endsWith('ing') && key.length > 5) {
      for (const stem of [key.slice(0, -3), key.slice(0, -3) + 'e']) {
        if (FULL_WORDS[stem] || COMPACT_WORDS[stem]) return stem;
      }
    }
    return key;
  }

  function buildFromCompact(displayWord, key, row) {
    const [uk, us, pos, meaning, examTags, exEn, exZh] = row;
    const forms = displayWord.toLowerCase() !== key
      ? [{ label: '原形', word: key }]
      : [];
    const tags = Array.isArray(examTags) ? examTags : ['常用词'];
    const defaultSrc = tags.length ? `${tags[tags.length - 1]}真题例句` : '英语真题例句';
    const examples = exEn
      ? [{ en: exEn, zh: exZh || '', tag: meaning.split(/[；，。（(]/)[0] || '例句', source: defaultSrc }]
      : [];
    return {
      kind: 'word',
      word: displayWord || key,
      lemma: key,
      isCompactLocal: true,
      summary: `${displayWord || key}（${pos}）核心释义为“${meaning.split(/[；。]/)[0]}”，是英语学习中的常用核心词汇。`,
      ukPhonetic: uk,
      usPhonetic: us,
      definitions: [{ pos, meaning }],
      examTags: tags,
      forms,
      examples,
      phrases: [],
      synonyms: [],
      enDefinitions: [],
      etymology: ''
    };
  }

  function getLocalWord(rawWord) {
    const clean = cleanLookupKey(rawWord);
    if (!clean) return null;
    if (FULL_WORDS[clean]) {
      return { kind: 'word', ...FULL_WORDS[clean] };
    }
    if (COMPACT_WORDS[clean]) {
      return buildFromCompact(clean, clean, COMPACT_WORDS[clean]);
    }
    const lemma = resolveLemma(clean);
    if (lemma && lemma !== clean) {
      if (FULL_WORDS[lemma]) {
        const base = FULL_WORDS[lemma];
        return {
          kind: 'word',
          ...base,
          word: clean,
          lemma,
          forms: [{ label: '词元原形', word: lemma }].concat(base.forms || [])
        };
      }
      if (COMPACT_WORDS[lemma]) {
        return buildFromCompact(clean, lemma, COMPACT_WORDS[lemma]);
      }
    }
    return null;
  }

  function getLocalBrief(rawWord) {
    const entry = getLocalWord(rawWord);
    if (!entry) return null;
    const firstDef = entry.definitions && entry.definitions[0];
    return {
      word: entry.word,
      ukPhonetic: entry.ukPhonetic || '',
      usPhonetic: entry.usPhonetic || '',
      definitions: entry.definitions || [],
      brief: firstDef ? `${firstDef.pos} ${firstDef.meaning}` : ''
    };
  }

  function searchSuggestions(prefix, limit = 6) {
    const q = String(prefix || '').trim().toLowerCase();
    if (!q) return [];
    const results = [];
    const seen = new Set();

    // 中文前缀匹配
    if (/[\u4e00-\u9fff]/.test(q)) {
      Object.keys(ZH_TO_EN).forEach((zh) => {
        if (zh.includes(q) && results.length < limit) {
          results.push({
            word: zh,
            brief: ZH_TO_EN[zh].translated,
            badge: '中英'
          });
        }
      });
      return results;
    }

    const allKeys = Object.keys(FULL_WORDS).concat(Object.keys(COMPACT_WORDS));
    // 先前缀匹配
    for (const k of allKeys) {
      if (seen.has(k)) continue;
      if (k.startsWith(q)) {
        seen.add(k);
        const brief = getLocalBrief(k);
        results.push({
          word: k,
          brief: brief ? brief.brief : '',
          badge: '英中'
        });
        if (results.length >= limit) break;
      }
    }
    // 不足时子串匹配
    if (results.length < limit && q.length >= 2) {
      for (const k of allKeys) {
        if (seen.has(k)) continue;
        if (k.includes(q)) {
          seen.add(k);
          const brief = getLocalBrief(k);
          results.push({
            word: k,
            brief: brief ? brief.brief : '',
            badge: '英中'
          });
          if (results.length >= limit) break;
        }
      }
    }
    return results;
  }

  function getLocalZhTranslation(query) {
    const q = String(query || '').trim();
    const hit = ZH_TO_EN[q];
    if (!hit) return null;
    const candidates = (hit.candidates || []).map((w) => {
      const info = getLocalBrief(w);
      return {
        word: w,
        ukPhonetic: info ? info.ukPhonetic : '',
        usPhonetic: info ? info.usPhonetic : '',
        pos: info && info.definitions[0] ? info.definitions[0].pos : '',
        meaning: info && info.definitions[0] ? info.definitions[0].meaning : ''
      };
    });
    return {
      kind: 'translation',
      sourceText: q,
      translatedText: hit.translated,
      sourceLang: 'zh',
      targetLang: 'en',
      keywords: [],
      candidates
    };
  }

  global.DictLocalDB = {
    FULL_WORDS,
    COMPACT_WORDS,
    ZH_TO_EN,
    cleanLookupKey,
    resolveLemma,
    getLocalWord,
    getLocalBrief,
    searchSuggestions,
    getLocalZhTranslation
  };
})(window);
