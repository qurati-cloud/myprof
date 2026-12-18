"""Front and back matter shared by every book (Word edition). C is the book's content module; see frontkit.py."""
from docx_writer import p, run, en, br, Cell, table, box_table, CW, even, frac, page_break, NBSP
from docx_engine import t_section, plain, h3, para, olist, opener, cards, sides, LINE
from engine import SCI, INS, ar
from activities import ACTIVITIES

COLOR = '1F6FEB'


def cover(edition, number, name, meta, color=COLOR):
    """The cover as the author laid it out: series, book name, «the first book of the series», weeks and sessions.
    Only the teacher's guide carries an edition label."""
    c = (p(run('سُلَّمُ الْعَرَبِيَّةِ', 30, color=color), align='center', after=200)
         + p(run(name, 54, True), align='center', after=300)
         + p(run(f'{number} مِنْ سِلْسِلَةِ سُلَّمِ الْعَرَبِيَّةِ', 22, color=color), align='center', after=300))
    if edition != 'student':
        c += p(run(f'{NBSP * 4}دَلِيلُ الْمُعَلِّمِ{NBSP * 4}', 24, color='white', shd=color), align='center', after=300)
    c += p(run(meta.split(' · ', meta.count(' · ') - 1)[-1], 15, color='muted'), align='center', after=0)
    return box_table(c, fill='F3F7FF', border=('single', 72, color), height=(14600, 'exact'), valign='center', mar=(200, 400, 200, 400))


def teacher_front(us, C):
    out = []
    body = ''.join(para(a, b) for a, b in C.INTRO) + h3('مبادئ تعليم الكبار في هذا الكتاب') + olist(C.ADULT_PRINCIPLES)
    from teaching import PRINCIPLES_60
    body += h3('الحصة ذات الستين دقيقة وما يتكرر في كل حصة') + olist(PRINCIPLES_60)
    out.append(t_section('المقدمة وطريقة استعمال الدليل', body))
    body = (h3('الأهداف العامة للكتاب') + olist(C.BOOK_GOALS) + h3('الأهداف بحسب العلوم')
            + plain(['العلم', 'الأهداف'], C.STRAND_GOALS, frac([1, 4]), bold_col=0)
            + h3('مخرجات التعلم في نهاية الكتاب (يستطيع المتعلم أن...)') + olist(C.OUTCOMES))
    out.append(t_section('أهداف الكتاب كلها', body))
    body = (para('', 'كل أسبوع وحدة واحدة باثنتي عشرة حصة. الجدول يلخص المحتوى الأساسي لكل أسبوع.')
            + plain(C.SUMMARY_HEAD, C.summary_rows(us),
                    frac([0.7, 1.4, 1.6, 3, 2.2, 2.2]), size=12.5, bold_col=1))
    out.append(t_section('ملخص ما سيدرسه المتعلم', body))
    body = (plain(['الأسبوع', 'الشهر', 'الوحدة', 'التقويم'], C.timetable_rows(us), frac([0.8, 0.7, 2.2, 4]))
            + h3(C.WEEK_MODEL_TITLE)
            + plain(C.WEEK_MODEL_HEAD, C.WEEK_MODEL, frac([0.6, 0.9, 2.5, 2.5])))
    out.append(t_section('الخطة الزمنية وتوزيع الحصص', body))
    body = (para('', 'كل خطة في هذا الدليل مبنية على دورة الحصة النشطة الآتية. المدد تقريبية، ومجموعها ستون دقيقة (ساعة كاملة).')
            + plain(['المرحلة', 'ما يفعله المعلم'], C.CYCLE, frac([1.3, 4]), bold_col=0)
            + h3('رموز كتاب الطالب') + plain(['الرمز', 'العلم', 'English'], [(SCI[k][3], SCI[k][1], SCI[k][4]) for k in SCI], frac([0.6, 2, 2]))
            + h3('تعليمات التمارين في كتاب الطالب')
            + plain(['الرمز', 'التعليمة', 'English'], [INS[k] for k in C.INS_KEYS if k != 'banner'], frac([0.5, 3, 2.2])))
    out.append(t_section('دورة الحصة النشطة', body))
    rows = [(ar(i), n, g, m, h, v) for i, (n, g, m, h, v) in enumerate(ACTIVITIES, 1)]
    body = (para('', 'تشير الخطط إلى هذه الأنشطة بأرقامها. يتعلم المعلم النشاط مرة واحدة ثم يستعمله في الكتاب كله.')
            + plain(['رقم', 'النشاط', 'هدفه', 'الوسائل', 'طريقته', 'تنويع'], rows, frac([0.45, 1.2, 1.4, 1.3, 3.4, 2]), size=12.5, bold_col=1))
    out.append(t_section('دليل الأنشطة والألعاب', body))
    body = h3('أنواع التقويم') + plain(['النوع', 'متى', 'العلامة', 'الأداة'], C.ASSESS_TYPES, frac([1.2, 1.6, 1.6, 2.8]))
    body += h3('الدرجة النهائية للكتاب (من ١٠٠)') + ''.join(p(run('•  ' + x, 14.5), after=20) for x in C.GRADE_WEIGHTS)
    body += ''.join(para(a, b) for a, b in C.PASS_RULES)
    body += h3('معايير التصحيح')
    for t, rows in C.RUBRICS:
        body += p(run(t, 15, True, 'test'), keep_next=True, before=120, after=40) + plain(['المعيار', 'العلامة', 'الوصف'], rows, frac([1.6, 0.7, 4]))
    body += p(run(C.RUBRIC_NOTE, 12, color='muted'))
    out.append(t_section('التقويم وتوزيع العلامات', body))
    return ''.join(out)


def month_intro(title, when, C):
    return t_section(title, ''.join(para(a, b) for a, b in C.month_intro_items(when)))


def gradebook(us, C):
    nums = [u.no for u in us if not u.review]
    head = ['#', 'الاسم'] + [f'و{ar(n)}' for n in nums]
    rows = [(ar(i), '') + tuple('' for _ in nums) for i in range(1, 16)]
    w1 = [400, 2600] + even(len(nums), CW - 3000)
    t1 = plain(head, rows, w1, size=12).replace('<w:trPr><w:cantSplit/></w:trPr>', '<w:trPr><w:cantSplit/><w:trHeight w:val="560" w:hRule="atLeast"/></w:trPr>')
    head2 = C.GRADEBOOK2_HEAD
    rows2 = [(ar(i),) + tuple('' for _ in head2[1:]) for i in range(1, 16)]
    w2 = [400, 2200] + even(len(head2) - 2, CW - 2600)
    t2 = plain(head2, rows2, w2, size=11).replace('<w:trPr><w:cantSplit/></w:trPr>', '<w:trPr><w:cantSplit/><w:trHeight w:val="560" w:hRule="atLeast"/></w:trPr>')
    return (page_break() + p(run('سجل العلامات (١): اختبارات الوحدات (من ٢٠)', 20, True), style='Heading2', after=120) + t1
            + page_break() + p(run('سجل العلامات (٢): الشهور والنهائي والدرجة النهائية', 20, True), style='Heading2', after=120) + t2
            + p(run(C.GRADE_FORMULA, 12, color='muted')))


# ---------------------------------------------------------------- student front and back

def student_front(us, C, color=COLOR):
    out = [page_break(), opener(None, 'إِلَى الْمُتَعَلِّمِ', 'To the learner', color, sub_en=True), p(run(NBSP, 6), after=60)]
    c = ''.join(p(run(a, 22) + br() + en(b, 10), after=80) for a, b in C.STUDENT_INTRO)
    out.append(table([[Cell(p(run(NBSP, 3), after=0), fill=color), Cell(c, fill='F7F9FC', mar=(80, 200, 80, 200))]], [85, CW - 85],
                       mar=(0, 0, 0, 0)))
    out.append(p(run('كَيْفَ أَسْتَعْمِلُ كِتَابِي؟', 22, True) + en('How to use this book', 9), style='Heading2', before=200, after=100))
    cells = [Cell(p(run(SCI[k][3], 18), align='center', after=0) + p(run(SCI[k][0], 20, color=SCI[k][2]), align='center', after=0)
                  + p(en(SCI[k][4], 8), align='center', after=0), borders=sides(('single', 12, SCI[k][2]))) for k in SCI]
    out.append(cards(cells, 3))
    rows = [[Cell(p(run(INS[k][0], 17), after=0)), Cell(p(run(INS[k][1], 19), after=0)), Cell(p(en(INS[k][2], 9), after=0), valign='center')]
            for k in C.STUDENT_KEYS]
    out.append(table(rows, frac([0.5, 3.4, 2.6]), borders=LINE, mar=(10, 90, 10, 90)))
    out.append(page_break())
    out.append(opener(None, 'الْمُحْتَوَى', 'Contents', color, sub_en=True))
    rows = [[Cell(p(run(getattr(u, 'label', 'الْوَحْدَةُ ' + ar(u.no)), 15), after=0)), Cell(p(run(u.title, 17, True), after=0)),
             Cell(p(run(u.sub, 15), after=0))] for u in us]
    out.append(table(rows, frac([1.5, 2.2, 3.5]), borders=('dotted', 8, 'line'), mar=(10, 90, 10, 90)))
    return ''.join(out)


