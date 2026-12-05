import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const locales=['ar','en','fr'];
const root=new URL('../',import.meta.url);
const copyKeys=[
  'brand','tagline','meta_description','academy_name','product_details','product_back','product_start',
  'nav_label','mobile_nav_label','close','social_pending','catalog_books','catalog_courses','catalog_books_sub',
  'catalog_courses_sub','catalog_product_details','catalog_product_start','catalog_back','catalog_home',
  'catalog_content_language','catalog_empty_books','catalog_empty_courses','catalog_no_link','catalog_search',
  'catalog_not_found','catalog_all','contact_sending','contact_sent','contact_failed','contact_delivery_missing',
  'contact_submit','contact_mail_notice'
];
const readJson=async file=>JSON.parse(await readFile(new URL(file,root),'utf8'));

test('public site copy is present in every supported site locale',async()=>{
  const dictionaries=Object.fromEntries(await Promise.all(locales.map(async locale=>[
    locale,await readJson(`content/texts/${locale}.json`)
  ])));
  for(const key of copyKeys){
    for(const locale of locales){
      assert.equal(typeof dictionaries[locale][key],'string',`${locale}.${key} must exist`);
      assert.ok(dictionaries[locale][key].trim(),`${locale}.${key} must not be blank`);
    }
  }
});

test('literal keys referenced by the public page exist in all locales',async()=>{
  const [html,catalog,contact,app]=await Promise.all([
    readFile(new URL('../index.html',import.meta.url),'utf8'),
    readFile(new URL('../assets/catalog-pages.js',import.meta.url),'utf8'),
    readFile(new URL('../assets/direct-contact.js',import.meta.url),'utf8'),
    readFile(new URL('../app.js',import.meta.url),'utf8')
  ]);
  const referenced=new Set([
    ...[...html.matchAll(/data-(?:text|aria-label|image-alt)="([^"]+)"/g)].map(match=>match[1]),
    ...[...catalog.matchAll(/:'(catalog_[a-z_]+|price)'/g)].map(match=>match[1]),
    ...[...contact.matchAll(/:'(contact_[a-z_]+)'/g)].map(match=>match[1]),
    'brand','tagline','meta_description','product_details','product_back','product_start','social_pending'
  ]);
  const dictionaries=Object.fromEntries(await Promise.all(locales.map(async locale=>[
    locale,await readJson(`content/texts/${locale}.json`)
  ])));
  for(const key of referenced)for(const locale of locales)
    assert.ok(dictionaries[locale][key],`${locale}.${key} is referenced but missing`);
  assert.match(app,/data-aria-label/);
});
