<!-- ABOUTME: Authoritative state of the Google AI Essentials integration on 2026-12-16: what is verified, what was done this round, what blocks release. -->
<!-- ABOUTME: Every state line comes from a live read this round; nothing here claims a database change, release or student activation that did not happen. -->
> Step numbers in this dated record refer to the runbook as it was on 2026-12-16 morning; the current order is in `main-project-release-runbook.md`.

# Round 6 — current state, actions and blockers (2026-12-16)

Retest target: the tip of the integration draft branch (the commit containing this file; its full SHA is in the owner report). Preview: the integration draft preview. Previous reviewed commit: `e6022973460be64d1f5dede7bfb3bd1cf8a5fdeb`.

## 1. Verified state (live readback)

Instructor: the approved instructor (identity held in the private approval record, not in this repository), roles unchanged. Roster entry `instructor` on 7/7 courses; no re-assignment was made this round.

| Course | ID | Parent | Section published | Lessons published | Roster | Enrollments |
|---|---|---|---|---|---|---|
| Understanding AI & Machine Learning | `a1e55000-0000-4000-8000-0000000000c1` | Published | 0/1 | 0/6 | approved instructor | 0 |
| Prompt Engineering with Gemini & AI Studio | `…c2` | Published | 0/1 | 0/7 | approved instructor | 0 |
| Responsible AI: Bias, Trust & Human Judgment | `…c3` | Published | 0/1 | 0/4 | approved instructor | 0 |
| Build Your First AI Product | `…c4` | Published | 0/1 | 0/7 | approved instructor | 0 |
| AI, Automation & Intelligent Workflows | `…c5` | Published | 0/1 | 0/7 | approved instructor | 0 |
| HBCU Horizons: Build a College Discovery App | `…b2` | Published | 0/1 | 0/6 | approved instructor | 0 |
| Build Your First AI Game — Gemini to Antigravity | `a17e0000-0000-4000-8000-000000000045` | Published | 1/1 | 5/5 | approved instructor | 2 |

A Published parent is not learner access. The six imported courses have no published section or lesson, so the catalog hides them and anonymous, ordinary-learner and unrelated-instructor requests for their sections and lessons return nothing (re-checked this round with real QA sign-ins). Game Lab is unchanged and plays for its enrolled learners.

Two facts about the instructor assignment that the roster count alone does not show:
- `courses.instructor_id` (the primary-owner field) is empty on all seven.
- The database helper `is_course_instructor` reads the primary owner and the older `course_assignments` table, not the `course_instructors` roster the admin screen writes. The approved instructor can manage all seven through an admin role. A roster instructor who is not an admin would be let in by the app screens but refused by the database. This predates the integration and was not changed. Owner decision D1 below.

Database changes: neither prepared change is applied. `read_lesson_instructor_notes` and `catalog_ready_course_ids` both answer "function not found". No instructor note is stored anywhere; the 42 prepared notes remain in private Files.

Private QA fixture `<private-fixture-course-id>`: still Draft, readable only by the QA instructor and admins.

## 2. Done this round

- **Text-only slides.** C1 lesson 3 (slides 21–22), C2 lesson 2 (37), C3 lesson 4 (64) and C5 lesson 1 (95–97) now show the words of the original slides as text cards, one line per text shape, unedited. No picture slot, no "missing image" wording, no invented picture. This matches both the supplied slide inventory (0 picture shapes) and the owner's independent inspection of the deck.
- **Claim qualifiers in learner text**, each with a public reference beside the paragraph: C1 l4 (Google ML definitions), C1 l5 (tax scenario is an unverified illustration), C2 l5 (source-era controls; Google grounding and structured-output docs), C3 l2 (Lead Stories fact check, May 28 2025, scoped to one clip), C3 l3 (Mata v. Avianca, S.D.N.Y., June 22 2023, $5,000 penalty, read from the court order; other incidents marked not re-verified), C5 l4 (keyword filter is a simplified example; Harvard Business School "Hidden Workers" research, scoped). C2 l6 and C5 l5 were already qualified and cited. The HBS report PDF itself could not be downloaded here; the wording quotes only the HBS research page.
- **Hosted lessons.** Ten exact lesson rows updated (`…c103, c104, c105, c202, c205, c302, c303, c304, c501, c504`), settings only, guarded by timestamp and previous settings, each read back. All stayed unpublished. Final comparison: 37/37 stored lessons match the templates. No course, section, enrollment or progress row changed.
- **Readiness proposal reviewed against the live database** (read-only) and tightened: see the runbook. Both proposals, the rollback and the preflight parse as valid PostgreSQL, including the function bodies. Parsing is not execution.
- **New automated checks** (all mocked or static; none replaces live role checks): 16-combination publication matrix (owner × roster × section × lesson), imported-course shape not ready, readiness proposal privileges/rollback/no data writes, notes proposal row ownership and rollback, exactly-one-winner for simultaneous note saves, denial for learner/unrelated instructor/anonymous, picture pointers (slide 47 resolves to the redacted copy only), text cards, claim qualifiers.
- **Release artifact scan** (`scripts/qa/scan-release-artifacts.mjs`): 772 built files, 6 patterns and 232 exact private strings (229 staff-note passages, the unredacted slide 47 identifiers): nothing found.
- **On-screen check** as QA admin at 1280 px and 390 px: the four text-card lessons and five newly cited lessons render with working links and no horizontal overflow.

## 3. Tests

| Run | Result |
|---|---|
| Focused (7 files touched this round) | 64 passed |
| Full suite, this sandbox | 3,635 passed · 18 failed · 5 skipped |
| Production build | OK |

The 18 failures are the same tests as the matched baseline: 17 in `trufflehogExceptions.test.ts` (need `git init`, which this sandbox refuses) and one each in `checkLearnerAuthGate.test.ts` and `gbJobHolds.test.ts` (commits `882e76d` and `a283f1c3` are absent from this copy of the history). They are **not waived**. They could not be run in GitHub CI: this workspace has no GitHub connection (only Google Search Console), so no workflow can be dispatched from here.

## 4. Slides 93–94 (correction)

Earlier reports said slides 93–94 held no media. That over-read the supplied inventory, which records 0 text shapes and 0 *picture* shapes for both and labels them "visual-only". The owner's independent inspection of the deck's file structure reports: slide 93 is empty; slide 94 has no text but holds one poster image (`ppt/media/image88.png`) and an embedded video (`ppt/media/media8.mp4`, about 3.67 MB), a "Transformer Explainer" page showing embeddings, self-attention, MLP and output probabilities. The deck file is not among the files available to this project, so this was not re-verified here and neither file was imported. It is not added to Course 4, whose showcase stage it does not obviously support. Owner decision D2.

## 5. Privacy and history (no destructive action taken)

- Current tree and build: clean (scan above). Author-only originals are retained byte-for-byte in private Files.
- Unredacted slide 47: its pointer file is still in the repository and its hosted copy still exists; no code, stored lesson or built file references it (now enforced by a test). Not deleted: the retained original could not be verified against the hosted copy from here. Decision D3.
- Earlier draft commits (from `3755d936`) contain three personal chat/console links and the author-only files. A squashed release keeps them out of main's history but does not remove them from the draft's history or revoke anything already shared. Recommended: revoke or unshare those links in the Google accounts that own them; that cannot be done from this project.

## 6. Not done, and why

| Item | Status | What is needed |
|---|---|---|
| Readiness enforcement migration | Not applied | Main project: runbook step 2 |
| Instructor-notes migration, role QA, 42-note import | Not applied / not imported | Main project: runbook step 3 |
| GitHub CI full-history run | Not run | Repository access; runbook step 4 |
| Dottie's independent retest | Not arranged | No channel to her from here; copy-ready request in the checklist |
| Section and lesson activation (6 + 37) | Not done | All gates, then runbook step 6 |
| Application merge / publish | Not done | After the gates |

## 7. Owner decisions — resolved Dec 16, 2026 (see `round7-owner-decisions.md`)

- **D1** Done: the approved instructor is primary owner of all seven.
- **D2** Approved (Course 1 LLM lesson, supplementary); **not imported** — the media pack was not available to the draft.
- **D3** Done: hosted original and pointer removed after a byte-identical private copy was verified.
- **D4** Done: instructor/team-supplied example, shown with that attribution.

## Change impact

Learner lesson view (text cards, references) for the four imported core courses; course builder guided editor (new optional `slideText` passes through unchanged); no database object, policy or permission changed; recursion check not applicable to the app changes, and the proposals' checks are in their headers.
