// Browser mesh transport. One peer connection per remote participant.
export function createGroupMedia({api,client,media,conn,container,onPreview,onRemove,quality=()=> 'auto',audioProfile=()=> 'speech',applySpeaker=()=>{}}){
 const peers=new Map();let self=null,closed=false,lastAdapt=0,adapting=false,roomSize=1,pinnedId=null,speakerId=null,lastSpeakerAt=0,speakerBusy=false;
 const pairKey=(a,b)=>[a,b].sort((x,y)=>x.number-y.number).map(m=>m.client).join('.');
 function remove(id){const p=peers.get(id);if(!p)return;peers.delete(id);p.pc.onicecandidate=null;p.pc.close();p.tile.remove();if(speakerId===id)speakerId=null;paintFocus();onRemove?.(id)}
 function status(){const all=[...peers.values()];conn(all.length?'متصل '+all.filter(p=>p.pc.connectionState==='connected').length+' / '+all.length+' — اتصالات المشاركين':'بانتظار المشاركين')}
 function paintFocus(){const focused=pinnedId||speakerId;for(const p of peers.values()){p.tile.dataset.pinned=String(p.id===pinnedId);p.tile.dataset.speaking=String(p.id===speakerId);p.tile.dataset.focused=String(p.id===focused)}}
 async function detectSpeaker(){if(closed||speakerBusy)return;speakerBusy=true;try{const levels=await Promise.all([...peers.values()].map(async p=>{if(!p.micAllowed||p.pc.connectionState!=='connected')return [p.id,0];try{let level=0;const stats=await p.pc.getStats();stats.forEach(x=>{if(x.type==='inbound-rtp'&&(x.kind||x.mediaType)==='audio'){if(Number.isFinite(x.audioLevel))level=Math.max(level,x.audioLevel);else if(Number.isFinite(x.totalAudioEnergy)&&Number.isFinite(x.totalSamplesDuration)){const old=p.energySample;p.energySample=[x.totalAudioEnergy,x.totalSamplesDuration];if(old&&x.totalSamplesDuration>old[1])level=Math.max(level,Math.sqrt(Math.max(0,x.totalAudioEnergy-old[0])/(x.totalSamplesDuration-old[1])))}}});return [p.id,level]}catch{return [p.id,0]}}));if(closed)return;const best=levels.sort((a,b)=>b[1]-a[1])[0];if(best?.[1]>.025){if(best[0]===speakerId)lastSpeakerAt=Date.now();else if(!speakerId||Date.now()-lastSpeakerAt>2500){speakerId=best[0];lastSpeakerAt=Date.now()}}else if(Date.now()-lastSpeakerAt>3500)speakerId=null;paintFocus()}finally{speakerBusy=false}}
 // Bound aggregate upload; reduce video before audio. Browser congestion control still applies.
 async function tuneAudio(p){const sender=p.senders.audio,track=sender?.track;if(!track||!sender.getParameters||!sender.setParameters)return;const mode=audioProfile(),key=mode+':'+track.id;if(p.audioKey===key)return;try{const params=sender.getParameters();if(!params.encodings?.length)return;for(const e of params.encodings){if(mode==='recitation')delete e.maxBitrate;else e.maxBitrate=40000;e.priority='high';e.networkPriority='high'}await sender.setParameters(params);p.audioKey=key}catch{try{const params=sender.getParameters();if(!params.encodings?.length)return;for(const e of params.encodings)if(mode==='recitation')delete e.maxBitrate;else e.maxBitrate=40000;await sender.setParameters(params);p.audioKey=key}catch{}}}
 async function tune(p,measure=false){
  await tuneAudio(p);const sender=p.senders.video,m=media(),track=sender?.track;if(!track||!sender.getParameters||!sender.setParameters)return;
  const screen=!!m.screen,mode=quality(),count=Math.max(1,roomSize-1),budget=screen?3000000:self?.host?2200000:1500000;
  const ceiling=mode==='audio'?50000:mode==='low'?180000:mode==='high'?1500000:screen?1400000:900000;
  const base=Math.max(30000,Math.min(ceiling,Math.floor(budget/count)));
  if(measure&&p.pc.connectionState==='connected'){try{const stats=await p.pc.getStats();let available=null,rtt=null;stats.forEach(x=>{if(x.type==='candidate-pair'&&x.state==='succeeded'&&x.nominated){if(Number.isFinite(x.availableOutgoingBitrate))available=x.availableOutgoingBitrate;if(Number.isFinite(x.currentRoundTripTime))rtt=x.currentRoundTripTime}});if((available!==null&&available<base+64000)||(rtt!==null&&rtt>.65))p.factor=Math.max(.3,(p.factor||1)*.65);else p.factor=Math.min(1,(p.factor||1)+.15)}catch{}}
  const cap=Math.round(base*(p.factor||1));const signature=cap+':'+screen+':'+mode;if(p.cap===signature&&p.tunedTrack===track)return;
  try{const params=sender.getParameters();if(!params.encodings?.length)return;for(const e of params.encodings){e.maxBitrate=cap;e.maxFramerate=mode==='audio'?3:screen?8:mode==='low'?12:20;e.priority='low';e.networkPriority='low'}params.degradationPreference=screen?'maintain-resolution':'balanced';await sender.setParameters(params);p.cap=signature;p.tunedTrack=track}catch{
   try{const params=sender.getParameters();if(!params.encodings?.length)return;for(const e of params.encodings)e.maxBitrate=cap;await sender.setParameters(params);p.cap=signature;p.tunedTrack=track}catch{}
  }
 }
 async function adapt(){if(adapting||Date.now()-lastAdapt<4000||closed)return;adapting=true;lastAdapt=Date.now();try{await Promise.allSettled([...peers.values()].map(p=>queuePeer(p,()=>tune(p,true))))}finally{adapting=false}}
 // Serialize changes to each sender: a slow quality update must not race a mute or track replacement.
 function queuePeer(p,work){const job=(p.work||Promise.resolve()).catch(()=>{}).then(()=>{if(!closed&&peers.get(p.id)===p)return work()});p.work=job.catch(()=>{});return job}
 function syncOne(p){return queuePeer(p,async()=>{const m=media(),tracks={video:(m.screen||m.camera)?.getVideoTracks()[0]||null,audio:m.mic?.getAudioTracks()[0]||null};for(const kind of ['video','audio'])if(p.senders[kind]&&p.senders[kind].track!==tracks[kind])await p.senders[kind].replaceTrack(tracks[kind]);await tune(p)})}
 async function send(p,kind,payload){if(closed||peers.get(p.id)!==p)return;await api('signal',{target:p.id,pair:p.pair,client:client(),kind,payload})}
 function applyRemotePermission(p){for(const track of p.remote?.getTracks()||[])track.enabled=track.kind==='audio'?p.micAllowed:(p.videoSource==='screen'?p.screenAllowed:p.videoAllowed);p.video.muted=!p.micAllowed;p.tile.dataset.micAllowed=String(p.micAllowed);p.tile.dataset.videoAllowed=String(p.videoSource==='screen'?p.screenAllowed:p.videoAllowed);p.tile.dataset.screenAllowed=String(p.screenAllowed)}
 function make(m,iceServers){
  const pc=new RTCPeerConnection({iceServers}),tile=document.createElement('div'),v=document.createElement('video'),label=document.createElement('small');v.autoplay=true;v.playsInline=true;label.textContent=m.name||(m.host?'المضيف':'مشارك '+m.number);tile.dataset.memberId=m.id;tile.dataset.pinned=String(pinnedId===m.id);tile.append(v,label);container.append(tile);
  const p={id:m.id,pair:pairKey(self,m),offerer:self.number<m.number,pc,tile,video:v,senders:{},ice:[],offered:false,channel:null,write:m.write||m.host,micAllowed:m.micAllowed!==false,videoAllowed:m.videoAllowed!==false,screenAllowed:m.screenAllowed!==false,videoSource:m.videoSource};peers.set(m.id,p);
  const remote=new MediaStream();p.remote=remote;v.srcObject=remote;applySpeaker(v);pc.ontrack=e=>{if(!remote.getTracks().some(t=>t.id===e.track.id))remote.addTrack(e.track);applyRemotePermission(p)};
  pc.onicecandidate=e=>{if(e.candidate)send(p,'ice',e.candidate.toJSON()).catch(err=>conn(err.message))};pc.onconnectionstatechange=status;
  const attach=ch=>{p.channel=ch;ch.onmessage=e=>{if(peers.get(m.id)===p&&p.write&&typeof e.data==='string'&&e.data.length<=12000)onPreview?.(m.id,e.data)};ch.onclose=()=>onRemove?.(m.id)};
  if(p.offerer)attach(pc.createDataChannel('board-preview',{ordered:true}));else pc.ondatachannel=e=>{if(e.channel.label==='board-preview')attach(e.channel);else e.channel.close()};
  if(p.offerer)for(const k of ['video','audio'])p.senders[k]=pc.addTransceiver(k,{direction:'sendrecv'}).sender;
  return p;
 }
 async function receive(s){const p=peers.get(s.from);if(!p||p.pair!==s.pair)return;const pc=p.pc;
  if(s.kind==='ice'){if(pc.remoteDescription)await pc.addIceCandidate(s.payload);else if(p.ice.length<128)p.ice.push(s.payload);return}
  if(s.kind==='offer'&&!p.offerer){if(pc.signalingState!=='stable')return;await pc.setRemoteDescription(s.payload);for(const t of pc.getTransceivers()){const k=t.receiver.track.kind;if(k==='video'||k==='audio'){t.direction='sendrecv';p.senders[k]=t.sender}}await syncOne(p);for(const c of p.ice.splice(0))await pc.addIceCandidate(c);await pc.setLocalDescription(await pc.createAnswer());await send(p,'answer',pc.localDescription.toJSON())}
  if(s.kind==='answer'&&p.offerer&&pc.signalingState==='have-local-offer'){await pc.setRemoteDescription(s.payload);for(const c of p.ice.splice(0))await pc.addIceCandidate(c)}
 }
 return {
  async update(state,iceServers){if(closed)return;self=state.members.find(m=>m.id===state.self);roomSize=state.members.length;if(!self?.client)return;
   const others=state.members.filter(m=>m.id!==self.id&&m.client);
   for(const [id,p] of peers){const m=others.find(x=>x.id===id);if(!m||p.pair!==pairKey(self,m))remove(id)}
   for(const m of others){const p=peers.get(m.id)||make(m,iceServers);p.write=m.write||m.host;p.micAllowed=m.micAllowed!==false;p.videoAllowed=m.videoAllowed!==false;p.screenAllowed=m.screenAllowed!==false;p.videoSource=m.videoSource;p.name=m.name||'';p.number=m.number;applyRemotePermission(p);if(!p.write)onRemove?.(m.id);if(p.offerer&&!p.offered){p.offered=true;try{await syncOne(p);await p.pc.setLocalDescription(await p.pc.createOffer());await send(p,'offer',p.pc.localDescription.toJSON())}catch(e){p.offered=false;throw e}}}
   for(const s of state.signals||[])try{await receive(s)}catch(e){conn('تعذر معالجة الاتصال: '+e.message)}
   status();adapt().catch(()=>{});detectSpeaker().catch(()=>{});
  },
  preview(message){for(const p of peers.values())if(p.channel?.readyState==='open'&&p.channel.bufferedAmount<64000)try{p.channel.send(message)}catch{}},
  pin(id){pinnedId=id||null;paintFocus()},
  health(now=Date.now()){let bad=false,all=true;for(const p of peers.values()){const state=p.pc.connectionState;if(state==='connected'){p.unhealthySince=null;continue}all=false;if(!p.offerer)continue;if(p.unhealthySince==null)p.unhealthySince=now;const limit=state==='failed'||state==='closed'?3500:state==='disconnected'?12000:30000;if(now-p.unhealthySince>=limit)bad=true}return {bad,all:all&&peers.size>0}},
  async summaries(){return Promise.all([...peers.values()].map(async p=>({...await peerSummary(p.pc),name:p.name||'',number:p.number||null})))},
  async sync(){await Promise.all([...peers.values()].map(syncOne))},
  async retune(){await Promise.allSettled([...peers.values()].map(p=>queuePeer(p,()=>tune(p))))},
  async play(){await Promise.allSettled([...peers.values()].map(p=>p.video.play()))},
  close(){closed=true;for(const id of [...peers.keys()])remove(id)}
 }
}
