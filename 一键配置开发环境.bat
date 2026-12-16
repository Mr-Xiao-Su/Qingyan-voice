@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
title 轻言 - 一键配置开发环境
echo [1/5] 检查 Windows x64 与开发工具...
if not "%PROCESSOR_ARCHITECTURE%"=="AMD64" if not defined PROCESSOR_ARCHITEW6432 (echo 本项目目前需要 Windows x64.& exit /b 1)
where py >nul 2>nul || (echo 未找到 Python Launcher。请从 https://www.python.org/downloads/windows/ 安装 Python 3.14 x64，并勾选 Python Launcher。& exit /b 1)
py -3.14 --version >nul 2>nul || (echo 未找到 Python 3.14。请安装 Python 3.14 x64。& exit /b 1)
where node >nul 2>nul || (echo 未找到 Node.js。请安装 Node.js 24 LTS x64：https://nodejs.org/& exit /b 1)
for /f "tokens=1 delims=v." %%V in ('node -p "process.versions.node.split('.')[0]"') do set NODE_MAJOR=%%V
if not "%NODE_MAJOR%"=="24" (echo 请安装 Node.js 24 LTS x64。目前检测到 %NODE_MAJOR%。& exit /b 1)
where git >nul 2>nul || echo 提示：没有 Git；可从 https://git-scm.com/download/win 下载。源码 ZIP 用户可以跳过。
echo [2/5] 创建 Python 虚拟环境并安装依赖...
if not exist ".venv\Scripts\python.exe" py -3.14 -m venv .venv
if errorlevel 1 goto :failed
".venv\Scripts\python.exe" -m pip install -r requirements-dev.txt
if errorlevel 1 goto :failed
echo [3/5] 安装 Node.js 依赖...
call npm ci
if errorlevel 1 goto :failed
echo [4/5] 从官方 sherpa-onnx 发布下载模型；首次约需 220 MB 和可用网络...
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "scripts\download_models.ps1"
if errorlevel 1 goto :failed
echo [5/5] 运行测试...
".venv\Scripts\python.exe" -m pytest -q
if errorlevel 1 goto :failed
call npm test
if errorlevel 1 goto :failed
echo.
echo 配置完成。之后双击“启动轻言开发版.bat”即可运行。
pause
exit /b 0
:failed
echo.
echo 配置没有完成。请保留上方错误信息；可再次运行本脚本重试。
pause
exit /b 1
