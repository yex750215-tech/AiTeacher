/**
 * 宠物 - 萌兔纯语音对话弹窗 (宠物/弹窗/语音对话弹窗.js)
 */
(function (global) {
  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
    <!-- 11. 学伴萌兔 纯语音对话系统 (直连本地 DeepSeek Harness，极简纯语音交互：小主人语音说话，萌兔语音回答) -->
    <div id="voice-chat-modal" class="fixed inset-0 z-50 bg-black/75 backdrop-blur-lg flex items-center justify-center transition-all opacity-0 pointer-events-none duration-300" onclick="if(event.target === this) closeVoiceChatModal()">
      <div id="voice-chat-card" class="w-[960px] h-[780px] bg-gradient-to-b from-[#1e1b4b] via-[#2e1065] to-[#1e1b4b] rounded-[44px] shadow-[0_30px_90px_rgba(0,0,0,0.85)] overflow-hidden border-2 border-purple-400/60 flex flex-col justify-between p-8 relative select-none transform scale-95 transition-transform duration-300" onclick="event.stopPropagation()">
        
        <!-- 背景光晕氛围 -->
        <div class="absolute -top-24 -left-24 w-96 h-96 bg-purple-600/30 rounded-full blur-3xl pointer-events-none"></div>
        <div class="absolute -bottom-24 -right-24 w-96 h-96 bg-pink-600/30 rounded-full blur-3xl pointer-events-none"></div>

        <!-- 顶栏：本地 DeepSeek Harness 状态 + 音色选择 + 关闭按钮 -->
        <div class="flex items-center justify-between relative z-10 flex-shrink-0">
          <div class="flex items-center gap-3">
            <div class="px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[13px] font-black flex items-center gap-2 shadow-sm">
              <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span id="bridge-status-text">威学AI老师 真实 AI 引擎已直连</span>
            </div>
            <span class="text-white/40 text-[13px]">·</span>
            <span class="text-purple-200/80 text-[13px] font-bold">纯语音伴学对聊模式</span>
          </div>

          <div class="flex items-center gap-2">
            <!-- 萌兔音色切换 (让声音更有兔子萌感) -->
            <div class="flex items-center bg-white/10 p-1 rounded-full border border-white/15 text-[12px] font-bold">
              <button id="btn-tone-chibi" onclick="setBunnyVoiceTone('chibi')" class="px-3 py-1 rounded-full bg-gradient-to-r from-pink-500 to-purple-500 text-white font-black shadow-xs transition-all cursor-pointer">🐰 高萌兔宝音</button>
              <button id="btn-tone-sweet" onclick="setBunnyVoiceTone('sweet')" class="px-3 py-1 rounded-full text-purple-200 hover:text-white transition-all cursor-pointer">🥕 活泼甜美</button>
              <button id="btn-tone-warm" onclick="setBunnyVoiceTone('warm')" class="px-3 py-1 rounded-full text-purple-200 hover:text-white transition-all cursor-pointer">🌸 治愈暖萌</button>
            </div>

            <button onclick="closeVoiceChatModal()" class="w-[42px] h-[42px] rounded-full bg-white/15 hover:bg-white/25 active:scale-95 text-white flex items-center justify-center text-[20px] transition-all cursor-pointer shadow-sm ml-2" title="退出语音对话">
              ✕
            </button>
          </div>
        </div>

        <!-- 中部主体：萌兔立体形象 + 动态声波环 + 极简实时字幕卡片 -->
        <div class="flex flex-col items-center justify-center flex-1 my-2 relative z-10 gap-5">
          
          <!-- 萌兔声波交互区 -->
          <div class="relative flex items-center justify-center">
            
            <!-- 动态声波光环 (根据状态变化) -->
            <div id="voice-wave-ring-1" class="absolute w-[240px] h-[240px] rounded-full border-2 border-purple-400/40 animate-ping pointer-events-none" style="animation-duration: 2.4s;"></div>
            <div id="voice-wave-ring-2" class="absolute w-[210px] h-[210px] rounded-full bg-purple-500/20 blur-xl pointer-events-none transition-all duration-300"></div>

            <!-- 居中萌兔形象 (带说话时的可爱浮动动画，随成长阶段自动同步) -->
            <div id="voice-bunny-avatar" class="relative w-[180px] h-[180px] rounded-full p-2 bg-gradient-to-tr from-amber-300 via-pink-400 to-purple-400 shadow-[0_0_40px_rgba(168,85,247,0.5)] flex items-center justify-center overflow-hidden transition-transform duration-300">
              <img id="voice-bunny-avatar-img" src="资源/萌兔/萌兔_幼兔期.png" alt="兔宝" class="w-full h-full object-contain filter drop-shadow">
            </div>

            <!-- 状态小徽标 -->
            <div id="voice-status-pill" class="absolute -bottom-3 px-4 py-1 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-[12px] font-black border border-purple-300/40 shadow-lg flex items-center gap-1.5 whitespace-nowrap">
              <span id="voice-status-icon">👂</span>
              <span id="voice-status-label">正在听你说...</span>
            </div>
          </div>

          <!-- 极简语音对话字幕展示卡 (大字体、清爽易读) -->
          <div class="w-full max-w-[760px] flex flex-col gap-3 min-h-[140px] justify-center">
            
            <!-- 用户说的话展示 -->
            <div id="voice-user-box" class="p-3.5 px-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-white/95 flex items-start gap-3 shadow-sm transition-all">
              <span class="text-[14px] font-black text-amber-300 flex-shrink-0 mt-0.5">👦 小主人：</span>
              <span id="voice-user-text" class="text-[17px] font-bold leading-relaxed text-amber-100/95 tracking-wide">请按下方麦克风说话，或点击快捷语音...</span>
            </div>

            <!-- 萌兔语音回答展示 (大字卡片 + 声波律动) -->
            <div id="voice-rabbit-box" class="p-4 px-6 rounded-3xl bg-gradient-to-r from-purple-900/60 to-indigo-900/60 backdrop-blur-md border border-purple-400/40 text-white flex items-start gap-3.5 shadow-[0_8px_30px_rgba(0,0,0,0.3)] transition-all">
              <div class="flex items-center gap-1 text-purple-300 flex-shrink-0 mt-1">
                <span class="text-[15px] font-black text-purple-200">🐰 兔宝：</span>
                <!-- 音频跳动声波线条 -->
                <div id="voice-equalizer" class="flex items-end gap-1 h-[18px] ml-1">
                  <span class="w-[3px] bg-pink-400 rounded-full animate-bounce h-[60%]" style="animation-duration: 0.6s;"></span>
                  <span class="w-[3px] bg-purple-300 rounded-full animate-bounce h-[100%]" style="animation-duration: 0.8s;"></span>
                  <span class="w-[3px] bg-cyan-300 rounded-full animate-bounce h-[80%]" style="animation-duration: 0.7s;"></span>
                  <span class="w-[3px] bg-amber-300 rounded-full animate-bounce h-[50%]" style="animation-duration: 0.5s;"></span>
                </div>
              </div>
              <p id="voice-rabbit-text" class="text-[18px] font-black text-white leading-relaxed tracking-wide flex-1">
                嗨！我是你的学伴萌兔兔宝🐰！快按住麦克风跟我说话吧，考英语单词、问数学题、听故事我都行！✨
              </p>
            </div>

          </div>

        </div>

        <!-- 底部控制器：超大麦克风交互核心 + 智能输入 + 快捷语音点播 -->
        <div class="flex flex-col items-center gap-3 relative z-10 w-full">
          
          <!-- 大麦克风按钮 -->
          <div class="relative flex items-center justify-center">
            <!-- 录音呼吸环 (随真实说话声音大小实时跳动) -->
            <div id="mic-pulse-ring" class="absolute w-[98px] h-[98px] rounded-full bg-rose-500/30 animate-ping opacity-0 pointer-events-none"></div>

            <button id="btn-voice-mic" onclick="toggleVoiceRecording()" class="w-[84px] h-[84px] rounded-full bg-gradient-to-tr from-violet-600 via-purple-600 to-pink-500 hover:from-violet-500 hover:to-pink-400 active:scale-95 text-white flex flex-col items-center justify-center shadow-[0_10px_35px_rgba(236,72,153,0.45)] border-4 border-white/30 transition-all cursor-pointer group" title="点击开始说话 / 停止说话">
              <span id="mic-icon" class="text-[36px] filter drop-shadow group-hover:scale-110 transition-transform">🎙️</span>
            </button>
          </div>

          <div class="flex flex-col items-center gap-1">
            <span id="mic-hint-text" class="text-[14px] font-black text-purple-200 tracking-wide">
              点击麦克风说话 · 威学AI老师即刻语音回答
            </span>
          </div>

          <!-- 便捷对话栏 (支持语音/文字双重保障，确保 100% 能够与 DeepSeek 真实大模型对话) -->
          <div class="flex items-center gap-2.5 w-full max-w-[680px] bg-white/10 hover:bg-white/15 focus-within:bg-white/20 transition-all backdrop-blur-md rounded-full px-5 py-2 border border-white/25 shadow-inner">
            <span class="text-purple-300 text-[16px] select-none">💬</span>
            <input id="voice-direct-input" type="text" placeholder="跟兔子说点什么（输入后按回车或点发送，真实 AI 即刻语音回答）..." class="flex-1 bg-transparent text-white placeholder-purple-200/50 outline-none text-[15px] font-bold" onkeydown="if(event.key==='Enter') sendDirectVoiceInput()">
            <button onclick="sendDirectVoiceInput()" class="px-5 py-1.5 rounded-full bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 hover:from-pink-400 hover:to-indigo-500 active:scale-95 text-white font-black text-[13px] transition-all cursor-pointer shadow-md flex items-center gap-1.5 flex-shrink-0">
              <span>发送</span>
              <span class="text-[14px]">🚀</span>
            </button>
          </div>

          <!-- 极简快捷语音试听点播 (点击模拟直接说出该句话，全部直连 DeepSeek Harness 真实大模型) -->
          <div class="flex items-center gap-2 overflow-x-auto max-w-full py-0.5">
            <span class="text-[12px] font-black text-purple-300/70 flex-shrink-0">💡 推荐话题:</span>
            <button onclick="triggerSimulatedVoice('考考我今天的初中中考高频英语单词')" class="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-purple-100 text-[13px] font-bold border border-white/15 transition-all cursor-pointer flex-shrink-0">
              🎙️ “考考我中考单词”
            </button>
            <button onclick="triggerSimulatedVoice('给我讲一个关于勇敢小兔子的探险故事')" class="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-purple-100 text-[13px] font-bold border border-white/15 transition-all cursor-pointer flex-shrink-0">
              🎙️ “讲个小兔子故事”
            </button>
            <button onclick="triggerSimulatedVoice('怎么才能学好初中数学几何证明题？')" class="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-purple-100 text-[13px] font-bold border border-white/15 transition-all cursor-pointer flex-shrink-0">
              🎙️ “怎么学好数学几何？”
            </button>
            <button onclick="triggerSimulatedVoice('兔宝，我今天认真完成了题目练习，快来夸夸我！')" class="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-purple-100 text-[13px] font-bold border border-white/15 transition-all cursor-pointer flex-shrink-0">
              🎙️ “夸夸我今天完成了练习”
            </button>
          </div>

        </div>

      </div>
    </div>

    `);
  }
})(window);

function openVoiceChatModal() {
  closeLevelModal();
  closeQuizModal();
  closeGonglueModal();
  closeWordModal();
  closeOralModal();
  closeVoiceChatModal();
  closeDanganModal();
  closeChangjingModal();
  closeHuobanModal();
  closeZhuangbanModal();

  const modal = document.getElementById('voice-chat-modal');
  const card = document.getElementById('voice-chat-card');
  if (modal) {
    modal.classList.remove('opacity-0', 'pointer-events-none');
    modal.classList.add('opacity-100', 'pointer-events-auto');
    if (card) card.classList.remove('scale-95');
  }

  checkDeepSeekBridgeStatus();
  setVoiceUIState('idle', '点击下方麦克风说话，或在对话框输入想说的话...');
  
  // 萌兔开场打招呼语音
  const welcomeText = "嗨！我是你的学伴萌兔兔宝🐰！快按住麦克风跟我说话吧，考英语单词、问数学题、听故事我都行！✨";
  setRabbitVoiceOutput(welcomeText);
  speakRabbitVoice(welcomeText);
}

// 关闭纯语音对话窗口
function closeVoiceChatModal() {
  const modal = document.getElementById('voice-chat-modal');
  const card = document.getElementById('voice-chat-card');
  if (modal) {
    modal.classList.remove('opacity-100', 'pointer-events-auto');
    modal.classList.add('opacity-0', 'pointer-events-none');
    if (card) card.classList.add('scale-95');
  }
  stopVoiceRecording();
  if (voiceSpeechSynth) {
    voiceSpeechSynth.cancel();
  }
  setVoiceUIState('idle', '已就绪');
}

// 麦克风录音控制

function setVoiceUIState(state, hintText) {
  voiceState = state;
  const pill = document.getElementById('voice-status-pill');
  const icon = document.getElementById('voice-status-icon');
  const label = document.getElementById('voice-status-label');
  const hint = document.getElementById('mic-hint-text');
  const micBtn = document.getElementById('btn-voice-mic');
  const micIcon = document.getElementById('mic-icon');
  const pulseRing = document.getElementById('mic-pulse-ring');
  const waveRing1 = document.getElementById('voice-wave-ring-1');
  const waveRing2 = document.getElementById('voice-wave-ring-2');
  const bunnyAvatar = document.getElementById('voice-bunny-avatar');
  const equalizer = document.getElementById('voice-equalizer');

  if (hint && hintText) hint.innerText = hintText;

  if (state === 'listening') {
    if (icon) icon.innerText = '👂';
    if (label) label.innerText = '正在倾听您说话...';
    if (pill) pill.className = 'absolute -bottom-3 px-4 py-1 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 text-white text-[12px] font-black border border-rose-300 shadow-lg flex items-center gap-1.5 whitespace-nowrap animate-pulse';
    if (pulseRing) pulseRing.classList.remove('opacity-0');
    if (micBtn) micBtn.className = 'w-[84px] h-[84px] rounded-full bg-gradient-to-tr from-rose-500 to-red-600 active:scale-95 text-white flex flex-col items-center justify-center shadow-[0_10px_35px_rgba(244,63,94,0.6)] border-4 border-white transition-all cursor-pointer group animate-pulse';
    if (micIcon) micIcon.innerText = '⏹️';
    if (waveRing1) waveRing1.className = 'absolute w-[260px] h-[260px] rounded-full border-2 border-rose-400/60 animate-ping pointer-events-none';
    if (waveRing2) waveRing2.className = 'absolute w-[220px] h-[220px] rounded-full bg-rose-500/30 blur-xl pointer-events-none transition-all duration-300';
    if (equalizer) equalizer.style.opacity = '0.3';
  } else if (state === 'thinking') {
    if (icon) icon.innerText = '✨';
    if (label) label.innerText = '威学AI老师思考中...';
    if (pill) pill.className = 'absolute -bottom-3 px-4 py-1 rounded-full bg-gradient-to-r from-amber-500 to-violet-600 text-white text-[12px] font-black border border-amber-300 shadow-lg flex items-center gap-1.5 whitespace-nowrap animate-bounce';
    if (pulseRing) pulseRing.classList.add('opacity-0');
    if (micBtn) micBtn.className = 'w-[84px] h-[84px] rounded-full bg-gradient-to-tr from-amber-500 to-purple-600 text-white flex flex-col items-center justify-center shadow-[0_10px_35px_rgba(245,158,11,0.4)] border-4 border-white/40 transition-all cursor-pointer group';
    if (micIcon) micIcon.innerText = '✨';
    if (waveRing1) waveRing1.className = 'absolute w-[240px] h-[240px] rounded-full border-2 border-amber-400/40 animate-pulse pointer-events-none';
    if (waveRing2) waveRing2.className = 'absolute w-[210px] h-[210px] rounded-full bg-amber-500/20 blur-xl pointer-events-none transition-all duration-300';
    if (equalizer) equalizer.style.opacity = '0.3';
  } else if (state === 'speaking') {
    if (icon) icon.innerText = '🔊';
    if (label) label.innerText = '兔宝正在语音回答中...';
    if (pill) pill.className = 'absolute -bottom-3 px-4 py-1 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 text-white text-[12px] font-black border border-emerald-300 shadow-lg flex items-center gap-1.5 whitespace-nowrap';
    if (pulseRing) pulseRing.classList.add('opacity-0');
    if (micBtn) micBtn.className = 'w-[84px] h-[84px] rounded-full bg-gradient-to-tr from-cyan-600 to-blue-600 text-white flex flex-col items-center justify-center shadow-[0_10px_35px_rgba(6,182,212,0.45)] border-4 border-white/50 transition-all cursor-pointer group';
    if (micIcon) micIcon.innerText = '🔊';
    if (waveRing1) waveRing1.className = 'absolute w-[250px] h-[250px] rounded-full border-2 border-cyan-400/50 animate-ping pointer-events-none';
    if (waveRing2) waveRing2.className = 'absolute w-[210px] h-[210px] rounded-full bg-cyan-500/25 blur-xl pointer-events-none transition-all duration-300';
    if (bunnyAvatar) {
      bunnyAvatar.style.transform = 'scale(1.05)';
    }
    if (equalizer) equalizer.style.opacity = '1';
  } else {
    // idle
    if (icon) icon.innerText = '🐰';
    if (label) label.innerText = '点击麦克风说话';
    if (pill) pill.className = 'absolute -bottom-3 px-4 py-1 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-[12px] font-black border border-purple-300/40 shadow-lg flex items-center gap-1.5 whitespace-nowrap';
    if (pulseRing) pulseRing.classList.add('opacity-0');
    if (micBtn) micBtn.className = 'w-[84px] h-[84px] rounded-full bg-gradient-to-tr from-violet-600 via-purple-600 to-pink-500 hover:from-violet-500 hover:to-pink-400 active:scale-95 text-white flex flex-col items-center justify-center shadow-[0_10px_35px_rgba(236,72,153,0.45)] border-4 border-white/30 transition-all cursor-pointer group';
    if (micIcon) micIcon.innerText = '🎙️';
    if (waveRing1) waveRing1.className = 'absolute w-[240px] h-[240px] rounded-full border-2 border-purple-400/40 animate-ping pointer-events-none';
    if (waveRing2) waveRing2.className = 'absolute w-[210px] h-[210px] rounded-full bg-purple-500/20 blur-xl pointer-events-none transition-all duration-300';
    if (bunnyAvatar) bunnyAvatar.style.transform = 'scale(1)';
    if (equalizer) equalizer.style.opacity = '0.3';
  }
}


