/**
 * 16kHz WAV 音频编码与本地语音识别接口 (前端/公共/脚本/AI语音编解码.js)
 */
(function (global) {
  'use strict';
  const getBaseUrl = () => (global.AiBridge && global.AiBridge.getBaseUrl ? global.AiBridge.getBaseUrl() : 'http://127.0.0.1:8766');

  function encodeWav16k(chunks, inputRate) {
    let totalLen = 0;
    for (const c of chunks) totalLen += c.length;
    const merged = new Float32Array(totalLen);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.length;
    }

    // 1. 去直流偏置 + 计算峰值能量
    let mean = 0;
    for (let i = 0; i < merged.length; i++) mean += merged[i];
    if (merged.length > 0) mean /= merged.length;

    let peak = 0;
    for (let i = 0; i < merged.length; i++) {
      const v = merged[i] - mean;
      merged[i] = v;
      const a = Math.abs(v);
      if (a > peak) peak = a;
    }

    const targetRate = 16000;
    const ratio = (inputRate || 48000) / targetRate;
    const resampledLen = Math.max(1, Math.floor(merged.length / ratio));

    // 2. 抗混叠重采样（降采样采用区间均值滤波，避免 48k->16k 高频混叠失真）
    const resampled = new Float32Array(resampledLen);
    for (let i = 0; i < resampledLen; i++) {
      if (ratio >= 1.01) {
        const start = Math.floor(i * ratio);
        const end = Math.min(merged.length, Math.max(start + 1, Math.floor((i + 1) * ratio)));
        let sum = 0;
        for (let j = start; j < end; j++) sum += merged[j];
        resampled[i] = sum / (end - start);
      } else {
        const posIdx = i * ratio;
        const idx0 = Math.min(merged.length - 1, Math.floor(posIdx));
        const idx1 = Math.min(merged.length - 1, idx0 + 1);
        const frac = posIdx - idx0;
        resampled[i] = merged[idx0] * (1 - frac) + merged[idx1] * frac;
      }
    }

    // 3. 安全自动增益归一化（拯救笔记本远场小音量麦克风，防止死静音放大底噪）
    let gain = 1;
    if (peak > 0.0025 && peak < 0.55) {
      gain = Math.min(18, 0.76 / peak);
    }

    // 4. 前后各补 120ms 静音缓冲保护首尾字音
    const padSamples = Math.floor(targetRate * 0.12);
    const outLen = resampledLen + padSamples * 2;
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

    let pos = 44 + padSamples * 2;
    for (let i = 0; i < resampledLen; i++) {
      let s = resampled[i] * gain;
      if (Math.abs(s) > 0.92) {
        s = Math.tanh(s);
      }
      s = Math.max(-1, Math.min(1, s));
      view.setInt16(pos, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      pos += 2;
    }
    return new Blob([buffer], { type: 'audio/wav' });
  }

  async function recognizeWavBlob(wavBlob) {
    try {
      const resp = await fetch(getBaseUrl() + '/api/recognize', {
        method: 'POST',
        headers: { 'Content-Type': 'audio/wav' },
        body: wavBlob
      });
      if (!resp.ok) return '';
      const data = await resp.json();
      return (data && data.text ? String(data.text) : '').trim();
    } catch (e) {
      return '';
    }
  }


  global.AiBridge = Object.assign(global.AiBridge || {}, {
    encodeWav16k,
    recognizeWavBlob
  });
})(window);
