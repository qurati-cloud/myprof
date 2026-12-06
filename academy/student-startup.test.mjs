import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('./student.js', import.meta.url), 'utf8');
const page = readFileSync(new URL('./student.html', import.meta.url), 'utf8');
const build = readFileSync(new URL('../scripts/build.py', import.meta.url), 'utf8');

test('optional audio and administrator overrides do not hold the learner screen startup', () => {
  assert.match(page, /student\.js\?v=20261206-reviewed-only-translations/);
  assert.match(source, /unit-assessment\.js\?v=20261206-comprehension-forms/);
  assert.match(source, /const overridesPromise\s*=\s*fetch\(/);
  assert.match(source, /overridesPromise\.then\(/);
  assert.match(source, /Promise\.all\(\[recordingsPromise,bundledRecordingsPromise\]\)\.then\(/);
  assert.doesNotMatch(source, /await\s+fetch\('https:\/\/myprof-ai-api\.quraaty\.workers\.dev\/api\/academy\/lesson-edits/);
  assert.doesNotMatch(source, /await\s+Promise\.all\(\[recordingsPromise,bundledRecordingsPromise\]\)/);
});

test('static Academy build publishes every local module imported by the learner entry point', () => {
  const imports = [...source.matchAll(/(?:from\s*|import\s*)["'](\.\/[^"']+)["']/g)]
    .map(([, path]) => path.split('?')[0].slice(2));
  for (const path of imports) assert.match(build, new RegExp(path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});

test('learner uses reviewed copies before machine translations', () => {
  assert.match(source, /const useLessonTranslation=lessonTranslation\?\.status==='manual' \? lessonTranslation : null/);
  assert.match(source, /preferReviewedTranslation\(\{manual:lessonTranslation\?\.status==='manual'\?lessonTranslation\.title:'',curated:staticTitle\}\)/);
});
