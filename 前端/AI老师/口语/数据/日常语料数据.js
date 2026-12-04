(function (global) {
  'use strict';

  const STORAGE_DAILY_TOPICS = 'weixue_speaking_daily_topics_v1';
  const STORAGE_DAILY_DIFFICULTY = 'weixue_speaking_daily_diff_v1';
  const STORAGE_DAILY_HISTORY = 'weixue_speaking_daily_history_v1';

  function getActiveSpeakingContext() {
    // HKDSE 口语训练与模考统一以“即将参考 HKDSE 的考生”身份，严格按考评局 Paper 4 官方 0–7 标准评核，不随体系或年级增减标准
    const grade = 'HKDSE 应考考生';
    const std = {
      tier: 'hkdse_official',
      grade,
      shortLabel: 'HKDSE Paper 4 官方 0–7 标准',
      scaleLabel: 'HKDSE Paper 4 (0–7分)',
      targetLevel: '冲刺 Level 5–5**',
      summaryLine: '严格按香港考评局 HKDSE Paper 4《DSE口语评分标准》0–7 整数等级制评核',
      criteriaBullets: [
        'Pronunciation & delivery (0–7)：声量投射、音素连音清晰度、自然语流与高级语调',
        'Communication strategies (0–7)：得体肢体眼神交流、发起/维持/回应/点名互动策略',
        'Vocabulary & language patterns (0–7)：词汇广度准确度、多样化句式及即时重述(rephrase)',
        'Ideas & organization (0–7)：切题论点深度细节、条理衔接与自然延展对话'
      ]
    };
    return {
      profile: { examSystem: '香港DSE考试体系', grade },
      grade,
      std
    };
  }

  const DAILY_TOPIC_GROUPS = [
    {
      group: '情感生活',
      items: [
        { id: 'Pets', en: 'Pets', zh: '宠物' },
        { id: 'Parenting', en: 'Parenting', zh: '亲子育儿' },
        { id: 'Emotions', en: 'Emotions', zh: '情感心理' },
        { id: 'DIY', en: 'DIY', zh: '手工园艺' },
        { id: 'Home', en: 'Home', zh: '家居好物' }
      ]
    },
    {
      group: '生活美学',
      items: [
        { id: 'Food', en: 'Food', zh: '美食' },
        { id: 'Travel', en: 'Travel', zh: '旅行' },
        { id: 'Fitness', en: 'Fitness', zh: '健身健康' },
        { id: 'Fashion', en: 'Fashion', zh: '时尚美妆' },
        { id: 'DailyVlog', en: 'DailyVlog', zh: '日常vlog' }
      ]
    },
    {
      group: '知识视野',
      items: [
        { id: 'BusinessEnglish', en: 'BusinessEnglish', zh: '商务英语' },
        { id: 'Finance', en: 'Finance', zh: '财经商业' },
        { id: 'Tech', en: 'Tech', zh: '科技数码' },
        { id: 'Coding', en: 'Coding', zh: '编程设计' },
        { id: 'StudyAbroad', en: 'StudyAbroad', zh: '留学申请' },
        { id: 'TestPrep', en: 'TestPrep', zh: '备考刷分' },
        { id: 'News', en: 'News', zh: '国际时事' },
        { id: 'Humanities', en: 'Humanities', zh: '人文社科' },
        { id: 'Edutainment', en: 'Edutainment', zh: '干货科普' }
      ]
    },
    {
      group: '娱乐风尚',
      items: [
        { id: 'Anime', en: 'Anime', zh: '动漫二次元' },
        { id: 'Gaming', en: 'Gaming', zh: '电子游戏' },
        { id: 'MoviesMusic', en: 'MoviesMusic', zh: '影视音乐' },
        { id: 'VarietyShows', en: 'VarietyShows', zh: '综艺节目' },
        { id: 'Celebrity', en: 'Celebrity', zh: '名人故事' }
      ]
    }
  ];

  const DAILY_DIFFICULTIES = [
    {
      id: 'L1',
      badge: 'LV1',
      pillLabel: '初级',
      name: '初级',
      descLine1: '口语表达困难',
      descLine2: '词汇量有限',
      badgeColor: '#4ade80'
    },
    {
      id: 'L2',
      badge: 'LV2',
      pillLabel: '中级',
      name: '中级',
      descLine1: '能日常交流',
      descLine2: '但不流畅',
      badgeColor: '#fbbf24'
    },
    {
      id: 'L3',
      badge: 'LV3',
      pillLabel: '高级',
      name: '高级',
      descLine1: '口语经验丰富',
      descLine2: '表达流畅',
      badgeColor: '#fb923c'
    }
  ];

  const DAILY_SCENE_CATEGORIES = [
    '热门', '关于我', '日常生活', '学校生活', '人际交往', '出行', '饮食与健康', '节日与假期', '自然生态', '其他'
  ];

  const DAILY_SCENES = [
    {
      id: 'self_intro',
      zh: '自我介绍',
      en: 'Self-Introduction',
      cover: '资源/封面/自我介绍.jpg',
      categories: ['热门', '关于我', '学校生活', '人际交往'],
      quickFeatured: true,
      starterByLevel: {
        L1: {
          en: "Hi there! Glad to meet you. What is your name, and which grade are you in?",
          zh: '你好呀！很高兴认识你，你叫什么名字，现在读几年级呢？'
        },
        L2: {
          en: "Nice to meet you! Could you introduce yourself briefly—what's your favorite subject or hobby outside class?",
          zh: '很高兴认识你！能简单介绍一下自己吗？课余最喜欢哪门学科或爱好？'
        },
        L3: {
          en: "Hello! Imagine we just met at a summer exchange camp. How would you introduce yourself and what makes you unique?",
          zh: '你好！假设我们在暑期交流营刚认识，你会怎么介绍自己的性格与亮点？'
        }
      },
      quickReplies: {
        L1: ['Hi! My name is Alex.', 'I am in Form Three this year.', 'Nice to meet you too!'],
        L2: ["Hi, I'm Alex and I'm keen on science and basketball.", 'I usually spend my weekends reading or drawing.', 'I hope to improve my spoken English with you!'],
        L3: ["Hi there! I'm Alex—people say I'm curious and easy-going.", "Outside school, I enjoy coding small tools and debating.", "I'm excited to share ideas and sharpen my fluency."]
      }
    },
    {
      id: 'hobbies',
      zh: '兴趣爱好',
      en: 'Interests and Hobbies',
      cover: '资源/封面/兴趣爱好.jpg',
      categories: ['热门', '关于我', '日常生活'],
      quickFeatured: true,
      starterByLevel: {
        L1: {
          en: "Everyone loves relaxing! What hobby do you enjoy in your free time?",
          zh: '大家都会挑喜欢的事放松一下！你空闲时最喜欢做什么？'
        },
        L2: {
          en: "What hobby takes up most of your weekend, and how did you get interested in it?",
          zh: '周末哪项爱好最吸引你？最初是怎么喜欢上的？'
        },
        L3: {
          en: "Hobbies often reflect who we are. Tell me about a passion of yours and how it helps you unwind or grow.",
          zh: '兴趣常能折射性格，和我聊聊一项让你着迷、并带给你成长或放松的爱好吧！'
        }
      },
      quickReplies: {
        L1: ['I like drawing pictures.', 'I love listening to pop music.', 'Playing badminton is my favorite.'],
        L2: ['I enjoy sketching whenever I want to relax.', 'I started playing basketball when I was ten.', 'Music helps me stay focused after homework.'],
        L3: ['Photography helps me slow down and notice everyday beauty.', "Even when school gets hectic, I carve out time for guitar.", "I've picked up digital illustration over the past year."]
      }
    },
    {
      id: 'ask_help',
      zh: '求助/帮忙',
      en: 'Ask for Help & Help Others',
      cover: '资源/封面/求助问路.jpg',
      categories: ['热门', '人际交往', '日常生活', '学校生活'],
      quickFeatured: true,
      starterByLevel: {
        L1: {
          en: "Sometimes we all need a hand! Imagine you can't find the library—how would you ask me politely?",
          zh: '遇到问题别怕开口！假设你找不到图书馆，你会怎样礼貌地问我呢？'
        },
        L2: {
          en: "Suppose you dropped your notes or missed a math question. How do you ask a classmate or stranger for help nicely?",
          zh: '假如笔记弄混或遇到难题，你会如何礼貌地向同学或路人求助？'
        },
        L3: {
          en: "Helping each other builds trust! Let's role-play: I'm carrying heavy project boards near the lift—what would you say?",
          zh: '互帮互助很温暖！我们来情景模拟：我抱着很重的展板走到电梯口，你会怎么主动搭话帮忙？'
        }
      },
      quickReplies: {
        L1: ['Excuse me, can you help me?', 'Could you show me the way to the library?', 'Thank you so much!'],
        L2: ['Excuse me, would you mind helping me carry these books?', 'Could you explain this homework problem to me?', 'Sure, let me give you a hand!'],
        L3: ["Those look quite heavy—would you like me to hold the lift door?", "I'd be happy to lend a hand if you're in a rush.", "Thanks a million, I really appreciate your kindness!"]
      }
    },
    {
      id: 'school_life',
      zh: '校园生活',
      en: 'School Life',
      cover: '资源/封面/校园生活.jpg',
      categories: ['热门', '学校生活', '人际交往'],
      starterByLevel: {
        L1: {
          en: "School days are full of fun! What is your favorite class or break-time game?",
          zh: '校园生活丰富多彩！你最喜欢哪门课，或者课间爱玩什么？'
        },
        L2: {
          en: "How is your school life going lately? Tell me about a fun moment with your classmates.",
          zh: '最近的校园生活怎么样？分享一件和同学们发生的趣事吧。'
        },
        L3: {
          en: "Balancing study pressure and vibrant campus memories is an art. What has been the highlight of your school term?",
          zh: '学习压力与校园回忆交织在一起，这学期最让你印象深刻的校园时刻是什么？'
        }
      },
      quickReplies: {
        L1: ['I like English class best.', 'My classmates are very friendly.', 'We play together during recess.'],
        L2: ['Our science experiment this week was super exciting.', 'I usually have lunch and chat with my deskmate.', 'Sports Day is the best event at school.'],
        L3: ["Working on our group presentation really brought our class closer.", 'Despite busy exam prep, recess chats keep my spirits high.', "Our teacher encourages open debates rather than rote memorization."]
      }
    },
    {
      id: 'shopping',
      zh: '购物',
      en: 'Shopping',
      cover: '资源/封面/日常购物.jpg',
      categories: ['热门', '日常生活', '出行'],
      starterByLevel: {
        L1: {
          en: "Welcome to our sunny supermarket! What snack or drink would you like to buy today?",
          zh: '欢迎来到阳光超市！今天你想买些什么零食或饮料呀？'
        },
        L2: {
          en: "Let's role-play at a shop! I'm the shop assistant—can I help you find a gift or ask about sizes?",
          zh: '模拟逛商店！我是店员，想挑选礼物还是问问尺码和价格？'
        },
        L3: {
          en: "Smart shopping matters! When buying electronics or clothes, do you prefer comparing reviews online or visiting physical stores?",
          zh: '理性消费很重要！挑电子产品或衣物时，你更偏爱网购比价还是实体店体验？'
        }
      },
      quickReplies: {
        L1: ['I want to buy some apples.', 'How much is this notebook?', 'Can I pay by card?'],
        L2: ["I'm looking for a birthday gift for my friend.", 'Do you have this T-shirt in a medium size?', 'Could I get a receipt, please?'],
        L3: ["I usually check customer reviews before heading into a store.", 'Is there a student discount or seasonal promotion available?', "If it doesn't fit, what's your return policy within seven days?"]
      }
    },
    {
      id: 'dining',
      zh: '就餐',
      en: 'Dining',
      cover: '资源/封面/餐厅点餐.jpg',
      categories: ['热门', '饮食与健康', '日常生活'],
      starterByLevel: {
        L1: {
          en: "Welcome! What yummy food do you like to order when you eat out with family?",
          zh: '欢迎光临！和家人外出吃饭时，你最喜欢点什么美食？'
        },
        L2: {
          en: "Waiter mode on! Imagine we're in a cozy restaurant. Can you order a meal and a drink in English?",
          zh: '点餐模拟开启！假设我们在餐厅里，试着用英语点一份主食和一杯饮品吧。'
        },
        L3: {
          en: "Food brings people together! What dish could you describe vividly to a friend visiting your city for the first time?",
          zh: '美食能拉近距离！如果要向初次来访的朋友推荐一道本地招牌菜，你会怎么形容它？'
        }
      },
      quickReplies: {
        L1: ['I would like chicken and rice.', 'Can I have some warm water, please?', 'The food is very delicious!'],
        L2: ["Could I see the menu and today's specials, please?", "I'd like grilled salmon with less salt.", 'Could we have the bill when you have a moment?'],
        L3: ["I'd love to recommend our local dim sum—it's savory and comforting.", "Do you have any vegetarian options without peanuts?", "The balance of crispy texture and rich aroma makes it unforgettable."]
      }
    },
    {
      id: 'weather',
      zh: '天气与气候',
      en: 'Weather and Climate',
      cover: '资源/封面/天气变化.jpg',
      categories: ['热门', '自然生态', '出行'],
      starterByLevel: {
        L1: {
          en: "Look outside! Is it sunny, cloudy, or rainy where you are today? What weather do you like best?",
          zh: '看看窗外！你那儿今天是晴天、多云还是下雨呀？你最喜欢哪种天气？'
        },
        L2: {
          en: "Weather easily changes our weekend plans! Do you prefer cool autumn days or warm sunny summers?",
          zh: '天气总会影响周末安排！你更偏爱凉爽的秋日还是明媚的夏天？'
        },
        L3: {
          en: "Have you noticed seasonal weather patterns shifting lately? Let's chat about your ideal season and weather surprises.",
          zh: '你有留意近年来季节天气的变化吗？聊聊你最爱的季节，或者难忘的天气经历吧。'
        }
      },
      quickReplies: {
        L1: ['It is sunny and warm today.', 'I like cool autumn days.', 'I bring an umbrella when it rains.'],
        L2: ['Today feels humid, so I prefer staying indoors.', 'Autumn breeze is perfect for hiking with friends.', 'Sudden rain showers often catch commuters off guard.'],
        L3: ["Crisp autumn mornings lift my mood right away.", 'Sudden typhoons remind us how vital accurate forecasts are.', "Unlike sticky summer afternoons, gentle sunshowers feel refreshing."]
      }
    },
    {
      id: 'environment',
      zh: '环境保护',
      en: 'Environmental Protection',
      cover: '资源/封面/环境保护.jpg',
      categories: ['热门', '自然生态', '其他'],
      starterByLevel: {
        L1: {
          en: "Our Earth needs love! What small green habit do you do, like saving water or turning off lights?",
          zh: '地球需要大家一起守护！你平时会做哪些环保小习惯，比如随手关灯或节约用水？'
        },
        L2: {
          en: "Plastic waste is a big topic today. How can students reduce single-use plastic at school?",
          zh: '减少塑料垃圾很关键！同学在校园里可以怎么做来减少一次性塑料？'
        },
        L3: {
          en: "Individual choices add up to systemic change. Which eco-friendly initiative do you think schools should prioritize first?",
          zh: '点滴行动汇聚大改变！你认为学校最应优先推进哪项环保举措？'
        }
      },
      quickReplies: {
        L1: ['I bring my own water bottle.', 'I always turn off the lights.', 'We should sort and recycle paper.'],
        L2: ['Using a reusable bottle cuts down a lot of waste.', 'Walking or taking the MTR reduces carbon emissions.', 'Our class collects used paper for recycling every Friday.'],
        L3: ["Encouraging reusable lunchboxes with reward points works really well.", 'Small daily choices spark awareness across the whole community.', 'Transitioning away from disposable packaging starts with convenience.']
      }
    },
    {
      id: 'family_pets',
      zh: '家人与宠物',
      en: 'Family & Pets',
      cover: '资源/封面/家庭与宠物.jpg',
      categories: ['关于我', '人际交往', '日常生活'],
      starterByLevel: {
        L1: { en: "Home is the warmest place! Do you have a pet, or what do you like doing with your family?", zh: '家里最温暖啦！你有养小宠物吗，或者喜欢和家人一起做什么？' },
        L2: { en: "Tell me about someone in your family or a cute pet that brings joy to your daily life.", zh: '跟我聊聊你的一位家人，或是一只给你带来快乐的小宠物吧。' },
        L3: { en: "Family rituals and pets keep us grounded. Share a heartwarming memory from home.", zh: '家人的陪伴与萌宠的治愈很珍贵，分享一段温暖的家庭回忆吧。' }
      },
      quickReplies: {
        L1: ['I have a cute puppy.', 'We have dinner together every night.', 'My parents are very kind.'],
        L2: ['Walking my dog after dinner helps me unwind.', 'My family loves cooking hotpot on weekends.', 'My little sister always asks funny questions.'],
        L3: ["Sunday family walks have become our cherished weekly tradition.", 'Caring for a pet teaches patience and responsibility.', 'Even short evening chats at home recharge my energy.']
      }
    },
    {
      id: 'travel_plan',
      zh: '旅行与见闻',
      en: 'Travel & Sightseeing',
      cover: '资源/封面/旅行出行.jpg',
      categories: ['出行', '节日与假期'],
      starterByLevel: {
        L1: { en: "Packing time! Where would you love to visit on your next trip?", zh: '准备出发！下次旅行你最想去哪里玩呀？' },
        L2: { en: "What is the most memorable trip you have ever taken, and what made it special?", zh: '你最难忘的一次旅行去了哪里？是什么让它如此特别？' },
        L3: { en: "Do you prefer meticulously planned itineraries or spontaneous exploration when traveling?", zh: '出门旅行时，你更喜欢做足详尽攻略，还是随性探索惊喜？' }
      },
      quickReplies: {
        L1: ['I want to visit the beach.', 'I like traveling by high-speed train.', 'Taking photos is super fun!'],
        L2: ["I'd love to explore coastal towns and try local street food.", 'Checking a travel map before setting off saves time.', 'Seeing historic museums broadened my horizons.'],
        L3: ['I strike a balance: book major transport early, then leave afternoons free.', "Exploring hidden local alleys reveals a city's authentic rhythm.", 'Traveling taught me to adapt calmly when plans shift.']
      }
    },
    {
      id: 'health_sports',
      zh: '运动与健康',
      en: 'Sports & Healthy Living',
      cover: '资源/封面/健康运动.jpg',
      categories: ['饮食与健康', '日常生活', '学校生活'],
      starterByLevel: {
        L1: { en: "Let's stay active! What sport do you enjoy playing or watching?", zh: '一起动起来！你喜欢参加或观看哪项体育运动？' },
        L2: { en: "How do you balance homework with staying healthy and getting enough sleep?", zh: '课业忙碌时，你是怎么兼顾运动健康和充足睡眠的？' },
        L3: { en: "Physical vitality fuels mental clarity. What fitness routine or nutrition habit makes the biggest difference for you?", zh: '好体魄能带来好专注力！哪项运动或健康作息让你状态提升最明显？' }
      },
      quickReplies: {
        L1: ['I run in the park every morning.', 'I like playing basketball.', 'Drinking water keeps me healthy.'],
        L2: ['Jogging for twenty minutes refreshes my mind.', 'I try to limit late-night screen time before bed.', 'Team sports teach great cooperation skills.'],
        L3: ['Consistent morning stretches and balanced meals boost my focus.', 'Playing badminton relieves academic stress fast.', 'Establishing a steady sleep rhythm pays off during exams.']
      }
    },
    {
      id: 'festivals',
      zh: '节日与庆典',
      en: 'Festivals & Celebrations',
      cover: '资源/封面/传统节日.jpg',
      categories: ['节日与假期', '人际交往', '其他'],
      starterByLevel: {
        L1: { en: "Festivals bring smiles! Which festival do you enjoy most, like Lunar New Year or Mid-Autumn Festival?", zh: '节日总是充满欢笑！你最喜欢春节、中秋还是哪一个节日？' },
        L2: { en: "How does your family celebrate traditional festivals with special food or activities?", zh: '你们家在传统节日时有什么特别的美食或团圆活动吗？' },
        L3: { en: "Cultural festivals connect generations. How do young people keep traditional celebrations vibrant today?", zh: '节日连接起几代人的记忆，你觉得年轻人如今怎样让传统节日依然充满新意与温度？' }
      },
      quickReplies: {
        L1: ['I love Lunar New Year!', 'We eat mooncakes and look at the moon.', 'Red lanterns look so pretty.'],
        L2: ['Watching lantern displays during Mid-Autumn is my favorite.', 'Visiting relatives brings so much warmth and joy.', 'Making dumplings together feels festive.'],
        L3: ['Creative lantern fairs blend heritage crafts with modern lighting.', 'Sharing traditional delicacies carries deep family nostalgia.', 'Festivals offer a welcome pause to reunite with loved ones.']
      }
    },
    {
      id: 'campus_clubs',
      zh: '社团与活动',
      en: 'Clubs & Campus Activities',
      cover: '资源/封面/校园生活.jpg',
      categories: ['学校生活', '人际交往'],
      starterByLevel: {
        L1: { en: "After-school clubs are cool! Which club would you like to join—art, music, or science?", zh: '课后社团太棒啦！你想参加美术社、音乐社还是科学社？' },
        L2: { en: "Joining a club helps us meet new friends. Tell me about an activity or competition you joined.", zh: '参加社团能认识志同道合的朋友，聊聊你参加过的活动或比赛吧。' },
        L3: { en: "If you could launch a brand-new student society at school, what mission and weekly events would you design?", zh: '如果你能在学校创办一个全新学生社团，你会设定什么主题和每周活动？' }
      },
      quickReplies: {
        L1: ['I want to join the art club.', 'Music club sounds very fun!', 'I like making new friends there.'],
        L2: ['I joined the debate club to practice speaking confidently.', 'Organizing our charity fair taught me teamwork.', 'Weekly club meetings are the highlight of my Fridays.'],
        L3: ["I'd launch an AI & Creative Storytelling Lab for peer workshops.", 'Leading a school society builds practical leadership skills.', 'Collaborating across grades sparks fresh perspectives.']
      }
    },
    {
      id: 'directions',
      zh: '问路与交通',
      en: 'Directions & Transport',
      cover: '资源/封面/旅行出行.jpg',
      categories: ['出行', '日常生活'],
      starterByLevel: {
        L1: { en: "How do you usually go to school—by bus, MTR, or on foot?", zh: '你平时怎么去上学呢？坐巴士、港铁还是步行？' },
        L2: { en: "Imagine a tourist asks how to reach the nearest station. Can you guide them clearly?", zh: '假设有游客向你打听最近的地铁站怎么走，试着指一下路吧！' },
        L3: { en: "Public transport shapes city life. What makes Hong Kong's MTR or bus network convenient for daily commuting?", zh: '公共交通塑造着城市节奏，你觉得日常搭乘港铁或巴士哪些地方最便捷，又有何可改进？' }
      },
      quickReplies: {
        L1: ['I go to school by MTR.', 'Go straight and turn left.', 'It takes about ten minutes.'],
        L2: ['Walk along this street and take the second turning on the right.', 'The MTR is punctual and avoids morning traffic jams.', 'You can use an Octopus card to hop on the ferry.'],
        L3: ["Head straight past the footbridge, and you'll spot Exit B.", 'Integrated rail-and-bus transfers save commuters tremendous time.', 'Clear bilingual signage makes navigating unfamiliar areas effortless.']
      }
    },
    {
      id: 'tech_life',
      zh: '科技与日常',
      en: 'Technology & Daily Life',
      cover: '资源/封面/兴趣爱好.jpg',
      categories: ['其他', '日常生活'],
      starterByLevel: {
        L1: { en: "Smart devices are everywhere! How do you use a tablet or computer for study?", zh: '智能设备随处可见！你平时怎么用平板或电脑辅助学习？' },
        L2: { en: "Do you think AI study tools make learning easier? Which feature helps you most?", zh: '你觉得 AI 学习工具能让学习更高效吗？哪个功能对你最有帮助？' },
        L3: { en: "With AI assistants becoming everyday companions, how should students stay proactive critical thinkers?", zh: '随着 AI 助手走入日常，学生在使用科技工具时如何兼顾效率与独立思考？' }
      },
      quickReplies: {
        L1: ['I practice English on my tablet.', 'Technology helps me learn fast.', 'I like taking short breaks from screens.'],
        L2: ['Voice practice apps give me instant feedback anytime.', 'Checking smart error logs saves huge revision time.', 'I still prefer writing key notes by hand.'],
        L3: ['AI tools shine as a brainstorming partner, not a substitute for thinking.', 'Instant pronunciation feedback builds real speaking confidence.', 'Healthy digital boundaries keep screen time productive.']
      }
    }
  ];

  const INTERPRET_LANGUAGES = [
    { id: '中文', label: '中文', voice: 'zh-CN-XiaoxiaoNeural', lang: 'zh-CN' },
    { id: 'English', label: 'English', voice: 'en-US-AriaNeural', lang: 'en-US' },
    { id: '日本語', label: '日本語', voice: 'ja-JP-NanamiNeural', lang: 'ja-JP' },
    { id: '한국어', label: '한국어', voice: 'ko-KR-SunHiNeural', lang: 'ko-KR' },
    { id: 'Français', label: 'Français', voice: 'fr-FR-DeniseNeural', lang: 'fr-FR' },
    { id: 'Español', label: 'Español', voice: 'es-ES-ElviraNeural', lang: 'es-ES' }
  ];

  function safeLoadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return fallback;
  }

  function safeSaveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  function loadDailyDifficulty() {
    const saved = safeLoadJson(STORAGE_DAILY_DIFFICULTY, 'L1');
    return DAILY_DIFFICULTIES.some(d => d.id === saved) ? saved : 'L1';
  }

  function saveDailyDifficulty(diffId) {
    const valid = DAILY_DIFFICULTIES.some(d => d.id === diffId) ? diffId : 'L1';
    safeSaveJson(STORAGE_DAILY_DIFFICULTY, valid);
    return valid;
  }

  function getDifficultyMeta(diffId) {
    return DAILY_DIFFICULTIES.find(d => d.id === diffId) || DAILY_DIFFICULTIES[0];
  }

  function getSceneById(sceneId) {
    return DAILY_SCENES.find(s => s.id === sceneId) || DAILY_SCENES[0];
  }

  function loadDailySelectedTopics() {
    const saved = safeLoadJson(STORAGE_DAILY_TOPICS, null);
    if (Array.isArray(saved) && saved.length >= 4) return saved;
    return ['自我介绍', '兴趣爱好', '求助/帮忙', '校园生活'];
  }

  function saveDailySelectedTopics(list) {
    safeSaveJson(STORAGE_DAILY_TOPICS, Array.isArray(list) ? list : []);
  }

  function formatTodayTime() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${yyyy}.${mm}.${dd} ${hh}:${mi}`;
  }

  const PRON_WORD_BANK = {
    very: { ipa: '/ˈveri/', split: "'ver-y", focusPoint: '唇齿音 /v/', tip: '发 /v/ 时上齿轻触下唇送气振动，避免读成双唇圆唇音 /w/。' },
    usually: { ipa: '/ˈjuːʒuəli/', split: "'u-su-al-ly", focusPoint: '词首重音与浊擦音 /ʒ/', tip: '重音落在第一音节，中间 /ʒuə/ 过渡连贯自然，避免拆分生硬。' },
    schedule: { ipa: '/ˈskedʒuːl/', split: "'sched-ule", focusPoint: '重音与 /dʒ/ 音素', tip: '重音放在第一音节，中间浊擦音 /dʒ/ 饱满清晰，结尾 /l/ 舌尖抵上齿龈。' },
    think: { ipa: '/θɪŋk/', split: "'think", focusPoint: '清齿间擦音 /θ/', tip: '舌尖轻伸至上下齿之间轻吹气，避免受母语习惯影响读成 /s/。' },
    thing: { ipa: '/θɪŋ/', split: "'thing", focusPoint: '清齿间擦音 /θ/ + 后鼻音 /ŋ/', tip: '开头舌尖轻抵齿缝送气，词尾后鼻音 /ŋ/ 保持共鸣，勿发成前鼻音 /n/。' },
    weekend: { ipa: '/ˌwiːkˈend/', split: "week-'end", focusPoint: '长元音 /iː/ 与清塞音收尾', tip: '前段 /iː/ 保持饱满清晰，结尾 /nd/ 连贯收住、不要拖泥带水。' },
    weekends: { ipa: '/ˌwiːkˈendz/', split: "week-'ends", focusPoint: '词尾浊化复数 /-ndz/', tip: '词尾浊辅音丛 /-dz/ 一笔轻收，避免在结尾多加元音读成 /dɪz/。' },
    badminton: { ipa: '/ˈbædmɪntən/', split: "'bad-min-ton", focusPoint: '三音节节奏与 /æ/ 开口度', tip: '第一音节 /æ/ 嘴巴张开到位，后面 `-minton` 轻读弱化，突出强弱对比。' },
    basketball: { ipa: '/ˈbɑːskɪtbɔːl/', split: "'bas-ket-ball", focusPoint: '长元音与词尾暗 /l/', tip: '注意中间弱读音节 `/kɪt/`，尾音 `-ball` 舌根微抬带出饱满暗 /l/。' },
    friends: { ipa: '/frendz/', split: "'friends", focusPoint: '唇齿 /f/ + 复数浊音 /-dz/', tip: '开头 `-fr-` 辅音连缀干脆过渡，结尾 /-dz/ 轻快声带振动收尾。' },
    practiced: { ipa: '/ˈpræktɪst/', split: "'prac-ticed", focusPoint: '过去式清音 /-t/ 连读', tip: '清辅音 /s/ 后 `-ed` 读作轻短清音 /t/，不要多加音节读成 /tɪd/。' },
    practice: { ipa: '/ˈpræktɪs/', split: "'prac-tice", focusPoint: '前响 /æ/ 与清擦音 /s/', tip: '重音在首音节，`prac-` 清晰明亮，第二音节轻读收于 /s/。' },
    english: { ipa: '/ˈɪŋɡlɪʃ/', split: "'eng-lish", focusPoint: '后鼻音 /ŋɡ/ 与舌边音 /l/', tip: '注意 `/ŋ/` 后轻带 `/ɡ/`，词尾 `/ʃ/` 嘴唇微撅收音柔和。' },
    happy: { ipa: '/ˈhæpi/', split: "'hap-py", focusPoint: '前元音 /æ/ 开口清晰', tip: '第一音节 `/æ/` 唇角向两侧微拉开口到位，不要挤成窄短 `/e/`。' },
    morning: { ipa: '/ˈmɔːnɪŋ/', split: "'morn-ing", focusPoint: '长元音 /ɔː/ 与后鼻音 /ŋ/', tip: '圆唇长音 `/ɔː/` 拉满半拍，词尾 `-ing` 从舌后部收住鼻腔共鸣。' },
    latte: { ipa: '/ˈlɑːteɪ/', split: "'lat-te", focusPoint: '词首重音与双元音 /eɪ/', tip: '第一音节降调清晰，第二音节带出完整 `/eɪ/`，避免平直发成 `/te/`。' },
    sugar: { ipa: '/ˈʃʊɡə(r)/', split: "'sug-ar", focusPoint: '词首硬颚擦音 /ʃ/', tip: '注意 `su-` 在此词读作卷舌圆唇 `/ʃʊ/` 而非 `/sjuː/`，这是点单高频易错点。' },
    blueberry: { ipa: '/ˈbluːberi/', split: "'blue-ber-ry", focusPoint: '复合词主次重音节奏', tip: '主重音落在 `blue-`，`-berry` 保持轻快，卷舌 `/r/` 柔和连贯。' },
    muffins: { ipa: '/ˈmʌfɪnz/', split: "'muf-fins", focusPoint: '短元音 /ʌ/ 与复数 /z/', tip: '首音节短促干净，词尾鼻音后的 `-s` 随声带自然浊化为 `/z/`。' },
    relax: { ipa: '/rɪˈlæks/', split: "re-'lax", focusPoint: '第二音节重读', tip: '重音在第二音节 `-lax`，`re-` 轻读弱化，卷舌 `/r/` 舌尖不触碰上颚。' },
    energetic: { ipa: '/ˌenəˈdʒetɪk/', split: "en-er-'get-ic", focusPoint: '倒数第二音节重读与 /dʒ/', tip: '重音锁定 `-get-`，浊擦音 `/dʒ/` 饱满有力，词尾 `-ic` 前重音规律非常典型。' },
    pronunciation: { ipa: '/prəˌnʌnsiˈeɪʃn/', split: "pro-nun-ci-'a-tion", focusPoint: '五音节主重音在 `-a-`', tip: '次重音在 `nun`，主重音在 `-a-`（/eɪ/），`-tion` 轻读成 `/ʃn/`，忌读成 `/naʊn/`。' },
    confident: { ipa: '/ˈkɒnfɪdənt/', split: "'con-fi-dent", focusPoint: '词首重读与弱读音节', tip: '重音落在第一音节 `/kɒn/`，后两音节依次轻读弱化，节奏感立刻提升。' },
    classmates: { ipa: '/ˈklɑːsmeɪts/', split: "'class-mates", focusPoint: '双元音 /eɪ/ 与清音 /-ts/', tip: '后半部分 `-mates` 双元音 `/eɪ/` 拉饱满，词尾 `/ts/` 轻巧干脆，勿丢 `/t/`。' },
    breakfast: { ipa: '/ˈbrekfəst/', split: "'break-fast", focusPoint: '组合弱读音节 `-fast`', tip: '此处不读 `break + fast` 两词原音，首音节短元音 `/e/`，后接弱读 `/fəst/`。' },
    debate: { ipa: '/dɪˈbeɪt/', split: "de-'bate", focusPoint: '第二音节主重音', tip: '重音在 `-bate`（/eɪ/），词尾清塞音 `/t/` 轻吐收音。' },
    critical: { ipa: '/ˈkrɪtɪkl/', split: "'crit-i-cal", focusPoint: '首辅音簇 /kr-/ 与 `-cal`', tip: '`/kr/` 连贯送出不加额外元音，词尾 `-cal` 直接成音节辅音 `/kl/` 收尾。' },
    speaking: { ipa: '/ˈspiːkɪŋ/', split: "'speak-ing", focusPoint: '清辅音浊化 /sp-/ 与长音 /iː/', tip: '`/s/` 后的 `/p/` 需不送气轻柔浊化，长元音 `/iː/` 清晰拉足。' },
    often: { ipa: '/ˈɒfn/', split: "'of-ten", focusPoint: '唇齿 /f/ 与轻化收尾', tip: '英美常用不发音 `/t/`，顺畅过渡成 `/ˈɒfn/`，重音放在词首。' },
    library: { ipa: '/ˈlaɪbrəri/', split: "'li-brar-y", focusPoint: '连续两个 /r/ 音素流畅度', tip: '`-bra-` 与 `-ry` 中的两个卷舌 `/r/` 不可吞音漏读，放慢分步带出 `/ˈlaɪbrəri/`。' },
    awesome: { ipa: '/ˈɔːsəm/', split: "'awe-some", focusPoint: '圆唇长音 /ɔː/', tip: '词首 `/ɔː/` 双唇略前突拉长，后半部分 `-some` 迅速弱化成 `/səm/`。' },
    exercise: { ipa: '/ˈeksəsaɪz/', split: "'ex-er-cise", focusPoint: '三音节重音与结尾浊音 /z/', tip: '重音落在首音节 `/ek/`，结尾发浊擦音 `/z/` 而非清音 `/s/`。' },
    today: { ipa: '/təˈdeɪ/', split: "to-'day", focusPoint: '前缀弱读 /tə-/ + 重音 /deɪ/', tip: '第一音节轻读成 `/tə/`，把节奏重心放到第二音节双元音 `/ˈdeɪ/`。' },
    healthy: { ipa: '/ˈhelθi/', split: "'health-y", focusPoint: '清齿间擦音 /θ/ 过渡', tip: '`/lθ/` 过渡时舌尖先顶住上齿龈再轻滑至上下齿间吹气发 `/θ/`。' },
    reading: { ipa: '/ˈriːdɪŋ/', split: "'read-ing", focusPoint: '卷舌 /r/ + 长元音 /iː/', tip: '起音卷舌不触碰上颚，接长元音 `/iː/`，避免发成短元音 `/ɪ/`。' },
    really: { ipa: '/ˈriːəli/', split: "'real-ly", focusPoint: '双音节连滑过渡', tip: '卷舌 `/r/` 起音柔和，从 `/iː/` 自然滑向 `/əli/`，不要漏掉中间流音。' },
    favorite: { ipa: '/ˈfeɪvərɪt/', split: "'fa-vor-ite", focusPoint: '唇齿 /v/ 与轻读收尾', tip: '中间 `/v/` 需轻微咬唇振动，词尾 `-rite` 轻读 `/rɪt/` 不拖长。' }
  };

  const DAILY_STOPWORDS = new Set([
    'this', 'that', 'these', 'those', 'with', 'from', 'have', 'what', 'when', 'where',
    'which', 'will', 'would', 'could', 'should', 'there', 'their', 'they', 'them', 'then',
    'than', 'very', 'just', 'like', 'some', 'more', 'most', 'only', 'also', 'well', 'good',
    'here', 'into', 'over', 'your', 'about', 'after', 'before', 'make', 'made', 'been', 'were'
  ]);

  function resolveSimulatedUserEnglish(rawText) {
    // 严格保留学生真实输入，严禁把非英文或简短输入替换成预设英文假句子
    return String(rawText || '').trim();
  }

  function normalizeDailyMessages(messages) {
    const list = Array.isArray(messages) ? messages : [];
    const out = list.map(m => {
      if (!m || typeof m !== 'object') return m;
      if (m.role === 'user') {
        const cleanText = String(m.text || '').trim();
        return cleanText === m.text ? m : Object.assign({}, m, { text: cleanText });
      }
      return m;
    });
    return { messages: out, changed: false };
  }

  function analyzeSentenceGrammar(text) {
    const t = String(text || '').trim();
    if (!t || !/[A-Za-z]{2,}/.test(t)) {
      return { ok: true, skipped: true, errorCount: 0 };
    }
    let fixed = t;
    const reasons = [];
    const applyRule = (re, replacer, reason) => {
      if (!re.test(fixed)) return;
      const next = fixed.replace(re, replacer);
      if (next !== fixed) {
        fixed = next;
        reasons.push(reason);
      }
    };

    applyRule(
      /\bwho\s+are\s+you\s+doing\b/i,
      'How are you doing',
      '询问近况应使用疑问副词 “How”（How are you doing?），而非 “Who”'
    );
    applyRule(
      /\bi(?:'m|\s+am)\s+agree\b/i,
      'I agree',
      '“agree” 本身是实义动词，直接说 “I agree”，不要加系动词 “am”'
    );
    applyRule(
      /\b(i|we|they|you)\s+very\s+(like|love|enjoy|want|need|hate)\b/i,
      (_, subj, verb) => `${subj} really ${verb}`,
      '英文中 “very” 不能直接修饰实义动词，表达“非常……”应改用 “really + 动词” 或在句末加 “very much”'
    );
    applyRule(
      /\b(he|she|it)\s+very\s+(like|love|enjoy|want|need)s?\b/i,
      (_, subj, verb) => `${subj} really ${verb}s`,
      '英文中 “very” 不能直接修饰动词，且第三人称单数需用 “really + 动词单三”'
    );
    applyRule(
      /\b(i|we|they|you|he|she|it)\s+(?!am\b|is\b|are\b|was\b|were\b|feel\b|feels\b|look\b|looks\b|seem\b|seems\b|become\b|became\b|get\b|got\b)((?:very|so|really|quite|always|often|super)\s+)(happy|tired|busy|excited|glad|hungry|sad|nervous|interested|late|ready|free|afraid|angry)\b/i,
      (_, subj, adv, adj) => {
        const s = subj.toLowerCase();
        const link = s === 'i' ? 'feel' : ((s === 'he' || s === 'she' || s === 'it') ? 'is' : 'are');
        return `${subj} ${link} ${adv}${adj}`;
      },
      '形容词作表语前缺少系动词/感官动词，应在主语与形容词之间补上 “am / is / are / feel”'
    );
    applyRule(
      /\bin\s+(weekends?)\b/i,
      (_, wk) => (wk.toLowerCase() === 'weekends' ? 'on weekends' : 'on the weekend'),
      '表示“在周末”通常用介词 “on”（如 “on the weekend” 或 “on weekends”），不用 “in”'
    );
    applyRule(
      /\bgo\s+to\s+home\b/i,
      'go home',
      '“home” 在 “go home” 中作地点副词，前面不加介词 “to”'
    );
    applyRule(
      /\bat\s+(?:the\s+)?(morning|afternoon|evening)\b/i,
      'in the $1',
      '表示“在早上/下午/晚上”习惯用 “in the morning/afternoon/evening”，而非 “at”'
    );
    applyRule(
      /\bplay\s+the\s+(basketball|football|badminton|tennis|soccer|volleyball|ping-pong)\b/i,
      'play $1',
      '球类运动前面不加定冠词 “the”（直接说 “play basketball / play badminton”）'
    );
    applyRule(
      /\b(want|wants|wanted|need|needs|hope|hopes|plan|plans|decide|decides)\s+(borrow|go|eat|buy|learn|play|join|practice|improve|visit|see|try|make|do|have|get|take|read|speak|study|travel|watch)\b/i,
      '$1 to $2',
      '“want / need / hope / plan” 等动词后接另一动词时需使用不定式 “to + 动词原形”'
    );
    applyRule(
      /\bfor\s+(relax|study|learn|practice|improve|unwind|exercise|play)(?=[.,!?;\s]|$)/i,
      'to $1',
      '表示动作目的时用不定式 “to + 动词原形”（如 “to relax”），不用介词 “for + 动词原形”'
    );
    applyRule(
      /\bgood\s+for\s+(relax|learn|study|improve|practice|health\s+keep|sleep|exercise)\b/i,
      (_, v) => (v === 'relax' ? 'good for relaxing' : `good for ${v.replace(/e$/, '')}ing`),
      '介词 “for” 后接动作需使用动名词形式（-ing）'
    );
    applyRule(
      /\bthere\s+(have|has)\b/i,
      'there is',
      '表达“某地有某物”应使用存现句 “There is / There are”，不要用 “there have/has”'
    );
    applyRule(
      /\bmany\s+(homework|information|advice|news|time|money|water|rice|music|fun|progress|knowledge)\b/i,
      'much $1',
      '不可数名词前不用 “many”，应改用 “much” 或 “a lot of”'
    );
    applyRule(
      /\bmore\s+(better|easier|faster|harder|cheaper|stronger|happier)\b/i,
      '$1',
      '比较级单词前不能再加 “more” 构成双重比较级'
    );
    applyRule(
      /\b(he|she|it)\s+(go|like|want|have|make|practice|keep|improve|help|need|think|say|take|enjoy|study|play)\b/gi,
      (_, subj, verb) => {
        const irr = { have: 'has', go: 'goes', study: 'studies' };
        const lowV = verb.toLowerCase();
        const conj = irr[lowV] || `${lowV}s`;
        return `${subj} ${conj}`;
      },
      '一般现在时中第三人称单数（he/she/it）后面的谓语动词需变为单三形式'
    );
    applyRule(
      /\bbecause\b.*\bso\b/i,
      (full) => full.replace(/,?\s*\bso\b\s*/i, ', '),
      '英文中 “because” 和 “so” 不能同时连用在一句话里，保留其中之一即可'
    );
    applyRule(
      /\byesterday\b.*\b(go|come|eat|see|do|have|make|play|visit|study)\b/i,
      (full) => full
        .replace(/\bgo\b/gi, 'went')
        .replace(/\bcome\b/gi, 'came')
        .replace(/\beat\b/gi, 'ate')
        .replace(/\bsee\b/gi, 'saw')
        .replace(/\bdo\b/gi, 'did')
        .replace(/\bhave\b/gi, 'had')
        .replace(/\bmake\b/gi, 'made')
        .replace(/\bplay\b/gi, 'played')
        .replace(/\bvisit\b/gi, 'visited')
        .replace(/\bstudy\b/gi, 'studied'),
      '句中出现过去时间状语 “yesterday”，动词需使用一般过去时形式'
    );

    if (reasons.length > 0) {
      return {
        ok: false,
        kind: 'error',
        errorCount: reasons.length,
        original: t,
        corrected: fixed,
        reason: reasons.join('；') + '。'
      };
    }
    return { ok: true, errorCount: 0 };
  }

  function buildGrammarUpgradeForSentence(text, idx) {
    const raw = String(text || '').trim();
    const words = raw.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) || [];
    if (words.length < 4) return null;
    const clean = raw.replace(/[.!?]+$/, '');
    const low = clean.toLowerCase();
    if (/^(?:i want|give me|i need)\b/i.test(low) && !/\bcould\b|\bwould\b/i.test(low)) {
      const politeBody = clean
        .replace(/^hi[,!\s]*/i, '')
        .replace(/^(?:i want to|i want|i need to|i need|give me)\s+/i, '');
      if (politeBody && politeBody.length >= 3) {
        return {
          kind: 'upgrade',
          turnIdx: idx,
          original: raw,
          corrected: `Could I please ${/^(?:get|have|borrow|try|see|order)\b/i.test(politeBody) ? politeBody : `have ${politeBody}`}?`,
          reason: '礼貌句式润色：将直接表达的 “I want / Give me” 升级为情态委婉问句 “Could I please…?”，日常交际更礼貌自然。'
        };
      }
    }
    if (/^(?:i|my|we|it)\b/i.test(low) && !/^(?:personally|actually|to be honest|in my opinion)\b/i.test(low)) {
      return {
        kind: 'upgrade',
        turnIdx: idx,
        original: raw,
        corrected: `Personally, ${clean.charAt(0).toLowerCase() + clean.slice(1)}.`,
        reason: '口语衔接润色：句首加入自然态度过渡词 “Personally / Actually”，在不改变原意的前提下让口语回应更从容地道。'
      };
    }
    return null;
  }

  function lookupWordPronInfo(word) {
    const low = String(word || '').toLowerCase().replace(/[^a-z'-]/g, '');
    if (!low) return null;
    if (PRON_WORD_BANK[low]) {
      return Object.assign({ word: low }, PRON_WORD_BANK[low]);
    }
    const stem = low.replace(/(?:ing|ed|es|s)$/, '');
    if (stem && PRON_WORD_BANK[stem]) {
      return Object.assign({ word: low }, PRON_WORD_BANK[stem], {
        tip: `重点关注词根音素：${PRON_WORD_BANK[stem].tip}`
      });
    }
    const dse = global.DseEngine;
    let split = '';
    let ipa = '';
    if (dse && typeof dse.analyzeSentenceProsody === 'function') {
      const parsed = dse.analyzeSentenceProsody(low);
      const tok = parsed && parsed.tokens && parsed.tokens[0];
      if (tok) {
        split = tok.syllableSplit || '';
        ipa = tok.ipa || '';
      }
    }
    return {
      word: low,
      ipa,
      split,
      focusPoint: low.length >= 7 ? '多音节重音节奏' : '元音饱满度与收尾',
      tip: split
        ? `按音节拆解「${split}」轻重分明朗读，注意标 ˈ 的重读音节拉稳，词尾辅音清晰收住。`
        : `朗读「${low}」时保持核心元音饱满、尾音不吞字，可点击右侧喇叭跟读对比语调。`
    };
  }

  function scoreTurnDeliveryFromAudio(wordsCount, audioMeta) {
    if (!audioMeta || !(Number(audioMeta.durationMs) > 0) || wordsCount <= 0) return null;
    const durMs = Number(audioMeta.durationMs);
    const pauseCount = Math.max(0, Number(audioMeta.pauseCount || 0));
    const wpm = durMs >= 1200 ? Math.round(wordsCount / (durMs / 60000)) : 0;
    let score = 84;
    if (wordsCount < 4) score -= 18;
    else if (wordsCount < 8) score -= 7;
    else if (wordsCount >= 14) score += 4;
    if (wpm > 0) {
      if (wpm < 65) score -= 10;
      else if (wpm < 85) score -= 4;
      else if (wpm >= 95 && wpm <= 155) score += 4;
      else if (wpm > 180) score -= 4;
    }
    const expectedPauses = Math.max(0, Math.floor(wordsCount / 8));
    if (pauseCount > expectedPauses) {
      score -= Math.min(18, (pauseCount - expectedPauses) * 5);
    }
    return Math.max(35, Math.min(96, Math.round(score)));
  }

  function buildReportDiagnostics(messages, durationSec, ctx = {}) {
    const normalized = normalizeDailyMessages(messages, ctx);
    const list = normalized.messages;
    const allUserTurns = list.filter(m => m && m.role === 'user');
    const userTurns = allUserTurns.filter(m => String(m.text || '').trim().length > 0);
    const allWords = [];
    const wordSet = new Set();
    const contentWordSet = new Set();
    const pronIssues = [];
    const seenPronWords = new Set();
    const grammarIssues = [];
    const turnFeedback = [];
    let englishTurns = 0;
    let grammarErrTotal = 0;
    let clipCount = 0;
    let totalAudioMs = 0;
    let totalPauses = 0;
    let totalPauseMs = 0;
    let audioWordCount = 0;

    userTurns.forEach((m, idx) => {
      const rawText = String(m.text || '').trim();
      const words = rawText.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) || [];
      const hasEnglish = words.some(w => w.length >= 2);
      if (hasEnglish) englishTurns++;

      words.forEach(w => {
        const low = w.toLowerCase();
        allWords.push(w);
        wordSet.add(low);
        if (low.length >= 4 && !DAILY_STOPWORDS.has(low)) {
          contentWordSet.add(low);
        }
      });

      const gCheck = analyzeSentenceGrammar(rawText);

      // 严格只从学生本轮真实说出的英文实词中抽取发音参考词，绝不编造未说过的词
      const eligibleWords = words.filter(w => {
        const low = w.toLowerCase();
        return low.length >= 4 && !DAILY_STOPWORDS.has(low);
      });
      const wordPool = eligibleWords.length ? eligibleWords : words.filter(w => w.length >= 3);
      const prioritized = wordPool.slice().sort((a, b) => {
        const aHit = PRON_WORD_BANK[a.toLowerCase()] ? 1 : 0;
        const bHit = PRON_WORD_BANK[b.toLowerCase()] ? 1 : 0;
        if (bHit !== aHit) return bHit - aHit;
        return b.length - a.length;
      });
      for (const candidate of prioritized) {
        if (pronIssues.length >= 4) break;
        const low = candidate.toLowerCase();
        if (seenPronWords.has(low)) continue;
        const info = lookupWordPronInfo(low);
        if (info) {
          seenPronWords.add(low);
          pronIssues.push(info);
        }
      }

      if (!gCheck.ok) {
        grammarErrTotal += Number(gCheck.errorCount || 1);
        grammarIssues.push({
          kind: 'error',
          turnIdx: idx,
          original: gCheck.original,
          corrected: gCheck.corrected,
          reason: gCheck.reason
        });
      }

      const audioMeta = m.audioMeta && Number(m.audioMeta.durationMs) > 0 ? m.audioMeta : null;
      const durMs = audioMeta ? Number(audioMeta.durationMs) : 0;
      const pauseCount = audioMeta ? Math.max(0, Number(audioMeta.pauseCount || 0)) : 0;
      const pauseMs = audioMeta ? Math.max(0, Number(audioMeta.totalPauseMs || 0)) : 0;
      const wpm = (audioMeta && durMs >= 1200 && words.length > 0)
        ? Math.round(words.length / (durMs / 60000))
        : 0;
      if (audioMeta) {
        clipCount++;
        totalAudioMs += durMs;
        totalPauses += pauseCount;
        totalPauseMs += pauseMs;
        audioWordCount += words.length;
      }
      const pronScore = (audioMeta && hasEnglish)
        ? scoreTurnDeliveryFromAudio(words.length, audioMeta)
        : null;

      turnFeedback.push({
        wordCount: words.length,
        hasEnglish,
        hasAudio: Boolean(audioMeta),
        durationMs: durMs,
        pauseCount,
        wpm,
        pronScore,
        grammarOk: hasEnglish ? gCheck.ok : null,
        grammarErrCount: gCheck.ok ? 0 : Number(gCheck.errorCount || 1)
      });
    });

    // 仅当学生实际说出了 >= 4 词的完整英文句子且目前诊断条数较少时，才提供针对该句本身的润色建议
    if (grammarIssues.length < 2) {
      userTurns.forEach((m, idx) => {
        if (grammarIssues.length >= 2) return;
        const existing = grammarIssues.find(g => g.turnIdx === idx);
        if (existing && userTurns.length > 1) return;
        const baseText = existing ? existing.corrected : m.text;
        const upg = buildGrammarUpgradeForSentence(baseText, idx);
        if (upg && upg.corrected !== baseText && !grammarIssues.some(g => g.corrected === upg.corrected)) {
          grammarIssues.push(upg);
        }
      });
    }

    const totalWords = allWords.length;
    const wordsUsed = wordSet.size;
    const contentWords = contentWordSet.size;
    if (totalWords <= 1 && pronIssues.length > 0) {
      const onlyWord = String(pronIssues[0].word || '').toLowerCase();
      if (!PRON_WORD_BANK[onlyWord] && onlyWord.length < 7) {
        pronIssues.length = 0;
      }
    }
    const hasAudio = clipCount > 0;
    const avgWpm = (hasAudio && totalAudioMs >= 1200 && audioWordCount > 0)
      ? Math.round(audioWordCount / (totalAudioMs / 60000))
      : 0;
    const audioSummary = {
      clipCount,
      totalAudioMs,
      totalPauses,
      totalPauseMs,
      wpm: avgWpm
    };
    const rawDur = Number(durationSec || 0);
    const resolvedDur = rawDur > 0
      ? Math.round(rawDur)
      : (totalAudioMs > 0 ? Math.max(1, Math.round(totalAudioMs / 1000)) : 0);

    return {
      diagVersion: 2,
      durationSec: resolvedDur,
      turnsCount: userTurns.length,
      englishTurns,
      totalWords,
      wordsUsed,
      contentWords,
      wordListLower: [...wordSet],
      userTexts: userTurns.map(m => String(m.text || '').trim()),
      grammarErrTotal,
      hasAudio,
      audioSummary,
      pronIssues,
      grammarIssues,
      turnFeedback,
      normalizedMessages: list
    };
  }

  function scoreDailyConversation(diag, opts = {}) {
    const d = diag || {};
    const totalWords = Number(d.totalWords || 0);
    const wordsUsed = Number(d.wordsUsed || 0);
    const contentWords = Number(d.contentWords || 0);
    const turns = Number(d.turnsCount || 0);
    const englishTurns = Number(d.englishTurns || 0);
    const errTotal = Number(d.grammarErrTotal || 0);
    const hasAudio = Boolean(d.hasAudio);
    const turnFeedback = Array.isArray(d.turnFeedback) ? d.turnFeedback : [];
    const diffId = String(opts.difficultyLevel || '').toUpperCase();

    if (totalWords === 0) {
      return {
        score: 0,
        fluency: 0,
        vocabulary: 0,
        grammar: 0,
        pronunciation: null,
        levelBadge: turns > 0 ? '未含英文作答' : '暂无作答'
      };
    }

    // 1. 词汇维度：严格由实际不重复词汇量与实词量决定
    let vocabulary = 35;
    if (wordsUsed >= 30) vocabulary = 92;
    else if (wordsUsed >= 22) vocabulary = 84 + Math.min(6, Math.floor((contentWords - 8) / 2));
    else if (wordsUsed >= 14) vocabulary = 74 + Math.min(8, Math.floor((wordsUsed - 14) * 1));
    else if (wordsUsed >= 8) vocabulary = 60 + (wordsUsed - 8) * 2;
    else if (wordsUsed >= 4) vocabulary = 46 + (wordsUsed - 4) * 3;
    else vocabulary = 28 + wordsUsed * 5;
    vocabulary = Math.max(20, Math.min(96, Math.round(vocabulary)));

    // 2. 语法维度：样本极短时不能虚高至 90+；每处明确语病如实扣分
    let grammarCeiling = 95;
    if (totalWords < 5) grammarCeiling = 62;
    else if (totalWords < 10) grammarCeiling = 76;
    else if (totalWords < 18) grammarCeiling = 88;
    let grammar = grammarCeiling - errTotal * 8;
    if (errTotal === 0 && englishTurns >= 2 && totalWords >= 18) {
      grammar = Math.min(95, grammarCeiling + (diffId === 'L3' ? 2 : 0));
    }
    grammar = Math.max(25, Math.min(96, Math.round(grammar)));

    // 3. 流利度维度：有录音看实测 WPM 与停顿，无录音看有效英文轮次与句长
    let fluency = 36;
    if (hasAudio) {
      const wpm = Number((d.audioSummary && d.audioSummary.wpm) || 0);
      const pauses = Number((d.audioSummary && d.audioSummary.totalPauses) || 0);
      fluency = 76 + Math.min(10, englishTurns * 3) + Math.min(6, Math.floor(totalWords / 6));
      if (wpm > 0 && wpm < 70) fluency -= 10;
      else if (wpm >= 95 && wpm <= 155) fluency += 4;
      const expectedPauses = Math.max(1, Math.floor(totalWords / 8));
      if (pauses > expectedPauses) fluency -= Math.min(16, (pauses - expectedPauses) * 4);
    } else {
      if (totalWords < 5) fluency = 38 + totalWords * 4;
      else if (totalWords < 12) fluency = 58 + (totalWords - 5) * 2;
      else fluency = 72 + Math.min(10, englishTurns * 3) + Math.min(8, Math.floor((totalWords - 12) / 3));
    }
    fluency = Math.max(20, Math.min(96, Math.round(fluency)));

    // 4. 发音维度：仅当实际录有原声时给出基于声学流利的评估，文本模式返回 null
    let pronunciation = null;
    if (hasAudio) {
      const audioScores = turnFeedback.map(f => f.pronScore).filter(v => typeof v === 'number');
      if (audioScores.length) {
        pronunciation = Math.round(audioScores.reduce((a, b) => a + b, 0) / audioScores.length);
      }
    }

    // 5. 综合得分与产出上限约束
    let score = pronunciation !== null
      ? Math.round(fluency * 0.28 + vocabulary * 0.24 + grammar * 0.26 + pronunciation * 0.22)
      : Math.round(fluency * 0.32 + vocabulary * 0.32 + grammar * 0.36);

    if (totalWords < 6) score = Math.min(score, 58);
    else if (totalWords < 12) score = Math.min(score, 74);
    else if (errTotal >= 2) score = Math.min(score, 82);
    score = Math.max(0, Math.min(97, score));

    const levelBadge = score >= 90
      ? '表达自然'
      : (score >= 82 ? '交流清晰' : (score >= 70 ? '基础达意' : (totalWords < 6 ? '表达偏短' : '有待加强')));

    return {
      score,
      fluency,
      vocabulary,
      grammar,
      pronunciation,
      levelBadge
    };
  }

  function loadDailyHistory() {
    const saved = safeLoadJson(STORAGE_DAILY_HISTORY, null);
    if (Array.isArray(saved) && saved.length) return saved;
    return [
      {
        id: 'hist_scene_demo_1',
        type: 'scene',
        typeLabel: '情景演练',
        sceneTitle: '咖啡馆点餐 · Café Order',
        difficultyLabel: '中级',
        title: '咖啡馆点餐 · Café Order',
        durationSec: 74,
        time: '今天 09:42',
        report: {
          score: 89,
          levelBadge: '表达自然',
          durationSec: 74,
          turnsCount: 2,
          wordsUsed: 20,
          totalWords: 22,
          fluency: 90,
          vocabulary: 88,
          grammar: 88,
          pronunciation: null,
          pronIssues: [
            { word: 'sugar', ipa: '/ˈʃʊɡə(r)/', focusPoint: '词首硬颚擦音 /ʃ/', tip: '注意 `su-` 在此词读作卷舌圆唇 /ʃʊ/ 而非 /sjuː/，是点餐场景高频易错词。' },
            { word: 'blueberry', ipa: '/ˈbluːberi/', focusPoint: '复合词主次重音', tip: '主重音落在 `blue-`，后半 `-berry` 轻快带过，卷舌 /r/ 连贯自然。' },
            { word: 'latte', ipa: '/ˈlɑːteɪ/', focusPoint: '双元音 /eɪ/ 收尾', tip: '首音节清晰明亮，第二音节完整带出 /eɪ/，避免发平成 /te/。' }
          ],
          grammarIssues: [
            {
              kind: 'upgrade',
              turnIdx: 0,
              original: 'Hi! Could I get an iced oat latte with less sugar, please?',
              corrected: 'Hi! Could I get an iced oat latte with half the sugar, to go please?',
              reason: '点单地道升级：表达少糖除 “less sugar” 外，使用 “half the sugar / lightly sweetened” 更符合海外咖啡馆高频点单表达。'
            },
            {
              kind: 'upgrade',
              turnIdx: 1,
              original: 'To go, thanks! Do you also have any blueberry muffins left?',
              corrected: 'To go, thanks! By any chance, do you still have any fresh blueberry muffins left?',
              reason: '礼貌语气拓展：句首加入 “By any chance” 或用 “still have” 搭配，询问余货的口语委婉度更自然。'
            }
          ],
          summary: '点单句式地道流畅，能够礼貌提出少糖与外带偏好，语法表现稳定。',
          highlights: ['Could I get an iced oat latte with less sugar, please?'],
          suggestions: ['可尝试加入询问当日特调或甜点搭配的追问句，让对话更生动']
        },
        messages: [
          { role: 'ai', text: 'Good morning! Welcome to Sunshine Café. What can I get started for you today?' },
          { role: 'user', text: 'Hi! Could I get an iced oat latte with less sugar, please?', grammarOk: true },
          { role: 'ai', text: 'Sure thing! One iced oat latte, less sweet. Would you like that for here or to go?' },
          { role: 'user', text: 'To go, thanks! Do you also have any blueberry muffins left?', grammarOk: true }
        ]
      },
      {
        id: 'hist_free_demo_1',
        type: 'free',
        typeLabel: '自由对话',
        sceneTitle: '自由对话 · 学习习惯分享',
        difficultyLabel: '初级',
        title: '自由对话 · 学习习惯分享',
        durationSec: 46,
        time: '今天 09:19',
        report: {
          score: 88,
          levelBadge: '表达自然',
          durationSec: 46,
          turnsCount: 2,
          wordsUsed: 18,
          totalWords: 18,
          fluency: 88,
          vocabulary: 86,
          grammar: 88,
          pronunciation: null,
          pronIssues: [
            { word: 'practiced', ipa: '/ˈpræktɪst/', focusPoint: '过去式清音 /-t/', tip: '清辅音 /s/ 后 `-ed` 读作轻短清音 /t/，不要多加音节读成 /tɪd/。' },
            { word: 'breakfast', ipa: '/ˈbrekfəst/', focusPoint: '组合弱读 `-fast`', tip: '首音节短元音 /e/，后接弱读 /fəst/，勿逐字拆读为 break + fast。' },
            { word: 'reading', ipa: '/ˈriːdɪŋ/', focusPoint: '长元音 /iː/', tip: '卷舌 /r/ 起音不触碰上颚，接饱满长元音 /iː/，区分短元音 /ɪ/。' }
          ],
          grammarIssues: [
            {
              kind: 'upgrade',
              turnIdx: 0,
              original: 'I am doing great today, thank you!',
              corrected: "I'm doing great today, thanks! Feeling super refreshed this morning.",
              reason: '自然连读与拓展：日常口语常用缩略形式 “I’m” 提升语流紧凑感，并可顺手补一句当下状态作为接话引子。'
            },
            {
              kind: 'upgrade',
              turnIdx: 1,
              original: 'I practiced English reading with my desk lamp before breakfast.',
              corrected: 'I spent twenty minutes practicing English reading aloud before having breakfast.',
              reason: '动词搭配丰富化：用 “spend + 时间 + doing sth” 交代时长与方式（reading aloud），比单用一般过去时更有画面感。'
            }
          ],
          summary: '共完成 2 轮英文互动（共 18 词 / 18 个不重复词），句式完整、过去时态意识稳定。',
          highlights: ['I practiced English reading with my desk lamp before breakfast.'],
          suggestions: ['继续保持积极自然的开口习惯，可以试着多拓展时间与感受细节']
        },
        messages: [
          { role: 'ai', text: "Hi there! How's your day going? Ready for a quick warm-up?" },
          { role: 'user', text: 'I am doing great today, thank you!', grammarOk: true },
          { role: 'ai', text: 'Awesome to hear! What did you do this morning before studying?' },
          { role: 'user', text: 'I practiced English reading with my desk lamp before breakfast.', grammarOk: true }
        ]
      },
      {
        id: 'hist_scene_demo_2',
        type: 'scene',
        typeLabel: '情景演练',
        sceneTitle: '校园社团招新 · School Club Fair',
        difficultyLabel: '进阶',
        title: '校园社团招新 · School Club Fair',
        durationSec: 95,
        time: '2026.11.21 16:40',
        report: {
          score: 85,
          levelBadge: '交流清晰',
          durationSec: 95,
          turnsCount: 2,
          wordsUsed: 22,
          totalWords: 23,
          fluency: 88,
          vocabulary: 86,
          grammar: 80,
          pronunciation: null,
          pronIssues: [
            {
              word: 'schedule',
              ipa: '/ˈskedʒuːl/',
              focusPoint: '重音与 /dʒ/ 音素',
              tip: '注意重音放在第一音节，中间浊擦音 /dʒ/ 要饱满清晰，词尾 /l/ 舌尖抵上齿龈。'
            },
            {
              word: 'critical',
              ipa: '/ˈkrɪtɪkl/',
              focusPoint: '辅音连缀 /kr-/',
              tip: '起音 `/kr/` 一气连贯不加过渡元音，结尾 `-cal` 轻巧成音节辅音 `/kl/` 收住。'
            },
            {
              word: 'debate',
              ipa: '/dɪˈbeɪt/',
              focusPoint: '第二音节主重音',
              tip: '注意是后重音词汇，先轻读 `de-`，再把重音放到 `-bate` 的双元音 `/eɪ/` 上。'
            }
          ],
          grammarIssues: [
            {
              kind: 'error',
              turnIdx: 1,
              original: 'Yes, my Friday schedule is totally free after four o clock.',
              corrected: "Yes, my Friday schedule is completely open after four o'clock.",
              reason: '拼写与搭配精修：“four o’clock” 需要撇号；口语中表达“时间安排很空”常用 “schedule is completely open / wide open”。'
            },
            {
              kind: 'upgrade',
              turnIdx: 0,
              original: 'I would love to join the debate team to sharpen my critical thinking.',
              corrected: 'I would love to join the debate team so that I can sharpen both my speaking fluency and critical thinking.',
              reason: '论证拓展建议：用 “so that…” 目的状语并串联两个能力点，会让社团面试回答更有层次感。'
            }
          ],
          summary: '能够围绕社团活动时间与目标展开 2 轮讨论（共 23 词），第 2 轮 “four o clock” 需注意拼写规范。',
          highlights: ['I would love to join the debate team to sharpen my critical thinking.'],
          suggestions: ['可多用 In addition / For example 串联两条加入理由']
        },
        messages: [
          { role: 'ai', text: 'Welcome to the English Debate Club booth! Why are you interested in joining us?' },
          { role: 'user', text: 'I would love to join the debate team to sharpen my critical thinking.', grammarOk: true },
          { role: 'ai', text: 'That is a fantastic goal! Can you make it to our weekly schedule on Fridays?' },
          { role: 'user', text: 'Yes, my Friday schedule is totally free after four o clock.', grammarOk: false }
        ]
      },
      {
        id: 'hist_free_demo_3',
        type: 'free',
        typeLabel: '自由对话',
        sceneTitle: '自由对话 · 兴趣与运动',
        difficultyLabel: '中级',
        title: '自由对话 · 兴趣与运动',
        durationSec: 38,
        time: '2026.11.18 11:39',
        report: {
          score: 80,
          levelBadge: '基础达意',
          durationSec: 38,
          turnsCount: 2,
          wordsUsed: 15,
          totalWords: 15,
          fluency: 82,
          vocabulary: 78,
          grammar: 80,
          pronunciation: null,
          pronIssues: [
            {
              word: 'very',
              ipa: '/ˈveri/',
              focusPoint: '唇齿摩擦音 /v/',
              tip: '注意 /v/ 需要上齿轻触下唇送气振动，避免误读成 /w/ 的发音口型。'
            },
            {
              word: 'usually',
              ipa: '/ˈjuːʒuəli/',
              focusPoint: '词首重音与浊擦音 /ʒ/',
              tip: '重音放在第一音节，中间 `-su-` 读软音 `/ʒ/`，不要重读或卡顿。'
            },
            {
              word: 'classmates',
              ipa: '/ˈklɑːsmeɪts/',
              focusPoint: '词尾清辅音丛 /-ts/',
              tip: '后半 `-mates` 双元音 `/eɪ/` 拉饱满，词尾 `/ts/` 轻脆收住勿吞掉 `/t/`。'
            }
          ],
          grammarIssues: [
            {
              kind: 'error',
              turnIdx: 0,
              original: 'I very like playing basketball.',
              corrected: 'I really like playing basketball.',
              reason: '“very” 不能直接放在动词 “like” 前修饰程度，地道表达应改用 “really like” 或 “like ... very much”。'
            },
            {
              kind: 'upgrade',
              turnIdx: 1,
              original: 'Yes, I usually play three-on-three games after school.',
              corrected: 'Yes, I usually play three-on-three games with my classmates after school to unwind.',
              reason: '动作与目的延展：在动作后加上伙伴对象与目的（to unwind），单句信息量立刻翻倍。'
            }
          ],
          summary: '共完成 2 轮互动（共 15 词），检出 1 处副词搭配错误（I very like），可改用 “really like”。',
          highlights: ['Yes, I usually play three-on-three games after school.'],
          suggestions: ['表达“非常喜欢”使用 I really like ...']
        },
        messages: [
          { role: 'ai', text: 'What sport or hobby do you enjoy most on weekends?' },
          { role: 'user', text: 'I very like playing basketball.', grammarOk: false },
          { role: 'ai', text: 'Basketball is super fun! Do you usually play with your classmates?' },
          { role: 'user', text: 'Yes, I usually play three-on-three games after school.', grammarOk: true }
        ]
      },
      {
        id: 'hist_scene_demo_3',
        type: 'scene',
        typeLabel: '情景演练',
        sceneTitle: '校园图书馆借阅 · School Library',
        difficultyLabel: '初级',
        title: '校园图书馆借阅 · School Library',
        durationSec: 58,
        time: '2026.11.15 15:12',
        report: {
          score: 76,
          levelBadge: '基础达意',
          durationSec: 58,
          turnsCount: 2,
          wordsUsed: 15,
          totalWords: 15,
          fluency: 80,
          vocabulary: 76,
          grammar: 72,
          pronunciation: null,
          pronIssues: [
            { word: 'storybooks', ipa: '/ˈstɔːribʊks/', focusPoint: '长元音 /ɔː/ 与复合重音', tip: '首音节 `stor-` 清晰重读，注意 `/st/` 浊化及词尾复数 /-ks/ 轻吐。' },
            { word: 'reading', ipa: '/ˈriːdɪŋ/', focusPoint: '卷舌 /r/ + 长元音 /iː/', tip: '起音卷舌不触碰上颚，接长元音 `/iː/`，避免发成短元音 `/ɪ/`。' }
          ],
          grammarIssues: [
            {
              kind: 'error',
              turnIdx: 0,
              original: 'I want borrow two English storybooks in weekend.',
              corrected: 'I want to borrow two English storybooks for the weekend.',
              reason: '不定式搭配与介词：“want” 后接动词需用 “want to do”；“借书过周末”常用介词 “for the weekend” 而非 “in weekend”。'
            },
            {
              kind: 'error',
              turnIdx: 1,
              original: 'Thank you, it help my reading a lot.',
              corrected: 'Thank you, it helps my reading a lot.',
              reason: '第三人称单数：主语为单数 “it”，一般现在时动词 “help” 需改为单三形式 “helps”。'
            }
          ],
          summary: '借阅沟通目标明确（共 15 词），检出 2 处语法错误：需补全 “want to borrow” 及主谓一致 “it helps”。',
          highlights: ['I want borrow two English storybooks in weekend.'],
          suggestions: ['熟记 “want to do” 不定式结构并巩固单三动词 -s 变化']
        },
        messages: [
          { role: 'ai', text: 'Good afternoon! Welcome to the school library. What kind of books are you looking for?' },
          { role: 'user', text: 'I want borrow two English storybooks in weekend.', grammarOk: false },
          { role: 'ai', text: 'Sure! Our storybook shelf is right over there by the window.' },
          { role: 'user', text: 'Thank you, it help my reading a lot.', grammarOk: false }
        ]
      },
      {
        id: 'hist_free_demo_4',
        type: 'free',
        typeLabel: '自由对话',
        sceneTitle: '自由对话 · 周末放松计划',
        difficultyLabel: '中级',
        title: '自由对话 · 周末放松计划',
        durationSec: 52,
        time: '2026.11.12 19:08',
        report: {
          score: 82,
          levelBadge: '交流清晰',
          durationSec: 52,
          turnsCount: 2,
          wordsUsed: 20,
          totalWords: 22,
          fluency: 86,
          vocabulary: 82,
          grammar: 78,
          pronunciation: null,
          pronIssues: [
            { word: 'badminton', ipa: '/ˈbædmɪntən/', focusPoint: '首音节 /æ/ 开口度', tip: '重音在最前面 `/bæd/`，中间和结尾两个音节依次轻读弱化。' },
            { word: 'energetic', ipa: '/ˌenəˈdʒetɪk/', focusPoint: '倒数第二音节重读', tip: '主重音落在 `-get-`（`/dʒe/`），千万不要错读到第一音节去。' },
            { word: 'relax', ipa: '/rɪˈlæks/', focusPoint: '后重音节奏控制', tip: '`re-` 轻读短促，`lax` 拉饱满并把尾音 `/ks/` 送完整。' }
          ],
          grammarIssues: [
            {
              kind: 'error',
              turnIdx: 0,
              original: 'I feel so energetic when I play the badminton with friends.',
              corrected: 'I feel so energetic when I play badminton with my friends.',
              reason: '球类运动不加冠词：play + 球类直接说 “play badminton”，不用定冠词 “the”。'
            },
            {
              kind: 'upgrade',
              turnIdx: 1,
              original: 'After playing sports, I relax and listen to music at home.',
              corrected: 'After working out, I unwind at home by listening to soothing English music.',
              reason: '地道短语替换：用 “work out（锻炼）”“unwind（放松身心）” 和 “by doing…” 方式状语，瞬间提升口语自然度。'
            }
          ],
          summary: '共完成 2 轮交流（共 22 词），能运用原因和状态词描述周末安排；第 1 轮 “play the badminton” 需去掉定冠词 “the”。',
          highlights: ['After playing sports, I relax and listen to music at home.'],
          suggestions: ['注意球类运动前不加定冠词 the']
        },
        messages: [
          { role: 'ai', text: 'The weekend is coming soon! How do you usually recharge after a busy week?' },
          { role: 'user', text: 'I feel so energetic when I play the badminton with friends.', grammarOk: false },
          { role: 'ai', text: 'Playing badminton sounds awesome! What else helps you unwind afterwards?' },
          { role: 'user', text: 'After playing sports, I relax and listen to music at home.', grammarOk: true }
        ]
      }
    ];
  }

  function saveDailyHistoryItem(item) {
    const list = loadDailyHistory().filter(x => x.id !== item.id);
    list.unshift(Object.assign({ time: formatTodayTime() }, item));
    safeSaveJson(STORAGE_DAILY_HISTORY, list.slice(0, 30));
    return list;
  }

  function deleteDailyHistoryItem(id) {
    const list = loadDailyHistory().filter(x => x.id !== id);
    safeSaveJson(STORAGE_DAILY_HISTORY, list);
    return list;
  }

  global.SpeakingEngine = Object.assign(global.SpeakingEngine || {}, {
    getActiveSpeakingContext,
    DAILY_TOPIC_GROUPS,
    DAILY_DIFFICULTIES,
    DAILY_SCENE_CATEGORIES,
    DAILY_SCENES,
    INTERPRET_LANGUAGES,
    loadDailyDifficulty,
    saveDailyDifficulty,
    getDifficultyMeta,
    getSceneById,
    loadDailySelectedTopics,
    saveDailySelectedTopics,
    loadDailyHistory,
    saveDailyHistoryItem,
    deleteDailyHistoryItem,
    resolveSimulatedUserEnglish,
    normalizeDailyMessages,
    lookupWordPronInfo,
    buildReportDiagnostics,
    scoreDailyConversation
  });
})(window);
