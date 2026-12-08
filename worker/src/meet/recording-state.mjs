// Consent is explicit and tied to the current admitted identities and client instances.
// This controls the in-app recorder, not external screen capture.
const fail=(status,error)=>({status,body:{error}});
function roster(s){return s.mode==='group'?s.members.map(m=>({id:m.id,client:m.client})):([{id:s.host,client:s.hostClient},...(s.guest?[{id:s.guest,client:s.guestClient}]:[])])}
function fingerprint(s){return JSON.stringify(roster(s).map(m=>[m.id,m.client]).sort((a,b)=>a[0].localeCompare(b[0])))}
function current(s,now=Date.now()){const r=s.recording;return r&&r.roster===fingerprint(s)&&now-r.at<(r.phase==='active'?16*60000:5*60000)?r:null}
export function recordingView(s,actor,now=Date.now()){
 const r=current(s,now);if(!r)return null;
 return {id:r.id,phase:r.phase,consented:r.consent.includes(actor.id),count:r.consent.length,total:roster(s).length};
}
export function recordingAction(s,actor,data,now){
 const host=s.host===actor.id,r=current(s,now),members=roster(s),member=members.find(m=>m.id===actor.id);
 const result=(body={},changed=true)=>({status:200,body,changed,state:s});
 if(!member||!member.client||member.client!==data.client)return fail(409,'stale_connection');
 if(data.op==='request'){
  if(!host)return fail(403,'host_required');if(r)return fail(409,'recording_pending');
  if(members.length<2||members.some(m=>!m.client)||s.waiting||s.queue?.length)return fail(409,'recording_roster');
  if(typeof data.id!=='string'||!/^[A-Za-z0-9_-]{16,64}$/.test(data.id))return fail(400,'invalid_request');
  s.recording={id:data.id,phase:'pending',roster:fingerprint(s),consent:[actor.id],at:now};return result();
 }
 if(!r||r.id!==data.id)return fail(409,'recording_unavailable');
 if(data.op==='stop'){s.recording=null;return result()}
 if(data.op==='consent'){if(!r.consent.includes(actor.id))r.consent.push(actor.id);return result()}
 if(data.op==='start'){if(!host)return fail(403,'host_required');if(r.phase!=='pending'||members.some(m=>!r.consent.includes(m.id)))return fail(409,'recording_pending');r.phase='active';r.at=now;return result()}
 return fail(400,'invalid_operation');
}
