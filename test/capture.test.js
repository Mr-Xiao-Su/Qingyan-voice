const test = require('node:test');
const assert = require('node:assert/strict');
const { START, STOP, parseVoiceKey, parseRawPcm, createCapture } = require('../capture');

test('parses M-AI voice down/up reports', () => {
  const down = Buffer.from([5,255,241,254,192,159,1,48,239]);
  const up = Buffer.from([5,255,241,254,192,159,1,57,239]);
  assert.equal(parseVoiceKey(down), 'down');
  assert.equal(parseVoiceKey(up), 'up');
  assert.equal(parseVoiceKey(Buffer.alloc(64)), null);
});

test('extracts exact 56-byte PCM payload from 64-byte report', () => {
  const report = Buffer.from([28, 255, ...Array.from({length:56}, (_,i)=>i), 0,0,0,0,0,0]);
  assert.equal(parseRawPcm(report).length, 56);
  assert.equal(parseRawPcm(report)[0], 0);
  assert.equal(parseRawPcm(report)[55], 55);
  assert.equal(parseRawPcm(Buffer.alloc(64)), null);
});

test('F8 capture lifecycle sends fixed start/stop and gathers PCM', () => {
  const writes=[]; let result;
  const c=createCapture({write:f=>writes.push([...f]), onComplete:p=>{result=p;}});
  assert.equal(c.start(), true);
  assert.equal(c.feed(Buffer.from([28,1,...Array(56).fill(7),0,0,0,0,0,0])), true);
  c.stop();
  assert.deepEqual(writes, [[...START],[...STOP]]);
  assert.equal(result.length,56);
  assert.equal(result[0],7);
});
