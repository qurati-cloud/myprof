import { mountReadingAttempt } from './reading-attempt.js?v=20261205-auto-step';
import { mountReadingFinish } from './reading-finish.js?v=20261203-writing-draft';
import { mountReadingPractice } from './reading-practice.js?v=20261203-related-lesson';
import { beginnerUi, beginnerBlocks, extraLessonHints, helpLanguages, helpIndexes } from './beginner-help.js?v=20261205-feedback';
import { beginnerLevelHelp } from './beginner-level-help.js?v=20261205-translated-titles';
import { beginnerContentHelp } from './beginner-content-help.js?v=20261205-content-u8-adult-u9-u10';
import { adultLevel2Ui, adultLevel2ContentHelp } from './adult-level2-help.js?v=20261223-simple';
import { adultLevel3Ui } from './adult-level3-help.js?v=20261223-book5';
import { adultLevel4Ui } from './adult-level4-help.js?v=20261223-book5';
import { adultLevel5Ui } from './adult-level5-help.js?v=20261223-book5';
import { adultLevel6Ui } from './adult-level6-help.js?v=20261224-book6';
import { childUi } from './child-help.js?v=20261224-child2';
import { preferReviewedTranslation } from './translation-display.mjs';
Object.assign(beginnerUi, adultLevel2Ui, adultLevel3Ui, adultLevel4Ui, adultLevel5Ui, adultLevel6Ui, childUi);
Object.assign(beginnerContentHelp, adultLevel2ContentHelp);
Object.assign(beginnerUi, beginnerLevelHelp);
import { mountUnitAssessment } from './unit-assessment.js?v=20261223-simple';
import { renderLessonBlock, mountRecordingPlayer } from './studio-lesson.js?v=20261223-simple';
import{attachVoices}from './voice.js?v=20261223-help';import{mountTutors}from './tutor.js?v=20261210-app';import{mountExercise}from './exercises.js?v=20261223-simple';import{dueReviews,skillReport,recordAttempt}from './progress.mjs';const $=id=>document.getElementById(id);const cfg=await fetch('./curriculum.json?v=20261224-child2',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('تعذر تحميل المنهج');return r.json()});for (const lesson of cfg.lessons.filter(item => item.track==='adult' && item.level===2)) for (const block of lesson.blocks || []) if (block.spec?.prompt && adultLevel2ContentHelp[lesson.id]?.[block.id]) beginnerUi[block.spec.prompt] = adultLevel2ContentHelp[lesson.id][block.id];
const published=cfg.lessons.filter(l=>l.reviewStatus==='approved'&&l.published===true);
const audioOrigin = 'https://myprof-ai-api.quraaty.workers.dev';
const recordingsPromise = (async () => {
  try {
    const response = await fetch(audioOrigin + '/api/academy/audio',{signal:AbortSignal.timeout(2500)});
    if (response.ok) {
      const {files} = await response.json();
      if (Array.isArray(files)) return new Set(files);
    }
  } catch {
    // Readable lessons remain available when audio storage is unreachable.
  }
  return new Set();
})();
const overrides=new Map();
const overridesPromise = fetch('https://myprof-ai-api.quraaty.workers.dev/api/academy/lesson-edits',{signal:AbortSignal.timeout(3000)})
  .then(async response => response.ok ? response.json() : null)
  .then(data => { if(Array.isArray(data?.edits)) for (const edit of data.edits) if(edit && typeof edit.id==='string' && (Array.isArray(edit.blocks)||edit.translations)) overrides.set(edit.id,edit); })
  .catch(() => {}); // A network problem leaves the last GitHub Pages edition available.
const bundledAudio = './audio-synth-v1/';
const bundledRecordingsPromise = fetch(bundledAudio + 'files.json',{signal:AbortSignal.timeout(2500)})
  .then(response => response.ok ? response.json() : [])
  .then(files => new Set(Array.isArray(files) ? files : []))
  .catch(() => new Set());
const liveRecordings=new Set();
const bundledRecordings=new Set();
Promise.all([recordingsPromise,bundledRecordingsPromise]).then(([live,bundled])=>{
  live.forEach(file=>liveRecordings.add(file));
  bundled.forEach(file=>bundledRecordings.add(file));
  if(activeLesson) open(activeLesson,false);
}).catch(()=>{});
const supportedHelp = helpLanguages;
const help = $('help-language');
const browserLanguage = navigator.language.split('-')[0];
const entryParams = new URLSearchParams(location.search);
let preferredHelp;
let preferredTrack;
try { preferredTrack = localStorage.getItem('academy-track'); } catch {}
const requestedTrack = entryParams.get('track') || preferredTrack;
if (['adult','child'].includes(requestedTrack)) $('track').value = requestedTrack;
try { preferredHelp = localStorage.getItem('academy-language'); } catch {}
const requestedHelp = entryParams.get('help');
if (Object.hasOwn(supportedHelp, requestedHelp)) preferredHelp = requestedHelp;
for (const [key,label] of Object.entries(supportedHelp)) help.add(new Option(label,key));
help.value = Object.hasOwn(supportedHelp,preferredHelp) ? preferredHelp
  : Object.hasOwn(supportedHelp,browserLanguage) ? browserLanguage : 'en';
function audioOriginLabel() { return translatedHelp(['AI-generated','Voix de synthèse','Voz sintética','Suara sintetik','Yapay ses']) || 'صوت مولّد'; }
function translatedHelp(pair) {
  return pair?.[helpIndexes[help.value]] || '';
}
function bilingual(ar,dynamic='') {
  const translation = dynamic || translatedHelp(beginnerUi[ar]);
  return translation ? ar + ' · ' + translation : ar;
}
function helpText(root,pair) {
  const translation = typeof pair==='string' ? pair : translatedHelp(pair);
  if (!translation) return;
  const line = document.createElement('p');
  line.className = 'translated-help';
  line.lang = help.value;
  line.dir = 'ltr';
  line.textContent = translation;
  root.append(line);
}
// Timing for the bundled voices only. Uploaded recordings may have different pauses.
const modelWordTimings = {
  a323: {
    text: 'هَذَا قَلَمٌ',
    m: [[0.303, 0.633], [0.705, 1.082]],
    f: [[0.262, 0.673], [0.767, 1.145]],
  },
};
const guidedTrial = new URLSearchParams(location.search).get('trial') === 'beginner';
const progressKey = guidedTrial ? 'academy-trial-progress' : 'academy-student-progress';
const autoAdvance = $('auto-advance');
try { autoAdvance.checked = localStorage.getItem('academy-auto-advance') !== 'off'; } catch {}
autoAdvance.addEventListener('change', () => {
  try { localStorage.setItem('academy-auto-advance',autoAdvance.checked ? 'on' : 'off'); } catch {}
});
let activeLesson;
let lessonLifetime;
let lessonOpener;
help.addEventListener('change',()=>{
  try { localStorage.setItem('academy-language',help.value); } catch {}
  const current = activeLesson;
  render();
  if (current) open(current,false);
});

function buildApproved(){return published.map(lesson=>{
  const edit=overrides.get(lesson.id);
  if (!edit) return lesson;
  const editedBlocks=Array.isArray(edit.blocks) ? lesson.blocks.map(block=>{
    const update=edit.blocks.find(item=>item?.id===block.id);
    if (update?.id!==block.id) return block;
    if (!block.spec) return {...block,content:update.content};
    const {translations,...spec}=block.spec;
    return {...block,hint:update.hint,spec:{
      ...spec,prompt:update.prompt,items:update.items,answers:update.answers,
      ...(update.prompt===block.spec.prompt && translations ? {translations} : {})
    }};
  }) : lesson.blocks;
  const sourceEdited=Array.isArray(edit.blocks);
  return {...lesson,...(sourceEdited ? {
    title:typeof edit.title==='string'&&edit.title.trim()?edit.title:lesson.title,
    image:edit.image??lesson.image,imageAlt:edit.imageAlt??lesson.imageAlt,blocks:editedBlocks,
  } : {}),translations:edit.translations||{}};
});}
let approved=buildApproved();
overridesPromise.then(()=>{
  const current=activeLesson;
  approved=buildApproved();
  render();
  if(current) open(approved.find(item=>item.id===current.id)||current,false);
});;let level=1;let state={};try{state=JSON.parse(localStorage.getItem(progressKey)||'{}')}catch{};function button(t,fn){const b=document.createElement('button');b.textContent=t;b.onclick=fn;return b}function p(root,t){const e=document.createElement('p');e.textContent=t;root.append(e)}function open(l,scroll=true,resumeActivity=false,syncUrl=true){
if (syncUrl && !guidedTrial) {
  const url = new URL(location.href);
  if (url.searchParams.get('lesson') !== l.id) {
    const alreadyInLesson = url.searchParams.has('lesson');
    url.searchParams.set('lesson',l.id);
    url.searchParams.set('track',l.track);
    if (alreadyInLesson) history.replaceState(history.state,'',url);
    else history.pushState(history.state,'',url);
  }
}
if(!activeLesson) lessonOpener=document.activeElement;activeLesson=l;
try { localStorage.setItem(progressKey + ':last:' + l.track, l.id); } catch {}
renderEntryActions();lessonLifetime?.abort();lessonLifetime=new AbortController();const root=$('lesson');$('student-dashboard').hidden=true;root.hidden=false;root.replaceChildren();$('academy-bottom-nav').hidden=true;document.body.classList.add('in-lesson');
const toolbar=document.createElement('div');
toolbar.className='lesson-toolbar';
toolbar.append(button(bilingual(guidedTrial ? 'العودة إلى مسار التجربة' : 'العودة إلى قائمة الدروس'),()=>closeLesson()));
const lessonTranslation=l.translations?.[help.value];
const useLessonTranslation=lessonTranslation?.status==='manual' ? lessonTranslation : null;
const heading=document.createElement('h2');
heading.id='lesson-title';
const staticTitle=translatedHelp(beginnerUi[l.title]);
const titleTranslation=preferReviewedTranslation({manual:lessonTranslation?.status==='manual'?lessonTranslation.title:'',curated:staticTitle});
heading.textContent=bilingual(l.title,titleTranslation);
toolbar.append(heading);
root.append(toolbar);
if(l.image){const image=document.createElement('img');image.src=l.image;image.alt=useLessonTranslation?.imageAlt||l.imageAlt;image.className='lesson-image';root.append(image)}
const original=published.find(item=>item.id===l.id);
const translations=beginnerBlocks[l.id] || beginnerContentHelp[l.id] || adultLevel2ContentHelp[l.id];
const liveIntro = 'للباء نقطة تحت الحرف، وللتاء نقطتان فوقه. العلامة الصغيرة المائلة فوق الحرف اسمها الفتحة. اقرأ بَ وتَ بصوت قصير.';
for(const [i,b] of (l.blocks||[]).entries()){const originalBlock=original?.blocks.find(item=>item.id===b.id);const localizedBlock=useLessonTranslation?.blocks?.find(item=>item.id===b.id);const staticPair=translations?.[b.id];const manual=lessonTranslation?.status==='manual';const s=document.createElement('section');s.className='lesson-step';s.dataset.activityId=b.id||String(i);s.dataset.activityType=b.type;s.dataset.speak=['reading','dialogue','animatedBoard'].includes(b.type)?(b.content||b.text||''):(b.spec?.prompt||'');root.append(s);if(b.spec){const wording=b.spec.prompt===originalBlock?.spec?.prompt && staticPair;
const staticPrompt=wording ? Object.fromEntries(Object.entries(helpIndexes).filter(([,i])=>wording[i]).map(([lang,i])=>[lang,wording[i]])) : {};
const curatedPrompt=translatedHelp(wording);
const promptTranslation=preferReviewedTranslation({manual:manual?localizedBlock?.prompt:'',curated:curatedPrompt});
const spec=promptTranslation ? {...b.spec,translations:{...b.spec.translations,prompt:{...b.spec.translations?.prompt,...staticPrompt,[help.value]:promptTranslation}}} : b.spec;
mountExercise(s,spec,correct=>{state=recordAttempt(state,{lessonId:l.id,exerciseId:b.id||String(i),skill:b.skill||'تدريبات عامة',correct});try{localStorage.setItem(progressKey,JSON.stringify(state))}catch{}renderReport();if(correct)s.dispatchEvent(new Event('lesson-step-complete'))},help.value);if(b.hint){const hint=document.createElement('details'),summary=document.createElement('summary');summary.textContent=bilingual('أظهر التلميح');hint.append(summary);p(hint,b.hint);const curatedHint=translatedHelp(translations?.[b.id+':hint'] || extraLessonHints[b.hint]);const selectedHint=preferReviewedTranslation({manual:manual?localizedBlock?.hint:'',curated:curatedHint});if(selectedHint)helpText(hint,selectedHint);s.append(hint)}}else if(b.type==='audio'){
const selectedAudioText=preferReviewedTranslation({manual:manual?localizedBlock?.content:'',curated:translatedHelp(staticPair)});
if(selectedAudioText)helpText(s,selectedAudioText);
const model = document.createElement('p');
model.textContent = b.content || b.text || '';
const singleToken = /^\p{Script=Arabic}[\p{Script=Arabic}\p{M}]*$/u.test(model.textContent);
const timing = modelWordTimings[b.audioId];
const canHighlightWords = timing?.text === model.textContent;
const words = canHighlightWords ? model.textContent.split(' ').map(word => {
  const span = document.createElement('span');
  span.className = 'spoken-word';
  span.textContent = word;
  return span;
}) : [];
if (words.length) model.replaceChildren(...words.flatMap((word, index) => index ? [' ', word] : [word]));
if (singleToken || words.length) model.className = 'spoken-model';
s.append(model);
const sources = [['m','صوت الرجل'],['f','صوت المرأة']]
  .map(([voice,label]) => {
    const mp3=b.audioId + '-' + voice + '.mp3', wav=b.audioId + '-' + voice + '.wav';
    const filename=liveRecordings.has(wav)?wav:mp3;
    return {voice,label:bilingual(label),filename,mp3};
  })
  .filter(source => liveRecordings.has(source.filename) || bundledRecordings.has(source.mp3))
  .map(source => {
    const uploaded = liveRecordings.has(source.filename);
    const fallbackUrl = bundledRecordings.has(source.mp3) ? bundledAudio + source.mp3 : '';
    return {
      voice: source.voice,
      filename: source.filename,
      label: uploaded ? source.label : source.label + ' · ' + audioOriginLabel(),
      url: uploaded ? audioOrigin + '/academy/audio/' + source.filename : fallbackUrl,
      fallbackUrl: uploaded ? fallbackUrl : '',
    };
  });
if (sources.length) {
  const player = mountRecordingPlayer(s,sources,undefined,bilingual);
  if (words.length) {
    const timingByUrl = new Map(sources
      .filter(source => !liveRecordings.has(source.filename) || source.fallbackUrl)
      .map(source => [new URL(source.fallbackUrl || source.url, document.baseURI).href, timing[source.voice]]));
    let frame;
    function highlightWord() {
      const ranges = timingByUrl.get(player.currentSrc);
      const index = ranges?.findIndex(([start, end]) => player.currentTime >= start && player.currentTime < end);
      words.forEach((word, i) => word.toggleAttribute('data-playing', i === index));
      frame = requestAnimationFrame(highlightWord);
    }
    function clearWords() {
      cancelAnimationFrame(frame);
      words.forEach(word => word.removeAttribute('data-playing'));
    }
    player.addEventListener('playing', () => { clearWords(); highlightWord(); });
    for (const event of ['pause', 'ended', 'waiting', 'error', 'emptied']) {
      player.addEventListener(event, clearWords);
    }
    lessonLifetime.signal.addEventListener('abort', () => { clearWords(); player.pause(); }, { once: true });
  }
  if (singleToken) {
    player.addEventListener('playing', () => { model.dataset.playing = 'true'; });
    for (const event of ['pause', 'ended', 'waiting', 'error', 'emptied']) {
      player.addEventListener(event, () => { delete model.dataset.playing; });
    }
    lessonLifetime.signal.addEventListener('abort', () => player.pause(), { once: true });

  }
  if (singleToken || words.length) {
    mountReadingAttempt(s,model,lessonLifetime.signal,bilingual);
  } else {
    player.addEventListener('ended', () => s.dispatchEvent(new Event('lesson-step-complete')));
  }
}
else p(s,bilingual('نموذج للقراءة مع المدرّس. التسجيل قيد التجهيز.'));}
else {const label={reading:'اقرأ',freeExpression:'تدرّب مع المدرّس',animatedBoard:'انظر إلى المثال',handwriting:'تدرّب على الكتابة'}[b.type];renderLessonBlock(s,b,label ? bilingual(label) : undefined);const curatedContent=translatedHelp(staticPair);const selectedContent=preferReviewedTranslation({manual:manual?localizedBlock?.content:'',curated:curatedContent});if(selectedContent && (b.content===originalBlock?.content || (l.id==='ar-adult-01-u01-l01' && b.id==='explain' && b.content===liveIntro) || localizedBlock?.content)){helpText(s,selectedContent);}}}appendLessonNavigation(root,l,resumeActivity);if(scroll){heading.tabIndex=-1;heading.focus({preventScroll:true});window.scrollTo(0,0)}}
function renderLevelOutline(track) {
  const root = $('level-outline');
  const outline = track.levelOutlines?.find(item => item.level === level);
  root.replaceChildren();
  root.hidden = !outline;
  if (!outline) return;
  const heading = document.createElement('h3');
  heading.textContent = outline.title;
  root.append(heading);
  p(root, 'مدة الحصة الواحدة ' + outline.durationMinutes.toLocaleString('ar') + ' دقيقة.');
  const list = document.createElement('ol');
  for (const session of outline.sessions) {
    const item = document.createElement('li');
    const topic = document.createElement('strong');
    topic.textContent = session.topic;
    item.append(topic);
    p(item, session.dailyGoal);
    list.append(item);
  }
  root.append(list);
}
function searchKey(value) {
  return value.normalize('NFC').toLowerCase()
    .replace(/[\u064b-\u0652\u0670ـ]/gu,'')
    .replace(/[أإآٱ]/gu,'ا')
    .trim();
}

function filterLessonList() {
  const query = searchKey($('lesson-search').value);
  let shown = 0;
  for (const entry of $('lessons').children) {
    const matchesTitle = searchKey(entry.dataset.searchTitle || '').includes(query);
    const buttons = entry.tagName === 'DETAILS'
      ? [...entry.querySelectorAll(':scope > button')]
      : [entry];
    let matchingLessons = 0;
    for (const lesson of buttons) {
      const matches = matchesTitle || searchKey(lesson.textContent).includes(query);
      lesson.hidden = !matches;
      if (matches) matchingLessons++;
    }
    entry.hidden = matchingLessons === 0;
    if (query && matchingLessons && entry.tagName === 'DETAILS') entry.open = true;
    shown += matchingLessons;
  }
  $('lesson-search-count').textContent = !query ? '' : shown
    ? 'الدروس المطابقة: ' + new Intl.NumberFormat('ar',{numberingSystem:'arab'}).format(shown)
    : 'لم نجد درسًا مطابقًا في هذا المستوى.';
}

$('lesson-search').addEventListener('input',filterLessonList);

function renderLessonList(root, lessons) {
  $('lesson-search-panel').hidden = !lessons.length;
  $('lesson-search').value = '';
  $('lesson-search-count').textContent = '';
  root.replaceChildren();
  if (!lessons.length) {
    p(root,'لا توجد دروس منشورة ومعتمدة بعد.');
    return;
  }
  const unitGroups = new Map();
  for (const lesson of lessons) {
    if (!lesson.unitNumber) {
      root.append(button(bilingual(lesson.title),()=>open(lesson)));
      continue;
    }
    if (!unitGroups.has(lesson.unitNumber)) {
      const unit = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = 'الوحدة ' + lesson.unitNumber.toLocaleString('ar') + ' · ' + bilingual(lesson.unitTitle);
      unit.dataset.searchTitle = summary.textContent;
      unit.append(summary);
      unit.open = unitGroups.size === 0;
      root.append(unit);
      unitGroups.set(lesson.unitNumber,unit);
    }
    unitGroups.get(lesson.unitNumber).append(button(bilingual(lesson.title),()=>open(lesson)));
  }
  for (const [unitNumber,group] of unitGroups) {
    const firstLesson = lessons.find(lesson => lesson.unitNumber === unitNumber);
    const assessment = cfg.unitAssessments?.find(item => item.unitNumber === unitNumber &&
      item.track === firstLesson.track && item.level === firstLesson.level);
    // The self-test is now the last pages of the unit's last lesson; no separate card.
    if (!assessment || lessons.some(lesson => lesson.unitNumber === unitNumber && lesson.blocks?.some(block => block.id === 'check-intro'))) continue;
    const panel = document.createElement('details');
    panel.className = 'unit-assessment';
    const summary = document.createElement('summary');
    summary.textContent = bilingual('✅ اختبر نفسك');
    const content = document.createElement('div');
    const localizedAssessment = {...assessment};
    for (const stage of ['baseline','exit']) localizedAssessment[stage] = (assessment[stage] || []).map(question => ({...question, passageTranslations: adultLevel2ContentHelp[question.lessonId]?.read ? Object.fromEntries(Object.entries(helpIndexes).map(([language,index]) => [language, adultLevel2ContentHelp[question.lessonId].read[index]])) : question.passageTranslations}));
    mountUnitAssessment(content,localizedAssessment,bilingual,{helpLanguage:help.value});
    panel.append(summary,content);
    group.append(panel);
  }
}
function visibleTrialLessons(track) {
  return approved.filter(lesson => lesson.track === track && lesson.level === 1 &&
    lesson.unitNumber === 1 && lesson.trialEligible);
}

function closeLesson(target = lessonOpener, syncUrl = true) {
  if (syncUrl && !guidedTrial) {
    const url = new URL(location.href);
    if (url.searchParams.has('lesson')) {
      url.searchParams.delete('lesson');
      history.replaceState(history.state,'',url);
    }
  }
  lessonLifetime?.abort();
  activeLesson = null;
  $('lesson').hidden = true;
  document.body.classList.remove('in-lesson');
  $('student-dashboard').hidden = false;
  $('academy-bottom-nav').hidden = guidedTrial;
  const fallback = $(guidedTrial ? 'guided-trial' : 'lesson-catalog');
  const focus = target?.isConnected ? target : fallback;
  if (focus.tabIndex < 0) focus.tabIndex = -1;
  focus.focus({preventScroll:true});
  focus.scrollIntoView({block:'nearest'});
}

function appendLessonNavigation(root, lesson, resumeActivity) {
  const lessons = guidedTrial ? visibleTrialLessons(lesson.track) :
    approved.filter(item => item.track === lesson.track && item.level === lesson.level);
  const index = lessons.findIndex(item => item.id === lesson.id);
  const steps = [...root.querySelectorAll('.lesson-step')];
  const controls = document.createElement('nav');
  controls.className = 'lesson-controls';
  controls.setAttribute('aria-label', bilingual('التنقّل بين الدروس'));
  const counter = document.createElement('span');
  counter.className = 'lesson-step-counter';
  counter.setAttribute('aria-live','polite');
  const activityKey = progressKey + ':activities:' + lesson.id;
  const positionKey = activityKey + ':current';
  let completed = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(activityKey) || '[]');
    if (Array.isArray(saved)) completed = new Set(saved);
  } catch {}
  const activityMenu = document.createElement('details');
  activityMenu.className = 'lesson-activity-menu';
  const menuTitle = document.createElement('summary');
  menuTitle.textContent = bilingual('أنشطة الدرس');
  const activityList = document.createElement('ol');
  const activityNames = {
    animatedBoard:'انظر إلى المثال', reading:'اقرأ', audio:'استمع',
    handwriting:'تدرّب على الكتابة', freeExpression:'تدرّب مع المدرّس',
  };
  const activityButtons = steps.map((step, position) => {
    const item = document.createElement('li');
    const caption = activityNames[step.dataset.activityType] || 'تمرين';
    const action = button(bilingual(caption), () => {
      activityMenu.open = false;
      showStep(position, true);
    });
    item.append(action);
    activityList.append(item);
    return action;
  });
  activityMenu.append(menuTitle, activityList);
  if (steps.length > 1) root.querySelector('.lesson-toolbar').after(activityMenu);

  let current = 0;
  let pendingAdvance;
  const signal = lessonLifetime.signal;
  signal.addEventListener('abort', () => clearTimeout(pendingAdvance), { once: true });

  function markComplete(step) {
    if (!step) return;
    completed.add(step.dataset.activityId);
    try {
      localStorage.setItem(activityKey, JSON.stringify([...completed]));
    } catch {}
  }

  steps.forEach((step, position) => {
    step.addEventListener('exercise-answer-check', () => {
      if (current === position) clearTimeout(pendingAdvance);
    });
    step.addEventListener('lesson-step-complete', () => {
      if (signal.aborted || current !== position) return;
      markComplete(step);
      if (!autoAdvance.checked) return;
      if (position === steps.length - 1 && !lessons[index + 1]) return;
      clearTimeout(pendingAdvance);
      pendingAdvance = setTimeout(() => {
        if (!signal.aborted && autoAdvance.checked && current === position) advance();
      }, 1400);
    });
  });

  const previous = button('', () => {
    if (current > 0) showStep(current - 1, true);
    else if (lessons[index - 1]) open(lessons[index - 1]);
  });
  previous.className = 'lesson-secondary';
  const next = button('', () => {
    markComplete(steps[current]);
    advance();
  });

  function advance() {
    clearTimeout(pendingAdvance);
    if (current < steps.length - 1) {
      showStep(current + 1, true);
    } else if (lessons[index + 1]) {
      open(lessons[index + 1]);
    } else {
      const assessment = guidedTrial && document.querySelector('#trial-exit details');
      if (assessment) assessment.open = true;
      closeLesson(assessment ? assessment.querySelector('summary') : undefined);
    }
  }

  function showStep(position, moveFocus) {
    clearTimeout(pendingAdvance);
    const departing = steps[current];
    if (departing && position !== current) {
      departing.querySelectorAll('audio').forEach(audio => audio.pause());
      departing.dispatchEvent(new Event('lesson-step-hidden'));
    }
    current = position;
    if (steps[current]) {
      try { localStorage.setItem(positionKey, steps[current].dataset.activityId); } catch {}
    }
    steps.forEach((step,i)=>{ step.hidden = i !== current; });
    activityButtons.forEach((action, i) => {
      if (i === current) action.setAttribute('aria-current','step');
      else action.removeAttribute('aria-current');
    });
    root.style.setProperty('--lesson-progress', steps.length ? ((current + 1) / steps.length * 100).toFixed(1) + '%' : '0%');
    counter.textContent = steps.length ? bilingual('النشاط') + ' ' + (current + 1) + ' / ' + steps.length : '';
    previous.textContent = bilingual(current > 0 ? 'النشاط السابق' : 'الدرس السابق');
    previous.hidden = current === 0 && !lessons[index - 1];
    const nextLabel = current < steps.length - 1 ? 'النشاط التالي' :
      lessons[index + 1] ? 'الدرس التالي' :
      guidedTrial && document.querySelector('#trial-exit details') ? 'اذهب إلى الاختبار' : 'العودة إلى قائمة الدروس';
    next.textContent = bilingual(nextLabel);
    if (moveFocus && steps[current]) {
      steps[current].tabIndex = -1;
      steps[current].focus({preventScroll:true});
      window.scrollTo(0,0);
    }
  }
  controls.append(previous,counter,next);
  root.append(controls);
  attachVoices(steps, bilingual('استمع'));
  mountTutors(steps, lesson.id, help.value);
  const firstUnfinished = steps.findIndex(step => !completed.has(step.dataset.activityId));
  let savedActivity;
  if (resumeActivity) {
    try { savedActivity = localStorage.getItem(positionKey); } catch {}
  }
  const savedPosition = steps.findIndex(step => step.dataset.activityId === savedActivity);
  showStep(savedPosition >= 0 ? savedPosition : Math.max(0, firstUnfinished), false);
}

function renderGuidedTrial() {
  const track = $('track').value;
  const root = $('guided-trial');
  root.hidden = false;
  $('lesson').hidden = true;
  $('lesson-catalog').hidden = true;
  $('reading-path').hidden = true;
  $('levels').hidden = true;
  $('level-picker').hidden = true;
  const heading = document.createElement('h2');
  heading.textContent = bilingual('مسار البداية في التجربة المجانية');
  root.replaceChildren(heading);
  p(root, bilingual('جرّب اختبارًا قصيرًا، ثم ادرس الدروس، ثم أعد الاختبار لترى تقدّمك.'));
  p(root, bilingual('تُحفظ نتائج التمارين في هذا المتصفح.'));
  const assessment = cfg.unitAssessments.find(unit => unit.track === track && unit.level === 1 && unit.unitNumber === 1);
  const panel = document.createElement('div');
  panel.className = 'unit-assessment';
  const lessons = visibleTrialLessons(track);
  const lessonList = document.createElement('div');
  const exit = document.createElement('div');
  exit.className = 'unit-assessment';
  exit.id = 'trial-exit';
  root.append(panel, lessonList, exit);
  mountUnitAssessment(panel, assessment, bilingual, {
    guidedExit: exit,
    onBaseline(result) {
      lessonList.replaceChildren();
      if (!result) return;
      const focus = result.focus.map(letter => letter.replace(/\p{M}/gu, ''));
      // A dedicated second lesson addresses thāʾ in the adult unit and tāʾ in the child unit.
      const secondLesson = track === 'adult' ? 'ث' : 'ت';
      const index = focus.length === 1 && focus[0] === secondLesson ? 1 : 0;
      const recommended = result.correct === result.total ? lessons.at(-1) : lessons[index];
      if (!recommended) return;
      if (result.correct === result.total) {
        p(lessonList, bilingual('طابقت جميع البطاقات. جرّب الدرس الأخير من الوحدة، ويمكنك مراجعة الدروس السابقة.'));
      } else if (result.focus.length) {
        p(lessonList, bilingual('راجع هذه البطاقات في الدرس المقترح') + ' · ' + result.focus.join('، '));
      } else {
        p(lessonList, bilingual('ابدأ بالدرس الأول وراجع الحروف بالتدرّج.'));
      }
      for (const lesson of lessons) {
        const title = bilingual(lesson.title);
        const caption = lesson === recommended ? bilingual('الدرس المقترح') + ' · ' + title : title;
        lessonList.append(button(caption, () => open(lesson)));
      }
    },
  });
  renderReport();
}

const installButton = $('install-academy');
const installGuidance = $('install-guidance');
let deferredInstallPrompt = null;
const isIOSDevice = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isInstalledApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./student-sw.js',{scope:'./'}).catch(()=>{});
if (installButton && !isInstalledApp) {
  if (isIOSDevice) installButton.hidden = false;
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();
    deferredInstallPrompt = event;
    installButton.hidden = false;
  });
  installButton.addEventListener('click',async()=>{
    installGuidance.hidden = false;
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (choice.outcome === 'accepted') installGuidance.textContent = bilingual('أُضيفت الأكاديمية إلى الجهاز.');
      else installGuidance.hidden = true;
      return;
    }
    if (isIOSDevice) installGuidance.textContent = bilingual('على iPhone أو iPad: افتح الصفحة في Safari، ثم اختر مشاركة ثم إضافة إلى الشاشة الرئيسية.');
    else installGuidance.textContent = bilingual('افتح قائمة المتصفح واختر تثبيت التطبيق أو إضافته إلى الشاشة الرئيسية.');
  });
  window.addEventListener('appinstalled',()=>{
    installGuidance.hidden = false;
    installGuidance.textContent = bilingual('أُضيفت الأكاديمية إلى الجهاز.');
    installButton.hidden = true;
  });
}

const academyBottomNav = $('academy-bottom-nav');
academyBottomNav.addEventListener('click',event=>{
  const button = event.target.closest('[data-academy-nav]');
  if (!button) return;
  const destination = button.dataset.academyNav;
  academyBottomNav.querySelectorAll('[data-academy-nav]').forEach(item=>{
    if (item === button) item.setAttribute('aria-current','page');
    else item.removeAttribute('aria-current');
  });
  let target;
  if (destination === 'start') target = $('student-dashboard');
  if (destination === 'lessons') {
    $('level-picker').open = true;
    target = $('lesson-catalog');
  }
  if (destination === 'memorization') {
    if (level !== 1) { level = 1; render(); }
    $('reading-path').hidden = false;
    $('reading-path').open = true;
    target = $('reading-path');
  }
  if (destination === 'progress') {
    $('academy-progress-card').open = true;
    target = $('academy-progress-card');
  }
  target?.scrollIntoView({behavior:'smooth',block:'start'});
});

function renderEntryActions() {
  const track = $('track').value;
  for (const [id, hash] of [['account-link', ''], ['trial-link', '#trial']]) {
    const url = new URL(audioOrigin + '/academy/account' + hash);
    url.searchParams.set('track', track);
    url.searchParams.set('help', help.value);
    $(id).href = url.href;
  }
  $('trial-link').hidden = guidedTrial;
  let lastId;
  try { lastId = localStorage.getItem(progressKey + ':last:' + track); } catch {}
  const previous = approved.find(lesson => lesson.id === lastId && lesson.track === track &&
    (!guidedTrial || lesson.trialEligible));
  const first = guidedTrial ? null : approved.find(lesson => lesson.track === track && lesson.level === level);
  const target = previous || first;
  const resume = $('resume-lesson');
  resume.replaceChildren();
  resume.hidden = !target;
  if (!target) return;
  const label = previous ? 'أكمل من حيث توقفت' : 'ابدأ الدرس الأول';
  const action = button(bilingual(label) + ' · ' + bilingual(target.title), () => {
    if (level !== target.level) {
      level = target.level;
      render();
    }
    open(target, true, Boolean(previous));
  });
  resume.append(action);
}

function render(){lessonLifetime?.abort();activeLesson=null;$('student-dashboard').hidden=false;renderEntryActions();for(const element of document.querySelectorAll('[data-help-label]'))element.textContent=bilingual(element.dataset.helpLabel);if(guidedTrial){renderGuidedTrial();return;}const track=$('track').value;$('reading-path').hidden=level!==1;if(level===1)mountReadingPractice($('reading-practice'),track,bilingual,id=>{const related=approved.find(lesson=>lesson.id===id);if(related)open(related)});if(level===1)mountReadingFinish($('reading-finish'),track,bilingual,help.value);const program=cfg.tracks.find(t=>t.id===track);const levels=program.levels;renderLevelOutline(program);$('levels').replaceChildren(...levels.map((t,i)=>{const b=button(t,()=>{level=i+1;render()});b.setAttribute('aria-pressed',String(level===i+1));return b}));$('heading').textContent=levels[level-1];$('lessons').replaceChildren();$('lesson').hidden=true;const list=approved.filter(l=>l.track===track&&l.level===level);renderLessonList($('lessons'),list);renderReport()}function renderReport(){$('report').replaceChildren();const report=skillReport(state);if(!report.length)p($('report'),'لا توجد نتائج مسجلة بعد.');for(const s of report)p($('report'),s.skill+': '+Math.round(s.accuracy*100)+'٪');$('reviews').replaceChildren();const due=dueReviews(state,approved.filter(l=>!guidedTrial||(l.trialEligible&&l.track===$('track').value)).map(l=>l.id));p($('reviews'),'المراجعات المستحقة: '+due.length);for(const lessonId of new Set(due.map(x=>x.lessonId))){const l=approved.find(x=>x.id===lessonId);if(l)$('reviews').append(button('راجع: '+l.title,()=>open(l)))}}$('track').onchange=()=>{try{localStorage.setItem('academy-track',$('track').value)}catch{}level=1;render()};render();

function restoreLessonFromUrl() {
  if (guidedTrial) return;
  const url = new URL(location.href);
  const lessonId = url.searchParams.get('lesson');
  const lesson = approved.find(item => item.id === lessonId);
  if (!lesson) {
    const track = url.searchParams.get('track');
    if (['adult','child'].includes(track) && $('track').value !== track) {
      $('track').value = track;
      level = 1;
      render();
    }
    if (activeLesson) closeLesson(undefined,false);
    return;
  }
  if (lesson.id === activeLesson?.id) return;
  if ($('track').value !== lesson.track || level !== lesson.level) {
    $('track').value = lesson.track;
    level = lesson.level;
    render();
  }
  open(lesson,true,true,false);
}
if (guidedTrial) $('academy-bottom-nav').hidden = true;
window.addEventListener('popstate',restoreLessonFromUrl);
restoreLessonFromUrl();
