"""Short texts for translation, per unit, taken from the unit's own reading text so the answer is the book's Arabic.

TO_AR: (Arabic answer, English, French): the learner reads English or French (their choice) and writes Arabic.
FROM_AR: (Arabic, English, French): the learner writes the meaning in English or French; the key gives both.
"""

TR = {
    # ---------------------------------------------------------------- Book 1 (units 9–15)
    (1, 9): dict(
        to_ar=[('هَذَا بَابٌ، وَتِلْكَ نَافِذَةٌ.', 'This is a door, and that is a window.', 'Ceci est une porte, et cela est une fenêtre.'),
               ('هَذَا مُعَلِّمٌ، وَهَذِهِ طَالِبَةٌ.', 'This is a teacher, and this is a student.', 'Voici un enseignant, et voici une étudiante.')],
        from_ar=[('مَا هَذَا؟ هَذَا مَكْتَبٌ.', 'What is this? This is a desk.', 'Qu’est-ce que c’est ? C’est un bureau.'),
                 ('وَمَا ذَلِكَ؟ ذَلِكَ كُرْسِيٌّ.', 'And what is that? That is a chair.', 'Et qu’est-ce que c’est, là-bas ? C’est une chaise.')]),
    (1, 10): dict(
        to_ar=[('الْمَدِينَةُ كَبِيرَةٌ وَجَمِيلَةٌ.', 'The city is big and beautiful.', 'La ville est grande et belle.'),
               ('الْمَدْرَسَةُ قَرِيبَةٌ.', 'The school is near.', 'L’école est proche.')],
        from_ar=[('الشَّارِعُ مُزْدَحِمٌ.', 'The street is crowded.', 'La rue est bondée.'),
                 ('الْحَدِيقَةُ نَظِيفَةٌ، وَالْمَطْعَمُ مَفْتُوحٌ.', 'The garden is clean, and the restaurant is open.', 'Le jardin est propre, et le restaurant est ouvert.')]),
    (1, 11): dict(
        to_ar=[('الْمِفْتَاحُ فِي الْبَابِ.', 'The key is in the door.', 'La clé est dans la porte.'),
               ('الْمَطْبَخُ بِجَانِبِ الْغُرْفَةِ.', 'The kitchen is next to the room.', 'La cuisine est à côté de la chambre.')],
        from_ar=[('هَلِ الْمِفْتَاحُ فِي الْحَقِيبَةِ؟ لَا.', 'Is the key in the bag? No.', 'La clé est-elle dans le sac ? Non.'),
                 ('الْحَمَّامُ أَمَامَ الْمَطْبَخِ.', 'The bathroom is in front of the kitchen.', 'La salle de bain est devant la cuisine.')]),
    (1, 12): dict(
        to_ar=[('هَذِهِ صُورَةُ أُسْرَتِي.', 'This is a picture of my family.', 'Voici une photo de ma famille.'),
               ('هَذَا أَخِي، وَهَذِهِ أُخْتِي.', 'This is my brother, and this is my sister.', 'Voici mon frère, et voici ma sœur.')],
        from_ar=[('هَذَا أَبِي، وَهُوَ طَبِيبٌ.', 'This is my father; he is a doctor.', 'Voici mon père ; il est médecin.'),
                 ('وَهَذِهِ أُمِّي، وَهِيَ مُعَلِّمَةٌ.', 'And this is my mother; she is a teacher.', 'Et voici ma mère ; elle est enseignante.')]),
    (1, 13): dict(
        to_ar=[('أَسْكُنُ فِي بَيْتٍ جَدِيدٍ.', 'I live in a new house.', 'J’habite dans une maison neuve.'),
               ('غُرْفَتِي صَغِيرَةٌ، لَكِنَّهَا جَمِيلَةٌ.', 'My room is small, but it is beautiful.', 'Ma chambre est petite, mais elle est belle.')],
        from_ar=[('الْبَيْتُ كَبِيرٌ، وَفِيهِ ثَلَاثُ غُرَفٍ.', 'The house is big, and it has three rooms.', 'La maison est grande, et elle a trois pièces.'),
                 ('أُحِبُّ بَيْتِي الْجَدِيدَ.', 'I love my new house.', 'J’aime ma nouvelle maison.')]),
    (1, 14): dict(
        to_ar=[('أَشْرَبُ الشَّايَ، وَآكُلُ الْخُبْزَ وَالْجُبْنَ.', 'I drink tea, and I eat bread and cheese.', 'Je bois du thé, et je mange du pain et du fromage.'),
               ('أَعْمَلُ فِي مَكْتَبٍ كَبِيرٍ.', 'I work in a big office.', 'Je travaille dans un grand bureau.')],
        from_ar=[('أَسْتَيْقِظُ فِي السَّاعَةِ السَّادِسَةِ صَبَاحًا.', 'I wake up at six in the morning.', 'Je me réveille à six heures du matin.'),
                 ('فِي الْمَسَاءِ أَدْرُسُ الْعَرَبِيَّةَ.', 'In the evening I study Arabic.', 'Le soir, j’étudie l’arabe.')]),
    (1, 15): dict(
        to_ar=[('أَحْمَدُ فِي الْبَنْكِ.', 'Ahmad is at the bank.', 'Ahmad est à la banque.'),
               ('عِنْدَهُ سَيَّارَةٌ صَغِيرَةٌ.', 'He has a small car.', 'Il a une petite voiture.')],
        from_ar=[('يَكْتُبُ أَحْمَدُ اسْمَهُ الْكَامِلَ وَعُنْوَانَهُ.', 'Ahmad writes his full name and his address.', 'Ahmad écrit son nom complet et son adresse.'),
                 ('أَحْمَدُ مُتَزَوِّجٌ، وَلَهُ بِنْتٌ وَاحِدَةٌ.', 'Ahmad is married, and he has one daughter.', 'Ahmad est marié, et il a une fille.')]),
    # ---------------------------------------------------------------- Book 2
    (2, 1): dict(
        to_ar=[('أَنَا مُهَنْدِسٌ فِي شَرِكَةٍ كَبِيرَةٍ.', 'I am an engineer in a big company.', 'Je suis ingénieur dans une grande entreprise.'),
               ('نَحْنُ أُسْرَةٌ صَغِيرَةٌ.', 'We are a small family.', 'Nous sommes une petite famille.')],
        from_ar=[('هَذِهِ زَوْجَتِي هُدَى، هِيَ مُمَرِّضَةٌ.', 'This is my wife Huda; she is a nurse.', 'Voici ma femme Houda ; elle est infirmière.'),
                 ('يُوسُفُ طَالِبٌ فِي الْجَامِعَةِ.', 'Yusuf is a student at the university.', 'Youssef est étudiant à l’université.')]),
    (2, 2): dict(
        to_ar=[('ذَهَبَتِ الْأُسْرَةُ فِي رِحْلَةٍ إِلَى الْبَحْرِ.', 'The family went on a trip to the sea.', 'La famille est partie en sortie à la mer.'),
               ('سَبَحَ يُوسُفُ فِي الْبَحْرِ.', 'Yusuf swam in the sea.', 'Youssef a nagé dans la mer.')],
        from_ar=[('رَكِبُوا السَّيَّارَةَ صَبَاحًا، وَوَصَلُوا بَعْدَ سَاعَةٍ.', 'They took the car in the morning and arrived an hour later.', 'Ils ont pris la voiture le matin et sont arrivés une heure après.'),
                 ('جَلَسَ سَامِي تَحْتَ الشَّمْسِيَّةِ، وَشَرِبَ الشَّايَ.', 'Sami sat under the umbrella and drank tea.', 'Sami s’est assis sous le parasol et a bu du thé.')]),
    (2, 3): dict(
        to_ar=[('لِسَامِي أَصْدِقَاءُ كَثِيرُونَ.', 'Sami has many friends.', 'Sami a beaucoup d’amis.'),
               ('نَادِيَةُ تَعْمَلُ فِي بَنْكٍ قَرِيبٍ.', 'Nadia works in a nearby bank.', 'Nadia travaille dans une banque proche.')],
        from_ar=[('كَرِيمٌ يَعْمَلُ فِي مَصْنَعِ سَيَّارَاتٍ.', 'Karim works in a car factory.', 'Karim travaille dans une usine de voitures.'),
                 ('يَعْمَلُونَ فِي أَعْمَالٍ مُخْتَلِفَةٍ.', 'They work in different jobs.', 'Ils font des métiers différents.')]),
    (2, 4): dict(
        to_ar=[('يَا يُوسُفُ، نَظِّفْ غُرْفَةَ الْجُلُوسِ.', 'Yusuf, clean the living room.', 'Youssef, nettoie le salon.'),
               ('يَا مَرْيَمُ، رَتِّبِي غُرْفَتَكِ.', 'Maryam, tidy your room.', 'Maryam, range ta chambre.')],
        from_ar=[('اِفْتَحِ النَّوَافِذَ.', 'Open the windows.', 'Ouvre les fenêtres.'),
                 ('ضَعِي مَلَابِسَكِ فِي الْخِزَانَةِ.', 'Put your clothes in the wardrobe.', 'Mets tes vêtements dans l’armoire.')]),
    (2, 5): dict(
        to_ar=[('لِهُدَى أَخَوَانِ وَأُخْتَانِ.', 'Huda has two brothers and two sisters.', 'Houda a deux frères et deux sœurs.'),
               ('هُمَا طَالِبَانِ فِي الْجَامِعَةِ.', 'They are two students at the university.', 'Ce sont deux étudiants à l’université.')],
        from_ar=[('الْأَخَوَانِ تَوْأَمَانِ.', 'The two brothers are twins.', 'Les deux frères sont jumeaux.'),
                 ('سَلْوَى مُعَلِّمَةٌ، وَرِيمُ طَبِيبَةٌ.', 'Salwa is a teacher, and Rim is a doctor.', 'Salwa est enseignante, et Rim est médecin.')]),
    (2, 6): dict(
        to_ar=[('يَدْرُسُ يُوسُفُ الْهَنْدَسَةَ فِي الْجَامِعَةِ.', 'Yusuf studies engineering at the university.', 'Youssef étudie l’ingénierie à l’université.'),
               ('الْمُدَرِّسُونَ يُسَاعِدُونَ الطُّلَّابَ.', 'The teachers help the students.', 'Les enseignants aident les étudiants.')],
        from_ar=[('فِي كُلِّيَّتِهِ طُلَّابٌ مِنْ بُلْدَانٍ مُخْتَلِفَةٍ.', 'In his college there are students from different countries.', 'Dans sa faculté, il y a des étudiants de différents pays.'),
                 ('يَشْرَحُونَ الدُّرُوسَ جَيِّدًا.', 'They explain the lessons well.', 'Ils expliquent bien les leçons.')]),
    (2, 7): dict(
        to_ar=[('فِي مَدِينَتِنَا أَسْوَاقٌ كَثِيرَةٌ.', 'In our city there are many markets.', 'Dans notre ville, il y a beaucoup de marchés.'),
               ('اِشْتَرَتْ مَرْيَمُ أَقْلَامًا وَدَفَاتِرَ.', 'Maryam bought pens and notebooks.', 'Maryam a acheté des stylos et des cahiers.')],
        from_ar=[('ذَهَبَتْ هُدَى إِلَى السُّوقِ يَوْمَ السَّبْتِ.', 'Huda went to the market on Saturday.', 'Houda est allée au marché samedi.'),
                 ('اِشْتَرَتْ هُدَى فَوَاكِهَ وَخُضَارًا.', 'Huda bought fruit and vegetables.', 'Houda a acheté des fruits et des légumes.')]),
    (2, 9): dict(
        to_ar=[('أَخَذَهُمَا سَامِي فِي جَوْلَةٍ فِي الْمَدِينَةِ.', 'Sami took them on a tour of the city.', 'Sami les a emmenés visiter la ville.'),
               ('هَذَانِ بُرْجَانِ حَدِيثَانِ.', 'These are two modern towers.', 'Ce sont deux tours modernes.')],
        from_ar=[('هَاتَانِ عِمَارَتَانِ قَدِيمَتَانِ.', 'These are two old buildings.', 'Ce sont deux vieux immeubles.'),
                 ('ذَلِكَ هُوَ الْجِسْرُ الَّذِي عَلَى النَّهْرِ.', 'That is the bridge over the river.', 'C’est le pont qui est sur le fleuve.')]),
    (2, 10): dict(
        to_ar=[('يَرْكَبُ سَامِي الْمِتْرُو كُلَّ صَبَاحٍ.', 'Sami takes the metro every morning.', 'Sami prend le métro chaque matin.'),
               ('الْمِتْرُو سَرِيعٌ وَمُرِيحٌ.', 'The metro is fast and comfortable.', 'Le métro est rapide et confortable.')],
        from_ar=[('الشَّوَارِعُ مُزْدَحِمَةٌ.', 'The streets are crowded.', 'Les rues sont bondées.'),
                 ('يَذْهَبُونَ إِلَى أَعْمَالِهِمْ بِطُرُقٍ مُخْتَلِفَةٍ.', 'They go to their work in different ways.', 'Ils vont au travail de différentes façons.')]),
    (2, 11): dict(
        to_ar=[('شَعَرَ سَامِي بِصُدَاعٍ وَحَرَارَةٍ.', 'Sami felt a headache and a fever.', 'Sami a eu mal à la tête et de la fièvre.'),
               ('أَخَذَتْ هُدَى مَوْعِدًا.', 'Huda made an appointment.', 'Houda a pris un rendez-vous.')],
        from_ar=[('فَحَصَ الطَّبِيبُ رَأْسَهُ وَصَدْرَهُ.', 'The doctor examined his head and chest.', 'Le médecin a examiné sa tête et sa poitrine.'),
                 ('قَاسَ الطَّبِيبُ حَرَارَتَهُ.', 'The doctor took his temperature.', 'Le médecin a pris sa température.')]),
    (2, 12): dict(
        to_ar=[('دَعَتْ هُدَى خَمْسَةَ ضُيُوفٍ إِلَى الْعَشَاءِ.', 'Huda invited five guests to dinner.', 'Houda a invité cinq invités à dîner.'),
               ('ذَهَبَتْ إِلَى السُّوقِ مَعَ سَامِي.', 'She went to the market with Sami.', 'Elle est allée au marché avec Sami.')],
        from_ar=[('فِي الصَّبَاحِ كَتَبَتْ قَائِمَةً.', 'In the morning she wrote a list.', 'Le matin, elle a écrit une liste.'),
                 ('اِشْتَرَيَا دَجَاجَتَيْنِ وَعَشْرَ بَيْضَاتٍ.', 'They bought two chickens and ten eggs.', 'Ils ont acheté deux poulets et dix œufs.')]),
    (2, 13): dict(
        to_ar=[('هَذَا الْأُسْبُوعُ مَشْغُولٌ جِدًّا.', 'This week is very busy.', 'Cette semaine est très chargée.'),
               ('يَرْجِعُ يَوْمَ الْخَمِيسِ.', 'He comes back on Thursday.', 'Il revient jeudi.')],
        from_ar=[('يَوْمَ الْأَحَدِ عِنْدَهُ اجْتِمَاعٌ فِي السَّاعَةِ الْعَاشِرَةِ.', 'On Sunday he has a meeting at ten o’clock.', 'Dimanche, il a une réunion à dix heures.'),
                 ('يَوْمَ الثُّلَاثَاءِ يُسَافِرُ إِلَى مَدِينَةٍ أُخْرَى.', 'On Tuesday he travels to another city.', 'Mardi, il part pour une autre ville.')]),
    (2, 14): dict(
        to_ar=[('وَصَلْنَا إِلَى الْفُنْدُقِ يَوْمَ السَّبْتِ.', 'We arrived at the hotel on Saturday.', 'Nous sommes arrivés à l’hôtel samedi.'),
               ('الْفُنْدُقُ فَوْقَ الْجَبَلِ.', 'The hotel is on top of the mountain.', 'L’hôtel est en haut de la montagne.')],
        from_ar=[('أَمَامَهُ غَابَةٌ جَمِيلَةٌ.', 'In front of it there is a beautiful forest.', 'Devant, il y a une belle forêt.'),
                 ('خَلْفَهُ بُحَيْرَةٌ صَغِيرَةٌ.', 'Behind it there is a small lake.', 'Derrière, il y a un petit lac.')]),
    (2, 15): dict(
        to_ar=[('سَأَدْرُسُ كَثِيرًا.', 'I will study a lot.', 'Je vais beaucoup étudier.'),
               ('أُرِيدُ أَنْ أَنْجَحَ فِي الْجَامِعَةِ.', 'I want to succeed at the university.', 'Je veux réussir à l’université.')],
        from_ar=[('سَوْفَ أَعْمَلُ فِي الصَّيْفِ فِي شَرِكَةٍ.', 'I will work in a company in the summer.', 'Je travaillerai dans une entreprise en été.'),
                 ('تَكَلَّمَ كُلُّ وَاحِدٍ عَنْ خُطَطِهِ.', 'Each one talked about their plans.', 'Chacun a parlé de ses projets.')]),
}
