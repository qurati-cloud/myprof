"""Book 5 «الْمَتْنُ», units 1–7 and 9–15: the Ajurrumiyya, chapter by chapter, with a simplified commentary taken from Dahlan's
sharh and the workbook, morphology from «أُسُسٌ فِي عِلْمِ الصَّرْفِ», spelling from «الْمُفْرَدُ الْعَلَمُ», and rhetoric and
expression from «عُقُودُ الْجُمَانِ». Twelve 45-minute sessions a unit, with teacher plans and three unit tests out of 20.

Weekly distribution: the matn 1, grammar commentary 2, parsing 1, conversation and memorising 1, morphology 2, rhetoric 1,
spelling with vocalising 1, expression 2, review and test 1.
"""
import random
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from engine import Ex, Session, Unit, Exam, ExamSec, ar  # noqa: E402
from activities import act  # noqa: E402
from adult5.data import MATN, N, S, I, B, T, UNIT_NOS, COLORS  # noqa: E402

TAGS = re.compile(r'<[^>]+>')
EN = {'choose': 'Choose.', 'classify': 'Sort the words.', 'tf': 'True or false?', 'complete': 'Complete.', 'transform': 'Do as in the example.',
      'qa': 'Answer.', 'mark': 'Answer as asked.', 'reorder': 'Put in order.'}


def mk(t, seed=0):
    """One exercise tuple from the data files → Ex."""
    k = t[0]
    if k == 'choose' or k == 'tf' or k == 'qa' or k == 'mark':
        return Ex(k, list(t[2]), title=t[1], en=EN[k])
    if k == 'classify':
        return Ex(k, list(t[3]), heads=list(t[2]), title=t[1], en=EN[k], seed=seed + 5)
    if k == 'complete':
        return Ex(k, list(t[3]), bank=list(t[2]), title=t[1], en=EN[k])
    if k == 'transform':
        return Ex(k, list(t[3]), example=t[2], title=t[1], en=EN[k])
    if k == 'reorder':
        return Ex(k, list(t[2]), title=t[1], en=EN[k], seed=seed + 3)
    raise ValueError(k)


def choose_items(*lists):
    """Choose items from choose exercises, and classify items turned into choose items (the word, the heads as options)."""
    out = []
    for exs in lists:
        for t in exs:
            if t[0] == 'choose':
                out += t[2]
            elif t[0] == 'classify':
                out += [(w, list(t[2]), t[2][c]) for w, c in t[3]]
    return out


def terms_rule(n):
    return Ex('rule', [f'<b>{t}</b>: {d}' for t, d in n['terms']], head='مُصْطَلَحَاتُ الْبَابِ', title='أَفْهَمُ الْمُصْطَلَحَاتِ.', en='Key terms.')


def hifz_ex(n, seed):
    bank = [a for _q, a in n['hifz']]
    random.Random(seed).shuffle(bank)
    return Ex('complete', n['hifz'], bank=bank, title='أُكْمِلُ الْمَتْنَ مِنْ حِفْظِي.', en='Complete the matn from memory.')


def dictation(i):
    text = i['dict'][1]
    parts = [s.strip() for s in re.split(r'(?<=[.؛!؟])\s+', text) if s.strip()]
    return parts


def unit_exam(no, model, seed):
    """Three parallel models out of 20: the matn 3, choose 4, parsing 4, morphology 3, rhetoric 2, spelling 2, oral recitation 2."""
    rnd = random.Random(seed)
    n, s, i, b = N[no], S[no], I[no], B[no]
    hifz = rnd.sample(n['hifz'], min(3, len(n['hifz'])))
    bank = [a for _q, a in hifz]
    rnd.shuffle(bank)
    ch = choose_items(n['ex2'], n['ex3'], n['ex4'])
    sarf = choose_items(s['ex6'], s['ex7']) or []
    sarf_tr = [t for t in s['ex6'] + s['ex7'] if t[0] == 'transform']
    if sarf_tr:
        tr = sarf_tr[0]
        sarf_ex = Ex('transform', rnd.sample(tr[3], min(3, len(tr[3]))), example=tr[2], title=tr[1], en=EN['transform'])
    else:
        sarf_ex = Ex('choose', rnd.sample(sarf, 3))
    bal = choose_items(b['ex'])
    bal_ex = Ex('choose', rnd.sample(bal, 2)) if len(bal) >= 2 else mk(b['ex'][0])
    dic = dictation(i)
    secs = [
        ExamSec('الْمَتْنُ', 3, Ex('complete', hifz, bank=bank, title='أَكْمِلْ مِنَ الْمَتْنِ.', en='Complete from the matn.'),
                'علامة لكل كلمة صحيحة من لفظ المتن؛ نصف علامة إذا صح المعنى واختلف اللفظ.'),
        ExamSec('اخْتَرِ الْجَوَابَ الصَّحِيحَ', 4, Ex('choose', rnd.sample(ch, min(4, len(ch)))), 'علامة لكل إجابة.'),
        ExamSec('الْإِعْرَابُ', 4, Ex('irab', rnd.sample(n['irab'][1], min(4, len(n['irab'][1]))), title=n['irab'][0], en='Parse.'),
                'علامة لكل كلمة: نصف للموقع، ونصف للحكم والعلامة؛ يُحاسب على كل حركة لأن السؤال سؤال إعراب.'),
        ExamSec('الصَّرْفُ', 3, sarf_ex, 'علامة لكل إجابة صحيحة بحروفها وحركاتها.'),
        ExamSec('الْبَلَاغَةُ', 2, bal_ex, 'علامة لكل إجابة.'),
        ExamSec('الْإِمْلَاءُ', 2, Ex('dictation', rnd.sample(dic, min(2, len(dic)))),
                'علامة لكل جملة صحيحة حروفًا وترقيمًا؛ نصف علامة إذا كان فيها خطأ واحد.'),
    ]
    oral = [dict(title='تَسْمِيعُ الْمَتْنِ (فَرْدِيٌّ)', sheet=f'سَمِّعْ مِنْ حِفْظِكَ مَتْنَ «{MATN[no][0]}»، ثُمَّ أَجِبْ عَنْ سُؤَالٍ.', marks=2,
                 questions=[p for _e, p in rnd.sample(n['talk'], min(2, len(n['talk'])))],
                 marking='علامة للتسميع (صحة اللفظ وضبط الأواخر)، وعلامة للشرح بجملتين صحيحتين مع مثال.')]
    return Exam(f'اختبار الوحدة {ar(no)}', model, 40, secs, oral=oral)


def build_unit(no):
    head, matn = MATN[no]
    n, s, i, b, t = N[no], S[no], I[no], B[no], T[no]
    sessions = []
    sharh = [Ex('rule', lines, head=h, title='أَفْهَمُ الشَّرْحَ.', en='Commentary.') for h, lines in n['sharh']]
    split = n['split']

    # 1 — the matn: read, understand the terms, answer
    exs = [Ex('text', matn, heading=head, ins='text', rich=True), terms_rule(n), Ex('qa', n['mqa'], title='أُجِيبُ مِنَ الْمَتْنِ.', en='Answer from the matn.')]
    plan = dict(materials='الْمَتْنُ مكبرًا على لوح، أقلام ملونة لتلوين القيود والأقسام.', steps=[
        ('٥ د', 'تهيئة', 'يذكّر المعلم بما يعرفه المتعلمون من الكتب السابقة عن الباب، ويسأل: مَاذَا تَعْرِفُ عَنْهُ؟'),
        ('١٥ د', 'المتن', 'التمرين ١: يقرأ المعلم المتن قراءة مجودة مضبوطة، ثم يقرؤه المتعلمون جملة جملة، ويلونون التعريف والأقسام والأمثلة.'),
        ('١٢ د', 'المصطلحات', 'التمرين ٢: يشرح المعلم كل مصطلح بمثال من عنده ثم من المتعلمين.'),
        ('١٠ د', 'الفهم', 'التمرين ٣: يجيب المتعلمون من لفظ المتن، ثم بلغتهم.'),
        ('٣ د', 'ختام', 'يحفظ المتعلمون الجملة الأولى من المتن في الصف.')],
        diff='للمتعثر: يكتفي بالتعريف وقسم واحد. للمتقدم: يعد الأقسام ويمثل لكل قسم بمثال جديد.',
        tips='المتن يُحفظ بلفظه؛ والشرح يُفهم ولا يُحفظ. قسّم حفظ المتن على أيام الأسبوع.')
    sessions.append(Session('qiraa', f'أَقْرَأُ الْمَتْنَ: {head}', 'أن يقرأ المتعلم متن الباب قراءة مضبوطة، ويفهم مصطلحاته وأقسامه.', exs, plan,
                            [(q, a) for q, a in n['mqa'][:2]], homework='قراءة المتن خمس مرات، وحفظ نصفه الأول.'))

    # 2 — commentary (1)
    exs = sharh[:split] + [mk(x, no) for x in n['ex2']]
    plan = dict(materials='بطاقات ملونة للأمثلة، سبورة.', steps=[
        ('٥ د', 'تهيئة', 'يسمّع متعلمان ما حفظاه من المتن.'),
        ('٢٠ د', 'الشرح', f'التمارين ١–{ar(split)}: يقرأ المعلم كل صندوق، ويكتب أمثلته ملونة، ويسأل: لِمَاذَا؟ ثم يمثل المتعلمون.'),
        ('١٧ د', 'التطبيق', 'بقية التمارين فرديًا، ثم تصحيح ثنائي مع التعليل بلفظ المتن.'),
        ('٣ د', 'ختام', 'يذكر كل متعلم مثالًا جديدًا على قاعدة اليوم.')],
        diff='للمتعثر: يحل البنود الأربعة الأولى من كل تمرين. للمتقدم: يؤلف بندين جديدين لزملائه.',
        tips='الشرح مأخوذ من شرح دحلان على الآجرومية ومن كتاب التطبيقات، مُيسَّرًا؛ فلا يزيد المعلم عليه خلافًا ولا تفريعًا.')
    sessions.append(Session('nahw', f'أَفْهَمُ وَأُطَبِّقُ (١): {n["sharh"][0][0]}', 'أن يفهم المتعلم الشرح الميسر للباب، ويطبقه في تمارين.', exs, plan,
                            [(q, a) for q, _o, a in choose_items(n['ex2'])[:2]] or [(TAGS.sub('', n['sharh'][0][1][0]), '—')],
                            homework='حفظ بقية المتن، وكتابة ثلاثة أمثلة على الشرح.'))

    # 3 — commentary (2)
    exs = sharh[split:] + [mk(x, no + 1) for x in n['ex3']]
    first = n['sharh'][split][0] if split < len(n['sharh']) else n['sharh'][-1][0]
    plan = dict(materials='بطاقات الكلمات، لوحة جدول الباب.', steps=[
        ('٥ د', 'تهيئة', f'{act(14)}: سؤال وجواب سريع على قاعدة الحصة السابقة.'),
        ('١٥ د', 'الشرح', 'صناديق الشرح: قراءة، ثم أمثلة من المتعلمين، ثم تلخيص في جدول على السبورة.'),
        ('٢٠ د', 'التطبيق', 'التمارين فرديًا ثم تصحيح جماعي مع التعليل.'),
        ('٥ د', 'ختام', 'بطاقة الخروج.')],
        diff='للمتعثر: يعمل مع زميل بالجدول أمامه. للمتقدم: يستخرج أمثلة الباب من نص المتن نفسه.')
    sessions.append(Session('nahw', f'أَفْهَمُ وَأُطَبِّقُ (٢): {first}', 'أن يكمل المتعلم فهم الباب، ويميز أقسامه بالتطبيق.', exs, plan,
                            [(q, a) for q, _o, a in choose_items(n['ex3'])[:2]] or [('يذكر المتعلم قسمين من أقسام الباب.', '—')],
                            homework='إعادة حل تمرين من تمارين الحصة في الدفتر.'))

    # 4 — parsing
    exs = [Ex('irab', n['irab'][1], title=n['irab'][0], en='Parse.')] + [mk(x, no + 2) for x in n['ex4']]
    exs.append(Ex('game', ['مَنْ يُعْرِبُ أَسْرَعَ؟', 'يَكْتُبُ الْمُعَلِّمُ جُمْلَةً مِنْ أَمْثِلَةِ الْمَتْنِ، وَتُعْرِبُهَا الْفِرَقُ كَلِمَةً كَلِمَةً؛ لِكُلِّ كَلِمَةٍ صَحِيحَةٍ نُقْطَةٌ.']))
    plan = dict(materials='لوحة «خطوات الإعراب».', steps=[
        ('٥ د', 'تهيئة', 'يراجع المعلم خطوات الإعراب: الموقع، والحكم، والعلامة وسببها.'),
        ('٢٠ د', 'الإعراب', 'التمرين ١: يعرب المعلم الكلمة الأولى بصوت عالٍ، ثم المتعلمون أزواجًا، ثم فرديًا.'),
        ('١٠ د', 'تطبيق', 'بقية التمارين فرديًا.'),
        ('١٠ د', 'لعبة', 'التمرين الأخير.')],
        diff='للمتعثر: يعرب باللوحة. للمتقدم: يعرب الجملة كلها.',
        tips='الإعراب يُحاسب فيه على كل كلمة وحركة، في الصف وفي المنصة.')
    sessions.append(Session('nahw', 'أُعْرِبُ', 'أن يعرب المتعلم أمثلة الباب إعرابًا تامًا.', exs, plan,
                            [(f'يعرب المتعلم «{w}» في: {sen}', a) for sen, w, a in n['irab'][1][:2]], homework='إعراب ثلاث جمل من أمثلة المتن.'))

    # 5 — conversation and memorising
    exs = [Ex('talk', n['talk'], title='أَتَكَلَّمُ عَنِ الْبَابِ.', en='Talk about the chapter.'), Ex('roleplay', n['roles']), hifz_ex(n, no)]
    plan = dict(materials='بطاقات الأدوار.', steps=[
        ('٥ د', 'تهيئة', 'يسمّع ثلاثة متعلمين المتن.'),
        ('١٥ د', 'النقاش', f'التمرين ١ بطريقة {act(12)}؛ يجيب كل متعلم بثلاث جمل ومثال.'),
        ('١٥ د', 'لعب الأدوار', f'التمرين ٢: {act(11)}؛ «الْمُعَلِّمُ» يسأل و«الطَّالِبُ» يجيب من المتن، ثم يتبادلان.'),
        ('١٠ د', 'الحفظ', 'التمرين ٣ فرديًا بلا نظر إلى المتن، ثم تصحيح ذاتي.')],
        diff='للمتعثر: يُعطى أول كل جملة. للمتقدم: يسمّع المتن كاملًا ويشرحه.')
    sessions.append(Session('muhadatha', 'أَتَحَاوَرُ وَأُسَمِّعُ', 'أن يشرح المتعلم الباب بلغته، ويسمّع المتن.', exs, plan,
                            n['hifz'][:2], homework='تسميع المتن كاملًا لأحد أفراد الأسرة.'))

    # 6 — morphology (1)
    rules = [Ex('rule', lines, head=h, title='أَتَعَلَّمُ.', en='I learn.') for h, lines in s['rule']]
    exs = rules + [mk(x, no + 3) for x in s['ex6']]
    plan = dict(materials='الميزان الصرفي (ف ع ل) مكبرًا.', steps=[
        ('٥ د', 'تهيئة', f'{act(14)}: يقول المعلم كلمة، فيقول المتعلم جذرها ووزنها.'),
        ('٢٠ د', 'القاعدة', f'صناديق «أَتَعَلَّمُ» ({s["src"]}): قراءة، ثم أمثلة على السبورة.'),
        ('١٨ د', 'التطبيق', 'التمرين الأخير فرديًا ثم تصحيح جماعي بضبط كامل.'),
        ('٢ د', 'ختام', 'مثال جديد من كل متعلم.')],
        diff='للمتعثر: البنود الثلاثة الأولى. للمتقدم: يبحث عن أمثلة في متن الوحدة.',
        tips='أسئلة الصرف يُحاسب فيها المتعلم على كل حرف وحركة.')
    sessions.append(Session('sarf', f'أُصَرِّفُ: {s["rule"][0][0]}', f'أن يفهم المتعلم {s["rule"][0][0]} ويطبقه.', exs, plan,
                            [(TAGS.sub('', s['rule'][0][1][0]), '—')][:1], homework='كتابة خمسة أمثلة جديدة.'))

    # 7 — morphology (2)
    exs = [mk(x, no + 4) for x in s['ex7']] + [Ex('selfcheck', s['cando'])]
    plan = dict(materials='بطاقات الكلمات.', steps=[
        ('٥ د', 'تهيئة', 'مراجعة القاعدة بثلاثة أمثلة سريعة.'),
        ('٣٠ د', 'التطبيق', 'التمارين فرديًا، ثم يقرأ المتعلمون الإجابات بضبط كامل ويعللون.'),
        ('٥ د', 'تقويم', 'قائمة «أَسْتَطِيعُ».'),
        ('٥ د', 'ختام', f'{act(6)} بكلمات من الوحدة.')],
        diff='للمتعثر: نصف البنود. للمتقدم: يؤلف جملة بكل إجابة.')
    sessions.append(Session('sarf', 'أُطَبِّقُ فِي الصَّرْفِ', 'أن يطبق المتعلم قاعدة الصرف تطبيقًا مستقلًا.', exs, plan,
                            [(q, a) for q, _o, a in choose_items(s['ex7'])[:2]] or [('يذكر المتعلم وزن كلمة من المتن.', '—')],
                            homework='حل ثلاثة بنود جديدة يؤلفها المتعلم ويصححها مع زميل.'))

    # 8 — rhetoric
    exs = [Ex('rule', b['rule'], head=b['head'], title='أَتَعَلَّمُ.', en='I learn.')] + [mk(x, no + 5) for x in b['ex']]
    plan = dict(materials='الشواهد مكتوبة على بطاقات.', steps=[
        ('٥ د', 'تهيئة', 'يقرأ المعلم شاهدًا شعريًا ويسأل: مَا الَّذِي جَعَلَهُ جَمِيلًا؟'),
        ('١٥ د', 'القاعدة', 'التمرين ١: قراءة الصندوق، ثم شرح كل مصطلح بشاهده.'),
        ('٢٠ د', 'التطبيق', 'بقية التمارين أزواجًا، ثم تصحيح جماعي مع التعليل.'),
        ('٥ د', 'ختام', 'يأتي كل متعلم بمثال من كلامه.')],
        diff='للمتعثر: الشواهد النثرية أولًا. للمتقدم: يبحث عن شاهد في نص قرأه.',
        tips='البلاغة من «الْمَبْدَأِ فِي الْبَلَاغَةِ» (عقود الجمان)، وصلتها بالنحو ظاهرة: المسند إليه هو الفاعل والمبتدأ...')
    sessions.append(Session('adab', f'أَتَذَوَّقُ: {b["head"]}', f'أن يعرف المتعلم {b["head"]}، ويستخرجه من الشواهد.', exs, plan,
                            [(q, a) for q, _o, a in choose_items(b['ex'])[:2]] or [('يعرّف المتعلم المصطلح.', TAGS.sub('', b['rule'][0]))],
                            homework='جمع شاهدين على الدرس.'))

    # 9 — spelling and vocalising the matn
    exs = [Ex('rule', i['rule'], head=i['head'], title='أَتَعَلَّمُ.', en='I learn.')] + [mk(x, no + 6) for x in i['ex']]
    exs += [Ex('dictation', dictation(i)), Ex('vocalize', matn[:2], heading=f'{head} (بِلَا تَشْكِيلٍ)', ins='vocalize')]
    plan = dict(materials='سبورة، أقلام ملونة، المتن بلا تشكيل.', steps=[
        ('٨ د', 'الظاهرة', 'التمرين ١: يكتب المعلم الأمثلة ويلوّن موضع الظاهرة.'),
        ('١٢ د', 'التطبيق', 'تمارين الإملاء فرديًا مع التعليل.'),
        ('١٢ د', 'الإملاء', 'يملي المعلم كل جملة مرتين، ثم يكتب الصواب، ويصحح كل متعلم ورقته.'),
        ('١٣ د', 'الضبط', 'التمرين الأخير: يضبط المتعلم المتن من حفظه وفهمه، ويعلل حركة كل آخر.')],
        diff='للمتعثر: الجملتان الأوليان. للمتقدم: يضبط المتن كله.',
        tips='من هذا الكتاب يُحاسب المتعلم في الإملاء على علامات الترقيم كلها. الظاهرة من «الْمُفْرَدِ الْعَلَمِ فِي رَسْمِ الْقَلَمِ».')
    sessions.append(Session('imla', f'أَكْتُبُ صَحِيحًا: {i["head"]}', f'أن يطبق المتعلم قاعدة {i["head"]}، ويضبط المتن.', exs, plan,
                            [(f'يملي المعلم: {d}', d) for d in dictation(i)[:2]], homework='نسخ المتن بخط حسن مضبوطًا.'))

    # 10 — expression: the concept
    exs = [Ex('rule', t['rule'], head=t['head'], title='أَتَعَلَّمُ.', en='I learn.')] + [mk(x, no + 7) for x in t['ex']]
    plan = dict(materials='نموذج مكبر، أقلام ملونة.', steps=[
        ('٥ د', 'تهيئة', 'يسأل المعلم: مَا الَّذِي يَجْعَلُ الْكِتَابَةَ وَاضِحَةً؟'),
        ('١٥ د', 'المفهوم', 'التمرين ١: قراءة وتلوين على النموذج.'),
        ('٢٠ د', 'التطبيق', 'بقية التمارين أزواجًا.'),
        ('٥ د', 'ختام', 'يخطط كل متعلم لموضوع الحصة القادمة في نقاط.')],
        diff='للمتعثر: سؤالان. للمتقدم: يطبق على نص المتن.',
        tips='مادة التعبير من «عقود الجمان»: ماهية التعبير، والترقيم، والربط، والتلخيص، والتصميم، والعنوان.')
    sessions.append(Session('tabir', f'أَتَعَلَّمُ الْكِتَابَةَ: {t["head"]}', f'أن يفهم المتعلم {t["head"]} ويطبقه.', exs, plan,
                            [('يذكر المتعلم فكرة الدرس.', TAGS.sub('', t['rule'][0]))], homework='التخطيط للكتابة في نقاط.'))

    # 11 — expression: writing
    wp, wm = t['task']
    exs = [Ex('write', [], prompt=wp, n=14, title='أَكْتُبُ.', en='I write.', model=wm), Ex('selfcheck', t['check'])]
    plan = dict(materials='المخطط الذي أعده المتعلم في البيت.', steps=[
        ('٥ د', 'تهيئة', 'يعرض المعلم مخطط متعلم واحد، ويحسنه الصف معًا.'),
        ('٢٨ د', 'الكتابة', 'التمرين ١: مسودة، ثم يتجول المعلم ويصحح بالقلم الأخضر.'),
        ('٧ د', 'مراجعة ذاتية', 'التمرين ٢، ثم تبادل مع زميل.'),
        ('٥ د', 'ختام', 'يقرأ متعلمان ما كتبا.')],
        diff='للمتعثر: يكمل نصًا يكتب المعلم أول كل فقرة فيه. للمتقدم: يضيف تشبيهًا أو طباقًا من درس البلاغة.',
        tips='معيار التصحيح: المضمون ٣٠٪، البناء ٢٥٪، صحة اللغة ٢٥٪، الإملاء والترقيم ٢٠٪.')
    sessions.append(Session('tabir', 'أَكْتُبُ', f'أن يكتب المتعلم مطبقًا: {t["head"]}.', exs, plan,
                            [('يقرأ المتعلم فقرته الأولى.', 'إجابات متنوعة صحيحة البناء.')], homework='تبييض النص بعد التصحيح.'))

    # 12 — review + unit test
    rv = random.Random(no * 7)
    allch = choose_items(n['ex2'], n['ex3'], n['ex4'])
    exs = [hifz_ex(n, no + 9), Ex('choose', rv.sample(allch, min(4, len(allch)))), Ex('selfcheck', n['cando'] + b.get('cando', []))]
    plan = dict(materials='نسخ اختبار الوحدة.', steps=[
        ('١٠ د', 'مراجعة', 'التمرينان ١ و٢، ثم تصحيح سريع.'),
        ('٥ د', 'تقويم ذاتي', 'التمرين ٣.'),
        ('٣٠ د', 'اختبار الوحدة', 'النموذج أ للصف، وب وج للإعادة والغائبين. التسميع فردي في الحصة أو في حصة المحادثة التالية.')],
        diff='من حصل على أقل من ١٤ من ٢٠ يُعطى خطة علاج: إعادة تمارين الحصص ٢–٤، ثم النموذج ب.')
    sessions.append(Session('muraja', 'أُرَاجِعُ وَأَخْتَبِرُ', 'أن يراجع المتعلم الوحدة ويقيس تقدمه.', exs, plan))

    unit = Unit(no, head, f'{s["rule"][0][0]} · {b["head"]} · {t["head"]}', [
        f'أَحْفَظُ الْمَتْنَ وَأَفْهَمُهُ: {head}.', f'أُصَرِّفُ: {s["rule"][0][0]}.', f'أَتَذَوَّقُ: {b["head"]}.',
        f'أَكْتُبُ صَحِيحًا: {i["head"]}.', f'أَكْتُبُ: {t["head"]}.'], sessions, color=COLORS[no],
        t_goals={'المتن': f'يقرأ متن «{head}» مضبوطًا ويحفظه ويشرح مصطلحاته.',
                 'النحو والإعراب': '، '.join(h for h, _l in n['sharh']),
                 'المحادثة': 'يشرح الباب بلغته، ويسأل ويجيب في لعب الأدوار.',
                 'الصرف': f'{s["rule"][0][0]} ({s["src"]}).',
                 'البلاغة': b['head'],
                 'الإملاء': i['head'],
                 'التعبير': f'{t["head"]}: {wp}'},
        vocab=[x for x, _d in n['terms']],
        materials=['المتن مكبرًا', 'لوحة خطوات الإعراب', 'الميزان الصرفي', 'بطاقات الأدوار', 'بطاقات الشواهد'],
        cando=n['cando'] + s['cando'] + b['cando'],
        t_notes=['يبدأ المعلم كل حصة بدقيقتين من تسميع المتن.',
                 'الشرح كله مأخوذ من المصادر المعتمدة للكتاب (شرح دحلان، كتاب التطبيقات، أسس في علم الصرف، المفرد العلم، عقود الجمان)، مُيسَّرًا.',
                 'التصحيح: نحاسب على علامات الترقيم والوقف، وعلى كل حركة في أسئلة الإعراب والصرف والضبط.'])
    unit.exams = [unit_exam(no, m, no * 31 + k) for k, m in enumerate(['أ', 'ب', 'ج'])]
    unit.words = [x for x, _d in n['terms']]
    unit.sentences = matn
    return unit


def all_units():
    return {k: build_unit(k) for k in UNIT_NOS}
