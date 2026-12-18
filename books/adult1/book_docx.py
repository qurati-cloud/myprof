"""Book 1 as editable Word files: the same content and order as book.py, built with docx_engine."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import docx_writer as W  # noqa: E402
from docx_writer import p, run, en, Cell, table, box_table, CW, page_break, NBSP  # noqa: E402
from docx_engine import render_ex, student_unit, teacher_unit, exam, t_section, para, opener  # noqa: E402
from engine import Ex, ar  # noqa: E402
import frontkit_docx as KD  # noqa: E402
from adult1.data import GROUPS, LETTERS  # noqa: E402
from adult1.sentences_data import S  # noqa: E402
from adult1.book import units, MONTHS, FILE_TITLES, FOOTER  # noqa: E402
from adult1.exams import monthly, finals  # noqa: E402
from adult1 import front as F  # noqa: E402

COLOR = '1F6FEB'
TITLES = {'student': 'سلم العربية ١ — كتاب الطالب', 'teacher': 'سلم العربية ١ — دليل المعلم'}


def cover(edition):
    return KD.cover(edition, 'الْكِتَابُ الْأَوَّلُ', 'أَقْرَأُ وَأَكْتُبُ', 'لِلْكِبَارِ · مِنَ الصِّفْرِ · ١٦ أُسْبُوعًا · ١٩٢ حِصَّةً')


def teacher_front(us):
    return KD.teacher_front(us, F)


def month_intro(title, when):
    return KD.month_intro(title, when, F)


def gradebook(us):
    return KD.gradebook(us, F)


def student_front(us):
    return KD.student_front(us, F)


def student_back(us):
    out = [page_break(), opener(None, 'جَدْوَلُ الْحُرُوفِ', 'The letters and their shapes', COLOR, sub_en=True)]
    letters = ['ا'] + [l for g in GROUPS for l in g if l != 'أ']
    out.append(render_ex(Ex('forms', letters, title='أَشْكَالُ الْحُرُوفِ.', en='Letter shapes.', name_size=15), 1, '--qiraa', LETTERS))
    out.append(page_break())
    out.append(opener(None, 'مُعْجَمُ الْكِتَابِ', 'Glossary · units 9–15', COLOR, sub_en=True))
    dot = {'bottom': ('dotted', 8, 'line')}
    for n in range(9, 16):
        sp = S[n]
        out.append(p(run(f'الْوَحْدَةُ {ar(n)}: {sp["title"]}', 18, True, sp.get('color') or COLOR),
                     style='Heading3', keep_next=True, before=200, after=40))
        vs = sp['vocab']
        rows = []
        for i in range(0, len(vs), 2):
            r = []
            for w, emo, g in vs[i:i + 2]:
                r += [Cell(p(run(f'{emo} {w}', 18), after=0), borders=dot), Cell(p(en(g, 9), after=0), borders=dot, valign='center')]
            while len(r) < 4:
                r.append(Cell(p(run(NBSP, 8), after=0)))
            rows.append(r)
        out.append(table(rows, [2900, 2000, 2900, CW - 7800], mar=(0, 90, 0, 90)))
    out.append(page_break())
    c1, c2, c3, c4 = F.CERTIFICATE
    c = (p(run('شَهَادَةُ إِتْمَامٍ', 34, True, 'B35900'), align='center', after=400)
         + p(run(c1, 22), align='center', after=0)
         + p(run(NBSP * 60, 22), align='center', after=200, bdr={'bottom': ('dashed', 8, '9AA5B8', 1)})
         + p(run(c2, 24), align='center', after=300) + p(run(c3, 20), align='center', after=300) + p(run(c4, 20), align='center', after=400)
         + p(run('🎓  📖  ✍️  🗣️', 30), align='center', after=0))
    out.append(box_table(c, fill='FFFDF7', border=('double', 24, 'B35900'), height=(13800, 'exact'), valign='center', mar=(200, 400, 200, 400)))
    return ''.join(out)


# ---------------------------------------------------------------- assembly

def student_docx(path):
    us = units()
    body = cover('student') + student_front(us) + ''.join(student_unit(u, LETTERS) for u in us) + student_back(us)
    W.save(path, body, TITLES['student'], FOOTER['student'])


def teacher_docx(path):
    us = units()
    months = monthly()
    parts = [cover('teacher'), teacher_front(us)]
    for u in us:
        parts.append(teacher_unit(u, LETTERS, with_exams=u.no != 8))
        if u.no == 8:
            parts.append(month_intro('اختبار منتصف المستوى = اختبارات الشهر الثاني (الوحدات ١–٧)', 'في الأسبوع الثامن: الحصتان ٧ و٨ للكتابي، و٩ و١٠ للشفهي.'))
            parts += [exam(x, LETTERS) for x in u.exams]
        if u.no in MONTHS:
            m, title, when = MONTHS[u.no]
            parts.append(month_intro(title, when))
            parts += [exam(x, LETTERS) for x in months[m]]
    parts.append(t_section('نماذج الاختبار النهائي للكتاب الأول', ''.join(para('', x) for x in F.FINAL_INTRO)))
    parts += [exam(x, LETTERS) for x in finals()]
    parts.append(gradebook(us))
    W.save(path, ''.join(parts), TITLES['teacher'], FOOTER['teacher'])


def build(out_dir):
    out_dir = Path(out_dir)
    res = []
    for ed, fn in (('student', student_docx), ('teacher', teacher_docx)):
        f = out_dir / f'{FILE_TITLES[ed]}.docx'
        fn(f)
        res.append(f)
    return res
