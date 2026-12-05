import {reserveTranslationBudget, translateText} from './site-editor.js';

const editType='academy_lesson_edit';
const translationType='academy_lesson_translation';
const targets=['en','fr','es','ms','tr'];
const locales=['ar',...targets];
const validText=(value,size,allowBlank=false)=>typeof value==='string'&&value.length<=size&&(allowBlank||value.trim());

function validateSource(lesson,input,origin) {
  if(!validText(input?.title,160)||!Array.isArray(input.blocks)||input.blocks.length!==lesson.blocks.length)return null;
  let image='';
  if(input.image) {
    try {const url=new URL(input.image,origin);if(url.protocol!=='https:'||url.username||url.password||url.href.length>1000)return null;image=url.href;}
    catch{return null;}
  }
  if(typeof input.imageAlt!=='string'||input.imageAlt.length>240||(image&&!input.imageAlt.trim()))return null;
  const blocks=[];
  for(const [index,original] of lesson.blocks.entries()) {
    const item=input.blocks[index];if(item?.id!==original.id)return null;
    if(!original.spec) {
      if(!validText(item.content,5000))return null;
      blocks.push({id:original.id,content:item.content.trim()});continue;
    }
    if(!validText(item.prompt,1000)||!Array.isArray(item.items)||!Array.isArray(item.answers)||!item.items.length||item.items.length>20||!item.answers.length||item.items.some(value=>!validText(value,300))||item.answers.some(value=>!item.items.includes(value))||!validText(item.hint,1000,true))return null;
    blocks.push({id:original.id,prompt:item.prompt.trim(),items:item.items.map(value=>value.trim()),answers:item.answers.map(value=>value.trim()),hint:item.hint.trim()});
  }
  return{id:lesson.id,title:input.title.trim(),image,imageAlt:input.imageAlt.trim(),blocks};
}

function validateTranslation(lesson,input,locale) {
  if(!targets.includes(locale)||!validText(input?.title,160)||!Array.isArray(input.blocks)||input.blocks.length!==lesson.blocks.length)return null;
  if(typeof input.imageAlt!=='string'||input.imageAlt.length>240)return null;
  const blocks=[];
  for(const [index,original] of lesson.blocks.entries()) {
    const item=input.blocks[index];if(item?.id!==original.id)return null;
    if(!original.spec) {
      if(!validText(item.content,5000))return null;
      blocks.push({id:original.id,content:item.content.trim()});continue;
    }
    if(!validText(item.prompt,1000)||!validText(item.hint,1000,true))return null;
    blocks.push({id:original.id,prompt:item.prompt.trim(),hint:item.hint.trim()});
  }
  return{id:lesson.id,locale,title:input.title.trim(),imageAlt:input.imageAlt.trim(),blocks,status:'manual'};
}

function sourceStrings(edit,lesson) {
  return [
    {path:'title',value:edit.title},
    ...(edit.imageAlt?[{path:'imageAlt',value:edit.imageAlt}]:[]),
    ...lesson.blocks.flatMap((block,index)=>!block.spec
      ?[{path:`blocks.${index}.content`,value:edit.blocks[index].content}]
      :[{path:`blocks.${index}.prompt`,value:edit.blocks[index].prompt},...(edit.blocks[index].hint?[{path:`blocks.${index}.hint`,value:edit.blocks[index].hint}]:[])]),
  ];
}

function setPath(target,path,value) {
  const parts=path.split('.');let node=target;
  while(parts.length>1)node=node[parts.shift()];
  node[parts[0]]=value;
}

function translationBase(lesson,edit,locale) {
  return {id:lesson.id,locale,title:edit.title,imageAlt:edit.imageAlt,
    blocks:lesson.blocks.map((block,index)=>block.spec
      ?{id:block.id,prompt:edit.blocks[index].prompt,hint:edit.blocks[index].hint}
      :{id:block.id,content:edit.blocks[index].content}),status:'auto'};
}

function sameSource(left,right) {
  return left?.title===right.title&&left?.image===right.image&&left?.imageAlt===right.imageAlt&&
    JSON.stringify(left?.blocks||[])===JSON.stringify(right.blocks);
}

async function loadEdits(db,lessons) {
  const [{results:sourceRows},{results:translationRows}]=await Promise.all([
    db.prepare('SELECT id,body_json FROM site_content WHERE content_type=?').bind(editType).all(),
    db.prepare('SELECT id,locale,body_json FROM site_content WHERE content_type=?').bind(translationType).all(),
  ]);
  const approved=new Map(lessons.map(lesson=>[lesson.id,lesson]));
  const edits=new Map();
  for(const row of sourceRows) {
    if(!approved.has(row.id))continue;
    edits.set(row.id,JSON.parse(row.body_json));
  }
  for(const row of translationRows) {
    if(!approved.has(row.locale==='ar'?'':row.id.split(':translation:')[0]))continue;
    const translation=JSON.parse(row.body_json);const lessonId=translation.id;
    const base=edits.get(lessonId)||{id:lessonId,translations:{}};
    base.translations||={};base.translations[translation.locale]=translation;edits.set(lessonId,base);
  }
  return edits;
}

function saveRow(db,id,type,locale,title,body) {
  return db.prepare(`INSERT INTO site_content (id,content_type,locale,title,body_json) VALUES (?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET title=excluded.title,body_json=excluded.body_json,updated_at=CURRENT_TIMESTAMP
    WHERE site_content.content_type=excluded.content_type`).bind(id,type,locale,title,JSON.stringify(body));
}

export async function academyLessons(request,env,curriculum,helpers,admin) {
  const {json,readJson,isFirstParty}=helpers;const reply=(body,status)=>json(request,env,body,status);
  const lessons=curriculum.lessons.filter(lesson=>lesson.reviewStatus==='approved'&&lesson.published===true);
  if(request.method==='GET') {
    const edits=await loadEdits(env.DB,lessons);
    return reply(admin?{lessons,edits:[...edits.values()]}:{edits:[...edits.values()]});
  }
  if(request.method!=='POST'||!admin||!isFirstParty(request))return reply({message:'الطلب غير مسموح.'},403);
  const input=await readJson(request);const lesson=lessons.find(item=>item.id===input?.id);
  if(!lesson)return reply({message:'الدرس غير متاح للتحرير.'},404);
  const locale=input.locale||'ar';
  if(!locales.includes(locale))return reply({message:'اختر لغة صالحة للتحرير.'},400);
  if(locale!=='ar') {
    const translation=validateTranslation(lesson,input,locale);
    if(!translation)return reply({message:'تحقق من عنوان الترجمة ونصوص الدرس.'},400);
    const rowId=lesson.id+':translation:'+locale;
    await env.DB.batch([
      saveRow(env.DB,rowId,translationType,locale,translation.title,translation),
      env.DB.prepare(`INSERT INTO audit_log(id,actor_user_id,action,target_type,target_id) VALUES (?,?,'editAcademyTranslation','lesson',?)`)
        .bind(crypto.randomUUID(),admin.id,rowId),
    ]);
    return reply({translation,translationStatus:'manual',translationMessage:'حُفظت الترجمة اليدوية لهذه اللغة وحدها.'});
  }
  const edit=validateSource(lesson,input,new URL(request.url).origin);
  if(!edit)return reply({message:'تحقق من الحقول والصورة والأسئلة. يجب أن تكون الإجابات ضمن الخيارات.'},400);
  const stored=await loadEdits(env.DB,lessons);const existing=stored.get(lesson.id)||{id:lesson.id,translations:{}};
  const translations={...(existing.translations||{})};const status={};const pending=[];
  const entries=sourceStrings(edit,lesson);
  const sourceUnchanged=sameSource(existing,edit);
  for(const target of targets) {
    if(translations[target]?.status==='manual'){status[target]='manual';continue;}
    if(sourceUnchanged&&translations[target]?.status==='auto'){status[target]='auto';continue;}
    const estimate=entries.reduce((sum,item)=>sum+Math.ceil((item.value.length*.12+8)*Math.ceil(item.value.length/400)),0);
    let reserved=false;
    if(env.AI&&estimate)try{reserved=await reserveTranslationBudget(env.DB,admin,'academy:'+lesson.id+':'+target,estimate);}catch{reserved=false;}
    const translated=translationBase(lesson,edit,target);let failed=!reserved;
    if(reserved)for(const item of entries) {
      try{setPath(translated,item.path,await translateText(env,item.value,target));}
      catch{failed=true;}
    }
    translated.status=failed?'needs_translation':'auto';
    if(failed) {
      pending.push(target);
      const old=translations[target];
      if(old&&old.status==='auto')translations[target]={...old,status:'needs_translation',sourceValue:edit.title};
      else {
        // Never label Arabic source text as a translation when the AI is unavailable.
        translated.title='';translated.imageAlt='';
        translated.blocks=translated.blocks.map(block=>block.prompt!==undefined
          ?{...block,prompt:'',hint:''}:{...block,content:''});
        translations[target]=translated;
      }
    } else translations[target]=translated;
    status[target]=translations[target].status;
  }
  const sourceRow=lesson.id;
  const statements=[saveRow(env.DB,sourceRow,editType,'ar',edit.title,{...edit,translations})];
  for(const target of targets)if(translations[target]) {
    const rowId=lesson.id+':translation:'+target;
    statements.push(saveRow(env.DB,rowId,translationType,target,translations[target].title,translations[target]));
  }
  statements.push(env.DB.prepare(`INSERT INTO audit_log(id,actor_user_id,action,target_type,target_id) VALUES (?,?,'editAcademyLesson','lesson',?)`)
    .bind(crypto.randomUUID(),admin.id,lesson.id));
  await env.DB.batch(statements);
  const translationMessage=pending.length
    ?'حُفظ النص العربي، لكن تعذّر تحديث: '+pending.map(code=>({en:'الإنجليزية',fr:'الفرنسية',es:'الإسبانية',ms:'الملايو',tr:'التركية'}[code])).join('،')+'؛ راجعها من محرر اللغة.'
    :status.en==='manual'&&status.fr==='manual'&&status.es==='manual'&&status.ms==='manual'&&status.tr==='manual'
      ?'حُفظ النص العربي، واحتُفظ بالترجمات اليدوية.'
      :'حُفظ النص العربي وحُدّثت الترجمات الآلية غير اليدوية؛ راجعها قبل اعتمادها.';
  return reply({edit:{...edit,translations},translations:edit.translations||{},translationStatus:status,translationMessage});
}
