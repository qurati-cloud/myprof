import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {beginnerUi} from './beginner-help.js';

const html = await readFile(new URL('./student.html',import.meta.url),'utf8');
const script = await readFile(new URL('./student.js',import.meta.url),'utf8');
const serviceWorker = await readFile(new URL('./student-sw.js',import.meta.url),'utf8');
const manifest = JSON.parse(await readFile(new URL('./manifest.webmanifest',import.meta.url),'utf8'));

test('the Academy can be installed as a standalone app without replacing its website route',()=>{
  assert.equal(manifest.scope,'/academy/');
  assert.equal(manifest.display,'standalone');
  assert.match(manifest.start_url,/^\/academy\/student\.html/);
  assert.match(html,/rel="manifest" href="\.\/manifest\.webmanifest"/);
  assert.match(html,/id="install-academy"/);
  assert.match(script,/beforeinstallprompt/);
  assert.match(script,/isIOSDevice/);
  assert.match(script,/serviceWorker\.register/);
});

test('the student dashboard has labeled navigation for the core learning areas',()=>{
  for(const route of ['start','lessons','memorization','progress'])
    assert.match(html,new RegExp(`data-academy-nav="${route}"`));
  for(const label of ['البداية','الدروس','محفوظاتي','تقدمي'])
    assert.equal(beginnerUi[label]?.length,5,label);
  assert.match(script,/academy-bottom-nav/);
  assert.match(script,/reading-path/);
  assert.match(script,/academy-progress-card/);
});

test('offline shell caches lesson structure but excludes large audio downloads',()=>{
  assert.match(serviceWorker,/student\.html/);
  assert.match(serviceWorker,/curriculum\.json/);
  assert.match(serviceWorker,/caches\.match\(request, \{ignoreSearch:true\}\)/);
  assert.match(serviceWorker,/audio-synth-v1/);
  assert.match(serviceWorker,/recording-bundles/);
});
