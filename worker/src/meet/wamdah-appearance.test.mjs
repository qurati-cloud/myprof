import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';
import {cleanAppearance,appearanceStorage,appearanceRoute,appearanceJs} from './wamdah-appearance.mjs';
const base={page:'home',lang:'ar',key:'headline',value:{text:'عنوان جديد',color:'#ABC123',fontSize:27}};
test('appearance validates the known fields and safe style/image formats',()=>{
 assert.deepEqual(cleanAppearance(base),base);
 for(const d of [{...base,key:'__proto__'},{...base,page:'constructor'},{...base,lang:'de'},{...base,value:{fontSize:900}},{...base,value:{color:'url(evil)'}},{...base,value:{html:'<script>evil</script>'}},{...base,key:'welcomeIcon',value:{image:'data:image/svg+xml,<svg onload=evil>'}},{...base,key:'body',value:{text:'bad'}}])assert.equal(cleanAppearance(d),null);
 assert.equal(cleanAppearance({...base,value:null}).value,null);new vm.Script(appearanceJs);
});
test('storage preserves independent pages and languages and restores defaults',async()=>{
 const map=new Map(),storage={get:async k=>map.get(k),put:async(k,v)=>map.set(k,structuredClone(v)),transaction:async fn=>fn(storage)};
 const write=d=>appearanceStorage(storage,{action:'appearance-write',...d}),read=(page,lang)=>appearanceStorage(storage,{action:'appearance-read',page,lang});
 assert.equal((await write(base)).status,200);
 await write({...base,lang:'en',value:{text:'English title'}});await write({...base,key:'description',value:{text:'description'}});
 assert.equal((await(await read('home','ar')).json()).items.headline.text,'عنوان جديد');assert.equal((await(await read('home','en')).json()).items.headline.text,'English title');assert.deepEqual((await(await read('account','ar')).json()).items,{});
 await write({...base,value:null});assert.equal((await(await read('home','ar')).json()).items.headline,undefined);assert.equal((await(await read('home','ar')).json()).items.description.text,'description');
});
test('only authenticated owner can write; origin check and public read',async()=>{
 const url='https://wamdah.ca/meet/api/appearance?page=home',env={WAMDAH_IDENTITIES:{}};
 const helpers={authenticateWamdah:async()=>null,firstParty:r=>r.headers.get('origin')==='https://wamdah.ca',identityStub:()=>({}),internal:async(_s,d)=>Response.json({items:{},action:d.action}),languageFor:()=> 'ar'};
 const post=origin=>new Request(url,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({key:'headline',value:{text:'x'}})});
 assert.equal((await appearanceRoute(post('https://wamdah.ca'),env,helpers)).status,403);
 const owner={...helpers,authenticateWamdah:async()=>({isAdmin:true})};
 assert.equal((await appearanceRoute(post('https://other.test'),env,owner)).status,403);
 assert.equal((await appearanceRoute(post('https://wamdah.ca'),env,owner)).status,200);
 assert.equal((await(await appearanceRoute(new Request(url),env,helpers)).json()).isAdmin,false);
 assert.equal((await(await appearanceRoute(new Request(url),env,owner)).json()).isAdmin,true);
});
