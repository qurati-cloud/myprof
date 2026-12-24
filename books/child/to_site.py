"""The children's track on the site: levels 2–15 (تمهيدي ٢ … الصف ١٢), built from books/child/lvNN.py.

Children's lessons are short, oral-first and played: every unit gives four lessons —
(1) أَسْمَعُ وَأَتَعَرَّفُ: the unit's words with pictures, memory cards, build-the-word;
(2) أَقْرَأُ وَأَفْهَمُ: a short fully vocalised story, true/false sorting, questions;
(3) أَلْعَبُ بِاللُّغَةِ: the unit's language point, a sorting game, order-the-sentence;
(4) أَكْتُبُ وَأُغَنِّي: copying or writing, speaking, and a short original chant to memorise.
The unit's self-test pages are appended to the fourth lesson (scripts/unit_checks.py).

    python3 books/child/to_site.py          # rewrites academy/curriculum.json in place
"""
import importlib
import json
import random
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent)]
CURRICULUM = HERE.parent.parent / 'academy' / 'curriculum.json'
MARKS = re.compile('[\u064B-\u0652\u0670]')
TRUE, FALSE = 'صَحِيحٌ ✔️', 'خَطَأٌ ✖️'
LESSON_TITLES = ['أَسْمَعُ وَأَتَعَرَّفُ', 'أَقْرَأُ وَأَفْهَمُ', 'أَلْعَبُ بِاللُّغَةِ', 'أَكْتُبُ وَأُغَنِّي']
RUBRIC = ('يُقَيَّمُ الطِّفْلُ فِي كُلِّ مَهَارَةٍ وَحْدَهَا: الِاسْتِمَاعُ وَالْمُفْرَدَاتُ، وَفَهْمُ الْمَقْرُوءِ، وَالتَّطْبِيقُ اللُّغَوِيُّ، '
          'وَالْكِتَابَةُ، وَالتَّعْبِيرُ الشَّفَهِيُّ. يُرَاجِعُ الْمُدَرِّسُ الْكِتَابَةَ وَالْكَلَامَ.')
LEVELS = [n for n in range(2, 16) if (HERE / f'lv{n:02d}.py').exists()]


def hl(s):
    s = re.sub(r'<span class="?hl"?>(.*?)</span>', r'[[\1]]', s)
    s = re.sub(r'<b>(.*?)</b>', r'[[\1]]', s)
    return re.sub(r'<[^>]+>', '', s)


def plain(s):
    return re.sub(r'\[\[|\]\]', '', hl(s))


def opts(answer, pool, rng, k=3):
    others = [p for p in dict.fromkeys(pool) if p != answer]
    rng.shuffle(others)
    items = [answer] + others[:k - 1]
    rng.shuffle(items)
    return items


def quiz(bid, prompt, items, answer, skill, hint=None):
    b = {'id': bid, 'type': 'quiz', 'skill': skill, 'spec': {'type': 'quiz', 'prompt': prompt, 'items': items, 'answers': [answer]}}
    if hint:
        b['hint'] = hint
    return b


def board(bid, title, lines):
    lines = [hl(x) for x in lines]
    return {'id': bid, 'type': 'animatedBoard', 'title': plain(title), 'lines': lines,
            'content': plain(title) + ': ' + ' '.join(plain(x) for x in lines)}


def short(w):
    return ' ' not in w and 2 <= len(MARKS.sub('', w).replace('\u0651', '')) <= 6


def shuffled(toks, rng):
    s = toks[:]
    while len(toks) > 1 and s == toks:
        rng.shuffle(s)
    return s


def unit_lessons(level, meta, n, u):
    rng = random.Random(f'child{level}-{n}')
    uid = f'ar-child-{level:02d}-u{n:02d}'
    title = u['title']
    src = meta['source'].format(n=n)

    def lesson(idx, blocks, objectives, mem):
        return {'id': f'{uid}-l0{idx}', 'track': 'child', 'level': level, 'title': meta.get('titles', LESSON_TITLES)[idx - 1], 'unitTitle': title,
                'unitNumber': n, 'objectives': objectives, 'sources': src,
                'prerequisites': [f'{uid}-l0{idx - 1}'] if idx > 1 else [], 'blocks': blocks, 'rubric': RUBRIC, 'revision': 1,
                'reviewStatus': 'approved', 'published': True, 'publication': meta['publication'],
                'memorizationRequirement': {'required': True, 'items': mem, 'modes': ['oral', 'written'], 'teacherReview': True},
                'expressionAssessment': {'speaking': {'required': True, 'humanReview': True},
                                         'writing': {'required': True, 'humanReview': True}}}

    # 1 — words: pictures for the young; root and meaning (مختار الصحاح order) from level 10
    words = u['words']
    allw = [w[0] for w in words]
    if len(words[0]) == 4:
        cards = [{'word': w, 'root': r, 'meaning': m, 'en': en} for w, r, m, en in words]
        pairs = [[w, r] for w, r, _m, _en in words]
        rng.shuffle(pairs)
        b1 = [{'id': 'vocab', 'type': 'animatedBoard', 'title': 'كَلِمَاتُ الْوَحْدَةِ', 'cards': cards,
               'content': 'كَلِمَاتُ الْوَحْدَةِ: ' + '؛ '.join(f'{w} ({r}): {m}' for w, r, m, _en in words)},
              {'id': 'vocab-game', 'type': 'game', 'skill': 'المفردات',
               'spec': {'type': 'memory', 'title': 'طَابِقِ الْكَلِمَةَ بِجِذْرِهَا', 'instructions': 'اقلب بطاقتين: الكلمة وجذرها.', 'pairs': pairs[:8]}}]
        means = [m for _w, _r, m, _en in words]
        for i, (w, _r, m, _en) in enumerate(words[:5], 1):
            b1.append(quiz(f'pic{i}', f'مَا مَعْنَى «{w}»؟', opts(m, means, rng), m, 'المفردات'))
        spell = [{'word': w, 'hint': m} for w, _r, m, _en in words if short(w)]
        say_text = 'اقْرَأْ كُلَّ كَلِمَةٍ بِصَوْتٍ عَالٍ، وَاذْكُرْ جِذْرَهَا وَمَعْنَاهَا، ثُمَّ اسْتَعْمِلْهَا فِي جُمْلَةٍ: '
        obj1 = ['أن يتعرّف الطالب كلمات الوحدة: جذرها، ثم الكلمة، ثم معناها.', 'أن يربط الكلمة بجذرها ويكتبها كتابة صحيحة.']
        spell_note = 'اقرأ المعنى، ثم اضغط حروف الكلمة بالترتيب.'
    else:
        cards = [{'word': w, 'emoji': e, 'en': en} for w, e, en in words]
        pairs = [[w, e] for w, e, _en in words]
        rng.shuffle(pairs)
        b1 = [{'id': 'vocab', 'type': 'animatedBoard', 'title': 'كَلِمَاتُ الْوَحْدَةِ', 'cards': cards,
               'content': 'كَلِمَاتُ الْوَحْدَةِ: ' + '، '.join(allw)},
              {'id': 'vocab-game', 'type': 'game', 'skill': 'المفردات',
               'spec': {'type': 'memory', 'title': 'طَابِقِ الْكَلِمَةَ بِصُورَتِهَا', 'instructions': 'اقلب بطاقتين: الكلمة وصورتها.', 'pairs': pairs[:8]}}]
        for i, (w, e, _en) in enumerate(words[:5], 1):
            b1.append(quiz(f'pic{i}', f'مَا هَذَا؟ {e}', opts(w, allw, rng), w, 'المفردات'))
        spell = [{'word': w, 'hint': e} for w, e, _en in words if short(w)]
        say_text = 'قُلْ كُلَّ كَلِمَةٍ بِصَوْتٍ عَالٍ، ثُمَّ أَشِرْ إِلَى صُورَتِهَا: '
        obj1 = ['أن يسمع الطفل كلمات الوحدة وينطقها ويربطها بصورها.', 'أن يركّب الكلمات القصيرة من حروفها.']
        spell_note = 'انظر إلى الصورة، ثم اضغط الحروف بالترتيب.'
    if spell:
        b1.append({'id': 'spell-game', 'type': 'game', 'skill': 'الإملاء',
                   'spec': {'type': 'buildWord', 'title': 'رَكِّبِ الْكَلِمَةَ', 'instructions': spell_note,
                            'rounds': min(5, len(spell)), 'words': spell}})
    b1.append({'id': 'say', 'type': 'freeExpression', 'content': say_text + '، '.join(allw)})
    l1 = lesson(1, b1, obj1, allw[:4])

    # 2 — the story
    t_title, paras, emo = u['text']
    b2 = [{'id': 'read', 'type': 'reading', 'title': t_title, 'emoji': emo, 'paragraphs': paras, 'content': ' '.join(paras)},
          {'id': 'truefalse', 'type': 'game', 'skill': 'فهم المقروء',
           'spec': {'type': 'sortGroups', 'title': 'صَحِيحٌ أَمْ خَطَأٌ؟', 'instructions': 'اقرأ الجملة، ثم ضعها في مكانها حسب القصة.',
                    'rounds': len(u['tf']), 'groups': [{'label': TRUE, 'items': [s for s, ok in u['tf'] if ok]},
                                                       {'label': FALSE, 'items': [s for s, ok in u['tf'] if not ok]}]}}]
    ans = [a for _q, a in u['qa']]
    for i, (q, a) in enumerate(u['qa'], 1):
        b2.append(quiz(f'qa{i}', q, opts(a, ans, rng), a, 'فهم المقروء'))
    b2.append({'id': 'retell', 'type': 'freeExpression', 'content': 'اُحْكِ الْقِصَّةَ بِكَلِمَاتِكَ لِأَحَدِ أَهْلِكَ أَوْ لِلْمُدَرِّسِ.'})
    l2 = lesson(2, b2, ['أن يقرأ الطفل القصة القصيرة مضبوطة ويفهمها.', 'أن يجيب عن أسئلتها ويحكيها بكلماته.'], [paras[0]])

    # 3 — the language point
    p_head, p_lines = u['point']
    s_title, heads, items = u['sort']
    groups = [{'label': h, 'items': [w for w, c in items if c == k]} for k, h in enumerate(heads)]
    b3 = [board('point', p_head, p_lines),
          {'id': 'sort', 'type': 'game', 'skill': 'التطبيق اللغوي',
           'spec': {'type': 'sortGroups', 'title': plain(s_title), 'instructions': 'ضَعْ كُلَّ بِطَاقَةٍ فِي مَجْمُوعَتِهَا.',
                    'rounds': len(items), 'groups': [g for g in groups if g['items']]}}]
    for i, (q, o, a) in enumerate(u.get('choose', []), 1):
        b3.append(quiz(f'choose{i}', q, list(o), a, 'التطبيق اللغوي'))
    for i, sent in enumerate(u['order'], 1):
        toks = sent.split()
        b3.append({'id': f'order{i}', 'type': 'sentenceComposition', 'skill': 'تركيب الجملة',
                   'spec': {'type': 'sentenceComposition', 'prompt': 'رَتِّبِ الْكَلِمَاتِ لِتَصْنَعَ جُمْلَةً.', 'items': shuffled(toks, rng), 'answers': [sent]}})
    l3 = lesson(3, b3, [f'أن يتعرّف الطفل {plain(p_head)} ويطبّقه في لعبة.', 'أن يرتّب كلمات الجملة ترتيبًا صحيحًا.'],
                [plain(p_lines[-1])])

    # 4 — write, speak, chant
    wp, wm = u['write']
    song = u['song']
    b4 = [{'id': 'writing', 'type': 'handwriting', 'skill': 'الكتابة', 'content': wp, 'model': wm},
          {'id': 'talk', 'type': 'freeExpression', 'content': ' '.join(u['talk'])},
          board('song', meta.get('song_title', '🎵 أُنْشُودَةُ الْوَحْدَةِ'), song)]
    l4 = lesson(4, b4, ['أن يكتب الطفل كلمات الوحدة أو جملها كتابة صحيحة.', 'أن يتكلم عن موضوع الوحدة، ويحفظ أنشودتها.'], song)

    qs = [{'passage': ' '.join(paras), 'prompt': q, 'answer': a, 'choices': opts(a, ans, rng), 'lessonId': l4['id']} for q, a in u['qa']]
    half = len(qs) // 2
    a = {'id': uid, 'revision': 1, 'track': 'child', 'level': level, 'unitNumber': n, 'kind': 'comprehension',
         'title': title, 'baseline': qs[:half], 'exit': qs[half:2 * half]}
    return [l1, l2, l3, l4], a


def build(level):
    mod = importlib.import_module(f'child.lv{level:02d}')
    lessons, assessments = [], []
    for n, u in enumerate(mod.UNITS, 1):
        ls, a = unit_lessons(level, mod.META, n, u)
        lessons += ls
        assessments.append(a)
    return lessons, assessments


LESSON_HELP = {
    'أَسْمَعُ وَأَتَعَرَّفُ': ['I listen and recognise', 'J’écoute et je reconnais', 'Escucho y reconozco', 'Saya dengar dan kenal', 'Dinliyorum ve tanıyorum'],
    'أَقْرَأُ وَأَفْهَمُ': ['I read and understand', 'Je lis et je comprends', 'Leo y comprendo', 'Saya baca dan faham', 'Okuyorum ve anlıyorum'],
    'أَلْعَبُ بِاللُّغَةِ': ['I play with the language', 'Je joue avec la langue', 'Juego con la lengua', 'Saya bermain dengan bahasa', 'Dille oynuyorum'],
    'أَكْتُبُ وَأُغَنِّي': ['I write and sing', 'J’écris et je chante', 'Escribo y canto', 'Saya tulis dan bernyanyi', 'Yazıyorum ve şarkı söylüyorum'],
    'كَلِمَاتُ الْوَحْدَةِ': ['Words of the unit', 'Les mots de l’unité', 'Las palabras de la unidad', 'Perkataan unit', 'Ünitenin kelimeleri'],
    'أَتَعَرَّفُ الْمُفْرَدَاتِ': ['I get to know the words', 'Je découvre le vocabulaire', 'Conozco el vocabulario', 'Saya kenal kosa kata', 'Kelimeleri tanıyorum'],
    'أَتَعَلَّمُ الْقَاعِدَةَ': ['I learn the rule', 'J’apprends la règle', 'Aprendo la regla', 'Saya belajar kaedah', 'Kuralı öğreniyorum'],
    'أَكْتُبُ وَأَحْفَظُ': ['I write and memorise', 'J’écris et je mémorise', 'Escribo y memorizo', 'Saya tulis dan hafal', 'Yazıyorum ve ezberliyorum'],
    '📜 أَحْفَظُ': ['📜 I memorise', '📜 Je mémorise', '📜 Memorizo', '📜 Saya hafal', '📜 Ezberliyorum'],
    '🎵 أُنْشُودَةُ الْوَحْدَةِ': ['🎵 The unit’s song', '🎵 La chanson de l’unité', '🎵 La canción de la unidad', '🎵 Lagu unit', '🎵 Ünitenin şarkısı'],
    'طَابِقِ الْكَلِمَةَ بِصُورَتِهَا': ['Match the word to its picture', 'Associe le mot à son image', 'Une la palabra con su imagen', 'Padankan perkataan dengan gambarnya', 'Kelimeyi resmiyle eşleştir'],
    'طَابِقِ الْكَلِمَةَ بِجِذْرِهَا': ['Match the word to its root', 'Associe le mot à sa racine', 'Une la palabra con su raíz', 'Padankan perkataan dengan akar katanya', 'Kelimeyi köküyle eşleştir'],
    'رَكِّبِ الْكَلِمَةَ': ['Build the word', 'Construis le mot', 'Forma la palabra', 'Bina perkataan', 'Kelimeyi oluştur'],
    'صَحِيحٌ أَمْ خَطَأٌ؟': ['True or false?', 'Vrai ou faux ?', '¿Verdadero o falso?', 'Betul atau salah?', 'Doğru mu yanlış mı?'],
}


def write_help(levels):
    ui = dict(LESSON_HELP)
    for level in levels:
        for u in importlib.import_module(f'child.lv{level:02d}').UNITS:
            assert len(u['help']) == 5, u['title']
            ui[u['title']] = list(u['help'])
    out = HERE.parent.parent / 'academy' / 'child-help.js'
    rows = ',\n'.join(f'  {json.dumps(k, ensure_ascii=False)}:{json.dumps(v, ensure_ascii=False)}' for k, v in ui.items())
    out.write_text('// Children levels 2–15 (books/child/lvNN.py): help-language versions of unit titles, lesson titles and the fixed\n'
                   '// headings, in the order of helpIndexes: en, fr, es, ms, tr. Generated by books/child/to_site.py.\n'
                   f'export const childUi = {{\n{rows},\n}};\n')


def main(levels=LEVELS):
    cur = json.loads(CURRICULUM.read_text())
    for level in levels:
        lessons, assessments = build(level)
        keep = [l for l in cur['lessons'] if not (l['track'] == 'child' and l['level'] == level)]
        at = max(i for i, l in enumerate(keep) if l['track'] == 'child' and l['level'] < level) + 1
        cur['lessons'] = keep[:at] + lessons + keep[at:]
        cur['unitAssessments'] = [x for x in cur['unitAssessments'] if not (x['track'] == 'child' and x['level'] == level)] + assessments
        print(f'child level {level}:', len(lessons), 'lessons,', sum(len(l['blocks']) for l in lessons), 'activities')
    CURRICULUM.write_text(json.dumps(cur, ensure_ascii=False, indent=2) + '\n')
    write_help(LEVELS)
    import runpy
    runpy.run_path(str(HERE.parent.parent / 'scripts' / 'unit_checks.py'), run_name='__main__')


if __name__ == '__main__':
    main([int(x) for x in sys.argv[1:]] or LEVELS)
