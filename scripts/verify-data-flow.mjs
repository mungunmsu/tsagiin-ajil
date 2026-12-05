import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {neon} from '@neondatabase/serverless';
import {schemaStatements} from '../lib/schema.mjs';
import {chooseWorker,finishWork,reviewWork,recordPayout} from '../lib/workflow-queries.mjs';
import {splitPay} from '../lib/workflow.mjs';
if(!process.env.DATABASE_URL)throw new Error('DATABASE_URL is required for data verification');
const q=neon(process.env.DATABASE_URL);await q.transaction(schemaStatements(q));
const suffix=randomUUID(),worker='__qa_worker_'+suffix,employer='__qa_employer_'+suffix,wrong='__qa_other_'+suffix,job=randomUUID(),application=randomUUID(),assignment=randomUUID();
// Everything below is one transaction: failed assertions roll back; successful checks delete only these fixture IDs before commit.
const results=await q.transaction([
 q`INSERT INTO profiles(id,email,name,role,phone,bank,account,verified,available,profession,work_locations,available_days) VALUES(${worker},'qa-worker@example.invalid','QA fixture worker','worker','00000000','QA TEST BANK','QA TEST ACCOUNT',true,true,'Өрлөгчин','QA test area',ARRAY['Даваа'])`,
 q`INSERT INTO profiles(id,email,name,role,phone) VALUES(${employer},'qa-employer@example.invalid','QA fixture employer','employer','00000000')`,
 q`INSERT INTO jobs(id,employer_id,title,description,category,location,starts_at,hours,pay) VALUES(${job},${employer},'QA transaction fixture','Not a public job; removed before commit','Өрлөгчин','QA test area',now()+interval '1 day',4,100000)`,
 q`INSERT INTO applications(id,job_id,worker_id) VALUES(${application},${job},${worker})`,
 chooseWorker(q,employer,application,assignment),
 q`SELECT 1/(CASE WHEN NOT EXISTS(SELECT 1 FROM assignments WHERE job_id=${job}) THEN 1 ELSE 0 END) AS unfunded_blocked`,
 q`UPDATE jobs SET funding='confirmed' WHERE id=${job}`,
 chooseWorker(q,employer,application,assignment),
 chooseWorker(q,employer,application,randomUUID()),
 finishWork(q,wrong,assignment),
 recordPayout(q,assignment,'QA EARLY PAYMENT'),
 finishWork(q,worker,assignment),
 reviewWork(q,wrong,assignment,5,'QA WRONG EMPLOYER'),
 reviewWork(q,employer,assignment,5,'QA completed job'),
 q`UPDATE profiles SET account='QA CHANGED ACCOUNT' WHERE id=${worker}`,
 q`SELECT 1/(CASE WHEN (SELECT payout_account FROM assignments WHERE id=${assignment})='QA TEST ACCOUNT' THEN 1 ELSE 0 END) AS snapshot_preserved`,
 recordPayout(q,assignment,'QA PAYOUT REFERENCE'),
 recordPayout(q,assignment,'QA DUPLICATE'),
 q`SELECT 1/(CASE WHEN EXISTS(SELECT 1 FROM assignments a JOIN jobs j ON j.id=a.job_id WHERE a.id=${assignment} AND a.status='paid' AND a.rating=5 AND a.payout_ref='QA PAYOUT REFERENCE' AND a.paid_at IS NOT NULL AND j.status='closed') THEN 1 ELSE 0 END) AS completed`,
 q`DELETE FROM assignments WHERE id=${assignment}`,
 q`DELETE FROM applications WHERE id=${application}`,
 q`DELETE FROM jobs WHERE id=${job}`,
 q`DELETE FROM profiles WHERE id IN(${worker},${employer})`
]);
assert.equal(results[4].length,0,'unfunded selection must fail');assert.equal(results[7].length,1,'funded selection succeeds');assert.equal(results[8].length,0,'duplicate selection must fail');assert.equal(results[9].length,0,'other worker cannot finish');assert.equal(results[10].length,0,'payout before approval must fail');assert.equal(results[11].length,1,'worker submits');assert.equal(results[12].length,0,'other employer cannot approve');assert.equal(results[13].length,1,'employer approves');assert.equal(results[16].length,1,'approved payout succeeds');assert.equal(results[17].length,0,'duplicate payout fails');assert.deepEqual(splitPay(100000),{gross:100000,fee:10000,net:90000});
console.log('DATA FLOW VERIFIED: funded selection, worker completion, employer rating, immutable payout account, 10% commission, duplicate payout protection. Fixture records removed atomically.');
