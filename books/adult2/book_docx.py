"""Book 2 as editable Word files: the same content and order as book.py, built with docx_engine."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import docx_writer as W  # noqa: E402
from docx_writer import p, run, box_table, page_break, NBSP  # noqa: E402
from docx_engine import render_ex, student_unit, teacher_unit, exam, t_section, para, opener  # noqa: E402
import frontkit_docx as KD  # noqa: E402
import glossary as G  # noqa: E402
from adult2.book import units, MONTHS, MIDTERM, FILE_TITLES, FOOTER, NAME, META  # noqa: E402
from adult2.exams import monthly, finals  # noqa: E402
from adult2 import front as F  # noqa: E402

COLOR = '0E7490'
TITLES = {'student': 'سلم العربية ٢ — كتاب الطالب', 'teacher': 'سلم العربية ٢ — دليل المعلم'}


def cover(edition):
    return KD.cover(edition, NAME[0], NAME[1], META, color=COLOR)


def student_back(us):
    out = [page_break(), opener(None, 'جَدْوَلُ التَّصْرِيفِ', 'Verb tables', COLOR, sub_en=True)]
    for i, x in enumerate(F.conj_tables(), 1):
        out.append(render_ex(x, i, '--sarf'))
    out.append(G.docx_alpha(F.glossary(), COLOR))
    out.append(page_break())
    c1, c2, c3, c4 = F.CERTIFICATE
    c = (p(run('شَهَادَةُ إِتْمَامٍ', 34, True, 'B35900'), align='center', after=400)
         + p(run(c1, 22), align='center', after=0)
         + p(run(NBSP * 60, 22), align='center', after=200, bdr={'bottom': ('dashed', 8, '9AA5B8', 1)})
         + p(run(c2, 24), align='center', after=300) + p(run(c3, 20), align='center', after=300) + p(run(c4, 20), align='center', after=400)
         + p(run('📚  📖  🗣️  💬', 30), align='center', after=0))
    out.append(box_table(c, fill='FFFDF7', border=('double', 24, 'B35900'), height=(13800, 'exact'), valign='center', mar=(200, 400, 200, 400)))
    return ''.join(out)


# ---------------------------------------------------------------- assembly

def student_docx(path):
    us = units()
    body = cover('student') + KD.student_front(us, F, color=COLOR) + ''.join(student_unit(u, None) for u in us) + student_back(us)
    W.save(path, body, TITLES['student'], FOOTER['student'])


def teacher_docx(path):
    us = units()
    months = monthly()
    parts = [cover('teacher'), KD.teacher_front(us, F)]
    for u in us:
        parts.append(teacher_unit(u, None, with_exams=u.no != 8))
        if u.no == 8:
            parts.append(KD.month_intro(*MIDTERM, F))
            parts += [exam(x, None) for x in u.exams]
        if u.no in MONTHS:
            m, title, when = MONTHS[u.no]
            parts.append(KD.month_intro(title, when, F))
            parts += [exam(x, None) for x in months[m]]
    parts.append(t_section('نماذج الاختبار النهائي للكتاب الثاني', ''.join(para('', x) for x in F.FINAL_INTRO)))
    parts += [exam(x, None) for x in finals()]
    parts.append(KD.gradebook(us, F))
    words = F.glossary()
    parts += [G.docx_alpha(words, COLOR), G.docx_themes(words)]
    W.save(path, ''.join(parts), TITLES['teacher'], FOOTER['teacher'])


def build(out_dir):
    out_dir = Path(out_dir)
    res = []
    for ed, fn in (('student', student_docx), ('teacher', teacher_docx)):
        f = out_dir / f'{FILE_TITLES[ed]}.docx'
        fn(f)
        res.append(f)
    return res
