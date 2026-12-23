"""Book 3 helpers shared by the data files: conjugation tables built from verbs.py, and the cast's avatars."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from engine import Ex  # noqa: E402
from verbs import Verb, PERSONS, TENSE_HEAD  # noqa: E402

SING = ['1s', '2ms', '2fs', '3ms', '3fs']
ALL = [p for p, _l in PERSONS]


def conj(past, pres, tenses, persons=None, practice=False, keep=1, title=None, en=''):
    """A conjugation table: the model (affixes highlighted) or a practice table (every row after `keep` left blank)."""
    v = Verb(past, pres)
    rows = v.table(tenses, persons, marked=not practice)
    head = ['الضَّمِيرُ'] + [TENSE_HEAD[t] for t in tenses]
    blanks = {(r, c) for r in range(keep, len(rows)) for c in range(len(tenses))} if practice else set()
    kw = dict(head=head, blanks=blanks, verb=f'{past} — {pres}')
    if title:
        kw.update(title=title, en=en)
    elif not practice:
        kw.update(title='لَاحِظْ.', en='Notice.')
    return Ex('conj', rows, **kw)


AV = {
    'سَامِي': '👨', 'هُدَى': '👩', 'يُوسُفُ': '🧑', 'مَرْيَمُ': '👧', 'كَرِيمٌ': '🧔', 'نَادِيَةُ': '👩‍💼', 'عُمَرُ': '👨‍🦱',
    'لَيْلَى': '👩‍🦱', 'خَالِدٌ': '👨‍🦳', 'مُنَى': '👱‍♀️', 'الْمُوَظَّفُ': '🧑‍💼', 'الْمُوَظَّفَةُ': '👩‍💼', 'الْمُعَلِّمَةُ': '👩‍🏫',
    'الْمُعَلِّمُ': '👨‍🏫', 'طَالِبٌ': '🧑‍💻', 'طَالِبَةٌ': '👩‍💻', 'الْأَوْلَادُ': '👧🧑', 'الطَّبِيبُ': '👨‍⚕️', 'الطَّبِيبَةُ': '👩‍⚕️',
    'الْبَائِعُ': '🧑‍🌾', 'الْمَرِيضُ': '🤒', 'الصَّيْدَلِيُّ': '💊', 'السَّائِقُ': '🚕', 'الرَّاكِبُ': '🧳', 'النَّادِلُ': '🤵',
    'الزَّبُونُ': '🙂', 'الزَّبُونَةُ': '🙂', 'رَجُلٌ': '👨', 'امْرَأَةٌ': '👩', 'سَائِحٌ': '🧳', 'الْمُرْشِدُ': '🧭',
    'الْجَدُّ': '👴', 'الْجَدَّةُ': '👵',
}


def grid_table(head, rows, keep=1, title='أَكْمِلِ الْجَدْوَلَ.', en='Complete the table.'):
    """A table of word forms (e.g. singular → dual → plural) with every row after `keep` left blank for the learner."""
    rows = [(r[0], list(r[1:])) for r in rows]
    blanks = {(r, c) for r in range(keep, len(rows)) for c in range(len(rows[0][1]))}
    return Ex('conj', rows, head=head, blanks=blanks, title=title, en=en)

AV.update({
    'سَلْمَى': '👩‍⚕️', 'رَامِي': '🧑‍🔧', 'جُمَانَةُ': '👩‍🦰', 'طَارِقٌ': '🧔‍♂️', 'الْمُدِيرُ': '🧑‍💼', 'الْمُدِيرَةُ': '👩‍💼',
    'الصَّحَفِيُّ': '🎙️', 'الصَّحَفِيَّةُ': '🎙️', 'الشُّرْطِيُّ': '👮', 'الْأُمُّ': '👩', 'الْأَبُ': '👨', 'الِابْنُ': '🧑', 'الْبِنْتُ': '👧',
    'زِيَادٌ': '👨‍💻', 'رِيمُ': '👩‍🎨', 'الْمُدَرِّبُ': '🏋️', 'الْمُوَاطِنُ': '🙂', 'الْجَارُ': '👨‍🦳', 'الْجَارَةُ': '👵',
    'الْحِرَفِيُّ': '🧑‍🏭', 'أَحْمَدُ': '👨‍🌾', 'أُمُّ زِيَادٍ': '👩‍🍳',
})
