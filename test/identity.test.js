const test=require('node:test');
const assert=require('node:assert/strict');
const {encodeIdentityFrame,parseIdentityReply,expectedReply}=require('../identity');

test('identity challenge uses fixed header and 32 random bytes',()=>{
 const nonce=Buffer.from(Array.from({length:32},(_,i)=>i));
 const frame=encodeIdentityFrame(nonce);
 assert.deepEqual([...frame.slice(0,7)],[5,255,241,254,192,15,32]);
 assert.deepEqual(frame.subarray(7,39),nonce);
 assert.equal(frame[39],239);
});

test('M4 receiver identity is accepted with the authenticated C0 subtype reply',()=>{
 const nonce=Buffer.from(Array.from({length:32},(_,i)=>i+1));
 const expected=expectedReply(nonce);
 const frame=Buffer.from([5,255,241,254,192,192,35,...expected,0x08,0,0x10,239]);
 assert.equal(parseIdentityReply(frame,expected).model,'咪鼠AI鼠标 M4AI');
});

test('identity response is accepted only when challenge and command match',()=>{
 const nonce=Buffer.from(Array.from({length:32},(_,i)=>i));
 const expected=expectedReply(nonce);
 const frame=Buffer.from([5,255,241,254,192,176,32,...expected,239]);
 assert.equal(parseIdentityReply(frame,expected).model,'MiMouse M4 AI');
 assert.equal(parseIdentityReply(Buffer.from([5,255,241,254,192,176,32,...Array(32).fill(0),239]),expected),null);
});
