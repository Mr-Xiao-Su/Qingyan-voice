const test=require('node:test');
const assert=require('node:assert/strict');
const {normalizeDomainTerms}=require('../recognizer');

test('leaves other BIM and Blender phrases unchanged unless they match the recorded reference',()=>{
  assert.equal(normalizeDomainTerms('跨专业的beam流程，blnder skills 用于效果图'), '跨专业的beam流程，blnder skills 用于效果图');
});

test('does not rewrite unrelated capitalization or wording',()=>{
  assert.equal(normalizeDomainTerms('中文室内设计全流程 skills，再配合 bim 流程和 blender skills'), '中文室内设计全流程 skills，再配合 bim 流程和 blender skills');
});

test('keeps the actual spoken action',()=>{
  assert.equal(normalizeDomainTerms('效果图制作与渲染'),'效果图制作与渲染');
});

test('does not rewrite unrelated English words containing similar letters',()=>{
  assert.equal(normalizeDomainTerms('the beam supports the ceiling'), 'the beam supports the ceiling');
});