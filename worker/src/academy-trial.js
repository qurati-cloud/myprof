const day = 24 * 60 * 60 * 1000;
const eligibleRoles = new Set(['student', 'parent']);

export function trialIsPublished(plan, curriculum) {
  return plan.status === 'approved' && plan.targetLanguage === 'ar' &&
    Number.isInteger(plan.days) && plan.days > 0 && plan.days <= 30 &&
    plan.tracks.length > 0 && plan.tracks.every(track =>
      curriculum.lessons.some(lesson => lesson.track === track && lesson.level === 1 && lesson.unitNumber === 1 &&
        lesson.reviewStatus === 'approved' && lesson.published === true && lesson.trialEligible === true) &&
      curriculum.unitAssessments?.some(unit => unit.track === track && unit.level === 1 && unit.unitNumber === 1 &&
        unit.baseline?.length > 0 && unit.baseline.length === unit.exit?.length));
}

export async function trialStatus(db, member, now, plan, available) {
  const grant = await db.prepare(`SELECT status, starts_at, ends_at FROM academy_grants
    WHERE user_id=? AND kind='trial'`).bind(member.id).first();
  if (grant) {
    const active = grant.status === 'active' && grant.starts_at <= now && now < grant.ends_at;
    return {state:active ? 'active' : 'ended', endsAt:grant.ends_at, days:plan.days};
  }
  if (member.trial_started_at != null) return {state:'ended', endsAt:null, days:plan.days};
  return {state:available && eligibleRoles.has(member.role) ? 'eligible' : 'unavailable',
    endsAt:null, days:plan.days};
}

export async function startAcademyTrial(db, sessionHash, now, plan) {
  const id = crypto.randomUUID();
  const endsAt = now + plan.days * day;
  const result = await db.batch([
    db.prepare(`INSERT INTO academy_grants(id,user_id,kind,status,starts_at,ends_at,language,level)
      SELECT ?,u.id,'trial','active',?,?,?,1
      FROM academy_sessions s JOIN academy_users u ON u.id=s.user_id
      WHERE s.token_hash=? AND s.expires_at>? AND u.disabled=0 AND u.verified=1
      AND u.role IN ('student','parent') AND u.trial_started_at IS NULL
      ON CONFLICT DO NOTHING`).bind(id, now, endsAt, plan.targetLanguage, sessionHash, now),
    db.prepare(`UPDATE academy_users SET trial_started_at=?
      WHERE id=(SELECT user_id FROM academy_grants WHERE id=?)`).bind(now,id),
    db.prepare(`INSERT INTO academy_audit(id,actor_id,user_id,action,grant_id,at)
      SELECT ?,user_id,user_id,'startTrial',id,? FROM academy_grants WHERE id=?`)
      .bind(crypto.randomUUID(),now,id)
  ]);
  return result[0].meta.changes ? {state:'active', endsAt, days:plan.days} : null;
}
