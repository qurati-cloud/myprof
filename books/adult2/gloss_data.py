"""Book 2 glossary data: every word of the units' vocabulary with its French translation and its theme (for the teacher's second ordering).
The Arabic, the emoji and the English come from adult2/data_*.py; FR adds (French, theme)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from adult2.data import U  # noqa: E402

FR = {
    # 1
    'اِسْتَيْقَظَ': ("s'est réveillé", 'verbs'), 'ذَهَبَ': ('est allé', 'verbs'), 'خَرَجَ': ('est sorti', 'verbs'),
    'رَجَعَ': ('est revenu', 'verbs'), 'شَرِبَ': ('a bu', 'verbs'), 'أَكَلَ': ('a mangé', 'verbs'), 'دَرَسَ': ('a étudié', 'verbs'),
    'عَمِلَ': ('a travaillé', 'verbs'), 'جَلَسَ': ("s'est assis", 'verbs'), 'لَعِبَ': ('a joué', 'verbs'),
    'أَمْسِ': ('hier', 'time'), 'صَبَاحًا': ('le matin', 'time'), 'مَسَاءً': ('le soir', 'time'),
    'مُهَنْدِسٌ': ('ingénieur', 'work'), 'مُمَرِّضَةٌ': ('infirmière', 'work'), 'تِلْمِيذَةٌ': ('élève (f)', 'school'),
    'جَامِعَةٌ': ('université', 'school'), 'شَرِكَةٌ': ('entreprise', 'work'), 'زَمِيلٌ': ('collègue', 'people'),
    # 2
    'رِحْلَةٌ': ('voyage, excursion', 'travel'), 'بَحْرٌ': ('mer', 'nature'), 'شَاطِئٌ': ('plage', 'nature'), 'جَبَلٌ': ('montagne', 'nature'),
    'عُطْلَةٌ': ('vacances, jour de congé', 'time'), 'شَمْسِيَّةٌ': ('parasol', 'things'), 'رَمْلٌ': ('sable', 'nature'),
    'صُورَةٌ': ('image, photo', 'things'), 'سَبَحَ': ('a nagé', 'verbs'), 'رَكِبَ': ('est monté, a pris (un véhicule)', 'verbs'),
    'وَصَلَ': ('est arrivé', 'verbs'), 'حَمَلَ': ('a porté', 'verbs'), 'رَسَمَ': ('a dessiné', 'verbs'), 'أَخَذَ': ('a pris', 'verbs'),
    'مَشَى': ('a marché', 'verbs'), 'نَامَ': ('a dormi', 'verbs'), 'الظُّهْرُ': ('midi', 'time'), 'سَعِيدٌ': ('heureux', 'adj'),
    # 3
    'مُحَاسِبٌ': ('comptable', 'work'), 'مُوَظَّفٌ': ('employé', 'work'), 'طَبَّاخٌ': ('cuisinier, chef', 'work'), 'نَادِلٌ': ('serveur', 'work'),
    'سَائِقٌ': ('chauffeur', 'work'), 'مُزَارِعٌ': ('agriculteur', 'work'), 'شُرْطِيٌّ': ('policier', 'work'), 'نَجَّارٌ': ('menuisier', 'work'),
    'مَصْنَعٌ': ('usine', 'work'), 'مَزْرَعَةٌ': ('ferme', 'work'), 'بَنْكٌ': ('banque', 'city'), 'رَاتِبٌ': ('salaire', 'work'),
    'إِعْلَانٌ': ('annonce', 'work'), 'يَزْرَعُ': ('plante, cultive', 'verbs'), 'يَطْبُخُ': ('cuisine', 'verbs'), 'يُسَاعِدُ': ('aide', 'verbs'),
    'يَبْدَأُ': ('commence', 'verbs'), 'مُخْتَلِفٌ': ('différent', 'adj'),
    # 4
    'غُرْفَةُ النَّوْمِ': ('chambre à coucher', 'home'), 'غُرْفَةُ الْجُلُوسِ': ('salon', 'home'), 'مَطْبَخٌ': ('cuisine', 'home'),
    'حَمَّامٌ': ('salle de bains', 'home'), 'أَرْضٌ': ('sol, terre', 'home'), 'صُحُونٌ': ('vaisselle', 'home'), 'مَلَابِسُ': ('vêtements', 'market'),
    'خِزَانَةٌ': ('armoire, placard', 'home'), 'ثَلَّاجَةٌ': ('réfrigérateur', 'home'), 'ضَيْفٌ': ('invité', 'people'),
    'نَظَّفَ': ('a nettoyé', 'verbs'), 'رَتَّبَ': ('a rangé', 'verbs'), 'غَسَلَ': ('a lavé', 'verbs'), 'فَتَحَ': ('a ouvert', 'verbs'),
    'أَغْلَقَ': ('a fermé', 'verbs'), 'وَضَعَ': ('a mis, a posé', 'verbs'), 'أَرْسَلَ': ('a envoyé', 'verbs'), 'مِنْ فَضْلِكَ': ("s'il te plaît", 'greet'),
    # 5
    'جَدٌّ': ('grand-père', 'people'), 'جَدَّةٌ': ('grand-mère', 'people'), 'عَمٌّ': ('oncle (frère du père)', 'people'),
    'عَمَّةٌ': ('tante (sœur du père)', 'people'), 'خَالٌ': ('oncle (frère de la mère)', 'people'), 'خَالَةٌ': ('tante (sœur de la mère)', 'people'),
    'تَوْأَمٌ': ('jumeau', 'people'), 'حَفِيدٌ': ('petit-enfant', 'people'), 'عُمْرٌ': ('âge', 'people'), 'سَنَةٌ': ('année', 'time'),
    'شَعْرٌ': ('cheveux', 'body'), 'عَيْنٌ': ('œil', 'body'), 'طَوِيلٌ': ('grand', 'adj'), 'قَصِيرٌ': ('petit, court', 'adj'),
    'يُشْبِهُ': ('ressemble à', 'verbs'), 'يَزُورُ': ('rend visite', 'verbs'), 'اِثْنَانِ — اِثْنَتَانِ': ('deux (m — f)', 'numbers'), 'مَعًا': ('ensemble', 'func'),
    # 6
    'مُحَاضَرَةٌ': ('cours magistral', 'school'), 'أُسْتَاذٌ': ('professeur (université)', 'school'), 'مُدَرِّسٌ': ('enseignant', 'school'),
    'كُلِّيَّةٌ': ('faculté', 'school'), 'قَاعَةٌ': ('salle', 'school'), 'اِمْتِحَانٌ': ('examen', 'school'), 'مُخْتَبَرٌ': ('laboratoire', 'school'),
    'طِبٌّ': ('médecine', 'school'), 'هَنْدَسَةٌ': ('ingénierie', 'school'), 'لُغَةٌ': ('langue', 'school'), 'بَحْثٌ': ('exposé, recherche', 'school'),
    'نَشِيطٌ': ('actif, travailleur', 'adj'), 'مُجْتَهِدٌ': ('appliqué', 'adj'), 'مَشْغُولٌ': ('occupé', 'adj'), 'يَشْرَحُ': ('explique', 'verbs'),
    'يَحْضُرُ': ('assiste à', 'verbs'), 'يَنْجَحُ': ('réussit', 'verbs'), 'بَلَدٌ — بُلْدَانٌ': ('pays', 'city'),
    # 7
    'سُوقٌ — أَسْوَاقٌ': ('marché', 'market'), 'بَائِعٌ — بَاعَةٌ': ('vendeur', 'market'), 'ثَوْبٌ — ثِيَابٌ': ('vêtement, robe', 'market'),
    'قَمِيصٌ — قُمْصَانٌ': ('chemise', 'market'), 'حِذَاءٌ — أَحْذِيَةٌ': ('chaussure', 'market'), 'لَوْنٌ — أَلْوَانٌ': ('couleur', 'market'),
    'ثَمَنٌ — أَثْمَانٌ': ('prix', 'market'), 'دُكَّانٌ — دَكَاكِينُ': ('boutique', 'market'), 'فَاكِهَةٌ — فَوَاكِهُ': ('fruit', 'food'),
    'كِيسٌ — أَكْيَاسٌ': ('sac', 'market'), 'مَقَاسٌ': ('taille, pointure', 'market'), 'نُقُودٌ': ('argent', 'market'), 'رَخِيصٌ': ('bon marché', 'adj'),
    'غَالٍ': ('cher', 'adj'), 'اِشْتَرَى': ('a acheté', 'verbs'), 'بَاعَ': ('a vendu', 'verbs'), 'دَفَعَ': ('a payé', 'verbs'), 'نَسِيَ': ('a oublié', 'verbs'),
    # 9
    'مَيْدَانٌ': ('place', 'city'), 'جِسْرٌ': ('pont', 'city'), 'نَهْرٌ': ('fleuve, rivière', 'nature'), 'مُتْحَفٌ': ('musée', 'city'),
    'بُرْجٌ': ('tour', 'city'), 'عِمَارَةٌ': ('immeuble', 'city'), 'مَسْرَحٌ': ('théâtre', 'city'), 'مَقْهًى': ('café', 'city'), 'حَيٌّ': ('quartier', 'city'),
    'جَارٌ — جِيرَانٌ': ('voisin', 'people'), 'سَائِحٌ — سُيَّاحٌ': ('touriste', 'people'), 'جَوْلَةٌ': ('visite, tour', 'travel'),
    'حَدِيثٌ': ('moderne', 'adj'), 'قَدِيمٌ': ('ancien, vieux', 'adj'), 'هَادِئٌ': ('calme', 'adj'), 'وَاسِعٌ': ('large, spacieux', 'adj'),
    'قَابَلَ — يُقَابِلُ': ('a rencontré', 'verbs'), 'زَارَ — يَزُورُ': ('a rendu visite', 'verbs'),
    # 10
    'حَافِلَةٌ': ('bus', 'travel'), 'قِطَارٌ': ('train', 'travel'), 'طَائِرَةٌ': ('avion', 'travel'), 'سَيَّارَةُ أُجْرَةٍ': ('taxi', 'travel'),
    'دَرَّاجَةٌ': ('vélo', 'travel'), 'مِتْرُو': ('métro', 'travel'), 'مَحَطَّةٌ': ('gare, station', 'travel'), 'مَطَارٌ': ('aéroport', 'travel'),
    'تَذْكِرَةٌ — تَذَاكِرُ': ('billet', 'travel'), 'رَاكِبٌ — رُكَّابٌ': ('passager', 'travel'), 'مُسَافِرٌ': ('voyageur', 'travel'),
    'سَافَرَ — يُسَافِرُ': ('a voyagé', 'verbs'), 'شَاهَدَ — يُشَاهِدُ': ('a regardé, a vu', 'verbs'), 'اِنْتَظَرَ — يَنْتَظِرُ': ('a attendu', 'verbs'),
    'تَأَخَّرَ': ('a été en retard', 'verbs'), 'ذَهَابٌ وَإِيَابٌ': ('aller-retour', 'travel'), 'سَرِيعٌ': ('rapide', 'adj'), 'مُرِيحٌ': ('confortable', 'adj'),
    # 11
    'مَرِيضٌ — مَرْضَى': ('malade, patient', 'body'), 'عِيَادَةٌ': ('cabinet médical', 'body'), 'مَوْعِدٌ': ('rendez-vous', 'time'),
    'دَوَاءٌ — أَدْوِيَةٌ': ('médicament', 'body'), 'وَصْفَةٌ': ('ordonnance', 'body'), 'حَرَارَةٌ': ('fièvre, température', 'body'),
    'زُكَامٌ': ('rhume', 'body'), 'صُدَاعٌ': ('mal de tête', 'body'), 'سُعَالٌ': ('toux', 'body'), 'أَلَمٌ': ('douleur', 'body'),
    'رَأْسٌ': ('tête', 'body'), 'صَدْرٌ': ('poitrine', 'body'), 'حَلْقٌ': ('gorge', 'body'), 'أَسْنَانٌ': ('dents', 'body'),
    'فَحَصَ — يَفْحَصُ': ('a examiné', 'verbs'), 'شَعَرَ — يَشْعُرُ': ('a ressenti', 'verbs'), 'رَاحَةٌ': ('repos', 'body'), 'شِفَاءٌ': ('guérison', 'body'),
    # 12
    'رَغِيفٌ — أَرْغِفَةٌ': ('pain (une miche)', 'food'), 'بَيْضَةٌ — بَيْضَاتٌ': ('œuf', 'food'), 'كُوبٌ — أَكْوَابٌ': ('tasse, verre', 'food'),
    'صَحْنٌ — صُحُونٌ': ('assiette', 'food'), 'عُلْبَةٌ — عُلَبٌ': ('boîte, conserve', 'food'), 'كِيلُو': ('kilo', 'numbers'), 'لِتْرٌ': ('litre', 'numbers'),
    'حَلِيبٌ': ('lait', 'food'), 'لَحْمٌ': ('viande', 'food'), 'دَجَاجَةٌ': ('poulet', 'food'), 'أَرُزٌّ': ('riz', 'food'), 'بَصَلٌ': ('oignon', 'food'),
    'مِلْحٌ': ('sel', 'food'), 'سِعْرٌ — أَسْعَارٌ': ('prix', 'market'), 'شَخْصٌ — أَشْخَاصٌ': ('personne', 'people'), 'وَجْبَةٌ': ('repas', 'food'),
    'حِسَابٌ': ("l'addition", 'market'), 'بَاقٍ': ('monnaie (rendue)', 'market'),
    # 13
    'أُسْبُوعٌ — أَسَابِيعُ': ('semaine', 'time'), 'الْأَحَدُ': ('dimanche', 'time'), 'الِاثْنَيْنِ': ('lundi', 'time'), 'الثُّلَاثَاءُ': ('mardi', 'time'),
    'الْأَرْبِعَاءُ': ('mercredi', 'time'), 'الْخَمِيسُ': ('jeudi', 'time'), 'الْجُمُعَةُ': ('vendredi', 'time'), 'السَّبْتُ': ('samedi', 'time'),
    'شَهْرٌ — شُهُورٌ': ('mois', 'time'), 'سَنَةٌ — سَنَوَاتٌ': ('année', 'time'), 'عِيدُ مِيلَادٍ': ('anniversaire', 'time'),
    'اِجْتِمَاعٌ': ('réunion', 'work'), 'حَفْلَةٌ': ('fête', 'time'), 'حَجَزَ — يَحْجِزُ': ('a réservé', 'verbs'),
    'نِهَايَةُ الْأُسْبُوعِ': ('week-end', 'time'), 'فَارِغٌ': ('libre', 'adj'),
    # 14
    'طَقْسٌ': ('temps (météo)', 'nature'), 'جَوٌّ': ('temps, air', 'nature'), 'شَمْسٌ': ('soleil', 'nature'), 'مَطَرٌ': ('pluie', 'nature'),
    'ثَلْجٌ': ('neige', 'nature'), 'رِيحٌ — رِيَاحٌ': ('vent', 'nature'), 'غَيْمٌ — غُيُومٌ': ('nuage', 'nature'), 'حَارٌّ': ('chaud', 'adj'),
    'بَارِدٌ': ('froid', 'adj'), 'دَافِئٌ': ('tiède, doux', 'adj'), 'الصَّيْفُ': ('été', 'time'), 'الشِّتَاءُ': ('hiver', 'time'),
    'الرَّبِيعُ': ('printemps', 'time'), 'الْخَرِيفُ': ('automne', 'time'), 'فُنْدُقٌ — فَنَادِقُ': ('hôtel', 'travel'),
    'جَبَلٌ — جِبَالٌ': ('montagne', 'nature'), 'مِعْطَفٌ — مَعَاطِفُ': ('manteau', 'market'),
    # 15
    'مُسْتَقْبَلٌ': ('avenir', 'time'), 'خُطَّةٌ — خُطَطٌ': ('projet, plan', 'work'), 'غَدًا': ('demain', 'time'),
    'بَعْدَ غَدٍ': ('après-demain', 'time'), 'الْأُسْبُوعُ الْقَادِمُ': ('la semaine prochaine', 'time'), 'السَّنَةُ الْقَادِمَةُ': ("l'année prochaine", 'time'),
    'حُلْمٌ — أَحْلَامٌ': ('rêve', 'work'), 'هَدَفٌ — أَهْدَافٌ': ('but, objectif', 'work'), 'شَهَادَةٌ': ('diplôme', 'school'),
    'وَظِيفَةٌ': ('emploi', 'work'), 'مَشْرُوعٌ': ('projet', 'work'), 'تَعَلَّمَ — يَتَعَلَّمُ': ('a appris', 'verbs'),
    'نَجَحَ — يَنْجَحُ': ('a réussi', 'verbs'), 'اِنْتَقَلَ — يَنْتَقِلُ': ("a déménagé, s'est installé", 'verbs'),
    'جَمَعَ — يَجْمَعُ': ('a rassemblé, a économisé', 'verbs'), 'بَحَثَ عَنْ': ('a cherché', 'verbs'), 'يَجِبُ أَنْ': ('il faut que', 'func'),
    'مُتَرْجِمٌ': ('traducteur', 'work'),
}

NAMES = [('سَامِي', 'm'), ('هُدَى', 'f'), ('يُوسُفُ', 'm'), ('مَرْيَمُ', 'f'), ('كَرِيمٌ', 'm'), ('نَادِيَةُ', 'f'), ('عُمَرُ', 'm'),
         ('لَيْلَى', 'f'), ('خَالِدٌ', 'm'), ('مُنَى', 'f')]
LATIN = {'سَامِي': 'Sami', 'هُدَى': 'Huda', 'يُوسُفُ': 'Yusuf', 'مَرْيَمُ': 'Maryam', 'كَرِيمٌ': 'Karim', 'نَادِيَةُ': 'Nadia', 'عُمَرُ': 'Umar',
         'لَيْلَى': 'Layla', 'خَالِدٌ': 'Khalid', 'مُنَى': 'Muna'}
AV = {'m': '👨', 'f': '👩'}


def raw_entries():
    """(arabic, emoji, english, french, theme, unit) in book order; glossary.build() dedupes and sorts them."""
    out = []
    for n in sorted(U):
        for w, emo, g in U[n]['vocab']:
            fr, th = FR[w]
            out.append((w, emo, g, fr, th, n))
    for w, s in NAMES:
        out.append((w, AV[s], f"{LATIN[w]} ({'man' if s == 'm' else 'woman'}'s name)",
                    f"{LATIN[w]} (prénom {'masculin' if s == 'm' else 'féminin'})", 'names', 0))
    return out
