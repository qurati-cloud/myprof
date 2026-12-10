import {recordingView,recordingAction} from './recording-state.mjs';
import {roomFiles} from './files.mjs';
import {applyGroup,PERMANENT_TTL} from './group.mjs';
// Product-independent, server-authoritative two-person room state.
const DAY=86400000;
const MAX_POINTS=256, MAX_STROKES=800, MAX_TOTAL_POINTS=24000, MAX_PAGES=8;
export const PRODUCTS=['myprof','wamdah'];
export function roomKey(product,room){if(!PRODUCTS.includes(product)||!/^[a-zA-Z0-9_-]{43}$/.test(room))throw Error('invalid_room');return product+':'+room}
function fail(status,error){return {status,body:{error}}}
function ok(body={},changed=false){return {status:200,body,changed}}
function imageValid(image){return typeof image==='string'&&image.length<=96000&&image.startsWith('data:image/jpeg;base64,/9j/')&&/^[A-Za-z0-9+/]+={0,2}$/.test(image.slice(23))}
function validAlignments(s){return s.alignments===undefined||(Array.isArray(s.alignments)&&s.alignments.length===s.text.split(/\r?\n/).length&&s.alignments.every(a=>['left','center','right','justify','start'].includes(a)))}
function validStyle(s){return (s.font===undefined||['arial','serif','traditional','tahoma','naskh'].includes(s.font))&&['bold','italic','underline'].every(k=>s[k]===undefined||typeof s[k]==='boolean')}
function textValid(s){return s&&s.type==='text'&&typeof s.id==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(s.id)&&typeof s.text==='string'&&s.text.trim().length>0&&s.text.length<=1000&&validAlignments(s)&&validStyle(s)&&(s.boxWidth===undefined||(Number.isInteger(s.boxWidth)&&s.boxWidth>=1&&s.boxWidth<=1200))&&['rtl','ltr'].includes(s.direction)&&Number.isFinite(s.size)&&s.size>=14&&s.size<=100&&Number.isFinite(s.x)&&s.x>=0&&s.x<=1200&&Number.isFinite(s.y)&&s.y>=0&&s.y<=640&&/^#[0-9a-f]{6}$/i.test(s.color)}
function textStyle(s){return Object.fromEntries(['font','bold','italic','underline'].filter(k=>s[k]!==undefined).map(k=>[k,s[k]]))}
function strokeValid(s){return s&&typeof s.id==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(s.id)&&/^#[0-9a-f]{6}$/i.test(s.color)&&Number.isFinite(s.width)&&s.width>=1&&s.width<=30&&Array.isArray(s.points)&&s.points.length>=1&&s.points.length<=MAX_POINTS&&s.points.every(p=>Array.isArray(p)&&p.length===2&&p.every((n,i)=>Number.isFinite(n)&&n>=0&&n<=(i?640:1200)))}
// Restore only a validated export. Strip all foreign ownership and arbitrary keys.
function restorePages(archive,actor){
 if(!archive||archive.version!==1||!PRODUCTS.includes(archive.product)||!Array.isArray(archive.pages)||archive.pages.length<1||archive.pages.length>MAX_PAGES)return null;
 let count=0,points=0;const pages=[];
 for(const p of archive.pages){
  if(!p||!Array.isArray(p.board)||(p.background!==null&&!imageValid(p.background)))return null;
  const board=[],ids=new Set();
  for(const a of p.board){
   if(++count>MAX_STROKES||(a?.type==='text'?!textValid(a):!strokeValid(a))||ids.has(a.id))return null;
   ids.add(a.id);points+=a.points?.length||0;if(points>MAX_TOTAL_POINTS)return null;
   board.push(a.type==='text'?{type:'text',id:a.id,text:a.text,direction:a.direction,size:a.size,x:a.x,y:a.y,...(a.boxWidth!==undefined?{boxWidth:a.boxWidth}:{}),...(a.alignments!==undefined?{alignments:[...a.alignments]}:{}),...textStyle(a),color:a.color,owner:actor.id}:{id:a.id,color:a.color,width:a.width,points:a.points.map(p=>p.map(Math.round)),owner:actor.id});
  }
  pages.push({background:p.background,board});
 }
 return pages;
}
// Permanent rooms stay available while their host keeps using them; refreshed at most once a day.
export function applyRoom(previous,actor,action,data={},now=Date.now()){
 if(data?.permanent!==undefined&&action==='create'&&(data.permanent!==true||actor?.product!=='wamdah'||data.mode!=='group'))return fail(400,'invalid_request');
 const out=applyRoomCore(previous,actor,action,data,now);
 const st=out.state;
 if(out.status===200&&st?.permanent&&st.host===actor.id&&st.expires-now<PERMANENT_TTL-DAY)return {...out,changed:true,state:{...st,expires:now+PERMANENT_TTL}};
 return out;
}
function applyRoomCore(previous,actor,action,data={},now=Date.now()){
 if(!actor||typeof actor.id!=='string'||!PRODUCTS.includes(actor.product))return fail(401,'unauthenticated');
 if(!data||typeof data!=='object'||Array.isArray(data))return fail(400,'invalid_request');
 if((action==='create'&&actor.product==='wamdah'&&data.mode==='group')||previous?.mode==='group')return applyGroup(previous,actor,action,data,now,applyRoomCore);
 if(action==='create'){
  if(previous)return fail(409,'room_exists');
  if(!actor.canHost)return fail(403,'host_required');
  const startAt=data.startAt??now;if(!Number.isSafeInteger(startAt)||startAt<now-60000||startAt>now+30*DAY)return fail(400,'invalid_schedule');
  const state={startAt,product:actor.product,host:actor.id,hostName:actor.name||'',created:now,expires:Math.max(now,startAt)+DAY,ended:false,locked:false,guest:null,waiting:null,denied:[],write:false,board:[],background:null,boardVisible:false,page:0,pages:[],revision:0,seq:0,generation:0,hostClient:null,guestClient:null,lastRestart:0,signals:[],chat:[],chatSeq:0};
  return {...ok({created:true},true),state};
 }
 if(!previous||previous.product!==actor.product||previous.expires<=now)return fail(404,'room_unavailable');
 const s=structuredClone(previous),host=s.host===actor.id,guest=s.guest===actor.id;
 s.page??=0;s.pages??=[];s.redo??=[];s.chat??=[];s.chatSeq??=0;
 const result=(body={},changed=true)=>({...ok(body,changed),state:s});
 if(!s.ended&&s.startAt>now+900000&&!(host&&action==='end'))return fail(425,'meeting_not_open');
 if(s.ended)return (host||guest)?result({status:'ended'},false):fail(404,'room_unavailable');
 if(action==='join'){
  if(host||guest)return result({status:'admitted'},false);
  if(s.locked||s.guest||s.denied.includes(actor.id)||(s.waiting&&s.waiting!==actor.id))return fail(403,'room_unavailable');
  if(s.waiting===actor.id)return result({status:'waiting'},false);
  s.waiting=actor.id;s.waitingName=actor.name||'';return result({status:'waiting'});
 }
 if(action==='poll'){
  if(!host&&!guest){if(s.waiting===actor.id)return result({status:'waiting'},false);return fail(403,'not_admitted')}
  const cursor=Number.isSafeInteger(data.cursor)&&data.cursor>=0?data.cursor:0;
  const revision=Number.isSafeInteger(data.revision)?data.revision:-1;
  return result({status:'admitted',recording:recordingView(s,actor,now),host,peerName:host?(s.guestName||''):(s.hostName||''),waitingName:host?(s.waitingName||''):undefined,peer:host?Boolean(s.guest):true,waiting:host&&Boolean(s.waiting),write:host||s.write,guestWrite:host?s.write:undefined,locked:s.locked,generation:s.generation,connectedClients:!!s.hostClient&&!!s.guestClient,activeClient:(host?s.hostClient:s.guestClient)===data.client,boardVisible:s.boardVisible===true,page:s.page,pageCount:s.pages.length+1,revision:s.revision,board:revision===s.revision?undefined:s.board,background:revision===s.revision?undefined:(s.background||null),chat:s.chat.filter(x=>x.seq>(Number.isSafeInteger(data.chatCursor)?data.chatCursor:0)),signals:s.signals.filter(x=>x.to===actor.id&&x.seq>cursor&&now-x.at<120000).map(({seq,kind,payload})=>({seq,kind,payload}))},false);
 }
 if(!host&&!guest)return fail(403,'not_admitted');
 if(['admit','reject','permission','lock','end','reset','page','archive','restore'].includes(action)&&!host)return fail(403,'host_required');
 if(action==='recording')return recordingAction(s,actor,data,now);
 if(action==='file')return roomFiles(s,actor,data,now);
 switch(action){
  case 'connect':{
   if(typeof data.client!=='string'||!/^[a-zA-Z0-9_-]{16,64}$/.test(data.client))return fail(400,'invalid_client');
   const slot=host?'hostClient':'guestClient';
   if(s[slot]===data.client)return result({generation:s.generation},false);
   s[slot]=data.client;s.generation++;s.signals=[];return result({generation:s.generation});
  }
  case 'admit': if(recordingView(s,actor,now))return fail(409,'recording_pending');if(!s.waiting||s.guest)return fail(409,'no_waiting');s.guest=s.waiting;s.guestName=s.waitingName||'';s.waiting=null;s.waitingName='';s.write=false;return result();
  case 'reject': if(!s.waiting)return fail(409,'no_waiting');if(s.denied.length>=32)return fail(409,'limit');s.denied.push(s.waiting);s.waiting=null;s.waitingName='';return result();
  case 'permission': if(typeof data.enabled!=='boolean')return fail(400,'invalid_request');s.write=data.enabled;return result();
  case 'lock': if(typeof data.enabled!=='boolean')return fail(400,'invalid_request');s.locked=data.enabled;return result();
  case 'end':s.ended=true;s.waiting=null;s.signals=[];return result({status:'ended'});
  case 'reset':s.signals=[];s.generation++;return result({generation:s.generation});
  case 'restart':{
   if(data.client!==(host?s.hostClient:s.guestClient)||data.generation!==s.generation)return fail(409,'stale_connection');
   if(now-(s.lastRestart||s.created)<15000)return fail(429,'restart_limit');
   s.lastRestart=now;s.signals=[];s.generation++;return result({generation:s.generation});
  }
  case 'signal': {
   const to=host?s.guest:s.host;if(!to||!s.hostClient||!s.guestClient)return fail(409,'no_peer');
   if(data.generation!==s.generation||data.client!==(host?s.hostClient:s.guestClient))return fail(409,'stale_connection');
   if(!['offer','answer','ice'].includes(data.kind)||!data.payload||typeof data.payload!=='object')return fail(400,'invalid_signal');
   if((data.kind==='offer'&&!host)||(data.kind==='answer'&&host))return fail(403,'invalid_signal_role');
   const p=data.payload;
   if(data.kind==='offer'||data.kind==='answer'){if(p.type!==data.kind||typeof p.sdp!=='string'||p.sdp.length>20000)return fail(400,'invalid_signal')}
   if(data.kind==='ice'&&(typeof p.candidate!=='string'||p.candidate.length>2048))return fail(400,'invalid_signal');
   if(JSON.stringify(p).length>24000)return fail(400,'invalid_signal');
   s.signals=s.signals.filter(x=>now-x.at<120000);
   if(s.signals.length>=128)return fail(429,'signal_limit');
   s.signals.push({seq:++s.seq,to,kind:data.kind,payload:p,at:now});return result({seq:s.seq});
  }
  case 'chat':{
   const message=typeof data.text==='string'?data.text.trim():'';
   if(!message||message.length>1000||typeof data.id!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(data.id))return fail(400,'invalid_message');
   if(s.chat.some(x=>x.id===data.id&&x.from===(host?'host':'guest')))return result({},false);
   if(s.chat.filter(x=>x.from===(host?'host':'guest')&&now-x.at<10000).length>=5)return fail(429,'chat_rate');
   s.chat.push({seq:++s.chatSeq,id:data.id,from:host?'host':'guest',text:message,at:now});
   if(s.chat.length>80)s.chat.shift();return result({seq:s.chatSeq});
  }
  case 'page':{
   if(!['new','select','import'].includes(data.op))return fail(400,'invalid_operation');
   const all=s.pages.slice();all.splice(s.page,0,{board:s.board,background:s.background});
   if(data.op==='new'||data.op==='import'){if(all.length>=MAX_PAGES)return fail(409,'page_limit');if(data.op==='import'&&!imageValid(data.image))return fail(400,'invalid_image');all.push({board:[],background:data.op==='import'?data.image:null});}
   const next=data.op==='new'||data.op==='import'?all.length-1:data.page;
   if(!Number.isInteger(next)||next<0||next>=all.length)return fail(400,'invalid_page');
   if(next===s.page)return result({page:s.page,revision:s.revision},false);
   const selected=all.splice(next,1)[0];s.page=next;s.pages=all;s.redo=[];s.board=selected.board;s.background=selected.background;
   return result({page:s.page,revision:++s.revision});
  }
  case 'restore':{
   if(actor.product!=='wamdah')return fail(400,'invalid_operation');
   if(data.revision!==s.revision)return fail(409,'stale_board');
   const all=restorePages(data.archive,actor);if(!all)return fail(400,'invalid_archive');
   const first=all.shift();s.page=0;s.pages=all;s.board=first.board;s.background=first.background;s.redo=[];
   return result({page:0,pageCount:all.length+1,revision:++s.revision});
  }
  case 'archive':{
   const pages=s.pages.slice();pages.splice(s.page,0,{board:s.board,background:s.background});
   return result({version:1,product:s.product,pages:pages.map(p=>({background:p.background,board:p.board.map(({owner,...stroke})=>stroke)}))},false);
  }
  case 'board':{
   if(!host&&!s.write)return fail(403,'read_only');
   if(data.op==='visibility'){if(!host)return fail(403,'host_required');if(typeof data.visible!=='boolean')return fail(400,'invalid_request');if(s.boardVisible===data.visible)return result({boardVisible:data.visible},false);s.boardVisible=data.visible;return result({boardVisible:data.visible})}
   if((data.page??0)!==s.page)return fail(409,'stale_page');
   if(data.op==='background'){
    if(!host)return fail(403,'host_required');
    const image=data.image;
    if(image!==null&&!imageValid(image))return fail(400,'invalid_image');
    s.background=image;
   }else if(data.op==='add'){
    if(data.stroke?.type==='text'?!textValid(data.stroke):!strokeValid(data.stroke))return fail(400,'invalid_stroke');
    if(s.board.some(x=>x.id===data.stroke.id))return result({revision:s.revision},false);
    if(s.board.length+s.pages.reduce((n,p)=>n+p.board.length,0)>=MAX_STROKES||[s.board,...s.pages.map(p=>p.board)].flat().reduce((n,x)=>n+(x.points?.length||0),0)+ (data.stroke.points?.length||0)>MAX_TOTAL_POINTS)return fail(409,'board_full');
    s.redo=s.redo.filter(x=>x.actor!==actor.id);const a=data.stroke;s.board.push(a.type==='text'?{type:'text',id:a.id,text:a.text,direction:a.direction,size:a.size,x:a.x,y:a.y,...(a.boxWidth!==undefined?{boxWidth:a.boxWidth}:{}),...(a.alignments!==undefined?{alignments:a.alignments}:{}),...textStyle(a),color:a.color,owner:actor.id}:{id:a.id,color:a.color,width:a.width,points:a.points.map(p=>p.map(Math.round)),owner:actor.id});
   }else if(data.op==='editText'){
    const a=data.stroke;if(!textValid(a))return fail(400,'invalid_stroke');
    const i=s.board.findIndex(x=>x.id===a.id&&x.type==='text');if(i<0)return fail(404,'invalid_stroke');
    const existing=s.board[i];if(!host&&existing.owner!==actor.id)return fail(403,'read_only');
    s.redo=s.redo.filter(x=>x.actor!==actor.id);s.board[i]={...existing,text:a.text,direction:a.direction,size:a.size,x:a.x,y:a.y,color:a.color,...(a.boxWidth!==undefined?{boxWidth:a.boxWidth}:{}),alignments:a.alignments,...textStyle(a)};
   }else if(data.op==='move'){
    if(typeof data.id!=='string'||!Number.isInteger(data.dx)||!Number.isInteger(data.dy)||Math.abs(data.dx)>1200||Math.abs(data.dy)>640)return fail(400,'invalid_move');
    const item=s.board.find(x=>x.id===data.id);if(!item)return fail(404,'invalid_stroke');
    if(!host&&item.owner!==actor.id)return fail(403,'read_only');
    if(data.dx===0&&data.dy===0)return result({revision:s.revision},false);
    const shifted=item.type==='text'?{...item,x:item.x+data.dx,y:item.y+data.dy}:{...item,points:item.points.map(([x,y])=>[x+data.dx,y+data.dy])};
    if(item.type==='text'?!textValid(shifted):!strokeValid(shifted))return fail(400,'invalid_move');
    s.redo=s.redo.filter(x=>x.actor!==actor.id);s.board[s.board.indexOf(item)]=shifted;
   }else if(data.op==='moveMany'){
    const ids=data.ids;if(!Array.isArray(ids)||ids.length<1||ids.length>60||new Set(ids).size!==ids.length||!ids.every(x=>typeof x==='string')||!Number.isInteger(data.dx)||!Number.isInteger(data.dy)||Math.abs(data.dx)>1200||Math.abs(data.dy)>640)return fail(400,'invalid_move');
    const items=ids.map(id=>s.board.find(x=>x.id===id));if(items.some(x=>!x))return fail(404,'invalid_stroke');
    if(!host&&items.some(x=>x.owner!==actor.id))return fail(403,'read_only');
    if(data.dx===0&&data.dy===0)return result({revision:s.revision},false);
    const moved=new Map();for(const item of items){const shifted=item.type==='text'?{...item,x:item.x+data.dx,y:item.y+data.dy}:{...item,points:item.points.map(([x,y])=>[x+data.dx,y+data.dy])};if(item.type==='text'?!textValid(shifted):!strokeValid(shifted))return fail(400,'invalid_move');moved.set(item.id,shifted)}
    s.redo=s.redo.filter(x=>x.actor!==actor.id);s.board=s.board.map(x=>moved.get(x.id)||x);
   }else if(data.op==='order'){
    const ids=data.ids;if(!Array.isArray(ids)||ids.length<1||ids.length>60||new Set(ids).size!==ids.length||!ids.every(x=>typeof x==='string')||!['front','back'].includes(data.to))return fail(400,'invalid_operation');
    const chosen=new Set(ids),items=s.board.filter(x=>chosen.has(x.id));if(items.length!==ids.length)return fail(404,'invalid_stroke');
    if(!host&&items.some(x=>x.owner!==actor.id))return fail(403,'read_only');
    const rest=s.board.filter(x=>!chosen.has(x.id)),next=data.to==='front'?[...rest,...items]:[...items,...rest];
    if(next.every((x,i)=>x===s.board[i]))return result({revision:s.revision},false);
    s.redo=s.redo.filter(x=>x.actor!==actor.id);s.board=next;
   }else if(data.op==='undo'){
    const index=s.board.findLastIndex(x=>host||x.owner===actor.id);
    if(index<0)return result({revision:s.revision},false);const [item]=s.board.splice(index,1);s.redo.push({actor:actor.id,item,index});s.redo=s.redo.slice(-12);
   }else if(data.op==='erase'){
    const index=s.board.findIndex(x=>x.id===data.id);if(index<0)return result({revision:s.revision},false);if(!host&&s.board[index].owner!==actor.id)return fail(403,'read_only');const [item]=s.board.splice(index,1);s.redo.push({actor:actor.id,item,index});s.redo=s.redo.slice(-12);
   }else if(data.op==='redo'){
    const index=s.redo.findLastIndex(x=>x.actor===actor.id);if(index<0)return result({revision:s.revision},false);const entry=s.redo[index],item=entry.item;if(s.board.some(x=>x.id===item.id))return fail(409,'invalid_stroke');if(s.board.length+s.pages.reduce((n,p)=>n+p.board.length,0)>=MAX_STROKES||[s.board,...s.pages.map(p=>p.board)].flat().reduce((n,x)=>n+(x.points?.length||0),0)+(item.points?.length||0)>MAX_TOTAL_POINTS)return fail(409,'board_full');s.redo.splice(index,1);s.board.splice(Math.min(entry.index,s.board.length),0,item);
   }else if(data.op==='clear'){if(!host)return fail(403,'host_required');s.board=[];s.redo=[]}
   else if(data.op==='clearMine'){if(!s.board.some(x=>x.owner===actor.id))return result({revision:s.revision},false);s.board=s.board.filter(x=>x.owner!==actor.id);s.redo=s.redo.filter(x=>x.actor!==actor.id)}
   else return fail(400,'invalid_operation');
   return result({revision:++s.revision});
  }
  default:return fail(404,'not_found');
 }
}
