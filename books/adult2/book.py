"""Book 2 assembly: «سُلَّمُ الْعَرَبِيَّةِ — الْكِتَابُ الثَّانِي: أَتَكَلَّمُ»."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from engine import head, student_unit, teacher_unit, exam_html  # noqa: E402
from adult2.units import all_units  # noqa: E402
from adult2.reviews import week8, week16  # noqa: E402
from adult2.exams import monthly, finals  # noqa: E402
from adult2.front import teacher_front, student_front, student_back, gradebook, month_intro, t_section, FINAL_INTRO  # noqa: E402

FILE_TITLES = {'student': 'سلم-العربية-2-كتاب-الطالب', 'teacher': 'سلم-العربية-2-دليل-المعلم'}
FOOTER = {'student': 'سُلَّمُ العَرَبِيَّةِ ٢، تَصْمِيمُ “وَمْضَة” www.wamdah.ca', 'teacher': 'سُلَّمُ العَرَبِيَّةِ ٢ (دَلِيلُ الْمُعَلِّمِ)، تَصْمِيمُ “وَمْضَة” www.wamdah.ca'}
COLOR = '#0e7490'
NAME = 'الْكِتَابُ الثَّانِي', 'أَتَكَلَّمُ'
META = 'لِلْكِبَارِ · بَعْدَ الْكِتَابِ الْأَوَّلِ · ١٦ أُسْبُوعًا · ١٩٢ حِصَّةً'

MONTHS = {
    4: (1, 'اختبارات الشهر الأول (الوحدات ١–٤)', 'في آخر الأسبوع الرابع، بعد اختبار الوحدة ٤ أو في الحصة الثانية عشرة مكانه.'),
    12: (3, 'اختبارات الشهر الثالث (الوحدات ٩–١٢)', 'في آخر الأسبوع الثاني عشر.'),
    15: (4, 'اختبارات الشهر الرابع (الوحدات ١٣–١٥)', 'في آخر الأسبوع الخامس عشر، وهو تدريب على الاختبار النهائي أيضًا.'),
}
MIDTERM = ('اختبار منتصف المستوى = اختبارات الشهر الثاني (الوحدات ١–٧)', 'في الأسبوع الثامن: الحصتان ٧ و٨ للكتابي، و٩ و١٠ للشفهي.')

_cache = {}


def units():
    if 'u' not in _cache:
        us = all_units()
        from enrich import enrich
        _cache['u'] = enrich([us[n] for n in range(1, 8)] + [week8()] + [us[n] for n in range(9, 16)] + [week16()], book_no=2)
    return _cache['u']


def cover(edition):
    ed = '' if edition == 'student' else '<div class="edition">دَلِيلُ الْمُعَلِّمِ</div>'
    return (f'<section class="cover" style="--c:{COLOR}"><div class="series">سُلَّمُ الْعَرَبِيَّةِ</div><div class="bookname">{NAME[1]}</div>'
            f'<div class="series">{NAME[0]} مِنْ سِلْسِلَةِ سُلَّمِ الْعَرَبِيَّةِ</div>{ed}'
            f'<div class="meta">{META.split(" · ", META.count(" · ") - 1)[-1]}</div></section>')


def student_html():
    us = units()
    body = cover('student') + student_front(us) + ''.join(student_unit(u, None) for u in us) + student_back(us)
    return head('سلم العربية ٢ — كتاب الطالب', COLOR) + body + '</body></html>'


def teacher_html():
    us = units()
    months = monthly()
    parts = [cover('teacher'), teacher_front(us)]
    for u in us:
        own = u.exams
        if u.no == 8:
            u.exams = []
        parts.append(teacher_unit(u, None))
        if u.no == 8:
            u.exams = own
            parts.append(month_intro(2, *MIDTERM))
            parts += [exam_html(x, None) for x in own]
        if u.no in MONTHS:
            m, title, when = MONTHS[u.no]
            parts.append(month_intro(m, title, when))
            parts += [exam_html(x, None) for x in months[m]]
    parts.append(t_section('نماذج الاختبار النهائي للكتاب الثاني', ''.join(f'<p>{x}</p>' for x in FINAL_INTRO)))
    parts += [exam_html(x, None) for x in finals()]
    parts.append(gradebook(us))
    return head('سلم العربية ٢ — دليل المعلم', COLOR) + ''.join(parts) + '</body></html>'
