'use strict';

const cp = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const { TTS_CACHE_DIR, SAPI_SCRIPT_PATH } = require('../配置/服务配置');
const { log, sendJson } = require('../中间件/跨域与响应工具');
const asrSenseVoice = require('../服务/离线语音识别服务');

let EdgeTTS = null;
try {
  EdgeTTS = require('@andresaya/edge-tts').EdgeTTS;
} catch (e) {}

const DEFAULT_MIN_INTERVAL_MS = 260;
const COOLDOWN_INTERVAL_MS = 900;
const COOLDOWN_WINDOW_MS = 15000;
const MAX_MEMORY_CACHE = 240;
const RETRY_DELAYS_MS = [700, 1500, 2600];

function isRetryableTtsError(err) {
  const msg = String((err && err.message) || err || '').toLowerCase();
  const status = err && (err.status || (err.details && err.details.status));
  if (status === 429 || status === 503 || status === 502) return true;
  return /(429|too\s*many|rate\s*limit|timeout|econnreset|etimedout|epipe|socket|handshake|503|502)/i.test(msg);
}

function randomHex32() {
  return crypto.randomBytes(16).toString('hex').toUpperCase();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createSpeechController(options = {}) {
  const TtsImpl = options.EdgeTTSClass !== undefined ? options.EdgeTTSClass : EdgeTTS;
  const cacheDir = options.cacheDir || TTS_CACHE_DIR;
  const logger = options.log || log;
  const baseMinIntervalMs = options.minIntervalMs !== undefined
    ? Math.max(0, Number(options.minIntervalMs))
    : DEFAULT_MIN_INTERVAL_MS;
  const cooldownIntervalMs = options.cooldownIntervalMs !== undefined
    ? Math.max(baseMinIntervalMs, Number(options.cooldownIntervalMs))
    : COOLDOWN_INTERVAL_MS;
  const retryDelays = Array.isArray(options.retryDelaysMs) ? options.retryDelaysMs : RETRY_DELAYS_MS;

  const localMemCache = new Map();
  const inFlightMap = new Map();
  const highQueue = [];
  const lowQueue = [];
  let queueRunning = false;
  let lastUpstreamEndAt = 0;
  let elevatedIntervalUntil = 0;
  let activeMuid = randomHex32();

  function isTtsAvailable() {
    return Boolean(TtsImpl);
  }

  function rememberInMemory(hash, buf) {
    if (!buf || buf.length <= 400) return;
    if (localMemCache.has(hash)) {
      localMemCache.delete(hash);
    } else if (localMemCache.size >= MAX_MEMORY_CACHE) {
      const oldest = localMemCache.keys().next().value;
      if (oldest) localMemCache.delete(oldest);
    }
    localMemCache.set(hash, buf);
  }

  function drainQueue() {
    if (queueRunning) return;
    queueRunning = true;
    (async () => {
      try {
        while (highQueue.length > 0 || lowQueue.length > 0) {
          const job = highQueue.length > 0 ? highQueue.shift() : lowQueue.shift();
          if (!job) continue;
          const now = Date.now();
          const targetGap = now < elevatedIntervalUntil ? cooldownIntervalMs : baseMinIntervalMs;
          const waitMs = lastUpstreamEndAt > 0 ? Math.max(0, targetGap - (now - lastUpstreamEndAt)) : 0;
          if (waitMs > 0) {
            await sleep(waitMs);
          }
          try {
            const buf = await job.run();
            job.resolve(buf);
          } catch (err) {
            job.reject(err);
          } finally {
            lastUpstreamEndAt = Date.now();
          }
        }
      } finally {
        queueRunning = false;
        if (highQueue.length > 0 || lowQueue.length > 0) {
          drainQueue();
        }
      }
    })();
  }

  function promoteQueuedJob(hash) {
    const entry = inFlightMap.get(hash);
    if (!entry || entry.priority === 'high') return;
    entry.priority = 'high';
    const idx = lowQueue.findIndex((j) => j.hash === hash);
    if (idx >= 0) {
      const [moved] = lowQueue.splice(idx, 1);
      moved.priority = 'high';
      highQueue.push(moved);
    }
  }

  async function synthesizeUpstreamWithRetry(clean, voiceId, rateStr, pitchStr) {
    let lastErr = null;
    const totalAttempts = 1 + retryDelays.length;
    for (let attempt = 0; attempt < totalAttempts; attempt++) {
      if (attempt > 0) {
        const baseDelay = retryDelays[attempt - 1] || 1200;
        const jitter = Math.floor(Math.random() * 240);
        activeMuid = randomHex32();
        await sleep(baseDelay + jitter);
      }
      try {
        const tts = new TtsImpl({
          headers: { Cookie: `MUID=${activeMuid}` },
          timeout: 8500
        });
        await tts.synthesize(clean, voiceId, { rate: rateStr, pitch: pitchStr, timeout: 8500 });
        const buf = tts.toBuffer();
        if (!buf || buf.length <= 400) {
          throw new Error('TTS returned empty audio buffer');
        }
        return buf;
      } catch (err) {
        lastErr = err;
        const msg = String((err && err.message) || err || '');
        if (/429/.test(msg)) {
          elevatedIntervalUntil = Date.now() + COOLDOWN_WINDOW_MS;
        }
        if (attempt >= totalAttempts - 1 || !isRetryableTtsError(err)) {
          break;
        }
      }
    }
    throw lastErr || new Error('TTS synthesis failed');
  }

  function handleRecognize(req, res) {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const audioBuffer = Buffer.concat(chunks);
        if (audioBuffer.length < 800) {
          sendJson(res, 200, { text: '', engine: 'none (buffer too short)' });
          return;
        }

        // 优先尝试本地 SenseVoice-ONNX（内存直接解码，含去直流、重采样、自动增益）
        const svResult = asrSenseVoice.recognizeWavBuffer(audioBuffer, log);
        if (svResult !== null) {
          log(`[SenseVoice] dur=${svResult.durationSec}s peak=${svResult.peak} rms=${svResult.rms} (${svResult.elapsedMs}ms) => "${svResult.text}"`);
          sendJson(res, 200, svResult);
          return;
        }

        // 回退方案：Windows System.Speech zh-CN
        fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
        const tempWav = path.join(TTS_CACHE_DIR, `temp_mic_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.wav`);
        fs.writeFileSync(tempWav, audioBuffer);

        const ps = cp.spawn('powershell', ['-ExecutionPolicy', 'Bypass', '-File', SAPI_SCRIPT_PATH, '-wavPath', tempWav], {
          windowsHide: true,
          stdio: ['pipe', 'pipe', 'pipe']
        });

        let psOut = '';
        ps.stdout.on('data', (d) => { psOut += d.toString('utf8'); });
        ps.on('close', () => {
          try { fs.unlinkSync(tempWav); } catch (e) {}
          const text = psOut.trim();
          log(`本地音频识别结果 (SAPI): "${text}"`);
          sendJson(res, 200, { text, engine: 'Windows SAPI zh-CN' });
        });
      } catch (err) {
        log('音频识别处理失败:', err);
        sendJson(res, 500, { error: err.message });
      }
    });
  }

  async function synthesizeTts(res, text, voice, rate, pitch, priority = 'high') {
    if (!TtsImpl) {
      sendJson(res, 503, { error: 'EdgeTTS module not loaded' });
      return;
    }
    const clean = String(text || '').trim().slice(0, 820);
    if (!clean) {
      sendJson(res, 400, { error: 'Missing text' });
      return;
    }

    const v = voice || 'zh-CN-XiaoxiaoNeural';
    const r = rate || '+2%';
    const p = pitch || '+3Hz';
    const prio = priority === 'low' ? 'low' : 'high';
    const hash = crypto.createHash('sha1').update(`${v}|${r}|${p}|${clean}`).digest('hex').slice(0, 16);

    if (localMemCache.has(hash)) {
      const memBuf = localMemCache.get(hash);
      rememberInMemory(hash, memBuf);
      res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'X-TTS-Cache': 'memory' });
      res.end(memBuf);
      return;
    }

    const diskPath = path.join(cacheDir, `cache_${hash}.mp3`);
    if (fs.existsSync(diskPath) && fs.statSync(diskPath).size > 400) {
      const buf = fs.readFileSync(diskPath);
      rememberInMemory(hash, buf);
      res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'X-TTS-Cache': 'disk' });
      res.end(buf);
      return;
    }

    let inFlight = inFlightMap.get(hash);
    let cacheHeader = 'coalesced';
    if (inFlight) {
      if (prio === 'high') promoteQueuedJob(hash);
    } else {
      cacheHeader = 'live';
      const promise = new Promise((resolve, reject) => {
        const job = {
          hash,
          priority: prio,
          run: () => synthesizeUpstreamWithRetry(clean, v, r, p),
          resolve,
          reject
        };
        if (prio === 'low') {
          lowQueue.push(job);
        } else {
          highQueue.push(job);
        }
        drainQueue();
      }).then((buf) => {
        rememberInMemory(hash, buf);
        try {
          fs.mkdirSync(cacheDir, { recursive: true });
          fs.writeFileSync(diskPath, buf);
        } catch (e) {}
        logger(`Neural TTS 合成成功 [${v}]: "${clean.slice(0, 26)}..." (${buf.length} bytes)`);
        return buf;
      }).finally(() => {
        inFlightMap.delete(hash);
      });
      inFlight = { priority: prio, promise };
      inFlightMap.set(hash, inFlight);
    }

    try {
      const buf = await inFlight.promise;
      if (res.writableEnded) return;
      res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'X-TTS-Cache': cacheHeader });
      res.end(buf);
    } catch (err) {
      logger(`Neural TTS 合成失败 (已自动排队重试): ${err.message || err}`);
      if (!res.writableEnded) {
        sendJson(res, 502, { error: err.message || 'TTS error' });
      }
    }
  }

  function handleTts(req, res) {
    if (req.method === 'GET') {
      const qs = new URLSearchParams((req.url || '').split('?')[1] || '');
      synthesizeTts(res, qs.get('text'), qs.get('voice'), qs.get('rate'), qs.get('pitch'), qs.get('priority'));
      return;
    }
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body || '{}');
        synthesizeTts(res, parsed.text, parsed.voice, parsed.rate, parsed.pitch, parsed.priority);
      } catch (err) {
        sendJson(res, 400, { error: err.message });
      }
    });
  }

  return { isTtsAvailable, handleRecognize, handleTts };
}

module.exports = { createSpeechController };
