<!-- ABOUTME: Independent retest checklist and copy-ready request for the Google AI Essentials integration draft. -->
<!-- ABOUTME: Lists what to verify, with which role, and what counts as a release blocker; holds no credentials. -->
# Independent retest checklist (Dottie)

Commit and preview: the latest integration draft commit named in the owner report for `docs/lms/round8-release-gates.md`, not the historical `23aa405d` reviewed on 2026-12-16. Use the designated QA admin, QA instructor and ordinary QA learner accounts; passwords come from the project's QA secrets, never chat or logs. Use the private fixture course `<private-fixture-course-id>` (its ID is in the private QA record) for anything that saves. Do not use or change real learner records.

## Open from the 2026-12-16 report (verdict HOLD)

That review covered 37 lessons and 5 stages as an admin on desktop, at historical commit `23aa405d`. It is not a learner sign-off. Still to verify, fresh, on the latest commit:
- [ ] Real ordinary learner and real unrelated instructor (not admin): access to the six held courses, builder and quiz answer keys, through pages and direct data requests (section B).
- [ ] Exact 390 px width for every learner-facing page checked (sections B and C). `scripts/qa/learner-release-check.py` gives a first pass at 1280 px and 390 px and proves the commit and the account's stored role; it does not replace the page-by-page check.
- [ ] Hosted checkpoint and reflection save, reload and readback on the private fixture only (section E).
- [ ] Instructor notes (section F): before the database change only the fail-closed tab and the refusals can be checked; after it, staff read and save, the three refusals, the revision conflict and the 42 imported notes.
- [ ] Full privacy, citation and asset scan of the build and the served pages (sections D and G).
- [ ] CI on the exact application commit, full history: all jobs, including the 18 tests that cannot run in the draft sandbox and the dependency scan (not green today).
- [ ] Activation files: `node scripts/release/emit-course-activation-sql.mjs --check`, and that no file names a Game Lab id (section H).

## A. State (read-only)
- [ ] The approved instructor is on the instructor roster of all seven courses (six imported + Game Lab); no other roster entries.
- [ ] Six imported parents Published; their six sections and 37 lessons unpublished; 0 enrollments.
- [ ] Game Lab: published section, 5 published lessons, 2 enrollments, unchanged.

## B. Ordinary learner and visitor (must be denied)
- [ ] Catalog, landing page and site search do not list the six imported courses.
- [ ] Direct course, lesson and builder URLs for each of the six show "not available" and no lesson content, at 1280 px and 390 px.
- [ ] Direct data requests for the six courses' sections and lessons return nothing.
- [ ] Quiz answer column is refused; no answers retrievable.
- [ ] Game Lab still plays for an enrolled learner.
- [ ] Known open gap until the readiness change is applied: a learner can still create an enrollment row for a held course through a direct request (they still see no lessons). Confirm it is closed in step 2 of the runbook (after the readiness change is applied in step 1).

## C. Admin / instructor preview of all 37 lessons, desktop and 390 px
- [ ] Each lesson opens; picture or text card, prompt, reflection and checkpoint render; no horizontal scrolling.
- [ ] Text-only lessons (C1 lesson 3, C2 lesson 2, C3 lesson 4, C5 lesson 1) show the slide words as text cards and no empty picture slot.
- [ ] Slide 47 (C2 lesson 6) shows the redacted picture only.
- [ ] Course 4 stage 7: both bonus links present; HBCU opens in admin preview and is unavailable to learners.
- [ ] Reference links beside claims open the stated public source (C1 l4, C2 l5, C2 l6, C3 l2, C3 l3, C5 l4, C5 l5).

## D. Content accuracy (learner text)
- [ ] C5 l5: 27% is a share of task suspensions resumed after more than two hours (27 users, two weeks), not lost work time; 80/20 is attributed framing; AWS one hour per day is AWS's report; the 15/20/40/25 split (Communications 15%, Coding/Debugging 20%, Documentation 40%, Alerts/Monitoring 25%) appears only as an "instructor/team-supplied example", not as an industry statistic.
- [ ] C2 l6: controls are model-specific; top-p is cumulative probability; seed does not guarantee identical output; low temperature does not assure facts.
- [ ] C3 l3: Mata v. Avianca, June 22 2023, $5,000 penalty, matches the cited order.
- [ ] C3 l2, C5 l4, C1 l4–5, C2 l5: each states what is and is not verified.

## E. Saving and conflicts (private fixture only)
- [ ] Reflection and checkpoint save and read back after reload as the QA learner, on both fixture lessons.
- [ ] Two tabs saving the same builder lesson: exactly one succeeds, the other is told to reload; no silent overwrite.

## F. Instructor notes (required; staff only)
Before the notes database change is applied:
- [ ] Course builder → a lesson → **Instructor notes** tab is present for the QA admin and the roster instructor, says notes are unavailable until setup is applied, shows no editable field and stores nothing (no request succeeds, nothing in browser storage).
- [ ] Switching between Learner content and Instructor notes keeps unsaved learner edits.
- [ ] `learner-release-check.py` reports the table unreadable and both notes functions refused, for the learner, the unrelated instructor and signed-out.

After runbook steps 1–2 (private fixture course only for anything that saves):
- [ ] QA admin and roster instructor read and save; a reload returns the saved text; text with HTML in it is shown as plain text.
- [ ] Unrelated instructor, ordinary learner and anonymous: no builder tab, both functions refused, no row readable from the table, direct table writes refused.
- [ ] Two simultaneous saves from the same revision: one winner, one conflict message; the losing draft stays on screen and is not saved over the winner.
- [ ] No note text in any learner page, learner data response, lesson settings or the built site.

After runbook step 4:
- [ ] 42 notes read back as admin on the right lessons (C1 6, C2 7, C3 4, C4 7, C5 7, HBCU 6, Game Lab 5); the refusals above still hold; Game Lab learner data unchanged.

## Exact commit and role (run first)
- [ ] `<preview>/revision.json` shows the commit under test and `"dirty": false`.
- [ ] `python3 scripts/qa/learner-release-check.py --origin <preview> --expect-commit <sha> --role student --expect held` ends with 0 failed, as the ordinary QA learner; the same with `--role instructor` as the unrelated QA instructor. Screenshots and a report are written to the `--out` folder.
- [ ] Catalog, signed out and signed in: only courses with a playable lesson are listed. Before the readiness change is applied the browser's request to `catalog_ready_course_ids` answers "not found" once per page load and the catalog uses the published-section check; that one failed request is expected.

## Course 1 optional extra (slide 94 recording)
- [ ] "Large Language Models and Hybrid Systems" shows the lesson picture, then an "Optional extra" video card with a written description, the slide 94 source line and a credit link to Transformer Explainer.
- [ ] The video plays at desktop and 390 px without sideways scrolling; the checkpoint can be completed without watching it.
- [ ] No other lesson, and nothing in Course 4, shows this video. The recording shows no personal account detail.

## G. Privacy
- [ ] Built site contains no personal chat or console links, no author-only files, no staff notes, no unredacted slide 47.

## H. Release mechanics (read-only review)
- [ ] `docs/lms/main-project-release-runbook.md` order: database changes, permission tests and CI, independent QA, notes import, served release, activation, learner tests.
- [ ] Each `docs/lms/release/activation/*-activate.sql` lists only its own course's lesson ids and refuses unfilled placeholders; each rollback stops on intervening writes in strict mode.
- [ ] `node scripts/release/verify-served-frontend.mjs https://insightscollective.org` reports the reviewed release only after step 5; before it, "NOT THE REVIEWED RELEASE".

Release blockers: any B, D, E, F, G or H failure; any C failure that hides or corrupts lesson content.

## Copy-ready request

> Dottie — please run an independent retest of the Google AI Essentials integration draft.
> Commit: `<full SHA from the latest owner report>` · Preview: `<draft preview link>`
> Checklist: `docs/lms/dottie-retest-checklist.md` (the open list at the top, "Exact commit and role" first, then sections A–H; in F, the "before" part now and the rest after the notes database change is applied).
> Use only the QA admin, QA instructor and QA learner accounts and the private fixture course; credentials are in the project QA secrets. Please don't enrol in, publish or edit the six imported courses or Game Lab, and don't touch real learner records.
> Please send back, per section: pass/fail, the screen width used, and for any failure the exact page and what you saw. Nothing will be activated for students until your findings are in.
