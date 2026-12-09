import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { conjugatePast, conjugatePresent, conjugateImperative, isSoundRoot, conjugationQuestion, VERBS, PRONOUNS } from './tasrif.mjs';
import { graphemes, starsFor, recordResult, loadRewards, GAME_TYPES } from './games.mjs';
import { publishedWords, arenaGames, ALPHABET, DOTS_ABOVE, DOTS_BELOW, NO_DOTS, SUN_LETTERS, MOON_LETTERS } from './games-arena.js';

const strip = s => s.normalize('NFC');
const kataba = VERBS.find(v => v.root === 'كتب');
const shariba = VERBS.find(v => v.root === 'شرب');
const jalasa = VERBS.find(v => v.root === 'جلس');
const fataha = VERBS.find(v => v.root === 'فتح');

test('past tense of sound verbs matches the standard tables', () => {
  const k = conjugatePast(kataba);
  assert.equal(k.huwa, strip('كَتَبَ'));
  assert.equal(k.hum, strip('كَتَبُوا'));
  assert.equal(k.hiya, strip('كَتَبَتْ'));
  assert.equal(k.huma_f, strip('كَتَبَتَا'));
  assert.equal(k.hunna, strip('كَتَبْنَ'));
  assert.equal(k.antuma, strip('كَتَبْتُمَا'));
  assert.equal(k.antunna, strip('كَتَبْتُنَّ'));
  assert.equal(k.ana, strip('كَتَبْتُ'));
  assert.equal(k.nahnu, strip('كَتَبْنَا'));
  assert.equal(conjugatePast(shariba).huwa, strip('شَرِبَ'));
  assert.equal(conjugatePast(shariba).anti, strip('شَرِبْتِ'));
});

test('present and imperative follow the verb’s middle vowel', () => {
  const k = conjugatePresent(kataba);
  assert.equal(k.huwa, strip('يَكْتُبُ'));
  assert.equal(k.hum, strip('يَكْتُبُونَ'));
  assert.equal(k.anti, strip('تَكْتُبِينَ'));
  assert.equal(k.huma_m, strip('يَكْتُبَانِ'));
  assert.equal(k.hunna, strip('يَكْتُبْنَ'));
  assert.equal(k.ana, strip('أَكْتُبُ'));
  assert.equal(conjugatePresent(shariba).huwa, strip('يَشْرَبُ'));
  assert.equal(conjugatePresent(jalasa).nahnu, strip('نَجْلِسُ'));
  assert.equal(conjugateImperative(kataba).anta, strip('اُكْتُبْ'));
  assert.equal(conjugateImperative(kataba).antum, strip('اُكْتُبُوا'));
  assert.equal(conjugateImperative(jalasa).anti, strip('اِجْلِسِي'));
  assert.equal(conjugateImperative(fataha).antuma, strip('اِفْتَحَا'));
  assert.equal(conjugateImperative(fataha).antunna, strip('اِفْتَحْنَ'));
});

test('weak, hamzated, doubled and assimilating roots are refused instead of conjugated wrongly', () => {
  for (const root of ['قال', 'وعد', 'رمى', 'سأل', 'أخذ', 'مدد', 'سكن', 'ثبت', 'كتبا']) assert.equal(isSoundRoot(root), false, root);
  assert.throws(() => conjugatePast({ root: 'قول', past: 'a', present: 'u' }));
  for (const verb of VERBS) assert.ok(isSoundRoot(verb.root), verb.root);
});

test('conjugation questions contain the answer once and only forms of the same verb', () => {
  for (let i = 0; i < 50; i++) {
    const verb = VERBS[i % VERBS.length];
    const q = conjugationQuestion(verb, 'present', PRONOUNS[i % PRONOUNS.length].id);
    assert.equal(q.options.filter(o => o === q.answer).length, 1);
    assert.equal(new Set(q.options).size, q.options.length);
    const table = Object.values(conjugatePresent(verb));
    assert.ok(q.options.every(o => table.includes(o)));
  }
});

test('graphemes keep vowel marks with their letter; stars reward accuracy', () => {
  assert.deepEqual(graphemes('ثَبَتَ'), ['ثَ', 'بَ', 'تَ']);
  assert.equal(starsFor(10, 10, 0), 3);
  assert.equal(starsFor(8, 10, 3), 2);
  assert.equal(starsFor(3, 10, 7), 1);
  assert.equal(starsFor(0, 10, 10), 0);
});

test('rewards keep best stars per game, a daily streak and badges', () => {
  const store = new Map();
  const storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const day = d => new Date('2026-12-0' + d + 'T10:00:00Z');
  let r = recordResult('g1', 'memory', 2, { storage, now: day(1) });
  assert.equal(r.rewards.totalStars, 2);
  assert.deepEqual(r.newBadges.map(b => b.id), ['first-star']);
  r = recordResult('g1', 'memory', 1, { storage, now: day(1) });
  assert.equal(r.rewards.totalStars, 2, 'a worse replay does not reduce stars');
  r = recordResult('g1', 'memory', 3, { storage, now: day(2) });
  assert.equal(r.rewards.totalStars, 3);
  r = recordResult('g2', 'conjugate', 3, { storage, now: day(3) });
  assert.equal(r.rewards.streak, 3);
  assert.ok(r.newBadges.some(b => b.id === 'streak-3'));
  r = recordResult('g2', 'conjugate', 3, { storage, now: day(5) });
  assert.equal(r.rewards.streak, 1, 'a missed day restarts the streak');
  assert.equal(loadRewards(storage).best.g1, 3);
});

test('arena uses only approved published lessons and correct letter facts', () => {
  const curriculum = JSON.parse(readFileSync(new URL('./curriculum.json', import.meta.url), 'utf8'));
  const draft = { ...curriculum, lessons: [...curriculum.lessons, { id: 'x', track: 'adult', reviewStatus: 'draft', published: false, blocks: [{ spec: { items: ['زَرَعَ'], answers: ['زَرَعَ'] } }] }] };
  const distractor = { ...curriculum, lessons: [{ id: 'y', track: 'adult', reviewStatus: 'approved', published: true, blocks: [{ spec: { items: ['مُعَلِّمٌ', 'مُعَلِمٌ'], answers: ['مُعَلِّمٌ'] } }] }] };
  assert.deepEqual(publishedWords(distractor, 'adult'), ['مُعَلِّمٌ'], 'wrong answer options never become game words');
  assert.ok(!publishedWords(draft, 'adult').includes('زَرَعَ'));
  const words = publishedWords(curriculum, 'adult');
  assert.ok(words.length > 5);
  assert.ok(words.every(w => /\p{M}/u.test(w)));
  const all = [...DOTS_ABOVE, ...DOTS_BELOW, ...NO_DOTS];
  assert.equal(new Set(all).size, 28);
  assert.deepEqual([...all].sort(), [...ALPHABET].sort());
  assert.equal(SUN_LETTERS.length, 14);
  assert.equal(MOON_LETTERS.length, 14);
  assert.equal(SUN_LETTERS.filter(l => MOON_LETTERS.includes(l)).length, 0);
  const games = arenaGames(curriculum);
  for (const g of [...games.child, ...games.adult]) assert.ok(GAME_TYPES.includes(g.type), g.id);
  assert.ok(games.child.length >= 3 && games.adult.length >= 4);
});

test('lesson exercises delegate learning games and report once per round', () => {
  const source = readFileSync(new URL('./exercises.js', import.meta.url), 'utf8');
  assert.match(source, /GAME_TYPES\.includes\(spec\.type\)/);
  assert.match(source, /onFinish:r=>onAttempt\(r\.stars>=2\)/);
  const build = readFileSync(new URL('../scripts/build.py', import.meta.url), 'utf8');
  for (const f of ['games.html', 'games.mjs', 'games-arena.js', 'tasrif.mjs', 'student-sw.js', 'manifest.webmanifest', 'offline.html']) assert.ok(build.includes("'" + f + "'"), f);
});
