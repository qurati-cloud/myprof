import assert from 'node:assert/strict';
import test from 'node:test';
import {adminPublishedCatalog} from '../worker/src/catalog-editor.js';

const base={
  courses:[{id:'sample-course',title_ar:'عنوان أصلي',title_en:'Source title',title_fr:'Titre source',
    description_ar:'وصف أصلي',description_en:'Source description',description_fr:'Description source',
    details_ar:'تفاصيل أصلية',details_en:'Source details',details_fr:'Détails source',
    button_ar:'ابدأ',button_en:'Start',button_fr:'Commencer',image:'/cover.png',url:'https://example.org'}],
  books:[]
};
function database(){
  const rows=new Map(),audit=[];
  const db={
    prepare(sql){return{bind(...values){return{
      async all(){
        if(sql.startsWith('SELECT body_json')&&values[0]==='published_catalog_edit')
          return{results:[...rows.values()].filter(row=>row.content_type===values[0])};
        if(sql.startsWith('SELECT locale,body_json'))
          return{results:[...rows.values()].filter(row=>row.content_type===values[0]&&[values[1],values[2]].includes(row.locale))};
        return{results:[]};
      },
      async run(){
        if(sql.startsWith('INSERT INTO site_content'))rows.set(values[0],{content_type:values[1],locale:values[2],body_json:values[4]});
        if(sql.startsWith('INSERT INTO audit_log')){
          if(values.length===5){
            const total=audit.reduce((sum,item)=>sum+item.neurons,0);
            const accepted=total+Number(values[3])<=Number(values[4]);
            if(accepted)audit.push({neurons:Number(values[3])});
            return{meta:{changes:accepted?1:0}};
          }
          return{meta:{changes:1}};
        }
        return{meta:{changes:1}};
      }
    }}};},
    async batch(statements){for(const statement of statements)await statement.run();}
  };
  return db;
}
const helpers={json:(_request,_env,body,status=200)=>Response.json(body,{status}),readJson:request=>request.json(),isFirstParty:()=>true};
const form={title:'عنوان جديد',description:'وصف جديد',details:'تفاصيل جديدة',button:'تابع',image:'/cover.png'};
function request(locale,body){return new Request('https://api.example/api/admin/public-catalog',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({kind:'courses',id:'sample-course',locale,...body})});}
async function save(env,locale,body){return adminPublishedCatalog(request(locale,body),env,helpers,{id:'owner'});}

async function withCatalogFetch(fn){
  const original=globalThis.fetch;
  globalThis.fetch=async()=>Response.json(base);
  try{return await fn();}finally{globalThis.fetch=original;}
}

test('Arabic catalog edits refresh automatic English and French product text',async()=>withCatalogFetch(async()=>{
  const calls=[];
  const env={DB:database(),AI:{async run(_model,{text,target_lang}){calls.push(target_lang);return{translated_text:target_lang+': '+text};}}};
  const response=await save(env,'ar',form);
  const result=await response.json();
  assert.equal(result.edit.fields.title_ar,form.title);
  assert.equal(result.translations.en.title,'en: '+form.title);
  assert.equal(result.translations.fr.details,'fr: '+form.details);
  assert.deepEqual(result.translationStatus.en,{title:'auto',description:'auto',details:'auto',button:'auto'});
  assert.equal(calls.filter(language=>language==='en').length,4);
  assert.equal(calls.filter(language=>language==='fr').length,4);
  const get=await adminPublishedCatalog(new Request('https://api.example/api/admin/public-catalog'),env,helpers,{id:'owner'});
  const catalog=await get.json();
  assert.equal(catalog.courses[0].title_en,'en: '+form.title);
  assert.equal(catalog.courses[0].details_fr,'fr: '+form.details);
}));

test('manual product translations stay isolated when Arabic changes later',async()=>withCatalogFetch(async()=>{
  const calls=[];
  const env={DB:database(),AI:{async run(_model,{text,target_lang}){calls.push(target_lang);return{translated_text:target_lang+': '+text};}}};
  await save(env,'ar',form);
  const manual={title:'Manual EN title',description:'Manual EN description',details:'Manual EN details',button:'Manual button',image:'/cover.png'};
  await save(env,'en',manual);
  calls.length=0;
  const next={...form,title:'عنوان عربي ثان',description:'وصف ثان',details:'تفاصيل ثانية',button:'ابدأ الآن'};
  const result=await (await save(env,'ar',next)).json();
  assert.deepEqual(calls,['fr','fr','fr','fr']);
  assert.equal(result.translationStatus.en.title,'manual');
  const get=await adminPublishedCatalog(new Request('https://api.example/api/admin/public-catalog'),env,helpers,{id:'owner'});
  const catalog=await get.json();
  assert.equal(catalog.courses[0].title_en,manual.title);
  assert.equal(catalog.courses[0].title_fr,'fr: '+next.title);
}));

test('Arabic catalog edits save when AI or the free daily budget is unavailable',async()=>withCatalogFetch(async()=>{
  const db=database();
  const originalPrepare=db.prepare.bind(db);
  db.prepare=sql=>{
    const statement=originalPrepare(sql);
    if(sql.startsWith('INSERT INTO audit_log'))return{bind(...values){return values.length===5?{run:async()=>({meta:{changes:0}})}:originalPrepare(sql).bind(...values)}};
    return statement;
  };
  let calls=0;
  const env={DB:db,AI:{run:async()=>{calls++;return{translated_text:'translated'};}}};
  const result=await (await save(env,'ar',form)).json();
  assert.equal(result.edit.fields.title_ar,form.title);
  assert.equal(calls,0);
  assert.match(result.translationMessage,/تعذر تحديث/);
  assert.equal(result.translationStatus.fr.details,'needs_translation');
}));
