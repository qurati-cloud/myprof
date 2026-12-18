"""Book engine: turns structured book data into a student edition and a teacher edition (HTML, then PDF).

Student-facing Arabic is fully vocalised in the data files. Teacher prose is ordinary Arabic.
"""
import html
import random
import re

AR_DIGITS = str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩')
LETTERS_ABJAD = 'أبجدهوزحطيكلمنسعفصقرشتثخذضظغ'
MARKS = set('\u064b\u064c\u064d\u064e\u064f\u0650\u0651\u0652\u0670')
NONJOIN = set('اأإآدذرزوؤءة')


def ar(n):
    return str(n).translate(AR_DIGITS)


def e(s):
    return html.escape(str(s), quote=False)


def clusters(word):
    """Split a vocalised word into letter+marks clusters."""
    out = []
    for ch in word:
        if ch in MARKS and out:
            out[-1] += ch
        else:
            out.append(ch)
    return out


def bare(s):
    return ''.join(c for c in s if c not in MARKS and c != 'ـ')


SCI = {
    'qiraa': ('قِرَاءَةٌ', 'قراءة', '--qiraa', '📖', 'Reading'),
    'kitaba': ('كِتَابَةٌ وَخَطٌّ', 'كتابة وخط', '--kitaba', '✍️', 'Writing'),
    'imla': ('إِمْلَاءٌ', 'إملاء', '--imla', '📝', 'Spelling'),
    'muhadatha': ('مُحَادَثَةٌ', 'محادثة', '--muhadatha', '🗣️', 'Speaking'),
    'tabir': ('تَعْبِيرٌ', 'تعبير', '--tabir', '💬', 'Expression'),
    'nahw': ('نَحْوٌ', 'نحو', '--nahw', '🧩', 'Grammar'),
    'sarf': ('صَرْفٌ', 'صرف', '--sarf', '🔧', 'Morphology'),
    'muraja': ('مُرَاجَعَةٌ', 'مراجعة وتقويم', '--muraja', '✅', 'Review'),
    'test': ('اِخْتِبَارٌ', 'اختبار', '--test', '🏁', 'Test'),
}

INS = {
    'listen': ('🎧', 'اِسْتَمِعْ وَكَرِّرْ.', 'Listen and repeat.'),
    'read': ('👁️', 'اِقْرَأْ.', 'Read.'),
    'read_aloud': ('📢', 'اِقْرَأْ بِصَوْتٍ عَالٍ.', 'Read aloud.'),
    'syll': ('👁️', 'اِقْرَأِ الْمَقَاطِعَ.', 'Read the syllables.'),
    'words': ('👁️', 'اِقْرَأِ الْكَلِمَاتِ.', 'Read the words.'),
    'sentences': ('👁️', 'اِقْرَأِ الْجُمَلَ.', 'Read the sentences.'),
    'forms': ('🔎', 'لَاحِظْ أَشْكَالَ الْحَرْفِ فِي الْكَلِمَةِ.', 'Notice the letter shapes.'),
    'circle': ('⭕', 'ضَعْ دَائِرَةً حَوْلَ الْحَرْفِ الْأَوَّلِ كُلَّمَا رَأَيْتَهُ فِي السَّطْرِ.', 'Circle the first letter every time you see it.'),
    'listen_circle': ('🎧', 'اِسْتَمِعْ، وَضَعْ دَائِرَةً حَوْلَ مَا تَسْمَعُ.', 'Listen and circle what you hear.'),
    'connect': ('🔗', 'صِلِ الْحُرُوفَ، وَاكْتُبِ الْكَلِمَةَ.', 'Join the letters and write the word.'),
    'split': ('✂️', 'قَطِّعِ الْكَلِمَةَ إِلَى حُرُوفٍ.', 'Split the word into letters.'),
    'missing': ('📝', 'اُكْتُبِ الْحَرْفَ النَّاقِصَ.', 'Write the missing letter.'),
    'trace': ('✍️', 'مَرِّرِ الْقَلَمَ عَلَى الْحُرُوفِ، ثُمَّ اكْتُبْ.', 'Trace, then write.'),
    'copy': ('✍️', 'اُنْقُلْ فِي السَّطْرِ.', 'Copy on the line.'),
    'dictation': ('📝', 'اُكْتُبْ مَا تَسْمَعُ.', 'Write what you hear.'),
    'copy5': ('✍️', 'اُنْقُلْ كُلَّ كَلِمَةٍ ٥ مَرَّاتٍ عَلَى السَّطْرِ.', 'Copy each word 5 times on the line.'),
    'copy5s': ('✍️', 'اُنْقُلْ كُلَّ مَقْطَعٍ ٥ مَرَّاتٍ عَلَى السَّطْرِ.', 'Copy each syllable 5 times on the line.'),
    'copy2': ('✍️', 'اُنْقُلْ كُلَّ جُمْلَةٍ مَرَّتَيْنِ.', 'Copy each sentence twice on the lines.'),
    'memory': ('🧠', 'اُكْتُبْ كَلِمَاتِ التَّمْرِينِ السَّابِقِ مِنْ مَحْفُوظِكَ.', 'Write the words from the previous exercise from memory.'),
    'memory_l': ('🧠', 'اُكْتُبْ أَحْرُفَ التَّمْرِينِ السَّابِقِ مِنْ مَحْفُوظِكَ.', 'Write the letters from the previous exercise from memory.'),
    'tr_from': ('', 'تَرْجِمْ إِلَى لُغَتِكَ: الْإِنْجِلِيزِيَّةِ أَوِ الْفَرَنْسِيَّةِ.', 'Translate into your language: English or French.'),
    'tr_to': ('', 'تَرْجِمْ إِلَى الْعَرَبِيَّةِ. اِخْتَرِ الْإِنْجِلِيزِيَّةَ أَوِ الْفَرَنْسِيَّةَ.', 'Translate into Arabic. Choose English or French.'),
    'tr_text_to': ('', 'تَرْجِمِ الْجُمَلَ إِلَى الْعَرَبِيَّةِ: اِخْتَرِ الْإِنْجِلِيزِيَّةَ أَوِ الْفَرَنْسِيَّةَ.', 'Translate the sentences into Arabic: choose English or French.'),
    'tr_text_from': ('', 'تَرْجِمِ الْجُمَلَ إِلَى لُغَتِكَ: الْإِنْجِلِيزِيَّةِ أَوِ الْفَرَنْسِيَّةِ.', 'Translate the sentences into your language: English or French.'),
    'join': ('🔗', 'صِلِ الْحُرُوفَ.', 'Join the letters.'),
    'match': ('🔗', 'صِلْ كُلَّ كَلِمَةٍ بِمَعْنَاهَا.', 'Match each word with its meaning.'),
    'choose': ('⭕', 'اِخْتَرِ الْجَوَابَ الصَّحِيحَ.', 'Choose the correct answer.'),
    'complete': ('🧩', 'أَكْمِلْ بِكَلِمَةٍ مِنَ الْمُرَبَّعِ.', 'Complete with a word from the box.'),
    'reorder': ('🔀', 'رَتِّبِ الْكَلِمَاتِ لِتُكَوِّنَ جُمْلَةً.', 'Put the words in order to make a sentence.'),
    'qa': ('❓', 'أَجِبْ عَنِ الْأَسْئِلَةِ.', 'Answer the questions.'),
    'text': ('🎧', 'اِسْتَمِعْ، ثُمَّ اقْرَأْ.', 'Listen, then read.'),
    'dialogue': ('🎭', 'اِسْتَمِعْ إِلَى الْحِوَارِ، ثُمَّ مَثِّلْهُ مَعَ زَمِيلِكَ.', 'Listen to the dialogue, then act it out with a partner.'),
    'vocab': ('🎧', 'كَلِمَاتٌ جَدِيدَةٌ: اِسْتَمِعْ وَكَرِّرْ.', 'New words: listen and repeat.'),
    'rule': ('💡', 'أَتَعَلَّمُ.', 'I learn.'),
    'talk': ('💬', 'اُنْظُرْ إِلَى الصُّورَةِ، وَتَكَلَّمْ.', 'Look at the picture and speak.'),
    'roleplay': ('🎭', 'مَثِّلْ مَعَ زَمِيلِكَ.', 'Role-play with a partner.'),
    'game': ('', 'نَلْعَبُ مَعًا.', "Let's play."),
    'banner': ('🏁', 'اِخْتِبَارٌ.', 'Test.'),
    'selfcheck': ('⭐', 'مَاذَا تَعَلَّمْتُ؟', 'What have I learned?'),
    'write': ('✍️', 'اُكْتُبْ.', 'Write.'),
    'tf': ('✔️', 'ضَعْ (✓) أَوْ (✗).', 'Tick or cross.'),
    'transform': ('🔁', 'حَوِّلْ كَمَا فِي الْمِثَالِ.', 'Change as in the example.'),
    'odd': ('⭕', 'ضَعْ دَائِرَةً حَوْلَ الْمُخْتَلِفِ.', 'Circle the odd one out.'),
    'vowel': ('⭕', 'اِسْتَمِعْ، وَضَعِ الْحَرَكَةَ الَّتِي تَسْمَعُهَا.', 'Listen and add the vowel you hear.'),
    'conj': ('🔧', 'أَكْمِلِ الْجَدْوَلَ.', 'Complete the table.'),
    'mark': ('✏️', 'ضَعْ خَطًّا تَحْتَ الْكَلِمَةِ الْمَطْلُوبَةِ.', 'Underline the word asked for.'),
    'classify': ('🗂️', 'صَنِّفِ الْكَلِمَاتِ فِي الْجَدْوَلِ.', 'Sort the words into the table.'),
}
BOOK1_INS = ['listen', 'read', 'read_aloud', 'syll', 'words', 'sentences', 'forms', 'circle', 'listen_circle', 'connect', 'split', 'missing',
             'trace', 'copy', 'dictation', 'match', 'choose', 'complete', 'reorder', 'qa', 'text', 'dialogue', 'vocab', 'rule', 'talk',
             'roleplay', 'game', 'banner', 'selfcheck', 'write', 'tf', 'transform', 'odd', 'vowel',
             'copy5', 'copy5s', 'memory', 'memory_l', 'join', 'tr_from', 'tr_to', 'tr_text_to', 'tr_text_from']
TAGS = re.compile(r'<[^>]+>')

# meanings of the key words on the letter cards (written, not pictured)
KEY_EN = {
    'بَابٌ': 'door', 'تُفَّاحَةٌ': 'apple', 'ثَعْلَبٌ': 'fox', 'جَمَلٌ': 'camel', 'حِصَانٌ': 'horse', 'خُبْزٌ': 'bread',
    'دَجَاجَةٌ': 'hen', 'ذُرَةٌ': 'corn', 'رَجُلٌ': 'man', 'زَرَافَةٌ': 'giraffe', 'سَمَكَةٌ': 'fish', 'شَمْسٌ': 'sun',
    'صُنْدُوقٌ': 'box', 'ضِفْدَعٌ': 'frog', 'طَائِرَةٌ': 'plane', 'ظَرْفٌ': 'envelope', 'عِنَبٌ': 'grapes', 'غَيْمَةٌ': 'cloud',
    'فِيلٌ': 'elephant', 'قَمَرٌ': 'moon', 'كِتَابٌ': 'book', 'لَيْمُونٌ': 'lemon', 'مَوْزٌ': 'bananas', 'نَحْلَةٌ': 'bee',
    'هَاتِفٌ': 'phone', 'وَرْدَةٌ': 'rose', 'يَدٌ': 'hand', 'أَرْنَبٌ': 'rabbit',
}

ALEF_LABELS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح', 'ط', 'ي', 'ك', 'ل']


class Ex:
    """One exercise. `kind` selects the renderer; `key` holds the teacher's answers."""

    def __init__(self, kind, items=None, ins=None, cols=4, **kw):
        self.kind = kind
        self.items = items or []
        self.ins = ins or kind
        self.cols = cols
        self.kw = kw

    def __repr__(self):
        return f'Ex({self.kind})'


class Session:
    def __init__(self, sci, title, goal, exs, plan=None, exit=None, homework=None):
        self.sci, self.title, self.goal, self.exs = sci, title, goal, exs
        self.plan, self.exit, self.homework = plan or {}, exit or [], homework


class Unit:
    def __init__(self, no, title, sub, goals, sessions, color='#1f6feb', t_goals=None, vocab=None,
                 materials=None, exams=None, cando=None, review=False, t_notes=None):
        self.no, self.title, self.sub, self.goals, self.sessions = no, title, sub, goals, sessions
        self.color, self.t_goals, self.vocab, self.materials = color, t_goals or {}, vocab or [], materials or []
        self.exams, self.cando, self.review, self.t_notes = exams or [], cando or [], review, t_notes or []


class ExamSec:
    def __init__(self, title, marks, ex, marking, sci='test'):
        self.title, self.marks, self.ex, self.marking, self.sci = title, marks, ex, marking, sci


class Exam:
    def __init__(self, title, model, minutes, sections, oral=None, note=None):
        self.title, self.model, self.minutes, self.sections = title, model, minutes, sections
        self.oral = oral or []
        self.note = note

    @property
    def total(self):
        return sum(s.marks for s in self.sections) + sum(o['marks'] for o in self.oral)


# ---------------------------------------------------------------- rendering helpers

def ins_html(ex, n):
    icon, a, en = INS.get(ex.ins, ('', ex.ins, ''))
    if 'title' in ex.kw:
        a = ex.kw['title']
        en = ex.kw.get('en', '')
    return (f'<div class="ex-h"><span class="n">{ar(n)}</span>{icon} {e(a)}'
            f'{f" <span class=en>{e(en)}</span>" if en else ""}</div>')


def grid(cells, cols):
    return f'<div class="grid" style="grid-template-columns:repeat({cols},1fr)">{"".join(cells)}</div>'


def word_cell(w, emo='', gloss=''):
    return (f'<div class="cell"><span class="w">{e(w)}</span>'
            f'{f"<span class=en>{e(gloss)}</span>" if gloss else ""}</div>')


def lines(n, tall=False):
    return ''.join(f'<div class="wline{" tall" if tall else ""}"></div>' for _ in range(n))


def gap_word(word, idx):
    cl = clusters(word)
    pre = ''.join(cl[:idx])
    post = ''.join(cl[idx + 1:])
    miss = cl[idx]
    if pre and cl[idx - 1][0] not in NONJOIN:
        pre += 'ـ'
    if post and miss[0] not in NONJOIN:
        post = 'ـ' + post
    return f'{e(pre)}<span class="box"></span>{e(post)}'


def marks_word(n):
    """Arabic counted noun for marks: ١ علامة، ٢ علامتان، ٣–١٠ علامات، ١١+ علامة."""
    if n == 1:
        return 'علامة واحدة'
    if n == 2:
        return 'علامتان'
    if 3 <= n <= 10:
        return f'{ar(n)} علامات'
    return f'{ar(n)} علامة'


def render_ex(ex, n, letters=None, header=True):
    k, it, kw = ex.kind, ex.items, ex.kw
    flow = k in ('trace', 'copy', 'dictation', 'qa', 'reorder', 'transform', 'write') or kw.get('flow')
    out = [f'<div class="ex{" flow" if flow else ""}">', ins_html(ex, n) if header else '']
    if kw.get('passage'):
        ph, pp = kw['passage']
        out.append(f'<div class="text"><h3>{e(ph)}</h3>' + ''.join(f'<p style="margin:0 0 1.5mm">{e(x)}</p>' for x in pp) + '</div>')
    if k == 'letter_cards':
        cells = []
        for l in it:
            name, kwd, emo = letters[l]
            cells.append(f'<div class="card"><div class="huge">{e(l)}</div><div class="name">{e(name)}</div>'
                         f'<div class="kw">{e(kwd)} <span class=en>{e(KEY_EN.get(kwd, ""))}</span></div></div>')
        out.append(grid(cells, min(len(it), ex.cols)))
    elif k == 'forms':
        rows = ['<tr><th>الْحَرْفُ</th><th>وَحْدَهُ</th><th>فِي الْأَوَّلِ</th><th>فِي الْوَسَطِ</th><th>فِي الْآخِرِ</th></tr>']
        for l in it:
            iso = l
            if l in NONJOIN:
                f = [iso, iso, 'ـ' + iso, 'ـ' + iso]
            else:
                f = [iso, iso + 'ـ', 'ـ' + iso + 'ـ', 'ـ' + iso]
            rows.append('<tr><td style="font-size:20pt">' + e(letters[l][0]) + '</td>' + ''.join(f'<td>{e(x)}</td>' for x in f) + '</tr>')
        out.append(f'<table class="forms">{"".join(rows)}</table>')
        if any(l in NONJOIN for l in it):
            nj = '، '.join(l for l in it if l in NONJOIN)
            out.append(f'<div class="note">⚠️ ({e(nj)}) لَا يَتَّصِلُ بِمَا بَعْدَهُ.</div>')
    elif k in ('grid', 'syll'):
        cells = [word_cell(x) if isinstance(x, str) else word_cell(*x) for x in it]
        out.append(grid(cells, ex.cols))
    elif k == 'circle':
        for target, row in it:
            out.append('<div class="row"><span class="lead">' + e(target) + '</span>' +
                       ''.join(f'<span class="opt">{e(x)}</span>' for x in row) + '</div>')
    elif k == 'listen_circle':
        for i, (say, opts) in enumerate(it, 1):
            out.append(f'<div class="row"><span class="note">{ar(i)}.</span>' +
                       ''.join(f'<span class="opt">{e(x)}</span>' for x in opts) + '</div>')
    elif k == 'connect':
        lis = []
        for w in it:
            lis.append('<li style="white-space:nowrap"><span class="big">' + e(' + '.join(clusters(w))) + ' = </span><span class="box" style="min-width:45mm;height:14mm"></span></li>')
        out.append(f'<ol class="items">{"".join(lis)}</ol>')
    elif k == 'split':
        lis = []
        for w in it:
            boxes = ' + '.join('<span class="box"></span>' for _ in clusters(w))
            lis.append(f'<li><span class="big">{e(w)} = </span>{boxes}</li>')
        out.append(f'<ol class="items">{"".join(lis)}</ol>')
    elif k == 'missing':
        lis = []
        for w, idx, opts in it:
            lis.append(f'<li style="white-space:nowrap"><span class="big" style="min-width:45mm;display:inline-block">{gap_word(w, idx)}</span>'
                       f'<span class="tiles" style="margin-right:4mm;flex-wrap:nowrap">{"".join(f"<span class=tile>{e(o)}</span>" for o in opts)}</span></li>')
        out.append(f'<ol class="items cols2">{"".join(lis)}</ol>')
    elif k == 'trace':
        rep = kw.get('rep', 4)
        for x in it:
            out.append(f'<div class="avoid"><div class="trace"><span class="model">{e(x)}</span> ' + ' '.join(e(x) for _ in range(rep)) + '</div>' + lines(1, True) + '</div>')
    elif k == 'copy':
        n_lines = 2 if ex.ins == 'copy2' else 1
        out.append(''.join(f'<div class="avoid"><div class="big">{e(x)}</div>{lines(n_lines, True)}</div>' if isinstance(x, str) else
                           f'<div class="avoid"><div class="big">{e(x[0])} <span class=en style="font-size:9pt">{e(x[1])}</span></div>{lines(n_lines, True)}</div>'
                           for x in it))
    elif k == 'tr_from':
        out.append('<ol class="items">' + ''.join(f'<li><span class="big" style="min-width:45mm">{e(a)}</span> ← <div class="wline" style="flex:1"></div></li>' for a, _g in it) + '</ol>')
    elif k == 'tr_to':
        out.append('<ol class="items">' + ''.join(f'<li><span class=en style="min-width:60mm">{e(g)}</span> ← <div class="wline" style="flex:1"></div></li>' for _a, g in it) + '</ol>')
    elif k == 'tr_text_to':
        out.append('<ol class="items">' + ''.join(f'<li><div style="flex:1"><div class=en style="font-size:12pt">🇬🇧 {e(en_)}</div><div class=en style="font-size:12pt">🇫🇷 {e(fr_)}</div>{lines(2)}</div></li>' for _a, en_, fr_ in it) + '</ol>')
    elif k == 'tr_text_from':
        out.append('<ol class="items">' + ''.join(f'<li><div style="flex:1"><div class="big">{e(a)}</div>{lines(2)}</div></li>' for a, _en, _fr in it) + '</ol>')
    elif k == 'memory':
        out.append('<ol class="items cols2">' + ''.join('<li><div class="wline" style="flex:1"></div></li>' for _ in it) + '</ol>')
    elif k == 'dictation':
        n_ = kw.get('n', len(it))
        out.append('<ol class="items' + (' cols2' if n_ > 5 else '') + '">' + ''.join('<li><div class="wline" style="flex:1"></div></li>' for _ in range(n_)) + '</ol>')
    elif k == 'match':
        rnd = random.Random(kw.get('seed', 7))
        right = list(range(len(it)))
        rnd.shuffle(right)
        rows = []
        for i, (w, _g) in enumerate(it):
            j = right[i]
            rows.append(f'<div class="m-a">{ar(i + 1)}. {e(w)}</div><div class="dot">• • •</div>'
                        f'<div class="m-b">{ALEF_LABELS[i]}. <span class=en>{e(it[j][1])}</span></div>')
        out.append(f'<div class="match">{"".join(rows)}</div>')
    elif k == 'choose':
        lis = []
        for q, opts, _a in it:
            lis.append(f'<li><span style="font-size:21pt">{e(q)}</span> <span class="tiles">'
                       + ''.join(f'<span class="tile">{e(o)}</span>' for o in opts) + '</span></li>')
        out.append(f'<ol class="items">{"".join(lis)}</ol>')
    elif k == 'complete':
        bank = kw['bank']
        out.append('<div class="tiles" style="border:1.5px solid #8a94a6;border-radius:3mm;padding:1mm 3mm;margin-bottom:2mm">'
                   + ''.join(f'<span class="tile">{e(b)}</span>' for b in bank) + '</div>')
        out.append('<ol class="items">' + ''.join(f'<li><span style="font-size:21pt">{e(q)}</span></li>' for q, _a in it) + '</ol>')
    elif k == 'reorder':
        rnd = random.Random(kw.get('seed', 3))
        lis = []
        for s in it:
            ws = s.rstrip('.؟!،').split()
            sh = ws[:]
            for _ in range(5):
                rnd.shuffle(sh)
                if sh != ws:
                    break
            lis.append('<li style="display:block"><div class="tiles">' + ''.join(f'<span class="tile">{e(w)}</span>' for w in sh)
                       + '</div>' + lines(1) + '</li>')
        out.append(f'<ol class="items">{"".join(lis)}</ol>')
    elif k == 'qa':
        lis = ''.join(f'<li style="display:block"><span style="font-size:20pt">{e(q)}</span>{lines(kw.get("n", 1))}</li>' for q, _a in it)
        out.append(f'<ol class="items">{lis}</ol>')
    elif k == 'text':
        t = kw.get('heading', '')
        paras = ''.join(f'<p style="margin:0 0 1.5mm">{e(p)}</p>' for p in it)
        out.append(f'<div class="text">{f"<h3>{e(t)}</h3>" if t else ""}{kw.get("emo", "")}{paras}</div>')
    elif k == 'dialogue':
        av = kw.get('av', {})
        rows = ''.join(f'<tr><td class="av">{av.get(w, "🙂")}</td><td class="who">{e(w)}:</td><td>{e(l)}</td></tr>' for w, l in it)
        out.append(f'<table class="dlg">{rows}</table>')
    elif k == 'vocab':
        out.append(grid([word_cell(w, emo, g) for w, emo, g in it], ex.cols))
    elif k == 'rule':
        body = ''.join(f'<div class="ex-line">{x}</div>' for x in it)  # may contain <span class=hl>
        out.append(f'<div class="rule"><h4>{e(kw.get("head", ""))}</h4>{body}</div>')
    elif k == 'talk':
        out.append('<div class="talk">' + ''.join(f'<div><span class="emo">{emo}</span>{e(p)}</div>' for emo, p in it) + '</div>')
    elif k == 'roleplay':
        out.append('<div class="role">' + ''.join(f'<div><b>{e(h)}</b><br>{e(b)}</div>' for h, b in it) + '</div>')
    elif k == 'banner':
        out.append(f'<div class="game" style="background:#ecfeff;border-color:var(--test)">{kw.get("icon", "🏁")} <b>{e(it[0])}</b>'
                   + ''.join(f'<br>{e(x)}' for x in it[1:]) + '</div>')
    elif k == 'game':
        out.append(f'<div class="game">🧩 <b>{e(it[0])}</b>{f"<br>{e(it[1])}" if len(it) > 1 else ""}</div>')
    elif k == 'selfcheck':
        out.append('<ul class="check">' + ''.join(f'<li>{e(x)} <span class="smileys">😀 🙂 😐</span></li>' for x in it) + '</ul>')
    elif k == 'write':
        out.append(f'<div style="font-size:20pt">{e(kw.get("prompt", ""))}</div>' + lines(kw.get('n', 3)))
    elif k == 'tf':
        out.append('<ol class="items">' + ''.join(f'<li><span style="font-size:21pt">{e(s)}</span> <span class="box"></span></li>' for s, _b in it) + '</ol>')
    elif k == 'transform':
        a, b = kw['example']
        out.append(f'<div class="note">مِثَالٌ: <span style="font-size:20pt;color:var(--ink)">{e(a)} ← {e(b)}</span></div>')
        out.append('<ol class="items">' + ''.join(f'<li style="display:block"><span style="font-size:21pt">{e(s)} ←</span>{lines(1)}</li>' for s, _t in it) + '</ol>')
    elif k == 'odd':
        out.append('<ol class="items">' + ''.join('<li>' + ''.join(f'<span class="tile" style="font-size:24pt">{e(o)}</span> ' for o in opts) + '</li>' for opts, _a in it) + '</ol>')
    elif k == 'conj':
        head, blanks = kw['head'], set(kw.get('blanks', ()))
        if kw.get('verb'):
            out.append(f'<div class="verb-h">{e(kw["verb"])}</div>')
        rows = ['<tr>' + ''.join(f'<th>{e(h)}</th>' for h in head) + '</tr>']
        for r, (lab, forms) in enumerate(it):
            cells = ''.join(f'<td>{"" if (r, c) in blanks else f}</td>' for c, f in enumerate(forms))  # forms may hold <span class=hl>
            rows.append(f'<tr><td class="p">{e(lab)}</td>{cells}</tr>')
        out.append(f'<table class="forms conj">{"".join(rows)}</table>')
    elif k == 'mark':
        out.append('<ol class="items">' + ''.join(f'<li><span style="font-size:22pt;line-height:2.1">{e(x)}</span></li>' for x, _a in it) + '</ol>')
    elif k == 'classify':
        words = [w for w, _c in it]
        random.Random(kw.get('seed', 5)).shuffle(words)
        out.append('<div class="tiles" style="border:1.5px solid #8a94a6;border-radius:3mm;padding:1mm 3mm;margin-bottom:2mm">'
                   + ''.join(f'<span class="tile">{e(w)}</span>' for w in words) + '</div>')
        heads = kw['heads']
        n_rows = max(sum(1 for _w, c in it if c == i) for i in range(len(heads)))
        out.append('<table class="forms conj"><tr>' + ''.join(f'<th>{e(h)}</th>' for h in heads) + '</tr>'
                   + ''.join('<tr>' + '<td></td>' * len(heads) + '</tr>' for _ in range(n_rows)) + '</table>')
    elif k == 'vowel':
        out.append('<ol class="items cols3">' + ''.join(f'<li><span class="bare" style="font-size:34pt;line-height:2.4;letter-spacing:1.5mm">{e(b)}</span></li>' for b, _a in it) + '</ol>')
    else:
        raise ValueError(k)
    out.append('</div>')
    return ''.join(out)


def key_text(ex):
    """Teacher answer key for one exercise, or None when the exercise has no fixed answer."""
    k, it, kw = ex.kind, ex.items, ex.kw
    if k == 'circle':
        return '، '.join(f'({t}) {ar(sum(1 for x in row if bare(x) == bare(t)))} مرات' for t, row in it)
    if k == 'listen_circle':
        return 'يقرأ المعلم: ' + '، '.join(f'{ar(i)}- {say}' for i, (say, _o) in enumerate(it, 1))
    if k == 'connect':
        return '، '.join(f'{ar(i)}- {w}' for i, w in enumerate(it, 1))
    if k == 'split':
        return '، '.join(f'{w} = {" + ".join(clusters(w))}' for w in it)
    if k == 'missing':
        return '، '.join(f'{ar(i)}- {clusters(w)[idx]} ({w})' for i, (w, idx, _o) in enumerate(it, 1))
    if k == 'dictation':
        return 'يُملي المعلم: ' + '، '.join(f'{ar(i)}- {w}' for i, w in enumerate(it, 1))
    if k == 'match':
        rnd = random.Random(kw.get('seed', 7))
        right = list(range(len(it)))
        rnd.shuffle(right)
        pos = {j: i for i, j in enumerate(right)}
        return '، '.join(f'{ar(i + 1)}- {ALEF_LABELS[pos[i]]}' for i in range(len(it)))
    if k == 'choose':
        return '، '.join(f'{ar(i)}- {a}' for i, (_q, _o, a) in enumerate(it, 1))
    if k == 'complete':
        return '، '.join(f'{ar(i)}- {a}' for i, (_q, a) in enumerate(it, 1))
    if k == 'reorder':
        return ' / '.join(f'{ar(i)}- {s}' for i, s in enumerate(it, 1))
    if k == 'qa':
        return ' / '.join(f'{ar(i)}- {a}' for i, (_q, a) in enumerate(it, 1))
    if k == 'tf':
        return '، '.join(f'{ar(i)}- {"✓" if b else "✗"}' for i, (_s, b) in enumerate(it, 1))
    if k == 'transform':
        return ' / '.join(f'{ar(i)}- {t}' for i, (_s, t) in enumerate(it, 1))
    if k == 'odd':
        return '، '.join(f'{ar(i)}- {a}' for i, (_o, a) in enumerate(it, 1))
    if k == 'vowel':
        return '، '.join(f'{ar(i)}- {a}' for i, (_b, a) in enumerate(it, 1))
    if k == 'conj':
        blanks = kw.get('blanks', ())
        return '، '.join(f'{it[r][0]} ({kw["head"][c + 1]}): {TAGS.sub("", it[r][1][c])}' for r, c in sorted(blanks)) or None
    if k == 'mark':
        return '، '.join(f'{ar(i)}- {a}' for i, (_s, a) in enumerate(it, 1))
    if k == 'classify':
        return ' / '.join(f'{h}: ' + '، '.join(w for w, c in it if c == i) for i, h in enumerate(kw['heads']))
    if k == 'write' and kw.get('model'):
        return 'نموذج: ' + kw['model']
    if k == 'memory':
        return 'يكتب المتعلم من ذاكرته: ' + '، '.join(f'{ar(i)}- {w}' for i, w in enumerate(it, 1)) + ' (يقارن بالتمرين السابق ويصحح بقلم ملون).'
    if k == 'tr_from':
        from fr import fr
        return ' / '.join(f'{ar(i)}- {a}: {g} · {fr(g)}' if g else f'{ar(i)}- {a}: تُقبل كل ترجمة تؤدي المعنى' for i, (a, g) in enumerate(it, 1))
    if k == 'tr_text_to':
        return ' / '.join(f'{ar(i)}- {a}' for i, (a, _en, _fr) in enumerate(it, 1))
    if k == 'tr_text_from':
        return ' / '.join(f'{ar(i)}- {en_} · {fr_}' for i, (_a, en_, fr_) in enumerate(it, 1)) + ' (تُقبل كل ترجمة صحيحة المعنى)'
    if k == 'tr_to':
        return '، '.join(f'{ar(i)}- {a}' for i, (a, _g) in enumerate(it, 1))
    if k == 'copy' or k == 'trace':
        return None
    return None


# ---------------------------------------------------------------- pages

def head(title, color):
    return (f'<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>{e(title)}</title>'
            f'<link rel="stylesheet" href="../style.css"><style>:root{{--c:{color}}}</style></head><body>')


def sess_style(sci):
    return f'style="--sc:var({SCI[sci][2]})"'


def student_unit(u, letters):
    p = [f'<section class="page" style="--c:{u.color}">']
    p.append(f'<div class="unit-open"><div class="num">{e(u.label if hasattr(u, "label") else "الْوَحْدَةُ " + ar(u.no))}</div>'
             f'<h1>{e(u.title)}</h1><div class="sub">{e(u.sub)}</div></div>')
    p.append('<div class="goals"><b>🎯 فِي هَذِهِ الْوَحْدَةِ:</b><ul>' + ''.join(f'<li>{e(g)}</li>' for g in u.goals) + '</ul></div>')
    for i, s in enumerate(u.sessions, 1):
        nm, _t, _c, icon, en = SCI[s.sci]
        p.append(f'<div class="session{" newpage" if i > 1 else ""}" {sess_style(s.sci)}><div class="session-h"><span class="badge">الْحِصَّةُ {ar(i)}</span>'
                 f'<span class="ico">{icon}</span><span class="t">{e(s.title)}</span><span class="en">{e(nm)} · {en}</span></div>')
        for j, x in enumerate(s.exs, 1):
            p.append(render_ex(x, j, letters))
        p.append('</div>')
    if u.cando:
        p.append(f'<div class="session" {sess_style("muraja")}>' + render_ex(Ex('selfcheck', u.cando), 1) + '</div>')
    p.append('</section>')
    return ''.join(p)


def plan_html(i, s, u):
    nm, tname, _c, icon, _en = SCI[s.sci]
    pl = s.plan
    out = [f'<div class="plan" {sess_style(s.sci)}><div class="ph">{icon} الحصة {ar(i)} — {e(tname)}: {e(s.title)}</div><div class="pb">']
    out.append(f'<div><span class="lbl">الهدف:</span> {e(s.goal)}</div>')
    if pl.get('materials'):
        out.append(f'<div><span class="lbl">الوسائل:</span> {e(pl["materials"])}</div>')
    if pl.get('steps'):
        rows = ''.join(f'<tr><td>{e(t)}</td><td><b>{e(lbl)}:</b> {txt}</td></tr>' for t, lbl, txt in pl['steps'])
        out.append(f'<table class="plain steps">{rows}</table>')
    if pl.get('activity'):
        out.append(f'<div><span class="lbl">النشاط المقترح:</span> {pl["activity"]}</div>')
    if pl.get('diff'):
        out.append(f'<div><span class="lbl">مراعاة الفروق:</span> {e(pl["diff"])}</div>')
    if pl.get('tips'):
        out.append(f'<div><span class="lbl">تنبيه للمعلم:</span> {e(pl["tips"])}</div>')
    keys = []
    for j, x in enumerate(s.exs, 1):
        kt = key_text(x)
        if kt:
            keys.append(f'<div class="key"><b>مفتاح التمرين {ar(j)}:</b> {e(kt)}</div>')
    out.extend(keys)
    if s.exit:
        out.append('<div><span class="lbl">تقويم ختامي (بطاقة الخروج):</span><ol class="items small">' +
                   ''.join(f'<li>{e(q)} <span class="stamp">الإجابة: {e(a)}</span></li>' for q, a in s.exit) + '</ol></div>')
    if s.homework:
        out.append(f'<div><span class="lbl">الواجب:</span> {e(s.homework)}</div>')
    out.append('</div></div>')
    return ''.join(out)


def ins_parts(ex):
    icon, a, en = INS.get(ex.ins, ('', ex.ins, ''))
    if 'title' in ex.kw:
        a, en = ex.kw['title'], ex.kw.get('en', '')
    return icon, a, en


ORAL_SHEET = 'الْجُزْءُ الشَّفَهِيُّ: مَعَ الْمُعَلِّمِ'


def exam_html(x, letters):
    p = [f'<section class="page"><div class="exam" style="--sc:var(--test)"><div class="exam-h"><div class="title">{e(x.title)} — النموذج {e(x.model)}</div>'
         f'<div class="fields">العلامة: ........ / {ar(x.total)}<br>المدة: {ar(x.minutes)} دقيقة</div>'
         f'<div class="fields">الاسم: ................................ &nbsp; التاريخ: ..............</div></div>']
    if x.note:
        p.append(f'<div class="note">{e(x.note)}</div>')
    for n, s in enumerate(x.sections, 1):
        icon, a, en = ins_parts(s.ex)
        p.append(f'<div class="sec-h"><span>{ar(n)}. {icon} {e(a)} <span class="en">{e(en)}</span></span><span class="mark">({marks_word(s.marks)})</span></div>')
        p.append(render_ex(s.ex, n, letters, header=False))
    if x.oral:
        p.append(f'<div class="sec-h"><span>🗣️ {ORAL_SHEET} <span class="en">Oral part, with the teacher</span></span>'
                 f'<span class="mark">({marks_word(sum(o["marks"] for o in x.oral))})</span></div>')
        for o in x.oral:
            p.append(f'<div class="ex"><b>{e(o.get("sheet", o["title"]))}</b> <span class="mark">({marks_word(o["marks"])})</span>')
            if o.get('card'):
                p.append(f'<div class="text" style="font-size:22pt">{e(o["card"])}</div>')
            if o.get('questions'):
                p.append('<ol class="items" style="font-size:19pt">' + ''.join(f'<li>{e(q)}</li>' for q in o['questions']) + '</ol>')
            p.append('</div>')
    p.append('</div></section>')
    # key
    p.append(f'<section class="page t-body"><div class="keypage"><div class="title">🔑 نسخة التصحيح — {e(x.title)} — النموذج {e(x.model)} (المجموع {ar(x.total)})</div>')
    for n, s in enumerate(x.sections, 1):
        kt = key_text(s.ex) or 'تقدَّر الإجابة بحسب المعيار.'
        p.append(f'<div class="key"><b>{ar(n)}. {e(s.title)} ({marks_word(s.marks)}):</b> {e(kt)}<br><span class="small">توزيع العلامات: {e(s.marking)}</span></div>')
    for o in x.oral:
        p.append(f'<div class="key"><b>{e(o["title"])} ({marks_word(o["marks"])}):</b> {e(o["marking"])}</div>')
    if getattr(x, 'grading', None):
        p.append(f'<div class="note">{e(x.grading)}</div>')
    p.append('</div></section>')
    return ''.join(p)


def teacher_unit(u, letters):
    p = [f'<section class="page t-body" style="--c:{u.color}">']
    p.append(f'<div class="unit-open"><div class="num">دليل المعلم — {e(getattr(u, "t_label", "الوحدة " + ar(u.no)))}</div><h1>{e(u.title)}</h1>'
             f'<div class="sub">{e(u.sub)}</div></div>')
    if u.t_goals:
        rows = ''.join(f'<tr><th>{e(k)}</th><td>{e(v)}</td></tr>' for k, v in u.t_goals.items())
        out = f'<h3>أهداف الوحدة</h3><table class="plain">{rows}</table>'
        p.append(out)
    if u.vocab:
        p.append(f'<div><b>المفردات:</b> {e("، ".join(u.vocab))}</div>')
    if u.materials:
        p.append(f'<div><b>الوسائل العامة:</b> {e("، ".join(u.materials))}</div>')
    for n in u.t_notes:
        p.append(f'<div class="note">📌 {e(n)}</div>')
    from teaching import methods
    for i, s in enumerate(u.sessions, 1):
        ms = methods(s)
        mbox = ('<div class="note" style="background:#fffbea;border:1px solid #e3b341;padding:2mm 4mm"><b>💡 طرق التدريس في هذه الحصة</b><ul>'
                + ''.join(f'<li>{e(m)}</li>' for m in ms) + '</ul></div>') if ms else ''
        p.append(f'<div style="break-before:{"page" if i > 1 else "auto"}">' + plan_html(i, s, u) + mbox + '</div>')
    p.append('</section>')
    for x in u.exams:
        p.append(exam_html(x, letters))
    return ''.join(p)


EN_SPAN = re.compile(r'(<(span|td) class="?en"?[^>]*>)(.*?)(</\2>)', re.S)


def bilingual(page):
    """Add the French after every English gloss of a finished HTML page (books/fr.py; a missing one stops the build)."""
    from fr import fr

    def add(m):
        inner = m.group(3)
        if '<' in inner or not inner.strip():
            return m.group(0)
        if ' · ' in inner and inner.split(' · ', 1)[0] in ('قِرَاءَةٌ',):
            return m.group(0)
        parts = inner.split(' · ')
        last = html.unescape(parts[-1]).strip()
        try:
            f = fr(last)
        except KeyError:
            if re.search('[A-Za-z]', last):
                raise
            return m.group(0)
        if f == last:
            return m.group(0)
        return m.group(1) + inner + ' · ' + e(f) + m.group(4)
    return EN_SPAN.sub(add, page)
