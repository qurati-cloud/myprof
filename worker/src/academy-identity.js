import { academyEmail, academyEmailConfigured } from './academy-email.js';
import { trialIsPublished, trialStatus, startAcademyTrial } from './academy-trial.js';

const hour = 3600000;
const memberCookie = 'mp_academy';

function cookie(value, maxAge) {
  return { 'set-cookie': `${memberCookie}=${value}; HttpOnly; Secure; SameSite=Strict; Path=/api/academy; Max-Age=${maxAge}` };
}

export async function academyIdentity(request, env, helpers) {
  const { json, readJson, isFirstParty, getCookie, randomToken, sha256, hashPassword, trialPlan, curriculum } = helpers;
  const path = new URL(request.url).pathname;
  const reply = (data, status, headers) => json(request, env, data, status, headers);
  const now = Date.now();

  if (request.method === 'POST' && !isFirstParty(request)) return reply({error:'forbidden'}, 403);
  if (request.method === 'GET' && path === '/api/academy/email-status') {
    let enabled = false;
    if (academyEmailConfigured(env)) {
      try {
        await env.DB.prepare('SELECT token_hash FROM academy_email_links LIMIT 0').all();
        enabled = true;
      } catch {}
    }
    return reply({enabled}, 200);
  }
  if (request.method === 'POST' && ['/api/academy/register','/api/academy/request-reset','/api/academy/complete-email'].includes(path)) {
    return academyEmail(request, env, helpers);
  }
  if (request.method === 'POST' && path === '/api/academy/activate') {
    const body = await readJson(request);
    if (typeof body?.token !== 'string' || !/^[\w-]{43}$/.test(body.token) ||
        typeof body.password !== 'string' || [...body.password].length < 14 || body.password.length > 256) {
      return reply({error:'invalid_activation'}, 400);
    }
    const hash = await sha256(body.token);
    const invitation = await env.DB.prepare(`
      SELECT i.user_id FROM academy_invitations i JOIN academy_users u ON u.id=i.user_id
      WHERE i.token_hash=? AND i.expires_at>? AND u.disabled=0
    `).bind(hash, now).first();
    if (!invitation) return reply({error:'invitation_unavailable'}, 404);
    const {salt, hash: passwordHash} = await hashPassword(body.password);
    const userId = invitation.user_id;
    const result = await env.DB.batch([
      env.DB.prepare(`INSERT INTO academy_credentials(user_id,password_hash)
        SELECT i.user_id,? FROM academy_invitations i JOIN academy_users u ON u.id=i.user_id
        WHERE i.token_hash=? AND i.expires_at>? AND u.disabled=0
        ON CONFLICT(user_id) DO NOTHING`).bind(salt + ':' + passwordHash, hash, now),
      env.DB.prepare(`UPDATE academy_users SET verified=1 WHERE id=? AND
        EXISTS (SELECT 1 FROM academy_credentials WHERE user_id=?) AND
        EXISTS (SELECT 1 FROM academy_invitations WHERE token_hash=? AND expires_at>?)`)
        .bind(userId, userId, hash, now),
      env.DB.prepare(`DELETE FROM academy_invitations WHERE token_hash=? AND
        EXISTS (SELECT 1 FROM academy_credentials WHERE user_id=?)`).bind(hash, userId)
    ]);
    if (!result[0].meta.changes) return reply({error:'invitation_unavailable'}, 409);
    return reply({ok:true}, 201);
  }
  if (request.method === 'POST' && path === '/api/academy/login') {
    const body = await readJson(request);
    if (typeof body?.email !== 'string' || body.email.length > 254 ||
        typeof body.password !== 'string' || !body.password || body.password.length > 256) {
      return reply({error:'invalid_login'}, 400);
    }
    const client = request.headers.get('CF-Connecting-IP') || 'unknown';
    const clientHash = await sha256(client);
    const window = Math.floor(now / (hour / 4));
    const limit = await env.DB.prepare(`INSERT INTO academy_login_limits VALUES (?, ?, 1)
      ON CONFLICT(client_hash) DO UPDATE SET attempts=CASE WHEN window_start=excluded.window_start
      THEN attempts+1 ELSE 1 END, window_start=excluded.window_start RETURNING attempts`)
      .bind(clientHash, window).first();
    if (limit.attempts > 12) return reply({error:'try_later'}, 429);
    const user = await env.DB.prepare(`SELECT u.id,c.password_hash FROM academy_users u
      JOIN academy_credentials c ON c.user_id=u.id WHERE u.id=? AND u.disabled=0 AND u.verified=1`)
      .bind(body.email.trim().toLowerCase()).first();
    const [salt, expected] = (user?.password_hash || ('0'.repeat(32) + ':' + '0'.repeat(64))).split(':');
    const { hash } = await hashPassword(body.password, salt);
    let difference = 0;
    for (let i = 0; i < 64; i++) difference |= hash.charCodeAt(i) ^ expected.charCodeAt(i);
    if (!user || difference || expected.length !== 64) return reply({error:'invalid_login'}, 401);
    const token = randomToken();
    const session = await env.DB.prepare(`INSERT INTO academy_sessions(token_hash,user_id,expires_at)
      SELECT ?,u.id,? FROM academy_users u JOIN academy_credentials c ON c.user_id=u.id
      WHERE u.id=? AND u.disabled=0 AND u.verified=1 AND c.password_hash=?`)
      .bind(await sha256(token), now + 8 * hour, user.id, user.password_hash).run();
    if (!session.meta.changes) return reply({error:'invalid_login'}, 401);
    return reply({ok:true}, 200, cookie(token, 28800));
  }

  const token = getCookie(request, memberCookie);
  const tokenHash = token && /^[\w-]{43}$/.test(token) ? await sha256(token) : null;
  if (request.method === 'POST' && path === '/api/academy/logout') {
    if (tokenHash) await env.DB.prepare('DELETE FROM academy_sessions WHERE token_hash=?').bind(tokenHash).run();
    return reply({ok:true}, 200, cookie('', 0));
  }
  const readAccount = request.method === 'GET' && path === '/api/academy/me';
  const startTrial = request.method === 'POST' && path === '/api/academy/trial';
  if (readAccount || startTrial) {
    if (!tokenHash) return reply({error:'unauthenticated'}, 401);
    const member = await env.DB.prepare(`SELECT u.id,u.role,u.trial_started_at FROM academy_sessions s
      JOIN academy_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.disabled=0 AND u.verified=1`)
      .bind(tokenHash, now).first();
    if (!member) return reply({error:'unauthenticated'}, 401);
    const trialAvailable = trialIsPublished(trialPlan, curriculum);
    if (startTrial) {
      if (!trialAvailable) return reply({error:'trial_not_published'}, 409);
      const trial = await startAcademyTrial(env.DB, tokenHash, now, trialPlan);
      return trial ? reply({trial}, 201) : reply({error:'trial_already_used'}, 409);
    }
    const { results: grants } = await env.DB.prepare(`SELECT kind,language,level,course,starts_at,ends_at
      FROM academy_grants WHERE user_id=? AND status='active' AND starts_at<=?
      AND (ends_at>? OR (ends_at IS NULL AND kind='free'))`).bind(member.id, now, now).all();
    const trial = await trialStatus(env.DB, member, now, trialPlan, trialAvailable);
    return reply({member:{id:member.id, role:member.role}, grants, trial}, 200);
  }
  return reply({error:'not_found'}, 404);
}

export async function issueAcademyInvitation(request, env, admin, helpers) {
  const { json, readJson, isFirstParty, randomToken, sha256 } = helpers;
  const reply = (data, status) => json(request, env, data, status);
  if (!isFirstParty(request)) return reply({error:'forbidden'}, 403);
  const body = await readJson(request);
  if (typeof body?.id !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.id)) {
    return reply({message:'اختر عضوًا مسجّلًا ببريد إلكتروني.'}, 400);
  }
  const token = randomToken();
  const now = Date.now();
  const result = await env.DB.batch([
    env.DB.prepare(`INSERT INTO academy_audit(id,actor_id,user_id,action,at)
      SELECT ?,?,id,'issueInvitation',? FROM academy_users WHERE id=? AND disabled=0 AND role<>'owner'
      AND NOT EXISTS (SELECT 1 FROM academy_credentials WHERE user_id=academy_users.id)`)
      .bind(crypto.randomUUID(), admin.id, now, body.id),
    env.DB.prepare(`INSERT INTO academy_invitations(user_id,token_hash,expires_at)
      SELECT id,?,? FROM academy_users WHERE id=? AND disabled=0 AND role<>'owner'
      AND NOT EXISTS (SELECT 1 FROM academy_credentials WHERE user_id=academy_users.id)
      ON CONFLICT(user_id) DO UPDATE SET token_hash=excluded.token_hash, expires_at=excluded.expires_at`)
      .bind(await sha256(token), now + 24 * hour, body.id)
  ]);
  if (!result[1].meta.changes) return reply({message:'الدعوة غير متاحة لهذا العضو.'}, 409);
  const url = new URL('/academy/account', request.url);
  url.hash = token;
  return reply({url:url.href}, 201);
}
