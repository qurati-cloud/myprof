import { compareWords } from './recall.mjs';

const day = 86400000;
const storageKey = 'academy-reading-recall-v1';
const practice = {
  adult: [
    {id:'adult-class',lessonId:'ar-adult-01-u13-l01',text:'فَتَحْتُ الدَّفْتَرَ. كَتَبْتُ كَلِمَةً.',meaning:'ماذا كتب المتكلّم؟',application:'سمِّ شيئًا كتبته اليوم في جملة من تأليفك.'},
    {id:'adult-meeting',lessonId:'ar-adult-01-u16-l02',text:'سَأَصِلُ السَّاعَةَ الثَّالِثَةَ.',meaning:'متى يصل المتكلّم؟',application:'اتفق شفهيًا مع زميلك على موعد مختلف، ثم اكتب الموعد.'},
    {id:'adult-shop',lessonId:'ar-adult-01-u17-l01',text:'أُرِيدُ دَفْتَرًا صَغِيرًا.',meaning:'ما الغرض المطلوب؟',application:'اطلب شفهيًا غرضًا آخر، ثم اكتب الطلب.'},
  ],
  child: [
    {id:'child-class',lessonId:'ar-child-01-u15-l03',text:'الْكِتَابُ عَلَى الطَّاوِلَةِ.',meaning:'أَيْنَ الْكِتَابُ؟',application:'ضَعْ قَلَمَكَ قُرْبَ الْكِتَابِ وَقُلْ أَيْنَ هُوَ.'},
    {id:'child-home',lessonId:'ar-child-01-u17-l01',text:'حِذَائِي قُرْبَ الْبَابِ.',meaning:'أَيْنَ الْحِذَاءُ؟',application:'اِخْتَرْ شَيْئًا فِي غُرْفَتِكَ. قُلْ أَيْنَ هُوَ ثُمَّ اُكْتُبْ جُمْلَةً.'},
    {id:'child-garden',lessonId:'ar-child-01-u18-l02',text:'رَأَتْ حَبِيبَةُ عُصْفُورًا.',meaning:'مَاذَا رَأَتْ حَبِيبَةُ؟',application:'قُلْ مَاذَا رَأَيْتَ فِي الْحَدِيقَةِ، ثُمَّ اُكْتُبْ جُمْلَةً.'},
  ],
};

function el(tag,text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function savedPractice() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved;
  } catch {}
  return {};
}

function stripPunctuation(value) {
  return value.replace(/[.،؛!?؟]/gu,' ');
}

export function mountReadingPractice(root, track, label, openLesson) {
  const cards = practice[track];
  root.replaceChildren();
  const scores = savedPractice();
  const format = new Intl.DateTimeFormat(undefined,{dateStyle:'medium'});
  const schedule = el('p','');
  schedule.setAttribute('role','status');
  root.append(schedule);
  function showSchedule() {
    const count = cards.filter(card => (scores[card.id]?.due ?? Infinity) <= Date.now()).length;
    schedule.textContent = label('بطاقات حان وقت مراجعتها') + ' · ' + count;
  }
  showSchedule();
  const orderedCards = [...cards].sort((a,b) =>
    (scores[a.id]?.due ?? Infinity) - (scores[b.id]?.due ?? Infinity));
  for (const card of orderedCards) {
    const panel = el('details','');
    panel.append(el('summary',card.text));
    // Hide the sentence in the summary during recall as well.
    const sample = el('p',card.text);
    const cover = el('button',label('أخفِ النص للاستظهار'));
    cover.type = 'button';
    const answer = el('textarea','');
    answer.rows = 2;
    answer.maxLength = 300;
    answer.setAttribute('aria-label',label('اكتب من حفظك'));
    answer.placeholder = label('اكتب من حفظك');
    answer.disabled = true;
    const check = el('button',label('تحقق من الحفظ الكتابي'));
    check.type = 'button';
    check.disabled = true;
    const status = el('p','');
    status.setAttribute('role','status');
    const due = el('p','');
    function showDue() {
      const next = scores[card.id]?.due;
      due.textContent = Number.isFinite(next)
        ? label(next <= Date.now() ? 'حان وقت المراجعة' : 'المراجعة التالية') + ' · ' + format.format(next)
        : label('مراجعة جديدة');
    }
    showDue();
    cover.setAttribute('aria-pressed','false');
    function showSample(visible) {
      sample.hidden = !visible;
      answer.disabled = visible;
      check.disabled = visible;
      cover.textContent = label(visible ? 'أخفِ النص للاستظهار' : 'أظهر النص');
      cover.setAttribute('aria-pressed',String(!visible));
      panel.querySelector('summary').textContent = visible ? card.text : label('بطاقة الحفظ');
    }
    cover.onclick = () => {
      showSample(sample.hidden);
      if (sample.hidden) answer.focus();
    };
    check.onclick = () => {
      if (!sample.hidden || !answer.value.trim()) return;
      const result = compareWords(stripPunctuation(card.text),stripPunctuation(answer.value));
      const correct = !result.extra.length && result.words.every(word => word.state === 'correct');
      const previous = scores[card.id];
      const earlyReview = correct && previous?.streak > 0 && previous.due > Date.now();
      const streak = correct ? (Number.isInteger(previous?.streak) ? previous.streak : 0) + 1 : 0;
      if (!earlyReview) scores[card.id] = {streak,due:Date.now() + (correct ? day * Math.min(30,2 ** (streak-1)) : 600000)};
      try { localStorage.setItem(storageKey,JSON.stringify(scores)); } catch {}
      status.textContent = label(correct ? 'طابق النص في الاستظهار الكتابي' : 'راجع النص ثم حاول مرة أخرى');
      answer.value = '';
      showSample(true);
      showDue();
      showSchedule();
    };
    const related = el('button',label('افتح الدرس المرتبط'));
    related.type = 'button';
    related.onclick = () => openLesson(card.lessonId);
    panel.append(sample,cover,answer,check,status,due,el('p',card.meaning),el('p',card.application),related);
    root.append(panel);
  }
}
