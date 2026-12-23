"""Turn Book 4 (أُعْرِبُ وَأَبْنِي) into the academy's adult level 4.

Built on level 3 (books/adult3/to_site.py, reused here): each of the book's 14 units becomes
four lessons — (1) text and vocabulary with the dialogue, (2) grammar, parsing and both morphology
topics, (3) reading, spelling, vocalising an unvocalised text and writing, (4) the literary text
(poem or prose) with its appreciation board and questions — and the unit's self-test pages close the
fourth lesson. Book 4 has one dialogue per unit, so level 3's second dialogue is dropped.

    python3 books/adult4/to_site.py        # rewrites academy/curriculum.json in place
"""
import importlib.util
import json
import random
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent)]
from adult4.data import U  # noqa: E402

spec = importlib.util.spec_from_file_location('l3site', HERE.parent / 'adult3' / 'to_site.py')
L3 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(L3)
T = L3.T

CURRICULUM = T.CURRICULUM
SOURCE = ('سُلَّمُ الْعَرَبِيَّةِ، الْكِتَابُ الرَّابِعُ «أُعْرِبُ وَأَبْنِي»، الْوَحْدَةُ {n}: '
          'نُصُوصٌ وَتَدْرِيبَاتٌ مُؤَلَّفَةٌ لِلْأَكَادِيمِيَّةِ، وَأَبْيَاتٌ مُخْتَارَةٌ مِنْ شُعَرَاءِ الْعَرَبِ.')
MARKS = re.compile('[\u064b-\u0652\u0670]')
TAGS = re.compile(r'<[^>]+>')
IRAB4 = 'الْعَلَامَةُ الْمُقَدَّرَةُ: لِلتَّعَذُّرِ فِي الْمَقْصُورِ، وَلِلثِّقَلِ فِي الْمَنْقُوصِ؛ وَالْجُمْلَةُ تُعْرَبُ فِي مَحَلِّهَا.'


def unit_lessons(site_n, book_n, u):
    v = dict(u)
    v['d2'] = u['d1']  # level 3 builds a second dialogue; Book 4 has one, removed below
    (l1, l2, l3), a = L3.unit_lessons(site_n, book_n, v)
    old, new = f'ar-adult-03-u{site_n:02d}', f'ar-adult-04-u{site_n:02d}'
    rng = random.Random(f'book4-{book_n}')
    for l in (l1, l2, l3):
        l['id'] = l['id'].replace(old, new)
        l['level'] = 4
        l['publication'] = 'book4'
        l['sources'] = SOURCE.format(n=book_n)
    l1['blocks'] = [b for b in l1['blocks'] if b['id'] != 'dialogue2']
    a['id'] = new
    a['level'] = 4
    for stage in ('baseline', 'exit'):
        for q in a[stage]:
            q['lessonId'] = q['lessonId'].replace(old, new)

    # one-word transformations cannot be rebuilt from tiles: ask them as a choice among the unit's answers
    tr_answers = [d for _, d in u['transform'][1]]
    for i, b in enumerate(l2['blocks']):
        if b.get('type') == 'sentenceComposition' and len(b['spec']['items']) < 2:
            ans = b['spec']['answers'][0]
            q = T.quiz(b['id'], b['spec']['prompt'], T.opts(ans, tr_answers, rng), ans, b['skill'])
            q['hint'] = b.get('hint', '')
            l2['blocks'][i] = q

    # lesson 2: the fourth parsing step (estimated and positional case), then the second morphology topic
    steps = next(b for b in l2['blocks'] if b['id'] == 'irab-steps')
    steps['lines'].append(IRAB4)
    steps['content'] += ' ' + IRAB4
    s2 = u['sarf2']
    s2_title, s2_ex, s2_items = s2['t']
    at = next(i for i, b in enumerate(l2['blocks']) if b['id'] == 'sarf-game') + 1
    l2['blocks'][at:at] = [
        T.board('sarf2', s2['head'], s2['rule']),
        {'id': 'sarf2-game', 'type': 'game', 'skill': 'الصرف',
         'spec': {'type': 'memory', 'title': T.plain(s2_title),
                  'instructions': 'اقلب بطاقتين: الأصل وصورته الجديدة.', 'pairs': [[x, y] for x, y in [s2_ex] + list(s2_items)][:6]}}]
    l2['objectives'].append(f'أن يصوغ: {T.plain(s2["head"])}.')

    # lesson 3: vocalise the unvocalised text, and the genre board is a «فن» board
    t2_title, paras2, _pics = u['text2']
    at = next(i for i, b in enumerate(l3['blocks']) if b['id'] == 'spelling')
    l3['blocks'].insert(at, {'id': 'vocalize', 'type': 'handwriting', 'skill': 'الضبط',
                             'content': 'اِقْرَأِ النَّصَّ غَيْرَ الْمَشْكُولِ، ثُمَّ اكْتُبْهُ مَضْبُوطَ الْأَوَاخِرِ: ' + MARKS.sub('', paras2[0]),
                             'model': paras2[0]})
    style = next(b for b in l3['blocks'] if b['id'] == 'style')
    style['title'] = style['title'].replace('أَتَعَرَّفُ الْأُسْلُوبَ', 'أَتَعَرَّفُ الْفَنَّ')
    style['content'] = style['content'].replace('أَتَعَرَّفُ الْأُسْلُوبَ', 'أَتَعَرَّفُ الْفَنَّ')
    l3['objectives'].append('أن يقرأ نصًّا غير مشكول، ويضبط أواخر كلماته بحسب إعرابها.')
    # the unit's self-test pages move to the last lesson (scripts/unit_checks.py adds them there)
    l3['blocks'] = [b for b in l3['blocks'] if not str(b.get('id', '')).startswith('check')]

    # lesson 4: literature
    ad = u['adab']
    if ad['kind'] == 'poem':
        paras = [f'{s} … {j}' for s, j in ad['body']]
    else:
        paras = [TAGS.sub('', p) for p in ad['body']]
    b4 = [{'id': 'read', 'type': 'reading', 'title': ad['title'], 'paragraphs': paras, 'content': ' '.join(paras)},
          T.board('who', 'صَاحِبُ النَّصِّ', [ad['who']])]
    if ad['prose']:
        b4.append(T.board('meaning', 'الْمَعْنَى بِلُغَةِ النَّثْرِ', [ad['prose']]))
    b4.append(T.board('taste', 'أَتَذَوَّقُ', ad['notes']))
    answers = [x for _, x in ad['qa']]
    for i, (q, x) in enumerate(ad['qa'], 1):
        b4.append(T.quiz(f'adab{i}', q, T.opts(x, answers, rng), x, 'التذوق الأدبي'))
    b4.append({'id': 'recite', 'type': 'freeExpression',
               'content': 'أَلْقِ النَّصَّ بِصَوْتٍ عَالٍ إِلْقَاءً مُعَبِّرًا، ثُمَّ قُلْ: مَا أَجْمَلُ صُورَةٍ فِيهِ؟ وَلِمَاذَا؟'})
    mem = [paras[0]]
    l4 = T.lesson(new, site_n, 4, ad['title'], u['title'],
                  ['أن يقرأ المتعلم النص الأدبي قراءة معبرة، ويفهمه.', 'أن يتذوق صوره، ويعرف فنه وصاحبه.'], b4, mem)
    l4.update(level=4, publication='book4', sources=SOURCE.format(n=book_n))
    return [l1, l2, l3, l4], a


def build():
    lessons, assessments = [], []
    for site_n, book_n in enumerate(sorted(U), 1):
        ls, a = unit_lessons(site_n, book_n, U[book_n])
        lessons += ls
        assessments.append(a)
    return lessons, assessments


def main():
    cur = json.loads(CURRICULUM.read_text())
    lessons, assessments = build()
    keep = [l for l in cur['lessons'] if not (l['track'] == 'adult' and l['level'] == 4)]
    at = max(i for i, l in enumerate(keep) if l['track'] == 'adult' and l['level'] == 3) + 1
    cur['lessons'] = keep[:at] + lessons + keep[at:]
    cur['unitAssessments'] = [a for a in cur['unitAssessments']
                              if not (a['track'] == 'adult' and a['level'] == 4)] + assessments
    CURRICULUM.write_text(json.dumps(cur, ensure_ascii=False, indent=2) + '\n')
    import runpy
    runpy.run_path(str(HERE.parent.parent / 'scripts' / 'unit_checks.py'), run_name='__main__')
    print(len(lessons), 'lessons,', len(assessments), 'assessments,',
          sum(len(l['blocks']) for l in lessons), 'activities')


if __name__ == '__main__':
    main()
