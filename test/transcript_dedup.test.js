const test=require('node:test');
const assert=require('node:assert/strict');
const {deduplicateConsecutiveSentences}=require('../recognizer');

test('removes an exactly repeated consecutive sentence',()=>{
  const sentence='他这个东西就是重复的，也就说一句话，他会输入两遍。';
  assert.equal(deduplicateConsecutiveSentences(sentence+sentence),sentence);
});

test('removes the repeated sentence shown in the latest screenshot',()=>{
  const sentence='行，我来说一句话。';
  assert.equal(deduplicateConsecutiveSentences(sentence+sentence),sentence);
});

test('does not guess a duplicate before punctuation restoration',()=>{
  const raw='行我来说一句话行我来说一句话';
  assert.equal(deduplicateConsecutiveSentences(raw),raw);
});

test('keeps different consecutive sentences',()=>{
  assert.equal(deduplicateConsecutiveSentences('第一句。第二句。'),'第一句。第二句。');
});

test('keeps intentional repeated words inside one sentence',()=>{
  assert.equal(deduplicateConsecutiveSentences('这个这个问题需要处理。'),'这个这个问题需要处理。');
});
