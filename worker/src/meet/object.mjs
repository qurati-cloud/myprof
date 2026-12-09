import {applyRoom} from './room.mjs';
// Cloudflare KV-compatible DO storage has a per-value size limit. Split room JSON
// by bounded character count (at most 72 KiB UTF-8 per chunk); migrate on write.
const CHUNK=24000,MAX_CHUNKS=256;
export async function readRoom(tx){
 const manifest=await tx.get('room:manifest');
 if(!manifest)return tx.get('room');
 if(!Number.isInteger(manifest.count)||manifest.count<1||manifest.count>MAX_CHUNKS)throw Error('invalid_room_manifest');
 const chunks=await Promise.all(Array.from({length:manifest.count},(_,i)=>tx.get('room:part:'+i)));
 if(chunks.some(s=>typeof s!=='string'))throw Error('incomplete_room_state');
 return JSON.parse(chunks.join(''));
}
export async function writeRoom(tx,state){
 const json=JSON.stringify(state),count=Math.ceil(json.length/CHUNK);
 if(count<1||count>MAX_CHUNKS)throw Error('room_storage_limit');
 const old=await tx.get('room:manifest');
 for(let i=0;i<count;i++){const key='room:part:'+i,value=json.slice(i*CHUNK,(i+1)*CHUNK);if(await tx.get(key)!==value)await tx.put(key,value)}
 if(old)for(let i=count;i<old.count;i++)await tx.delete('room:part:'+i);
 await tx.put('room:manifest',{count});await tx.delete('room');
}
// Only reachable through the Worker binding, not a public route.
export class MeetRoom {
 constructor(ctx){this.ctx=ctx}
 async fetch(request){
  const {actor,action,data}=await request.json();
  const result=await this.ctx.storage.transaction(async tx=>{
   const state=await readRoom(tx);
   const r=applyRoom(state,actor,action,data);
   if(r.changed)await writeRoom(tx,r.state);
   return {status:r.status,body:r.body,expires:r.state?.expires};
  });
  if(action==='create'&&result.status===200)await this.ctx.storage.setAlarm(result.expires);
  return Response.json(result.body,{status:result.status,headers:{'cache-control':'no-store'}});
 }
 // Temporary rooms are deleted at expiry. A permanent room that is still in use has a later expiry: reschedule instead.
 async alarm(){
  let state=null;try{state=await readRoom(this.ctx.storage)}catch{}
  if(state?.permanent&&Number.isSafeInteger(state.expires)&&state.expires>Date.now()){await this.ctx.storage.setAlarm(state.expires);return}
  await this.ctx.storage.deleteAll();
 }
}
