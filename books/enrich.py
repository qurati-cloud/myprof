"""Every book's sessions last a full hour (60 minutes).

The units are written as 45-minute sessions. This pass, run once over every book, adds to each session what the
author asked for, so a new book gets it without being written for it:

* more copying: «copy each word 5 times», then «write the words from memory»;
* translation both ways: Arabic → the learner's language (English or French), and English/French → Arabic;
* the plan's extra 15 minutes, with the steps that teach these exercises.

Rules that keep it honest:
* copying only uses letters whose writing has already been taught (a «forms» or «trace» exercise, or an earlier unit);
* translation only uses words the learner has met with their meaning (word lists, «new words», matching, copying) and can read;
* nothing is asked before it is taught: a session with nothing safe to add gets teacher-led practice instead;
* no exercise is repeated: a word goes to one of these exercises once in the whole book (copied, or translated, not
  both), and the words come from the unit itself (its bank of more words, then its own words), never brought back
  from earlier units (a review unit may use earlier words that were never copied or translated).
"""
import re

from engine import Ex, ar, bare
from texts_tr import TR

AR = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')
HOUR = 60


def minutes(step):
    return int(step[0].split()[0].translate(AR))


def mins(n):
    return f'{ar(n)} د'


def item_word(x):
    return x if isinstance(x, str) else x[0]


def glossed(ex):
    """(word, meaning) pairs an exercise shows with their meaning."""
    out = []
    if ex.kind == 'vocab':
        out += [(w, g) for w, _e, g in ex.items if g]
    elif ex.kind == 'grid':
        out += [(x[0], x[2]) for x in ex.items if isinstance(x, tuple) and len(x) == 3 and x[2]]
    elif ex.kind == 'match':
        out += [(w, g) for w, g in ex.items if g]
    elif ex.kind == 'copy':
        out += [x for x in ex.items if isinstance(x, tuple) and x[1]]
    return out


def letters_written(ex):
    if ex.kind == 'forms':
        return set(ex.items)
    if ex.kind == 'trace':
        return set(''.join(bare(x) for x in ex.items))
    return set()


def can_write(word, written):
    return set(bare(word).replace(' ', '')) <= written


class State:
    """What the learner can read, write and translate at this point of the book, and what was already practised."""

    def __init__(self, early_units):
        self.early = early_units  # units where reading is still being built (letters and marks)
        self.written = set()      # letters whose writing has been taught
        self.pairs = []           # (word, meaning) met so far in the book, oldest first
        self.unit_pairs = []      # (word, meaning) met so far in this unit
        self.all_letters = False
        self.copied = set()       # every word copied anywhere in the book (native copy exercises are reserved up front)
        self.translated = set()   # every word translated anywhere in the book

    def start_unit(self, unit):
        self.unit_pairs = []

    def meet(self, unit, x):
        for w, g in glossed(x):
            # during the letter units the conversation phrases are oral only: they cannot be read yet
            if unit.no in self.early and x.kind == 'vocab':
                continue
            if (w, g) not in self.pairs:
                self.pairs.append((w, g))
            if (w, g) not in self.unit_pairs:
                self.unit_pairs.append((w, g))

    def learn(self, unit, s):
        for x in s.exs:
            self.written |= letters_written(x)
            self.meet(unit, x)
        if unit.no not in self.early:
            self.all_letters = True

    def writable(self, w):
        return self.all_letters or can_write(w, self.written)


def is_review(unit):
    return getattr(unit, 'review', False) or not any(glossed(x) for s in unit.sessions for x in s.exs)


def candidates(unit, st, used, avoid=(), bank_first=False):
    """Words for a copying or translation exercise: met in this unit and the unit's bank of more words (copying takes
    the bank first, so the unit teaches more words), then (review units only) words met earlier in the book.
    Never a word already used for the same kind of exercise."""
    bank = [p for p in getattr(unit, 'bank', []) if p not in st.unit_pairs]
    pool = bank + list(st.unit_pairs) if bank_first else list(st.unit_pairs) + bank
    if is_review(unit):
        pool += [p for p in st.pairs if p not in pool]
    seen, out = set(), []
    for w, g in pool:
        if w in used or w in avoid or w in seen or not st.writable(w):
            continue
        seen.add(w)
        out.append((w, g))
    return out


def enrich_session(unit, s, i, st, book_no, before=()):
    """Add the hour's extra quarter to one session: exercises (student) and plan steps (teacher)."""
    steps = list(s.plan.get('steps', []))
    total = sum(minutes(x) for x in steps)
    if not steps or total >= HOUR:
        return
    extra = HOUR - total
    added = []
    kinds = {x.kind for x in s.exs}

    if s.sci == 'test':
        added.append((mins(extra), 'تصحيح جماعي وعلاج',
                      'بعد جمع الأوراق يحل المعلم الاختبار على السبورة مع المتعلمين سؤالًا سؤالًا، ويكتب كل متعلم في دفتره الكلمتين اللتين أخطأ فيهما خمس مرات. '
                      'يدوّن المعلم الأخطاء الشائعة ليعالجها في الحصة القادمة.'))
    else:
        # 1) copying, then writing from memory (only what the learner has been taught to write)
        words = []
        if 'copy' not in kinds:
            pool = candidates(unit, st, st.copied, avoid=st.translated, bank_first=True)
            met = {w for w, _g in st.unit_pairs}
            if len(pool) >= 3:
                pick_ = pool[:4]
                words = [w for w, _g in pick_]
                st.copied.update(words)
                n = len(s.exs) + 1
                new = [w for w in words if w not in met]
                s.exs.append(Ex('copy', pick_, ins='copy5'))
                s.exs.append(Ex('memory', words))
                for p in pick_:
                    if p not in st.unit_pairs:
                        st.unit_pairs.append(p)
                        st.pairs.append(p)
                how = ('كلمات جديدة مع معناها: يقرأ المعلم كل كلمة ويكررها المتعلمون، ويقرؤون معناها بلغتهم، ثم ' if new else '')
                added.append((mins(8), 'نسخ وكتابة من الذاكرة',
                              f'التمرين {ar(n)}: {how}ينقل المتعلم كل كلمة خمس مرات على السطر، ويقرؤها بصوت خافت وهو يكتب. '
                              f'ثم التمرين {ar(n + 1)}: يطوي الصفحة ويكتب الكلمات من ذاكرته، ثم يقارن ويصحح بقلم ملون.'))
            else:  # a letter unit with no new words left: the letters just taught, each with its vowel, not copied before
                traced = {x for ex in s.exs if ex.kind == 'trace' for x in ex.items}  # tracing is already copying them
                sylls = [x for ex in s.exs if ex.kind == 'syll' for x in ex.items
                         if isinstance(x, str) and len(bare(x)) >= 1 and st.writable(x)]
                sylls = list(dict.fromkeys(y for y in sylls if any(c in '\u064e\u064f\u0650' for c in y)))
                if len(sylls) < 3:
                    sylls = [l + '\u064e' for ex in s.exs if ex.kind == 'forms' for l in ex.items if l != 'ا']
                sylls = [y for y in sylls if y not in st.copied and y not in traced][:6]
                if len(sylls) >= 3:
                    st.copied.update(sylls)
                    words = sylls
                    n = len(s.exs) + 1
                    s.exs.append(Ex('copy', sylls, ins='copy5s'))
                    s.exs.append(Ex('memory', sylls, ins='memory_l'))
                    added.append((mins(8), 'نسخ وكتابة من الذاكرة',
                                  f'التمرين {ar(n)}: ينقل المتعلم كل مقطع خمس مرات على السطر، وينطقه وهو يكتب. '
                                  f'ثم التمرين {ar(n + 1)}: يطوي الصفحة ويكتب الأحرف من ذاكرته، ثم يقارن ويصحح بقلم ملون.'))
        # 2) translation, both ways. Sentences from the unit's own text in two sessions of the unit; words elsewhere.
        tr = TR.get((book_no, unit.no))
        text_kind = None
        if tr and s.sci == 'tabir' and not getattr(unit, '_tr_to_done', False):
            text_kind = 'tr_text_to'
            unit._tr_to_done = True
        elif tr and any(x.kind == 'text' for x in s.exs) and not getattr(unit, '_tr_from_done', False) and i > 1:
            text_kind = 'tr_text_from'
            unit._tr_from_done = True
        cap = 1 if unit.no in st.early else 2  # word translations per direction in one unit
        done = unit.__dict__.setdefault('_tr_count', {'tr_from': 0, 'tr_to': 0})
        if text_kind:
            n = len(s.exs) + 1
            if text_kind == 'tr_text_to':
                s.exs.append(Ex('tr_text_to', tr['to_ar']))
                added.append((mins(7), 'ترجمة إلى العربية',
                              f'التمرين {ar(n)}: يختار المتعلم الجملة بالإنجليزية أو بالفرنسية ويكتبها بالعربية مشكولة. '
                              'الجمل من نص الوحدة نفسه: بعد الكتابة يفتح المتعلم النص ويصحح بنفسه، ثم يقرأ جملته بصوت عال.'))
            else:
                s.exs.append(Ex('tr_text_from', tr['from_ar']))
                added.append((mins(7), 'ترجمة',
                              f'التمرين {ar(n)}: يكتب المتعلم معنى الجملتين بلغته (الإنجليزية أو الفرنسية). '
                              'يقرأ بعض المتعلمين ترجماتهم، ويبيّن المعلم أن الترجمة الجيدة تنقل المعنى لا الكلمات واحدة واحدة.'))
        elif s.sci not in ('muraja',):
            # words met in an earlier session (not the words this session presents or matches) and never copied:
            # every exercise brings different words
            met_before = set(before) | (set(st.pairs) if is_review(unit) else set())
            pool = [p for p in candidates(unit, st, st.translated, avoid=st.copied) if p[1] and p in met_before]
            want = 'tr_from' if (i + unit.no) % 2 else 'tr_to'
            if done[want] >= cap:
                want = 'tr_to' if want == 'tr_from' else 'tr_from'
            if done[want] < cap and len(pool) >= 4:
                items = pool[:5]
                n = len(s.exs) + 1
                done[want] += 1
                st.translated.update(w for w, _g in items)
                s.exs.append(Ex(want, items))
                if want == 'tr_from':
                    added.append((mins(7), 'ترجمة',
                                  f'التمرين {ar(n)}: يترجم المتعلم الكلمات العربية إلى لغته (الإنجليزية أو الفرنسية، يختار هو). '
                                  'يقرأ كل متعلم ترجمته، ويستعمل المعلم المفتاح للتصحيح. الهدف فهم المعنى لا الترجمة الحرفية.'))
                else:
                    added.append((mins(7), 'ترجمة إلى العربية',
                                  f'التمرين {ar(n)}: يقرأ المتعلم الكلمة بلغته (الإنجليزية أو الفرنسية، يختار هو) ويكتبها بالعربية مشكولة. '
                                  'يكتب المعلم الإجابات على السبورة فيصحح كل متعلم كلمته بنفسه.'))
        used = sum(minutes(x) for x in added)
        if used < extra:
            rest = extra - used
            seen = unit.__dict__.setdefault('_extra_seen', {})
            k = seen.get(s.sci, 0)
            seen[s.sci] = k + 1
            variants = EXTRA.get(s.sci, EXTRA['qiraa'])
            added.append((mins(rest), 'تدريب إضافي', variants[k % len(variants)]))
        elif used > extra:  # never more than the hour
            over = used - extra
            t, lb, tx = added[0]
            added[0] = (mins(minutes(added[0]) - over), lb, tx)

    # the extra steps go before the closing step
    close = steps[-1:] if steps and steps[-1][1] in ('ختام', 'تقويم') else []
    body = steps[:len(steps) - len(close)]
    s.plan['steps'] = body + added + close
    s.plan.setdefault('hour', True)


# Teacher-led practice for the minutes left. Several per science, so two sessions of one unit never get the same one.
EXTRA = {
    'qiraa': [
        'قراءة ثنائية: يقرأ كل زوج تمارين الحصة بالتناوب، واحد يقرأ والآخر يتابع بإصبعه ويصحح، ثم يتبادلان. '
        'يختم المعلم بقراءة فردية سريعة لثلاثة متعلمين لم يقرؤوا بعد.',
        'القراءة السريعة: يكتب المعلم على السبورة ثماني كلمات من الحصة، ويقرؤها كل متعلم بدوره والمعلم يعدّ الثواني؛ '
        'في الجولة الثانية يحاول كل متعلم أن يقرأ أسرع بلا خطأ.',
        'أين الكلمة؟ يقول المعلم كلمة من الحصة فيشير المتعلمون إليها في الكتاب ويقرؤونها بصوت عال، ثم يتولى متعلم دور المعلم.',
        'القراءة بالأدوار: يقرأ نصف الصف سطرًا والنصف الآخر السطر الذي بعده، ثم يتبادلان، ثم يقرأ متطوعون منفردين.',
        'البطاقات المقلوبة: يكتب المعلم كلمات الحصة على بطاقات مقلوبة، يقلب المتعلم بطاقة ويقرؤها ويقول معناها.',
    ],
    'kitaba': [
        'كتابة على السبورة: يأتي المتعلمون بالدور فيكتب كل واحد حرفًا أو كلمة يمليها المعلم، ويصحح الصف معه. '
        'ثم سطر إضافي في الكراسة لأصعب حرف في الحصة.',
        'الخط الجميل: يختار كل متعلم أجمل كلمة كتبها اليوم ويعيد كتابتها ببطء في وسط صفحة، ثم يعرضها على زميله ويشرح لماذا اختارها.',
        'الكتابة على الظهر: يكتب متعلم حرفًا بإصبعه على ظهر زميله، فيكتبه الزميل في كراسته ويقرؤه، ثم يتبادلان.',
        'تصحيح الزميل: يتبادل الزملاء الكراسات، ويضع كل واحد دائرة حول أجمل حرف وخطًّا تحت حرف يحتاج إلى تحسين، ثم يعيد صاحبه كتابته.',
    ],
    'imla': [
        'تصحيح ذاتي: يقارن المتعلم إملاءه بالصواب على السبورة ويكتب كل كلمة أخطأ فيها ثلاث مرات.',
        'إملاء الزميل: يملي كل متعلم على زميله ثلاث كلمات من الوحدة، ثم يصححان معًا من الكتاب.',
        'الكلمة الطائرة: يكتب المعلم كلمة على السبورة ثلاث ثوان ثم يمسحها، ويكتبها المتعلمون من الذاكرة، ثم يعرضها للتصحيح.',
    ],
    'muhadatha': [
        'محادثة في مجموعات صغيرة: يكرر كل ثلاثة متعلمين الحوار مع تغيير معلومة واحدة (الاسم أو الرقم أو المكان)، '
        'ثم يقدّم كل فريق حواره أمام الصف.',
        'الدائرة: يقف المتعلمون في دائرتين متقابلتين، يتحاور كل اثنين متقابلين دقيقة، ثم تدور الدائرة الخارجية خطوة ويبدأ حوار جديد.',
        'السؤال المتسلسل: يسأل المعلم متعلمًا سؤالًا من الحوار، فيجيب ثم يسأل زميله السؤال نفسه أو سؤالًا جديدًا، حتى يشارك الجميع.',
    ],
    'tabir': [
        'جولة تعبير: يقول كل متعلم جملة جديدة عن نفسه أو عن الصورة، ويكتب المعلم الجمل الجيدة على السبورة ليقرأها الجميع.',
        'اسأل زميلك: يكتب كل متعلم سؤالين عن موضوع الوحدة، ويسأل زميله، ثم يخبر الصف بما عرفه عنه بجملتين.',
    ],
    'nahw': [
        'تطبيق شفهي: يقول المعلم كلمة أو جملة ويطلب تحويلها بحسب قاعدة الحصة، ثم يكتب المتعلمون ثلاثة أمثلة من عندهم.',
        'صواب أم خطأ؟ يكتب المعلم خمس جمل بعضها خطأ في قاعدة الحصة، فيصحح المتعلمون الخطأ في أزواج ثم جماعيًا.',
    ],
    'sarf': [
        'تدريب سريع: يقول المعلم الضمير ويقول المتعلم الفعل المناسب، ثم يكتب المتعلمون أربعة أفعال في دفاترهم.',
        'الجدول الناقص: يرسم المعلم جدولًا بالضمائر وفيه فراغات، فيكمله المتعلمون على السبورة بالدور.',
    ],
    'muraja': [
        'علاج فردي: يعمل المعلم مع من لم يتقن، ويعمل المتقنون أزواجًا على قراءة التمارين السابقة.',
        'محطات المراجعة: ثلاث طاولات (قراءة، كتابة، محادثة)، تنتقل كل مجموعة بينها كل خمس دقائق، والمعلم في محطة من يحتاجه.',
    ],
}


NATIVE = ('dictation', 'copy', 'connect', 'split')
SENT = re.compile(r'[^.؟!]+[.؟!]')


def shape(w):
    w = w.strip()
    if w[-1:] in '.؟!':
        return 'sentence'
    return 'phrase' if ' ' in w else 'word'


def material(unit):
    """Words, phrases and sentences a unit offers, in its own order: what a repeated item can be replaced with."""
    out = []
    for s in unit.sessions:
        for x in s.exs:
            if x.kind in ('grid', 'syll', 'vocab', 'match', 'copy', 'dictation', 'split', 'connect'):
                out += [item_word(it) for it in x.items if isinstance(it, (str, tuple)) and isinstance(item_word(it), str)]
            elif x.kind == 'text':
                for para in x.items:
                    out += [m.strip() for m in SENT.findall(para)]
    out += list(getattr(unit, 'words', []))
    return [w for w in dict.fromkeys(out) if len(bare(w).replace(' ', '')) > 2 and '...' not in w]


def dedupe_native(units):
    """The units' own exercises: an item already dictated, copied, joined or split earlier in the book is replaced by
    another item of the same shape from the unit (a review unit: from the units it reviews) that was not."""
    used = {k: set() for k in NATIVE}
    earlier = []
    for u in units:
        mine = material(u)
        pool = mine + [w for w in earlier if w not in mine] if is_review(u) else mine
        for s in u.sessions:
            for j, x in enumerate(s.exs):
                if x.kind not in NATIVE:
                    continue
                here = {item_word(it) for it in x.items}
                items = []
                for it in x.items:
                    w = item_word(it)
                    if w in used[x.kind] and len(bare(w).replace(' ', '')) > 1:
                        alt = next((a for a in pool if a not in used[x.kind] and a not in here and shape(a) == shape(w)
                                    and (x.kind not in ('connect', 'split') or ' ' not in a)), None)
                        if alt:
                            here.add(alt)
                            w = alt
                            it = alt
                    used[x.kind].add(w)
                    items.append(it)
                x.items = items
                if x.kind == 'copy' and j + 1 < len(s.exs) and s.exs[j + 1].kind == 'memory':
                    s.exs[j + 1].items = [item_word(it) for it in items]
        earlier += [w for w in mine if w not in earlier]


def enrich(units, early=(), book_no=1):
    dedupe_native(units)
    st = State(set(early))
    # words a native copy exercise uses (anywhere in the book) are never copied again by this pass
    for u in units:
        for s in u.sessions:
            for x in s.exs:
                if x.kind == 'copy':
                    st.copied.update(item_word(y) for y in x.items)
    for u in units:
        st.start_unit(u)
        for i, s in enumerate(u.sessions, 1):
            before = list(st.unit_pairs)
            st.learn(u, s)
            enrich_session(u, s, i, st, book_no, before)
    return units
