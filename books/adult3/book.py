"""Book 3 assembly: «سُلَّمُ الْعَرَبِيَّةِ — الْكِتَابُ الثَّالِثُ: أُعَبِّرُ وَأَفْهَمُ»."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from engine import head, student_unit, teacher_unit, exam_html  # noqa: E402
from adult3.units import all_units  # noqa: E402
from adult3.reviews import week8, week16  # noqa: E402
from adult3.exams import monthly, finals  # noqa: E402
from adult3.front import teacher_front, student_front, student_back, gradebook, month_intro, t_section, FINAL_INTRO, glossary  # noqa: E402
import glossary as G  # noqa: E402

FILE_TITLES = {'student': 'سلم-العربية-3-كتاب-الطالب', 'teacher': 'سلم-العربية-3-دليل-المعلم'}
FOOTER = {'student': 'Sullam al-Arabiyya 3 - Student', 'teacher': 'Sullam al-Arabiyya 3 - Teacher'}
COLOR = '#7c3aed'
NAME = 'الْكِتَابُ الثَّالِثُ', 'أُعَبِّرُ وَأَفْهَمُ'
META = 'لِلْكِبَارِ · بَعْدَ الْكِتَابِ الثَّانِي · ١٦ أُسْبُوعًا · ١٩٢ حِصَّةً'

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
        _cache['u'] = [us[n] for n in range(1, 8)] + [week8()] + [us[n] for n in range(9, 16)] + [week16()]
    return _cache['u']


def cover(edition):
    ed = 'كِتَابُ الطَّالِبِ' if edition == 'student' else 'دَلِيلُ الْمُعَلِّمِ'
    return (f'<section class="cover" style="--c:{COLOR}"><div class="series">سُلَّمُ الْعَرَبِيَّةِ</div><div class="bookname">{NAME[0]}<br>{NAME[1]}</div>'
            f'<div class="edition">{ed}</div><div class="emojis">💡 ✒️ 📰 🗣️</div>'
            f'<div class="meta">{META}<br>MyProf</div></section>')


def student_html():
    us = units()
    body = cover('student') + student_front(us) + ''.join(student_unit(u, None) for u in us) + student_back(us)
    return head('سلم العربية ٣ — كتاب الطالب', COLOR) + body + '</body></html>'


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
    parts.append(t_section('نماذج الاختبار النهائي للكتاب الثالث', ''.join(f'<p>{x}</p>' for x in FINAL_INTRO)))
    parts += [exam_html(x, None) for x in finals()]
    parts.append(gradebook(us))
    words = glossary()
    parts += [G.html_roots(words), G.html_themes_roots(words)]
    return head('سلم العربية ٣ — دليل المعلم', COLOR) + ''.join(parts) + '</body></html>'
