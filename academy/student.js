import{mountExercise}from './exercises.js';import{dueReviews,skillReport,recordAttempt}from './progress.mjs';const $=id=>document.getElementById(id);const cfg=await fetch('./curriculum.json').then(r=>{if(!r.ok)throw Error('تعذر تحميل المنهج');return r.json()});const approved=cfg.lessons.filter(l=>l.reviewStatus==='approved'&&l.published===true);let level=1;let state={};try{state=JSON.parse(localStorage.getItem('academy-student-progress')||'{}')}catch{};function button(t,fn){const b=document.createElement('button');b.textContent=t;b.onclick=fn;return b}function p(root,t){const e=document.createElement('p');e.textContent=t;root.append(e)}function open(l){const root=$('lesson');root.hidden=false;root.replaceChildren();p(root,l.title);for(const [i,b] of (l.blocks||[]).entries()){const s=document.createElement('section');root.append(s);if(b.spec)mountExercise(s,b.spec,correct=>{state=recordAttempt(state,{lessonId:l.id,exerciseId:b.id||String(i),skill:b.skill||'تدريبات عامة',correct});try{localStorage.setItem('academy-student-progress',JSON.stringify(state))}catch{}renderReport()});else if(['reading','freeExpression','animatedBoard'].includes(b.type))p(s,b.content||'');else p(s,'هذا النشاط غير متاح بعد')}root.scrollIntoView()}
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
function render(){const track=$('track').value;const program=cfg.tracks.find(t=>t.id===track);const levels=program.levels;renderLevelOutline(program);$('levels').replaceChildren(...levels.map((t,i)=>{const b=button(t,()=>{level=i+1;render()});b.setAttribute('aria-pressed',String(level===i+1));return b}));$('heading').textContent=levels[level-1];$('lessons').replaceChildren();$('lesson').hidden=true;const list=approved.filter(l=>l.track===track&&l.level===level);if(!list.length)p($('lessons'),'لا توجد دروس منشورة ومعتمدة بعد.');for(const l of list)$('lessons').append(button(l.title,()=>open(l)));renderReport()}function renderReport(){$('report').replaceChildren();const report=skillReport(state);if(!report.length)p($('report'),'لا توجد نتائج مسجلة بعد.');for(const s of report)p($('report'),s.skill+': '+Math.round(s.accuracy*100)+'٪');$('reviews').replaceChildren();const due=dueReviews(state,approved.map(l=>l.id));p($('reviews'),'المراجعات المستحقة: '+due.length);for(const lessonId of new Set(due.map(x=>x.lessonId))){const l=approved.find(x=>x.id===lessonId);if(l)$('reviews').append(button('راجع: '+l.title,()=>open(l)))}}$('track').onchange=()=>{level=1;render()};render();