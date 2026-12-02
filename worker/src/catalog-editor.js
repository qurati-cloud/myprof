const catalogType = 'published_catalog_edit';
const kinds = ['books', 'courses'];
const locales = ['ar', 'en', 'fr'];
const textLimits = {title:180, description:800, details:12000, button:100};

export async function readCatalogEdits(db) {
  const {results} = await db.prepare('SELECT body_json FROM site_content WHERE content_type=?')
    .bind(catalogType).all();
  return results.map(row => JSON.parse(row.body_json));
}

function mergeCatalogEdits(catalog, edits) {
  return Object.fromEntries(kinds.map(kind => [kind, (catalog[kind] || []).map(item => {
    const matching = edits.filter(edit => edit.kind === kind && edit.id === item.id);
    const fields = Object.assign({}, ...matching.map(edit => edit.fields));
    return {...item,...fields};
  })]));
}

export async function adminPublishedCatalog(request, env, helpers, admin) {
  const { json, readJson, isFirstParty } = helpers;
  const reply = (payload,status) => json(request,env,payload,status);
  if (!admin || (request.method !== 'GET' && (request.method !== 'POST' || !isFirstParty(request)))) {
    return reply({message:'الطلب غير مسموح.'},403);
  }
  const response = await fetch('https://myprof.ca/data/catalog.json',{cf:{cacheTtl:120}});
  if (!response.ok) return reply({message:'تعذر تحميل كتالوج الموقع.'},502);
  const catalog = await response.json();
  if (request.method === 'GET') {
    const edits = await readCatalogEdits(env.DB);
    return reply({success:true,...mergeCatalogEdits(catalog,edits)});
  }

  const body = await readJson(request);
  const {kind,id,locale} = body || {};
  if (!kinds.includes(kind) || !locales.includes(locale) || typeof id !== 'string' ||
      !(catalog[kind] || []).some(item => item.id === id)) {
    return reply({message:'اختر كتابًا أو دورة منشورة ولغة صالحة.'},400);
  }
  const fields = {};
  for (const [key, maximum] of Object.entries(textLimits)) {
    const value = body[key];
    if (typeof value !== 'string' || value.length > maximum || (key === 'title' && !value.trim())) {
      return reply({message:'أدخل عنوانًا، وتحقق من أطوال حقول النص.'},400);
    }
    fields[key + '_' + locale] = value.trim();
  }
  if (typeof body.image !== 'string' || body.image.length > 1000) {
    return reply({message:'رابط الغلاف غير صالح.'},400);
  }
  let image = '';
  if (body.image.trim()) {
    try {
      const url = new URL(body.image, 'https://myprof.ca');
      if (url.protocol !== 'https:' || url.username || url.password || url.href.length > 1000) throw Error();
      image = url.href;
    } catch {
      return reply({message:'اختر غلافًا من المكتبة أو أدخل رابط HTTPS.'},400);
    }
  }
  fields['image_' + locale] = image;
  const edit = {kind,id,locale,fields};
  const rowId = 'catalog:' + kind + ':' + id + ':' + locale;
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO site_content (id,content_type,locale,title,body_json) VALUES (?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET title=excluded.title,body_json=excluded.body_json,updated_at=CURRENT_TIMESTAMP
      WHERE site_content.content_type=excluded.content_type`)
      .bind(rowId,catalogType,locale,fields['title_' + locale],JSON.stringify(edit)),
    env.DB.prepare(`INSERT INTO audit_log(id,actor_user_id,action,target_type,target_id)
      VALUES (?,?,'editPublishedCatalog','catalog',?)`).bind(crypto.randomUUID(),admin.id,rowId)
  ]);
  return reply({edit});
}
