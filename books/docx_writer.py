"""A small WordprocessingML (.docx) writer for right-to-left Arabic books on A4.

Arabic runs use Traditional Arabic (installed with Windows and Office), Latin runs Arial, emoji Segoe UI Emoji.
Every paragraph is right-to-left; every table is laid out right-to-left (bidiVisual).
"""
import zipfile
from xml.sax.saxutils import escape

AR, EN, EMO = 'Traditional Arabic', 'Arial', 'Segoe UI Emoji'
PAGE_W, PAGE_H = 11906, 16838
M_TOP, M_BOTTOM, M_SIDE = 794, 907, 794
CW = PAGE_W - 2 * M_SIDE  # content width in twentieths of a point (dxa)

COL = {'ink': '1D2433', 'muted': '5D6779', 'line': 'C9D1DD', 'qiraa': '1F6FEB', 'kitaba': '8250DF', 'imla': 'BF3989',
       'muhadatha': '1A7F37', 'tabir': 'B35900', 'nahw': 'CF222E', 'sarf': '7D4E00', 'muraja': '4B5563', 'test': '0E7490',
       'white': 'FFFFFF', 'green': '1A7F37'}

NS = ('xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"')


def hx(c):
    c = c.lstrip('#')
    if c in COL:
        return COL[c]
    if c.startswith('--'):
        return COL[c[2:]]
    if len(c) == 3:
        c = ''.join(x * 2 for x in c)
    return c.upper()


# ------------------------------------------------------------------ runs

def _cls(ch):
    cp = ord(ch)
    if cp in (0x200D, 0xFE0F, 0x20E3):
        return 'join'
    if cp >= 0x1F000 or 0x2300 <= cp <= 0x23FF or 0x2600 <= cp <= 0x27BF or 0x2B00 <= cp <= 0x2BFF:
        return 'emo'
    if 'A' <= ch <= 'Z' or 'a' <= ch <= 'z':
        return 'lat'
    if '\u0600' <= ch <= '\u06ff' or '\ufb50' <= ch <= '\ufeff':
        return 'ar'
    return 'neu'


def segments(text):
    """Split text into (class, chunk) where class is ar, lat or emo; neutral characters join their neighbour."""
    out = []
    pending = ''
    cur = None
    buf = ''
    for i, ch in enumerate(text):
        c = _cls(ch)
        if c == 'neu' and i + 1 < len(text) and text[i + 1] == '\ufe0f':
            c = 'emo'  # keycap digits
        if c == 'join':
            c = cur or 'emo'
        if c == 'neu':
            if cur is None:
                pending += ch
            else:
                buf += ch
            continue
        if cur is None:
            cur, buf = c, pending + ch
            pending = ''
        elif c == cur:
            buf += ch
        else:
            # trailing spaces after Latin or emoji belong to the Arabic flow
            out.append((cur, buf))
            cur, buf = c, ch
    if cur is None:
        if pending:
            out.append(('ar', pending))
    else:
        out.append((cur, buf + pending))
    # punctuation after an English word belongs to the Arabic that follows; at the end it keeps to the English (LRM)
    for i, (c, s) in enumerate(out):
        if c != 'lat':
            continue
        core = s.rstrip(' .,:;!?)(-–')
        tail = s[len(core):]
        if not tail:
            continue
        if i + 1 < len(out) and out[i + 1][0] == 'ar':
            out[i] = (c, core)
            out[i + 1] = ('ar', tail + out[i + 1][1])
        elif i + 1 == len(out) and tail.strip():
            out[i] = (c, s + '\u200e')
    return out


def _bdr(tag, spec):
    val, sz, color = spec[:3]
    space = spec[3] if len(spec) > 3 else 0
    return f'<w:{tag} w:val="{val}" w:sz="{sz}" w:space="{space}" w:color="{hx(color)}"/>'


def rpr(size, bold=False, color=None, font=AR, rtl=True, outline=False, bdr=None, shd=None, spacing=None):
    hs = round(size * 2)
    x = [f'<w:rFonts w:ascii="{font}" w:hAnsi="{font}" w:cs="{font}" w:eastAsia="{font}"/>']
    if bold:
        x.append('<w:b/><w:bCs/>')
    if outline:
        x.append('<w:outline/>')
    if color:
        x.append(f'<w:color w:val="{hx(color)}"/>')
    if spacing:
        x.append(f'<w:spacing w:val="{spacing}"/>')
    x.append(f'<w:sz w:val="{hs}"/><w:szCs w:val="{hs}"/>')
    if bdr:
        x.append(_bdr('bdr', bdr))
    if shd:
        x.append(f'<w:shd w:val="clear" w:color="auto" w:fill="{hx(shd)}"/>')
    if rtl:
        x.append('<w:rtl/>')
    return '<w:rPr>' + ''.join(x) + '</w:rPr>'


def run(text, size=17, bold=False, color=None, outline=False, bdr=None, shd=None, spacing=None):
    """Arabic text (with any emoji or Latin inside it) as one or more runs."""
    if text is None or text == '':
        return ''
    out = []
    for cls, seg in segments(str(text)):
        if cls == 'emo':
            font, rtl, sz = EMO, True, size * 0.8
        elif cls == 'lat':
            font, rtl, sz = EN, False, max(size * 0.6, 8)
        else:
            font, rtl, sz = AR, True, size
        out.append(f'<w:r>{rpr(sz, bold, color, font, rtl, outline, bdr, shd, spacing)}<w:t xml:space="preserve">{escape(seg)}</w:t></w:r>')
    return ''.join(out)


def en(text, size=8, color='muted'):
    """A small gloss in English and French, kept left-to-right (the trailing LRM keeps its full stop in place).
    Every English line has its French (books/fr.py); a missing one stops the build."""
    if not text:
        return ''
    from fr import fr
    both = f'{text} · {fr(text)}' if fr(text) != text else text
    return f'<w:r>{rpr(size, False, color, EN, False)}<w:t xml:space="preserve"> {escape(both)}\u200e</w:t></w:r>'


def br():
    return '<w:r><w:br/></w:r>'


NBSP = '\u00a0'

_FONT = {}


def text_width(text, size):
    """Printed width of text in dxa, measured with the book font when it is installed (shaped), else estimated."""
    if 'f' not in _FONT:
        try:
            from pathlib import Path
            from PIL import ImageFont
            _FONT['f'] = ImageFont.truetype(str(Path(__file__).resolve().parent / 'fonts' / 'TraditionalArabic.ttf'), 100)
        except Exception:  # font or Pillow missing: estimate
            _FONT['f'] = None
    f = _FONT['f']
    w = 0.0
    for cls, seg in segments(text):
        if cls == 'emo':
            w += 1.15 * len([c for c in seg if _cls(c) == 'emo']) * 0.8 + 0.3 * seg.count(' ')
        elif cls == 'lat':
            w += 0.55 * len(seg) * 0.6
        elif f is not None:
            w += f.getlength(seg) / 100
        else:
            w += 0.45 * len([c for c in seg if c not in '\u064b\u064c\u064d\u064e\u064f\u0650\u0651\u0652\u0670'])
    return int(w * size * 20 * 1.08)


# ------------------------------------------------------------------ paragraphs

def p(content='', align=None, before=0, after=60, line=None, keep_next=False, keep_lines=False, page_break=False,
      shd=None, bdr=None, style=None, num=False, ind=None, bidi=True):
    x = []
    if style:
        x.append(f'<w:pStyle w:val="{style}"/>')
    if keep_next:
        x.append('<w:keepNext/>')
    if keep_lines:
        x.append('<w:keepLines/>')
    if page_break:
        x.append('<w:pageBreakBefore/>')
    if num:
        x.append('<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>')
    if bdr:
        x.append('<w:pBdr>' + ''.join(_bdr(s, bdr[s]) for s in ('top', 'left', 'bottom', 'right', 'between') if s in bdr) + '</w:pBdr>')
    if shd:
        x.append(f'<w:shd w:val="clear" w:color="auto" w:fill="{hx(shd)}"/>')
    if bidi:
        x.append('<w:bidi/>')
    sp = f'<w:spacing w:before="{before}" w:after="{after}"'
    if line:
        sp += f' w:line="{line[0]}" w:lineRule="{line[1]}"'
    x.append(sp + '/>')
    if ind:
        x.append('<w:ind ' + ' '.join(f'w:{k}="{v}"' for k, v in ind.items()) + '/>')
    if align:
        x.append(f'<w:jc w:val="{align}"/>')
    return f'<w:p><w:pPr>{"".join(x)}</w:pPr>{content}</w:p>'


def page_break():
    return p(run(NBSP, 2), page_break=True, after=0, line=(20, 'exact'))


def line_rule(tall=False):
    """An empty writing line (dashed bottom border)."""
    rule = ('dashed', 8, '9AA5B8', 1)
    return p(run(NBSP, 26 if tall else 21), after=40, bdr={'bottom': rule, 'between': rule})


# ------------------------------------------------------------------ tables

class Cell:
    def __init__(self, content, fill=None, borders=None, valign=None, span=1, mar=None):
        self.content = content or p()
        self.fill, self.borders, self.valign, self.span, self.mar = fill, borders, valign, span, mar


def table(rows, widths, borders=None, cant_split=True, heights=None, header_rows=0, mar=(40, 90, 40, 90), jc='center', frame=None,
          keep_next=False):
    """rows: list of lists of Cell (or raw paragraph xml). widths: dxa list in reading order (right to left)."""
    total = sum(widths)
    tb = ''
    if borders:
        tb = '<w:tblBorders>' + ''.join(_bdr(s, borders) for s in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV')) + '</w:tblBorders>'
    elif frame:
        tb = ('<w:tblBorders>' + ''.join(_bdr(s, frame) for s in ('top', 'left', 'bottom', 'right'))
              + '<w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>')
    else:
        tb = '<w:tblBorders>' + ''.join(f'<w:{s} w:val="nil"/>' for s in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV')) + '</w:tblBorders>'
    t, l, b, r = mar
    out = [f'<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="{total}" w:type="dxa"/><w:jc w:val="{jc}"/>{tb}'
           f'<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="{t}" w:type="dxa"/><w:left w:w="{l}" w:type="dxa"/>'
           f'<w:bottom w:w="{b}" w:type="dxa"/><w:right w:w="{r}" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>']
    out += [f'<w:gridCol w:w="{w}"/>' for w in widths]
    out.append('</w:tblGrid>')
    for ri, row in enumerate(rows):
        trpr = []
        if cant_split:
            trpr.append('<w:cantSplit/>')
        if heights and heights[min(ri, len(heights) - 1)]:
            h, rule = heights[min(ri, len(heights) - 1)]
            trpr.append(f'<w:trHeight w:val="{h}" w:hRule="{rule}"/>')
        if ri < header_rows:
            trpr.append('<w:tblHeader/>')
        out.append('<w:tr>' + (f'<w:trPr>{"".join(trpr)}</w:trPr>' if trpr else ''))
        ci = 0
        for c in row:
            if not isinstance(c, Cell):
                c = Cell(c)
            w = sum(widths[ci:ci + c.span])
            tc = [f'<w:tcW w:w="{w}" w:type="dxa"/>']
            if c.span > 1:
                tc.append(f'<w:gridSpan w:val="{c.span}"/>')
            if c.borders:
                tc.append('<w:tcBorders>' + ''.join(_bdr(s, c.borders[s]) if c.borders[s] else f'<w:{s} w:val="nil"/>'
                                                    for s in ('top', 'left', 'bottom', 'right') if s in c.borders) + '</w:tcBorders>')
            if c.fill:
                tc.append(f'<w:shd w:val="clear" w:color="auto" w:fill="{hx(c.fill)}"/>')
            if c.mar:
                mt, ml, mb, mr = c.mar
                tc.append(f'<w:tcMar><w:top w:w="{mt}" w:type="dxa"/><w:left w:w="{ml}" w:type="dxa"/>'
                          f'<w:bottom w:w="{mb}" w:type="dxa"/><w:right w:w="{mr}" w:type="dxa"/></w:tcMar>')
            if c.valign:
                tc.append(f'<w:vAlign w:val="{c.valign}"/>')
            out.append(f'<w:tc><w:tcPr>{"".join(tc)}</w:tcPr>{c.content}</w:tc>')
            ci += c.span
        out.append('</w:tr>')
    out.append('</w:tbl>')
    # Word needs a paragraph between two consecutive tables; a tiny one keeps the layout tight
    return ''.join(out) + p(run(NBSP, 4), after=0, line=(80, 'exact'), keep_next=keep_next)


def box_table(content, fill=None, border=None, width=CW, mar=(80, 140, 80, 140), height=None, valign=None):
    """A single framed cell: banners, rule boxes, text panels."""
    c = Cell(content, fill=fill, valign=valign,
             borders={s: border for s in ('top', 'left', 'bottom', 'right')} if border else None)
    return table([[c]], [width], mar=mar, heights=[height] if height else None, cant_split=True)


def even(n, total=CW):
    w = total // n
    return [w] * (n - 1) + [total - w * (n - 1)]


def frac(fr, total=CW):
    s = sum(fr)
    ws = [int(total * f / s) for f in fr]
    ws[-1] += total - sum(ws)
    return ws


# ------------------------------------------------------------------ package

STYLES = f'''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles {NS}>
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="{AR}" w:hAnsi="{AR}" w:cs="{AR}" w:eastAsia="{AR}"/><w:sz w:val="32"/><w:szCs w:val="32"/>
<w:lang w:val="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:bidi/><w:spacing w:after="60"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:pPr><w:bidi/></w:pPr><w:rPr><w:rtl/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>
<w:pPr><w:keepNext/><w:spacing w:before="0" w:after="0"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:rFonts w:ascii="{AR}" w:hAnsi="{AR}" w:cs="{AR}"/><w:b/><w:bCs/><w:sz w:val="68"/><w:szCs w:val="68"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>
<w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:rFonts w:ascii="{AR}" w:hAnsi="{AR}" w:cs="{AR}"/><w:b/><w:bCs/><w:sz w:val="38"/><w:szCs w:val="38"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>
<w:pPr><w:keepNext/><w:spacing w:before="160" w:after="60"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:rFonts w:ascii="{AR}" w:hAnsi="{AR}" w:cs="{AR}"/><w:b/><w:bCs/><w:sz w:val="30"/><w:szCs w:val="30"/></w:rPr></w:style>
<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:unhideWhenUsed/>
<w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>
</w:styles>'''

NUMBERING = f'''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:numbering {NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/>
<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/>
<w:pPr><w:ind w:left="567" w:hanging="283"/></w:pPr><w:rPr><w:rFonts w:ascii="{EN}" w:hAnsi="{EN}" w:cs="{EN}"/></w:rPr></w:lvl></w:abstractNum>
<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>'''

SETTINGS = f'''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:settings {NS}><w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/>
<w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>'''

CT = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>
<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>
<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>'''

RELS = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>'''

DOC_RELS = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>
<Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>
</Relationships>'''


def footer_xml(text):
    """The author's footer line (Arabic) with the page number after it."""
    rp = rpr(9, color='5D6779', font=EN, rtl=False)
    return (f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr {NS}><w:p><w:pPr><w:bidi/><w:jc w:val="center"/></w:pPr>'
            + run(text, 11, color='5D6779') + f'<w:r>{rp}<w:t xml:space="preserve">  ·  </w:t></w:r>'
            f'<w:r>{rp}<w:fldChar w:fldCharType="begin"/></w:r><w:r>{rp}<w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>'
            f'<w:r>{rp}<w:fldChar w:fldCharType="separate"/></w:r><w:r>{rp}<w:t>1</w:t></w:r><w:r>{rp}<w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>')


def save(path, body, title, footer):
    sect = (f'<w:sectPr><w:footerReference w:type="default" r:id="rId4"/><w:pgSz w:w="{PAGE_W}" w:h="{PAGE_H}"/>'
            f'<w:pgMar w:top="{M_TOP}" w:right="{M_SIDE}" w:bottom="{M_BOTTOM}" w:left="{M_SIDE}" w:header="400" w:footer="400" w:gutter="0"/>'
            '<w:cols w:space="708"/><w:bidi/></w:sectPr>')
    doc = f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document {NS}><w:body>{body}{sect}</w:body></w:document>'
    core = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" '
            'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">'
            f'<dc:title>{escape(title)}</dc:title><dc:creator>Wamdah</dc:creator><dc:language>ar</dc:language></cp:coreProperties>')
    app = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">'
           '<Application>Wamdah books</Application></Properties>')
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('[Content_Types].xml', CT)
        z.writestr('_rels/.rels', RELS)
        z.writestr('word/_rels/document.xml.rels', DOC_RELS)
        z.writestr('word/document.xml', doc)
        z.writestr('word/styles.xml', STYLES)
        z.writestr('word/settings.xml', SETTINGS)
        z.writestr('word/numbering.xml', NUMBERING)
        z.writestr('word/footer1.xml', footer_xml(footer))
        z.writestr('docProps/core.xml', core)
        z.writestr('docProps/app.xml', app)
