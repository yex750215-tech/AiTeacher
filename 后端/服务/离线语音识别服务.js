'use strict';

const fs = require('fs');
const path = require('path');

let sherpa = null;
try {
  sherpa = require('sherpa-onnx-node');
} catch (e) {}

const MODEL_DIR = path.resolve(__dirname, '..', '语音识别模型', 'sense-voice');
const MODEL_PATH = path.join(MODEL_DIR, 'model.int8.onnx');
const TOKENS_PATH = path.join(MODEL_DIR, 'tokens.txt');

let cachedRecognizer = null;
let loadError = '';

function isModelAvailable() {
  return Boolean(sherpa && fs.existsSync(MODEL_PATH) && fs.existsSync(TOKENS_PATH));
}

function getRecognizer(log) {
  if (cachedRecognizer) return cachedRecognizer;
  if (!isModelAvailable()) {
    loadError = 'SenseVoice model files or sherpa-onnx-node missing';
    return null;
  }
  try {
    const t0 = Date.now();
    cachedRecognizer = new sherpa.OfflineRecognizer({
      featConfig: { sampleRate: 16000, featureDim: 80 },
      modelConfig: {
        senseVoice: {
          model: MODEL_PATH,
          language: 'auto',
          useInverseTextNormalization: 1
        },
        tokens: TOKENS_PATH,
        numThreads: 2,
        debug: 0
      }
    });
    if (typeof log === 'function') {
      log(`本地高精度语音识别引擎 SenseVoice-ONNX 已就绪 (${Date.now() - t0}ms)`);
    }
    return cachedRecognizer;
  } catch (err) {
    loadError = err && err.message ? err.message : String(err);
    if (typeof log === 'function') {
      log('SenseVoice-ONNX 加载失败，将回退 Windows SAPI:', loadError);
    }
    return null;
  }
}

/**
 * 解析标准 PCM / IEEE Float WAV 缓冲区为单声道 [-1, 1] Float32Array
 */
function parseWavBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 44) return null;
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    return null;
  }

  let audioFormat = 1;
  let numChannels = 1;
  let sampleRate = 16000;
  let bitsPerSample = 16;
  let dataStart = -1;
  let dataSize = 0;

  let offset = 12;
  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString('ascii', offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    const bodyStart = offset + 8;

    if (chunkId === 'fmt ' && bodyStart + 16 <= buf.length) {
      audioFormat = buf.readUInt16LE(bodyStart);
      numChannels = Math.max(1, buf.readUInt16LE(bodyStart + 2));
      sampleRate = Math.max(8000, buf.readUInt32LE(bodyStart + 4));
      bitsPerSample = buf.readUInt16LE(bodyStart + 14);
    } else if (chunkId === 'data') {
      dataStart = bodyStart;
      dataSize = Math.min(chunkSize, buf.length - bodyStart);
      break;
    }

    const paddedSize = chunkSize + (chunkSize % 2);
    offset = bodyStart + paddedSize;
  }

  if (dataStart < 0 || dataSize <= 0) return null;
  const bytesPerSample = Math.max(1, Math.floor(bitsPerSample / 8));
  const frameSize = bytesPerSample * numChannels;
  const totalFrames = Math.floor(dataSize / frameSize);
  if (totalFrames <= 0) return null;

  const samples = new Float32Array(totalFrames);
  for (let i = 0; i < totalFrames; i++) {
    let mono = 0;
    for (let ch = 0; ch < numChannels; ch++) {
      const pos = dataStart + i * frameSize + ch * bytesPerSample;
      if (audioFormat === 3 && bitsPerSample === 32) {
        mono += buf.readFloatLE(pos);
      } else if (bitsPerSample === 16) {
        mono += buf.readInt16LE(pos) / 32768;
      } else if (bitsPerSample === 8) {
        mono += (buf.readUInt8(pos) - 128) / 128;
      } else if (bitsPerSample === 32) {
        mono += buf.readInt32LE(pos) / 2147483648;
      }
    }
    samples[i] = mono / numChannels;
  }

  return { sampleRate, samples };
}

function conditionAudioForAsr(samples, sampleRate) {
  let raw = samples;
  if (sampleRate !== 16000 && sherpa && sherpa.LinearResampler) {
    const resampler = new sherpa.LinearResampler(sampleRate, 16000);
    raw = resampler.resample(raw, true);
  }

  const n = raw.length;
  if (!n) return { samples: raw, peak: 0, rms: 0, durationSec: 0 };

  // 1. 去除直流偏置并统计能量
  let mean = 0;
  for (let i = 0; i < n; i++) mean += raw[i];
  mean /= n;

  let peak = 0;
  let sumSq = 0;
  const centered = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = raw[i] - mean;
    centered[i] = v;
    const a = Math.abs(v);
    if (a > peak) peak = a;
    sumSq += v * v;
  }
  const rms = Math.sqrt(sumSq / n);
  const durationSec = n / 16000;

  // 2. 若纯静音或极微底噪，直接跳过防止模型幻听
  if (peak < 0.0025 || rms < 0.0005) {
    return { samples: new Float32Array(0), peak, rms, durationSec };
  }

  // 3. 对偏轻的人声进行安全自动增益放大，同时对过强瞬间做柔和限幅
  let gain = 1;
  if (peak < 0.45) {
    gain = Math.min(16, 0.72 / Math.max(peak, rms * 3.5));
  } else if (peak > 0.98) {
    gain = 0.92 / peak;
  }

  // 4. 前后各补 160ms 静音缓冲，保护首尾字音
  const pad = Math.floor(16000 * 0.16);
  const out = new Float32Array(n + pad * 2);
  for (let i = 0; i < n; i++) {
    let s = centered[i] * gain;
    if (Math.abs(s) > 0.92) {
      s = Math.tanh(s);
    }
    out[pad + i] = s;
  }

  return { samples: out, peak, rms, durationSec };
}

function decodeSingleChunk(recognizer, chunkSamples) {
  const stream = recognizer.createStream();
  stream.acceptWaveform({ sampleRate: 16000, samples: chunkSamples });
  recognizer.decode(stream);
  const result = recognizer.getResult(stream);
  const rawText = result && result.text ? String(result.text) : '';
  return {
    text: rawText.replace(/<\|[^|>]+\|>/g, '').trim(),
    lang: result && result.lang ? result.lang : ''
  };
}

function splitLongAudioForAsr(samples, sampleRate = 16000) {
  const maxChunkSamples = sampleRate * 26;
  if (samples.length <= maxChunkSamples) return [samples];

  const minChunkSamples = sampleRate * 16;
  const targetChunkSamples = sampleRate * 24;
  const winSize = Math.floor(sampleRate * 0.12); // 120ms 滑动窗寻找低能量停顿切点
  const stepSize = Math.floor(sampleRate * 0.04);
  const chunks = [];
  let start = 0;

  while (start < samples.length) {
    if (samples.length - start <= maxChunkSamples) {
      chunks.push(samples.subarray(start));
      break;
    }
    const searchFrom = start + minChunkSamples;
    const searchTo = Math.min(samples.length - winSize, start + maxChunkSamples);
    let bestCut = Math.min(samples.length, start + targetChunkSamples);
    let bestEnergy = Infinity;

    for (let pos = searchFrom; pos <= searchTo; pos += stepSize) {
      let sumSq = 0;
      for (let j = 0; j < winSize; j += 4) {
        const s = samples[pos + j];
        sumSq += s * s;
      }
      if (sumSq < bestEnergy) {
        bestEnergy = sumSq;
        bestCut = pos + Math.floor(winSize / 2);
      }
    }
    chunks.push(samples.subarray(start, bestCut));
    start = bestCut;
  }
  return chunks;
}

function joinRecognizedTexts(parts) {
  let out = '';
  for (const part of parts) {
    const clean = String(part || '').trim();
    if (!clean) continue;
    if (!out) {
      out = clean;
    } else {
      const needsSpace = /[A-Za-z0-9,.?!'"-]$/.test(out) && /^[A-Za-z0-9]/.test(clean);
      out += (needsSpace ? ' ' : '') + clean;
    }
  }
  return out;
}

function recognizeWavBuffer(wavBuffer, log) {
  const recognizer = getRecognizer(log);
  if (!recognizer) return null;

  const parsed = parseWavBuffer(wavBuffer);
  if (!parsed) return null;

  const conditioned = conditionAudioForAsr(parsed.samples, parsed.sampleRate);
  if (!conditioned.samples.length || conditioned.durationSec < 0.18) {
    return {
      text: '',
      peak: conditioned.peak,
      rms: conditioned.rms,
      durationSec: conditioned.durationSec,
      elapsedMs: 0,
      engine: 'SenseVoice-ONNX (silence)'
    };
  }

  const t0 = Date.now();
  const chunks = splitLongAudioForAsr(conditioned.samples, 16000);
  const texts = [];
  let detectedLang = '';
  for (const chunk of chunks) {
    if (chunk.length < 1600) continue;
    const decoded = decodeSingleChunk(recognizer, chunk);
    if (decoded.text) texts.push(decoded.text);
    if (!detectedLang && decoded.lang) detectedLang = decoded.lang;
  }
  const cleanText = joinRecognizedTexts(texts);

  return {
    text: cleanText,
    lang: detectedLang,
    peak: Number(conditioned.peak.toFixed(4)),
    rms: Number(conditioned.rms.toFixed(4)),
    durationSec: Number(conditioned.durationSec.toFixed(2)),
    elapsedMs: Date.now() - t0,
    engine: chunks.length > 1 ? `SenseVoice-ONNX (zh/en · ${chunks.length}段拼接)` : 'SenseVoice-ONNX (zh/en)'
  };
}

module.exports = {
  isModelAvailable,
  getRecognizer,
  recognizeWavBuffer,
  conditionAudioForAsr,
  getLoadError: () => loadError
};
