// Independent Wamdah accounts for an invite-only pilot. No Academy data or bindings.
const HOURS=8*3600000;
const reply=(body,status=200,headers={})=>Response.json(body,{status,headers:{'cache-control':'no-store','referrer-policy':'no-referrer',...headers}});
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
export const sha256=async s=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
export const randomToken=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
function equal(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0}
async function passwordHash(password,salt){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:100000},key,256))}
export class WamdahIdentity{
 constructor(ctx){this.ctx=ctx}
 async fetch(request){
  const {action,password,token,now=Date.now()}=await request.json();
  const storage=this.ctx.storage;
  if(action==='session'){const session=await storage.get('session:'+token);return session&&session.expires>now?reply({id:session.id,canHost:true}):reply({error:'unauthenticated'},401)}
  if(action==='logout'){await storage.delete('session:'+token);return reply({ok:true})}
  if(!['register','login'].includes(action))return reply({error:'not_found'},404);
  if(typeof password!=='string'||password.length<12||password.length>256)return reply({error:'invalid_password'},400);
  const result=await storage.transaction(async tx=>{
   let rate=await tx.get('rate')||{start:now,count:0};
   if(now-rate.start>=900000)rate={start:now,count:0};
   if(rate.count>=6)return {error:'try_later',status:429};
   rate.count++;await tx.put('rate',rate);
   const account=await tx.get('account');
   if(action==='register'){
    if(account)return {error:'account_unavailable',status:409};
    const salt=randomToken(),hash=await passwordHash(password,salt),id=randomToken();
    await tx.put('account',{salt,hash,id});
    return {id};
   }
   if(!account||!equal(account.hash,await passwordHash(password,account.salt)))return {error:'invalid_login',status:401};
   return {id:account.id};
  });
  if(result.error)return reply({error:result.error},result.status);
  const key=await sha256(token);
  // A bounded number of short-lived sessions per identity.
  const sessions=await storage.list({prefix:'session:'});
  for(const [k,v] of sessions)if(v.expires<=now)await storage.delete(k);
  const live=Array.from((await storage.list({prefix:'session:'})).entries()).sort((a,b)=>a[1].expires-b[1].expires);
  while(live.length>=5)await storage.delete(live.shift()[0]);
  await storage.put('session:'+key,{id:result.id,expires:now+HOURS});
  return reply({ok:true});
 }
}
const cookieName='wamdah_meet_session';
function sessionCookie(request){const v=request.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1)||'';return /^[a-f0-9]{64}[.][A-Za-z0-9_-]{43}$/.test(v)?v:null}
function identityStub(env,key){return env.WAMDAH_IDENTITIES.get(env.WAMDAH_IDENTITIES.idFromName(key))}
const internal=(stub,data)=>stub.fetch('https://identity.internal/',{method:'POST',body:JSON.stringify(data)});
export const firstParty=request=>request.headers.get('origin')===new URL(request.url).origin;
export async function authenticateWamdah(request,env){const cookie=sessionCookie(request);if(!cookie||!env.WAMDAH_IDENTITIES)return null;const [key,token]=cookie.split('.');const result=await internal(identityStub(env,key),{action:'session',token:await sha256(token)});return result.ok?result.json():null}
const setCookie=(value,age)=>cookieName+'='+value+'; Path=/meet; Secure; HttpOnly; SameSite=Strict; Max-Age='+age;
export async function accountRoute(request,env){
 if(request.method!=='POST'||!firstParty(request))return reply({error:'forbidden'},403);
 if(!env.WAMDAH_IDENTITIES)return reply({error:'unavailable'},503);
 const action=new URL(request.url).pathname.split('/').at(-1);
 if(action==='logout'){const value=sessionCookie(request);if(value){const [key,token]=value.split('.');await internal(identityStub(env,key),{action:'logout',token:await sha256(token)})}return reply({ok:true},200,{'set-cookie':setCookie('',0)})}
 if(!['register','login'].includes(action))return reply({error:'not_found'},404);
 const raw=await request.text();if(raw.length>4096)return reply({error:'too_large'},413);
 let data;try{data=JSON.parse(raw)}catch{return reply({error:'invalid_request'},400)}
 const email=typeof data?.email==='string'?data.email.trim().toLowerCase():'';
 if(email.length>254||!email.includes('@')||email.split('@').length!==2||email.split('@').some(s=>!s||s.includes(' ')))return reply({error:'invalid_email'},400);
 if(action==='register'&&(typeof env.WAMDAH_PILOT_INVITE!=='string'||env.WAMDAH_PILOT_INVITE.length<24||typeof data.invite!=='string'||!equal(await sha256(data.invite),await sha256(env.WAMDAH_PILOT_INVITE))))return reply({error:'registration_invite_required'},403);
 // Pilot access is not email verification. Never use these accounts for email recovery.
 const key=await sha256('wamdah-account:'+email),token=randomToken();
 const result=await internal(identityStub(env,key),{action,password:data.password,token});
 if(!result.ok)return result;
 return reply({ok:true},200,{'set-cookie':setCookie(key+'.'+token,28800)});
}
