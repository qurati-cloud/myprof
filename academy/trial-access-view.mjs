export function mountTrialAccess(root,request){
 const status=document.createElement('p'),button=document.createElement('button');button.textContent='ابدأ تجربتك المجانية';status.setAttribute('role','status');root.replaceChildren(status,button);
 async function refresh(){const me=await request('/academy/api/me');const now=Date.now();const active=me.grants.filter(g=>g.status==='active'&&g.startsAt<=now&&(g.endsAt===null||g.endsAt>now));status.textContent=active.length?'لديك اشتراك أو تجربة فعالة.':'لا يوجد اشتراك فعال.';button.hidden=active.length>0||me.grants.some(g=>g.kind==='trial');}
 button.onclick=async()=>{button.disabled=true;try{await request('/academy/api/trial',{});await refresh();}catch{status.textContent='تعذر بدء التجربة. تحقق من حسابك.';}finally{button.disabled=false;}};
 button.hidden=true;refresh().catch(()=>{status.textContent='تعذر تحميل حالة الحساب.';});
}
