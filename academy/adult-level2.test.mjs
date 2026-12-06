import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const curriculum = JSON.parse(readFileSync(new URL('./curriculum.json', import.meta.url)));
const { adultLevel2Ui, adultLevel2ContentHelp } = await import('./adult-level2-help.js');
const lessons = curriculum.lessons.filter(lesson => lesson.track === 'adult' && lesson.level === 2);
const indexes = [0,1,2,3,4];

test('adult level two is a sequenced, approved set of four authored units', () => {
  assert.equal(lessons.length, 8);
  assert.deepEqual([...new Set(lessons.map(lesson => lesson.unitNumber))], [1,2,3,4]);
  for (const lesson of lessons) {
    assert.equal(lesson.published, true);
    assert.equal(lesson.reviewStatus, 'approved');
    assert(lesson.sources.startsWith('تكلّم العربية!'));
    assert(lesson.blocks.some(block => block.type === 'handwriting'));
    assert(lesson.blocks.some(block => block.type === 'freeExpression'));
    assert.equal(lesson.expressionAssessment.speaking.required, true);
    assert.equal(lesson.expressionAssessment.writing.required, true);
    assert.equal(lesson.memorizationRequirement.required, true);
    assert(lesson.memorizationRequirement.items.every(item => item.trim()), lesson.id + ':memorization items');
  }
});

test('beginner-facing titles, lesson directions, and reading translations cover all five support languages', () => {
  for (const lesson of lessons) {
    assert.equal(adultLevel2Ui[lesson.title]?.length, 5, lesson.title);
    assert.equal(adultLevel2Ui[lesson.unitTitle]?.length, 5, lesson.unitTitle);
    const help = adultLevel2ContentHelp[lesson.id];
    assert(help?.read?.every(value => value.trim()), lesson.id + ':read');
    for (const block of lesson.blocks.filter(block => block.spec)) {
      assert(help?.[block.id]?.every(value => value.trim()), lesson.id + ':' + block.id);
    }
    for (const block of lesson.blocks.filter(block => ['handwriting','freeExpression','dialogue'].includes(block.type))) {
      assert(help?.[block.id]?.every(value => value.trim()), lesson.id + ':' + block.id);
    }
    for (const index of indexes) assert(lesson.title && adultLevel2Ui[lesson.title][index]);
  }
});

test('each adult level two unit has a parallel comprehension check and expression criteria', () => {
  for (const assessment of curriculum.unitAssessments.filter(item => item.track === 'adult' && item.level === 2)) {
    assert.equal(assessment.kind, 'comprehension');
    assert.equal(assessment.baseline.length, assessment.exit.length);
    for (const question of [...assessment.baseline, ...assessment.exit]) {
      assert(question.passage && question.prompt && question.answer);
      assert(question.choices.includes(question.answer));
      assert(question.lessonId);
    }
  }
});
