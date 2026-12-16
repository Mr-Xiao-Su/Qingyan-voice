const test=require('node:test');
const assert=require('node:assert/strict');
const {createReportShapeSummary,formatShortRecordingDiagnostics}=require('../kb6_diagnostics');

test('counts every received HID report and summarizes headers without audio payload',()=>{
  const summary=createReportShapeSummary();
  summary.add(Buffer.from([5,0xad,0x21,0x22]));
  summary.add(Buffer.from([5,0xad,0x99,0x88]));
  summary.add(Buffer.from([0x1b,0x44]));
  summary.add(Buffer.from([5,0xc0]));
  assert.equal(summary.count,4);
  assert.deepEqual(summary.shapes(),[
    {length:2,header:'05 c0',count:1},
    {length:2,header:'1b 44',count:1},
    {length:4,header:'05 ad',count:2},
  ]);
});

test('short recording diagnostics distinguish raw reports from valid SBC frames',()=>{
  const text=formatShortRecordingDiagnostics({startedAt:1000,stoppedAt:5000,reports:25,audioCandidates:0,decodedFrames:0,pcmBytes:0,shapes:[{length:64,header:'05 c0',count:25}]});
  assert.match(text,/HID报告25/);
  assert.match(text,/SBC报告0/);
  assert.match(text,/长度64头05 c0×25/);
});
