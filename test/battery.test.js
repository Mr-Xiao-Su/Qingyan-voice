const test=require('node:test');
const assert=require('node:assert/strict');
const {parseBatteryReport,encodeBatteryOpen,encodeBatteryQuery,decodeConnectionMode}=require('../battery');

test('parses percent from official device-state reply 156',()=>{
 const report=Buffer.from([5,255,241,254,192,156,11,16,84,6,64,84,0,0,0,0,0,0,239]);
 assert.deepEqual(parseBatteryReport(report),{percent:64,rawPercent:64,charging:null,connectionMode:1,source:'device-state'});
});

test('parses a padded native 64-byte HID report',()=>{
 const report=Buffer.alloc(64);
 Buffer.from([5,255,241,254,192,156,11,16,84,6,64,84,0,0,0,0,0,0,239]).copy(report);
 assert.deepEqual(parseBatteryReport(report),{percent:64,rawPercent:64,charging:null,connectionMode:1,source:'device-state'});
});

test('preserves zero percent as a reported value',()=>{
 const report=Buffer.from([5,255,241,254,192,156,11,17,38,0,0,98,0,0,0,0,0,0,239]);
 assert.deepEqual(parseBatteryReport(report),{percent:100,rawPercent:0,charging:null,connectionMode:2,source:'device-state'});
});

test('decodes the documented wireless and receiver connection modes',()=>{
 assert.equal(decodeConnectionMode(0x10),1);
 assert.equal(decodeConnectionMode(0x11),2);
 assert.equal(decodeConnectionMode(0x20),0);
 assert.equal(decodeConnectionMode(0x22),0);
 assert.equal(decodeConnectionMode(0x42),2);
 assert.equal(decodeConnectionMode(0x13),null);
});

test('parses standalone percent and charge status replies',()=>{
 assert.deepEqual(parseBatteryReport([5,255,241,254,192,111,1,64,239]),{percent:64,charging:null,source:'battery'});
 assert.deepEqual(parseBatteryReport([5,255,241,254,192,208,2,0,64,239]),{percent:64,charging:true,source:'charge-state'});
 assert.deepEqual(parseBatteryReport([5,255,241,254,192,208,2,1,64,239]),{percent:64,charging:false,source:'charge-state'});
});

test('rejects malformed reports and impossible percentages',()=>{
 assert.equal(parseBatteryReport([5,255,241,254,192,156,11,16,84,6,101,84,0,0,0,0,0,0,239]),null);
 assert.equal(parseBatteryReport([5,255,241,254,192,111,1,101,239]),null);
 assert.equal(parseBatteryReport([5,255,241,254,192,208,2,2,64,239]),null);
 assert.equal(parseBatteryReport([5,255,241,254,192,156,3,16,84,6,64,239]),null);
});

test('battery open encodes the documented read-only session command',()=>{
 assert.deepEqual([...encodeBatteryOpen()],[5,255,241,254,192,1,0,239]);
});

test('battery query encodes the documented read-only command',()=>{
 assert.deepEqual([...encodeBatteryQuery()],[5,255,241,254,192,12,0,239]);
});
