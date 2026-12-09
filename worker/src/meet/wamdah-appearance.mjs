// Public appearance only; no meeting/user data or executable HTML is editable.
const fields={
 home:{title:'header h1',back:'header>a:first-child',account:'header>a[href="/meet/account"]',headline:'#welcome h2',description:'#welcome .welcome-copy p:first-of-type',welcomeAccount:'#welcomeAccount',devices:'#welcome a[href="/meet/devices"]',welcomeIcon:'.welcome-mark',install:'#installMeet',body:'body'},
 account:{title:'h1',back:'body>a[href="/meet"]',loginMode:'#modeLogin',registerMode:'#modeRegister',email:'#form label:has(input[name="email"])',password:'#form label:has(input[name="password"])',show:'#form label:has(#show)',remember:'#rememberLabel',login:'#form button[value="login"]',register:'#pilotRegister',reset:'#emailReset',first:'#signupNames label:first-child',last:'#signupNames label:last-child',profile:'#profile h2',body:'body'}
};
const fonts=['system-ui','Arial','Tahoma','Georgia','sans-serif','serif'];
const langs=['ar','en','fr'];
const color=v=>typeof v==='string'&&/^#[a-fA-F0-9]{6}$/.test(v);
const reply=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}});
export function cleanAppearance(d){
 if(!d||!Object.hasOwn(fields,d.page)||!langs.includes(d.lang)||!Object.hasOwn(fields[d.page],d.key))return null;
 const v=d.value;if(v===null)return{page:d.page,lang:d.lang,key:d.key,value:null};
 if(!v||typeof v!=='object'||Array.isArray(v))return null;
 const o={};
 for(const k of Object.keys(v)){
  const x=v[k];
  if(k==='text'&&d.key!=='body'&&d.key!=='welcomeIcon'&&typeof x==='string'&&x.length<=1000)o.text=x;
  else if((k==='color'||k==='backgroundColor')&&color(x))o[k]=x;
  else if(k==='fontSize'&&Number.isInteger(x)&&x>=10&&x<=80)o.fontSize=x;
  else if(k==='fontFamily'&&fonts.includes(x))o.fontFamily=x;
  else if(k==='image'&&d.page==='home'&&d.key==='welcomeIcon'&&typeof x==='string'&&x.length<=85000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(x))o.image=x;
  else return null;
 }
 return {page:d.page,lang:d.lang,key:d.key,value:o};
}
export async function appearanceStorage(storage,data){
 if(!data||!Object.hasOwn(fields,data.page)||!langs.includes(data.lang))return reply({error:'invalid_request'},400);
 const key='appearance:'+data.page+':'+data.lang;
 if(data.action==='appearance-read')return reply({items:await storage.get(key)||{}});
 const clean=cleanAppearance(data);if(!clean)return reply({error:'invalid_request'},400);
 return storage.transaction(async tx=>{const items=await tx.get(key)||{};if(clean.value===null)delete items[clean.key];else items[clean.key]=clean.value;if(JSON.stringify(items).length>110000)return reply({error:'too_large'},413);await tx.put(key,items);return reply({items});});
}
export async function appearanceRoute(request,env,{authenticateWamdah,firstParty,identityStub,internal,languageFor}){
 const page=new URL(request.url).searchParams.get('page');const lang=languageFor(request);
 if(!Object.hasOwn(fields,page))return reply({error:'invalid_request'},400);
 if(request.method==='GET'){
  if(!env.WAMDAH_IDENTITIES)return reply({items:{},isAdmin:false});
  const user=await authenticateWamdah(request,env);const r=await internal(identityStub(env,'meet-appearance-v1'),{action:'appearance-read',page,lang});
  if(!r.ok)return reply({error:'unavailable'},503);return reply({...await r.json(),isAdmin:user?.isAdmin===true});
 }
 if(request.method!=='POST'||!firstParty(request))return reply({error:'forbidden'},403);
 if(!env.WAMDAH_IDENTITIES||!(await authenticateWamdah(request,env))?.isAdmin)return reply({error:'forbidden'},403);
 if(Number(request.headers.get('content-length')||0)>115000)return reply({error:'too_large'},413);
 const raw=await request.text();if(raw.length>115000)return reply({error:'too_large'},413);
 let d;try{d=JSON.parse(raw)}catch{return reply({error:'invalid_request'},400)}
 const clean=cleanAppearance({...d,page,lang});if(!clean)return reply({error:'invalid_request'},400);
 return internal(identityStub(env,'meet-appearance-v1'),{action:'appearance-write',...clean});
}
export const appearanceScript='<script src="/meet/appearance.js" defer></script>';
export const appearanceJs='('+function(fields,fonts){
 const page=location.pathname==='/meet'?'home':location.pathname==='/meet/account'?'account':null;if(!page)return;
 const endpoint='/meet/api/appearance?page='+page,lang=document.documentElement.lang||'ar';
 const labels=({ar:['تعديل مباشر','إنهاء التعديل','النص','لون النص (#RRGGBB)','لون الخلفية (#RRGGBB)','حجم الخط','نوع الخط','اختيار صورة','حفظ','إلغاء','استعادة الأصل','تعذّر الحفظ','تم الحفظ'],en:['Edit page','Finish editing','Text','Text color (#RRGGBB)','Background (#RRGGBB)','Font size','Font','Select image','Save','Cancel','Restore default','Save failed','Saved'],fr:['Modifier la page','Terminer','Texte','Couleur du texte (#RRGGBB)','Fond (#RRGGBB)','Taille','Police','Choisir une image','Enregistrer','Annuler','Rétablir','Échec de l’enregistrement','Enregistré']})[lang]||['Edit page','Finish editing','Text','Text color','Background','Font size','Font','Select image','Save','Cancel','Reset','Save failed','Saved'];
 const nodes=new Map();let items={},editing=false,admin=false,busy=false;
 function el(tag,attrs={},text=''){const e=document.createElement(tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);if(text)e.textContent=text;return e}
 function capture(){for(const[key,sel]of Object.entries(fields[page])){const e=document.querySelector(sel);if(!e)continue;const text=[...e.childNodes].find(n=>n.nodeType===3&&n.nodeValue.trim());nodes.set(key,{e,text,original:text?.nodeValue,style:{color:e.style.color,backgroundColor:e.style.backgroundColor,fontSize:e.style.fontSize,fontFamily:e.style.fontFamily},svg:e.querySelector('svg')})}}
 function render(){for(const[k,n]of nodes){const v=items[k]||{};if(n.text)n.text.nodeValue=v.text??n.original;for(const s of ['color','backgroundColor','fontSize','fontFamily'])n.e.style[s]=v[s]===undefined?n.style[s]:s==='fontSize'?v[s]+'px':v[s];if(k==='welcomeIcon'){n.e.querySelector('[data-meet-custom-image]')?.remove();if(n.svg)n.svg.style.display=v.image?'none':'';if(v.image){const im=el('img',{'data-meet-custom-image':'1',alt:'',src:v.image});im.style.cssText='width:100%;height:100%;object-fit:contain;border-radius:inherit';n.e.append(im)}}}}
 async function send(data){const r=await fetch(endpoint,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});if(!r.ok)throw Error('save');items=(await r.json()).items;render()}
 async function imageData(file){if(!file||file.size>10*1024*1024)throw Error('image');const im=await createImageBitmap(file);try{const scale=Math.min(1,360/Math.max(im.width,im.height)),c=el('canvas');c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));c.getContext('2d').drawImage(im,0,0,c.width,c.height);const data=c.toDataURL('image/jpeg',.8);if(data.length>85000)throw Error('image');return data}finally{im.close()}}
 function open(key){if(!admin||!editing||busy)return;const n=nodes.get(key);if(!n)return;const v=items[key]||{},dialog=el('dialog');dialog.style.cssText='max-width:min(92vw,480px);width:100%;padding:18px;background:#20182d;color:white;border:1px solid #9e84c8;border-radius:12px;box-sizing:border-box';const form=el('form');dialog.append(form);const inputs={};
 const add=(name,label,tag='input')=>{const l=el('label',{},label),i=el(tag);l.style.cssText='display:block;margin:8px 0';i.style.cssText='display:block;width:100%;box-sizing:border-box;margin-top:4px';l.append(i);form.append(l);inputs[name]=i;return i};
 if(n.text&&key!=='body'&&key!=='welcomeIcon')add('text',labels[2],'textarea').value=v.text??n.text.nodeValue.trim();
 add('color',labels[3]).value=v.color||'';add('backgroundColor',labels[4]).value=v.backgroundColor||'';const sz=add('fontSize',labels[5]);sz.type='number';sz.min=10;sz.max=80;sz.value=v.fontSize||'';
 const select=add('fontFamily',labels[6],'select');select.append(el('option',{value:''},'—'));for(const f of fonts)select.append(el('option',{value:f},f));select.value=v.fontFamily||'';
 if(key==='welcomeIcon'){const file=add('image',labels[7]);file.type='file';file.accept='image/png,image/jpeg,image/webp'}
 const status=el('p',{role:'status'});form.append(status);const save=el('button',{type:'submit'},labels[8]),cancel=el('button',{type:'button'},labels[9]),reset=el('button',{type:'button'},labels[10]);form.append(save,cancel,reset);
 cancel.onclick=()=>{if(!busy)dialog.close()};dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();
 const run=async value=>{if(busy)return;busy=true;save.disabled=cancel.disabled=reset.disabled=true;try{await send({key,value});dialog.close();notice.textContent=labels[12]}catch{status.textContent=labels[11]}finally{busy=false;save.disabled=cancel.disabled=reset.disabled=false}};
 reset.onclick=()=>run(null);
 form.onsubmit=async e=>{e.preventDefault();if(busy)return;try{const result={};for(const [k,i]of Object.entries(inputs)){if(k==='image'){if(i.files[0])result.image=await imageData(i.files[0]);else if(v.image)result.image=v.image}else if(k==='text')result.text=i.value;else if(i.value)result[k]=k==='fontSize'?Number(i.value):i.value}await run(result)}catch{status.textContent=labels[11]}};
 }
 const bar=el('div'),toggle=el('button',{type:'button'},labels[0]),background=el('button',{type:'button',hidden:''},labels[4]),notice=el('span',{role:'status'});bar.id='wamdahAppearanceBar';bar.style.cssText='position:fixed;bottom:12px;left:12px;z-index:10000;display:flex;flex-wrap:wrap;gap:6px;max-width:90vw;background:#20182d;color:white;padding:8px;border-radius:12px';bar.append(toggle,background,notice);
 toggle.onclick=()=>{editing=!editing;toggle.textContent=labels[editing?1:0];background.hidden=!editing;for(const [key,n]of nodes)if(key!=='body'){n.e.style.outline=editing?'2px dashed #c8a8ff':'';n.e.style.outlineOffset=editing?'2px':''}};
 background.onclick=()=>open('body');
 document.addEventListener('click',e=>{if(document.body.classList.contains('meeting-active')||!editing||bar.contains(e.target)||e.target.closest('dialog'))return;for(const [key,n]of [...nodes].reverse()){if(key==='body'||!n.e.contains(e.target))continue;if(e.target.closest('input,select,textarea'))return;e.preventDefault();e.stopImmediatePropagation();open(key);break}},true);
 capture();fetch(endpoint,{credentials:'same-origin',cache:'no-store'}).then(async r=>{if(!r.ok)return;const data=await r.json();items=data.items||{};render();admin=data.isAdmin===true;if(admin)document.body.append(bar)}).catch(()=>{});
}.toString()+')('+JSON.stringify(fields)+','+JSON.stringify(fonts)+');';
