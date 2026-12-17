const crypto=require('node:crypto');
const {parentPort,workerData}=require('node:worker_threads');
const {openMiMouseVoiceEndpoints}=require('./m4_hid');
const {authenticateReceiver}=require('./receiver_auth');
const {parseNormalKeyboardVoiceKey}=require('./keyboard_hid');
const {decodeKb6PcmReport}=require('./kb6_audio');
const {formatShortRecordingDiagnostics,createReportShapeSummary}=require('./kb6_diagnostics');
const {OfflineChineseRecognizer}=require('./recognizer');
const SBC=require('mi-sbc');
const {encodeBatteryOpen,encodeBatteryQuery,parseBatteryReport,mergeBatteryReading,formatBatteryStatus}=require('./battery');
const BATTERY_POLL_MS=5*60*1000;
const START=[5,255,241,254,192,3,0,239],STOP=[5,255,241,254,192,4,0,239],HEARTBEAT=[5,255,241,254,192,5,0,239];
const M4_MODELS=new Set(['MiMouse M4 AI','咪鼠AI鼠标 M4AI']);
const MIN_AUDIO_BYTES=10240,MAX_RECORD_MS=30000;
let handles=[],m4=null,kb6=null,active=null,closed=false,manualToggle=false,lastF8=0,lastBeat=Date.now();
let kb6ReportShapes=null;
const batteryState={m4:null,kb6:null};
const asr=new OfflineChineseRecognizer(workerData.modelDir,2);
function emit(type,extra={}){parentPort.postMessage({type,...extra});}
function send(device,frame){const n=device.handle.write(frame);if(!(Number.isInteger(n)&&n>0))throw new Error('HID write failed');}
function formatCurrentBattery(){emit('battery',{message:formatBatteryStatus(batteryState),devices:batteryState});}
function handleBatteryReport(device,report){
 const result=parseBatteryReport(report);
 if(!result)return false;
 const key=device===m4?'m4':device===kb6?'kb6':null;
 if(!key)return false;
 batteryState[key]=mergeBatteryReading(batteryState[key],result);
 batteryState[key].updatedAt=Date.now();
 formatCurrentBattery();
 return true;
}
function pollBattery(){for(const device of handles){try{send(device,encodeBatteryQuery());}catch(e){emit('status',{message:`${device.identity.model} 电量查询失败：${e.message}`});}}}
function clearChunks(s){for(const b of s.chunks)b.fill(0);s.chunks=[];}
function start(device,source){
 if(closed||active)return false;
 try{send(device,START)}catch(e){emit('error',{message:`${device.identity.model} 启动录音失败：${e.message}`});return false;}
 const s={device,chunks:[],reports:0,sbcReports:0,decodedFrames:0,pcmBytes:0,shapes:createReportShapeSummary(),startedAt:Date.now(),timer:null};active=s;
 s.timer=setTimeout(()=>finish(s,true),MAX_RECORD_MS);s.timer.unref?.();
 emit('capture-start',{source});emit('status',{message:`${device.identity.model} 录音中，松开语音键停止。`});return true;
}
function finish(s,runAsr=true){
 if(!s||active!==s)return false;active=null;clearTimeout(s.timer);
 try{send(s.device,STOP)}catch(e){emit('status',{message:'停止录音命令未确认：'+e.message});}
 const pcm=Buffer.concat(s.chunks);clearChunks(s);
 if(!runAsr){pcm.fill(0);return true;}
 if(pcm.length<MIN_AUDIO_BYTES||pcm.length%2){const diag=formatShortRecordingDiagnostics({startedAt:s.startedAt,stoppedAt:Date.now(),reports:s.reports,sbcReports:s.sbcReports,decodedFrames:s.decodedFrames,pcmBytes:s.pcmBytes,shapes:s.shapes.shapes()});pcm.fill(0);emit('status',{message:'录音太短；'+diag});return true;}
 emit('status',{message:`本地识别 ${s.device.identity.model} 语音；${s.reports} 份报告，${s.pcmBytes} 字节 PCM…`});
 try{const text=asr.recognizePcm(pcm);emit('transcript',{text});if(!text)emit('status',{message:'没识别到文字，请再试一次。'});}
 catch(e){emit('error',{message:'本地识别失败：'+e.message});}
 finally{pcm.fill(0);}return true;
}
function decodeSbcReport(report){
 if(report.length!==64||!((report[0]===0x05&&report[1]===0xad)||report[0]===0x1b))return null;
 const pcm=Buffer.alloc(1920);let offset=0;
 for(let i=0;i<3;i++){
  const frame=Buffer.concat([Buffer.from([0xad,0x31,0x0c]),report.subarray(2+i*20,22+i*20)]);
  const out=Buffer.alloc(320);const count=SBC.decode(frame,23,out);
  if(!Number.isInteger(count)||count<0||count>160)throw new Error('SBC decode failed');
  if(count){out.copy(pcm,offset,0,count*2);offset+=count*2;}
 }
 return offset?Buffer.from(pcm.subarray(0,offset)):Buffer.alloc(0);
}
function handleReport(device,report){
 if(!report?.length)return;
 if(handleBatteryReport(device,report))return;
 if(device===kb6){
  const key=parseNormalKeyboardVoiceKey(report);
  if(key?.phase==='down'){start(device,'KB6 语音键');return;}
  if(key?.phase==='up'){if(active?.device===device)finish(active,true);return;}
  if(active?.device===device){const raw=Buffer.from(report);active.shapes.add(raw);active.reports++;const pcm=decodeKb6PcmReport(raw);if(pcm){active.decodedFrames++;active.pcmBytes+=pcm.length;active.chunks.push(pcm);}else if(raw.length===64&&((raw[0]===0x05&&raw[1]===0xad)||raw[0]===0x1b)){active.sbcReports++;try{const sbcPcm=decodeSbcReport(raw);active.decodedFrames+=3;if(sbcPcm?.length){active.chunks.push(sbcPcm);active.pcmBytes+=sbcPcm.length;}}catch(e){emit('error',{message:'KB6 音频解码失败：'+e.message});finish(active,false);}}}
  return;
 }
 if(device===m4){
  const b=Buffer.from(report);const key=b.length>=9&&b[0]===5&&b[1]===255&&b[2]===241&&b[3]===254&&b[4]===192&&b[5]===0x9f&&b[6]===1&&b[8]===0xef?b[7]:null;
  if(key===0x30){start(device,'M4 语音键');return;}
  if(key===0x39){if(active?.device===device)finish(active,true);return;}
  if(active?.device===device&&b.length===64&&b[0]===0x1c){active.chunks.push(Buffer.from(b.subarray(2,58)));active.reports++;}
 }
}
parentPort.on('message',m=>{if(m?.type==='toggle')manualToggle=true;if(m?.type==='quit'){closed=true;finish(active,false);for(const d of handles){try{d.handle.close()}catch{}}}});
try{
 handles=openMiMouseVoiceEndpoints();
 const matches=[];
 for(const device of handles){
  try{
   device.identity=authenticateReceiver(device.handle,{nonce:crypto.randomBytes(32),timeoutMs:2200,intervalMs:60});
   if(M4_MODELS.has(device.identity.model))m4=device;
   else if(device.identity.model==='MiMouse KB6 AI')kb6=device;
   else {try{device.handle.close()}catch{}}
  }catch{try{device.handle.close()}catch{}}
 }
 handles=handles.filter(d=>d===m4||d===kb6);
 if(!m4&&!kb6)throw new Error('未找到已认证的 M4 或 KB6 接收器');
 if(kb6){const result=SBC.init();if(result!==0)throw new Error('KB6 SBC 解码器初始化失败');}
 for(const device of handles){device.handle.on('data',r=>handleReport(device,r));device.handle.on('error',e=>{if(active?.device===device)finish(active,false);emit('error',{message:`${device.identity.model} HID 读取失败：${e.message}`});});}
 emit('ready',{model:[m4?.identity.model,kb6?.identity.model].filter(Boolean).join(' + '),message:'M4 / KB6 AI 离线语音输入已就绪。'});
 if(m4||kb6){for(const device of handles){try{send(device,encodeBatteryOpen());}catch{}}setTimeout(pollBattery,200).unref?.();const batteryTimer=setInterval(pollBattery,BATTERY_POLL_MS);batteryTimer.unref?.();}
 const pulse=setInterval(()=>{
  if(closed){clearInterval(pulse);return;}
  if(manualToggle){manualToggle=false;const device=m4||kb6;if(Date.now()-lastF8>250){lastF8=Date.now();if(active)finish(active,true);else start(device,'F8');}}
  if(Date.now()-lastBeat>=1000){for(const d of handles){try{send(d,HEARTBEAT)}catch{}}lastBeat=Date.now();}
 },25);pulse.unref?.();
}catch(e){emit('error',{message:'M4/KB6 HID 身份校验失败：'+e.message});for(const d of handles){try{d.handle.close()}catch{}}}
