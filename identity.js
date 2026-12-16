const crypto=require('node:crypto');
const VERIFY=0x0f;
function normalize(bytes){return Buffer.isBuffer(bytes)||ArrayBuffer.isView(bytes)||Array.isArray(bytes)?Buffer.from(bytes):null;}
function expectedReply(nonce){
 const b=normalize(nonce);if(!b||b.length!==32)throw new TypeError('nonce must be 32 bytes');
 const first=(b[7]+2)%32;const seventeenth=(b[17]+2)%32;let second=seventeenth>2?(b[8]+2)%32:3;if(second<2)second=3;const sourceBegin=first%second;const pattern='MiMouse';const patternBegin=(b[23]%32)%pattern.length;
 return Buffer.from(Array.from({length:32},(_,i)=>pattern.charCodeAt((patternBegin+i)%pattern.length)^b[(sourceBegin+i)%32]));
}
function encodeIdentityFrame(nonce){const b=normalize(nonce);if(!b||b.length!==32)throw new TypeError('nonce must be 32 bytes');return Buffer.from([5,255,241,254,192,VERIFY,32,...b,239]);}
function parseIdentityReply(report,expected){
 const b=normalize(report),x=normalize(expected);if(!b||!x||x.length!==32||b[0]!==5)return null;
 const index=b[1]===254?2:b[1]===255&&b[2]===241&&b[3]===254?4:-1;if(index<0||b[index]!==192)return null;
 const command=b[index+1],length=b[index+2];if((length!==32&&length!==35)||b[index+3+length]!==239)return null;
 if (!crypto.timingSafeEqual(b.subarray(index+3,index+35),x)) return null;
 const familySubtype=length===35?b[index+35]:null;
 if(command===0xc0 && length===35 && [0x08,0x0f].includes(familySubtype))
   return Object.freeze({model:'咪鼠AI鼠标 M4AI',command,connection:'receiver'});
 const model=({176:'MiMouse M4 AI',181:'MiMouse M4 AI',190:'MiMouse M4 AI',163:'MiMouse M4',165:'MiMouse M4 Pro',196:'MiMouse KB6 AI'})[command];
 if(!model)return null;
 return Object.freeze({model,command,category:model==='MiMouse KB6 AI'?'keyboard':'mouse',connection:'receiver'});
}
module.exports={VERIFY,expectedReply,encodeIdentityFrame,parseIdentityReply};
