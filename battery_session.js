const {encodeBatteryOpen,encodeBatteryQuery,parseBatteryReport,mergeBatteryReading,formatBatteryStatus}=require('./battery');

function createBatterySession({devices,send,emit,setTimeoutFn=setTimeout,setIntervalFn=setInterval,clearTimeoutFn=clearTimeout,clearIntervalFn=clearInterval}){
 const state={m4:null,kb6:null};
 let queryTimer=null,pollTimer=null,started=false;
 function publish(){emit({type:'battery',message:formatBatteryStatus(state),devices:structuredClone(state)});}
 function poll(){for(const device of devices){try{send(device,encodeBatteryQuery());}catch(error){emit({type:'status',message:`${device.identity.model} 电量查询失败：${error.message}`});}}}
 function start(){
  if(started)return;
  started=true;
  for(const device of devices){try{send(device,encodeBatteryOpen());}catch(error){emit({type:'status',message:`${device.identity.model} 电量初始化失败：${error.message}`});}}
  queryTimer=setTimeoutFn(()=>{queryTimer=null;if(started)poll();},200);
  pollTimer=setIntervalFn(()=>{if(started)poll();},300000);
  queryTimer?.unref?.();pollTimer?.unref?.();
 }
 function handleReport(device,report){
  const key=device===devices.find(x=>x.key==='m4')?'m4':device===devices.find(x=>x.key==='kb6')?'kb6':null;
  if(!key)return false;
  const reading=parseBatteryReport(report);
  if(!reading)return false;
  state[key]=mergeBatteryReading(state[key],reading);
  publish();
  return true;
 }
 function stop(){
  if(!started)return;
  started=false;
  if(queryTimer!==null)clearTimeoutFn(queryTimer);
  if(pollTimer!==null)clearIntervalFn(pollTimer);
  queryTimer=null;pollTimer=null;
 }
 return {start,stop,handleReport,state};
}
module.exports={createBatterySession};
