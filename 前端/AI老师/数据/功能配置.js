/**
 * AI老师功能预设与卡片图标配置 (AI老师/数据/功能配置.js)
 */
(function (global) {
  'use strict';
  const A = (global.__AiTeacherCtx = global.__AiTeacherCtx || {});

const FEATURE_PRESETS = {
  tutor: {
    badge: 'AI 超级老师 · 1V1',
    title: '开启一对一智慧辅导',
    desc: '支持答疑讲题、口语私教、诊断规划与写作指导，点击即可直接进入对话讲解：',
    prompts: [
      { label: '帮我讲一道数学压轴题的解题思路', query: '帮我讲一道数学压轴题的解题思路' },
      { label: '帮我进行 5 分钟英语口语情景对练', query: '帮我进行 5 分钟英语口语情景对练' },
      { label: '根据最近错题制定本周提分规划', query: '根据最近错题制定本周提分规划' }
    ]
  },
  homework: {
    badge: '核心能力 · 作业批改',
    title: 'AI 智能作业批改',
    desc: '支持拍照识别手写算式与主观题，自动标注错因并推送同源变式题巩固：',
    prompts: [
      { label: '帮我批改作业并讲解错题原因', query: '帮我批改作业' },
      { label: '生成 3 道同类型错题巩固练习', query: '生成 3 道同类型错题巩固练习' }
    ]
  },
  video: {
    badge: '核心能力 · 在线答疑',
    title: 'AI 1V1 在线答疑',
    desc: '遇到复杂几何或综合题时，提供分步骤动态板书与真人思路讲解：',
    prompts: [
      { label: '我要视频讲解函数图像综合题', query: '我要视频讲解函数图像综合题' },
      { label: '查看最近收藏的难点讲解视频', query: '查看最近收藏的难点讲解视频' }
    ]
  },
  diagnosis: {
    badge: '智慧助学 · 学情诊断',
    title: '全科薄弱点学情诊断',
    desc: '结合近期练习与试卷错题，自动锚定薄弱知识模块并生成加练方案：',
    prompts: [
      { label: '帮我分析目前数学最薄弱的知识点', query: '帮我分析目前数学最薄弱的知识点' },
      { label: '生成一份 DSE 考纲查缺补漏清单', query: '生成一份 DSE 考纲查缺补漏清单' }
    ]
  },
  speaking: {
    badge: '智慧助学 · 口语陪练',
    title: 'AI 1V1 口语陪练',
    desc: '模拟真实英语交流情景，支持实时发音评分、地道表达替换与流利度训练：',
    prompts: [
      { label: '和我进行 5 分钟校园生活英文情景对话', query: '和我进行 5 分钟校园生活英文情景对话' },
      { label: '帮我纠正 DSE 英语口语常见发音与语法问题', query: '帮我纠正 DSE 英语口语常见发音与语法问题' }
    ]
  },
  essay: {
    badge: '智慧助学 · 作文助手',
    title: 'AI 中英文作文助手',
    desc: '提供审题立意、段落结构优化、好词好句润色及考场评分建议：',
    prompts: [
      { label: '帮我润色一段议论文开头并给出范例', query: '帮我润色一段议论文开头并给出范例' },
      { label: '帮我批改一篇英语作文并指出语法错误', query: '帮我批改一篇英语作文并指出语法错误' }
    ]
  },
  transcribe: {
    badge: '智慧助学 · AI转写',
    title: 'AI 课堂语音实时转写',
    desc: '自动识别课堂讲解与语音笔记，即时生成逐字稿、知识要点与复习摘要：',
    prompts: [
      { label: '帮我把刚录制的课堂讲解转写成重点笔记', query: '帮我把课堂讲解录音转写成重点笔记' },
      { label: '从转写文本中提炼出本节课核心公式与考点', query: '从课堂转写文本中提炼核心公式与考点' }
    ]
  },
  folder: {
    badge: '智慧助学 · AI文件夹',
    title: 'AI 智能学习文件夹',
    desc: '按学科与知识点自动归档错题、笔记与转写资料，支持自然语言快速检索：',
    prompts: [
      { label: '帮我把本周数学错题与讲义自动归类整理', query: '帮我把本周数学错题与讲义自动归类整理' },
      { label: '查找我最近收藏的英语写作与语法笔记', query: '查找我最近收藏的英语写作与语法笔记' }
    ]
  },
  more: {
    badge: '智慧助学 · 更多功能',
    title: '更多 AI 助学工具',
    desc: '整合课堂实时转写、智能学习文件夹与专项强化，按需点击直接唤醒 AI 老师：',
    prompts: [
      { label: '🎙️ AI 转写：把刚录制的课堂讲解转写成重点笔记', query: '帮我把课堂讲解录音转写成重点笔记' },
      { label: '🗂️ AI 文件夹：自动归档本周错题与课堂讲义', query: '帮我把本周数学错题与讲义自动归类整理' },
      { label: '✨ 错题举一反三：生成 3 道同源变式题巩固强化', query: '根据我最近的错题生成 3 道同源变式巩固练习题' }
    ]
  },
  ielts_vocab: {
    badge: 'IELTS · 学术词伙',
    title: '剑雅高频学术词伙与替换库',
    desc: '按写作 Task 2 与口语 Part 3 高频场景分类训练同义替换与地道搭配：',
    prompts: [
      { label: '按 IELTS 7.0+ 标准给我 10 组环境与科技类高级同义替换', query: '按 IELTS 7.0+ 标准给我 10 组环境与科技类高级同义替换' },
      { label: '帮我把日常口语简单句改写成考官青睐的地道搭配', query: '帮我把日常口语简单句改写成雅思高分地道搭配' }
    ]
  },
  more_ielts: {
    badge: 'IELTS · 精听与更多工具',
    title: '雅思精听与备考工具箱',
    desc: '剑雅听力精听复盘、课堂转写及个人错题文件夹一站唤醒：',
    prompts: [
      { label: '🎧 雅思 Section 3 学术讨论同义替换听写训练', query: '帮我进行一段雅思听力同义替换高频词辨析训练' },
      { label: '🎙️ AI 转写：把刚才外教课录音整理成 IELTS 提分笔记', query: '帮我把刚才课程录音整理成雅思提分笔记' }
    ]
  },
  toefl_reading: {
    badge: 'TOEFL iBT · 学术精析',
    title: 'TPO 长难句与学术词汇精析',
    desc: '覆盖生物、天文、地质、艺术史等托福高频讲座背景知识与句法拆解：',
    prompts: [
      { label: '给我讲解一道托福 TPO 学术长难句的主干拆分技巧', query: '给我讲解一道托福 TPO 学术长难句的主干拆分技巧' },
      { label: '梳理托福生物与地质讲座最高频 15 个学科核心词', query: '梳理托福生物与地质讲座最高频 15 个学科核心词' }
    ]
  },
  more_toefl: {
    badge: 'TOEFL iBT · 备考工具',
    title: '托福听力笔记与更多工具',
    desc: '学术讲座结构化速记、课堂 AI 转写及托福错题归档：',
    prompts: [
      { label: '🎧 示范托福 Lecture 五步分层笔记法', query: '请示范托福 Lecture 五步分层听力笔记法' },
      { label: '🗂️ 整理我的托福 TPO 错题与核心同义句', query: '帮我按学科归档整理托福 TPO 错题与核心同义句' }
    ]
  },
  alevel_terms: {
    badge: 'IGCSE / A-Level · 术语库',
    title: '全英数理化经核心学科术语',
    desc: '结合 CAIE / Edexcel 考纲整理英文定义、定理表述与答题得分关键词：',
    prompts: [
      { label: '用中英双语梳理 A-Level 微积分与力学高频英文指令词', query: '用中英双语梳理 A-Level 微积分与力学高频英文指令词' },
      { label: '整理 A-Level Economics 论述题评价段落英文高分句型', query: '整理 A-Level Economics Evaluation 高分英文句型' }
    ]
  }
};

const BENTO_SVG_ICONS = {
  enEssay: () => `
    <svg class="w-[40px] h-[40px]" viewBox="0 0 48 48" fill="none">
      <rect x="12" y="6.5" width="27" height="33" rx="8" transform="rotate(7 25 23)" fill="#B6CEFF"/>
      <rect x="7" y="8" width="28" height="33" rx="8.5" fill="url(#enEssayCardGrad)"/>
      <text x="14.5" y="21.5" fill="white" fill-opacity="0.96" font-family="Georgia, 'Times New Roman', serif" font-size="12" font-weight="700">En</text>
      <rect x="13" y="25.5" width="15" height="3.2" rx="1.6" fill="white" fill-opacity="0.82"/>
      <rect x="13" y="31.5" width="10.5" height="3.2" rx="1.6" fill="white" fill-opacity="0.66"/>
      <path d="M27.8 31.8L35.6 24C36.8 22.8 38.7 22.8 39.9 24C41.1 25.2 41.1 27.1 39.9 28.3L32.1 36.1C31.7 36.5 31.2 36.8 30.6 36.9L27.1 37.6C26.3 37.7 25.6 37 25.8 36.2L26.5 32.7C26.6 32.1 26.9 31.6 27.3 31.2L27.8 31.8Z" fill="url(#enEssayPenGrad)"/>
      <defs>
        <linearGradient id="enEssayCardGrad" x1="9" y1="8" x2="34" y2="39" gradientUnits="userSpaceOnUse"><stop stop-color="#6093FF"/><stop offset="1" stop-color="#2E62FA"/></linearGradient>
        <linearGradient id="enEssayPenGrad" x1="27" y1="24" x2="40" y2="37" gradientUnits="userSpaceOnUse"><stop stop-color="#FFE082"/><stop offset="1" stop-color="#FF9F38"/></linearGradient>
      </defs>
    </svg>`,
  cnEssay: () => `
    <svg class="w-[40px] h-[40px]" viewBox="0 0 48 48" fill="none">
      <rect x="11" y="6" width="28" height="33" rx="8" transform="rotate(7 25 22)" fill="#9CE7BE"/>
      <rect x="7" y="8" width="28" height="33" rx="8.5" fill="url(#cnEssayCardGrad)"/>
      <rect x="12.5" y="13.5" width="7.5" height="7.5" rx="2" stroke="white" stroke-opacity="0.88" stroke-width="1.6"/>
      <rect x="22.5" y="13.5" width="7.5" height="7.5" rx="2" stroke="white" stroke-opacity="0.65" stroke-width="1.6"/>
      <rect x="12.5" y="25" width="16" height="3.4" rx="1.7" fill="white" fill-opacity="0.84"/>
      <rect x="12.5" y="31.5" width="10.5" height="3.4" rx="1.7" fill="white" fill-opacity="0.66"/>
      <path d="M27.6 32.2L35.4 24.4C36.6 23.2 38.5 23.2 39.7 24.4C40.9 25.6 40.9 27.5 39.7 28.7L31.9 36.5C31.5 36.9 31 37.2 30.4 37.3L26.9 38C26.1 38.1 25.4 37.4 25.6 36.6L26.3 33.1C26.4 32.5 26.7 32 27.1 31.6L27.6 32.2Z" fill="url(#cnEssayPenGrad)"/>
      <defs>
        <linearGradient id="cnEssayCardGrad" x1="10" y1="9" x2="34" y2="39" gradientUnits="userSpaceOnUse"><stop stop-color="#3BE095"/><stop offset="1" stop-color="#0EBE76"/></linearGradient>
        <linearGradient id="cnEssayPenGrad" x1="27" y1="25" x2="39" y2="37" gradientUnits="userSpaceOnUse"><stop stop-color="#FFE082"/><stop offset="1" stop-color="#FFA938"/></linearGradient>
      </defs>
    </svg>`,
  bookCard: () => `
    <svg class="w-[40px] h-[40px]" viewBox="0 0 48 48" fill="none">
      <rect x="11" y="6" width="28" height="33" rx="8" transform="rotate(7 25 22)" fill="#9CE7BE"/>
      <rect x="7" y="8" width="28" height="33" rx="8.5" fill="url(#bookCardGrad)"/>
      <rect x="13" y="15" width="16" height="4" rx="2" fill="white" fill-opacity="0.9"/>
      <rect x="13" y="22.5" width="12" height="3.5" rx="1.75" fill="white" fill-opacity="0.75"/>
      <rect x="13" y="29.5" width="15" height="3.5" rx="1.75" fill="white" fill-opacity="0.7"/>
      <circle cx="34" cy="33" r="6" fill="#FFE082"/>
      <path d="M32 33L33.5 34.5L36.5 31.5" stroke="#0EBE76" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <defs>
        <linearGradient id="bookCardGrad" x1="10" y1="9" x2="34" y2="39" gradientUnits="userSpaceOnUse"><stop stop-color="#3BE095"/><stop offset="1" stop-color="#0EBE76"/></linearGradient>
      </defs>
    </svg>`,
  speaking: () => `
    <svg class="w-[40px] h-[40px]" viewBox="0 0 48 48" fill="none">
      <rect x="11" y="7" width="29" height="29" rx="9" transform="rotate(9 25 21)" fill="#CEBFFF"/>
      <rect x="15.5" y="7.5" width="16" height="23" rx="8" fill="url(#spkMicGrad)"/>
      <rect x="20" y="13.5" width="7" height="3" rx="1.5" fill="white" fill-opacity="0.86"/>
      <rect x="20" y="19" width="7" height="3" rx="1.5" fill="white" fill-opacity="0.74"/>
      <path d="M12.5 23C12.5 21.8954 13.3954 21 14.5 21C15.6046 21 16.5 21.8954 16.5 23C16.5 26.866 19.634 30 23.5 30C27.366 30 30.5 26.866 30.5 23C30.5 21.8954 31.3954 21 32.5 21C33.6046 21 34.5 21.8954 34.5 23C34.5 28.4424 30.5484 32.9631 25.35 33.8453V37.5H28.5C29.6046 37.5 30.5 38.3954 30.5 39.5C30.5 40.6046 29.6046 41.5 28.5 41.5H18.5C17.3954 41.5 16.5 40.6046 16.5 39.5C16.5 38.3954 17.3954 37.5 18.5 37.5H21.65V33.8453C16.4516 32.9631 12.5 28.4424 12.5 23Z" fill="url(#spkBaseGrad)"/>
      <defs>
        <linearGradient id="spkMicGrad" x1="17" y1="8" x2="31" y2="29" gradientUnits="userSpaceOnUse"><stop stop-color="#A78BFA"/><stop offset="1" stop-color="#714FFF"/></linearGradient>
        <linearGradient id="spkBaseGrad" x1="15" y1="22" x2="32" y2="41" gradientUnits="userSpaceOnUse"><stop stop-color="#9B82FF"/><stop offset="1" stop-color="#6B46FF"/></linearGradient>
      </defs>
    </svg>`,
  more: () => `
    <svg class="w-[40px] h-[40px]" viewBox="0 0 48 48" fill="none">
      <rect x="8.5" y="8.5" width="13.5" height="13.5" rx="4.5" fill="url(#moreTileGrad1)"/>
      <rect x="8.5" y="25.5" width="13.5" height="13.5" rx="4.5" fill="url(#moreTileGrad1)" fill-opacity="0.86"/>
      <rect x="25.5" y="25.5" width="13.5" height="13.5" rx="4.5" fill="url(#moreTileGrad1)" fill-opacity="0.92"/>
      <rect x="26.5" y="9" width="12.5" height="12.5" rx="4" transform="rotate(14 32.7 15.2)" fill="url(#moreAccentGrad)"/>
      <path d="M32.6 11.8L33.7 14.3L36.2 15.4L33.7 16.5L32.6 19L31.5 16.5L29 15.4L31.5 14.3L32.6 11.8Z" fill="white" fill-opacity="0.92"/>
      <defs>
        <linearGradient id="moreTileGrad1" x1="8" y1="8" x2="39" y2="40" gradientUnits="userSpaceOnUse"><stop stop-color="#FFB15E"/><stop offset="1" stop-color="#FF6F2E"/></linearGradient>
        <linearGradient id="moreAccentGrad" x1="26" y1="9" x2="39" y2="21" gradientUnits="userSpaceOnUse"><stop stop-color="#FFD470"/><stop offset="1" stop-color="#FF8F38"/></linearGradient>
      </defs>
    </svg>`
};


  A.FEATURE_PRESETS = FEATURE_PRESETS;
  A.BENTO_SVG_ICONS = BENTO_SVG_ICONS;
})(window);
