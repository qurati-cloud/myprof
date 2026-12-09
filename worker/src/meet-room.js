// MyProf Meet room: one Durable Object instance per room.
// Holds the room's waiting list, admitted participants, WebRTC signalling relay,
// chat, shared whiteboard and attendance. Uses the WebSocket Hibernation API so an
// idle room does not accrue duration charges. No media passes through this object.

const MAX_MESSAGE = 64 * 1024;
const MAX_CHAT = 500;
const MAX_CHAT_HISTORY = 200;
const MAX_STROKES = 4000;
const MAX_POINTS = 4000;
const MAX_ATTENDANCE = 2000;
const MAX_PARTICIPANTS = 8; // mesh topology: keep small until an SFU is approved
const ROOM_LIFETIME = 30 * 24 * 3600 * 1000;

const cleanText = (value, max) => String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
const isColor = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);

export class MeetRoom {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.storage = state.storage;
  }

  // ---------- HTTP entry (called only by the Worker, never directly by browsers) ----------
  async fetch(request) {
    const url = new URL(request.url);
    const now = Date.now();
    const meta = await this.storage.get('meta');

    if (url.pathname === '/init' && request.method === 'POST') {
      if (meta) return Response.json({ error: 'room_exists' }, { status: 409 });
      const body = await request.json();
      const room = {
        id: cleanText(body.id, 40),
        title: cleanText(body.title, 120) || 'MyProf',
        hostId: cleanText(body.hostId, 254),
        createdAt: now,
        expiresAt: now + ROOM_LIFETIME,
        startsAt: Number.isFinite(body.startsAt) ? body.startsAt : null,
        endedAt: null,
        boardOpen: false
      };
      await this.storage.put('meta', room);
      await this.storage.put('admitted', [room.hostId]);
      return Response.json({ room: publicRoom(room) }, { status: 201 });
    }

    if (!meta) return Response.json({ error: 'room_not_found' }, { status: 404 });

    if (url.pathname === '/info' && request.method === 'GET') {
      return Response.json({ room: publicRoom(meta), active: this.sessions().filter(s => s.status === 'admitted').length });
    }

    if (url.pathname === '/attendance' && request.method === 'GET') {
      if (request.headers.get('x-meet-user') !== meta.hostId) return Response.json({ error: 'forbidden' }, { status: 403 });
      return Response.json({ room: publicRoom(meta), attendance: (await this.storage.get('attendance')) || [] });
    }

    if (url.pathname === '/ws') {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
      if (meta.endedAt) return Response.json({ error: 'room_ended' }, { status: 410 });
      if (meta.expiresAt < now) return Response.json({ error: 'room_expired' }, { status: 410 });
      const userId = request.headers.get('x-meet-user');
      if (!userId) return Response.json({ error: 'unauthenticated' }, { status: 401 });
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.state.acceptWebSocket(server);
      server.serializeAttachment({
        sid: crypto.randomUUID().slice(0, 12),
        userId,
        role: request.headers.get('x-meet-role') || 'student',
        host: userId === meta.hostId,
        name: '',
        status: 'new',
        joinedAt: null,
        hand: false
      });
      return new Response(null, { status: 101, webSocket: client });
    }
    return Response.json({ error: 'not_found' }, { status: 404 });
  }

  // ---------- Helpers ----------
  sockets() { return this.state.getWebSockets(); }
  sessions() { return this.sockets().map(ws => attachment(ws)).filter(Boolean); }
  find(sid) { return this.sockets().find(ws => attachment(ws)?.sid === sid); }
  send(ws, message) { try { ws.send(JSON.stringify(message)); } catch {} }
  broadcastAdmitted(message, exceptSid) {
    for (const ws of this.sockets()) {
      const a = attachment(ws);
      if (a?.status === 'admitted' && a.sid !== exceptSid) this.send(ws, message);
    }
  }
  toHosts(message) {
    for (const ws of this.sockets()) {
      const a = attachment(ws);
      if (a?.host && a.status === 'admitted') this.send(ws, message);
    }
  }
  roster() {
    return this.sessions().filter(s => s.status === 'admitted')
      .map(s => ({ sid: s.sid, name: s.name, host: s.host, hand: s.hand, muted: !!s.muted, camera: !!s.camera }));
  }
  waiting() {
    return this.sessions().filter(s => s.status === 'waiting')
      .map(s => ({ sid: s.sid, name: s.name, userId: s.userId, role: s.role }));
  }
  async pushRoster() {
    this.broadcastAdmitted({ type: 'roster', participants: this.roster() });
    this.toHosts({ type: 'waiting-list', waiting: this.waiting() });
  }

  async logAttendance(a, event) {
    const list = (await this.storage.get('attendance')) || [];
    const now = Date.now();
    if (event === 'join') {
      list.push({ sid: a.sid, userId: a.userId, name: a.name, role: a.host ? 'host' : a.role, joinedAt: now, leftAt: null });
    } else {
      const entry = [...list].reverse().find(e => e.sid === a.sid && !e.leftAt);
      if (entry) entry.leftAt = now;
    }
    await this.storage.put('attendance', list.slice(-MAX_ATTENDANCE));
  }

  async admit(ws, a) {
    const meta = await this.storage.get('meta');
    const admittedCount = this.sessions().filter(s => s.status === 'admitted').length;
    if (admittedCount >= MAX_PARTICIPANTS) {
      this.send(ws, { type: 'error', error: 'room_full' });
      return false;
    }
    a.status = 'admitted';
    a.joinedAt = Date.now();
    ws.serializeAttachment(a);
    const admitted = new Set((await this.storage.get('admitted')) || []);
    admitted.add(a.userId);
    await this.storage.put('admitted', [...admitted]);
    const peers = this.roster().filter(p => p.sid !== a.sid);
    this.send(ws, {
      type: 'admitted', sid: a.sid, host: a.host, room: publicRoom(meta), peers,
      chat: (await this.storage.get('chat')) || [], strokes: await this.strokes()
    });
    this.broadcastAdmitted({ type: 'peer-joined', peer: { sid: a.sid, name: a.name, host: a.host } }, a.sid);
    await this.logAttendance(a, 'join');
    await this.pushRoster();
    return true;
  }

  async strokes() {
    const map = await this.storage.list({ prefix: 'stroke:' });
    return [...map.values()];
  }

  // ---------- WebSocket events ----------
  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > MAX_MESSAGE) return this.send(ws, { type: 'error', error: 'message_too_large' });
    let msg;
    try { msg = JSON.parse(raw); } catch { return this.send(ws, { type: 'error', error: 'bad_json' }); }
    const a = attachment(ws);
    if (!a || !msg || typeof msg.type !== 'string') return;
    const meta = await this.storage.get('meta');
    if (!meta || meta.endedAt) { this.send(ws, { type: 'ended' }); return ws.close(4410, 'ended'); }

    if (msg.type === 'ping') return this.send(ws, { type: 'pong' });

    if (msg.type === 'join') {
      if (a.status !== 'new') return;
      a.name = cleanText(msg.name, 40) || (a.host ? 'المعلم' : 'مشارك');
      // One live connection per account: a reconnect replaces the stale socket.
      for (const other of this.sockets()) {
        const o = attachment(other);
        if (other !== ws && o?.userId === a.userId) {
          if (o.status === 'admitted') await this.leave(other, o, 'replaced');
          try { other.close(4000, 'replaced'); } catch {}
        }
      }
      const admitted = new Set((await this.storage.get('admitted')) || []);
      if (a.host || admitted.has(a.userId)) return this.admit(ws, a);
      a.status = 'waiting';
      ws.serializeAttachment(a);
      this.send(ws, { type: 'waiting', room: publicRoom(meta) });
      this.toHosts({ type: 'waiting-list', waiting: this.waiting() });
      return;
    }

    // Waiting participants may only ping or leave.
    if (a.status !== 'admitted') return this.send(ws, { type: 'error', error: 'not_admitted' });

    switch (msg.type) {
      case 'signal': {
        const target = this.find(String(msg.to || ''));
        const t = target && attachment(target);
        if (!t || t.status !== 'admitted' || !msg.data || typeof msg.data !== 'object') return;
        return this.send(target, { type: 'signal', from: a.sid, data: msg.data });
      }
      case 'chat': {
        const text = cleanText(msg.text, MAX_CHAT);
        if (!text) return;
        const entry = { id: crypto.randomUUID().slice(0, 8), sid: a.sid, name: a.name, host: a.host, text, at: Date.now() };
        const chat = (await this.storage.get('chat')) || [];
        chat.push(entry);
        await this.storage.put('chat', chat.slice(-MAX_CHAT_HISTORY));
        return this.broadcastAdmitted({ type: 'chat', entry });
      }
      case 'hand': {
        a.hand = !!msg.raised;
        ws.serializeAttachment(a);
        return this.pushRoster();
      }
      case 'media-state': {
        a.muted = !!msg.muted;
        a.camera = !!msg.camera;
        ws.serializeAttachment(a);
        return this.pushRoster();
      }
      case 'stroke': {
        if (!a.host && !meta.boardOpen) return this.send(ws, { type: 'error', error: 'board_locked' });
        const s = msg.stroke;
        if (!s || typeof s.id !== 'string' || !/^[\w-]{4,40}$/.test(s.id) || !Array.isArray(s.points)) return;
        const points = s.points.slice(0, MAX_POINTS).filter(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))
          .map(([x, y]) => [Math.round(Math.min(Math.max(x, 0), 1) * 10000) / 10000, Math.round(Math.min(Math.max(y, 0), 1) * 10000) / 10000]);
        if (!points.length) return;
        const count = (await this.storage.get('strokeCount')) || 0;
        if (count >= MAX_STROKES) return this.send(ws, { type: 'error', error: 'board_full' });
        const stroke = {
          id: s.id, by: a.sid, color: isColor(s.color) ? s.color : '#205640',
          width: Math.min(Math.max(Number(s.width) || 4, 1), 60), eraser: !!s.eraser, points, seq: count + 1
        };
        await this.storage.put('stroke:' + String(stroke.seq).padStart(6, '0'), stroke);
        await this.storage.put('strokeCount', count + 1);
        return this.broadcastAdmitted({ type: 'stroke', stroke }, a.sid);
      }
      case 'stroke-live': {
        // Ephemeral in-progress points so others see drawing as it happens; not stored.
        if (!a.host && !meta.boardOpen) return;
        if (!Array.isArray(msg.points) || msg.points.length > 200) return;
        return this.broadcastAdmitted({ type: 'stroke-live', by: a.sid, id: String(msg.id || '').slice(0, 40),
          color: isColor(msg.color) ? msg.color : '#205640', width: Math.min(Math.max(Number(msg.width) || 4, 1), 60),
          eraser: !!msg.eraser, points: msg.points.filter(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) }, a.sid);
      }
      case 'undo': {
        const all = await this.storage.list({ prefix: 'stroke:' });
        const mine = [...all.entries()].reverse().find(([, s]) => s.by === a.sid);
        if (!mine) return;
        await this.storage.delete(mine[0]);
        return this.broadcastAdmitted({ type: 'stroke-removed', id: mine[1].id });
      }
      case 'clear': {
        if (!a.host) return;
        const all = await this.storage.list({ prefix: 'stroke:' });
        if (all.size) await this.storage.delete([...all.keys()]);
        await this.storage.put('strokeCount', 0);
        return this.broadcastAdmitted({ type: 'board-cleared' });
      }
    }

    // ---------- Host-only controls ----------
    if (!a.host) return this.send(ws, { type: 'error', error: 'host_only' });
    const target = msg.sid ? this.find(String(msg.sid)) : null;
    const t = target && attachment(target);
    switch (msg.type) {
      case 'admit':
        if (t?.status === 'waiting') await this.admit(target, t);
        return;
      case 'reject':
        if (t?.status === 'waiting') {
          this.send(target, { type: 'rejected' });
          try { target.close(4403, 'rejected'); } catch {}
          t.status = 'left'; target.serializeAttachment(t);
          this.toHosts({ type: 'waiting-list', waiting: this.waiting() });
        }
        return;
      case 'remove':
        if (t && !t.host) {
          const admitted = new Set((await this.storage.get('admitted')) || []);
          admitted.delete(t.userId);
          await this.storage.put('admitted', [...admitted]);
          this.send(target, { type: 'removed' });
          await this.leave(target, t, 'removed');
          try { target.close(4403, 'removed'); } catch {}
        }
        return;
      case 'mute':
        if (t?.status === 'admitted') this.send(target, { type: 'mute-request', kind: msg.kind === 'camera' ? 'camera' : 'microphone' });
        return;
      case 'lower-hand':
        if (t) { t.hand = false; target.serializeAttachment(t); await this.pushRoster(); }
        return;
      case 'board-open':
        meta.boardOpen = !!msg.open;
        await this.storage.put('meta', meta);
        return this.broadcastAdmitted({ type: 'board-open', open: meta.boardOpen });
      case 'end':
        meta.endedAt = Date.now();
        await this.storage.put('meta', meta);
        for (const other of this.sockets()) {
          const o = attachment(other);
          this.send(other, { type: 'ended' });
          if (o?.status === 'admitted') await this.logAttendance(o, 'leave');
          if (o) { o.status = 'left'; other.serializeAttachment(o); }
          try { other.close(4410, 'ended'); } catch {}
        }
        return;
    }
  }

  async leave(ws, a, reason) {
    if (a.status === 'admitted') {
      a.status = 'left';
      ws.serializeAttachment(a);
      await this.logAttendance(a, 'leave');
      this.broadcastAdmitted({ type: 'peer-left', sid: a.sid, reason });
      await this.pushRoster();
    } else if (a.status === 'waiting') {
      a.status = 'left';
      ws.serializeAttachment(a);
      this.toHosts({ type: 'waiting-list', waiting: this.waiting() });
    }
  }

  async webSocketClose(ws) {
    const a = attachment(ws);
    if (a) await this.leave(ws, a, 'closed');
  }

  async webSocketError(ws) {
    const a = attachment(ws);
    if (a) await this.leave(ws, a, 'error');
  }
}

function attachment(ws) {
  try { return ws.deserializeAttachment(); } catch { return null; }
}

function publicRoom(meta) {
  return { id: meta.id, title: meta.title, createdAt: meta.createdAt, startsAt: meta.startsAt, expiresAt: meta.expiresAt, endedAt: meta.endedAt, boardOpen: !!meta.boardOpen };
}
