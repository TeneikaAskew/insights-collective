# AI Game Lab implementation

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
- Seed Courses 1–5 and HBCU lab as unpublished drafts — waits on owner approval for live-data write
- Instructor review per docs/lms/google-ai-essentials-review-checklist.md (4 missing source assets, accuracy flags, privacy items)
- Admin review of slide image rights before publishing Course 4
- [x] Independent QA (Dottie) F1–F3 code fixes + tests; F4–F6 data/docs fixes — see docs/lms/draft-qa-disposition.md
- [x] Learner check of Game Lab and quiz answer-key restriction (e2e-member)
- Real-persistence check of lab-stage editing — waits on a disposable backend (owner approval)
- Git-history remediation for commit 3755d936 private links — waits on owner choice (squash-merge vs rewrite)
