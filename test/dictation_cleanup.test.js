const test=require('node:test');
const assert=require('node:assert/strict');
const {OfflineChineseRecognizer}=require('../recognizer');

function processText(text) {
  const r=Object.create(OfflineChineseRecognizer.prototype);
  r.punctuation=null;
  return r.punctuateResult({text,lang:'<|zh|>'});
}

test('Chinese-English dictation uses Chinese sentence punctuation',()=>{
  assert.equal(processText('先看 BIM, 再用 Blender Skills. 可以吗?'), '先看 BIM，再用 Blender Skills。可以吗？');
});
test('pure English keeps English punctuation',()=>{
  assert.equal(processText('Hello， world。 Can you help？'), 'Hello, world. Can you help?');
});
test('mixed dictation preserves decimal points and technical identifiers',()=>{
  assert.equal(processText('尺寸 3.5 米, 用 Node.js 和 model.onnx, 邮箱 a@b.com, 地址 https://a.com/x, 版本 v1.2.3.'),
    '尺寸 3.5 米，用 Node.js 和 model.onnx，邮箱 a@b.com，地址 https://a.com/x，版本 v1.2.3。');
});

test('cleans hesitation and known adjacent restarts in the supplied examples',()=>{
  assert.equal(processText('目前开发版会把录音嗯录音嗯保存到内存中处理。'), '目前开发版会把录音保存到内存中处理。');
  assert.equal(processText('我想把这个客厅这个客厅和那个嗯餐厅之间的责任取消掉。'), '我想把这个客厅和那个餐厅之间的责任取消掉。');
});

test('cleans mid-sentence fillers already surrounded by commas',()=>{
  assert.equal(processText('目前开发版会把录音，嗯，录音，嗯，保存到内存中处理。'), '目前开发版会把录音保存到内存中处理。');
  assert.equal(processText('我想把这个客厅，这个客厅和那个，嗯，餐厅之间的隔断取消掉。'), '我想把这个客厅和那个餐厅之间的隔断取消掉。');
});

test('real local punctuation model processes the cleaned examples',()=>{
  const path=require('node:path');
  const r=new OfflineChineseRecognizer(path.join(__dirname,'..','model'),2);
  assert.equal(r.punctuateResult({text:'目前开发版会把录音嗯录音嗯保存到内存中处理。'}),'目前开发版会把录音保存到内存中处理。');
  assert.equal(r.punctuateResult({text:'我想把这个客厅这个客厅和那个嗯餐厅之间的责任取消掉。'}),'我想把这个客厅和那个餐厅之间的责任取消掉。');
  const mixed=r.punctuateResult({text:'先用 BIM 查看模型，再用 Blender 制作效果图。'});
  assert.match(mixed, /BIM/);
  assert.match(mixed, /Blender/);
  assert.match(mixed, /，/);
  assert.match(mixed, /。$/);
  assert.doesNotMatch(mixed, /[,\.]/);
  assert.match(r.punctuateResult({text:'Hello world can you help me'}),/\?$/);
});

test('preserves meaningful repetition, negation, numbers and quoted fillers',()=>{
  for (const text of ['好好想想，慢慢来。','这个和那个都保留。','不要取消，不要取消隔断。','先做 3 个，再做 3 个。','嗯，我同意。','他嗯了一声。','这里的嗯字要保留。','他说“嗯嗯”，然后继续。','我说的是“录音录音”。']) {
    assert.equal(processText(text),text);
  }
});
