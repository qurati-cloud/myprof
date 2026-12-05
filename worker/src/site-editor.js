const contentType = 'public_site_edit';
const translationType = 'public_site_translation_state';
const images = new Set(['logo', 'hero_image']);
const translationTargets = {en:'en',fr:'fr'};
const dailyTranslationBudget = 3000;

function splitTranslationText(text, maximum=400) {
  const chars=[...text],parts=[];
  for(let offset=0;offset<chars.length;) {
    let end=Math.min(chars.length,offset+maximum);
    if(end<chars.length) {
      const boundary=chars.slice(offset,end).findLastIndex(char=>/[\s،؛.!?؟\n]/u.test(char));
      if(boundary>maximum*.55) end=offset+boundary+1;
    }
    parts.push(chars.slice(offset,end).join(''));
    offset=end;
  }
  return parts;
}

export async function translateText(env, text, targetLanguage) {
  const chunks=splitTranslationText(text);
  const output=[];
  for(let offset=0;offset<chunks.length;offset+=4) {
    const results=await Promise.all(chunks.slice(offset,offset+4).map(async chunk=>{
      const leading=chunk.match(/^\s*/u)?.[0]||'';
      const trailing=chunk.match(/\s*$/u)?.[0]||'';
      const core=chunk.slice(leading.length,chunk.length-trailing.length);
      if(!core)return chunk;
      const result=await env.AI.run('@cf/meta/m2m100-1.2b',{
        text:core,source_lang:'ar',target_lang:targetLanguage
      });
      const translated=result?.translated_text;
      if(typeof translated!=='string'||!translated.trim())throw Error('Empty translation');
      return leading+translated.trim()+trailing;
    }));
    output.push(...results);
  }
  return output.join('');
}

export async function reserveTranslationBudget(db, admin, key, neurons) {
  const result=await db.prepare(`INSERT INTO audit_log(id,actor_user_id,action,target_type,target_id)
    SELECT ?,?,'autoTranslateSiteField','site_translation_budget',?
    WHERE COALESCE((SELECT SUM(CAST(target_id AS INTEGER)) FROM audit_log
      WHERE action='autoTranslateSiteField' AND target_type='site_translation_budget'
      AND created_at>=datetime('now','start of day')),0)+? <= ?`)
    .bind(crypto.randomUUID(),admin.id,String(neurons),neurons,dailyTranslationBudget).run();
  return result.meta?.changes===1;
}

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
  const translations = {};
  if (locale === 'ar') {
    const current = await env.DB.prepare('SELECT body_json FROM site_content WHERE content_type=? AND locale IN (?,?)')
      .bind(translationType,'en','fr').all();
    for (const row of current.results) {
      const saved=JSON.parse(row.body_json);
      if(saved.key===key && saved.value==='manual') state[saved.locale]='manual';
    }
    const targets=Object.keys(translationTargets).filter(targetLocale=>state[targetLocale]!=='manual');
    let budgetReserved=false;
    if(targets.length&&env.AI) {
      const chunks=splitTranslationText(edit.value);
      const estimate=Math.ceil((edit.value.length*.12+chunks.length*8)*targets.length);
      try { budgetReserved=await reserveTranslationBudget(env.DB,admin,key,estimate); }
      catch { budgetReserved=false; }
    }
    for(const targetLocale of targets) {
      const stateId='public-site-state:'+targetLocale+':'+key;
      let value='needs_translation';
      if(env.AI&&budgetReserved) {
        try {
          const translated=await translateText(env,edit.value,translationTargets[targetLocale]);
          translations[targetLocale]=translated;
          value='auto';
          const translatedId='public-site:'+targetLocale+':'+key;
          statements.push(env.DB.prepare(`INSERT INTO site_content (id,content_type,locale,title,body_json) VALUES (?,?,?,?,?)
            ON CONFLICT(id) DO UPDATE SET body_json=excluded.body_json,updated_at=CURRENT_TIMESTAMP
            WHERE site_content.content_type=excluded.content_type`)
            .bind(translatedId,contentType,targetLocale,key,JSON.stringify({locale:targetLocale,key,value:translated,sourceValue:edit.value})));
        } catch { value='needs_translation'; }
      }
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
  const pending=Object.entries(state).filter(([,value])=>value==='needs_translation').map(([target])=>target==='en'?'الإنجليزية':'الفرنسية');
  const translationMessage=locale!=='ar'?'حُفظ هذا التعديل لهذه اللغة وحدها.':
    pending.length?'حُفظ النص العربي. تعذر تحديث '+pending.join(' و')+'؛ ما زالت بحاجة إلى ترجمة.':
    Object.values(state).some(value=>value==='auto')?'حُفظ النص العربي وحُدّثت الترجمات آليًا؛ راجعها قبل اعتمادها.':'حُفظ النص العربي؛ احتُفظ بالترجمات اليدوية كما هي.';
  return reply({edit,translations,translationStatus:state,translationMessage});
}
