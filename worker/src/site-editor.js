const contentType = 'public_site_edit';
const translationType = 'public_site_translation_state';
const images = new Set(['logo', 'hero_image']);

export async function editPublicSite(request, env, base, {json, readJson, isFirstParty}, admin) {
  const reply = (body, status) => json(request, env, body, status);
  if (request.method === 'GET') {
    const {results} = await env.DB.prepare('SELECT content_type,body_json FROM site_content WHERE content_type IN (?,?)')
      .bind(contentType,translationType).all();
    const texts = {ar:{}, en:{}, fr:{}};
    const settings = {};
    const translationStatus = {en:{},fr:{}};
    for (const row of results) {
      const {locale, key, value} = JSON.parse(row.body_json);
      if (row.content_type === translationType && Object.hasOwn(translationStatus,locale)) {
        translationStatus[locale][key]=value;
        continue;
      }
      if (locale === 'images' && images.has(key)) settings[key] = value;
      else if (Object.hasOwn(texts, locale) && Object.hasOwn(base.texts[locale], key)) texts[locale][key] = value;
    }
    return reply(admin ? {texts, settings, translationStatus, defaults:base} : {texts, settings});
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
  const statements = [
    env.DB.prepare(`INSERT INTO site_content (id,content_type,locale,title,body_json) VALUES (?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET body_json=excluded.body_json,updated_at=CURRENT_TIMESTAMP
      WHERE site_content.content_type=excluded.content_type`)
      .bind(id,contentType,locale,key,JSON.stringify(edit)),
    env.DB.prepare(`INSERT INTO audit_log(id,actor_user_id,action,target_type,target_id)
      VALUES (?,?,'editPublicSite','site_field',?)`).bind(crypto.randomUUID(),admin.id,id)
  ];
  const state = {};
  if (locale === 'ar') {
    const current = await env.DB.prepare('SELECT body_json FROM site_content WHERE content_type=? AND locale IN (?,?)')
      .bind(translationType,'en','fr').all();
    for (const row of current.results) {
      const saved=JSON.parse(row.body_json);
      if(saved.key===key && saved.value==='manual') state[saved.locale]='manual';
    }
    for(const targetLocale of ['en','fr']) {
      if(state[targetLocale]==='manual') continue;
      const stateId='public-site-state:'+targetLocale+':'+key;
      const value='needs_translation';
      statements.push(env.DB.prepare(`INSERT INTO site_content (id,content_type,locale,title,body_json) VALUES (?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET body_json=excluded.body_json,updated_at=CURRENT_TIMESTAMP
        WHERE site_content.content_type=excluded.content_type`)
        .bind(stateId,translationType,targetLocale,key,JSON.stringify({locale:targetLocale,key,value,sourceValue:edit.value})));
      state[targetLocale]=value;
    }
  } else if (locale === 'en' || locale === 'fr') {
    const stateId='public-site-state:'+locale+':'+key;
    const value='manual';
    statements.push(env.DB.prepare(`INSERT INTO site_content (id,content_type,locale,title,body_json) VALUES (?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET body_json=excluded.body_json,updated_at=CURRENT_TIMESTAMP
      WHERE site_content.content_type=excluded.content_type`)
      .bind(stateId,translationType,locale,key,JSON.stringify({locale,key,value})));
    state[locale]=value;
  }
  await env.DB.batch(statements);
  return reply({edit,translationStatus:state,translationMessage:locale==='ar'?'تغيّر النص العربي؛ الترجمات التي لم تُعدّل يدويًا تحتاج إلى ترجمة جديدة.':'حُفظ هذا التعديل لهذه اللغة وحدها.'});
}
