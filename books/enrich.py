"""Every book's sessions last a full hour (60 minutes).

The units are written as 45-minute sessions. This pass, run once over every book, adds to each session what the
author asked for, so a new book gets it without being written for it:

* more copying: «copy each word 5 times», then «write the words from memory»;
* translation both ways: Arabic → the learner's language (English or French), and English/French → Arabic;
* the plan's extra 15 minutes, with the steps that teach these exercises.

Rules that keep it honest:
* copying only uses letters whose writing has already been taught (a «forms» or «trace» exercise, or an earlier unit);
* translation only uses words the learner has met with their meaning (word lists, «new words», matching) and can read;
* nothing is asked before it is taught: a session with nothing safe to add gets teacher-led practice instead.
"""
from engine import Ex, ar, bare
from texts_tr import TR

AR = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')
HOUR = 60


def minutes(step):
    return int(step[0].split()[0].translate(AR))


def mins(n):
    return f'{ar(n)} د'


def glossed(ex):
    """(word, meaning) pairs an exercise shows with their meaning."""
    out = []
    if ex.kind == 'vocab':
        out += [(w, g) for w, _e, g in ex.items if g]
    elif ex.kind == 'grid':
        out += [(x[0], x[2]) for x in ex.items if isinstance(x, tuple) and len(x) == 3 and x[2]]
    elif ex.kind == 'match':
        out += [(w, g) for w, g in ex.items if g]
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
    """What the learner can read, write and translate at this point of the book."""

    def __init__(self, early_units):
        self.early = early_units  # units where reading is still being built (letters and marks)
        self.written = set()      # letters whose writing has been taught
        self.pairs = []           # (word, meaning) met so far, newest last
        self.all_letters = False

    def learn(self, unit, s):
        for x in s.exs:
            self.written |= letters_written(x)
            for w, g in glossed(x):
                # during the letter units the conversation phrases are oral only: they cannot be read yet
                if unit.no in self.early and x.kind == 'vocab':
                    continue
                if (w, g) not in self.pairs:
                    self.pairs.append((w, g))
        if unit.no not in self.early:
            self.all_letters = True

    def writable(self, w):
        return self.all_letters or can_write(w, self.written)


def pick(pairs, n, salt, avoid=()):
    pool = [x for x in pairs if x[0] not in avoid]
    if len(pool) <= n:
        return pool
    start = (salt * 7) % len(pool)
    rot = pool[start:] + pool[:start]
    return rot[:n]


def enrich_session(unit, s, i, st, book_no):
    """Add the hour's extra quarter to one session: exercises (student) and plan steps (teacher)."""
    steps = list(s.plan.get('steps', []))
    total = sum(minutes(x) for x in steps)
    if not steps or total >= HOUR:
        return
    extra = HOUR - total
    added = []
    n0 = len(s.exs)
    kinds = {x.kind for x in s.exs}
    shown = {w for x in s.exs for w, _g in glossed(x)}

    if s.sci == 'test':
        added.append((mins(extra), 'تصحيح جماعي وعلاج',
                      'بعد جمع الأوراق يحل المعلم الاختبار على السبورة مع المتعلمين سؤالًا سؤالًا، ويكتب كل متعلم في دفتره الكلمتين اللتين أخطأ فيهما خمس مرات. '
                      'يدوّن المعلم الأخطاء الشائعة ليعالجها في الحصة القادمة.'))
    else:
        local = [p for x in s.exs for p in glossed(x)]
        readable = [p for p in (local + st.pairs[::-1]) if st.writable(p[0])]
        readable = list(dict.fromkeys(readable))
        # 1) copying (only what the learner has been taught to write)
        sylls = [x for ex in s.exs if ex.kind in ('syll', 'trace') for x in ex.items
                 if isinstance(x, str) and len(bare(x)) >= 1 and st.writable(x)]
        sylls = list(dict.fromkeys(y for y in sylls if any(c in '\u064e\u064f\u0650' for c in y)))
        if len(sylls) < 3:  # a writing session: the letters just taught, each with its vowel
            sylls = [l + '\u064e' for ex in s.exs if ex.kind == 'forms' for l in ex.items if l != 'ا']
        # no repetition: a word is copied once per unit, and translated once per unit
        copied = unit.__dict__.setdefault('_copied', set())
        translated = unit.__dict__.setdefault('_translated', set())
        fresh = [x for x in readable if x[0] not in copied]
        sylls = [y for y in sylls if y not in copied]
        words = []
        if 'copy' not in kinds:
            words = [w for w, _g in pick(fresh, 4, i + unit.no)] if len(fresh) >= 3 else sylls[:6]
        if words:
            if len(words) >= 3:
                copied.update(words)
                s.exs.append(Ex('copy', words, ins='copy5' if len(fresh) >= 3 else 'copy5s'))
                s.exs.append(Ex('memory', words))
                a, b = n0 + 1, n0 + 2
                added.append((mins(8), 'نسخ وكتابة من الذاكرة',
                              f'التمرين {ar(a)}: ينقل المتعلم كل كلمة خمس مرات على السطر، ويقرؤها بصوت خافت وهو يكتب. '
                              f'ثم التمرين {ar(b)}: يطوي الصفحة ويكتب الكلمات من ذاكرته، ثم يقارن ويصحح بقلم ملون. '
                              'يتجول المعلم ويتابع الاتصال وجلسة الحروف على السطر.'))
        # 2) translation, both ways. Sentences from the unit's own text in two sessions of the unit; words elsewhere.
        tr = TR.get((book_no, unit.no))
        text_kind = None
        if tr and s.sci == 'tabir':
            text_kind = 'tr_text_to'
        elif tr and any(x.kind == 'text' for x in s.exs) and getattr(unit, '_tr_from_done', False) is False and i > 1:
            text_kind = 'tr_text_from'
            unit._tr_from_done = True
        pool = [p for p in readable if p[1] and p[0] not in translated and p[0] not in words]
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
        elif len(pool) >= 4 and s.sci not in ('muraja',):
            n = len(s.exs) + 1
            want = 'tr_from' if (i + unit.no) % 2 else 'tr_to'
            if done[want] >= cap:
                want = 'tr_to' if want == 'tr_from' else 'tr_from'
            if done[want] >= cap:
                want = None
            if want == 'tr_from':
                items = pick(pool, 5, i * 3 + unit.no, avoid=shown)
                if len(items) >= 4:
                    done['tr_from'] += 1
                    translated.update(w for w, _g in items)
                    s.exs.append(Ex('tr_from', items))
                    added.append((mins(7), 'ترجمة',
                                  f'التمرين {ar(n)}: يترجم المتعلم الكلمات العربية إلى لغته (الإنجليزية أو الفرنسية، يختار هو). '
                                  'يقرأ كل متعلم ترجمته، ويستعمل المعلم المفتاح للتصحيح. الهدف فهم المعنى لا الترجمة الحرفية.'))
            elif want == 'tr_to':
                items = pick(pool, 5, i * 5 + unit.no, avoid=shown)
                if len(items) >= 4:
                    done['tr_to'] += 1
                    translated.update(w for w, _g in items)
                    s.exs.append(Ex('tr_to', items))
                    added.append((mins(7), 'ترجمة إلى العربية',
                                  f'التمرين {ar(n)}: يقرأ المتعلم الكلمة بلغته (الإنجليزية أو الفرنسية، يختار هو) ويكتبها بالعربية مشكولة. '
                                  'يكتب المعلم الإجابات على السبورة فيصحح كل متعلم كلمته بنفسه.'))
        used = sum(minutes(x) for x in added)
        if used < extra:
            rest = extra - used
            added.append((mins(rest), 'تدريب إضافي',
                          EXTRA.get(s.sci, EXTRA['qiraa'])))
        elif used > extra:  # never more than the hour
            over = used - extra
            t, lb, tx = added[0]
            added[0] = (mins(minutes(added[0]) - over), lb, tx)

    # the extra steps go before the closing step
    close = steps[-1:] if steps and steps[-1][1] in ('ختام', 'تقويم') else []
    body = steps[:len(steps) - len(close)]
    s.plan['steps'] = body + added + close
    s.plan.setdefault('hour', True)


EXTRA = {
    'qiraa': 'قراءة ثنائية: يقرأ كل زوج تمارين الحصة بالتناوب، واحد يقرأ والآخر يتابع بإصبعه ويصحح، ثم يتبادلان. '
             'يختم المعلم بقراءة فردية سريعة لثلاثة متعلمين لم يقرؤوا بعد.',
    'kitaba': 'كتابة على السبورة: يأتي المتعلمون بالدور فيكتب كل واحد حرفًا أو كلمة يمليها المعلم، ويصحح الصف معه. '
              'ثم سطر إضافي في الكراسة لأصعب حرف في الحصة.',
    'imla': 'تصحيح ذاتي: يقارن المتعلم إملاءه بالصواب على السبورة ويكتب كل كلمة أخطأ فيها ثلاث مرات.',
    'muhadatha': 'محادثة في مجموعات صغيرة: يكرر كل ثلاثة متعلمين الحوار مع تغيير معلومة واحدة (الاسم أو الرقم أو المكان)، '
                 'ثم يقدّم كل فريق حواره أمام الصف.',
    'tabir': 'جولة تعبير: يقول كل متعلم جملة جديدة عن نفسه أو عن الصورة، ويكتب المعلم الجمل الجيدة على السبورة ليقرأها الجميع.',
    'nahw': 'تطبيق شفهي: يقول المعلم كلمة أو جملة ويطلب تحويلها بحسب قاعدة الحصة، ثم يكتب المتعلمون ثلاثة أمثلة من عندهم.',
    'sarf': 'تدريب سريع: يقول المعلم الضمير ويقول المتعلم الفعل المناسب، ثم يكتب المتعلمون أربعة أفعال في دفاترهم.',
    'muraja': 'علاج فردي: يعمل المعلم مع من لم يتقن، ويعمل المتقنون أزواجًا على قراءة التمارين السابقة.',
}


def enrich(units, early=(), book_no=1):
    st = State(set(early))
    for u in units:
        for i, s in enumerate(u.sessions, 1):
            st.learn(u, s)
            enrich_session(u, s, i, st, book_no)
    return units
