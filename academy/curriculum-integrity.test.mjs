import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const curriculum = JSON.parse(readFileSync(new URL('./curriculum.json', import.meta.url)));
const published = curriculum.lessons.filter(lesson => lesson.published && lesson.reviewStatus === 'approved');

test('each published unit assessment has complete questions and distinct selectable answers', () => {
  const units = new Set(published.map(lesson => [lesson.track, lesson.level, lesson.unitNumber].join(':')));
  for (const unit of curriculum.unitAssessments) {
    assert(units.has([unit.track, unit.level, unit.unitNumber].join(':')), unit.id);
    assert(unit.baseline.length > 0, unit.id);
    assert.equal(unit.baseline.length, unit.exit.length, unit.id);

    for (const question of [...unit.baseline, ...unit.exit]) {
      assert(question.choices.length >= 2, unit.id);
      assert.equal(new Set(question.choices).size, question.choices.length, unit.id);
      assert(question.choices.includes(question.answer), unit.id);
      if (unit.kind === 'comprehension') {
        assert(question.passage?.trim(), unit.id);
        assert(question.prompt?.trim(), unit.id);
      }
    }
  }
});

test('recording CSV has both voice filenames for each approved cue', () => {
  const expected = new Set(published.flatMap(lesson => lesson.blocks
    .filter(block => block.type === 'audio' && block.audioId)
    .flatMap(block => ['m', 'f'].map(voice => block.audioId + '-' + voice + '.mp3'))));
  const csv = readFileSync(new URL('./recording-scripts-ar.csv', import.meta.url), 'utf8');
  const listed = [...csv.matchAll(/^([a-z]\d+-[mf]\.mp3),/gm)].map(match => match[1]);
  assert.equal(listed.length, new Set(listed).size);
  assert.deepEqual(new Set(listed), expected);
});

test('the first three reading units in both tracks have five help translations', async () => {
  const { beginnerBlocks, beginnerUi, helpIndexes } = await import('./beginner-help.js');
  const opening = published.filter(lesson => lesson.level === 1 && [1, 2, 3].includes(lesson.unitNumber));
  assert.equal(opening.length, 18);
  for (const lesson of opening) {
    const keys = [beginnerUi[lesson.title]];
    for (const block of lesson.blocks) {
      if (block.spec || ['reading', 'handwriting', 'freeExpression'].includes(block.type)) {
        keys.push(beginnerBlocks[lesson.id]?.[block.id]);
      }
      if (block.hint) keys.push(beginnerBlocks[lesson.id]?.[block.id + ':hint']);
    }
    for (const pair of keys) {
      for (const index of Object.values(helpIndexes)) assert(pair?.[index]?.trim(), lesson.id);
    }
  }
});
