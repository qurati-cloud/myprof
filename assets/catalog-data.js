'use strict';

let catalogLoad;

window.loadMyProfCatalog = function loadMyProfCatalog() {
  if (catalogLoad) return catalogLoad;

  const base = fetch('data/catalog.json', {cache:'no-store'}).then(response => {
    if (!response.ok) throw Error('Cannot load catalog: ' + response.status);
    return response.json();
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(),2500);
  const published = fetch('https://myprof-ai-api.quraaty.workers.dev/api/catalog-edits', {
    signal:controller.signal
  }).then(response => response.ok ? response.json() : null).catch(() => null).finally(() => clearTimeout(timer));

  catalogLoad = Promise.all([base,published]).then(([catalog, update]) => {
    if (!Array.isArray(update?.edits)) return catalog;
    const byProduct = new Map();
    for (const edit of update.edits) {
      const id = edit.kind + '/' + edit.id;
      byProduct.set(id, {...byProduct.get(id),...edit.fields});
    }
    for (const kind of ['books','courses']) {
      catalog[kind] = (catalog[kind] || []).map(item => ({
        ...item,...byProduct.get(kind + '/' + item.id)
      }));
    }
    return catalog;
  }).catch(error => {
    catalogLoad = undefined;
    throw error;
  });
  return catalogLoad;
};
