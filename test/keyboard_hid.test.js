const test=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const {expectedReply,parseIdentityReply}=require('../identity');
const {parseNormalKeyboardVoiceKey}=require('../keyboard_hid');

test('identity parser recognizes authenticated MiMouse KB6 AI',()=>{
 const nonce=crypto.randomBytes(32),reply=expectedReply(nonce);
 const report=Buffer.from([5,255,241,254,192,0xc4,32,...reply,239]);
 assert.deepEqual(parseIdentityReply(report,reply),{model:'MiMouse KB6 AI',category:'keyboard',command:0xc4,connection:'receiver'});
});

test('KB6 Fn+Numpad0 voice hold is represented as voice down/up reports',()=>{
 const down=Buffer.from([5,255,241,254,192,0x9f,1,0x30,0xef]);
 const up=Buffer.from([5,255,241,254,192,0x9f,1,0x39,0xef]);
 assert.deepEqual(parseNormalKeyboardVoiceKey(down),{phase:'down'});
 assert.deepEqual(parseNormalKeyboardVoiceKey(up),{phase:'up'});
 assert.equal(parseNormalKeyboardVoiceKey(Buffer.from([5,255,241,254,192,0x9f,1,0x31,0xef])),null);
});
