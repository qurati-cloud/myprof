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

## Proposed mapping (owner decision before authoring)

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

1. Owner confirms the mapping above, and whether the books' own texts may be reproduced (author permission), or only their method followed.
2. Page-by-page visual review of اقرأ بالعربية and the full books, producing a per-page outline (theme, vocabulary, grammar target, exercise types). The outline is stored here; the books' content is not.
3. Draft adult level 2 units 5–8 from تكلّم ١ vocabulary themes with workbook-style practice, then adult level 3 from the تكلّم ١ dialogues.
4. Word (.docx) transcriptions of each book, if wanted, are produced privately for the owner and are not committed to this public repository.
