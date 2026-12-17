const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../build_setup.py'),'utf8');
const installer=fs.readFileSync(require.resolve('../installer/Qingyan.iss'),'utf8');

test('installer bundle includes runtime battery modules and local models',()=>{
 assert.match(source,/m4_reader_worker_v2\.js\s+battery\.js\s+battery_session\.js\s+m4_service_worker_v2\.js/);
 assert.match(source,/model\/sensevoice\.int8\.onnx/);
 assert.match(source,/model\/sensevoice\.tokens\.txt/);
 assert.match(source,/model\/punct-ct-transformer-zh-en-int8\.onnx/);
});

test('installer and output filenames target release v0.2.0',()=>{
 assert.match(installer,/AppVersion=0\.2\.0/);
 assert.match(installer,/OutputBaseFilename=Qingyan-0\.2\.0-windows-x64-Setup/);
 assert.match(source,/release\/Qingyan-0\.2\.0-windows-x64-Setup\.exe/);
});
