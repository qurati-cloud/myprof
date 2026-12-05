import assert from 'node:assert/strict';
import test from 'node:test';
import { ADMIN_HTML, ADMIN_JS } from '../worker/src/admin-v2.js';
import { ADMIN_AUDIO_JS } from '../worker/src/admin-audio-editor.js';

test('administrator dashboard exposes the authenticated audio editor and processing controls',()=>{
  assert.match(ADMIN_HTML,/data-tab="audio-editor"/);
  assert.match(ADMIN_HTML,/id="human-audio-editor"/);
  assert.match(ADMIN_HTML,/type="module" src="\/admin\/assets\/audio-editor\.js"/);
  for(const control of ['human-audio-record','human-audio-wave','human-audio-noise','human-audio-reverb','human-audio-fade-in','human-audio-fade-out','human-audio-gain','human-audio-normalize','human-audio-upload']) assert.ok(ADMIN_AUDIO_JS.includes(control),control);
});

test('academy lesson editor exposes independent Arabic and five target-language copy fields',()=>{
  assert.match(ADMIN_HTML,/id="academy-lesson-locale"/);
  for(const locale of ['ar','en','fr','es','ms','tr']) assert.match(ADMIN_HTML,new RegExp(`<option value="${locale}">`));
  assert.ok(ADMIN_JS.includes('const translation = edit?.translations?.[locale]'));
  assert.ok(ADMIN_JS.includes('result.translation'));
  assert.ok(ADMIN_JS.includes('result.translationMessage'));
});

test('bulk lesson translation persists a resume point and can be stopped',()=>{
  assert.match(ADMIN_HTML,/id="academy-translate-all"/);
  assert.match(ADMIN_HTML,/id="academy-translate-stop"/);
  assert.ok(ADMIN_JS.includes('myprof-academy-translation-queue-v1'));
  assert.ok(ADMIN_JS.includes('savedTranslationQueue'));
  assert.ok(ADMIN_JS.includes('stopBulkTranslation'));
});
