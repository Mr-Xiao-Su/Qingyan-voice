const test=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const {parseNormalKeyboardVoiceKey}=require('../keyboard_hid');
const {expectedReply,parseIdentityReply}=require('../identity');
const SBC=require('mi-sbc');
const {decodeKb6PcmReport}=require('../kb6_audio');

test('KB6 authenticates as KB6 AI, distinct from M4',()=>{
 const nonce=crypto.randomBytes(32),r=expectedReply(nonce);
 const report=Buffer.from([5,255,241,254,192,0xc4,32,...r,239]);
 assert.equal(parseIdentityReply(report,r).model,'MiMouse KB6 AI');
});

test('KB6 PCM report yields the exact 56-byte 16 kHz PCM payload',()=>{
 const report=Buffer.from([0x1c,0x7f,...Array.from({length:56},(_,i)=>i),0,0,0,0,0,0]);
 const pcm=decodeKb6PcmReport(report);
 assert.equal(pcm.length,56);
 assert.deepEqual([...pcm],[...Array.from({length:56},(_,i)=>i)]);
 assert.equal(decodeKb6PcmReport(Buffer.from([0xad,...Array(63).fill(0)])),null);
});

test('KB6 SBC decoder initializes and decodes a report-shaped frame',()=>{
 assert.equal(SBC.init(),0);
 const frame=Buffer.from([0xad,0x31,0x0c,...Array(20).fill(0)]),out=Buffer.alloc(320);
 const count=SBC.decode(frame,23,out);
 assert.ok(Number.isInteger(count)&&count>=0&&count<=160);
});

test('KB6 normal HID key reports trigger only voice down/up',()=>{
 for(const [value,phase] of [[0x30,'down'],[0x39,'up']]){
  const p=parseNormalKeyboardVoiceKey(Buffer.from([5,255,241,254,192,0x9f,1,value,239]));
  assert.equal(p.phase,phase);
 }
});
