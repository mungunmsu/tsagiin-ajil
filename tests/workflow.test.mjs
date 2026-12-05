import {test} from 'node:test';
import assert from 'node:assert/strict';
import {splitPay,nextStatus} from '../lib/workflow.mjs';
test('pay preserves every tugrik and takes ten percent rounded down',()=>{assert.deepEqual(splitPay(100000),{gross:100000,fee:10000,net:90000});for(const amount of [1000,1001,99999,10000000]){const p=splitPay(amount);assert.equal(p.net+p.fee,amount);assert.equal(p.fee,Math.floor(amount/10));}});
test('rejects invalid money',()=>{for(const amount of [-1,0,999,10000001,1000.5,NaN,Infinity])assert.throws(()=>splitPay(amount));});
test('worker cannot authorize payout and transitions cannot repeat',()=>{assert.equal(nextStatus('selected','worker'),'submitted');assert.equal(nextStatus('submitted','employer'),'approved');assert.equal(nextStatus('approved','admin'),'paid');for(const [status,role] of [['selected','admin'],['submitted','worker'],['approved','worker'],['paid','admin'],['selected','employer']])assert.throws(()=>nextStatus(status,role));});
