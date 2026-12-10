import test from 'node:test';import assert from 'node:assert/strict';import {cleanGuestName,guestStorage,GUEST_HOURLY_LIMIT} from './wamdah-guest.mjs';
test('guest names are cleaned and bounded',()=>{
 assert.equal(cleanGuestName('  سارة   أحمد '),'سارة أحمد');assert.equal(cleanGuestName('<b>علي</b>'),'bعلي/b');
 assert.equal(cleanGuestName('‮أنس'),'أنس');assert.equal(cleanGuestName('ا'),'');assert.equal(cleanGuestName('x'.repeat(41)),'');assert.equal(cleanGuestName(5),'');
});
test('guest sessions expire and creation is rate limited per address',async()=>{
 const m=new Map();let alarm;const st={get:async k=>m.get(k),put:async(k,v)=>m.set(k,v),setAlarm:async t=>{alarm=t}};
 assert.equal((await guestStorage(st,{action:'guest-get',now:1})).status,401);
 await guestStorage(st,{action:'guest-put',guest:{id:'g',name:'سارة',room:'r',expires:100}});assert.equal(alarm,100);
 assert.equal((await (await guestStorage(st,{action:'guest-get',now:50})).json()).name,'سارة');
 assert.equal((await guestStorage(st,{action:'guest-get',now:100})).status,401);
 const rate=new Map(),rs={get:async k=>rate.get(k),put:async(k,v)=>rate.set(k,v)};
 for(let i=0;i<GUEST_HOURLY_LIMIT;i++)assert.equal((await guestStorage(rs,{action:'guest-rate',now:10})).status,200);
 assert.equal((await guestStorage(rs,{action:'guest-rate',now:10})).status,429);
 assert.equal((await guestStorage(rs,{action:'guest-rate',now:3600000+10})).status,200,'limit resets each hour');
 assert.equal(await guestStorage(rs,{action:'other'}),null);
});
