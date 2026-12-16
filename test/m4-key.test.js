const test=require('node:test');
const assert=require('node:assert/strict');
const {createCapture,START,STOP}=require('../capture');

test('M4 voice-key hold starts capture and release stops it',()=>{
 const writes=[];let result;
 const c=createCapture({write:f=>writes.push([...f]),onComplete:p=>{result=p;}});
 c.handleReport(Buffer.from([5,255,241,254,192,159,1,48,239]));
 c.handleReport(Buffer.from([28,0,...Array(56).fill(7),0,0,0,0,0,0]));
 c.handleReport(Buffer.from([5,255,241,254,192,159,1,57,239]));
 assert.deepEqual(writes,[[...START],[...STOP]]);
 assert.equal(result.length,56);assert.equal(result[0],7);
});
