/**
 * 宠物 - 萌兔语音录音与本地离线识别引擎 (前端/宠物/脚本/语音录音与识别.js)
 */
let voiceRecognition = null;
let voiceState = 'idle'; // 'idle' | 'listening' | 'thinking' | 'speaking'
let voiceSpeechSynth = window.speechSynthesis || null;
let voiceMediaStream = null;
let voiceAudioContext = null;
let voiceAnalyser = null;
let voiceScriptProcessor = null;
let voicePcmChunks = [];
let voiceInputSampleRate = 48000;
let voiceWebSpeechFailed = false;
let voiceHasSpoken = false;
let voiceSilenceTimer = null;
let voiceVolumeInterval = null;

function getBridgeBaseUrl() {
  if (window.location.protocol.startsWith('http') && window.location.port === '8766') {
    return window.location.origin;
  }
  return 'http://127.0.0.1:8766';
}

function encodeWav16k(chunks, inputRate) {
  if (window.AiBridge && typeof window.AiBridge.encodeWav16k === 'function') {
    return window.AiBridge.encodeWav16k(chunks, inputRate);
  }
  let totalLen = 0;
  for (const c of chunks) totalLen += c.length;
  const merged = new Float32Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }
  const targetRate = 16000;
  const ratio = (inputRate || 48000) / targetRate;
  const outLen = Math.max(1, Math.floor(merged.length / ratio));
  const buffer = new ArrayBuffer(44 + outLen * 2);
  const view = new DataView(buffer);
  const writeStr = (pos, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(pos + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + outLen * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, outLen * 2, true);
  let pos = 44;
  for (let i = 0; i < outLen; i++) {
    const s = Math.max(-1, Math.min(1, merged[Math.floor(i * ratio)] || 0));
    view.setInt16(pos, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    pos += 2;
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

async function recognizeAudioViaBridge(wavBlob, fallbackText) {
  setVoiceUIState('thinking', '正在识别您说的话... 🎙️');
  document.getElementById('voice-user-text').innerText = '正在精准识别语音内容...';
  try {
    const resp = await fetch(`${getBridgeBaseUrl()}/api/recognize`, {
      method: 'POST',
      headers: { 'Content-Type': 'audio/wav' },
      body: wavBlob
    });
    if (resp.ok) {
      const data = await resp.json();
      const recognized = (data && data.text ? data.text : '').trim() || (fallbackText || '').trim();
      if (recognized) {
        document.getElementById('voice-user-text').innerText = recognized;
        processUserVoiceInput(recognized);
        return;
      }
    }
  } catch (e) {
    console.warn('Local /api/recognize failed:', e);
  }
  if (fallbackText && fallbackText.trim()) {
    document.getElementById('voice-user-text').innerText = fallbackText.trim();
    processUserVoiceInput(fallbackText.trim());
    return;
  }
  document.getElementById('voice-user-text').innerText = '未听清您说的话，请靠近麦克风再试一次，或直接在下方输入文字';
  setVoiceUIState('idle', '点击麦克风说话，或在下方输入文字');
}

// 检查本地 DeepSeek Harness 桥接服务运行状态
async function checkDeepSeekBridgeStatus() {
  const statusTextEl = document.getElementById('bridge-status-text');
  try {
    const resp = await fetch(`${getBridgeBaseUrl()}/api/health`, { method: 'GET' });
    if (resp.ok) {
      const data = await resp.json();
      if (statusTextEl) {
        statusTextEl.innerText = '威学AI老师已直连';
        statusTextEl.parentElement.className = 'px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[13px] font-black flex items-center gap-2 shadow-sm';
      }
      return true;
    }
  } catch (e) {
    if (statusTextEl) {
      statusTextEl.innerText = '威学AI老师服务连接中...';
    }
  }
  return false;
}

// 打开纯语音对话窗口

function toggleVoiceRecording() {
  if (voiceState === 'speaking') {
    if (voiceSpeechSynth) voiceSpeechSynth.cancel();
    startVoiceRecording();
    return;
  }

  if (voiceState === 'listening') {
    stopVoiceRecording();
  } else {
    startVoiceRecording();
  }
}

// 启动语音拾音 (Web Speech 识别 + 本地 WAV 录音兜底 + 声浪反馈)
async function startVoiceRecording() {
  if (voiceSpeechSynth) {
    voiceSpeechSynth.cancel();
  }

  voicePcmChunks = [];
  voiceWebSpeechFailed = false;
  voiceHasSpoken = false;
  if (voiceSilenceTimer) {
    clearTimeout(voiceSilenceTimer);
    voiceSilenceTimer = null;
  }

  setVoiceUIState('listening', '正在倾听您说话... 🐰👂（说完停顿或再点一次麦克风）');
  document.getElementById('voice-user-text').innerText = '正在倾听中，请对麦克风说话...';

  // 1. 启动 Web Audio 声浪监控 + 本地 PCM 高保真录音（支持 SenseVoice 识别）
  try {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      voiceMediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1
        }
      });
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        voiceAudioContext = new AudioContext();
        if (voiceAudioContext.state === 'suspended') {
          try { await voiceAudioContext.resume(); } catch (e) {}
        }
        voiceInputSampleRate = voiceAudioContext.sampleRate || 48000;
        const source = voiceAudioContext.createMediaStreamSource(voiceMediaStream);
        voiceAnalyser = voiceAudioContext.createAnalyser();
        voiceAnalyser.fftSize = 64;
        source.connect(voiceAnalyser);

        const zeroGain = voiceAudioContext.createGain();
        zeroGain.gain.value = 0;
        voiceScriptProcessor = voiceAudioContext.createScriptProcessor(4096, 1, 1);
        voiceScriptProcessor.onaudioprocess = (e) => {
          if (voiceState === 'listening') {
            voicePcmChunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
          }
        };
        source.connect(voiceScriptProcessor);
        voiceScriptProcessor.connect(zeroGain);
        zeroGain.connect(voiceAudioContext.destination);

        const dataArray = new Uint8Array(voiceAnalyser.frequencyBinCount);
        const micRing = document.getElementById('mic-pulse-ring');
        const wave1 = document.getElementById('voice-wave-ring-1');
        let bunnyNoiseFloor = 10;
        const bunnyStartAt = performance.now();

        if (voiceVolumeInterval) clearInterval(voiceVolumeInterval);
        voiceVolumeInterval = setInterval(() => {
          if (voiceState !== 'listening') {
            clearInterval(voiceVolumeInterval);
            return;
          }
          voiceAnalyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
          const avg = sum / dataArray.length;
          if (avg < bunnyNoiseFloor + 8) {
            bunnyNoiseFloor = bunnyNoiseFloor * 0.92 + avg * 0.08;
          }
          const threshold = Math.max(16, bunnyNoiseFloor * 1.85 + 6);
          if (avg > threshold) {
            voiceHasSpoken = true;
            if (voiceSilenceTimer) {
              clearTimeout(voiceSilenceTimer);
              voiceSilenceTimer = null;
            }
            if (micRing) micRing.style.opacity = '0.9';
            if (wave1) wave1.style.transform = `scale(${1 + avg / 120})`;
          } else {
            if (micRing) micRing.style.opacity = '0.3';
            if (wave1) wave1.style.transform = 'scale(1)';
            if (voiceHasSpoken && (performance.now() - bunnyStartAt) > 900 && !voiceSilenceTimer) {
              voiceSilenceTimer = setTimeout(() => {
                if (voiceState === 'listening') stopVoiceRecording();
              }, 1700);
            }
          }
        }, 60);
      }
    }
  } catch (err) {
    console.warn('Microphone stream access notice:', err);
    showFloatingToast('无法访问麦克风，请检查浏览器权限或使用下方输入框');
  }

  // 2. 启动 Web Speech API（仅用于实时字幕，最终提交优先用本地高精度 SenseVoice 识别整段音频）
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRecognition) {
    try {
      if (!voiceRecognition) {
        voiceRecognition = new SpeechRecognition();
        voiceRecognition.lang = 'zh-CN';
        voiceRecognition.interimResults = true;
        voiceRecognition.continuous = true;

        voiceRecognition.onresult = (event) => {
          let transcript = '';
          for (let i = 0; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript;
          }
          if (transcript) {
            document.getElementById('voice-user-text').innerText = transcript.trim();
          }
        };

        voiceRecognition.onerror = (event) => {
          console.log('Voice recognition notice:', event.error);
          if (event.error === 'not-allowed') {
            showFloatingToast('请在浏览器上方允许使用麦克风权限哦！');
          } else if (event.error === 'network' || event.error === 'service-not-allowed') {
            voiceWebSpeechFailed = true;
          }
        };
      }

      voiceRecognition.start();
    } catch (e) {
      console.warn('Voice start exception:', e);
      voiceWebSpeechFailed = true;
    }
  } else {
    voiceWebSpeechFailed = true;
  }
}

// 停止语音拾音
function stopVoiceRecording(forcedText = '') {
  if (voiceSilenceTimer) {
    clearTimeout(voiceSilenceTimer);
    voiceSilenceTimer = null;
  }
  if (voiceRecognition) {
    try { voiceRecognition.stop(); } catch(e) {}
  }
  if (voiceVolumeInterval) {
    clearInterval(voiceVolumeInterval);
    voiceVolumeInterval = null;
  }
  if (voiceScriptProcessor) {
    try { voiceScriptProcessor.disconnect(); } catch(e) {}
    voiceScriptProcessor = null;
  }
  if (voiceMediaStream) {
    try {
      voiceMediaStream.getTracks().forEach(track => track.stop());
    } catch(e) {}
    voiceMediaStream = null;
  }
  if (voiceAudioContext) {
    try { voiceAudioContext.close(); } catch(e) {}
    voiceAudioContext = null;
  }

  if (voiceState === 'listening') {
    const uiText = document.getElementById('voice-user-text').innerText;
    const validText = forcedText || (
      uiText && !uiText.includes('正在倾听中') && !uiText.includes('请对麦克风说话') && !uiText.includes('请按下方麦克风')
        ? uiText : ''
    );
    if (voicePcmChunks.length > 2) {
      const wavBlob = encodeWav16k(voicePcmChunks, voiceInputSampleRate);
      voicePcmChunks = [];
      recognizeAudioViaBridge(wavBlob, validText);
    } else if (validText) {
      processUserVoiceInput(validText);
    } else {
      setVoiceUIState('idle', '点击麦克风说话 · 威学AI老师即刻语音回答');
    }
  }
}

// 便捷输入栏快速发送 (按回车或点发送)
