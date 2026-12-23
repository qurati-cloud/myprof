"""Turn Book 2 (أَتَكَلَّمُ) into the academy's adult level 2.

Each of the book's 14 teaching units becomes three interactive lessons:
  1. text and vocabulary  2. grammar and morphology  3. reading, spelling and writing
plus one comprehension unit assessment. Every Arabic string comes from the book's
vocalised data; nothing is generated beyond reordering and choosing distractors.

    python3 books/adult2/to_site.py        # rewrites academy/curriculum.json in place
"""
import json, random, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent), str(HERE)]
from units import U  # noqa: E402
from gloss_data import FR  # noqa: E402

CURRICULUM = HERE.parent.parent / 'academy' / 'curriculum.json'
SOURCE = ('سُلَّمُ الْعَرَبِيَّةِ، الْكِتَابُ الثَّانِي «أَتَكَلَّمُ»، الْوَحْدَةُ {n}: '
          'نُصُوصٌ وَتَدْرِيبَاتٌ مُؤَلَّفَةٌ لِلْأَكَادِيمِيَّةِ.')
RUBRIC = ('معايير مستقلة: فهم المقروء، سلامة التطبيق اللغوي، وضوح التعبير الشفهي، '
          'ترابط التعبير الكتابي، واستظهار المحفوظ مع فهمه وتطبيقه. لا يُعد نجاح القواعد وحده كافيًا للانتقال.')
TRUE, FALSE = 'صَحِيحٌ ✔', 'خَطَأٌ ✘'
MARKS = re.compile('[\u064B-\u0652\u0670]')


def hl(s):
    """<span class=hl>x</span> -> [[x]] (the site renders [[ ]] as a highlight)."""
    return re.sub(r'<span class=hl>(.*?)</span>', r'[[\1]]', s)


def plain(s):
    return re.sub(r'\[\[|\]\]', '', hl(s))


def opts(answer, pool, rng, k=3):
    others = [p for p in dict.fromkeys(pool) if p != answer]
    rng.shuffle(others)
    items = [answer] + others[:k - 1]
    rng.shuffle(items)
    return items


def quiz(bid, prompt, items, answer, skill):
    return {'id': bid, 'type': 'quiz', 'skill': skill,
            'spec': {'type': 'quiz', 'prompt': prompt, 'items': items, 'answers': [answer]}}


def board(bid, title, lines):
    return {'id': bid, 'type': 'animatedBoard', 'title': title,
            'lines': [hl(x) for x in lines], 'content': title + ': ' + ' '.join(plain(x) for x in lines)}


def choose_word(title):
    """The book asks to underline; on screen the learner taps instead."""
    t = plain(title)
    for old in ('ضَعْ خَطًّا تَحْتَ', 'ضَعْ خَطَّيْنِ تَحْتَ', 'ضَعْ دَائِرَةً حَوْلَ'):
        t = t.replace(old, 'اِضْغَطْ عَلَى')
    return t


def words(sentence):
    return sentence.split()


def memorize(items):
    return {'required': True, 'items': items,
            'checks': ['استظهار شفهي يراجعه المدرس', 'استظهار كتابي', 'شرح المعنى', 'تأليف جملة تطبيقية'],
            'reviewDays': [1, 2, 4, 8, 16, 30]}


def lesson(uid, n, idx, title, unit_title, objectives, blocks, mem):
    return {
        'id': f'{uid}-l0{idx}', 'track': 'adult', 'level': 2, 'title': title,
        'unitTitle': unit_title, 'unitNumber': n, 'objectives': objectives,
        'sources': SOURCE.format(n=n), 'prerequisites': [], 'blocks': blocks,
        'rubric': RUBRIC, 'revision': 1, 'reviewStatus': 'approved', 'published': True,
        'publication': 'book2', 'memorizationRequirement': memorize(mem),
        'expressionAssessment': {'speaking': {'required': True, 'humanReview': True},
                                 'writing': {'required': True, 'humanReview': True}},
    }


def short(w):
    return ' ' not in w and 2 <= len(MARKS.sub('', w).replace('\u0651', '')) <= 6


def unit_lessons(n, u):
    rng = random.Random(f'book2-{n}')
    uid = f'ar-adult-02-u{n:02d}'
    unit_title = u['title']
    focus = u['focus']

    # ---------- lesson 1: text and vocabulary ----------
    t_title, paras = u['text']
    vocab = u['vocab']
    cards = [{'word': w, 'emoji': e, 'en': en, 'fr': FR.get(w, ('',))[0]} for w, e, en in vocab]
    pairs = [[w, f'{e} {en}'] for w, e, en in vocab]
    rng.shuffle(pairs)
    spellable = [{'word': w, 'hint': f'{e} {en}'} for w, e, en in vocab if short(w)]
    qa_answers = [a for _, a in u['qa']]
    b1 = [
        {'id': 'vocab', 'type': 'animatedBoard', 'title': 'كَلِمَاتُ الْوَحْدَةِ', 'cards': cards,
         'content': 'كَلِمَاتُ الْوَحْدَةِ: ' + '، '.join(c['word'] for c in cards)},
        {'id': 'vocab-game', 'type': 'game', 'skill': 'المفردات',
         'spec': {'type': 'memory', 'title': 'طَابِقِ الْكَلِمَةَ بِمَعْنَاهَا',
                  'instructions': 'اقلب بطاقتين: الكلمة ومعناها.', 'pairs': pairs[:8]}},
        {'id': 'read', 'type': 'reading', 'title': t_title, 'paragraphs': paras, 'content': ' '.join(paras)},
        {'id': 'truefalse', 'type': 'game', 'skill': 'فهم المقروء',
         'spec': {'type': 'sortGroups', 'title': 'صَحِيحٌ أَمْ خَطَأٌ؟',
                  'instructions': 'اقرأ الجملة، ثم ضعها في مكانها حسب النص.', 'rounds': len(u['tf']),
                  'groups': [{'label': TRUE, 'items': [s for s, ok in u['tf'] if ok]},
                             {'label': FALSE, 'items': [s for s, ok in u['tf'] if not ok]}]}},
    ]
    for i, (q, a) in enumerate(u['qa'][:4], 1):
        b1.append(quiz(f'qa{i}', q, opts(a, qa_answers, rng), a, 'فهم المقروء'))
    b1 += [
        {'id': 'dialogue', 'type': 'dialogue', 'title': 'حِوَارٌ',
         'turns': [{'who': w, 'say': s} for w, s in u['d1']],
         'content': ' '.join(f'{w}: {s}' for w, s in u['d1'])},
        {'id': 'dialogue2', 'type': 'dialogue', 'title': 'حِوَارٌ ثَانٍ',
         'turns': [{'who': w, 'say': s} for w, s in u['d2']],
         'content': ' '.join(f'{w}: {s}' for w, s in u['d2'])},
    ]
    if spellable:
        b1.append({'id': 'spell-game', 'type': 'game', 'skill': 'الإملاء',
                   'spec': {'type': 'buildWord', 'title': 'رَكِّبِ الْكَلِمَةَ',
                            'instructions': 'انظر إلى الصورة والمعنى، ثم اضغط الحروف بالترتيب.',
                            'rounds': 5, 'words': spellable}})
    b1.append({'id': 'speaking', 'type': 'freeExpression',
               'content': 'مَثِّلِ الْحِوَارَ مَعَ زَمِيلِكَ أَوِ الْمُدَرِّسِ: '
                          + ' '.join(f'({who}) {task}' for who, task in u['roles'])})
    l1 = lesson(uid, n, 1, t_title, unit_title,
                ['أن يفهم المتعلم نص الوحدة وحواريها، ويستعمل مفرداتها في سياقها.',
                 'أن يمثّل الحوار شفهيًّا بطلاقة ونطق سليم.'],
                b1, [paras[0].split('.')[0].strip() + '.', plain(u['d1'][0][1])])

    # ---------- lesson 2: grammar and morphology ----------
    r_title, r_lines = u['rule']
    b2 = [board('rule', r_title, r_lines)]
    m_title, m_items = u['mark']
    for i, (sent, ans) in enumerate(m_items[:4], 1):
        toks = [t.strip('.،؟!:«»') for t in words(sent)]
        size = len(ans.split())
        items = list(dict.fromkeys(' '.join(toks[j:j + size]) for j in range(len(toks) - size + 1)))
        if ans not in items:
            continue
        if size > 1:
            others = [x for x in items if x != ans and not set(x.split()) & set(ans.split())] or \
                     [x for x in items if x != ans]
            rng.shuffle(others)
            items = [ans] + others[:2]
            rng.shuffle(items)
        if len(items) < 2:
            continue
        b2.append({'id': f'mark{i}', 'type': 'wordClass', 'skill': 'التطبيق النحوي',
                   'spec': {'type': 'wordClass', 'prompt': f'{choose_word(m_title)} {sent}',
                            'items': items, 'answers': [ans]}})
    for i, (q, choices, a) in enumerate(u['choose'][:6], 1):
        b2.append(quiz(f'choose{i}', q, list(choices), a, 'التطبيق النحوي'))
    bank, comp = u['complete']
    for i, (q, a) in enumerate(comp[:4], 1):
        b2.append(quiz(f'complete{i}', q, opts(a, bank, rng), a, 'التطبيق النحوي'))
    (src0, dst0), tr = u['transform']
    for i, (src, dst) in enumerate(tr[:3], 1):
        toks = words(dst)
        shuffled = toks[:]
        while len(toks) > 1 and shuffled == toks:
            rng.shuffle(shuffled)
        b2.append({'id': f'transform{i}', 'type': 'sentenceComposition', 'skill': 'التحويل',
                   'hint': f'مِثَالٌ: {src0} ← {dst0}',
                   'spec': {'type': 'sentenceComposition', 'prompt': f'{u["t_transform"]} {src}',
                            'items': shuffled, 'answers': [dst]}})
    s = u['sarf']
    b2.append(board('sarf', s['head'], s['rule']))
    s_title, s_ex, s_items = s['t']
    sarf_pairs = [[a, b] for a, b in [s_ex] + list(s_items)]
    b2.append({'id': 'sarf-game', 'type': 'game', 'skill': 'الصرف',
               'spec': {'type': 'memory', 'title': plain(s_title),
                        'instructions': 'اقلب بطاقتين: الأصل وصورته الجديدة.', 'pairs': sarf_pairs[:6]}})
    b2.append({'id': 'speaking', 'type': 'freeExpression',
               'content': 'قُلْ خَمْسَ جُمَلٍ عَنْ نَفْسِكَ تَسْتَعْمِلُ فِيهَا قَاعِدَةَ الدَّرْسِ: ' + focus + '.'})
    ex = [plain(x) for x in r_lines if '[[' in hl(x)][-1:]
    l2 = lesson(uid, n, 2, r_title, unit_title,
                [f'أن يفهم المتعلم قاعدة الوحدة ({plain(focus)}) ويطبّقها في جمل.',
                 f'أن يصوغ الكلمات صوغًا صحيحًا: {plain(s["head"])}.'],
                b2, ex + [s_ex[1]])

    # ---------- lesson 3: reading, spelling and writing ----------
    t2_title, paras2, t2_pics = u['text2']
    qa2_answers = [a for _, a in u['qa2']]
    b3 = [{'id': 'read', 'type': 'reading', 'title': t2_title, 'emoji': t2_pics, 'paragraphs': paras2, 'content': ' '.join(paras2)}]
    for i, (q, a) in enumerate(u['qa2'][:4], 1):
        b3.append(quiz(f'qa{i}', q, opts(a, qa2_answers, rng), a, 'فهم المقروء'))
    sp_title, sp_lines = u['spell']
    b3.append(board('spelling', sp_title, sp_lines))
    single = [{'word': w, 'hint': MARKS.sub('', w)} for w in u['dictation'] if ' ' not in w and short(w)]
    if single:
        b3.append({'id': 'dictation-game', 'type': 'game', 'skill': 'الإملاء',
                   'spec': {'type': 'buildWord', 'title': 'أَكْتُبُ صَحِيحًا',
                            'instructions': 'رَكِّبْ كَلِمَاتِ الْإِمْلَاءِ حَرْفًا حَرْفًا.',
                            'rounds': len(single), 'words': single, 'speak': True}})
    for i, sent in enumerate(u['reorder'][:3], 1):
        toks = words(sent)
        shuffled = toks[:]
        while len(toks) > 1 and shuffled == toks:
            rng.shuffle(shuffled)
        b3.append({'id': f'reorder{i}', 'type': 'sentenceComposition', 'skill': 'بناء الجملة',
                   'spec': {'type': 'sentenceComposition', 'prompt': 'رَتِّبِ الْكَلِمَاتِ لِتَكُونَ جُمْلَةً صَحِيحَةً.',
                            'items': shuffled, 'answers': [sent]}})
    w_task, w_model = u['write']
    b3 += [
        {'id': 'dictation', 'type': 'handwriting',
         'content': 'إِمْلَاءٌ: يُمْلِي عَلَيْكَ الْمُدَرِّسُ، أَوِ اكْتُبْ مَا تَسْمَعُ: ' + ' — '.join(u['dictation'][4:])},
        {'id': 'writing', 'type': 'handwriting', 'content': w_task, 'model': w_model},
        {'id': 'talk', 'type': 'freeExpression',
         'content': 'أَجِبْ شَفَهِيًّا: ' + ' '.join(q for _, q in u['talk'])},
        {'id': 'cando', 'type': 'animatedBoard', 'title': 'الْآنَ أَسْتَطِيعُ', 'lines': u['cando'],
         'content': 'الْآنَ أَسْتَطِيعُ: ' + ' '.join(u['cando'])},
    ]
    l3 = lesson(uid, n, 3, t2_title, unit_title,
                ['أن يقرأ المتعلم نصًّا جديدًا بفهم، ويرتب الجمل ترتيبًا سليمًا.',
                 f'أن يكتب كتابة صحيحة: {plain(sp_title)}، ويعبّر كتابيًّا في فقرة قصيرة.'],
                b3, [paras2[0].split('.')[0].strip() + '.', u['reorder'][0]])

    # ---------- unit assessment ----------
    e_title, e_paras = u['etext']
    passage = ' '.join(e_paras)
    e_ans = [a for _, a in u['eqa']]
    qs = [{'passage': passage, 'prompt': q, 'answer': a, 'choices': opts(a, e_ans, rng),
           'lessonId': l3['id']} for q, a in u['eqa']]
    half = len(qs) // 2
    assessment = {'id': uid, 'revision': 1, 'track': 'adult', 'level': 2, 'unitNumber': n,
                  'kind': 'comprehension', 'title': e_title, 'baseline': qs[:half], 'exit': qs[half:2 * half]}
    return [l1, l2, l3], assessment


def build():
    lessons, assessments = [], []
    for site_n, book_n in enumerate(sorted(U), 1):
        ls, a = unit_lessons(site_n, U[book_n])
        for l in ls:
            l['sources'] = SOURCE.format(n=book_n)
        lessons += ls
        assessments.append(a)
    return lessons, assessments


def main():
    cur = json.loads(CURRICULUM.read_text())
    lessons, assessments = build()
    keep = [l for l in cur['lessons'] if not (l['track'] == 'adult' and l['level'] == 2)]
    at = next(i for i, l in enumerate(keep) if l['track'] == 'adult' and l['level'] == 1)
    while at < len(keep) and keep[at]['track'] == 'adult' and keep[at]['level'] == 1:
        at += 1
    cur['lessons'] = keep[:at] + lessons + keep[at:]
    cur['unitAssessments'] = [a for a in cur['unitAssessments']
                              if not (a['track'] == 'adult' and a['level'] == 2)] + assessments
    CURRICULUM.write_text(json.dumps(cur, ensure_ascii=False, indent=2) + '\n')
    import runpy  # the unit self-tests become the last pages of each unit
    runpy.run_path(str(HERE.parent.parent / 'scripts' / 'unit_checks.py'), run_name='__main__')
    print(len(lessons), 'lessons,', len(assessments), 'assessments,',
          sum(len(l['blocks']) for l in lessons), 'activities')


if __name__ == '__main__':
    main()
