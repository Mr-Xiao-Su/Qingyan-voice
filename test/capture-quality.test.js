const test = require('node:test');
const assert = require('node:assert/strict');
const { isUsableRecording } = require('../capture');

test('does not run ASR on clips shorter than the minimum utterance length', () => {
  assert.equal(isUsableRecording(Buffer.alloc(10238)), false);
  assert.equal(isUsableRecording(Buffer.alloc(10240)), true);
});

test('rejects odd byte count PCM', () => {
  assert.equal(isUsableRecording(Buffer.alloc(10241)), false);
});
