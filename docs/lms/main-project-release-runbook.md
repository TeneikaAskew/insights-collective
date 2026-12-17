<!-- ABOUTME: Ordered main-project steps for the one prepared database change (course readiness) and the exact-ID course activation. -->
<!-- ABOUTME: Nothing here has been applied from the draft; each step lists its check, its stop condition and its rollback. -->
# Main-project release runbook (Google AI Essentials integration)

Scope: the six imported courses, their six sections and 37 lessons, the existing Game Lab instructor assignment and the reviewed application changes. Existing production backend only. A draft cannot change the database schema, so step 1 runs from the main project. No step deletes learner data, changes a quiz permission or publishes a course parent.

Instructor notes are not part of this release (owner, 2026-12-16): no notes table, database function, migration or import, and the lesson editor has no notes tab. The earlier notes files are archived in `docs/lms/archive/instructor-notes/` and must not be run.

## 0. Order and gates

The order is fixed. Lessons are never made public before the reviewed application is verified as served: the published site today does not carry the fail-closed course code (checked read-only on 2026-12-16 with `scripts/release/verify-served-frontend.mjs`; all release markers missing), so an activation now would put new lessons in front of an application that was not reviewed with them.

| Step | Gate | State on 2026-12-16 |
|---|---|---|
| 1 | Readiness change applied from the main project and verified live | Not applied (live ledger still ends at `20261214073132`). Draft PR #219: the readiness file is byte-identical to `docs/lms/proposals/course-readiness-enforcement.sql`. Read at 23:30 UTC the PR head was `f54f780d`, which again contains the notes file (see step 1) |
| 2 | Real-role permission tests on the hosted project, and CI on the exact application tree | Not done. PR #219's dependency scan fails on advisories that also fail on `main` (`release/dependency-advisories.md`); the application tree has not run in full-history CI |
| 3 | Independent QA on the exact commit and preview | HOLD (Dottie, 2026-12-16, on historical `23aa405d`); fresh retest needed (`dottie-retest-checklist.md`) |
| 4 | (Instructor notes: removed from the release) | Nothing to do |
| 5 | Approved application served, students still held | Not released |
| 6 | Exact-ID activation, one course at a time | Not run |
| 7 | Same-build learner tests, rollback on failure | Not run |

Every step stops the release when its check fails. Nothing in steps 1–5 changes what a student can see.

## 1. Database change (main project only)

Source of truth: `20261216050000_course_readiness_enforcement.sql` in PR #219, and only that file. Do not copy it from `docs/lms/proposals/` into `supabase/migrations/` a second time.

PR state to settle before dispatching: commit `46eb4e7b` (23:21 UTC) removed `20261216050100_lesson_instructor_notes.sql`, and commit `f54f780d` (23:25 UTC, "Restore private instructor notes migration per updated owner preference") added it back, so the branch head carries two files again. That contradicts the owner's scope change. Do not dispatch the notes file; narrow the PR to the readiness file again before it is merged.

Preflight, read-only: `docs/lms/proposals/main-project-preflight.sql`. Recorded from this draft: new objects absent; called helper signatures exist; twelve published courses, of which the six imported ones are the only ones without a published lesson in a published section, each with 0 enrollments; latest ledger version `20261214073132`. Stop if any other published course is listed as not deliverable.

1. `npm run check:migrations` on the PR branch, then dispatch `db-migrate.yml` on that branch for `20261216050000_course_readiness_enforcement.sql` (`confirm: apply`, `verify_table: enrollments`).
2. Verify live, not from the green check:
   ```sql
   select count(*) from supabase_migrations.schema_migrations where version = '20261216050000';        -- 1
   select tgname from pg_trigger where tgname in ('enforce_course_publication_readiness','enforce_enrollment_readiness'); -- 2 rows
   select has_function_privilege('anon', 'public.course_has_deliverable_lesson(uuid)', 'execute');     -- false
   select has_function_privilege('authenticated', 'public.course_has_deliverable_lesson(uuid)', 'execute'); -- false
   select has_function_privilege('anon', 'public.catalog_ready_course_ids(uuid[])', 'execute');        -- true
   ```
   Re-run preflight query 5: counts identical to before.
3. Regenerate the managed database types, refresh `src/test/fixtures/db-functions.json` (`node scripts/audit/refresh-db-functions.mjs`) and, in the same change, remove `catalog_ready_course_ids` from `RPCS_AWAITING_INSTALL` in `src/test/mocks/supabase.ts` (a test fails while a name is in both lists). No application change is needed: the catalog already asks this function and uses it as soon as it answers.

Rollback: the commented block at the end of the file (two triggers and five functions, no row touched). The catalog then falls back to the published-section check by itself.

Catalog before and after this step, for anonymous and signed-in visitors alike (`src/utils/catalogReadiness.ts`): before, the function is absent and a Published course is listed only with a readable published section; after, only with a published lesson in a published section. A denied, failed or malformed answer hides the courses and never falls back to the weaker check.

Seed ordering once readiness is live: a published course parent can no longer be inserted before its children. `scripts/emit-ai-game-lab-seed.ts` and `buildGuidedCourseSeedSql` now insert the parent as a draft, then the section and lessons, and publish the parent last only when it has an instructor and a published lesson; a rerun never changes the publication flags of rows that already exist. The applied Game Lab migration `20261214072115` (published parent first) stays as history: it sorts before `20261216050000`, so a replay in version order still runs it before the rule exists. Do not re-run that file by hand after step 1, and do not reseed the existing Game Lab.

## 2. Permission tests and CI

Real roles on the hosted project, designated QA accounts and the private fixture course only:
- Readiness: an ordinary QA learner's direct enrollment request into the unpublished fixture and into each of the six held courses is refused; the same learner's existing Game Lab enrollment still reads and saves; admin publish of the empty fixture is refused; unpublish and edits of a published course are not blocked.
- Catalog: `select * from catalog_ready_course_ids(array[<the twelve published ids>])` as anonymous and as the learner returns exactly the six courses that have a published lesson, never one of the six held courses.
- Quiz answers stay refused for the learner and the unrelated instructor.

CI: the exact application tree must run `test.yml`, `pr-checks.yml`, `security.yml` and `e2e.yml` on a branch targeting `main`, with full history. The 18 failures seen in the draft sandbox (17 secret-scan tests that need `git init`, and one history check each for commits `882e76d` and `a283f1c3`) must pass there; matching the sandbox baseline is not a pass. The dependency scan must be green. The patches that make the production audit clean are in this draft's tree (`release/dependency-advisories.md`), including the move to React Router 7; the scan stays red on `main` and on PR #219 until they are merged there, and the end-to-end suite must pass on them first.

## 3. Independent QA

`docs/lms/dottie-retest-checklist.md`, on the exact commit and preview of the application branch from step 2. The preview and every build answer `/revision.json` with the commit they were made from, and `scripts/qa/learner-release-check.py` refuses to pass on any other commit. Findings come back before anything below. The 2026-12-16 report covered 37 lessons and 5 stages as an admin on desktop at a historical commit; it is not a learner sign-off.

## 4. Instructor notes

Instructor notes are not part of this release. Nothing is applied or imported here; the step number is kept so the activation files' references to steps 5 and 3 stay correct.

## 5. Serve the approved release (students still held)

1. Release the reviewed tree as one squashed change through the normal main-project publish. Squashing keeps old links out of main's history; it does not revoke copies that were already hosted or shared.
2. Confirm the six sections and 37 lessons are still unpublished.
3. Verify what is actually served, read-only:
   ```bash
   npm run build
   node scripts/release/verify-served-frontend.mjs https://insightscollective.org --compare-dir dist --expect-commit <approved 40-character commit>
   node scripts/qa/scan-release-artifacts.mjs dist
   ```
   The first command must end with `SERVED RELEASE VERIFIED`. Record the commit it was built from; step 6 refuses to run without it.
4. On the served site, as the ordinary QA learner and then as the unrelated QA instructor, at 1280 px and 390 px (the script proves the account's stored role and the served commit first, and only reads):
   ```bash
   QA_ACCOUNT_EMAIL=… QA_ACCOUNT_PASSWORD=… python3 scripts/qa/learner-release-check.py --origin https://insightscollective.org \
     --expect-commit <approved commit> --role student --expect held
   ```
   It must report 0 failed: the six courses are not in the catalog, their direct links offer no enrollment, none of their sections or lessons can be read. By hand: Game Lab still plays.

Stop here on any failure. Rolling back is the normal publish of the previous version; no student-facing data changed.

## 6. Exact-ID activation (one course at a time)

Files: `docs/lms/release/activation/NN-<course>-activate.sql` and `-rollback.sql`, generated from `docs/lms/release/activation-manifest.json` by `scripts/release/emit-course-activation-sql.mjs` (`--check` proves the committed files match the manifest). Order: Course 1, 2, 3, 5, HBCU Horizons, Course 4 (its bonus link opens HBCU). Game Lab is not in the manifest and the generator refuses its ids.

| Order | Course | Course ID | Section ID | Lessons |
|---|---|---|---|---|
| 1 | Understanding AI & Machine Learning | `a1e55000-0000-4000-8000-0000000000c1` | `…00000000c1a1` | 6 |
| 2 | Prompt Engineering with Gemini & AI Studio | `…0000000000c2` | `…00000000c2a1` | 7 |
| 3 | Responsible AI: Bias, Trust & Human Judgment | `…0000000000c3` | `…00000000c3a1` | 4 |
| 4 | AI, Automation & Intelligent Workflows | `…0000000000c5` | `…00000000c5a1` | 7 |
| 5 | HBCU Horizons: Build a College Discovery App | `…0000000000b2` | `…00000000b2a1` | 6 |
| 6 | Build Your First AI Product | `…0000000000c4` | `…00000000c4a1` | 7 |

Each activation file is one statement, so it is atomic wherever it is run. It:
- refuses to run until `v_served_release` (the 40-character commit verified in step 5) and `v_independent_qa` (the step 3 sign-off reference) are filled in, and until readiness enforcement is live;
- locks the course's rows, then requires the stored pre-state: parent published with the approved owner and roster entry, exactly one unpublished section with the stored title, no lesson outside the allowlist, and every allowlisted lesson unpublished with the recorded position, title, content checksum and last-written timestamp; no enrollment yet;
- publishes only the allowlisted lesson ids, then the section, and checks the counts;
- writes one audit snapshot (`audit_logs`, action `gai_course_activation`) holding each row's state before and after.

If a lesson is edited after the manifest was captured, activation is refused. Re-run `scripts/release/activation-manifest-readback.sql` (read-only), update the manifest, re-emit, and have the changed content reviewed before trying again.

## 7. Same-build learner tests and rollback

Immediately after each course, on the served site verified in step 5, as the ordinary QA learner at 1280 px and 390 px (`learner-release-check.py --expect released` covers the commit, the role, the catalog and the direct link once all six are active; the rest is by hand): the catalog lists it, enrollment succeeds, every lesson opens, the reflection and checkpoint save and read back after reload, quiz answers stay refused, no staff notes appear in any response. Unrelated instructor: no builder access. Course 4's bonus link opens HBCU. Game Lab unchanged. Any failure: stop, roll that course back, do not continue to the next one.

Rollback file, per course:
- `strict` (default) reads the audit snapshot and compares every row with what the activation left. If nothing was written since, it restores exactly the recorded flags (section first). If any lesson or the section was written to in between, it stops and changes nothing, so a legitimate edit is never overridden.
- `hide_section_only` is the emergency hold for that case: it sets only the section back to unpublished, which hides every lesson from learners, leaves the lesson rows as they are and records which rows had drifted. Review those edits before any further change.
- Neither mode deletes anything or touches the course parent, enrollments or progress; the counts kept are written to the rollback's audit row. A learner who enrolled in between keeps the enrollment and sees "not available".

Rehearsal evidence: `scripts/release/rehearse-activation.sh` runs every generated file and the refusal, drift and seed-order cases on a disposable loopback PostgreSQL (56 checks, all passing on 2026-12-16). It proves the SQL's behavior, not the hosted project's permissions.
