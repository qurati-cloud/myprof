// HTTP routes for MyProf Meet. Every route requires a signed-in Academy member.
// Room state lives in the MeetRoom Durable Object (binding MEET_ROOMS).

const HOST_ROLES = new Set(['owner', 'admin', 'teacher']);
const ROOM_ID = /^[a-z0-9]{12}$/;
const STUN = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];

export function newRoomId() {
  const alphabet = 'abcdefghijkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return [...bytes].map(b => alphabet[b % alphabet.length]).join('');
}

export async function currentMember(request, env, { getCookie, sha256 }) {
  const token = getCookie(request, 'mp_academy');
  if (!token || !/^[\w-]{43}$/.test(token)) return null;
  return await env.DB.prepare(`SELECT u.id,u.role FROM academy_sessions s JOIN academy_users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>? AND u.disabled=0 AND u.verified=1`)
    .bind(await sha256(token), Date.now()).first();
}

export async function iceServers(env, fetchImpl = fetch) {
  if (!env.TURN_KEY_ID || !env.TURN_KEY_API_TOKEN) return { iceServers: STUN, turn: false };
  try {
    const response = await fetchImpl(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(env.TURN_KEY_ID)}/credentials/generate-ice-servers`, {
      method: 'POST',
      headers: { authorization: 'Bearer ' + env.TURN_KEY_API_TOKEN, 'content-type': 'application/json' },
      body: JSON.stringify({ ttl: 6 * 3600 })
    });
    if (!response.ok) throw new Error('turn ' + response.status);
    const body = await response.json();
    const servers = Array.isArray(body.iceServers) ? body.iceServers : [body.iceServers];
    return { iceServers: [...STUN, ...servers.filter(Boolean)], turn: true };
  } catch {
    return { iceServers: STUN, turn: false };
  }
}

export async function academyMeet(request, env, helpers) {
  const { json, readJson, isFirstParty } = helpers;
  const reply = (data, status = 200) => json(request, env, data, status);
  const url = new URL(request.url);
  const path = url.pathname;

  if (!env.MEET_ROOMS) return reply({ error: 'meet_unavailable' }, 503);
  const member = await currentMember(request, env, helpers);
  if (!member) return reply({ error: 'unauthenticated' }, 401);
  const canHost = HOST_ROLES.has(member.role);

  if (path === '/api/academy/meet/me' && request.method === 'GET') {
    return reply({ member: { id: member.id, role: member.role }, canHost });
  }

  if (path === '/api/academy/meet/ice' && request.method === 'GET') {
    return reply(await iceServers(env, helpers.fetch));
  }

  if (path === '/api/academy/meet/rooms' && request.method === 'POST') {
    if (!isFirstParty(request)) return reply({ error: 'forbidden' }, 403);
    if (!canHost) return reply({ error: 'host_role_required' }, 403);
    const body = await readJson(request).catch(() => ({}));
    const id = newRoomId();
    const startsAt = Number.isFinite(Date.parse(body?.startsAt)) ? Date.parse(body.startsAt) : null;
    const stub = env.MEET_ROOMS.get(env.MEET_ROOMS.idFromName(id));
    const response = await stub.fetch('https://meet-room/init', {
      method: 'POST',
      body: JSON.stringify({ id, title: body?.title, hostId: member.id, startsAt })
    });
    const data = await response.json();
    if (!response.ok) return reply(data, response.status);
    if (env.DB) {
      try {
        await env.DB.prepare(`INSERT INTO academy_audit(id,actor_id,user_id,action,at) VALUES (?,?,?,?,?)`)
          .bind(crypto.randomUUID(), member.id, member.id, 'meetRoomCreated:' + id, Date.now()).run();
      } catch {}
    }
    const link = new URL('/academy/meet', request.url);
    link.hash = 'room=' + id;
    return reply({ room: data.room, link: link.href }, 201);
  }

  const match = path.match(/^\/api\/academy\/meet\/rooms\/([a-z0-9]+)(\/ws|\/attendance)?$/);
  if (!match || !ROOM_ID.test(match[1])) return reply({ error: 'not_found' }, 404);
  const stub = env.MEET_ROOMS.get(env.MEET_ROOMS.idFromName(match[1]));
  const forward = new Headers({ 'x-meet-user': member.id, 'x-meet-role': member.role });

  if (match[2] === '/ws') {
    if (request.headers.get('Upgrade') !== 'websocket') return reply({ error: 'websocket_required' }, 426);
    // Browsers always send Origin on WebSocket handshakes; reject cross-site handshakes.
    if (request.headers.get('Origin') !== url.origin) return reply({ error: 'forbidden' }, 403);
    forward.set('Upgrade', 'websocket');
    return stub.fetch('https://meet-room/ws', { headers: forward });
  }
  if (request.method !== 'GET') return reply({ error: 'not_found' }, 404);
  const response = await stub.fetch('https://meet-room/' + (match[2] === '/attendance' ? 'attendance' : 'info'), { headers: forward });
  return reply(await response.json(), response.status);
}
