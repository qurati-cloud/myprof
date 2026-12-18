"""Book 1 assembly: «سُلَّمُ الْعَرَبِيَّةِ — الْكِتَابُ الْأَوَّلُ: أَقْرَأُ وَأَكْتُبُ»."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from engine import head, student_unit, teacher_unit, exam_html  # noqa: E402
from adult1.data import LETTERS  # noqa: E402
from adult1.units_letters import letter_units  # noqa: E402
from adult1.units_marks import marks_units  # noqa: E402
from adult1.units_sentences import sentence_units  # noqa: E402
from adult1.reviews import week8, week16  # noqa: E402
from adult1.exams import monthly, finals  # noqa: E402
from adult1.front import teacher_front, student_front, student_back, gradebook, month_intro, t_section, FINAL_INTRO  # noqa: E402

FILE_TITLES = {'student': 'سلم-العربية-1-كتاب-الطالب', 'teacher': 'سلم-العربية-1-دليل-المعلم'}
FOOTER = {'student': 'سُلَّمُ العَرَبِيَّةِ ١، تَصْمِيمُ “وَمْضَة” www.wamdah.ca', 'teacher': 'سُلَّمُ العَرَبِيَّةِ ١ (دَلِيلُ الْمُعَلِّمِ)، تَصْمِيمُ “وَمْضَة” www.wamdah.ca'}
COLOR = '#1f6feb'

MONTHS = {
    4: (1, 'اختبارات الشهر الأول (الوحدات ١–٤)', 'في آخر الأسبوع الرابع، بعد اختبار الوحدة ٤ أو في الحصة الثانية عشرة مكانه.'),
    12: (3, 'اختبارات الشهر الثالث (الوحدات ٩–١٢)', 'في آخر الأسبوع الثاني عشر.'),
    15: (4, 'اختبارات الشهر الرابع (الوحدات ١٣–١٥)', 'في آخر الأسبوع الخامس عشر، وهو تدريب على الاختبار النهائي أيضًا.'),
}

_cache = {}


def units():
    if 'u' not in _cache:
        from enrich import enrich
        from adult1.bank import BANK
        us = letter_units() + marks_units() + [week8()] + sentence_units() + [week16()]
        for u in us:
            if u.no in BANK:
                u.bank = BANK[u.no]
        _cache['u'] = enrich(us, early=range(1, 9), book_no=1)
    return _cache['u']


def cover(edition):
    ed = '' if edition == 'student' else '<div class="edition">دَلِيلُ الْمُعَلِّمِ</div>'
    return ('<section class="cover"><div class="series">سُلَّمُ الْعَرَبِيَّةِ</div><div class="bookname">أَقْرَأُ وَأَكْتُبُ</div>'
            f'<div class="series">الْكِتَابُ الْأَوَّلُ مِنْ سِلْسِلَةِ سُلَّمِ الْعَرَبِيَّةِ</div>{ed}'
            '<div class="meta">١٦ أُسْبُوعًا · ١٩٢ حِصَّةً</div></section>')


def student_html():
    us = units()
    body = cover('student') + student_front(us) + ''.join(student_unit(u, LETTERS) for u in us) + student_back(us)
    return head('سلم العربية ١ — كتاب الطالب', COLOR) + body + '</body></html>'


def teacher_html():
    us = units()
    months = monthly()
    parts = [cover('teacher'), teacher_front(us)]
    for u in us:
        own = u.exams
        if u.no == 8:
            u.exams = []
        parts.append(teacher_unit(u, LETTERS))
        if u.no == 8:
            u.exams = own
            parts.append(month_intro(2, 'اختبار منتصف المستوى = اختبارات الشهر الثاني (الوحدات ١–٧)', 'في الأسبوع الثامن: الحصتان ٧ و٨ للكتابي، و٩ و١٠ للشفهي.'))
            parts += [exam_html(x, LETTERS) for x in own]
        if u.no in MONTHS:
            m, title, when = MONTHS[u.no]
            parts.append(month_intro(m, title, when))
            parts += [exam_html(x, LETTERS) for x in months[m]]
    parts.append(t_section('نماذج الاختبار النهائي للكتاب الأول', ''.join(f'<p>{x}</p>' for x in FINAL_INTRO)))
    parts += [exam_html(x, LETTERS) for x in finals()]
    parts.append(gradebook(us))
    return head('سلم العربية ١ — دليل المعلم', COLOR) + ''.join(parts) + '</body></html>'
