const test=require('node:test');
const assert=require('node:assert/strict');
const {formatBatteryStatus}=require('../battery');

test('formats both devices and keeps unknown charge state explicit',()=>{
 assert.equal(formatBatteryStatus({m4:{percent:64,charging:null},kb6:{percent:100,charging:null,connectionMode:2}}),'M4 64%（充电状态未知） · KB6 100%（充电状态未知）');
});

test('formats confirmed charging state',()=>{
 assert.equal(formatBatteryStatus({m4:{percent:64,charging:true},kb6:null}),'M4 64%（充电中） · KB6 未连接');
});

test('formats no battery information',()=>{
 assert.equal(formatBatteryStatus({m4:null,kb6:null}),'设备电量暂不可用');
});
