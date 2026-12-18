"""Book 1, units 1–4: the letters with fatha. Each unit is one week of 12 sessions."""
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from engine import Ex, Session, Unit, Exam, ExamSec, ar, bare, clusters  # noqa: E402
from activities import act  # noqa: E402
from adult1.data import LETTERS, GROUPS, SIMILAR, FATHA_VERBS, FATHA_SENTENCES, CONVO, NAMES_AV  # noqa: E402

F = '\u064e'  # fatha
COLORS = ['#1f6feb', '#0e7490', '#8250df', '#b35900']


def fs(l):
    return l + F


def forms_of(l):
    if l in 'اأدذرزو':
        return [l, l, 'ـ' + l, 'ـ' + l]
    return [l, l + 'ـ', 'ـ' + l + 'ـ', 'ـ' + l]


def known_upto(no):
    k = []
    for g in GROUPS[:no]:
        k += g
    return k


def words_for(no):
    known = set(known_upto(no))
    new = set(GROUPS[no - 1])
    ws = [w for w in FATHA_VERBS if set(bare(w[0])) <= known]
    fresh = [w for w in ws if set(bare(w[0])) & new]
    return fresh, ws


def listen_items(rnd, targets, known, n):
    items = []
    for i in range(n):
        t = targets[i % len(targets)]
        sim = [x for x in SIMILAR.get(t, '') if x in known and x != t]
        others = [x for x in known if x != t and x not in sim]
        rnd.shuffle(others)
        opts = ([t] + sim + others)[:4]
        rnd.shuffle(opts)
        items.append((fs(t), [fs(o) for o in opts]))
    return items


def circle_items(rnd, targets, known):
    items = []
    for t in targets:
        pool = [x for x in known if x != t]
        row = [rnd.choice(forms_of(t)) for _ in range(3)] + [rnd.choice(forms_of(rnd.choice(pool))) for _ in range(6)]
        rnd.shuffle(row)
        items.append((t, row))
    return items


def chains(rnd, new, known, n):
    out = set()
    while len(out) < n:
        a, b = rnd.choice(new), rnd.choice(known)
        if rnd.random() < .5:
            a, b = b, a
        if a != b:
            out.add(fs(a) + fs(b))
    return sorted(out)


def missing_items(rnd, words, n, known=None):
    items = []
    known = set(known or LETTERS)
    ws = words[:]
    rnd.shuffle(ws)
    for w in ws[:n]:
        cl = clusters(w)
        idx = rnd.randrange(len(cl))
        right = cl[idx]
        sim = [fs(x) for x in SIMILAR.get(right[0], '') if x in known][:2]
        extra = [fs(x) for x in sorted(known) if fs(x) != right]
        rnd.shuffle(extra)
        opts = list(dict.fromkeys([right] + sim + extra))[:3]
        rnd.shuffle(opts)
        items.append((w, idx, opts))
    return items


def unit_exam(no, model, seed, letters, words, known):
    rnd = random.Random(seed)
    wl = [w for w, _e, _g in words]
    rnd.shuffle(wl)
    conn = wl[:4] if len(wl) >= 4 else (wl + chains(rnd, letters, known, 4))[:4]
    dict_items = [fs(x) for x in rnd.sample(letters, 2)] + (wl[4:6] if len(wl) >= 6 else chains(rnd, letters, known, 2))
    oral_card = '   '.join(chains(rnd, letters, known, 4) + wl[:2])
    secs = [
        ExamSec('اسمع وضع دائرة', 5, Ex('listen_circle', listen_items(rnd, rnd.sample(letters, 5), known, 5)),
                'علامة لكل إجابة صحيحة.'),
        ExamSec('صل الحروف واكتب الكلمة', 4, Ex('connect', conn), 'علامة لكل كلمة صحيحة؛ نصف علامة إذا صح الوصل وأخطأ في حرف واحد.'),
        ExamSec('اكتب الحرف الناقص', 4, Ex('missing', missing_items(rnd, conn if len(wl) < 4 else wl, 4, known)), 'علامة لكل حرف صحيح.'),
        ExamSec('الإملاء', 4, Ex('dictation', dict_items), 'علامة لكل عنصر صحيح الحروف والحركات؛ نصف علامة إذا أخطأ في الحركة فقط.'),
    ]
    oral = [dict(title='القراءة الجهرية (فردية)', sheet='اِقْرَأْ بِصَوْتٍ عَالٍ.', marks=3, card=oral_card,
                 marking='نصف علامة لكل عنصر يُقرأ صحيحًا (٦ عناصر). لا يُحاسب على البطء.')]
    return Exam(f'اختبار الوحدة {ar(no)}', model, 30, secs, oral=oral)


def build_letter_unit(no):
    L = GROUPS[no - 1]
    A, B = L[:4], L[4:]
    known = known_upto(no)
    fresh, allw = words_for(no)
    words = fresh if len(fresh) >= 4 else allw
    rnd = random.Random(no * 1000)
    cv = CONVO[no]
    lname = lambda ls: '، '.join(ls)  # noqa: E731
    sy = lambda ls: ' '.join(fs(x) for x in ls)  # noqa: E731
    kws = '، '.join(f'{LETTERS[x][1]} {LETTERS[x][2]}' for x in L)
    wl = [w for w, _e, _g in words]
    rnd.shuffle(wl)
    gloss = {w: g for w, _e, g in words}
    word_cells = [(w, emo, g) for w, emo, g in words][:12]
    # No exercise repeats another: a word goes to one practice exercise of the unit (connect, split, dictation,
    # missing, copy); only when the unit has run out of words may it come back, and never in the same kind.
    practised, by_kind = set(), {}

    def take(kind, n):
        mine = by_kind.setdefault(kind, set())
        fresh = [w for w in wl if w not in practised]
        again = [w for w in wl if w in practised and w not in mine]
        out = (fresh + again)[:n]
        if len(out) < n:
            return []
        practised.update(out)
        mine.update(out)
        return out

    used_chains = set()

    def fresh_chains(r, n):
        """Letter pairs for a practice exercise, never the same pair twice in the unit."""
        out, tries = [], 0
        while len(out) < n and tries < 2000:
            tries += 1
            c = chains(r, L, known, 1)[0]
            if c not in used_chains:
                used_chains.add(c)
                out.append(c)
        return out

    def join_ins(items):
        return 'connect' if all(i in wl for i in items) else 'join'
    sentences = [s for s in FATHA_SENTENCES if set(bare(s).replace(' ', '').replace('.', '')) <= set(known)]

    def steps(*rows):
        return list(rows)

    sessions = []
    # 1–2: meet the letters
    for part, grp, nm in ((1, A, 'الْأَوَّلُ'), (2, B, 'الثَّانِي')):
        exs = [Ex('letter_cards', grp, ins='listen', cols=4),
               Ex('syll', [fs(x) for x in grp] + [fs(x) for x in reversed(grp)], cols=len(grp) * 2 if len(grp) < 5 else 4),
               Ex('listen_circle', listen_items(rnd, grp, known, 4))]
        hunt = circle_items(rnd, grp, known)  # used in the writing session, after the shapes are taught
        plan = dict(
            materials='بطاقات كبيرة للحروف ' + lname(grp) + '، وصور الكلمات المفتاحية.',
            steps=steps(
                ('٥ د', 'تهيئة', f'يعرض المعلم صور الكلمات المفتاحية ({", ".join(LETTERS[x][1] for x in grp)}) ويسأل: ما هذا؟ ثم ينطق الكلمة ويضخّم صوتها الأول. يكتشف المتعلمون أن كل كلمة تبدأ بصوت.'),
                ('١٠ د', 'عرض', f'يكتب المعلم كل حرف كبيرًا على السبورة، وينطق صوته مع الفتحة ({sy(grp)}) ثلاث مرات، ويذكر اسمه. يرسم الحرف ببطء مع بيان الاتجاه من اليمين، ويشير إلى عدد النقاط ومكانها. يكرر المتعلمون جماعيًا ثم في مجموعات ثم فرادى.'),
                ('١٥ د', 'تطبيق موجه', 'التمرينان ١ و٢: قراءة البطاقات والمقاطع بالقراءة المتدرجة. ثم التمرين ٣: يقرأ المعلم من المفتاح والمتعلمون يحيطون ما يسمعونه.'),
                ('١٠ د', 'نشاط', f'{act(1)} ثم {act(2)} بالحروف {lname(grp)}.'),
                ('٥ د', 'ختام', 'يشير المعلم إلى الحروف على السبورة بترتيب عشوائي فيقرؤها المتعلمون، ثم بطاقة الخروج. (صيد الحرف في أشكاله المختلفة يأتي في حصة الكتابة بعد تعلم الأشكال.)')),
            diff='للمتعثر: بطاقة حرف واحد يحملها طوال الحصة ويرفعها كلما سمعه. للمتقدم: يبحث عن كلمات يعرفها من لغته اليومية تبدأ بالحرف.',
            tips='انطق الصوت قصيرًا مع الفتحة (بَ) لا اسم الحرف (بَاءٌ) عند القراءة؛ الاسم للتعرف فقط.')
        exit_ = [(f'يشير المعلم إلى {fs(x)} على السبورة: ما هذا الصوت؟', fs(x)) for x in grp[:3]]
        sessions.append(Session('qiraa', f'أَتَعَرَّفُ عَلَى الْحُرُوفِ: {lname(grp)}', f'أن يتعرف المتعلم الحروف {lname(grp)} صوتًا وشكلًا مع الفتحة.',
                                exs, plan, exit_, homework=f'قراءة المقاطع {sy(grp)} في البيت خمس مرات لأحد أفراد الأسرة.'))
        if part == 1:
            # 3: writing group A
            exs = [Ex('forms', A), Ex('circle', hunt), Ex('trace', A + [fs(x) for x in A[:2]], rep=4)]
            plan = dict(materials='سبورة مسطرة، أقلام رصاص، كراسة خط.',
                        steps=steps(
                            ('٥ د', 'تهيئة', f'{act(3)}: يكتب المتعلمون {lname(A)} في الهواء وعلى كف الزميل.'),
                            ('١٥ د', 'عرض', 'يشرح المعلم أشكال الحرف في أول الكلمة ووسطها وآخرها (التمرين ١)، ويبين أين يجلس الحرف على السطر وأين ينزل تحته، وأن الكتابة من اليمين إلى اليسار. يكتب على سبورة مسطرة ببطء. ثم التمرين ٢: يصطاد المتعلمون الحرف في أشكاله التي تعلموها الآن.'),
                            ('٢٠ د', 'تطبيق موجه', 'التمرين ٣: يمرر المتعلمون القلم على الحروف المفرغة ثم يكتبون في السطر. يتجول المعلم ويصحح مسك القلم وجلسة الحرف على السطر.'),
                            ('٥ د', 'ختام', 'يكتب كل متعلم حرفًا يختاره على السبورة ويقرؤه.')),
                        diff='للمتعثر: الكتابة بالإصبع على الطاولة أولًا ثم بقلم عريض. للمتقدم: كتابة المقاطع متصلة.',
                        tips='كثير من الكبار يمسكون القلم بقوة زائدة؛ اطلب إرخاء اليد. لا تطلب السرعة في هذه المرحلة.')
            sessions.append(Session('kitaba', f'أَكْتُبُ: {lname(A)}', f'أن يكتب المتعلم {lname(A)} مفردة وفي أول الكلمة ووسطها وآخرها.', exs, plan,
                                    [(f'يكتب المتعلم {x} من الذاكرة', x) for x in A[:3]], homework='صفحة خط: كل حرف سطر واحد.'))
            # 4: conversation 1
            exs = [Ex('vocab', cv['phrases'][:6], cols=3), Ex('dialogue', cv['d1'], av=NAMES_AV), Ex('roleplay', cv['roles'])]
            plan = dict(materials='صور، بطاقات الأدوار.',
                        steps=steps(
                            ('٥ د', 'تهيئة', f'يمثل المعلم الموقف ({cv["topic"]}) بلا كلام أولًا، ويسأل المتعلمين بلغتهم المشتركة: ماذا تقولون في هذا الموقف؟'),
                            ('١٠ د', 'المفردات', 'التمرين ١: ينطق المعلم كل عبارة مع الإشارة والصورة، ويكرر المتعلمون. لا قراءة مطلوبة هنا: المتعلم يسمع ويقول.'),
                            ('١٥ د', 'الحوار', f'التمرين ٢: يقرأ المعلم الحوار مرتين بتمثيل، ثم {act(10)} شفهيًا: صدى ثم جماعي ثم أزواج.'),
                            ('١٠ د', 'تمثيل', f'التمرين ٣: {act(11)}، ثم {act(12)} لتكرار الحوار مع ثلاثة شركاء.'),
                            ('٥ د', 'ختام', 'يمثل زوجان أمام الصف؛ يصحح المعلم أخطاء النطق الشائعة جماعيًا.')),
                        diff='للمتعثر: يكتفي بثلاث عبارات. للمتقدم: يضيف عبارة من عنده.',
                        tips='المحادثة في الأسابيع الأولى سماعية شفهية؛ الحوار مكتوب ليقرأه المتعلم لاحقًا حين يتعلم الحروف.')
            sessions.append(Session('muhadatha', cv['topic'] + ' (١)', 'أن يستعمل المتعلم عبارات الموقف في حوار قصير.', exs, plan,
                                    [(f'يقول المعلم: {cv["d1"][0][1]} — بماذا ترد؟', cv['d1'][1][1])], homework='تطبيق الحوار مع أحد أفراد الأسرة أو زميل.'))
    # 5: discrimination
    pairs = [x for x in L if any(y in known for y in SIMILAR.get(x, ''))]
    odd_items = []
    for x in L[:5]:
        sim = [y for y in SIMILAR.get(x, '') if y in known] or [y for y in known if y != x][:1]
        y = sim[0]
        opts = [fs(x)] * 3 + [fs(y)]
        rnd.shuffle(opts)
        odd_items.append((opts, fs(y)))
    exs = [Ex('listen_circle', listen_items(rnd, pairs or L, known, 6)), Ex('odd', odd_items),
           Ex('syll', chains(rnd, L, known, 12), cols=4)]
    plan = dict(materials='بطاقات الحروف المتشابهة.',
                steps=steps(
                    ('٥ د', 'تهيئة', f'{act(23)}: مراجعة سريعة للحروف التي سبقت.'),
                    ('١٠ د', 'عرض', 'يكتب المعلم الحروف المتشابهة شكلًا متجاورة ويقارن نقاطها، ثم ينطق المتشابهة صوتًا ويبين مخرج كل صوت بالإشارة إلى الحلق أو اللسان أو الشفتين.'),
                    ('١٥ د', 'تطبيق موجه', f'التمرين ١ مع {act(2)}، ثم التمرين ٢ فرديًا.'),
                    ('١٠ د', 'قراءة', 'التمرين ٣: قراءة المقاطع المتصلة بالقراءة المتدرجة؛ ثم يقرأ كل متعلم سطرًا.'),
                    ('٥ د', 'ختام', 'بطاقة الخروج.')),
            diff='للمتعثر: يركز على زوج واحد من الحروف. للمتقدم: يقرأ المقاطع بسرعة مع ساعة توقيت.',
            tips='الحروف الحلقية (ع، ح، هـ، خ، غ) صعبة على غير العرب: كرر النطق أمام المرآة وبوضع اليد على الحلق.')
    sessions.append(Session('qiraa', 'أُمَيِّزُ الْحُرُوفَ الْمُتَشَابِهَةَ', 'أن يميز المتعلم الحروف المتشابهة في الشكل أو الصوت.', exs, plan,
                            [(f'ما الفرق بين {L[0]} و{(SIMILAR.get(L[0], "") or "؟")[0]}؟', 'عدد النقاط أو مكانها / المخرج')],
                            homework='قراءة التمرين ٣ مرتين.'))
    # 6: writing group B + connect
    conn6 = take('connect', 3) or fresh_chains(rnd, 3)
    exs = [Ex('forms', B), Ex('circle', hunt), Ex('trace', B + [fs(x) for x in B[:2]], rep=4), Ex('connect', conn6, ins=join_ins(conn6))]
    plan = dict(materials='سبورة مسطرة، بطاقات حروف.',
                steps=steps(
                    ('٥ د', 'تهيئة', f'{act(3)} بالحروف {lname(B)}.'),
                    ('١٠ د', 'عرض', 'التمرين ١: أشكال الحروف. ينبه المعلم إلى الحروف التي لا تتصل بما بعدها إن وجدت، ويكتب كلمة فيها حرف منفصل ليرى المتعلمون الفراغ الصغير بعده. ثم التمرين ٢: صيد الحرف في أشكاله.'),
                    ('١٥ د', 'تطبيق موجه', 'التمرين ٣ (تمرير وكتابة).'),
                    ('١٠ د', 'تطبيق', f'التمرين ٤ مع {act(5)}: تبني المجموعات الكلمات بالبطاقات ثم تكتبها.'),
                    ('٥ د', 'ختام', 'يقرأ كل متعلم الكلمة التي كتبها.')),
            diff='للمتعثر: يكتب الحروف مفردة فقط. للمتقدم: يصل ثلاث كلمات إضافية من التمرين ٤ في الحصة الثامنة.')
    sessions.append(Session('kitaba', f'أَكْتُبُ: {lname(B)}', f'أن يكتب المتعلم {lname(B)} ويصل الحروف في كلمة.', exs, plan,
                            [(f'يصل المتعلم: {" + ".join(clusters(conn6[0]))}', conn6[0])], homework='صفحة خط للحروف الجديدة.'))
    # 7: conversation 2
    exs = [Ex('dialogue', cv['d2'], av=NAMES_AV), Ex('vocab', cv['phrases'][6:], cols=3), Ex('game', ['سِلْسِلَةُ الْأَسْئِلَةِ'])]
    plan = dict(materials='كرة صغيرة.',
                steps=steps(
                    ('٥ د', 'تهيئة', 'يسأل المعلم أسئلة الحصة الرابعة سريعًا ليتذكر المتعلمون العبارات.'),
                    ('١٥ د', 'الحوار', f'التمرين ١: استماع وتكرار، ثم {act(10)} شفهيًا.'),
                    ('١٠ د', 'المفردات', 'التمرين ٢ مع الإشارات والصور.'),
                    ('١٠ د', 'لعبة', f'التمرين ٣: {act(13)} باستعمال أسئلة الحوارين.'),
                    ('٥ د', 'ختام', f'{act(15)}: متعلمان على الكرسي الساخن.')),
            diff='للمتعثر: يجيب ولا يسأل. للمتقدم: يسأل سؤالين متتاليين.')
    sessions.append(Session('muhadatha', cv['topic'] + ' (٢)', 'أن يسأل المتعلم ويجيب في الموقف دون النظر إلى الكتاب.', exs, plan,
                            [(f'يسأل المعلم: {cv["d2"][2][1]}', cv['d2'][3][1])], homework='تسجيل الحوار صوتيًا على الهاتف مع زميل.'))
    # 8: words
    exs = [Ex('grid', [(w, '', _g) for w, emo, _g in word_cells], cols=4, ins='words'),
           Ex('match', [(w, _g) for w, emo, _g in word_cells[:5]], seed=no),
           Ex('split', take('split', 4) or wl[:4])]
    if no == 4:
        exs.append(Ex('grid', sentences[:8], cols=2, ins='sentences'))
    plan = dict(materials='بطاقات الكلمات وصورها.',
                steps=steps(
                    ('٥ د', 'تهيئة', f'{act(1)} بالمقاطع.'),
                    ('١٠ د', 'عرض', 'يقرأ المعلم كل كلمة من التمرين ١ مقطعًا مقطعًا ثم متصلة، ويشرح معناها بالصورة أو التمثيل. ينبه إلى أن الكلمة أفعال ماضية (حدث في الماضي) دون مصطلحات.'),
                    ('١٥ د', 'تطبيق موجه', 'التمرينان ٢ و٣.' + (' ثم قراءة الجمل (التمرين ٤) بالقراءة المتدرجة.' if no == 4 else '')),
                    ('١٠ د', 'لعبة', f'{act(16)} بالكلمات وصورها، أو {act(7)}.'),
                    ('٥ د', 'ختام', 'يقرأ كل متعلم ثلاث كلمات يختارها.')),
            diff='للمتعثر: يقرأ مقطعًا مقطعًا بإصبعه. للمتقدم: يمثل الفعل ويقرؤه زملاؤه.')
    sessions.append(Session('qiraa', 'أَقْرَأُ كَلِمَاتٍ', 'أن يقرأ المتعلم كلمات من ثلاثة أحرف بالفتحة ويفهم معناها.', exs, plan,
                            [(f'يقرأ المتعلم: {w}', w) for w in wl[:3]], homework='قراءة التمرين ١ لأحد أفراد الأسرة.'))
    # 9: dictation
    dic = [fs(x) for x in rnd.sample(L, 4)] + (take('dictation', 4) or fresh_chains(rnd, 4))
    mis9 = take('missing', 6) or (take('missing', 3) + fresh_chains(rnd, 3))
    exs = [Ex('dictation', dic), Ex('missing', missing_items(rnd, mis9, 6, known))]
    plan = dict(materials='سبورة، أوراق صغيرة.',
                steps=steps(
                    ('٥ د', 'تهيئة', f'{act(8)} على السبورة.'),
                    ('٥ د', 'تهيئة للإملاء', 'يقرأ المتعلمون كلمات الإملاء من السبورة ثم يمسحها المعلم.'),
                    ('١٥ د', 'الإملاء', 'التمرين ١: يملي المعلم كل عنصر مرتين بوضوح، ويمهل المتعلمين. ثم يعرض الصواب، ويصحح كل متعلم ورقته بقلم ملون.'),
                    ('١٠ د', 'تطبيق', 'التمرين ٢: الحرف الناقص.'),
                    ('١٠ د', 'لعبة', f'{act(9)} بمقاطع الوحدة.')),
            diff='للمتعثر: يختار الحرف من ثلاث بطاقات بدل الكتابة. للمتقدم: إملاء كلمة إضافية من ذاكرته.',
            tips='التصحيح الذاتي بالقلم الملون أنفع من تصحيح المعلم وحده؛ ثم يجمع المعلم الأوراق ويسجل الأخطاء الشائعة.')
    sessions.append(Session('imla', 'أَسْمَعُ وَأَكْتُبُ', 'أن يكتب المتعلم ما يسمعه من حروف ومقاطع وكلمات.', exs, plan,
                            [(f'يملي المعلم: {d}', d) for d in dic[:2]], homework='كتابة كلمات الإملاء الخاطئة ثلاث مرات.'))
    # 10: copy words
    cw = take('copy', 4)
    cw_words = bool(cw)
    cw = [(w, gloss[w]) for w in cw] if cw else fresh_chains(rnd, 4)
    conn10 = take('connect', 4) or fresh_chains(rnd, 4)
    exs = [Ex('copy', cw, ins='copy5' if cw_words else 'copy5s'), Ex('memory', [x if isinstance(x, str) else x[0] for x in cw], ins='memory' if cw_words else 'memory_l'),
           Ex('connect', conn10, ins=join_ins(conn10))]
    plan = dict(materials='كراسة خط.',
                steps=steps(
                    ('٥ د', 'تهيئة', 'كتابة سريعة لحروف الوحدة على السبورة من المتعلمين.'),
                    ('٢٠ د', 'تطبيق موجه', f'التمرين ١: ينقل المتعلم {"كل كلمة" if cw_words else "كل مقطع"} خمس مرات على السطر. يتابع المعلم الاتصال والمسافة بين الكلمات وجلوس الحروف على السطر.'),
                    ('١٠ د', 'الكتابة من الذاكرة', f'التمرين ٢: يغلق المتعلم الكتاب على التمرين ١ (يطوي الصفحة) ويكتب {"الكلمات" if cw_words else "الأحرف"} من ذاكرته، ثم يفتح ويقارن ويصحح بقلم ملون.'),
                    ('٥ د', 'تطبيق', 'التمرين ٣: الوصل، ثم يقرأ الزملاء كلمات بعضهم.'),
                    ('٥ د', 'ختام', f'{act(6)} بكلمتين.')),
            diff='للمتعثر: ينقل كلمتين فقط بإتقان. للمتقدم: يكتب الكلمات من الذاكرة ثم يقارن.')
    sessions.append(Session('kitaba', 'أَنْقُلُ وَأَصِلُ', 'أن ينقل المتعلم الكلمات بخط واضح ويصل حروفها.', exs, plan,
                            [(f'يكتب المتعلم {cw0} من الذاكرة', cw0) for cw0 in [cw[0] if isinstance(cw[0], str) else cw[0][0]]], homework='نقل التمرين ١ مرة أخرى في الكراسة.'))
    # 11: expression
    exs = [Ex('talk', cv['talk']), Ex('write', [], title='اُكْتُبِ اسْمَكَ.', en='Write your name.', prompt='اِسْمِي:', n=2)]
    plan = dict(materials='صور، بطاقات بأسماء المتعلمين يكتبها المعلم.',
                steps=steps(
                    ('٥ د', 'تهيئة', 'يعيد المعلم عبارات الحوارين بسرعة مع الصور.'),
                    ('٢٠ د', 'تعبير شفهي', f'التمرين ١: يتحدث كل متعلم عن كل صورة بجملة. ثم {act(20)}.'),
                    ('١٥ د', 'كتابة الاسم', 'التمرين ٢: يكتب المعلم اسم كل متعلم بالعربية مشكولًا على بطاقة، فينقله المتعلم ويقرؤه. هذا أول نص شخصي يكتبه المتعلم.'),
                    ('٥ د', 'ختام', 'يعرّف كل متعلم بنفسه أمام الصف بجملتين.')),
            diff='للمتعثر: جملة واحدة لكل صورة. للمتقدم: سؤال وجواب لكل صورة.',
            tips='الأسماء غير العربية تُكتب بحروف عربية مشكولة؛ اتفق مع المتعلم على النطق أولًا.')
    sessions.append(Session('tabir', 'أَتَكَلَّمُ', 'أن يعبر المتعلم شفهيًا عن الموقف بجمل قصيرة، ويكتب اسمه.', exs, plan,
                            [('يقول المتعلم جملتين عن نفسه.', 'إجابات متنوعة، مثل: اِسْمِي... / أَنَا بِخَيْرٍ.')],
                            homework='كتابة الاسم خمس مرات، وقوله لأحد الجيران أو الزملاء بالعربية.'))
    # 12: review
    rv = random.Random(no * 7)
    exs = [Ex('listen_circle', listen_items(rv, L, known, 4)), Ex('connect', fresh_chains(rv, 3), ins='join'),
           Ex('missing', missing_items(rv, take('missing', 3) or fresh_chains(rv, 3), 3, known)),
           Ex('syll', [fs(x) for x in L] + (wl[:5] if wl else []), cols=4, ins='read_aloud'),
           Ex('game', ['بِنْغُو الْحُرُوفِ'])]
    plan = dict(materials='شبكات البنغو، نسخ من اختبار الوحدة.',
                steps=steps(
                    ('٥ د', 'مراجعة', 'التمارين ١–٣ فرديًا ثم تصحيح جماعي.'),
                    ('١٠ د', 'قراءة', 'التمرين ٤: قراءة جهرية فردية، والمعلم يسجل ملاحظاته على كل متعلم.'),
                    ('٥ د', 'لعبة', f'{act(7)}.'),
                    ('٢٥ د', 'اختبار الوحدة', 'يطبق المعلم أحد نماذج اختبار الوحدة (أ أو ب أو ج) في آخر هذا الفصل من الدليل. القراءة الجهرية تُختبر فرديًا أثناء انشغال الصف بالكتابي.')),
            diff='يُعطى من لم يتقن نموذجًا ثانيًا بعد علاج قصير في الحصة التالية.')
    sessions.append(Session('muraja', 'أُرَاجِعُ', 'أن يراجع المتعلم الوحدة ويقيس تقدمه.', exs, plan))

    unit = Unit(no, f'الْحُرُوفُ: {lname(L)}', f'{cv["topic"]} · قِرَاءَةٌ وَكِتَابَةٌ', [
        f'أَقْرَأُ الْحُرُوفَ: {lname(L)} مَعَ الْفَتْحَةِ.',
        'أَكْتُبُ الْحُرُوفَ وَحْدَهَا وَفِي الْكَلِمَةِ.',
        'أَقْرَأُ كَلِمَاتٍ قَصِيرَةً، وَأَكْتُبُهَا.',
        f'أَتَكَلَّمُ: {cv["topic"]}.'], sessions, color=COLORS[no - 1],
        t_goals={
            'القراءة': f'يتعرف الحروف {lname(L)} مع الفتحة صوتًا وشكلًا في مواضعها، ويقرأ مقاطع وكلمات من ثلاثة أحرف بلا خطأ.',
            'الكتابة': 'يكتب الحروف مفردة ومتصلة بخط واضح على السطر، وينقل الكلمات.',
            'الإملاء': 'يكتب ما يُملى عليه من حروف ومقاطع وكلمات الوحدة.',
            'المحادثة': f'يستعمل عبارات موقف «{cv["topic"]}» في حوار قصير.',
            'التعبير': 'يقول جملتين عن نفسه في الموقف، ويكتب اسمه.',
        },
        vocab=[w for w, _e, _g in word_cells] + [p for p, _e, _g in cv['phrases']],
        materials=['بطاقات الحروف', 'صور الكلمات المفتاحية: ' + kws, 'سبورة مسطرة', 'بطاقات الأدوار'],
        cando=[f'أَقْرَأُ: {sy(L)}.', 'أَكْتُبُ حُرُوفَ الْوَحْدَةِ.', 'أَقْرَأُ كَلِمَاتِ الْوَحْدَةِ.'] + cv['cando'],
        t_notes=['يبدأ المعلم كل حصة بدقيقتين من «جدار الكلمات» لمراجعة ما سبق.',
                 'المفتاح والإملاء وبطاقات الخروج في هذا الدليل فقط؛ لا تظهر في كتاب الطالب.'])
    unit.exams = [unit_exam(no, m, no * 31 + i, L, words, known) for i, m in enumerate(['أ', 'ب', 'ج'])]
    unit.words = wl
    unit.letters = L
    unit.bank = [(w, g) for w, _e, g in words[12:]]  # the unit's words not shown in session 8: met first when copied
    return unit


def letter_units():
    return [build_letter_unit(n) for n in (1, 2, 3, 4)]
