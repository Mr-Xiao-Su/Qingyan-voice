@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
title 轻言 - 一键生成安装包
if not exist ".venv\Scripts\python.exe" (
  echo 请先运行“ 一键配置开发环境.bat ”。
  pause
  exit /b 1
)
if not exist "model\sensevoice.int8.onnx" (
  echo 缺少模型。请先运行“ 一键配置开发环境.bat ”。
  pause
  exit /b 1
)
if not exist "model\sample.wav" (
  echo 缺少中文测试样本。安装包构建会先做本机识别自测。请运行“ 一键配置开发环境.bat ”。
  pause
  exit /b 1
)
echo 构建前会运行 Python 与 JavaScript 全套测试...
".venv\Scripts\python.exe" -m pytest -q
if errorlevel 1 goto :failed
call npm test
if errorlevel 1 goto :failed
echo.
echo 正在构建，请等待；dist/build 将被重新生成。
".venv\Scripts\python.exe" build_setup.py
if errorlevel 1 goto :failed
echo.
echo 完成。安装包位于 release 文件夹：
dir /b release\*Setup.exe
echo 上传 GitHub 前请更新 installer\Qingyan.iss 中的版本号与输出文件名。
pause
exit /b 0
:failed
echo.
echo 测试或构建失败；没有把失败结果报告为成功。请查看上方输出。
pause
exit /b 1
