'use strict';

const fs = require('fs');
const path = require('path');

const DEFAULT_LOOKUP_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function ensureDirSync(dirPath) {
  if (!dirPath) return;
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function isRetryableRenameError(err) {
  const code = err && err.code;
  return code === 'EPERM' || code === 'EBUSY' || code === 'EACCES';
}

function sleepMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 进程内 LRU + 磁盘 JSON 持久化缓存 + 并发重复请求合并器
 */
class PersistentBoundedCache {
  constructor(options = {}) {
    this.filePath = options.filePath ? path.resolve(options.filePath) : '';
    this.maxEntries = Math.max(1, Number(options.maxEntries) || 1000);
    this.defaultTtlMs = options.ttlMs !== undefined
      ? Math.max(0, Number(options.ttlMs))
      : DEFAULT_LOOKUP_TTL_MS;
    this.writeDelayMs = options.writeDelayMs !== undefined
      ? Math.max(0, Number(options.writeDelayMs))
      : 40;
    this.log = typeof options.log === 'function' ? options.log : () => {};
    this.label = options.label || 'dict-cache';

    this.entries = new Map();
    this.inFlight = new Map();
    this.stats = {
      hits: 0,
      misses: 0,
      coalesced: 0,
      writes: 0,
      loadedFromDisk: 0
    };

    this._dirty = false;
    this._mutationSeq = 0;
    this._persistedSeq = 0;
    this._writeTimer = null;
    this._activeWrite = null;
    this._tmpSeq = 0;

    if (this.filePath) {
      this._loadFromDisk();
    }
  }

  get size() {
    return this.entries.size;
  }

  _isExpired(entry, now = Date.now()) {
    return Boolean(entry && entry.expiresAt > 0 && now > entry.expiresAt);
  }

  _loadFromDisk() {
    try {
      if (!fs.existsSync(this.filePath)) return;
      const raw = fs.readFileSync(this.filePath, 'utf8').trim();
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed && parsed.entries)
        ? parsed.entries
        : (Array.isArray(parsed && parsed.items) ? parsed.items : []);
      const now = Date.now();
      let dropped = 0;

      for (const item of list) {
        if (!item || typeof item.key !== 'string' || !item.key || item.value === undefined || item.value === null) {
          dropped += 1;
          continue;
        }
        const expiresAt = Number(item.expiresAt) || 0;
        if (expiresAt > 0 && now > expiresAt) {
          dropped += 1;
          continue;
        }
        const entry = {
          value: item.value,
          createdAt: Number(item.createdAt) || now,
          updatedAt: Number(item.updatedAt) || now,
          expiresAt
        };
        if (this.entries.has(item.key)) this.entries.delete(item.key);
        this.entries.set(item.key, entry);
      }

      while (this.entries.size > this.maxEntries) {
        const oldestKey = this.entries.keys().next().value;
        this.entries.delete(oldestKey);
        dropped += 1;
      }

      this.stats.loadedFromDisk = this.entries.size;
      if (this.entries.size > 0 || dropped > 0) {
        this.log(`[${this.label}] 已从磁盘加载 ${this.entries.size} 条缓存${dropped > 0 ? `（清理过期/超限 ${dropped} 条）` : ''}`);
      }
    } catch (err) {
      this.log(`[${this.label}] 读取磁盘缓存失败，将使用空缓存启动:`, err.message);
    }
  }

  _serializeEntries() {
    const entries = [];
    const now = Date.now();
    for (const [key, entry] of this.entries.entries()) {
      if (this._isExpired(entry, now)) continue;
      entries.push({
        key,
        value: entry.value,
        createdAt: entry.createdAt,
        updatedAt: entry.updatedAt,
        expiresAt: entry.expiresAt
      });
    }
    return JSON.stringify({
      version: 1,
      updatedAt: new Date(now).toISOString(),
      count: entries.length,
      entries
    });
  }

  _nextTmpPath() {
    this._tmpSeq += 1;
    return `${this.filePath}.${process.pid}.${this._tmpSeq}.tmp`;
  }

  async _atomicWriteAsync(content) {
    if (!this.filePath) return;
    const dir = path.dirname(this.filePath);
    ensureDirSync(dir);
    const tmpPath = this._nextTmpPath();
    try {
      await fs.promises.writeFile(tmpPath, content, 'utf8');
      try {
        await fs.promises.rename(tmpPath, this.filePath);
      } catch (err) {
        if (!isRetryableRenameError(err)) throw err;
        await sleepMs(25);
        try {
          await fs.promises.rename(tmpPath, this.filePath);
        } catch (retryErr) {
          if (!isRetryableRenameError(retryErr)) throw retryErr;
          await fs.promises.writeFile(this.filePath, content, 'utf8');
        }
      }
    } finally {
      try {
        if (fs.existsSync(tmpPath)) await fs.promises.unlink(tmpPath);
      } catch (e) {}
    }
  }

  _atomicWriteSync(content) {
    if (!this.filePath) return;
    const dir = path.dirname(this.filePath);
    ensureDirSync(dir);
    const tmpPath = this._nextTmpPath();
    try {
      fs.writeFileSync(tmpPath, content, 'utf8');
      try {
        fs.renameSync(tmpPath, this.filePath);
      } catch (err) {
        if (!isRetryableRenameError(err)) throw err;
        fs.writeFileSync(this.filePath, content, 'utf8');
      }
    } finally {
      try {
        if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      } catch (e) {}
    }
  }

  _scheduleWrite() {
    if (!this.filePath || this._activeWrite || this._writeTimer) return;
    this._writeTimer = setTimeout(() => {
      this._writeTimer = null;
      this._startWriteLoop().catch((err) => {
        this.log(`[${this.label}] 写入磁盘缓存失败:`, err.message);
      });
    }, this.writeDelayMs);
  }

  _startWriteLoop() {
    if (!this.filePath) return Promise.resolve();
    if (this._activeWrite) return this._activeWrite;

    this._activeWrite = (async () => {
      try {
        while (this._dirty) {
          const targetSeq = this._mutationSeq;
          this._dirty = false;
          const snapshot = this._serializeEntries();
          await this._atomicWriteAsync(snapshot);
          this._persistedSeq = Math.max(this._persistedSeq, targetSeq);
          this.stats.writes += 1;
        }
      } catch (err) {
        this.log(`[${this.label}] 持久化缓存写入异常:`, err.message);
      } finally {
        this._activeWrite = null;
      }
    })();

    return this._activeWrite;
  }

  /**
   * 仅检查读取（若已过期则返回 undefined 并触发清理）
   */
  get(key) {
    if (!this.entries.has(key)) return undefined;
    const entry = this.entries.get(key);
    if (this._isExpired(entry)) {
      this.entries.delete(key);
      this._mutationSeq += 1;
      this._dirty = true;
      this._scheduleWrite();
      return undefined;
    }
    // 刷新 LRU 顺序
    this.entries.delete(key);
    this.entries.set(key, entry);
    this.stats.hits += 1;
    return entry.value;
  }

  set(key, value, ttlMsOverride) {
    if (!key || value === undefined || value === null) return;
    const now = Date.now();
    const ttlMs = ttlMsOverride !== undefined ? Math.max(0, Number(ttlMsOverride)) : this.defaultTtlMs;
    const expiresAt = ttlMs > 0 ? now + ttlMs : 0;
    const prev = this.entries.get(key);
    if (prev) this.entries.delete(key);

    this.entries.set(key, {
      value,
      createdAt: prev ? prev.createdAt : now,
      updatedAt: now,
      expiresAt
    });

    while (this.entries.size > this.maxEntries) {
      const oldestKey = this.entries.keys().next().value;
      this.entries.delete(oldestKey);
    }

    this._mutationSeq += 1;
    this._dirty = true;
    this._scheduleWrite();
  }

  /**
   * 查缓存 -> 命中返回；未命中则合并相同 key 的并发在途请求并按需落盘
   */
  async getOrCompute(key, computeFn, options = {}) {
    const cached = this.get(key);
    if (cached !== undefined) {
      return { value: cached, status: 'cache' };
    }

    if (this.inFlight.has(key)) {
      this.stats.coalesced += 1;
      const value = await this.inFlight.get(key);
      return { value, status: 'coalesced' };
    }

    this.stats.misses += 1;
    let sharedPromise;
    sharedPromise = (async () => {
      try {
        const value = await computeFn();
        const shouldCache = typeof options.shouldCache === 'function'
          ? Boolean(options.shouldCache(value))
          : (value !== null && value !== undefined);
        if (shouldCache) {
          const ttlMs = typeof options.getTtlMs === 'function'
            ? options.getTtlMs(value)
            : options.ttlMs;
          this.set(key, value, ttlMs);
        }
        return value;
      } finally {
        if (this.inFlight.get(key) === sharedPromise) {
          this.inFlight.delete(key);
        }
      }
    })();

    this.inFlight.set(key, sharedPromise);
    const value = await sharedPromise;
    return { value, status: 'live' };
  }

  async flush() {
    if (!this.filePath) return;
    while (this._dirty || this._writeTimer || this._activeWrite) {
      if (this._writeTimer) {
        clearTimeout(this._writeTimer);
        this._writeTimer = null;
      }
      if (this._activeWrite) {
        await this._activeWrite;
      } else if (this._dirty) {
        await this._startWriteLoop();
      }
    }
  }

  flushSync() {
    if (this._writeTimer) {
      clearTimeout(this._writeTimer);
      this._writeTimer = null;
    }
    if (!this.filePath || (!this._dirty && this._persistedSeq >= this._mutationSeq)) return;
    try {
      const targetSeq = this._mutationSeq;
      const snapshot = this._serializeEntries();
      this._atomicWriteSync(snapshot);
      this._persistedSeq = Math.max(this._persistedSeq, targetSeq);
      if (!this._activeWrite) {
        this._dirty = false;
      }
      this.stats.writes += 1;
    } catch (err) {
      this.log(`[${this.label}] 同步落盘缓存失败:`, err.message);
    }
  }

  getStats() {
    return {
      ...this.stats,
      size: this.entries.size,
      inFlight: this.inFlight.size,
      dirty: this._dirty,
      filePath: this.filePath
    };
  }
}

module.exports = {
  PersistentBoundedCache,
  DEFAULT_LOOKUP_TTL_MS
};
