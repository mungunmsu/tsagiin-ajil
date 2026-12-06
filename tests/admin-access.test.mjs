import test from 'node:test';
import assert from 'node:assert/strict';
import {hasAdminAccess} from '../lib/admin-access.mjs';
const config={ids:'owner-id',emails:'owner@example.com'};
test('only the explicitly granted account ID receives an ID-based grant',()=>{
 assert.equal(hasAdminAccess({id:'owner-id',emailVerified:false},config),true);
 assert.equal(hasAdminAccess({id:'other-id',name:'Owner',email:'owner@example.com',emailVerified:false},config),false);
 assert.equal(hasAdminAccess(null,config),false);
});
test('email-based grants still require verified email ownership',()=>{
 assert.equal(hasAdminAccess({email:'OWNER@example.com',emailVerified:true},config),true);
 assert.equal(hasAdminAccess({email:'other@example.com',emailVerified:true},config),false);
 assert.equal(hasAdminAccess({email:'owner@example.com'},config),false);
});
test('missing allowlists never grant access, including blank IDs',()=>{
 assert.equal(hasAdminAccess({id:'',email:'',emailVerified:true}),false);
 assert.equal(hasAdminAccess({id:'owner-id',email:'owner@example.com',emailVerified:true}),false);
});
