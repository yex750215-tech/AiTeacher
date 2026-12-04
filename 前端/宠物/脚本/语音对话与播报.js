/**
 * 宠物 - 萌兔语音对话推理与音色播报控制 (前端/宠物/脚本/语音对话与播报.js)
 */
function sendDirectVoiceInput() {
  const inputEl = document.getElementById('voice-direct-input');
  if (!inputEl) return;
  const text = inputEl.value.trim();
  if (!text) return;
  inputEl.value = '';
  if (voiceSpeechSynth) voiceSpeechSynth.cancel();
  if (voiceRecognition) {
    try { voiceRecognition.stop(); } catch(e) {}
  }
  document.getElementById('voice-user-text').innerText = text;
  processUserVoiceInput(text);
}

// 萌兔音色配置 (让声音真正像可爱的卡通萌兔)
let currentBunnyTone = 'chibi';
let currentBunnyPitch = 1.60; // 高音调卡通萌物声线
let currentBunnyRate = 1.15;  // 欢快生动的语速

function setBunnyVoiceTone(tone) {
  currentBunnyTone = tone;
  const btnChibi = document.getElementById('btn-tone-chibi');
  const btnSweet = document.getElementById('btn-tone-sweet');
  const btnWarm = document.getElementById('btn-tone-warm');

  if (btnChibi) btnChibi.className = 'px-3 py-1 rounded-full text-purple-200 hover:text-white transition-all cursor-pointer';
  if (btnSweet) btnSweet.className = 'px-3 py-1 rounded-full text-purple-200 hover:text-white transition-all cursor-pointer';
  if (btnWarm) btnWarm.className = 'px-3 py-1 rounded-full text-purple-200 hover:text-white transition-all cursor-pointer';

  if (tone === 'chibi') {
    currentBunnyPitch = 1.60;
    currentBunnyRate = 1.15;
    if (btnChibi) btnChibi.className = 'px-3 py-1 rounded-full bg-gradient-to-r from-pink-500 to-purple-500 text-white font-black shadow-xs transition-all cursor-pointer';
    speakRabbitVoice("我是小兔宝！小主人，我的声音萌不萌呀？🐰");
  } else if (tone === 'sweet') {
    currentBunnyPitch = 1.45;
    currentBunnyRate = 1.10;
    if (btnSweet) btnSweet.className = 'px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white font-black shadow-xs transition-all cursor-pointer';
    speakRabbitVoice("我是活泼的伴学小兔子，随时陪你练习哦！🥕");
  } else {
    currentBunnyPitch = 1.30;
    currentBunnyRate = 0.98;
    if (btnWarm) btnWarm.className = 'px-3 py-1 rounded-full bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-black shadow-xs transition-all cursor-pointer';
    speakRabbitVoice("我是温暖的小兔宝，累了就跟我说说心里话吧~ 🌸");
  }
}

// 播放卡通萌宠提示音效 (利用 Web Audio API 合成可爱的双音调萌动声)
function playCuteBunnyChirp() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.14); // D6 快速上扬萌宠音
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  } catch(e) {}
}

// 快捷推荐语音触发 (直连真实大模型)
function triggerSimulatedVoice(promptText) {
  if (voiceSpeechSynth) voiceSpeechSynth.cancel();
  if (voiceRecognition) {
    try { voiceRecognition.stop(); } catch(e) {}
  }

  document.getElementById('voice-user-text').innerText = promptText;
  processUserVoiceInput(promptText);
}

// 萌兔伴学历史上下文
let bunnyChatHistory = [];

// 处理用户说的话：100% 直连本地 DeepSeek Harness 真实大模型（支持流式思考与逐字输出）
async function processUserVoiceInput(userVoiceText) {
  if (!userVoiceText || userVoiceText.trim() === '') return;

  setVoiceUIState('thinking', '兔宝正在连接 威学AI老师 深度思考中... ✨');
  setRabbitVoiceOutput('兔宝正在飞速构思回答中，请稍候几秒钟哦... 🐰💭');

  let reply = '';
  let isRealAI = false;

  try {
    if (window.AiBridge && typeof window.AiBridge.ask === 'function') {
      const res = await window.AiBridge.ask({
        role: 'bunny',
        userText: userVoiceText,
        history: bunnyChatHistory.slice(-6),
        conversationKey: 'bunny_companion_main',
        timeoutMs: 45000,
        onThinking: (status) => {
          setVoiceUIState('thinking', status || '兔宝正在深度思考中... ✨');
        },
        onToken: (_delta, fullText) => {
          if (fullText) {
            setRabbitVoiceOutput(fullText);
          }
        }
      });
      if (res && res.ok && res.reply) {
        reply = res.reply;
        isRealAI = true;
      }
    } else {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 45000);
      const resp = await fetch(`${getBridgeBaseUrl()}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'bunny', text: userVoiceText, conversationKey: 'bunny_companion_main' }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.reply) {
          reply = data.reply;
          isRealAI = true;
        }
      }
    }
  } catch (e) {
    console.warn('Local DeepSeek Harness bridge request error:', e);
  }

  if (isRealAI && reply) {
    bunnyChatHistory.push({ user: userVoiceText, reply });
  }

  // 更新桥接状态显示
  const statusTextEl = document.getElementById('bridge-status-text');
  if (statusTextEl) {
    if (isRealAI) {
      statusTextEl.innerText = '威学AI老师已直连';
    } else {
      statusTextEl.innerText = '请确认已启动本地 威学AI老师 服务';
    }
  }

  // 2. 如果服务未启动，明确提示启动服务，绝不使用虚假的内置固定回答
  if (!reply) {
    reply = '小主人，兔宝暂时连接不上本地的 威学AI老师 服务哦！请确认双击运行了根目录【双击启动平板首页.bat】，兔宝就能真正调用 AI 大模型跟你语音对话啦！🐰🥕';
  }

  // 3. 兔宝语音朗读与字幕展现 (采用萌兔高萌童音)
  setRabbitVoiceOutput(reply);
  speakRabbitVoice(reply);

  // 同步主屏幕气泡
  const bubbleSummary = reply.replace(/[🐰🥕✨💖🎒🌟🌈💡⚙️🚀✕🔑*#_`~]/g, '').slice(0, 32);
  speak(`${bubbleSummary}... ✨`);
}

// 设置兔宝语音输出文本
function setRabbitVoiceOutput(text) {
  const rabbitTextEl = document.getElementById('voice-rabbit-text');
  if (rabbitTextEl) {
    rabbitTextEl.innerText = text;
  }
}

// 寻找系统中最甜美童萌的中文语音
function getCuteBunnyVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  // 优先匹配晓晓 (Xiaoxiao - 微软公认最生动自然的童声/年轻女声)
  const xiaoxiao = voices.find(v => v.lang.startsWith('zh') && (v.name.includes('Xiaoxiao') || v.name.includes('晓晓')));
  if (xiaoxiao) return xiaoxiao;

  // 其次匹配晓伊 (Xiaoyi - 可爱儿童音)
  const xiaoyi = voices.find(v => v.lang.startsWith('zh') && (v.name.includes('Xiaoyi') || v.name.includes('晓伊')));
  if (xiaoyi) return xiaoyi;

  // 其次匹配云希 (Yunxi - 少年萌音)
  const yunxi = voices.find(v => v.lang.startsWith('zh') && (v.name.includes('Yunxi') || v.name.includes('云希')));
  if (yunxi) return yunxi;

  // 再次匹配包含 Natural 的中文语音
  const natural = voices.find(v => v.lang.startsWith('zh') && v.name.includes('Natural'));
  if (natural) return natural;

  // 默认回退任意中文语音
  return voices.find(v => v.lang.startsWith('zh')) || null;
}

// 兔宝真实萌宠语音朗读（优先使用全端统一微软 Neural 语音包）
function speakRabbitVoice(text) {
  // 1. 播放萌兔说话开场轻快音频
  playCuteBunnyChirp();
  if (window.triggerBunnyExcite) window.triggerBunnyExcite(0.8);

  const cleanText = text.replace(/[🐰🥕✨💖🎒🌟🌈💡⚙️🚀✕🔑*#_`~]/g, '').trim();
  if (!cleanText) return;

  if (window.TeacherVoice) {
    setVoiceUIState('speaking', '兔宝正在语音回答中 (点击麦克风可打断)...');
    window.TeacherVoice.speak(cleanText, {
      voice: 'zh-CN-XiaoxiaoNeural',
      rateStr: '+5%',
      pitchStr: '+6Hz',
      onStart: () => setVoiceUIState('speaking', '兔宝正在语音回答中 (点击麦克风可打断)...'),
      onEnd: () => setVoiceUIState('idle', '点击麦克风随时继续说话')
    });
    return;
  }

  if (!('speechSynthesis' in window)) {
    setVoiceUIState('idle', '点击麦克风随时继续对话');
    return;
  }

  window.speechSynthesis.cancel();

  const utter = new SpeechSynthesisUtterance(cleanText);
  utter.lang = 'zh-CN';
  
  // 2. 应用萌兔卡通升调参数 (Pitch 1.6 彻底摆脱成人播音腔，变成可爱动物卡通萌音)
  utter.pitch = currentBunnyPitch;
  utter.rate = currentBunnyRate;

  // 3. 匹配最灵动的声音
  const bestVoice = getCuteBunnyVoice();
  if (bestVoice) {
    utter.voice = bestVoice;
  }

  utter.onstart = () => {
    setVoiceUIState('speaking', '兔宝正在语音回答中 (点击麦克风可打断)...');
  };

  utter.onend = () => {
    setVoiceUIState('idle', '点击麦克风随时继续说话');
  };

  utter.onerror = () => {
    setVoiceUIState('idle', '点击麦克风随时继续说话');
  };

  window.speechSynthesis.speak(utter);
}

// 更新语音交互界面状态
