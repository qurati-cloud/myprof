import {recordingView,recordingAction} from './recording-state.mjs';
import {roomFiles} from './files.mjs';
// Small mesh meetings: at most eight participants, including the host. No SFU.
const MAX=8;
export const PERMANENT_TTL=90*86400000;
const fail=(status,error)=>({status,body:{error}});
const validClient=c=>typeof c==='string'&&/^[A-Za-z0-9_-]{16,64}$/.test(c);
const validId=c=>typeof c==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(c);
export function applyGroup(previous,actor,action,data,now,legacy){
 if(action==='create'){
  if(previous)return fail(409,'room_exists');
  const created=legacy(null,actor,'create',{startAt:data.startAt},now);if(created.status!==200)return created;
  const permanent=data.permanent===true&&actor.product==='wamdah';
  return {...created,state:{...created.state,...(permanent?{permanent:true,expires:Math.max(now,created.state.startAt)+PERMANENT_TTL,previous:[]}:{}),mode:'group',members:[{id:actor.id,name:actor.name||'',number:1,client:null,write:true,joined:now}],queue:[],mediaDefaults:{mic:true,video:true,screen:true},nextNumber:2,chat:[],chatSeq:0}};
 }
 if(!previous||previous.product!==actor.product||previous.expires<=now)return fail(404,'room_unavailable');
 const s=structuredClone(previous),host=s.host===actor.id,member=s.members.find(m=>m.id===actor.id),waiting=s.queue.find(m=>m.id===actor.id);
 const moderator=host||member?.cohost===true;
 const result=(body={},changed=true)=>({status:200,body,changed,state:s});
 if(!s.ended&&s.startAt>now+900000&&!(host&&action==='end'))return fail(425,'meeting_not_open');
 if(s.ended)return member?result({status:'ended'},false):fail(404,'room_unavailable');
 if(action==='join'){
  if(member)return result({status:'admitted'},false);
  if(s.locked||s.denied.includes(actor.id)||s.members.length>=MAX)return fail(403,'room_unavailable');
  if(s.previous?.includes(actor.id))s.previous=s.previous.filter(id=>id!==actor.id);
  if(waiting)return result({status:'waiting'},false);
  if(s.queue.length>=8)return fail(429,'waiting_limit');
  s.queue.push({id:actor.id,name:actor.name||'',number:s.nextNumber++});return result({status:'waiting'});
 }
 if(action==='poll'){
  if(!member)return waiting?result({status:'waiting'},false):s.previous?.includes(actor.id)?result({status:'ended'},false):fail(403,'not_admitted');
  const revision=Number.isSafeInteger(data.revision)?data.revision:-1,cursor=Number.isSafeInteger(data.cursor)?data.cursor:0;
  const before=s.signals.length;
  if(member.client===data.client)s.signals=s.signals.filter(x=>now-x.at<120000&&!(x.to===actor.id&&x.seq<=cursor));
  return result({status:'admitted',recording:recordingView(s,actor,now),mode:'group',...(s.permanent?{permanent:true}:{}),host,moderator,self:actor.id,peer:s.members.length>1,write:host||member.write,locked:s.locked,activeClient:member.client===data.client,waiting:moderator&&s.queue.length>0,waitingList:moderator?s.queue:[],capacity:MAX,mediaDefaults:{mic:true,video:true,screen:true,...s.mediaDefaults},members:s.members.map(({id,name,number,client,write,micAllowed,videoAllowed,screenAllowed,videoSource,cohost,hand,requestSpeak})=>({id,name,number,client,write,micAllowed:micAllowed!==false,videoAllowed:videoAllowed!==false,screenAllowed:screenAllowed??(videoAllowed!==false),videoSource:videoSource||'none',cohost:cohost===true,hand:hand===true,requestSpeak:requestSpeak===true,host:id===s.host})),boardVisible:s.boardVisible===true,page:s.page,pageCount:s.pages.length+1,revision:s.revision,board:revision===s.revision?undefined:s.board,background:revision===s.revision?undefined:s.background,chat:s.chat.filter(x=>x.seq>(data.chatCursor||0)),signals:s.signals.filter(x=>x.to===actor.id&&x.seq>cursor&&now-x.at<120000).map(({seq,kind,payload,from,pair})=>({seq,kind,payload,from,pair}))},s.signals.length!==before);
 }
 if(!member)return fail(403,'not_admitted');
 if((['end','page','archive','cohost'].includes(action)&&!host)||(['admit','reject','permission','media-permission','kick','lock','hand-answer'].includes(action)&&!moderator))return fail(403,'host_required');
 if(action==='connect'){
  if(!validClient(data.client))return fail(400,'invalid_client');
  if(member.client===data.client)return result({},false);
  member.client=data.client;member.videoSource='none';s.signals=s.signals.filter(x=>x.from!==actor.id&&x.to!==actor.id);return result();
 }
 if(action==='admit'||action==='reject'){
  const index=s.queue.findIndex(x=>x.id===data.target);if(index<0)return fail(409,'no_waiting');
  if(action==='admit'&&recordingView(s,actor,now))return fail(409,'recording_pending');
  if(action==='admit'&&s.members.length>=MAX)return fail(409,'room_full');
  if(action==='reject'&&s.denied.length>=32)return fail(409,'limit');
  const [m]=s.queue.splice(index,1);if(action==='admit')s.members.push({...m,client:null,write:false,micAllowed:s.mediaDefaults?.mic!==false,videoAllowed:s.mediaDefaults?.video!==false,screenAllowed:s.mediaDefaults?.screen??(s.mediaDefaults?.video!==false),joined:now});else s.denied.push(m.id);return result();
 }
 if(action==='cohost'){
  if(typeof data.enabled!=='boolean')return fail(400,'invalid_request');
  const target=s.members.find(m=>m.id===data.target&&m.id!==s.host);if(!target)return fail(404,'participant_unavailable');
  target.cohost=data.enabled;return result();
 }
 if(action==='hand'){
  if(typeof data.enabled!=='boolean'||!['hand','speak'].includes(data.kind))return fail(400,'invalid_request');
  member.hand=data.enabled;member.requestSpeak=data.enabled&&data.kind==='speak';return result();
 }
 if(action==='hand-answer'){
  if(typeof data.allow!=='boolean')return fail(400,'invalid_request');
  const target=s.members.find(m=>m.id===data.target&&m.id!==s.host&&(host||!m.cohost));if(!target)return fail(404,'participant_unavailable');
  if(data.allow)target.micAllowed=true;target.hand=false;target.requestSpeak=false;return result();
 }
 if(action==='media-source'){
  if(member.client!==data.client||!validClient(data.client))return fail(409,'stale_connection');
  if(!['none','camera','screen'].includes(data.source))return fail(400,'invalid_request');
  if(data.source==='camera'&&member.videoAllowed===false||data.source==='screen'&&(member.screenAllowed??(member.videoAllowed!==false))===false)return fail(403,'read_only');
  if(member.videoSource===data.source)return result({},false);member.videoSource=data.source;return result();
 }
 if(action==='media-permission'){
  if(!['mic','video','screen'].includes(data.kind)||typeof data.enabled!=='boolean')return fail(400,'invalid_request');
  const key={mic:'micAllowed',video:'videoAllowed',screen:'screenAllowed'}[data.kind];
  const change=m=>{if(data.kind==='video'&&m.screenAllowed===undefined)m.screenAllowed=m.videoAllowed!==false;m[key]=data.enabled;if(!data.enabled&&((data.kind==='video'&&m.videoSource==='camera')||(data.kind==='screen'&&m.videoSource==='screen')))m.videoSource='none'};
  if(data.target==='all'){if(!host)return fail(403,'host_required');s.mediaDefaults={mic:true,video:true,screen:s.mediaDefaults?.screen??(s.mediaDefaults?.video!==false),...s.mediaDefaults,[data.kind]:data.enabled};for(const m of s.members)if(m.id!==s.host)change(m);return result()}
  const target=s.members.find(m=>m.id===data.target&&m.id!==s.host&&(host||!m.cohost));if(!target)return fail(404,'participant_unavailable');
  change(target);return result();
 }
 if(action==='permission'||action==='kick'){
  const target=s.members.find(m=>m.id===data.target&&m.id!==s.host&&(host||!m.cohost));if(!target)return fail(404,'participant_unavailable');
  if(action==='permission'){if(typeof data.enabled!=='boolean')return fail(400,'invalid_request');target.write=data.enabled;return result()}
  if(s.denied.length>=32)return fail(409,'limit');s.denied.push(target.id);s.members=s.members.filter(m=>m.id!==target.id);s.signals=s.signals.filter(x=>x.from!==target.id&&x.to!==target.id);return result();
 }
 if(action==='leave'){
  if(host)return fail(403,'host_required');
  if(member.client!==data.client)return fail(409,'stale_connection');
  s.members=s.members.filter(m=>m.id!==actor.id);s.signals=s.signals.filter(x=>x.from!==actor.id&&x.to!==actor.id);return result();
 }
 if(action==='lock'){if(typeof data.enabled!=='boolean')return fail(400,'invalid_request');s.locked=data.enabled;return result()}
 if(action==='end'){
  if(s.permanent&&data.close!==true){
   // Permanent room: close this session only. Board pages, files and the link stay; people, chat and signals reset.
   const self=s.members.find(m=>m.id===s.host);s.previous=[...new Set([...(s.previous||[]),...s.members.filter(m=>m.id!==s.host).map(m=>m.id)])].slice(-64);
   s.members=[{id:s.host,name:self?.name||s.hostName||'',number:1,client:null,write:true,joined:now}];s.queue=[];s.signals=[];s.chat=[];s.recording=null;s.denied=[];s.locked=false;
   return result({status:'ended',permanent:true});
  }
  if(s.permanent){s.permanent=false;s.expires=Math.min(s.expires,now+86400000)}
  s.ended=true;s.queue=[];s.signals=[];return result({status:'ended'})}
 if(action==='signal'){
  const target=s.members.find(m=>m.id===data.target&&m.id!==actor.id);
  if(!target?.client||!member.client)return fail(409,'no_peer');
  const pair=[member,target].sort((a,b)=>a.number-b.number).map(m=>m.client).join('.');
  if(data.client!==member.client||data.pair!==pair)return fail(409,'stale_connection');
  const offerer=member.number<target.number,p=data.payload;
  if(!['offer','answer','ice'].includes(data.kind)||!p||typeof p!=='object'||JSON.stringify(p).length>24000)return fail(400,'invalid_signal');
  if(data.kind==='offer'&&!offerer||data.kind==='answer'&&offerer)return fail(403,'invalid_signal_role');
  if(data.kind==='ice'?(typeof p.candidate!=='string'||p.candidate.length>2048):(p.type!==data.kind||typeof p.sdp!=='string'||p.sdp.length>20000))return fail(400,'invalid_signal');
  s.signals=s.signals.filter(x=>now-x.at<120000);
  if(s.signals.length>=768||JSON.stringify(s.signals).length+JSON.stringify(p).length>900000)return fail(429,'signal_limit');
  s.signals.push({seq:++s.seq,from:actor.id,to:target.id,pair,kind:data.kind,payload:p,at:now});return result();
 }
 if(action==='recording')return recordingAction(s,actor,data,now);
 if(action==='file')return roomFiles(s,actor,data,now);
 if(action==='chat'){
  const message=typeof data.text==='string'?data.text.trim():'';if(!message||message.length>1000||!validId(data.id))return fail(400,'invalid_message');
  if(s.chat.some(x=>x.id===data.id&&x.sender===actor.id))return result({},false);
  if(s.chat.filter(x=>x.sender===actor.id&&now-x.at<10000).length>=5)return fail(429,'chat_rate');
  s.chat.push({seq:++s.chatSeq,id:data.id,sender:actor.id,from:host?'host':'guest',number:member.number,text:message,at:now});if(s.chat.length>80)s.chat.shift();return result();
 }
 // Use the existing authoritative drawing and export engine, with per-member permissions.
 if(['board','page','archive','restore'].includes(action)){
  const view={...s,mode:'individual',guest:host?null:actor.id,write:member.write};
  const out=legacy(view,actor,action,data,now);
  if(out.changed){for(const k of ['board','background','page','pages','revision','boardVisible','redo'])s[k]=out.state[k];return {...out,state:s}}
  return out;
 }
 return fail(404,'not_found');
}
