#!/usr/bin/env bash
set -euo pipefail
cd /workspaces/myprof || exit 1

echo '=== Synchronizing latest Pages CMS edits ==='
git pull --rebase origin main
mkdir -p assets scripts

cat > assets/catalog-pages.js <<'JS'
/* MyProf catalog: separate category pages and dedicated product details. */
(() => {
  'use strict';
  let catalog = null;
  const LANGS = ['ar', 'en', 'fr'];
  const M = {
    ar: { books:'الكتب الرقمية', courses:'الكورسات المسجلة', booksSub:'استكشف الكتب واختر ما يناسبك', coursesSub:'اختر الكورس المناسب لتبدأ التعلم', details:'عرض التفاصيل', go:'فلننطلق', back:'العودة إلى القائمة', home:'العودة إلى الرئيسية', price:'السعر', language:'لغة المحتوى', emptyBooks:'لا توجد كتب معروضة حاليًا', emptyCourses:'لا توجد كورسات معروضة حاليًا', noLink:'الرابط غير متاح حاليًا', search:'ابحث عن كتاب أو كورس', notFound:'هذا المنتج غير متاح حاليًا', all:'جميع المنتجات' },
    en: { books:'Digital Books', courses:'Recorded Courses', booksSub:'Discover our books and choose what suits you', coursesSub:'Find your next learning course', details:'View details', go:'Let’s go', back:'Back to catalog', home:'Back to home', price:'Price', language:'Content language', emptyBooks:'No books available yet', emptyCourses:'No courses available yet', noLink:'Link not available yet', search:'Search books or courses', notFound:'This product is currently unavailable', all:'All products' },
    fr: { books:'Livres numériques', courses:'Cours enregistrés', booksSub:'Découvrez les livres et choisissez le vôtre', coursesSub:'Choisissez votre prochain cours', details:'Voir les détails', go:'C’est parti', back:'Retour au catalogue', home:'Retour à l’accueil', price:'Prix', language:'Langue du contenu', emptyBooks:'Aucun livre disponible pour le moment', emptyCourses:'Aucun cours disponible pour le moment', noLink:'Lien temporairement indisponible', search:'Rechercher un livre ou un cours', notFound:'Ce produit est indisponible', all:'Tous les produits' }
  };
  const $ = (s,root=document) => root.querySelector(s);
  const el = (tag,cls,text) => {
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text!==undefined)node.textContent=text;
    return node;
  };
  function lang(){return LANGS.includes(document.documentElement.lang)?document.documentElement.lang:'ar';}
  function t(key){return M[lang()][key]||M.ar[key];}
  function local(item,key){return item[key+'_'+lang()]||item[key+'_ar']||item[key+'_en']||item[key+'_fr']||item[key]||'';}
  function website(value){
    if(!value)return '';
    try { const u=new URL(value,location.href); return ['https:','http:'].includes(u.protocol)?u.href:''; }
    catch { return ''; }
  }
  function image(value){return website(value);}
  function a(text,href,cls){const n=el('a',cls,text);n.href=href;return n;}
  function path(kind,item){return '#item/'+kind+'/'+encodeURIComponent(item.id||'');}
  function products(kind){return Array.isArray(catalog?.[kind])?catalog[kind]:[];}
  function cover(item,kind,cls){
    const wrap=el('div',cls);
    const src=image(item.image);
    if(src){const pic=el('img');pic.src=src;pic.alt=local(item,'title');pic.loading='lazy';wrap.append(pic);}
    else wrap.append(el('span','catalog-fallback',kind==='books'?'📖':'🎓'));
    return wrap;
  }
  function card(item,kind){
    const c=el('article','mp-catalog-card');
    const title=local(item,'title');
    c.append(cover(item,kind,'mp-catalog-cover'));
    const body=el('div','mp-catalog-body');
    if(item.language)body.append(el('span','mp-chip',String(item.language).toUpperCase()));
    body.append(el('h3','',title));
    const desc=local(item,'description');
    if(desc)body.append(el('p','mp-summary',desc));
    if(item.price&&catalog?.settings?.show_prices!==false)body.append(el('p','mp-card-price',t('price')+': '+item.price));
    body.append(a(t('details'),path(kind,item),'button blue mp-catalog-cta'));
    c.append(body);
    return c;
  }
  function shell(){
    let page=$('#mpCatalogPage');
    if(!page){page=el('div','mp-page');page.id='mpCatalogPage';page.hidden=true;$('#home').append(page);}
    return page;
  }
  function clearPage(){const page=shell();page.replaceChildren();return page;}
  function head(page,title,subtitle,backHref){
    const area=el('div','mp-catalog-heading');
    area.append(a('← '+t('home'),'#home','mp-text-back'));
    area.append(el('h1','',title));
    if(subtitle)area.append(el('p','',subtitle));
    if(backHref)area.append(a('← '+t('back'),backHref,'mp-text-back'));
    page.append(area);
  }
  function list(kind){
    const page=clearPage();
    head(page,t(kind),t(kind==='books'?'booksSub':'coursesSub'));
    const items=products(kind);
    if(!items.length){page.append(el('p','mp-empty',t(kind==='books'?'emptyBooks':'emptyCourses')));return;}
    const input=el('input','mp-search');
    input.type='search';input.placeholder=t('search');input.setAttribute('aria-label',t('search'));
    page.append(input);
    const grid=el('div','mp-catalog-grid');page.append(grid);
    function show(q=''){
      grid.replaceChildren();
      const matches=items.filter(it=>(local(it,'title')+' '+local(it,'description')+' '+local(it,'details')).toLocaleLowerCase().includes(q.toLocaleLowerCase()));
      if(!matches.length)grid.append(el('p','mp-empty',t('notFound')));
      matches.forEach(item=>grid.append(card(item,kind)));
    }
    input.addEventListener('input',()=>show(input.value.trim()));
    show();
  }
  function detail(kind,id){
    const item=products(kind).find(it=>String(it.id)===id);
    const page=clearPage();
    if(!item){head(page,t('notFound'),'', '#catalog/'+kind);page.append(a(t('back'),'#catalog/'+kind,'button blue'));return;}
    page.append(a('← '+t('back'),'#catalog/'+kind,'mp-text-back mp-return'));
    const layout=el('article','mp-item-detail');
    layout.append(cover(item,kind,'mp-detail-cover'));
    const info=el('div','mp-detail-info');
    if(item.language)info.append(el('span','mp-chip',String(item.language).toUpperCase()));
    info.append(el('h1','',local(item,'title')));
    const description=local(item,'description');
    if(description)info.append(el('p','mp-detail-summary',description));
    const details=local(item,'details');
    if(details)info.append(el('div','mp-detail-description',details));
    if(item.price&&catalog?.settings?.show_prices!==false)info.append(el('strong','mp-detail-price',t('price')+': '+item.price));
    const target=website(item.url);
    if(target){
      const cta=a(local(item,'button')||t('go'),target,'button blue mp-main-cta');
      cta.target='_blank';cta.rel='noopener noreferrer';info.append(cta);
    }else{info.append(el('p','mp-empty',t('noLink')));}
    layout.append(info);page.append(layout);
    document.title=local(item,'title')+' | My Prof';
  }
  function route(){
    if(!catalog)return;
    const hash=decodeURIComponent(location.hash||'#home');
    const match=hash.match(/^#(catalog|item)\/(books|courses)(?:\/(.*))?$/);
    const page=shell();
    const on=!!match;
    document.body.classList.toggle('mp-catalog-active',on);
    page.hidden=!on;
    if(!on){document.title=(catalog.settings?.brand||'My Prof')+' | '+(catalog.settings?.tagline||'');return;}
    const [,mode,kind,id]=match;
    if(mode==='catalog')list(kind);else detail(kind,id||'');
    window.scrollTo({top:0,behavior:'instant'});
  }
  function editHomeCards(){
    for(const kind of ['books','courses']){
      const section=document.getElementById(kind);
      if(!section)continue;
      const grid=section.querySelector('.products');
      if(grid){grid.replaceChildren();products(kind).slice(0,3).forEach(item=>grid.append(card(item,kind)));}
      const more=a(t('all')+' ←','#catalog/'+kind,'button blue mp-all-products');
      section.querySelector('.mp-all-products')?.remove();
      section.append(more);
    }
  }
  function improveLinks(){
    document.querySelectorAll('a[href="#books"],a[href="#courses"]').forEach(node=>{
      const kind=node.getAttribute('href').slice(1);
      node.href='#catalog/'+kind;
    });
  }
  document.addEventListener('click',event=>{
    const anchor=event.target.closest('a[href="#books"],a[href="#courses"]');
    if(!anchor)return;
    event.preventDefault();
    location.hash='#catalog/'+anchor.getAttribute('href').slice(1);
  },true);
  window.addEventListener('hashchange',route);
  document.querySelectorAll('[data-lang]').forEach(btn=>btn.addEventListener('click',()=>{
    setTimeout(()=>{editHomeCards();improveLinks();route();},0);
  }));
  (async()=>{
    try{
      const resp=await fetch('data/catalog.json',{cache:'no-store'});
      if(!resp.ok)throw new Error('Cannot load products');
      catalog=await resp.json();
      const dynamic=$('#dynamicSections');
      const obs=new MutationObserver(()=>{editHomeCards();improveLinks();route();});
      obs.observe(dynamic,{childList:true});
      editHomeCards();improveLinks();route();
    }catch(err){console.error('MyProf catalog:',err);}
  })();
})();
JS

cat > assets/catalog-pages.css <<'CSS'
/* Product catalogs and dedicated detail pages */
.mp-page[hidden]{display:none!important}
.mp-catalog-active #home>.hero,.mp-catalog-active #dynamicSections{display:none!important}
.mp-page{min-height:70vh;max-width:1250px;margin:auto;padding:14px 0 35px}
.mp-catalog-heading{margin-bottom:27px}.mp-catalog-heading h1{font-size:clamp(30px,3.5vw,46px);color:var(--navy);line-height:1.3;margin:14px 0 6px}
.mp-catalog-heading p{color:var(--muted);font-size:16px;margin:0}
.mp-text-back{color:var(--blue);font-weight:750;display:inline-block;margin-bottom:12px}
.mp-catalog-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:23px}
.mp-catalog-card{overflow:hidden;display:flex;flex-direction:column;background:white;border:1px solid var(--line);border-radius:24px;box-shadow:var(--shadow);min-width:0}
.mp-catalog-cover{height:245px;display:grid;place-items:center;background:linear-gradient(140deg,#edf5ff,#f5f8fc)}
.mp-catalog-cover img,.mp-detail-cover img{height:100%;width:100%;object-fit:contain;padding:17px}
.mp-catalog-body{padding:22px;display:flex;flex-direction:column;align-items:flex-start;flex:1}
.mp-chip{background:#eaf3ff;color:#17579b;padding:3px 12px;border-radius:999px;font-size:12px;font-weight:750}
.mp-catalog-body h3{margin:12px 0 6px;color:var(--navy);font-size:21px;line-height:1.45}
.mp-summary{font-size:14px;line-height:1.85;color:var(--muted);margin:2px 0 14px;white-space:pre-line}
.mp-card-price{font-weight:800;color:var(--navy);margin:0 0 12px}
.mp-catalog-cta{margin-top:auto;width:100%}
.mp-catalog-grid .catalog-fallback,.mp-detail-cover .catalog-fallback{font-size:85px}
.mp-search{width:100%;max-width:460px;padding:13px 17px;border:1px solid #d7e3f4;border-radius:14px;margin:0 0 23px;background:#fff;color:var(--navy)}
.mp-empty{color:var(--muted);font-weight:600;padding:12px}
.mp-item-detail{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:34px;padding:35px;border:1px solid var(--line);border-radius:27px;background:#fff;box-shadow:var(--shadow);align-items:start}
.mp-detail-cover{display:grid;place-items:center;min-height:350px;aspect-ratio:4/4;background:#f0f6ff;border-radius:20px;overflow:hidden}
.mp-detail-info h1{font-size:clamp(26px,3vw,42px);color:var(--navy);line-height:1.35;margin:15px 0}
.mp-detail-summary{font-size:17px;line-height:2;color:var(--muted);white-space:pre-line}
.mp-detail-description{font-size:16px;line-height:2;white-space:pre-line;margin:17px 0 24px;color:var(--text)}
.mp-detail-price{display:block;margin:10px 0 20px;font-size:19px;color:var(--navy)}
.mp-main-cta{min-width:210px;background:var(--orange)!important;font-size:17px}
.mp-all-products{margin-top:18px}
@media(max-width:1000px){.mp-catalog-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:760px){.mp-page{padding:16px 2px 25px}.mp-item-detail{grid-template-columns:1fr;gap:16px;padding:15px;border-radius:20px}.mp-detail-cover{min-height:250px;aspect-ratio:4/3}.mp-detail-info{padding:8px}.mp-catalog-grid{gap:12px}.mp-catalog-cover{height:165px}.mp-catalog-body{padding:13px}.mp-catalog-body h3{font-size:16px}.mp-summary{font-size:12px}.mp-main-cta{width:100%}.mp-catalog-heading h1{font-size:28px}}
@media(max-width:380px){.mp-catalog-grid{grid-template-columns:1fr}.mp-catalog-cover{height:240px}}
CSS

python3 - <<'PY'
from pathlib import Path
import json, re
p=Path('index.html'); html=p.read_text(encoding='utf-8')
for tag in ['<link rel="stylesheet" href="assets/catalog-pages.css">','<script src="assets/catalog-pages.js" defer></script>']:
    if tag not in html: html=html.replace('</head>',tag+'</head>',1)
p.write_text(html,encoding='utf-8')

p=Path('scripts/build.py'); s=p.read_text(encoding='utf-8')
if "'id':f.stem" not in s:
    s=s.replace("if isinstance(obj,dict) and obj.get('published',True): found.append(obj)","if isinstance(obj,dict) and obj.get('published',True):\n            obj['id']=f.stem\n            found.append(obj)")
p.write_text(s,encoding='utf-8')

# Replace the generic storefront placeholder: it is NOT an actual book.
p=Path('content/books/myprof-store.json')
if p.exists():
    value=json.loads(p.read_text(encoding='utf-8'))
    value['published']=False
    p.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

# CMS fields: customer-facing product details and customizable button in 3 languages.
p=Path('.pages.yml'); s=p.read_text(encoding='utf-8')
for group in ['courses','books']:
    start=s.index('\n  - name: '+group+'\n')+1
    end=s.find('\n  - name: ',start+5)
    if end<0:end=len(s)
    chunk=s[start:end]
    if 'name: details_ar' not in chunk:
        fields=''
        for language,title in [('ar','العربية'),('en','English'),('fr','Français')]:
            fields+=f'      - name: details_{language}\n        label: تفاصيل المنتج - {title}\n        type: text\n'
        for language,title in [('ar','العربية'),('en','English'),('fr','Français')]:
            fields+=f'      - name: button_{language}\n        label: نص زر الانتقال - {title}\n        type: string\n'
        insert=chunk.find('      - name: image\n')
        if insert<0:raise SystemExit('Could not locate image field in '+group)
        chunk=chunk[:insert]+fields+chunk[insert:]
        s=s[:start]+chunk+s[end:]
p.write_text(s,encoding='utf-8')

# Add product metadata example and preserve all existing values.
p=Path('content/courses/arabic-reading.json')
if p.exists():
    value=json.loads(p.read_text(encoding='utf-8'))
    defaults={
        'details_ar':'كورس مسجل لتعلم قراءة الحروف والكلمات العربية من البداية، مع شرح باللغة الإنجليزية. يمكنك الاطلاع على المحتوى والتسجيل عبر الرابط الخارجي.',
        'details_en':'A recorded beginner course introducing Arabic letters, words and reading, explained in English. Visit the course platform for full enrollment information.',
        'details_fr':'Un cours enregistré pour débuter la lecture en arabe avec des explications en anglais. Consultez la plateforme pour vous inscrire.',
        'button_ar':'فلننطلق','button_en':"Let's go",'button_fr':"C'est parti"
    }
    for key,val in defaults.items():value.setdefault(key,val)
    p.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
PY

node --check assets/catalog-pages.js
python3 -m py_compile scripts/build.py
python3 scripts/build.py
python3 - <<'PY'
import json
from pathlib import Path
catalog=json.loads(Path('_site/data/catalog.json').read_text())
assert all('id' in item for kind in ('books','courses') for item in catalog[kind])
assert all(item.get('title_ar')!='متجر كتب My Prof' for item in catalog['books'])
assert '<script src="assets/catalog-pages.js" defer></script>' in Path('_site/index.html').read_text()
print('Verified categories and individual product IDs.')
PY

git add index.html assets/catalog-pages.js assets/catalog-pages.css scripts/build.py .pages.yml content/books/myprof-store.json content/courses/arabic-reading.json
git commit -m "Create separate catalogs and individual product pages editable in Pages CMS"
git push origin main
echo 'DONE: Catalog pages, product details, CMS fields and external buttons deployed.'
