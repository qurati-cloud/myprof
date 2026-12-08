import test from 'node:test';import assert from 'node:assert/strict';import {applyRoom} from './room.mjs';
const h={id:'h',product:'wamdah',canHost:true},g={id:'g',product:'wamdah',canHost:true},o={id:'o',product:'wamdah',canHost:true},now=1000,id='record-123456789012';
for(const mode of ['individual','group'])test(mode+' recording requires unanimous consent, supports withdrawal and invalidates changed client',()=>{
 let s=applyRoom(null,h,'create',{mode},now).state;const run=(a,action,data={})=>applyRoom(s,a,action,data,now);const put=(a,action,data={})=>{const r=run(a,action,data);assert.equal(r.status,200);s=r.state;return r.body};const rec=(a,op)=>({op,id,client:a.id.repeat(16)});
 put(g,'join');put(h,'admit',{target:g.id});for(const a of [h,g])put(a,'connect',{client:a.id.repeat(16)});
 assert.equal(run(g,'recording',rec(g,'request')).status,403);put(h,'recording',rec(h,'request'));assert.equal(run(h,'recording',rec(h,'start')).status,409);
 assert.equal(run(g,'poll').body.recording.consented,false);assert.equal(run(o,'recording',rec(o,'consent')).status,403);put(g,'recording',rec(g,'consent'));put(h,'recording',rec(h,'start'));assert.equal(run(g,'poll').body.recording.phase,'active');
 put(g,'recording',rec(g,'stop'));assert.equal(run(h,'poll').body.recording,null);
 put(h,'recording',rec(h,'request'));put(g,'recording',rec(g,'consent'));put(h,'recording',rec(h,'start'));put(g,'connect',{client:'z'.repeat(16)});assert.equal(run(h,'poll').body.recording,null);
});
