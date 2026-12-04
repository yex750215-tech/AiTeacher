'use strict';

const fs = require('fs');
const http = require('http');

const { PORT, AGY_PATH } = require('./配置/服务配置');
const { log, applyCors } = require('./中间件/跨域与响应工具');
const { serveStaticFile } = require('./中间件/静态资源服务');
const { createApiRouter } = require('./路由/接口路由');
const { DeepSeekHarnessAcpClient } = require('./服务/深度引擎客户端');
const asrSenseVoice = require('./服务/离线语音识别服务');
const localOcr = require('./服务/本地OCR服务');
const localDict = require('./服务/本地词库服务');

if (!fs.existsSync(AGY_PATH)) {
  log(`警告: 未在默认路径找到 agy.exe: ${AGY_PATH}`);
} else {
  log(`已找到本地 威学AI老师 核心: ${AGY_PATH}`);
}

const acpClient = new DeepSeekHarnessAcpClient({
  agyPath: AGY_PATH,
  log
});

const dispatchApi = createApiRouter({ acpClient });

const server = http.createServer((req, res) => {
  if (applyCors(req, res)) return;
  if (dispatchApi(req, res)) return;
  serveStaticFile(req, res);
});

server.listen(PORT, () => {
  log('=======================================================');
  log('🌟 威学AI老师 伴学语音与教学后端服务已就绪！');
  log(`📡 前端首页: http://localhost:${PORT}/前端/首页/index.html`);
  log(`📝 作业批改: http://localhost:${PORT}/前端/AI老师/作业批改/index.html`);
  log(`🛠️ 管理后台: http://localhost:${PORT}/管理后台/index.html`);
  log(`🧠 流式对话: http://localhost:${PORT}/api/chat/stream`);
  log(`🔊 Neural TTS: http://localhost:${PORT}/api/tts`);
  log('=======================================================');

  asrSenseVoice.getRecognizer(log);
  localOcr.ensureWorker(log);
  localDict.ensureLoaded(log);
  acpClient.ensureReady().catch((err) => {
    log('预热 威学AI老师 ACP 失败（将在首次请求时自动重连）:', err.message);
  });
});

function cleanupBridge() {
  acpClient._cleanupProcess();
  localOcr.dispose();
  if (typeof dispatchApi.flushCaches === 'function') {
    dispatchApi.flushCaches();
  }
}

process.on('SIGINT', () => { cleanupBridge(); process.exit(0); });
process.on('SIGTERM', () => { cleanupBridge(); process.exit(0); });
process.on('exit', cleanupBridge);
