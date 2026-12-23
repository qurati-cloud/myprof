"""Book 5 glossary: the terms of the matn and of the rhetoric lessons, each with its root, the definition given in the book
(in the manner of «مختار الصحاح»: short, by root), English and French, and its chapter (for the teacher's second ordering)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from adult5.data import N  # noqa: E402
from adult5.balagha import B  # noqa: E402

R = {
    'الْكَلَامُ': ('ك ل م', 'speech, a meaningful utterance', 'discours, énoncé'),
    'اللَّفْظُ': ('ل ف ظ', 'utterance', 'énonciation'),
    'الْمُرَكَّبُ': ('ر ك ب', 'compound', 'composé'),
    'الْمُفِيدُ': ('ف ي د', 'meaningful, complete', 'qui donne un sens complet'),
    'حَرْفُ الْمَعْنَى': ('ح ر ف', 'particle (word with a function)', 'particule'),
    'حَرْفُ الْمَبْنَى': ('ح ر ف', 'letter (building block of a word)', 'lettre constitutive'),
    'الْإِعْرَابُ': ('ع ر ب', 'case and mood inflection', 'flexion casuelle'),
    'الْعَامِلُ': ('ع م ل', 'governing word', 'régissant'),
    'الْإِعْرَابُ اللَّفْظِيُّ': ('ع ر ب', 'visible inflection', 'flexion apparente'),
    'الْإِعْرَابُ التَّقْدِيرِيُّ': ('ع ر ب', 'implied inflection', 'flexion virtuelle'),
    'التَّعَذُّرُ': ('ع ذ ر', 'impossibility (of a vowel on final alif)', 'impossibilité'),
    'الثِّقَلُ': ('ث ق ل', 'heaviness (of a vowel on final ya/waw)', 'lourdeur'),
    'الِاسْمُ الْمُفْرَدُ': ('ف ر د', 'singular noun', 'nom singulier'),
    'جَمْعُ التَّكْسِيرِ': ('ك س ر', 'broken plural', 'pluriel brisé'),
    'جَمْعُ الْمُؤَنَّثِ السَّالِمُ': ('س ل م', 'sound feminine plural', 'pluriel externe féminin'),
    'جَمْعُ الْمُذَكَّرِ السَّالِمُ': ('س ل م', 'sound masculine plural', 'pluriel externe masculin'),
    'الْمُثَنَّى': ('ث ن ي', 'dual', 'duel'),
    'الْأَفْعَالُ الْخَمْسَةُ': ('ف ع ل', 'the five verbs', 'les cinq verbes'),
    'الْحَمُ': ('ح م و', "husband's relative (one of the five nouns)", 'parent par alliance'),
    'الْمُنْصَرِفُ': ('ص ر ف', 'fully declinable noun', 'nom triptote'),
    'الْمَمْنُوعُ مِنَ الصَّرْفِ': ('ص ر ف', 'diptote', 'nom diptote'),
    'الصَّحِيحُ الْآخِرِ': ('ص ح ح', 'verb with a sound final letter', 'verbe à finale saine'),
    'الْمُعْتَلُّ الْآخِرِ': ('ع ل ل', 'verb with a weak final letter', 'verbe à finale faible'),
    'الْمُعْرَبَاتُ': ('ع ر ب', 'inflected words', 'mots fléchis'),
    'الْفِعْلُ الْمَاضِي': ('م ض ي', 'past verb', 'verbe accompli'),
    'الْفِعْلُ الْمُضَارِعُ': ('ض ر ع', 'present verb', 'verbe inaccompli'),
    'فِعْلُ الْأَمْرِ': ('أ م ر', 'imperative', 'impératif'),
    'أَنَيْتُ': ('أ ن ي', 'mnemonic for the prefixes of the present verb', 'mnémonique des préfixes'),
    'لَامُ الْجُحُودِ': ('ج ح د', 'lam of denial', 'lam de négation'),
    'فِعْلُ الشَّرْطِ وَجَوَابُهُ': ('ش ر ط', 'conditional verb and its answer', 'protase et apodose'),
    'الْمَرْفُوعَاتُ': ('ر ف ع', 'nominative positions', 'positions au nominatif'),
    'الْفَاعِلُ': ('ف ع ل', 'agent, subject', 'sujet agent'),
    'الظَّاهِرُ': ('ظ ه ر', 'explicit noun', 'nom apparent'),
    'الْمُضْمَرُ': ('ض م ر', 'pronoun', 'pronom'),
    'التَّابِعُ': ('ت ب ع', 'follower (agrees with what precedes)', 'apposé, dépendant'),
    'الْمَفْعُولُ الَّذِي لَمْ يُسَمَّ فَاعِلُهُ': ('س م و', 'deputy agent (subject of a passive verb)', 'sujet du passif'),
    'الْفِعْلُ الْمَبْنِيُّ لِلْمَجْهُولِ': ('ج ه ل', 'passive verb', 'verbe au passif'),
    'الْفِعْلُ الْمَبْنِيُّ لِلْمَعْلُومِ': ('ع ل م', 'active verb', "verbe à l'actif"),
    'الْمُبْتَدَأُ': ('ب د أ', 'subject (of a nominal sentence)', 'sujet de la phrase nominale'),
    'الْخَبَرُ': ('خ ب ر', 'predicate', 'prédicat'),
    'الْعَارِي عَنِ الْعَوَامِلِ اللَّفْظِيَّةِ': ('ع ر ي', 'free of any governing word', 'non régi'),
    'الْخَبَرُ الْمُفْرَدُ': ('ف ر د', 'single-word predicate', 'prédicat simple'),
    'شِبْهُ الْجُمْلَةِ': ('ش ب ه', 'semi-sentence (prepositional or adverbial phrase)', 'syntagme prépositionnel'),
    'النَّوَاسِخُ': ('ن س خ', 'annulling words (kana, inna, zanna)', 'transformateurs'),
    'الْأَفْعَالُ النَّاقِصَةُ': ('ن ق ص', 'incomplete verbs (kana and its sisters)', 'verbes incomplets'),
    'الْأَحْرُفُ الْمُشَبَّهَةُ بِالْفِعْلِ': ('ش ب ه', 'particles like verbs (inna and its sisters)', 'particules semblables au verbe'),
    'الِاسْتِدْرَاكُ': ('د ر ك', 'correction (lakinna)', 'restriction'),
    'التَّمَنِّي': ('م ن ي', 'wishing', 'souhait'),
    'التَّرَجِّي': ('ر ج و', 'hoping', 'espoir'),
    'التَّوَابِعُ': ('ت ب ع', 'followers', 'dépendants'),
    'النَّعْتُ': ('ن ع ت', 'adjective', 'adjectif épithète'),
    'الْمَعْرِفَةُ': ('ع ر ف', 'definite noun', 'nom défini'),
    'النَّكِرَةُ': ('ن ك ر', 'indefinite noun', 'nom indéfini'),
    'الِاسْمُ الْمُبْهَمُ': ('ب ه م', 'vague noun (demonstrative)', 'nom vague (démonstratif)'),
    'بَدَلُ الِاشْتِمَالِ': ('ش م ل', 'inclusive substitute', 'permutatif d’inclusion'),
    'الْمَنْصُوبَاتُ': ('ن ص ب', 'accusative positions', "positions à l'accusatif"),
    'الْمَفْعُولُ بِهِ': ('ف ع ل', 'direct object', "complément d'objet direct"),
    'الْمَصْدَرُ (الْمَفْعُولُ الْمُطْلَقُ)': ('ص د ر', 'verbal noun (absolute object)', 'complément absolu'),
    'الظَّرْفُ': ('ظ ر ف', 'adverb of time or place', 'complément circonstanciel'),
    'الضَّمِيرُ الْمُتَّصِلُ': ('و ص ل', 'attached pronoun', 'pronom affixe'),
    'الضَّمِيرُ الْمُنْفَصِلُ': ('ف ص ل', 'detached pronoun', 'pronom isolé'),
    'الْحَالُ': ('ح و ل', 'circumstantial accusative', "complément d'état"),
    'صَاحِبُ الْحَالِ': ('ص ح ب', 'owner of the state', "support du complément d'état"),
    'التَّمْيِيزُ': ('م ي ز', 'specification', 'spécificatif'),
    'الِاسْتِثْنَاءُ': ('ث ن ي', 'exception', 'exception'),
    'الْكَلَامُ التَّامُّ الْمُوجَبُ': ('و ج ب', 'complete affirmative statement', 'énoncé complet affirmatif'),
    'لَا النَّافِيَةُ لِلْجِنْسِ': ('ن ف ي', 'la of generic negation', 'la de négation absolue'),
    'الْمُنَادَى': ('ن د و', 'vocative', 'vocatif'),
    'الْمُفْرَدُ الْعَلَمُ': ('ع ل م', 'single proper noun', 'nom propre simple'),
    'النَّكِرَةُ الْمَقْصُودَةُ': ('ق ص د', 'intended indefinite', 'indéfini visé'),
    'الشَّبِيهُ بِالْمُضَافِ': ('ض ي ف', 'noun like an annexed noun', 'quasi-annexé'),
    'الْمَفْعُولُ مِنْ أَجْلِهِ': ('أ ج ل', 'object of purpose', 'complément de but'),
    'الْمَفْعُولُ مَعَهُ': ('ف ع ل', 'object of accompaniment', "complément d'accompagnement"),
    'الْمَخْفُوضَاتُ': ('خ ف ض', 'genitive positions', 'positions au génitif'),
    'الْإِضَافَةُ': ('ض ي ف', 'annexation (genitive construct)', "état construit"),
    'الْإِضَافَةُ بِمَعْنَى اللَّامِ': ('ض ي ف', 'annexation meaning “of / for”', 'annexion au sens de « à »'),
    'الْإِضَافَةُ بِمَعْنَى مِنْ': ('ض ي ف', 'annexation meaning “made of”', 'annexion au sens de « en »'),
    'وَاوُ رُبَّ': ('ر ب ب', 'waw meaning “many a”', 'waw au sens de « maint »'),
    'حُرُوفُ الْقَسَمِ': ('ق س م', 'particles of oath', 'particules de serment'),
}

# Rhetoric terms: (term, root, en, fr, unit, definition from the rhetoric lesson)
BAL = [
    ('الْبَلَاغَةُ', 'ب ل غ', 'rhetoric, eloquence', 'rhétorique', 1, 'مُطَابَقَةُ الْكَلَامِ لِمُقْتَضَى الْحَالِ مَعَ فَصَاحَتِهِ؛ وَلُغَةً: الْوُصُولُ.'),
    ('عِلْمُ الْمَعَانِي', 'ع ن ي', 'semantics of syntax', 'science des significations', 1, 'عِلْمٌ يُعْرَفُ بِهِ كَيْفَ يُطَابِقُ الْكَلَامُ الْحَالَ.'),
    ('عِلْمُ الْبَيَانِ', 'ب ي ن', 'figurative expression', 'science de l’expression', 11, 'إِيرَادُ الْمَعْنَى الْوَاحِدِ بِطُرُقٍ مُخْتَلِفَةٍ: تَشْبِيهٍ، أَوْ مَجَازٍ، أَوْ كِنَايَةٍ.'),
    ('عِلْمُ الْبَدِيعِ', 'ب د ع', 'embellishment', 'science des ornements', 13, 'عِلْمٌ يُعْرَفُ بِهِ وُجُوهُ تَحْسِينِ الْكَلَامِ بَعْدَ مُطَابَقَتِهِ لِمُقْتَضَى الْحَالِ.'),
    ('الْإِسْنَادُ', 'س ن د', 'predication', 'prédication', 2, 'ضَمُّ كَلِمَةٍ إِلَى أُخْرَى عَلَى وَجْهٍ يُفِيدُ الْحُكْمَ بِإِحْدَاهُمَا عَلَى الْأُخْرَى.'),
    ('الْمُسْنَدُ إِلَيْهِ', 'س ن د', 'the subject of the judgment', 'le sujet logique', 2, 'الْمَحْكُومُ عَلَيْهِ: الْفَاعِلُ، وَالْمُبْتَدَأُ، وَاسْمُ النَّاسِخِ.'),
    ('الْمُسْنَدُ', 'س ن د', 'the predicate of the judgment', 'le prédicat logique', 2, 'الْمَحْكُومُ بِهِ: الْفِعْلُ، وَالْخَبَرُ، وَخَبَرُ النَّاسِخِ.'),
    ('الْإِنْشَاءُ', 'ن ش أ', 'performative speech', 'énoncé performatif', 3, 'مَا لَا يَحْتَمِلُ الصِّدْقَ وَالْكَذِبَ لِذَاتِهِ.'),
    ('الْخَبَرُ (فِي الْبَلَاغَةِ)', 'خ ب ر', 'statement', 'énoncé assertif', 3, 'مَا يَحْتَمِلُ الصِّدْقَ وَالْكَذِبَ لِذَاتِهِ.'),
    ('الْخَبَرُ الْإِنْكَارِيُّ', 'ن ك ر', 'emphatic statement for a denier', 'énoncé pour un négateur', 5, 'مَا يُلْقَى لِلْمُنْكِرِ مُؤَكَّدًا بِمُؤَكِّدَيْنِ فَأَكْثَرَ.'),
    ('الْأَمْرُ', 'أ م ر', 'command', 'ordre', 7, 'طَلَبُ الْفِعْلِ عَلَى وَجْهِ الِاسْتِعْلَاءِ.'),
    ('النَّهْيُ', 'ن ه ي', 'prohibition', 'défense', 9, 'طَلَبُ الْكَفِّ عَنِ الْفِعْلِ عَلَى وَجْهِ الِاسْتِعْلَاءِ.'),
    ('الِاسْتِفْهَامُ', 'ف ه م', 'question', 'interrogation', 10, 'طَلَبُ الْعِلْمِ بِشَيْءٍ لَمْ يَكُنْ مَعْلُومًا.'),
    ('التَّشْبِيهُ', 'ش ب ه', 'simile', 'comparaison', 11, 'الدَّلَالَةُ عَلَى مُشَارَكَةِ أَمْرٍ لِأَمْرٍ فِي مَعْنًى بِأَدَاةٍ.'),
    ('التَّشْبِيهُ الْبَلِيغُ', 'ب ل غ', 'eloquent simile (no particle, no ground)', 'comparaison éloquente', 11, 'مَا حُذِفَتْ مِنْهُ الْأَدَاةُ وَوَجْهُ الشَّبَهِ.'),
    ('وَجْهُ الشَّبَهِ', 'و ج ه', 'ground of comparison', 'point de ressemblance', 11, 'الصِّفَةُ الْمُشْتَرَكَةُ بَيْنَ الْمُشَبَّهِ وَالْمُشَبَّهِ بِهِ.'),
    ('الْحَقِيقَةُ', 'ح ق ق', 'literal use', 'sens propre', 12, 'اللَّفْظُ الْمُسْتَعْمَلُ فِيمَا وُضِعَ لَهُ.'),
    ('الْمَجَازُ', 'ج و ز', 'figurative use', 'sens figuré', 12, 'اللَّفْظُ الْمُسْتَعْمَلُ فِي غَيْرِ مَا وُضِعَ لَهُ لِعَلَاقَةٍ مَعَ قَرِينَةٍ.'),
    ('الِاسْتِعَارَةُ', 'ع و ر', 'metaphor', 'métaphore', 12, 'مَجَازٌ عَلَاقَتُهُ الْمُشَابَهَةُ.'),
    ('الْمَجَازُ الْمُرْسَلُ', 'ر س ل', 'metonymy', 'métonymie', 12, 'مَجَازٌ عَلَاقَتُهُ غَيْرُ الْمُشَابَهَةِ.'),
    ('الطِّبَاقُ', 'ط ب ق', 'antithesis', 'antithèse', 13, 'الْجَمْعُ بَيْنَ الْمُتَقَابِلَيْنِ فِي الْجُمْلَةِ.'),
    ('الْمُقَابَلَةُ', 'ق ب ل', 'parallel antithesis', 'antithèse parallèle', 14, 'أَنْ يُؤْتَى بِمَعْنَيَيْنِ أَوْ أَكْثَرَ ثُمَّ بِمَا يُقَابِلُهَا عَلَى التَّرْتِيبِ.'),
    ('الْجِنَاسُ', 'ج ن س', 'paronomasia', 'paronomase', 15, 'تَشَابُهُ اللَّفْظَيْنِ فِي النُّطْقِ مَعَ اخْتِلَافِهِمَا فِي الْمَعْنَى.'),
]

THEME_OF = {1: 'n_kalam', 2: 'n_kalam', 3: 'n_kalam', 4: 'n_kalam', 5: 'n_fil', 6: 'n_raf', 7: 'n_raf', 9: 'n_raf', 10: 'n_raf',
            11: 'n_tabi', 12: 'n_nasb', 13: 'n_nasb', 14: 'n_nasb', 15: 'n_jarr'}


def raw_entries():
    out = []
    for n in sorted(N):
        for t, d in N[n]['terms']:
            root, en, fr = R[t]
            out.append(dict(ar=t, emo='', en=en, fr=fr, root=root, meaning=d, theme=THEME_OF[n], unit=n))
    for t, root, en, fr, n, d in BAL:
        assert n in B
        out.append(dict(ar=t, emo='', en=en, fr=fr, root=root, meaning=d, theme='balagha', unit=n))
    return out
