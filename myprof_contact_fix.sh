#!/usr/bin/env bash
set -euo pipefail
cd /workspaces/myprof
mkdir -p backups
STAMP=$(date +%Y%m%d-%H%M%S)
mkdir -p "backups/contact-$STAMP"
cp index.html app.js app.css .pages.yml "backups/contact-$STAMP/"
cp content/texts/{ar,en,fr}.json "backups/contact-$STAMP/"
python3 - <<'PY'
from pathlib import Path
import json,re
p=Path('index.html'); s=p.read_text(encoding='utf8')
s,n=re.subn(r'<p class="copyright">.*?</p>','',s,count=1,flags=re.S)
if n!=1 and 'class="copyright"' in s: raise SystemExit('Could not remove copyright text')
p.write_text(s,encoding='utf8')
p=Path('app.js'); s=p.read_text(encoding='utf8')
a=s.index('function contact(s){'); b=s.index('\nfunction nav(){',a)
s=s[:a]+'''function contact(s){
  const layout=E('div','contact-layout');
  const intro=E('div','contact-intro');
  intro.append(E('span','contact-kicker',txt('contact_kicker')));
  intro.append(E('h3','',txt('contact_heading')));
  intro.append(E('p','',txt('contact_intro')));
  const featureList=E('div','contact-points');
  for(const key of ['contact_point_one','contact_point_two','contact_point_three']){
    featureList.append(E('div','contact-point','✓  '+txt(key)));
  }
  intro.append(featureList);
  const social=E('div','contact-social');
  [['Instagram','social_instagram'],['Facebook','social_facebook'],['YouTube','social_youtube'],['TikTok','social_tiktok']].forEach(([label,key])=>{
    const target=url(app.settings[key]);
    if(target&&target.startsWith('https:')){
      const a=link(label,target,'contact-social-link');a.target='_blank';a.rel='noopener noreferrer';social.append(a);
    }
  });
  if(social.childElementCount)intro.append(social);
  const card=E('div','contact-form-card');
  card.append(E('h3','',txt('contact_form_title')));
  card.append(E('p','contact-subtitle',txt('contact_form_description')));
  const f=E('form','contact-form');
  const fields=[['contact_name','text',true],['contact_email','email',true],['contact_subject','text',true],['contact_message','textarea',true]];
  fields.forEach(([key,type,required])=>{
    const wrap=E('div','form-field');
    const label=E('label','',txt(key));
    const id='contact-'+key;
    label.htmlFor=id;
    const input=type==='textarea'?E('textarea'):E('input');
    if(type!=='textarea')input.type=type;
    input.id=id;input.name=key;input.required=required;
    if(type==='textarea')input.rows=5;
    wrap.append(label,input);f.append(wrap);
  });
  const notice=E('p','contact-notice',txt('contact_mail_notice'));
  const submit=E('button','button blue contact-submit',txt('contact_send'));
  submit.type='submit';
  f.append(notice,submit);
  f.addEventListener('submit',e=>{
    e.preventDefault();
    const destination=app.settings.email;
    if(typeof destination!=='string'||!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(destination)){
      alert(txt('contact_mail_missing'));return;
    }
    const values=new FormData(f);
    const subject=String(values.get('contact_subject')||'');
    const body=fields.map(([key])=>txt(key)+': '+String(values.get(key)||'')).join('\\n\\n');
    const mail='mailto:'+destination+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
    window.location.href=mail;
  });
  card.append(f);
  layout.append(intro,card);
  s.append(layout);
}''' +s[b:]
p.write_text(s,encoding='utf8')
css=Path('app.css')
c=css.read_text(encoding='utf8')
marker='/* MyProf professional contact section */'
if marker not in c:
    c+='''\n/* MyProf professional contact section */
#contact .section-heading{margin-bottom:28px}
.contact-layout{display:grid;grid-template-columns:minmax(0,.86fr) minmax(0,1.14fr);gap:24px;align-items:stretch}
.contact-intro{border-radius:24px;padding:clamp(25px,3vw,40px);background:linear-gradient(145deg,var(--navy),#1a4d89);color:#fff;display:flex;flex-direction:column;align-items:flex-start;min-width:0;overflow:hidden;position:relative}
.contact-intro:after{content:"";pointer-events:none;position:absolute;inset-inline-end:-95px;inset-block-end:-95px;width:255px;height:255px;border:38px solid #ffffff0c;border-radius:50%}
.contact-kicker{font-size:12px;font-weight:800;letter-spacing:.025em;background:#ffffff1e;border:1px solid #ffffff35;padding:6px 14px;border-radius:999px}
.contact-intro h3{font-size:clamp(23px,2.8vw,34px);line-height:1.4;margin:20px 0 10px;color:#fff}
.contact-intro>p{font-size:15px;line-height:1.9;color:#e1ebff;margin:0 0 22px}
.contact-points{display:grid;gap:13px;margin:4px 0 24px}
.contact-point{display:flex;gap:9px;align-items:flex-start;font-size:14px;font-weight:650;color:#f3f7ff}
.contact-social{margin-top:auto;justify-content:flex-start;position:relative;z-index:1}
.contact-social-link{border-radius:10px;padding:9px 13px;background:#ffffff20!important;border:1px solid #ffffff45;color:#fff!important;font-size:12px;font-weight:750}
.contact-form-card{min-width:0;border-radius:24px;padding:clamp(22px,3vw,36px);background:#fff;border:1px solid var(--line);box-shadow:0 16px 42px #142b5510}
.contact-form-card h3{font-size:clamp(21px,2vw,27px);color:var(--navy);margin:0 0 3px}
.contact-subtitle{font-size:14px;color:var(--muted);margin:0 0 22px}
.contact-form .form-field{margin-bottom:15px}
.contact-form .form-field label{font-size:13px;font-weight:750;color:var(--navy)}
.contact-form .form-field input,.contact-form .form-field textarea{width:100%;background:#f9fbfe;border:1px solid #dce5f1;border-radius:12px;padding:12px 14px;min-height:46px;color:var(--text)}
.contact-form .form-field textarea{min-height:135px;resize:vertical}
.contact-form .form-field input:focus,.contact-form .form-field textarea:focus{background:#fff;border-color:var(--blue);outline:3px solid #087cf020}
.contact-notice{font-size:12px;line-height:1.65;color:var(--muted);margin:1px 0 15px}
.contact-submit{width:100%;border:0;min-height:49px}
@media(max-width:970px){.contact-layout{grid-template-columns:1fr}.contact-intro{min-height:270px}}
@media(max-width:760px){.contact-layout{gap:14px}.contact-intro,.contact-form-card{padding:23px 18px;border-radius:19px}.contact-intro{min-height:0}.contact-intro h3{font-size:24px}}
'''
    css.write_text(c,encoding='utf8')
translations={
'ar':{'contact_kicker':'نحن هنا لمساعدتك','contact_heading':'يسعدنا التواصل معك','contact_intro':'هل لديك سؤال عن كورس، أو كتاب، أو درس خصوصي، أو خدمة تعليمية؟ أرسل استفسارك عبر النموذج وسنحرص على متابعته.','contact_point_one':'استفسارات الكورسات والكتب','contact_point_two':'طلبات الدروس الخصوصية','contact_point_three':'التعاون مع المدارس والمؤسسات','contact_form_title':'أرسل لنا رسالة','contact_form_description':'املأ الحقول التالية للتواصل معنا.','contact_name':'الاسم الكامل','contact_email':'بريدك الإلكتروني','contact_subject':'موضوع الرسالة','contact_message':'رسالتك','contact_mail_notice':'عند الضغط على الزر، سيفتح تطبيق البريد لديك برسالة جاهزة. راجعها واضغط إرسال من تطبيق البريد لإتمام التواصل.','contact_send':'متابعة إلى البريد لإرسال الرسالة','contact_mail_missing':'خدمة التواصل غير مهيأة حاليًا. حاول لاحقًا.'},
'en':{'contact_kicker':'Here to help','contact_heading':'We would love to hear from you','contact_intro':'Questions about courses, books, private lessons or educational partnerships? Share your enquiry with us.','contact_point_one':'Courses and digital books','contact_point_two':'Private lesson enquiries','contact_point_three':'Schools and institutional partnerships','contact_form_title':'Send an enquiry','contact_form_description':'Fill out the fields below to get in touch.','contact_name':'Full name','contact_email':'Your email address','contact_subject':'Subject','contact_message':'Your message','contact_mail_notice':'This opens your email application with a prepared message. Review and send it there to complete your enquiry.','contact_send':'Continue to email to send','contact_mail_missing':'Contact is not configured yet. Please try later.'},
'fr':{'contact_kicker':'À votre écoute','contact_heading':'Nous serons ravis de vous lire','contact_intro':'Une question sur nos cours, nos livres, les cours particuliers ou un partenariat éducatif ? Envoyez-nous votre demande.','contact_point_one':'Cours et livres numériques','contact_point_two':'Demandes de cours particuliers','contact_point_three':'Partenariats avec les établissements','contact_form_title':'Envoyez-nous un message','contact_form_description':'Remplissez les champs ci-dessous pour nous contacter.','contact_name':'Nom complet','contact_email':'Votre adresse e-mail','contact_subject':'Objet','contact_message':'Votre message','contact_mail_notice':'Ce bouton ouvre votre messagerie avec un message préparé. Vérifiez-le et envoyez-le depuis votre application de messagerie.','contact_send':'Continuer vers la messagerie','contact_mail_missing':'Le contact n’est pas encore configuré. Réessayez plus tard.'}}
for lang, additions in translations.items():
    f=Path(f'content/texts/{lang}.json'); d=json.loads(f.read_text(encoding='utf8'))
    for key,value in additions.items(): d.setdefault(key,value)
    # Remove copyright translation as it is no longer displayed.
    d.pop('copyright',None)
    f.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
# Add new fields to the existing Pages CMS language collections, without changing settings.
p=Path('.pages.yml'); y=p.read_text(encoding='utf8')
for lang in ['ar','en','fr']:
    start=y.index('  - name: texts_'+lang+'\n')
    match=re.search(r'^  - name: ',y[start+5:],re.M)
    end=start+5+match.start() if match else -1
    if end<0: raise SystemExit('Missing CMS collection boundary for '+lang)
    block=y[start:end]
    for key in translations[lang]:
        if f'      - name: {key}\n' not in block:
            field_type='text' if key in ('contact_intro','contact_mail_notice') else 'string'
            block+=f'      - name: {key}\n        label: {key}\n        type: {field_type}\n'
    y=y[:start]+block+y[end:]
p.write_text(y,encoding='utf8')
PY
python3 scripts/build.py
node --check app.js
python3 -m json.tool _site/data/catalog.json > /dev/null
if python3 -c 'import yaml' 2>/dev/null; then python3 -c 'import yaml;yaml.safe_load(open(".pages.yml"))'; fi
# Synchronize changes made in Pages CMS, then publish safely.
git add index.html app.js app.css .pages.yml content/texts/ar.json content/texts/en.json content/texts/fr.json
if ! git diff --cached --quiet; then git commit -m "Professional contact form and clean footer without public contact details"; fi
git pull --rebase origin main
git push origin main
echo 'DONE: Contact page and clean footer published. Check GitHub Actions.'
