const test=require('node:test');
const assert=require('node:assert/strict');
const {createAuthenticatedReader}=require('../m4_reader');
const {START,STOP}=require('../capture');

test('authenticated reader routes M4 key press/release and PCM on one handle',()=>{
 const writes=[];let pcmResult;
 const handle={write:f=>{writes.push([...f]);return 8}};
 const reader=createAuthenticatedReader({handle,identity:{model:'MiMouse M4 AI'},onComplete:p=>{pcmResult=p;}});
 assert.equal(reader.handleReport(Buffer.from([5,255,241,254,192,159,1,48,239])),'started');
 assert.equal(reader.handleReport(Buffer.from([28,0,...Array(56).fill(3),0,0,0,0,0,0])),'audio');
 assert.equal(reader.handleReport(Buffer.from([5,255,241,254,192,159,1,57,239])),'stopped');
 assert.deepEqual(writes,[[...START],[...STOP]]);
 assert.equal(pcmResult.length,56);assert.equal(pcmResult[0],3);
});

test('unverified receivers cannot start capture',()=>{
 const reader=createAuthenticatedReader({handle:{write:()=>8},identity:null,onComplete:()=>{}});
 assert.equal(reader.handleReport(Buffer.from([5,255,241,254,192,159,1,48,239])),'unauthenticated');
});
