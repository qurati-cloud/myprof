const contentType = 'public_site_edit';
const images = new Set(['logo', 'hero_image']);

export async function editPublicSite(request, env, base, {json, readJson, isFirstParty}, admin) {
  const reply = (body, status) => json(request, env, body, status);
  if (request.method === 'GET') {
    const {results} = await env.DB.prepare('SELECT body_json FROM site_content WHERE content_type=?')
      .bind(contentType).all();
    const texts = {ar:{}, en:{}, fr:{}};
    const settings = {};
    for (const row of results) {
      const {locale, key, value} = JSON.parse(row.body_json);
      if (locale === 'images' && images.has(key)) settings[key] = value;
      else if (Object.hasOwn(texts, locale) && Object.hasOwn(base.texts[locale], key)) texts[locale][key] = value;
    }
    return reply(admin ? {texts, settings, defaults:base} : {texts, settings});
  }

  if (request.method !== 'POST' || !admin || !isFirstParty(request)) return reply({message:'الطلب غير مسموح.'}, 403);
  const body = await readJson(request);
  if (!body || typeof body.key !== 'string' || typeof body.locale !== 'string' || typeof body.value !== 'string') {
    return reply({message:'الحقول المرسلة غير صالحة.'}, 400);
  }
  const {key, locale} = body;
  let value = body.value.trim();
  if (locale === 'images' && images.has(key)) {
    if (value) {
      try {
        const url = new URL(value, env.APP_ORIGIN || 'https://myprof.ca');
        if (url.protocol !== 'https:' || url.username || url.password || url.href.length > 1000) throw Error();
        value = url.href;
      } catch {
        return reply({message:'اختر رابط صورة صالحًا يبدأ بـ HTTPS.'}, 400);
      }
    } else if (key === 'logo') {
      return reply({message:'مطلوب شعار للموقع.'}, 400);
    }
  } else if (!Object.hasOwn(base.texts, locale) || !Object.hasOwn(base.texts[locale], key) ||
             !value || value.length > 12000) {
    return reply({message:'اختر حقلًا معروفًا وأدخل نصّه.'}, 400);
  }

  const id = 'public-site:' + locale + ':' + key;
  const edit = {locale, key, value};
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO site_content (id,content_type,locale,title,body_json) VALUES (?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET body_json=excluded.body_json,updated_at=CURRENT_TIMESTAMP
      WHERE site_content.content_type=excluded.content_type`)
      .bind(id,contentType,locale,key,JSON.stringify(edit)),
    env.DB.prepare(`INSERT INTO audit_log(id,actor_user_id,action,target_type,target_id)
      VALUES (?,?,'editPublicSite','site_field',?)`).bind(crypto.randomUUID(),admin.id,id)
  ]);
  return reply({edit});
}
