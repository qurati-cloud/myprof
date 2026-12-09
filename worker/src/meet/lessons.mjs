// Per-owner whiteboard lesson library, stored in the owner's private meet-index object.
// Archives are produced and validated by the room itself (archive/restore); this module only stores them.
export const MAX_LESSONS=20,MAX_ARCHIVE=4000000,MAX_TOTAL=40000000;
const CHUNK=24000,BATCH=100;
const reply=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'no-store'}});
const validId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{22,43}$/.test(id);
async function putChunks(storage,id,text){
 const count=Math.ceil(text.length/CHUNK);
 for(let i=0;i<count;i+=BATCH){const entries={};for(let j=i;j<Math.min(count,i+BATCH);j++)entries['lesson-part:'+id+':'+j]=text.slice(j*CHUNK,(j+1)*CHUNK);await storage.put(entries)}
 return count;
}
async function deleteChunks(storage,id,count){
 for(let i=0;i<count;i+=BATCH)await storage.delete(Array.from({length:Math.min(BATCH,count-i)},(_,k)=>'lesson-part:'+id+':'+(i+k)));
}
export async function lessonStorage(storage,{action,lesson,id,now=Date.now()}){
 const list=await storage.get('lesson-index')||[];
 if(action==='lesson-list')return reply({lessons:list.map(({chunks,key,...meta})=>meta),limit:MAX_LESSONS});
 if(action==='lesson-get'){
  const meta=validId(id)&&list.find(x=>x.id===id);if(!meta)return reply({error:'lesson_not_found'},404);
  const parts=[];for(let i=0;i<meta.chunks;i+=BATCH){const keys=Array.from({length:Math.min(BATCH,meta.chunks-i)},(_,k)=>'lesson-part:'+meta.key+':'+(i+k)),got=await storage.get(keys);for(const k of keys)parts.push(got.get(k))}
  if(parts.some(p=>typeof p!=='string'))return reply({error:'lesson_damaged'},500);
  try{return reply({id,title:meta.title,archive:JSON.parse(parts.join(''))})}catch{return reply({error:'lesson_damaged'},500)}
 }
 if(action==='lesson-delete'){
  const meta=validId(id)&&list.find(x=>x.id===id);if(!meta)return reply({error:'lesson_not_found'},404);
  await storage.put('lesson-index',list.filter(x=>x.id!==id));await deleteChunks(storage,meta.key,meta.chunks);return reply({ok:true});
 }
 if(action==='lesson-save'){
  const title=typeof lesson?.title==='string'?lesson.title.trim().slice(0,100):'';
  if(!title||!validId(lesson?.id)||!lesson.archive||typeof lesson.archive!=='object')return reply({error:'invalid_lesson'},400);
  const text=JSON.stringify(lesson.archive);if(text.length>MAX_ARCHIVE)return reply({error:'lesson_too_large'},413);
  const existing=list.find(x=>x.id===lesson.id);
  if(!existing&&list.length>=MAX_LESSONS)return reply({error:'lesson_limit'},409);
  const total=list.reduce((n,x)=>n+(x.id===lesson.id?0:x.size),0)+text.length;if(total>MAX_TOTAL)return reply({error:'lesson_storage_full'},409);
  const pages=Array.isArray(lesson.archive.pages)?lesson.archive.pages.length:0;
  // New chunks are written under a fresh version key before the index points at them; old chunks are removed afterwards.
  const version=crypto.randomUUID().replaceAll('-','').slice(0,22),key=lesson.id+'.'+version;
  const chunks=await putChunks(storage,key,text);
  const meta={id:lesson.id,title,pages,size:text.length,savedAt:now,chunks,key};
  const next=[meta,...list.filter(x=>x.id!==lesson.id)];await storage.put('lesson-index',next);
  if(existing)await deleteChunks(storage,existing.key,existing.chunks);
  const {chunks:_c,key:_k,...visible}=meta;return reply({lesson:visible});
 }
 return null;
}
