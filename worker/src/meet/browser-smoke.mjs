// Test-only loopback server: real browser UI + WebRTC, simulated identity/storage.
// Never deploy this server; it contains artificial test identities.
import {createServer} from 'node:http';
import {randomBytes,createHash} from 'node:crypto';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {meetRoute} from './route.mjs';
import {applyRoom} from './room.mjs';
import wamdahWorker from '../wamdah-meet.mjs';
import {WamdahIdentity} from './wamdah-identity.mjs';
const wamdah=process.env.MEET_PRODUCT==='wamdah',entry=wamdah?'/meet':'/academy/meet';
const pilotInvite='isolated-browser-test-invite-code';
function mockStorage(){const m=new Map();const api={get:async k=>Array.isArray(k)?new Map(k.filter(x=>m.has(x)).map(x=>[x,structuredClone(m.get(x))])):m.get(k),put:async(k,v)=>{if(typeof k==='object')for(const [a,b] of Object.entries(k))m.set(a,structuredClone(b));else m.set(k,structuredClone(v))},delete:async k=>Array.isArray(k)?k.filter(x=>m.delete(x)).length:m.delete(k),list:async({prefix})=>new Map([...m].filter(([k])=>k.startsWith(prefix))),transaction:async fn=>fn(api)};return api}
const identities=new Map();
const teacher='t'.repeat(43),student='s'.repeat(43),states=new Map();
const hash=async s=>createHash('sha256').update(s).digest('hex');
const roles=new Map([[await hash(teacher),{id:'teacher',role:'teacher'}],[await hash(student),{id:'student',role:'student'}]]);
const env={DB:{prepare(){return {bind(token){return {first:async()=>roles.get(token)||null}}}}},MEET_ROOMS:{idFromName:key=>key,get:key=>({fetch:async(url,req)=>{const x=JSON.parse(req.body);const result=applyRoom(states.get(key),x.actor,x.action,x.data);if(result.changed)states.set(key,result.state);return Response.json(result.body,{status:result.status})}})}};
env.WAMDAH_ADMIN_EMAIL='browser-0@example.test';env.WAMDAH_RESEND_KEY='test-only';env.WAMDAH_EMAIL_FROM='test@example.test';let verificationMessage;env.WAMDAH_EMAIL_FETCH=async(url,opts)=>{verificationMessage=JSON.parse(opts.body);return new Response('{}')};env.WAMDAH_IDENTITIES={idFromName:k=>k,get(k){if(!identities.has(k))identities.set(k,new WamdahIdentity({storage:mockStorage()}));return {fetch:(url,opts)=>identities.get(k).fetch(new Request(url,opts))}}};
const server=createServer(async(req,res)=>{try{const chunks=[];for await(const c of req)chunks.push(c);const origin='http://'+req.headers.host;
 const request=new Request(origin+req.url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})});
 const result=wamdah?await wamdahWorker.fetch(request,env):await meetRoute(request,env,{getCookie:r=>r.headers.get('cookie')?.split(';').find(s=>s.trim().startsWith('mp_academy='))?.trim().slice(11),sha256:hash,randomToken:()=>randomBytes(32).toString('base64url'),isFirstParty:r=>r.headers.get('origin')===origin});
 res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()));
 }catch(e){res.writeHead(500);res.end('test server error');console.error(e)}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required','--disable-features=WebRtcHideLocalIpsWithMdns']});
 const contexts=await Promise.all([browser.newContext({permissions:['camera','microphone']}),browser.newContext({permissions:['camera','microphone']})]);
 if(!wamdah)for(let i=0;i<2;i++)await contexts[i].addCookies([{name:'mp_academy',value:i?student:teacher,url:base}]);
 for(const context of contexts)await context.addInitScript(()=>{const Native=window.RTCPeerConnection;window.__testPeers=[];window.RTCPeerConnection=class extends Native{constructor(...args){super(...args);window.__testPeers.push(this)}}});
 const [h,g]=await Promise.all(contexts.map(c=>c.newPage()));
 for(const p of [h,g])p.on('pageerror',e=>console.error('browser page error',e.message));
 async function openBoardExtras(p){if(!wamdah)return;if(await p.locator('#boardExtras').isHidden())await p.locator('#boardExtrasToggle').click()}
async function openMeetingOptions(p,panels=true){
  if(!wamdah)return;
  await p.locator('#room').waitFor();
  if(await p.locator('#meetingMore').getAttribute('aria-expanded')!=='true')await p.locator('#meetingMore').click();
  await p.locator('#meetingDrawer').waitFor();
  if(panels)for(const id of ['mobileChat','mobileFiles'])if(await p.locator('#'+id).getAttribute('aria-expanded')!=='true')await p.locator('#'+id).click();
 }
 async function signIn(p,email,owner=false){
  const password='test-password-12345';
  await p.goto(base+'/meet/account');
  if(owner){env.WAMDAH_OWNER_SETUP='test-only-owner-setup-code-1234567890';const result=await p.evaluate(async data=>{const r=await fetch('/meet/api/account/owner-bootstrap',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});return r.status},{email,password,setup:env.WAMDAH_OWNER_SETUP});assert.equal(result,200);delete env.WAMDAH_OWNER_SETUP}
  else{
   await p.locator('#modeRegister').click();await p.locator('[name=firstName]').fill('Test');await p.locator('[name=lastName]').fill('Participant');await p.locator('[name=email]').fill(email);await p.locator('[name=password]').fill(password);await p.locator('[value=register]').click();
   await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('أرسلنا رابط تأكيد')).catch(async e=>{console.error('Synthetic signup status:',await p.locator('#status').textContent());throw e});
   const fragment=verificationMessage.text.match(/#verify-[a-f0-9]{64}\.[A-Za-z0-9_-]{43}/)[0];await p.goto(base+'/meet/account'+fragment);
   await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('تم تأكيد بريدك الإلكتروني'));
  }
  await p.locator('[name=email]').fill(email);await p.locator('[name=password]').fill(password);await p.locator('[value=login]').click();await p.waitForURL(url=>url.pathname==='/meet');
 }
 if(wamdah){await signIn(h,'browser-0@example.test',true);await signIn(g,'browser-1@example.test');}
await h.goto(base+entry);let invite;if(wamdah){assert.equal(await h.locator('#createGroup').isVisible(),false);const legacy=await h.evaluate(async()=>{const r=await fetch('/meet/api/rooms/create',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({mode:'individual'})});return r.json()});invite=base+entry+'#'+legacy.room;await h.goto(invite);await h.locator('#join').click()}else{await h.locator('#create').click();await h.locator('#link').waitFor();invite=await h.locator('#link').inputValue()}assert.ok(invite.includes('#'));
 await g.goto(invite);await g.locator('#join').click();await g.waitForFunction(()=>document.querySelector('#status').textContent.includes('غرفة الانتظار'));
 await openMeetingOptions(h);await h.locator('#admit').click();await g.locator('#room').waitFor();await openMeetingOptions(g);
 for(const p of [h,g]){await p.locator('#camera').click();await p.locator('#mic').click()}
 try{for(const p of [h,g])await p.waitForFunction(()=>{const v=document.querySelector('#remote');return v.srcObject?.getTracks().length===2&&v.videoWidth>0},{},{timeout:45000})}catch(e){for(const p of [h,g])console.log('media diagnostics',await p.evaluate(async()=>({status:document.querySelector('#status').textContent,connection:document.querySelector('#connection').textContent,local:document.querySelector('#local').srcObject?.getTracks().map(t=>({kind:t.kind,ready:t.readyState})),remote:document.querySelector('#remote').srcObject?.getTracks().map(t=>({kind:t.kind,muted:t.muted,ready:t.readyState})),videoWidth:document.querySelector('#remote').videoWidth,peers:await Promise.all(window.__testPeers.map(async pc=>({connection:pc.connectionState,ice:pc.iceConnectionState,signaling:pc.signalingState,local:pc.localDescription?.type,remote:pc.remoteDescription?.type,senders:pc.getSenders().map(s=>s.track?.kind)})))})));throw e}
 if(wamdah){assert.equal(await h.locator('#boardArea').isVisible(),false);assert.equal(await g.locator('#boardArea').isVisible(),false);await h.evaluate(()=>{window.__displayRequests=[];navigator.mediaDevices.getDisplayMedia=async o=>{window.__displayRequests.push(JSON.parse(JSON.stringify(o)));const c=document.createElement('canvas');c.width=320;c.height=180;const x=c.getContext('2d');x.fillStyle='#3a6';x.fillRect(0,0,320,180);return c.captureStream(5)}});for(const [id,surface] of [['shareDisplay','monitor'],['shareWindow','window'],['shareTab','browser']]){await h.locator('#screen').click();await h.locator('#'+id).click();await h.waitForFunction(n=>window.__displayRequests.length===n&&!document.querySelector('#shareStop').hidden,['shareDisplay','shareWindow','shareTab'].indexOf(id)+1);const req=await h.evaluate(()=>window.__displayRequests.at(-1));assert.equal(req.video.displaySurface,surface);assert.equal(req.audio,false);if(surface==='browser'){assert.equal(req.preferCurrentTab,false);assert.equal(req.selfBrowserSurface,'exclude')}}await h.locator('#screen').click();assert.equal(await h.locator('#shareStop').isVisible(),true);assert.equal(await h.locator('#shareNote').isVisible(),true);await h.locator('#shareStop').click();await h.waitForFunction(()=>document.querySelector('#shareStop').hidden);await h.locator('#screen').click();await h.locator('#shareDisplay').waitFor();await h.locator('#shareBoard').click();await g.locator('#boardArea').waitFor();await h.locator('#boardArea').waitFor()}
 await h.locator('#board').scrollIntoViewIfNeeded();
 const box=await h.locator('#board').boundingBox();await h.mouse.move(box.x+30,box.y+30);await h.mouse.down();await h.mouse.move(box.x+130,box.y+100,{steps:12});
 const hasInk=()=>{const c=document.querySelector('#board'),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return a.some((n,i)=>i%4!==3&&n<230)};
 await g.waitForFunction(hasInk);assert.equal([...states.values()][0].board.length,0,'remote sees ink before server commit');await h.mouse.up();await h.waitForFunction(()=>document.querySelector('#room').hidden===false);await g.waitForFunction(hasInk);await g.waitForFunction(()=>document.querySelector('#undo').disabled);
 if(wamdah){const current=()=>[...states.values()][0].board[0];for(let i=0;i<20&&!current();i++)await h.waitForTimeout(100);assert.ok(current());const before=structuredClone(current());await h.locator('#boardMove').click();await h.locator('#board').scrollIntoViewIfNeeded();const r=await h.locator('#board').boundingBox();const [x,y]=before.points[0],sx=r.x+x*r.width/1200,sy=r.y+y*r.height/640;await h.mouse.move(sx,sy);await h.mouse.down();await h.mouse.move(sx+40,sy+25,{steps:5});await h.mouse.up();for(let i=0;i<30&&current()?.points[0][0]===x;i++)await h.waitForTimeout(100);assert.ok(current().points[0][0]>x);assert.equal([...states.values()][0].board.length,1);{const items=()=>[...states.values()][0].board,until=async f=>{for(let i=0;i<50&&!f();i++)await h.waitForTimeout(100);assert.ok(f())};assert.equal(await h.locator('#boardSelectTools').isVisible(),true);assert.match(await h.locator('#selectionCount').textContent(),/1/);await h.keyboard.press('Escape');assert.equal(await h.locator('#selDuplicate').isDisabled(),true);await h.locator('#selAll').click();assert.match(await h.locator('#selectionCount').textContent(),/1/);await h.locator('#selDuplicate').click();await until(()=>items().length===2);const [a0,b0]=items().map(i=>structuredClone(i));assert.notEqual(a0.id,b0.id);assert.equal(b0.points[0][0]-a0.points[0][0],24);assert.equal(b0.points[0][1]-a0.points[0][1],24);await h.locator('#selAll').click();assert.match(await h.locator('#selectionCount').textContent(),/2/);const rb=await h.locator('#board').boundingBox(),px=([x,y])=>[rb.x+x*rb.width/1200,rb.y+y*rb.height/640];let [qx,qy]=px(a0.points[0]);await h.mouse.move(qx,qy);await h.mouse.down();await h.mouse.move(qx+30,qy+12,{steps:5});await h.mouse.up();await until(()=>items()[0].points[0][0]!==a0.points[0][0]);const dx=items()[0].points[0][0]-a0.points[0][0],dy=items()[0].points[0][1]-a0.points[0][1];assert.ok(dx>0);assert.equal(items()[1].points[0][0]-b0.points[0][0],dx,'group moved together');assert.equal(items()[1].points[0][1]-b0.points[0][1],dy);await h.keyboard.press('Escape');assert.equal(await h.locator('#selectionCount').textContent(),'');[qx,qy]=px(items()[0].points[0]);await h.mouse.click(qx,qy);assert.match(await h.locator('#selectionCount').textContent(),/1/);await h.locator('#selFront').click();await until(()=>items()[1].id===a0.id);await h.locator('#selBack').click();await until(()=>items()[0].id===a0.id);await h.locator('#selCopy').click();await h.locator('#selPaste').click();await until(()=>items().length===3);assert.equal(items()[2].points[0][0]-items()[0].points[0][0],24);await h.keyboard.press('Control+d');await until(()=>items().length===4);await h.locator('#selDelete').click();await until(()=>items().length===3);await h.locator('#zoomIn').click();await h.locator('#zoomIn').click();assert.equal(await h.locator('#zoomReset').textContent(),'150%');assert.equal(await h.locator('#boardCanvasWrap').evaluate(e=>e.style.getPropertyValue('--board-zoom')),'1.5');const vw=await h.locator('#boardViewport').evaluate(e=>[e.scrollWidth,e.clientWidth,e.scrollHeight,e.clientHeight]);assert.ok(vw[0]>vw[1]+2||vw[2]>vw[3]+2,'zoomed board scrolls '+vw);await h.locator('#zoomReset').click();assert.equal(await h.locator('#boardCanvasWrap').evaluate(e=>e.style.getPropertyValue('--board-zoom')),'1');await h.locator('#selAll').click();assert.match(await h.locator('#selectionCount').textContent(),/3/);[qx,qy]=px(items()[0].points[0]);await h.keyboard.down('Shift');await h.mouse.click(qx,qy);await h.keyboard.up('Shift');assert.match(await h.locator('#selectionCount').textContent(),/2/);await h.keyboard.press('Delete');await until(()=>items().length===1);assert.equal(items()[0].id,a0.id);console.log('Board selection: multi-select, group move, layer order, copy/paste/duplicate, keyboard delete and zoom verified.');await openMeetingOptions(h)}await h.locator('#boardMove').click();await h.locator('#boardToggle').click();await g.locator('#boardArea').waitFor({state:'hidden'});await h.locator('#boardToggle').click();await g.locator('#boardArea').waitFor();}
 const jpeg=await h.evaluate(()=>{const c=document.createElement('canvas');c.width=100;c.height=100;const ctx=c.getContext('2d');ctx.fillStyle='red';ctx.fillRect(0,0,100,100);return c.toDataURL('image/jpeg').split(',')[1]});
 h.once('dialog',d=>d.accept());await h.locator('#imageFile').setInputFiles({name:'lesson.jpg',mimeType:'image/jpeg',buffer:Buffer.from(jpeg,'base64')});
 await g.waitForFunction(()=>{const p=document.querySelector('#board').getContext('2d').getImageData(600,320,1,1).data;return p[0]>200&&p[1]<60&&p[2]<60});
 await h.locator('#permit').click();await g.waitForFunction(()=>!document.querySelector('#undo').disabled);
 await h.locator('#newPage').click();await g.waitForFunction(()=>document.querySelector('#pageLabel').textContent.includes('2 / 2'));
 await h.locator('#textMode').click();if(!wamdah)await h.locator('#boardText').fill('بِسْمِ الله');await h.locator('#textSize').fill('40');
 await h.locator('#board').scrollIntoViewIfNeeded();const textBox=await h.locator('#board').boundingBox();await h.mouse.click(textBox.x+textBox.width*.75,textBox.y+textBox.height*.2);
 if(wamdah){const input=h.locator('#boardInlineText');await input.locator('div').first().click();await input.pressSequentially('بِسْمِ الله');await input.press('Enter');await input.pressSequentially('Second line');assert.deepEqual(await input.locator(':scope > div').allTextContents(),['بِسْمِ الله','Second line']);const selectLine=async i=>input.evaluate((el,i)=>{const r=document.createRange();r.selectNodeContents(el.children[i]);const s=window.getSelection();s.removeAllRanges();s.addRange(r)},i);await selectLine(0);await h.locator('#boardTextAlignment [data-alignment=center]').click();await selectLine(1);await h.locator('#boardTextAlignment [data-alignment=left]').click();assert.equal(await input.locator(':scope > div').nth(0).evaluate(el=>el.style.textAlign),'center');assert.equal(await input.locator(':scope > div').nth(1).evaluate(el=>el.style.textAlign),'left');assert.equal(await h.locator('#boardAlignmentPreview').count(),0);assert.equal(await h.locator('#boardTextAlignment svg').count(),4);assert.equal(await h.locator('#boardTextAlignment button').first().evaluate(el=>el.getBoundingClientRect().width),25);await h.locator('#boardTextStyles select').selectOption('traditional');await h.locator('#boardTextStyles [data-format=bold]').click();await h.locator('#boardTextStyles [data-format=underline]').click();await h.locator('#boardTextSave').click();await input.waitFor({state:'detached'});await h.locator('#textMode').click();}
 await g.waitForFunction(hasInk);assert.equal([...states.values()][0].board[0].text,wamdah?'بِسْمِ الله\nSecond line':'بِسْمِ الله');
 await h.locator('#prevPage').click();await g.waitForFunction(()=>document.querySelector('#pageLabel').textContent.includes('1 / 2'));
 await g.locator('#chatInput').fill('مرحبًا <b>نص عادي</b>');await g.locator('#chatSend').click();
 await h.waitForFunction(()=>document.querySelector('#chatLog').textContent.includes('مرحبًا <b>نص عادي</b>'));
 assert.equal(await h.locator('#chatLog b').count(),0);
 if(wamdah){
  const attachment=Buffer.from('ملف تجريبي للمشاركة\n'.repeat(4000));
  h.once('dialog',d=>d.accept());await h.locator('#shareFile').setInputFiles({name:'lesson.txt',mimeType:'text/plain',buffer:attachment});
  await g.waitForFunction(()=>document.querySelector('#fileList').textContent.includes('lesson.txt'));
  const sharedPromise=g.waitForEvent('download');await g.locator('#fileList').getByRole('button',{name:'تنزيل'}).click();const shared=await sharedPromise,sharedBytes=[];for await(const chunk of await shared.createReadStream())sharedBytes.push(chunk);assert.deepEqual(Buffer.concat(sharedBytes),attachment);
  h.once('dialog',d=>d.accept());await h.locator('#fileList').getByRole('button',{name:'حذف'}).click();await g.waitForFunction(()=>!document.querySelector('#fileList').textContent.includes('lesson.txt'));
  h.once('dialog',d=>d.accept());await h.locator('#recordRequest').click();await g.locator('#recordConsent').waitFor();assert.equal(await h.locator('#recordStart').isVisible(),false);
  g.once('dialog',d=>d.accept());await g.locator('#recordConsent').click();await h.locator('#recordStart').click();
  await g.waitForFunction(()=>document.querySelector('#recordStatus').textContent.includes('التسجيل جارٍ'));await h.waitForTimeout(2200);
  await g.locator('#recordStop').click();await h.locator('#recordDownload').waitFor({timeout:20000});
  const recordPromise=h.waitForEvent('download');await h.locator('#recordLink').click();const record=await recordPromise,recordBytes=[];for await(const chunk of await record.createReadStream())recordBytes.push(chunk);assert.ok(Buffer.concat(recordBytes).length>1000,'nonempty local recording');
  console.log('Attachment round trip, removal, unanimous recording consent, withdrawal and local download verified.');
  // Generate a one-page valid PDF with a red rectangle, no external fixtures.
  const content='1 0 0 rg 0 0 200 200 re f';
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << >> /Contents 4 0 R >>','<< /Length '+content.length+' >>'+String.fromCharCode(10)+'stream'+String.fromCharCode(10)+content+String.fromCharCode(10)+'endstream'];
  const nl=String.fromCharCode(10);let pdf='%PDF-1.4'+nl;const offsets=[0];for(let i=0;i<objects.length;i++){offsets.push(pdf.length);pdf+=(i+1)+' 0 obj'+nl+objects[i]+nl+'endobj'+nl}const xref=pdf.length;pdf+='xref'+nl+'0 '+offsets.length+nl+'0000000000 65535 f '+nl+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n '+nl).join('')+'trailer'+nl+'<< /Size '+offsets.length+' /Root 1 0 R >>'+nl+'startxref'+nl+xref+nl+'%%EOF'+nl;
  h.once('dialog',d=>d.accept());await h.locator('#pdfFile').setInputFiles({name:'test.pdf',mimeType:'application/pdf',buffer:Buffer.from(pdf)});
  await h.locator('#pdfOptions').waitFor({timeout:30000});await h.locator('#pdfImport').click();
  await g.waitForFunction(()=>document.querySelector('#pageLabel').textContent.includes('3 / 3'));
  await g.waitForFunction(()=>{const p=document.querySelector('#board').getContext('2d').getImageData(600,320,1,1).data;return p[0]>200&&p[1]<60&&p[2]<60});
  const downloadPromise=h.waitForEvent('download');await openBoardExtras(h);await h.locator('#exportPDF').click();const downloaded=await downloadPromise;const stream=await downloaded.createReadStream();const bytes=[];for await(const chunk of stream)bytes.push(chunk);const exported=Buffer.concat(bytes);assert.ok(exported.subarray(0,8).toString().startsWith('%PDF-1.4'));
  const count=await h.evaluate(async data=>{const pdf=await import('/meet/pdf.mjs');pdf.GlobalWorkerOptions.workerSrc='/meet/pdf.worker.mjs';const task=pdf.getDocument({data:new Uint8Array(data),useWasm:false,isEvalSupported:false});const doc=await task.promise;const n=doc.numPages;await task.destroy();return n},Array.from(exported));assert.equal(count,3);
  await h.locator('#prevPage').click();await h.waitForFunction(()=>document.querySelector('#pageLabel').textContent.includes('2 / 3'));await g.waitForFunction(()=>document.querySelector('#pageLabel').textContent.includes('2 / 3'));
  await h.locator('#prevPage').click();await g.waitForFunction(()=>document.querySelector('#pageLabel').textContent.includes('1 / 3'));
  await h.waitForFunction(()=>document.querySelector('#pageLabel').textContent.includes('1 / 3'));
  const lessonPromise=h.waitForEvent('download');await openBoardExtras(h);await h.locator('#archive').click();const lesson=await lessonPromise,lessonBytes=[];for await(const chunk of await lesson.createReadStream())lessonBytes.push(chunk);const savedLesson=JSON.parse(Buffer.concat(lessonBytes).toString());assert.equal(savedLesson.pages.length,3);assert.equal(savedLesson.pages[1].board[0].font,'traditional');assert.equal(savedLesson.pages[1].board[0].bold,true);
  await h.locator('#laserTool').click();await h.locator('#board').scrollIntoViewIfNeeded();const rect=await h.locator('#board').boundingBox();await h.mouse.move(rect.x+rect.width*.45,rect.y+rect.height*.45);await g.locator('#boardLaserDot').waitFor({timeout:10000});assert.equal([...states.values()][0].board.length,savedLesson.pages[0].board.length);await h.locator('#laserTool').click();
  const originalRevision=[...states.values()][0].revision;h.once('dialog',d=>d.accept());await h.locator('#restoreFile').setInputFiles({name:'lesson.json',mimeType:'application/json',buffer:Buffer.concat(lessonBytes)});for(let i=0;i<40&&[...states.values()][0].revision===originalRevision;i++)await h.waitForTimeout(150);assert.ok([...states.values()][0].revision>originalRevision);assert.equal([...states.values()][0].pages.length,2);await g.waitForFunction(()=>document.querySelector('#pageLabel').textContent.includes('1 / 3'));console.log('Editable board archive reopened, styled text retained and live teacher pointer verified.');

 }
 await g.reload();await g.locator('#join').click();await g.locator('#room').waitFor();await g.waitForFunction(()=>document.querySelector('#chatLog').textContent.includes('مرحبًا'));await g.waitForFunction(hasInk);await g.waitForFunction(()=>{const p=document.querySelector('#board').getContext('2d').getImageData(600,320,1,1).data;return p[0]>200&&p[1]<60&&p[2]<60});
 await h.locator('#end').click({trial:true});h.once('dialog',d=>d.accept());await h.locator('#end').click();await g.waitForFunction(()=>document.querySelector('#room').hidden);
 if(wamdah){
  const groupSize=process.env.MEET_GROUP_SIZE==='8'?8:6;
  const more=await Promise.all(Array.from({length:groupSize-2},(_,i)=>browser.newContext({permissions:['camera','microphone'],extraHTTPHeaders:{'CF-Connecting-IP':'192.0.2.'+(i+10)}})));
  const extra=await Promise.all(more.map(c=>c.newPage()));
  for(let i=0;i<extra.length;i++)await signIn(extra[i],'group-'+i+'@example.test');
  const pages=[h,g,...extra];
  await h.locator('#create').click();await openMeetingOptions(h);await h.locator('#link').waitFor();const groupLink=await h.locator('#link').inputValue();
  for(const p of pages.slice(1)){await p.goto(groupLink);await p.locator('#join').click();await p.waitForFunction(()=>document.querySelector('#status').textContent.includes('غرفة الانتظار'))}
  for(let i=0;i<groupSize-1;i++){await h.locator('#groupWaiting button').filter({hasText:'قبول'}).first().click();await h.waitForFunction(n=>document.querySelector('#groupMembers').children.length===n,i+2)}
  for(const p of pages){await openMeetingOptions(p);await p.locator('#groupPanel').waitFor();await p.locator('#camera').click();await p.locator('#mic').click()}await h.locator('#audioProfile').selectOption('recitation');await h.waitForFunction(()=>{const t=document.querySelector('#local').srcObject?.getAudioTracks()[0];return t&&['echoCancellation','noiseSuppression','autoGainControl'].every(k=>t.getConstraints()[k]===false)});await h.locator('#rawAudioStatus').waitFor();assert.ok(await h.locator('#rawAudioStatus').textContent());await h.locator('#audioProfile').selectOption('speech');await h.waitForFunction(()=>{const t=document.querySelector('#local').srcObject?.getAudioTracks()[0];return t&&['echoCancellation','noiseSuppression','autoGainControl'].every(k=>t.getConstraints()[k]===true)});await h.locator('#rawAudioStatus').waitFor({state:'hidden'});
  for(const p of pages)await p.waitForFunction(n=>{const videos=[...document.querySelectorAll('#groupVideos video')];return videos.length===n&&videos.every(v=>v.srcObject?.getTracks().length===2&&v.videoWidth>0)},groupSize-1,{timeout:90000});
  // Close a real connected peer to simulate a transport failure. Automatic recovery must keep local capture and membership.
  const oldClient=[...states.values()].find(s=>s.mode==='group'&&!s.ended).members[0].client;
  await h.evaluate(()=>{window.__testRecoveryMic=document.querySelector('#local').srcObject.getAudioTracks()[0];const pc=window.__testPeers.find(p=>p.connectionState==='connected');if(!pc)throw Error('No connected peer to interrupt');pc.close()});
  await h.waitForFunction(()=>document.querySelector('#connection').textContent.includes('إعادة الاتصال'),{},{timeout:20000});
  const deadline=Date.now()+45000;while(Date.now()<deadline&&[...states.values()].find(s=>s.mode==='group'&&!s.ended).members[0].client===oldClient)await h.waitForTimeout(250);
  assert.notEqual([...states.values()].find(s=>s.mode==='group'&&!s.ended).members[0].client,oldClient);
  await h.waitForFunction(n=>{const vs=[...document.querySelectorAll('#groupVideos video')];return vs.length===n&&vs.every(v=>v.videoWidth>0)},groupSize-1,{timeout:90000});
  assert.equal(await h.evaluate(()=>document.querySelector('#local').srcObject.getAudioTracks()[0]===window.__testRecoveryMic),true);
  console.log('Group automatic reconnect recovered interrupted transport without replacing local microphone.');
  await h.locator('#cameraQuality').selectOption('audio');await h.waitForFunction(()=>document.querySelector('#local').srcObject?.getVideoTracks()[0]?.getConstraints().frameRate?.ideal===3);await h.locator('#cameraQuality').selectOption('auto');await h.locator('#networkRefresh').click();await h.waitForFunction(n=>document.querySelectorAll('#networkReport p').length===n,groupSize-1);assert.ok(await h.locator('#networkReport').textContent());
  // Transient signaling outage must not end the meeting or discard capture.
  let failedPoll=false;const pollRoute='**/meet/api/rooms/poll';await h.route(pollRoute,async route=>{if(!failedPoll){failedPoll=true;await route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'temporary_test_failure'})})}else await route.continue()});
  await h.waitForFunction(()=>document.querySelector('#status').textContent.includes('temporary_test_failure'));await h.waitForFunction(()=>document.querySelector('#status').textContent.includes('المشاركون'));
  await h.unroute(pollRoute);assert.ok(failedPoll);assert.equal(await h.evaluate(()=>document.querySelector('#local').srcObject.getAudioTracks()[0]===window.__testRecoveryMic),true);
  // A transient failure publishing a camera change must retain local preview and retry on next poll.
  await h.locator('#camera').click();await h.waitForFunction(()=>!document.querySelector('#local').srcObject?.getVideoTracks().length);
  let mediaPublishFailed=false;const sourceRoute='**/meet/api/rooms/media-source';await h.route(sourceRoute,async route=>{if(!mediaPublishFailed&&route.request().postDataJSON().source==='camera'){mediaPublishFailed=true;await route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'temporary_media_failure'})})}else await route.continue()});
  await h.locator('#camera').click();await h.waitForFunction(()=>document.querySelector('#local').srcObject?.getVideoTracks().length===1);
  const resumed=()=>[...states.values()].find(s=>s.mode==='group'&&!s.ended).members[0].videoSource==='camera';for(let i=0;i<60&&!resumed();i++)await h.waitForTimeout(250);assert.ok(resumed());assert.ok(mediaPublishFailed);await h.unroute(sourceRoute);
  const targetRow=h.locator('#groupMembers > div').filter({hasText:'مشارك 2'});
  await targetRow.getByRole('button',{name:'كتم الميكروفون',exact:true}).click();
  await g.waitForFunction(()=>document.querySelector('#mic').disabled&&!document.querySelector('#local').srcObject?.getAudioTracks().length);
  await h.waitForFunction(()=>document.querySelector('#groupVideos [data-mic-allowed="false"] video')?.muted===true);
  await g.locator('#requestSpeak').click();await targetRow.getByText('يطلب الكلام',{exact:false}).waitFor();
  await targetRow.getByRole('button',{name:'الإذن بالكلام',exact:true}).click();
  await g.waitForFunction(()=>!document.querySelector('#mic').disabled&&document.querySelector('#handStatus').textContent==='');
  await targetRow.getByRole('button',{name:'منع مشاركة الشاشة',exact:true}).click();
  await g.waitForFunction(()=>document.querySelector('#screen').disabled&&!document.querySelector('#camera').disabled);
  await targetRow.getByRole('button',{name:'السماح بمشاركة الشاشة',exact:true}).click();
  await g.waitForFunction(()=>!document.querySelector('#screen').disabled);
  await targetRow.getByRole('button',{name:'تثبيت الصورة',exact:true}).click();
  await h.locator('#groupVideos > [data-pinned=true]').waitFor();
  await targetRow.getByRole('button',{name:'إلغاء التثبيت',exact:true}).click();
  await targetRow.getByRole('button',{name:'تعيين مساعد',exact:true}).click();
  await g.locator('#groupMembers > div').filter({hasText:'مشارك 3'}).getByRole('button',{name:'كتم الميكروفون',exact:true}).waitFor();
  await targetRow.getByRole('button',{name:'إلغاء تعيين المساعد',exact:true}).click();
  await g.locator('#groupMembers > div').filter({hasText:'مشارك 3'}).getByRole('button',{name:'كتم الميكروفون',exact:true}).waitFor({state:'detached'});

  await g.waitForFunction(()=>!document.querySelector('#mic').disabled);assert.equal(await g.evaluate(()=>document.querySelector('#local').srcObject?.getAudioTracks().length),0);
  await h.locator('#groupBulk').getByRole('button',{name:'إيقاف فيديو الجميع',exact:true}).click();
  for(const p of pages.slice(1))await p.waitForFunction(()=>document.querySelector('#camera').disabled&&!document.querySelector('#local').srcObject?.getVideoTracks().length);
  assert.equal(await h.locator('#camera').isEnabled(),true);
  await h.locator('#groupBulk').getByRole('button',{name:'السماح للجميع بالفيديو',exact:true}).click();
  await g.waitForFunction(()=>!document.querySelector('#camera').disabled);assert.equal(await g.evaluate(()=>document.querySelector('#local').srcObject?.getVideoTracks().length),0);
  await h.locator('#groupMembers > div').filter({hasText:'مشارك 2'}).getByRole('button',{name:'السماح بالكتابة'}).click();
  await g.waitForFunction(()=>!document.querySelector('#undo').disabled);await extra[0].waitForFunction(()=>document.querySelector('#undo').disabled);
  assert.equal(await h.locator('#boardArea').isVisible(),false);await h.locator('#boardToggle').click();await extra[0].locator('#boardArea').waitFor();await h.locator('#board').scrollIntoViewIfNeeded();const groupBox=await h.locator('#board').boundingBox();const gx=groupBox.x+groupBox.width*.2,gy=groupBox.y+Math.min(groupBox.height*.25,80);assert.equal(await h.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,[gx,gy]),'board','board pointer must be visible');await h.mouse.move(gx,gy);await h.mouse.down();await h.mouse.move(gx+Math.min(100,groupBox.width*.2),gy+35,{steps:12});await extra[0].waitForFunction(hasInk);const groupState=[...states.values()].find(s=>s.mode==='group'&&!s.ended);assert.equal(groupState.board.length,0,'group preview is visible before server commit');await h.mouse.up();await extra[0].waitForFunction(hasInk);
  await g.locator('#chatInput').fill('رسالة جماعية');await g.locator('#chatSend').click();for(const p of pages)await p.waitForFunction(()=>document.querySelector('#chatLog').textContent.includes('رسالة جماعية'));
  h.once('dialog',d=>d.accept());await h.locator('#groupMembers > div').filter({hasText:'مشارك 3'}).getByRole('button',{name:'إزالة'}).click();
  await extra[0].waitForFunction(()=>document.querySelector('#room').hidden);await h.waitForFunction(n=>document.querySelectorAll('#groupVideos video').length===n,groupSize-2);
  await extra[1].locator('#leave').click();await h.waitForFunction(n=>document.querySelectorAll('#groupVideos video').length===n,groupSize-3);
  h.once('dialog',d=>d.accept());await h.locator('#end').click();await g.waitForFunction(()=>document.querySelector('#room').hidden);
  await h.locator('#scheduleToggle').click();await h.locator('#scheduleTitle').fill('موعد اختبار');
  const future=await h.evaluate(()=>{const d=new Date(Date.now()+3600000);const pad=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes())});
  await h.locator('#scheduleTime').fill(future);await h.locator('#scheduleForm button').click();await h.waitForFunction(()=>document.querySelector('#meetingHistory').textContent.includes('موعد اختبار'));
  const scheduled=await h.locator('#link').inputValue();await g.goto(scheduled);await g.locator('#join').click();await g.waitForFunction(()=>document.querySelector('#status').textContent.includes('لم يحن موعد الاجتماع'));
  h.once('dialog',d=>d.accept());await h.locator('#meetingHistory > div').filter({hasText:'موعد اختبار'}).getByRole('button',{name:'إلغاء أو إنهاء'}).click();await h.waitForFunction(()=>[...document.querySelector('#meetingHistory').children].some(n=>n.textContent.includes('موعد اختبار')&&n.textContent.includes('منتهٍ')));
  await h.locator('#scheduleToggle').click();await h.locator('#scheduleTitle').fill('سلسلة أسبوعية');
  await h.locator('#scheduleTime').fill(future);await h.locator('#scheduleRepeat').selectOption('7');await h.locator('#repeatCount').fill('3');
  await h.locator('#scheduleSubmit').click();await h.waitForFunction(()=>document.querySelectorAll('#seriesResults a').length===3);
  const seriesLinks=await h.locator('#seriesResults a').evaluateAll(nodes=>nodes.map(a=>a.href));assert.equal(new Set(seriesLinks).size,3);
  await h.waitForFunction(()=>[...document.querySelector('#meetingHistory').children].filter(n=>n.textContent.includes('سلسلة أسبوعية')).length===3);
  await h.locator('#scheduleSubmit').click();await h.waitForFunction(()=>!document.querySelector('#scheduleSubmit').disabled);
  assert.deepEqual(await h.locator('#seriesResults a').evaluateAll(nodes=>nodes.map(a=>a.href)),seriesLinks);
  // Permanent room: fixed link, board kept between sessions, server lesson library.
  if(await h.locator('#schedulePanel').isHidden())await h.locator('#scheduleToggle').click();await h.locator('#schedulePermanent').check();assert.equal(await h.locator('#scheduleTime').isVisible(),false);assert.equal(await h.locator('#scheduleRepeat').isVisible(),false);
  await h.locator('#scheduleTitle').fill('غرفة القرآن الدائمة');await h.locator('#scheduleSubmit').click();
  await h.waitForFunction(()=>[...document.querySelector('#meetingHistory').children].some(n=>n.textContent.includes('غرفة القرآن الدائمة')&&n.textContent.includes('غرفة دائمة')));
  const permanentLink=await h.locator('#link').inputValue(),pkey=[...states.entries()].find(([,v])=>v.permanent)[0],pstate=()=>states.get(pkey);
  const until=async(page,f)=>{for(let i=0;i<80&&!f();i++)await page.waitForTimeout(100);assert.ok(f())};
  const enterPermanent=async()=>{await h.goto(base+entry);await h.goto(permanentLink);await h.locator('#join').click();await h.locator('#room').waitFor()};
  await enterPermanent();
  // Camera busy in another app/tab: one automatic simple retry, then a clear Arabic message instead of the browser's English error.
  await h.evaluate(()=>{window.__gumCalls=0;window.__statusLog=[];new MutationObserver(()=>window.__statusLog.push(document.querySelector('#status').textContent)).observe(document.querySelector('#status'),{childList:true,characterData:true,subtree:true});window.__realGum=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async c=>{if(c.video){window.__gumCalls++;if(window.__busy||window.__gumCalls===1)throw new DOMException('Could not start video source','NotReadableError')}return window.__realGum(c)}});
  await h.locator('#camera').click();await h.waitForFunction(()=>document.querySelector('#local').srcObject?.getVideoTracks().length===1);assert.equal(await h.evaluate(()=>window.__gumCalls),2,'busy camera retried once');
  await h.locator('#camera').click();await h.waitForFunction(()=>!document.querySelector('#local').srcObject?.getVideoTracks().length);
  await h.evaluate(()=>{window.__busy=true});await h.locator('#camera').click();await h.waitForFunction(()=>window.__statusLog.some(t=>t.includes('مستخدمة في برنامج أو تبويب آخر')));assert.equal(await h.evaluate(()=>window.__statusLog.some(t=>t.includes('Could not start'))),false);
  await h.evaluate(()=>{navigator.mediaDevices.getUserMedia=window.__realGum});
  await g.goto(permanentLink);await g.locator('#join').click();await g.waitForFunction(()=>document.querySelector('#status').textContent.includes('غرفة الانتظار'));
  await openMeetingOptions(h);await h.locator('#groupWaiting button').filter({hasText:'قبول'}).first().click();await h.waitForFunction(()=>document.querySelector('#groupMembers').children.length===2);await h.locator('#meetingDrawerClose').click();
  await h.locator('#screen').click();await h.locator('#shareBoard').click();await h.locator('#boardArea').waitFor();await h.locator('#board').scrollIntoViewIfNeeded();
  {const r=await h.locator('#board').boundingBox();await h.mouse.move(r.x+60,r.y+60);await h.mouse.down();await h.mouse.move(r.x+160,r.y+120,{steps:8});await h.mouse.up()}
  await until(h,()=>pstate().board.length===1);
  {const fit=await h.evaluate(()=>{const c=document.querySelector('#board').getBoundingClientRect(),stage=document.querySelector('#room .layout').getBoundingClientRect();return {w:c.width/stage.width,h:c.height/stage.height}});assert.ok(fit.w>0.9||fit.h>0.7,'board fills the meeting stage: '+JSON.stringify(fit))}
  if(process.env.MEET_SHOT_DIR)await h.screenshot({path:process.env.MEET_SHOT_DIR+'/board-open.png'});
  await h.locator('#boardVideosToggle').click();assert.equal(await h.locator('#room aside').isVisible(),false);await h.locator('#boardVideosToggle').click();assert.equal(await h.locator('#room aside').isVisible(),true);
  assert.equal(await g.locator('#clear').textContent(),'مسح رسوماتي');assert.equal(await g.locator('#clear').isDisabled(),true,'read-only participant cannot clear');
  // Group screen share reaches the other participant.
  await h.evaluate(()=>{navigator.mediaDevices.getDisplayMedia=async()=>{const c=document.createElement('canvas');c.width=320;c.height=180;const x=c.getContext('2d');x.fillStyle='#36a';x.fillRect(0,0,320,180);const st=c.captureStream(5);setInterval(()=>{x.fillStyle=x.fillStyle==='#3366aa'?'#33aa66':'#3366aa';x.fillRect(0,0,320,180)},200);return st}});
  await h.locator('#screen').click();await h.locator('#shareDisplay').click();await g.waitForFunction(()=>[...document.querySelectorAll('#groupVideos video')].some(v=>v.videoWidth===320),{},{timeout:30000});
  if(process.env.MEET_SHOT_DIR)await g.screenshot({path:process.env.MEET_SHOT_DIR+'/screen-received.png'});
  await h.locator('#screen').click();await h.locator('#shareStop').click();await h.locator('#screen').click();await h.locator('#shareBoard').click();await h.locator('#boardArea').waitFor();
  await openBoardExtras(h);assert.equal(await h.locator('#lessonSave').isVisible(),true);assert.equal(await g.locator('#lessonSave').isHidden(),true);
  h.once('dialog',d=>d.accept('درس الإدغام'));await openBoardExtras(h);await h.locator('#lessonSave').click();await h.waitForFunction(()=>document.querySelector('#status').textContent.includes('درس الإدغام'));
  await openMeetingOptions(h);h.once('dialog',d=>{assert.match(d.message(),/الغرفة الدائمة/);d.accept()});await h.locator('#end').click();await g.waitForFunction(()=>document.querySelector('#room').hidden);
  assert.equal(pstate().ended,false);assert.equal(pstate().members.length,1);assert.equal(pstate().chat.length,0);assert.equal(pstate().board.length,1,'board kept after session');
  await enterPermanent();await h.locator('#screen').click();await h.locator('#shareBoard').click();await h.locator('#boardArea').waitFor();
  await g.goto(base+entry);await g.goto(permanentLink);await g.locator('#join').click();await g.waitForFunction(()=>document.querySelector('#status').textContent.includes('غرفة الانتظار'));
  h.once('dialog',d=>d.accept());await h.locator('#clear').click();await until(h,()=>pstate().board.length===0);
  await openBoardExtras(h);await h.locator('#lessonOpen').click();await h.locator('#lessonPanel .lesson-row').filter({hasText:'درس الإدغام'}).waitFor();
  h.once('dialog',d=>d.accept());await h.locator('#lessonPanel .lesson-row .lesson-open').first().click();await until(h,()=>pstate().board.length===1);await h.waitForFunction(()=>document.querySelector('#status').textContent.includes('درس الإدغام'));
  await openBoardExtras(h);await h.locator('#lessonOpen').click();await h.locator('#lessonPanel .lesson-row').first().waitFor();h.once('dialog',d=>d.accept());await h.locator('#lessonPanel .lesson-delete').first().click();await h.waitForFunction(()=>document.querySelector('#lessonPanel').textContent.includes('لا دروس محفوظة بعد'));
  // Guest entry: no account, name only, waiting room, limited to the invited room.
  {const anon=await browser.newContext({permissions:['camera','microphone'],extraHTTPHeaders:{'CF-Connecting-IP':'192.0.2.200'}});const q=await anon.newPage();
   await q.goto(permanentLink);await q.locator('#guestEntry').waitFor();assert.equal(await q.locator('#join').isVisible(),false);
   await q.locator('#guestName').fill('ا');await q.locator('#guestJoin').click();await q.waitForFunction(()=>document.querySelector('#status').textContent.includes('حرفان'));
   await q.locator('#guestName').fill('سارة');await q.locator('#guestJoin').click();await q.waitForFunction(()=>document.querySelector('#status').textContent.includes('غرفة الانتظار'));await q.locator('#waitingScreen').waitFor();
   await openMeetingOptions(h);await h.locator('#groupWaiting > div').filter({hasText:'سارة (ضيف)'}).getByRole('button',{name:'قبول'}).click();await q.locator('#room').waitFor();
   await h.waitForFunction(()=>document.querySelector('#groupMembers').textContent.includes('سارة (ضيف)'));
   await q.waitForFunction(()=>!document.querySelector('#waitingScreen')||getComputedStyle(document.querySelector('#waitingScreen')).display==='none');await q.locator('#meetingGuide').waitFor();assert.ok(await q.locator('#dockHand').isVisible());await q.locator('#meetingGuideClose').click();assert.equal(await q.locator('#meetingGuide').isVisible(),false);
   await q.locator('#dockHand').click();await q.waitForFunction(()=>document.querySelector('#dockHand').getAttribute('aria-pressed')==='true');
   console.log('Student view: waiting screen, first-visit guide and dock raise-hand verified.');
   const probe=await q.evaluate(async other=>{const post=(p,b)=>fetch('/meet/api/rooms/'+p,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(r=>r.status);return {create:await post('create',{}),list:await post('meeting-list',{}),lessons:await post('lesson-list',{}),otherRoom:await post('join',{room:other})}},'x'.repeat(43));
   assert.deepEqual(probe,{create:403,list:403,lessons:403,otherRoom:403});
   const cookie=(await anon.cookies()).find(c=>c.name==='wamdah_meet_guest');assert.ok(cookie?.httpOnly);assert.equal(cookie.path,'/meet');
   await h.locator('#meetingDrawerClose').click();await anon.close()}
  await h.locator('#leave').click();await h.waitForFunction(()=>!document.body.classList.contains('meeting-active'));
  if(await h.locator('#historyPanel').isHidden())await h.locator('#historyToggle').click();
  h.once('dialog',d=>d.accept());await h.locator('#meetingHistory > div').filter({hasText:'غرفة القرآن الدائمة'}).getByRole('button',{name:'إغلاق الغرفة نهائيًا'}).click();
  await h.waitForFunction(()=>[...document.querySelector('#meetingHistory').children].some(n=>n.textContent.includes('غرفة القرآن الدائمة')&&n.textContent.includes('غرفة دائمة مغلقة')));assert.equal(pstate().ended,true);assert.equal(pstate().permanent,false);
  console.log('Permanent room: fixed link, board kept after session end, participant re-entry, server lesson save/open/delete and permanent close verified.');
  const admin=await contexts[0].newPage();await admin.goto(base+'/meet/admin');await admin.locator('#dashboard').waitFor();assert.equal(await h.locator('#ownerAdminLink').isVisible(),true);assert.equal(await g.locator('#ownerAdminLink').isVisible(),false);await admin.locator('#users tr').first().waitFor();
  await g.goto(base+'/meet/account');await g.locator('#profile').waitFor();await g.locator('#profileName').fill('طالب العربية');await g.locator('#profileForm button').click();await g.waitForFunction(()=>document.querySelector('#profileStatus').textContent.includes('تم حفظ الاسم'));
  await admin.locator('#email').fill('browser-1@example.test');await admin.locator('#lookup').click();await admin.waitForFunction(()=>document.querySelector('#accountInfo').textContent.includes('طالب العربية'));
  await admin.locator('#role').selectOption('participant');await admin.locator('#saveRole').click();await admin.waitForFunction(()=>document.querySelector('#status').textContent.includes('تم حفظ الصلاحية'));
  await g.goto(base+entry);await g.waitForFunction(()=>document.querySelector('#status').textContent.includes('افتح رابط'));assert.equal(await g.locator('#create').isVisible(),false);
  admin.once('dialog',d=>d.accept());await admin.locator('#toggle').click();await admin.waitForFunction(()=>document.querySelector('#accountInfo').textContent.includes('معلّق'));await g.reload();await g.waitForFunction(()=>document.querySelector('#status').textContent.includes('سجّل الدخول'));
  console.log('Admin dashboard, profile update, role restriction and revoked user session verified.');
  const en=await contexts[0].newPage();await en.goto(base+'/meet');await en.locator('[data-meet-lang=en]').click();await en.waitForFunction(()=>document.documentElement.lang==='en'&&document.querySelector('#create').textContent.includes('Start meeting'));
  await en.locator('#create').click();await openMeetingOptions(en);await en.locator('#link').waitFor();const translatedInvite=await en.locator('#link').inputValue();
  const fr=extra[1];await fr.goto(base+'/meet');await fr.locator('[data-meet-lang=fr]').click();await fr.waitForFunction(()=>document.documentElement.lang==='fr');
  await fr.goto(translatedInvite);await fr.locator('#join').click();await fr.waitForFunction(()=>document.querySelector('#status').textContent.includes('salle d’attente'));
  await en.locator('#groupWaiting button').first().click();await fr.locator('#room').waitFor();await openMeetingOptions(fr);await fr.locator('#chatInput').fill('السلام عليكم');await fr.locator('#chatSend').click();await en.waitForFunction(()=>document.querySelector('#chatLog').textContent.includes('السلام عليكم'));
  en.once('dialog',d=>d.accept());await en.locator('#end').click();await fr.waitForFunction(()=>document.querySelector('#room').hidden);
  await fr.goto(base+'/meet/account');assert.equal(await fr.locator('html').getAttribute('lang'),'fr');assert.ok((await fr.locator('body').textContent()).includes('Mon profil'));
  console.log('English host and French participant use the same room; Arabic chat remains intact and language persists.');
  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,permissions:['camera','microphone']});const device=await mobile.newPage();await device.goto(base+'/meet/devices');await device.locator('#testCamera').click();await device.waitForFunction(()=>document.querySelector('#preview').videoWidth>0);await device.waitForFunction(()=>document.querySelector('#cameraStatus').textContent.includes('والصورة ظاهرة'));assert.ok(await device.locator('#cameraDevice option').count()>1);await device.locator('#cameraDevice').selectOption({index:1});await device.waitForFunction(()=>document.querySelector('#cameraStatus').textContent.includes('والصورة ظاهرة'));assert.ok(await device.evaluate(()=>localStorage.getItem('wamdah-meet-camera-device-v1')));await device.locator('#deviceAudioProfile').selectOption('recitation');await device.locator('#testMic').click();await device.waitForFunction(()=>document.querySelector('#deviceStatus').textContent.includes('الميكروفون يعمل'));await device.locator('#sampleRecord').click();await device.waitForTimeout(750);await device.locator('#sampleStop').click();await device.locator('#samplePlayback').waitFor();assert.ok((await device.locator('#samplePlayback').getAttribute('src')).startsWith('blob:'));await device.locator('#stopDevices').click();await device.waitForFunction(()=>!document.querySelector('#preview').srcObject);await device.evaluate(()=>{const stream=document.createElement('canvas');stream.width=320;stream.height=240;stream.getContext('2d').fillRect(0,0,320,240);const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async c=>{if(!c.video)return original(c);const s=stream.captureStream(10);window.__blackTestTimer=setInterval(()=>stream.getContext('2d').fillRect(0,0,320,240),100);return s}});await device.locator('#testCamera').click();await device.waitForFunction(()=>document.querySelector('#cameraStatus').textContent.includes('الصورة سوداء'),{},{timeout:12000});await device.locator('#stopDevices').click();await device.evaluate(()=>clearInterval(window.__blackTestTimer));await device.locator('#testConnection').click();await device.waitForFunction(()=>document.querySelector('#results').textContent.includes('الخادم متاح'));await device.locator('#testMediaRoute').click();await device.waitForFunction(()=>document.querySelector('#mediaRouteResults').textContent.includes('نجح تبادل البيانات المحلي عبر WebRTC.'),{},{timeout:12000});await device.waitForFunction(()=>!document.querySelector('#testMediaRoute').disabled,{},{timeout:15000});assert.equal(await device.locator('#mediaRouteResults li').count(),2);await device.goto(base+'/meet');assert.equal(await device.locator('#audioProfile').inputValue(),'recitation');assert.ok(await device.locator('#installMeet').isVisible());assert.ok(await device.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  // The host opens a new meeting on a phone-sized viewport. No drawer or extra tap is needed to enter the large video workspace.
  await device.goto(base+'/meet/account');await device.locator('[name=email]').fill('browser-0@example.test');await device.locator('[name=password]').fill('test-password-12345');await device.locator('[value=login]').click();await device.waitForURL(url=>url.pathname==='/meet');await device.waitForFunction(()=>document.body.dataset.accountChecked==='true');assert.equal(await device.locator('#create').isVisible(),true,'Mobile owner must authenticate via the actual login form');await device.locator('#create').click();await device.locator('#room').waitFor();
  await device.waitForFunction(()=>document.body.classList.contains('meeting-active'));
  assert.equal(await device.locator('#meetingDrawer').isVisible(),false);
  assert.equal(await device.locator('#cameraQuality').isVisible(),false);
  assert.equal(await device.locator('#recordPanel').isVisible(),false);
  const viewportCheck=await device.evaluate(()=>{const room=document.querySelector('#room').getBoundingClientRect(),dock=document.querySelector('#mediaControls').getBoundingClientRect(),video=document.querySelector('#videoArea').getBoundingClientRect();return {full:room.top<=1&&room.left<=1&&Math.abs(room.width-innerWidth)<=2&&Math.abs(room.height-innerHeight)<=2,videoLarge:video.height>innerHeight*.6&&video.width>innerWidth*.85,dockVisible:dock.top>=0&&dock.bottom<=innerHeight+2,buttons:[...document.querySelectorAll('#mediaControls button')].filter(b=>!b.hidden).every(b=>{const r=b.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.height>=44}),noScroll:getComputedStyle(document.body).overflow==='hidden'}});
  assert.deepEqual(viewportCheck,{full:true,videoLarge:true,dockVisible:true,buttons:true,noScroll:true});
  await device.locator('#meetingMore').click();await device.locator('#meetingDrawer').waitFor();assert.ok(await device.locator('#audioProfile').isVisible());assert.ok(await device.locator('#link').isVisible());
  await device.locator('#meetingDrawerClose').click();assert.equal(await device.locator('#meetingDrawer').isVisible(),false);
  await device.locator('#leave').click();await device.waitForFunction(()=>!document.body.classList.contains('meeting-active'));assert.ok(await device.locator('#create').isVisible());await mobile.close();
  console.log('Mobile viewport and preflight camera/microphone controls verified with synthetic devices.');


  console.log('Scheduled meeting link, owner history, early-entry gate, three weekly occurrences and retry idempotence verified.');
  console.log(groupSize+' independent browser contexts: '+(groupSize*(groupSize-1))+' incoming media paths, admission, distinct write permission, group chat, removal and leave verified on one network.');
 }
 console.log('Two independent browser contexts: invitation, waiting, approval, synthetic audio/video, board persistence, PDF page rendering and export, chat, permissions and end verified. Same CI network; no WAN/TURN verification.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve))}
