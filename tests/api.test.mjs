import {test} from 'node:test';
import assert from 'node:assert/strict';
const base=process.env.TEST_BASE_URL;
test('deployed API reaches database without exposing private records',{skip:!base},async()=>{const r=await fetch(base+'/api/platform');assert.equal(r.status,200);const data=await r.json();assert.equal(data.user,null);assert.equal(data.admin,false);for(const key of ['workers','profiles','documents','assignments','applications'])assert.deepEqual(data[key],[]);assert.equal(data.paymentDetails,'');assert.equal(typeof data.stats.jobs,'number');assert.equal(typeof data.contactPhone,'string');});
test('anonymous mutation is rejected',{skip:!base},async()=>{const r=await fetch(base+'/api/platform',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({action:'pay',id:'00000000-0000-0000-0000-000000000000',reference:'test'})});assert.equal(r.status,401);});
test('cross origin mutation is rejected',{skip:!base},async()=>{const r=await fetch(base+'/api/platform',{method:'POST',headers:{Origin:'https://untrusted.example','Content-Type':'application/json'},body:JSON.stringify({action:'verify'})});assert.equal(r.status,403);});
test('private documents require authentication',{skip:!base},async()=>{const r=await fetch(base+'/api/files/00000000-0000-0000-0000-000000000000');assert.equal(r.status,401);});
