export function compareTrial(baseline,followup){
 const valid=x=>x&&typeof x.skill==='string'&&typeof x.scaleId==='string'&&Number.isFinite(x.score)&&x.score>=0&&x.score<=1&&x.reviewed===true;
 const rows=[];
 for(const b of baseline||[]){
  if(!valid(b)||rows.some(r=>r.skill===b.skill))continue;
  const f=(followup||[]).find(x=>valid(x)&&x.skill===b.skill&&x.scaleId===b.scaleId);
  if(f)rows.push({skill:b.skill,before:b.score,after:f.score,changePercentagePoints:Math.round((f.score-b.score)*100)});
 }
 return rows;
}
