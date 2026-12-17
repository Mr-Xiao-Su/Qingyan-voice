const test=require('node:test');
const assert=require('node:assert/strict');
const {mergeBatteryReading}=require('../battery');

test('charge event can arrive before percent without losing either field',()=>{
 assert.deepEqual(mergeBatteryReading(null,{percent:64,charging:true,source:'charge-state'}),{
  percent:64,charging:true,source:'charge-state',
 });
});

test('later state report updates percent and preserves charge status',()=>{
 assert.deepEqual(mergeBatteryReading({percent:64,charging:true,source:'charge-state'},{percent:59,charging:null,source:'device-state'}),{
  percent:59,charging:true,source:'device-state',
 });
});

test('no report means no battery data',()=>{
 assert.equal(mergeBatteryReading({percent:64,charging:true},null),null);
});
