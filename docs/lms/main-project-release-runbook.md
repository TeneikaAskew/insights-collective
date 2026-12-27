<!-- ABOUTME: Ordered main-project steps for the two prepared database changes (course readiness, instructor notes), the private notes import and the exact-ID course activation. -->
<!-- ABOUTME: Nothing here has been applied from the draft; each step lists its check, its stop condition and its rollback. -->
# Main-project release runbook (Google AI Essentials integration)

Scope: the six imported courses, their six sections and 37 lessons, the existing Game Lab instructor assignment and the reviewed application changes. Existing production backend only. A draft cannot change the database schema, so step 1 runs from the main project. No step deletes learner data, changes a quiz permission or publishes a course parent.

Instructor notes are a required part of this release (owner, confirmed 2026-12-17): an instructor-only tab on each lesson in the course builder, stored in its own protected table and reached only through two protected functions. Until step 1 is applied the tab says notes are unavailable and stores nothing anywhere; the 42 prepared notes stay in private Files and are imported only in step 4.

## 0. Order and gates

The order is fixed. Lessons are never made public before the reviewed application is verified as served: the published site today does not carry the fail-closed course code (checked read-only on 2026-12-16 with `scripts/release/verify-served-frontend.mjs`; all release markers missing), so an activation now would put new lessons in front of an application that was not reviewed with them.

| Step | Gate | State on 2026-12-17 |
|---|---|---|
| 1 | Both database changes applied from the main project and verified live | Not applied (live ledger still ends at `20261214073132`). Draft PR #219, head `35b737de7ba43a6a47940a12d24183b5f0294d21`; rehearsed on a throwaway local database with `scripts/release/rehearse-local.sh` (49 + 56 checks, 0 failures), two files; both are byte-identical to the reference copies in `docs/lms/proposals/` |
| 2 | Real-role permission tests on the hosted project, and CI on the exact application tree | Not done. PR #219's dependency scan fails on advisories that also fail on `main` (`release/dependency-advisories.md`); the application tree has not run in GitHub CI: it leaves the draft only as the history-free export in `release/release-candidate-export.md`, because the repository is public and the draft's earlier commits hold staff-only files |
| 3 | Independent QA on the exact commit and preview | HOLD (Dottie, 2026-12-16, on historical `23aa405d`); fresh retest needed (`dottie-retest-checklist.md`) |
| 4 | Private notes imported and verified | Waits on steps 1–3 |
| 5 | Approved application served, students still held | Not released |
| 6 | Exact-ID activation, one course at a time | Not run |
| 7 | Same-build learner tests, rollback on failure | Not run |

Every step stops the release when its check fails. Nothing in steps 1–5 changes what a student can see.

**Update 2026-12-27, step 1 (readiness only):** `20261216050000_course_readiness_enforcement.sql` was applied through `db-migrate.yml` on `main` at `a7fd570` (run 52124631263) after the read-only preflight matched every expected value (new objects absent, helpers present, the only non-deliverable published courses were the six imported ones with 0 enrollments, ledger ended at `20261214073132`). Verified live: ledger row `20261216050000` present once, both triggers present, `course_has_deliverable_lesson` not executable by `anon` or `authenticated`, `catalog_ready_course_ids` executable by `anon` and returning exactly the six courses with a published lesson, and the query-5 snapshot unchanged (34 enrollments, 12 published courses, 25 published sections, 64 published lessons, 7 roster rows). Step 4's code half for readiness (types, `db-functions.json`, `RPCS_AWAITING_INSTALL`) landed with it. The instructor-notes migration `20261216050100` is still not applied, and steps 2 to 7 are unchanged.

## 1. Database changes (main project only)

Source of truth: the two migration files in PR #219 at `f54f780d`. Do not copy the files from `docs/lms/proposals/` into `supabase/migrations/` a second time.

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
3. Dispatch `db-migrate.yml` for `20261216050100_lesson_instructor_notes.sql` (`verify_table: lesson_instructor_notes`). Verify live:
   ```sql
   select count(*) from supabase_migrations.schema_migrations where version = '20261216050100';                 -- 1
   select relrowsecurity from pg_class where oid = 'public.lesson_instructor_notes'::regclass;                  -- true
   select count(*), min(cmd) from pg_policies where tablename = 'lesson_instructor_notes';                      -- 1, SELECT
   select has_table_privilege('anon', 'public.lesson_instructor_notes', 'select');                              -- false
   select has_table_privilege('authenticated', 'public.lesson_instructor_notes', 'insert');                     -- false
   select has_table_privilege('authenticated', 'public.lesson_instructor_notes', 'truncate');                   -- false
   select has_function_privilege('anon', 'public.read_lesson_instructor_notes(uuid, uuid)', 'execute');         -- false
   select has_function_privilege('anon', 'public.save_lesson_instructor_notes(uuid, uuid, integer, jsonb)', 'execute'); -- false
   select has_function_privilege('authenticated', 'public.validate_lesson_instructor_notes()', 'execute');      -- false
   select count(*) from public.lesson_instructor_notes;                                                         -- 0
   ```
4. Regenerate the managed database types, refresh `src/test/fixtures/db-functions.json` (`node scripts/audit/refresh-db-functions.mjs`) and, in the same change, remove the three installed names from `RPCS_AWAITING_INSTALL` in `src/test/mocks/supabase.ts` (a test fails while a name is in both lists). No application change is needed: the catalog and the notes tab already call these functions and use them as soon as they answer.

Rollback: readiness, the commented block at the end of its file (two triggers and five functions, no row touched); the catalog then falls back to the published-section check by itself. Notes, `docs/lms/proposals/lesson-instructor-notes-rollback.sql` (removes access, keeps every stored note); the tab then reports notes as unavailable again.

Catalog before and after this step, for anonymous and signed-in visitors alike (`src/utils/catalogReadiness.ts`): before, the function is absent and a Published course is listed only with a readable published section; after, only with a published lesson in a published section. A denied, failed or malformed answer hides the courses and never falls back to the weaker check.

Seed ordering once readiness is live: a published course parent can no longer be inserted before its children. `scripts/emit-ai-game-lab-seed.ts` and `buildGuidedCourseSeedSql` now insert the parent as a draft, then the section and lessons, and publish the parent last only when it has an instructor and a published lesson; a rerun never changes the publication flags of rows that already exist. The applied Game Lab migration `20261214072115` (published parent first) stays as history: it sorts before `20261216050000`, so a replay in version order still runs it before the rule exists. Do not re-run that file by hand after step 1, and do not reseed the existing Game Lab.

## 2. Permission tests and CI

Real roles on the hosted project, designated QA accounts and the private fixture course only:
- Readiness: an ordinary QA learner's direct enrollment request into the unpublished fixture and into each of the six held courses is refused; the same learner's existing Game Lab enrollment still reads and saves; admin publish of the empty fixture is refused; unpublish and edits of a published course are not blocked.
- Notes (see `instructor-notes-main-project-handoff.md`), on the private fixture course only: QA admin and the roster instructor read and save, and a reload returns the saved text; unrelated instructor, ordinary learner and anonymous are refused on both functions and read no row from the table (`scripts/qa/learner-release-check.py` proves the three refusals for the six courses without storing anything); two simultaneous saves from one revision give exactly one winner and one conflict, and the loser's draft stays on screen; a direct table insert, update or delete as an authenticated user is refused.
- Catalog: `select * from catalog_ready_course_ids(array[<the twelve published ids>])` as anonymous and as the learner returns exactly the six courses that have a published lesson, never one of the six held courses.
- Quiz answers stay refused for the learner and the unrelated instructor.

CI: the exact application tree must run `test.yml`, `pr-checks.yml`, `security.yml` and `e2e.yml` on a branch targeting `main`, with full history. The 18 failures seen in the draft sandbox (17 secret-scan tests that need `git init`, and one history check each for commits `882e76d` and `a283f1c3`) must pass there; matching the sandbox baseline is not a pass. The dependency scan must be green. The patches that make the production audit clean are in this draft's tree (`release/dependency-advisories.md`), including the move to React Router 7; the scan stays red on `main` and on PR #219 until they are merged there, and the end-to-end suite must pass on them first.

## 3. Independent QA

Real accounts, roles and the 390 px steps: `release/dottie-390-role-qa.md` (one fixture, a roster-only instructor, is still missing).

`docs/lms/dottie-retest-checklist.md`, on the exact commit and preview of the application branch from step 2. The preview and every build answer `/revision.json` with the commit they were made from, and `scripts/qa/learner-release-check.py` refuses to pass on any other commit. Findings come back before anything below. The 2026-12-16 report covered 37 lessons and 5 stages as an admin on desktop at a historical commit; it is not a learner sign-off.

## 4. Private notes import

Only after steps 1–3 pass. The 42 prepared notes are in private Files (`instructor-notes-prepared.json`, sha256 `0e5d186c…5066`, checked 2026-12-17: 42 rows, 42 distinct lessons across the six courses and Game Lab). They are never committed, bundled or placed in lesson settings.

```bash
bun scripts/qa/import-instructor-notes.mjs --file=/mnt/documents/.lovable/private-authoring/instructor-notes-prepared.json           # dry run
bun scripts/qa/import-instructor-notes.mjs --file=/mnt/documents/.lovable/private-authoring/instructor-notes-prepared.json --apply
```

The script signs in as the QA admin (`E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD` from the process environment; neither is in the repository), writes only through the protected save function, requires revision 0 on every lesson and stops rather than overwrite a note someone has written. It touches no lesson, enrollment or progress row. Afterwards: read back 42 rows as an admin, repeat the learner, unrelated-instructor and anonymous refusals, and run `node scripts/qa/scan-release-artifacts.mjs dist --notes=<the private file>` to prove no note text is in the build.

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

No public file names the approved owner. The manifest holds only a salted commitment; the owner's profile id and the salt are in the private approval record (private Files, never in the repository or the app). For each course, the release operator runs

`node scripts/release/prepare-course-activation.mjs prepare --approval <private approval record> --course <key> --out <private folder>`

which checks the record against this exact manifest and writes `NN-<course>-activate.run.sql` outside the repository: one transaction that sets the identity for that transaction only and then runs the unchanged public statement. Run that file, not the public one. The public file on its own is refused, as is a missing, malformed or different identity, a wrong salt, or a record issued for another manifest; no message prints the identity, and the audit row records the commitment only. The approval record and the output folder must be on the operator's own disk in a folder only the operator can open (mode 0700; the command creates a missing one that way and refuses an existing one that is wider, a symbolic link anywhere on the path, a record other accounts can open, or a path that resolves into the repository). Every file it writes is owner-only (0600) and replaces the previous one in a single step. Delete the runnable files after the release.

| Order | Course | Course ID | Section ID | Lessons |
|---|---|---|---|---|
| 1 | Understanding AI & Machine Learning | `a1e55000-0000-4000-8000-0000000000c1` | `…00000000c1a1` | 6 |
| 2 | Prompt Engineering with Gemini & AI Studio | `…0000000000c2` | `…00000000c2a1` | 7 |
| 3 | Responsible AI: Bias, Trust & Human Judgment | `…0000000000c3` | `…00000000c3a1` | 4 |
| 4 | AI, Automation & Intelligent Workflows | `…0000000000c5` | `…00000000c5a1` | 7 |
| 5 | HBCU Horizons: Build a College Discovery App | `…0000000000b2` | `…00000000b2a1` | 6 |
| 6 | Build Your First AI Product | `…0000000000c4` | `…00000000c4a1` | 7 |

Each activation file is one statement inside the prepared transaction, so it is atomic wherever it is run. It:
- refuses to run until `v_served_release` (the 40-character commit verified in step 5) and `v_independent_qa` (the step 3 sign-off reference) are filled in, and until readiness enforcement is live;
- refuses, before any lock, an owner identity that was not supplied or does not match the approval commitment;
- locks the course's rows, then requires the stored pre-state: parent published and owned by the supplied approved owner, who is also on its roster as instructor, exactly one unpublished section with the stored title, no lesson outside the allowlist, and every allowlisted lesson unpublished with the recorded position, title, content checksum and last-written timestamp; no enrollment yet;
- publishes only the allowlisted lesson ids, then the section, and checks the counts;
- writes one audit snapshot (`audit_logs`, action `gai_course_activation`) holding each row's state before and after.

If a lesson is edited after the manifest was captured, activation is refused. Re-run `scripts/release/activation-manifest-readback.sql` (read-only), update the manifest, re-emit, and have the changed content reviewed before trying again.

## 7. Same-build learner tests and rollback

Immediately after each course, on the served site verified in step 5, as the ordinary QA learner at 1280 px and 390 px (`learner-release-check.py --expect released` covers the commit, the role, the catalog and the direct link once all six are active; the rest is by hand): the catalog lists it, enrollment succeeds, every lesson opens, the reflection and checkpoint save and read back after reload, quiz answers stay refused, no staff notes appear in any response. Unrelated instructor: no builder access. Course 4's bonus link opens HBCU. Game Lab unchanged. Any failure: stop, roll that course back, do not continue to the next one.

Rollback file, per course:
- `strict` (default) reads the audit snapshot and compares every row with what the activation left. If nothing was written since, it restores exactly the recorded flags (section first). If any lesson or the section was written to in between, it stops and changes nothing, so a legitimate edit is never overridden.
- `hide_section_only` is the emergency hold for that case: it sets only the section back to unpublished, which hides every lesson from learners, leaves the lesson rows as they are and records which rows had drifted. Review those edits before any further change.
- Neither mode deletes anything or touches the course parent, enrollments or progress; the counts kept are written to the rollback's audit row. A learner who enrolled in between keeps the enrollment and sees "not available".

Rehearsal evidence: `scripts/release/rehearse-activation.sh` runs every generated file and the refusal, drift and seed-order cases on a disposable loopback PostgreSQL (75 checks, all passing on 2026-12-18, with a made-up owner identity). It proves the SQL's behavior, not the hosted project's permissions.
