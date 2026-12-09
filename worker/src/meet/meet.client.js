// MyProf Meet client: authenticated rooms, waiting room, WebRTC mesh with
// "perfect negotiation", chat, raised hands, shared whiteboard and attendance.
const $ = id => document.getElementById(id);
const views = ['viewLoading', 'viewSignedOut', 'viewLobby', 'viewPrejoin', 'viewWaiting', 'viewEnded', 'viewRoom'];
const ROOMS_KEY = 'myprof-meet-rooms';
const NAME_KEY = 'myprof-meet-name';

const state = {
  me: null, canHost: false, roomId: null, room: null, ws: null, sid: null, host: false,
  ice: null, local: null, screen: null, micOn: true, camOn: true, peers: new Map(), roster: [],
  wantOpen: false, reconnectDelay: 1000, pingTimer: null, chatUnread: 0, boardOpen: false,
  strokes: [], live: new Map(), tool: 'pen', boardVisible: false, ended: false
};

function show(id) { for (const v of views) $(v).hidden = v !== id; }
function toast(text, ms = 3500) {
  const t = $('toast'); t.textContent = text; t.hidden = false;
  clearTimeout(toast.timer); toast.timer = setTimeout(() => { t.hidden = true; }, ms);
}
function setStatus(text) { $('netStatus').textContent = text; }
async function api(path, options = {}) {
  const response = await fetch('/api/academy/meet/' + path, {
    credentials: 'same-origin',
    headers: options.body ? { 'content-type': 'application/json' } : {},
    ...options
  });
  let data = {};
  try { data = await response.json(); } catch {}
  return { ok: response.ok, status: response.status, data };
}
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null && v !== false) node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children) if (c !== null && c !== undefined) node.append(c);
  return node;
}
function roomFromInput(value) {
  const text = String(value || '').trim();
  const m = text.match(/room=([a-z0-9]{12})/) || text.match(/^([a-z0-9]{12})$/);
  return m ? m[1] : null;
}
function savedRooms() { try { return JSON.parse(localStorage.getItem(ROOMS_KEY)) || []; } catch { return []; } }
function saveRoom(room, link) {
  const list = savedRooms().filter(r => r.id !== room.id);
  list.unshift({ id: room.id, title: room.title, link, createdAt: room.createdAt, startsAt: room.startsAt });
  localStorage.setItem(ROOMS_KEY, JSON.stringify(list.slice(0, 30)));
}
function roomLink(id) { return location.origin + '/academy/meet#room=' + id; }

// ---------------- Boot ----------------
async function boot() {
  show('viewLoading');
  const me = await api('me');
  if (me.status === 401) { show('viewSignedOut'); return; }
  if (!me.ok) { show('viewEnded'); $('endedTitle').textContent = 'الخدمة غير متاحة الآن'; $('endedText').textContent = 'حاول مرة أخرى بعد قليل.'; return; }
  state.me = me.data.member; state.canHost = me.data.canHost;
  route();
}
window.addEventListener('hashchange', () => { if (!state.ws) route(); });

function route() {
  const id = roomFromInput(location.hash);
  if (id) return openRoom(id);
  renderLobby();
}

function renderLobby() {
  show('viewLobby');
  $('roomTitle').textContent = '';
  $('hostPanel').hidden = !state.canHost;
  $('roleNote').textContent = state.canHost ? '' : 'إنشاء الحصص متاح للمعلمين والإدارة. اطلب رابط الحصة من معلمك.';
  const list = $('myRooms'); list.replaceChildren();
  const rooms = savedRooms();
  if (!rooms.length) list.append(el('li', {}, el('span', { class: 'muted' }, 'لم تُنشئ حصصًا من هذا الجهاز بعد.')));
  for (const r of rooms) {
    const when = r.startsAt ? new Date(r.startsAt).toLocaleString('ar') : new Date(r.createdAt).toLocaleDateString('ar');
    list.append(el('li', {}, el('span', { class: 'name' }, r.title + ' — ' + when),
      el('button', { class: 'btn small', onclick: () => copy(r.link || roomLink(r.id)) }, 'نسخ الرابط'),
      el('a', { class: 'btn small primary', href: '#room=' + r.id }, 'فتح')));
  }
}

$('createForm').addEventListener('submit', async e => {
  e.preventDefault();
  const startsAt = $('newStart').value ? new Date($('newStart').value).toISOString() : null;
  const res = await api('rooms', { method: 'POST', body: JSON.stringify({ title: $('newTitle').value, startsAt }) });
  if (!res.ok) return toast(res.data.error === 'host_role_required' ? 'إنشاء الحصص متاح للمعلمين والإدارة فقط.' : 'تعذّر إنشاء الحصة.');
  saveRoom(res.data.room, res.data.link);
  $('createdBox').hidden = false;
  $('createdLink').value = res.data.link;
  $('openCreated').href = '#room=' + res.data.room.id;
  renderLobby(); $('createdBox').hidden = false;
});
$('copyLink').onclick = () => copy($('createdLink').value);
$('joinForm').addEventListener('submit', e => {
  e.preventDefault();
  const id = roomFromInput($('joinCode').value);
  if (!id) return toast('الرابط أو الرمز غير صحيح.');
  location.hash = 'room=' + id;
});
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('تم نسخ الرابط.'); }
  catch { prompt('انسخ الرابط:', text); }
}

// ---------------- Pre-join ----------------
async function openRoom(id) {
  state.roomId = id;
  const info = await api('rooms/' + id);
  if (info.status === 404) return ended('الحصة غير موجودة', 'تحقق من الرابط.');
  if (!info.ok) return ended('تعذّر فتح الحصة', 'حاول مرة أخرى.');
  state.room = info.data.room;
  if (state.room.endedAt) return ended('انتهت الحصة', 'أنهى المعلم هذه الحصة.');
  if (state.room.expiresAt < Date.now()) return ended('انتهت صلاحية الرابط', 'اطلب رابطًا جديدًا من المعلم.');
  $('roomTitle').textContent = state.room.title;
  $('prejoinTitle').textContent = state.room.title;
  $('displayName').value = localStorage.getItem(NAME_KEY) || '';
  show('viewPrejoin');
  await startPreview();
}

async function startPreview() {
  stopTracks(state.local);
  state.local = null;
  const wantMic = $('preMic').checked, wantCam = $('preCam').checked;
  if (!wantMic && !wantCam) { $('previewVideo').srcObject = null; $('deviceStatus').textContent = 'ستدخل دون صوت أو صورة؛ يمكنك تشغيلهما لاحقًا.'; return; }
  try {
    state.local = await navigator.mediaDevices.getUserMedia({
      audio: wantMic ? { echoCancellation: true, noiseSuppression: true, autoGainControl: true } : false,
      video: wantCam ? { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' } : false
    });
    $('previewVideo').srcObject = state.local;
    $('deviceStatus').textContent = 'الأجهزة جاهزة.';
    meterFor(state.local, $('preLevel'));
  } catch (err) {
    $('deviceStatus').textContent = 'لم يُسمح بالوصول إلى الكاميرا أو الميكروفون (' + (err.name || 'خطأ') + '). يمكنك الدخول والمشاركة بالدردشة والسبورة.';
  }
}
$('preMic').onchange = startPreview;
$('preCam').onchange = startPreview;

let meterCtx = null;
function meterFor(stream, meter) {
  const track = stream && stream.getAudioTracks()[0];
  if (!track) return;
  try {
    meterCtx = meterCtx || new AudioContext();
    const src = meterCtx.createMediaStreamSource(new MediaStream([track]));
    const an = meterCtx.createAnalyser(); an.fftSize = 512; src.connect(an);
    const data = new Uint8Array(an.fftSize);
    const tick = () => {
      if (track.readyState !== 'live' || $('viewPrejoin').hidden) return;
      an.getByteTimeDomainData(data);
      let peak = 0; for (const v of data) peak = Math.max(peak, Math.abs(v - 128) / 128);
      meter.value = peak; requestAnimationFrame(tick);
    };
    tick();
  } catch {}
}

$('enterRoom').onclick = async () => {
  const name = $('displayName').value.trim();
  if (!name) { $('displayName').focus(); return toast('اكتب اسمك الظاهر.'); }
  localStorage.setItem(NAME_KEY, name);
  state.micOn = !!(state.local && state.local.getAudioTracks().length);
  state.camOn = !!(state.local && state.local.getVideoTracks().length);
  const ice = await api('ice');
  state.ice = ice.ok ? ice.data.iceServers : [{ urls: 'stun:stun.cloudflare.com:3478' }];
  state.wantOpen = true;
  connect();
};

// ---------------- Signalling socket ----------------
function connect() {
  const scheme = location.protocol === 'https:' ? 'wss://' : 'ws://';
  const ws = new WebSocket(scheme + location.host + '/api/academy/meet/rooms/' + state.roomId + '/ws');
  state.ws = ws;
  setStatus('Loading…');
  ws.onopen = () => {
    state.reconnectDelay = 1000;
    setStatus('متصل');
    ws.send(JSON.stringify({ type: 'join', name: localStorage.getItem(NAME_KEY) || '' }));
    clearInterval(state.pingTimer);
    state.pingTimer = setInterval(() => send({ type: 'ping' }), 25000);
  };
  ws.onmessage = e => { try { onMessage(JSON.parse(e.data)); } catch (err) { console.error(err); } };
  ws.onclose = e => {
    clearInterval(state.pingTimer);
    if (state.ws !== ws) return;
    state.ws = null;
    if (state.ended || !state.wantOpen || [4403, 4410, 4000].includes(e.code)) return;
    setStatus('انقطع الاتصال — إعادة المحاولة…');
    for (const sid of [...state.peers.keys()]) closePeer(sid);
    setTimeout(() => { if (state.wantOpen && !state.ws) connect(); }, state.reconnectDelay);
    state.reconnectDelay = Math.min(state.reconnectDelay * 2, 15000);
  };
}
function send(msg) { if (state.ws && state.ws.readyState === 1) state.ws.send(JSON.stringify(msg)); }

function onMessage(msg) {
  switch (msg.type) {
    case 'waiting': show('viewWaiting'); stopMeters(); break;
    case 'admitted': enterRoom(msg); break;
    case 'rejected': ended('لم تتم الموافقة', 'لم يقبل المعلم طلب الدخول.'); break;
    case 'removed': ended('تمت إزالتك من الحصة', 'أخرجك المعلم من الحصة.'); break;
    case 'ended': ended('انتهت الحصة', 'أنهى المعلم الحصة. شكرًا لحضورك.'); break;
    case 'peer-joined': toast(msg.peer.name + ' انضم إلى الحصة'); break; // the newcomer initiates the connection
    case 'peer-left': closePeer(msg.sid); break;
    case 'roster': state.roster = msg.participants; renderPeople(); break;
    case 'waiting-list': renderWaiting(msg.waiting || []); break;
    case 'signal': onSignal(msg.from, msg.data); break;
    case 'chat': addChat(msg.entry, true); break;
    case 'mute-request':
      if (msg.kind === 'camera') { if (state.camOn) toggleCam(); toast('طلب المعلم إيقاف الكاميرا.'); }
      else { if (state.micOn) toggleMic(); toast('طلب المعلم كتم الميكروفون.'); }
      break;
    case 'stroke': state.strokes.push(msg.stroke); state.live.delete(msg.stroke.id); drawBoard(); break;
    case 'stroke-live': state.live.set(msg.id, msg); drawBoard(); break;
    case 'stroke-removed': state.strokes = state.strokes.filter(s => s.id !== msg.id); drawBoard(); break;
    case 'board-cleared': state.strokes = []; state.live.clear(); drawBoard(); break;
    case 'board-open': state.boardOpen = msg.open; updateBoardLock(); if (!state.host) toast(msg.open ? 'يمكنك الكتابة على السبورة الآن.' : 'أغلق المعلم الكتابة على السبورة.'); break;
    case 'error':
      if (msg.error === 'room_full') toast('الحصة ممتلئة.');
      else if (msg.error === 'board_locked') toast('الكتابة على السبورة للمعلم حاليًا.');
      break;
  }
}

function ended(title, text) {
  state.ended = true; state.wantOpen = false;
  if (state.ws) { try { state.ws.close(); } catch {} state.ws = null; }
  for (const sid of [...state.peers.keys()]) closePeer(sid);
  stopTracks(state.local); stopTracks(state.screen); state.local = state.screen = null;
  $('endedTitle').textContent = title; $('endedText').textContent = text;
  show('viewEnded'); setStatus('');
}
function stopMeters() {}
function stopTracks(stream) { if (stream) for (const t of stream.getTracks()) t.stop(); }

// ---------------- Room ----------------
function enterRoom(msg) {
  state.sid = msg.sid; state.host = msg.host; state.room = msg.room; state.boardOpen = msg.room.boardOpen;
  state.strokes = msg.strokes || [];
  for (const n of document.querySelectorAll('.host-only')) n.hidden = !state.host;
  show('viewRoom');
  $('chatLog').replaceChildren(); for (const c of msg.chat || []) addChat(c, false);
  renderLocalTile(); updateControls(); updateBoardLock(); drawBoard();
  $('boardOpen').checked = state.boardOpen;
  send({ type: 'media-state', muted: !state.micOn, camera: state.camOn });
  // The newcomer offers to everyone already in the room.
  for (const p of msg.peers) ensurePeer(p.sid, true, p.name);
}

function renderLocalTile() {
  let tile = document.querySelector('[data-tile="self"]');
  if (!tile) {
    tile = el('div', { class: 'tile self', 'data-tile': 'self' }, el('video', { autoplay: true, muted: true, playsinline: true }), el('span', { class: 'label' }, 'أنا'));
    $('videos').prepend(tile);
  }
  const v = tile.querySelector('video');
  v.srcObject = state.screen || state.local;
  tile.classList.toggle('screen', !!state.screen);
  tile.classList.toggle('self', !state.screen);
  v.muted = true;
}

function remoteTile(sid, name) {
  let tile = document.querySelector('[data-tile="' + sid + '"]');
  if (!tile) {
    tile = el('div', { class: 'tile', 'data-tile': sid }, el('video', { autoplay: true, playsinline: true }),
      el('span', { class: 'label' }, name || ''), el('span', { class: 'flags' }), el('span', { class: 'state', hidden: true }));
    $('videos').append(tile);
  }
  return tile;
}

// ---------------- WebRTC (perfect negotiation per peer) ----------------
function ensurePeer(sid, initiator, name) {
  if (state.peers.has(sid)) return state.peers.get(sid);
  const pc = new RTCPeerConnection({ iceServers: state.ice });
  const peer = { sid, pc, polite: state.sid > sid, makingOffer: false, ignoreOffer: false, stream: new MediaStream(), restartTimer: null };
  state.peers.set(sid, peer);
  const tile = remoteTile(sid, name || nameOf(sid));
  tile.querySelector('video').srcObject = peer.stream;

  pc.ontrack = ({ track }) => {
    peer.stream.addTrack(track);
    track.onended = () => peer.stream.removeTrack(track);
    const v = tile.querySelector('video');
    v.srcObject = peer.stream;
    v.play().catch(() => {});
  };
  pc.onicecandidate = ({ candidate }) => send({ type: 'signal', to: sid, data: { candidate } });
  pc.onnegotiationneeded = async () => {
    try {
      peer.makingOffer = true;
      await pc.setLocalDescription();
      send({ type: 'signal', to: sid, data: { description: pc.localDescription } });
    } catch (err) { console.error(err); } finally { peer.makingOffer = false; }
  };
  pc.onconnectionstatechange = () => {
    const s = tile.querySelector('.state');
    const st = pc.connectionState;
    s.hidden = st === 'connected';
    s.textContent = st === 'failed' ? 'تعذّر الاتصال' : st === 'disconnected' ? 'ضعف الاتصال…' : 'Loading…';
    clearTimeout(peer.restartTimer);
    if (st === 'failed') pc.restartIce();
    if (st === 'disconnected') peer.restartTimer = setTimeout(() => { if (pc.connectionState === 'disconnected') pc.restartIce(); }, 4000);
  };
  if (initiator) {
    attachLocal(peer);
    for (const kind of ['audio', 'video']) {
      if (!pc.getTransceivers().some(t => t.receiver.track.kind === kind)) pc.addTransceiver(kind, { direction: 'recvonly' });
    }
  }
  return peer;
}

function currentVideoTrack() {
  if (state.screen) return state.screen.getVideoTracks()[0] || null;
  return state.local ? state.local.getVideoTracks()[0] || null : null;
}
function currentAudioTrack() { return state.local ? state.local.getAudioTracks()[0] || null : null; }

function attachLocal(peer) {
  const stream = new MediaStream();
  for (const track of [currentAudioTrack(), currentVideoTrack()]) {
    if (!track) continue;
    if (peer.pc.getSenders().some(s => s.track && s.track.kind === track.kind)) continue;
    peer.pc.addTrack(track, stream);
  }
}

async function onSignal(from, data) {
  const peer = ensurePeer(from, false);
  const pc = peer.pc;
  try {
    if (data.description) {
      const description = data.description;
      const collision = description.type === 'offer' && (peer.makingOffer || pc.signalingState !== 'stable');
      peer.ignoreOffer = !peer.polite && collision;
      if (peer.ignoreOffer) return;
      await pc.setRemoteDescription(description);
      if (description.type === 'offer') {
        attachLocal(peer);
        await pc.setLocalDescription();
        send({ type: 'signal', to: from, data: { description: pc.localDescription } });
      }
    } else if (data.candidate !== undefined) {
      try { await pc.addIceCandidate(data.candidate); }
      catch (err) { if (!peer.ignoreOffer) throw err; }
    }
  } catch (err) { console.error('signal', err); }
}

function closePeer(sid) {
  const peer = state.peers.get(sid);
  if (peer) { clearTimeout(peer.restartTimer); try { peer.pc.close(); } catch {} state.peers.delete(sid); }
  const tile = document.querySelector('[data-tile="' + sid + '"]');
  if (tile) tile.remove();
}

async function replaceVideo(track) {
  for (const peer of state.peers.values()) {
    const sender = peer.pc.getSenders().find(s => (s.track && s.track.kind === 'video') || (!s.track && s.__kind === 'video'));
    if (sender) { await sender.replaceTrack(track); if (!track) sender.__kind = 'video'; }
    else if (track) peer.pc.addTrack(track, new MediaStream());
  }
}
async function replaceAudio(track) {
  for (const peer of state.peers.values()) {
    const sender = peer.pc.getSenders().find(s => (s.track && s.track.kind === 'audio') || (!s.track && s.__kind === 'audio'));
    if (sender) { await sender.replaceTrack(track); if (!track) sender.__kind = 'audio'; }
    else if (track) peer.pc.addTrack(track, new MediaStream());
  }
}

// ---------------- Controls ----------------
async function toggleMic() {
  let track = currentAudioTrack();
  if (!track) {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      track = s.getAudioTracks()[0];
      state.local = state.local || new MediaStream();
      state.local.addTrack(track);
      await replaceAudio(track);
      state.micOn = true;
    } catch { return toast('لم يُسمح بالوصول إلى الميكروفون.'); }
  } else {
    state.micOn = !state.micOn;
    track.enabled = state.micOn;
  }
  updateControls(); send({ type: 'media-state', muted: !state.micOn, camera: state.camOn });
}
async function toggleCam() {
  let track = state.local && state.local.getVideoTracks()[0];
  if (state.camOn && track) {
    track.stop(); state.local.removeTrack(track); state.camOn = false;
    if (!state.screen) await replaceVideo(null);
  } else {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } } });
      track = s.getVideoTracks()[0];
      state.local = state.local || new MediaStream();
      state.local.addTrack(track); state.camOn = true;
      if (!state.screen) await replaceVideo(track);
    } catch { return toast('لم يُسمح بالوصول إلى الكاميرا.'); }
  }
  renderLocalTile(); updateControls(); send({ type: 'media-state', muted: !state.micOn, camera: state.camOn });
}
async function toggleScreen() {
  if (state.screen) return stopScreen();
  if (!navigator.mediaDevices.getDisplayMedia) return toast('مشاركة الشاشة غير مدعومة في هذا المتصفح.');
  try {
    state.screen = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 15 }, audio: false });
    const track = state.screen.getVideoTracks()[0];
    track.contentHint = 'detail';
    track.onended = stopScreen;
    await replaceVideo(track);
    renderLocalTile(); updateControls();
  } catch { state.screen = null; }
}
async function stopScreen() {
  if (!state.screen) return;
  stopTracks(state.screen); state.screen = null;
  await replaceVideo(currentVideoTrack());
  renderLocalTile(); updateControls();
}
function updateControls() {
  $('btnMic').className = 'ctl ' + (state.micOn ? 'on' : 'off');
  $('btnCam').className = 'ctl ' + (state.camOn ? 'on' : 'off');
  $('btnScreen').className = 'ctl' + (state.screen ? ' on' : '');
  $('btnBoard').className = 'ctl' + (state.boardVisible ? ' on' : '');
  const me = state.roster.find(p => p.sid === state.sid);
  $('btnHand').className = 'ctl' + (me && me.hand ? ' on' : '');
}
$('btnMic').onclick = toggleMic;
$('btnCam').onclick = toggleCam;
$('btnScreen').onclick = toggleScreen;
$('btnHand').onclick = () => { const me = state.roster.find(p => p.sid === state.sid); send({ type: 'hand', raised: !(me && me.hand) }); };
$('btnBoard').onclick = () => { state.boardVisible = !state.boardVisible; $('boardWrap').hidden = !state.boardVisible; $('viewRoom').classList.toggle('board-on', state.boardVisible); updateControls(); drawBoard(); };
$('btnLeave').onclick = () => { if (confirm('مغادرة الحصة؟')) { ended('غادرت الحصة', 'يمكنك العودة باستخدام الرابط نفسه.'); } };
$('btnEnd').onclick = () => { if (confirm('إنهاء الحصة لجميع المشاركين؟ لا يمكن إعادة فتح الرابط بعد ذلك.')) send({ type: 'end' }); };
$('btnCopy').onclick = () => copy(roomLink(state.roomId));
$('cancelWait').onclick = () => ended('ألغيت طلب الدخول', '');
$('btnAttendance').onclick = async () => {
  const res = await api('rooms/' + state.roomId + '/attendance');
  if (!res.ok) return toast('تعذّر تحميل سجل الحضور.');
  const esc = v => '"' + String(v == null ? '' : v).replace(/"/g, '""').replace(/^([=+@-])/, "'$1") + '"';
  const fmt = t => t ? new Date(t).toISOString() : '';
  const rows = [['name', 'account', 'role', 'joined_at', 'left_at', 'minutes']].concat(res.data.attendance.map(a =>
    [a.name, a.userId, a.role, fmt(a.joinedAt), fmt(a.leftAt), a.leftAt ? Math.round((a.leftAt - a.joinedAt) / 60000) : '']));
  const csv = '﻿' + rows.map(r => r.map(esc).join(',')).join('\r\n');
  const a = el('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })), download: 'attendance-' + state.roomId + '.csv' });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};

// ---------------- People, waiting list, chat ----------------
function nameOf(sid) { const p = state.roster.find(x => x.sid === sid); return p ? p.name : ''; }
function renderPeople() {
  const list = $('people'); list.replaceChildren();
  $('peopleCount').textContent = '(' + state.roster.length + ')';
  for (const p of state.roster) {
    const row = el('li', {}, el('span', { class: 'name' }, (p.hand ? '✋ ' : '') + p.name + (p.host ? ' (المعلم)' : '') + (p.sid === state.sid ? ' — أنا' : '')),
      el('span', {}, (p.muted ? '🔇' : '🎙️') + (p.camera ? '📷' : '')));
    if (state.host && !p.host) {
      if (p.hand) row.append(el('button', { class: 'btn small', onclick: () => send({ type: 'lower-hand', sid: p.sid }) }, 'إنزال اليد'));
      if (!p.muted) row.append(el('button', { class: 'btn small', onclick: () => send({ type: 'mute', sid: p.sid, kind: 'microphone' }) }, 'كتم'));
      if (p.camera) row.append(el('button', { class: 'btn small', onclick: () => send({ type: 'mute', sid: p.sid, kind: 'camera' }) }, 'إيقاف الكاميرا'));
      row.append(el('button', { class: 'btn small', onclick: () => { if (confirm('إخراج ' + p.name + ' من الحصة؟')) send({ type: 'remove', sid: p.sid }); } }, 'إخراج'));
    }
    list.append(row);
    const tile = document.querySelector('[data-tile="' + p.sid + '"]');
    if (tile) {
      tile.querySelector('.label').textContent = p.name + (p.host ? ' (المعلم)' : '');
      tile.querySelector('.flags').textContent = (p.hand ? '✋' : '') + (p.muted ? '🔇' : '');
    }
  }
  updateControls();
}
function renderWaiting(waiting) {
  const list = $('waitingList'); list.replaceChildren();
  $('waitEmpty').hidden = waiting.length > 0;
  $('waitBadge').hidden = !waiting.length; $('waitBadge').textContent = waiting.length;
  for (const w of waiting) {
    list.append(el('li', {}, el('span', { class: 'name' }, w.name + ' — ' + w.userId + ' (' + w.role + ')'),
      el('button', { class: 'btn small primary', onclick: () => send({ type: 'admit', sid: w.sid }) }, 'قبول'),
      el('button', { class: 'btn small', onclick: () => send({ type: 'reject', sid: w.sid }) }, 'رفض')));
  }
  if (waiting.length && state.host) toast(waiting[waiting.length - 1].name + ' ينتظر الموافقة على الدخول.');
}
function addChat(entry, live) {
  const time = new Date(entry.at).toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' });
  $('chatLog').append(el('li', {}, el('b', {}, entry.name + (entry.host ? ' (المعلم)' : '') + ' · ' + time), el('p', { dir: 'auto' }, entry.text)));
  $('chatLog').scrollTop = $('chatLog').scrollHeight;
  if (live && document.querySelector('[data-body="chat"]').hidden) {
    state.chatUnread++; $('chatBadge').hidden = false; $('chatBadge').textContent = state.chatUnread;
  }
}
$('chatForm').addEventListener('submit', e => {
  e.preventDefault();
  const text = $('chatText').value.trim();
  if (!text) return;
  send({ type: 'chat', text }); $('chatText').value = '';
});
for (const tab of document.querySelectorAll('.tabs button')) {
  tab.onclick = () => {
    for (const t of document.querySelectorAll('.tabs button')) t.classList.toggle('active', t === tab);
    for (const b of document.querySelectorAll('.tab-body')) b.hidden = b.dataset.body !== tab.dataset.tab;
    if (tab.dataset.tab === 'chat') { state.chatUnread = 0; $('chatBadge').hidden = true; }
  };
}

// ---------------- Shared whiteboard ----------------
const board = $('board'), ctx = board.getContext('2d');
let drawing = null, liveTimer = null, liveSent = 0;
function canDraw() { return state.host || state.boardOpen; }
function updateBoardLock() {
  $('boardLock').textContent = canDraw() ? '' : 'الكتابة للمعلم حاليًا';
  board.style.cursor = canDraw() ? 'crosshair' : 'not-allowed';
}
function paintStroke(s) {
  if (!s.points.length) return;
  ctx.save();
  ctx.globalCompositeOperation = s.eraser ? 'destination-out' : 'source-over';
  ctx.strokeStyle = s.color; ctx.lineWidth = s.width * board.width / 1600;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  const [x0, y0] = s.points[0];
  ctx.moveTo(x0 * board.width, y0 * board.height);
  ctx.lineTo(x0 * board.width + 0.1, y0 * board.height);
  for (const [x, y] of s.points) ctx.lineTo(x * board.width, y * board.height);
  ctx.stroke(); ctx.restore();
}
function drawBoard() {
  ctx.clearRect(0, 0, board.width, board.height);
  for (const s of state.strokes) paintStroke(s);
  for (const s of state.live.values()) paintStroke(s);
  if (drawing) paintStroke(drawing);
}
function boardPoint(e) {
  const r = board.getBoundingClientRect();
  return [Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1), Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1)];
}
board.addEventListener('pointerdown', e => {
  if (!canDraw() || drawing) return;
  board.setPointerCapture(e.pointerId);
  drawing = { id: 's' + Math.random().toString(36).slice(2, 12), pointerId: e.pointerId, color: $('boardColor').value,
    width: Number($('boardWidth').value) * (state.tool === 'eraser' ? 4 : 1) * (e.pointerType === 'pen' && e.pressure ? 0.5 + e.pressure : 1),
    eraser: state.tool === 'eraser', points: [boardPoint(e)] };
  liveSent = 0; drawBoard();
});
board.addEventListener('pointermove', e => {
  if (!drawing || e.pointerId !== drawing.pointerId) return;
  const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const ev of events) drawing.points.push(boardPoint(ev));
  drawBoard();
  if (!liveTimer) liveTimer = setTimeout(() => {
    liveTimer = null;
    if (!drawing) return;
    send({ type: 'stroke-live', id: drawing.id, color: drawing.color, width: drawing.width, eraser: drawing.eraser, points: drawing.points.slice(Math.max(0, liveSent - 1), liveSent + 199) });
    liveSent = Math.min(drawing.points.length, liveSent + 199);
  }, 60);
});
function finishStroke(e) {
  if (!drawing || (e && e.pointerId !== drawing.pointerId)) return;
  const stroke = { id: drawing.id, color: drawing.color, width: drawing.width, eraser: drawing.eraser, points: drawing.points.slice(0, 4000) };
  state.strokes.push({ ...stroke, by: state.sid }); drawing = null; drawBoard();
  send({ type: 'stroke', stroke });
}
board.addEventListener('pointerup', finishStroke);
board.addEventListener('pointercancel', finishStroke);
for (const b of document.querySelectorAll('.tool')) {
  b.onclick = () => { state.tool = b.dataset.tool; for (const x of document.querySelectorAll('.tool')) x.classList.toggle('active', x === b); };
}
$('boardUndo').onclick = () => {
  const idx = state.strokes.map(s => s.by).lastIndexOf(state.sid);
  if (idx >= 0) { state.strokes.splice(idx, 1); drawBoard(); send({ type: 'undo' }); }
};
$('boardClear').onclick = () => { if (confirm('مسح السبورة لجميع المشاركين؟')) send({ type: 'clear' }); };
$('boardOpen').onchange = e => send({ type: 'board-open', open: e.target.checked });
$('boardSave').onclick = () => {
  const out = document.createElement('canvas'); out.width = board.width; out.height = board.height;
  const o = out.getContext('2d'); o.fillStyle = '#fff'; o.fillRect(0, 0, out.width, out.height); o.drawImage(board, 0, 0);
  const a = el('a', { href: out.toDataURL('image/png'), download: 'myprof-board.png' }); a.click();
};

window.addEventListener('beforeunload', () => { state.wantOpen = false; if (state.ws) state.ws.close(); });
boot();
