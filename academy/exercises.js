import{answerFeedback,feedback as localizedFeedback,translated}from './language.js?v=20261205-feedback';import{mountGame,GAME_TYPES}from './games.mjs?v=20261223-book2';
// Data-driven exercises. No generated answers or external services.
export function mountExercise(root, spec, onAttempt=()=>{},helpLanguage) {
 // Learning games report once, when the round ends: two stars or more counts as a pass.
 if(GAME_TYPES.includes(spec.type)){mountGame(root,spec,{onFinish:r=>onAttempt(r.stars>=2)});return}
 const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
 root.replaceChildren(el('h3',spec.prompt));const help=translated(spec.translations?.prompt,helpLanguage);if(help){const p=el('p',help);p.dir='auto';if(helpLanguage)p.lang=helpLanguage;root.append(p)}const feedback=el('p');feedback.setAttribute('role','status');feedback.className='exercise-feedback';
 const normalize=s=>{const t=String(s).normalize('NFC').trim().replace(/\s+/g,' ');return spec.type==='vocalization'?t:t.replace(/[\u064B-\u0652\u0670]/gu,'')};
 const accepted=Array.isArray(spec.answers)?spec.answers.map(normalize):[];
 const bare=s=>String(s).normalize('NFC').replace(/[\u064B-\u0652\u0670]/gu,'');
 function partialMarks(actual,expected){const a=actual.normalize('NFD').match(/\P{M}\p{M}*/gu)||[],b=expected.normalize('NFD').match(/\P{M}\p{M}*/gu)||[];return a.length===b.length&&a.every((x,i)=>x[0]===b[i][0]&&[...x.slice(1)].every(mark=>b[i].slice(1).includes(mark)));}
 
 function status(kind,message){feedback.textContent=message;feedback.style.color=({correct:'#15803d',incorrect:'#b91c1c',uncertain:'#a16207'})[kind];feedback.style.fontWeight='bold';feedback.dataset.state=kind}
 function check(s) {
   root.dispatchEvent(new Event('exercise-answer-check'));
   const actual = normalize(s);
   if (!accepted.length) { status('uncertain',localizedFeedback(2,helpLanguage)); return; }
   if (!actual) { status('uncertain',answerFeedback('empty',helpLanguage)); return; }
   const correct = accepted.includes(actual);
   if (!correct && spec.type === 'vocalization' && accepted.some(answer => bare(answer) === bare(actual) && partialMarks(actual,answer))) {
     status('uncertain',answerFeedback('marks',helpLanguage));
     return;
   }
   if (!correct && spec.openEnded === true) { status('uncertain',answerFeedback('review',helpLanguage)); return; }
   status(correct ? 'correct' : 'incorrect',localizedFeedback(correct ? 0 : 1,helpLanguage));
   onAttempt(correct);
 }
 function btn(t,fn){const b=el('button',t);b.type='button';b.onclick=fn;return b}
 if(['sentenceComposition','paragraphComposition','storyOrder'].includes(spec.type)){
 let selected=[];const choices=el('div'),output=el('p');const items=spec.items||[];
 const render=()=>{output.textContent=selected.map(i=>items[i]).join(' ');[...choices.children].forEach((b,i)=>b.disabled=selected.includes(i));feedback.textContent='';delete feedback.dataset.state;root.dispatchEvent(new Event('exercise-answer-check'))};
 items.forEach((s,i)=>choices.append(btn(s,()=>{selected.push(i);render()})));
 root.append(choices,output,btn('تراجع',()=>{selected.pop();render()}),btn('إعادة',()=>{selected=[];render()}),btn('تحقق',()=>check(selected.map(i=>items[i]).join(' '))));
 }else if(spec.type==='dictation'){
 const a=el('audio');a.controls=true;if(spec.audio)a.src=spec.audio;const input=el('textarea');input.setAttribute('aria-label','اكتب ما سمعت');root.append(a,input,btn('تحقق',()=>check(input.value)));
 }else if(['imageMatch','dialogue','quiz'].includes(spec.type)){
 if(spec.image){const img=el('img');img.src=spec.image;img.alt=spec.alt||'';img.style.maxWidth='100%';root.append(img)}
 for(const choice of spec.items||[])root.append(btn(choice,()=>check(choice)));
 }else if(["parsing","conjugation","morphologyScale","derivation","vocalization","wordClass","spelling","sentenceAnalysis"].includes(spec.type)){if(spec.items?.length){for(const choice of spec.items)root.append(btn(choice,()=>check(choice)))}else{const input=el('textarea');input.setAttribute('aria-label','الإجابة');root.append(input,btn('تحقق',()=>check(input.value)))}}else{root.append(el('p','هذا النوع غير متاح بعد'))}
 root.append(feedback);
}
