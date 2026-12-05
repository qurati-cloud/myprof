import assert from 'node:assert/strict';
import test from 'node:test';
import { academyAudio, publishedRecordings } from '../worker/src/academy-audio.js';
import { encodeWav } from './audio-editor.mjs';

test('Lesson recordings can be published and explicitly replaced by an administrator', async () => {
  const block = { type: 'audio', audioId: 'a101' };
  const recordings = publishedRecordings({ lessons: [
    { published: true, reviewStatus: 'approved', blocks: [block] },
    { published: false, reviewStatus: 'draft', blocks: [{ ...block, audioId: 'a999' }] },
  ] });
  const storage = new Map();
  const audit = [];
  const env = {
    MEDIA: {
      async list() {
        return { objects: Array.from(storage.keys(), key => ({ key })) };
      },
      async get(key) {
        const file = storage.get(key);
        return file && { body: file.stream(), size: file.size, httpEtag: '"test"' };
      },
      async put(key, file, { onlyIf }) {
        if (onlyIf?.get('If-None-Match') === '*' && storage.has(key)) return null;
        storage.set(key, file);
        return { key };
      },
    },
    DB: {
      prepare() {
        return { bind: (...values) => ({ run: async () => { audit.push(values.slice(1)); } }) };
      },
    },
  };
  const actor = { id: 'manager' };
  const adminPath = '/api/admin/academy/audio';
  const publicPath = '/api/academy/audio';
  const mediaPath = '/academy/audio/a101-m.mp3';
  const humanPath = '/academy/audio/a101-m.wav';
  const send = (path, { admin, body, firstParty = true } = {}) =>
    academyAudio(new Request(new URL(path, 'https://myprof.example'), body && { method: 'POST', body }), env,
      recordings, { json: (_request, _env, data, status) => Response.json(data, { status }), isFirstParty: () => firstParty }, admin);
  const file = digit => {
    const bytes = new Uint8Array(417);
    bytes.set([255, 251, 144, 0, digit]);
    return bytes;
  };
  const upload = adminPath + '?file=a101-m.mp3';

  assert.deepEqual(await (await send(publicPath)).json(), { files: [] });
  assert.equal((await send(mediaPath)).status, 404);
  assert.equal((await send(upload, { body: file(1) })).status, 403);
  assert.equal((await send(upload, { admin: actor, body: file(1), firstParty: false })).status, 403);
  assert.equal((await send(adminPath + '?file=a999-m.mp3', { admin: actor, body: file(1) })).status, 400);
  assert.equal((await send(upload, { admin: actor, body: 'invalid' })).status, 400);
  assert.equal((await send(upload, { admin: actor, body: file(1) })).status, 201);
  assert.equal((await send(upload, { admin: actor, body: file(2) })).status, 409);
  const original = await send(mediaPath);
  assert.equal(original.headers.get('content-type'), 'audio/mpeg');
  assert.deepEqual(new Uint8Array(await original.arrayBuffer()), file(1));
  assert.equal((await send(upload + '&replace=true', { admin: actor, body: file(2) })).status, 201);
  assert.deepEqual(new Uint8Array(await (await send(mediaPath)).arrayBuffer()), file(2));
  const wav = encodeWav(new Float32Array([0,.2,-.2]));
  assert.equal((await send(adminPath+'?file=a101-m.wav',{admin:actor,body:await wav.arrayBuffer()})).status,201);
  const human=await send(humanPath);
  assert.equal(human.headers.get('content-type'),'audio/wav');
  assert.deepEqual(new Uint8Array(await human.arrayBuffer()),new Uint8Array(await wav.arrayBuffer()));
  assert.deepEqual(await (await send(publicPath)).json(), { files: ['a101-m.mp3','a101-m.wav'] });
  const { expected } = await (await send(adminPath, { admin: actor })).json();
  assert.deepEqual(expected.map(({ filename, stored }) => [filename, stored]), [
    ['a101-m.mp3', true], ['a101-f.mp3', false],
  ]);
  assert.equal(expected[0].storedAs,'wav');
  assert.deepEqual(audit, [['manager', 'a101-m.mp3'], ['manager', 'a101-m.mp3'],['manager','a101-m.wav']]);
});
