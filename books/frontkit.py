"""Front and back matter shared by every book (HTML edition). C is the book's content module (adult1.front, adult2.front, ...).

C provides: INTRO, ADULT_PRINCIPLES, BOOK_GOALS, STRAND_GOALS, OUTCOMES, summary_rows(units), SUMMARY_HEAD, timetable_rows(units),
WEEK_MODEL_TITLE, WEEK_MODEL_HEAD, WEEK_MODEL, CYCLE, INS_KEYS, ASSESS_TYPES, GRADE_WEIGHTS, PASS_RULES, RUBRICS, RUBRIC_NOTE,
MONTH_NOTES, GRADEBOOK2_HEAD, GRADE_FORMULA, STUDENT_INTRO, STUDENT_KEYS.
"""
from engine import e, ar, SCI, INS
from activities import ACTIVITIES


def t_section(title, body):
    return f'<section class="page t-body"><div class="unit-open" style="--c:#0e7490"><div class="num">دليل المعلم</div><h1 style="font-size:28pt">{e(title)}</h1></div>{body}</section>'


def table(head, rows, widths=None):
    th = ''.join(f'<th>{e(h)}</th>' for h in head)
    trs = ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows)
    return f'<table class="plain"><tr>{th}</tr>{trs}</table>'


def teacher_front(units, C):
    out = []
    intro = [f'<p>{f"<b>{e(a)}</b> " if a else ""}{e(b)}</p>' for a, b in C.INTRO]
    out.append(t_section('المقدمة وطريقة استعمال الدليل', ''.join(intro) + '<h3>مبادئ تعليم الكبار في هذا الكتاب</h3><ol>' + ''.join(f'<li>{e(x)}</li>' for x in C.ADULT_PRINCIPLES) + '</ol>'
                       + '<h3>الحصة ذات الستين دقيقة وما يتكرر في كل حصة</h3><ol>' + ''.join(f'<li>{e(x)}</li>' for x in __import__('teaching').PRINCIPLES_60) + '</ol>'))
    body = '<h3>الأهداف العامة للكتاب</h3><ol>' + ''.join(f'<li>{e(g)}</li>' for g in C.BOOK_GOALS) + '</ol>'
    body += '<h3>الأهداف بحسب العلوم</h3>' + table(['العلم', 'الأهداف'], [(f'<b>{e(a)}</b>', e(b)) for a, b in C.STRAND_GOALS])
    body += '<h3>مخرجات التعلم في نهاية الكتاب (يستطيع المتعلم أن...)</h3><ol>' + ''.join(f'<li>{e(x)}</li>' for x in C.OUTCOMES) + '</ol>'
    out.append(t_section('أهداف الكتاب كلها', body))
    rows = [tuple(f'<b>{e(c)}</b>' if i == 1 else e(c) for i, c in enumerate(r)) for r in C.summary_rows(units)]
    out.append(t_section('ملخص ما سيدرسه المتعلم', '<p>كل أسبوع وحدة واحدة باثنتي عشرة حصة. الجدول يلخص المحتوى الأساسي لكل أسبوع.</p>' +
                         table(C.SUMMARY_HEAD, rows)))
    tt = [tuple(e(c) for c in r) for r in C.timetable_rows(units)]
    body = table(['الأسبوع', 'الشهر', 'الوحدة', 'التقويم'], tt)
    body += f'<h3>{e(C.WEEK_MODEL_TITLE)}</h3>'
    body += table(C.WEEK_MODEL_HEAD, [tuple(e(c) for c in r) for r in C.WEEK_MODEL])
    out.append(t_section('الخطة الزمنية وتوزيع الحصص', body))
    body = '<p>كل خطة في هذا الدليل مبنية على دورة الحصة النشطة الآتية. المدد تقريبية، ومجموعها ستون دقيقة (ساعة كاملة).</p>'
    body += table(['المرحلة', 'ما يفعله المعلم'], [(f'<b>{e(a)}</b>', e(b)) for a, b in C.CYCLE])
    body += ('<h3>رموز كتاب الطالب</h3>' + table(['الرمز', 'العلم', 'English'], [(SCI[k][3], e(SCI[k][1]), f'<span class="latin">{e(SCI[k][4])}</span>') for k in SCI]))
    body += ('<h3>تعليمات التمارين في كتاب الطالب</h3>' + table(['الرمز', 'التعليمة', 'English'],
                                                               [(INS[k][0], e(INS[k][1]), f'<span class="latin">{e(INS[k][2])}</span>') for k in C.INS_KEYS if k != 'banner']))
    out.append(t_section('دورة الحصة النشطة', body))
    rows = [(ar(i), f'<b>{e(n)}</b>', e(g), e(m), e(h), e(v)) for i, (n, g, m, h, v) in enumerate(ACTIVITIES, 1)]
    out.append(t_section('دليل الأنشطة والألعاب', '<p>تشير الخطط إلى هذه الأنشطة بأرقامها. يتعلم المعلم النشاط مرة واحدة ثم يستعمله في الكتاب كله.</p>' +
                         table(['رقم', 'النشاط', 'هدفه', 'الوسائل', 'طريقته', 'تنويع'], rows)))
    body = '<h3>أنواع التقويم</h3>' + table(['النوع', 'متى', 'العلامة', 'الأداة'], C.ASSESS_TYPES)
    body += '<h3>الدرجة النهائية للكتاب (من ١٠٠)</h3><ul>' + ''.join(f'<li>{e(x)}</li>' for x in C.GRADE_WEIGHTS) + '</ul>'
    body += ''.join(f'<p><b>{e(a)}</b> {e(b)}</p>' for a, b in C.PASS_RULES)
    body += '<h3>معايير التصحيح</h3>'
    for t, rows in C.RUBRICS:
        body += f'<h4>{e(t)}</h4>' + table(['المعيار', 'العلامة', 'الوصف'], [(e(a), e(b), e(c)) for a, b, c in rows])
    body += f'<p class="small">{e(C.RUBRIC_NOTE)}</p>'
    out.append(t_section('التقويم وتوزيع العلامات', body))
    return ''.join(out)


def gradebook(units, C):
    nums = [u.no for u in units if not u.review]
    head = ['#', 'الاسم'] + [f'و{ar(n)}' for n in nums]
    rows = [(ar(i), '') + tuple('' for _ in nums) for i in range(1, 16)]
    t1 = table(head, rows)
    head2 = C.GRADEBOOK2_HEAD
    rows2 = [(ar(i),) + tuple('' for _ in head2[1:]) for i in range(1, 16)]
    t2 = table(head2, rows2)
    css = '<style>.gb td{height:9mm}</style>'
    return (css + f'<section class="page t-body gb"><h2>سجل العلامات (١): اختبارات الوحدات (من ٢٠)</h2>{t1}</section>'
            f'<section class="page t-body gb"><h2>سجل العلامات (٢): الشهور والنهائي والدرجة النهائية</h2>{t2}'
            f'<p class="small">{e(C.GRADE_FORMULA)}</p></section>')


def month_intro_items(when, C):
    return [('متى؟', when)] + C.MONTH_NOTES


def month_intro(title, when, C):
    return t_section(title, ''.join(f'<p><b>{e(a)}</b> {e(b)}</p>' for a, b in month_intro_items(when, C)))


def student_front(units, C):
    out = ['<section class="page"><div class="unit-open"><h1>إِلَى الْمُتَعَلِّمِ</h1><div class="sub">To the learner</div></div>']
    out.append(f'<div class="text" style="--sc:{getattr(C, "COLOR", "#1f6feb")}">' + ''.join(f'<p style="margin:0 0 2mm">{e(a)}<br><span class="en" style="font-size:10pt">{e(b)}</span></p>' for a, b in C.STUDENT_INTRO) + '</div>')
    out.append('<h2>كَيْفَ أَسْتَعْمِلُ كِتَابِي؟ <span class="en">How to use this book</span></h2>')
    cells = ''.join(f'<div class="cell" style="--sc:var({SCI[k][2]})"><span class="emo">{SCI[k][3]}</span><span class="w" style="font-size:20pt">{e(SCI[k][0])}</span>'
                    f'<span class="g en">{e(SCI[k][4])}</span></div>' for k in SCI)
    out.append(f'<div class="grid" style="grid-template-columns:repeat(3,1fr)">{cells}</div>')
    out.append('<table class="plain" style="margin-top:4mm">' + ''.join(f'<tr><td style="font-size:18pt;width:1%">{INS[k][0]}</td><td style="font-size:19pt">{e(INS[k][1])}</td>'
                                                                          f'<td class="en" style="font-size:9pt">{e(INS[k][2])}</td></tr>' for k in C.STUDENT_KEYS) + '</table></section>')
    rows = []
    for u in units:
        lab = getattr(u, 'label', 'الْوَحْدَةُ ' + ar(u.no))
        rows.append(f'<tr><td style="width:1%;white-space:nowrap">{e(lab)}</td><td><b>{e(u.title)}</b></td><td>{e(u.sub)}</td></tr>')
    out.append('<section class="page"><div class="unit-open"><h1>الْمُحْتَوَى</h1><div class="sub">Contents</div></div>'
               f'<table class="plain toc" style="font-size:17pt">{"".join(rows)}</table></section>')
    return ''.join(out)
