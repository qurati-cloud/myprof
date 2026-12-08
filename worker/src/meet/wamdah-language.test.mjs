import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import worker from '../wamdah-meet.mjs';import {translate,languageFor,localizedHtml} from './wamdah-language.mjs';
import {adminHtml} from './wamdah-admin.mjs';
test('Wamdah language cookie selects three localized pages and syntactically valid scripts',async()=>{
 for(const [lang,dir,create,profile,admin] of [['ar','rtl','اجتماع فردي','ملفي الشخصي','لوحة إدارة'],['en','ltr','Individual meeting','My profile','Administration dashboard'],['fr','ltr','Réunion individuelle','Mon profil','Tableau de bord administratif']]){
  const get=async path=>worker.fetch(new Request('https://wamdah.ca/meet'+path,{headers:{cookie:'wamdah_meet_lang='+lang}}),{});
  for(const [path,label] of [['',create],['/account',profile]]){const r=await get(path);assert.equal(r.status,200);const html=await r.text();assert.ok(html.includes('lang="'+lang+'" dir="'+dir+'"'));assert.ok(html.includes(label));assert.ok(html.includes('/meet/language.js'))}
  assert.equal((await get('/admin')).status,403);assert.ok(localizedHtml(adminHtml,lang).includes(admin));
  for(const path of ['/app.js','/account.js','/admin.js','/install.js','/language.js']){const r=await get(path);assert.equal(r.status,200);new vm.Script(await r.text())}
 }
 assert.equal(languageFor(new Request('https://wamdah.ca/meet',{headers:{cookie:'wamdah_meet_lang=invalid'}})),'ar');
 assert.equal(translate('اسم غير معروف','en'),'اسم غير معروف');
});
