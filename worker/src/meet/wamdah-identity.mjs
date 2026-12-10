import {guestStorage} from './wamdah-guest.mjs';
import {lessonStorage} from './lessons.mjs';
import {appearanceStorage} from './wamdah-appearance.mjs';
import {firebaseReady,firebaseAuth,firebaseSignup,firebaseLogin} from './firebase-auth.mjs';
// Independent Wamdah accounts, with ordinary registration and optional email verification. No Academy data or bindings.
const HOURS=8*3600000,REMEMBER=30*86400000,EMAIL_LIFETIME=30*60*1000;
const validEmail=email=>typeof email==='string'&&email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const validName=s=>typeof s==='string'&&s.trim().length>=1&&s.trim().length<=30&&!/[\x00-\x1f\x7f]/.test(s);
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
  const payload=await request.json();
  const {action,password,token,purpose,entry,room,email,profileName,disabled,role,cursor,newPassword,firstName,lastName,remember,proof,uid,now=Date.now()}=payload;
  const storage=this.ctx.storage;
  if(action==='appearance-read'||action==='appearance-write')return appearanceStorage(storage,payload);
  if(typeof action==='string'&&action.startsWith('guest-')){const out=await guestStorage(storage,payload);if(out)return out}
  if(typeof action==='string'&&action.startsWith('lesson-')){const out=await lessonStorage(storage,payload);if(out)return out}
  // Admin directory is a separate object, populated on registration and successful login.
  if(action==='directory-upsert'){
   if(!entry||!validEmail(entry.email)||! /^[a-f0-9]{64}$/.test(entry.key))return reply({error:'invalid_request'},400);
   await storage.transaction(async tx=>{const key='directory:'+entry.key,old=await tx.get(key);await tx.put(key,{key:entry.key,email:entry.email,createdAt:old?.createdAt||entry.createdAt||now,lastSeen:now})});return reply({ok:true});
  }
  if(action==='directory-list'){
   const rows=await storage.list({prefix:'directory:',limit:51,...(cursor?{startAfter:'directory:'+cursor}:{})});const entries=[...rows.values()].slice(0,50);return reply({entries,next:rows.size>50?entries.at(-1).key:null});
  }
  if(action==='admin-rate'){
   const allowed=await storage.transaction(async tx=>{let rate=await tx.get('admin-rate')||{start:now,count:0};if(now-rate.start>=900000)rate={start:now,count:0};if(rate.count>=10)return false;rate.count++;await tx.put('admin-rate',rate);return true});if(allowed)await storage.setAlarm?.(now+900000);return reply({ok:allowed},allowed?200:429);
  }
  if(action==='admin-info'){
   const a=await storage.get('account');return a?reply({exists:true,verified:a.verified===true,disabled:a.disabled===true,role:a.role||'host',name:a.name||'',createdAt:a.createdAt||null}):reply({exists:false},404);
  }
  if(action==='admin-update'){
   if(disabled!==undefined&&typeof disabled!=='boolean'||role!==undefined&&!['host','participant'].includes(role)||disabled===undefined&&role===undefined)return reply({error:'invalid_request'},400);
   return storage.transaction(async tx=>{const a=await tx.get('account');if(!a)return reply({error:'not_found'},404);if(disabled!==undefined)a.disabled=disabled;if(role!==undefined)a.role=role;await tx.put('account',a);if(disabled===true)for(const [k] of await tx.list({prefix:'session:'}))await tx.delete(k);return reply({ok:true})});
  }
  if(action==='firebase-status'){const a=await storage.get('account');return reply({exists:!!a,firebase:!!a?.firebaseUid,disabled:a?.disabled===true})}
  if(action==='firebase-session'){
   if(typeof uid!=='string'||!uid||uid.length>128||!tokenPattern.test(token))return reply({error:'invalid_login'},401);
   return storage.transaction(async tx=>{
    let a=await tx.get('account');
    if(a&&(a.disabled||a.firebaseUid!==uid))return reply({error:'invalid_login'},401);
    if(!a){a={id:randomToken(),firebaseUid:uid,verified:true,name:typeof profileName==='string'?profileName.slice(0,60):'',role:'host',createdAt:now};await tx.put('account',a)}
    const sessions=await tx.list({prefix:'session:'});
    for(const [k,v] of sessions)if(v.expires<=now)await tx.delete(k);
    const live=[...sessions.entries()].filter(([,v])=>v.expires>now).sort((a,b)=>a[1].expires-b[1].expires);
    while(live.length>=5)await tx.delete(live.shift()[0]);
    await tx.put('session:'+await sha256(token),{id:a.id,expires:now+(remember===true?REMEMBER:HOURS)});
    return reply({ok:true});
   });
  }
  if(action==='signup-pending'){
   if(!validName(firstName)||!validName(lastName))return reply({error:'invalid_name'},400);
   if(typeof password!=='string'||password.length<12||password.length>256)return reply({error:'invalid_password'},400);
   const existing=await storage.get('account');if(existing)return reply({error:'account_unavailable'},409);
   const old=await storage.get('signup');if(old&&now-old.at<120000)return reply({error:'try_later'},429);
   const salt=randomToken(),hash=await passwordHash(password,salt);
   return storage.transaction(async tx=>{if(await tx.get('account'))return reply({error:'account_unavailable'},409);const old=await tx.get('signup');if(old&&now-old.at<120000)return reply({error:'try_later'},429);
    await tx.put('signup',{email,salt,hash,firstName:firstName.trim(),lastName:lastName.trim(),token,proof,at:now,expires:now+EMAIL_LIFETIME});return reply({ok:true})});
  }
  if(action==='signup-release'){await storage.transaction(async tx=>{const p=await tx.get('signup');if(p&&equal(p.token,token))await tx.delete('signup')});return reply({ok:true})}
  if(action==='signup-confirm'){
   const p=await storage.get('signup');if(!p||p.expires<=now||!equal(p.token,token))return reply({error:'invalid_activation'},400);
   if(!equal(p.proof,proof)){
    if(typeof password!=='string'||password.length<12||password.length>256)return reply({error:'signup_password_required'},409);
    const allowed=await storage.transaction(async tx=>{const c=await tx.get('signup');if(!c||!equal(c.token,token)||c.expires<=now||(c.attempts||0)>=5)return false;c.attempts=(c.attempts||0)+1;await tx.put('signup',c);return true});
    if(!allowed||!equal(p.hash,await passwordHash(password,p.salt)))return reply({error:'signup_password_required'},409);
   }
   return storage.transaction(async tx=>{const current=await tx.get('signup');if(!current||current.expires<=now||!equal(current.token,token)||await tx.get('account'))return reply({error:'invalid_activation'},400);
    await tx.put('account',{id:randomToken(),salt:current.salt,hash:current.hash,firstName:current.firstName,lastName:current.lastName,name:current.firstName+' '+current.lastName,verified:true,createdAt:now,role:'host'});await tx.delete('signup');return reply({ok:true,email:current.email})});
  }
  if(action==='owner-bootstrap'){
   if(typeof password!=='string'||password.length<12||password.length>256)return reply({error:'invalid_password'},400);
   const salt=randomToken(),hash=await passwordHash(password,salt);
   return storage.transaction(async tx=>{
    const a=await tx.get('account');
    // The bootstrap can never reset an already provisioned or email-verified owner.
    if(a?.ownerProvisioned||a?.verified)return reply({error:'owner_already_configured'},409);
    if(a)return reply({error:'owner_existing_account'},409);
    await tx.put('account',{id:randomToken(),salt,hash,createdAt:now,role:'host',ownerProvisioned:true,verified:false});
    return reply({ok:true});
   });
  }
  if(action==='password-change'){
   if(typeof password!=='string'||password.length<12||password.length>256||typeof newPassword!=='string'||newPassword.length<12||newPassword.length>256||password===newPassword)return reply({error:'invalid_password'},400);
   return storage.transaction(async tx=>{const session=await tx.get('session:'+token),a=await tx.get('account');if(!session||session.expires<=now||!a||a.disabled||a.id!==session.id)return reply({error:'unauthenticated'},401);
    let rate=await tx.get('password-rate')||{start:now,count:0};if(now-rate.start>=900000)rate={start:now,count:0};if(rate.count>=5)return reply({error:'try_later'},429);rate.count++;await tx.put('password-rate',rate);
    if(a.firebaseUid)return reply({error:'use_email_reset'},400);
    if(!equal(a.hash,await passwordHash(password,a.salt)))return reply({error:'invalid_login'},401);
    a.salt=randomToken();a.hash=await passwordHash(newPassword,a.salt);await tx.put('account',a);for(const [k] of await tx.list({prefix:'session:'}))await tx.delete(k);await tx.delete('email-link');await tx.delete('password-rate');return reply({ok:true});
   });
  }
  if(action==='profile'){
   return storage.transaction(async tx=>{const session=await tx.get('session:'+token),a=await tx.get('account');if(!session||session.expires<=now||!a||a.disabled||a.id!==session.id)return reply({error:'unauthenticated'},401);
    if(profileName!==undefined){if(typeof profileName!=='string'||profileName.trim().length<1||profileName.trim().length>60||/[\x00-\x1f\x7f]/.test(profileName))return reply({error:'invalid_request'},400);a.name=profileName.trim();await tx.put('account',a)}
    return reply({name:a.name||'',firstName:a.firstName||'',lastName:a.lastName||'',verified:a.verified===true,firebase:!!a.firebaseUid,role:a.role||'host'});
   });
  }
  if(action==='email-rate'){
   const accepted=await storage.transaction(async tx=>{let rate=await tx.get('email-rate')||{start:now,count:0};if(now-rate.start>=EMAIL_LIFETIME)rate={start:now,count:0};if(rate.count>=5)return false;rate.count++;await tx.put('email-rate',rate);return true});
   if(accepted)await storage.setAlarm?.(now+EMAIL_LIFETIME);
   return reply({ok:accepted},accepted?200:429);
  }
  if(action==='email-claim'){
   const result=await storage.transaction(async tx=>{
    const account=await tx.get('account');
    if(account?.disabled||account?.firebaseUid)return false;
    const eligible=purpose==='register'?(!!account&&account.verified!==true||!account&&proof==='owner'):purpose==='reset'&&account?.verified===true;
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
    if(!link||link.expires<=now||!equal(link.hash,token)||account?.disabled||account?.firebaseUid)return false;
    if(link.purpose==='register'&&account?.verified===true||link.purpose==='reset'&&account?.verified!==true)return false;
    const id=account?.id||randomToken();
    await tx.put('account',{salt,hash,id,verified:true,ownerProvisioned:account?.ownerProvisioned===true,createdAt:account?.createdAt||now,role:account?.role||'host',name:account?.name||'',firstName:account?.firstName||'',lastName:account?.lastName||''});await tx.delete('email-link');for(const [key] of await tx.list({prefix:'session:'}))await tx.delete(key);return true;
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
  if(action==='session'){const session=await storage.get('session:'+token),a=await storage.get('account');return session&&session.expires>now&&a&&!a.disabled&&a.id===session.id?reply({id:session.id,canHost:(a.role||'host')==='host',name:a.name||'',verified:a.verified===true,ownerProvisioned:a.ownerProvisioned===true}):reply({error:'unauthenticated'},401)}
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
    if((firstName!==undefined||lastName!==undefined)&&(!validName(firstName)||!validName(lastName)))return {error:'invalid_name',status:400};
    if(account)return {error:'account_unavailable',status:409};
    const salt=randomToken(),hash=await passwordHash(password,salt),id=randomToken();
    await tx.put('account',{salt,hash,id,createdAt:now,role:'host',...(firstName&&lastName?{firstName:firstName.trim(),lastName:lastName.trim(),name:firstName.trim()+' '+lastName.trim()}:{})});
    return {id,hash};
   }
   if(!account||account.disabled||account.firebaseUid||!equal(account.hash,await passwordHash(password,account.salt)))return {error:'invalid_login',status:401};
   return {id:account.id,hash:account.hash};
  });
  if(result.error)return reply({error:result.error},result.status);
  const key=await sha256(token);
  // A bounded number of short-lived sessions per identity.
  const issued=await storage.transaction(async tx=>{
   const current=await tx.get('account');if(!current||current.disabled||current.id!==result.id||!equal(current.hash,result.hash))return false;
   const sessions=await tx.list({prefix:'session:'});
   for(const [k,v] of sessions)if(v.expires<=now)await tx.delete(k);
   const live=Array.from(sessions.entries()).filter(([,v])=>v.expires>now).sort((a,b)=>a[1].expires-b[1].expires);
   while(live.length>=5)await tx.delete(live.shift()[0]);
   await tx.put('session:'+key,{id:result.id,expires:now+(remember===true?REMEMBER:HOURS)});return true;
  });return issued?reply({ok:true}):reply({error:'invalid_login'},401);
 }
 async alarm(){await this.ctx.storage.deleteAll()}
}
const cookieName='wamdah_meet_session';
function sessionCookie(request){const v=request.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1)||'';return /^[a-f0-9]{64}[.][A-Za-z0-9_-]{43}$/.test(v)?v:null}
export function identityStub(env,key){return env.WAMDAH_IDENTITIES.get(env.WAMDAH_IDENTITIES.idFromName(key))}
export const internal=(stub,data)=>stub.fetch('https://identity.internal/',{method:'POST',body:JSON.stringify(data)});
export const firstParty=request=>request.headers.get('origin')===new URL(request.url).origin;
// Owner identity fingerprint, not a credential. Administrative access still requires verified email.
export async function ownerKey(env){const email=String(env.WAMDAH_ADMIN_EMAIL||'').trim().toLowerCase();return validEmail(email)?sha256('wamdah-account:'+email):'932b77fe384141bcd0c8b657f2845068ac5f5a73ea2efccc7c46bfc81dd9bbfd'}
export async function authenticateWamdah(request,env,options={}){const cookie=sessionCookie(request);if(!cookie||!env.WAMDAH_IDENTITIES)return null;const [key,token]=cookie.split('.');const result=await internal(identityStub(env,key),{action:'session',token:await sha256(token)});if(!result.ok){if(options.strict&&result.status!==401)throw Error('identity_unavailable');return null}const user=await result.json(),owner=await ownerKey(env);return {...user,isAdmin:!!((user.verified||user.ownerProvisioned)&&equal(key,owner))} }
const setCookie=(value,age)=>cookieName+'='+value+'; Path=/meet; Secure; HttpOnly; SameSite=Strict; Max-Age='+age;
export async function accountRoute(request,env){
 if(request.method!=='POST'||!firstParty(request))return reply({error:'forbidden'},403);
 if(!env.WAMDAH_IDENTITIES)return reply({error:'unavailable'},503);
 const action=new URL(request.url).pathname.split('/').at(-1);
 if(action==='me'){const user=await authenticateWamdah(request,env);return user?reply({isAdmin:user.isAdmin,verified:user.verified,name:user.name}):reply({error:'unauthenticated'},401)}
 if(action==='logout'){const value=sessionCookie(request);if(value){const [key,token]=value.split('.');await internal(identityStub(env,key),{action:'logout',token:await sha256(token)})}return reply({ok:true},200,{'set-cookie':setCookie('',0)})}
 if(action==='password-change'){const value=sessionCookie(request);if(!value)return reply({error:'unauthenticated'},401);const [key,token]=value.split('.');let data;try{const raw=await request.text();if(raw.length>2048)return reply({error:'too_large'},413);data=JSON.parse(raw)}catch{return reply({error:'invalid_request'},400)}const result=await internal(identityStub(env,key),{action:'password-change',token:await sha256(token),password:data?.password,newPassword:data?.newPassword});return result.ok?reply({ok:true},200,{'set-cookie':setCookie('',0)}):result}
 if(action==='profile'){const value=sessionCookie(request);if(!value)return reply({error:'unauthenticated'},401);const [key,token]=value.split('.');let data;try{const raw=await request.text();if(raw.length>1024)return reply({error:'too_large'},413);data=JSON.parse(raw)}catch{return reply({error:'invalid_request'},400)}return internal(identityStub(env,key),{action:'profile',token:await sha256(token),profileName:data?.name})}
 if(!['register','login','request-register','request-reset','complete-email','owner-bootstrap','verify-signup','resend-verification'].includes(action))return reply({error:'not_found'},404);
 const raw=await request.text();if(raw.length>4096)return reply({error:'too_large'},413);
 let data;try{data=JSON.parse(raw)}catch{return reply({error:'invalid_request'},400)}
 if(action==='verify-signup'){
  const key=data?.key,token=data?.token;
  if(typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key)||typeof token!=='string'||!tokenPattern.test(token))return reply({error:'invalid_activation'},400);
  const proof=request.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith('wamdah_signup_proof='))?.slice('wamdah_signup_proof='.length)||'';
  const verified=await internal(identityStub(env,key),{action:'signup-confirm',token:await sha256(token),proof:tokenPattern.test(proof)?await sha256(proof):'',password:data.password});if(!verified.ok)return verified;const result=await verified.json();if(validEmail(result.email))await indexIdentity(env,result.email,key);return reply({ok:true},200,{'set-cookie':'wamdah_signup_proof=; Path=/meet; Secure; HttpOnly; SameSite=Lax; Max-Age=0'});
 }
 const email=typeof data?.email==='string'?data.email.trim().toLowerCase():'';
 if(!validEmail(email))return reply({error:'invalid_email'},400);
 if(action==='owner-bootstrap'){
  const key=await sha256('wamdah-account:'+email);
  if(!equal(key,await ownerKey(env))||typeof env.WAMDAH_OWNER_SETUP!=='string'||env.WAMDAH_OWNER_SETUP.length<32)return reply({error:'owner_setup_unavailable'},403);
  const limit=identityStub(env,await sha256('wamdah-owner-setup-rate:'+(request.headers.get('CF-Connecting-IP')||'unknown')));
  if(!(await internal(limit,{action:'email-rate'})).ok)return reply({error:'try_later'},429);
  if(typeof data.setup!=='string'||data.setup.length>512||!equal(await sha256(data.setup),await sha256(env.WAMDAH_OWNER_SETUP)))return reply({error:'forbidden'},403);
  const result=await internal(identityStub(env,key),{action:'owner-bootstrap',password:data.password});
  if(result.ok)await indexIdentity(env,email,key);
  return result;
 }
 if(firebaseReady(env)&&['register','login','request-reset','resend-verification'].includes(action)){
  const key=await sha256('wamdah-account:'+email),stub=identityStub(env,key),isOwner=equal(key,await ownerKey(env));
  const stateResponse=await internal(stub,{action:'firebase-status'});if(!stateResponse.ok)return reply({error:'email_unavailable'},503);
  const state=await stateResponse.json();
  // Legacy accounts (including owner) never auto-link based on email.
  if(!isOwner&&(!state.exists||state.firebase)){
   if(state.disabled)return reply({error:'invalid_login'},401);
   const limit=identityStub(env,await sha256('wamdah-firebase-rate:'+action+':'+(request.headers.get('CF-Connecting-IP')||'unknown')+(action==='login'?':'+key:'')));
   if(!(await internal(limit,{action:'email-rate'})).ok)return reply({error:'try_later'},429);
   if(action==='request-reset'){
    const result=await firebaseAuth(env,'sendOobCode',{requestType:'PASSWORD_RESET',email,continueUrl:'https://wamdah.ca/meet/account'});
    return result.ok||result.error==='invalid_login'?reply({ok:true},202):reply({error:result.error},result.status);
   }
   if(typeof data.password!=='string'||data.password.length<12||data.password.length>256)return reply({error:'invalid_password'},400);
   if(action==='register'){
    if(state.exists)return reply({error:'account_unavailable'},409);
    if(!validName(data.firstName)||!validName(data.lastName))return reply({error:'invalid_name'},400);
    const result=await firebaseSignup(env,{email,password:data.password,firstName:data.firstName.trim(),lastName:data.lastName.trim()});
    return result.ok?reply({ok:true,pending:true},202):reply({error:result.error},result.status);
   }
   const login=await firebaseLogin(env,email,data.password);
   if(action==='resend-verification'){
    if(login.ok)return reply({ok:true},202);
    if(login.error!=='email_not_verified')return reply({error:login.error},login.status);
    const result=await firebaseAuth(env,'sendOobCode',{requestType:'VERIFY_EMAIL',idToken:login.idToken,continueUrl:'https://wamdah.ca/meet/account'});
    return result.ok?reply({ok:true},202):reply({error:result.error},result.status);
   }
   if(!login.ok)return reply({error:login.error},login.status);
   const token=randomToken(),issued=await internal(stub,{action:'firebase-session',uid:login.uid,profileName:login.name,token,remember:data.remember===true});
   if(!issued.ok)return issued;await indexIdentity(env,email,key);
   return reply({ok:true},200,{'set-cookie':setCookie(key+'.'+token,data.remember===true?2592000:28800)});
  }
 }
 if(['request-register','request-reset','complete-email'].includes(action)){
  if(!env.WAMDAH_RESEND_KEY||!env.WAMDAH_EMAIL_FROM)return reply({error:'email_unavailable'},503);
  const stub=identityStub(env,await sha256('wamdah-account:'+email));
  if(action==='complete-email'){
   if(typeof data.token!=='string'||!tokenPattern.test(data.token))return reply({error:'invalid_activation'},400);
   const completed=await internal(stub,{action:'email-complete',token:await sha256(data.token),password:data.password});if(completed.ok)await indexIdentity(env,email,await sha256('wamdah-account:'+email));return completed;
  }
  const limit=identityStub(env,await sha256('wamdah-email-rate:'+(request.headers.get('CF-Connecting-IP')||'unknown')));
  if(!(await internal(limit,{action:'email-rate'})).ok)return reply({error:'try_later'},429);
  const purpose=action==='request-register'?'register':'reset',token=randomToken(),hash=await sha256(token);
  const claim=await internal(stub,{action:'email-claim',purpose,token:hash,proof:equal(await sha256('wamdah-account:'+email),await ownerKey(env))?'owner':''});
  if(!claim.ok)return reply({error:'email_unavailable'},503);
  if(!(await claim.json()).send)return reply({ok:true},202);
  const url=new URL('https://wamdah.ca/meet/account');url.hash='email-'+token;
  const subject=purpose==='register'?'تأكيد حساب Wamdah Meet':'استعادة كلمة مرور Wamdah Meet';
  try{const sent=await (env.WAMDAH_EMAIL_FETCH||fetch)('https://api.resend.com/emails',{method:'POST',headers:{authorization:'Bearer '+env.WAMDAH_RESEND_KEY,'content-type':'application/json'},body:JSON.stringify({from:env.WAMDAH_EMAIL_FROM,to:[email],subject,text:[subject,url.href,'الرابط صالح لمدة 30 دقيقة.'].join(String.fromCharCode(10))}),signal:AbortSignal.timeout(7000)});if(sent.ok)return reply({ok:true},202)}catch{}
  await internal(stub,{action:'email-release',token:hash});return reply({error:'email_unavailable'},503);
 }
 if(action==='register'){
  const key=await sha256('wamdah-account:'+email),owner=await ownerKey(env);
  if(equal(key,owner))return reply({error:'owner_verification_required'},403);
  if(!validName(data.firstName)||!validName(data.lastName))return reply({error:'invalid_name'},400);
  if(!env.WAMDAH_RESEND_KEY||!env.WAMDAH_EMAIL_FROM)return reply({error:'email_unavailable'},503);
  const limit=identityStub(env,await sha256('wamdah-register-rate:'+(request.headers.get('CF-Connecting-IP')||'unknown')));
  if(!(await internal(limit,{action:'email-rate'})).ok)return reply({error:'try_later'},429);
  const token=randomToken(),proof=randomToken(),hash=await sha256(token),stub=identityStub(env,key);
  const pending=await internal(stub,{action:'signup-pending',email,password:data.password,firstName:data.firstName,lastName:data.lastName,token:hash,proof:await sha256(proof)});
  if(!pending.ok)return pending;
  const url=new URL('https://wamdah.ca/meet/account');url.hash='verify-'+key+'.'+token;
  try{const sent=await (env.WAMDAH_EMAIL_FETCH||fetch)('https://api.resend.com/emails',{method:'POST',headers:{authorization:'Bearer '+env.WAMDAH_RESEND_KEY,'content-type':'application/json'},body:JSON.stringify({from:env.WAMDAH_EMAIL_FROM,to:[email],subject:'تأكيد حساب Wamdah Meet',text:['إذا أنشأت حسابًا في Wamdah Meet، افتح الرابط لتأكيد بريدك ثم سجّل الدخول. تجاهل الرسالة إن لم تطلب التسجيل.',url.href,'الرابط صالح لمدة 30 دقيقة.'].join(String.fromCharCode(10))}),signal:AbortSignal.timeout(7000)});if(sent.ok)return reply({ok:true,pending:true},202,{'set-cookie':'wamdah_signup_proof='+proof+'; Path=/meet; Secure; HttpOnly; SameSite=Lax; Max-Age=1800'})}catch{}
  await internal(stub,{action:'signup-release',token:hash});return reply({error:'email_unavailable'},503);
 }
 // Existing accounts retain their login and data; new registration is gated by verification.
 const key=await sha256('wamdah-account:'+email),token=randomToken();
 const result=await internal(identityStub(env,key),{action,password:data.password,token,firstName:data.firstName,lastName:data.lastName,remember:data.remember===true});
 if(!result.ok)return result;
 await indexIdentity(env,email,key);
 return reply({ok:true},200,{'set-cookie':setCookie(key+'.'+token,data.remember===true?2592000:28800)});
}

async function indexIdentity(env,email,key){try{await internal(identityStub(env,'meet-admin-directory'),{action:'directory-upsert',entry:{email,key}})}catch{}}
