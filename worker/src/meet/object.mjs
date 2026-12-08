import {applyRoom} from './room.mjs';
// Only reachable through the Worker binding, not a public route.
export class MeetRoom {
 constructor(ctx){this.ctx=ctx}
 async fetch(request){
  const {actor,action,data}=await request.json();
  const result=await this.ctx.storage.transaction(async tx=>{
   const state=await tx.get('room');
   const r=applyRoom(state,actor,action,data);
   if(r.changed)await tx.put('room',r.state);
   return {status:r.status,body:r.body,expires:r.state?.expires};
  });
  if(action==='create'&&result.status===200)await this.ctx.storage.setAlarm(result.expires);
  return Response.json(result.body,{status:result.status,headers:{'cache-control':'no-store'}});
 }
 async alarm(){await this.ctx.storage.deleteAll()}
}
