"""Conjugation of sound verbs for the books: past, present, imperative, prohibition, future and the subjunctive after أَنْ.

Forms are built from the dictionary pair (past, present), e.g. ('كَتَبَ', 'يَكْتُبُ') or ('سَافَرَ', 'يُسَافِرُ'), so their vowels are exact.
Only sound verbs whose last radical is not ن or ت are given to this module (those assimilate: سَكَنَّ).
Each form can be returned as plain text or with its affixes highlighted (<span class=hl>…</span>) for the grammar boxes.
"""

FA, DA, KA, SU, SH = '\u064e', '\u064f', '\u0650', '\u0652', '\u0651'

# person keys in the order the books teach them, with the learner-facing label
PERSONS = [
    ('1s', 'أَنَا'), ('1p', 'نَحْنُ'), ('2ms', 'أَنْتَ'), ('2fs', 'أَنْتِ'), ('2d', 'أَنْتُمَا'), ('2mp', 'أَنْتُمْ'), ('2fp', 'أَنْتُنَّ'),
    ('3ms', 'هُوَ'), ('3fs', 'هِيَ'), ('3md', 'هُمَا 👨👨'), ('3fd', 'هُمَا 👩👩'), ('3mp', 'هُمْ'), ('3fp', 'هُنَّ'),
]
LABEL = dict(PERSONS)
SECOND = ['2ms', '2fs', '2d', '2mp', '2fp']

PAST_SUF = {'1s': SU + 'تُ', '1p': SU + 'نَا', '2ms': SU + 'تَ', '2fs': SU + 'تِ', '2d': SU + 'تُمَا', '2mp': SU + 'تُمْ', '2fp': SU + 'تُنَّ',
            '3ms': FA, '3fs': FA + 'تْ', '3md': FA + 'ا', '3fd': FA + 'تَا', '3mp': DA + 'وا', '3fp': SU + 'نَ'}
PRES_PRE = {'1s': 'أ', '1p': 'ن', '2ms': 'ت', '2fs': 'ت', '2d': 'ت', '2mp': 'ت', '2fp': 'ت',
            '3ms': 'ي', '3fs': 'ت', '3md': 'ي', '3fd': 'ت', '3mp': 'ي', '3fp': 'ي'}
PRES_SUF = {'1s': DA, '1p': DA, '2ms': DA, '2fs': KA + 'ينَ', '2d': FA + 'انِ', '2mp': DA + 'ونَ', '2fp': SU + 'نَ',
            '3ms': DA, '3fs': DA, '3md': FA + 'انِ', '3fd': FA + 'انِ', '3mp': DA + 'ونَ', '3fp': SU + 'نَ'}
# jussive (imperative and prohibition) and subjunctive endings
JUSS_SUF = {'2ms': SU, '2fs': KA + 'ي', '2d': FA + 'ا', '2mp': DA + 'وا', '2fp': SU + 'نَ'}
JAZM_SUF = {'1s': SU, '1p': SU, '2ms': SU, '2fs': KA + 'ي', '2d': FA + 'ا', '2mp': DA + 'وا', '2fp': SU + 'نَ',
            '3ms': SU, '3fs': SU, '3md': FA + 'ا', '3fd': FA + 'ا', '3mp': DA + 'وا', '3fp': SU + 'نَ'}
SUBJ_SUF = {'1s': FA, '1p': FA, '2ms': FA, '2fs': KA + 'ي', '2d': FA + 'ا', '2mp': DA + 'وا', '2fp': SU + 'نَ',
            '3ms': FA, '3fs': FA, '3md': FA + 'ا', '3fd': FA + 'ا', '3mp': DA + 'وا', '3fp': SU + 'نَ'}


def hl(s):
    return f'<span class=hl>{s}</span>' if s else ''


class Verb:
    def __init__(self, past, pres, gloss=''):
        assert past.endswith(FA) and pres.endswith(DA), (past, pres)
        self.past, self.pres, self.gloss = past, pres, gloss
        self.pstem = past[:-1]                 # كَتَب
        self.pv = pres[1]                      # vowel of the prefix: fatha (form I) or damma (forms II–IV)
        self.sstem = pres[2:-1]                # كْتُب / سَافِر / رْسِل
        assert self.pv in (FA, DA), pres

    # ---- parts: (prefix, stem, suffix)
    def past_parts(self, p):
        return '', self.pstem, PAST_SUF[p]

    def pres_parts(self, p, suf=PRES_SUF):
        return PRES_PRE[p] + self.pv, self.sstem, suf[p]

    def amr_parts(self, p):
        st = self.sstem
        if st[1] == SU:                         # form I (and IV): the first radical has no vowel
            if self.pv == DA:                   # form IV: أَرْسِلْ
                pre = 'أَ'
            else:                               # form I: hamzat al-wasl, vowelled by the present's middle vowel
                pre = 'اُ' if DA in st[2:4] else 'اِ'
        else:                                   # forms II, III: سَافِرْ، رَتِّبْ
            pre = ''
        return pre, st, JUSS_SUF[p]

    # ---- plain forms
    def form(self, tense, p, marked=False):
        parts = {'past': self.past_parts, 'pres': self.pres_parts, 'amr': self.amr_parts,
                 'nahy': lambda q: ('لَا ت' + self.pv, self.sstem, JUSS_SUF[q]),
                 'subj': lambda q: (PRES_PRE[q] + self.pv, self.sstem, SUBJ_SUF[q]),
                 'lan': lambda q: ('لَنْ ' + PRES_PRE[q] + self.pv, self.sstem, SUBJ_SUF[q]),
                 'lam': lambda q: ('لَمْ ' + PRES_PRE[q] + self.pv, self.sstem, JAZM_SUF[q]),
                 'fut': lambda q: ('سَ' + PRES_PRE[q] + self.pv, self.sstem, PRES_SUF[q])}[tense](p)
        pre, st, suf = parts
        if not marked:
            return pre + st + suf
        if tense == 'nahy':
            return 'لَا ' + hl('ت' + self.pv) + st + hl(suf)
        if tense in ('lan', 'lam'):
            return pre + st + hl(suf)
        return hl(pre) + st + hl(suf)

    def table(self, tenses, persons=None, marked=False):
        """Rows (label, [forms]) for the given tenses; imperative tenses use the second person only."""
        persons = persons or ([p for p, _l in PERSONS if p in SECOND] if all(t in ('amr', 'nahy') for t in tenses) else [p for p, _l in PERSONS])
        rows = []
        for p in persons:
            rows.append((LABEL[p], [self.form(t, p, marked) if (t not in ('amr', 'nahy') or p in SECOND) else '—' for t in tenses]))
        return rows


TENSE_HEAD = {'past': 'الْمَاضِي', 'pres': 'الْمُضَارِعُ', 'amr': 'الْأَمْرُ', 'nahy': 'النَّهْيُ', 'fut': 'الْمُسْتَقْبَلُ', 'subj': 'بَعْدَ «أَنْ»', 'lan': 'مَعَ «لَنْ»', 'lam': 'مَعَ «لَمْ»'}
