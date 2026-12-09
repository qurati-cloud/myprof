// Local-only mixed board/video/audio recording. No network upload.
export function localMeetingRecorder({board,videos,streams,onStop}){
 let recorder=null,ctx=null,canvasStream=null,audio=null,timer=null,chunks=[],size=0,start=0,nodes=new Map(),stopReason='';
 function clean(){clearInterval(timer);timer=null;for(const n of nodes.values())try{n.disconnect()}catch{}nodes.clear();canvasStream?.getTracks().forEach(t=>t.stop());canvasStream=null;audio?.close().catch(()=>{});audio=null}
 async function begin(){
  if(!globalThis.MediaRecorder||!HTMLCanvasElement.prototype.captureStream||!globalThis.AudioContext)throw Error('هذا المتصفح لا يدعم التسجيل المحلي');
  if(recorder)throw Error('التسجيل جارٍ بالفعل');
  const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;ctx=canvas.getContext('2d');
  audio=new AudioContext();await audio.resume();const dest=audio.createMediaStreamDestination();
  function frame(){
   ctx.fillStyle='#181321';ctx.fillRect(0,0,1280,720);
   ctx.drawImage(board,0,0,960,512);ctx.fillStyle='#fff';ctx.font='22px Arial';ctx.fillText('Wamdah Meet',20,555);
   const active=videos().filter(v=>v.videoWidth&&v.videoHeight).slice(0,8);
   active.forEach((v,i)=>{const x=970+(i%2)*150,y=10+Math.floor(i/2)*175;ctx.drawImage(v,x,y,145,165)});
   const tracks=new Map();for(const stream of streams())for(const track of stream?.getAudioTracks()||[])if(track.readyState==='live')tracks.set(track.id,track);
   for(const [id,node] of nodes)if(!tracks.has(id)){node.disconnect();nodes.delete(id)}
   for(const [id,track] of tracks)if(!nodes.has(id)){const node=audio.createMediaStreamSource(new MediaStream([track]));node.connect(dest);nodes.set(id,node)}
  }
  try{
   frame();canvasStream=canvas.captureStream(12);
   const mixed=new MediaStream([...canvasStream.getVideoTracks(),...dest.stream.getAudioTracks()]);
   const mime=['video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(x=>MediaRecorder.isTypeSupported(x));
   recorder=new MediaRecorder(mixed,{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:900000,audioBitsPerSecond:96000});
   chunks=[];size=0;start=Date.now();stopReason='';
   recorder.ondataavailable=e=>{if(e.data.size){chunks.push(e.data);size+=e.data.size}if(size>100*1024*1024)stop('بلغ التسجيل حد الحجم')};
   recorder.onstop=()=>{const type=recorder.mimeType||chunks[0]?.type||'video/webm',blob=new Blob(chunks,{type});recorder=null;chunks=[];clean();onStop(blob,stopReason)};
   recorder.onerror=()=>stop('تعذر استمرار التسجيل');
   recorder.start(1000);timer=setInterval(()=>{try{if(Date.now()-start>=15*60000){stop('بلغ التسجيل حد 15 دقيقة');return}frame()}catch{stop('تعذر استمرار التسجيل')}},83);
  }catch(e){recorder=null;clean();throw e}
 }
 function stop(reason='تم إيقاف التسجيل'){if(recorder&&recorder.state!=='inactive'){stopReason=reason;recorder.stop();clearInterval(timer)}}
 return {begin,stop,get active(){return !!recorder&&recorder.state!=='inactive'}};
}
