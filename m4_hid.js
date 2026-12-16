const hid = require('node-hid');

function findM4VoiceEndpoint(devices = hid.devices()) {
  return devices.find(d =>
    d.vendorId === 0x248a && d.productId === 0x8100 && d.interface === 1
    && d.usagePage === 0xff12 && d.usage === 0xff12 && typeof d.path === 'string'
  ) || null;
}

function findMiMouseVoiceEndpoints(devices = hid.devices()) {
  const seen = new Set();
  return devices.filter(d => {
    if (d.vendorId !== 0x248a || d.productId !== 0x8100 || d.interface !== 1
      || d.usagePage !== 0xff12 || d.usage !== 0xff12 || typeof d.path !== 'string') return false;
    if (seen.has(d.path)) return false;
    seen.add(d.path);
    return true;
  });
}

function openMiMouseVoiceEndpoints() {
  const result = [];
  for (const entry of findMiMouseVoiceEndpoints()) {
    try { result.push({ entry, handle: new hid.HID(entry.path), identity: null }); }
    catch (_) { /* Skip interfaces which are busy or cannot be opened. */ }
  }
  if (!result.length) throw new Error('MiMouse voice HID endpoint not found');
  return result;
}

function openM4VoiceEndpoint() {
  const entry = findM4VoiceEndpoint();
  if (!entry) throw new Error('M4 receiver voice HID endpoint not found');
  return { entry, handle: new hid.HID(entry.path) };
}

module.exports = { findM4VoiceEndpoint, findMiMouseVoiceEndpoints, openM4VoiceEndpoint, openMiMouseVoiceEndpoints };
