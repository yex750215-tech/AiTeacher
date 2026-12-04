@echo off
chcp 65001 >nul
cd /d "%~dp0后端"
title 威学100 平板原型本地服务（麦克风仅需授权一次）
echo ========================================================
echo   正在启动平板原型 AI 伴学本地服务 (http://localhost:8766)
echo   已接入：威学AI老师 + 微软晓晓高保真语音 + 本地麦克风识别
echo   使用 localhost 访问时，浏览器会永久记住麦克风权限，
echo   仅需点击允许一次，刷新与切换页面均不再重复弹窗。
echo ========================================================
echo.

powershell -NoProfile -Command "$conns = Get-NetTCPConnection -LocalPort 8766 -State Listen -ErrorAction SilentlyContinue; if ($conns) { foreach ($c in $conns) { if ($c.OwningProcess -gt 0) { Write-Host ('检测到旧本地服务进程 (PID ' + $c.OwningProcess + ')，正在自动重启以加载最新代码...'); Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue } }; Start-Sleep -Milliseconds 900 }"

start "" /min powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:8766/%%E5%%89%%8D%%E7%%AB%%AF/%%E9%%A6%%96%%E9%%A1%%B5/index.html'"
if exist "C:\Program Files\nodejs\node.exe" (
  "C:\Program Files\nodejs\node.exe" "服务入口.js"
) else (
  node "服务入口.js"
)
echo.
echo 服务已停止，按任意键关闭窗口...
pause >nul
