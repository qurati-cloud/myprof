import assert from 'node:assert/strict';
import test from 'node:test';
import { editPublicSite } from '../worker/src/site-editor.js';

function database() {
  const rows=new Map();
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
