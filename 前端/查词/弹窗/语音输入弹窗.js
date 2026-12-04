/**
 * 威学100 查词模块 — 语音输入弹窗组件 (前端/查词/弹窗/语音输入弹窗.js)
 * 复用全端 SenseVoice-ONNX + WebSpeech 录音采集器，支持英语单词与中英文句子实时语音输入。
 */
(function (global) {
  'use strict';

  const vp = document.getElementById('viewport-container');
  if (vp) {
    vp.insertAdjacentHTML('beforeend', `
    <div id="voice-input-modal" class="voice-modal-mask" aria-hidden="true">
      <div class="voice-modal-card">
        <div class="voice-lang-tabs" id="voice-lang-tabs">
          <button type="button" class="voice-lang-tab active" data-voice-lang="en-US">说英语单词/句子</button>
          <button type="button" class="voice-lang-tab" data-voice-lang="zh-CN">说中文翻译</button>
        </div>

        <div class="voice-wave-box" id="voice-wave-box">
          <span class="voice-wave-bar"></span>
          <span class="voice-wave-bar"></span>
          <span class="voice-wave-bar"></span>
          <span class="voice-wave-bar"></span>
          <span class="voice-wave-bar"></span>
          <span class="voice-wave-bar"></span>
          <span class="voice-wave-bar"></span>
          <span class="voice-wave-bar"></span>
          <span class="voice-wave-bar"></span>
        </div>

        <div class="voice-status-text" id="voice-status-text">正在聆听，请说出单词或句子...</div>
        <div class="voice-interim-box" id="voice-interim-box">等待语音输入...</div>

        <div class="voice-modal-actions">
          <button type="button" class="voice-cancel-btn" id="btn-voice-cancel">取消</button>
          <button type="button" class="voice-done-btn" id="btn-voice-done">说完了，立即查询</button>
        </div>
      </div>
    </div>
    `);
  }

  let activeRecorder = null;
  let selectedLang = 'en-US';
  let onCompleteCallback = null;
  let idleWaveTimer = null;

  function $(id) {
    return document.getElementById(id);
  }

  function animateBars(level) {
    const bars = document.querySelectorAll('#voice-wave-box .voice-wave-bar');
    const base = Math.max(0.12, Math.min(1, Number(level) || 0.12));
    bars.forEach((bar, idx) => {
      const centerWeight = 1 - Math.abs(idx - 4) * 0.14;
      const jitter = 0.72 + Math.random() * 0.48;
      const h = Math.round(16 + base * centerWeight * jitter * 68);
      bar.style.height = `${Math.max(16, Math.min(84, h))}px`;
    });
  }

  function stopIdleWave() {
    clearInterval(idleWaveTimer);
    idleWaveTimer = null;
  }

  function startIdleWave() {
    stopIdleWave();
    idleWaveTimer = setInterval(() => animateBars(0.24), 220);
  }

  function closeModal(commit) {
    stopIdleWave();
    if (activeRecorder && activeRecorder.isActive()) {
      const rec = activeRecorder;
      activeRecorder = null;
      rec.stop({ commit: Boolean(commit) });
      if (commit) return; // 等 onResult 回调自动关闭
    }
    const mask = $('voice-input-modal');
    if (mask) {
      mask.classList.remove('open');
      mask.setAttribute('aria-hidden', 'true');
    }
    activeRecorder = null;
  }

  async function startRecording() {
    if (activeRecorder && activeRecorder.isActive()) {
      await activeRecorder.stop({ commit: false });
      activeRecorder = null;
    }

    const statusEl = $('voice-status-text');
    const interimEl = $('voice-interim-box');
    if (statusEl) statusEl.textContent = '正在开启麦克风...';
    if (interimEl) interimEl.textContent = selectedLang === 'en-US' ? '请读出英文单词或句子，例如 banana ...' : '请说出中文词语或句子...';

    if (!global.AiBridge || typeof global.AiBridge.createRecorder !== 'function') {
      if (statusEl) statusEl.textContent = '当前环境不支持录音，请直接输入文字';
      return;
    }

    const rec = global.AiBridge.createRecorder({
      lang: selectedLang,
      silenceMs: 2100,
      maxDurationMs: 16000,
      onStateChange: (st, label) => {
        if (st === 'listening') {
          if (statusEl) statusEl.textContent = selectedLang === 'en-US' ? '正在聆听英语语音...' : '正在聆听中文语音...';
          startIdleWave();
        } else if (st === 'recognizing') {
          stopIdleWave();
          if (statusEl) statusEl.textContent = '正在识别语音...';
        } else if (st === 'error') {
          stopIdleWave();
          if (statusEl) statusEl.textContent = label || '未听清，请重试';
        }
      },
      onVolume: (vol) => {
        stopIdleWave();
        animateBars(vol);
      },
      onInterim: (txt) => {
        if (interimEl && txt) interimEl.textContent = txt;
      },
      onResult: (text) => {
        stopIdleWave();
        const cleaned = String(text || '').trim().replace(/[。！？.!?]+$/, '').trim();
        const mask = $('voice-input-modal');
        if (mask) {
          mask.classList.remove('open');
          mask.setAttribute('aria-hidden', 'true');
        }
        activeRecorder = null;
        if (cleaned && typeof onCompleteCallback === 'function') {
          onCompleteCallback(cleaned);
        }
      },
      onError: (_code, msg) => {
        stopIdleWave();
        if (statusEl) statusEl.textContent = msg || '未识别到清晰语音，请点击重试或手动输入';
        if (global.showToast) global.showToast(msg || '未识别到清晰语音', 2200);
      }
    });

    activeRecorder = rec;
    await rec.start();
  }

  function open(opts = {}) {
    if (global.DictService) global.DictService.stopSpeak();
    selectedLang = opts.lang === 'zh-CN' ? 'zh-CN' : 'en-US';
    onCompleteCallback = typeof opts.onResult === 'function' ? opts.onResult : null;

    document.querySelectorAll('#voice-lang-tabs .voice-lang-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.voiceLang === selectedLang);
    });

    const mask = $('voice-input-modal');
    if (mask) {
      mask.classList.add('open');
      mask.setAttribute('aria-hidden', 'false');
    }
    startRecording();
  }

  function init() {
    document.querySelectorAll('#voice-lang-tabs .voice-lang-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextLang = btn.dataset.voiceLang || 'en-US';
        if (nextLang === selectedLang) return;
        selectedLang = nextLang;
        document.querySelectorAll('#voice-lang-tabs .voice-lang-tab').forEach((b) => {
          b.classList.toggle('active', b.dataset.voiceLang === selectedLang);
        });
        startRecording();
      });
    });

    const btnCancel = $('btn-voice-cancel');
    if (btnCancel) btnCancel.addEventListener('click', () => closeModal(false));

    const btnDone = $('btn-voice-done');
    if (btnDone) {
      btnDone.addEventListener('click', () => {
        if (activeRecorder && activeRecorder.isActive()) {
          activeRecorder.stop({ commit: true });
        } else {
          closeModal(false);
        }
      });
    }

    const mask = $('voice-input-modal');
    if (mask) {
      mask.addEventListener('click', (e) => {
        if (e.target === mask) closeModal(false);
      });
    }
  }

  global.DictVoiceModal = {
    open,
    close: () => closeModal(false),
    init
  };
})(window);
