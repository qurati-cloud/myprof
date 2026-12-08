// Only non-identifying transport metrics are rendered; never expose ICE addresses or SDP.
export async function peerSummary(pc){
 const out={state:pc.connectionState,route:'unknown',rtt:null,receivedVideo:0,receivedAudio:0,loss:null};
 try{
  const stats=await pc.getStats();let pair=null,lost=0,received=0;
  stats.forEach(r=>{if(r.type==='transport'&&r.selectedCandidatePairId)pair=stats.get(r.selectedCandidatePairId);if(r.type==='inbound-rtp'&&!r.isRemote){const kind=r.kind||r.mediaType;if(kind==='video')out.receivedVideo+=r.bytesReceived||0;if(kind==='audio')out.receivedAudio+=r.bytesReceived||0;lost+=Math.max(0,r.packetsLost||0);received+=r.packetsReceived||0}});
  if(!pair)stats.forEach(r=>{if(r.type==='candidate-pair'&&r.state==='succeeded'&&r.nominated)pair=r});
  if(pair){const local=stats.get(pair.localCandidateId),remote=stats.get(pair.remoteCandidateId);out.route=local?.candidateType==='relay'||remote?.candidateType==='relay'?'relay':'direct';if(Number.isFinite(pair.currentRoundTripTime))out.rtt=Math.round(pair.currentRoundTripTime*1000)}
  if(received+lost>0)out.loss=Math.round(lost*1000/(received+lost))/10;
 }catch{}
 return out;
}
