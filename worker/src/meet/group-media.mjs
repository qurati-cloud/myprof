// Browser mesh transport. One peer connection per remote participant.
export function createGroupMedia({api,client,media,conn,container,onPreview,onRemove}){
 const peers=new Map();let self=null,closed=false;
 const pairKey=(a,b)=>[a,b].sort((x,y)=>x.number-y.number).map(m=>m.client).join('.');
 function remove(id){const p=peers.get(id);if(!p)return;peers.delete(id);p.pc.onicecandidate=null;p.pc.close();p.tile.remove();onRemove?.(id)}
 function status(){const all=[...peers.values()];conn(all.length?'متصل '+all.filter(p=>p.pc.connectionState==='connected').length+' / '+all.length+' — اتصالات المشاركين':'بانتظار المشاركين')}
 async function syncOne(p){const m=media(),tracks={video:(m.screen||m.camera)?.getVideoTracks()[0]||null,audio:m.mic?.getAudioTracks()[0]||null};for(const kind of ['video','audio'])if(p.senders[kind])await p.senders[kind].replaceTrack(tracks[kind])}
 async function send(p,kind,payload){if(closed||peers.get(p.id)!==p)return;await api('signal',{target:p.id,pair:p.pair,client:client(),kind,payload})}
 function make(m,iceServers){
  const pc=new RTCPeerConnection({iceServers}),tile=document.createElement('div'),v=document.createElement('video'),label=document.createElement('small');v.autoplay=true;v.playsInline=true;label.textContent=m.name||(m.host?'المضيف':'مشارك '+m.number);tile.append(v,label);container.append(tile);
  const p={id:m.id,pair:pairKey(self,m),offerer:self.number<m.number,pc,tile,video:v,senders:{},ice:[],offered:false,channel:null,write:m.write||m.host};peers.set(m.id,p);
  const remote=new MediaStream();v.srcObject=remote;pc.ontrack=e=>{if(!remote.getTracks().some(t=>t.id===e.track.id))remote.addTrack(e.track)};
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
  async update(state,iceServers){if(closed)return;self=state.members.find(m=>m.id===state.self);if(!self?.client)return;
   const others=state.members.filter(m=>m.id!==self.id&&m.client);
   for(const [id,p] of peers){const m=others.find(x=>x.id===id);if(!m||p.pair!==pairKey(self,m))remove(id)}
   for(const m of others){const p=peers.get(m.id)||make(m,iceServers);p.write=m.write||m.host;if(!p.write)onRemove?.(m.id);if(p.offerer&&!p.offered){p.offered=true;try{await syncOne(p);await p.pc.setLocalDescription(await p.pc.createOffer());await send(p,'offer',p.pc.localDescription.toJSON())}catch(e){p.offered=false;throw e}}}
   for(const s of state.signals||[])try{await receive(s)}catch(e){conn('تعذر معالجة الاتصال: '+e.message)}
   status();
  },
  preview(message){for(const p of peers.values())if(p.channel?.readyState==='open'&&p.channel.bufferedAmount<64000)try{p.channel.send(message)}catch{}},
  async summaries(){return Promise.all([...peers.values()].map(p=>peerSummary(p.pc)))},
  async sync(){await Promise.all([...peers.values()].map(syncOne))},
  async play(){await Promise.allSettled([...peers.values()].map(p=>p.video.play()))},
  close(){closed=true;for(const id of [...peers.keys()])remove(id)}
 }
}
