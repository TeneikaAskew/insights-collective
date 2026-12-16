<!-- ABOUTME: Independent retest checklist and copy-ready request for the Google AI Essentials integration draft. -->
<!-- ABOUTME: Lists what to verify, with which role, and what counts as a release blocker; holds no credentials. -->
# Independent retest checklist (Dottie)

Commit and preview are recorded at the top of `docs/lms/round6-current-state.md`. Use the designated QA admin, QA instructor and ordinary QA learner accounts; passwords come from the project's QA secrets, never chat or logs. Use the private fixture course `2b03903a-5d2b-45e8-a2f0-5df2d35f45d2` for anything that saves. Do not use or change real learner records.

## A. State (read-only)
- [ ] Nikki Askew is on the instructor roster of all seven courses (six imported + Game Lab); no other roster entries.
- [ ] Six imported parents Published; their six sections and 37 lessons unpublished; 0 enrollments.
- [ ] Game Lab: published section, 5 published lessons, 2 enrollments, unchanged.

## B. Ordinary learner and visitor (must be denied)
- [ ] Catalog, landing page and site search do not list the six imported courses.
- [ ] Direct course, lesson and builder URLs for each of the six show "not available" and no lesson content, at 1280 px and 390 px.
- [ ] Direct data requests for the six courses' sections and lessons return nothing.
- [ ] Quiz answer column is refused; no answers retrievable.
- [ ] Game Lab still plays for an enrolled learner.
- [ ] Known open gap until the readiness change is applied: a learner can still create an enrollment row for a held course through a direct request (they still see no lessons). Confirm it is closed after step 2 of the runbook.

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
- [ ] Switching between Learner content and Instructor notes tabs keeps unsaved edits.

## F. Instructor notes (after runbook step 3 only)
- [ ] Admin and roster instructor read and save; reload returns the saved text.
- [ ] Unrelated instructor, learner and anonymous: no panel, refused read and save, no rows.
- [ ] Two simultaneous saves from the same revision: one winner, one conflict.
- [ ] No note text in any learner response or in the built site.
- [ ] Until step 3, the panel says notes are unavailable and stores nothing.

## Course 1 optional extra (slide 94 recording)
- [ ] "Large Language Models and Hybrid Systems" shows the lesson picture, then an "Optional extra" video card with a written description, the slide 94 source line and a credit link to Transformer Explainer.
- [ ] The video plays at desktop and 390 px without sideways scrolling; the checkpoint can be completed without watching it.
- [ ] No other lesson, and nothing in Course 4, shows this video. The recording shows no personal account detail.

## G. Privacy
- [ ] Built site contains no personal chat or console links, no author-only files, no staff notes, no unredacted slide 47.

Release blockers: any B, D, E, F or G failure; any C failure that hides or corrupts lesson content.

## Copy-ready request

> Dottie — please run an independent retest of the Google AI Essentials integration draft.
> Commit: `<full SHA from round6-current-state.md>` · Preview: `<draft preview link>`
> Checklist: `docs/lms/dottie-retest-checklist.md` (sections A–E and G now; F after the notes database change is applied).
> Use only the QA admin, QA instructor and QA learner accounts and the private fixture course; credentials are in the project QA secrets. Please don't enrol in, publish or edit the six imported courses or Game Lab, and don't touch real learner records.
> Please send back, per section: pass/fail, the screen width used, and for any failure the exact page and what you saw. Nothing will be activated for students until your findings are in.
