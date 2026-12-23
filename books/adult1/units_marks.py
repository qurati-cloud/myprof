"""Book 1, units 5–7: short vowels, sukun, madd, tanween, shadda, the article and taa marbuta."""
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from engine import Ex, Session, Unit, Exam, ExamSec, ar, bare, clusters  # noqa: E402
from activities import act  # noqa: E402
from adult1.data import GROUPS, CONVO, NAMES_AV, SIMILAR  # noqa: E402

ALL = [l for g in GROUPS for l in g if l != 'أ']
FA, KA, DA, SU, SH = '\u064e', '\u0650', '\u064f', '\u0652', '\u0651'

U5 = dict(
    no=5, color='#1a7f37', title='الْكَسْرَةُ وَالضَّمَّةُ وَالسُّكُونُ', marks='الكسرة والضمة والسكون',
    parts=[
        dict(name='الْكَسْرَةُ', short='الكسرة', rule=['بَ ← <span class=hl>بِ</span>', 'كَتَبَ — <span class=hl>شَرِبَ</span>'],
             rule_head='الْكَسْرَةُ (ـِ) تَحْتَ الْحَرْفِ: بِ تِ ثِ',
             sylls=[l + KA for l in ALL], contrast=[(l + FA, l + KA) for l in 'بسمكلدنر'],
             words=[('شَرِبَ', '🥤', 'drank'), ('سَمِعَ', '👂', 'heard'), ('فَهِمَ', '💡', 'understood'), ('لَعِبَ', '⚽', 'played'),
                    ('رَكِبَ', '🚲', 'rode'), ('ضَحِكَ', '😄', 'laughed'), ('عَمِلَ', '👷', 'worked'), ('فَرِحَ', '😊', 'was happy'),
                    ('حَزِنَ', '😢', 'was sad'), ('لَبِسَ', '👕', 'put on'), ('تَعِبَ', '😓', 'got tired'), ('صَعِدَ', '🧗', 'climbed')]),
        dict(name='الضَّمَّةُ', short='الضمة', rule=['بَ ← بِ ← <span class=hl>بُ</span>', 'كَتَبَ ← <span class=hl>كُتِبَ</span>'],
             rule_head='الضَّمَّةُ (ـُ) فَوْقَ الْحَرْفِ: بُ تُ ثُ',
             sylls=[l + DA for l in ALL], contrast=[(l + KA, l + DA) for l in 'بسمكلدنر'],
             words=[('كُتِبَ', '📝', 'was written'), ('فُتِحَ', '🔓', 'was opened'), ('أُخِذَ', '🤲', 'was taken'), ('غُسِلَ', '🧼', 'was washed'),
                    ('رُسِمَ', '🎨', 'was drawn'), ('طُبِخَ', '🍳', 'was cooked'), ('أُكِلَ', '🍽️', 'was eaten'), ('كَبُرَ', '📈', 'grew up'),
                    ('صَغُرَ', '📉', 'became small'), ('قَرُبَ', '➡️', 'came near'), ('بَعُدَ', '↔️', 'was far'), ('حَسُنَ', '👍', 'became good')]),
        dict(name='السُّكُونُ', short='السكون', rule=['أَ + <span class=hl>بْ</span> = أَبْ', 'مِ + <span class=hl>نْ</span> = مِنْ', 'يَ + <span class=hl>كْ</span> + تُ + بُ = يَكْتُبُ'],
             rule_head='السُّكُونُ (ـْ): الْحَرْفُ بِلَا حَرَكَةٍ',
             sylls=['أَبْ', 'أَتْ', 'إِذْ', 'مِنْ', 'عَنْ', 'هَلْ', 'لَمْ', 'قَدْ', 'كَمْ', 'بَلْ', 'قُمْ', 'لَنْ', 'أُمْ', 'إِنْ', 'هُمْ', 'كُنْ'],
             contrast=[('مِنَ', 'مِنْ'), ('عَنِ', 'عَنْ'), ('كَتَبَ', 'كَتَبْتُ'), ('ذَهَبَ', 'ذَهَبْتُ'), ('يَكْتُبُ', 'أَكْتُبُ'), ('جَلَسَ', 'جَلَسْتُ')],
             words=[('يَكْتُبُ', '✍️', 'writes'), ('يَذْهَبُ', '🚶', 'goes'), ('يَجْلِسُ', '🪑', 'sits'), ('يَشْرَبُ', '🥤', 'drinks'),
                    ('يَسْمَعُ', '👂', 'hears'), ('يَفْتَحُ', '🔓', 'opens'), ('يَلْعَبُ', '⚽', 'plays'), ('يَعْمَلُ', '👷', 'works'),
                    ('يَسْكُنُ', '🏠', 'lives'), ('يَدْرُسُ', '📚', 'studies'), ('كَتَبْتُ', '✍️', 'I wrote'), ('ذَهَبْتُ', '🚶', 'I went'),
                    ('مِنْ', '⬅️', 'from'), ('هَلْ', '❓', 'question word'), ('لَمْ', '🚫', 'did not'), ('كَمْ', '🔢', 'how many')]),
    ],
    sentences=['هَلْ تَكْتُبُ؟ نَعَمْ، أَكْتُبُ.', 'هَلْ تَشْرَبُ؟ نَعَمْ، أَشْرَبُ.', 'هَلْ ذَهَبْتَ؟ نَعَمْ، ذَهَبْتُ.', 'مِنْ أَيْنَ أَنْتَ؟',
               'لَمْ أَفْهَمْ.', 'كَتَبْتُ وَرَسَمْتُ.', 'يَجْلِسُ وَيَكْتُبُ.', 'هَلْ تَعْمَلُ؟ نَعَمْ، أَعْمَلُ.', 'أَيْنَ تَسْكُنُ؟',
               'شَرِبْتُ وَأَكَلْتُ.', 'لَعِبَ وَفَرِحَ.', 'سَمِعْتُ وَفَهِمْتُ.'],
)

U6 = dict(
    no=6, color='#bf3989', title='الْمُدُودُ وَالتَّنْوِينُ', marks='المدود والتنوين',
    parts=[
        dict(name='الْمَدُّ بِالْأَلِفِ', short='المد بالألف', rule=['بَ ← <span class=hl>بَا</span>', 'نَمَ ← <span class=hl>نَامَ</span>'],
             rule_head='الْأَلِفُ بَعْدَ الْفَتْحَةِ تَمُدُّ الصَّوْتَ: بَا',
             sylls=[l + FA + 'ا' for l in ALL], contrast=[(l + FA, l + FA + 'ا') for l in 'بسمكلدنق'],
             words=[('نَامَ', '😴', 'slept'), ('قَالَ', '💬', 'said'), ('زَارَ', '🏠', 'visited'), ('طَارَ', '🕊️', 'flew'),
                    ('بَاعَ', '🏪', 'sold'), ('سَافَرَ', '🧳', 'travelled'), ('كِتَابِي', '📖', 'my book'), ('بَابِي', '🚪', 'my door'),
                    ('سَاعَتِي', '⌚', 'my watch'), ('نَادَى', '📣', 'called'), ('جَارِي', '🏘️', 'my neighbour'), ('حَالِي', '🙂', 'my condition')]),
        dict(name='الْمَدُّ بِالْوَاوِ وَالْيَاءِ', short='المد بالواو والياء', rule=['بُ ← <span class=hl>بُو</span>', 'بِ ← <span class=hl>بِي</span>', 'يَقُولُ — فِي — أَبِي'],
             rule_head='الْوَاوُ بَعْدَ الضَّمَّةِ، وَالْيَاءُ بَعْدَ الْكَسْرَةِ: بُو بِي',
             sylls=[l + DA + 'و' for l in ALL[:14]] + [l + KA + 'ي' for l in ALL[:14]],
             contrast=[(l + DA, l + DA + 'و') for l in 'بسمك'] + [(l + KA, l + KA + 'ي') for l in 'بسمك'],
             words=[('يَقُولُ', '💬', 'says'), ('يَزُورُ', '🏠', 'visits'), ('يَطِيرُ', '🕊️', 'flies'), ('يَبِيعُ', '🏪', 'sells'),
                    ('أَعِيشُ', '🏡', 'I live'), ('يَقُومُ', '🧍', 'stands up'), ('فِي', '📥', 'in'), ('أَبِي', '👨', 'my father'),
                    ('أَخِي', '👦', 'my brother'), ('قَلَمِي', '✏️', 'my pen'), ('بَيْتِي', '🏠', 'my house'), ('عِيدِي', '🎉', 'my holiday')]),
        dict(name='التَّنْوِينُ', short='التنوين', rule=['بَابٌ = بَابُنْ', 'بَابًا = بَابَنْ', 'بَابٍ = بَابِنْ'],
             rule_head='التَّنْوِينُ: نُونٌ سَاكِنَةٌ نَسْمَعُهَا وَلَا نَكْتُبُهَا: ـٌ ـً ـٍ',
             sylls=['بَابٌ', 'بَابًا', 'بَابٍ', 'قَلَمٌ', 'قَلَمًا', 'قَلَمٍ', 'وَلَدٌ', 'وَلَدًا', 'وَلَدٍ', 'بَيْتٌ', 'بَيْتًا', 'بَيْتٍ'],
             contrast=[('بَابُ', 'بَابٌ'), ('قَلَمَ', 'قَلَمًا'), ('بَيْتِ', 'بَيْتٍ'), ('وَلَدُ', 'وَلَدٌ'), ('كِتَابَ', 'كِتَابًا'), ('سُوقِ', 'سُوقٍ')],
             words=[('كِتَابٌ', '📖', 'book'), ('قَلَمٌ', '✏️', 'pen'), ('بَيْتٌ', '🏠', 'house'), ('وَلَدٌ', '👦', 'boy'),
                    ('رَجُلٌ', '👨', 'man'), ('طَالِبٌ', '🧑‍💻', 'student'), ('طَبِيبٌ', '👨‍⚕️', 'doctor'), ('كَبِيرٌ', '🐘', 'big'),
                    ('صَغِيرٌ', '🐭', 'small'), ('جَدِيدٌ', '✨', 'new'), ('جَمِيلٌ', '🌸', 'beautiful'), ('سُوقٌ', '🛒', 'market'),
                    ('دِيكٌ', '🐓', 'rooster'), ('بَحْرٌ', '🌊', 'sea'), ('خُبْزٌ', '🍞', 'bread'), ('صَدِيقٌ', '🤝', 'friend')]),
    ],
    sentences=['أَنَا طَالِبٌ.', 'هُوَ طَبِيبٌ.', 'بَيْتِي كَبِيرٌ.', 'قَلَمِي جَدِيدٌ.', 'هَلْ عِنْدَكَ كِتَابٌ؟', 'نَعَمْ، عِنْدِي كِتَابٌ.',
               'أَبِي طَبِيبٌ.', 'أَخِي طَالِبٌ.', 'قَرَأْتُ كِتَابًا جَدِيدًا.', 'سَمِعْتُ صَوْتًا جَمِيلًا.', 'زُرْتُ صَدِيقًا.',
               'نَامَ وَلَدٌ صَغِيرٌ.', 'يَبِيعُ رَجُلٌ خُبْزًا.', 'أَعِيشُ فِي بَيْتٍ جَمِيلٍ.'],
)

U7 = dict(
    no=7, color='#7d4e00', title='الشَّدَّةُ وَ«الْ» وَالتَّاءُ الْمَرْبُوطَةُ', marks='الشدة وأل والتاء المربوطة',
    parts=[
        dict(name='الشَّدَّةُ', short='الشدة', rule=['مُعَلْ + لِمٌ = <span class=hl>مُعَلِّمٌ</span>', 'أُمْ + مِي = <span class=hl>أُمِّي</span>'],
             rule_head='الشَّدَّةُ (ـّ): حَرْفَانِ: الْأَوَّلُ سَاكِنٌ، وَالثَّانِي مُتَحَرِّكٌ',
             sylls=['بَّ', 'بِّ', 'بُّ', 'مَّ', 'مِّ', 'مُّ', 'لَّ', 'لِّ', 'لُّ', 'دَّ', 'دِّ', 'دُّ'],
             contrast=[('قَطَعَ', 'قَطَّعَ'), ('عَلِمَ', 'عَلَّمَ'), ('دَرَسَ', 'دَرَّسَ'), ('حَمَامٌ', 'حَمَّامٌ'), ('حَمَلَ', 'حَمَّلَ'), ('كَسَرَ', 'كَسَّرَ')],
             words=[('مُعَلِّمٌ', '👨‍🏫', 'teacher'), ('سُكَّرٌ', '🍬', 'sugar'), ('رُمَّانٌ', '🔴', 'pomegranate'), ('تُفَّاحٌ', '🍎', 'apples'),
                    ('أُمِّي', '👩', 'my mother'), ('جَدِّي', '👴', 'my grandfather'), ('يُحِبُّ', '❤️', 'loves'), ('أُحِبُّ', '❤️', 'I love'),
                    ('كَرَّرَ', '🔁', 'repeated'), ('عَلَّمَ', '👨‍🏫', 'taught'), ('حَمَّامٌ', '🛁', 'bathroom'), ('صَفٌّ', '🏫', 'class')]),
        dict(name='«الْ» الْقَمَرِيَّةُ وَالشَّمْسِيَّةُ', short='أل القمرية والشمسية',
             rule=['🌙 قَمَرٌ ← <span class=hl>الْقَمَرُ</span>: نَقْرَأُ اللَّامَ', '☀️ شَمْسٌ ← <span class=hl>الشَّمْسُ</span>: لَا نَقْرَأُ اللَّامَ، وَنُشَدِّدُ الْحَرْفَ',
                   'فِي الْبَيْتِ: لَا نَقْرَأُ الْأَلِفَ فِي وَسَطِ الْكَلَامِ'],
             rule_head='«الْ» تَجْعَلُ الِاسْمَ مَعْرُوفًا',
             sylls=['الْبَابُ', 'الْقَمَرُ', 'الْكِتَابُ', 'الْوَلَدُ', 'الْجَمَلُ', 'الْفِيلُ', 'الشَّمْسُ', 'السُّوقُ', 'النُّورُ', 'الدِّيكُ', 'الرَّجُلُ', 'الطَّالِبُ'],
             contrast=[('قَمَرٌ', 'الْقَمَرُ'), ('شَمْسٌ', 'الشَّمْسُ'), ('بَابٌ', 'الْبَابُ'), ('سُوقٌ', 'السُّوقُ'), ('وَلَدٌ', 'الْوَلَدُ'), ('رَجُلٌ', 'الرَّجُلُ')],
             words=[('الْبَابُ', '🚪', 'the door'), ('الْقَمَرُ', '🌙', 'the moon'), ('الْكِتَابُ', '📖', 'the book'), ('الْجَمَلُ', '🐪', 'the camel'),
                    ('الْمَاءُ', '💧', 'the water'), ('الْعِنَبُ', '🍇', 'the grapes'), ('الشَّمْسُ', '☀️', 'the sun'), ('السُّوقُ', '🛒', 'the market'),
                    ('النُّورُ', '💡', 'the light'), ('الدِّيكُ', '🐓', 'the rooster'), ('التُّفَّاحُ', '🍎', 'the apples'), ('اللَّيْلُ', '🌃', 'the night')]),
        dict(name='التَّاءُ الْمَرْبُوطَةُ', short='التاء المربوطة', rule=['مَدْرَسَة<span class=hl>ٌ</span>: نَقِفُ عَلَيْهَا هَاءً: مَدْرَسَهْ', 'طَالِبٌ ← طَالِبَ<span class=hl>ةٌ</span>'],
             rule_head='التَّاءُ الْمَرْبُوطَةُ (ة ـة) فِي آخِرِ الِاسْمِ',
             sylls=['ـةٌ', 'ـةً', 'ـةٍ', 'ةٌ', 'ةً', 'ةٍ'], contrast=[('طَالِبٌ', 'طَالِبَةٌ'), ('مُعَلِّمٌ', 'مُعَلِّمَةٌ'), ('كَبِيرٌ', 'كَبِيرَةٌ'), ('جَمِيلٌ', 'جَمِيلَةٌ'), ('صَغِيرٌ', 'صَغِيرَةٌ'), ('جَدِيدٌ', 'جَدِيدَةٌ')],
             words=[('مَدْرَسَةٌ', '🏫', 'school'), ('سَيَّارَةٌ', '🚗', 'car'), ('غُرْفَةٌ', '🛏️', 'room'), ('مَدِينَةٌ', '🏙️', 'city'),
                    ('طَالِبَةٌ', '👩‍💻', 'student (f)'), ('مُعَلِّمَةٌ', '👩‍🏫', 'teacher (f)'), ('شَجَرَةٌ', '🌳', 'tree'), ('وَرَقَةٌ', '📄', 'paper'),
                    ('سَاعَةٌ', '⌚', 'watch'), ('بَطَّةٌ', '🦆', 'duck'), ('قِطَّةٌ', '🐈', 'cat'), ('حَقِيبَةٌ', '👜', 'bag')]),
    ],
    sentences=['الْبَابُ كَبِيرٌ.', 'الشَّمْسُ جَمِيلَةٌ.', 'السَّيَّارَةُ جَدِيدَةٌ.', 'الْمُعَلِّمُ فِي الصَّفِّ.', 'الطَّالِبَةُ فِي الْمَدْرَسَةِ.',
               'أُحِبُّ التُّفَّاحَ.', 'أَشْرَبُ الشَّايَ.', 'الْوَلَدُ يَقْرَأُ الْكِتَابَ.', 'الْغُرْفَةُ صَغِيرَةٌ.', 'الْمَدِينَةُ كَبِيرَةٌ.',
               'أُمِّي فِي الْبَيْتِ.', 'جَدِّي يُحِبُّ الشَّايَ.'],
)

SPECS = {5: U5, 6: U6, 7: U7}


def listen_pairs(rnd, contrast, n):
    items = []
    for i in range(n):
        a, b = contrast[i % len(contrast)]
        say = rnd.choice([a, b])
        opts = [a, b]
        rnd.shuffle(opts)
        items.append((say, opts))
    return items


def vowel_items(rnd, words, n):
    """Strip the vowel from one letter; the learner hears the word and writes the vowel."""
    out = []
    ws = words[:]
    rnd.shuffle(ws)
    for w in ws[:n]:
        out.append((bare(w), w))
    return out


def missing(rnd, words, n):
    out = []
    ws = words[:]
    rnd.shuffle(ws)
    for w in ws[:n]:
        cl = clusters(w)
        cand = [i for i, c in enumerate(cl) if len(c) > 1 and c[0] != 'ا'] or [0]
        idx = rnd.choice(cand)
        right = cl[idx]
        alts = {right[0] + m for m in (FA, KA, DA, SU) if m not in right} - {right}
        sim = [s + right[1:] for s in SIMILAR.get(right[0], '')[:1]]
        opts = list(dict.fromkeys([right] + sim + sorted(alts)))[:3]
        rnd.shuffle(opts)
        out.append((w, idx, opts))
    return out


def unit_exam(spec, model, seed):
    rnd = random.Random(seed)
    words = [w for p in spec['parts'] for w, _e, _g in p['words']]
    contrast = [c for p in spec['parts'] for c in p['contrast']]
    rnd.shuffle(words)
    secs = [
        ExamSec('اسمع وضع دائرة', 5, Ex('listen_circle', listen_pairs(rnd, contrast[rnd.randrange(3):], 5)), 'علامة لكل إجابة صحيحة.'),
        ExamSec('اسمع واكتب الحركات', 4, Ex('vowel', vowel_items(rnd, words, 4), title='اِسْتَمِعْ، وَاكْتُبِ الْحَرَكَاتِ عَلَى الْكَلِمَةِ.', en='Listen and add the vowels.'),
                'علامة لكل كلمة مشكولة صحيحًا؛ نصف علامة إذا أخطأ في حركة واحدة.'),
        ExamSec('اكتب الحرف الناقص بحركته', 3, Ex('missing', missing(rnd, words[4:], 3)), 'علامة لكل إجابة.'),
        ExamSec('الإملاء', 5, Ex('dictation', words[7:9] + rnd.sample(spec['sentences'], 1) + words[9:11]),
                'علامة لكل عنصر؛ تُخصم نصف علامة لكل حركة خاطئة، ولا تقل علامة العنصر عن الصفر.'),
    ]
    oral = [dict(title='القراءة الجهرية (فردية)', sheet='اِقْرَأْ بِصَوْتٍ عَالٍ.', marks=3, card='   '.join(rnd.sample(spec['sentences'], 3)),
                 marking='علامة لكل جملة تُقرأ صحيحة الحركات. لا يُحاسب على البطء.')]
    return Exam(f'اختبار الوحدة {ar(spec["no"])}', model, 30, secs, oral=oral)


def std_plan(kind, focus, ex_note, act_ids, diff, tips=None, materials='بطاقات، سبورة.'):
    acts = ' ثم '.join(act(a) for a in act_ids)
    if kind == 'read':
        steps = [('٥ د', 'تهيئة', f'{act(23)}: مراجعة كلمات الحصة السابقة.'),
                 ('١٠ د', 'عرض', f'يعرض المعلم «{focus}» بصندوق القاعدة: يكتب المثال على السبورة، وينطقه ببطء ثم بسرعة عادية، ويطلب من المتعلمين ملاحظة الفرق بين الكلمتين. لا يذكر مصطلحًا قبل أن يسمع المتعلمون الفرق.'),
                 ('١٥ د', 'تطبيق موجه', ex_note),
                 ('١٠ د', 'نشاط', acts),
                 ('٥ د', 'ختام', 'بطاقة الخروج، وقراءة فردية سريعة لثلاثة متعلمين.')]
    elif kind == 'write':
        steps = [('٥ د', 'تهيئة', f'{act(3)} بالكلمات الجديدة.'),
                 ('١٥ د', 'عرض', f'يكتب المعلم على سبورة مسطرة ببطء، ويبين مكان الحركة ({focus}) فوق الحرف أو تحته، وأن الحركات تُكتب بعد إتمام الكلمة.'),
                 ('٢٠ د', 'تطبيق موجه', ex_note),
                 ('٥ د', 'ختام', acts)]
    elif kind == 'dict':
        steps = [('٥ د', 'تهيئة', f'{act(8)}.'),
                 ('٢٠ د', 'الإملاء', ex_note),
                 ('١٠ د', 'تصحيح', 'يعرض المعلم الصواب، ويصحح كل متعلم ورقته بالقلم الملون، ويكتب الخطأ صحيحًا ثلاث مرات.'),
                 ('١٠ د', 'لعبة', acts)]
    steps = [(t, l, x) for t, l, x in steps]
    return dict(materials=materials, steps=steps, diff=diff, tips=tips)


def build_marks_unit(no):
    sp = SPECS[no]
    cv = CONVO[no]
    rnd = random.Random(no * 1000)
    P = sp['parts']
    allwords = [w for p in P for w, _e, _g in p['words']]
    sessions = []

    def read_session(p, extra_title=''):
        exs = [Ex('rule', p['rule'], head=p['rule_head']),
               Ex('syll', p['sylls'], cols=7 if len(p['sylls']) > 14 else 6),
               Ex('listen_circle', listen_pairs(rnd, p['contrast'], 5)),
               Ex('grid', [(w, emo) for w, emo, _g in p['words']], cols=4, ins='words')]
        plan = std_plan('read', p['short'],
                        'التمرين ٢ بالقراءة المتدرجة؛ ثم التمرين ٣: يقرأ المعلم من المفتاح، والمتعلمون يحيطون ما يسمعون. ثم التمرين ٤: كلمات مع الصور، يشرح المعلم المعنى بالإشارة.',
                        [1, 2], 'للمتعثر: يقرأ المقاطع بإصبعه مع زميل متقدم. للمتقدم: يقرأ الكلمات بلا صور ويضع كل كلمة في جملة شفهية.',
                        tips='اجعل المتعلمين يحسّون بالحركة: الفتحة يفتح الفم، والكسرة ينخفض الفك، والضمة تُضم الشفتان، والسكون يُقطع الصوت.' if no == 5 else None)
        exit_ = [(f'يقرأ المتعلم: {w}', w) for w, _e, _g in p['words'][:3]]
        return Session('qiraa', p['name'] + extra_title, f'أن يقرأ المتعلم {p["short"]} في المقاطع والكلمات قراءة صحيحة.', exs, plan, exit_,
                       homework='قراءة التمرين ٤ لأحد أفراد الأسرة، ونسخ ثلاث كلمات.')

    def write_session(p, title):
        ws = [w for w, _e, _g in p['words']]
        exs = [Ex('trace', ws[:3], rep=2), Ex('copy', ws[3:6]), Ex('connect', ws[6:9])]
        plan = std_plan('write', p['short'], 'التمرين ١ (تمرير ثم كتابة)، ثم التمرين ٢ (نقل)، ثم التمرين ٣ (وصل الحروف بحركاتها). يتجول المعلم ويتأكد من كتابة الحركات.',
                        [6], 'للمتعثر: يكتب الكلمات بلا حركات أولًا ثم يضيفها مع المعلم. للمتقدم: يكتب جملة من التمرين.')
        return Session('kitaba', title, f'أن يكتب المتعلم كلمات فيها {p["short"]} بحركاتها كاملة.', exs, plan,
                       [(f'يكتب المتعلم من الذاكرة: {ws[0]}', ws[0])], homework='صفحة خط للكلمات الجديدة.')

    # 1, 2 read; 3 write; 4 convo; 5 read; 6 write; 7 convo; 8 read sentences; 9 dictation; 10 copy; 11 expression; 12 review
    sessions.append(read_session(P[0]))
    sessions.append(read_session(P[1]))
    sessions.append(write_session(P[0], 'أَكْتُبُ: ' + P[0]['name']))
    exs = [Ex('vocab', cv['phrases'][:6], cols=3), Ex('dialogue', cv['d1'], av=NAMES_AV), Ex('roleplay', cv['roles'])]
    plan = dict(materials='صور الموقف وبطاقات الأدوار.', steps=[
        ('٥ د', 'تهيئة', f'يمثل المعلم موقف «{cv["topic"]}» ويسأل: ماذا يقول الناس هنا؟'),
        ('١٠ د', 'المفردات', 'التمرين ١ بالصور؛ يقرأ المتعلمون الكلمات التي يعرفون حروفها، ويكررون الباقي سماعًا.'),
        ('١٥ د', 'الحوار', f'التمرين ٢: استماع مرتين، ثم {act(10)}.'),
        ('١٠ د', 'تمثيل', f'التمرين ٣: {act(11)} ثم {act(12)}.'),
        ('٥ د', 'ختام', 'زوجان أمام الصف، وتصحيح جماعي لأخطاء النطق.')],
        diff='للمتعثر: دور قصير. للمتقدم: يغيّر الحوار بمعلومات من حياته.')
    sessions.append(Session('muhadatha', cv['topic'] + ' (١)', 'أن يستعمل المتعلم عبارات الموقف في حوار قصير.', exs, plan,
                            [(f'يقول المعلم: {cv["d1"][0][1]}', cv['d1'][1][1])], homework='تطبيق الحوار في موقف حقيقي هذا الأسبوع.'))
    sessions.append(read_session(P[2]))
    sessions.append(write_session(P[1], 'أَكْتُبُ: ' + P[1]['name']))
    exs = [Ex('dialogue', cv['d2'], av=NAMES_AV), Ex('vocab', cv['phrases'][6:], cols=3), Ex('game', ['الدَّوَائِرُ الْمُتَقَابِلَةُ'])]
    plan = dict(materials='مساحة لدائرتين.', steps=[
        ('٥ د', 'تهيئة', f'{act(13)} بأسئلة الحصة الرابعة.'),
        ('١٥ د', 'الحوار', 'التمرين ١: استماع وتكرار ثم قراءة جماعية للحوار (يستطيع المتعلمون الآن قراءة أكثر كلماته).'),
        ('١٠ د', 'المفردات', 'التمرين ٢.'),
        ('١٠ د', 'لعبة', f'التمرين ٣: {act(12)}.'),
        ('٥ د', 'ختام', f'{act(15)}.')], diff='للمتعثر: يجيب فقط. للمتقدم: يقود الحوار.')
    sessions.append(Session('muhadatha', cv['topic'] + ' (٢)', 'أن يسأل المتعلم ويجيب في الموقف بطلاقة.', exs, plan,
                            [(f'يسأل المعلم: {cv["d2"][0][1]}', cv['d2'][1][1])], homework='تسجيل الحوار صوتيًا.'))
    match_w = rnd.sample([x for p in P for x in p['words'] if x[1]], 6)
    exs = [Ex('grid', sp['sentences'], cols=2, ins='sentences'), Ex('match', [(w, emo) for w, emo, _g in match_w], seed=no),
           Ex('split', rnd.sample(allwords, 3))]
    plan = std_plan('read', 'الجمل', f'التمرين ١ بالقراءة المتدرجة: صدى ثم جماعي ثم أزواج ثم فردي. ثم التمرينان ٢ و٣.', [10, 17],
                    'للمتعثر: جملتان فقط. للمتقدم: يمثل الجملة ويقرؤها زملاؤه.')
    sessions.append(Session('qiraa', 'أَقْرَأُ جُمَلًا', f'أن يقرأ المتعلم جملًا قصيرة فيها {sp["marks"]}.', exs, plan,
                            [(f'يقرأ المتعلم: {s}', s) for s in sp['sentences'][:2]], homework='قراءة الجمل لأحد أفراد الأسرة.'))
    dic = rnd.sample(allwords, 6) + rnd.sample(sp['sentences'], 2)
    exs = [Ex('dictation', dic), Ex('vowel', vowel_items(rnd, allwords, 6), title='اِسْتَمِعْ، وَاكْتُبِ الْحَرَكَاتِ.', en='Listen and add the vowels.')]
    plan = std_plan('dict', sp['marks'], 'التمرين ١: يملي المعلم كل عنصر مرتين؛ يكتب المتعلمون الحروف ثم الحركات. ثم التمرين ٢: ينطق المعلم الكلمة كاملة، ويكتب المتعلم حركاتها على الكلمة المجردة.',
                    [9], 'للمتعثر: إملاء الكلمات دون الجمل. للمتقدم: جملة إضافية من الذاكرة.')
    sessions.append(Session('imla', 'أَسْمَعُ وَأَكْتُبُ', f'أن يكتب المتعلم ما يسمعه بحركاته كاملة.', exs, plan,
                            [(f'يملي المعلم: {d}', d) for d in dic[:2]], homework='كتابة الكلمات الخاطئة ثلاث مرات.'))
    exs = [Ex('copy', sp['sentences'][:3]), Ex('missing', missing(rnd, allwords, 6))]
    plan = std_plan('write', 'الحركات', 'التمرين ١: نقل الجمل مع ترك مسافة بين الكلمات ووضع النقطة. ثم التمرين ٢.', [18],
                    'للمتعثر: جملة واحدة. للمتقدم: يكتب جملة جديدة على النمط نفسه.')
    sessions.append(Session('kitaba', 'أَكْتُبُ جُمَلًا', 'أن ينقل المتعلم جملًا قصيرة بخط واضح وحركات صحيحة.', exs, plan,
                            [('ينقل المتعلم جملة من السبورة.', sp['sentences'][0])], homework='نقل جملتين جديدتين.'))
    exs = [Ex('talk', cv['talk']), Ex('write', [], prompt='اُكْتُبْ جُمْلَتَيْنِ عَنْ نَفْسِكَ.', n=3,
                                        title='اُكْتُبْ جُمْلَتَيْنِ.', en='Write two sentences.', model=sp['sentences'][0])]
    plan = dict(materials='صور، صندوق صور.', steps=[
        ('٥ د', 'تهيئة', 'يعرض المعلم صورة ويسأل سؤالًا من الحوار.'),
        ('٢٠ د', 'تعبير شفهي', f'التمرين ١: لكل صورة سؤال وجواب بين الأزواج، ثم {act(20)}.'),
        ('١٥ د', 'تعبير كتابي', 'التمرين ٢: يكتب المتعلم جملتين عن نفسه على نمط جمل الوحدة؛ يساعده المعلم في الكلمات الجديدة على السبورة.'),
        ('٥ د', 'ختام', 'يقرأ ثلاثة متعلمين جملهم.')], diff='للمتعثر: يكمل جملة مكتوبة نصفها. للمتقدم: ثلاث جمل.')
    sessions.append(Session('tabir', 'أَتَكَلَّمُ وَأَكْتُبُ', 'أن يعبر المتعلم شفهيًا وكتابيًا بجمل قصيرة عن نفسه.', exs, plan,
                            [('يقول المتعلم جملتين في موضوع الوحدة.', 'إجابات متنوعة صحيحة.')], homework='كتابة جملتين جديدتين.'))
    rv = random.Random(no * 7)
    exs = [Ex('listen_circle', listen_pairs(rv, [c for p in P for c in p['contrast']], 5)),
           Ex('vowel', vowel_items(rv, allwords, 3), title='اِسْتَمِعْ، وَاكْتُبِ الْحَرَكَاتِ.', en='Listen and add the vowels.'),
           Ex('grid', rv.sample(sp['sentences'], 4), cols=2, ins='read_aloud'), Ex('game', ['بِنْغُو الْكَلِمَاتِ'])]
    plan = dict(materials='شبكات البنغو، نسخ الاختبار.', steps=[
        ('٥ د', 'مراجعة', 'التمرينان ١ و٢ ثم تصحيح جماعي.'),
        ('١٠ د', 'قراءة', 'التمرين ٣: قراءة جهرية فردية.'),
        ('٥ د', 'لعبة', f'{act(7)}.'),
        ('٢٥ د', 'اختبار الوحدة', 'أحد نماذج اختبار الوحدة في آخر هذا الفصل من الدليل.')], diff='علاج فوري لمن أخطأ في أكثر من ثلث الاختبار.')
    sessions.append(Session('muraja', 'أُرَاجِعُ', 'أن يراجع المتعلم الوحدة ويقيس تقدمه.', exs, plan))

    unit = Unit(no, sp['title'], f'{cv["topic"]} · قِرَاءَةٌ وَكِتَابَةٌ', [
        f'أَقْرَأُ {P[0]["name"]}، وَ{P[1]["name"]}، وَ{P[2]["name"]}.',
        'أَكْتُبُ الْكَلِمَاتِ بِحَرَكَاتِهَا.', 'أَقْرَأُ جُمَلًا قَصِيرَةً، وَأَكْتُبُهَا.', f'أَتَكَلَّمُ: {cv["topic"]}.'],
        sessions, color=sp['color'],
        t_goals={'القراءة': f'يقرأ {sp["marks"]} في المقاطع والكلمات والجمل قراءة صحيحة.',
                 'الكتابة': 'يكتب الكلمات والجمل القصيرة بحركاتها كاملة.',
                 'الإملاء': 'يكتب ما يسمعه بالحروف والحركات، ويميز الحركات سماعًا.',
                 'المحادثة': f'يستعمل عبارات موقف «{cv["topic"]}».',
                 'التعبير': 'يكتب جملتين عن نفسه على نمط جمل الوحدة.'},
        vocab=allwords + [p for p, _e, _g in cv['phrases']],
        materials=['بطاقات الكلمات والصور', 'سبورة مسطرة', 'بطاقات الأدوار', 'أقلام ملونة للتصحيح الذاتي'],
        cando=[f'أَقْرَأُ {p["name"]}.' for p in P] + cv['cando'],
        t_notes=['يبدأ المعلم كل حصة بدقيقتين من «جدار الكلمات».'])
    unit.exams = [unit_exam(sp, m, no * 31 + i) for i, m in enumerate(['أ', 'ب', 'ج'])]
    unit.words = allwords
    unit.sentences = sp['sentences']
    return unit


def marks_units():
    return [build_marks_unit(n) for n in (5, 6, 7)]
