// Local practice scheduling; no AI-generated content.
const DAY=86400000;
export function recordAttempt(state,{lessonId,exerciseId,skill,correct},now=Date.now()){
 if(!lessonId||!exerciseId||!skill||typeof correct!=='boolean')throw Error('Invalid attempt');
 const key=JSON.stringify([lessonId,exerciseId]),old=state[key]||{attempts:0,errors:0,streak:0};
 const streak=correct?old.streak+1:0;
 return {...state,[key]:{lessonId,exerciseId,skill,attempts:old.attempts+1,errors:old.errors+Number(!correct),streak,last:now,due:now+(correct?DAY*Math.min(30,2**(streak-1)):600000)}};
}
export function dueReviews(state,approvedIds,now=Date.now()){
 const allowed=new Set(approvedIds);return Object.values(state).filter(x=>allowed.has(x.lessonId)&&x.due<=now).sort((a,b)=>a.due-b.due);
}
export function skillReport(state){const out={};for(const x of Object.values(state)){const s=out[x.skill]||={attempts:0,errors:0};s.attempts+=x.attempts;s.errors+=x.errors}return Object.entries(out).map(([skill,s])=>({skill,...s,accuracy:(s.attempts-s.errors)/s.attempts}));}
export function canAdvance(requiredSkills,assessments,threshold=.8){
 const skills=new Set([...requiredSkills,'التعبير الشفهي','التعبير الكتابي']);return [...skills].every(skill=>{const a=assessments[skill];return a&&a.approved===true&&Number.isFinite(a.score)&&a.score>=threshold&&a.score<=1&&(!['التعبير الشفهي','التعبير الكتابي'].includes(skill)||a.humanReviewed===true)});
}

export function memorizationReady(requiredIds,results){return Array.isArray(requiredIds)&&requiredIds.length>0&&requiredIds.every(id=>{const a=results?.[id];return a?.approved===true&&a.recallWithoutText===true&&a.meaning===true&&a.application===true&&a.oralReviewed===true&&a.writtenRecall===true})}
export function canAdvanceWithMemorization({requiredSkills,assessments,readingMastered,requiredMemorizationIds,memorizationResults,threshold=.8}){return canAdvance(requiredSkills,assessments,threshold)&&(!readingMastered||memorizationReady(requiredMemorizationIds,memorizationResults))}

export function errorNotebook(state,approvedIds){const allowed=new Set(approvedIds);return Object.values(state).filter(x=>allowed.has(x.lessonId)&&x.errors>0).sort((a,b)=>Number(a.streak>0)-Number(b.streak>0)||b.errors-a.errors||b.last-a.last)}
export function practicePriority(state,approvedIds,now=Date.now()){const due=dueReviews(state,approvedIds,now);const seen=new Set(due.map(x=>JSON.stringify([x.lessonId,x.exerciseId])));return due.concat(errorNotebook(state,approvedIds).filter(x=>x.streak===0&&!seen.has(JSON.stringify([x.lessonId,x.exerciseId]))))}
