# v113 Fish in the mouth

- 240 Node tests pass. Mouths measured on flat side views with a measuring grid (mouth open) for the great white, hammerhead and orca. Browser (software WebGL), the chomp slowed six times and photographed: the fish sits in the jaws of all three, tail out towards the viewer, through the head jerks; feeding the shark and hammerhead still reaches the food in 1 to 3 seconds; no page errors.

# v112 Chomping

- 240 Node tests pass. Browser (software WebGL), recorded frame by frame from the drawing: the great white catches a little fish, holds it at his jaw (the yellow fish visible at his mouth), turns towards Jonah, and his mouth opens and closes three times (about 0.4 to 0.6 open, then 0) as the fish gets smaller, then it is gone; the orca does the same with the food, with bits flying off; feeding the shark and orca still takes 1 to 2.5 seconds to reach the food; no page errors.

# v111 Eating

- 240 Node tests pass. Browser (software WebGL), recorded frame by frame from the drawing: the mouth opens (0.7 to 1) as the shark closes in, the little fish is pulled to the mouth over 0.3 seconds, the jaw closes within 0.11 seconds, then the bite move plays; the hammerhead and shark the same with food; still pictures of the great white show the jaw dropping and snout lifting with no bending at 0.15 and 0.7 seconds into the bite (before the drift fix the head bent badly at 0.7 seconds); four feeds each for the hammerhead, shark, orca and fox eaten in 0.5 to 3.5 seconds; the ball still gets 4 kicks; no page errors.

# v110 Sea collection

- 240 Node tests pass (new: the collection starts with the great white, the list is cheapest first, buying never goes twice or into debt, six at a time with the newest first, tapping brings one back, the hammerhead or orca can be the buddy only once he has them, owned friends merge across tablets, every sea friend file is painted and credits The WarVet, and every sea friend's model is saved on first use and its picture with the app).
- Browser (software WebGL): a saved hammerhead buddy became the great white; the row shows 19 pictures, 18 as shadows; first tap asks, second tap buys (balance 700 → 660) and the clownfish swims into the tank; the humpback asks for 300; seven friends bought, six swim; tapping the dolphin calls it to the front; four hunts in a row each caught a little fish in 2 to 8 seconds and the fish came back later; hammerhead buddy with the great white, orca, humpback, dolphin and clownfish swimming; the fox's home has no sea row; feeding the shark still takes 1 to 2.5 seconds; drawing with six friends is about 18% slower in software drawing; no page errors.

# v109 Feeding

- Browser (software WebGL): six feeds in a row each for the orca, shark and fox all eaten in 0.5 to 3 seconds (v107: none in 15 seconds); four feeds each for the hammerhead and shark eaten in 0.5 to 2.5 seconds; the ball still gets 4 kicks from the hammerhead, shark and fox; pictures show the shark's nose at the food and the fox at his bowl; 239 Node tests pass; no page errors.

# v108 3D safety switch on Android

- 239 Node tests pass (new: the old stuck marker is ignored; backgrounding is not a crash; one crash tries 3D again; two in a row make a picture day; a day later 3D is tried again; graphics taken back never make a picture day; the size line is live code). Browser (software WebGL): old v1 marker → 3D on the home screen; one stale start → 3D; two → pictures, the Grown-ups panel explains and Try 3D again brings 3D back at once; picture from 21 h ago → 3D; going to the background while starting leaves no crash marker; graphics taken back → Buddy holds his last frame, and after restore (or a new surface when not restored) the tank draws again with shadows; home-screen framing of the fox and orca matches v107; a fully grown shark and fox fit their homes; no page errors.

# v107 Learn together and daily surprises

- 238 Node tests pass (new: finished days and shown surprises merge across tablets). Browser, orca and fox: with no learning today the book shows and Buddy asks once; after two finished rounds the buddy button sparkles, the book goes, the tenth surprise appears with its spoken name, and all ten show in each home; no page errors.

# v106 Fish keep clear

- 237 Node tests and the sittings flow pass. Browser: steering the shark into the school of fish moved them up to about 1.2 units away from his body, then they returned to their loops; no page errors.

# v105 Hammerhead and great white

- 237 Node tests pass. Updated: every buddy's tricks and care clips exist (the sharks' own swim, head, jaw and body bones are in their files; their tricks come from rigged-model.js); four animals with pictures, words and credits, including the hammerhead's NC licence; a saved big orca opens as the orca; the cache saves the new loader and pictures and the two shark models on first use, and still clears the retired v100–v102 shark files.
- Browser (software WebGL): a save with the big orca opens the orca; the spoken chooser lists four; the hammerhead and the shark each load, swim round the tank, go to the food and eat with a chomp, do a trick at the glass and wear the crown; no page errors.
- Not checked on Jonah's iPad: frame rate with the shark models' skeletons (45 and 42 bones).

# v104 Buddy is Jonah's pet

- 237 Node tests pass, plus the sittings and nightly flow checks. New: needs never fall below their floors however long he is away, a long absence is a nap, care is free, feeding when full is politely refused, a bath, play and cuddles each fill and light their daily picture, a new day brings fresh pictures without losing friendship, friendship grows at most 12 a day, and care merges across tablets.
- Browser (tablet width, software WebGL), orca and fox: the home screen shows the 3D Buddy beside Jonah's picture; the den opens with no lock (learn first on); he moves about by himself; Feed, Play, Bath (rubbing with the pointer), Nap and cuddles each play out and update the needs and pictures; back on the home screen he is awake beside Jonah; in a Sound quest he sits in the corner and cheers after right answers. Evening and night light checked by setting the clock. A crash marker from an earlier visit shows his picture everywhere and care still works. No page errors.
- Not checked on Jonah's iPad: frame rate and memory with the tank, especially switching between the fox and an orca, and the frame copy from the 3D surface to each spot (very fast on a real graphics chip).
- The aquarium model Jonah's dad offered as a reference ("Dolphin Aquarium" by Anushka) was looked at but not used: it is a round diorama of 250,000 triangles; the tank here is built for an orca to swim in.

# v103 Jonah chooses his buddy

- 236 Node tests pass, plus the sittings and nightly flow checks. New: every buddy's tricks, treat, ball, bubbles, nap and idle are animations in its own model file; each orca stores where things to wear go and every mouth part follows its one jaw; the creator is credited inside each orca file; all nine pictures exist; the choice merges across tablets (an older tablet with no choice keeps the newer one); "Fox says" / "Orca says" movement breaks; the shark files are cleared from the saved copy and the 3D models are saved on first use, then served offline.
- glTF validator: both orcas 0 errors. The fox file is the same one used from v76 to v99.
- Browser (tablet width, software WebGL): with no choice saved, the buddy button opens the spoken chooser; picking the fox opens the forest den with leaves, berries and rice ball and "I am Buddy, your fox"; the corner button switches to the big orca (sea, shells, shrimp, squid) and then the orca, each with no errors; a locked game opens the chooser first, then the fox's spoken introduction ("I run one stone", "Slow paws") and the berries treat.
- Not checked on Jonah's tablet: memory use when switching between the fox and an orca several times (each switch frees the previous model and scene).

# v102 realistic shark with a grin

- 234 Node tests pass, plus the sittings and nightly flow checks. New: the model stores where things to wear go, and its skin, teeth and inner cheeks all follow the one jaw. glTF validator: 0 errors (one note: tangents for the normal map are generated by the browser).
- Renders checked side by side with the reference picture: side, front three-quarter, close-up with the jaw open; the belly, gills, eye sockets and teeth checked for painting errors.
- Browser (tablet width): den loads with no errors; treat, ball and bubbles play; scarf, bell, crown and top hat sit on the new shape.

# v101 Buddy coaches focus

- 233 Node tests pass, plus the sittings and nightly flow checks (the sittings flow now sets "learn first" off, as a grown-up would, because it opens the games directly). New: the four treats; bonus shells only for finished focused rounds; "learn first" switched on once and a later grown-up choice kept; den time and naps (nap after 5 minutes of 1-second ticks, no second nap while asleep, wakes after another finished round, 30 minutes or a new day, a long gap never counts as play).
- Browser (tablet width): first tap on a locked play button gives the spoken introduction in order with the moving demo, the speaker button repeats the last instruction, picking squid starts the Sound quest with squid at the end of the path; the second time a short version is spoken. In an addition lesson Buddy moves one stone per answer, chomps the fish after the last answer, the break says and shows "+3 shells", and picking cake starts the next round with cake. Buddy's reminder appears with his picture and is spoken. With 3 seconds of den time left the den says nap time and returns home; the shark button then shows the spoken nap screen.
- Not checked on Jonah's tablet: timing of the spoken introduction with the tablet's own voice (the steps wait about as long as each sentence takes to say).

# v100.1 shark credit

- Credit text and link in Grown-ups › Jonah’s shark; all Node tests pass. The model file is unchanged apart from its built-in credit line.

# v100 great white shark

- 231 Node tests pass, plus the sittings and nightly flow checks. New: every trick and shop action names an animation the shark model has, the head and body bones that things to wear hang on, and the jaw morph; activating the new service worker clears retired fox files and superseded `?v=` copies while keeping Pokémon art, entry pages and current files; "Shark says" movement breaks.
- Model checked with the Khronos glTF validator (0 errors, 0 warnings). Slimmed and original renders compared side by side: no visible difference.
- Jaw checked from the side, three-quarter and front: the lower jaw and lower teeth swing down, inner cheeks fill the sides of the open mouth, upper teeth stay put.
- Browser (tablet width, software WebGL): den loads with no errors; shells shown; shrimp, ball and bubbles each play their animation; scarf, bell, flower crown and top hat sit on the body and head; drag turns him and a tap plays a trick; home button and focus path/break screens show the shark.
- Not checked on Jonah's tablet: frame rate of the new den (the model is far lighter than the fox's).

# v99 focus rounds and keep-awake

- 229 Node tests pass, plus the sittings and nightly flow checks. New: which questions count; focused-round rule; earned length up and down with limits; leaving before or part-way; grown-up summary and learn-first rule; two-device merge; movement break shape; keep-awake takes the lock on a tap, lets go after 10 idle minutes, takes it again on return, respects the grown-up switch, reports unsupported/refused, never asks twice at once.
- Browser (tablet and phone widths, wake lock faked): path appears in an addition lesson and in the Sound quest; reminder after a drift; fourth answer opens the break with the question timer paused and the Sound quest waiting; "Another round" starts a new path; going home mid-round records it as left; learn-first prompt and lock badges; grown-ups section through the grown-up check. No page errors, no sideways scroll.
- Not checked on Jonah's tablet: whether its system grants the wake lock (iPad Home Screen apps need iPadOS 18.4+).

# v98 earned steps

- 219 Node tests pass, plus the sittings and nightly flow checks. New tests: nine-step ladder changes one thing per step; replay by question shape; help with bare numbers does not demote a picture step; tiny facts cannot earn a step at 10; letter choices 2→3→4 with a look-alike only after two finds; new letters need all-but-one found twice; home summary.
- A history shaped like Jonah's (strong within 10 with numbers, guessing at missing parts) lands on "missing part within 5 with pictures" for adding and "within 5 with covered pictures" for taking away.
- Browser, tablet and phone widths: home, Counting, Addition, Subtraction, Maths path, Sound quest, Read with a grown-up, Everyday A–Z and Grown-ups open with no page errors and no sideways scroll. Three wrong answers on a missing-part sum leave only the answer enabled.
- Not checked on Jonah's tablet. The picture-supported missing-part layout was seen in a headless browser only.

# v97.1 cache-first playback

- Added regression coverage for cached audio/images/scripts without network access, one download across repeated sound requests, online entry-page updates, offline home fallback, and reuse of existing media during this worker update.
- Audio content and playback behavior are unchanged; this corrects the resource-loading delay.

# v97 everyday alphabet and spoken practice

- 185 Node tests pass, including separate recall for all 104 letter/skill/case combinations, later-day memory checks, progression through all 26 letters, explicit school selection, and saved routine resumption.
- Recording tests cover intentional activation, pending permission cancellation, background stop, denial, replay metadata, bounded local storage/deletion, recognition ambiguity and late-event cancellation. Speech transcripts never become adult observations.
- Full app DOM integration passes: all four adult stages; tablet writing; halfway break; reload/resume; 26 original everyday illustrations; Q/quilt and X/box handling; chart-specific tracing/back navigation; wrong-name model; matching-name encouragement; sound-choice correction; collection, shinies, buddy and old history preservation.
- All 26 final generated PNGs were visually inspected. They are original picture-book illustrations, not emoji. Every service-worker resource is present.
- These automated microphone and speech inputs are synthetic. No claim is made about accuracy on Jonah's voice, physical stylus behavior, or speech-service availability on his tablet. The app degrades to recording/model/retry without assigning a false speech score.

# v76 school reading plan

- 93 Node tests pass. New: ladder opens in order and each step needs the one before; every listening item has distinct pictures and exactly one right answer; take-away pairs really leave the named word; letter names on by default and in hunts; spelling uses only known sounds and moves from first sound to first-and-last.
- Browser: played swap, middle, first, last, take-away, rhyme, blend, count, spelling (first-and-last), sound hunt and letter-name screens with no page errors; every spoken line requested an en-US voice; new-letter card says "This is the letter S. S says /s/, as in sun."

# v75 grown-ups panel speed

- 89 Node tests pass, including a new check that cached day lookups match fresh ones across midnights, DST changes and half-hour time zones.
- Browser (6x CPU slowdown, 1,189 answers): panel open 3,168 ms → 153 ms; long tasks during 7 s of scrolling 7 (539 ms) → 0.
- Collapsed daily report stays collapsed after a journal rebuild; opened stays open. No page errors.
- Beginner walk-through of the English check finishes (about 50 taps including section intros).

# v74 English check

88 Node tests pass (8 new): stuck-Build regression (fails on v73, passes now), check order and early stopping, a non-responding child finishing as a Sound explorer without seeing words, sound batches of three, words gated on known sounds, pre-reading gate, re-teaching missed sounds, and redo surviving sync. Simulated children (knows nothing / listening only / a few letters / half the letters / strong) finish in 15 / 25 / 35 / 46 / 58 items. Headless browser walk-through as a beginner: check → first sounds → shapes, writing, listening and letter games, no page errors and no screen without a tappable way forward. Not checked on the tablet itself.

---

# v70 fox

83 Node tests pass (3 new: tail growth is monotone and reaches nine only when both paths finish; purchases cannot overspend and wearables toggle free; cross-device merge keeps leaves, purchases and seen tails). Headless Chromium with software WebGL rendered the den at 1, 4 and 9 tails from several angles, a treat, wearing an item and drag-to-turn, with no page errors. Not checked on a physical tablet's GPU.

---

# v69 maths path

Base: v68. Adds `math-path-core.js`, `math-path-ui.js`, `math-path.css`; Play's maths slots ask the path.

Local: 80 Node tests pass (10 new). Every generator (23 question types, all levels, 300 samples each) is checked against an independent solver that reads only what the child sees; P1 limits (sums ≤100, products ≤40, division ≤20, money, 5-minute clock) and renaming/no-renaming levels are checked. Mastery requires varied first-try answers; repeating one fact or helped answers cannot level up. Delegated skills read real foundation histories. Unlocking, placement with prerequisites, routing (check → frontier → existing games → review slot), state merge and redo are covered. A fake-DOM run of the real UI checks independent vs helped credit, help display after two misses, and the one-try maths check.

Browser (headless Chromium, synthetic data, speech stubbed): every question type and its help rendered at 390 px; Play drove reading block → maths check → maths block → reading block with no page errors; Gyms and the grown-ups panel at 820 px. Not checked: a physical tablet, real voices, Firebase sync of the new `mathPath` field.

---

# v68 reading wing

Base: `e2b43b0` (v67). Adds `reading-data.js`, `reading-core.js`, `reading-ui.js`, `reading.css`; Play interleaves reading and maths.

Local: 70 Node tests pass (15 new). New coverage: decodability of all 18 routes' words, books and readable names; segmentation (teams, split digraphs, -s/-ed sounds, syllables); Dolch coverage; item boxes (same-day cap, later-day mastery, help resets); route gates; placement staircase; review of placed routes; option/answer integrity for every activity and route; state merging and session-derived passes; readiness pace. A fake-DOM run of the real UI checks that Read it never speaks the word before an answer, that help is recorded and non-independent, that the reading check gives one try without fading, that books record page help then ask a question, and that legacy import is one-off. Existing mission tests were updated for interleaved Play and the cache-name test for v68.

Browser (headless Chromium, synthetic data, speech stubbed): placement through route 12, a fresh child through route 1 into route 2, and every activity type rendered at 360, 390 and 820 px with no page errors. Not checked: a physical tablet, real speech voices, microphone recording, Firebase sync of the new `reading` field.

---

# v67 bounded counting warm-up

The standalone Count game previously repeated indefinitely and bypassed the mixed foundation sequence. It now moves into that sequence after three completed counting questions on the current Madison calendar day. The limit includes helped completions, persists through saved session history, and does not treat counting success as mastery of addition or subtraction. The game tile is labeled Warm-up. A new mixed cycle begins with taking away, addition, and covered prediction, while retaining its 60% part-whole/subtraction, 25% addition/patterns, and 15% equal-groups balance. Focused Add and Take games remain available.

Validation: 54 regression tests pass, including the real routing handlers, helped warm-ups, re-entering Games, saved-history reloads, day boundaries, malformed sequence positions, and the existing visual foundations and Drive mirror checks. Shipped JavaScript parses and the diff passes whitespace checks. Browser interaction could not be rechecked in this session because the browser connection remained unavailable; no child records or connection settings were modified for testing.

# v60 personalized avatar

Base: `72d66a24f164c1fd5abc1f56c6eb37ddf0d8027b` (v59).

Jonah’s avatar is confirmed by the `AV_IMG.jonah` mapping in ChineseLearningP1-3. The matching original `jonah_old_avatar.webp` is copied unchanged as a local asset. Home and the daily-goal celebration pair this avatar with the current Pokémon buddy. Question screens, navigation and learning records keep their existing behavior. The new asset is included in the v60 offline cache.

Local verification: all 25 regression tests pass, including celebration gating, active-time tracking and cache isolation. The celebration DOM mock now includes the image style property. All shipped JavaScript parses and the diff has no whitespace errors. GitHub regression and Pages deployment both succeeded for `4291d87eaf49b0a048bf4722e5139062894b9707`. Live browser checks confirmed v60, clear avatar and buddy placement on 320-pixel phone and 768-pixel tablet home layouts, and the complete celebration at 320 pixels. The celebration check used pre-existing synthetic activity with cloud sync disconnected and temporarily selected a 10-minute goal; the setting was restored to 15 minutes afterward. These are browser viewport checks, not a physical-device or offline-network test.

---

# v59 child interface simplification

Base: `8010fdcfe8be8020917b9986f680b5838ced1871` (v58).

Implemented: three child destinations on home; one buddy and a plain background; three activity choices per page; one-column practice; compact clock and picture controls; question replay for all practice modes; adult-only progress counters; simplified pause and goal dialogs. All nine activities and existing journal records remain available.

Local verification: 25 regression tests pass. The timer exclusion test now includes the game chooser. HTML IDs are unique and all nine activity buttons are present. Live browser checks at 320/390-pixel phone and 768-pixel tablet widths confirmed the quiet home, all nine games across three pages, counting and arithmetic layouts, and access to adult-only rewards. A correct counting answer was accepted and recorded in the journal; the speaker restored muted audio; manual pause held the clock at 9:53 during review. All activity was synthetic in a test browser with cloud sync disconnected. Initial GitHub regression and Pages deployment succeeded. Final live checks confirmed one visible tracing number, working next/previous arrows (1 → 2 → 1), and a complete tracing layout at 320 pixels. Final code regression and Pages deployment both succeeded for `2c432dfbbf44db6e4e25b7ff4429b3c6c7e4621b`; live assets use `v=59.1` and the app displays v59. These are browser viewport checks, not a physical tablet test.

---

# v58 visual refresh

Base: `8fc6907de015cae708c3100d201ac4a57990d861` (v57).

Implemented: illustrated home and activity cards; shared quieter visual theme; larger Pokémon artwork; original vector counters/trainers/tree; explicit Journal and question replay controls; seven-day journal chart; expandable parent settings; responsive arithmetic and canvas layout; separated race answer targets; reduced-motion and zoom support; parent dialog focus handling.

Verification: all 25 regression tests pass, including JavaScript parsing for the new visuals module. HTML IDs are unique and the meadow SVG parses. GitHub regression and Pages deployment succeeded for the initial v58 release.

Live browser review used synthetic activity with cloud sync disconnected. Reviewed home, arithmetic, counting, tracing, bead counter, number line, hide and seek, Wild Catch, Number Race, cards, badges, and the journal. Confirmed arithmetic accepts a correct answer and saves it, bead and hop controls respond, the journal chart contains seven calendar days, and parent settings begin collapsed. Checked 320/390-pixel phone and 768/1024-pixel tablet frames; narrow counting and journal content did not overflow, two-digit tracing stayed inside its container, and race answer rectangles did not overlap. The final polish addresses findings from this review: phone hero contrast, compact tracing choices, Journal label persistence, and badge hierarchy.

These are browser viewport checks, not a physical touch-device test. Real Firebase sync and real email delivery were not exercised. Email remains disabled.

---

# v57 validation and release status

Base repository: `tallgeese84/PokemonNumbers`, commit `c0176371aa8cb219e8d42b5ff150d1a41ab1f5ea` (v56).

Implemented: five reliability fixes; guided adventure; adaptive range/support/question format; active practice timer and effort celebration; parent daily/weekly analytics and history export; separate offline-safe activity upload; GitHub Actions daily report with Resend and duplicate-delivery protection.

Verification: **25 passing Node regression tests** using synthetic records, a mocked DOM for quiz generation/hints, and mocked Firebase/Resend calls. Covered idle/hidden/reward timing, pause/resume, midnight and DST dates, session breaks, help/mastery classification, later-day promotion, repeated-error support, comparable trends, idempotent session merges, cache isolation, two-error hint recovery, stale callbacks, saved-question correctness, failed-read safety, conditional-write conflict retries, email dry-run and idempotency. All shipped JavaScript parses; git diff has no whitespace errors.

Live browser checks passed on GitHub Pages: v57 loads; story addition recovers after two incorrect answers; helped success awards one star without a streak; the manual pause freezes the timer; the parent journal records the attempted question as helped and non-independent. The Pages deployment and GitHub regression job succeeded. Not verified: a physical tablet, live Firebase rules/CORS, and real email delivery. Local preview access remained blocked by the cloud browser URL policy; testing used the normally deployed public app.

The initial publication attempt was blocked because this repository was missing from the GitHub installation’s selected repositories. The owner has now granted repository access. Deployment and live checks are recorded in the pull request and GitHub Actions.

Email is disabled by default until the repository secrets and `POKEMATH_REPORTS_ENABLED=true` are configured. See REPORT_SETUP.md. No Gmail account was accessed, no real child activity was read, and no test email was sent.

Before release, run the tests and verify on a test browser/profile: wrong twice then correct; leave/reopen an unfinished question; request help then answer; wait 60 seconds for the pause prompt; background the app; browse collection; finish the time goal; inspect parent journal; load offline after one online visit. Check small-phone and tablet layouts. Confirm activity sync on Jonah's device and then validate email with dry-run before a real send.

# v65 visual foundations and daily reports

Play now cycles through structured number splitting, take-away manipulation, missing-part questions, undoing subtraction, predict-then-check, number composition and equal-group berry sharing. Each foundation skill has its own 5-of-6 varied first-try progression and smaller-number fallback. Built-in visual support remains explicit in records. No mental-strategy claims are inferred from keypad accuracy. Existing learning records and collection are retained.

Grown-ups provides today/yesterday reports, per-skill support and timing, matching weekly comparisons, retention and level changes, suggested practice and a text report download. The existing JSON export remains available for review in ChatGPT. Private Drive mirroring is not connected for Jonah; email remains disabled. Euna's existing relay accepts only Mochi backups and is not reused or modified.

Local: 43 passing tests, including all foundation UI branches in a synthetic DOM, construction correction, predict conceal/reveal, help credit, pending question restoration, bounds including zero, separate progression, report denominators and freshness. Existing timing, sync, reward catalogue and legacy activity tests pass. GitHub regression and Pages deployment succeeded for ec22a63e8c7b82d4a7cbb1e7cc92ed5d30d8cbd1 and the visual polish e904e4315ab837411e9f97ea277ee2cdb69ac008. Live checks in a synthetic, disconnected browser covered all seven new activities, moving parts, construction-error recovery, concealed prediction, equal groups, continuation and the daily journal. The journal showed 7/7 completed, 6/7 first-try and one helped answer, matching the test interactions. Today/yesterday selection worked. Phone (320 px) and tablet (768 px) views were exercised. This is not a physical tablet or live Firebase sync test.

# v66 private Drive learning mirror

Added opt-in Google Drive mirror controls to the grown-up journal. Uploads the same learning envelope as Export history, automatically while online and on explicit Send now, without changing the child interface. Connection settings remain local and are omitted from backup JSON. Opaque request completion is labeled request sent, never confirmed delivery.

The companion family Apps Script preserves Mochi's app/schema and filenames and adds distinct Jonah latest/weekly JSON files. It checks the existing shared secret, serializes writes, unions Jonah sessions by ID/revision and preserves existing files on malformed input. Existing Euna deployment and secrets are not modified by this repository update.

51 local regression tests passed: added coverage for opt-in configuration, endpoint validation, credential exclusion, bounded scheduling, retries, opaque-response wording, Euna compatibility, stale/duplicate session merges and malformed-payload handling. Google-side script deployment and first real Drive upload remain pending. The cloud script editor could not be reached during setup; no credentials, child data, or mirror configurations were changed in the connected accounts.
