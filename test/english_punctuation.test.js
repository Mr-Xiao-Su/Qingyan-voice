const test=require('node:test');
const assert=require('node:assert/strict');
const {normalizeEnglishPunctuation}=require('../recognizer');

test('normalizes Chinese punctuation symbols in English transcript',()=>{
  assert.equal(normalizeEnglishPunctuation('Hello， world。'), 'Hello, world.');
});

test('removes duplicate punctuation generated at English transcript end',()=>{
  assert.equal(normalizeEnglishPunctuation('pieces of code，.。'), 'pieces of code.');
});
