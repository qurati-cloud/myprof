const prefix = 'academy/audio/';
const maximum = 4 * 1024 * 1024;
const voices = ['m', 'f'];

export function publishedRecordings(curriculum) {
  const recordings = new Map();
  for (const lesson of curriculum.lessons) {
    if (lesson.reviewStatus !== 'approved' || lesson.published !== true) continue;
    for (const block of lesson.blocks || []) {
      if (block.type !== 'audio' || !/^[a-z][0-9]{3,8}$/.test(block.audioId || '')) continue;
      for (const voice of voices) {
        const filename = block.audioId + '-' + voice + '.mp3';
        if (!recordings.has(filename)) recordings.set(filename, {
          filename, waveFilename:block.audioId + '-' + voice + '.wav', audioId:block.audioId,
          voice, text:block.content || block.text || '', lesson:lesson.title, track:lesson.track
        });
      }
    }
  }
  return recordings;
}

async function existingFiles(bucket, expected) {
  const available = new Set();
  const allowed = new Set([...expected.keys(),...[...expected.values()].map(entry=>entry.waveFilename)]);
  let cursor;
  do {
    const page = await bucket.list({prefix, cursor, limit:1000});
    for (const {key} of page.objects) {
      const filename = key.slice(prefix.length);
      if (allowed.has(filename)) available.add(filename);
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return available;
}

async function readAudio(body, filename) {
  if (!body) return null;
  const reader = body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const {value,done} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maximum) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  if (size < 24) return null;
  const file = new Blob(chunks,{type:filename.endsWith('.wav')?'audio/wav':'audio/mpeg'});
  if(filename.endsWith('.wav')) {
    const header = new Uint8Array(await file.slice(0,44).arrayBuffer());
    const view = new DataView(header.buffer,header.byteOffset,header.byteLength);
    const tag = offset => String.fromCharCode(...header.slice(offset,offset+4));
    if(header.length<44 || tag(0)!=='RIFF' || tag(8)!=='WAVE' || tag(12)!=='fmt ' || tag(36)!=='data' ||
       view.getUint16(20,true)!==1 || view.getUint16(22,true)!==1 || view.getUint16(34,true)!==16 ||
       view.getUint32(24,true)<8000 || view.getUint32(24,true)>48000 || view.getUint32(40,true)!==size-44) return null;
    return file;
  }
  const lead = new Uint8Array(await file.slice(0,10).arrayBuffer());
  const id3 = lead[0] === 73 && lead[1] === 68 && lead[2] === 51 &&
    [2,3,4].includes(lead[3]) && lead.slice(6,10).every(byte => byte < 128);
  const offset = id3 ? 10 + lead.slice(6,10).reduce((n,byte) => n * 128 + byte,0) + (lead[3] === 4 && (lead[5] & 16) ? 10 : 0) : 0;
  const frame = new Uint8Array(await file.slice(offset, offset + 4).arrayBuffer());
  if (frame.length < 4 || frame[0] !== 255 || (frame[1] & 224) !== 224 ||
      (frame[1] & 24) === 8 || (frame[1] & 6) !== 2 ||
      [0,15].includes(frame[2] >> 4) || (frame[2] & 12) === 12) return null;
  return file;
}

export async function academyAudio(request, env, recordings, helpers, admin) {
  const {json, isFirstParty} = helpers;
  const reply = (data,status) => json(request,env,data,status);
  const url = new URL(request.url);
  if (!env.MEDIA) return reply({message:'مساحة تخزين التسجيلات غير متاحة.'},503);
  if (request.method === 'GET' && url.pathname.startsWith('/academy/audio/')) {
    const filename = url.pathname.slice('/academy/audio/'.length);
    const canonical = filename.endsWith('.wav') ? filename.slice(0,-4)+'.mp3' : filename;
    if (!recordings.has(canonical)) return new Response('Not found',{status:404});
    const item = await env.MEDIA.get(prefix + filename);
    if (!item) return new Response('Not found',{status:404});
    return new Response(item.body,{headers:{
      'content-type':item.httpMetadata?.contentType || (filename.endsWith('.wav')?'audio/wav':'audio/mpeg'), 'cache-control':'no-cache', 'x-content-type-options':'nosniff',
      'content-length':String(item.size), etag:item.httpEtag
    }});
  }
  if (request.method === 'GET') {
    const available = await existingFiles(env.MEDIA,recordings);
    if (admin) return reply({expected:[...recordings.values()].map(entry=>({
      ...entry, stored:available.has(entry.filename)||available.has(entry.waveFilename), storedAs:available.has(entry.waveFilename)?'wav':available.has(entry.filename)?'mp3':null
    }))});
    return reply({files:[...available]});
  }
  if (request.method !== 'POST' || !admin || !isFirstParty(request)) return reply({message:'الطلب غير مسموح.'},403);
  const filename = url.searchParams.get('file') || '';
  const canonical = filename.endsWith('.wav') ? filename.slice(0,-4)+'.mp3' : filename;
  if (!recordings.has(canonical) || !/^[a-z][0-9]{3,8}-[mf]\.(mp3|wav)$/.test(filename)) return reply({message:'اسم الملف لا يطابق مقطعًا من الدروس المنشورة.'},400);
  if (Number(request.headers.get('Content-Length')) > maximum) return reply({message:'أقصى حجم للملف ٤ ميغابايت.'},413);
  const file = await readAudio(request.body,filename);
  if (!file) return reply({message:'اختر ملف WAV أحادي القناة 16-bit أو MP3 صالحًا، لا يتجاوز ٤ ميغابايت.'},400);
  const replace = url.searchParams.get('replace') === 'true';
  const stored = await env.MEDIA.put(prefix + filename,file,{
    onlyIf:replace ? undefined : new Headers({'If-None-Match':'*'}),
    httpMetadata:{contentType:filename.endsWith('.wav')?'audio/wav':'audio/mpeg'},
    customMetadata:{uploadedBy:admin.id,uploadedAt:new Date().toISOString()}
  });
  if (!stored) return reply({message:'الملف موجود. فعّل خيار الاستبدال إذا أردت تحديثه.'},409);
  try {
    await env.DB.prepare(`INSERT INTO audit_log(id,actor_user_id,action,target_type,target_id)
      VALUES (?,?,'publishAcademyAudio','recording',?)`).bind(crypto.randomUUID(),admin.id,filename).run();
  } catch (error) {
    console.error('Academy audio audit write failed',error);
  }
  return reply({filename},201);
}
