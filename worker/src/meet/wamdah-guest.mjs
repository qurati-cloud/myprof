// Guest entry for one Wamdah Meet room: name only, no account. The guest still waits for the host's
// admission, can never host, and the guest session is valid for the invited room only.
import {firstParty,sha256,randomToken,identityStub,internal} from './wamdah-identity.mjs';
export const GUEST_COOKIE='wamdah_meet_guest',GUEST_TTL=12*3600000,GUEST_HOURLY_LIMIT=30;
const reply=(body,status=200,extra={})=>Response.json(body,{status,headers:{'cache-control':'no-store',...extra}});
export function cleanGuestName(value){
 if(typeof value!=='string')return '';
 const name=value.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩<>]/g,'').replace(/\s+/g,' ').trim();
 return name.length>=2&&name.length<=40?name:'';
}
function guestToken(request){const v=request.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(GUEST_COOKIE+'='))?.slice(GUEST_COOKIE.length+1)||'';return /^[A-Za-z0-9_-]{43}$/.test(v)?v:null}
// Durable storage for guest sessions and the per-address creation limit (inside WamdahIdentity objects).
export async function guestStorage(storage,{action,guest,now=Date.now()}){
 if(action==='guest-put'){await storage.put('guest',guest);await storage.setAlarm?.(guest.expires);return reply({ok:true})}
 if(action==='guest-get'){const g=await storage.get('guest');return g&&g.expires>now?reply(g):reply({error:'unauthenticated'},401)}
 if(action==='guest-rate'){const hour=Math.floor(now/3600000),r=await storage.get('rate');const count=r?.hour===hour?r.count:0;if(count>=GUEST_HOURLY_LIMIT)return reply({error:'try_later'},429);await storage.put('rate',{hour,count:count+1});return reply({ok:true})}
 return null;
}
export async function guestStart(request,env){
 if(request.method!=='POST'||!firstParty(request))return reply({error:'forbidden'},403);
 if(!env.WAMDAH_IDENTITIES||!env.MEET_ROOMS)return reply({error:'meet_unavailable'},503);
 let data;try{const raw=await request.text();if(raw.length>2000)return reply({error:'invalid_request'},400);data=JSON.parse(raw)}catch{return reply({error:'invalid_request'},400)}
 const name=cleanGuestName(data?.name),room=data?.room;
 if(!name)return reply({error:'invalid_name'},400);
 if(typeof room!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(room))return reply({error:'invalid_room'},400);
 const ip=request.headers.get('cf-connecting-ip')||'unknown';
 const rate=await internal(identityStub(env,'meet-guest-rate:'+await sha256(ip)),{action:'guest-rate'});if(!rate.ok)return reply({error:'try_later'},429);
 const token=randomToken(),now=Date.now();
 await internal(identityStub(env,'meet-guest:'+await sha256(token)),{action:'guest-put',guest:{id:await sha256('guest:'+token),name,room,expires:now+GUEST_TTL}});
 return reply({ok:true,name},200,{'set-cookie':GUEST_COOKIE+'='+token+'; Path=/meet; Secure; HttpOnly; SameSite=Lax; Max-Age='+GUEST_TTL/1000});
}
// Returns a guest user for meetRoute, or null. Throws when the store is unavailable (meeting must not end).
export async function guestUser(request,env){
 const token=guestToken(request);if(!token||!env.WAMDAH_IDENTITIES)return null;
 const r=await internal(identityStub(env,'meet-guest:'+await sha256(token)),{action:'guest-get'});
 if(r.status===401)return null;if(!r.ok)throw Error('identity_unavailable');
 const g=await r.json();return {id:g.id,name:g.name+' (ضيف)',canHost:false,guest:true,guestRoom:g.room};
}
