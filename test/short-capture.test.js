const test = require('node:test');
const assert = require('node:assert/strict');
const { createCapture, START, STOP, isUsableRecording } = require('../capture');

test('short utterance is rejected after capture has properly stopped', () => {
  let pcm;
  const writes=[];
  const capture=createCapture({write:f=>writes.push([...f]),onComplete:b=>{pcm=b;}});
  capture.start();
  capture.feed(Buffer.from([28,0,...Array(56).fill(0),0,0,0,0,0,0]));
  capture.stop();
  assert.deepEqual(writes,[[...START],[...STOP]]);
  assert.equal(isUsableRecording(pcm),false);
});
