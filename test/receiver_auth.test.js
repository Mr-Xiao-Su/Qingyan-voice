const test=require('node:test');
const assert=require('node:assert/strict');
const {expectedReply}=require('../identity');
const {authenticateReceiver}=require('../receiver_auth');

test('authenticates receiver before key reader starts',()=>{
 const writes=[];
 const nonce=Buffer.alloc(32,7);
 const expected=expectedReply(nonce);
 let ackSent=false,challengeSent=false;
 const handle={write:f=>{writes.push([...f]);if(f[5]===5)ackSent=true;if(f[5]===15)challengeSent=true;return 64;},readTimeout:()=>{
  if(ackSent&&!challengeSent){ackSent=false;return Buffer.from([5,255,241,254,192,0x68,1,0,239]);}
  if(challengeSent){challengeSent=false;return Buffer.from([5,255,241,254,192,0xb0,32,...expected,239]);}
  return null;
 }};
 const result=authenticateReceiver(handle,{nonce,timeoutMs:500});
 assert.equal(result.model,'MiMouse M4 AI');
 assert.deepEqual(writes[0],[5,255,241,254,192,5,0,239]);
 assert.equal(writes[1][5],15);
 assert.ok(writes.length>=2);
});

test('rejects unauthenticated receiver',()=>{
 const h={write:()=>64,readTimeout:()=>null};
 assert.throws(()=>authenticateReceiver(h,{nonce:Buffer.alloc(32),timeoutMs:30}),/identity|authenticate/i);
});
