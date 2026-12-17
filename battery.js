const HEADER=[5,255,241,254,192];
const QUERY_COMMAND=12;
const OPEN_COMMAND=1;
function encodeBatteryOpen(){return Buffer.from([...HEADER,OPEN_COMMAND,0,239]);}
function decodeConnectionMode(value){
 const modeKind=value&15,connectionKind=value>>>4;
 if(modeKind===2){if(connectionKind===4)return 2;if(connectionKind===2)return 0;if(connectionKind===1)return 1;}
 if(modeKind===0){if(connectionKind===2)return 0;if(connectionKind===1)return 1;}
 if(modeKind===1)return 2;
 return null;
}
function encodeBatteryQuery(){return Buffer.from([...HEADER,QUERY_COMMAND,0,239]);}
function parseBatteryReport(report){
 if(!report)return null;
 const b=Buffer.from(report);
 if(b.length<9||!HEADER.every((value,index)=>b[index]===value))return null;
 const command=b[5],length=b[6],data=b.subarray(7,7+length);
 if(data.length!==length||b[7+length]!==239)return null;
 if(command===156){
  if(length<11)return null;
  const connectionMode=decodeConnectionMode(data[0]);
  if(connectionMode===null)return null;
  const rawPercent=data[3];
  if(rawPercent>100)return null;
  const percent=connectionMode===2?100:rawPercent;
  return {percent,rawPercent,charging:null,connectionMode,source:'device-state'};
 }
 if(command===111){
  if(length!==1||data[0]>100)return null;
  return {percent:data[0],charging:null,source:'battery'};
 }
 if(command===208){
  if(length!==2||data[0]>1||data[1]>100)return null;
  return {percent:data[1],charging:data[0]===0,source:'charge-state'};
 }
 return null;
}
function mergeBatteryReading(previous,reading){
 if(!reading)return null;
 return {...previous,...reading,charging:reading.charging===null?(previous?.charging??null):reading.charging};
}
function formatBatteryStatus(state){
 const describe=(label,device)=>{
  if(!device)return `${label} 未连接`;
  const charge=device.charging===true?'充电中':device.charging===false?'未充电':'充电状态未知';
  return `${label} ${device.percent}%（${charge}）`;
 };
 if(!state?.m4&&!state?.kb6)return '设备电量暂不可用';
 return `${describe('M4',state.m4)} · ${describe('KB6',state.kb6)}`;
}
module.exports={encodeBatteryOpen,encodeBatteryQuery,parseBatteryReport,decodeConnectionMode,mergeBatteryReading,formatBatteryStatus};
