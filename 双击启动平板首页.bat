@echo off
chcp 65001 >nul
cd /d "%~dp0宠物"
title 威学100 平板原型本地服务（麦克风仅需授权一次）
echo ========================================================
echo   正在启动平板原型 AI 伴学本地服务 (http://localhost:8766)
echo   已接入：威学AI老师 + 微软晓晓高保真语音 + 本地麦克风识别
echo   使用 localhost 访问时，浏览器会永久记住麦克风权限，
echo   仅需点击允许一次，刷新与切换页面均不再重复弹窗。
echo ========================================================
echo.

powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8766/api/health' -TimeoutSec 1; exit 0 } catch { exit 1 }"
if %errorlevel%==0 (
  echo 本地服务已在运行，正在打开首页...
  start "" "http://localhost:8766/%%E9%%A6%%96%%E9%%A1%%B5/index.html"
  exit /b 0
)

start "" /min powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:8766/%%E9%%A6%%96%%E9%%A1%%B5/index.html'"
if exist "C:\Program Files\nodejs\node.exe" (
  "C:\Program Files\nodejs\node.exe" "服务\语音桥接服务.js"
) else (
  node "服务\语音桥接服务.js"
)
echo.
pause
