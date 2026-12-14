# Integration QA — current work

- [x] Round 4: matched baseline vs candidate full-suite attribution; 13 harness failures fixed; 18 remain identical to baseline (git init policy, missing historical commits).
- [x] Catalog, landing, search and enrollment fail closed for stored-Published courses with no published section.
- [x] Private QA fixture under QA instructor; real two-tab/sequential/delayed saves; QA learner checkpoint, denial and 390px checks.
- [x] Proposed DB enforcement + rollback written and tested in a throwaway local database (not applied).
- [x] Eight teaching claims checked against sources; author decision sheet written.
- Owner: choose instructors and per-course Draft/release for the six shells (and Game Lab instructor) — blocked on owner.
- Owner: approve applying `docs/lms/proposals/course-readiness-enforcement.sql` from main — blocked on approval.
- Independent retest with the kept private fixture, then run `scripts/qa/round4-fixture-cleanup.mjs` — waiting on Dottie.
- Author: four missing visuals, slides 93–94, sampling-control wording, C5 statistics, slide 47 addresses — waiting on author.
- Owner: slide 47 original pointer/CDN removal and history squash at release — waiting on owner.
- Release hold — remains; no merge or app publication.
