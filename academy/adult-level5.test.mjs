import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const curriculum = JSON.parse(readFileSync(new URL('./curriculum.json', import.meta.url)));
const { adultLevel5Ui } = await import('./adult-level5-help.js');
const lessons = curriculum.lessons.filter(lesson => lesson.track === 'adult' && lesson.level === 5);
const assessments = curriculum.unitAssessments.filter(unit => unit.track === 'adult' && unit.level === 5);
const marks = /[\u064B-\u0652]/u;
const bare = s => String(s).normalize('NFC').replace(/[\u064B-\u0652\u0670]/gu, '').trim().replace(/\s+/g, ' ');

test('adult level five follows Book 5 (the matn): fourteen units of four approved lessons', () => {
  assert.equal(lessons.length, 56);
  assert.deepEqual([...new Set(lessons.map(lesson => lesson.unitNumber))], Array.from({ length: 14 }, (_, i) => i + 1));
  for (const lesson of lessons) {
    assert.equal(lesson.published, true);
    assert.equal(lesson.reviewStatus, 'approved');
    assert.equal(lesson.publication, 'book5');
    assert(lesson.sources.includes('الْمَتْنُ'), lesson.id);
    assert(lesson.blocks.some(block => block.type === 'freeExpression' || block.type === 'handwriting'), lesson.id);
    assert.equal(lesson.memorizationRequirement.required, true);
    assert(lesson.memorizationRequirement.items.every(item => item.trim()), lesson.id);
    assert.equal(new Set(lesson.blocks.map(block => block.id)).size, lesson.blocks.length, lesson.id);
    assert(!JSON.stringify(lesson.blocks).match(/<\/?(b|span)\b/), lesson.id + ': raw markup');
  }
});

test('every choice exercise has its answer among distinct options, and every sentence can be rebuilt', () => {
  for (const lesson of lessons) for (const block of lesson.blocks.filter(block => block.spec)) {
    const spec = block.spec, where = lesson.id + ':' + block.id;
    if (spec.type === 'quiz') {
      assert(spec.items.length >= 2, where);
      assert.equal(new Set(spec.items).size, spec.items.length, where);
      assert(spec.items.includes(spec.answers[0]), where);
    } else if (spec.type === 'sentenceComposition') {
      assert.equal(bare(spec.items.join(' ')).split(' ').sort().join(' '), bare(spec.answers[0]).split(' ').sort().join(' '), where);
      assert.notEqual(spec.items.join(' '), spec.answers[0], where);
    } else if (spec.type === 'sortGroups') {
      assert(spec.groups.length >= 2 && spec.groups.every(group => group.items.length), where);
    } else assert.fail(where + ' unexpected ' + spec.type);
  }
});

test('the matn is read fully vocalised, memorised, and vocalised again by the learner', () => {
  for (const lesson of lessons.filter(lesson => lesson.id.endsWith('-l01'))) {
    const read = lesson.blocks.find(block => block.id === 'read');
    for (const word of read.content.split(/\s+/)) if (/\p{Script=Arabic}{2,}/u.test(word)) assert(marks.test(word), lesson.id + ': ' + word);
    assert.deepEqual(lesson.memorizationRequirement.items, read.paragraphs, lesson.id);
    assert(lesson.blocks.some(block => block.id.startsWith('hifz-')), lesson.id);
  }
  for (const lesson of lessons.filter(lesson => lesson.id.endsWith('-l03'))) {
    const voc = lesson.blocks.find(block => block.id === 'vocalize');
    assert(voc && marks.test(voc.model) && !marks.test(voc.content.split(': ').slice(1).join(': ')), lesson.id);
  }
});

test('each lesson covers its science: commentary and parsing, morphology and spelling, rhetoric and writing', () => {
  for (const lesson of lessons) {
    const ids = lesson.blocks.map(block => block.id);
    if (lesson.id.endsWith('-l02')) assert(ids.includes('sharh1') && ids.some(id => id.startsWith('irab-')), lesson.id);
    if (lesson.id.endsWith('-l03')) assert(ids.includes('sarf1') && ids.includes('imla') && ids.includes('dictation'), lesson.id);
    if (lesson.id.endsWith('-l04')) assert(ids[0] === 'balagha' && ids.includes('tabir') && ids.includes('writing') && ids.at(-1).startsWith('check'), lesson.id);
  }
});

test('each unit has a comprehension assessment on the matn with balanced entry and exit questions', () => {
  assert.equal(assessments.length, 14);
  for (const unit of assessments) {
    assert.equal(unit.kind, 'comprehension');
    assert(unit.baseline.length >= 2 && unit.baseline.length === unit.exit.length, unit.id);
  }
});

test('titles and unit titles have all five help translations', () => {
  for (const s of new Set(lessons.flatMap(lesson => [lesson.title, lesson.unitTitle]))) {
    assert.equal(adultLevel5Ui[s]?.length, 5, s);
    assert(adultLevel5Ui[s].every(value => value.trim()), s);
  }
});
