const {Worker}=require('node:worker_threads');
const path=require('node:path');
const readline=require('node:readline');
const worker=new Worker(path.join(__dirname,'m4_reader_worker_v2.js'),{workerData:{modelDir:path.join(__dirname,'model')}});
const input=readline.createInterface({input:process.stdin});
function emit(event){process.stdout.write(JSON.stringify(event)+'\n');}
worker.on('message',emit);
worker.on('error',e=>emit({type:'error',message:e.message}));
worker.on('exit',code=>{if(code!==0)emit({type:'error',message:`语音服务退出，代码 ${code}`});input.close();process.exit(code||0);});
input.on('line',line=>{let m;try{m=JSON.parse(line)}catch{return;}if(m?.type==='toggle')worker.postMessage({type:'toggle'});if(m?.type==='quit')worker.postMessage({type:'quit'});});
emit({type:'starting'});
