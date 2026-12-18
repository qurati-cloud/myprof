"""Book 1 glossary data: the letter keywords, the reading words of units 1–7, the phrase banks and the vocabulary of units 9–15,
with French translations and themes (for the teacher's second ordering). English comes from the book data, except for the
letter keywords (KW_EN)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from adult1.data import GROUPS, LETTERS, CONVO  # noqa: E402
from adult1.units_letters import words_for  # noqa: E402
from adult1.units_marks import SPECS  # noqa: E402
from adult1.sentences_data import S  # noqa: E402

KW_EN = {
    'بَابٌ': 'door', 'تُفَّاحَةٌ': 'apple', 'ثَعْلَبٌ': 'fox', 'جَمَلٌ': 'camel', 'حِصَانٌ': 'horse', 'خُبْزٌ': 'bread', 'دَجَاجَةٌ': 'hen',
    'ذُرَةٌ': 'corn', 'رَجُلٌ': 'man', 'زَرَافَةٌ': 'giraffe', 'سَمَكَةٌ': 'fish', 'شَمْسٌ': 'sun', 'صُنْدُوقٌ': 'box', 'ضِفْدَعٌ': 'frog',
    'طَائِرَةٌ': 'plane', 'ظَرْفٌ': 'envelope', 'عِنَبٌ': 'grapes', 'غَيْمَةٌ': 'cloud', 'فِيلٌ': 'elephant', 'قَمَرٌ': 'moon', 'كِتَابٌ': 'book',
    'لَيْمُونٌ': 'lemon', 'مَوْزٌ': 'bananas', 'نَحْلَةٌ': 'bee', 'هَاتِفٌ': 'phone', 'وَرْدَةٌ': 'rose', 'يَدٌ': 'hand', 'أَرْنَبٌ': 'rabbit',
}

# inflected forms whose base word is in the glossary already (my book, I wrote, my father...)
SKIP = {'كِتَابِي', 'بَابِي', 'قَلَمِي', 'بَيْتِي', 'سَاعَتِي', 'كَتَبْتُ', 'ذَهَبْتُ', 'أُحِبُّ', 'أَبِي', 'أُمِّي', 'أَخِي', 'أُخْتِي',
        'زَوْجِي', 'زَوْجَتِي', 'اِبْنِي', 'جَدِّي', 'جَدَّتِي', 'الْبَابُ', 'الْقَمَرُ', 'الْكِتَابُ', 'الْجَمَلُ', 'الْمَاءُ', 'الْعِنَبُ',
        'الشَّمْسُ', 'السُّوقُ', 'الدِّيكُ', 'التُّفَّاحُ'}

FR = {
    # letter keywords
    'بَابٌ': ('porte', 'home'), 'تُفَّاحَةٌ': ('pomme', 'food'), 'ثَعْلَبٌ': ('renard', 'animals'), 'جَمَلٌ': ('chameau', 'animals'),
    'حِصَانٌ': ('cheval', 'animals'), 'خُبْزٌ': ('pain', 'food'), 'دَجَاجَةٌ': ('poule', 'animals'), 'ذُرَةٌ': ('maïs', 'food'),
    'رَجُلٌ': ('homme', 'people'), 'زَرَافَةٌ': ('girafe', 'animals'), 'سَمَكَةٌ': ('poisson', 'animals'), 'شَمْسٌ': ('soleil', 'nature'),
    'صُنْدُوقٌ': ('boîte, caisse', 'things'), 'ضِفْدَعٌ': ('grenouille', 'animals'), 'طَائِرَةٌ': ('avion', 'travel'), 'ظَرْفٌ': ('enveloppe', 'things'),
    'عِنَبٌ': ('raisin', 'food'), 'غَيْمَةٌ': ('nuage', 'nature'), 'فِيلٌ': ('éléphant', 'animals'), 'قَمَرٌ': ('lune', 'nature'),
    'كِتَابٌ': ('livre', 'school'), 'لَيْمُونٌ': ('citron', 'food'), 'مَوْزٌ': ('bananes', 'food'), 'نَحْلَةٌ': ('abeille', 'animals'),
    'هَاتِفٌ': ('téléphone', 'things'), 'وَرْدَةٌ': ('rose', 'nature'), 'يَدٌ': ('main', 'body'), 'أَرْنَبٌ': ('lapin', 'animals'),
    # reading words, units 1–4
    'بَحَثَ': ('a cherché', 'verbs'), 'ثَبَتَ': ('est resté ferme', 'verbs'), 'حَدَثَ': ("s'est passé", 'verbs'), 'حَجَبَ': ('a caché', 'verbs'),
    'جَذَبَ': ('a attiré', 'verbs'), 'شَرَحَ': ('a expliqué', 'verbs'), 'سَبَحَ': ('a nagé', 'verbs'), 'صَبَرَ': ('a été patient', 'verbs'),
    'دَرَسَ': ('a étudié', 'verbs'), 'خَرَجَ': ('est sorti', 'verbs'), 'سَحَبَ': ('a tiré', 'verbs'), 'حَرَسَ': ('a gardé', 'verbs'),
    'صَرَخَ': ('a crié', 'verbs'), 'حَضَرَ': ('est venu', 'verbs'), 'حَصَدَ': ('a moissonné', 'verbs'), 'سَرَدَ': ('a raconté', 'verbs'),
    'كَتَبَ': ('a écrit', 'verbs'), 'فَتَحَ': ('a ouvert', 'verbs'), 'طَبَخَ': ('a cuisiné', 'verbs'), 'عَبَرَ': ('a traversé', 'verbs'),
    'قَطَعَ': ('a coupé', 'verbs'), 'كَسَرَ': ('a cassé', 'verbs'), 'عَرَفَ': ('a su, a connu', 'verbs'), 'قَفَزَ': ('a sauté', 'verbs'),
    'رَفَعَ': ('a soulevé', 'verbs'), 'دَفَعَ': ('a payé', 'verbs'), 'زَرَعَ': ('a planté', 'verbs'), 'طَرَقَ': ('a frappé (à la porte)', 'verbs'),
    'جَلَسَ': ("s'est assis", 'verbs'), 'ذَهَبَ': ('est allé', 'verbs'), 'أَكَلَ': ('a mangé', 'verbs'), 'أَخَذَ': ('a pris', 'verbs'),
    'دَخَلَ': ('est entré', 'verbs'), 'نَزَلَ': ('est descendu', 'verbs'), 'نَظَرَ': ('a regardé', 'verbs'), 'وَصَلَ': ('est arrivé', 'verbs'),
    'وَجَدَ': ('a trouvé', 'verbs'), 'وَضَعَ': ('a mis, a posé', 'verbs'), 'وَقَفَ': ('est resté debout', 'verbs'), 'حَمَلَ': ('a porté', 'verbs'),
    # phrase banks, units 1–7
    'مَرْحَبًا': ('bonjour, salut', 'greet'), 'أَهْلًا وَسَهْلًا': ('bienvenue', 'greet'), 'صَبَاحَ الْخَيْرِ': ('bonjour (le matin)', 'greet'),
    'مَسَاءَ الْخَيْرِ': ('bonsoir', 'greet'), 'كَيْفَ حَالُكَ؟': ('comment vas-tu ?', 'greet'), 'بِخَيْرٍ': ('bien', 'greet'),
    'شُكْرًا': ('merci', 'greet'), 'اِسْمِي...': ("je m'appelle...", 'greet'), 'مَعَ السَّلَامَةِ': ('au revoir', 'greet'),
    'وَاحِدٌ ١': ('un', 'numbers'), 'اِثْنَانِ ٢': ('deux', 'numbers'), 'ثَلَاثَةٌ ٣': ('trois', 'numbers'), 'أَرْبَعَةٌ ٤': ('quatre', 'numbers'),
    'خَمْسَةٌ ٥': ('cinq', 'numbers'), 'سِتَّةٌ ٦': ('six', 'numbers'), 'سَبْعَةٌ ٧': ('sept', 'numbers'), 'ثَمَانِيَةٌ ٨': ('huit', 'numbers'),
    'تِسْعَةٌ ٩': ('neuf', 'numbers'), 'عَشَرَةٌ ١٠': ('dix', 'numbers'), 'صِفْرٌ ٠': ('zéro', 'numbers'), 'كَمْ؟': ('combien ?', 'func'),
    'اِبْنَتِي': ('ma fille', 'people'), 'مَنْ هَذَا؟': ("qui est-ce ?", 'func'), 'عِنْدِي': ("j'ai", 'func'),
    'اِقْرَأْ': ('lis', 'school'), 'اُكْتُبْ': ('écris', 'school'), 'اِسْمَعْ': ('écoute', 'school'), 'اِجْلِسْ': ('assieds-toi', 'school'),
    'قُمْ': ('lève-toi', 'school'), 'كَرِّرْ': ('répète', 'school'), 'مِنْ فَضْلِكَ': ("s'il te plaît", 'greet'),
    'عَفْوًا': ('de rien / pardon', 'greet'), 'لَا أَفْهَمُ': ('je ne comprends pas', 'greet'), 'مَرَّةً أُخْرَى': ('encore une fois', 'greet'),
    'مُمْتَازٌ': ('excellent', 'adj'),
    'مَاءٌ': ('eau', 'food'), 'شَايٌ': ('thé', 'food'), 'قَهْوَةٌ': ('café', 'food'), 'حَلِيبٌ': ('lait', 'food'), 'عَصِيرٌ': ('jus', 'food'),
    'أَرُزٌّ': ('riz', 'food'), 'دَجَاجٌ': ('poulet', 'food'), 'سَمَكٌ': ('poisson', 'food'), 'بَيْضٌ': ('œufs', 'food'), 'جُبْنٌ': ('fromage', 'food'),
    'تُفَّاحٌ': ('pommes', 'food'),
    'يَوْمُ السَّبْتِ': ('samedi', 'time'), 'يَوْمُ الْأَحَدِ': ('dimanche', 'time'), 'يَوْمُ الِاثْنَيْنِ': ('lundi', 'time'),
    'يَوْمُ الثُّلَاثَاءِ': ('mardi', 'time'), 'يَوْمُ الْأَرْبِعَاءِ': ('mercredi', 'time'), 'يَوْمُ الْخَمِيسِ': ('jeudi', 'time'),
    'يَوْمُ الْجُمُعَةِ': ('vendredi', 'time'), 'الْيَوْمَ': ("aujourd'hui", 'time'), 'أَمْسِ': ('hier', 'time'), 'غَدًا': ('demain', 'time'),
    'صَبَاحًا': ('le matin', 'time'), 'مَسَاءً': ('le soir', 'time'),
    'بِكَمْ؟': ('combien ? (prix)', 'market'), 'غَالٍ': ('cher', 'adj'), 'رَخِيصٌ': ('bon marché', 'adj'), 'أُرِيدُ': ('je veux', 'verbs'),
    'قَمِيصٌ': ('chemise', 'market'), 'حِذَاءٌ': ('chaussure', 'market'), 'كِيلُو': ('kilo', 'numbers'), 'الْحِسَابُ': ("l'addition", 'market'),
    'تَفَضَّلْ': ('tenez, voilà', 'greet'), 'شَيْءٌ آخَرُ': ('autre chose', 'market'),
    # reading words, units 5–7
    'شَرِبَ': ('a bu', 'verbs'), 'سَمِعَ': ('a entendu', 'verbs'), 'فَهِمَ': ('a compris', 'verbs'), 'لَعِبَ': ('a joué', 'verbs'),
    'رَكِبَ': ('est monté (à vélo, en voiture)', 'verbs'), 'ضَحِكَ': ('a ri', 'verbs'), 'عَمِلَ': ('a travaillé', 'verbs'),
    'فَرِحَ': ('a été content', 'verbs'), 'حَزِنَ': ('a été triste', 'verbs'), 'لَبِسَ': ('a mis (un vêtement)', 'verbs'),
    'تَعِبَ': ("s'est fatigué", 'verbs'), 'صَعِدَ': ('est monté', 'verbs'), 'كُتِبَ': ('a été écrit', 'verbs'), 'فُتِحَ': ('a été ouvert', 'verbs'),
    'أُخِذَ': ('a été pris', 'verbs'), 'غُسِلَ': ('a été lavé', 'verbs'), 'رُسِمَ': ('a été dessiné', 'verbs'), 'طُبِخَ': ('a été cuisiné', 'verbs'),
    'أُكِلَ': ('a été mangé', 'verbs'), 'كَبُرَ': ('a grandi', 'verbs'), 'صَغُرَ': ('est devenu petit', 'verbs'), 'قَرُبَ': ("s'est approché", 'verbs'),
    'بَعُدَ': ('était loin', 'verbs'), 'حَسُنَ': ('est devenu bon', 'verbs'),
    'يَكْتُبُ': ('écrit', 'verbs'), 'يَذْهَبُ': ('va', 'verbs'), 'يَجْلِسُ': ("s'assoit", 'verbs'), 'يَشْرَبُ': ('boit', 'verbs'),
    'يَسْمَعُ': ('entend', 'verbs'), 'يَفْتَحُ': ('ouvre', 'verbs'), 'يَلْعَبُ': ('joue', 'verbs'), 'يَعْمَلُ': ('travaille', 'verbs'),
    'يَسْكُنُ': ('habite', 'verbs'), 'يَدْرُسُ': ('étudie', 'verbs'),
    'مِنْ': ('de (provenance)', 'func'), 'هَلْ': ('est-ce que (question)', 'func'), 'لَمْ': ('ne… pas (au passé)', 'func'), 'كَمْ': ('combien', 'func'),
    'نَامَ': ('a dormi', 'verbs'), 'قَالَ': ('a dit', 'verbs'), 'زَارَ': ('a rendu visite', 'verbs'), 'طَارَ': ('a volé (dans les airs)', 'verbs'),
    'بَاعَ': ('a vendu', 'verbs'), 'سَافَرَ': ('a voyagé', 'verbs'), 'نَادَى': ('a appelé', 'verbs'), 'جَارِي': ('mon voisin', 'people'),
    'حَالِي': ('mon état', 'greet'), 'يَقُولُ': ('dit', 'verbs'), 'يَزُورُ': ('rend visite', 'verbs'), 'يَطِيرُ': ('vole', 'verbs'),
    'يَبِيعُ': ('vend', 'verbs'), 'أَعِيشُ': ('je vis', 'verbs'), 'يَقُومُ': ('se lève', 'verbs'), 'فِي': ('dans', 'func'),
    'عِيدِي': ('ma fête', 'time'), 'قَلَمٌ': ('stylo', 'school'), 'بَيْتٌ': ('maison', 'home'), 'وَلَدٌ': ('garçon', 'people'),
    'طَالِبٌ': ('étudiant', 'school'), 'طَبِيبٌ': ('médecin', 'work'), 'كَبِيرٌ': ('grand', 'adj'), 'صَغِيرٌ': ('petit', 'adj'),
    'جَدِيدٌ': ('nouveau', 'adj'), 'جَمِيلٌ': ('beau', 'adj'), 'سُوقٌ': ('marché', 'market'), 'دِيكٌ': ('coq', 'animals'),
    'بَحْرٌ': ('mer', 'nature'), 'صَدِيقٌ': ('ami', 'people'),
    'مُعَلِّمٌ': ('enseignant', 'school'), 'سُكَّرٌ': ('sucre', 'food'), 'رُمَّانٌ': ('grenade (fruit)', 'food'), 'يُحِبُّ': ('aime', 'verbs'),
    'كَرَّرَ': ('a répété', 'verbs'), 'عَلَّمَ': ('a enseigné', 'verbs'), 'حَمَّامٌ': ('salle de bains', 'home'), 'صَفٌّ': ('classe', 'school'),
    'النُّورُ': ('la lumière', 'nature'), 'اللَّيْلُ': ('la nuit', 'time'), 'مَدْرَسَةٌ': ('école', 'school'), 'سَيَّارَةٌ': ('voiture', 'travel'),
    'غُرْفَةٌ': ('chambre, pièce', 'home'), 'مَدِينَةٌ': ('ville', 'city'), 'طَالِبَةٌ': ('étudiante', 'school'), 'مُعَلِّمَةٌ': ('enseignante', 'school'),
    'شَجَرَةٌ': ('arbre', 'nature'), 'وَرَقَةٌ': ('feuille (de papier)', 'things'), 'سَاعَةٌ': ('montre', 'things'), 'بَطَّةٌ': ('canard', 'animals'),
    'قِطَّةٌ': ('chat', 'animals'), 'حَقِيبَةٌ': ('sac', 'things'),
    # units 9–15
    'نَافِذَةٌ': ('fenêtre', 'home'), 'مَكْتَبٌ': ('bureau', 'home'), 'كُرْسِيٌّ': ('chaise', 'home'), 'سَرِيرٌ': ('lit', 'home'),
    'مِفْتَاحٌ': ('clé', 'things'), 'دَفْتَرٌ': ('cahier', 'school'), 'طَبِيبَةٌ': ('médecin (f)', 'work'), 'مُهَنْدِسٌ': ('ingénieur', 'work'),
    'نَعَمْ': ('oui', 'greet'), 'لَا': ('non', 'greet'),
    'شَارِعٌ': ('rue', 'city'), 'مَطْعَمٌ': ('restaurant', 'city'), 'حَدِيقَةٌ': ('jardin, parc', 'city'), 'صَيْدَلِيَّةٌ': ('pharmacie', 'city'),
    'مَكْتَبَةٌ': ('bibliothèque', 'city'), 'مُسْتَشْفًى': ('hôpital', 'city'), 'مَحَطَّةٌ': ('gare, station', 'travel'), 'قَرِيبٌ': ('proche', 'adj'),
    'بَعِيدٌ': ('loin', 'adj'), 'مَفْتُوحٌ': ('ouvert', 'adj'), 'مُغْلَقٌ': ('fermé', 'adj'), 'نَظِيفٌ': ('propre', 'adj'),
    'مُزْدَحِمٌ': ('bondé', 'adj'), 'طَوِيلٌ': ('long', 'adj'),
    'عَلَى': ('sur', 'func'), 'تَحْتَ': ('sous', 'func'), 'فَوْقَ': ('au-dessus de', 'func'), 'أَمَامَ': ('devant', 'func'), 'خَلْفَ': ('derrière', 'func'),
    'بِجَانِبِ': ('à côté de', 'func'), 'بَيْنَ': ('entre', 'func'), 'طَاوِلَةٌ': ('table', 'home'), 'مَطْبَخٌ': ('cuisine', 'home'),
    'غُرْفَةُ النَّوْمِ': ('chambre à coucher', 'home'), 'بَلَدٌ': ('pays', 'city'), 'فُنْدُقٌ': ('hôtel', 'travel'), 'بَنْكٌ': ('banque', 'city'),
    'أُسْرَةٌ': ('famille', 'people'), 'أَبٌ': ('père', 'people'), 'أُمٌّ': ('mère', 'people'), 'أَخٌ': ('frère', 'people'), 'أُخْتٌ': ('sœur', 'people'),
    'اِبْنٌ': ('fils', 'people'), 'بِنْتٌ': ('fille', 'people'), 'جَدٌّ': ('grand-père', 'people'), 'جَدَّةٌ': ('grand-mère', 'people'),
    'زَوْجٌ': ('mari', 'people'), 'زَوْجَةٌ': ('épouse', 'people'), 'صُورَةٌ': ('image, photo', 'things'), 'اِسْمٌ': ('nom', 'people'),
    'نَحْنُ': ('nous', 'func'),
    'قَدِيمٌ': ('ancien, vieux', 'adj'), 'وَاسِعٌ': ('spacieux', 'adj'), 'ضَيِّقٌ': ('étroit', 'adj'), 'هَادِئٌ': ('calme', 'adj'),
    'شَقَّةٌ': ('appartement', 'home'), 'لَوْنٌ': ('couleur', 'colors'), 'أَحْمَرُ': ('rouge', 'colors'), 'أَزْرَقُ': ('bleu', 'colors'),
    'أَخْضَرُ': ('vert', 'colors'), 'أَصْفَرُ': ('jaune', 'colors'), 'أَبْيَضُ': ('blanc', 'colors'), 'أَسْوَدُ': ('noir', 'colors'),
    'حَمْرَاءُ': ('rouge (f)', 'colors'), 'بَيْضَاءُ': ('blanche', 'colors'), 'سَوْدَاءُ': ('noire', 'colors'),
    'يَسْتَيْقِظُ': ('se réveille', 'verbs'), 'يَنَامُ': ('dort', 'verbs'), 'يَأْكُلُ': ('mange', 'verbs'), 'يَرْجِعُ': ('revient', 'verbs'),
    'السَّاعَةُ': ("l'heure, l'horloge", 'time'), 'النِّصْفُ': ('la demie', 'time'), 'الرُّبْعُ': ('le quart', 'time'),
    'مَتَى؟': ('quand ?', 'func'), 'نَادِلٌ': ('serveur', 'work'),
    'اِسْتِمَارَةٌ': ('formulaire', 'work'), 'الِاسْمُ الْكَامِلُ': ('nom complet', 'people'), 'الْجِنْسِيَّةُ': ('nationalité', 'people'),
    'الْعُنْوَانُ': ('adresse', 'people'), 'رَقْمُ الْهَاتِفِ': ('numéro de téléphone', 'people'), 'تَارِيخُ الْمِيلَادِ': ('date de naissance', 'people'),
    'الْبَرِيدُ الْإِلِكْتُرُونِيُّ': ('courriel', 'people'), 'الْمِهْنَةُ': ('profession', 'work'), 'مُتَزَوِّجٌ': ('marié', 'people'),
    'أَعْزَبُ': ('célibataire', 'people'), 'لِي': ("j'ai (famille)", 'func'), 'مَعِي': ('avec moi', 'func'), 'لَا أَعْرِفُ': ('je ne sais pas', 'greet'),
    'تَوْقِيعٌ': ('signature', 'things'), 'لُغَةٌ': ('langue', 'school'),
}

NAMES = [('سَامِي', 'Sami', 'm'), ('لَيْلَى', 'Layla', 'f'), ('أَحْمَدُ', 'Ahmad', 'm'), ('مُنَى', 'Muna', 'f'), ('كَرِيمٌ', 'Karim', 'm'),
         ('هُدَى', 'Huda', 'f'), ('سَلْمَى', 'Salma', 'f'), ('عُمَرُ', 'Umar', 'm'), ('سَامِرٌ', 'Samer', 'm'), ('رَامِي', 'Rami', 'm'),
         ('نَادِيَةُ', 'Nadia', 'f'), ('يُوسُفُ', 'Yusuf', 'm'), ('مَرْيَمُ', 'Maryam', 'f'), ('خَالِدٌ', 'Khalid', 'm')]


def raw_entries():
    """(arabic, emoji, english, french, theme, unit) in book order; glossary.build() dedupes and sorts them."""
    out = []

    def add(w, emo, g, unit):
        if w in SKIP:
            return
        fr, th = FR[w]
        out.append((w, emo, g or KW_EN[w], fr, th, unit))

    for no in range(1, 5):
        for l in GROUPS[no - 1]:
            _name, kw, emo = LETTERS[l]
            add(kw, emo, '', no)
        fresh, allw = words_for(no)
        for w, emo, g in (fresh if len(fresh) >= 4 else allw)[:12]:
            add(w, emo, g, no)
        for w, emo, g in CONVO[no]['phrases']:
            add(w, emo, g, no)
    for no in (5, 6, 7):
        for part in SPECS[no]['parts']:
            for w, emo, g in part['words']:
                add(w, emo, g, no)
        for w, emo, g in CONVO[no]['phrases']:
            add(w, emo, g, no)
    for n in range(9, 16):
        for w, emo, g in S[n]['vocab']:
            add(w, emo, g, n)
    for w, lat, s in NAMES:
        out.append((w, '👨' if s == 'm' else '👩', f"{lat} ({'man' if s == 'm' else 'woman'}'s name)",
                    f"{lat} (prénom {'masculin' if s == 'm' else 'féminin'})", 'names', 0))
    return out
