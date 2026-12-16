const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {OfflineChineseRecognizer}=require('../recognizer');

const modelDir=path.join(__dirname,'..','model');
test('SenseVoice ITN and punctuation models load locally',()=>{
  const r=new OfflineChineseRecognizer(modelDir,2);
  assert.equal(r.modelName,'SenseVoice');
  assert.equal(r.recognizer.config.modelConfig.senseVoice.useInverseTextNormalization,1);
  assert.ok(r.punctuation);
});

test('Chinese punctuation model restores punctuation offline',()=>{
  const r=new OfflineChineseRecognizer(modelDir,2);
  assert.equal(r.punctuate('我们都是木头人不会说话不会动'),'我们都是木头人，不会说话，不会动。');
  assert.equal(r.punctuate(''),'');
});

test('long thinking pauses do not force a sentence boundary inside a phrase',()=>{
  const r=new OfflineChineseRecognizer(modelDir,2);
  const text='我想把客厅的灯换一下';
  const tokens=[...text];
  const timestamps=tokens.map((_,i)=>i*0.2+(i>=3?1.6:0));
  assert.equal(r.punctuateResult({text,tokens,timestamps}),'我想把客厅的灯换一下。');
});

test('SenseVoice recognizes the bundled Mandarin sample with sentence marks',()=>{
  const r=new OfflineChineseRecognizer(modelDir,2);
  const text=r.recognizeWav(path.join(modelDir,'sample.wav'));
  assert.ok(text.length>0);
  assert.match(text,/[。！？]/);
  assert.ok(fs.existsSync(path.join(modelDir,'sensevoice.int8.onnx')));
});
