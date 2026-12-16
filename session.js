const INIT = Object.freeze([5,255,241,254,192,1,0,239]);
const HEARTBEAT = Object.freeze([5,255,241,254,192,5,0,239]);
function startSession(write, setTimer=setInterval, clearTimer=clearInterval) {
  if (typeof write !== 'function') throw new TypeError('write must be a function');
  const initResult = write(INIT);
  if (!(initResult === true || Number.isInteger(initResult) && initResult > 0)) throw new Error('M4 session init write failed');
  const beat = () => {
    const result = write(HEARTBEAT);
    if (!(result === true || Number.isInteger(result) && result > 0)) throw new Error('M4 heartbeat write failed');
  };
  beat();
  const timer = setTimer(beat, 1000);
  timer?.unref?.();
  let closed = false;
  return Object.freeze({close(){if(closed)return;closed=true;clearTimer(timer);}});
}
module.exports={INIT,HEARTBEAT,startSession};
