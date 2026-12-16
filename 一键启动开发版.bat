@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
title 轻言 - 一键启动开发版
if not exist ".venv\Scripts\python.exe" (
  echo 尚未配置开发环境，请先双击“ 一键配置开发环境.bat ”。
  pause
  exit /b 1
)
if not exist "model\sensevoice.int8.onnx" (
  echo 缺少识别模型，请先运行“ 一键配置开发环境.bat ”。
  pause
  exit /b 1
)
".venv\Scripts\python.exe" app_gui.py
if errorlevel 1 (
  echo 轻言开发版退出时发生错误。
  pause
)
