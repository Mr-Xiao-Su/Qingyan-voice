# Windows x64 构建

使用 Python 3.14、Node.js 24 x64（构建使用 v24.15.0）及 Inno Setup 6.7.3。若 ISCC.exe 不在 PATH 或当前用户默认目录，将环境变量 ISCC 设为它的完整路径。变更依赖版本时同步核对 packaging_licenses 中的声明。

在项目目录下准备 `model` 文件夹。模型与录音样本不进入 Git 历史。可从已安装的同版本轻言目录复制 model 内的三个文件，或从 [sherpa-onnx ASR 模型](https://github.com/k2-fsa/sherpa-onnx/releases/tag/asr-models) 取得 SenseVoice Small 多语言 int8 版本，将 model.int8.onnx、tokens.txt 分别命名为 sensevoice.int8.onnx、sensevoice.tokens.txt。从 [标点模型](https://github.com/k2-fsa/sherpa-onnx/releases/tag/punctuation-models) 取得 sherpa-onnx-punct-ct-transformer-zh-en-vocab272727-2024-04-12-int8，将其中的 model.int8.onnx 改名为 punct-ct-transformer-zh-en-int8.onnx。将 16 kHz 单声道 PCM16 普通话和英语样本分别放到 model/sample.wav、model/sample_en.wav。构建检查需要中文样本。完整回归使用原始夹具，文件摘要见 MODEL-SHA256.txt。

```powershell
python -m pip install -r requirements.txt pyinstaller==6.22.3
npm ci
python -m unittest discover -s test
npm test
python app_gui.py
```

退出程序后执行 `python build_setup.py`。脚本重建 dist/Qingyan，加载内置 Node 和本地模型，测试中文样本后生成 release 下的安装程序和 SHA256SUMS.txt。使用 `Get-FileHash .\release\*Setup.exe` 对照校验。安装程序为当前用户安装。启动参数 `--start-minimized` 用于登录时隐藏窗口。
