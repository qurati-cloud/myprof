"""Book 5 monthly tests (two models each, out of 100) and the final test (three models). Everything is drawn from the units'
own material: the matn, the commentary exercises, the parsing items, morphology, rhetoric, spelling and the writing tasks."""
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from engine import Ex, Exam, ExamSec, ar  # noqa: E402
from adult5.data import MATN, N, S, I, B, T  # noqa: E402
from adult5.units import choose_items, dictation  # noqa: E402

GRADING = ('طريقة الحساب: المجموع = الكتابي (٧٠) + الشفهي (٣٠). التقدير: ٩٠–١٠٠ ممتاز، ٨٠–٨٩ جيد جدًا، ٧٠–٧٩ جيد (ناجح)، '
           'أقل من ٧٠: يحتاج إلى علاج ثم إعادة بنموذج آخر.')
R_HIFZ = 'معيار التسميع (١٠): صحة لفظ المتن ٥، ضبط الأواخر ٣، الطلاقة والوقف ٢.'
R_SHARH = 'معيار الشرح لكل سؤال (علامتان): التعريف أو القاعدة بلفظ صحيح علامة، والمثال الصحيح المعرب علامة.'
R_WRITE = 'معيار التعبير الكتابي (١٤): المضمون ٥، البناء (مقدمة وعرض وخاتمة) ٣، صحة اللغة ٤، الإملاء والترقيم ٢.'


def build_exam(title, model, units, seed, minutes=90):
    rnd = random.Random(seed)
    hifz = [h for n in units for h in N[n]['hifz']]
    hifz = rnd.sample(hifz, 10)
    bank = [a for _q, a in hifz]
    rnd.shuffle(bank)
    nahw = choose_items(*[N[n][k] for n in units for k in ('ex2', 'ex3', 'ex4')])
    irab = [x for n in units for x in N[n]['irab'][1]]
    sarf = choose_items(*[S[n][k] for n in units for k in ('ex6', 'ex7')])
    sarf_tr = [(s, t) for n in units for x in S[n]['ex6'] + S[n]['ex7'] if x[0] == 'transform' for s, t in x[3]]
    bal = choose_items(*[B[n]['ex'] for n in units])
    dic = [d for n in units for d in dictation(I[n])]
    imla = choose_items(*[I[n]['ex'] for n in units])
    w = rnd.choice(units)
    wp, wm = T[w]['task']
    secs = [
        ExamSec('الْمَتْنُ', 10, Ex('complete', hifz, bank=bank, title='أَكْمِلْ مِنَ الْمَتْنِ.', en='Complete from the matn.'),
                'علامة لكل كلمة من لفظ المتن؛ نصف علامة إذا صح المعنى واختلف اللفظ.'),
        ExamSec('النَّحْوُ', 10, Ex('choose', rnd.sample(nahw, 10)), 'علامة لكل إجابة.'),
        ExamSec('الْإِعْرَابُ', 12, Ex('irab', rnd.sample(irab, 6), title='أَعْرِبْ مَا تَحْتَهُ خَطٌّ.', en='Parse.'),
                'علامتان لكل كلمة: علامة للموقع، وعلامة للحكم والعلامة وسببها؛ يُحاسب على كل حركة.'),
        ExamSec('الصَّرْفُ', 10, Ex('transform', rnd.sample(sarf_tr, 5), example=sarf_tr[0], title='أَجِبْ كَمَا فِي الْمِثَالِ.', en='Do as in the example.')
                if len(sarf_tr) >= 6 else Ex('choose', rnd.sample(sarf, 10)), 'علامتان لكل تحويل صحيح بحروفه وحركاته (أو علامة لكل اختيار).'),
        ExamSec('الْبَلَاغَةُ', 8, Ex('choose', rnd.sample(bal, 8)), 'علامة لكل إجابة.'),
        ExamSec('الْإِمْلَاءُ', 6, Ex('dictation', rnd.sample(dic, 3)) if not imla else Ex('choose', rnd.sample(imla, 6)),
                'علامة لكل عنصر صحيح حروفًا وترقيمًا.'),
        ExamSec('التَّعْبِيرُ', 14, Ex('write', [], prompt=wp, n=14, title='اُكْتُبْ.', en='Write.', model=wm), R_WRITE),
    ]
    assert sum(s.marks for s in secs) == 70, sum(s.marks for s in secs)
    talk = [p for n in units for _e, p in N[n]['talk']]
    oral = [dict(title='تَسْمِيعُ الْمَتْنِ', sheet=f'سَمِّعْ مِنْ حِفْظِكَ: {MATN[rnd.choice(units)][0]}، ثُمَّ بَابًا آخَرَ يَخْتَارُهُ الْمُعَلِّمُ.', marks=10, marking=R_HIFZ),
            dict(title='الشَّرْحُ وَالْمُنَاقَشَةُ', sheet='أَجِبْ عَنِ الْأَسْئِلَةِ الْخَمْسَةِ بِلُغَتِكَ، وَمَثِّلْ.', marks=10, questions=rnd.sample(talk, 5), marking=R_SHARH),
            dict(title='إِعْرَابُ جُمْلَةٍ شَفَهِيًّا', sheet='أَعْرِبِ الْجُمْلَةَ كَلِمَةً كَلِمَةً.', marks=10,
                 card=rnd.choice(irab)[0], marking='علامتان لكل كلمة معربة إعرابًا تامًا (خمس كلمات).')]
    return Exam(title, model, minutes, secs, oral=oral, note=GRADING)


def monthly():
    return {1: [build_exam('اختبار الشهر الأول (الوحدات ١–٤)', m, [1, 2, 3, 4], 100 + k) for k, m in enumerate('أب')],
            2: [build_exam('اختبار منتصف المستوى (الوحدات ١–٧)', m, [1, 2, 3, 4, 5, 6, 7], 200 + k) for k, m in enumerate('أب')],
            3: [build_exam('اختبار الشهر الثالث (الوحدات ٩–١٢)', m, [9, 10, 11, 12], 300 + k) for k, m in enumerate('أب')],
            4: [build_exam('اختبار الشهر الرابع (الوحدات ١٣–١٥)', m, [13, 14, 15], 400 + k) for k, m in enumerate('أب')]}


def finals():
    alln = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15]
    return [build_exam('الاختبار النهائي للكتاب الخامس', m, alln, 500 + k, minutes=120) for k, m in enumerate('أبج')]
