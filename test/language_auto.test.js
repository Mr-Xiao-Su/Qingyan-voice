const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {OfflineChineseRecognizer}=require('../recognizer');

test('SenseVoice automatically detects English or Chinese instead of forcing Chinese',()=>{
  const r=new OfflineChineseRecognizer(path.join(__dirname,'..','model'),2);
  assert.equal(r.recognizer.config.modelConfig.senseVoice.language,'auto');
});
