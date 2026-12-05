import {reserveTranslationBudget, translateText} from './site-editor.js';

const catalogType = 'published_catalog_edit';
const translationType = 'public_site_translation_state';
const kinds = ['books', 'courses'];
const locales = ['ar', 'en', 'fr'];
const targets = ['en', 'fr'];
const textLimits = {title:180, description:800, details:12000, button:100};

export async function readCatalogEdits(db) {
  const {results} = await db.prepare('SELECT body_json FROM site_content WHERE content_type=?')
    .bind(catalogType).all();
  return results.map(row => JSON.parse(row.body_json));
}

function mergeCatalogEdits(catalog, edits) {
  return Object.fromEntries(kinds.map(kind => [kind, (catalog[kind] || []).map(item => {
    const matching = edits.filter(edit => edit.kind === kind && edit.id === item.id);
    const fields = Object.assign({}, ...matching.map(edit => edit.fields));
    return {...item,...fields};
  })]));
}

const rowId = (kind,id,locale) => `catalog:${kind}:${id}:${locale}`;
const stateId = (kind,id,locale,field) => `catalog-state:${kind}:${id}:${locale}:${field}`;
const stateKey = (kind,id,field) => `catalog:${kind}:${id}:${field}`;

async function readTranslationStates(db) {
  const {results} = await db.prepare('SELECT locale,body_json FROM site_content WHERE content_type=? AND locale IN (?,?)')
    .bind(translationType,'en','fr').all();
  return results.map(row => ({...JSON.parse(row.body_json),locale:row.locale}));
}

function saveEditStatement(db,edit) {
  const locale=edit.locale;
  return db.prepare(`INSERT INTO site_content (id,content_type,locale,title,body_json) VALUES (?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET title=excluded.title,body_json=excluded.body_json,updated_at=CURRENT_TIMESTAMP
    WHERE site_content.content_type=excluded.content_type`)
    .bind(rowId(edit.kind,edit.id,locale),catalogType,locale,edit.fields['title_'+locale]||'',JSON.stringify(edit));
}

function saveStateStatement(db,kind,id,locale,field,value,sourceValue) {
  const key=stateKey(kind,id,field);
  const state={locale,key,value,sourceValue};
  return db.prepare(`INSERT INTO site_content (id,content_type,locale,title,body_json) VALUES (?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET title=excluded.title,body_json=excluded.body_json,updated_at=CURRENT_TIMESTAMP
    WHERE site_content.content_type=excluded.content_type`)
    .bind(stateId(kind,id,locale,field),translationType,locale,key,JSON.stringify(state));
}

export async function adminPublishedCatalog(request, env, helpers, admin) {
  const {json,readJson,isFirstParty}=helpers;
  const reply=(payload,status)=>json(request,env,payload,status);
  if(!admin||(request.method!=='GET'&&(request.method!=='POST'||!isFirstParty(request))))
    return reply({message:'الطلب غير مسموح.'},403);
  const response=await fetch('https://myprof.ca/data/catalog.json',{cf:{cacheTtl:120}});
  if(!response.ok)return reply({message:'تعذر تحميل كتالوج الموقع.'},502);
  const catalog=await response.json();
  const edits=await readCatalogEdits(env.DB);
  if(request.method==='GET') {
    const translationStatus={};
    for(const state of await readTranslationStates(env.DB))
      (translationStatus[state.key]||= {})[state.locale]=state.value;
    return reply({success:true,...mergeCatalogEdits(catalog,edits),translationStatus});
  }

  const body=await readJson(request);
  const {kind,id,locale}=body||{};
  const baseItem=(catalog[kind]||[]).find(item=>item.id===id);
  if(!kinds.includes(kind)||!locales.includes(locale)||typeof id!=='string'||!baseItem)
    return reply({message:'اختر كتابًا أو دورة منشورة ولغة صالحة.'},400);
  const values={};
  for(const [key,maximum] of Object.entries(textLimits)) {
    const value=body[key];
    if(typeof value!=='string'||value.length>maximum||(key==='title'&&!value.trim()))
      return reply({message:'أدخل عنوانًا، وتحقق من أطوال حقول النص.'},400);
    values[key]=value.trim();
  }
  if(typeof body.image!=='string'||body.image.length>1000)
    return reply({message:'رابط الغلاف غير صالح.'},400);
  let image='';
  if(body.image.trim()) {
    try {
      const url=new URL(body.image,'https://myprof.ca');
      if(url.protocol!=='https:'||url.username||url.password||url.href.length>1000)throw Error();
      image=url.href;
    } catch {return reply({message:'اختر غلافًا من المكتبة أو أدخل رابط HTTPS.'},400);}
  }

  const currentByLocale=Object.fromEntries(locales.map(target=>[target,{
    ...(baseItem ? Object.fromEntries([...Object.keys(textLimits),'image'].map(field=>[
      field+'_'+target,baseItem[field+'_'+target]??baseItem[field]??''
    ])) : {}),
    ...Object.assign({},...edits.filter(edit=>edit.kind===kind&&edit.id===id&&edit.locale===target).map(edit=>edit.fields))
  }]));
  const nextByLocale={...currentByLocale};
  nextByLocale[locale]={...currentByLocale[locale],...Object.fromEntries(
    Object.entries(values).map(([field,value])=>[field+'_'+locale,value])
  ),['image_'+locale]:image};

  const statements=[];
  const statusUpdates=[];
  const translations={en:{},fr:{}};
  let translationMessage=locale==='ar'?'حُفظ النص العربي.':'حُفظ تعديل هذه اللغة وحدها.';
  if(locale==='ar') {
    const allStates=await readTranslationStates(env.DB);
    const statusFor=(target,field)=>allStates.find(state=>state.key===stateKey(kind,id,field)&&state.locale===target)?.value;
    const pending=[];
    const textEntries=Object.entries(values);
    const translatable=textEntries.filter(([,value])=>value);
    let budgetReserved=false;
    if(env.AI&&targets.some(target=>translatable.some(([field])=>statusFor(target,field)!=='manual'))) {
      const estimate=targets.reduce((total,target)=>total+translatable
        .filter(([field])=>statusFor(target,field)!=='manual')
        .reduce((sum,[,value])=>sum+Math.ceil((value.length*.12+8)*Math.ceil(value.length/400)),0),0);
      try {budgetReserved=await reserveTranslationBudget(env.DB,admin,'catalog:'+kind+':'+id,estimate);}
      catch {budgetReserved=false;}
    }
    for(const target of targets) {
      for(const [field,sourceValue] of textEntries) {
        const oldStatus=statusFor(target,field);
        if(oldStatus==='manual') {
          statusUpdates.push({target,field,value:'manual',sourceValue});
          continue;
        }
        if(!sourceValue) {
          nextByLocale[target][field+'_'+target]='';
          statusUpdates.push({target,field,value:'auto',sourceValue});
          translations[target][field]='';
          continue;
        }
        if(!env.AI||!budgetReserved) {
          statusUpdates.push({target,field,value:'needs_translation',sourceValue});
          pending.push(target);
          continue;
        }
        try {
          const translated=await translateText(env,sourceValue,target);
          nextByLocale[target][field+'_'+target]=translated;
          translations[target][field]=translated;
          statusUpdates.push({target,field,value:'auto',sourceValue});
        } catch {
          statusUpdates.push({target,field,value:'needs_translation',sourceValue});
          pending.push(target);
        }
      }
    }
    translationMessage=pending.length
      ?'حُفظ النص العربي. تعذر تحديث بعض الترجمات إلى '+[...new Set(pending)].map(target=>target==='en'?'الإنجليزية':'الفرنسية').join(' و')+'؛ راجعها يدويًا.'
      :statusUpdates.some(state=>state.value==='auto')
        ?'حُفظ النص العربي وحُدّثت الترجمات الآلية غير اليدوية؛ راجعها قبل اعتمادها.'
        :'حُفظ النص العربي؛ احتُفظ بالترجمات اليدوية كما هي.';
  } else {
    for(const field of Object.keys(textLimits))statusUpdates.push({target:locale,field,value:'manual',sourceValue:values[field]});
  }

  const changedLocales=locale==='ar'?locales:[locale];
  for(const target of changedLocales) {
    const edit={kind,id,locale:target,fields:nextByLocale[target]};
    statements.push(saveEditStatement(env.DB,edit));
  }
  for(const state of statusUpdates)
    statements.push(saveStateStatement(env.DB,kind,id,state.target,state.field,state.value,state.sourceValue));
  const sourceRow=rowId(kind,id,locale);
  statements.push(env.DB.prepare(`INSERT INTO audit_log(id,actor_user_id,action,target_type,target_id)
    VALUES (?,?,'editPublishedCatalog','catalog',?)`).bind(crypto.randomUUID(),admin.id,sourceRow));
  await env.DB.batch(statements);
  const edit={kind,id,locale,fields:nextByLocale[locale]};
  return reply({edit,translations,translationStatus:Object.fromEntries(
    statusUpdates.map(state=>[state.target,{...(translationStatusForTarget(statusUpdates,state.target))}])
  ),translationMessage});
}

function translationStatusForTarget(updates,target) {
  return Object.fromEntries(updates.filter(state=>state.target===target).map(state=>[state.field,state.value]));
}
