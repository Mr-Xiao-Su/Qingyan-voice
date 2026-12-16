const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {OfflineChineseRecognizer}=require('../recognizer');

const r=new OfflineChineseRecognizer(path.join(__dirname,'..','model'),2);

test('does not turn a long hesitation into a forced sentence break',()=>{
  const text='我想把客厅的灯换一下';
  const tokens=[...text];
  const timestamps=tokens.map((_,i)=>i*0.2+(i>=3?1.6:0));
  assert.equal(r.punctuateResult({text,tokens,timestamps}),'我想把客厅的灯换一下。');
});

test('uses the full text to retain a question across a long pause',()=>{
  const text='你能不能帮我看一下这个方案';
  const tokens=[...text];
  const timestamps=tokens.map((_,i)=>i*0.2+(i>=4?1.6:0));
  assert.equal(r.punctuateResult({text,tokens,timestamps}),'你能不能帮我看一下这个方案？');
});

test('keeps the recognizer sentence boundary present in its text',()=>{
  const text='第一句话。第二句话';
  assert.equal(r.punctuateResult({text,tokens:[...text],timestamps:[...text].map((_,i)=>i*0.2)}),'第一句话。第二句话。');
});
