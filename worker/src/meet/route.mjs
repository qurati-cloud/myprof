import {createSeries} from './series.mjs';
import {iceConfiguration} from './ice.mjs';
import {roomKey} from './room.mjs';
import {MEET_HTML,MEET_JS} from './page.mjs';
const root='/api/academy/meet';
const headers={'cache-control':'no-store','referrer-policy':'no-referrer','x-content-type-options':'nosniff'};
const reply=(body,status=200)=>Response.json(body,{status,headers});
const actions=new Set(['join','poll','admit','reject','permission','media-permission','media-source','hand','hand-answer','cohost','lock','end','signal','board','reset','connect','restart','ice-config','page','archive','restore','chat','kick','leave','file','recording']);
export async function meetRoute(request,env,{getCookie,sha256,randomToken,isFirstParty,authenticate,product='myprof',pagePath='/academy/meet',jsPath='/academy/meet.js',apiRoot=root,html=MEET_HTML,script=MEET_JS}){
 if(!['myprof','wamdah'].includes(product))return reply({error:'invalid_product'},400);
 const path=new URL(request.url).pathname;
 if(request.method==='GET'&&path===pagePath){
  return new Response(html,{headers:{...headers,'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'none'; manifest-src 'self'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; worker-src 'self'; font-src 'self' blob: data:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",'permissions-policy':'camera=(self), microphone=(self), display-capture=(self)'}});
 }
 if(request.method==='GET'&&path===jsPath)return new Response(script,{headers:{...headers,'content-type':'application/javascript; charset=utf-8'}});
 if(!env.MEET_ROOMS||(!authenticate&&!env.DB))return reply({error:'meet_unavailable'},503);
 if(request.method!=='POST'||!isFirstParty(request))return reply({error:'forbidden'},403);
 let user;
 if(authenticate){try{user=await authenticate(request,env)}catch{return reply({error:'meet_unavailable'},503)}}else{
 const token=getCookie(request,'mp_academy');
 if(!token||! /^[A-Za-z0-9_-]{43}$/.test(token))return reply({error:'unauthenticated'},401);
 user=await env.DB.prepare(`SELECT u.id,u.role FROM academy_sessions s JOIN academy_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.disabled=0 AND u.verified=1`).bind(await sha256(token),Date.now()).first();
 }
 if(!user)return reply({error:'unauthenticated'},401);
 const actor={product,...(product==='wamdah'?{name:typeof user.name==='string'?user.name.slice(0,60):''}:{}),id:await sha256(product+':meet:'+user.id),canHost:product==='wamdah'?user.canHost===true:['owner','admin','teacher'].includes(user.role)};
 if(path===apiRoot+'/me')return reply({canHost:actor.canHost,...(product==='wamdah'?{name:actor.name,...(user.guest?{guest:true,guestRoom:user.guestRoom}:{})}:{})});
 if(path===apiRoot+'/restore'&&(product!=='wamdah'||!actor.canHost))return reply({error:'host_required'},403);
 let data;try{
  const limit=product==='wamdah'&&path===apiRoot+'/restore'?4000000:100000,declared=Number(request.headers.get('content-length')||0);if(declared>limit)return reply({error:'too_large'},413);
  if(!request.body)return reply({error:'invalid_request'},400);
  const reader=request.body.getReader(),decoder=new TextDecoder();let total=0,raw='';
  while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();return reply({error:'too_large'},413)}raw+=decoder.decode(value,{stream:true})}
  raw+=decoder.decode();data=JSON.parse(raw);
 }catch{return reply({error:'invalid_request'},400)}
 if(!data||typeof data!=='object'||Array.isArray(data))return reply({error:'invalid_request'},400);
 let action=path.slice(apiRoot.length+1),room=data.room;
 // A guest session is limited to ordinary participant actions in the one room it was invited to.
 if(user.guest&&(!actions.has(action)||room!==user.guestRoom))return reply({error:'guest_room_only'},403);
 const index=product==='wamdah'&&env.WAMDAH_IDENTITIES?env.WAMDAH_IDENTITIES.get(env.WAMDAH_IDENTITIES.idFromName('meet-index:'+actor.id)):null;
 const indexCall=(operation,extra={})=>index.fetch('https://identity.internal/',{method:'POST',body:JSON.stringify({action:operation,...extra})});
 if(action==='meeting-list')return index?indexCall('meeting-list'):reply({error:'not_found'},404);
 if(action==='schedule-series'){
  if(!index)return reply({error:'not_found'},404);if(!actor.canHost)return reply({error:'host_required'},403);
  const series=await createSeries({data,actor,now:Date.now(),sha256,stubFor:id=>env.MEET_ROOMS.get(env.MEET_ROOMS.idFromName(roomKey(product,id))),indexCall});return reply(series.body,series.status);
 }
 if(['lesson-list','lesson-save','lesson-open','lesson-delete'].includes(action)){
  if(!index)return reply({error:'not_found'},404);if(!actor.canHost)return reply({error:'host_required'},403);
  if(action==='lesson-list')return indexCall('lesson-list');
  if(action==='lesson-delete')return indexCall('lesson-delete',{id:data.id});
  let lessonKey;try{lessonKey=roomKey(actor.product,data.room)}catch{return reply({error:'invalid_room'},400)}
  const roomStub=env.MEET_ROOMS.get(env.MEET_ROOMS.idFromName(lessonKey)),roomCall=(op,extra)=>roomStub.fetch('https://room.internal/action',{method:'POST',body:JSON.stringify({actor,action:op,data:{room:data.room,...extra}})});
  if(action==='lesson-save'){
   // The archive comes from the room (host-only), never from the client.
   const archived=await roomCall('archive',{});if(!archived.ok)return archived;
   const id=typeof data.id==='string'&&/^[A-Za-z0-9_-]{22,43}$/.test(data.id)?data.id:randomToken();
   return indexCall('lesson-save',{lesson:{id,title:data.title,archive:await archived.json()}});
  }
  const stored=await indexCall('lesson-get',{id:data.id});if(!stored.ok)return stored;const lesson=await stored.json();
  const restored=await roomCall('restore',{archive:lesson.archive,revision:data.revision});if(!restored.ok)return restored;
  return reply({...await restored.json(),lesson:{id:lesson.id,title:lesson.title}});
 }
 if(action==='create'&&product==='wamdah'){const title=typeof data.title==='string'?data.title.trim():'';if(title.length>100)return reply({error:'invalid_schedule'},400);if(data.startAt!==undefined&&(!Number.isSafeInteger(data.startAt)||data.startAt<Date.now()-60000||data.startAt>Date.now()+30*86400000))return reply({error:'invalid_schedule'},400);data.title=title||'اجتماع دون عنوان';}

 if(action==='create'){if(!actor.canHost)return reply({error:'host_required'},403);room=randomToken()}
 else if(!actions.has(action))return reply({error:'not_found'},404);
 let key;try{key=roomKey(actor.product,room)}catch{return reply({error:'invalid_room'},400)}
 const stub=env.MEET_ROOMS.get(env.MEET_ROOMS.idFromName(key));
 if(action==='ice-config'){
  const access=await stub.fetch('https://room.internal/action',{method:'POST',body:JSON.stringify({actor,action:'poll',data:{client:data.client}})});
  if(!access.ok)return access;
  const state=await access.json();
  if(state.status!=='admitted'||!state.activeClient)return reply({error:'not_admitted'},403);
  return reply(await iceConfiguration(env,actor));
 }
 const result=await stub.fetch('https://room.internal/action',{method:'POST',body:JSON.stringify({actor,action,data})});
 if(action==='create'&&result.ok){let saved=false;if(index)try{saved=(await indexCall('meeting-add',{entry:{room,title:data.title,startAt:data.startAt??Date.now(),mode:data.mode==='group'?'group':'individual',createdAt:Date.now(),...(data.permanent===true?{permanent:true}:{})}})).ok}catch{}return reply({room,saved},201);}
 if(action==='end'&&result.ok&&index){const body=await result.clone().json().catch(()=>({}));if(!body.permanent)try{await indexCall('meeting-end',{room})}catch{}}
 return result;
}
