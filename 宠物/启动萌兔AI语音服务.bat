@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 萌兔 AI 纯语音对聊本地服务 (威学AI老师)
echo ========================================================
echo   学伴萌兔 · 兔宝 AI 纯语音对聊本地桥接服务
echo   直连本地 威学AI老师 大模型引擎
echo ========================================================
echo.
echo 正在启动本地服务，请保持本窗口开启...
start "" cmd /c "timeout /t 2 /nobreak >nul && start "" http://localhost:8766/index.html"
if exist "C:\Program Files\nodejs\node.exe" (
  "C:\Program Files\nodejs\node.exe" "服务\语音桥接服务.js"
) else (
  node "服务\语音桥接服务.js"
)
echo.
echo 服务已停止，如有报错请查看上方日志。
pause
