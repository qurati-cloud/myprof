from pathlib import Path
import csv,json,shutil
root=Path(__file__).resolve().parent.parent
out=root/'_site'
if out.exists(): shutil.rmtree(out)
out.mkdir()
for name in ['index.html','app.css','app.js','manifest.webmanifest','sw.js']:
    shutil.copy2(root/name,out/name)
shutil.copytree(root/'assets',out/'assets')
# Publish only the public academy preview assets, never tests or private drafts.
academy=out/'academy'
academy.mkdir()
for name in ['preview.html','student.html','student.js','unit-assessment.js','trial-report.mjs','lab.html','lab.js','exercises.html','exercises.js','index.html','studio.js','studio-unit.js','studio-lesson.js','review.js','curriculum.json','progress.mjs','language.js','beginner-help.js','reading-practice.js','reading-finish.js','recall.mjs','recall.html','speech.js','foundation.mjs','recordings.mjs','recording-scripts-ar.csv','ui.css','ui.js','meet.html','meet.js','peer.mjs']:
    shutil.copy2(root/'academy'/name,academy/name)
assert (academy/'preview.html').is_file()
with (academy/'recording-scripts-ar.csv').open(encoding='utf-8-sig',newline='') as source:
    columns, *rows = csv.reader(source)
for track in ('adult','child'):
    with (academy/f'recording-scripts-ar-{track}.csv').open('w',encoding='utf-8-sig',newline='') as target:
        writer=csv.writer(target,lineterminator='\n')
        writer.writerow(columns)
        for filename,voice,text,usage in rows:
            references=[ref for ref in usage.split('؛ ') if ref.startswith(f'ar-{track}-')]
            if references:
                writer.writerow([filename,voice,text,'؛ '.join(references)])
# The public /admin/ path only redirects to the authenticated Worker.
# No administrator forms or credentials are hosted in GitHub Pages.
shutil.copytree(root/'admin',out/'admin')
if (root/'CNAME').exists(): shutil.copy2(root/'CNAME',out/'CNAME')
def data(path):return json.loads((root/path).read_text(encoding='utf8'))
def items(folder):
    found=[]
    for f in (root/'content'/folder).glob('*.json'):
        obj=data(f.relative_to(root))
        if isinstance(obj,dict) and obj.get('published',True):
            obj['id']=f.stem
            found.append(obj)
    return sorted(found,key=lambda item:(item.get('order',999),item.get('title_en','')))
catalog={'settings':data('content/site.json'),'texts':{l:data('content/texts/'+l+'.json') for l in ('ar','en','fr')},'courses':items('courses'),'books':items('books')}
(out/'data').mkdir()
(out/'data/catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2),encoding='utf8')
(out/'.nojekyll').touch()
print('Build OK:',len(catalog['courses']),'courses,',len(catalog['books']),'books')
