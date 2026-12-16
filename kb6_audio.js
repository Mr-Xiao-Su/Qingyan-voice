const PCM_REPORT_ID=0x1c;
const PCM_PAYLOAD_START=2;
const PCM_PAYLOAD_END=58;
function decodeKb6PcmReport(report){
  if((!Buffer.isBuffer(report)&&!ArrayBuffer.isView(report))||report.length!==64)return null;
  const bytes=Buffer.from(report);
  if(bytes[0]!==PCM_REPORT_ID)return null;
  return Buffer.from(bytes.subarray(PCM_PAYLOAD_START,PCM_PAYLOAD_END));
}
module.exports={PCM_REPORT_ID,PCM_PAYLOAD_START,PCM_PAYLOAD_END,decodeKb6PcmReport};
