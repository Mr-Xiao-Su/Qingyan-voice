const test=require('node:test');
const assert=require('node:assert/strict');
const {filterUnsupportedLanguage}=require('../recognizer');

test('rejects Japanese SenseVoice output',()=>{
  assert.deepEqual(filterUnsupportedLanguage({lang:'<|ja|>',text:'こんにちは。'}),{text:'',unsupportedLanguage:'Japanese'});
  assert.deepEqual(filterUnsupportedLanguage({lang:'ja',text:'こんにちは。'}),{text:'',unsupportedLanguage:'Japanese'});
  assert.deepEqual(filterUnsupportedLanguage({lang:'jpn',text:'こんにちは。'}),{text:'',unsupportedLanguage:'Japanese'});
});

test('keeps Chinese and English SenseVoice output',()=>{
  assert.deepEqual(filterUnsupportedLanguage({lang:'<|zh|>',text:'你好。'}),{text:'你好。',unsupportedLanguage:null});
  assert.deepEqual(filterUnsupportedLanguage({lang:'<|en|>',text:'Hello.'}),{text:'Hello.',unsupportedLanguage:null});
});

test('keeps transcripts where language metadata is absent',()=>{
  assert.deepEqual(filterUnsupportedLanguage({text:'你好。'}),{text:'你好。',unsupportedLanguage:null});
});
