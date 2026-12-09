# Academy implementation roadmap
Updated 2026-12-06
## Constraints
Arabic first; independent adult and child curricula for ar,en,fr,es,ms,tr. No new paid services without owner approval. Human Arabic audio; reviewed synthetic audio elsewhere. Only approved content published.
## Delivery priorities
1. Audit existing academy and deployment; verify tests and browser behavior.
2. Secure server-side identity, email verification, recovery, owner/admin/editor/teacher/student/parent roles, scoped editor permissions and audit trail. Admin invitations and free grants independent of roles.
3. Arabic initial approved learning unit, three-day trial without card, actual baseline and progress report; preserve progress after expiry.
4. Server-side entitlements and verified payment events; research Stripe, PayPal, Whish Money and store billing eligibility before integration. No automatic charge without explicit consent.
5. Complete Arabic adult nine levels and child fifteen levels, source index, human review and audio manifests.
6. Meet authenticated rooms, real cross-network calls, collaborative board and library.
7. Organic marketing: localized landing pages, SEO, consent-based email, educational posts, referral tracking, school outreach, conversion and retention metrics. No fake testimonials or spam. Publish only with authorized accounts.
8. Android/iOS builds and store compliance; web/PWA first if fees unavailable.
9. Independent English, French, Spanish, Malay and Turkish curricula.
## Current verified changes
curriculum.json contains six target program definitions and planned commercial policy. This is configuration only; authentication, billing, marketing publication and production entitlement enforcement are not verified.
## Completion criteria
Implementation, tests, security checks, deployment verification, human approval for scientific content. Keep private student data and secrets outside public repository.

## Account service progress
- Access policy and account service regression tests passed in the 15-test suite.
- account-service.mjs defines transactional one-time trial and scoped free grant/revoke operations with audit events. Requires authenticated server adapter and transactional persistent store; not deployed or wired to UI.

## 2026-12-01 deployment and account audit

- Baseline `be07f38` preserved in `backup/myprof-before-academy-2026-12-01`.
- GitHub Pages preview and the Worker health endpoint responded in desktop Chrome before deployment. Worker health reported 2.2, which does not identify the deployed revision or query D1.
- Added `GET /api/health/academy`. It checks the D1 table and column references used by Academy administration and returns only readiness, without selecting or returning user records.
- Academy admin handler errors now reach the Worker's existing error boundary. Empty course scopes are rejected.
- The 15 local Node tests and the static site build passed. The SQLite integration test applies the proposed schema twice and exercises authenticated grant creation, revocation, role restrictions and audit history using test data.
- The owner applied `worker/academy-migration.sql` in the Cloudflare D1 Console. The deployed `GET /api/health/academy` endpoint returned `{"status":"ready"}`, confirming the expected tables and columns exist. A direct unauthenticated request to `/api/admin/academy/users` returned `Authentication required`, as expected. Production grant creation and revocation still require testing from the authenticated admin UI.
- Student identity, email confirmation and recovery, family accounts, and the transactional trial/entitlement adapter still need production integration. The preview is not a commercial release. Mobile and real cross-network Meet testing remain pending.
- No expenses incurred.

### Production verification

- GitHub Actions passed the Academy suite and published the Worker and Pages at `b7cbfab`. The deployed Academy readiness endpoint returned `unavailable`.
- Run 46747300945 attempted the existing additive D1 migration through the configured deploy token. Cloudflare rejected the D1 import with authentication error 10000. Restored the existing Worker deployment workflow so the D1 permission gap does not block unrelated deployments. Next use the authorized dashboard to apply the existing SQL and check readiness again.
- Source review started with the 28-session Ajurrumiyyah worksheet and opening extracts of Takallam al-Arabiyya volumes 2 and 3. The Baghdad primer extract's text encoding was unreadable and needs visual review. Only the cover returned for the Arabic for Youth student book. No curriculum was approved or released from these partial reads.

### Academy dashboard verification

- Added member creation and role updates in the existing MyProf administrator dashboard. A production browser session created a test member, changed its role, confirmed persistence across reload, and restored its student role.
- Added free grant creation, history and revocation to the member view. In production, created an Arabic grant for level 1 and the test course, confirmed it appeared as active, revoked it and confirmed the revoked status after reload. The test member and revoked grant remain as an audit record.
- The 15-test Academy suite and site build passed locally. Academy member sign-in and its connection to effective role and grant enforcement still require implementation. The existing MyProf administrator login was used for production dashboard verification.
- No paid services were enabled.

### Academy member identity

- Existing MyProf administrators can issue a 24-hour, one-time link to a member and deliver it privately. The member sets a password, signs in on the Worker, and sees the role and currently active grants read from D1. Sessions expire and are separate from MyProf administrator sessions.
- The Worker identity test covers replaced or consumed links, origin enforcement, invalid passwords, current role lookup, grant revocation, and logout. Production activation requires applying `worker/academy-identity-migration.sql` and confirming `/api/health/academy-identity`.
- Public registration, automated email verification and recovery, and member access to actual learning resources or administrative tools remain pending.

### Arabic curriculum source alignment

- The supplied 28-session Ajurrumiyyah workbook was read in full for its session titles and daily outcomes. The source sequence is available as the outline for adult level 7. The workbook assumes Arabic-speaking adults, so the preceding adult levels prepare learners before they reach it. The outline does not unlock lessons or assessments.
- The opening exercises from Takallam al-Arabiyya volume 2 support later word classification and extraction practice. Volume 3 introduces exposition and narration and supports later reading-to-writing work. These observations are from partial extracts and require full chapter review before assigning chapter-level outcomes.
- The Baghdad primer PDF returned garbled text and requires visual review before aligning adult level 1 or child preparation. Arabic for Youth has only been identified by its cover so far. Keep adult and child lesson drafts separate until their source mapping and review are complete.
- Added access to the existing MyProf Meet teaching tools from the Academy preview. Shared rooms, call transport, and cross-network tests remain pending.

### First Arabic reading units

- Visually reviewed PDF pages 1–6 of the supplied Baghdad reading primer. The study units adapt its progression from a recognizable reminder to a short vowel sound, the isolated and joined shapes, and decoding. The examples, activities and assessment criteria are authored for the Academy.
- Two separately authored draft units contain three lessons each: adult level 1 (ب، ت، ث and connected reading) and child preparatory level 1 (recognizing and listening to ب and ت). They include comparable baseline and exit items, teacher-reviewed oral and handwriting criteria, and scheduled review. Six initial audio cues have stable identifiers for both voices.
- The Academy studio can import lesson JSON for local review and practice without replacing existing drafts. The two unit files remain in the draft directory and outside the public build until approved. The recording file covers only the referenced audio blocks; more recording scripts and validated audio remain to be prepared.

### Second Arabic reading units and studio review

- The adult reading sequence adds ج، ح، خ and connected-word practice. The child sequence adds ث, guided listening and card-based recall of ب، ت، ث. Six new lessons, both unit assessments and five referenced audio cues remain in draft for instructional review.
- Adult and child unit JSON can be imported into the studio to rehearse separate baseline and exit assessments. The studio scores the card selections only. Oral reading and handwriting still need teacher review.
- The studio can export recording scripts for both voices as CSV and reconcile selected MP3 filenames. This is a local review tool. Upload, publication and live classroom integration remain pending.

### Third Arabic reading units and interactive lesson review

- Adult level 1 adds د، ذ، ر، ز and a connected-word lesson on بَرَدَ. Child preparatory level 1 adds ج، ح، خ through illustrated-by-text dialogues, listening, card choice and handwriting. Both units include entrance and final card checks, teacher review criteria and recording manifests. The sequences use the reviewed third and fourth PDF pages of the Baghdad primer as methodological references.
- Studio lesson previews now render an editable hint for each exercise and a local pointer-enabled writing pad for handwriting blocks. The handwriting pad is for practice and human review.
- The new unit drafts and recording manifest remain out of the public student build.

### Fourth Arabic reading units and audio review

- Added six drafts following the reviewed progression on pages 4–5 of the Baghdad primer PDF. Adult level 1 now includes س، ش، ص، ض and connected examples. Child preparatory level 1 now includes د، ذ، ر، ز with paired comparisons and spoken card activities.
- The studio reconciles multiple recording manifests at once, detects conflicting IDs and matches local MP3 files. Audio blocks can play either matching voice at four speeds during lesson preview. Audio files are selected locally and are not uploaded.
- The units remain outside the student build pending instructional review. The manifest lists ten cues for the two voices.

### Server-backed Academy trial

- The signed-in account page reads trial status from D1. When the trial is published, eligible accounts can start it without payment details. Trial creation, the account start marker and audit event commit together. The existing unique trial index prevents repeats, and the grant is limited to Arabic level 1.
- Kept the start action unavailable while the trial plan is a draft and its adult and child learning resources have not been approved. This avoids consuming a member's only trial before its lessons are available.
- Locally verified duplicate-start protection, role eligibility, signed-in status, expiration boundary, origin checks and audit recording. Production member authentication still needs the identity migration before browser verification.

### Open prepared lessons in the studio

- Added a catalog of the eight prepared Arabic reading units to the top of the studio. Selecting a unit imports its lessons from the pinned repository revision, loads the first lesson into the editor, and displays the unit assessments. Existing local edits are retained. Student publication still follows the approval workflow.
- Fixed Worker bundling by moving JSON config imports to the Worker entry point without import attributes. The previous Wrangler build rejected the import-attribute syntax.

### Published introductory lessons and editing

- Published the first three adult and three child reading lessons, with the checked questions, hints and handwriting surface. Audio examples awaiting recordings are marked for teacher-led reading.
- The MyProf administrator dashboard includes an editor for these published lesson titles, instructional text, questions, accepted options, hints and a cover image with alternative text. Edits persist in existing D1 site_content and are visible to the student website through the Worker. Writes require the existing same-origin administrator session and record an audit event.
- The remaining reading units are in the studio catalog for review. The protected trial remains gated on its dedicated approved content, and the wider site-wide editing system remains incomplete.

### Publish the first four reading units in both tracks

- Reviewed and published the additional 18 Arabic reading lessons, bringing the total to 24. The student view groups each track by its four units. Existing lesson IDs are stable so local progress and saved administrator edits still attach to the same lessons.
- The published-lesson editor can choose a cover directly from the site's media library; it retains URL input and requires a descriptive alternative for a selected image.
- Audio recordings and a site-wide editor for other content remain pending.

### Main site text and imagery editing

- The MyProf administrator dashboard can now edit catalog text keys in Arabic, English and French, plus the site logo and hero image. Images can use the existing media library. Each save applies a single field and records an audit event.
- The public homepage loads those changes on top of its bundled catalog. The Academy link now points to the published student lessons and has localized editable copy.
- Product cover editing and other hardcoded interface labels remain outside this editor.

### Published book and course editing

- The MyProf dashboard can edit existing published books and courses in Arabic, English and French. It supports the title, summary, detail text, button label and localized cover, with a picker connected to the media library.
- Public home cards, catalog listings and detail screens use the same live catalog. Base catalog data and checkout links are retained. Site administrator writes are same-origin authenticated and audited.

### Arabic recordings in the published lessons

- The dashboard now lists the 58 expected filenames for the 29 published cues, including voice, text and lesson. An administrator can select multiple MP3 files, upload matches, and intentionally replace an existing recording. Unknown, invalid and duplicate files receive per-file feedback.
- The Worker uses the site's existing R2 binding. Students see only recordings linked to published lessons, with both available voices and four listening speeds. The readable lesson and teacher prompt remain available for missing recordings.
- The upload and retrieval flow was verified locally, alongside the Academy regression suite. No voice files were generated for or uploaded to the live Academy.

### Student unit assessment

- Published the visual letter-recognition checks for all eight reading units. The entrance check is saved before the exit check, and results compare the same skill and number of items per unit.
- Results remain in the current browser. The page keeps oral reading and handwriting under teacher review. This public practice does not activate the account trial.

### Reading units five and six

- Published twelve further reviewed lessons, four matching unit assessments and 28 audio cues. Adult units cover ط، ظ، ع، غ، ف، ق، ك، ل، م، ن. Child units cover س، ش، ص، ض، ط، ظ، ع، غ. Adult decoding examples use previously studied letters and the current letter pair.
- The studio now derives its ready-to-review list from the current published curriculum. Existing local revisions are preserved when a unit is opened again. Unpublished lessons can still be imported as JSON.

### Alphabet completion and adult short vowels

- Added 15 introductory Arabic lessons and five parallel visual assessments across both tracks. The final alphabet lessons cover the remaining letters with the fatḥa and introduce the initial open hamza. Adult unit eight adds visual and reading practice with all three short vowels.
- Reviewed file pages 10–20 of Khulāṣat al-Qāʿida al-Baghdādiyya for sequencing and the earlier letter pages used for the children's track. The lesson activities and short dialogues were authored for the two tracks.
- Added 39 recording cues with separate filenames for both voices. The new units retain written practice and teacher review of oral production. Recorded voices, long vowels, sukūn, and the remaining curriculum are pending. No new expenses.

### Short vowels, sukūn and long vowels

- Added four reading units with twelve lessons and four parallel visual assessments. The adult track addresses sukūn and contrasts short and long vowels. The child track introduces short vowels and progresses from a closed syllable to a short sentence.
- Used the sequence and examples of Khulāṣat al-Qāʿida al-Baghdādiyya, file pages 16–20, 26, 30, 36 and 39. New exercises and child dialogue accompany the readings. Oral and written production remain separate teacher observations.
- Added an MP3 recording manifest for both voices. Audio files and further reading units remain pending. No additional expenses.

### 2026-12-02 Studio and student integrity

- Student overrides now match blocks by stable ID and reject malformed edit envelopes.
- Studio local saves preserve original lesson metadata, normalize objective and prerequisite lists, and explicitly remain unpublished drafts.
- Recording IDs are editable in audio blocks; opening a different draft clears stale preview audio.
- Changes committed to main; browser and CI verification pending. No new expenses or curriculum publication.

### Arabic reading — tanwīn, shadda and applied practice

- Added 18 introductory lessons in six units with comparable visual checks. Adults cover tanwīn, shadda and applied reading, writing and speaking. Children cover long vowels, tanwīn and shadda separately through short dialogues and writing activities.
- Reviewed file pages 31–35, 37–38 and 40–47 of Khulāṣat al-Qāʿida al-Baghdādiyya for reading models and sequence. Exercises and dialogues are original.
- Added a recording manifest for both voices, reusing identical existing prompts. Human recordings and physical phone verification remain pending. No additional expenses.

### From decoding to short reading passages

- Added 12 original reading lessons in four units for both tracks. Each includes a short passage, an explicit comprehension question, an interactive word-order exercise, a written prompt and a separate speaking prompt.
- Added a recording manifest for the 12 passages and linked both voices to the lessons. These units practice comprehension in each lesson. The existing 27 before-and-after checks continue to report visual recognition separately.
- No new expense. Human recordings and physical-phone testing are pending.

### Comprehension assessment for short reading passages

- Added paired three-question comprehension forms to the four short-passage units. The two forms use distinct texts and assess corresponding skills. Each question presents a text and choices without displaying the answer.
- Existing visual recognition scales retain their original identifiers. The studio now lists all 31 published reading units. Scores remain local to the browser.

### Daily situations and Arabic recording scripts

- Added eight lessons in four units. Adults practice appointments and shopping. Children practice describing where objects are and recounting events in a garden.
- Published four pairs of brief pre/post comprehension forms. Oral and written composition remain separate teacher-reviewed skills.
- Added a downloadable UTF-8 CSV in Studio with the existing MP3 filenames, both voices, exact scripted text and lesson references. The list describes recording needs. Actual uploads retain their existing separate status.

### Lesson search, recording downloads and data checks

- Added Arabic lesson and unit search within the selected track and level, with diacritic-tolerant matching and accessible result feedback.
- Added separate recording CSV downloads for adults and children alongside the full list. Shared cues keep the same filenames and include only the references applicable to each download.
- Added automated curriculum checks for selectable assessment answers and recording filename coverage. No additional expenses.

### Beginner lesson support language

- Added a separate support-language selector in the Arabic student page. Arabic letters and examples remain visible. The first adult and child units have English and French explanations, question prompts, hints and practice instructions, including the bāʾ/tāʾ lesson.
- Support language persists locally and updates the open lesson. Later lesson translations, additional languages and full translation coverage of assessment and navigation remain pending.

### Beginner translation and guided recall

- Added English/French explanations and exercise instructions for the second unit of each track. Spanish, Malay and Turkish support begins with the first lesson in each track. Subsequent translations, complete assessment translations and coverage throughout the beginner course remain open.
- Added My Memorisation to the student reading page, with three approved-lesson examples per track, written recall, spaced scheduling and prompts for teacher review of meaning, application and speaking.
- Displayed the separate reading, comprehension, speaking and writing completion criteria. Official teacher grading and level advancement still require a server-backed workflow. No additional costs.

### Beginner assessment guidance and recall queue

- Translated assessment controls, instructions and score messages into the five support languages. Arabic test passages, question wording, and choices remain in Arabic. Assessment identifiers and saved scores are preserved.
- Review cards are ordered by date and show how many scheduled cards are due. Early repeats of a successful recall keep its review interval. Records remain local to the browser.

### Reading questions and lesson links

- Added five support-language translations for all 36 distinct comprehension assessment prompts in the current curriculum. Passages and answer choices remain Arabic to preserve the reading task.
- Each memorisation card now opens its related published lesson. This links independent recall practice back to the corresponding reading context.

### Reading capstone and more beginner translations

- Added one optional capstone per reading track to practise reading a new passage, answering three comprehension questions, speaking and composing a short written answer. The five help languages cover instructions and prompts. Teacher review is required for speaking and writing. This practice has no formal level-promotion effect, and the written box is temporary.
- Extended Spanish, Malay and Turkish to the second lesson in each track with explanations, prompts, hints and practice instructions. Remaining lesson translation and server-backed advancement are open. No new expenses.

### First-unit translations and capstone writing drafts

- Completed the third opening lesson in both tracks in Spanish, Malay and Turkish. All six first-unit lessons now have help in the five languages for lesson explanations, prompts and hints.
- The final practice now saves separate adult and child writing drafts when the learner presses Save. Drafts are stored on the current browser and are not submitted to the teacher.

### Second-unit translation coverage

- Finished Spanish, Malay and Turkish support in the second unit of both reading tracks. The twelve lessons in the first two units now have five-language titles, instructional help, prompts and hints.
- Added a curriculum test to prevent regressions in that coverage. Further units still need translations.

### Third-unit translation coverage

- Added all five support languages to the third unit in both reading tracks, covering six lesson titles, explanations, exercise prompts and hints. Arabic reading and listening models still use Arabic.
- The curriculum integrity check now covers the first 18 lessons across both tracks. Later units still need translations.

### Bulk translation pass for the remaining beginner units

- Published reviewed support-language headings for all 35 units, translated the search label and review section heading, and added reviewed translations of all 18 distinct hints in the remaining lessons.
- Collected suggestions for the remaining 83 lessons in one repository draft, indexed by original Arabic text and its lesson fields. The machine pass has known errors in letter names and diacritics terminology. It requires editorial review and is excluded from the student build. The earlier 18 lessons retain their existing published translations.

### Arabic audio in the student lessons

- Bundled 388 AI-generated MP3 files for the 194 existing Arabic recording cues, including the targeted edit in the male recording of قَالَتْ.
- The student prefers an administrator-uploaded recording for the matching filename and voice. If there is no upload, the player uses the bundled voice and labels it as generated. Bundled audio also provides a fallback when the uploaded file cannot play.
- Administrators can insert a human recording through the existing authenticated upload screen, using the existing filename. No credentials, database migration or new paid services are required.
- Added an isolated Worker regression test for administrator uploads, explicit replacement, public retrieval, per-voice listing, and audit entries. It uses simulated storage. Uploading a human recording from a signed-in production session remains unverified.

### Highlighted listening and reading practice

- The student page highlights an isolated Arabic letter or word while its model recording plays.
- First-unit lessons in both age tracks allow local microphone recording and playback for one model at a time. Orange marks an attempt ready for self-review. Automatic pronunciation judgments and alignment inside multiword recordings remain pending.

- Added a two-word timing pilot for هَذَا قَلَمٌ using measured boundaries in both bundled voices. Replacing a voice does not apply the previous recording's timings to the new upload.
- Extended local reading practice to all published single-token audio models and the pilot phrase. Automatic pronunciation grading and timing for the rest of the phrases remain pending.

### Fourth and fifth Arabic units

- Added five-language support for the titles, explanations, questions, handwriting directions and oral tasks in twelve adult and child lessons. Existing translated hints apply to these lessons. Arabic practice material and audio remain in Arabic.
- Expanded curriculum integrity coverage to 30 lessons across both tracks. Later units still need editorial translation of lesson instructions and questions. Translation of separate unit assessment content is outside this change.

### Production Academy identity migration

- Created a Cloudflare D1 Time Travel bookmark before applying the existing additive identity migration. The schema inspection confirmed all four identity tables were missing before the change. Applied the migration and verified all four tables were present afterward.
- The production identity health endpoint now returns HTTP 200 with status ready, and the production account endpoint returns HTTP 401 without a session. The local invitation, activation and sign-in integration test passed. Production sign-in with a dedicated test member still needs verification. Trial publication remains pending. No additional expenses.

- Production browser verification reused the existing synthetic student. Verified invitation issuance from the administrator dashboard, first activation, sign-in with student role, session persistence after reload, and logout. The account page accurately reported that the free trial is unavailable. No invitation was sent by email.

### Three-day Arabic beginner trial

- Opened a three-day, card-free introductory trial for signed-in eligible students and parents. The Worker only enables it when both tracks have published trial lessons and matching baseline/exit forms. The account links to a guided study page for the first unit in each track.
- The guided route uses the existing visual recognition assessments and reports only the recorded change. Results stay on the current browser. The public introductory lessons are still open, and starting a trial does not create a paid subscription.
- The Worker integration test covers the published configuration, missing-assessment handling, trial start, repeat rejection, audit, and expiry. Adaptive placement, cross-device progress, and billing remain pending.

- The guided trial now asks learners to complete a separate visual baseline before presenting study recommendations. A complete card match suggests the last lesson, and other results suggest starting at the first lesson. The parallel exit activity appears after the lesson list. Existing general-course records remain in their original browser storage.

- Guided trial assessments now retain the positions of missed cards for focused review. When the only missed card is thāʾ in the adult track or tāʾ in the child track, the guide offers the second lesson. Previously saved total-only scores remain readable.

- Added instructional translations in all five support languages for the six lessons in Arabic reading unit six across both tracks. Existing Arabic examples, models and recordings remain in Arabic. The curriculum test now checks the first 36 lessons.

- Added instructional translations in all five support languages for the six lessons in Arabic reading unit seven across both tracks. The curriculum test now checks the first 42 lessons.

### One public entry point for learners

- The home page now leads with the Academy learning link. The learner can choose a track and explanation language, open the account or trial, and resume the last opened lesson on the same browser. The account return links carry the selected track and language.
- The signed-out account offers Sign in and New account with no role selection. New account explains the current invitation route. Public self-registration and email delivery are the next identity batch.

### Unified self-registration and recovery

- Implemented the single-account email registration flow and password recovery for learner accounts. Email completion is single-use, with hashed short-lived links. Registration always creates a student account; a submitted role cannot change it. Password recovery revokes previous learner sessions.
- The UI retains the invitation route until the Worker can read the new email-link table and has its email sender configuration. Production activation requires applying `worker/academy-email-migration.sql`, configuring a verified sender and providing the Worker secrets `ACADEMY_RESEND_KEY` and `ACADEMY_EMAIL_FROM`. No provider account was opened, no paid service was enabled and no live email was sent.
- Integration tests cover registration and recovery using simulated email delivery. Real mailbox delivery and end-to-end production signup remain pending.

- Applied the additive email-link migration to production D1 after checking the Time Travel bookmark. Confirmed the table exists. Registration remains gated on email sender configuration and a successful real delivery test.

- Added previous and next lesson navigation, a return action to the relevant lesson list, and a shortcut from the last trial lesson to the final assessment. Navigation labels are localized in all five explanation languages.

- Lessons now open in a dedicated reading view with a persistent back control, a single activity at a time, progress through the activity sequence, and lesson navigation at the ends. Leaving an activity pauses its audio and releases an active microphone recording. Applied to the public catalog and guided trial.

- The resume button restores the last activity that was open in the current browser, including when a learner goes back to review. Regular lesson opening retains the first-unfinished behavior, and a removed activity falls back safely.

- Added a collapsible lesson activity list with the current activity marked. Learners can jump to a specific section without leaving the focused lesson view or changing recorded exercise scores.

- Simplified the public learner dashboard. The main study action starts the first published lesson or resumes the saved one. The level selector, review report and memorization tools are collapsible so they remain available without crowding the entry screen.

- Public lessons now have direct links. Reloading a lesson restores its saved activity on the same browser, and browser Back returns to the catalog when the lesson was opened from it. Trial navigation still follows the guided assessment flow.

- Student listening activities now present a large Listen/Pause button and collapsible voice, speed and seeking controls. Editor preview continues to show the full player.

- Exercise feedback now explains empty submissions, missing vowel marks and responses that require teacher review. Learners can turn off automatic activity advancement, and changing an answer cancels any pending auto-advance.

### 2026-12-05 account access and curriculum inventory

- Production account activation was completed for the owner's learner login using an administrator-issued link. A permanent free grant for all languages was created in the authenticated administration panel and verified on the account page. The grant does not depend on starting the three-day trial. Administrator login and learner login remain separate sessions, even when they use the same email address.
- The production account page reports the permanent grant, and the Academy student page opens the published lessons under the same browser session. Email registration and password-reset delivery remain disabled because no email sender is configured. New learners still need an administrator-created account and activation link.
- Audited the current curriculum inventory. There are 101 approved and published lessons, all in adult level 1 (49) and child preparatory level 1 (52). Adult levels 2–9 and child levels 2–15 have level names and planned structure, but no published lessons yet. Help translations cover instructional text for the first seven reading units. Lesson titles and block instructions in units 8–18 still need translation review.
- `node --test academy/*.test.mjs` passed 21 tests on commit `075390a`. No paid service was activated.
- Before this inventory audit, preserved the workspace's local uncommitted changes on a stash and a local backup branch, then synchronized the working branch to the latest fetched `origin/main` commit. No production deployment was made in this step.
- Added five-language labels for the unit and lesson titles in the adult and child Arabic reading units 8–18. The Arabic exercise directions and lesson bodies in these units remain untranslated, so the title translations do not complete multilingual beginner instruction.
- Added five-language labels for all nine adult and fifteen child level names to help learners navigate the course selector.
- Added English, French, Spanish, Malay and Turkish help text for reading, comprehension prompts, handwriting and oral practice in all six lessons of unit 8 and the adult lessons in units 9–10. Child lessons in units 9–10 and the remaining Arabic directions in units 11–18 still need translation.

### Audio editing and site text translation status (2026-12-05)

- Added a manager-only audio editor with local microphone capture or audio-file import, waveform selection, start/end percentages, optional trim, gain (1–200%), simple noise-gate reduction, delay-based reverb, fade-in end and fade-out start positions, and optional normalization to 1–100% over the selected range or full source.
- Processed speech exports as mono 16 kHz PCM WAV, previews before upload, enforces the existing 4 MB upload ceiling, and publishes as an administrator-selected lesson voice. The student player prefers a human WAV when present and retains the existing MP3/TTS fallback.
- Worker upload validation accepts only expected lesson recording IDs, valid MP3 or PCM WAV, same-origin authenticated administrator requests, and retains the audit event. The client-side noise reduction is a basic noise gate, not studio-grade denoising.
- Arabic source edits now call Cloudflare Workers AI's `@cf/meta/m2m100-1.2b` and refresh the public site's English/French values automatically. Manually edited English/French fields are preserved as independent overrides; automatic output is labelled for editorial review.
- Translation calls use the free Workers AI allocation only: the Worker reserves against a 3,000 estimated-Neuron daily application budget in the existing audit log and fails closed when the budget cannot be reserved. The account dashboard showed Workers Free; Cloudflare documents that over-quota Workers AI operations fail on Free rather than charging an overage. No plan upgrade or billing setting was changed. The account has a separate pre-existing R2 Paid subscription, which was not changed.
- Added translation tests for automatic updates, manual override isolation, provider failure and daily budget exhaustion. `node --test academy/*.test.mjs` passes 32 tests; the static build and Wrangler deployment dry-run pass. Commit `252270b` passed Academy tests, Pages deployment and Worker deployment/health check. The actual model output has not yet been exercised against production copy, to avoid replacing live English/French wording as a test; no audio recording was uploaded.
- Remaining: website translation currently covers the configured Arabic, English and French fields; Spanish, Malay and Turkish are not public-site locales yet. Main-site text editing currently covers the 72 configured text keys plus logo and hero image; literal text outside those fields still needs an inline/page-level editing mechanism.

### Editable public-site copy expansion (2026-12-05)

- Added editable locale fields for site identity and metadata, Academy heading, accessible labels, product detail actions, catalog headings/search/empty states, and contact-form status copy. Product/catalog and contact scripts now read the shared locale dictionaries instead of maintaining separate copies of those strings.
- Arabic, English and French values are present for every new key. The existing manager Site Content editor displays these keys with Arabic descriptions. Arabic fields continue through the deployed auto-translation service; English and French edits remain manual overrides.
- Fixed the previously blank `contact_mail_notice` value and made the document title and search description respond to the selected language. Added a refresh event so the product catalog re-renders when published copy edits load.
- Verified the deployed Arabic/English/French home page and the French catalog page in the browser. Verified the authenticated manager editor lists the added keys. Deployment commit `cdbbe53` completed Pages run 259, Worker run 52 and Academy tests run 85 successfully; local validation passed 34 tests, JavaScript syntax checks, `git diff --check`, and static build.
- Remaining: Arabic catalog/product edits do not yet auto-translate the product's title/details; editor interface strings and Academy student/studio controls remain mostly code-managed or use their separate translation/editor systems. Phone viewport was not available in this browser check. Spanish, Malay and Turkish public-site locale controls remain future work.

### Automatic translation for published product copy (2026-12-05)

- Updated the authenticated published-book/course editor so saving Arabic title, description, details or button text refreshes non-manual English and French values. Each field tracks its own manual/automatic/pending state; manual locale edits remain unchanged when Arabic is revised.
- Product translations use the same Cloudflare Workers AI binding and shared free daily neuron reservation as site copy. If the AI binding, budget reservation or translation call is unavailable, the Arabic edit still saves and the affected fields are reported for review.
- The public catalog endpoint already merges these locale edits into the public catalog on load; the admin editor reports the translation result after saving. Cover images remain independently selected per locale.
- Added three Worker integration tests for automatic translation, manual overrides, and budget failure. All 37 Academy/Worker tests pass, static build passes, and Wrangler 4.171.0 dry-run confirms the catalog code and AI/D1/R2 bindings compile. Production deployment and live edit verification are pending this commit.

### Editable and localized Academy lesson copy (2026-12-05)

- Added a language selector to the administrator's published-lesson editor for Arabic, English, French, Spanish, Malay and Turkish. Arabic saves remain the source and request automatic translation of editable lesson text; a manual edit in another language is stored separately and never changes Arabic or the other locales.
- The Worker stores translated lesson copy in separate D1 content rows, preserves manual translations during later Arabic edits, records administrator audit events, and labels failed or stale automatic translations for review. If translation is unavailable, the system does not present Arabic source text as if it were a translation.
- The learner lesson view now reads the chosen help language's saved title, image description, exercise prompt, hint and explanatory text while preserving Arabic practice items and answers. Existing curated translation dictionaries remain the fallback when an automatic translation is pending.
- Added Worker integration tests for all five target locales, public retrieval, manual-override isolation and AI failure. All 41 academy/Worker tests pass; embedded administration JavaScript parses, learner/Worker scripts pass syntax checks, and `git diff --check` passes.
- Pending: review actual AI output for linguistic quality, check the live administrator and mobile student flows after deployment, and translate existing approved lessons that have not yet been edited. Automatic translation is a draft aid and still requires editorial review; it does not replace the learner's interface-language controls or create independent curricula for other languages.

### Bulk translation and resumable lesson processing (2026-12-05)

- Added a manager action to process all approved and published lessons in one queue for English, French, Spanish, Malay and Turkish. The queue saves its position in this administrator's browser after each completed lesson, can be stopped, and resumes without retranslating unchanged automatic copy.
- The Worker now detects an unchanged Arabic source and reuses its saved automatic translations, while still retrying locales marked pending and preserving manual translations. If the free daily translation budget is reached or the provider fails, processing pauses at that lesson and keeps the resume point.
- The queue uses the existing AI binding and daily budget guard; it introduces no paid service and no schema migration. Translation output remains flagged as automatic and needs linguistic review.
- Added tests for idempotent bulk retries, saved queue controls, manual override preservation, and failed translations. All 43 Academy tests pass; embedded manager JS parses, learner/Worker syntax checks and `git diff --check` pass. Wrangler dry-run and production deployment are still pending this commit.

### App-like Academy entry and installable student PWA (2026-12-05)

- Featured the Academy card directly after the homepage hero and retained its main call to action.
- Added a separate Academy web manifest and `/academy/` service worker. Students can install it as a standalone app where supported; iPhone/iPad users receive the Safari "Add to Home Screen" steps. The Academy remains available as an ordinary website.
- Reworked the learner page into an app-style dashboard with a labeled bottom navigation for start, lessons, memorisation and progress. The navigation stays out of the focused lesson screen. Navigation labels and installation guidance use all five learner support languages.
- Added a network-first offline shell for the lesson page and curriculum structure. Previously visited lesson resources can be served from cache; the system does not cache large audio files, and account services still require connectivity.
- Added three PWA shell checks. All 46 Academy tests, static build, JavaScript syntax checks and `git diff --check` pass. The homepage and learner flows still need post-deployment visual checks on phone and desktop, and actual installation needs a physical device check.

### Arabic adult curriculum — level 2, first authored sequence (2026-12-06)

- Added eight published lessons in four ordered units for adult level 2: daily routines and word classes; nominal and verbal sentences; pronoun reference in a clinic visit; demonstratives and a reading habit. Each lesson has an original vocalized reading, comprehension, focused language application, separate writing and speaking prompts, and a memorisation task with meaning and application checks. The first unit exercises all three word classes; the clinic unit includes a modelled, vocalized appointment dialogue. Memorisation records the actual selected lines rather than only a task instruction.
- Reviewed the corresponding sections of *تكلّم العربية!، المستوى الثاني* (PDF pages 4–11, 12–17, 18–29 and 30–37) for sequence and exercise methodology. The Academy passages and activities are newly authored; no source passage is reproduced. The book has not been reviewed in full.
- Added English, French, Spanish, Malay and Turkish translations for the eight learner-facing reading passages and directions, plus unit and lesson names. Unit entry and exit forms use separate paired passages and include translated passage support.
- Added independent teacher-review criteria for oral and written expression and a spaced memorisation checklist to every lesson. This curriculum metadata and the lesson activities do not yet enforce advancement through a server-side oral/writing gate; that remains a separate product task.
- Added level-two integrity tests. `node --test academy/*.test.mjs` passes 49 tests; `python3 scripts/build.py` and `git diff --check` pass. The local headless Chromium launcher is unavailable in this environment (the wrapper points to a missing system binary); desktop and phone visual checks are pending a browser with an installed runtime.
- Remaining: adult level 2 still needs the remaining planned units; adult levels 3–9 and all 15 children's levels have not been authored as complete curricula. The five-language help is a learner aid around Arabic study, not independent curricula for those languages. No new paid service, recording or deployment was used in this batch.

### Learner page startup reliability (2026-12-06)

- Browser verification of the published curriculum batch found that the student page could remain visually empty while optional administrator overrides and audio metadata requests were awaited. Changed those requests to load in the background and refresh the current lesson/list when available; the static curriculum is no longer held behind these optional calls.
- Added a startup regression test. Local verification: 50 Academy/Worker tests, static build, JavaScript syntax check and `git diff --check` pass. The fix still requires a fresh production deploy and a repeat live-page check before the learner view can be called verified.


### 2026-12-06 learner page startup fix

- The live `student.html` shell and `curriculum.json` loaded, but the learner list remained empty. Directly checking the served module URLs found `adult-level2-help.js` returned HTTP 404.
- Root cause: the static Pages build copied the new lesson translation module into the repository but omitted it from its explicit Academy asset list. That missing ES module prevented the browser from evaluating the entire student application.
- Added the module to the public build and made the build fail if a student, studio, lab, exercise, meeting, or review entry point imports a local module that was not copied. Local build now contains the missing module.
- Release `ab4c0cff` is live on Cloudflare Pages. The learner page and lesson were verified at a 1363 CSS-pixel desktop viewport with no horizontal overflow; phone-sized device emulation remains unverified in this browser session.

- A live lesson review exposed poor stored machine translations overriding the reviewed beginner-language tables. The display now uses administrator-approved/manual text first and curated lesson translations second. Unreviewed automatic text is withheld from learners.
- Added regression tests for translation priority. Local and GitHub Actions test suites pass (56 tests); the static build includes a module-graph check.
- The translation-precedence fix is live and verified in the first adult reading lesson across English, French, Spanish, Malay and Turkish. Mobile device emulation is not available in the current browser session; device-specific touch behavior remains unverified.

- A five-language live pass found that short Arabic letter tokens were mistranslated by the stored automatic outputs (for example, بَ as “B is”). Learner pages now show only manual or curated translations; automatic outputs remain in the admin data but are withheld pending review. Added reviewed translations for the first adult lesson’s visual board and both letter-audio cues in all five support languages.
- Regression tests now cover withheld automatic text and five-language letter-audio copy. The student cache key changed for this release. The new module loaded on the live learner page, and the reviewed title, lesson text, board prompt and audio cues rendered in all five support languages.


## 2026-12-08 — Shared Meet pilot (development branch, NOT deployed)
- Baseline main: 575bfa5167acc39f0e4c52bd6c453bd43a5e6bab; code backup: backup-2026-12-08-pre-meet.
- Added product-neutral two-person room state, SQLite Durable Object adapter, authenticated MyProf routes, browser pilot, tests and CI. Wamdah is a separate namespace in the core only; no Wamdah authentication, deployment or account sharing enabled.
- Host authorization uses existing verified Academy sessions and owner/admin/teacher roles. No existing D1 table or student data changed. Rooms expire after 24 hours; users must export the board before end. Board sync is polling at stroke completion, not continuous remote pointer animation. STUN only in pilot; TURN, remote-network testing, secure durable lesson archive, PDF annotation, reconnect and group media remain required before release.
- The public local workspace remains unchanged in behavior. Pilot uses the Worker origin for strict first-party session cookies. Self-registration depends on existing email configuration, which was not verified live.
- Release gate: CI green, isolated Worker deployment, free-plan check and two authenticated accounts on different networks; verify media, permissions, reload, board export and account email flow. Do not claim production readiness until verified.

- Added integration tests for authenticated HTTP routing. An initial failure identified an incorrectly escaped token regex; corrected it, and the run 48102931648 passed. Added client-generation fencing for page reloads (new room test); browser and WAN reconnection remain unverified. Previous production Pages build and Academy test run both reported success on baseline main; direct public endpoint fetch from the current environment was unavailable.


### 2026-12-08 — Meet pilot second batch (not deployed)
- Added WebRTC data channel for provisional remote ink during pointer movement; completed strokes still use the authoritative persisted room board. Added manual reconnect and bounded automatic recovery, stale client fencing, and offer/answer role checks.
- Added optional self-hosted coturn REST-compatible short-lived credentials, only for an admitted active participant. No relay provisioned or enabled, no paid service activated. For an existing independently hosted coturn server configure MEET_TURN_URLS and MEET_TURN_ENABLED, with MEET_TURN_SECRET as a Worker secret; never commit the secret. Verify relay connectivity and operating costs before enabling.
- Shared teaching images are host-only, JPEG compressed in the browser to 24,000 characters, separate from ink; the original file is untouched. PDF rendering, full-resolution document sharing, archive and multipage boards remain outstanding.
- 12 unit/integration tests and syntax checks passed in run 48103892302; browser smoke added for two isolated Chromium contexts with synthetic audio/video, invitation, waiting, permission, live ink and image recovery. Initial browser setup failed because Ubuntu 26.04 was unsupported by the pinned Playwright release; runner pinned to Ubuntu 24.04. An image regex syntax failure was corrected in 0c47da19. New tests queued; do not mark browser or WAN tests as passed until confirmed. Test identities and storage are simulated, not production.
- Production public URL/Worker/email-status checks unavailable from this session; no production DB changes, no merge or deployment. Next gate: green browser/Worker dry-run, then controlled deployment and actual two-network teacher/student trial.


### 2026-12-08 — Product priority changed: Wamdah Meet first
- User chose https://wamdah.ca/meet as the canonical direct link, with Wamdah Meet finished before reusing its settings in MyProf Meet. The common engine is preserved and both adapters use it.
- Added synchronized boards with up to eight separate pages and host JSON export. Page switching and stale-page rejection have unit coverage. PDF and rich text remain pending.
- Wamdah standalone Worker entry, separate SQLite Durable Object identities and room bindings, standalone account form, secure cookie, registration invite gate and logout; no MyProf D1 or R2 bindings. Pilot email addresses are NOT verified, registration remains disabled until a separate invite secret is configured. No public registration/recovery or production approval yet.
- Standalone Wamdah Worker bundling and unit tests succeeded (Actions 48106416534 and 48106519714). Prior browser smoke failed at receiving media (run 48105633150); added diagnostic instrumentation and a test-only Chromium flag. Do not claim media works until browser and two-network tests pass.
- Wamdah studio repository qurati-cloud/qurati-cloud.github.io main: added meet.html, meet-icon.svg and app card, excluded Meet from studio service worker cache. Code backup backup-2026-12-08-pre-wamdah-meet. Cloudflare Pages source and live deployment not confirmed; do not overwrite Pages with an unverified static mirror.
- Added separate pilot deployment workflow using existing Cloudflare authorization if present, no production routes or invite secret, checks public page and blocks unauthenticated access. No paid service activation; direct domain route still requires verification and an actual deployment. Keep MyProf main unchanged.

- Live pilot deployed to https://wamdah-meet-pilot.quraaty.workers.dev/meet in Actions 48106715838; immediate request returned 404 but independent follow-up 48106921213 confirmed HTTP 200, account page HTTP 200, anonymous create HTTP 401 and invalid registration invite HTTP 403. All 16 unit/integration tests passed. The studio and /meet returned HTTP 200 but did not contain Wamdah Meet (old Pages fallback). Attempt to bind only wamdah.ca/meet and wamdah.ca/meet/* in run 48107129213 uploaded the Worker but Cloudflare rejected route update with "No access to the specified resource". Do not report canonical route connected. Owner may add the two Worker routes in Cloudflare dashboard, or authorize Zone Workers Routes Edit for wamdah.ca. No paid feature enabled. Browser smoke now prioritizes Wamdah account creation; media is still unverified.

- Owner manually added the two canonical routes; live check 48110507880 verified wamdah.ca/meet, account, script, authorization and unchanged studio root. URLs with query parameters may need a trailing wildcard route; exact canonical URL works. Avoid overwriting manually managed triggers.
- Fixed one-way WebRTC media by creating transceivers on the offerer only, then binding answerer senders to the remote-offer transceivers before answering. Browser smoke 48111268950 passed with separate Wamdah account contexts, synthetic two-way media, live ink before commit, shared image, permissions, reload and meeting termination. Same-network simulated identity/storage; actual WAN, TURN and live registered-account calls are still unverified.
- Added Wamdah dark responsive welcome, visible sign-in entry, improved account messages, script version and UTM canonical redirect when request reaches Worker. Release workflow uses versions upload/deploy, not triggers deploy. Pilot registration remains invite-only; no public email verification, recovery or paid services.

### Wamdah v3/v4 — PWA, Arabic annotations, email verification
- v3 deployed via Worker version promotion (run 48113149359); immediate post-deploy asset check hit a transient 404. Independent live check 48113368945 subsequently confirmed HTTP 200 and correct MIME types on canonical HTML, manifest, two PNG icons, SVG, install script, service worker, and app JS. Fixed icon encoding before deployment; tests inflate actual PNG data. PWA scopes its service worker to Meet, never caches private responses, and shows installation instructions when browser native prompt is unavailable. Physical iOS/Android installation not tested.
- Shared board text annotations (RTL/LTR, size 14–100, color and location), validated and stored by server, include undo and JSON export. Wamdah Chromium smoke 48113012617 passed with synchronized page switching and Arabic text, existing two-way synthetic media, live ink, image recovery, permissions and reload. Same-network only; no actual TURN relay enabled.
- Added separate email verification/password recovery using opt-in WAMDAH_RESEND_KEY and WAMDAH_EMAIL_FROM, canonical hash link, 30-minute expiration, one-time consumption, throttling and revocation of prior sessions. Simulated-mail test and Worker bundle succeeded in 48113517241, browser smoke 48113517350 succeeded. No actual email sent, no provider configured or paid service activated. The live account page disables email actions until secrets are set. Legacy invite-only identities are unverified; verified registration replaces unverified identity without transferring its rooms. Session issuance now rechecks the credential atomically after password verification, guarding against reset races. v4 release workflow 48113764537 must be confirmed before claiming v4 deployment.
- Pilot owner may enable temporary registration by adding a Secret named WAMDAH_PILOT_INVITE (at least 24 characters) in wamdah-meet-pilot Worker settings. Do not publish or commit this value. Public registration needs a verified sender and email service. Keep original two domain routes and optionally add meet* only when needed for query-param links. No MyProf main changes.

### Wamdah v5 — PDF and meeting chat
- Added admitted-participant text chat with incremental polling, escaped text display, duplicate suppression, 80-message retained history, 1,000-character limit and five messages/10 seconds per participant. Chat disappears with room expiry (24 hours) and is not yet a long-term archive.
- Added self-hosted pinned PDF.js 5.4.624 browser assets generated in CI, served from the Wamdah Worker. Original PDFs remain on the device, with explicitly selected pages rasterized into JPEG background images and added as new board pages (8 total pages, PDF input 20 MB, per-image 96,000 characters). Existing pages and ink preserved. Some complex/font-dependent PDFs and physical mobile devices remain untested. PDF functionality in MyProf adapter remains disabled until Wamdah completion.
- Added export of all annotated board pages as a locally generated raster PDF, plus existing JSON and PNG export. Added streaming request-size limit (100,000 bytes). Unit and browser import/chat tests passed in run 48114602019; full export test added in later commit, pending release gate. v5 workflow 48114951381 requires full browser pass before promotion and verifies public assets after deployment. Do not claim v5 is live until its run is confirmed.
- Live-registration blocker remains: owner must set WAMDAH_PILOT_INVITE as a Worker secret (24+ characters) for a closed pilot or configure independent verified sender and email transport. No paid service enabled, no MyProf main deployment, no domain changes. WAN/TURN testing still outstanding.

### Wamdah v6/v7 — groups, scheduling, storage safety
- Group mesh (4 participants total) is opt-in and Wamdah-only: per-member waiting, admission, rejection, write permission, removal, targeted SDP/ICE with stale-client fencing, group text chat, and independent incoming media tiles. Existing individual room engine retained. Server tests and bundle succeeded (48115640076); four-context browser gate has not yet been confirmed. Group pen preview is still server-polled, not live data-channel preview. No SFU/paid TURN; four-participant WAN load not verified.
- v5 full PDF import/export/browser test succeeded in 48114840456, but release run 48114951381 timed out downloading Ubuntu dependencies before browser test, so no v5 promotion. Initial group smoke 48115724550 failed at same-tab invite navigation: fixed reading latest hash on join and hashchange handling. Separated dependency installation timeout from functional test. Subsequent release gates 48116946248 and 48117528062 must be checked before claiming production deployment.
- Backup branch backup-2026-12-08-pre-meet-storage-schedule created before storage/schedule changes. Room storage now uses atomic bounded JSON chunks, migrates existing room keys on first mutation, reads legacy state, cleans stale chunks; regression test passes. Older binaries cannot read the new storage format, so rollback must retain chunk-aware reader; never blindly roll back after migration.
- Added scheduled links for individual/group meetings up to 30 days ahead, admission opens 15 minutes early, expiry 24 hours after scheduled start, private owner index of latest 100 created meetings (title/date/mode/link/end marker), cancel/end, and link copy. Uses existing independent identity DO namespace with distinct owner index names; no MyProf account changes, no email notification, recurrence, recording or permanent transcript. Schedule times use device time and are stored as UTC epoch. Server schedule/history tests and build passed in 48117354188; browser schedule and group checks still pending. Release run 48117528062 checks all before promotion.

### Wamdah v8 — recurring meetings and confirmed v7 browser tests
- Run 48117497505 passed 27/27 server tests and the actual Chromium loopback smoke: 4 independent account/browser contexts, all 12 incoming media paths, admission, distinct write permission, group chat, removal, leave, PDF import/export, scheduled invitation, private history, early-entry gate and cancellation. Same-network synthetic media and mock storage/identity transport; WAN and physical devices still unverified.
- Added Wamdah-only schedule-series endpoint (daily/weekly UI; 2–8 distinct occurrences within 30 days, at least one hour apart). Device-local time is advanced by calendar days, then stored as UTC; separate room per occurrence preserves independent board/chat. Deterministic room IDs scoped to authenticated host and request prevent duplicate room creation on identical retry. Fixed group create to return conflict rather than overwrite existing state. Owner history shows occurrence number. No email/calendar invitations, series-wide cancel/edit, or shared permanent link yet. Each occurrence can be cancelled separately.
- Recurrence unit tests and Worker bundle passed run 48118301797. Full browser series test run 48118341830 and release run 48118390604 remain to be verified. Updated release workflow to cancel superseded queued/running releases in the same concurrency group because older v6 release was blocked by slow dependencies. Do not claim official deployment before successful promotion/live check. No paid service or MyProf main change.

### Wamdah v9 — bounded attachments and consensual local recording
- v8 was promoted and the canonical route verified successfully in 48118390604; recurring schedule browser tests passed 48118341830. v8 is the last confirmed deployed version before v9.
- Added room-only file sharing for admitted members, 4 files max, 512 KiB per file, chunks of 48,000 base64 characters, explicitly allowed extensions PDF/PNG/JPEG/TXT/DOCX/XLSX/PPTX, no inline rendering, authenticated downloads, owner/host removal, temporary room expiry. No antivirus/content scanning or high-load tests; stored in existing bounded chunked DO room state, not external R2. File contents excluded from polls but state still read internally; larger attachments require separate storage.
- Added host-initiated in-app recording with unanimous explicit participant approval, visible recording indicator, cancellation/withdrawal, admission block during consent/recording, roster/client changes invalidate consent, timeout, fail-closed on failed polling. Local MediaRecorder uses board canvas, up to four video tiles and mixed local/remote audio; 15 minute and approximately 100 MiB cap, download on device only, not uploaded. Consent revocation propagates by polling, not instantly; cannot prevent external screen recorders. Browser support and physical devices unverified. Recordings must be downloaded before leaving/reloading.
- Unit tests and bundle passed 48120895219 and 48120950741. Extended browser test verifies multi-chunk transfer byte-for-byte, delete, local recording download and withdrawal; run 48120950740 pending. Production release gate 48121019346 pending. No changes to MyProf main, no paid service. Still need real email registration and external-network calls, group live pen preview, language polish and owner administration.

### Wamdah v10/v11 — administrator, accounts, live ink and three languages
- v9 verified and promoted at 48121019346; full browser tests passed 48120950740. Production is confirmed v9 until later release passes.
- Created source backup branch backup-2026-12-08-pre-meet-admin. New /meet/admin dashboard uses an independently configured WAMDAH_ADMIN_KEY secret of 32+ characters, in-memory only in the browser, constant-time hashed comparison, failed-key throttling, same-origin requests. Without the secret, admin API returns 503. No owner secret was set or transmitted. Account directory records email/key and registration/login timestamps for accounts touched after upgrade; lookup by email can find existing accounts. Listing paginates 50; no password hashes, tokens, board, recording or chat exposure. Admin can grant host/participant role and suspend/reactivate, invalidating sessions on suspension. Host demotion prevents new rooms, not automatically closing rooms already hosted. Old account identifiers and stored meetings remain unchanged on role updates.
- Signed-in profile allows editing name (used in new meetings/waiting queues) and password change with current-password verification, bounded attempts, all sessions and pending reset link revoked. No email provider required for signed-in password change. User email verification is still disabled without configured provider. Group data-channel previews now render transient ink before authoritative stroke commit, permission-aware, bounded and cleared by page/room changes. Browser tests including admin lookup/role/suspension and precommit group preview passed 48125329819 after fixing original MyProf actor shape regression.
- Added Arabic/English/French UI catalog, language picker, scoped cookie, LTR for English/French, localized main/account/admin scripts and install hints; never translates chat, names, titles or annotations. Localization unit tests and worker build passed 48126150274; full mixed-language browser test and v11 production gate 48126284222 still pending at time of writing. Some specialized error codes and residual phrases may need linguistic review; no machine translation service or paid API used. Language switching blocks during an active meeting and warns about losing a local recording link.
- Next: activate admin and invite pilot secrets manually in existing Worker settings (no values in repo/chat), configure verified email sender only with owner consent, WAN/TURN and mobile checks, visual/translation polish, then MyProf adapter rollout after Wamdah approval. No changes to main deployment or Cloudflare domain routes.

### Wamdah v12 — normal sign-up, owner-only administration, preflight and mobile
- v11 release 48126284222 succeeded, including multilingual browser smoke and production route checks.
- Owner explicitly requested the same general Wamdah studio administrator email for Meet, with ordinary account login and no recurring admin key. The configured owner fingerprint is derived from that designated email; server authentication grants administration only after verified-email account login. The old admin-key interface and authorization are removed. The owner link is hidden for ordinary accounts, direct admin page/API deny unauthorized requests, and owner suspension is blocked. No plaintext owner email or password committed. Actual owner activation remains blocked by unconfigured email delivery; do not claim the owner account was verified.
- Ordinary registration no longer requires an invitation; per-IP registration rate limit and account password/session controls remain. Such accounts have explicitly unverified email until verification is configured; email-based recovery requires a verified address. Owner-address registration is reserved for verified-email flow.
- Device check page locally tests camera/mic, reports server connectivity; no media uploaded. Added focused board, collapsible mobile files/chat, camera quality options, non-identifying peer transport summaries, platform-detected PWA installation. OS/browser confirmation remains required, especially iOS and Safari. WAN relay, actual mobile installation and physical device tests still outstanding.
- Release 48128325072 triggered with ordinary signup, verified owner-only admin, multilingual and device/mobile test gates. Do not claim production v12 before completed promotion and live checks. No paid service enabled, MyProf main unchanged.

- v12 release 48128325072 passed server tests and syntax but failed browser confirmation because same-page hash navigation did not initialize the activation form; no production promotion occurred. Fixed confirmation hashchange reload and test synchronization. Added optional one-time owner provisioning at /meet/owner-setup via WAMDAH_OWNER_SETUP (32+ chars), reserved owner fingerprint, per-IP throttling, atomic create-only account guard. Provisioned owner can sign in normally and administer without email transport; email verification remains explicitly false until actually verified. Existing accounts cannot be overwritten through provisioning. Remove setup secret after use. Owner fingerprint was locally checked against the previously designated studio email. No secret value set or exposed. Tests and retry release 48129092305 pending. v11 remains last confirmed production version until successful live verification.

### v13/v14 — signed-in home and registration
- Owner screenshot confirmed actual login and admin navigation, but visitor home remained. v13 server-renders signed-in tools and hides visitor sign-in link and manual check; fresh client path /meet/client-v13.js. Release 48132873716 promoted successfully and public HTTP checks passed, but additional live Chromium initialization timed out; not fully verified in production. Automatic check now sets data-account-checked on completion, and live check reports errors/status if it fails.
- v14 adds first and last name at manual registration, distinct signup/login forms, stores full name and opt-in 30-day persistent session (8 hours when unchecked), keeps password only in existing hashed credential store; never authenticates merely by email. Signup immediately issues a session. Existing accounts compatible. Browser autocomplete attributes and multilingual labels added. OAuth Google/Apple/Microsoft placeholders explicitly disabled: actual federated authentication and provider client credentials not configured; no claim of functionality. Do not auto-link accounts based only on matching email. No paid service enabled. v14 full regression/release is triggered by commit e5da262194ad12d20f6049226e32445e05d04a0d; verify before claiming live.

### v15 — verified manual registration and simplified accounts
- v14 production promotion and HTTP checks succeeded in 48133621684, but real production Chromium initialization revealed ReferenceError: __name is not defined (bundler-injected helper in stringified client functions). v15 provides local helper and retains a real-browser production gate. Do not claim live fixed until gate succeeds.
- Replaced crowded account UI with sign-in and new-account tabs, removed nonfunctional external-provider buttons, separated authenticated profile. New account registration stores pending hashed credentials and names, sends one-time 30-minute verification link; no session before confirmation. Same browser proves registration using HttpOnly cookie; other devices request the already chosen password (prevents verifying an attacker-created account by clicking unsolicited mail). Existing owner and accounts retain IDs, credentials and data. No mail transport configured; new signup fails closed until WAMDAH_RESEND_KEY and WAMDAH_EMAIL_FROM are set. Old registration-link endpoint limited to existing unverified accounts and owner; password resets remain verified-only. Tests with simulated mail, unit and bundle pass in 48135229464, shared browser run 48135280913 succeeded. v15 release commit fb90e294bf64133bb1a1d23fd220aa1f6cc677ac, verify production before claiming deployment. Real email delivery, real external-network lesson and teaching usability remain launch gates. No paid service activated.

### v16 — Firebase Auth integration (activation pending)
- Source backup backup-2026-12-08-pre-firebase-meet created. Added optional dedicated Firebase Auth REST adapter using WAMDAH_FIREBASE_API_KEY. New signup sends Firebase's verification email; login exchanges password for Firebase ID token and checks server-side account lookup including emailVerified, exact normalized email, UID and disabled status. Firebase UID pinned to new local account; existing local identities including owner never auto-linked/overwritten. Local app session is independent, existing logout/suspension works. Firebase password reset/resend supported; existing local accounts continue existing recovery system. Firebase-hosted password reset does not immediately revoke existing local sessions; review before production use. Direct Google/Apple/Microsoft sign-in not enabled in this batch. Firebase login stores full display name; separate structured name fields for Firebase users not yet migrated. No new cloud project or credentials created by connector. Real email delivery requires dedicated Spark project, enable Email/Password, authorized domain wamdah.ca, configure Firebase Web API key as Worker secret. Use Firebase hosted email action page with continue URL to /meet/account. No paid service enabled.
- Mocked Firebase registration/verification/login/resend/reset and legacy isolation tests and bundle passed 48137193362 and 48137236176. Production gate commit 6d1e352a7c4708d1b7f4d195af05f34315cb590f pending; real Firebase email and browser tests not yet performed. Preserve legacy owner and all meeting data; no migration or MyProf main changes.

### Board paragraph alignment and meeting labels
- User confirmed real Firebase registration and email verification; public readiness check 48144626704 passed. User requested selected paragraph alignment while editing on the board. Added per-newline paragraph alignment (right/center/left/justify), selection-aware toolbar, mixed-alignment preview, canvas/PDF rendering, server validation and persistence. Existing text remains start-aligned by direction. Justification applies to wrapped non-final lines on browsers supporting canvas wordSpacing; exact editor and rendered line breaks may differ with viewport. Unit/build passed 48145291040; browser and production gates remain to be checked. Wamdah labels now individual/group; four-person limit unchanged. Release commit 3957a1722cfc093f2c4782d4bf86afc86277a077. No paid service, no change to deployed MyProf.

### Unified meeting creation and expanded mesh capacity
- Wamdah now exposes one create action for all new immediate and scheduled meetings, using group engine from one participant onward. Legacy individual links remain compatible; MyProf create mode unchanged. Hidden legacy UI elements retained for shared client compatibility. Server capacity raised from 4 to 8 including host, signal queue bounded at 768 entries/900 KB, automatic camera profile uses low-resolution settings for group mode, local recorder tiles support up to 8 cameras. Unit test exercises admission of eight, rejection of ninth, and seat reuse; browser smoke targets six independent contexts (30 media paths) and retains legacy two-person test through API. Release commit 018bc3efe8f3abdcdd0c7c47b36cb4d9f63266e7; verify results before claiming production. Eight physical devices/WAN not verified. Full mesh requires quadratic connections; larger classes need separately designed SFU, no paid service authorized or enabled.

### Free-only media quality improvements
- Unified meeting release 48146397195 passed unit, bundle, six-browser test and Worker version promotion; post-deploy script substring assertion failed, so full public verification was incomplete. Capacity remains eight; no further increase pending real-network validation.
- Added bounded per-peer video bitrate based on number of participants, host/guest and screen-share status, with conservative periodic adjustments using candidate-pair bandwidth and RTT when supported. Browser-native congestion control remains active; unsupported sender parameters fall back to bitrate-only or native behavior. Auto capture preserves higher host resolution than students. Added recitation/reading profile disabling noise suppression and automatic gain where supported, retaining echo cancellation; screen content hint detail. Not proof of improved real-world audio or throughput; no guarantee of quality. Added browser test of switching microphone processing and release marker to avoid brittle source substring verification. Release commit d07022ba7e539abade5529125555fa4fb4f82d04; check status before claiming published. No paid services or SFU enabled. Next: physical cross-network class test, bounded reconnect, active-speaker view, class-focused bandwidth presets and subsequent capacity increase based on measured performance.

### Host media moderation and remaining classroom work
- Added host-only authenticated per-member and all-participant media restrictions, inherited by new admissions for bulk locks. Poll exposes permission flags; clients stop disallowed local microphone/camera/screen capture and disable controls, receiving clients suppress disallowed audio/video tracks. Allowing media never starts devices automatically. Video restriction intentionally covers screen sharing as well; separate screen-only permission is future work. Legacy individual links unchanged; new Wamdah meetings use group engine. Mesh does not provide server-side media enforcement against a fully modified client. Added authorization/state tests and browser smoke for targeted microphone lock and bulk video lock. Prior release 48147841541 failed microphone settings assertion in synthetic browser; updated test checks requested constraints rather than device-dependent reported settings. Release commit 5166cc122f515a7c7e4e7499aa494d022ac73b8e; pending verification. No paid service enabled.
- Remaining packages: (1) complete host moderation, raise hand, speaking requests and separate screen permissions; (2) free-only connection quality, reconnect, real cross-network testing, active speaker and evidence-based capacity; (3) board ergonomics including eraser, zoom, selection, typography, persistent lesson archives; (4) classroom interaction, quizzes, timers, student groups; (5) teacher library, student notebooks, assignments and attendance; (6) scheduling/history, mobile/PWA/accessibility/security and full regression; (7) reuse verified engine in MyProf with role/data isolation and existing curricula. Do not claim production before deployment checks.

### Package one remaining moderation functions
- Added independent screen permission (camera lock no longer inherently locks screen), authenticated declared video source, receiving-client filtering, raise/lower hand and request/approve speech, local participant pin, owner-controlled cohost appointment/revocation. Cohost may admit/reject, lock room, moderate ordinary participants and respond to speaking requests; cannot end meeting, appoint other cohosts, control host/other cohosts or set global media defaults. Media permission never forces activation. Screen and camera share the same underlying video track, so source classification relies on cooperating clients; no SFU enforcement. Legacy individual meeting links preserve their existing behavior. Three-language labels, unit and browser tests added. Previous 48149028077 browser regression timed out during PDF page navigation; test now waits for host's page indicator before second click. Release b7b411e45cb4cd583dc9278c6538ba14b56d84d1 pending. Keep package one open until regression and public verification succeed; do not begin package two yet. No paid service enabled.

### Package-one verified; package-two recovery and active speaker
- Package-one release 48149872760 passed unit, six-browser regression, production promotion and real-browser public verification. First package's automated release gate complete; physical cross-network device trials still outstanding.
- Package-two: added remote-speaker detection via inbound audio level or energy deltas, hysteresis and precedence for manual pin. Added bounded automatic group recovery after persistent unhealthy connection, initiated by the offerer side, serialized through polling with three attempts and increasing delay; resets after sustained healthy connectivity. Preserves local capture and board; no forced device activation. Browser regression closes a connected peer and verifies new connection identity and existing local microphone track. Release d2dcf57d7451fbe20802205a3782869b04127403 pending; physical WAN and true audio-level speaker behavior not yet verified. No paid service, no larger capacity claimed; next evaluate bandwidth and cross-network limitations before expanding. Do not start package three before package two acceptance.

### Inline text editor correction requested from screenshot
- Replaced duplicate textarea/preview with a single contenteditable paragraph editor; alignment applied directly to selected paragraph(s), four compact SVG icon buttons (25px), accessible labels, highlighted alignment, plain-text paste, newline and cross-paragraph deletion handling. Preserved existing text storage and canvas/PDF render pipeline. Editor initially clamped within board. Browser regression updated for independent paragraph styles, absent duplicate preview and icon sizes. Release 5494a642fdc8a44e1eb596bb1fd9e865dd9906eb pending. Package-two recovery release 48153566020 succeeded through six-browser and public verification; real cross-network trials remain outstanding. This targeted board correction does not mark package three started or complete.

### Package two: audio priority and network diagnostics
- Inline editor correction release 48154392906 passed all browser, unit and production gates. Added optional audio-first camera preset (160×120 requested, 3 fps, low bitrate), high audio sender priority where browser supports it and 64 kbps recitation / 40 kbps speech audio bitrate ceilings. Browser may ignore unsupported sender settings; no claim of lossless or guaranteed audio quality. Diagnostic panel identifies participants and separately reports audio/video packet loss, audio jitter, RTT, estimated available upload and received frame dimensions/FPS when available; no ICE addresses. Added unit and browser checks. Release caf5a7f918a8694e0bfcf05bf1e9569c11ac8ca1 pending. Physical cross-network and capacity tests outstanding; no increase beyond eight, no paid service. Do not start package three yet.

### Raw recitation requested for precise correction of Quran reading
- Recitation mode now requests echoCancellation=false, noiseSuppression=false, autoGainControl=false, both at capture and live switching; speech mode retains all three. Added visible microphone settings confirmation or warning, headphones advice and removed application-imposed recitation audio bitrate cap while preserving transport priority. Browser/OS/hardware can still process audio; WebRTC codec/compression and network losses remain, not lossless raw PCM. Browser test checks all three requested constraints and visible status. Release cc2eb3d9456a55a3bf7a2314ebcdae8110f0ed54 pending; actual recitation audio requires physical listening verification. No paid service.

- Renamed Wamdah primary meeting button to بدء اجتماع / Start meeting / Démarrer une réunion at owner's request; updated translation and browser assertions. Release ffb099c4d9279bba550dec84f9da8bfa1c16866c pending verification.

### Morning classroom readiness
- Release 48155834418 passed all gates (raw recitation, audio priority, Start meeting label, single inline alignment editor, six-browser regression and public initialization). Preserved this working production version before staging more changes.
- Independent capacity workflow 48156259352 exercises eight browser contexts and 56 media paths without touching production; pending. New local-only device preflight microphone sample (up to ten seconds, no upload), raw processing status, audio/camera preferences remembered on the same browser without starting capture. Added synthetic-device regression and translations. Release c9126991b07e584833ea925cd3285471efcba73f pending. Real two-network test with actual student still required; direct mesh without TURN cannot guarantee connectivity. Keep eight-person cap and no paid service. No package three expansion until package two is validated.

### Eight-seat capacity retest
- Capacity-only run 48156259352 stopped at synthetic account registration, before eight-seat media validation. The fixture registered more than five accounts from the same mock network address, matching the existing signup throttle. Updated the loopback-only browser test to use separate reserved documentation addresses for independent synthetic students; no production auth rate limits changed. Added signup status to test failure diagnostics. Retest workflow commit 9c6bdfec8fa046095ca0c91967bcd2e6817ccf29. Capacity remains eight configured seats, six browser sessions proven in previous release, pending eight-seat and real network tests. Morning stable release 48155834418 remains confirmed. Preflight release 48156686750 pending at time of review.

### Verified eight-seat capacity and network preflight
- Preflight release 48156686750 completed all unit, six-browser and production verification gates. Capacity-only run 48157167040 passed eight independent synthetic browser contexts (56 incoming media paths), recovery and classroom regression, no production deployment. Physical cross-network and actual listening tests remain required. No capacity increase or paid relay provisioned.
- Added explicit local WebRTC data-channel exchange test and STUN discovery to device-check page; no camera/mic capture, no network addresses displayed. STUN discovery is not proof of remote connectivity. Added bounded 12-second deadlines on poll/ICE configuration and backoff up to eight seconds for transient polling failure, preserving current meeting state. Added browser regression for transient server failure and local exchange. Release 25c5466817dc6312f37b24c8f65ee20716847cb4 pending. Package two still awaits real-world connectivity/quality acceptance before larger capacity or package three.

### Physical camera screenshot correction
- Network preflight release 48157895434 passed all gates. User reported a black image with camera physically uncovered. Added camera/microphone/output selection and local preferences reused in meeting capture, browser-supported output routing, independent status, explicit video playback and periodic frame sampling to distinguish dark/black or missing frames from capture permission. No camera imagery is uploaded by preflight. Added synthetic dark-frame browser test and language labels. Release fdf05124eda3fe65bc9a974c34d8ca1160c89957 pending. Physical root cause unknown: actual camera hardware, selected device, OS permissions or other application may be responsible. Selection and diagnostic code cannot guarantee hardware repair. No paid service. No new package started.

### Media reliability and verified camera diagnostics
- Release 48158559860 passed all unit, browser and production verification gates. User confirmed physical camera works after turning on light; black-frame diagnostic and device selection retained.
- Serialized per-peer sender and bitrate updates, guarded duplicate capture requests, retained local preview when signaling briefly fails, and retried pending media updates on next poll. Unavailable explicitly selected device now gives guidance rather than silently selecting a different microphone or camera. Added browser test for transient media-source failure. Release aa38030481e7d353c3f4a425b7845941a54a6c8c pending. No changes to seat cap or paid services; eight-browser test already passed. Package two remains pending physical cross-network trial and final new release verification.

### Whiteboard tools and editable lesson continuation (December 9)
- Release 48266257209 at 7bcdc3622bcf9fd2bbd5a754b8b06f013b21ffbf passed unit, six-browser regression and canonical production verification. Previous media reliability release had passed browser tests but failed public route precheck due to network timeout; verified successor includes media fixes, full-viewport meeting, selective object erase, bounded per-actor redo, whole-text font/bold/italic/underline, line/rectangle/ellipse/triangle and fixed 3x3 grid. Backup branch backup-2026-12-08-before-board-tools exists.
- Implemented host-only atomic reopening of version-1 local editable lesson JSON exports with explicit replacement confirmation, revision guard, page/item/point limits, normalization and ownership stripping, bounded 4MB request (3.9MB file). Added non-persistent teacher laser overlay shared by existing data channel, host-only receiving validation, no inclusion in canvas exports. Added both room-mode unit coverage and browser export/reopen, styled text and pointer tests; translated labels. Release b997d3f2c0171bb0c5c9d2b479a675c4e0f6d414 pending. Saved lesson is a user-managed local file, not cloud library; fonts use installed browser fallback, formatting applies to entire text box, redo limited to removed objects and current page. WAN classroom trial still not verified. No billing changes.
