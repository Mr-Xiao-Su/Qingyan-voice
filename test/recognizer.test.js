const test = require('node:test');
const assert = require('node:assert/strict');
const { OfflineChineseRecognizer } = require('../recognizer');

test('local Paraformer recognizes the bundled Mandarin sample', () => {
  const recognizer = new OfflineChineseRecognizer();
  const text = recognizer.recognizeWav(require('node:path').join(__dirname, '..', 'model', 'sample.wav'));
  assert.match(text, /重点.*三个问题/);
});

test('short or odd PCM is rejected before inference', () => {
  const recognizer = new OfflineChineseRecognizer();
  assert.throws(() => recognizer.recognizePcm(Buffer.alloc(100)), /short|invalid/i);
  assert.throws(() => recognizer.recognizePcm(Buffer.alloc(6401)), /short|invalid/i);
});
