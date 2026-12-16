const test = require('node:test');
const assert = require('node:assert/strict');
const { startSession } = require('../session');

test('initializes M4 HID session before listening and sends heartbeat', () => {
  const writes = [];
  let tick;
  const session = startSession(frame => { writes.push([...frame]); return 8; }, cb => { tick = cb; return { unref() {} }; }, () => {});
  assert.deepEqual(writes, [[5,255,241,254,192,1,0,239], [5,255,241,254,192,5,0,239]]);
  tick();
  assert.deepEqual(writes[2], [5,255,241,254,192,5,0,239]);
  session.close();
});

test('stops heartbeat timer when session closes', () => {
  let cleared = false;
  const session = startSession(() => 8, () => ({ unref() {} }), () => { cleared = true; });
  session.close();
  assert.equal(cleared, true);
});
