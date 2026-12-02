const editType = 'academy_lesson_edit';

function validateEdit(lesson, input, origin) {
  const validText = (value, size) => typeof value === 'string' && value.trim() && value.length <= size;
  if (!validText(input?.title, 160) || !Array.isArray(input.blocks) || input.blocks.length !== lesson.blocks.length) return null;
  let image = '';
  if (input.image) {
    try {
      const url = new URL(input.image, origin);
      if (url.protocol !== 'https:' || url.username || url.password || url.href.length > 1000) return null;
      image = url.href;
    } catch {
      return null;
    }
  }
  if (typeof input.imageAlt !== 'string' || input.imageAlt.length > 240 || (image && !input.imageAlt.trim())) return null;
  const blocks = [];
  for (const [index, original] of lesson.blocks.entries()) {
    const edit = input.blocks[index];
    if (edit?.id !== original.id) return null;
    if (!original.spec) {
      if (!validText(edit.content, 5000)) return null;
      blocks.push({id:original.id, content:edit.content.trim()});
      continue;
    }
    if (!validText(edit.prompt, 1000) || !Array.isArray(edit.items) || !Array.isArray(edit.answers) ||
        !edit.items.length || edit.items.length > 20 || !edit.answers.length ||
        edit.items.some(item => !validText(item, 300)) ||
        edit.answers.some(answer => !edit.items.includes(answer)) ||
        typeof edit.hint !== 'string' || edit.hint.length > 1000) return null;
    blocks.push({id:original.id, prompt:edit.prompt.trim(), items:edit.items, answers:edit.answers, hint:edit.hint.trim()});
  }
  return {id:lesson.id, title:input.title.trim(), image, imageAlt:input.imageAlt.trim(), blocks};
}

export async function academyLessons(request, env, curriculum, helpers, admin) {
  const { json, readJson, isFirstParty } = helpers;
  const reply = (body, status) => json(request, env, body, status);
  const lessons = curriculum.lessons.filter(lesson => lesson.reviewStatus === 'approved' && lesson.published === true);
  if (request.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT id,body_json FROM site_content WHERE content_type=?')
      .bind(editType).all();
    const approved = new Set(lessons.map(lesson => lesson.id));
    const edits = results.filter(row => approved.has(row.id)).map(row => JSON.parse(row.body_json));
    return reply(admin ? {lessons, edits} : {edits});
  }
  if (request.method !== 'POST' || !admin || !isFirstParty(request)) return reply({message:'الطلب غير مسموح.'}, 403);
  const input = await readJson(request);
  const lesson = lessons.find(item => item.id === input?.id);
  if (!lesson) return reply({message:'الدرس غير متاح للتحرير.'}, 404);
  const edit = validateEdit(lesson, input, new URL(request.url).origin);
  if (!edit) return reply({message:'تحقق من الحقول والصورة والأسئلة. يجب أن تكون الإجابات ضمن الخيارات.'}, 400);
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO site_content (id,content_type,locale,title,body_json) VALUES (?,?,'ar',?,?)
      ON CONFLICT(id) DO UPDATE SET title=excluded.title,body_json=excluded.body_json,updated_at=CURRENT_TIMESTAMP
      WHERE site_content.content_type=excluded.content_type`).bind(lesson.id,editType,edit.title,JSON.stringify(edit)),
    env.DB.prepare(`INSERT INTO audit_log(id,actor_user_id,action,target_type,target_id)
      VALUES (?,?,'editAcademyLesson','lesson',?)`).bind(crypto.randomUUID(),admin.id,lesson.id)
  ]);
  return reply({edit});
}
