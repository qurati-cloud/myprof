import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const curriculum = JSON.parse(readFileSync(new URL('./curriculum.json', import.meta.url)));
const { adultLevel4Ui } = await import('./adult-level4-help.js');
const lessons = curriculum.lessons.filter(lesson => lesson.track === 'adult' && lesson.level === 4);
const assessments = curriculum.unitAssessments.filter(unit => unit.track === 'adult' && unit.level === 4);
const marks = /[\u064B-\u0652]/u;
const bare = s => String(s).normalize('NFC').replace(/[\u064B-\u0652\u0670]/gu, '').trim().replace(/\s+/g, ' ');

test('adult level four follows Book 4: fourteen units of four approved lessons', () => {
  assert.equal(lessons.length, 56);
  assert.deepEqual([...new Set(lessons.map(lesson => lesson.unitNumber))], Array.from({ length: 14 }, (_, i) => i + 1));
  for (const lesson of lessons) {
    assert.equal(lesson.published, true);
    assert.equal(lesson.reviewStatus, 'approved');
    assert(lesson.sources.includes('أُعْرِبُ وَأَبْنِي'), lesson.id);
    assert(lesson.blocks.some(block => block.type === 'freeExpression' || block.type === 'handwriting'), lesson.id);
    assert.equal(lesson.memorizationRequirement.required, true);
    assert(lesson.memorizationRequirement.items.every(item => item.trim()), lesson.id);
    assert.equal(new Set(lesson.blocks.map(block => block.id)).size, lesson.blocks.length, lesson.id);
  }
});

test('every choice exercise has its answer among distinct options, and every sentence can be rebuilt', () => {
  for (const lesson of lessons) for (const block of lesson.blocks.filter(block => block.spec)) {
    const spec = block.spec, where = lesson.id + ':' + block.id;
    if (['quiz', 'wordClass', 'parsing'].includes(spec.type)) {
      assert(spec.items.length >= 2, where);
      assert.equal(new Set(spec.items).size, spec.items.length, where);
      assert(spec.items.includes(spec.answers[0]), where);
    } else if (spec.type === 'sentenceComposition') {
      assert.equal(bare(spec.items.join(' ')).split(' ').sort().join(' '), bare(spec.answers[0]).split(' ').sort().join(' '), where);
      assert.notEqual(spec.items.join(' '), spec.answers[0], where);
    } else if (spec.type === 'memory') {
      assert(spec.pairs.length >= 3 && spec.pairs.every(pair => pair.length === 2 && pair.every(Boolean)), where);
    } else if (spec.type === 'sortGroups') {
      assert(spec.groups.every(group => group.items.length), where);
    } else if (spec.type === 'buildWord') {
      assert(spec.words.every(word => word.word && !word.word.includes(' ')), where);
    } else assert.fail(where + ' unexpected ' + spec.type);
  }
});

test('reading texts are fully vocalised', () => {
  for (const lesson of lessons) for (const block of lesson.blocks.filter(block => block.type === 'reading')) {
    for (const word of block.content.split(/\s+/)) if (/\p{Script=Arabic}{2,}/u.test(word)) assert(marks.test(word), lesson.id + ': ' + word);
  }
});

test('each unit has a comprehension assessment with balanced entry and exit questions', () => {
  assert.equal(assessments.length, 14);
  for (const unit of assessments) {
    assert.equal(unit.kind, 'comprehension');
    assert(unit.baseline.length >= 2 && unit.baseline.length === unit.exit.length, unit.id);
  }
});

test('titles, unit titles and fixed directions have all five help translations', () => {
  const strings = new Set(lessons.flatMap(lesson => [lesson.title, lesson.unitTitle]));
  for (const s of strings) {
    assert.equal(adultLevel4Ui[s]?.length, 5, s);
    assert(adultLevel4Ui[s].every(value => value.trim()), s);
  }
});

test('level four keeps parsing, adds the second morphology topic, vocalising, the genre board and a literature lesson', () => {
  for (const lesson of lessons.filter(lesson => lesson.id.endsWith('-l02'))) {
    const ids = lesson.blocks.map(block => block.id);
    assert(ids.includes('irab-steps') && lesson.blocks.filter(block => block.type === 'parsing').length >= 4, lesson.id);
    assert(ids.indexOf('sarf') < ids.indexOf('sarf2') && ids.includes('sarf2-game'), lesson.id);
    assert(!ids.includes('dialogue2'), lesson.id);
  }
  for (const lesson of lessons.filter(lesson => lesson.id.endsWith('-l03'))) {
    const ids = lesson.blocks.map(block => block.id);
    assert(ids.indexOf('style') >= 0 && ids.indexOf('style') === ids.indexOf('writing') - 1, lesson.id);
    const voc = lesson.blocks.find(block => block.id === 'vocalize');
    assert(voc && voc.model && marks.test(voc.model), lesson.id);
    assert(!marks.test(voc.content.split(': ').slice(1).join(': ')), lesson.id);
    assert(!ids.some(id => id.startsWith('check')), lesson.id);
  }
  for (const lesson of lessons.filter(lesson => lesson.id.endsWith('-l04'))) {
    const ids = lesson.blocks.map(block => block.id);
    assert(ids[0] === 'read' && ids.includes('taste') && ids.includes('adab1'), lesson.id);
    assert(ids.at(-1).startsWith('check'), lesson.id);
  }
  assert(lessons.filter(lesson => lesson.id.endsWith('-l01')).every(lesson => !lesson.blocks.some(block => block.id === 'dialogue2')));
});
