'use strict';

const fs = require('fs');
const path = require('path');

const BACKEND_ROOT = path.resolve(__dirname, '..');
const PROJECT_ROOT = path.resolve(BACKEND_ROOT, '..');
const FRONTEND_ROOT = path.join(PROJECT_ROOT, '前端');
const ADMIN_ROOT = path.join(PROJECT_ROOT, '管理后台');
const TTS_CACHE_DIR = path.join(BACKEND_ROOT, '缓存');
const DICT_LOOKUP_CACHE_FILE = path.join(TTS_CACHE_DIR, '查词缓存.json');
const DICT_SUGGEST_CACHE_FILE = path.join(TTS_CACHE_DIR, '查词联想缓存.json');
const DICT_LOCAL_BOOK_DIR = path.join(FRONTEND_ROOT, '查词', '词库', 'dict', 'book');
const SAPI_SCRIPT_PATH = path.join(BACKEND_ROOT, '脚本', '离线语音识别.ps1');

const PORT = Number(process.env.PORT || 8766);
const AGY_PATH = process.env.AGY_PATH || 'C:\\Users\\张俊加\\AppData\\Local\\agy\\bin\\agy.exe';

const PLUGIN_CHECK_PATHS = [
  path.join(PROJECT_ROOT, '.agents', 'plugins', 'ai-teacher-companion', 'plugin.json'),
  path.join(process.env.USERPROFILE || '', '.gemini', 'config', 'plugins', 'ai-teacher-companion', 'plugin.json')
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp'
};

function hasAiTeacherPlugin() {
  return PLUGIN_CHECK_PATHS.some((p) => {
    try { return Boolean(p && fs.existsSync(p)); } catch (e) { return false; }
  });
}

module.exports = {
  BACKEND_ROOT,
  PROJECT_ROOT,
  FRONTEND_ROOT,
  ADMIN_ROOT,
  TTS_CACHE_DIR,
  DICT_LOOKUP_CACHE_FILE,
  DICT_SUGGEST_CACHE_FILE,
  DICT_LOCAL_BOOK_DIR,
  SAPI_SCRIPT_PATH,
  PORT,
  AGY_PATH,
  PLUGIN_CHECK_PATHS,
  MIME_TYPES,
  hasAiTeacherPlugin
};
