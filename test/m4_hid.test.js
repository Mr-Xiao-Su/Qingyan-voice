const test=require('node:test');
const assert=require('node:assert/strict');
const {findM4VoiceEndpoint}=require('../m4_hid');

test('selects only the authenticated M4 proprietary voice HID collection',()=>{
 const devices=[
  {vendorId:0x248a,productId:0x8100,interface:0,usagePage:1,usage:6,path:'keyboard'},
  {vendorId:0x248a,productId:0x8100,interface:1,usagePage:1,usage:2,path:'mouse'},
  {vendorId:0x248a,productId:0x8100,interface:1,usagePage:0xff12,usage:0xff12,path:'voice'},
  {vendorId:0x248a,productId:0x8100,interface:1,usagePage:0xc,usage:1,path:'consumer'},
  {vendorId:0x1234,productId:0x5678,interface:1,usagePage:0xff12,usage:0xff12,path:'other'},
 ];
 assert.equal(findM4VoiceEndpoint(devices).path,'voice');
});

test('returns null if the proprietary voice endpoint is not present',()=>{
 assert.equal(findM4VoiceEndpoint([]),null);
});
