const test=require('node:test');
const assert=require('node:assert/strict');
const {createBatterySession}=require('../battery_session');

const m4Report=Buffer.from([5,255,241,254,192,156,11,16,84,6,64,84,0,0,0,0,0,0,239]);
const kb6Report=Buffer.from([5,255,241,254,192,156,11,17,38,0,0,98,0,0,0,0,0,0,239]);

function fakeTimers(){
 const jobs=[];
 return {jobs,setTimeout(fn,ms){jobs.push({fn,ms,repeat:false});return jobs.length;},setInterval(fn,ms){jobs.push({fn,ms,repeat:true});return jobs.length;},clearTimeout(){},clearInterval(){}};
}

test('opens each authenticated receiver then queries after the startup delay',()=>{
 const timers=fakeTimers(),sent=[],events=[];
 const devices=[{key:'m4',identity:{model:'MiMouse M4 AI'}},{key:'kb6',identity:{model:'MiMouse KB6 AI'}}];
 const session=createBatterySession({devices,send:(device,frame)=>sent.push([device.key,[...frame]]),emit:e=>events.push(e),setTimeoutFn:timers.setTimeout,setIntervalFn:timers.setInterval,clearTimeoutFn:timers.clearTimeout,clearIntervalFn:timers.clearInterval});
 session.start();
 assert.deepEqual(sent.map(x=>x[1][5]),[1,1]);
 assert.equal(timers.jobs.find(x=>!x.repeat).ms,200);
 timers.jobs.find(x=>!x.repeat).fn();
 assert.deepEqual(sent.map(x=>x[1][5]),[1,1,12,12]);
 assert.equal(timers.jobs.find(x=>x.repeat).ms,300000);
 session.stop();
});

test('routes live-style reports to the matching device and emits formatted status',()=>{
 const timers=fakeTimers(),events=[],emit=(type,extra={})=>events.push({type,...extra});
 const m4={key:'m4'},kb6={key:'kb6'};
 const session=createBatterySession({devices:[m4,kb6],send(){},emit,setTimeoutFn:timers.setTimeout,setIntervalFn:timers.setInterval,clearTimeoutFn:timers.clearTimeout,clearIntervalFn:timers.clearInterval});
 assert.equal(session.handleReport(m4,m4Report),true);
 assert.equal(session.handleReport(kb6,kb6Report),true);
 assert.equal(events.length,2);
 assert.deepEqual(events[1],{
  type:'battery',
  message:'M4 64%（充电状态未知） · KB6 100%（充电状态未知）',
  devices:{m4:{percent:64,rawPercent:64,charging:null,connectionMode:1,source:'device-state'},kb6:{percent:100,rawPercent:0,charging:null,connectionMode:2,source:'device-state'}},
 });
 session.stop();
});

test('emits worker-compatible type and payload arguments',()=>{
 const timers=fakeTimers(),sent=[],workerEvents=[],device={key:'m4',identity:{model:'MiMouse M4 AI'}};
 const session=createBatterySession({devices:[device],send(){},emit:(type,extra={})=>workerEvents.push({type,...extra}),setTimeoutFn:timers.setTimeout,setIntervalFn:timers.setInterval,clearTimeoutFn:timers.clearTimeout,clearIntervalFn:timers.clearInterval});
 session.handleReport(device,m4Report);
 assert.deepEqual(workerEvents,[{type:'battery',message:'M4 64%（充电状态未知） · KB6 未连接',devices:{m4:{percent:64,rawPercent:64,charging:null,connectionMode:1,source:'device-state'},kb6:null}}]);
 session.stop();
});

test('a charge event before state preserves charge while a later state refreshes percent',()=>{
 const timers=fakeTimers(),events=[],emit=(type,extra={})=>events.push({type,...extra}),device={key:'m4'};
 const session=createBatterySession({devices:[device],send(){},emit,setTimeoutFn:timers.setTimeout,setIntervalFn:timers.setInterval,clearTimeoutFn:timers.clearTimeout,clearIntervalFn:timers.clearInterval});
 session.handleReport(device,[5,255,241,254,192,208,2,0,64,239]);
 session.handleReport(device,m4Report);
 assert.equal(events.at(-1).devices.m4.percent,64);
 assert.equal(events.at(-1).devices.m4.charging,true);
 session.stop();
});
