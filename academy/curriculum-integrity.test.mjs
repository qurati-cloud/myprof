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

test('the first seven reading units in both tracks have five help translations', async () => {
  const { beginnerBlocks, beginnerUi, extraLessonHints, helpIndexes } = await import('./beginner-help.js');
  const opening = published.filter(lesson => lesson.level === 1 && [1, 2, 3, 4, 5, 6, 7].includes(lesson.unitNumber));
  assert.equal(opening.length, 42);
  for (const lesson of opening) {
    const keys = [beginnerUi[lesson.title]];
    for (const block of lesson.blocks) {
      if (String(block.id).startsWith('check')) continue; // unit self-test pages, generated from unitAssessments
      if (block.spec || ['reading', 'handwriting', 'freeExpression'].includes(block.type)) {
        keys.push(beginnerBlocks[lesson.id]?.[block.id]);
      }
      if (block.hint) keys.push(beginnerBlocks[lesson.id]?.[block.id + ':hint'] ?? extraLessonHints[block.hint]);
    }
    for (const pair of keys) {
      for (const index of Object.values(helpIndexes)) assert(pair?.[index]?.trim(), lesson.id);
    }
  }
});

test('unit headings and later lesson hints are available in every supported help language', async () => {
  const { beginnerUi, extraLessonHints, helpIndexes } = await import('./beginner-help.js');
  const { adultLevel2Ui } = await import('./adult-level2-help.js');
  const { adultLevel3Ui } = await import('./adult-level3-help.js');
  const { adultLevel4Ui } = await import('./adult-level4-help.js');
  const { adultLevel5Ui } = await import('./adult-level5-help.js');
  const { adultLevel6Ui } = await import('./adult-level6-help.js');
  const { childUi } = await import('./child-help.js');
  for (const lesson of published.filter(lesson => lesson.unitNumber)) {
    for (const index of Object.values(helpIndexes)) {
      assert((beginnerUi[lesson.unitTitle] || adultLevel2Ui[lesson.unitTitle] || adultLevel3Ui[lesson.unitTitle] || adultLevel4Ui[lesson.unitTitle] || adultLevel5Ui[lesson.unitTitle] || adultLevel6Ui[lesson.unitTitle] || childUi[lesson.unitTitle])?.[index]?.trim(), lesson.unitTitle);
      if (lesson.level === 1 && lesson.unitNumber > 3) {
        for (const block of lesson.blocks.filter(block => block.hint)) {
          assert(extraLessonHints[block.hint]?.[index]?.trim(), lesson.id + ':' + block.id);
        }
      }
    }
  }
});

test('Arabic reading lesson titles from unit eight onward have all five help translations', async () => {
  const { beginnerLevelHelp } = await import('./beginner-level-help.js');
  const { helpIndexes } = await import('./beginner-help.js');
  for (const lesson of published.filter(lesson => lesson.level === 1 && lesson.unitNumber >= 8)) {
    for (const index of Object.values(helpIndexes)) {
      assert(beginnerLevelHelp[lesson.title]?.[index]?.trim(), lesson.id + ':' + lesson.title);
    }
  }
});

test('adult and child level names have all five help translations', async () => {
  const { beginnerLevelHelp } = await import('./beginner-level-help.js');
  const { helpIndexes } = await import('./beginner-help.js');
  for (const level of curriculum.tracks.flatMap(track => track.levels)) {
    for (const index of Object.values(helpIndexes)) {
      assert(beginnerLevelHelp[level]?.[index]?.trim(), level);
    }
  }
});

test('vowel and sukūn lesson directions have all five help translations', async () => {
  const { beginnerContentHelp } = await import('./beginner-content-help.js');
  const { helpIndexes } = await import('./beginner-help.js');
  const covered = published.filter(lesson => lesson.level === 1 && lesson.unitNumber === 8 ||
    (lesson.level === 1 && lesson.track === 'adult' && [9, 10].includes(lesson.unitNumber)));
  assert.equal(covered.length, 12);
  for (const lesson of covered) {
    for (const block of lesson.blocks.filter(block => ['read', 'match', 'write', 'oral'].includes(block.id))) {
      const translations = beginnerContentHelp[lesson.id]?.[block.id];
      for (const index of Object.values(helpIndexes)) assert(translations?.[index]?.trim(), lesson.id + ':' + block.id);
    }
  }
});
