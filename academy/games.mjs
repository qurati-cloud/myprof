// MyProf learning games: memory cards, word building, letter catching, sorting and
// conjugation. Every game reports a result {correct, total, stars} and records stars,
// a daily streak and badges in this browser.
import { VERBS, PRONOUNS, IMPERATIVE_PRONOUNS, TENSES, conjugationQuestion } from './tasrif.mjs';

const REWARD_KEY = 'myprof-game-rewards-v1';

export function shuffle(list, random = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Split vocalised Arabic into letter + marks units, so ثَبَتَ becomes [ثَ, بَ, تَ].
export function graphemes(word) {
  return String(word).normalize('NFC').match(/\P{M}\p{M}*/gu) || [];
}

export function starsFor(correct, total, mistakes = 0) {
  if (!total) return 0;
  const ratio = correct / total;
  if (ratio >= 0.95 && mistakes <= Math.ceil(total * 0.1)) return 3;
  if (ratio >= 0.7) return 2;
  return ratio > 0 ? 1 : 0;
}

export const BADGES = [
  { id: 'first-star', ar: 'النجمة الأولى', test: r => r.totalStars >= 1 },
  { id: 'ten-stars', ar: 'عشر نجوم', test: r => r.totalStars >= 10 },
  { id: 'fifty-stars', ar: 'خمسون نجمة', test: r => r.totalStars >= 50 },
  { id: 'streak-3', ar: 'ثلاثة أيام متتالية', test: r => r.streak >= 3 },
  { id: 'streak-7', ar: 'أسبوع كامل', test: r => r.streak >= 7 },
  { id: 'all-games', ar: 'جرّبت كل الألعاب', test: r => ['memory', 'buildWord', 'catchLetter', 'sortGroups', 'conjugate'].every(t => r.types[t]) }
];

function dayKey(date) { return date.toISOString().slice(0, 10); }

export function loadRewards(storage = globalThis.localStorage) {
  try { return { totalStars: 0, streak: 0, lastDay: null, best: {}, types: {}, badges: [], ...JSON.parse(storage.getItem(REWARD_KEY) || '{}') }; }
  catch { return { totalStars: 0, streak: 0, lastDay: null, best: {}, types: {}, badges: [] }; }
}

export function recordResult(gameId, type, stars, { storage = globalThis.localStorage, now = new Date() } = {}) {
  const r = loadRewards(storage);
  const today = dayKey(now);
  if (r.lastDay !== today) {
    const yesterday = dayKey(new Date(now.getTime() - 86400000));
    r.streak = r.lastDay === yesterday ? r.streak + 1 : 1;
    r.lastDay = today;
  }
  const previous = r.best[gameId] || 0;
  if (stars > previous) { r.totalStars += stars - previous; r.best[gameId] = stars; }
  r.types[type] = true;
  const earned = BADGES.filter(b => !r.badges.includes(b.id) && b.test(r)).map(b => b.id);
  r.badges.push(...earned);
  try { storage.setItem(REWARD_KEY, JSON.stringify(r)); } catch {}
  return { rewards: r, newBadges: BADGES.filter(b => earned.includes(b.id)) };
}

// ---------------- DOM helpers ----------------
function el(tag, props = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children) if (c != null) n.append(c);
  return n;
}
function beep(ok) {
  try {
    const ctx = beep.ctx || (beep.ctx = new AudioContext());
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = ok ? 660 : 200; g.gain.value = 0.06;
    o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + (ok ? 0.12 : 0.2));
  } catch {}
}

function finish(root, spec, result, opts) {
  const stars = starsFor(result.correct, result.total, result.mistakes);
  const { rewards, newBadges } = recordResult(spec.id || spec.type, spec.type, stars);
  const box = el('div', { class: 'game-finish', role: 'status' },
    el('p', { class: 'game-stars', 'aria-label': stars + ' من 3 نجوم' }, '★'.repeat(stars) + '☆'.repeat(3 - stars)),
    el('p', {}, 'النتيجة: ' + result.correct + ' من ' + result.total),
    el('p', { class: 'muted' }, 'مجموع نجومك: ' + rewards.totalStars + ' · أيام متتالية: ' + rewards.streak));
  for (const b of newBadges) box.append(el('p', { class: 'game-badge' }, '🏅 وسام جديد: ' + b.ar));
  box.append(el('button', { type: 'button', class: 'game-btn primary', onclick: () => mountGame(root, spec, opts) }, 'العب مرة أخرى'));
  root.append(box);
  opts.onFinish?.({ ...result, stars });
}

function header(root, title, instructions) {
  root.replaceChildren(el('h3', { class: 'game-title' }, title), el('p', { class: 'game-instructions' }, instructions));
  const bar = el('div', { class: 'game-bar' });
  root.append(bar);
  return bar;
}
function timer(bar, seconds, onEnd) {
  if (!seconds) return { stop() {} };
  const t = el('span', { class: 'game-timer' }, '⏱ ' + seconds);
  bar.append(t);
  let left = seconds;
  const id = setInterval(() => { left--; t.textContent = '⏱ ' + left; if (left <= 0) { clearInterval(id); onEnd(); } }, 1000);
  return { stop() { clearInterval(id); } };
}

// ---------------- Games ----------------
function memory(root, spec, opts) {
  header(root, spec.title || 'بطاقات الذاكرة', spec.instructions || 'اقلب بطاقتين متطابقتين.');
  const pairs = spec.pairs.slice(0, 8);
  const cards = shuffle(pairs.flatMap(([a, b], i) => [{ face: a, pair: i }, { face: b, pair: i }]));
  const grid = el('div', { class: 'memory-grid' });
  let open = [], found = 0, tries = 0, busy = false;
  for (const card of cards) {
    const btn = el('button', { type: 'button', class: 'memory-card', 'aria-label': 'بطاقة مقلوبة' }, el('span', {}, card.face));
    btn.onclick = () => {
      if (busy || btn.classList.contains('open')) return;
      btn.classList.add('open'); btn.setAttribute('aria-label', card.face); open.push({ btn, card });
      if (open.length < 2) return;
      tries++;
      const [x, y] = open; open = [];
      if (x.card.pair === y.card.pair) {
        x.btn.classList.add('done'); y.btn.classList.add('done'); found++; beep(true);
        opts.onAttempt?.(true);
        if (found === pairs.length) finish(root, spec, { correct: pairs.length, total: pairs.length, mistakes: tries - pairs.length }, opts);
      } else {
        busy = true; beep(false); opts.onAttempt?.(false);
        setTimeout(() => { for (const o of [x, y]) { o.btn.classList.remove('open'); o.btn.setAttribute('aria-label', 'بطاقة مقلوبة'); } busy = false; }, 800);
      }
    };
    grid.append(btn);
  }
  root.append(grid);
}

function buildWord(root, spec, opts) {
  const bar = header(root, spec.title || 'ركّب الكلمة', spec.instructions || 'اضغط الحروف بالترتيب الصحيح لتكوين الكلمة.');
  const words = shuffle(spec.words).slice(0, spec.rounds || 6);
  let index = 0, correct = 0, mistakes = 0, ended = false;
  const stage = el('div', { class: 'build-stage' });
  root.append(stage);
  const clock = timer(bar, spec.seconds, () => { ended = true; finish(root, spec, { correct, total: words.length, mistakes }, opts); });
  const progress = el('span', { class: 'game-progress' });
  bar.append(progress);
  function round() {
    if (ended) return;
    if (index >= words.length) { clock.stop(); return finish(root, spec, { correct, total: words.length, mistakes }, opts); }
    progress.textContent = (index + 1) + ' / ' + words.length;
    const target = graphemes(words[index].word);
    const slots = el('div', { class: 'build-slots' });
    const filled = [];
    for (let i = 0; i < target.length; i++) slots.append(el('span', { class: 'build-slot' }, ' '));
    const tiles = el('div', { class: 'build-tiles' });
    let wrongHere = 0;
    for (const g of shuffle(target)) {
      const tile = el('button', { type: 'button', class: 'build-tile' }, g);
      tile.onclick = () => {
        if (tile.disabled) return;
        if (g === target[filled.length]) {
          slots.children[filled.length].textContent = g; slots.children[filled.length].classList.add('ok');
          filled.push(g); tile.disabled = true; beep(true);
          if (filled.length === target.length) {
            if (!wrongHere) correct++;
            opts.onAttempt?.(!wrongHere);
            stage.append(el('p', { class: 'build-done' }, '✔ ' + words[index].word));
            index++; setTimeout(round, 700);
          }
        } else { wrongHere++; mistakes++; tile.classList.add('shake'); beep(false); setTimeout(() => tile.classList.remove('shake'), 400); }
      };
      tiles.append(tile);
    }
    const word = words[index].word;
    const listen = spec.speak ? el('button', { type: 'button', class: 'build-listen', 'aria-label': 'استمع', onclick: e => import('./voice.js').then(v => v.speak(word, e.currentTarget)).catch(() => {}) }, '🔊 استمع') : '';
    stage.replaceChildren(words[index].hint ? el('p', { class: 'muted build-hint' }, words[index].hint) : '', listen, slots, tiles);
  }
  round();
}

function catchLetter(root, spec, opts) {
  const bar = header(root, spec.title || 'صيد الحروف', spec.instructions || ('اضغط كل حرف «' + spec.target + '» قبل أن يختفي.'));
  const grid = el('div', { class: 'catch-grid' });
  const score = el('span', { class: 'game-progress' }, '0');
  bar.append(score);
  root.append(grid);
  let hits = 0, misses = 0, shown = 0, ended = false;
  const cells = Array.from({ length: spec.cells || 12 }, () => {
    const b = el('button', { type: 'button', class: 'catch-cell' }, '');
    b.onclick = () => {
      if (ended || !b.textContent) return;
      if (b.dataset.target === '1') { hits++; b.classList.add('hit'); beep(true); opts.onAttempt?.(true); }
      else { misses++; b.classList.add('miss'); beep(false); opts.onAttempt?.(false); }
      b.textContent = ''; b.dataset.target = '0';
      score.textContent = String(hits);
    };
    grid.append(b); return b;
  });
  function wave() {
    for (const c of cells) { c.classList.remove('hit', 'miss'); c.textContent = ''; c.dataset.target = '0'; }
    const picks = shuffle(cells).slice(0, Math.ceil(cells.length / 2));
    picks.forEach((c, i) => {
      const isTarget = i < 2 || Math.random() < 0.25;
      c.textContent = isTarget ? spec.target : shuffle(spec.pool.filter(x => x !== spec.target))[0];
      c.dataset.target = isTarget ? '1' : '0';
      if (isTarget) shown++;
    });
  }
  wave();
  const id = setInterval(wave, spec.interval || 1800);
  timer(bar, spec.seconds || 30, () => {
    ended = true; clearInterval(id);
    finish(root, spec, { correct: hits, total: Math.max(shown, 1), mistakes: misses }, opts);
  });
}

function sortGroups(root, spec, opts) {
  const bar = header(root, spec.title || 'صنّف', spec.instructions || 'ضع كل بطاقة في مجموعتها الصحيحة.');
  const items = shuffle(spec.groups.flatMap((g, gi) => g.items.map(item => ({ item, gi })))).slice(0, spec.rounds || 10);
  let index = 0, correct = 0, mistakes = 0, ended = false;
  const card = el('div', { class: 'sort-card' });
  const bins = el('div', { class: 'sort-bins' });
  const progress = el('span', { class: 'game-progress' });
  bar.append(progress);
  const clock = timer(bar, spec.seconds, () => { ended = true; finish(root, spec, { correct, total: items.length, mistakes }, opts); });
  let firstTry = true;
  spec.groups.forEach((g, gi) => bins.append(el('button', { type: 'button', class: 'sort-bin', onclick: () => choose(gi) }, g.label)));
  root.append(card, bins);
  function show() {
    if (ended) return;
    if (index >= items.length) { clock.stop(); return finish(root, spec, { correct, total: items.length, mistakes }, opts); }
    progress.textContent = (index + 1) + ' / ' + items.length;
    card.textContent = items[index].item; firstTry = true;
  }
  function choose(gi) {
    if (ended || index >= items.length) return;
    if (gi === items[index].gi) {
      if (firstTry) correct++;
      opts.onAttempt?.(firstTry); beep(true); card.classList.add('ok');
      setTimeout(() => { card.classList.remove('ok'); index++; show(); }, 350);
    } else { firstTry = false; mistakes++; beep(false); card.classList.add('shake'); setTimeout(() => card.classList.remove('shake'), 400); }
  }
  show();
}

function conjugate(root, spec, opts) {
  const tenses = spec.tenses || ['past'];
  const bar = header(root, spec.title || 'صرّف الفعل', spec.instructions || 'اختر الصيغة الصحيحة للفعل مع الضمير.');
  const verbs = spec.verbs ? VERBS.filter(v => spec.verbs.includes(v.root)) : VERBS;
  const rounds = spec.rounds || 10;
  let index = 0, correct = 0, mistakes = 0, ended = false;
  const stage = el('div', { class: 'conj-stage' });
  const progress = el('span', { class: 'game-progress' });
  bar.append(progress);
  root.append(stage);
  const clock = timer(bar, spec.seconds, () => { ended = true; finish(root, spec, { correct, total: rounds, mistakes }, opts); });
  function round() {
    if (ended) return;
    if (index >= rounds) { clock.stop(); return finish(root, spec, { correct, total: rounds, mistakes }, opts); }
    progress.textContent = (index + 1) + ' / ' + rounds;
    const verb = shuffle(verbs)[0];
    const tense = shuffle(tenses)[0];
    const pool = tense === 'imperative' ? IMPERATIVE_PRONOUNS : PRONOUNS.map(p => p.id);
    const q = conjugationQuestion(verb, tense, shuffle(pool)[0]);
    let firstTry = true;
    const options = el('div', { class: 'conj-options' });
    for (const option of q.options) {
      options.append(el('button', { type: 'button', class: 'conj-option', onclick: e => {
        if (option === q.answer) {
          if (firstTry) correct++;
          opts.onAttempt?.(firstTry); beep(true); e.currentTarget.classList.add('ok');
          index++; setTimeout(round, 500);
        } else { firstTry = false; mistakes++; beep(false); e.currentTarget.classList.add('miss'); e.currentTarget.disabled = true; }
      } }, option));
    }
    stage.replaceChildren(
      el('p', { class: 'conj-verb' }, q.verb + ' — ' + q.present),
      el('p', { class: 'conj-ask' }, TENSES[tense] + ' مع «' + q.pronoun + '»'),
      options);
  }
  round();
}

const GAMES = { memory, buildWord, catchLetter, sortGroups, conjugate };
export const GAME_TYPES = Object.keys(GAMES);

export function mountGame(root, spec, opts = {}) {
  const game = GAMES[spec.type];
  if (!game) { root.replaceChildren(el('p', {}, 'هذه اللعبة غير متاحة بعد.')); return; }
  root.classList.add('game', opts.child ? 'game-child' : 'game-adult');
  game(root, spec, opts);
}
