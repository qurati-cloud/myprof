import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const curriculum = JSON.parse(readFileSync(new URL('./curriculum.json', import.meta.url)));
const { childUi } = await import('./child-help.js');
const LEVELS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
const lessons = curriculum.lessons.filter(lesson => lesson.track === 'child' && LEVELS.includes(lesson.level));
const assessments = curriculum.unitAssessments.filter(unit => unit.track === 'child' && LEVELS.includes(unit.level));
const marks = /[\u064B-\u0652]/u;
const bare = s => String(s).normalize('NFC').replace(/[\u064B-\u0652\u0670]/gu, '').trim().replace(/\s+/g, ' ');
const banned = /🎓|🧑‍🎓|👩‍🎓|👨‍🎓|🤡/u;

test('children levels 2–5: fourteen units of four approved lessons each', () => {
  for (const level of LEVELS) {
    const own = lessons.filter(lesson => lesson.level === level);
    assert.equal(own.length, 56, 'level ' + level);
    assert.deepEqual([...new Set(own.map(lesson => lesson.unitNumber))], Array.from({ length: 14 }, (_, i) => i + 1));
  }
  for (const lesson of lessons) {
    assert.equal(lesson.published, true);
    assert.equal(lesson.reviewStatus, 'approved');
    assert.equal(lesson.publication, 'child' + lesson.level);
    assert.equal(new Set(lesson.blocks.map(block => block.id)).size, lesson.blocks.length, lesson.id);
    assert(!JSON.stringify(lesson.blocks).match(/<\/?(b|span)\b/), lesson.id + ': raw markup');
    assert(!banned.test(JSON.stringify(lesson)), lesson.id + ': banned picture');
  }
});

test('every child exercise has a reachable answer', () => {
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
    } else if (spec.type === 'memory') {
      assert(spec.pairs.length >= 4 && spec.pairs.every(pair => pair.length === 2), where);
    } else if (spec.type === 'buildWord') {
      assert(spec.words.length >= 1 && spec.words.every(word => !word.word.includes(' ')), where);
    } else assert.fail(where + ' unexpected ' + spec.type);
  }
});

test('stories, words and chants are fully vocalised, and a unit never repeats a picture', () => {
  for (const lesson of lessons) {
    for (const block of lesson.blocks) {
      const texts = block.type === 'reading' ? block.paragraphs : block.id === 'vocab' ? block.cards.map(card => card.word) : block.id === 'song' ? block.lines : [];
      for (const word of texts.join(' ').split(/\s+/)) if (/\p{Script=Arabic}{2,}/u.test(word)) assert(marks.test(word), lesson.id + ': ' + word);
    }
    const vocab = lesson.blocks.find(block => block.id === 'vocab');
    if (vocab && lesson.level < 10) assert.equal(new Set(vocab.cards.map(card => card.emoji)).size, vocab.cards.length, lesson.id);
    if (vocab && lesson.level >= 10) {
      // From level 10 a word comes with its root and an Arabic meaning instead of a picture.
      assert(vocab.cards.every(card => card.root && card.meaning && !card.emoji), lesson.id);
      assert.equal(new Set(vocab.cards.map(card => card.root)).size, vocab.cards.length, lesson.id + ': repeated root');
      assert.equal(new Set(vocab.cards.map(card => card.meaning)).size, vocab.cards.length, lesson.id + ': repeated meaning');
      for (const card of vocab.cards) for (const word of card.meaning.split(/\s+/)) if (/\p{Script=Arabic}{2,}/u.test(word)) assert(marks.test(word), lesson.id + ': ' + word);
    }
  }
  const all = lessons.flatMap(lesson => lesson.blocks.filter(block => block.id === 'vocab').flatMap(block => block.cards.filter(card => card.emoji).map(card => card.emoji)));
  assert.equal(new Set(all).size, all.length, 'a picture is reused across units');
});

test('each unit ends with its self-test, and has a balanced comprehension assessment', () => {
  assert.equal(assessments.length, LEVELS.length * 14);
  for (const unit of assessments) {
    assert.equal(unit.kind, 'comprehension');
    assert(unit.baseline.length >= 2 && unit.baseline.length === unit.exit.length, unit.id);
  }
  for (const lesson of lessons.filter(lesson => lesson.id.endsWith('-l04'))) {
    assert(lesson.blocks.at(-1).id.startsWith('check'), lesson.id);
  }
});

test('children titles and unit titles have all five help translations', () => {
  for (const s of new Set(lessons.flatMap(lesson => [lesson.title, lesson.unitTitle]))) {
    assert.equal(childUi[s]?.length, 5, s);
    assert(childUi[s].every(value => value.trim()), s);
  }
});
