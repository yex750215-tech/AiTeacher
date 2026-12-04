'use strict';

const fs = require('fs');
const path = require('path');
const { PROJECT_ROOT, FRONTEND_ROOT, MIME_TYPES } = require('../配置/服务配置');

const LEGACY_REDIRECTS = [
  { prefix: '/AI老师/后台/', target: '/管理后台/AI管理/' },
  { prefix: '/宠物/管理后台/', target: '/管理后台/宠物管理/' },
  { prefix: '/首页/', target: '/前端/首页/' },
  { prefix: '/AI老师/', target: '/前端/AI老师/' },
  { prefix: '/宠物/', target: '/前端/宠物/' },
  { prefix: '/个人中心/', target: '/前端/个人中心/' },
  { prefix: '/科目/', target: '/前端/科目/' },
  { prefix: '/计算器/', target: '/前端/计算器/' },
  { prefix: '/查词/', target: '/前端/查词/' },
  { prefix: '/拍照翻译/', target: '/前端/拍照翻译/' },
  { prefix: '/单词本/', target: '/前端/单词本/' },
  { prefix: '/公共/', target: '/前端/公共/' }
];

function isSafePath(baseDir, targetPath) {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  return resolvedTarget === resolvedBase || resolvedTarget.startsWith(resolvedBase + path.sep);
}

function serveStaticFile(req, res) {
  const rawUrl = req.url || '/';
  const [rawPathname, rawQuery] = rawUrl.split('?');
  let reqPath = '/';
  try {
    reqPath = decodeURIComponent(rawPathname || '/');
  } catch (e) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('非法请求路径');
    return;
  }

  // 根路径默认进入前端首页
  if (reqPath === '/' || reqPath === '') {
    res.writeHead(302, { Location: encodeURI('/前端/首页/index.html') });
    res.end();
    return;
  }

  // 兼容旧版未分层路径的平滑重定向
  for (const rule of LEGACY_REDIRECTS) {
    if (reqPath.startsWith(rule.prefix)) {
      const nextUrl = rule.target + reqPath.slice(rule.prefix.length) + (rawQuery ? '?' + rawQuery : '');
      res.writeHead(302, { Location: encodeURI(nextUrl) });
      res.end();
      return;
    }
  }

  // 禁止通过静态服务直接访问后端代码、模型、依赖及隐藏目录
  const cleanRel = reqPath.replace(/^\/+/, '');
  const firstSeg = cleanRel.split('/')[0];
  if (firstSeg === '后端' || firstSeg.startsWith('.') || cleanRel.includes('node_modules')) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('禁止访问受保护目录');
    return;
  }

  let filePath = path.resolve(PROJECT_ROOT, cleanRel);
  if (!isSafePath(PROJECT_ROOT, filePath)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('禁止越权路径访问');
    return;
  }

  // 若请求目录则自动定位 index.html
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  // 兼容宠物模块相对路径回退
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    const petCandidate = path.resolve(FRONTEND_ROOT, '宠物', cleanRel);
    if (isSafePath(FRONTEND_ROOT, petCandidate) && fs.existsSync(petCandidate) && fs.statSync(petCandidate).isFile()) {
      filePath = petCandidate;
    }
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Pragma': 'no-cache'
    });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('文件不存在: ' + reqPath);
  }
}

module.exports = {
  serveStaticFile
};
