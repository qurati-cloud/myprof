import test from 'node:test';import assert from 'node:assert/strict';import {applyRoom} from './room.mjs';
const people=['a','b','c','d','e','f','g','h','i'].map(id=>({id,product:'wamdah',canHost:true}));const [h,b,c,d,e,f,g,j,k]=people;const now=1000;const run=(s,a,action,data={})=>applyRoom(s,a,action,data,now);const create=()=>run(null,h,'create',{mode:'group'}).state;function admit(s,a){s=run(s,a,'join').state;return run(s,h,'admit',{target:a.id}).state}const client=a=>a.id.repeat(16);
test('group admission capacity, waiting privacy, distinct write permissions and removal',()=>{let s=create();s=run(s,b,'join').state;s=run(s,c,'join').state;assert.deepEqual(run(s,b,'poll').body,{status:'waiting'});assert.equal(run(s,h,'poll').body.waitingList.length,2);assert.equal(run(s,b,'admit',{target:c.id}).status,403);s=run(s,h,'admit',{target:b.id}).state;s=run(s,h,'admit',{target:c.id}).state;s=admit(s,d);for(const a of [e,f,g,j])s=admit(s,a);assert.equal(s.members.length,8);assert.equal(run(s,k,'join').status,403);s=run(s,h,'permission',{target:b.id,enabled:true}).state;assert.equal(run(s,b,'poll').body.write,true);assert.equal(run(s,c,'poll').body.write,false);const stroke={id:'stroke',color:'#123456',width:4,points:[[2,3]]};s=run(s,b,'board',{op:'add',stroke}).state;assert.equal(run(s,c,'board',{op:'add',stroke}).status,403);assert.equal(run(s,h,'archive').body.pages[0].board.length,1);s=run(s,h,'kick',{target:b.id}).state;assert.equal(run(s,b,'poll').status,403);assert.equal(run(s,b,'join').status,403);assert.equal(run(s,c,'poll').body.members.length,7);s=admit(s,k);assert.equal(s.members.length,8)});
test('group signals target only one peer and fence stale clients',()=>{let s=admit(admit(create(),b),c);for(const a of [h,b,c])s=run(s,a,'connect',{client:client(a)}).state;const offer={target:c.id,client:client(b),pair:client(b)+'.'+client(c),kind:'offer',payload:{type:'offer',sdp:'test'}};s=run(s,b,'signal',offer).state;assert.equal(run(s,h,'poll').body.signals.length,0);assert.equal(run(s,c,'poll').body.signals[0].from,b.id);assert.equal(run(s,c,'signal',{...offer,target:b.id,client:client(c)}).status,403);s=run(s,c,'connect',{client:'z'.repeat(16)}).state;assert.equal(run(s,b,'signal',offer).body.error,'stale_connection');assert.equal(run(s,c,'poll').body.signals.length,0);s=run(s,c,'leave',{client:'z'.repeat(16)}).state;assert.equal(s.members.length,2)});
test('group chat distinguishes participants, no Wamdah group option on MyProf',()=>{let s=admit(admit(create(),b),c);s=run(s,b,'chat',{id:'m',text:'hello'}).state;s=run(s,c,'chat',{id:'m',text:'world'}).state;assert.equal(run(s,h,'poll').body.chat.length,2);assert.notEqual(s.chat[0].number,s.chat[1].number);assert.equal(run(s,e,'chat',{id:'m',text:'x'}).status,403);assert.notEqual(run(null,{...h,product:'myprof'},'create',{mode:'group'}).state.mode,'group')});

test('only host may mute or stop video; all restrictions persist for future admissions',()=>{
 let s=admit(admit(create(),b),c);
 assert.equal(run(s,b,'media-permission',{target:c.id,kind:'mic',enabled:false}).status,403);
 assert.equal(run(s,h,'media-permission',{target:h.id,kind:'mic',enabled:false}).status,404);
 assert.equal(run(s,h,'media-permission',{target:b.id,kind:'invalid',enabled:false}).status,400);
 s=run(s,h,'media-permission',{target:b.id,kind:'mic',enabled:false}).state;
 const member=(actor,target)=>run(s,actor,'poll').body.members.find(m=>m.id===target.id);
 assert.equal(member(b,b).micAllowed,false);assert.equal(member(c,b).micAllowed,false);assert.equal(member(c,c).micAllowed,true);
 s=run(s,h,'media-permission',{target:'all',kind:'video',enabled:false}).state;
 s=admit(s,d);assert.equal(member(d,d).videoAllowed,false);assert.equal(member(d,h).videoAllowed,true);
 s=run(s,h,'media-permission',{target:b.id,kind:'mic',enabled:true}).state;assert.equal(member(b,b).micAllowed,true);
 s=run(s,h,'media-permission',{target:'all',kind:'video',enabled:true}).state;assert.equal(member(d,d).videoAllowed,true);
});

test('screen and camera permissions are independent; hand requests and delegated moderation are scoped',()=>{
 let s=admit(admit(admit(create(),b),c),d);
 const poll=a=>run(s,a,'poll').body, get=a=>poll(h).members.find(m=>m.id===a.id);
 assert.equal(run(s,b,'cohost',{target:c.id,enabled:true}).status,403);
 s=run(s,h,'cohost',{target:b.id,enabled:true}).state;assert.equal(poll(b).moderator,true);
 assert.equal(run(s,b,'cohost',{target:c.id,enabled:true}).status,403);
 assert.equal(run(s,b,'end').status,403);
 assert.equal(run(s,b,'media-permission',{target:'all',kind:'mic',enabled:false}).status,403);
 s=run(s,b,'media-permission',{target:c.id,kind:'mic',enabled:false}).state;
 s=run(s,c,'hand',{kind:'speak',enabled:true}).state;assert.equal(get(c).requestSpeak,true);
 s=run(s,b,'hand-answer',{target:c.id,allow:true}).state;assert.equal(get(c).micAllowed,true);assert.equal(get(c).hand,false);
 s=run(s,h,'media-permission',{target:c.id,kind:'video',enabled:false}).state;assert.equal(get(c).screenAllowed,true);
 s=run(s,c,'connect',{client:client(c)}).state;
 assert.equal(run(s,c,'media-source',{source:'camera',client:client(c)}).status,403);
 s=run(s,c,'media-source',{source:'screen',client:client(c)}).state;assert.equal(get(c).videoSource,'screen');
 s=run(s,h,'media-permission',{target:c.id,kind:'screen',enabled:false}).state;assert.equal(get(c).videoSource,'none');
 assert.equal(run(s,c,'media-source',{source:'screen',client:client(c)}).status,403);
 s=run(s,h,'cohost',{target:b.id,enabled:false}).state;assert.equal(poll(b).moderator,false);
 assert.equal(run(s,b,'hand-answer',{target:d.id,allow:true}).status,403);
});
