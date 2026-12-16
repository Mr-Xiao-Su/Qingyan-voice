# Windows x64 构建

使用 Python 3.14、Node.js 24 x64（构建使用 v24.15.0）及 Inno Setup 6.7.3。若 ISCC.exe 不在 PATH 或当前用户默认目录，将环境变量 ISCC 设为它的完整路径。变更依赖版本时同步核对 packaging_licenses 中的声明。

模型与测试录音不会进 Git。双击 `一键配置开发环境.bat` 会安装 Python 依赖、执行 `npm ci`，并从官方 sherpa-onnx 发布下载模型和中文/英文 smoke-test WAV。两个固定版本压缩包的 SHA-256 会在解压前校验；下载缓存放在 `%LOCALAPPDATA%\Qingyan\model-cache`。脚本不会加载模型到 GPU。也可以手动运行 `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\download_models.ps1`。测试样本仅用于本地验证，不会随安装包或 Git 发布。模型来源、版本、归档及其中关键文件摘要见 MODEL-SHA256.txt。

```powershell
python -m pip install -r requirements.txt pyinstaller==6.22.3
npm ci
python -m unittest discover -s test
npm test
python app_gui.py
```

双击 `一键启动开发版.bat` 会用项目虚拟环境启动源码。

彻底退出运行中的开发版后，双击 `一键生成安装包.bat`。它先运行完整 pytest Python 测试、Node 回归测试，再调用 `python build_setup.py`。脚本清理并重建 `build/`、`dist/`，检查内置 Node、声卡编解码模块和模型，使用 model/sample.wav 做本地识别 smoke test，然后生成 `release/Qingyan-0.1.0-windows-x64-Setup.exe` 和 SHA256SUMS.txt。此构建步骤会**替换当前本地的安装包**；打版本前应先更新 installer/Qingyan.iss 的 AppVersion 和输出名称，并归档之前的 Release 资产。可用 `Get-FileHash .\release\*Setup.exe -Algorithm SHA256` 核对安装包。安装程序为当前用户安装，开机自启动任务默认选中但可取消。启动参数 `--start-minimized` 用于登录时隐藏窗口。
