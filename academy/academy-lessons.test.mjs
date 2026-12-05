import assert from 'node:assert/strict';
import test from 'node:test';
import {academyLessons} from '../worker/src/academy-lessons.js';

const curriculum={lessons:[{id:'ar-adult-test',title:'الدَّرْسُ',track:'adult',reviewStatus:'approved',published:true,image:'',imageAlt:'',blocks:[
  {id:'explain',type:'text',content:'اقرأ هذا النص.'},
  {id:'question',type:'exercise',spec:{prompt:'اختر الجواب.',items:['بَ','تَ'],answers:['بَ']},hint:'انظر إلى النقطة.'},
]}]};
function database(){
  const rows=new Map(),audits=[];
  const db={
    prepare(sql){return{bind(...values){return{
      async all(){
        if(sql.startsWith('SELECT id,body_json'))return{results:[...rows.values()].filter(row=>row.content_type===values[0]).map(({id,body_json})=>({id,body_json}))};
        if(sql.startsWith('SELECT id,locale,body_json'))return{results:[...rows.values()].filter(row=>row.content_type===values[0]).map(({id,locale,body_json})=>({id,locale,body_json}))};
        return{results:[]};
      },
      async run(){
        if(sql.startsWith('INSERT INTO site_content')){
          const [id,content_type,locale,title,body_json]=values;
          if(!rows.has(id)||rows.get(id).content_type===content_type)rows.set(id,{id,content_type,locale,title,body_json});
          return{meta:{changes:1}};
        }
        if(sql.startsWith('INSERT INTO audit_log')){
          if(sql.includes('autoTranslateSiteField')){audits.push({neurons:Number(values[3])});return{meta:{changes:1}};}
          return{meta:{changes:1}};
        }
        return{meta:{changes:1}};
      }
    }}};},
    async batch(statements){for(const statement of statements)await statement.run();},
  };
  return db;
}
const helpers={json:(_request,_env,body,status=200)=>Response.json(body,{status}),readJson:request=>request.json(),isFirstParty:()=>true};
const admin={id:'owner'};
function request(method,body){return new Request('https://api.example/api/admin/academy/lessons',{method,headers:{'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});}
const arabic={id:'ar-adult-test',title:'اقرأ الفقرة.',image:'',imageAlt:'',blocks:[
  {id:'explain',content:'اقرأ الفقرة الجديدة.'},
  {id:'question',prompt:'أيُّ حرفٍ له نقطة؟',items:['بَ','تَ'],answers:['بَ'],hint:'ابحث تحت الحرف.'},
]};

 test('Arabic lesson edit creates five localized translations and public lesson API serves them',async()=>{
  const env={DB:database(),AI:{async run(_model,{text,target_lang}){return{translated_text:`${target_lang}: ${text}`};}}};
  const saved=await academyLessons(request('POST',{...arabic,locale:'ar'}),env,curriculum,helpers,admin);
  const body=await saved.json();
  assert.equal(saved.status,200);
  assert.deepEqual(body.translationStatus,{en:'auto',fr:'auto',es:'auto',ms:'auto',tr:'auto'});
  assert.equal(body.edit.translations.es.title,'es: اقرأ الفقرة.');
  assert.equal(body.edit.translations.fr.blocks[1].hint,'fr: ابحث تحت الحرف.');
  const response=await academyLessons(new Request('https://api.example/api/academy/lesson-edits'),env,curriculum,helpers);
  const data=await response.json();
  assert.equal(data.edits[0].translations.ms.blocks[0].content,'ms: اقرأ الفقرة الجديدة.');
});

test('manual lesson translation is isolated when Arabic source changes',async()=>{
  const calls=[];
  const env={DB:database(),AI:{async run(_model,{text,target_lang}){calls.push(target_lang);return{translated_text:`${target_lang}: ${text}`};}}};
  await academyLessons(request('POST',{...arabic,locale:'ar'}),env,curriculum,helpers,admin);
  const manual={id:arabic.id,locale:'fr',title:'Titre manuel',imageAlt:'',blocks:[
    {id:'explain',content:'Texte français manuel.'},
    {id:'question',prompt:'Question manuelle ?',hint:'Indice manuel.'},
  ]};
  const manualResponse=await academyLessons(request('POST',manual),env,curriculum,helpers,admin);
  assert.equal((await manualResponse.json()).translationStatus,'manual');
  calls.length=0;
  const next={...arabic,title:'عنوان أحدث',blocks:[{id:'explain',content:'نص جديد.'},{id:'question',prompt:'سؤال جديد؟',items:['بَ','تَ'],answers:['تَ'],hint:'تلميح جديد.'}]};
  const updated=await academyLessons(request('POST',{...next,locale:'ar'}),env,curriculum,helpers,admin);
  const result=await updated.json();
  assert.equal(result.translationStatus.fr,'manual');
  assert.equal(result.edit.translations.fr.title,'Titre manuel');
  assert.equal(result.edit.translations.fr.blocks[0].content,'Texte français manuel.');
  assert.equal(calls.includes('fr'),false);
  assert.equal(result.edit.translations.en.title,'en: عنوان أحدث');
});

test('bulk reruns skip already translated unchanged lessons without consuming more AI budget',async()=>{
  let calls=0;
  const env={DB:database(),AI:{async run(_model,{text,target_lang}){calls++;return{translated_text:`${target_lang}: ${text}`};}}};
  const payload={...arabic,locale:'ar'};
  const first=await academyLessons(request('POST',payload),env,curriculum,helpers,admin);
  assert.equal((await first.json()).translationStatus.tr,'auto');
  const firstCallCount=calls;
  const second=await academyLessons(request('POST',payload),env,curriculum,helpers,admin);
  assert.equal((await second.json()).translationStatus.tr,'auto');
  assert.equal(calls,firstCallCount);
});

test('unavailable AI keeps Arabic source but does not expose Arabic as a fake translation',async()=>{
  const env={DB:database(),AI:{run:async()=>{throw Error('unavailable');}}};
  const response=await academyLessons(request('POST',{...arabic,locale:'ar'}),env,curriculum,helpers,admin);
  const body=await response.json();
  assert.equal(body.edit.title,'اقرأ الفقرة.');
  assert.equal(body.translationStatus.en,'needs_translation');
  assert.equal(body.edit.translations.en.title,'');
  assert.equal(body.edit.translations.en.blocks[0].content,'');
});
