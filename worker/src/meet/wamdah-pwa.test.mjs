import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {inflateSync} from 'node:zlib';import worker from '../wamdah-meet.mjs';import {manifest,pngIcon,sw,installJs} from './wamdah-pwa.mjs';
test('Wamdah PWA is scoped to Meet and does not cache private responses',async()=>{assert.equal(manifest.start_url,'/meet');assert.equal(manifest.scope,'/meet');new vm.Script(sw);new vm.Script(installJs);assert.ok(!sw.includes('caches.'));const page=await worker.fetch(new Request('https://wamdah.ca/meet'),{});const html=await page.text();assert.ok(html.includes('/meet/manifest.webmanifest'));assert.ok(html.includes('installMeet'));const service=await worker.fetch(new Request('https://wamdah.ca/meet/sw.js'),{});assert.equal(service.headers.get('service-worker-allowed'),'/meet');assert.equal(service.status,200);const js=await worker.fetch(new Request('https://wamdah.ca/meet/app.js'),{});new vm.Script(await js.text());});
test('install icons have valid PNG dimensions and image data',()=>{for(const size of [192,512]){const buf=Buffer.from(pngIcon(size));assert.equal(buf.readUInt32BE(16),size);assert.equal(buf.readUInt32BE(20),size);assert.equal(buf[25],3);const chunks=[];let pos=8;while(pos<buf.length){const n=buf.readUInt32BE(pos),type=buf.toString('ascii',pos+4,pos+8);if(type==='IDAT')chunks.push(buf.subarray(pos+8,pos+8+n));pos+=n+12}assert.equal(inflateSync(Buffer.concat(chunks)).length,(size+1)*size);assert.equal(pos,buf.length)}});


function installHarness({ua='',platform='',touch=0,lang='ar',standalone=false,mode=false,storageMap=new Map()}={}){
 const listeners={},b={hidden:true,dataset:{}},hint={hidden:true};let registered;
 const sandbox={setTimeout:(f)=>setTimeout(f,0),clearTimeout,localStorage:{getItem:k=>storageMap.get(k)||null,setItem:(k,v)=>storageMap.set(k,v),removeItem:k=>storageMap.delete(k)},document:{documentElement:{lang},getElementById:id=>id==='installMeet'?b:hint},navigator:{userAgent:ua,platform,maxTouchPoints:touch,standalone,serviceWorker:{register:async(...args)=>{registered=args}}},matchMedia:q=>({matches:mode&&q.includes('standalone'),addEventListener(){}}),addEventListener:(name,cb)=>{listeners[name]=cb}};
 vm.runInNewContext(installJs,sandbox);return{b,hint,listeners,registered};
}
test('installation automatically selects iPad, Android, Mac Safari and Windows',async()=>{
 for(const [cfg,os,pattern] of [
 [{ua:'Mozilla iPad Safari',platform:'MacIntel',touch:5},'ios',/iPhone أو iPad/],
 [{ua:'Mozilla Android Chrome',platform:'Linux'},'android',/Android/],
 [{ua:'Mozilla Macintosh Safari',platform:'MacIntel'},'mac',/Dock/],
 [{ua:'Mozilla Windows Chrome',platform:'Win32'},'windows',/Windows/],
 [{ua:'Mozilla Macintosh Chrome',platform:'MacIntel',lang:'en'},'mac',/On Mac in Chrome/]
 ]){const h=installHarness(cfg);assert.equal(h.b.dataset.device,os);assert.equal(h.b.hidden,false);await h.b.onclick();assert.match(h.hint.textContent,pattern);assert.equal(h.hint.hidden,false);assert.equal(h.registered[0],'/meet/sw.js')}
});
test('native installation prompt is preferred; installation event and standalone hide button',async()=>{
 const h=installHarness({ua:'Android Chrome'});let prompts=0,prevented=false;
 h.listeners.beforeinstallprompt({preventDefault(){prevented=true},prompt:async()=>{prompts++},userChoice:Promise.resolve({outcome:'accepted'})});
 await h.b.onclick();assert.equal(prompts,1);assert.equal(prevented,true);assert.equal(h.hint.hidden,true);
 h.listeners.appinstalled();assert.equal(h.b.hidden,true);assert.equal(installHarness({mode:true}).b.hidden,true);assert.equal(installHarness({standalone:true}).b.hidden,true);
});

test('remember confirmed installation in browser and allow a new native offer after uninstall',async()=>{const storageMap=new Map();const app=installHarness({standalone:true,storageMap});assert.equal(app.b.hidden,true);const tab=installHarness({ua:'Mozilla Macintosh Chrome',platform:'MacIntel',storageMap});assert.equal(tab.b.hidden,true);tab.listeners.beforeinstallprompt({preventDefault(){},prompt:async()=>{},userChoice:Promise.resolve({outcome:'dismissed'})});assert.equal(tab.b.hidden,false);const next=installHarness({storageMap});assert.equal(next.b.hidden,false);tab.listeners.appinstalled();assert.equal(installHarness({storageMap}).b.hidden,true);});

test('install click waits for the browser offer and the page allows the manifest',async()=>{
 const h=installHarness({ua:'Mozilla Macintosh Chrome',platform:'MacIntel'});let prompts=0;
 const click=h.b.onclick();h.listeners.beforeinstallprompt({preventDefault(){},prompt:async()=>{prompts++},userChoice:Promise.resolve({outcome:'accepted'})});await click;
 assert.equal(prompts,1);assert.equal(h.hint.hidden,true);
 const page=await worker.fetch(new Request('https://wamdah.ca/meet'),{});assert.match(page.headers.get('content-security-policy'),/manifest-src 'self'/);
});
