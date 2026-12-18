@echo off
chcp 65001 >nul
setlocal
title 摸鱼派对：工位猛兽 - 局域网一键开服 (0.0.0.0:3000)
cd /d "%~dp0"

echo.
echo ========================================================================
echo    [Party Animals LAN] 《摸鱼派对：工位猛兽》 办公室局域网一键开服工具
echo ========================================================================
echo.

where node >nul 2>nul
if errorlevel 1 goto :no_node

if exist "node_modules" goto :deps_ready
echo [1/3] 首次运行，正在安装项目依赖 npm install ...
call npm.cmd install
if errorlevel 1 goto :install_fail
goto :build_step

:deps_ready
echo [1/3] 依赖目录 node_modules 已就绪。

:build_step
echo [2/3] 正在构建生产版前端与 60Hz 权威物理服务端 npm run build ...
call npm.cmd run build
if errorlevel 1 goto :build_fail

echo.
echo [3/3] 正在以生产模式启动局域网派对服务，监听 0.0.0.0:3000 ...
echo       启动后请将下方【同事进房】局域网网址发到微信/钉钉群，同事浏览器秒进！
echo       提示：如需关闭服务器，直接关闭本窗口或按 Ctrl+C 即可。
echo.

set "NODE_ENV=production"
set "PORT=3000"
node "dist\server\server\index.js"
goto :done

:no_node
echo [错误] 未检测到 Node.js，请先安装 Node.js 18+ 后再双击运行！
pause
exit /b 1

:install_fail
echo [错误] 依赖安装失败，请检查网络或 npm 配置！
pause
exit /b 1

:build_fail
echo [错误] 构建失败，请查看上方报错信息！
pause
exit /b 1

:done
echo.
echo 服务已停止。
pause
