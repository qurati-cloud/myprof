from pathlib import Path
import csv,io,json,re,shutil,zipfile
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
for name in ['preview.html','student.html','student.js','unit-assessment.js','translation-display.mjs','trial-report.mjs','lab.html','lab.js','exercises.html','exercises.js','index.html','studio.js','studio-unit.js','studio-lesson.js','review.js','curriculum.json','progress.mjs','language.js','beginner-help.js','beginner-level-help.js','beginner-content-help.js','adult-level2-help.js','adult-level3-help.js','adult-level4-help.js','adult-level5-help.js','adult-level6-help.js','child-help.js','audio-editor.mjs','reading-practice.js','reading-finish.js','reading-attempt.js','recall.mjs','recall.html','speech.js','voice.js','tutor.js','app-skin.css','foundation.mjs','recordings.mjs','recording-scripts-ar.csv','ui.css','ui.js','meet.html','meet.js','peer.mjs','games.html','games.css','lesson-games.css','games.mjs','games-arena.js','tasrif.mjs','manifest.webmanifest','student-sw.js','offline.html']:
    shutil.copy2(root/'academy'/name,academy/name)
assert (academy/'preview.html').is_file()
# The installable learner app needs its manifest, service worker and offline page.
for required in ['manifest.webmanifest','student-sw.js','offline.html']:
    assert (academy/required).is_file(), required
# Fail the deploy build when an Academy entry point imports a module that is
# not included in the published static site. Without this check, browsers
# reject the entire student module graph and leave the lesson list blank.
module_sources = [academy/'student.js', academy/'studio.js', academy/'lab.js', academy/'exercises.js', academy/'meet.js', academy/'review.js', academy/'games-arena.js', academy/'games.mjs']
for source in module_sources:
    for imported in re.findall(r'''(?:from\s*|import\s*)["'](\./[^"']+)["']''', source.read_text(encoding='utf-8')):
        target = academy/imported.split('?', 1)[0].removeprefix('./')
        if not (academy/target).is_file():
            raise FileNotFoundError(f'{source.name} imports unpublished Academy module: {target}')
with (academy/'recording-scripts-ar.csv').open(encoding='utf-8-sig',newline='') as source:
    columns, *rows = csv.reader(source)
expected_recordings = {row[0] for row in rows}
recording_parts = sorted((root/'academy'/'recording-bundles').glob('ar-v1-*.part'))
with zipfile.ZipFile(io.BytesIO(b''.join(part.read_bytes() for part in recording_parts))) as recording_archive:
    published_recordings = recording_archive.namelist()
    if len(set(published_recordings)) != len(published_recordings):
        raise ValueError('Duplicate synthesized recording filename')
    audio_dir = academy/'audio-synth-v1'
    audio_dir.mkdir()
    for filename in published_recordings:
        if filename not in expected_recordings or not re.fullmatch(r'[a-z][0-9]{3,8}-[mf]\.mp3', filename):
            raise ValueError('Unexpected synthesized recording: '+filename)
        (audio_dir/filename).write_bytes(recording_archive.read(filename))
    (audio_dir/'files.json').write_text(json.dumps(published_recordings),encoding='utf-8')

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
