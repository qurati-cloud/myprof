import {accountService} from './account-service.mjs';
// Framework-neutral HTTP handler. authenticate must validate the session and CSRF/origin
// for mutations; store must enforce serializable transactions and durable audit records.
export function academyHandler({store,authenticate,clock=Date.now}) {
 const service=accountService(store,clock);
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
 return async request=>{
  try {
   const session=await authenticate(request);
   if(!session?.userId)return reply({error:'unauthenticated'},401);
   const actor=await store.getUser(session.userId);
   if(!actor?.verified||actor.disabled)return reply({error:'forbidden'},403);
   const path=new URL(request.url).pathname;
   if(request.method==='GET'&&path==='/academy/api/me'){
    const grants=await store.getGrants(actor.id);
    return reply({id:actor.id,role:actor.role,grants:grants.map(({kind,status,startsAt,endsAt,language,level,course})=>({kind,status,startsAt,endsAt,language,level,course}))});
   }
   if(request.method==='POST'&&path==='/academy/api/trial')return reply(await service.startTrial(actor.id),201);
   if(request.method==='POST'&&path==='/academy/api/free-grants'){
    const b=await request.json();if(!b?.userId||!b.scope||typeof b.scope!=='object')return reply({error:'invalid_request'},400);return reply({id:await service.grantFree(actor.id,b.userId,b.scope)},201);
   }
   if(request.method==='POST'&&path==='/academy/api/revoke-free'){
    const b=await request.json();if(!b?.grantId)return reply({error:'invalid_request'},400);await service.revoke(actor.id,b.grantId);return reply({ok:true});
   }
   return reply({error:'not_found'},404);
  }catch(e){
   if(e.message==='Forbidden')return reply({error:'forbidden'},403);
   if(e.message==='Trial unavailable')return reply({error:'trial_unavailable'},409);
   if(e instanceof SyntaxError||String(e.message).startsWith('Invalid'))return reply({error:'invalid_request'},400);
   return reply({error:'request_failed'},500);
  }
 };
}
