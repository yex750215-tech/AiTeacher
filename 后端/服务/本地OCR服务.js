'use strict';

/**
 * 威学100 本地高精度 Windows WinRT 图片 OCR 引擎 (后端/服务/本地OCR服务.js)
 * 维持常驻 PowerShell WinRT OCR 进程，在内存流中识别图片文字与精确像素边界框，
 * 与多模态 AI 并行执行，几乎不增加额外接口耗时。
 */

const cp = require('child_process');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const SCRIPT_PATH = path.resolve(__dirname, '..', '脚本', '本地图片OCR.ps1');

let proc = null;
let rl = null;
let ready = false;
let readyPromise = null;
let reqSeq = 1;
let pendingMap = new Map();
let queue = Promise.resolve();
let logger = console.log;

function cleanupWorker(reason) {
  if (rl) {
    try { rl.close(); } catch (e) {}
    rl = null;
  }
  if (proc) {
    try { proc.kill(); } catch (e) {}
    proc = null;
  }
  ready = false;
  readyPromise = null;
  for (const [, p] of pendingMap.entries()) {
    clearTimeout(p.timer);
    p.resolve({ ok: false, error: reason || 'OCR worker stopped', lines: [] });
  }
  pendingMap.clear();
}

function ensureWorker(customLog) {
  if (typeof customLog === 'function') logger = customLog;
  if (process.platform !== 'win32' || !fs.existsSync(SCRIPT_PATH)) {
    return Promise.resolve(false);
  }
  if (proc && !proc.killed && ready) {
    return Promise.resolve(true);
  }
  if (readyPromise) {
    return readyPromise;
  }

  readyPromise = new Promise((resolve) => {
    cleanupWorker('restarting');
    try {
      const child = cp.spawn('powershell.exe', [
        '-NoProfile',
        '-ExecutionPolicy', 'Bypass',
        '-File', SCRIPT_PATH
      ], {
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true
      });
      proc = child;

      let settled = false;
      const bootTimer = setTimeout(() => {
        if (!settled) {
          settled = true;
          readyPromise = null;
          cleanupWorker('OCR worker boot timeout');
          resolve(false);
        }
      }, 10000);

      const lineReader = readline.createInterface({ input: child.stdout });
      rl = lineReader;

      lineReader.on('line', (line) => {
        const trimmed = String(line || '').trim();
        if (!trimmed) return;
        let msg;
        try {
          msg = JSON.parse(trimmed);
        } catch (e) {
          return;
        }
        if (msg && msg.ready && !settled) {
          settled = true;
          ready = true;
          readyPromise = null;
          clearTimeout(bootTimer);
          logger('本地 Windows WinRT OCR 引擎已就绪');
          resolve(true);
          return;
        }
        if (msg && msg.id && pendingMap.has(String(msg.id))) {
          const entry = pendingMap.get(String(msg.id));
          pendingMap.delete(String(msg.id));
          clearTimeout(entry.timer);
          entry.resolve(msg);
        }
      });

      child.stderr.on('data', (chunk) => {
        const txt = chunk.toString('utf8').trim();
        if (txt) logger('[OCR stderr]', txt.slice(0, 200));
      });

      child.on('exit', (code) => {
        if (!settled) {
          settled = true;
          readyPromise = null;
          clearTimeout(bootTimer);
          resolve(false);
        }
        cleanupWorker(`OCR worker exited (${code})`);
      });

      child.on('error', (err) => {
        if (!settled) {
          settled = true;
          readyPromise = null;
          clearTimeout(bootTimer);
          resolve(false);
        }
        cleanupWorker(err.message);
      });
    } catch (err) {
      readyPromise = null;
      resolve(false);
    }
  });

  return readyPromise;
}

function extractBase64FromDataUrl(dataUrl) {
  const s = String(dataUrl || '').trim();
  if (!s) return '';
  const m = s.match(/^data:image\/[a-zA-Z0-9.+-]+;base64,([A-Za-z0-9+/=]+)$/);
  return m ? m[1] : '';
}

function recognizeDataUrl(dataUrl, timeoutMs = 8000, customLog) {
  const b64 = extractBase64FromDataUrl(dataUrl);
  if (!b64) {
    return Promise.resolve({ ok: false, error: 'Invalid image dataUrl', lines: [] });
  }

  const run = async () => {
    const ok = await ensureWorker(customLog);
    if (!ok || !proc || !proc.stdin || !proc.stdin.writable) {
      return { ok: false, error: 'OCR worker unavailable', lines: [] };
    }
    const id = String(reqSeq++);
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        pendingMap.delete(id);
        resolve({ ok: false, error: 'OCR recognition timeout', lines: [] });
      }, timeoutMs);

      pendingMap.set(id, { resolve, timer });
      try {
        proc.stdin.write(JSON.stringify({ id, base64: b64 }) + '\n');
      } catch (e) {
        clearTimeout(timer);
        pendingMap.delete(id);
        resolve({ ok: false, error: e.message, lines: [] });
      }
    });
  };

  const next = queue.then(run, run);
  queue = next.catch(() => {});
  return next;
}

function dispose() {
  cleanupWorker('disposed');
}

module.exports = {
  ensureWorker,
  recognizeDataUrl,
  dispose
};
