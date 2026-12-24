// Games arena: builds practice games from the published, approved curriculum only.
import { mountGame, loadRewards, BADGES, graphemes, shuffle } from './games.mjs?v=20261223-book2';

const $ = id => document.getElementById(id);

// Letter facts already taught in the published reading units.
export const ALPHABET = ['ا','ب','ت','ث','ج','ح','خ','د','ذ','ر','ز','س','ش','ص','ض','ط','ظ','ع','غ','ف','ق','ك','ل','م','ن','ه','و','ي'];
export const DOTS_ABOVE = ['ت','ث','خ','ذ','ز','ش','ض','ظ','غ','ف','ق','ن'];
export const DOTS_BELOW = ['ب','ج','ي'];
export const NO_DOTS = ['ا','ح','د','ر','س','ص','ط','ع','ك','ل','م','ه','و'];
export const SUN_LETTERS = ['ت','ث','د','ذ','ر','ز','س','ش','ص','ض','ط','ظ','ل','ن'];
export const MOON_LETTERS = ['أ','ب','ج','ح','خ','ع','غ','ف','ق','ك','م','ه','و','ي'];
const NON_CONNECTORS = new Set(['ا','د','ذ','ر','ز','و']);

// Vocalised words that are accepted answers in published lessons. Answer options are not
// used: they include deliberate wrong forms (e.g. a missing shadda) for vocalisation drills.
export function publishedWords(curriculum, track) {
  const words = new Set();
  for (const lesson of curriculum.lessons || []) {
    if (lesson.reviewStatus !== 'approved' || lesson.published !== true) continue;
    if (track && lesson.track !== track) continue;
    for (const block of lesson.blocks || []) {
      for (const item of block.spec?.answers || []) {
        const text = String(item).trim();
        if (/^[\p{Script=Arabic}\p{M}]+$/u.test(text) && /\p{M}/u.test(text)) {
          const base = graphemes(text);
          if (base.length >= 3 && base.length <= 6) words.add(text);
        }
      }
    }
  }
  return [...words];
}

export function arenaGames(curriculum) {
  const adultWords = publishedWords(curriculum, 'adult');
  const childWords = publishedWords(curriculum, 'child');
  const connectors = ALPHABET.filter(l => !NON_CONNECTORS.has(l));
  return {
    child: [
      { id: 'child-catch', type: 'catchLetter', title: 'صيد الحروف', target: shuffle(['ب','ت','ث','ج','ح','خ'])[0], pool: ALPHABET.slice(0, 12), seconds: 30, emoji: '🎯' },
      { id: 'child-memory-forms', type: 'memory', title: 'بطاقات الذاكرة: الحرف وشكله في أول الكلمة', instructions: 'طابق الحرف مع شكله في أول الكلمة.', pairs: shuffle(connectors).slice(0, 6).map(l => [l, l + 'ـ']), emoji: '🧠' },
      { id: 'child-dots', type: 'sortGroups', title: 'أين النقاط؟', instructions: 'هل نقاط الحرف فوقه أم تحته أم لا نقاط له؟', groups: [{ label: 'فوق ⬆️', items: DOTS_ABOVE }, { label: 'تحت ⬇️', items: DOTS_BELOW }, { label: 'بلا نقاط ⭕', items: NO_DOTS }], rounds: 10, emoji: '🔵' },
      childWords.length ? { id: 'child-build', type: 'buildWord', title: 'ركّب الكلمة', words: childWords.map(word => ({ word })), rounds: 5, emoji: '🧩' } : null
    ].filter(Boolean),
    adult: [
      { id: 'adult-conj-past', type: 'conjugate', title: 'تحدّي تصريف الماضي', tenses: ['past'], rounds: 10, seconds: 90, emoji: '⚡' },
      { id: 'adult-conj-all', type: 'conjugate', title: 'تحدّي الماضي والمضارع والأمر', tenses: ['past', 'present', 'imperative'], rounds: 12, seconds: 120, emoji: '🔥' },
      adultWords.length ? { id: 'adult-build', type: 'buildWord', title: 'ركّب الكلمة بسرعة', words: adultWords.map(word => ({ word })), rounds: 8, seconds: 75, emoji: '🧩' } : null,
      { id: 'adult-sun-moon', type: 'sortGroups', title: 'الحروف الشمسية والقمرية', instructions: 'هل تُنطق اللام قبل هذا الحرف (قمرية) أم تُدغم (شمسية)؟', groups: [{ label: 'شمسية ☀️', items: SUN_LETTERS }, { label: 'قمرية 🌙', items: MOON_LETTERS }], rounds: 14, seconds: 60, emoji: '☀️ 🌙' },
      { id: 'adult-memory-forms', type: 'memory', title: 'ذاكرة أشكال الحروف', pairs: shuffle(connectors).slice(0, 8).map(l => [l, l + 'ـ']), emoji: '🧠' }
    ].filter(Boolean)
  };
}

async function start() {
  const curriculum = await fetch('./curriculum.json?v=20261224-child3', { cache: 'no-store' }).then(r => r.json());
  const games = arenaGames(curriculum);
  const params = new URLSearchParams(location.search);
  let track = params.get('track') === 'adult' ? 'adult' : params.get('track') === 'child' ? 'child' : (localStorage.getItem('academy-track') === 'adult' ? 'adult' : 'child');

  function renderRewards() {
    const r = loadRewards();
    $('rewards').replaceChildren(
      Object.assign(document.createElement('span'), { textContent: '★ ' + r.totalStars }),
      Object.assign(document.createElement('span'), { textContent: '🔥 ' + r.streak + ' يوم' }),
      Object.assign(document.createElement('span'), { textContent: '🏅 ' + r.badges.length + ' / ' + BADGES.length }));
  }
  function renderList() {
    for (const b of document.querySelectorAll('[data-track]')) b.setAttribute('aria-pressed', String(b.dataset.track === track));
    document.body.classList.toggle('kids', track === 'child');
    const list = $('gameList'); list.replaceChildren();
    const best = loadRewards().best;
    for (const g of games[track]) {
      const card = document.createElement('button');
      card.type = 'button'; card.className = 'game-card';
      const stars = best[g.id] || 0;
      card.innerHTML = '<span class="game-emoji" aria-hidden="true"></span><span class="game-name"></span><span class="game-best"></span>';
      card.children[0].textContent = g.emoji;
      card.children[1].textContent = g.title;
      card.children[2].textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars) + (g.seconds ? ' · ⏱ ' + g.seconds + ' ث' : '');
      card.onclick = () => open(g);
      list.append(card);
    }
    $('gameList').hidden = false; $('play').hidden = true; $('back').hidden = true;
    renderRewards();
  }
  function open(g) {
    $('gameList').hidden = true; $('back').hidden = false; $('play').hidden = false;
    // Refresh randomised content (target letter, pairs) on each opening.
    const fresh = arenaGames(curriculum)[track].find(x => x.id === g.id) || g;
    mountGame($('play'), fresh, { child: track === 'child', onFinish: renderRewards });
  }
  for (const b of document.querySelectorAll('[data-track]')) b.onclick = () => { track = b.dataset.track; try { localStorage.setItem('academy-track', track); } catch {} renderList(); };
  $('back').onclick = renderList;
  renderList();
}

if (typeof document !== 'undefined' && document.getElementById('gameList')) start().catch(err => { document.getElementById('gameList').textContent = 'تعذّر تحميل الألعاب: ' + err.message; });
