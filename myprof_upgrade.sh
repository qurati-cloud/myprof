#!/usr/bin/env bash
set -euo pipefail
cd /workspaces/myprof
mkdir -p content/texts content/courses content/books assets/uploads scripts .github/workflows
STAMP=$(date +%Y%m%d-%H%M%S)
mkdir -p "backups/$STAMP"
for f in index.html .pages.yml content/site.json; do [ ! -f "$f" ] || cp "$f" "backups/$STAMP/$(basename "$f")"; done
cat > scripts/setup.py <<'PY'
import json
from pathlib import Path
P=Path('.')
def save(path,obj):
    f=P/path;f.parent.mkdir(parents=True,exist_ok=True);f.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf8')

texts={
'ar':{'home':'الرئيسية','courses':'الكورسات','books':'الكتب','private':'الدروس الخصوصية','institutions':'للمؤسسات','contact':'التواصل','about':'من نحن','eyebrow':'منصة تعليمية متكاملة','hero_title':'طريقك إلى النجاح يبدأ هنا','hero_description':'اكتشف الكورسات التعليمية والكتب الرقمية وطوّر مهاراتك مع My Prof.','explore_courses':'اكتشف الكورسات','explore_books':'تصفح الكتب','services_title':'ماذا نقدم؟','services_description':'خدمات تعليمية تناسب احتياجاتك','service_course_title':'كورسات مسجلة','service_course_text':'تعلم في الوقت المناسب لك.','service_book_title':'كتب رقمية','service_book_text':'كتب ومصادر تعليمية رقمية.','service_private_title':'دروس خصوصية','service_private_text':'دروس مباشرة عبر الإنترنت.','service_institution_title':'خدمات المؤسسات','service_institution_text':'مدرسون مؤهلون للمدارس والمؤسسات.','about_title':'التعليم طريق إلى فرص جديدة','about_text':'My Prof منصة تعليمية لخدمة الأفراد والمؤسسات.','feature_one':'تعلم مرن','feature_two':'محتوى متنوع','feature_three':'ثلاث لغات','courses_title':'الكورسات المسجلة','courses_description':'ابدأ التعلم من أي مكان وفي أي وقت','books_title':'المكتبة الرقمية','books_description':'اكتشف كتبنا ومصادرنا التعليمية','private_title':'الدروس الخصوصية أونلاين','private_description':'أرسل طلبك وسنتواصل معك لمناقشة التفاصيل.','institutions_title':'خدمات المدارس والمؤسسات','institutions_description':'نساعد المدارس والمؤسسات في الوصول إلى مدرسين أكفاء.','contact_title':'تواصل معنا','contact_description':'نسعد باستفساراتك ومقترحاتك.','name':'الاسم الكامل','email':'البريد الإلكتروني','subject':'المادة المطلوبة','level':'المستوى الدراسي','details':'تفاصيل إضافية','organization':'اسم المؤسسة','person':'اسم الشخص المسؤول','phone':'رقم الهاتف','requirements':'ما نوع المدرسين أو الخدمات المطلوبة؟','send':'إرسال الطلب','buy_course':'احصل على الكورس','buy_book':'احصل على الكتاب','price':'السعر','footer':'طريقك إلى النجاح. كورسات وكتب وخدمات تعليمية.','copyright':'جميع الحقوق محفوظة','privacy':'الخصوصية','privacy_text':'نحترم خصوصيتك. تُستخدم المعلومات التي ترسلها فقط للتواصل بشأن طلبك.','back':'العودة','more':'المزيد'},
'en':{'home':'Home','courses':'Courses','books':'Books','private':'Private lessons','institutions':'Institutions','contact':'Contact','about':'About','eyebrow':'Your learning platform','hero_title':'Your Way to Success Starts Here','hero_description':'Discover online courses, digital books and educational services with My Prof.','explore_courses':'Explore courses','explore_books':'Browse books','services_title':'What we offer','services_description':'Learning that suits your needs','service_course_title':'Recorded courses','service_course_text':'Learn at your own pace.','service_book_title':'Digital books','service_book_text':'Helpful educational resources.','service_private_title':'Private lessons','service_private_text':'Live online lessons.','service_institution_title':'For institutions','service_institution_text':'Qualified teachers for schools.','about_title':'Education opens opportunities','about_text':'My Prof supports individuals and institutions through accessible education.','feature_one':'Flexible learning','feature_two':'Diverse content','feature_three':'Three languages','courses_title':'Recorded courses','courses_description':'Learn anytime, anywhere','books_title':'Digital library','books_description':'Discover our learning resources','private_title':'Online private lessons','private_description':'Send a request and we will contact you.','institutions_title':'Schools & institutions','institutions_description':'Find qualified teachers for your organization.','contact_title':'Contact us','contact_description':'We welcome your questions and suggestions.','name':'Full name','email':'Email address','subject':'Subject','level':'Academic level','details':'Additional details','organization':'Organization','person':'Contact person','phone':'Phone','requirements':'Teachers or services needed','send':'Send request','buy_course':'Get course','buy_book':'Get book','price':'Price','footer':'Your way to success. Courses, books and educational services.','copyright':'All rights reserved','privacy':'Privacy','privacy_text':'We respect your privacy. Your submitted details are used only to respond to your enquiry.','back':'Back','more':'More'},
'fr':{'home':'Accueil','courses':'Cours','books':'Livres','private':'Cours particuliers','institutions':'Institutions','contact':'Contact','about':'À propos','eyebrow':'Votre plateforme éducative','hero_title':'Votre chemin vers la réussite commence ici','hero_description':'Découvrez des cours, des livres numériques et des services éducatifs avec My Prof.','explore_courses':'Voir les cours','explore_books':'Voir les livres','services_title':'Nos services','services_description':'Des services adaptés à vos besoins','service_course_title':'Cours enregistrés','service_course_text':'Apprenez à votre rythme.','service_book_title':'Livres numériques','service_book_text':'Des ressources éducatives.','service_private_title':'Cours particuliers','service_private_text':'Cours en ligne en direct.','service_institution_title':'Institutions','service_institution_text':'Enseignants qualifiés pour les écoles.','about_title':'L’éducation ouvre des portes','about_text':'My Prof accompagne les particuliers et les institutions dans leur apprentissage.','feature_one':'Apprentissage flexible','feature_two':'Contenu varié','feature_three':'Trois langues','courses_title':'Cours enregistrés','courses_description':'Apprenez où et quand vous voulez','books_title':'Bibliothèque numérique','books_description':'Découvrez nos ressources éducatives','private_title':'Cours particuliers en ligne','private_description':'Envoyez votre demande et nous vous contacterons.','institutions_title':'Écoles et institutions','institutions_description':'Trouvez des enseignants qualifiés pour votre établissement.','contact_title':'Contactez-nous','contact_description':'Vos questions et suggestions sont les bienvenues.','name':'Nom complet','email':'Adresse e-mail','subject':'Matière','level':'Niveau scolaire','details':'Informations complémentaires','organization':'Établissement','person':'Personne responsable','phone':'Téléphone','requirements':'Enseignants ou services recherchés','send':'Envoyer','buy_course':'Obtenir le cours','buy_book':'Obtenir le livre','price':'Prix','footer':'Votre chemin vers la réussite. Cours, livres et services éducatifs.','copyright':'Tous droits réservés','privacy':'Confidentialité','privacy_text':'Nous respectons votre vie privée. Les informations transmises servent uniquement à répondre à votre demande.','back':'Retour','more':'Plus'} }
for lang,d in texts.items():
    path=P/f'content/texts/{lang}.json'
    if path.exists():
        old=json.loads(path.read_text(encoding='utf8'));d={**d,**old}
    save(f'content/texts/{lang}.json',d)
site={'brand':'My Prof','tagline':'Your Way to Success','logo':'assets/myprof-logo.png','email':'alaatarabah.edu@gmail.com','website':'https://myprof.ca','udemy_url':'https://www.udemy.com/course/myprof_arabic01/?couponCode=ALAATARABAH','payhip_url':'https://payhip.com/myprofca','hero_image':'','about_image':'assets/myprof-logo.png','color_navy':'#10213e','color_blue':'#087cf0','color_orange':'#ff850d','color_background':'#f5f7fb','corner_radius':20,'default_language':'ar','show_prices':True,'show_services':True,'show_about':True,'show_courses':True,'show_books':True,'show_private':True,'show_institutions':True,'show_contact':True,'section_order':['services','about','courses','books','private','institutions','contact'],'social_instagram':'','social_facebook':'','social_youtube':'','social_tiktok':''}
p=P/'content/site.json'
if p.exists():
    old=json.loads(p.read_text(encoding='utf8'))
    for key in site:
        if key in old and old[key] not in (None,''): site[key]=old[key]
site['logo']='assets/myprof-logo.png'
save('content/site.json',site)

# Seed legacy cards only once (will be editable via Pages CMS)
if not list((P/'content/courses').glob('*.json')):
    save('content/courses/arabic-reading.json',{'title_ar':'كورس تعليم القراءة باللغة العربية','title_en':'Learn to Read Arabic','title_fr':'Apprendre à lire l’arabe','description_ar':'تعلم قراءة اللغة العربية من البداية بشرح باللغة الإنجليزية.','description_en':'Learn to read Arabic from the beginning, explained in English.','description_fr':'Apprenez à lire l’arabe avec des explications en anglais.','image':'','price':'','url':site['udemy_url'],'language':'en','published':True,'order':1})
if not list((P/'content/books').glob('*.json')):
    save('content/books/myprof-store.json',{'title_ar':'متجر كتب My Prof','title_en':'My Prof Bookstore','title_fr':'Librairie My Prof','description_ar':'تصفح الكتب الرقمية المتاحة عبر متجرنا.','description_en':'Browse digital books in our store.','description_fr':'Parcourez les livres numériques de notre boutique.','image':'','price':'','url':site['payhip_url'],'language':'','published':True,'order':1})

# Valid Pages CMS schema, each text field independently editable
lines=['media:','  input: assets/uploads','  output: /assets/uploads','','content:']
def field(name,label,typ='string',indent=6):
    s=' '*indent
    return [f'{s}- name: {name}',f'{s}  label: {label}',f'{s}  type: {typ}']
for language,label in [('ar','النصوص العربية'),('en','English texts'),('fr','Textes français')]:
    lines += [f'  - name: texts_{language}',f'    label: {label}','    type: file',f'    path: content/texts/{language}.json','    format: json','    fields:']
    for key in texts[language]:
        lines+=field(key,key, 'text' if ('description' in key or 'text' in key or key in ('footer','privacy_text')) else 'string')
lines+=['  - name: settings','    label: الإعدادات والتصميم','    type: file','    path: content/site.json','    format: json','    fields:']
for key,val in site.items():
    typ=('image' if key in ('logo','hero_image','about_image') else 'boolean' if isinstance(val,bool) else 'number' if isinstance(val,int) else 'string')
    if key=='section_order':
        lines+=['      - name: section_order','        label: ترتيب الأقسام (اسحب لتغيير الترتيب)','        type: select','        list: true','        options:','          values:']
        lines+=['            - '+v for v in ['services','about','courses','books','private','institutions','contact']]
    else: lines+=field(key,key,typ)
for kind,label in [('courses','الكورسات'),('books','الكتب')]:
    lines += [f'  - name: {kind}',f'    label: {label}','    type: collection',f'    path: content/{kind}','    format: json','    filename: "{primary}.json"','    fields:']
    for key in ['title_ar','title_en','title_fr','description_ar','description_en','description_fr','image','price','url','language','published','order']:
        typ='image' if key=='image' else 'boolean' if key=='published' else 'number' if key=='order' else 'text' if key.startswith('description') else 'string'
        lines+=field(key,key,typ)
(P/'.pages.yml').write_text('\n'.join(lines)+'\n',encoding='utf8')
print('Created editable CMS settings, all three translation files, and initial products.')
PY
python3 scripts/setup.py
cat > scripts/build.py <<'PY'
from pathlib import Path
import json,shutil
root=Path(__file__).resolve().parent.parent
out=root/'_site'
if out.exists(): shutil.rmtree(out)
out.mkdir()
for name in ['index.html','app.css','app.js','manifest.webmanifest','sw.js']:
    shutil.copy2(root/name,out/name)
shutil.copytree(root/'assets',out/'assets')
if (root/'CNAME').exists(): shutil.copy2(root/'CNAME',out/'CNAME')
def data(path):return json.loads((root/path).read_text(encoding='utf8'))
def items(folder):
    found=[]
    for f in (root/'content'/folder).glob('*.json'):
        obj=data(f.relative_to(root))
        if isinstance(obj,dict) and obj.get('published',True): found.append(obj)
    return sorted(found,key=lambda item:(item.get('order',999),item.get('title_en','')))
catalog={'settings':data('content/site.json'),'texts':{l:data('content/texts/'+l+'.json') for l in ('ar','en','fr')},'courses':items('courses'),'books':items('books')}
(out/'data').mkdir()
(out/'data/catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2),encoding='utf8')
(out/'.nojekyll').touch()
print('Build OK:',len(catalog['courses']),'courses,',len(catalog['books']),'books')
PY
cat > index.html <<'HTML'
<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#10213e"><meta name="description" content="My Prof - Your Way to Success"><title>My Prof | Your Way to Success</title><link rel="icon" href="assets/myprof-logo.png"><link rel="apple-touch-icon" href="assets/myprof-logo.png"><link rel="manifest" href="manifest.webmanifest"><link rel="stylesheet" href="app.css"><script src="app.js" defer></script></head>
<body>
<header class="topbar"><a href="#home" class="brand"><img id="brandLogo" src="assets/myprof-logo.png" alt="My Prof"></a><nav id="desktopNav" class="desktop-nav" aria-label="Navigation"></nav><div class="header-actions"><div class="language-switch"><button data-lang="ar">ع</button><button data-lang="en">EN</button><button data-lang="fr">FR</button></div></div></header>
<main id="home">
<section class="hero"><div class="hero-content"><span class="eyebrow" data-text="eyebrow"></span><h1 data-text="hero_title"></h1><p data-text="hero_description"></p><div class="hero-actions"><a class="button primary" href="#courses" data-text="explore_courses"></a><a class="button secondary" href="#books" data-text="explore_books"></a></div></div><div class="hero-visual" id="heroVisual"><img src="assets/myprof-logo.png" alt="My Prof" id="heroImage"></div></section>
<div id="dynamicSections"></div>
</main>
<footer><div class="footer-brand"><img id="footerLogo" src="assets/myprof-logo.png" alt="My Prof"><p data-text="footer"></p></div><div id="footerLinks"></div><p class="copyright">© <span id="year"></span> My Prof — <span data-text="copyright"></span></p></footer>
<nav id="bottomNav" class="bottom-nav" aria-label="Mobile navigation"></nav>
<dialog id="privacyDialog"><div class="dialog-head"><h2 data-text="privacy"></h2><button id="closePrivacy" type="button" aria-label="Close">✕</button></div><p data-text="privacy_text"></p></dialog>
</body></html>
HTML
cat > app.css <<'CSS'
:root{--navy:#10213e;--blue:#087cf0;--orange:#ff850d;--surface:#f5f7fb;--radius:20px;--text:#243149;--muted:#6f7c90}*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:100px}body{margin:0;font:16px/1.7 system-ui,-apple-system,Segoe UI,Arial,sans-serif;color:var(--text);background:#fff;padding-bottom:0}a{text-decoration:none;color:inherit}button,input,textarea{font:inherit}button{cursor:pointer}img{max-width:100%}.topbar{height:86px;padding:10px max(4%,calc((100vw - 1180px)/2));display:flex;justify-content:space-between;align-items:center;gap:18px;position:sticky;top:0;background:#fffffff0;backdrop-filter:blur(16px);z-index:20;box-shadow:0 3px 16px #10213e10}.brand img{width:190px;max-height:66px;object-fit:contain;display:block}.desktop-nav{display:flex;gap:19px;align-items:center;font-weight:650;font-size:13px}.desktop-nav a:hover{color:var(--blue)}.language-switch{display:flex;gap:4px}.language-switch button{border:1px solid #dee5f0;border-radius:10px;padding:6px 9px;background:white;font-size:12px}.language-switch button.active{background:var(--navy);color:white}.hero{background:linear-gradient(125deg,var(--navy),#173e75 60%,var(--blue));min-height:470px;display:grid;grid-template-columns:1.2fr .8fr;align-items:center;gap:30px;padding:66px max(5%,calc((100vw - 1140px)/2));color:white;overflow:hidden}.hero-content{max-width:700px}.eyebrow{display:inline-flex;padding:6px 15px;background:#ffffff20;border:1px solid #ffffff35;border-radius:40px}.hero h1{font-size:clamp(35px,4.5vw,60px);line-height:1.3;margin:16px 0}.hero p{color:#e1eaf7;font-size:18px}.hero-actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:22px}.button{display:inline-flex;justify-content:center;align-items:center;padding:11px 23px;border-radius:12px;font-weight:750;border:none;min-height:46px}.button.primary{background:var(--orange);color:white}.button.secondary{background:white;color:var(--navy)}.button.blue{background:var(--blue);color:white}.hero-visual{background:#ffffff14;border:1px solid #ffffff25;border-radius:30px;padding:30px;display:flex;align-items:center;justify-content:center;min-height:230px}.hero-visual img{max-height:240px;object-fit:contain}.section{padding:72px max(4%,calc((100vw - 1140px)/2))}.section.alt{background:var(--surface)}.section-heading{text-align:center;margin-bottom:35px}.section-heading h2{color:var(--navy);font-size:clamp(26px,3vw,36px);margin:0 0 4px}.section-heading p{color:var(--muted);margin:0}.cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:17px}.card{border:1px solid #e2e9f2;border-radius:var(--radius);padding:22px;background:white;box-shadow:0 6px 25px #1727470a}.card h3{color:var(--navy);margin:10px 0 5px}.card p{color:var(--muted);font-size:14px}.card .icon{display:grid;place-items:center;width:48px;height:48px;background:#eaf3ff;color:var(--blue);border-radius:14px;font-size:24px}.products{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}.product{overflow:hidden;border-radius:var(--radius);background:white;border:1px solid #e2e9f2;display:flex;flex-direction:column}.product-image{height:200px;display:flex;align-items:center;justify-content:center;background:#edf3ff;font-size:65px}.product-image img{height:100%;width:100%;object-fit:contain;padding:14px}.product-body{padding:20px;display:flex;flex-direction:column;align-items:flex-start;flex:1}.product h3{font-size:19px;color:var(--navy);margin:5px 0}.product p{color:var(--muted);margin:4px 0 12px}.product .button{margin-top:auto}.pill{font-size:12px;background:#fff0dc;color:#9f5200;border-radius:25px;padding:3px 10px}.price{font-weight:750;color:var(--navy)!important}.about-layout{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:40px}.about-photo{background:#e6f0ff;border-radius:25px;min-height:250px;display:grid;place-items:center;padding:25px}.about-photo img{max-height:260px}.features{display:flex;gap:9px;flex-wrap:wrap}.features span{padding:6px 13px;border-radius:30px;background:#e8f3ff;color:var(--navy);font-weight:650}.form-card{max-width:740px;margin:auto;background:white;border:1px solid #e4eaf3;border-radius:var(--radius);padding:28px;box-shadow:0 10px 35px #00000008}.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}.form-field{display:flex;flex-direction:column;gap:5px;margin-bottom:14px}.form-field label{font-weight:650}.form-field input,.form-field textarea{border:1px solid #cbd6e6;border-radius:11px;padding:12px;min-width:0;background:#fff;color:var(--text)}textarea{min-height:115px;resize:vertical}.contact-box{text-align:center;display:grid;gap:14px;justify-content:center}.contact-box a{color:var(--blue);font-weight:700}.contact-social{display:flex;justify-content:center;gap:12px;flex-wrap:wrap}.contact-social a{padding:6px 15px;background:#ecf4ff;border-radius:12px}footer{background:#101e35;color:#d6e0ed;padding:42px 5% 110px;text-align:center}.footer-brand img{max-width:190px;max-height:70px}.footer-brand p{margin:10px auto;max-width:600px}.footer-links{display:flex;gap:15px;flex-wrap:wrap;justify-content:center}.footer-links a:hover{text-decoration:underline}.copyright{font-size:12px;border-top:1px solid #ffffff22;margin-top:22px;padding-top:20px}.bottom-nav{display:none}dialog{border:0;border-radius:18px;padding:25px;max-width:520px;width:90%;box-shadow:0 20px 70px #0005}dialog::backdrop{background:#0006}.dialog-head{display:flex;justify-content:space-between;align-items:center}.dialog-head button{border:0;background:none;font-size:22px}[dir=ltr] .hero-content{text-align:left}@media(max-width:1000px){.desktop-nav{gap:10px;font-size:11px}.cards{grid-template-columns:repeat(2,1fr)}.products{grid-template-columns:repeat(2,1fr)}}@media(max-width:720px){html{scroll-padding-top:75px}.topbar{height:70px;padding:5px 4%}.brand img{max-width:155px;max-height:52px}.desktop-nav{display:none}.hero{grid-template-columns:1fr;padding:40px 6% 50px;min-height:auto;gap:20px}.hero h1{font-size:clamp(31px,8vw,43px)}.hero p{font-size:16px}.hero-visual{min-height:135px;padding:14px}.hero-visual img{max-height:110px}.section{padding:48px 5%}.cards,.products,.about-layout,.form-grid{grid-template-columns:1fr}.cards{gap:12px}.card{padding:19px}.form-card{padding:20px}.bottom-nav{position:fixed;display:flex;bottom:0;left:0;right:0;z-index:50;height:calc(66px + env(safe-area-inset-bottom));padding:5px 8px env(safe-area-inset-bottom);background:#fffffff7;border-top:1px solid #e7eaf0;box-shadow:0 -5px 25px #12213a16;justify-content:space-around;align-items:center;backdrop-filter:blur(18px)}.bottom-nav a{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:10px;font-weight:650;line-height:1.35;color:#647186}.bottom-nav a span{font-size:22px}.bottom-nav a.active{color:var(--blue)}footer{padding-bottom:100px}.hero-actions .button{padding:10px 16px;font-size:14px}.products{gap:14px}}
CSS
cat > app.js <<'JS'
'use strict';
const $=(s,root=document)=>root.querySelector(s);
const E=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const SECTIONS=['services','about','courses','books','private','institutions','contact'];
const KEYS={services:['services_title','services_description'],about:['about_title','about_text'],courses:['courses_title','courses_description'],books:['books_title','books_description'],private:['private_title','private_description'],institutions:['institutions_title','institutions_description'],contact:['contact_title','contact_description']};
const NAV=[['home','⌂','#home'],['courses','▶','#courses'],['books','▤','#books'],['private','◉','#private'],['contact','✉','#contact']];
let app=null,language='ar';
function txt(key){return app?.texts?.[language]?.[key]||app?.texts?.ar?.[key]||key}
function url(s){if(!s)return '';try{const u=new URL(s,location.href);return ['https:','http:','mailto:'].includes(u.protocol)?u.href:''}catch{return ''}}
function img(s){const u=url(s);return u&&!u.startsWith('mailto:')?u:''}
function setText(root=document){root.querySelectorAll('[data-text]').forEach(node=>node.textContent=txt(node.dataset.text))}
function heading(section){const box=E('div','section-heading');const h=E('h2','',txt(KEYS[section][0]));const p=E('p','',txt(KEYS[section][1]));box.append(h,p);return box}
function section(id,alt=false){const s=E('section','section'+(alt?' alt':''));s.id=id;s.append(heading(id));return s}
function link(name,href,cls){const a=E('a',cls,name);a.href=href;return a}
function services(s){const items=[['courses','▶','service_course_title','service_course_text'],['books','▤','service_book_title','service_book_text'],['private','◉','service_private_title','service_private_text'],['institutions','⌂','service_institution_title','service_institution_text']];const grid=E('div','cards');items.forEach(([id,icon,title,description])=>{const c=link('', '#'+id,'card');c.append(E('span','icon',icon),E('h3','',txt(title)),E('p','',txt(description)));grid.append(c)});s.append(grid)}
function about(s){const wrap=E('div','about-layout'),content=E('div'),visual=E('div','about-photo');content.append(E('p','',txt('about_text')));const features=E('div','features');['feature_one','feature_two','feature_three'].forEach(k=>features.append(E('span','',txt(k))));content.append(features);const photo=img(app.settings.about_image||app.settings.logo);if(photo){const i=E('img');i.src=photo;i.alt=app.settings.brand||'My Prof';visual.append(i)}wrap.append(content,visual);s.append(wrap)}
function products(s,kind){const grid=E('div','products');(app[kind]||[]).forEach(item=>{const card=E('article','product'),art=E('div','product-image'),photo=img(item.image);if(photo){const i=E('img');i.src=photo;i.alt=item['title_'+language]||item.title||'';i.loading='lazy';art.append(i)}else art.textContent=kind==='books'?'📖':'📚';const body=E('div','product-body');if(item.language)body.append(E('span','pill',item.language.toUpperCase()));body.append(E('h3','',item['title_'+language]||item.title_ar||item.title_en||item.title||''));const d=item['description_'+language]||item.description_ar||item.description||'';if(d)body.append(E('p','',d));if(item.price&&app.settings.show_prices!==false)body.append(E('p','price',txt('price')+': '+item.price));const target=url(item.url);if(target){const a=link(txt(kind==='books'?'buy_book':'buy_course'),target,'button blue');a.target='_blank';a.rel='noopener noreferrer';body.append(a)}card.append(art,body);grid.append(card)});s.append(grid)}
function field(name,type='text',required=false,wide=false){const div=E('div','form-field'+(wide?' wide':''));const id='field-'+name+'-'+Math.random().toString(36).slice(2,7);const label=E('label','',txt(name));label.htmlFor=id;const input=type==='textarea'?E('textarea'):E('input');if(type!=='textarea')input.type=type;input.id=id;input.name=name;input.required=required;div.append(label,input);return div}
function form(s,kind){const card=E('div','form-card'),f=E('form'),grid=E('div','form-grid');const names=kind==='private'?[['name','text',true],['email','email',true],['subject','text',true],['level','text',false]]:[['organization','text',true],['person','text',true],['email','email',true],['phone','tel',false]];names.forEach(([k,t,r])=>grid.append(field(k,t,r)));f.append(grid,field(kind==='private'?'details':'requirements','textarea',kind!=='private'));const button=E('button','button blue',txt('send'));button.type='submit';f.append(button);f.addEventListener('submit',e=>{e.preventDefault();const data=new FormData(f);const body=[...data].map(([k,v])=>txt(k)+': '+v).join('\n');const email=app.settings.email;if(!email)return;location.href='mailto:'+encodeURIComponent(email)+'?subject='+encodeURIComponent(txt(kind+'_title'))+'&body='+encodeURIComponent(body)});card.append(f);s.append(card)}
function contact(s){const c=E('div','contact-box'),email=app.settings.email||'',web=url(app.settings.website);if(email)c.append(link(email,'mailto:'+email,''));if(web)c.append(link(web,web,''));const social=E('div','contact-social');[['Instagram','social_instagram'],['Facebook','social_facebook'],['YouTube','social_youtube'],['TikTok','social_tiktok']].forEach(([label,key])=>{const u=url(app.settings[key]);if(u){const a=link(label,u,'');a.target='_blank';a.rel='noopener noreferrer';social.append(a)}});c.append(social);s.append(c)}
function nav(){const desktop=$('#desktopNav'),bottom=$('#bottomNav'),footer=$('#footerLinks');desktop.replaceChildren();bottom.replaceChildren();footer.replaceChildren();const all=[['home','#home'],['courses','#courses'],['books','#books'],['private','#private'],['institutions','#institutions'],['contact','#contact']];all.forEach(([key,target])=>{if(key!=='home'&&app.settings['show_'+key]===false)return;desktop.append(link(txt(key),target,''));footer.append(link(txt(key),target,''))});footer.className='footer-links';NAV.forEach(([key,icon,target])=>{if(key!=='home'&&app.settings['show_'+key]===false)return;const a=link('',target,'');a.append(E('span','',icon),E('small','',txt(key)));bottom.append(a)});const privacy=E('button','',txt('privacy'));privacy.addEventListener('click',()=>$('#privacyDialog').showModal());footer.append(privacy)}
function apply(){const settings=app.settings,root=document.documentElement;root.lang=language;root.dir=language==='ar'?'rtl':'ltr';const colors=[['color_navy','--navy'],['color_blue','--blue'],['color_orange','--orange'],['color_background','--surface']];colors.forEach(([key,variable])=>{if(/^#[0-9a-f]{6}$/i.test(settings[key]||''))root.style.setProperty(variable,settings[key])});const radius=Number(settings.corner_radius);if(Number.isFinite(radius)&&radius>=0&&radius<=70)root.style.setProperty('--radius',radius+'px');const logo=img(settings.logo);if(logo){$('#brandLogo').src=logo;$('#footerLogo').src=logo}const hero=img(settings.hero_image||settings.logo);if(hero)$('#heroImage').src=hero;document.title=(settings.brand||'My Prof')+' | '+(settings.tagline||'');setText();document.querySelectorAll('[data-lang]').forEach(b=>b.classList.toggle('active',b.dataset.lang===language));nav();const container=$('#dynamicSections');container.replaceChildren();const order=[...new Set([...(Array.isArray(settings.section_order)?settings.section_order:[]),...SECTIONS])].filter(k=>SECTIONS.includes(k));order.forEach((key,index)=>{if(settings['show_'+key]===false)return;const s=section(key,index%2===0);if(key==='services')services(s);if(key==='about')about(s);if(key==='courses'||key==='books')products(s,key);if(key==='private'||key==='institutions')form(s,key);if(key==='contact')contact(s);container.append(s)});$('#year').textContent=new Date().getFullYear()}
async function start(){try{const r=await fetch('data/catalog.json',{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);app=await r.json();language=localStorage.getItem('myprof-language')||app.settings.default_language||'ar';if(!app.texts[language])language='ar';apply()}catch(err){console.error('MyProf content could not be loaded',err);$('#dynamicSections').append(E('p','load-error','Unable to load site content. Please try again.'))}}
document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>{if(!app)return;language=b.dataset.lang;localStorage.setItem('myprof-language',language);apply()}));$('#closePrivacy').addEventListener('click',()=>$('#privacyDialog').close());$('#privacyDialog').addEventListener('click',e=>{if(e.target.id==='privacyDialog')e.target.close()});start();if('serviceWorker'in navigator&&location.protocol==='https:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(console.warn));
JS
cat > manifest.webmanifest <<'JSON'
{"name":"My Prof - Your Way to Success","short_name":"My Prof","start_url":"./","scope":"./","display":"standalone","background_color":"#ffffff","theme_color":"#10213e","icons":[{"src":"assets/myprof-logo.png","sizes":"any","type":"image/png","purpose":"any"}]}
JSON
cat > sw.js <<'JS'
const CACHE='myprof-app-v2';self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','./index.html','./app.css','./app.js','./assets/myprof-logo.png'])));self.skipWaiting()});self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim()});self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin!==self.location.origin)return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r}).catch(()=>caches.match(e.request)))})
JS
cat > .github/workflows/deploy.yml <<'YAML'
name: Deploy MyProf
on:
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: myprof-pages
  cancel-in-progress: true
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'
      - run: python3 scripts/build.py
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: _site
      - id: deployment
        uses: actions/deploy-pages@v4
YAML
cat >> .gitignore <<'EOF'
_site/
backups/
__pycache__/
.DS_Store
EOF
python3 scripts/build.py
node --check app.js
node --check sw.js
python3 -m json.tool _site/data/catalog.json >/dev/null
if python3 -c 'import yaml' 2>/dev/null; then python3 -c 'import yaml;yaml.safe_load(open(".pages.yml"))' ; fi
git add index.html app.css app.js manifest.webmanifest sw.js .pages.yml .gitignore scripts/setup.py scripts/build.py content/ .github/workflows/deploy.yml
git commit -m "Build MyProf app-style website with fully editable CMS" || true
git push origin main
echo 'SUCCESS. Open GitHub Actions and Pages CMS.'
