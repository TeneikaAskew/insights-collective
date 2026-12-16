# Round 5 — owner publication approval (Dec 14, 2026)

Status: **release hold continues at the independent-QA and database-migration gates.** No module or lesson was published, nothing merged or deployed.

| Item | Result |
|---|---|
| Game Lab instructor | Existing Nikki Askew profile (`47cf8181…`) added via the Instructors-tab insert path (`course_instructors` row `8140243d…`). Roster 1; enrollments still 2; no roles added (2 roles before and after). `courses.instructor_id` stays NULL on all seven courses; the publication guard accepts the roster row. |
| Six imported courses | Published/published, roster 1 each, 0 enrollments, modules 0/1 published, lessons 0/37 published. |
| Course 2 lesson 6 / Course 5 lesson 5 | Template edited (model-specific sampling caveat + supported alternative; unsourced 27%/80/20/15-20-40-25 removed, AWS claim kept). Hosted `c206` and `c505` updated by exact id with `updated_at` match, settings only, still unpublished. Lineage 37/37 MATCH after. |
| Author-only files | `remaining_courses_content.json`, `instructor_review.md` copied to private Files `private-authoring/` (sha256 matched), then removed from the working tree. They remain in git history. |
| Slide 47 original | **Not deleted.** The hosted copy could not be fetched and the original archive is not mounted in this session, so a retained private copy could not be verified. Nothing references the pointer; the redacted image is wired in. |
| Slides 93–94 | `Google AI Essentials v3 compressed.pptx` still not accessible; stays omitted with provenance. |
| Resume tool Google Docs link | No evidence of intent either way; left unchanged (owner decision). |
| DB readiness enforcement | `docs/lms/proposals/course-readiness-enforcement.sql` cannot be applied from a draft (schema changes blocked). Required step: apply it as a migration from the main project (forward block only, not the reconciliation UPDATE, which no longer applies since the owner wants the courses published). |
| Publication of 6 modules / 37 lessons | **Blocked**: requires independent QA and the enforcement migration first, per owner conditions. |

# Round 5 — owner clarification (Dec 14, 2026)

The owner intentionally published the six course rows. They stay published. Nikki Askew is assigned as instructor on all six.

## Instructor assignment
- Resolved "Nikki Askew" to exactly one profile, `47cf8181-…` (existing roles admin + student; already primary owner of 8 courses). `2ee16190-…` is a different person (Teneika Askew). No roles were added.
- Assigned through the same admin path the Instructors tab uses (`course_instructors` insert, role `instructor`) while signed in as the QA admin: HTTP 201, 6 rows.

| Course | id suffix | Published/status | Instructor before → after | Sections (published) | Lessons (published) | Enrollments | Progress rows |
|---|---|---|---|---|---|---|---|
| Understanding AI & Machine Learning | c1 | true/published | none → Nikki Askew | 1 (0) | 6 (0) | 0 | 0 |
| Prompt Engineering with Gemini & AI Studio | c2 | true/published | none → Nikki Askew | 1 (0) | 7 (0) | 0 | 0 |
| Responsible AI: Bias, Trust & Human Judgment | c3 | true/published | none → Nikki Askew | 1 (0) | 4 (0) | 0 | 0 |
| Build Your First AI Product | c4 | true/published | none → Nikki Askew | 1 (0) | 7 (0) | 0 | 0 |
| AI, Automation & Intelligent Workflows | c5 | true/published | none → Nikki Askew | 1 (0) | 7 (0) | 0 | 0 |
| HBCU Horizons: Build a College Discovery App | b2 | true/published | none → Nikki Askew | 1 (0) | 6 (0) | 0 | 0 |

## What "shell" means (proven by readback)
A published course row whose single section and all lessons exist intact but are unpublished. All 37 lessons are present, attached to the right section, and in the authored order. Nothing in the template or content is missing.

## Template lineage
`/tmp/lineage/cmp.mjs` rebuilds every course from the authored templates (`AUTHORED_COURSE_TEMPLATES`, `COURSE4_TEMPLATE`, `HBCU_LAB_TEMPLATE`). It deep-compares, for each of the 37 stored lessons: the course title, section id and title, lesson id, position and title, and the full `settings.guidedLesson` (prompts, checkpoints, fields, sources, selected image URLs and bonus labs). It ran under the QA admin's normal session.
- Before: 36/37 matched. Course 4 stage 7 still stored `bonusLabs[1].status = pending-import`; the template now says `available`. Learners were not affected, because the card checks live availability.
- Template correction: the four lessons without an image claimed "diagrams or video frames that were not exported". `verified_slide_inventory.csv` shows **0 picture shapes** on slides 21, 22, 37, 64, 95, 96 and 97. These are text-only discussion slides. They now read "No picture on the original slides" (status `text-only-source`), and a test ties that label to the inventory.
- Five rows were corrected in place by exact id (`…c103`, `…c202`, `…c304`, `…c501`, `…c407`). Only `settings` changed, guarded by an `updated_at` match; every row stayed `published=false`. After: 37/37 match.
- All 37 lessons, and the Game Lab, render through the same `settings.guidedLesson` → `GuidedLesson` renderer.
- Stored `published=true` differs from the template's `published=false`. This is intentional by the owner and is preserved.

## Archive inventory (/mnt/user-uploads/project)
- `Google_AI_Essentials_Courses_1_2_3_5_Authored_Content.zip` (43 entries; 37 `assets/*.jpg`): no member for slides 21, 22, 37, 64 or 95–97.
- `Google_AI_Essentials_Authoritative_Course_Mapping.zip` (4 entries, including `verified_slide_inventory.csv`): 0 pictures on those slides. Slides 93–94 have 0 text shapes, 0 picture shapes and presenter notes present.
- `Insights_Collective_Course4_Interactive_Pilot_Revised.zip` (29 entries; assets for slides 68–91 only): nothing for 93–94.
- `HBCU_Horizons_Full_Lessons_and_Prompt_Cards_1.zip` (7 entries): not slide-based.
- **Not available here:** the earlier `…Course4_Interactive_Pilot.zip` and `Google AI Essentials v3 compressed.pptx`. The inventory records only text and picture shape counts. Whether slides 93–94 carry a background, video or grouped graphic needs the .pptx, so they stay an author decision.

## Historical private material (no links printed)
- Commit `3755d936` added `src/data/courseTemplates/imported/authoritative/remaining_courses_content.json`. That file then held 3 personal Gemini/Cloud console link matches; the current file has 0. The two remaining email-style strings are placeholder domains inside teaching examples.
- `instructor_review.md` and `remaining_courses_content.json` are author-side files in the repository. No app code imports them; the app imports only `remaining_courses_student.json` (presenter notes removed). They are absent from the build.
- Original slide 47 image: pointer `course2_lesson12_slide47_2.jpg.asset.json` is still in the repo and its CDN object still exists. It is referenced by no code, by no stored lesson (0 of 37 rows), and by nothing in the build. Learners only see the redacted image, and only if it is selected; slide 47 is currently an alternative, not shown.
- Built-output scan: no private link patterns from our code (the only `@gmail.com` hits are inside third-party library source maps).
- Owner decisions:
  - Deleting the original CDN object (`lovable-assets delete`) is irreversible.
  - Squashing the history at release is not done without approval.
  - Remove or rename the author-side files.

## Child publication workflow (needs owner approval; not done)
1. Close the gates: author decisions in `round4-author-decisions.md`, independent learner QA on the private fixture, and slides 93–94.
2. Owner names which courses to open.
3. Per course: publish its section, then its lessons by exact id (one transaction per course). Read back the catalog filter and learner playback, as the QA learner, at 1280 and 390 px.
4. Optional: apply `docs/lms/proposals/course-readiness-enforcement.sql` from the main project first.


# Draft QA disposition — Google AI Essentials integration

## Round 4 corrective execution (Dec 14 2026, from independent Round 3 QA of 579c36fe)

Student access stays on hold. No merge, app publication, course activation, instructor assignment, reseed, RLS/grant change or edit of an existing learner record. Existing production backend only; private scoped fixture; no separate infrastructure.

### 1. Full-suite failures: root causes and fixes

Environment fingerprint (both runs): Node v24.23.0, Bun 1.4.5, Vitest 4.1.10, git 2.54.1 behind the Lovable agent git shim, NixOS bash 5.3.9 (built with SSH_SOURCE_BASHRC), shared `node_modules` symlinked to `/persist/node_modules`, `--maxWorkers=2`, `NO_COLOR=1`. Baseline = local clone restored to `b55c0fc629a0b8a036d66260b7827af6cccd3eb3` (tree diff vs that commit: empty). None of the seven files, the scripts they test, `.github/`, `vitest.config.ts` or the lockfile changed between b55c0fc and 579c36fe.

Seven-file matched run, original harness: baseline and 579c36fe both **31 failed / 156 passed / 2 skipped**, identical test names and identical signatures. So none of the 31 is a regression from this draft.

| Signature (count) | Root cause | Disposition |
|---|---|---|
| `Denied ID …/pdf.worker.min.mjs?url` (CanvasGradingInterface suite) | `node_modules` is a symlink outside the project; Vite's fs allow-list denied the pdf.js worker `?url` import | **Fixed**: `vitest.config.ts` allows the one real `node_modules` directory |
| `'git hash-object' is not allowed` (19, checkSealedVideoLane 10, checkBuilderAuthoringJob 1, checkLearnerAuthGate 1, gbJobHolds pins) | Agent git shim refuses `hash-object` | **Fixed**: tests compute the identical blob id in-process (sha1 of `blob <len>\0<bytes>`); pinned values unchanged |
| `expected [0,…] to deeply equal [1, …UNRESOLVED…]` (checkLessonEditorJob 1) | bash sources `/etc/bashrc` when stdin is a socket (node default), which rewrote `PATH=/nonexistent` so a real `pgrep` answered | **Fixed**: probe spawns bash with stdin closed |
| `expected 4 to be …` (trufflehogExceptions 17) | Same bashrc PATH rewrite (fake docker lost → exit 4); underneath, `git init` for the temp repo is refused by the shim | PATH layer **fixed**; remaining failures now `exit 5 "not a git work tree"` — **blocked by sandbox policy** (`git init` denied; not circumvented). Expected to pass where git is unrestricted (GitHub Actions) — not verified here |
| `invalid object name '882e76d'` (checkLearnerAuthGate 1) | Commit absent from this repository's object store | **Blocked**: historical object missing; not faked |
| `path … not in 'a283f1c3…'` (gbJobHolds suite) | Commit absent from this repository's object store | **Blocked**: historical object missing; not faked |

Full-suite logs and failure lists (same commands, same runtime): baseline as-is **3,489 passed / 31 failed / 5 skipped** (+2 suite-level failures); baseline with the harness fixes **3,519 / 18 / 5** (+1 suite); final candidate **3,573 / 18 / 5** (+1 suite), and its 19 failure entries are identical by file and test name to the baseline-with-fixes run. Command: `NO_COLOR=1 npx vitest run --maxWorkers=2 --reporter=default --reporter=json`. The first candidate run surfaced 72 genuine regressions from the new catalog readiness filter in five CourseList category/time test files (their mocks had no section data); those mocks now model readable published sections and pass. Evidence: Files → `round4-evidence/test-logs/`.

### 2. Course reconciliation (read-only, Dec 14 2026 ~21:00 UTC)

| Course | ID | Stored flag | Instructor / roster | Enrollments | Sections (pub) | Lessons (pub) | Actual readiness |
|---|---|---|---|---:|---|---|---|
| Course 1 | …0000000000c1 | Published | none / 0 | 0 | 1 (0) | 6 (0) | Not ready |
| Course 2 | …0000000000c2 | Published | none / 0 | 0 | 1 (0) | 7 (0) | Not ready |
| Course 3 | …0000000000c3 | Published | none / 0 | 0 | 1 (0) | 4 (0) | Not ready |
| Course 4 | …0000000000c4 | Published | none / 0 | 0 | 1 (0) | 7 (0) | Not ready |
| Course 5 | …0000000000c5 | Published | none / 0 | 0 | 1 (0) | 7 (0) | Not ready |
| HBCU lab | …0000000000b2 | Published | none / 0 | 0 | 1 (0) | 6 (0) | Not ready |
| Game Lab | a17e…000000000045 | Published | none / 0 | 2 (QA learner + owner admin) | 1 (1) | 5 (5) | Delivers content but violates the instructor rule (pre-existing; unchanged) |

IDs use prefix `a1e55000-0000-4000-8000-`. 31 core + 6 HBCU = 37 lessons, all unpublished; zero progress rows on all seven.

Eligible instructors (role-based; no personal details): 5 non-QA accounts — admins `47cf8181…` (owns 8 courses), `66649756…` (admin+instructor); instructors `07b3544e…`, `2ee16190…`, `48998709…`. QA accounts `062acb01…` (e2e-admin) and `30609adf…` (e2e-instructor) must not be chosen. Owner picks by name in Admin → Courses → Instructors.

Proposed changes (not applied; owner approval required): (a) set the six shells to Draft (`published=false, status='draft'`) preserving every section/lesson; (b) assign an owner-chosen instructor per course; (c) only then publish source-reviewed sections/lessons selectively, and re-publish each course through the guarded control. Exact SQL with rollback: `docs/lms/proposals/course-readiness-enforcement.sql` (data step at the end).

App-side fail-closed paths now: catalog, landing Featured Courses and site search hide stored-Published courses without a readable published section (read failure hides); course detail offers no enrollment unless a published section exists (staff seeing unpublished sections included); learner player shows the unavailable state; publication requires instructor + published lesson in a published section. Verified: real learner catalog lists Game Lab and none of the six or the fixture.

Database gaps found (not fixed here): a learner can self-enroll in any course, including an unpublished private one (observed with the QA learner on the fixture; the row was removed by exact key); nothing in the database blocks publishing an unassigned/empty course through the API. Prepared enforcement (publication trigger, learner-enrollment trigger, public `catalog_ready_course_ids`) plus rollback was applied and exercised only in a throwaway local PostgreSQL 16 with stub tables: instructor/lesson/section rejections, successful publish, edits and unpublish allowed, learner enrollment rejected for unready course and allowed for ready, staff bypass, catalog function, full rollback leaves zero objects. Applying it needs main-project migration approval.

### 3. Private fixture and ordinary-role QA

Created by the QA **instructor** through the normal authenticated API (owner = QA instructor, unpublished, draft, enrollment closed): course `2b03903a-5d2b-45e8-a2f0-5df2d35f45d2`, section `5f632493-4b5e-48cc-b20c-534b1a911eb7`, Game stage copy `7401f489-af13-4722-b090-3909e0205a09`, HBCU stage copy `95780c3a-40f8-47f7-a3ae-28a807b9a3de` (settings copied from the authentic originals, read by the QA admin).

QA instructor (roles student+instructor, not admin), real browser, writes limited to the two copies: two tabs read the same version → tab A saved, tab B shown the conflict message, stored value = A, B reload shows A; A save → switch → B save → reload both retained; delayed A save (4 s) while switching in-app to B and saving B → both stored, no cross-write; owner preview of both copies at 1280 and 390 (innerWidth/clientWidth/scrollWidth 390/390/390). Observation: a hard page reload while a save is in flight cancels that request (browser behavior); in-app navigation does not.

QA learner (role student only): fixture course/section/lessons unreadable; fixture edit returns zero rows; held-course lessons readable: 0; `quiz_questions?select=correct_answer&limit=0` → 403/42501 (no values requested); `quiz_questions?select=id&limit=1` → 200 (normal path); Game Lab plays at 1280 and exactly 390 CSS px (no horizontal overflow); Game Lab stage 1 checkpoint saved through the UI, survives reload, readback `workflow_state=read` (row `72bf7760-229d-43ec-af22-91f5b4ca4953`, then removed by exact id; readback 0); all six held courses and the direct HBCU stage URL show the unavailable state at 390; fixture direct URL shows no content.

Not possible without widening access: ordinary-learner playback/checkpoints of the five courses, HBCU, or the private copies — learners cannot read unpublished course rows. That needs an owner release decision, not an RLS change.

Kept for independent retest: the fixture above (private; no learner access). Handoff: Dottie signs in as `e2e-instructor@insightscollective.org` for editor checks and `e2e-member@insightscollective.org` for learner checks; passwords come from the project's QA secret via the owner, never chat. Builder link: `/courses/2b03903a-5d2b-45e8-a2f0-5df2d35f45d2/builder?view=lesson&lesson=7401f489-af13-4722-b090-3909e0205a09`. Cleanup after retest: `E2E_TEST_PASSWORD=… node scripts/qa/round4-fixture-cleanup.mjs --dry-run`, then without `--dry-run` (exact ids: progress rows on the two copies, two lessons, one section, one unpublished course). Remove any Game Lab checkpoint the QA learner creates by its id.

Screenshots: Files → `round4-evidence/` (1_tabB_conflict, 4_instructor_game_1280, 4_instructor_hbcu_390, L1_game_1280, L2_game_390, L3_checkpoint_390, L4_held_unavailable_390, L5_fixture_denied_390, L6_catalog_1280).

### 4. Content and privacy

See `docs/lms/round4-author-decisions.md`: eight claims checked against Google, court, fact-check, HBS and AWS sources (two author decisions: current Gemini sampling-control behavior; unsourced C5 statistics); four missing visuals and slides 93–94 still need the author; original slide 47 pointer file remains unreferenced in source and is excluded from the build.

### 5. Disposition

| ID | Round 4 status |
|---|---|
| F1 role lookup | Preserved; real learner/instructor sessions load correctly |
| F2 quiz answers | Preserved; answer column 42501 for real learner, normal id path 200 |
| F3 concurrency/persistence | Verified under non-admin QA instructor (two tabs, sequential, delayed); learner checkpoint verified on Game Lab; HBCU learner checkpoint blocked by held content |
| F4 visuals | Blocked on author (no authentic files); no inventions |
| F5 claims | Checked; two author decisions open |
| F6 privacy | Build/src scan clean (see below); unreferenced original slide 47 pointer, CDN object and history need owner decisions |
| N1 publication readiness | App paths fail closed incl. catalog/search/enrollment; DB enforcement prepared and locally tested, not applied |
| N2 HBCU bonus link | Preserved (unchanged code) |
| N3 learner mobile | Verified at exact 390 for Game Lab and held states |
| N4 test suite | 13 harness failures fixed; 18 remain, all sandbox-policy or missing-history, identical on baseline |

Build: `vite build` into a temporary folder succeeded (772 files). Scan of the build: zero hits for private chat/share links, Lovable project links and Google API-key patterns in course code; no original slide 47 asset id or filename; no presenter-note or author-only file content. One unrelated long-standing hit: a Google Docs resume-template link in the Resume tool (present since commit c8aa8b26) — owner to confirm it is intended to be public.

Mocked vs real: unit/component tests (catalog readiness, course detail enrollment, CourseList/usePublishedCourses, harness CI tests) use mocks or fakes. Real: QA learner/instructor API calls and browser sessions against the production database (writes limited to the private fixture and one QA-learner Game Lab checkpoint, then removed); local PostgreSQL test of the proposed SQL (stub schema, not production).

Release hold remains. Owner decisions: instructor per course; Draft vs release per course; apply DB enforcement from main; Game Lab instructor; slide 47 pointer/CDN deletion; history squash; author items in `round4-author-decisions.md`.



## Owner-directed production QA continuation (Round 3, superseded by Round 4 above)

Started from `86d1e552380bc4512210a5404579a1709c7cdb4e`, inspected afresh with a clean working tree. The independent baseline `b55c0fc629a0b8a036d66260b7827af6cccd3eb3` exists locally. Work stays in the existing integration draft and existing production database. No separate environment, seed rerun, merge, app deployment, existing-course publication change, learner-record edit, arbitrary instructor assignment, schema migration, or permissions change.

### Closure matrix

| ID | Status | Actual evidence | Residual gate |
|---|---|---|---|
| F1 role lookup | Preserved; verified | Real admin and learner sessions load Game Lab. Correct signed-in role arguments remain intact. Late course/account checks are ignored and staff flags reset on identity change. A simulated instructor RPC 503 on a real learner session leaves playable Game Lab read-only without admin controls. | The 503 is deliberately simulated, not an observed hosted outage. |
| F2 quiz permission loading | Preserved; verified | Real 390px learner Game Lab opens Stage 1 of 5. General content reads still exclude protected question embeddings. Authenticated `quiz_questions?select=correct_answer&limit=0` is refused with 42501: no answer values requested or retrieved. | Original historical quiz error remains unreproduced; no new root-cause claim. |
| F3 guided persistence/concurrency | Fixed; real same-database verification passed | Disposable private fixture: UI edit A/save/reload, distinct B/save/reload retains both. Real simultaneous API calls and two real editor tabs each produce exactly one winner and one stale conflict. Delayed A save after switching to B preserves both separate rows through reload. QA admin checkpoints for authentic Game and HBCU stage copies each persist `workflow_state=read`; independent SELECT confirms one row per copy. Designated QA learner cannot read or edit fixture. | Checkpoints use the designated QA admin identity on unpublished copies, not an enrolled ordinary learner or original lab. Reflection drafts remain device-local by design; no claim of DB reflection storage. |
| F4 visuals/provenance | Reconciled; authentic-source gaps blocked | Four supplied archives inspected: 37 images exist for Courses 1/2/3/5; renderer selects 20, intentionally omitting 17 alternatives from simultaneous display. No evidence establishes a distinct 33-image total. Four missing lessons remain labeled. Slides 93–94 are cited but no original render or picture object was supplied. | Originals needed for c1-l03 (21–22), c2-l02 (37), c3-l04 (64), c5-l01 (95–97), and author decision on 93–94. No invented images. |
| F5 instructional claims | Separation/qualifiers preserved; author signoff blocked | Template tests confirm eight instructor-only accuracy flags are not rendered as learner captions; learners retain source-era/current-source caveats. Google controls, ATS/tax/statistics and historical examples are not independently recertified. | Author/source review of the eight claims. |
| F6 privacy | Current image reference corrected; historical gate remains | Local OCR of 61 authentic archive images: zero OCR failures, one image with 11 email candidates, no tested private-link patterns. Slide 47 prompt region deterministically masked (also removes API-like sample text), original controls preserved, no generation. Redacted image OCR: zero address/API-like candidates. Asset map now uses the safe pointer. Current entire src and built output: zero tested private chat/session URL or Google API-key patterns. | Original archived image and old immutable CDN pointer remain; private-link historical commit remains. No history rewrite or CDN deletion. Approved reviewed-tree squash recommended before release; author-only files need separate release review. |
| N1 publication controls/readiness* | UI fixed; server enforcement/state reconciliation blocked | Labels, title-specific confirmation/cancel and non-mutating Preview pass desktop/mobile with no hosted publication writes. Admin separately says `Not ready: no published lessons`. Every app publication path now checks assigned instructor plus readable published section/lesson. | All six pre-existing shells violate readiness. Owner must select legitimate instructors and approve each intended visibility state. Database-wide enforcement must be implemented from main with explicit schema approval, not this draft. |
| N2 optional HBCU* | Fixed; verified | Desktop/mobile Course 4 showcase opens six-stage HBCU in authorized admin preview; learner fallback remains unavailable. Game destination unchanged. Seven core Course 4 completion IDs exclude both bonuses. | Ordinary HBCU positive playback blocked by its unpublished module/lessons and zero enrollments, not papered over. |
| N3 learner/mobile/discussions* | Partially verified | Real signed-in 390px learner: Game playback/keyboard copy, admin denial, six course unavailability, HBCU direct-stage denial. Admin: both lab views, image Enter/Escape/focus return. Real discussion reads return 200; document-navigation cancellations no longer create stale toasts/errors. Final admin run: zero console/page errors. | Positive ordinary-learner playback of Courses 1–5/HBCU cannot be tested without approved release/assignment/enrollment; no live learner changes made. |

*The supplied original PDF labels F1–F6 but does not define N1–N3. These supplemental identifiers refer here to publication controls, optional HBCU navigation, and learner/mobile/discussion checks; no claim that they are Dottie's original labels.

### Exact pre/post hosted reconciliation (read only)

All counts and flags were independently read before and after the private fixture checks. `published=true`, `status=published`, instructor NULL, zero roster assignments, zero enrollments, one unpublished module, and zero learner-visible published lessons apply to every row below. No original row was changed.

| Course | Exact course ID | Exact module ID | Exact lesson ID range | Lessons |
|---|---|---|---|---:|
| Course 1 | a1e55000-0000-4000-8000-0000000000c1 | a1e55000-0000-4000-8000-00000000c1a1 | a1e55000-0000-4000-8000-00000000c101–c106 | 6 |
| Course 2 | a1e55000-0000-4000-8000-0000000000c2 | a1e55000-0000-4000-8000-00000000c2a1 | a1e55000-0000-4000-8000-00000000c201–c207 | 7 |
| Course 3 | a1e55000-0000-4000-8000-0000000000c3 | a1e55000-0000-4000-8000-00000000c3a1 | a1e55000-0000-4000-8000-00000000c301–c304 | 4 |
| Course 4 | a1e55000-0000-4000-8000-0000000000c4 | a1e55000-0000-4000-8000-00000000c4a1 | a1e55000-0000-4000-8000-00000000c401–c407 | 7 |
| Course 5 | a1e55000-0000-4000-8000-0000000000c5 | a1e55000-0000-4000-8000-00000000c5a1 | a1e55000-0000-4000-8000-00000000c501–c507 | 7 |
| HBCU | a1e55000-0000-4000-8000-0000000000b2 | a1e55000-0000-4000-8000-00000000b2a1 | a1e55000-0000-4000-8000-00000000b201–b206 | 6 |

Exactly 31 core + 6 HBCU = 37 existing lessons, all unpublished. The suffix ranges above use the same full UUID prefix for each endpoint. Correcting shell flags or assigning an instructor is not inferred from permission to store data. Safe next reconciliation is owner-approved instructor selection and explicit per-course draft/release decision, followed by source review and selective child publication; never blanket publish children. Current learner player fails closed and explains unavailable learning/completion. Course detail prevents enrollment when no section is readable. A general public readiness aggregate cannot be established from protected lesson rows for a non-enrolled viewer without an approved server mechanism; no grant was widened to obtain it.

### Private fixture evidence and cleanup

Normal authenticated QA-admin API, not service-role/SQL bypass, created:
- Course `4425d00b-86bd-4fbe-ad35-3fa7c21f47ea` (unpublished, draft, enrollment closed).
- Module `7c3537db-0c1b-4881-afe3-48e4fab50410` (unpublished).
- Authentic stage copies `faa7d2cc-fe36-4001-9932-4a8b5c05a528` (Game) and `3a832256-7215-4b36-8dde-7e42c179ac18` (HBCU), both unpublished.

Independent pre-cleanup SELECT: Game title `QA delayed A`, objective `Disposable QA edit B after reload`, one CAS winner stored; HBCU title `QA B remains independent`; one read checkpoint per copy. Fixture had zero enrollments and zero certificates, so no certificate/email fan-out. Cleanup through the same authenticated API removed exactly two QA progress rows, two lesson copies, one module and one course. Independent post-cleanup SELECT reports all four fixture counts zero. QA learner edit was rejected (no returned row). No existing learner record was touched.

### Verification boundaries

- Final affected regression run: **259 passing tests across 37 files**, including the prior guarded publication/editor/quiz/checkpoint tests plus identity, empty-delivery and discussion regressions. These are isolated unit/component/integration tests, not live DB evidence.
- Actual browser: current draft code at localhost with original authenticated headers relayed to the same production service (no alternate database). Only exact fixture writes were passed through; all original-record writes blocked. Calendar-token and security telemetry requests in read-only learner checks were intercepted, not executed. Two-tab and delayed-save timings were real browser interactions. Mobile width 390 CSS px; desktop 1280×1800.
- Production build passed without deployment. Latest platform typecheck: build OK.
- Final full suite: **3,537 passed, 31 failed, 5 skipped; 286 files passed, 7 failed, 1 skipped**. The seven failing files are CanvasGradingInterface.test.tsx (sandbox PDF worker import denied), gbJobHolds.test.ts (historical workflow blob absent), checkBuilderAuthoringJob.test.ts, checkLearnerAuthGate.test.ts, checkLessonEditorJob.test.ts, checkSealedVideoLane.test.ts, and trufflehogExceptions.test.ts (CI/historical-blob/shell-tool assertions). These files are unchanged against the independent baseline; failures were not reproduced on a separate baseline tree, so no unsupported “pre-existing proven” attribution. They remain unresolved and outside this narrowly scoped correction; the full suite is not green.
- Independent source review: clean, with the general non-enrolled readiness aggregate limitation documented above. No new function, RLS policy, trigger, subscription or recursive access path; existing timestamp trigger only advances the fixture row version.

Impacts: admin publication availability, shared publication guard, course form/builder publishing, learner empty delivery, course-detail empty-section enrollment, permission identity, inline discussion lifecycle, and one source-image reference. Existing courses/modules/lessons, quiz protections, instructor/student notes, optional progress and original learner records remain unchanged.

Release hold remains pending independent QA and genuine author/owner decisions. No merge or app publication is authorized.

## Historical Dec 14 independent retest closure (superseded by continuation above)

Starting commit: `54a463762b560e511eb8b68a52eb54e587d8b626`. Work remains draft-only. No merge, public deployment, seed rerun, publication toggle, permission change, schema migration, or hosted learner/instructor content write was performed.

| Defect | Disposition | Changed areas | Measured verification | Remaining blocker |
|---|---|---|---|---|
| P0-1 HBCU “Coming soon” | Fixed in draft; verified | `BonusLabCard.tsx`, `GuidedLesson.tsx`, `LessonViewer.tsx`, `CourseLearn.tsx`, `googleAiEssentials.ts` | Real seeded Course 4 showcase opens HBCU six-stage lab on desktop and 390px. Legacy pending metadata no longer suppresses a readable lab. Tests cover published-only access, authorized draft preview, missing course/section/lesson and read errors. Game Lab destination unchanged. Seven Course 4 core IDs remain separate from both bonus courses. | Published HBCU shell has no published lessons, so ordinary learner fallback correctly stays unavailable. Authorize module/lesson publication separately, not in this request. |
| P0-2 Publication confusion | Fixed in draft; verified | `CoursePublicationControl.tsx`, `AdminCourses.tsx` | Preview is a distinct link; Publish/Unpublish have visible labels, course-specific accessible names/tooltips and a confirmation naming the course and catalog consequence. Browser Unpublish → Cancel and Preview tested at both widths with zero attempted hosted writes. Isolated tests execute both confirmation callbacks, cancel and failure; refreshed state closes obsolete confirmation. Actual learner is denied admin page. Catalog canonical published filter regression passes. | Real publication transitions deliberately not exercised. Instructor requirement is still app-side; DB-level enforcement needs the main project. |
| P0-3 Concurrent guided saves | Fixed in draft; isolated-store verified | `guidedLabSave.ts`, `GuidedLabEditor.tsx`, `LessonEditView.tsx`, `CourseBuilder.tsx` | UPDATE itself matches ID, loaded settings JSON and nullable updated_at. Existing `update_content_items_updated_at` trigger advances the version. Two simultaneous same-version writers: exactly one commits. Tests cover edit A/save/switch/return/edit B/save/remount/readback; stale/no-op/permission/error; delayed A→B and A→B→A; normal body/title version adoption. Stored returned row updates builder settings/version. | Real hosted save/readback and real two-tab timing not executed: user prohibits hosted record edits. No migration is needed for the existing version mechanism. |
| F1/F2 | Preserved | No new quiz/RLS changes | Course 4 and HBCU admin loads, Game Lab learner mobile load succeed; no role schema-cache or quiz table page exception. Existing general-content/quiz separation remains. | Earlier quiz error root cause remains undetermined. |
| Authentic visuals | Blocked for source review | `dec14-visual-inventory.md`, review checklist | 37 intended references in Courses 1/2/3/5; 20 selected lesson images and four explicit needed slots. Course 4 seven stages reuse six screenshot files; HBCU six stages reuse three authored screenshots. Image enlargement Enter/Escape and focus restoration tested. | c1-l03 (21–22), c2-l02 (37), c3-l04 (64), c5-l01 (95–97): real source visuals needed. No generated replacement. |
| Course 4 slides 93/94 | Documented; author review open | visual inventory | Inventory rows 93/94 show visual-only, zero extracted text and zero picture objects. Showcase cites both; no invented content. | Review original slide appearance before claiming full visual coverage. |
| Accuracy/instructor notes | Current separation verified; review blocked | review checklist | Template regression confirms instructor accuracy flag text is not rendered to learners; source-era learner qualifiers remain. | Author verification of eight accuracy flags, numeric/vendor/ATS/tax claims. |
| Slide 47 sample addresses | Blocked | review checklist | Existing evidence places sample-looking addresses in student-visible screenshot pixels. No claim of fictional status made. | Author must confirm fictional/authorized use or provide a redacted authentic replacement. |
| Historical private links | Release gate | review checklist | Current src and compiled JS/HTML/CSS/JSON scans: zero private Gemini chat, Cloud invocation/session links or API-key patterns. | Historical draft commit `3755d936` remains. Recommended: approved squash of reviewed clean tree into main, excluding historical commits; review author-only files. No history rewrite/rotation done. |
| Reflection/checkpoint persistence | Blocked for live verification | Existing checkpoint tests retained | Isolated tests verify required reflection/confirmation and failure handling. Learner mobile prompt-copy checked without progress saves. | No hosted checkpoint write/readback authorized; no claim of E2E persistence. |

### Actual hosted flags (SELECT only, Dec 14)

All six shells read `published=true`, `status=published`: Course 1, Course 2, Course 3, Course 4, Course 5 and HBCU. This differs from Dottie's earlier Course 1 Draft observation; no toggle was performed here. Each has one module, and respectively 6/7/4/7/7/6 lessons. **Zero lessons are in published modules with published lesson flags across these six courses.** Game Lab remains published with five published lessons.

### Browser verification boundaries

Verification: 147 tests passed in 20 affected files; latest platform typecheck reports build OK. `bun run build` succeeded without publishing. Compiled output scans returned zero private chat/session links and API-key patterns. Independent review identified a removed Eye import and sequential title/body save version synchronization; both were fixed, with a regression for version adoption preserving the stage draft.

Python Playwright, headless Chromium, actual draft code at localhost, hosted reads relayed with original account headers. Existing admin and member accounts were used; all non-read operations were intercepted. Desktop 1280×1800 and mobile 390×844: confirmation/cancel, preview, Course 4 → HBCU, shared stage displays, Enter/Escape image dialog and focus return. 390px member: admin route denied, actual Game Lab Stage 1 of 5, keyboard prompt copy. No page exceptions or attempted hosted writes. Discussion widgets emitted existing navigation-abort fetch console errors; discussion delivery was not verified or modified.

Student preview demonstrably excludes these unpublished core lessons, while admin preview restores the seven-stage outline. Full ordinary-learner HBCU/course navigation is therefore blocked by content publication flags, not disguised as ready.

### Impact / recursion

Impacts admin course actions, guided bonus navigation, guided instructor settings saves and builder row state. Reads existing courses/modules/content_items; atomic update touches only the selected content item's settings and its existing timestamp trigger. No functions call themselves, no new subscriptions, triggers, RPCs, policies or recursive permission checks were introduced. Quiz protections and progression rules remain unchanged.

### Review links (admin account required for unpublished lesson content)

- Admin Courses: https://id-preview-1--6429aca1-fa6f-43b9-a01e-47aa8c8338eb.lovable.app/admin/courses
- Course 4 showcase: https://id-preview-1--6429aca1-fa6f-43b9-a01e-47aa8c8338eb.lovable.app/courses/a1e55000-0000-4000-8000-0000000000c4/learn/a1e55000-0000-4000-8000-00000000c4a1/a1e55000-0000-4000-8000-00000000c407
- HBCU course outline: https://id-preview-1--6429aca1-fa6f-43b9-a01e-47aa8c8338eb.lovable.app/courses/a1e55000-0000-4000-8000-0000000000b2/learn
- Game Lab: https://id-preview-1--6429aca1-fa6f-43b9-a01e-47aa8c8338eb.lovable.app/courses/a17e0000-0000-4000-8000-000000000045/learn

## Historical first independent QA response (superseded where the retest above differs)


Response to "Google AI Essentials - Independent Draft QA" (reviewed commit 3b1a3a62). Draft only: no merge, publish,
seed, RLS or grant change. Database state below was read with SELECT only.

| ID | Root cause (measured) | Fix | Files | Evidence | Still blocked |
|----|----|----|----|----|----|
| F1 HIGH | `is_course_instructor(user_id_param uuid, course_id_param uuid)` exists and `authenticated` can execute it. The modules page called it before auth was ready; `user_id_param: undefined` is dropped from the JSON body, so PostgREST looked up a one-argument function and reported "not in schema cache". | Call the role RPCs only with a signed-in user id; signed-out viewers get the student view without a role call. Genuine RPC errors still show and still fail closed. | `src/components/course/CourseModulesList.tsx` | Browser (signed in, writes blocked): `/courses/<game-lab>/modules` loads, `is_course_instructor` 200, no schema-cache error. Guard test. | — |
| F2 HIGH | Root cause NOT reproduced. Learner check (e2e-member, student, enrolled), 2026-12-14: the key-free `quiz_questions` columns are readable (200), the answer key (`correct_answer`) is refused (42501), and the old embedded content query returns 200. My first reading ("no grant at all") came from a catalog view that hides grants from my role and was wrong. The QA error probably came from a different grant state or column list at review time; unconfirmed. | Kept as a defensive change: general content reads no longer embed `quiz_questions` (`quiz:quizzes(*)`), so lesson loads cannot fail on quiz permissions. Quizzes load questions through `get_quiz_questions_for_taking`. No grant or RLS change. | `src/services/canvasContentService.ts` | Learner browser run at 390px, writes blocked: modules page without admin controls or role error; `/learn` "Stage 1 of 5", no load error, no horizontal overflow; fixed query 200 with 5 lessons. Answer key refused to the learner. | Exact QA failure not reproduced. |
| F3 MED | Save wrote a whole settings blob with no check that the stored copy was still the one loaded; a zero-row update (no permission) read as success; a late save could land in another lesson's editor. | Save re-reads stored settings and refuses if they changed (stale tab); update returns rows and zero rows is a failure; results after a lesson switch are ignored. | `GuidedLabEditor.tsx`, `GuidedLabEditor.switch.test.tsx` | In-memory table: edit A → save → switch → return → edit B → save → remount from stored data shows A and B; stale-tab refusal; zero-row refusal. | Real persistence BLOCKED: no disposable backend. Simulated data only. |
| F4 MED | 4 lessons have no extracted image; player shows first available of 37 intended assets. Course 4 slides 93–94 are visual-only with no text or picture in `verified_slide_inventory.csv`. | `LESSON_ASSET_INVENTORY` lists every intended asset, availability and the one rendered. Slides 93–94 cited on the showcase lesson, adding no content. | `googleAiEssentialsCourses.ts`, `googleAiEssentials.ts` | Test: missing = gae-c1-l03, gae-c2-l02, gae-c3-l04, gae-c5-l01; 37 intended. | Source asset needed for the 4 lessons and for 93–94 if they hold visuals. No images invented. |
| F5 MED | Author accuracy flags were rendered in learner figure captions. | Learners see a plain "may be out of date; check a current source" qualifier; flag text lives in `INSTRUCTOR_ACCURACY_FLAGS` and the review checklist and is never rendered. Source text unchanged. | `googleAiEssentialsCourses.ts`, its test | Test: no flag text or "Instructor review:" in shipped templates. | Instructor accuracy review. |
| F6 HIGH | Current tree and built `dist/`: 0 private Gemini chat links, 0 console session links, 0 API keys, 0 presenter notes, 0 sample emails, 0 TikTok links. Commit 3755d936 (draft branch only, not on main) still holds 7 Gemini chat and 2 console links in `src/`. The instructor-only files in the tree hold one TikTok URL and two placeholder sample emails, not imported by the app. OCR of all 46 lesson images: one image (`course2_lesson12_slide47_2.jpg`) shows sample email addresses (clientcorp, logix-retail, pharmadex, yourcompany, yourplatform). | None destructive. | — | Scan counts above; URLs not printed. | Owner decision: (a) squash-merge the draft so 3755d936 never reaches main (recommended, non-destructive), or (b) authorized rewrite of the draft branch. Confirm slide 47 sample emails are fictional; decide whether instructor files stay in the repo. |
| Other | Raw export titled all four courses "AI, Automation & Intelligent Workflows"; older Course 4 manifest said HBCU 55 min. | Raw student and instructor JSON now carry the authoritative titles; manifest normalized to 80 with a `duration_note`. | `imported/authoritative/remaining_courses_*.json`, `imported/course4_manifest.json` | Title test on the raw export. | Courses 1–5 and HBCU not seeded, so not in the catalog; Course 4 bonus link shows "Coming soon" until HBCU is seeded. Game Lab live rows have no `promptSummary` (full prompt always shown) — changing it is a live data write. |

## Not verified
Complete 390px learner flow, keyboard navigation, screenshot enlargement, signed-in checkpoint readback, enrollment,
and browser parity of both labs on real data (HBCU is not seeded). Unrelated `src/test/ci` script tests (git blobs, docker
stand-ins) fail in this sandbox; they do not touch changed files and were not confirmed against the previous commit.

## Superseded environment proposal

The historical separate-database proposal is withdrawn by owner direction. Production storage and scoped disposable private QA in the existing database were used above. No new environment is required or provisioned.

## Round 6 (2026-12-16)

See `round6-current-state.md` for the verified state, actions and blockers, `main-project-release-runbook.md` for the main-project steps and `dottie-retest-checklist.md` for the independent retest. Release hold continues.
