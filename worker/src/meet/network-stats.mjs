// Non-identifying transport metrics only: never expose ICE addresses or SDP.
export async function peerSummary(pc){
 const out={state:pc.connectionState,route:'unknown',rtt:null,receivedVideo:0,receivedAudio:0,loss:null,audioLoss:null,videoLoss:null,audioJitter:null,availableUpload:null,width:null,height:null,fps:null};
 try{
  const stats=await pc.getStats();let pair=null,lost=0,received=0;const counts={audio:[0,0],video:[0,0]};
  stats.forEach(r=>{if(r.type==='transport'&&r.selectedCandidatePairId)pair=stats.get(r.selectedCandidatePairId);if(r.type==='inbound-rtp'&&!r.isRemote){const kind=r.kind||r.mediaType,l=Math.max(0,r.packetsLost||0),n=Math.max(0,r.packetsReceived||0);lost+=l;received+=n;if(counts[kind]){counts[kind][0]+=l;counts[kind][1]+=n}if(kind==='video'){out.receivedVideo+=r.bytesReceived||0;if(Number.isFinite(r.frameWidth)&&Number.isFinite(r.frameHeight)){out.width=r.frameWidth;out.height=r.frameHeight}if(Number.isFinite(r.framesPerSecond))out.fps=Math.round(r.framesPerSecond)}if(kind==='audio'){out.receivedAudio+=r.bytesReceived||0;if(Number.isFinite(r.jitter))out.audioJitter=Math.round(r.jitter*1000)}}});
  if(!pair)stats.forEach(r=>{if(r.type==='candidate-pair'&&r.state==='succeeded'&&r.nominated)pair=r});
  if(pair){const local=stats.get(pair.localCandidateId),remote=stats.get(pair.remoteCandidateId);if(local&&remote)out.route=local.candidateType==='relay'||remote.candidateType==='relay'?'relay':'direct';if(Number.isFinite(pair.currentRoundTripTime))out.rtt=Math.round(pair.currentRoundTripTime*1000);if(Number.isFinite(pair.availableOutgoingBitrate))out.availableUpload=Math.round(pair.availableOutgoingBitrate/1000)}
  if(received+lost>0)out.loss=Math.round(lost*1000/(received+lost))/10;
  for(const kind of ['audio','video']){const [l,n]=counts[kind];if(l+n>0)out[kind+'Loss']=Math.round(l*1000/(l+n))/10}
 }catch{}
 return out;
}
