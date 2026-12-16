const test=require('node:test');
const assert=require('node:assert/strict');
const {checkDigest,isInside}=require('../setup_helpers');

test('accepts only the expected sha256 archive digest',()=>{
  assert.equal(checkDigest('a'.repeat(64),'a'.repeat(64)),true);
  assert.equal(checkDigest('b'.repeat(64),'a'.repeat(64)),false);
});

test('rejects archive paths that escape the model directory',()=>{
  assert.equal(isInside('C:/work/model','C:/work/model/file.onnx'),true);
  assert.equal(isInside('C:/work/model','C:/work/else/file.onnx'),false);
});
