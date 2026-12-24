"""The book glossary (مُعْجَمُ الْكِتَابِ), shared by every book, in the HTML and the Word editions.

Student and teacher: the words in alphabetical order, in sections أ ب ت ث ..., with four columns:
the Arabic word, English, French, and an empty column the learner fills in another language.
Teacher only: the same words a second time, grouped by theme (home, school, work, verbs, names...).

Sorting follows the letters of the word as written: the vowel marks and the article «ال» are ignored,
hamza on or under alif counts as alif, and a «singular — plural» entry sorts by its singular.
"""
import re

from engine import e, ar

ORDER = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'
HEADS = {**{c: c for c in ORDER}, 'ا': 'أ', 'ه': 'هـ'}
MARKS = re.compile('[\u064b-\u0652\u0670\u0640]')
NORM = str.maketrans({'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ء': 'ا', 'ؤ': 'و', 'ئ': 'ي', 'ى': 'ي', 'ة': 'ه'})

THEMES = [
    ('greet', 'العبارات اليومية'), ('people', 'الأسرة والناس'), ('body', 'الجسم والصحة'), ('home', 'البيت'),
    ('school', 'المدرسة والجامعة'), ('work', 'العمل والمهن'), ('city', 'المدينة والأماكن'), ('travel', 'المواصلات والسفر'),
    ('market', 'السوق والملابس'), ('food', 'الطعام والشراب'), ('time', 'الزمن والمواعيد'), ('nature', 'الطبيعة والطقس'),
    ('animals', 'الحيوانات'), ('things', 'الأشياء'), ('colors', 'الألوان'), ('numbers', 'الأعداد والمقادير'),
    ('media', 'القراءة والكتابة والإعلام'), ('society', 'الحياة والمجتمع والقيم'), ('tech', 'التقنية'),
    ('adj', 'الصفات'), ('verbs', 'الأفعال'), ('func', 'أدوات وظروف'), ('names', 'الأعلام'),
    ('n_kalam', 'الكلام والإعراب وعلاماته'), ('n_fil', 'الأفعال وإعرابها'), ('n_raf', 'المرفوعات والنواسخ'), ('n_tabi', 'التوابع'),
    ('n_nasb', 'المنصوبات'), ('n_jarr', 'المخفوضات'), ('n_amil', 'الأسماء العاملة والتعجب والعدد'), ('balagha', 'البلاغة'), ('arud', 'العروض'),
]
THEME_NAME = dict(THEMES)

HEAD_AR = 'الْكَلِمَةُ'
HEAD_OTHER = 'لُغَةٌ أُخْرَى'


def bare(w):
    """The letters of the first form of an entry, without marks, digits or punctuation."""
    w = MARKS.sub('', w.split(' — ')[0])
    return re.sub(r'[^\u0621-\u064a ]', '', w).strip()


def sort_form(w):
    first = w.split(' — ')[0].strip()
    b = bare(first)
    # the article: a bare alif then lam (أَلْوَانٌ has a hamza, اِلْتَقَى a vowel on the alif)
    if first.startswith('ال') and len(b.split(' ')[0]) > 3:
        b = b[2:]
    return b.translate(NORM)


def key(w):
    return tuple(tuple(ORDER.index(c) for c in part if c in ORDER) for part in sort_form(w).split(' '))


END = re.compile('[\u064b-\u0652]+(?=\\s|$)')


def ident(w):
    """The word as vowelled, without its case ending or the article: بَابٌ = الْبَابُ, but شَعْرٌ ≠ شَعَرَ."""
    first = re.sub(r'[^\u0621-\u0652 ]', '', w.split(' — ')[0]).strip()
    if first.startswith('ال'):
        first = re.sub('^ال[\u064b-\u0652]*', '', first)  # the article, and the helping vowel on its lam
        m = re.match('(.)([\u064b-\u0652]*)', first)
        first = m.group(1) + m.group(2).replace('\u0651', '') + first[m.end():]  # the shadda of a sun letter
    return END.sub('', first)


def _same(a, b):
    n = lambda s: re.sub(r'^(the |la |le |l\')', '', re.sub(r'[?؟.!]', '', s.lower())).strip()  # noqa: E731
    return n(a) == n(b)


def build(raw, skip=()):
    """raw: (arabic, emoji, english, french, theme, unit). Returns entries (dicts) in alphabetical order, one per word:
    a word met twice keeps its first unit, takes the form that shows the plural, and adds any new meaning."""
    by = {}
    for w, emo, en_, fr, th, unit in raw:
        if w in skip:
            continue
        k = (key(w), ident(w))
        if k not in by:
            by[k] = dict(ar=w, emo=emo, en=en_, fr=fr, theme=th, unit=unit)
            continue
        x = by[k]
        if ' — ' in w and ' — ' not in x['ar']:
            x['ar'] = w
        if not any(_same(en_, q) for p in x['en'].split('; ') for q in [p] + p.split(', ')):
            x['en'] += '; ' + en_
            if not any(_same(fr, q) for p in x['fr'].split('; ') for q in [p] + p.split(', ')):
                x['fr'] += '; ' + fr
    return [by[k] for k in sorted(by)]


def sections(entries):
    out = []
    for x in entries:
        h = HEADS[sort_form(x['ar'])[0]]
        if not out or out[-1][0] != h:
            out.append((h, []))
        out[-1][1].append(x)
    return out


def by_theme(entries):
    known = [t for t, _n in THEMES]
    for x in entries:
        assert x['theme'] in known, x
    return [(THEME_NAME[t], [x for x in entries if x['theme'] == t]) for t in known if any(x['theme'] == t for x in entries)]


# ---------------------------------------------------------------- HTML

CSS = ('<style>.gloss{width:100%;border-collapse:collapse;margin:0 0 3mm;break-inside:auto}'
       '.gloss th,.gloss td{border:1px solid var(--line);padding:0.6mm 2.5mm;vertical-align:middle}'
       '.gloss tr{break-inside:avoid}.gloss thead{display:table-header-group}'
       '.gloss .band th{background:var(--c);color:#fff;font-size:20pt;text-align:right;padding:0 4mm;line-height:1.4}'
       '.gloss .cols th{background:#eef2f8;font-size:12pt;font-weight:bold;line-height:1.3}'
       '.gloss td.w{font-size:16pt;line-height:1.5;width:34%}.gloss td.l{font-size:9.5pt;color:var(--ink);width:22%}'
       '.gloss td.o{width:22%}.gloss td.u{width:10%;text-align:center;font-size:12pt}</style>')


def _row(x, last):
    cells = (f'<td class="w">{x["emo"]} {e(x["ar"])}</td><td class="l en" style="font-size:9.5pt;color:var(--ink)">{e(x["en"])}</td>'
             f'<td class="l en" style="font-size:9.5pt;color:var(--ink)">{e(x["fr"])}</td>')
    return f'<tr>{cells}{last}</tr>'


def html_alpha(entries, sub_en='Glossary'):
    out = [CSS, '<section class="page"><div class="unit-open"><h1>مُعْجَمُ الْكِتَابِ</h1>'
                f'<div class="sub">{e(sub_en)} · Arabic – English – Français</div></div>']
    cols = (f'<tr class="cols"><th>{HEAD_AR}</th><th><span class="en" style="font-size:10pt;color:var(--ink)">English</span></th>'
            f'<th><span class="en" style="font-size:10pt;color:var(--ink)">Français</span></th>'
            f'<th>{HEAD_OTHER} <span class="en" style="font-size:8pt">Other</span></th></tr>')
    for h, xs in sections(entries):
        rows = ''.join(_row(x, '<td class="o"></td>') for x in xs)
        out.append(f'<table class="gloss"><thead><tr class="band"><th colspan="4">{e(h)}</th></tr>{cols}</thead><tbody>{rows}</tbody></table>')
    out.append('</section>')
    return ''.join(out)


def html_themes(entries):
    out = [CSS, '<section class="page t-body"><div class="unit-open" style="--c:#0e7490"><div class="num">دليل المعلم</div>'
                '<h1 style="font-size:28pt">معجم الكتاب بحسب المحاور</h1></div>'
                '<p>الكلمات نفسها التي في المعجم الألفبائي، مرتبة بحسب المحور، وفي كل محور بحسب الحروف. والعمود الأخير رقم الوحدة التي تُعلَّم فيها الكلمة أول مرة.</p>']
    cols = ('<tr class="cols"><th>الكلمة</th><th><span class="en" style="font-size:10pt;color:var(--ink)">English</span></th>'
            '<th><span class="en" style="font-size:10pt;color:var(--ink)">Français</span></th><th>الوحدة</th></tr>')
    for name, xs in by_theme(entries):
        rows = ''.join(_row(x, f'<td class="u">{ar(x["unit"]) if x["unit"] else "—"}</td>') for x in xs)
        out.append(f'<table class="gloss"><thead><tr class="band"><th colspan="4" style="font-size:16pt">{e(name)} ({ar(len(xs))})</th></tr>{cols}</thead>'
                   f'<tbody>{rows}</tbody></table>')
    out.append('</section>')
    return ''.join(out)


# ---------------------------------------------------------------- Word

def _docx_tables(groups, last_head, last_cell, color, band_size):
    from docx_writer import p, run, en, Cell, table, frac
    from docx_engine import LINE
    w = frac([3.4, 2.4, 2.4, 2.2])
    out = []
    for name, xs in groups:
        band = [Cell(p(run(name, band_size, True, 'white'), after=0), fill=color, span=4)]
        cols = [Cell(p(run(HEAD_AR if last_head == HEAD_OTHER else 'الكلمة', 12, True), after=0), fill='EEF2F8'),
                Cell(p(en('English', 10, 'ink'), after=0), fill='EEF2F8'), Cell(p(en('Français', 10, 'ink'), after=0), fill='EEF2F8'),
                Cell(p(run(last_head, 12, True), after=0), fill='EEF2F8')]
        rows = [band, cols]
        for x in xs:
            rows.append([Cell(p(run(f'{x["emo"]} {x["ar"]}', 16), after=0), valign='center'),
                         Cell(p(en(x['en'], 9.5, 'ink'), after=0), valign='center'),
                         Cell(p(en(x['fr'], 9.5, 'ink'), after=0), valign='center'), last_cell(x)])
        out.append(table(rows, w, borders=LINE, header_rows=2, heights=[None, None, (480, 'atLeast')], mar=(10, 90, 10, 90)))
        out.append(p(run(' ', 6), after=0))
    return ''.join(out)


def docx_alpha(entries, color, sub_en='Glossary'):
    from docx_writer import p, run, Cell, page_break
    from docx_engine import opener
    head = page_break() + opener(None, 'مُعْجَمُ الْكِتَابِ', f'{sub_en} · Arabic – English – Français', color, sub_en=True) + p(run(' ', 6), after=60)
    return head + _docx_tables(sections(entries), HEAD_OTHER, lambda x: Cell(p(run(' ', 12), after=0)), color, 20)


def docx_themes(entries):
    from docx_writer import p, run, Cell
    from docx_engine import t_section, para
    body = para('', 'الكلمات نفسها التي في المعجم الألفبائي، مرتبة بحسب المحور، وفي كل محور بحسب الحروف. والعمود الأخير رقم الوحدة التي تُعلَّم فيها الكلمة أول مرة.')
    groups = [(f'{n} ({ar(len(xs))})', xs) for n, xs in by_theme(entries)]
    unit = lambda x: Cell(p(run(ar(x['unit']) if x['unit'] else '—', 12), align='center', after=0), valign='center')  # noqa: E731
    return t_section('معجم الكتاب بحسب المحاور', body + _docx_tables(groups, 'الوحدة', unit, '0E7490', 16))


# ---------------------------------------------------------------- Book 3 onward: by root, with the meaning

def root_key(x):
    """Sort by the root's letters (as «مختار الصحاح» does), then by the word; a word with no root sorts by its own letters."""
    r = x.get('root', '—')
    letters = r.replace(' ', '') if r != '—' else sort_form(x['ar']).replace(' ', '')
    return (tuple(ORDER.index(c) for c in letters.translate(NORM) if c in ORDER), key(x['ar']))


def build_roots(raw):
    """raw: dicts with ar, emo, en, fr, root, meaning, theme, unit. One entry per word (first unit kept), in root order."""
    by = {}
    for x in raw:
        k = (key(x['ar']), ident(x['ar']))
        if k not in by:
            by[k] = dict(x)
    return sorted(by.values(), key=root_key)


def root_sections(entries):
    out = []
    for x in entries:
        r = x.get('root', '—')
        c = (r.replace(' ', '') if r != '—' else sort_form(x['ar'])).translate(NORM)[0]
        h = HEADS[c]
        if not out or out[-1][0] != h:
            out.append((h, []))
        out[-1][1].append(x)
    return out


CSS3 = ('<style>.gloss3{width:100%;border-collapse:collapse;margin:0 0 3mm}'
        '.gloss3 th,.gloss3 td{border:1px solid var(--line);padding:0.6mm 2mm;vertical-align:middle}'
        '.gloss3 tr{break-inside:avoid}.gloss3 thead{display:table-header-group}'
        '.gloss3 .band th{background:var(--c);color:#fff;font-size:20pt;text-align:right;padding:0 4mm;line-height:1.4}'
        '.gloss3 .cols th{background:#eef2f8;font-size:12pt;font-weight:bold;line-height:1.3}'
        '.gloss3 td.r{font-size:15pt;width:11%;text-align:center;color:var(--c);font-weight:bold;white-space:nowrap}'
        '.gloss3 td.w{font-size:16pt;line-height:1.5;width:24%}.gloss3 td.m{font-size:13pt;line-height:1.55;width:43%}'
        '.gloss3 td.l{width:22%;line-height:1.25}.gloss3 td.u{width:9%;text-align:center;font-size:12pt}</style>')


def _row3(x, last):
    lang = (f'<span class="en" style="font-size:9pt;color:var(--ink)">{e(x["en"])}</span><br>'
            f'<span class="en" style="font-size:8.5pt">{e(x["fr"])}</span>')
    return (f'<tr><td class="r">{e(x["root"])}</td><td class="w">{x["emo"]} {e(x["ar"])}</td><td class="m">{e(x["meaning"])}</td>'
            f'{last if last is not None else f"<td class=l>{lang}</td>"}</tr>')


def _cols3(last):
    return (f'<tr class="cols"><th>الْجَذْرُ</th><th>{HEAD_AR}</th><th>الْمَعْنَى</th><th>{last}</th></tr>')


def html_roots(entries, sub_en='Glossary by root'):
    out = [CSS3, '<section class="page"><div class="unit-open"><h1>مُعْجَمُ الْكِتَابِ</h1>'
                 f'<div class="sub">{e(sub_en)} · الْجَذْرُ، ثُمَّ الْكَلِمَةُ، ثُمَّ مَعْنَاهَا</div></div>'
                 '<p class="note" style="font-size:12pt">نَبْحَثُ عَنِ الْكَلِمَةِ بِجَذْرِهَا: نَحْذِفُ الزَّوَائِدَ، ثُمَّ نَذْهَبُ إِلَى بَابِ الْحَرْفِ الْأَوَّلِ مِنَ الْجَذْرِ. '
                 'الْمَعَانِي عَلَى طَرِيقَةِ «مُخْتَارِ الصِّحَاحِ».</p>']
    cols = _cols3('<span class="en" style="font-size:10pt;color:var(--ink)">English · Français</span>')
    for h, xs in root_sections(entries):
        rows = ''.join(_row3(x, None) for x in xs)
        out.append(f'<table class="gloss3"><thead><tr class="band"><th colspan="4">بَابُ {e(h)}</th></tr>{cols}</thead><tbody>{rows}</tbody></table>')
    out.append('</section>')
    return ''.join(out)


def html_themes_roots(entries):
    out = [CSS3, '<section class="page t-body"><div class="unit-open" style="--c:#0e7490"><div class="num">دليل المعلم</div>'
                 '<h1 style="font-size:28pt">معجم الكتاب بحسب المحاور</h1></div>'
                 '<p>الكلمات نفسها التي في المعجم، مرتبة بحسب المحور، وفي كل محور بحسب الجذر. والعمود الأخير رقم الوحدة التي تُعلَّم فيها الكلمة أول مرة.</p>']
    cols = _cols3('الوحدة')
    for name, xs in by_theme(entries):
        xs = sorted(xs, key=root_key)
        rows = ''.join(_row3(x, f'<td class="u">{ar(x["unit"]) if x["unit"] else "—"}</td>') for x in xs)
        out.append(f'<table class="gloss3"><thead><tr class="band"><th colspan="4" style="font-size:16pt">{e(name)} ({ar(len(xs))})</th></tr>{cols}</thead>'
                   f'<tbody>{rows}</tbody></table>')
    out.append('</section>')
    return ''.join(out)


def _docx_roots(groups, last_head, last_cell, color, band_size):
    from docx_writer import p, run, en, Cell, table, frac
    from docx_engine import LINE
    w = frac([1.1, 2.3, 4.2, 2.2])
    out = []
    for name, xs in groups:
        band = [Cell(p(run(name, band_size, True, 'white'), after=0), fill=color, span=4)]
        cols = [Cell(p(run(h, 12, True), after=0), fill='EEF2F8') for h in ('الجذر', 'الكلمة', 'المعنى')]
        cols.append(Cell(p(run(last_head, 12, True) if last_head else en('English · Français', 10, 'ink'), after=0), fill='EEF2F8'))
        rows = [band, cols]
        for x in xs:
            rows.append([Cell(p(run(x['root'], 14, True, color), align='center', after=0), valign='center'),
                         Cell(p(run(f'{x["emo"]} {x["ar"]}', 16), after=0), valign='center'),
                         Cell(p(run(x['meaning'], 13), after=0), valign='center'), last_cell(x)])
        out.append(table(rows, w, borders=LINE, header_rows=2, heights=[None, None, (480, 'atLeast')], mar=(10, 80, 10, 80)))
        out.append(p(run(' ', 6), after=0))
    return ''.join(out)


def docx_roots(entries, color, sub_en='Glossary by root'):
    from docx_writer import p, run, en, Cell, page_break
    from docx_engine import opener
    head = (page_break() + opener(None, 'مُعْجَمُ الْكِتَابِ', f'{sub_en} · الجذر، ثم الكلمة، ثم معناها', color, sub_en=True)
            + p(run('نَبْحَثُ عَنِ الْكَلِمَةِ بِجَذْرِهَا: نَحْذِفُ الزَّوَائِدَ، ثُمَّ نَذْهَبُ إِلَى بَابِ الْحَرْفِ الْأَوَّلِ مِنَ الْجَذْرِ. '
                    'الْمَعَانِي عَلَى طَرِيقَةِ «مُخْتَارِ الصِّحَاحِ».', 12, color='muted'), after=60))
    lang = lambda x: Cell(p(en(x['en'], 9, 'ink'), after=0) + p(en(x['fr'], 8.5), after=0), valign='center')  # noqa: E731
    return head + _docx_roots([(f'بَابُ {h}', xs) for h, xs in root_sections(entries)], None, lang, color, 20)


def docx_themes_roots(entries):
    from docx_writer import p, run, Cell
    from docx_engine import t_section, para
    body = para('', 'الكلمات نفسها التي في المعجم، مرتبة بحسب المحور، وفي كل محور بحسب الجذر. والعمود الأخير رقم الوحدة التي تُعلَّم فيها الكلمة أول مرة.')
    groups = [(f'{n} ({ar(len(xs))})', sorted(xs, key=root_key)) for n, xs in by_theme(entries)]
    unit = lambda x: Cell(p(run(ar(x['unit']) if x['unit'] else '—', 12), align='center', after=0), valign='center')  # noqa: E731
    return t_section('معجم الكتاب بحسب المحاور', body + _docx_roots(groups, 'الوحدة', unit, '0E7490', 16))
