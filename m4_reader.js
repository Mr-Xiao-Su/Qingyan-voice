const {parseVoiceKey,parseRawPcm,START,STOP}=require('./capture');
const IDENTITY_MODELS=new Set(['MiMouse M4 AI','咪鼠AI鼠标 M4AI']);
function createAuthenticatedReader({handle,identity,onComplete}){
 if(!handle||typeof handle.write!=='function'||typeof onComplete!=='function')throw new TypeError('handle and onComplete required');
 let active=false,chunks=[];
 function finish(){if(!active)return;active=false;write(STOP);const pcm=Buffer.concat(chunks);chunks=[];onComplete(pcm);}
 function write(frame){const n=handle.write([...frame]);if(!(n===true||Number.isInteger(n)&&n>0))throw new Error('M4 HID write failed');}
 return Object.freeze({
  startManual(){
   if(!IDENTITY_MODELS.has(identity?.model))return 'unauthenticated';
   if(active)return 'already-active';
   chunks=[];write(START);active=true;return 'started';
  },
  stopManual(){if(!active)return 'idle';finish();return 'stopped';},
  handleReport(report){
   if(!IDENTITY_MODELS.has(identity?.model))return 'unauthenticated';
   const b=Buffer.from(report);const key=parseVoiceKey(b);
   if(key==='down'&&!active){chunks=[];write(START);active=true;return 'started';}
   if(key==='up'&&active){finish();return 'stopped';}
   if(active){const pcm=parseRawPcm(b);if(pcm){chunks.push(Buffer.from(pcm));return 'audio';}}
   return 'ignored';
  },
  cancel(){if(active)finish();},
  get active(){return active;},
 });
}
module.exports={createAuthenticatedReader,IDENTITY_MODELS};
