"""Turn Book 3 (أُعَبِّرُ وَأَفْهَمُ) into the academy's adult level 3.

Same shape as level 2 (books/adult2/to_site.py, reused here): each of the book's 14 units becomes
three lessons (text and vocabulary; grammar, parsing and morphology; reading, spelling and writing)
plus a comprehension unit assessment. Level 3 adds parsing exercises (the unit's iʿrab items, with
the other items of the unit as distractors), the parsing steps board, and the unit's writing-style board.

    python3 books/adult3/to_site.py        # rewrites academy/curriculum.json in place
"""
import importlib.util
import json
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent)]
from adult3.data import U  # noqa: E402

spec = importlib.util.spec_from_file_location('l2site', HERE.parent / 'adult2' / 'to_site.py')
T = importlib.util.module_from_spec(spec)
spec.loader.exec_module(T)

CURRICULUM = T.CURRICULUM
SOURCE = ('سُلَّمُ الْعَرَبِيَّةِ، الْكِتَابُ الثَّالِثُ «أُعَبِّرُ وَأَفْهَمُ»، الْوَحْدَةُ {n}: '
          'نُصُوصٌ وَتَدْرِيبَاتٌ مُؤَلَّفَةٌ لِلْأَكَادِيمِيَّةِ.')
IRAB_STEPS = ['الْمَوْقِعُ: مَا وَظِيفَةُ الْكَلِمَةِ فِي الْجُمْلَةِ؟',
              'الْحُكْمُ: مَرْفُوعٌ، أَوْ مَنْصُوبٌ، أَوْ مَجْرُورٌ، أَوْ مَجْزُومٌ.',
              'الْعَلَامَةُ: الضَّمَّةُ، الْفَتْحَةُ، الْكَسْرَةُ، السُّكُونُ، أَوْ عَلَامَةٌ فَرْعِيَّةٌ.',
              'السَّبَبُ إِنْ كَانَتِ الْعَلَامَةُ فَرْعِيَّةً: مُثَنًّى، جَمْعُ مُذَكَّرٍ سَالِمٌ، مِنَ الْأَفْعَالِ الْخَمْسَةِ...']


def adapt(u):
    """Book 3 rows carry root and meaning; level 2's builder wants (word, emoji, English)."""
    v = dict(u)
    v['vocab'] = [(w, e, en) for w, e, en, *_ in u['vocab']]
    return v


def unit_lessons(site_n, book_n, u):
    T.FR = {w: (fr,) for w, _, _, fr, *_ in u['vocab']}
    (l1, l2, l3), a = T.unit_lessons(site_n, adapt(u))
    old, new = f'ar-adult-02-u{site_n:02d}', f'ar-adult-03-u{site_n:02d}'
    rng = random.Random(f'book3-{book_n}')
    for l in (l1, l2, l3):
        l['id'] = l['id'].replace(old, new)
        l['level'] = 3
        l['publication'] = 'book3'
        l['sources'] = SOURCE.format(n=book_n)
    a['id'] = new
    a['level'] = 3
    for stage in ('baseline', 'exit'):
        for q in a[stage]:
            q['lessonId'] = q['lessonId'].replace(old, new)
    l1['blocks'][0]['cards'] = [{'word': w, 'emoji': e, 'en': en, 'fr': fr, 'root': root}
                                for w, e, en, fr, root, _ in u['vocab']]
    l1['objectives'].append('أن يعرف جذر كل كلمة جديدة، ويبحث عنها في المعجم بجذرها.')

    # lesson 2: parsing after the grammar practice, before morphology
    i_title, items = u['irab']
    answers = [a_ for _, _, a_ in items]
    parsing = [T.board('irab-steps', 'خُطُوَاتُ الْإِعْرَابِ', IRAB_STEPS)]
    for i, (sent, word, ans) in enumerate(items, 1):
        parsing.append({'id': f'irab{i}', 'type': 'parsing', 'skill': 'الإعراب',
                        'spec': {'type': 'parsing', 'prompt': f'أَعْرِبْ «{word}» فِي: {sent}',
                                 'items': T.opts(ans, answers, rng), 'answers': [ans]}})
    at = next(i for i, b in enumerate(l2['blocks']) if b['id'] == 'sarf')
    l2['blocks'][at:at] = parsing
    l2['objectives'].insert(1, 'أن يعرب المتعلم كلمات الوحدة إعرابًا منهجيًا: الموقع، والحكم، والعلامة.')

    # lesson 3: the writing-style board before the writing task
    s_title, s_lines = u['style']
    at = next(i for i, b in enumerate(l3['blocks']) if b['id'] == 'writing')
    l3['blocks'].insert(at, T.board('style', 'أَتَعَرَّفُ الْأُسْلُوبَ: ' + T.plain(s_title), s_lines))
    return [l1, l2, l3], a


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
    keep = [l for l in cur['lessons'] if not (l['track'] == 'adult' and l['level'] == 3)]
    at = max(i for i, l in enumerate(keep) if l['track'] == 'adult' and l['level'] == 2) + 1
    cur['lessons'] = keep[:at] + lessons + keep[at:]
    cur['unitAssessments'] = [a for a in cur['unitAssessments']
                              if not (a['track'] == 'adult' and a['level'] == 3)] + assessments
    CURRICULUM.write_text(json.dumps(cur, ensure_ascii=False, indent=2) + '\n')
    import runpy
    runpy.run_path(str(HERE.parent.parent / 'scripts' / 'unit_checks.py'), run_name='__main__')
    print(len(lessons), 'lessons,', len(assessments), 'assessments,',
          sum(len(l['blocks']) for l in lessons), 'activities')


if __name__ == '__main__':
    main()
