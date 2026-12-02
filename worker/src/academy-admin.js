const memberRoles = new Set(['admin', 'editor', 'student', 'teacher', 'parent']);

// D1 administration bridge. Existing authenticated administrator session is required.
export async function academyAdmin(request,env,admin,json,readJson,isFirstParty){
 const path=new URL(request.url).pathname;
 if(!path.startsWith('/api/admin/academy/'))return null;
 if(!admin)return json(request,env,{error:'unauthenticated'},401);
 if(request.method==='POST'&&!isFirstParty(request))return json(request,env,{error:'forbidden'},403);
 if(path==='/api/admin/academy/users'&&request.method==='GET'){
  const {results}=await env.DB.prepare('SELECT id,role,verified,disabled,trial_started_at FROM academy_users ORDER BY id LIMIT 100').all();
  return json(request,env,{users:results||[]});
 }
 if (path === '/api/admin/academy/users' && request.method === 'POST') {
  const body = await readJson(request);
  if (typeof body?.email !== 'string' || !memberRoles.has(body.role)) {
   return json(request, env, { message: 'أدخل بريدًا إلكترونيًا واختر دورًا صالحًا.' }, 400);
  }
  const email = body.email.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
   return json(request, env, { message: 'أدخل بريدًا إلكترونيًا صالحًا.' }, 400);
  }
  const result = await env.DB.batch([
   env.DB.prepare(`INSERT INTO academy_audit(id,actor_id,user_id,action,at)
     SELECT ?,?,?,'createMember',? WHERE NOT EXISTS (SELECT 1 FROM academy_users WHERE id=?)`)
     .bind(crypto.randomUUID(), admin.id, email, Date.now(), email),
   env.DB.prepare('INSERT INTO academy_users(id,role) VALUES (?,?) ON CONFLICT(id) DO NOTHING')
     .bind(email, body.role)
  ]);
  if (!result[1].meta.changes) {
   return json(request, env, { message: 'هذا البريد مسجّل لدى الأكاديمية.' }, 409);
  }
  return json(request, env, { id: email }, 201);
 }
 if (path === '/api/admin/academy/users/role' && request.method === 'POST') {
  const body = await readJson(request);
  if (typeof body?.id !== 'string' || !body.id || !memberRoles.has(body.role)) {
   return json(request, env, { message: 'اختر عضوًا ودورًا صالحًا.' }, 400);
  }
  const result = await env.DB.batch([
   env.DB.prepare(`INSERT INTO academy_audit(id,actor_id,user_id,action,at)
     SELECT ?,?,id,'changeMemberRole',? FROM academy_users WHERE id=? AND role<>'owner' AND role<>?`)
     .bind(crypto.randomUUID(), admin.id, Date.now(), body.id, body.role),
   env.DB.prepare(`UPDATE academy_users SET role=?, permissions_json='[]', scopes_json='[]'
     WHERE id=? AND role<>'owner' AND role<>?`).bind(body.role, body.id, body.role)
  ]);
  if (!result[1].meta.changes) {
   return json(request, env, { message: 'لم يتغيّر الدور. تأكد من العضو والدور المختار.' }, 409);
  }
  return json(request, env, { ok: true });
 }
 if (path === '/api/admin/academy/free-grants' && request.method === 'GET') {
  const userId = new URL(request.url).searchParams.get('userId');
  if (!userId) return json(request, env, {message:'اختر عضوًا.'}, 400);
  const { results } = await env.DB.prepare(`SELECT id, status, starts_at, ends_at, language, level, course
    FROM academy_grants WHERE user_id=? AND kind='free'
    ORDER BY starts_at DESC, id DESC`).bind(userId).all();
  return json(request, env, {grants:results});
 }
 if(path==='/api/admin/academy/free-grants'&&request.method==='POST'){
  const b=await readJson(request),s=b?.scope;
  if(typeof b?.userId!=='string'||!s||!['*','ar','en','fr','es','ms','tr'].includes(s.language)|| (s.level!=null&&(!Number.isInteger(s.level)||s.level<1))||(s.course!=null&&(typeof s.course!=='string'||!s.course.trim()||s.course.length>200)))return json(request,env,{error:'invalid_request'},400);
  const now=Date.now();
  if(s.endsAt!==null&&(!Number.isSafeInteger(s.endsAt)||s.endsAt<=now))return json(request,env,{error:'invalid_expiry'},400);
  const id=crypto.randomUUID();
  const result=await env.DB.batch([
   env.DB.prepare("INSERT INTO academy_grants(id,user_id,kind,status,starts_at,ends_at,language,level,course) SELECT ?,id,'free','active',?,?,?,?,? FROM academy_users WHERE id=? AND disabled=0 AND role IN ('student','parent','teacher')").bind(id,now,s.endsAt,s.language,s.level??null,s.course??null,b.userId),
   env.DB.prepare("INSERT INTO academy_audit(id,actor_id,user_id,action,grant_id,at) SELECT ?,?,user_id,'grantFree',id,? FROM academy_grants WHERE id=?").bind(crypto.randomUUID(),admin.id,now,id)
  ]);
  if(!result[0].meta.changes)return json(request,env,{error:'user_unavailable',message:'المنح المجانية متاحة للطالب أو المدرّس أو ولي الأمر عندما يكون حسابه نشطًا.'},404);
  return json(request,env,{id},201);
 }
 if(path==='/api/admin/academy/revoke-free'&&request.method==='POST'){
  const b=await readJson(request);
  if(typeof b?.grantId!=='string')return json(request,env,{error:'invalid_request'},400);
  const now=Date.now();
  const result=await env.DB.batch([
   env.DB.prepare("INSERT INTO academy_audit(id,actor_id,user_id,action,grant_id,at) SELECT ?,?,user_id,'revokeFree',id,? FROM academy_grants WHERE id=? AND kind='free' AND status='active'").bind(crypto.randomUUID(),admin.id,now,b.grantId),
   env.DB.prepare("UPDATE academy_grants SET status='revoked' WHERE id=? AND kind='free' AND status='active'").bind(b.grantId)
  ]);
  return result[1].meta.changes?json(request,env,{ok:true}):json(request,env,{error:'grant_unavailable',message:'هذه المنحة غير متاحة للإلغاء.'},404);
 }
 return json(request,env,{error:'not_found'},404);
}
