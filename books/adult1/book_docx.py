"""Book 1 as editable Word files: the same content and order as book.py, built with docx_engine."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import docx_writer as W  # noqa: E402
from docx_writer import p, run, en, br, Cell, table, box_table, CW, even, frac, page_break, NBSP  # noqa: E402
from docx_engine import (render_ex, student_unit, teacher_unit, exam, t_section, plain, h3, para, olist, opener, cards,  # noqa: E402
                         sides, LINE)
from engine import SCI, INS, Ex, ar  # noqa: E402
from activities import ACTIVITIES  # noqa: E402
from adult1.data import GROUPS, LETTERS  # noqa: E402
from adult1.sentences_data import S  # noqa: E402
from adult1.book import units, MONTHS, FILE_TITLES, FOOTER  # noqa: E402
from adult1.exams import monthly, finals  # noqa: E402
from adult1 import front as F  # noqa: E402

COLOR = '1F6FEB'
TITLES = {'student': 'سلم العربية ١ — كتاب الطالب', 'teacher': 'سلم العربية ١ — دليل المعلم'}


def cover(edition):
    ed = 'كِتَابُ الطَّالِبِ' if edition == 'student' else 'دَلِيلُ الْمُعَلِّمِ'
    c = (p(run('سُلَّمُ الْعَرَبِيَّةِ', 30, color=COLOR), align='center', after=200)
         + p(run('الْكِتَابُ الْأَوَّلُ', 54, True), align='center', after=0)
         + p(run('أَقْرَأُ وَأَكْتُبُ', 54, True), align='center', after=300)
         + p(run(f'{NBSP * 4}{ed}{NBSP * 4}', 24, color='white', shd=COLOR), align='center', after=300)
         + p(run('📖  ✍️  🗣️  💬', 30), align='center', after=300)
         + p(run('لِلْكِبَارِ · مِنَ الصِّفْرِ · ١٦ أُسْبُوعًا · ١٩٢ حِصَّةً', 15, color='muted'), align='center', after=0)
         + p(en('MyProf', 11), align='center', after=0))
    return box_table(c, fill='F3F7FF', border=('single', 72, COLOR), height=(14600, 'exact'), valign='center', mar=(200, 400, 200, 400))


# ---------------------------------------------------------------- teacher front matter (front.py data)

def teacher_front(us):
    out = []
    body = ''.join(para(a, b) for a, b in F.INTRO) + h3('مبادئ تعليم الكبار في هذا الكتاب') + olist(F.ADULT_PRINCIPLES)
    out.append(t_section('المقدمة وطريقة استعمال الدليل', body))
    body = (h3('الأهداف العامة للكتاب') + olist(F.BOOK_GOALS) + h3('الأهداف بحسب العلوم')
            + plain(['العلم', 'الأهداف'], F.STRAND_GOALS, frac([1, 4]), bold_col=0)
            + h3('مخرجات التعلم في نهاية الكتاب (يستطيع المتعلم أن...)') + olist(F.OUTCOMES))
    out.append(t_section('أهداف الكتاب كلها', body))
    body = (para('', 'كل أسبوع وحدة واحدة باثنتي عشرة حصة. الجدول يلخص المحتوى الأساسي لكل أسبوع.')
            + plain(['الأسبوع', 'العنوان', 'الموضوع', 'القراءة والتراكيب', 'المحادثة', 'الإملاء'], F.summary_rows(us),
                    frac([0.7, 1.4, 1.6, 3, 2.2, 2.2]), size=12.5, bold_col=1))
    out.append(t_section('ملخص ما سيدرسه المتعلم', body))
    body = (plain(['الأسبوع', 'الشهر', 'الوحدة', 'التقويم'], F.timetable_rows(us), frac([0.8, 0.7, 2.2, 4]))
            + h3('نموذج الأسبوع: ١٢ حصة (قراءة ٤، كتابة ٣، إملاء ١، محادثة ٢، تعبير ١، مراجعة ١)')
            + plain(['الحصة', 'العلم', 'وحدات الحروف (١–٧)', 'وحدات الجمل (٩–١٥)'], F.WEEK_MODEL, frac([0.6, 0.9, 2.5, 2.5])))
    out.append(t_section('الخطة الزمنية وتوزيع الحصص', body))
    body = (para('', 'كل خطة في هذا الدليل مبنية على دورة الحصة النشطة الآتية. المدد تقريبية، ومجموعها ٤٥ دقيقة.')
            + plain(['المرحلة', 'ما يفعله المعلم'], F.CYCLE, frac([1.3, 4]), bold_col=0)
            + h3('رموز كتاب الطالب') + plain(['الرمز', 'العلم', 'English'], [(SCI[k][3], SCI[k][1], SCI[k][4]) for k in SCI], frac([0.6, 2, 2]))
            + h3('تعليمات التمارين في كتاب الطالب')
            + plain(['الرمز', 'التعليمة', 'English'], [(v[0], v[1], v[2]) for k, v in INS.items() if k != 'banner'], frac([0.5, 3, 2.2])))
    out.append(t_section('دورة الحصة النشطة', body))
    rows = [(ar(i), n, g, m, h, v) for i, (n, g, m, h, v) in enumerate(ACTIVITIES, 1)]
    body = (para('', 'تشير الخطط إلى هذه الأنشطة بأرقامها. يتعلم المعلم النشاط مرة واحدة ثم يستعمله في الكتاب كله.')
            + plain(['رقم', 'النشاط', 'هدفه', 'الوسائل', 'طريقته', 'تنويع'], rows, frac([0.45, 1.2, 1.4, 1.3, 3.4, 2]), size=12.5, bold_col=1))
    out.append(t_section('دليل الأنشطة والألعاب', body))
    body = h3('أنواع التقويم') + plain(['النوع', 'متى', 'العلامة', 'الأداة'], F.ASSESS_TYPES, frac([1.2, 1.6, 1.6, 2.8]))
    body += h3('الدرجة النهائية للكتاب (من ١٠٠)') + ''.join(p(run('•  ' + x, 14.5), after=20) for x in F.GRADE_WEIGHTS)
    body += ''.join(para(a, b) for a, b in F.PASS_RULES)
    body += h3('معايير التصحيح')
    for t, rows in F.RUBRICS:
        body += p(run(t, 15, True, 'test'), keep_next=True, before=120, after=40) + plain(['المعيار', 'العلامة', 'الوصف'], rows, frac([1.6, 0.7, 4]))
    body += p(run(F.RUBRIC_NOTE, 12, color='muted'))
    out.append(t_section('التقويم وتوزيع العلامات', body))
    return ''.join(out)


def month_intro(title, when):
    return t_section(title, ''.join(para(a, b) for a, b in F.month_intro_items(when)))


def gradebook(us):
    nums = [u.no for u in us if not u.review]
    head = ['#', 'الاسم'] + [f'و{ar(n)}' for n in nums]
    rows = [(ar(i), '') + tuple('' for _ in nums) for i in range(1, 16)]
    w1 = [400, 2600] + even(len(nums), CW - 3000)
    t1 = plain(head, rows, w1, size=12).replace('<w:trPr><w:cantSplit/></w:trPr>', '<w:trPr><w:cantSplit/><w:trHeight w:val="560" w:hRule="atLeast"/></w:trPr>')
    head2 = F.GRADEBOOK2_HEAD
    rows2 = [(ar(i),) + tuple('' for _ in head2[1:]) for i in range(1, 16)]
    w2 = [400, 2200] + even(len(head2) - 2, CW - 2600)
    t2 = plain(head2, rows2, w2, size=11).replace('<w:trPr><w:cantSplit/></w:trPr>', '<w:trPr><w:cantSplit/><w:trHeight w:val="560" w:hRule="atLeast"/></w:trPr>')
    return (page_break() + p(run('سجل العلامات (١): اختبارات الوحدات (من ٢٠)', 20, True), style='Heading2', after=120) + t1
            + page_break() + p(run('سجل العلامات (٢): الشهور والنهائي والدرجة النهائية', 20, True), style='Heading2', after=120) + t2
            + p(run(F.GRADE_FORMULA, 12, color='muted')))


# ---------------------------------------------------------------- student front and back

def student_front(us):
    out = [page_break(), opener(None, 'إِلَى الْمُتَعَلِّمِ', 'To the learner', COLOR, sub_en=True), p(run(NBSP, 6), after=60)]
    c = ''.join(p(run(a, 22) + br() + en(b, 10), after=80) for a, b in F.STUDENT_INTRO)
    out.append(W.table([[Cell(p(run(NBSP, 3), after=0), fill=COLOR), Cell(c, fill='F7F9FC', mar=(80, 200, 80, 200))]], [85, CW - 85],
                       mar=(0, 0, 0, 0)))
    out.append(p(run('كَيْفَ أَسْتَعْمِلُ كِتَابِي؟', 22, True) + en('How to use this book', 9), style='Heading2', before=200, after=100))
    cells = [Cell(p(run(SCI[k][3], 18), align='center', after=0) + p(run(SCI[k][0], 20, color=SCI[k][2]), align='center', after=0)
                  + p(en(SCI[k][4], 8), align='center', after=0), borders=sides(('single', 12, SCI[k][2]))) for k in SCI]
    out.append(cards(cells, 3))
    rows = [[Cell(p(run(INS[k][0], 17), after=0)), Cell(p(run(INS[k][1], 19), after=0)), Cell(p(en(INS[k][2], 9), after=0), valign='center')]
            for k in F.STUDENT_KEYS]
    out.append(table(rows, frac([0.5, 3.4, 2.6]), borders=LINE, mar=(10, 90, 10, 90)))
    out.append(page_break())
    out.append(opener(None, 'الْمُحْتَوَى', 'Contents', COLOR, sub_en=True))
    rows = [[Cell(p(run(getattr(u, 'label', 'الْوَحْدَةُ ' + ar(u.no)), 15), after=0)), Cell(p(run(u.title, 17, True), after=0)),
             Cell(p(run(u.sub, 15), after=0))] for u in us]
    out.append(table(rows, frac([1.5, 2.2, 3.5]), borders=('dotted', 8, 'line'), mar=(10, 90, 10, 90)))
    return ''.join(out)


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
