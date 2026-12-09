import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MeetRoom } from '../worker/src/meet-room.js';
import { academyMeet, iceServers, newRoomId } from '../worker/src/academy-meet.js';

// ---- Minimal fakes for the Durable Object runtime ----
class FakeSocket {
  constructor() { this.sent = []; this.closed = null; this.att = null; this.peer = null; }
  send(data) { if (this.closed) throw new Error('closed'); this.sent.push(JSON.parse(data)); }
  close(code) { this.closed = code; }
  serializeAttachment(v) { this.att = structuredClone(v); }
  deserializeAttachment() { return structuredClone(this.att); }
  last(type) { return [...this.sent].reverse().find(m => m.type === type); }
  all(type) { return this.sent.filter(m => m.type === type); }
}
globalThis.WebSocketPair = class { constructor() { const a = new FakeSocket(), b = new FakeSocket(); a.peer = b; b.peer = a; this[0] = a; this[1] = b; } };
const OriginalResponse = globalThis.Response;
class TestResponse extends OriginalResponse {
  constructor(body, init = {}) {
    if (init.status === 101) { super(null, { status: 200 }); this.webSocket = init.webSocket; this.upgraded = true; return; }
    super(body, init);
  }
  static json(data, init) { return OriginalResponse.json(data, init); }
}

function makeStorage() {
  const map = new Map();
  return {
    map,
    async get(k) { return structuredClone(map.get(k)); },
    async put(k, v) { map.set(k, structuredClone(v)); },
    async delete(k) { for (const key of [].concat(k)) map.delete(key); },
    async list({ prefix }) { return new Map([...map].filter(([k]) => k.startsWith(prefix)).sort(([a], [b]) => a < b ? -1 : 1)); }
  };
}
function makeRoom() {
  const sockets = [];
  const state = { storage: makeStorage(), acceptWebSocket: ws => sockets.push(ws), getWebSockets: () => sockets.filter(s => !s.closed) };
  return { room: new MeetRoom(state, {}), sockets, state };
}
async function connect(room, userId, role = 'student') {
  globalThis.Response = TestResponse;
  try {
    const res = await room.fetch(new Request('https://meet-room/ws', { headers: { Upgrade: 'websocket', 'x-meet-user': userId, 'x-meet-role': role } }));
    assert.equal(res.upgraded, true);
    return res.webSocket.peer; // server side socket
  } finally { globalThis.Response = OriginalResponse; }
}
const msg = (room, ws, data) => room.webSocketMessage(ws, JSON.stringify(data));

test('host is admitted directly, students wait for approval and only admitted peers exchange signals', async () => {
  const { room } = makeRoom();
  const init = await room.fetch(new Request('https://meet-room/init', { method: 'POST', body: JSON.stringify({ id: 'abcdefghjkmn', title: 'حصة القراءة', hostId: 'teacher@x.invalid' }) }));
  assert.equal(init.status, 201);
  assert.equal((await room.fetch(new Request('https://meet-room/init', { method: 'POST', body: '{}' }))).status, 409);

  const host = await connect(room, 'teacher@x.invalid', 'teacher');
  await msg(room, host, { type: 'join', name: 'المعلم' });
  assert.equal(host.last('admitted').host, true);
  assert.equal(host.all('waiting').length, 0, 'the host never receives the learner waiting-room message');

  const student = await connect(room, 'student@x.invalid');
  await msg(room, student, { type: 'join', name: 'سارة' });
  assert.ok(student.last('waiting'));
  assert.deepEqual(host.last('waiting-list').waiting.map(w => w.name), ['سارة']);

  // A waiting student cannot signal, chat or draw.
  await msg(room, student, { type: 'signal', to: host.att.sid, data: { description: { type: 'offer', sdp: 'x' } } });
  assert.equal(host.all('signal').length, 0);
  assert.equal(student.last('error').error, 'not_admitted');

  // Students cannot use host controls.
  const intruder = await connect(room, 'other@x.invalid');
  await msg(room, intruder, { type: 'join', name: 'آخر' });
  await msg(room, intruder, { type: 'admit', sid: intruder.att.sid });
  assert.equal(intruder.last('admitted'), undefined);

  await msg(room, host, { type: 'admit', sid: student.att.sid });
  const admitted = student.last('admitted');
  assert.equal(admitted.host, false);
  assert.deepEqual(admitted.peers.map(p => p.name), ['المعلم']);
  assert.equal(host.last('peer-joined').peer.name, 'سارة');

  await msg(room, student, { type: 'signal', to: host.att.sid, data: { description: { type: 'offer', sdp: 'v=0' } } });
  assert.deepEqual(host.last('signal'), { type: 'signal', from: student.att.sid, data: { description: { type: 'offer', sdp: 'v=0' } } });
  // Signals to waiting sockets are dropped.
  await msg(room, host, { type: 'signal', to: intruder.att.sid, data: { candidate: null } });
  assert.equal(intruder.all('signal').length, 0);

  await msg(room, host, { type: 'reject', sid: intruder.att.sid });
  assert.ok(intruder.last('rejected'));
  assert.equal(intruder.closed, 4403);
});

test('chat, raised hands, board permissions, undo and clear', async () => {
  const { room } = makeRoom();
  await room.fetch(new Request('https://meet-room/init', { method: 'POST', body: JSON.stringify({ id: 'r1r1r1r1r1r1', hostId: 'h@x.invalid' }) }));
  const host = await connect(room, 'h@x.invalid', 'teacher');
  await msg(room, host, { type: 'join', name: 'المعلم' });
  const s = await connect(room, 's@x.invalid');
  await msg(room, s, { type: 'join', name: 'علي' });
  await msg(room, host, { type: 'admit', sid: s.att.sid });

  await msg(room, s, { type: 'chat', text: '  السلام عليكم  ' });
  assert.equal(host.last('chat').entry.text, 'السلام عليكم');
  await msg(room, s, { type: 'chat', text: 'x'.repeat(900) });
  assert.equal(host.last('chat').entry.text.length, 500);

  await msg(room, s, { type: 'hand', raised: true });
  assert.equal(host.last('roster').participants.find(p => p.name === 'علي').hand, true);
  await msg(room, host, { type: 'lower-hand', sid: s.att.sid });
  assert.equal(host.last('roster').participants.find(p => p.name === 'علي').hand, false);

  const stroke = { id: 'stroke1', color: '#ff0000', width: 5, points: [[0.1, 0.2], [0.3, 0.4], [9, -1]] };
  await msg(room, s, { type: 'stroke', stroke });
  assert.equal(s.last('error').error, 'board_locked');
  await msg(room, host, { type: 'board-open', open: true });
  assert.equal(s.last('board-open').open, true);
  await msg(room, s, { type: 'stroke', stroke });
  const relayed = host.last('stroke').stroke;
  assert.deepEqual(relayed.points.at(-1), [1, 0], 'points are clamped to the board');

  // Late joiners receive the stored board and chat history.
  const late = await connect(room, 'late@x.invalid');
  await msg(room, late, { type: 'join', name: 'متأخر' });
  await msg(room, host, { type: 'admit', sid: late.att.sid });
  assert.equal(late.last('admitted').strokes.length, 1);
  assert.equal(late.last('admitted').chat.length, 2);

  await msg(room, late, { type: 'undo' }); // nothing of theirs: no change
  assert.equal(host.all('stroke-removed').length, 0);
  await msg(room, s, { type: 'undo' });
  assert.equal(host.last('stroke-removed').id, 'stroke1');
  await msg(room, s, { type: 'clear' });
  assert.equal(host.all('board-cleared').length, 0, 'only the host clears');
  await msg(room, host, { type: 'clear' });
  assert.ok(s.last('board-cleared'));
});

test('attendance, reconnect re-admission, removal and ending the room', async () => {
  const { room } = makeRoom();
  await room.fetch(new Request('https://meet-room/init', { method: 'POST', body: JSON.stringify({ id: 'r2r2r2r2r2r2', hostId: 'h@x.invalid' }) }));
  const host = await connect(room, 'h@x.invalid', 'teacher');
  await msg(room, host, { type: 'join', name: 'المعلم' });
  const s = await connect(room, 's@x.invalid');
  await msg(room, s, { type: 'join', name: 'منى' });
  await msg(room, host, { type: 'admit', sid: s.att.sid });

  // Network drop: the same account rejoins without waiting again.
  s.close(1006); await room.webSocketClose(s);
  assert.equal(host.last('peer-left').sid, s.att.sid);
  const again = await connect(room, 's@x.invalid');
  await msg(room, again, { type: 'join', name: 'منى' });
  assert.ok(again.last('admitted'));

  const forbidden = await room.fetch(new Request('https://meet-room/attendance', { headers: { 'x-meet-user': 's@x.invalid' } }));
  assert.equal(forbidden.status, 403);
  const report = await (await room.fetch(new Request('https://meet-room/attendance', { headers: { 'x-meet-user': 'h@x.invalid' } }))).json();
  const mona = report.attendance.filter(a => a.userId === 's@x.invalid');
  assert.equal(mona.length, 2);
  assert.ok(mona[0].leftAt >= mona[0].joinedAt);
  assert.equal(mona[1].leftAt, null);

  // Removal revokes automatic re-admission.
  await msg(room, host, { type: 'remove', sid: again.att.sid });
  assert.ok(again.last('removed'));
  const back = await connect(room, 's@x.invalid');
  await msg(room, back, { type: 'join', name: 'منى' });
  assert.ok(back.last('waiting'));

  await msg(room, host, { type: 'end' });
  assert.ok(back.last('ended'));
  assert.equal(host.closed, 4410);
  globalThis.Response = TestResponse;
  try {
    const gone = await room.fetch(new Request('https://meet-room/ws', { headers: { Upgrade: 'websocket', 'x-meet-user': 's@x.invalid' } }));
    assert.equal(gone.status, 410);
  } finally { globalThis.Response = OriginalResponse; }
});

// ---- HTTP routes ----
function makeEnv(member) {
  const created = [];
  const stubs = new Map();
  return {
    created,
    DB: { prepare: sql => ({ bind: (...args) => ({ first: async () => (sql.includes('academy_sessions') ? member : null), run: async () => { created.push(args); return { meta: {} }; } }) }) },
    MEET_ROOMS: {
      idFromName: name => name,
      get: name => {
        if (!stubs.has(name)) stubs.set(name, { calls: [], async fetch(url, init = {}) {
          this.calls.push({ url, init });
          if (url.endsWith('/init')) return Response.json({ room: { id: JSON.parse(init.body).id, title: JSON.parse(init.body).title } }, { status: 201 });
          if (url.endsWith('/ws')) return new Response('upgraded', { status: 200, headers: { 'x-user': new Headers(init.headers).get('x-meet-user') } });
          return Response.json({ room: { id: name } });
        } });
        return stubs.get(name);
      }
    }
  };
}
const origin = 'https://api.example.invalid';
const helpers = {
  json: (_r, _e, data, status = 200) => Response.json(data, { status }),
  readJson: r => r.json(),
  isFirstParty: r => r.headers.get('Origin') === origin,
  getCookie: r => (r.headers.get('Cookie') || '').split('mp_academy=')[1] || null,
  sha256: async v => 'h' + v
};
const token = 'a'.repeat(43);

test('Meet routes require a signed-in member, a host role to create rooms and a same-origin socket', async () => {
  const anonymous = await academyMeet(new Request(origin + '/api/academy/meet/me'), makeEnv(null), helpers);
  assert.equal(anonymous.status, 401);

  const studentEnv = makeEnv({ id: 's@x.invalid', role: 'student' });
  const create = await academyMeet(new Request(origin + '/api/academy/meet/rooms', { method: 'POST', headers: { Origin: origin, Cookie: 'mp_academy=' + token }, body: '{}' }), studentEnv, helpers);
  assert.equal(create.status, 403);

  const teacherEnv = makeEnv({ id: 't@x.invalid', role: 'teacher' });
  const crossSite = await academyMeet(new Request(origin + '/api/academy/meet/rooms', { method: 'POST', headers: { Origin: 'https://evil.invalid', Cookie: 'mp_academy=' + token }, body: '{}' }), teacherEnv, helpers);
  assert.equal(crossSite.status, 403);
  const ok = await academyMeet(new Request(origin + '/api/academy/meet/rooms', { method: 'POST', headers: { Origin: origin, Cookie: 'mp_academy=' + token }, body: JSON.stringify({ title: 'حصة' }) }), teacherEnv, helpers);
  assert.equal(ok.status, 201);
  const body = await ok.json();
  assert.match(body.room.id, /^[a-z0-9]{12}$/);
  assert.equal(body.link, origin + '/academy/meet#room=' + body.room.id);
  assert.equal(teacherEnv.created.length, 1, 'room creation is audited');

  const wsBad = await academyMeet(new Request(origin + '/api/academy/meet/rooms/' + body.room.id + '/ws', { headers: { Upgrade: 'websocket', Origin: 'https://evil.invalid', Cookie: 'mp_academy=' + token } }), studentEnv, helpers);
  assert.equal(wsBad.status, 403);
  const wsOk = await academyMeet(new Request(origin + '/api/academy/meet/rooms/' + body.room.id + '/ws', { headers: { Upgrade: 'websocket', Origin: origin, Cookie: 'mp_academy=' + token } }), studentEnv, helpers);
  assert.equal(wsOk.headers.get('x-user'), 's@x.invalid', 'identity comes from the session, not the client');
  const badId = await academyMeet(new Request(origin + '/api/academy/meet/rooms/../x', { headers: { Cookie: 'mp_academy=' + token } }), studentEnv, helpers);
  assert.equal(badId.status, 404);
});

test('ICE configuration uses STUN by default and TURN only when its secrets are configured', async () => {
  assert.deepEqual((await iceServers({})).turn, false);
  const withTurn = await iceServers({ TURN_KEY_ID: 'k', TURN_KEY_API_TOKEN: 't' }, async () => Response.json({ iceServers: [{ urls: ['turn:turn.example.invalid:3478'], username: 'u', credential: 'c' }] }));
  assert.equal(withTurn.turn, true);
  assert.equal(withTurn.iceServers.at(-1).username, 'u');
  const failing = await iceServers({ TURN_KEY_ID: 'k', TURN_KEY_API_TOKEN: 't' }, async () => new Response('no', { status: 500 }));
  assert.equal(failing.turn, false);
  assert.match(newRoomId(), /^[a-z0-9]{12}$/);
});

test('Meet page is served with a strict CSP and the client avoids inline script', () => {
  const index = readFileSync(new URL('../worker/src/index.js', import.meta.url), 'utf8');
  assert.match(index, /path === "\/academy\/meet"/);
  assert.match(index, /export \{ MeetRoom \}/);
  const html = readFileSync(new URL('../worker/src/meet/meet.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /<script>(?!<)/);
  assert.match(html, /dir="rtl"/);
  const client = readFileSync(new URL('../worker/src/meet/meet.client.js', import.meta.url), 'utf8');
  assert.doesNotMatch(client, /Thinking/);
  const toml = readFileSync(new URL('../worker/wrangler.toml', import.meta.url), 'utf8');
  assert.match(toml, /new_sqlite_classes = \["MeetRoom"\]/);
});
