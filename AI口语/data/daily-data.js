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
      cover: 'assets/covers/self_intro.jpg',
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
      cover: 'assets/covers/hobbies.jpg',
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
      cover: 'assets/covers/ask_help.jpg',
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
      cover: 'assets/covers/school_life.jpg',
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
      cover: 'assets/covers/shopping.jpg',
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
      cover: 'assets/covers/dining.jpg',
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
      cover: 'assets/covers/weather.jpg',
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
      cover: 'assets/covers/environment.jpg',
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
      cover: 'assets/covers/family_pets.jpg',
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
      cover: 'assets/covers/travel.jpg',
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
      cover: 'assets/covers/health_sports.jpg',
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
      cover: 'assets/covers/festivals.jpg',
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
      cover: 'assets/covers/school_life.jpg',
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
      cover: 'assets/covers/travel.jpg',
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
      cover: 'assets/covers/hobbies.jpg',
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

  function analyzeSentenceGrammar(text) {
    const t = String(text || '').trim();
    const low = t.toLowerCase();
    if (/who\s+are\s+you\s+doing\b/.test(low)) {
      return {
        ok: false,
        original: t,
        corrected: t.replace(/who\s+are\s+you\s+doing/i, 'How are you doing'),
        reason: '询问近况应使用疑问副词 “How”，固定地道表达为 “How are you doing?”（你最近怎么样？），而非 “Who”。'
      };
    }
    if (/\bi\s+very\s+like\b/.test(low)) {
      return {
        ok: false,
        original: t,
        corrected: t.replace(/\bi\s+very\s+like\b/i, 'I really like'),
        reason: '英文中 “very” 不能直接修饰动词 “like”，表达“非常喜欢”建议用 “really like” 或在句末加 “very much”。'
      };
    }
    if (/\b(he|she|it)\s+(go|like|want|have)\b/.test(low)) {
      return {
        ok: false,
        original: t,
        corrected: t
          .replace(/\b(he|she|it)\s+go\b/gi, '$1 goes')
          .replace(/\b(he|she|it)\s+like\b/gi, '$1 likes')
          .replace(/\b(he|she|it)\s+want\b/gi, '$1 wants')
          .replace(/\b(he|she|it)\s+have\b/gi, '$1 has'),
        reason: '一般现在时中第三人称单数（he/she/it）后面的谓语动词需变为单三形式。'
      };
    }
    if (/\byesterday\b.*\b(go|come|eat|see|do)\b/.test(low)) {
      return {
        ok: false,
        original: t,
        corrected: t
          .replace(/\bgo\b/gi, 'went')
          .replace(/\bcome\b/gi, 'came')
          .replace(/\beat\b/gi, 'ate')
          .replace(/\bsee\b/gi, 'saw')
          .replace(/\bdo\b/gi, 'did'),
        reason: '句中出现过去时间状语 “yesterday”，动词需使用一般过去时形式。'
      };
    }
    return { ok: true };
  }

  function buildReportDiagnostics(messages, durationSec) {
    const list = Array.isArray(messages) ? messages : [];
    const userTurns = list.filter(m => m.role === 'user');
    const allWords = [];
    const wordSet = new Set();
    const pronIssues = [];
    const grammarIssues = [];
    const turnFeedback = [];

    userTurns.forEach((m, idx) => {
      const words = String(m.text || '').match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) || [];
      words.forEach(w => {
        allWords.push(w);
        wordSet.add(w.toLowerCase());
      });
      const gCheck = analyzeSentenceGrammar(m.text);
      const pronScore = typeof m.pronScore === 'number'
        ? m.pronScore
        : Math.min(97, Math.max(82, 88 + (words.length % 7) - (idx % 2)));

      if (!gCheck.ok) {
        grammarIssues.push({
          turnIdx: idx,
          original: gCheck.original,
          corrected: gCheck.corrected,
          reason: gCheck.reason
        });
      }
      if (m.pronIssue) {
        pronIssues.push(m.pronIssue);
      } else if (pronScore < 85 && words.length) {
        const focusWord = words.reduce((a, b) => (b.length > a.length ? b : a), words[0]);
        pronIssues.push({
          word: focusWord,
          ipa: '',
          score: pronScore,
          tip: `注意「${focusWord}」的重音位置与尾音清晰度，点击右侧喇叭跟读模仿。`
        });
      }
      turnFeedback.push({
        pronScore,
        grammarOk: typeof m.grammarOk === 'boolean' ? m.grammarOk : gCheck.ok
      });
    });

    const wordsUsed = wordSet.size;
    const newWords = Math.max(wordsUsed, Math.round(allWords.length * 1.15));
    return {
      durationSec: Math.max(4, Number(durationSec || 0) || Math.max(10, userTurns.length * 11)),
      turnsCount: userTurns.length,
      wordsUsed,
      newWords,
      pronIssues,
      grammarIssues,
      turnFeedback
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
          score: 96,
          levelBadge: '表达自然',
          durationSec: 74,
          turnsCount: 3,
          wordsUsed: 38,
          newWords: 11,
          fluency: 96,
          vocabulary: 95,
          grammar: 97,
          pronunciation: 95,
          pronIssues: [],
          grammarIssues: [],
          summary: '点单句式地道流畅，能够礼貌提出少糖与外带偏好，语调自然大方。',
          highlights: ['Could I get an iced oat latte with less sugar, please? To go, thanks!'],
          suggestions: ['可尝试加入询问当日特调或甜点搭配的追问句，让对话更生动']
        },
        messages: [
          { role: 'ai', text: 'Good morning! Welcome to Sunshine Café. What can I get started for you today?' },
          { role: 'user', text: 'Hi! Could I get an iced oat latte with less sugar, please?', pronScore: 95, grammarOk: true },
          { role: 'ai', text: 'Sure thing! One iced oat latte, less sweet. Would you like that for here or to go?' },
          { role: 'user', text: 'To go, thanks! Do you also have any blueberry muffins left?', pronScore: 96, grammarOk: true }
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
          score: 94,
          levelBadge: '表达自然',
          durationSec: 46,
          turnsCount: 2,
          wordsUsed: 24,
          newWords: 9,
          fluency: 93,
          vocabulary: 92,
          grammar: 95,
          pronunciation: 95,
          pronIssues: [],
          grammarIssues: [],
          summary: '开口自然流利，能用完整的日常英语句式顺畅交流，语音清晰、语法零失误。',
          highlights: ['I practiced English reading with my desk lamp before breakfast.'],
          suggestions: ['继续保持积极自然的开口习惯，可以试着多拓展时间与感受细节']
        },
        messages: [
          { role: 'ai', text: "Hi there! How's your day going? Ready for a quick warm-up?" },
          { role: 'user', text: 'I am doing great today, thank you!', pronScore: 95, grammarOk: true },
          { role: 'ai', text: 'Awesome to hear! What did you do this morning before studying?' },
          { role: 'user', text: 'I practiced English reading with my desk lamp before breakfast.', pronScore: 94, grammarOk: true }
        ]
      },
      {
        id: 'hist_teach_demo_1',
        type: 'teach',
        typeLabel: '教学引导',
        sceneTitle: '教学引导 · 日常寒暄纠错',
        difficultyLabel: '初级',
        title: '教学引导 · 日常寒暄纠错',
        durationSec: 52,
        time: '昨天 19:25',
        report: {
          score: 88,
          levelBadge: '表达积极',
          durationSec: 52,
          turnsCount: 2,
          wordsUsed: 18,
          newWords: 6,
          fluency: 90,
          vocabulary: 86,
          grammar: 82,
          pronunciation: 94,
          pronIssues: [],
          grammarIssues: [
            {
              turnIdx: 0,
              original: 'Who are you doing?',
              corrected: 'How are you doing?',
              reason: '询问近况应使用疑问副词 “How”，固定地道表达为 “How are you doing?”（你最近怎么样？），而非 “Who”。'
            }
          ],
          summary: '语音发音非常清晰（94 分），注意疑问句首疑问词的准确搭配，纠错后第二句马上改对了。',
          highlights: ['Yes, I am doing great! Just finished my math homework.'],
          suggestions: ['询问别人近况常用 “How are you doing?” 或 “How is everything?”']
        },
        messages: [
          { role: 'ai', text: "Hi there! How's your day going?" },
          { role: 'user', text: 'Who are you doing?', pronScore: 94, grammarOk: false },
          { role: 'ai', text: 'Nice try! Usually we say "How are you doing?" Let us try answering together!' },
          { role: 'user', text: 'Yes, I am doing great! Just finished my math homework.', pronScore: 93, grammarOk: true }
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
          score: 91,
          levelBadge: '逻辑清晰',
          durationSec: 95,
          turnsCount: 3,
          wordsUsed: 44,
          newWords: 14,
          fluency: 92,
          vocabulary: 93,
          grammar: 90,
          pronunciation: 89,
          pronIssues: [
            {
              word: 'schedule',
              ipa: '/ˈskedʒuːl/',
              score: 85,
              tip: '注意重音放在第一音节，中间浊擦音 /dʒ/ 要饱满清晰。'
            }
          ],
          grammarIssues: [],
          summary: '能够围绕社团活动时间、分工与收获展开多轮讨论，用词贴切有礼貌。',
          highlights: ['I would love to join the debate team to sharpen my critical thinking.'],
          suggestions: ['可多用 In addition / For example 串联两条加入理由']
        },
        messages: [
          { role: 'ai', text: 'Welcome to the English Debate Club booth! Why are you interested in joining us?' },
          { role: 'user', text: 'I would love to join the debate team to sharpen my critical thinking.', pronScore: 91, grammarOk: true },
          { role: 'ai', text: 'That is a fantastic goal! Can you make it to our weekly schedule on Fridays?' },
          { role: 'user', text: 'Yes, my Friday schedule is totally free after four o clock.', pronScore: 86, grammarOk: true }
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
          score: 85,
          levelBadge: '稳步提升',
          durationSec: 38,
          turnsCount: 2,
          wordsUsed: 19,
          newWords: 7,
          fluency: 86,
          vocabulary: 85,
          grammar: 82,
          pronunciation: 84,
          pronIssues: [
            {
              word: 'very',
              ipa: '/ˈveri/',
              score: 82,
              tip: '注意 /v/ 需要上齿轻触下唇送气振动，避免误读成 /w/ 的发音口型。'
            }
          ],
          grammarIssues: [
            {
              turnIdx: 0,
              original: 'I very like playing basketball.',
              corrected: 'I really like playing basketball.',
              reason: '“very” 不能直接放在动词 “like” 前修饰程度，地道表达应改用 “really like” 或 “like ... very much”。'
            }
          ],
          summary: '表达敢于开口、句意完整；重点练习 “very” 的唇齿摩擦音 /v/ 与副词搭配。',
          highlights: ['I usually play three-on-three games with my classmates after school.'],
          suggestions: ['表达“非常喜欢”使用 I really like ...']
        },
        messages: [
          { role: 'ai', text: 'What sport or hobby do you enjoy most on weekends?' },
          { role: 'user', text: 'I very like playing basketball.', pronScore: 84, grammarOk: false },
          { role: 'ai', text: 'Basketball is super fun! Do you usually play with your classmates?' },
          { role: 'user', text: 'Yes, I usually play three-on-three games after school.', pronScore: 88, grammarOk: true }
        ]
      },
      {
        id: 'hist_interp_demo_1',
        type: 'interpret',
        typeLabel: '同声传译',
        sceneTitle: '海外出行问路 · 中文 → English',
        difficultyLabel: '双语互译',
        title: '海外出行问路 · 实时互译',
        durationSec: 42,
        time: '2026.11.16 20:05',
        meta: '中文 → English · 3段译文',
        report: {
          score: 92,
          levelBadge: '双语互译',
          durationSec: 42,
          turnsCount: 3,
          wordsUsed: 26,
          newWords: 8,
          fluency: 92,
          vocabulary: 90,
          grammar: 94,
          pronunciation: 91,
          pronIssues: [],
          grammarIssues: [],
          summary: '完成 3 段机场/地铁实用问路双语互译，句式简洁得体、可直接用于真实出行沟通。',
          highlights: ['Excuse me, where is the nearest subway station?'],
          suggestions: ['可将常用问路表达收藏后在情景演练中开口复述巩固']
        },
        messages: [
          { role: 'interp', src: '请问最近的地铁站在哪里？', dst: 'Excuse me, where is the nearest subway station?' },
          { role: 'interp', src: '去博物馆大概要坐几站路？', dst: 'About how many stops is it to the museum?' },
          { role: 'interp', src: '非常感谢你的热心帮助！', dst: 'Thank you so much for your kind help!' }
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
    buildReportDiagnostics
  });
})(window);
