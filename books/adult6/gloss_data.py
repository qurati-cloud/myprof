"""Book 6 glossary: the terms of the matn and of the prosody lessons, each with its root, the definition given in the book
(in the manner of «مختار الصحاح»: short, by root), English and French, and its chapter (for the teacher's second ordering)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from adult6.data import N, B  # noqa: E402

R = {
    'الْكَلَامُ': ('ك ل م', 'speech, a meaningful utterance', 'discours, énoncé'),
    'الْكَلِمَةُ': ('ك ل م', 'word', 'mot'),
    'الْإِسْنَادُ': ('س ن د', 'predication', 'prédication'),
    'الْإِعْرَابُ': ('ع ر ب', 'case and mood inflection', 'flexion casuelle'),
    'الْبِنَاءُ': ('ب ن ي', 'invariability (fixed ending)', 'invariabilité'),
    'الْمُعْرَبُ': ('ع ر ب', 'inflected word', 'mot fléchi'),
    'الْمُعْرَبُ بِالْحَرَكَاتِ': ('ع ر ب', 'inflected by vowels', 'fléchi par les voyelles'),
    'الْمُعْرَبُ بِالْحُرُوفِ': ('ع ر ب', 'inflected by letters', 'fléchi par les lettres'),
    'الْمُلْحَقُ': ('ل ح ق', 'word treated like a category', 'assimilé'),
    'الْمَقْصُورُ': ('ق ص ر', 'noun ending in alif', 'nom en alif final'),
    'الْمَنْقُوصُ': ('ن ق ص', 'noun ending in ya after kasra', 'nom en ya final'),
    'الْإِعْرَابُ التَّقْدِيرِيُّ': ('ع ر ب', 'implied inflection', 'flexion virtuelle'),
    'الْمَمْنُوعُ مِنَ الصَّرْفِ': ('ص ر ف', 'diptote', 'diptote'),
    'صِيغَةُ مُنْتَهَى الْجُمُوعِ': ('ج م ع', 'ultimate plural pattern', 'pluriel de forme ultime'),
    'الْعَدْلُ': ('ع د ل', 'deviation from an original form', 'déviation de forme'),
    'وَزْنُ الْفِعْلِ': ('و ز ن', 'verb pattern (in a noun)', 'schème verbal'),
    'التَّرْكِيبُ الْمَزْجِيُّ': ('م ز ج', 'blended compound', 'composé fusionné'),
    'الْعُجْمَةُ': ('ع ج م', 'foreign origin', 'origine étrangère'),
    'النَّكِرَةُ': ('ن ك ر', 'indefinite noun', 'nom indéfini'),
    'الْمَعْرِفَةُ': ('ع ر ف', 'definite noun', 'nom défini'),
    'الضَّمِيرُ الْمُسْتَتِرُ': ('س ت ر', 'implied pronoun', 'pronom implicite'),
    'الضَّمِيرُ الْمُتَّصِلُ': ('و ص ل', 'attached pronoun', 'pronom suffixe'),
    'الصِّلَةُ': ('و ص ل', 'relative clause', 'proposition relative'),
    'الْعَائِدُ': ('ع و د', 'resumptive pronoun', 'pronom de rappel'),
    'الْمَرْفُوعَاتُ': ('ر ف ع', 'nominative functions', 'fonctions au nominatif'),
    'الْفَاعِلُ': ('ف ع ل', 'agent (subject of a verb)', 'agent'),
    'الْعُمْدَةُ': ('ع م د', 'essential part of the sentence', 'élément essentiel'),
    'الْمُؤَنَّثُ الْحَقِيقِيُّ': ('أ ن ث', 'real feminine', 'féminin réel'),
    'نَائِبُ الْفَاعِلِ': ('ن و ب', 'deputy agent (passive subject)', 'substitut de l’agent'),
    'لُغَةُ «أَكَلُونِي الْبَرَاغِيثُ»': ('ل غ و', 'dialect marking number on the verb', 'parler qui accorde le verbe en nombre'),
    'الْمُبْتَدَأُ': ('ب د أ', 'subject of a nominal sentence', 'sujet de phrase nominale'),
    'الْخَبَرُ': ('خ ب ر', 'predicate', 'prédicat'),
    'الْمُسَوِّغُ': ('س و غ', 'licence (for an indefinite subject)', 'justification'),
    'مَا سَدَّ مَسَدَّ الْخَبَرِ': ('س د د', 'what stands in for the predicate', 'ce qui tient lieu de prédicat'),
    'الرَّابِطُ': ('ر ب ط', 'link (back to the subject)', 'lien'),
    'مُتَعَلَّقُ شِبْهِ الْجُمْلَةِ': ('ع ل ق', 'what a prepositional phrase attaches to', 'rattachement du syntagme'),
    'النَّوَاسِخُ': ('ن س خ', 'abrogating governors', 'abrogeants'),
    'الْفِعْلُ التَّامُّ': ('ت م م', 'complete verb', 'verbe complet'),
    'النَّكِرَةُ الشَّبِيهَةُ بِالْمُضَافِ': ('ش ب ه', 'indefinite like an annexed noun', 'indéfini quasi-annexé'),
    'أَفْعَالُ الْقُلُوبِ': ('ق ل ب', 'verbs of the heart (cognition)', 'verbes de cognition'),
    'الْإِلْغَاءُ': ('ل غ و', 'cancelling the government', 'annulation'),
    'التَّعْلِيقُ': ('ع ل ق', 'suspending the government', 'suspension'),
    'الْمَفْعُولُ بِهِ': ('ف ع ل', 'direct object', 'complément d’objet'),
    'الِاشْتِغَالُ': ('ش غ ل', 'preoccupation (fronted noun with resumptive)', 'occupation'),
    'الْمُشْتَغَلُ عَنْهُ': ('ش غ ل', 'the fronted noun in preoccupation', 'nom antéposé'),
    'الْمُنَادَى': ('ن د و', 'vocative', 'vocatif'),
    'النَّكِرَةُ الْمَقْصُودَةُ': ('ق ص د', 'intended indefinite (in the vocative)', 'indéfini visé'),
    'الشَّبِيهُ بِالْمُضَافِ': ('ش ب ه', 'quasi-annexed noun', 'quasi-annexé'),
    'الْمَفْعُولُ الْمُطْلَقُ': ('ط ل ق', 'absolute object', 'complément absolu'),
    'الْمَصْدَرُ': ('ص د ر', 'verbal noun', 'nom d’action'),
    'النَّائِبُ عَنِ الْمَصْدَرِ': ('ن و ب', 'substitute for the verbal noun', 'substitut du nom d’action'),
    'الْمَفْعُولُ لِأَجْلِهِ': ('أ ج ل', 'object of purpose', 'complément de but'),
    'الْمَفْعُولُ مَعَهُ': ('م ع', 'object of accompaniment', 'complément d’accompagnement'),
    'الْمَفْعُولُ فِيهِ': ('ف ع ل', 'adverbial of time or place', 'complément circonstanciel'),
    'الْحَالُ': ('ح و ل', 'circumstantial accusative', 'complément d’état'),
    'صَاحِبُ الْحَالِ': ('ص ح ب', 'the one described by the hal', 'possesseur de l’état'),
    'التَّمْيِيزُ': ('م ي ز', 'specification', 'spécificatif'),
    'تَمْيِيزُ النِّسْبَةِ': ('ن س ب', 'specification of a relation', 'spécificatif de relation'),
    'الْكَلَامُ التَّامُّ الْمُوجَبُ': ('و ج ب', 'complete affirmative sentence', 'phrase complète affirmative'),
    'الِاسْتِثْنَاءُ الْمُفَرَّغُ': ('ف ر غ', 'emptied exception', 'exception vidée'),
    'الْمَخْفُوضَاتُ': ('خ ف ض', 'genitive functions', 'fonctions au génitif'),
    'الْإِضَافَةُ الْمَعْنَوِيَّةُ': ('ض ي ف', 'real annexation', 'annexion réelle'),
    'الْإِضَافَةُ اللَّفْظِيَّةُ': ('ض ي ف', 'formal annexation', 'annexion formelle'),
    'أَنْ الْمُضْمَرَةُ': ('ض م ر', 'implied “an”', '« an » sous-entendu'),
    'فِعْلُ الشَّرْطِ وَجَوَابُهُ': ('ش ر ط', 'condition and apodosis', 'protase et apodose'),
    'فَاءُ الْجَوَابِ': ('ج و ب', 'fa of the apodosis', 'fa de l’apodose'),
    'التَّابِعُ': ('ت ب ع', 'appositive (follower)', 'apposé'),
    'النَّعْتُ الْحَقِيقِيُّ': ('ن ع ت', 'real adjective', 'qualificatif réel'),
    'النَّعْتُ السَّبَبِيُّ': ('س ب ب', 'causal adjective', 'qualificatif causal'),
    'عَطْفُ الْبَيَانِ': ('ب ي ن', 'explicative apposition', 'apposition explicative'),
    'التَّوْكِيدُ الْمَعْنَوِيُّ': ('و ك د', 'emphasis by meaning words', 'corroboration sémantique'),
    'الْبَدَلُ': ('ب د ل', 'substitute (permutative)', 'permutatif'),
    'الْمَصْدَرُ الْعَامِلُ': ('ع م ل', 'governing verbal noun', 'nom d’action régissant'),
    'الِاعْتِمَادُ': ('ع م د', 'support (for a governing participle)', 'appui'),
    'صِيَغُ الْمُبَالَغَةِ': ('ب ل غ', 'intensive forms', 'formes intensives'),
    'الصِّفَةُ الْمُشَبَّهَةُ': ('ش ب ه', 'quasi-participle', 'adjectif assimilé'),
    'اسْمُ الْفِعْلِ': ('ف ع ل', 'verbal interjection', 'nom de verbe'),
    'التَّنَازُعُ': ('ن ز ع', 'contention of two governors', 'conflit de régissants'),
    'التَّعَجُّبُ': ('ع ج ب', 'exclamation of wonder', 'exclamation admirative'),
    'مَا التَّعَجُّبِيَّةُ': ('ع ج ب', 'ma of wonder', 'ma admiratif'),
    'الْعَدَدُ الْمُرَكَّبُ': ('ر ك ب', 'compound number (11–19)', 'nombre composé'),
    'أَلْفَاظُ الْعُقُودِ': ('ع ق د', 'the tens (20–90)', 'les dizaines'),
    'الْوَقْفُ': ('و ق ف', 'pause', 'pause'),
    'الرَّوْمُ وَالْإِشْمَامُ': ('ر و م', 'faint vowel and lip-rounding at a pause', 'voyelle furtive et arrondissement'),
}

# Prosody terms: (term, root, en, fr, unit, definition from the prosody lesson)
ARUD = [
    ('الْعَرُوضُ', 'ع ر ض', 'prosody', 'prosodie', 1, 'عِلْمٌ بِقَوَاعِدَ يُعْرَفُ بِهَا صَحِيحُ الشِّعْرِ مِنْ فَاسِدِهِ.'),
    ('الشِّعْرُ', 'ش ع ر', 'poetry', 'poésie', 1, 'كَلَامٌ مَوْزُونٌ مُقَفًّى أُرِيدَ بِهِ الشِّعْرُ.'),
    ('الْكِتَابَةُ الْعَرُوضِيَّةُ', 'ك ت ب', 'prosodic spelling', 'écriture prosodique', 2, 'كِتَابَةُ الشِّعْرِ كَمَا يُلْفَظُ بِهِ: مَا يُنْطَقُ يُكْتَبُ، وَمَا لَا يُنْطَقُ لَا يُكْتَبُ.'),
    ('الْإِشْبَاعُ', 'ش ب ع', 'lengthening a vowel', 'allongement', 2, 'مَدُّ الْحَرَكَةِ حَتَّى يَتَوَلَّدَ مِنْهَا حَرْفٌ مُجَانِسٌ لَهَا.'),
    ('الرَّوِيُّ', 'ر و ي', 'rhyme letter', 'lettre de rime', 2, 'الْحَرْفُ الَّذِي تُبْنَى عَلَيْهِ الْقَصِيدَةُ وَتُنْسَبُ إِلَيْهِ.'),
    ('التَّقْطِيعُ', 'ق ط ع', 'scansion', 'scansion', 4, 'وَزْنُ الْبَيْتِ بِالتَّفْعِيلَاتِ بَعْدَ كِتَابَتِهِ عَرُوضِيًّا وَرَمْزِ حُرُوفِهِ.'),
    ('التَّفْعِيلَةُ', 'ف ع ل', 'metrical foot', 'pied métrique', 4, 'وَحْدَةٌ صَوْتِيَّةٌ مِنْ مُتَحَرِّكَاتٍ وَسَوَاكِنَ يَتَأَلَّفُ مِنْهَا الْبَحْرُ.'),
    ('الْبَحْرُ', 'ب ح ر', 'metre', 'mètre', 5, 'الْوَزْنُ الْخَاصُّ الَّذِي تَتَكَرَّرُ تَفْعِيلَاتُهُ عَلَى نَسَقٍ وَاحِدٍ.'),
    ('الْعَرُوضُ (آخِرُ الشَّطْرِ الْأَوَّلِ)', 'ع ر ض', 'last foot of the first hemistich', 'dernier pied du premier hémistiche', 5, 'آخِرُ تَفْعِيلَةٍ فِي الشَّطْرِ الْأَوَّلِ.'),
    ('الضَّرْبُ', 'ض ر ب', 'last foot of the second hemistich', 'dernier pied du second hémistiche', 5, 'آخِرُ تَفْعِيلَةٍ فِي الشَّطْرِ الثَّانِي.'),
    ('الْمِفْتَاحُ', 'ف ت ح', 'mnemonic verse of a metre', 'vers mnémonique', 5, 'بَيْتٌ يُذْكَرُ فِيهِ اسْمُ الْبَحْرِ وَتَفْعِيلَاتُهُ.'),
    ('الطَّوِيلُ', 'ط و ل', 'the tawil metre', 'le mètre tawil', 5, 'فَعُولُنْ مَفَاعِيلُنْ فَعُولُنْ مَفَاعِيلُنْ، مَرَّتَيْنِ.'),
    ('الْكَامِلُ', 'ك م ل', 'the kamil metre', 'le mètre kamil', 7, 'مُتَفَاعِلُنْ ثَلَاثَ مَرَّاتٍ فِي كُلِّ شَطْرٍ.'),
    ('الْبَسِيطُ', 'ب س ط', 'the basit metre', 'le mètre basit', 10, 'مُسْتَفْعِلُنْ فَاعِلُنْ مُسْتَفْعِلُنْ فَاعِلُنْ، مَرَّتَيْنِ.'),
    ('الْوَافِرُ', 'و ف ر', 'the wafir metre', 'le mètre wafir', 12, 'مُفَاعَلَتُنْ مُفَاعَلَتُنْ فَعُولُنْ، مَرَّتَيْنِ.'),
]

THEME_OF = {1: 'n_kalam', 2: 'n_kalam', 3: 'n_kalam', 4: 'n_kalam', 5: 'n_raf', 6: 'n_raf', 7: 'n_raf', 9: 'n_nasb', 10: 'n_nasb',
            11: 'n_nasb', 12: 'n_jarr', 13: 'n_tabi', 14: 'n_amil', 15: 'n_amil'}


def raw_entries():
    out = []
    for n in sorted(N):
        for t, d in N[n]['terms']:
            root, en, fr = R[t]
            out.append(dict(ar=t, emo='', en=en, fr=fr, root=root, meaning=d, theme=THEME_OF[n], unit=n))
    for t, root, en, fr, n, d in ARUD:
        assert n in B
        out.append(dict(ar=t, emo='', en=en, fr=fr, root=root, meaning=d, theme='arud', unit=n))
    return out
