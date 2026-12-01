import{compareTrial}from './trial-report.mjs';
export function renderTrialReport(root,baseline,followup){
 root.replaceChildren();
 const heading=document.createElement('h2');heading.textContent='تقدمي خلال التجربة';root.append(heading);
 const rows=compareTrial(baseline,followup);
 if(!rows.length){const p=document.createElement('p');p.textContent='لا توجد نتائج معتمدة قابلة للمقارنة بعد.';root.append(p);return;}
 for(const row of rows){const p=document.createElement('p');p.textContent=row.skill+': '+Math.round(row.before*100)+'٪ ← '+Math.round(row.after*100)+'٪ ('+(row.changePercentagePoints>0?'+':'')+row.changePercentagePoints+' نقطة مئوية)';root.append(p);}
}
