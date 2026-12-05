import assert from 'node:assert/strict';
import test from 'node:test';
import { editPublicSite } from '../worker/src/site-editor.js';

function database() {
  const rows=new Map();
  const audit=[];
  const db={
    prepare(sql){
      return {bind(...values){
        return {
          async all(){
            if(sql.startsWith('SELECT content_type,body_json'))return{results:[...rows.values()].filter(row=>[values[0],values[1]].includes(row.content_type))};
            if(sql.startsWith('SELECT body_json')&&values.length===3)return{results:[...rows.values()].filter(row=>row.content_type===values[0]&&[values[1],values[2]].includes(JSON.parse(row.body_json).locale))};
            return{results:[]};
          },
          async run(){
            if(sql.startsWith('INSERT INTO site_content'))rows.set(values[0],{content_type:values[1],body_json:values[4]});
            if(sql.startsWith('INSERT INTO audit_log')){
              const total=audit.reduce((sum,item)=>sum+item.neurons,0);
              if(total+values[3]<=values[4])audit.push({neurons:values[3]});
              return{meta:{changes:total+values[3]<=values[4]?1:0}};
            }
            return{meta:{changes:1}};
          }
        };
      }};
    },
    async batch(statements){for(const statement of statements)await statement.run();}
  };
  return db;
}

const base={texts:{ar:{hero_title:'العنوان'},en:{hero_title:'Title'},fr:{hero_title:'Titre'}},settings:{logo:'',hero_image:''}};
function request(method,path,body){return new Request('https://api.example'+path,body?{method,headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{method})}
const helpers={json:(_request,_env,body,status=200)=>Response.json(body,{status}),readJson:r=>r.json(),isFirstParty:()=>true};

test('Arabic source changes flag untouched translations; manual locale edits stay isolated',async()=>{
  const env={DB:database()};
  const admin={id:'owner'};
  const save=async(locale,value)=>editPublicSite(request('POST','/api/admin/site-content',{locale,key:'hero_title',value}),env,base,helpers,admin);
  const first=await save('ar','عنوان جديد');
  assert.deepEqual((await first.json()).translationStatus,{en:'needs_translation',fr:'needs_translation'});
  await save('en','My manual English headline');
  const second=await save('ar','عنوان عربي أحدث');
  assert.deepEqual((await second.json()).translationStatus,{en:'manual',fr:'needs_translation'});
  const data=await editPublicSite(request('GET','/api/site-edits'),env,base,helpers);
  const result=await data.json();
  assert.equal(result.texts.ar.hero_title,'عنوان عربي أحدث');
  assert.equal(result.texts.en.hero_title,'My manual English headline');
  assert.equal(result.translationStatus,undefined);
});

test('Arabic save automatically refreshes only non-manual English and French text',async()=>{
  const db=database(),calls=[];
  const env={DB:db,AI:{async run(model,{text,source_lang,target_lang}){
    calls.push({model,text,source_lang,target_lang});
    return{translated_text:target_lang+': '+text};
  }}};
  const admin={id:'owner'};
  const save=async(locale,value)=>editPublicSite(request('POST','/api/admin/site-content',{locale,key:'hero_title',value}),env,base,helpers,admin);
  const first=await save('ar','مرحبًا بالطلاب');
  const firstBody=await first.json();
  assert.deepEqual(firstBody.translationStatus,{en:'auto',fr:'auto'});
  assert.equal(firstBody.translations.en,'en: مرحبًا بالطلاب');
  assert.deepEqual(calls.map(call=>call.target_lang),['en','fr']);
  await save('en','My approved manual headline');
  calls.length=0;
  const second=await save('ar','عنوان عربي جديد');
  const secondBody=await second.json();
  assert.deepEqual(secondBody.translationStatus,{en:'manual',fr:'auto'});
  assert.deepEqual(calls.map(call=>call.target_lang),['fr']);
  const result=await (await editPublicSite(request('GET','/api/site-edits'),env,base,helpers)).json();
  assert.equal(result.texts.ar.hero_title,'عنوان عربي جديد');
  assert.equal(result.texts.en.hero_title,'My approved manual headline');
  assert.equal(result.texts.fr.hero_title,'fr: عنوان عربي جديد');
});

test('translation service errors do not undo the Arabic edit',async()=>{
  const env={DB:database(),AI:{run:async()=>{throw Error('provider unavailable')}}};
  const response=await editPublicSite(request('POST','/api/admin/site-content',{locale:'ar',key:'hero_title',value:'نص جديد'}),env,base,helpers,{id:'owner'});
  const body=await response.json();
  assert.equal(body.edit.value,'نص جديد');
  assert.deepEqual(body.translationStatus,{en:'needs_translation',fr:'needs_translation'});
  assert.match(body.translationMessage,/تعذر تحديث/);
});

test('daily translation budget fails closed and leaves translations marked pending',async()=>{
  const db=database();
  const originalPrepare=db.prepare.bind(db);
  db.prepare=sql=>{
    const statement=originalPrepare(sql);
    if(sql.startsWith('INSERT INTO audit_log'))return{bind(...values){return{run:async()=>({meta:{changes:0}})}}};
    return statement;
  };
  let calls=0;
  const env={DB:db,AI:{run:async()=>{calls++;return{translated_text:'translated'}}}};
  const response=await editPublicSite(request('POST','/api/admin/site-content',{locale:'ar',key:'hero_title',value:'نص'}),env,base,helpers,{id:'owner'});
  const body=await response.json();
  assert.equal(calls,0);
  assert.deepEqual(body.translationStatus,{en:'needs_translation',fr:'needs_translation'});
});
