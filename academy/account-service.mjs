import {canManage,trialGrant} from './access-policy.mjs';
// Server-side service contract. Store must provide serializable transactions.
// Authentication adapter must supply actor from verified session, never request body.
export function accountService(store, clock=Date.now) {
 return {
 async startTrial(userId) {
  return store.transaction(async tx=>{
   const user=await tx.getUser(userId);
   if(!user?.verified||user.disabled||user.trialStartedAt!=null) throw Error('Trial unavailable');
   const now=clock(), grant=trialGrant(userId,now);
   await tx.updateUser(userId,{trialStartedAt:now});
   await tx.insertGrant(grant);
   return grant;
  });
 },
 async grantFree(actorId,userId,scope) {
  return store.transaction(async tx=>{
   const actor=await tx.getUser(actorId),target=await tx.getUser(userId);
   if(!canManage(actor,target,'grant')) throw Error('Forbidden');
   const now=clock();
   if(!['*','ar','en','fr','es','ms','tr'].includes(scope.language)) throw Error('Invalid language');
   if(scope.level!=null&&(!Number.isInteger(scope.level)||scope.level<1)) throw Error('Invalid level');
   if(scope.course!=null&&(typeof scope.course!=='string'||!scope.course.trim())) throw Error('Invalid course');
   if(scope.endsAt!==null&&(!Number.isFinite(scope.endsAt)||scope.endsAt<=now)) throw Error('Invalid expiry');
   const grant={userId,kind:'free',status:'active',startsAt:now,endsAt:scope.endsAt,language:scope.language,level:scope.level??null,course:scope.course??null};
   const id=await tx.insertGrant(grant);
   await tx.audit({actorId,userId,action:'grantFree',grantId:id,at:now});
   return id;
  });
 },
 async revoke(actorId,grantId) {
  return store.transaction(async tx=>{
   const actor=await tx.getUser(actorId),grant=await tx.getGrant(grantId);
   if(!grant||grant.kind!=='free'||!canManage(actor,await tx.getUser(grant.userId),'revoke')) throw Error('Forbidden');
   await tx.updateGrant(grantId,{status:'revoked'});
   await tx.audit({actorId,userId:grant.userId,action:'revokeFree',grantId,at:clock()});
  });
 }
 };
}
