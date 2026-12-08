import test from 'node:test';import assert from 'node:assert/strict';import worker from '../wamdah-meet.mjs';import {WamdahIdentity,sha256} from './wamdah-identity.mjs';import {applyRoom} from './room.mjs';
const identities=new Map(),rooms=new Map();
function storage(){const values=new Map();const api={get:async k=>values.get(k),put:async(k,v)=>values.set(k,structuredClone(v)),delete:async k=>values.delete(k),list:async({prefix})=>new Map([...values].filter(([k])=>k.startsWith(prefix))),transaction:async fn=>fn(api)};return api}
const env={WAMDAH_PILOT_INVITE:'test-invitation-'.repeat(3),WAMDAH_IDENTITIES:{idFromName:k=>k,get(k){if(!identities.has(k))identities.set(k,new WamdahIdentity({storage:storage()}));const o=identities.get(k);return {fetch:(url,options)=>o.fetch(new Request(url,options))}}},MEET_ROOMS:{idFromName:k=>k,get:k=>({fetch:async(url,options)=>{const {actor,action,data}=JSON.parse(options.body);const result=applyRoom(rooms.get(k),actor,action,data);if(result.changed)rooms.set(k,result.state);return Response.json(result.body,{status:result.status})}})}};
const origin='https://wamdah.ca';
function post(path,data={},cookie='',from=origin){return worker.fetch(new Request(origin+path,{method:'POST',headers:{origin:from,cookie,'content-type':'application/json','CF-Connecting-IP':String(data.email||'test')},body:JSON.stringify(data)}),env)}
async function verifiedSignup(data){
 const old=[env.WAMDAH_RESEND_KEY,env.WAMDAH_EMAIL_FROM,env.WAMDAH_EMAIL_FETCH];let message;env.WAMDAH_RESEND_KEY='test-only';env.WAMDAH_EMAIL_FROM='test@example.test';env.WAMDAH_EMAIL_FETCH=async(url,opts)=>{message=JSON.parse(opts.body);return new Response('{}')};
 try{const r=await post('/meet/api/account/register',{firstName:'Test',lastName:'User',...data});assert.equal(r.status,202);assert.match(r.headers.get('set-cookie'),/^wamdah_signup_proof=/);assert.equal((await post('/meet/api/account/login',{email:data.email,password:data.password})).status,401);
 const [,key,token]=message.text.match(/#verify-([a-f0-9]{64})\.([A-Za-z0-9_-]{43})/);assert.equal((await post('/meet/api/account/verify-signup',{key,token})).status,409);
 const done=await post('/meet/api/account/verify-signup',{key,token},r.headers.get('set-cookie').split(';')[0]);assert.equal(done.status,200);assert.equal((await post('/meet/api/account/verify-signup',{key,token},r.headers.get('set-cookie').split(';')[0])).status,400);
 return await post('/meet/api/account/login',{email:data.email,password:data.password,remember:data.remember});
 }finally{for(const [i,key] of ['WAMDAH_RESEND_KEY','WAMDAH_EMAIL_FROM','WAMDAH_EMAIL_FETCH'].entries())if(old[i]===undefined)delete env[key];else env[key]=old[i]}
}
test('standalone Wamdah page and scripts, no Academy redirects',async()=>{const page=await worker.fetch(new Request(origin+'/meet'),env);assert.equal(page.status,200);const h=await page.text();assert.match(h,/Wamdah Meet/);assert.ok(h.includes('/meet/client-v13.js'));assert.ok(!h.includes('myprof.ca'));const script=await worker.fetch(new Request(origin+'/meet/app.js'),env);assert.equal(script.status,200);assert.ok((await script.text()).includes('/meet/api/rooms/'));assert.equal((await worker.fetch(new Request(origin+'/meet/account'),env)).status,200)});
test('normal registration, independent cookies, room isolation and logout',async()=>{const email='pilot@example.test',password='correct horse test password';assert.equal((await post('/meet/api/rooms/create',{},'mp_academy='+'a'.repeat(43))).status,401);assert.equal((await post('/meet/api/account/register',{email,password,invite:env.WAMDAH_PILOT_INVITE},'','https://other.test')).status,403);const reg=await verifiedSignup({email,password});assert.equal(reg.status,200);const cookie=reg.headers.get('set-cookie').split(';')[0];assert.match(cookie,/^wamdah_meet_session=/);const me=await post('/meet/api/rooms/me',{},cookie);assert.equal(me.status,200);assert.equal((await me.json()).canHost,true);const created=await post('/meet/api/rooms/create',{},cookie);assert.equal(created.status,201);const {room}=await created.json();assert.ok(rooms.has('wamdah:'+room));assert.ok(!rooms.has('myprof:'+room));assert.equal((await post('/meet/api/account/logout',{},cookie)).status,200);assert.equal((await post('/meet/api/rooms/me',{},cookie)).status,401);assert.equal((await post('/meet/api/account/login',{email,password:'incorrect password'})).status,401);assert.equal((await post('/meet/api/account/login',{email,password})).status,200)});

test('email registration and reset: transport opt-in, single-use link, old sessions revoked',async()=>{
 const email='verified@example.test',password='verified-password-123',next='changed-password-456';
 assert.equal((await post('/meet/api/account/request-register',{email})).status,503);
 let messages=[];env.WAMDAH_RESEND_KEY='test-only';env.WAMDAH_EMAIL_FROM='test@example.test';env.WAMDAH_EMAIL_FETCH=async(url,opts)=>{messages.push(JSON.parse(opts.body));return new Response('{}')};
 try{
  const registered=await verifiedSignup({email,password});assert.equal(registered.status,200);
  const login=await post('/meet/api/account/login',{email,password});assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];
  assert.equal((await post('/meet/api/account/request-reset',{email})).status,202);assert.equal(messages.length,1);
  const reset=messages[0].text.match(/#email-([A-Za-z0-9_-]{43})/)[1];
  assert.equal((await post('/meet/api/account/complete-email',{email,token:reset,password:next})).status,200);
  assert.equal((await post('/meet/api/rooms/me',{},cookie)).status,401);
  assert.equal((await post('/meet/api/account/login',{email,password})).status,401);
  assert.equal((await post('/meet/api/account/login',{email,password:next})).status,200);
 }finally{delete env.WAMDAH_RESEND_KEY;delete env.WAMDAH_EMAIL_FROM;delete env.WAMDAH_EMAIL_FETCH}
});

test('scheduled meetings are owner-only in history, retain invite, and cannot be joined early',async()=>{
 const register=async email=>{const r=await verifiedSignup({email,password:'schedule-password-123'});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0]};
 const owner=await register('schedule-owner@example.test'),guest=await register('schedule-guest@example.test');
 const startAt=Date.now()+3600000;const created=await post('/meet/api/rooms/create',{title:'درس العربية',startAt,mode:'group'},owner);assert.equal(created.status,201);const {room,saved}=await created.json();assert.equal(saved,true);
 assert.equal((await post('/meet/api/rooms/join',{room},guest)).status,425);
 const own=await post('/meet/api/rooms/meeting-list',{},owner),other=await post('/meet/api/rooms/meeting-list',{},guest);assert.equal(own.status,200);assert.equal(other.status,200);assert.equal((await own.json()).meetings[0].room,room);assert.equal((await other.json()).meetings.length,0);
 assert.equal((await post('/meet/api/rooms/end',{room},guest)).status,425);assert.equal((await post('/meet/api/rooms/end',{room},owner)).status,200);
 assert.ok((await (await post('/meet/api/rooms/meeting-list',{},owner)).json()).meetings[0].endedAt);
 assert.equal((await post('/meet/api/rooms/create',{startAt:Date.now()+31*86400000},owner)).status,400);
});

test('recurring series creates independent rooms, retries without data loss and stays private',async()=>{
 const reg=await verifiedSignup({email:'series@example.test',password:'series-password-123'});assert.equal(reg.status,200);const cookie=reg.headers.get('set-cookie').split(';')[0];
 const t=Date.now()+3600000,params={title:'درس أسبوعي',mode:'group',times:[t,t+7*86400000,t+14*86400000],requestId:'series-test-12345678'};
 const request=()=>post('/meet/api/rooms/schedule-series',params,cookie);
 const res=await request();assert.equal(res.status,201);const data=await res.json();assert.equal(data.meetings.length,3);assert.ok(data.meetings.every(m=>m.saved&&m.room));assert.equal(new Set(data.meetings.map(m=>m.room)).size,3);
 const room=data.meetings[0].room;const state=rooms.get('wamdah:'+room);state.board.push({id:'existing-note'});const repeated=await (await request()).json();assert.deepEqual(repeated.meetings.map(m=>m.room),data.meetings.map(m=>m.room));assert.equal(rooms.get('wamdah:'+room).board[0].id,'existing-note');
 const history=await (await post('/meet/api/rooms/meeting-list',{},cookie)).json();assert.equal(history.meetings.length,3);assert.equal(history.meetings[0].seriesId,data.seriesId);
 assert.equal((await post('/meet/api/rooms/schedule-series',{...params,times:[t,t]},cookie)).status,400);
 assert.equal((await post('/meet/api/rooms/schedule-series',params)).status,401);
});

test('verified owner email authorizes administration; ordinary accounts cannot access it',async()=>{
 const email='admin-managed@example.test',password='managed-password-123',ownerEmail='owner@example.test',ownerPassword='owner-password-12345';
 const reg=await verifiedSignup({email,password});assert.equal(reg.status,200);const cookie=reg.headers.get('set-cookie').split(';')[0];
 env.WAMDAH_ADMIN_EMAIL=ownerEmail;env.WAMDAH_RESEND_KEY='test-only';env.WAMDAH_EMAIL_FROM='test@example.test';let message;env.WAMDAH_EMAIL_FETCH=async(url,opts)=>{message=JSON.parse(opts.body);return new Response('{}')};
 try{
 const admin=(action,data={},session='')=>post('/meet/api/admin/'+action,data,session);
 assert.equal((await admin('list')).status,403);assert.equal((await admin('list',{},cookie)).status,403);
 assert.equal((await post('/meet/api/account/register',{email:ownerEmail,password:ownerPassword})).status,403);
 assert.equal((await post('/meet/api/account/request-register',{email:ownerEmail})).status,202);
 const token=message.text.match(/#email-([A-Za-z0-9_-]{43})/)[1];
 assert.equal((await post('/meet/api/account/complete-email',{email:ownerEmail,password:ownerPassword,token})).status,200);
 const login=await post('/meet/api/account/login',{email:ownerEmail,password:ownerPassword});assert.equal(login.status,200);const owner=login.headers.get('set-cookie').split(';')[0];
 assert.equal((await (await post('/meet/api/account/me',{},owner)).json()).isAdmin,true);
 assert.equal((await (await post('/meet/api/account/me',{},cookie)).json()).isAdmin,false);
 const page=async c=>worker.fetch(new Request(origin+'/meet/admin',{headers:{cookie:c}}),env);
 assert.equal((await page(cookie)).status,403);assert.equal((await page(owner)).status,200);
 const list=await (await admin('list',{},owner)).json();assert.ok(list.entries.some(e=>e.email===email));
 assert.equal((await post('/meet/api/account/profile',{name:'معلّم العربية'},cookie)).status,200);
 const info=await (await admin('lookup',{email},owner)).json();assert.equal(info.name,'معلّم العربية');
 assert.equal((await admin('update',{email,role:'participant'},owner)).status,200);
 assert.equal((await post('/meet/api/rooms/create',{},cookie)).status,403);
 assert.equal((await admin('update',{email,disabled:true},owner)).status,200);
 assert.equal((await post('/meet/api/rooms/me',{},cookie)).status,401);
 assert.equal((await admin('update',{email,disabled:false,role:'host'},owner)).status,200);
 assert.equal((await admin('update',{email:ownerEmail,disabled:true},owner)).status,403);
 }finally{delete env.WAMDAH_ADMIN_EMAIL;delete env.WAMDAH_RESEND_KEY;delete env.WAMDAH_EMAIL_FROM;delete env.WAMDAH_EMAIL_FETCH}
});

test('signed-in password change requires old password, preserves profile and revokes sessions',async()=>{
 const email='change-password@example.test',password='old-password-12345',next='new-password-12345';
 const reg=await verifiedSignup({email,password});assert.equal(reg.status,200);const cookie=reg.headers.get('set-cookie').split(';')[0];
 assert.equal((await post('/meet/api/account/profile',{name:'اسم تجريبي'},cookie)).status,200);
 assert.equal((await post('/meet/api/account/password-change',{password:'wrong-password-12345',newPassword:next},cookie)).status,401);
 assert.equal((await post('/meet/api/account/password-change',{password,newPassword:next},cookie)).status,200);
 assert.equal((await post('/meet/api/rooms/me',{},cookie)).status,401);
 assert.equal((await post('/meet/api/account/login',{email,password})).status,401);
 const login=await post('/meet/api/account/login',{email,password:next});assert.equal(login.status,200);const newer=login.headers.get('set-cookie').split(';')[0];
 assert.equal((await (await post('/meet/api/account/profile',{},newer)).json()).name,'اسم تجريبي');
});

test('one-time owner setup works without email transport and cannot replace an owner account',async()=>{
 const email='bootstrap-owner@example.test',password='owner-bootstrap-password-123',setup='test-setup-code-'.repeat(4);
 env.WAMDAH_ADMIN_EMAIL=email;env.WAMDAH_OWNER_SETUP=setup;
 try{
 const endpoint='/meet/api/account/owner-bootstrap';
 assert.equal((await post(endpoint,{email:'outsider@example.test',password,setup})).status,403);
 assert.equal((await post(endpoint,{email,password,setup:'wrong'})).status,403);
 assert.equal((await post(endpoint,{email,password,setup})).status,200);
 assert.equal((await post(endpoint,{email,password:'new-password-12345',setup})).status,409);
 const login=await post('/meet/api/account/login',{email,password});assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];
 const me=await (await post('/meet/api/account/me',{},cookie)).json();assert.equal(me.isAdmin,true);assert.equal(me.verified,false);
 assert.equal((await post('/meet/api/admin/list',{},cookie)).status,200);
 const home=async c=>(await (await worker.fetch(new Request(origin+'/meet',{headers:{cookie:c}}),env)).text());
 const html=await home(cookie);assert.match(html,/data-signed-in="true"/);assert.match(html,/<button id="create">/);assert.match(html,/<button id="createGroup" hidden>/);assert.match(html,/<button id="check" hidden>/);assert.match(html,/id="welcomeAccount" hidden/);assert.match(html,/id="ownerAdminLink" href="\/meet\/admin">/);assert.match(html,/\/meet\/client-v13\.js/);
 const visitor=await home('');assert.match(visitor,/<button id="create" hidden>/);assert.match(visitor,/id="ownerAdminLink" href="\/meet\/admin" hidden/);
 delete env.WAMDAH_OWNER_SETUP;
 assert.equal((await post('/meet/api/admin/list',{},cookie)).status,200);
 assert.equal((await post(endpoint,{email,password,setup})).status,403);
 }finally{delete env.WAMDAH_ADMIN_EMAIL;delete env.WAMDAH_OWNER_SETUP}
});

test('verified signup issues remembered session and preserves full name',async()=>{const email='named-user@example.test',password='manual-signup-password';const invalid=await post('/meet/api/account/register',{email,password,firstName:'أحمد',lastName:''});assert.equal(invalid.status,400);const r=await verifiedSignup({email,password,firstName:'أحمد',lastName:'علي',remember:true});assert.equal(r.status,200);assert.match(r.headers.get('set-cookie'),/Max-Age=2592000/);const c=r.headers.get('set-cookie').split(';')[0];const p=await (await post('/meet/api/account/profile',{},c)).json();assert.equal(p.name,'أحمد علي');assert.equal(p.firstName,'أحمد');assert.equal(p.lastName,'علي');assert.equal((await post('/meet/api/rooms/me',{},c)).status,200);await post('/meet/api/account/logout',{},c);assert.equal((await post('/meet/api/rooms/me',{},c)).status,401);const login=await post('/meet/api/account/login',{email,password,remember:false});assert.equal(login.status,200);assert.match(login.headers.get('set-cookie'),/Max-Age=28800/)});

test('new registrations fail closed when email transport is absent',async()=>{const r=await post('/meet/api/account/register',{email:'no-delivery@example.test',password:'password-test-123',firstName:'Test',lastName:'User'});assert.equal(r.status,503);assert.equal((await post('/meet/api/account/login',{email:'no-delivery@example.test',password:'password-test-123'})).status,401)});

test('Firebase registration sends verification and only verified Firebase identities receive sessions; legacy owner is not merged',async()=>{
 const email='firebase-new@example.test',password='firebase-password-12345',uid='firebase-user-id',calls=[];let verified=false;
 env.WAMDAH_FIREBASE_API_KEY='test-firebase-api-key-12345678';
 env.WAMDAH_FIREBASE_FETCH=async(url,opts)=>{const op=new URL(url).pathname.split(':').at(-1),data=JSON.parse(opts.body);calls.push(op);
  if(op==='signUp'||op==='signInWithPassword'){assert.equal(data.email,email);assert.equal(data.password,password);return Response.json({idToken:'test-token',localId:uid})}
  if(op==='update'){assert.equal(data.displayName,'أحمد علي');return Response.json({idToken:'test-token'})}
  if(op==='sendOobCode'){assert.equal(data.continueUrl,'https://wamdah.ca/meet/account');return Response.json({email})}
  if(op==='lookup')return Response.json({users:[{localId:uid,email,emailVerified:verified,displayName:'أحمد علي'}]});
  throw Error('unexpected operation');
 };
 try{
 const reg=await post('/meet/api/account/register',{email,password,firstName:'أحمد',lastName:'علي'});assert.equal(reg.status,202);assert.equal(reg.headers.get('set-cookie'),null);assert.deepEqual(calls,['signUp','update','sendOobCode']);
 assert.equal((await post('/meet/api/account/login',{email,password})).status,403);
 assert.equal((await post('/meet/api/account/resend-verification',{email,password})).status,202);
 verified=true;
 const login=await post('/meet/api/account/login',{email,password,remember:true});assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];
 const profile=await (await post('/meet/api/account/profile',{},cookie)).json();assert.equal(profile.name,'أحمد علي');assert.equal(profile.verified,true);
 assert.equal((await post('/meet/api/rooms/me',{},cookie)).status,200);
 assert.equal((await post('/meet/api/account/me',{},cookie)).status,200);assert.equal((await (await post('/meet/api/account/me',{},cookie)).json()).isAdmin,false);
 assert.equal((await post('/meet/api/account/request-reset',{email})).status,202);
 const before=calls.length;assert.equal((await post('/meet/api/account/login',{email:'pilot@example.test',password:'correct horse test password'})).status,200);assert.equal(calls.length,before);
 }finally{delete env.WAMDAH_FIREBASE_API_KEY;delete env.WAMDAH_FIREBASE_FETCH}
});
