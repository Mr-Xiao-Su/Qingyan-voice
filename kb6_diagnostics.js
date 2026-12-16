function createReportShapeSummary(maxShapes=6) {
  const counts=new Map();let count=0;
  return {
    add(report) {
      if(!report||!Number.isInteger(report.length)||report.length<1)return;
      count++;
      const bytes=Buffer.from(report);
      const header=bytes.subarray(0,2).toString('hex').match(/.{2}/g)?.join(' ')||'';
      const key=`${bytes.length}|${header}`;
      counts.set(key,(counts.get(key)||0)+1);
    },
    get count(){return count;},
    shapes(){return [...counts.entries()].sort((a,b)=>a[0].localeCompare(b[0])).slice(0,maxShapes).map(([key,value])=>{const [length,header]=key.split('|');return {length:Number(length),header,count:value};});},
  };
}
function formatShortRecordingDiagnostics({startedAt,stoppedAt,reports,sbcReports,audioCandidates,decodedFrames,pcmBytes,shapes}) {
  const duration = Math.max(0, Number(stoppedAt) - Number(startedAt));
  const seconds = Number.isFinite(duration) ? (duration / 1000).toFixed(2) : '0.00';
  const count = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  const shapeText=Array.isArray(shapes)?shapes.slice(0,6).map(x=>`长度${count(x.length)}头${String(x.header||'').slice(0,5)}×${count(x.count)}`).join('；'):'';
  return `时长${seconds}秒，HID报告${count(reports)}，SBC报告${count(sbcReports??audioCandidates)}，解码帧${count(decodedFrames)}，PCM ${count(pcmBytes)}字节${shapeText?`；报文形态：${shapeText}`:''}`;
}
module.exports={createReportShapeSummary,formatShortRecordingDiagnostics};
