import test from 'node:test';import assert from 'node:assert/strict';
import {applyRoom} from './room.mjs';import {PERMANENT_TTL} from './group.mjs';import {lessonStorage,MAX_LESSONS} from './lessons.mjs';import {MeetRoom,writeRoom} from './object.mjs';
const DAY=86400000,now=1_000_000_000;
const host={id:'h',name:'المضيف',product:'wamdah',canHost:true},guest={id:'g',name:'ضيف',product:'wamdah',canHost:false},other={id:'o',product:'wamdah'};
const run=(s,a,action,d={},t=now)=>applyRoom(s,a,action,d,t);
const stroke={id:'stroke-1',color:'#123456',width:4,points:[[1,2],[3,4]]};
function permanentRoom(){let s=run(null,host,'create',{mode:'group',permanent:true}).state;s=run(s,host,'connect',{client:'h'.repeat(16)}).state;s=run(s,guest,'join').state;s=run(s,host,'admit',{target:'g'}).state;return run(s,guest,'connect',{client:'g'.repeat(16)}).state}
test('permanent rooms are Wamdah group rooms only',()=>{
 assert.equal(run(null,host,'create',{mode:'individual',permanent:true}).status,400);
 assert.equal(run(null,{...host,product:'myprof'},'create',{mode:'group',permanent:true}).status,400);
 assert.equal(run(null,host,'create',{mode:'group',permanent:'yes'}).status,400);
 const s=run(null,host,'create',{mode:'group',permanent:true}).state;assert.equal(s.permanent,true);assert.equal(s.expires,now+PERMANENT_TTL);
 assert.equal(run(null,host,'create',{mode:'group'}).state.permanent,undefined);
});
test('ending a permanent session keeps board and link, resets people and chat, and lets participants return',()=>{
 let s=permanentRoom();assert.equal(s.members.length,2);
 s=run(s,host,'board',{op:'add',stroke}).state;s=run(s,guest,'chat',{id:'c1',text:'السلام عليكم'}).state;assert.equal(s.chat.length,1);
 assert.equal(run(s,guest,'end').status,403);
 let r=run(s,host,'end');assert.equal(r.status,200);assert.deepEqual(r.body,{status:'ended',permanent:true});s=r.state;
 assert.equal(s.ended,false);assert.equal(s.members.length,1);assert.equal(s.members[0].id,'h');assert.equal(s.members[0].client,null);assert.equal(s.chat.length,0);assert.equal(s.board.length,1);
 assert.deepEqual(run(s,guest,'poll').body,{status:'ended'},'former participant is told the session ended');
 assert.equal(run(s,other,'poll').status,403);
 s=run(s,host,'connect',{client:'H'.repeat(16)}).state;const p=run(s,host,'poll',{client:'H'.repeat(16)});assert.equal(p.body.status,'admitted');assert.equal(p.body.board.length,1,'board survives the session');
 r=run(s,guest,'join');assert.equal(r.body.status,'waiting');s=r.state;assert.ok(!s.previous.includes('g'));s=run(s,host,'admit',{target:'g'}).state;assert.equal(run(s,guest,'poll').body.status,'admitted');
});
test('closing a permanent room ends it for good and shortens retention',()=>{
 let s=permanentRoom();const r=run(s,host,'end',{close:true});assert.deepEqual(r.body,{status:'ended'});s=r.state;
 assert.equal(s.ended,true);assert.equal(s.permanent,false);assert.ok(s.expires<=now+DAY);
});
test('host activity extends retention at most once a day; others never extend it',()=>{
 let s=permanentRoom();const later=now+5*DAY;
 assert.equal(run(s,guest,'poll',{},later).changed,false);
 let r=run(s,host,'poll',{},later);assert.equal(r.changed,true);assert.equal(r.state.expires,later+PERMANENT_TTL);s=r.state;
 assert.equal(run(s,host,'poll',{},later+3600000).changed,false);
 assert.equal(run(s,host,'poll',{},later+PERMANENT_TTL-1).status,200);assert.equal(run(permanentRoom(),host,'poll',{},now+PERMANENT_TTL+1).status,404,'unused for 90 days: room is gone');
});
test('alarm reschedules a permanent room still in use and deletes expired rooms',async()=>{
 const m=new Map();let alarm=null,deleted=false;const storage={get:async k=>m.get(k),put:async(k,v)=>m.set(k,v),delete:async k=>m.delete(k),setAlarm:async t=>{alarm=t},deleteAll:async()=>{deleted=true;m.clear()}};
 const later=Date.now()+DAY;await writeRoom(storage,{permanent:true,expires:later});const room=new MeetRoom({storage});await room.alarm();assert.equal(alarm,later);assert.equal(deleted,false);
 await writeRoom(storage,{permanent:true,expires:Date.now()-1});await room.alarm();assert.equal(deleted,true);
 await writeRoom(storage,{expires:later});deleted=false;await room.alarm();assert.equal(deleted,true,'temporary rooms are always deleted');
});
function memoryStorage(){const m=new Map();return {m,get:async k=>Array.isArray(k)?new Map(k.filter(x=>m.has(x)).map(x=>[x,m.get(x)])):m.get(k),put:async(k,v)=>{if(typeof k==='object')for(const [a,b] of Object.entries(k))m.set(a,b);else m.set(k,v)},delete:async k=>{for(const x of [k].flat())m.delete(x)}}}
const call=async(st,payload)=>{const r=await lessonStorage(st,payload);return {status:r.status,body:await r.json()}};
test('lesson library stores, replaces, lists, reopens and deletes archives with limits',async()=>{
 const st=memoryStorage(),id='a'.repeat(43),big='ن'.repeat(60000);
 const archive={version:1,product:'wamdah',pages:[{background:null,board:[stroke]},{background:null,board:[{type:'text',id:'t',text:big,direction:'rtl',size:30,x:1,y:1,color:'#000000'}]}]};
 assert.equal((await call(st,{action:'lesson-save',lesson:{id,title:' ',archive}})).status,400);
 assert.equal((await call(st,{action:'lesson-save',lesson:{id:'../x',title:'درس',archive}})).status,400);
 let r=await call(st,{action:'lesson-save',lesson:{id,title:'درس النون الساكنة',archive},now:5});assert.equal(r.status,200);assert.equal(r.body.lesson.pages,2);assert.equal(r.body.lesson.key,undefined);
 const firstKeys=[...st.m.keys()].filter(k=>k.startsWith('lesson-part:'));assert.ok(firstKeys.length>2,'large archives are chunked');
 r=await call(st,{action:'lesson-get',id});assert.deepEqual(r.body.archive,archive);assert.equal(r.body.title,'درس النون الساكنة');
 r=await call(st,{action:'lesson-save',lesson:{id,title:'نسخة محدثة',archive:{...archive,pages:[archive.pages[0]]}},now:6});assert.equal(r.status,200);
 assert.ok(firstKeys.every(k=>!st.m.has(k)),'replaced chunks are removed');
 r=await call(st,{action:'lesson-list'});assert.equal(r.body.lessons.length,1);assert.equal(r.body.lessons[0].title,'نسخة محدثة');assert.equal(r.body.lessons[0].chunks,undefined);assert.equal(r.body.limit,MAX_LESSONS);
 for(let i=1;i<MAX_LESSONS;i++)assert.equal((await call(st,{action:'lesson-save',lesson:{id:String(i).padStart(22,'x'),title:'درس '+i,archive}})).status,200);
 assert.equal((await call(st,{action:'lesson-save',lesson:{id:'z'.repeat(22),title:'زائد',archive}})).status,409);
 assert.equal((await call(st,{action:'lesson-save',lesson:{id:'y'.repeat(22),title:'كبير',archive:{pages:['x'.repeat(4000001)]}}})).status,413);
 assert.equal((await call(st,{action:'lesson-delete',id})).status,200);assert.equal((await call(st,{action:'lesson-get',id})).status,404);
 assert.equal([...st.m.keys()].filter(k=>k.startsWith('lesson-part:'+id)).length,0);
 assert.equal((await call(st,{action:'lesson-delete',id})).status,404);
});
