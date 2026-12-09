# Arabic curriculum source index

Internal reference for curriculum authors. **Not part of the public build** (`scripts/build.py` copies an explicit file list). The source PDFs themselves are not stored in this public repository; only their metadata and how they are used are listed here. Academy lessons are newly written: they follow each book's sequence and teaching method, and do not reproduce its passages, unless the owner confirms the rights to do so.

Updated 2026-12-09.

## Books supplied by the owner on 2026-12-09

| ID | Title | Pages | Text layer | SHA-256 (first 16) | Extraction status |
|---|---|---:|---|---|---|
| `takallam-1` | تكلّم العربيّة! (١) | 102 | Yes (Canva, presentation-form glyphs) | `d4455ba3df8caeb4` | Text extracts after NFKC normalisation; the short-vowel marks shift position, so exact vocalisation needs visual checking |
| `takallam-1-workbook` | كتاب التطبيقات — تكلّم العربيّة | 121 | Yes | `fd9ac01e05d1e58c` | Same as above. The PDF metadata says «تكلّم العربيّة ٢», but the unit sequence matches book 1 (family, body, adjectives, doctor and patient, past tense, fruit, times, clock, seasons, market, imperative, dual, animals) |
| `takallam-2` | تكلّم العربية! (٢) | 135 | Yes | `4d49afde68cad3fb` | Same as above. Already partly used for adult level 2 (PDF pages 4–37 reviewed earlier) |
| `takallam-3` | تكلّم العربية! المستوى الثالث — تأليف مريم فهيم، ٢٠٢٦م | 105 | Yes | `9e3b147a24b84b8a` | Same as above. The opening extracts were reviewed earlier |
| `iqra` | اقرأ بالعربية | 102 | **No** (scanned images) | `6d5532f82b127a11` | Tesseract Arabic OCR returned almost no usable text: the pages are vocalised letter and word tables. Needs page-by-page visual review, as was done for the Baghdad primer |

Sources referenced earlier (see ROADMAP): the Baghdad primer (pages 1–6 reviewed visually), the 28-session Ajurrumiyyah worksheet (read in full), Arabic for Youth (only the cover identified), and Ajurrumiyyah commentary/application material. Those files are not in this session.

## What each book contributes (from a structural pass over every page)

- **اقرأ بالعربية**: a decoding primer. Letter tables with fatḥa, joined letter forms building a word (ثـ بـ ت ← ثَبَتَ), and short past-tense verb pairs read with all three short vowels (زُرِعَ وَحُصِدَ). Use it as **extra decoding practice** for adult level 1 and the children's preparatory levels 1–3, reinforcing the published reading units, and as a model for timed fluency drills.
- **تكلّم العربيّة ١ + كتاب التطبيقات**: about 30 short themes built on dialogues and vocabulary: greetings, yes/no questions, «what does he do?», هذا/هذه, family, body, adjectives, doctor and patient, past tense, rooms of the house, «where?», fruit, daily routine, times and the clock, «why?» and the future, health, cleanliness, nature, seasons, transport, the market, the library, the imperative, plurals, the dual and animals. Each theme has a matching workbook exercise set. This is the core of **adult level 3 (basic conversation)** and the vocabulary base for **adult level 2**. Simplified, it also suits children's **grades 1–2**.
- **تكلّم العربيّة ٢**: about 13 reading texts. Each has new vocabulary, comprehension, synonyms, sentence building and a guided paragraph, followed by grammar exercises (pronouns, prepositions, singular and plural, subject, object, adjective agreement, negation). This is the core of **adult level 4 (building the language)** and is already the methodological reference for adult level 2's first sequence.
- **تكلّم العربيّة ٣**: genre-based reading and writing: the article, the narrative and the descriptive text, defined with features and «how to write». About 12 lessons (a science fair, a farmer in the field, a family day, a wall clock, a trip to Istanbul, transport, a letter, «repaying harm with kindness», a street cleaner, customs from Lebanon …), each with comprehension, opinion questions, synonyms and antonyms, and sentence and text writing. This is the core of **adult level 5 (developing the language)** and the writing strand of **adult level 6**. Selected texts also suit children's **grades 5–7**.

## Second batch supplied on 2026-12-09 (expression, conversation, spelling, grammar, morphology)

The owner confirmed permission to use the supplied books as the foundation of the curriculum. Some files are parallel editions of the same series; all are kept and compared before authoring.

| ID | Title (as identified from the cover / first page) | Pages | Text layer | SHA-256 (first 12) | Strand |
|---|---|---:|---|---|---|
| `tamhid-1` | التمهيد للتعبير — المستوى الأول، المقدمة الأولى (معهد اللغة العربية في فيلادلفيا، ALiPH) | 125 | Scanned (almost no text) | `bb9d92157e5c` | Expression (beginner) |
| `mabda-1-1-1` | المبدأ في التعبير — المستوى الأول، الفصل الأول، الجزء الأول | 123 | Scanned | `ad9d3662be73` | Expression |
| `mabda-1-2-2` | المبدأ في التعبير — المستوى الأول، الفصل الثاني، الجزء (٢) | 272 | Scanned | `07a52513998f` | Expression |
| `mabda-1-3-1` | المبدأ في التعبير — المستوى الأول، الفصل ٣، الجزء ١ | 118 | Scanned | `60267a5c04f7` | Expression |
| `mabda-2-1` | المبدأ في التعبير — المستوى الثاني، الفصل الأول | 110 | Scanned | `d056d13e44f7` | Expression |
| `mabda-2-2-1` | المبدأ في التعبير والإنشاء — المستوى الثاني، الفصل ٢، الجزء ١ | 330 | Scanned | `a5080e3e8cd6` | Expression |
| `mabda-insha-l1-1` | المبدأ في التعبير والإنشاء — لغة ١، الجزء الأول (ط١، ٢٠٠٩–٢٠١٠) | 86 | Scanned | `52d4b7186d69` | Expression (older edition of level 1) |
| `mabda-insha-1-2` | المبدأ في التعبير والإنشاء — المستوى الأول، الفصل الثاني (ط١، ٢٠٠٩–٢٠١٠) | 85 | Scanned | `de6d1d3477a3` | Expression (older edition) |
| `mabda-insha-j2` | المبدأ في التعبير والإنشاء — الجزء الثاني | 129 | Scanned | `e16c5f8b1524` | Expression |
| `alif-tabir-3` | التعبير — المستوى الثالث (معهد ألف) | 87 | Yes | `ad44f59a6846` | Expression (intermediate) |
| `alif-muhadatha-3` | المحادثة — المستوى الثالث (معهد ألف) | 52 | Yes | `e3ca7847ced4` | Conversation (intermediate) |
| `uqud-al-juman` | عقود الجمان ومفاتح الإتقان (كتابة وتعبير متقدم) | 183 | Text layer with broken font mapping (needs OCR) | `9f44383df683` | Advanced writing |
| `mabda-imla` | المبدأ في الإملاء — الجامعة العالمية | 146 | Yes | `5ddfc8416b3c` | Spelling |
| `mutammima` | متممة الآجرومية — الحطّاب (Word) | — | Yes | — | Grammar (nahw) |
| `mutammima-tamarin` | التمارين التطبيقية على متممة الآجرومية — الجامعة العالمية | 200 | Yes | `12f8d2fb412d` | Grammar exercises |
| `qatr-al-nada` | قطر الندى وبلّ الصدى — ابن هشام | 182 | Yes | `a48fd9117380` | Grammar (advanced) |
| `matn-al-izzi` | متن العزي في التصريف — الزنجاني (ت ٦٥٥هـ) | 58 | Yes | `eb90e216ee45` | Morphology (sarf) |
| `sharh-al-izzi` | شرح الكيلاني على تصريف العزي، والمتن بأعلاه (Word) | — | Yes | — | Morphology (sarf) |
| `izzi-questions` | أسئلة وشرح على عبارات العزي (مثل: «وأبى يأبى شاذ») | 15 | Yes | `0eb895d8b30c` | Morphology exercises |
| `sarf-tamarin` | تمارين تطبيقية في الصرف — الثانوي الثاني (ط١، ٢٠٠٩–٢٠١٠) | 104 | Scanned | `79be9cec3a29` | Morphology exercises |

## Integrated curriculum map (batch 2; superseded by the master distribution below)

Every level combines **strands** (reading, conversation, expression/writing, spelling, grammar, morphology) rather than following one book. Each strand draws on its own sources:

| Level | Reading | Conversation | Expression / writing | Spelling | Grammar / morphology |
|---|---|---|---|---|---|
| Adult 1: letters and reading | Baghdad primer, اقرأ بالعربية | Greetings (تكلّم ١, first themes) | التمهيد للتعبير م١ (oral first) | Letter shapes | — |
| Adult 2: words and sentences | تكلّم ١ themes | تكلّم ١ dialogues | المبدأ في التعبير م١ ف١ | المبدأ في الإملاء (first lessons) | Word classes, nominal and verbal sentences (تكلّم ٢ method) |
| Adult 3: basic conversation | تكلّم ١ + التطبيقات | تكلّم ١ | المبدأ م١ ف٢–٣ | المبدأ في الإملاء | Pronouns, demonstratives, singular/dual/plural |
| Adult 4: building the language | تكلّم ٢ | تكلّم ٢ | المبدأ م٢ ف١ | المبدأ في الإملاء | تكلّم ٢ grammar exercises |
| Adult 5: developing the language | تكلّم ٣ | المحادثة م٣ (ألف) | المبدأ م٢ ف٢ + التعبير م٣ (ألف) | المبدأ في الإملاء (hamza, alif) | Verb patterns (introduction to العزي) |
| Adult 6: mastery | تكلّم ٣ (extended texts) | المحادثة م٣ | المبدأ في التعبير والإنشاء ج٢ | Review | Applied grammar review |
| Adult 7: matn al-Ajurrumiyya | — | — | Short analytical writing | — | الآجرومية (28 sessions) |
| Adult 8: commentary on the Ajurrumiyya, matn al-ʿIzzi | — | — | — | — | Commentary on the Ajurrumiyya; متن العزي + شرح الكيلاني + أسئلة العزي + تمارين الصرف |
| Adult 9: university preparation | Classical texts | Discussion | عقود الجمان | — | متممة الآجرومية + تمارينها، قطر الندى |
| Children prep 1–3 | Baghdad primer, اقرأ بالعربية | Songs, picture talk | التمهيد للتعبير (oral, pictures) | Tracing | — |
| Children grades 1–4 | تكلّم ١–٢ (adapted) | تكلّم ١–٢ | المبدأ في التعبير والإنشاء (older editions, by grade) | المبدأ في الإملاء (simplified) | Grammar through games |
| Children grades 5–8 | تكلّم ٣ (adapted) | المحادثة م٣ | المبدأ م٢ | المبدأ في الإملاء | Sentence analysis games, verb patterns |
| Children grades 9–12 | Extended texts | Debate | التعبير م٣، عقود الجمان (selected) | Review | الآجرومية, then العزي and متممة الآجرومية (simplified) |

### Interactive delivery (owner request, 2026-12-09)

Lessons are delivered as short interactive steps, with learning games for children and challenges for adults. Planned activity types built on these sources:

- **Children:** catch-the-letter, memory cards, drag letters to build a word, order the sentence, picture-to-word matching, colouring a word by its case ending, stars and badges.
- **Adults:** timed challenges, daily streaks, conjugation drills by pattern (from العزي tables), sentence-analysis (iʿrāb) builders tagging each word, spelling dictation with instant hamza/alif feedback (المبدأ في الإملاء), guided writing with checklists (المبدأ في التعبير).

### Duplicates and editions

- `mabda-insha-*` (2009–2010 «المبدأ في التعبير والإنشاء») and `mabda-*` («المبدأ في التعبير») are two editions of the same expression series. The newer one is the primary source; the older one is used for its extra exercises.
- `matn-al-izzi`, `sharh-al-izzi` and `izzi-questions` cover the same text: matn, commentary and exercises.
- The Ajurrumiyya material sent earlier and `mutammima` / `mutammima-tamarin` follow each other in sequence; they are not duplicates.

### Extraction plan

- **Text-layer books** (تكلّم، ألف، الإملاء، المتممة وتمارينها، قطر الندى، العزي): the text is extracted and normalised automatically, and the vocalisation is checked against the page image.
- **Scanned books** (التمهيد، المبدأ series, تمارين الصرف, اقرأ بالعربية) and **عقود الجمان** (broken font): automatic Arabic OCR is unreliable on vocalised, illustrated pages. They are reviewed visually page by page, starting with the levels authored first.


## Third batch supplied on 2026-12-09 (grammar, morphology, reading, spelling)

| ID | Title | Pages | Text layer | SHA-256 (first 12) | Strand |
|---|---|---:|---|---|---|
| `madina-1` | دروس اللغة العربية لغير الناطقين بها — الجزء الأول (د. ف. عبد الرحيم) | 125 | Scanned | `96953dee4029` | Integrated course (reading, grammar, conversation) |
| `madina-2` | دروس اللغة العربية لغير الناطقين بها — الجزء الثاني (opens with the dialogue lesson «هاشم») | 218 | Scanned | `ad1292e41001` | Integrated course |
| `mabda-qiraa-4` | مبدأ القراءة — الجزء الرابع، لغة ٢ (ط٢، ٢٠١٠–٢٠١١) | 50 | Scanned | `563e2fd24727` | Reading |
| `mufrad-alam` | المفرد العَلَم في رسم القلم — أحمد الهاشمي | 183 | Scanned | `dec91ae0a978` | Spelling (advanced) |
| `ajurrumiyya-matn` | متن الآجرومية — ابن آجروم (Word) | — | Yes | — | Grammar |
| `ajurrumiyya-dahlan` | شرح متن الآجرومية — أحمد زيني دحلان | 161 | Scanned | `57792f2bb56d` | Grammar |
| `tatbiqat-nahw-3-1` | تطبيقات في النحو — المستوى الثالث، الفصل الأول (الثانوي الأول/التحضيري، ط٣ ٢٠١١–٢٠١٢) | 286 | Poor text layer | `d6926b03647b` | Grammar exercises |
| `tatbiqat-nahw-3-2` | تطبيقات في النحو — المستوى الثالث، الفصل الثاني | 113 | Scanned | `14cdbda14cb4` | Grammar exercises |
| `mabda-sarf-1-1` | المبدأ في الصرف — المستوى الأول، الفصل الأول (أوله: الضمائر) | 158 | Yes | `be9089bcc202` | Morphology |
| `mabda-sarf-1-2` | المبدأ في الصرف — المستوى الأول، الفصل الثاني (ط٢ ٢٠١١–٢٠١٢) | 204 | Scanned | `918f16a32284` | Morphology |
| `mabda-sarf-2-1` | المبدأ في الصرف — المستوى الثاني، الفصل الأول | 89 | Yes | `0cdc5cc84803` | Morphology |
| `mabda-sarf-2-2` | المبدأ في الصرف — المستوى الثاني، الفصل الثاني (أوله: الفعل الصحيح والمعتل) | 92 | Yes | `bca1dd1e282d` | Morphology |
| `mabda-sarf-old-1` | المبدأ في الصرف — الجزء الأول، لغة ١ (ط١ ٢٠٠٩–٢٠١٠) | 168 | Scanned | `28490da1d661` | Morphology (older edition) |
| `mabda-sarf-old-2` | المبدأ في الصرف — الجزء الثاني، لغة ٢ (ط١) | 380 | Scanned | `fd3c543d45ad` | Morphology (older edition) |
| `usus-sarf` | أسس في علم الصرف (PDF named «الصرف المستوى الثالث والرابع» + full Word version) | 110 | Yes | `35993d370336` | Morphology (levels 3–4) |

Exact duplicates in this batch (identical files): `ar-app4` = «المبدأ في الصرف ٢»; `ar-app3` = «المبدأ في التعبير والإنشاء لغة ١ ج١» (batch 2); `ar-app7` = «المبدأ في التعبير م١ ف٢ ج٢» (batch 2); `ar-app6` = «الصرف المستوى الثالث والرابع». Each is registered once.

# Master distribution: every source by track and level

Principles:
1. **Two independent tracks.** The adult track moves faster and is explicit (rules, analysis). The children's track is slower and play-based, with oral work first, pictures, songs and games. Children reach the classical texts (الآجرومية، العزي) only in the upper grades, in simplified form.
2. **One spine per stage, other books as strands.** Each level has one spine course and adds expression, spelling, grammar and morphology from the matching series level, so the books complement each other and do not repeat.
3. **Series alignment.** The «المبدأ» series (التعبير، الصرف، الإملاء، القراءة) has matching levels and semesters. Its level N, semester S is taught together across strands.
4. **Editions.** The newer edition is primary; the older 2009–2010 edition supplies extra exercises only.

## Adult track (9 levels)

| Level | Spine | Reading | Conversation | Expression | Spelling | Grammar | Morphology |
|---|---|---|---|---|---|---|---|
| 1. Letters and reading | Baghdad primer | اقرأ بالعربية | Greetings (تكلّم ١, first themes) | التمهيد للتعبير م١ (oral) | Letter shapes | — | — |
| 2. Words and sentences | دروس اللغة العربية ج١ (المدينة) | تكلّم ١ themes | تكلّم ١ + التطبيقات | المبدأ في التعبير م١ ف١ | المبدأ في الإملاء (early lessons) | Nominal sentence, demonstratives, iḍāfa (المدينة ج١) | المبدأ في الصرف م١ ف١ (pronouns, singular/dual/plural) |
| 3. Basic conversation | تكلّم ١ | مبدأ القراءة | تكلّم ١ | المبدأ في التعبير م١ ف٢–٣ | المبدأ في الإملاء | Verbal sentence, prepositions | المبدأ في الصرف م١ ف٢ |
| 4. Building the language | دروس اللغة العربية ج٢ + تكلّم ٢ | تكلّم ٢ texts | المدينة ج٢ dialogues | المبدأ في التعبير م٢ ف١ | المبدأ في الإملاء (hamza) | تكلّم ٢ grammar; المدينة ج٢ | المبدأ في الصرف م٢ ف١ |
| 5. Developing the language | تكلّم ٣ | تكلّم ٣ (article, narrative, description) | المحادثة م٣ (ألف) | المبدأ م٢ ف٢ + التعبير م٣ (ألف) | المبدأ في الإملاء (complete) | تطبيقات في النحو م٣ ف١ | المبدأ في الصرف م٢ ف٢ (sound and weak verbs) |
| 6. Mastery | التعبير م٣ + المبدأ في التعبير والإنشاء ج٢ | Extended texts | Discussion and presentations | المبدأ في التعبير والإنشاء ج٢ | المفرد العلم (selected) | تطبيقات في النحو م٣ ف٢ | أسس في علم الصرف (levels 3–4) |
| 7. Matn al-Ajurrumiyya | متن الآجرومية | — | — | Short analytical writing | — | 28-session plan + متن الآجرومية | Review of أسس في علم الصرف |
| 8. Commentary on the Ajurrumiyya and matn al-ʿIzzi | شرح دحلان + متن العزي | — | — | — | — | شرح متن الآجرومية (دحلان) + applied exercises | متن العزي + شرح الكيلاني + أسئلة العزي + تمارين تطبيقية في الصرف |
| 9. University preparation | متممة الآجرومية + قطر الندى | Classical prose | Academic discussion | عقود الجمان | المفرد العلم في رسم القلم | متممة الآجرومية + تمارينها + قطر الندى | — |

## Children's track (3 preparatory levels + grades 1–12)

| Stage | Spine | Reading | Conversation | Expression | Spelling | Grammar and morphology (through games) |
|---|---|---|---|---|---|---|
| Prep 1–3 | Baghdad primer (adapted) | اقرأ بالعربية | Songs, picture talk | التمهيد للتعبير (pictures, oral) | Tracing letters | — |
| Grades 1–2 | تكلّم ١ (play-based) + كتاب التطبيقات | مبدأ القراءة | تكلّم ١ dialogues as role play | المبدأ في التعبير والإنشاء لغة ١ (older edition: short guided sentences) | المبدأ في الإملاء (letters, tāʾ marbūṭa) | Masculine/feminine, singular/plural sorting games |
| Grades 3–4 | دروس اللغة العربية ج١ (adapted) | تكلّم ١–٢ | Picture stories | المبدأ في التعبير م١ ف١–٢ | المبدأ في الإملاء | Pronoun and demonstrative games; المبدأ في الصرف م١ ف١ (simplified) |
| Grades 5–6 | تكلّم ٢ (adapted) + المدينة ج٢ | تكلّم ٢ texts | Short presentations | المبدأ في التعبير م١ ف٣ + م٢ ف١ | المبدأ في الإملاء (hamza) | Sentence-building games; المبدأ في الصرف م١ ف٢ |
| Grades 7–8 | تكلّم ٣ (adapted) | تكلّم ٣ | المحادثة م٣ | المبدأ م٢ ف٢ | المبدأ في الإملاء (complete) | تطبيقات في النحو م٣ (selected); المبدأ في الصرف م٢ |
| Grades 9–10 | التعبير م٣ + متن الآجرومية (simplified) | Extended texts | Debate | التعبير م٣ (ألف) | Review | متن الآجرومية; أسس في علم الصرف |
| Grades 11–12 | شرح الآجرومية + العزي (selected) | Classical texts (selected) | Academic discussion | المبدأ في التعبير والإنشاء ج٢ + عقود الجمان (selected) | المفرد العلم (selected) | شرح دحلان (selected); متن العزي; introduction to متممة الآجرومية |

## Authoring order

1. Adult level 2: complete it with المدينة ج١ as the spine, plus المبدأ م١ ف١ (expression, morphology) and الإملاء.
2. Children's grades 1–2 from تكلّم ١, as interactive games.
3. Adult level 3, then children's grades 3–4.
4. Then continue level by level, in both tracks.

## Earlier proposed mapping (superseded by the integrated map above)

| Academy level | Primary source | Supporting source |
|---|---|---|
| Adult 1: letters and reading (49 lessons published) | Baghdad primer | اقرأ بالعربية (extra decoding and fluency drills) |
| Adult 2: words and sentences (8 published; remaining units pending) | تكلّم ٢ (method) + تكلّم ١ vocabulary themes | كتاب التطبيقات |
| Adult 3: basic conversation | تكلّم ١ dialogues and themes | كتاب التطبيقات |
| Adult 4: building the language | تكلّم ٢ texts and grammar | — |
| Adult 5: developing the language | تكلّم ٣ article, narrative and description | — |
| Adult 6: mastery | تكلّم ٣ writing strand + extended texts | Takallam 2/3 grammar review |
| Adult 7–8 | Ajurrumiyyah worksheet / commentary, matn al-ʿIzzi | — |
| Children prep 1–3 | Baghdad primer + اقرأ بالعربية | — |
| Children grades 1–2 | تكلّم ١ themes (simplified, play-based) | كتاب التطبيقات |
| Children grades 3–4 | تكلّم ٢ (adapted texts) | — |
| Children grades 5–7 | تكلّم ٣ (adapted texts) | — |

## Authoring rules for lessons built on these books

1. Follow the book's order of themes and skills. Write original passages, dialogues and examples at the same level, with the same vocabulary load and grammar target.
2. Every lesson records `sources: [{id, pages}]` so reviewers can compare against the original pages.
3. Check vocalisation against the page image, not the extracted text (the extracted marks are displaced).
4. Children's lessons are adapted separately (shorter texts, images, play, oral first). They are not copies of the adult lesson.
5. Lessons stay in `academy/drafts/` until a human reviewer approves them. Only then do they move to `curriculum.json` with `status: approved, published: true`.

## Next steps

1. Done: the owner confirmed permission to use the supplied books (2026-12-09). Passages may be adapted directly; lessons still cite their source pages.
2. Page-by-page visual review of اقرأ بالعربية and the full books, producing a per-page outline (theme, vocabulary, grammar target, exercise types). The outline is stored here; the books' content is not.
3. Draft adult level 2 units 5–8 from تكلّم ١ vocabulary themes with workbook-style practice, then adult level 3 from the تكلّم ١ dialogues.
4. Word (.docx) transcriptions of each book, if wanted, are produced privately for the owner and are not committed to this public repository.
