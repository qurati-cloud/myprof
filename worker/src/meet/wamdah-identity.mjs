// Independent Wamdah accounts for an invite-only pilot. No Academy data or bindings.
const HOURS=8*3600000,EMAIL_LIFETIME=30*60*1000;
const validEmail=email=>typeof email==='string'&&email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const tokenPattern=/^[A-Za-z0-9_-]{43}$/;
const reply=(body,status=200,headers={})=>Response.json(body,{status,headers:{'cache-control':'no-store','referrer-policy':'no-referrer',...headers}});
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
export const sha256=async s=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
export const randomToken=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
function equal(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0}
async function passwordHash(password,salt){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:100000},key,256))}
export class WamdahIdentity{
 constructor(ctx){this.ctx=ctx}
 async fetch(request){
  const {action,password,token,purpose,entry,room,now=Date.now()}=await request.json();
  const storage=this.ctx.storage;
  if(action==='email-rate'){
   const accepted=await storage.transaction(async tx=>{let rate=await tx.get('email-rate')||{start:now,count:0};if(now-rate.start>=EMAIL_LIFETIME)rate={start:now,count:0};if(rate.count>=5)return false;rate.count++;await tx.put('email-rate',rate);return true});
   if(accepted)await storage.setAlarm?.(now+EMAIL_LIFETIME);
   return reply({ok:accepted},accepted?200:429);
  }
  if(action==='email-claim'){
   const result=await storage.transaction(async tx=>{
    const account=await tx.get('account');
    const eligible=purpose==='register'?!account||account.verified!==true:purpose==='reset'&&account?.verified===true;
    if(!eligible)return false;
    const old=await tx.get('email-link');
    if(old&&old.created+120000>now)return false;
    await tx.put('email-link',{hash:token,purpose,created:now,expires:now+EMAIL_LIFETIME});return true;
   });return reply({send:result});
  }
  if(action==='email-release'){await storage.transaction(async tx=>{const link=await tx.get('email-link');if(link?.hash===token)await tx.delete('email-link')});return reply({ok:true})}
  if(action==='email-complete'){
   if(typeof password!=='string'||password.length<12||password.length>256)return reply({error:'invalid_password'},400);
   const claim=await storage.get('email-link');if(!claim||claim.expires<=now||!equal(claim.hash,token))return reply({error:'invalid_activation'},400);
   const salt=randomToken(),hash=await passwordHash(password,salt);
   const success=await storage.transaction(async tx=>{
    const link=await tx.get('email-link'),account=await tx.get('account');
    if(!link||link.expires<=now||!equal(link.hash,token))return false;
    if(link.purpose==='register'&&account?.verified===true||link.purpose==='reset'&&account?.verified!==true)return false;
    const id=link.purpose==='reset'?account.id:randomToken();
    await tx.put('account',{salt,hash,id,verified:true});await tx.delete('email-link');for(const [key] of await tx.list({prefix:'session:'}))await tx.delete(key);return true;
   });return success?reply({ok:true}):reply({error:'invalid_activation'},400);
  }
  // Separate owner-index objects; only the authenticated Meet router can call these.
  if(action==='meeting-list'){return reply({meetings:await storage.get('meeting-index')||[]})}
  if(action==='meeting-add'||action==='meeting-end'){
   return storage.transaction(async tx=>{
    const list=await tx.get('meeting-index')||[];
    if(action==='meeting-add'){
     if(!entry||!tokenPattern.test(entry.room)||typeof entry.title!=='string'||entry.title.length>100||!Number.isSafeInteger(entry.startAt))return reply({error:'invalid_schedule'},400);
     if(list.some(m=>m.room===entry.room))return reply({ok:true});
     list.unshift(entry);if(list.length>100)list.pop();
    }else{const m=list.find(x=>x.room===room);if(m){m.endedAt=now}}
    await tx.put('meeting-index',list);return reply({ok:true});
   });
  }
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
    return {id,hash};
   }
   if(!account||!equal(account.hash,await passwordHash(password,account.salt)))return {error:'invalid_login',status:401};
   return {id:account.id,hash:account.hash};
  });
  if(result.error)return reply({error:result.error},result.status);
  const key=await sha256(token);
  // A bounded number of short-lived sessions per identity.
  const issued=await storage.transaction(async tx=>{
   const current=await tx.get('account');if(!current||current.id!==result.id||!equal(current.hash,result.hash))return false;
   const sessions=await tx.list({prefix:'session:'});
   for(const [k,v] of sessions)if(v.expires<=now)await tx.delete(k);
   const live=Array.from(sessions.entries()).filter(([,v])=>v.expires>now).sort((a,b)=>a[1].expires-b[1].expires);
   while(live.length>=5)await tx.delete(live.shift()[0]);
   await tx.put('session:'+key,{id:result.id,expires:now+HOURS});return true;
  });return issued?reply({ok:true}):reply({error:'invalid_login'},401);
 }
 async alarm(){await this.ctx.storage.deleteAll()}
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
 if(!['register','login','request-register','request-reset','complete-email'].includes(action))return reply({error:'not_found'},404);
 const raw=await request.text();if(raw.length>4096)return reply({error:'too_large'},413);
 let data;try{data=JSON.parse(raw)}catch{return reply({error:'invalid_request'},400)}
 const email=typeof data?.email==='string'?data.email.trim().toLowerCase():'';
 if(!validEmail(email))return reply({error:'invalid_email'},400);
 if(['request-register','request-reset','complete-email'].includes(action)){
  if(!env.WAMDAH_RESEND_KEY||!env.WAMDAH_EMAIL_FROM)return reply({error:'email_unavailable'},503);
  const stub=identityStub(env,await sha256('wamdah-account:'+email));
  if(action==='complete-email'){
   if(typeof data.token!=='string'||!tokenPattern.test(data.token))return reply({error:'invalid_activation'},400);
   return internal(stub,{action:'email-complete',token:await sha256(data.token),password:data.password});
  }
  const limit=identityStub(env,await sha256('wamdah-email-rate:'+(request.headers.get('CF-Connecting-IP')||'unknown')));
  if(!(await internal(limit,{action:'email-rate'})).ok)return reply({error:'try_later'},429);
  const purpose=action==='request-register'?'register':'reset',token=randomToken(),hash=await sha256(token);
  const claim=await internal(stub,{action:'email-claim',purpose,token:hash});
  if(!claim.ok)return reply({error:'email_unavailable'},503);
  if(!(await claim.json()).send)return reply({ok:true},202);
  const url=new URL('https://wamdah.ca/meet/account');url.hash='email-'+token;
  const subject=purpose==='register'?'تأكيد حساب Wamdah Meet':'استعادة كلمة مرور Wamdah Meet';
  try{const sent=await (env.WAMDAH_EMAIL_FETCH||fetch)('https://api.resend.com/emails',{method:'POST',headers:{authorization:'Bearer '+env.WAMDAH_RESEND_KEY,'content-type':'application/json'},body:JSON.stringify({from:env.WAMDAH_EMAIL_FROM,to:[email],subject,text:[subject,url.href,'الرابط صالح لمدة 30 دقيقة.'].join(String.fromCharCode(10))}),signal:AbortSignal.timeout(7000)});if(sent.ok)return reply({ok:true},202)}catch{}
  await internal(stub,{action:'email-release',token:hash});return reply({error:'email_unavailable'},503);
 }
 if(action==='register'&&(typeof env.WAMDAH_PILOT_INVITE!=='string'||env.WAMDAH_PILOT_INVITE.length<24||typeof data.invite!=='string'||!equal(await sha256(data.invite),await sha256(env.WAMDAH_PILOT_INVITE))))return reply({error:'registration_invite_required'},403);
 // Pilot access is not email verification. Never use these accounts for email recovery.
 const key=await sha256('wamdah-account:'+email),token=randomToken();
 const result=await internal(identityStub(env,key),{action,password:data.password,token});
 if(!result.ok)return result;
 return reply({ok:true},200,{'set-cookie':setCookie(key+'.'+token,28800)});
}
