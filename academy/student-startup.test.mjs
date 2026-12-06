import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('./student.js', import.meta.url), 'utf8');

test('optional audio and administrator overrides do not hold the learner screen startup', () => {
  assert.match(source, /const overridesPromise\s*=\s*fetch\(/);
  assert.match(source, /overridesPromise\.then\(/);
  assert.match(source, /Promise\.all\(\[recordingsPromise,bundledRecordingsPromise\]\)\.then\(/);
  assert.doesNotMatch(source, /await\s+fetch\('https:\/\/myprof-ai-api\.quraaty\.workers\.dev\/api\/academy\/lesson-edits/);
  assert.doesNotMatch(source, /await\s+Promise\.all\(\[recordingsPromise,bundledRecordingsPromise\]\)/);
});
