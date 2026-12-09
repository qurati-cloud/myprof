// Conjugation engine for sound (سالم) trilateral Arabic verbs, form I, active voice.
// Deterministic and deliberately narrow: verbs with a weak letter, a hamza, a doubled
// root or a final ت/ن (assimilation in writing) are rejected rather than conjugated wrongly.

const FATHA = 'َ', DAMMA = 'ُ', KASRA = 'ِ', SUKUN = 'ْ';
const VOWEL = { a: FATHA, u: DAMMA, i: KASRA };

export const PRONOUNS = [
  { id: 'ana', ar: 'أنا' },
  { id: 'nahnu', ar: 'نحن' },
  { id: 'anta', ar: 'أنتَ' },
  { id: 'anti', ar: 'أنتِ' },
  { id: 'antuma', ar: 'أنتما' },
  { id: 'antum', ar: 'أنتم' },
  { id: 'antunna', ar: 'أنتنّ' },
  { id: 'huwa', ar: 'هو' },
  { id: 'hiya', ar: 'هي' },
  { id: 'huma_m', ar: 'هما (للمذكر)' },
  { id: 'huma_f', ar: 'هما (للمؤنث)' },
  { id: 'hum', ar: 'هم' },
  { id: 'hunna', ar: 'هنّ' }
];
export const IMPERATIVE_PRONOUNS = ['anta', 'anti', 'antuma', 'antum', 'antunna'];

// Verbs taken from the published lessons plus common verbs of adult levels 2–3.
// past/present middle vowels follow the standard dictionary forms (e.g. كَتَبَ يَكْتُبُ).
export const VERBS = [
  { root: 'كتب', past: 'a', present: 'u', meaning: 'to write' },
  { root: 'درس', past: 'a', present: 'u', meaning: 'to study' },
  { root: 'نزل', past: 'a', present: 'i', meaning: 'to go down' },
  { root: 'قعد', past: 'a', present: 'u', meaning: 'to sit' },
  { root: 'صبر', past: 'a', present: 'i', meaning: 'to be patient' },
  { root: 'عبر', past: 'a', present: 'u', meaning: 'to cross' },
  { root: 'غرس', past: 'a', present: 'i', meaning: 'to plant' },
  { root: 'بحث', past: 'a', present: 'a', meaning: 'to search' },
  { root: 'سبح', past: 'a', present: 'a', meaning: 'to swim' },
  { root: 'ذهب', past: 'a', present: 'a', meaning: 'to go' },
  { root: 'جلس', past: 'a', present: 'i', meaning: 'to sit down' },
  { root: 'فتح', past: 'a', present: 'a', meaning: 'to open' },
  { root: 'شرب', past: 'i', present: 'a', meaning: 'to drink' },
  { root: 'فهم', past: 'i', present: 'a', meaning: 'to understand' },
  { root: 'عمل', past: 'i', present: 'a', meaning: 'to work' },
  { root: 'لعب', past: 'i', present: 'a', meaning: 'to play' },
  { root: 'سمع', past: 'i', present: 'a', meaning: 'to hear' },
  { root: 'رسم', past: 'a', present: 'u', meaning: 'to draw' },
  { root: 'خرج', past: 'a', present: 'u', meaning: 'to go out' },
  { root: 'دخل', past: 'a', present: 'u', meaning: 'to enter' },
  { root: 'حمل', past: 'a', present: 'i', meaning: 'to carry' },
  { root: 'عرف', past: 'a', present: 'i', meaning: 'to know' },
  { root: 'ضرب', past: 'a', present: 'i', meaning: 'to strike' },
  { root: 'نصر', past: 'a', present: 'u', meaning: 'to help' },
  { root: 'شكر', past: 'a', present: 'u', meaning: 'to thank' },
  { root: 'غسل', past: 'a', present: 'i', meaning: 'to wash' },
  { root: 'رجع', past: 'a', present: 'i', meaning: 'to return' }
];

const WEAK = new Set(['ا', 'و', 'ي', 'ى', 'ء', 'أ', 'إ', 'ؤ', 'ئ', 'آ']);

export function isSoundRoot(root) {
  const letters = [...String(root)];
  if (letters.length !== 3 || !letters.every(c => /\p{Script=Arabic}/u.test(c))) return false;
  if (letters.some(c => WEAK.has(c))) return false;
  if (letters[1] === letters[2]) return false; // doubled (مضعّف)
  if (letters[2] === 'ت' || letters[2] === 'ن') return false; // written assimilation with suffixes
  return true;
}

function check(verb) {
  if (!verb || !isSoundRoot(verb.root) || !VOWEL[verb.past] || !VOWEL[verb.present]) {
    throw new Error('Only sound trilateral verbs with known vowels are supported');
  }
  return [...verb.root];
}

export function pastStem(verb) {
  const [f, c, l] = check(verb);
  return f + FATHA + c + VOWEL[verb.past] + l;
}

export function conjugatePast(verb) {
  const s = pastStem(verb);
  return {
    huwa: s + FATHA, huma_m: s + FATHA + 'ا', hum: s + DAMMA + 'وا',
    hiya: s + FATHA + 'ت' + SUKUN, huma_f: s + FATHA + 'تَا', hunna: s + SUKUN + 'نَ',
    anta: s + SUKUN + 'تَ', antuma: s + SUKUN + 'تُمَا', antum: s + SUKUN + 'تُمْ',
    anti: s + SUKUN + 'تِ', antunna: s + SUKUN + 'تُنَّ',
    ana: s + SUKUN + 'تُ', nahnu: s + SUKUN + 'نَا'
  };
}

export function conjugatePresent(verb) {
  const [f, c, l] = check(verb);
  const core = f + SUKUN + c + VOWEL[verb.present] + l;
  const p = prefix => prefix + core;
  return {
    huwa: p('يَ') + DAMMA, huma_m: p('يَ') + FATHA + 'انِ', hum: p('يَ') + DAMMA + 'ونَ',
    hiya: p('تَ') + DAMMA, huma_f: p('تَ') + FATHA + 'انِ', hunna: p('يَ') + SUKUN + 'نَ',
    anta: p('تَ') + DAMMA, antuma: p('تَ') + FATHA + 'انِ', antum: p('تَ') + DAMMA + 'ونَ',
    anti: p('تَ') + KASRA + 'ينَ', antunna: p('تَ') + SUKUN + 'نَ',
    ana: p('أَ') + DAMMA, nahnu: p('نَ') + DAMMA
  };
}

export function conjugateImperative(verb) {
  const [f, c, l] = check(verb);
  const hamza = verb.present === 'u' ? 'اُ' : 'اِ';
  const core = hamza + f + SUKUN + c + VOWEL[verb.present] + l;
  return {
    anta: core + SUKUN, anti: core + KASRA + 'ي', antuma: core + FATHA + 'ا',
    antum: core + DAMMA + 'وا', antunna: core + SUKUN + 'نَ'
  };
}

export function conjugate(verb, tense) {
  if (tense === 'past') return conjugatePast(verb);
  if (tense === 'present') return conjugatePresent(verb);
  if (tense === 'imperative') return conjugateImperative(verb);
  throw new Error('Unknown tense');
}

export const TENSES = { past: 'الماضي', present: 'المضارع', imperative: 'الأمر' };

// Build one multiple-choice question: the correct form plus distractors from the same table.
export function conjugationQuestion(verb, tense, pronounId, random = Math.random, size = 4) {
  const table = conjugate(verb, tense);
  const answer = table[pronounId];
  if (!answer) throw new Error('Pronoun not valid for this tense');
  const others = [...new Set(Object.values(table).filter(v => v !== answer))];
  for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
  const options = [answer, ...others.slice(0, size - 1)];
  for (let i = options.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [options[i], options[j]] = [options[j], options[i]]; }
  const pronoun = PRONOUNS.find(p => p.id === pronounId);
  return { verb: pastStem(verb) + FATHA, present: conjugatePresent(verb).huwa, tense, pronoun: pronoun.ar, answer, options };
}
