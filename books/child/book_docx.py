"""Children's track, levels 10–15: one editable Word book per level, built from books/child/lvNN.py.

    python3 books/child/book_docx.py 10        # one level
    python3 books/child/book_docx.py           # levels 10–15

Output goes to books/out/ (not committed). The layout uses the same Word kit as the adult books (docx_writer,
docx_engine): cover, contents, one unit per opener with its four lessons, the level's glossary by root
(root, word, meaning, in the manner of «مختار الصحاح») and an answer key for the teacher at the end.
"""
import importlib
import random
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent)]
import docx_writer as W  # noqa: E402
from docx_writer import p, run, en, Cell, table, box_table, CW, frac, line_rule, page_break, NBSP  # noqa: E402
from docx_engine import opener, sides, tiny, inline, NUM, tile_specs, keep_together, LINE  # noqa: E402
from engine import ar  # noqa: E402
import glossary as G  # noqa: E402

LEVELS = range(10, 16)
COLOR = {10: '1F6FEB', 11: '8250DF', 12: '1A7F37', 13: 'B35900', 14: 'BF3989', 15: '0F766E'}
UNIT_COLORS = ['1F6FEB', '8250DF', 'BF3989', '1A7F37', 'B35900', '0E7490', 'CF222E']
LESSON = [('🔤', '1F6FEB'), ('📖', '1A7F37'), ('🧩', 'CF222E'), ('✍️', '8250DF')]
LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح']
TAG = re.compile(r'<[^>]+>')
BOLD = re.compile(r'<b>(.*?)</b>')
EMO = re.compile('[\U0001F000-\U0001FFFF\u2300-\u23FF\u2600-\u27BF\u2B00-\u2BFF][\uFE0F\u200D\U0001F000-\U0001FFFF\u2600-\u27BF]*')

INS = {
    'words': 'أَقْرَأُ الْكَلِمَاتِ: الْجَذْرَ، ثُمَّ الْكَلِمَةَ، ثُمَّ مَعْنَاهَا.',
    'match': 'أَكْتُبُ فِي الْمُرَبَّعِ حَرْفَ الْمَعْنَى الْمُنَاسِبِ لِكُلِّ كَلِمَةٍ.',
    'tf': 'أَضَعُ ✔️ أَمَامَ الْعِبَارَةِ الصَّحِيحَةِ، وَ✖️ أَمَامَ الْعِبَارَةِ الْخَطَإِ.',
    'qa': 'أُجِيبُ عَنِ الْأَسْئِلَةِ مِنَ النَّصِّ.',
    'sort': 'أَكْتُبُ كُلَّ كَلِمَةٍ فِي عَمُودِهَا.',
    'choose': 'أَضَعُ دَائِرَةً حَوْلَ الْإِجَابَةِ الصَّحِيحَةِ.',
    'order': 'أُرَتِّبُ الْكَلِمَاتِ، ثُمَّ أَكْتُبُ الْجُمْلَةَ.',
    'write': 'أَكْتُبُ:',
    'talk': 'أَتَحَدَّثُ:',
}


def grade(meta):
    m = re.search(r'الصَّفُّ (.+?)، الْوَحْدَةُ', meta['source'])
    return 'الصَّفُّ ' + m.group(1)


def topic(meta):
    s = meta['source'].split('{n}: ', 1)[1]
    return s.split('؛')[0].split('، وَمَعَانِي')[0]


def rich(s, size, color=None, hl='nahw'):
    """Text with <b> highlights (rule boxes)."""
    out, pos = [], 0
    for m in BOLD.finditer(s):
        out.append(run(TAG.sub('', s[pos:m.start()]), size, color=color))
        out.append(run(TAG.sub('', m.group(1)), size, True, hl))
        pos = m.end()
    out.append(run(TAG.sub('', s[pos:]), size, color=color))
    return ''.join(out)


def plain_text(s):
    return TAG.sub('', s)


def unique_pictures(units):
    """The picture (emoji) of each unit's text, keeping each picture once in the whole book."""
    seen, out = {'📜', '✍️', '📖', '🔤', '🧩', '🗣️', '✔️', '✖️'}, []
    for u in units:
        keep = [e for e in EMO.findall(u['text'][2]) if e.rstrip('\ufe0f') not in seen]
        seen |= {e.rstrip('\ufe0f') for e in keep}
        out.append(''.join(keep))
    return out


def scramble(sentence, rng):
    words = sentence.split()
    for _ in range(20):
        w = words[:]
        rng.shuffle(w)
        if w != words:
            return w
    return words[::-1]


# ---------------------------------------------------------------- pieces

def lesson_head(i, title, color):
    icon, c = LESSON[i - 1]
    content = run(f'{NBSP}الدَّرْسُ {ar(i)}{NBSP}', 13, color='white', shd=c) + run(f'  {icon}  ', 17) + run(title, 20, True)
    return p(content, style='Heading2', keep_next=True, before=300, after=120, bdr={'bottom': ('single', 18, c, 2)})


def ex_head(n, key, color, extra=None):
    icon = {'tf': '✔️', 'qa': '❓', 'match': '🔗', 'sort': '🗂️', 'choose': '⭕', 'order': '🔀', 'write': '✏️', 'talk': '🗣️', 'words': '🔤'}[key]
    return p(run(f'{NBSP}{ar(n)}{NBSP}', 12, True, 'white', shd=color) + run(f'  {icon} ', 16) + run(INS[key], 16, True)
             + (run('  ' + extra, 16) if extra else ''), keep_next=True, before=160, after=60)


def words_table(words, color):
    head = [Cell(p(run(h, 13, True), align='center', after=0), fill='EEF2F8') for h in ('الْجَذْرُ', 'الْكَلِمَةُ', 'الْمَعْنَى')]
    head.append(Cell(p(en('English', 9, 'ink'), align='center', after=0), fill='EEF2F8'))
    rows = [head]
    for w, r, m, e_ in words:
        rows.append([Cell(p(run(r, 15, True, color), align='center', after=0), valign='center'),
                     Cell(p(run(w, 22, True), align='center', after=0), valign='center'),
                     Cell(p(run(m, 16), after=0), valign='center'),
                     Cell(p(en(e_, 9, 'ink'), align='center', after=0), valign='center')])
    return table(rows, frac([1.2, 2.1, 4.6, 1.6]), borders=LINE, header_rows=1, heights=[None, (560, 'atLeast')], mar=(20, 90, 20, 90))


def match_ex(words, rng):
    means = [m for _w, _r, m, _e in words]
    order = list(range(len(words)))
    while order == sorted(order):
        rng.shuffle(order)
    rows = []
    for i, (w, _r, _m, _e) in enumerate(words):
        j = order[i]
        rows.append([Cell(p(run(f'{ar(i + 1)}. ', 13, color='muted') + run(w, 19, True), after=0), valign='center'),
                     Cell(p(run(NBSP, 18), after=0), borders=sides(('single', 12, '8A94A6')), valign='center'),
                     Cell(tiny()),
                     Cell(p(run(f'{LETTERS[i]}) ', 15, True, 'muted') + run(means[j], 16), after=0), valign='center')])
    key = {means[order[i]]: LETTERS[i] for i in range(len(words))}
    answer = '، '.join(f'{ar(i + 1)} ← {key[m]}' for i, m in enumerate(means))
    return table(rows, frac([2.3, 0.6, 0.3, 5.2]), heights=[(520, 'atLeast')], mar=(20, 60, 20, 60)), answer


def text_panel(title, paras, pic, color):
    c = p(run(title, 24, True, color), align='center', after=40)
    if pic:
        c += p(run(pic, 28), align='center', after=40)
    c += ''.join(p(run(x, 21), align='both', after=60) for x in paras)
    return table([[Cell(tiny(), fill=color), Cell(c, fill='F7F9FC', mar=(100, 240, 100, 240))]], [85, CW - 85], cant_split=False,
                 mar=(0, 0, 0, 0))


def tf_ex(items):
    rows = [[Cell(p(run(f'{ar(i)}. ', 13, color='muted') + run(s, 18), after=0), valign='center'),
             Cell(p(run(NBSP, 18), after=0), borders=sides(('single', 12, '8A94A6')), valign='center')]
            for i, (s, _ok) in enumerate(items, 1)]
    return table(rows, [CW - 900, 700], heights=[(500, 'atLeast')], mar=(20, 60, 20, 60), jc='right')


def qa_ex(items):
    out = []
    for i, (q, _a) in enumerate(items, 1):
        out.append(p(run(f'{ar(i)}. ', 13, color='muted') + run(q, 18), keep_next=True, after=0, before=60))
        out.append(line_rule())
    return ''.join(out)


def rule_box(point, color):
    title, lines = point
    c = p(run('💡 ', 17) + run(title, 20, True, color), after=60)
    c += ''.join(p(run('•  ', 16, color=color) + rich(x, 17), after=40) for x in lines)
    return box_table(c, fill='FFF8F0', border=('single', 12, color), mar=(100, 220, 100, 220))


def sort_ex(sort, rng):
    q, heads, items = sort
    words = [w for w, _k in items]
    rng.shuffle(words)
    n = len(heads)
    per = max(sum(1 for _w, k in items if k == h) for h in range(n))
    rows = [[Cell(p(run(h, 15, True, 'white'), align='center', after=0), fill='4B5563') for h in heads]]
    rows += [[Cell(p(run(NBSP, 18), after=0)) for _ in heads] for _ in range(per)]
    out = p(run(q, 17, True), keep_next=True, after=60) + inline(tile_specs(words, 17))
    out += table(rows, frac([1] * n), borders=LINE, header_rows=1, heights=[None, (520, 'atLeast')], mar=(20, 90, 20, 90))
    key = '؛ '.join(f'{h}: ' + '، '.join(w for w, k in items if k == i) for i, h in enumerate(heads))
    return out, key


def choose_ex(items):
    out = []
    for i, (q, opts, _a) in enumerate(items, 1):
        out.append(p(run(f'{ar(i)}. ', 13, color='muted') + run(q, 18), keep_next=True, after=20, before=60))
        out.append(p(run(f'{NBSP * 6}' + f'{NBSP * 8}'.join(f'◯ {o}' for o in opts), 18), after=60))
    return ''.join(out)


def order_ex(items, rng):
    out = []
    for i, s in enumerate(items, 1):
        out.append(inline([NUM(i)] + tile_specs(scramble(s, rng), 17)))
        out.append(line_rule())
    return ''.join(out)


def memo_box(title, lines, color):
    c = p(run(title, 20, True, color), align='center', after=80)
    c += ''.join(p(run(x, 20), align='center', after=60) for x in lines)
    return box_table(c, fill='FFFBF3', border=('double', 12, color), mar=(120, 300, 120, 300))


# ---------------------------------------------------------------- the book

def cover(level, meta, color):
    c = (p(run('MyProf', 12, color='muted'), align='center', after=100)
         + p(run('مَسَارُ الْأَطْفَالِ', 30, color=color), align='center', after=200)
         + p(run(f'الْمُسْتَوَى {ar(level)}', 54, True), align='center', after=0)
         + p(run(grade(meta), 40, True), align='center', after=300)
         + p(run(f'{NBSP * 4}كِتَابُ الطَّالِبِ وَمَفَاتِيحُ الْإِجَابَاتِ{NBSP * 4}', 22, color='white', shd=color), align='center', after=300)
         + p(run('🔤   📖   🧩   ✍️', 30), align='center', after=300)
         + p(run(topic(meta), 15, color='muted'), align='center', after=0))
    return box_table(c, fill='F3F7FF', border=('single', 72, color), height=(14600, 'exact'), valign='center', mar=(200, 500, 200, 500))


def contents(units, meta, color):
    out = [page_break(), opener(None, 'الْمُحْتَوَى', 'Contents', color, sub_en=True)]
    rows = [[Cell(p(run('الْوَحْدَةُ ' + ar(n), 15), after=0), valign='center'),
             Cell(p(run(u['title'], 17, True), after=0), valign='center'),
             Cell(p(en(u['help'][0], 9), after=0), valign='center')] for n, u in enumerate(units, 1)]
    rows.append([Cell(p(run('—', 15), after=0)), Cell(p(run('مُعْجَمُ الْمُسْتَوَى', 17, True), after=0)), Cell(p(en('Glossary by root', 9), after=0))])
    rows.append([Cell(p(run('—', 15), after=0)), Cell(p(run('مَفَاتِيحُ الْإِجَابَاتِ', 17, True), after=0)), Cell(p(en('Answer key', 9), after=0))])
    out.append(table(rows, frac([1.3, 5, 2.6]), borders=('dotted', 8, 'line'), mar=(10, 90, 10, 90)))
    lessons = '، '.join(f'{LESSON[i][0]} {t}' for i, t in enumerate(meta['titles']))
    out.append(p(run('كُلُّ وَحْدَةٍ أَرْبَعَةُ دُرُوسٍ: ' + lessons + '.', 15, color='muted'), before=120, after=0))
    return ''.join(out)


def unit(n, u, meta, pic, rng):
    color = UNIT_COLORS[(n - 1) % len(UNIT_COLORS)]
    titles = meta['titles']
    keys = {}
    out = [page_break(), opener('الْوَحْدَةُ ' + ar(n), u['title'], u['help'][0], color, sub_en=True)]
    # 1 — words
    out.append(lesson_head(1, titles[0], LESSON[0][1]))
    out.append(ex_head(1, 'words', color))
    out.append(words_table(u['words'], color))
    t, keys['match'] = match_ex(u['words'], rng)
    out.append(keep_together(ex_head(2, 'match', color) + t))
    # 2 — reading
    t_title, paras, _emo = u['text']
    out.append(lesson_head(2, titles[1], LESSON[1][1]))
    out.append(text_panel(t_title, paras, pic, color))
    out.append(keep_together(ex_head(1, 'tf', color) + tf_ex(u['tf'])))
    out.append(ex_head(2, 'qa', color))
    out.append(qa_ex(u['qa']))
    # 3 — the rule
    out.append(lesson_head(3, titles[2], LESSON[2][1]))
    out.append(rule_box(u['point'], color))
    out.append(ex_head(1, 'sort', color))
    t, keys['sort'] = sort_ex(u['sort'], rng)
    out.append(keep_together(t))
    out.append(ex_head(2, 'choose', color))
    out.append(choose_ex(u['choose']))
    out.append(ex_head(3, 'order', color))
    out.append(order_ex(u['order'], rng))
    # 4 — writing and memorising
    out.append(lesson_head(4, titles[3], LESSON[3][1]))
    out.append(ex_head(1, 'write', color, u['write'][0]))
    out += [line_rule() for _ in range(5)]
    out.append(ex_head(2, 'talk', color))
    out += [p(run(x.replace('🗣️', '').strip(), 18), after=60) for x in u['talk']]
    out.append(p(run(NBSP, 6), after=120))
    out.append(memo_box(meta['song_title'], u['song'], color))
    return ''.join(out), keys


def glossary(units, color):
    raw = [dict(ar=w, root=r, meaning=m, en=e_, unit=n) for n, u in enumerate(units, 1) for w, r, m, e_ in u['words']]
    entries = sorted(raw, key=G.root_key)
    out = [page_break(), opener(None, 'مُعْجَمُ الْمُسْتَوَى', 'Glossary by root · الْجَذْرُ، ثُمَّ الْكَلِمَةُ، ثُمَّ مَعْنَاهَا', color, sub_en=True),
           p(run('نَبْحَثُ عَنِ الْكَلِمَةِ بِجَذْرِهَا: نَحْذِفُ الزَّوَائِدَ، ثُمَّ نَذْهَبُ إِلَى بَابِ الْحَرْفِ الْأَوَّلِ مِنَ الْجَذْرِ. '
                 'الْمَعَانِي عَلَى طَرِيقَةِ «مُخْتَارِ الصِّحَاحِ».', 13, color='muted'), after=80)]
    w = frac([1.4, 2.2, 4.2, 1.5, 0.8])
    for h, xs in G.root_sections(entries):
        rows = [[Cell(p(run(f'بَابُ {h}', 18, True, 'white'), after=0), fill=color, span=5)],
                [Cell(p(run(t, 12, True), align='center', after=0), fill='EEF2F8') for t in ('الْجَذْرُ', 'الْكَلِمَةُ', 'الْمَعْنَى')]
                + [Cell(p(en('English', 9, 'ink'), align='center', after=0), fill='EEF2F8'),
                   Cell(p(run('الْوَحْدَةُ', 11, True), align='center', after=0), fill='EEF2F8')]]
        for x in xs:
            rows.append([Cell(p(run(x['root'], 14, True, color), align='center', after=0), valign='center'),
                         Cell(p(run(x['ar'], 17), after=0), valign='center'),
                         Cell(p(run(x['meaning'], 14), after=0), valign='center'),
                         Cell(p(en(x['en'], 9, 'ink'), align='center', after=0), valign='center'),
                         Cell(p(run(ar(x['unit']), 13), align='center', after=0), valign='center')])
        out.append(table(rows, w, borders=LINE, header_rows=2, heights=[None, None, (460, 'atLeast')], mar=(10, 80, 10, 80)))
    return ''.join(out)


def answer_key(units, keys, color):
    out = [page_break(), opener(None, 'مَفَاتِيحُ الْإِجَابَاتِ', 'Answer key for the teacher', '0E7490', sub_en=True)]

    def item(label, text):
        return p(run(label + ' ', 14, True, 'green') + run(text, 14), after=30)
    for n, (u, k) in enumerate(zip(units, keys), 1):
        body = [p(run(f'الْوَحْدَةُ {ar(n)}: ', 16, True, color) + run(plain_text(u['title']), 16, True), style='Heading3', keep_next=True,
                  before=160, after=40, bdr={'bottom': ('single', 8, color, 1)})]
        body.append(item('الدَّرْسُ ١ — التَّمْرِينُ ٢:', k['match']))
        body.append(item('الدَّرْسُ ٢ — التَّمْرِينُ ١:', '، '.join(f'{ar(i)} {"✔️" if ok else "✖️"}' for i, (_s, ok) in enumerate(u['tf'], 1))))
        body.append(item('الدَّرْسُ ٢ — التَّمْرِينُ ٢:', ' '.join(f'({ar(i)}) {a}.' for i, (_q, a) in enumerate(u['qa'], 1))))
        body.append(item('الدَّرْسُ ٣ — التَّمْرِينُ ١:', k['sort']))
        body.append(item('الدَّرْسُ ٣ — التَّمْرِينُ ٢:', '، '.join(f'({ar(i)}) {a}' for i, (_q, _o, a) in enumerate(u['choose'], 1))))
        body.append(item('الدَّرْسُ ٣ — التَّمْرِينُ ٣:', ' '.join(f'({ar(i)}) {s}' for i, s in enumerate(u['order'], 1))))
        body.append(item('الدَّرْسُ ٤ — نَمُوذَجٌ لِلْكِتَابَةِ:', u['write'][1]))
        out.append(keep_together(''.join(body)))
    return ''.join(out)


def build_level(level, out_dir):
    mod = importlib.import_module(f'child.lv{level:02d}')
    meta, units = mod.META, mod.UNITS
    color = COLOR[level]
    rng = random.Random(level)
    pics = unique_pictures(units)
    body, keys = [cover(level, meta, color), contents(units, meta, color)], []
    for n, u in enumerate(units, 1):
        xml, k = unit(n, u, meta, pics[n - 1], rng)
        body.append(xml)
        keys.append(k)
    body.append(glossary(units, color))
    body.append(answer_key(units, keys, color))
    path = Path(out_dir) / f'مسار الأطفال — المستوى {level}.docx'
    title = f'مسار الأطفال — المستوى {level} ({plain_text(grade(meta))})'
    W.save(path, ''.join(body), title, f'MyProf · Children · Level {level}')
    return path


def main():
    out = HERE.parent / 'out'
    out.mkdir(exist_ok=True)
    levels = [int(a) for a in sys.argv[1:]] or list(LEVELS)
    for lv in levels:
        print('wrote', build_level(lv, out))


if __name__ == '__main__':
    main()
