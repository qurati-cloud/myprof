"""Turn Book 6 (الْجَامِعُ) into the academy's adult level 6.

Each of the book's 14 units becomes four lessons: (1) the matn — read, terms, questions and memorising;
(2) the simplified commentary and parsing; (3) morphology, the prosody application, dictation and vocalising the matn;
(4) prosody and academic writing with a writing task. The unit's self-test pages close the fourth lesson
(scripts/unit_checks.py). Every Arabic string comes from the book's data; nothing is generated beyond
reordering and choosing distractors among the book's own answers.

    python3 books/adult6/to_site.py        # rewrites academy/curriculum.json in place
"""
import importlib.util
import json
import random
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent)]
from adult6.data import MATN, N, S, I, B, T, UNIT_NOS  # noqa: E402
from adult6.units import dictation  # noqa: E402

spec = importlib.util.spec_from_file_location('l2site', HERE.parent / 'adult2' / 'to_site.py')
L2 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(L2)

CURRICULUM = L2.CURRICULUM
SOURCE = ('سُلَّمُ الْعَرَبِيَّةِ، الْكِتَابُ السَّادِسُ «الْجَامِعُ»، الْوَحْدَةُ {n}: «مُتَمِّمَةُ الْآجُرُّومِيَّةِ» وَزِيَادَاتٌ مِنْ «قَطْرِ النَّدَى»، '
          'وَ«التَّمَارِينُ عَلَى الْمُتَمِّمَةِ»، وَ«مَتْنُ الْعِزِّيِّ»، وَ«الْمَبْدَأُ فِي الْعَرُوضِ» مِنْ «عُقُودِ الْجُمَانِ».')
L2_TITLE = 'شَرْحُ الْبَابِ وَإِعْرَابُهُ'
TRUE, FALSE = L2.TRUE, L2.FALSE
MARKS = re.compile('[\u064b-\u0652\u0670]')
MAX = 6


def rich(s):
    """Book markup → the site's [[highlight]]."""
    s = re.sub(r'<span class="?hl"?>(.*?)</span>', r'[[\1]]', s)
    s = re.sub(r'<b>(.*?)</b>', r'[[\1]]', s)
    return re.sub(r'<[^>]+>', '', s)


def plain(s):
    return re.sub(r'\[\[|\]\]', '', rich(s))


def board(bid, title, lines):
    lines = [rich(x) for x in lines]
    return {'id': bid, 'type': 'animatedBoard', 'title': plain(title), 'lines': lines,
            'content': plain(title) + ': ' + ' '.join(plain(x) for x in lines)}


def quizzes(prefix, title, items, pool, skill, rng):
    """(prompt, answer) items → quizzes with distractors from the exercise's own answers; a handwriting page if there are none."""
    out = []
    pool = list(dict.fromkeys(pool))
    for k, (q, a) in enumerate(items[:MAX], 1):
        prompt = f'{plain(title)} {q}'.strip()
        if len(pool) >= 2:
            out.append(L2.quiz(f'{prefix}-{k}', prompt, L2.opts(a, pool, rng), a, skill))
        else:
            out.append({'id': f'{prefix}-{k}', 'type': 'handwriting', 'skill': skill, 'content': prompt, 'model': a})
    return out


def blocks(prefix, t, skill, rng):
    k = t[0]
    title = t[1]
    if k == 'choose':
        return [L2.quiz(f'{prefix}-{i}', f'{plain(title)} {q}', list(dict.fromkeys(o)), a, skill)
                for i, (q, o, a) in enumerate(t[2][:MAX], 1) if a in o and len(set(o)) >= 2]
    if k == 'classify':
        heads, items = t[2], t[3]
        groups = [{'label': h, 'items': [w for w, c in items if c == i]} for i, h in enumerate(heads)]
        groups = [g for g in groups if g['items']]
        return [{'id': prefix, 'type': 'game', 'skill': skill,
                 'spec': {'type': 'sortGroups', 'title': plain(title), 'instructions': 'ضَعْ كُلَّ بِطَاقَةٍ فِي مَجْمُوعَتِهَا.',
                          'rounds': len(items), 'groups': groups}}]
    if k == 'tf':
        groups = [{'label': TRUE, 'items': [s for s, ok in t[2] if ok]}, {'label': FALSE, 'items': [s for s, ok in t[2] if not ok]}]
        groups = [g for g in groups if g['items']]
        return [{'id': prefix, 'type': 'game', 'skill': skill,
                 'spec': {'type': 'sortGroups', 'title': plain(title), 'instructions': 'ضَعْ كُلَّ جُمْلَةٍ فِي مَكَانِهَا.',
                          'rounds': len(t[2]), 'groups': groups}}]
    if k == 'complete':
        return quizzes(prefix, title, t[3], t[2], skill, rng)
    if k == 'transform':
        ex = t[2]
        out = quizzes(prefix, title, t[3], [b for _a, b in t[3]], skill, rng)
        for b in out:
            b['hint'] = f'مِثَالٌ: {ex[0]} ← {ex[1]}'
        return out
    if k in ('qa', 'mark'):
        return quizzes(prefix, title, t[2], [a for _q, a in t[2]], skill, rng)
    if k == 'reorder':
        out = []
        for i, sent in enumerate(t[2][:3], 1):
            toks = sent.split()
            sh = toks[:]
            while len(toks) > 1 and sh == toks:
                rng.shuffle(sh)
            if len(toks) > 1:
                out.append({'id': f'{prefix}-{i}', 'type': 'sentenceComposition', 'skill': skill,
                            'spec': {'type': 'sentenceComposition', 'prompt': plain(title), 'items': sh, 'answers': [sent]}})
        return out
    raise ValueError(k)


def lesson(uid, n, idx, title, unit_title, objectives, bl, mem, book_n):
    l = L2.lesson(uid, n, idx, title, unit_title, objectives, bl, mem)
    l.update(level=6, publication='book6', sources=SOURCE.format(n=book_n))
    return l


def unit_lessons(site_n, book_n):
    rng = random.Random(f'book6-{book_n}')
    uid = f'ar-adult-06-u{site_n:02d}'
    head, matn = MATN[book_n]
    n, s, i, b, t = N[book_n], S[book_n], I[book_n], B[book_n], T[book_n]
    paras = [plain(p) for p in matn]

    # 1 — the matn
    b1 = [{'id': 'read', 'type': 'reading', 'title': head, 'paragraphs': paras, 'content': ' '.join(paras)},
          board('terms', 'مُصْطَلَحَاتُ الْبَابِ', [f'<b>{x}</b>: {d}' for x, d in n['terms']])]
    b1 += quizzes('mqa', '', n['mqa'], [a for _q, a in n['mqa']], 'فهم المتن', rng)
    b1 += quizzes('hifz', 'أَكْمِلْ مِنَ الْمَتْنِ:', n['hifz'], [a for _q, a in n['hifz']], 'حفظ المتن', rng)
    b1.append({'id': 'recite', 'type': 'freeExpression',
               'content': 'سَمِّعِ الْمَتْنَ مِنْ حِفْظِكَ، ثُمَّ أَجِبْ شَفَهِيًّا: ' + ' '.join(q for _e, q in n['talk'])})
    l1 = lesson(uid, site_n, 1, head, head, ['أن يقرأ المتعلم متن الباب مضبوطًا ويحفظه.', 'أن يفهم مصطلحاته ويجيب عن أسئلته من لفظ المتن.'],
                b1, paras, book_n)

    # 2 — commentary and parsing
    b2 = [board(f'sharh{k}', h, lines) for k, (h, lines) in enumerate(n['sharh'], 1)]
    for key in ('ex2', 'ex3', 'ex4'):
        for k, x in enumerate(n[key], 1):
            b2 += blocks(f'{key}-{k}', x, 'التطبيق النحوي', rng)
    it, items = n['irab']
    b2 += quizzes('irab', '', [(f'{plain(it)} «{w}» فِي: {sen}', a) for sen, w, a in items], [a for _s, _w, a in items], 'الإعراب', rng)
    b2.append({'id': 'speaking', 'type': 'freeExpression',
               'content': 'اِشْرَحِ الْبَابَ بِلُغَتِكَ لِزَمِيلِكَ أَوْ لِلْمُدَرِّسِ: ' + ' '.join(f'({h}) {x}' for h, x in n['roles'])})
    l2 = lesson(uid, site_n, 2, L2_TITLE, head, ['أن يفهم المتعلم الشرح الميسر للباب ويطبقه.', 'أن يعرب أمثلة الباب إعرابًا تامًا.'],
                b2, [a for _q, a in n['hifz'][:2]], book_n)

    # 3 — morphology, the prosody application, dictation and vocalising the matn
    b3 = [board(f'sarf{k}', h, lines) for k, (h, lines) in enumerate(s['rule'], 1)]
    for key in ('ex6', 'ex7'):
        for k, x in enumerate(s[key], 1):
            b3 += blocks(f'{key}-{k}', x, 'الصرف', rng)
    b3.append(board('imla', i['head'], i['rule']))
    for k, x in enumerate(i['ex'], 1):
        b3 += blocks(f'imla-{k}', x, 'العروض', rng)
    dic = dictation(i)
    b3 += [{'id': 'dictation', 'type': 'handwriting', 'skill': 'الإملاء',
            'content': 'إِمْلَاءٌ: اكْتُبْ مَا تَسْمَعُ: ' + ' '.join(dic), 'model': ' '.join(dic)},
           {'id': 'vocalize', 'type': 'handwriting', 'skill': 'الضبط',
            'content': 'اِكْتُبِ الْمَتْنَ مَضْبُوطًا بِالشَّكْلِ: ' + MARKS.sub('', paras[0]), 'model': paras[0]}]
    l3 = lesson(uid, site_n, 3, s['rule'][0][0], head, [f'أن يفهم المتعلم: {plain(s["rule"][0][0])}، ويطبقه.',
                                                        f'أن يطبق العروض ({plain(i["head"])})، ويكتب إملاءً من المتن ويضبطه.'],
                b3, [plain(s['rule'][0][1][0])], book_n)

    # 4 — prosody and academic writing
    b4 = [board('arud', b['head'], b['rule'])]
    for k, x in enumerate(b['ex'], 1):
        b4 += blocks(f'arud-{k}', x, 'العروض', rng)
    b4.append(board('tabir', t['head'], t['rule']))
    for k, x in enumerate(t['ex'], 1):
        b4 += blocks(f'tab-{k}', x, 'التعبير', rng)
    wp, wm = t['task']
    b4 += [{'id': 'writing', 'type': 'handwriting', 'skill': 'التعبير', 'content': wp, 'model': wm},
           {'id': 'cando', 'type': 'animatedBoard', 'title': 'الْآنَ أَسْتَطِيعُ', 'lines': n['cando'] + s['cando'] + b['cando'],
            'content': 'الْآنَ أَسْتَطِيعُ: ' + ' '.join(n['cando'] + s['cando'] + b['cando'])}]
    l4 = lesson(uid, site_n, 4, b['head'], head, [f'أن يعرف المتعلم: {plain(b["head"])}، ويطبقه على الأبيات.',
                                                  f'أن يطبق في كتابته: {plain(t["head"])}.'],
                b4, [plain(b['rule'][0])], book_n)

    # unit assessment: questions on the matn
    passage = ' '.join(paras)
    ans = [a for _q, a in n['mqa']]
    qs = [{'passage': passage, 'prompt': q, 'answer': a, 'choices': L2.opts(a, ans, rng), 'lessonId': l4['id']} for q, a in n['mqa']]
    half = len(qs) // 2
    a = {'id': uid, 'revision': 1, 'track': 'adult', 'level': 6, 'unitNumber': site_n, 'kind': 'comprehension',
         'title': head, 'baseline': qs[:half], 'exit': qs[half:2 * half]}
    return [l1, l2, l3, l4], a


def build():
    lessons, assessments = [], []
    for site_n, book_n in enumerate(UNIT_NOS, 1):
        ls, a = unit_lessons(site_n, book_n)
        lessons += ls
        assessments.append(a)
    return lessons, assessments


def main():
    cur = json.loads(CURRICULUM.read_text())
    lessons, assessments = build()
    keep = [l for l in cur['lessons'] if not (l['track'] == 'adult' and l['level'] == 6)]
    at = max(i for i, l in enumerate(keep) if l['track'] == 'adult' and l['level'] == 5) + 1
    cur['lessons'] = keep[:at] + lessons + keep[at:]
    cur['unitAssessments'] = [x for x in cur['unitAssessments'] if not (x['track'] == 'adult' and x['level'] == 6)] + assessments
    CURRICULUM.write_text(json.dumps(cur, ensure_ascii=False, indent=2) + '\n')
    import runpy
    runpy.run_path(str(HERE.parent.parent / 'scripts' / 'unit_checks.py'), run_name='__main__')
    print(len(lessons), 'lessons,', len(assessments), 'assessments,', sum(len(l['blocks']) for l in lessons), 'activities')


if __name__ == '__main__':
    main()
