const lifetime = 30 * 60 * 1000;
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function academyEmailConfigured(env) {
  return Boolean(env.ACADEMY_RESEND_KEY && env.ACADEMY_EMAIL_FROM);
}

export async function academyEmail(request, env, { json, readJson, randomToken, sha256, hashPassword }) {
  const reply = (value, status) => json(request, env, value, status);
  if (!academyEmailConfigured(env)) return reply({error:'email_unavailable'}, 503);
  const action = new URL(request.url).pathname.split('/').at(-1);
  const body = await readJson(request);
  const now = Date.now();
  if (action === 'complete-email') {
    if (typeof body?.token !== 'string' || !tokenPattern.test(body.token) || typeof body.password !== 'string' ||
        [...body.password].length < 14 || body.password.length > 256) {
      return reply({error:'invalid_activation'}, 400);
    }
    const hash = await sha256(body.token);
    const link = await env.DB.prepare(
      'SELECT email,purpose FROM academy_email_links WHERE token_hash=? AND expires_at>?'
    ).bind(hash, now).first();
    if (!link) return reply({error:'invitation_unavailable'}, 404);
    const {salt, hash: passwordHash} = await hashPassword(body.password);
    const completedAt = Date.now();
    const credential = salt + ':' + passwordHash;
    const valid = 'SELECT 1 FROM academy_email_links WHERE token_hash=? AND expires_at>?';
    const consume = env.DB.prepare('DELETE FROM academy_email_links WHERE token_hash=? AND expires_at>?').bind(hash, completedAt);
    let result;
    if (link.purpose === 'register') {
      const existing = await env.DB.prepare('SELECT id FROM academy_users WHERE id=?').bind(link.email).first();
      if (existing) return reply({error:'invitation_unavailable'}, 409);
      result = await env.DB.batch([
        env.DB.prepare(`INSERT INTO academy_users(id,role,verified)
          SELECT email,'student',1 FROM academy_email_links WHERE token_hash=? AND expires_at>?`).bind(hash, completedAt),
        env.DB.prepare(`INSERT INTO academy_credentials(user_id,password_hash)
          SELECT email,? FROM academy_email_links WHERE token_hash=? AND expires_at>?`).bind(credential, hash, completedAt),
        consume
      ]);
    } else {
      result = await env.DB.batch([
        env.DB.prepare(`UPDATE academy_credentials SET password_hash=? WHERE user_id=? AND EXISTS (${valid})
          AND EXISTS (SELECT 1 FROM academy_users WHERE id=? AND verified=1 AND disabled=0 AND role IN ('student','parent'))`)
          .bind(credential, link.email, hash, completedAt, link.email),
        env.DB.prepare(`DELETE FROM academy_sessions WHERE user_id=? AND EXISTS (${valid})
          AND EXISTS (SELECT 1 FROM academy_users WHERE id=? AND verified=1 AND disabled=0 AND role IN ('student','parent'))`).bind(link.email, hash, completedAt, link.email),
        consume
      ]);
    }
    return result[0].meta.changes ? reply({ok:true}, 200) : reply({error:'invitation_unavailable'}, 409);
  }

  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!emailPattern.test(email) || email.length > 254) return reply({error:'invalid_email'}, 400);
  const client = request.headers.get('CF-Connecting-IP') || 'unknown';
  const rateKey = await sha256('academy-email:' + client);
  const window = Math.floor(now / lifetime);
  const rate = await env.DB.prepare(`INSERT INTO academy_login_limits VALUES (?,?,1)
    ON CONFLICT(client_hash) DO UPDATE SET attempts=CASE WHEN window_start=excluded.window_start
    THEN attempts+1 ELSE 1 END, window_start=excluded.window_start RETURNING attempts`).bind(rateKey, window).first();
  if (rate.attempts > 5) return reply({error:'try_later'}, 429);

  const purpose = action === 'register' ? 'register' : 'reset';
  const user = await env.DB.prepare(`SELECT u.id,u.role,u.verified,u.disabled,c.user_id AS has_credentials FROM academy_users u
    LEFT JOIN academy_credentials c ON c.user_id=u.id WHERE u.id=?`).bind(email).first();
  const eligible = purpose === 'register' ? !user :
    user?.verified === 1 && user.disabled === 0 && user.has_credentials && ['student','parent'].includes(user.role);
  if (!eligible) return reply({ok:true}, 202);

  const token = randomToken();
  const tokenHash = await sha256(token);
  const claim = await env.DB.prepare(`INSERT INTO academy_email_links(token_hash,email,purpose,expires_at)
    VALUES (?,?,?,?) ON CONFLICT(email,purpose) DO UPDATE SET token_hash=excluded.token_hash,expires_at=excluded.expires_at
    WHERE academy_email_links.expires_at <= ?`).bind(tokenHash, email, purpose, now + lifetime, now + lifetime - 120000).run();
  if (!claim.meta.changes) return reply({ok:true}, 202);

  const url = new URL('/academy/account', request.url);
  url.hash = 'email-' + token;
  const subject = purpose === 'register' ? 'تأكيد حساب MyProf Academy' : 'استعادة كلمة مرور MyProf Academy';
  try {
    const response = await (env.ACADEMY_EMAIL_FETCH || fetch)('https://api.resend.com/emails', {
      method:'POST',
      headers:{Authorization:'Bearer ' + env.ACADEMY_RESEND_KEY, 'Content-Type':'application/json'},
      body:JSON.stringify({from:env.ACADEMY_EMAIL_FROM,to:[email],subject,
        text:subject + '\n' + url.href + '\nينتهي هذا الرابط بعد ٣٠ دقيقة.'}),
      signal:AbortSignal.timeout(7000)
    });
    if (response.ok) return reply({ok:true}, 202);
  } catch {
    // Allow a later request to retry when the transport is unavailable.
  }
  await env.DB.prepare('DELETE FROM academy_email_links WHERE token_hash=?').bind(tokenHash).run();
  return reply({error:'email_unavailable'}, 503);
}
