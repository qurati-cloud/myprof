import assert from 'node:assert/strict';
import test from 'node:test';
import { ADMIN_HTML } from '../worker/src/admin-v2.js';
import { ADMIN_AUDIO_JS } from '../worker/src/admin-audio-editor.js';

test('administrator dashboard exposes the authenticated audio editor and processing controls',()=>{
  assert.match(ADMIN_HTML,/data-tab="audio-editor"/);
  assert.match(ADMIN_HTML,/id="human-audio-editor"/);
  assert.match(ADMIN_HTML,/type="module" src="\/admin\/assets\/audio-editor\.js"/);
  for(const control of ['human-audio-record','human-audio-wave','human-audio-noise','human-audio-reverb','human-audio-fade-in','human-audio-fade-out','human-audio-gain','human-audio-normalize','human-audio-upload']) assert.ok(ADMIN_AUDIO_JS.includes(control),control);
});
