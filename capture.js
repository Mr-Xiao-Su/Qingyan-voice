const START = Buffer.from([5, 255, 241, 254, 192, 3, 0, 239]);
const STOP = Buffer.from([5, 255, 241, 254, 192, 4, 0, 239]);

function parseVoiceKey(report) {
  if (!Buffer.isBuffer(report) || report.length < 9 || report.length > 128 || report[0] !== 5) return null;
  const offset = report[1] === 254 ? 2
    : report[1] === 255 && report[2] === 241 && report[3] === 254 ? 4 : -1;
  if (offset < 0 || report[offset] !== 192 || report[offset + 1] !== 159
    || report[offset + 2] !== 1 || report[offset + 4] !== 239) return null;
  if (report[offset + 3] === 48) return 'down';
  if (report[offset + 3] === 57) return 'up';
  return null;
}

const MIN_CAPTURE_BYTES = 10240;
function isUsableRecording(pcm) {
  return Buffer.isBuffer(pcm) && pcm.length >= MIN_CAPTURE_BYTES && pcm.length % 2 === 0;
}
function parseRawPcm(report) {
  if (!Buffer.isBuffer(report) || report.length !== 64 || report[0] !== 28) return null;
  return report.subarray(2, 58);
}

function createCapture({ write, onComplete, maxMs = 30000 }) {
  if (typeof write !== 'function' || typeof onComplete !== 'function') throw new TypeError('callbacks required');
  let active = false;
  let closed = false;
  let timer = null;
  const chunks = [];
  const finish = () => {
    if (!active || closed) return;
    active = false;
    clearTimeout(timer);
    try { write(STOP); } catch { /* still return captured audio */ }
    const audio = Buffer.concat(chunks);
    chunks.length = 0;
    onComplete(audio);
  };
  return Object.freeze({
    start() {
      if (active || closed) return false;
      active = true;
      chunks.length = 0;
      try { write(START); } catch (error) { active = false; throw error; }
      timer = setTimeout(finish, maxMs);
      timer.unref?.();
      return true;
    },
    handleReport(report) {
      const key = parseVoiceKey(report);
      if (key === 'down') return this.start();
      if (key === 'up') { finish(); return true; }
      return this.feed(report);
    },
    feed(report) {
      if (!active || closed) return false;
      const pcm = parseRawPcm(report);
      if (!pcm) return false;
      chunks.push(Buffer.from(pcm));
      return true;
    },
    stop: finish,
    close() { if (closed) return; finish(); closed = true; clearTimeout(timer); },
    get active() { return active; },
  });
}

module.exports = { START, STOP, MIN_CAPTURE_BYTES, isUsableRecording, parseVoiceKey, parseRawPcm, createCapture };
