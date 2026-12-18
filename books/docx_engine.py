"""Word edition of the book engine: the same book data as engine.py, laid out as an editable .docx with docx_writer.

Every function here mirrors one in engine.py, so the HTML/PDF and the Word files show the same content and design.
"""
import random
import re

from engine import KEY_EN, SCI, ALEF_LABELS, NONJOIN, ar, clusters, key_text, marks_word, ins_parts, ORAL_SHEET, Ex
from docx_writer import p, run, en, br, Cell, table, box_table, CW, even, frac, line_rule, page_break, text_width, NBSP

HL = re.compile(r'<span class=hl>(.*?)</span>')
TAG = re.compile(r'<[^>]+>')
LINE = ('single', 8, 'line')
GREY = ('single', 12, '8A94A6')


def sides(spec):
    return {s: spec for s in ('top', 'left', 'bottom', 'right')}


def tiny():
    return p(run(NBSP, 3), after=0, line=(60, 'exact'))


def rich(s, size, bold=False, color=None):
    """Text that may hold <span class=hl> highlights (rule boxes)."""
    out, pos = [], 0
    for m in HL.finditer(s):
        out.append(run(s[pos:m.start()], size, bold, color))
        out.append(run(m.group(1), size, True, 'nahw'))
        pos = m.end()
    out.append(run(TAG.sub('', s[pos:]), size, bold, color))
    return ''.join(out)


def num(i, size=13):
    return run(f'{ar(i)}. ', size, color='muted')


def keep_together(xml):
    """Keep every paragraph with the next one (like CSS break-inside: avoid), except the last."""
    def add(m):
        inner = m.group(1)
        if '<w:keepNext/>' in inner:
            return m.group(0)
        if inner.startswith('<w:pStyle'):
            i = inner.index('/>') + 2
            inner = inner[:i] + '<w:keepNext/>' + inner[i:]
        else:
            inner = '<w:keepNext/>' + inner
        return f'<w:pPr>{inner}</w:pPr>'
    xml = re.sub(r'<w:pPr>(.*?)</w:pPr>', add, xml)
    i = xml.rfind('<w:keepNext/>')
    return xml[:i] + xml[i + len('<w:keepNext/>'):] if i >= 0 else xml


def spaced(rows, widths, vgap=90, **kw):
    """A table whose rows are separated by thin empty rows (CSS grid gap)."""
    out = []
    for i, r in enumerate(rows):
        if i:
            out.append([Cell(p(run(NBSP, 2), after=0, line=(vgap, 'exact')), span=len(widths))])
        out.append(r)
    heights = []
    for i in range(len(out)):
        heights.append((vgap, 'exact') if i % 2 else None)
    return table(out, widths, heights=heights, **kw)


def cards(cells, ncols, gap=140, vgap=110, total=CW):
    """Separate framed cells in a grid, like the CSS card grids."""
    cw = (total - gap * (ncols - 1)) // ncols
    widths = []
    for i in range(ncols):
        widths.append(cw)
        if i < ncols - 1:
            widths.append(gap)
    widths[-1] += total - sum(widths)
    rows = []
    for i in range(0, len(cells), ncols):
        chunk = cells[i:i + ncols]
        while len(chunk) < ncols:
            chunk.append(Cell(tiny()))
        row = []
        for j, c in enumerate(chunk):
            row.append(c)
            if j < ncols - 1:
                row.append(Cell(tiny()))
        rows.append(row)
    return spaced(rows, widths, vgap, mar=(30, 60, 30, 60))


def raw_lat(text, size):
    """A line of English or French as the learner reads it (left to right, not a small gloss)."""
    from docx_writer import rpr, EN
    from xml.sax.saxutils import escape
    return f'<w:r>{rpr(size, False, None, EN, False)}<w:t xml:space="preserve">\u200e{escape(text)}\u200e</w:t></w:r>'


def word_cell(w, emo='', gloss=''):
    """A word and its meaning in English and French. No picture: the meaning is written (the author's choice)."""
    c = p(run(w, 26), align='center', after=0)
    if gloss:
        c += p(en(gloss, 7), align='center', after=0)
    return Cell(c, fill='FBFCFE', borders=sides(LINE), valign='center')


def text_box(heading, paras, sc, size=24, emo=None):
    c = ''
    if heading:
        c += p(run(heading, size - 2, True, sc), after=40)
    if emo:
        c += p(run(emo, 26), align='center', after=0)
    c += ''.join(p(run(x, size), after=60) for x in paras)
    return table([[Cell(tiny(), fill=sc), Cell(c, fill='F7F9FC', mar=(80, 200, 80, 200))]], [85, CW - 85], cant_split=False,
                 mar=(0, 0, 0, 0))


def gap_specs(word, idx, size=30):
    """The word with a box in place of one letter: كـ[ ]ـتاب."""
    cl = clusters(word)
    pre = ''.join(cl[:idx])
    post = ''.join(cl[idx + 1:])
    if pre and cl[idx - 1][0] not in NONJOIN:
        pre += 'ـ'
    if post and cl[idx][0] not in NONJOIN:
        post = 'ـ' + post
    a, wa = T(pre, size) if pre else SP(0)
    b, wb = T(post, size) if post else SP(0)
    return [(a, max(wa - 120, 60)), BOX(700), (b, max(wb - 120, 60))]


def two_cols(items, n=2):
    """Lay paragraphs out in n borderless columns, reading row by row."""
    rows = []
    for i in range(0, len(items), n):
        chunk = items[i:i + n]
        while len(chunk) < n:
            chunk.append(tiny())
        rows.append([Cell(x) for x in chunk])
    return table(rows, even(n), mar=(0, 60, 0, 60))


# ---- inline rows: tiles, boxes and words side by side, as cells of a borderless full-width table

PAD = 220


def T(text, size, color=None, bold=False):
    return Cell(p(run(text, size, bold, color), after=0), valign='center'), text_width(text, size) + PAD


def NUM(i):
    return Cell(p(run(f'{ar(i)}.', 13, color='muted'), after=0), valign='center'), 520


def TILE(text, size):
    return (Cell(p(run(text, size), align='center', after=0), fill='FFFFFF', borders=sides(GREY), valign='center'),
            text_width(text, size) + PAD + 160)


def BOX(width, size=20):
    return Cell(p(run(NBSP, size), after=0), fill='FFFFFF', borders=sides(GREY), valign='center'), width


def SP(width=120):
    return Cell(tiny()), width


def tile_specs(words, size, gap=130):
    out = []
    for i, w in enumerate(words):
        if i:
            out.append(SP(gap))
        out.append(TILE(w, size))
    return out


def inline(specs, height=None, frame=None, after=True):
    """Lay specs out right to left; wrap to more rows when they do not fit the line."""
    lines, cur, used = [], [], 0
    for c, w in specs:
        if cur and used + w > CW:
            lines.append(cur)
            cur, used = [SP(520)], 520
        cur.append((c, w))
        used += w
    lines.append(cur)
    out = []
    for ln in lines:
        cells = [c for c, _w in ln]
        widths = [w for _c, w in ln]
        rest = CW - sum(widths)
        if rest > 0:
            cells.append(Cell(tiny()))
            widths.append(rest)
        out.append(table([cells], widths, heights=[(height, 'atLeast')] if height else None, mar=(30, 60, 30, 60), frame=frame))
    return ''.join(out)


def grid_rows(rows, height=None, vgap=70):
    """Several inline rows aligned in columns (one table); falls back to inline() when they do not fit."""
    n = len(rows[0])
    if any(len(r) != n for r in rows):
        return ''.join(inline(r, height) for r in rows)
    widths = [max(r[i][1] for r in rows) for i in range(n)]
    if sum(widths) > CW:
        return ''.join(inline(r, height) for r in rows)
    rest = CW - sum(widths)
    cells = [[c for c, _w in r] + ([Cell(tiny())] if rest > 0 else []) for r in rows]
    widths = widths + ([rest] if rest > 0 else [])
    out, hs = [], []
    for i, r in enumerate(cells):
        if i:
            out.append([Cell(p(run(NBSP, 2), after=0, line=(vgap, 'exact')), span=len(widths))])
            hs.append((vgap, 'exact'))
        out.append(r)
        hs.append((height, 'atLeast') if height else None)
    return table(out, widths, heights=hs, mar=(30, 60, 30, 60))


def ex_head(ex, n, sc, size=16):
    icon, a, e_ = ins_parts(ex)
    return p(run(f'{NBSP}{ar(n)}{NBSP}', 12, True, 'white', shd=sc) + run(f'  {icon} ', size) + run(a, size, True) + en(e_, 8),
             keep_next=True, before=140, after=40)


FLOW = ('trace', 'copy', 'dictation', 'qa', 'reorder', 'transform', 'write', 'tr_from', 'tr_to', 'memory', 'tr_text_to', 'tr_text_from')


def render_ex(ex, n, sc, letters=None, header=True, base=17):
    k, it, kw = ex.kind, ex.items, ex.kw
    out = [ex_head(ex, n, sc) if header else '']
    if kw.get('passage'):
        ph, pp = kw['passage']
        out.append(text_box(ph, pp, sc, 22))
    if k == 'letter_cards':
        cells = []
        for l in it:
            name, kwd, emo = letters[l]
            cells.append(Cell(p(run(l, 60, color=sc), align='center', after=0, line=(1500, 'exact')) +
                              p(run(name, 18), align='center', after=0) + p(run(kwd, 17), align='center', after=0) +
                              p(en(KEY_EN.get(kwd, ''), 7), align='center', after=0),
                              borders=sides(('single', 16, sc)), valign='center'))
        out.append(cards(cells, min(len(it), ex.cols)))
    elif k == 'forms':
        name_size = kw.get('name_size', 20)
        head = ['الْحَرْفُ', 'وَحْدَهُ', 'فِي الْأَوَّلِ', 'فِي الْوَسَطِ', 'فِي الْآخِرِ']
        rows = [[Cell(p(run(h, 13, True), align='center', after=0), fill='F2F5FA') for h in head]]
        for l in it:
            f = [l, l, 'ـ' + l, 'ـ' + l] if l in NONJOIN else [l, l + 'ـ', 'ـ' + l + 'ـ', 'ـ' + l]
            rows.append([Cell(p(run(letters[l][0], name_size), align='center', after=0), valign='center')] +
                        [Cell(p(run(x, 32), align='center', after=0), valign='center') for x in f])
        out.append(table(rows, even(5), borders=LINE, header_rows=1))
        if any(l in NONJOIN for l in it):
            nj = '، '.join(l for l in it if l in NONJOIN)
            out.append(p(run(f'⚠️ ({nj}) لَا يَتَّصِلُ بِمَا بَعْدَهُ.', 13, color='muted')))
    elif k in ('grid', 'syll'):
        out.append(cards([word_cell(x) if isinstance(x, str) else word_cell(*x) for x in it], ex.cols))
    elif k == 'vocab':
        out.append(cards([word_cell(w, emo, g) for w, emo, g in it], ex.cols))
    elif k == 'circle':
        for target, row in it:
            out.append(p(run(target, 28, color=sc) + run('  │  ', 22, color='line') + run('    '.join(row), 27), after=20))
    elif k == 'listen_circle':
        for i, (_say, opts) in enumerate(it, 1):
            out.append(p(num(i) + run('      '.join(opts), 27), after=20))
    elif k == 'connect':
        out.append(grid_rows([[NUM(i), T(' + '.join(clusters(w)) + ' =', 28), SP(150), BOX(3400)] for i, w in enumerate(it, 1)], 760))
    elif k == 'split':
        rows = []
        for i, w in enumerate(it, 1):
            specs = [NUM(i), T(w + ' =', 28), SP(150)]
            for j, _c in enumerate(clusters(w)):
                if j:
                    specs.append(T('+', 20, 'muted'))
                specs.append(BOX(850))
            rows.append(specs)
        out.append(grid_rows(rows, 700))
    elif k == 'missing':
        out.append(grid_rows([[NUM(i)] + gap_specs(w, idx, 28) + [SP(500)] + tile_specs(opts, 18) for i, (w, idx, opts) in enumerate(it, 1)], 700))
    elif k == 'trace':
        rep = kw.get('rep', 4)
        for x in it:
            out.append(p(run(x, 44) + run('   ' + '   '.join(x for _ in range(rep)), 44, color='8D99AD', outline=True),
                         keep_next=True, after=0))
            out.append(line_rule(True))
    elif k == 'copy':
        for x in it:
            out.append(p(run(x, 28) if isinstance(x, str) else run(x[0] + '   ', 28) + en(x[1], 9), keep_next=True, after=0))
            out.append(line_rule(True))
            if ex.ins == 'copy2':  # sentences: two lines each
                out.append(line_rule(True))
    elif k == 'tr_from':
        for i, (a, _g) in enumerate(it, 1):
            out.append(p(num(i) + run(a + '  ←', 24), keep_next=True, after=0))
            out.append(line_rule())
    elif k == 'tr_to':
        for i, (_a, g) in enumerate(it, 1):
            out.append(p(num(i) + run('←  ', 18) + en(g, 13, None), keep_next=True, after=0))
            out.append(line_rule(True))
    elif k == 'tr_text_to':
        for i, (_a, en_, fr_) in enumerate(it, 1):
            out.append(p(num(i) + raw_lat('EN  ' + en_, 13), keep_next=True, after=0, bidi=False))
            out.append(p(raw_lat('FR  ' + fr_, 13), keep_next=True, after=0, bidi=False))
            out.append(line_rule(True))
            out.append(line_rule(True))
    elif k == 'tr_text_from':
        for i, (a, _en, _fr) in enumerate(it, 1):
            out.append(p(num(i) + run(a, 24), keep_next=True, after=0))
            out.append(line_rule(True))
            out.append(line_rule(True))
    elif k == 'memory':
        rule = ('dashed', 8, '9AA5B8', 1)
        items = [p(num(i) + run(NBSP, 22), after=60, bdr={'bottom': rule, 'between': rule}) for i in range(1, len(it) + 1)]
        out.append(two_cols(items) if len(it) > 3 else ''.join(items))
    elif k == 'dictation':
        n_ = kw.get('n', len(it))
        rule = ('dashed', 8, '9AA5B8', 1)
        items = [p(num(i) + run(NBSP, 22), after=60, bdr={'bottom': rule, 'between': rule}) for i in range(1, n_ + 1)]
        out.append(two_cols(items) if n_ > 5 else ''.join(items))
    elif k == 'match':
        rnd = random.Random(kw.get('seed', 7))
        right = list(range(len(it)))
        rnd.shuffle(right)
        rows = []
        for i, (w, _g) in enumerate(it):
            j = right[i]
            rows.append([Cell(p(run(f'{ar(i + 1)}. {w}', 24), align='center', after=0), borders=sides(LINE), valign='center'),
                         Cell(p(run('• • •', 14, color='8A94A6'), align='center', after=0), valign='center'),
                         Cell(p(run(f'{ALEF_LABELS[i]}. ', 18) + en(it[j][1], 11, None), align='center', after=0), borders=sides(LINE), valign='center')])
        out.append(spaced(rows, frac([1, 0.45, 1]), 60))
    elif k == 'choose':
        out.append(grid_rows([[NUM(i), T(q, 21), SP(250)] + tile_specs(opts, 19) for i, (q, opts, _a) in enumerate(it, 1)]))
    elif k == 'complete':
        out.append(inline([SP(200)] + tile_specs(kw['bank'], 19), frame=('single', 12, '8A94A6')))
        out.append(p(run(NBSP, 4), after=0, line=(80, 'exact')))
        for i, (q, _a) in enumerate(it, 1):
            out.append(p(num(i) + run(q, 21), after=60))
    elif k == 'reorder':
        rnd = random.Random(kw.get('seed', 3))
        for i, s in enumerate(it, 1):
            ws = s.rstrip('.؟!،').split()
            sh = ws[:]
            for _ in range(5):
                rnd.shuffle(sh)
                if sh != ws:
                    break
            out.append(keep_together(inline([NUM(i)] + tile_specs(sh, 19)) + p(run(NBSP, 2), after=0)))
            out.append(line_rule())
    elif k == 'qa':
        for i, (q, _a) in enumerate(it, 1):
            out.append(p(num(i) + run(q, 20), keep_next=True, after=0))
            out += [line_rule() for _ in range(kw.get('n', 1))]
    elif k == 'text':
        emo = TAG.sub('', kw.get('emo', '')).strip() or None
        out.append(text_box(kw.get('heading', ''), it, sc, kw.get('size', 24), emo))
    elif k == 'dialogue':
        av = kw.get('av', {})
        rows = [[Cell(p(run(av.get(w, '🙂'), 17), after=0)), Cell(p(run(w + ':', 21, True, sc), after=0)), Cell(p(run(l, 21), after=0))]
                for w, l in it]
        out.append(table(rows, [650, 2100, CW - 2750], mar=(10, 60, 10, 60)))
    elif k == 'rule':
        c = p(run(kw.get('head', ''), 17, True, 'nahw'), after=20) + ''.join(p(rich(x, 21), after=20) for x in it)
        out.append(box_table(c, fill='FFF7F7', border=('single', 16, 'nahw')))
    elif k == 'talk':
        cells = [Cell(p(run(emo, 28), align='center', after=0) + p(run(t, 16), align='center', after=0), borders=sides(LINE))
                 for emo, t in it]
        out.append(cards(cells, 3))
    elif k == 'roleplay':
        cells = [Cell(p(run(h, 16, True), after=0) + p(run(b, 16), after=0), borders=sides(('dashed', 16, sc))) for h, b in it]
        out.append(cards(cells, 2))
    elif k == 'banner':
        c = p(run(kw.get('icon', '🏁') + ' ', 17) + run(it[0], 17, True), after=0) + ''.join(p(run(x, 17), after=0) for x in it[1:])
        out.append(box_table(c, fill='ECFEFF', border=('single', 12, 'test')))
    elif k == 'game':
        c = p(run('🧩 ', 17) + run(it[0], 17, True), after=0) + (p(run(it[1], 17), after=0) if len(it) > 1 else '')
        out.append(box_table(c, fill='FFF8E6', border=('single', 12, 'E3B341')))
    elif k == 'selfcheck':
        for x in it:
            out.append(p(run('☐  ', 15) + run(x, 17) + run('    😀 🙂 😐', 14), after=20))
    elif k == 'write':
        out.append(p(run(kw.get('prompt', ''), 20), keep_next=True, after=0))
        out += [line_rule() for _ in range(kw.get('n', 3))]
    elif k == 'tf':
        for i, (s, _b) in enumerate(it, 1):
            out.append(p(num(i) + run(s + '   ', 21) + run('(' + NBSP * 12 + ')', 21, color='8A94A6'), after=60))
    elif k == 'transform':
        a, b = kw['example']
        out.append(p(run('مِثَالٌ: ', 13, color='muted') + run(f'{a} ← {b}', 20), after=60))
        for i, (s, _t) in enumerate(it, 1):
            out.append(p(num(i) + run(s + ' ←', 21), keep_next=True, after=0))
            out.append(line_rule())
    elif k == 'odd':
        out.append(grid_rows([[NUM(i)] + tile_specs(opts, 23, 220) for i, (opts, _a) in enumerate(it, 1)]))
    elif k == 'conj':
        head, blanks = kw['head'], set(kw.get('blanks', ()))
        if kw.get('verb'):
            out.append(p(run(kw['verb'], 20, True, sc), keep_next=True, after=40))
        rows = [[Cell(p(run(h, 14, True), align='center', after=0), fill='F2F5FA', valign='center') for h in head]]
        for r, (lab, forms) in enumerate(it):
            rows.append([Cell(p(run(lab, 15, color='muted'), align='center', after=0), valign='center')] +
                        [Cell(p(rich(f, 21) if (r, c) not in blanks else run(NBSP, 21), align='center', after=0), valign='center')
                         for c, f in enumerate(forms)])
        widths = [2000] + even(len(head) - 1, CW - 2000)
        out.append(table(rows, widths, borders=LINE, header_rows=1, heights=[None] + [(620, 'atLeast')] * len(it), mar=(10, 80, 10, 80)))
    elif k == 'mark':
        for i, (x, _a) in enumerate(it, 1):
            out.append(p(num(i) + run(x, 22), after=160))
    elif k == 'classify':
        words = [w for w, _c in it]
        random.Random(kw.get('seed', 5)).shuffle(words)
        out.append(inline([SP(200)] + tile_specs(words, 19), frame=('single', 12, '8A94A6')))
        out.append(p(run(NBSP, 4), after=0, line=(80, 'exact')))
        heads = kw['heads']
        n_rows = max(sum(1 for _w, c in it if c == i) for i in range(len(heads)))
        rows = [[Cell(p(run(h, 15, True), align='center', after=0), fill='F2F5FA') for h in heads]]
        rows += [[Cell(p(run(NBSP, 20), after=0)) for _h in heads] for _ in range(n_rows)]
        out.append(table(rows, even(len(heads)), borders=LINE, heights=[None] + [(600, 'atLeast')] * n_rows))
    elif k == 'vowel':
        items = [p(num(i) + run(b, 34), after=40) for i, (b, _a) in enumerate(it, 1)]
        out.append(two_cols(items, 3))
    else:
        raise ValueError(k)
    xml = ''.join(out)
    return xml if k in FLOW or kw.get('flow') else keep_together(xml)


# ---------------------------------------------------------------- headings and boxes

def opener(num_label, title, sub, color, sub_en=False, title_size=34):
    c = ''
    if num_label:
        c += p(run(num_label, 16, color='white'), after=0)
    c += p(run(title, title_size, True, 'white'), after=0, style='Heading1')
    if sub:
        c += p(en(sub, 11, 'white') if sub_en else run(sub, 16, color='white'), after=0)
    return box_table(c, fill=color, mar=(120, 260, 120, 260))


def goals_box(goals, color):
    c = p(run('🎯 ', 16) + run('فِي هَذِهِ الْوَحْدَةِ:', 17, True), after=0) + ''.join(p(run('•  ' + g, 17), after=0) for g in goals)
    return box_table(c, border=('dashed', 12, color), mar=(80, 260, 80, 260))


def session_head(i, s):
    nm, _t, c, icon, en_ = SCI[s.sci]
    content = (run(f'{NBSP}الْحِصَّةُ {ar(i)}{NBSP}', 13, color='white', shd=c) + run(f'  {icon}  ', 17) + run(s.title, 19, True)
               + run(f'    {nm} · ', 10, color='muted') + en(en_, 8))
    return p(content, style='Heading2', keep_next=True, before=300, after=120, bdr={'bottom': ('single', 18, c, 2)})


def student_unit(u, letters):
    out = [page_break(), opener(getattr(u, 'label', 'الْوَحْدَةُ ' + ar(u.no)), u.title, u.sub, u.color), goals_box(u.goals, u.color)]
    for i, s in enumerate(u.sessions, 1):
        sc = SCI[s.sci][2]
        if i > 1:
            out.append(page_break())  # every session starts at the top of a page
        out.append(session_head(i, s))
        out += [render_ex(x, j, sc, letters) for j, x in enumerate(s.exs, 1)]
    if u.cando:
        out.append(p(run(NBSP, 6), after=120))
        out.append(render_ex(Ex('selfcheck', u.cando), 1, '--muraja'))
    return ''.join(out)


# ---------------------------------------------------------------- teacher

TS = 15  # teacher body size (larger, easier to read)


def lbl(name, text, sc, size=TS):
    return p(run(name + ' ', size, True, sc) + rich(text, size), after=40)


def key_para(label, text, small=None):
    c = run(label + ' ', 14, True, 'green') + run(text, 14)
    if small:
        c += br() + run(small, 12, color='muted')
    return p(c, shd='F2FBF5', bdr=sides(('single', 8, '9BD3AD', 3)), after=80, before=40)


def plan(i, s):
    nm, tname, sc, icon, _en = SCI[s.sci]
    pl = s.plan
    body = [lbl('الهدف:', s.goal, sc)]
    if pl.get('materials'):
        body.append(lbl('الوسائل:', pl['materials'], sc))
    if pl.get('steps'):
        rows = [[Cell(p(run(t, 13.5, True, sc), after=0)), Cell(p(run(lb + ': ', 13.5, True) + rich(tx, 13.5), after=0))]
                for t, lb, tx in pl['steps']]
        body.append(table(rows, [1000, CW - 1000 - 300], borders=LINE, mar=(20, 90, 20, 90)))
    if pl.get('activity'):
        body.append(lbl('النشاط المقترح:', pl['activity'], sc))
    from teaching import methods
    ms = methods(s)
    if ms:
        mc = p(run('💡 طرق التدريس في هذه الحصة', TS, True, sc), after=20) + ''.join(p(run('•  ' + m, 13.5), after=20) for m in ms)
        body.append(box_table(mc, fill='FFFBEA', border=('single', 8, 'E3B341'), mar=(60, 160, 60, 160)))
    if pl.get('diff'):
        body.append(lbl('مراعاة الفروق:', pl['diff'], sc))
    if pl.get('tips'):
        body.append(lbl('تنبيه للمعلم:', pl['tips'], sc))
    for j, x in enumerate(s.exs, 1):
        kt = key_text(x)
        if kt:
            body.append(key_para(f'مفتاح التمرين {ar(j)}:', kt))
    if s.exit:
        body.append(p(run('تقويم ختامي (بطاقة الخروج):', TS, True, sc), keep_next=True, after=0))
        for q_i, (q, a) in enumerate(s.exit, 1):
            body.append(p(num(q_i, 12) + run(q + '   ', 13.5) + run(f'← الإجابة: {a}', 12, True, 'green'), after=20))
    if s.homework:
        body.append(lbl('الواجب:', s.homework, sc))
    head = Cell(p(run(f'{icon} الحصة {ar(i)} — {tname}: {s.title}', 17, True, 'white') + run('   (ستون دقيقة)', 13, False, 'white'),
                  style='Heading3', keep_next=True, after=0, before=0),
                fill=sc, mar=(40, 200, 40, 200))
    rows = [[head], [Cell(''.join(body), mar=(80, 150, 80, 150))]]
    return (p(run(NBSP, 4), after=0, line=(120, 'exact'), keep_next=True)
            + table(rows, [CW], borders=('single', 12, sc), cant_split=False, mar=(0, 0, 0, 0)))


def plain(head, rows, widths=None, size=13.5, bold_col=None, header=True):
    """The plain bordered table of the teacher's guide."""
    n = len(head) if head else len(rows[0])
    widths = widths or even(n)
    out = []
    if head:
        out.append([Cell(p(run(h, size, True), after=0), fill='EEF2F8') for h in head])
    for r in rows:
        cells = []
        for ci, c in enumerate(r):
            if isinstance(c, Cell):
                cells.append(c)
                continue
            cells.append(Cell(p(run(c, size, ci == bold_col), after=0)))
        out.append(cells)
    return table(out, widths, borders=LINE, header_rows=1 if head else 0, mar=(20, 90, 20, 90))


def h3(t, size=16):
    return p(run(t, size, True), style='Heading3', keep_next=True, before=200, after=60)


def para(lead, text, size=TS):
    return p((run(lead + ' ', size, True) if lead else '') + run(text, size), after=80)


def olist(items, size=TS):
    return ''.join(p(num(i, 12) + run(x, size), after=30) for i, x in enumerate(items, 1))


def t_section(title, body):
    return page_break() + opener('دليل المعلم', title, None, '0E7490', title_size=28) + body


def exam(x, letters):
    sc = '--test'
    out = [page_break()]
    hdr = [[Cell(p(run(f'{x.title} — النموذج {x.model}', 20, True, 'test'), after=0, style='Heading2'), valign='center',
                 borders={'bottom': ('single', 16, 'test')}),
            Cell(p(run(f'العلامة: ........ / {ar(x.total)}', 13), after=0) + p(run(f'المدة: {ar(x.minutes)} دقيقة', 13), after=0),
                 borders={'bottom': ('single', 16, 'test')}, valign='center')]]
    out.append(table(hdr, [CW - 2700, 2700]))
    out.append(p(run('الاسم: ....................................     التاريخ: ..................', 13), after=80))
    if x.note:
        out.append(p(run(x.note, 13, color='muted')))

    def sec_head(left, marks):
        return p(left + run(f'    ({marks})', 15, True, 'test'), shd='ECFEFF', keep_next=True, before=160, after=60,
                 bdr=sides(('single', 4, 'ECFEFF', 2)))

    for n, s in enumerate(x.sections, 1):
        icon, a, e_ = ins_parts(s.ex)
        out.append(sec_head(run(f'{ar(n)}. {icon} ', 15, True) + run(a, 15, True) + en(e_, 8), marks_word(s.marks)))
        out.append(render_ex(s.ex, n, sc, letters, header=False))
    if x.oral:
        out.append(sec_head(run('🗣️ ', 15) + run(ORAL_SHEET, 15, True) + en('Oral part, with the teacher', 8),
                            marks_word(sum(o['marks'] for o in x.oral))))
        for o in x.oral:
            out.append(p(run(o.get('sheet', o['title']), 17, True) + run(f'  ({marks_word(o["marks"])})', 15, True, 'test'), keep_next=True,
                         before=80, after=40))
            if o.get('card'):
                out.append(text_box(None, [o['card']], sc, 22))
            for qi, q in enumerate(o.get('questions') or [], 1):
                out.append(p(num(qi) + run(q, 19), after=20))
    # the key
    out.append(page_break())
    out.append(p(run(f'🔑 نسخة التصحيح — {x.title} — النموذج {x.model} (المجموع {ar(x.total)})', 18, True, 'green'), after=120,
                 bdr={'bottom': ('single', 12, 'green', 2)}))
    for n, s in enumerate(x.sections, 1):
        kt = key_text(s.ex) or 'تقدَّر الإجابة بحسب المعيار.'
        out.append(key_para(f'{ar(n)}. {s.title} ({marks_word(s.marks)}):', kt, f'توزيع العلامات: {s.marking}'))
    for o in x.oral:
        out.append(key_para(f'{o["title"]} ({marks_word(o["marks"])}):', o['marking']))
    if getattr(x, 'grading', None):
        out.append(p(run(x.grading, 13, color='muted')))
    return ''.join(out)


def teacher_unit(u, letters, with_exams=True):
    out = [page_break(), opener('دليل المعلم — ' + getattr(u, 't_label', 'الوحدة ' + ar(u.no)), u.title, u.sub, u.color)]
    if u.t_goals:
        out.append(h3('أهداف الوحدة'))
        out.append(plain(None, [(Cell(p(run(k, 13.5, True), after=0), fill='EEF2F8'), v) for k, v in u.t_goals.items()], frac([1, 4.2])))
    if u.vocab:
        out.append(para('المفردات:', '، '.join(u.vocab)))
    if u.materials:
        out.append(para('الوسائل العامة:', '، '.join(u.materials)))
    for n in u.t_notes:
        out.append(p(run('📌 ' + n, 13, color='muted'), after=60))
    out += [(page_break() if i > 1 else '') + plan(i, s) for i, s in enumerate(u.sessions, 1)]
    if with_exams:
        out += [exam(x, letters) for x in u.exams]
    return ''.join(out)
