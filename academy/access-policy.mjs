// Pure authorization policy. Invoke on the server with verified identity and stored grants.
// Never trust roles, grants or timestamps supplied by a browser.
export function canManage(actor, target, action) {
  if (!actor || actor.disabled || !target || target.role === 'owner') return false;
  if (actor.role === 'owner') return ['invite','edit','suspend','grant','revoke','assignRole'].includes(action);
  return actor.role === 'admin' && actor.permissions?.includes(action) &&
    ['student','parent','teacher'].includes(target.role) && action !== 'assignRole';
}
export function canEdit(actor, language, section, action='edit') {
  if (!actor || actor.disabled) return false;
  if (actor.role === 'owner') return true;
  return ['admin','editor'].includes(actor.role) && (actor.scopes||[]).some(s=>
    (s.language==='*'||s.language===language) && (s.section==='*'||s.section===section) &&
    Array.isArray(s.actions) && s.actions.includes(action));
}
export function hasAccess(account, grants, resource, now=Date.now()) {
  if (!account || account.disabled || !account.verified || !resource || !Number.isFinite(now)) return false;
  return (grants||[]).some(g=>g.userId===account.id && g.status==='active' &&
    ['trial','free','paid'].includes(g.kind) && Number.isFinite(g.startsAt) && g.startsAt<=now &&
    ((g.kind==='free'&&g.endsAt===null)||(Number.isFinite(g.endsAt)&&now<g.endsAt)) &&
    (g.language==='*'||g.language===resource.language) &&
    (g.level===null||g.level===resource.level) &&
    (g.course===null||g.course===resource.course));
}
export function trialGrant(userId, now, days=3) {
  if (!userId || !Number.isFinite(now)||!Number.isInteger(days)||days<1||days>30) throw Error('Invalid trial');
  return {userId,kind:'trial',status:'active',startsAt:now,endsAt:now+days*86400000,language:'*',level:null,course:null};
}
