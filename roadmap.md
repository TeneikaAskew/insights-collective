# AI Game Lab implementation

## Dec 14 independent retest corrective work
- [x] Resolve HBCU bonus link using real availability and permissions; preserve seven core Course 4 lessons.
- [x] Separate Preview from labeled, confirmed Publish/Unpublish controls; check live flags without writes.
- [x] Replace guided settings read-then-write with atomic version-matched writes and concurrency tests.
- [x] Verify 147 affected tests, desktop/mobile preview, learner admin denial, keyboard copy and screenshot enlargement; production build and privacy scans passed.
- [x] Record defect closure, image/accuracy/privacy gates, and exact review links.
- Ordinary learner access to the six courses — blocked by unpublished module/lesson flags; this request forbids changing them.
- Live instructor/checkpoint save-readback — blocked by this request’s prohibition on hosted record edits.

- [x] Require an instructor assignment for admin, builder, and form publication in draft code.
- [x] Verify publication guard tests and browser rejection without live writes (40 focused tests; desktop and 390px admin table/drawer checks with simulated draft state and real hosted assignment reads).
- Database-level publication enforcement — requires the main project, because schema changes are unavailable in this draft.

- [x] Inspect the active LMS, Soft Studio tokens, catalog access, and progress rules.
- [x] Add the reusable guided-lesson schema, renderer, persistence, and checkpoint-only completion.
- [x] Add the five-stage AI Game Lab template and illustrated walkthroughs.
- [x] Seed and publish the course through the managed database mechanism without changing RLS.
- [x] Add documentation and focused unit/component/E2E coverage.
- [x] Verify focused tests, existing course regressions, typecheck/build, live data, and catalog UI.
- [x] Report the exact course links, changed files, impact surface, and remaining limitations.
- [x] Courses 1–5 and HBCU were seeded under earlier explicit owner authorization; do not rerun the seed.
- Instructor review per docs/lms/google-ai-essentials-review-checklist.md (4 missing source assets, accuracy flags, privacy items)
- Admin review of slide image rights before publishing Course 4
- [x] Independent QA (Dottie) F1–F3 code fixes + tests; F4–F6 data/docs fixes — see docs/lms/draft-qa-disposition.md
- [x] Learner check of Game Lab and quiz answer-key restriction (e2e-member)
- Real-persistence check of lab-stage editing — waits on authorization for safe hosted test-record edits; no separate database requested.
- Git-history remediation for commit 3755d936 private links — waits on owner choice (squash-merge vs rewrite)
