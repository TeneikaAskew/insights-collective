<!-- ABOUTME: Fixture prerequisites and exact steps for the real-account, real-role QA pass at 390 px. -->
<!-- ABOUTME: Read from the hosted project on 2026-12-17; nothing here was created or changed for this document. -->

# Real-role QA at 390 px — prerequisites and steps

## Accounts (state read on 2026-12-17)

| Role under test | Account | Stored roles | Relation to the six held courses | Ready |
|---|---|---|---|---|
| Ordinary learner | `e2e-member@insightscollective.org` | student | no enrollment, owns none, on no roster; 3 enrollments elsewhere | yes |
| Unrelated instructor | `e2e-instructor@insightscollective.org` | student, instructor | owns none, on no roster; owns 3 other courses | yes |
| Admin | `e2e-admin@insightscollective.org` | student, admin, instructor | none | yes |
| Fixture owner (primary-owner path for notes) | `e2e-instructor@…` on the fixture below | — | — | yes |
| Roster-only instructor (notes) | none exists | — | — | **missing** |
| Signed out | no account | — | — | yes |

Private fixture course: `2b03903a-5d2b-45e8-a2f0-5df2d35f45d2` "QA PRIVATE FIXTURE R4 — do not publish": unpublished,
2 lessons, 0 enrollments, 0 roster rows, owned by `e2e-instructor`. Everything that saves happens there and nowhere else.

Passwords are in the project's QA secrets (`E2E_TEST_PASSWORD` for the learner and instructor, `E2E_ADMIN_PASSWORD` for
the admin). They are not in `.env`.

### The one missing fixture

The notes rule lets a person in through three doors: admin, primary owner, roster row with role `instructor`. The third
has no account. It needs, from the main project (two small writes, not done from the draft):
1. a QA account `e2e-roster-instructor@insightscollective.org` with the `instructor` role and no admin role;
2. one row: `insert into course_instructors (course_id, user_id, role) values ('2b03903a-5d2b-45e8-a2f0-5df2d35f45d2', <that user's id>, 'instructor');`

Cleanup afterwards: delete that one roster row by its id. Until it exists, the roster door is proven only on the local
rehearsal database (`scripts/release/rehearse-december-migrations.sh`), and that must be said in the report.

## Before testing

1. Open `<preview>/revision.json`. It must show the commit under test and `"dirty": false`. Write the commit in the report.
2. Run the scripted first pass twice and keep both output folders:
   ```bash
   QA_ACCOUNT_EMAIL=e2e-member@insightscollective.org QA_ACCOUNT_PASSWORD=… python3 scripts/qa/learner-release-check.py \
     --origin <preview> --expect-commit <sha> --role student --expect held --out qa-learner
   QA_ACCOUNT_EMAIL=e2e-instructor@insightscollective.org QA_ACCOUNT_PASSWORD=… python3 scripts/qa/learner-release-check.py \
     --origin <preview> --expect-commit <sha> --role instructor --expect held --out qa-unrelated-instructor
   ```
   Each must end with 0 failed. The script proves the account's stored role and reads only.
3. Browser: a real phone 390 px wide, or desktop device emulation set to exactly **390 × 844, device pixel ratio 3, touch
   on**. A narrowed desktop window is not accepted. Record the device or the emulation settings.

## Pass 1 — learner and signed out, 390 px (nothing is saved)

For each: no sideways scrolling (page width equals 390), nothing cut off, every button reachable by touch, no error
message, and a screenshot.

| # | Page | Signed out | Learner |
|---|---|---|---|
| 1 | Home | loads; course list shows only courses with a playable lesson | same |
| 2 | Courses catalog | none of the six held courses listed | same |
| 3 | Site search for "Google AI" and "HBCU" | no held course in results | same |
| 4 | Direct link to each of the six held courses (`/courses/<id>`) | sign-in wall, no lesson text | not available; no enroll button, no lesson text |
| 5 | Direct link to a held lesson (`/courses/<id>/learn/<section id>/<lesson id>`; ids are in `docs/lms/release/activation-manifest.json`) | sign-in wall | refused, no lesson text |
| 6 | Builder link for a held course (`/courses/<id>/builder`) | sign-in wall | "Not authorized"; no Instructor notes tab |
| 7 | A course the learner is enrolled in | — | opens, lesson plays, progress as before |
| 8 | Game Lab | unchanged from the live site | unchanged |

With the browser's network panel open on rows 4–6, as the learner: no response contains lesson settings for a held
lesson, quiz answer keys, or any of `teaching_notes`, `discussion_prompts`, `demo_steps`.

## Pass 2 — unrelated instructor, 390 px (nothing is saved)

Rows 2, 4, 5 and 6 above as `e2e-instructor`. Expected: the six courses are not in the instructor's course list; the
builder link for each says "Not authorized"; no Instructor notes tab; quiz answer keys are not returned.

## Pass 3 — admin preview of the 37 lessons and 5 bonus stages, 390 px (nothing is saved)

As `e2e-admin`, preview every lesson of the six courses at 390 px: text cards readable, pictures within the screen,
the Course 1 Transformer recording plays with its written description visible, HBCU bonus links open, citations open.
Do not publish, enroll, or save.

## Pass 4 — saving, private fixture only

As the fixture owner at 390 px, on the fixture course: save a checkpoint and a reflection, reload, read back; open the
same lesson in a second window, save from both, confirm one conflict message and no silent overwrite.

## Pass 5 — instructor notes

Before the notes database change: admin and fixture owner see the Instructor notes tab with the "unavailable" message
and no editable field, at 1280 px and 390 px; learner and unrelated instructor see no tab.
After it (runbook steps 1–2): on the fixture only — admin, owner and the roster-only instructor each read and save,
reload returns the text, two windows on one revision give one winner and one conflict; learner, signed-out and an
instructor who is neither owner nor on the roster are refused. After the import: 42 notes on the right lessons.

## Report

Commit, preview address, device settings, the two script folders, one screenshot per table row and account, and a plain
list of anything not tested. A pass on admin desktop alone is not a learner sign-off.
