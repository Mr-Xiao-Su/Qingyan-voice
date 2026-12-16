# 轻言开发者上手指南

本指南面向 Windows x64 新手。如果你只想用软件，不需要源码：直接到 [Releases](https://github.com/Mr-Xiao-Su/Qingyan-voice/releases) 下载最新 Setup.exe。

## 0. 需要准备什么

必须有 Windows 10/11 x64、互联网、普通用户可写的磁盘空间（建议至少 2 GB）、Python 3.14 x64、Node.js 24 x64。若打算制作安装程序，再安装 Inno Setup 6.7.3。鼠标语音输入适配已验证的 MiMouse M4 AI、键盘语音输入适配 MiMouse KB6 AI；其它设备不能假定兼容。

## 1. 下载源码

浏览器打开仓库主页，选绿色 **Code → Download ZIP**，解压到你有写权限的文件夹，如 `D:\开发\轻言`。如果有 Git，可运行：

```powershell
git clone https://github.com/Mr-Xiao-Su/Qingyan-voice.git
cd Qingyan-voice
```

## 2. 首次配置

按顺序双击：

1. **一键配置开发环境.bat**：创建本地 `.venv`、安装 Python/Node 依赖，然后从 sherpa-onnx 官方 GitHub Release 下载约 220 MB 的固定版本模型和公开测试语音。下载包放在 `%LOCALAPPDATA%\Qingyan\model-cache`，每个包都先验证固定 SHA-256，再解压到忽略版本控制的 `model/`。失败后重新双击可利用已缓存的完整包继续。模型使用本机 CPU，不会为了下载而占 GPU 显存。开发测试与打包工具在 requirements-dev.txt 中。
2. 首次使用需要在线下载依赖和模型；若网络被防火墙/代理阻止，脚本会提示失败，可换网络后重试。不会从不明网盘下载可执行脚本或模型。
3. 测试 WAV 来自模型发布档案，仅供自动化识别 smoke test；不是用户录音。配置脚本只下载、校验并准备资源，不会上传录音或识别结果。

## 3. 启动和改源码

双击 **一键启动开发版.bat**。需要退出时，从轻言托盘图标菜单选“退出”，不要只关闭窗口。然后在 VS Code 等编辑器里修改 `.js` 或 `.py` 文件。基础自动化测试：

```powershell
.venv\Scripts\python.exe -m pytest -q
npm test
```

测试通过不代表新键盘、鼠标或其它电脑已实测；硬件、录音设备和实际语音效果仍需分别试。

## 4. 制作安装程序

先彻底退出运行中的开发版。安装 Inno Setup 6.7.3 后双击 **一键生成安装包.bat**。它重新构建 `build/`、`dist/`，运行 Python 与 Node 测试、校验原生解码器、运行模型 smoke test，再生成：

```text
release\Qingyan-0.1.0-windows-x64-Setup.exe
release\SHA256SUMS.txt
```

安装程序以当前 Windows 用户权限安装，可选安装盘符，开机启动任务默认打勾但可取消。BAT/Python 脚本会清理并重建本地 `build/` 与 `dist/`，覆盖同名本地 Release 安装包；需要保留旧包时，运行前先复制 `release/` 目录。上传新版本前，先调整 `installer/Qingyan.iss` 中的 `AppVersion`、`OutputBaseFilename`，更新 README 和 `RELEASE.md`，然后审核并测试全新安装。

校验生成物：

```powershell
Get-FileHash .\release\Qingyan-0.1.0-windows-x64-Setup.exe -Algorithm SHA256
Get-Content .\release\SHA256SUMS.txt
```

## 5. 能改什么 / 不能直接重编什么

轻言自己的 UI、HID、录音流程、文本清理、语言及标点逻辑都可阅读和修改。`vendor/mi-sbc` 包含 MiMouse 许可下的 JavaScript 包装以及 Win x64 预编译 `.node` 解码模块；相应原生 C/C++ 源码没有随仓库提供。因此可以修改它的调用方，但若要重编或更改该底层解码算法，需要另行取得对应原生源代码。这个预编译件当前只用于 Windows x64。

## 6. 隐私与分发

所有模型和测试样本都在 `.gitignore` 中，不会自动进 Git。不要把个人 WAV、调试抓包、厂商安装包解包文件、密码或 Token 加进仓库。公开 Release 前逐项复核第三方许可证，保留各自 notices；MIT 只授权轻言原创内容。原生预编译文件即使有许可证，也不等同于已公开其对应源码。

更多说明见 [README](README.md)、[构建文档](BUILD.md)、[MIT 许可证](LICENSE) 和 [第三方声明](packaging_licenses/THIRD-PARTY-NOTICES.txt)。
