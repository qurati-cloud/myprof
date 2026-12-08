import {iceConfiguration} from './ice.mjs';
import {roomKey} from './room.mjs';
import {MEET_HTML,MEET_JS} from './page.mjs';
const root='/api/academy/meet';
const headers={'cache-control':'no-store','referrer-policy':'no-referrer','x-content-type-options':'nosniff'};
const reply=(body,status=200)=>Response.json(body,{status,headers});
const actions=new Set(['join','poll','admit','reject','permission','lock','end','signal','board','reset','connect','restart','ice-config','page','archive']);
export async function meetRoute(request,env,{getCookie,sha256,randomToken,isFirstParty}){
 const path=new URL(request.url).pathname;
 if(request.method==='GET'&&path==='/academy/meet'){
  return new Response(MEET_HTML,{headers:{...headers,'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",'permissions-policy':'camera=(self), microphone=(self), display-capture=(self)'}});
 }
 if(request.method==='GET'&&path==='/academy/meet.js')return new Response(MEET_JS,{headers:{...headers,'content-type':'application/javascript; charset=utf-8'}});
 if(!env.MEET_ROOMS||!env.DB)return reply({error:'meet_unavailable'},503);
 if(request.method!=='POST'||!isFirstParty(request))return reply({error:'forbidden'},403);
 const token=getCookie(request,'mp_academy');
 if(!token||! /^[A-Za-z0-9_-]{43}$/.test(token))return reply({error:'unauthenticated'},401);
 const user=await env.DB.prepare(`SELECT u.id,u.role FROM academy_sessions s JOIN academy_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.disabled=0 AND u.verified=1`).bind(await sha256(token),Date.now()).first();
 if(!user)return reply({error:'unauthenticated'},401);
 const actor={product:'myprof',id:await sha256('myprof:meet:'+user.id),canHost:['owner','admin','teacher'].includes(user.role)};
 if(path===root+'/me')return reply({canHost:actor.canHost});
 let data;try{const raw=await request.text();if(raw.length>32000)return reply({error:'too_large'},413);data=JSON.parse(raw)}catch{return reply({error:'invalid_request'},400)}
 if(!data||typeof data!=='object'||Array.isArray(data))return reply({error:'invalid_request'},400);
 let action=path.slice(root.length+1),room=data.room;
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
 if(action==='create'&&result.ok)return reply({room},201);
 return result;
}
