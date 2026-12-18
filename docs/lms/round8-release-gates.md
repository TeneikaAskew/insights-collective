<!-- ABOUTME: Round 8 response to the 2026-12-16 independent QA HOLD: what changed in the draft, the evidence, and what still blocks release. -->
<!-- ABOUTME: Nothing in this round wrote to the hosted database, changed a permission, published a lesson, merged or deployed. -->
# Round 8 — release mechanics after the independent QA HOLD (2026-12-16)

Independent QA (Dottie) reviewed historical commit `23aa405d1e71ef1b0eb901995c33816d1ce63448` as an admin on desktop: verdict HOLD. This round fixes the release-mechanics findings in the draft. Hosted database: read-only queries only. No permission change, publication, merge or deploy.

## A. Activation and rollback
- Before: the runbook's per-course SQL published every unpublished lesson in a section and checked only the count; its rollback unpublished the whole section's lessons regardless of what had happened since.
- Now: `docs/lms/release/activation-manifest.json` holds the approved rows read back from the hosted database (6 courses, 6 sections, 37 lessons: id, position, title, content checksum, last-written timestamp). `scripts/release/emit-course-activation-sql.mjs` generates one activation and one rollback file per course into `docs/lms/release/activation/`; it refuses any Game Lab id.
- Activation: one atomic statement per course; allowlisted ids only; stored pre-state compared row by row; refuses when readiness enforcement is not live, when the served commit or the QA sign-off is not filled in, when a lesson outside the list exists, or when an enrollment already exists; writes a before/after snapshot to `audit_logs`.
- Rollback: restores only the flags recorded in that snapshot. Strict mode stops, changing nothing, when any row was written to after activation; `hide_section_only` hides the section without touching lesson rows and records the drift. Enrollments and progress are never touched and their counts are recorded.

## B. Runbook order
`docs/lms/main-project-release-runbook.md`: database changes, permission tests and CI, independent QA, notes import, approved release served with students held, exact-ID activation, same-build learner tests with rollback. `scripts/release/verify-served-frontend.mjs` (GET only) checks the served site for the release's fail-closed code and for private material. Run against `https://insightscollective.org` on 2026-12-16: all five markers missing, as expected before release; run against this draft's build: all present, privacy scan clean.

## C. Seed order
`scripts/emit-ai-game-lab-seed.ts` and `buildGuidedCourseSeedSql` insert the parent as a draft, then children, and publish the parent last only when it has an instructor and a published lesson. A rerun no longer changes stored publication flags (the earlier builder would have set the six intentionally published parents back to Draft on a rerun). The applied Game Lab migration is unchanged history and sorts before the readiness migration. The existing Game Lab was not reseeded or modified.

## D. Open verification for the fresh retest
Listed at the top of `docs/lms/dottie-retest-checklist.md`: real ordinary learner and unrelated instructor access and quiz keys, exact 390 px, hosted checkpoint readback on the private fixture, 42 instructor notes after the database change, full privacy/citation/asset scan, CI on the exact application commit.

## E. Review gate
- PR #219 head `65f5b737`: both patches confirmed by reading the files (`pr219-review.md`); the draft's reference copies now equal the PR's bytes; no migration file was added here.
- Dependency scan: red on `main` and on the PR. 3 high, 3 moderate production advisories (`release/dependency-advisories.md`). Not fixed in this draft and not waived.
- Application tree in full-history CI: see the owner report for whether a reviewable branch could be opened from this draft.

## Evidence
- Rehearsal on a disposable loopback PostgreSQL 16 (`scripts/release/rehearse-activation.sh`): 56 checks, 0 failures, with the PR's readiness file applied. It covers every generated file, each refusal, the immediate and delayed rollback, untouched Game Lab and parent rows, and the seed order. It is not evidence about the hosted project's permissions.
- Static checks: `src/test/courseActivationRelease.test.ts` (14), plus the updated proposal checks.
- Hosted readback used for the manifest: six parents published with the approved instructor as owner, six sections and 37 lessons unpublished, 0 enrollments, no lesson outside the six sections.
