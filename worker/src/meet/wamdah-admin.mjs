import {firstParty,sha256,identityStub,internal} from './wamdah-identity.mjs';
const headers={'cache-control':'no-store','referrer-policy':'no-referrer','x-content-type-options':'nosniff'};
const reply=(body,status=200)=>Response.json(body,{status,headers});
const enabled=env=>typeof env.WAMDAH_ADMIN_KEY==='string'&&env.WAMDAH_ADMIN_KEY.length>=32;
const emailOK=v=>typeof v==='string'&&v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export async function adminRoute(request,env){
 if(request.method!=='POST'||!firstParty(request))return reply({error:'forbidden'},403);
 if(!enabled(env)||!env.WAMDAH_IDENTITIES)return reply({error:'admin_not_configured'},503);
 const provided=request.headers.get('x-wamdah-admin-key')||'';
 if(provided.length>512)return reply({error:'forbidden'},403);
 const [a,b]=await Promise.all([sha256(provided),sha256(env.WAMDAH_ADMIN_KEY)]);let mismatch=0;for(let i=0;i<a.length;i++)mismatch|=a.charCodeAt(i)^b.charCodeAt(i);
 if(mismatch){const limit=identityStub(env,'admin-rate:'+await sha256(request.headers.get('CF-Connecting-IP')||'unknown'));const rate=await internal(limit,{action:'admin-rate'});return reply({error:rate.ok?'forbidden':'try_later'},rate.ok?403:429)}
 const raw=await request.text();if(raw.length>2048)return reply({error:'too_large'},413);let data;try{data=JSON.parse(raw)}catch{return reply({error:'invalid_request'},400)}
 if(!data||typeof data!=='object'||Array.isArray(data))return reply({error:'invalid_request'},400);
 const action=new URL(request.url).pathname.split('/').at(-1);
 if(action==='status')return reply({configured:true,emailConfigured:!!(env.WAMDAH_RESEND_KEY&&env.WAMDAH_EMAIL_FROM),pilotConfigured:typeof env.WAMDAH_PILOT_INVITE==='string'&&env.WAMDAH_PILOT_INVITE.length>=24,turnConfigured:!!(env.MEET_TURN_SECRET),directory:'registration_and_login'});
 if(action==='list'){
  if(data.cursor!==undefined&&data.cursor!==null&&!/^[a-f0-9]{64}$/.test(data.cursor))return reply({error:'invalid_request'},400);
  return internal(identityStub(env,'meet-admin-directory'),{action:'directory-list',cursor:data.cursor});
 }
 if(!['lookup','update'].includes(action))return reply({error:'not_found'},404);
 const email=typeof data.email==='string'?data.email.trim().toLowerCase():'';if(!emailOK(email))return reply({error:'invalid_email'},400);
 const stub=identityStub(env,await sha256('wamdah-account:'+email));
 if(action==='lookup')return internal(stub,{action:'admin-info'});
 return internal(stub,{action:'admin-update',disabled:data.disabled,role:data.role});
}
export const adminHtml=`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>إدارة Wamdah Meet</title><style>body{background:#120e1d;color:#f7f3ff;font:16px system-ui;max-width:1000px;margin:auto;padding:20px}section{background:#20182d;padding:18px;border-radius:16px;margin:12px 0}button,input,select{font:inherit;padding:10px;border-radius:8px;border:1px solid #66527c}button{background:#c8a8ff;color:#211331;cursor:pointer}input{max-width:100%;box-sizing:border-box}a{color:#dac6ff}label{display:block;margin:10px 0}table{width:100%;border-collapse:collapse}td,th{padding:8px;text-align:start;border-bottom:1px solid #57466b;overflow-wrap:anywhere}[hidden]{display:none!important}.scroll{overflow:auto}.muted{color:#c4b5d5}</style><a href="/meet">← Wamdah Meet</a><h1>لوحة إدارة Wamdah Meet</h1><section><form id="unlock"><label>مفتاح الإدارة <input type="password" id="key" required minlength="32" autocomplete="off"></label><button>دخول المدير</button></form><p id="status" role="status"></p></section><main id="dashboard" hidden><section><h2>حالة الخدمات</h2><p id="services"></p><button id="lock">قفل الإدارة</button></section><section><h2>المستخدمون</h2><p class="muted">يظهر الحساب بعد تسجيله أو دخوله منذ إضافة الدليل. البحث بالبريد يصل أيضًا إلى الحسابات القديمة.</p><label>بحث بالبريد <input type="email" id="email"></label><button id="lookup">بحث</button><button id="refresh">تحديث القائمة</button><div class="scroll"><table><thead><tr><th>البريد</th><th>آخر دخول أو تسجيل</th><th>الإدارة</th></tr></thead><tbody id="users"></tbody></table></div><button id="more" hidden>المزيد</button></section><section id="detail" hidden><h2 id="selected"></h2><p id="accountInfo"></p><label>الصلاحية <select id="role"><option value="host">مضيف</option><option value="participant">مشارك فقط</option></select></label><button id="saveRole">حفظ الصلاحية</button><button id="toggle">تعليق الحساب</button></section></main><script src="/meet/admin.js" defer></script></html>`;
export const adminJs=`(()=>{const $=id=>document.getElementById(id);let key='',cursor=null,selected='',info=null;
 async function call(action,data={}){const r=await fetch('/meet/api/admin/'+action,{method:'POST',headers:{'content-type':'application/json','x-wamdah-admin-key':key},body:JSON.stringify(data)});const b=await r.json();if(!r.ok)throw Error(({admin_not_configured:'مفتاح الإدارة غير مفعّل على الخادم.',forbidden:'مفتاح غير صحيح.',try_later:'محاولات كثيرة؛ أعد المحاولة لاحقًا.',not_found:'الحساب غير موجود.'})[b.error]||b.error||'تعذر الاتصال');return b}
 const safe=fn=>async e=>{e?.preventDefault();try{await fn()}catch(err){$('status').textContent=err.message}};
 async function list(reset){if(reset){cursor=null;$('users').replaceChildren()}const b=await call('list',{cursor});for(const u of b.entries){const tr=document.createElement('tr');for(const t of [u.email,new Date(u.lastSeen).toLocaleString('ar')]){const td=document.createElement('td');td.textContent=t;tr.append(td)}const td=document.createElement('td'),btn=document.createElement('button');btn.textContent='إدارة';btn.onclick=safe(()=>lookup(u.email));td.append(btn);tr.append(td);$('users').append(tr)}cursor=b.next;$('more').hidden=!cursor}
 async function lookup(email){const b=await call('lookup',{email});selected=email;info=b;$('detail').hidden=false;$('selected').textContent=email;$('accountInfo').textContent=(b.verified?'البريد مؤكد':'البريد غير مؤكد')+' — '+(b.disabled?'معلّق':'نشط')+(b.name?' — '+b.name:'');$('role').value=b.role;$('toggle').textContent=b.disabled?'إعادة تفعيل الحساب':'تعليق الحساب'}
 $('unlock').onsubmit=safe(async()=>{key=$('key').value;$('key').value='';const b=await call('status');$('dashboard').hidden=false;$('services').textContent='البريد: '+(b.emailConfigured?'مهيأ':'غير مهيأ')+' | التسجيل التجريبي: '+(b.pilotConfigured?'مهيأ':'غير مهيأ');$('status').textContent='تم الدخول إلى الإدارة';await list(true)});
 $('lock').onclick=()=>{key='';selected='';info=null;cursor=null;$('dashboard').hidden=true;$('detail').hidden=true;$('users').replaceChildren();$('status').textContent='تم قفل الإدارة'};
 $('lookup').onclick=safe(()=>lookup($('email').value.trim().toLowerCase()));$('refresh').onclick=safe(()=>list(true));$('more').onclick=safe(()=>list(false));
 $('saveRole').onclick=safe(async()=>{if(!selected)return;await call('update',{email:selected,role:$('role').value});await lookup(selected);$('status').textContent='تم حفظ الصلاحية'});
 $('toggle').onclick=safe(async()=>{if(!selected||!info||!confirm(info.disabled?'إعادة تفعيل الحساب؟':'تعليق الحساب وإلغاء جلساته الحالية؟'))return;await call('update',{email:selected,disabled:!info.disabled});await lookup(selected);$('status').textContent='تم تحديث الحساب'});
})();`;
