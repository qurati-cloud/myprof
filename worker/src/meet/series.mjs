// A series creates distinct room links, so each lesson has a separate board and chat.
const DAY=86400000;
export function validateSeries(data,now){
 const {title,mode,times,requestId}=data;
 if(typeof title!=='string'||!title.trim()||title.trim().length>100||!['individual','group'].includes(mode)||typeof requestId!=='string'||!/^[a-zA-Z0-9_-]{16,64}$/.test(requestId)||!Array.isArray(times)||times.length<2||times.length>8)return null;
 if(times.some((t,i)=>!Number.isSafeInteger(t)||t<now-60000||t>now+30*DAY||(i>0&&t-times[i-1]<3600000)))return null;
 return {title:title.trim(),mode,times,requestId};
}
export async function createSeries({data,actor,now,sha256,stubFor,indexCall}){
 const series=validateSeries(data,now);if(!series)return {status:400,body:{error:'invalid_schedule'}};
 const seriesId=(await sha256('series:'+actor.id+':'+series.requestId)).slice(0,43);
 const results=[];
 for(let i=0;i<series.times.length;i++){
  const startAt=series.times[i],room=(await sha256('series-room:'+seriesId+':'+i+':'+startAt+':'+series.mode+':'+series.title)).slice(0,43);
  const entry={room,title:series.title,startAt,mode:series.mode,seriesId,occurrence:i+1,total:series.times.length,createdAt:now};
  try{
   const stub=stubFor(room),res=await stub.fetch('https://room.internal/action',{method:'POST',body:JSON.stringify({actor,action:'create',data:{mode:series.mode,startAt}})});
   // A conflict on this deterministic room ID means this identical occurrence was already created.
   if(!res.ok&&res.status!==409){results.push({startAt,error:'create_failed'});continue}
   let saved=false;try{saved=(await indexCall('meeting-add',{entry})).ok}catch{}
   results.push({...entry,saved});
  }catch{results.push({startAt,error:'create_failed'})}
 }
 return {status:201,body:{seriesId,meetings:results}};
}
