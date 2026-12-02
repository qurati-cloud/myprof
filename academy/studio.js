import { renderUnitAssessment, mountRecordingReview } from './studio-unit.js';
import { renderLessonBlock } from './studio-lesson.js';
import {exerciseTypes,reviewIssues} from './review.js';
const $=id=>document.getElementById(id);const cfg=await fetch('./curriculum.json').then(r=>{if(!r.ok)throw Error('تعذر تحميل المنهج');return r.json()});const names={parsing:"الإعراب",conjugation:"تصريف الأفعال",morphologyScale:"الميزان الصرفي",derivation:"الاشتقاق",vocalization:"الضبط بالشكل",wordClass:"أقسام الكلمة",spelling:"تصحيح الإملاء",sentenceAnalysis:"تحليل الجمل",animatedBoard:'السبورة المتحركة',audio:'الصوت',image:'الصورة',video:'الفيديو',reading:'القراءة',dialogue:'المحادثة',handwriting:'الكتابة',dictation:'الإملاء',sentenceComposition:'تأليف الجمل',freeExpression:'التعبير الحر',quiz:'الاختبار',game:'اللعبة',paragraphComposition:'تأليف الفقرات',storyOrder:'ترتيب الأحداث',imageMatch:'ربط الصور بالكلمات'};let blocks=[],id=null;let drafts=[];try{drafts=JSON.parse(localStorage.getItem('myprof-academy-drafts')||'[]')}catch{};function option(v,t){return new Option(t,v)}function levels(){ $('level').replaceChildren(...cfg.tracks.find(t=>t.id===$('track').value).levels.map((t,i)=>option(i+1,t)))}$('track').onchange=levels;levels();$('type').replaceChildren(...cfg.blockTypes.map(t=>option(t,names[t])));function button(t,fn){const b=document.createElement('button');b.textContent=t;b.onclick=fn;return b}function draw(){ $('blocks').replaceChildren();blocks.forEach((b,i)=>{const a=document.createElement('article'),h=document.createElement('strong'),v=document.createElement('textarea');h.textContent=names[b.type];v.value=b.content;v.oninput=()=>b.content=v.value;a.append(h,v,button('أعلى',()=>{if(i){[blocks[i-1],blocks[i]]=[blocks[i],blocks[i-1]];draw()}}),button('أسفل',()=>{if(i<blocks.length-1){[blocks[i+1],blocks[i]]=[blocks[i],blocks[i+1]];draw()}}),button('حذف',()=>{blocks.splice(i,1);draw()}));if(exerciseTypes.includes(b.type)){const hint=document.createElement('label'),hintText=document.createElement('textarea');hint.textContent='التلميح (اختياري)';hintText.value=b.hint||'';hintText.oninput=()=>b.hint=hintText.value;hint.append(hintText);a.append(hint);b.spec ||= {type:b.type,prompt:'',items:[],answers:[]};for(const [key,label] of Object.entries({prompt:'السؤال',items:'الخيارات (كل خيار في سطر)',answers:'الإجابات المقبولة (كل إجابة في سطر)',audio:'رابط التسجيل',image:'رابط الصورة'})){const l=document.createElement('label'),t=document.createElement('textarea');l.textContent=label;t.value=Array.isArray(b.spec[key])?b.spec[key].join('\n'):b.spec[key]||'';t.oninput=()=>b.spec[key]=['items','answers'].includes(key)?t.value.split('\n').map(x=>x.trim()).filter(Boolean):t.value;l.append(t);a.append(l)}}$('blocks').append(a)})}$('add').onclick=()=>{blocks.push({id:crypto.randomUUID(),type:$('type').value,content:''});draw()};function data(){return {id:id||crypto.randomUUID(),track:$('track').value,level:Number($('level').value),title:$('title').value.trim(),objectives:$('objectives').value,sources:$('sources').value,prerequisites:$('prerequisites').value,rubric:$('rubric').value,blocks:structuredClone(blocks),reviewStatus:'draft',revision:(drafts.find(x=>x.id===id)?.revision||0)+1}}function list(){ $('drafts').replaceChildren(button('درس جديد',()=>{id=null;for(const k of ['title','objectives','sources','prerequisites','rubric'])$(k).value='';blocks=[];draw()}));drafts.forEach(d=>$('drafts').append(button(d.title,()=>openDraft(d))))}$('save').onclick=()=>{const d=data();if(!d.title){$('status').textContent='مطلوب عنوان الدرس';return}const next=drafts.filter(x=>x.id!==d.id).concat(d);try{localStorage.setItem('myprof-academy-drafts',JSON.stringify(next));drafts=next;id=d.id;list();$('status').textContent='حفظت المسودة محليًا'}catch{$('status').textContent='تعذر الحفظ المحلي'}};$('export').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(drafts,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='academy-drafts.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};$('preview').onclick=()=>{const d=data();$('view').hidden=false;clearPreviewAudio();$('render').replaceChildren();const h=document.createElement('h3');h.textContent=d.title;$('render').append(h);for(const b of d.blocks){const p=document.createElement('section');$('render').append(p);renderLessonBlock(p,b,names[b.type],recordingFile,previewUrls)}const issues=reviewIssues(d);$('status').textContent=issues.length?issues.join('؛ '):'اكتملت الحقول المطلوبة مبدئيًا؛ يلزم اعتماد بشري قبل النشر';$('view').scrollIntoView()};list();
function openDraft(draft) {
  id = draft.id;
  $('track').value = draft.track;
  levels();
  $('level').value = draft.level;
  for (const field of ['title','objectives','sources','prerequisites','rubric']) {
    const value = draft[field];
    $(field).value = Array.isArray(value) ? value.join('\n') : value || '';
  }
  blocks = structuredClone(draft.blocks);
  draw();
}

function importDrafts(data) {
  const lessons = Array.isArray(data) ? data : data?.lessons;
  if (!Array.isArray(lessons) || !lessons.length) throw Error('الملف لا يحتوي على دروس.');
  const seen = new Set(drafts.map(draft => draft.id));
  const imported = [];
  for (const lesson of lessons) {
    const track = cfg.tracks.find(item => item.id === lesson?.track);
    if (!track || typeof lesson.id !== 'string' || typeof lesson.title !== 'string' ||
        !Number.isInteger(lesson.level) || lesson.level < 1 || lesson.level > track.levels.length ||
        !Array.isArray(lesson.blocks) || !lesson.blocks.length ||
        lesson.blocks.some(block => !block || !cfg.blockTypes.includes(block.type))) {
      throw Error('يوجد درس غير صالح في الملف.');
    }
    if (seen.has(lesson.id)) continue;
    seen.add(lesson.id);
    imported.push({...lesson, reviewStatus:'draft', published:false});
  }
  renderUnitAssessment($('unit-assessment'), data);
  if (imported.length) {
    const next = drafts.concat(imported);
    localStorage.setItem('myprof-academy-drafts', JSON.stringify(next));
    drafts = next;
    list();
  }
  return imported.length;
}

$('import-drafts').addEventListener('change', async event => {
  const input = event.currentTarget;
  const file = input.files[0];
  if (!file) return;
  const status = $('import-status');
  try {
    if (file.size > 1024 * 1024) throw Error('اختر ملفًا حجمه أقل من ١ ميغابايت.');
    const count = importDrafts(JSON.parse(await file.text()));
    status.textContent = count ? 'استُوردت المسودات: ' + count : 'جميع الدروس موجودة مسبقًا.';
  } catch (error) {
    status.textContent = error.message || 'تعذر استيراد الملف.';
  } finally {
    input.value = '';
  }
});

const readyUnits = {
  'ar-adult-01-u01':'الكبار ١ — الباء والتاء والثاء',
  'ar-adult-01-u02':'الكبار ٢ — الجيم والحاء والخاء',
  'ar-adult-01-u03':'الكبار ٣ — الدال والذال والراء والزاي',
  'ar-adult-01-u04':'الكبار ٤ — السين والشين والصاد والضاد',
  'ar-child-01-u01':'الصغار ١ — الباء والتاء',
  'ar-child-01-u02':'الصغار ٢ — الثاء والمراجعة',
  'ar-child-01-u03':'الصغار ٣ — الجيم والحاء والخاء',
  'ar-child-01-u04':'الصغار ٤ — الدال والذال والراء والزاي'
};
const draftSource = 'https://raw.githubusercontent.com/qurati-cloud/myprof/6628519e57c8b3ca10d93f4acbe2aa7d08cf9b17/academy/drafts/';
const unitSelector = $('ready-unit');
for (const [unitId, title] of Object.entries(readyUnits)) unitSelector.add(new Option(title, unitId));
$('open-ready-unit').addEventListener('click', async event => {
  const openButton = event.currentTarget;
  const status = $('ready-unit-status');
  const lessonList = $('ready-lesson-list');
  const unitId = unitSelector.value;
  if (!Object.hasOwn(readyUnits, unitId)) return;
  openButton.disabled = true;
  unitSelector.disabled = true;
  lessonList.replaceChildren();
  status.textContent = 'جارٍ فتح دروس الوحدة…';
  try {
    const result = await fetch(draftSource + unitId + '.json');
    if (!result.ok) throw Error('تعذر تحميل الوحدة من المستودع.');
    const unit = await result.json();
    if (unit.id !== unitId) throw Error('ملف الوحدة غير صالح.');
    importDrafts(unit);
    const lessons = unit.lessons.map(lesson => drafts.find(draft => draft.id === lesson.id));
    const show = lesson => {
      openDraft(lesson);
      $('title').focus();
    };
    lessonList.replaceChildren(...lessons.map(lesson => button(lesson.title, () => show(lesson))));
    status.textContent = 'فُتحت دروس الوحدة للمراجعة. تم تحميل الدرس الأول في المحرّر.';
    openDraft(lessons[0]);
  } catch (error) {
    status.textContent = error.message || 'تعذر فتح الوحدة.';
  } finally {
    openButton.disabled = false;
    unitSelector.disabled = false;
  }
});

const recordingFile = mountRecordingReview($('recording-review'));
const previewUrls = new Set();
function clearPreviewAudio() {
  for (const player of $('render').querySelectorAll('audio')) player.pause();
  for (const url of previewUrls) URL.revokeObjectURL(url);
  previewUrls.clear();
}
window.addEventListener('pagehide', event => {
  if (!event.persisted) clearPreviewAudio();
});
