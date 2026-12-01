import test from 'node:test';import assert from 'node:assert/strict';import{canManage,canEdit,hasAccess,trialGrant}from './access-policy.mjs';
const owner={role:'owner'},student={id:'s',role:'student',verified:true},resource={language:'ar',level:1,course:'reading'};
test('owner protected',()=>assert.equal(canManage(owner,owner,'assignRole'),false));
test('student cannot grant access',()=>assert.equal(canManage(student,student,'grant'),false));
test('editor scope does not imply publish',()=>{const e={role:'editor',scopes:[{language:'ar',section:'lessons',actions:['edit']}]};assert.equal(canEdit(e,'ar','lessons'),true);assert.equal(canEdit(e,'fr','lessons'),false);assert.equal(canEdit(e,'ar','lessons','publish'),false)});
test('trial expires exactly at boundary',()=>{const g=trialGrant('s',0);assert.equal(hasAccess(student,[g],resource,1),true);assert.equal(hasAccess(student,[g],resource,g.endsAt),false)});
test('free grant scope and identity',()=>{const g={...trialGrant('s',0),kind:'free',endsAt:null,language:'ar'};assert.equal(hasAccess(student,[g],resource,1),true);assert.equal(hasAccess(student,[g],{...resource,language:'fr'},1),false);assert.equal(hasAccess({...student,id:'other'},[g],resource,1),false)});
