$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$repo = Split-Path -Parent $PSScriptRoot
$model = Join-Path $repo 'model'
$cache = Join-Path $env:LOCALAPPDATA 'Qingyan\model-cache'
[void](New-Item -ItemType Directory -Force -Path $model,$cache)
$downloads = @(
  @{Name='SenseVoice Small INT8'; Archive='asr-sense-voice-int8.tar.bz2'; Url='https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17.tar.bz2'; Sha256='7d1efa2138a65b0b488df37f8b89e3d91a60676e416f515b952358d83dfd347e'; Files=@{ 'model.int8.onnx'='sensevoice.int8.onnx'; 'tokens.txt'='sensevoice.tokens.txt'; 'test_wavs/zh.wav'='sample.wav'; 'test_wavs/en.wav'='sample_en.wav' }},
  @{Name='Chinese-English punctuation INT8'; Archive='punct-ct-transformer-zh-en-int8.tar.bz2'; Url='https://github.com/k2-fsa/sherpa-onnx/releases/download/punctuation-models/sherpa-onnx-punct-ct-transformer-zh-en-vocab272727-2024-04-12-int8.tar.bz2'; Sha256='c0d5aa5f8eeb686032345e180bedf39319dc2e0556781c6264bcadba8328a6e1'; Files=@{ 'model.int8.onnx'='punct-ct-transformer-zh-en-int8.onnx' }}
)
foreach($item in $downloads){
  $targets=@($item.Files.Values | ForEach-Object { Join-Path $model $_ })
  if(@($targets | Where-Object { !(Test-Path $_) }).Count -eq 0){
    Write-Host "Already prepared $($item.Name); keeping verified model files."
    continue
  }
  $archive=Join-Path $cache $item.Archive
  if(!(Test-Path $archive) -or (Get-FileHash $archive -Algorithm SHA256).Hash.ToLowerInvariant() -ne $item.Sha256){
    Remove-Item $archive -Force -ErrorAction SilentlyContinue
    Write-Host "Downloading $($item.Name) ..."
    Invoke-WebRequest -Uri $item.Url -OutFile $archive
  }
  $hash=(Get-FileHash $archive -Algorithm SHA256).Hash.ToLowerInvariant()
  if($hash -ne $item.Sha256){throw "SHA-256 mismatch for $($item.Name). Download retained nowhere in model directory."}
  Write-Host "Verified $($item.Name) SHA-256."
  $temp=Join-Path $cache ($item.Archive+'.extract')
  Remove-Item $temp -Recurse -Force -ErrorAction SilentlyContinue
  [void](New-Item -ItemType Directory -Force -Path $temp)
  & python -I (Join-Path $PSScriptRoot 'extract_models.py') $archive $temp
  if($LASTEXITCODE -ne 0){throw "Could not safely extract $($item.Name). Verify Python 3.14 is installed, then retry."}
  $files=Get-ChildItem -Path $temp -Recurse -File
  $prefix=$item.Files.Keys | ForEach-Object { $item.Name+' '+$_ }
  foreach($relative in $item.Files.Keys){
    $matches=@($files | Where-Object { $_.FullName.Replace('\','/').EndsWith('/'+$relative) })
    if($matches.Count -ne 1){throw "Expected exactly one archive member $relative; found $($matches.Count)."}
    $destination=Join-Path $model $item.Files[$relative]
    Copy-Item -LiteralPath $matches[0].FullName -Destination $destination -Force
  }
  Remove-Item $temp -Recurse -Force
}
$required=@('sensevoice.int8.onnx','sensevoice.tokens.txt','punct-ct-transformer-zh-en-int8.onnx','sample.wav','sample_en.wav')
foreach($file in $required){if(!(Test-Path (Join-Path $model $file))){throw "Missing model file: $file"}}
Write-Host 'All models and smoke-test audio are ready in model/.'
