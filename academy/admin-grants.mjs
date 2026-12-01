// UI adapter for authenticated administration; server remains the authority.
export function mountGrantForm(root,request){
 const form=document.createElement('form');
 const fields=[['userId','معرّف المستخدم','text'],['language','اللغة','select'],['level','المستوى (اختياري)','number'],['course','الدورة (اختياري)','text'],['expiry','تاريخ الانتهاء (فارغ للدائم)','date']];
 for(const [name,title,type] of fields){const label=document.createElement('label');label.textContent=title;const el=document.createElement(type==='select'?'select':'input');el.name=name;if(type==='select'){for(const [v,t] of [['*','جميع اللغات'],['ar','العربية'],['en','English'],['fr','Français'],['es','Español'],['ms','Bahasa Melayu'],['tr','Türkçe']])el.add(new Option(t,v));}else el.type=type;if(name==='userId')el.required=true;if(name==='level')el.min='1';label.append(el);form.append(label);}
 const button=document.createElement('button');button.textContent='منح اشتراك مجاني';button.type='submit';const status=document.createElement('p');status.setAttribute('role','status');form.append(button,status);root.replaceChildren(form);
 form.onsubmit=async e=>{e.preventDefault();button.disabled=true;try{const d=new FormData(form);await request('/academy/api/free-grants',{userId:d.get('userId'),scope:{language:d.get('language'),level:d.get('level')?Number(d.get('level')):null,course:d.get('course')||null,endsAt:d.get('expiry')?new Date(d.get('expiry')+'T23:59:59').getTime():null}});status.textContent='تم منح الاشتراك.';}catch{status.textContent='تعذر منح الاشتراك.';}finally{button.disabled=false;}};
}
