const crypto=require('node:crypto');
const {encodeIdentityFrame,expectedReply,parseIdentityReply}=require('./identity');
const HEARTBEAT=[5,255,241,254,192,5,0,239];
const HEARTBEAT_ACK=[5,255,241,254,192,0x68,1,0,239];
function authenticateReceiver(handle,{nonce=crypto.randomBytes(32),timeoutMs=1500,intervalMs=40,clock=Date,setTimer=setTimeout,clearTimer=clearTimeout}={}){
 if(!handle||typeof handle.write!=='function'||typeof handle.readTimeout!=='function')throw new TypeError('HID handle must support write and readTimeout');
 const challenge=encodeIdentityFrame(nonce),expected=expectedReply(nonce),deadline=clock.now()+timeoutMs;
 let phase='heartbeat',lastWrite=0;
 while(clock.now()<deadline){
  let report;
  try{report=handle.readTimeout(Math.min(20,Math.max(0,deadline-clock.now())));}catch(e){throw new Error('HID read failed: '+e.message);}
  if(report?.length){
   const b=Buffer.from(report);
   if(phase==='heartbeat'&&b.length>=HEARTBEAT_ACK.length&&b.subarray(0,9).equals(Buffer.from(HEARTBEAT_ACK))){phase='identity';lastWrite=0;}
   else if(phase==='identity'){
    const identity=parseIdentityReply(b,expected);
    if(identity)return identity;
   }
  }
  const now=clock.now();
  if(phase==='heartbeat'&&now-lastWrite>=intervalMs){writeChecked(handle,HEARTBEAT);lastWrite=now;}
  else if(phase==='identity'&&now-lastWrite>=intervalMs){writeChecked(handle,challenge);lastWrite=now;}
 }
 throw new Error('M4 receiver identity authentication timed out');
}
function writeChecked(handle,frame){const n=handle.write([...frame]);if(!(n===true||Number.isInteger(n)&&n>0))throw new Error('HID command write failed');}
module.exports={HEARTBEAT,HEARTBEAT_ACK,authenticateReceiver,writeChecked};
