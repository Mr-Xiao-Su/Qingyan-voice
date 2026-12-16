const VOICE_KEY = 0x9f;
const VOICE_DOWN = 0x30;
const VOICE_UP = 0x39;

function parseNormalKeyboardVoiceKey(report) {
  if ((!Buffer.isBuffer(report) && !ArrayBuffer.isView(report)) || report.length < 9 || report.length > 128) return null;
  const bytes = Buffer.from(report);
  const offset = bytes[1] === 0xfe ? 2
    : bytes[1] === 0xff && bytes[2] === 0xf1 && bytes[3] === 0xfe ? 4 : -1;
  if (offset < 0 || bytes[0] !== 0x05 || bytes[offset] !== 0xc0
    || bytes[offset + 1] !== VOICE_KEY || bytes[offset + 2] !== 1 || bytes[offset + 4] !== 0xef) return null;
  if (bytes[offset + 3] === VOICE_DOWN) return Object.freeze({phase:'down'});
  if (bytes[offset + 3] === VOICE_UP) return Object.freeze({phase:'up'});
  return null;
}

module.exports={VOICE_KEY,VOICE_DOWN,VOICE_UP,parseNormalKeyboardVoiceKey};
